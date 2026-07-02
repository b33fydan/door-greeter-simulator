# Addendum: Storefront Scene, Full-Body Customers, Flag Physiology

Extends the v1 design (2026-07-02-door-greeter-v1-design.md). Requested after v1
shipped: a *Papers, Please*-style environment strip, full-body customer rendering
with censor mosaics, and a shake-and-flush reaction on every flag. Functional pass
now; polish pass later.

## D10. Environment strip: side-view storefront on canvas

A `<canvas id="scene">` band (internal 240×64, CSS-scaled, pixelated) sits between
the fluorescent tube and the customer zone. Side view of the Cheep-Mart exit:

- Blue storefront wall, yellow CHEEP✦MART sign (the ✦ flickers on a timer),
  banner: "EVERY RECEIPT IS A PROMISE".
- Sliding glass doors that actually slide open when a customer passes through.
  Behind the glass: dark silhouettes of the waiting line, one holding a tire,
  one with an improbable stack.
- The greeter podium ("RECEIPT CHECK") where the current customer stands.
- Cart corral with nested carts, a traffic cone, a pigeon that hops.
- Parking lot: painted lines, the maroon sedan (intercom-joke callback) with a
  shopping cart on its roof and a small figure standing beside it, plus a
  runaway cart drifting across the lot on a loop.

Rendered fully programmatically in `js/scene.js` (no assets) with a single rAF
loop. The scene is presentation-only: it observes main.js calls, never touches
the engine or ledger.

## D11. Full-body customers

`sprites.js` grows a body pipeline: `buildFaceGrid` (extracted from drawFace) and
`buildBodyGrid` (24×48: head reuses the face pipeline; torso/arms from `look.shirt`,
legs from new `look.pants`, `look.shoes`; `look.shorts` for the Speedrunner's bare
legs; two-frame walk cycle). Customers walk in from the doors to the podium, then
exit right to the lot when approved or trudge back in through the doors when
flagged.

**Censor mosaics:** an optional `look.censor {x0,y0,x1,y1}` region is overdrawn
with a gray checker mosaic, always. What it hides is never shown or explained —
the joke is that the game censors clothing that was presumably fine. Four
customers ship censored: One-Grape Guy (shirt slogan), Speedrunner (the shorts),
Recipe Guy (apron text), Bulk Prophet (lower robe).

## D12. Flag physiology

On every flag decision, regardless of cart flavor:
- the closeup face canvas shakes (CSS keyframes) and the skin flushes toward red
  over ~0.9s (`drawFace` gains an optional `flush` 0..1 that tints skin, plus
  cheek blotches past 0.35), then fades as they leave;
- the scene body shakes (x-jitter) with the same flush.

Approve gives the scene body a small contented hop. No engine changes — this is
all presentation keyed off the existing decide() flow.

## Testing

Grid builders are pure and node-testable: body grid dimensions, censor cells
present, flush actually changes skin cells, walk frames differ. Data tests gain
pants/shoes requirements and censor-bounds validation. Scene/DOM behavior is
verified in-browser as before.
