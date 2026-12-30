import { CARDS, PROGRAMS, CATEGORIES, KINDS, GOALS, PLAYS, LINES, CHECKED } from './data.js';
import * as calc from './engine.js';

/* ---------- Saved on this device only ---------- */
const KEY = 'creditpoints.v1';
const blank = () => ({
  cards: [], balances: {}, spend: {}, used: {}, mode: 'cash', filter: 'all',
  deal: { program: '', price: '', taxes: '', points: '' },
  stack: { price: 200, coupon: 0, portal: 5, offer: 10, category: 'online' },
  bill: { amount: 2000, fee: 1.75, bonus: 0 },
  doing: [], winTab: 'strategy',
  you: { income: '', maxCards: 2 },
  plan: { goal: 'cash', amount: 300, months: 12, credit: 'unknown', carriesBalance: 'no', recentCards: 0, maxFee: 100 },
});
function load() {
  const start = blank();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    const s = { ...start, ...saved, plan: { ...start.plan, ...saved.plan }, deal: { ...start.deal, ...saved.deal }, stack: { ...start.stack, ...saved.stack }, bill: { ...start.bill, ...saved.bill }, you: { ...start.you, ...saved.you } };
    s.cards = s.cards.filter(calc.cardById);
    if (!GOALS[s.plan.goal]) s.plan.goal = 'cash';
    return s;
  } catch { return start; }
}
let state = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going without saving */ } };

/* ---------- Formatting ---------- */
const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.round(n) || 0);
const count = (n) => Math.round(n).toLocaleString('en-US');
const cents = (n) => `${Number(n.toFixed(2))}¢`;
const isCash = (id) => PROGRAMS[id].unit === 'cash';
const units = (id, n) => isCash(id) ? usd(n / 100) : `${count(n)} ${PROGRAMS[id].unit}`;
const fullName = (c) => `${c.issuer === 'American Express' ? 'Amex' : c.issuer} ${c.name}`;
const rate = (card, r) => isCash(card.program) ? `${r}%` : `${r}x ${PROGRAMS[card.program].unit}`;
const feeText = (c) => c.fee === 0 ? 'No annual fee' : c.firstYearFee === 0 ? `$0 first year, then ${usd(c.fee)}` : `${usd(c.fee)} a year`;
const plastic = (c) => `<span class="plastic" style="--tint:${c.tint}" aria-hidden="true"></span>`;
const monthName = (offset) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + offset, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); };
const dayName = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const kindsForMode = () => state.mode === 'cash' ? ['cash'] : undefined;
const extLink = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

