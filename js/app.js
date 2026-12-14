// SkillSwap UI. Rendering and event wiring only: every rule is in rules.js.

import * as rules from './rules.js';
import { loadState, saveState, resetState } from './store.js';
import { CATEGORIES } from './seed.js';

let data = loadState();

const ui = {
  tab: 'marketplace',
  openOfferId: null,
  busy: false,
};

const el = (id) => document.getElementById(id);

const dom = {
  landing: el('landing'),
  app: el('app'),
  enterApp: el('enter-app'),
  memberSelect: el('member-select'),
  resetDemo: el('reset-demo'),
  flash: el('flash'),
  toast: el('toast'),
  toastClose: el('toast-close'),
  tabs: Array.from(document.querySelectorAll('.tab')),
  panels: {
    marketplace: el('panel-marketplace'),
    wallet: el('panel-wallet'),
    sessions: el('panel-sessions'),
    mentor: el('panel-mentor'),
  },
  search: el('search'),
  filterCategory: el('filter-category'),
  filterLevel: el('filter-level'),
  sort: el('sort'),
  resultCount: el('result-count'),
  offerList: el('offer-list'),
  walletBalance: el('wallet-balance'),
  walletLedger: el('wallet-ledger'),
  learnerSessions: el('learner-sessions'),
  teacherSessions: el('teacher-sessions'),
  offerForm: el('offer-form'),
  offerError: el('offer-error'),
  mentorBookings: el('mentor-bookings'),
  mentorOffers: el('mentor-offers'),
  oTitle: el('o-title'),
  oCategory: el('o-category'),
  oLevel: el('o-level'),
  oDuration: el('o-duration'),
  oCost: el('o-cost'),
  oSlot1: el('o-slot-1'),
  oSlot2: el('o-slot-2'),
  oSlot3: el('o-slot-3'),
};

/* ---------- small helpers ---------- */

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));

const memberName = (memberId) => rules.memberName(data, memberId);

const futureSlots = (offer) =>
  offer.slots
    .filter((slot) => Date.parse(slot.start) > Date.now())
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

const byStart = (a, b) => Date.parse(a.start) - Date.parse(b.start);

const typeLabel = { booking: 'Booking', refund: 'Refund', earning: 'Earning' };

let toastTimer = null;

function hideToast() {
  dom.toast.hidden = true;
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
}

function flash(message, kind = 'info') {
  dom.flash.textContent = message;
  dom.toast.className = `toast is-${kind}`;
  dom.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  // Booking IDs must stay readable: never shorter than 8 seconds.
  const stayMs = kind === 'error' ? 12000 : 8500;
  toastTimer = setTimeout(hideToast, stayMs);
}

function save() {
  saveState(data);
}

/* ---------- member select ---------- */

