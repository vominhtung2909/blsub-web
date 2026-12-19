import { NovelItem, NovelChapter } from '../types/novel';
import {
  BASE_API_URL,
  fetchApiStories,
  mapApiStoryToNovel,
} from './blApiService';
import { fetchNovelsFromGoogleSheet } from './sheetStoriesService';
import { slugifyVietnamese } from './sheetService';
import { sortStoriesByLatestUpdated } from '../utils/storyHelpers';

export { BASE_API_URL };

// Fixed remote data source for novel chapters (works directly on GitHub Pages)
export const NOVELS_CHAPTERS_JSON_URL =
  'https://raw.githubusercontent.com/vominhtung2909/truyen-data/main/novels_chapters.json';

export interface RemoteNovelChapterRaw {
  title?: string;
  content?: string;
}

export interface RemoteNovelRecord {
  ten_truyen?: string;
  url?: string;
  chapters?: RemoteNovelChapterRaw[];
}

export type RemoteNovelsChaptersData = Record<string, RemoteNovelRecord>;

export interface NovelMatchTarget {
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
  chapters: NovelChapter[];
}

// Empty array for backward compatibility
export const NOVELS_DATABASE: NovelItem[] = [];

// In-memory cache of live novel catalog metadata
let cachedLiveNovels: NovelItem[] = [];
let isFetchingLiveNovels = false;
let liveNovelsPromise: Promise<NovelItem[]> | null = null;

// In-flight deduplication only (cleared immediately on settle so every new call uses fresh ?t=Date.now())
let inFlightNovelsJsonPromise: Promise<RemoteNovelsChaptersData> | null = null;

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
 * Always fetch the latest novels_chapters.json directly from GitHub raw URL
 * with ?t=${Date.now()} to bypass browser/CDN caching.
 */
export async function fetchRemoteNovelsChaptersData(): Promise<RemoteNovelsChaptersData> {
  if (inFlightNovelsJsonPromise) {
    return inFlightNovelsJsonPromise;
  }

  const requestUrl = `${NOVELS_CHAPTERS_JSON_URL}?_t=${Date.now()}`;

  inFlightNovelsJsonPromise = (async () => {
    const res = await fetch(requestUrl, { cache: 'no-store' });
    if (res.status === 404) {
      return {};
    }
    if (!res.ok) {
      throw new Error(`Không thể tải dữ liệu chương tiểu thuyết (HTTP ${res.status})`);
    }
    const text = await res.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as RemoteNovelsChaptersData;
  })().finally(() => {
    inFlightNovelsJsonPromise = null;
  });

  return inFlightNovelsJsonPromise;
}

/**
 * Match a selected novel in novels_chapters.json by `stt` first,
 * then fallback to `ten_truyen` / `title`, Vietnamese slug, or source URL.
 */
export function matchRemoteNovelRecord(
  data: RemoteNovelsChaptersData,
  target: NovelMatchTarget
): { sttKey: string; record: RemoteNovelRecord } | null {
  if (!data || typeof data !== 'object') return null;

  // 1. Primary match: exact `stt` key (e.g., "1", "2", "3")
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

  const entries = Object.entries(data);

  // 2. Fallback match: `ten_truyen` or `title`
  const targetTitles = [target.ten_truyen, target.title]
    .map((t) => normalizeMatchText(t))
    .filter(Boolean);

  if (targetTitles.length > 0) {
    for (const [sttKey, record] of entries) {
      const recTitle = normalizeMatchText(record?.ten_truyen);
      if (recTitle && targetTitles.includes(recTitle)) {
        return { sttKey, record };
      }
    }
  }

  // 3. Fallback match: slugified `ten_truyen` vs `slug`
  const targetSlugs = [
    target.slug,
    target.ten_truyen ? slugifyVietnamese(target.ten_truyen) : '',
    target.title ? slugifyVietnamese(target.title) : '',
  ]
    .map((s) => String(s || '').trim().toLowerCase())
    .filter(Boolean);

  if (targetSlugs.length > 0) {
    for (const [sttKey, record] of entries) {
      const recSlug = record?.ten_truyen
        ? slugifyVietnamese(record.ten_truyen).toLowerCase()
        : '';
      if (recSlug && targetSlugs.includes(recSlug)) {
        return { sttKey, record };
      }
    }
  }

  // 4. Fallback match: source URL
  const targetUrl = normalizeUrl(target.linkNguonCao || target.link_nguon_cao);
  if (targetUrl) {
    for (const [sttKey, record] of entries) {
      if (record?.url && normalizeUrl(record.url) === targetUrl) {
        return { sttKey, record };
      }
    }
  }

  return null;
}

