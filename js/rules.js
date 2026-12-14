// All SkillSwap business rules live in this file.
// The screens call these functions and never change credits by themselves.

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const MIN_COST = 1;
export const MAX_COST = 5;
export const BOOKING_WINDOW_DAYS = 7;
export const FULL_REFUND_HOURS = 2;

const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const fail = (message) => ({ ok: false, message });
const done = (message, extra = {}) => ({ ok: true, message, ...extra });

/* ---------- helpers ---------- */

export function memberById(state, memberId) {
  return state.members.find((m) => m.id === memberId) || null;
}

export function memberName(state, memberId) {
  const member = memberById(state, memberId);
  return member ? member.name : 'Unknown member';
}

// Balance is never stored: it is always 10 + the sum of the ledger.
export function getBalance(state, memberId) {
  const member = memberById(state, memberId);
  const start = member ? member.startingCredits : STARTING_CREDITS;
  const sum = state.ledger
    .filter((row) => row.memberId === memberId)
    .reduce((total, row) => total + row.amount, 0);
  return start + sum;
}

export function averageRating(offer) {
  const scores = offer.ratings || [];
  if (scores.length === 0) return null;
  const sum = scores.reduce((total, score) => total + score, 0);
  return Math.round((sum / scores.length) * 10) / 10;
}

export function isFutureSlot(slot, nowMs = Date.now()) {
  return Date.parse(slot.start) > nowMs;
}

export function openSlots(offer, nowMs = Date.now()) {
  return offer.slots.filter((slot) => !slot.bookingId && isFutureSlot(slot, nowMs));
}

export function openSlotCount(offer, nowMs = Date.now()) {
  return openSlots(offer, nowMs).length;
}

export function isFullyBooked(offer, nowMs = Date.now()) {
  return openSlotCount(offer, nowMs) === 0;
}

export function activeBookingsOf(state, learnerId) {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === 'Booked');
}

export function findSlot(state, offerId, slotId) {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) return { offer: null, slot: null };
  return { offer, slot: offer.slots.find((s) => s.id === slotId) || null };
}

/* ---------- booking ---------- */

export function bookSession(state, learnerId, offerId, slotId, nowMs = Date.now()) {
  const { offer, slot } = findSlot(state, offerId, slotId);
  if (!offer) return fail('This offer no longer exists.');
  if (!slot) return fail('This slot no longer exists.');

  // 1. Own offer.
  if (offer.mentorId === learnerId) {
    return fail('You cannot book your own offer. Choose an offer from another member.');
  }

  // 2. Slot taken or in the past.
  if (slot.bookingId) {
    return fail('This slot is already taken by another member. Please pick a different slot.');
  }
  const startMs = Date.parse(slot.start);
  if (!Number.isFinite(startMs) || startMs <= nowMs) {
    return fail('This slot is in the past. Please pick a future slot.');
  }

  // 3. Maximum 3 active bookings.
  const active = activeBookingsOf(state, learnerId);
  if (active.length >= MAX_ACTIVE_BOOKINGS) {
    return fail(
      `You already hold ${MAX_ACTIVE_BOOKINGS} Booked sessions, which is the limit. ` +
        'Cancel or complete one before you book another.'
    );
  }

  // 4. Overlap with a session of this member, learning or teaching.
  const endMs = startMs + offer.duration * MIN_MS;
  const clash = state.bookings.find((b) => {
    if (b.status !== 'Booked') return false;
    if (b.learnerId !== learnerId && b.mentorId !== learnerId) return false;
    return Date.parse(b.start) < endMs && Date.parse(b.end) > startMs;
  });
  if (clash) {
    return fail(
      `This slot overlaps "${clash.title}" at ${formatWhen(clash.start)}. ` +
        'You cannot be in two sessions at the same time.'
    );
  }

  // 5. Enough credits.
  const balance = getBalance(state, learnerId);
  if (balance < offer.cost) {
    return fail(
      `Not enough credits. This session costs ${offer.cost} and you have ${balance}. ` +
        'Teach a session to earn more.'
    );
  }

  // Commit the booking.
  const bookingId = uniqueBookingId(state);
  const booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    title: offer.title,
    cost: offer.cost,
    start: slot.start,
    end: new Date(endMs).toISOString(),
    status: 'Booked',
    ratingScore: null,
    createdAt: new Date(nowMs).toISOString(),
  };
  slot.bookingId = bookingId;
  state.bookings.push(booking);
  state.ledger.push({
    id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    memberId: learnerId,
    type: 'booking',
    amount: -offer.cost,
    bookingId,
    date: new Date(nowMs).toISOString(),
    description: `Booked ${offer.title}`,
  });

  return done(
    `Booked. Your booking ID is ${bookingId}. ${offer.cost} credit(s) deducted from your wallet.`,
    { bookingId, booking }
  );
}

