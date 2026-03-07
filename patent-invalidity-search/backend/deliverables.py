import csv
import io
import json

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side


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


def generate_xlsx(report: dict) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Claim Chart"

    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
    yes_fill = PatternFill(start_color="C6EFCE", end_color="C6EFCE", fill_type="solid")
    no_fill = PatternFill(start_color="FFC7CE", end_color="FFC7CE", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin"),
        right=Side(style="thin"),
        top=Side(style="thin"),
        bottom=Side(style="thin"),
    )
    wrap_alignment = Alignment(wrap_text=True, vertical="top")

    claim_chart = report.get("claim_chart", [])
    all_refs = {}
    for claim in claim_chart:
        for lim in claim.get("limitations", []):
            for ref in lim.get("references", []):
                ref_id = ref.get("ref_id", "Unknown")
                if ref_id not in all_refs:
                    all_refs[ref_id] = ref.get("title", "")

    ref_ids = list(all_refs.keys())

    # Header
    headers = ["Claim", "Limitations"] + [
        f"Ref {i+1} : {rid}" for i, rid in enumerate(ref_ids)
    ]
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.border = thin_border
        cell.alignment = wrap_alignment

    # Data
    row_num = 2
    for claim in claim_chart:
        claim_num = claim.get("claim_number", "")
        claim_text = claim.get("claim_text", "")

        for j, lim in enumerate(claim.get("limitations", [])):
            if j == 0:
                ws.cell(row=row_num, column=1, value=f"{claim_num}. {claim_text[:200]}")
            else:
                ws.cell(row=row_num, column=1, value=str(claim_num))

            ws.cell(row=row_num, column=2, value=lim.get("limitation", ""))

            for col_idx, ref_id in enumerate(ref_ids):
                mapping = "No"
                for ref in lim.get("references", []):
                    if ref.get("ref_id") == ref_id:
                        mapping = ref.get("mapping", "No")
                        break
                cell = ws.cell(row=row_num, column=col_idx + 3, value=mapping)
                if mapping.lower().startswith("yes"):
                    cell.fill = yes_fill
                elif mapping.lower() == "no":
                    cell.fill = no_fill
                cell.border = thin_border
                cell.alignment = wrap_alignment

            # Style first two columns
            ws.cell(row=row_num, column=1).border = thin_border
            ws.cell(row=row_num, column=1).alignment = wrap_alignment
            ws.cell(row=row_num, column=2).border = thin_border
            ws.cell(row=row_num, column=2).alignment = wrap_alignment
            row_num += 1

    # Set column widths
    ws.column_dimensions["A"].width = 30
    ws.column_dimensions["B"].width = 40
    for i in range(len(ref_ids)):
        col_letter = chr(67 + i) if i < 24 else "Z"
        ws.column_dimensions[col_letter].width = 35

    # Add Section 102/103 candidates sheet
    ws2 = wb.create_sheet("Candidates")
    ws2.cell(row=1, column=1, value="Type").font = header_font
    ws2.cell(row=1, column=1).fill = header_fill
    for col, h in enumerate(
        ["Type", "Reference", "Title", "Applicable Claims", "Key Mapping", "Publication Date", "URL"],
        1,
    ):
        cell = ws2.cell(row=1, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill

    row_num = 2
    for cand in report.get("section_102_candidates", []):
        ws2.cell(row=row_num, column=1, value="Section 102")
        ws2.cell(row=row_num, column=2, value=cand.get("reference_number", ""))
        ws2.cell(row=row_num, column=3, value=cand.get("title", ""))
        ws2.cell(
            row=row_num, column=4, value=str(cand.get("applicable_claims", []))
        )
        ws2.cell(row=row_num, column=5, value=cand.get("key_mapping", ""))
        ws2.cell(row=row_num, column=6, value=cand.get("publication_date", ""))
        ws2.cell(row=row_num, column=7, value=cand.get("url", ""))
        row_num += 1

    for cand in report.get("section_103_candidates", []):
        ws2.cell(row=row_num, column=1, value="Section 103")
        ws2.cell(
            row=row_num, column=2, value=" + ".join(cand.get("references", []))
        )
        ws2.cell(row=row_num, column=3, value=cand.get("combination_rationale", ""))
        ws2.cell(
            row=row_num, column=4, value=str(cand.get("applicable_claims", []))
        )
        ws2.cell(row=row_num, column=5, value=cand.get("key_mapping", ""))
        row_num += 1

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue()
