#!/usr/bin/env python3
"""Write php/api/.env during deploy from GitHub Actions environment (see deploy.yml)."""
import hashlib
import os
import re
import sys
from pathlib import Path


def _normalize_jwt(raw: str) -> str:
    """Strip paste noise; join accidental line breaks in GitHub secret UI."""
    s = raw.strip().strip('"').strip("'").lstrip("\ufeff")
    s = s.replace("\r\n", "\n").replace("\r", "\n")
    if "\n" in s:
        s = "".join(line.strip() for line in s.split("\n") if line.strip())
    return s.strip()


def _pick_jwt() -> tuple[str, list[tuple[str, int, int]]]:
    """
    Prefer first source with normalized length >= 32; else first non-empty (may be short).
    Returns (chosen_jwt, [(env_name, raw_len, norm_len), ...]).
    """
    keys = ["EM_JWT_SECRET", "EM_JWT_SECRET_ALT", "EM_JWT_SECRET_ALT2"]
    debug: list[tuple[str, int, int]] = []
    nonempty_short = ""
    for k in keys:
        raw = os.environ.get(k) or ""
        n = _normalize_jwt(raw)
        debug.append((k, len(raw), len(n)))
        if len(n) >= 32:
            return n, debug
        if n and not nonempty_short:
            nonempty_short = n
    return nonempty_short, debug


def _expand_jwt_if_short(jwt: str) -> str:
    """PHP requires JWT_SECRET length >= 32; derive deterministically from shorter passphrases."""
    if not jwt or len(jwt) >= 32:
        return jwt
    print(
        "JWT secret is under 32 characters; using SHA-256(hex) of that value for JWT_SECRET "
        "(stable for the same GitHub secret). For new projects, prefer openssl rand -base64 48.",
        file=sys.stderr,
    )
    return hashlib.sha256(jwt.encode("utf-8")).hexdigest()


def _normalize_pasted_secret(raw: str) -> str:
    """Strip quotes / BOM / accidental newlines in pasted tokens (GitHub Secrets UI)."""
    s = (raw or "").strip().strip('"').strip("'").lstrip("\ufeff")
    s = s.replace("\r\n", "\n").replace("\r", "\n")
    if "\n" in s:
        s = "".join(line.strip() for line in s.split("\n") if line.strip())
    return s.strip()


def _dotenv_quote(val: str) -> str:
    if val == "":
        return '""'
    if re.fullmatch(r"[A-Za-z0-9_.,:/@%^&+=\-]+", val):
        return val
    esc = val.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n").replace("\r", "\\r")
    return f'"{esc}"'


def main() -> None:
    root = Path(os.environ.get("GITHUB_WORKSPACE", ".")).resolve()
    out = root / "php" / "api" / ".env"

    db_host = os.environ.get("EM_DB_HOST", "").strip() or "127.0.0.1"
    db_port = os.environ.get("EM_DB_PORT", "").strip() or "3306"
    db_name = os.environ.get("EM_DB_DATABASE", "").strip()
    db_user = os.environ.get("EM_DB_USERNAME", "").strip()
    db_pass = os.environ.get("EM_DB_PASSWORD", "")
    jwt, jwt_debug = _pick_jwt()
    jwt = _expand_jwt_if_short(jwt)
    ttl = os.environ.get("EM_JWT_TTL", "").strip() or "86400"
    cors = os.environ.get("EM_CORS_ORIGINS", "").strip() or "https://em-taxi.com,https://www.em-taxi.com"

    missing: list[str] = []
    if not db_name:
        missing.append("EM_DB_DATABASE (set HOSTINGER_MYSQL_DATABASE secret)")
    if not db_user:
        missing.append("EM_DB_USERNAME (set HOSTINGER_MYSQL_USER secret)")
    if not jwt:
        missing.append(
            "JWT secret missing — Repository → Settings → Secrets and variables → Actions "
            "(Repository secrets): HOSTINGER_JWT_SECRET or EM_JWT_SECRET or JWT_SECRET"
        )

    if missing:
        print("Cannot write API .env — missing:", "; ".join(missing), file=sys.stderr)
        for name, raw_len, norm_len in jwt_debug:
            print(f"  {name}: raw_len={raw_len} norm_len={norm_len}", file=sys.stderr)
        raise SystemExit(1)

    lines = [
        f"DB_HOST={_dotenv_quote(db_host)}",
        f"DB_PORT={_dotenv_quote(db_port)}",
        f"DB_DATABASE={_dotenv_quote(db_name)}",
        f"DB_USERNAME={_dotenv_quote(db_user)}",
        f"DB_PASSWORD={_dotenv_quote(db_pass)}",
        f"JWT_SECRET={_dotenv_quote(jwt)}",
        f"JWT_TTL={_dotenv_quote(ttl)}",
        f"CORS_ORIGINS={_dotenv_quote(cors)}",
    ]

    # Optional WhatsApp Cloud API (same keys as php/api reads via getenv; empty = disabled)
    wa_token = _normalize_pasted_secret(os.environ.get("EM_WHATSAPP_CLOUD_ACCESS_TOKEN", ""))
    wa_phone_id = os.environ.get("EM_WHATSAPP_CLOUD_PHONE_NUMBER_ID", "").strip()
    wa_to = os.environ.get("EM_WHATSAPP_NOTIFY_TO", "").strip().replace(" ", "").replace("\t", "")
    wa_version = os.environ.get("EM_WHATSAPP_GRAPH_VERSION", "").strip() or "v25.0"
    wa_enabled = os.environ.get("EM_WHATSAPP_NOTIFY_ENABLED", "").strip()
    if wa_token or wa_phone_id or wa_to or wa_enabled:
        lines.append("")
        lines.append("# WhatsApp reservation notifications (optional)")
    if wa_token:
        lines.append(f"WHATSAPP_CLOUD_ACCESS_TOKEN={_dotenv_quote(wa_token)}")
    if wa_phone_id:
        lines.append(f"WHATSAPP_CLOUD_PHONE_NUMBER_ID={_dotenv_quote(wa_phone_id)}")
    if wa_to:
        lines.append(f"WHATSAPP_NOTIFY_TO={_dotenv_quote(wa_to)}")
    if wa_token or wa_phone_id or wa_to:
        lines.append(f"WHATSAPP_GRAPH_VERSION={_dotenv_quote(wa_version)}")
    if wa_enabled:
        lines.append(f"WHATSAPP_NOTIFY_ENABLED={_dotenv_quote(wa_enabled)}")

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {out}")


if __name__ == "__main__":
    main()
