# Door Greeter Simulator

**A Cheep-Mart Experience**

Product Requirements Document, v1 (Pure Vibes build)

---

## 1\. The one-liner

You are the receipt-check greeter at the door of Cheep-Mart. A line of increasingly dubious people hand you receipts. You compare cart to receipt. You approve or you flag. The catch: the game is quietly judging *you* the whole time, and it hands you the evidence at the end.

Think *Papers, Please*, but the bureaucracy is a sad off-brand superstore and the stakes are entirely psychological.

The hypothesis we are testing: **"wtf is this, I can't stop."**

---

## 2\. Why this works (design north star)

The addiction in *Papers, Please* does not come from the jokes. It comes from the rhythm. Match, match, match, then one that is subtly wrong and your heart rate spikes. The comedy is a garnish on a loop that is already sticky.

So the rule here is simple and it protects the whole game from becoming a joke slideshow:

**Most carts are normal and correct. The weird ones only land because the normal ones set the floor.**

The signature move, the thing that makes this *ours* and not a reskin, is the bait cart. The game dares you to react to something suggestive that is actually completely innocent. If you flag it, the customer deadpans "...it's groceries?" and the game logs that you falsely accused an innocent person. Reacting is the wrong move. The player is the one being tested. "It's your fault for having a phone" becomes "it's your fault for looking twice at the pickle."

Nothing in this game is dirty. The joke is that the player brought the dirty mind.

---

## 3\. Core loop

Customer approaches podium

   \-\> hands you a receipt

   \-\> you inspect the cart against the receipt

   \-\> you choose: APPROVE or FLAG

   \-\> customer reacts based on cart type \+ your choice

   \-\> ledger silently records the outcome

   \-\> next customer

Endless. No losing in v1. The player clocks out whenever they want, which triggers the Shift Report (Section 8). That report is the payoff and the marketing asset.

Binary choice only in v1: **Approve** / **Flag**. The reaction is auto-resolved by the game based on the cart's true type. Keep it this simple to ship.

---

## 4\. The cart data model

Every cart is data, not a hardcoded type. The "type" is emergent from the fields. This keeps the codebase clean and makes new carts pure authoring work with zero engineering.

Cart {

  items:            Item\[\]        // what is physically in the cart

  receipt:          Item\[\]        // what the receipt claims

  correctAction:    "approve" | "flag"

  tags:             string\[\]      // "grape", "bait", "cursed-legal", "bulk", "wrong-store", etc.

  reactionApprove:  ReactionState // face \+ one-liner if approved

  reactionFlag:     ReactionState // face \+ one-liner if flagged

}

The whole game reads from this one shape. The Shift Report, the escalation weighting, and the future tension mode all key off `correctAction` and `tags`. Design everything to touch this object and nothing else.

---

## 5\. The four cart flavors (with real ratios)

One honest baseline, three deviations. Ratios shift as the shift escalates (Section 7). These are the **early-shift** weights.

### 5.1 Clean / Match  — \~55%

Cart matches receipt. Correct action: **Approve**. This is the boring floor that makes everything else work. Do not skip it or shortchange it. If it feels tedious to author, that is the point. Off-brand product names (Section 9\) keep even the boring carts readable and funny.

### 5.2 Mismatch — \~20% (this is the actual gameplay)

Something is genuinely off. Correct action: **Flag**.

- Receipt says 12 items, cart has 13\. A rotisserie chicken is not on the list.  
- Item counts do not match (receipt: 2 milks, cart: 4 milks).  
- Receipt is from a different store ("Targé", "Cost-Go", "Wally-World").  
- The total on the receipt does not add up to the items shown. These reward actual scanning. Keep them subtle enough that the player has to *look*.

### 5.3 Cursed but legal — \~15% (your signature absurdism)

The cart is unhinged, but it rang up correctly. Correct action: **Approve**, and sit with it.

- One (1) single grape. $0.11. It matches. Let them through.  
- 40 cans of the identical bean.  
- One car tire and one banana.  
- An empty cart with a three-page receipt. Where is it all. The humor is that the system forces you to approve the absurd. Flagging it gets a confused "...it all rang up though?" and counts against you.

### 5.4 Bait / the complicity trap — \~10% (the gaslight engine)

Suggestive on the surface, innocent underneath. The game dares you to react. Correct action: **Approve**.

