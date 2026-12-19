import React from 'react';
import { Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { MovieItem } from '../types/movie';
import { MovieCard } from './MovieCard';
import { useLanguage } from '../context/LanguageContext';

interface MovieGridProps {
  title: string;
  subtitle?: string;
  movies: MovieItem[];
  isLoading: boolean;
  onSelectMovie: (slug: string) => void;
  onBookmarkChanged?: () => void;
  onRetry?: () => void;
}

export const MovieGrid: React.FC<MovieGridProps> = ({
  title,
  subtitle,
  movies,
  isLoading,
  onSelectMovie,
  onBookmarkChanged,
  onRetry,
}) => {
  const { t } = useLanguage();

  return (
    <section className="w-full">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 mb-6 border-b border-purple-500/20 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-6 bg-gradient-to-b from-cyan-400 via-violet-500 to-fuchsia-500 rounded-full shadow-[0_0_12px_rgba(56,189,248,0.5)]" />
            <h2 className="text-base sm:text-2xl font-black text-white tracking-tight font-heading">
              {title}
            </h2>
          </div>
          {subtitle && <p className="text-xs sm:text-sm text-slate-400 mt-1 ml-5">{subtitle}</p>}
        </div>
      </div>

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="media-card-grid gap-3 sm:gap-4 md:gap-5">
          {Array.from({ length: 18 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl overflow-hidden bg-[#070a1c] border border-purple-500/15 animate-pulse flex flex-col"
            >
              <div className="aspect-[2/3] w-full bg-[#0d122b]" />
              <div className="p-3 space-y-2">
                <div className="h-3.5 bg-[#141b3d] rounded w-4/5" />
                <div className="h-3 bg-[#111736] rounded w-1/2" />
                <div className="h-3 bg-[#111736] rounded w-full pt-1" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Movie Grid */}
      {!isLoading && movies && movies.length > 0 && (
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
      )}

      {/* Empty State */}
      {!isLoading && (!movies || movies.length === 0) && (
        <div className="w-full py-16 px-4 cosmic-glass rounded-2xl border border-purple-500/25 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-slate-400">
            <AlertCircle className="w-8 h-8 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">{t.nav.noResults}</h3>
            <p className="text-sm text-slate-400 mt-1 max-w-md">
              {t.player.noEpisodeFound}
            </p>
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl btn-dammy text-white text-xs sm:text-sm font-bold shadow-lg transition-all cursor-pointer hover:scale-105"
            >
              <RefreshCw className="w-4 h-4" />
              {t.player.reloadPlayer}
            </button>
          )}
        </div>
      )}
    </section>
  );
};

