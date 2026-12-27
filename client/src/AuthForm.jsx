import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

function Icon({ name }) {
  const shapes = {
    name: <><circle cx="12" cy="7.5" r="4" /><path d="M4 21v-2a8 6 0 0 1 16 0v2" /></>,
    email: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
    password: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v2" /></>,
    show: <><path d="M2 12Q12 -3 22 12Q12 27 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    hide: <path d="m3 3 18 18M9 5.5Q16 3 22 12l-3 3.5M6 7Q3 10 2 12q7 10 15 5M10 10q-2 5 4 4" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  };
  return (
    <svg className="size-5 shrink-0" aria-hidden="true" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {shapes[name]}
    </svg>
  );
}

export default function AuthForm({ registering = false }) {
  const navigate = useNavigate();
  const { state, hash } = useLocation();
  const invite = hash.startsWith('#invite=') ? hash : '';
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setPending(true);
    try {
      const action = registering ? 'register' : 'login';
      const res = await fetch('/api/auth/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Please try again.');
        return;
      }
      if (registering) {
        navigate('/login' + invite, {
          replace: true,
          state: { email: data.email, notice: 'Account created. Sign in to continue.' },
        });
      } else {
        await navigate(invite ? '/invite' + invite : '/groups', { replace: true });
      }
    } catch {
      setError('Couldn’t reach the server. Check your connection and try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
      <p className="subtitle">
        {invite ? 'Your group invitation will open after sign-in.'
          : registering ? 'Get started with your name and email.' : 'Sign in to manage your shared expenses.'}
      </p>
      {!error && state?.notice && <p role="status" className="notice">{state.notice}</p>}
      <form method="post" onSubmit={submit} className="space-y-5" aria-busy={pending}>
        {registering && (
          <div>
            <label htmlFor="name">Your name</label>
            <div className="field">
              <Icon name="name" />
              <input name="name" id="name" autoComplete="name" placeholder="Full name" maxLength={100} required />
            </div>
          </div>
        )}
        <div>
          <label htmlFor="email">Email address</label>
          <div className="field">
            <Icon name="email" />
            <input type="email" name="email" id="email" autoComplete="email" placeholder="you@example.com"
              defaultValue={state?.email} maxLength={254} required />
          </div>
        </div>
        <div>
          <label htmlFor="password">Password</label>
          <div className="field">
            <Icon name="password" />
            <input type={visible ? 'text' : 'password'} name="password" id="password"
              autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : undefined} required
              placeholder={registering ? 'At least 8 characters' : 'Enter your password'} />
            <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)} className="grid size-11 shrink-0 cursor-pointer place-items-center hover:text-emerald-900">
              <Icon name={visible ? 'hide' : 'show'} />
            </button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={pending} type="submit">
          {registering ? (pending ? 'Creating account…' : 'Create account') : (pending ? 'Signing in…' : 'Sign in')}
          {!pending && <Icon name="arrow" />}
        </button>
      </form>
      <p className="mt-7 text-center text-[15px] text-[#556965]">
        {registering ? 'Already have an account? ' : 'New here? '}
        <Link className="font-semibold text-[#126553] underline underline-offset-4" to={(registering ? '/login' : '/register') + invite}>
          {registering ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </>
  );
}
