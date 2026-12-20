import { getAllBLMovies } from './api';
import { getAllComics, fetchLiveComics } from './comicService';
import { getAllNovels, fetchLiveNovels } from './novelService';
import { normalizeImageUrl } from './imageUtils';
import {
  API_URL,
  AppsScriptViewType,
  sendViewTrackingPing,
} from '../config/appsScriptApi';

export { API_URL };

export type RankingContentType = 'movie' | 'comic' | 'novel';
export type ViewsMetricKey = 'views_last_week' | 'views_week' | 'views';

export interface ViewCountFields {
  views?: number | string;
  views_week?: number | string;
  views_last_week?: number | string;
  display_views?: number;
  stt?: string | number;
}

export interface WeeklyTopItem {
  rank: number;
  itemSlug: string;
  title: string;
  cover: string;
  views: number;
  viewsMetric: ViewsMetricKey;
  subtitle?: string;
}

export interface WeeklyTopResponse {
  items: WeeklyTopItem[];
  source: 'sheet';
  viewsMetric: ViewsMetricKey;
}

interface CatalogEntry extends ViewCountFields {
  slug: string;
  title: string;
  cover: string;
  subtitle?: string;
}

const CONTENT_TYPE_TO_API_TYPE: Record<RankingContentType, AppsScriptViewType> = {
  movie: 'phim',
  comic: 'truyen',
  novel: 'tieuthuyet',
};

const TOP_CACHE_TTL_MS = 5 * 60 * 1000; // 5 phút
const topCache = new Map<RankingContentType, { timestamp: number; data: WeeklyTopResponse }>();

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

export function toViewNumber(val: number | string | undefined | null): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  }
  const digits = String(val ?? '').replace(/[^0-9]/g, '');
  if (!digits) return 0;
  const parsed = parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function formatViewCount(val: number | string | undefined | null): string {
  const num = toViewNumber(val);
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(num >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  }
  return num.toLocaleString('vi-VN');
}

/**
 * Chọn cột lượt xem dùng để xếp Top 10 & Hero:
 * 1. Nếu có ít nhất 1 mục có views_last_week > 0 -> dùng 'views_last_week'
 * 2. Ngược lại, nếu có ít nhất 1 mục có views_week > 0 -> dùng 'views_week'
 * 3. Ngược lại -> fallback sang 'views' (tổng lượt xem tích lũy)
 */
export function resolveActiveViewsMetric(items: ViewCountFields[]): ViewsMetricKey {
  if (items.some((item) => toViewNumber(item?.views_last_week) > 0)) {
    return 'views_last_week';
  }
  if (items.some((item) => toViewNumber(item?.views_week) > 0)) {
    return 'views_week';
  }
  return 'views';
}

export function getItemViewsByMetric(item: ViewCountFields, metric: ViewsMetricKey): number {
  if (metric === 'views_last_week') return toViewNumber(item?.views_last_week);
  if (metric === 'views_week') return toViewNumber(item?.views_week);
  return toViewNumber(item?.views);
}

/**
 * Sắp xếp toàn bộ danh sách theo cột view đang active (views_last_week -> views_week -> views)
 * và gắn thêm trường display_views mà KHÔNG ghi đè cột tổng views gốc.
 */
export function sortByActiveWeeklyViews<T extends ViewCountFields>(
  items: T[]
): { items: (T & { display_views: number })[]; metric: ViewsMetricKey } {
  if (!items || items.length === 0) {
    return { items: [], metric: 'views' };
  }

  const metric = resolveActiveViewsMetric(items);
  const sorted = [...items]
    .sort((a, b) => {
      const primaryDiff = getItemViewsByMetric(b, metric) - getItemViewsByMetric(a, metric);
      if (primaryDiff !== 0) return primaryDiff;

      const weekDiff = toViewNumber(b.views_week) - toViewNumber(a.views_week);
      if (weekDiff !== 0) return weekDiff;

      const totalDiff = toViewNumber(b.views) - toViewNumber(a.views);
      if (totalDiff !== 0) return totalDiff;

      const sttA = parseInt(String(a.stt ?? 0), 10) || 0;
      const sttB = parseInt(String(b.stt ?? 0), 10) || 0;
      return sttB - sttA;
    })
    .map((item) => ({
      ...item,
      display_views: getItemViewsByMetric(item, metric),
    }));

  return { items: sorted, metric };
}

