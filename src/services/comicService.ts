import { ComicItem, ComicChapter } from '../types/comic';
import {
  BASE_API_URL,
  fetchApiStories,
  mapApiStoryToComic,
} from './blApiService';
import { fetchComicsFromGoogleSheet } from './sheetStoriesService';
import { parseUpdateTimestamp, slugifyVietnamese } from './sheetService';
import { sortStoriesByLatestChapter } from '../utils/storyHelpers';
import { cleanChapterTitle, extractRealChapterNumber } from '../utils/slug';

export { BASE_API_URL };

// Fixed remote data source for comic chapters & Telegram image proxy
export const COMICS_CHAPTERS_JSON_URL =
  'https://raw.githubusercontent.com/vominhtung2909/truyen-data/main/comics_chapters.json';

export const COMIC_IMG_PROXY_BASE_URL =
  'https://img-proxy.trachanh29092005.workers.dev/img/';

export interface RemoteComicChapterRaw {
  title?: string;
  images?: string[];
  created_at?: string;
  updated_at?: string;
  createdAt?: string;
  updatedAt?: string;
  released_at?: string;
  published_at?: string;
}

export interface RemoteComicRecord {
  slug?: string;
  stt?: string | number;
  ten_truyen?: string;
  url?: string;
  last_chapter_at?: string;
  lastChapterAt?: string;
  updated_at?: string;
  updatedAt?: string;
  created_at?: string;
  createdAt?: string;
  chapters?: RemoteComicChapterRaw[];
}

export type RemoteComicsChaptersData = Record<string, RemoteComicRecord>;

export interface ComicMatchTarget {
  stt?: string | number;
  ten_truyen?: string;
  title?: string;
  slug?: string;
  linkNguonCao?: string;
  link_nguon_cao?: string;
}

export interface RemoteComicChaptersResult {
  found: boolean;
  sttKey?: string;
  tenTruyen?: string;
  url?: string;
  chapters: ComicChapter[];
}

// Global in-memory cache of comic catalog metadata
let cachedLiveComics: ComicItem[] = [];
let isFetchingLiveComics = false;
let liveComicsPromise: Promise<ComicItem[]> | null = null;

// In-flight deduplication only (cleared immediately on settle so every new request uses fresh ?t=Date.now())
let inFlightChaptersJsonPromise: Promise<RemoteComicsChaptersData> | null = null;

// Exported alias for compatibility
export const COMICS_DATABASE: ComicItem[] = [];

/**
 * Convert a Telegram file_id from comics_chapters.json into the fixed image proxy URL.
 */
export function buildComicImageUrl(fileId: string): string {
  const clean = String(fileId || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${COMIC_IMG_PROXY_BASE_URL}${clean.replace(/^\/+/, '')}`;
}

/**
 * Normalize Vietnamese / Unicode text for fallback title matching.
 */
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

/**
 * Always fetch the latest comics_chapters.json directly from GitHub raw URL
 * with ?t=${Date.now()} to bypass browser/CDN caching.
 */
export async function fetchRemoteComicsChaptersData(): Promise<RemoteComicsChaptersData> {
  if (inFlightChaptersJsonPromise) {
    return inFlightChaptersJsonPromise;
  }

  const requestUrl = `${COMICS_CHAPTERS_JSON_URL}?_t=${Date.now()}`;

  inFlightChaptersJsonPromise = (async () => {
    const res = await fetch(requestUrl, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Không thể tải dữ liệu chương truyện (HTTP ${res.status})`);
    }
    const text = await res.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as RemoteComicsChaptersData;
  })().finally(() => {
    inFlightChaptersJsonPromise = null;
  });

  return inFlightChaptersJsonPromise;
}

/**
 * Match a selected comic in comics_chapters.json by `slug` first,
 * then fallback to `ten_truyen` / `title`, record metadata (`slug` / `ten_truyen`),
 * source URL, and finally legacy numeric `stt`.
 */
