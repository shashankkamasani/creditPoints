# CreditPoints

A website that shows what your credit card points and perks are worth, and how to use them well. It is written for people who are new to points.

- **My cards**: pick your cards and enter your points
- **Use my points**: every way to redeem, ranked by value, with steps and warnings
- **Perks**: see whether the credits you really use cover the annual fee
- **Which card to use**: a cheat sheet for everyday spending
- **Beat the system**: which cards to get and how much to put on each, from income and credit score. Also what you get back per $100, savings calculators, a playbook, and the lines not to cross
- **Make a plan**: steps toward cash, gifts, a purchase or a trip, including whether a new card makes sense
- **Basics**: plain-English rules and definitions

There are no accounts, and it never asks for card numbers. What people enter stays in their own browser.

## Run it with Docker

Open Docker Desktop, then run this in the project folder:

```bash
docker compose up --build -d
```

Open http://localhost:8080. Run the same command again after you change a file.

To stop it:

```bash
docker compose down
```

The build runs the tests first and stops if any fail.

## Where things are

| File | What it does |
| --- | --- |
| `site/js/data.js` | Cards, points values and perks. Edit this when terms change. |
| `site/js/engine.js` | The calculations |
| `site/js/app.js` | The pages |
| `site/css/styles.css` | The design |
| `tests/engine.test.js` | Tests for the calculations |

## Keeping the data right

Card terms change often. When you update `site/js/data.js`, check the bank's own page and change the `CHECKED` date at the top. Some values are marked `estimate: true` because the bank does not publish them.

The 1.5¢ per point used for travel partners is a cautious planning number, not a promise.

This site gives educational estimates, not financial advice. It is not connected to any bank.
