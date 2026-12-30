// All the math. No page code in here, so it can be tested on its own.
import { CARDS, PROGRAMS, CATEGORIES, GOALS, HOUSEHOLDS, PAIRS } from './data.js';

export const cardById = (id) => CARDS.find((c) => c.id === id);
const holder = (cardIds) => (id) => cardIds.includes(id);
const ALL_KINDS = ['cash', 'gift', 'shop', 'travel', 'transfer'];

/** Reward programs the wallet earns in, in card order, without repeats. */
export function programsFor(cardIds) {
  return [...new Set(cardIds.map(cardById).filter(Boolean).map((c) => c.program))];
}

/** Every way to use a program's points, adjusted for the cards held. */
export function optionsFor(programId, cardIds) {
  const has = holder(cardIds);
  return PROGRAMS[programId].options.map((o) => ({
    ...o,
    ...(o.adjust ? o.adjust(has) : {}),
    partners: o.partners ? o.partners(has) : null,
    locked: Boolean(o.needs) && !o.needs.some(has),
  }));
}

/** Best unlocked option among the allowed kinds. Ties go to the earlier kind. */
export function bestOption(programId, cardIds, kinds = ALL_KINDS) {
  return optionsFor(programId, cardIds)
    .filter((o) => !o.locked && kinds.includes(o.kind))
    .sort((a, b) => b.typical - a.typical || kinds.indexOf(a.kind) - kinds.indexOf(b.kind))[0] ?? null;
}

export const worth = (units, centsEach) => (units * centsEach) / 100;

/** What the whole wallet is worth in cash, and at its best typical use. */
export function walletValue(balances, cardIds, kinds = ALL_KINDS) {
  return programsFor(cardIds).reduce((sum, id) => {
    const best = bestOption(id, cardIds, kinds);
    return sum + (best ? worth(balances[id] || 0, best.typical) : 0);
  }, 0);
}

/** Which card to use for each category, respecting yearly spending caps. */
export function bestCards(monthlySpend, cardIds, kinds = ALL_KINDS, valueWith = cardIds) {
  // valueWith: the full set of cards that decides what the points are worth.
  const cents = Object.fromEntries(programsFor(cardIds).map((id) => [id, bestOption(id, valueWith, kinds)?.typical ?? 0]));
  const rows = CATEGORIES.map((category) => {
    const tiers = cardIds.map(cardById).filter(Boolean).flatMap((card) => {
      const base = card.rates.other;
      const bonus = card.rates[category.id];
      const list = [{ card, rate: base.rate, room: Infinity, note: base.note }];
      if (bonus && bonus !== base) list.push({ card, rate: bonus.rate, room: bonus.cap ?? Infinity, cap: bonus.cap, note: bonus.note });
      return list;
    }).map((t) => ({ ...t, perDollar: worth(t.rate, cents[t.card.program]) }))
      .sort((a, b) => b.perDollar - a.perDollar || a.card.fee - b.card.fee);

    let left = (monthlySpend[category.id] || 0) * 12;
    const parts = [];
    for (const tier of tiers) {
      const amount = Math.min(left, tier.room);
      if (amount <= 0 && parts.length) break;
      parts.push({ ...tier, amount, value: amount * tier.perDollar });
      left -= amount;
      if (left <= 0) break;
    }
    return { category, parts, value: parts.reduce((s, p) => s + p.value, 0) };
  });
  return { rows, total: rows.reduce((s, r) => s + r.value, 0) };
}

/** Best result from using a single card for everything, for comparison. */
export function bestSingleCard(monthlySpend, cardIds, kinds = ALL_KINDS) {
  return cardIds
    .map((id) => ({ id, total: bestCards(monthlySpend, [id], kinds).total }))
    .sort((a, b) => b.total - a.total)[0] ?? null;
}

const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Perks still available today, and how the ones you use compare with the fee. */
export function perkSummary(cardId, usedPerkIds, today = new Date()) {
  const card = cardById(cardId);
  const day = isoDay(today);
  const perks = card.perks.filter((p) => !p.ends || p.ends >= day);
  const used = perks.filter((p) => usedPerkIds.includes(p.id)).reduce((s, p) => s + p.value, 0);
  return { card, perks, used, possible: perks.reduce((s, p) => s + p.value, 0), net: used - card.fee };
}

export function quarterKey(date = new Date()) {
  return `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}`;
}

