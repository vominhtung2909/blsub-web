import type React from 'react';

/**
 * Chuyển chuỗi tiếng Việt/ký tự đặc biệt thành URL slug chuẩn SEO:
 * - Chuyển về chữ thường
 * - Bỏ dấu tiếng Việt (chuẩn NFD, đổi đ/Đ -> d)
 * - Thay khoảng trắng và ký tự đặc biệt thành dấu gạch ngang `-`
 * - Gộp nhiều dấu `-` liên tiếp và bỏ `-` ở đầu/cuối
 */
export function toSlug(text: string): string {
  if (!text) return '';
  return String(text)
    .toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Tách bỏ tên phụ trong ngoặc để tạo slug gọn từ tên chính.
 * Ví dụ: "Chim cú không vương miện (The Uncrowned Owl)" -> "Chim cú không vương miện"
 * Hỗ trợ (), [], （）, 【】. Nếu sau khi tách bị rỗng thì giữ nguyên chuỗi gốc.
 */
export function extractMainTitle(text: string): string {
  if (!text) return '';
  const raw = String(text).trim();
  const stripped = raw
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\s*\[[^\]]*\]/g, ' ')
    .replace(/\s*（[^）]*）/g, ' ')
    .replace(/\s*【[^】]*】/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped || raw;
}

/**
 * Tạo slug chuẩn SEO từ tên tác phẩm (ưu tiên tên chính, bỏ tên phụ trong ngoặc).
 * Ví dụ: "Chim cú không vương miện (The Uncrowned Owl)" -> "chim-cu-khong-vuong-mien"
 */
export function toStorySlug(text: string): string {
  if (!text) return '';
  const mainTitle = extractMainTitle(text);
  return toSlug(mainTitle) || toSlug(text);
}

/**
 * Nhận diện đường dẫn phim cũ dạng `phim-{id}-{slug}` hoặc `phim-{stt}-{slug}`
 * để tự động chuyển hướng sang slug gọn mới `{slug}`.
 */
export function parseLegacyMovieSlug(
  rawSlug: string
): { id: string; baseSlug: string } | null {
  if (!rawSlug) return null;
  const decoded = decodeURIComponent(rawSlug).trim().toLowerCase();
  const match = decoded.match(/^phim-(\d+)-(.+)$/i);
  if (!match) return null;
  const id = match[1];
  const baseSlug = toSlug(match[2]);
  if (!baseSlug) return null;
  return { id, baseSlug };
}

/**
 * Làm sạch tiêu đề chương truyện tranh: tự động xóa các cụm rác do cào dữ liệu
 * như "- Đăng nhập để đọc truyện", "– Đăng nhập để đọc truyện", "Đăng nhập để đọc truyện"
 * (không phân biệt hoa thường) và dọn sạch khoảng trắng/dấu gạch ngang thừa.
 */
export function cleanChapterTitle(rawTitle?: string | null): string {
  if (!rawTitle) return '';
  const normalized = String(rawTitle).replace(/\s+/g, ' ').trim();
  if (!normalized) return '';

  return normalized
    .replace(
      /(?:\s*[-–—|:•·]\s*)đăng\s+nhập\s+để\s+đọc\s+truyện(?:\s*[.…!]+)?/gi,
      ''
    )
    .replace(
      /đăng\s+nhập\s+để\s+đọc\s+truyện(?:\s*[.…!]+)?(?:\s*[-–—|:•·]\s*)?/gi,
      ''
    )
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—|:•·]+|[\s\-–—|:•·]+$/g, '')
    .trim();
}

/**
 * Trích xuất SỐ CHƯƠNG THỰC (hỗ trợ cả số nguyên, số 0 và số thập phân như 1.5, 10.2)
 * từ tiêu đề hoặc tên chương bằng regex ưu tiên từ khóa chương/chapter/chap, fallback `/(\d+(?:\.\d+)?)/`.
 */
export function extractRealChapterNumber(title?: string | number | null): number | null {
  if (title === undefined || title === null) return null;
  if (typeof title === 'number') {
    return Number.isFinite(title) ? title : null;
  }
  const clean = String(title).trim();
  if (!clean) return null;

  const keywordMatch = clean.match(
    /(?:chương|chuong|chapter|chap|ch\.?|tập|tap|episode|ep\.?)\s*(\d+(?:\.\d+)?)/i
  );
  if (keywordMatch) {
    const num = parseFloat(keywordMatch[1]);
    return Number.isFinite(num) ? num : null;
  }

  const anyNumMatch = clean.match(/(\d+(?:\.\d+)?)/);
  if (anyNumMatch) {
    const num = parseFloat(anyNumMatch[1]);
    return Number.isFinite(num) ? num : null;
  }

  return null;
}

/**
 * So sánh tăng dần theo SỐ CHƯƠNG THỰC (natural numeric sort).
 * Hỗ trợ số nguyên & thập phân (ví dụ: 1 -> 1.5 -> 2 -> 3 -> ... -> 96 -> 97).
 */
