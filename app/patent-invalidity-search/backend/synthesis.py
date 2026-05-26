import asyncio
import json
import anthropic
from backend.config import ANTHROPIC_API_KEY
from backend.prior_art_search import extract_items


def _flatten_search_results(search_results: dict) -> str:
    """Convert search results into a text summary for the LLM.

    For each raw API response we:
      1. Surface any LLM-generated answer text (research/agent endpoints
         return it under `output.content` or legacy `answer`/`response`).
      2. List the structured source rows extracted via `extract_items`,
         deduped by URL across the whole report.
    """
    sections: list[str] = []
    seen_urls: set[str] = set()

    for source, data_list in search_results.items():
        if not data_list or not isinstance(data_list, list):
            continue
        section_lines = [f"\n=== {source.upper()} RESULTS ==="]
        for i, response in enumerate(data_list):
            if not isinstance(response, dict):
                section_lines.append(f"\n[{source} #{i+1}] {str(response)[:500]}")
                continue

            # 1. Answer / summary text from research and agent endpoints
            answer_text = ""
            output = response.get("output")
            if isinstance(output, dict):
                content = output.get("content")
                if content:
                    answer_text = str(content)
            if not answer_text:
                answer_text = str(response.get("answer") or response.get("response") or "")
            if answer_text:
                section_lines.append(f"\n[{source} #{i+1} summary] {answer_text[:2000]}")

            # 2. Structured source rows
            for item in extract_items(response):
                url = item["url"]
                if url and url in seen_urls:
                    continue
                if url:
                    seen_urls.add(url)
                title = item["title"]
                snippet = item["snippet"]
                section_lines.append(f"\n- {title}: {snippet[:500]} ({url})")

        sections.append("\n".join(section_lines) + "\n")

    return "\n".join(sections)[:30000]


def _parse_json_response(text: str) -> dict:
    """Parse a Claude JSON response, stripping markdown code fences and trailing commas."""
    import re
    text = text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1]
        if text.endswith("```"):
            text = text[:-3]
    # Claude occasionally emits trailing commas before } or ] which are invalid JSON
    text = re.sub(r",\s*([}\]])", r"\1", text)
    try:
        return json.loads(text)
    except json.JSONDecodeError as err:
        # Most common cause: response hit max_tokens and got truncated mid-JSON.
        # Surface the size + a window around the failure so it's diagnosable from logs.
        window = text[max(0, err.pos - 120) : err.pos + 120]
        raise ValueError(
            f"Failed to parse LLM JSON response ({len(text)} chars, "
            f"error at char {err.pos}): {err.msg}. "
            f"Context: ...{window}..."
        ) from err


def _build_shared_context(
    patent_data: dict,
    selected_claims: list[dict],
    strategy: dict,
    results_text: str,
) -> str:
    """Build the shared prefix used by all three synthesis sub-prompts.

    This block is sent as the cacheable prefix on every sub-call so the LLM
    only pays the prefill cost once for the (large) results_text.
    """
    claims_text = "\n".join(
        f"Claim {c['number']} ({c['type']}): {c['text']}" for c in selected_claims
    )
    return f"""You are a patent invalidity analysis expert.

PATENT:
Title: {patent_data['metadata'].get('title', 'Unknown')}
Number: {patent_data['metadata'].get('patent_number', 'Unknown')}
Priority Date: {patent_data['metadata'].get('priority_date', 'Unknown')}
Abstract: {patent_data['metadata'].get('abstract', 'N/A')}

SELECTED CLAIMS:
{claims_text}

SEARCH STRATEGY USED:
Concept Buckets: {json.dumps(strategy.get('concept_buckets', []), indent=2, default=str)[:3000]}
Queries: {json.dumps(strategy.get('search_queries', []), indent=2, default=str)[:2000]}

SEARCH RESULTS:
{results_text}
"""


