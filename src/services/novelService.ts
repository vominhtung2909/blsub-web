import { NovelItem, NovelChapter } from '../types/novel';
import {
  BASE_API_URL,
  fetchApiStories,
  mapApiStoryToNovel,
} from './blApiService';
import { fetchNovelsFromGoogleSheet } from './sheetStoriesService';
import { parseUpdateTimestamp, slugifyVietnamese } from './sheetService';
import { sortStoriesByLatestChapter } from '../utils/storyHelpers';

export { BASE_API_URL };

// Split remote data source on GitHub (vominhtung2909/truyen-data, branch main)
export const TRUYEN_DATA_BASE_URL =
  'https://raw.githubusercontent.com/vominhtung2909/truyen-data/main';

export const NOVELS_INDEX_JSON_URL = `${TRUYEN_DATA_BASE_URL}/novels_index.json`;

export interface NovelIndexEntry {
  file?: string;
  chapters?: number;
  updatedAt?: string;
  ten_truyen?: string;
  url?: string;
  last_chapter_at?: string;
}

export type RemoteNovelsIndexData = Record<string, NovelIndexEntry>;

export interface RemoteNovelChapterRaw {
  title?: string;
  content?: string;
  updated_at?: string;
}

export interface RemoteNovelRecord {
  ten_truyen?: string;
  url?: string;
  chapters?: RemoteNovelChapterRaw[];
  last_chapter_at?: string;
}

export interface NovelMatchTarget {
  id?: string;
  stt?: string | number;
  ten_truyen?: string;
  title?: string;
  slug?: string;
  linkNguonCao?: string;
  link_nguon_cao?: string;
}

export interface RemoteNovelChaptersResult {
  found: boolean;
  sttKey?: string;
  tenTruyen?: string;
  url?: string;
  lastChapterAt?: string;
  chapters: NovelChapter[];
}

export interface FetchRemoteNovelOptions {
  forceRefresh?: boolean;
}

// Empty array for backward compatibility
export const NOVELS_DATABASE: NovelItem[] = [];

// In-memory cache of live novel catalog metadata (from Google Sheet + novels_index.json)
let cachedLiveNovels: NovelItem[] = [];
let isFetchingLiveNovels = false;
let liveNovelsPromise: Promise<NovelItem[]> | null = null;

// In-memory cache for novels_index.json (lightweight index only)
let cachedNovelsIndex: RemoteNovelsIndexData | null = null;
let lastNovelsIndexFetchTime = 0;
let inFlightNovelsIndexPromise: Promise<RemoteNovelsIndexData> | null = null;
const INDEX_CACHE_TTL_MS = 60 * 1000; // 60s in-memory TTL; F5 always reloads fresh

// In-memory cache (Map) for individual novel JSON files (novels/{id}.json)
// so switching between chapters in the same novel never re-fetches from network.
const novelDetailCache = new Map<string, RemoteNovelRecord>();
const novelDetailInFlight = new Map<string, Promise<RemoteNovelRecord | null>>();

function normalizeMatchText(value?: string): string {
  return String(value || '')
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeUrl(value?: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\/+$/, '');
}

function formatChapterDate(rawDate?: string): string {
  const input = String(rawDate || '').trim();
  if (!input) return '';
  const ts = parseUpdateTimestamp(input);
  if (ts > 0) {
    try {
      const d = new Date(ts);
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return input;
    }
  }
  return input;
}

/**
 * Safely extract plain readable text from an HTML string (for word counts and plain-text export).
 */
