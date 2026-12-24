# Real rate

For an offer such as "1,000 today or 12 payments of 100": what paying in instalments costs per year.

Live: https://bypasshubpremium.github.io/real-rate/

Type the cash price, the number of payments and the amount of each one, plus a down payment or a fee paid today if there is one, and say whether the first payment is today or in one month. The page shows the total, the extra over cash, the monthly rate and two yearly rates. For 12 payments of 100 against 1,000, the first in one month, that is 2.92% a month, 41.30% effective and 35.07% nominal.

With "I could earn this % a year", it also shows what the plan costs in today's money and which of the two costs less. The same sum shows that when savings or inflation run above the plan's own rate, paying in instalments costs less.

## How it works

- The amount borrowed is the cash price minus the down payment, the fee and any payment made today. The monthly rate is the one at which the later payments are worth exactly that today.
- Effective yearly is (1 + m)^12 − 1 and nominal yearly is 12 × m, where m is the monthly rate. With nothing borrowed there is no rate.
- `1,234.56`, `1.234,56`, `1234,56` and `1 234,56` are all read. `1.234` could be two numbers, so the page says next to the field how it read it. Results are written the way your browser's language writes numbers.
- Nothing is stored or sent. "Copy link to this" puts the numbers after `#` in the link, which the browser does not send to the server. Anyone you give the link to sees them.

## Running it

    python -m http.server

Then open http://localhost:8000/. It has to be served: opening `index.html` as a file does not work.

## Tests

    npm test

No build and no dependencies.

## Limits

Equal monthly payments only, at most 120: no weekly plans, balloon payments or changing amounts. Late fees, insurance and taxes are not included unless you put them into the payment or the fee. What a lender must quote as the APR is defined by law and differs by country, so their figure may not match either rate here. This is not financial advice. Indian (1,00,000) and Swiss (100’000) digit grouping is not read. Tried in Chrome on Windows only, not in Firefox, Safari, on a real phone or with a screen reader.
