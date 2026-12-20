/**
 * Cloudflare Worker API Service for BL Universe
 * Base URL: https://bl-api.trachanh29092005.workers.dev
 */

import { ComicItem, ComicChapter } from '../types/comic';
import { NovelItem, NovelChapter } from '../types/novel';

export const BASE_API_URL = 'https://bl-api.trachanh29092005.workers.dev';
export const PROXY_API_URL = '/api/bl-worker';

export interface ApiStoryItem {
  id: number;
  title: string;
  slug: string;
  category: 'comic' | 'novel' | string;
  tags: string;
  cover_image: string;
  created_at: string;
}

export interface ApiChapterRef {
  id: number;
  chapter_number: number;
  title: string;
  created_at?: string;
  updated_at?: string;
}

export interface ApiStoryDetail {
  id: number;
  title: string;
  slug: string;
  category: 'comic' | 'novel' | string;
  tags: string;
  cover_image: string;
  created_at: string;
  chapters: ApiChapterRef[];
}

export interface ApiChapterDetail {
  id: number;
  story_id: number;
  chapter_number: number;
  title: string;
  content: string[] | string;
}

// In-memory caches to minimize latency & repetitive fetches
const storiesCache: { data: ApiStoryItem[] | null; timestamp: number } = {
  data: null,
  timestamp: 0,
};

const storyDetailCache = new Map<string, { data: ApiStoryDetail; timestamp: number }>();
const chapterDetailCache = new Map<string, { data: ApiChapterDetail; timestamp: number }>();

const CACHE_TTL_MS = 60 * 1000; // 1 minute fresh cache

// Known story metadata enrichment (genres, synopsis, authors)
const STORY_METADATA_ENRICHMENT: Record<
  string,
  {
    author?: string;
    artist?: string;
    genres?: string[];
    synopsis?: string;
    badge?: string;
    country?: string;
  }
> = {
  'dong-tuoc-toa-kim-thoa': {
    author: 'Khúc Điệp',
    artist: 'Manhua Studio',
    genres: ['Cổ Trang', 'Cung Đình', 'Đam Mỹ', 'Ngược Luyến'],
    synopsis:
      'Một khúc ca bi tráng chốn hoàng cung đại nội. Giữa vòng xoáy quyền mưu tranh đoạt và thù hận gia tộc, mối tình thâm sâu giấu kín nơi Đồng Tước đài dần hé lộ những bí mật động trời.',
    badge: 'SIÊU PHẨM',
    country: 'Trung Quốc',
  },
  'thien-quan-tu-phuc-bach-vo-cam-ky': {
    author: 'Mặc Hương Đồng Khứu',
    artist: 'Bạch Mộng Xã',
    genres: ['Cổ Trang', 'Tiên Hiệp', 'Huyền Huyễn', 'Đam Mỹ'],
    synopsis:
      'Tạ Liên - thái tử nước Tiên Lạc phi thăng lần thứ ba, trở thành trò cười của tam giới. Trong một lần nhận nhiệm vụ trừ quỷ dưới hạ giới, y gặp một thiếu niên áo đỏ thần bí - Tuyệt cảnh quỷ vương Hoa Thành.',
    badge: 'TUYỆT TÁC',
    country: 'Trung Quốc',
  },
  'khong-the-cuong-lai-nguoi-yeu-dinh-nguoi': {
    author: 'Khương Khương',
    artist: 'Trác Nghiên',
    genres: ['Hiện Đại', 'Ngọt Sủng', 'Đô Thị', 'Đam Mỹ'],
    synopsis:
      'Câu chuyện ngọt ngào về một tổng tài bá đạo lạnh lùng bên ngoài nhưng lại cực kỳ quấn quýt và dính lấy người yêu khi chỉ có hai người.',
    badge: 'NGỌT NGÀO',
    country: 'Trung Quốc',
  },
  'crush-cua-toi-la-meo': {
    author: 'Miêu Nhất Diệp',
    artist: 'Bạch Linh',
    genres: ['Hiện Đại', 'Hài Hước', 'Biến Thân', 'Đam Mỹ'],
    synopsis:
      'Nam thần trường học ngày thường xa cách cao lãnh bỗng nhiên có bí mật biến thành một chú mèo lông trắng múp míp, lại còn vô tình được bạn cùng phòng đem về nuôi nấng!',
    badge: 'HÀI HƯỚC',
    country: 'Trung Quốc',
  },
  'trung-khuyen-cong-luoc': {
    author: 'Hắc Miêu',
    artist: 'Nam Sơn',
    genres: ['Cổ Trang', 'Chủ Công', 'Trung Khuyển', 'Đam Mỹ'],
    synopsis:
      'Trọng sinh một đời, vương gia quyết tâm sủng ái thị vệ trung thành từng vì mình mà hy sinh tính mạng, tạo nên mối tình thâm sâu bất diệt.',
    badge: 'TRỌNG SINH',
    country: 'Trung Quốc',
  },
  'nha-tro-so-5': {
    author: 'Thanh Vũ',
    artist: 'Bắc Thần',
    genres: ['Hiện Đại', 'Bí Ẩn', 'Đô Thị', 'Đam Mỹ'],
    synopsis:
      'Những mẩu chuyện kỳ bí, hài hước và ấm áp xoay quanh các chàng trai trọ cùng một mái nhà tại khu chung cư cũ số 5.',
    badge: 'ẤM ÁP',
    country: 'Trung Quốc',
  },
  'nhan-ke-thu-lam-cha': {
    author: 'Bạch Lộc',
    artist: 'Phong Vân',
    genres: ['Cổ Trang', 'Quyền Mưu', 'Ngược Tâm', 'Đam Mỹ'],
    synopsis:
      'Vì trả thù gia tộc, thiếu niên nhẫn nhịn ẩn mình bên cạnh kẻ thù, nhưng lại dần rơi vào lưới tình giằng xé giữa yêu và hận.',
    badge: 'KỊCH TÍNH',
    country: 'Trung Quốc',
  },
  'chap-su-tho-cup-tai': {
    author: 'Diệp Lạc',
    artist: 'Tiểu Hạc',
    genres: ['Hiện Đại', 'Giả Tưởng', 'Ngọt Sủng', 'Đam Mỹ'],
    synopsis:
      'Vị thiếu gia tính khí thất thường tuyển được một chấp sự dịu dàng, chu đáo với đôi tai thỏ mềm mại đáng yêu không thể cưỡng lại.',
    badge: 'ĐÁNG YÊU',
    country: 'Trung Quốc',
  },
  'giac-mong-thanh-van': {
    author: 'Vân Khởi',
    artist: 'Họa Cát',
    genres: ['Tiên Hiệp', 'Tu Chân', 'Sư Đồ', 'Đam Mỹ'],
    synopsis:
      'Hành trình tu tiên vấn đạo trên đỉnh Thanh Vân của đôi sư đồ thanh cao lãnh đạm và đồ đệ kiên cường thuần phác.',
    badge: 'TU TIÊN',
    country: 'Trung Quốc',
  },
  'ky-tuc-xa-nam-phong-303': {
    author: 'Lâm Mộc',
    artist: 'Thanh Sơn',
    genres: ['Học Đường', 'Thanh Xuân', 'Hài Hước', 'Đam Mỹ'],
    synopsis:
      'Cuộc sống đại học dở khóc dở cười của bốn nam sinh phòng 303, từ oan gia ngõ hẹp hóa thành tri kỷ trọn đời.',
    badge: 'VƯỜN TRƯỜNG',
    country: 'Trung Quốc',
  },
};

