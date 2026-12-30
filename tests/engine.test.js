import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, PROGRAMS, CATEGORIES, GOALS, PAIRS, PLAYS } from '../site/js/data.js';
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

test('return ladder adds up and charges every fee', () => {
  const l = e.returnLadder({ spend: { dining: 100, other: 100 }, cards: ['gold', 'activecash'], used: { gold: ['uber'] } });
  assert.equal(l.yearSpend, 2400);
  near(l.oneCard, 48); // 2% on everything
  near(l.rightCards, 1200 * 0.024 + 24); // Gold dining at 0.6 cents pays 2.4%
  near(l.bestUse, 1200 * 0.06 + 24);
  near(l.net, 96 + 120 - 325);
  near(l.per100(48), 2);
  assert.equal(e.returnLadder({ spend: {}, cards: [] }).per100(10), 0);
});

test('stacking applies the portal and card to the price after the coupon', () => {
  const r = e.stackPurchase({ price: 200, coupon: 20, portal: 5, offer: 10, category: 'online', cards: ['activecash'], kinds: ['cash'] });
  near(r.parts.portal, 9); near(r.parts.card, 3.6); near(r.total, 42.6); near(r.percent, 21.3);
  assert.equal(e.stackPurchase({ price: 20, coupon: 20, category: 'online', cards: ['activecash'] }), null);
});

test('stacking picks the best card for the category', () => {
  const r = e.stackPurchase({ price: 100, category: 'groceries', cards: ['activecash', 'bcp'], kinds: ['cash'] });
  assert.equal(r.pick.card.id, 'bcp'); near(r.parts.card, 6);
});

test('bill fees lose money unless rewards or a bonus cover them', () => {
  const check = (over) => e.feeCheck({ amount: 2000, feePercent: 2.5, cards: ['activecash'], kinds: ['cash'], ...over }).net;
  near(check({}), -10);
  near(check({ bonus: 200 }), 190);
  near(check({ feePercent: 1.75 }), 5);
});

test('pairings show only missing partners and subtract the fee', () => {
  const p = e.pairings({ cards: ['cfu'], balances: { chase: 100000 }, spend: {} });
  assert.deepEqual(p.map((x) => x.card.id), ['csp']);
  near(p[0].saved, 500); near(p[0].net, 405);
  assert.deepEqual(e.pairings({ cards: ['cfu', 'csr'], balances: {}, spend: {} }), []);
});

test('plays and pairs point at real data', () => {
  const values = e.playValues({ cards: [], balances: {}, spend: {} });
  for (const p of PLAYS) if (p.value) assert.equal(values[p.value], 0, p.id);
  assert.equal(new Set(PLAYS.map((p) => p.id)).size, PLAYS.length);
  for (const p of PAIRS) for (const id of [...p.have, ...p.without, p.add]) assert.ok(e.cardById(id), id);
});

const strategy = (over = {}) => e.buildStrategy({
  spend: e.estimateSpend(85000), cards: [], credit: 'great', carriesBalance: false, recentCards: 0, maxFee: 100, maxCards: 2, kinds: ['cash'], ...over,
});

test('spending estimate follows income and never exceeds it', () => {
  const total = (income) => Object.values(e.estimateSpend(income)).reduce((a, b) => a + b, 0);
  let last = 0;
  for (const income of [5000, 18125, 46080, 85000, 126349, 286188]) {
    assert.ok(total(income) > last, `${income}`); assert.ok(total(income) * 12 < income * 0.8, `${income}`);
    last = total(income);
  }
  assert.equal(total(2000000), total(286188));
  assert.deepEqual(e.estimateSpend(0), {});
});

test('strategy stops people who should not open a card', () => {
  assert.equal(strategy({ carriesBalance: true }).status, 'pay-debt');
  assert.equal(strategy({ credit: 'low' }).status, 'build-credit');
  assert.equal(strategy({ credit: 'unknown' }).status, 'check-score');
  assert.equal(strategy({ spend: {} }).status, 'need-spending');
});

test('strategy only uses spending people already have', () => {
  for (const income of [30000, 60000, 85000, 150000, 300000]) for (const credit of ['good', 'great']) for (const maxCards of [1, 2, 3]) for (const maxFee of [0, 100, 1000]) {
    const s = strategy({ spend: e.estimateSpend(income), credit, maxCards, maxFee });
    if (s.status !== 'ready') continue;
    assert.ok(s.picks.length <= maxCards);
    near(s.split.reduce((n, x) => n + x.yearly, 0), s.monthly * 12, 'split covers all spending');
    s.picks.forEach((p, i) => {
      assert.ok(p.perMonth <= s.monthly + 0.01); assert.ok(p.monthsToSpend <= p.card.offer.months);
      assert.ok(p.card.fee <= maxFee); assert.ok(p.start + p.monthsToSpend + 2 <= 12);
      if (credit === 'good') assert.ok(!p.card.premium);
      if (i) assert.ok(p.start - s.picks[i - 1].start >= (credit === 'great' ? 3 : 6));
    });
  }
});

test('strategy puts Chase first, skips it after five recent cards, and skips cards you hold', () => {
  const s = strategy({ maxCards: 3 });
  const chase = s.picks.map((p) => p.card.issuer === 'Chase');
  assert.deepEqual(chase, [...chase].sort((a, b) => b - a));
  assert.ok(strategy({ recentCards: 5, maxCards: 3 }).picks.every((p) => p.card.issuer !== 'Chase'));
  assert.ok(!strategy({ cards: ['csp'] }).picks.some((p) => p.card.id === 'csp'));
});

test('strategy first year matches a hand calculation', () => {
  // $1,000 a month, only everything-else spending, one no-fee card, cash only.
  const s = strategy({ spend: { other: 1000 }, maxCards: 1, maxFee: 0 });
  const [p] = s.picks;
  const rate = p.card.rates.other.rate * e.bestOption(p.card.program, [p.card.id], ['cash']).typical / 100;
  near(s.settle, 120);
  near(s.yearOne, 12000 * rate + p.bonus);
  near(s.later, 12000 * rate);
});
