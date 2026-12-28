import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Photo, roomPhoto, money, todayStr, addDays, Empty } from './ui.jsx';
import { calcStay } from './Stay.js';
import { NATIONALITIES } from './Nationalities.js';

const TAX = 0.16; // keep in sync with backend
const SEARCH_KEYS = ['checkIn', 'checkOut', 'checkInTime', 'checkOutTime'];
const BLANK_SERVICES = { breakfast: false, lunch: false, dinner: false, airport: false, laundry: false, pool: false, spa: false, lounge: false };

// Unsplash photo used for each extra service
const SERVICE_PHOTOS = {
  breakfast: '30809AYY3rg', lunch: 'hW7V3GV0U7s', dinner: 'hYkOoi7z9sA', airport: 'gwACoyKkJ1c',
  laundry: 'Ow_GfqblrG8', pool: '_pPHgeHz1uk', spa: 'SMwCQZWayj0', lounge: 'i2acnhnKssQ'
};
// Order tried: your own /services/<name>.jpg, then the Unsplash photo, then the drawing
const nextPhoto = (e, k) => {
  const img = e.currentTarget;
  const step = Number(img.dataset.step || 0);
  img.dataset.step = step + 1;
  if (step === 0 && SERVICE_PHOTOS[k]) img.src = `https://unsplash.com/photos/${SERVICE_PHOTOS[k]}/download?force=true&w=800`;
  else if (step < 2) img.src = `/services/${k}.svg`;
};

