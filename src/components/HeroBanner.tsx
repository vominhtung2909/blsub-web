import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Info,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Globe,
  Film,
  Tv,
  Sparkles,
  Star,
  Bot,
  Eye,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MovieItem } from '../types/movie';
import { isBookmarked, toggleBookmark } from '../services/storage';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryStyle } from '../utils/categoryHelpers';
import { slugifyVietnamese } from '../services/sheetService';
import {
  formatViewCount,
  getItemViewsByMetric,
  resolveActiveViewsMetric,
} from '../services/weeklyRankingService';

function getHeroCountryStyle(slug: string) {
  switch (slug) {
    case 'hong-kong':
      return {
        container: 'bg-orange-950/80 hover:bg-orange-900/90 text-orange-200 border-orange-500/60 shadow-[0_0_14px_rgba(249,115,22,0.3)]',
        code: 'HK',
        codeColor: 'text-orange-400 font-black',
      };
    case 'han-quoc':
      return {
        container: 'bg-sky-950/80 hover:bg-sky-900/90 text-sky-200 border-sky-500/60 shadow-[0_0_14px_rgba(56,189,248,0.3)]',
        code: 'KR',
        codeColor: 'text-sky-400 font-black',
      };
    case 'trung-quoc':
      return {
        container: 'bg-rose-950/80 hover:bg-rose-900/90 text-rose-200 border-rose-500/60 shadow-[0_0_14px_rgba(244,63,94,0.3)]',
        code: 'CN',
        codeColor: 'text-rose-400 font-black',
      };
    case 'thai-lan':
      return {
        container: 'bg-indigo-950/80 hover:bg-indigo-900/90 text-indigo-200 border-indigo-500/60 shadow-[0_0_14px_rgba(99,102,241,0.3)]',
        code: 'TH',
        codeColor: 'text-indigo-400 font-black',
      };
    case 'nhat-ban':
      return {
        container: 'bg-pink-950/80 hover:bg-pink-900/90 text-pink-200 border-pink-500/60 shadow-[0_0_14px_rgba(244,114,182,0.3)]',
        code: 'JP',
        codeColor: 'text-pink-400 font-black',
      };
    case 'dai-loan':
      return {
        container: 'bg-teal-950/80 hover:bg-teal-900/90 text-teal-200 border-teal-500/60 shadow-[0_0_14px_rgba(20,184,166,0.3)]',
        code: 'TW',
        codeColor: 'text-teal-400 font-black',
      };
    case 'viet-nam':
      return {
        container: 'bg-red-950/80 hover:bg-red-900/90 text-red-200 border-red-500/60 shadow-[0_0_14px_rgba(239,68,68,0.3)]',
        code: 'VN',
        codeColor: 'text-red-400 font-black',
      };
    case 'au-my':
      return {
        container: 'bg-blue-950/80 hover:bg-blue-900/90 text-blue-200 border-blue-500/60 shadow-[0_0_14px_rgba(59,130,246,0.3)]',
        code: 'US',
        codeColor: 'text-blue-400 font-black',
      };
    default:
      return {
        container: 'bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-200 border-cyan-500/60 shadow-[0_0_14px_rgba(6,182,212,0.3)]',
        code: 'GL',
        codeColor: 'text-cyan-400 font-black',
      };
  }
}

interface HeroBannerProps {
  movies: MovieItem[];
  onWatchMovie: (slug: string) => void;
  onViewDetail: (slug: string) => void;
  onBookmarkChanged?: () => void;
  onSelectCategory?: (type: 'type' | 'genre' | 'country', value: string, title?: string) => void;
}

interface MovieMetadata {
  classificationName: string;
  classificationSlug: string;
  countryDisplay: string;
  countrySlug: string;
}

function extractAllGenresAndCountries(movie: MovieItem): {
  genres: { name: string; slug: string }[];
  countries: { name: string; slug: string }[];
} {
  const genreSet = new Map<string, string>();
  const countrySet = new Map<string, string>();

  if (movie.category) {
    try {
      const catObj = movie.category as Record<
        string,
        { group?: { id: string; name: string }; list?: { id?: string; name: string }[] }
      >;
      Object.entries(catObj).forEach(([k, group]) => {
        const gName = group?.group?.name?.toLowerCase() || k.toLowerCase();
        if (group?.list && Array.isArray(group.list)) {
          group.list.forEach((item) => {
            if (item.name && item.name.toLowerCase() !== 'đang cập nhật') {
              const slug = item.id || slugifyVietnamese(item.name);
              if (gName.includes('quốc gia') || gName.includes('country')) {
                countrySet.set(slug, item.name);
              } else if (gName.includes('thể loại') || gName.includes('genre')) {
                genreSet.set(slug, item.name);
              }
            }
          });
        }
      });
    } catch {
      // ignore
    }
  }

  if (movie.genres) {
    movie.genres.split(/[,;\/|]/).forEach((gStr) => {
      const clean = gStr.trim();
      if (clean && clean.toLowerCase() !== 'đang cập nhật') {
        const slug = slugifyVietnamese(clean);
        if (slug) genreSet.set(slug, clean);
      }
    });
  }

  if (movie.country) {
    String(movie.country)
      .split(/[,;\/|]/)
      .forEach((cStr) => {
        const clean = cStr.trim();
        if (clean && clean.toLowerCase() !== 'đang cập nhật') {
          const slug = slugifyVietnamese(clean);
          if (slug) countrySet.set(slug, clean);
        }
      });
  }

  return {
    genres: Array.from(genreSet.entries()).map(([slug, name]) => ({ slug, name })),
    countries: Array.from(countrySet.entries()).map(([slug, name]) => ({ slug, name })),
  };
}