const chips = (name, options, current) => `<div class="chips">${options.map(([v, label]) =>
  `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(current) === String(v) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>`;
const numberField = ({ id, label, hint = '', value, dollars = true, placeholder = '0' }) => `
  <label class="field" for="${id}"><span>${label}</span>${hint ? `<small>${hint}</small>` : ''}
    <span class="money ${dollars ? '' : 'plain'}"><input type="number" inputmode="decimal" min="0" step="any" id="${id}" data-set="${id}" value="${value || ''}" placeholder="${placeholder}"></span></label>`;
const select = (path, label, options) => {
  const [group, id] = path.split('.');
  return `<label class="field" for="${path}"><span>${label}</span><select id="${path}" data-set="${path}">${options.map(([v, t]) => `<option value="${v}" ${String(state[group][id]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
};
/** Questions shared by the plan and the card strategy. */
const aboutYou = () => select('plan.credit', 'Credit score', [['unknown', "I don't know"], ['low', 'Under 670, or none yet'], ['good', '670 to 739'], ['great', '740 or higher']])
  + select('plan.carriesBalance', 'Do you carry a balance?', [['no', 'No, I pay in full'], ['yes', 'Yes, sometimes']])
  + select('plan.maxFee', 'Highest yearly fee', [[0, 'No fee'], [100, 'Up to $100'], [400, 'Up to $400'], [1000, 'Any fee']])
  + select('plan.recentCards', 'Cards opened in 2 years', [[0, 'None'], [1, '1 or 2'], [3, '3 or 4'], [5, '5 or more']]);
const needCards = (why) => `<div class="panel empty"><h2>Add a card first</h2><p class="muted">${why}</p>
  <div class="row" style="justify-content:center"><a class="btn" href="#/wallet">Pick my cards</a><button class="btn quiet" data-do="example">Try an example</button></div></div>`;

/* ---------- Pages ---------- */
const issuers = [...new Set(CARDS.map((c) => c.issuer))];

function boardOut() {
  const programs = calc.programsFor(state.cards);
  const shown = programs.length ? programs : ['amex'];
  const rows = (id) => calc.optionsFor(id, state.cards).sort((a, b) => b.typical - a.typical).map((o) =>
    `<li class="${o.locked ? 'off' : ''}"><span>${KINDS[o.kind]}${o.locked ? ' (locked)' : ''}</span><b>${o.high > o.typical ? `${cents(o.typical)} to ${cents(o.high)}` : cents(o.typical)}</b></li>`);
  const cash = calc.walletValue(state.balances, state.cards, ['cash']);
  const best = calc.walletValue(state.balances, state.cards);
  return `<aside class="board" aria-label="What one point buys">
    <h2>What one point buys</h2>
    <p class="muted small">${programs.length ? 'The same points are worth more in some places than others.' : 'An example, using Amex points. Pick your cards to see yours.'}</p>
    ${shown.map((id) => `<h3>${PROGRAMS[id].name}</h3>${isCash(id) ? '<ul><li><span>Every $1 of cash back</span><b>$1</b></li></ul>' : `<ul>${[...new Set(rows(id))].join('')}</ul>`}`).join('')}
    ${best > 0 ? `<dl><div><dt>Yours, as cash</dt><dd>${usd(cash)}</dd></div><div><dt>Yours, used well</dt><dd>${usd(best)}</dd></div></dl>` : ''}
  </aside>`;
}

function balancesOut() {
  const programs = calc.programsFor(state.cards);
  if (!programs.length) return '';
  return `<div class="panel"><div class="panel-head"><h2>What have you saved up?</h2><p class="muted small">It's in your bank's app. A rough number is fine.</p></div>
    <div class="fields">${programs.map((id) => numberField({
      id: `balance.${id}`, label: PROGRAMS[id].name, hint: isCash(id) ? 'In dollars' : `In ${PROGRAMS[id].unit}`, dollars: isCash(id),
      value: isCash(id) ? (state.balances[id] || 0) / 100 : state.balances[id],
    })).join('')}</div></div>`;
}

function nextOut() {
  if (!state.cards.length) return '<div class="next"><a href="#/win"><b>No cards yet?</b>Enter your income and credit score to see which cards to get first</a></div>';
  const fees = state.cards.map(calc.cardById).reduce((s, c) => s + c.fee, 0);
  const perks = state.cards.reduce((s, id) => s + calc.perkSummary(id, []).possible, 0);
  return `<div class="next">
    <a href="#/points"><b>Use my points</b>Every option, best to worst</a>
    <a href="#/perks"><b>Check my perks</b>${perks ? `Up to ${usd(perks)} a year in perks, for ${usd(fees)} in fees` : 'See the protection your cards include'}</a>
    <a href="#/spend"><b>Which card to use</b>Earn more on what you already buy</a>
    <a href="#/win"><b>Beat the system</b>Get the most back for every dollar</a>
    <a href="#/plan"><b>Make a plan</b>Reach a goal, step by step</a></div>`;
}

const wallet = {
  title: 'My cards',
  html: () => `<div class="head"><h1>What can your points do?</h1>
    <p class="lede">Pick your cards and find out what your rewards are really worth. No card numbers and no sign-up. What you enter stays in this browser.</p></div>
    <div class="split"><div class="stack">
      <form class="panel"><div class="panel-head"><h2>Which cards do you have?</h2>
        <div class="row"><button type="button" class="btn quiet" data-do="example">Try an example</button><button type="button" class="btn quiet" data-do="clear">Clear all</button></div></div>
        ${issuers.map((issuer) => `<fieldset class="issuer"><legend>${issuer}</legend><div class="tiles">${CARDS.filter((c) => c.issuer === issuer).map((c) =>
          `<label class="tile">${plastic(c)}<span><b>${c.name}</b><small>${feeText(c)}</small></span><input type="checkbox" id="card-${c.id}" data-card="${c.id}" ${state.cards.includes(c.id) ? 'checked' : ''}></label>`).join('')}</div></fieldset>`).join('')}
      </form><div data-out="balances"></div><div data-out="next"></div></div><div data-out="board"></div></div>`,
  outs: { balances: balancesOut, next: nextOut, board: boardOut },
};

function wayRow(programId, o, balance, max, isBest) {
  const amount = (c) => usd(calc.worth(balance, c));
  const value = o.high > o.typical ? `${amount(o.typical)} to ${amount(o.high)}` : amount(o.typical);
  return `<details class="way ${o.locked ? 'locked' : ''}" id="way-${programId}-${o.id}"><summary>
      <span><span class="title">${o.name}</span>${isBest ? '<span class="tag">Most value</span>' : ''}${o.locked ? '<span class="tag lock">Locked</span>' : ''}${o.estimate ? '<span class="tag est">Estimate</span>' : ''}</span>
      <span class="amount">${value}</span>
      <span class="bar" title="${cents(o.typical)} per point, up to ${cents(o.high)}"><i class="hi" style="--hi:${(o.high / max) * 100}%"></i><i class="typ" style="--typ:${(o.typical / max) * 100}%"></i></span>
    </summary><div class="detail">
      ${o.locked ? `<div class="note warn"><strong>Not available with your cards yet</strong>${o.unlock}</div>` : ''}
      <p>${o.summary} ${isCash(programId) ? '' : `<span class="muted">Usually ${cents(o.typical)} per ${PROGRAMS[programId].unit.slice(0, -1)}${o.high > o.typical ? `, and up to ${cents(o.high)}` : ''}.</span>`}</p>
      ${o.note ? `<p><b>${o.note}</b></p>` : ''}
      <h3>How to do it</h3><ol>${o.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <h3>Good for</h3><p>${o.goodFor}</p><h3>Watch out</h3><p>${o.watch}</p>
      ${o.partners ? `<h3>Where 1,000 ${PROGRAMS[programId].unit} can go</h3>${o.partnersBasis ? `<p class="muted small">${o.partnersBasis}</p>` : ''}<ul class="partners">${o.partners.map(([name, gets = 1000]) => `<li>${name}: ${count(gets)}</li>`).join('')}</ul>` : ''}
    </div></details>`;
}

function waysOut() {
  const programs = calc.programsFor(state.cards);
  return programs.map((id) => {
    const real = state.balances[id] || 0;
    const balance = real || 10000;
    const all = calc.optionsFor(id, state.cards);
    const max = Math.max(...all.map((o) => o.high));
    const list = all.filter((o) => state.filter === 'all' || o.kind === state.filter || (state.filter === 'travel' && o.kind === 'transfer'))
      .sort((a, b) => a.locked - b.locked || b.typical - a.typical);
    const open = list.filter((o) => !o.locked);
    const tie = open.length > 1 && open[0].typical === open[1].typical;
    return `<section class="panel"><div class="panel-head"><h2>${PROGRAMS[id].name}</h2><p class="muted">${real ? `You have ${units(id, real)}` : `Showing ${units(id, balance)} as an example`}</p></div>
      ${list.length ? list.map((o) => wayRow(id, o, balance, max, o === open[0] && !tie)).join('') : '<p class="muted">This program does not offer that. Choose another type above.</p>'}</section>`;
  }).join('');
}

function dealOut() {
  const { program, price, taxes, points } = state.deal;
  const r = calc.checkDeal({ price: +price, taxes: +taxes || 0, points: +points, programId: program, cardIds: state.cards });
  if (!r) return '<p class="muted">Enter the cash price and the points price to compare them. Taxes must be less than the cash price.</p>';
  const text = {
    great: ['good', 'Great use of points', `Your other options pay about ${cents(r.easy)}.`],
    fair: ['', 'Fair', `It beats or matches the ${cents(r.easy)} you can get more easily.`],
    poor: ['bad', 'Pay cash instead', `You can get ${cents(r.easy)} per point with less effort.`],
  }[r.verdict];
  return `<div class="note ${text[0]}"><strong>${text[1]}: ${cents(r.cents)} per point</strong>${text[2]}</div>`;
}

const points = {
  title: 'Use my points',
  html: () => {
    const mine = calc.programsFor(state.cards).filter((id) => !isCash(id));
    if (!state.cards.length) return `<div class="head"><h1>Use my points</h1></div>${needCards('Then you will see everything your points can do.')}`;
    if (!mine.includes(state.deal.program)) state.deal.program = mine[0] || '';
    return `<div class="head"><h1>Use my points</h1><p class="lede">Every way to use what you have, with the most valuable first. Open one to see how it works. The solid part of each bar is a realistic value, and the faded part is the most you might get.</p></div>
      <div class="stack"><fieldset><legend class="small">What do you want?</legend><div style="margin-top:8px">${chips('filter', [['all', 'Show everything'], ['cash', 'Cash'], ['gift', 'Gift cards'], ['shop', 'Shopping'], ['travel', 'Travel']], state.filter)}</div></fieldset>
      <div class="stack" data-out="ways"></div>
      ${mine.length ? `<form class="panel"><h2>Is this a good deal?</h2><p class="muted" style="margin:6px 0 16px">Found a flight, hotel or gift card you can buy with points? Check it before you redeem.</p>
        <div class="fields"><label class="field" for="deal.program"><span>Points</span><select id="deal.program" data-set="deal.program">${mine.map((id) => `<option value="${id}" ${state.deal.program === id ? 'selected' : ''}>${PROGRAMS[id].name}</option>`).join('')}</select></label>
        ${numberField({ id: 'deal.price', label: 'Price in cash', value: state.deal.price })}${numberField({ id: 'deal.points', label: 'Price in points', value: state.deal.points, dollars: false })}${numberField({ id: 'deal.taxes', label: 'Taxes you still pay', value: state.deal.taxes })}</div>
        <div data-out="deal" aria-live="polite" style="margin-top:16px"></div></form>` : ''}</div>`;
  },
  outs: { ways: waysOut, deal: dealOut },
};

function perksOut() {
  return state.cards.map((id) => {
    const s = calc.perkSummary(id, state.used[id] || []);
    const c = s.card;
    const verdict = c.fee === 0 ? '<div class="note good"><strong>No fee to cover</strong>Anything you use here is a bonus.</div>'
      : s.net >= 0 ? `<div class="note good"><strong>Your perks cover the fee</strong>You use ${usd(s.used)} and pay ${usd(c.fee)}, so you come out ${usd(s.net)} ahead before counting points.</div>`
        : `<div class="note warn"><strong>${usd(-s.net)} of the fee is not covered yet</strong>You use ${usd(s.used)} of perks against a ${usd(c.fee)} fee. Your points need to make up the rest.</div>`;
    return `<section class="panel"><div class="panel-head"><h2 class="row">${plastic(c)} ${fullName(c)}</h2><p class="muted">${feeText(c)}</p></div>
      ${s.perks.length ? `${verdict}<div style="margin-top:14px">${s.perks.map((p) => `<label class="perk"><input type="checkbox" id="perk-${id}-${p.id}" data-perk="${id}:${p.id}" ${(state.used[id] || []).includes(p.id) ? 'checked' : ''}>
        <span><b>${p.name}</b>${p.enroll ? ' <span class="tag est">Turn on first</span>' : ''}</span><span class="val">${usd(p.value)}</span>
        <p class="muted small">${p.cadence}. ${p.how}${p.ends ? ` Ends ${dayName(p.ends)}.` : ''}</p></label>`).join('')}</div>` : '<p>This card has no yearly credits. Its value is in the rewards you earn.</p>'}
      <h3 style="margin-top:18px">Also included</h3><ul class="list">${c.protections.map((p) => `<li>${p}</li>`).join('')}<li>Foreign transaction fee: ${c.fx.toLowerCase()}</li>${c.extra ? `<li>${c.extra}</li>` : ''}</ul>
      <p class="small" style="margin-top:12px">${extLink(c.url, `Check current terms at ${c.issuer}`)}</p></section>`;
  }).join('');
}
const perks = {
  title: 'Perks',
  html: () => `<div class="head"><h1>Perks you already pay for</h1><p class="lede">Tick only what you would use anyway. A $10 credit is worth nothing if it makes you spend $25 you had not planned to.</p></div>
    ${state.cards.length ? '<div class="stack" data-out="perks"></div>' : needCards('Then you will see which perks come with them.')}`,
  outs: { perks: perksOut },
};

function spendOut() {
  const kinds = kindsForMode();
  const { rows, total } = calc.bestCards(state.spend, state.cards, kinds);
  const single = calc.bestSingleCard(state.spend, state.cards, kinds);
  const extra = total - single.total;
  const quarter = calc.quarterKey();
  const flex = state.cards.includes('cff') && calc.cardById('cff').quarters[quarter];
  return `<div class="panel"><div class="panel-head"><h2>Your cheat sheet</h2><p class="muted">${total ? `About ${usd(total)} a year` : 'Add spending to see dollar amounts'}</p></div>
    <div class="scroll"><table><thead><tr><th>Buying</th><th>Use</th><th class="r">Per year</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${r.category.label}</td><td>${r.parts.map((p, i) => `${i ? '<br><span class="muted">then </span>' : ''}<b>${fullName(p.card)}</b> <span class="muted">${rate(p.card, p.rate)}${p.cap ? ` on the first ${usd(p.cap)} a year` : ''}</span>`).join('')}</td><td class="r">${usd(r.value)}</td></tr>`).join('')}
    </tbody></table></div>
    ${total && state.cards.length > 1 ? `<p style="margin-top:14px">${extra >= 1 ? `That is <b>${usd(extra)} more</b> a year than using only your ${fullName(calc.cardById(single.id))}.` : `Your ${fullName(calc.cardById(single.id))} is enough. Switching cards would not earn you more.`}</p>` : ''}
    ${flex ? `<div class="note" style="margin-top:14px"><strong>Freedom Flex this quarter: 5x</strong>On ${flex}, up to $1,500, once you activate it.</div>` : ''}
    ${state.cards.includes('discoverit') ? '<div class="note" style="margin-top:14px"><strong>Discover it: check this quarter\'s 5% categories</strong>They are in your Discover account, and you have to activate them.</div>' : ''}</div>`;
}
const spend = {
  title: 'Which card to use',
  html: () => `<div class="head"><h1>Which card to use</h1><p class="lede">Match each kind of purchase to the card that pays the most for it. Buy only what you normally would.</p></div>
    ${state.cards.length ? `<div class="stack"><form class="panel stack"><fieldset><legend>How will you use your points?</legend><div style="margin-top:8px">${chips('mode', [['cash', 'I just want cash'], ['max', "I'll go for the most value"]], state.mode)}</div></fieldset>
      <div class="panel-head" style="margin-bottom:0"><h2>What do you spend in a month?</h2><button type="button" class="btn quiet" data-do="typical">Fill in sample amounts</button></div>
      <div class="fields">${CATEGORIES.map((c) => numberField({ id: `spend.${c.id}`, label: c.label, hint: c.hint, value: state.spend[c.id] })).join('')}</div></form><div data-out="spend"></div></div>` : needCards('Then you will get a cheat sheet for everyday spending.')}`,
  outs: { spend: spendOut },
};

function newCardHtml({ status, picks }, months) {
  const messages = {
    'pay-debt': ['bad', 'No. Pay off your balance first.', 'Card interest is often 20% or more a year, while rewards are usually 1% to 5%. Put cash back toward the balance, and come back to this once you pay in full each month.'],
    'not-needed': ['good', "No, you don't need one.", 'Your current cards and spending should get you there.'],
    'build-credit': ['warn', 'Not yet.', 'Most of these cards look for a score of 670 or higher. Pay on time, keep balances low, and avoid new applications for a while.'],
    'check-score': ['warn', 'Check your score first.', 'Many banks and card apps show it for free. Then set it above to see your options.'],
    'need-spending': ['warn', 'Tell me what you spend first.', 'New card bonuses require a certain amount of spending. Fill in your monthly spending to see which ones you could reach.'],
    'none-fit': ['', 'Probably not.', 'No card here would add much with your spending, timing and fee limit. A longer timeline would open up more choices.'],
  };
  if (messages[status]) { const [tone, title, body] = messages[status]; return `<div class="note ${tone}"><strong>${title}</strong>${body}</div>`; }
  return `<p>It could help. These fit your spending, timing and fee limit. One is enough.</p>${picks.map(({ card, monthsToSpend, bonus, everyday, fees, net }) => `<div class="pick">
    <div class="pick-head">${plastic(card)}<div><h3>${fullName(card)}</h3><p class="muted small">${feeText(card)}</p></div></div>
    <dl><div><dt>Welcome bonus</dt><dd>${card.offer.upTo ? 'Up to ' : ''}${units(card.program, card.offer.value)}</dd></div><div><dt>To earn it</dt><dd>Spend ${usd(card.offer.spend)} in ${card.offer.months} months</dd></div><div><dt>At your spending</dt><dd>About ${plural(monthsToSpend, 'month')}</dd></div><div><dt>Added over ${plural(months, 'month')}</dt><dd>About ${usd(net)}</dd></div></dl>
    <p class="small muted">That is ${usd(bonus)} from the bonus${everyday >= 1 ? ` and ${usd(everyday)} from everyday use and better redemptions` : ''}${fees ? `, minus ${usd(fees)} in fees` : ''}. Offer seen at ${card.offer.seen}.${card.offer.old ? ' That is a while ago, so it may have changed.' : ''}${card.offer.upTo ? ' Your offer may be lower.' : ''}${card.issuer === 'American Express' ? ' Amex usually gives one welcome bonus per card, per lifetime.' : ''}</p>
    <p style="margin-top:8px">${extLink(card.url, `See the current offer at ${card.issuer}`)}</p></div>`).join('')}
    <p class="small muted" style="margin-top:12px">Approval is never guaranteed, and applying can lower your score for a while.</p>`;
}

function planOut() {
  const f = state.plan;
  const input = { ...f, amount: +f.amount || 0, months: +f.months, recentCards: +f.recentCards, maxFee: +f.maxFee, carriesBalance: f.carriesBalance === 'yes', spend: state.spend, cards: state.cards, balances: state.balances };
  if (!input.amount) return '<div class="panel"><p class="muted">Enter an amount to see your plan.</p></div>';
  const p = calc.buildPlan(input);
  const onTrack = p.gap <= 0;
  const ready = p.now >= input.amount;
  const pct = (n) => `${Math.min(100, (n / Math.max(input.amount, p.projected)) * 100)}%`;
  const pick = p.newCard.picks[0];
  const best = calc.bestCards(state.spend, state.cards, GOALS[f.goal].kinds).rows.filter((r) => r.value > 0).sort((a, b) => b.value - a.value).slice(0, 4);
  const trip = f.goal === 'trip';
  const steps = [];
  if (input.carriesBalance) steps.push(['First', 'Pay down your card balance', 'Use any cash back you have toward it. Interest wipes out rewards.']);
  else steps.push(['Now', 'Turn on autopay for the full balance', 'Rewards only pay off if you never pay interest.']);
  steps.push(['Now', 'Should you open a new card?', newCardHtml(p.newCard, input.months)]);
  if (pick) steps.push([`By ${monthName(pick.monthsToSpend)}`, 'Reach the bonus with normal spending', `If you open the ${fullName(pick.card)}, move your usual purchases to it until you have spent ${usd(pick.card.offer.spend)}. The bonus can take up to two months to arrive.`]);
  if (best.length) steps.push([pick ? 'After that' : 'Every month', 'Use the right card', `<ul class="list">${best.map((r) => `<li>${r.category.label}: <b>${fullName(r.parts[0].card)}</b></li>`).join('')}</ul><p><a href="#/spend">See the full cheat sheet</a></p>`]);
  else steps.push(['Every month', 'Use the right card', state.cards.length ? '<a href="#/spend">Add your monthly spending</a> to see what you would earn.' : '<a href="#/wallet">Add your cards</a> to see which one to use.']);
  if (trip) steps.push([ready ? 'Now' : `From ${monthName(Math.max(0, input.months - 3))}`, 'Look before you move any points', 'Find a flight or hotel you can book with points, then <a href="#/points">check the deal</a>. Transfers cannot be undone.']);
  const redeem = p.redemptions.filter((r) => r.option);
  steps.push([ready ? 'When you like' : monthName(input.months), 'Use your points in this order', redeem.length ? `<ol class="list">${redeem.map((r) => `<li><b>${PROGRAMS[r.programId].name}</b>: ${r.option.name}${isCash(r.programId) ? '' : ` (about ${cents(r.option.typical)} each)`}.${r.saveForLater ? ` <span class="muted">Use these last. They are worth about ${cents(r.saveForLater.typical)} each toward ${r.saveForLater.kind === 'transfer' || r.saveForLater.kind === 'travel' ? 'travel' : 'other options'}.</span>` : ''}</li>`).join('')}</ol><p><a href="#/points">See how to do it</a></p>` : 'Once you have a card, this will show the best way to redeem.']);

  return `<section class="panel"><h2>${ready ? 'You already have enough' : onTrack ? "You're on track" : `You'd be about ${usd(p.gap)} short`}</h2>
    <p class="muted" style="margin-top:4px">Goal: ${usd(input.amount)} by ${monthName(input.months)}.${!ready && p.monthsNeeded ? ` At this pace it would take about ${plural(p.monthsNeeded, 'month')}.` : ''}${trip ? ' This assumes you find a decent deal by moving points to a travel partner where you can.' : ''}</p>
    <div class="progress" role="img" aria-label="${usd(p.now)} saved and ${usd(p.earned)} still to earn, toward ${usd(input.amount)}"><i class="a" style="width:${pct(p.now)}"></i><i class="b" style="width:${pct(p.earned)}"></i></div>
    <div class="key num"><span style="--c:var(--blue)">Have now: <b>${usd(p.now)}</b></span><span style="--c:var(--blue-soft)">Will earn: <b>${usd(p.earned)}</b></span><span style="--c:var(--sunken)">Goal: <b>${usd(input.amount)}</b></span></div></section>
    <section class="panel"><div class="panel-head"><h2>Your steps</h2><button class="btn quiet" data-do="print">Print or save</button></div><ol class="steps">${steps.map(([when, title, body]) => `<li><span>${when}</span><div><h3>${title}</h3><div style="margin-top:6px">${body}</div></div></li>`).join('')}</ol></section>`;
}
const plan = {
  title: 'Make a plan',
  html: () => {
    const f = state.plan;
    const hasSpend = Object.values(state.spend).some(Boolean);
    return `<div class="head"><h1>Make a plan</h1><p class="lede">Choose what you want. You'll get the steps, and an honest answer on whether a new card is worth it.</p></div>
      <div class="stack"><form class="panel stack"><fieldset><legend>What do you want?</legend><div style="margin-top:8px">${chips('goal', Object.entries(GOALS).map(([k, g]) => [k, g.label]), f.goal)}</div></fieldset>
      <div class="fields">${numberField({ id: 'plan.amount', label: 'How much do you need?', value: f.amount })}
        ${select('plan.months', 'When?', [[3, 'In 3 months'], [6, 'In 6 months'], [9, 'In 9 months'], [12, 'In a year'], [18, 'In 18 months'], [24, 'In 2 years']])}
        ${aboutYou()}</div>
      ${hasSpend ? '' : `<p class="note">The plan uses your monthly spending, which is empty. <a href="#/spend">Add it</a>, or <button type="button" class="btn quiet" data-do="typical" style="padding:4px 10px">use sample amounts</button></p>`}</form><div class="stack" data-out="plan" aria-live="polite"></div></div>`;
  },
  outs: { plan: planOut },
};

const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

/** Their own spending if they entered any, otherwise an estimate from income. */
const spendToUse = () => Object.values(state.spend).some(Boolean) ? { spend: state.spend, own: true } : { spend: calc.estimateSpend(+state.you.income), own: false };

function strategyOut() {
  const f = state.plan;
  const { spend: amounts, own } = spendToUse();
  if (!own && !(+state.you.income > 0)) return '<div class="panel"><p class="muted">Enter your household income to see your strategy.</p></div>';
  const r = calc.buildStrategy({
    spend: amounts, cards: state.cards, balances: state.balances, kinds: kindsForMode(), credit: f.credit, carriesBalance: f.carriesBalance === 'yes',
    recentCards: +f.recentCards, maxFee: +f.maxFee, maxCards: +state.you.maxCards,
  });
  const basis = `<p class="muted small" style="margin-top:12px">${own ? `Based on the ${usd(r.monthly)} a month you entered. <a href="#/spend">Change it</a>` : `We estimated ${usd(r.monthly)} a month of card spending from your income, using US government averages. It leaves out rent, utilities and insurance. <button type="button" class="btn quiet" data-do="useEstimate" style="padding:4px 10px">Adjust it to match yours</button>`}</p>`;
  const stop = {
    'pay-debt': ['bad', "Don't open a card yet. Pay off your balance first.", 'Interest costs far more than any card pays back. Put your cash back and any spare money toward the balance. Once you pay in full every month, come back and this will be worth real money.'],
    'check-score': ['warn', 'Find your credit score first', 'Many banks and card apps show it for free, and checking it does not hurt it. Then choose your range above.'],
    'need-spending': ['warn', 'Add your spending', 'The strategy depends on what you already buy.'],
    'none-fit': ['', 'Your current setup is hard to beat', 'No new card would add much with your spending and fee limit. Focus on the playbook instead.'],
  }[r.status];
  if (stop) return `<div class="note ${stop[0]}"><strong>${stop[1]}</strong>${stop[2]}</div>`;
  if (r.status === 'build-credit') return `<section class="panel"><h2>Build your score first</h2><p class="muted" style="margin-top:4px">The best cards usually want 670 or higher. Applying now risks a rejection that lowers your score.</p>
    <ol class="steps" style="margin-top:14px">${[['Now', 'Get one starter card', 'Look for a secured card, where you leave a refundable deposit, or a student card. Choose one with no annual fee.'],
      ['Every month', 'Put one small bill on it', 'A phone or streaming bill is plenty. Turn on autopay for the full balance.'],
      ['Always', 'Keep the balance low', 'Stay under 30% of your limit, and lower is better. On a $300 limit, that means under $90.'],
      ['In 6 to 12 months', 'Check your score again', 'At 670 or more, come back here for your card strategy.']].map(([when, title, body]) => `<li><span>${when}</span><div><h3>${title}</h3><p style="margin-top:6px">${body}</p></div></li>`).join('')}</ol></section>`;

  const max = Math.max(r.settle, r.yearOne, r.later, 1);
  const bar = (label, n) => `<div><span>${label}</span><b>${usd(n)}</b><span class="bar"><i class="typ" style="--typ:${Math.max(0, (n / max) * 100)}%"></i></span></div>`;
  const when = (m) => m === 0 ? 'Now' : monthName(m);
  const total = r.split.reduce((s, x) => s + x.yearly, 0);
  return `<section class="panel"><h2>You could get back about ${usd(r.yearOne)} in your first year</h2>
      <p class="muted" style="margin-top:4px">That is ${usd(r.yearOne - r.settle)} more than settling, without spending an extra dollar.</p>
      <div class="ladder">${bar(state.cards.length ? 'Settling: your best single card, taken as cash' : 'Settling: a basic 1% card', r.settle)}${bar('This strategy, first year', r.yearOne)}${bar('This strategy, each year after', r.later)}</div>
      <p class="muted small">First year: ${usd(r.bonuses)} in welcome bonuses and ${usd(r.everyday)} from everyday spending, minus ${usd(r.firstFees)} in new fees. Card perks are not counted.${state.cards.length ? " Fees on cards you already have aren't counted either, since you pay them both ways." : ''}</p>${basis}</section>
    <section class="panel"><h2>Apply in this order</h2><ol class="steps" style="margin-top:14px">${r.picks.map((p, i) => `<li><span>${when(p.start)}</span><div>
      <div class="pick-head">${plastic(p.card)}<div><h3>${i + 1}. ${fullName(p.card)}</h3><p class="muted small">${feeText(p.card)}</p></div></div>
      <p style="margin-top:10px"><b>Put about ${usd(p.perMonth)} a month on it for ${plural(p.monthsToSpend, 'month')}.</b> That reaches the ${usd(p.card.offer.spend)} you need for ${p.card.offer.upTo ? 'up to ' : ''}${units(p.card.program, p.card.offer.value)}${isCash(p.card.program) ? ' back' : `, worth about ${usd(p.bonus)} to you`}. You have ${p.card.offer.months} months to do it.${p.perMonth > r.monthly * 0.85 ? ' This takes nearly all of your card spending, so there is little room to spare.' : ''}</p>
      <p class="small muted" style="margin-top:6px">Offer seen at ${p.card.offer.seen}.${p.card.offer.old ? ' That is a while ago, so it may have changed.' : ''}${p.card.offer.upTo ? ' Yours may be lower.' : ''} ${extLink(p.card.url, `Check it at ${p.card.issuer}`)}</p></div></li>`).join('')}</ol>
      ${r.picks.length > 1 ? `<p class="muted small">The gaps give your score time to recover between applications.${r.picks[0].card.issuer === 'Chase' ? ' Chase goes first because it counts new cards from every bank.' : ''}</p>` : ''}</section>
    <section class="panel"><h2>Then, how much goes on each card</h2><p class="muted" style="margin:4px 0 10px">Once the bonuses are done, split your normal spending like this.</p>
      <div class="scroll"><table class="cards"><thead><tr><th>Card</th><th>Use it for</th><th class="r">A month</th><th class="r">A year</th><th class="r">You get back</th></tr></thead><tbody>
      ${r.split.map((x) => `<tr><td><b>${fullName(x.card)}</b>${x.isNew ? ' <span class="tag">New</span>' : ''}</td><td>${x.categories.length ? x.categories.map((c) => c.label).join(', ') : x.card.fee ? `<span>Nothing regular, and it costs ${usd(x.card.fee)} a year. <a href="#/perks">Keep it only if you use its perks</a>, or ask about a cheaper version.</span>` : '<span class="muted">Nothing regular. Use it every few months to keep it open.</span>'}</td><td class="r" data-label="A month">${usd(x.yearly / 12)}</td><td class="r" data-label="A year">${usd(x.yearly)}</td><td class="r" data-label="You get back">${usd(x.earns)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="2">Total</td><td class="r" data-label="A month">${usd(total / 12)}</td><td class="r" data-label="A year">${usd(total)}</td><td class="r" data-label="You get back">${usd(r.split.reduce((s, x) => s + x.earns, 0))}</td></tr></tfoot></table></div></section>
    <div class="note warn"><strong>Before you apply</strong>Pay every card in full each month. If you would need to spend more than usual to reach a bonus, skip that card. Approval is never guaranteed, and banks also look at your income, rent and other debts.</div>`;
}

function ladderOut() {
  const l = calc.returnLadder({ spend: state.spend, cards: state.cards, used: state.used });
  if (!l.yearSpend) return `<section class="panel"><h2>What do you get back per $100?</h2><p class="muted" style="margin:6px 0 14px">Add your monthly spending to find out.</p><div class="row"><a class="btn" href="#/spend">Add my spending</a><button type="button" class="btn quiet" data-do="typical">Use sample amounts</button></div></section>`;
  const steps = [
    ['One card for everything, taken as cash', l.oneCard],
    ['The right card for each purchase', l.rightCards],
    ['Points used for the most value', l.bestUse],
    [`After ${usd(l.perks)} in perks you use and ${usd(l.fees)} in fees`, l.net],
  ];
  const max = Math.max(...steps.map(([, n]) => n), 1);
  const tone = l.net >= l.rightCards ? 'good' : 'warn';
  const advice = l.net < 0 ? 'Your fees cost more than you get back. Use more of your perks, or ask about a cheaper card.'
    : l.net < l.bestUse ? `Fees take back ${usd(l.bestUse - l.net)} a year. <a href="#/perks">Tick the perks you use</a> to see if they cover it.`
      : 'Your perks cover your fees, so everything else is profit.';
  return `<section class="panel"><h2>For every $100 you spend, you get back ${money(l.per100(l.net))}</h2>
    <p class="muted" style="margin-top:4px">Based on ${usd(l.yearSpend)} of spending a year. Each step adds to the one before.</p>
    <div class="ladder">${steps.map(([label, n]) => `<div><span>${label}</span><b>${money(l.per100(n))}</b><span class="bar" title="${usd(n)} a year"><i class="typ" style="--typ:${Math.max(0, (n / max) * 100)}%"></i></span></div>`).join('')}</div>
    <div class="note ${tone}" style="margin-top:16px">${advice}</div></section>`;
}

function stackOut() {
  const s = state.stack;
  const r = calc.stackPurchase({ price: +s.price, coupon: +s.coupon || 0, portal: +s.portal || 0, offer: +s.offer || 0, category: s.category, cards: state.cards, kinds: kindsForMode() });
  if (!r) return '<p class="muted">Enter a price that is higher than the coupon.</p>';
  const rows = [['Sale or coupon', r.parts.coupon], ['Shopping portal', r.parts.portal], ['Card offer', r.parts.offer], [`${fullName(r.pick.card)}, ${rate(r.pick.card, r.pick.rate)}`, r.parts.card]];
  return `<div class="note good"><strong>You get back ${money(r.total)}, or ${r.percent.toFixed(1)}%</strong>Your ${money(+s.price)} purchase really costs ${money(+s.price - r.total)}.</div>
    <div class="scroll"><table style="margin-top:10px"><tbody>${rows.map(([label, n]) => `<tr><td>${label}</td><td class="r">${money(n)}</td></tr>`).join('')}</tbody></table></div>`;
}

function billOut() {
  const b = state.bill;
  const r = calc.feeCheck({ amount: +b.amount, feePercent: +b.fee || 0, bonus: +b.bonus || 0, cards: state.cards, kinds: kindsForMode() });
  if (!r) return '<p class="muted">Enter the bill amount.</p>';
  const detail = `The fee is ${money(r.fee)}. You earn ${money(r.rewards)} with your ${fullName(r.pick.card)}${r.bonus ? `, plus the ${money(r.bonus)} bonus` : ''}.`;
  return r.net > 0 ? `<div class="note good"><strong>Worth it: you come out ${money(r.net)} ahead</strong>${detail}</div>`
    : `<div class="note bad"><strong>${r.net < 0 ? `Not worth it: you lose ${money(-r.net)}` : 'You break even'}</strong>${detail} Pay from your bank account instead.</div>`;
}

function playsOut() {
  const input = { cards: state.cards, balances: state.balances, spend: state.spend, used: state.used };
  const values = calc.playValues(input);
  const pair = calc.pairings(input)[0];
  const worthText = { cards: 'more a year', redeem: 'more from your points', perks: 'unused perks, at most', pair: 'in the first year' };
  const level = (name) => {
    const list = PLAYS.filter((p) => p.level === name).map((p) => ({ ...p, amount: p.value ? values[p.value] : 0 })).sort((a, b) => b.amount - a.amount);
    return `<h3 class="level">${name}</h3>${list.map((p) => `<div class="play"><input type="checkbox" id="doing-${p.id}" data-play="${p.id}" aria-label="I'm doing this: ${p.name}" ${state.doing.includes(p.id) ? 'checked' : ''}>
      <details class="way" id="play-${p.id}"><summary><span class="title">${p.name}</span>${p.amount >= 1 ? `<span class="amount">${usd(p.amount)}<small>${worthText[p.value]}</small></span>` : ''}</summary>
      <div class="detail"><p>${p.why}</p>${p.id === 'pair' && pair && pair.net >= 1 ? `<div class="note" style="margin-top:10px"><strong>For you: add a ${fullName(pair.card)}</strong>Your saved points would gain about ${usd(pair.saved)}, and you would earn about ${usd(pair.yearly)} more a year${pair.card.fee ? `. The fee is ${usd(pair.card.fee)}` : ', with no annual fee'}. This leaves out any welcome bonus.</div>` : ''}
      <h3>How to do it</h3><ol>${p.steps.map((s) => `<li>${s}</li>`).join('')}</ol><h3>Watch out</h3><p>${p.watch}</p>${p.link ? `<p style="margin-top:12px"><a href="${p.link[0]}">${p.link[1]}</a></p>` : ''}</div></details></div>`).join('')}`;
  };
  return `<section class="panel"><div class="panel-head"><h2>Your playbook</h2><p class="muted">Doing ${state.doing.length} of ${PLAYS.length}</p></div>
    <p class="muted">Tick the ones you already do. Dollar amounts are estimates from your own cards.</p>${['Easy', 'Some effort', 'Be careful'].map(level).join('')}</section>`;
}

const win = {
  title: 'Beat the system',
  html: () => {
    const s = state.stack;
    const lines = `<section class="panel"><h2>Lines not to cross</h2><p class="muted" style="margin-top:4px">These cost people their points, their accounts, or worse.</p><dl class="terms">${LINES.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl></section>`;
    const modes = `<fieldset><legend class="small">How will you use your points?</legend><div style="margin:8px 0 18px">${chips('mode', [['cash', 'I just want cash'], ['max', "I'll go for the most value"]], state.mode)}</div></fieldset>`;
    const tabs = {
      strategy: () => `<form class="panel"><h2>What should I do about credit?</h2><p class="muted" style="margin:4px 0 16px">Tell us a little, and get which cards to apply for, in what order, and how much to put on each.</p>${modes}
        <div class="fields">${numberField({ id: 'you.income', label: 'Household income a year', value: state.you.income })}${aboutYou()}${select('you.maxCards', 'New cards, at most', [[1, '1'], [2, '2'], [3, '3']])}</div></form>
        <div class="stack" data-out="strategy" aria-live="polite"></div>`,
      return: () => state.cards.length ? '<div data-out="ladder"></div>' : needCards('Then you will see how much you get back now, and how much you could.'),
      tools: () => state.cards.length ? `<form class="panel"><h2>Stack one purchase</h2><p class="muted" style="margin:4px 0 16px">Savings from different places add up on the same purchase. Change the numbers to try your own.</p>${modes}
        <div class="fields">${numberField({ id: 'stack.price', label: 'Price', value: s.price })}${select('stack.category', 'What is it?', CATEGORIES.map((c) => [c.id, c.label]))}
          ${numberField({ id: 'stack.coupon', label: 'Sale or coupon', value: s.coupon })}${numberField({ id: 'stack.portal', label: 'Portal cash back, in %', value: s.portal, dollars: false })}${numberField({ id: 'stack.offer', label: 'Card offer', value: s.offer })}</div>
        <div data-out="stack" aria-live="polite" style="margin-top:16px"></div></form>
      <form class="panel"><h2>Is a card fee worth paying?</h2><p class="muted" style="margin:4px 0 16px">For rent, taxes or tuition that cost extra to pay by card. Add a welcome bonus only if this bill is what gets you there.</p>
        <div class="fields">${numberField({ id: 'bill.amount', label: 'Bill', value: state.bill.amount })}${numberField({ id: 'bill.fee', label: 'Card fee, in %', value: state.bill.fee, dollars: false })}${numberField({ id: 'bill.bonus', label: 'Welcome bonus value', value: state.bill.bonus })}</div>
        <div data-out="bill" aria-live="polite" style="margin-top:16px"></div></form>` : needCards('The calculators use your own cards to work out what you would get back.'),
      plays: () => `<div data-out="plays"></div>${lines}`,
    };
    if (!tabs[state.winTab]) state.winTab = 'strategy';
    return `<div class="head"><h1>Beat the system</h1><p class="lede">Card companies do well when people forget perks, redeem badly and pay interest. Do the opposite, and you get more back for the same spending. Everything here is within the rules.</p></div>
      <div class="stack">${chips('winTab', [['strategy', 'My card strategy'], ['return', 'My return'], ['tools', 'Calculators'], ['plays', 'Playbook']], state.winTab)}${tabs[state.winTab]()}</div>`;
  },
  outs: { strategy: strategyOut, ladder: ladderOut, stack: stackOut, bill: billOut, plays: playsOut },
};

const basics = {
  title: 'Basics',
  html: () => `<div class="head"><h1>New to points? Start here.</h1><p class="lede">Points are a small rebate on things you buy. They are worth having only if you never pay interest to get them.</p></div>
    <div class="stack"><section class="panel"><h2>Five rules that matter most</h2><ol class="list">
      <li>Pay the full balance every month. If you can't, focus on that and ignore points for now.</li><li>Don't spend more to earn more. A 3% reward on something you didn't need is a 97% loss.</li>
      <li>Points don't earn interest, and their value can drop. Use them within a year or two.</li><li>Check what a point is worth before you redeem. The easiest option is often the worst one.</li><li>Before closing a card, use or move its points. You can lose them.</li></ol></section>
    <section class="panel"><h2>Words you'll see</h2><dl class="terms">
      <dt>Cents per point</dt><dd>What you get for each point. If 10,000 points buy a $100 gift card, that is 1¢ per point.</dd>
      <dt>Statement credit</dt><dd>Money taken off your card balance. You still have to make your monthly payment.</dd>
      <dt>Welcome bonus</dt><dd>Extra points for spending a set amount soon after opening a card. It is usually the largest reward you will get from it.</dd>
      <dt>Transfer partner</dt><dd>An airline or hotel program you can move bank points into. Often the best value, and always one-way.</dd>
      <dt>Travel portal</dt><dd>Your bank's own travel booking site, where you can pay with points.</dd>
      <dt>Annual fee</dt><dd>What the card costs each year. It makes sense only if you use more than that in rewards and perks.</dd>
      <dt>Foreign transaction fee</dt><dd>An extra charge, often around 3%, on purchases outside the US. Many cards don't charge it.</dd>
      <dt>5/24</dt><dd>Chase usually turns you down if you opened five or more cards, from any bank, in the last 24 months.</dd></dl></section>
    <section class="panel"><h2>Where the numbers come from</h2><p style="margin:8px 0 14px">Last checked ${dayName(CHECKED)}. The 1.5¢ used for travel partners is our own cautious planning number. Many guides quote closer to 2¢, which takes more effort to get.</p>
      <div class="scroll"><table><thead><tr><th>Program</th><th>Source</th></tr></thead><tbody>${Object.values(PROGRAMS).map((p) => `<tr><td>${p.name}</td><td class="muted">${p.source}</td></tr>`).join('')}<tr><td>Spending by income</td><td class="muted">US Bureau of Labor Statistics, Consumer Expenditures 2025</td></tr></tbody></table></div>
      <h3 style="margin-top:20px">Cards covered</h3><p class="partners">${CARDS.map((c) => `${extLink(c.url, fullName(c))}<br>`).join('')}</p></section></div>`,
  outs: {},
};

/* ---------- Drawing and events ---------- */
const PAGES = { wallet, points, perks, spend, win, plan, basics };
const main = document.getElementById('main');
let page;

/** Redraw results without disturbing the field someone is typing in. */
function refresh() {
  const active = document.activeElement;
  for (const [name, draw] of Object.entries(page.outs)) {
    const el = main.querySelector(`[data-out="${name}"]`);
    if (!el || (active?.type === 'number' && el.contains(active))) continue;
    const open = [...el.querySelectorAll('details[open]')].map((d) => d.id);
    const focused = el.contains(active) ? active.id : null;
    el.innerHTML = draw();
    open.forEach((id) => document.getElementById(id)?.setAttribute('open', ''));
    if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
  }
}
function show({ keepScroll = false } = {}) {
  const name = location.hash.replace('#/', '');
  page = PAGES[name] || wallet;
  document.title = `${page.title} · CreditPoints`;
  document.querySelectorAll('nav a').forEach((a) => {
    const here = PAGES[a.hash.replace('#/', '')] === page;
    a.toggleAttribute('aria-current', here);
    if (here) { a.setAttribute('aria-current', 'page'); a.parentElement.scrollLeft = a.offsetLeft - 60; }
  });
  main.innerHTML = page.html();
  refresh();
  if (!keepScroll) { scrollTo(0, 0); }
}
const update = () => { save(); refresh(); };

function setValue(path, raw) {
  const [group, id] = path.split('.');
  const n = Math.max(0, parseFloat(raw) || 0);
  if (group === 'balance') state.balances[id] = isCash(id) ? Math.round(n * 100) : Math.round(n);
  else if (group === 'spend') state.spend[id] = n;
  else state[group][id] = raw;
}

const actions = {
  example() {
    const typical = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.example]));
    state = { ...blank(), cards: ['cfu', 'gold', 'savor'], balances: { chase: 42000, amex: 60000, c1cash: 8500 }, spend: typical };
    state.plan = { ...state.plan, goal: 'trip', amount: 3500, credit: 'great' };
    state.you.income = 85000;
    save(); show();
  },
  clear() { state = blank(); save(); show(); },
  useEstimate() { state.spend = calc.estimateSpend(+state.you.income); save(); location.hash = '#/spend'; },
  typical() { state.spend = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.example])); save(); show({ keepScroll: true }); },
  print() { print(); },
};

