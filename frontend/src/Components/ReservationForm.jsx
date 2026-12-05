// Digital reservation form: a Google Form (embedded) whose answers land in a Google Sheet.
// Put the links in frontend/.env:
//   VITE_GOOGLE_FORM_URL=https://docs.google.com/forms/d/e/XXXX/viewform?embedded=true
//   VITE_GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/XXXX/edit
const FORM = import.meta.env.VITE_GOOGLE_FORM_URL;
const SHEET = import.meta.env.VITE_GOOGLE_SHEET_URL;

const FIELDS = ['Guest full name', 'Phone number', 'Email', 'Check-in date', 'Check-out date', 'Number of adults / children',
  'Room type (Standard / Deluxe / Suite)', 'Meal plan (RO / BB / HB / FB)', 'Special requests', 'Arrival time'];

export default function ReservationForm() {
  return (
    <>
      <div className="page-head"><h1>Digital Reservation Form</h1><p>Guests fill in a Google Form; every answer is saved in a linked Google Sheet.</p></div>
      {FORM ? (
        <>
          <div className="panel form-frame"><iframe src={FORM} title="Reservation form" loading="lazy">Loading…</iframe></div>
          {SHEET && <p style={{ marginTop: 14 }}><a className="btn ghost" href={SHEET} target="_blank" rel="noreferrer">Open the Google Sheet (responses)</a></p>}
        </>
      ) : (
        <div className="panel">
          <p>Configure <code>VITE_GOOGLE_FORM_URL</code> in <code>frontend/.env</code> to embed the reservation form.</p>
          <ul>
            {FIELDS.map((field) => <li key={field}>{field}</li>)}
          </ul>
        </div>
      )}
    </>
  );
}