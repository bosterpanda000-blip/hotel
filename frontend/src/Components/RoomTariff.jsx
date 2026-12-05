import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from './ui.jsx';

const today = () => new Date().toLocaleDateString('en-CA');

export default function RoomTariff({ notify }) {
  const [date, setDate] = useState(today());
  const [d, setD] = useState(null);
  useEffect(() => { api.tariff(date).then(setD).catch(e => notify(e.message, true)); }, [date]);
  if (!d) return <p className="splash">Loading tariff…</p>;
  const m = d.metrics;

  return (
    <>
      <div className="page-head"><h1>Room Tariff &amp; Rate Measurement</h1><p>Rates by room type, peak and normal seasons, meal plans and the key hotel measures.</p></div>

      <h2 className="section-title" style={{ marginTop: 0 }}>Rates per night</h2>
      <div className="table-wrap"><table>
        <thead><tr><th>Room type</th><th>Rooms</th><th className="num">Normal season</th><th className="num">Peak season (×{d.peakFactor})</th></tr></thead>
        <tbody>{d.types.map(t => <tr key={t.type}><td><b>{t.type}</b></td><td>{t.rooms}</td><td className="num">{money(t.normal)}</td><td className="num">{money(t.peak)}</td></tr>)}</tbody>
      </table></div>
      <small>Peak season: winter holidays, wedding season and public-holiday weeks. Normal season: the rest of the year.</small>

      <h2 className="section-title">Meal plans (added per room, per night)</h2>
      <div className="table-wrap"><table>
        <thead><tr><th>Code</th><th>Plan</th><th className="num">Add-on</th>{d.types.map(t => <th key={t.type} className="num">{t.type} (normal)</th>)}</tr></thead>
        <tbody>{d.meals.map(p => (
          <tr key={p.code}><td><b>{p.code}</b></td><td>{p.name}</td><td className="num">{p.add ? '+ ' + money(p.add) : 'Included'}</td>
            {d.types.map(t => <td key={t.type} className="num">{money(t.normal + p.add)}</td>)}</tr>
        ))}</tbody>
      </table></div>

      <div className="toolbar" style={{ marginTop: 26 }}>
        <h2 className="section-title" style={{ margin: 0 }}>Rate measurement for a night</h2>
        <label className="pick-label">Date <input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      </div>
      <div className="ledger">
        <div><b>{m.occupancy}%</b><span>Occupancy</span></div>
        <div><b>{money(m.adr)}</b><span>ADR</span></div>
        <div><b>{money(m.revpar)}</b><span>RevPAR</span></div>
        <div><b>{m.sold} / {m.available}</b><span>Rooms sold / available</span></div>
      </div>
      <section className="panel">
        <header><h2>Calculation for {m.date}</h2></header>
        <ul className="plain-list">
          <li><b>Occupancy</b> = rooms sold ÷ rooms available × 100 = {m.sold} ÷ {m.available} × 100 = <b>{m.occupancy}%</b></li>
          <li><b>ADR</b> (average daily rate) = room revenue ÷ rooms sold = {money(m.revenue)} ÷ {m.sold} = <b>{money(m.adr)}</b></li>
          <li><b>RevPAR</b> (revenue per available room) = room revenue ÷ rooms available = {money(m.revenue)} ÷ {m.available} = <b>{money(m.revpar)}</b>, which also equals ADR × occupancy.</li>
        </ul>
        <small>Rooms available excludes rooms that are Out of Order. Room revenue counts the room rate only (no meals or tax).</small>
      </section>
    </>
  );
}