// Card and points facts. This is the file to edit when terms change.
//
// Values are in cents per point. Cash back programs are stored in cents
// (1 unit = 1 cent), so the same math works for both.
//
// low / typical / high:
//   typical is what the site uses for estimates.
//   For transfers, typical (1.5) is a cautious planning figure, not a promise.

export const CHECKED = '2026-12-30';

export const CATEGORIES = [
  { id: 'dining', label: 'Dining out', hint: 'Restaurants, takeout, delivery', example: 300 },
  { id: 'groceries', label: 'Groceries', hint: 'Supermarkets, not Walmart or Target', example: 450 },
  { id: 'gas', label: 'Gas and EV charging', hint: '', example: 120 },
  { id: 'transit', label: 'Transit and rideshare', hint: 'Trains, buses, parking, tolls', example: 40 },
  { id: 'streaming', label: 'Streaming', hint: 'Netflix, Spotify and similar', example: 45 },
  { id: 'online', label: 'Online shopping', hint: '', example: 150 },
  { id: 'drugstores', label: 'Drugstores', hint: '', example: 30 },
  { id: 'flights', label: 'Flights', hint: 'Booked with the airline', example: 60 },
  { id: 'hotels', label: 'Hotels', hint: 'Booked with the hotel', example: 40 },
  { id: 'other', label: 'Everything else', hint: 'Bills, clothes, Target, Walmart', example: 500 },
];

export const KINDS = {
  cash: 'Cash',
  gift: 'Gift cards',
  shop: 'Shopping',
  travel: 'Travel',
  transfer: 'Travel partners',
};

const checkoutWatch =
  'It is convenient, but you usually get less than cash. If cash is worth more, take the cash and pay normally.';
const transferSteps = [
  'Find a flight or hotel you want, and check that it can be booked with points.',
  'Join that airline or hotel program (free), using the same name as on your card.',
  'Compare the points price with the cash price using the deal checker on this page.',
  'Only then move your points and book. Transfers cannot be undone.',
];

