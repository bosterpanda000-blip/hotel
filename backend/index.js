import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Room, Reservation } from './model.js';
import authRouter, { requireAuth } from './auth.js';
import hotelRouter ,{Charge} from './hotel.js';


import { MEAL_PLANS, TOURISM_PER_NIGHT, EXEMPT_NATIONALITY, r2, TAX, HOURLY, SERVICES, DEFAULT_IN, DEFAULT_OUT, dt, hourlyOf, stayCost } from './Pricing.js';

const app = express();
app.use((q, s, n) => { console.log(q.method, q.originalUrl); n(); });
app.use(cors({
  origin: ['http://localhost:5173', 'https://hotel-cyan-nine.vercel.app'],
  credentials: true
}));

app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api', requireAuth);   // protects all routes below
app.use('/api', hotelRouter);   // folio, night audit, tariff, incidents

const LIVE = ['Reserved', 'In-house'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const today = () => new Date().toLocaleDateString('en-CA');
const fail = (m, status = 400) => Object.assign(new Error(m), { status });
const h = fn => (q, s) => fn(q, s).catch(e => s.status(e.status || 500).json({ error: e.message }));

// Reads + validates dates AND times: check-out moment must be after check-in moment.
function readStay(b) {
  const checkInTime = b.checkInTime || DEFAULT_IN, checkOutTime = b.checkOutTime || DEFAULT_OUT;
  if (!b.checkIn || !b.checkOut) throw fail('Check-out must be after check-in.');
  if (!TIME.test(checkInTime) || !TIME.test(checkOutTime)) throw fail('Enter valid check-in and check-out times.');
  if (dt(b.checkOut, checkOutTime) <= dt(b.checkIn, checkInTime)) throw fail('Check-out must be after check-in.');
  return { checkIn: b.checkIn, checkOut: b.checkOut, checkInTime, checkOutTime };
}
// Reservations of live status that overlap [in, out) — compared by date AND time.
async function busyReservations(st, skip) {
  const A = dt(st.checkIn, st.checkInTime), B = dt(st.checkOut, st.checkOutTime);
  const cand = await Reservation.find({ status: { $in: LIVE }, checkIn: { $lte: st.checkOut }, checkOut: { $gte: st.checkIn }, ...(skip && { _id: { $ne: skip } }) });
  return cand.filter(r => dt(r.checkIn, r.checkInTime || DEFAULT_IN) < B && A < dt(r.checkOut, r.checkOutTime || DEFAULT_OUT));
}
const cleanServices = sv => Object.fromEntries(Object.keys(SERVICES).map(k => [k, !!(sv && sv[k])]));

app.get('/api/pricing', h(async (q, s) => s.json({ tax: TAX, tourismTax: { perNight: TOURISM_PER_NIGHT, exempt: EXEMPT_NATIONALITY }, currency: 'MYR', hourly: HOURLY, services: SERVICES, mealPlans: MEAL_PLANS, defaults: { checkInTime: DEFAULT_IN, checkOutTime: DEFAULT_OUT } })));
app.get('/api/rooms', h(async (q, s) => s.json(await Room.find().sort('no'))));
app.patch('/api/rooms/:no', h(async (q, s) => {
  const r = await Room.findOneAndUpdate({ no: q.params.no }, { hk: q.body.hk }, { new: true, runValidators: true });
  if (!r) throw fail('Room not found', 404); s.json(r);
}));
app.get('/api/reservations', h(async (q, s) => s.json(await Reservation.find().sort({ checkIn: -1 }))));
app.get('/api/available', h(async (q, s) => {
  const st = readStay(q.query);
  const busy = (await busyReservations(st)).map(r => r.room);
  const rooms = await Room.find({ hk: { $ne: 'maintenance' }, no: { $nin: busy } }).sort('no');
  s.json(rooms.map(r => ({ ...r.toObject(), hourlyRate: hourlyOf(r) })));
}));
app.post('/api/reservations', h(async (q, s) => {
  const { guest, phone, room, nationality, idNumber, specialRequest, services, email, arrivalTime } = q.body;
  const adults = Number(q.body.adults) || 1, children = Number(q.body.children) || 0;
  const mealPlan = MEAL_PLANS[q.body.mealPlan] ? q.body.mealPlan : 'RO';
  if (adults < 1 || children < 0) throw fail('Enter at least 1 adult.');
  if (!guest || !guest.trim()) throw fail('Enter the guest’s name.');
  if (!nationality || !nationality.trim()) throw fail('Select the guest’s nationality.');
  const st = readStay(q.body);
  const rm = await Room.findOne({ no: room });
  if (!rm || rm.hk === 'maintenance') throw fail('That room is not available.');
  if ((await busyReservations(st)).some(r => r.room === Number(room))) throw fail('Room already booked for these dates and times.', 409);
  s.status(201).json(await Reservation.create({ guest, phone, room, nationality, idNumber, specialRequest, email, adults, children, arrivalTime, mealPlan, services: cleanServices(services), ...st }));
}));
const FLOW = { Reserved: ['In-house', 'Cancelled'], 'In-house': ['Checked-out'] };
app.patch('/api/reservations/:id/status', h(async (q, s) => {
  const r = await Reservation.findById(q.params.id); if (!r) throw fail('Reservation not found', 404);
  const to = q.body.status;
  if (!(FLOW[r.status] || []).includes(to)) throw fail(`Cannot change ${r.status} to ${to}.`);
  r.status = to; await r.save();
  if (to === 'Checked-out') await Room.updateOne({ no: r.room }, { hk: 'dirty' });
  s.json(r);
}));
// edit guest info only: dates, room and price stay untouched. This is a new endpoint for the frontend to call.
const GUEST_FIELDS = ['guest', 'phone', 'email', 'nationality', 'idNumber', 'adults', 'children', 'arrivalTime', 'specialRequest'];

app.patch('/api/reservations/:id', async (req, res) => {
  try {
    const r = await Reservation.findById(req.params.id);
    if (!r) return res.status(404).json({ error: 'Reservation not found' });
    if (['Checked-out', 'Cancelled'].includes(r.status))
      return res.status(400).json({ error: 'This booking is closed and can no longer be edited.' });

    const b = req.body;
    if (!String(b.guest || '').trim()) return res.status(400).json({ error: 'Enter the guest name.' });
    if (!String(b.nationality || '').trim()) return res.status(400).json({ error: 'Select a nationality.' });
    if (!(Number(b.adults) >= 1)) return res.status(400).json({ error: 'At least 1 adult is required.' });

    // only guest info can change here: dates, room and price stay untouched
    for (const k of GUEST_FIELDS) if (b[k] !== undefined) r[k] = typeof b[k] === 'string' ? b[k].trim() : b[k];
    r.adults = Number(r.adults); r.children = Number(r.children) || 0;

    await r.save();
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
app.get('/api/reservations/:id/bill', h(async (q, s) => {
  const r = await Reservation.findById(q.params.id); if (!r) throw fail('Reservation not found', 404);
  const rm = await Room.findOne({ no: r.room });
  const c = stayCost(r, rm);
  const lines = [];
  if (c.nights) lines.push({ label: `RM ${rm.rate.toLocaleString()} × ${c.nights} night${c.nights > 1 ? 's' : ''}`, amount: c.nightsAmount });
  if (c.extraHours) lines.push({ label: `RM ${c.hourly.toLocaleString()} × ${c.extraHours} extra hour${c.extraHours > 1 ? 's' : ''}`, amount: c.extraAmount });
  c.services.forEach(sv => lines.push({ label: sv.label + (sv.qty > 1 ? ` × ${sv.qty} days` : ''), amount: sv.amount }));

  // folio postings (coke, minibar, laundry, payments...)
  const posted = await Charge.find({ reservation: r._id }).sort({ date: 1, createdAt: 1 }).lean();
  const extras = posted.filter(x => x.kind === 'charge');
  const paid = posted.filter(x => x.kind === 'payment').reduce((a, x) => a + x.amount, 0);
  extras.forEach(x => lines.push({ label: `${x.description} (${x.category})`, amount: x.amount }));

  const subtotal = r2(c.subtotal + extras.reduce((a, x) => a + x.amount, 0));
  const tax = r2(subtotal * TAX);
  const total = r2(subtotal + tax + c.tourismTax);

  s.json({
    guest: r.guest, services: r.services, mealPlan: r.mealPlan, room: rm.no, type: rm.type, rate: rm.rate, hourlyRate: c.hourly,
    checkIn: `${r.checkIn} ${r.checkInTime}`, checkOut: `${r.checkOut} ${r.checkOutTime}`,
    nights: c.nights, extraHours: c.extraHours, lines, subtotal, tax,
    tourism: c.tourismTax ? { label: `Tourism tax (RM ${TOURISM_PER_NIGHT} × ${c.nights} night${c.nights > 1 ? 's' : ''})`, amount: c.tourismTax } : null,
    total, payments: paid, balance: r2(total - paid)
  });
}));

 app.patch('/api/reservations/:id/services', h(async (q, s) => {
  console.log('services route hit', q.params.id);
   const r = await Reservation.findById(q.params.id,);
   if (!r) throw fail('Reservation not found', 404);
  if (['Checked-out', 'Cancelled'].includes(r.status)) throw fail('This bill is closed.');
   const incoming = q.body.services || {};
  const services = {};   for (const k of Object.keys(SERVICES)) services[k] = !!incoming[k];   r.services = services;
  r.markModified('services');                 // required if services is Schema.Types.Mixed

  if (q.body.mealPlan && MEAL_PLANS[q.body.mealPlan]) r.mealPlan = q.body.mealPlan;

  await r.save();
  s.json(r);
}));
app.get('/api/stats', h(async (q, s) => {
  const [rooms, res] = await Promise.all([Room.find().lean(), Reservation.find().lean()]);
  const byNo = Object.fromEntries(rooms.map(r => [r.no, r])), t = today();
  const inHouse = res.filter(r => r.status === 'In-house');
  s.json({
    total: rooms.length, inHouse: inHouse.length,
    occupancy: Math.round(inHouse.length / rooms.length * 100),
    arrivals: res.filter(r => r.status === 'Reserved' && r.checkIn === t).length,
    departures: inHouse.filter(r => r.checkOut === t).length,
    toClean: rooms.filter(r => r.hk === 'dirty' && !inHouse.some(x => x.room === r.no)).length,
    revenue: res.filter(r => ['In-house', 'Checked-out'].includes(r.status)).reduce((a, r) => a + stayCost(r, byNo[r.room]).roomTotal, 0)
  });
}));

// Safe to re-run: rooms still priced in rupees (e.g. 9000) are switched to ringgit prices.
async function migrateToMYR() {
  const NEW = { Standard: 150, Deluxe: 230, Suite: 400 };
  for (const [type, rate] of Object.entries(NEW)) await Room.updateMany({ type, rate: { $gt: 1000 } }, { rate });
}

async function seed() {
  if (await Room.countDocuments()) return;
  const types = [['Standard', 150, 1, 6], ['Deluxe', 230, 2, 6], ['Suite', 400, 3, 4]], rooms = [];
  types.forEach(([type, rate, fl, n]) => { for (let i = 1; i <= n; i++) rooms.push({ no: fl * 100 + i, type, rate }); });
  await Room.insertMany(rooms);
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
  await Reservation.insertMany([
    ['Ayesha Khan', 101, -1, 2, 'In-house'], ['Bilal Ahmed', 202, -2, 0, 'In-house'], ['Sara Malik', 301, 0, 3, 'Reserved'],
    ['Usman Raza', 103, 2, 4, 'Reserved'], ['Hina Tariq', 205, -1, 1, 'In-house']
  ].map(([guest, room, a, b, status]) => ({ guest, room, checkIn: d(a), checkOut: d(b), status })));
}
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/HotelManagement').then(migrateToMYR).then(seed).then(() =>
  app.listen(process.env.PORT || 5000, () => console.log('API running on port ' + (process.env.PORT || 5000)))
).catch(e => { console.error('Could not start:', e.message); process.exit(1); });