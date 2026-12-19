import { ApiResponseList, CategoryOption, MovieDetail, MovieItem } from '../types/movie';
import { findCuratedBLDetail, getCuratedBLMovies, ensureBLServers, CURATED_BL_MOVIES } from './blDatabase';
import {
  fetchMoviesFromGoogleSheet,
  extractCategoriesFromMovies,
  slugifyVietnamese,
  sortMoviesByUpdateAt,
} from './sheetService';
import {
  generateSearchCacheKey,
  getCachedSearchResults,
  setCachedSearchResults,
} from './searchCache';
import { isMovieCompleted } from '../utils/movieBadgeHelpers';
import { parseLegacyMovieSlug, toSlug } from '../utils/slug';

export let MOVIE_TYPES: CategoryOption[] = [
  { name: 'Phim Mới Cập Nhật', slug: 'phim-moi-cap-nhat' },
  { name: 'Phim Bộ', slug: 'phim-bo' },
  { name: 'Phim Lẻ', slug: 'phim-le' },
  { name: 'Phim AI', slug: 'phim-ai' },
  { name: 'TV Shows', slug: 'tv-shows' },
  { name: 'Reels', slug: 'reels' },
  { name: 'BL Thái Lan', slug: 'thai-lan' },
  { name: 'BL Hàn Quốc', slug: 'han-quoc' },
  { name: 'BL Đài Loan', slug: 'dai-loan' },
  { name: 'BL Nhật Bản', slug: 'nhat-ban' },
];

export let GENRES: CategoryOption[] = [
  { name: 'Tình cảm', slug: 'tinh-cam', description: 'Tình cảm lãng mạn, ngọt ngào' },
  { name: 'Học Đường', slug: 'hoc-duong', description: 'Vườn trường, áo trắng, mối tình đầu' },
  { name: 'Tội phạm', slug: 'toi-pham', description: 'Phá án, hình sự, gay cấn & hồi hộp' },
  { name: 'Hành động', slug: 'hanh-dong', description: 'Gia tộc, sát thủ, kịch tính nghẹt thở' },
  { name: 'Hiện đại', slug: 'hien-dai', description: 'Bối cảnh đô thị, công sở hiện đại' },
  { name: 'Cổ trang', slug: 'co-trang', description: 'Huynh đệ tình thâm, giang hồ tiên hiệp' },
  { name: 'Viễn tưởng', slug: 'vien-tuong', description: 'Xuyên không, phép thuật, năng lực đặc biệt' },
  { name: 'Thanh xuân', slug: 'thanh-xuan', description: 'Ký ức tuổi trẻ rực rỡ và nồng nhiệt' },
  { name: 'Bí ẩn', slug: 'bi-an', description: 'Trinh thám, phá án, bí ẩn cuốn hút' },
  { name: 'Tâm lý', slug: 'tam-ly', description: 'Sâu lắng, ấm áp và xoa dịu tâm hồn' },
  { name: 'Hài hước', slug: 'hai-huoc', description: 'Oan gia ngõ hẹp, vui nhộn sảng khoái' },
];

export let COUNTRIES: CategoryOption[] = [
  { name: 'Đài Loan', slug: 'dai-loan' },
  { name: 'Việt Nam', slug: 'viet-nam' },
  { name: 'Hàn Quốc', slug: 'han-quoc' },
  { name: 'Trung Quốc', slug: 'trung-quoc' },
  { name: 'Thái Lan', slug: 'thai-lan' },
  { name: 'Nhật Bản', slug: 'nhat-ban' },
  { name: 'Hồng Kông', slug: 'hong-kong' },
  { name: 'Quốc Gia Khác', slug: 'quoc-gia-khac' },
];

const ITEMS_PER_PAGE = 30;

export async function getAllBLMovies(): Promise<MovieDetail[]> {
  try {
    const sheetMovies = await fetchMoviesFromGoogleSheet();
    if (sheetMovies && sheetMovies.length > 0) {
      // Dynamically sync categories from the Google Sheet
      const dyn = extractCategoriesFromMovies(sheetMovies);
      if (dyn.genres.length > 0) GENRES = dyn.genres;
      if (dyn.countries.length > 0) COUNTRIES = dyn.countries;
      if (dyn.types.length > 0) MOVIE_TYPES = dyn.types;
      // Luôn sắp xếp phim mới đăng / mới cập nhật lên đầu cho mọi mục và trang
      return sortMoviesByUpdateAt(sheetMovies);
    }
  } catch (e) {
    console.warn('Failed to load from Google Sheet:', e);
  }
  return [];
}

