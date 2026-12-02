"""
Seed rdt-cli's credential file by hand from a BURNER Reddit account's cookie. Use
this when `rdt login` cannot read your browser's cookies (for example Chrome's
encrypted cookie store on macOS). rdt-cli does not need to be installed locally;
this only writes the file the worker expects.

Terms of Service: the rdt-cli path uses a logged-in session cookie instead of
Reddit's official API, which Reddit's terms do not allow. The default and
recommended Reddit path is the official OAuth API (REDDIT_CLIENT_ID /
REDDIT_CLIENT_SECRET). The worker ignores RDT_CREDENTIAL_B64 unless
I_ACCEPT_PLATFORM_TOS_RISK=1.

Get the cookie value:
  1. In your browser, open reddit.com logged in to the BURNER account.
  2. Open DevTools > Application (Storage in Firefox) > Cookies > https://www.reddit.com
  3. Copy the full Value of `reddit_session`.

Then run:  python capture_rdt_manual.py
"""
import json
import time
from pathlib import Path

val = input("Paste the reddit_session cookie value: ").strip().strip('"')
if not val:
    raise SystemExit("empty value, nothing written")

cred = {
    "cookies": {"reddit_session": val},
    "source": "manual",
    "username": None,
    "modhash": None,
    "saved_at": time.time(),
    "last_verified_at": None,
}
p = Path.home() / ".config" / "rdt-cli" / "credential.json"
p.parent.mkdir(parents=True, exist_ok=True)
p.write_text(json.dumps(cred, indent=2))
p.chmod(0o600)
print(f"\n[OK] wrote {p}")
print(f"[NEXT] base64 < {p} | tr -d '\\n'    # -> paste as RDT_CREDENTIAL_B64")
