import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Play, Bookmark, Globe } from 'lucide-react';
import { MovieItem } from '../types/movie';
import { isBookmarked, toggleBookmark } from '../services/storage';
import { getMoviesForRow } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { isMovieCompleted, getStatusBadgeStyle, getTypeBadgeStyle, getPosterEpisodeBadge } from '../utils/movieBadgeHelpers';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';

interface MovieRowProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  categorySlug?: string;
  categoryType?: 'type' | 'genre' | 'country';
  movies?: MovieItem[];
  isLoading?: boolean;
  onSelectMovie: (slug: string) => void;
  onViewAll?: () => void;
  onBookmarkChanged?: () => void;
}

export const MovieRow: React.FC<MovieRowProps> = ({
  title,
  subtitle,
  icon,
  categorySlug,
  categoryType = 'type',
  movies,
  isLoading: externalLoading = false,
  onSelectMovie,
  onViewAll,
  onBookmarkChanged,
}) => {
  const { t } = useLanguage();
  const rowRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const [internalMovies, setInternalMovies] = useState<MovieItem[]>([]);
  const [internalLoading, setInternalLoading] = useState(false);

  useEffect(() => {
    if ((!movies || movies.length === 0) && categorySlug) {
      let isMounted = true;
      setInternalLoading(true);

      const fetchData = async () => {
        try {
          const type = (categoryType || 'type') as 'type' | 'genre' | 'country';
          const items = await getMoviesForRow(categorySlug, type, 30);
          if (isMounted) {
            setInternalMovies(items);
          }
        } catch (err) {
          console.error(`Failed to load 30 movies for row ${categorySlug}:`, err);
        } finally {
          if (isMounted) {
            setInternalLoading(false);
          }
        }
      };

      fetchData();

      return () => {
        isMounted = false;
      };
    }
  }, [categorySlug, categoryType, movies]);

  const displayMovies = (movies && movies.length > 0 ? movies.slice(0, 30) : internalMovies) || [];
  const isLoading = externalLoading || (internalLoading && displayMovies.length === 0);

  const checkScroll = () => {
    if (!rowRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = rowRef.current;
    setShowLeftArrow(scrollLeft > 15);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 15);
  };

  useEffect(() => {
    checkScroll();
    const timer = setTimeout(checkScroll, 300);
    const timer2 = setTimeout(checkScroll, 800);

    const el = rowRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true });
      window.addEventListener('resize', checkScroll);
      return () => {
        clearTimeout(timer);
        clearTimeout(timer2);
        el.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
      };
    }
    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
    };
  }, [displayMovies]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (!rowRef.current) return;
    const slider = rowRef.current;
    // Scroll by the exact width of the 6 visible cards including gap
    const scrollDistance = slider.clientWidth + 16;
    slider.scrollBy({
      left: direction === 'left' ? -scrollDistance : scrollDistance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="category-section relative w-full py-2 sm:py-3.5 group/section">
      {/* Row Header */}
      <div className="flex items-center justify-between px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mb-3 sm:mb-4">
        {onViewAll ? (
          <button
            type="button"
            onClick={onViewAll}
            className="group/title flex items-center gap-2.5 text-left cursor-pointer transition-all hover:opacity-95"
            title={`${t.common.viewAll}: ${title}`}
          >
            {icon && (
              <div className="text-cyan-400 group-hover/title:text-pink-400 group-hover/title:scale-110 transition-transform shrink-0">
                {icon}
              </div>
            )}
            <div>
              <h2 className="text-[15px] sm:text-xl md:text-2xl font-semibold text-white movie-title-hover tracking-normal font-heading transition-colors flex items-center gap-1.5">
                <span>{title}</span>
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400 opacity-60 group-hover/title:opacity-100 group-hover/title:translate-x-1 transition-all shrink-0" />
              </h2>
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            {icon && <div className="text-cyan-400 shrink-0">{icon}</div>}
            <div>
              <h2 className="text-[15px] sm:text-xl md:text-2xl font-semibold text-white tracking-normal font-heading">
                {title}
              </h2>
            </div>
          </div>
        )}

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-xl btn-dammy-subtle hover:btn-dammy text-white flex items-center gap-1 transition-all cursor-pointer shrink-0 ml-3 shadow-md backdrop-blur-md"
            title={`${t.common.viewAll}: ${title}`}
          >
            <span>{t.common.viewAll}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Row Container with Netflix Glassmorphism Edge Navigation Buttons */}
      <div className="relative w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        {/* Left Scroll Button */}
        <button
          onClick={() => handleScroll('left')}
          className={`slider-nav-btn left ${
            showLeftArrow
              ? 'opacity-95 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
          aria-label={t.watch.previousEpisode}
        >
          <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-md" />
        </button>

        {/* Right Scroll Button */}
        <button
          onClick={() => handleScroll('right')}
          className={`slider-nav-btn right ${
            showRightArrow
              ? 'opacity-95 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
          aria-label={t.watch.nextEpisode}
        >
          <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-md" />
        </button>

        {/* Cards Row */}
        <div
          ref={rowRef}
          className="movie-slider flex items-stretch gap-4 overflow-x-auto scroll-smooth no-scrollbar horizontal-slider py-3"
          style={{ scrollSnapType: 'x mandatory', scrollBehavior: 'smooth' }}
        >
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="movie-slider-card flex-shrink-0 aspect-[2/3] rounded-xl bg-[#090d1f]/80 animate-pulse border border-purple-500/20"
                />
              ))
            : displayMovies.map((movie) => (
                <MovieRowCard
                  key={movie.slug}
                  movie={movie}
                  onSelectMovie={onSelectMovie}
                  onBookmarkChanged={onBookmarkChanged}
                />
              ))}
        </div>
      </div>
    </section>
  );
};

