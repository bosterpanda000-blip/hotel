import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './auth.jsx';
import SignIn from './Components/SignIn.jsx';
import SignUp from './Components/SignUp.jsx';
import Dashboard from './Components/Dashboard.jsx';
import Rooms from './Components/Rooms.jsx';
import Reservations from './Components/Reservations.jsx';
import Booking from './Components/Booking.jsx';
import BillModal from './Components/BillModal.jsx';
import './App.css';

const NAV = [
  ['dashboard', 'Today'],
  ['rooms', 'Rooms'],
  ['reservations', 'Reservations'],
  ['book', 'New booking']
];

export default function App() {
  const [view, setView] = useState('dashboard');
  const [rooms, setRooms] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [stats, setStats] = useState(null);
  const [offline, setOffline] = useState(false);
  const [toast, setToast] = useState(null);
  const [billId, setBillId] = useState(null);
 const{user}= useAuth();
 const [authView, setAuthView] = useState('signin');

 
  const reload = useCallback(async () => {
    try {
      const [r, res, s] = await Promise.all([api.rooms(), api.reservations(), api.stats()]);
      console.log('API result:', r, res, s)
     setRooms(Array.isArray(r) ? r : (r.rooms??r.data??[])); 
     setReservations(Array.isArray(res) ? res : (res.reservations??res.data??[]));
      setStats(s);
       setOffline(false);
    } catch (e) {
      setOffline(true);
      console.error('API error:', e);
    }
    
  }, []);

  useEffect(() => { reload(); }, [reload]); 
 if (!user) {
    return authView === 'signin' ? <SignIn goSignUp={() => setAuthView('signup')} /> : <SignUp goSignIn={() => setAuthView('signin')} />;
  }
  const notify = (msg, isError = false) => {
    setToast({ msg, isError });
    clearTimeout(notify.t);
    notify.t = setTimeout(() => setToast(null), 3500);
  };

  const shared = { rooms, reservations, stats, reload, notify, go: setView, openBill: setBillId };

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><span className="brand-mark" aria-hidden="true" /><b>Pearl Continental Hotel</b><small>Front desk</small></div>
        <nav>
          {NAV.map(([id, label]) => (
            <button key={id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>{label}</button>
          ))}
        </nav>
      </aside>

      <main className="main">
        {offline && (
          <div className="banner">
            Can’t reach the server. Start the backend (<code>node index.js</code>) and make sure MongoDB is running, then <button className="link" onClick={reload}>try again</button>.
          </div>
        )}
        {view === 'dashboard' && <Dashboard {...shared} />}
        {view === 'rooms' && <Rooms {...shared} />}
        {view === 'reservations' && <Reservations {...shared} />}
        {view === 'book' && <Booking {...shared} />}
      </main>

      {billId && <BillModal id={billId} close={() => setBillId(null)} />}
      {toast && <div className={'toast' + (toast.isError ? ' bad' : '')} role="status">{toast.msg}</div>}
    </div>
  );
}
