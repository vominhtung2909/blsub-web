import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Film,
  BookOpen,
  Book,
  Layers,
  ArrowLeft,
  Globe,
} from 'lucide-react';
import { UNIVERSAL_GENRES } from '../types/universe';
import { MovieItem } from '../types/movie';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import { getMoviesByCountry, getMoviesByGenre } from '../services/api';
import { getComicsByGenre, fetchLiveComics } from '../services/comicService';
import { getNovelsByGenre, fetchLiveNovels } from '../services/novelService';
import { MovieCard } from './MovieCard';
import { ComicCard } from './ComicCard';
import { NovelCard } from './NovelCard';
import { SeoBreadcrumb } from './SeoBreadcrumb';
import { getCountryEditorialIntro, getGenreEditorialIntro } from '../data/seoContent';
import {
  buildPageTitle,
  injectBreadcrumbSchema,
  injectItemListSchema,
  resetDefaultSEO,
  SITE_NAME,
} from '../services/seo';
import { toSlug } from '../utils/slug';
import { matchesStoryCountry } from '../utils/storyHelpers';

interface UniversalGenreViewProps {
  mode?: 'genre' | 'country';
  genreSlug?: string;
  activeGenreSlug?: string;
  onSelectMovie: (slug: string) => void;
  onSelectComic: (slug: string) => void;
  onSelectNovel: (slug: string) => void;
  onBack?: () => void;
  onBookmarkChanged?: () => void;
}