export function stripHtmlToPlainText(rawHtml: string): string {
  const input = String(rawHtml || '').trim();
  if (!input) return '';

  if (typeof DOMParser !== 'undefined') {
    try {
      const normalized = input
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n\n');
      const doc = new DOMParser().parseFromString(normalized, 'text/html');
      doc
        .querySelectorAll('script, style, iframe, object, embed, noscript, svg')
        .forEach((el) => el.remove());
      return (doc.body?.textContent || '')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    } catch {
      // Fallback below
    }
  }

  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function countWordsFromHtml(rawHtml: string): number {
  const plain = stripHtmlToPlainText(rawHtml);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

/**
 * Build a safe raw GitHub URL for a novel JSON file from index[id]?.file or fallback novels/{id}.json.
 */
function buildNovelFileUrl(novelId: string, indexEntry?: NovelIndexEntry | null): string {
  const fallbackPath = `novels/${encodeURIComponent(novelId)}.json`;
  const rawFile = String(indexEntry?.file || '').trim();

  if (!rawFile) {
    return `${TRUYEN_DATA_BASE_URL}/${fallbackPath}`;
  }

  // Only allow safe relative paths inside the truyen-data repo
  if (/^https?:\/\//i.test(rawFile)) {
    return `${TRUYEN_DATA_BASE_URL}/${fallbackPath}`;
  }

  const cleaned = rawFile.replace(/^\/+/, '');
  if (!cleaned || cleaned.includes('..') || !cleaned.endsWith('.json')) {
    return `${TRUYEN_DATA_BASE_URL}/${fallbackPath}`;
  }

  const encodedPath = cleaned
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  return `${TRUYEN_DATA_BASE_URL}/${encodedPath}`;
}

/**
 * Normalize a novel ID key against novels_index.json (e.g. "01" -> "1" if "1" exists in index).
 */
function normalizeNovelIdKey(rawKey: string | number | undefined | null, index?: RemoteNovelsIndexData | null): string | null {
  if (rawKey === undefined || rawKey === null) return null;
  const trimmed = String(rawKey).trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return null;

  if (index && index[trimmed]) {
    return trimmed;
  }

  const numeric = Number(trimmed);
  if (!Number.isNaN(numeric) && Number.isFinite(numeric)) {
    const numericKey = String(numeric);
    if (index && index[numericKey]) {
      return numericKey;
    }
    return numericKey;
  }

  return trimmed;
}

/**
 * Resolve the novel ID (matching key in novels_index.json & filename novels/{id}.json).
 * Priority: exact `stt` -> cached catalog item by `slug` -> id prefix -> optional index metadata -> numeric slug.
 */
export function resolveNovelId(
  target: NovelMatchTarget,
  index?: RemoteNovelsIndexData | null
): string | null {
  // 1. Primary: `stt`
  if (target.stt !== undefined && target.stt !== null) {
    const key = normalizeNovelIdKey(target.stt, index);
    if (key) return key;
  }

  // 2. Fallback: look up cached novel list by slug / title
  if (target.slug) {
    const slugLower = target.slug.trim().toLowerCase();
    const cachedMatch = cachedLiveNovels.find(
      (n) =>
        n.slug === slugLower ||
        slugifyVietnamese(n.ten_truyen || n.title || '') === slugLower
    );
    if (cachedMatch?.stt !== undefined && cachedMatch?.stt !== null) {
      const key = normalizeNovelIdKey(cachedMatch.stt, index);
      if (key) return key;
    }
  }

  // 3. Fallback: extract numeric ID from internal id format (`sheet-novel-{stt}-{slug}` or `remote-novel-{stt}-{slug}`)
  if (target.id) {
    const idMatch = String(target.id).match(/^(?:sheet|remote)-novel-([^-]+)(?:-|$)/i);
    if (idMatch?.[1]) {
      const key = normalizeNovelIdKey(idMatch[1], index);
      if (key) return key;
    }
  }

  // 4. Fallback: match optional metadata fields in novels_index.json if present
  if (index && typeof index === 'object') {
    const entries = Object.entries(index);
    const targetTitles = [target.ten_truyen, target.title]
      .map((t) => normalizeMatchText(t))
      .filter(Boolean);

    if (targetTitles.length > 0) {
      for (const [idKey, entry] of entries) {
        const recTitle = normalizeMatchText(entry?.ten_truyen);
        if (recTitle && targetTitles.includes(recTitle)) {
          return idKey;
        }
      }
    }

    const targetSlugs = [
      target.slug,
      target.ten_truyen ? slugifyVietnamese(target.ten_truyen) : '',
      target.title ? slugifyVietnamese(target.title) : '',
    ]
      .map((s) => String(s || '').trim().toLowerCase())
      .filter(Boolean);

    if (targetSlugs.length > 0) {
      for (const [idKey, entry] of entries) {
        const recSlug = entry?.ten_truyen
          ? slugifyVietnamese(entry.ten_truyen).toLowerCase()
          : '';
        if (recSlug && targetSlugs.includes(recSlug)) {
          return idKey;
        }
      }
    }

    const targetUrl = normalizeUrl(target.linkNguonCao || target.link_nguon_cao);
    if (targetUrl) {
      for (const [idKey, entry] of entries) {
        if (entry?.url && normalizeUrl(entry.url) === targetUrl) {
          return idKey;
        }
      }
    }
  }

  // 5. Fallback: if slug itself is a number (e.g. /tieu-thuyet/1)
  if (target.slug && /^\d+$/.test(target.slug.trim())) {
    return normalizeNovelIdKey(target.slug.trim(), index);
  }

  return null;
}

/**
 * Resolve an entry from novels_index.json for a given novel target.
 */
function resolveIndexEntry(
  target: NovelMatchTarget,
  index: RemoteNovelsIndexData | null
): { idKey: string; entry: NovelIndexEntry } | null {
  if (!index || typeof index !== 'object') return null;
  const idKey = resolveNovelId(target, index);
  if (!idKey) return null;

  if (index[idKey]) {
    return { idKey, entry: index[idKey] };
  }
  const numericKey = String(Number(idKey));
  if (!Number.isNaN(Number(idKey)) && index[numericKey]) {
    return { idKey: numericKey, entry: index[numericKey] };
  }
  return null;
}

/**
 * Fetch the lightweight novels_index.json from GitHub (truyen-data/main).
 * Never throws: returns cached index or {} if unavailable so list views never crash.
 */
export async function fetchRemoteNovelsIndex(
  forceRefresh = false
): Promise<RemoteNovelsIndexData> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedNovelsIndex !== null &&
    now - lastNovelsIndexFetchTime < INDEX_CACHE_TTL_MS
  ) {
    return cachedNovelsIndex;
  }

  if (inFlightNovelsIndexPromise) {
    return inFlightNovelsIndexPromise;
  }

  const requestUrl = `${NOVELS_INDEX_JSON_URL}?_t=${Date.now()}`;

  inFlightNovelsIndexPromise = (async () => {
    try {
      const res = await fetch(requestUrl, { cache: 'no-store' });
      if (res.status === 404) {
        cachedNovelsIndex = cachedNovelsIndex || {};
        lastNovelsIndexFetchTime = Date.now();
        return cachedNovelsIndex;
      }
      if (!res.ok) {
        throw new Error(`Không thể tải mục lục tiểu thuyết (HTTP ${res.status})`);
      }
      const parsed = await res.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        cachedNovelsIndex = cachedNovelsIndex || {};
      } else {
        cachedNovelsIndex = parsed as RemoteNovelsIndexData;
      }
      lastNovelsIndexFetchTime = Date.now();
      return cachedNovelsIndex;
    } catch (err) {
      console.warn('[NovelService] Failed to fetch novels_index.json:', err);
      return cachedNovelsIndex || {};
    } finally {
      inFlightNovelsIndexPromise = null;
    }
  })();

  return inFlightNovelsIndexPromise;
}

