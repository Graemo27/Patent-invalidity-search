import base64
import re
import fitz  # PyMuPDF
import httpx

from backend.config import MISTRAL_API_KEY

# Below this many extracted chars per page, we treat the PDF as a scan and OCR it.
# Real patents extract thousands of chars/page; scanned PDFs typically <50 (page-number overlays).
OCR_CHARS_PER_PAGE_THRESHOLD = 100
MISTRAL_OCR_URL = "https://api.mistral.ai/v1/ocr"
MISTRAL_OCR_MODEL = "mistral-ocr-latest"
MISTRAL_OCR_TIMEOUT_SECONDS = 300.0


def _extract_with_pymupdf(file_path: str) -> tuple[str, int]:
    doc = fitz.open(file_path)
    text = ""
    for page in doc:
        text += page.get_text()
    page_count = len(doc)
    doc.close()
    return text, page_count


def _needs_ocr(text: str, page_count: int) -> bool:
    if page_count == 0:
        return False
    return len(text.strip()) / page_count < OCR_CHARS_PER_PAGE_THRESHOLD


def _extract_with_mistral_ocr(file_path: str) -> str:
    if not MISTRAL_API_KEY:
        raise RuntimeError(
            "PDF has no embedded text layer (likely scanned) and MISTRAL_API_KEY is not set. "
            "Set MISTRAL_API_KEY in the backend environment to enable OCR fallback."
        )
    with open(file_path, "rb") as f:
        encoded = base64.b64encode(f.read()).decode("ascii")
    payload = {
        "model": MISTRAL_OCR_MODEL,
        "document": {
            "type": "document_url",
            "document_url": f"data:application/pdf;base64,{encoded}",
        },
        "include_image_base64": False,
    }
    headers = {
        "Authorization": f"Bearer {MISTRAL_API_KEY}",
        "Content-Type": "application/json",
    }
    with httpx.Client(timeout=MISTRAL_OCR_TIMEOUT_SECONDS) as client:
        resp = client.post(MISTRAL_OCR_URL, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    pages = data.get("pages", [])
    return "\n\n".join(p.get("markdown", "") for p in pages)


def extract_text_from_pdf(file_path: str) -> str:
    text, page_count = _extract_with_pymupdf(file_path)
    if _needs_ocr(text, page_count):
        text = _extract_with_mistral_ocr(file_path)
    return text


def parse_metadata(full_text: str) -> dict:
    metadata = {
        "title": "",
        "patent_number": "",
        "inventors": [],
        "assignee": "",
        "filing_date": "",
        "priority_date": "",
        "abstract": "",
        "cpc_codes": [],
    }

    # Patent number (US format)
    num_match = re.search(
        r"(?:US\s*)?(\d{1,3}(?:,\d{3})*(?:\s*[A-Z]\d)?|\d{4}/\d{7}\s*[A-Z]\d)",
        full_text[:3000],
    )
    if num_match:
        metadata["patent_number"] = num_match.group(0).strip()

    # Try to find pub number in standard format
    pub_match = re.search(r"US\s*\d[\d,]+\s*[A-Z]\d", full_text[:5000])
    if pub_match:
        metadata["patent_number"] = pub_match.group(0).strip()

    # Title - usually after "Title:" or between specific markers
    title_match = re.search(
        r"(?:\(\s*54\s*\))\s*(.+?)(?:\n\n|\(\s*7[125]\s*\))", full_text[:5000], re.DOTALL
    )
    if title_match:
        metadata["title"] = " ".join(title_match.group(1).strip().split())
    else:
        title_match2 = re.search(r"Title[:\s]+(.+?)(?:\n\n|\n[A-Z])", full_text[:5000])
        if title_match2:
            metadata["title"] = title_match2.group(1).strip()

    # Inventors
    inv_match = re.search(
        r"(?:\(\s*72\s*\)|Inventor[s]?)[:\s]+(.+?)(?:\n\n|\(\s*73\s*\))",
        full_text[:5000],
        re.DOTALL,
    )
    if inv_match:
        inv_text = inv_match.group(1).strip()
        metadata["inventors"] = [
            name.strip() for name in re.split(r"[;,\n]", inv_text) if name.strip()
        ]

    # Assignee
    asg_match = re.search(
        r"(?:\(\s*73\s*\)|Assignee)[:\s]+(.+?)(?:\n\n|\(\s*\*?\s*\)|\(\s*21\s*\))",
        full_text[:5000],
        re.DOTALL,
    )
    if asg_match:
        metadata["assignee"] = " ".join(asg_match.group(1).strip().split())

    # Filing date - look for "filed DATE" patterns
    date_match = re.search(
        r"(?:Filed|Filing Date|filed)[:\s]+([A-Za-z]+\.?\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})",
        full_text[:5000],
    )
    if date_match:
        metadata["filing_date"] = date_match.group(1).strip()

    # Priority date - look for provisional application (earliest date)
    prov_match = re.search(
        r"(?:us-provisional-application|provisional)\s+\w+\s+\d+\s+(\d{4})(\d{2})(\d{2})",
        full_text[:5000],
        re.IGNORECASE,
    )
    if prov_match:
        y, m, d = prov_match.group(1), prov_match.group(2), prov_match.group(3)
        metadata["priority_date"] = f"{y}-{m}-{d}"
    else:
        # Try generic priority pattern
        prio_match = re.search(
            r"(?:Priority|(?:Foreign|Domestic)\s+Priority)[:\s]+(.+?)(?:\n\n|\n[A-Z])",
            full_text[:8000],
            re.DOTALL,
        )
        if prio_match:
            metadata["priority_date"] = prio_match.group(1).strip()[:80]

    # Look for all "filed DATE" to find earliest
    all_filed = re.findall(
        r"filed\s+([A-Za-z]+\.?\s+\d{1,2},?\s+\d{4})", full_text[:5000], re.IGNORECASE
    )
    if all_filed and not metadata["priority_date"]:
        metadata["priority_date"] = all_filed[-1]  # Last filed date is typically earliest

    if not metadata["priority_date"] and metadata["filing_date"]:
        metadata["priority_date"] = metadata["filing_date"]

    # Abstract
    abs_match = re.search(
        r"(?:\(\s*57\s*\)\s*)?ABSTRACT\s*\n(.+?)(?:\nCLAIM|\nDRAWING|\nDESCRIPTION|\n\d+\s+Claim)",
        full_text,
        re.DOTALL | re.IGNORECASE,
    )
    if abs_match:
        metadata["abstract"] = " ".join(abs_match.group(1).strip().split())[:1000]

    # CPC codes - also match "F 21 V 29/70" format
    cpc_matches = re.findall(
        r"([A-H]\s*\d{2}\s*[A-Z]\s*\d+/\d+)", full_text[:10000]
    )
    metadata["cpc_codes"] = list(set(m.replace(" ", "") for m in cpc_matches))

    return metadata


def parse_claims(full_text: str) -> list[dict]:
    claims = []

    # Find the claims section
    claims_section = ""
    claims_start = re.search(
        r"(?:What is claimed is|I claim|We claim|THE CLAIMS|Claims?:)\s*[:\n]",
        full_text,
        re.IGNORECASE,
    )
    if claims_start:
        claims_section = full_text[claims_start.end():]
    else:
        # Try to find numbered claims pattern
        match = re.search(r"\n\s*1\.\s+(?:A |An |The )", full_text[len(full_text) // 2:])
        if match:
            claims_section = full_text[len(full_text) // 2 + match.start():]

    if not claims_section:
        return claims

    # Split into individual claims
    claim_pattern = re.compile(r"(?:^|\n)\s*(\d+)\.\s+", re.MULTILINE)
    matches = list(claim_pattern.finditer(claims_section))

    for i, match in enumerate(matches):
        claim_num = int(match.group(1))
        start = match.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(claims_section)
        claim_text = claims_section[start:end].strip()

        # Clean up the text
        claim_text = " ".join(claim_text.split())

        # Determine if independent or dependent
        dep_match = re.match(
            r"(?:The\s+.{1,60}?\s+of\s+claim\s+(\d+)|.*?(?:according to|as (?:claimed|defined|set forth) in)\s+claim\s+(\d+))",
            claim_text,
            re.IGNORECASE,
        )

        claim_type = "dependent" if dep_match else "independent"
        parent_claim = None
        if dep_match:
            parent_claim = int(dep_match.group(1) or dep_match.group(2))

        claims.append(
            {
                "number": claim_num,
                "text": claim_text,
                "type": claim_type,
                "parent_claim": parent_claim,
            }
        )

    return claims


def parse_patent(file_path: str) -> dict:
    full_text = extract_text_from_pdf(file_path)
    metadata = parse_metadata(full_text)
    claims = parse_claims(full_text)
    return {
        "full_text": full_text,
        "metadata": metadata,
        "claims": claims,
    }
