import { useState } from 'react';
import { api } from '../api.js';
import { Photo, roomPhoto, money, todayStr, fmtDate } from './ui.jsx';
import { CHIP, HK_LABEL, HK_CHIP, FILTERS, matches, roomStatus } from './roomStatus.js';

const HK = [['clean', 'Clean'], ['dirty', 'Dirty'], ['maintenance', 'Out of order']];

function note(room, st, reservations) {
  const out = st.stay ? `out ${fmtDate(st.stay.checkOut)} ${st.stay.checkOutTime || ''}` : '';
  switch (st.label) {
    case 'Occupied': return `${st.stay.guest} · ${out}`;
    case 'Checked in': return `${st.stay.guest} checked in today · ${out}`;
    case 'Checked out': return `${st.left.guest} checked out today · needs cleaning`;
    case 'Dirty': return 'Needs cleaning';
    case 'Out of Order': return 'Not bookable';
        case 'Out of Order': return 'Not bookable';
    default: {
      const next = reservations
        .filter(r => r.room === room.no && r.status === 'Reserved' && r.checkIn >= todayStr())
        .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0];
      const base = room.hk === 'dirty' ? 'Needs cleaning' : 'Ready';
      return next ? `${base} · Next: ${next.guest}, ${fmtDate(next.checkIn)}` : `${base} · no upcoming booking`;
    }
  }
}

export default function Rooms({ rooms, reservations, reload, notify }) {
  const [filter, setFilter] = useState('All');
  const t = todayStr();

  const setHk = async (room, hk) => {
    if (room.hk === hk) return;
    try { await api.setHousekeeping(room.no, hk); notify(`Room ${room.no} marked ${hk === 'maintenance' ? 'out of order' : hk}`); reload(); }
    catch (e) { notify(e.message, true); }
  };

  const withState = rooms.map(room => ({ room, st: roomStatus(room, reservations, t) }));
  const count = s => withState.filter(x => matches(x.room, x.st.label, s)).length;
  const shown = withState.filter(x => matches(x.room, x.st.label, filter));
  const types = [...new Set(rooms.map(r => r.type))];

  return (
    <>
      <div className="page-head"><h1>Rooms</h1><p>Room status, housekeeping and who is staying where.</p></div>

      <div className="tabs" style={{ marginBottom: 20 }}>
        {FILTERS.map(s => (
          <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>
            {s}<i>{s === 'All' ? rooms.length : count(s)}</i>
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="muted">No rooms with this status.</p>}
      {types.map(type => {
        const list = shown.filter(x => x.room.type === type);
        if (!list.length) return null;
        return (
          <section key={type} className="room-group">
            <h2>{type} <small>{money(rooms.find(r => r.type === type).rate)} per night</small></h2>
            <div className="key-grid">
              {list.map(({ room, st }) => (
                <article className={'key-tag state-' + st.label.toLowerCase().replace(/\s+/g, '-')} key={room._id}>
                  <Photo src={roomPhoto(room.type, room.no)} label={room.no} className="tag-photo" />
                  <div className="tag-hole" />
                  <div className="tag-body">
                    <div className="tag-top"><span className="tag-no">{room.no}</span><span className="chips"><span className={'chip ' + CHIP[st.label]}>{st.label}</span>{st.label !== 'Out of Order' && <span className={'chip ' + HK_CHIP[room.hk]}>{HK_LABEL[room.hk]}</span>}</span></div>
                    <p className="tag-note">{note(room, st, reservations)}</p>
                    <div className="seg" role="group" aria-label={`Housekeeping for room ${room.no}`}>
                      {HK.map(([v, l]) => (
                        <button key={v} className={room.hk === v ? 'on' : ''} onClick={() => setHk(room, v)}>{l}</button>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}