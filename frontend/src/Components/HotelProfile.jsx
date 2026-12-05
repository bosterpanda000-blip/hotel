import { HOTEL, ROOM_INFO, TARGET_GUESTS } from '../hotelData.js';
import { HERO_IMG, Photo, money } from './ui.jsx';

export default function HotelProfile({ rooms, go }) {
  const types = Object.values(rooms.reduce((a, r) => {
    (a[r.type] ||= { type: r.type, count: 0, rate: r.rate }).count++;
    return a;
  }, {}));

  return (
    <>
      <section className="hero">
        <Photo src={HERO_IMG} label={HOTEL.name} className="hero-img" />
        <div className="hero-shade" />
        <div className="hero-body">
          <p className="hero-date" aria-label={`${HOTEL.stars} star hotel`}>{'★'.repeat(HOTEL.stars)} {HOTEL.stars}-star hotel</p>
          <h1>{HOTEL.name}</h1>
          <p className="hero-sub">{HOTEL.tagline}</p>
        </div>
      </section>
      <div className="ledger">
        <div><b>{HOTEL.stars}★</b><span>Star rating</span></div>
        <div><b>{rooms.length}</b><span>Total rooms</span></div>
        <div><b>{types.length}</b><span>Room types</span></div>
        <div><b>{HOTEL.checkIn} / {HOTEL.checkOut}</b><span>Check-in / check-out</span></div>
      </div>

      <h2 className="section-title">Rooms &amp; types</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Type</th><th>Rooms</th><th>Rate / night</th><th>Description</th></tr></thead>
          <tbody>
            {types.map(t => (
              <tr key={t.type}><td><b>{t.type}</b></td><td>{t.count}</td><td>{money(t.rate)}</td><td>{ROOM_INFO[t.type] || '—'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="two-col" style={{ marginTop: 24 }}>
        <section className="panel">
          <header><h2>Target guests</h2></header>
          {TARGET_GUESTS.map(([g, d]) => <div className="row" key={g}><div><strong>{g}</strong><small>{d}</small></div></div>)}
        </section>
        <section className="panel">
          <header><h2>Facilities</h2></header>
          <ul className="plain-list">{HOTEL.facilities.map(f => <li key={f}>{f}</li>)}</ul>
          <button className="btn" onClick={() => go('book')}>Make a booking</button>
        </section>
      </div>
    </>
  );
}