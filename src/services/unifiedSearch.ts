import { getAllBLMovies } from './api';
import { fetchLiveComics, getAllComics } from './comicService';
import { fetchLiveNovels, getAllNovels } from './novelService';
import { MovieItem } from '../types/movie';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import {
  generateSearchCacheKey,
  getCachedSearchResults,
  setCachedSearchResults,
  clearSearchCache,
  getSearchCacheStats,
} from './searchCache';

export { clearSearchCache, getSearchCacheStats };

export type UnifiedCategory = 'all' | 'movies' | 'comics' | 'novels';

import { getSafeImageSrc, DEFAULT_MOVIE_POSTER, DEFAULT_COMIC_COVER, DEFAULT_NOVEL_COVER } from '../utils/imageFallbacks';

export interface UnifiedSearchResultItem {
  id: string;
  slug: string;
  category: 'movie' | 'comic' | 'novel';
  title: string;
  subtitle?: string;
  cover: string;
  badge: string;
  extraInfo?: string;
  tags?: string[];
}

export function matchesGenreFilter(tags: string[], rawText: string, genreSlug: string): boolean {
  if (!genreSlug || genreSlug === 'all') return true;
  const combined = (tags.join(' ') + ' ' + rawText).toLowerCase();
  
  switch (genreSlug) {
    case 'co-trang':
      return combined.includes('cổ trang') || combined.includes('cung đình') || combined.includes('kiếm hiệp') || combined.includes('tiên hiệp');
    case 'hien-dai':
      return combined.includes('hiện đại') || combined.includes('đô thị') || combined.includes('công sở') || combined.includes('tình cảm');
    case 'hoc-duong':
      return combined.includes('học đường') || combined.includes('thanh xuân') || combined.includes('vườn trường') || combined.includes('học sinh');
    case 'ngot-sung':
      return combined.includes('ngọt') || combined.includes('sủng') || combined.includes('ngọt ngào') || combined.includes('ấm áp');
    case 'nguoc-tam':
      return combined.includes('ngược') || combined.includes('ngược tâm') || combined.includes('đau lòng');
    case 'trong-sinh':
      return combined.includes('trọng sinh') || combined.includes('xuyên không') || combined.includes('tái sinh') || combined.includes('pháo hôi');
    case 'abo':
      return combined.includes('abo') || combined.includes('alpha') || combined.includes('omega') || combined.includes('beta') || combined.includes('tin tức tố');
    case 'gioi-giai-tri':
      return combined.includes('giải trí') || combined.includes('showbiz') || combined.includes('ảnh đế') || combined.includes('minh tinh') || combined.includes('idol');
    case 'huyen-huyen':
      return combined.includes('huyền huyễn') || combined.includes('phép thuật') || combined.includes('ma pháp') || combined.includes('kỳ ảo');
    case 'kinh-di':
      return combined.includes('kinh dị') || combined.includes('huyền nghi') || combined.includes('trinh thám') || combined.includes('tâm linh');
    default:
      const cleanSlug = genreSlug.replace(/-/g, ' ').toLowerCase();
      return combined.includes(cleanSlug) || combined.includes(genreSlug.toLowerCase());
  }
}