export function getCategoriesState(): { genres: CategoryOption[]; countries: CategoryOption[]; types: CategoryOption[] } {
  return {
    genres: [...GENRES],
    countries: [...COUNTRIES],
    types: [...MOVIE_TYPES],
  };
}

function paginateItems(items: MovieItem[], page: number, perPage = ITEMS_PER_PAGE): ApiResponseList {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const startIdx = (currentPage - 1) * perPage;
  const pageItems = items.slice(startIdx, startIdx + perPage);

  return {
    status: 'success',
    items: pageItems,
    paginate: {
      current_page: currentPage,
      total_page: totalPages,
      total_items: totalItems,
      items_per_page: perPage,
    },
  };
}

export async function getNewMovies(page = 1): Promise<ApiResponseList> {
  const all = await getAllBLMovies();
  const sorted = sortMoviesByUpdateAt(all);
  return paginateItems(sorted, page, ITEMS_PER_PAGE);
}

function isAIMovie(m: MovieItem | MovieDetail): boolean {
  const typeList = m.category?.type?.list || [];
  if (
    typeList.some((t) => {
      const id = (t.id || '').toLowerCase().trim();
      const nameSlug = slugifyVietnamese(t.name || '');
      return id === 'phim-ai' || id === 'ai' || nameSlug === 'phim-ai' || nameSlug === 'ai';
    })
  ) {
    return true;
  }

  const typeSlug = slugifyVietnamese(m.type || '');
  if (typeSlug === 'phim-ai' || typeSlug === 'ai' || /\bai\b/i.test(typeSlug.replace(/-/g, ' '))) {
    return true;
  }

  const genreList = m.category?.genre?.list || [];
  if (
    genreList.some((g) => {
      const id = (g.id || '').toLowerCase().trim();
      const nameSlug = slugifyVietnamese(g.name || '');
      return id === 'phim-ai' || id === 'ai' || nameSlug === 'phim-ai' || nameSlug === 'ai';
    })
  ) {
    return true;
  }

  return false;
}

function isPhimLeMovie(m: MovieItem | MovieDetail): boolean {
  if (isAIMovie(m)) return false;

  const typeList = m.category?.type?.list || [];
  const typeSlug = slugifyVietnamese(m.type || '');
  if (
    typeList.some((t) => t.id === 'phim-bo' || slugifyVietnamese(t.name || '') === 'phim-bo') ||
    typeSlug === 'phim-bo'
  ) {
    return false;
  }

  const mTypeLower = (m.type || '').toLowerCase().trim();
  return (
    typeList.some((t) => t.id === 'phim-le' || slugifyVietnamese(t.name || '') === 'phim-le') ||
    typeSlug === 'phim-le' ||
    mTypeLower === 'phim lẻ' ||
    mTypeLower === 'phim le' ||
    mTypeLower.includes('lẻ') ||
    mTypeLower.includes('movie') ||
    mTypeLower.includes('single')
  );
}

function isPhimBoMovie(m: MovieItem | MovieDetail): boolean {
  if (isAIMovie(m)) return false;
  if (isPhimLeMovie(m)) return false;

  const typeList = m.category?.type?.list || [];
  const typeSlug = slugifyVietnamese(m.type || '');
  const mTypeLower = (m.type || '').toLowerCase().trim();
  return (
    typeList.some((t) => t.id === 'phim-bo' || slugifyVietnamese(t.name || '') === 'phim-bo') ||
    typeSlug === 'phim-bo' ||
    mTypeLower === 'phim bộ' ||
    mTypeLower === 'phim bo' ||
    mTypeLower.includes('bộ') ||
    mTypeLower.includes('series')
  );
}

function getNormalizedGenreSlugs(m: MovieItem | MovieDetail): Set<string> {
  const slugs = new Set<string>();
  const genreList = m.category?.genre?.list || [];
  for (const g of genreList) {
    if (g.id) slugs.add(String(g.id).toLowerCase().trim());
    if (g.name) {
      const s = slugifyVietnamese(g.name);
      if (s) slugs.add(s);
    }
  }
  if (typeof m.genres === 'string' && m.genres.trim()) {
    m.genres.split(/[,;\/|]/).forEach((part) => {
      const s = slugifyVietnamese(part.trim());
      if (s) slugs.add(s);
    });
  }
  return slugs;
}

