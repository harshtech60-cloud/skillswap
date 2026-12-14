// SkillSwap UI. Rendering and event wiring only: every rule is in rules.js.

import * as rules from './rules.js';
import { loadState, saveState, resetState } from './store.js';
import { CATEGORIES } from './seed.js';

let shelfModule = null;
let shelfLoadPromise = null;

async function loadShelfModule() {
  if (shelfModule) return shelfModule;
  if (!shelfLoadPromise) {
    shelfLoadPromise = import('./shelf.js')
      .then((mod) => {
        shelfModule = mod;
        return mod;
      })
      .catch((error) => {
        console.warn('SkillSwap: 3D shelf could not load, showing static catalog.', error);
        const loadingEl = document.getElementById('loading');
        const fallbackEl = document.getElementById('static-fallback');
        if (loadingEl) loadingEl.hidden = true;
        if (fallbackEl) fallbackEl.hidden = false;
        return null;
      });
  }
  return shelfLoadPromise;
}

function initShelf() {
  if (dom.landing && dom.landing.hidden) return;
  loadShelfModule().then((mod) => {
    if (mod && (!dom.landing || !dom.landing.hidden)) {
      mod.initShelf();
    }
  });
}

function pauseShelf() {
  if (shelfModule) shelfModule.pauseShelf();
}

function resumeShelf() {
  if (shelfModule) {
    shelfModule.resumeShelf();
  } else {
    initShelf();
  }
}

function getCurrentVolumeCategory() {
  return shelfModule ? shelfModule.getCurrentVolumeCategory() : '';
}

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
  landingSigninBtn: el('landing-signin-btn'),
  appSigninBtn: el('app-signin-btn'),
  appSignoutBtn: el('app-signout-btn'),
  signedInBadge: el('signed-in-badge'),
  signedInName: el('signed-in-name'),
  authModal: el('auth-modal'),
  authClose: el('auth-close'),
  authTabSignin: el('auth-tab-signin'),
  authTabSignup: el('auth-tab-signup'),
  authError: el('auth-error'),
  signinForm: el('signin-form'),
  signupForm: el('signup-form'),
  siIdentifier: el('si-identifier'),
  siPassword: el('si-password'),
  suName: el('su-name'),
  suEmail: el('su-email'),
  suMajor: el('su-major'),
  suPassword: el('su-password'),
  quickSigninList: el('quick-signin-list'),
  backToShelf: el('back-to-shelf'),
  openVolumeMarketplace: el('open-volume-marketplace'),
  memberSelect: el('member-select'),
  resetDemo: el('reset-demo'),
  headerCreditsVal: el('header-credits-val'),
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
  clearFilters: el('clear-filters'),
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
  errOTitle: el('err-o-title'),
  errOCategory: el('err-o-category'),
  errOLevel: el('err-o-level'),
  errODuration: el('err-o-duration'),
  errOCost: el('err-o-cost'),
  errOSlots: el('err-o-slots'),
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
  if (dom.toast) {
    dom.toast.hidden = true;
  }
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
}

function flash(message, kind = 'info') {
  if (!dom.flash || !dom.toast) return;
  dom.flash.textContent = message;
  dom.toast.className = `toast is-${kind}`;
  dom.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  // Stays visible long enough to read booking IDs
  const stayMs = kind === 'error' ? 12000 : 8500;
  toastTimer = setTimeout(hideToast, stayMs);
}

function save() {
  saveState(data);
}

/* ---------- member select & header balance ---------- */