/**
 * Map raw chapters from novels_chapters.json into NovelChapter[].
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

    return {
      id: `${slug}-chuong-${chapterNumber}`,
      chapterNumber,
      title,
      content,
      words,
      releasedAt: words > 0 ? 'Mới cập nhật' : 'Chưa có nội dung',
    };
  });
}

/**
 * Fetch fresh chapters for a specific novel directly from remote GitHub JSON.
 */
export async function fetchNovelChaptersFromRemote(
  target: NovelMatchTarget & { slug: string }
): Promise<RemoteNovelChaptersResult> {
  const data = await fetchRemoteNovelsChaptersData();
  const matched = matchRemoteNovelRecord(data, target);

  if (!matched) {
    return {
      found: false,
      chapters: [],
    };
  }

  const chapters = mapRemoteChaptersToNovelChapters(target.slug, matched.record);

  return {
    found: true,
    sttKey: matched.sttKey,
    tenTruyen: matched.record.ten_truyen,
    url: matched.record.url,
    chapters,
  };
}

function formatTotalWordCount(chapters: NovelChapter[], fallback: string): string {
  const totalWords = chapters.reduce((acc, ch) => acc + (ch.words || 0), 0);
  if (totalWords <= 0) return fallback;
  return `${totalWords.toLocaleString('vi-VN')} chữ`;
}

/**
 * Apply remote chapters from novels_chapters.json onto a NovelItem.
 */
function applyRemoteChaptersToNovel(
  novel: NovelItem,
  remoteData: RemoteNovelsChaptersData | null
): NovelItem {
  if (!remoteData) {
    return {
      ...novel,
      chapters: novel.chapters || [],
    };
  }

  const matched = matchRemoteNovelRecord(remoteData, novel);
  if (!matched) {
    return {
      ...novel,
      chapters: [],
      totalChapters: 0,
      latestChapter: novel.status === 'completed' ? 'Full' : 'Đang cập nhật',
    };
  }

  const chapters = mapRemoteChaptersToNovelChapters(novel.slug, matched.record);
  const latestTitle =
    chapters.length > 0
      ? chapters[chapters.length - 1].title
      : novel.status === 'completed'
      ? 'Full'
      : 'Đang cập nhật';

  return {
    ...novel,
    stt: novel.stt ?? matched.sttKey,
    chapters,
    totalChapters: chapters.length,
    latestChapter: latestTitle,
    wordCount: formatTotalWordCount(chapters, novel.wordCount),
  };
}

/**
 * Fetch all novels from Google Sheet TieuThuyet and enrich their chapter lists
 * strictly from the remote GitHub novels_chapters.json.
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
      const [sheetNovels, remoteChaptersData] = await Promise.all([
        fetchNovelsFromGoogleSheet(forceRefresh).catch((e) => {
          console.warn('[NovelService] Google Sheet novels load error:', e);
          return [] as NovelItem[];
        }),
        fetchRemoteNovelsChaptersData().catch((e) => {
          console.warn('[NovelService] Remote novels_chapters.json load error:', e);
          return null;
        }),
      ]);

      // Ưu tiên tuyệt đối dữ liệu từ tab TieuThuyet trên Google Sheet
      const mergedMap = new Map<string, NovelItem>();

      if (sheetNovels.length > 0) {
        for (const item of sheetNovels) {
          mergedMap.set(item.slug, applyRemoteChaptersToNovel(item, remoteChaptersData));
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
            mergedMap.set(mapped.slug, applyRemoteChaptersToNovel(mapped, remoteChaptersData));
          }
        }
      }

      cachedLiveNovels = sortStoriesByLatestUpdated(Array.from(mergedMap.values()));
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
 * Fetch full novel metadata and latest chapters list from novels_chapters.json.
 */
