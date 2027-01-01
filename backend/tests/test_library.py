"""Provenance, versions, dates, places and the PDF reader."""
import hashlib
import json
from datetime import date

import pymupdf
import pytest

from app.ingestion.chunker import LegalStructureChunker
from app.ingestion.pdf_loader import ExtractedPage, LegalDocumentLoader, text_quality
from app.ingestion.seed_corpus import official_corpus
from app.ingestion.user_sources import chunks_from_request
from app.pipeline import BasicRAGPipeline
from app.schemas.dossier import CustomDocumentRequest, QueryRequest
from app.schemas.legal import LegalChunk, LegalChunkMetadata
from app.workflows.ask import ask
from tests.conftest import make_settings


def save(pipeline, source, **changes):
    chunks = chunks_from_request(CustomDocumentRequest(**{**source, **changes}))
    pipeline.save_version(chunks)
    return chunks


def texts(pipeline, doc_id):
    return sorted(c.text for c in pipeline.store.list_all_chunks() if c.metadata.document_id == doc_id)


def test_every_official_section_is_traceable(pipeline):
    for c in pipeline.store.list_all_chunks():
        m = c.metadata
        assert m.provenance == "official" and m.source_url.startswith("https://indiacode.gov.in/")
        assert m.effective_from and m.effective_basis and m.edition and m.source_sha256 and m.page_map
    assert len(official_corpus()["documents"]) == 6


def test_old_handwritten_sources_are_replaced():
    p = BasicRAGPipeline(make_settings())
    old = LegalChunk(
        id="00000000-0000-0000-0000-000000000001", text="Form e-Daakhil. File within 21 days.",
        metadata=LegalChunkMetadata(document_id="doc-cpa-2019", document_title="CPA", section_number="Section 35"),
    )
    p.store.upsert_chunks([old]); p.bm25.add_chunks([old])
    assert p.seed_if_needed() == 20 and p.store.count() == 20
    assert p.seed_if_needed() == 0


def test_same_save_twice_does_not_duplicate(pipeline, source):
    save(pipeline, source); save(pipeline, source)
    assert len(texts(pipeline, source["id"])) == 1


def test_correction_replaces_the_old_wording(pipeline, source):
    save(pipeline, source)
    fixed = [{**source["sections"][0], "content": "A shopkeeper shall refund the price within seven days of a demand."}]
    save(pipeline, source, sections=fixed)
    assert texts(pipeline, source["id"]) == [fixed[0]["content"]]


def test_removed_section_does_not_stay_behind(pipeline, source):
    extra = {"sectionNumber": "Rule 9", "title": "Exchange", "content": "An exchange may be asked for within two days."}
    save(pipeline, source, sections=[*source["sections"], extra])
    save(pipeline, source)
    assert len(texts(pipeline, source["id"])) == 1 == sum(c.metadata.document_id == source["id"] for c in pipeline.bm25.all_chunks())


def test_later_version_closes_the_earlier_one(pipeline, source):
    save(pipeline, source, effectiveFrom="2018-01-01")
    newer = [{**source["sections"][0], "content": "A shopkeeper shall refund the price within five days of a written demand."}]
    save(pipeline, source, sections=newer, effectiveFrom="2024-01-01")
    kept = {c.metadata.effective_from: c.metadata.effective_to for c in pipeline.store.list_all_chunks()
            if c.metadata.document_id == source["id"]}
    assert kept == {date(2018, 1, 1): date(2024, 1, 1), date(2024, 1, 1): None}


def test_law_that_was_not_yet_in_force_is_left_out(pipeline, generator):
    req = QueryRequest(query="Time limit for a consumer complaint", event_date="2015-01-01")
    d = ask(pipeline, generator, req, range(1, 9))
    assert d.isInsufficient and any("20 July 2020" in n for n in d.notes)


def test_dates_must_be_in_order(source):
    with pytest.raises(ValueError):
        chunks_from_request(CustomDocumentRequest(**source, effectiveFrom="2020-01-01", effectiveTo="2019-01-01"))


