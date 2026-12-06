// backend/hotel.js — folio, night audit, tariff/KPIs and crisis log.
// Mounted in index.js AFTER requireAuth, so every route here is protected.
import express from 'express';
import { Schema, model } from 'mongoose';
import { Room, Reservation } from './model.js';
import { stayCost, TOURISM_PER_NIGHT, r2 } from './Pricing.js';

const router = express.Router();
const TAX = 0.16;
const PEAK_FACTOR = 1.25; // peak rate = normal rate x 1.25
const MEALS = [
  { code: 'RO', name: 'Room only', add: 0 },
  { code: 'BB', name: 'Bed & breakfast', add: 25 },
  { code: 'HB', name: 'Half board (breakfast + dinner)', add: 55 },
  { code: 'FB', name: 'Full board (all meals)', add: 80 }
];

const nights = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const today = () => new Date().toLocaleDateString('en-CA');
const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
const fail = (m, status = 400) => Object.assign(new Error(m), { status });
const h = fn => (q, s) => fn(q, s).catch(e => s.status(e.status || 500).json({ error: e.message }));

/* ---------- models ---------- */
const Charge = model('Charge', new Schema({
  reservation: { type: Schema.Types.ObjectId, ref: 'Reservation', required: true, index: true },
  kind: { type: String, enum: ['charge', 'payment'], default: 'charge' },
  category: { type: String, default: 'Other', trim: true },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 1 },
  date: { type: String, required: true } // YYYY-MM-DD
}, { timestamps: true }));

const Incident = model('Incident', new Schema({
  title: { type: String, required: true, trim: true },
  room: { type: Number },
  severity: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  situation: { type: String, required: true, trim: true },
  action: { type: String, default: '', trim: true },
  informed: { type: [String], default: [] },
  followUp: { type: String, default: '', trim: true },
  status: { type: String, enum: ['Open', 'Resolved'], default: 'Open' },
  reportedBy: { type: String, default: '' },
  date: { type: String, required: true }
}, { timestamps: true }));

/* ---------- KPI snapshot for one night (used by tariff + night audit) ---------- */
async function snapshot(date) {
  const [rooms, stays] = await Promise.all([
    Room.find().lean(),
    Reservation.find({ status: { $in: ['In-house', 'Checked-out'] }, checkIn: { $lte: date }, checkOut: { $gt: date } }).lean()
  ]);
  const rate = Object.fromEntries(rooms.map(r => [r.no, r.rate]));
  const available = rooms.filter(r => r.hk !== 'maintenance').length;
  const sold = stays.length;
  const revenue = stays.reduce((a, r) => a + (rate[r.room] || 0), 0);
  return {
    date, totalRooms: rooms.length, available, sold, revenue,
    adr: sold ? r2(revenue / sold) : 0,
    occupancy: available ? +(sold / available * 100).toFixed(1) : 0,
    revpar: available ? r2(revenue / available) : 0
  };
}

/* ---------- Room tariff & rate measurement ---------- */
router.get('/tariff', h(async (q, s) => {
  const date = isDate(q.query.date) ? q.query.date : today();
  const rooms = await Room.find().lean();
  const byType = {};
  rooms.forEach(r => { (byType[r.type] ||= { type: r.type, rooms: 0, normal: r.rate }).rooms++; });
  const types = Object.values(byType)
    .map(t => ({ ...t, peak: Math.round(t.normal * PEAK_FACTOR) }))
    .sort((a, b) => a.normal - b.normal);
  s.json({ date, peakFactor: PEAK_FACTOR, meals: MEALS, types, metrics: await snapshot(date) });
}));

/* ---------- Guest folio ---------- */
async function buildFolio(id) {
  const r = await Reservation.findById(id);
  if (!r) throw fail('Reservation not found', 404);
  const rm = await Room.findOne({ no: r.room });
  const c = stayCost(r, rm || { rate: 0, type: '' });
  const lines = [];
  for (let i = 0; i < c.nights; i++) {
    const d = new Date(r.checkIn + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + i);
    lines.push({ id: 'room-' + i, date: d.toISOString().slice(0, 10), category: 'Room', description: `Room ${r.room} ${rm ? rm.type : ''} – night ${i + 1}`, amount: c.nightly, kind: 'charge' });
  }
  if (c.extraHours) lines.push({ id: 'room-hours', date: r.checkOut, category: 'Room', description: `Extra hours: ${c.extraHours} h @ RM ${c.hourly}/h`, amount: c.extraAmount, kind: 'charge' });
  c.services.forEach(sv => lines.push({ id: 'svc-' + sv.key, date: r.checkIn, category: 'Services', description: sv.label + (sv.qty > 1 ? ` × ${sv.qty}` : ''), amount: sv.amount, kind: 'charge' }));
  const extra = await Charge.find({ reservation: r._id }).sort({ date: 1, createdAt: 1 }).lean();
  extra.forEach(c => lines.push({ id: String(c._id), date: c.date, category: c.category, description: c.description, amount: c.amount, kind: c.kind }));
  if (c.tourismTax) lines.push({ id: 'tourism', date: r.checkIn, category: 'Tourism Tax', description: `Tourism tax – ${c.nights} night${c.nights > 1 ? 's' : ''} × RM ${TOURISM_PER_NIGHT}`, amount: c.tourismTax, kind: 'charge', noTax: true });
  const charges = lines.filter(l => l.kind === 'charge').reduce((a, l) => a + l.amount, 0);
  const taxable = lines.filter(l => l.kind === 'charge' && !l.noTax).reduce((a, l) => a + l.amount, 0);
  const payments = lines.filter(l => l.kind === 'payment').reduce((a, l) => a + l.amount, 0);
  const tax = r2(taxable * TAX), total = r2(charges + tax);
  return {
    reservation: { id: r._id, guest: r.guest, phone: r.phone, room: r.room, type: rm ? rm.type : '', checkIn: r.checkIn, checkOut: r.checkOut, status: r.status },
    lines, charges, tax, total, payments, balance: r2(total - payments)
  };
}
router.get('/folio/:id', h(async (q, s) => s.json(await buildFolio(q.params.id))));

