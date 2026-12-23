import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Info,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Star,
  Globe,
  Tag,
  Layers,
  Eye,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import { isComicBookmarked, toggleComicBookmark, isNovelBookmarked, toggleNovelBookmark } from '../services/storage';
import { normalizeImageUrl } from '../services/imageUtils';
import {
  getCurrentChapterLabel,
  getPrimaryStoryGenre,
  getStoryStatusLabel,
  isStoryCompleted,
} from '../utils/storyHelpers';
import {
  formatViewCount,
  getItemViewsByMetric,
  resolveActiveViewsMetric,
} from '../services/weeklyRankingService';

interface StoryHeroBannerProps {
  type: 'comic' | 'novel';
  items: (ComicItem | NovelItem)[];
  onReadItem: (slug: string) => void;
  onViewDetail: (slug: string) => void;
  onBookmarkChanged?: () => void;
  onSelectCategoryFilter?: (filterType: 'genre' | 'country' | 'status', value: string) => void;
}

export const StoryHeroBanner: React.FC<StoryHeroBannerProps> = ({
  type,
  items,
  onReadItem,
  onViewDetail,
  onBookmarkChanged,
  onSelectCategoryFilter,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [saved, setSaved] = useState(false);
  const [direction, setDirection] = useState<number>(1);
  const [hoveredStarIdx, setHoveredStarIdx] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const featuredItems = items.slice(0, 10);
  const currentItem = featuredItems[currentIndex] || items[0];
  const activeViewsMetric = resolveActiveViewsMetric(featuredItems);
  const getItemDisplayViews = (item: ComicItem | NovelItem): number =>
    typeof item.display_views === 'number'
      ? item.display_views
      : getItemViewsByMetric(item, activeViewsMetric);

  const isComic = type === 'comic';
  const typeLabel = isComic ? 'TRUYỆN TRANH' : 'TIỂU THUYẾT';
  const accentColor = isComic ? 'cyan' : 'pink';

  useEffect(() => {
    if (currentItem) {
      setSaved(
        isComic
          ? isComicBookmarked(currentItem.slug)
          : isNovelBookmarked(currentItem.slug)
      );
    }
  }, [currentItem, isComic]);

  useEffect(() => {
    if (isHovered || featuredItems.length <= 1) return;
    timerRef.current = setInterval(() => {
      setDirection(1);
      setCurrentIndex((prev) => (prev + 1) % featuredItems.length);
    }, 6500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isHovered, featuredItems.length]);

  if (!currentItem) return null;

  const handlePrev = () => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + featuredItems.length) % featuredItems.length);
  };

  const handleNext = () => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % featuredItems.length);
  };

  const handleGoTo = (idx: number) => {
    setDirection(idx > currentIndex ? 1 : -1);
    setCurrentIndex(idx);
  };

  const handleToggleSave = () => {
    if (isComic) {
      const newState = toggleComicBookmark(currentItem as ComicItem);
      setSaved(newState);
    } else {
      const newState = toggleNovelBookmark(currentItem as NovelItem);
      setSaved(newState);
    }
    if (onBookmarkChanged) onBookmarkChanged();
  };

  const rawCover = (currentItem as any).anh_bia || currentItem.cover;
  const coverUrl = normalizeImageUrl(rawCover);
  const rawHorizontalBanner = (currentItem as any).banner?.trim() || rawCover;
  const horizontalHeroUrl = normalizeImageUrl(rawHorizontalBanner);
  const displayTitle = (currentItem as any).ten_truyen || currentItem.title;
  const displayAuthor = (currentItem as any).tac_gia || currentItem.author || 'Đang cập nhật';
  const displaySynopsis =
    (currentItem as any).noi_dung || currentItem.synopsis || 'Tác phẩm Boys Love đặc sắc.';
  const displayCountry = (currentItem as any).quoc_gia || (currentItem as any).country || 'BL';
  const isCompleted = isStoryCompleted(currentItem);
  const statusLabel = getStoryStatusLabel(currentItem);
  const primaryGenre = getPrimaryStoryGenre(currentItem);
  const { label: currentChapterLabel, fullTitle: currentChapterFull } = getCurrentChapterLabel(currentItem);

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

  // Constellation Nodes (10 stars orbit)
  const totalStars = featuredItems.length;
  const constellationNodes = featuredItems.map((item, idx) => {
    const isActive = idx === currentIndex;
    const angle = ((idx - currentIndex) / Math.max(1, totalStars)) * Math.PI * 2 - Math.PI / 2;
    const rx = 44;
    const ry = 42;
    const x = 50 + rx * Math.cos(angle);
    const y = 50 + ry * Math.sin(angle);

    return {
      item,
      idx,
      isActive,
      x,
      y,
      angle,
    };
  });

  return (
    <div
      id={`${type}-hero-banner-container`}
      className="hero-banner relative w-full overflow-hidden bg-transparent transition-all duration-300 pt-28 sm:pt-24 lg:pt-28"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        minHeight: 'auto',
        paddingBottom: '20px',
        marginBottom: '0px',
      }}
    >
      <div className="hero-content hero-content-inner relative z-10 w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-0 pb-2 box-border">
        
        {/* MOBILE & TABLET HORIZONTAL LAYOUT (< 1024px) - Đồng bộ hero ngang của phim */}
        <div className="block lg:hidden w-full max-w-2xl mx-auto">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentItem.slug}
              custom={direction}
              variants={contentSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center space-y-3.5 sm:space-y-4"
            >
              {/* Active Horizontal Poster */}
              <div
                onClick={() => onReadItem(currentItem.slug)}
                className={`relative w-full overflow-hidden rounded-2xl border ${
                  isComic
                    ? 'border-cyan-400/30 shadow-[0_0_30px_rgba(56,189,248,0.25)]'
                    : 'border-pink-400/30 shadow-[0_0_30px_rgba(236,72,153,0.25)]'
                } bg-[#090d24]/60 backdrop-blur-md group cursor-pointer aspect-[16/10] sm:aspect-[16/9] max-h-[320px]`}
              >
                <img
                  src={horizontalHeroUrl}
                  alt={`${displayTitle} – ${isComic ? 'Truyện tranh BL' : 'Tiểu thuyết đam mỹ'}${primaryGenre ? ` ${primaryGenre}` : ''}`}
                  width={640}
                  height={360}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover object-[50%_25%] group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://placehold.co/600x350/121624/ff6b9d?text=BLSub.top';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090d24]/90 via-transparent to-transparent" />

                {/* Top-left Badge */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 z-10">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] sm:text-xs font-black btn-dammy text-white shadow-md uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 fill-white" />
                    TOP {currentIndex + 1} {typeLabel} HOT TRONG TUẦN
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold bg-[#090d24]/85 text-cyan-200 border border-cyan-400/35 backdrop-blur-md shadow-md shrink-0">
                    <Eye className="w-3 h-3 text-cyan-400" />
                    <span>{formatViewCount(getItemDisplayViews(currentItem))}</span>
                  </span>
                </div>

                {/* Center Read Button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full btn-dammy text-white flex items-center justify-center shadow-2xl transform group-hover:scale-110 active:scale-95 transition-transform">
                    <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                </div>

                {/* Bottom-right Country & Chapter Badge */}
                <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                  {displayCountry && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#090d24]/80 text-cyan-200 border border-cyan-500/30 backdrop-blur-md">
                      <Globe className="w-3 h-3 text-cyan-400" />
                      {displayCountry}
                    </span>
                  )}
                  {currentChapterLabel && (
                    <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-pink-950/80 text-pink-200 border border-pink-500/40 backdrop-blur-md">
                      {currentChapterLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="w-full text-center space-y-2.5 sm:space-y-3">
                <div onClick={() => onViewDetail(currentItem.slug)} className="cursor-pointer group">
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-normal font-heading leading-snug drop-shadow-xl group-hover:text-cyan-300 transition-colors">
                    {displayTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-cyan-300 font-semibold mt-0.5 tracking-wide">
                    {displayAuthor}
                  </p>
                </div>

                {/* Tags row: Quốc gia, 1 thể loại, Trạng thái, Chương hiện tại */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-0.5 max-w-xl mx-auto">
                  {/* Quốc gia */}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-indigo-950/80 text-indigo-200 border border-indigo-500/60 backdrop-blur-md">
                    <Globe className="w-3 h-3 text-indigo-400" />
                    <span>{displayCountry}</span>
                  </span>

                  {/* 1 Nhãn thể loại */}
                  {primaryGenre && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-purple-950/80 text-purple-200 border border-purple-500/60 backdrop-blur-md">
                      <Tag className="w-3 h-3 text-purple-400" />
                      <span>{primaryGenre}</span>
                    </span>
                  )}

                  {/* Trạng thái */}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold backdrop-blur-md border ${
                      isCompleted
                        ? 'bg-rose-950/80 text-rose-200 border-rose-500/60'
                        : 'bg-emerald-950/80 text-emerald-200 border-emerald-500/60'
                    }`}
                  >
                    <Sparkles className={`w-3 h-3 ${isCompleted ? 'text-rose-400' : 'text-emerald-400'}`} />
                    <span>{statusLabel}</span>
                  </span>

                  {/* Chương hiện tại */}
                  <span
                    title={currentChapterFull}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-bold bg-amber-950/80 text-amber-200 border border-amber-500/60 shadow-[0_0_12px_rgba(245,158,11,0.35)] backdrop-blur-md"
                  >
                    <Layers className="w-3 h-3 text-amber-400" />
                    <span>{currentChapterLabel}</span>
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 max-w-xl mx-auto leading-relaxed drop-shadow-md">
                  {displaySynopsis.replace(/<[^>]*>?/gm, '')}
                </p>

                {/* CTA Action Buttons */}
                <div className="flex items-center justify-center gap-2.5 sm:gap-3 pt-1">
                  <button
                    onClick={() => onReadItem(currentItem.slug)}
                    className="flex-1 max-w-[180px] sm:max-w-[200px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl btn-dammy active:scale-95 text-white font-black text-xs sm:text-sm shadow-lg transition-all cursor-pointer uppercase tracking-wider"
                  >
                    <BookOpen className="w-4 h-4 text-white" />
                    <span>ĐỌC NGAY</span>
                  </button>

                  <button
                    onClick={() => onViewDetail(currentItem.slug)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl btn-dammy-subtle text-white font-bold text-xs sm:text-sm cursor-pointer transition-all shadow-sm"
                  >
                    <Info className="w-4 h-4 text-cyan-300" />
                    <span>Chi Tiết</span>
                  </button>

                  <button
                    onClick={handleToggleSave}
                    title={saved ? 'Đã lưu' : 'Lưu tác phẩm'}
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

        {/* DESKTOP & TABLET LANDSCAPE: CONSTELLATION STAR SYSTEM (>= 1024px) */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-12 2xl:gap-16 items-center min-h-[440px] xl:min-h-[480px] 2xl:min-h-[520px]">
          
          {/* LEFT: Text & CTA Actions (Col-span 7) */}
          <div className="lg:col-span-7 xl:col-span-7 2xl:col-span-7 w-full overflow-hidden py-2">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentItem.slug}
                custom={direction}
                variants={contentSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-3.5 sm:space-y-4"
              >
                {/* Top Badge */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black btn-dammy text-white shadow-lg uppercase tracking-wider">
                    <Star className="w-3.5 h-3.5 fill-white text-white animate-spin" />
                    TOP {currentIndex + 1} {typeLabel} HOT TRONG TUẦN
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#090d24]/80 text-cyan-200 border border-cyan-400/40 backdrop-blur-md shadow-md">
                    <Eye className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{formatViewCount(getItemDisplayViews(currentItem))} lượt xem</span>
                  </span>
                </div>

                {/* Title */}
                <div onClick={() => onViewDetail(currentItem.slug)} className="cursor-pointer group">
                  <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-black text-white group-hover:text-cyan-300 transition-colors tracking-tight font-heading leading-snug drop-shadow-2xl">
                    {displayTitle}
                  </h1>
                  <p className="text-sm sm:text-base text-cyan-300 font-semibold mt-1 tracking-wide">
                    Tác giả: {displayAuthor}
                  </p>
                </div>

                {/* Tags row: Quốc gia, 1 nhãn thể loại, Trạng thái, Chương hiện tại */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5 max-w-3xl 2xl:max-w-4xl">
                  {/* Quốc gia */}
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-950/80 text-indigo-200 border border-indigo-500/60 shadow-[0_0_14px_rgba(99,102,241,0.3)] backdrop-blur-md">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{displayCountry}</span>
                  </span>

                  {/* 1 Nhãn thể loại */}
                  {primaryGenre && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-950/80 text-purple-200 border border-purple-500/60 shadow-[0_0_15px_rgba(168,85,247,0.35)] backdrop-blur-md">
                      <Tag className="w-3.5 h-3.5 text-purple-400" />
                      <span>{primaryGenre}</span>
                    </span>
                  )}

                  {/* Trạng thái */}
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold backdrop-blur-md border ${
                      isCompleted
                        ? 'bg-rose-950/80 text-rose-200 border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.35)]'
                        : 'bg-emerald-950/80 text-emerald-200 border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                    }`}
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isCompleted ? 'text-rose-400' : 'text-emerald-400'}`} />
                    <span>{statusLabel}</span>
                  </span>

                  {/* Chương hiện tại */}
                  <span
                    title={currentChapterFull}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-950/80 text-amber-200 border border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.35)] backdrop-blur-md"
                  >
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>{currentChapterLabel}</span>
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm md:text-base xl:text-lg text-slate-200 line-clamp-3 md:line-clamp-4 max-w-3xl 2xl:max-w-4xl leading-relaxed drop-shadow-md">
                  {displaySynopsis.replace(/<[^>]*>?/gm, '')}
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
                  <button
                    onClick={() => onReadItem(currentItem.slug)}
                    className="group flex items-center gap-2.5 px-8 sm:px-9 py-3 rounded-2xl btn-dammy text-white font-black text-xs sm:text-sm shadow-xl transition-all duration-200 transform hover:scale-105 cursor-pointer uppercase tracking-wider"
                  >
                    <BookOpen className="w-4 h-4 text-white" />
                    <span>ĐỌC NGAY</span>
                  </button>

                  <button
                    onClick={() => onViewDetail(currentItem.slug)}
                    className="flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl btn-dammy-subtle text-white font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer shadow-md"
                  >
                    <Info className="w-4 h-4 text-cyan-300" />
                    <span>Chi Tiết</span>
                  </button>

                  <button
                    onClick={handleToggleSave}
                    title={saved ? 'Đã lưu' : 'Lưu tác phẩm'}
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

          {/* RIGHT: INTERACTIVE TOP 10 CONSTELLATION SYSTEM (Col-span 5) */}
          <div className="lg:col-span-5 xl:col-span-5 2xl:col-span-5 relative w-full h-[430px] xl:h-[480px] 2xl:h-[530px] flex items-center justify-center select-none">
            
            {/* Celestial Ambient Star Rings */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[360px] h-[360px] xl:w-[410px] xl:h-[410px] 2xl:w-[460px] 2xl:h-[460px] rounded-full border border-cyan-400/20 border-dashed animate-[spin_60s_linear_infinite]" />
              <div className="absolute w-[290px] h-[290px] xl:w-[330px] xl:h-[330px] 2xl:w-[380px] 2xl:h-[380px] rounded-full border border-purple-500/25 animate-[spin_45s_linear_infinite_reverse]" />
              <div className={`absolute w-[200px] h-[200px] 2xl:w-[240px] 2xl:h-[240px] rounded-full bg-gradient-to-tr ${
                isComic ? 'from-cyan-600/15 via-purple-600/15 to-pink-400/15' : 'from-pink-600/15 via-purple-600/15 to-amber-400/15'
              } blur-2xl`} />
            </div>

            {/* SVG Dynamic Constellation Lines */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id={`${type}-glow-line`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={isComic ? '#38bdf8' : '#f472b6'} stopOpacity="0.8" />
                  <stop offset="50%" stopColor="#c084fc" stopOpacity="0.9" />
                  <stop offset="100%" stopColor={isComic ? '#ec4899' : '#fbbf24'} stopOpacity="0.8" />
                </linearGradient>
              </defs>

              {constellationNodes.map((node, i) => {
                const nextNode = constellationNodes[(i + 1) % totalStars];
                return (
                  <g key={`star-line-${node.idx}`}>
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
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={50}
                      y2={50}
                      stroke={node.isActive ? `url(#${type}-glow-line)` : '#a855f7'}
                      strokeWidth={node.isActive ? '0.7' : hoveredStarIdx === node.idx ? '0.5' : '0.25'}
                      strokeDasharray={node.isActive ? 'none' : '1.5 1'}
                      opacity={node.isActive ? 0.9 : hoveredStarIdx === node.idx ? 0.8 : 0.25}
                      className="transition-all duration-500"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Orbit Stars */}
            {constellationNodes.map((node) => {
              const isCurrent = node.isActive;
              const starCover = normalizeImageUrl((node.item as any).anh_bia || node.item.cover);
              const starTitle = (node.item as any).ten_truyen || node.item.title;

              return (
                <div
                  key={`star-disc-${node.item.slug}`}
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
                  title={`Top ${node.idx + 1}: ${starTitle} (${formatViewCount(getItemDisplayViews(node.item))} lượt xem)`}
                >
                  <div className="relative flex items-center justify-center">
                    <div
                      className={`absolute -inset-2 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-400 blur-md transition-opacity duration-300 ${
                        isCurrent ? 'opacity-90 animate-pulse' : 'opacity-0 group-hover:opacity-80'
                      }`}
                    />

                    <div
                      className={`relative rounded-full p-0.5 transition-all duration-300 ${
                        isCurrent
                          ? 'w-11 h-11 xl:w-12 xl:h-12 bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-400 shadow-[0_0_20px_rgba(236,72,153,0.7)] ring-2 ring-white/80'
                          : 'w-9 h-9 xl:w-10 xl:h-10 bg-gradient-to-tr from-cyan-400/80 via-purple-500/80 to-pink-500/80 shadow-[0_0_12px_rgba(56,189,248,0.4)]'
                      }`}
                    >
                      <img
                        src={starCover}
                        alt={starTitle}
                        className="w-full h-full object-cover rounded-full"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://placehold.co/100x100/121624/ff6b9d?text=*';
                        }}
                      />

                      <div
                        className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black shadow-md ${
                          isCurrent
                            ? 'btn-dammy text-white'
                            : 'bg-[#0b0f2a] text-cyan-300 border border-cyan-400/40'
                        }`}
                      >
                        {node.idx + 1}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* FOCAL ACTIVE CONSTELLATION POSTER (Phóng to hình poster hoành tráng & hiệu ứng xoay lướt) */}
            <div className="relative z-25 flex items-center justify-center">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={currentItem.slug}
                  initial={{ scale: 0.85, opacity: 0, rotate: direction > 0 ? 3 : -3 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.85, opacity: 0, rotate: direction > 0 ? -3 : 3 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  onClick={() => onReadItem(currentItem.slug)}
                  className="relative group cursor-pointer"
                >
                  {/* Radiant Cosmic Aura around the Zoomed Poster */}
                  <div
                    className={`absolute -inset-3 rounded-2xl blur-xl opacity-60 group-hover:opacity-90 transition-opacity duration-500 animate-pulse pointer-events-none ${
                      isComic
                        ? 'bg-gradient-to-r from-cyan-500 via-purple-600 to-pink-500'
                        : 'bg-gradient-to-r from-pink-500 via-purple-600 to-rose-400'
                    }`}
                  />

                  {/* Main Zoomed Card Container */}
                  <div
                    className={`relative overflow-hidden rounded-2xl border-2 ${
                      isComic ? 'border-cyan-400/50' : 'border-pink-400/50'
                    } bg-[#090d24]/80 backdrop-blur-md shadow-[0_0_40px_rgba(56,189,248,0.35)] transition-transform duration-300 group-hover:scale-[1.03]`}
                    style={{
                      width: '230px',
                      height: '345px',
                    }}
                  >
                    <img
                      src={coverUrl}
                      alt={`${displayTitle} – ${isComic ? 'Truyện tranh BL' : 'Tiểu thuyết đam mỹ'}${primaryGenre ? ` ${primaryGenre}` : ''}`}
                      width={230}
                      height={345}
                      fetchPriority="high"
                      decoding="async"
                      className="w-full h-full object-cover rounded-2xl transform group-hover:scale-105 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://placehold.co/300x450/121624/ff6b9d?text=BLSub.top';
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
                      <span>{formatViewCount(getItemDisplayViews(currentItem))}</span>
                    </div>

                    {/* Bottom Title Bar on Card */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 text-center">
                      <p className="text-xs font-bold text-white truncate drop-shadow-md">
                        {displayTitle}
                      </p>
                      <p className="text-[10px] text-cyan-300 font-medium truncate">
                        {displayAuthor}
                      </p>
                    </div>

                    {/* Hover Read Button Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                      <div className="w-12 h-12 rounded-full btn-dammy text-white flex items-center justify-center shadow-2xl transform scale-75 group-hover:scale-100 transition-transform">
                        <BookOpen className="w-5 h-5 text-white" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* BOTTOM QUICK CONSTELLATION SELECTOR STRIP */}
        <div className="hidden sm:flex relative mt-4 sm:mt-6 pt-3 border-t border-white/10 items-center justify-center gap-1.5 sm:gap-2">
          <button
            onClick={handlePrev}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
            aria-label="Tác phẩm trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto scrollbar-none py-1">
            {featuredItems.map((item, idx) => {
              const isActive = idx === currentIndex;
              const itemTitle = (item as any).ten_truyen || item.title;
              return (
                <button
                  key={`bottom-strip-${item.slug}`}
                  onClick={() => handleGoTo(idx)}
                  title={`Top ${idx + 1}: ${itemTitle} (${formatViewCount(getItemDisplayViews(item))} lượt xem)`}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                    isActive
                      ? 'btn-dammy text-white shadow-md scale-105'
                      : 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/5'
                  }`}
                >
                  <Star className={`w-3 h-3 ${isActive ? 'fill-white text-white' : 'text-slate-500'}`} />
                  <span>#{idx + 1}</span>
                  {isActive && <span className="hidden md:inline truncate max-w-[120px]">{itemTitle}</span>}
                </button>
              );
            })}
          </div>

          <button
            onClick={handleNext}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
            aria-label="Tác phẩm kế tiếp"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