CLAIM_CHART_INSTRUCTIONS = """Produce a JSON object with EXACTLY this structure:
{
  "claim_chart": [
    {
      "claim_number": 1,
      "claim_text": "full claim text",
      "limitations": [
        {
          "limitation": "element text",
          "references": [
            {
              "ref_id": "US1234567",
              "title": "ref title",
              "mapping": "Yes/No - <citation> disclose that <evidence>",
              "priority_date": "YYYY-MM-DD",
              "publication_date": "YYYY-MM-DD"
            }
          ]
        }
      ]
    }
  ]
}

For EACH selected claim, break it into individual limitations and map every limitation to the most relevant prior art references with specific citations.

CITATION GUIDANCE for the `mapping` field — your goal is to cite the most specific, locatable evidence in the prior-art reference. Prefer the following sources, roughly in this order, and combine them when more than one supports the limitation:

  1. Claim numbers of the prior-art reference — e.g., "Claim 5 discloses…", "Claims 1 and 3 describe…"
  2. Column and line numbers — e.g., "col. 3, lines 12-25 describe…", "col. 7, line 40 - col. 8, line 5"
  3. Paragraph numbers (for published applications) — e.g., "¶[0042] describes…", "paragraphs [0017]-[0019]"
  4. Figure references — e.g., "FIG. 4 shows…", "FIGs. 2A-2B illustrate…"
  5. Abstract or specification (only when no narrower citation is locatable) — e.g., "Abstract discloses…", "Specification at the Background section…"

A strong cell typically combines two or more of the above (e.g., "Yes - Claim 5 and col. 3, lines 12-25 disclose a battery-powered switch"). Do not default to "Abstract" or generic "specification" when the reference clearly contains a claim, figure, or numbered passage that maps directly to the limitation — read the search-result excerpts and use the most specific locator available.

REQUIRED when citing a claim: include the claim number(s). Write "Claim 5" or "Claims 1, 2, and 4", never "Claims" without a number.

If a reference does not disclose the limitation, set `mapping` to exactly the string "No".

For EACH reference also provide its `priority_date` (earliest claimed priority / effective filing date, YYYY-MM-DD when known, otherwise the publication date). All prior art must predate the subject patent's priority date.

Return ONLY valid JSON — no preamble, no markdown fences."""


SECTION_102_INSTRUCTIONS = """Produce a JSON object with EXACTLY this structure:
{
  "key_findings": {
    "priority_date": "earliest effective date of the SUBJECT patent",
    "patent_summary": "what the patent claims",
    "claim_buckets_summary": "how claims decompose",
    "strongest_invalidity_paths": "summary of best paths"
  },
  "section_102_candidates": [
    {
      "reference_number": "US...",
      "title": "title",
      "applicable_claims": [1, 2],
      "key_mapping": "summary",
      "priority_date": "YYYY-MM-DD",
      "publication_date": "YYYY-MM-DD",
      "url": "link",
      "relevant_excerpt": "quote"
    }
  ]
}

Identify the strongest §102 anticipation candidates — single references that disclose ALL elements of one or more selected claims. Cite specific quotes where possible.
For each candidate provide BOTH `priority_date` (earliest claimed priority / effective filing date) and `publication_date`. Use YYYY-MM-DD format. If priority is unknown, use the publication date.
Also produce key_findings: a concise summary of the patent and the strongest invalidity paths.
All prior art must predate the priority date of the subject patent.

Return ONLY valid JSON — no preamble, no markdown fences."""


