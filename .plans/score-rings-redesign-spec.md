# Score display: before and after rings

Paths relative to `mobile-web/`. Changes only the top of the score display.

## Remove
- The line "Resume strength / Fit for this job: X before, Y after".
- The Bullet strength, Job fit, Completeness and Readability row. The data stays in `scores`; it is only no longer shown.

## Result screen (tailor and polish)
```
  ( 30 )  ──▶  ( 55 )
```
- Two rings of equal size, same style as today's ring.
- Each ring is coloured by its own score: red under 50, orange 50 to 74, green 75 and up.
- A plain arrow between them, with no number on it.
- No visible labels. Screen readers hear "Score went from 30 to 55" (or "went down from", or "stayed at").
- Lower or unchanged scores are shown with the same layout. Because the arrow carries no number, a drop reads from the two numbers and colours; the arrow turns red on a drop and grey when unchanged.
- Both rings stay side by side on a phone.

## Motion (plays once)
1. Before ring fills while its number counts up from 0.
2. The arrow is drawn from left to right: the line first, the head forming last.
3. After ring fills while its number counts from the before score to the after score (down if it dropped).
- The after ring starts as the arrow visibly finishes. About 2.5 seconds in total. The ring colour is that of its final score.
- With reduced motion on, everything appears at its final state.

## Saved resume view
- One ring with the final score, no arrow, filled without the sequence.
- Suggestion lists stay under it.

## Unchanged
- The sections under the score (missing requirements, swaps, bullets to strengthen, requirements met).
- Card titles, scoring logic and backend.

## Implementation
- `src/components/ScoreDisplay.jsx`: a small `ScoreRing` used twice; a `single` prop for the saved view; one `requestAnimationFrame` progress value drives the sequence.
- `src/components/ResumeViewer.jsx`: pass `single`.
- `src/styles/App.css`: row layout and arrow; delete the unused `.score-breakdown` rule.

## Verify
- `npm run build`.
- Browser with sample scores: gain, drop, unchanged, single ring, phone width, final values after animation, no console errors.
