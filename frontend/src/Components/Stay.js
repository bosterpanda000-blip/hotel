// Same rule as pricing.js (keep both in sync).
const DEFAULT_IN = '14:00';
const DEFAULT_OUT = '12:00';
const EXEMPT_NATIONALITY = 'malaysian';

const dt = (d, t) => new Date(`${d}T${t}:00`);
const hasTourismTax = n => !!n && n.trim().toLowerCase() !== EXEMPT_NATIONALITY;

// tourismPerNight = 10 (from /pricing). Nationality is read from f.nationality,
// so Malaysian guests (or an empty nationality) are charged 0 automatically.
export function calcStay(f, rate, hourly, svc, tourismPerNight = 0, mealPlans = {}) {
  const hours = (dt(f.checkOut, f.checkOutTime || DEFAULT_OUT) - dt(f.checkIn, f.checkInTime || DEFAULT_IN)) / 36e5;
  if (!(hours > 0)) return null;
  let nights = Math.floor(hours / 24);
  let extraHours = Math.ceil(hours - nights * 24 - 1e-9);
  if (extraHours * hourly >= rate) { nights += 1; extraHours = 0; }
  const days = Math.max(1, nights + (extraHours ? 1 : 0));
  const services = Object.entries(svc || {})
    .filter(([k]) => f.services && f.services[k])
    .map(([k, s]) => { const qty = s.per === 'day' ? days : 1; return { label: s.label, qty, amount: s.price * qty }; });
  const plan = mealPlans[f.mealPlan];
  if (plan && plan.price > 0) services.unshift({ label: `Meal plan ${f.mealPlan}`, qty: days, amount: plan.price * days });
  const roomTotal = nights * rate + extraHours * hourly;
  const subtotal = roomTotal + services.reduce((a, x) => a + x.amount, 0);
  const tourismTax = hasTourismTax(f.nationality) ? nights * tourismPerNight : 0;
  // `tourism` kept as an alias so existing code using it keeps working.
  return { hours, nights, extraHours, hourly, roomTotal, services, subtotal, tourismTax, tourism: tourismTax };
}