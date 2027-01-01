import hmac
from dataclasses import dataclass
from typing import Dict, List

from fastapi import HTTPException, Request, status

from app.config import Settings

ROLE_HIERARCHY: Dict[str, int] = {
    "viewer": 1,
    "analyst": 2,
    "admin": 3,
}


@dataclass
class AuthPrincipal:
    actor: str
    role: str


# Keys that earlier versions of this project published as defaults. Anyone can read them, so they never work.
PUBLISHED_KEYS = {"dev-admin-key", "dev-analyst-key", "dev-viewer-key"}


def parse_api_keys(raw: str) -> Dict[str, str]:
    """Parses comma-separated 'key:role' pairs into a dict."""
    mapping: Dict[str, str] = {}
    for pair in raw.split(","):
        key, _, role = pair.strip().partition(":")
        if key.strip():
            mapping[key.strip()] = role.strip().lower() or "viewer"
    return mapping


def check_auth_settings(settings: Settings) -> None:
    """Stops the server from starting when sign-in is on but the keys are missing, public or wrong."""
    if not settings.require_auth:
        return
    keys = parse_api_keys(settings.api_keys)
    if not keys:
        raise RuntimeError("REQUIRE_AUTH is on, but API_KEYS is empty. Set it to key:role pairs.")
    if PUBLISHED_KEYS & keys.keys() or any(len(k) < 16 for k in keys):
        raise RuntimeError("API_KEYS holds a published example key or a key shorter than 16 characters.")
    if any(role not in ROLE_HIERARCHY for role in keys.values()):
        raise RuntimeError("API_KEYS names an unknown role. Use viewer, analyst or admin.")


def authenticate_request(request: Request, settings: Settings) -> AuthPrincipal:
    if not settings.require_auth:
        # Local use without sign-in: can search and add sources, but cannot read the audit log.
        return AuthPrincipal(actor="anonymous", role="analyst")

    api_key = request.headers.get("X-API-Key", "").strip()
    if not api_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing X-API-Key header.")

    role = None
    for known, its_role in parse_api_keys(settings.api_keys).items():
        if hmac.compare_digest(known.encode(), api_key.encode()):
            role = its_role
    if not role:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key.")
    return AuthPrincipal(actor=f"key:...{api_key[-4:]}", role=role)


def require_min_role(principal: AuthPrincipal, min_role: str) -> None:
    if ROLE_HIERARCHY.get(principal.role, 0) < ROLE_HIERARCHY.get(min_role, 99):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{principal.role}' lacks permission; requires '{min_role}'.",
        )


def allowed_tiers_for_role(role: str) -> List[int]:
    """The source tiers a role may see. Applied to every search, not only to the list of sources."""
    return list(range(1, 9)) if role in ("admin", "analyst") else [1, 2, 3, 4]
