import { useState } from 'react';

export const money = n => 'RM ' + Number(n || 0).toLocaleString('en-MY', { maximumFractionDigits: 2 });
export const todayStr = () => new Date().toLocaleDateString('en-CA');
export const addDays = (s, n) => {
  const d = new Date(s + 'T00:00');
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA');
};
export const fmtDate = s =>
  new Date(s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const nightsBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

// Photos are loaded from Unsplash. If a photo can't load (offline etc.) a patterned fallback is shown.
const q = '?auto=format&fit=crop&w=900&q=70';
export const HERO_IMG = 'https://images.unsplash.com/photo-1566073771259-6a8506099945' + '?auto=format&fit=crop&w=1800&q=70';
const PHOTOS = {
  Standard: ['photo-1631049307264-da0ec9d70304', 'photo-1618773928121-c32242e63f39'],
  Deluxe: ['photo-1590490360182-c33d57733427', 'photo-1582719478250-c89cae4dc85b'],
  Suite: ['photo-1611892440504-42a792e24d32', 'photo-1566073771259-6a8506099945']
};
export const roomPhoto = (type, no) => {
  const list = PHOTOS[type] || PHOTOS.Standard;
  return 'https://images.unsplash.com/' + list[Number(no) % list.length] + q;
};

export function Photo({ src, label, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return <div className={'photo photo-fallback ' + className} aria-hidden="true"><span>{label}</span></div>;
  }
  return <img className={'photo ' + className} src={src} alt="" loading="lazy" onError={() => setFailed(true)} />;
}

export function StatusChip({ status }) {
  return <span className={'chip chip-' + status.toLowerCase().replace(/\s+/g, '-')}>{status}</span>;
}

export function Empty({ title, hint }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      <p>{hint}</p>
    </div>
  );
}
