import { useEffect, useState } from 'react';
import { Link, Outlet, replace, useLoaderData, useNavigate, useOutletContext, useRevalidator } from 'react-router-dom';
import { Brand } from './AccountLayout.jsx';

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
    <div role="alert" className="mx-auto max-w-md p-6">
      <h1>Connection interrupted</h1>
      <p className="my-4">We couldn’t load this page. Check your connection and try again.</p>
      <button className="rounded-xl bg-[#125749] px-5 py-3 text-white" onClick={() => revalidate()} disabled={state !== 'idle'}>Try again</button>
    </div>
  );
}

export function SignedInLayout() {
  const { user, checkAt } = useLoaderData();
  const { revalidate } = useRevalidator();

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

  return (
    <div className="workspace min-h-dvh bg-[#f6f8f3]">
      <header className="bg-[#103f38] text-white">
        <nav aria-label="Main" className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-10 sm:py-4">
          <Link to="/groups" aria-label="My groups" className="flex min-h-11 items-center"><Brand /></Link>
          <Link to="/account" className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 p-1.5 text-sm font-semibold hover:bg-white/20 min-[375px]:pr-3 sm:pr-4">
            <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-[#d4f891] text-[#103f38]">
              {Array.from(user.name)[0].toUpperCase()}
            </span>
            <span className="sr-only min-[375px]:not-sr-only">Account</span>
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-10 sm:py-14">
        <Outlet context={user} />
      </main>
    </div>
  );
}

export function BackToGroups() {
  return <Link className="mb-6 inline-block font-semibold text-[#126553] hover:underline" to="/groups">← My groups</Link>;
}

export default function Account() {
  const user = useOutletContext();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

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
    <div className="mx-auto max-w-md">
      <BackToGroups />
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
    </div>
  );
}