/** Cents per point for a specific booking, compared with simply taking cash. */
export function checkDeal({ price, taxes = 0, points, programId, cardIds }) {
  if (!(price > 0) || !(points > 0) || taxes >= price) return null;
  const cents = ((price - taxes) / points) * 100;
  const cash = bestOption(programId, cardIds, ['cash'])?.typical ?? 1;
  const easy = bestOption(programId, cardIds, ['cash', 'gift', 'shop', 'travel'])?.typical ?? cash;
  const verdict = cents >= easy * 1.3 ? 'great' : cents >= easy ? 'fair' : 'poor';
  return { cents, cash, easy, verdict };
}

const totalSpend = (spend) => Object.values(spend).reduce((s, v) => s + (v || 0), 0);

/** Fees paid for a new card over the plan: the first at opening, then yearly. */
export function feesOver(card, months) {
  const renewals = Math.floor(Math.max(0, months - 1) / 12);
  return (card.firstYearFee ?? card.fee) + renewals * card.fee;
}

/**
 * Build a plan for a goal.
 * credit: 'low' (under 670) | 'good' (670-739) | 'great' (740+) | 'unknown'
 */
export function buildPlan({ goal, amount, months, spend, cards, balances, credit, carriesBalance, recentCards = 0, maxFee = 0 }) {
  const { kinds } = GOALS[goal];
  const now = walletValue(balances, cards, kinds);
  const perYear = cards.length ? bestCards(spend, cards, kinds).total : 0;
  const earned = (perYear * months) / 12;
  const projected = now + earned;
  const gap = Math.max(0, amount - projected);
  const perMonth = perYear / 12;
  const monthsNeeded = now >= amount ? 0 : perMonth > 0 ? Math.ceil((amount - now) / perMonth) : null;

  const redemptions = programsFor(cards).map((id) => {
    const option = bestOption(id, cards, kinds);
    const best = bestOption(id, cards);
    return {
      programId: id, option,
      value: option ? worth(balances[id] || 0, option.typical) : 0,
      // Worth much more another way, so spend these last for this goal.
      saveForLater: option && best.typical >= option.typical * 1.5 ? best : null,
    };
  }).sort((a, b) => (b.option?.typical ?? 0) - (a.option?.typical ?? 0) || b.value - a.value);

  return {
    now, earned, projected, gap, perMonth, monthsNeeded, redemptions,
    newCard: newCardAdvice({ kinds, months, spend, cards, balances, credit, carriesBalance, recentCards, maxFee, gap, projected }),
  };
}

function newCardAdvice({ kinds, months, spend, cards, balances, credit, carriesBalance, recentCards, maxFee, gap, projected }) {
  // Safety checks come first. Interest costs more than any reward is worth.
  if (carriesBalance) return { status: 'pay-debt', picks: [] };
  if (gap <= 0) return { status: 'not-needed', picks: [] };
  if (credit === 'low') return { status: 'build-credit', picks: [] };
  if (credit === 'unknown') return { status: 'check-score', picks: [] };

  const monthly = totalSpend(spend);
  if (monthly <= 0) return { status: 'need-spending', picks: [] };

  const picks = CARDS.filter((c) => !cards.includes(c.id))
    .filter((c) => c.fee <= maxFee)
    .filter((c) => !(c.premium && credit !== 'great'))
    .filter((c) => !(c.issuer === 'Chase' && recentCards >= 5))
    .map((card) => {
      const wallet = [...cards, card.id];
      const cents = bestOption(card.program, wallet, kinds)?.typical ?? 0;
      const monthsToSpend = Math.max(1, Math.ceil(card.offer.spend / monthly));
      // Allow two months for the bonus to post.
      const reachable = monthsToSpend <= card.offer.months && monthsToSpend + 2 <= months;
      const bonus = reachable ? worth(card.offer.value, cents) : 0;
      const after = walletValue(balances, wallet, kinds) + (bestCards(spend, wallet, kinds).total * months) / 12;
      const fees = feesOver(card, months);
      return { card, reachable, monthsToSpend, bonus, fees, everyday: after - projected, net: bonus + after - projected - fees };
    })
    .filter((p) => p.reachable && p.net >= 50)
    .sort((a, b) => b.net - a.net);

  return picks.length ? { status: 'consider', picks: picks.slice(0, 2) } : { status: 'none-fit', picks: [] };
}

/* ---------- Getting more back ---------- */

const usedPerks = (cards, used, today) => cards.reduce((s, id) => s + perkSummary(id, used[id] || [], today).used, 0);
const allPerks = (cards, today) => cards.reduce((s, id) => s + perkSummary(id, [], today).possible, 0);
const allFees = (cards) => cards.reduce((s, id) => s + cardById(id).fee, 0);

