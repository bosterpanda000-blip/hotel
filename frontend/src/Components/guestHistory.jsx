import { useState } from 'react';
import { CHIP } from './roomStatus.js';
import EditGuestModal from './EditGuestModal.jsx';

const today = () => new Date().toLocaleDateString('en-CA');
const FILTERS = ['All', 'Checked in', 'Occupied', 'Checked out'];
const MEAL_NAME = { RO: 'Room only', BB: 'Bed & breakfast', HB: 'Half board', FB: 'Full board' };

// Occupied = still staying (arrived before today); Checked in = arrived today; Checked out = has left.
function guestLabel(r, t) {
  if (r.status === 'Checked-out') return 'Checked out';
  return r.checkIn === t ? 'Checked in' : 'Occupied';
}

export default function GuestHistory({ rooms, reservations, reload, notify, openFolio }) {
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // reservation being edited
  const t = today();
  const type = Object.fromEntries(rooms.map(r => [r.no, r.type]));

  const rows = reservations
    .filter(r => r.status === 'In-house' || r.status === 'Checked-out')
    .map(r => ({ r, label: guestLabel(r, t) }))
    .sort((a, b) => (b.r.checkIn + (b.r.checkInTime || '')).localeCompare(a.r.checkIn + (a.r.checkInTime || '')));

  const needle = q.trim().toLowerCase();
  const search = ({ r }) => !needle || [r.guest, r.phone, r.email, r.nationality, r.idNumber, String(r.room)].some(v => (v || '').toLowerCase().includes(needle));
  const shown = rows.filter(x => (filter === 'All' || x.label === filter) && search(x));
  const count = f => rows.filter(x => f === 'All' || x.label === f).length;

  return (
    <>
      <div className="page-head"><h1>Guest History</h1><p>Every guest who is staying now, has checked in, or has checked out.</p></div>
      <div className="ledger">
        <div><b>{rows.length}</b><span>Guests on record</span></div>
        <div><b>{count('Occupied') + count('Checked in')}</b><span>Staying now</span></div>
        <div><b>{count('Checked in')}</b><span>Checked in today</span></div>
        <div><b>{count('Checked out')}</b><span>Checked out</span></div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {FILTERS.map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}<i>{count(f)}</i></button>)}
        </div>
        <div>
          <input className="search" placeholder="Search name, phone, email, ID, room…" value={q} onChange={e => setQ(e.target.value)} />{' '}
          <button className="btn ghost small" onClick={reload}>Refresh</button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr>
            <th>Guest name</th><th>Nationality</th><th>Passport / IC no.</th><th>Phone</th><th>Email</th>
            <th>Check-in date</th><th>Check-out date</th><th>Adults / Children</th>
            <th>Room type</th><th>Meal plan</th><th>Status</th><th />
          </tr></thead>
          <tbody>
            {shown.map(({ r, label }) => (
              <tr key={r._id}>
                <td>
                  <button className="name-link" title="Open guest folio" onClick={() => openFolio(r._id)}>
                    <b>{r.guest}</b>
                  </button>
                  <small>Room {r.room}</small>
                </td>
                <td>{r.nationality || '—'}</td>
                <td>{r.idNumber || '—'}</td>
                <td>{r.phone || '—'}</td>
                <td>{r.email || '—'}</td>
                <td>{r.checkIn}</td>
                <td>{r.checkOut}</td>
                <td>{r.adults ?? 1} / {r.children ?? 0}</td>
                <td>{type[r.room] || '—'}</td>
                <td><b>{r.mealPlan || 'RO'}</b><small>{MEAL_NAME[r.mealPlan || 'RO']}</small></td>
                <td><span className={'chip ' + CHIP[label]}>{label}</span></td>
                <td className="actions">
                  {r.status === 'In-house' &&
                    <button className="btn small ghost" onClick={() => setEditing(r)}>Edit</button>}
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan="12" className="muted">No guests match this filter.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && <EditGuestModal reservation={editing} close={() => setEditing(null)} reload={reload} notify={notify} />}
    </>
  );
}