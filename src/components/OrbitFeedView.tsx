import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Film,
  BookOpen,
  Book,
  Search,
  RefreshCw,
  Compass,
  Layers,
  Sparkles,
} from 'lucide-react';
import { BloomOrbitFeedItem } from '../types/orbitFeed';
import { OrbitFeedCard } from './OrbitFeedCard';
import { MovieItem } from '../types/movie';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import {
  mapMovieToFeedItem,
  mapComicToFeedItem,
  mapNovelToFeedItem,
  interleaveFeedItems,
} from '../services/orbitFeedHelper';
import { fetchLiveComics } from '../services/comicService';
import { fetchLiveNovels } from '../services/novelService';
import { getAllBLMovies } from '../services/api';
import {
  isBookmarked,
  toggleBookmark,
  isComicBookmarked,
  toggleComicBookmark,
  isNovelBookmarked,
  toggleNovelBookmark,
} from '../services/storage';

type FilterTab = 'all' | 'movie' | 'comic' | 'novel';

interface OrbitFeedViewProps {
  onNavigateMovies: () => void;
  onNavigateComics: () => void;
  onNavigateNovels: () => void;
  onSelectMovie: (slug: string) => void;
  onSelectComic: (slug: string) => void;
  onSelectNovel: (slug: string) => void;
  onRefreshCounters?: () => void;
}

