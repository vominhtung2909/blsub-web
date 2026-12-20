import { toSlug } from './slug';
import { parseUpdateTimestamp } from '../services/sheetService';

export interface StoryChapterLike {
  title?: string;
  chapterNumber?: number;
  releasedAt?: string;
  created_at?: string;
  updated_at?: string;
  createdAt?: string;
  updatedAt?: string;
  released_at?: string;
  published_at?: string;
}

export interface StoryLike {
  chapters?: StoryChapterLike[];
  latestChapter?: string;
  totalChapters?: number;
  status?: string;
  rawStatus?: string;
  trang_thai?: string;
  genres?: string[];
  the_loai?: string;
  country?: string;
  quoc_gia?: string;
  updatedAt?: string;
  updated_at?: string;
  createdAt?: string;
  created_at?: string;
  lastChapterAt?: string;
  last_chapter_at?: string;
  stt?: string | number;
}

/**
 * Kiểm tra truyện / tiểu thuyết đã hoàn thành chưa.
 */
export function isStoryCompleted(item: StoryLike): boolean {
  if (!item) return false;
  if (item.status === 'completed') return true;
  const raw = `${item.trang_thai || ''} ${item.rawStatus || ''}`.toLowerCase();
  return raw.includes('hoàn') || raw.includes('full');
}

/**
 * Lấy nhãn trạng thái hiển thị đồng bộ.
 */
export function getStoryStatusLabel(item: StoryLike): string {
  return isStoryCompleted(item) ? 'Hoàn tất' : 'Đang phát';
}

/**
 * Rút gọn tiêu đề chương thành nhãn gọn cho badge (VD: "Chương 45: Hồi kết" -> "Chương 45"),
 * đồng thời giữ nguyên tiêu đề đầy đủ cho tooltip.
 */