export const PROGRAMS = {
  chase: {
    name: 'Chase Ultimate Rewards',
    unit: 'points',
    source: 'Chase card pages (Dec 2026) and The Points Guy (Jun 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Cash or a statement credit',
        low: 1, typical: 1, high: 1,
        summary: 'Money in your bank account, or a lower card bill.',
        steps: ['Sign in to Chase and open your rewards.', 'Choose cash back.', 'Send it to your bank account or apply it to your card.'],
        goodFor: 'Anyone who wants something simple. There is no minimum.',
        watch: 'A statement credit does not replace your monthly payment. You still have to pay at least the minimum.',
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 0.8, typical: 1, high: 1, estimate: true,
        summary: 'Stores, restaurants and more, bought with points.',
        steps: ['Open your Chase rewards and choose gift cards.', 'Pick a brand and look for ones on sale.', 'Redeem, and the card arrives by email or mail.'],
        goodFor: 'Gifts, or a store you already shop at, when it is on sale.',
        watch: 'If it is not on sale, cash is just as good and works everywhere.',
      },
      {
        id: 'shop', kind: 'shop', name: 'Pay with points at Amazon or PayPal',
        low: 0.8, typical: 0.8, high: 0.8,
        summary: 'Use points at checkout instead of money.',
        steps: ['Link your card at Amazon or PayPal.', 'Choose points as a way to pay at checkout.'],
        goodFor: 'Convenience only.',
        watch: checkoutWatch,
      },
      {
        id: 'portal', kind: 'travel', name: 'Book through Chase Travel',
        low: 1, typical: 1, high: 1,
        summary: 'Flights, hotels and rental cars, paid with points.',
        steps: ['Open Chase Travel from your account.', 'Search as you would on any travel site.', 'Look for Points Boost offers, which give you more per point.', 'Pay with points, or with points plus money.'],
        goodFor: 'Simple travel booking with no airline programs to learn.',
        watch: 'Check the same trip on the airline or hotel site first. Portal prices can be higher.',
        adjust: (has) => has('csr')
          ? { high: 2, note: 'Your Sapphire Reserve can get up to 2¢ on select Points Boost bookings.' }
          : has('csp')
            ? { high: 1.5, note: 'Your Sapphire Preferred can get up to 1.5¢ on select Points Boost bookings.' }
            : {},
      },
      {
        id: 'transfer', kind: 'transfer', name: 'Move points to an airline or hotel',
        low: 1, typical: 1.5, high: 2.05,
        needs: ['csp', 'csr'],
        unlock: 'You need a Sapphire Preferred or Sapphire Reserve. Points from Freedom cards can then be combined with it.',
        summary: 'Often the most value, but it takes some homework.',
        steps: transferSteps,
        goodFor: 'Flights and hotel nights that cost a lot in cash.',
        watch: 'Never transfer "just in case". Points are stuck in that program afterward.',
        partners: (has) => [
          ['Aer Lingus'], ['Air Canada Aeroplan'], ['Air France-KLM Flying Blue'], ['British Airways'], ['Iberia'],
          ['JetBlue'], ['Singapore Airlines'], ['Southwest'], ['United'], ['Virgin Atlantic'],
          ['IHG'], ['Marriott Bonvoy'], has('csr') ? ['World of Hyatt'] : ['World of Hyatt', 750], ['Wyndham'],
        ],
      },
    ],
  },

  amex: {
    name: 'Amex Membership Rewards',
    unit: 'points',
    source: 'American Express (Apr 2026) and The Points Guy (Apr and Aug 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Cover a charge on your bill',
        low: 0.6, typical: 0.6, high: 0.6,
        summary: 'Wipe out a purchase you already made.',
        steps: ['Sign in to Amex and open Membership Rewards.', 'Choose to cover card charges.', 'Pick the purchases to cover.'],
        goodFor: 'Emergencies. It is the weakest way to use these points.',
        watch: 'You give up a lot here. The same points are worth about 1¢ each on a flight through Amex Travel.',
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 0.5, typical: 0.7, high: 1,
        summary: 'Value depends on the brand you pick.',
        steps: ['Open Membership Rewards and choose gift cards.', 'Compare brands. Some give 1¢ per point and others only half that.', 'Redeem for a brand you already use.'],
        goodFor: 'A better choice than a bill credit, if your store is one of the 1¢ brands.',
        watch: 'Do the math first: gift card value ÷ points. You want $10 for about 1,000 points.',
      },
      {
        id: 'shop', kind: 'shop', name: 'Pay with points at checkout',
        low: 0.7, typical: 0.7, high: 1,
        summary: 'Amazon, Best Buy, Grubhub and other stores.',
        steps: ['Link your card at the store.', 'Choose points at checkout.'],
        goodFor: 'Occasional targeted discounts for using just one point.',
        watch: 'At most stores you get about 0.7¢ per point.',
      },
      {
        id: 'portal', kind: 'travel', name: 'Book a flight through Amex Travel',
        low: 1, typical: 1, high: 1,
        summary: 'A flat 1¢ per point on flights.',
        steps: ['Open Amex Travel.', 'Search for a flight.', 'Pay with points at checkout.'],
        goodFor: 'The simplest good use of Amex points.',
        watch: 'Stick to flights. Most hotels, cars and cruises only get about 0.7¢ per point.',
      },
      {
        id: 'transfer', kind: 'transfer', name: 'Move points to an airline or hotel',
        low: 1, typical: 1.5, high: 2,
        summary: 'Often the most value, but it takes some homework.',
        steps: transferSteps,
        goodFor: 'International flights, especially business class.',
        watch: 'Moving points to Delta or JetBlue adds a small fee: about 60¢ per 1,000 points, up to $99.',
        partners: () => [
          ['Aer Lingus'], ['Aeromexico', 1600], ['Air Canada Aeroplan'], ['Air France-KLM Flying Blue'], ['ANA'],
          ['Avianca LifeMiles'], ['British Airways'], ['Cathay Pacific'], ['Delta'], ['Emirates', 800], ['Iberia'],
          ['JetBlue', 800], ['Qantas'], ['Qatar Airways'], ['Singapore Airlines'], ['Virgin Atlantic'],
          ['Choice Hotels'], ['Hilton', 2000], ['Leading Hotels of the World', 250], ['Marriott Bonvoy'],
        ],
      },
    ],
  },

  c1miles: {
    name: 'Capital One miles',
    unit: 'miles',
    source: 'Capital One card pages (Dec 2026) and The Points Guy (Nov 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Cash or a check',
        low: 0.5, typical: 0.5, high: 0.5,
        summary: 'You can do it, but you lose half the value.',
        steps: ['Sign in to Capital One and open your rewards.', 'Choose cash, then statement credit or check.'],
        goodFor: 'Almost nobody. Cover a travel purchase instead and get twice as much.',
        watch: 'Look for any travel purchase in the last 90 days first.',
      },
      {
        id: 'erase', kind: 'travel', name: 'Cover a travel purchase you already made',
        low: 1, typical: 1, high: 1,
        summary: 'Book anywhere, then use miles to erase the charge.',
        steps: ['Book travel anywhere with your card.', 'Within 90 days, open your rewards and choose to cover travel purchases.', 'Pick the charge. You get the money back on your statement.'],
        goodFor: 'The easiest good option, and there are no special sites to use.',
        watch: 'You have 90 days from the purchase.',
      },
      {
        id: 'portal', kind: 'travel', name: 'Book through Capital One Travel',
        low: 1, typical: 1, high: 1,
        summary: 'Flights, hotels and cars, paid with miles.',
        steps: ['Open Capital One Travel.', 'Search and book.', 'Pay with miles at checkout.'],
        goodFor: 'One-stop booking.',
        watch: 'Booking on your card and erasing it later gives the same value, with more choice.',
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 0.8, typical: 0.8, high: 1,
        summary: 'Better than cash, worse than travel.',
        steps: ['Open your rewards and choose gift cards.', 'Compare brands, since value varies.'],
        goodFor: 'People who will not travel at all.',
        watch: 'Check the points price for each brand before you redeem.',
      },
      {
        id: 'shop', kind: 'shop', name: 'Amazon or PayPal checkout',
        low: 0.8, typical: 0.8, high: 0.8,
        summary: 'Use miles instead of money at checkout.',
        steps: ['Link your card at Amazon or PayPal.', 'Choose miles at checkout.'],
        goodFor: 'Non-travelers. It beats taking miles as cash.',
        watch: 'You give up about a fifth of what the miles are worth on travel.',
      },
      {
        id: 'transfer', kind: 'transfer', name: 'Move miles to an airline or hotel',
        low: 1, typical: 1.5, high: 1.85,
        summary: 'Often the most value, but it takes some homework.',
        steps: transferSteps,
        goodFor: 'Flights that cost a lot in cash.',
        watch: 'Not every partner is one-for-one. Check the list below.',
        partners: () => [
          ['Aeromexico'], ['Air Canada Aeroplan'], ['Air France-KLM Flying Blue'], ['Avianca LifeMiles'], ['British Airways'],
          ['Cathay Pacific'], ['Copa', 750], ['Emirates', 750], ['Etihad'], ['EVA Air', 750], ['Finnair'], ['Japan Airlines', 750],
          ['JetBlue', 600], ['Qantas'], ['Qatar Airways'], ['Singapore Airlines'], ['TAP Air Portugal'], ['Turkish Airlines'],
          ['Virgin Red'], ['ALL Accor', 500], ['Choice Hotels'], ['I Prefer Hotels', 2000], ['Wyndham'],
        ],
      },
    ],
  },

  citi: {
    name: 'Citi ThankYou Points',
    unit: 'points',
    source: 'Citi card pages (Dec 2026), Frequent Miler (Feb 2026) and The Points Guy (Oct 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Cash or a statement credit',
        low: 0.75, typical: 0.75, high: 0.75,
        summary: 'Money back on your statement or in your bank account.',
        steps: ['Sign in to Citi and open ThankYou Rewards.', 'Choose cash, then statement credit or direct deposit.'],
        goodFor: 'Double Cash holders, who get the full 1¢.',
        watch: 'With only a Strata Premier you get about 0.75¢ per point. Adding a Double Cash brings it to 1¢.',
        adjust: (has) => has('citidc') ? { low: 1, typical: 1, high: 1, note: 'Your Double Cash gets you the full 1¢ per point.' } : {},
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 1, typical: 1, high: 1.1,
        summary: 'Usually 1¢ per point, slightly more on sale.',
        steps: ['Open ThankYou Rewards and choose gift cards.', 'Look for sale pricing.'],
        goodFor: 'Strata Premier holders who do not travel. It beats their cash rate.',
        watch: 'Only buy cards for places you already spend money.',
      },
      {
        id: 'shop', kind: 'shop', name: 'Shop with points at Amazon',
        low: 0.8, typical: 0.8, high: 0.8,
        summary: 'Use points at checkout instead of money.',
        steps: ['Link your card at the store.', 'Choose points at checkout.'],
        goodFor: 'Convenience only.',
        watch: checkoutWatch,
      },
      {
        id: 'portal', kind: 'travel', name: 'Book through Citi Travel',
        low: 1, typical: 1, high: 1,
        summary: 'Flights, hotels and cars at 1¢ per point.',
        steps: ['Open Citi Travel.', 'Search and book.', 'Pay with points at checkout.'],
        goodFor: 'Simple travel booking.',
        watch: 'Compare the price with booking directly.',
      },
      {
        id: 'transfer', kind: 'transfer', name: 'Move points to an airline or hotel',
        low: 1, typical: 1.5, high: 1.9,
        summary: 'Often the most value. American Airlines is on this list.',
        steps: transferSteps,
        goodFor: 'Flights that cost a lot in cash.',
        watch: 'The partner list was last checked in a February 2026 guide, so confirm the ratio in your account.',
        adjust: (has) => has('citisp') ? {} : { low: 0.7, typical: 1.05, high: 1.33, note: 'Without a Strata Premier, 1,000 points become only about 700 miles.' },
        partners: () => [
          ['Air France-KLM Flying Blue'], ['American Airlines'], ['Avianca LifeMiles'], ['Cathay Pacific'], ['Emirates', 800], ['Etihad'],
          ['EVA Air'], ['JetBlue'], ['Qantas'], ['Qatar Airways'], ['Singapore Airlines'], ['Thai Airways'], ['Turkish Airlines'],
          ['Virgin Atlantic'], ['ALL Accor', 500], ['Choice Hotels', 1500], ['I Prefer Hotels', 2000], ['Leading Hotels of the World', 200], ['Wyndham'],
        ],
        partnersBasis: 'Ratios shown are for the Strata Premier.',
      },
    ],
  },

  wfpoints: {
    name: 'Wells Fargo Rewards points',
    unit: 'points',
    source: 'Wells Fargo card page (Dec 2026) and The Points Guy (May 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Cash or a statement credit',
        low: 1, typical: 1, high: 1,
        summary: 'Money in your account, or a lower card bill.',
        steps: ['Sign in to Wells Fargo and open Rewards.', 'Choose a deposit, or credit a recent purchase.'],
        goodFor: 'Anyone who wants something simple. You can redeem from $1.',
        watch: 'A credit does not replace your monthly payment.',
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 1, typical: 1, high: 1, estimate: true,
        summary: 'More than 250 brands, from $10.',
        steps: ['Open Rewards and choose gift cards.', 'Compare the points price with the card value.'],
        goodFor: 'Gifts for people.',
        watch: 'Wells Fargo does not publish the rate, so check it before you redeem.',
      },
      {
        id: 'portal', kind: 'travel', name: 'Book travel with points',
        low: 1, typical: 1, high: 1,
        summary: 'Flights, hotels and cars through Wells Fargo.',
        steps: ['Open the travel section in Rewards.', 'Search, book and pay with points.'],
        goodFor: 'Simple travel booking.',
        watch: 'Compare the price with booking directly.',
      },
      {
        id: 'transfer', kind: 'transfer', name: 'Move points to an airline or hotel',
        low: 1, typical: 1.5, high: 1.5, estimate: true,
        summary: 'A short list, but useful for flights to Europe.',
        steps: transferSteps,
        goodFor: 'Flights that cost a lot in cash.',
        watch: 'Transfers cannot be undone. There is no minimum amount.',
        partners: () => [
          ['Aer Lingus'], ['Air France-KLM Flying Blue'], ['Avianca LifeMiles'], ['British Airways'], ['Cathay Pacific'], ['Iberia'],
          ['JetBlue'], ['Virgin Atlantic'], ['Choice Hotels', 2000], ['Wyndham', 2000],
        ],
      },
    ],
  },

  c1cash: {
    name: 'Capital One cash back',
    unit: 'cash',
    source: 'Capital One card pages (Dec 2026) and The Points Guy (Jul 2025)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Statement credit or a check',
        low: 1, typical: 1, high: 1,
        summary: 'A dollar is a dollar, in any amount.',
        steps: ['Sign in to Capital One and open your rewards.', 'Choose cash, then statement credit or check.'],
        goodFor: 'Nearly everyone.',
        watch: 'It does not expire while the account is open, but it does not earn interest either. Use it.',
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 1, typical: 1, high: 1, estimate: true,
        summary: 'Swap cash back for a gift card.',
        steps: ['Open your rewards and choose gift cards.'],
        goodFor: 'Gifts for people.',
        watch: 'Cash works everywhere, so only do this if you want the card.',
      },
      {
        id: 'shop', kind: 'shop', name: 'Pay at Amazon with rewards',
        low: 1, typical: 1, high: 1, estimate: true,
        summary: 'Use your cash back at checkout.',
        steps: ['Link your card at Amazon.', 'Choose rewards at checkout.'],
        goodFor: 'Using up small balances.',
        watch: 'Paying with your card and redeeming cash later also earns you rewards on the purchase.',
      },
      {
        id: 'convert', kind: 'transfer', name: 'Turn cash back into miles',
        low: 1, typical: 1.5, high: 1.85,
        needs: ['venture', 'venturex'],
        unlock: 'You need a Venture or Venture X. Each cent of cash back then becomes one mile.',
        summary: 'Each cent becomes one mile, which can go to travel partners.',
        steps: ['Move your cash back to your Venture or Venture X account.', 'Follow the transfer steps under Capital One miles.'],
        goodFor: 'People with a Venture card and a trip in mind.',
        watch: 'It only goes one way. Miles turned back into cash are worth half as much.',
      },
    ],
  },

  amexcash: {
    name: 'Amex Reward Dollars',
    unit: 'cash',
    source: 'American Express (Oct 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Statement credit or savings deposit',
        low: 1, typical: 1, high: 1,
        summary: 'Take it off your bill, or move it to an Amex savings account.',
        steps: ['Sign in to Amex and open Rewards.', 'Choose a statement credit, or a deposit if you have Amex savings.'],
        goodFor: 'Nearly everyone.',
        watch: 'It does not count toward your minimum payment, and you lose the balance if you close the account.',
      },
      {
        id: 'shop', kind: 'shop', name: 'Pay at Amazon with Reward Dollars',
        low: 1, typical: 1, high: 1,
        summary: 'Use your cash back at checkout.',
        steps: ['Link your card at Amazon.', 'Choose Reward Dollars at checkout.'],
        goodFor: 'Using up small balances.',
        watch: 'Same value as a statement credit, so choose whichever is easier.',
      },
    ],
  },

  wfcash: {
    name: 'Wells Fargo cash rewards',
    unit: 'cash',
    source: 'Wells Fargo card page (Dec 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Deposit or statement credit',
        low: 1, typical: 1, high: 1,
        summary: 'Straight to your bank account, or off your bill.',
        steps: ['Sign in to Wells Fargo and open Rewards.', 'Choose a deposit, or credit a recent purchase.'],
        goodFor: 'Nearly everyone. You can redeem from $1.',
        watch: 'A credit does not replace your monthly payment.',
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 1, typical: 1, high: 1, estimate: true,
        summary: 'More than 250 brands, from $10.',
        steps: ['Open Rewards and choose gift cards.'],
        goodFor: 'Gifts for people.',
        watch: 'Cash works everywhere, so only do this if you want the card.',
      },
    ],
  },

  discover: {
    name: 'Discover Cashback Bonus',
    unit: 'cash',
    source: 'Discover card pages (Dec 2026)',
    options: [
      {
        id: 'cash', kind: 'cash', name: 'Statement credit',
        low: 1, typical: 1, high: 1,
        summary: 'Take any amount off your balance.',
        steps: ['Sign in to Discover and open Rewards.', 'Choose how much to apply to your balance.'],
        goodFor: 'Nearly everyone. There is no minimum.',
        watch: 'It does not replace your monthly payment.',
      },
      {
        id: 'gift', kind: 'gift', name: 'Gift cards',
        low: 1, typical: 1, high: 1, estimate: true,
        summary: 'Pick from the brands in your rewards account.',
        steps: ['Open Rewards and choose gift cards.', 'Compare the price with the card value.'],
        goodFor: 'Gifts, especially if a brand adds a few extra dollars.',
        watch: 'Gift cards have a minimum amount.',
      },
      {
        id: 'shop', kind: 'shop', name: 'Pay at Amazon with cash back',
        low: 1, typical: 1, high: 1, estimate: true,
        summary: 'Use your cash back at checkout.',
        steps: ['Link your card at Amazon.', 'Choose Cashback Bonus at checkout.'],
        goodFor: 'Using up small balances.',
        watch: 'Same value as a statement credit.',
      },
    ],
  },
};

