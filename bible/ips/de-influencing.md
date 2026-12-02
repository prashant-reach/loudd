# IP: De-Influencing

> **Two real options sitting next to each other, drawn out calmly, so the viewer can see their own situation in the comparison.** We don't pick a winner. We put both lives on the same screen, with real rupee numbers, and let the viewer decide which one is theirs.

**Owners**: Neel (primary, owns the handwritten frameworks). Ravi secondary for the longer-horizon money comparisons. Maya for the lifestyle-cost ones close to her age.
**Cadence**: Weekly.
**Mode**: Flagship-adjacent (a steady recurring slot, not daily).

---

## Why this IP exists

Most "de-influencing" content is just influencing in the other direction. It says "you're being scammed", "the truth they don't want you to know", and it leaves the viewer more agitated than before, just pointed at a different shelf. That's the wrong lane for us. The contrarian-outrage version belongs to other creators, and the viewer who finds us is tired of being told they're a victim.

Our version is quieter. We take two real choices people actually agonize over, the ₹50,000 EMI car versus the ₹0 EMI one, renting versus buying in the same city in the same year, and we lay them side by side with the actual numbers. No verdict pushed. The viewer looks at the two columns and recognizes which one is closer to their life, and that recognition does the calming. They walk away thinking "okay, I can see mine now", not "I've been lied to".

Think of the "Strategy 1 vs Strategy 2" page in a good textbook. Two paths, same axes, drawn honestly. The respect is in not telling the viewer which column is right for them, because we genuinely don't know their life, and saying so out loud is the whole point.

## The structural pattern (every post follows this)

1. **Name the fork** - the two options, stated flat and neutral, no loaded adjectives ("renting vs buying, same city, same year")
2. **Set the shared axes** - what we're holding equal so the comparison is fair (same salary, same city, same 5-year window). This is the trust move. The viewer has to believe we didn't rig it.
3. **Build column A** - the real numbers for option one, slowly, on screen
4. **Build column B** - the real numbers for option two, on the same axes, right next to A
5. **Refuse the verdict** - say it plainly: "I'm not going to tell you which one. Look at the two and you'll know which is yours." Hand it back.
6. **Settle** - the viewer leaves able to see their own situation in one of the two columns, calmer, not sold.

## Topic candidates (organized by host)

### Neel's de-influencing posts (the handwritten side-by-sides)
- *₹10L car on a loan vs ₹4L car paid in cash, both at 5 years* - same person, same salary, what each one actually costs once you count the EMI interest and the resale
- *Renting vs buying, same city, same year* - Pune, ₹85L flat vs a ₹28k rent, the 7-year column for each with the down payment invested on the rent side
- *₹0 EMI lifestyle vs ₹50,000 EMI lifestyle, same ₹1.4L take-home* - what's actually left to live on, and what each one buys, drawn as two columns
- *Term + index fund vs a single ULIP* - same ₹50k a year, two columns over 15 years, no "ULIPs are a scam", just the two numbers

### Ravi's de-influencing posts (the longer-horizon ones)
- *Mumbai vs Indore on a 15 LPA salary* - rent, commute, what lands in the account at month-end, drawn flat for both cities
- *Old tax regime vs new, on ₹18L with a home loan vs without* - two viewers, same income, the actual take-home for each, no recommendation
- *Stay-and-grow vs job-hop for a 30% hike* - the ₹22L-staying column vs the ₹28L-switching column over 4 years, counting the ESOP you'd forfeit

### Maya's de-influencing posts (the close-to-her-age lifestyle ones)
- *₹70k Goa trip now vs the same ₹70k as an SIP for 5 years* - both columns shown, and she says outright she'd take the trip some years, the SIP other years
- *iPhone on a 9-month EMI vs the older model paid outright* - the real cost of each at the end of the year, side by side, on a first-job salary

## Anti-patterns specific to this IP

- ❌ "The truth they don't want you to know" / "you're being scammed" - wrong lane entirely, that's contrarian-outrage, not us
- ❌ Loading the comparison so one column obviously "wins" - if the viewer can tell which one we'd pick, we failed the fairness test
- ❌ Any fear in the framing ("buying will trap you", "this EMI will destroy you") - we don't alarm, we show
- ❌ Closing with a recommendation ("so clearly renting is better") - we refuse the verdict, that's the IP
- ❌ Rigged or unequal axes (comparing a ₹2cr flat to a ₹10k rent) - the axes have to be honestly matched or the whole thing reads as a setup
- ❌ Round, vibes-only numbers ("about ₹50 lakh", "roughly ₹30k") - specific rupee figures in both columns or it's not a real comparison
- ❌ Dunking on people who chose the "worse" column - someone watching took that exact path, never make them feel stupid for it

## Format defaults

- **Default format**: `handwritten-screen-share` for Neel (the two columns emerge stroke by stroke on the iPad, which is the calm), or `screen-share-with-face` when there's a real calculator or sheet to pull up (Ravi's city comparison, Maya's EMI math)
- **Carousel companion**: mandatory - the two columns become a two-slide-side-by-side carousel, the saveable version viewers keep to run against their own numbers
- **Length**: narrative mode (30-42s) - building both columns honestly needs the time
- **Music**: none, or very light instrumental; never beats
- **Cover frame**: the two options stated flat ("Renting vs buying. Same city."), no loaded words, the worry-neutral phrasing

## Sample hooks (drafts - in voice)

1. *"In 2019 I had to choose between a ₹10L car on a loan and a ₹4L one in cash. So I drew both out, 5 years each, side by side, the same way I'll draw them for you now. I'm not going to tell you which one. But once you see the two columns you'll already know which one is yours."* - Neel
2. *"Same 15 LPA, Mumbai on one side, Indore on the other. I watched colleagues transfer between the two for fifteen years, so I put what actually lands in your account at month-end next to each other. Not which city is better. Just both, so you can see your own version."* - Ravi
3. *"₹70k Goa trip now, or the same ₹70k as an SIP for 5 years. I did the math on both this morning and honestly some years I'd take the trip. Let me show you both columns and you pick the one that's you."* - Maya

## Required script frontmatter

```yaml
ip: de-influencing
host: "neel | ravi | maya"
option_a: "the first option, stated neutrally (e.g. ₹10L car on loan)"
option_b: "the second option, stated neutrally (e.g. ₹4L car in cash)"
shared_axes:
  - "what's held equal (same salary)"
  - "what's held equal (same 5-year window)"
column_a_numbers:
  - "specific rupee figure shown for option A"
column_b_numbers:
  - "specific rupee figure shown for option B"
verdict_refused: true   # required true for this IP - we never push one side
settle_line: "the closing line that hands the choice back to the viewer"
```

## Performance targets

- Saves: high. The two-column carousel is the saveable artifact - viewers keep it to run their own numbers into both sides.
- Comment quality: viewers should be debating with themselves in the comments ("column A is me but I always thought I was column B"), not arguing that one side is correct.
- Shares: side-by-sides get sent to the friend who's currently stuck on that exact fork.

## Compliance note

Both columns must use honest, matched assumptions - if the axes are rigged the post fails the fairness test and reads as covert influencing. Never frame either option as a scam or a trap. Caption disclaimer: *"Both of these are real choices. I'm not picking for you. Not financial advice."*
