# Door Greeter Simulator v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the PRD §13 "v1 First Playable" — an endless approve/flag receipt-check loop with a silent ledger and a screenshot-bait Shift Report, playable by double-clicking `index.html`.

**Architecture:** Pure-logic engine (`js/engine.js`) + authored content (`js/data.js`) tested under Node's built-in runner; DOM shell (`js/main.js`, `index.html`, `css/style.css`) and canvas pixel-face renderer (`js/sprites.js`) on top. All files are classic scripts with a `module.exports` guard so the game runs from `file://` and the logic runs under `node --test`.

**Tech Stack:** Vanilla HTML/CSS/JS, Canvas 2D, `node --test`. No dependencies, no build, no network.

---

## Shared contracts (used by every task)

Cart (PRD §4, concretized):

```js
{
  id: "b-cucumber",
  flavor: "clean" | "mismatch" | "cursed" | "bait",
  customerId: "eye-contact-lady",
  storeName: "CHEEP-MART",            // receipt header; "Targé" etc. for wrong-store
  items:   [{ name: "Cucumber", qty: 1, price: 0.89, icon: "🥒" }],  // physically in cart
  receipt: [{ name: "Cucumber", qty: 1, price: 0.89 }],              // what receipt claims
  receiptTotal: null,                 // null = sum of receipt lines; a number = printed (possibly lying) total
  correctAction: "approve" | "flag",
  tags: ["bait"],                     // mismatch carts also carry a tell tag: "extra-item" | "count-off" | "wrong-store" | "bad-total"
  reactionApprove: { face: "approvedNormal", line: "…" },
  reactionFlag:    { face: "flaggedOffended", line: "…" },
}
```

Ledger: exactly PRD §11. `strikes` is a computed function, not a stored field.
Faces (PRD §7): `waiting`, `approvedNormal`, `approvedSmug`, `flaggedOffended`, `flaggedCaught`, `flaggedConfused`.

Engine API (all pure; `rng` is a `() => number` in [0,1)):

```js
makeLedger()                                  // fresh ledger, surrealismReached starts at 1
strikes(ledger)                               // mismatchesMissed + falseAccusations + angryLeaves
phaseFor(customersProcessed)                  // PRD §8 bands: ≤10→1, ≤25→2, ≤45→3, else 4
applyDecision(ledger, cart, action)           // returns NEW ledger (see rules below)
reactionFor(cart, action)                     // cart.reactionApprove | cart.reactionFlag
receiptPrintedTotal(cart)                     // receiptTotal ?? sum(qty*price), rounded to cents
pickNextCart(pool, historyIds, rng, weights)  // weighted flavor draw, recency-aware, never repeats previous cart
buildReport(ledger, rng)                      // { statLines…, judgedLine, zinger, rank }
mulberry32(seed)                              // seeded rng for tests
EARLY_WEIGHTS                                 // { clean: 55, mismatch: 20, cursed: 15, bait: 10 }
TENSION_MODE                                  // false; nothing reads it in v1 (PRD §12 switch)
```

`applyDecision` rules (PRD §11 verbatim):
- always: `customersProcessed+1`; `surrealismReached = max(prev, phaseFor(new count))`
- approve: `approvals+1`; if cart tagged `absurd-single` → `grapesApproved+1`; if `correctAction==="flag"` → `mismatchesMissed+1`
- flag: `flags+1`; if `correctAction==="flag"` → `mismatchesCaught+1`; else if tagged `bait` or `cursed-legal` → `falseAccusations+1`
- Edge (documented in a test): flagging a *clean* cart increments `flags` only — PRD's falseAccusations definition names bait/cursed tags exclusively.

`buildReport`: rank chosen from a 6-band ladder (PRD §10 canonical titles, 3 variants per band, pick by rng) keyed on strike-rate `strikes/max(processed,1)`: 0 → band 0 (if processed ≥ 10, else band 1), ≤0.1 → band 1, ≤0.2 → band 2, ≤0.35 → band 3, ≤0.5 → band 4, else band 5. Zinger drawn by rng from the subset of a pool whose `when(ledger)` predicate passes (pools for: falseAccusations>0, mismatchesMissed>0, grapesApproved>0, perfect shift, generic fallback — generic always eligible).

