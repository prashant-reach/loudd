"""
Capture an instaloader session for a BURNER Instagram account (username + password).

Terms of Service: logging in to scrape Instagram violates Instagram's Terms of Use.
Only do this if you accept that risk, and only with a throwaway account. Never use
your brand or personal account. The worker ignores Instagram unless
I_ACCEPT_PLATFORM_TOS_RISK=1.

Run on your own machine (interactive):
    pip install instaloader
    python capture_ig.py

It writes ./session-<username>. Base64-encode that file into IG_SESSION_B64 and
set IG_BURNER_USER. The session file is a live login credential: it is
gitignored, keep it out of version control and delete it once copied.
"""
import getpass

import instaloader

L = instaloader.Instaloader()
u = input("Burner IG username: ").strip()
pw = getpass.getpass("Password: ")
try:
    L.login(u, pw)
except instaloader.TwoFactorAuthRequiredException:
    L.two_factor_login(input("2FA code (from SMS/authenticator): ").strip())
L.save_session_to_file(f"session-{u}")
print(f"\n[OK] wrote session-{u}")
print(f"[NEXT] base64 < session-{u} | tr -d '\\n'    # -> paste as IG_SESSION_B64")
print(f"[NEXT] IG_BURNER_USER={u}")
print(f"[NEXT] delete session-{u} once it is stored in your secret manager")