/**
 * Lấy Top 10 tác phẩm xếp theo views_last_week -> views_week -> views kèm display_views.
 */
export function rankTop10ByWeeklyViews<T extends ViewCountFields>(items: T[]): T[] {
  return sortByActiveWeeklyViews(items).items.slice(0, 10);
}

/**
 * Tự động ghi lượt xem về Google Sheet (GET mode: 'no-cors'):
 * ${API_URL}?action=view&type={phim|truyen|tieuthuyet}&stt={stt}
 * Dùng sessionStorage key `viewed_{type}_{stt}` để chống F5 spam.
 */
export function trackContentView(
  contentType: RankingContentType,
  _itemSlug: string,
  stt?: string | number | null
): void {
  const apiType = CONTENT_TYPE_TO_API_TYPE[contentType];
  sendViewTrackingPing(apiType, stt);
}

async function loadCatalogEntries(contentType: RankingContentType): Promise<CatalogEntry[]> {
  try {
    if (contentType === 'movie') {
      const movies = await getAllBLMovies();
      return movies.map((m) => ({
        slug: m.slug,
        stt: m.stt,
        title: (m.ten_viet || m.name || formatSlugAsTitle(m.slug)).trim(),
        cover: normalizeImageUrl(m.anh_bia || m.poster_url || m.thumb_url),
        views: m.views,
        views_week: m.views_week,
        views_last_week: m.views_last_week,
        subtitle: (m.ten_tieng_anh || m.ten_goc || m.original_name || '').trim() || undefined,
      }));
    }

    if (contentType === 'comic') {
      const liveComics = await fetchLiveComics().catch(() => []);
      const comics = liveComics.length > 0 ? liveComics : getAllComics();
      return comics.map((c) => ({
        slug: c.slug,
        stt: c.stt,
        title: (c.ten_truyen || c.title || formatSlugAsTitle(c.slug)).trim(),
        cover: normalizeImageUrl(c.anh_bia || c.cover),
        views: c.views,
        views_week: c.views_week,
        views_last_week: c.views_last_week,
        subtitle: (c.tac_gia || c.author || '').trim() || undefined,
      }));
    }

    const liveNovels = await fetchLiveNovels().catch(() => []);
    const novels = liveNovels.length > 0 ? liveNovels : getAllNovels();
    return novels.map((n) => ({
      slug: n.slug,
      stt: n.stt,
      title: (n.ten_truyen || n.title || formatSlugAsTitle(n.slug)).trim(),
      cover: normalizeImageUrl(n.anh_bia || n.cover),
      views: n.views,
      views_week: n.views_week,
      views_last_week: n.views_last_week,
      subtitle: (n.tac_gia || n.author || '').trim() || undefined,
    }));
  } catch {
    return [];
  }
}

/**
 * Lấy Bảng xếp hạng Top 10 từ dữ liệu Google Sheet (views_last_week -> views_week -> views).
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
  const { items: sorted, metric } = sortByActiveWeeklyViews(catalog);
  const items: WeeklyTopItem[] = sorted.slice(0, 10).map((entry, idx) => ({
    rank: idx + 1,
    itemSlug: entry.slug,
    title: entry.title,
    cover: entry.cover || getFallbackCover(contentType),
    views: entry.display_views,
    viewsMetric: metric,
    subtitle: entry.subtitle,
  }));

  const result: WeeklyTopResponse = { items, source: 'sheet', viewsMetric: metric };
  if (items.length > 0) {
    topCache.set(contentType, { timestamp: Date.now(), data: result });
  }
  return result;
}

/**
 * Lấy đúng Top 10 tác phẩm (đầy đủ thông tin từ kho dữ liệu) sắp xếp theo
 * views_last_week -> views_week -> views để hiển thị trên Hero Banner.
 */
export async function resolveWeeklyTop10ForHero<T extends { slug: string } & ViewCountFields>(
  _contentType: RankingContentType,
  catalog: T[]
): Promise<T[]> {
  if (!catalog || catalog.length === 0) return [];
  return rankTop10ByWeeklyViews(catalog);
}
