import { useEffect, useState } from 'react';
import { api } from '../api.js';

const DEPTS = ['Duty Manager', 'Front Office Manager', 'General Manager', 'Housekeeping', 'Security', 'Engineering', 'F&B', 'Accounts'];
const BLANK = { title: '', room: '', severity: 'Medium', situation: '', action: '', informed: [], followUp: '' };

const CASE = {
  title: 'Overbooking at peak check-in (“walking” a guest)',
  situation: 'At 3 pm on a peak day, a guest with a confirmed Deluxe booking arrives, but every Deluxe room is occupied because the hotel sold more rooms than it has.',
  response: [
    'Stay calm, apologise sincerely and take the guest to a quiet place; never argue at the desk.',
    'Check the PMS for any room that can be freed (late check-outs, cancellations, out-of-order rooms that are ready).',
    'If possible, upgrade the guest to a Suite at no extra cost.',
    'If no room exists, book an equal or better nearby hotel for the first night, pay for the room and a taxi, and offer a free call or message.',
    'Promise the guest the first available room here the next day, with a welcome gift or free breakfast.'
  ],
  informed: 'Duty Manager and Front Office Manager immediately; Reservations (to stop selling more rooms); Housekeeping (to prepare the room for the next day); Accounts (to approve the cost); Bell desk and Concierge (transport and luggage).',
  recorded: 'An incident is added to the crisis log below (what happened, room, action taken, who was informed, cost). A note is placed on the guest profile in the PMS and mentioned in the night-audit handover.',
  followUp: 'Reservations reviews how the overbooking happened and the overbooking limit. Front Office Manager sends a personal apology; the guest is welcomed back with a room ready, and the case is discussed in the weekly department meeting.'
};

export default function CrisisChallenge({ notify }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(BLANK);
  const load = () => api.incidents().then(setList).catch(e => notify(e.message, true));
  useEffect(() => { load(); }, []);

  const set = k => e => setForm({ ...form, [k]: e.target.value });
  const toggle = d => setForm({ ...form, informed: form.informed.includes(d) ? form.informed.filter(x => x !== d) : [...form.informed, d] });
  const save = async e => {
    e.preventDefault();
    try { await api.addIncident(form); setForm(BLANK); notify('Incident recorded.'); load(); } catch (err) { notify(err.message, true); }
  };
  const resolve = async i => {
    try { await api.updateIncident(i._id, { status: 'Resolved', followUp: i.followUp }); notify('Incident resolved.'); load(); } catch (err) { notify(err.message, true); }
  };

  return (
    <>
      <div className="page-head"><h1>Crisis Challenge</h1><p>A front-office crisis chosen by our group, how we respond, and how it is recorded.</p></div>

      <section className="panel">
        <header><h2>{CASE.title}</h2><span className="chip chip-needs-cleaning">High</span></header>
        <p>{CASE.situation}</p>
        <div className="two-col">
          <div><h3>Response</h3><ol className="steps">{CASE.response.map(s => <li key={s}>{s}</li>)}</ol></div>
          <div>
            <h3>Who is informed</h3><p>{CASE.informed}</p>
            <h3>How it is recorded</h3><p>{CASE.recorded}</p>
            <h3>Follow-up</h3><p>{CASE.followUp}</p>
          </div>
        </div>
      </section>

      <h2 className="section-title">Record an incident</h2>
      <form className="panel mini-form wide" onSubmit={save}>
        <input placeholder="Title (e.g. Overbooked Deluxe room)" value={form.title} onChange={set('title')} required />
        <input type="number" placeholder="Room (optional)" value={form.room} onChange={set('room')} />
        <select value={form.severity} onChange={set('severity')}><option>Low</option><option>Medium</option><option>High</option></select>
        <textarea placeholder="What happened?" value={form.situation} onChange={set('situation')} required />
        <textarea placeholder="Action taken" value={form.action} onChange={set('action')} />
        <textarea placeholder="Follow-up" value={form.followUp} onChange={set('followUp')} />
        <fieldset><legend>Who was informed</legend>
          {DEPTS.map(d => <label key={d} className="check"><input type="checkbox" checked={form.informed.includes(d)} onChange={() => toggle(d)} /> {d}</label>)}
        </fieldset>
        <button className="btn">Save incident</button>
      </form>

      <h2 className="section-title">Crisis log</h2>
      {!list.length && <div className="panel empty"><strong>No incidents recorded.</strong></div>}
      <div className="table-wrap" hidden={!list.length}><table>
        <thead><tr><th>Date</th><th>Incident</th><th>Action</th><th>Informed</th><th>Status</th><th /></tr></thead>
        <tbody>{list.map(i => (
          <tr key={i._id}>
            <td>{i.date}<small>{i.reportedBy}</small></td>
            <td><b>{i.title}</b>{i.room ? ` · Room ${i.room}` : ''}<small>{i.severity} — {i.situation}</small></td>
            <td>{i.action || '—'}<small>{i.followUp}</small></td>
            <td>{i.informed.join(', ') || '—'}</td>
            <td><span className={'chip ' + (i.status === 'Open' ? 'chip-in-house' : 'chip-ready')}>{i.status}</span></td>
            <td className="actions">{i.status === 'Open' && <button className="btn small ghost" onClick={() => resolve(i)}>Resolve</button>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}