/** What you get back on a year of spending, one improvement at a time. */
export function returnLadder({ spend, cards, used = {}, today }) {
  const yearSpend = totalSpend(spend) * 12;
  const oneCard = bestSingleCard(spend, cards, ['cash'])?.total ?? 0;
  const rightCards = bestCards(spend, cards, ['cash']).total;
  const bestUse = bestCards(spend, cards).total;
  const perks = usedPerks(cards, used, today);
  const fees = allFees(cards);
  const net = bestUse + perks - fees;
  return { yearSpend, oneCard, rightCards, bestUse, perks, fees, net, per100: (n) => (yearSpend > 0 ? (n / yearSpend) * 100 : 0) };
}

/** The card that pays the most for one purchase, and what it pays per dollar. */
export function bestForPurchase(categoryId, cardIds, kinds = ALL_KINDS) {
  return bestCards({}, cardIds, kinds).rows.find((r) => r.category.id === categoryId)?.parts[0] ?? null;
}

/** Add up a coupon, portal, card offer and card rewards on one purchase. */
export function stackPurchase({ price, coupon = 0, portal = 0, offer = 0, category, cards, kinds }) {
  if (!(price > 0) || coupon >= price) return null;
  const paid = price - coupon;
  const pick = bestForPurchase(category, cards, kinds);
  const parts = { coupon, portal: (paid * portal) / 100, offer: Math.min(offer, paid), card: pick ? paid * pick.perDollar : 0 };
  const total = Math.min(price, parts.coupon + parts.portal + parts.offer + parts.card);
  return { paid, pick, parts, total, percent: (total / price) * 100 };
}

/** Is it worth paying a card fee on a bill? */
export function feeCheck({ amount, feePercent, bonus = 0, cards, kinds }) {
  if (!(amount > 0)) return null;
  const pick = bestForPurchase('other', cards, kinds);
  const fee = (amount * feePercent) / 100;
  const rewards = pick ? amount * pick.perDollar : 0;
  return { pick, fee, rewards, bonus, net: rewards + bonus - fee };
}

/** Second cards that would lift the points you already earn. Bonuses are left out. */
export function pairings({ cards, balances, spend }) {
  return PAIRS.filter((p) => p.have.some((id) => cards.includes(id)) && !p.without.some((id) => cards.includes(id))).map((p) => {
    const card = cardById(p.add);
    const wallet = [...cards, p.add];
    const saved = walletValue(balances, wallet) - walletValue(balances, cards);
    const yearly = bestCards(spend, wallet).total - bestCards(spend, cards).total;
    return { card, saved, yearly, net: saved + yearly - card.fee };
  }).sort((a, b) => b.net - a.net);
}

/** Dollar values for the plays this site can work out. */
export function playValues({ cards, balances, spend, used = {}, today }) {
  const l = returnLadder({ spend, cards, used, today });
  return {
    cards: l.rightCards - l.oneCard,
    redeem: walletValue(balances, cards) - walletValue(balances, cards, ['cash']),
    perks: allPerks(cards, today) - l.perks,
    pair: Math.max(0, pairings({ cards, balances, spend })[0]?.net ?? 0),
  };
}

/* ---------- Card strategy from income and credit score ---------- */

/** Typical monthly card spending for a household income, by category. */
export function estimateSpend(income) {
  if (!(income > 0)) return {};
  const table = HOUSEHOLDS.byIncome;
  let total = table[table.length - 1][1];
  if (income <= table[0][0]) total = table[0][1];
  else for (let i = 1; i < table.length; i++) {
    const [x0, y0] = table[i - 1];
    const [x1, y1] = table[i];
    if (income <= x1) { total = y0 + ((income - x0) / (x1 - x0)) * (y1 - y0); break; }
  }
  // Many low-income households spend more than they earn. Never plan on that.
  const scale = Math.min(total, income * 0.8) / HOUSEHOLDS.averageTotal;
  return Object.fromEntries(Object.entries(HOUSEHOLDS.yearly).map(([id, n]) => [id, Math.round((n * scale) / 12 / 5) * 5]));
}

const YEAR = 12;
const POSTING = 2; // months for a bonus to arrive

