import { useState } from 'react';
import { JOURNEY } from '../hotelData.js';

export default function GuestJourney() {
  const [i, setI] = useState(0);
  const s = JOURNEY[i];
  return (
    <>
      <div className="page-head"><h1>Guest Journey</h1><p>From pre-arrival to post-stay, with the procedure for each stage.</p></div>
      <div className="tabs" role="tablist">
        {JOURNEY.map((j, k) => (
          <button key={j.id} role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>
            {k + 1}. {j.name}
          </button>
        ))}
      </div>
      <section className="panel" style={{ marginTop: 16 }}>
        <header><h2>{s.name}</h2><span className="chip">{s.owner}</span></header>
        <ol className="steps">{s.steps.map(t => <li key={t}>{t}</li>)}</ol>
        <p className="pms-note"><b>In the PMS:</b> {s.pms}</p>
      </section>
      <div className="nav-row">
        <button className="btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>← Previous stage</button>
        <button className="btn" disabled={i === JOURNEY.length - 1} onClick={() => setI(i + 1)}>Next stage →</button>
      </div>
    </>
  );
}