/**
 * Fetch all stories directly from Cloudflare Worker or local proxy
 * GET https://bl-api.trachanh29092005.workers.dev/api/stories
 */
export async function fetchApiStories(forceRefresh = false): Promise<ApiStoryItem[]> {
  const now = Date.now();
  if (!forceRefresh && storiesCache.data && storiesCache.data.length > 0 && now - storiesCache.timestamp < CACHE_TTL_MS && storiesCache.timestamp > 0) {
    return storiesCache.data;
  }

  // Strategy 1: Direct Cloudflare Worker endpoint
  try {
    const res = await fetch(`${BASE_API_URL}/api/stories`, {
      mode: 'cors',
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        storiesCache.data = data;
        storiesCache.timestamp = now;
        return data;
      }
    }
  } catch {
    // Continue to proxy attempt
  }

  // Strategy 2: Local Vite proxy route (same-origin backup)
  try {
    const res = await fetch(`${PROXY_API_URL}/stories`);
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) {
          storiesCache.data = data;
          storiesCache.timestamp = now;
          return data;
        }
      }
    }
  } catch {
    // Return empty list if server unreachable
  }

  return storiesCache.data || [];
}

/**
 * Fetch story details and chapters list directly from Cloudflare Worker
 * GET https://bl-api.trachanh29092005.workers.dev/api/story/:slug
 */
