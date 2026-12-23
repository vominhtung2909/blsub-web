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
 * Tạo slug chuẩn cho chương truyện tranh / tiểu thuyết
 */
export function buildChapterSlug(chapterNumber: number, chapterTitle?: string): string {
  if (chapterTitle && chapterTitle.trim()) {
    const slugFromTitle = toSlug(chapterTitle);
    // Nếu tiêu đề chương đã có dạng chuong-N / chap-N / chapter-N thì dùng trực tiếp
    if (/^(?:chuong|chap|chapter)-\d+/.test(slugFromTitle)) {
      return slugFromTitle;
    }
    if (slugFromTitle && slugFromTitle !== String(chapterNumber)) {
      return `chuong-${chapterNumber}-${slugFromTitle}`;
    }
  }
  return `chuong-${chapterNumber}`;
}

/**
 * Trích xuất số chương từ chuongSlug (hỗ trợ cả chuong-N, chap-N, chapter-N, chuong-N-ten-chuong, hoặc số thuần)
 */
export function parseChapterNumberFromSlug(chuongSlug: string): number | null {
  if (!chuongSlug) return null;
  const clean = toSlug(decodeURIComponent(chuongSlug));
  const prefixMatch = clean.match(/^(?:chuong|chap|chapter)-(\d+)/);
  if (prefixMatch) {
    const num = parseInt(prefixMatch[1], 10);
    return isNaN(num) ? null : num;
  }
  if (/^\d+$/.test(clean)) {
    const num = parseInt(clean, 10);
    return isNaN(num) ? null : num;
  }
  const anyNumMatch = clean.match(/(\d+)/);
  if (anyNumMatch) {
    const num = parseInt(anyNumMatch[1], 10);
    return isNaN(num) ? null : num;
  }
  return null;
}
