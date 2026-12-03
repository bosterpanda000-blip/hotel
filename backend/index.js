import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Room, Reservation } from './model.js';
import authRouter ,{requireAuth}from './auth.js';
const app = express();
 app.use(cors({origin:[
  'https://localhost:5173',
  'https://hotel-cyan-nine.vercel.app',
 ],
     credentials:true
}));
  app.use(express.json());
  app.use('/api/auth', authRouter);
  app.use('/api', requireAuth);  // protects all routes below

const LIVE = ['Reserved', 'In-house'];
const TAX = 0.16;
const nights = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const today = () => new Date().toLocaleDateString('en-CA');
const fail = (m, status = 400) => Object.assign(new Error(m), { status });
const h = fn => (q, s) => fn(q, s).catch(e => s.status(e.status || 500).json({ error: e.message }));
// Half-open interval overlap: existing [in,out) conflicts with [a,b) when in < b and a < out
const conflict = (room, a, b, skip) => Reservation.findOne({ room, status: { $in: LIVE }, checkIn: { $lt: b }, checkOut: { $gt: a }, ...(skip && { _id: { $ne: skip } }) });

app.get('/api/rooms', h(async (q, s) => s.json(await Room.find().sort('no'))));
app.patch('/api/rooms/:no', h(async (q, s) => {
  const r = await Room.findOneAndUpdate({ no: q.params.no }, { hk: q.body.hk }, { new: true, runValidators: true });
  if (!r) throw fail('Room not found', 404); s.json(r);
}));
app.get('/api/reservations', h(async (q, s) => s.json(await Reservation.find().sort({ checkIn: -1 }))));
app.get('/api/available', h(async (q, s) => {
  const { checkIn: a, checkOut: b } = q.query;
  if (!a || !b || b <= a) throw fail('Check-out must be after check-in.');
  const busy = await Reservation.distinct('room', { status: { $in: LIVE }, checkIn: { $lt: b }, checkOut: { $gt: a } });
  s.json(await Room.find({ hk: { $ne: 'maintenance' }, no: { $nin: busy } }).sort('no'));
}));
app.post('/api/reservations', h(async (q, s) => {
  const { guest, phone, room, checkIn, checkOut } = q.body;
  if (!guest || !guest.trim()) throw fail('Enter the guest’s name.');
  if (!checkIn || !checkOut || checkOut <= checkIn) throw fail('Check-out must be after check-in.');
  const rm = await Room.findOne({ no: room });
  if (!rm || rm.hk === 'maintenance') throw fail('That room is not available.');
  if (await conflict(room, checkIn, checkOut)) throw fail('Room already booked for these dates.', 409);
  s.status(201).json(await Reservation.create({ guest, phone, room, checkIn, checkOut }));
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
app.get('/api/reservations/:id/bill', h(async (q, s) => {
  const r = await Reservation.findById(q.params.id); if (!r) throw fail('Reservation not found', 404);
  const rm = await Room.findOne({ no: r.room }), n = nights(r.checkIn, r.checkOut);
  const subtotal = n * rm.rate, tax = Math.round(subtotal * TAX);
  s.json({ guest: r.guest, room: rm.no, type: rm.type, rate: rm.rate, nights: n, subtotal, tax, total: subtotal + tax });
}));
app.get('/api/stats', h(async (q, s) => {
  const [rooms, res] = await Promise.all([Room.find().lean(), Reservation.find().lean()]);
  const rate = Object.fromEntries(rooms.map(r => [r.no, r.rate])), t = today();
  const inHouse = res.filter(r => r.status === 'In-house');
  s.json({
    total: rooms.length, inHouse: inHouse.length,
    occupancy: Math.round(inHouse.length / rooms.length * 100),
    arrivals: res.filter(r => r.status === 'Reserved' && r.checkIn === t).length,
    departures: inHouse.filter(r => r.checkOut === t).length,
    toClean: rooms.filter(r => r.hk === 'dirty' && !inHouse.some(x => x.room === r.no)).length,
    revenue: res.filter(r => ['In-house', 'Checked-out'].includes(r.status)).reduce((a, r) => a + nights(r.checkIn, r.checkOut) * rate[r.room], 0)
  });
}));

async function seed() {
  if (await Room.countDocuments()) return;
  const types = [['Standard', 9000, 1, 6], ['Deluxe', 14000, 2, 6], ['Suite', 25000, 3, 4]], rooms = [];
  types.forEach(([type, rate, fl, n]) => { for (let i = 1; i <= n; i++) rooms.push({ no: fl * 100 + i, type, rate }); });
  await Room.insertMany(rooms);
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
  await Reservation.insertMany([
    ['Ayesha Khan', 101, -1, 2, 'In-house'], ['Bilal Ahmed', 202, -2, 0, 'In-house'], ['Sara Malik', 301, 0, 3, 'Reserved'],
    ['Usman Raza', 103, 2, 4, 'Reserved'], ['Hina Tariq', 205, -1, 1, 'In-house']
  ].map(([guest, room, a, b, status]) => ({ guest, room, checkIn: d(a), checkOut: d(b), status })));
}
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/HotelManagement').then(seed).then(() =>
  app.listen(process.env.PORT || 5000, () => console.log('API running on port ' + (process.env.PORT || 5000)))
).catch(e => { console.error('Could not start:', e.message); process.exit(1); });
