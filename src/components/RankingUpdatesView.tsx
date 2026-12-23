import React, { useEffect, useState } from 'react';
import { Clock, Flame, Film, BookOpen, Book, ArrowLeft } from 'lucide-react';
import { MovieItem } from '../types/movie';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import { getAllBLMovies } from '../services/api';
import { fetchLiveComics } from '../services/comicService';
import { fetchLiveNovels } from '../services/novelService';
import { parseUpdateTimestamp } from '../services/sheetService';
import { compareStoriesByLatestChapter } from '../utils/storyHelpers';
import { sortByActiveWeeklyViews } from '../services/weeklyRankingService';
import { MovieCard } from './MovieCard';
import { ComicCard } from './ComicCard';
import { NovelCard } from './NovelCard';
import { SeoBreadcrumb } from './SeoBreadcrumb';
import { HUB_SEO_INTROS } from '../data/seoContent';
import { injectBreadcrumbSchema, injectItemListSchema, resetDefaultSEO } from '../services/seo';

interface RankingUpdatesViewProps {
  mode: 'latest' | 'ranking';
  onSelectMovie: (slug: string) => void;
  onSelectComic: (slug: string) => void;
  onSelectNovel: (slug: string) => void;
  onBackHome: () => void;
  onBookmarkChanged?: () => void;
}

export const RankingUpdatesView: React.FC<RankingUpdatesViewProps> = ({
  mode,
  onSelectMovie,
  onSelectComic,
  onSelectNovel,
  onBackHome,
  onBookmarkChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'movies' | 'comics' | 'novels'>('all');
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [comics, setComics] = useState<ComicItem[]>([]);
  const [novels, setNovels] = useState<NovelItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isRanking = mode === 'ranking';
  const pageTitle = isRanking ? 'Bảng Xếp Hạng BL' : 'Mới Cập Nhật';
  const pagePath = isRanking ? '/xep-hang' : '/moi-cap-nhat';
  const introText = isRanking ? HUB_SEO_INTROS.rankings : HUB_SEO_INTROS.latestUpdates;

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    resetDefaultSEO(pageTitle, { description: introText });
    injectBreadcrumbSchema([
      { name: 'Trang Chủ', url: '/' },
      { name: pageTitle, url: pagePath },
    ]);

    Promise.all([
      getAllBLMovies().catch(() => []),
      fetchLiveComics().catch(() => []),
      fetchLiveNovels().catch(() => []),
    ])
      .then(([mList, cList, nList]) => {
        if (!mounted) return;
        const sortMoviesFn = (arr: MovieItem[]): MovieItem[] => {
          if (isRanking) {
            return sortByActiveWeeklyViews(arr).items;
          }
          return [...arr].sort((a, b) => {
            const tA = parseUpdateTimestamp(a.updated_at);
            const tB = parseUpdateTimestamp(b.updated_at);
            if (tA > 0 && tB > 0 && tA !== tB) return tB - tA;
            if (tA > 0 && tB === 0) return -1;
            if (tB > 0 && tA === 0) return 1;
            const sttA = Number(a.stt || 0);
            const sttB = Number(b.stt || 0);
            if (Number.isFinite(sttA) && Number.isFinite(sttB) && sttA !== sttB) {
              return sttB - sttA;
            }
            return 0;
          });
        };

        const sortStoriesFn = <T extends ComicItem | NovelItem>(arr: T[]): T[] => {
          if (isRanking) {
            return sortByActiveWeeklyViews(arr).items;
          }
          return [...arr].sort(compareStoriesByLatestChapter);
        };

        const sortedMovies = sortMoviesFn(mList).slice(0, 18);
        const sortedComics = sortStoriesFn(cList).slice(0, 18);
        const sortedNovels = sortStoriesFn(nList).slice(0, 18);

        setMovies(sortedMovies);
        setComics(sortedComics);
        setNovels(sortedNovels);

        injectItemListSchema(pageTitle, [
          ...sortedComics.slice(0, 8).map((c) => ({
            name: c.ten_truyen || c.title,
            url: `/truyen-tranh/${c.slug}`,
            image: c.anh_bia || c.cover,
          })),
          ...sortedNovels.slice(0, 8).map((n) => ({
            name: n.ten_truyen || n.title,
            url: `/tieu-thuyet/${n.slug}`,
            image: n.anh_bia || n.cover,
          })),
          ...sortedMovies.slice(0, 8).map((m) => ({
            name: m.ten_viet || m.name,
            url: `/phim/${m.slug}/tap-1`,
            image: m.poster_url || m.thumb_url,
          })),
        ]);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isRanking, pageTitle, pagePath, introText]);

  return (
    <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-16 pt-[104px] sm:pt-28 lg:pt-32 text-slate-200 space-y-6">
      <SeoBreadcrumb
        items={[
          { name: 'Trang Chủ', url: '/' },
          { name: pageTitle },
        ]}
      />

      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/70 border border-purple-500/30 text-xs sm:text-sm text-cyan-300 font-semibold cursor-pointer transition-all"
      >
        <ArrowLeft className="w-4 h-4" /> Quay về Trang Chủ
      </button>

      <div className="rounded-3xl bg-gradient-to-br from-[#0c0d29] via-[#080a20] to-[#040613] border border-purple-500/30 p-6 sm:p-8 shadow-2xl space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/90 border border-purple-500/50 text-purple-200 text-xs font-bold uppercase tracking-wide">
          {isRanking ? (
            <Flame className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
          )}
          <span>{isRanking ? 'TOP LƯỢT XEM' : 'CẬP NHẬT MỚI NHẤT'}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white font-heading">
          {isRanking
            ? 'Bảng Xếp Hạng Phim, Truyện Tranh & Tiểu Thuyết BL'
            : 'Phim, Truyện Tranh & Tiểu Thuyết BL Mới Cập Nhật'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-3xl">
          {introText}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-purple-500/20 pb-3 overflow-x-auto scrollbar-none">
        {[
          { key: 'all', label: 'Tất Cả' },
          { key: 'comics', label: `Truyện Tranh (${comics.length})`, icon: <BookOpen className="w-4 h-4 text-cyan-400" /> },
          { key: 'novels', label: `Tiểu Thuyết (${novels.length})`, icon: <Book className="w-4 h-4 text-pink-400" /> },
          { key: 'movies', label: `Phim BL (${movies.length})`, icon: <Film className="w-4 h-4 text-purple-400" /> },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 border ${
              activeTab === tab.key
                ? 'btn-dammy text-white border-white/20'
                : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-purple-500/20 border-t-cyan-400 animate-spin" />
          <p className="text-xs text-slate-400">Đang tải dữ liệu...</p>
        </div>
      ) : (
        <div className="space-y-10">
          {(activeTab === 'all' || activeTab === 'comics') && comics.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-cyan-400" />
                <span>Truyện Tranh BL</span>
              </h2>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {comics.map((c) => (
                  <ComicCard key={c.id} comic={c} onSelect={onSelectComic} onBookmarkChanged={onBookmarkChanged} />
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'novels') && novels.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <Book className="w-5 h-5 text-pink-400" />
                <span>Tiểu Thuyết Đam Mỹ</span>
              </h2>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {novels.map((n) => (
                  <NovelCard key={n.id} novel={n} onSelect={onSelectNovel} onBookmarkChanged={onBookmarkChanged} />
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'movies') && movies.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <Film className="w-5 h-5 text-purple-400" />
                <span>Phim BL Vietsub</span>
              </h2>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {movies.map((m) => (
                  <MovieCard key={m.slug} movie={m} onSelect={onSelectMovie} onBookmarkChanged={onBookmarkChanged} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
