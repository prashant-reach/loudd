---
# ─────────────────────────────────────────────────────────────────────────────
# channel.md — the one file that tells Loudd WHO this channel is.
#
# Every agent (researcher, scriptwriter, critics, caption writer, editor brief,
# analyst, manager chat) reads this frontmatter at runtime. Change it, and the
# next run writes for your channel. Hosts live in bible/hosts/<slug>.md.
#
# This repo ships a fictional demo channel, "Quiet Money", a calm personal-
# finance Reels channel for young salaried Indians. Replace everything below
# with your own channel.
# ─────────────────────────────────────────────────────────────────────────────

name: Quiet Money
handle: "@quietmoney.demo"
tagline: Three friends who've done this before, sitting next to you while you figure out if you're doing okay.
platform: Instagram Reels
niche: personal finance
audience: Salaried 22-40 year olds in India who earn decently, invest a little, and quietly worry they are behind.
region: India
geo: IN # ISO country code used for Google Trends and YouTube regionCode
language: English, with the occasional natural Hindi phrase
currency: INR

# Appended to every caption. Keep it honest for your niche (finance, health and
# legal content usually needs one).
disclaimer: "Educational content, not investment advice. Talk to a SEBI-registered adviser before acting."

hashtags:
  broad: ["#personalfinance", "#moneytips"]
  niche: ["#financeindia", "#indianinvestor", "#mutualfunds", "#taxindia"]
  branded: ["#quietmoney"]

# Words the linter blocks in script bodies (your brand, sponsors, products).
# A script can still mention them deliberately via a brand_drop tag.
brand_terms: ["quiet money"]

research:
  # Topic lanes the Researcher must cover in every batch. Keys are free-form.
  lanes:
    am-i-okay: "A worry the viewer actually carries about whether they are on track (savings, salary, investing, debt)."
    basics: "Unglamorous money plumbing people get wrong (tax filing, PF, insurance, credit score)."
    news: "A headline that actually changes something for a salaried viewer. At most one per batch."
  max_news_per_batch: 1

  youtube:
    trending_queries:
      - personal finance India
      - mutual funds India
      - income tax India explained
      - SIP investing India
      - term insurance India
    beginner_queries:
      - how to start investing for beginners India
      - how to manage money in your 20s India
      - what to do with first salary India
      - how much should I save every month India
      - am I investing enough India

  reddit:
    subreddits:
      - { name: IndiaInvestments, sort: hot, limit: 25 }
      - { name: personalfinanceindia, sort: hot, limit: 25 }
      - { name: IndiaTax, sort: hot, limit: 20 }
      - { name: FIRE_Ind, sort: new, limit: 15 }

  rss:
    - { name: Economic Times Wealth, url: "https://economictimes.indiatimes.com/wealth/rssfeeds/837555174.cms" }
    - { name: Livemint Money, url: "https://www.livemint.com/rss/money" }
    - { name: Moneycontrol Personal Finance, url: "https://www.moneycontrol.com/rss/personalfinance.xml" }

  trends_keywords:
    - mutual fund
    - SIP
    - income tax
    - home loan
    - credit card
    - fixed deposit
---

# Channel: Quiet Money (demo)

> **Three friends who've done this before, sitting next to you while you figure out if you're doing okay.**

This is the fictional example channel that ships with Loudd. It exists so the
whole pipeline runs out of the box and so you can see what a complete set of
bibles looks like. Nothing here describes a real person or a real channel.

## What the channel is for

Most money content tells the viewer what they should be doing, which mostly
makes them feel they are not doing it. Quiet Money answers the question people
actually carry around: *am I doing okay?* The usual answer is "yes, and here is
how you can tell."

## The hosts

Three invented hosts at three different stages, one host per post:

- **Maya** (27, product designer in Pune): the friend who just figured this out for herself. First salaries, credit cards, rent vs EMI.
- **Ravi** (46, twenty years in bank operations, now teaches part-time): the friend who's been doing this for 20 years and is still figuring some things out. News without panic, the long view, parents' money.
- **Neel** (34, chartered accountant turned teacher): the friend who'll walk you through how to think about it. Tax, insurance, and the paperwork, on paper.

Their full persona pages live in `hosts/`.

## What the channel is not

- Not a stock-tips or trading channel.
- Not a marketing channel for any product. No "link in bio", no "DM me".
- Not urgent. No "STOP doing this", no countdowns, no fear hooks.
- Not preachy. No "5 things you must do", no motivational close.

## Making it yours

1. Edit the frontmatter above (name, handle, audience, region, hashtags, research sources).
2. Replace `hosts/*.md` with your hosts (one file per host; the filename is the host slug).
3. Rewrite `voice.md`, `anti-patterns.md` and the `ips/` you want to run.
4. Keep `anti-ai-tells.md`. It is niche-independent and does most of the quality work.
5. Swap `knowledge/` (the reference pack the agents can cite) for your niche.

See `docs/customizing.md` in the repo root for the full walkthrough.
