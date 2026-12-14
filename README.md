# SkillSwap

A peer skill-exchange app that pays members in time credits. **Teach one hour, learn one hour.**

**Live Demo:** https://skillswap-harsh.netlify.app  
**Author:** Harsh — Enrollment No: `2601070030`

Frontend-only SPA with an interactive Three.js 3D bookshelf landing experience and a zero-backend client app. No sign-in, no auth, no database — all state lives in `localStorage` (key `skillswap_v1`) and persists across refreshes.

---

## Highlights

- **Interactive 3D Skill Shelf (`Three.js r165`)** — Seven tactile hardcover volumes (`Programming`, `Data & SQL`, `Design`, `Career`, `Communication`, `Languages`, `Music & Craft`) you can browse via wheel, arrow keys, or markers; pull off the shelf, open covers, flip sample pages, orbit in 3D, or jump straight into a filtered Marketplace view.
- **Marketplace** — 18 offers across 10 categories with title/mentor search, category & level filters, cost/rating sorting, day-grouped time slots (`Today`, `Tomorrow`, date), and live open-slot counts (`Fully Booked` when 0 future slots remain). You cannot book your own offer.
- **Booking Rules Engine** — Every booking runs 5 ordered checks: own offer, slot taken or past, max 3 active `Booked` sessions, time overlap (learning or teaching), and credit balance. Successful bookings deduct credits, record a ledger row, and issue a unique booking ID (`BK-1009`, `BK-1010`, …).
- **Wallet & Ledger** — Balance is never stored directly; it is always computed as `10 + sum(ledger)`. Displays starting base, transaction count, and a responsive ledger table (stacked cards on mobile).
- **My Sessions** — Splits sessions into **Upcoming** and **Past & Completed** for both Learning and Teaching. Includes a pre-cancellation refund preview: **2+ hours** before start gives a full refund; **under 2 hours** refunds `floor(cost / 2)` and marks the remainder forfeited while reopening the slot. Completed sessions accept a single `1–5` rating that updates the offer's average.
- **Mentor Desk** — 3-step validated form to publish new offers (all fields required, 1–5 credits, 30 or 60 min, up to 3 future slots within 7 days), view incoming bookings sorted by start time, and mark sessions `Completed` once they start to earn credits.

---

## Run Locally

### Option 1: Static server (no dependencies)
```bash
python3 -m http.server 5173 --bind 127.0.0.1
# open http://127.0.0.1:5173/index.html
```

### Option 2: Node / Express server
```bash
npm install
npm start
# open http://localhost:3000
```

### Build static bundle (`dist/`)
```bash
npm run build
```

---

## Project Structure

| File | Responsibility |
| --- | --- |
| `index.html` | Interactive 3D shelf landing (`#landing`) and 4-tab ARIA app shell (`#app`) with hash routing (`#marketplace`, `#wallet`, `#sessions`, `#mentor`) |
| `css/shelf.css` | Editorial ThreeUI 3D bookshelf styles, typography (`Iowan Old Style` + `Inter`), and responsive detail panel |
| `css/styles.css` | Matching dark editorial theme (`#171a24` / `#f4eee6` / `#c87046`) for the SkillSwap app shell (`375px`–`1280px`) |
| `js/shelf.js` | Three.js r165 3D bookshelf scene, book geometry, procedural cover motifs, page-flipping physics, and shelf/app lifecycle hooks |
| `js/rules.js` | **All business rules**: `bookSession`, `cancelSession`, `completeSession`, `rateSession`, `createOffer`, `getBalance` |
| `js/seed.js` | Demo members, 18 offers, slots, bookings, and ledger entries generated relative to `Date.now()` |
| `js/store.js` | `localStorage` load, save, schema check (`version === 1`), and demo reset |
| `js/app.js` | Screen rendering, event delegation, toast notifications, form validation, and shelf/app transitions |
| `netlify.toml` | Netlify build & SPA rewrite configuration (`publish = "dist"`) |
| `server.js` | Optional Express static server with SPA fallback |

---

## Demo Accounts

Every credit change is recorded in the ledger, so each member's balance equals `10 + sum(ledger)`:

| Member | Credits | Initial State |
| --- | --- | --- |
| **Alex Rivera** *(default)* | 10 | 1 Completed unrated learn session from Jordan (`cost 3`) + 1 taught session to Jordan (`cost 3`) |
| **Sam Chen** | 4 | 2 Booked sessions with Priya (`cost 3` each): one started 30 min ago, one in 3 hours |
| **Maya Patel** | 4 | 3 Booked sessions (`cost 2` each) in 5, 24, and 48 hours (at the 3-booking limit) |
| **Jordan Lee** | 7 | Past sessions with Alex + 1 Booked session (`cost 3`) in 5 hours |
| **Priya Nair** | 10 | Mentor for Sam's and Maya's sessions |

`SQL for Analysts` starts **Fully Booked**, and two offers share a `+5h` slot so you can test the time-overlap rule live. Use **Reset Demo** in the header at any time to restore the initial seed state.

---

## Verification & Known Limits

- **Rules Verification**: Business rules in `js/rules.js` were verified across 43 checks covering the five booking guards, ledger balance integrity, both refund tiers, slot reopening, completion timing, single-rating enforcement, and offer validation.
- **Browser-Only Persistence**: Without a backend database, state is scoped to each browser's `localStorage`.
- **Offer Ratings**: Individual ratings are stored on each booking; offer averages are computed dynamically from `offer.ratings`.
