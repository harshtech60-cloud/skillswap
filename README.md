# SkillSwap

A peer skill-exchange app that pays members in time credits. Teach one hour, learn one hour.

**Harsh — Enrollment No: 2601070030**

Frontend only. No sign-in, no auth, no database. All data lives in `localStorage` (key `skillswap_v1`) and stays after a refresh.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 5173 --bind 127.0.0.1
# then open http://127.0.0.1:5173/index.html
```

No build step and no packages. ES modules load straight from the browser.

## Files

| File | Job |
| --- | --- |
| `index.html` | Landing page (roll number, Enter app) and the app shell with 4 tabs |
| `css/styles.css` | The only stylesheet: light theme, high contrast, responsive |
| `js/rules.js` | **All business rules**: book, cancel, complete, rate, balance, create offer |
| `js/seed.js` | Demo members, offers, slots, bookings and ledger, times relative to now |
| `js/store.js` | localStorage load, save and reset |
| `js/app.js` | Screens and events. It never changes credits by itself |

## Modules

- **Marketplace** — 18 offers with title, mentor, category, level, duration, cost, average rating and open slot count. Search by title or mentor, filter by category and level, sort by cost or rating, all together. 0 open future slots shows "Fully Booked". You cannot book your own offer.
- **Booking** — checks run in this order: own offer, slot taken or past, 3 Booked sessions, time overlap (learning or teaching), credits. On success it deducts credits, writes a ledger row and shows a unique booking ID (`BK-1009`, `BK-1010`, …). Buttons disable on click to stop double bookings.
- **Wallet** — balance is always `10 + sum(ledger)`, never stored. Ledger shows date, type, details, amount and booking ID.
- **My Sessions** — Booked sessions can be cancelled before they start. 2 hours or more before: full refund. Less than 2 hours: `floor(cost / 2)`, and the rest is labelled forfeited. Cancelling reopens the slot. One 1–5 rating per Completed session, which updates the offer average.
- **Mentor Desk** — create an offer (all fields required, at least one future slot within 7 days), see bookings sorted by start time, and mark a session Completed only after it starts. The mentor earns the credits only then.

## Demo data

Every change is in the ledger, so each balance equals 10 plus its ledger sum.

| Member | Credits | State |
| --- | --- | --- |
| Alex Rivera (default) | 10 | Learn session from Jordan (cost 3, Completed, not rated) and a taught session to Jordan (cost 3) |
| Sam Chen | 4 | Two Booked sessions with Priya, cost 3 each: one started 30 minutes ago, one in 3 hours |
| Maya Patel | 4 | Three Booked sessions, cost 2 each, in 5, 24 and 48 hours |
| Jordan Lee | 7 | The two sessions with Alex, plus one Booked session (cost 3) in 5 hours |
| Priya Nair | 10 | Mentor for Sam's sessions |

One offer is Fully Booked (`SQL for Analysts`). Two offers have slots at the same time (+5 hours), so the overlap rule can be shown live.

Use **Reset Demo** to put the seed data back.

## Tests

Rules were checked with a Node script: 43 checks on the five booking blocks, credit integrity, both refund tiers, slot reopening, completion timing, single rating and offer validation. There is no test runner in this repo.

## Known limits

- There is no backend, so data is per browser.
- The rating is stored on the booking; the offer average is computed from its rating list.
