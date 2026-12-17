import { HERO_IMG, Photo } from './ui.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth-art">
        <Photo src={HERO_IMG} label="Pearl Continental Hotel" className="auth-img" />
        <div className="auth-shade" />
        {/* SOHT on top, hotel name in the center, Lincoln at the bottom */}
        <div className="auth-brand">
           <h1 className='auth-left'>Pearl Continental Hotel</h1>
          <img className="auth-logo logo-left" src="/pic 1.jpeg" alt="School of Hospitality and Tourism" />
          
          <img className="auth-logo logo-right" src="/pic 2.jpeg" alt="Lincoln University College" />
        </div>
        <p className="auth-quote">Every key on its hook, every room ready before the guest arrives.</p>
      </aside>
      <main className="auth-panel">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="auth-sub">{subtitle}</p>
          {children}
          <p className="auth-foot">{footer}</p>
        </div>
      </main>
    </div>
  );
}