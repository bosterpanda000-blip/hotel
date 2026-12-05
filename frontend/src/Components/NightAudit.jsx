import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from './ui.jsx';

const today = () => new Date().toLocaleDateString('en-CA');
const REPORTS = [
  ['Daily revenue report', 'Room revenue, extras (F&B, laundry, spa…), tax and payments for the day.'],
  ['Occupancy / rooms sold report', 'Rooms sold, rooms available, occupancy %, ADR and RevPAR.'],
  ['Arrivals & departures report', 'Who arrived, who left, no-shows and late check-outs.'],
  ['Room discrepancy report', 'Differences between front-desk status and housekeeping status.'],
  ['Cashier / payment report', 'Cash and card received, matched to the cashier’s drawer.']
];

export default function NightAudit({ notify }) {
  const [date, setDate] = useState(today());
  const [a, setA] = useState(null);

  const run = () => api.nightAudit(date).then(setA).catch(e => notify(e.message, true));
  useEffect(() => { run(); }, [date]);

  return (
    <>
      <div className="page-head"><h1>Night Audit</h1><p>Close the business day: check the numbers, find variances, fix them.</p></div>

      <div className="two-col">
        <section className="panel"><header><h2>Purpose</h2></header>
          <p>The night audit checks that everything posted during the day is correct, balances the accounts, produces the daily reports for management and then moves the hotel to the next business date.</p>
        </section>
        <section className="panel"><header><h2>Main reports</h2></header>
          <ul className="plain-list">{REPORTS.map(([t, d]) => <li key={t}><b>{t}</b><small>{d}</small></li>)}</ul>
        </section>
      </div>

      <div className="toolbar" style={{ marginTop: 22 }}>
        <label className="pick-label">Audit date <input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
        <div><button className="btn ghost" onClick={run}>Re-run audit</button></div>
      </div>

      {a && <>
        <div className="ledger">
          <div><b>{a.sold}</b><span>Rooms sold</span></div>
          <div><b>{a.occupancy}%</b><span>Occupancy</span></div>
          <div><b>{money(a.revenue)}</b><span>Room revenue</span></div>
          <div><b>{money(a.grossRevenue)}</b><span>Total incl. extras &amp; tax</span></div>
        </div>
        <div className="table-wrap">
          <table><tbody>
            <tr><td>Room revenue</td><td className="num">{money(a.revenue)}</td></tr>
            <tr><td>Extras posted today (F&amp;B, laundry, spa…)</td><td className="num">{money(a.extras)}</td></tr>
            <tr><td>Tax (16%)</td><td className="num">{money(a.tax)}</td></tr>
            <tr><td><b>Gross revenue</b></td><td className="num"><b>{money(a.grossRevenue)}</b></td></tr>
            <tr><td>Payments received today</td><td className="num">{money(a.payments)}</td></tr>
          </tbody></table>
        </div>

        <h2 className="section-title">Variances found ({a.variances.length})</h2>
        {a.variances.length === 0
          ? <div className="panel empty"><strong>No variances.</strong><p>Front desk and housekeeping records agree for {a.date}.</p></div>
          : <div className="table-wrap"><table>
              <thead><tr><th>Type</th><th>Room</th><th>Guest</th><th>Detail</th><th>Action to take</th></tr></thead>
              <tbody>{a.variances.map((v, i) => <tr key={i}><td><b>{v.kind}</b></td><td>{v.room}</td><td>{v.guest}</td><td>{v.detail}</td><td>{v.action}</td></tr>)}</tbody>
            </table></div>}
      </>}

      
    </>
  );
}