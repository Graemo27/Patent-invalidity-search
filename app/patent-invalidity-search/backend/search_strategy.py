import json
import anthropic
from backend.config import ANTHROPIC_API_KEY


async def generate_search_strategy(
    patent_data: dict,
    selected_claims: list[dict],
    domain_context: str,
) -> dict:
    client = anthropic.AsyncAnthropic(api_key=ANTHROPIC_API_KEY)

    claims_text = "\n".join(
        f"Claim {c['number']} ({c['type']}): {c['text']}" for c in selected_claims
    )

    prompt = f"""You are a patent invalidity search expert. Analyze this patent and generate a comprehensive search strategy.

PATENT METADATA:
Title: {patent_data['metadata'].get('title', 'Unknown')}
Patent Number: {patent_data['metadata'].get('patent_number', 'Unknown')}
Filing Date: {patent_data['metadata'].get('filing_date', 'Unknown')}
Priority Date: {patent_data['metadata'].get('priority_date', 'Unknown')}
CPC Codes: {', '.join(patent_data['metadata'].get('cpc_codes', []))}
Abstract: {patent_data['metadata'].get('abstract', 'N/A')}

SELECTED CLAIMS:
{claims_text}

DOMAIN CONTEXT:
{domain_context[:3000]}

Generate a JSON search strategy with this exact structure:
{{
  "concept_buckets": [
    {{
      "name": "string - short bucket name",
      "description": "string - what this concept covers",
      "keywords": ["array of search keywords/phrases"],
      "cpc_codes": ["relevant CPC codes"],
      "related_claims": [claim numbers]
    }}
  ],
  "search_queries": [
    {{
      "query": "string - actual search query",
      "target": "USPTO or YDC",
      "rationale": "why this query"
    }}
  ],
  "assignee_inventor_searches": ["names to search"],
  "citation_chain_seeds": ["patent numbers to chain from"]
}}

Return ONLY valid JSON, no markdown or explanation."""

    message = await client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=4096,
        messages=[{"role": "user", "content": prompt}],
    )

    import re
    response_text = message.content[0].text.strip()
    # Strip markdown fences if present
    if response_text.startswith("```"):
        response_text = response_text.split("\n", 1)[1]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
    # Strip trailing commas before } or ] which are invalid JSON
    response_text = re.sub(r",\s*([}\]])", r"\1", response_text)
    return json.loads(response_text)
