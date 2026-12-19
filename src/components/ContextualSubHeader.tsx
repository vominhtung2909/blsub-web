import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  ChevronDown,
  Globe,
  Compass,
  Check,
  Film,
  BookOpen,
  Book,
  Layers,
  MonitorPlay,
  Clock,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { Category } from '../types/movie';
import { GENRES, COUNTRIES } from '../services/api';
import { fetchLiveComics, getAllComics } from '../services/comicService';
import { fetchLiveNovels, getAllNovels } from '../services/novelService';
import {
  GENRES as SHEET_DEFAULT_GENRES,
  COMIC_COUNTRIES,
  NOVEL_COUNTRIES,
} from '../services/sheetStoriesService';
import {
  extractUniqueStoryCountries,
  extractUniqueStoryGenres,
} from '../utils/storyHelpers';
import { toSlug } from '../utils/slug';

export const COMIC_GENRE_OPTIONS = [
  { name: 'Tất Cả Thể Loại', slug: 'all' },
  ...SHEET_DEFAULT_GENRES.filter((g) => g !== 'Tất Cả').map((g) => ({
    name: g,
    slug: g,
  })),
];

export const COMIC_COUNTRY_OPTIONS = [
  { name: 'Tất Cả Quốc Gia', slug: 'all' },
  ...COMIC_COUNTRIES.map((c) => ({ name: c, slug: c })),
];

export const NOVEL_GENRE_OPTIONS = [
  { name: 'Tất Cả Thể Loại', slug: 'all' },
  ...SHEET_DEFAULT_GENRES.filter((g) => g !== 'Tất Cả').map((g) => ({
    name: g,
    slug: g,
  })),
];

export const NOVEL_COUNTRY_OPTIONS = [
  { name: 'Tất Cả Quốc Gia', slug: 'all' },
  ...NOVEL_COUNTRIES.map((c) => ({ name: c, slug: c })),
];

export const NOVEL_STATUS_OPTIONS = [
  { name: 'Tất Cả Tình Trạng', slug: 'all' },
  { name: 'Đang phát', slug: 'ongoing' },
  { name: 'Hoàn tất', slug: 'completed' },
];

export interface ContextualSubHeaderProps {
  activeSection: 'home' | 'movies' | 'comics' | 'novels';
  // Movies handlers
  onSelectCategory: (type: 'type' | 'genre' | 'country', value: string, label: string) => void;
  activeFilter?: { type: string; value: string; label: string };
  genres?: Category[];
  countries?: Category[];
  // Comic handlers
  onSelectComicFilter?: (
    filterType: 'all' | 'sort' | 'genre' | 'country' | 'status',
    value: string
  ) => void;
  activeComicSort?: string;
  activeComicGenre?: string;
  activeComicCountry?: string;
  activeComicStatus?: string;
  // Novel handlers
  onSelectNovelFilter?: (
    filterType: 'all' | 'sort' | 'genre' | 'country' | 'status',
    value: string
  ) => void;
  activeNovelSort?: string;
  activeNovelGenre?: string;
  activeNovelCountry?: string;
  activeNovelStatus?: string;
  // Home handlers
  onScrollToSection?: (elementId: string) => void;
  onSelectUniversalGenre?: (slug: string) => void;
  // Community Feed handlers for Home
  activeCommunityTag?: string;
  onSelectCommunityTag?: (tag: string) => void;
  onNavigateMovies?: () => void;
}

