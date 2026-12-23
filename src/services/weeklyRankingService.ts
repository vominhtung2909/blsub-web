import { getAllBLMovies } from './api';
import { getAllComics, fetchLiveComics } from './comicService';
import { getAllNovels, fetchLiveNovels } from './novelService';
import { normalizeImageUrl } from './imageUtils';
import { toSlug } from '../utils/slug';
import { API_URL, isAppsScriptApiConfigured } from '../config/appsScriptApi';

export { API_URL };

export type RankingContentType = 'movie' | 'comic' | 'novel';

export interface WeeklyTopItem {
  rank: number;
  itemSlug: string;
  title: string;
  cover: string;
  views: number;
  subtitle?: string;
}

export interface WeeklyTopResponse {
  items: WeeklyTopItem[];
  source: 'api' | 'fallback';
}

interface CatalogEntry {
  slug: string;
  title: string;
  cover: string;
  views: number;
  subtitle?: string;
}

const SESSION_VIEW_PREFIX = 'blsub_viewed_v1';
const TOP_CACHE_TTL_MS = 5 * 60 * 1000; // 5 phút
const topCache = new Map<RankingContentType, { timestamp: number; data: WeeklyTopResponse }>();

function isConfiguredApiUrl(url: string): boolean {
  return isAppsScriptApiConfigured(url);
}

function formatSlugAsTitle(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getFallbackCover(contentType: RankingContentType): string {
  if (contentType === 'comic') return 'https://placehold.co/240x320/090d24/38bdf8?text=BLSUB+Comic';
  if (contentType === 'novel') return 'https://placehold.co/240x320/090d24/f472b6?text=BLSUB+Novel';
  return 'https://placehold.co/240x320/090d24/a78bfa?text=BLSUB+Phim';
}

/**
 * 1. Tự động cộng 1 lượt xem (POST)
 * Dùng sessionStorage để mỗi phiên truy cập chỉ cộng 1 view cho 1 tác phẩm (chống F5 spam).
 */
export function trackContentView(contentType: RankingContentType, itemSlug: string): void {
  const cleanSlug = String(itemSlug || '').trim();
  if (!cleanSlug) return;

  const sessionKey = `${SESSION_VIEW_PREFIX}_${contentType}_${toSlug(cleanSlug) || cleanSlug}`;

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (window.sessionStorage.getItem(sessionKey) === '1') {
        return;
      }
      window.sessionStorage.setItem(sessionKey, '1');
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }

  if (!isConfiguredApiUrl(API_URL)) {
    return;
  }

  fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'view',
      contentType,
      itemSlug: cleanSlug,
    }),
  }).catch((err) => {
    console.warn(`[WeeklyRanking] Không thể gửi lượt xem (${contentType}/${cleanSlug}):`, err);
  });
}

async function loadCatalogEntries(contentType: RankingContentType): Promise<CatalogEntry[]> {
  try {
    if (contentType === 'movie') {
      const movies = await getAllBLMovies();
      return movies.map((m) => ({
        slug: m.slug,
        title: (m.ten_viet || m.name || formatSlugAsTitle(m.slug)).trim(),
        cover: normalizeImageUrl(m.anh_bia || m.poster_url || m.thumb_url),
        views: Number(m.views || 0) || 0,
        subtitle: (m.ten_tieng_anh || m.ten_goc || m.original_name || '').trim() || undefined,
      }));
    }

    if (contentType === 'comic') {
      const liveComics = await fetchLiveComics().catch(() => []);
      const comics = liveComics.length > 0 ? liveComics : getAllComics();
      return comics.map((c) => ({
        slug: c.slug,
        title: (c.ten_truyen || c.title || formatSlugAsTitle(c.slug)).trim(),
        cover: normalizeImageUrl(c.anh_bia || c.cover),
        views: Number(c.views || 0) || 0,
        subtitle: (c.tac_gia || c.author || '').trim() || undefined,
      }));
    }

    const liveNovels = await fetchLiveNovels().catch(() => []);
    const novels = liveNovels.length > 0 ? liveNovels : getAllNovels();
    return novels.map((n) => ({
      slug: n.slug,
      title: (n.ten_truyen || n.title || formatSlugAsTitle(n.slug)).trim(),
      cover: normalizeImageUrl(n.anh_bia || n.cover),
      views: Number(n.views || 0) || 0,
      subtitle: (n.tac_gia || n.author || '').trim() || undefined,
    }));
  } catch {
    return [];
  }
}

/**
 * 2. Lấy Bảng xếp hạng Top 10 Tuần (GET)
 * Gọi GET ${API_URL}?action=top&contentType=${contentType} và đối chiếu thêm ảnh bìa/tên từ kho dữ liệu.
 */