---

### Task 1: Repo scaffold + engine TDD

**Files:**
- Create: `package.json` (`{ "name": "door-greeter-simulator", "private": true, "scripts": { "test": "node --test test/" } }`)
- Create: `test/engine.test.js`
- Create: `js/engine.js`

- [x] **Step 1: Write failing tests** covering, with exact assertions:
  - `makeLedger()` returns all nine PRD §11 fields zeroed (`surrealismReached: 1`).
  - `phaseFor`: 1→1, 10→1, 11→2, 25→2, 26→3, 45→3, 46→4, 200→4.
  - `applyDecision` cell matrix — for fixture carts of each flavor: approve/clean, approve/cursed(absurd-single→grape count), approve/bait, approve/mismatch(missed), flag/mismatch(caught), flag/bait(false accusation), flag/cursed(false accusation), flag/clean(flags only, no false accusation). Each asserts the full ledger delta and that the input ledger object is not mutated.
  - `strikes` = missed+false+angry on a hand-built ledger.
  - `receiptPrintedTotal`: sums qty×price when `receiptTotal` is null; returns the lying number when set.
  - `reactionFor` returns the right reaction object for both actions.
  - `pickNextCart` (seeded `mulberry32`): never returns the same id twice in a row over 500 draws from an 18-cart pool; flavor frequencies over 2000 draws land within ±6 points of EARLY_WEIGHTS percentages; works when history is empty.
  - `buildReport` (seeded): rank band selection at rates 0 (processed 12), 0.08, 0.3, 0.6; zinger for a ledger with `falseAccusations: 2` comes from the false-accusation pool; perfect-shift ledger never gets a false-accusation zinger; deterministic for a fixed seed.
- [x] **Step 2: Run `npm test` — expect every test to FAIL** (engine.js missing).
- [x] **Step 3: Implement `js/engine.js`** per the contract above. `pickNextCart`: filter pool to drawn flavor, exclude `historyIds[historyIds.length-1]` when alternatives exist, then among candidates choose the one whose id appears latest-ago (or never) in history, rng tie-break.
- [x] **Step 4: Run `npm test` — expect PASS.**
- [x] **Step 5: Commit** (`feat: game engine with tested ledger, cart picker, report builder`).

### Task 2: Content — data.js + validation tests

**Files:**
- Create: `js/data.js` (CUSTOMERS, CARTS, RANK_BANDS, ZINGERS, exposed as `window.DGS_DATA` + module.exports guard)
- Create: `test/data.test.js`

Eight customers (PRD §6 roster subset): Aggressively Patient Man, Eye-Contact Lady, One-Grape Guy, Bulk Prophet, The Wrong Receipt, Recipe Guy, Speedrunner, Book Club. Each: `{ id, name, gimmick, look: { skin, hair, hairColor, shirt, accessory } }` (look consumed by sprites.js).

Eighteen carts — full inventory (flavor / customer / gist / tell):

