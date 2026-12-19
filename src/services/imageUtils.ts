/**
 * Image normalization utilities
 * Automatically transforms links from postimg.cc web page format to direct image links
 * and provides safe fallback placeholders.
 */
export function normalizeImageUrl(url?: string | null): string {
  if (!url) return 'https://placehold.co/300x400?text=No+Cover';
  let cleanUrl = String(url).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!cleanUrl) return 'https://placehold.co/300x400?text=No+Cover';

  // Nếu link là dạng trang web của postimages (không có i. và không có đuôi ảnh)
  if (cleanUrl.includes('postimg.cc/') && !cleanUrl.includes('i.postimg.cc/')) {
    cleanUrl = cleanUrl.replace('postimg.cc/', 'i.postimg.cc/') + '/image.png';
  }
  return cleanUrl;
}