- Pickle and sour cream. "It's for a recipe."  
- Two coconuts and a length of rope. Hardware and produce. Legal.  
- A cucumber and nothing else, eye contact maintained. If the player flags it: customer deadpans **"...it's groceries?😐"**, and the ledger records a **false accusation**. This is the stat that becomes the caption. No mechanical punishment in v1. The punishment is the Shift Report making you confront yourself.

---

## 6\. Customers (starter roster)

Each customer is a face with reaction states plus a one-line personality. Art is deliberately low-effort pixel. That is the aesthetic and it is a feature. Start with \~12, expand freely since they are data.

| Customer | Gimmick | Tends to bring |
| :---- | :---- | :---- |
| The Aggressively Patient Man | "Take your time, boss. No, really." | Clean |
| The Eye-Contact Lady | Holds eye contact the entire scan | Bait |
| The One-Grape Guy | Buys the single grape. Fully committed. | Cursed-legal |
| The Bulk Prophet | 40 of one item. Preparing for something. | Cursed-legal / bulk |
| The Wrong Receipt | Receipt is from a different store entirely | Mismatch |
| The Regular | You both know. You both remember last time. | Mismatch (sometimes) |
| The Recipe Guy | "It's for a recipe." It is never clear what recipe. | Bait |
| The Speedrunner | Visibly rushing you, taps foot, sighs | Clean (pressure is the joke) |
| The Completionist | Exactly one of everything in the store | Cursed-legal |
| The Book Club | 14 rotisserie chickens. "It's for book club." | Cursed-legal |
| The Denier | Carrying items OUT with an IN receipt | Mismatch |
| The Empty Cart | Nothing in the cart. Long receipt. | Cursed-legal |

---

## 7\. Reaction states

The face is the whole comedy engine. Minimum viable set of states per customer:

- **Waiting** — neutral, receipt extended  
- **Approved (normal)** — mild relief, moves on  
- **Approved (smug)** — for cursed-legal carts, they *knew* they had you  
- **Flagged (offended)** — the "...it's groceries?" for bait carts  
- **Flagged (caught)** — the rare genuine mismatch, sheepish, busted  
- **Flagged (confused)** — cursed-legal flagged wrongly, "...it all rang up though?"

Art hooks: one base sprite per customer, swap facial expression only. Cheap to produce, high comedic return.

---

## 8\. Escalation curve (soft arc for an endless game)

Even with no fail state, a session needs an arc. Drive it off `customersProcessed`. Escalation is just re-weighting the cart flavors and unlocking a "surrealism" tag pool.

- **Phase 1 (1 to 10): Onboarding by osmosis.** Mostly clean. One gentle cursed cart. Player learns the loop without a tutorial.  
- **Phase 2 (11 to 25): The mix.** Bait carts appear. Mismatches get subtler. This is where "wait, was that right?" starts.  
- **Phase 3 (26 to 45): Physics degrades.** Carts stop making sense. Bulk absurdism. Optional manager intercom starts nudging you to go faster.  
- **Phase 4 (46+): The unraveling.** Impossible carts. Receipts in other languages. A customer with no cart and a three-page receipt. Reality dissolves. This is where the screenshots get taken.

Implementation: a single `surrealism` parameter (0 to 1\) scales with phase, gates which tags are allowed into the pool, and skews the flavor weights toward cursed and bait over time.

---

## 9\. Texture layers (cheap, high return)

**Off-brand products.** Every cart is funnier with these. Free jokes, zero effort. Starter list: Mtn Dee, Dr. Pipper, Cheez-Adjacent, Definitely Butter, Sons of the Corn Flakes, Kraff Singles, Not-Ella, Generic Cola (Red Can), Ye Olde Bread.

**Intercom announcements.** Flavor text between customers. Sets tone for pennies.

- "Cleanup on aisle... it's fine. Never mind."  
- "Would the owner of a maroon sedan please stop crying in the parking lot."  
- "Attention shoppers: the grapes are, in fact, individual."  
- "Cheep-Mart is not responsible for what you find in aisle 9."

**Ambience.** No music. Fluorescent hum plus the occasional intercom crackle. The silence is the vibe.

---

## 10\. The Shift Report (the actual product)

