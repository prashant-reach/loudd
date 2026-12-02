# Format Library

Each format below is a recipe the Manager agent picks from when planning a post. Format choice depends on: topic type, host(s), pacing target (punch vs narrative), and save-beat type.

## Format catalogue

| Format file | Default host | Pacing | Best for |
|---|---|---|---|
| `screen-share-with-face.md` | Maya | Narrative | Receipts content, real screens (payslip, credit card statement, EMI breakdown) |
| `handwritten-screen-share.md` | Neel | Narrative | Frameworks, comparisons, "let me draw this" content |
| `talking-head-solo.md` | Any (capped per host) | Punch | Contrarian takes, confessions, one-line stories |
| `walk-and-talk.md` | Maya | Punch | Casual takes, in-the-moment observations |
| `reaction-duet.md` | Ravi (primary), any host | Punch | Responding to another creator's viral take |
| `carousel.md` | Neel (primary), any host | (Non-Reel) | Frameworks, numbers, deep saveability |

## Picking rules

1. **Match format to save-beat type**:
   - Numbers / frameworks → handwritten or screen-share
   - Story / confession → talking-head or walk-and-talk
   - Contrarian POV against another creator → reaction-duet

2. **Respect host format caps** (from each host's bible):
   - Maya: POV-only solos ≤ 1/week; pure talking-head ≤ 1/week
   - Ravi: must own ≥ 1 reaction/duet per week
   - Neel: pure talking-head ≤ 1/week (handwritten is default)

3. **Respect length policy** (see `platform-notes.md`):
   - Punch mode: 15–22s
   - Narrative mode: 30–42s
   - Never 45–60s

4. **Mix discipline (weekly)**:
   - At least 2 different formats per week per host
   - At least 1 reaction/duet per week (Ravi)
   - At least 1 carousel cross-post per week (Neel)

> **SINGLE HOST ONLY.** Every post is fronted by exactly one host. There is no two-host or paired format.

The Manager agent enforces these caps when planning the week.

## Adding or parking a format

Each `formats/{slug}.md` file is one selectable format; the filename (minus `.md`) is the slug. Files starting with `_` (like this index) are never offered as selectable formats.
