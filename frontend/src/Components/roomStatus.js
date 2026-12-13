// One shared rule for the 6 room statuses (used by Rooms.jsx and PmsStatus.jsx).
export const STATUSES = ['Occupied', 'Vacant', 'Out of Order', 'Dirty', 'Checked in', 'Checked out'];

export const CHIP = {
  Occupied: 'chip-occupied',
  Vacant: 'chip-vacant',
  'Out of Order': 'chip-out-of-order',
  Dirty: 'chip-dirty',
  'Checked in': 'chip-checked-in',
  'Checked out': 'chip-checked-out'
};

/*
  Out of Order  : housekeeping flag = maintenance
  Checked in    : guest is in-house and arrived today
  Occupied      : guest is in-house (arrived earlier)
  Checked out   : a guest left today and the room is still dirty (waiting for housekeeping)
  Dirty         : room is dirty for any other reason
  Vacant        : clean and empty, ready to sell
*/
export function roomStatus(room, reservations, today) {
  const stay = reservations.find(r => r.room === room.no && r.status === 'In-house');
  const left = reservations.find(r => r.room === room.no && r.status === 'Checked-out' && r.checkOut === today);
  let label = 'Vacant';
  if (room.hk === 'maintenance') label = 'Out of Order';
  else if (stay) label = stay.checkIn === today ? 'Checked in' : 'Occupied';
  else if (room.hk === 'dirty' && left) label = 'Checked out';   // guest left today, waiting for cleaning
  return { label, stay, left };
}

// Housekeeping state is shown next to the room status, so an Occupied room can also be Clean or Dirty.
export const HK_LABEL = { clean: 'Clean', dirty: 'Dirty', maintenance: 'Out of order' };
export const HK_CHIP = { clean: 'chip-hk-clean', dirty: 'chip-hk-dirty', maintenance: 'chip-out-of-order' };

// Filter tabs: "Dirty" and "Clean" look at housekeeping, so they include occupied rooms too.
export const FILTERS = ['All', 'Occupied', 'Vacant', 'Out of Order', 'Dirty', 'Clean', 'Checked in', 'Checked out'];
export const matches = (room, label, filter) =>
  filter === 'All' ? true
  : filter === 'Dirty' ? room.hk === 'dirty'
  : filter === 'Clean' ? room.hk === 'clean'
  : label === filter;