import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BookOpen, X, RotateCcw } from 'lucide-react';
import { ComicItem } from '../types/comic';
import { getAllComics, fetchLiveComics } from '../services/comicService';
import { parseUpdateTimestamp } from '../services/sheetService';
import { ComicCard } from './ComicCard';
import { StoryHeroBanner } from './StoryHeroBanner';
import { StoryFilterBar } from './StoryFilterBar';
import { Pagination } from './Pagination';
import { CosmicOrbitSection } from './CosmicOrbitSection';
import { resolveWeeklyTop10ForHero } from '../services/weeklyRankingService';
import { toSlug } from '../utils/slug';
import {
  extractUniqueStoryCountries,
  extractUniqueStoryGenres,
  matchesStoryCountry,
} from '../utils/storyHelpers';
import { HUB_SEO_INTROS } from '../data/seoContent';
import {
  injectBreadcrumbSchema,
  injectItemListSchema,
  resetDefaultSEO,
} from '../services/seo';

const ITEMS_PER_PAGE = 30; // 5 hàng x 6 truyện trên màn hình máy tính

interface ComicHubViewProps {
  onSelectComic: (slug: string) => void;
  onBookmarkChanged?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  selectedGenre?: string;
  onGenreChange?: (genre: string) => void;
  selectedCountry?: string;
  onCountryChange?: (country: string) => void;
  selectedStatus?: string;
  onStatusChange?: (status: string) => void;
  sortBy?: 'updated' | 'views' | 'rating' | 'chapters';
  onSortChange?: (sort: 'updated' | 'views' | 'rating' | 'chapters') => void;
}

