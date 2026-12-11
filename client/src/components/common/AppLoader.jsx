import { useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../../utils/gsapConfig';

export function AppLoader({ message = 'Loading ResuMate AI...' }) {
  const containerRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      gsap.from('.loader-brand', {
        opacity: 0,
        y: 12,
        scale: 0.96,
        duration: 0.45,
        ease: 'power3.out',
      });

      gsap.fromTo(
        '.loader-check',
        { strokeDasharray: 16, strokeDashoffset: 16 },
        { strokeDashoffset: 0, duration: 0.5, delay: 0.15, ease: 'power2.out' }
      );
    },
    { scope: containerRef }
  );

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-50 px-4"
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="loader-brand flex flex-col items-center gap-4">
        <div className="flex items-center gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 40 40"
            fill="none"
            className="h-11 w-11 rounded-xl shadow-card"
            aria-hidden="true"
          >
            <rect width="40" height="40" rx="10" fill="#102A43" />
            <rect
              x="0.75"
              y="0.75"
              width="38.5"
              height="38.5"
              rx="9.25"
              stroke="#243B53"
              strokeWidth="1.5"
            />
            <path
              d="M12.5 9.5C12.5 8.67157 13.1716 8 14 8H22.2C22.5978 8 22.9794 8.15804 23.2607 8.43934L27.5607 12.7393C27.842 13.0206 28 13.4022 28 13.8V29.5C28 30.3284 27.3284 31 26.5 31H14C13.1716 31 12.5 30.3284 12.5 29.5V9.5Z"
              fill="#FFFFFF"
            />
            <path d="M22.5 8.2V12.5C22.5 13.0523 22.9477 13.5 23.5 13.5H27.8" fill="#D9E2EC" />
            <rect x="15.5" y="15.5" width="7.5" height="2" rx="1" fill="#102A43" />
            <rect x="15.5" y="19.5" width="9.5" height="1.8" rx="0.9" fill="#9FB3C8" />
            <rect x="15.5" y="23.2" width="6.5" height="1.8" rx="0.9" fill="#9FB3C8" />
            <circle cx="27.5" cy="27.5" r="6.5" fill="#2563EB" stroke="#102A43" strokeWidth="2" />
            <path
              className="loader-check"
              d="M24.8 27.6L26.6 29.4L30.3 25.7"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-slate-900">ResuMate</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">AI</span>
          </div>
        </div>

        <div className="w-44 h-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full w-1/2 rounded-full bg-navy-900 animate-resumate-progress" />
        </div>

        <p className="text-xs font-medium text-slate-500">{message}</p>
      </div>
    </div>
  );
}
