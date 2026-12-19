import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BookOpen, X, RotateCcw } from 'lucide-react';
import { NovelItem } from '../types/novel';
import { getAllNovels, fetchLiveNovels } from '../services/novelService';
import { parseUpdateTimestamp } from '../services/sheetService';
import { NovelCard } from './NovelCard';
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

interface NovelHubViewProps {
  onSelectNovel: (slug: string) => void;
  onReadChapter?: (novelSlug: string, chapterNum: number) => void;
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

export const NovelHubView: React.FC<NovelHubViewProps> = ({
  onSelectNovel,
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
  const [novels, setNovels] = useState<NovelItem[]>(() => getAllNovels());
  const [isLoading, setIsLoading] = useState(false);
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [localCountry, setLocalCountry] = useState<string>('all');
  const [localGenre, setLocalGenre] = useState<string>('Tất Cả');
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
    fetchLiveNovels()
      .then((data) => {
        if (!isCancelled && data && data.length > 0) {
          setNovels(data);
        }
      })
      .catch((err) => {
        console.warn('Live novels fetch warning:', err);
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const selectedCountry = propSelectedCountry !== undefined ? propSelectedCountry : localCountry;
  const selectedGenre = propSelectedGenre !== undefined ? propSelectedGenre : localGenre;
  const selectedStatus = propSelectedStatus !== undefined ? propSelectedStatus : localStatus;
  const sortBy = propSortBy !== undefined ? propSortBy : localSortBy;

  const handleSetCountry = (c: string) => {
    if (onCountryChange) onCountryChange(c);
    else setLocalCountry(c);
  };

  const handleSetGenre = (g: string) => {
    if (onGenreChange) onGenreChange(g);
    else setLocalGenre(g);
  };

  const handleSetStatus = (s: string) => {
    if (onStatusChange) onStatusChange(s);
    else setLocalStatus(s);
  };

  const handleSetSort = (sb: 'updated' | 'views' | 'rating' | 'chapters') => {
    if (onSortChange) onSortChange(sb);
    else setLocalSortBy(sb);
  };

  // Top 10 Hero Novels (ưu tiên lấy từ Bảng xếp hạng Top 10 Tuần của Google Sheet API)
  const fallbackHeroNovels = useMemo(() => {
    return [...novels]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 10);
  }, [novels]);

  const [weeklyHeroNovels, setWeeklyHeroNovels] = useState<NovelItem[]>([]);

  useEffect(() => {
    if (novels.length === 0) return;
    let isCancelled = false;
    resolveWeeklyTop10ForHero('novel', novels)
      .then((top10) => {
        if (!isCancelled && top10.length > 0) {
          setWeeklyHeroNovels(top10);
        }
      })
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, [novels]);

  const heroNovels = weeklyHeroNovels.length > 0 ? weeklyHeroNovels : fallbackHeroNovels;

  // Danh sách Thể loại & Quốc gia động từ Google Sheet TieuThuyet
  const sheetGenres = useMemo(() => extractUniqueStoryGenres(novels), [novels]);
  const sheetCountries = useMemo(() => extractUniqueStoryCountries(novels), [novels]);

  // Lọc và sắp xếp toàn bộ tiểu thuyết
  const filteredNovels = useMemo(() => {
    return novels
      .filter((novel) => {
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          !q ||
          novel.title.toLowerCase().includes(q) ||
          (novel.ten_truyen && novel.ten_truyen.toLowerCase().includes(q)) ||
          novel.author.toLowerCase().includes(q) ||
          (novel.tac_gia && novel.tac_gia.toLowerCase().includes(q)) ||
          novel.synopsis.toLowerCase().includes(q) ||
          (novel.noi_dung && novel.noi_dung.toLowerCase().includes(q)) ||
          novel.quoteSnippet.toLowerCase().includes(q);

        const matchesCountry = matchesStoryCountry(
          novel.quoc_gia || novel.country || '',
          selectedCountry
        );

        let matchesGenre = true;
        if (selectedGenre && selectedGenre !== 'Tất Cả' && selectedGenre !== 'all') {
          const target = selectedGenre.toLowerCase().trim();
          const targetSlug = toSlug(selectedGenre);
          const rawTheLoai = (novel.the_loai || novel.genres?.join(', ') || '').toLowerCase();
          const rawTheLoaiSlug = toSlug(novel.the_loai || novel.genres?.join(', ') || '');
          matchesGenre =
            rawTheLoai.includes(target) ||
            (Boolean(targetSlug) && rawTheLoaiSlug.includes(targetSlug)) ||
            novel.genres.some(
              (g) =>
                g.toLowerCase().includes(target) ||
                (Boolean(targetSlug) && toSlug(g) === targetSlug)
            );
        }

        let matchesStatus = true;
        if (selectedStatus !== 'all') {
          const sTarget = selectedStatus.toLowerCase();
          const rawSt = (novel.trang_thai || novel.rawStatus || novel.status || '').toLowerCase();
          if (sTarget.includes('hoàn') || sTarget === 'completed') {
            matchesStatus =
              novel.status === 'completed' || rawSt.includes('hoàn') || rawSt.includes('full');
          } else if (
            sTarget.includes('đang phát') ||
            sTarget.includes('tiến hành') ||
            sTarget.includes('cập nhật') ||
            sTarget === 'ongoing'
          ) {
            matchesStatus =
              novel.status === 'ongoing' || (!rawSt.includes('hoàn') && !rawSt.includes('full'));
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
  }, [novels, searchQuery, selectedCountry, selectedGenre, selectedStatus, sortBy]);

  // Quay về trang 1 khi thay đổi bộ lọc / tìm kiếm / sắp xếp
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCountry, selectedGenre, selectedStatus, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredNovels.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedNovels = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredNovels.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredNovels, safeCurrentPage]);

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

  // Cập nhật SEO, canonical tự tham chiếu, BreadcrumbList và ItemList cho trang hub tiểu thuyết
  useEffect(() => {
    const isGenreRoute = Boolean(selectedGenre && selectedGenre !== 'Tất Cả' && selectedGenre !== 'all');
    const isNoIndex = Boolean(searchQuery) || (selectedCountry !== 'all' && Boolean(selectedCountry)) || (selectedStatus !== 'all' && Boolean(selectedStatus));
    const label = isGenreRoute ? `Tiểu Thuyết Đam Mỹ ${selectedGenre}` : 'Tiểu Thuyết Đam Mỹ';
    resetDefaultSEO(label, {
      isNoIndex,
      page: safeCurrentPage > 1 ? safeCurrentPage : undefined,
      description: HUB_SEO_INTROS.novels,
    });
    injectBreadcrumbSchema(
      isGenreRoute
        ? [
            { name: 'Trang Chủ', url: '/' },
            { name: 'Tiểu Thuyết Đam Mỹ', url: '/tieu-thuyet' },
            { name: selectedGenre, url: `/tieu-thuyet/the-loai/${toSlug(selectedGenre)}` },
          ]
        : [
            { name: 'Trang Chủ', url: '/' },
            { name: 'Tiểu Thuyết Đam Mỹ', url: '/tieu-thuyet' },
          ]
    );
    injectItemListSchema(
      label,
      paginatedNovels.map((n) => ({
        name: n.ten_truyen || n.title,
        url: `/tieu-thuyet/${n.slug}`,
        image: n.anh_bia || n.cover,
      }))
    );
  }, [selectedGenre, selectedCountry, selectedStatus, searchQuery, safeCurrentPage, paginatedNovels]);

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
      {heroNovels.length > 0 && (
        <StoryHeroBanner
          type="novel"
          items={heroNovels}
          onReadItem={onSelectNovel}
          onViewDetail={onSelectNovel}
          onBookmarkChanged={onBookmarkChanged}
        />
      )}

      <div className="w-full max-w-full py-4 sm:py-6 space-y-8">
        {/* 2. KHUNG BỘ LỌC */}
        <div className="px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
          <StoryFilterBar
            type="novel"
            selectedGenre={selectedGenre}
            onGenreChange={handleSetGenre}
            selectedCountry={selectedCountry}
            onCountryChange={handleSetCountry}
            selectedStatus={selectedStatus}
            onStatusChange={handleSetStatus}
            sortBy={sortBy}
            onSortChange={handleSetSort}
            totalCount={filteredNovels.length}
            onReset={resetFilters}
            dynamicGenres={sheetGenres}
            dynamicCountries={sheetCountries}
          />
        </div>

        {/* 3. TẤT CẢ TIỂU THUYẾT (30 truyện / trang = 5 hàng x 6 truyện) */}
        <section
          ref={listSectionRef}
          className="px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 border-b border-pink-500/20 pb-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-2.5 h-6 bg-gradient-to-b from-pink-400 via-purple-500 to-rose-500 rounded-full shadow-[0_0_12px_rgba(244,114,182,0.5)]" />
              <h2 className="text-[15px] sm:text-xl font-black text-white tracking-tight">
                Tất Cả Tiểu Thuyết BL
              </h2>
              <span className="text-xs text-slate-400 font-semibold">
                ({filteredNovels.length} bộ tiểu thuyết)
              </span>
              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-pink-500/15 border border-pink-400/30 text-xs text-pink-200 font-medium">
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

          {isLoading && novels.length === 0 ? (
            <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
              {Array.from({ length: 18 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#090d1f]/85 border border-purple-500/20 overflow-hidden animate-pulse shadow-lg aspect-[2/3]"
                />
              ))}
            </div>
          ) : paginatedNovels.length > 0 ? (
            <>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {paginatedNovels.map((novel) => (
                  <NovelCard
                    key={novel.id}
                    novel={novel}
                    onSelect={onSelectNovel}
                    onBookmarkChanged={onBookmarkChanged}
                  />
                ))}
              </div>

              <Pagination
                paginate={{
                  current_page: safeCurrentPage,
                  total_page: totalPages,
                  total_items: filteredNovels.length,
                  items_per_page: ITEMS_PER_PAGE,
                }}
                onPageChange={handlePageChange}
                itemLabel="truyện"
              />
            </>
          ) : (
            <div className="py-20 text-center space-y-3 bg-[#090d24]/60 rounded-3xl border border-pink-500/20">
              <BookOpen className="w-10 h-10 text-slate-500 mx-auto" />
              <p className="text-base text-slate-300 font-bold">Không tìm thấy tiểu thuyết phù hợp</p>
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

        {/* Đoạn giới thiệu biên tập SEO cho trang danh mục Tiểu Thuyết Đam Mỹ */}
        <section className="px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
          <div className="rounded-2xl bg-[#090d24]/60 border border-pink-500/20 p-4 sm:p-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <h3 className="text-sm sm:text-base font-bold text-white mb-1.5">
              Đọc tiểu thuyết đam mỹ &amp; truyện chữ BL trọn bộ tại BLSub.top
            </h3>
            <p>{HUB_SEO_INTROS.novels}</p>
          </div>
        </section>

        {/* 4. KẾT NỐI CÙNG BLSUB (Giống trang chủ phim) */}
        <CosmicOrbitSection />
      </div>
    </div>
  );
};
