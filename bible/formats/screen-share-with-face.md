# Format: Screen-share-with-face

> Host pulls up something real (offer letter, broker P&L, credit card statement, expense sheet, calculator) on a **bottom-half screen** with their **face on the top half**. Split-screen, not face-cam-in-corner. The receipt is the content; the face keeps it human.

## Why it works

- Indian finance audience trust collapses around vague claims. Receipts on screen earn trust faster than any verbal credibility.
- Algorithm rewards screen-share content (low fatigue, high save rate, reads as genuine teaching).
- Split-screen (50/50 top-bottom) reads better than face-cam-corner on mobile — the screen content is large enough to actually read, and the face stays large enough to carry emotion. Corner overlays make both halves feel cramped.
- Maya's signature format. Her receipts are ordinary (a credit card statement, an EMI breakdown, her monthly sheet), which is exactly why viewers trust them.
- High save signal — viewers screenshot the screen.

## Frame composition (the change)

```
┌────────────────────────────────┐
│                                │
│         HOST FACE              │   ← top 50% (eye contact, medium close-up)
│        (medium MCU)            │
│                                │
├────────────────────────────────┤
│                                │
│      SCREEN CONTENT            │   ← bottom 50% (offer letter, P&L, etc.)
│   (numbers, calculations,      │
│    receipts, framework)        │
│                                │
└────────────────────────────────┘
```

- 9:16 portrait frame split horizontally 50/50
- Top half: medium close-up of host's face (chest up), looking straight at camera, not at the screen
- Bottom half: the actual screen capture or photographed document
- Subtitles overlay on the bottom of the host's half (i.e., the divider area) so neither half loses content
- A subtle horizontal divider line (1px, low-contrast) can sit between the two halves if needed

## Structure

```
COVER FRAME       Split-screen visible in feed thumbnail — face on top, screen on bottom with bold text overlay.
0–1.7s   HOOK     Verbal hook + screen reveal in sync ("I'm looking at my offer letter, let me show you")
1.7–7s   ZOOM IN  Zoom in on the bottom half only — host face stays full on top
7–15s    SAVE     Pull back, show the bigger picture in the bottom half (the framework / comparison)
15–32s   PAYOFF   Bottom half shows the breakdown; host narrates from the top
32–40s   LOOP     Back to the first frame on the bottom, with the new lens applied
```

## Editor brief defaults

- **Layout**: vertical split-screen 50/50. Host face on top half, screen on bottom half.
- **Host framing (top half)**: medium close-up (chest up), eye contact with camera, soft lighting, slight depth-of-field blur on background
- **Screen content (bottom half)**: high contrast, large readable text, key numbers boxed/highlighted in edit
- **Sensitive data**: blur PII (name, employer name unless intentional), keep numbers visible
- **Subtitles**: thin band across the divider zone (between the two halves), burned-in, max 5 words per beat
- **Cuts**: every 5–7 seconds — zoom into a specific number on the bottom half, then pull back; host face stays full on top throughout
- **Cover frame for feed**: the bottom half should show the key receipt with a bold text overlay ("₹1cr CTC — what hits?"). Top half is host face, neutral expression, looking at camera.
- **B-roll**: NONE. The screen is the content; the face carries it.

## Required script frontmatter

```yaml
format: screen-share-with-face
layout: split-50-50         # top: host face, bottom: screen
screen_content:
  type: "offer-letter | broker-pnl | card-statement | expense-sheet | calculator | bank-statement"
  source: "real | mock | redacted"   # if mock, must be labeled on screen
  redactions: ["PII fields blurred"]
```

## When not to use

- Topic doesn't have a real screen to show
- Story is emotional, not numerical
- Host doesn't have authentic source material
- Audience tested = saturated for the specific screen type (e.g., generic "my SIP" screens are now overused)
