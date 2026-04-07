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


async def synthesize_report(
    patent_data: dict,
    selected_claims: list[dict],
    search_results: dict,
    strategy: dict,
) -> dict:
    client = anthropic.AsyncAnthropic(api_key=ANTHROPIC_API_KEY)

    claims_text = "\n".join(
        f"Claim {c['number']} ({c['type']}): {c['text']}" for c in selected_claims
    )
    results_text = _flatten_search_results(search_results)

    prompt = f"""You are a patent invalidity analysis expert. Analyze the search results and produce a comprehensive invalidity report.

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

Produce a JSON report with this structure:
{{
  "key_findings": {{
    "priority_date": "earliest effective date",
    "patent_summary": "what the patent claims",
    "claim_buckets_summary": "how claims decompose",
    "strongest_invalidity_paths": "summary of best paths"
  }},
  "claim_buckets": [
    {{"name": "bucket name", "description": "description", "related_claims": [1,2]}}
  ],
  "search_log": {{
    "keywords_synonyms": ["all search terms used"],
    "cpc_ipc_classes": ["classification codes"],
    "assignee_inventor_searches": ["names searched"],
    "citation_chaining": "description of chain analysis",
    "npl_sources": ["non-patent literature"],
    "best_hit_queries": [{{"query": "q", "target": "t", "result_count": 0}}]
  }},
  "claim_chart": [
    {{
      "claim_number": 1,
      "claim_text": "full claim text",
      "limitations": [
        {{
          "limitation": "element text",
          "references": [
            {{
              "ref_id": "US1234567",
              "title": "ref title",
              "mapping": "Yes/No, col X, lines Y-Z, relevant quote",
              "publication_date": "date"
            }}
          ]
        }}
      ]
    }}
  ],
  "section_102_candidates": [
    {{
      "reference_number": "US...",
      "title": "title",
      "applicable_claims": [1,2],
      "key_mapping": "summary",
      "publication_date": "date",
      "url": "link",
      "relevant_excerpt": "quote"
    }}
  ],
  "section_103_candidates": [
    {{
      "references": ["US...", "US..."],
      "combination_rationale": "why combine",
      "applicable_claims": [1,2],
      "key_mapping": "summary"
    }}
  ]
}}

IMPORTANT:
- All prior art must predate the priority date
- For the claim chart, break each claim into individual limitations
- Be specific with column/line references where available
- If search results are insufficient, note gaps honestly
- Return ONLY valid JSON"""

    message = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=16384,
        messages=[{"role": "user", "content": prompt}],
    )

    response_text = message.content[0].text.strip()
    if response_text.startswith("```"):
        response_text = response_text.split("\n", 1)[1]
        if response_text.endswith("```"):
            response_text = response_text[:-3]

    return json.loads(response_text)