/**
 * Fetch a single novel detail JSON (novels/{id}.json) on demand and cache it in memory.
 * Returns null if the file does not exist (404) or JSON is invalid.
 * Throws on network / HTTP 5xx errors so callers can offer a retry button.
 */
export async function fetchRemoteNovelRecordById(
  novelId: string,
  options: FetchRemoteNovelOptions = {}
): Promise<RemoteNovelRecord | null> {
  const { forceRefresh = false } = options;
  const cleanId = normalizeNovelIdKey(novelId, cachedNovelsIndex);
  if (!cleanId) return null;

  // Return immediately from in-memory Map cache (switching chapters won't re-fetch!)
  if (!forceRefresh && novelDetailCache.has(cleanId)) {
    return novelDetailCache.get(cleanId) || null;
  }

  // Deduplicate concurrent requests for the same novel file
  if (!forceRefresh && novelDetailInFlight.has(cleanId)) {
    return novelDetailInFlight.get(cleanId)!;
  }

  const requestPromise = (async (): Promise<RemoteNovelRecord | null> => {
    // Ensure we have index info to read `index[id]?.file` (non-throwing fallback if unavailable)
    const index = cachedNovelsIndex ?? (await fetchRemoteNovelsIndex(false));
    const resolvedKey = normalizeNovelIdKey(cleanId, index) || cleanId;
    const indexEntry = index?.[resolvedKey] || index?.[cleanId] || null;

    // Also check cache again in case key normalized after index load
    if (!forceRefresh && novelDetailCache.has(resolvedKey)) {
      return novelDetailCache.get(resolvedKey) || null;
    }

    const baseUrl = buildNovelFileUrl(resolvedKey, indexEntry);
    const requestUrl = `${baseUrl}?_t=${Date.now()}`;

    const res = await fetch(requestUrl, { cache: 'no-store' });
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      throw new Error(`Không thể tải dữ liệu tiểu thuyết #${resolvedKey} (HTTP ${res.status})`);
    }

    let parsed: unknown;
    try {
      const text = await res.text();
      parsed = JSON.parse(text);
    } catch {
      console.warn(`[NovelService] Invalid JSON in ${baseUrl}`);
      return null;
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    const record = parsed as RemoteNovelRecord;
    novelDetailCache.set(cleanId, record);
    novelDetailCache.set(resolvedKey, record);
    return record;
  })().finally(() => {
    novelDetailInFlight.delete(cleanId);
  });

  novelDetailInFlight.set(cleanId, requestPromise);
  return requestPromise;
}

/**
 * Synchronously check if a novel's detail JSON is already cached in memory.
 */
export function getCachedNovelChapters(target: NovelMatchTarget & { slug: string }): RemoteNovelChaptersResult | null {
  const novelId = resolveNovelId(target, cachedNovelsIndex);
  if (!novelId || !novelDetailCache.has(novelId)) {
    return null;
  }
  const record = novelDetailCache.get(novelId)!;
  const chapters = mapRemoteChaptersToNovelChapters(target.slug, record);
  return {
    found: true,
    sttKey: novelId,
    tenTruyen: record.ten_truyen,
    url: record.url,
    lastChapterAt: record.last_chapter_at,
    chapters,
  };
}

