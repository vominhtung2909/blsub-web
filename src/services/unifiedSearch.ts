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

import {
  getSafeImageSrc,
  DEFAULT_MOVIE_POSTER,
  DEFAULT_COMIC_COVER,
  DEFAULT_NOVEL_COVER,
} from '../utils/imageFallbacks';
import { normalizeSearchText } from '../utils/slug';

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

export interface RawUnifiedSearchResult {
  movies: MovieItem[];
  comics: ComicItem[];
  novels: NovelItem[];
}

function movieMatchesQuery(m: MovieItem, normalizedQ: string): boolean {
  if (!normalizedQ) return true;
  const fields = [
    m.name,
    m.ten_viet,
    m.ten_tieng_anh,
    m.ten_goc,
    m.original_name,
    m.casts,
    m.dien_vien,
    m.tag,
    m.genres,
    m.country,
  ];
  return fields.some((f) => normalizeSearchText(f).includes(normalizedQ));
}

function comicMatchesQuery(c: ComicItem, normalizedQ: string): boolean {
  if (!normalizedQ) return true;
  const fields = [
    c.ten_truyen,
    c.title,
    c.tac_gia,
    c.author,
    ...(c.genres || []),
    c.the_loai,
    c.country,
    c.quoc_gia,
    c.synopsis,
    c.noi_dung,
  ];
  return fields.some((f) => normalizeSearchText(f).includes(normalizedQ));
}

function novelMatchesQuery(n: NovelItem, normalizedQ: string): boolean {
  if (!normalizedQ) return true;
  const fields = [
    n.ten_truyen,
    n.title,
    n.tac_gia,
    n.author,
    ...(n.genres || []),
    n.the_loai,
    n.country,
    n.quoc_gia,
    n.synopsis,
    n.noi_dung,
  ];
  return fields.some((f) => normalizeSearchText(f).includes(normalizedQ));
}

export function matchesGenreFilter(tags: string[], rawText: string, genreSlug: string): boolean {
  if (!genreSlug || genreSlug === 'all') return true;
  const combined = normalizeSearchText(`${tags.join(' ')} ${rawText}`);

  switch (genreSlug) {
    case 'co-trang':
      return combined.includes('co trang') || combined.includes('cung dinh') || combined.includes('kiem hiep') || combined.includes('tien hiep');
    case 'hien-dai':
      return combined.includes('hien dai') || combined.includes('do thi') || combined.includes('cong so') || combined.includes('tinh cam');
    case 'hoc-duong':
      return combined.includes('hoc duong') || combined.includes('thanh xuan') || combined.includes('vuon truong') || combined.includes('hoc sinh');
    case 'ngot-sung':
      return combined.includes('ngot') || combined.includes('sung') || combined.includes('ngot ngao') || combined.includes('am ap');
    case 'nguoc-tam':
      return combined.includes('nguoc') || combined.includes('nguoc tam') || combined.includes('dau long');
    case 'trong-sinh':
      return combined.includes('trong sinh') || combined.includes('xuyen khong') || combined.includes('tai sinh') || combined.includes('phao hoi');
    case 'abo':
      return combined.includes('abo') || combined.includes('alpha') || combined.includes('omega') || combined.includes('beta') || combined.includes('tin tuc to');
    case 'gioi-giai-tri':
      return combined.includes('giai tri') || combined.includes('showbiz') || combined.includes('anh de') || combined.includes('minh tinh') || combined.includes('idol');
    case 'huyen-huyen':
      return combined.includes('huyen huyen') || combined.includes('phep thuat') || combined.includes('ma phap') || combined.includes('ky ao');
    case 'kinh-di':
      return combined.includes('kinh di') || combined.includes('huyen nghi') || combined.includes('trinh tham') || combined.includes('tam linh');
    default: {
      const cleanSlug = normalizeSearchText(genreSlug.replace(/-/g, ' '));
      return combined.includes(cleanSlug) || combined.includes(normalizeSearchText(genreSlug));
    }
  }
}

/**
 * Tìm kiếm toàn bộ kết quả (không giới hạn số lượng) trên cả 3 nguồn dữ liệu:
 * Phim, Truyện Tranh và Tiểu Thuyết (không phân biệt hoa/thường và có dấu/không dấu).
 */