export async function fetchLiveNovelDetail(slug: string): Promise<NovelItem | null> {
  try {
    if (cachedLiveNovels.length === 0) {
      await fetchLiveNovels();
    }

    const localItem = cachedLiveNovels.find((n) => n.slug === slug);
    const remoteData = await fetchRemoteNovelsChaptersData().catch((err) => {
      console.warn('[NovelService] Failed to fetch remote novels JSON:', err);
      return null;
    });

    if (localItem) {
      const updated = applyRemoteChaptersToNovel(localItem, remoteData);
      const existingIndex = cachedLiveNovels.findIndex((n) => n.slug === slug);
      if (existingIndex !== -1) {
        cachedLiveNovels[existingIndex] = updated;
      }
      return updated;
    }

    // Fallback: if novel isn't in Google Sheet yet, try matching directly from novels_chapters.json by slug
    if (remoteData) {
      const matched = matchRemoteNovelRecord(remoteData, { slug });
      if (matched) {
        const chapters = mapRemoteChaptersToNovelChapters(slug, matched.record);
        const title = matched.record.ten_truyen || `Tiểu Thuyết #${matched.sttKey}`;
        const created: NovelItem = {
          id: `remote-novel-${matched.sttKey}-${slug}`,
          stt: matched.sttKey,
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
          linkNguonCao: matched.record.url,
          updatedAt: 'Hôm nay',
          chapters,
        };
        cachedLiveNovels.push(created);
        return created;
      }
    }

    return null;
  } catch (err) {
    console.error(`[NovelService] Failed to fetch live detail for ${slug}:`, err);
    return getNovelBySlug(slug) || null;
  }
}

/**
 * Fetch a specific novel chapter with HTML content directly from novels_chapters.json (?t=Date.now()).
 */
export async function fetchLiveNovelChapter(
  slug: string,
  chapterNum: number | string,
  novelHint?: NovelItem
): Promise<{ novel: NovelItem; chapter: NovelChapter | null; foundNovel: boolean } | null> {
  const parsed = typeof chapterNum === 'number' ? chapterNum : parseInt(String(chapterNum), 10);
  const num = Number.isNaN(parsed) ? 1 : parsed;

  let baseNovel: NovelItem | null = novelHint || getNovelBySlug(slug) || null;
  if (!baseNovel) {
    baseNovel = await fetchLiveNovelDetail(slug);
  }

  const remoteData = await fetchRemoteNovelsChaptersData();
  const matchTarget: NovelMatchTarget = baseNovel
    ? {
        stt: baseNovel.stt,
        ten_truyen: baseNovel.ten_truyen || baseNovel.title,
        title: baseNovel.title,
        slug: baseNovel.slug || slug,
        linkNguonCao: baseNovel.linkNguonCao || baseNovel.link_nguon_cao,
      }
    : { slug };

  const matched = matchRemoteNovelRecord(remoteData, matchTarget);
  const chapters = matched ? mapRemoteChaptersToNovelChapters(slug, matched.record) : [];

  const novel: NovelItem = baseNovel
    ? {
        ...baseNovel,
        stt: baseNovel.stt ?? matched?.sttKey,
        chapters,
        totalChapters: chapters.length,
        latestChapter:
          chapters.length > 0
            ? chapters[chapters.length - 1].title
            : baseNovel.latestChapter,
        wordCount: formatTotalWordCount(chapters, baseNovel.wordCount),
      }
    : {
        id: `remote-novel-${matched?.sttKey || slug}`,
        stt: matched?.sttKey,
        title: matched?.record.ten_truyen || slug,
        ten_truyen: matched?.record.ten_truyen || slug,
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
        updatedAt: 'Hôm nay',
        chapters,
      };

  const existingIndex = cachedLiveNovels.findIndex((n) => n.slug === slug);
  if (existingIndex !== -1) {
    cachedLiveNovels[existingIndex] = novel;
  }

  const matchedChapter =
    chapters.find((ch) => ch.chapterNumber === num) ||
    (num <= 0 && chapters.length > 0 ? chapters[0] : null);

  return {
    novel,
    chapter: matchedChapter,
    foundNovel: Boolean(matched),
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
