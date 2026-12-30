// All the math. No page code in here, so it can be tested on its own.
import { CARDS, PROGRAMS, CATEGORIES, GOALS } from './data.js';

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
export function bestCards(monthlySpend, cardIds, kinds = ALL_KINDS) {
  const cents = Object.fromEntries(programsFor(cardIds).map((id) => [id, bestOption(id, cardIds, kinds)?.typical ?? 0]));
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
