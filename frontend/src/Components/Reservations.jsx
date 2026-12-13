import { useState } from 'react';
import { api } from '../api.js';
import { fmtDate, nightsBetween, StatusChip, Empty } from './ui.jsx';
import EditGuestModal from './EditGuestModal.jsx';

const TABS = ['All', 'Reserved', 'In-house', 'Checked-out', 'Cancelled'];

export default function Reservations({ reservations, reload, notify, openBill }) {
  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // reservation being edited

  const list = reservations
    .filter(r => tab === 'All' || r.status === tab)
    .filter(r => r.guest.toLowerCase().includes(search.trim().toLowerCase()));

  const act = async (r, status, msg) => {
    if (status === 'Cancelled' && !window.confirm(`Cancel the booking for ${r.guest}?`)) return;
    try { await api.setStatus(r._id, status); notify(msg); reload(); }
    catch (e) { notify(e.message, true); }
  };

  return (
    <>
      <div className="page-head"><h1>Reservations</h1><p>Check guests in and out, edit guest details, or open a bill.</p></div>
      <div className="toolbar">
        <div className="tabs" role="tablist">
          {TABS.map(t => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t}<i>{t === 'All' ? reservations.length : reservations.filter(r => r.status === t).length}</i>
            </button>
          ))}
        </div>
        <input className="search" placeholder="Search by guest name" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {list.length === 0 ? <Empty title="No reservations found" hint="Try another status or a different name." /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Guest</th><th>Room</th><th>Stay</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.map(r => (
                <tr key={r._id}>
                  <td><strong>{r.guest}</strong><small>{r.phone || 'No phone saved'}</small></td>
                  <td>{r.room}</td>
                
                  <td>{r.checkIn} → {r.checkOut} <small>({nightsBetween(r.checkIn, r.checkOut)} nights)</small></td>
                  <td><StatusChip status={r.status} /></td>
                  <td className="actions">

                   </td>
                  <td><StatusChip status={r.status} /></td>
                  <td className="actions">
                    {r.status === 'Reserved' && <>
                      <button className="btn small" onClick={() => act(r, 'In-house', `${r.guest} checked in`)}>Check in</button>
                      <button className="btn small danger" onClick={() => act(r, 'Cancelled', 'Booking cancelled')}>Cancel</button>
                    </>}
                    {r.status === 'In-house' &&
                      <button className="btn small ghost" onClick={() => act(r, 'Checked-out', `${r.guest} checked out`)}>Check out</button>}
                    {['Reserved', 'In-house'].includes(r.status) &&
                      <button className="btn small ghost" onClick={() => setEditing(r)}>Edit</button>}
                    <button className="btn small plain" onClick={() => openBill(r._id)}>Bill</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <EditGuestModal reservation={editing} close={() => setEditing(null)} reload={reload} notify={notify} />}
    </>
  );
}