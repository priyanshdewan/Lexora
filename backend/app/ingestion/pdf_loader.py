from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import pymupdf


@dataclass
class ExtractedPage:
    """Represents text and table content extracted from a single PDF page."""

    page_number: int
    text: str
    used_ocr: bool = False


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
                text = page.get_text("text").strip()
                used_ocr = False

                # Extract tables via PyMuPDF if available and append as markdown
                table_md = self._extract_pymupdf_tables(page)
                if table_md:
                    text = f"{text}\n\n{table_md}".strip()

                # OCR fallback when page has no selectable text
                if not text and self.ocr_if_empty:
                    ocr_text = self._try_ocr_page(page, path)
                    if ocr_text:
                        text = ocr_text
                        used_ocr = True

                if text:
                    pages.append(ExtractedPage(page_number=idx, text=text, used_ocr=used_ocr))
        return pages

    @staticmethod
    def _extract_pymupdf_tables(page: pymupdf.Page) -> str:
        try:
            finder = page.find_tables()
            if not finder or not finder.tables:
                return ""
            blocks: List[str] = []
            for tbl in finder.tables:
                rows = tbl.extract()
                if not rows:
                    continue
                cleaned = [
                    [str(cell or "").replace("\n", " ").strip() for cell in row]
                    for row in rows
                ]
                header = "| " + " | ".join(cleaned[0]) + " |"
                sep = "| " + " | ".join("---" for _ in cleaned[0]) + " |"
                body = "\n".join("| " + " | ".join(r) + " |" for r in cleaned[1:])
                blocks.append(f"{header}\n{sep}\n{body}" if body else f"{header}\n{sep}")
            return "\n\n".join(blocks)
        except Exception:
            return ""

    @staticmethod
    def _try_docling(path: Path) -> Optional[List[ExtractedPage]]:
        try:
            from docling.document_converter import DocumentConverter

            converter = DocumentConverter()
            result = converter.convert(str(path))
            markdown = result.document.export_to_markdown().strip()
            if not markdown:
                return None
            return [ExtractedPage(page_number=1, text=markdown, used_ocr=False)]
        except Exception:
            return None

    @staticmethod
    def _try_ocr_page(page: pymupdf.Page, path: Path) -> str:
        # Attempt PyMuPDF built-in Tesseract OCR if installed on host; otherwise fail gracefully
        try:
            tp = page.get_textpage_ocr(flags=0, full=True)
            return page.get_text("text", textpage=tp).strip()
        except Exception:
            return ""
