"""Reads checkable facts (periods, amounts, section references) out of legal text, in digits or in words."""
import re
from typing import FrozenSet, List, Set, Tuple

UNITS = dict(zip("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen "
                 "seventeen eighteen nineteen".split(), range(1, 20)))
TENS = dict(zip("twenty thirty forty fifty sixty seventy eighty ninety".split(), range(20, 100, 10)))
SCALES = {"hundred": 100, "thousand": 1000, "lakh": 100_000, "lakhs": 100_000, "crore": 10_000_000, "crores": 10_000_000}

_WORD = "|".join([*UNITS, *TENS, *SCALES])
_NUMBER = rf"(?:\d[\d,]*(?:\.\d+)?|(?:{_WORD})(?:(?:\s+and)?[\s\-]+(?:{_WORD}))*)(?:\s+(?:hundred|thousand|lakhs?|crores?))?"
PERIOD_RE = re.compile(
    rf"\b({_NUMBER})[\s\-]+(?:(?:clear|working|calendar|business)\s+)?(hour|day|week|month|year)s?\b", re.IGNORECASE
)
AMOUNT_RE = re.compile(
    rf"(?:₹|\brs\.?|\binr|\brupees)\s*({_NUMBER})|\b({_NUMBER})\s+rupees\b", re.IGNORECASE
)
PERCENT_RE = re.compile(rf"\b({_NUMBER})\s*(?:%|per\s?cent)", re.IGNORECASE)
SECTION_RE = re.compile(r"\b(?:sections?|sec\.|s\.|rules?|articles?)\s*(\d+[a-z]{0,2})\b", re.IGNORECASE)
FORM_RE = re.compile(r"\b(?:form\s+)?((?:INC|TM|DIR|MGT|SPICE)[\-\s]?[A-Z0-9+]{1,4})\b")
BARE_NUMBER_RE = re.compile(r"\b\d[\d,]*(?:\.\d+)?\b")
NEGATION_RE = re.compile(r"\b(?:no|not|never|nor|neither|cannot|without|unless|nothing|except)\b|n['’]t\b", re.IGNORECASE)


def to_number(text: str) -> float:
    words = text.lower().replace(",", "").replace("-", " ").split()
    total, current = 0.0, 0.0
    for w in words:
        if w == "and":
            continue
        if re.fullmatch(r"\d+(?:\.\d+)?", w):
            current += float(w)
        elif w in UNITS:
            current += UNITS[w]
        elif w in TENS:
            current += TENS[w]
        elif w == "hundred":
            current = (current or 1) * 100
        elif w in SCALES:
            total += (current or 1) * SCALES[w]
            current = 0
    return total + current


def periods(text: str) -> FrozenSet[Tuple[float, str]]:
    return frozenset((to_number(m.group(1)), m.group(2).lower()) for m in PERIOD_RE.finditer(text))


def amounts(text: str) -> FrozenSet[float]:
    return frozenset(to_number(m.group(1) or m.group(2)) for m in AMOUNT_RE.finditer(text))


def percents(text: str) -> FrozenSet[float]:
    return frozenset(to_number(m.group(1)) for m in PERCENT_RE.finditer(text))


def sections(text: str) -> FrozenSet[str]:
    return frozenset(m.group(1).lower() for m in SECTION_RE.finditer(text))


def forms(text: str) -> FrozenSet[str]:
    return frozenset(re.sub(r"[\s\-]", "", m.group(1)).upper() for m in FORM_RE.finditer(text))


def bare_numbers(text: str) -> Set[float]:
    return {to_number(m.group(0)) for m in BARE_NUMBER_RE.finditer(text)}


def unsupported_facts(claim: str, evidence: str) -> List[str]:
    """Every fact in the claim that the quoted evidence does not contain. Empty means they agree."""
    problems: List[str] = []
    known = {n for n, _ in periods(evidence)} | amounts(evidence) | percents(evidence) | bare_numbers(evidence)
    for n, unit in sorted(periods(claim) - periods(evidence)):
        problems.append(f"period of {n:g} {unit}(s)")
    problems += [f"amount of {n:g}" for n in sorted(amounts(claim) - amounts(evidence))]
    problems += [f"{n:g} per cent" for n in sorted(percents(claim) - percents(evidence))]
    problems += [f"section {s}" for s in sorted(sections(claim) - sections(evidence))]
    problems += [f"form {f}" for f in sorted(forms(claim) - forms(evidence))]
    if not problems:
        problems += [
            f"number {n:g}" for n in sorted(bare_numbers(claim) - known)
            if f"{n:g}" not in sections(evidence)
        ]
    return problems
