import React from 'react';

// SubTrack mark: a renewal loop (the subscription cycle) around a dot (the charge being tracked).
export function LogoMark({ size = 36, bg = '#3947D9', fg = '#fff' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="SubTrack logo">
      <rect width="48" height="48" rx="12" fill={bg} />
      <path d="M32.43 16.93A11 11 0 1 1 18.5 14.47" fill="none" stroke={fg} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M14.2 9.6l8.6 2.3-5.6 6.4z" fill={fg} />
      <circle cx="24" cy="24" r="3.3" fill={fg} />
    </svg>
  );
}

export default function Logo({ size = 36, light = false }) {
  return (
    <span className={`logo ${light ? 'light' : ''}`}>
      <LogoMark size={size} bg={light ? '#fff' : '#3947D9'} fg={light ? '#3947D9' : '#fff'} />
      <span className="wordmark">SubTrack</span>
    </span>
  );
}