function normalizeChapterPrefix(label: string): string {
  const trimmed = String(label || '').trim();
  if (!trimmed) return '';
  if (/^(?:tập|tap|chapter|chap\.?|ch\.|chương|chuong)(?:\s+|(?=\d))/i.test(trimmed)) {
    return trimmed
      .replace(/^(?:tập|tap|chapter|chap\.?|ch\.|chương|chuong)\s*/i, 'Chương ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return trimmed;
}

function formatShortChapterLabel(rawTitle: string): string {
  const trimmed = String(rawTitle || '').trim();
  if (!trimmed) return '';
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return `Chương ${trimmed}`;
  }
  const colonSplit = trimmed.split(/\s*[:–—]\s*/)[0]?.trim();
  if (colonSplit && colonSplit.length >= 3) {
    // Cũng cắt phần sau " - " nếu phần đầu đã là số chương (VD: "Chương 12 - Tên chương")
    const dashParts = colonSplit.split(/\s+-\s+/);
    if (
      dashParts.length > 1 &&
      /^(chương|chuong|chap\.?|chapter|ch\.|hồi|hoi|tập|tap|ngoại|ngoai|phiên|phien)/i.test(dashParts[0].trim())
    ) {
      return normalizeChapterPrefix(dashParts[0].trim());
    }
    return normalizeChapterPrefix(colonSplit);
  }
  return normalizeChapterPrefix(trimmed);
}

/**
 * Lấy nhãn "chương hiện tại / chương hiện cập nhật" để hiển thị trên Hero và hình đại diện card.
 */
export function getCurrentChapterLabel(item: StoryLike): { label: string; fullTitle: string } {
  const completed = isStoryCompleted(item);

  // 1. Ưu tiên lấy chương cuối cùng thực tế từ danh sách chapters đã tải
  if (Array.isArray(item.chapters) && item.chapters.length > 0) {
    const lastCh = item.chapters[item.chapters.length - 1];
    const rawTitle = String(lastCh?.title || '').trim();
    if (rawTitle) {
      return {
        label: formatShortChapterLabel(rawTitle) || rawTitle,
        fullTitle: rawTitle,
      };
    }
    const fallbackNum = lastCh?.chapterNumber ?? item.chapters.length;
    const label = `Chương ${fallbackNum}`;
    return { label, fullTitle: label };
  }

  // 2. Lấy từ latestChapter nếu có thông tin chương cụ thể
  const latestRaw = String(item.latestChapter || '').trim();
  const genericPlaceholders = new Set([
    '',
    'đang cập nhật',
    'mới cập nhật',
    'chương mới',
    'đang tải...',
  ]);
  if (latestRaw && !genericPlaceholders.has(latestRaw.toLowerCase())) {
    return {
      label: formatShortChapterLabel(latestRaw) || latestRaw,
      fullTitle: latestRaw,
    };
  }

  // 3. Fallback theo tổng số chương nếu > 0
  const total = Number(item.totalChapters || 0);
  if (Number.isFinite(total) && total > 0) {
    const label = `Chương ${total}`;
    return { label, fullTitle: label };
  }

  // 4. Fallback cuối cùng
  const fallback = completed ? 'Full' : 'Đang cập nhật';
  return { label: fallback, fullTitle: fallback };
}

/**
 * Lấy đúng 1 nhãn thể loại chính cho Hero Banner.
 */
export function getPrimaryStoryGenre(item: StoryLike): string {
  if (Array.isArray(item.genres) && item.genres.length > 0) {
    const first = String(item.genres[0] || '').trim();
    if (first) return first;
  }
  const raw = String(item.the_loai || '').trim();
  if (raw) {
    const first = raw
      .split(/[,;|/]+/)
      .map((s) => s.trim())
      .filter(Boolean)[0];
    if (first) return first;
  }
  return 'Đam Mỹ';
}

/**
 * Tách và tổng hợp toàn bộ thể loại duy nhất trực tiếp từ danh sách Sheet.
 */
export function extractUniqueStoryGenres(items: StoryLike[]): string[] {
  const seen = new Map<string, string>();
  for (const item of items) {
    const rawList: string[] = [];
    if (item.the_loai && item.the_loai.trim()) {
      rawList.push(
        ...item.the_loai
          .split(/[,;|/]+/)
          .map((g) => g.trim())
          .filter(Boolean)
      );
    } else if (Array.isArray(item.genres)) {
      rawList.push(...item.genres.map((g) => String(g || '').trim()).filter(Boolean));
    }

    for (const g of rawList) {
      const slug = toSlug(g);
      if (!slug || slug === 'tat-ca' || slug === 'all') continue;
      if (!seen.has(slug)) {
        seen.set(slug, g);
      }
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'vi'));
}

/**
 * Tách và tổng hợp toàn bộ quốc gia duy nhất trực tiếp từ danh sách Sheet.
 */
export function extractUniqueStoryCountries(items: StoryLike[]): string[] {
  const seen = new Map<string, string>();
  for (const item of items) {
    const raw = String(item.quoc_gia || item.country || '').trim();
    if (!raw) continue;
    const slug = toSlug(raw);
    if (!slug || slug === 'tat-ca' || slug === 'all') continue;
    if (!seen.has(slug)) {
      seen.set(slug, raw);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'vi'));
}

/**
 * So khớp bộ lọc quốc gia linh hoạt (khớp chính xác, khớp slug, hoặc alias Manhwa/Manhua/Manga).
 */
export function matchesStoryCountry(itemCountryRaw: string, selectedCountry: string): boolean {
  if (!selectedCountry || selectedCountry === 'all' || selectedCountry === 'Tất Cả') {
    return true;
  }
  const cTarget = selectedCountry.toLowerCase().trim();
  const cTargetSlug = toSlug(cTarget);
  const itemCountry = String(itemCountryRaw || '').toLowerCase().trim();
  const itemCountrySlug = toSlug(itemCountry);

  if (!itemCountry) return false;
  if (itemCountry === cTarget || (cTargetSlug && itemCountrySlug === cTargetSlug)) {
    return true;
  }
  if (cTarget.includes('hàn') || cTarget.includes('manhwa')) {
    return itemCountry.includes('hàn') || itemCountry.includes('manhwa');
  }
  if (cTarget.includes('trung') || cTarget.includes('manhua')) {
    return itemCountry.includes('trung') || itemCountry.includes('manhua');
  }
  if (cTarget.includes('nhật') || cTarget.includes('manga')) {
    return itemCountry.includes('nhật') || itemCountry.includes('manga');
  }
  if (cTarget.includes('khác')) {
    return itemCountry.includes('khác');
  }
  return itemCountry.includes(cTarget) || cTarget.includes(itemCountry);
}

/**
 * Lấy mốc thời gian cập nhật chương mới nhất (ms):
 * Ưu tiên max(created_at, updated_at, released_at, published_at, releasedAt) trong chapters
 * và trường last_chapter_at / lastChapterAt của truyện. Trả về 0 nếu chưa có mốc thời gian chương.
 */
export function getLatestChapterTimestamp(item: StoryLike): number {
  let maxTs = Math.max(
    parseUpdateTimestamp(item.last_chapter_at),
    parseUpdateTimestamp(item.lastChapterAt)
  );

  if (Array.isArray(item.chapters) && item.chapters.length > 0) {
    for (const ch of item.chapters) {
      const chTs = Math.max(
        parseUpdateTimestamp(ch?.updated_at),
        parseUpdateTimestamp(ch?.updatedAt),
        parseUpdateTimestamp(ch?.created_at),
        parseUpdateTimestamp(ch?.createdAt),
        parseUpdateTimestamp(ch?.published_at),
        parseUpdateTimestamp(ch?.released_at),
        parseUpdateTimestamp(ch?.releasedAt)
      );
      if (chTs > maxTs) {
        maxTs = chTs;
      }
    }
  }

  return maxTs;
}

/**
 * So sánh 2 truyện theo THỜI GIAN CẬP NHẬT CHƯƠNG MỚI NHẤT giảm dần:
 * - Truyện có mốc thời gian chương luôn đứng trên truyện chưa có mốc thời gian chương.
 * - Khi cả 2 đều chưa có mốc thời gian chương -> fallback về updated_at / created_at của truyện, sau đó STT giảm dần.
 */
export function compareStoriesByLatestChapter(a: StoryLike, b: StoryLike): number {
  const chTimeA = getLatestChapterTimestamp(a);
  const chTimeB = getLatestChapterTimestamp(b);

  if (chTimeA > 0 && chTimeB > 0 && chTimeA !== chTimeB) {
    return chTimeB - chTimeA;
  }
  if (chTimeA > 0 && chTimeB === 0) return -1;
  if (chTimeB > 0 && chTimeA === 0) return 1;

  const storyTimeA = Math.max(
    parseUpdateTimestamp(a.updated_at || a.updatedAt),
    parseUpdateTimestamp(a.created_at || a.createdAt)
  );
  const storyTimeB = Math.max(
    parseUpdateTimestamp(b.updated_at || b.updatedAt),
    parseUpdateTimestamp(b.created_at || b.createdAt)
  );

  if (storyTimeA > 0 && storyTimeB > 0 && storyTimeA !== storyTimeB) {
    return storyTimeB - storyTimeA;
  }
  if (storyTimeA > 0 && storyTimeB === 0) return -1;
  if (storyTimeB > 0 && storyTimeA === 0) return 1;

  const sttA = Number(a.stt || 0);
  const sttB = Number(b.stt || 0);
  if (!Number.isNaN(sttA) && !Number.isNaN(sttB) && sttA !== sttB) {
    return sttB - sttA;
  }
  return 0;
}

/**
 * Sắp xếp truyện tranh theo thời gian cập nhật chương mới nhất lên đầu.
 */
export function sortStoriesByLatestChapter<T extends StoryLike>(items: T[]): T[] {
  return [...items].sort(compareStoriesByLatestChapter);
}

/**
 * Sắp xếp truyện / tiểu thuyết theo thời gian cập nhật mới nhất lên đầu (fallback theo STT giảm dần).
 */
export function sortStoriesByLatestUpdated<T extends StoryLike>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const timeA = parseUpdateTimestamp(a.updated_at || a.updatedAt);
    const timeB = parseUpdateTimestamp(b.updated_at || b.updatedAt);

    if (timeA > 0 && timeB > 0 && timeA !== timeB) {
      return timeB - timeA;
    }
    if (timeA > 0 && timeB === 0) return -1;
    if (timeB > 0 && timeA === 0) return 1;

    const sttA = Number(a.stt || 0);
    const sttB = Number(b.stt || 0);
    if (!Number.isNaN(sttA) && !Number.isNaN(sttB) && sttA !== sttB) {
      return sttB - sttA;
    }
    return 0;
  });
}