function hasAnyGenreSlug(m: MovieItem | MovieDetail, allowedSlugs: string[]): boolean {
  const movieGenres = getNormalizedGenreSlugs(m);
  return allowedSlugs.some((slug) => movieGenres.has(slug));
}

export async function getMoviesByType(typeSlug: string, page = 1): Promise<ApiResponseList> {
  const all = await getAllBLMovies();

  if (typeSlug === 'phim-moi-cap-nhat' || typeSlug === 'all' || !typeSlug) {
    const sorted = sortMoviesByUpdateAt(all);
    return paginateItems(sorted, page, ITEMS_PER_PAGE);
  }

  const cleanSlug = toSlug(typeSlug);
  const filtered = all.filter((m) => {
    const typeList = m.category?.type?.list || [];
    const hasTypeId = typeList.some((t) => toSlug(t.id) === cleanSlug || toSlug(t.name) === cleanSlug);
    const mTypeLower = (m.type || '').toLowerCase();
    const tagMatch = (m.tag || '').toLowerCase();

    if (cleanSlug === 'dang-chieu' || cleanSlug === 'ongoing') {
      return !isMovieCompleted(m);
    }

    if (cleanSlug === 'hoan-tat' || cleanSlug === 'hoan-thanh' || cleanSlug === 'completed' || cleanSlug === 'full') {
      return isMovieCompleted(m);
    }

    if (cleanSlug === 'phim-ai' || cleanSlug === 'ai') {
      return isAIMovie(m);
    }

    if (cleanSlug === 'phim-bo') {
      // Phim bộ không chứa Phim AI và không chứa Phim Lẻ
      return isPhimBoMovie(m);
    }

    if (cleanSlug === 'phim-le') {
      // Phim lẻ không chứa Phim AI và không chứa Phim Bộ
      return isPhimLeMovie(m);
    }

    if (cleanSlug === 'tv-shows' || cleanSlug === 'tv-show') {
      if (isAIMovie(m)) return false;
      return (
        hasTypeId ||
        mTypeLower === 'tv shows' ||
        mTypeLower.includes('show') ||
        mTypeLower.includes('tv') ||
        mTypeLower.includes('thực tế') ||
        tagMatch.includes('show')
      );
    }

    if (cleanSlug === 'hoat-hinh') {
      return hasTypeId || mTypeLower.includes('hoạt hình') || mTypeLower.includes('anime');
    }

    return hasTypeId;
  });

  return paginateItems(filtered, page, ITEMS_PER_PAGE);
}

export async function getMoviesByGenre(genreSlug: string, page = 1): Promise<ApiResponseList> {
  const all = await getAllBLMovies();

  if (genreSlug === 'all') {
    return paginateItems(all, page, ITEMS_PER_PAGE);
  }

  const cleanSlug = genreSlug.toLowerCase().trim();
  const slugKeyword = cleanSlug.replace(/-/g, ' ');

  const filtered = all.filter((m) => {
    // Mục Phim Học Đường: tập hợp phim cùng thể loại Thanh xuân & Học đường
    if (
      cleanSlug === 'hoc-duong' ||
      cleanSlug === 'phim-hoc-duong' ||
      cleanSlug === 'thanh-xuan-hoc-duong'
    ) {
      return hasAnyGenreSlug(m, ['thanh-xuan', 'hoc-duong']);
    }

    // Mục Phim Hành Động: tập hợp phim cùng thể loại Tội phạm, Giật gân, Hành động
    if (cleanSlug === 'hanh-dong' || cleanSlug === 'phim-hanh-dong') {
      return hasAnyGenreSlug(m, ['toi-pham', 'giat-gan', 'hanh-dong']);
    }

    const movieGenres = getNormalizedGenreSlugs(m);
    if (movieGenres.has(cleanSlug)) return true;

    const mGenres = (m.genres || '').toLowerCase();
    const slugifiedGenres = slugifyVietnamese(m.genres || '');
    return slugifiedGenres.includes(cleanSlug) || mGenres.includes(slugKeyword);
  });

  return paginateItems(filtered, page, ITEMS_PER_PAGE);
}