export function matchRemoteComicRecord(
  data: RemoteComicsChaptersData,
  target: ComicMatchTarget
): { sttKey: string; record: RemoteComicRecord } | null {
  if (!data || typeof data !== 'object') return null;

  const targetSlugs = [
    target.slug,
    target.ten_truyen ? slugifyVietnamese(target.ten_truyen) : '',
    target.title ? slugifyVietnamese(target.title) : '',
  ]
    .map((s) => String(s || '').trim().toLowerCase())
    .filter(Boolean);

  // 1. Primary match: exact `slug` key (or slugified title)
  for (const rawSlug of targetSlugs) {
    if (data[rawSlug]) {
      return { sttKey: rawSlug, record: data[rawSlug] };
    }
    const normalizedSlug = slugifyVietnamese(rawSlug).toLowerCase();
    if (normalizedSlug && data[normalizedSlug]) {
      return { sttKey: normalizedSlug, record: data[normalizedSlug] };
    }
  }

  const entries = Object.entries(data);

  // 2. Fallback match: `ten_truyen` or `title` (case-insensitive, trimmed)
  const targetTitles = [target.ten_truyen, target.title]
    .map((t) => normalizeMatchText(t))
    .filter(Boolean);

  if (targetTitles.length > 0) {
    for (const [key, record] of entries) {
      const recTitle = normalizeMatchText(record?.ten_truyen);
      if (recTitle && targetTitles.includes(recTitle)) {
        return { sttKey: key, record };
      }
    }
  }

  // 3. Fallback match: record's `slug` or slugified `ten_truyen` vs `targetSlugs`
  if (targetSlugs.length > 0) {
    for (const [key, record] of entries) {
      const recSlugField = String(record?.slug || '').trim().toLowerCase();
      const recTitleSlug = record?.ten_truyen
        ? slugifyVietnamese(record.ten_truyen).toLowerCase()
        : '';
      if (
        (recSlugField && targetSlugs.includes(recSlugField)) ||
        (recTitleSlug && targetSlugs.includes(recTitleSlug))
      ) {
        return { sttKey: key, record };
      }
    }
  }

  // 4. Fallback match: source URL
  const targetUrl = normalizeUrl(target.linkNguonCao || target.link_nguon_cao);
  if (targetUrl) {
    for (const [key, record] of entries) {
      if (record?.url && normalizeUrl(record.url) === targetUrl) {
        return { sttKey: key, record };
      }
    }
  }

  // 5. Legacy fallback: numeric `stt` only if still present in JSON
  if (target.stt !== undefined && target.stt !== null) {
    const rawStt = String(target.stt).trim();
    if (rawStt) {
      if (data[rawStt]) {
        return { sttKey: rawStt, record: data[rawStt] };
      }
      const numericStt = Number(rawStt);
      if (!Number.isNaN(numericStt) && data[String(numericStt)]) {
        return { sttKey: String(numericStt), record: data[String(numericStt)] };
      }
    }
  }

  return null;
}

/**
 * Map raw chapters from comics_chapters.json into ComicChapter[] with proxy image URLs,
 * using the REAL numeric chapter number extracted from the title (supports integers & decimals)
 * and sorted ascending in natural numeric order.
 */
