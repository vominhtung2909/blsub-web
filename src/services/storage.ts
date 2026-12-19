import { BookmarkItem, MovieDetail, MovieItem, WatchHistoryItem } from '../types/movie';
import { getPosterEpisodeBadge } from '../utils/movieBadgeHelpers';

const BOOKMARKS_KEY = 'cineflix_bookmarks_v1';
const HISTORY_KEY = 'cineflix_history_v1';

export function getBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Error reading bookmarks', e);
    return [];
  }
}

export function isBookmarked(slug: string): boolean {
  const list = getBookmarks();
  return list.some((item) => item.slug === slug);
}

export function toggleBookmark(movie: MovieItem | MovieDetail): boolean {
  try {
    const list = getBookmarks();
    const index = list.findIndex((item) => item.slug === movie.slug);
    let newState = false;
    if (index >= 0) {
      list.splice(index, 1);
      newState = false;
    } else {
      const poster = (movie.thumb_url && movie.thumb_url.trim()) || (movie.poster_url && movie.poster_url.trim()) || 'https://placehold.co/300x450/090d1f/38bdf8?text=Phim+BL';
      const canonicalEpisode = getPosterEpisodeBadge(movie) || movie.current_episode;
      list.unshift({
        slug: movie.slug,
        name: movie.name,
        poster_url: poster,
        thumb_url: poster,
        original_name: movie.original_name,
        quality: movie.quality,
        current_episode: canonicalEpisode,
        addedAt: Date.now(),
      });
      newState = true;
    }
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list));
    return newState;
  } catch (e) {
    console.error('Error toggling bookmark', e);
    return false;
  }
}

export function getWatchHistory(): WatchHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Error reading watch history', e);
    return [];
  }
}

export function saveWatchProgress(
  movie: MovieDetail | MovieItem,
  serverIndex: number,
  serverName: string,
  episodeIndex: number,
  episodeName: string,
  episodeSlug: string
): void {
  try {
    const list = getWatchHistory();
    const filtered = list.filter((item) => item.slug !== movie.slug);
    const poster = movie.thumb_url || movie.poster_url;
    const item: WatchHistoryItem = {
      slug: movie.slug,
      name: movie.name,
      poster_url: poster,
      thumb_url: poster,
      serverIndex,
      serverName,
      episodeIndex,
      episodeName,
      episodeSlug,
      timestamp: Date.now(),
      quality: movie.quality,
      current_episode: movie.current_episode,
    };
    filtered.unshift(item);
    // Keep maximum 30 items
    const limited = filtered.slice(0, 30);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(limited));
  } catch (e) {
    console.error('Error saving watch history', e);
  }
}

export function removeWatchHistoryItem(slug: string): void {
  try {
    const list = getWatchHistory().filter((item) => item.slug !== slug);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Error removing watch history item', e);
  }
}

export function clearWatchHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (e) {
    console.error('Error clearing history', e);
  }
}

export function clearAllBookmarks(): void {
  try {
    localStorage.removeItem(BOOKMARKS_KEY);
  } catch (e) {
    console.error('Error clearing bookmarks', e);
  }
}

// ==========================================
// COMIC & NOVEL STORAGE EXTENSIONS
// ==========================================
const COMIC_BOOKMARKS_KEY = 'blsub_comic_bookmarks_v1';
const NOVEL_BOOKMARKS_KEY = 'blsub_novel_bookmarks_v1';
const COMIC_HISTORY_KEY = 'blsub_comic_history_v1';
const NOVEL_HISTORY_KEY = 'blsub_novel_history_v1';
const READER_SETTINGS_KEY = 'blsub_reader_settings_v1';

export interface ComicBookmarkItem {
  id: string;
  slug: string;
  title: string;
  cover: string;
  latestChapter: string;
  lastReadChapter?: number;
  addedAt: number;
}

export interface NovelBookmarkItem {
  id: string;
  slug: string;
  title: string;
  cover: string;
  author: string;
  latestChapter: string;
  lastReadChapter?: number;
  addedAt: number;
}

