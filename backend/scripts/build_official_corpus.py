"""
Builds app/ingestion/official_corpus.json from the consolidated acts published on India Code,
the Government of India's repository of laws.

Each section keeps its exact wording, the printed page each part is on, the date that wording came
into force (with the note it is based on) and the fingerprint of the file it was read from.
Nothing is paraphrased. The build stops if a section, or the note its date relies on, is missing.

    python -m scripts.build_official_corpus
"""
import hashlib
import json
import re
import time
import urllib.request
from datetime import date
from pathlib import Path

API = "https://indiacode.gov.in/server/api/core"
OUT = Path(__file__).resolve().parents[1] / "app" / "ingestion" / "official_corpus.json"

ACTS = [
    {
        "id": "doc-cpa-2019", "item": "1b6c1754-47b1-411e-9607-1712a9caf368",
        "title": "Consumer Protection Act, 2019", "file": "A2019-35.pdf",
        "authority": "Ministry of Consumer Affairs, Food and Public Distribution",
        "basis": "1. 20th July, 2020.—S. 2", "from": "2020-07-20",
        "sections": [("34", "Jurisdiction of District Commission"), ("35", "Manner in which complaint shall be made"),
                     ("36", "Proceedings before District Commission"), ("38", "Procedure on admission of complaint"),
                     ("39", "Findings of District Commission"), ("41", "Appeal against order of District Commission"),
                     ("69", "Limitation period")],
    },
    {
        "id": "doc-tpa-1882", "item": "2b436b95-ae89-4c5f-ab70-3d5ef5ffd8e8",
        "title": "Transfer of Property Act, 1882", "file": "a1882-04.pdf",
        "authority": "Ministry of Law and Justice", "basis": None, "from": "1882-07-01",
        "sections": [("106", "Duration of certain leases in absence of written contract or local usage",
                      "2002-12-31", "Subs. by Act 3 of 2003, s. 2, for s. 106 (w.e.f. 31-12-2002)"),
                     ("108", "Rights and liabilities of lessor and lessee", None, None, ["l", "q"]),
                     ("111", "Determination of lease", "1930-04-01", "omitted by Act 20 of 1929")],
    },
    {
        "id": "doc-tm-act-1999", "item": "62219d21-0553-405b-9ccb-a11b4d9c41c2",
        "title": "Trade Marks Act, 1999", "file": "A1999-47.pdf",
        "authority": "Ministry of Commerce and Industry", "basis": None, "from": "2003-09-15",
        "sections": [("18", "Application for registration"),
                     ("21", "Opposition to registration", "2013-07-08",
                      "Subs. by Act 40 of 2010, s. 3, for sub-section (1) (w.e.f. 8-7-2013)"),
                     ("29", "Infringement of registered trade marks")],
    },
    {
        "id": "doc-companies-act-2013", "item": "f5bbbf6b-4247-400f-80fa-38c605132a8f",
        "title": "Companies Act, 2013", "file": "A2013-18.pdf",
        "authority": "Ministry of Corporate Affairs", "basis": None, "from": "2014-04-01",
        "sections": [("7", "Incorporation of company", "2018-07-27",
                      "Subs. by Act 1 of 2018, s. 5, for “an affidavit” (w.e.f. 27-7-2018)"),
                     ("10A", "Commencement of business, etc", "2018-11-02",
                      "Ins. by Act 22 of 2019, s. 3 (w.e.f. 2-11-2018)")],
    },
    {
        "id": "doc-ni-act-1881", "item": "38b01c2d-f1b8-4b1f-a8bf-86b4da3b72a0",
        "title": "Negotiable Instruments Act, 1881", "file": "a1881-26.pdf",
        "authority": "Ministry of Finance", "basis": None, "from": "1882-03-01",
        "sections": [("138", "Dishonour of cheque for insufficiency, etc., of funds in the account",
                      "2003-02-06", "by Act 55 of 2002"),
                     ("142", "Cognizance of offences", "2015-06-15",
                      "Ins. Act 26 of 2015, s. 3 (w.e.f. 15-6-2015)")],
    },
    {
        "id": "doc-rti-act-2005", "item": "37520cf3-5c3f-4c0b-aa4a-5985e6f522bf",
        "title": "Right to Information Act, 2005", "file": "A2005-22.pdf",
        "authority": "Department of Personnel and Training",
        "basis": "one hundred and twentieth day of its enactment", "from": "2005-10-12",
        "sections": [("6", "Request for obtaining information"), ("7", "Disposal of request"), ("19", "Appeal")],
    },
]

PAGE_NO = re.compile(r"(?m)^[ \t]*(\d{1,3})[ \t]*$")
FOOTNOTE = re.compile(r"^\d{1,2}\. (?:Subs|Ins|Omitted|Added|The words|The word|Section \d|Renumbered|Rep|Sub-section|Cl|Ss?\. )")
MARKER = re.compile(r"^\((?:\d{1,2}[A-Z]?|[a-z]{1,2}|[ivx]{1,5}|[A-Z])\)")
NEW_PARAGRAPH = re.compile(r"^(?:Provided|Explanation)")


def fetch(path: str) -> bytes:
    req = urllib.request.Request(f"{API}/{path}", headers={"Accept": "application/json", "User-Agent": "Mozilla/5.0"})
    for attempt in range(4):
        try:
            return urllib.request.urlopen(req, timeout=60).read()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))


