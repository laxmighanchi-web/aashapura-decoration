import {Settings2} from 'lucide-react';
import {BRAND_INFO} from '../types/portfolio';

interface FooterProps {
  isAdminUnlocked: boolean;
  isManageMode: boolean;
  onOpenAdmin: () => void;
  onDoneEditing: () => void;
}

export function Footer({
  isAdminUnlocked,
  isManageMode,
  onOpenAdmin,
  onDoneEditing,
}: FooterProps) {
  return (
    <footer className="mt-10 border-t border-[#E5DACB] bg-[#FAF7F2]">
      <div
        className={`mx-auto flex max-w-6xl flex-col items-center gap-2.5 px-4 py-5 sm:px-6 lg:px-8 ${
          isAdminUnlocked ? 'sm:flex-row sm:justify-between' : 'justify-center'
        }`}
      >
        <p
          className={`text-center text-xs leading-relaxed text-[#6C5A55] ${
            isAdminUnlocked ? 'sm:text-left' : ''
          }`}
        >
          {BRAND_INFO.name} • {BRAND_INFO.location} •{' '}
          <a
            href={`tel:${BRAND_INFO.phoneDisplay.replace(/\s+/g, '')}`}
            className="tabular-nums font-medium text-[#5C1A24] hover:underline whitespace-nowrap"
          >
            {BRAND_INFO.phoneDisplay}
          </a>
        </p>

        {isAdminUnlocked && (
          <div className="flex items-center gap-2 shrink-0">
            {isManageMode && (
              <button
                type="button"
                onClick={onDoneEditing}
                className="inline-flex min-h-[32px] cursor-pointer items-center rounded-full bg-[#5C1A24] px-3 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#45121A] whitespace-nowrap"
              >
                Done Editing
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-full border border-[#C59B27]/60 bg-white px-3 text-xs font-medium text-[#5C1A24] transition-colors hover:border-[#5C1A24] whitespace-nowrap"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Manage Lookbook</span>
            </button>
          </div>
        )}
      </div>
    </footer>
  );
}
