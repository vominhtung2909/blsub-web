import React, { useEffect, useState } from 'react';
import {
  Search,
  Film,
  BookOpen,
  Book,
  Layers,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { MovieItem } from '../types/movie';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import { searchAllMediaRaw } from '../services/unifiedSearch';
import { MovieCard } from './MovieCard';
import { ComicCard } from './ComicCard';
import { NovelCard } from './NovelCard';
import { SeoBreadcrumb } from './SeoBreadcrumb';
import {
  injectBreadcrumbSchema,
  resetDefaultSEO,
} from '../services/seo';

type SearchTab = 'all' | 'movies' | 'comics' | 'novels';

interface SearchResultsViewProps {
  query: string;
  onSelectMovie: (slug: string) => void;
  onSelectComic: (slug: string) => void;
  onSelectNovel: (slug: string) => void;
  onSearchSubmit?: (keyword: string) => void;
  onBackHome: () => void;
  onBookmarkChanged?: () => void;
}

export const SearchResultsView: React.FC<SearchResultsViewProps> = ({
  query,
  onSelectMovie,
  onSelectComic,
  onSelectNovel,
  onBackHome,
  onBookmarkChanged,
}) => {
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [comics, setComics] = useState<ComicItem[]>([]);
  const [novels, setNovels] = useState<NovelItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    setActiveTab('all');
  }, [query]);

  useEffect(() => {
    const trimmed = query.trim();
    resetDefaultSEO(trimmed ? `Tìm kiếm: "${trimmed}"` : 'Tìm kiếm', {
      isNoIndex: true,
    });
    injectBreadcrumbSchema([
      { name: 'Trang Chủ', url: '/' },
      { name: trimmed ? `Tìm kiếm: ${trimmed}` : 'Tìm kiếm', url: '/tim-kiem' },
    ]);

    if (!trimmed) {
      setMovies([]);
      setComics([]);
      setNovels([]);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    searchAllMediaRaw(trimmed)
      .then((res) => {
        if (!isMounted) return;
        setMovies(res.movies);
        setComics(res.comics);
        setNovels(res.novels);
      })
      .catch((err) => {
        console.error('Unified search page error:', err);
        if (!isMounted) return;
        setMovies([]);
        setComics([]);
        setNovels([]);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [query]);

  const totalCount = movies.length + comics.length + novels.length;
  const trimmedQuery = query.trim();

  return (
    <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-16 pt-[76px] sm:pt-[84px] lg:pt-[96px] text-slate-200">
      <SeoBreadcrumb
        items={[
          { name: 'Trang Chủ', url: '/' },
          { name: trimmedQuery ? `Tìm kiếm: "${trimmedQuery}"` : 'Tìm kiếm' },
        ]}
        className="mb-3"
      />

      {/* Back button */}
      <button
        type="button"
        onClick={onBackHome}
        className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/70 border border-purple-500/30 text-xs sm:text-sm text-cyan-300 font-semibold cursor-pointer transition-all"
      >
        <ArrowLeft className="w-4 h-4" /> Quay lại trang chủ
      </button>

      <h1 className="sr-only">
        {trimmedQuery
          ? `Kết quả tìm kiếm: "${trimmedQuery}"`
          : 'Tìm kiếm Phim, Truyện Tranh & Tiểu Thuyết'}
      </h1>

      {/* Quick Filter Tabs */}
      {trimmedQuery && (
        <div className="flex items-center gap-2 border-b border-purple-500/20 pb-3 mb-7 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
              activeTab === 'all'
                ? 'btn-dammy text-white shadow-lg shadow-violet-900/40 border-white/20'
                : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Tất cả ({totalCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('movies')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
              activeTab === 'movies'
                ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-lg border-white/20'
                : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
            }`}
          >
            <Film className="w-4 h-4 text-violet-300" />
            <span>Phim ({movies.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('comics')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
              activeTab === 'comics'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg border-white/20'
                : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
            }`}
          >
            <BookOpen className="w-4 h-4 text-cyan-300" />
            <span>Truyện Tranh ({comics.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('novels')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
              activeTab === 'novels'
                ? 'bg-gradient-to-r from-rose-600 to-purple-600 text-white shadow-lg border-white/20'
                : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
            }`}
          >
            <Book className="w-4 h-4 text-pink-300" />
            <span>Tiểu Thuyết ({novels.length})</span>
          </button>
        </div>
      )}

      {/* Results Area */}
      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-purple-500/20 border-t-cyan-400 animate-spin" />
          <p className="text-xs sm:text-sm text-slate-400 font-semibold">
            Đang tìm kiếm trên Phim, Truyện Tranh và Tiểu Thuyết...
          </p>
        </div>
      ) : !trimmedQuery ? (
        <div className="w-full py-16 px-4 cosmic-glass rounded-2xl border border-purple-500/25 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-cyan-400">
            <Search className="w-7 h-7" />
          </div>
          <p className="text-sm sm:text-base text-slate-300 font-semibold">
            Nhập từ khóa để tìm phim, truyện tranh hoặc tiểu thuyết.
          </p>
        </div>
      ) : totalCount === 0 ? (
        <div className="w-full py-16 px-4 cosmic-glass rounded-2xl border border-purple-500/25 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-slate-400">
            <AlertCircle className="w-8 h-8 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Không có kết quả</h2>
            <p className="text-sm text-slate-300 mt-1 max-w-md mx-auto">
              Không tìm thấy phim, truyện tranh hoặc tiểu thuyết phù hợp
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Movies Section */}
          {(activeTab === 'all' || activeTab === 'movies') && movies.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-violet-500/25 pb-2">
                <Film className="w-5 h-5 text-violet-400" />
                <h2 className="text-[15px] sm:text-xl font-bold text-white">
                  Phim ({movies.length})
                </h2>
              </div>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {movies.map((movie) => (
                  <MovieCard
                    key={`search-movie-${movie.slug}`}
                    movie={movie}
                    onSelect={onSelectMovie}
                    onBookmarkChanged={onBookmarkChanged}
                    contentTypeLabel="Phim"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Comics Section */}
          {(activeTab === 'all' || activeTab === 'comics') && comics.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-cyan-500/25 pb-2">
                <BookOpen className="w-5 h-5 text-cyan-400" />
                <h2 className="text-[15px] sm:text-xl font-bold text-white">
                  Truyện Tranh ({comics.length})
                </h2>
              </div>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {comics.map((comic) => (
                  <ComicCard
                    key={`search-comic-${comic.slug}`}
                    comic={comic}
                    onSelect={onSelectComic}
                    onBookmarkChanged={onBookmarkChanged}
                    contentTypeLabel="Truyện Tranh"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Novels Section */}
          {(activeTab === 'all' || activeTab === 'novels') && novels.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-pink-500/25 pb-2">
                <Book className="w-5 h-5 text-pink-400" />
                <h2 className="text-[15px] sm:text-xl font-bold text-white">
                  Tiểu Thuyết ({novels.length})
                </h2>
              </div>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {novels.map((novel) => (
                  <NovelCard
                    key={`search-novel-${novel.slug}`}
                    novel={novel}
                    onSelect={onSelectNovel}
                    onBookmarkChanged={onBookmarkChanged}
                    contentTypeLabel="Tiểu Thuyết"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Empty state for a single selected tab that has 0 results */}
          {activeTab !== 'all' &&
            ((activeTab === 'movies' && movies.length === 0) ||
              (activeTab === 'comics' && comics.length === 0) ||
              (activeTab === 'novels' && novels.length === 0)) && (
              <div className="w-full py-14 px-4 cosmic-glass rounded-2xl border border-purple-500/25 text-center space-y-3">
                <p className="text-sm sm:text-base text-slate-300 font-semibold">
                  Không có kết quả trong mục{' '}
                  {activeTab === 'movies'
                    ? 'Phim'
                    : activeTab === 'comics'
                    ? 'Truyện Tranh'
                    : 'Tiểu Thuyết'}
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs sm:text-sm font-bold text-cyan-300 cursor-pointer transition-colors"
                >
                  Xem tất cả ({totalCount}) kết quả
                </button>
              </div>
            )}
        </div>
      )}
    </div>
  );
};