export function mapRemoteChaptersToComicChapters(
  slug: string,
  record: RemoteComicRecord
): ComicChapter[] {
  const rawChapters = Array.isArray(record?.chapters) ? record.chapters : [];

  const entries = rawChapters.map((rawCh, originalIndex) => {
    const rawTitle = cleanChapterTitle(rawCh?.title);
    const extractedNumber = extractRealChapterNumber(rawTitle);
    const pages = Array.isArray(rawCh?.images)
      ? rawCh.images.map((fileId) => buildComicImageUrl(fileId)).filter(Boolean)
      : [];

    return {
      rawTitle,
      extractedNumber,
      originalIndex,
      pages,
      created_at: rawCh?.created_at,
      updated_at: rawCh?.updated_at,
      createdAt: rawCh?.createdAt,
      updatedAt: rawCh?.updatedAt,
      released_at: rawCh?.released_at,
      published_at: rawCh?.published_at,
    };
  });

  // Sắp xếp tăng dần theo SỐ CHƯƠNG THỰC (hỗ trợ cả số thập phân như 1.5),
  // các chương không chứa số đẩy xuống cuối và giữ nguyên thứ tự gốc khi bằng số.
  entries.sort((a, b) => {
    if (a.extractedNumber !== null && b.extractedNumber !== null) {
      if (a.extractedNumber !== b.extractedNumber) {
        return a.extractedNumber - b.extractedNumber;
      }
      return a.originalIndex - b.originalIndex;
    }
    if (a.extractedNumber !== null && b.extractedNumber === null) return -1;
    if (a.extractedNumber === null && b.extractedNumber !== null) return 1;
    return a.originalIndex - b.originalIndex;
  });

  const usedIds = new Set<string>();

  return entries.map((entry, sortedIndex) => {
    const chapterNumber =
      entry.extractedNumber !== null ? entry.extractedNumber : sortedIndex + 1;
    const title = entry.rawTitle || `Chương ${chapterNumber}`;
    const baseId = `${slug}-chap-${String(chapterNumber).replace(/\./g, '-')}`;
    const uniqueId = usedIds.has(baseId) ? `${baseId}-${entry.originalIndex}` : baseId;
    usedIds.add(uniqueId);

    return {
      id: uniqueId,
      chapterNumber,
      title,
      releasedAt: '',
      pages: entry.pages,
      ...(entry.created_at ? { created_at: entry.created_at } : {}),
      ...(entry.updated_at ? { updated_at: entry.updated_at } : {}),
      ...(entry.createdAt ? { createdAt: entry.createdAt } : {}),
      ...(entry.updatedAt ? { updatedAt: entry.updatedAt } : {}),
      ...(entry.released_at ? { released_at: entry.released_at } : {}),
      ...(entry.published_at ? { published_at: entry.published_at } : {}),
    };
  });
}

/**
 * Fetch fresh chapters for a specific comic from the remote GitHub JSON.
 */
export async function fetchComicChaptersFromRemote(
  target: ComicMatchTarget & { slug: string }
): Promise<RemoteComicChaptersResult> {
  const data = await fetchRemoteComicsChaptersData();
  const matched = matchRemoteComicRecord(data, target);

  if (!matched) {
    return {
      found: false,
      chapters: [],
    };
  }

  const chapters = mapRemoteChaptersToComicChapters(target.slug, matched.record);

  return {
    found: true,
    sttKey: matched.sttKey,
    tenTruyen: matched.record.ten_truyen,
    url: matched.record.url,
    chapters,
  };
}

/**
 * Safely parse and extract image URLs from raw content (kept for compatibility).
 */
export function extractPagesFromContent(rawContent: unknown): string[] {
  if (!rawContent) return [];
  if (Array.isArray(rawContent)) {
    return rawContent
      .map((item) => buildComicImageUrl(String(item || '')))
      .filter((s) => s.length > 0);
  }
  if (typeof rawContent === 'string') {
    const trimmed = rawContent.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => buildComicImageUrl(String(item || '')))
            .filter((s) => s.length > 0);
        }
      } catch {
        // Continue to text splitting
      }
    }
    const lines = trimmed
      .split(/[\r\n,]+/)
      .map((s) => buildComicImageUrl(s))
      .filter((s) => s.length > 0);
    if (lines.length > 0) return lines;
  }
  return [];
}

function isLikelyValidCoverUrl(url?: string): boolean {
  const clean = String(url || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!clean || clean.includes('placehold.co')) return false;
  if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/') && !clean.startsWith('data:image/')) {
    return false;
  }
  // Tránh trường hợp dòng trùng lặp trong Google Sheet nhập nhầm URL trang truyện (/manga/...) vào cột anh_bia
  if (
    /\/(?:manga|truyen|truyen-tranh|chapter|chap|chuong)\//i.test(clean) &&
    !/\.(?:png|jpe?g|webp|gif|avif|bmp)(?:\?.*)?$/i.test(clean)
  ) {
    return false;
  }
  return true;
}

