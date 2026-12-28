import React, { useState, useEffect } from 'react';
import {
  Bookmark,
  History,
  Trash2,
  Play,
  X,
  Clock,
  AlertCircle,
  Film,
  BookOpen,
  Book,
  CheckCircle2,
} from 'lucide-react';
import { BookmarkItem, WatchHistoryItem } from '../types/movie';
import {
  clearWatchHistory,
  clearAllBookmarks,
  removeWatchHistoryItem,
  toggleBookmark,
  getComicBookmarks,
  getNovelBookmarks,
  removeComicBookmark,
  removeNovelBookmark,
  clearAllComicBookmarks,
  clearAllNovelBookmarks,
  ComicBookmarkItem,
  NovelBookmarkItem,
} from '../services/storage';
import {
  getReadingHistory,
  removeReadingHistory,
  clearReadingHistory,
  ReadingHistoryItem,
} from '../services/readingHistory';
import { useLanguage } from '../context/LanguageContext';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';

interface FavoritesHistoryModalProps {
  isOpen: boolean;
  initialTab?: 'favorites' | 'history';
  bookmarks: BookmarkItem[];
  history: WatchHistoryItem[];
  onClose: () => void;
  onSelectMovie: (slug: string) => void;
  onSelectComic?: (slug: string) => void;
  onSelectNovel?: (slug: string) => void;
  onReadComicChapter?: (slug: string, chapterNum: number) => void;
  onReadNovelChapter?: (slug: string, chapterNum: number) => void;
  onRefreshData: () => void;
}

type MediaFilter = 'all' | 'movies' | 'comics' | 'novels';

