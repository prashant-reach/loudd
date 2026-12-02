# IP: Money If ___

> **A templated life-stage series. The recurring premise is "how to think about money if ___" where the blank is one concrete income or life situation.** Each post names a stage the viewer is actually in, validates it, then calmly walks the 2-3 things that matter at this stage and the things that genuinely don't matter yet. The viewer self-selects ("that's me") and sends it to a friend in the exact same spot.

**Owners**: All three hosts, rotating (host picked to match the stage).
**Cadence**: 1-2 posts per week (series installment).
**Mode**: Series (recurring franchise, `seriesKey: money-if`).

---

## Why this IP exists

The "Am I Doing Okay?" IP answers a worry. This one answers a *position*. The viewer isn't asking "is this worry valid," they're standing at a specific gate in life. First salary. Just got married. Just got laid off. And every piece of finance content they open is written for some average person who isn't them, so they leave thinking the advice is for someone richer, older, or more sorted.

The power here is repeatability plus relatability. Same calm shape every time, swap the stage. A viewer earning ₹38k in Indore sees "how to think about money if your salary is under ₹50k" and feels seen in the first second, not lectured. Then they send it to their cousin who just started a similar job. The series compounds because each installment is a near-perfect match for a real person, and that person already knows three others in the same spot.

It's a series, not a one-off IP. Each post is one part, labelled by its life-stage, so the grid reads like a shelf the viewer can scan for the part that's theirs.

## The structural pattern (every installment follows this, the same 5 beats)

1. **Name the situation**: say the stage plainly, in the viewer's words. "If your salary is under ₹50k right now." No setup, no preamble. They should know this one is for them by 1.7s.
2. **Validate**: this stage is normal, common, and not behind. Take the shame out of it before anything else. "Most people start exactly here."
3. **The 2-3 things that actually matter at THIS stage**: specific, small, doable. Not the whole rulebook. The two or three moves that genuinely change the outcome for someone at this exact point.
4. **What genuinely doesn't matter yet**: the permission beat. The stuff finance content tells them to obsess over that they can safely ignore for now. This is the relief. "You do not need to think about tax-loss harvesting on a ₹42k salary. Skip it."
5. **Settle**: leave them lighter. Loop back to the stage with new meaning. No CTA, no "do this now."

## Series parts (the life-stage variants this series enumerates)

Each installment is one of these. The `series_part` frontmatter field carries the stage label.

| Part label | The stage |
|---|---|
| `salary-under-50k` | Take-home under ₹50k/month |
| `salary-50k-1L` | Take-home ₹50k to ₹1L/month |
| `salary-over-1L` | Take-home over ₹1L/month |
| `first-job` | Just got your first job / first salary |
| `getting-married` | About to get married or just did |
| `just-had-a-kid` | New parent |
| `between-jobs` | Between jobs / just got laid off |
| `supporting-parents` | Financially supporting parents |

## Topic candidates (organized by host, grouped by series part)

### `salary-under-50k` (warm, never condescending, this is the one to get right)

The viewer here is doing fine and has been made to feel they aren't. Lead with respect.

- *"If your salary is under ₹50k, the first thing that actually matters isn't an SIP. It's whether one bad month would wipe you out. Let me show you the small buffer that fixes that."* (Maya)
- *"How to think about money if you take home ₹38k. Two things matter, and a ₹500 SIP genuinely counts. Everything else can wait."* (Maya)
- *"My first salary was ₹11,200 in 2002. Here's what I'd actually do at ₹40k today, and what I'd happily ignore."* (Ravi)
- *"If you're sending money home and still earning under ₹50k, you're not behind. You're carrying more than most. Here's the one number worth watching."* (Ravi)
- *"How to think about money on ₹44k when half of Instagram earns 18 LPA. The math that matters at your salary is smaller and kinder than they let on."* (Neel)
- *"If you make under ₹50k, here are the two things to set up once, then forget. Nothing fancy, nothing you'll feel stupid for not knowing."* (Neel)

### `salary-50k-1L`

- *"If you take home around ₹70k, the question changes. Now a little of it can actually grow. Here's the one shift that matters at this stage."* (Maya)
- *"How to think about money at ₹85k. You can finally start an emergency fund and an SIP at the same time. Here's how I'd split it without making it complicated."* (Maya)
- *"₹62k take-home and your first real surplus. Here's the part that genuinely matters and the tax stuff you can skip for another year."* (Neel)
- *"At ₹50k to ₹1L, people start chasing 'the best fund.' That's not where the money is made yet. Here's what is."* (Ravi)
- *"How to think about money at ₹78k when your rent in Pune just went up. The order I'd put things in, and why the SIP comes after the buffer."* (Ravi)
- *"₹90k a month is the stage where lifestyle creep starts quietly. Here's the one check I'd run on myself every few months."* (Neel)

