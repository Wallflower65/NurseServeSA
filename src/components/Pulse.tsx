// src/components/Pulse.tsx  (decorative heartbeat line used in the hero)
export function PulseLine({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className={className} aria-hidden="true" fill="none">
      <path
        className="pulse-line"
        d="M0 70 H330 L360 70 L385 30 L415 108 L445 8 L475 92 L500 70 H760 L785 70 L805 48 L825 82 L845 70 H1200"
        stroke="#f5b82e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}