export function getComicBookmarks(): ComicBookmarkItem[] {
  try {
    const raw = localStorage.getItem(COMIC_BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function isComicBookmarked(slug: string): boolean {
  return getComicBookmarks().some((c) => c.slug === slug);
}

export function toggleComicBookmark(comic: { id: string; slug: string; title: string; cover: string; latestChapter: string }): boolean {
  try {
    const list = getComicBookmarks();
    const idx = list.findIndex((c) => c.slug === comic.slug);
    let state = false;
    if (idx >= 0) {
      list.splice(idx, 1);
      state = false;
    } else {
      list.unshift({
        id: comic.id,
        slug: comic.slug,
        title: comic.title,
        cover: comic.cover,
        latestChapter: comic.latestChapter,
        addedAt: Date.now(),
      });
      state = true;
    }
    localStorage.setItem(COMIC_BOOKMARKS_KEY, JSON.stringify(list));
    return state;
  } catch {
    return false;
  }
}

export function removeComicBookmark(slug: string): void {
  try {
    const list = getComicBookmarks().filter((c) => c.slug !== slug);
    localStorage.setItem(COMIC_BOOKMARKS_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Error removing comic bookmark', e);
  }
}

export function clearAllComicBookmarks(): void {
  try {
    localStorage.removeItem(COMIC_BOOKMARKS_KEY);
  } catch (e) {
    console.error('Error clearing comic bookmarks', e);
  }
}

export function getNovelBookmarks(): NovelBookmarkItem[] {
  try {
    const raw = localStorage.getItem(NOVEL_BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function isNovelBookmarked(slug: string): boolean {
  return getNovelBookmarks().some((n) => n.slug === slug);
}

export function toggleNovelBookmark(novel: { id: string; slug: string; title: string; cover: string; author: string; latestChapter: string }): boolean {
  try {
    const list = getNovelBookmarks();
    const idx = list.findIndex((n) => n.slug === novel.slug);
    let state = false;
    if (idx >= 0) {
      list.splice(idx, 1);
      state = false;
    } else {
      list.unshift({
        id: novel.id,
        slug: novel.slug,
        title: novel.title,
        cover: novel.cover,
        author: novel.author,
        latestChapter: novel.latestChapter,
        addedAt: Date.now(),
      });
      state = true;
    }
    localStorage.setItem(NOVEL_BOOKMARKS_KEY, JSON.stringify(list));
    return state;
  } catch {
    return false;
  }
}

export function removeNovelBookmark(slug: string): void {
  try {
    const list = getNovelBookmarks().filter((n) => n.slug !== slug);
    localStorage.setItem(NOVEL_BOOKMARKS_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Error removing novel bookmark', e);
  }
}

export function clearAllNovelBookmarks(): void {
  try {
    localStorage.removeItem(NOVEL_BOOKMARKS_KEY);
  } catch (e) {
    console.error('Error clearing novel bookmarks', e);
  }
}

export function saveComicProgress(slug: string, chapter: number): void {
  try {
    const raw = localStorage.getItem(COMIC_HISTORY_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[slug] = { chapter, timestamp: Date.now() };
    localStorage.setItem(COMIC_HISTORY_KEY, JSON.stringify(map));
  } catch (e) {
    console.error('Error saving comic progress', e);
  }
}

export function getComicProgress(slug: string): number | undefined {
  try {
    const raw = localStorage.getItem(COMIC_HISTORY_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[slug]?.chapter;
  } catch {
    return undefined;
  }
}

export function saveNovelProgress(slug: string, chapter: number): void {
  try {
    const raw = localStorage.getItem(NOVEL_HISTORY_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[slug] = { chapter, timestamp: Date.now() };
    localStorage.setItem(NOVEL_HISTORY_KEY, JSON.stringify(map));
  } catch (e) {
    console.error('Error saving novel progress', e);
  }
}

export function getNovelProgress(slug: string): number | undefined {
  try {
    const raw = localStorage.getItem(NOVEL_HISTORY_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[slug]?.chapter;
  } catch {
    return undefined;
  }
}

export function getReaderSettings(): { fontSize: number; fontFamily: 'sans' | 'serif' | 'mono'; theme: 'cosmic' | 'dark' | 'sepia' | 'light'; lineHeight: number; maxWidth: 'narrow' | 'medium' | 'wide' } {
  try {
    const raw = localStorage.getItem(READER_SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    fontSize: 18,
    fontFamily: 'serif',
    theme: 'cosmic',
    lineHeight: 1.8,
    maxWidth: 'medium',
  };
}

export function saveReaderSettings(settings: any): void {
  try {
    localStorage.setItem(READER_SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}

// ==========================================
// UNIFIED READING HISTORY & PROGRESS (services/readingHistory.ts)
// ==========================================
export {
  type ReadingHistoryItem,
  type ReadingHistoryItem as RecentReadingItem,
  getReadingHistory,
  getStoryReadingHistory,
  saveReadingProgress,
  saveRecentReading,
  getRecentReadings,
  removeReadingHistory,
  removeRecentReading,
  clearReadingHistory,
  clearRecentReadings,
  getReadChapters,
  isChapterRead,
  markChapterAsRead,
} from './readingHistory';

import { getReadingHistory } from './readingHistory';

export function getComicHistory() {
  return getReadingHistory().filter((item) => item.type === 'comic');
}

export function getNovelHistory() {
  return getReadingHistory().filter((item) => item.type === 'novel');
}

// ==========================================
// SEARCH RESULTS CACHE WITH EXPIRATION (TTL)
// ==========================================
export {
  SEARCH_CACHE_KEY,
  DEFAULT_SEARCH_CACHE_TTL_MS,
  generateSearchCacheKey,
  getCachedSearchResults,
  setCachedSearchResults,
  clearSearchCache,
  getSearchCacheStats,
} from './searchCache';


