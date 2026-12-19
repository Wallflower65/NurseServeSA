// src/components/Logo.tsx  (the NurseServe shield, ported from v1)
import { useId } from 'react';

export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  const id = useId(); // unique gradient ids, so several logos on one page never clash
  const shield = `${id}-shield`;
  const gold = `${id}-gold`;
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={shield} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="50%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={gold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M50 6 C70 6, 88 15, 88 28 C88 60, 68 86, 50 94 C32 86, 12 60, 12 28 C12 15, 30 6, 50 6 Z"
        fill={`url(#${shield})`} stroke="#ffffff" strokeWidth="2.5" />
      <path d="M50 20 V74 M30 42 H70" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.25" />
      <path d="M32 38 C32 26, 42 22, 50 30 C58 22, 68 26, 68 38 C68 54, 50 68, 50 68 C50 68, 32 54, 32 38 Z"
        stroke="#f1f5f9" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M50 35 L52.8 45 L62 47.5 L52.8 50 L50 60 L47.2 50 L38 47.5 L47.2 45 Z" fill={`url(#${gold})`} />
      <circle cx="50" cy="74" r="3.5" fill="#facc15" stroke="#ffffff" strokeWidth="1" />
    </svg>
  );
}

export function Logo({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <span className="flex items-center gap-3">
      <LogoMark className="h-11 w-11 shrink-0 drop-shadow-md" />
      <span className="flex flex-col leading-none">
        <span className="flex items-center gap-1.5">
          <span className={`font-display text-2xl font-extrabold tracking-tight ${tone === 'light' ? 'text-ink-900' : 'text-white'}`}>
            NurseServe
          </span>
          <span className="rounded-md bg-crimson-800 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
            SA
          </span>
        </span>
        <span className={`mt-1 text-[11px] font-semibold ${tone === 'light' ? 'text-ink-500' : 'text-slate-300'}`}>
          Know before you serve
        </span>
      </span>
    </span>
  );
}