export async function getMoviesByCountry(countrySlug: string, page = 1): Promise<ApiResponseList> {
  const all = await getAllBLMovies();

  if (countrySlug === 'all') {
    return paginateItems(all, page, ITEMS_PER_PAGE);
  }

  const cleanSlug = countrySlug.toLowerCase().trim();
  const slugKeyword = cleanSlug.replace(/-/g, ' ');

  const filtered = all.filter((m) => {
    const countryList = m.category?.country?.list || [];
    const hasId = countryList.some((c) => c.id === cleanSlug || slugifyVietnamese(c.name) === cleanSlug);
    
    // Direct match with m.country (column 'country' from Google Sheet)
    const mCountry = (m.country || '').toLowerCase();
    const slugifiedCountry = slugifyVietnamese(m.country || '');
    const inCountry = slugifiedCountry.includes(cleanSlug) || mCountry.includes(slugKeyword);

    return hasId || inCountry;
  });

  return paginateItems(filtered, page, ITEMS_PER_PAGE);
}

export async function searchMovies(keyword: string, page = 1): Promise<ApiResponseList> {
  const q = keyword.trim().toLowerCase();
  if (!q) {
    return {
      status: 'success',
      items: [],
      paginate: { current_page: 1, total_page: 1, total_items: 0, items_per_page: ITEMS_PER_PAGE },
    };
  }

  const cacheKey = generateSearchCacheKey(q, 'movie_grid', `p_${page}`);
  const cached = getCachedSearchResults<ApiResponseList>(cacheKey);
  if (cached) {
    return cached;
  }

  const all = await getAllBLMovies();
  const matched = all.filter((m) => {
    return (
      m.name.toLowerCase().includes(q) ||
      (m.original_name && m.original_name.toLowerCase().includes(q)) ||
      (m.casts && m.casts.toLowerCase().includes(q)) ||
      (m.director && m.director.toLowerCase().includes(q)) ||
      (m.tag && m.tag.toLowerCase().includes(q)) ||
      (m.country && m.country.toLowerCase().includes(q)) ||
      (m.description && m.description.toLowerCase().includes(q))
    );
  });

  const result = paginateItems(matched, page, ITEMS_PER_PAGE);
  setCachedSearchResults(cacheKey, q, 'movie_grid', `p_${page}`, result);
  return result;
}

export async function searchQuickSuggestions(keyword: string): Promise<MovieItem[]> {
  const q = keyword.trim().toLowerCase();
  if (!q) return [];

  const all = await getAllBLMovies();
  const matched = all.filter(
    (m) =>
      m.name.toLowerCase().includes(q) ||
      (m.original_name && m.original_name.toLowerCase().includes(q)) ||
      (m.casts && m.casts.toLowerCase().includes(q)) ||
      (m.tag && m.tag.toLowerCase().includes(q)) ||
      (m.country && m.country.toLowerCase().includes(q))
  );

  return matched.slice(0, 8);
}

export async function getMovieDetail(slug: string): Promise<MovieDetail> {
  const all = await getAllBLMovies();
  const decodedSlug = decodeURIComponent(slug || '').trim();
  const normalizedSlug = toSlug(decodedSlug);
  const legacy = parseLegacyMovieSlug(decodedSlug);

  // 1. Khớp chính xác slug mới gọn gàng (ví dụ: thu-dang, thu-dang-2)
  let found = all.find((m) => m.slug === decodedSlug || m.slug === normalizedSlug);

  // 2. Tương thích ngược đường dẫn cũ dạng phim-{id}-{slug} (ví dụ: phim-1-thu-dang)
  if (!found && legacy) {
    // Ưu tiên khớp đúng cả id/stt lẫn tên phim để chuyển hướng chính xác phim trùng tên (-2, -3)
    found = all.find((m) => {
      const idMatch = String(m.stt) === legacy.id || String(m.id) === legacy.id;
      const baseSlug = toSlug(m.ten_viet || m.name || '');
      return idMatch && (baseSlug === legacy.baseSlug || m.slug.startsWith(`${legacy.baseSlug}`));
    });
    if (!found) {
      found = all.find((m) => m.slug === legacy.baseSlug);
    }
    if (!found) {
      found = all.find((m) => String(m.stt) === legacy.id || String(m.id) === legacy.id);
    }
  }

  // 3. Khớp theo id / stt thuần hoặc slug tiêu đề
  if (!found) {
    found = all.find(
      (m) =>
        String(m.id) === decodedSlug ||
        String(m.stt) === decodedSlug ||
        (normalizedSlug && toSlug(m.ten_viet || m.name || '') === normalizedSlug)
    );
  }

  // 4. Dự phòng cuối cùng nếu không khớp chính xác
  if (!found && normalizedSlug) {
    found = all.find(
      (m) => m.slug.includes(normalizedSlug) || normalizedSlug.includes(m.slug)
    );
  }

  if (found) {
    return found;
  }

  // Dynamic fallback for requested slug
  const safeTitle = slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  const fallbackDetail: MovieDetail = {
    id: `custom-${slug}`,
    name: safeTitle,
    slug: slug,
    original_name: `${safeTitle} (Boy Love Series)`,
    thumb_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    poster_url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&auto=format&fit=crop&q=80',
    description: `Bộ phim ${safeTitle} - Tuyển tập Boy Love & Đam mỹ châu Á phát sóng chất lượng cao Full HD. Hỗ trợ máy chủ Server 1, Server 2, Server 3.`,
    total_episodes: 1,
    current_episode: 'Tập 1',
    time: '45 phút / tập',
    quality: 'Full HD 1080p',
    language: 'Vietsub Chuẩn',
    director: 'Đang cập nhật',
    casts: 'Đang cập nhật',
    rating: 4.95,
    country: 'Thái Lan',
    tag: 'Đam mỹ • Ngọt ngào • Lãng mạn',
    episodes: [],
  };

  return ensureBLServers(fallbackDetail);
}

