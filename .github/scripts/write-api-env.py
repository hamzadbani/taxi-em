#!/usr/bin/env python3
"""Write php/api/.env during deploy from GitHub Actions environment (see deploy.yml)."""
import os
import re
import sys
from pathlib import Path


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
    jwt = (
        os.environ.get("EM_JWT_SECRET", "").strip()
        or os.environ.get("EM_JWT_SECRET_ALT", "").strip()
    )
    ttl = os.environ.get("EM_JWT_TTL", "").strip() or "86400"
    cors = os.environ.get("EM_CORS_ORIGINS", "").strip() or "https://em-taxi.com,https://www.em-taxi.com"

    missing: list[str] = []
    if not db_name:
        missing.append("EM_DB_DATABASE (set HOSTINGER_MYSQL_DATABASE secret)")
    if not db_user:
        missing.append("EM_DB_USERNAME (set HOSTINGER_MYSQL_USER secret)")
    if len(jwt) < 32:
        missing.append(
            "JWT secret min 32 chars — set Actions secret HOSTINGER_JWT_SECRET or EM_JWT_SECRET"
        )

    if missing:
        print("Cannot write API .env — missing:", "; ".join(missing), file=sys.stderr)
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
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {out}")


if __name__ == "__main__":
    main()
