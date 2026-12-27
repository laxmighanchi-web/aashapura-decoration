import {useState} from 'react';
import {BRAND_INFO} from '../types/portfolio';

interface BrandCrestProps {
  customLogoUrl?: string | null;
  className?: string;
}

export function BrandCrest({
  customLogoUrl,
  className = 'h-9 w-9 sm:h-10 sm:w-10',
}: BrandCrestProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (customLogoUrl && !imgFailed) {
    return (
      <img
        src={customLogoUrl}
        alt={`${BRAND_INFO.name} logo`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} rounded-full object-cover border border-[#C59B27]/60 shrink-0 bg-[#FAF7F2]`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0`}
      role="img"
      aria-label={`${BRAND_INFO.name} emblem`}
    >
      <circle cx="32" cy="32" r="30.5" fill="#5C1A24" stroke="#C59B27" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="25.5" fill="none" stroke="#C59B27" strokeWidth="0.9" strokeOpacity="0.8" />
      {/* Scalloped arch crown motif */}
      <path
        d="M17 24 C22 18, 27 14, 32 11 C37 14, 42 18, 47 24"
        fill="none"
        stroke="#C59B27"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* Lotus bud apex */}
      <path
        d="M32 7.5 C34 10, 34 12.2, 32 13.8 C30 12.2, 30 10, 32 7.5 Z"
        fill="#C59B27"
      />
      {/* Monogram A */}
      <text
        x="32"
        y="40.5"
        textAnchor="middle"
        fill="#FAF7F2"
        style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: '27px',
          fontWeight: 600,
          letterSpacing: '0.02em',
        }}
      >
        A
      </text>
      {/* Subtle lower flourish */}
      <path
        d="M20 47.5 Q32 52.5 44 47.5"
        fill="none"
        stroke="#C59B27"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="32" cy="52" r="1.4" fill="#C59B27" />
    </svg>
  );
}