export const ComicHubView: React.FC<ComicHubViewProps> = ({
  onSelectComic,
  onBookmarkChanged,
  searchQuery: propSearchQuery,
  onSearchChange,
  selectedGenre: propSelectedGenre,
  onGenreChange,
  selectedCountry: propSelectedCountry,
  onCountryChange,
  selectedStatus: propSelectedStatus,
  onStatusChange,
  sortBy: propSortBy,
  onSortChange,
}) => {
  const [comics, setComics] = useState<ComicItem[]>(() => getAllComics());
  const [isLoading, setIsLoading] = useState(false);
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [localGenre, setLocalGenre] = useState<string>('Tất Cả');
  const [localCountry, setLocalCountry] = useState<string>('all');
  const [localStatus, setLocalStatus] = useState<string>('all');
  const [localSortBy, setLocalSortBy] = useState<'updated' | 'views' | 'rating' | 'chapters'>('updated');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const listSectionRef = useRef<HTMLElement>(null);

  const searchQuery = propSearchQuery !== undefined ? propSearchQuery : localSearchQuery;
  const handleSearchChange = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setLocalSearchQuery(val);
  };

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);
    fetchLiveComics()
      .then((data) => {
        if (!isCancelled && data && data.length > 0) {
          setComics(data);
        }
      })
      .catch((err) => {
        console.warn('Live comics fetch warning:', err);
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const selectedGenre = propSelectedGenre !== undefined ? propSelectedGenre : localGenre;
  const selectedCountry = propSelectedCountry !== undefined ? propSelectedCountry : localCountry;
  const selectedStatus = propSelectedStatus !== undefined ? propSelectedStatus : localStatus;
  const sortBy = propSortBy !== undefined ? propSortBy : localSortBy;

  const handleSetGenre = (g: string) => {
    if (onGenreChange) onGenreChange(g);
    else setLocalGenre(g);
  };

  const handleSetCountry = (c: string) => {
    if (onCountryChange) onCountryChange(c);
    else setLocalCountry(c);
  };

  const handleSetStatus = (s: string) => {
    if (onStatusChange) onStatusChange(s);
    else setLocalStatus(s);
  };

  const handleSetSort = (sb: 'updated' | 'views' | 'rating' | 'chapters') => {
    if (onSortChange) onSortChange(sb);
    else setLocalSortBy(sb);
  };

  // Top 10 Hero Comics (ưu tiên lấy từ Bảng xếp hạng Top 10 Tuần của Google Sheet API)
  const fallbackHeroComics = useMemo(() => {
    return [...comics]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 10);
  }, [comics]);

  const [weeklyHeroComics, setWeeklyHeroComics] = useState<ComicItem[]>([]);

  useEffect(() => {
    if (comics.length === 0) return;
    let isCancelled = false;
    resolveWeeklyTop10ForHero('comic', comics)
      .then((top10) => {
        if (!isCancelled && top10.length > 0) {
          setWeeklyHeroComics(top10);
        }
      })
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, [comics]);

  const heroComics = weeklyHeroComics.length > 0 ? weeklyHeroComics : fallbackHeroComics;

  // Danh sách Thể loại & Quốc gia động từ Google Sheet TruyenTranh
  const sheetGenres = useMemo(() => extractUniqueStoryGenres(comics), [comics]);
  const sheetCountries = useMemo(() => extractUniqueStoryCountries(comics), [comics]);

  // Lọc và sắp xếp toàn bộ truyện tranh
  const filteredComics = useMemo(() => {
    return comics
      .filter((comic) => {
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          !q ||
          comic.title.toLowerCase().includes(q) ||
          (comic.ten_truyen && comic.ten_truyen.toLowerCase().includes(q)) ||
          comic.author.toLowerCase().includes(q) ||
          (comic.tac_gia && comic.tac_gia.toLowerCase().includes(q)) ||
          comic.synopsis.toLowerCase().includes(q) ||
          (comic.noi_dung && comic.noi_dung.toLowerCase().includes(q));

        const matchesCountry = matchesStoryCountry(
          comic.quoc_gia || comic.country || '',
          selectedCountry
        );

        let matchesGenre = true;
        if (selectedGenre && selectedGenre !== 'Tất Cả' && selectedGenre !== 'all') {
          const target = selectedGenre.toLowerCase().trim();
          const targetSlug = toSlug(selectedGenre);
          const rawTheLoai = (comic.the_loai || comic.genres?.join(', ') || '').toLowerCase();
          const rawTheLoaiSlug = toSlug(comic.the_loai || comic.genres?.join(', ') || '');
          matchesGenre =
            rawTheLoai.includes(target) ||
            (Boolean(targetSlug) && rawTheLoaiSlug.includes(targetSlug)) ||
            comic.genres.some(
              (g) =>
                g.toLowerCase().includes(target) ||
                (Boolean(targetSlug) && toSlug(g) === targetSlug)
            );
        }

        let matchesStatus = true;
        if (selectedStatus !== 'all') {
          const sTarget = selectedStatus.toLowerCase();
          const rawSt = (comic.trang_thai || comic.rawStatus || comic.status || '').toLowerCase();
          if (sTarget.includes('hoàn') || sTarget === 'completed') {
            matchesStatus =
              comic.status === 'completed' || rawSt.includes('hoàn') || rawSt.includes('full');
          } else if (
            sTarget.includes('đang phát') ||
            sTarget.includes('tiến hành') ||
            sTarget.includes('cập nhật') ||
            sTarget === 'ongoing'
          ) {
            matchesStatus =
              comic.status === 'ongoing' || (!rawSt.includes('hoàn') && !rawSt.includes('full'));
          }
        }

        return matchesQuery && matchesCountry && matchesGenre && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'updated') {
          const timeA = parseUpdateTimestamp(a.updated_at || a.updatedAt);
          const timeB = parseUpdateTimestamp(b.updated_at || b.updatedAt);
          if (timeA > 0 && timeB > 0 && timeA !== timeB) return timeB - timeA;
          if (timeA > 0 && timeB === 0) return -1;
          if (timeB > 0 && timeA === 0) return 1;
          const sttA = Number(a.stt || 0);
          const sttB = Number(b.stt || 0);
          return sttB - sttA;
        }
        if (sortBy === 'views') return (b.views || 0) - (a.views || 0);
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        if (sortBy === 'chapters') return (b.totalChapters || 0) - (a.totalChapters || 0);
        return 0;
      });
  }, [comics, searchQuery, selectedCountry, selectedGenre, selectedStatus, sortBy]);

  // Quay về trang 1 khi thay đổi bộ lọc / tìm kiếm / sắp xếp
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCountry, selectedGenre, selectedStatus, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredComics.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedComics = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredComics.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredComics, safeCurrentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (page > 1) url.searchParams.set('page', String(page));
      else url.searchParams.delete('page');
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    }
    if (listSectionRef.current) {
      listSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Đồng bộ trang hiện tại từ URL (?page=N) khi vào trực tiếp trang phân trang
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = Number(new URLSearchParams(window.location.search).get('page') || '1');
    if (p > 1 && p !== currentPage) {
      setCurrentPage(p);
    }
  }, []);

  // Cập nhật SEO, canonical tự tham chiếu, BreadcrumbList và ItemList cho trang hub truyện tranh
  useEffect(() => {
    const isGenreRoute = Boolean(selectedGenre && selectedGenre !== 'Tất Cả' && selectedGenre !== 'all');
    const isNoIndex = Boolean(searchQuery) || (selectedCountry !== 'all' && Boolean(selectedCountry)) || (selectedStatus !== 'all' && Boolean(selectedStatus));
    const label = isGenreRoute ? `Truyện Tranh BL ${selectedGenre}` : 'Truyện Tranh BL';
    resetDefaultSEO(label, {
      isNoIndex,
      page: safeCurrentPage > 1 ? safeCurrentPage : undefined,
      description: HUB_SEO_INTROS.comics,
    });
    injectBreadcrumbSchema(
      isGenreRoute
        ? [
            { name: 'Trang Chủ', url: '/' },
            { name: 'Truyện Tranh BL', url: '/truyen-tranh' },
            { name: selectedGenre, url: `/truyen-tranh/the-loai/${toSlug(selectedGenre)}` },
          ]
        : [
            { name: 'Trang Chủ', url: '/' },
            { name: 'Truyện Tranh BL', url: '/truyen-tranh' },
          ]
    );
    injectItemListSchema(
      label,
      paginatedComics.map((c) => ({
        name: c.ten_truyen || c.title,
        url: `/truyen-tranh/${c.slug}`,
        image: c.anh_bia || c.cover,
      }))
    );
  }, [selectedGenre, selectedCountry, selectedStatus, searchQuery, safeCurrentPage, paginatedComics]);

  const resetFilters = () => {
    handleSearchChange('');
    handleSetCountry('all');
    handleSetGenre('Tất Cả');
    handleSetStatus('all');
    handleSetSort('updated');
    setCurrentPage(1);
  };

  const hasActiveFilter =
    Boolean(searchQuery) ||
    (selectedCountry !== 'all' && Boolean(selectedCountry)) ||
    (selectedGenre !== 'all' && selectedGenre !== 'Tất Cả' && Boolean(selectedGenre)) ||
    (selectedStatus !== 'all' && Boolean(selectedStatus));

  return (
    <div className="w-full max-w-full text-slate-200">
      {/* 1. PHẦN HERO */}
      {heroComics.length > 0 && (
        <StoryHeroBanner
          type="comic"
          items={heroComics}
          onReadItem={onSelectComic}
          onViewDetail={onSelectComic}
          onBookmarkChanged={onBookmarkChanged}
        />
      )}

      <div className="w-full max-w-full py-4 sm:py-6 space-y-8 border-none">
        {/* 2. KHUNG BỘ LỌC */}
        <div className="px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
          <StoryFilterBar
            type="comic"
            selectedGenre={selectedGenre}
            onGenreChange={handleSetGenre}
            selectedCountry={selectedCountry}
            onCountryChange={handleSetCountry}
            selectedStatus={selectedStatus}
            onStatusChange={handleSetStatus}
            sortBy={sortBy}
            onSortChange={handleSetSort}
            totalCount={filteredComics.length}
            onReset={resetFilters}
            dynamicGenres={sheetGenres}
            dynamicCountries={sheetCountries}
          />
        </div>

        {/* 3. TẤT CẢ TRUYỆN TRANH (30 truyện / trang = 5 hàng x 6 truyện) */}
        <section
          ref={listSectionRef}
          className="px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 border-b border-purple-500/20 pb-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-2.5 h-6 bg-gradient-to-b from-cyan-400 via-blue-500 to-purple-500 rounded-full shadow-[0_0_12px_rgba(56,189,248,0.5)]" />
              <h2 className="text-[15px] sm:text-xl font-black text-white tracking-tight">
                Tất Cả Truyện Tranh BL
              </h2>
              <span className="text-xs text-slate-400 font-semibold">
                ({filteredComics.length} bộ truyện)
              </span>
              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-xs text-cyan-200 font-medium">
                  <span>Từ khóa: &ldquo;{searchQuery}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="hover:text-white cursor-pointer"
                    aria-label="Xóa từ khóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-white/10"
              >
                <RotateCcw className="w-3.5 h-3.5 text-pink-400" />
                <span>Xem Tất Cả</span>
              </button>
            )}
          </div>

          {isLoading && comics.length === 0 ? (
            <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
              {Array.from({ length: 18 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#090d1f]/85 border border-purple-500/20 overflow-hidden animate-pulse shadow-lg aspect-[2/3]"
                />
              ))}
            </div>
          ) : paginatedComics.length > 0 ? (
            <>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {paginatedComics.map((comic) => (
                  <ComicCard
                    key={comic.id}
                    comic={comic}
                    onSelect={onSelectComic}
                    onBookmarkChanged={onBookmarkChanged}
                  />
                ))}
              </div>

              <Pagination
                paginate={{
                  current_page: safeCurrentPage,
                  total_page: totalPages,
                  total_items: filteredComics.length,
                  items_per_page: ITEMS_PER_PAGE,
                }}
                onPageChange={handlePageChange}
                itemLabel="truyện"
              />
            </>
          ) : (
            <div className="py-20 text-center space-y-3 bg-[#090d24]/60 rounded-3xl border border-purple-500/20">
              <BookOpen className="w-10 h-10 text-slate-500 mx-auto" />
              <p className="text-base text-slate-300 font-bold">Không tìm thấy truyện tranh phù hợp</p>
              <p className="text-xs text-slate-400">Hãy thử xóa từ khóa tìm kiếm hoặc chọn lại bộ lọc</p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl btn-dammy text-white text-xs font-bold shadow-md cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </div>
          )}
        </section>

        {/* Đoạn giới thiệu biên tập SEO cho trang danh mục Truyện Tranh BL */}
        <section className="px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
          <div className="rounded-2xl bg-[#090d24]/60 border border-purple-500/20 p-4 sm:p-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <h3 className="text-sm sm:text-base font-bold text-white mb-1.5">
              Đọc truyện tranh BL &amp; manhua đam mỹ miễn phí tại BLSub.top
            </h3>
            <p>{HUB_SEO_INTROS.comics}</p>
          </div>
        </section>

        {/* 4. KẾT NỐI CÙNG BLSUB (Giống trang chủ phim) */}
        <CosmicOrbitSection />
      </div>
    </div>
  );
};