function extractMovieMetadata(movie: MovieItem): MovieMetadata {
  const categoriesList: string[] = [];
  let countryName = '';
  let formatType = '';

  if (movie.category) {
    try {
      const catObj = movie.category as Record<
        string,
        { group?: { name: string }; list?: { name: string }[] }
      >;
      Object.values(catObj).forEach((group) => {
        const gName = group?.group?.name || '';
        if (group?.list && Array.isArray(group.list)) {
          group.list.forEach((item) => {
            if (gName.includes('Quốc gia') || gName.toLowerCase().includes('country')) {
              countryName = item.name;
            } else if (gName.includes('Định dạng') || gName.toLowerCase().includes('type')) {
              formatType = item.name;
            } else if (item.name) {
              if (!categoriesList.includes(item.name)) {
                categoriesList.push(item.name);
              }
            }
          });
        }
      });
    } catch {
      // ignore
    }
  }

  const allMetaStrings = [
    formatType,
    countryName,
    ...categoriesList,
    movie.name || '',
    movie.original_name || '',
    movie.slug || '',
    movie.description || '',
  ].map((s) => s.toLowerCase());

  let classificationName = 'Phim Bộ';
  let classificationSlug = 'phim-bo';

  const isAnimeOrAnimation = allMetaStrings.some(
    (s) =>
      s.includes('hoạt hình') ||
      s.includes('anime') ||
      s.includes('animation') ||
      s.includes('hoat-hinh')
  );

  const isTvShow = allMetaStrings.some(
    (s) =>
      s.includes('tv show') ||
      s.includes('tvshow') ||
      s.includes('tv-shows') ||
      s.includes('gameshow') ||
      s.includes('truyền hình') ||
      s.includes('show')
  );

  const isAiMovie = allMetaStrings.some(
    (s) =>
      s.includes('phim ai') ||
      s.includes('ai movie') ||
      s.includes('video ai') ||
      formatType.toLowerCase().includes('ai')
  );

  if (isAiMovie) {
    classificationName = 'Phim AI';
    classificationSlug = 'phim-ai';
  } else if (isAnimeOrAnimation) {
    classificationName = 'Hoạt Hình & Anime';
    classificationSlug = 'hoat-hinh';
  } else if (isTvShow) {
    classificationName = 'TV Shows';
    classificationSlug = 'tv-shows';
  } else {
    const isExplicitSingle =
      allMetaStrings.some(
        (s) =>
          s.includes('phim lẻ') ||
          s.includes('phim le') ||
          s.includes('movie') ||
          s.includes('single')
      ) || formatType.toLowerCase().includes('lẻ');

    const isExplicitSeries =
      allMetaStrings.some(
        (s) =>
          s.includes('phim bộ') ||
          s.includes('phim bo') ||
          s.includes('series') ||
          s.includes('drama')
      ) ||
      (typeof movie.total_episodes === 'number' && movie.total_episodes > 1) ||
      (movie.current_episode &&
        (movie.current_episode.toLowerCase().includes('tập') ||
          movie.current_episode.includes('/') ||
          (/\d+/.test(movie.current_episode) &&
            !movie.current_episode.toLowerCase().includes('full'))));

    if (isExplicitSingle && !isExplicitSeries) {
      classificationName = 'Phim Lẻ';
      classificationSlug = 'phim-le';
    } else if (isExplicitSeries) {
      classificationName = 'Phim Bộ';
      classificationSlug = 'phim-bo';
    } else {
      classificationName = 'Phim Bộ';
      classificationSlug = 'phim-bo';
    }
  }

  let countryDisplay = countryName || (movie.country ? String(movie.country) : 'Thái Lan');
  let countrySlug = 'thai-lan';
  const cLower = countryDisplay.toLowerCase();
  if (cLower.includes('thái') || cLower.includes('thai')) countrySlug = 'thai-lan';
  else if (cLower.includes('hàn') || cLower.includes('korea')) countrySlug = 'han-quoc';
  else if (cLower.includes('trung') || cLower.includes('china')) countrySlug = 'trung-quoc';
  else if (cLower.includes('nhật') || cLower.includes('japan')) countrySlug = 'nhat-ban';
  else if (cLower.includes('đài') || cLower.includes('taiwan')) countrySlug = 'dai-loan';
  else if (cLower.includes('âu') || cLower.includes('mỹ') || cLower.includes('us')) countrySlug = 'au-my';
  else if (cLower.includes('việt') || cLower.includes('vietnam')) countrySlug = 'viet-nam';
  else if (cLower.includes('hồng') || cLower.includes('hong')) countrySlug = 'hong-kong';
  else if (cLower.includes('ấn') || cLower.includes('india')) countrySlug = 'an-do';

  return {
    classificationName,
    classificationSlug,
    countryDisplay,
    countrySlug,
  };
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  movies,
  onWatchMovie,
  onViewDetail,
  onBookmarkChanged,
  onSelectCategory,
}) => {
  const { t, translateCountry, translateType, translateStatus } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [saved, setSaved] = useState(false);
  const [direction, setDirection] = useState<number>(1);
  const [hoveredStarIdx, setHoveredStarIdx] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const featuredMovies = movies.slice(0, 10);
  const currentMovie = featuredMovies[currentIndex] || movies[0];
  const activeViewsMetric = resolveActiveViewsMetric(featuredMovies);
  const getMovieDisplayViews = (movie: MovieItem): number =>
    typeof movie.display_views === 'number'
      ? movie.display_views
      : getItemViewsByMetric(movie, activeViewsMetric);

  useEffect(() => {
    if (currentMovie) {
      setSaved(isBookmarked(currentMovie.slug));
    }
  }, [currentMovie]);

  useEffect(() => {
    if (isHovered || featuredMovies.length <= 1) return;
    timerRef.current = setInterval(() => {
      setDirection(1);
      setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
    }, 6500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isHovered, featuredMovies.length]);

  if (!currentMovie) return null;

  const metadata = extractMovieMetadata(currentMovie);
  const allMovieAttrs = extractAllGenresAndCountries(currentMovie);

  const handlePrev = () => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + featuredMovies.length) % featuredMovies.length);
  };

  const handleNext = () => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
  };

  const handleGoTo = (idx: number) => {
    setDirection(idx > currentIndex ? 1 : -1);
    setCurrentIndex(idx);
  };

  const handleToggleSave = () => {
    const newState = toggleBookmark(currentMovie);
    setSaved(newState);
    if (onBookmarkChanged) onBookmarkChanged();
  };

  const bgImage =
    currentMovie.poster_url ||
    currentMovie.thumb_url ||
    'https://placehold.co/1920x800/0d0f18/ffffff?text=Phim+BL';

  const contentSlideVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      x: dir > 0 ? 25 : -25,
    }),
    center: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.45, ease: 'easeOut' },
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: dir > 0 ? -25 : 25,
      transition: { duration: 0.35, ease: 'easeIn' },
    }),
  };

  const translatedType = translateType(metadata.classificationName);
  const translatedCountry = translateCountry(metadata.countryDisplay);
  const translatedStatus = translateStatus(currentMovie.trang_thai || currentMovie.quality || '');

  const rawEpisodeText = (currentMovie.current_episode || (currentMovie.total_episodes ? `${t.watch.episode} ${currentMovie.total_episodes}` : '')).replace(/\s*\([^)]*\)/gi, '').trim();
  const isFullEpisode = !rawEpisodeText || rawEpisodeText.toLowerCase() === 'full' || rawEpisodeText.toLowerCase().includes('trọn bộ') || rawEpisodeText.toLowerCase() === 'hoàn tất';

  // Calculate constellation node coordinates (All 10 stars distributed in orbit around the focal center)
  const totalStars = featuredMovies.length;
  const constellationNodes = featuredMovies.map((movie, idx) => {
    const isActive = idx === currentIndex;
    // Angle around ellipse so that all 10 stars rotate around smoothly when currentIndex changes
    const angle = ((idx - currentIndex) / Math.max(1, totalStars)) * Math.PI * 2 - Math.PI / 2;
    const rx = 44; // percent horizontal radius
    const ry = 42; // percent vertical radius
    const x = 50 + rx * Math.cos(angle);
    const y = 50 + ry * Math.sin(angle);

    return {
      movie,
      idx,
      isActive,
      x,
      y,
      angle,
    };
  });

  return (
    <div
      id="hero-banner-container"
      className="hero-banner relative w-full overflow-hidden bg-transparent transition-all duration-300 pt-[104px] sm:pt-36 lg:pt-40 pb-5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        minHeight: 'auto',
        marginBottom: '0px',
      }}
    >
      {/* Hero Content Container (Pure transparent background - 100% seamless with page cosmic background) */}
      <div className="hero-content hero-content-inner relative z-10 w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-0 pb-2 box-border">
        
        {/* ========================================================================= */}
        {/* MOBILE & TABLET PORTRAIT LAYOUT (< 1024px) */}
        {/* ========================================================================= */}
        <div className="block lg:hidden w-full">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentMovie.slug}
              custom={direction}
              variants={contentSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center space-y-3.5 sm:space-y-4"
            >
              {/* TOP: ACTIVE HERO POSTER WITH CONSTELLATION GLOW */}
              <div
                onClick={() => onWatchMovie(currentMovie.slug)}
                className="relative w-full overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#090d24]/60 backdrop-blur-md shadow-[0_0_30px_rgba(56,189,248,0.25)] group cursor-pointer aspect-[16/10] sm:aspect-[16/9] max-h-[320px]"
              >
                <img
                  src={
                    (currentMovie.poster_url && currentMovie.poster_url.trim()) ||
                    (currentMovie.thumb_url && currentMovie.thumb_url.trim()) ||
                    'https://placehold.co/600x350/121624/ff6b9d?text=Phim+BL'
                  }
                  alt={`${currentMovie.name} – Phim BL Vietsub`}
                  width={640}
                  height={360}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://placehold.co/600x350/121624/ff6b9d?text=Phim+BL';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090d24]/90 via-transparent to-transparent" />

                {/* Top-left Constellation Badge */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 z-10">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] sm:text-xs font-black btn-dammy text-white shadow-md uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 fill-white" />
                    TOP {currentIndex + 1} PHIM HOT TRONG TUẦN
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold bg-[#090d24]/85 text-cyan-200 border border-cyan-400/35 backdrop-blur-md shadow-md shrink-0">
                    <Eye className="w-3 h-3 text-cyan-400" />
                    <span>{formatViewCount(getMovieDisplayViews(currentMovie))}</span>
                  </span>
                </div>

                {/* Center Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full btn-dammy text-white flex items-center justify-center shadow-2xl transform group-hover:scale-110 active:scale-95 transition-transform">
                    <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white ml-0.5" />
                  </div>
                </div>

                {/* Bottom-right Time/Episode Badge */}
                <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                  {currentMovie.time && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#090d24]/80 text-cyan-200 border border-cyan-500/30 backdrop-blur-md">
                      <Clock className="w-3 h-3 text-cyan-400" />
                      {currentMovie.time}
                    </span>
                  )}
                  {currentMovie.current_episode && currentMovie.current_episode.toLowerCase() !== 'full' && (
                    <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-pink-950/80 text-pink-200 border border-pink-500/40 backdrop-blur-md">
                      {currentMovie.current_episode}
                    </span>
                  )}
                </div>
              </div>

              {/* BOTTOM: INFORMATION DETAILS */}
              <div className="w-full text-center space-y-2.5 sm:space-y-3">
                <div onClick={() => onWatchMovie(currentMovie.slug)} className="cursor-pointer group">
                  <h2 className="text-base sm:text-lg font-semibold text-white movie-title-hover tracking-normal font-heading leading-snug drop-shadow-xl">
                    {currentMovie.name}
                  </h2>
                  {currentMovie.original_name && (
                    <p className="text-xs sm:text-sm text-cyan-300 font-semibold mt-0.5 tracking-wide">
                      {currentMovie.original_name}
                    </p>
                  )}
                </div>

                {/* Tags row */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-0.5 max-w-xl mx-auto">
                  {/* 1. Phân loại - Tím */}
                  <button
                    onClick={() => {
                      if (onSelectCategory) {
                        onSelectCategory('type', metadata.classificationSlug, translatedType);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-bold bg-purple-950/80 hover:bg-purple-900/90 text-purple-200 border border-purple-500/60 shadow-[0_0_12px_rgba(168,85,247,0.35)] backdrop-blur-md transition-all active:scale-95 cursor-pointer"
                  >
                    {metadata.classificationSlug === 'phim-ai' ? (
                      <Bot className="w-3 h-3 text-purple-400" />
                    ) : metadata.classificationSlug === 'phim-bo' || metadata.classificationSlug === 'tv-shows' ? (
                      <Tv className="w-3 h-3 text-purple-400" />
                    ) : (
                      <Film className="w-3 h-3 text-purple-400" />
                    )}
                    <span>{translatedType}</span>
                  </button>

                  {/* 2. Quốc gia - Màu riêng từng quốc gia */}
                  {allMovieAttrs.countries.map((c) => {
                    const cStyle = getHeroCountryStyle(c.slug);
                    return (
                      <button
                        key={`mob-country-${c.slug}`}
                        onClick={() => {
                          if (onSelectCategory) {
                            onSelectCategory('country', c.slug, c.name);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-bold ${cStyle.container} border backdrop-blur-md transition-all active:scale-95 cursor-pointer`}
                      >
                        <span className={`text-[10px] sm:text-[11px] uppercase ${cStyle.codeColor}`}>{cStyle.code}</span>
                        <span>{c.name}</span>
                      </button>
                    );
                  })}

                  {/* 3. Trạng thái - Xanh lục Emerald */}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-bold bg-emerald-950/80 text-emerald-200 border border-emerald-500/60 shadow-[0_0_12px_rgba(16,185,129,0.35)] backdrop-blur-md">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>{translatedStatus}</span>
                  </span>

                  {/* 4. Tập hiện tại (Ẩn khi là Full theo yêu cầu) */}
                  {!isFullEpisode && rawEpisodeText && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-bold bg-amber-950/80 text-amber-200 border border-amber-500/60 shadow-[0_0_12px_rgba(245,158,11,0.35)] backdrop-blur-md">
                      <Tv className="w-3 h-3 text-amber-400" />
                      <span>{rawEpisodeText}</span>
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 max-w-xl mx-auto leading-relaxed drop-shadow-md">
                  {currentMovie.description
                    ? currentMovie.description.replace(/<[^>]*>?/gm, '')
                    : 'BLSub • Boys Love & Danmei streaming platform'}
                </p>

                {/* CTA Action Buttons */}
                <div className="flex items-center justify-center gap-2.5 sm:gap-3 pt-1">
                  <button
                    id="hero-btn-watch-mobile"
                    onClick={() => onWatchMovie(currentMovie.slug)}
                    className="flex-1 max-w-[180px] sm:max-w-[200px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl btn-dammy active:scale-95 text-white font-black text-xs sm:text-sm shadow-lg transition-all cursor-pointer uppercase tracking-wider"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>{t.hero.watchNow}</span>
                  </button>

                  <button
                    id="hero-btn-detail-mobile"
                    onClick={() => onViewDetail(currentMovie.slug)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl btn-dammy-subtle text-white font-bold text-xs sm:text-sm cursor-pointer transition-all shadow-sm"
                  >
                    <Info className="w-4 h-4 text-cyan-300" />
                    <span>{t.hero.details}</span>
                  </button>

                  <button
                    id="hero-btn-save-mobile"
                    onClick={handleToggleSave}
                    title={saved ? t.hero.saved : t.hero.bookmark}
                    className={`p-2.5 rounded-2xl transition-all backdrop-blur-md cursor-pointer shadow-md ${
                      saved
                        ? 'btn-dammy text-white scale-105'
                        : 'btn-dammy-subtle text-slate-100 hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-white text-white' : ''}`} />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ========================================================================= */}
        {/* DESKTOP & TABLET LANDSCAPE: CONSTELLATION STAR SYSTEM (>= 1024px) */}
        {/* ========================================================================= */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-12 2xl:gap-16 items-center min-h-[440px] xl:min-h-[480px] 2xl:min-h-[520px]">
          
          {/* LEFT: Text, Metadata, Stats & CTA Actions (Col-span 7) */}
          <div className="lg:col-span-7 xl:col-span-7 2xl:col-span-7 w-full overflow-hidden py-2">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentMovie.slug}
                custom={direction}
                variants={contentSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-3.5 sm:space-y-4"
              >
                {/* Top Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black btn-dammy text-white shadow-lg uppercase tracking-wider">
                    <Star className="w-3.5 h-3.5 fill-white text-white animate-spin" />
                    TOP {currentIndex + 1} PHIM HOT TRONG TUẦN
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#090d24]/80 text-cyan-200 border border-cyan-400/40 backdrop-blur-md shadow-md">
                    <Eye className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{formatViewCount(getMovieDisplayViews(currentMovie))} lượt xem</span>
                  </span>
                </div>

                {/* Title */}
                <div onClick={() => onWatchMovie(currentMovie.slug)} className="cursor-pointer group">
                  <h1 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-black text-white movie-title-hover tracking-tight font-heading leading-snug drop-shadow-2xl">
                    {currentMovie.name}
                  </h1>
                  {currentMovie.original_name && (
                    <p className="text-xs sm:text-sm md:text-base text-cyan-300 font-semibold mt-1 tracking-wide">
                      {currentMovie.original_name}
                    </p>
                  )}
                </div>

                {/* Badges */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5 max-w-3xl 2xl:max-w-4xl">
                  {/* 1. Phân loại - Tím */}
                  <button
                    onClick={() => {
                      if (onSelectCategory) {
                        onSelectCategory('type', metadata.classificationSlug, translatedType);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-950/80 hover:bg-purple-900/90 text-purple-200 border border-purple-500/60 shadow-[0_0_15px_rgba(168,85,247,0.35)] backdrop-blur-md transition-all hover:scale-105 cursor-pointer"
                  >
                    {metadata.classificationSlug === 'phim-ai' ? (
                      <Bot className="w-3.5 h-3.5 text-purple-400" />
                    ) : metadata.classificationSlug === 'phim-bo' || metadata.classificationSlug === 'tv-shows' ? (
                      <Tv className="w-3.5 h-3.5 text-purple-400" />
                    ) : (
                      <Film className="w-3.5 h-3.5 text-purple-400" />
                    )}
                    <span>{translatedType}</span>
                  </button>

                  {/* 2. Quốc gia - Màu riêng từng quốc gia */}
                  {allMovieAttrs.countries.map((c) => {
                    const cStyle = getHeroCountryStyle(c.slug);
                    return (
                      <button
                        key={`desk-country-${c.slug}`}
                        onClick={() => {
                          if (onSelectCategory) {
                            onSelectCategory('country', c.slug, c.name);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold ${cStyle.container} border backdrop-blur-md transition-all hover:scale-105 cursor-pointer`}
                        title={`Xem phim quốc gia ${c.name}`}
                      >
                        <span className={`text-[11px] uppercase ${cStyle.codeColor}`}>{cStyle.code}</span>
                        <span>{c.name}</span>
                      </button>
                    );
                  })}

                  {/* 3. Trạng thái - Xanh lục Emerald */}
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-950/80 text-emerald-200 border border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.35)] backdrop-blur-md">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{translatedStatus}</span>
                  </span>

                  {/* 4. Tập hiện tại (Ẩn khi là Full theo yêu cầu) */}
                  {!isFullEpisode && rawEpisodeText && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-950/80 text-amber-200 border border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.35)] backdrop-blur-md">
                      <Tv className="w-3.5 h-3.5 text-amber-400" />
                      <span>{rawEpisodeText}</span>
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm md:text-base xl:text-lg text-slate-200 line-clamp-3 md:line-clamp-4 max-w-3xl 2xl:max-w-4xl leading-relaxed drop-shadow-md">
                  {currentMovie.description
                    ? currentMovie.description.replace(/<[^>]*>?/gm, '')
                    : 'BLSub • Boys Love & Danmei streaming platform'}
                </p>

                {/* CTA Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
                  <button
                    id="hero-btn-watch-desktop"
                    onClick={() => onWatchMovie(currentMovie.slug)}
                    className="group flex items-center gap-2.5 px-8 sm:px-9 py-3 rounded-2xl btn-dammy text-white font-black text-xs sm:text-sm shadow-xl transition-all duration-200 transform hover:scale-105 cursor-pointer uppercase tracking-wider"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>{t.hero.watchNow}</span>
                  </button>

                  <button
                    id="hero-btn-detail-desktop"
                    onClick={() => onViewDetail(currentMovie.slug)}
                    className="flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl btn-dammy-subtle text-white font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer shadow-md"
                  >
                    <Info className="w-4 h-4 text-cyan-300" />
                    <span>{t.hero.details}</span>
                  </button>

                  <button
                    id="hero-btn-save-desktop"
                    onClick={handleToggleSave}
                    title={saved ? t.hero.saved : t.hero.bookmark}
                    className={`p-3 rounded-2xl transition-all duration-200 backdrop-blur-md cursor-pointer shadow-md ${
                      saved
                        ? 'btn-dammy text-white scale-105'
                        : 'btn-dammy-subtle text-slate-100 hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-white text-white' : ''}`} />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT: INTERACTIVE TOP 10 MOVING CONSTELLATION SYSTEM (Col-span 5) */}
          <div className="lg:col-span-5 xl:col-span-5 2xl:col-span-5 relative w-full h-[430px] xl:h-[480px] 2xl:h-[530px] flex items-center justify-center select-none">
            
            {/* Celestial Ambient Star Rings */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[360px] h-[360px] xl:w-[410px] xl:h-[410px] 2xl:w-[460px] 2xl:h-[460px] rounded-full border border-cyan-400/20 border-dashed animate-[spin_60s_linear_infinite]" />
              <div className="absolute w-[290px] h-[290px] xl:w-[330px] xl:h-[330px] 2xl:w-[380px] 2xl:h-[380px] rounded-full border border-purple-500/25 animate-[spin_45s_linear_infinite_reverse]" />
              <div className="absolute w-[200px] h-[200px] 2xl:w-[240px] 2xl:h-[240px] rounded-full bg-gradient-to-tr from-violet-600/10 via-fuchsia-600/10 to-cyan-400/10 blur-2xl" />
            </div>

            {/* SVG Dynamic Constellation Connection Lines */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="constellation-glow-line" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
                  <stop offset="50%" stopColor="#c084fc" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0.8" />
                </linearGradient>
                <filter id="constellation-ray-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="1.2" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Connecting polygon lines between all 10 constellation stars */}
              {constellationNodes.map((node, i) => {
                const nextNode = constellationNodes[(i + 1) % totalStars];
                return (
                  <g key={`constellation-lines-${node.idx}`}>
                    {/* Ring edge line to next star */}
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={nextNode.x}
                      y2={nextNode.y}
                      stroke={node.isActive || nextNode.isActive ? '#ec4899' : '#818cf8'}
                      strokeWidth={node.isActive || nextNode.isActive ? '0.6' : '0.3'}
                      strokeDasharray={node.isActive || nextNode.isActive ? 'none' : '1.5 1'}
                      opacity={node.isActive || nextNode.isActive ? 0.75 : 0.3}
                      className="transition-all duration-500"
                    />

                    {/* Ray connecting star to the center */}
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={50}
                      y2={50}
                      stroke={node.isActive ? 'url(#constellation-glow-line)' : '#a855f7'}
                      strokeWidth={node.isActive ? '0.7' : hoveredStarIdx === node.idx ? '0.5' : '0.25'}
                      strokeDasharray={node.isActive ? 'none' : '1.5 1'}
                      opacity={node.isActive ? 0.9 : hoveredStarIdx === node.idx ? 0.8 : 0.25}
                      filter={node.isActive ? 'url(#constellation-ray-glow)' : undefined}
                      className="transition-all duration-500"
                    />
                  </g>
                );
              })}
            </svg>

            {/* ALL 10 CONSTELLATION STARS IN ORBIT */}
            {constellationNodes.map((node) => {
              const isCurrent = node.isActive;
              return (
                <div
                  key={`orbit-star-${node.movie.slug}`}
                  onClick={() => handleGoTo(node.idx)}
                  onMouseEnter={() => setHoveredStarIdx(node.idx)}
                  onMouseLeave={() => setHoveredStarIdx(null)}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute cursor-pointer group transition-all duration-700 ${
                    isCurrent ? 'z-30 scale-110' : 'z-20 hover:scale-125'
                  }`}
                  title={`Top ${node.idx + 1}: ${node.movie.name} (${formatViewCount(getMovieDisplayViews(node.movie))} lượt xem)`}
                >
                  {/* Glowing Orbit Particle Ring */}
                  <div className="relative flex items-center justify-center">
                    {/* Active pulse aura */}
                    <div
                      className={`absolute -inset-2 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-400 blur-md transition-opacity duration-300 ${
                        isCurrent
                          ? 'opacity-90 animate-pulse'
                          : 'opacity-0 group-hover:opacity-80'
                      }`}
                    />

                    {/* Star Thumbnail Disc */}
                    <div
                      className={`relative rounded-full p-0.5 transition-all duration-300 ${
                        isCurrent
                          ? 'w-11 h-11 xl:w-12 xl:h-12 bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-400 shadow-[0_0_20px_rgba(236,72,153,0.7)] ring-2 ring-white/80'
                          : 'w-9 h-9 xl:w-10 xl:h-10 bg-gradient-to-tr from-cyan-400/80 via-purple-500/80 to-pink-500/80 shadow-[0_0_12px_rgba(56,189,248,0.4)]'
                      }`}
                    >
                      <img
                        src={
                          (node.movie.thumb_url && node.movie.thumb_url.trim()) ||
                          (node.movie.poster_url && node.movie.poster_url.trim()) ||
                          'https://placehold.co/100x100/121624/ff6b9d?text=*'
                        }
                        alt={node.movie.name}
                        className="w-full h-full object-cover rounded-full"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://placehold.co/100x100/121624/ff6b9d?text=*';
                        }}
                      />

                      {/* Rank Star Badge */}
                      <span
                        className={`absolute -bottom-1 -right-1 rounded-full text-white font-black flex items-center justify-center border shadow-md ${
                          isCurrent
                            ? 'w-5 h-5 bg-gradient-to-r from-pink-500 to-purple-600 text-[10px] border-white'
                            : 'w-4 h-4 btn-dammy text-[9px] border-white/40'
                        }`}
                      >
                        {node.idx + 1}
                      </span>
                    </div>

                    {/* Starlight Flare on active or hover */}
                    <Sparkles
                      className={`absolute -top-2 -left-2 w-3.5 h-3.5 text-cyan-300 transition-opacity duration-200 animate-spin ${
                        isCurrent
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      }`}
                    />

                    {/* Floating Tooltip Label */}
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-lg bg-[#090d24]/95 border border-cyan-400/50 text-[10.5px] font-bold text-cyan-200 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-40 backdrop-blur-md">
                      #{node.idx + 1} · {node.movie.name.slice(0, 16)}... · {formatViewCount(getMovieDisplayViews(node.movie))} lượt xem
                    </div>
                  </div>
                </div>
              );
            })}

            {/* FOCAL ACTIVE CONSTELLATION STAR (Phóng to hình poster hoành tráng) */}
            <div className="relative z-20 flex items-center justify-center">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={currentMovie.slug}
                  initial={{ scale: 0.85, opacity: 0, rotate: direction > 0 ? 3 : -3 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.85, opacity: 0, rotate: direction > 0 ? -3 : 3 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  onClick={() => onWatchMovie(currentMovie.slug)}
                  className="relative group cursor-pointer"
                >
                  {/* Radiant Cosmic Aura around the Zoomed Poster */}
                  <div className="absolute -inset-3 bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-400 rounded-2xl blur-xl opacity-60 group-hover:opacity-90 transition-opacity duration-500 animate-pulse pointer-events-none" />

                  {/* Main Zoomed Card Container */}
                  <div
                    className="relative overflow-hidden rounded-2xl border-2 border-cyan-400/50 bg-[#090d24]/80 backdrop-blur-md shadow-[0_0_35px_rgba(56,189,248,0.4)] transition-transform duration-300 group-hover:scale-[1.03]"
                    style={{
                      width: '230px',
                      height: '345px',
                    }}
                  >
                    <img
                      src={
                        (currentMovie.thumb_url && currentMovie.thumb_url.trim()) ||
                        (currentMovie.poster_url && currentMovie.poster_url.trim()) ||
                        'https://placehold.co/300x450/121624/ff6b9d?text=Phim+BL'
                      }
                      alt={`${currentMovie.name} – Phim BL Vietsub`}
                      width={230}
                      height={345}
                      fetchPriority="high"
                      decoding="async"
                      className="w-full h-full object-cover rounded-2xl transform group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://placehold.co/300x450/121624/ff6b9d?text=Phim+BL';
                      }}
                    />

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090d24]/90 via-transparent to-transparent opacity-80 group-hover:opacity-40 transition-opacity" />

                    {/* Top Constellation Rank Star Badge */}
                    <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1 px-2.5 py-1 rounded-xl btn-dammy text-white text-xs font-black shadow-lg uppercase border border-white/30">
                      <Star className="w-3.5 h-3.5 fill-white text-white animate-spin" />
                      <span>TOP {currentIndex + 1}</span>
                    </div>
                    <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 px-2 py-1 rounded-xl bg-[#090d24]/85 text-cyan-200 text-[10.5px] font-bold border border-cyan-400/40 backdrop-blur-md shadow-lg">
                      <Eye className="w-3 h-3 text-cyan-400" />
                      <span>{formatViewCount(getMovieDisplayViews(currentMovie))}</span>
                    </div>

                    {/* Bottom Title Bar on Card */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 text-center">
                      <p className="text-xs font-bold text-white truncate drop-shadow-md">
                        {currentMovie.name}
                      </p>
                      <p className="text-[10px] text-cyan-300 font-medium truncate">
                        {currentMovie.original_name || 'BLSub Official'}
                      </p>
                    </div>

                    {/* Hover Play Button Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                      <div className="w-12 h-12 rounded-full btn-dammy text-white flex items-center justify-center shadow-2xl transform scale-75 group-hover:scale-100 transition-transform">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* INTERACTIVE CONSTELLATION STAR TRAIL / CAROUSEL CONTROLS */}
        {/* ========================================================================= */}
        {featuredMovies.length > 1 && (
          <div className="hidden sm:flex relative items-center justify-center mt-4 sm:mt-6 pt-3 border-t border-purple-500/20 w-full">
            
            {/* Constellation Star Trail (10 Interconnected Stars with Navigation) */}
            <div className="relative flex items-center justify-center gap-1.5 sm:gap-2.5 overflow-x-auto py-1 max-w-full scrollbar-none px-2">
              
              {/* Prev Button on Left */}
              <button
                onClick={handlePrev}
                className="p-1.5 sm:p-2 rounded-xl btn-dammy-subtle hover:btn-dammy text-white transition-all duration-200 transform hover:scale-105 active:scale-95 cursor-pointer shadow-md shrink-0 mr-1"
                title={t.watch.previousEpisode}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Star Nodes Trail Container */}
              <div className="relative flex items-center justify-center gap-1.5 sm:gap-2.5 shrink-0 py-1">
                {/* Luminous Connecting Constellation Line behind nodes */}
                <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-violet-500/30 via-cyan-400/40 to-pink-500/30 pointer-events-none" />

                {featuredMovies.map((movie, idx) => {
                  const isActive = idx === currentIndex;
                  return (
                    <button
                      key={`trail-star-${movie.slug}`}
                      onClick={() => handleGoTo(idx)}
                      className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all duration-300 cursor-pointer shrink-0 ${
                        isActive
                          ? 'btn-dammy text-white shadow-[0_0_15px_rgba(217,70,239,0.5)] scale-105 font-black border border-white/40'
                          : 'bg-[#090d24]/70 border border-cyan-400/20 text-slate-300 hover:text-white hover:border-cyan-400/60'
                      }`}
                      title={`Top ${idx + 1}: ${movie.name} (${formatViewCount(getMovieDisplayViews(movie))} lượt xem)`}
                    >
                      <Star
                        className={`w-3 h-3 ${
                          isActive ? 'fill-white text-white animate-pulse' : 'text-cyan-400'
                        }`}
                      />
                      <span className="text-xs">#{idx + 1}</span>
                      {isActive && (
                        <span className="hidden sm:inline text-xs font-semibold max-w-[100px] truncate text-cyan-100">
                          {movie.name}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Next Button on Right */}
              <button
                onClick={handleNext}
                className="p-1.5 sm:p-2 rounded-xl btn-dammy-subtle hover:btn-dammy text-white transition-all duration-200 transform hover:scale-105 active:scale-95 cursor-pointer shadow-md shrink-0 ml-1"
                title={t.watch.nextEpisode}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