/**
 * Clear in-memory cache for a specific novel (or all novels) if needed.
 */
export function clearNovelDetailCache(novelId?: string | number): void {
  if (novelId !== undefined && novelId !== null) {
    const key = normalizeNovelIdKey(novelId, cachedNovelsIndex);
    if (key) novelDetailCache.delete(key);
    novelDetailCache.delete(String(novelId).trim());
  } else {
    novelDetailCache.clear();
  }
}

/**
 * Map raw chapters from novels/{id}.json into NovelChapter[].
 */
export function mapRemoteChaptersToNovelChapters(
  slug: string,
  record: RemoteNovelRecord
): NovelChapter[] {
  const rawChapters = Array.isArray(record?.chapters) ? record.chapters : [];

  return rawChapters.map((rawCh, index) => {
    const chapterNumber = index + 1;
    const title = String(rawCh?.title || '').trim() || `Chương ${chapterNumber}`;
    const content = typeof rawCh?.content === 'string' ? rawCh.content : '';
    const words = countWordsFromHtml(content);
    const updatedAt = rawCh?.updated_at ? String(rawCh.updated_at).trim() : undefined;
    const formattedDate = formatChapterDate(updatedAt);

    return {
      id: `${slug}-chuong-${chapterNumber}`,
      chapterNumber,
      title,
      content,
      words,
      updated_at: updatedAt,
      releasedAt:
        formattedDate || (words > 0 ? 'Mới cập nhật' : 'Chưa có nội dung'),
    };
  });
}

/**
 * Fetch chapters for a specific novel on demand from novels/{id}.json (cached in memory).
 */
export async function fetchNovelChaptersFromRemote(
  target: NovelMatchTarget & { slug: string },
  options: FetchRemoteNovelOptions = {}
): Promise<RemoteNovelChaptersResult> {
  const index =
    options.forceRefresh
      ? await fetchRemoteNovelsIndex(true)
      : cachedNovelsIndex ?? (await fetchRemoteNovelsIndex(false));

  const novelId = resolveNovelId(target, index);
  if (!novelId) {
    return {
      found: false,
      chapters: [],
    };
  }

  const record = await fetchRemoteNovelRecordById(novelId, options);
  if (!record) {
    return {
      found: false,
      sttKey: novelId,
      chapters: [],
    };
  }

  const chapters = mapRemoteChaptersToNovelChapters(target.slug, record);

  return {
    found: true,
    sttKey: novelId,
    tenTruyen: record.ten_truyen,
    url: record.url,
    lastChapterAt: record.last_chapter_at,
    chapters,
  };
}

function formatTotalWordCount(chapters: NovelChapter[], fallback: string): string {
  const totalWords = chapters.reduce((acc, ch) => acc + (ch.words || 0), 0);
  if (totalWords <= 0) return fallback;
  return `${totalWords.toLocaleString('vi-VN')} chữ`;
}

function pickNewerTimestamp(primary?: string, secondary?: string): string {
  const p = String(primary || '').trim();
  const s = String(secondary || '').trim();
  if (!p) return s;
  if (!s) return p;
  const pTs = parseUpdateTimestamp(p);
  const sTs = parseUpdateTimestamp(s);
  if (pTs > 0 && sTs > 0) {
    return pTs >= sTs ? p : s;
  }
  return p;
}

function resolveLatestNovelTimestamp(
  record: RemoteNovelRecord | null | undefined,
  chapters: NovelChapter[],
  indexUpdated?: string
): string | undefined {
  let bestStr: string | undefined;
  let bestTs = 0;

  const candidates: Array<string | undefined> = [
    record?.last_chapter_at,
    indexUpdated,
  ];
  for (const ch of chapters) {
    candidates.push(ch.updated_at);
  }

  for (const raw of candidates) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const ts = parseUpdateTimestamp(clean);
    if (ts > bestTs) {
      bestTs = ts;
      bestStr = clean;
    } else if (!bestStr && ts === 0) {
      bestStr = clean;
    }
  }

  return bestStr;
}

/**
 * Apply lightweight metadata (chapter count + updatedAt) from novels_index.json onto a NovelItem.
 * Does NOT fetch novels/{id}.json! If detail JSON is already in memory cache, preserves it.
 */
