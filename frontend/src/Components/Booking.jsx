import { useState } from 'react';
import { api } from '../api.js';
import { Photo, roomPhoto, money, todayStr, addDays, nightsBetween, Empty } from './ui.jsx';

const TAX = 0.16; // keep in sync with backend

export default function Booking({ reload, notify, go }) {
  const [form, setForm] = useState({ guest: '', phone: '', checkIn: todayStr(), checkOut: addDays(todayStr(), 1) });
  const [rooms, setRooms] = useState(null);
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); if (k !== 'guest' && k !== 'phone') { setRooms(null); setPicked(null); } };
  const nights = nightsBetween(form.checkIn, form.checkOut);

  const search = async e => {
    e.preventDefault();
    try { setRooms(await api.available(form.checkIn, form.checkOut)); setPicked(null); }
    catch (err) { notify(err.message, true); }
  };

  const confirm = async () => {
    setBusy(true);
    try {
      await api.book({ ...form, room: picked.no });
      notify(`Room ${picked.no} booked for ${form.guest}`);
      await reload();
      go('reservations');
    } catch (err) { notify(err.message, true); }
    setBusy(false);
  };

  const subtotal = picked ? picked.rate * nights : 0;

  return (
    <>
      <div className="page-head"><h1>New booking</h1><p>Pick the dates first, then choose from the rooms that are free.</p></div>
      <form className="panel form" onSubmit={search}>
        <label>Guest name<input value={form.guest} onChange={e => set('guest', e.target.value)} placeholder="Full name" /></label>
        <label>Phone<input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="03XX XXXXXXX" /></label>
        <label>Check-in<input type="date" value={form.checkIn} onChange={e => set('checkIn', e.target.value)} /></label>
        <label>Check-out<input type="date" value={form.checkOut} min={form.checkIn} onChange={e => set('checkOut', e.target.value)} /></label>
        <button className="btn" type="submit">Find free rooms</button>
      </form>

      {rooms && (rooms.length === 0
        ? <Empty title="No rooms free for these dates" hint="Change the dates and search again." />
        : <>
          <h2 className="section-title">{rooms.length} rooms free for {nights} {nights === 1 ? 'night' : 'nights'}</h2>
          <div className="pick-grid">
            {rooms.map(r => (
              <button key={r._id} className={'pick' + (picked?.no === r.no ? ' on' : '')} onClick={() => setPicked(r)}>
                <Photo src={roomPhoto(r.type, r.no)} label={r.no} className="pick-photo" />
                <span className="pick-info"><b>Room {r.no}</b><small>{r.type}</small><em>{money(r.rate)} / night</em></span>
              </button>
            ))}
          </div>
        </>)}

      {picked && (
        <div className="confirm-bar">
          <div>
            <strong>Room {picked.no} · {picked.type}</strong>
            <small>{nights} nights · {money(subtotal)} + 16% tax = <b>{money(subtotal + Math.round(subtotal * TAX))}</b></small>
          </div>
          <button className="btn" disabled={busy || !form.guest.trim()} onClick={confirm}>
            {form.guest.trim() ? 'Confirm booking' : 'Enter guest name first'}
          </button>
        </div>
      )}
    </>
  );
}
