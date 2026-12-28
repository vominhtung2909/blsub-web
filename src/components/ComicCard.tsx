import React, { useEffect, useState } from 'react';
import { BookOpen, Bookmark, Globe } from 'lucide-react';
import { ComicItem } from '../types/comic';
import { isComicBookmarked, toggleComicBookmark } from '../services/storage';
import { normalizeImageUrl } from '../services/imageUtils';
import { getStatusBadgeStyle } from '../utils/movieBadgeHelpers';
import {
  getCurrentChapterLabel,
  getStoryStatusLabel,
  isStoryCompleted,
} from '../utils/storyHelpers';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';

interface ComicCardProps {
  comic: ComicItem;
  onSelect: (slug: string) => void;
  onBookmarkChanged?: () => void;
  contentTypeLabel?: string;
}

export const ComicCard: React.FC<ComicCardProps> = ({
  comic,
  onSelect,
  onBookmarkChanged,
  contentTypeLabel,
}) => {
  const [isSaved, setIsSaved] = useState(() => isComicBookmarked(comic.slug));
  const [imgLoaded, setImgLoaded] = useState(false);

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const state = toggleComicBookmark(comic);
    setIsSaved(state);
    if (onBookmarkChanged) onBookmarkChanged();
  };

  const comicHref = buildContentHref('comic', comic.slug);

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    onSelect(comic.slug);
  };

  // Trạng thái & chương hiện cập nhật đồng bộ với trang tiểu thuyết
  const isCompleted = isStoryCompleted(comic);
  const statusLabel = getStoryStatusLabel(comic);
  const { label: chapterBadge, fullTitle: chapterFullTitle } = getCurrentChapterLabel(comic);

  const rawCover = String(comic.anh_bia || comic.cover || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
  const normalizedCover = rawCover ? normalizeImageUrl(rawCover).trim() : '';
  const fallbackCover = 'https://placehold.co/300x450/121624/ff6b9d?text=BLSub+Comic';
  const coverUrl = normalizedCover || fallbackCover;
  const displayTitle = (comic.ten_truyen || comic.title || '').trim();
  const displayAuthor = (comic.tac_gia || comic.author || 'Đang cập nhật').trim();
  const displayCountry = (comic.quoc_gia || comic.country || 'Đang cập nhật').trim();

  useEffect(() => {
    setImgLoaded(false);
  }, [coverUrl]);

  return (
    <a
      id={`comic-card-${comic.slug}`}
      href={comicHref}
      onClick={handleCardClick}
      className="group relative flex flex-col rounded-xl overflow-hidden bg-[#090d1f]/85 backdrop-blur-md border border-purple-500/20 hover:border-cyan-400/60 shadow-lg shadow-black/60 hover:shadow-[0_0_28px_rgba(56,189,248,0.35)] transition-all duration-300 transform hover:-translate-y-1.5 hover:scale-[1.03] cursor-pointer select-none"
    >
      {/* Poster Image Container */}
      <div className="poster-container relative aspect-[2/3] w-full overflow-hidden bg-[#060814] rounded-t-xl">
        {!imgLoaded && (
          <div className="absolute inset-0 bg-[#0d122b] animate-pulse flex items-center justify-center">
            <span className="text-[10px] text-cyan-400/70 font-mono tracking-widest uppercase">
              Đang tải...
            </span>
          </div>
        )}

        <img
          key={coverUrl}
          src={coverUrl}
          alt={`${displayTitle}${comic.genres?.length ? ` – Truyện tranh BL ${comic.genres.slice(0, 2).join(', ')}` : ' – Truyện tranh BL'}`}
          width={300}
          height={450}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setImgLoaded(true)}
          className={`w-full h-full object-cover object-center rounded-t-xl transition-transform duration-500 group-hover:scale-105 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          onError={(e) => {
            if (e.currentTarget.dataset.fallbackApplied === '1') return;
            e.currentTarget.dataset.fallbackApplied = '1';
            e.currentTarget.src = fallbackCover;
            setImgLoaded(true);
          }}
        />

        {/* Top Badges: Góc trái = Chương hiện cập nhật | Góc phải = Trạng thái */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1.5 z-10 pointer-events-none">
          <span
            title={chapterFullTitle}
            className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-500 text-white shadow-md shadow-violet-900/60 border border-white/20 max-w-[48%] truncate"
          >
            {chapterBadge}
          </span>

          <span
            title={statusLabel}
            className={`px-2 py-0.5 rounded-md text-[11px] font-bold backdrop-blur-md max-w-[50%] truncate border ${getStatusBadgeStyle(
              statusLabel,
              isCompleted
            )}`}
          >
            {statusLabel}
          </span>
        </div>

        {contentTypeLabel && (
          <span className="absolute bottom-2.5 left-2.5 z-10 pointer-events-none px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#070a1c]/85 backdrop-blur-md text-cyan-200 border border-cyan-400/40 shadow-md">
            {contentTypeLabel}
          </span>
        )}

        {/* Floating Quick Bookmark Button */}
        <button
          type="button"
          onClick={handleBookmark}
          title={isSaved ? 'Xóa khỏi tủ truyện' : 'Lưu truyện'}
          className={`absolute bottom-2.5 right-2.5 z-20 p-2 rounded-xl backdrop-blur-md transition-all duration-200 cursor-pointer shadow-md ${
            isSaved
              ? 'btn-dammy opacity-100 scale-105'
              : 'bg-[#070919]/80 text-slate-300 hover:text-white btn-dammy-subtle hover:btn-dammy opacity-0 group-hover:opacity-100'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-white text-white' : ''}`} />
        </button>

        {/* Hover Gradient Overlay with Glowing Read Icon */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050713]/95 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-10 pointer-events-none">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full btn-dammy text-white flex items-center justify-center shadow-2xl shadow-violet-600/60 transform scale-75 group-hover:scale-100 transition-transform duration-300 border border-white/40">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-md" />
          </div>
        </div>
      </div>

      {/* Card Info Details: Tên truyện, Tác giả, và hàng dưới Quốc gia giống card phim trang chủ */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between bg-[#080b1d] text-center border-t border-purple-500/10">
        <div className="w-full text-center">
          <h3
            title={displayTitle}
            className="text-sm sm:text-[15px] font-bold text-white movie-title-hover line-clamp-1 leading-snug text-center mx-auto"
          >
            {displayTitle}
          </h3>
          <p
            title={displayAuthor}
            className="text-xs sm:text-[13px] text-purple-200/60 font-medium truncate mt-1 text-center mx-auto"
          >
            {displayAuthor}
          </p>
        </div>

        {/* Thông tin phía dưới: Quốc gia & Nút đọc ngay */}
        <div className="flex items-center justify-between gap-1.5 mt-2 sm:mt-2.5 pt-2 sm:pt-2.5 border-t border-purple-500/15 text-xs sm:text-[13px] text-slate-400 min-w-0">
          <span
            title={displayCountry}
            className="flex items-center gap-1.5 min-w-0 truncate text-slate-300"
          >
            <Globe className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate font-medium">{displayCountry}</span>
          </span>
          <span className="text-cyan-300 group-hover:text-pink-300 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-all shrink-0 whitespace-nowrap text-xs sm:text-[13px]">
            Đọc ngay <BookOpen className="w-3 h-3 shrink-0" />
          </span>
        </div>
      </div>
    </a>
  );
};
