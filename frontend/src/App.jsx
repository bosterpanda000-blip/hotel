import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './auth.jsx';
import SignIn from './Components/SignIn.jsx';
import SignUp from './Components/SignUp.jsx';
import Dashboard from './Components/Dashboard.jsx';
import Rooms from './Components/Rooms.jsx';
import Reservations from './Components/Reservations.jsx';
import Booking from './Components/Booking.jsx';
import BillModal from './Components/BillModal.jsx';
// requirement pages
import HotelProfile from './Components/HotelProfile.jsx';
import FrontOffice from './Components/FrontOffice.jsx';
import GuestJourney from './Components/GuestJourney.jsx';
import GuestHistory from './Components/guestHistory.jsx';
import PmsStatus from './Components/PmsStatus.jsx';
import GuestFolio from './Components/GuestFolio.jsx';
import NightAudit from './Components/NightAudit.jsx';
import RoomTariff from './Components/RoomTariff.jsx';
import CrisisChallenge from './Components/CrisisChallenge.jsx';

import './App.css';
import './Pages.css';

// [id, label, component] — grouped for the sidebar
const GROUPS = [
  ['Front desk', [
    ['dashboard', 'Today', Dashboard],
    ['rooms', 'Rooms', Rooms],
    ['reservations', 'Reservations', Reservations],
    ['book', 'New booking', Booking]
  ]],
  ['Hotel', [
    ['home', 'Home / Profile', HotelProfile],
    ['frontoffice', 'Front Office', FrontOffice],
    ['journey', 'Guest Journey', GuestJourney],
    ['history', 'Guest History', GuestHistory]
  ]],
  ['Operations', [
    ['pms', 'PMS & Room Status', PmsStatus],
    ['folio', 'Guest Folio', GuestFolio],
    ['audit', 'Night Audit', NightAudit],
    ['tariff', 'Tariff & Rates', RoomTariff],
    ['crisis', 'Crisis Challenge', CrisisChallenge]
  ]]
];
const VIEWS = Object.fromEntries(GROUPS.flatMap(([, items]) => items).map(([id, , C]) => [id, C]));

export default function App() {
  const [view, setView] = useState('dashboard');
  const [rooms, setRooms] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [stats, setStats] = useState(null);
  const [offline, setOffline] = useState(false);
  const [toast, setToast] = useState(null);
  const [billId, setBillId] = useState(null);
  const { user, loading, signout } = useAuth();
  const [authView, setAuthView] = useState('signin');
  const timer = useRef();
const [folioId, setFolioId] = useState('');   // guest chosen from Guest History
const openFolio = id => { setFolioId(id); setView('folio'); };


  const [openMenu, setOpenMenu] = useState(null);
  const navRef = useRef(null);

  // close the dropdown on an outside tap or the Escape key
  useEffect(() => {
    const close = e => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !navRef.current?.contains(e.target)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, []);

  // show every table with headings as one card per row: copy each column heading onto its cells
  useEffect(() => {
    const label = () => document.querySelectorAll('.main table').forEach(table => {
      const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent);
      if (!heads.length) return;
      table.classList.add('cards');
      table.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((td, i) => {
        if (td.colSpan === 1) td.dataset.label = heads[i] || '';
      }));
    });
    label();
    const watcher = new MutationObserver(label);
    watcher.observe(document.body, { childList: true, subtree: true });
    return () => watcher.disconnect();
  }, []);

  const reload = useCallback(async () => {
    try {
      const [r, res, s] = await Promise.all([api.rooms(), api.reservations(), api.stats()]);
      setRooms(Array.isArray(r) ? r : (r.rooms ?? r.data ?? []));
      setReservations(Array.isArray(res) ? res : (res.reservations ?? res.data ?? []));
      setStats(s);
      setOffline(false);
    } catch (e) {
      setOffline(true);
      console.error('API error:', e);
    }
  }, []);

  // load data once the user is signed in (and again after a new sign-in)
  useEffect(() => { if (user) reload(); }, [user, reload]);

  if (loading) return <p className="splash">Loading…</p>;
  if (!user) {
    return authView === 'signin'
      ? <SignIn goSignUp={() => setAuthView('signup')} />
      : <SignUp goSignIn={() => setAuthView('signin')} />;
  }

  const notify = (msg, isError = false) => {
    setToast({ msg, isError });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3500);
  };
  const shared = {
  rooms, reservations, stats, reload, notify,
  go: setView, openBill: setBillId,
  openFolio, initialId: folioId
};
  const View = VIEWS[view];

  


  return (
    <div className="shell-top">
      <header className="topbar">
        <div className="top-brand">
          <span aria-label="5 star hotel">★★★★★</span>
          <b>Pearl Continental</b>
        </div>
        <nav className="top-menu" ref={navRef}>
          {GROUPS.map(([label, items]) => (
            <div key={label} className="menu" onMouseEnter={() => setOpenMenu(label)} onMouseLeave={() => setOpenMenu(null)}>
              <button className={'menu-title' + (items.some(([id]) => id === view) ? ' on' : '')} aria-expanded={openMenu === label}
                onClick={() => setOpenMenu(label)}>{label} ▾</button>
              {openMenu === label && (
                <div className="menu-list">
                  {items.map(([id, name]) => (
                    <button key={id} className={view === id ? 'on' : ''} onClick={() => { if (id !== 'folio') setFolioId(''); setView(id); setOpenMenu(null); }}>{name}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="top-user">
          <span><b>{user.name}</b><small>{user.role}</small></span>
          <button onClick={signout}>Sign out</button>
        </div>
      </header>

      <main className="main">
        {offline && (
          <div className="banner">
            Can’t reach the server. Start the backend (<code>node index.js</code>) and make sure MongoDB is running, then <button className="link" onClick={reload}>try again</button>.
          </div>
        )}
        <View {...shared} />
      </main>

      {billId && <BillModal id={billId} close={() => setBillId(null)}  reload={reload}/>}
      {toast && <div className={'toast' + (toast.isError ? ' bad' : '')} role="status">{toast.msg}</div>}
    </div>
  );
}