export async function searchUnifiedContent(
  query: string,
  categoryFilter: UnifiedCategory = 'all',
  genreFilter: string = 'all',
  forceRefresh: boolean = false
): Promise<{
  all: UnifiedSearchResultItem[];
  movies: UnifiedSearchResultItem[];
  comics: UnifiedSearchResultItem[];
  novels: UnifiedSearchResultItem[];
}> {
  const cleanQ = query.trim().toLowerCase();
  const isBrowseMode = !cleanQ && (categoryFilter !== 'all' || genreFilter !== 'all');

  if (!cleanQ && !isBrowseMode) {
    return { all: [], movies: [], comics: [], novels: [] };
  }

  // Check localStorage cache first to avoid repetitive calls to Cloudflare Worker
  const cacheKey = generateSearchCacheKey(cleanQ, categoryFilter, genreFilter);
  if (!forceRefresh) {
    const cached = getCachedSearchResults<{
      all: UnifiedSearchResultItem[];
      movies: UnifiedSearchResultItem[];
      comics: UnifiedSearchResultItem[];
      novels: UnifiedSearchResultItem[];
    }>(cacheKey);

    if (cached) {
      return cached;
    }
  }

  // 1. Search Movies
  let movieResults: UnifiedSearchResultItem[] = [];
  if (categoryFilter === 'all' || categoryFilter === 'movies') {
    try {
      const allMovies = await getAllBLMovies();
      const matchedMovies = allMovies.filter((m: MovieItem) => {
        const name = (m.name || '').toLowerCase();
        const origName = (m.original_name || '').toLowerCase();
        const casts = (m.casts || '').toLowerCase();
        const tag = (m.tag || '').toLowerCase();
        const country = (m.country || '').toLowerCase();
        const tags = m.tag ? m.tag.split(',').map((t) => t.trim()) : [];

        // Check genre filter
        if (genreFilter !== 'all' && !matchesGenreFilter(tags, `${name} ${origName} ${tag}`, genreFilter)) {
          return false;
        }

        if (cleanQ) {
          return (
            name.includes(cleanQ) ||
            origName.includes(cleanQ) ||
            casts.includes(cleanQ) ||
            tag.includes(cleanQ) ||
            country.includes(cleanQ)
          );
        }
        return true;
      });

      movieResults = matchedMovies.slice(0, 8).map((m: MovieItem) => ({
        id: `movie-${m.slug}`,
        slug: m.slug,
        category: 'movie',
        title: m.name,
        subtitle: m.original_name || 'Phim BL Vietsub',
        cover: getSafeImageSrc(m.thumb_url || m.poster_url, DEFAULT_MOVIE_POSTER),
        badge: m.current_episode || m.quality || 'HD',
        extraInfo: m.time || (m.nam_phat_hanh ? `${m.nam_phat_hanh}` : ''),
        tags: m.tag ? m.tag.split(',').map((t) => t.trim()) : [],
      }));
    } catch (e) {
      console.warn('Error searching movies:', e);
    }
  }

  // 2. Search Comics
  let comicResults: UnifiedSearchResultItem[] = [];
  if (categoryFilter === 'all' || categoryFilter === 'comics') {
    try {
      let comicsList: ComicItem[] = [];
      try {
        comicsList = await fetchLiveComics();
      } catch {
        comicsList = getAllComics();
      }
      if (!comicsList || comicsList.length === 0) {
        comicsList = getAllComics();
      }

      const matchedComics = comicsList.filter((c: ComicItem) => {
        const title = (c.title || '').toLowerCase();
        const author = (c.author || '').toLowerCase();
        const synopsis = (c.synopsis || '').toLowerCase();
        const genres = (c.genres || []).map((g) => g.toLowerCase()).join(' ');
        const country = (c.country || '').toLowerCase();
        const tags = c.genres || [];

        // Check genre filter
        if (genreFilter !== 'all' && !matchesGenreFilter(tags, `${title} ${author} ${genres} ${synopsis}`, genreFilter)) {
          return false;
        }

        if (cleanQ) {
          return (
            title.includes(cleanQ) ||
            author.includes(cleanQ) ||
            genres.includes(cleanQ) ||
            country.includes(cleanQ) ||
            synopsis.includes(cleanQ)
          );
        }
        return true;
      });

      comicResults = matchedComics.slice(0, 8).map((c: ComicItem) => ({
        id: `comic-${c.slug}`,
        slug: c.slug,
        category: 'comic',
        title: c.title,
        subtitle: c.author || 'Tác giả Webtoon',
        cover: getSafeImageSrc(c.cover, DEFAULT_COMIC_COVER),
        badge: c.latestChapter || `${c.totalChapters} Chap`,
        extraInfo: c.country || 'Truyện Tranh',
        tags: c.genres || [],
      }));
    } catch (e) {
      console.warn('Error searching comics:', e);
    }
  }

  // 3. Search Novels
  let novelResults: UnifiedSearchResultItem[] = [];
  if (categoryFilter === 'all' || categoryFilter === 'novels') {
    try {
      let novelsList: NovelItem[] = [];
      try {
        novelsList = await fetchLiveNovels();
      } catch {
        novelsList = getAllNovels();
      }
      if (!novelsList || novelsList.length === 0) {
        novelsList = getAllNovels();
      }

      const matchedNovels = novelsList.filter((n: NovelItem) => {
        const title = (n.title || '').toLowerCase();
        const author = (n.author || '').toLowerCase();
        const synopsis = (n.synopsis || '').toLowerCase();
        const genres = (n.genres || []).map((g) => g.toLowerCase()).join(' ');
        const tags = n.genres || [];

        // Check genre filter
        if (genreFilter !== 'all' && !matchesGenreFilter(tags, `${title} ${author} ${genres} ${synopsis}`, genreFilter)) {
          return false;
        }

        if (cleanQ) {
          return (
            title.includes(cleanQ) ||
            author.includes(cleanQ) ||
            genres.includes(cleanQ) ||
            synopsis.includes(cleanQ)
          );
        }
        return true;
      });

      novelResults = matchedNovels.slice(0, 8).map((n: NovelItem) => ({
        id: `novel-${n.slug}`,
        slug: n.slug,
        category: 'novel',
        title: n.title,
        subtitle: n.author || 'Tác giả Tiểu Thuyết',
        cover: getSafeImageSrc(n.cover, DEFAULT_NOVEL_COVER),
        badge: n.latestChapter || '30 Chương',
        extraInfo: n.wordCount || '1.000 chữ/chương',
        tags: n.genres || [],
      }));
    } catch (e) {
      console.warn('Error searching novels:', e);
    }
  }

  // Combine according to filter
  const all: UnifiedSearchResultItem[] = [];
  if (categoryFilter === 'all') {
    // Interleave nicely: comic, novel, movie
    const maxLen = Math.max(comicResults.length, novelResults.length, movieResults.length);
    for (let i = 0; i < maxLen; i++) {
      if (comicResults[i]) all.push(comicResults[i]);
      if (novelResults[i]) all.push(novelResults[i]);
      if (movieResults[i]) all.push(movieResults[i]);
    }
  } else if (categoryFilter === 'comics') {
    all.push(...comicResults);
  } else if (categoryFilter === 'novels') {
    all.push(...novelResults);
  } else if (categoryFilter === 'movies') {
    all.push(...movieResults);
  }

  const result = {
    all,
    movies: movieResults,
    comics: comicResults,
    novels: novelResults,
  };

  // Cache results with expiration TTL to reduce Cloudflare Worker API requests
  setCachedSearchResults(cacheKey, cleanQ, categoryFilter, genreFilter, result);

  return result;
}
