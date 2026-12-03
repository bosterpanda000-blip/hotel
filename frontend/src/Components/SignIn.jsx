import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import AuthLayout from './AuthLayout.jsx';

export default function SignIn({ goSignUp }) {
  const { signin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await signin(email, password); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Use your staff account to open the front desk."
      footer={<>New to the team? <button className="link" onClick={goSignUp}>Create an account</button></>}
    >
      <form onSubmit={submit} className="auth-form">
        <label>Email
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label>Password
          <span className="pw">
            <input type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
            <button type="button" className="link" onClick={() => setShow(s => !s)}>{show ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthLayout>
  );
}
