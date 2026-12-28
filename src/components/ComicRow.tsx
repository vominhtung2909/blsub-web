import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, BookOpen, Bookmark } from 'lucide-react';
import { ComicItem } from '../types/comic';
import { isComicBookmarked, toggleComicBookmark } from '../services/storage';
import { normalizeImageUrl } from '../services/imageUtils';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';

interface ComicRowProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  comics: ComicItem[];
  isLoading?: boolean;
  onSelectComic: (slug: string) => void;
  onViewAll?: () => void;
  onBookmarkChanged?: () => void;
}

export const ComicRow: React.FC<ComicRowProps> = ({
  title,
  subtitle,
  icon,
  comics,
  isLoading = false,
  onSelectComic,
  onViewAll,
  onBookmarkChanged,
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  const checkScroll = () => {
    if (!rowRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = rowRef.current;
    setShowLeftArrow(scrollLeft > 15);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 15);
  };

  useEffect(() => {
    checkScroll();
    const timer = setTimeout(checkScroll, 300);
    const el = rowRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true });
      window.addEventListener('resize', checkScroll);
      return () => {
        clearTimeout(timer);
        el.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
      };
    }
    return () => clearTimeout(timer);
  }, [comics]);

  const scroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current;
      const scrollAmount = clientWidth * 0.75;
      const target = direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount;
      rowRef.current.scrollTo({ left: target, behavior: 'smooth' });
    }
  };

  if (!isLoading && comics.length === 0) return null;

  return (
    <div className="relative group/row w-full max-w-full overflow-hidden my-4 sm:my-6">
      {/* Row Header */}
      <div className="flex items-center justify-between px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mb-3 sm:mb-4">
        <div className="flex items-center gap-2.5">
          {icon && (
            <div className="p-2 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-400 shrink-0">
              {icon}
            </div>
          )}
          <div>
            <h2 className="text-[15px] sm:text-lg lg:text-xl font-bold text-white tracking-tight font-heading flex items-center gap-2">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-400 line-clamp-1">{subtitle}</p>
            )}
          </div>
        </div>

        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-xs font-semibold text-cyan-300 hover:text-white transition-colors flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Xem tất cả</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Arrow Buttons */}
      {showLeftArrow && (
        <button
          onClick={() => scroll('left')}
          className="hidden sm:flex absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/80 hover:bg-cyan-600/90 text-white items-center justify-center backdrop-blur-md border border-white/20 shadow-xl transition-all cursor-pointer hover:scale-110"
          aria-label="Cuộn sang trái"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      {showRightArrow && (
        <button
          onClick={() => scroll('right')}
          className="hidden sm:flex absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/80 hover:bg-cyan-600/90 text-white items-center justify-center backdrop-blur-md border border-white/20 shadow-xl transition-all cursor-pointer hover:scale-110"
          aria-label="Cuộn sang phải"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}

      {/* Scrollable Track */}
      <div className="relative w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        <div
          ref={rowRef}
          className="movie-slider flex items-stretch gap-4 overflow-x-auto scroll-smooth no-scrollbar horizontal-slider py-3"
          style={{ scrollSnapType: 'x mandatory', scrollBehavior: 'smooth' }}
        >
          {comics.map((comic) => {
            const isSaved = isComicBookmarked(comic.slug);
            const rawCover = String(comic.anh_bia || comic.cover || '')
              .replace(/[\u200B-\u200D\uFEFF]/g, '')
              .trim();
            const coverUrl = rawCover
              ? normalizeImageUrl(rawCover).trim()
              : 'https://placehold.co/400x560/0d122b/ffffff?text=BLSUB.top+Comic';
            const displayTitle = comic.ten_truyen || comic.title;
            const displayAuthor = comic.tac_gia || comic.author || 'Đang cập nhật';
            const isCompleted =
              comic.status === 'completed' ||
              (comic.rawStatus && comic.rawStatus.toLowerCase().includes('hoàn')) ||
              (comic.trang_thai && comic.trang_thai.toLowerCase().includes('hoàn'));

            const comicHref = buildContentHref('comic', comic.slug);

            return (
              <a
                key={comic.slug}
                href={comicHref}
                onClick={(e) => {
                  if (!isPlainLeftClick(e)) return;
                  e.preventDefault();
                  onSelectComic(comic.slug);
                }}
                style={{ scrollSnapAlign: 'start' }}
                className="movie-slider-card group/card relative flex-shrink-0 rounded-xl overflow-hidden bg-[#090d24]/90 backdrop-blur-md border border-purple-500/20 hover:border-cyan-400/70 shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_0_24px_rgba(56,189,248,0.3)] cursor-pointer select-none flex flex-col"
              >
                {/* 2:3 Aspect Ratio Cover */}
                <div className="poster-container relative aspect-[2/3] w-full overflow-hidden bg-[#060814]">
                <img
                  src={coverUrl}
                  alt={displayTitle}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.dataset.fallbackApplied === '1') return;
                    img.dataset.fallbackApplied = '1';
                    img.src =
                      'https://placehold.co/400x560/0d122b/ffffff?text=BLSUB.top+Comic';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090d24] via-transparent to-transparent opacity-80" />

                {/* Top Badge: Status */}
                <div className="absolute top-2 left-2 flex items-center gap-1">
                  <span
                    className={`text-[9.5px] px-2 py-0.5 rounded-md font-bold tracking-wide backdrop-blur-md uppercase ${
                      isCompleted
                        ? 'bg-emerald-950/85 text-emerald-300 border border-emerald-500/40'
                        : 'bg-cyan-950/85 text-cyan-300 border border-cyan-500/40'
                    }`}
                  >
                    {isCompleted ? 'Hoàn tất' : 'Đang phát'}
                  </span>
                </div>

                {/* Bookmark Action */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleComicBookmark(comic);
                    if (onBookmarkChanged) onBookmarkChanged();
                  }}
                  className={`absolute top-2 right-2 p-1.5 rounded-xl backdrop-blur-md transition-all ${
                    isSaved
                      ? 'bg-pink-600 text-white scale-105'
                      : 'bg-slate-900/70 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                  title={isSaved ? 'Đã lưu' : 'Lưu truyện'}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-white' : ''}`} />
                </button>

                {/* Bottom Overlay Info */}
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-slate-300 font-medium">
                  <span className="truncate max-w-[90px]">{comic.quoc_gia || comic.country || 'BL'}</span>
                  {comic.latestChapter && (
                    <span className="text-cyan-300 font-semibold truncate">{comic.latestChapter}</span>
                  )}
                </div>
              </div>

              {/* Title & Author */}
              <div className="p-2.5 sm:p-3 space-y-1">
                <h3 className="font-bold text-xs sm:text-sm text-white line-clamp-1 group-hover/card:text-cyan-300 transition-colors">
                  {displayTitle}
                </h3>
                <p className="text-[10.5px] text-slate-400 line-clamp-1">
                  {displayAuthor}
                </p>
              </div>
            </a>
          );
        })}
        </div>
      </div>
    </div>
  );
};
