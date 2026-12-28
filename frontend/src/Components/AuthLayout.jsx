import { HERO_IMG, Photo } from './ui.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="lux-auth">
      <Photo src={HERO_IMG} label="Pearl Continental Hotel" className="lux-bg" />
      <header className="lux-head">
        <span>★★★★★</span>
        <h1>Pearl Continental Hotel</h1>
        <p>Every key on its hook, every room ready before the guest arrives.</p>
      </header>
      <main className="lux-card">
        <h2>{title}</h2>
        <p className="auth-sub">{subtitle}</p>
        {children}
        <p className="auth-foot">{footer}</p>
      </main>
      <div className="lux-logos">
        <img src="/pic 1.jpeg" alt="School of Hospitality and Tourism" />
        <img src="/pic 2.jpeg" alt="Lincoln University College" />
      </div>
    </div>
  );
}