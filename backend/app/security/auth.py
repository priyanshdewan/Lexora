from dataclasses import dataclass
from typing import Dict, Set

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


def parse_api_keys(raw: str) -> Dict[str, str]:
    """Parses comma-separated 'key:role' pairs into a dict."""
    mapping: Dict[str, str] = {}
    for pair in raw.split(","):
        item = pair.strip()
        if not item:
            continue
        if ":" in item:
            key, role = item.split(":", 1)
            mapping[key.strip()] = role.strip().lower()
        else:
            mapping[item] = "viewer"
    return mapping


def authenticate_request(request: Request, settings: Settings) -> AuthPrincipal:
    if not settings.require_auth:
        return AuthPrincipal(actor="anonymous", role="admin")

    api_key = request.headers.get("X-API-Key", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-API-Key header.",
        )

    keys = parse_api_keys(settings.api_keys)
    role = keys.get(api_key)
    if not role:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key.",
        )

    masked = f"key:...{api_key[-4:]}" if len(api_key) >= 4 else "key:***"
    return AuthPrincipal(actor=masked, role=role)


def require_min_role(principal: AuthPrincipal, min_role: str) -> None:
    if ROLE_HIERARCHY.get(principal.role, 0) < ROLE_HIERARCHY.get(min_role, 99):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{principal.role}' lacks permission; requires '{min_role}'.",
        )


def allowed_tiers_for_role(role: str) -> Set[int]:
    """Example document-level permission policy by statutory authority tier."""
    if role == "admin":
        return set(range(1, 9))
    if role == "analyst":
        return set(range(1, 9))
    return {1, 2, 3, 4}
