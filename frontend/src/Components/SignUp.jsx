import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import AuthLayout from './AuthLayout.jsx';

export default function SignUp({ goSignIn }) {
  const { signup } = useAuth();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));

  const submit = async e => {
    e.preventDefault();
    if (f.password.length < 8) return setError('Password must be at least 8 characters.');
    if (f.password !== f.confirm) return setError('The two passwords do not match.');
    setError(''); setBusy(true);
    try { await signup({ name: f.name, email: f.email, password: f.password }); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="The first account created becomes the admin."
      footer={<>Already have an account? <button className="link" onClick={goSignIn}>Sign in</button></>}
    >
      <form onSubmit={submit} className="auth-form">
        <label>Full name
          <input value={f.name} onChange={e => set('name', e.target.value)} autoComplete="name" required />
        </label>
        <label>Email
          <input type="email" value={f.email} onChange={e => set('email', e.target.value)} autoComplete="email" required />
        </label>
        <label>Password
          <span className="pw">
            <input type={show ? 'text' : 'password'} value={f.password} onChange={e => set('password', e.target.value)} autoComplete="new-password" required />
            <button type="button" className="link" onClick={() => setShow(s => !s)}>{show ? 'Hide' : 'Show'}</button>
          </span>
          <small>At least 8 characters.</small>
        </label>
        <label>Confirm password
          <input type={show ? 'text' : 'password'} value={f.confirm} onChange={e => set('confirm', e.target.value)} autoComplete="new-password" required />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthLayout>
  );
}
