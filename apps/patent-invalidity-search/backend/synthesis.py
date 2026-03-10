import json
import anthropic
from backend.config import ANTHROPIC_API_KEY


def _flatten_search_results(search_results: dict) -> str:
    """Convert search results into a text summary for the LLM."""
    sections = []

    for source, data_list in search_results.items():
        if not data_list or not isinstance(data_list, list):
            continue
        section = f"\n=== {source.upper()} RESULTS ===\n"
        for i, item in enumerate(data_list):
            try:
                if not isinstance(item, dict):
                    section += f"\n[{source} #{i+1}] {str(item)[:500]}\n"
                    continue
                if "answer" in item:
                    section += f"\n[{source} #{i+1}] {str(item['answer'])[:2000]}\n"
                elif "results" in item and isinstance(item.get("results"), list):
                    for r in item["results"][:10]:
                        if isinstance(r, dict):
                            title = str(r.get("title", ""))
                            snippet = str(r.get("snippet", r.get("description", "")))
                            url = str(r.get("url", ""))
                            section += f"\n- {title}: {snippet[:500]} ({url})\n"
                elif "hits" in item and isinstance(item.get("hits"), list):
                    for h in item["hits"][:10]:
                        section += f"\n- {json.dumps(h, default=str)[:500]}\n"
                elif "response" in item:
                    section += f"\n[{source} #{i+1}] {str(item['response'])[:2000]}\n"
                else:
                    section += f"\n[{source} #{i+1}] {json.dumps(item, default=str)[:1000]}\n"
            except Exception:
                section += f"\n[{source} #{i+1}] (error parsing result)\n"
        sections.append(section)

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
        model="claude-sonnet-4-20250514",
        max_tokens=8192,
        messages=[{"role": "user", "content": prompt}],
    )

    response_text = message.content[0].text.strip()
    if response_text.startswith("```"):
        response_text = response_text.split("\n", 1)[1]
        if response_text.endswith("```"):
            response_text = response_text[:-3]

    return json.loads(response_text)
