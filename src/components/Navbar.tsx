import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bookmark,
  X,
  Film,
  ArrowRight,
  BookOpen,
  Book,
  Zap,
  RotateCcw,
  Flower2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Category, MovieItem } from '../types/movie';
import { searchQuickSuggestions, GENRES, COUNTRIES } from '../services/api';
import {
  searchUnifiedContent,
  UnifiedCategory,
  UnifiedSearchResultItem,
} from '../services/unifiedSearch';
import { getCategoryStyle } from '../utils/categoryHelpers';
import { UNIVERSAL_GENRES } from '../types/universe';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';
import {
  ContextualSubHeader,
  COMIC_GENRE_OPTIONS,
  COMIC_COUNTRY_OPTIONS,
  NOVEL_GENRE_OPTIONS,
  NOVEL_STATUS_OPTIONS,
} from './ContextualSubHeader';

const APP_AVATAR_URL =
  'https://i.postimg.cc/mDbBJ4SG/z6859167247794-6d9c3bca7be3f1d827aeba837e8c845a.jpg';

export interface NavbarProps {
  currentView: string;
  onNavigateHome: () => void;
  onNavigateMovies: () => void;
  onNavigateComics: () => void;
  onNavigateNovels: () => void;
  onSelectUniversalGenre?: (slug: string) => void;
  activeModule?: 'home' | 'movies' | 'comics' | 'novels' | 'universe';
  onOpenFavorites: () => void;
  onOpenHistory?: () => void;
  onOpenSourceCode?: () => void;
  onSelectCategory: (type: 'type' | 'genre' | 'country', value: string, label: string) => void;
  onSearch: (query: string) => void;
  onSelectMovie: (slug: string) => void;
  onSelectComic?: (slug: string) => void;
  onSelectNovel?: (slug: string) => void;
  onSearchRealtime?: (query: string) => void;
  activeFilter: { type: string; value: string; label: string };
  favoritesCount: number;
  historyCount?: number;
  genres?: Category[];
  countries?: Category[];
  // Comic / Novel sub-filters
  onSelectComicFilter?: (
    filterType: 'all' | 'sort' | 'genre' | 'country' | 'status',
    value: string
  ) => void;
  activeComicSort?: string;
  activeComicGenre?: string;
  activeComicCountry?: string;
  activeComicStatus?: string;
  onSelectNovelFilter?: (
    filterType: 'all' | 'sort' | 'genre' | 'country' | 'status',
    value: string
  ) => void;
  activeNovelSort?: string;
  activeNovelGenre?: string;
  activeNovelCountry?: string;
  activeNovelStatus?: string;
  // Community Feed props
  activeCommunityTag?: string;
  onSelectCommunityTag?: (tag: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigateHome,
  onNavigateMovies,
  onNavigateComics,
  onNavigateNovels,
  onSelectUniversalGenre,
  activeModule = 'home',
  onOpenFavorites,
  onOpenHistory,
  onSelectCategory,
  onSearch,
  onSelectMovie,
  onSelectComic,
  onSelectNovel,
  onSearchRealtime,
  activeFilter,
  favoritesCount,
  historyCount = 0,
  genres = GENRES,
  countries = COUNTRIES,
  onSelectComicFilter,
  activeComicSort = 'updated',
  activeComicGenre = 'all',
  activeComicCountry = 'all',
  activeComicStatus = 'all',
  onSelectNovelFilter,
  activeNovelSort = 'updated',
  activeNovelGenre = 'all',
  activeNovelCountry = 'all',
  activeNovelStatus = 'all',
  activeCommunityTag = 'all',
  onSelectCommunityTag,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<UnifiedCategory>('all');
  const [searchGenre, setSearchGenre] = useState<string>('all');
  const [unifiedResults, setUnifiedResults] = useState<UnifiedSearchResultItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Mobile Search State
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  // Scroll listener
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Click outside suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto focus mobile search
  useEffect(() => {
    if (isMobileSearchOpen) {
      setTimeout(() => {
        mobileSearchInputRef.current?.focus();
      }, 100);
    }
  }, [isMobileSearchOpen]);

  // Lock body scroll when mobile search is open
  useEffect(() => {
    if (isMobileSearchOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileSearchOpen]);

  // Debounced search suggestions using Unified Search (Movies, Comics, Novels)
  useEffect(() => {
    const isBrowse = !searchQuery.trim() && (searchCategory !== 'all' || searchGenre !== 'all');
    if (!searchQuery.trim() && !isBrowse) {
      setUnifiedResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await searchUnifiedContent(searchQuery, searchCategory, searchGenre);
        setUnifiedResults(res.all.slice(0, 10));
        setShowSuggestions(true);
      } catch (err) {
        console.error('Search suggestion error', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, searchCategory, searchGenre]);

  const handleSearchInputChange = (val: string) => {
    setSearchQuery(val);
    if (onSearchRealtime) {
      onSearchRealtime(val);
    }
  };

  const handleForceRefreshSearch = async () => {
    if (!searchQuery.trim() && searchCategory === 'all' && searchGenre === 'all') return;
    try {
      setIsSearching(true);
      const res = await searchUnifiedContent(searchQuery, searchCategory, searchGenre, true);
      setUnifiedResults(res.all.slice(0, 10));
    } catch (err) {
      console.error('Error refreshing search cache', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setShowSuggestions(false);
    setIsMobileSearchOpen(false);
    onSearch(q);
  };

  const getUnifiedItemHref = (item: UnifiedSearchResultItem): string => {
    if (item.category === 'comic') return buildContentHref('comic', item.slug);
    if (item.category === 'novel') return buildContentHref('novel', item.slug);
    return buildContentHref('movie', item.slug);
  };

  const handleUnifiedItemClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: UnifiedSearchResultItem
  ) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    setShowSuggestions(false);
    setIsMobileSearchOpen(false);
    setSearchQuery('');
    if (item.category === 'comic' && onSelectComic) {
      onSelectComic(item.slug);
    } else if (item.category === 'novel' && onSelectNovel) {
      onSelectNovel(item.slug);
    } else {
      onSelectMovie(item.slug);
    }
  };

  // Determine active section for Primary Header and Contextual Sub-Header
  const activeSection: 'home' | 'movies' | 'comics' | 'novels' | 'search' = (() => {
    if (currentView === 'search') return 'search';
    if (activeModule === 'comics' || currentView.startsWith('comic')) return 'comics';
    if (activeModule === 'novels' || currentView.startsWith('novel')) return 'novels';
    return 'movies';
  })();

  return (
    <>
      <header
        id="main-header"
        style={{ position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 1000 }}
        className={`fixed top-0 left-0 right-0 w-full z-[1000] transition-all duration-300 ${
          isScrolled
            ? 'glass-nav shadow-2xl shadow-black/80'
            : 'bg-gradient-to-b from-black/95 via-[#070a1e]/90 to-[#050713]/85'
        }`}
      >
        {/* ========================================================
            TIER 1: THANH ĐIỀU HƯỚNG CHÍNH (PRIMARY HEADER)
            Fixed Top, Logo BLSub, Exactly 4 Core Navigation Links, Search + Bookmark
           ======================================================== */}
        <div className="w-full max-w-full px-2 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border py-2 lg:py-3 border-b border-white/[0.06]">
          <div className="w-full flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 lg:gap-4 xl:gap-6">
            
            {/* LEFT: BLSub Logo */}
            <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3 shrink-0">
              {/* Brand Logo BLSub */}
              <button
                id="brand-logo"
                onClick={onNavigateMovies}
                className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 group text-left cursor-pointer shrink-0 select-none py-0.5"
              >
                <div className="relative hidden sm:flex items-center justify-center w-7 h-7 lg:w-9 lg:h-9 xl:w-10 xl:h-10 rounded-lg lg:rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-violet-600 p-0.5 shadow-lg shadow-pink-600/30 group-hover:shadow-[0_0_25px_rgba(236,72,153,0.6)] group-hover:scale-105 transition-all duration-200 shrink-0 border border-white/20">
                  <div className="w-full h-full rounded-[6px] lg:rounded-[9px] bg-[#070a1c]/70 backdrop-blur-sm flex items-center justify-center relative overflow-hidden">
                    <Flower2 className="w-3.5 h-3.5 lg:w-5 lg:h-5 text-pink-300 group-hover:rotate-12 transition-transform duration-300" />
                    <span className="absolute -top-1 -right-1 w-2 h-2 lg:w-2.5 lg:h-2.5 bg-cyan-400 rounded-full blur-[2px] opacity-80" />
                  </div>
                </div>
                <div className="flex flex-col justify-center">
                  <div className="flex items-center gap-1 lg:gap-1.5 leading-none">
                    <span className="font-heading font-semibold text-xs sm:text-[15px] md:text-base lg:text-2xl xl:text-[26px] tracking-wide bg-gradient-to-r from-pink-400 via-rose-300 to-cyan-300 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(236,72,153,0.35)]">
                      BLSUB<span className="hidden sm:inline">.top</span>
                    </span>
                    <span className="hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-gradient-to-r from-pink-500/20 to-purple-500/20 border border-pink-400/40 text-pink-300 text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase shadow-sm">
                      <Flower2 className="w-2.5 h-2.5 text-pink-400 animate-pulse" />
                      BL
                    </span>
                  </div>
                  <span className="text-[10px] sm:text-[11px] text-slate-400 tracking-wide leading-none mt-1 font-medium hidden lg:block max-w-[240px] md:max-w-[320px] truncate">
                    Phim • Truyện Tranh • Tiểu Thuyết
                  </span>
                </div>
              </button>
            </div>

            {/* CENTER: 3 MỤC ĐIỀU HƯỚNG CỐT LÕI (Mobile + Tablet + Desktop, canh giữa) */}
            <nav
              aria-label="Điều hướng chính"
              className="flex-1 flex items-center justify-center gap-0.5 sm:gap-1.5 lg:gap-2 xl:gap-2.5 text-[10.5px] sm:text-xs md:text-[13px] lg:text-sm xl:text-[15px] font-bold min-w-0"
            >
              {/* 1. [Phim] */}
              <button
                id="nav-primary-movies"
                onClick={onNavigateMovies}
                className={`flex items-center justify-center gap-1 sm:gap-1.5 lg:gap-2 px-1.5 sm:px-2.5 md:px-3 lg:px-3.5 xl:px-4 py-1 sm:py-1.5 lg:py-2 rounded-lg sm:rounded-xl lg:rounded-2xl transition-all cursor-pointer whitespace-nowrap relative ${
                  activeSection === 'movies'
                    ? 'btn-dammy text-white font-semibold shadow-lg shadow-pink-900/50 lg:scale-105 border border-pink-400/40'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <Film className="hidden sm:block w-3.5 h-3.5 lg:w-4 lg:h-4 text-violet-400 shrink-0" />
                <span>Phim</span>
              </button>

              {/* 2. [Truyện Tranh] */}
              <button
                id="nav-primary-comics"
                onClick={onNavigateComics}
                className={`flex items-center justify-center gap-1 sm:gap-1.5 lg:gap-2 px-1.5 sm:px-2.5 md:px-3 lg:px-3.5 xl:px-4 py-1 sm:py-1.5 lg:py-2 rounded-lg sm:rounded-xl lg:rounded-2xl transition-all cursor-pointer whitespace-nowrap relative ${
                  activeSection === 'comics'
                    ? 'btn-dammy text-white font-semibold shadow-lg shadow-pink-900/50 lg:scale-105 border border-pink-400/40'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <BookOpen className="hidden sm:block w-3.5 h-3.5 lg:w-4 lg:h-4 text-cyan-400 shrink-0" />
                <span>Truyện Tranh</span>
              </button>

              {/* 3. [Tiểu Thuyết] */}
              <button
                id="nav-primary-novels"
                onClick={onNavigateNovels}
                className={`flex items-center justify-center gap-1 sm:gap-1.5 lg:gap-2 px-1.5 sm:px-2.5 md:px-3 lg:px-3.5 xl:px-4 py-1 sm:py-1.5 lg:py-2 rounded-lg sm:rounded-xl lg:rounded-2xl transition-all cursor-pointer whitespace-nowrap relative ${
                  activeSection === 'novels'
                    ? 'btn-dammy text-white font-semibold shadow-lg shadow-pink-900/50 lg:scale-105 border border-pink-400/40'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <Book className="hidden sm:block w-3.5 h-3.5 lg:w-4 lg:h-4 text-pink-400 shrink-0" />
                <span>Tiểu Thuyết</span>
              </button>
            </nav>

            {/* RIGHT: Ô Tìm kiếm + Bookmark */}
            <div className="flex items-center gap-1 sm:gap-2 lg:gap-2.5 shrink-0 flex-nowrap">
              {/* Inline Search Bar (Desktop >= 1024px) */}
              <div className="hidden lg:block relative shrink-0" ref={searchContainerRef}>
                <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                  <input
                    id="search-input"
                    type="text"
                    placeholder="Tìm phim, truyện tranh, tiểu thuyết..."
                    value={searchQuery}
                    onChange={(e) => handleSearchInputChange(e.target.value)}
                    onFocus={() => {
                      if (unifiedResults.length > 0) setShowSuggestions(true);
                    }}
                    className="w-[170px] xl:w-[240px] bg-[#080b20]/90 border border-purple-500/30 focus:border-cyan-400/70 rounded-full pl-8 pr-7 py-1.5 xl:py-2 text-xs xl:text-sm text-white placeholder-slate-400 outline-none transition-all duration-200 focus:bg-[#0d122e] focus:ring-2 focus:ring-purple-500/30 focus:w-[210px] xl:focus:w-[280px] font-medium shadow-inner"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setUnifiedResults([]);
                        setShowSuggestions(false);
                        if (onSearchRealtime) onSearchRealtime('');
                      }}
                      className="absolute right-2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>

                {/* Autocomplete suggestions dropdown */}
                {showSuggestions && (
                  <div className="absolute top-full right-0 mt-2 w-80 lg:w-96 xl:w-[420px] glass-panel rounded-2xl shadow-2xl p-2.5 z-50 border border-purple-500/30 overflow-hidden bg-[#090d28]/95 backdrop-blur-2xl">
                    {/* Category Filter Tabs */}
                    <div className="flex items-center gap-1 px-1 pb-1.5 border-b border-white/10 overflow-x-auto scrollbar-none">
                      <button
                        type="button"
                        onClick={() => setSearchCategory('all')}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors shrink-0 ${
                          searchCategory === 'all'
                            ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-400/50 shadow-sm'
                            : 'text-slate-400 hover:text-white bg-white/5'
                        }`}
                      >
                        Tất cả
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchCategory('comics')}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors shrink-0 flex items-center gap-1 ${
                          searchCategory === 'comics'
                            ? 'bg-cyan-600/40 text-cyan-200 border border-cyan-400/50 shadow-sm'
                            : 'text-slate-400 hover:text-white bg-white/5'
                        }`}
                      >
                        <BookOpen className="w-3 h-3 text-cyan-400" />
                        <span>Truyện Tranh</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchCategory('novels')}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors shrink-0 flex items-center gap-1 ${
                          searchCategory === 'novels'
                            ? 'bg-pink-600/40 text-pink-200 border border-pink-400/50 shadow-sm'
                            : 'text-slate-400 hover:text-white bg-white/5'
                        }`}
                      >
                        <Book className="w-3 h-3 text-pink-400" />
                        <span>Tiểu Thuyết</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchCategory('movies')}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors shrink-0 flex items-center gap-1 ${
                          searchCategory === 'movies'
                            ? 'bg-purple-600/40 text-purple-200 border border-purple-400/50 shadow-sm'
                            : 'text-slate-400 hover:text-white bg-white/5'
                        }`}
                      >
                        <Film className="w-3 h-3 text-purple-400" />
                        <span>Phim BL</span>
                      </button>
                    </div>

                    {/* Genre Filter Chips */}
                    <div className="flex items-center gap-1.5 px-1 py-1.5 border-b border-white/5 overflow-x-auto scrollbar-none">
                      <button
                        type="button"
                        onClick={() => setSearchGenre('all')}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors shrink-0 ${
                          searchGenre === 'all'
                            ? 'bg-purple-500/30 text-purple-200 border border-purple-400/50'
                            : 'text-slate-400 hover:text-white bg-white/5'
                        }`}
                      >
                        Tất cả thể loại
                      </button>
                      {UNIVERSAL_GENRES.map((g) => (
                        <button
                          key={g.slug}
                          type="button"
                          onClick={() => setSearchGenre(g.slug)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors shrink-0 flex items-center gap-1 ${
                            searchGenre === g.slug
                              ? 'bg-gradient-to-r from-pink-500/30 to-purple-500/30 text-white border border-pink-400/60 shadow-sm'
                              : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: g.color }} />
                          <span>{g.name}</span>
                        </button>
                      ))}
                    </div>

                    <div className="px-2 py-1.5 text-[11px] font-bold text-slate-400 flex items-center justify-between">
                      <span>{unifiedResults.length > 0 ? `Tìm thấy ${unifiedResults.length} kết quả` : 'Kết quả tìm kiếm'}</span>
                      {isSearching ? (
                        <span className="text-cyan-300 animate-pulse text-[10px]">Đang tìm kiếm...</span>
                      ) : unifiedResults.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-[9.5px] text-amber-300/90 font-semibold flex items-center gap-1 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20"
                            title="Kết quả được lưu vào bộ nhớ cache 10 phút để tăng tốc độ phản hồi và giảm tải máy chủ"
                          >
                            <Zap className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                            <span>Cache</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleForceRefreshSearch}
                            title="Làm mới kết quả (Bỏ qua cache)"
                            className="p-1 hover:text-white text-slate-400 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>
                      ) : null}
                    </div>

                    <div className="divide-y divide-white/5 max-h-72 overflow-y-auto custom-scrollbar">
                      {unifiedResults.length === 0 && !isSearching && searchQuery.trim() && (
                        <div className="py-6 text-center text-xs text-slate-400">
                          Không tìm thấy tác phẩm phù hợp với từ khóa
                        </div>
                      )}
                      {unifiedResults.map((item) => (
                        <a
                          key={item.id}
                          href={getUnifiedItemHref(item)}
                          onClick={(e) => handleUnifiedItemClick(e, item)}
                          className="w-full flex items-center gap-3 p-2 hover:bg-white/10 rounded-xl transition-colors text-left group cursor-pointer"
                        >
                          <img
                            src={
                              (item.cover && item.cover.trim()) ||
                              'https://placehold.co/100x140/181818/ffffff?text=BLSub'
                            }
                            alt={item.title}
                            className="w-9 h-12 object-cover rounded-lg shrink-0 bg-slate-900 border border-purple-500/20"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://placehold.co/100x140/181818/ffffff?text=BLSub';
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-black tracking-wide uppercase ${
                                  item.category === 'comic'
                                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                                    : item.category === 'novel'
                                    ? 'bg-pink-950 text-pink-300 border border-pink-500/40'
                                    : 'bg-violet-950 text-violet-300 border border-violet-500/40'
                                }`}
                              >
                                {item.category === 'comic'
                                  ? 'Truyện Tranh'
                                  : item.category === 'novel'
                                  ? 'Tiểu Thuyết'
                                  : 'Phim BL'}
                              </span>
                              <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-white/10 text-slate-300 font-semibold">
                                {item.badge}
                              </span>
                            </div>
                            <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 truncate">
                              {item.title}
                            </h4>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              {item.tags && item.tags.length > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-950/70 text-purple-300 border border-purple-500/30 font-medium shrink-0">
                                  {item.tags.slice(0, 2).join(' • ')}
                                </span>
                              )}
                              <p className="text-[10.5px] text-slate-400 truncate">
                                {item.subtitle || item.extraInfo || ''}
                              </p>
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                    {searchQuery.trim() && (
                      <button
                        onClick={() => handleSearchSubmit()}
                        className="w-full mt-2 py-2 text-center text-xs font-bold btn-dammy rounded-xl shadow-md transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Xem tất cả kết quả cho &quot;{searchQuery}&quot;</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile Search Toggle Icon (< 1024px) */}
              <button
                id="btn-mobile-search-toggle"
                onClick={() => setIsMobileSearchOpen(true)}
                className="lg:hidden flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl btn-dammy-subtle hover:btn-dammy active:scale-95 text-white transition-all cursor-pointer shrink-0 shadow-sm"
                aria-label="Tìm kiếm"
                title="Tìm kiếm"
              >
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              {/* Bookmark Button (Kho Phim & Truyện Đã Lưu + Lịch Sử) */}
              <button
                id="btn-favorites"
                onClick={onOpenFavorites}
                title="Kho Phim & Truyện Đã Lưu"
                aria-label="Kho Phim & Truyện Đã Lưu"
                className="relative flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 xl:w-10 xl:h-10 rounded-lg sm:rounded-xl btn-dammy-subtle hover:btn-dammy active:scale-95 text-white transition-all cursor-pointer shrink-0 shadow-sm group"
              >
                <Bookmark className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 group-hover:fill-white transition-colors" />
                {favoritesCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-4.5 sm:h-4.5 rounded-full btn-dammy text-white text-[9.5px] sm:text-[10px] font-black flex items-center justify-center shadow-md">
                    {favoritesCount > 9 ? '9+' : favoritesCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================
            TIER 2: THANH ĐIỀU HƯỚNG PHỤ NGỮ CẢNH (CONTEXTUAL SUB-HEADER)
            Chỉ hiển thị cho mảng Phim / Trang chủ (đã bỏ trên trang Truyện tranh & Tiểu thuyết)
           ======================================================== */}
        {activeSection !== 'comics' && activeSection !== 'novels' && activeSection !== 'search' && (
          <ContextualSubHeader
            activeSection={activeSection}
            onSelectCategory={onSelectCategory}
            activeFilter={activeFilter}
            genres={genres}
            countries={countries}
            onSelectComicFilter={onSelectComicFilter}
            activeComicSort={activeComicSort}
            activeComicGenre={activeComicGenre}
            activeComicCountry={activeComicCountry}
            activeComicStatus={activeComicStatus}
            onSelectNovelFilter={onSelectNovelFilter}
            activeNovelSort={activeNovelSort}
            activeNovelGenre={activeNovelGenre}
            activeNovelCountry={activeNovelCountry}
            activeNovelStatus={activeNovelStatus}
            onSelectUniversalGenre={onSelectUniversalGenre}
            activeCommunityTag={activeCommunityTag}
            onSelectCommunityTag={onSelectCommunityTag}
            onNavigateMovies={onNavigateMovies}
            onScrollToSection={(id) => {
              const el = document.getElementById(id);
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
          />
        )}
      </header>

      {/* MOBILE FULL-SCREEN SEARCH OVERLAY (< 1024px) */}
      <AnimatePresence>
        {isMobileSearchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[1200] bg-black/95 backdrop-blur-xl flex flex-col p-4 sm:p-6"
          >
            {/* Search Top Bar */}
            <div className="flex items-center gap-2.5 pb-3 border-b border-white/15">
              <div className="relative flex-1 flex items-center">
                <Search className="w-5 h-5 text-cyan-400 absolute left-3 pointer-events-none" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  placeholder="Tìm phim, truyện tranh, tiểu thuyết..."
                  value={searchQuery}
                  onChange={(e) => handleSearchInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearchSubmit();
                  }}
                  className="w-full bg-white/10 border border-white/20 focus:border-cyan-400 rounded-2xl pl-10 pr-10 py-3 text-sm text-white placeholder-slate-400 outline-none focus:bg-white/15 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setUnifiedResults([]);
                      if (onSearchRealtime) onSearchRealtime('');
                    }}
                    className="absolute right-3 p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setIsMobileSearchOpen(false)}
                className="px-4 py-3 rounded-2xl btn-dammy-subtle hover:btn-dammy text-white text-sm font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>

            {/* Mobile Category Filter Tabs */}
            <div className="flex items-center gap-1.5 py-2.5 border-b border-white/10 overflow-x-auto scrollbar-none">
              <button
                type="button"
                onClick={() => setSearchCategory('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 ${
                  searchCategory === 'all'
                    ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-white bg-white/5'
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setSearchCategory('comics')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 flex items-center gap-1.5 ${
                  searchCategory === 'comics'
                    ? 'bg-cyan-600/40 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-white bg-white/5'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                <span>Truyện Tranh</span>
              </button>
              <button
                type="button"
                onClick={() => setSearchCategory('novels')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 flex items-center gap-1.5 ${
                  searchCategory === 'novels'
                    ? 'bg-pink-600/40 text-pink-200 border border-pink-400/50'
                    : 'text-slate-400 hover:text-white bg-white/5'
                }`}
              >
                <Book className="w-3.5 h-3.5 text-pink-400" />
                <span>Tiểu Thuyết</span>
              </button>
              <button
                type="button"
                onClick={() => setSearchCategory('movies')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 flex items-center gap-1.5 ${
                  searchCategory === 'movies'
                    ? 'bg-purple-600/40 text-purple-200 border border-purple-400/50'
                    : 'text-slate-400 hover:text-white bg-white/5'
                }`}
              >
                <Film className="w-3.5 h-3.5 text-purple-400" />
                <span>Phim BL</span>
              </button>
            </div>

            {/* Mobile Genre Filter Chips */}
            <div className="flex items-center gap-1.5 py-2 border-b border-white/5 overflow-x-auto scrollbar-none">
              <button
                type="button"
                onClick={() => setSearchGenre('all')}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                  searchGenre === 'all'
                    ? 'bg-purple-500/30 text-purple-200 border border-purple-400/50'
                    : 'text-slate-400 hover:text-white bg-white/5'
                }`}
              >
                Tất cả thể loại
              </button>
              {UNIVERSAL_GENRES.map((g) => (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => setSearchGenre(g.slug)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors shrink-0 flex items-center gap-1.5 ${
                    searchGenre === g.slug
                      ? 'bg-gradient-to-r from-pink-500/30 to-purple-500/30 text-white border border-pink-400/60 shadow-sm'
                      : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.color }} />
                  <span>{g.name}</span>
                </button>
              ))}
            </div>

            {searchQuery.trim() && (
              <button
                onClick={() => handleSearchSubmit()}
                className="mt-3 flex items-center justify-between p-3.5 rounded-xl btn-dammy text-white text-xs sm:text-sm font-bold cursor-pointer shadow-md transition-all"
              >
                <div className="flex items-center gap-2 truncate">
                  <Search className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">Tìm tất cả cho: &quot;{searchQuery}&quot;</span>
                </div>
                <ArrowRight className="w-4 h-4 text-white shrink-0" />
              </button>
            )}

            {/* Suggestions */}
            <div className="flex-1 overflow-y-auto mt-3 divide-y divide-white/5">
              {isSearching && (
                <div className="py-6 text-center text-xs text-cyan-400 flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                  <span>Đang tìm...</span>
                </div>
              )}

              {!isSearching && unifiedResults.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between py-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Gợi ý kết quả ({unifiedResults.length})
                    </p>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] text-amber-300 font-semibold flex items-center gap-1 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        <Zap className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                        <span>Cache</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleForceRefreshSearch}
                        title="Làm mới kết quả"
                        className="p-1 hover:text-white text-slate-400 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {unifiedResults.map((item) => (
                    <a
                      key={item.id}
                      href={getUnifiedItemHref(item)}
                      onClick={(e) => handleUnifiedItemClick(e, item)}
                      className="w-full flex items-center gap-3 p-2.5 hover:bg-white/10 rounded-2xl transition-colors text-left group cursor-pointer"
                    >
                      <img
                        src={item.cover}
                        alt={item.title}
                        className="w-12 h-16 object-cover rounded-xl shrink-0 bg-slate-900 shadow-md border border-purple-500/20"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://placehold.co/100x140/181818/ffffff?text=BLSub';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span
                            className={`text-[9.5px] px-1.5 py-0.2 rounded font-black tracking-wide uppercase ${
                              item.category === 'comic'
                                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                                : item.category === 'novel'
                                ? 'bg-pink-950 text-pink-300 border border-pink-500/40'
                                : 'bg-violet-950 text-violet-300 border border-violet-500/40'
                            }`}
                          >
                            {item.category === 'comic'
                              ? 'Truyện Tranh'
                              : item.category === 'novel'
                              ? 'Tiểu Thuyết'
                              : 'Phim BL'}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-slate-300 font-semibold">
                            {item.badge}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 truncate">
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          {item.tags && item.tags.length > 0 && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-purple-950/70 text-purple-300 border border-purple-500/30 font-medium shrink-0">
                              {item.tags.slice(0, 2).join(' • ')}
                            </span>
                          )}
                          <p className="text-xs text-slate-400 truncate">
                            {item.subtitle || item.extraInfo || ''}
                          </p>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}

              {!isSearching && unifiedResults.length === 0 && searchQuery.trim() && (
                <div className="py-8 text-center text-xs text-slate-400">
                  Không tìm thấy tác phẩm phù hợp với từ khóa
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </>
  );
};