function renderMemberSelect() {
  if (dom.memberSelect.options.length === 0) {
    dom.memberSelect.innerHTML = data.members
      .map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`)
      .join('');
  }
  dom.memberSelect.value = data.currentMemberId;
}

function currentMember() {
  return rules.memberById(data, data.currentMemberId) || data.members[0];
}

/* ---------- tabs ---------- */

const TAB_IDS = ['marketplace', 'wallet', 'sessions', 'mentor'];

function tabFromHash() {
  const hash = window.location.hash.replace('#', '');
  return TAB_IDS.includes(hash) ? hash : null;
}

function setTab(tab, syncHash = true) {
  ui.tab = tab;
  dom.tabs.forEach((button) => {
    button.setAttribute('aria-selected', String(button.dataset.tab === tab));
  });
  Object.entries(dom.panels).forEach(([key, panel]) => {
    panel.hidden = key !== tab;
  });
  if (syncHash) history.replaceState(null, '', `#${tab}`);
}

/* ---------- marketplace ---------- */

function fillCategorySelects() {
  const used = Array.from(new Set(data.offers.map((offer) => offer.category))).sort();
  const categories = Array.from(new Set([...CATEGORIES, ...used])).sort();
  const options = categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (dom.filterCategory.options.length === 0) {
    dom.filterCategory.innerHTML = `<option value="">All categories</option>${options}`;
  }
  if (dom.oCategory.options.length === 0) {
    dom.oCategory.innerHTML = `<option value="">Choose a category</option>${options}`;
  }
}

function filteredOffers() {
  const query = dom.search.value.trim().toLowerCase();
  const category = dom.filterCategory.value;
  const level = dom.filterLevel.value;
  const now = Date.now();

  const list = data.offers.filter((offer) => {
    if (category && offer.category !== category) return false;
    if (level && offer.level !== level) return false;
    if (query) {
      const haystack = `${offer.title} ${memberName(offer.mentorId)}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const rating = (offer) => rules.averageRating(offer) ?? 0;
  switch (dom.sort.value) {
    case 'cost-desc':
      list.sort((a, b) => b.cost - a.cost || rating(b) - rating(a));
      break;
    case 'rating-desc':
      list.sort((a, b) => rating(b) - rating(a) || a.cost - b.cost);
      break;
    case 'rating-asc':
      list.sort((a, b) => rating(a) - rating(b) || a.cost - b.cost);
      break;
    default:
      list.sort((a, b) => a.cost - b.cost || rating(b) - rating(a));
  }
  return { list, now };
}

function ratingText(offer) {
  const average = rules.averageRating(offer);
  if (average == null) return 'No ratings yet';
  return `${average.toFixed(1)} / 5 (${offer.ratings.length} rating${offer.ratings.length === 1 ? '' : 's'})`;
}

function slotListHtml(offer, isMine) {
  const slots = futureSlots(offer);
  if (slots.length === 0) {
    return '<p class="note">No future slots. This offer has no slot in the next 7 days.</p>';
  }
  if (isMine) {
    return '<p class="note">This is your offer. You cannot book it.</p>';
  }
  return `<ul class="slots">${slots
    .map((slot) => {
      const taken = Boolean(slot.bookingId);
      const right = taken
        ? '<span class="slot-taken">Taken</span>'
        : `<button class="btn btn-sm btn-soft" type="button" data-book="${offer.id}" data-slot="${slot.id}">Book</button>`;
      return `<li class="slot"><span class="slot-time">${rules.formatWhen(slot.start)}</span>${right}</li>`;
    })
    .join('')}</ul>`;
}

function offerCardHtml(offer, now) {
  const open = rules.openSlotCount(offer, now);
  const isMine = offer.mentorId === data.currentMemberId;
  const isOpen = ui.openOfferId === offer.id;
  const fullyBooked = open === 0;

  return `<article class="card offer">
    <div class="offer-head">
      <h3 class="offer-title">${escapeHtml(offer.title)}</h3>
      <span class="badge badge-level">${escapeHtml(offer.level)}</span>
    </div>
    <p class="offer-meta">Mentor: <strong>${escapeHtml(memberName(offer.mentorId))}</strong> · ${escapeHtml(offer.category)}</p>
    <dl class="facts">
      <div class="fact"><dt>Duration</dt><dd>${offer.duration} min</dd></div>
      <div class="fact"><dt>Cost</dt><dd>${offer.cost} credit${offer.cost === 1 ? '' : 's'}</dd></div>
      <div class="fact"><dt>Rating</dt><dd class="rating">${ratingText(offer)}</dd></div>
      <div class="fact"><dt>Open slots</dt><dd>${fullyBooked ? '<span class="badge badge-full">Fully Booked</span>' : `${open}`}</dd></div>
    </dl>
    ${
      fullyBooked
        ? '<p class="note">No open future slots. Booking is closed for this offer.</p>'
        : `<button class="btn btn-sm btn-ghost" type="button" data-toggle="${offer.id}" aria-expanded="${isOpen}">
             ${isOpen ? 'Hide slots' : `Show ${open} slot${open === 1 ? '' : 's'}`}
           </button>`
    }
    ${isOpen && !fullyBooked ? slotListHtml(offer, isMine) : ''}
  </article>`;
}

function renderMarketplace() {
  const { list, now } = filteredOffers();
  dom.resultCount.textContent = `${list.length} of ${data.offers.length} offers shown.`;
  dom.offerList.innerHTML = list.length
    ? list.map((offer) => offerCardHtml(offer, now)).join('')
    : `<p class="empty">No offers match your search and filters. Try another word, category or level.</p>`;
}

function handleBook(button) {
  if (ui.busy || button.disabled) return;
  ui.busy = true;
  button.disabled = true;
  button.textContent = 'Booking…';

  const result = rules.bookSession(data, data.currentMemberId, button.dataset.book, button.dataset.slot);
  ui.busy = false;

  if (result.ok) save();
  flash(result.message, result.ok ? 'success' : 'error');
  render();
}

/* ---------- wallet ---------- */

function renderWallet() {
  const member = currentMember();
  const balance = rules.getBalance(data, member.id);
  const rows = data.ledger
    .filter((row) => row.memberId === member.id)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  dom.walletBalance.innerHTML = `<span class="balance-number">${balance}</span>
    <span class="balance-note">credits for ${escapeHtml(member.name)}. Balance = 10 + the sum of ${rows.length} ledger entr${rows.length === 1 ? 'y' : 'ies'}.</span>`;

  if (rows.length === 0) {
    dom.walletLedger.innerHTML = '<p class="empty">No wallet activity yet. Book a session to make the first entry.</p>';
    return;
  }

  dom.walletLedger.innerHTML = `<div class="table-wrap"><table>
    <caption class="muted small" style="text-align:left;padding:.5rem .8rem">Wallet ledger for ${escapeHtml(member.name)}</caption>
    <thead><tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Details</th><th scope="col" class="num">Amount</th><th scope="col">Booking ID</th></tr></thead>
    <tbody>${rows
      .map((row) => {
        const sign = row.amount > 0 ? '+' : '';
        const cls = row.amount >= 0 ? 'amount-pos' : 'amount-neg';
        return `<tr>
          <td>${rules.formatWhen(row.date)}</td>
          <td>${typeLabel[row.type] || escapeHtml(row.type)}</td>
          <td>${escapeHtml(row.description || '')}</td>
          <td class="num ${cls}">${sign}${row.amount}</td>
          <td class="mono">${row.bookingId ? escapeHtml(row.bookingId) : '—'}</td>
        </tr>`;
      })
      .join('')}</tbody>
  </table></div>`;
}

/* ---------- my sessions ---------- */

function sessionCardHtml(booking, role) {
  const now = Date.now();
  const startMs = Date.parse(booking.start);
  const other = role === 'learner' ? memberName(booking.mentorId) : memberName(booking.learnerId);
  const otherLabel = role === 'learner' ? 'Mentor' : 'Learner';
  const badgeClass = booking.status.toLowerCase();
  const half = Math.floor(booking.cost / 2);

  let actions = '';
  if (role === 'learner' && booking.status === 'Booked') {
    if (startMs > now) {
      const full = startMs - now >= rules.FULL_REFUND_HOURS * 60 * 60 * 1000;
      const label = full
        ? `Cancel (full refund of ${booking.cost})`
        : `Cancel (${half} refund, ${booking.cost - half} forfeited)`;
      actions = `<div class="session-actions">
        <button class="btn btn-sm btn-danger" type="button" data-cancel="${booking.id}">${label}</button>
      </div>`;
    } else {
      actions = '<p class="note">This session has started, so cancelling is closed.</p>';
    }
  }
  if (role === 'learner' && booking.status === 'Completed') {
    if (booking.ratingScore == null) {
      actions = `<div class="session-actions">
        <div class="field">
          <label for="rate-${booking.id}">Your rating (1 to 5)</label>
          <select id="rate-${booking.id}">
            <option value="">Choose</option>
            <option value="1">1 — Poor</option>
            <option value="2">2 — Fair</option>
            <option value="3">3 — Good</option>
            <option value="4">4 — Very good</option>
            <option value="5">5 — Excellent</option>
          </select>
        </div>
        <button class="btn btn-sm btn-primary" type="button" data-rate="${booking.id}">Send rating</button>
      </div>`;
    } else {
      actions = `<p class="note">You rated this session ${booking.ratingScore} of 5.</p>`;
    }
  }
  if (booking.status === 'Cancelled') {
    const refund = booking.refund ?? 0;
    const forfeited = booking.forfeited ?? 0;
    actions = `<p class="note note-warn">Refunded ${refund} credit${refund === 1 ? '' : 's'}${
      forfeited > 0 ? `, forfeited ${forfeited} credit${forfeited === 1 ? '' : 's'}` : ''
    }. The slot is open again.</p>`;
  }
  if (role === 'mentor' && booking.status === 'Booked') {
    actions = '<p class="note">Mark this session completed in the Mentor Desk after it starts.</p>';
  }

  return `<article class="card session">
    <div class="session-head">
      <div>
        <p class="mono muted">${escapeHtml(booking.id)}</p>
        <p class="session-title"><strong>${escapeHtml(booking.title)}</strong></p>
        <p class="muted small">${otherLabel}: ${escapeHtml(other)} · ${rules.formatWhen(booking.start)} · ${booking.cost} credit${booking.cost === 1 ? '' : 's'}</p>
      </div>
      <span class="badge badge-${badgeClass}">${booking.status}</span>
    </div>
    ${actions}
  </article>`;
}

function renderSessions() {
  const memberId = data.currentMemberId;
  const learning = data.bookings.filter((b) => b.learnerId === memberId).sort(byStart);
  const teaching = data.bookings.filter((b) => b.mentorId === memberId).sort(byStart);

  dom.learnerSessions.innerHTML = learning.length
    ? learning.map((b) => sessionCardHtml(b, 'learner')).join('')
    : '<p class="empty">You have no sessions yet. Book a slot in the Marketplace to start learning.</p>';

  dom.teacherSessions.innerHTML = teaching.length
    ? teaching.map((b) => sessionCardHtml(b, 'mentor')).join('')
    : '<p class="empty">No one has booked your offers yet. Publish a slot in the Mentor Desk.</p>';
}

function handleCancel(button) {
  if (ui.busy || button.disabled) return;
  const booking = data.bookings.find((b) => b.id === button.dataset.cancel);
  if (!booking) return;
  const confirmed = window.confirm(`Cancel "${booking.title}"? This cannot be undone.`);
  if (!confirmed) return;

  ui.busy = true;
  button.disabled = true;
  const result = rules.cancelSession(data, data.currentMemberId, booking.id);
  ui.busy = false;
  if (result.ok) save();
  flash(result.message, result.ok ? 'success' : 'error');
  render();
}

function handleRate(button) {
  if (ui.busy || button.disabled) return;
  const bookingId = button.dataset.rate;
  const select = el(`rate-${bookingId}`);
  const score = select ? select.value : '';
  if (!score) {
    flash('Choose a rating from 1 to 5 first.', 'error');
    return;
  }
  ui.busy = true;
  button.disabled = true;
  const result = rules.rateSession(data, data.currentMemberId, bookingId, Number(score));
  ui.busy = false;
  if (result.ok) save();
  flash(result.message, result.ok ? 'success' : 'error');
  render();
}

/* ---------- mentor desk ---------- */

function renderMentorBookings() {
  const rows = data.bookings
    .filter((b) => b.mentorId === data.currentMemberId)
    .sort(byStart);

  if (rows.length === 0) {
    dom.mentorBookings.innerHTML = '<p class="empty">No bookings on your offers yet.</p>';
    return;
  }

  const now = Date.now();
  dom.mentorBookings.innerHTML = rows
    .map((booking) => {
      const started = now >= Date.parse(booking.start);
      const canComplete = booking.status === 'Booked' && started;
      let action = '';
      if (booking.status === 'Booked') {
        action = canComplete
          ? `<button class="btn btn-sm btn-primary" type="button" data-complete="${booking.id}">Mark completed (+${booking.cost})</button>`
          : '<span class="note">You can mark this completed after it starts.</span>';
      } else if (booking.status === 'Completed') {
        action = `<span class="note">Credits earned: +${booking.cost}.</span>`;
      } else {
        action = '<span class="note">Cancelled. It cannot be completed.</span>';
      }
      return `<article class="card session">
        <div class="session-head">
          <div>
            <p class="mono muted">${escapeHtml(booking.id)}</p>
            <p class="session-title"><strong>${escapeHtml(booking.title)}</strong></p>
            <p class="muted small">Learner: ${escapeHtml(memberName(booking.learnerId))} · ${rules.formatWhen(booking.start)} · ${booking.cost} credit${booking.cost === 1 ? '' : 's'}</p>
          </div>
          <span class="badge badge-${booking.status.toLowerCase()}">${booking.status}</span>
        </div>
        <div class="session-actions">${action}</div>
      </article>`;
    })
    .join('');
}

function renderMentorOffers() {
  const offers = data.offers.filter((offer) => offer.mentorId === data.currentMemberId);
  if (offers.length === 0) {
    dom.mentorOffers.innerHTML = '<p class="empty">You have no offers yet. Create one with the form above.</p>';
    return;
  }
  dom.mentorOffers.innerHTML = offers
    .map((offer) => {
      const open = rules.openSlotCount(offer);
      const avg = rules.averageRating(offer);
      return `<article class="card session">
        <div class="session-head">
          <div>
            <p class="session-title"><strong>${escapeHtml(offer.title)}</strong></p>
            <p class="muted small">${escapeHtml(offer.category)} · ${escapeHtml(offer.level)} · ${offer.duration} min · ${offer.cost} credit${offer.cost === 1 ? '' : 's'} · rated ${avg == null ? 'not yet' : `${avg} / 5`}</p>
          </div>
          <span class="badge ${open === 0 ? 'badge-full' : 'badge-open'}">${open === 0 ? 'Fully Booked' : `${open} open slot${open === 1 ? '' : 's'}`}</span>
        </div>
      </article>`;
    })
    .join('');
}

function handleComplete(button) {
  if (ui.busy || button.disabled) return;
  ui.busy = true;
  button.disabled = true;
  const result = rules.completeSession(data, data.currentMemberId, button.dataset.complete);
  ui.busy = false;
  if (result.ok) save();
  flash(result.message, result.ok ? 'success' : 'error');
  render();
}

/* ---------- render all ---------- */

function render() {
  renderMemberSelect();
  fillCategorySelects();
  renderMarketplace();
  renderWallet();
  renderSessions();
  renderMentorBookings();
  renderMentorOffers();
}

/* ---------- events ---------- */

function openApp(tab = tabFromHash() || 'marketplace') {
  dom.landing.hidden = true;
  dom.app.hidden = false;
  render();
  setTab(tab);
  const active = dom.tabs.find((button) => button.dataset.tab === tab);
  if (active) active.focus();
  window.scrollTo(0, 0);
}

dom.enterApp.addEventListener('click', () => openApp());

// Landing page links open the app on their own tab.
document.querySelectorAll('[data-open-tab]').forEach((button) => {
  button.addEventListener('click', () => openApp(button.dataset.openTab));
});

dom.toastClose.addEventListener('click', hideToast);

dom.tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    setTab(tab.dataset.tab);
    const panel = dom.panels[tab.dataset.tab];
    if (panel) panel.focus();
  });
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = dom.tabs.indexOf(tab);
    const next = event.key === 'ArrowRight'
      ? (index + 1) % dom.tabs.length
      : (index - 1 + dom.tabs.length) % dom.tabs.length;
    dom.tabs[next].focus();
    dom.tabs[next].click();
  });
});

dom.memberSelect.addEventListener('change', () => {
  data.currentMemberId = dom.memberSelect.value;
  ui.openOfferId = null;
  save();
  render();
  flash(`You are now ${currentMember().name}.`, 'info');
});

dom.resetDemo.addEventListener('click', () => {
  if (!window.confirm('Reset the demo? All bookings, ratings and new offers will be removed.')) return;
  data = resetState();
  ui.openOfferId = null;
  dom.offerForm.reset();
  dom.offerError.textContent = '';
  dom.search.value = '';
  dom.filterCategory.value = '';
  dom.filterLevel.value = '';
  dom.sort.value = 'cost-asc';
  render();
  flash('Demo reset. Seed data, balances and slots are back to the start.', 'success');
});

['input', 'change'].forEach((eventName) => {
  dom.search.addEventListener(eventName, renderMarketplace);
  dom.filterCategory.addEventListener(eventName, renderMarketplace);
  dom.filterLevel.addEventListener(eventName, renderMarketplace);
  dom.sort.addEventListener(eventName, renderMarketplace);
});

dom.offerList.addEventListener('click', (event) => {
  const bookButton = event.target.closest('[data-book]');
  if (bookButton) {
    handleBook(bookButton);
    return;
  }
  const toggle = event.target.closest('[data-toggle]');
  if (toggle) {
    ui.openOfferId = ui.openOfferId === toggle.dataset.toggle ? null : toggle.dataset.toggle;
    renderMarketplace();
  }
});

dom.learnerSessions.addEventListener('click', (event) => {
  const cancelButton = event.target.closest('[data-cancel]');
  if (cancelButton) {
    handleCancel(cancelButton);
    return;
  }
  const rateButton = event.target.closest('[data-rate]');
  if (rateButton) handleRate(rateButton);
});

dom.mentorBookings.addEventListener('click', (event) => {
  const completeButton = event.target.closest('[data-complete]');
  if (completeButton) handleComplete(completeButton);
});

dom.offerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const toIso = (value) => (value ? new Date(value).toISOString() : '');
  const result = rules.createOffer(data, data.currentMemberId, {
    title: dom.oTitle.value,
    category: dom.oCategory.value,
    level: dom.oLevel.value,
    duration: dom.oDuration.value,
    cost: dom.oCost.value,
    slots: [toIso(dom.oSlot1.value), toIso(dom.oSlot2.value), toIso(dom.oSlot3.value)],
  });

  if (!result.ok) {
    dom.offerError.textContent = result.message;
    flash(result.message, 'error');
    return;
  }

  save();
  dom.offerError.textContent = '';
  dom.offerForm.reset();
  render();
  flash(result.message, 'success');
});

/* ---------- start ---------- */

render();
const initialTab = tabFromHash();
if (initialTab) {
  // The URL hash remembers the screen after a refresh.
  dom.landing.hidden = true;
  dom.app.hidden = false;
  setTab(initialTab);
} else {
  setTab('marketplace', false);
}
