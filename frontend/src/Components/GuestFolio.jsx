import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from './ui.jsx';

const CATS = ['Food & Beverage', 'Laundry', 'Minibar', 'Spa', 'Telephone', 'Transport', 'Other'];
const PAY = ['Cash', 'Card'];
const BLANK = { kind: 'charge', category: CATS[0], description: '', amount: '' };

export default function GuestFolio({ reservations, reload, notify, initialId }) {
  const eligible = reservations.filter(r => r.status !== 'Cancelled');
  const [id, setId] = useState(initialId || '');
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [ticks, setTicks] = useState([false, false, false]);

  const load = useCallback(async rid => {
    if (!rid) return setF(null);
    try { setF(await api.folio(rid)); } catch (e) { notify(e.message, true); }
  }, []);

  useEffect(() => {
    if (!id) { const first = eligible.find(r => r.status === 'In-house') || eligible[0]; if (first) setId(first._id); }
  }, [reservations]);
  useEffect(() => { setTicks([false, false, false]); load(id); }, [id, load]);

useEffect(() => { if (initialId) setId(initialId); }, [initialId]);

  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); await load(id); notify(ok); } catch (e) { notify(e.message, true); } finally { setBusy(false); }
  };
  const post = e => {
    e.preventDefault();
    run(() => api.addCharge(id, { ...form, amount: Number(form.amount) }), form.kind === 'payment' ? 'Payment recorded.' : 'Charge posted.')
      .then(() => setForm(f => ({ ...f, description: '', amount: '' })));
  };
  const set = k => e => setForm({ ...form, [k]: e.target.value, ...(k === 'kind' ? { category: e.target.value === 'payment' ? PAY[0] : CATS[0] } : {}) });

  const status = f?.reservation.status;
  const open = status === 'In-house' || status === 'Reserved';
  const steps = f && [
    ['Verify guest & room', 'Confirm name, ID and room number.'],
    ['Review the folio', 'Go through every line with the guest.'],
    ['Post last charges', 'Minibar, laundry or restaurant bills not yet posted.'],
    ['Settle the balance', 'Collect cash or card until the balance is zero.'],
    ['Check out & release room', 'Status becomes Checked-out; room goes to housekeeping.']
  ];
  const doneAt = i => i < 3 ? ticks[i] : i === 3 ? f.balance <= 0 : status === 'Checked-out';
  const ready = status === 'In-house' && ticks.every(Boolean) && f?.balance <= 0;

  return (
    <>
      <div className="page-head"><h1>Guest Folio</h1><p>Every charge and payment for one stay, and the check-out sequence.</p></div>
      <div className="toolbar">
        <label className="pick-label">Guest
          <select value={id} onChange={e => setId(e.target.value)}>
            {eligible.map(r => <option key={r._id} value={r._id}>{r.guest} · Room {r.room} · {r.status}</option>)}
          </select>
        </label>
        {status === 'In-house' && <button className="btn ghost" disabled={busy} onClick={() => run(() => api.sampleFolio(id), '6 sample transactions added.')}>Add sample transactions</button>}
      </div>

      {!f && <p className="muted">No reservations yet. Create one in “New booking”.</p>}
      {f && <>
        <div className="two-col">
          <section className="panel">
            <header><h2>{f.reservation.guest}</h2><span className="chip">{status}</span></header>
            <small>Room {f.reservation.room} · {f.reservation.type} · {f.reservation.checkIn} → {f.reservation.checkOut}</small>
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table>
                <thead><tr><th>#</th><th>Date</th><th>Description</th><th className="num">Charge</th><th className="num">Payment</th></tr></thead>
                <tbody>
                  {f.lines.map((l, k) => (
                    <tr key={l.id}>
                      <td>{k + 1}</td><td>{l.date}</td>
                      <td>{l.description}<small>{l.category}</small></td>
                      <td className="num">{l.kind === 'charge' ? money(l.amount) : ''}</td>
                      <td className="num">{l.kind === 'payment' ? money(l.amount) : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="totals">
              <div><dt>Charges ({f.lines.length} transactions)</dt><dd>{money(f.charges)}</dd></div>
              <div><dt>Tax (16%)</dt><dd>{money(f.tax)}</dd></div>
              <div><dt>Total</dt><dd>{money(f.total)}</dd></div>
              <div><dt>Payments received</dt><dd>− {money(f.payments)}</dd></div>
              <div className="grand"><dt>Balance due</dt><dd>{money(f.balance)}</dd></div>
            </dl>
            {f.lines.length < 6 && <small>A complete folio should show at least 6 transactions — use “Add sample transactions” for a demo.</small>}
          </section>

          <section className="panel">
            <header><h2>Check-out sequence</h2></header>
            <ol className="seq">
              {steps.map(([t, d], i) => (
                <li key={t} className={doneAt(i) ? 'done' : ''}>
                  {i < 3 && status === 'In-house'
                    ? <label><input type="checkbox" checked={ticks[i]} onChange={() => setTicks(ticks.map((v, k) => k === i ? !v : v))} /> <b>{t}</b></label>
                    : <b>{doneAt(i) ? '✓ ' : ''}{t}</b>}
                  <small>{d}</small>
                </li>
              ))}
            </ol>
            <div className="r-actions" style={{ justifyContent: 'flex-start' }}>
              {open && f.balance > 0 && <button className="btn ghost" disabled={busy} onClick={() => run(() => api.addCharge(id, { kind: 'payment', category: 'Cash', description: 'Final settlement', amount: f.balance }), 'Balance settled.')}>Settle {money(f.balance)}</button>}
              {status === 'In-house' && <button className="btn" disabled={!ready || busy} onClick={() => run(async () => { await api.setStatus(id, 'Checked-out'); await reload(); }, 'Guest checked out. Room sent to housekeeping.')}>Check out guest</button>}
            </div>

            {open && <form className="mini-form" onSubmit={post}>
              <h3>Post to folio</h3>
              <select value={form.kind} onChange={set('kind')}><option value="charge">Charge</option><option value="payment">Payment</option></select>
              <select value={form.category} onChange={set('category')}>{(form.kind === 'payment' ? PAY : CATS).map(c => <option key={c}>{c}</option>)}</select>
              <input placeholder="Description" value={form.description} onChange={set('description')} required />
              <input type="number" min="1" placeholder="Amount" value={form.amount} onChange={set('amount')} required />
              <button className="btn" disabled={busy}>Post</button>
            </form>}
          </section>
        </div>
      </>}
    </>
  );
} 