function mergeDuplicateComics(existing: ComicItem, incoming: ComicItem): ComicItem {
  const existingTime = parseUpdateTimestamp(existing.updated_at || existing.updatedAt);
  const incomingTime = parseUpdateTimestamp(incoming.updated_at || incoming.updatedAt);
  const preferred = incomingTime > existingTime ? incoming : existing;
  const fallback = preferred === existing ? incoming : existing;

  const preferredCover = (preferred.anh_bia || preferred.cover || '').trim();
  const fallbackCover = (fallback.anh_bia || fallback.cover || '').trim();
  const chosenCover = isLikelyValidCoverUrl(preferredCover)
    ? preferredCover
    : isLikelyValidCoverUrl(fallbackCover)
    ? fallbackCover
    : preferredCover || fallbackCover;

  return {
    ...fallback,
    ...preferred,
    cover: chosenCover,
    anh_bia: chosenCover,
    banner: isLikelyValidCoverUrl(preferred.banner)
      ? preferred.banner
      : isLikelyValidCoverUrl(fallback.banner)
      ? fallback.banner
      : chosenCover,
  };
}

function resolveLatestChapterAtString(
  record: RemoteComicRecord,
  chapters: ComicChapter[]
): string | undefined {
  let bestStr: string | undefined;
  let bestTs = 0;

  const candidates: Array<string | undefined> = [
    record.last_chapter_at,
    record.lastChapterAt,
    record.updated_at,
    record.updatedAt,
    record.created_at,
    record.createdAt,
  ];
  for (const ch of chapters) {
    candidates.push(
      ch.updated_at,
      ch.updatedAt,
      ch.created_at,
      ch.createdAt,
      ch.published_at,
      ch.released_at
    );
  }

  for (const raw of candidates) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const ts = parseUpdateTimestamp(clean);
    if (ts > bestTs) {
      bestTs = ts;
      bestStr = clean;
    }
  }

  return bestStr;
}

/**
 * Apply chapters from comics_chapters.json onto a ComicItem.
 */
function applyRemoteChaptersToComic(
  comic: ComicItem,
  remoteData: RemoteComicsChaptersData | null
): ComicItem {
  if (!remoteData) {
    return {
      ...comic,
      chapters: comic.chapters || [],
    };
  }

  const matched = matchRemoteComicRecord(remoteData, comic);
  if (!matched) {
    return {
      ...comic,
      chapters: [],
      totalChapters: 0,
      latestChapter: comic.status === 'completed' ? 'Full' : 'Đang cập nhật',
    };
  }

  const chapters = mapRemoteChaptersToComicChapters(comic.slug, matched.record);
  const latestTitle =
    chapters.length > 0
      ? chapters[chapters.length - 1].title
      : comic.status === 'completed'
      ? 'Full'
      : 'Đang cập nhật';
  const latestChapterAt = resolveLatestChapterAtString(matched.record, chapters);

  return {
    ...comic,
    stt: comic.stt ?? matched.sttKey,
    chapters,
    totalChapters: chapters.length,
    latestChapter: latestTitle,
    ...(latestChapterAt
      ? {
          last_chapter_at: latestChapterAt,
          lastChapterAt: latestChapterAt,
        }
      : {}),
  };
}

/**
 * Fetch all comics from Google Sheet TruyenTranh and enrich their chapter lists
 * strictly from the remote GitHub comics_chapters.json.
 */