export async function fetchWeeklyTop10(
  contentType: RankingContentType,
  forceRefresh = false
): Promise<WeeklyTopResponse> {
  const cached = topCache.get(contentType);
  if (!forceRefresh && cached && Date.now() - cached.timestamp < TOP_CACHE_TTL_MS) {
    return cached.data;
  }

  const catalog = await loadCatalogEntries(contentType);
  const catalogBySlug = new Map<string, CatalogEntry>();
  for (const entry of catalog) {
    catalogBySlug.set(entry.slug.toLowerCase(), entry);
    const normalizedSlug = toSlug(entry.slug);
    if (normalizedSlug) catalogBySlug.set(normalizedSlug, entry);
    const titleSlug = toSlug(entry.title);
    if (titleSlug && !catalogBySlug.has(titleSlug)) {
      catalogBySlug.set(titleSlug, entry);
    }
  }

  if (isConfiguredApiUrl(API_URL)) {
    try {
      const separator = API_URL.includes('?') ? '&' : '?';
      const endpoint = `${API_URL}${separator}action=top&contentType=${encodeURIComponent(contentType)}`;
      const res = await fetch(endpoint, { method: 'GET' });
      if (res.ok) {
        const data = await res.json();
        const rawList: any[] = Array.isArray(data?.top)
          ? data.top
          : Array.isArray(data?.data?.top)
          ? data.data.top
          : Array.isArray(data)
          ? data
          : [];

        const mapped: WeeklyTopItem[] = rawList
          .slice(0, 10)
          .map((raw, idx) => {
            const rawSlug = String(
              raw?.itemSlug ?? raw?.item_slug ?? raw?.slug ?? raw?.id ?? ''
            ).trim();
            if (!rawSlug) return null;

            const matched =
              catalogBySlug.get(rawSlug.toLowerCase()) ||
              catalogBySlug.get(toSlug(rawSlug));

            const rawViews = Number(
              raw?.views ?? raw?.weeklyViews ?? raw?.weekly_views ?? raw?.view ?? raw?.count ?? 0
            );

            return {
              rank: Number(raw?.rank) || idx + 1,
              itemSlug: matched?.slug || rawSlug,
              title: String(raw?.title ?? raw?.name ?? matched?.title ?? formatSlugAsTitle(rawSlug)).trim(),
              cover:
                normalizeImageUrl(raw?.cover || raw?.poster_url || raw?.thumb_url) ||
                matched?.cover ||
                getFallbackCover(contentType),
              views: Number.isFinite(rawViews) ? rawViews : 0,
              subtitle: matched?.subtitle,
            } as WeeklyTopItem;
          })
          .filter((item): item is WeeklyTopItem => Boolean(item));

        if (mapped.length > 0) {
          const result: WeeklyTopResponse = { items: mapped, source: 'api' };
          topCache.set(contentType, { timestamp: Date.now(), data: result });
          return result;
        }
      }
    } catch (err) {
      console.warn(`[WeeklyRanking] Không thể tải Top 10 Tuần từ API (${contentType}):`, err);
    }
  }

  // Fallback tự động từ kho dữ liệu hiện có khi chưa dán API_URL hoặc bảng tuần chưa có dữ liệu
  const fallbackItems: WeeklyTopItem[] = [...catalog]
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)
    .map((entry, idx) => ({
      rank: idx + 1,
      itemSlug: entry.slug,
      title: entry.title,
      cover: entry.cover || getFallbackCover(contentType),
      views: entry.views,
      subtitle: entry.subtitle,
    }));

  const fallbackResult: WeeklyTopResponse = { items: fallbackItems, source: 'fallback' };
  if (fallbackItems.length > 0) {
    topCache.set(contentType, { timestamp: Date.now(), data: fallbackResult });
  }
  return fallbackResult;
}

/**
 * Lấy đúng Top 10 tác phẩm (đầy đủ thông tin từ kho dữ liệu) theo thứ tự Bảng xếp hạng Top 10 Tuần từ Google Sheet API
 * để hiển thị trực tiếp trên Hero Banner của Phim, Truyện tranh và Tiểu thuyết.
 */
export async function resolveWeeklyTop10ForHero<
  T extends { slug: string; views?: number | string }
>(contentType: RankingContentType, catalog: T[]): Promise<T[]> {
  if (!catalog || catalog.length === 0) return [];

  const bySlug = new Map<string, T>();
  for (const item of catalog) {
    if (!item?.slug) continue;
    bySlug.set(item.slug.toLowerCase(), item);
    const normalized = toSlug(item.slug);
    if (normalized) bySlug.set(normalized, item);
  }

  try {
    const res = await fetchWeeklyTop10(contentType);
    const ordered: T[] = [];
    const seen = new Set<string>();

    for (const topItem of res.items) {
      const matched =
        bySlug.get(topItem.itemSlug.toLowerCase()) ||
        bySlug.get(toSlug(topItem.itemSlug));
      if (matched && !seen.has(matched.slug)) {
        seen.add(matched.slug);
        ordered.push({
          ...matched,
          views: topItem.views > 0 ? topItem.views : matched.views,
        });
      }
      if (ordered.length >= 10) break;
    }

    // Nếu bảng xếp hạng tuần chưa đủ 10 mục, bổ sung thêm các tác phẩm nhiều lượt xem nhất từ Sheet
    if (ordered.length < 10) {
      const rest = [...catalog]
        .filter((item) => item?.slug && !seen.has(item.slug))
        .sort((a, b) => (Number(b.views || 0) || 0) - (Number(a.views || 0) || 0));
      for (const item of rest) {
        ordered.push(item);
        if (ordered.length >= 10) break;
      }
    }

    if (ordered.length > 0) {
      return ordered.slice(0, 10);
    }
  } catch (err) {
    console.warn(`[WeeklyRanking] Fallback Hero Top 10 (${contentType}):`, err);
  }

  return [...catalog]
    .sort((a, b) => (Number(b.views || 0) || 0) - (Number(a.views || 0) || 0))
    .slice(0, 10);
}