### `salary-over-1L`

- *"How to think about money if you take home over ₹1L. The risk now isn't earning, it's that nothing is actually getting invested. Here's the check."* (Ravi)
- *"₹1.4L a month and somehow saving less than a friend on ₹70k. I've seen this exact thing. Here's where it usually leaks."* (Ravi)
- *"At over ₹1L take-home, the boring stuff finally matters. Term insurance, a real emergency fund, an actual asset mix. Let me walk through what I'd set up once."* (Neel)
- *"How to think about money at ₹1.2L when your tax is the biggest line on your payslip. The ELSS and NPS pieces, and what's genuinely not worth your time."* (Neel)
- *"You crossed ₹1L and bought the car. That's fine. Here's the one number that tells you if the car was actually affordable."* (Maya)
- *"Over ₹1L and still feeling broke. It's usually three subscriptions and one EMI, not your salary. Here's how I'd find it."* (Maya)

### `first-job`

- *"If you just got your first salary, congratulations, and please don't open an SIP this week. Here's the one thing to do first."* (Maya)
- *"My first job paid ₹34k and I spent the first one entirely. Honestly, I'd let you do the same. Here's what I'd start from month two."* (Maya)
- *"How to think about money in your first job. Forget the 50-30-20 rule for now. At a starting salary, here's the simpler split that actually works."* (Neel)
- *"First salary in hand, parents already asking what your plan is. Here's a calm answer you can give them, and yourself."* (Ravi)
- *"First job, ₹31k, and a WhatsApp group full of people telling you to invest. Here's what genuinely matters at month one, and what can wait a year."* (Neel)
- *"If this is your first job, your biggest asset isn't your salary. It's that you have 40 years. Let me show you what that's actually worth."* (Ravi)

### `getting-married`

- *"How to think about money if you're getting married. The first conversation isn't about investments. It's a 10-minute one most couples skip. Here's how mine went."* (Ravi)
- *"Just got married and now there are two salaries and zero system. Here's the calm way to merge it without merging everything."* (Ravi)
- *"If you're getting married, the question 'joint account or separate' matters less than one thing nobody mentions. Let me walk you through it."* (Neel)
- *"Wedding done, ₹4 lakh lighter, and slightly panicking. That's normal. Here's the order I'd rebuild the buffer in."* (Neel)
- *"How to think about money as a couple when one earns ₹90k and one earns ₹40k. The fair way isn't always the equal way. Here's how I'd think about it."* (Neel)
- *"Getting married means someone now depends on your income. That's the one thing that actually changes your money plan. Here's what I'd add."* (Ravi)

### `just-had-a-kid`

- *"How to think about money if you just had a kid. Skip the child-plan ULIP the bank will push. Here are the two things that actually matter first."* (Ravi)
- *"New parent, sleeping four hours, and an uncle already telling you to start a child plan. I'm living this one right now. Here's the calm version of what to do, and what to ignore."* (Neel)
- *"If you just had a kid, the most important money move isn't a savings plan for them. It's a term cover on you. Let me explain why, gently."* (Neel)
- *"A kid changes one number more than any other in your budget, and it's not school fees yet. Here's the one I'd plan around."* (Neel)
- *"How to think about money with a newborn when daycare costs more than your old rent. The honest math, and where to give yourself slack."* (Neel)
- *"Just had a kid and everyone's selling you a future. Here's what genuinely needs to happen this year, and what's fine to start at age 3, not day 3."* (Ravi)

### `between-jobs`

- *"How to think about money if you just got laid off. First, breathe. The math is probably less scary than the silence in your head. Let me show you."* (Ravi)
- *"Between jobs and watching the bank balance every morning. I've been there in 2009. Here's the one number that told me how much runway I actually had."* (Ravi)
- *"If you got laid off, the question isn't 'what do I cut.' It's 'how many months do I have.' Here's the simple way to find that out."* (Neel)
- *"Laid off with an SIP running and rent due. Should you stop the SIP? Here's how I'd decide, calmly, in two minutes."* (Neel)
- *"Notice period over, no offer yet, and ₹2.3 lakh in the account. That's more runway than it feels like. Here's the math that calms it down."* (Maya)
- *"How to think about money between jobs when the severance hits. Where I'd park it, and what I'd absolutely not do with it in the first week."* (Ravi)

### `supporting-parents`