router.post('/folio/:id/charges', h(async (q, s) => {
  const r = await Reservation.findById(q.params.id);
  if (!r) throw fail('Reservation not found', 404);
  if (['Checked-out', 'Cancelled'].includes(r.status)) throw fail('This folio is closed.');
  const amount = Number(q.body.amount), description = (q.body.description || '').trim();
  if (!description) throw fail('Enter a description.');
  if (!(amount > 0)) throw fail('Amount must be more than zero.');
  await Charge.create({
    reservation: r._id, kind: q.body.kind === 'payment' ? 'payment' : 'charge',
    category: q.body.category || 'Other', description, amount, date: today()
  });
  s.status(201).json(await buildFolio(r._id));
}));

// Demo helper: posts 6 charges + 1 deposit so the folio has 6+ transactions.
router.post('/folio/:id/sample', h(async (q, s) => {
  const r = await Reservation.findById(q.params.id);
  if (!r) throw fail('Reservation not found', 404);
  if (r.status !== 'In-house') throw fail('Sample transactions can only be added to an in-house guest.');
  if (await Charge.countDocuments({ reservation: r._id })) throw fail('This folio already has extra transactions.');
  const d = today();
  const rows = [
    ['Food & Beverage', 'Dinner – restaurant', 45], ['Minibar', 'Minibar items', 15], ['Laundry', 'Laundry – 5 pieces', 20],
    ['Food & Beverage', 'Breakfast buffet x2', 50], ['Telephone', 'International call', 10], ['Spa', 'Massage – 60 min', 120]
  ].map(([category, description, amount]) => ({ reservation: r._id, kind: 'charge', category, description, amount, date: d }));
  rows.push({ reservation: r._id, kind: 'payment', category: 'Cash', description: 'Advance deposit', amount: 100, date: d });
  await Charge.insertMany(rows);
  s.status(201).json(await buildFolio(r._id));
}));

/* ---------- Night audit ---------- */
router.get('/night-audit', h(async (q, s) => {
  const date = isDate(q.query.date) ? q.query.date : today();
  const [snap, rooms, reservations, posted] = await Promise.all([
    snapshot(date), Room.find().lean(), Reservation.find().lean(), Charge.find({ date }).lean()
  ]);
  const hk = Object.fromEntries(rooms.map(r => [r.no, r.hk]));
  const extras = posted.filter(c => c.kind === 'charge').reduce((a, c) => a + c.amount, 0);
  const payments = posted.filter(c => c.kind === 'payment').reduce((a, c) => a + c.amount, 0);
  const tax = r2((snap.revenue + extras) * TAX);

  const variances = [];
  reservations.forEach(r => {
    if (r.status === 'Reserved' && r.checkIn <= date)
      variances.push({ kind: 'No-show / not arrived', room: r.room, guest: r.guest, detail: `Arrival date ${r.checkIn} passed but guest is not checked in.`, action: 'Call guest; if unreachable, cancel as no-show and release the room.' });
    if (r.status === 'In-house' && r.checkOut <= date)
      variances.push({ kind: 'Due out, not checked out', room: r.room, guest: r.guest, detail: `Departure date ${r.checkOut} reached but status is still In-house.`, action: 'Verify with housekeeping; check the guest out or extend the stay.' });
    if (r.status === 'In-house' && hk[r.room] === 'maintenance')
      variances.push({ kind: 'Room status mismatch', room: r.room, guest: r.guest, detail: 'Guest is in-house but the room is flagged Out of Order.', action: 'Correct the room status or move the guest to another room.' });
  });

  s.json({ ...snap, extras, tax, payments, grossRevenue: r2(snap.revenue + extras + tax), variances });
}));

/* ---------- Crisis / incident log ---------- */
router.get('/incidents', h(async (q, s) => s.json(await Incident.find().sort({ createdAt: -1 }))));
router.post('/incidents', h(async (q, s) => {
  const b = q.body;
  if (!(b.title || '').trim()) throw fail('Enter a title.');
  if (!(b.situation || '').trim()) throw fail('Describe the situation.');
  const doc = await Incident.create({
    title: b.title, situation: b.situation, action: b.action, followUp: b.followUp,
    severity: b.severity, informed: Array.isArray(b.informed) ? b.informed : [],
    room: b.room ? Number(b.room) : undefined, reportedBy: q.user ? q.user.name : '', date: today()
  });
  s.status(201).json(doc);
}));
router.patch('/incidents/:id', h(async (q, s) => {
  const doc = await Incident.findByIdAndUpdate(q.params.id, { status: q.body.status, followUp: q.body.followUp }, { new: true, runValidators: true });
  if (!doc) throw fail('Incident not found', 404);
  s.json(doc);
}));

export default router;