export async function fetchApiStoryDetail(slug: string, forceRefresh = false): Promise<ApiStoryDetail | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const cached = storyDetailCache.get(cleanSlug);
  const now = Date.now();

  if (!forceRefresh && cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  // Strategy 1: Direct Cloudflare Worker endpoint
  try {
    const res = await fetch(`${BASE_API_URL}/api/story/${encodeURIComponent(cleanSlug)}`, {
      mode: 'cors',
    });
    if (res.status === 404) return null;
    if (res.ok) {
      const data: ApiStoryDetail = await res.json();
      if (data && data.title) {
        // Guarantee chapters are sorted ascending from smallest (Chap 0 -> Chap 1 -> ...)
        if (data.chapters && Array.isArray(data.chapters)) {
          data.chapters.sort((a, b) => a.chapter_number - b.chapter_number);
        }
        storyDetailCache.set(cleanSlug, { data, timestamp: now });
        return data;
      }
    }
  } catch {
    // Continue to proxy attempt
  }

  // Strategy 2: Local proxy
  try {
    const res = await fetch(`${PROXY_API_URL}/story/${encodeURIComponent(cleanSlug)}`);
    if (res.status === 404) return null;
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data: ApiStoryDetail = await res.json();
        if (data && data.title) {
          if (data.chapters && Array.isArray(data.chapters)) {
            data.chapters.sort((a, b) => a.chapter_number - b.chapter_number);
          }
          storyDetailCache.set(cleanSlug, { data, timestamp: now });
          return data;
        }
      }
    }
  } catch {
    // Return cached or null
  }

  if (cached) {
    return cached.data;
  }

  return null;
}

/**
 * Fetch chapter content from Cloudflare Worker API
 * GET https://bl-api.trachanh29092005.workers.dev/api/chapter/:slug/:chapterNumber
 */
export async function fetchApiChapterDetail(
  slug: string,
  chapterNumber: number | string,
  forceRefresh = false
): Promise<ApiChapterDetail | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const parsed = typeof chapterNumber === 'number' ? chapterNumber : parseInt(String(chapterNumber), 10);
  const num = isNaN(parsed) ? 0 : parsed;
  const cacheKey = `${cleanSlug}_${num}`;
  const cached = chapterDetailCache.get(cacheKey);
  const now = Date.now();

  if (!forceRefresh && cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  // Strategy 1: Direct Cloudflare Worker endpoint
  try {
    const res = await fetch(
      `${BASE_API_URL}/api/chapter/${encodeURIComponent(cleanSlug)}/${encodeURIComponent(num)}`,
      { mode: 'cors' }
    );
    if (res.status === 404) return null;
    if (res.ok) {
      const data: ApiChapterDetail = await res.json();
      if (data && data.content) {
        chapterDetailCache.set(cacheKey, { data, timestamp: now });
        return data;
      }
    }
  } catch {
    // Continue to proxy attempt
  }

  // Strategy 2: Local proxy
  try {
    const res = await fetch(`${PROXY_API_URL}/chapter/${encodeURIComponent(cleanSlug)}/${encodeURIComponent(num)}`);
    if (res.status === 404) return null;
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data: ApiChapterDetail = await res.json();
        if (data && data.content) {
          chapterDetailCache.set(cacheKey, { data, timestamp: now });
          return data;
        }
      }
    }
  } catch {
    // Return cached or null
  }

  if (cached) {
    return cached.data;
  }
  return null;
}

/**
 * Converts ApiStoryItem & optional ApiStoryDetail to ComicItem
 */