export function compareChaptersByNumber<
  T extends { chapterNumber?: number; title?: string }
>(a: T, b: T): number {
  const extractedA = extractRealChapterNumber(a.title);
  const numA =
    extractedA !== null
      ? extractedA
      : typeof a.chapterNumber === 'number' && Number.isFinite(a.chapterNumber)
      ? a.chapterNumber
      : null;
  const extractedB = extractRealChapterNumber(b.title);
  const numB =
    extractedB !== null
      ? extractedB
      : typeof b.chapterNumber === 'number' && Number.isFinite(b.chapterNumber)
      ? b.chapterNumber
      : null;

  if (numA !== null && numB !== null && numA !== numB) {
    return numA - numB;
  }
  if (numA !== null && numB === null) return -1;
  if (numA === null && numB !== null) return 1;
  return String(a.title || '').localeCompare(String(b.title || ''), 'vi', {
    numeric: true,
    sensitivity: 'base',
  });
}

/**
 * Tạo slug chuẩn cho chương truyện tranh / tiểu thuyết (đồng bộ số chương thực, hỗ trợ số thập phân)
 */
export function buildChapterSlug(chapterNumber: number, chapterTitle?: string): string {
  const safeNumSlug = String(chapterNumber).replace(/\./g, '-');
  const cleanedTitle = cleanChapterTitle(chapterTitle);
  if (cleanedTitle) {
    const slugFromTitle = toSlug(cleanedTitle);
    // Nếu tiêu đề chương đã có dạng chuong-N / chap-N / chapter-N (kể cả thập phân 1-5) thì dùng trực tiếp
    if (/^(?:chuong|chap|chapter)-\d+/.test(slugFromTitle)) {
      return slugFromTitle;
    }
    if (slugFromTitle && slugFromTitle !== safeNumSlug && slugFromTitle !== String(chapterNumber)) {
      return `chuong-${safeNumSlug}-${slugFromTitle}`;
    }
  }
  return `chuong-${safeNumSlug}`;
}

/**
 * Trích xuất số chương từ chuongSlug (hỗ trợ cả chuong-N, chap-N, chapter-N, số thập phân 1.5 / 1-5, hoặc số 0)
 */
export function parseChapterNumberFromSlug(chuongSlug: string): number | null {
  if (!chuongSlug) return null;
  const decoded = decodeURIComponent(chuongSlug).trim().toLowerCase();

  // 1. Dạng slug số thập phân có dấu gạch ngang do toSlug tạo ra: chapter-1-5 -> 1.5
  const dashDecimalMatch = decoded.match(/^(?:chuong|chap|chapter)-(\d+)-(\d+)$/i);
  if (dashDecimalMatch) {
    const num = parseFloat(`${dashDecimalMatch[1]}.${dashDecimalMatch[2]}`);
    if (Number.isFinite(num)) return num;
  }

  // 2. Dạng có tiền tố chuẩn kèm số nguyên hoặc thập phân chấm: chapter-1.5, chuong-3, chap-0, chuong-12-ten
  const prefixDotMatch = decoded.match(
    /^(?:chuong|chap|chapter|ch)-?(\d+(?:\.\d+)?)(?:$|[-_])/i
  );
  if (prefixDotMatch) {
    const num = parseFloat(prefixDotMatch[1]);
    if (Number.isFinite(num)) return num;
  }

  // 3. Số thuần (kể cả 0 hoặc 1.5)
  if (/^\d+(?:\.\d+)?$/.test(decoded)) {
    const num = parseFloat(decoded);
    if (Number.isFinite(num)) return num;
  }

  // 4. Fallback trích số đầu tiên trong chuỗi
  const anyNumMatch = decoded.match(/(\d+(?:\.\d+)?)/);
  if (anyNumMatch) {
    const num = parseFloat(anyNumMatch[1]);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

/**
 * Tạo đường dẫn nội bộ chuẩn SEO cho Phim, Truyện Tranh, Tiểu Thuyết.
 */
export function buildContentHref(
  kind: 'movie' | 'comic' | 'novel',
  slug: string
): string {
  const cleanSlug = String(slug || '').trim().replace(/^\/+|\/+$/g, '');
  if (kind === 'comic') return `/truyen-tranh/${cleanSlug}`;
  if (kind === 'novel') return `/tieu-thuyet/${cleanSlug}`;
  return `/phim/${cleanSlug}`;
}

/**
 * Kiểm tra click chuột trái thuần (không giữ Ctrl/Cmd/Shift/Alt) để SPA điều hướng mượt,
 * còn chuột giữa / Ctrl+Click / Cmd+Click giữ nguyên hành vi mở tab mới của trình duyệt.
 */
export function isPlainLeftClick(e: React.MouseEvent): boolean {
  return !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
}

/**
 * Chuẩn hóa chuỗi để tìm kiếm tiếng Việt không phân biệt hoa/thường và có dấu/không dấu.
 */
export function normalizeSearchText(text?: string | number | null): string {
  if (text === undefined || text === null) return '';
  return String(text)
    .toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