function renderMemberSelect() {
  const signature = data.members.map((m) => m.id).join(',');
  if (dom.memberSelect.dataset.members !== signature) {
    dom.memberSelect.innerHTML = data.members
      .map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`)
      .join('');
    dom.memberSelect.dataset.members = signature;
  }
  dom.memberSelect.value = data.currentMemberId;
}

function renderAuthState() {
  const signedIn = data.signedInMemberId ? rules.memberById(data, data.signedInMemberId) : null;
  if (dom.signedInBadge && dom.appSigninBtn && dom.signedInName) {
    if (signedIn) {
      dom.signedInName.textContent = signedIn.name;
      dom.signedInBadge.hidden = false;
      dom.appSigninBtn.hidden = true;
    } else {
      dom.signedInBadge.hidden = true;
      dom.appSigninBtn.hidden = false;
    }
  }
  if (dom.landingSigninBtn) {
    dom.landingSigninBtn.textContent = signedIn ? `${signedIn.name}` : 'Sign In';
  }
}

function renderHeaderBalance() {
  if (dom.headerCreditsVal) {
    const balance = rules.getBalance(data, data.currentMemberId);
    dom.headerCreditsVal.textContent = String(balance);
  }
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
    if (panel) {
      panel.hidden = key !== tab;
    }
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
  return `★ ${average.toFixed(1)} / 5 (${offer.ratings.length} review${offer.ratings.length === 1 ? '' : 's'})`;
}

function groupSlotsByDay(slots) {
  const groups = {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  slots.forEach((slot) => {
    const slotDate = new Date(slot.start);
    const dayStart = new Date(slotDate);
    dayStart.setHours(0, 0, 0, 0);
    const diffDays = Math.round((dayStart - today) / (24 * 60 * 60 * 1000));

    let dayTitle;
    const formattedDate = slotDate.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    if (diffDays === 0) dayTitle = `Today · ${formattedDate}`;
    else if (diffDays === 1) dayTitle = `Tomorrow · ${formattedDate}`;
    else dayTitle = formattedDate;

    if (!groups[dayTitle]) groups[dayTitle] = [];
    groups[dayTitle].push(slot);
  });

  return groups;
}

function slotListHtml(offer, isMine) {
  const slots = futureSlots(offer);
  if (slots.length === 0) {
    return '<p class="note">No future slots. This offer has no open slot in the next 7 days.</p>';
  }
  if (isMine) {
    return '<p class="note note-mine">This is your offer. You cannot book your own offer.</p>';
  }

  const grouped = groupSlotsByDay(slots);
  return `<div class="slot-groups">${Object.entries(grouped)
    .map(([dayTitle, daySlots]) => `
      <div class="slot-group">
        <h4 class="slot-group-header">${escapeHtml(dayTitle)}</h4>
        <ul class="slots">${daySlots
          .map((slot) => {
            const taken = Boolean(slot.bookingId);
            const timeStr = new Date(slot.start).toLocaleTimeString(undefined, {
              hour: '2-digit',
              minute: '2-digit',
            });
            const right = taken
              ? '<span class="slot-taken">Booked</span>'
              : `<button class="btn btn-sm btn-soft btn-book" type="button" data-book="${offer.id}" data-slot="${slot.id}" aria-label="Book slot at ${timeStr} for ${offer.cost} credits">
                   <span>Book</span>
                   <span class="slot-cost-chip">${offer.cost} cr</span>
                 </button>`;
            return `<li class="slot"><span class="slot-time">${timeStr} <span class="slot-duration-tag">${offer.duration}m</span></span>${right}</li>`;
          })
          .join('')}</ul>
      </div>
    `)
    .join('')}</div>`;
}

function offerCardHtml(offer, now) {
  const open = rules.openSlotCount(offer, now);
  const isMine = offer.mentorId === data.currentMemberId;
  const isOpen = ui.openOfferId === offer.id;
  const fullyBooked = open === 0;

  const cardClasses = [
    'card',
    'offer',
    isMine ? 'is-mine' : '',
    fullyBooked ? 'is-fully-booked' : '',
  ].filter(Boolean).join(' ');

  return `<article class="${cardClasses}">
    <div class="offer-content">
      <div class="offer-head">
        <h3 class="offer-title">${escapeHtml(offer.title)}</h3>
        <div class="offer-badges">
          <span class="badge badge-level">${escapeHtml(offer.level)}</span>
          ${isMine ? '<span class="badge badge-mine">Your offer</span>' : ''}
        </div>
      </div>
      <p class="offer-meta">Mentor: <strong class="offer-mentor-chip">${escapeHtml(memberName(offer.mentorId))}</strong> · ${escapeHtml(offer.category)}</p>
      <dl class="facts">
        <div class="fact"><dt>Duration</dt><dd>${offer.duration} min</dd></div>
        <div class="fact"><dt>Cost</dt><dd>${offer.cost} credit${offer.cost === 1 ? '' : 's'}</dd></div>
        <div class="fact"><dt>Rating</dt><dd class="rating">${ratingText(offer)}</dd></div>
        <div class="fact"><dt>Open slots</dt><dd>${fullyBooked ? '<span class="badge badge-full">Fully Booked</span>' : `${open}`}</dd></div>
      </dl>
    </div>
    <div class="offer-footer">
      ${
        fullyBooked
          ? '<p class="note">No open future slots. Booking is currently closed for this offer.</p>'
          : `<button class="btn btn-sm btn-ghost" type="button" data-toggle="${offer.id}" aria-expanded="${isOpen}">
               ${isOpen ? 'Hide slots' : `View ${open} available slot${open === 1 ? '' : 's'}`}
             </button>`
      }
      ${isOpen && !fullyBooked ? slotListHtml(offer, isMine) : ''}
    </div>
  </article>`;
}

function renderMarketplace() {
  const { list, now } = filteredOffers();
  dom.resultCount.textContent = `${list.length} of ${data.offers.length} offers shown.`;
  dom.offerList.innerHTML = list.length
    ? list.map((offer) => offerCardHtml(offer, now)).join('')
    : `<div class="empty">
         <p class="empty-title">No matching offers found</p>
         <p>No offers match your current search and filter settings. Try searching for another topic or reset the filters.</p>
         <button id="empty-clear-filters" class="btn btn-sm btn-primary" type="button">Reset all filters</button>
       </div>`;
}

function handleBook(button) {
  if (ui.busy || button.disabled) return;
  ui.busy = true;
  button.disabled = true;
  button.textContent = 'Booking…';

  const offerId = button.dataset.book;
  const slotId = button.dataset.slot;
  const result = rules.bookSession(data, data.currentMemberId, offerId, slotId);
  ui.busy = false;

  if (result.ok) save();
  flash(result.message, result.ok ? 'success' : 'error');
  render();

  // Keep focus on the toggled offer's toggle button for keyboard users
  const toggleBtn = document.querySelector(`[data-toggle="${offerId}"]`);
  if (toggleBtn) toggleBtn.focus();
}

/* ---------- wallet ---------- */

function renderWallet() {
  const member = currentMember();
  const balance = rules.getBalance(data, member.id);
  const rows = data.ledger
    .filter((row) => row.memberId === member.id)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const initialCredits = member.startingCredits != null ? member.startingCredits : rules.STARTING_CREDITS;

  dom.walletBalance.innerHTML = `
    <div class="balance-hero">
      <div class="balance-main">
        <span class="balance-label">Current Balance</span>
        <div class="balance-figure">
          <span class="balance-number">${balance}</span>
          <span class="balance-unit">credits</span>
        </div>
      </div>
      <div class="balance-stats">
        <div class="balance-stat">
          <span class="stat-label">Active Member</span>
          <span class="stat-val">${escapeHtml(member.name)}</span>
        </div>
        <div class="balance-stat">
          <span class="stat-label">Starting Base</span>
          <span class="stat-val">${initialCredits} credits</span>
        </div>
        <div class="balance-stat">
          <span class="stat-label">Total Transactions</span>
          <span class="stat-val">${rows.length}</span>
        </div>
      </div>
    </div>`;

  if (rows.length === 0) {
    dom.walletLedger.innerHTML = `
      <div class="empty">
        <p class="empty-title">No wallet transactions yet</p>
        <p>Book a learning session or teach a peer to create your first ledger entry.</p>
        <button class="btn btn-sm btn-primary" type="button" data-nav="marketplace">Browse Marketplace</button>
      </div>`;
    return;
  }

  dom.walletLedger.innerHTML = `<div class="table-wrap"><table class="ledger-table">
    <caption class="sr-only">Wallet transaction ledger for ${escapeHtml(member.name)}</caption>
    <thead><tr>
      <th scope="col">Date</th>
      <th scope="col">Type</th>
      <th scope="col">Details</th>
      <th scope="col" class="num">Amount</th>
      <th scope="col">Booking ID</th>
    </tr></thead>
    <tbody>${rows
      .map((row) => {
        const sign = row.amount > 0 ? '+' : '';
        const cls = row.amount >= 0 ? 'amount-pos' : 'amount-neg';
        let badgeType = 'badge-booked';
        if (row.type === 'earning') badgeType = 'badge-completed';
        else if (row.type === 'refund') badgeType = 'badge-level';

        return `<tr>
          <td data-label="Date">${rules.formatWhen(row.date)}</td>
          <td data-label="Type"><span class="badge ${badgeType}">${typeLabel[row.type] || escapeHtml(row.type)}</span></td>
          <td data-label="Details">${escapeHtml(row.description || '')}</td>
          <td data-label="Amount" class="num"><span class="amount-pill ${cls}">${sign}${row.amount} cr</span></td>
          <td data-label="Booking ID" class="mono">${row.bookingId ? escapeHtml(row.bookingId) : '—'}</td>
        </tr>`;
      })
      .join('')}</tbody>
  </table></div>`;
}

/* ---------- my sessions (Upcoming & Past Split) ---------- */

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
      const refund = full ? booking.cost : half;
      const forfeited = booking.cost - refund;

      actions = `
        <div class="refund-preview">
          <div class="refund-preview-head">
            <span class="refund-badge ${full ? 'is-full' : 'is-partial'}">${full ? 'Full Refund' : 'Late Cancellation'}</span>
          </div>
          <p class="refund-text">Cancelling will refund <strong>${refund} credit${refund === 1 ? '' : 's'}</strong> to your wallet${
            forfeited > 0 ? ` (<strong>${forfeited} credit${forfeited === 1 ? '' : 's'}</strong> will be forfeited)` : ''
          }. The slot will reopen immediately.</p>
        </div>
        <div class="session-actions">
          <button class="btn btn-sm btn-danger" type="button" data-cancel="${booking.id}">Cancel session (${refund} credit refund)</button>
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
            <option value="">Select rating</option>
            <option value="1">1 ★ — Poor</option>
            <option value="2">2 ★★ — Fair</option>
            <option value="3">3 ★★★ — Good</option>
            <option value="4">4 ★★★★ — Very good</option>
            <option value="5">5 ★★★★★ — Excellent</option>
          </select>
        </div>
        <button class="btn btn-sm btn-primary" type="button" data-rate="${booking.id}">Submit rating</button>
      </div>`;
    } else {
      actions = `<p class="note">You rated this session <strong>${booking.ratingScore} of 5 ★</strong>.</p>`;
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
        <p class="mono muted small">${escapeHtml(booking.id)}</p>
        <p class="session-title">${escapeHtml(booking.title)}</p>
        <p class="session-meta">${otherLabel}: <strong>${escapeHtml(other)}</strong> · ${rules.formatWhen(booking.start)} · ${booking.cost} credit${booking.cost === 1 ? '' : 's'}</p>
      </div>
      <span class="badge badge-${badgeClass}">${booking.status}</span>
    </div>
    ${actions}
  </article>`;
}

function renderSessions() {
  const memberId = data.currentMemberId;
  const now = Date.now();
  const learning = data.bookings.filter((b) => b.learnerId === memberId).sort(byStart);
  const teaching = data.bookings.filter((b) => b.mentorId === memberId).sort(byStart);

  // Split into Upcoming and Past
  const upcomingLearning = learning.filter((b) => b.status === 'Booked' && Date.parse(b.start) > now);
  const pastLearning = learning.filter((b) => !(b.status === 'Booked' && Date.parse(b.start) > now));

  const upcomingTeaching = teaching.filter((b) => b.status === 'Booked' && Date.parse(b.start) > now);
  const pastTeaching = teaching.filter((b) => !(b.status === 'Booked' && Date.parse(b.start) > now));

  // Render Learning
  if (learning.length === 0) {
    dom.learnerSessions.innerHTML = `
      <div class="empty">
        <p class="empty-title">No learning sessions found</p>
        <p>You haven't booked any learning sessions yet. Browse the Marketplace to exchange skills!</p>
        <button class="btn btn-sm btn-primary" type="button" data-nav="marketplace">Browse Marketplace</button>
      </div>`;
  } else {
    let html = '';
    if (upcomingLearning.length > 0) {
      html += `<div class="sessions-subgroup">
        <h4 class="sessions-subgroup-title">Upcoming Learning (${upcomingLearning.length})</h4>
        ${upcomingLearning.map((b) => sessionCardHtml(b, 'learner')).join('')}
      </div>`;
    }
    if (pastLearning.length > 0) {
      html += `<div class="sessions-subgroup">
        <h4 class="sessions-subgroup-title">Past & Completed Sessions (${pastLearning.length})</h4>
        ${pastLearning.map((b) => sessionCardHtml(b, 'learner')).join('')}
      </div>`;
    }
    dom.learnerSessions.innerHTML = html;
  }

  // Render Teaching
  if (teaching.length === 0) {
    dom.teacherSessions.innerHTML = `
      <div class="empty">
        <p class="empty-title">No teaching sessions found</p>
        <p>No members have booked your offers yet. Publish new slots in the Mentor Desk to offer your skills.</p>
        <button class="btn btn-sm btn-primary" type="button" data-nav="mentor">Open Mentor Desk</button>
      </div>`;
  } else {
    let html = '';
    if (upcomingTeaching.length > 0) {
      html += `<div class="sessions-subgroup">
        <h4 class="sessions-subgroup-title">Upcoming Teaching (${upcomingTeaching.length})</h4>
        ${upcomingTeaching.map((b) => sessionCardHtml(b, 'mentor')).join('')}
      </div>`;
    }
    if (pastTeaching.length > 0) {
      html += `<div class="sessions-subgroup">
        <h4 class="sessions-subgroup-title">Completed & Past Sessions (${pastTeaching.length})</h4>
        ${pastTeaching.map((b) => sessionCardHtml(b, 'mentor')).join('')}
      </div>`;
    }
    dom.teacherSessions.innerHTML = html;
  }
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
    flash('Please choose a rating from 1 to 5 first.', 'error');
    if (select) select.focus();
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
    dom.mentorBookings.innerHTML = `
      <div class="empty">
        <p class="empty-title">No bookings yet</p>
        <p>No bookings have been made on your offers yet. Keep your time slots up to date so members can find you.</p>
      </div>`;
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
          ? `<button class="btn btn-sm btn-primary" type="button" data-complete="${booking.id}">Mark completed (+${booking.cost} cr)</button>`
          : '<span class="note">You can mark this completed after it starts.</span>';
      } else if (booking.status === 'Completed') {
        action = `<span class="note">Credits earned: <strong>+${booking.cost}</strong>.</span>`;
      } else {
        action = '<span class="note">Cancelled session.</span>';
      }
      return `<article class="card session">
        <div class="session-head">
          <div>
            <p class="mono muted small">${escapeHtml(booking.id)}</p>
            <p class="session-title">${escapeHtml(booking.title)}</p>
            <p class="session-meta">Learner: <strong>${escapeHtml(memberName(booking.learnerId))}</strong> · ${rules.formatWhen(booking.start)} · ${booking.cost} credit${booking.cost === 1 ? '' : 's'}</p>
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
    dom.mentorOffers.innerHTML = `
      <div class="empty">
        <p class="empty-title">You have no published offers</p>
        <p>Create your first offer using the form above to share your expertise and earn credits.</p>
      </div>`;
    return;
  }
  dom.mentorOffers.innerHTML = offers
    .map((offer) => {
      const open = rules.openSlotCount(offer);
      const avg = rules.averageRating(offer);
      return `<article class="card session">
        <div class="session-head">
          <div>
            <p class="session-title">${escapeHtml(offer.title)}</p>
            <p class="session-meta">${escapeHtml(offer.category)} · ${escapeHtml(offer.level)} · ${offer.duration} min · ${offer.cost} credit${offer.cost === 1 ? '' : 's'} · ${avg == null ? 'No ratings yet' : `rated ★ ${avg} / 5`}</p>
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

function clearFormErrors() {
  const errFields = [
    dom.errOTitle,
    dom.errOCategory,
    dom.errOLevel,
    dom.errODuration,
    dom.errOCost,
    dom.errOSlots,
  ];
  errFields.forEach((f) => {
    if (f) f.textContent = '';
  });
  const inputs = [
    dom.oTitle,
    dom.oCategory,
    dom.oLevel,
    dom.oDuration,
    dom.oCost,
    dom.oSlot1,
    dom.oSlot2,
    dom.oSlot3,
  ];
  inputs.forEach((i) => {
    if (i) i.classList.remove('is-invalid');
  });
  if (dom.offerError) dom.offerError.textContent = '';
}

function setFieldError(fieldId, errorEl, message) {
  const input = el(fieldId);
  if (input) {
    input.classList.add('is-invalid');
    input.focus();
  }
  if (errorEl) {
    errorEl.textContent = message;
  }
}

/* ---------- render all ---------- */

function render() {
  renderMemberSelect();
  renderAuthState();
  renderHeaderBalance();
  fillCategorySelects();
  renderMarketplace();
  renderWallet();
  renderSessions();
  renderMentorBookings();
  renderMentorOffers();
}

/* ---------- events ---------- */

function openApp(tab = tabFromHash() || 'marketplace', category = '') {
  dom.landing.hidden = true;
  pauseShelf();
  dom.app.hidden = false;
  render();
  if (category) {
    dom.filterCategory.value = category;
    renderMarketplace();
  }
  setTab(tab);
  const active = dom.tabs.find((button) => button.dataset.tab === tab);
  if (active) active.focus();
  window.scrollTo(0, 0);
}

function openShelf() {
  dom.app.hidden = true;
  dom.landing.hidden = false;
  history.replaceState(null, '', window.location.pathname + window.location.search);
  resumeShelf();
}

if (dom.enterApp) {
  dom.enterApp.addEventListener('click', () => openApp());
}

if (dom.backToShelf) {
  dom.backToShelf.addEventListener('click', openShelf);
}

if (dom.openVolumeMarketplace) {
  dom.openVolumeMarketplace.addEventListener('click', () => {
    openApp('marketplace', getCurrentVolumeCategory());
  });
}

/* ---------- sign in / create account ---------- */

function setAuthTab(mode) {
  const isSignup = mode === 'signup';
  if (dom.authError) dom.authError.textContent = '';
  if (dom.authTabSignin && dom.authTabSignup && dom.signinForm && dom.signupForm) {
    dom.authTabSignin.classList.toggle('is-active', !isSignup);
    dom.authTabSignin.setAttribute('aria-selected', String(!isSignup));
    dom.authTabSignup.classList.toggle('is-active', isSignup);
    dom.authTabSignup.setAttribute('aria-selected', String(isSignup));
    dom.signinForm.hidden = isSignup;
    dom.signupForm.hidden = !isSignup;
  }
}

function renderQuickSignin() {
  if (!dom.quickSigninList) return;
  dom.quickSigninList.innerHTML = data.members
    .map(
      (m) =>
        `<button class="quick-signin-chip" type="button" data-quick-signin="${m.id}">${escapeHtml(m.name)}</button>`
    )
    .join('');
}

function openAuthModal(mode = 'signin') {
  if (!dom.authModal) return;
  renderQuickSignin();
  setAuthTab(mode);
  dom.authModal.hidden = false;
  const target = mode === 'signup' ? dom.suName : dom.siIdentifier;
  if (target) target.focus();
}

function closeAuthModal() {
  if (dom.authModal) dom.authModal.hidden = true;
}

function completeAuth(result) {
  if (!result.ok) {
    if (dom.authError) dom.authError.textContent = result.message;
    return;
  }
  save();
  closeAuthModal();
  if (dom.signinForm) dom.signinForm.reset();
  if (dom.signupForm) dom.signupForm.reset();
  if (!dom.landing.hidden) {
    openApp();
  } else {
    render();
  }
  flash(result.message, 'success');
}

if (dom.landingSigninBtn) {
  dom.landingSigninBtn.addEventListener('click', () => openAuthModal('signin'));
}
if (dom.appSigninBtn) {
  dom.appSigninBtn.addEventListener('click', () => openAuthModal('signin'));
}
if (dom.appSignoutBtn) {
  dom.appSignoutBtn.addEventListener('click', () => {
    data.signedInMemberId = null;
    save();
    render();
    flash('Signed out.', 'info');
  });
}
if (dom.authClose) {
  dom.authClose.addEventListener('click', closeAuthModal);
}
if (dom.authModal) {
  dom.authModal.addEventListener('click', (event) => {
    if (event.target === dom.authModal) closeAuthModal();
  });
}
if (dom.authTabSignin) {
  dom.authTabSignin.addEventListener('click', () => setAuthTab('signin'));
}
if (dom.authTabSignup) {
  dom.authTabSignup.addEventListener('click', () => setAuthTab('signup'));
}
if (dom.quickSigninList) {
  dom.quickSigninList.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-quick-signin]');
    if (!btn) return;
    const result = rules.authenticateMember(data, '', '', btn.dataset.quickSignin);
    completeAuth(result);
  });
}
if (dom.signinForm) {
  dom.signinForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = rules.authenticateMember(data, dom.siIdentifier.value, dom.siPassword.value);
    completeAuth(result);
  });
}
if (dom.signupForm) {
  dom.signupForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = rules.registerMember(data, {
      name: dom.suName.value,
      email: dom.suEmail.value,
      major: dom.suMajor.value,
      password: dom.suPassword.value,
    });
    completeAuth(result);
  });
}

