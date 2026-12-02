# Format: Talking-head solo

> One host, straight to camera, clean cuts. The most basic format. Currently *back in* after a year of B-roll dominance.

## Why it works (when it works)

- The host's voice is the entire content. Earns the dwell when the writing is sharp.
- Removes the noise of overproduced edits — feels like a real person talking.
- Highest creative risk: if the script is generic, there's nothing to hide behind.

## Why it usually fails

- 90% of finance talking-heads in 2026 are interchangeable. Without a sharp script, this format produces the most forgettable content.
- For framework / numbers content, talking-head loses to screen-share variants.

## Use cases (where it's *better* than alternatives)

- Confessional content ("I cancelled my SIP last month — here's why")
- Contrarian one-liners that don't need visual support
- Short punch-mode hooks (15–22s) where any visual would slow the pace
- The "I'm angry about this and you should be too" register

## Caps per host

- **Maya**: ≤ 1 talking-head solo per week (screen-share is her default)
- **Ravi**: ≤ 2 per week (works well for his confessional and retrospective content)
- **Neel**: ≤ 1 per week (handwritten is his default; talking-head is the saturated finance format and he should lean away from it)

## Structure (punch mode)

```
COVER FRAME       Face + bold text overlay. Eye contact frame.
0–1.7s   HOOK     One sentence. Number/name/contradiction.
1.7–10s  PAYOFF   The lived anchor or the contrarian take.
10–18s   LANDING  One line that loops back to the hook.
```

## Editor brief defaults

- **Frame**: tight medium close-up (chest up). Eye contact, even slightly off-axis.
- **Background**: muted, slight depth-of-field blur. No busy office shots.
- **Cuts**: jump cuts on emphasis. No B-roll.
- **Subtitles**: large, burned-in, centered or bottom
- **Movement**: minimal. Lighting + face do the work.
- **Audio**: lavalier or shotgun, no music bed under verbal content (allowed: light pad if confessional/emotional)

## Required script frontmatter

```yaml
format: talking-head-solo
mode: "punch | narrative"
emphasis_cuts:                # where jump cuts land
  - "1.7s"
  - "5s"
  - "10s"
```

## When not to use

- Numbers/frameworks present → screen-share variant instead
- Story needs a visual anchor (a place, an object) → walk-and-talk or B-roll
- Topic is about another creator's take → reaction/duet