export async function getMoviesForRow(slug: string, type: 'type' | 'genre' | 'country' = 'type', targetCount = 30): Promise<MovieItem[]> {
  const all = await getAllBLMovies();

  if (slug === 'phim-moi-cap-nhat') {
    const sorted = sortMoviesByUpdateAt(all);
    return sorted.slice(0, targetCount);
  }

  if (type === 'genre') {
    const cleanSlug = slug.toLowerCase().trim();
    const slugKeyword = cleanSlug.replace(/-/g, ' ');

    const filtered = all.filter((m) => {
      // Mục Phim Học Đường: tập hợp các phim cùng thể loại Thanh xuân và Học đường
      if (
        cleanSlug === 'hoc-duong' ||
        cleanSlug === 'phim-hoc-duong' ||
        cleanSlug === 'thanh-xuan-hoc-duong'
      ) {
        return hasAnyGenreSlug(m, ['thanh-xuan', 'hoc-duong']);
      }

      // Mục Phim Hành Động: tập hợp các phim cùng thể loại Tội phạm, Giật gân, Hành động
      if (cleanSlug === 'hanh-dong' || cleanSlug === 'phim-hanh-dong') {
        return hasAnyGenreSlug(m, ['toi-pham', 'giat-gan', 'hanh-dong']);
      }

      // Mục Phim Cổ Trang
      if (cleanSlug === 'co-trang' || cleanSlug === 'phim-co-trang' || cleanSlug === 'dam-my-co-trang') {
        return hasAnyGenreSlug(m, ['co-trang', 'kiem-hiep', 'tien-hiep']);
      }

      const movieGenres = getNormalizedGenreSlugs(m);
      if (movieGenres.has(cleanSlug)) return true;

      const mGenres = (m.genres || '').toLowerCase();
      const slugifiedGenres = slugifyVietnamese(m.genres || '');
      return slugifiedGenres.includes(cleanSlug) || mGenres.includes(slugKeyword);
    });

    return filtered.slice(0, targetCount);
  }

  if (type === 'country') {
    const res = await getMoviesByCountry(slug, 1);
    return res.items.slice(0, targetCount);
  }

  const res = await getMoviesByType(slug, 1);
  return res.items.slice(0, targetCount);
}

export async function getBLMoviesFromSheet(page: number = 1): Promise<ApiResponseList> {
  const all = await getAllBLMovies();
  return paginateItems(all, page, ITEMS_PER_PAGE);
}

function extractMovieTypeSlug(movie: MovieItem | MovieDetail): string {
  const rawType = (movie.type || '').trim();
  if (rawType && rawType.toLowerCase() !== 'đang cập nhật') {
    return slugifyVietnamese(rawType);
  }
  const catType = (movie as any)?.category?.type?.list?.[0];
  if (catType?.id) return String(catType.id).toLowerCase().trim();
  if (catType?.name) return slugifyVietnamese(String(catType.name));
  return '';
}

