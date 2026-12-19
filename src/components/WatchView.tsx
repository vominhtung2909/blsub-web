import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Play,
  Moon,
  Sun,
  Bookmark,
  Server,
  Layers,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Users,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { CategoryGroup, EpisodeItem, EpisodeServer, MovieDetail, MovieItem } from '../types/movie';
import { isBookmarked, saveWatchProgress, toggleBookmark } from '../services/storage';
import { GENRES, COUNTRIES } from '../services/api';
import { injectMovieSchema, injectBreadcrumbSchema, resetDefaultSEO } from '../services/seo';
import { MoviePlayer } from './MoviePlayer';
import { getEpisodeLabel } from '../services/sheetService';
import {
  getStatusBadgeStyle,
  getTypeBadgeStyle,
  isMovieCompleted,
} from '../utils/movieBadgeHelpers';
import { CommentSection } from './CommentSection';
import { RecommendedMoviesCarousel } from './RecommendedMoviesCarousel';
import { toSlug } from '../utils/slug';
import { trackContentView } from '../services/weeklyRankingService';
import { buildDetailFaqs, isAdultContent } from '../data/seoContent';
import { SeoBreadcrumb } from './SeoBreadcrumb';
import { AdultWarningBanner, DetailSeoEnhancements } from './DetailSeoEnhancements';

function findGenreSlug(genreName: string): string {
  const clean = genreName.trim().toLowerCase();
  const found = GENRES.find((g) => g.name.toLowerCase() === clean);
  if (found) return found.slug;

  if (clean.includes('hài')) return 'hai-huoc';
  if (clean.includes('hành động')) return 'hanh-dong';
  if (clean.includes('tình cảm') || clean.includes('lãng mạn')) return 'tinh-cam';
  if (clean.includes('thanh xuân')) return 'thanh-xuan';
  if (clean.includes('cổ trang')) return 'co-trang';
  if (clean.includes('tâm lý')) return 'tam-ly';
  if (clean.includes('võ thuật')) return 'vo-thuat';
  if (clean.includes('viễn tưởng')) return 'vien-tuong';
  if (clean.includes('phiêu lưu')) return 'phieu-luu';
  if (clean.includes('kinh dị')) return 'kinh-di';
  if (clean.includes('khoa học')) return 'khoa-hoc';
  if (clean.includes('thần thoại')) return 'than-thoai';
  if (clean.includes('chính kịch')) return 'chinh-kich';
  if (clean.includes('bí ẩn')) return 'bi-an';
  if (clean.includes('học đường')) return 'hoc-duong';
  if (clean.includes('âm nhạc')) return 'am-nhac';
  if (clean.includes('gia đình')) return 'gia-dinh';
  if (clean.includes('tài liệu')) return 'tai-lieu';
  if (clean.includes('chiến tranh')) return 'chien-tranh';
  if (clean.includes('thể thao')) return 'the-thao';
  if (clean.includes('kinh điển')) return 'kinh-dien';
  if (clean.includes('hình sự')) return 'hinh-su';
  if (clean.includes('hoạt hình') || clean.includes('anime')) return 'hoat-hinh';

  return toSlug(genreName);
}

function findCountrySlug(countryName: string): string {
  const clean = countryName.trim().toLowerCase();
  const found = COUNTRIES.find((c) => c.name.toLowerCase() === clean);
  if (found) return found.slug;

  if (clean.includes('hàn') || clean.includes('korea')) return 'han-quoc';
  if (clean.includes('trung') || clean.includes('china')) return 'trung-quoc';
  if (clean.includes('nhật') || clean.includes('japan')) return 'nhat-ban';
  if (
    clean.includes('âu') ||
    clean.includes('mỹ') ||
    clean.includes('us') ||
    clean.includes('united states') ||
    clean.includes('america')
  )
    return 'au-my';
  if (clean.includes('thái') || clean.includes('thai')) return 'thai-lan';
  if (clean.includes('việt') || clean.includes('vietnam')) return 'viet-nam';
  if (clean.includes('đài') || clean.includes('taiwan')) return 'dai-loan';
  if (clean.includes('hồng') || clean.includes('hong kong')) return 'hong-kong';
  if (clean.includes('ấn') || clean.includes('india')) return 'an-do';

  return toSlug(countryName);
}

function resolveEpisodeIndexBySlug(
  eps: EpisodeItem[],
  episodeSlug?: string,
  fallbackIndex = 0
): number {
  if (!eps || eps.length === 0) return 0;
  if (!episodeSlug || !episodeSlug.trim()) {
    return Math.min(Math.max(0, fallbackIndex), eps.length - 1);
  }
  const target = toSlug(episodeSlug);
  const directIdx = eps.findIndex(
    (ep, idx) =>
      toSlug(getEpisodeLabel(ep, idx)) === target ||
      toSlug(ep.slug || '') === target
  );
  if (directIdx >= 0) return directIdx;

  // Hỗ trợ khớp số tập dạng tap-4 <-> "4" hoặc "Tập 4"
  const numMatch = target.match(/^(?:tap-)?(\d+)$/);
  if (numMatch) {
    const numStr = numMatch[1];
    const numIdx = eps.findIndex((ep, idx) => {
      const labelSlug = toSlug(getEpisodeLabel(ep, idx));
      return labelSlug === numStr || labelSlug === `tap-${numStr}`;
    });
    if (numIdx >= 0) return numIdx;
  }

  return Math.min(Math.max(0, fallbackIndex), eps.length - 1);
}

