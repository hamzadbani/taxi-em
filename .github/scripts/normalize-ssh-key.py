#!/usr/bin/env python3
"""Write HOSTINGER_SSH_KEY from env to KEY_FILE for CI SSH; normalize common paste mistakes."""
import base64
import os
import sys


def main() -> None:
    k = os.environ.get("SSH_KEY", "") or ""
    k = k.strip().strip('"').strip("'").lstrip("\ufeff")
    k = k.replace("\\r\\n", "\n").replace("\\r", "\n").replace("\\n", "\n")
    if "BEGIN" not in k and k.count("\n") <= 1:
        try:
            raw = base64.b64decode(k, validate=False)
            if raw.lstrip().startswith(b"-----"):
                k = raw.decode("ascii")
        except Exception:
            pass
    path = os.environ.get("KEY_FILE", "")
    if not path:
        print("KEY_FILE required", file=sys.stderr)
        sys.exit(1)
    parent = os.path.dirname(path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(k)


if __name__ == "__main__":
    main()