export const OrbitFeedView: React.FC<OrbitFeedViewProps> = ({
  onNavigateMovies,
  onNavigateComics,
  onNavigateNovels,
  onSelectMovie,
  onSelectComic,
  onSelectNovel,
  onRefreshCounters,
}) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Raw fetched items
  const [allFeedItems, setAllFeedItems] = useState<BloomOrbitFeedItem[]>([]);

  // Infinite scroll pagination
  const [visibleCount, setVisibleCount] = useState(12);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Bookmarks cache map for reactive bookmark toggle
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  const loaderRef = useRef<HTMLDivElement>(null);

  // Refresh bookmarks set
  const refreshBookmarksState = useCallback(() => {
    const set = new Set<string>();
    allFeedItems.forEach((item) => {
      if (item.type === 'movie' && isBookmarked(item.slug)) set.add(item.id);
      if (item.type === 'comic' && isComicBookmarked(item.slug)) set.add(item.id);
      if (item.type === 'novel' && isNovelBookmarked(item.slug)) set.add(item.id);
    });
    setBookmarkedIds(set);
  }, [allFeedItems]);

  // Initial load from Google Sheets & APIs
  const loadAllData = async (forceRefresh = false) => {
    if (forceRefresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const [moviesData, comicsData, novelsData] = await Promise.all([
        getAllBLMovies().catch((err) => {
          console.warn('[SocialFeed] Error fetching movies:', err);
          return [] as MovieItem[];
        }),
        fetchLiveComics(forceRefresh).catch((err) => {
          console.warn('[SocialFeed] Error fetching comics:', err);
          return [] as ComicItem[];
        }),
        fetchLiveNovels(forceRefresh).catch((err) => {
          console.warn('[SocialFeed] Error fetching novels:', err);
          return [] as NovelItem[];
        }),
      ]);

      const mappedMovies = moviesData.map(mapMovieToFeedItem);
      const mappedComics = comicsData.map(mapComicToFeedItem);
      const mappedNovels = novelsData.map(mapNovelToFeedItem);

      // Balanced interleave
      const combined = interleaveFeedItems(mappedMovies, mappedComics, mappedNovels);
      setAllFeedItems(combined);
    } catch (err) {
      console.error('[SocialFeed] Load failed:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    refreshBookmarksState();
  }, [allFeedItems, refreshBookmarksState]);

  // Filter based on active tab and search query
  const filteredItems = useMemo(() => {
    let list = allFeedItems;

    if (activeTab !== 'all') {
      list = list.filter((item) => item.type === activeTab);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.subTitle && item.subTitle.toLowerCase().includes(q)) ||
          (item.authorOrDirector && item.authorOrDirector.toLowerCase().includes(q)) ||
          item.genres.some((g) => g.toLowerCase().includes(q)) ||
          (item.summary && item.summary.toLowerCase().includes(q))
      );
    }

    return list;
  }, [allFeedItems, activeTab, searchQuery]);

  // Paginated visible items
  const visibleItems = useMemo(() => {
    return filteredItems.slice(0, visibleCount);
  }, [filteredItems, visibleCount]);

  // Infinite scroll intersection observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && visibleCount < filteredItems.length && !isLoadingMore) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setVisibleCount((prev) => prev + 8);
            setIsLoadingMore(false);
          }, 300);
        }
      },
      { threshold: 0.1 }
    );

    const currentLoader = loaderRef.current;
    if (currentLoader) {
      observer.observe(currentLoader);
    }

    return () => {
      if (currentLoader) observer.unobserve(currentLoader);
    };
  }, [visibleCount, filteredItems.length, isLoadingMore]);

  // Bookmark toggler for cards
  const handleToggleBookmark = (item: BloomOrbitFeedItem) => {
    if (item.type === 'movie') {
      toggleBookmark({
        slug: item.slug,
        name: item.title,
        poster_url: item.cover,
        thumb_url: item.cover,
        original_name: item.subTitle,
      } as any);
    } else if (item.type === 'comic') {
      toggleComicBookmark({
        slug: item.slug,
        title: item.title,
        cover: item.cover,
        author: item.authorOrDirector,
      } as any);
    } else if (item.type === 'novel') {
      toggleNovelBookmark({
        slug: item.slug,
        title: item.title,
        cover: item.cover,
        author: item.authorOrDirector,
      } as any);
    }

    // Update local state
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });

    if (onRefreshCounters) onRefreshCounters();
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 box-border pb-16">
      {/* HEADER BANNER: BẢNG TIN TÁC PHẨM & THẢO LUẬN */}
      <div className="relative overflow-hidden rounded-3xl p-5 sm:p-7 bg-slate-900/80 border border-white/10 shadow-xl backdrop-blur-xl mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>BẢNG TIN CỘNG ĐỒNG BLSUB.top</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white font-heading tracking-normal">
              Bảng Tin Tác Phẩm & Bình Luận
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Cập nhật liên tục các bộ Phim, Truyện Tranh và Tiểu Thuyết Boys&apos; Love mới nhất. Lướt newfeed, đọc tóm tắt và cùng tham gia bình luận thảo luận trực tiếp!
            </p>
          </div>

          {/* Nút làm mới & Lối tắt chuyên mục */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={onNavigateMovies}
              className="px-3 py-1.5 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 border border-pink-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Film className="w-3.5 h-3.5 text-pink-400" />
              <span>Phim</span>
            </button>
            <button
              onClick={onNavigateComics}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span>Truyện Tranh</span>
            </button>
            <button
              onClick={onNavigateNovels}
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Book className="w-3.5 h-3.5 text-amber-400" />
              <span>Tiểu Thuyết</span>
            </button>
            <button
              onClick={() => loadAllData(true)}
              disabled={isRefreshing}
              title="Làm mới bảng tin"
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 border border-white/10 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* THANH CHUYỂN TAB Ở ĐẦU TRANG: [Tất Cả] • [Phim] • [Truyện Tranh] • [Tiểu Thuyết] */}
      <div className="sticky top-20 sm:top-24 z-20 mb-6 p-2 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-white/10 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Bộ lọc tab chuẩn mạng xã hội */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/50'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tất Cả</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 text-slate-200">
              {allFeedItems.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('movie')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'movie'
                ? 'bg-pink-600 text-white shadow-md shadow-pink-950/50'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Film className="w-3.5 h-3.5 text-pink-300" />
            <span>Phim</span>
          </button>

          <button
            onClick={() => setActiveTab('comic')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'comic'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/50'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
            <span>Truyện Tranh</span>
          </button>

          <button
            onClick={() => setActiveTab('novel')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'novel'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-950/50'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Book className="w-3.5 h-3.5 text-amber-300" />
            <span>Tiểu Thuyết</span>
          </button>
        </div>

        {/* Ô tìm kiếm bài viết trên bảng tin */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm trên bảng tin..."
            className="w-full bg-black/40 border border-white/10 focus:border-cyan-400 rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-white placeholder-slate-400 outline-none transition-all"
          />
        </div>
      </div>

      {/* DANH SÁCH BÀI ĐĂNG (POST FEED) */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-4">
          <div className="w-10 h-10 rounded-full border-3 border-cyan-400/30 border-t-cyan-400 animate-spin" />
          <p className="text-sm text-slate-300 font-medium">
            Đang tải bảng tin tác phẩm...
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-slate-900/60 rounded-3xl border border-white/10 p-8">
          <Compass className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-base font-semibold text-white">Không tìm thấy bài viết phù hợp</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Hãy thử tìm kiếm với từ khóa khác hoặc chuyển sang tab thể loại khác.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleItems.map((item) => (
            <OrbitFeedCard
              key={item.id}
              item={item}
              onOpenMovie={onSelectMovie}
              onOpenComic={onSelectComic}
              onOpenNovel={onSelectNovel}
              isBookmarked={bookmarkedIds.has(item.id)}
              onToggleBookmark={handleToggleBookmark}
            />
          ))}

          {/* CUỘN VÔ TẬN (INFINITE SCROLL LOADER) */}
          <div ref={loaderRef} className="py-8 text-center">
            {isLoadingMore ? (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 border border-white/10 text-cyan-300 text-xs font-semibold shadow-md">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tải thêm bài viết...</span>
              </div>
            ) : visibleCount >= filteredItems.length ? (
              <div className="text-xs text-slate-500 font-medium">
                Bạn đã xem hết các bài viết ({filteredItems.length} tác phẩm).
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