function applyIndexEntryToNovel(
  novel: NovelItem,
  index: RemoteNovelsIndexData | null
): NovelItem {
  const matched = resolveIndexEntry(novel, index);
  const resolvedId = matched?.idKey ?? normalizeNovelIdKey(novel.stt, index);

  // If full detail JSON is already cached in memory, reuse it without dropping chapters
  if (resolvedId && novelDetailCache.has(resolvedId)) {
    const cachedRecord = novelDetailCache.get(resolvedId)!;
    const chapters = mapRemoteChaptersToNovelChapters(novel.slug, cachedRecord);
    const latestRemoteUpdated = resolveLatestNovelTimestamp(
      cachedRecord,
      chapters,
      matched?.entry?.updatedAt || matched?.entry?.last_chapter_at
    );
    const mergedUpdated = pickNewerTimestamp(
      latestRemoteUpdated,
      novel.updated_at || novel.updatedAt
    );
    return {
      ...novel,
      stt: novel.stt ?? resolvedId,
      chapters,
      chaptersLoaded: true,
      totalChapters: chapters.length,
      latestChapter:
        chapters.length > 0
          ? chapters[chapters.length - 1].title
          : novel.status === 'completed'
          ? 'Full'
          : 'Đang cập nhật',
      updatedAt: mergedUpdated || novel.updatedAt,
      updated_at: mergedUpdated || novel.updated_at,
      lastChapterAt: latestRemoteUpdated || novel.lastChapterAt,
      last_chapter_at: latestRemoteUpdated || novel.last_chapter_at,
      wordCount: formatTotalWordCount(chapters, novel.wordCount),
    };
  }

  if (!matched) {
    return {
      ...novel,
      chapters: novel.chapters || [],
      totalChapters: novel.chapters?.length || novel.totalChapters || 0,
      latestChapter:
        novel.chapters && novel.chapters.length > 0
          ? novel.chapters[novel.chapters.length - 1].title
          : novel.status === 'completed'
          ? 'Full'
          : 'Đang cập nhật',
    };
  }

  const { idKey, entry } = matched;
  const chaptersCount =
    typeof entry.chapters === 'number' && Number.isFinite(entry.chapters) && entry.chapters >= 0
      ? entry.chapters
      : novel.totalChapters || 0;

  const indexUpdated = String(entry.updatedAt || entry.last_chapter_at || '').trim();
  const mergedUpdated = pickNewerTimestamp(indexUpdated, novel.updated_at || novel.updatedAt);

  return {
    ...novel,
    stt: novel.stt ?? idKey,
    chapters: novel.chapters || [],
    chaptersLoaded: Boolean(novel.chaptersLoaded),
    totalChapters: chaptersCount,
    latestChapter:
      chaptersCount > 0
        ? `Chương ${chaptersCount}`
        : novel.status === 'completed'
        ? 'Full'
        : 'Đang cập nhật',
    updatedAt: mergedUpdated || novel.updatedAt,
    updated_at: mergedUpdated || novel.updated_at,
    lastChapterAt: indexUpdated || novel.lastChapterAt,
    last_chapter_at: indexUpdated || novel.last_chapter_at,
  };
}

/**
 * Fetch all novels from Google Sheet TieuThuyet and enrich chapter counts / updated status
 * strictly from the lightweight novels_index.json (never fetches novels/{id}.json in bulk).
 */
export async function fetchLiveNovels(forceRefresh = false): Promise<NovelItem[]> {
  if (!forceRefresh && cachedLiveNovels.length > 0) {
    return cachedLiveNovels;
  }

  if (isFetchingLiveNovels && liveNovelsPromise) {
    return liveNovelsPromise;
  }

  isFetchingLiveNovels = true;
  liveNovelsPromise = (async () => {
    try {
      const [sheetNovels, remoteIndex] = await Promise.all([
        fetchNovelsFromGoogleSheet(forceRefresh).catch((e) => {
          console.warn('[NovelService] Google Sheet novels load error:', e);
          return [] as NovelItem[];
        }),
        fetchRemoteNovelsIndex(forceRefresh).catch((e) => {
          console.warn('[NovelService] Remote novels_index.json load error:', e);
          return null;
        }),
      ]);

      // Ưu tiên tuyệt đối dữ liệu từ tab TieuThuyet trên Google Sheet
      const mergedMap = new Map<string, NovelItem>();

      if (sheetNovels.length > 0) {
        for (const item of sheetNovels) {
          mergedMap.set(item.slug, applyIndexEntryToNovel(item, remoteIndex));
        }
      } else {
        const apiStories = await fetchApiStories(forceRefresh).catch((e) => {
          console.warn('[NovelService] API stories load error:', e);
          return [];
        });
        const apiNovels = apiStories.filter(
          (s) => String(s.category || '').toLowerCase().trim() === 'novel'
        );
        for (const s of apiNovels) {
          const mapped = {
            ...mapApiStoryToNovel(s),
            chapters: [],
            totalChapters: 0,
          };
          if (!mergedMap.has(mapped.slug)) {
            mergedMap.set(mapped.slug, applyIndexEntryToNovel(mapped, remoteIndex));
          }
        }
      }

      cachedLiveNovels = sortStoriesByLatestChapter(Array.from(mergedMap.values()));
      return cachedLiveNovels;
    } catch (err) {
      console.error('[NovelService] Error loading novels:', err);
      return cachedLiveNovels;
    } finally {
      isFetchingLiveNovels = false;
      liveNovelsPromise = null;
    }
  })();

  return liveNovelsPromise;
}

