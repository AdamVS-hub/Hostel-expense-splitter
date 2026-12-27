import { Outlet } from 'react-router-dom';
import courtyard from './courtyard.svg';

export function Brand() {
  return (
    <div className="brand relative z-10 flex items-center gap-3 text-lg font-bold tracking-tight">
      <svg aria-hidden="true" width="37" height="40" viewBox="0 0 40 44">
        <path d="M3 4Q3 1 6 1H34Q37 1 37 4V42L31 38 25 42 20 38 14 42 9 38 3 42Z" fill="#d4f891" />
        <path d="M13 11h14m-14 6h14m-13-6c12 0 12 11 0 11l10 9" fill="none" stroke="#103f38" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Hostel Expense Splitter
    </div>
  );
}

export default function AccountLayout() {
  return (
    <main className="account">
      <aside className="scene">
        <Brand />
        <p className="tagline">Share a room.<br /><span className="text-[#d4f891]">Split the bills.</span></p>
        <img className="courtyard" src={courtyard} alt="" />
      </aside>
      <div className="flex min-w-0 flex-1 items-center justify-center px-6 py-9 sm:px-10 sm:py-14">
        <section className="w-full max-w-[400px]"><Outlet /></section>
      </div>
    </main>
  );
}