- *"How to think about money if you're supporting your parents. You're not behind because of it. Here's the one thing I'd set up so it's sustainable, not stressful."* (Ravi)
- *"Sending ₹25k home every month and feeling like you can't build anything for yourself. You can. Here's how I'd structure both at once."* (Ravi)
- *"If you support your parents, there's one document that matters more than any investment. Most people set it up too late. Let me explain."* (Neel)
- *"How to think about money when your parents' medical costs are the real variable. Here's the cushion I'd build before anything else."* (Neel)
- *"I started paying part of my brother's college fees on a ₹34k salary. Here's how I made it work without resenting it or going broke."* (Maya)
- *"Supporting parents and saving feel like they fight each other. They don't have to. Here's the order I'd put them in."* (Ravi)

---

## Anti-patterns specific to this IP

- ❌ Condescension at the lower-income parts. "Even ₹500 counts!" said in a way that pats the viewer on the head. The ₹500 genuinely counts and the tone has to mean it.
- ❌ Turning the "what doesn't matter yet" beat into a setup for "but you should still do it." If you said it can wait, let it wait. Don't take the permission back.
- ❌ Naming the stage in a way that adds shame ("if you're still under ₹50k at 30"). Name the stage, not a verdict on the person in it.
- ❌ The same advice copy-pasted across parts with the salary number swapped. Each part has genuinely different priorities. A first-job buffer is not a ₹1L buffer.
- ❌ Listicle creep. The beat is "2-3 things that matter," not "here are 5 things." More than 3 and it stops being a relief and becomes homework.
- ❌ Comparing the viewer's stage to a richer stage ("once you earn more you'll be able to"). Stay inside their stage. The post is for them now, not for a future them.
- ❌ Closing with a prescription or a "start today." Settle, don't send to action.
- ❌ Generic anchors. The stage is specific, so the example has to be too. A real city, a real rent, a real number.

## Format defaults

- **Default format**: `talking-head-solo` for the warmer, more emotional parts (first-job, between-jobs, supporting-parents); `handwritten-screen-share` when the 2-3 things are best drawn out (Neel's parts); `screen-share-with-face` when a real number or split is shown on a calculator.
- **Length**: usually narrative mode (30-42s). The validate plus the 2-3 things plus the permission beat needs the room. The simplest parts can run punch mode (15-22s) when there's genuinely one move that matters.
- **Music**: light instrumental allowed, never beats.
- **Carousel companion**: strong fit. The "2-3 things that matter / what doesn't matter yet" maps cleanly to slides, and the series shelf is highly saveable.
- **Series treatment**: each installment uses the same cover-frame template ("how to think about money if ___") with only the stage swapped, so the grid reads as a coherent series.

## Sample hooks (drafts, in the new voice)

1. *"If your salary is under ₹50k right now, you're not behind, and an SIP isn't the first thing that matters. The first thing is whether one bad month would wipe you out. Let me show you the small buffer that fixes that, on ₹38k."* (Maya)
2. *"How to think about money if you just got laid off. I went through this in 2009, and the first thing I did was stare at my bank balance every morning. The number that actually calmed me down was a different one. Here's how to find yours."* (Ravi)
3. *"If you just had a kid, the bank is going to call you about a child plan within the week. Skip it. The thing that actually protects your kid is a term cover on you, and it costs less than you think. Let me walk you through why."* (Neel)
4. *"Just got married, two salaries, zero system, and a slightly awkward feeling about whose money is whose. That feeling is normal. Here's the 10-minute conversation my wife and I had that sorted most of it."* (Ravi)
5. *"You crossed ₹1L take-home and somehow you're saving less than a friend on ₹70k. I've seen this exact thing happen to three people on my old team. It's almost never the salary. Here's where it leaks."* (Ravi)

## Required script frontmatter

```yaml
ip: money-if
series_key: money-if
series_part: "salary-under-50k | salary-50k-1L | salary-over-1L | first-job | getting-married | just-had-a-kid | between-jobs | supporting-parents"
host: "maya | ravi | neel"
situation_named: "the stage, in the viewer's words (the line said at 0-1.7s)"
validation_line: "the line that takes the shame out of the stage"
things_that_matter:
  - "specific move 1 for this stage"
  - "specific move 2 for this stage"
what_doesnt_matter_yet: "the permission beat, what they can safely ignore for now"
settle_line: "the closing line that leaves the viewer lighter"
cover_text: "how to think about money if ___"   # ≤7 words, stage in the blank
```

## Compliance note

Never make outcome guarantees. Frame the 2-3 things as "here's how I'd think about it at this stage," not "do this and you'll be fine." No specific stock or fund recommendations. SIP, ELSS, NPS, term insurance, and emergency funds can be discussed as categories, never as named products to buy. Caption disclaimer: *"This is one way to think about it at this stage. Not financial advice."* Never mention the channel's brand or any company behind it. The warmth at the lower-income parts is non-negotiable. If a line could make a viewer earning ₹38k feel small, it fails.
