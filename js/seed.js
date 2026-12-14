// Seed data for the SkillSwap demo.
// Every slot is placed relative to the moment the demo is created or reset,
// so the time-based rules stay testable. Every credit change has a ledger row.

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const CATEGORIES = [
  'Programming',
  'Data',
  'Design',
  'Career',
  'Communication',
  'Academics',
  'Creative',
  'Music',
  'Languages',
  'Games',
];

export function buildSeed(nowMs = Date.now()) {
  const now = nowMs;
  const at = (offsetMs) => new Date(now + offsetMs).toISOString();

  const members = [
    { id: 'm_alex', name: 'Alex Rivera', major: 'Computer Science', startingCredits: 10 },
    { id: 'm_sam', name: 'Sam Chen', major: 'Data Science', startingCredits: 10 },
    { id: 'm_maya', name: 'Maya Patel', major: 'Communication Design', startingCredits: 10 },
    { id: 'm_jordan', name: 'Jordan Lee', major: 'Software Engineering', startingCredits: 10 },
    { id: 'm_priya', name: 'Priya Nair', major: 'Product Analytics', startingCredits: 10 },
  ];

  const slot = (id, offsetMs) => ({ id, start: at(offsetMs), bookingId: null });

  const offers = [
    // Priya
    {
      id: 'off_python', mentorId: 'm_priya', title: 'Python & Pandas Basics',
      category: 'Programming', level: 'Beginner', duration: 60, cost: 3,
      ratings: [5, 4, 5],
      slots: [slot('s_py_1h', 1 * HOUR), slot('s_py_26h', 26 * HOUR), slot('s_py_3d', 3 * DAY)],
    },
    {
      id: 'off_sql', mentorId: 'm_priya', title: 'SQL for Analysts',
      category: 'Data', level: 'Intermediate', duration: 60, cost: 3,
      ratings: [4, 5],
      // Both slots are taken, so this offer shows Fully Booked.
      slots: [slot('s_sql_now', -30 * MIN), slot('s_sql_3h', 3 * HOUR)],
    },
    {
      id: 'off_resume', mentorId: 'm_priya', title: 'Resume Review Clinic',
      category: 'Career', level: 'Beginner', duration: 30, cost: 2,
      ratings: [5, 4],
      slots: [slot('s_resume_2h', 2 * HOUR), slot('s_resume_48h', 48 * HOUR)],
    },
    {
      id: 'off_speaking', mentorId: 'm_priya', title: 'Public Speaking Bootcamp',
      category: 'Communication', level: 'Intermediate', duration: 30, cost: 2,
      ratings: [4, 5, 4],
      slots: [slot('s_speak_5h', 5 * HOUR), slot('s_speak_2d', 2 * DAY)],
    },
    {
      id: 'off_study', mentorId: 'm_priya', title: 'Study Planning & Focus',
      category: 'Academics', level: 'Beginner', duration: 60, cost: 2,
      ratings: [4],
      slots: [slot('s_study_24h', 24 * HOUR), slot('s_study_54h', 54 * HOUR)],
    },
    {
      id: 'off_photo', mentorId: 'm_priya', title: 'Phone Photography',
      category: 'Creative', level: 'Beginner', duration: 30, cost: 1,
      ratings: [5, 4, 3],
      slots: [slot('s_photo_7h', 7 * HOUR), slot('s_photo_31h', 31 * HOUR)],
    },

    // Alex
    {
      id: 'off_dataviz', mentorId: 'm_alex', title: 'Data Visualisation with Charts',
      category: 'Data', level: 'Beginner', duration: 30, cost: 3,
      ratings: [4, 5],
      slots: [slot('s_dv_5h', 5 * HOUR), slot('s_dv_28h', 28 * HOUR)],
    },
    {
      id: 'off_interview', mentorId: 'm_alex', title: 'Behavioral Interview Stories',
      category: 'Career', level: 'Intermediate', duration: 60, cost: 3,
      ratings: [5, 3, 4],
      slots: [slot('s_int_past', -2 * DAY), slot('s_int_25h', 25 * HOUR), slot('s_int_49h', 49 * HOUR)],
    },
    {
      id: 'off_guitar', mentorId: 'm_alex', title: 'Guitar Chords 101',
      category: 'Music', level: 'Beginner', duration: 30, cost: 1,
      ratings: [5, 5, 4],
      slots: [slot('s_guitar_22h', 22 * HOUR), slot('s_guitar_50h', 50 * HOUR)],
    },

    // Maya
    {
      id: 'off_figma', mentorId: 'm_maya', title: 'Figma for Beginners',
      category: 'Design', level: 'Beginner', duration: 30, cost: 2,
      ratings: [4, 4, 5],
      slots: [slot('s_figma_2d', 2 * DAY), slot('s_figma_4d', 4 * DAY)],
    },
    {
      id: 'off_designsystem', mentorId: 'm_maya', title: 'Design System Foundations',
      category: 'Design', level: 'Advanced', duration: 60, cost: 5,
      ratings: [5, 5, 4],
      slots: [slot('s_ds_3d', 3 * DAY), slot('s_ds_5d', 5 * DAY)],
    },
    {
      id: 'off_portfolio', mentorId: 'm_maya', title: 'Portfolio Critique',
      category: 'Design', level: 'Intermediate', duration: 30, cost: 2,
      ratings: [4, 5],
      slots: [slot('s_port_6h', 6 * HOUR), slot('s_port_30h', 30 * HOUR)],
    },
    {
      id: 'off_uicritique', mentorId: 'm_maya', title: 'UI Critique Lab',
      category: 'Design', level: 'Intermediate', duration: 60, cost: 3,
      ratings: [4, 4],
      slots: [slot('s_ui_5h', 5 * HOUR), slot('s_ui_2d', 2 * DAY)],
    },

    // Sam
    {
      id: 'off_spanish', mentorId: 'm_sam', title: 'Spanish Conversation Practice',
      category: 'Languages', level: 'Beginner', duration: 30, cost: 1,
      ratings: [5, 4],
      slots: [slot('s_es_2h', 2 * HOUR), slot('s_es_27h', 27 * HOUR)],
    },
    {
      id: 'off_excel', mentorId: 'm_sam', title: 'Excel Pivot Tables',
      category: 'Data', level: 'Beginner', duration: 30, cost: 2,
      ratings: [3, 4],
      slots: [slot('s_xl_4h', 4 * HOUR), slot('s_xl_26h', 26 * HOUR)],
    },

    // Jordan
    {
      id: 'off_git', mentorId: 'm_jordan', title: 'Git & GitHub Basics',
      category: 'Programming', level: 'Beginner', duration: 30, cost: 3,
      ratings: [4, 5, 4],
      slots: [slot('s_git_past', -3 * DAY), slot('s_git_2d', 2 * DAY), slot('s_git_4d', 4 * DAY)],
    },
    {
      id: 'off_react', mentorId: 'm_jordan', title: 'React Hooks Deep Dive',
      category: 'Programming', level: 'Advanced', duration: 60, cost: 4,
      ratings: [5, 4],
      slots: [slot('s_react_29h', 29 * HOUR), slot('s_react_47h', 47 * HOUR)],
    },
    {
      id: 'off_chess', mentorId: 'm_jordan', title: 'Chess Openings for Beginners',
      category: 'Games', level: 'Beginner', duration: 30, cost: 1,
      ratings: [4, 3],
      slots: [slot('s_chess_3h', 3 * HOUR), slot('s_chess_8h', 8 * HOUR), slot('s_chess_32h', 32 * HOUR)],
    },
  ];

  const bookings = [
    // Alex learned from Jordan, completed 3 days ago, not rated.
    {
      id: 'BK-1001', offerId: 'off_git', slotId: 's_git_past',
      learnerId: 'm_alex', mentorId: 'm_jordan', title: 'Git & GitHub Basics',
      cost: 3, start: at(-3 * DAY), end: at(-3 * DAY + 30 * MIN),
      status: 'Completed', ratingScore: null,
    },
    // Jordan learned from Alex, completed 2 days ago, rated 4.
    {
      id: 'BK-1002', offerId: 'off_interview', slotId: 's_int_past',
      learnerId: 'm_jordan', mentorId: 'm_alex', title: 'Behavioral Interview Stories',
      cost: 3, start: at(-2 * DAY), end: at(-2 * DAY + 60 * MIN),
      status: 'Completed', ratingScore: 4,
    },
    // Sam has two Booked sessions with Priya.
    {
      id: 'BK-1003', offerId: 'off_sql', slotId: 's_sql_now',
      learnerId: 'm_sam', mentorId: 'm_priya', title: 'SQL for Analysts',
      cost: 3, start: at(-30 * MIN), end: at(30 * MIN),
      status: 'Booked', ratingScore: null,
    },
    {
      id: 'BK-1004', offerId: 'off_sql', slotId: 's_sql_3h',
      learnerId: 'm_sam', mentorId: 'm_priya', title: 'SQL for Analysts',
      cost: 3, start: at(3 * HOUR), end: at(4 * HOUR),
      status: 'Booked', ratingScore: null,
    },
    // Maya holds 3 Booked sessions.
    {
      id: 'BK-1005', offerId: 'off_speaking', slotId: 's_speak_5h',
      learnerId: 'm_maya', mentorId: 'm_priya', title: 'Public Speaking Bootcamp',
      cost: 2, start: at(5 * HOUR), end: at(5.5 * HOUR),
      status: 'Booked', ratingScore: null,
    },
    {
      id: 'BK-1006', offerId: 'off_study', slotId: 's_study_24h',
      learnerId: 'm_maya', mentorId: 'm_priya', title: 'Study Planning & Focus',
      cost: 2, start: at(24 * HOUR), end: at(25 * HOUR),
      status: 'Booked', ratingScore: null,
    },
    {
      id: 'BK-1007', offerId: 'off_resume', slotId: 's_resume_48h',
      learnerId: 'm_maya', mentorId: 'm_priya', title: 'Resume Review Clinic',
      cost: 2, start: at(48 * HOUR), end: at(48.5 * HOUR),
      status: 'Booked', ratingScore: null,
    },
    // Jordan's Booked session at +5h, with Maya.
    {
      id: 'BK-1008', offerId: 'off_uicritique', slotId: 's_ui_5h',
      learnerId: 'm_jordan', mentorId: 'm_maya', title: 'UI Critique Lab',
      cost: 3, start: at(5 * HOUR), end: at(6 * HOUR),
      status: 'Booked', ratingScore: null,
    },
  ];

  // A slot that has a booking is taken.
  for (const booking of bookings) {
    const offer = offers.find((o) => o.id === booking.offerId);
    const target = offer && offer.slots.find((s) => s.id === booking.slotId);
    if (target) target.bookingId = booking.id;
  }

  let ledgerSeq = 0;
  const entry = (memberId, type, amount, bookingId, dateIso, description) => ({
    id: `led_${++ledgerSeq}`,
    memberId,
    type,
    amount,
    bookingId,
    date: dateIso,
    description,
  });

  const ledger = [
    // BK-1001: Alex pays Jordan.
    entry('m_alex', 'booking', -3, 'BK-1001', at(-4 * DAY), 'Booked Git & GitHub Basics'),
    entry('m_jordan', 'earning', 3, 'BK-1001', at(-3 * DAY + 30 * MIN), 'Taught Git & GitHub Basics'),
    // BK-1002: Jordan pays Alex.
    entry('m_jordan', 'booking', -3, 'BK-1002', at(-4 * DAY + 2 * HOUR), 'Booked Behavioral Interview Stories'),
    entry('m_alex', 'earning', 3, 'BK-1002', at(-2 * DAY + 60 * MIN), 'Taught Behavioral Interview Stories'),
    // Sam
    entry('m_sam', 'booking', -3, 'BK-1003', at(-2 * DAY), 'Booked SQL for Analysts'),
    entry('m_sam', 'booking', -3, 'BK-1004', at(-1 * DAY), 'Booked SQL for Analysts'),
    // Maya
    entry('m_maya', 'booking', -2, 'BK-1005', at(-1 * DAY), 'Booked Public Speaking Bootcamp'),
    entry('m_maya', 'booking', -2, 'BK-1006', at(-20 * HOUR), 'Booked Study Planning & Focus'),
    entry('m_maya', 'booking', -2, 'BK-1007', at(-10 * HOUR), 'Booked Resume Review Clinic'),
    // Jordan
    entry('m_jordan', 'booking', -3, 'BK-1008', at(-6 * HOUR), 'Booked UI Critique Lab'),
  ];

  return {
    version: 1,
    createdAt: new Date(now).toISOString(),
    currentMemberId: 'm_alex',
    nextBookingId: 1009,
    members,
    offers,
    bookings,
    ledger,
  };
}
