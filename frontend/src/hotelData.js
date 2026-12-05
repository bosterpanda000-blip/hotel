// Static content for the "document" pages (profile, front office, guest journey).
export const HOTEL = {
  name: 'Pearl Continental Hotel',
  stars: 5,
  tagline: 'A full-service luxury hotel for business and leisure guests.',
  checkIn: '14:00',
  checkOut: '12:00',
  facilities: ['24-hour front desk', 'Restaurant & room service', 'Free Wi-Fi', 'Conference room', 'Spa', 'Airport transfer']
};

export const ROOM_INFO = {
  Standard: 'Comfortable room with work desk – ideal for solo business guests.',
  Deluxe: 'Larger room with seating area – for couples and small families.',
  Suite: 'Separate lounge and bedroom with premium amenities – for VIPs and long stays.'
};

export const TARGET_GUESTS = [
  ['Business travellers', 'Fast check-in, Wi-Fi, quiet floors and late check-out on request.'],
  ['Families', 'Connecting rooms, extra beds and family meal plans.'],
  ['Corporate groups & events', 'Block bookings, meeting space and one master folio.'],
  ['Leisure guests', 'Weekend packages and peak-season (wedding / holiday) rates.']
];

export const ORG = {
  title: 'Front Office Manager',
  kids: [
    { title: 'Assistant Front Office Manager', kids: [
      { title: 'Reception Supervisor', kids: ['Receptionists (Front Desk Agents)', 'Cashier'] },
      { title: 'Reservations Supervisor', kids: ['Reservation Agents'] },
      { title: 'Guest Services (Concierge)', kids: ['Bell Captain', 'Bellboys', 'Doorman'] }
    ] },
    { title: 'Night Auditor', kids: ['Night Receptionist'] }
  ]
};

export const ROLES = [
  ['Front Office Manager', 'Runs the department, sets targets, handles VIP guests and serious complaints, reviews daily reports.'],
  ['Receptionist', 'Check-in and check-out, room assignment, key cards, posting charges, taking payments.'],
  ['Reservations Agent', 'Takes bookings (phone, email, online form), confirms availability and rates, keeps the booking sheet up to date.'],
  ['Concierge / Bell Captain', 'Luggage, transport, local information, guest requests and wake-up calls.'],
  ['Cashier', 'Collects payments, issues receipts, balances the cash drawer each shift.'],
  ['Night Auditor', 'Closes the day: checks postings, finds variances, runs the daily reports, rolls the date.']
];

export const LINKS = [
  ['Housekeeping', 'Front desk tells housekeeping about arrivals/departures; housekeeping reports clean, dirty or out-of-order rooms back.'],
  ['Food & Beverage', 'Restaurant and room-service bills are posted to the guest folio; front desk passes on meal plans and special diets.'],
  ['Accounts', 'Receives folios, night-audit reports and city-ledger (company) billing.'],
  ['Sales & Marketing', 'Sends group and corporate bookings; front office feeds back occupancy and rates.'],
  ['Engineering', 'Repairs faults; rooms are blocked as Out of Order until fixed.'],
  ['Security', 'Lost-and-found, incident reports, safe-deposit boxes and key control.']
];

export const JOURNEY = [
  { id: 'pre', name: 'Pre-arrival', owner: 'Reservations', steps: [
    'Guest books by phone, email or the online reservation form.',
    'Agent checks availability and quotes the rate and meal plan.',
    'Booking is entered in the PMS and a confirmation is sent.',
    'Special requests (late arrival, extra bed, airport pick-up) are noted.',
    'Day before arrival: reconfirm and pre-assign a clean room.'
  ], pms: 'Reservation created with status “Reserved”.' },
  { id: 'arrival', name: 'Arrival & check-in', owner: 'Front desk', steps: [
    'Welcome the guest; bell staff take the luggage.',
    'Find the reservation, verify ID and booking details.',
    'Confirm rate, nights and payment method; take a deposit if needed.',
    'Guest signs the registration card; issue the room key.',
    'Explain breakfast time, Wi-Fi and facilities; escort to the room.'
  ], pms: 'Status “Reserved” → “In-house”; room shows Occupied.' },
  { id: 'stay', name: 'During the stay', owner: 'Front desk / Concierge', steps: [
    'Post room, restaurant, minibar, laundry and spa charges to the folio.',
    'Answer requests (wake-up call, taxi, extra towels) and log them.',
    'Handle complaints quickly and inform the duty manager.',
    'Night audit checks postings and closes each day.'
  ], pms: 'Charges added to the guest folio every day.' },
  { id: 'out', name: 'Departure & check-out', owner: 'Front desk / Cashier', steps: [
    'Call for luggage and check the minibar with housekeeping.',
    'Print the folio and review every line with the guest.',
    'Settle the balance by cash, card or company billing.',
    'Collect the key, issue the receipt and thank the guest.'
  ], pms: 'Status “In-house” → “Checked-out”; room becomes Dirty for housekeeping.' },
  { id: 'post', name: 'Post-stay', owner: 'Guest relations', steps: [
    'Send a thank-you message and a short feedback form.',
    'Answer any billing questions or lost-property enquiries.',
    'Save guest preferences in the profile for the next visit.',
    'Review feedback and share it with the departments.'
  ], pms: 'Guest history kept for repeat bookings and loyalty offers.' }
];