export const FavoritesHistoryModal: React.FC<FavoritesHistoryModalProps> = ({
  isOpen,
  initialTab = 'favorites',
  bookmarks,
  history,
  onClose,
  onSelectMovie,
  onSelectComic,
  onSelectNovel,
  onReadComicChapter,
  onReadNovelChapter,
  onRefreshData,
}) => {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'favorites' | 'history'>(initialTab);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');

  // Local state for bookmarks
  const [localMovieBookmarks, setLocalMovieBookmarks] = useState<BookmarkItem[]>(bookmarks || []);
  const [localComicBookmarks, setLocalComicBookmarks] = useState<ComicBookmarkItem[]>([]);
  const [localNovelBookmarks, setLocalNovelBookmarks] = useState<NovelBookmarkItem[]>([]);

  // Local state for history
  const [localWatchHistory, setLocalWatchHistory] = useState<WatchHistoryItem[]>(history || []);
  const [localReadingHistory, setLocalReadingHistory] = useState<ReadingHistoryItem[]>([]);

  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  // Sync and load data when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setIsConfirmingClear(false);
      setLocalMovieBookmarks(bookmarks || []);
      setLocalWatchHistory(history || []);
      setLocalComicBookmarks(getComicBookmarks());
      setLocalNovelBookmarks(getNovelBookmarks());
      setLocalReadingHistory(getReadingHistory());
    }
  }, [isOpen, initialTab, bookmarks, history]);

  if (!isOpen) return null;

  // Counts
  const totalFavoritesCount =
    localMovieBookmarks.length + localComicBookmarks.length + localNovelBookmarks.length;

  const totalHistoryCount =
    localWatchHistory.length + localReadingHistory.length;

  // Delete Bookmark Handlers
  const handleRemoveMovieBookmark = (e: React.MouseEvent, item: BookmarkItem) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark({
      slug: item.slug,
      name: item.name,
      thumb_url: item.poster_url,
      poster_url: item.poster_url,
    });
    setLocalMovieBookmarks((prev) => prev.filter((b) => b.slug !== item.slug));
    onRefreshData();
  };

  const handleRemoveComicBookmark = (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    removeComicBookmark(slug);
    setLocalComicBookmarks((prev) => prev.filter((c) => c.slug !== slug));
    onRefreshData();
  };

  const handleRemoveNovelBookmark = (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    removeNovelBookmark(slug);
    setLocalNovelBookmarks((prev) => prev.filter((n) => n.slug !== slug));
    onRefreshData();
  };

  const handleClearBookmarks = () => {
    if (mediaFilter === 'movies') {
      clearAllBookmarks();
      setLocalMovieBookmarks([]);
    } else if (mediaFilter === 'comics') {
      clearAllComicBookmarks();
      setLocalComicBookmarks([]);
    } else if (mediaFilter === 'novels') {
      clearAllNovelBookmarks();
      setLocalNovelBookmarks([]);
    } else {
      clearAllBookmarks();
      clearAllComicBookmarks();
      clearAllNovelBookmarks();
      setLocalMovieBookmarks([]);
      setLocalComicBookmarks([]);
      setLocalNovelBookmarks([]);
    }
    setIsConfirmingClear(false);
    onRefreshData();
  };

  // Delete History Handlers
  const handleRemoveWatchHistory = (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    removeWatchHistoryItem(slug);
    setLocalWatchHistory((prev) => prev.filter((h) => h.slug !== slug));
    onRefreshData();
  };

  const handleRemoveReadingHistory = (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    removeReadingHistory(slug);
    setLocalReadingHistory((prev) => prev.filter((r) => r.slug !== slug));
    onRefreshData();
  };

  const handleClearHistory = () => {
    if (mediaFilter === 'movies') {
      clearWatchHistory();
      setLocalWatchHistory([]);
    } else if (mediaFilter === 'comics') {
      const remaining = localReadingHistory.filter((r) => r.type !== 'comic');
      setLocalReadingHistory(remaining);
      localReadingHistory
        .filter((r) => r.type === 'comic')
        .forEach((r) => removeReadingHistory(r.slug));
    } else if (mediaFilter === 'novels') {
      const remaining = localReadingHistory.filter((r) => r.type !== 'novel');
      setLocalReadingHistory(remaining);
      localReadingHistory
        .filter((r) => r.type === 'novel')
        .forEach((r) => removeReadingHistory(r.slug));
    } else {
      clearWatchHistory();
      clearReadingHistory();
      setLocalWatchHistory([]);
      setLocalReadingHistory([]);
    }
    setIsConfirmingClear(false);
    onRefreshData();
  };

  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return 'Vừa xong';
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    return `${Math.floor(diff / 86400)} ngày trước`;
  };

  // Filtered lists
  const showMovies = mediaFilter === 'all' || mediaFilter === 'movies';
  const showComics = mediaFilter === 'all' || mediaFilter === 'comics';
  const showNovels = mediaFilter === 'all' || mediaFilter === 'novels';

  // Combined History for chronological sorting
  type UnifiedHistoryItem =
    | {
        kind: 'movie';
        slug: string;
        title: string;
        cover: string;
        badge: string;
        extra: string;
        timestamp: number;
      }
    | {
        kind: 'comic';
        slug: string;
        title: string;
        cover: string;
        badge: string;
        extra: string;
        chapterNumber: number;
        timestamp: number;
      }
    | {
        kind: 'novel';
        slug: string;
        title: string;
        cover: string;
        badge: string;
        extra: string;
        chapterNumber: number;
        timestamp: number;
      };

  const unifiedHistoryList: UnifiedHistoryItem[] = [];

  if (showMovies) {
    localWatchHistory.forEach((h) => {
      unifiedHistoryList.push({
        kind: 'movie',
        slug: h.slug,
        title: h.name,
        cover: h.thumb_url || h.poster_url || '',
        badge: `${t.player.episode} ${h.episodeName}`,
        extra: h.serverName || 'Vietsub',
        timestamp: h.timestamp,
      });
    });
  }

  if (showComics) {
    localReadingHistory
      .filter((r) => r.type === 'comic')
      .forEach((r) => {
        unifiedHistoryList.push({
          kind: 'comic',
          slug: r.slug,
          title: r.title,
          cover: r.cover,
          badge: `Chap ${r.chapterNumber}`,
          extra: r.totalChapters ? `Tổng ${r.totalChapters} chap` : 'Đang đọc',
          chapterNumber: r.chapterNumber,
          timestamp: r.lastReadAt || r.timestamp,
        });
      });
  }

  if (showNovels) {
    localReadingHistory
      .filter((r) => r.type === 'novel')
      .forEach((r) => {
        unifiedHistoryList.push({
          kind: 'novel',
          slug: r.slug,
          title: r.title,
          cover: r.cover,
          badge: `Chương ${r.chapterNumber}`,
          extra: r.totalChapters ? `Tổng ${r.totalChapters} chương` : 'Đang đọc',
          chapterNumber: r.chapterNumber,
          timestamp: r.lastReadAt || r.timestamp,
        });
      });
  }

  unifiedHistoryList.sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[88vh] bg-[#070a1c] border border-purple-500/30 rounded-2xl shadow-[0_0_50px_rgba(139,92,246,0.25)] flex flex-col overflow-hidden">
        {/* Modal Header: Tabs (Đã Lưu & Lịch Sử) */}
        <div className="p-3.5 sm:p-4 border-b border-purple-500/20 flex items-center justify-between gap-2 bg-[#040611]/85 backdrop-blur-md">
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Tab: ĐÃ LƯU */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('favorites');
                setIsConfirmingClear(false);
              }}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'favorites'
                  ? 'btn-dammy text-white shadow-lg'
                  : 'btn-dammy-subtle hover:btn-dammy text-slate-300 hover:text-white'
              }`}
            >
              <Bookmark className="w-4 h-4 text-pink-300" />
              <span>Đã Lưu ({totalFavoritesCount})</span>
            </button>

            {/* Tab: LỊCH SỬ (TÍCH HỢP) */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('history');
                setIsConfirmingClear(false);
              }}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'history'
                  ? 'btn-dammy text-white shadow-lg'
                  : 'btn-dammy-subtle hover:btn-dammy text-slate-300 hover:text-white'
              }`}
            >
              <History className="w-4 h-4 text-cyan-300" />
              <span>Lịch Sử ({totalHistoryCount})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white btn-dammy-subtle hover:btn-dammy transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Filters: Tất cả / Phim / Truyện Tranh / Tiểu Thuyết */}
        <div className="px-4 py-2.5 bg-[#05081a] border-b border-white/5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <button
              type="button"
              onClick={() => setMediaFilter('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                mediaFilter === 'all'
                  ? 'bg-white/20 text-white border border-white/30'
                  : 'text-slate-400 hover:text-white bg-white/5'
              }`}
            >
              Tất Cả
            </button>

            <button
              type="button"
              onClick={() => setMediaFilter('movies')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                mediaFilter === 'movies'
                  ? 'bg-violet-600/40 text-violet-200 border border-violet-400/50'
                  : 'text-slate-400 hover:text-white bg-white/5'
              }`}
            >
              <Film className="w-3 h-3 text-violet-400" />
              <span>
                Phim BL (
                {activeTab === 'favorites' ? localMovieBookmarks.length : localWatchHistory.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMediaFilter('comics')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                mediaFilter === 'comics'
                  ? 'bg-cyan-600/40 text-cyan-200 border border-cyan-400/50'
                  : 'text-slate-400 hover:text-white bg-white/5'
              }`}
            >
              <BookOpen className="w-3 h-3 text-cyan-400" />
              <span>
                Truyện Tranh (
                {activeTab === 'favorites'
                  ? localComicBookmarks.length
                  : localReadingHistory.filter((r) => r.type === 'comic').length}
                )
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMediaFilter('novels')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                mediaFilter === 'novels'
                  ? 'bg-pink-600/40 text-pink-200 border border-pink-400/50'
                  : 'text-slate-400 hover:text-white bg-white/5'
              }`}
            >
              <Book className="w-3 h-3 text-pink-400" />
              <span>
                Tiểu Thuyết (
                {activeTab === 'favorites'
                  ? localNovelBookmarks.length
                  : localReadingHistory.filter((r) => r.type === 'novel').length}
                )
              </span>
            </button>
          </div>

          {/* Clear All Action */}
          <div>
            {isConfirmingClear ? (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-purple-950/80 border border-purple-500/40 text-xs animate-in fade-in">
                <AlertCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-cyan-200 font-medium hidden sm:inline">Xác nhận xóa?</span>
                <button
                  type="button"
                  onClick={activeTab === 'favorites' ? handleClearBookmarks : handleClearHistory}
                  className="px-2.5 py-0.5 rounded-lg btn-dammy text-white font-bold text-[11px] cursor-pointer"
                >
                  Xóa
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingClear(false)}
                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 text-[11px] cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsConfirmingClear(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg btn-dammy-subtle hover:btn-dammy text-white text-[11px] font-bold transition-all cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Xóa hết</span>
              </button>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 custom-scrollbar bg-[#050713]">
          {/* ====================================================
              TAB 1: ĐÃ LƯU (FAVORITES)
             ==================================================== */}
          {activeTab === 'favorites' && (
            <div className="space-y-6">
              {/* Movies Section */}
              {showMovies && localMovieBookmarks.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-violet-300 font-bold text-xs uppercase tracking-wider">
                    <Film className="w-3.5 h-3.5 text-violet-400" />
                    <span>Phim BL Đã Lưu ({localMovieBookmarks.length})</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                    {localMovieBookmarks.map((item) => (
                      <a
                        key={item.slug}
                        href={buildContentHref('movie', item.slug)}
                        onClick={(e) => {
                          if (!isPlainLeftClick(e)) return;
                          e.preventDefault();
                          onClose();
                          onSelectMovie(item.slug);
                        }}
                        className="group relative rounded-xl overflow-hidden bg-[#070a1c] border border-violet-500/20 hover:border-violet-400 transition-all cursor-pointer flex flex-col hover:scale-102 duration-200 shadow-md"
                      >
                        <div className="aspect-[2/3] w-full relative bg-[#040611] rounded-t-xl overflow-hidden">
                          <img
                            src={
                              (item.thumb_url && item.thumb_url.trim()) ||
                              (item.poster_url && item.poster_url.trim()) ||
                              'https://placehold.co/300x450/070a1c/38bdf8?text=Phim+BL'
                            }
                            alt={item.name}
                            className="w-full h-full object-cover object-center rounded-t-xl group-hover:scale-105 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={(e) => handleRemoveMovieBookmark(e, item)}
                            title="Xóa khỏi danh sách lưu"
                            className="absolute top-2 right-2 p-1.5 rounded-lg btn-dammy text-white transition-all cursor-pointer shadow-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-2.5">
                          <h5 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-violet-300">
                            {item.name}
                          </h5>
                          <p className="text-[10.5px] text-violet-400/80 truncate mt-0.5">
                            {item.current_episode || item.quality || 'HD'}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Comics Section */}
              {showComics && localComicBookmarks.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-wider">
                    <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Truyện Tranh Đã Lưu ({localComicBookmarks.length})</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                    {localComicBookmarks.map((comic) => (
                      <a
                        key={comic.slug}
                        href={buildContentHref('comic', comic.slug)}
                        onClick={(e) => {
                          if (!isPlainLeftClick(e)) return;
                          e.preventDefault();
                          onClose();
                          if (onSelectComic) onSelectComic(comic.slug);
                        }}
                        className="group relative rounded-xl overflow-hidden bg-[#070a1c] border border-cyan-500/20 hover:border-cyan-400 transition-all cursor-pointer flex flex-col hover:scale-102 duration-200 shadow-md"
                      >
                        <div className="aspect-[3/4] w-full relative bg-[#040611] rounded-t-xl overflow-hidden">
                          <img
                            src={comic.cover}
                            alt={comic.title}
                            className="w-full h-full object-cover object-center rounded-t-xl group-hover:scale-105 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={(e) => handleRemoveComicBookmark(e, comic.slug)}
                            title="Xóa khỏi danh sách lưu"
                            className="absolute top-2 right-2 p-1.5 rounded-lg btn-dammy text-white transition-all cursor-pointer shadow-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-2.5">
                          <h5 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-cyan-300">
                            {comic.title}
                          </h5>
                          <p className="text-[10.5px] text-cyan-400/80 truncate mt-0.5">
                            {comic.latestChapter || 'Truyện Tranh'}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Novels Section */}
              {showNovels && localNovelBookmarks.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-pink-300 font-bold text-xs uppercase tracking-wider">
                    <Book className="w-3.5 h-3.5 text-pink-400" />
                    <span>Tiểu Thuyết Đã Lưu ({localNovelBookmarks.length})</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                    {localNovelBookmarks.map((novel) => (
                      <a
                        key={novel.slug}
                        href={buildContentHref('novel', novel.slug)}
                        onClick={(e) => {
                          if (!isPlainLeftClick(e)) return;
                          e.preventDefault();
                          onClose();
                          if (onSelectNovel) onSelectNovel(novel.slug);
                        }}
                        className="group relative rounded-xl overflow-hidden bg-[#070a1c] border border-pink-500/20 hover:border-pink-400 transition-all cursor-pointer flex flex-col hover:scale-102 duration-200 shadow-md"
                      >
                        <div className="aspect-[3/4] w-full relative bg-[#040611] rounded-t-xl overflow-hidden">
                          <img
                            src={novel.cover}
                            alt={novel.title}
                            className="w-full h-full object-cover object-center rounded-t-xl group-hover:scale-105 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={(e) => handleRemoveNovelBookmark(e, novel.slug)}
                            title="Xóa khỏi danh sách lưu"
                            className="absolute top-2 right-2 p-1.5 rounded-lg btn-dammy text-white transition-all cursor-pointer shadow-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-2.5">
                          <h5 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-pink-300">
                            {novel.title}
                          </h5>
                          <p className="text-[10.5px] text-pink-400/80 truncate mt-0.5">
                            {novel.author} • {novel.latestChapter || 'Full 30 Chương'}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state when no bookmarks match */}
              {((showMovies && localMovieBookmarks.length === 0) || !showMovies) &&
                ((showComics && localComicBookmarks.length === 0) || !showComics) &&
                ((showNovels && localNovelBookmarks.length === 0) || !showNovels) && (
                  <div className="text-center py-16 space-y-3">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mx-auto text-slate-500">
                      <Bookmark className="w-7 h-7 text-cyan-400" />
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-white">Chưa có tác phẩm nào được lưu</h4>
                    <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
                      Hãy bấm biểu tượng dấu trang (Bookmark) ở phim, truyện tranh hoặc tiểu thuyết để lưu lại xem sau!
                    </p>
                  </div>
                )}
            </div>
          )}

          {/* ====================================================
              TAB 2: LỊCH SỬ (HISTORY INTEGRATED)
             ==================================================== */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              {unifiedHistoryList.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mx-auto text-slate-500">
                    <History className="w-7 h-7 text-cyan-400" />
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-white">Lịch sử xem & đọc trống</h4>
                  <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
                    Các tập phim, chương truyện tranh và tiểu thuyết bạn đang thưởng thức sẽ được tự động ghi nhớ tại đây.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-purple-500/15">
                  {unifiedHistoryList.map((item, idx) => (
                    <a
                      key={`${item.kind}-${item.slug}-${idx}`}
                      href={buildContentHref(item.kind, item.slug)}
                      onClick={(e) => {
                        if (!isPlainLeftClick(e)) return;
                        e.preventDefault();
                        onClose();
                        if (item.kind === 'movie') {
                          onSelectMovie(item.slug);
                        } else if (item.kind === 'comic') {
                          if (onReadComicChapter) {
                            onReadComicChapter(item.slug, item.chapterNumber);
                          } else if (onSelectComic) {
                            onSelectComic(item.slug);
                          }
                        } else if (item.kind === 'novel') {
                          if (onReadNovelChapter) {
                            onReadNovelChapter(item.slug, item.chapterNumber);
                          } else if (onSelectNovel) {
                            onSelectNovel(item.slug);
                          }
                        }
                      }}
                      className="py-3 flex items-center justify-between gap-4 hover:bg-white/[0.04] px-3 rounded-xl transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={
                            item.cover ||
                            'https://placehold.co/100x140/070a1c/38bdf8?text=BLSub'
                          }
                          alt={item.title}
                          className="w-12 h-16 object-cover object-center rounded-lg shrink-0 bg-[#040611] border border-white/10"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={`text-[9.5px] px-2 py-0.2 rounded font-black tracking-wide uppercase ${
                                item.kind === 'movie'
                                  ? 'bg-violet-950 text-violet-300 border border-violet-500/40'
                                  : item.kind === 'comic'
                                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                                  : 'bg-pink-950 text-pink-300 border border-pink-500/40'
                              }`}
                            >
                              {item.kind === 'movie'
                                ? 'Phim BL'
                                : item.kind === 'comic'
                                ? 'Truyện Tranh'
                                : 'Tiểu Thuyết'}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTimeAgo(item.timestamp)}
                            </span>
                          </div>

                          <h5 className="text-xs sm:text-sm font-bold text-white group-hover:text-cyan-300 truncate">
                            {item.title}
                          </h5>

                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                            <span className="px-2 py-0.5 rounded-md btn-dammy-subtle text-white text-[11px] font-bold">
                              {item.badge}
                            </span>
                            <span className="text-slate-400 text-[11px]">
                              {item.extra}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl btn-dammy text-white text-xs sm:text-sm font-bold shadow-md group-hover:scale-105 transition-all cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" />
                          <span className="hidden sm:inline">
                            {item.kind === 'movie' ? 'Xem tiếp' : 'Đọc tiếp'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            if (item.kind === 'movie') {
                              handleRemoveWatchHistory(e, item.slug);
                            } else {
                              handleRemoveReadingHistory(e, item.slug);
                            }
                          }}
                          title="Xóa khỏi lịch sử"
                          className="p-2 rounded-xl text-slate-500 hover:text-white hover:btn-dammy transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
