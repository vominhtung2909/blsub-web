import { BloomOrbitFeedItem } from '../types/orbitFeed';
import { MovieItem } from '../types/movie';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import { getStoryStatusLabel } from '../utils/storyHelpers';

export function mapMovieToFeedItem(m: MovieItem): BloomOrbitFeedItem {
  let genres: string[] = [];
  if (m.genres && typeof m.genres === 'string') {
    genres = m.genres.split(',').map((s) => s.trim()).filter(Boolean);
  } else if (m.category && typeof m.category === 'object') {
    // category dictionary
    genres = Object.values(m.category).flatMap((g) => (g.list ? g.list.map((item) => item.name) : [])).filter(Boolean);
  }

  const rawSummary = m.description || m.noi_dung || 'Bộ phim Boys&apos; Love đặc sắc với diễn xuất bùng nổ, câu chuyện lãng mạn lôi cuốn.';
  const cleanSummary = rawSummary.replace(/<[^>]*>/g, '').trim();

  const viewsNum = typeof m.views === 'number' ? m.views : typeof m.views === 'string' ? parseInt(m.views, 10) || 2500 : 2500;
  const ratingNum = typeof m.rating === 'number' ? m.rating : typeof m.rating === 'string' ? parseFloat(m.rating) || 9.8 : 9.8;

  return {
    id: `movie:${m.slug}`,
    type: 'movie',
    slug: m.slug,
    title: m.name || m.ten_viet || 'Phim BL',
    subTitle: m.original_name || m.ten_goc || m.ten_tieng_anh || '',
    cover: m.poster_url || m.thumb_url || m.anh_bia || '',
    authorOrDirector: m.director || m.dien_vien || 'Đạo diễn BL',
    country: m.country || 'Châu Á',
    status: m.current_episode || m.trang_thai || 'Trọn bộ',
    genres: genres.slice(0, 5),
    summary: cleanSummary,
    updatedAt: m.modified || m.updated_at || m.nam_phat_hanh || 'Gần đây',
    views: viewsNum,
    rating: ratingNum,
  };
}

export function mapComicToFeedItem(c: ComicItem): BloomOrbitFeedItem {
  const genres = Array.isArray(c.genres) && c.genres.length > 0
    ? c.genres
    : typeof c.the_loai === 'string'
    ? c.the_loai.split(',').map((s) => s.trim())
    : ['Vườn Trường', 'Ngọt Sủng'];

  const rawSummary = c.synopsis || c.noi_dung || 'Truyện tranh đam mỹ (Webtoon Manhwa / Manhua) với nét vẽ trau chuốt, chemistry bùng nổ ngọt ngào.';
  const cleanSummary = rawSummary.replace(/<[^>]*>/g, '').trim();

  return {
    id: `comic:${c.slug}`,
    type: 'comic',
    slug: c.slug,
    title: c.ten_truyen || c.title || 'Truyện Tranh BL',
    subTitle: c.tac_gia || c.author || '',
    cover: c.anh_bia || c.cover || '',
    authorOrDirector: c.tac_gia || c.author || 'Họa sĩ truyện tranh',
    country: c.quoc_gia || c.country || 'Hàn / Trung',
    status: getStoryStatusLabel(c),
    genres: genres.filter(Boolean).slice(0, 5),
    summary: cleanSummary,
    updatedAt: c.updated_at || c.updatedAt || 'Mới cập nhật',
    views: c.views || 4500,
    rating: c.rating || 9.9,
    episodesOrChaptersCount: c.totalChapters || (c.chapters ? c.chapters.length : undefined),
    sourceUrl: c.link_nguon_cao || c.linkNguonCao,
  };
}

export function mapNovelToFeedItem(n: NovelItem): BloomOrbitFeedItem {
  const genres = Array.isArray(n.genres) && n.genres.length > 0
    ? n.genres
    : typeof n.the_loai === 'string'
    ? n.the_loai.split(',').map((s) => s.trim())
    : ['Đô Thị', 'Ngọt Sủng'];

  const rawSummary = n.synopsis || n.noi_dung || 'Tiểu thuyết đam mỹ dịch trọn bộ, cốt truyện sâu sắc, ngôn từ chạm đến trái tim người đọc.';
  const cleanSummary = rawSummary.replace(/<[^>]*>/g, '').trim();

  return {
    id: `novel:${n.slug}`,
    type: 'novel',
    slug: n.slug,
    title: n.ten_truyen || n.title || 'Tiểu Thuyết BL',
    subTitle: n.tac_gia || n.author || '',
    cover: n.anh_bia || n.cover || '',
    authorOrDirector: n.tac_gia || n.author || 'Tác giả văn học',
    country: n.quoc_gia || n.country || 'Đam Mỹ Dịch',
    status: getStoryStatusLabel(n),
    genres: genres.filter(Boolean).slice(0, 5),
    summary: cleanSummary,
    updatedAt: n.updated_at || n.updatedAt || 'Mới ra mắt',
    views: n.views || 3800,
    rating: n.rating || 9.8,
    episodesOrChaptersCount: n.totalChapters || (n.chapters ? n.chapters.length : undefined),
    sourceUrl: n.link_nguon_cao || n.linkNguonCao,
  };
}

/**
 * Interleave arrays so feed exhibits balanced representation of Movies, Comics, and Novels
 */
export function interleaveFeedItems(
  movies: BloomOrbitFeedItem[],
  comics: BloomOrbitFeedItem[],
  novels: BloomOrbitFeedItem[]
): BloomOrbitFeedItem[] {
  const result: BloomOrbitFeedItem[] = [];
  const maxLen = Math.max(movies.length, comics.length, novels.length);

  for (let i = 0; i < maxLen; i++) {
    if (i < movies.length) result.push(movies[i]);
    if (i < comics.length) result.push(comics[i]);
    if (i < novels.length) result.push(novels[i]);
  }

  return result;
}
