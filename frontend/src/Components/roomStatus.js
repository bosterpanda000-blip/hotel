// One shared rule for the 6 room statuses 
export const STATUSES = ['Occupied', 'Vacant', 'Out of Order', 'Dirty', 'Checked in', 'Checked out'];

export const CHIP = {
  Occupied: 'chip-occupied',
  Vacant: 'chip-vacant',
  'Out of Order': 'chip-out-of-order',
  Dirty: 'chip-dirty',
  'Checked in': 'chip-checked-in',
  'Checked out': 'chip-checked-out'
};


export function roomStatus(room, reservations, today) {
  const stay = reservations.find(r => r.room === room.no && r.status === 'In-house');
  const left = reservations.find(r => r.room === room.no && r.status === 'Checked-out' && r.checkOut === today);
  let label = 'Vacant';
  if (room.hk === 'maintenance') label = 'Out of Order';
  else if (stay) label = stay.checkIn === today ? 'Checked in' : 'Occupied';
  else if (room.hk === 'dirty') label = left ? 'Checked out' : 'Dirty';
  return { label, stay, left };
}