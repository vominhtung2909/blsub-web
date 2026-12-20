import Papa from 'papaparse';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import { slugifyVietnamese } from './sheetService';
import { toStorySlug } from '../utils/slug';
import { normalizeImageUrl } from './imageUtils';

// Published Google Sheet Tab CSV URLs
export const SHEET_TRUYEN_TRANH_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGo-5Icf_04efclMe9DXReh3AXZo_eTzo8ksVpCIM6K4F3Eor1Yga8wfrDKpa4p7y4oE6f2RUMfggr/pub?gid=2111833565&single=true&output=csv';

export const SHEET_TIEU_THUYET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGo-5Icf_04efclMe9DXReh3AXZo_eTzo8ksVpCIM6K4F3Eor1Yga8wfrDKpa4p7y4oE6f2RUMfggr/pub?gid=878582790&single=true&output=csv';

// Standard Filter Constants as requested
export const COMIC_COUNTRIES = [
  'Manhwa (Hàn Quốc)',
  'Manhua (Trung Quốc)',
  'Manga (Nhật Bản)',
  'Quốc Gia Khác',
] as const;

export const NOVEL_COUNTRIES = [
  'Hàn Quốc',
  'Trung Quốc',
  'Nhật Bản',
  'Việt Nam',
  'Quốc Gia Khác',
] as const;

// 1. CẬP NHẬT CHÍNH XÁC DANH SÁCH 14 THỂ LOẠI (Có "Tất Cả" ở đầu)
export const GENRES = [
  'Tất Cả',
  'Vườn Trường',
  'Cổ Trang',
  'Đô Thị',
  'Ngọt Sủng',
  'Ngược Tâm',
  'Xuyên Không',
  'Trọng Sinh',
  'Huyền Huyễn',
  'ABO',
  'Hắc Bang',
  'Trinh Thám',
  'Hài Hước',
  'Huyết Tộc',
  'Giam Cầm',
] as const;

export const SHEET_GENRES = GENRES;

export const SHEET_STATUSES = ['Đang phát', 'Hoàn tất'] as const;

/**
 * Cấu trúc 11 cột đồng bộ với Google Sheets:
 * A: stt, B: ten_truyen, C: anh_bia, D: tac_gia, E: the_loai,
 * F: quoc_gia, G: trang_thai, H: noi_dung, I: link_nguon_cao,
 * J: updated_at, K: views, L: views_week, M: views_last_week
 */
export interface SheetStoryRow {
  stt?: string;
  ten_truyen?: string;
  anh_bia?: string;
  tac_gia?: string;
  the_loai?: string;
  quoc_gia?: string;
  trang_thai?: string;
  noi_dung?: string;
  link_nguon_cao?: string;
  updated_at?: string;
  views?: string | number;
  views_week?: string | number;
  views_last_week?: string | number;
  // Cột SEO mở rộng (tùy chọn, không bắt buộc trong Sheet)
  mo_ta_seo?: string;
  tu_khoa?: string;
  faq?: string;
  canh_bao_18?: string;
}

// In-memory short caching only (F5 always fetches fresh Google Sheets CSV)
let cachedSheetComics: ComicItem[] | null = null;
let lastComicFetchTime = 0;
let inFlightComicsPromise: Promise<ComicItem[]> | null = null;
let cachedSheetNovels: NovelItem[] | null = null;
let lastNovelFetchTime = 0;
let inFlightNovelsPromise: Promise<NovelItem[]> | null = null;
const CACHE_TTL_MS = 5 * 1000; // 5 seconds in-memory dedup only

function cleanSheetValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  return String(value).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
}

function getRowField(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) {
      const cleaned = cleanSheetValue(row[key]);
      if (cleaned) return cleaned;
    }
    const lowerKey = key.toLowerCase().trim();
    for (const rowKey of Object.keys(row)) {
      if (cleanSheetValue(rowKey).toLowerCase() === lowerKey) {
        const cleaned = cleanSheetValue(row[rowKey]);
        if (cleaned) return cleaned;
      }
    }
  }
  return '';
}

