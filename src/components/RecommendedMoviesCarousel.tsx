import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Bookmark, Play, Globe } from 'lucide-react';
import { MovieItem } from '../types/movie';
import { isBookmarked, toggleBookmark } from '../services/storage';
import { useLanguage } from '../context/LanguageContext';
import {
  getPosterEpisodeBadge,
  getStatusBadgeStyle,
  getTypeBadgeStyle,
  isMovieCompleted,
} from '../utils/movieBadgeHelpers';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';

interface RecommendedMoviesCarouselProps {
  title?: string;
  movies: MovieItem[];
  onSelectMovie: (slug: string) => void;
  onBookmarkChanged?: () => void;
}

export const RecommendedMoviesCarousel: React.FC<RecommendedMoviesCarouselProps> = ({
  title = 'SIÊU PHẨM KHÁC',
  movies,
  onSelectMovie,
  onBookmarkChanged,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    const t = setTimeout(checkScroll, 250);
    return () => {
      clearTimeout(t);
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [movies]);

  const handleSlide = (dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(260, el.clientWidth * 0.85);
    el.scrollBy({
      left: dir === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  if (!movies || movies.length === 0) return null;

  return (
    <section className="w-full space-y-2.5 pt-2">
      {/* Header: thanh nhấn nhỏ bên trái + tiêu đề, 2 nút mũi tên tròn bên phải */}
      <div className="flex items-center justify-between gap-3 px-3 sm:px-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-1.5 h-6 rounded-full bg-gradient-to-b from-pink-500 via-purple-500 to-cyan-400 shadow-[0_0_12px_rgba(236,72,153,0.65)] shrink-0"
          />
          <h2 className="text-[15px] sm:text-lg font-bold tracking-wide text-white uppercase font-heading truncate">
            {title}
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSlide('left')}
            disabled={!canScrollLeft}
            aria-label="Trượt sang trái"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full btn-dammy-subtle hover:btn-dammy disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white transition-all cursor-pointer shadow-sm"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            type="button"
            onClick={() => handleSlide('right')}
            disabled={!canScrollRight}
            aria-label="Trượt sang phải"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full btn-dammy-subtle hover:btn-dammy disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white transition-all cursor-pointer shadow-sm"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Poster Strip - Đồng bộ hoàn toàn thẻ phim trang chủ */}
      <div
        ref={scrollRef}
        className="flex items-stretch gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth py-3 px-3 sm:px-0.5"
        style={{ scrollSnapType: 'x mandatory', scrollBehavior: 'smooth' }}
      >
        {movies.slice(0, 20).map((item) => (
          <RecommendedHomeStyleCard
            key={item.slug}
            movie={item}
            onSelect={onSelectMovie}
            onBookmarkChanged={onBookmarkChanged}
          />
        ))}
      </div>
    </section>
  );
};

interface RecommendedHomeStyleCardProps {
  movie: MovieItem;
  onSelect: (slug: string) => void;
  onBookmarkChanged?: () => void;
}

/**
 * Thẻ đại diện phim đồng bộ 100% với thẻ phim ở trang chủ (MovieRowCard):
 * - Poster 2:3 kèm nhãn tập (trên trái), trạng thái & phân loại (trên phải)
 * - Nút Bookmark góc dưới phải & hiệu ứng Play hover
 * - Tiêu đề tiếng Việt, tên gốc/tiếng Anh căn giữa, footer Quốc gia + Xem ngay
 */
const RecommendedHomeStyleCard: React.FC<RecommendedHomeStyleCardProps> = ({
  movie,
  onSelect,
  onBookmarkChanged,
}) => {
  const { t, translateCountry, translateType, translateStatus } = useLanguage();
  const [isSaved, setIsSaved] = useState(() => isBookmarked(movie.slug));
  const [imgLoaded, setImgLoaded] = useState(false);

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const state = toggleBookmark(movie);
    setIsSaved(state);
    if (onBookmarkChanged) onBookmarkChanged();
  };

  const movieHref = buildContentHref('movie', movie.slug);

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    onSelect(movie.slug);
  };

  const posterSrc =
    (movie.thumb_url && movie.thumb_url.trim()) ||
    (movie.poster_url && movie.poster_url.trim()) ||
    'https://placehold.co/300x450/121624/ff6b9d?text=Phim+BL';

  const episodeBadge = getPosterEpisodeBadge(movie);
  const isCompleted = isMovieCompleted(movie);

  const translatedCountry = translateCountry(movie.country || '');
  const translatedType = movie.type ? translateType(movie.type) : '';
  const translatedStatus = translateStatus(movie.trang_thai || movie.quality || '');

  return (
    <a
      href={movieHref}
      onClick={handleCardClick}
      className="flex-shrink-0 w-[calc((100%-12px)/2)] sm:w-[calc((100%-32px)/3)] md:w-[calc((100%-48px)/4)] xl:w-[calc((100%-48px)/4)] group relative flex flex-col rounded-xl overflow-hidden bg-[#090d1f]/85 backdrop-blur-md border border-purple-500/20 hover:border-cyan-400/60 transition-all duration-300 transform hover:-translate-y-1.5 hover:scale-[1.03] hover:z-20 shadow-lg shadow-black/60 hover:shadow-[0_0_28px_rgba(56,189,248,0.35)] cursor-pointer select-none"
      style={{ scrollSnapAlign: 'start' }}
    >
      {/* Poster Image Container */}
      <div className="poster-container relative aspect-[2/3] w-full overflow-hidden bg-[#060814] rounded-t-xl">
        {!imgLoaded && (
          <div className="absolute inset-0 bg-[#0d122b] animate-pulse flex items-center justify-center">
            <span className="text-[10px] text-cyan-400/70 font-mono tracking-widest uppercase">
              {t.common.loading}
            </span>
          </div>
        )}

        <img
          src={posterSrc}
          alt={`${movie.name} – Phim BL Vietsub`}
          width={300}
          height={450}
          loading="lazy"
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          className={`w-full h-full object-cover object-center rounded-t-xl transition-transform duration-500 group-hover:scale-105 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://placehold.co/300x450/121624/ff6b9d?text=Phim+BL';
            setImgLoaded(true);
          }}
        />

        {/* Top Badges - Giống hệt trang chủ */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1.5 z-10 pointer-events-none">
          {/* Top-Left: Nhãn tập cuối cùng từ danh sách tập khả dụng */}
          {episodeBadge ? (
            <span
              title={episodeBadge}
              className="px-2.5 py-1 rounded-lg text-xs font-black bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-500 text-white shadow-md shadow-violet-900/60 border border-white/20 shrink-0 max-w-[115px] truncate"
            >
              {episodeBadge}
            </span>
          ) : (
            <div className="shrink-0" />
          )}

          {/* Top-Right: Trạng thái & Phân loại (Type) */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-bold backdrop-blur-md truncate max-w-[120px] border ${getStatusBadgeStyle(
                translatedStatus,
                isCompleted
              )}`}
            >
              {translatedStatus || (isCompleted ? 'Hoàn tất' : t.common.ongoing)}
            </span>

            {translatedType && (
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-bold backdrop-blur-md truncate max-w-[120px] border ${getTypeBadgeStyle(
                  translatedType
                )}`}
              >
                {translatedType}
              </span>
            )}
          </div>
        </div>

        {/* Floating Bookmark Button - Giống hệt trang chủ */}
        <button
          type="button"
          onClick={handleBookmark}
          title={isSaved ? t.hero.saved : t.hero.bookmark}
          className={`absolute bottom-2.5 right-2.5 z-20 p-2 rounded-xl backdrop-blur-md transition-all duration-200 shadow-md cursor-pointer ${
            isSaved
              ? 'btn-dammy opacity-100 scale-105'
              : 'bg-[#070919]/80 text-slate-300 hover:text-white btn-dammy-subtle hover:btn-dammy opacity-0 group-hover:opacity-100'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-white text-white' : ''}`} />
        </button>

        {/* Hover Gradient Overlay with Glowing Play Icon */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050713]/95 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-10 pointer-events-none">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full btn-dammy text-white flex items-center justify-center shadow-2xl shadow-violet-600/60 transform scale-75 group-hover:scale-100 transition-transform duration-300 border border-white/40">
            <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white ml-0.5 drop-shadow-md" />
          </div>
        </div>
      </div>

      {/* Card Info Details - Giống hệt trang chủ */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between bg-[#080b1d] text-center border-t border-purple-500/10">
        <div className="w-full text-center">
          <h3
            title={movie.name}
            className="text-sm sm:text-[15px] font-bold text-white movie-title-hover line-clamp-1 leading-snug text-center mx-auto"
          >
            {movie.name}
          </h3>
          <p
            title={movie.original_name}
            className="text-xs sm:text-[13px] text-purple-200/60 font-medium truncate mt-1 text-center mx-auto"
          >
            {movie.original_name || 'BL Series'}
          </p>
        </div>

        {/* Thông tin phía dưới: Quốc gia & Nút xem ngay */}
        <div className="flex items-center justify-between gap-1.5 mt-2 sm:mt-2.5 pt-2 sm:pt-2.5 border-t border-purple-500/15 text-xs sm:text-[13px] text-slate-400 min-w-0">
          <span className="flex items-center gap-1.5 min-w-0 truncate text-slate-300">
            <Globe className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate font-medium">{translatedCountry}</span>
          </span>
          <span className="text-cyan-300 group-hover:text-pink-300 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-all shrink-0 whitespace-nowrap text-xs sm:text-[13px]">
            {t.hero.watchNow} <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current shrink-0" />
          </span>
        </div>
      </div>
    </a>
  );
};
