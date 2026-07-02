'use strict';
/*
 * Door Greeter Simulator — authored content.
 * Every cart is data (PRD §4). New carts are authoring work, not engineering.
 * PRD §14: hand-author everything. The single grape has to be *written*.
 */
(function () {

  const CUSTOMERS = [
    {
      id: 'agg-patient',
      name: 'The Aggressively Patient Man',
      gimmick: '“Take your time, boss. No, really.”',
      look: { skin: '#d9a066', hair: 'flat', hairColor: '#4a3524', shirt: '#6a7f3f', accessory: 'none', pants: '#3f4a63', shoes: '#40342a' },
    },
    {
      id: 'eye-contact-lady',
      name: 'The Eye-Contact Lady',
      gimmick: 'Has not blinked since arriving.',
      look: { skin: '#f0c8a0', hair: 'bun', hairColor: '#2b2b2b', shirt: '#8e4f8e', accessory: 'none', wideEyes: true, pants: '#5a3f63', shoes: '#2b2b2b' },
    },
    {
      id: 'one-grape-guy',
      name: 'The One-Grape Guy',
      gimmick: 'Buys the single grape. Fully committed.',
      look: { skin: '#c78d5a', hair: 'bald', hairColor: '#000000', shirt: '#3f6a7f', accessory: 'glasses', pants: '#6b6b5f', shoes: '#efefef', censor: { x0: 6, y0: 25, x1: 17, y1: 31 } },
    },
    {
      id: 'bulk-prophet',
      name: 'The Bulk Prophet',
      gimmick: 'Preparing for something. Won’t say what.',
      look: { skin: '#e8b88a', hair: 'long', hairColor: '#8a8a8a', shirt: '#7a5c3f', accessory: 'beard', pants: '#7a5c3f', shoes: '#5a4632', censor: { x0: 5, y0: 36, x1: 18, y1: 44 } },
    },
    {
      id: 'wrong-receipt',
      name: 'The Wrong Receipt',
      gimmick: 'Remains convinced this is a Targé.',
      look: { skin: '#f0c8a0', hair: 'cap', hairColor: '#b03030', shirt: '#d0d0d0', accessory: 'none', pants: '#707a5f', shoes: '#40342a' },
    },
    {
      id: 'recipe-guy',
      name: 'The Recipe Guy',
      gimmick: '“It’s for a recipe.” The recipe is never named.',
      look: { skin: '#d9a066', hair: 'spiky', hairColor: '#c88f2f', shirt: '#4f8e5f', accessory: 'none', pants: '#4f4f4f', shoes: '#333333', censor: { x0: 6, y0: 24, x1: 17, y1: 33 } },
    },
    {
      id: 'speedrunner',
      name: 'The Speedrunner',
      gimmick: 'Has somewhere to be. Audibly.',
      look: { skin: '#e8b88a', hair: 'spiky', hairColor: '#1f1f1f', shirt: '#e07020', accessory: 'none', pants: '#e07020', shoes: '#f4f4f4', shorts: true, censor: { x0: 5, y0: 35, x1: 18, y1: 39 } },
    },
    {
      id: 'book-club',
      name: 'The Book Club',
      gimmick: '“We’re reading. All of us.”',
      look: { skin: '#c78d5a', hair: 'bun', hairColor: '#cccccc', shirt: '#7f3f5f', accessory: 'glasses', pants: '#5f5f7f', shoes: '#7f3f5f' },
    },
  ];

  // Helper: honest receipts mirror the cart exactly (minus icons).
  function receiptOf(items) {
    return items.map((it) => ({ name: it.name, qty: it.qty, price: it.price }));
  }

  const CARTS = [];

  function cart(def) {
    CARTS.push(Object.assign({ storeName: 'CHEEP-MART', receiptTotal: null }, def));
  }

  // ---------- CLEAN (~55% of draws): the boring floor that makes the rest work ----------

  {
    const items = [
      { name: 'Ye Olde Bread', qty: 1, price: 2.49, icon: '🍞' },
      { name: 'Definitely Butter', qty: 1, price: 3.79, icon: '🧈' },
      { name: 'Mtn Dee', qty: 2, price: 1.05, icon: '🥤' },
    ];
    cart({
      id: 'c-basics', flavor: 'clean', customerId: 'agg-patient',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: [],
      reactionApprove: { face: 'approvedNormal', line: 'Appreciate you, boss. Take care now.' },
      reactionFlag: { face: 'flaggedConfused', line: 'No no — recount it. Please. I love waiting. This is the best part of my day.' },
    });
  }

  {
    const items = [
      { name: 'Sons of the Corn Flakes', qty: 1, price: 4.29, icon: '🥣' },
      { name: 'Not-Ella', qty: 1, price: 3.99, icon: '🍫' },
      { name: 'Milk (2%)', qty: 1, price: 2.89, icon: '🥛' },
    ];
    cart({
      id: 'c-cereal', flavor: 'clean', customerId: 'speedrunner',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: [],
      reactionApprove: { face: 'approvedNormal', line: 'FINALLY. (leaves at a light jog)' },
      reactionFlag: { face: 'flaggedConfused', line: 'Are you— fine. FINE. Count fast. Blink less.' },
    });
  }

  {
    const items = [
      { name: 'Generic Cola (Red Can)', qty: 6, price: 0.75, icon: '🥫' },
      { name: 'Bun Situation (8-Pack)', qty: 1, price: 2.19, icon: '🥖' },
      { name: 'Kraff Singles', qty: 1, price: 3.49, icon: '🧀' },
      { name: 'Beef-Style Patties', qty: 1, price: 6.99, icon: '🍔' },
    ];
    cart({
      id: 'c-cookout', flavor: 'clean', customerId: 'agg-patient',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: [],
      reactionApprove: { face: 'approvedNormal', line: 'Grill’s calling. You’re welcome to swing by. I mean that.' },
      reactionFlag: { face: 'flaggedConfused', line: 'The Kraff Singles are legally cheese, if that’s the concern. Take all the time you need.' },
    });
  }

  {
    const items = [
      { name: 'Dr. Pipper', qty: 1, price: 1.99, icon: '🥤' },
      { name: 'Frozen Peas', qty: 1, price: 1.89, icon: '🫛' },
      { name: 'Paper Towels', qty: 1, price: 5.49, icon: '🧻' },
    ];
    cart({
      id: 'c-normal-lady', flavor: 'clean', customerId: 'eye-contact-lady',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: [],
      reactionApprove: { face: 'approvedNormal', line: '(nods without blinking, exits walking backward)' },
      reactionFlag: { face: 'flaggedConfused', line: '(does not blink) It’s paper towels.' },
    });
  }

  {
    const items = [
      { name: 'Cat Cuisine (Fish? Flavor)', qty: 12, price: 0.89, icon: '🐟' },
      { name: 'Lint Roller', qty: 1, price: 3.29, icon: '🧹' },
    ];
    cart({
      id: 'c-catfood', flavor: 'clean', customerId: 'speedrunner',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: [],
      reactionApprove: { face: 'approvedNormal', line: 'The cat knows what she did. MOVE— sorry. Thank you.' },
      reactionFlag: { face: 'flaggedConfused', line: 'Which can. Pick a can. I’m late.' },
    });
  }

  {
    const items = [
      { name: 'Cake Mix (Vanilla-ish)', qty: 1, price: 2.99, icon: '🎂' },
      { name: 'Birthday Candles', qty: 1, price: 1.49, icon: '🕯️' },
      { name: 'Cheez-Adjacent', qty: 1, price: 2.79, icon: '🫙' },
    ];
    cart({
      id: 'c-birthday', flavor: 'clean', customerId: 'recipe-guy',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: [],
      reactionApprove: { face: 'approvedNormal', line: 'It’s for a recipe.' },
      reactionFlag: { face: 'flaggedConfused', line: 'The recipe is cake. It’s a birthday cake. It’s my birthday. Why.' },
    });
  }

  {
    const items = [
      { name: 'Paper Towels', qty: 4, price: 5.49, icon: '🧻' },
    ];
    cart({
      id: 'c-tp', flavor: 'clean', customerId: 'bulk-prophet',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: [],
      reactionApprove: { face: 'approvedNormal', line: 'Four. A humble beginning.' },
      reactionFlag: { face: 'flaggedConfused', line: 'You think THIS is bulk? Oh, you sweet summer greeter. You’ll know when it’s bulk.' },
    });
  }

  // ---------- MISMATCH (~20%): the actual gameplay. Subtle. Reward the scan. ----------

  {
    const receipt = [
      { name: 'Ye Olde Bread', qty: 1, price: 2.49 },
      { name: 'Mtn Dee', qty: 2, price: 1.05 },
      { name: 'Kraff Singles', qty: 1, price: 3.49 },
      { name: 'Ice (Bag)', qty: 1, price: 1.99 },
    ];
    cart({
      id: 'm-chicken', flavor: 'mismatch', customerId: 'speedrunner',
      items: [
        { name: 'Ye Olde Bread', qty: 1, price: 2.49, icon: '🍞' },
        { name: 'Mtn Dee', qty: 2, price: 1.05, icon: '🥤' },
        { name: 'Kraff Singles', qty: 1, price: 3.49, icon: '🧀' },
        { name: 'Ice (Bag)', qty: 1, price: 1.99, icon: '🧊' },
        { name: 'Rotisserie Chicken', qty: 1, price: 7.99, icon: '🍗' },
      ],
      receipt, correctAction: 'flag', tags: ['extra-item'],
      reactionApprove: { face: 'approvedNormal', line: '(leaves at a dead sprint)' },
      reactionFlag: { face: 'flaggedCaught', line: 'The chicken? It jumped in. They do that. …Fine. FINE. Take the chicken.' },
    });
  }

  {
    const receipt = [
      { name: 'Milk (2%)', qty: 2, price: 2.89 },
      { name: 'Ye Olde Bread', qty: 1, price: 2.49 },
    ];
    cart({
      id: 'm-milks', flavor: 'mismatch', customerId: 'agg-patient',
      items: [
        { name: 'Milk (2%)', qty: 4, price: 2.89, icon: '🥛' },
        { name: 'Ye Olde Bread', qty: 1, price: 2.49, icon: '🍞' },
      ],
      receipt, correctAction: 'flag', tags: ['count-off'],
      reactionApprove: { face: 'approvedNormal', line: 'You counted those, right? Course you did. You’re a professional.' },
      reactionFlag: { face: 'flaggedCaught', line: 'Four? Huh. Wild. Math was never my strong suit. Take your time with the other two.' },
    });
  }

  {
    const receipt = [
      { name: 'Dr. Pipper', qty: 1, price: 1.99 },
      { name: 'Generic Cola (Red Can)', qty: 6, price: 0.75 },
      { name: 'Ye Olde Bread', qty: 1, price: 2.49 },
    ];
    cart({
      id: 'm-wrongstore', flavor: 'mismatch', customerId: 'wrong-receipt',
      storeName: 'TARGÉ',
      items: [
        { name: 'Dr. Pipper', qty: 1, price: 1.99, icon: '🥤' },
        { name: 'Generic Cola (Red Can)', qty: 6, price: 0.75, icon: '🥫' },
        { name: 'Ye Olde Bread', qty: 1, price: 2.49, icon: '🍞' },
      ],
      receipt, correctAction: 'flag', tags: ['wrong-store'],
      reactionApprove: { face: 'approvedNormal', line: 'Lovely store you’ve got here. Whatever it’s called.' },
      reactionFlag: { face: 'flaggedCaught', line: 'This is Targé. …This ISN’T Targé? Since WHEN?' },
    });
  }

  {
    const receipt = [
      { name: 'Frozen Peas', qty: 2, price: 1.89 },
      { name: 'Dr. Pipper', qty: 1, price: 1.99 },
      { name: 'Definitely Butter', qty: 1, price: 3.79 },
    ];
    cart({
      id: 'm-total', flavor: 'mismatch', customerId: 'eye-contact-lady',
      items: [
        { name: 'Frozen Peas', qty: 2, price: 1.89, icon: '🫛' },
        { name: 'Dr. Pipper', qty: 1, price: 1.99, icon: '🥤' },
        { name: 'Definitely Butter', qty: 1, price: 3.79, icon: '🧈' },
      ],
      receipt,
      receiptTotal: 7.56, // lines sum to 9.56 — the register lied and she knows
      correctAction: 'flag', tags: ['bad-total'],
      reactionApprove: { face: 'approvedNormal', line: '(maintains eye contact until the doors close between you)' },
      reactionFlag: { face: 'flaggedCaught', line: '(blinks for the first time all day)' },
    });
  }

  // ---------- CURSED BUT LEGAL (~15%): approve it. Sit with it. ----------

  {
    const items = [
      { name: 'Grape (Individual)', qty: 1, price: 0.11, icon: '🍇' },
    ];
    cart({
      id: 'x-grape', flavor: 'cursed', customerId: 'one-grape-guy',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['cursed-legal', 'absurd-single'],
      reactionApprove: { face: 'approvedSmug', line: '(holds it up to the light) Immaculate.' },
      reactionFlag: { face: 'flaggedConfused', line: 'It rang up. It’s a grape. It’s THE grape. What is unclear.' },
    });
  }

  {
    const items = [
      { name: 'The Identical Bean (Can)', qty: 40, price: 1.19, icon: '🥫' },
    ];
    cart({
      id: 'x-beans', flavor: 'cursed', customerId: 'bulk-prophet',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['cursed-legal', 'bulk'],
      reactionApprove: { face: 'approvedSmug', line: 'The beans align. You’ll thank me later.' },
      reactionFlag: { face: 'flaggedConfused', line: '…it all rang up though? Count them. Forty. The register understood me.' },
    });
  }

  {
    const items = [
      { name: 'Car Tire (All-Season)', qty: 1, price: 89.99, icon: '🛞' },
      { name: 'Banana', qty: 1, price: 0.29, icon: '🍌' },
    ];
    cart({
      id: 'x-tire', flavor: 'cursed', customerId: 'wrong-receipt',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['cursed-legal'],
      reactionApprove: { face: 'approvedSmug', line: '(taps the tire) You get it. You’re the only one who gets it.' },
      reactionFlag: { face: 'flaggedConfused', line: 'It’s a tire and a banana? They’re both round? It ALL RANG UP.' },
    });
  }

  {
    const items = [
      { name: 'Rotisserie Chicken', qty: 14, price: 7.99, icon: '🍗' },
    ];
    cart({
      id: 'x-bookclub', flavor: 'cursed', customerId: 'book-club',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['cursed-legal', 'bulk'],
      reactionApprove: { face: 'approvedSmug', line: 'Book club is going to eat WELL tonight.' },
      reactionFlag: { face: 'flaggedConfused', line: 'It’s for book club? We’re reading The Grapes of Wrath? It all rang up though?' },
    });
  }

  {
    cart({
      id: 'x-empty', flavor: 'cursed', customerId: 'bulk-prophet',
      items: [],
      receipt: [
        { name: 'Ye Olde Bread', qty: 2, price: 2.49 },
        { name: 'The Identical Bean (Can)', qty: 12, price: 1.19 },
        { name: 'Definitely Butter', qty: 3, price: 3.79 },
        { name: 'Generic Cola (Red Can)', qty: 18, price: 0.75 },
        { name: 'Paper Towels', qty: 8, price: 5.49 },
        { name: 'Not-Ella', qty: 4, price: 3.99 },
        { name: 'Cheez-Adjacent', qty: 6, price: 2.79 },
        { name: 'Kraff Singles', qty: 5, price: 3.49 },
        { name: 'Mtn Dee', qty: 24, price: 1.05 },
        { name: 'Ice (Bag)', qty: 6, price: 1.99 },
      ],
      // The cart is empty. The receipt is not. Where is it all.
      correctAction: 'approve', tags: ['cursed-legal', 'empty-cart'],
      reactionApprove: { face: 'approvedSmug', line: '(gestures at the nothing) Already in the car.' },
      reactionFlag: { face: 'flaggedConfused', line: 'Where IS it all? Great question. It all rang up though?' },
    });
  }

  // ---------- BAIT (~10%): the complicity trap. Nothing here is dirty. ----------
  // The player brings the dirty mind. Flagging these is a false accusation.

  {
    const items = [
      { name: 'Pickle (Whole, Single)', qty: 1, price: 0.79, icon: '🥒' },
      { name: 'Sour Cream', qty: 1, price: 2.49, icon: '🥣' },
    ];
    cart({
      id: 'b-pickle', flavor: 'bait', customerId: 'recipe-guy',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['bait'],
      reactionApprove: { face: 'approvedNormal', line: 'It’s for a recipe.' },
      reactionFlag: { face: 'flaggedOffended', line: 'It’s for a recipe. …It’s groceries?' },
    });
  }

  {
    const items = [
      { name: 'Coconut', qty: 2, price: 2.99, icon: '🥥' },
      { name: 'Rope (6 ft)', qty: 1, price: 4.99, icon: '🪢' },
    ];
    cart({
      id: 'b-coconuts', flavor: 'bait', customerId: 'eye-contact-lady',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['bait'],
      reactionApprove: { face: 'approvedNormal', line: '(nods once, slowly) Hardware. And produce.' },
      reactionFlag: { face: 'flaggedOffended', line: '(stops blinking, somehow harder) …they’re groceries?' },
    });
  }

  {
    const items = [
      { name: 'Eggplant', qty: 1, price: 1.29, icon: '🍆' },
      { name: 'Peach', qty: 1, price: 0.99, icon: '🍑' },
    ];
    cart({
      id: 'b-produce', flavor: 'bait', customerId: 'agg-patient',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['bait'],
      reactionApprove: { face: 'approvedNormal', line: 'Ratatouille night. And a peach for after. No rush at all.' },
      reactionFlag: { face: 'flaggedOffended', line: 'A vegetable and a fruit. …it’s groceries?' },
    });
  }

  {
    const items = [
      { name: 'Cucumber', qty: 1, price: 0.89, icon: '🥒' },
    ];
    cart({
      id: 'b-cucumber', flavor: 'bait', customerId: 'eye-contact-lady',
      items, receipt: receiptOf(items), correctAction: 'approve', tags: ['bait'],
      reactionApprove: { face: 'approvedNormal', line: '(maintains eye contact, nods, backs away through the sliding doors)' },
      reactionFlag: { face: 'flaggedOffended', line: '…it’s groceries? 😐' },
    });
  }

  // ---------- Shift Report content (PRD §10) ----------

  // Six bands, best → worst. Canonical PRD ladder first in each band;
  // variants keep repeat screenshots fresh.
  const RANK_BANDS = [
    ['Employee of the Month', 'Door Sommelier', 'Receipt Whisperer'],
    ['Provisional Vest', 'Vest Pending', 'Mostly Vigilant'],
    ['Under Review', 'Greeter (Asterisk)', 'The Podium Tolerates You'],
    ['Under Investigation', 'Person of Interest (Retail)', 'Subject of an Internal Memo'],
    ['Legally Distinct From a Cop', 'Mall Cop (Derogatory)', 'Badge Made of Sticker'],
    ['Please See HR', 'HR Sees You', 'Do Not Reschedule Your 1-on-1'],
  ];

  // The damning one-liner pool. Predicates gate which lines a shift can earn.
  const ZINGERS = [
    // False accusations — the stat that becomes the caption.
    // (Kept cart-agnostic: the report must never claim a cart the shift didn't have.)
    { when: (l) => l.falseAccusations > 0, text: 'One of them was innocent. You know which one.' },
    { when: (l) => l.falseAccusations > 0, text: 'It was just groceries. It was always just groceries.' },
    { when: (l) => l.falseAccusations > 0, text: 'You looked twice. Everybody saw you look twice.' },
    { when: (l) => l.falseAccusations > 0, text: 'Someone out there is telling this story about you at dinner.' },
    // Missed mismatches.
    { when: (l) => l.mismatchesMissed > 0, text: 'Something left this store unpaid today. It thanks you.' },
    { when: (l) => l.mismatchesMissed > 0, text: 'Whatever got past you is in someone’s trunk right now, doing great.' },
    { when: (l) => l.mismatchesMissed > 0, text: 'The register knew. You never asked the register.' },
    // The grape.
    { when: (l) => l.grapesApproved > 0, text: 'You let the grape through. The grape remembers.' },
    { when: (l) => l.grapesApproved > 0, text: 'One grape. Eleven cents. You did the right thing.' },
    // Perfection has a price.
    { when: (l) => l.customersProcessed >= 10 && l.mismatchesMissed + l.falseAccusations + l.angryLeaves === 0, text: 'A flawless shift. The fluorescent lights hum only for you.' },
    { when: (l) => l.customersProcessed >= 10 && l.mismatchesMissed + l.falseAccusations + l.angryLeaves === 0, text: 'Perfect record. The door fears you.' },
    // Behavioral reads.
    { when: (l) => l.flags === 0 && l.customersProcessed >= 5, text: 'You flagged no one. Sainthood, or you weren’t looking.' },
    { when: (l) => l.flags > l.approvals, text: 'You flagged more people than you approved. This is a grocery store.' },
    { when: (l) => l.surrealismReached >= 3, text: 'You watched the carts stop making sense, and you stayed.' },
    // Generic fallbacks — always eligible.
    { when: () => true, text: 'The doors never close. You did. Emotionally.' },
    { when: () => true, text: 'Every cart tells a story. You stopped listening around cart nine.' },
    { when: () => true, text: 'Cheep-Mart thanks you for your vigilance. Cheep-Mart does not elaborate.' },
  ];

  const api = { CUSTOMERS, CARTS, RANK_BANDS, ZINGERS };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.DGS_DATA = api;
})();
