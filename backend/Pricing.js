//  ONE place for hourly rates, service prices and the stay-cost rule.
export const TAX = 0.16;
export const DEFAULT_IN = '14:00';
export const DEFAULT_OUT = '12:00';

// Hourly rate per room type (different from the nightly rate). Change these numbers freely.
export const HOURLY = { Standard: 1200, Deluxe: 1800, Suite: 3200 };

// Extra services. per:'day' = charged for every day of the stay, per:'stay' = charged once.
export const SERVICES = {
  breakfast: { label: 'Breakfast', price: 1500, per: 'day' },
  lunch: { label: 'Lunch', price: 2000, per: 'day' },
  dinner: { label: 'Dinner', price: 2500, per: 'day' },
  airport: { label: 'Airport pick & drop', price: 4000, per: 'stay' },
  laundry: { label: 'Laundry service', price: 1200, per: 'stay' }
};

export const dt = (date, time) => new Date(`${date}T${time || '00:00'}:00`);
export const hourlyOf = room => HOURLY[room.type] ?? Math.round((room.rate || 0) / 8);

/*
 Rule: total time = check-out date+time minus check-in date+time.
  - every full 24 hours  = 1 night at the nightly rate
  - leftover hours       = hours x hourly rate
  - if the leftover hours cost as much as a night, they are billed as one more night
 So 14:00 -> 12:00 next day (22 h) = 1 night; a 5-hour stay = 5 x hourly rate.
*/
export function calc(r, rate, hourly) {
  const hours = (dt(r.checkOut, r.checkOutTime || DEFAULT_OUT) - dt(r.checkIn, r.checkInTime || DEFAULT_IN)) / 36e5;
  if (!(hours > 0)) return null;
  let nights = Math.floor(hours / 24);
  let extraHours = Math.ceil(hours - nights * 24 - 1e-9);
  if (extraHours * hourly >= rate) { nights += 1; extraHours = 0; }
  const nightsAmount = nights * rate, extraAmount = extraHours * hourly, roomTotal = nightsAmount + extraAmount;
  const days = Math.max(1, nights + (extraHours ? 1 : 0));
  const services = Object.entries(SERVICES)
    .filter(([k]) => r.services && r.services[k])
    .map(([key, s]) => { const qty = s.per === 'day' ? days : 1; return { key, label: s.label, qty, amount: s.price * qty }; });
  const servicesTotal = services.reduce((a, x) => a + x.amount, 0);
  return { hours, nights, extraHours, nightly: rate, hourly, nightsAmount, extraAmount, roomTotal, days, services, servicesTotal, subtotal: roomTotal + servicesTotal };
}

export const stayCost = (r, room) => calc(r, room ? room.rate : 0, room ? hourlyOf(room) : 0)
  || { hours: 0, nights: 0, extraHours: 0, nightly: 0, hourly: 0, nightsAmount: 0, extraAmount: 0, roomTotal: 0, days: 0, services: [], servicesTotal: 0, subtotal: 0 };