const tsa = {
  id: 'tsa', name: 'TSA PreCheck or Global Entry fee', value: 30, cadence: '$120 every 4 years',
  how: 'Pay the application fee with this card and the credit follows.',
};

// rates: points (or percent) per dollar. cap = dollars per year at that rate.
// offer.value: points, or cents for cash back cards.
export const CARDS = [
  {
    id: 'cfu', issuer: 'Chase', name: 'Freedom Unlimited', program: 'chase', fee: 0, fx: 'Check your terms', tint: '#2f6fb7',
    rates: { dining: { rate: 3 }, drugstores: { rate: 3 }, other: { rate: 1.5 } },
    extra: '5x on travel booked through Chase Travel.',
    perks: [
      { id: 'doordash', name: 'DoorDash non-restaurant orders', value: 40, cadence: '$10 every quarter', how: 'Order groceries or other non-restaurant items on DoorDash.', ends: '2029-12-31' },
    ],
    protections: ['Purchase protection for 120 days, up to $500 per item', 'Trip cancellation up to $1,500 per person', 'One extra year on eligible warranties'],
    offer: { value: 20000, spend: 500, months: 3, seen: 'Chase, Dec 2026' },
    url: 'https://creditcards.chase.com/cash-back-credit-cards/freedom/unlimited',
  },
  {
    id: 'cff', issuer: 'Chase', name: 'Freedom Flex', program: 'chase', fee: 0, fx: 'None', tint: '#4d8fc4',
    rates: { dining: { rate: 3 }, drugstores: { rate: 3 }, other: { rate: 1 } },
    extra: '5x on categories that change every quarter, up to $1,500 of spending. You must activate them each quarter. Not included in the estimates here.',
    quarters: {
      '2026-Q4': 'grocery stores and dining',
      '2027-Q1': 'grocery stores and top streaming services',
      '2027-Q2': 'gas stations, EV charging, public transit and live entertainment',
    },
    perks: [
      { id: 'doordash', name: 'DoorDash non-restaurant orders', value: 40, cadence: '$10 every quarter', how: 'Order groceries or other non-restaurant items on DoorDash.', ends: '2029-12-31' },
    ],
    protections: ['Purchase protection for 120 days, up to $500 per item', 'Trip cancellation up to $1,500 per person', 'One extra year on eligible warranties'],
    offer: { value: 20000, spend: 500, months: 3, seen: 'Chase, Dec 2026' },
    url: 'https://creditcards.chase.com/cash-back-credit-cards/freedom/flex',
  },
  {
    id: 'csp', issuer: 'Chase', name: 'Sapphire Preferred', program: 'chase', fee: 95, fx: 'None', tint: '#1c3f7c',
    rates: {
      dining: { rate: 3 }, gas: { rate: 3 }, streaming: { rate: 3 },
      transit: { rate: 2, note: 'Counts as travel' }, flights: { rate: 2 }, hotels: { rate: 2 }, other: { rate: 1 },
    },
    extra: '5x on Chase Travel, and 3x on online grocery orders.',
    perks: [
      { id: 'hotel', name: 'Chase Travel hotel credit', value: 100, cadence: '$100 a year', how: 'Book a hotel through Chase Travel. The credit is automatic.' },
      { id: 'dashpass', name: 'DashPass membership', value: 120, cadence: '12 months free', how: 'Activate it with your card in DoorDash.', enroll: true, ends: '2029-12-31' },
      { id: 'doordash', name: 'DoorDash non-restaurant orders', value: 120, cadence: '$10 a month', how: 'Order groceries or other non-restaurant items on DoorDash.', ends: '2029-12-31' },
      { id: 'appletv', name: 'Apple TV, one free year', value: 180, cadence: 'One time', how: 'Activate it before the deadline.', enroll: true, ends: '2026-12-31' },
      tsa,
    ],
    protections: ['Primary rental car cover, up to $60,000', 'Trip cancellation up to $10,000 per person', 'Trip delay up to $500 after 12 hours', 'Purchase protection for 120 days, up to $500 per item'],
    offer: { value: 75000, spend: 5000, months: 3, seen: 'Chase, Dec 2026' },
    url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred',
  },
  {
    id: 'csr', issuer: 'Chase', name: 'Sapphire Reserve', program: 'chase', fee: 795, fx: 'None', tint: '#14253f', premium: true,
    rates: { dining: { rate: 3 }, flights: { rate: 4 }, hotels: { rate: 4 }, other: { rate: 1 } },
    extra: '8x on Chase Travel.',
    perks: [
      { id: 'travel', name: 'Travel credit', value: 300, cadence: '$300 a year', how: 'Any travel purchase counts. The credit is automatic.' },
      { id: 'edit', name: 'The Edit hotel credit', value: 500, cadence: '$250 per booking, twice a year', how: 'Prepay a stay of 2 or more nights at a hotel in The Edit through Chase Travel.' },
      { id: 'opentable', name: 'OpenTable Exclusive Tables', value: 300, cadence: '$150 every 6 months', how: 'Dine at a restaurant on the Exclusive Tables list.' },
      { id: 'stubhub', name: 'StubHub tickets', value: 300, cadence: '$150 every 6 months', how: 'Buy tickets on StubHub or viagogo.', enroll: true, ends: '2027-12-31' },
      { id: 'apple', name: 'Apple TV and Apple Music', value: 324, cadence: 'Included subscriptions', how: 'Activate through Chase.', enroll: true, ends: '2027-06-22' },
      { id: 'doordash', name: 'DoorDash promos', value: 420, cadence: 'Up to $35 a month', how: 'One $15 and two $10 discounts each month.', ends: '2029-12-31' },
      { id: 'dashpass', name: 'DashPass membership', value: 120, cadence: '12 months free', how: 'Activate it with your card in DoorDash.', enroll: true, ends: '2029-12-31' },
      { id: 'lyft', name: 'Lyft credit', value: 120, cadence: '$10 a month', how: 'Add the card in the Lyft app.', ends: '2027-09-30' },
      { id: 'peloton', name: 'Peloton membership credit', value: 120, cadence: '$10 a month', how: 'Pay for a Peloton membership with this card.', enroll: true, ends: '2027-12-31' },
      tsa,
    ],
    protections: ['Sapphire Lounges and 1,300+ Priority Pass lounges, with 2 guests', 'Primary rental car cover, up to $75,000', 'Trip delay up to $500 after 6 hours', 'Purchase protection for 120 days, up to $10,000 per item', 'Return protection for 90 days, up to $500 per item'],
    offer: { value: 100000, spend: 6000, months: 3, seen: 'Chase, Dec 2026' },
    url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve',
  },
  {
    id: 'gold', issuer: 'American Express', name: 'Gold Card', program: 'amex', fee: 325, fx: 'None', tint: '#b98a2f',
    rates: { dining: { rate: 4, cap: 50000 }, groceries: { rate: 4, cap: 25000 }, flights: { rate: 3 }, other: { rate: 1 } },
    extra: '5x on prepaid hotels through Amex Travel.',
    perks: [
      { id: 'dining', name: 'Dining credit', value: 120, cadence: '$10 a month', how: 'Grubhub, Five Guys, The Cheesecake Factory, Buffalo Wild Wings or Wonder.', enroll: true },
      { id: 'uber', name: 'Uber Cash', value: 120, cadence: '$10 a month', how: 'Add the card to your Uber account. Works on rides and Uber Eats in the US.' },
      { id: 'resy', name: 'Resy restaurants', value: 100, cadence: '$50 every 6 months', how: 'Pay with the card at a US restaurant that uses Resy.', enroll: true },
      { id: 'dunkin', name: "Dunkin'", value: 84, cadence: '$7 a month', how: "Pay with the card at a US Dunkin'.", enroll: true },
      { id: 'hotel', name: 'Hotel Collection credit', value: 100, cadence: '$100 on a qualifying stay', how: 'Book 2 or more nights at a Hotel Collection property through Amex Travel.' },
    ],
    protections: ['Trip delay up to $300 per trip', 'Baggage insurance', 'Secondary rental car cover'],
    offer: { value: 100000, upTo: true, spend: 8000, months: 6, seen: 'The Points Guy, Oct 2026' },
    url: 'https://www.americanexpress.com/us/credit-cards/card/gold-card/',
  },
  {
    id: 'platinum', issuer: 'American Express', name: 'Platinum Card', program: 'amex', fee: 895, fx: 'None', tint: '#8c97a3', premium: true,
    rates: { flights: { rate: 5, cap: 500000 }, other: { rate: 1 } },
    extra: '5x on prepaid hotels through Amex Travel.',
    perks: [
      { id: 'hotel', name: 'Hotel credit', value: 600, cadence: '$300 every 6 months', how: 'Prepay a Fine Hotels + Resorts or Hotel Collection stay through Amex Travel.' },
      { id: 'resy', name: 'Resy restaurants', value: 400, cadence: '$100 every quarter', how: 'Pay with the card at a US restaurant that uses Resy.', enroll: true },
      { id: 'digital', name: 'Digital entertainment', value: 300, cadence: '$25 a month', how: 'Pay for a participating streaming or news service.', enroll: true },
      { id: 'lululemon', name: 'lululemon', value: 300, cadence: '$75 every quarter', how: 'Shop in US stores or online, but not outlets.', enroll: true },
      { id: 'equinox', name: 'Equinox', value: 300, cadence: 'Up to $300 a year', how: 'Pay for an Equinox membership.', enroll: true },
      { id: 'clear', name: 'CLEAR+ membership', value: 219, cadence: 'Up to $219 a year', how: 'Pay for CLEAR+ with the card.' },
      { id: 'uber', name: 'Uber Cash', value: 200, cadence: '$15 a month, plus $20 in December', how: 'Add the card to your Uber account.' },
      { id: 'airline', name: 'Airline fees', value: 200, cadence: 'Up to $200 a year', how: 'Choose one airline first. Covers extras like bags, not tickets.', enroll: true },
      { id: 'walmart', name: 'Walmart+ membership', value: 155, cadence: 'Paid back monthly', how: 'Pay for a monthly Walmart+ plan with the card.' },
      { id: 'uberone', name: 'Uber One membership', value: 120, cadence: 'Up to $120 a year', how: 'Pay for an auto-renewing Uber One plan.' },
      tsa,
    ],
    protections: ['Centurion Lounges, Priority Pass, and 10 Delta Sky Club visits', 'Gold status at Hilton and Marriott after you enroll', 'Trip delay, cancellation and interruption insurance', 'Rental car cover'],
    offer: { value: 175000, upTo: true, spend: 12000, months: 6, seen: 'The Points Guy, Oct 2026' },
    url: 'https://www.americanexpress.com/us/credit-cards/card/platinum/',
  },
  {
    id: 'bcp', issuer: 'American Express', name: 'Blue Cash Preferred', program: 'amexcash', fee: 95, firstYearFee: 0, fx: '2.7%', tint: '#5aa6c9',
    rates: { groceries: { rate: 6, cap: 6000 }, streaming: { rate: 6 }, gas: { rate: 3 }, transit: { rate: 3 }, other: { rate: 1 } },
    perks: [{ id: 'disney', name: 'Disney+, Hulu or ESPN', value: 120, cadence: '$10 a month', how: 'Pay for an auto-renewing plan with the card.', enroll: true }],
    protections: ['Purchase protection for 90 days', 'Return protection, up to $300 per item', 'Secondary rental car cover'],
    offer: { value: 25000, spend: 3000, months: 6, seen: 'American Express, Oct 2026' },
    url: 'https://www.americanexpress.com/us/credit-cards/card/blue-cash-preferred/',
  },
  {
    id: 'bce', issuer: 'American Express', name: 'Blue Cash Everyday', program: 'amexcash', fee: 0, fx: '2.7%', tint: '#7fbcd6',
    rates: { groceries: { rate: 3, cap: 6000 }, online: { rate: 3, cap: 6000 }, gas: { rate: 3, cap: 6000 }, other: { rate: 1 } },
    perks: [
      { id: 'disney', name: 'Disney+, Hulu or ESPN', value: 84, cadence: '$7 a month', how: 'Pay for an auto-renewing plan with the card.', enroll: true },
      { id: 'homechef', name: 'Home Chef meal kits', value: 180, cadence: '$15 a month', how: 'Pay for a Home Chef subscription.', enroll: true },
    ],
    protections: ['Purchase protection for 90 days', 'Secondary rental car cover'],
    offer: { value: 20000, spend: 2000, months: 6, seen: 'American Express, Oct 2026' },
    url: 'https://www.americanexpress.com/us/credit-cards/card/blue-cash-everyday/',
  },
  {
    id: 'savor', issuer: 'Capital One', name: 'Savor', program: 'c1cash', fee: 0, fx: 'None', tint: '#a4482d',
    rates: { dining: { rate: 3 }, groceries: { rate: 3 }, streaming: { rate: 3 }, other: { rate: 1 } },
    extra: '3% on entertainment, and 5% on hotels and cars through Capital One Travel.',
    perks: [], protections: ['Extended warranty', 'Travel accident insurance'],
    offer: { value: 20000, spend: 500, months: 3, seen: 'Capital One, Dec 2026' },
    url: 'https://www.capitalone.com/credit-cards/savor/',
  },
  {
    id: 'quicksilver', issuer: 'Capital One', name: 'Quicksilver', program: 'c1cash', fee: 0, fx: 'None', tint: '#98a1ab',
    rates: { other: { rate: 1.5 } },
    extra: '5% on hotels and cars through Capital One Travel.',
    perks: [], protections: ['Extended warranty', 'Travel accident insurance'],
    offer: { value: 20000, spend: 500, months: 3, seen: 'Capital One, Dec 2026' },
    url: 'https://www.capitalone.com/credit-cards/quicksilver/',
  },
  {
    id: 'venture', issuer: 'Capital One', name: 'Venture', program: 'c1miles', fee: 95, fx: 'None', tint: '#24517a',
    rates: { other: { rate: 2 } },
    extra: '5x on hotels and cars through Capital One Travel.',
    perks: [tsa], protections: ['Rental car cover', 'Extended warranty', 'Travel accident insurance'],
    offer: { value: 75000, spend: 4000, months: 3, seen: 'Capital One, Dec 2026' },
    url: 'https://www.capitalone.com/credit-cards/venture/',
  },
  {
    id: 'venturex', issuer: 'Capital One', name: 'Venture X', program: 'c1miles', fee: 395, fx: 'None', tint: '#1d2b3a', premium: true,
    rates: { other: { rate: 2 } },
    extra: '10x on hotels and cars, and 5x on flights, through Capital One Travel.',
    perks: [
      { id: 'travel', name: 'Capital One Travel credit', value: 300, cadence: '$300 a year', how: 'Book a flight, hotel or car through Capital One Travel.' },
      { id: 'miles', name: '10,000 anniversary miles', value: 100, cadence: 'Every year, from your first anniversary', how: 'Added automatically. Worth $100 toward travel.' },
      tsa,
    ],
    protections: ['Capital One Lounges and 1,300+ Priority Pass lounges', 'Cell phone cover up to $800 when you pay the bill with the card', 'Rental car cover', 'Trip cancellation and interruption insurance'],
    offer: { value: 75000, spend: 4000, months: 3, seen: 'Capital One, Dec 2026' },
    url: 'https://www.capitalone.com/credit-cards/venture-x/',
  },
  {
    id: 'citidc', issuer: 'Citi', name: 'Double Cash', program: 'citi', fee: 0, fx: '3%', tint: '#3b7fa8',
    rates: { other: { rate: 2, note: 'Half when you buy, half when you pay' } },
    extra: '5% total on hotels and cars through Citi Travel.',
    perks: [], protections: ['Extended warranty'],
    offer: { value: 20000, spend: 1500, months: 6, seen: 'Frequent Miler, Jan 2026', old: true },
    url: 'https://www.citi.com/credit-cards/citi-double-cash-credit-card',
  },
  {
    id: 'citisp', issuer: 'Citi', name: 'Strata Premier', program: 'citi', fee: 95, fx: 'None', tint: '#26456b',
    rates: { dining: { rate: 3 }, groceries: { rate: 3 }, gas: { rate: 3 }, flights: { rate: 3 }, hotels: { rate: 3 }, other: { rate: 1 } },
    extra: '10x on hotels and cars through Citi Travel.',
    perks: [{ id: 'hotel', name: 'Hotel benefit', value: 100, cadence: '$100 once a year', how: 'Book one stay of $500 or more, before taxes, through Citi Travel.' }],
    protections: ['Trip delay up to $500 per trip', 'Trip cancellation up to $5,000 per trip', 'Purchase protection for 90 days', 'Two extra years on eligible warranties'],
    offer: { value: 60000, spend: 4000, months: 3, seen: 'Frequent Miler, Feb 2026', old: true },
    url: 'https://www.citi.com/credit-cards/citi-strata-premier-credit-card',
  },
  {
    id: 'activecash', issuer: 'Wells Fargo', name: 'Active Cash', program: 'wfcash', fee: 0, fx: '3%', tint: '#b3282d',
    rates: { other: { rate: 2 } },
    perks: [], protections: ['Cell phone cover up to $600, with a $25 deductible', 'Secondary rental car cover'],
    offer: { value: 10000, spend: 500, months: 3, seen: 'Wells Fargo, Dec 2026' },
    url: 'https://creditcards.wellsfargo.com/active-cash-credit-card/',
  },
  {
    id: 'autograph', issuer: 'Wells Fargo', name: 'Autograph', program: 'wfpoints', fee: 0, fx: 'None', tint: '#6d3f73',
    rates: { dining: { rate: 3 }, gas: { rate: 3 }, transit: { rate: 3 }, streaming: { rate: 3 }, flights: { rate: 3 }, hotels: { rate: 3 }, other: { rate: 1 } },
    extra: '3x on phone plans.',
    perks: [], protections: ['Cell phone cover up to $600, with a $25 deductible', 'Rental car cover'],
    offer: { value: 20000, spend: 1000, months: 3, seen: 'Wells Fargo, Dec 2026' },
    url: 'https://creditcards.wellsfargo.com/autograph-visa-credit-card/',
  },
  {
    id: 'discoverit', issuer: 'Discover', name: 'it Cash Back', program: 'discover', fee: 0, fx: 'Check your terms', tint: '#d9772b',
    rates: { other: { rate: 1 } },
    extra: '5% on categories that change every quarter, up to $1,500 of spending. You must activate them. Not included in the estimates here. Discover also matches all the cash back you earn in your first year.',
    perks: [], protections: ['$0 fraud liability', 'Card lock in the app'],
    offer: { value: 20000, spend: 500, months: 3, seen: 'Discover, Dec 2026' },
    url: 'https://www.discover.com/credit-cards/cash-back/it-card.html',
  },
];

