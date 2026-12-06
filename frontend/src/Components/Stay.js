// Same rule as pricing.js (keep both in sync).
const dt = (d, t) => new Date(`${d}T${t}:00`);

export function calcStay(f, rate, hourly, svc, tourismPerNight = 0, mealPlans = {}) {
  const hours = (dt(f.checkOut, f.checkOutTime) - dt(f.checkIn, f.checkInTime)) / 36e5;
  if (!(hours > 0)) return null;
  let nights = Math.floor(hours / 24);
  let extraHours = Math.ceil(hours - nights * 24 - 1e-9);
  if (extraHours * hourly >= rate) { nights += 1; extraHours = 0; }
  const days = Math.max(1, nights + (extraHours ? 1 : 0));
  const services = Object.entries(svc || {})
    .filter(([k]) => f.services[k])
    .map(([k, s]) => { const qty = s.per === 'day' ? days : 1; return { label: s.label, qty, amount: s.price * qty }; });
  const plan = mealPlans[f.mealPlan];
  if (plan && plan.price > 0) services.unshift({ label: `Meal plan ${f.mealPlan}`, qty: days, amount: plan.price * days });
  const roomTotal = nights * rate + extraHours * hourly;
  const subtotal = roomTotal + services.reduce((a, x) => a + x.amount, 0);
  return { hours, nights, extraHours, hourly, roomTotal, services, subtotal, tourism: nights * tourismPerNight };
}