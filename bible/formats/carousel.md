# Format: Carousel (auto cross-post companion)

> 5–7 slide carousel auto-generated alongside every Reel. Saves at ~3x Reels rate for finance content — leaving this off the table is a 30% reach loss.

## Why it works

- **Saves** are the #1 algo signal for finance (see `platform-notes.md`). Carousels are *built to be saved* — viewers screenshot or save directly.
- Frameworks, comparisons, and numbers translate better to slides than to spoken content.
- Doesn't compete with the Reel — extends its life by giving the saver a portable version.

## Slide structure (5–7 slides)

| Slide | Content |
|---|---|
| 1 (cover) | Same cover text as Reel + visual hook. Has to stop the thumb in feed. |
| 2 | The frame — what's this actually about? |
| 3 | The numbers / framework / comparison (save trigger) |
| 4 | The lived anchor / story moment |
| 5 | The non-obvious takeaway |
| 6 (optional) | Counter-take or "what about X" |
| 7 (final) | The looped question — same one the Reel ends on |

## Per-host defaults

- **Maya**: carousel companion is *auto*, built from the same screen-share captures and numbers as her Reel
- **Ravi**: carousel companion when the Reel has a numerical framework
- **Neel**: carousel is the *primary* format. Every Neel Reel produces a carousel that's positioned as the saveable artifact (the Reel drives discovery, the carousel drives saves)

## Editor brief defaults

- **Aspect ratio**: 4:5 (1080x1350) for max feed real estate
- **Text size**: large — readable in feed thumbnail
- **Color palette**: consistent per host, from the `color` key in the host's frontmatter (creates grid recognition)
- **Last slide**: looped question, no CTA, no "follow for more"

## Required frontmatter (on the parent script)

```yaml
carousel_companion: true       # default true for Neel; opt-in for others
carousel_slides:
  - { slide: 1, content: "₹4 cr to tell them no" }
  - { slide: 2, content: "..." }
  ...
```

## Standalone carousel (no Reel companion)

Rare — typically when the content is fundamentally a saveable framework that wouldn't make a good Reel (too dense for 30s).

## When not to use

- Pure-story content (no save-worthy artifact)
- Reaction/duet content (the original creator's post is the artifact)
- Anything too text-heavy for slides