export async function fetchLiveComics(forceRefresh = false): Promise<ComicItem[]> {
  if (!forceRefresh && cachedLiveComics.length > 0) {
    return cachedLiveComics;
  }

  if (isFetchingLiveComics && liveComicsPromise) {
    return liveComicsPromise;
  }

  isFetchingLiveComics = true;
  liveComicsPromise = (async () => {
    try {
      const [sheetComics, remoteChaptersData] = await Promise.all([
        fetchComicsFromGoogleSheet(forceRefresh).catch((e) => {
          console.warn('[ComicService] Google Sheet comics load error:', e);
          return [] as ComicItem[];
        }),
        fetchRemoteComicsChaptersData().catch((e) => {
          console.warn('[ComicService] Remote comics_chapters.json load error:', e);
          return null;
        }),
      ]);

      // Ưu tiên tuyệt đối dữ liệu từ tab TruyenTranh trên Google Sheet để không bị lẫn tiểu thuyết từ nguồn cũ
      const mergedMap = new Map<string, ComicItem>();

      if (sheetComics.length > 0) {
        for (const item of sheetComics) {
          const enriched = applyRemoteChaptersToComic(item, remoteChaptersData);
          const existing = mergedMap.get(enriched.slug);
          mergedMap.set(
            enriched.slug,
            existing ? mergeDuplicateComics(existing, enriched) : enriched
          );
        }
      } else {
        // Fallback duy nhất khi không tải được Google Sheet: chỉ lấy các bản ghi đích danh comic
        const apiStories = await fetchApiStories(forceRefresh).catch((e) => {
          console.warn('[ComicService] API stories load error:', e);
          return [];
        });
        const allowedComicCategories = new Set(['comic', 'comics', 'manhwa', 'manhua', 'manga', 'webtoon']);
        const comicStories = apiStories.filter((s) =>
          allowedComicCategories.has(String(s.category || '').toLowerCase().trim())
        );
        for (const s of comicStories) {
          const mapped = {
            ...mapApiStoryToComic(s),
            chapters: [],
            totalChapters: 0,
          };
          if (!mergedMap.has(mapped.slug)) {
            mergedMap.set(mapped.slug, applyRemoteChaptersToComic(mapped, remoteChaptersData));
          }
        }
      }

      cachedLiveComics = sortStoriesByLatestChapter(Array.from(mergedMap.values()));
      return cachedLiveComics;
    } catch (err) {
      console.warn('[ComicService] Error loading live comics:', err);
      return cachedLiveComics;
    } finally {
      isFetchingLiveComics = false;
      liveComicsPromise = null;
    }
  })();

  return liveComicsPromise;
}

/**
 * Fetch full comic metadata and latest chapters list from comics_chapters.json.
 */
export async function fetchLiveComicDetail(
  slug: string,
  _forceRefresh = true
): Promise<ComicItem | null> {
  try {
    if (cachedLiveComics.length === 0) {
      await fetchLiveComics();
    }

    const localItem = cachedLiveComics.find((c) => c.slug === slug);
    const remoteData = await fetchRemoteComicsChaptersData().catch((err) => {
      console.warn('[ComicService] Failed to fetch remote chapters JSON:', err);
      return null;
    });

    if (localItem) {
      const updated = applyRemoteChaptersToComic(localItem, remoteData);
      const existingIndex = cachedLiveComics.findIndex((c) => c.slug === slug);
      if (existingIndex !== -1) {
        cachedLiveComics[existingIndex] = updated;
        cachedLiveComics = sortStoriesByLatestChapter(cachedLiveComics);
      }
      return updated;
    }

    // Fallback: if comic isn't in Google Sheet yet, try matching directly from comics_chapters.json by slug
    if (remoteData) {
      const matched = matchRemoteComicRecord(remoteData, { slug });
      if (matched) {
        const chapters = mapRemoteChaptersToComicChapters(slug, matched.record);
        const title = matched.record.ten_truyen || `Truyện Tranh #${matched.sttKey}`;
        const created: ComicItem = {
          id: `remote-comic-${matched.sttKey}-${slug}`,
          stt: matched.sttKey,
          title,
          ten_truyen: title,
          slug,
          cover: '',
          author: 'Đang cập nhật',
          totalChapters: chapters.length,
          latestChapter: chapters.length > 0 ? chapters[chapters.length - 1].title : 'Đang cập nhật',
          status: 'ongoing',
          genres: ['Đam Mỹ'],
          synopsis: '',
          views: 0,
          rating: 5,
          linkNguonCao: matched.record.url,
          updatedAt: 'Hôm nay',
          chapters,
        };
        cachedLiveComics.push(created);
        return created;
      }
    }

    return null;
  } catch (err) {
    console.warn(`[ComicService] Detail fetch error for ${slug}:`, err);
    return getComicBySlug(slug) || null;
  }
}

/**
 * Fetch a specific chapter with images directly from comics_chapters.json (?t=Date.now()).
 */
