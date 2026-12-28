import { HOTEL, ROOM_INFO, TARGET_GUESTS } from '../hotelData.js';
import { HERO_IMG, Photo, money } from './ui.jsx';

const FACILITY_PHOTOS = [
  ['breakfast', 'Continental Breakfast', 'Pakistani and Continental breakfast served daily at Marco Polo.'],
  ['gym', 'State-of-Art Gym', 'Cardio machines, free weights and resistance equipment, open early to late.'],
  ['pool', 'Temperature Controlled Swimming Pool', 'Outdoor pool with lounge space, open daily for guests.'],
  ['events', 'Wedding & Event', 'Indoor and outdoor spaces for banquets, receptions and ceremonies.'],
  ['shuttle', 'Airport Shuttle', 'Complimentary transfer to Allama Iqbal International Airport, arranged at the front desk.'],
  ['parking', 'Free Parking & Valet', 'Free private parking on site, with car rental and concierge in the lobby.']
];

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
          <header><h2>More services</h2></header>
          <ul className="plain-list">{HOTEL.facilities.filter(f => f !== 'Airport transfer').map(f => <li key={f}>{f}</li>)}</ul>
          <button className="btn" onClick={() => go('book')}>Make a booking</button>
        </section>
      </div>

      <h2 className="section-title">Facilities</h2>
      <div className="facility-grid">
        {FACILITY_PHOTOS.map(([img, title, text]) => (
          <article className="facility-card" key={img}>
            <img src={`/facilities/${img}.jpg`} alt={title} loading="lazy"
              onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = `/${img}.jpg`; }} />
            <div><h3>{title}</h3><p>{text}</p></div>
          </article>
        ))}
      </div>
    </>
  );
}