import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { NATIONALITIES } from './Nationalities.js';

const FIELDS = ['guest', 'phone', 'email', 'nationality', 'idNumber', 'adults', 'children', 'arrivalTime', 'specialRequest'];

export default function EditGuestModal({ reservation, close, reload, notify }) {
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map(k => [k, reservation[k] ?? (k === 'adults' ? 1 : k === 'children' ? 0 : '')])));
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    const onKey = e => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const save = async e => {
    e.preventDefault();
    if (!form.guest.trim()) return notify('Enter the guest name.', true);
    if (!form.nationality) return notify('Select a nationality.', true);
    setBusy(true);
    try {
      await api.updateGuest(reservation._id, form);
      notify('Guest details updated');
      await reload();
      close();
    } catch (err) { notify(err.message, true); }
    setBusy(false);
  };

  return (
    <div className="overlay" onClick={close}>
      <form className="edit-modal" role="dialog" aria-modal="true" aria-label="Edit guest details" onClick={e => e.stopPropagation()} onSubmit={save}>
        <h2>Edit guest details</h2>
        <p className="edit-sub">Room {reservation.room} · {reservation.checkIn} → {reservation.checkOut}</p>

        <div className="edit-grid">
          <label>Guest name<input value={form.guest} onChange={e => set('guest', e.target.value)} autoFocus /></label>
          <label>Phone<input value={form.phone} onChange={e => set('phone', e.target.value)} /></label>
          <label>Email<input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></label>
          <label>Nationality
            <select value={form.nationality} onChange={e => set('nationality', e.target.value)}>
              <option value="">Select nationality…</option>
              {NATIONALITIES.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>Passport / IC number<input value={form.idNumber} onChange={e => set('idNumber', e.target.value)} /></label>
          <label>Arrival time<input type="time" value={form.arrivalTime} onChange={e => set('arrivalTime', e.target.value)} /></label>
          <label>Adults<input type="number" min="1" value={form.adults} onChange={e => set('adults', e.target.value)} /></label>
          <label>Children<input type="number" min="0" value={form.children} onChange={e => set('children', e.target.value)} /></label>
          <label className="full">Special request
            <textarea rows="2" value={form.specialRequest} onChange={e => set('specialRequest', e.target.value)} />
          </label>
        </div>

        <small className="edit-note">Changing the nationality updates the tourism tax on the bill automatically.</small>

        <div className="edit-actions">
          <button type="button" className="btn ghost" onClick={close}>Cancel</button>
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </div>
  );
}