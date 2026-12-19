/**
 * Search Cache Service (Short In-Memory Session Cache)
 * Avoids storing stale Google Sheets search results in localStorage across page reloads (F5),
 * while still preventing redundant lookups during rapid typing in the current tab session.
 */

export const SEARCH_CACHE_KEY = 'blsub_search_cache_v1';
export const DEFAULT_SEARCH_CACHE_TTL_MS = 15 * 1000; // 15 seconds in-memory only
export const MAX_CACHE_ENTRIES = 50;

export interface SearchCacheEntry<T = any> {
  key: string;
  query: string;
  category: string;
  genre: string;
  data: T;
  cachedAt: number;
  expiresAt: number;
}

export interface SearchCacheStore<T = any> {
  version: number;
  entries: Record<string, SearchCacheEntry<T>>;
}

// In-memory store only — automatically cleared on F5 so Sheet edits appear immediately
const memoryStore: SearchCacheStore = {
  version: 2,
  entries: {},
};

// Purge any legacy long-lived localStorage search cache left from older builds
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(SEARCH_CACHE_KEY);
  }
} catch {
  // ignore storage errors
}

export function generateSearchCacheKey(
  query: string,
  category: string = 'all',
  genre: string = 'all'
): string {
  const q = query.trim().toLowerCase();
  const c = (category || 'all').trim().toLowerCase();
  const g = (genre || 'all').trim().toLowerCase();
  return `q:${q}|c:${c}|g:${g}`;
}

export function getCachedSearchResults<T = any>(cacheKey: string): T | null {
  try {
    const entry = memoryStore.entries[cacheKey];
    if (!entry) return null;

    if (Date.now() >= entry.expiresAt) {
      delete memoryStore.entries[cacheKey];
      return null;
    }

    return entry.data as T;
  } catch {
    return null;
  }
}

export function setCachedSearchResults<T = any>(
  cacheKey: string,
  query: string,
  category: string,
  genre: string,
  data: T,
  ttlMs: number = DEFAULT_SEARCH_CACHE_TTL_MS
): void {
  try {
    const now = Date.now();
    for (const k of Object.keys(memoryStore.entries)) {
      if (now >= memoryStore.entries[k].expiresAt) {
        delete memoryStore.entries[k];
      }
    }

    const remainingKeys = Object.keys(memoryStore.entries);
    if (remainingKeys.length >= MAX_CACHE_ENTRIES) {
      remainingKeys.sort((a, b) => memoryStore.entries[a].cachedAt - memoryStore.entries[b].cachedAt);
      const excessCount = remainingKeys.length - MAX_CACHE_ENTRIES + 1;
      for (let i = 0; i < excessCount; i++) {
        delete memoryStore.entries[remainingKeys[i]];
      }
    }

    memoryStore.entries[cacheKey] = {
      key: cacheKey,
      query,
      category,
      genre,
      data,
      cachedAt: now,
      expiresAt: now + ttlMs,
    };
  } catch {
    // ignore
  }
}

export function clearSearchCache(): void {
  memoryStore.entries = {};
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(SEARCH_CACHE_KEY);
    }
  } catch {
    // ignore
  }
}

export function getSearchCacheStats(): {
  entryCount: number;
  oldestAgeSeconds: number | null;
  keys: string[];
} {
  const keys = Object.keys(memoryStore.entries);
  const now = Date.now();

  let oldestTime: number | null = null;
  for (const k of keys) {
    const time = memoryStore.entries[k].cachedAt;
    if (oldestTime === null || time < oldestTime) {
      oldestTime = time;
    }
  }

  return {
    entryCount: keys.length,
    oldestAgeSeconds: oldestTime ? Math.round((now - oldestTime) / 1000) : null,
    keys,
  };
}
