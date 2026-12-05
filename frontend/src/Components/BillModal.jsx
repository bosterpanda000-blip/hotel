import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from './ui.jsx';

export default function BillModal({ id, close }) {
  const [bill, setBill] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.bill(id).then(setBill).catch(e => setError(e.message));
    const onKey = e => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id]);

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
            {bill.lines.map((l, i) => <div key={i}><dt>{l.label}</dt><dd>{money(l.amount)}</dd></div>)}
            <div><dt>Tax (16%)</dt><dd>{money(bill.tax)}</dd></div>
            <div className="total"><dt>Total due</dt><dd>{money(bill.total)}</dd></div>
          </dl>
        </>}
        <div className="r-actions">
          {bill && <button className="btn ghost" onClick={() => window.print()}>Print</button>}
          <button className="btn" onClick={close}>Close</button>
        </div>
      </div>
    </div>
  );
}