/**
 * Fetch full novel metadata and its individual chapters file (novels/{id}.json) on demand.
 */
export async function fetchLiveNovelDetail(
  slug: string,
  options: FetchRemoteNovelOptions = {}
): Promise<NovelItem | null> {
  try {
    if (cachedLiveNovels.length === 0) {
      await fetchLiveNovels();
    }

    const index = cachedNovelsIndex ?? (await fetchRemoteNovelsIndex(false));
    const localItem = cachedLiveNovels.find(
      (n) =>
        n.slug === slug ||
        slugifyVietnamese(n.ten_truyen || n.title || '') === slug.toLowerCase()
    );

    const target: NovelMatchTarget = localItem
      ? {
          id: localItem.id,
          stt: localItem.stt,
          ten_truyen: localItem.ten_truyen || localItem.title,
          title: localItem.title,
          slug: localItem.slug || slug,
          linkNguonCao: localItem.linkNguonCao || localItem.link_nguon_cao,
        }
      : { slug };

    const novelId = resolveNovelId(target, index);
    let record: RemoteNovelRecord | null = null;
    if (novelId) {
      try {
        record = await fetchRemoteNovelRecordById(novelId, options);
      } catch (err) {
        console.warn(`[NovelService] Failed to fetch detail JSON for novel #${novelId}:`, err);
      }
    }

    if (localItem) {
      if (!record) {
        const enriched = applyIndexEntryToNovel(localItem, index);
        const idx = cachedLiveNovels.findIndex((n) => n.slug === localItem.slug);
        if (idx !== -1) cachedLiveNovels[idx] = enriched;
        return enriched;
      }

      const chapters = mapRemoteChaptersToNovelChapters(localItem.slug, record);
      const latestRemoteUpdated = resolveLatestNovelTimestamp(
        record,
        chapters,
        index?.[novelId || '']?.updatedAt || index?.[novelId || '']?.last_chapter_at
      );
      const mergedUpdated = pickNewerTimestamp(
        latestRemoteUpdated,
        localItem.updated_at || localItem.updatedAt
      );
      const updated: NovelItem = {
        ...localItem,
        stt: localItem.stt ?? novelId ?? undefined,
        chapters,
        chaptersLoaded: true,
        totalChapters: chapters.length,
        latestChapter:
          chapters.length > 0
            ? chapters[chapters.length - 1].title
            : localItem.status === 'completed'
            ? 'Full'
            : 'Đang cập nhật',
        updatedAt: mergedUpdated || localItem.updatedAt,
        updated_at: mergedUpdated || localItem.updated_at,
        lastChapterAt: latestRemoteUpdated || localItem.lastChapterAt,
        last_chapter_at: latestRemoteUpdated || localItem.last_chapter_at,
        wordCount: formatTotalWordCount(chapters, localItem.wordCount),
      };

      const existingIndex = cachedLiveNovels.findIndex((n) => n.slug === localItem.slug);
      if (existingIndex !== -1) {
        cachedLiveNovels[existingIndex] = updated;
        cachedLiveNovels = sortStoriesByLatestChapter(cachedLiveNovels);
      }
      return updated;
    }

    // Fallback: novel wasn't found in Google Sheet, build minimal object from novels/{id}.json
    if (record && novelId) {
      const chapters = mapRemoteChaptersToNovelChapters(slug, record);
      const title = record.ten_truyen || `Tiểu Thuyết #${novelId}`;
      const updatedAt = record.last_chapter_at || index?.[novelId]?.updatedAt || 'Hôm nay';
      const created: NovelItem = {
        id: `remote-novel-${novelId}-${slug}`,
        stt: novelId,
        title,
        ten_truyen: title,
        slug,
        cover: '',
        author: 'Đang cập nhật',
        totalChapters: chapters.length,
        latestChapter:
          chapters.length > 0 ? chapters[chapters.length - 1].title : 'Đang cập nhật',
        status: 'ongoing',
        genres: ['Đam Mỹ'],
        quoteSnippet: '',
        synopsis: '',
        views: 0,
        rating: 5,
        wordCount: formatTotalWordCount(chapters, 'Đang cập nhật'),
        linkNguonCao: record.url,
        updatedAt,
        updated_at: updatedAt,
        lastChapterAt: record.last_chapter_at,
        last_chapter_at: record.last_chapter_at,
        chaptersLoaded: true,
        chapters,
      };
      cachedLiveNovels.push(created);
      return created;
    }

    return null;
  } catch (err) {
    console.error(`[NovelService] Failed to fetch live detail for ${slug}:`, err);
    return getNovelBySlug(slug) || null;
  }
}

