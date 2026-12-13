import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from './ui.jsx';

export default function BillModal({ id, close, reload }) {
  const [bill, setBill] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [services, setServices] = useState({});
  const [mealPlan, setMealPlan] = useState('RO');
  const [busy, setBusy] = useState(false);
 const[amounts,setAmounts] = useState({});
  const loadBill = () =>
    api.bill(id)
      .then(b => { setBill(b); setServices(b.services || {}); setMealPlan(b.mealPlan || 'RO'); })
      .catch(e => setError(e.message));

  useEffect(() => {
    loadBill();
    api.pricing().then(setPricing).catch(e => setError(e.message));
    const onKey = e => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id]);

  const toggle = k => setServices(s => ({ ...s, [k]: !s[k] }));

  const save = async () => {
    setBusy(true);
    try {
      await api.updateServices(id, { services, mealPlan });
      await loadBill();          // bill is recalculated by the backend
      setEditing(false);
      reload && reload();        // refresh the reservations list too
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  const cancelEdit = () => {
    setServices(bill.services || {});
    setMealPlan(bill.mealPlan || 'RO');
    setEditing(false);
  };

  const canEdit = bill && !['Checked-out', 'Cancelled'].includes(bill.status);

  return (
    <div className="overlay" onClick={close}>
      <div className="receipt" role="dialog" aria-modal="true" aria-label="Guest bill" onClick={e => e.stopPropagation()}>
        {error && <p className="err">{error}</p>}
        {!bill && !error && <p>Loading bill…</p>}
        {bill && <>
          <h2>Guest bill</h2>
          <p className="r-guest">{bill.guest}</p>
          <p className="r-sub">Room {bill.room} · {bill.type}<br />{bill.checkIn} → {bill.checkOut}</p>
          <dl>
          {bill.lines.map((l, i) => {
  const removed = editing && l.key && !services[l.key];
  return (
    <div key={i} style={removed ? { opacity: 0.45, textDecoration: 'line-through' } : undefined}>
      <dt>{l.label}</dt>
      <dd>
        {editing ? (
          <input
            type="number"
            min="0"
            step="any"
            value={amounts[i] ?? l.amount}
            onChange={e => setAmounts(prev=>({... prev,[i]:e.target.value }))}
          />
        ) : (
          money(l.amount)
        )}
        {editing && l.key && (
          <button type="button" className="btn small plain" onClick={() => toggle(l.key)}>
            {services[l.key] ? 'Remove' : 'Undo'}
          </button>
        )}
      </dd>
    </div>
  );
})}
            
            <div><dt>Tax (16%)</dt><dd>{money(bill.tax)}</dd></div>
            {bill.tourism && (
              <div><dt>{bill.tourism.label}</dt><dd>{money(bill.tourism.amount)}</dd></div>
            )}
            <div className="total"><dt>Total due</dt><dd>{money(bill.total)}</dd></div>
          </dl>
        </>}

        <div className="r-actions">
          {bill && !editing && canEdit && <button className="btn ghost" onClick={() => setEditing(true)}>Edit</button>}
          {editing && <>
            <button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button className="btn ghost" onClick={cancelEdit}>Cancel</button>
          </>}
          {bill && !editing && <button className="btn ghost" onClick={() => window.print()}>Print</button>}
          {!editing && <button className="btn" onClick={close}>Close</button>}
        </div>
      </div>
      </div>
     
      );
      }