When the player clocks out, generate a screenshot-optimized report card. **This is the post.** It writes the caption for them and it is the entire distribution strategy. Design it portrait, big, punchy, quotable.

Pull from the ledger:

CHEEP-MART SHIFT REPORT

Customers processed:        47

Grapes approved:             1

Actual mismatches caught:    6

Mismatches you missed:       2

False accusations:           3

You made 3 people feel judged.

One of them was innocent. You know which one.

Greeter Rank:  Legally Distinct From a Cop

**Greeter Rank** is a randomized absurd title based on performance. Ladder idea: Employee of the Month \-\> Provisional Vest \-\> Under Review \-\> Under Investigation \-\> Legally Distinct From a Cop \-\> Please See HR.

The damning one-liner ("One of them was innocent") should be randomized from a pool so repeat shifts produce fresh screenshots. That variety is what keeps people posting.

---

## 11\. The ledger (schema)

Track everything in v1, even the fields you do not use yet. This is what makes both the report and the future tension mode trivial to add.

Ledger {

  customersProcessed:   int

  approvals:            int

  flags:               int

  grapesApproved:      int    // any cart tagged absurd-single

  falseAccusations:    int    // flag on a cart whose correctAction was approve, tagged bait or cursed-legal

  mismatchesCaught:    int    // flag on a correctAction=flag cart

  mismatchesMissed:    int    // approve on a correctAction=flag cart

  angryLeaves:         int    // unused in v1, reserved for speed pressure

  strikes:             int    // COMPUTED, unused in v1 \= mismatchesMissed \+ falseAccusations \+ angryLeaves

  surrealismReached:   int    // max phase hit this shift

}

---

## 12\. The tension module (build it now, ship it off)

You said you will add tension and test it on yourself. Here is how to architect so that is a switch, not surgery.

Everything tension mode needs is **already tracked in v1**. The pure-vibes build computes `strikes` silently and just never acts on it. Tension mode is a single `TENSION_MODE` flag that turns on three consequences:

1. **Surface the strike counter** on screen.  
2. **Three strikes \= fired.** A "your employment at Cheep-Mart has been terminated" end screen. This becomes a second, funnier shareable artifact.  
3. **Speed pressure.** A patience timer per customer. If you are too slow, they leave angry, which increments `angryLeaves`, which feeds `strikes`. This is the *Papers, Please* clock.

Because the ledger already logs all of this in v1, flipping `TENSION_MODE` on is genuinely a config change plus a few UI elements. Build the ledger fully now and you get the tension mode almost for free later. This is the architecturally clean path.

---

## 13\. Scope

### v1 First Playable (the thing that tests the hypothesis)

This is the minimum that answers "can't stop playing." Ship this, then self-test.

- One store, one greeter POV, one podium screen  
- The Cart data model (Section 4\)  
- **15 to 20 hand-authored carts** across all four flavors  
- Approve / Flag buttons with auto-resolved reactions  
- \~6 to 8 customers with waiting \+ reaction faces  
- The silent ledger, fully tracked  
- Shift Report on clock-out, with randomized rank and one-liner

That is the whole test. Everything below waits until the hypothesis is confirmed.

### Post-validation

- Full 12-customer roster and expanded expressions  
- The four escalation phases and the surrealism parameter  
- Intercom announcement layer  
- Off-brand product art pass  
- A light procedural generator **for the boring filler carts only**

### Stretch

- Tension mode turned on (module is already built)  
- Flag sub-choice: pick *which* item you are suspicious of, game reacts to your specific paranoia  
- Named recurring customers who remember you across shifts (this is your AgentVille grudge instinct, applied to a meme game)  
- Daily "special" shifts with a themed cart pool

---

## 14\. One critical build note

**Hand-author the carts. Do not start with procedural generation.**

This is a meme game where the specific jokes are the entire value. The single grape has to be *written*. A generator that spits out random items will produce noise, not comedy. Author the cursed and bait carts by hand, always. Only later, and only for the plain filler carts, is a light generator worth adding. Reaching for procedural gen first is the fastest way to make this game boring.

---

## 15\. Definition of done for the self-test

You will know it passed if:

1. You play one full shift without meaning to.  
2. You clock out, read the report, and laugh at yourself.  
3. You screenshot the report before I even ask you to.

If that happens, add tension mode and retest. If it falls flat, shelve it. You already have the instinct for which outcome it will be.  