interface MovieRowCardProps {
  movie: MovieItem;
  onSelectMovie: (slug: string) => void;
  onBookmarkChanged?: () => void;
}

const MovieRowCard: React.FC<MovieRowCardProps> = ({
  movie,
  onSelectMovie,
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
    onSelectMovie(movie.slug);
  };

  const posterSrc =
    (movie.thumb_url && movie.thumb_url.trim()) ||
    (movie.poster_url && movie.poster_url.trim()) ||
    'https://placehold.co/300x450/121624/ff6b9d?text=Phim+BL';

  // Nhãn góc poster: lấy đúng label của phần tử cuối cùng trong danh sách tập khả dụng
  const episodeBadge = getPosterEpisodeBadge(movie);

  // Kiểm tra trạng thái hoàn tất cho badge trạng thái góc phải
  const isCompleted = isMovieCompleted(movie);

  const translatedCountry = translateCountry(movie.country || '');
  const translatedType = movie.type ? translateType(movie.type) : '';
  const translatedStatus = translateStatus(movie.trang_thai || movie.quality || '');

  return (
    <a
      href={movieHref}
      onClick={handleCardClick}
      className="movie-slider-card flex-shrink-0 group relative flex flex-col rounded-xl overflow-hidden bg-[#090d1f]/85 backdrop-blur-md border border-purple-500/20 hover:border-cyan-400/60 transition-all duration-300 transform hover:-translate-y-1.5 hover:scale-[1.03] hover:z-20 shadow-lg shadow-black/60 hover:shadow-[0_0_28px_rgba(56,189,248,0.35)] cursor-pointer select-none"
      style={{ scrollSnapAlign: 'start' }}
    >
      {/* Poster Image Container */}
      <div className="poster-container relative aspect-[2/3] w-full overflow-hidden bg-[#060814] rounded-t-xl">
        {!imgLoaded && (
          <div className="absolute inset-0 bg-[#0d122b] animate-pulse flex items-center justify-center">
            <span className="text-[10px] text-cyan-400/70 font-mono tracking-widest uppercase">{t.common.loading}</span>
          </div>
        )}

        <img
          src={posterSrc}
          alt={`${movie.name}${movie.genres && movie.genres.toLowerCase() !== 'đang cập nhật' ? ` – Phim BL ${movie.genres.split(/[,/|]/)[0].trim()}` : ' – Phim BL Vietsub'}`}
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

        {/* Top Badges */}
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

          {/* Top-Right: Cột trạng thái và Phân loại (Type) - Hiển thị 2 màu khác nhau */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            {/* Nhãn trạng thái (lọc theo cột trang_thai) */}
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-bold backdrop-blur-md truncate max-w-[120px] border ${getStatusBadgeStyle(
                translatedStatus,
                isCompleted
              )}`}
            >
              {translatedStatus || (isCompleted ? 'Hoàn tất' : t.common.ongoing)}
            </span>

            {/* Nhãn phân loại (lọc theo cột type) - Màu sắc khác biệt với nhãn trạng thái */}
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

        {/* Floating Bookmark Button */}
        <button
          type="button"
          onClick={handleBookmark}
          title={isSaved ? t.hero.saved : t.hero.bookmark}
          className={`absolute bottom-2.5 right-2.5 z-20 p-2 rounded-xl backdrop-blur-md transition-all duration-200 shadow-md ${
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

      {/* Card Info Details */}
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