def pages_of(text: str):
    """Yields (printed page number, lines without amendment footnotes). The number is printed at the top."""
    marks, expected = [], 1
    for m in PAGE_NO.finditer(text):
        if int(m.group(1)) == expected:
            marks.append(m)
            expected += 1
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        lines = [ln.strip() for ln in text[m.end():end].splitlines() if ln.strip()]
        for n, ln in enumerate(lines):
            if FOOTNOTE.match(ln):
                lines = lines[:n]
                break
        yield int(m.group(1)), lines


def clean(line: str) -> str:
    """Removes the editors' amendment markers (1[ ... ], 4***), which are not part of the law."""
    line = re.sub(r"\d{1,2}\s?\*+", "", line)
    line = re.sub(r"\d{0,2}\s?\[(?=[A-Za-z(\d“])", "", line).replace("]", "")
    return re.sub(r"\s+", " ", line).replace("..", ".").strip()


def starts_paragraph(line: str, previous: str) -> bool:
    if NEW_PARAGRAPH.match(line):
        return True
    m = MARKER.match(line)
    if not m or re.match(r"^\s*(?:of|to|and|or)\s+(?:sub-section|section|clause|the proviso)", line[m.end():]):
        return False
    return bool(re.search(r"(?:[.;:—,\]]|\bor|\band|namely:—)$", previous)) or not previous


def read_section(pages, number: str, heading: str):
    """Returns (paragraphs, pages) for one section, as [(text, page)]."""
    begin = re.compile(rf"^{re.escape(number)}\.\s*{re.escape(heading)}", re.I)
    following = re.compile(r"^\d{1,3}[A-Z]{0,2}\.\s*\S.*(?:—|\.-|Omitted by)")
    out, inside, finished = [], False, []
    for page, lines in pages:
        for i, raw in enumerate(lines):
            line = clean(raw)
            joined = clean(raw + " " + (lines[i + 1] if i + 1 < len(lines) else ""))
            # The arrangement of sections at the front lists the same headings, so the last match is the text itself.
            if begin.match(joined) and "—" in joined:
                inside, out = True, [[line, page]]
                continue
            if not inside:
                continue
            if following.match(joined) or line.startswith("CHAPTER "):
                inside, finished = False, out
                continue
            if starts_paragraph(line, out[-1][0]):
                out.append([line, page])
            elif line:
                out[-1][0] += " " + line
    return finished or out


def build() -> dict:
    documents = []
    for act in ACTS:
        item = json.loads(fetch(f"items/{act['item']}"))
        bundles = json.loads(fetch(f"items/{act['item']}/bundles?embed=bitstreams&size=20"))
        files = {(b["name"], f["name"]): f for b in bundles["_embedded"]["bundles"]
                 for f in b["_embedded"]["bitstreams"]["_embedded"]["bitstreams"]}
        pdf, txt = files[("ORIGINAL", act["file"])], files[("TEXT", act["file"] + ".txt")]
        raw = fetch(f"bitstreams/{txt['uuid']}/content")
        text = raw.decode("utf-8")
        flat = re.sub(r"\s+", " ", text)
        pages = list(pages_of(text))
        sections = []
        for number, heading, *rest in act["sections"]:
            start, note, only = (rest + [None, None, None])[:3]
            for needed in filter(None, (note, act["basis"])):
                if needed not in flat:
                    raise SystemExit(f"{act['title']}: the note '{needed}' is no longer in the file")
            paragraphs = read_section(pages, number, heading)
            if not paragraphs:
                raise SystemExit(f"{act['title']}: section {number} was not found")
            if only:
                paragraphs = [paragraphs[0]] + [p for p in paragraphs if p[0][:3] in {f"({c})" for c in only}]
            sections.append({
                "section_number": f"Section {number}", "title": heading.replace(", etc", "") if heading.endswith(", etc") else heading,
                "clause": ", ".join(f"({c})" for c in only) if only else None,
                "effective_from": start or act["from"],
                "effective_basis": note or act["basis"] or "Commencement date recorded by India Code",
                "paragraphs": [{"text": t, "page": p} for t, p in paragraphs],
            })
        meta = item["metadata"]
        documents.append({
            "id": act["id"], "title": act["title"], "authority": act["authority"], "jurisdiction": "India",
            "tier": 1, "category": "statute", "publication_date": meta["dc.date.enact_date"][0]["value"],
            "source_url": f"https://indiacode.gov.in/handle/{item['handle']}",
            "source_file": pdf["name"], "source_file_url": f"{API}/bitstreams/{pdf['uuid']}/content",
            "source_file_md5": pdf["checkSum"]["value"], "text_sha256": hashlib.sha256(raw).hexdigest(),
            "edition": f"India Code consolidated text, read {date.today().isoformat()}",
            "version": pdf["checkSum"]["value"][:12], "sections": sections,
        })
    return {"publisher": "India Code, Government of India", "retrieved_on": date.today().isoformat(), "documents": documents}


if __name__ == "__main__":
    corpus = build()
    OUT.write_text(json.dumps(corpus, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{sum(len(d['sections']) for d in corpus['documents'])} sections from {len(corpus['documents'])} acts written to {OUT}")