export async function fetchLiveComicChapter(
  slug: string,
  chapterNum: number | string,
  comicHint?: ComicItem
): Promise<{ comic: ComicItem; chapter: ComicChapter | null; foundComic: boolean } | null> {
  const parsed = typeof chapterNum === 'number' ? chapterNum : parseFloat(String(chapterNum));
  const num = Number.isFinite(parsed) ? parsed : 1;

  let baseComic: ComicItem | null = comicHint || getComicBySlug(slug) || null;
  if (!baseComic) {
    baseComic = await fetchLiveComicDetail(slug);
  }

  const remoteData = await fetchRemoteComicsChaptersData();
  const matchTarget: ComicMatchTarget = baseComic
    ? {
        stt: baseComic.stt,
        ten_truyen: baseComic.ten_truyen || baseComic.title,
        title: baseComic.title,
        slug: baseComic.slug || slug,
        linkNguonCao: baseComic.linkNguonCao || baseComic.link_nguon_cao,
      }
    : { slug };

  const matched = matchRemoteComicRecord(remoteData, matchTarget);
  const chapters = matched ? mapRemoteChaptersToComicChapters(slug, matched.record) : [];

  const comic: ComicItem = baseComic
    ? {
        ...baseComic,
        stt: baseComic.stt ?? matched?.sttKey,
        chapters,
        totalChapters: chapters.length,
        latestChapter:
          chapters.length > 0
            ? chapters[chapters.length - 1].title
            : baseComic.latestChapter,
      }
    : {
        id: `remote-comic-${matched?.sttKey || slug}`,
        stt: matched?.sttKey,
        title: matched?.record.ten_truyen || slug,
        ten_truyen: matched?.record.ten_truyen || slug,
        slug,
        cover: '',
        author: 'Đang cập nhật',
        totalChapters: chapters.length,
        latestChapter: chapters.length > 0 ? chapters[chapters.length - 1].title : 'Đang cập nhật',
        status: 'ongoing',
        genres: ['Đam Mỹ'],
        synopsis: '',
        views: 0,
        rating: 5,
        updatedAt: 'Hôm nay',
        chapters,
      };

  const existingIndex = cachedLiveComics.findIndex((c) => c.slug === slug);
  if (existingIndex !== -1) {
    cachedLiveComics[existingIndex] = comic;
  }

  const matchedChapter =
    chapters.find((ch) => ch.chapterNumber === num) ||
    (num < 0 && chapters.length > 0 ? chapters[0] : null);

  return {
    comic,
    chapter: matchedChapter,
    foundComic: Boolean(matched),
  };
}

export function getAllComics(): ComicItem[] {
  return cachedLiveComics;
}

export function getFeaturedComics(): ComicItem[] {
  return cachedLiveComics.slice(0, 8);
}

export function getComicBySlug(slug: string): ComicItem | undefined {
  const target = (slug || '').trim().toLowerCase();
  return cachedLiveComics.find(
    (c) =>
      c.slug === target ||
      slugifyVietnamese(c.ten_truyen || c.title) === target
  );
}

export function getComicChapter(
  slug: string,
  chapterNum: number
): { comic: ComicItem; chapter: ComicChapter } | null {
  const comic = getComicBySlug(slug);
  if (!comic || !comic.chapters || comic.chapters.length === 0) return null;
  const chapter =
    comic.chapters.find((ch) => ch.chapterNumber === chapterNum) || comic.chapters[0];
  return { comic, chapter };
}

export function getComicsByGenre(genreSlug: string): ComicItem[] {
  const slugClean = genreSlug.toLowerCase().trim();
  return cachedLiveComics.filter((comic) =>
    comic.genres.some((g) => {
      const gClean = g.toLowerCase().replace(/[^a-z0-9]/g, '-');
      return gClean.includes(slugClean) || slugClean.includes(gClean);
    })
  );
}

export function searchComics(query: string): ComicItem[] {
  const q = query.toLowerCase().trim();
  return cachedLiveComics.filter(
    (c) =>
      c.title.toLowerCase().includes(q) ||
      c.author.toLowerCase().includes(q) ||
      c.synopsis.toLowerCase().includes(q) ||
      c.genres.some((g) => g.toLowerCase().includes(q))
  );
}
