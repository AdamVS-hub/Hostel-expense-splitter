import { useEffect, useState } from 'react';

export default function Home() {
  const [status, setStatus] = useState('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    async function checkServer() {
      try {
        const res = await fetch('/api/health', {
          signal: controller.signal,
          cache: 'no-store',
        });
        const healthy = res.ok && (await res.json()).status === 'ok';
        setStatus(healthy ? 'connected' : 'unavailable');
      } catch {
        setStatus('unavailable');
      } finally {
        clearTimeout(timeout);
      }
    }

    checkServer();
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  const checking = status === 'checking';
  const offline = status === 'unavailable';

  function retry() {
    setStatus('checking');
    setAttempt(attempt + 1);
  }

  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <section className="w-full max-w-sm rounded-3xl border border-black/5 bg-white p-7 shadow-xl shadow-emerald-950/5 sm:p-9">
        <svg aria-hidden="true" viewBox="0 0 80 72" className="mb-6 w-20">
          <rect x="4" y="17" width="48" height="46" rx="12" fill="#d5f895" transform="rotate(-10 28 40)" />
          <path d="M25 7h45v57l-8-5-7 5-8-5-7 5-8-5-7 5Z" fill="#125749" />
          <path d="M39 20h17m-17 7h17m-16-7c14 0 14 14 0 14l12 12" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 className="text-4xl font-bold tracking-tight">Hostel Expense Splitter</h1>
        <p className="mt-3 text-slate-600">Split shared bills and keep track of who owes whom.</p>
        <div className="mt-7 border-t border-dashed border-slate-300 pt-6" role="status">
          <p className="flex items-center gap-3 font-medium">
            <span className={`size-2.5 rounded-full ${checking ? 'bg-amber-400' : offline ? 'bg-red-500' : 'bg-emerald-500'}`} />
            {checking ? 'Checking connection…' : offline ? 'Server unavailable' : 'Server connected'}
          </p>
          {offline && <p className="mt-2 text-sm text-slate-600">Check your connection and try again.</p>}
        </div>
        <button onClick={retry} disabled={checking}
          className="mt-5 min-h-12 w-full cursor-pointer rounded-xl bg-[#125749] font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60">
          {offline ? 'Try again' : 'Check connection'}
        </button>
      </section>
    </main>
  );
}