/**
 * Fetch a specific novel chapter from its individual JSON file (novels/{id}.json).
 * Reads directly from the in-memory Map cache after the first fetch so switching chapters is instant.
 */
export async function fetchLiveNovelChapter(
  slug: string,
  chapterNum: number | string,
  novelHint?: NovelItem,
  options: FetchRemoteNovelOptions = {}
): Promise<{ novel: NovelItem; chapter: NovelChapter | null; foundNovel: boolean } | null> {
  const parsed = typeof chapterNum === 'number' ? chapterNum : parseInt(String(chapterNum), 10);
  const num = Number.isNaN(parsed) ? 1 : parsed;

  let baseNovel: NovelItem | null =
    (novelHint && novelHint.stt !== undefined ? novelHint : null) ||
    getNovelBySlug(slug) ||
    null;

  // If opened directly via URL before Google Sheet catalog finishes loading, fetch list + index first
  if (!baseNovel || (baseNovel.stt === undefined && cachedLiveNovels.length === 0)) {
    await fetchLiveNovels();
    baseNovel = getNovelBySlug(slug) || baseNovel || novelHint || null;
  }

  const index =
    options.forceRefresh
      ? await fetchRemoteNovelsIndex(true)
      : cachedNovelsIndex ?? (await fetchRemoteNovelsIndex(false));

  const matchTarget: NovelMatchTarget = baseNovel
    ? {
        id: baseNovel.id,
        stt: baseNovel.stt,
        ten_truyen: baseNovel.ten_truyen || baseNovel.title,
        title: baseNovel.title,
        slug: baseNovel.slug || slug,
        linkNguonCao: baseNovel.linkNguonCao || baseNovel.link_nguon_cao,
      }
    : { slug };

  const novelId = resolveNovelId(matchTarget, index);
  const record = novelId ? await fetchRemoteNovelRecordById(novelId, options) : null;
  const chapters = record ? mapRemoteChaptersToNovelChapters(slug, record) : [];

  const latestRemoteUpdated = resolveLatestNovelTimestamp(
    record,
    chapters,
    novelId ? index?.[novelId]?.updatedAt || index?.[novelId]?.last_chapter_at : undefined
  );
  const mergedUpdated = pickNewerTimestamp(
    latestRemoteUpdated,
    baseNovel?.updated_at || baseNovel?.updatedAt
  );

  const novel: NovelItem = baseNovel
    ? {
        ...baseNovel,
        stt: baseNovel.stt ?? novelId ?? undefined,
        chapters,
        chaptersLoaded: Boolean(record),
        totalChapters: record ? chapters.length : baseNovel.totalChapters || 0,
        latestChapter:
          chapters.length > 0
            ? chapters[chapters.length - 1].title
            : baseNovel.latestChapter,
        updatedAt: mergedUpdated || baseNovel.updatedAt,
        updated_at: mergedUpdated || baseNovel.updated_at,
        lastChapterAt: latestRemoteUpdated || baseNovel.lastChapterAt,
        last_chapter_at: latestRemoteUpdated || baseNovel.last_chapter_at,
        wordCount: formatTotalWordCount(chapters, baseNovel.wordCount),
      }
    : {
        id: `remote-novel-${novelId || slug}`,
        stt: novelId ?? undefined,
        title: record?.ten_truyen || slug,
        ten_truyen: record?.ten_truyen || slug,
        slug,
        cover: '',
        author: 'Đang cập nhật',
        totalChapters: chapters.length,
        latestChapter:
          chapters.length > 0 ? chapters[chapters.length - 1].title : 'Đang cập nhật',
        status: 'ongoing',
        genres: ['Đam Mỹ'],
        quoteSnippet: '',
        synopsis: '',
        views: 0,
        rating: 5,
        wordCount: formatTotalWordCount(chapters, 'Đang cập nhật'),
        updatedAt: mergedUpdated || 'Hôm nay',
        updated_at: mergedUpdated || 'Hôm nay',
        lastChapterAt: latestRemoteUpdated,
        last_chapter_at: latestRemoteUpdated,
        chaptersLoaded: Boolean(record),
        chapters,
      };

  const existingIndex = cachedLiveNovels.findIndex((n) => n.slug === slug);
  if (existingIndex !== -1) {
    cachedLiveNovels[existingIndex] = novel;
    cachedLiveNovels = sortStoriesByLatestChapter(cachedLiveNovels);
  }

  const matchedChapter =
    chapters.find((ch) => ch.chapterNumber === num) ||
    (num <= 0 && chapters.length > 0 ? chapters[0] : null);

  return {
    novel,
    chapter: matchedChapter,
    foundNovel: Boolean(record),
  };
}