export function mapApiStoryToComic(story: ApiStoryItem, detail?: ApiStoryDetail | null): ComicItem {
  const enrichment = STORY_METADATA_ENRICHMENT[story.slug] || {};

  // Compute realistic view count based on story ID
  const baseViews = 650000 + (story.id * 89321) % 1800000;
  const rating = 4.8 + ((story.id * 7) % 19) / 100;

  // Derive genres
  const defaultGenres = ['Đam Mỹ', 'Manhua', 'Màu Sắc'];
  if (story.tags) {
    const splitTags = story.tags.split(',').map((t) => t.trim());
    if (splitTags.includes('co-trang')) defaultGenres.unshift('Cổ Trang');
    if (splitTags.includes('hien-dai')) defaultGenres.unshift('Hiện Đại');
    if (splitTags.includes('ngot-sung')) defaultGenres.unshift('Ngọt Sủng');
  }
  const genres = enrichment.genres || defaultGenres;

  // Map chapters if provided, strictly sorted ascending (Chap 0 -> Chap 1 -> ...)
  let comicChapters: ComicChapter[] | undefined;
  if (detail && detail.chapters && detail.chapters.length > 0) {
    const sortedChapters = [...detail.chapters].sort((a, b) => a.chapter_number - b.chapter_number);
    comicChapters = sortedChapters.map((ch) => ({
      id: `${story.slug}-chap-${ch.chapter_number}`,
      chapterNumber: ch.chapter_number,
      title: ch.title || `Chapter ${ch.chapter_number}`,
      releasedAt: 'Mới cập nhật',
      pages: [], // Populated dynamically via fetchApiChapterDetail when read
      ...(ch.created_at ? { created_at: ch.created_at, createdAt: ch.created_at } : {}),
      ...(ch.updated_at ? { updated_at: ch.updated_at, updatedAt: ch.updated_at } : {}),
    }));
  }

  const totalChapters = comicChapters ? comicChapters.length : (detail?.chapters?.length || 0);
  const latestChapRef = comicChapters && comicChapters.length > 0 ? comicChapters[comicChapters.length - 1] : null;
  const latestChapter = latestChapRef ? latestChapRef.title : (totalChapters > 0 ? `Chap ${totalChapters}` : 'Đang cập nhật');
  const latestChapterTimestamp = comicChapters?.reduce<string | undefined>((best, ch) => {
    const candidate = ch.updated_at || ch.created_at;
    if (!candidate) return best;
    if (!best) return candidate;
    return Date.parse(candidate) > Date.parse(best) ? candidate : best;
  }, undefined);

  const defaultComicCover = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80';
  const comicCover = (story.cover_image && story.cover_image.trim()) ? story.cover_image.trim() : defaultComicCover;

  return {
    id: `api-comic-${story.id}`,
    title: story.title,
    slug: story.slug,
    cover: comicCover,
    banner: comicCover,
    author: enrichment.author || 'Manhua Tác Giả',
    artist: enrichment.artist || 'Manhua Studio',
    totalChapters,
    latestChapter,
    status: 'ongoing',
    genres,
    synopsis:
      enrichment.synopsis ||
      `Bộ truyện tranh đam mỹ "${story.title}" được chuyển thể với nét vẽ sống động, nội dung lôi cuốn và hình ảnh chất lượng cao sắc nét.`,
    views: baseViews,
    rating,
    releaseYear: 2024,
    country: enrichment.country || 'Trung Quốc',
    updatedAt: story.created_at ? story.created_at.split(' ')[0] : '2026-09-12',
    created_at: story.created_at,
    createdAt: story.created_at,
    ...(latestChapterTimestamp
      ? {
          last_chapter_at: latestChapterTimestamp,
          lastChapterAt: latestChapterTimestamp,
        }
      : {}),
    badge: enrichment.badge || 'BẢN ĐẸP',
    chapters: comicChapters,
  };
}

/**
 * Converts ApiStoryItem & optional ApiStoryDetail to NovelItem
 */
export function mapApiStoryToNovel(story: ApiStoryItem, detail?: ApiStoryDetail | null): NovelItem {
  const enrichment = STORY_METADATA_ENRICHMENT[story.slug] || {};

  const baseViews = 450000 + (story.id * 64321) % 1500000;
  const rating = 4.85 + ((story.id * 5) % 14) / 100;

  const defaultGenres = ['Đam Mỹ', 'Tiểu Thuyết', 'Ngôn Tình'];
  const genres = enrichment.genres || defaultGenres;

  let novelChapters: NovelChapter[] | undefined;
  if (detail && detail.chapters && detail.chapters.length > 0) {
    const sortedChapters = [...detail.chapters].sort((a, b) => a.chapter_number - b.chapter_number);
    novelChapters = sortedChapters.map((ch) => ({
      id: `${story.slug}-chuong-${ch.chapter_number}`,
      chapterNumber: ch.chapter_number,
      title: ch.title || `Chương ${ch.chapter_number}`,
      content: '', // Populated dynamically via fetchApiChapterDetail
      words: 1000,
      releasedAt: 'Mới cập nhật',
    }));
  }

  const totalChapters = detail?.chapters?.length || 1;
  const latestChapRef = detail?.chapters?.[detail.chapters.length - 1];
  const latestChapter = latestChapRef ? latestChapRef.title : `Chương ${totalChapters}`;

  const defaultNovelCover = 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80';
  const novelCover = (story.cover_image && story.cover_image.trim()) ? story.cover_image.trim() : defaultNovelCover;

  return {
    id: `api-novel-${story.id}`,
    title: story.title,
    slug: story.slug,
    cover: novelCover,
    banner: novelCover,
    author: enrichment.author || 'Tác Giả Mạng',
    totalChapters,
    latestChapter,
    status: 'ongoing',
    genres,
    quoteSnippet: `Duyên khởi trùng phùng, một đời này chỉ vì người mà đến.`,
    synopsis:
      enrichment.synopsis ||
      `Tiểu thuyết "${story.title}" khai thác nội tâm sâu sắc, bối cảnh chân thực theo phong cách tiểu thuyết mạng Trung Quốc.`,
    views: baseViews,
    rating,
    wordCount: `${totalChapters * 1000} chữ`,
    country: enrichment.country || 'Trung Quốc',
    updatedAt: story.created_at ? story.created_at.split(' ')[0] : '2026-09-11',
    badge: enrichment.badge || 'TIỂU THUYẾT',
    chapters: novelChapters,
  };
}