export const UniversalGenreView: React.FC<UniversalGenreViewProps> = ({
  mode = 'genre',
  genreSlug: propGenreSlug,
  activeGenreSlug,
  onSelectMovie,
  onSelectComic,
  onSelectNovel,
  onBack,
  onBookmarkChanged,
}) => {
  const taxonomySlug = propGenreSlug || activeGenreSlug || 'co-trang';
  const isCountryMode = mode === 'country';
  const [activeTab, setActiveTab] = useState<'all' | 'movies' | 'comics' | 'novels'>('all');
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [comics, setComics] = useState<ComicItem[]>([]);
  const [novels, setNovels] = useState<NovelItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const editorial = isCountryMode
    ? getCountryEditorialIntro(taxonomySlug)
    : getGenreEditorialIntro(taxonomySlug);

  const matchedUniversal = !isCountryMode
    ? UNIVERSAL_GENRES.find((g) => g.slug === taxonomySlug)
    : undefined;
  const displayName = matchedUniversal?.name || editorial.title;
  const canonicalPath = isCountryMode
    ? `/quoc-gia/${taxonomySlug}`
    : `/the-loai/${taxonomySlug}`;

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const seoLabel = isCountryMode
      ? `Phim & Truyện BL ${displayName}`
      : `Truyện & Phim Đam Mỹ ${displayName}`;
    resetDefaultSEO(buildPageTitle(seoLabel, ` | ${SITE_NAME}`).replace(` | ${SITE_NAME}`, ''), {
      description: editorial.intro,
    });
    injectBreadcrumbSchema([
      { name: 'Trang Chủ', url: '/' },
      { name: isCountryMode ? `Quốc gia: ${displayName}` : `Thể loại: ${displayName}`, url: canonicalPath },
    ]);

    const loadData = async () => {
      try {
        if (isMounted && !isCountryMode) {
          setComics(getComicsByGenre(taxonomySlug));
          setNovels(getNovelsByGenre(taxonomySlug));
        }

        const [movieRes, liveComics, liveNovels] = await Promise.all([
          (isCountryMode
            ? getMoviesByCountry(taxonomySlug, 1)
            : getMoviesByGenre(taxonomySlug, 1)
          ).catch(() => ({ items: [] })),
          fetchLiveComics().catch(() => (isCountryMode ? [] : getComicsByGenre(taxonomySlug))),
          fetchLiveNovels().catch(() => (isCountryMode ? [] : getNovelsByGenre(taxonomySlug))),
        ]);

        if (!isMounted) return;

        const targetName = displayName.toLowerCase();
        const targetSlug = toSlug(taxonomySlug);

        const filteredMovies = movieRes?.items || [];
        const filteredComics = isCountryMode
          ? liveComics.filter(
              (c) =>
                matchesStoryCountry(c.quoc_gia || c.country || '', displayName) ||
                toSlug(c.quoc_gia || c.country || '').includes(targetSlug)
            )
          : liveComics.filter((c) =>
              c.genres.some(
                (g) =>
                  toSlug(g) === targetSlug ||
                  g.toLowerCase().includes(targetName) ||
                  targetName.includes(g.toLowerCase())
              )
            );
        const filteredNovels = isCountryMode
          ? liveNovels.filter(
              (n) =>
                matchesStoryCountry(n.quoc_gia || n.country || '', displayName) ||
                toSlug(n.quoc_gia || n.country || '').includes(targetSlug)
            )
          : liveNovels.filter((n) =>
              n.genres.some(
                (g) =>
                  toSlug(g) === targetSlug ||
                  g.toLowerCase().includes(targetName) ||
                  targetName.includes(g.toLowerCase())
              )
            );

        setMovies(filteredMovies);
        setComics(filteredComics);
        setNovels(filteredNovels);

        injectItemListSchema(seoLabel, [
          ...filteredComics.slice(0, 8).map((c) => ({
            name: c.ten_truyen || c.title,
            url: `/truyen-tranh/${c.slug}`,
            image: c.anh_bia || c.cover,
          })),
          ...filteredNovels.slice(0, 8).map((n) => ({
            name: n.ten_truyen || n.title,
            url: `/tieu-thuyet/${n.slug}`,
            image: n.anh_bia || n.cover,
          })),
          ...filteredMovies.slice(0, 8).map((m) => ({
            name: m.ten_viet || m.name,
            url: `/phim/${m.slug}/tap-1`,
            image: m.poster_url || m.thumb_url,
          })),
        ]);
      } catch (e) {
        console.error('Error loading universal taxonomy data', e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [taxonomySlug, isCountryMode, displayName, editorial.intro, canonicalPath]);

  return (
    <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-16 pt-[104px] sm:pt-28 lg:pt-32 text-slate-200">
      <SeoBreadcrumb
        items={[
          { name: 'Trang Chủ', url: '/' },
          { name: isCountryMode ? `Quốc gia: ${displayName}` : `Thể loại: ${displayName}` },
        ]}
        className="mb-3"
      />

      {/* Back button */}
      <button
        onClick={() => (onBack ? onBack() : window.history.back())}
        className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/70 border border-purple-500/30 text-xs sm:text-sm text-cyan-300 font-semibold cursor-pointer transition-all"
      >
        <ArrowLeft className="w-4 h-4" /> Quay lại
      </button>

      {/* Hero Header with >= 100-word Editorial Intro */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#0c0d29] via-[#080a20] to-[#040613] border border-purple-500/30 p-6 sm:p-10 shadow-2xl mb-8">
        <div className="relative z-10 max-w-4xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/90 border border-purple-500/50 text-purple-300 text-xs font-black tracking-wide uppercase">
            {isCountryMode ? (
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span>
              {isCountryMode
                ? 'DANH MỤC THEO QUỐC GIA'
                : 'CHỦ ĐỀ ĐA PHƯƠNG TIỆN (BL UNIVERSE)'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white font-heading tracking-normal">
            {isCountryMode ? `Quốc Gia: ${displayName}` : `Thể Loại: ${displayName}`}
          </h1>

          <p className="text-slate-300/90 text-xs sm:text-sm leading-relaxed max-w-3xl">
            {editorial.intro}
          </p>

          <div className="flex flex-wrap gap-2.5 pt-2 text-xs">
            <div className="px-3 py-1 rounded-xl bg-purple-950/40 border border-purple-500/20 text-slate-300">
              Phim BL: <strong className="text-pink-300">{movies.length}</strong>
            </div>
            <div className="px-3 py-1 rounded-xl bg-cyan-950/40 border border-cyan-500/20 text-slate-300">
              Truyện Tranh: <strong className="text-cyan-300">{comics.length}</strong>
            </div>
            <div className="px-3 py-1 rounded-xl bg-indigo-950/40 border border-indigo-500/20 text-slate-300">
              Tiểu Thuyết: <strong className="text-indigo-300">{novels.length}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-purple-500/20 pb-3 mb-8 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
            activeTab === 'all'
              ? 'btn-dammy text-white shadow-lg shadow-violet-900/40 border-white/20'
              : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Tất Cả ({movies.length + comics.length + novels.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('movies')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
            activeTab === 'movies'
              ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-lg border-white/20'
              : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
          }`}
        >
          <Film className="w-4 h-4 text-pink-400" />
          <span>Phim BL ({movies.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('comics')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
            activeTab === 'comics'
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg border-white/20'
              : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
          }`}
        >
          <BookOpen className="w-4 h-4 text-cyan-400" />
          <span>Truyện Tranh ({comics.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('novels')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
            activeTab === 'novels'
              ? 'bg-gradient-to-r from-rose-600 to-purple-600 text-white shadow-lg border-white/20'
              : 'bg-[#090d24] text-slate-300 hover:text-white border-purple-500/20'
          }`}
        >
          <Book className="w-4 h-4 text-rose-400" />
          <span>Tiểu Thuyết ({novels.length})</span>
        </button>
      </div>

      {/* Content Rendering */}
      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-purple-500/20 border-t-cyan-400 animate-spin" />
          <p className="text-xs text-slate-400 font-semibold">Đang tổng hợp nội dung đa phương tiện...</p>
        </div>
      ) : (
        <div className="space-y-12">
          {(activeTab === 'all' || activeTab === 'comics') && comics.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-cyan-500/20 pb-2">
                <BookOpen className="w-5 h-5 text-cyan-400" />
                <h2 className="text-[15px] sm:text-xl font-bold text-white">
                  Truyện Tranh BL ({comics.length})
                </h2>
              </div>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {comics.map((comic) => (
                  <ComicCard
                    key={comic.id}
                    comic={comic}
                    onSelect={onSelectComic}
                    onBookmarkChanged={onBookmarkChanged}
                  />
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'novels') && novels.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-pink-500/20 pb-2">
                <Book className="w-5 h-5 text-pink-400" />
                <h2 className="text-[15px] sm:text-xl font-bold text-white">
                  Tiểu Thuyết BL ({novels.length})
                </h2>
              </div>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {novels.map((novel) => (
                  <NovelCard
                    key={novel.id}
                    novel={novel}
                    onSelect={onSelectNovel}
                    onBookmarkChanged={onBookmarkChanged}
                  />
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'movies') && movies.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-purple-500/20 pb-2">
                <Film className="w-5 h-5 text-purple-400" />
                <h2 className="text-[15px] sm:text-xl font-bold text-white">
                  Phim BL ({movies.length})
                </h2>
              </div>
              <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
                {movies.map((movie) => (
                  <MovieCard
                    key={movie.slug}
                    movie={movie}
                    onSelect={onSelectMovie}
                    onBookmarkChanged={onBookmarkChanged}
                  />
                ))}
              </div>
            </section>
          )}

          {movies.length === 0 && comics.length === 0 && novels.length === 0 && (
            <div className="py-20 text-center space-y-3 bg-[#090d24]/60 rounded-3xl border border-purple-500/20">
              <p className="text-base text-slate-300 font-bold">
                Chưa có nội dung cho {isCountryMode ? 'quốc gia' : 'thể loại'} này
              </p>
              <p className="text-xs text-slate-400">Đang cập nhật thêm các tác phẩm mới nhất</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
