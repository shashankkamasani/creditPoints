import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, PROGRAMS, CATEGORIES, GOALS } from '../site/js/data.js';
import * as e from '../site/js/engine.js';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg ?? ''} expected ${b}, got ${a}`);
const base = {
  goal: 'cash', amount: 1000, months: 12, spend: { other: 1000 }, cards: ['activecash'], balances: {},
  credit: 'great', carriesBalance: false, recentCards: 0, maxFee: 100,
};

test('card data is complete and consistent', () => {
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  const categories = new Set(CATEGORIES.map((c) => c.id));
  for (const c of CARDS) {
    assert.ok(PROGRAMS[c.program], `${c.id} program`);
    assert.ok(c.rates.other, `${c.id} base rate`);
    assert.ok(c.url.startsWith('https://'), `${c.id} url`);
    for (const id of Object.keys(c.rates)) assert.ok(categories.has(id), `${c.id} category ${id}`);
    assert.equal(new Set(c.perks.map((p) => p.id)).size, c.perks.length, `${c.id} perk ids`);
  }
  for (const [id, p] of Object.entries(PROGRAMS)) {
    assert.ok(p.options.some((o) => o.kind === 'cash'), `${id} has a cash option`);
    for (const o of p.options) {
      assert.ok(o.low <= o.typical && o.typical <= o.high, `${id}.${o.id} range`);
      for (const need of o.needs ?? []) assert.ok(e.cardById(need), `${id}.${o.id} needs ${need}`);
    }
  }
});

test('points convert to dollars', () => {
  near(e.worth(50000, 1), 500);
  near(e.worth(50000, 0.6), 300);
  near(e.worth(8500, 1), 85, 'cash back is stored in cents');
});

test('Chase transfers stay locked until you hold a Sapphire card', () => {
  assert.equal(e.optionsFor('chase', ['cfu']).find((o) => o.id === 'transfer').locked, true);
  assert.equal(e.optionsFor('chase', ['cfu', 'csp']).find((o) => o.id === 'transfer').locked, false);
  assert.equal(e.bestOption('chase', ['cfu']).typical, 1);
  assert.equal(e.bestOption('chase', ['cfu', 'csp']).typical, 1.5);
});

test('Double Cash raises the Citi cash rate, Strata Premier raises transfers', () => {
  assert.equal(e.bestOption('citi', ['citisp'], ['cash']).typical, 0.75);
  assert.equal(e.bestOption('citi', ['citisp', 'citidc'], ['cash']).typical, 1);
  assert.equal(e.bestOption('citi', ['citidc'], ['transfer']).typical, 1.05);
});

test('spending over a cap falls to the next best card', () => {
  // $1,000 a month = $12,000 a year. 6% on the first $6,000, then 2% on Active Cash.
  const row = e.bestCards({ groceries: 1000 }, ['bcp', 'activecash']).rows.find((r) => r.category.id === 'groceries');
  assert.deepEqual(row.parts.map((p) => [p.card.id, p.amount]), [['bcp', 6000], ['activecash', 6000]]);
  near(row.value, 360 + 120);
});

test('best card depends on what the points are worth to you', () => {
  const pick = (kinds) => e.bestCards({ dining: 100 }, ['gold', 'savor'], kinds).rows[0].parts[0].card.id;
  assert.equal(pick(['cash']), 'savor'); // 4 x 0.6 = 2.4 cents, against 3 cents
  assert.equal(pick(undefined), 'gold'); // 4 x 1.5 = 6 cents
});

test('perks count only what you use and drop off after they end', () => {
  const during = e.perkSummary('csp', ['hotel', 'appletv'], new Date(2026, 11, 31));
  assert.equal(during.used, 280);
  const after = e.perkSummary('csp', ['hotel', 'appletv'], new Date(2027, 0, 1));
  assert.equal(after.used, 100);
  assert.equal(after.net, 5);
});

test('deal checker removes taxes and rejects bad input', () => {
  const deal = e.checkDeal({ price: 650, taxes: 50, points: 30000, programId: 'chase', cardIds: ['csp'] });
  near(deal.cents, 2);
  assert.equal(deal.verdict, 'great');
  assert.equal(e.checkDeal({ price: 200, taxes: 0, points: 25000, programId: 'chase', cardIds: ['csp'] }).verdict, 'poor');
  assert.equal(e.checkDeal({ price: 0, points: 100, programId: 'chase', cardIds: [] }), null);
  assert.equal(e.checkDeal({ price: 50, taxes: 60, points: 100, programId: 'chase', cardIds: [] }), null);
});

test('plan math: balance now, earnings, gap, months needed', () => {
  const p = e.buildPlan({ ...base, balances: { wfcash: 10000 } }); // $100 saved, $20 a month
  near(p.now, 100); near(p.earned, 240); near(p.gap, 660);
  assert.equal(p.monthsNeeded, 45);
});

test('never suggests a new card when it could hurt', () => {
  const status = (over) => e.buildPlan({ ...base, ...over }).newCard;
  assert.deepEqual(status({ carriesBalance: true }), { status: 'pay-debt', picks: [] });
  assert.deepEqual(status({ credit: 'low' }), { status: 'build-credit', picks: [] });
  assert.deepEqual(status({ credit: 'unknown' }), { status: 'check-score', picks: [] });
  assert.deepEqual(status({ amount: 50 }), { status: 'not-needed', picks: [] });
  assert.deepEqual(status({ spend: { other: 50 } }).picks, []);
});

test('new card picks respect fees, spending, ownership and recent openings', () => {
  const many = { ...base, goal: 'trip', amount: 20000, spend: { other: 2500 } };
  for (const over of [{}, { maxFee: 0 }, { recentCards: 5 }, { credit: 'good', maxFee: 1000 }]) {
    const input = { ...many, ...over };
    const { picks } = e.buildPlan(input).newCard;
    assert.ok(picks.length > 0);
    for (const { card, monthsToSpend } of picks) {
      assert.ok(card.fee <= input.maxFee);
      assert.ok(!input.cards.includes(card.id));
      assert.ok(monthsToSpend <= card.offer.months);
      if (input.recentCards >= 5) assert.notEqual(card.issuer, 'Chase');
      if (input.credit === 'good') assert.ok(!card.premium);
    }
  }
});

test('fees renew each year, with free first years honored', () => {
  assert.equal(e.feesOver(e.cardById('csp'), 12), 95);
  assert.equal(e.feesOver(e.cardById('csp'), 13), 190);
  assert.equal(e.feesOver(e.cardById('bcp'), 12), 0);
  assert.equal(e.feesOver(e.cardById('bcp'), 13), 95);
});

test('an empty wallet works for every goal', () => {
  for (const goal of Object.keys(GOALS)) {
    const p = e.buildPlan({ ...base, goal, cards: [], balances: {} });
    assert.equal(p.now, 0);
    assert.equal(p.monthsNeeded, null);
  }
});

test('plan spends the points that hold their value best for the goal first', () => {
  const { redemptions } = e.buildPlan({ ...base, cards: ['gold', 'savor'], balances: { amex: 60000, c1cash: 5000 } });
  assert.deepEqual(redemptions.map((r) => r.programId), ['c1cash', 'amex']);
  assert.equal(redemptions[0].saveForLater, null);
  assert.equal(redemptions[1].saveForLater.id, 'transfer');
});
