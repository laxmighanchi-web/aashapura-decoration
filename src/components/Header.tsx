import {useRef} from 'react';
import {BRAND_INFO} from '../types/portfolio';
import {buildGeneralWhatsAppUrl} from '../utils/whatsapp';
import {BrandCrest} from './BrandCrest';

interface HeaderProps {
  customLogoUrl: string | null;
  onSecretAdminTrigger: () => void;
}

export function WhatsAppIcon({className = 'h-4 w-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <path d="M9.5 9.2c.2-.4.5-.5.8-.5h.4c.2 0 .4.1.5.4l.7 1.5c.1.2.1.4-.1.6l-.5.6c.4.8 1 1.4 1.8 1.8l.6-.5c.2-.1.4-.1.6-.1l1.5.7c.3.1.4.3.4.5v.4c0 .3-.1.6-.5.8-.5.3-1.3.4-2.2.1-1.3-.4-2.7-1.4-3.7-2.4s-2-2.4-2.4-3.7c-.3-.9-.2-1.7.1-2.2z" />
    </svg>
  );
}

export function Header({customLogoUrl, onSecretAdminTrigger}: HeaderProps) {
  const tapCountRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);

  const handleLogoTap = () => {
    tapCountRef.current += 1;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      resetTimerRef.current = null;
      onSecretAdminTrigger();
      return;
    }

    resetTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
      resetTimerRef.current = null;
    }, 2200);
  };

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-[62px] bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E5DACB]">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={handleLogoTap}
          className="flex min-w-0 cursor-pointer items-center gap-2.5 sm:gap-3 rounded-md py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1A24]"
          aria-label={BRAND_INFO.name}
        >
          <BrandCrest customLogoUrl={customLogoUrl} />
          <span
            className="truncate text-[1.22rem] sm:text-[1.48rem] font-semibold leading-none tracking-[-0.01em] text-[#5C1A24] whitespace-nowrap"
            style={{fontFamily: 'var(--font-display)'}}
          >
            {BRAND_INFO.name}
          </span>
        </button>

        <a
          href={buildGeneralWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] sm:min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#1B6B43] px-3.5 sm:px-4 text-xs sm:text-[0.8125rem] font-semibold text-white transition-colors duration-150 hover:bg-[#145434] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] whitespace-nowrap"
          aria-label={`WhatsApp Us at ${BRAND_INFO.phoneDisplay}`}
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" />
          <span className="sm:hidden">WhatsApp</span>
          <span className="hidden sm:inline">WhatsApp Us</span>
        </a>
      </div>
    </header>
  );
}
