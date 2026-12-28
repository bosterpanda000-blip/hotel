// ONE place for hourly rates, service prices, tourism tax and the stay-cost rule.

export const TAX = 0.16;
export const DEFAULT_IN = '14:00';
export const DEFAULT_OUT = '12:00';

// Tourism tax: RM 10 per night for every nationality EXCEPT Malaysian.
export const TOURISM_PER_NIGHT = 10;
export const EXEMPT_NATIONALITY = 'Malaysian';
// The tourism tax is charged only when the nationality is set and is not Malaysian.
export const hasTourismTax = nationality => !!nationality && nationality.trim().toLowerCase() !== EXEMPT_NATIONALITY.toLowerCase();
// Round to 2 decimal places.
export const r2 = n => Math.round(n * 100) / 100;

// Hourly rate per room type (different from the nightly rate). u can change it
export const HOURLY = { Standard: 20, Deluxe: 30, Suite: 55 };

// Extra services. per:day = charged for every day of the stay, per:stay = charged once.
export const SERVICES = {
  breakfast: { label: 'Breakfast', price: 25, per: 'day' },
  lunch: { label: 'Lunch', price: 35, per: 'day' },
  dinner: { label: 'Dinner', price: 45, per: 'day' },
  airport: { label: 'Airport pick & drop', price: 70, per: 'stay' },
  laundry: { label: 'Laundry service', price: 20, per: 'stay' },
  pool: { label: 'Infinity pool', price: 30, per: 'day' },
  spa: { label: 'Spa & wellness', price: 120, per: 'stay' },
  lounge: { label: 'Sunset lounge', price: 60, per: 'stay' }
};

// Meal plans: price is per room, per day (added to the bill).
export const MEAL_PLANS = {
  RO: { name: 'Room only', price: 0 },
  BB: { name: 'Bed & breakfast', price: 25 },
  HB: { name: 'Half board (breakfast + dinner)', price: 55 },
  FB: { name: 'Full board (all meals)', price: 80 }
};

export const dt = (date, time) => new Date(`${date}T${time || '00:00'}:00`);
// Calculate the hourly rate for a room, based on its type or nightly rate.
export const hourlyOf = room => HOURLY[room.type] ?? Math.round((room.rate || 0) / 8);

/*
 Rule: total time = check-out date+time minus check-in date+time.
   every full 24 hours  = 1 night at the nightly rate
  leftover hours       = hours x hourly rate
   if the leftover hours cost as much as a night, they are billed as one more night
 Tourism tax = nights x RM 10, only when the guest's nationality is set and is not Malaysian.
*/
export function calc(r, rate, hourly) {
  // Calculate the total hours of stay, based on check-in and check-out date+time.
  const hours = (dt(r.checkOut, r.checkOutTime || DEFAULT_OUT) - dt(r.checkIn, r.checkInTime || DEFAULT_IN)) / 36e5;
  // If the total hours is not positive,  (invalid stay).
  if (!(hours > 0)) return null;
  // Calculate the number of nights and leftover hours, and the total cost for the stay.
  let nights = Math.floor(hours / 24);
  let extraHours = Math.ceil(hours - nights * 24 - 1e-9);
  if (extraHours * hourly >= rate) { nights += 1; extraHours = 0; }
  // Calculate the total cost for the stay, including the nightly and hourly rates, and the total number of days
  const nightsAmount = nights * rate, extraAmount = extraHours * hourly, roomTotal = nightsAmount + extraAmount;
  const days = Math.max(1, nights + (extraHours ? 1 : 0));
  // Calculate the total cost for the extra services, .
  const services = Object.entries(SERVICES)
    .filter(([k]) => r.services && r.services[k])
    .map(([key, s]) => { const qty = s.per === 'day' ? days : 1; return { key, label: s.label, qty, amount: s.price * qty }; });
  const plan = MEAL_PLANS[r.mealPlan];
  if (plan && plan.price > 0) services.unshift({ key: 'mealplan', label: `Meal plan ${r.mealPlan}`, qty: days, amount: plan.price * days });
  const servicesTotal = services.reduce((a, x) => a + x.amount, 0);
  return {
    hours, nights, extraHours, nightly: rate, hourly, nightsAmount, extraAmount, roomTotal, days, services, servicesTotal,
    subtotal: roomTotal + servicesTotal,
    tourismTax: hasTourismTax(r.nationality) ? nights * TOURISM_PER_NIGHT : 0
  };
}
// Calculate the stay cost for a reservation, given the room nightly rate and hourly rate.
export const stayCost = (r, room) => calc(r, room ? room.rate : 0, room ? hourlyOf(room) : 0)
  || { hours: 0, nights: 0, extraHours: 0, nightly: 0, hourly: 0, nightsAmount: 0, extraAmount: 0, roomTotal: 0, days: 0, services: [], servicesTotal: 0, subtotal: 0, tourismTax: 0 };