export const ContextualSubHeader: React.FC<ContextualSubHeaderProps> = ({
  activeSection,
  onSelectCategory,
  activeFilter = { type: 'type', value: 'phim-moi-cap-nhat', label: 'Phim Mới Cập Nhật' },
  genres = GENRES,
  countries = COUNTRIES,
  onSelectComicFilter,
  activeComicGenre = 'all',
  activeComicCountry = 'all',
  activeComicStatus = 'all',
  onSelectNovelFilter,
  activeNovelGenre = 'all',
  activeNovelCountry = 'all',
  activeNovelStatus = 'all',
  onNavigateMovies,
}) => {
  // Dropdown states
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [dropdownPos, setDropdownPos] = useState<{ left: number; top: number; width?: number }>({
    left: 16,
    top: 40,
  });

  // Dynamic Sheet options for Comics & Novels
  const [sheetComicGenres, setSheetComicGenres] = useState<string[]>(() =>
    extractUniqueStoryGenres(getAllComics())
  );
  const [sheetComicCountries, setSheetComicCountries] = useState<string[]>(() =>
    extractUniqueStoryCountries(getAllComics())
  );
  const [sheetNovelGenres, setSheetNovelGenres] = useState<string[]>(() =>
    extractUniqueStoryGenres(getAllNovels())
  );
  const [sheetNovelCountries, setSheetNovelCountries] = useState<string[]>(() =>
    extractUniqueStoryCountries(getAllNovels())
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownPanelRef = useRef<HTMLDivElement>(null);

  // Tải danh sách Thể loại & Quốc gia trực tiếp từ Google Sheet (dùng chung cache in-memory)
  useEffect(() => {
    let isCancelled = false;
    if (activeSection === 'comics') {
      fetchLiveComics()
        .then((items) => {
          if (isCancelled || !items.length) return;
          setSheetComicGenres(extractUniqueStoryGenres(items));
          setSheetComicCountries(extractUniqueStoryCountries(items));
        })
        .catch(() => {});
    } else if (activeSection === 'novels') {
      fetchLiveNovels()
        .then((items) => {
          if (isCancelled || !items.length) return;
          setSheetNovelGenres(extractUniqueStoryGenres(items));
          setSheetNovelCountries(extractUniqueStoryCountries(items));
        })
        .catch(() => {});
    }
    return () => {
      isCancelled = true;
    };
  }, [activeSection]);

  const comicGenreList =
    sheetComicGenres.length > 0
      ? [
          { name: 'Tất Cả Thể Loại', slug: 'all' },
          ...sheetComicGenres.map((g) => ({ name: g, slug: g })),
        ]
      : COMIC_GENRE_OPTIONS;

  const comicCountryList =
    sheetComicCountries.length > 0
      ? [
          { name: 'Tất Cả Quốc Gia', slug: 'all' },
          ...sheetComicCountries.map((c) => ({ name: c, slug: c })),
        ]
      : COMIC_COUNTRY_OPTIONS;

  const novelGenreList =
    sheetNovelGenres.length > 0
      ? [
          { name: 'Tất Cả Thể Loại', slug: 'all' },
          ...sheetNovelGenres.map((g) => ({ name: g, slug: g })),
        ]
      : NOVEL_GENRE_OPTIONS;

  const novelCountryList =
    sheetNovelCountries.length > 0
      ? [
          { name: 'Tất Cả Quốc Gia', slug: 'all' },
          ...sheetNovelCountries.map((c) => ({ name: c, slug: c })),
        ]
      : NOVEL_COUNTRY_OPTIONS;

  // Close dropdown on outside click
  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownPanelRef.current &&
        !dropdownPanelRef.current.contains(target)
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  // Auto-close on resize or section switch
  useEffect(() => {
    setOpenDropdown(null);
  }, [activeSection, activeFilter?.type, activeFilter?.value]);

  useEffect(() => {
    const handleResize = () => setOpenDropdown(null);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleDropdown = (name: string, e?: React.MouseEvent<HTMLElement>) => {
    if (openDropdown === name) {
      setOpenDropdown(null);
    } else {
      if (e && containerRef.current) {
        const parentRect = containerRef.current.getBoundingClientRect();
        const btnRect = e.currentTarget.getBoundingClientRect();
        const screenW = typeof window !== 'undefined' ? window.innerWidth : 1024;
        const panelW = name.includes('genre')
          ? Math.min(340, screenW - 24)
          : Math.min(260, screenW - 24);

        let calculatedLeft = btnRect.left - parentRect.left;
        if (btnRect.left + panelW > screenW - 12) {
          calculatedLeft = Math.max(12, screenW - panelW - parentRect.left - 12);
        }

        setDropdownPos({
          left: Math.max(8, calculatedLeft),
          top: parentRect.height + 4,
          width: panelW,
        });
      }
      setOpenDropdown(name);
    }
  };

  const isComicAllActive =
    activeComicStatus === 'all' &&
    (!activeComicGenre || activeComicGenre === 'all' || activeComicGenre === 'Tất Cả') &&
    (!activeComicCountry || activeComicCountry === 'all');

  const isNovelAllActive =
    activeNovelStatus === 'all' &&
    (!activeNovelGenre || activeNovelGenre === 'all' || activeNovelGenre === 'Tất Cả') &&
    (!activeNovelCountry || activeNovelCountry === 'all');

  if (activeSection === 'comics' || activeSection === 'novels') {
    return null;
  }

  const activeComicGenreDisplay =
    activeComicGenre && activeComicGenre !== 'all' && activeComicGenre !== 'Tất Cả'
      ? comicGenreList.find(
          (g) => g.slug === activeComicGenre || toSlug(g.slug) === toSlug(activeComicGenre)
        )?.name || activeComicGenre
      : 'Thể Loại';

  const activeComicCountryDisplay =
    activeComicCountry && activeComicCountry !== 'all'
      ? comicCountryList.find(
          (c) => c.slug === activeComicCountry || toSlug(c.slug) === toSlug(activeComicCountry)
        )?.name || activeComicCountry
      : 'Quốc Gia';

  const activeNovelGenreDisplay =
    activeNovelGenre && activeNovelGenre !== 'all' && activeNovelGenre !== 'Tất Cả'
      ? novelGenreList.find(
          (g) => g.slug === activeNovelGenre || toSlug(g.slug) === toSlug(activeNovelGenre)
        )?.name || activeNovelGenre
      : 'Thể Loại';

  const activeNovelCountryDisplay =
    activeNovelCountry && activeNovelCountry !== 'all'
      ? novelCountryList.find(
          (c) => c.slug === activeNovelCountry || toSlug(c.slug) === toSlug(activeNovelCountry)
        )?.name || activeNovelCountry
      : 'Quốc Gia';

  return (
    <div
      ref={containerRef}
      className="w-full bg-[#06081d]/90 backdrop-blur-xl border-b border-purple-500/20 py-1.5 sm:py-2 transition-all duration-300 relative z-[990]"
    >
      <div className="w-full max-w-full px-2.5 sm:px-5 lg:px-8 xl:px-12 2xl:px-16 box-border relative">
        {/* Horizontal scrollable track on very narrow screens, centered cleanly on mobile portrait & portrait tablet, left-aligned on desktop */}
        <div className="flex items-center justify-center lg:justify-start gap-2 sm:gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar whitespace-nowrap text-[11px] sm:text-xs font-semibold py-0.5">
          {/* ========================================================
              CASE 1: [PHIM] IS ACTIVE (Chỉ hiển thị công cụ phim BL)
             ======================================================== */}
          {activeSection === 'movies' && (
            <>
              <div className="hidden lg:flex items-center gap-1.5 pr-1 border-r border-white/10 shrink-0">
                <span className="text-[10.5px] font-black uppercase tracking-wider text-violet-300 flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-950/60 border border-violet-500/30">
                  <Film className="w-3 h-3 text-violet-400" />
                  <span>Mục Phim:</span>
                </span>
              </div>

              {/* Tất Cả Phim (Desktop >= 1024px) */}
              <button
                type="button"
                onClick={() => {
                  if (onNavigateMovies) {
                    onNavigateMovies();
                  } else {
                    onSelectCategory('type', 'phim-moi-cap-nhat', 'Tất Cả Phim BL');
                  }
                }}
                className={`hidden lg:flex px-3 py-1.5 rounded-xl transition-all cursor-pointer items-center gap-1.5 shrink-0 ${
                  activeFilter.type === 'type' &&
                  (activeFilter.value === 'all' || activeFilter.value === 'phim-moi-cap-nhat')
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-300" />
                <span>Tất Cả Phim</span>
              </button>

              {/* Phim Bộ */}
              <button
                type="button"
                onClick={() => onSelectCategory('type', 'phim-bo', 'Phim Bộ')}
                className={`hidden sm:flex px-2 sm:px-2.5 lg:px-3 py-1.5 rounded-xl transition-all cursor-pointer items-center gap-1 lg:gap-1.5 shrink-0 ${
                  activeFilter.type === 'type' && activeFilter.value === 'phim-bo'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 lg:scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Layers className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-violet-400 shrink-0" />
                <span>Phim Bộ</span>
              </button>

              {/* Phim Lẻ */}
              <button
                type="button"
                onClick={() => onSelectCategory('type', 'phim-le', 'Phim Lẻ')}
                className={`hidden sm:flex px-2 sm:px-2.5 lg:px-3 py-1.5 rounded-xl transition-all cursor-pointer items-center gap-1 lg:gap-1.5 shrink-0 ${
                  activeFilter.type === 'type' && activeFilter.value === 'phim-le'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 lg:scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Film className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-pink-400 shrink-0" />
                <span>Phim Lẻ</span>
              </button>

              {/* Phim AI */}
              <button
                type="button"
                onClick={() => onSelectCategory('type', 'phim-ai', 'Phim AI')}
                className={`hidden sm:flex px-2 sm:px-2.5 lg:px-3 py-1.5 rounded-xl transition-all cursor-pointer items-center gap-1 lg:gap-1.5 shrink-0 ${
                  activeFilter.type === 'type' && activeFilter.value === 'phim-ai'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 lg:scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Sparkles className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-cyan-400 shrink-0" />
                <span>Phim AI</span>
              </button>

              {/* TV Shows */}
              <button
                type="button"
                onClick={() => onSelectCategory('type', 'tv-shows', 'TV Shows')}
                className={`hidden sm:flex px-2 sm:px-2.5 lg:px-3 py-1.5 rounded-xl transition-all cursor-pointer items-center gap-1 lg:gap-1.5 shrink-0 ${
                  activeFilter.type === 'type' && activeFilter.value === 'tv-shows'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 lg:scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <MonitorPlay className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-emerald-400 shrink-0" />
                <span>TV Shows</span>
              </button>

              <div className="hidden sm:block h-4 w-px bg-white/15 mx-0.5 lg:mx-1 shrink-0" />

              {/* Nút Bấm Dropdown Thể Loại Phim */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={(e) => toggleDropdown('movies_genre', e)}
                  className={`px-2 sm:px-2.5 lg:px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 lg:gap-1.5 ${
                    activeFilter.type === 'genre' || openDropdown === 'movies_genre'
                      ? 'bg-purple-900/50 text-cyan-300 font-bold border border-cyan-400/60 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                  }`}
                >
                  <Compass className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-cyan-400 shrink-0" />
                  <span>
                    {activeFilter.type === 'genre' ? activeFilter.label : 'Thể Loại Phim'}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 lg:w-3.5 lg:h-3.5 transition-transform duration-200 ${
                      openDropdown === 'movies_genre' ? 'rotate-180 text-cyan-400' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Nút Bấm Dropdown Quốc Gia */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={(e) => toggleDropdown('movies_country', e)}
                  className={`px-2 sm:px-2.5 lg:px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 lg:gap-1.5 ${
                    activeFilter.type === 'country' || openDropdown === 'movies_country'
                      ? 'bg-sky-950/70 text-sky-300 font-bold border border-sky-400/60 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                  }`}
                >
                  <Globe className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-sky-400 shrink-0" />
                  <span>
                    {activeFilter.type === 'country' ? activeFilter.label : 'Quốc Gia'}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 lg:w-3.5 lg:h-3.5 transition-transform duration-200 ${
                      openDropdown === 'movies_country' ? 'rotate-180 text-sky-400' : ''
                    }`}
                  />
                </button>
              </div>
            </>
          )}

          {/* ========================================================
              CASE 2: [TRUYỆN TRANH] IS ACTIVE
              Tất Cả Truyện Tranh, Đang Cập Nhật, Đã Hoàn Tất | Thể Loại, Quốc Gia (từ Sheet)
             ======================================================== */}
          {activeSection === 'comics' && (
            <>
              <div className="flex items-center gap-1.5 pr-1 border-r border-white/10 shrink-0">
                <span className="text-[10.5px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30">
                  <BookOpen className="w-3 h-3 text-cyan-400" />
                  <span>Mục Truyện Tranh:</span>
                </span>
              </div>

              {/* Tất Cả Truyện Tranh */}
              <button
                type="button"
                onClick={() => onSelectComicFilter && onSelectComicFilter('all', 'all')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isComicAllActive
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-300" />
                <span>Tất Cả Truyện Tranh</span>
              </button>

              {/* Đang phát */}
              <button
                type="button"
                onClick={() => onSelectComicFilter && onSelectComicFilter('status', 'ongoing')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  activeComicStatus === 'ongoing'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Đang phát</span>
              </button>

              {/* Hoàn tất */}
              <button
                type="button"
                onClick={() => onSelectComicFilter && onSelectComicFilter('status', 'completed')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  activeComicStatus === 'completed'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Hoàn tất</span>
              </button>

              <div className="h-4 w-px bg-white/15 mx-1 shrink-0" />

              {/* Nút Bấm Dropdown Thể Loại (từ Sheet) */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={(e) => toggleDropdown('comics_genre', e)}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    (activeComicGenre !== 'all' && activeComicGenre !== 'Tất Cả') ||
                    openDropdown === 'comics_genre'
                      ? 'bg-pink-950/70 text-pink-300 font-bold border border-pink-400/60 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5 text-pink-400" />
                  <span>{activeComicGenreDisplay}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openDropdown === 'comics_genre' ? 'rotate-180 text-pink-400' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Nút Bấm Dropdown Quốc Gia (từ Sheet) */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={(e) => toggleDropdown('comics_country', e)}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeComicCountry !== 'all' || openDropdown === 'comics_country'
                      ? 'bg-purple-950/70 text-purple-300 font-bold border border-purple-400/60 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-purple-400" />
                  <span>{activeComicCountryDisplay}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openDropdown === 'comics_country' ? 'rotate-180 text-purple-400' : ''
                    }`}
                  />
                </button>
              </div>
            </>
          )}

          {/* ========================================================
              CASE 3: [TIỂU THUYẾT] IS ACTIVE
              Tất Cả Tiểu Thuyết, Đang Cập Nhật, Đã Hoàn Tất | Thể Loại, Quốc Gia (từ Sheet)
             ======================================================== */}
          {activeSection === 'novels' && (
            <>
              <div className="flex items-center gap-1.5 pr-1 border-r border-white/10 shrink-0">
                <span className="text-[10.5px] font-black uppercase tracking-wider text-pink-300 flex items-center gap-1 px-1.5 py-0.5 rounded bg-pink-950/60 border border-pink-500/30">
                  <Book className="w-3 h-3 text-pink-400" />
                  <span>Mục Tiểu Thuyết:</span>
                </span>
              </div>

              {/* Tất Cả Tiểu Thuyết */}
              <button
                type="button"
                onClick={() => onSelectNovelFilter && onSelectNovelFilter('all', 'all')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isNovelAllActive
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-300" />
                <span>Tất Cả Tiểu Thuyết</span>
              </button>

              {/* Đang phát */}
              <button
                type="button"
                onClick={() => onSelectNovelFilter && onSelectNovelFilter('status', 'ongoing')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  activeNovelStatus === 'ongoing'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-pink-400" />
                <span>Đang phát</span>
              </button>

              {/* Hoàn tất */}
              <button
                type="button"
                onClick={() => onSelectNovelFilter && onSelectNovelFilter('status', 'completed')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  activeNovelStatus === 'completed'
                    ? 'btn-dammy text-white font-bold shadow-md shadow-pink-900/40 border border-pink-400/40 scale-105'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Hoàn tất</span>
              </button>

              <div className="h-4 w-px bg-white/15 mx-1 shrink-0" />

              {/* Nút Bấm Dropdown Thể Loại Novel (từ Sheet) */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={(e) => toggleDropdown('novels_genre', e)}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    (activeNovelGenre !== 'all' && activeNovelGenre !== 'Tất Cả') ||
                    openDropdown === 'novels_genre'
                      ? 'bg-pink-950/70 text-pink-300 font-bold border border-pink-400/60 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5 text-pink-400" />
                  <span>{activeNovelGenreDisplay}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openDropdown === 'novels_genre' ? 'rotate-180 text-pink-400' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Nút Bấm Dropdown Quốc Gia Novel (từ Sheet) */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={(e) => toggleDropdown('novels_country', e)}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeNovelCountry !== 'all' || openDropdown === 'novels_country'
                      ? 'bg-purple-950/70 text-purple-300 font-bold border border-purple-400/60 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-purple-400" />
                  <span>{activeNovelCountryDisplay}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openDropdown === 'novels_country' ? 'rotate-180 text-purple-400' : ''
                    }`}
                  />
                </button>
              </div>
            </>
          )}
        </div>

        {/* ========================================================
            GLOBAL DROPDOWN POPOVER PANEL
           ======================================================== */}
        {openDropdown && (
          <div
            ref={dropdownPanelRef}
            style={{
              position: 'absolute',
              top: `${dropdownPos.top}px`,
              left: `${dropdownPos.left}px`,
              width: dropdownPos.width ? `${dropdownPos.width}px` : 'auto',
              maxWidth: 'calc(100vw - 24px)',
              zIndex: 1200,
            }}
            className="rounded-2xl bg-[#080b20]/90 backdrop-blur-2xl border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.85)] ring-1 ring-purple-500/20 p-3 max-h-[72vh] overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-150"
          >
            {/* 1. Thể Loại Phim */}
            {openDropdown === 'movies_genre' && (
              <div>
                <div className="text-[11px] font-bold text-slate-400 px-2 py-1 mb-1.5 border-b border-white/10 flex justify-between items-center">
                  <span className="text-cyan-300 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-cyan-400" />
                    <span>CHỌN THỂ LOẠI PHIM ({genres.length})</span>
                  </span>
                  <span className="text-[10px] text-pink-300 font-semibold">Đam mỹ BL</span>
                </div>
                <div className="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {genres.map((g) => {
                    const isSelected = activeFilter.type === 'genre' && activeFilter.value === g.slug;
                    return (
                      <button
                        key={g.slug}
                        type="button"
                        onClick={() => {
                          onSelectCategory('genre', g.slug, g.name);
                          setOpenDropdown(null);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'btn-dammy text-white font-bold shadow-sm'
                            : 'hover:bg-white/10 text-slate-200 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{g.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-white shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Quốc Gia Phim */}
            {openDropdown === 'movies_country' && (
              <div>
                <div className="text-[11px] font-bold text-slate-400 px-2 py-1 mb-1.5 border-b border-white/10 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-sky-400" />
                  <span className="text-sky-300">QUỐC GIA SẢN XUẤT</span>
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                  {countries.map((c) => {
                    const isSelected = activeFilter.type === 'country' && activeFilter.value === c.slug;
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => {
                          onSelectCategory('country', c.slug, c.name);
                          setOpenDropdown(null);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-sky-500 text-white font-bold shadow-sm'
                            : 'hover:bg-white/10 text-slate-200 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-white shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Thể Loại Comic (từ Sheet) */}
            {openDropdown === 'comics_genre' && (
              <div>
                <div className="text-[11px] font-bold text-slate-400 px-2 py-1 mb-1.5 border-b border-white/10 flex items-center justify-between">
                  <span className="text-pink-300 flex items-center gap-1.5">
                    <Filter className="w-3.5 h-3.5 text-pink-400" />
                    <span>THỂ LOẠI TRUYỆN TRANH ({Math.max(0, comicGenreList.length - 1)})</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {comicGenreList.map((item) => {
                    const isSelected =
                      item.slug === 'all'
                        ? activeComicGenre === 'all' || activeComicGenre === 'Tất Cả'
                        : activeComicGenre === item.slug ||
                          toSlug(activeComicGenre) === toSlug(item.slug);
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          if (onSelectComicFilter) onSelectComicFilter('genre', item.slug);
                          setOpenDropdown(null);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'btn-dammy text-white font-bold shadow-sm'
                            : 'hover:bg-white/10 text-slate-200 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{item.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-white shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. Quốc Gia Comic (từ Sheet) */}
            {openDropdown === 'comics_country' && (
              <div>
                <div className="text-[11px] font-bold text-slate-400 px-2 py-1 mb-1.5 border-b border-white/10 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-purple-300">QUỐC GIA TRUYỆN TRANH</span>
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                  {comicCountryList.map((item) => {
                    const isSelected =
                      item.slug === 'all'
                        ? activeComicCountry === 'all'
                        : activeComicCountry === item.slug ||
                          toSlug(activeComicCountry) === toSlug(item.slug);
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          if (onSelectComicFilter) onSelectComicFilter('country', item.slug);
                          setOpenDropdown(null);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'btn-dammy text-white font-bold shadow-sm'
                            : 'hover:bg-white/10 text-slate-200 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{item.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-white shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. Thể Loại Novel (từ Sheet) */}
            {openDropdown === 'novels_genre' && (
              <div>
                <div className="text-[11px] font-bold text-slate-400 px-2 py-1 mb-1.5 border-b border-white/10 flex items-center justify-between">
                  <span className="text-pink-300 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-pink-400" />
                    <span>THỂ LOẠI TIỂU THUYẾT ({Math.max(0, novelGenreList.length - 1)})</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {novelGenreList.map((item) => {
                    const isSelected =
                      item.slug === 'all'
                        ? activeNovelGenre === 'all' || activeNovelGenre === 'Tất Cả'
                        : activeNovelGenre === item.slug ||
                          toSlug(activeNovelGenre) === toSlug(item.slug);
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          if (onSelectNovelFilter) onSelectNovelFilter('genre', item.slug);
                          setOpenDropdown(null);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'btn-dammy text-white font-bold shadow-sm'
                            : 'hover:bg-white/10 text-slate-200 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{item.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-white shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 6. Quốc Gia Novel (từ Sheet) */}
            {openDropdown === 'novels_country' && (
              <div>
                <div className="text-[11px] font-bold text-slate-400 px-2 py-1 mb-1.5 border-b border-white/10 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-purple-300">QUỐC GIA TIỂU THUYẾT</span>
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                  {novelCountryList.map((item) => {
                    const isSelected =
                      item.slug === 'all'
                        ? activeNovelCountry === 'all'
                        : activeNovelCountry === item.slug ||
                          toSlug(activeNovelCountry) === toSlug(item.slug);
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          if (onSelectNovelFilter) onSelectNovelFilter('country', item.slug);
                          setOpenDropdown(null);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'btn-dammy text-white font-bold shadow-sm'
                            : 'hover:bg-white/10 text-slate-200 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{item.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-white shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
