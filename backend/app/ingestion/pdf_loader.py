import logging
import re
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional, Tuple

import pymupdf

log = logging.getLogger(__name__)


@dataclass
class ExtractedPage:
    """Represents text and table content extracted from a single PDF page."""

    page_number: int
    text: str
    used_ocr: bool = False
    # Share of the text that reads as ordinary words. Broken font tables and bad scans score low.
    quality: float = 1.0


def text_quality(text: str) -> float:
    """Between 0 and 1: how much of the text is made of readable English words, numbers and punctuation."""
    tokens = text.split()
    if not tokens:
        return 0.0
    good = sum(1 for t in tokens if re.fullmatch(r"[\W_]*(?:[A-Za-z]{1,24}(?:[-'’./][A-Za-z]{1,24})*|[\d.,/\-]+[A-Za-z]{0,3}|[|\-—–]+)[\W_]*", t))
    vowels = sum(1 for t in tokens if len(t) < 4 or re.search(r"[aeiouyAEIOUY\d|\-]", t))
    return round(min(good, vowels) / len(tokens), 3)


NEW_PARAGRAPH_RE = re.compile(
    r"^(?:\((?:\d{1,3}|[a-z]{1,3}|[ivx]+)\)\s|\d{1,3}[A-Z]{0,2}\.\s+[A-Z]|(?:Section|Article|Rule|Regulation|Order|Clause|CHAPTER|PART)\s+[\dIVXLC]"
    r"|Provided\b|Explanation\b|Illustration)"
)
HEADING_RE = re.compile(r"^(?:Section|Article|Rule|Regulation|Order|Clause)\s+\d[\w()\-]*\s*[:.\-–—][^.]{0,120}$")


def join_lines(text: str) -> str:
    """Joins the printed lines of a paragraph, so that a period or an amount is never cut at a line end."""
    out: List[str] = []
    for line in (re.sub(r"\s+", " ", raw).strip() for raw in text.splitlines()):
        if not line:
            continue
        if out and not NEW_PARAGRAPH_RE.match(line) and not HEADING_RE.match(out[-1]):
            out[-1] = f"{out[-1]} {line}"
        else:
            out.append(line)
    return "\n".join(out)


class LegalDocumentLoader:
    """
    Loads legal PDFs using PyMuPDF (fast page-accurate extraction) with optional
    Docling / OCR fallback when pages are scanned or contain complex tables.
    """

    def __init__(self, use_docling: bool = False, ocr_if_empty: bool = True) -> None:
        self.use_docling = use_docling
        self.ocr_if_empty = ocr_if_empty

    def load_pdf(self, file_path: str | Path) -> List[ExtractedPage]:
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"PDF file not found: {path}")

        if self.use_docling:
            docling_pages = self._try_docling(path)
            if docling_pages is not None:
                return docling_pages

        return self._load_with_pymupdf(path)

    def _load_with_pymupdf(self, path: Path) -> List[ExtractedPage]:
        pages: List[ExtractedPage] = []
        with pymupdf.open(path) as doc:
            for idx, page in enumerate(doc, start=1):
                text = self._page_text(page)
                used_ocr = False
                if not text and self.ocr_if_empty:
                    text = self._try_ocr_page(page, path)
                    used_ocr = bool(text)
                if text:
                    pages.append(
                        ExtractedPage(page_number=idx, text=text, used_ocr=used_ocr, quality=text_quality(text))
                    )
        return pages

    @classmethod
    def _page_text(cls, page: pymupdf.Page) -> str:
        """Text in reading order, with each table written once, as a table, in the place where it stands."""
        tables = cls._tables(page)
        parts: List[Tuple[float, float, str]] = [(box.y0, box.x0, md) for box, md in tables]
        for x0, y0, x1, y1, text, _, kind in page.get_text("blocks", sort=True):
            if kind != 0 or not text.strip():
                continue
            if not any(box.intersects(pymupdf.Rect(x0, y0, x1, y1)) for box, _ in tables):
                parts.append((y0, x0, join_lines(text)))
                continue
            # A block can hold both table cells and ordinary lines: keep only the lines outside the table.
            outside = [
                " ".join(span["text"] for span in line["spans"]).strip()
                for block in page.get_text("dict", clip=pymupdf.Rect(x0, y0, x1, y1))["blocks"]
                for line in block.get("lines", [])
                if not any(box.contains(cls._middle(line["bbox"])) for box, _ in tables)
            ]
            if any(outside):
                parts.append((y0, x0, join_lines("\n".join(outside))))
        parts.sort(key=lambda p: (p[0], p[1]))
        return "\n\n".join(p[2] for p in parts).strip()

    @staticmethod
    def _middle(bbox) -> pymupdf.Point:
        return pymupdf.Point((bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2)

    @staticmethod
    def _tables(page: pymupdf.Page) -> List[Tuple[pymupdf.Rect, str]]:
        try:
            found = page.find_tables().tables
        except Exception:
            log.warning("Table detection failed on page %s; its text is kept as plain text", page.number + 1)
            return []
        tables: List[Tuple[pymupdf.Rect, str]] = []
        for tbl in found:
            rows = [[str(cell or "").replace("\n", " ").strip() for cell in row] for row in tbl.extract()]
            if not rows or not any(any(row) for row in rows):
                continue
            filled = [i for i in range(len(rows[0])) if any(row[i] for row in rows)]
            rows = [[row[i] for i in filled] for row in rows]
            lines = ["| " + " | ".join(row) + " |" for row in rows]
            lines.insert(1, "| " + " | ".join("---" for _ in rows[0]) + " |")
            tables.append((pymupdf.Rect(tbl.bbox), "\n".join(lines)))
        return tables

    @staticmethod
    def _try_docling(path: Path) -> Optional[List[ExtractedPage]]:
        """Docling keeps the page of every element, so each page is exported on its own."""
        try:
            from docling.document_converter import DocumentConverter

            document = DocumentConverter().convert(str(path)).document
            pages = []
            for number in sorted(document.pages):
                text = document.export_to_markdown(page_no=number).strip()
                if text:
                    pages.append(ExtractedPage(page_number=number, text=text, quality=text_quality(text)))
            return pages or None
        except Exception:
            log.warning("Docling could not read %s; using PyMuPDF instead", path.name, exc_info=True)
            return None

    @staticmethod
    def _try_ocr_page(page: pymupdf.Page, path: Path) -> str:
        # Attempt PyMuPDF built-in Tesseract OCR if installed on host; otherwise fail gracefully
        try:
            tp = page.get_textpage_ocr(flags=0, full=True)
            return page.get_text("text", textpage=tp).strip()
        except Exception:
            return ""