def make_pdf(path):
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), "Section 5: Refund of price\nA buyer may ask for the price back within\nten days of delivery.")
    page = doc.new_page()
    page.insert_text((72, 72), "This text continues the same section on the second page.")
    for r, row in enumerate([("Item", "Fee"), ("Claim", "Fifty")]):
        for c, cell in enumerate(row):
            box = pymupdf.Rect(72 + c * 100, 150 + r * 30, 172 + c * 100, 180 + r * 30)
            page.draw_rect(box); page.insert_text((box.x0 + 5, box.y0 + 18), cell)
    page.insert_text((72, 300), "Section 6: Appeals\nAn appeal may be made within twenty days.")
    doc.save(path)
    return path


def test_pdf_pages_tables_and_sections(tmp_path):
    pages = LegalDocumentLoader(use_docling=False, ocr_if_empty=False).load_pdf(make_pdf(tmp_path / "a.pdf"))
    assert [p.page_number for p in pages] == [1, 2]
    assert pages[1].text.count("Fifty") == 1 and "| Claim | Fifty |" in pages[1].text
    chunks = LegalStructureChunker(800, 100).chunk_pages(
        pages, {"document_id": "d", "document_title": "Test Rules", "tier": 1, "authority": "A"})
    found = {(c.metadata.section_number, c.metadata.page_number) for c in chunks}
    assert {("Section 5", 1), ("Section 5", 2), ("Section 6", 2)} <= found


def test_periods_are_not_cut_at_line_ends(tmp_path):
    pages = LegalDocumentLoader(use_docling=False, ocr_if_empty=False).load_pdf(make_pdf(tmp_path / "a.pdf"))
    assert "within ten days of delivery" in pages[0].text


def test_headings_in_the_style_of_the_acts():
    page = ExtractedPage(page_number=4, text="35. Manner of complaint.—(1) A complaint may be filed.\n\n36. Proceedings.—(1) Every proceeding.")
    chunks = LegalStructureChunker(800, 100).chunk_pages(
        [page], {"document_id": "d", "document_title": "T", "tier": 1, "authority": "A"})
    assert [(c.metadata.section_number, c.metadata.section_title) for c in chunks] == [
        ("Section 35", "Manner of complaint"), ("Section 36", "Proceedings")]
    assert all(c.text in page.text for c in chunks)


def test_pdf_answer_quotes_the_right_page(pipeline, generator, tmp_path):
    pipeline.ingest_pdf(
        make_pdf(tmp_path / "a.pdf"), document_id="doc-test", document_title="Bicycle Refund Rules",
        effective_from=date(2020, 1, 1), source_url="https://example.org/a.pdf", edition="First")
    d = ask(pipeline, generator, QueryRequest(query="When is a bicycle refund possible, and how do I appeal?"), range(1, 9))
    pages = {c.sectionNumber: c.pageNumber for c in d.claims if c.field == "deadline" and "Bicycle" in c.documentTitle}
    assert pages == {"Section 5": 1, "Section 6": 2}


def test_pdf_is_versioned_by_its_contents(pipeline, tmp_path):
    path = make_pdf(tmp_path / "a.pdf")
    info = dict(document_id="doc-test", document_title="Test Rules", effective_from=date(2020, 1, 1),
                source_url="https://example.org/a.pdf", edition="First")
    first = pipeline.ingest_pdf(path, **info)
    again = pipeline.ingest_pdf(path, **info)
    assert [c.id for c in first] == [c.id for c in again]
    assert first[0].metadata.source_sha256 == hashlib.sha256(path.read_bytes()).hexdigest()
    assert sum(c.metadata.document_id == "doc-test" for c in pipeline.store.list_all_chunks()) == len(first)


def test_damaged_text_scores_low():
    good = json.dumps(official_corpus()["documents"][0]["sections"][0]["paragraphs"][0]["text"])
    assert text_quality(good) > 0.95
    assert text_quality("¼d½ fu;e ß22 x§z@ kçk: i=k 9%f }kjk v/khu") < 0.85
