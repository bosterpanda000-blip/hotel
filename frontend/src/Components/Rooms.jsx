import { api } from '../api.js';
import { Photo, roomPhoto, money, todayStr, fmtDate, StatusChip } from './ui.jsx';

const HK = [['clean', 'Clean'], ['dirty', 'Dirty'], ['maintenance', 'Out of order']];

function roomState(room, reservations) {
  const inHouse = reservations.find(r => r.room === room.no && r.status === 'In-house');
  if (inHouse) return { label: 'Occupied', note: `${inHouse.guest} · out ${fmtDate(inHouse.checkOut)}` };
  if (room.hk === 'maintenance') return { label: 'Out of order', note: 'Not bookable' };
  const next = reservations
    .filter(r => r.room === room.no && r.status === 'Reserved' && r.checkIn >= todayStr())
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0];
  const note = next ? `Next: ${next.guest}, ${fmtDate(next.checkIn)}` : 'No upcoming booking';
  return { label: room.hk === 'dirty' ? 'Needs cleaning' : 'Ready', note };
}

export default function Rooms({ rooms, reservations, reload, notify }) {
  const setHk = async (room, hk) => {
    if (room.hk === hk) return;
    try { await api.setHousekeeping(room.no, hk); notify(`Room ${room.no} marked ${hk === 'maintenance' ? 'out of order' : hk}`); reload(); }
    catch (e) { notify(e.message, true); }
  };

  const types = [...new Set(rooms.map(r => r.type))];

  return (
    <>
      <div className="page-head"><h1>Rooms</h1><p>Housekeeping status and who is staying where.</p></div>
      {types.map(type => (
        <section key={type} className="room-group">
          <h2>{type} <small>{money(rooms.find(r => r.type === type).rate)} per night</small></h2>
          <div className="key-grid">
            {rooms.filter(r => r.type === type).map(room => {
              const st = roomState(room, reservations);
              return (
                <article className={'key-tag state-' + st.label.toLowerCase().replace(/\s+/g, '-')} key={room._id}>
                  <Photo src={roomPhoto(room.type, room.no)} label={room.no} className="tag-photo" />
                  <div className="tag-hole" />
                  <div className="tag-body">
                    <div className="tag-top"><span className="tag-no">{room.no}</span><StatusChip status={st.label} /></div>
                    <p className="tag-note">{st.note}</p>
                    <div className="seg" role="group" aria-label={`Housekeeping for room ${room.no}`}>
                      {HK.map(([v, l]) => (
                        <button key={v} className={room.hk === v ? 'on' : ''} onClick={() => setHk(room, v)}>{l}</button>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