function extractMovieGenreSet(movie: MovieItem | MovieDetail): Set<string> {
  const genreSet = new Set<string>();

  if (movie.category) {
    try {
      const catEntries = Object.entries(movie.category as Record<string, any>);
      catEntries.forEach(([key, group]) => {
        const gName = String(group?.group?.name || '').toLowerCase();
        const isGenreGroup =
          key === 'genre' || gName.includes('thể loại') || gName.includes('the loai');
        if (isGenreGroup && Array.isArray(group?.list)) {
          group.list.forEach((item: any) => {
            const name = String(item?.name || '').trim().toLowerCase();
            const id = String(item?.id || '').trim().toLowerCase();
            if (name && name !== 'đang cập nhật') {
              genreSet.add(name);
              genreSet.add(slugifyVietnamese(name));
            }
            if (id && id !== 'dang-cap-nhat') {
              genreSet.add(id);
            }
          });
        }
      });
    } catch {
      // ignore
    }
  }

  const rawGenres = (movie as any).genres;
  if (typeof rawGenres === 'string' && rawGenres.trim()) {
    rawGenres.split(/[,/|]/).forEach((g: string) => {
      const trimmed = g.trim().toLowerCase();
      if (trimmed && trimmed !== 'đang cập nhật') {
        genreSet.add(trimmed);
        genreSet.add(slugifyVietnamese(trimmed));
      }
    });
  }

  // Loại bỏ các nhãn quá chung chung để khớp đúng thể loại cụ thể
  ['đam mỹ', 'dam-my', 'bl', 'all', 'phim bộ', 'phim lẻ', 'phim-bo', 'phim-le', 'phim ai', 'phim-ai'].forEach(
    (generic) => genreSet.delete(generic)
  );

  return genreSet;
}

function countSharedGenres(targetGenres: string[], candidateSet: Set<string>): number {
  let score = 0;
  for (const g of targetGenres) {
    if (candidateSet.has(g)) {
      score += 1;
      continue;
    }
    if (g.length >= 3) {
      for (const cg of candidateSet) {
        if (cg.includes(g) || g.includes(cg)) {
          score += 1;
          break;
        }
      }
    }
  }
  return score;
}

export async function getRelatedMovies(detail: MovieDetail, targetCount = 30): Promise<MovieItem[]> {
  const all = await getAllBLMovies();
  const currentSlug = detail.slug;
  const currentId = detail.id;

  const currentTypeSlug = extractMovieTypeSlug(detail);
  const currentGenres = Array.from(extractMovieGenreSet(detail));

  const sameTypeAndGenre: Array<{ movie: MovieItem; score: number; order: number }> = [];
  const sameTypeOnly: MovieItem[] = [];
  const sameGenreOnly: Array<{ movie: MovieItem; score: number; order: number }> = [];
  const others: MovieItem[] = [];

  all.forEach((m, index) => {
    if (m.slug === currentSlug || m.id === currentId) return;

    const candTypeSlug = extractMovieTypeSlug(m);
    const isSameType = Boolean(currentTypeSlug && candTypeSlug && candTypeSlug === currentTypeSlug);

    const candGenreSet = extractMovieGenreSet(m);
    const sharedGenreCount =
      currentGenres.length > 0 ? countSharedGenres(currentGenres, candGenreSet) : 0;
    const isSameGenre = sharedGenreCount > 0;

    if (isSameType && isSameGenre) {
      sameTypeAndGenre.push({ movie: m, score: sharedGenreCount, order: index });
    } else if (isSameType) {
      sameTypeOnly.push(m);
    } else if (isSameGenre) {
      sameGenreOnly.push({ movie: m, score: sharedGenreCount, order: index });
    } else {
      others.push(m);
    }
  });

  // Ưu tiên hàng đầu: cùng phân loại VÀ cùng thể loại (nhiều thể loại trùng hơn, cùng mức thì phim mới nhất lên trước)
  const prioritizedBoth = sameTypeAndGenre
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.order - b.order))
    .map((x) => x.movie);

  if (prioritizedBoth.length >= targetCount) {
    return prioritizedBoth.slice(0, targetCount);
  }

  // Bổ sung tiếp các phim cùng phân loại, sau đó cùng thể loại (giữ thứ tự mới nhất lên trước)
  const prioritizedSameGenre = sameGenreOnly
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.order - b.order))
    .map((x) => x.movie);

  const combined = [...prioritizedBoth, ...sameTypeOnly, ...prioritizedSameGenre];
  if (combined.length > 0) {
    return combined.slice(0, targetCount);
  }

  return others.slice(0, targetCount);
}


