# Anti-AI Tells

> The single most important file in the system. If a script reads as AI-written, every other rule we follow doesn't matter — the channel dies in week 3.
>
> The Scriptwriter agent reads this on every generation. The Linter machine-checks against it. The AnxiousViewer critic enforces the spirit of it.

---

## The core principle

> **A great Quiet Money script reads like one of the hosts was unfortunately stopped at a chai stall by someone with a notebook.**

It is not polished. It is not balanced. It is not informative. It is *interrupted* — by a thought, a memory, a number that surprised the host as much as the viewer.

If a script reads like an essay, it fails.
If a script reads like a LinkedIn post, it fails.
If a script reads like an explainer with feelings sprinkled in, it fails.

---

## The second principle — it has to FLOW

> **The lines have to run into each other the way one person's talking does. Each line picks up where the last one left off.**

This is the failure we see most often, and it's the one that makes a script feel "AI" even after every word-level tell is gone: **the lines are all clean and correct, but they sit next to each other like separate captions instead of flowing like continuous speech.** Disconnected, evenly-chopped lines are their *own* 2026 AI tell — the "trying-too-hard-to-sound-human staccato bot."

Real talking has **connective tissue** — the small words that carry one thought into the next: *"so"*, *"and then"*, *"which is why"*, *"but here's the thing"*, *"the thing is"*, *"anyway"*, *"see"*, *"look"*, *"and honestly"*, *"so basically what happened was"*. These aren't filler. They're the joints. Strip them all out and you get a list of facts, not a person speaking.

**The fix for AI-essay-rhythm is NOT all-fragments.** It's *variance with connection*: a flowing sentence, then a short punchy one, then a fragment, then a line that picks up the previous thread with "so" or "which is why." The mix is the human signal — not the chop.

**The read-aloud test (do this on every script):** read all the beats top to bottom as one continuous take, like the host is actually saying it on camera in one breath of thought. If you hit a spot where one line doesn't naturally lead into the next — where you'd have to reset to a blank page in your head — that join is broken. Add the connective word a real person would say there.

---

## Part 1 — How AI sounds (the tells)

These are the patterns AI-generated content falls into by default. Every one is a hard fail or hard warning in the Linter.

### A0. Punctuation tells (hard fail — these are loudest)

