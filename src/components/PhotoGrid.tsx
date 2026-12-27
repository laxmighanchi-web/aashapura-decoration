import {useState} from 'react';
import {Trash2, Sparkles, Maximize2, Pencil} from 'lucide-react';
import type {FilterOption, PhotoItem} from '../types/portfolio';

interface PhotoGridProps {
  photos: PhotoItem[];
  activeCategory: FilterOption;
  isManageMode: boolean;
  onOpenLightbox: (index: number) => void;
  onDeletePhoto: (photo: PhotoItem) => void;
  onEditPhoto: (photo: PhotoItem) => void;
  onResetFilter: () => void;
}

interface PhotoCardProps {
  photo: PhotoItem;
  index: number;
  isManageMode: boolean;
  onOpen: () => void;
  onDelete: () => void;
  onEdit: () => void;
}

function PhotoCard({
  photo,
  index,
  isManageMode,
  onOpen,
  onDelete,
  onEdit,
}: PhotoCardProps) {
  const [failed, setFailed] = useState(false);

  const aspectClass =
    photo.aspect === 'landscape'
      ? 'aspect-[4/3]'
      : photo.aspect === 'square'
        ? 'aspect-square'
        : 'aspect-[3/4]';

  return (
    <article
      className="group relative break-inside-avoid mb-4 sm:mb-6 animate-fade-in-soft"
      style={{animationDelay: `${Math.min(index * 40, 200)}ms`}}
    >
      <div className="overflow-hidden rounded-xl bg-white border border-[#E5DACB] transition-all duration-200 hover:border-[#C59B27]/70 hover:shadow-[0_10px_28px_-14px_rgba(92,26,36,0.22)]">
        <div className="relative overflow-hidden bg-[#F2ECE1]">
          <button
            type="button"
            onClick={onOpen}
            className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5C1A24]"
            aria-label={`View ${photo.title} (${photo.category}) full screen`}
          >
            {failed ? (
              <div
                className={`${aspectClass} w-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F2ECE1] via-[#FAF7F2] to-[#E9DFCE] px-4 text-center`}
              >
                <Sparkles className="h-5 w-5 text-[#C59B27]" aria-hidden="true" />
                <span
                  className="text-base font-semibold text-[#5C1A24]"
                  style={{fontFamily: 'var(--font-display)'}}
                >
                  {photo.title}
                </span>
              </div>
            ) : (
              <img
                src={photo.src}
                alt={`${photo.title} — ${photo.category} decoration by Aashapura Decoration`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setFailed(true)}
                className={`${aspectClass} w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]`}
              />
            )}

            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 right-2.5 hidden sm:flex h-8 w-8 items-center justify-center rounded-full bg-[#1C0D0F]/55 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </span>

            <span className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#1C0D0F]/45 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
          </button>

          {isManageMode && (
            <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                className="inline-flex min-h-[34px] min-w-[34px] cursor-pointer items-center justify-center gap-1 rounded-full bg-[#2B1D1A]/88 px-2.5 text-xs font-medium text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-[#1C0D0F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={`Edit ${photo.title}`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Edit</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="inline-flex min-h-[34px] min-w-[34px] cursor-pointer items-center justify-center gap-1 rounded-full bg-[#5C1A24]/92 px-2.5 text-xs font-medium text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-[#45121A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={`Remove ${photo.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpen}
          className="block w-full px-3 py-2.5 sm:px-4 sm:py-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5C1A24]"
        >
          <span className="block text-[0.6875rem] font-semibold tracking-[0.06em] text-[#9E7B1C]">
            {photo.category}
          </span>
          <h2
            className="mt-0.5 text-[1.05rem] sm:text-[1.22rem] font-semibold leading-snug text-[#2B1D1A] transition-colors group-hover:text-[#5C1A24]"
            style={{fontFamily: 'var(--font-display)'}}
          >
            {photo.title}
          </h2>
        </button>
      </div>
    </article>
  );
}

export function PhotoGrid({
  photos,
  activeCategory,
  isManageMode,
  onOpenLightbox,
  onDeletePhoto,
  onEditPhoto,
  onResetFilter,
}: PhotoGridProps) {
  if (photos.length === 0) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <div className="mx-auto mb-4 h-px w-12 bg-[#C59B27]" aria-hidden="true" />
        <p
          className="text-2xl font-semibold text-[#5C1A24]"
          style={{fontFamily: 'var(--font-display)'}}
        >
          No {activeCategory === 'All' ? '' : `${activeCategory} `}photos yet
        </p>
        <p className="mt-2 text-sm text-[#6C5A55]">
          New event setups for this category will be showcased here soon.
        </p>
        {activeCategory !== 'All' && (
          <div className="mt-6">
            <button
              type="button"
              onClick={onResetFilter}
              className="min-h-[40px] cursor-pointer rounded-full border border-[#5C1A24]/30 px-5 text-sm font-medium text-[#5C1A24] transition-colors hover:bg-[#5C1A24]/5"
            >
              Show All
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="columns-2 md:columns-3 gap-3.5 sm:gap-5 lg:gap-6">
      {photos.map((photo, index) => (
        <PhotoCard
          key={photo.id}
          photo={photo}
          index={index}
          isManageMode={isManageMode}
          onOpen={() => onOpenLightbox(index)}
          onDelete={() => onDeletePhoto(photo)}
          onEdit={() => onEditPhoto(photo)}
        />
      ))}
    </div>
  );
}
