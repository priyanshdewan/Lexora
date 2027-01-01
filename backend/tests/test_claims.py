"""Every kind of false claim must be rejected, whoever wrote it."""
import pytest

from app.generation import generator as gen
from app.generation.facts import amounts, periods
from app.generation.generator import DraftAnswer, DraftClaim, GroundedLegalGenerator
from app.generation.verifier import ClaimVerifier
from app.schemas.dossier import QueryRequest
from app.workflows.ask import ask
from tests.conftest import make_settings


def chunk(pipeline, doc, section):
    return next(c for c in pipeline.bm25.all_chunks()
                if c.metadata.document_id == doc and c.metadata.section_number == section)


@pytest.fixture
def claim(pipeline, generator):
    c = chunk(pipeline, "doc-ni-act-1881", "Section 138")
    start = c.text.index("(b) the payee")
    return c, generator.make_claim(c, "deadline", start, c.text.index("\n", start))


def test_numbers_in_words_and_digits():
    assert periods("within forty-five days") == periods("within 45 days") == {(45, "day")}
    assert periods("one hundred and eighty days") == {(180, "day")}
    assert amounts("rupees one crore") == amounts("Rs. 1,00,00,000") == {10_000_000}
    assert amounts("fifty thousand rupees") == {50_000}


def test_exact_quote_passes(claim):
    c, good = claim
    assert ClaimVerifier.problem(good, c) is None


@pytest.mark.parametrize("text", [
    "The payee makes a demand for payment within 30 days of receipt of information from the bank that the cheque is unpaid",
])
def test_faithful_rewording_passes(claim, text):
    c, good = claim
    assert ClaimVerifier.problem(good.model_copy(update={"text": text}), c) is None


@pytest.mark.parametrize("change", [
    {"text": "The payee makes a demand for payment within 60 days of receipt of information from the bank"},
    {"text": "The payee makes a demand for payment within 30 months of receipt of information from the bank"},
    {"text": "The payee makes a demand for payment within 30 days and pays a fee of Rs. 500"},
    {"text": "The payee makes a demand for payment within 30 days under section 420"},
    {"text": "The payee makes no demand for payment within 30 days of receipt of information from the bank"},
    {"text": "The payee must make a demand for payment within 30 days of receipt of information from the bank"},
    {"text": "Hire an advocate and gather affidavits, receipts and identity proof"},
    {"quote": "Words that are not in the act at all"},
    {"sectionNumber": "Section 142"},
    {"documentTitle": "Consumer Protection Act, 2019"},
    {"pageNumber": 99},
    {"context": "An invented opening"},
])
def test_false_claims_are_rejected(claim, change):
    c, good = claim
    assert ClaimVerifier.problem(good.model_copy(update=change), c)


def test_unknown_passage_is_rejected(claim):
    _, good = claim
    kept, rejected = ClaimVerifier.check([good.model_copy(update={"chunkId": "made-up"})], {})
    assert not kept and rejected


def test_language_model_output_is_only_shown_when_supported(pipeline, monkeypatch):
    g = GroundedLegalGenerator(make_settings(llm_provider="openai", openai_api_key="unused"))
    quote = "the payee or the holder in due course of the cheque, as the case may be, makes a demand for the payment"

    class FakeModel:
        def __init__(self, **_): pass
        def with_structured_output(self, _): return self
        def invoke(self, _prompt):
            return DraftAnswer(claims=[
                DraftClaim(field="rule", text="The payee makes a demand for the payment", source=1, quote=quote),
                DraftClaim(field="fee", text="The court fee is Rs. 500", source=1, quote=quote),
                DraftClaim(field="rule", text="The payee makes a demand", source=9, quote="nowhere"),
            ])

    import sys, types
    monkeypatch.setitem(sys.modules, "langchain_openai", types.SimpleNamespace(ChatOpenAI=FakeModel))
    d = ask(pipeline, g, QueryRequest(query="My cheque bounced"), range(1, 9))
    assert d.writtenBy == "language model"
    assert [c.text for c in d.claims] == ["The payee makes a demand for the payment"]
    assert len(d.verification.rejectedClaims) == 2


def test_language_model_failure_falls_back_to_quotes_and_says_so(pipeline, monkeypatch):
    g = GroundedLegalGenerator(make_settings(llm_provider="openai", openai_api_key="unused"))
    monkeypatch.setattr(gen.GroundedLegalGenerator, "_ask_language_model", lambda *_: [])
    d = ask(pipeline, g, QueryRequest(query="My cheque bounced"), range(1, 9))
    assert d.writtenBy == "quotes" and d.claims
    assert any("language model" in n for n in d.notes)


def test_nothing_is_filled_in(pipeline, generator):
    d = ask(pipeline, generator, QueryRequest(query="Someone copied my logo"), range(1, 9))
    assert not [c for c in d.claims if c.field in ("fee", "deadline")]
    for c in d.claims:
        assert c.text in next(s.content for s in d.sources if s.chunkId == c.chunkId)