function parseSheetViewCount(raw: string): number {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Robust CSV fetch helper with anti-cache &_t=${Date.now()}, cache: 'no-store', and CORS proxy fallbacks
 */
async function fetchSheetCsvText(sheetUrl: string): Promise<string> {
  const separator = sheetUrl.includes('?') ? '&' : '?';
  const bustUrl = `${sheetUrl}${separator}_t=${Date.now()}`;

  // Strategy 1: Direct fetch (anti-cache)
  try {
    const res = await fetch(bustUrl, {
      cache: 'no-store',
      headers: { Accept: 'text/csv,text/plain,*/*' },
    });
    if (res.ok) {
      const text = await res.text();
      if (text && text.length > 50 && text.includes(',')) {
        return text;
      }
    }
  } catch {
    // try proxy
  }

  // Strategy 2: corsproxy.io
  try {
    const proxyUrl1 = `https://corsproxy.io/?url=${encodeURIComponent(bustUrl)}`;
    const res1 = await fetch(proxyUrl1, { cache: 'no-store' });
    if (res1.ok) {
      const text = await res1.text();
      if (text && text.length > 50 && text.includes(',')) {
        return text;
      }
    }
  } catch {
    // try proxy 2
  }

  // Strategy 3: allorigins
  try {
    const proxyUrl2 = `https://api.allorigins.win/raw?url=${encodeURIComponent(bustUrl)}`;
    const res2 = await fetch(proxyUrl2, { cache: 'no-store' });
    if (res2.ok) {
      const text = await res2.text();
      if (text && text.length > 50 && text.includes(',')) {
        return text;
      }
    }
  } catch {
    // failed
  }

  throw new Error(`Unable to fetch Google Sheet CSV from: ${sheetUrl}`);
}

/**
 * Safely parse genres from Google Sheet the_loai column
 */
function parseSheetGenres(raw: string | undefined, defaultGenre = 'Đam Mỹ'): string[] {
  if (!raw || !raw.trim()) {
    return [defaultGenre];
  }
  const split = raw
    .split(/[,;|/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return split.length > 0 ? split : [defaultGenre];
}

/**
 * Map Google Sheet row from TruyenTranh tab to ComicItem
 * Supports 11 columns (A -> K) with automatic .trim() on all text fields & anh_bia URL
 */
export function mapSheetRowToComic(row: SheetStoryRow, index: number): ComicItem {
  const rawRow = row as unknown as Record<string, unknown>;
  const stt = getRowField(rawRow, ['stt', 'id']) || String(index + 1);
  const tenTruyen = getRowField(rawRow, ['ten_truyen', 'title', 'ten']);
  const title = tenTruyen || `Truyện Tranh #${stt}`;
  const slug = toStorySlug(title) || slugifyVietnamese(title) || `truyen-tranh-${stt}`;
  const tacGia = getRowField(rawRow, ['tac_gia', 'author']);
  const author = tacGia || 'Đang cập nhật';
  const quocGia = getRowField(rawRow, ['quoc_gia', 'country']);
  const country = quocGia || 'Manhua (Trung Quốc)';
  const trangThai = getRowField(rawRow, ['trang_thai', 'status']);
  const rawStatus = trangThai || 'Đang phát';
  const status: 'ongoing' | 'completed' =
    rawStatus.toLowerCase().includes('hoàn') || rawStatus.toLowerCase().includes('full')
      ? 'completed'
      : 'ongoing';

  const rawAnhBia = getRowField(rawRow, ['anh_bia', 'cover', 'poster', 'poster_url', 'thumb_url', 'image']);
  const cover = normalizeImageUrl(rawAnhBia);
  const noiDung = getRowField(rawRow, ['noi_dung', 'synopsis', 'description', 'mo_ta']);
  const synopsis =
    noiDung ||
    `Bộ truyện tranh đam mỹ "${title}" với nét vẽ sống động, nội dung kịch tính và bản dịch chất lượng cao trên BLSUB.top.`;
  const linkNguonCao = getRowField(rawRow, ['link_nguon_cao', 'url', 'link']);
  const rawTheLoai = getRowField(rawRow, ['the_loai', 'genres', 'genre']);
  const genres = parseSheetGenres(rawTheLoai, 'Đam Mỹ');

  // Parse real views, views_week, views_last_week from Sheet (default 0 when blank)
  const views = parseSheetViewCount(getRowField(rawRow, ['views', 'luot_xem']));
  const views_week = parseSheetViewCount(
    getRowField(rawRow, ['views_week', 'view_week', 'viewsWeek', 'luot_xem_tuan'])
  );
  const views_last_week = parseSheetViewCount(
    getRowField(rawRow, ['views_last_week', 'view_last_week', 'viewsLastWeek', 'luot_xem_tuan_truoc'])
  );

  // Parse updatedAt if provided in column J (keep empty if missing so real timestamps sort first)
  const updatedAt = getRowField(rawRow, ['updated_at', 'update_at', 'ngay_cap_nhat']);
  const moTaSeo = getRowField(rawRow, ['mo_ta_seo', 'seo_description', 'review_seo']);
  const tuKhoa = getRowField(rawRow, ['tu_khoa', 'keywords', 'seo_keywords']);
  const faq = getRowField(rawRow, ['faq', 'cau_hoi_thuong_gap']);
  const canhBao18 = getRowField(rawRow, ['canh_bao_18', 'age_rating', 'gioi_han_tuoi', 'nsfw']);
  const rating = 4.8 + ((index * 3) % 19) / 100;

  return {
    id: `sheet-comic-${stt}-${slug}`,
    stt,
    title,
    slug,
    cover,
    banner: cover,
    author,
    totalChapters: 0,
    latestChapter: status === 'completed' ? 'Full' : 'Đang cập nhật',
    status,
    rawStatus,
    genres,
    synopsis,
    views,
    views_week,
    views_last_week,
    rating,
    country,
    linkNguonCao,
    updatedAt,
    badge: status === 'completed' ? 'HOÀN TẤT' : 'ĐANG PHÁT',

    // Direct 11-column fields (all trimmed) + optional SEO columns
    ten_truyen: title,
    anh_bia: cover,
    tac_gia: author,
    the_loai: rawTheLoai || genres.join(', '),
    quoc_gia: country,
    trang_thai: rawStatus,
    noi_dung: synopsis,
    link_nguon_cao: linkNguonCao,
    updated_at: updatedAt,
    mo_ta_seo: moTaSeo || undefined,
    tu_khoa: tuKhoa || undefined,
    faq: faq || undefined,
    canh_bao_18: canhBao18 || undefined,
  };
}

/**
 * Map Google Sheet row from TieuThuyet tab to NovelItem
 * Supports 11 columns (A -> K) with automatic .trim() on all text fields & anh_bia URL
 */
export function mapSheetRowToNovel(row: SheetStoryRow, index: number): NovelItem {
  const rawRow = row as unknown as Record<string, unknown>;
  const stt = getRowField(rawRow, ['stt', 'id']) || String(index + 1);
  const tenTruyen = getRowField(rawRow, ['ten_truyen', 'title', 'ten']);
  const title = tenTruyen || `Tiểu Thuyết #${stt}`;
  const slug = toStorySlug(title) || slugifyVietnamese(title) || `tieu-thuyet-${stt}`;
  const tacGia = getRowField(rawRow, ['tac_gia', 'author']);
  const author = tacGia || 'Đang cập nhật';
  const quocGia = getRowField(rawRow, ['quoc_gia', 'country']);
  const country = quocGia || 'Trung Quốc';
  const trangThai = getRowField(rawRow, ['trang_thai', 'status']);
  const rawStatus = trangThai || 'Đang phát';
  const status: 'ongoing' | 'completed' =
    rawStatus.toLowerCase().includes('hoàn') || rawStatus.toLowerCase().includes('full')
      ? 'completed'
      : 'ongoing';

  const rawAnhBia = getRowField(rawRow, ['anh_bia', 'cover', 'poster', 'poster_url', 'thumb_url', 'image']);
  const cover = normalizeImageUrl(rawAnhBia);
  const noiDung = getRowField(rawRow, ['noi_dung', 'synopsis', 'description', 'mo_ta']);
  const synopsis =
    noiDung ||
    `Tác phẩm tiểu thuyết đam mỹ "${title}" được biên tập trọn bộ với văn phong trau chuốt, cảm xúc sâu lắng.`;
  const linkNguonCao = getRowField(rawRow, ['link_nguon_cao', 'url', 'link']);
  const rawTheLoai = getRowField(rawRow, ['the_loai', 'genres', 'genre']);
  const genres = parseSheetGenres(rawTheLoai, 'Đam Mỹ');

  // Parse real views, views_week, views_last_week from Sheet (default 0 when blank)
  const views = parseSheetViewCount(getRowField(rawRow, ['views', 'luot_xem']));
  const views_week = parseSheetViewCount(
    getRowField(rawRow, ['views_week', 'view_week', 'viewsWeek', 'luot_xem_tuan'])
  );
  const views_last_week = parseSheetViewCount(
    getRowField(rawRow, ['views_last_week', 'view_last_week', 'viewsLastWeek', 'luot_xem_tuan_truoc'])
  );

  const updatedAt = getRowField(rawRow, ['updated_at', 'update_at', 'ngay_cap_nhat']);
  const moTaSeo = getRowField(rawRow, ['mo_ta_seo', 'seo_description', 'review_seo']);
  const tuKhoa = getRowField(rawRow, ['tu_khoa', 'keywords', 'seo_keywords']);
  const faq = getRowField(rawRow, ['faq', 'cau_hoi_thuong_gap']);
  const canhBao18 = getRowField(rawRow, ['canh_bao_18', 'age_rating', 'gioi_han_tuoi', 'nsfw']);
  const rating = 4.85 + ((index * 5) % 14) / 100;

  // Extract first 2 sentences for romantic quote snippet
  const cleanSnippet =
    synopsis.split('\n')[0]?.slice(0, 120) ||
    'Dù sống hay chết, dẫu cách biệt hay sum vầy, cũng xin được cùng người hẹn ước.';

  return {
    id: `sheet-novel-${stt}-${slug}`,
    stt,
    title,
    slug,
    cover,
    banner: cover,
    author,
    totalChapters: 0,
    latestChapter: status === 'completed' ? 'Full' : 'Đang cập nhật',
    status,
    rawStatus,
    genres,
    quoteSnippet: cleanSnippet,
    synopsis,
    views,
    views_week,
    views_last_week,
    rating,
    wordCount: '120.000 chữ',
    country,
    linkNguonCao,
    updatedAt,
    badge: status === 'completed' ? 'HOÀN TẤT' : 'ĐANG PHÁT',

    // Direct 11-column fields (all trimmed) + optional SEO columns
    ten_truyen: title,
    anh_bia: cover,
    tac_gia: author,
    the_loai: rawTheLoai || genres.join(', '),
    quoc_gia: country,
    trang_thai: rawStatus,
    noi_dung: synopsis,
    link_nguon_cao: linkNguonCao,
    updated_at: updatedAt,
    mo_ta_seo: moTaSeo || undefined,
    tu_khoa: tuKhoa || undefined,
    faq: faq || undefined,
    canh_bao_18: canhBao18 || undefined,
  };
}

/**
 * Fetch TruyenTranh from Google Sheet (gid=2111833565) with anti-cache
 */
export async function fetchComicsFromGoogleSheet(forceRefresh = false): Promise<ComicItem[]> {
  const now = Date.now();
  if (!forceRefresh && cachedSheetComics && cachedSheetComics.length > 0 && now - lastComicFetchTime < CACHE_TTL_MS) {
    return cachedSheetComics;
  }

  if (inFlightComicsPromise) {
    return inFlightComicsPromise;
  }

  inFlightComicsPromise = (async () => {
    try {
      const csv = await fetchSheetCsvText(SHEET_TRUYEN_TRANH_CSV_URL);
      const parsed = Papa.parse<SheetStoryRow>(csv, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => cleanSheetValue(header),
        transform: (value) => (typeof value === 'string' ? cleanSheetValue(value) : value),
      });

      if (parsed.data && parsed.data.length > 0) {
        const validRows = parsed.data.filter((r) => {
          const raw = r as unknown as Record<string, unknown>;
          return Boolean(
            getRowField(raw, ['ten_truyen', 'title', 'ten']) ||
              getRowField(raw, ['link_nguon_cao', 'url', 'link'])
          );
        });

        const items = validRows.map((row, idx) => mapSheetRowToComic(row, idx));
        if (items.length > 0) {
          cachedSheetComics = items;
          lastComicFetchTime = Date.now();
          return items;
        }
      }
    } catch (err) {
      console.warn('[SheetStories] Could not load TruyenTranh from Google Sheet:', err);
    } finally {
      inFlightComicsPromise = null;
    }

    return cachedSheetComics || [];
  })();

  return inFlightComicsPromise;
}

/**
 * Fetch TieuThuyet from Google Sheet (gid=878582790) with anti-cache
 */
export async function fetchNovelsFromGoogleSheet(forceRefresh = false): Promise<NovelItem[]> {
  const now = Date.now();
  if (!forceRefresh && cachedSheetNovels && cachedSheetNovels.length > 0 && now - lastNovelFetchTime < CACHE_TTL_MS) {
    return cachedSheetNovels;
  }

  if (inFlightNovelsPromise) {
    return inFlightNovelsPromise;
  }

  inFlightNovelsPromise = (async () => {
    try {
      const csv = await fetchSheetCsvText(SHEET_TIEU_THUYET_CSV_URL);
      const parsed = Papa.parse<SheetStoryRow>(csv, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => cleanSheetValue(header),
        transform: (value) => (typeof value === 'string' ? cleanSheetValue(value) : value),
      });

      if (parsed.data && parsed.data.length > 0) {
        const validRows = parsed.data.filter((r) => {
          const raw = r as unknown as Record<string, unknown>;
          return Boolean(
            getRowField(raw, ['ten_truyen', 'title', 'ten']) ||
              getRowField(raw, ['link_nguon_cao', 'url', 'link'])
          );
        });

        const items = validRows.map((row, idx) => mapSheetRowToNovel(row, idx));
        if (items.length > 0) {
          cachedSheetNovels = items;
          lastNovelFetchTime = Date.now();
          return items;
        }
      }
    } catch (err) {
      console.warn('[SheetStories] Could not load TieuThuyet from Google Sheet:', err);
    } finally {
      inFlightNovelsPromise = null;
    }

    return cachedSheetNovels || [];
  })();

  return inFlightNovelsPromise;
}