export async function searchAllMediaRaw(query: string): Promise<RawUnifiedSearchResult> {
  const normalizedQ = normalizeSearchText(query);
  if (!normalizedQ) {
    return { movies: [], comics: [], novels: [] };
  }

  const [moviesList, comicsList, novelsList] = await Promise.all([
    getAllBLMovies().catch((e) => {
      console.warn('Error fetching movies for search:', e);
      return [] as MovieItem[];
    }),
    fetchLiveComics()
      .then((list) => (list && list.length > 0 ? list : getAllComics()))
      .catch((e) => {
        console.warn('Error fetching comics for search:', e);
        return getAllComics();
      }),
    fetchLiveNovels()
      .then((list) => (list && list.length > 0 ? list : getAllNovels()))
      .catch((e) => {
        console.warn('Error fetching novels for search:', e);
        return getAllNovels();
      }),
  ]);

  const seenMovieSlugs = new Set<string>();
  const movies = (moviesList || []).filter((m) => {
    if (!m?.slug || seenMovieSlugs.has(m.slug)) return false;
    if (!movieMatchesQuery(m, normalizedQ)) return false;
    seenMovieSlugs.add(m.slug);
    return true;
  });

  const seenComicSlugs = new Set<string>();
  const comics = (comicsList || []).filter((c) => {
    if (!c?.slug || seenComicSlugs.has(c.slug)) return false;
    if (!comicMatchesQuery(c, normalizedQ)) return false;
    seenComicSlugs.add(c.slug);
    return true;
  });

  const seenNovelSlugs = new Set<string>();
  const novels = (novelsList || []).filter((n) => {
    if (!n?.slug || seenNovelSlugs.has(n.slug)) return false;
    if (!novelMatchesQuery(n, normalizedQ)) return false;
    seenNovelSlugs.add(n.slug);
    return true;
  });

  return { movies, comics, novels };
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
  const cleanQ = normalizeSearchText(query);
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
        const tags = m.tag ? m.tag.split(',').map((t) => t.trim()) : [];
        if (
          genreFilter !== 'all' &&
          !matchesGenreFilter(
            tags,
            `${m.name || ''} ${m.original_name || ''} ${m.ten_viet || ''} ${m.ten_tieng_anh || ''} ${m.ten_goc || ''} ${m.tag || ''} ${m.genres || ''}`,
            genreFilter
          )
        ) {
          return false;
        }
        return movieMatchesQuery(m, cleanQ);
      });

      movieResults = matchedMovies.slice(0, 8).map((m: MovieItem) => ({
        id: `movie-${m.slug}`,
        slug: m.slug,
        category: 'movie',
        title: m.name,
        subtitle: m.original_name || m.ten_tieng_anh || m.ten_goc || 'Phim BL Vietsub',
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
        const tags = c.genres || [];
        if (
          genreFilter !== 'all' &&
          !matchesGenreFilter(
            tags,
            `${c.ten_truyen || ''} ${c.title || ''} ${c.tac_gia || ''} ${c.author || ''} ${c.synopsis || ''} ${c.noi_dung || ''}`,
            genreFilter
          )
        ) {
          return false;
        }
        return comicMatchesQuery(c, cleanQ);
      });

      comicResults = matchedComics.slice(0, 8).map((c: ComicItem) => ({
        id: `comic-${c.slug}`,
        slug: c.slug,
        category: 'comic',
        title: c.ten_truyen || c.title,
        subtitle: c.tac_gia || c.author || 'Tác giả Webtoon',
        cover: getSafeImageSrc(c.anh_bia || c.cover, DEFAULT_COMIC_COVER),
        badge: c.latestChapter || `${c.totalChapters} Chap`,
        extraInfo: c.quoc_gia || c.country || 'Truyện Tranh',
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
        const tags = n.genres || [];
        if (
          genreFilter !== 'all' &&
          !matchesGenreFilter(
            tags,
            `${n.ten_truyen || ''} ${n.title || ''} ${n.tac_gia || ''} ${n.author || ''} ${n.synopsis || ''} ${n.noi_dung || ''}`,
            genreFilter
          )
        ) {
          return false;
        }
        return novelMatchesQuery(n, cleanQ);
      });

      novelResults = matchedNovels.slice(0, 8).map((n: NovelItem) => ({
        id: `novel-${n.slug}`,
        slug: n.slug,
        category: 'novel',
        title: n.ten_truyen || n.title,
        subtitle: n.tac_gia || n.author || 'Tác giả Tiểu Thuyết',
        cover: getSafeImageSrc(n.anh_bia || n.cover, DEFAULT_NOVEL_COVER),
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