/** Put picks in order and give each a start month. Null if they do not fit in a year. */
function schedule(picks, gap) {
  // Chase counts cards from every bank, so its cards go first.
  // Copies, so trying one option never changes the dates of another.
  const ordered = picks.map((p) => ({ ...p })).sort((a, b) => (b.card.issuer === 'Chase') - (a.card.issuer === 'Chase') || b.score - a.score);
  let start = 0;
  for (const p of ordered) {
    p.start = start;
    if (start + p.monthsToSpend + POSTING > YEAR) return null;
    start += Math.max(gap, p.monthsToSpend);
  }
  return ordered;
}

/**
 * Which cards to apply for, in what order, and how much to put on each.
 * Uses only the spending given. It never assumes extra spending.
 */
export function buildStrategy({ spend, cards, balances = {}, kinds = ALL_KINDS, credit, carriesBalance, recentCards = 0, maxFee = 0, maxCards = 2 }) {
  const monthly = totalSpend(spend);
  const yearly = (wallet) => bestCards(spend, wallet, kinds).total;
  const settle = cards.length ? bestSingleCard(spend, cards, ['cash']).total : monthly * YEAR * 0.01;
  const base = { monthly, settle, picks: [] };

  if (carriesBalance) return { ...base, status: 'pay-debt' };
  if (credit === 'low') return { ...base, status: 'build-credit' };
  if (credit === 'unknown') return { ...base, status: 'check-score' };
  if (monthly <= 0) return { ...base, status: 'need-spending' };

  const gap = credit === 'great' ? 3 : 6;
  let picks = [];
  while (picks.length < maxCards) {
    const wallet = [...cards, ...picks.map((p) => p.card.id)];
    const options = CARDS.filter((c) => !wallet.includes(c.id) && c.fee <= maxFee)
      .filter((c) => !(c.premium && credit !== 'great'))
      .filter((c) => !(c.issuer === 'Chase' && recentCards + picks.length >= 5))
      .map((card) => {
        const after = [...wallet, card.id];
        const monthsToSpend = Math.max(1, Math.ceil(card.offer.spend / monthly));
        const bonus = worth(card.offer.value, bestOption(card.program, after, kinds)?.typical ?? 0);
        const unlocked = walletValue(balances, after, kinds) - walletValue(balances, wallet, kinds);
        // Judge over two years, so a big bonus cannot hide a card that costs more than it earns.
        const score = bonus + unlocked + 2 * (yearly(after) - yearly(wallet)) - feesOver(card, 24);
        return { card, monthsToSpend, score };
      })
      .filter((p) => p.monthsToSpend <= p.card.offer.months && p.score >= 100)
      .sort((a, b) => b.score - a.score);
    const next = options.map((p) => schedule([...picks, p], gap)).find(Boolean);
    if (!next) break;
    picks = next;
  }
  if (!picks.length) return { ...base, status: 'none-fit' };

  const wallet = [...cards, ...picks.map((p) => p.card.id)];
  for (const p of picks) {
    p.perMonth = p.card.offer.spend / p.monthsToSpend;
    p.bonus = worth(p.card.offer.value, bestOption(p.card.program, wallet, kinds)?.typical ?? 0);
  }

  // Walk through the first year. While chasing a bonus, everything goes on that card.
  let everyday = 0;
  for (let m = 0; m < YEAR; m++) {
    const chasing = picks.find((p) => m >= p.start && m < p.start + p.monthsToSpend);
    const inUse = chasing ? [chasing.card.id] : [...cards, ...picks.filter((p) => p.start <= m).map((p) => p.card.id)];
    everyday += bestCards(spend, inUse, kinds, wallet).total / YEAR;
  }
  const bonuses = picks.reduce((s, p) => s + p.bonus, 0);
  const firstFees = picks.reduce((s, p) => s + feesOver(p.card, YEAR), 0);
  const laterFees = picks.reduce((s, p) => s + p.card.fee, 0);

  const best = bestCards(spend, wallet, kinds);
  const split = wallet.map((id) => {
    const parts = best.rows.flatMap((r) => r.parts.filter((p) => p.card.id === id && p.amount > 0).map((p) => ({ ...p, category: r.category })));
    return {
      card: cardById(id), isNew: !cards.includes(id), categories: parts.map((p) => p.category),
      yearly: parts.reduce((s, p) => s + p.amount, 0), earns: parts.reduce((s, p) => s + p.value, 0),
    };
  }).sort((a, b) => b.yearly - a.yearly);

  return {
    ...base, status: 'ready', picks, split, everyday, bonuses, firstFees, laterFees,
    yearOne: everyday + bonuses - firstFees,
    later: best.total - laterFees,
  };
}
