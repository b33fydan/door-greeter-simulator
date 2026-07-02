# Door Greeter Simulator

**A Cheep-Mart Experience.** You are the receipt-check greeter at the door. A line
of increasingly dubious people hand you receipts. You compare cart to receipt. You
approve or you flag. The game is quietly judging *you* the whole time, and it hands
you the evidence when you clock out.

*Papers, Please*, but the bureaucracy is a sad off-brand superstore and the stakes
are entirely psychological.

## Play

Open [index.html](index.html) in a browser. That's it — no build, no dependencies,
no network. Double-click works.

- **APPROVE** (`A`) or **FLAG** (`F`) each cart against its receipt.
- Most carts are normal. Some are genuinely wrong. Some are unhinged but rang up
  correctly — approve those and sit with it. And some are daring you to react.
  Nothing in this game is dirty. If you flag the cucumber, that's on you, and the
  ledger will remember.
- **clock out** whenever you want. The Shift Report is the payoff — **SAVE REPORT**
  exports a share-ready PNG.

## Develop

```
npm test        # node --test over engine + content validation (no deps needed)
```

| file | responsibility |
|---|---|
| `js/engine.js` | pure rules: ledger (PRD §11), decision resolution, weighted cart picker, report builder |
| `js/data.js` | all authored content: 8 customers, 20 hand-written carts, rank ladder, one-liner pools |
| `js/sprites.js` | parameterized pixel people — 24×24 faces, 24×48 bodies, walk cycle, censor mosaics, flush |
| `js/scene.js` | the storefront strip: sliding doors, cart corral, the sedan, walk-in/walk-out choreography |
| `js/main.js` | DOM wiring only — no game rules live here |

Everything reads from the Cart shape and writes to the Ledger shape defined in the
[PRD](Door-Greeter-Simulator-PRD.md). New carts and customers are pure data authoring
in `js/data.js` — see PRD §14 before reaching for a generator: **hand-author the
carts**. The single grape has to be *written*.

The tension module (strikes, firing, patience timers — PRD §12) is already tracked
by the ledger and ships disabled behind `TENSION_MODE` in `js/engine.js`.

Design docs: [spec](docs/superpowers/specs/2026-07-02-door-greeter-v1-design.md) ·
[implementation plan](docs/superpowers/plans/2026-07-02-door-greeter-v1.md)
