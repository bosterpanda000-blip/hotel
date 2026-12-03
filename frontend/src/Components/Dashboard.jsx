import { api } from '../api.js';
import { HERO_IMG, Photo, money, todayStr, fmtDate, Empty } from './ui.jsx';

export default function Dashboard({ stats, reservations, reload, notify, go }) {
  const t = todayStr();
  const arriving = reservations.filter(r => r.status === 'Reserved' && r.checkIn === t);
  const leaving = reservations.filter(r => r.status === 'In-house' && r.checkOut === t);

  const act = async (id, status, msg) => {
    try { await api.setStatus(id, status); notify(msg); reload(); }
    catch (e) { notify(e.message, true); }
  };

  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <section className="hero">
        <Photo src={HERO_IMG} label="Pearl Continental Hotel" className="hero-img" />
        <div className="hero-shade" />
        <div className="hero-body">
          <p className="hero-date">{date}</p>
          <h1>{stats ? `${stats.inHouse} of ${stats.total} rooms have guests tonight` : 'Loading today’s picture…'}</h1>
          <div className="meter" role="img" aria-label={`Occupancy ${stats?.occupancy ?? 0} percent`}>
            <div style={{ width: (stats?.occupancy ?? 0) + '%' }} />
          </div>
          <p className="hero-sub">{stats?.occupancy ?? 0}% occupancy</p>
        </div>
      </section>

      <section className="ledger">
        <div><b>{stats?.arrivals ?? '–'}</b><span>arriving today</span></div>
        <div><b>{stats?.departures ?? '–'}</b><span>leaving today</span></div>
        <div><b>{stats?.toClean ?? '–'}</b><span>rooms to clean</span></div>
        <div><b>{stats ? money(stats.revenue) : '–'}</b><span>room revenue, before tax</span></div>
      </section>

      <div className="two-col">
        <section className="panel">
          <header><h2>Arriving today</h2><button className="link" onClick={() => go('book')}>New booking</button></header>
          {arriving.length === 0 ? <Empty title="No arrivals today" hint="Bookings for today will appear here." /> : arriving.map(r => (
            <div className="row" key={r._id}>
              <div><strong>{r.guest}</strong><small>Room {r.room} · until {fmtDate(r.checkOut)}</small></div>
              <button className="btn small" onClick={() => act(r._id, 'In-house', `${r.guest} checked in`)}>Check in</button>
            </div>
          ))}
        </section>
        <section className="panel">
          <header><h2>Leaving today</h2></header>
          {leaving.length === 0 ? <Empty title="No departures today" hint="Guests due to leave today will appear here." /> : leaving.map(r => (
            <div className="row" key={r._id}>
              <div><strong>{r.guest}</strong><small>Room {r.room}</small></div>
              <button className="btn small ghost" onClick={() => act(r._id, 'Checked-out', `${r.guest} checked out`)}>Check out</button>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
