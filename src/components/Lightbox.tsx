import {useEffect, useRef, useState, useCallback} from 'react';
import type {TouchEvent as ReactTouchEvent, MouseEvent as ReactMouseEvent} from 'react';
import {X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw} from 'lucide-react';
import type {PhotoItem} from '../types/portfolio';
import {buildPhotoWhatsAppUrl} from '../utils/whatsapp';
import {WhatsAppIcon} from './Header';

interface LightboxProps {
  photos: PhotoItem[];
  currentIndex: number;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

export function Lightbox({
  photos,
  currentIndex,
  onClose,
  onChangeIndex,
}: LightboxProps) {
  const photo = photos[currentIndex];
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({x: 0, y: 0});
  const [isDragging, setIsDragging] = useState(false);

  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    pinchDist: number | null;
    startZoom: number;
    panX: number;
    panY: number;
  } | null>(null);
  const dragStartRef = useRef<{x: number; y: number; panX: number; panY: number} | null>(
    null,
  );
  const lastTapRef = useRef<number>(0);

  const resetTransform = useCallback(() => {
    setZoom(1);
    setPan({x: 0, y: 0});
  }, []);

  const goPrev = useCallback(() => {
    if (photos.length <= 1) return;
    resetTransform();
    onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
  }, [currentIndex, onChangeIndex, photos.length, resetTransform]);

  const goNext = useCallback(() => {
    if (photos.length <= 1) return;
    resetTransform();
    onChangeIndex((currentIndex + 1) % photos.length);
  }, [currentIndex, onChangeIndex, photos.length, resetTransform]);

  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.5).toFixed(2))));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const next = Math.max(MIN_ZOOM, Number((z - 0.5).toFixed(2)));
      if (next <= 1) setPan({x: 0, y: 0});
      return next;
    });
  }, []);

  useEffect(() => {
    resetTransform();
  }, [currentIndex, resetTransform]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === '+' || e.key === '=') zoomIn();
      else if (e.key === '-') zoomOut();
      else if (e.key === '0') resetTransform();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [goNext, goPrev, onClose, resetTransform, zoomIn, zoomOut]);

  if (!photo) return null;

  const getDistance = (t1: React.Touch, t2: React.Touch) => {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dist = getDistance(e.touches[0], e.touches[1]);
      touchStartRef.current = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        time: Date.now(),
        pinchDist: dist,
        startZoom: zoom,
        panX: pan.x,
        panY: pan.y,
      };
      return;
    }

    if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        if (zoom > 1) {
          resetTransform();
        } else {
          setZoom(2);
          setPan({x: 0, y: 0});
        }
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: now,
        pinchDist: null,
        startZoom: zoom,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start) return;

    if (e.touches.length === 2 && start.pinchDist) {
      const dist = getDistance(e.touches[0], e.touches[1]);
      const nextZoom = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, start.startZoom * (dist / start.pinchDist)),
      );
      setZoom(nextZoom);
      if (nextZoom <= 1.02) {
        setPan({x: 0, y: 0});
      }
      return;
    }

    if (e.touches.length === 1 && zoom > 1.02) {
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      setPan({x: start.panX + dx, y: start.panY + dy});
    }
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.pinchDist || zoom > 1.05) return;

    const changed = e.changedTouches[0];
    if (!changed) return;
    const dx = changed.clientX - start.x;
    const dy = changed.clientY - start.y;
    const dt = Date.now() - start.time;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2 && dt < 700) {
      if (dx < 0) goNext();
      else goPrev();
    } else if (dy > 95 && Math.abs(dy) > Math.abs(dx) * 1.5 && dt < 450) {
      onClose();
    }
  };

  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy});
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleDoubleClick = () => {
    if (zoom > 1) resetTransform();
    else setZoom(2);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${photo.title} photo viewer`}
      className="fixed inset-0 z-50 flex flex-col bg-[#160A0C]/96 backdrop-blur-sm animate-lightbox-fade select-none"
    >
      {/* Top viewer bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 text-[#FAF7F2] border-b border-white/10">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#E5C97B]">
            <span className="font-semibold tracking-[0.05em]">{photo.category}</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span className="tabular-nums text-white/75">
              {currentIndex + 1} / {photos.length}
            </span>
          </div>
          <h2
            className="truncate text-lg sm:text-xl font-semibold leading-tight text-[#FAF7F2]"
            style={{fontFamily: 'var(--font-display)'}}
          >
            {photo.title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            className="hidden sm:inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={zoom > 1 ? resetTransform : zoomIn}
            className="inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-full px-2 text-white/90 transition-colors hover:bg-white/12"
            aria-label={zoom > 1 ? 'Reset zoom' : 'Zoom in'}
          >
            {zoom > 1 ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium tabular-nums">
                <RotateCcw className="h-3.5 w-3.5" />
                {Math.round(zoom * 100)}%
              </span>
            ) : (
              <ZoomIn className="h-4.5 w-4.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
            aria-label="Close photo viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main image stage */}
      <div
        className={`relative flex-1 overflow-hidden flex items-center justify-center px-3 py-4 sm:px-14 ${
          zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={(e) => {
          if (e.target === e.currentTarget && zoom <= 1) onClose();
        }}
      >
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              className="hidden sm:inline-flex absolute left-3 md:left-5 z-10 h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              className="hidden sm:inline-flex absolute right-3 md:right-5 z-10 h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
              aria-label="Next photo"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}

        <img
          src={photo.src}
          alt={`${photo.title} — ${photo.category} decoration`}
          referrerPolicy="no-referrer"
          draggable={false}
          onDoubleClick={handleDoubleClick}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl will-change-transform"
        />
      </div>

      {/* Bottom dock with swipe indicators + WhatsApp CTA */}
      <div className="border-t border-white/10 bg-[#160A0C]/98 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-2.5 sm:flex-row sm:justify-between">
          {photos.length > 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="sm:hidden inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white"
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {photos.slice(0, 9).map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      resetTransform();
                      onChangeIndex(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === currentIndex
                        ? 'w-5 bg-[#C59B27]'
                        : 'w-1.5 bg-white/30 hover:bg-white/55'
                    }`}
                  />
                ))}
                {photos.length > 9 && (
                  <span className="ml-1 text-[0.7rem] text-white/60 tabular-nums">
                    +{photos.length - 9}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={goNext}
                className="sm:hidden inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white"
                aria-label="Next photo"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
            </div>
          ) : (
            <span className="hidden sm:block text-xs text-white/60">
              Double-tap or pinch to zoom
            </span>
          )}

          <a
            href={buildPhotoWhatsAppUrl(photo)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#1B6B43] px-6 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#145434] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27] whitespace-nowrap"
          >
            <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
            <span>Ask Price for This Setup on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