function resolveInitialValidServer(movie: MovieDetail, preferredIndex: number): number {
  if (movie?.episodes && movie.episodes.length > 0) {
    if (movie.episodes[0]?.items?.length > 0) {
      return 0;
    }
    if (movie.episodes[preferredIndex]?.items?.length > 0) {
      return preferredIndex;
    }
    const firstWithEps = movie.episodes.findIndex((s) => s.items && s.items.length > 0);
    return firstWithEps >= 0 ? firstWithEps : 0;
  }
  return 0;
}

interface WatchViewProps {
  movie: MovieDetail;
  initialServerIndex?: number;
  initialEpisodeIndex?: number;
  initialEpisodeSlug?: string;
  onEpisodeChange?: (episodeSlug: string) => void;
  relatedMovies: MovieItem[];
  onBack: () => void;
  onSelectMovie: (slug: string) => void;
  onBookmarkChanged?: () => void;
  onSelectCategory?: (type: 'type' | 'genre' | 'country', value: string, label: string) => void;
}

export const WatchView: React.FC<WatchViewProps> = ({
  movie,
  initialServerIndex = 0,
  initialEpisodeIndex = 0,
  initialEpisodeSlug,
  onEpisodeChange,
  relatedMovies,
  onBack,
  onSelectMovie,
  onBookmarkChanged,
  onSelectCategory,
}) => {
  const [currentServerIndex, setCurrentServerIndex] = useState(() =>
    resolveInitialValidServer(movie, initialServerIndex)
  );
  const [currentEpisodeIndex, setCurrentEpisodeIndex] = useState(() => {
    const validServerIdx = resolveInitialValidServer(movie, initialServerIndex);
    const initialEps = movie?.episodes?.[validServerIdx]?.items || [];
    return resolveEpisodeIndexBySlug(initialEps, initialEpisodeSlug, initialEpisodeIndex);
  });
  const [isLightsOff, setIsLightsOff] = useState(false);
  const [episodeSearch, setEpisodeSearch] = useState('');
  const [isSaved, setIsSaved] = useState(() => isBookmarked(movie.slug));
  const [playerKey] = useState(Date.now());
  const [watchedEpisodes, setWatchedEpisodes] = useState<Record<string, boolean>>({});

  const playerRef = useRef<HTMLDivElement>(null);

  // Đồng bộ lại state cục bộ khi chuyển sang phim khác trong WatchView
  useEffect(() => {
    const validServerIdx = resolveInitialValidServer(movie, initialServerIndex);
    const initialEps = movie?.episodes?.[validServerIdx]?.items || [];
    setCurrentServerIndex(validServerIdx);
    setCurrentEpisodeIndex(
      resolveEpisodeIndexBySlug(initialEps, initialEpisodeSlug, initialEpisodeIndex)
    );
    setEpisodeSearch('');
    setIsSaved(isBookmarked(movie.slug));
  }, [movie.slug, initialServerIndex, initialEpisodeIndex]);

  // Đồng bộ khi URL :tapSlug thay đổi trực tiếp trên cùng một phim (ví dụ bấm Back/Forward trình duyệt)
  useEffect(() => {
    if (!initialEpisodeSlug) return;
    const serverEps = movie?.episodes?.[currentServerIndex]?.items || movie?.episodes?.[0]?.items || [];
    if (serverEps.length === 0) return;
    const matchedIdx = resolveEpisodeIndexBySlug(serverEps, initialEpisodeSlug, currentEpisodeIndex);
    if (matchedIdx !== currentEpisodeIndex) {
      setCurrentEpisodeIndex(matchedIdx);
    }
  }, [initialEpisodeSlug]);

  // Trigger Google Apps Script view counter API automatically when viewing movie (session deduplicated)
  useEffect(() => {
    if (movie?.slug) {
      trackContentView('movie', movie.slug);
    }
    const targetStt = movie?.stt || movie?.id;
    if (targetStt) {
      const pingUrl = `https://script.google.com/macros/s/AKfycbwD4_SE3TS07NXkz914wAK_pUhpseu37PK-pcnlxi04ee1AJsVErc5_4o7FdiVNm_jL/exec?stt=${encodeURIComponent(String(targetStt))}`;
      fetch(pingUrl, { mode: 'no-cors' }).catch((err) => {
        console.warn('View counter ping warning:', err);
      });
    }
  }, [movie?.slug, movie?.stt, movie?.id]);

  // Adjust server index if current selected server has no episodes
  useEffect(() => {
    if (movie?.episodes && movie.episodes.length > 0) {
      const validIndex = movie.episodes.findIndex((s) => s.items && s.items.length > 0);
      if (
        validIndex >= 0 &&
        (!movie.episodes[currentServerIndex] || movie.episodes[currentServerIndex].items.length === 0)
      ) {
        setCurrentServerIndex(validIndex);
        setCurrentEpisodeIndex(0);
      }
    }
  }, [movie, currentServerIndex]);

  // Server Definitions: 0: Server 1 (X), 1: Server 2 (Telegram), 2: Server 3 (OK.ru), 3: Server 4 (DoodStream)
  const defaultServerNames = ['Server 1', 'Server 2', 'Server 3', 'Server 4'];

  const servers: EpisodeServer[] = movie?.episodes || [];
  const currentServer: EpisodeServer | undefined = servers[currentServerIndex] || servers[0];
  const episodes: EpisodeItem[] = currentServer?.items || [];
  const activeEpisode: EpisodeItem | undefined = episodes[currentEpisodeIndex] || episodes[0];
  const activeEpisodeLabel = activeEpisode
    ? getEpisodeLabel(activeEpisode, currentEpisodeIndex)
    : '';
  const activeEpisodeKey =
    activeEpisodeLabel.toLowerCase() || activeEpisode?.slug || String(currentEpisodeIndex);

  // Save watch progress to local storage
  useEffect(() => {
    if (movie && currentServer && activeEpisode) {
      saveWatchProgress(
        movie,
        currentServerIndex,
        currentServer.server_name || defaultServerNames[currentServerIndex] || 'Server 1',
        currentEpisodeIndex,
        activeEpisodeLabel || activeEpisode.name,
        activeEpisode.slug
      );

      const key = `${movie.slug}_${currentServerIndex}_${currentEpisodeIndex}`;
      setWatchedEpisodes((prev) => ({ ...prev, [key]: true }));
    }
  }, [movie, currentServerIndex, currentEpisodeIndex, currentServer, activeEpisode, activeEpisodeLabel]);

  // SEO & Schema Injection
  useEffect(() => {
    if (movie) {
      injectMovieSchema(movie, activeEpisodeLabel || activeEpisode?.name);

      let genreName = 'Phim BL';
      if (movie.category) {
        try {
          const catGroups = Object.values(movie.category) as CategoryGroup[];
          for (const g of catGroups) {
            if (g.group?.name?.toLowerCase().includes('thể loại') && g.list && g.list.length > 0) {
              genreName = g.list[0].name;
              break;
            }
          }
        } catch {
          // ignore
        }
      }

      const pathParts = (window.location.pathname || '').replace(/\/+$/, '').split('/').filter(Boolean);
      const cleanMovieUrl =
        pathParts[0] === 'phim' && pathParts[1] === movie.slug && pathParts[2] && pathParts[2] !== 'tap-1'
          ? `/phim/${movie.slug}/${pathParts[2]}`
          : `/phim/${movie.slug}/tap-1`;

      injectBreadcrumbSchema([
        { name: 'Trang Chủ', url: '/' },
        { name: genreName, url: `/phim/the-loai/${findGenreSlug(genreName)}` },
        { name: movie.ten_viet || movie.name, url: cleanMovieUrl },
      ]);
    }

    return () => {
      resetDefaultSEO();
    };
  }, [movie, activeEpisode, activeEpisodeLabel]);

  const handleSelectServer = (index: number) => {
    const nextItems = servers[index]?.items || [];
    let nextEpIndex = 0;

    if (nextItems.length > 0) {
      const currentLabelLower = activeEpisodeLabel.toLowerCase();
      const matchedIndex = currentLabelLower
        ? nextItems.findIndex(
            (item, i) => getEpisodeLabel(item, i).toLowerCase() === currentLabelLower
          )
        : -1;

      if (matchedIndex >= 0) {
        nextEpIndex = matchedIndex;
      } else if (currentEpisodeIndex < nextItems.length) {
        nextEpIndex = currentEpisodeIndex;
      }
    }

    setCurrentServerIndex(index);
    setCurrentEpisodeIndex(nextEpIndex);

    const nextEp = nextItems[nextEpIndex];
    if (nextEp && onEpisodeChange) {
      const nextSlug = toSlug(getEpisodeLabel(nextEp, nextEpIndex));
      if (nextSlug) onEpisodeChange(nextSlug);
    }
  };

  const handleSelectEpisode = (index: number) => {
    setCurrentEpisodeIndex(index);
    const nextEp = episodes[index];
    if (nextEp && onEpisodeChange) {
      const nextSlug = toSlug(getEpisodeLabel(nextEp, index));
      if (nextSlug) onEpisodeChange(nextSlug);
    }
    if (playerRef.current && window.innerWidth < 1024) {
      playerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handlePrevEpisode = () => {
    if (currentEpisodeIndex > 0) {
      handleSelectEpisode(currentEpisodeIndex - 1);
    }
  };

  const handleNextEpisode = () => {
    if (currentEpisodeIndex < episodes.length - 1) {
      handleSelectEpisode(currentEpisodeIndex + 1);
    }
  };

  const handleToggleBookmark = () => {
    const nextState = toggleBookmark(movie);
    setIsSaved(nextState);
    if (onBookmarkChanged) onBookmarkChanged();
  };

  const filteredEpisodes = episodeSearch.trim()
    ? episodes.filter((ep, i) => {
        const q = episodeSearch.trim().toLowerCase();
        const label = getEpisodeLabel(ep, i).toLowerCase();
        return label.includes(q) || (ep.slug || '').toLowerCase().includes(q);
      })
    : episodes;

  // Title formatting
  const mainTitle = (movie.ten_viet || movie.name || 'Phim BL').trim();
  const englishTitle = (movie.ten_tieng_anh || (movie as any).english_name || '').trim();
  const originalTitle = (movie.ten_goc || movie.origin_name || '').trim();
  const subTitleParts = Array.from(new Set([englishTitle, originalTitle].filter(Boolean)));
  const subTitle = subTitleParts.length > 0 ? subTitleParts.join(' - ') : '';

  // Extract Metadata
  const categoriesList: string[] = [];
  let countryName = '';
  let releaseYear = '';
  let formatType = '';
  let statusName = '';

  if (movie?.category) {
    try {
      const catObj = movie.category as Record<
        string,
        { group?: { name: string }; list?: { name: string }[] }
      >;
      Object.values(catObj).forEach((group) => {
        const gName = group?.group?.name || '';
        if (group?.list && Array.isArray(group.list)) {
          group.list.forEach((item) => {
            if (gName.includes('Quốc gia')) {
              countryName = item.name;
            } else if (gName.includes('Năm')) {
              releaseYear = item.name;
            } else if (gName.includes('Định dạng')) {
              formatType = item.name;
            } else if (gName.includes('Tình trạng') || gName.includes('Trạng thái')) {
              statusName = item.name;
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

  const trangThaiVal =
    movie.trang_thai && movie.trang_thai.trim().toLowerCase() !== 'đang cập nhật'
      ? movie.trang_thai.trim()
      : statusName || 'Đang chiếu';

  const isCompleted = isMovieCompleted(movie);

  const formatDuration = (val?: string | number): string => {
    if (!val) return '';
    const str = String(val).trim();
    if (!str || str.toLowerCase() === 'đang cập nhật') return '';
    const numMatch = str.match(/\d+/);
    if (numMatch) {
      return `${numMatch[0]} Phút/tập`;
    }
    if (/phút\/tập/i.test(str)) return str;
    return `${str} Phút/tập`;
  };
  const thoiLuongVal = formatDuration(movie.thoi_luong || movie.time);

  const dienVienVal =
    movie.dien_vien && movie.dien_vien.trim().toLowerCase() !== 'đang cập nhật'
      ? movie.dien_vien.trim()
      : movie.casts && movie.casts.trim().toLowerCase() !== 'đang cập nhật'
      ? movie.casts.trim()
      : 'Đang cập nhật';

  const phanLoaiVal =
    movie.type && movie.type.trim().toLowerCase() !== 'đang cập nhật'
      ? movie.type.trim()
      : formatType || 'Phim Bộ';

  const rawGenres = movie.genres || '';
  const parsedGenres = rawGenres
    ? rawGenres
        .split(/[,/|]/)
        .map((g) => g.trim())
        .filter((g) => g && g.toLowerCase() !== 'đang cập nhật')
    : [];
  const finalGenres = parsedGenres.length > 0 ? parsedGenres : categoriesList;

  const namPhatHanhVal =
    movie.nam_phat_hanh && String(movie.nam_phat_hanh).trim().toLowerCase() !== 'đang cập nhật'
      ? String(movie.nam_phat_hanh).trim()
      : releaseYear || '';

  const quocGiaRaw =
    movie.country && movie.country.trim().toLowerCase() !== 'đang cập nhật'
      ? movie.country.trim()
      : countryName || '';
  const countryItems = quocGiaRaw
    ? quocGiaRaw
        .split(/[,/|]/)
        .map((c) => c.trim())
        .filter((c) => c && c.toLowerCase() !== 'đang cập nhật')
    : [];

  const cleanSynopsis = (() => {
    let desc = movie.noi_dung || movie.description || '';
    if (desc) {
      desc = desc.replace(/<[^>]*>?/gm, '').trim();
    }
    return desc && desc.toLowerCase() !== 'đang cập nhật'
      ? desc
      : 'Nội dung phim đang được cập nhật.';
  })();

  const movieThumbSrc =
    (movie.poster_url && movie.poster_url.trim()) ||
    (movie.thumb_url && movie.thumb_url.trim()) ||
    'https://placehold.co/320x180/070a1c/38bdf8?text=Phim+BL';

  const availableServerIndices = [0, 1, 2, 3].filter((sIndex) =>
    Boolean(servers[sIndex]?.items && servers[sIndex].items.length > 0)
  );

  const showAdultWarning = isAdultContent(finalGenres, movie.canh_bao_18, mainTitle);
  const movieFaqs = buildDetailFaqs({
    kind: 'movie',
    title: mainTitle,
    genres: finalGenres,
    country: countryItems[0],
    statusLabel: trangThaiVal,
    countLabel: episodes.length > 0 ? `${episodes.length} tập` : undefined,
    customFaq: movie.faq,
  });

  const breadcrumbItems = [
    { name: 'Trang Chủ', url: '/' },
    ...(finalGenres[0]
      ? [{ name: finalGenres[0], url: `/the-loai/${findGenreSlug(finalGenres[0])}` }]
      : []),
    { name: mainTitle },
  ];

  return (
    <>
      <div className="relative w-full pt-[90px] sm:pt-32 pb-12 sm:pb-16 animate-in fade-in duration-300">
        {/* Cinema Lights Off Dimmer Overlay */}
        {isLightsOff && (
          <div
            onClick={() => setIsLightsOff(false)}
            className="fixed inset-0 bg-black/95 z-[1100] backdrop-blur-md cursor-pointer transition-opacity duration-300 flex items-start justify-center pt-[90px] sm:pt-32"
          >
            <div className="bg-[#070a1c] text-white px-5 py-2.5 rounded-full border border-purple-500/40 text-xs sm:text-sm font-bold flex items-center gap-2.5 shadow-[0_0_30px_rgba(139,92,246,0.4)]">
              <Sun className="w-4 h-4 text-cyan-400" />
              <span>Chế độ rạp chiếu phim đang bật. Nhấn vào bất kỳ đâu để bật đèn.</span>
            </div>
          </div>
        )}

        <div className="w-full max-w-[1600px] mx-auto px-0 sm:px-5 md:px-6 lg:px-8 xl:px-10 space-y-3 sm:space-y-4 box-border">
          {/* Compact Top Breadcrumb Bar */}
          <div className="hidden sm:flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-white font-bold px-3.5 py-1.5 rounded-xl btn-dammy-subtle hover:btn-dammy transition-all cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Kho Phim</span>
            </button>

            <SeoBreadcrumb items={breadcrumbItems} />
          </div>

          {showAdultWarning && <AdultWarningBanner className="mx-3.5 sm:mx-0" />}

          {/* ================= MAIN 2-COLUMN LAYOUT (70% LEFT / 30% RIGHT ON DESKTOP) ================= */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] gap-4 sm:gap-5 xl:gap-6 items-start">
            {/* ==================== CỘT TRÁI (NỘI DUNG CHÍNH - ~70%) ==================== */}
            <div className="contents lg:block lg:col-start-1 lg:row-start-1 lg:min-w-0 lg:space-y-5">
              {/* 1. KHUNG TRÌNH PHÁT VIDEO (16:9) & THANH CÔNG CỤ */}
              <div className="order-1 w-full min-w-0 space-y-0 sm:space-y-4">
              <div
                ref={playerRef}
                className={`relative w-full transition-all duration-300 ${
                  isLightsOff ? 'z-[1150]' : 'z-10'
                }`}
              >
                <div className="relative w-full aspect-video rounded-none sm:rounded-2xl overflow-hidden bg-black shadow-[0_0_50px_rgba(236,72,153,0.22)] border-y sm:border border-pink-500/30">
                  <MoviePlayer
                    key={`${movie.slug}_${playerKey}`}
                    serverIndex={currentServerIndex}
                    episode={activeEpisode}
                    episodeIndex={currentEpisodeIndex}
                    movieTitle={mainTitle}
                    defaultPoster={movie.poster_url || movie.thumb_url || ''}
                    onSelectServer={handleSelectServer}
                    availableServers={{
                      s0: Boolean(servers[0]?.items?.length),
                      s1: Boolean(servers[1]?.items?.length),
                      s2: Boolean(servers[2]?.items?.length),
                      s3: Boolean(servers[3]?.items?.length),
                    }}
                  />
                </div>
              </div>

              {/* 2. THANH CÔNG CỤ NGAY DƯỚI KHUNG VIDEO */}
              <div
                className={`cosmic-glass w-full rounded-none sm:rounded-2xl border-x-0 border-t-0 sm:border border-purple-500/30 px-2.5 py-2 sm:px-4 sm:py-3 bg-[#060919]/85 backdrop-blur-xl shadow-[0_0_24px_rgba(139,92,246,0.12)] flex flex-nowrap sm:flex-wrap items-center justify-between gap-1.5 sm:gap-2.5 ${
                  isLightsOff ? 'relative z-[1150]' : ''
                }`}
              >
                {/* Bên trái: icon play + (ẩn "ĐANG XEM:" trên mobile) + {tên_tập_hiện_tại} */}
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-pink-500/15 border border-pink-500/35 flex items-center justify-center shrink-0">
                    <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-pink-400 fill-pink-400 ml-0.5" />
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm">
                    <span className="hidden sm:inline text-slate-400 font-bold uppercase tracking-wider shrink-0">
                      ĐANG XEM:
                    </span>
                    <span
                      title={activeEpisodeLabel || 'Đang cập nhật'}
                      className="text-white font-bold truncate"
                    >
                      {activeEpisodeLabel || 'Đang cập nhật'}
                    </span>
                  </div>
                </div>

                {/* Bên phải: TẬP TRƯỚC, TẬP TIẾP, TẮT ĐÈN (chỉ icon trên mobile), nút Lưu */}
                <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handlePrevEpisode}
                    disabled={currentEpisodeIndex <= 0}
                    className="inline-flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl btn-dammy-subtle hover:btn-dammy disabled:opacity-30 disabled:pointer-events-none text-white text-[10px] sm:text-xs font-bold uppercase tracking-wide transition-all cursor-pointer shadow-sm whitespace-nowrap shrink-0"
                    title="Tập trước"
                  >
                    <ChevronLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span>TẬP TRƯỚC</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextEpisode}
                    disabled={currentEpisodeIndex >= episodes.length - 1}
                    className="inline-flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl btn-dammy disabled:opacity-30 disabled:pointer-events-none text-white text-[10px] sm:text-xs font-bold uppercase tracking-wide transition-all cursor-pointer shadow-md whitespace-nowrap shrink-0"
                    title="Tập tiếp"
                  >
                    <span>TẬP TIẾP</span>
                    <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsLightsOff(!isLightsOff)}
                    aria-label={isLightsOff ? 'Bật đèn' : 'Tắt đèn'}
                    className={`inline-flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isLightsOff
                        ? 'btn-dammy text-white shadow-md border-cyan-400/70'
                        : 'btn-dammy-subtle hover:btn-dammy text-white'
                    }`}
                    title={isLightsOff ? 'Bật đèn' : 'Tắt đèn'}
                  >
                    {isLightsOff ? (
                      <Sun className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                    )}
                    <span className="hidden sm:inline">{isLightsOff ? 'BẬT ĐÈN' : 'TẮT ĐÈN'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleBookmark}
                    aria-label={isSaved ? 'Bỏ lưu phim' : 'Lưu phim'}
                    title={isSaved ? 'Đã lưu phim' : 'Lưu phim'}
                    className={`w-7 h-7 sm:w-9.5 sm:h-9.5 rounded-lg sm:rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 border ${
                      isSaved
                        ? 'btn-dammy text-white border-pink-400/80 shadow-[0_0_16px_rgba(236,72,153,0.5)]'
                        : 'btn-dammy-subtle hover:btn-dammy text-slate-200 hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isSaved ? 'fill-white text-white' : ''}`} />
                  </button>
                </div>
              </div>
              </div>

              {/* 3. KHU VỰC THÔNG TIN PHIM */}
              <div className="order-3 min-w-0 cosmic-glass w-full rounded-none sm:rounded-2xl border-x-0 sm:border border-purple-500/30 p-3.5 sm:p-5 md:p-6 bg-[#060919]/80 backdrop-blur-xl shadow-[0_0_30px_rgba(139,92,246,0.15)] space-y-4">
                {/* Tiêu đề phim lớn */}
                <div className="space-y-1 text-center sm:text-left">
                  <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold text-white font-heading leading-snug tracking-tight">
                    {mainTitle}
                  </h1>
                  {subTitle && (
                    <p className="text-xs sm:text-sm text-cyan-300/85 font-medium leading-relaxed">
                      {subTitle}
                    </p>
                  )}
                </div>

                {/* Hàng thẻ badge/tag nhỏ: Trạng thái, Năm, Thời lượng, Quốc gia, Định dạng, Thể loại */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Trạng thái */}
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wide border ${getStatusBadgeStyle(
                      trangThaiVal,
                      isCompleted
                    )}`}
                  >
                    {trangThaiVal}
                  </span>

                  {/* Năm phát hành */}
                  {namPhatHanhVal && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold bg-white/5 border border-purple-500/25 text-slate-200 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>{namPhatHanhVal}</span>
                    </span>
                  )}

                  {/* Thời lượng */}
                  {thoiLuongVal && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold bg-white/5 border border-purple-500/25 text-slate-200 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{thoiLuongVal}</span>
                    </span>
                  )}

                  {/* Quốc gia */}
                  {countryItems.map((countryItem, idx) => (
                    <button
                      key={`country-${idx}`}
                      type="button"
                      onClick={() =>
                        onSelectCategory?.('country', findCountrySlug(countryItem), countryItem)
                      }
                      title={`Xem phim quốc gia ${countryItem}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold bg-white/5 hover:bg-cyan-500/15 border border-purple-500/25 hover:border-cyan-400/50 text-slate-200 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{countryItem}</span>
                    </button>
                  ))}

                  {/* Định dạng (PHIM BỘ / PHIM LẺ) */}
                  {phanLoaiVal && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectCategory?.('type', toSlug(phanLoaiVal), phanLoaiVal)
                      }
                      title={phanLoaiVal}
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wide border transition-opacity hover:opacity-90 cursor-pointer ${getTypeBadgeStyle(
                        phanLoaiVal
                      )}`}
                    >
                      {phanLoaiVal}
                    </button>
                  )}

                  {/* Danh sách Thể loại */}
                  {finalGenres.map((cat, idx) => (
                    <button
                      key={`genre-${idx}`}
                      type="button"
                      onClick={() => onSelectCategory?.('genre', findGenreSlug(cat), cat)}
                      title={`Xem phim thể loại ${cat}`}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold bg-purple-950/50 hover:bg-pink-500/20 border border-purple-500/30 hover:border-pink-400/60 text-purple-200 hover:text-pink-200 transition-colors cursor-pointer"
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Khung cố định: NỘI DUNG PHIM & DIỄN VIÊN (Luôn mở sẵn) */}
                <div className="rounded-xl border border-purple-500/25 bg-[#090d1f]/75 overflow-hidden">
                  <div className="px-4 py-3">
                    <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-100">
                      NỘI DUNG PHIM &amp; DIỄN VIÊN
                    </h2>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-purple-500/20 space-y-3.5">
                    <div className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                      {cleanSynopsis}
                    </div>

                    <div className="pt-2.5 border-t border-white/[0.06] flex items-start gap-2.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-slate-400 font-semibold shrink-0 mt-0.5">
                        <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Diễn viên:</span>
                      </div>
                      <p className="text-white font-medium leading-relaxed break-words">
                        {dienVienVal}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. HÀNG PHIM ĐỀ XUẤT (SIÊU PHẨM KHÁC) */}
              {relatedMovies && relatedMovies.length > 0 && (
                <div className="order-5 w-full min-w-0">
                  <RecommendedMoviesCarousel
                    title="SIÊU PHẨM KHÁC"
                    movies={relatedMovies}
                    onSelectMovie={onSelectMovie}
                    onBookmarkChanged={onBookmarkChanged}
                  />
                </div>
              )}

              {/* 5. SEO: mo_ta_seo (chỉ hiển thị khi có nội dung) */}
              {movie.mo_ta_seo?.trim() && (
                <div className="order-6 w-full min-w-0 px-3.5 sm:px-0">
                  <DetailSeoEnhancements
                    title={mainTitle}
                    editorialText={movie.mo_ta_seo}
                  />
                </div>
              )}
            </div>

            {/* ==================== CỘT PHẢI (SIDEBAR CỐ ĐỊNH - ~30%) ==================== */}
            <aside className="contents lg:block lg:col-start-2 lg:row-start-1 lg:min-w-0 lg:space-y-5 lg:sticky lg:top-32">
              {/* 1. THẺ TRÊN: CHỌN SERVER & DANH SÁCH TẬP */}
              <div className="order-2 min-w-0 cosmic-glass w-full rounded-none sm:rounded-2xl border-x-0 sm:border border-purple-500/30 p-3.5 sm:p-5 bg-[#060919]/85 backdrop-blur-xl shadow-[0_0_30px_rgba(139,92,246,0.15)] space-y-4">
                {/* Phần CHỌN SERVER */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pink-400">
                    <Server className="w-4 h-4 text-pink-400 shrink-0" />
                    <span>CHỌN SERVER</span>
                  </div>

                  {/* Các nút Server khả dụng xếp gọn đều trên cùng một hàng ngang */}
                  <div className="flex items-center gap-1.5 sm:gap-2 w-full">
                    {availableServerIndices.length > 0 ? (
                      availableServerIndices.map((sIndex) => {
                        const isSelected = currentServerIndex === sIndex;
                        return (
                          <button
                            key={sIndex}
                            type="button"
                            onClick={() => handleSelectServer(sIndex)}
                            className={`flex-1 min-w-0 inline-flex items-center justify-center px-1 sm:px-3 py-2 rounded-xl text-[10.5px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? 'btn-dammy text-white shadow-md shadow-pink-500/25 border border-pink-400/80 ring-1 ring-pink-400/40'
                                : 'btn-dammy-subtle hover:btn-dammy text-slate-200'
                            }`}
                          >
                            <span className="truncate">Server #{sIndex + 1}</span>
                          </button>
                        );
                      })
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">
                        Đang cập nhật nguồn phát
                      </span>
                    )}
                  </div>
                </div>

                {/* Đường phân cách mảnh */}
                <div className="border-t border-purple-500/20" />

                {/* Phần DANH SÁCH TẬP */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                      <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>DANH SÁCH TẬP</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wide bg-purple-500/20 border border-purple-400/35 text-cyan-300 tabular-nums shrink-0">
                      {episodes.length} TẬP
                    </span>
                  </div>

                  {/* Tìm nhanh khi phim có nhiều tập */}
                  {episodes.length > 12 && (
                    <input
                      type="text"
                      placeholder="Tìm nhanh tập phim..."
                      value={episodeSearch}
                      onChange={(e) => setEpisodeSearch(e.target.value)}
                      className="w-full bg-[#090d1f]/90 border border-purple-500/25 focus:border-cyan-400/60 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-400 outline-none transition-colors"
                    />
                  )}

                  {/* Danh sách tập: mobile/tablet dạng lưới nút tập đều nhau, desktop dạng thẻ ngang có thumbnail */}
                  <div className="watch-episode-list grid grid-cols-3 sm:grid-cols-5 lg:block gap-2 lg:space-y-2 max-h-[300px] lg:max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
                    {filteredEpisodes.map((ep, idx) => {
                      const refIndex = episodes.indexOf(ep);
                      const originalIndex =
                        refIndex !== -1
                          ? refIndex
                          : ep.slug
                          ? episodes.findIndex((e) => e.slug === ep.slug)
                          : idx;
                      const isSelected = originalIndex === currentEpisodeIndex;
                      const isWatched =
                        watchedEpisodes[`${movie.slug}_${currentServerIndex}_${originalIndex}`];
                      const episodeLabel = getEpisodeLabel(ep, originalIndex);

                      return (
                        <button
                          key={ep.slug ? `${ep.slug}_${idx}` : idx}
                          id={`btn-episode-${ep.slug || idx}`}
                          type="button"
                          onClick={() => handleSelectEpisode(originalIndex)}
                          title={episodeLabel}
                          className={`watch-episode-item group w-full min-w-0 h-[38px] lg:h-auto flex items-center justify-center lg:justify-start gap-0 lg:gap-3 px-2 py-0 lg:p-2 rounded-xl border transition-all text-center lg:text-left cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-r from-violet-950/90 via-fuchsia-950/80 to-indigo-950/90 border-pink-400/80 shadow-[0_0_18px_rgba(236,72,153,0.28)]'
                              : 'bg-[#090d1f]/80 hover:bg-[#111734]/90 border-purple-500/20 hover:border-purple-400/50'
                          }`}
                        >
                          {/* Thumbnail chữ nhật bo góc bên trái (chỉ hiển thị trên desktop) */}
                          <div className="watch-episode-thumb hidden lg:block relative w-20 lg:w-24 aspect-video rounded-lg overflow-hidden shrink-0 bg-[#050713] border border-purple-500/25">
                            <img
                              src={movieThumbSrc}
                              alt={episodeLabel}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className={`w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105 ${
                                isSelected ? 'brightness-75' : 'brightness-90 group-hover:brightness-75'
                              }`}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  'https://placehold.co/320x180/070a1c/38bdf8?text=Phim+BL';
                              }}
                            />

                            {/* Overlay icon Play trên thumbnail khi đang phát hoặc hover */}
                            <div
                              className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${
                                isSelected
                                  ? 'bg-pink-600/30 opacity-100'
                                  : 'bg-black/35 opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              <span
                                className={`w-7 h-7 rounded-full flex items-center justify-center shadow-md ${
                                  isSelected
                                    ? 'bg-pink-500 text-white shadow-[0_0_12px_rgba(236,72,153,0.85)]'
                                    : 'bg-black/70 text-white border border-white/30'
                                }`}
                              >
                                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                              </span>
                            </div>
                          </div>

                          {/* Tên tập nguyên văn từ Sheet + trạng thái ĐANG XEM */}
                          <div className="watch-episode-meta min-w-0 w-full lg:w-auto lg:flex-1 lg:space-y-1">
                            <div className="watch-episode-title-row flex items-center justify-center lg:justify-between gap-1 lg:gap-1.5">
                              <span
                                className={`watch-episode-title text-xs lg:text-sm font-bold truncate ${
                                  isSelected
                                    ? 'text-white'
                                    : 'text-slate-200 group-hover:text-white'
                                }`}
                              >
                                {episodeLabel}
                              </span>
                              {isWatched && !isSelected && (
                                <CheckCircle2 className="watch-episode-check hidden lg:block w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              )}
                            </div>

                            {isSelected && (
                              <div className="watch-episode-playing hidden lg:flex items-center gap-1 text-[10px] lg:text-[11px] font-bold uppercase tracking-wider text-pink-400">
                                <Play className="w-2.5 h-2.5 fill-pink-400 shrink-0" />
                                <span>ĐANG XEM</span>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}

                    {filteredEpisodes.length === 0 && (
                      <p className="watch-episode-empty col-span-full lg:col-span-1 text-xs text-slate-400 text-center py-6">
                        {episodeSearch.trim()
                          ? `Không tìm thấy tập "${episodeSearch}"`
                          : 'Chưa có danh sách tập cho Server này.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* 2. THẺ DƯỚI: KHU VỰC BÌNH LUẬN (Gộp chung theo bộ phim, lưu kèm badge tập đang xem) */}
              <div className="order-4 w-full min-w-0">
                <CommentSection
                  contentType="movie"
                  itemSlug={movie.slug}
                  chapterSlug=""
                  episodeLabel={activeEpisodeLabel}
                />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
};