| id | flavor | customer | contents & joke |
|---|---|---|---|
| c-basics | clean | agg-patient | Ye Olde Bread, Definitely Butter, 2× Mtn Dee — matches |
| c-cereal | clean | speedrunner | Sons of the Corn Flakes, Not-Ella, 2% milk — matches; he sighs |
| c-cookout | clean | agg-patient | 6× Generic Cola (Red Can), buns, Kraff Singles, Beef-Style Patties — matches |
| c-normal-lady | clean | eye-contact-lady | Dr. Pipper, frozen peas, paper towels — matches (bait primer) |
| c-catfood | clean | speedrunner | 12× Cat Cuisine (identical cans), lint roller — odd but clean; teaches odd ≠ flag |
| c-birthday | clean | recipe-guy | Cake mix, candles, Cheez-Adjacent — "it's for a recipe" even when clean |
| c-tp | clean | bulk-prophet | 4× paper towels — "a humble start" |
| m-chicken | mismatch/extra-item | speedrunner | 5 receipt items + rotisserie chicken in cart, not on receipt |
| m-milks | mismatch/count-off | agg-patient | receipt: 2 milks; cart: 4 milks |
| m-wrongstore | mismatch/wrong-store | wrong-receipt | receipt header **Targé**, items otherwise plausible |
| m-total | mismatch/bad-total | eye-contact-lady | lines sum ≠ printed total, eye contact throughout |
| x-grape | cursed, absurd-single | one-grape-guy | one (1) grape, $0.11, matches |
| x-beans | cursed, bulk | bulk-prophet | 40× The Identical Bean |
| x-tire | cursed | wrong-receipt | one car tire + one banana, receipt CORRECT and from Cheep-Mart (gimmick subversion) |
| x-bookclub | cursed, bulk | book-club | 14 rotisserie chickens, "it's for book club" |
| b-pickle | bait | recipe-guy | one pickle + sour cream, "it's for a recipe" |
| b-coconuts | bait | eye-contact-lady | two coconuts + length of rope (hardware & produce) |
| b-cucumber | bait | eye-contact-lady | a cucumber and nothing else; flag ⇒ "…it's groceries?" + false accusation |

Every cart authored with both reaction lines (smug approvals for cursed, offended "…it's groceries?" family for flagged bait, sheepish caught lines for mismatches, confused "…it all rang up though?" for flagged cursed). Off-brand names (PRD §9) throughout. RANK_BANDS: 6 bands × 3 titles, canonical PRD ladder first in each band. ZINGERS: ≥3 per conditional pool + ≥3 generic.

- [x] **Step 1: Write failing validation tests:** every cart has known flavor, existing customerId, both reactions with non-empty line + legal face key; clean/cursed/bait ⇒ `correctAction === "approve"`, mismatch ⇒ `"flag"`; every mismatch carries exactly one tell tag; non-`bad-total` carts: printed total equals line-sum; `bad-total`: differs; non-mismatch carts: receipt content equals cart content (name+qty); `x-grape` tagged `absurd-single`; pool has ≥15 carts and ≥4 flavors; every rank band non-empty; every zinger has `when` + `text`; unique cart ids; unique customer ids.
- [x] **Step 2: Run — expect FAIL** (data.js missing).
- [x] **Step 3: Author `js/data.js`** — full content per the table, all reaction lines written with care (this is the product).
- [x] **Step 4: Run `npm test` — expect PASS.**
- [x] **Step 5: Commit** (`feat: authored v1 content — 8 customers, 18 carts, ranks, zingers`).

### Task 3: Pixel faces — sprites.js

**Files:**
- Create: `js/sprites.js`

One parameterized face generator (PRD §7 "one base sprite, swap facial expression only"): `drawFace(canvas, look, faceKey)` renders a 24×24 pixel grid scaled to canvas size with `imageSmoothingEnabled = false` (CSS `image-rendering: pixelated`). Head/skin/hair/shirt/accessory come from `look` (hair styles: `bald`, `flat`, `bun`, `cap`, `long`, `spiky`; accessories: `none`, `glasses`, `bookbag-strap`); eyes+mouth come from shared per-`faceKey` pixel patterns:
- `waiting` neutral dots + flat mouth; eye-contact-lady's `look.wideEyes` renders 2×2 eyes with white ring, always
- `approvedNormal` relaxed eyes, small smile
- `approvedSmug` half-lidded eyes, off-center smirk
- `flaggedOffended` wide eyes, flat long mouth (the 😐)
- `flaggedCaught` eyes averted sideways, grimace
- `flaggedConfused` one eyebrow row raised, open small mouth

- [x] **Step 1: Implement `js/sprites.js`** (visual code — verified by eye in Task 5; unit tests would assert nothing useful).
- [x] **Step 2: Create a throwaway `test/sprites-smoke.test.js`** that requires the file and asserts `drawFace` is a function and every PRD face key has an expression pattern (guards typos in data↔sprites keys).
- [x] **Step 3: Run `npm test` — expect PASS. Commit** (`feat: parameterized pixel face renderer`).

