import re
import uuid
from typing import List, Tuple

from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.ingestion.pdf_loader import ExtractedPage
from app.schemas.legal import LegalChunk, LegalChunkMetadata

SECTION_HEADING_RE = re.compile(
    # "Section 138: Dishonour of cheque", or the style used in the acts: "138. Dishonour of cheque.—"
    r"^(?:(?:Section|Article|Rule|Regulation|Order|Clause)\s+\d[\dA-Za-z\(\)\-]*[^\n]*|\d{1,3}[A-Z]{0,2}\.\s+[A-Z][^\n]*?[—–][^\n]*)",
    re.MULTILINE,
)
TABLE_BLOCK_RE = re.compile(r"(?:^\|[^\n]*\|[ \t]*(?:\n|$))+", re.MULTILINE)


class LegalStructureChunker:
    """
    Structure-aware, table-aware, and recursive token/character-aware chunker.
    Preserves statutory section headers, markdown tables, and page references.
    """

    def __init__(self, chunk_size: int = 800, chunk_overlap: int = 120) -> None:
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

    def chunk_pages(
        self,
        pages: List[ExtractedPage],
        base_metadata: dict,
    ) -> List[LegalChunk]:
        chunks: List[LegalChunk] = []
        chunk_counter = 0
        open_section = None  # a section that began on an earlier page and runs on

        for page in pages:
            sections = self._split_by_legal_headings(page.text)
            if open_section and sections and sections[0][0] in ("General", "Preamble"):
                sections[0] = (*open_section, sections[0][2])
            if sections and sections[-1][0] not in ("General", "Preamble"):
                open_section = sections[-1][:2]
            for section_number, section_title, section_body in sections:
                segments = self._split_preserving_tables(section_body)
                for is_table, segment_text in segments:
                    if is_table:
                        chunk_texts = [segment_text.strip()]
                    else:
                        chunk_texts = self.splitter.split_text(segment_text.strip())

                    for text in chunk_texts:
                        if not text:
                            continue
                        meta = LegalChunkMetadata(
                            **base_metadata,
                            section_number=section_number,
                            section_title=section_title,
                            page_number=page.page_number,
                            page_map=[(0, page.page_number)],
                            chunk_index=chunk_counter,
                            has_table=is_table,
                            extraction_quality=page.quality,
                        )
                        chunk_id = str(
                            uuid.uuid5(
                                uuid.NAMESPACE_DNS,
                                f"{meta.document_id}:{meta.version}:{meta.page_number}:{meta.section_number}:{chunk_counter}",
                            )
                        )
                        chunks.append(LegalChunk(id=chunk_id, text=text, metadata=meta))
                        chunk_counter += 1

        return chunks

    def _split_by_legal_headings(self, text: str) -> List[Tuple[str, str, str]]:
        matches = list(SECTION_HEADING_RE.finditer(text))
        if not matches:
            return [("General", "General Provision", text)]

        blocks: List[Tuple[str, str, str]] = []
        if matches[0].start() > 0:
            preamble = text[: matches[0].start()].strip()
            if preamble:
                blocks.append(("Preamble", "Introductory Provision", preamble))

        for i, match in enumerate(matches):
            heading_line = match.group(0).strip()
            start = match.start()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
            body = text[start:end].strip()

            numbered = re.match(r"(\d{1,3}[A-Z]{0,2})\.\s+(.*?)\s*\.?\s*[—–]", heading_line)
            if numbered:
                sec_num, sec_title = f"Section {numbered.group(1)}", numbered.group(2)
            else:
                named = re.match(r"(\w+\s+[\dA-Za-z\(\)\-]+)\s*[:.\-–—]*\s*(.*)", heading_line)
                sec_num, sec_title = named.group(1), named.group(2) or heading_line
            blocks.append((sec_num, sec_title, body))

        return blocks

    @staticmethod
    def _split_preserving_tables(text: str) -> List[Tuple[bool, str]]:
        """Separates markdown table blocks from prose so tables are never split mid-row."""
        segments: List[Tuple[bool, str]] = []
        last_end = 0
        for match in TABLE_BLOCK_RE.finditer(text):
            if match.start() > last_end:
                prose = text[last_end : match.start()].strip()
                if prose:
                    segments.append((False, prose))
            table = match.group(0).strip()
            if table:
                segments.append((True, table))
            last_end = match.end()

        if last_end < len(text):
            tail = text[last_end:].strip()
            if tail:
                segments.append((False, tail))

        return segments
