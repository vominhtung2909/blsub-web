import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUp,
  Sparkles,
  Crown,
  Layers,
  Film,
  MonitorPlay,
  GraduationCap,
  Flame,
  BookOpen,
  Book,
  Flower2,
} from 'lucide-react';
import {
  MovieDetail,
  MovieItem,
  PaginateInfo,
  ViewMode
} from './types/movie';
import {
  GENRES,
  COUNTRIES,
  MOVIE_TYPES,
  getAllBLMovies,
  getMovieDetail,
  getMoviesByCountry,
  getMoviesByGenre,
  getMoviesByType,
  getNewMovies,
  searchMovies,
  getBLMoviesFromSheet,
  getRelatedMovies
} from './services/api';
import { triggerMovieViewIncrement } from './services/sheetService';
import {
  getBookmarks,
  getWatchHistory,
  getComicBookmarks,
  getNovelBookmarks,
  getComicHistory,
  getNovelHistory,
} from './services/storage';
import { resetDefaultSEO, setRobotsMeta, injectItemListSchema, updateSEO } from './services/seo';
import { toSlug, buildChapterSlug, parseChapterNumberFromSlug } from './utils/slug';
import { GENRES as STORY_GENRES } from './services/sheetStoriesService';
import { COMIC_GENRE_OPTIONS, NOVEL_GENRE_OPTIONS } from './components/ContextualSubHeader';
import { useLanguage } from './context/LanguageContext';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { MovieGrid } from './components/MovieGrid';
import { MovieRow } from './components/MovieRow';
import { WatchView } from './components/WatchView';
import { Pagination } from './components/Pagination';
import { FavoritesHistoryModal } from './components/FavoritesHistoryModal';
import { SourceCodeModal } from './components/SourceCodeModal';
import { CosmicBackground } from './components/CosmicBackground';
import { CosmicFeaturesSection } from './components/CosmicFeaturesSection';
import { CosmicOrbitSection } from './components/CosmicOrbitSection';
import {
  rankTop10ByWeeklyViews,
  resolveWeeklyTop10ForHero,
} from './services/weeklyRankingService';
import { ComicHubView } from './components/ComicHubView';
import { ComicDetailView } from './components/ComicDetailView';
import { ComicReader } from './components/ComicReader';
import { NovelHubView } from './components/NovelHubView';
import { NovelDetailView } from './components/NovelDetailView';
import { NovelReader } from './components/NovelReader';
import { UniversalGenreView } from './components/UniversalGenreView';
import { RankingUpdatesView } from './components/RankingUpdatesView';
import { TrustPageView } from './components/TrustPageView';
import { CommunityThreadsSection } from './components/CommunityThreadsSection';
import { ContinueReadingSection } from './components/ContinueReadingSection';
import { OrbitFeedView } from './components/OrbitFeedView';
import { SearchResultsView } from './components/SearchResultsView';
import { ComicItem } from './types/comic';
import { NovelItem } from './types/novel';
import { getComicBySlug, fetchLiveComicDetail } from './services/comicService';
import { getNovelBySlug, fetchLiveNovelDetail } from './services/novelService';

const MOVIE_LIST_LABELS: Record<string, string> = {
  'phim-moi-cap-nhat': 'Phim Mới Cập Nhật',
  'phim-bo': 'Phim Bộ',
  'phim-le': 'Phim Lẻ',
  'phim-ai': 'Phim AI',
  'tv-shows': 'TV Shows',
  'hoat-hinh': 'Hoạt Hình',
  'dang-chieu': 'Phim Đang Chiếu',
  'hoan-tat': 'Phim Hoàn Tất',
  'hoan-thanh': 'Phim Hoàn Tất',
};

