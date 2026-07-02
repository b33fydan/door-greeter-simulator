# Door Greeter Simulator — v1 First Playable: Technical Design

The PRD (`Door-Greeter-Simulator-PRD.md`) is the product spec and is treated as approved.
This document records only the decisions the PRD leaves open, so implementation can start.
Scope is exactly PRD §13 "v1 First Playable" — nothing from post-validation or stretch.

## Decisions

### D1. Platform: vanilla HTML/CSS/JS, zero build step

The game is one podium screen with two buttons — it is UI, not physics. A game engine
(Phaser, Love2D) would add weight and hurt the "double-click index.html and play" goal.

- Classic `<script src>` tags (no ES modules) so the game runs from `file://` with no
  server and no CORS issues.
- Logic files carry a `module.exports` guard so Node can unit-test them directly.
- No external network requests: system font stack, all art generated in-page. The game
  works offline and is trivially hostable anywhere later.

### D2. File layout

```
index.html          shell + screen containers
css/style.css       fluorescent-superstore look
js/data.js          all authored content: carts, customers, ranks, report one-liners
js/engine.js        pure logic: cart picking, decision resolution, ledger, report building
js/sprites.js       pixel-face definitions + canvas renderer
js/main.js          DOM wiring + game state machine (no game rules live here)
test/engine.test.js Node built-in test runner (node --test)
```

Everything reads from the Cart shape in PRD §4 and writes to the Ledger shape in PRD §11.
`main.js` contains no rules — it calls `engine.js` and renders the result, so tension
mode later only touches engine + a few UI elements (PRD §12).

### D3. Art: data-driven pixel faces on canvas

PRD §6: "deliberately low-effort pixel... one base sprite per customer, swap facial
expression only." Implementation: each customer face is a small pixel grid (strings of
palette keys) rendered to a `<canvas>` scaled up with `image-rendering: pixelated`.
Expressions are eye/mouth overlay grids swapped onto the base head. New faces are pure
data. No image files, no asset pipeline.

### D4. Cart→customer pairing is hand-authored

Each cart names its `customerId`. The jokes depend on pairing (One-Grape Guy brings the
grape), so pairing is authoring, not runtime matching. 8 customers, 18 carts.

### D5. Cart selection: weighted flavor draw, no immediate repeats

Endless play from a finite hand-authored pool: draw a flavor by PRD §5 early-shift
weights (clean 55 / mismatch 20 / cursed 15 / bait 10), then pick the least-recently-seen
cart of that flavor. Escalation phases stay out of v1 per PRD §13; the ledger still
records `surrealismReached` as the phase implied by `customersProcessed` (PRD §8 bands)
so the field is real when escalation lands.

### D6. Ledger + tension module

Full PRD §11 ledger tracked from customer one, including computed `strikes` and the
unused `angryLeaves`. A `TENSION_MODE` flag exists in engine config and ships `false`;
nothing reads it in v1 UI. This is the PRD §12 "switch, not surgery" requirement.

### D7. Shift Report: portrait DOM card + PNG export

Report renders as a portrait DOM card (screenshot-optimized: big type, high contrast,
quotable) with rank and damning one-liner drawn from randomized pools, conditioned on
ledger stats (e.g., the "one of them was innocent" family only fires when
`falseAccusations > 0`). A "Save report" button redraws the card to a canvas and
downloads a PNG, since the card layout is ours to mirror. Rank ladder from PRD §10,
selected by strike ratio band with jitter inside the band.

### D8. Receipts are itemized with prices

Mismatch carts include the "total doesn't add up" variant (PRD §5.2), so receipts render
itemized lines + total on thermal-paper styling, monospace. Cart panel shows the physical
items. The player scans one against the other.

### D9. No audio in v1

PRD lists ambience under texture layers (§9), not v1 scope (§13). Browser autoplay
policies make a hum obnoxious to do well. Skipped, hook left trivial to add.

## Testing

`node --test` over `engine.js` + `data.js`:
- Decision resolution: every (flavor × action) cell updates the correct ledger fields
  (approve-bait vs flag-bait, grape counting via `absurd-single` tag, etc.).
- `strikes` always equals `mismatchesMissed + falseAccusations + angryLeaves`.
- Cart picker: respects weights over a seeded run, never repeats the previous cart,
  survives pool exhaustion (reshuffle).
- Report builder: rank band mapping, conditional one-liner pools, deterministic under a
  seeded RNG.
- Data validation: every cart has a valid customer, both reactions, correctAction
  consistent with its flavor tag; ratios of authored pool roughly match PRD intent.

UI verified by driving the game in a browser (preview tools) through a full shift:
approve/flag paths, all six reaction states reachable, clock out, report renders, PNG
export works.

## Definition of done

PRD §15 (the self-test) belongs to Danny. Build-side done means: tests green, a full
shift is playable start→report in the browser with zero console errors, and the report
card is screenshot-worthy on sight.
