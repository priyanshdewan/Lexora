"""
How well a passage covers a question, measured the same way whichever ranking method found it.

Ranking scores (RRF, lexical, Cohere, cross-encoder) live on different scales and only say which passage
is best, not whether the best one is good enough. This score answers the second question:
4 points for each question word that names the act's subject, 3 more for each one that names what the section
is about, and 1 for any other word in its text, so that a long section cannot win on stray words.
Words that mean many things ("phone", "company") count half.
"""
import re
from functools import lru_cache
from typing import FrozenSet, Iterable, List, Optional, Set, Tuple

from app.ingestion.seed_corpus import search_hints
from app.schemas.legal import LegalChunk

COMMON_WORDS: Set[str] = set((
    "the and for are was were has have had not but nor with within without from into onto upon over under about after "
    "before between during until while this that these those there here they them their his her hers him she its our ours "
    "you your yours who whom whose which what when where why how can could may might must shall should will would does did "
    "done doing been being any all each every some such only also than then too very just more most much many other another "
    "same own per via out off get got need want ago give gave take took make made say said says tell told know help please "
    "someone something anyone anything still now yet even because since last next first new old one two three "
    "day days week weeks month months year years inr rupees rupee 000 lakh act law laws legal section sections procedure "
    "process steps step apply applies right rights india indian case person people time file filed filing"
).split())

ACT_TOPIC_POINTS = 4
SECTION_POINTS = 3
TEXT_POINTS = 1


@lru_cache(maxsize=20000)
def stem(word: str) -> str:
    for ending in ("ies", "ing", "ed", "es", "s"):
        if word.endswith(ending) and len(word) - len(ending) >= 4:
            return word[: -len(ending)] + ("y" if ending == "ies" else "")
    return word[:-1] if word.endswith("e") and len(word) > 4 else word


def words_of(text: str) -> FrozenSet[str]:
    return frozenset(
        stem(w) for w in re.findall(r"[a-z0-9]+", text.lower()) if len(w) > 2 and w not in COMMON_WORDS
    )


@lru_cache(maxsize=4000)
def _passage_words(title: str, terms: str, heading: str, text: str) -> Tuple[FrozenSet[str], ...]:
    topic, _, section = terms.partition("|")
    if not terms:
        # Sources people add have no everyday words listed, so their headings say what they are about.
        return words_of(f"{title} {heading}"), words_of(heading), words_of(text)
    return words_of(f"{title} {topic}"), words_of(f"{heading} {section}"), words_of(text)


def _sets(chunk: LegalChunk) -> Tuple[FrozenSet[str], ...]:
    m = chunk.metadata
    return _passage_words(m.document_title, m.search_terms, m.section_title, chunk.text)


@lru_cache
def weak_words() -> FrozenSet[str]:
    return words_of(search_hints()["weak_words"])


def topic_matches(question: str, chunk: LegalChunk) -> FrozenSet[str]:
    return words_of(question) & _sets(chunk)[0]


def on_topic(question: str, chunk: LegalChunk) -> bool:
    """Shared words in the text are not enough: the question must touch the act's subject or name the section."""
    return bool(topic_matches(question, chunk)) or names_section(question, chunk)


def about_section(question: str, chunk: LegalChunk) -> bool:
    """Whether the question says something about this section itself, and not only about its act."""
    return bool(words_of(question) & _sets(chunk)[1]) or names_section(question, chunk)


def evidence_score(question: str, chunk: LegalChunk) -> float:
    asked = words_of(question)
    topic, section, text = _sets(chunk)
    if not chunk.metadata.search_terms:
        section = section - topic  # here one heading gives both sets, and a word counts once
    score = (
        ACT_TOPIC_POINTS * (len(asked & topic) - len(asked & topic & weak_words()) / 2)
        + SECTION_POINTS * len(asked & section)
        + TEXT_POINTS * len((asked & text) - topic - section)
    )
    if names_section(question, chunk):
        score += ACT_TOPIC_POINTS
    return float(score)


def names_section(question: str, chunk: LegalChunk) -> bool:
    number = chunk.metadata.section_number.lower().removeprefix("section ").strip()
    return bool(number) and bool(
        re.search(rf"\b(?:section|sections|s\.|sec\.?|article|rule)\s*{re.escape(number)}\b", question.lower())
    )


def uncovered_topic(question: str, chunks: Iterable[LegalChunk]) -> Optional[str]:
    """
    Names the subject when a question is mostly about a field of law the library does not hold,
    even though a stray word ("house", "bank") also appears in an act that it does hold.
    """
    asked = words_of(question)
    passages: List[LegalChunk] = list(chunks)
    # Sources people add can cover these subjects, so only count words that no passage's title explains.
    titles = frozenset().union(*(words_of(c.metadata.document_title) for c in passages)) if passages else frozenset()
    covered = max((len(topic_matches(question, c)) for c in passages), default=0)
    if any(names_section(question, c) for c in passages):
        covered += 1
    best, best_count = None, 0
    for topic, words in search_hints()["not_covered"].items():
        count = len((asked & words_of(words)) - titles)
        if count > best_count:
            best, best_count = topic, count
    return best if best_count and best_count >= covered else None