function formatSlugFallbackLabel(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function resolveMovieListLabel(slug: string): string {
  const clean = toSlug(slug);
  if (MOVIE_LIST_LABELS[clean]) return MOVIE_LIST_LABELS[clean];
  const found = MOVIE_TYPES.find((item) => toSlug(item.slug) === clean || toSlug(item.name) === clean);
  return found ? found.name : formatSlugFallbackLabel(clean);
}

function resolveStoryGenreFromSlug(
  slug: string,
  options: { name: string; slug: string }[]
): { value: string; label: string } {
  const clean = toSlug(slug);
  const fromStoryGenres = STORY_GENRES.find((g) => g !== 'Tất Cả' && toSlug(g) === clean);
  if (fromStoryGenres) {
    return { value: fromStoryGenres, label: fromStoryGenres };
  }
  const fromOptions = options.find(
    (opt) => opt.slug !== 'all' && (toSlug(opt.slug) === clean || toSlug(opt.name) === clean)
  );
  if (fromOptions) {
    return { value: fromOptions.slug, label: fromOptions.name };
  }
  const fallback = formatSlugFallbackLabel(clean);
  return { value: fallback, label: fallback };
}

export default function App() {
  const { t, translateGenre, translateCountry, translateType, language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Navigation & View states
  const [viewMode, setViewMode] = useState<ViewMode>('movies');
  const [activeFilter, setActiveFilter] = useState<{
    type: 'type' | 'genre' | 'country' | 'search';
    value: string;
    label: string;
  }>({
    type: 'type',
    value: 'phim-moi-cap-nhat',
    label: 'Phim Mới Cập Nhật',
  });

  // Comic, Novel & Universe states
  const [currentComicSlug, setCurrentComicSlug] = useState<string | null>(null);
  const [currentComicChapter, setCurrentComicChapter] = useState<number | null>(null);
  const [currentNovelSlug, setCurrentNovelSlug] = useState<string | null>(null);
  const [currentNovelChapter, setCurrentNovelChapter] = useState<number | null>(null);
  const [currentUniversalGenre, setCurrentUniversalGenre] = useState<string | null>(null);
  const [currentUniversalCountry, setCurrentUniversalCountry] = useState<string | null>(null);

  // Live story details from Cloudflare API
  const [activeComicDetail, setActiveComicDetail] = useState<ComicItem | null>(null);
  const [isComicDetailLoading, setIsComicDetailLoading] = useState<boolean>(false);
  const [activeNovelDetail, setActiveNovelDetail] = useState<NovelItem | null>(null);
  const [isNovelDetailLoading, setIsNovelDetailLoading] = useState<boolean>(false);

  // Comic & Novel Sub-header Filter states (mặc định sắp xếp theo thời gian cập nhật mới nhất)
  const [comicSort, setComicSort] = useState<string>('updated');
  const [comicGenre, setComicGenre] = useState<string>('all');
  const [comicCountry, setComicCountry] = useState<string>('all');
  const [comicStatus, setComicStatus] = useState<string>('all');

  const [novelSort, setNovelSort] = useState<string>('updated');
  const [novelGenre, setNovelGenre] = useState<string>('all');
  const [novelCountry, setNovelCountry] = useState<string>('all');
  const [novelStatus, setNovelStatus] = useState<string>('all');

  // Community Feed filter tag state
  const [communityTag, setCommunityTag] = useState<string>('all');
  const [globalRealtimeSearch, setGlobalRealtimeSearch] = useState<string>('');
  const [searchPageQuery, setSearchPageQuery] = useState<string>('');

  // Movie list states
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [heroMovies, setHeroMovies] = useState<MovieItem[]>([]);
  const [paginate, setPaginate] = useState<PaginateInfo>({
    current_page: 1,
    total_page: 1,
    total_items: 0,
    items_per_page: 30,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Watch view states
  const [movieDetail, setMovieDetail] = useState<MovieDetail | null>(null);
  const [relatedMovies, setRelatedMovies] = useState<MovieItem[]>([]);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);
  const [currentMovieEpisodeSlug, setCurrentMovieEpisodeSlug] = useState<string | undefined>(undefined);
  const loadedMovieSlugRef = useRef<string | null>(null);

  // Modal states
  const [isFavHistModalOpen, setIsFavHistModalOpen] = useState(false);
  const [favHistTab, setFavHistTab] = useState<'favorites' | 'history'>('favorites');
  const [isSourceCodeModalOpen, setIsSourceCodeModalOpen] = useState(false);

  // Storage counters (Phim + Truyện Tranh + Tiểu Thuyết)
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [historyCount, setHistoryCount] = useState(0);

  // Scroll to top button state
  const [showScrollTop, setShowScrollTop] = useState(false);

  const refreshCounters = useCallback(() => {
    try {
      const movieFavs = getBookmarks().length;
      const comicFavs = getComicBookmarks().length;
      const novelFavs = getNovelBookmarks().length;
      setFavoritesCount(movieFavs + comicFavs + novelFavs);

      const movieHistory = getWatchHistory().length;
      const comicHistory = getComicHistory().length;
      const novelHistory = getNovelHistory().length;
      setHistoryCount(movieHistory + comicHistory + novelHistory);
    } catch {
      // fallback
    }
  }, []);

  useEffect(() => {
    refreshCounters();
    const handleStorageChange = () => {
      refreshCounters();
    };
    window.addEventListener('storage_updated', handleStorageChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage_updated', handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [refreshCounters]);

  // Preload Top 10 Hero movies directly from Google Sheet Phim tab (views_last_week -> views_week -> views)
  useEffect(() => {
    let isCancelled = false;
    getAllBLMovies()
      .then((allMovies) => resolveWeeklyTop10ForHero('movie', allMovies))
      .then((top10) => {
        if (!isCancelled && top10.length > 0) {
          setHeroMovies(top10);
        }
      })
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, []);

  // Scroll listener for jump-to-top button
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch detail logic (tự động chuyển hướng URL cũ phim-{id}-{slug} -> {slug})
  const loadMovieDetail = useCallback(async (slug: string, tapSlug?: string) => {
    setViewMode('watch');
    setIsDetailLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const detail = await getMovieDetail(slug);
      setMovieDetail(detail);

      // Tương thích ngược: nếu người dùng mở link cũ (vd: /phim/phim-1-thu-dang hoặc /phim/phim-1-thu-dang/tap-N)
      // tự động chuyển hướng (replace) sang /phim/thu-dang/tap-1 (hoặc /phim/thu-dang/tap-N)
      const isRealMovie = detail.id && !String(detail.id).startsWith('custom-');
      const requestedClean = decodeURIComponent(slug).trim().toLowerCase();
      if (isRealMovie && detail.slug && detail.slug.toLowerCase() !== requestedClean) {
        const cleanTap = tapSlug ? toSlug(tapSlug) : 'tap-1';
        const targetPath = `/phim/${detail.slug}/${cleanTap || 'tap-1'}`;
        loadedMovieSlugRef.current = detail.slug;
        navigate(targetPath, { replace: true });
      }

      // Increment view via Google Apps Script (deduplicated via sessionStorage)
      if (detail.stt) {
        triggerMovieViewIncrement(detail.stt);
      }

      // Fetch related movies with same genre as current movie
      try {
        const relatedList = await getRelatedMovies(detail, 30);
        setRelatedMovies(relatedList);
      } catch {
        // Fallback if error
        try {
          const fallbackRes = await getMoviesByType('phim-moi-cap-nhat', 1);
          if (fallbackRes && fallbackRes.items) {
            setRelatedMovies(
              fallbackRes.items.filter((item) => item.slug !== detail.slug).slice(0, 30)
            );
          }
        } catch {
          // ignore
        }
      }
    } catch (err) {
      console.error('Failed to fetch movie detail', err);
    } finally {
      setIsDetailLoading(false);
      refreshCounters();
    }
  }, [navigate, refreshCounters]);

  // Fetch movies based on current filter & page
  const fetchMoviesData = useCallback(
    async (
      filterType: 'type' | 'genre' | 'country' | 'search',
      filterValue: string,
      page: number
    ) => {
      setIsLoading(true);
      try {
        let res;
        if (filterType === 'type') {
          res = await getMoviesByType(filterValue, page);
        } else if (filterType === 'genre' && filterValue === 'dam-my') {
          res = await getBLMoviesFromSheet(page);
        } else if (filterType === 'genre') {
          res = await getMoviesByGenre(filterValue, page);
        } else if (filterType === 'country') {
          res = await getMoviesByCountry(filterValue, page);
        } else if (filterType === 'search') {
          res = await searchMovies(filterValue, page);
        } else {
          res = await getNewMovies(page);
        }
        if (res && res.items) {
          setMovies(res.items);
          if (res.paginate) {
            setPaginate(res.paginate);
          }

          if (heroMovies.length === 0 && res.items.length > 0) {
            setHeroMovies(rankTop10ByWeeklyViews(res.items));
          }
        }
      } catch (err) {
        console.error('Failed to fetch movies list', err);
        setMovies([]);
      } finally {
        setIsLoading(false);
      }
    },
    [heroMovies.length]
  );

  // Effect to load live comic detail from Cloudflare Worker API
  useEffect(() => {
    if (!currentComicSlug) {
      setActiveComicDetail(null);
      setIsComicDetailLoading(false);
      return;
    }

    const localFound = getComicBySlug(currentComicSlug);
    if (localFound) {
      setActiveComicDetail(localFound);
    }

    let isMounted = true;
    setIsComicDetailLoading(!localFound);

    fetchLiveComicDetail(currentComicSlug)
      .then((data) => {
        if (isMounted && data) {
          setActiveComicDetail(data);
        }
      })
      .catch((err) => console.warn('Live comic detail load warning, using local fallback:', err))
      .finally(() => {
        if (isMounted) setIsComicDetailLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [currentComicSlug]);

  // Effect to load live novel detail from Cloudflare Worker API
  useEffect(() => {
    if (!currentNovelSlug) {
      setActiveNovelDetail(null);
      setIsNovelDetailLoading(false);
      return;
    }

    const localFound = getNovelBySlug(currentNovelSlug);
    if (localFound) {
      setActiveNovelDetail(localFound);
    }

    let isMounted = true;
    setIsNovelDetailLoading(!localFound);

    fetchLiveNovelDetail(currentNovelSlug)
      .then((data) => {
        if (isMounted && data) {
          setActiveNovelDetail(data);
        }
      })
      .catch((err) => console.warn('Live novel detail load warning, using local fallback:', err))
      .finally(() => {
        if (isMounted) setIsNovelDetailLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [currentNovelSlug]);

  // Sync URL Path with App State (Unified SEO Routing Handler)
  // Static routes are ALWAYS matched BEFORE dynamic routes to prevent conflicts.
  useEffect(() => {
    const rawPath = location.pathname || '/';
    const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
    const segments = path.split('/').filter(Boolean);

    // 1. Trang chủ (Danh sách chung của phim) & Redirect /phim -> /
    if (path === '/phim') {
      navigate('/', { replace: true });
      return;
    }

    if (path === '/') {
      loadedMovieSlugRef.current = null;
      setCurrentMovieEpisodeSlug(undefined);
      setViewMode('movies');
      setActiveFilter({ type: 'type', value: 'phim-moi-cap-nhat', label: 'Phim Mới Cập Nhật' });
      return;
    }

    // 2. Xử lý link cũ của danh mục phim & trang tổng hợp /the-loai/:slug, /quoc-gia/:slug
    if (segments[0] === 'danh-muc' && segments.length === 2) {
      navigate(`/phim/danh-sach/${toSlug(decodeURIComponent(segments[1]))}`, { replace: true });
      return;
    }
    if (segments[0] === 'the-loai' && segments.length === 2) {
      const slug = toSlug(decodeURIComponent(segments[1]));
      loadedMovieSlugRef.current = null;
      setCurrentMovieEpisodeSlug(undefined);
      setCurrentUniversalGenre(slug);
      setViewMode('universal_genre');
      return;
    }
    if (segments[0] === 'quoc-gia' && segments.length === 2) {
      const slug = toSlug(decodeURIComponent(segments[1]));
      loadedMovieSlugRef.current = null;
      setCurrentMovieEpisodeSlug(undefined);
      setCurrentUniversalCountry(slug);
      setViewMode('universal_country');
      return;
    }

    // 3. Mảng Phim: Route tĩnh đặt TRƯỚC route động /phim/:slug
    if (segments[0] === 'phim') {
      if (segments[1] === 'the-loai' && segments.length === 3) {
        const slug = toSlug(decodeURIComponent(segments[2]));
        const found = GENRES.find((g) => toSlug(g.slug) === slug || toSlug(g.name) === slug);
        loadedMovieSlugRef.current = null;
        setCurrentMovieEpisodeSlug(undefined);
        setViewMode('movies');
        setActiveFilter({
          type: 'genre',
          value: slug,
          label: found ? found.name : formatSlugFallbackLabel(slug),
        });
        return;
      }

      if (segments[1] === 'danh-sach' && segments.length === 3) {
        const slug = toSlug(decodeURIComponent(segments[2]));
        loadedMovieSlugRef.current = null;
        setCurrentMovieEpisodeSlug(undefined);
        setViewMode('movies');
        setActiveFilter({
          type: 'type',
          value: slug,
          label: resolveMovieListLabel(slug),
        });
        return;
      }

      if (segments[1] === 'quoc-gia' && segments.length === 3) {
        const slug = toSlug(decodeURIComponent(segments[2]));
        const found = COUNTRIES.find((c) => toSlug(c.slug) === slug || toSlug(c.name) === slug);
        loadedMovieSlugRef.current = null;
        setCurrentMovieEpisodeSlug(undefined);
        setViewMode('movies');
        setActiveFilter({
          type: 'country',
          value: slug,
          label: found ? found.name : formatSlugFallbackLabel(slug),
        });
        return;
      }

      // Route động: /phim/:slug hoặc /phim/:slug/:tapSlug (hỗ trợ thêm ?tap=:tapSlug)
      const reservedMovieSegments = new Set(['the-loai', 'danh-sach', 'quoc-gia']);
      if (
        (segments.length === 2 || segments.length === 3) &&
        !reservedMovieSegments.has(segments[1])
      ) {
        const movieSlug = decodeURIComponent(segments[1]);
        const tapSlug = segments[2]
          ? decodeURIComponent(segments[2])
          : searchParams.get('tap') || undefined;
        setCurrentMovieEpisodeSlug(tapSlug);
        setViewMode('watch');

        // Chỉ tải lại dữ liệu phim khi chuyển sang phim khác; đổi tập trên cùng phim không reload trang
        if (loadedMovieSlugRef.current !== movieSlug) {
          loadedMovieSlugRef.current = movieSlug;
          loadMovieDetail(movieSlug, tapSlug);
        }
        return;
      }
    }

    // Reset loaded movie ref khi rời khỏi trang xem phim
    loadedMovieSlugRef.current = null;
    setCurrentMovieEpisodeSlug(undefined);

    // 4. Mảng Truyện tranh: Route tĩnh (/truyen-tranh/the-loai/:slug) đặt TRƯỚC route động
    if (segments[0] === 'truyen-tranh') {
      if (segments.length === 1) {
        setComicGenre('all');
        setViewMode('comic_hub');
        return;
      }

      if (segments[1] === 'the-loai' && segments.length === 3) {
        const genreSlug = toSlug(decodeURIComponent(segments[2]));
        const resolved = resolveStoryGenreFromSlug(genreSlug, COMIC_GENRE_OPTIONS);
        setComicGenre(resolved.value);
        setViewMode('comic_hub');
        return;
      }

      if (segments[1] !== 'the-loai' && segments.length === 3) {
        const slug = decodeURIComponent(segments[1]);
        const parsedNum = parseChapterNumberFromSlug(segments[2]);
        const chapterNum = parsedNum !== null ? parsedNum : 1;
        setCurrentComicSlug(slug);
        setCurrentComicChapter(chapterNum);
        setViewMode('comic_reader');
        return;
      }

      if (segments[1] !== 'the-loai' && segments.length === 2) {
        const slug = decodeURIComponent(segments[1]);
        setCurrentComicSlug(slug);
        setViewMode('comic_detail');
        return;
      }
    }

    // 5. Mảng Tiểu thuyết: Route tĩnh (/tieu-thuyet/the-loai/:slug) đặt TRƯỚC route động
    if (segments[0] === 'tieu-thuyet') {
      if (segments.length === 1) {
        setNovelGenre('all');
        setViewMode('novel_hub');
        return;
      }

      if (segments[1] === 'the-loai' && segments.length === 3) {
        const genreSlug = toSlug(decodeURIComponent(segments[2]));
        const resolved = resolveStoryGenreFromSlug(genreSlug, NOVEL_GENRE_OPTIONS);
        setNovelGenre(resolved.value);
        setViewMode('novel_hub');
        return;
      }

      if (segments[1] !== 'the-loai' && segments.length === 3) {
        const slug = decodeURIComponent(segments[1]);
        const parsedNum = parseChapterNumberFromSlug(segments[2]);
        const chapterNum = parsedNum !== null ? parsedNum : 1;
        setCurrentNovelSlug(slug);
        setCurrentNovelChapter(chapterNum);
        setViewMode('novel_reader');
        return;
      }

      if (segments[1] !== 'the-loai' && segments.length === 2) {
        const slug = decodeURIComponent(segments[1]);
        setCurrentNovelSlug(slug);
        setViewMode('novel_detail');
        return;
      }
    }

    // 6. Các trang phụ trợ, xếp hạng, cập nhật & trang tin cậy E-E-A-T
    if (path === '/moi-cap-nhat') {
      setViewMode('latest_updates');
      return;
    }

    if (path === '/xep-hang') {
      setViewMode('rankings');
      return;
    }

    if (path === '/gioi-thieu') {
      setViewMode('trust_about');
      return;
    }

    if (path === '/lien-he') {
      setViewMode('trust_contact');
      return;
    }

    if (path === '/chinh-sach-bao-mat') {
      setViewMode('trust_privacy');
      return;
    }

    if (path === '/dieu-khoan-su-dung') {
      setViewMode('trust_terms');
      return;
    }

    if (path === '/ban-quyen-dmca') {
      setViewMode('trust_dmca');
      return;
    }

    if (path === '/tim-kiem') {
      const q = searchParams.get('q') || '';
      setSearchPageQuery(q);
      setViewMode('search');
      return;
    }

    if (segments[0] === 'vu-tru-the-loai' && segments.length === 2) {
      const val = toSlug(decodeURIComponent(segments[1]));
      setCurrentUniversalGenre(val);
      setViewMode('universal_genre');
      return;
    }

    // 7. Không tìm thấy URL -> 404 (noindex)
    setViewMode('not_found');
    updateSEO({
      title: '404 - Không Tìm Thấy Trang | BLSub',
      description: 'Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi trên BLSub.top.',
      type: 'website',
      robots: 'noindex, nofollow',
    });
    setRobotsMeta('noindex, nofollow');
  }, [location.pathname, searchParams, loadMovieDetail, navigate]);

  // Trigger data load on filter/page change
  useEffect(() => {
    if (viewMode === 'movies') {
      const urlParams = new URLSearchParams(location.search);
      const urlPage = Number(urlParams.get('page') || '0');
      const targetPage = urlPage > 0 ? urlPage : paginate.current_page;
      if (urlPage > 0 && urlPage !== paginate.current_page) {
        setPaginate((prev) => ({ ...prev, current_page: urlPage }));
      }
      fetchMoviesData(activeFilter.type, activeFilter.value, targetPage);
      const isHomeRoot =
        (location.pathname === '/' || location.pathname === '') &&
        activeFilter.type === 'type' &&
        activeFilter.value === 'phim-moi-cap-nhat';
      const hasNoIndexParam =
        activeFilter.type === 'search' ||
        urlParams.has('q') ||
        urlParams.has('search') ||
        urlParams.has('sort') ||
        urlParams.has('filter');
      resetDefaultSEO(isHomeRoot ? undefined : activeFilter.label, {
        isNoIndex: hasNoIndexParam,
        page: targetPage > 1 ? targetPage : undefined,
      });
    }
  }, [activeFilter, paginate.current_page, fetchMoviesData, viewMode, location.pathname, location.search]);

  // Inject ItemList schema for movie list views (home & category lists)
  useEffect(() => {
    if (viewMode === 'movies' && movies.length > 0 && activeFilter.type !== 'search') {
      injectItemListSchema(
        activeFilter.label || 'Phim BL Mới Cập Nhật',
        movies.map((m) => ({
          name: m.name,
          url: `/phim/${m.slug}/tap-1`,
          image: m.thumb_url || m.poster_url,
        }))
      );
    }
  }, [viewMode, movies, activeFilter]);

  // Handle movie selection -> navigates directly to /phim/:slug/tap-1
  const handleSelectMovie = (slug: string) => {
    const cleanSlug = slug.trim().replace(/^\/+|\/+$/g, '');
    if (cleanSlug.includes('/')) {
      navigate(`/phim/${cleanSlug}`);
      return;
    }
    navigate(`/phim/${cleanSlug}/tap-1`);
  };

  // Update URL cleanly when switching episode without reloading the watch page
  const handleWatchEpisodeChange = useCallback(
    (episodeSlug: string) => {
      if (!movieDetail?.slug || !episodeSlug) return;
      const cleanTapSlug = toSlug(episodeSlug);
      if (!cleanTapSlug) return;
      const targetUrl = `/phim/${movieDetail.slug}/${cleanTapSlug}`;
      if (location.pathname !== targetUrl) {
        navigate(targetUrl, { replace: true });
      }
    },
    [movieDetail?.slug, location.pathname, navigate]
  );

  const handleNavigateHome = () => {
    navigate('/');
    setPaginate((prev) => ({ ...prev, current_page: 1 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (
    type: 'type' | 'genre' | 'country',
    value: string,
    _label: string
  ) => {
    const slug = toSlug(value);
    if (type === 'type') navigate(`/phim/danh-sach/${slug}`);
    else if (type === 'genre') navigate(`/phim/the-loai/${slug}`);
    else if (type === 'country') navigate(`/phim/quoc-gia/${slug}`);
    setPaginate((prev) => ({ ...prev, current_page: 1 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearch = (keyword: string) => {
    navigate(`/tim-kiem?q=${encodeURIComponent(keyword)}`);
    setPaginate((prev) => ({ ...prev, current_page: 1 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageChange = (newPage: number) => {
    setPaginate((prev) => ({ ...prev, current_page: newPage }));
    const params = new URLSearchParams(location.search);
    if (newPage > 1) params.set('page', String(newPage));
    else params.delete('page');
    const qs = params.toString();
    navigate(`${location.pathname}${qs ? `?${qs}` : ''}`, { replace: true });
    window.scrollTo({ top: 500, behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Comic, Novel & Universe navigation handlers
  const handleSelectComic = (slug: string) => {
    navigate(`/truyen-tranh/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReadComicChapter = (slug: string, chapterNum: number) => {
    const comicSource =
      activeComicDetail?.slug === slug ? activeComicDetail : getComicBySlug(slug);
    const chapterObj = comicSource?.chapters?.find((ch) => ch.chapterNumber === chapterNum);
    const chuongSlug = buildChapterSlug(chapterNum, chapterObj?.title);
    navigate(`/truyen-tranh/${slug}/${chuongSlug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectNovel = (slug: string) => {
    navigate(`/tieu-thuyet/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReadNovelChapter = (slug: string, chapterNum: number) => {
    const novelSource =
      activeNovelDetail?.slug === slug ? activeNovelDetail : getNovelBySlug(slug);
    const chapterObj = novelSource?.chapters?.find((ch) => ch.chapterNumber === chapterNum);
    const chuongSlug = buildChapterSlug(chapterNum, chapterObj?.title);
    navigate(`/tieu-thuyet/${slug}/${chuongSlug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueReading = (type: 'comic' | 'novel', slug: string, chapterNumber: number) => {
    if (type === 'comic') {
      handleReadComicChapter(slug, chapterNumber);
    } else {
      handleReadNovelChapter(slug, chapterNumber);
    }
  };

  // Trang danh sách chung của phim chính là Trang chủ (/)
  const handleNavigateMovies = () => {
    navigate('/');
    setActiveFilter({ type: 'type', value: 'phim-moi-cap-nhat', label: 'Phim Mới Cập Nhật' });
    setPaginate((prev) => ({ ...prev, current_page: 1 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateComics = () => {
    setComicGenre('all');
    setComicCountry('all');
    setComicStatus('all');
    setComicSort('updated');
    navigate('/truyen-tranh');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateNovels = () => {
    setNovelGenre('all');
    setNovelCountry('all');
    setNovelStatus('all');
    setNovelSort('updated');
    navigate('/tieu-thuyet');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectUniversalGenre = (slug: string) => {
    navigate(`/vu-tru-the-loai/${toSlug(slug)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectComicGenreUrl = (genre: string) => {
    const clean = (genre || '').trim();
    if (!clean || clean === 'all' || clean === 'Tất Cả') {
      setComicGenre('all');
      navigate('/truyen-tranh');
    } else {
      setComicGenre(clean);
      navigate(`/truyen-tranh/the-loai/${toSlug(clean)}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectNovelGenreUrl = (genre: string) => {
    const clean = (genre || '').trim();
    if (!clean || clean === 'all' || clean === 'Tất Cả') {
      setNovelGenre('all');
      navigate('/tieu-thuyet');
    } else {
      setNovelGenre(clean);
      navigate(`/tieu-thuyet/the-loai/${toSlug(clean)}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectComicFilter = (
    filterType: 'all' | 'sort' | 'genre' | 'country' | 'status',
    value: string
  ) => {
    if (filterType === 'all') {
      setComicGenre('all');
      setComicCountry('all');
      setComicStatus('all');
      setComicSort('updated');
      navigate('/truyen-tranh');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (filterType === 'genre') {
      handleSelectComicGenreUrl(value);
      return;
    }
    if (filterType === 'sort') setComicSort(value);
    if (filterType === 'country') setComicCountry(value);
    if (filterType === 'status') setComicStatus(value);
    if (viewMode !== 'comic_hub') {
      navigate('/truyen-tranh');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectNovelFilter = (
    filterType: 'all' | 'sort' | 'genre' | 'country' | 'status',
    value: string
  ) => {
    if (filterType === 'all') {
      setNovelGenre('all');
      setNovelCountry('all');
      setNovelStatus('all');
      setNovelSort('updated');
      navigate('/tieu-thuyet');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (filterType === 'genre') {
      handleSelectNovelGenreUrl(value);
      return;
    }
    if (filterType === 'sort') setNovelSort(value);
    if (filterType === 'country') setNovelCountry(value);
    if (filterType === 'status') setNovelStatus(value);
    if (viewMode !== 'novel_hub') {
      navigate('/tieu-thuyet');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeModule: 'home' | 'movies' | 'comics' | 'novels' =
    viewMode === 'search'
      ? 'home'
      : viewMode.startsWith('comic')
      ? 'comics'
      : viewMode.startsWith('novel')
      ? 'novels'
      : 'movies';

  const isDefaultMovies =
    viewMode === 'movies' &&
    (location.pathname === '/' || location.pathname === '') &&
    activeFilter.type === 'type' &&
    activeFilter.value === 'phim-moi-cap-nhat' &&
    paginate.current_page === 1;

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-[#050713] text-slate-200 flex flex-col box-border selection:bg-purple-600 selection:text-white relative">
      {/* Dynamic Cosmic Galaxy Animated Canvas */}
      <CosmicBackground />

      {/* Sticky Glassmorphism Header */}
      <Navbar
        currentView={viewMode}
        activeFilter={activeFilter}
        activeModule={activeModule}
        activeCommunityTag={communityTag}
        onSelectCommunityTag={setCommunityTag}
        onNavigateHome={handleNavigateHome}
        onNavigateMovies={handleNavigateMovies}
        onNavigateComics={handleNavigateComics}
        onNavigateNovels={handleNavigateNovels}
        onSelectUniversalGenre={handleSelectUniversalGenre}
        onSelectCategory={handleSelectCategory}
        onSearch={handleSearch}
        onSelectMovie={handleSelectMovie}
        onOpenFavorites={() => {
          setFavHistTab('favorites');
          setIsFavHistModalOpen(true);
        }}
        onOpenHistory={() => {
          setFavHistTab('history');
          setIsFavHistModalOpen(true);
        }}
        onOpenSourceCode={() => setIsSourceCodeModalOpen(true)}
        favoritesCount={favoritesCount}
        historyCount={historyCount}
        genres={GENRES}
        countries={COUNTRIES}
        onSelectComicFilter={handleSelectComicFilter}
        activeComicSort={comicSort}
        activeComicGenre={comicGenre}
        activeComicCountry={comicCountry}
        activeComicStatus={comicStatus}
        onSelectNovelFilter={handleSelectNovelFilter}
        activeNovelSort={novelSort}
        activeNovelGenre={novelGenre}
        activeNovelCountry={novelCountry}
        activeNovelStatus={novelStatus}
        onSelectComic={handleSelectComic}
        onSelectNovel={handleSelectNovel}
        onSearchRealtime={setGlobalRealtimeSearch}
      />

      {/* Main Content Area */}
      <main
        style={{ position: 'relative', zIndex: 1 }}
        className="relative z-[1] flex-1 w-full max-w-[100vw] overflow-x-hidden box-border"
      >
        {/* Phân hệ: PHIM BL (Kho phim, Danh mục, Thể loại, Quốc gia, Tìm kiếm) */}
        {viewMode === 'movies' && (
          <div className="w-full max-w-full">
            {/* Hero Banner */}
            {isDefaultMovies && heroMovies.length > 0 && (
              <HeroBanner
                movies={heroMovies}
                onWatchMovie={handleSelectMovie}
                onViewDetail={handleSelectMovie}
                onBookmarkChanged={refreshCounters}
                onSelectCategory={handleSelectCategory}
              />
            )}

            {isDefaultMovies ? (
              /* Movies Page Category Rows - Pure BL Movies Module */
              <div className="w-full max-w-full pt-0 pb-4 sm:pb-6 space-y-6 sm:space-y-8">
                {/* 1. Phim Mới Cập Nhật */}
                <div id="movie-row-phim-moi-cap-nhat">
                  <MovieRow
                    title={t.categories.newUpdates || 'Phim Mới Cập Nhật'}
                    subtitle={t.categories.newUpdatesDesc || 'Các tập phim Boys\' Love mới nhất vừa lên sóng'}
                    icon={<Sparkles className="w-5 h-5 text-pink-400" />}
                    categorySlug="phim-moi-cap-nhat"
                    categoryType="type"
                    onSelectMovie={handleSelectMovie}
                    onViewAll={() => handleSelectCategory('type', 'phim-moi-cap-nhat', t.categories.newUpdates || 'Phim Mới Cập Nhật')}
                    onBookmarkChanged={refreshCounters}
                  />
                </div>

                {/* 2. Phim Học Đường */}
                <MovieRow
                  title="Phim Học Đường"
                  subtitle="Tuyển tập Boys' Love học đường & thanh xuân vườn trường ngập tràn cảm xúc"
                  icon={<GraduationCap className="w-5 h-5 text-pink-400" />}
                  categorySlug="hoc-duong"
                  categoryType="genre"
                  onSelectMovie={handleSelectMovie}
                  onViewAll={() => handleSelectCategory('genre', 'hoc-duong', 'Phim Học Đường')}
                  onBookmarkChanged={refreshCounters}
                />

                {/* 3. Phim Hành Động */}
                <MovieRow
                  title="Phim Hành Động"
                  subtitle="Gia tộc, sát thủ, mafia & kịch tính nghẹt thở"
                  icon={<Flame className="w-5 h-5 text-orange-400" />}
                  categorySlug="hanh-dong"
                  categoryType="genre"
                  onSelectMovie={handleSelectMovie}
                  onViewAll={() => handleSelectCategory('genre', 'hanh-dong', 'Phim Hành Động')}
                  onBookmarkChanged={refreshCounters}
                />

                {/* 3. Phim Cổ Trang */}
                <MovieRow
                  title={t.categories.costumeBL || 'Phim Cổ Trang'}
                  subtitle={t.categories.costumeBLDesc || 'Kiếm hiệp, cung đình & tiên hiệp đam mỹ đặc sắc'}
                  icon={<Crown className="w-5 h-5 text-amber-400" />}
                  categorySlug="co-trang"
                  categoryType="genre"
                  onSelectMovie={handleSelectMovie}
                  onViewAll={() => handleSelectCategory('genre', 'co-trang', t.categories.costumeBL || 'Phim Cổ Trang')}
                  onBookmarkChanged={refreshCounters}
                />

                {/* 4. Phim Bộ */}
                <MovieRow
                  title={t.categories.series || 'Phim Bộ'}
                  subtitle={t.categories.seriesDesc || 'Các series dài tập cập nhật liên tục'}
                  icon={<Layers className="w-5 h-5 text-violet-400" />}
                  categorySlug="phim-bo"
                  categoryType="type"
                  onSelectMovie={handleSelectMovie}
                  onViewAll={() => handleSelectCategory('type', 'phim-bo', t.categories.series || 'Phim Bộ')}
                  onBookmarkChanged={refreshCounters}
                />

                {/* 5. Phim Lẻ */}
                <MovieRow
                  title={t.categories.movies || 'Phim Lẻ'}
                  subtitle={t.categories.moviesDesc || 'Phim điện ảnh BL đặc sắc, trọn vẹn cảm xúc'}
                  icon={<Film className="w-5 h-5 text-pink-400" />}
                  categorySlug="phim-le"
                  categoryType="type"
                  onSelectMovie={handleSelectMovie}
                  onViewAll={() => handleSelectCategory('type', 'phim-le', t.categories.movies || 'Phim Lẻ')}
                  onBookmarkChanged={refreshCounters}
                />

                {/* 6. Phim AI */}
                <MovieRow
                  title={t.nav.aiMovies || 'Phim AI'}
                  subtitle="Tuyển tập phim Boys' Love công nghệ AI sáng tạo độc đáo"
                  icon={<Sparkles className="w-5 h-5 text-cyan-400" />}
                  categorySlug="phim-ai"
                  categoryType="type"
                  onSelectMovie={handleSelectMovie}
                  onViewAll={() => handleSelectCategory('type', 'phim-ai', t.nav.aiMovies || 'Phim AI')}
                  onBookmarkChanged={refreshCounters}
                />

                {/* 7. TV Shows */}
                <MovieRow
                  title={t.categories.tvShows || 'TV Shows'}
                  subtitle={t.categories.tvShowsDesc || 'Chương trình truyền hình thực tế & gameshow giải trí'}
                  icon={<MonitorPlay className="w-5 h-5 text-emerald-400" />}
                  categorySlug="tv-shows"
                  categoryType="type"
                  onSelectMovie={handleSelectMovie}
                  onViewAll={() => handleSelectCategory('type', 'tv-shows', t.categories.tvShows || 'TV Shows')}
                  onBookmarkChanged={refreshCounters}
                />

                {/* 8. Kết Nối Cùng Vũ Trụ BLSub */}
                <CosmicOrbitSection
                  onSelectCategory={handleSelectCategory}
                  onOpenFavorites={() => {
                    setFavHistTab('favorites');
                    setIsFavHistModalOpen(true);
                  }}
                />
              </div>
            ) : (
              /* Filtered / Category / Search Results Grid View */
              <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-12 pt-[104px] sm:pt-32">
                <MovieGrid
                  title={activeFilter.label}
                  subtitle={
                    activeFilter.type === 'search'
                      ? `${t.search.resultsFor}: "${activeFilter.value}"`
                      : undefined
                  }
                  movies={movies}
                  isLoading={isLoading}
                  onSelectMovie={handleSelectMovie}
                  onBookmarkChanged={refreshCounters}
                  onRetry={() => fetchMoviesData(activeFilter.type, activeFilter.value, paginate.current_page)}
                />

                {/* Pagination Controls */}
                {!isLoading && movies.length > 0 && (
                  <Pagination
                    paginate={paginate}
                    onPageChange={handlePageChange}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* Watch View Screen */}
        {viewMode === 'watch' && (
          <div>
            {isDetailLoading ? (
              <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4 pt-[104px] sm:pt-32">
                <div className="w-12 h-12 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
                <p className="text-slate-400 text-sm font-semibold animate-pulse">
                  {t.player.loadingTitle}
                </p>
              </div>
            ) : movieDetail ? (
              <WatchView
                movie={movieDetail}
                initialEpisodeSlug={currentMovieEpisodeSlug}
                onEpisodeChange={handleWatchEpisodeChange}
                relatedMovies={relatedMovies}
                onBack={handleNavigateHome}
                onSelectMovie={handleSelectMovie}
                onBookmarkChanged={refreshCounters}
                onSelectCategory={handleSelectCategory}
              />
            ) : (
              <div className="min-h-[50vh] flex flex-col items-center justify-center pt-[104px] sm:pt-32 text-center space-y-4">
                <p className="text-white font-bold text-lg">{t.errors.cannotLoadMovie}</p>
                <button
                  onClick={handleNavigateHome}
                  className="px-6 py-2.5 rounded-2xl btn-dammy text-white text-sm font-bold shadow-lg hover:scale-105 transition-all cursor-pointer"
                >
                  {t.errors.backToHome}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Phân hệ: TRUYỆN TRANH BL (Hub Page) */}
        {viewMode === 'comic_hub' && (
          <div className="w-full max-w-full">
            <ComicHubView
              onSelectComic={handleSelectComic}
              onBookmarkChanged={refreshCounters}
              searchQuery={globalRealtimeSearch}
              onSearchChange={setGlobalRealtimeSearch}
              selectedGenre={comicGenre}
              onGenreChange={handleSelectComicGenreUrl}
              selectedCountry={comicCountry}
              onCountryChange={(c) => setComicCountry(c)}
              selectedStatus={comicStatus}
              onStatusChange={(s) => setComicStatus(s)}
              sortBy={comicSort as any}
              onSortChange={(sb) => setComicSort(sb)}
            />
          </div>
        )}

        {/* Phân hệ: TRUYỆN TRANH BL (Chi Tiết Truyện) */}
        {viewMode === 'comic_detail' && (
          <div>
            {(() => {
              const currentComic = activeComicDetail || (currentComicSlug ? getComicBySlug(currentComicSlug) : null);
              return currentComic || isComicDetailLoading ? (
                <ComicDetailView
                  comic={
                    currentComic || {
                      id: currentComicSlug || '',
                      title: 'Đang tải thông tin truyện tranh...',
                      slug: currentComicSlug || '',
                      cover: '',
                      author: 'Đang cập nhật',
                      totalChapters: 0,
                      latestChapter: 'Đang tải...',
                      status: 'ongoing',
                      genres: ['Đam Mỹ'],
                      synopsis: 'Đang tải thông tin chi tiết...',
                      views: 0,
                      rating: 5,
                      releaseYear: 2026,
                      updatedAt: 'Hôm nay',
                      chapters: [],
                    }
                  }
                  isLoading={isComicDetailLoading && !activeComicDetail}
                  onBack={handleNavigateComics}
                  onReadChapter={(chapterNum) => currentComicSlug && handleReadComicChapter(currentComicSlug, chapterNum)}
                  onSelectComic={handleSelectComic}
                  onSelectGenre={handleSelectComicGenreUrl}
                  onBookmarkChanged={refreshCounters}
                />
              ) : (
                <div className="min-h-[50vh] flex flex-col items-center justify-center pt-24 text-center space-y-4">
                  <p className="text-white font-bold text-lg">Không tìm thấy truyện tranh</p>
                  <button
                    onClick={handleNavigateComics}
                    className="px-6 py-2.5 rounded-2xl btn-dammy text-white text-sm font-bold shadow-lg hover:scale-105 transition-all cursor-pointer"
                  >
                    Quay Lại Mục Truyện Tranh
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* Phân hệ: TRUYỆN TRANH BL (Trình Đọc Webtoon / Reader) */}
        {viewMode === 'comic_reader' && (
          <div>
            {(() => {
              const comic = activeComicDetail || (currentComicSlug ? getComicBySlug(currentComicSlug) : null);
              const chapter = comic?.chapters?.find((ch) => ch.chapterNumber === currentComicChapter);
              const fallbackComic: ComicItem = {
                id: currentComicSlug || '',
                title: 'Truyện Tranh',
                slug: currentComicSlug || '',
                cover: '',
                author: 'Đang cập nhật',
                totalChapters: 1,
                latestChapter: `Chap ${typeof currentComicChapter === 'number' ? currentComicChapter : 0}`,
                status: 'ongoing',
                genres: [],
                synopsis: '',
                views: 0,
                rating: 5,
                releaseYear: 2026,
                updatedAt: 'Hôm nay',
                chapters: [],
              };
              return currentComicSlug ? (
                <ComicReader
                  comic={comic || fallbackComic}
                  chapter={chapter}
                  initialChapterNumber={typeof currentComicChapter === 'number' ? currentComicChapter : 0}
                  onBack={() => handleSelectComic(currentComicSlug)}
                  onBackToDetail={() => handleSelectComic(currentComicSlug)}
                  onSelectChapter={(num) => handleReadComicChapter(currentComicSlug, num)}
                  onChangeChapter={(num) => handleReadComicChapter(currentComicSlug, num)}
                  onBookmarkChanged={refreshCounters}
                />
              ) : (
                <div className="min-h-[50vh] flex flex-col items-center justify-center pt-24 text-center space-y-4">
                  <p className="text-white font-bold text-lg">Không tìm thấy chương truyện tranh</p>
                  <button
                    onClick={() =>
                      currentComicSlug
                        ? handleSelectComic(currentComicSlug)
                        : handleNavigateComics()
                    }
                    className="px-6 py-2.5 rounded-2xl btn-dammy text-white text-sm font-bold shadow-lg hover:scale-105 transition-all cursor-pointer"
                  >
                    Quay Lại Chi Tiết Truyện
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* Phân hệ: TIỂU THUYẾT BL & ĐAM MỸ (Hub Page) */}
        {viewMode === 'novel_hub' && (
          <div className="w-full max-w-full">
            <NovelHubView
              onSelectNovel={handleSelectNovel}
              onReadChapter={handleReadNovelChapter}
              onBookmarkChanged={refreshCounters}
              searchQuery={globalRealtimeSearch}
              onSearchChange={setGlobalRealtimeSearch}
              selectedGenre={novelGenre}
              onGenreChange={handleSelectNovelGenreUrl}
              selectedCountry={novelCountry}
              onCountryChange={(c) => setNovelCountry(c)}
              selectedStatus={novelStatus}
              onStatusChange={(s) => setNovelStatus(s)}
              sortBy={novelSort as any}
              onSortChange={(sb) => setNovelSort(sb)}
            />
          </div>
        )}

        {/* Phân hệ: TIỂU THUYẾT BL & ĐAM MỸ (Chi Tiết Tiểu Thuyết) */}
        {viewMode === 'novel_detail' && (
          <div>
            {(() => {
              const currentNovel = activeNovelDetail || (currentNovelSlug ? getNovelBySlug(currentNovelSlug) : null);
              return currentNovel || isNovelDetailLoading ? (
                <NovelDetailView
                  novel={
                    currentNovel || {
                      id: currentNovelSlug || '',
                      title: 'Đang tải tiểu thuyết...',
                      slug: currentNovelSlug || '',
                      cover: '',
                      author: 'Đang cập nhật',
                      totalChapters: 0,
                      latestChapter: 'Đang tải...',
                      status: 'ongoing',
                      wordCount: 'Đang tính...',
                      genres: ['Đam Mỹ'],
                      synopsis: 'Đang tải thông tin chi tiết...',
                      quoteSnippet: '',
                      views: 0,
                      rating: 5,
                      updatedAt: 'Hôm nay',
                      chapters: [],
                    }
                  }
                  isLoading={isNovelDetailLoading && !activeNovelDetail}
                  onBack={handleNavigateNovels}
                  onReadChapter={(chapterNum) => currentNovelSlug && handleReadNovelChapter(currentNovelSlug, chapterNum)}
                  onSelectNovel={handleSelectNovel}
                  onSelectGenre={handleSelectNovelGenreUrl}
                  onBookmarkChanged={refreshCounters}
                />
              ) : (
                <div className="min-h-[50vh] flex flex-col items-center justify-center pt-24 text-center space-y-4">
                  <p className="text-white font-bold text-lg">Không tìm thấy tiểu thuyết</p>
                  <button
                    onClick={handleNavigateNovels}
                    className="px-6 py-2.5 rounded-2xl btn-dammy text-white text-sm font-bold shadow-lg hover:scale-105 transition-all cursor-pointer"
                  >
                    Quay Lại Mục Tiểu Thuyết
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* Phân hệ: TIỂU THUYẾT BL & ĐAM MỸ (Trình Đọc E-Reader Chuyên Nghiệp) */}
        {viewMode === 'novel_reader' && (
          <div>
            {(() => {
              const novel = activeNovelDetail || (currentNovelSlug ? getNovelBySlug(currentNovelSlug) : null);
              const chapter = novel?.chapters?.find((ch) => ch.chapterNumber === currentNovelChapter);
              const fallbackNovel: NovelItem = {
                id: currentNovelSlug || '',
                title: 'Tiểu Thuyết',
                slug: currentNovelSlug || '',
                cover: '',
                author: 'Đang cập nhật',
                totalChapters: 1,
                latestChapter: `Chương ${currentNovelChapter || 1}`,
                status: 'ongoing',
                wordCount: '1.000 chữ',
                genres: [],
                synopsis: '',
                quoteSnippet: '',
                views: 0,
                rating: 5,
                updatedAt: 'Hôm nay',
                chapters: [],
              };
              return currentNovelSlug ? (
                <NovelReader
                  novel={novel || fallbackNovel}
                  chapter={chapter}
                  initialChapterNumber={currentNovelChapter || 1}
                  onBack={() => handleSelectNovel(currentNovelSlug)}
                  onBackToDetail={() => handleSelectNovel(currentNovelSlug)}
                  onSelectChapter={(num) => handleReadNovelChapter(currentNovelSlug, num)}
                  onChangeChapter={(num) => handleReadNovelChapter(currentNovelSlug, num)}
                  onBookmarkChanged={refreshCounters}
                />
              ) : (
                <div className="min-h-[50vh] flex flex-col items-center justify-center pt-24 text-center space-y-4">
                  <p className="text-white font-bold text-lg">Không tìm thấy chương tiểu thuyết</p>
                  <button
                    onClick={() =>
                      currentNovelSlug
                        ? handleSelectNovel(currentNovelSlug)
                        : handleNavigateNovels()
                    }
                    className="px-6 py-2.5 rounded-2xl btn-dammy text-white text-sm font-bold shadow-lg hover:scale-105 transition-all cursor-pointer"
                  >
                    Quay Lại Chi Tiết Tiểu Thuyết
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* Phân hệ: VŨ TRỤ THỂ LOẠI LIÊN KẾT ĐA PHƯƠNG TIỆN */}
        {viewMode === 'universal_genre' && (
          <div>
            <UniversalGenreView
              mode="genre"
              genreSlug={currentUniversalGenre || 'co-trang'}
              activeGenreSlug={currentUniversalGenre || 'co-trang'}
              onSelectMovie={handleSelectMovie}
              onSelectComic={handleSelectComic}
              onSelectNovel={handleSelectNovel}
              onBack={handleNavigateHome}
              onBookmarkChanged={refreshCounters}
            />
          </div>
        )}

        {/* Phân hệ: QUỐC GIA TỔNG HỢP (/quoc-gia/:slug) */}
        {viewMode === 'universal_country' && (
          <div>
            <UniversalGenreView
              mode="country"
              genreSlug={currentUniversalCountry || 'thai-lan'}
              activeGenreSlug={currentUniversalCountry || 'thai-lan'}
              onSelectMovie={handleSelectMovie}
              onSelectComic={handleSelectComic}
              onSelectNovel={handleSelectNovel}
              onBack={handleNavigateHome}
              onBookmarkChanged={refreshCounters}
            />
          </div>
        )}

        {/* Trang Tìm Kiếm Tổng Hợp (/tim-kiem?q=...) */}
        {viewMode === 'search' && (
          <SearchResultsView
            query={searchPageQuery}
            onSelectMovie={handleSelectMovie}
            onSelectComic={handleSelectComic}
            onSelectNovel={handleSelectNovel}
            onSearchSubmit={handleSearch}
            onBackHome={handleNavigateHome}
            onBookmarkChanged={refreshCounters}
          />
        )}

        {/* Trang Mới Cập Nhật (/moi-cap-nhat) & Bảng Xếp Hạng (/xep-hang) */}
        {(viewMode === 'latest_updates' || viewMode === 'rankings') && (
          <RankingUpdatesView
            mode={viewMode === 'rankings' ? 'ranking' : 'latest'}
            onSelectMovie={handleSelectMovie}
            onSelectComic={handleSelectComic}
            onSelectNovel={handleSelectNovel}
            onBackHome={handleNavigateHome}
            onBookmarkChanged={refreshCounters}
          />
        )}

        {/* Các trang thông tin tin cậy & E-E-A-T */}
        {viewMode === 'trust_about' && <TrustPageView pageType="about" onBackHome={handleNavigateHome} />}
        {viewMode === 'trust_contact' && <TrustPageView pageType="contact" onBackHome={handleNavigateHome} />}
        {viewMode === 'trust_privacy' && <TrustPageView pageType="privacy" onBackHome={handleNavigateHome} />}
        {viewMode === 'trust_terms' && <TrustPageView pageType="terms" onBackHome={handleNavigateHome} />}
        {viewMode === 'trust_dmca' && <TrustPageView pageType="dmca" onBackHome={handleNavigateHome} />}

        {/* Trang thông báo lỗi 404 (Không tìm thấy đường dẫn) */}
        {viewMode === 'not_found' && (
          <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 pt-32 pb-16 text-center">
            <div className="max-w-md w-full rounded-3xl bg-[#090d24]/85 border border-purple-500/30 backdrop-blur-xl p-8 sm:p-10 shadow-2xl shadow-purple-950/60 space-y-5">
              <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-pink-500/15 border border-pink-400/40 text-pink-300 text-xs font-extrabold tracking-widest uppercase">
                Lỗi 404
              </div>
              <h1 className="font-heading text-5xl sm:text-6xl font-extrabold bg-gradient-to-r from-pink-400 via-rose-300 to-cyan-300 bg-clip-text text-transparent">
                404
              </h1>
              <div className="space-y-2">
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  Không tìm thấy trang bạn yêu cầu
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Đường dẫn có thể đã bị thay đổi, xóa bỏ hoặc không tồn tại trên hệ thống BLSUB.top.
                </p>
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleNavigateHome}
                  className="px-6 py-2.5 rounded-2xl btn-dammy text-white text-sm font-bold shadow-lg shadow-pink-900/40 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  Quay Về Trang Chủ
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Scroll To Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          title="Cuộn lên đầu trang"
          className="fixed bottom-5 right-5 z-40 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl bg-violet-600/80 hover:bg-violet-600 text-white border border-white/20 shadow-lg shadow-violet-900/50 backdrop-blur-md transition-all transform hover:scale-110 active:scale-95 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4 stroke-[2.5]" />
        </button>
      )}

      {/* Favorites & History Modal (Kho Đã Lưu & Lịch Sử Tích Hợp Đa Phương Tiện) */}
      <FavoritesHistoryModal
        isOpen={isFavHistModalOpen}
        initialTab={favHistTab}
        bookmarks={getBookmarks()}
        history={getWatchHistory()}
        onClose={() => setIsFavHistModalOpen(false)}
        onSelectMovie={handleSelectMovie}
        onSelectComic={handleSelectComic}
        onSelectNovel={handleSelectNovel}
        onReadComicChapter={handleReadComicChapter}
        onReadNovelChapter={handleReadNovelChapter}
        onRefreshData={refreshCounters}
      />

      {/* Standalone Source Code Modal */}
      <SourceCodeModal
        isOpen={isSourceCodeModalOpen}
        onClose={() => setIsSourceCodeModalOpen(false)}
      />

      {/* Footer */}
      <footer className="mt-16 border-t border-purple-500/20 bg-[#060814]/80 backdrop-blur-xl py-8 sm:py-10 text-slate-400 text-xs sm:text-sm">
        <div className="w-full max-w-3xl mx-auto px-4 text-center flex flex-col items-center justify-center space-y-3 box-border">
          {/* Logo BLSUB.top */}
          <div className="flex items-center justify-center gap-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-violet-600 p-0.5 shadow-lg shadow-pink-600/30 flex items-center justify-center shrink-0 border border-white/20">
              <div className="w-full h-full rounded-[9px] bg-[#070a1c]/70 backdrop-blur-sm flex items-center justify-center">
                <Flower2 className="w-5 h-5 text-pink-300" />
              </div>
            </div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-heading font-extrabold text-2xl tracking-wider bg-gradient-to-r from-pink-400 via-rose-300 to-cyan-300 bg-clip-text text-transparent">
                BLSUB.top
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-pink-500/20 border border-pink-400/40 text-pink-300 text-[10px] font-extrabold tracking-wider uppercase">
                <Flower2 className="w-2.5 h-2.5 text-pink-400" />
                BL
              </span>
            </div>
          </div>

          <p className="text-pink-300/90 text-xs font-semibold">
            Nền tảng giải trí tổng hợp: Phim Vietsub • Truyện Tranh • Tiểu Thuyết
          </p>

          {/* Description */}
          <p className="text-purple-200/75 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
            Mọi nội dung trên website đều được tổng hợp từ các nguồn công khai trên Internet. Chúng tôi không lưu trữ bất kỳ tệp tin nào
          </p>

          {/* Copyright & Rights */}
          <div className="pt-3 border-t border-purple-500/15 w-full max-w-md mx-auto text-center text-xs text-slate-500">
            <p>© 2026 BLSUB.top. {t.footer.rightsReserved}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