| Character / pattern | Why it's a tell |
|---|---|
| **Em dash `—` (U+2014)** | THE dead giveaway of AI writing in 2026. Real people type hyphens, never em dashes. Banned everywhere — including titles, hooks, beats, captions, brief notes. Use a period, comma, "and", "but", parens, or two hyphens instead. |
| **En dash `–` (U+2013) used as a sentence break** | Same — banned. |
| **Triple-dot ellipsis `…` (U+2026)** | Used by AI to feign trailing-off thought. Use three periods if you must, or just end the sentence. |
| **Smart quotes "" "" '' '' as emphasis quotes inside a line** | AI tic. Plain quotes only when actually quoting a person. |
| **Long parenthetical asides (often nested)** | Tells. Sentence-level humans don't write `(though, importantly, this is the exception)`. |
| **Long clause-chains in an even, essay-flowing rhythm** | AI prose rhythm. But the fix is NOT chopping everything into fragments (that's its own AI tell — see "The second principle" above). Mix lengths, and join thoughts with spoken connectors ("so", "and then", "but"). |
| **Every line the same length, clipped, no connectors between them** | The staccato-bot tell. Reads as disconnected captions, not speech. Lines must flow into each other (see Part 2, section K). |

If a beat or hook contains an em dash, the linter rejects it. Rewrite using:
- A period and a new sentence
- A comma + connector ("and", "but", "so")
- Parentheses (sparingly)
- "Wait —" → "Wait." or "Wait,"

### A. Hedge adverbs (hard fail)

| Word | Why it's a tell |
|---|---|
| "Essentially" | AI's favorite throat-clearer. Nobody actually says this in conversation. |
| "Fundamentally" | Same |
| "Basically" | Same — unless used for genuine simplification of complex idea |
| "Of course" | Pre-emptive acknowledgement that nobody asked for |
| "It's worth noting" | A sentence that announces it's about to be useful |
| "Importantly" | If it were important, the line would show that |
| "Significantly" | Quantifier with no quantity |
| "Notably" | Same as "Importantly" |
| "Naturally" | Marketing-speak |
| "Crucially" | Manufactured stakes |
| "Indeed" | Nobody under 60 says this |
| "Moreover" / "Furthermore" / "Additionally" | Essay connectives — kill on sight |
| "However" *as a sentence opener* | Writes too cleanly. Real speech says "but" or "no wait." |

### B. Symmetric/listy structure (hard fail)

AI loves three-bullet thinking. Real speech doesn't.

| Pattern | Why it's a tell |
|---|---|
| "First X. Second Y. Third Z." | Listy logic is essay-brain, not Insta |
| Three parallel-construction sentences in a row | The grammar betrays the machine |
| Bullet lists *spoken aloud* | Banned in scripts — no "number 1, number 2, number 3" delivery |
| Pre-announced count ("There are three things here") | Listicle-in-disguise |
| Closing summary that repeats the openings ("So we saw X, Y, and Z") | Essay-conclusion structure |

**Allowed exception**: a *deliberate* two-beat or three-beat structure when the rhythm itself is the point (Ravi's "hold on, the better way to put it is…"). Test: would a human in normal conversation also break it into beats? If yes, allowed.

### C. Conclusion verbs (hard fail)

These verbs mark essay-conclusion mode. Banned in scripts.

| Verb | Replace with |
|---|---|
| "Demonstrates" | "shows" / "proves" / actual specifics |
| "Showcases" | "shows" |
| "Highlights" | actual specifics |
| "Illustrates" | "shows" / actual specifics |
| "Indicates" | "means" / "suggests" |
| "Represents" | actual specifics |
| "Encompasses" | (delete the sentence; it doesn't say anything) |
| "Constitutes" | (delete the sentence) |
| "Underscores" | (delete the sentence) |

### D. Encyclopedic openers (hard fail)

| Pattern | Example | Why it's a tell |
|---|---|---|
| Definitional open | "Diversification is the practice of…" | Wikipedia mode |
| Topic-announcing open | "Today we're going to look at…" | YouTube-brain |
| "The reality is…" / "The truth is…" | "The truth is, most people don't…" | AI's favorite preamble |
| "Many people / Most people / A lot of people" | "Most people don't realize…" | Generic, anchorless |
| "In today's world / In today's economy" | "In today's economy, investing has changed…" | Pure filler |
| "When it comes to…" | "When it comes to investing, there are several…" | AI's signature open |

### E. Generic anchors (hard fail)

Anchors must be **specific** — a real name, a real number, a real date, a real place. Generic anchors give away the AI.

| Generic (AI) | Specific (human) |
|---|---|
| "A friend of mine…" | "Anuj from my floor at the office" |
| "I once spoke with someone who…" | "My cousin Rishi, last Diwali at our family dinner" |
| "Some time back…" | "In December 2022" |
| "A young professional in Mumbai…" | "A fintech PM who DMed me last Thursday" |
| "Many investors…" | "Three people on my college WhatsApp group" |
| "Recently I noticed…" | "Yesterday morning while I was making chai" |

The Linter requires: **at least one anchor in every script must include a name, a place, or a date.** Generic anchors only allowed if there's a specific anchor elsewhere.

### F. Round numbers (soft fail)

AI defaults to round numbers. Humans remember specific ones.

| Round (AI) | Specific (human) |
|---|---|
| "₹10 lakh" | "₹9.4 lakh" |
| "Around ₹50,000" | "₹47,200" |
| "Roughly 30%" | "31.8%" |
| "A few thousand rupees" | "₹3,400" |
| "Approximately" *(any number after this)* | (delete "approximately" — give the specific) |

**Allowed exception**: when the round number is the point (e.g., "₹1 crore" as a milestone, "10x" as a multiplier).

### G. Adverb pile-up (hard fail)

AI stacks adverbs. Humans don't.

| AI | Human |
|---|---|
| "Actually really significantly important" | "Important" or "huge" or "matters" |
| "Quite genuinely surprising" | "Surprising" or just *show* the surprise |
| "Truly remarkably impressive" | "Impressive" or actual specifics |

Linter rule: **no more than 1 adverb per sentence, max 3 per script.**

### H. Idea bloat (hard fail)

AI defaults to five points when two would do. Real Insta scripts have **one anchor and one payoff.**

- Linter rule: **scripts have ≥ 1 explicit anchor and ≤ 2 payoffs.** Three or more payoffs and the script gets rejected as "essay-mode."

### I. Tell-don't-show (hard fail)

| Tell (AI) | Show (human) |
|---|---|
| "This was surprising" | (let the surprise land — no narration of the reaction) |
| "I learned something important" | (just say the thing) |
| "It changed my perspective" | (show what changed) |
| "It made me realize" | (just say what was realized) |
| "Here's the kicker" | (deliver the kicker; never announce it) |
| "What's interesting is…" | (just be interesting) |

### J. Pre-emptive objection handling (hard fail)

AI defends arguments before they're attacked. Humans don't.

| AI | Human |
|---|---|
| "Now, you might ask, what about…" | (just address it if relevant; otherwise don't) |
| "Of course, this isn't for everyone, but…" | (cut the disclaimer; trust the viewer) |
| "It's important to note that…" | (delete the preamble; give the note) |
| "While it's true that X, we should consider Y" | "Yes X. But also Y." |

### K. Even pacing (soft fail — harder to detect, kills retention)

AI defaults to similar-length sentences. Real speech has wild variance.

**Pattern of a real script**:
- One long sentence that builds (8-14 words)
- One fragment (2-4 words)
- One mid-length pivot (5-8 words)
- One specific number/name (3-5 words)
- One question (3-7 words)

If five consecutive sentences are within 2 words of each other in length, the Linter flags it.

### L. "We" / "us" overuse when "I" is meant (hard fail)

AI defaults to we-voice. Hosts on this channel speak as **individuals** — "I" not "we" — except when the post explicitly involves multiple hosts.

| AI | Human |
|---|---|
| "We've all been there" | "I've been there" or cut entirely |
| "We need to think about…" | "I think about…" |
| "Our generation…" | "My generation" or "people my age" or specific |

---

## Part 2 — How a human sounds (the positive patterns)

These are the things great scripts *do* — not just the absence of tells.

### A. Restarts and self-corrections

> *"Last quarter I— actually no, the better example is December."*

The mid-sentence reset is one of the strongest authenticity signals available. Ravi's "hold on, the better way to put it is…" is the institutionalized version. BUT this is seasoning, not a quota: use it only when it genuinely fits, and AT MOST once in a script. A self-correction inserted for effect, or stacked with a "wait" pivot and a pile of fragments, reads as performed and gimmicky, which is worse than a plain honest line. When in doubt, say it plainly.

### B. Specific named people in specific contexts

> *"Anuj from my floor at the office, same batch as me, joined six months before I did…"*

A name + a place + a time is the difference between essay and lived experience. AI will reach for "a colleague"; humans reach for "Anuj."

> **IMPORTANT — do NOT manufacture this.** Scriptwriters, human and AI, drift into inventing a named friend on almost every script ("my friend Rohan panicked", "my friend Priya asked me") and it reads as a transparent device, the opposite of genuine. A named person is only powerful when the host ACTUALLY lived that moment (it's in their bible) or the topic is literally about a real specific person. The default and best anchor is the host's OWN first-person situation ("last year I almost bought a ₹1.4 cr flat") or a real number/date/place. Inventing a friend to satisfy "be specific" is itself an AI tell now. First person beats a made-up friend, every time.

### C. Specific time anchors

> *"Last Tuesday morning, when I opened my broker app…"*

Not "recently." Not "some time back." A specific time. The viewer feels the moment.

### D. Asymmetric structure

Real scripts have weird shapes. One long opener, a fragment, a question, a longer payoff, a fragment. The shape itself signals human authorship.

### E. The "wait" pivot

Mid-stream re-direction. The host catches themselves and reframes.

> *"…and that's why I bought it. Wait, no. That's why I almost bought it. The actual reason is dumber."*

### F. Sensory specificity

> *"I was making chai. My mom walked in. She saw the trading app open and asked if I was gambling. That conversation is the post."*

Specific object, specific room, specific person, specific question. The viewer is *there*.

### G. Letting the listener do work

Real speech under-explains because the speaker trusts the listener.

> *"₹4 crore. They paid the invoice and kept selling it."*

Doesn't explain "this means they ignored the recommendation." Trusts the listener. The space the listener fills is what makes the line stick.

### H. Conversational verbs

| Essay verb | Conversational verb |
|---|---|
| "Purchased" | "bought" |
| "Acquired" | "got" |
| "Utilized" | "used" |
| "Implemented" | "did" |
| "Allocated" | "put" |
| "Generated" | "made" |
| "Compensated" | "paid" |
| "Engaged with" | "talked to" |

### I. Fragments

Real speech has fragments. Scripts should too.

> *"Three years. ₹4 crore. The exact same product."*

Three fragments in a row. No verb in the second or third. Lands harder than any complete sentence would.

### J. Genuine reaction-words

The host's actual reaction, used sparingly:
- "Honestly"
- "No, actually"
- "Wait what"
- "Bhai"
- "*Yaar*"
- "Look,"

These work because they're earned by the moment, not pasted in for flavor.

### K. Flow and connective tissue (the most-missed positive pattern)

Lines must **run into each other** like one person talking, not stack like separate captions. The joints are small spoken connectors that carry one thought into the next:

- **Cause/consequence**: "so", "which is why", "that's why", "so what I did was"
- **Sequence**: "and then", "so then", "after that", "and the next thing"
- **Contrast/turn**: "but here's the thing", "but the weird part is", "except", "only"
- **Picking the thread back up**: "the thing is", "see", "look", "anyway", "honestly", "and that's the part nobody tells you"

These reference back to what was just said — with "that", "this", "it", "so" — instead of restarting the topic each line. A pronoun pointing back ("and that's the number I check") is what makes line 4 feel like it belongs to line 3.

**Before (disconnected — reads AI even though every word is clean):**
> "I opened my SIP in 2021. The returns were flat for 18 months. I almost stopped it. Flat returns are normal early on. The SIP is fine now."

**After (it flows — same facts, connected):**
> "I opened my SIP in 2021, and for the first 18 months it just sat there. Flat. I almost stopped it, honestly. But that flatness early on? That's normal. And the same SIP is the one carrying my portfolio now."

Same five facts. The second one is a person talking. The connectors ("and", "but", "honestly", "that flatness") and the back-references are the whole difference.

### L. Rhythm variance (the shape of real speech)

Real talking varies wildly in sentence length, and the variance is *organic*, not patterned. A natural beat sequence might go: a flowing 16-word setup, then a 3-word fragment, then a connected 9-word follow-on, then a question. Don't make every line short (staccato-bot) and don't make every line long (essay-bot). Let the thought decide the length, the way it does when you actually talk.

---

## Part 3 — The rewrite drills (before/after)

### Drill 1 — Hedge cleanup

**AI**:
> "Essentially, it's worth noting that diversification is fundamentally important for long-term wealth creation. Many investors fail to realize this."

**Human**:
> "My friend Anuj put his entire bonus into one power-sector stock in 2022. ₹12 lakh. He told me 'one stock is enough if it's the right one.' He learned what diversification means the expensive way."

### Drill 2 — Listy → asymmetric

**AI**:
> "There are three reasons why people fail at investing. First, they lack discipline. Second, they chase returns. Third, they ignore fees."

**Human**:
> "I chased a 28% return fund last year. Paid 2.4% in fees. Net of inflation, I'd have been better off in an FD. Try explaining that to my dad."

### Drill 3 — Encyclopedic → mid-action

**AI**:
> "When it comes to ULIPs, many investors are unaware of the high commission structures. Today we'll explore why."

**Human**:
> "This insurer's new ULIP charges 1.35% in year one. I'm looking at the brochure on my iPad right now. Let me show you the line they hope you don't read."

### Drill 4 — Tell → show

**AI**:
> "This realization changed my approach to money completely."

**Human**:
> "I cancelled the SIP that night. Three years later I started a different one. The new one has 40% of my salary in it. That's the only thing different."

### Drill 5 — "We" → "I"

**AI**:
> "We've all wondered whether buying a house at 30 is the right move."

**Human**:
> "I almost bought a house last year. ₹1.4 cr, a 2BHK in Pune. I'd run the math six times. The seventh run is why I didn't do it."

---

## Part 4 — Machine-detectable tells (Linter regex)

The Linter checks every generated script for the following before it can pass to human review.

```
HARD FAIL on regex match:
/\b(essentially|fundamentally|of course|it's worth noting|importantly|notably|naturally|crucially|indeed|moreover|furthermore|additionally)\b/i
/^However,/m
/\b(demonstrates|showcases|highlights|illustrates|indicates|encompasses|constitutes|underscores)\b/i
/(In today's (world|economy|market)|When it comes to|The reality is|The truth is)/i
/\b(many people|most people|a lot of people)\b/i
/\bHere's the kicker\b/i
/\bWhat's interesting is\b/i
/\bIt's important to note\b/i
/\bNow, you might (ask|wonder|think)/i
/\bWhile it's true that\b/i

SOFT WARN on patterns:
- Three sentences in a row with parallel construction (regex on sentence-start patterns)
- More than 2 adverbs in a single sentence
- More than 3 round numbers (₹1 lakh / ₹10 lakh / ₹1 cr) without a specific number anywhere
- Sentence length variance below threshold (5 consecutive sentences within ±2 words of each other)
- "We"/"us"/"our" count > 4 in a solo script
- "I" count > 8 (the I-overuse cap from anti-patterns.md C.4)
```

---

## Part 5 — The scriptwriter directive

When the Scriptwriter agent generates content, this directive is appended to every prompt:

> *"You are writing for a host who would be embarrassed to sound like an AI. If a single sentence in your output could appear in an AI-generated LinkedIn post, rewrite it. Specific names, specific numbers, specific dates, specific rooms. Asymmetric structure. Fragments allowed. Hedges banned. If you wrote 'essentially' or 'of course' or 'demonstrates' or 'when it comes to' anywhere — the post fails. Read it aloud to yourself. If your mouth refuses any line, cut it."*

This directive is non-negotiable. If the Scriptwriter agent ever produces a script with hard-fail patterns, the orchestrator escalates to a model retry; if it fails twice, it's flagged for engineering review of the prompt.