// Landing page links open the app on their own tab.
document.querySelectorAll('[data-open-tab]').forEach((button) => {
  button.addEventListener('click', () => openApp(button.dataset.openTab));
});

if (dom.toastClose) {
  dom.toastClose.addEventListener('click', hideToast);
}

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
  flash(`Active member switched to ${currentMember().name}.`, 'info');
});

dom.resetDemo.addEventListener('click', () => {
  if (!window.confirm('Reset the demo? All bookings, ratings and new offers will be removed.')) return;
  data = resetState();
  ui.openOfferId = null;
  dom.offerForm.reset();
  clearFormErrors();
  dom.search.value = '';
  dom.filterCategory.value = '';
  dom.filterLevel.value = '';
  dom.sort.value = 'cost-asc';
  render();
  flash('Demo reset. Seed data, balances and slots restored to starting state.', 'success');
});

if (dom.clearFilters) {
  dom.clearFilters.addEventListener('click', () => {
    dom.search.value = '';
    dom.filterCategory.value = '';
    dom.filterLevel.value = '';
    dom.sort.value = 'cost-asc';
    renderMarketplace();
    dom.search.focus();
  });
}

// Global click delegation for clear filters inside empty state and data-nav links
document.addEventListener('click', (event) => {
  if (event.target && event.target.id === 'empty-clear-filters') {
    dom.search.value = '';
    dom.filterCategory.value = '';
    dom.filterLevel.value = '';
    dom.sort.value = 'cost-asc';
    renderMarketplace();
    dom.search.focus();
    return;
  }

  const navButton = event.target.closest('[data-nav]');
  if (navButton) {
    const targetTab = navButton.dataset.nav;
    if (TAB_IDS.includes(targetTab)) {
      setTab(targetTab);
      const tabBtn = dom.tabs.find((t) => t.dataset.tab === targetTab);
      if (tabBtn) tabBtn.focus();
    }
  }
});

