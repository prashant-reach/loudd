# Format: Handwritten / iPad screen-share

> Host draws a framework or comparison live on iPad. **Split-screen layout — host face on top half, iPad drawing on bottom half**. The framework emerges in real time; the face keeps it from feeling like a faceless explainer.

## Why it works

- Algorithm currently boosts hand-drawn finance content (low fatigue, high save rate, reads as genuine teaching not slide-deck).
- Split-screen (50/50 top-bottom) reads better than face-cam-corner on mobile — the drawing is large enough that strokes are legible at 360px width, and the host face stays large enough to carry the "teacher next to you" feel.
- Neel's signature format. Years of working on paper in audit make "let me draw it out" feel natural for him rather than forced.
- Most whiteboard-style finance accounts use a corner face-cam; split-screen differentiates us and reads better in 9:16.

## Frame composition (the change)

```
┌────────────────────────────────┐
│                                │
│         HOST FACE              │   ← top 50% (looking at camera, not the iPad)
│      (medium close-up)         │
│                                │
├────────────────────────────────┤
│                                │
│      iPad / WHITEBOARD         │   ← bottom 50% (handwritten framework
│   (strokes appear in sync      │      emerging in sync with narration)
│    with what host is saying)   │
│                                │
└────────────────────────────────┘
```

- 9:16 portrait frame split horizontally 50/50
- Top half: host face, medium close-up, looking at camera (not down at the iPad)
- Bottom half: iPad screen capture showing strokes appearing live, OR a fixed iPad-down camera shot
- Subtitles overlay on the divider zone

## Structure

```
COVER FRAME       Bottom half shows one bold marker stroke ("ULIP — 1.35%") + the punchline text;
                  top half shows host's face, neutral but curious expression.
0–1.7s   HOOK     Verbal hook synced with first stroke on iPad ("here's the math nobody runs")
1.7–7s   STROKE   The first label / box / number gets written on the bottom half
7–15s    SAVE     The full framework completes on the bottom half — screenshotable moment
15–32s   PAYOFF   Host narrates from the top half while the bottom shows the completed framework
                  with example numbers being filled in
32–40s   LOOP     Highlight one box on the bottom half; host (top half) lands the final line
```

## Editor brief defaults

- **Layout**: vertical split-screen 50/50. Host face on top, iPad capture on bottom.
- **Tool**: iPad + Apple Pencil, screen recording at 4K, scaled to fill the bottom 50% of the 9:16 frame
- **iPad background**: solid color or grid paper (no white sheet, too sterile)
- **Pen color**: 2 colors max (one for structure, one for the punchline). Black + red works.
- **Host framing (top half)**: medium close-up (chest up). Looking at the camera, not down at the iPad. Soft lighting.
- **Stroke pacing**: 1 stroke per ~2 seconds. Synced with what host is saying.
- **Subtitles**: thin band across the divider zone (between the two halves), large, burned-in
- **B-roll**: NONE. The drawing + face is the content.
- **Music**: low ambient instrumental, no beats (would compete with the writing)
- **Cover frame for feed**: bottom half shows the completed framework punchline; top half is host face. Bold text overlay across the bottom half.

## Required script frontmatter

```yaml
format: handwritten-screen-share
layout: split-50-50         # top: host face, bottom: iPad
framework_type: "2x2 | funnel | comparison-table | calculator | unit-economics"
stroke_count_estimate: 8        # rough — drives length budget
on_screen_strokes:
  - { time: "1.0s", stroke: "ULIP" }
  - { time: "2.5s", stroke: "₹100 = ?" }
  - { time: "4.0s", stroke: "Commission box (year 1)" }
```

## Carousel auto-companion

Every handwritten Reel auto-spawns a carousel: each completed stroke = one slide. The carousel is the saveable version (Reels are scrubbable, carousels are screenshottable).

## When not to use

- Topic is emotional or story-based (story would be the lazy abstraction, use talking-head instead)
- Framework is too simple to need drawing (single number = use talking-head)
- Framework is too complex to draw in 30s (then it's a longer-form video, not a Reel)
