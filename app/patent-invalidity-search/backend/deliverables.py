import csv
import io


def generate_csv(report: dict) -> str:
    output = io.StringIO()
    writer = csv.writer(output)

    # Build claim chart CSV matching the example format
    claim_chart = report.get("claim_chart", [])

    if not claim_chart:
        writer.writerow(["No claim chart data available"])
        return output.getvalue()

    # Collect all unique references across all claims
    all_refs = {}
    for claim in claim_chart:
        for lim in claim.get("limitations", []):
            for ref in lim.get("references", []):
                ref_id = ref.get("ref_id", "Unknown")
                if ref_id not in all_refs:
                    all_refs[ref_id] = ref.get("title", "")

    ref_ids = list(all_refs.keys())

    # Header row
    header = ["Claim", "Limitations"] + [
        f"Ref {i+1} : {rid}" for i, rid in enumerate(ref_ids)
    ]
    writer.writerow(header)

    # Data rows
    for claim in claim_chart:
        claim_num = claim.get("claim_number", "")
        claim_text = claim.get("claim_text", "")

        for j, lim in enumerate(claim.get("limitations", [])):
            row = []
            if j == 0:
                row.append(f"{claim_num}. {claim_text[:80]}...")
            else:
                row.append(str(claim_num))
            row.append(lim.get("limitation", ""))

            for ref_id in ref_ids:
                mapping = "No"
                for ref in lim.get("references", []):
                    if ref.get("ref_id") == ref_id:
                        mapping = ref.get("mapping", "No")
                        break
                row.append(mapping)

            writer.writerow(row)

    return output.getvalue()


def generate_markdown(report: dict) -> str:
    lines = []

    # Header
    kf = report.get("key_findings") or {}
    lines.append("# Invalidity Report\n")

    # Key Findings
    lines.append("## Key Findings\n")
    if kf.get("priority_date"):
        lines.append(f"**Priority Date:** {kf['priority_date']}\n")
    if kf.get("patent_summary"):
        lines.append(f"**Patent Summary:** {kf['patent_summary']}\n")
    if kf.get("claim_buckets_summary"):
        lines.append(f"**Claim Decomposition:** {kf['claim_buckets_summary']}\n")
    if kf.get("strongest_invalidity_paths"):
        lines.append(f"**Strongest Invalidity Paths:** {kf['strongest_invalidity_paths']}\n")

    # Claim Buckets
    lines.append("\n## Claim Buckets\n")
    for b in report.get("claim_buckets") or []:
        lines.append(f"### {b.get('name', 'Unnamed')}\n")
        lines.append(f"{b.get('description', '')}\n")
        claims = b.get("related_claims") or []
        if claims:
            lines.append(f"**Claims:** {', '.join(str(c) for c in claims)}\n")

    # Search Log
    sl = report.get("search_log") or {}
    lines.append("\n## Search Log\n")
    if sl.get("keywords_synonyms"):
        lines.append(f"**Keywords & Synonyms:** {', '.join(sl['keywords_synonyms'])}\n")
    if sl.get("cpc_ipc_classes"):
        lines.append(f"**CPC/IPC Classes:** {', '.join(sl['cpc_ipc_classes'])}\n")
    if sl.get("assignee_inventor_searches"):
        lines.append(f"**Assignee/Inventor Searches:** {', '.join(sl['assignee_inventor_searches'])}\n")
    if sl.get("citation_chaining"):
        lines.append(f"**Citation Chaining:** {sl['citation_chaining']}\n")
    if sl.get("best_hit_queries"):
        lines.append("\n**Best-Hit Queries:**\n")
        for q in sl["best_hit_queries"]:
            lines.append(f"- [{q.get('target', '')}] {q.get('query', '')} ({q.get('result_count', 0)} results)\n")

    # Claim Chart
    claim_chart = report.get("claim_chart") or []
    lines.append("\n## Claim Chart\n")
    if claim_chart:
        all_refs: dict = {}
        for claim in claim_chart:
            for lim in claim.get("limitations") or []:
                for ref in lim.get("references") or []:
                    ref_id = ref.get("ref_id", "Unknown")
                    if ref_id not in all_refs:
                        all_refs[ref_id] = ref.get("title", "")
        ref_ids = list(all_refs.keys())

        header_cols = ["Claim", "Limitation"] + [f"Ref {i+1}: {rid}" for i, rid in enumerate(ref_ids)]
        lines.append("| " + " | ".join(header_cols) + " |\n")
        lines.append("| " + " | ".join(["---"] * len(header_cols)) + " |\n")

        for claim in claim_chart:
            claim_num = claim.get("claim_number", "")
            for j, lim in enumerate(claim.get("limitations") or []):
                cell_claim = str(claim_num) if j == 0 else ""
                lim_text = lim.get("limitation", "").replace("|", "\\|").replace("\n", " ")
                ref_cells = []
                for ref_id in ref_ids:
                    mapping = "No"
                    for ref in lim.get("references") or []:
                        if ref.get("ref_id") == ref_id:
                            mapping = ref.get("mapping", "No").replace("|", "\\|").replace("\n", " ")
                            break
                    ref_cells.append(mapping)
                row = [cell_claim, lim_text] + ref_cells
                lines.append("| " + " | ".join(row) + " |\n")
    else:
        lines.append("No claim chart data available.\n")

    # Strong §102 Candidates
    lines.append("\n## Strong §102 Candidates\n")
    candidates_102 = report.get("section_102_candidates") or []
    if not candidates_102:
        lines.append("No strong §102 candidates identified.\n")
    else:
        for c in candidates_102:
            lines.append(f"### {c.get('reference_number', 'Unknown')}\n")
            if c.get("title"):
                lines.append(f"**Title:** {c['title']}\n")
            if c.get("applicable_claims"):
                lines.append(f"**Applicable Claims:** {', '.join(str(x) for x in c['applicable_claims'])}\n")
            if c.get("key_mapping"):
                lines.append(f"**Key Mapping:** {c['key_mapping']}\n")
            if c.get("publication_date"):
                lines.append(f"**Published:** {c['publication_date']}\n")
            if c.get("relevant_excerpt"):
                lines.append(f"\n> {c['relevant_excerpt']}\n")
            if c.get("url"):
                lines.append(f"\n{c['url']}\n")
            lines.append("\n")

    # Strong §103 Candidates
    lines.append("\n## Strong §103 Candidates\n")
    candidates_103 = report.get("section_103_candidates") or []
    if not candidates_103:
        lines.append("No strong §103 candidates identified.\n")
    else:
        for c in candidates_103:
            refs = c.get("references") or []
            lines.append(f"### Combination: {' + '.join(refs)}\n")
            if c.get("combination_rationale"):
                lines.append(f"**Rationale:** {c['combination_rationale']}\n")
            if c.get("applicable_claims"):
                lines.append(f"**Applicable Claims:** {', '.join(str(x) for x in c['applicable_claims'])}\n")
            if c.get("key_mapping"):
                lines.append(f"**Key Mapping:** {c['key_mapping']}\n")
            lines.append("\n")

    return "".join(lines)
