# IP: React to the Feed

> **A scary or hyped finance claim is going around. We react to it calmly, to lower the viewer's blood pressure, not to dunk on whoever posted it.** "Saw this going around. Here's the calm version of what's actually true, and the part of it that's fair." The job is to de-escalate, not to win.

**Owner**: Ravi (primary). Maya secondary for the get-rich and lifestyle takes closer to her own feed.
**Cadence**: 1 per week max (reactions are rare in our voice, only when we genuinely have something warmer to add).
**Mode**: Recurring.

---

## Why this IP exists

Every week one finance reel goes properly viral and quietly raises the blood pressure of half the people who watch it. "You NEED ₹10 crore to retire or you'll be broke." "Renting is throwing money away." "I turned ₹50k into ₹8 lakh on this F&O setup." The viewer sees it, feels a small panic or a flash of FOMO, and carries it around for the rest of the day.

Most reaction content makes that worse. It dunks, it outrages, it says "this is WRONG and here's why I'm smarter." Even when the reactor is correct, the viewer ends up more agitated, just on a different team now. That's not us.

Our job is to be the calm second voice. We take the claim that's spinning people up, we find the part of it that's actually fair, because there usually is one, and then we gently put the scary part back in proportion. The viewer's blood pressure drops. They think "okay, that wasn't as urgent as it felt." We never name the original creator, we never imply bad faith, and we never make the post about being right. We make it about the viewer feeling steadier than they did 30 seconds ago.

## The structural pattern (every post follows this)

1. **Name what's going around** - the claim, neutrally, no creator name, no mockery ("there's a reel going around saying you need ₹10cr to retire")
2. **Grant the fair part** - find what's genuinely true or reasonable in it first. This is the de-escalation move and the trust move. We're not here to fight the claim.
3. **Put the scary part in proportion** - the calm correction. Not "this is wrong", but "here's the part the number leaves out, and why it's less alarming than it sounds"
4. **Bring it back to the viewer** - "so if you're sitting there feeling behind because of that reel, here's what's actually true for someone in your situation"
5. **Settle** - the viewer's pulse is lower than when the reel hit them. No dunk landed, no team joined. Just calmer.

## Topic candidates (reaction angles, with the calm reframe each time)

| The claim going around | The calm reframe we add |
|---|---|
| *"You NEED ₹10 crore to retire or you're broke"* | The fair part: a big corpus genuinely helps. The proportion: ₹10cr assumes a city, a lifestyle, and zero pension/PF/rental, and most people watching aren't that exact case. Here's how to find your own number instead of inheriting a stranger's. |
| *"Renting is throwing money away"* | The fair part: rent doesn't build an asset, that's real. The proportion: the EMI's interest in the early years is also "thrown away", and the down payment could be compounding. Both columns matter, so the line is too clean to be true for everyone. |
| *"I turned ₹50k into ₹8 lakh on this F&O setup"* | The fair part: yes, that can happen, the screenshot is probably real. The proportion: SEBI's own data on how the other 90% of F&O accounts did that year. Not "you're an idiot for wanting in", just the full distribution next to the one winning screenshot. |
| *"If you're not in crypto you're going to miss generational wealth"* | The fair part: some people did make a lot, that's true. The proportion: the FOMO is the product being sold here, and missing one wave isn't the same as being broke. You're allowed to sit one out. |
| *"Your SIP is a scam, the returns are an illusion"* | The fair part: the worry about flat early returns is real and common. The proportion: what an 18-month flat stretch actually looks like before it isn't flat, shown calmly, so the viewer doesn't panic-stop the thing that was about to work. |
| *"You're poor because you buy coffee / order Swiggy"* | The fair part: small leaks add up, sure. The proportion: ₹200 a day isn't why anyone's struggling, the math barely moves, and the guilt this reel sells does more damage than the coffee. You're allowed to enjoy your money. |

## Anti-patterns specific to this IP

- ❌ Naming or showing the original creator's handle, face, or name - never; if the duet format shows their clip, the reaction stays on the claim, not the person
- ❌ "This is WRONG" / "this person has no idea what they're talking about" - we correct the proportion, we don't declare the creator wrong
- ❌ Any outrage, any "you won't believe what this guy said" energy - that's the exact blood-pressure spike we're here to undo
- ❌ Clickbait framing on our own cover ("EXPOSING the ₹10cr lie") - we'd be doing the same thing we're calming
- ❌ Skipping the fair part and going straight to the correction - granting what's true first is the whole de-escalation; without it we're just another dunk
- ❌ Landing on "so they're an idiot, follow me instead" - never about being right, never about converting their audience by beating them
- ❌ Reacting to a small creator (under ~100K) - punching down, off-limits, same rule as the format

## Format defaults

- **Default format**: `reaction-duet` - the claim sits in the top of the split, Ravi in the bottom, 1-3s of the original clip max, and his side stays on the claim, never on the person
- **Alternative**: a clean screenshot of the claim (handle and face cropped out) as a static top frame when we don't want to platform the creator's video at all - this is the preferred move when the original is from a borderline-small account
- **Length**: narrative mode (30-42s) - granting the fair part plus the calm reframe needs the room
- **Music**: none, or very light instrumental; never beats
- **Cover frame**: the claim phrased neutrally with the calm posture already visible ("Saw this going around. Let's breathe."), never the creator's name

## Sample hooks (drafts - in voice)

1. *"There's a reel going around saying you need ₹10 crore to retire or you're finished. I saw it twice yesterday. The number isn't a lie, but it's somebody else's number, not yours. Let me show you how to find your own, calmly, in about a minute."* - Ravi
2. *"Saw the 'renting is throwing money away' take three times this week. And it's half right, honestly. But the half it leaves out is the half that decides it for you. Both sides, no panic."* - Ravi
3. *"Someone's reel turned ₹50k into ₹8 lakh on F&O and it's all over my feed. That screenshot is probably real. So is the SEBI number on what happened to the other 90% of accounts that year. Let me put them next to each other so you can breathe."* - Maya

## Required script frontmatter

```yaml
ip: react-to-the-feed
host: "ravi | maya"
claim_going_around: "the viral claim, neutral phrasing, no creator name"
fair_part: "what's genuinely true or reasonable in the claim (granted first)"
calm_reframe: "how we put the scary part back in proportion"
creator_named: false   # required false for this IP - never name or show the person
de_escalation_check: "the line that brings the viewer's blood pressure back down"
settle_line: "the closing line that leaves the viewer calmer than the reel did"
```

## Performance targets

- Saves: medium-high. Viewers save the calm version to send to a friend the same reel scared.
- Comment quality: the comments should read like relief ("I saw that one and panicked, thank you"), not pile-ons against the original creator.
- Trust transfer: this IP builds the habit of "when a scary finance reel hits my feed, I wait to see if Quiet Money has the calm version."

## Compliance note

Never name, tag, or visually identify the original creator - the reaction is to the claim, never the person, and never in bad-faith or defamatory framing. Reaction posts are capped at 1 per week. Caption disclaimer: *"Not about whoever posted it. Just the calm version. Not financial advice."*