export const GOALS = {
  cash: { label: 'Cash or a lower bill', kinds: ['cash'], amount: 300 },
  gifts: { label: 'Gifts and gift cards', kinds: ['gift', 'cash'], amount: 250 },
  shop: { label: 'Something I want to buy', kinds: ['cash', 'shop', 'gift'], amount: 600 },
  trip: { label: 'A trip', kinds: ['transfer', 'travel', 'cash'], amount: 1500 },
};

// Cards that make each other's points worth more.
export const PAIRS = [
  { have: ['cfu', 'cff'], without: ['csp', 'csr'], add: 'csp' },
  { have: ['savor', 'quicksilver'], without: ['venture', 'venturex'], add: 'venture' },
  { have: ['citisp'], without: ['citidc'], add: 'citidc' },
  { have: ['citidc'], without: ['citisp'], add: 'citisp' },
];

// Ways to get more back for the same spending. value names a figure the site
// can work out for this person (see playValues in engine.js).
export const PLAYS = [
  {
    id: 'rightcard', level: 'Easy', value: 'cards', link: ['#/spend', 'See your cheat sheet'],
    name: 'Use the right card for each purchase',
    why: 'The same groceries can earn 1% on one card and 4% on another.',
    steps: ['Open your cheat sheet.', 'Put a small label on each card, like "food" or "gas".', 'Change the saved card in your apps to match.'],
    watch: 'Two or three cards are plenty. If it gets confusing, go back to one good card.',
  },
  {
    id: 'redeem', level: 'Easy', value: 'redeem', link: ['#/points', 'Compare your options'],
    name: 'Stop taking the worst deal for your points',
    why: 'You already earned them. Where you spend them can double what you get.',
    steps: ['Look at your options, best to worst.', 'Pick the best one that fits your life.', 'Check any deal before you redeem.'],
    watch: 'A great travel deal is worth nothing if you were never going to take the trip.',
  },
  {
    id: 'perks', level: 'Easy', value: 'perks', link: ['#/perks', 'Tick the ones you use'],
    name: "Use the credits you're already paying for",
    why: 'Annual fees are partly prepaid perks. Unused ones are money lost.',
    steps: ['Tick the perks you would use anyway.', 'Turn on the ones that need it.', 'Set a phone reminder for the monthly and quarterly ones.'],
    watch: 'Do not buy things just to use a credit.',
  },
  {
    id: 'portal', level: 'Easy',
    name: 'Click through a shopping portal first',
    why: 'Portals like Rakuten pay you for starting there. Your card rewards come on top.',
    steps: ['Before buying online, open a portal and search for the store.', 'Click through to the store from the portal.', 'Pay with your best card as usual.'],
    watch: 'Using a coupon code the portal does not list can cancel your cash back. With an Amex points card, Rakuten can pay 1 point in place of each cent, but its terms ask you to pay with an eligible Amex.',
  },
  {
    id: 'offers', level: 'Easy',
    name: 'Turn on the offers in your card app',
    why: 'Amex, Chase and others give money back at certain stores, but only if you add the offer first.',
    steps: ['Open your card app and find the offers section.', 'Add the ones for places you already shop.', 'Pay with that same card before the offer ends.'],
    watch: 'Each offer has its own minimum and end date.',
  },
  {
    id: 'bonus', level: 'Some effort', link: ['#/plan', 'See if a new card fits'],
    name: 'Time a new card with a big purchase you already planned',
    why: 'A welcome bonus can return 10% or more on that spending. Nothing else comes close.',
    steps: ['List big costs coming up, like insurance, a laptop or moving.', 'Open one card shortly before.', 'Reach the required amount with those costs, and pay it off in full.'],
    watch: 'Chase usually says no if you opened 5 or more cards in 24 months. Amex usually gives one bonus per card, per lifetime, so wait for a good one.',
  },
  {
    id: 'pair', level: 'Some effort', value: 'pair',
    name: 'Pair cards that make each other stronger',
    why: 'Some no-fee cards earn points that are worth more once you hold a second card from the same bank.',
    steps: ['Chase: a Freedom card plus a Sapphire.', 'Citi: Double Cash plus Strata Premier.', 'Capital One: Savor or Quicksilver plus a Venture.'],
    watch: 'The second card often has a fee. Count that before you add it.',
  },
  {
    id: 'transferbonus', level: 'Some effort',
    name: 'Wait for a transfer bonus',
    why: 'Banks sometimes add extra when you move points to a certain airline or hotel. In December 2026, Chase added 40% for Virgin Atlantic.',
    steps: ['Find the flight or hotel you want first.', "Check your bank's transfer page for a bonus.", 'Move only the points you need, then book right away.'],
    watch: 'A bonus is not a reason to move points without a plan. Transfers cannot be undone.',
  },
  {
    id: 'retention', level: 'Some effort',
    name: 'Ask for an offer before you pay the annual fee',
    why: 'Banks sometimes give points or a credit to keep you.',
    steps: ['Wait until the fee appears on your statement.', 'Call or chat, and say you are deciding whether the fee is worth it.', 'Ask if there are any offers on your account.'],
    watch: 'You often have about 30 days after the fee appears to cancel and get it back. Confirm that with your bank.',
  },
  {
    id: 'downgrade', level: 'Some effort',
    name: 'Downgrade a card instead of closing it',
    why: 'You stop paying the fee and keep the account and its credit limit, which helps your score.',
    steps: ['Ask the bank which no-fee cards you can switch to.', 'Use or move your points first.', 'Confirm the fee refund before you agree.'],
    watch: 'A no-fee card may not let you move points to airlines. You also usually miss the new card\'s welcome bonus.',
  },
  {
    id: 'team', level: 'Some effort',
    name: 'Team up with someone at home',
    why: 'Many cards pay you for referring a friend or partner, and they can earn their own welcome bonus.',
    steps: ['One person opens the card first.', 'They send a referral link to the other.', 'Take turns, so each required amount is met with normal spending.'],
    watch: 'Each person applies for themselves and pays their own bill. Never open a card in someone else\'s name.',
  },
  {
    id: 'billfee', level: 'Be careful',
    name: 'Pay a bill that charges a card fee',
    why: 'It usually loses money. It can win when it gets you to a large welcome bonus.',
    steps: ['Find the fee. For federal taxes, the two IRS card processors charge 1.75% and 1.85%.', 'Put the numbers into the fee calculator.', 'Do it only if you come out ahead and have the cash ready.'],
    watch: 'If you cannot pay the card off that month, interest will cost more than you gain.',
  },
  {
    id: 'giftcards', level: 'Be careful',
    name: 'Buy store gift cards where you earn the most',
    why: 'A supermarket card can earn 3% to 6% on a gift card for a store where you would earn 1%.',
    steps: ['Pick a store you are about to shop at anyway.', 'Buy one gift card at a supermarket, with your grocery card.', 'Use it soon.'],
    watch: 'Banks can take back points on gift cards. Keep it small, and never do it while working toward a welcome bonus.',
  },
];

