import { useEffect, useState } from 'react';
import { replace, useLoaderData, useNavigate, useRevalidator } from 'react-router-dom';

// A loader runs before React Router shows the protected page.
export async function loadAccount({ request }) {
  const res = await fetch('/api/auth/me', {
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    cache: 'no-store',
  });
  if (res.status === 401) return replace('/login');
  if (!res.ok) throw new Error('Unable to check your session.');
  const seconds = Number(res.headers.get('X-Session-Expires-In'));
  return { user: await res.json(), checkAt: Date.now() + (seconds || 60) * 1000 };
}

export function ConnectionError() {
  const { revalidate, state } = useRevalidator();
  return (
    <div role="alert">
      <h1>Connection interrupted</h1>
      <p className="subtitle">We couldn’t check your session. Check your connection and try again.</p>
      <button className="primary" onClick={() => revalidate()} disabled={state !== 'idle'}>Try again</button>
    </div>
  );
}

export default function Account() {
  const { user, checkAt } = useLoaderData();
  const { revalidate } = useRevalidator();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const check = () => revalidate();
    const timer = setTimeout(check, Math.max(0, checkAt - Date.now()));
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
    };
  }, [checkAt, revalidate]);

  async function logout() {
    setPending(true);
    setError('');
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST', signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error();
      navigate('/login', { replace: true, state: { notice: 'You’re signed out.' } });
    } catch {
      setError('We couldn’t sign you out. Check your connection and try again.');
      setPending(false);
    }
  }

  return (
    <>
      <h1>Your account</h1>
      <div className="my-7 flex items-center gap-4 rounded-2xl bg-[#e8f3ed] p-5">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-[#125749] text-xl font-bold text-white">
          {Array.from(user.name)[0].toUpperCase()}
        </span>
        <div className="min-w-0 wrap-anywhere">
          <p className="text-lg font-semibold">{user.name}</p>
          <p className="text-sm text-[#48665d]">{user.email}</p>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={pending} onClick={logout}>
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
    </>
  );
}
