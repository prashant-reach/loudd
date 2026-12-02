"""
Import an Instagram session from a browser that is ALREADY logged in to a BURNER
account. No password or 2FA prompt, and Instagram already trusts that browser
session, so it triggers far fewer login challenges than capture_ig.py.

Terms of Service: logging in to scrape Instagram violates Instagram's Terms of Use.
Only do this if you accept that risk, and only with a throwaway account. The worker
ignores Instagram unless I_ACCEPT_PLATFORM_TOS_RISK=1.

Run natively on your own machine (not in Docker; it reads local browser cookies):
    pip install instaloader browser_cookie3
    python capture_ig_browser.py            # defaults to firefox
    python capture_ig_browser.py chrome     # if the burner is logged in on Chrome

Firefox is the most reliable on macOS (Chrome encrypts cookies via the Keychain and
may prompt or fail). Log in to the burner account in that browser first.

It writes ./session-<username>, which is a live login credential: it is gitignored,
keep it out of version control and delete it once copied into IG_SESSION_B64.
"""
import sys

import browser_cookie3
import instaloader

browser = (sys.argv[1] if len(sys.argv) > 1 else "firefox").lower()
loader = getattr(browser_cookie3, browser, None)
if loader is None:
    raise SystemExit(f"Unknown browser '{browser}'. Use: firefox | chrome | edge | safari")

cj = loader(domain_name="instagram.com")
L = instaloader.Instaloader(max_connection_attempts=1)
L.context._session.cookies.update(cj)

user = L.test_login()
if not user:
    raise SystemExit(
        f"Not logged in to Instagram in {browser}. Open {browser}, log in to the burner "
        f"account, then re-run."
    )
L.context.username = user
L.save_session_to_file(f"session-{user}")
print(f"\n[OK] imported session for @{user} -> session-{user}")
print(f"[NEXT] base64 < session-{user} | tr -d '\\n'    # -> paste as IG_SESSION_B64")
print(f"[NEXT] IG_BURNER_USER={user}")
print(f"[NEXT] delete session-{user} once it is stored in your secret manager")