export default function Booking({ reload, notify, go }) {
  const [form, setForm] = useState({
    guest: '', phone: '', nationality: '', idNumber: '', specialRequest: '',
    email: '', adults: 1, children: 0, arrivalTime: '', mealPlan: 'RO',
    checkIn: todayStr(), checkInTime: '14:00', checkOut: addDays(todayStr(), 1), checkOutTime: '12:00',
    services: BLANK_SERVICES
  });
  const [pricing, setPricing] = useState(null);
  const [rooms, setRooms] = useState(null);
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.pricing().then(setPricing).catch(e => notify(e.message, true)); }, []);

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (SEARCH_KEYS.includes(k)) { setRooms(null); setPicked(null); }
  };
  const toggle = k => setForm(f => ({ ...f, services: { ...f.services, [k]: !f.services[k] } }));

  const search = async e => {
    e.preventDefault();
    try {
      setRooms(await api.available(form.checkIn, form.checkOut, form.checkInTime, form.checkOutTime));
      setPicked(null);
    } catch (err) { notify(err.message, true); }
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

  const exempt = !!pricing && !!form.nationality && form.nationality === pricing.tourismTax.exempt;
  const cost = picked && pricing ? calcStay(form, picked.rate, picked.hourlyRate, pricing.services, !form.nationality || exempt ? 0 : pricing.tourismTax.perNight, pricing.mealPlans) : null;
  const tax = cost ? Math.round(cost.subtotal * TAX * 100) / 100 : 0;
  const stayText = c => [c.nights && `${c.nights} night${c.nights > 1 ? 's' : ''}`, c.extraHours && `${c.extraHours} h`].filter(Boolean).join(' + ');

  return (
    <>
      <div className="page-head"><h1>New booking</h1><p>Pick the dates and times first, then choose from the rooms that are free.</p></div>
      <form className="panel booking-form" onSubmit={search}>
        <label>Guest name<input value={form.guest} onChange={e => set('guest', e.target.value)} placeholder="Full name" /></label>
        <label>Phone<input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="03XX XXXXXXX" /></label>
        <label>Nationality
          <select value={form.nationality} onChange={e => set('nationality', e.target.value)}>
            <option value="">Select nationality…</option>
            {NATIONALITIES.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label>Passport / IC number<input value={form.idNumber} onChange={e => set('idNumber', e.target.value)} placeholder="ID or passport no." /></label>

        <label>Email<input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="name@example.com" /></label>
        <label>Adults<input type="number" min="1" value={form.adults} onChange={e => set('adults', e.target.value)} /></label>
        <label>Children<input type="number" min="0" value={form.children} onChange={e => set('children', e.target.value)} /></label>
        <label>Arrival time<input type="time" value={form.arrivalTime} onChange={e => set('arrivalTime', e.target.value)} /></label>

        <label>Check-in date<input type="date" value={form.checkIn} onChange={e => set('checkIn', e.target.value)} /></label>
        <label>Check-in time<input type="time" value={form.checkInTime} onChange={e => set('checkInTime', e.target.value)} /></label>
        <label>Check-out date<input type="date" value={form.checkOut} min={form.checkIn} onChange={e => set('checkOut', e.target.value)} /></label>
        <label>Check-out time<input type="time" value={form.checkOutTime} onChange={e => set('checkOutTime', e.target.value)} /></label>

        <label>Meal plan
          <select value={form.mealPlan} onChange={e => set('mealPlan', e.target.value)}>
            {Object.entries(pricing?.mealPlans || { RO: { name: 'Room only', price: 0 } }).map(([code, m]) => (
              <option key={code} value={code}>{code} – {m.name}{m.price ? ` (+${money(m.price)}/day)` : ''}</option>
            ))}
          </select>
        </label>
        <label className="span3">Special request
          <textarea rows="2" value={form.specialRequest} onChange={e => set('specialRequest', e.target.value)} placeholder="Late arrival, extra bed, quiet floor…" />
        </label>

        {pricing && (
          <fieldset className="span4 services">
            <legend>Extra services</legend>
            {Object.entries(pricing.services).map(([k, s]) => (
              <label key={k} className={'service-card' + (form.services[k] ? ' on' : '')}>
                <img src={`/services/${k}.jpg`} alt={s.label} onError={e => nextPhoto(e, k)} />
                <span className="service-info">
                  <input type="checkbox" checked={!!form.services[k]} onChange={() => toggle(k)} />
                  <span><b>{s.label}</b><small>{money(s.price)}{s.per === 'day' ? ' / day' : ' / stay'}</small></span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <button className="btn span4" type="submit">Find free rooms</button>
      </form>

      {rooms && (rooms.length === 0
        ? <Empty title="No rooms free for these dates and times" hint="Change the dates or times and search again." />
        : <>
          <h2 className="section-title">{rooms.length} rooms free</h2>
          <div className="pick-grid">
            {rooms.map(r => (
              <button key={r._id} className={'pick' + (picked?.no === r.no ? ' on' : '')} onClick={() => setPicked(r)}>
                <Photo src={roomPhoto(r.type, r.no)} label={r.no} className="pick-photo" />
                <span className="pick-info">
                  <b>Room {r.no}</b><small>{r.type}</small>
                  <em>{money(r.rate)} / night</em>
                  <small>{money(r.hourlyRate)} / hour</small>
                </span>
              </button>
            ))}
          </div>
        </>)}

      {cost && (
        <section className="panel" style={{ marginTop: 20 }}>
          <header><h2>Price estimate · Room {picked.no}</h2><span className="chip">{stayText(cost)}</span></header>
          <dl className="totals">
            {cost.nights > 0 && <div><dt>{money(picked.rate)} × {cost.nights} night{cost.nights > 1 ? 's' : ''}</dt><dd>{money(cost.nights * picked.rate)}</dd></div>}
            {cost.extraHours > 0 && <div><dt>{money(cost.hourly)} × {cost.extraHours} hour{cost.extraHours > 1 ? 's' : ''} (hourly rate)</dt><dd>{money(cost.extraHours * cost.hourly)}</dd></div>}
            {cost.services.map(s => <div key={s.label}><dt>{s.label}{s.qty > 1 ? ` × ${s.qty} days` : ''}</dt><dd>{money(s.amount)}</dd></div>)}
            <div><dt>Tax (16%)</dt><dd>{money(tax)}</dd></div>
            {cost.tourism > 0 && <div><dt>Tourism tax ({money(pricing.tourismTax.perNight)}) × {cost.nights} night{cost.nights > 1 ? 's' : ''}</dt><dd>{money(cost.tourism)}</dd></div>}
            {exempt && <div><dt>Tourism tax</dt><dd>Exempt ({form.nationality})</dd></div>}
            <div className="grand"><dt>Total</dt><dd>{money(cost.subtotal + tax + cost.tourism)}</dd></div>
          </dl>
          <small>Every full 24 hours is charged at the nightly rate; the remaining hours at the hourly rate (never more than one night). Tourism tax is {money(pricing.tourismTax.perNight)} per night for every nationality except {pricing.tourismTax.exempt}, and is not charged 16% tax.</small>
        </section>
      )}

      {picked && (
        <div className="confirm-bar">
          <div>
            <strong>Room {picked.no} · {picked.type}</strong>
            <small>{cost ? <>{stayText(cost)} · total incl. tax <b>{money(cost.subtotal + tax + cost.tourism)}</b></> : 'Check-out must be after check-in.'}</small>
          </div>
          <button className="btn" disabled={busy || !cost || !form.guest.trim() || !form.nationality} onClick={confirm}>
            {!form.guest.trim() ? 'Enter guest name first' : !form.nationality ? 'Select nationality first' : 'Confirm booking'}
          </button>
        </div>
      )}
    </>
  );
}