SECTION_103_INSTRUCTIONS = """Produce a JSON object with EXACTLY this structure:
{
  "claim_buckets": [
    {"name": "bucket name", "description": "description", "related_claims": [1, 2]}
  ],
  "search_log": {
    "keywords_synonyms": ["all search terms used"],
    "cpc_ipc_classes": ["classification codes"],
    "assignee_inventor_searches": ["names searched"],
    "citation_chaining": "description of chain analysis",
    "npl_sources": ["non-patent literature"],
    "best_hit_queries": [{"query": "q", "target": "t", "result_count": 0}]
  },
  "section_103_candidates": [
    {
      "references": ["US...", "US..."],
      "reference_priority_dates": {"US...": "YYYY-MM-DD", "US...": "YYYY-MM-DD"},
      "combination_rationale": "why combine",
      "applicable_claims": [1, 2],
      "key_mapping": "summary"
    }
  ]
}

Identify §103 obviousness combinations — pairs or triples of references that together disclose all elements of one or more selected claims. Provide combination rationale grounded in motivation/teaching/suggestion.
For each candidate, populate `reference_priority_dates` with one entry per reference number in `references` — keyed by the same string used in `references`, value is the earliest claimed priority / effective filing date in YYYY-MM-DD format (fall back to the publication date if priority is unknown).
Also produce claim_buckets (logical groupings of claims) and a search_log summarizing the search terms, classes, and queries used.
All prior art must predate the priority date of the subject patent.

Return ONLY valid JSON — no preamble, no markdown fences."""


# Each sub-task: (key, label_for_ui, instructions_for_llm)
SUBTASKS: list[tuple[str, str, str]] = [
    ("claim_chart", "Building claim chart", CLAIM_CHART_INSTRUCTIONS),
    ("section_102", "Analyzing §102 anticipation", SECTION_102_INSTRUCTIONS),
    ("section_103", "Analyzing §103 obviousness", SECTION_103_INSTRUCTIONS),
]


async def synthesize_report(
    patent_data: dict,
    selected_claims: list[dict],
    search_results: dict,
    strategy: dict,
    progress_callback=None,
) -> dict:
    """Generate the invalidity report by running 3 parallel Claude calls.

    The work is split into:
      - claim_chart:  per-limitation prior-art mapping (largest output)
      - section_102:  anticipation candidates + key_findings
      - section_103:  obviousness combinations + search_log + claim_buckets

    All three calls share the same (large) cacheable prefix containing the
    patent, claims, strategy, and search results, so prefill cost is paid
    once. Each call generates only its own section, so wall time becomes
    max(call_1, call_2, call_3) instead of sum.

    Progress is reported via progress_callback as each sub-task starts and
    completes — the frontend uses these to render checkmarks under the
    "determining" workflow step.
    """
    client = anthropic.AsyncAnthropic(api_key=ANTHROPIC_API_KEY)

    results_text = _flatten_search_results(search_results)
    shared_context = _build_shared_context(patent_data, selected_claims, strategy, results_text)

    # Notify all sub-tasks as starting up-front so the UI can render the
    # full list immediately, then transition each one to "done" as it lands.
    if progress_callback:
        for key, label, _ in SUBTASKS:
            await progress_callback(
                "synth_subtask",
                {"key": key, "label": label, "status": "running"},
            )

    async def run_subtask(key: str, label: str, instructions: str) -> dict:
        # claim_chart is the largest output (claims × limitations × refs) and
        # was getting truncated at 8192. Sonnet 4.6 supports far more output.
        max_tokens = 16000 if key == "claim_chart" else 8192
        message = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=max_tokens,
            messages=[{
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": shared_context,
                        "cache_control": {"type": "ephemeral"},
                    },
                    {"type": "text", "text": instructions},
                ],
            }],
        )
        result = _parse_json_response(message.content[0].text)
        if progress_callback:
            await progress_callback(
                "synth_subtask",
                {"key": key, "status": "done"},
            )
        return result

    chart_result, s102_result, s103_result = await asyncio.gather(
        run_subtask(*SUBTASKS[0]),
        run_subtask(*SUBTASKS[1]),
        run_subtask(*SUBTASKS[2]),
    )

    # Merge into the unified report shape the frontend expects.
    return {
        "key_findings": s102_result.get("key_findings", {}),
        "claim_buckets": s103_result.get("claim_buckets", []),
        "search_log": s103_result.get("search_log", {}),
        "claim_chart": chart_result.get("claim_chart", []),
        "section_102_candidates": s102_result.get("section_102_candidates", []),
        "section_103_candidates": s103_result.get("section_103_candidates", []),
    }