/* ---------- cancel ---------- */

export function cancelSession(state, memberId, bookingId, nowMs = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return fail('Booking not found.');
  if (booking.learnerId !== memberId) return fail('Only the learner can cancel this session.');
  if (booking.status !== 'Booked') {
    return fail(`This session is ${booking.status} and cannot be cancelled.`);
  }
  const startMs = Date.parse(booking.start);
  if (startMs <= nowMs) {
    return fail('This session has already started. A Booked session can be cancelled only before it starts.');
  }

  const hoursUntilStart = (startMs - nowMs) / HOUR_MS;
  const full = hoursUntilStart >= FULL_REFUND_HOURS;
  const refund = full ? booking.cost : Math.floor(booking.cost / 2);
  const forfeited = booking.cost - refund;

  booking.status = 'Cancelled';
  booking.cancelledAt = new Date(nowMs).toISOString();
  booking.refund = refund;
  booking.forfeited = forfeited;

  // Cancelling reopens the slot.
  const { slot } = findSlot(state, booking.offerId, booking.slotId);
  if (slot) slot.bookingId = null;

  state.ledger.push({
    id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    memberId,
    type: 'refund',
    amount: refund,
    bookingId,
    date: new Date(nowMs).toISOString(),
    description: full
      ? `Full refund for ${booking.title}`
      : `Partial refund for ${booking.title} (${forfeited} credit(s) forfeited)`,
  });

  return done(
    full
      ? `Cancelled. ${refund} credit(s) refunded in full. The slot is open again.`
      : `Cancelled late. ${refund} credit(s) refunded and ${forfeited} credit(s) forfeited. The slot is open again.`,
    { refund, forfeited }
  );
}

/* ---------- mentor completes ---------- */

export function completeSession(state, mentorId, bookingId, nowMs = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return fail('Booking not found.');
  if (booking.mentorId !== mentorId) return fail('Only the mentor of this session can mark it completed.');
  if (booking.status === 'Cancelled') {
    return fail('This session was cancelled. A cancelled session cannot be completed.');
  }
  if (booking.status !== 'Booked') return fail(`This session is already ${booking.status}.`);
  if (nowMs < Date.parse(booking.start)) {
    return fail('You can mark this session completed only after its start time.');
  }

  booking.status = 'Completed';
  booking.completedAt = new Date(nowMs).toISOString();

  state.ledger.push({
    id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    memberId: mentorId,
    type: 'earning',
    amount: booking.cost,
    bookingId,
    date: new Date(nowMs).toISOString(),
    description: `Taught ${booking.title}`,
  });

  return done(
    `Marked completed. ${booking.cost} credit(s) added to your wallet.`,
    { credits: booking.cost }
  );
}

/* ---------- rate ---------- */

export function rateSession(state, memberId, bookingId, score) {
  const value = Number(score);
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return fail('Choose a whole number from 1 to 5.');
  }
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return fail('Booking not found.');
  if (booking.learnerId !== memberId) return fail('Only the learner can rate this session.');
  if (booking.status !== 'Completed') return fail('You can rate a session only after it is Completed.');
  if (booking.ratingScore != null) return fail('You already rated this session. One rating per session.');

  booking.ratingScore = value;
  booking.ratedAt = new Date().toISOString();

  const offer = state.offers.find((o) => o.id === booking.offerId);
  if (offer) {
    offer.ratings = offer.ratings || [];
    offer.ratings.push(value);
  }
  const average = offer ? averageRating(offer) : null;

  return done(
    `Thank you. You rated this session ${value} of 5.` +
      (average != null ? ` The offer average is now ${average}.` : '')
  );
}

/* ---------- create offer ---------- */