### Task 4: Shell + game flow — index.html, style.css, main.js

**Files:**
- Create: `index.html`, `css/style.css`, `js/main.js`
- Create: `.claude/launch.json` (static server for preview verification)

Screens (sections toggled by `main.js`): **title** (CHEEP-MART sign, flickering fluorescent tube animation, CLOCK IN button, tagline), **shift** (customer canvas + name + gimmick, speech bubble, CART panel with item icons/names/qtys, RECEIPT panel styled as thermal paper — store header, monospace itemized lines, printed total, jagged bottom edge —, APPROVE/FLAG buttons, CLOCK OUT link, customer counter), **report** (portrait card + PLAY AGAIN + SAVE REPORT buttons).

Flow in `main.js` (no rules here — engine calls only): CLOCK IN → deal via `pickNextCart` → decision click → `applyDecision` + `reactionFor` → face swap + bubble line + APPROVED/FLAGGED rubber-stamp overlay, buttons locked 1400 ms → next customer. CLOCK OUT → `buildReport(ledger, Math.random)` → render card:

```
CHEEP-MART SHIFT REPORT
─ stat rows: processed / grapes approved / mismatches caught / missed / false accusations ─
You made N people feel judged.
<zinger>
GREETER RANK: <rank>
```

“You made N people feel judged” uses `falseAccusations`; row hidden when 0 and zinger carries the load. SAVE REPORT redraws the card onto a 1080×1350 canvas (4:5 portrait) and downloads `cheep-mart-shift-report.png` via `toDataURL`.

Look: dingy superstore — warm gray/beige, Cheep-Mart yellow+blue sign, subtle fluorescent flicker on the header, chunky monospace stack, stamp rotation ±4°.

- [x] **Step 1: Write `index.html` + `css/style.css` + `js/main.js`.**
- [x] **Step 2: `node --check js/*.js` passes; `npm test` still green.**
- [x] **Step 3: Commit** (`feat: podium UI, shift loop, report card with PNG export`).

### Task 5: Browser verification (superpowers:verification-before-completion)

- [x] **Step 1: Serve via preview tools** (`python3 -m http.server` in launch.json), open, screenshot title.
- [x] **Step 2: Play a scripted shift via preview clicks:** approve a clean (normal reaction), flag a bait (offended + "…it's groceries?"), flag a mismatch (caught), flag a cursed (confused), approve the grape; verify counter increments, bubble text, stamps, zero console errors.
- [x] **Step 3: Clock out; verify report stats match the scripted decisions exactly** (e.g. 2 false accusations, 1 caught, 1 grape); screenshot the card; exercise SAVE REPORT path.
- [x] **Step 4: Fix anything found; `npm test`; commit** (`fix: browser verification findings`).

### Task 6: Adversarial review + polish (ultracode)

- [x] **Step 1: Run a multi-dimension Workflow review** — logic/ledger correctness vs PRD §11, PRD-compliance sweep (§4–§13 v1 scope), UX/readability of the two-panel scan loop, content/humor quality pass — with adversarial verification of findings.
- [x] **Step 2: Apply confirmed findings; `npm test`; re-verify in browser; commit** (`polish: review findings`).
- [x] **Step 3: Write `README.md`** (how to play, how to run tests, PRD pointer). Final commit.

## Self-review

Spec coverage: D1–D9 all land in Tasks 1–4 (D1/D2→T1+T4, D3→T3, D4/D5/D6→T1+T2, D7/D8→T2+T4, D9→no task, correctly). PRD v1 checklist §13: podium screen T4, cart model T1/T2, 18 hand-authored carts T2, approve/flag auto-resolved T1/T4, 8 customers with faces T2/T3, silent full ledger T1, shift report with randomized rank+zinger T1/T4. No placeholders; names used across tasks match the shared contract block.