export const LINES = [
  ['Carrying a balance', 'At 25% interest, one month costs about 2%. That is more than most cards pay back.'],
  ['Buying gift cards or money orders to cash them out', 'This is called manufactured spending. Banks have closed accounts and wiped out points over it.'],
  ['Returning things after you earn a bonus', 'The bank can take the bonus back.'],
  ['Making up numbers on an application', 'Lying about your income is fraud.'],
  ['Selling your points', 'It breaks program rules and can get your account closed.'],
  ['Opening cards before a mortgage or car loan', 'New applications can lower your score just when you need it.'],
];

// US Bureau of Labor Statistics, Consumer Expenditures 2025 (released Oct 29, 2026).
// Average household income before taxes, and average total spending, by income fifth.
export const HOUSEHOLDS = {
  byIncome: [[18125, 37935], [46080, 51405], [78584, 68983], [126349, 92250], [286188, 159512]],
  averageTotal: 81905,
  // Yearly averages for things people usually put on a card. Leaves out housing,
  // utilities, insurance, health care and car purchases.
  // Our own splits: transport is half transit and half flights, and $480 of
  // entertainment is streaming. Online shopping is counted in "other".
  yearly: { groceries: 6491, dining: 4142, gas: 2503, transit: 600, flights: 599, drugstores: 672, streaming: 480, other: 11134 },
};