main.addEventListener('submit', (e) => e.preventDefault());
main.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) actions[b.dataset.do](); });
main.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.set) { setValue(t.dataset.set, t.value); return update(); }
  if (t.dataset.card) {
    state.cards = CARDS.map((c) => c.id).filter((id) => id === t.dataset.card ? t.checked : state.cards.includes(id));
    return update();
  }
  if (t.dataset.play) {
    state.doing = PLAYS.map((p) => p.id).filter((id) => id === t.dataset.play ? t.checked : state.doing.includes(id));
    return update();
  }
  if (t.dataset.perk) {
    const [card, perk] = t.dataset.perk.split(':');
    const used = new Set(state.used[card]);
    if (t.checked) used.add(perk); else used.delete(perk);
    state.used[card] = [...used];
    return update();
  }
  if (t.name === 'filter' || t.name === 'mode') { state[t.name] = t.value; return update(); }
  if (t.name === 'winTab') { state.winTab = t.value; save(); show({ keepScroll: true }); return document.getElementById(t.id)?.focus({ preventScroll: true }); }
  if (t.name === 'goal') {
    state.plan.goal = t.value;
    state.plan.amount = GOALS[t.value].amount;
    document.getElementById('plan.amount').value = state.plan.amount;
    update();
  }
});
addEventListener('hashchange', () => { show(); main.focus({ preventScroll: true }); });
show();
