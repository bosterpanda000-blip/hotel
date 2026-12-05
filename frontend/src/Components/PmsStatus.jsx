import { useState } from 'react';
import { money } from './ui.jsx';
import { STATUSES, CHIP, roomStatus } from './roomStatus.js';

const today = () => new Date().toLocaleDateString('en-CA');

export default function PmsStatus({ rooms, reservations, reload }) {
  const [filter, setFilter] = useState('All');
  const t = today();
  const arriving = Object.fromEntries(reservations.filter(r => r.status === 'Reserved' && r.checkIn === t).map(r => [r.room, r]));

  const rows = rooms.map(rm => ({ ...rm, ...roomStatus(rm, reservations, t), arr: arriving[rm.no] }));
  const count = s => rows.filter(r => r.label === s).length;
  const total = rooms.length, ooo = count('Out of Order');
  const sold = count('Occupied') + count('Checked in'), available = total - ooo;
  const occ = available ? (sold / available * 100).toFixed(1) : '0.0';
  const shown = filter === 'All' ? rows : rows.filter(r => r.label === filter);

  return (
    <>
      <div className="page-head"><h1>PMS &amp; Room Status</h1><p>Live room status, occupancy and rooms sold for today ({t}).</p></div>
      <div className="ledger">
        <div><b>{sold}</b><span>Rooms sold tonight</span></div>
        <div><b>{occ}%</b><span>Occupancy ({sold} of {available} available)</span></div>
        <div><b>{count('Vacant')}</b><span>Vacant &amp; ready</span></div>
        <div><b>{count('Dirty') + count('Checked out')}</b><span>Waiting for housekeeping · {ooo} out of order</span></div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {['All', ...STATUSES].map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}<i>{f === 'All' ? total : count(f)}</i></button>)}
        </div>
        <button className="btn ghost small" onClick={reload}>Refresh</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room</th><th>Type</th><th>Rate</th><th>Status</th><th>Guest</th><th>Check-out</th></tr></thead>
          <tbody>
            {shown.map(r => {
              const g = r.stay || r.left;
              return (
                <tr key={r.no}>
                  <td><b>{r.no}</b></td><td>{r.type}</td><td>{money(r.rate)}</td>
                  <td><span className={'chip ' + CHIP[r.label]}>{r.label}</span></td>
                  <td>{g ? g.guest : r.arr ? <span className="muted">Arriving: {r.arr.guest}</span> : '—'}</td>
                  <td>{g ? `${g.checkOut} ${g.checkOutTime || ''}` : '—'}</td>
                </tr>
              );
            })}
            {!shown.length && <tr><td colSpan="6" className="muted">No rooms with this status.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}