['input', 'change'].forEach((eventName) => {
  dom.search.addEventListener(eventName, renderMarketplace);
  dom.filterCategory.addEventListener(eventName, renderMarketplace);
  dom.filterLevel.addEventListener(eventName, renderMarketplace);
  dom.sort.addEventListener(eventName, renderMarketplace);
});

// Clear input error states on edit
[dom.oTitle, dom.oCategory, dom.oLevel, dom.oDuration, dom.oCost, dom.oSlot1, dom.oSlot2, dom.oSlot3].forEach((input) => {
  if (input) {
    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      if (dom.offerError) dom.offerError.textContent = '';
    });
    input.addEventListener('change', () => {
      input.classList.remove('is-invalid');
      if (dom.offerError) dom.offerError.textContent = '';
    });
  }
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
  clearFormErrors();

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
    const msg = result.message;
    dom.offerError.textContent = msg;

    // Route error to specific field
    if (msg.includes('title')) {
      setFieldError('o-title', dom.errOTitle, msg);
    } else if (msg.includes('category')) {
      setFieldError('o-category', dom.errOCategory, msg);
    } else if (msg.includes('level')) {
      setFieldError('o-level', dom.errOLevel, msg);
    } else if (msg.includes('duration')) {
      setFieldError('o-duration', dom.errODuration, msg);
    } else if (msg.includes('cost') || msg.includes('credit')) {
      setFieldError('o-cost', dom.errOCost, msg);
    } else if (msg.includes('slot') || msg.includes('date') || msg.includes('time')) {
      setFieldError('o-slot-1', dom.errOSlots, msg);
    }

    flash(msg, 'error');
    return;
  }

  save();
  clearFormErrors();
  dom.offerForm.reset();
  render();
  flash(result.message, 'success');
});

/* ---------- startup ---------- */

render();
const initialTab = tabFromHash();
if (initialTab) {
  dom.landing.hidden = true;
  dom.app.hidden = false;
  setTab(initialTab);
} else {
  setTab('marketplace', false);
  initShelf();
}
