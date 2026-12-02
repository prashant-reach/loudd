"""
Seed a twscrape accounts.db for a BURNER X account using browser cookies. Skipping
the password login flow means far fewer login challenges.

Terms of Service: twscrape uses X's private web API with a logged-in account, which
violates X's Terms of Service. Only do this if you accept that risk, and only with
a throwaway account. The worker ignores X unless I_ACCEPT_PLATFORM_TOS_RISK=1.

Get the two cookies from a browser logged in to the burner account:
  DevTools > Application (Storage in Firefox) > Cookies > https://x.com
  copy the values of `auth_token` and `ct0`.

Then run on your own machine:
    pip install twscrape
    python capture_x.py

It writes ./accounts.db (gitignored). That file is a live login credential: base64
it into X_ACCOUNTS_DB_B64, then delete it.
"""
import asyncio
import os

from twscrape import API, gather


async def main() -> None:
    u = input("Burner X username (no @): ").strip()
    email = input("Burner X email: ").strip()
    auth = input("auth_token cookie value: ").strip()
    ct0 = input("ct0 cookie value: ").strip()

    api = API("accounts.db")
    await api.pool.add_account(
        u, "unused-with-cookies", email, "unused-with-cookies",
        cookies=f"auth_token={auth}; ct0={ct0}",
    )
    # Quick sanity check that the cookies actually authenticate.
    test_query = (os.environ.get("X_QUERIES", "").split(",")[0].strip() or "news")
    try:
        tweets = await gather(api.search(f"{test_query} lang:en", limit=3))
        print(f"[OK] cookies work: sample search returned {len(tweets)} tweets")
    except Exception as e:
        print(f"[WARN] search test failed ({e}); cookies may be stale. Re-copy them and retry.")

    print("\n[OK] wrote accounts.db")
    print("[NEXT] base64 < accounts.db | tr -d '\\n'    # -> paste as X_ACCOUNTS_DB_B64")
    print("[NEXT] delete accounts.db once it is stored in your secret manager")


asyncio.run(main())