export function createOffer(state, mentorId, input, nowMs = Date.now()) {
  const title = String(input.title || '').trim();
  const category = String(input.category || '').trim();
  const level = String(input.level || '').trim();
  const duration = Number(input.duration);
  const cost = Number(input.cost);
  const rawSlots = Array.isArray(input.slots) ? input.slots : [];

  if (title.length < 3) return fail('Enter a title with at least 3 characters.');
  if (!category) return fail('Choose a category.');
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(level)) return fail('Choose a level.');
  if (duration !== 30 && duration !== 60) return fail('Choose a duration of 30 or 60 minutes.');
  if (!Number.isInteger(cost) || cost < MIN_COST || cost > MAX_COST) {
    return fail(`Enter a credit cost from ${MIN_COST} to ${MAX_COST}.`);
  }

  const starts = rawSlots.map((value) => String(value || '').trim()).filter(Boolean);
  if (starts.length === 0) return fail('Add at least one time slot for the next 7 days.');

  const latestMs = nowMs + BOOKING_WINDOW_DAYS * DAY_MS;
  const parsed = [];
  for (const value of starts) {
    const ms = Date.parse(value);
    if (!Number.isFinite(ms)) return fail('One of the time slots is not a valid date and time.');
    if (ms <= nowMs) return fail('Each slot must be in the future.');
    if (ms > latestMs) return fail('Each slot must be within the next 7 days.');
    if (parsed.includes(ms)) return fail('Two slots have the same date and time.');
    parsed.push(ms);
  }

  const offerId = `off_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const offer = {
    id: offerId,
    mentorId,
    title,
    category,
    level,
    duration,
    cost,
    ratings: [],
    slots: parsed
      .sort((a, b) => a - b)
      .map((ms, index) => ({
        id: `${offerId}_s${index + 1}`,
        start: new Date(ms).toISOString(),
        bookingId: null,
      })),
  };
  state.offers.push(offer);

  return done(`Offer published with ${offer.slots.length} slot(s).`, { offer });
}

/* ---------- auth / member accounts ---------- */

export function registerMember(state, input) {
  const name = String(input.name || '').trim();
  const email = String(input.email || '').trim().toLowerCase();
  const major = String(input.major || '').trim() || 'Peer Learner';
  const password = String(input.password || '');

  if (name.length < 2) return fail('Enter your name (at least 2 characters).');
  if (!email || !email.includes('@')) return fail('Enter a valid email address.');
  if (password.length < 4) return fail('Choose a password with at least 4 characters.');

  const exists = state.members.some(
    (m) => (m.email && m.email.toLowerCase() === email) || m.name.toLowerCase() === name.toLowerCase()
  );
  if (exists) return fail('An account with this name or email already exists. Sign in instead.');

  const member = {
    id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name,
    email,
    major,
    password,
    startingCredits: STARTING_CREDITS,
  };
  state.members.push(member);
  state.currentMemberId = member.id;
  state.signedInMemberId = member.id;

  return done(`Welcome, ${member.name}. You start with ${STARTING_CREDITS} time credits.`, { member });
}

export function authenticateMember(state, identifier, password = '', quickMemberId = '') {
  if (quickMemberId) {
    const member = memberById(state, quickMemberId);
    if (!member) return fail('Selected member was not found.');
    state.currentMemberId = member.id;
    state.signedInMemberId = member.id;
    return done(`Signed in as ${member.name}.`, { member });
  }

  const query = String(identifier || '').trim().toLowerCase();
  if (!query) return fail('Enter your email or member name.');

  const member = state.members.find(
    (m) => (m.email && m.email.toLowerCase() === query) || m.name.toLowerCase() === query
  );
  if (!member) return fail('No account found with that name or email.');

  if (member.password && member.password !== String(password || '')) {
    return fail('Incorrect password. Please try again.');
  }

  state.currentMemberId = member.id;
  state.signedInMemberId = member.id;
  return done(`Signed in as ${member.name}.`, { member });
}

/* ---------- formatting helpers used by messages ---------- */

export function formatWhen(iso) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function uniqueBookingId(state) {
  let next = Number(state.nextBookingId) || 1009;
  const used = new Set(state.bookings.map((b) => b.id));
  let id = `BK-${next}`;
  while (used.has(id)) {
    next += 1;
    id = `BK-${next}`;
  }
  state.nextBookingId = next + 1;
  return id;
}