export function getAllNovels(): NovelItem[] {
  return cachedLiveNovels;
}

export function getFeaturedNovels(): NovelItem[] {
  return cachedLiveNovels.slice(0, 6);
}

export function getNovelBySlug(slug: string): NovelItem | undefined {
  const target = (slug || '').trim().toLowerCase();
  if (!target) return undefined;
  return cachedLiveNovels.find(
    (n) =>
      n.slug === target ||
      slugifyVietnamese(n.ten_truyen || n.title || '') === target
  );
}

export function getNovelChapter(
  slug: string,
  chapterNum: number
): { novel: NovelItem; chapter: NovelChapter } | null {
  const novel = getNovelBySlug(slug);
  if (!novel || !novel.chapters) return null;
  const chapter = novel.chapters.find((ch) => ch.chapterNumber === chapterNum);
  if (!chapter) return null;
  return { novel, chapter };
}

export function getNovelsByGenre(genreSlug: string): NovelItem[] {
  const slugClean = genreSlug.toLowerCase().trim();
  return cachedLiveNovels.filter((novel) =>
    novel.genres.some((g) => {
      const gClean = g.toLowerCase().replace(/[^a-z0-9]/g, '-');
      return gClean.includes(slugClean) || slugClean.includes(gClean);
    })
  );
}

export function searchNovels(query: string): NovelItem[] {
  const q = query.toLowerCase().trim();
  return cachedLiveNovels.filter(
    (n) =>
      n.title.toLowerCase().includes(q) ||
      n.author.toLowerCase().includes(q) ||
      n.synopsis.toLowerCase().includes(q) ||
      n.quoteSnippet.toLowerCase().includes(q) ||
      n.genres.some((g) => g.toLowerCase().includes(q))
  );
}

// Generate Python script code for Code Execution & full_story compilation
export function generatePythonExecutionCode(novel: NovelItem): string {
  const chapters = novel.chapters || [];
  return `# ============================================================
# SIÊU APP BIÊN TẬP TIỂU THUYẾT ĐAM MỸ / KINH DỊ TRUNG QUỐC
# Tác phẩm: ${novel.title}
# Thể loại: ${novel.genres.join(', ')} | Ngôi kể: Ngôi thứ nhất ("Tôi")
# ============================================================

import json

# Khởi tạo danh sách lưu trữ toàn bộ các chương
full_story = []

# Nạp dữ liệu các chương từ JSON trực tuyến
chapters_data = [
${chapters
  .map(
    (ch) => `    {
        "chapter": ${ch.chapterNumber},
        "title": ${JSON.stringify(ch.title)},
        "words": ${ch.words},
        "content": ${JSON.stringify(stripHtmlToPlainText(ch.content))}
    }`
  )
  .join(',\n')}
]

# Ghi từng chương vào danh sách 'full_story'
for ch in chapters_data:
    chapter_text = f"=== {ch['title']} (Số từ: {ch['words']}) ===\\n\\n{ch['content']}\\n\\n"
    full_story.append(chapter_text)

# Hợp nhất tất cả các chương thành một file văn bản duy nhất để người dùng copy
merged_full_book = f"""====================================================
TÁC PHẨM: ${novel.title.toUpperCase()}
TÁC GIẢ: ${novel.author}
TỔNG SỐ CHƯƠNG: ${chapters.length} CHƯƠNG
ĐỊNH DẠNG: ĐẦY ĐỦ TRỌN BỘ (FULL STORY)
TRÍCH DẪN: ${novel.quoteSnippet}
====================================================\\n\\n""" + "\\n".join(full_story)

print(f"[THÀNH CÔNG] Đã biên dịch {len(full_story)} chương thành công!")
print(f"Tổng dung lượng: {len(merged_full_book)} ký tự.")
`;
}

// Return the clean merged text of all chapters for 1-click copy
export function getMergedFullBookText(novel: NovelItem): string {
  const chapters = novel.chapters || [];
  const header = `====================================================
TÁC PHẨM: ${novel.title.toUpperCase()}
TÁC GIẢ: ${novel.author}
TỔNG SỐ CHƯƠNG: ${chapters.length} CHƯƠNG (TRỌN BỘ FULL)
THỂ LOẠI: ${novel.genres.join(', ')}
NGÔI KỂ: Ngôi thứ nhất ("Tôi")
TRÍCH DẪN VÀNG: ${novel.quoteSnippet}
====================================================

GIỚI THIỆU VẮN TẮT:
${novel.synopsis}

`;

  const body = chapters
    .map(
      (ch) => `----------------------------------------------------
${ch.title}
----------------------------------------------------
${stripHtmlToPlainText(ch.content)}
`
    )
    .join('\n\n');

  return header + body;
}
