import { CategoryGroup, MovieDetail } from '../types/movie';
import { ComicItem } from '../types/comic';
import { NovelItem } from '../types/novel';
import { extractMainTitle } from '../utils/slug';

export const SITE_NAME = 'BLSub';
export const SITE_DOMAIN = 'https://blsub.top';
export const APP_AVATAR_URL =
  'https://i.postimg.cc/mDbBJ4SG/z6859167247794-6d9c3bca7be3f1d827aeba837e8c845a.jpg';

const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

/**
 * Safely set or create a meta tag by name or property
 */
function setMetaTag(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

/**
 * Set or update the canonical link tag
 */
function setCanonicalUrl(url: string) {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

/**
 * Control robots directive (index/noindex) per page type
 */
export function setRobotsMeta(robots: string = DEFAULT_ROBOTS) {
  setMetaTag('name', 'robots', robots);
  setMetaTag('name', 'googlebot', robots);
  setMetaTag('name', 'bingbot', robots);
}

/**
 * Inject or update a JSON-LD structured data script tag
 */
export function setJsonLd(scriptId: string, data: Record<string, unknown> | null) {
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!data) {
    if (script) script.remove();
    return;
  }

  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

/**
 * Strip HTML tags and normalize whitespace
 */
export function stripPlainText(raw?: string): string {
  if (!raw) return '';
  return String(raw)
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Convert various Vietnamese/ISO date formats into ISO-8601 date string for Schema.org
 */
export function toIsoDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = String(raw).trim();
  if (!s || s.toLowerCase() === 'vừa cập nhật' || s.toLowerCase() === 'đang cập nhật') {
    return undefined;
  }
  const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
  if (dmy) {
    const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const parsed = Date.parse(s);
  if (!isNaN(parsed)) return new Date(parsed).toISOString();
  return undefined;
}

/**
 * Build a clean SEO <title> strictly <= 60 characters when possible
 */
export function buildPageTitle(
  mainName: string,
  suffix: string,
  maxLength = 60
): string {
  const cleanName = extractMainTitle(mainName) || mainName.trim();
  const full = `${cleanName}${suffix}`;
  if (full.length <= maxLength) return full;

  const shortSuffix = ` | ${SITE_NAME}`;
  if (cleanName.length + shortSuffix.length <= maxLength) {
    return `${cleanName}${shortSuffix}`;
  }

  const allowedNameLen = Math.max(12, maxLength - shortSuffix.length - 1);
  const sliced = cleanName.slice(0, allowedNameLen);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmedName = (lastSpace > 10 ? sliced.slice(0, lastSpace) : sliced).trim();
  return `${trimmedName}…${shortSuffix}`;
}

/**
 * Generate a 140–160 character meta description cut cleanly at sentence/word boundary
 */
export function buildMetaDescription(
  rawText: string | undefined,
  fallback: string,
  minLen = 140,
  maxLen = 160
): string {
  const clean = stripPlainText(rawText);
  const base = clean.length >= 40 ? clean : stripPlainText(fallback);
  if (base.length <= maxLen) return base;

  const slice = base.slice(0, maxLen);
  // Prefer ending at sentence punctuation near the end of the range
  const lastSentenceIdx = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
    slice.lastIndexOf('。')
  );
  if (lastSentenceIdx >= minLen - 35) {
    return slice.slice(0, lastSentenceIdx + 1).trim();
  }

  // Otherwise cut cleanly on a word boundary
  const lastSpace = slice.lastIndexOf(' ');
  const candidate = lastSpace > 80 ? slice.slice(0, lastSpace) : slice;
  return `${candidate.replace(/[,;:\s-]+$/, '')}...`;
}

/**
 * Resolve current origin safely
 */
export function getSiteOrigin(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return SITE_DOMAIN;
}

/**
 * Build a self-referencing canonical URL.
 * Preserves ?page=N for pagination, strips tracking/filter/sort params.
 */
export function buildCanonicalUrl(pathname?: string, page?: number): string {
  const origin = getSiteOrigin();
  const rawPath =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const cleanPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath || '/';
  const pageNum =
    page ??
    (typeof window !== 'undefined'
      ? Number(new URLSearchParams(window.location.search).get('page') || '0')
      : 0);

  if (pageNum && pageNum > 1) {
    return `${origin}${cleanPath}?page=${pageNum}`;
  }
  return `${origin}${cleanPath}`;
}

export interface DynamicSeoOptions {
  title?: string;
  description?: string;
  keywords?: string;
  url?: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'video.movie' | 'video.tv_show' | 'article' | 'book';
  robots?: string;
}

const DEFAULT_SEO = {
  title: `BLSub.top – Phim BL Vietsub, Truyện Tranh & Tiểu Thuyết Đam Mỹ`,
  description:
    'BLSub.top - Đọc truyện tranh BL, tiểu thuyết đam mỹ và xem phim BL Vietsub chất lượng cao miễn phí trên điện thoại. Cập nhật manhua, manhwa mới mỗi ngày.',
  keywords:
    'BLSub, BLSub.top, truyện tranh BL, đọc truyện đam mỹ, manhua đam mỹ, xem phim BL vietsub, tiểu thuyết đam mỹ, webtoon BL, boys love',
  url: getSiteOrigin(),
  image: APP_AVATAR_URL,
};

/**
 * Updates browser title and standard SEO Meta / Open Graph / Twitter tags
 */
export function updateSEO(options: DynamicSeoOptions = {}) {
  const title = options.title || DEFAULT_SEO.title;
  const description = options.description || DEFAULT_SEO.description;
  const keywords = options.keywords || DEFAULT_SEO.keywords;
  const url = options.url || buildCanonicalUrl();
  const image = options.image || DEFAULT_SEO.image;
  const imageAlt = options.imageAlt || title;
  const type = options.type || 'website';
  const robots = options.robots || DEFAULT_ROBOTS;

  document.title = title;

  setMetaTag('name', 'description', description);
  setMetaTag('name', 'keywords', keywords);
  setRobotsMeta(robots);
  setCanonicalUrl(url);

  // Open Graph
  setMetaTag('property', 'og:site_name', SITE_NAME);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:image', image);
  setMetaTag('property', 'og:image:secure_url', image);
  setMetaTag('property', 'og:image:alt', imageAlt);
  setMetaTag('property', 'og:url', url);
  setMetaTag('property', 'og:type', type);
  setMetaTag('property', 'og:locale', 'vi_VN');

  // Twitter Cards
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', image);
  setMetaTag('name', 'twitter:image:alt', imageAlt);
}

/**
 * Clear detail-specific schemas when navigating back to hub/list pages
 */
export function clearDetailSchemas() {
  setJsonLd('schema-movie-jsonld', null);
  setJsonLd('schema-comic-jsonld', null);
  setJsonLd('schema-novel-jsonld', null);
  setJsonLd('schema-faq-jsonld', null);
}

/**
 * Injects dynamic Schema.org Movie / TVSeries JSON-LD (NO fabricated ratings or fake counts)
 */
export function injectMovieSchema(movie: MovieDetail, currentEpisodeName?: string) {
  if (!movie) return;

  const baseDomain = getSiteOrigin();
  let canonicalPath = `/phim/${movie.slug}/tap-1`;
  if (typeof window !== 'undefined') {
    const parts = window.location.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
    if (parts[0] === 'phim' && parts[1] === movie.slug && parts[2] && parts[2] !== 'tap-1') {
      canonicalPath = `/phim/${movie.slug}/${parts[2]}`;
    }
  }
  const currentUrl = buildCanonicalUrl(canonicalPath);

  const genresList: string[] = [];
  if (movie.category) {
    try {
      const catValues = Object.values(movie.category) as CategoryGroup[];
      for (const group of catValues) {
        if (group.group?.name?.toLowerCase().includes('thể loại') && group.list) {
          group.list.forEach((item) => {
            if (item.name && item.name.toLowerCase() !== 'đang cập nhật') {
              genresList.push(item.name);
            }
          });
        }
      }
    } catch {
      // ignore
    }
  }
  if (genresList.length === 0 && movie.genres) {
    movie.genres
      .split(/[,/|]/)
      .map((g) => g.trim())
      .filter((g) => g && g.toLowerCase() !== 'đang cập nhật')
      .forEach((g) => genresList.push(g));
  }

  let countryName =
    movie.country && movie.country.toLowerCase() !== 'đang cập nhật' ? movie.country : '';
  if (!countryName && movie.category) {
    try {
      const catValues = Object.values(movie.category) as CategoryGroup[];
      for (const group of catValues) {
        if (group.group?.name?.toLowerCase().includes('quốc gia') && group.list?.[0]) {
          countryName = group.list[0].name;
        }
      }
    } catch {
      // ignore
    }
  }

  const movieDisplayName = (movie.ten_viet || movie.name || '').trim();
  const rawDescription = movie.mo_ta_seo || movie.noi_dung || movie.description || '';
  const fallbackDesc = `Xem phim ${movieDisplayName} BL Vietsub${
    genresList.length > 0 ? ` thể loại ${genresList.slice(0, 2).join(', ')}` : ''
  }${countryName ? ` (${countryName})` : ''} miễn phí trên điện thoại tại ${SITE_NAME}.`;
  const cleanDescription = stripPlainText(rawDescription) || fallbackDesc;
  const pageDesc = buildMetaDescription(rawDescription, fallbackDesc);

  const actors =
    movie.dien_vien && movie.dien_vien.toLowerCase() !== 'đang cập nhật'
      ? movie.dien_vien
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
          .map((name) => ({ '@type': 'Person', name }))
      : movie.casts && movie.casts.toLowerCase() !== 'đang cập nhật'
      ? movie.casts
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
          .map((name) => ({ '@type': 'Person', name }))
      : undefined;

  const isSeries =
    movie.type?.toLowerCase().includes('bộ') ||
    (movie.total_episodes !== undefined && Number(movie.total_episodes) > 1);
  const dateModified = toIsoDate(movie.updated_at || movie.modified);
  const posterImage = movie.poster_url || movie.thumb_url || APP_AVATAR_URL;

  const schemaMovie: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': isSeries ? 'TVSeries' : 'Movie',
    '@id': `${currentUrl}#movie`,
    name: movieDisplayName,
    alternateName: movie.original_name || undefined,
    url: currentUrl,
    image: posterImage,
    description: cleanDescription.slice(0, 500),
    dateModified: dateModified || undefined,
    genre: genresList.length > 0 ? genresList : ['Đam Mỹ', 'BL'],
    inLanguage: 'vi',
    subtitleLanguage: 'vi',
    countryOfOrigin: countryName
      ? { '@type': 'Country', name: countryName }
      : undefined,
    actor: actors && actors.length > 0 ? actors : undefined,
    numberOfEpisodes:
      isSeries && movie.total_episodes && Number(movie.total_episodes) > 0
        ? Number(movie.total_episodes)
        : undefined,
    publisher: {
      '@type': 'Organization',
      '@id': `${baseDomain}/#organization`,
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: APP_AVATAR_URL,
      },
    },
  };

  setJsonLd('schema-movie-jsonld', schemaMovie);
  setJsonLd('schema-comic-jsonld', null);
  setJsonLd('schema-novel-jsonld', null);

  let epPart = '';
  if (currentEpisodeName && currentEpisodeName.trim()) {
    const rawEp = currentEpisodeName.trim();
    epPart = /^\d+$/.test(rawEp) ? ` Tập ${rawEp}` : ` ${rawEp}`;
  }

  const pageTitle = buildPageTitle(
    `${movieDisplayName}${epPart}`,
    ` – Xem phim BL Vietsub | ${SITE_NAME}`
  );
  const customKeywords =
    movie.tu_khoa ||
    `${movieDisplayName}, xem phim ${movieDisplayName} vietsub, ${movie.original_name || ''}, phim BL vietsub, ${genresList.join(', ')}${countryName ? `, phim BL ${countryName}` : ''}`;

  updateSEO({
    title: pageTitle,
    description: pageDesc,
    keywords: customKeywords,
    image: posterImage,
    imageAlt: `${movieDisplayName} – Phim BL ${genresList.slice(0, 2).join(', ') || 'Đam Mỹ'} Vietsub`,
    url: currentUrl,
    type: isSeries ? 'video.tv_show' : 'video.movie',
  });
}

/**
 * Injects dynamic Schema.org ComicSeries JSON-LD (NO fabricated ratings)
 */
export function injectComicSchema(comic: ComicItem, chaptersCount?: number) {
  if (!comic) return;

  const baseDomain = getSiteOrigin();
  const currentUrl = buildCanonicalUrl(`/truyen-tranh/${comic.slug}`);
  const title = (comic.ten_truyen || comic.title || '').trim();
  const authorName =
    comic.author && comic.author.toLowerCase() !== 'đang cập nhật'
      ? comic.author
      : undefined;
  const genres = comic.genres?.filter(Boolean) || ['Đam Mỹ', 'BL'];
  const rawDesc = comic.mo_ta_seo || comic.noi_dung || comic.synopsis || '';
  const fallbackDesc = `Đọc truyện tranh BL ${title}${
    authorName ? ` của tác giả ${authorName}` : ''
  }, thể loại ${genres.slice(0, 2).join(', ')}. Cập nhật chương mới liên tục, hình ảnh sắc nét trên điện thoại tại ${SITE_NAME}.`;
  const cleanDescription = stripPlainText(rawDesc) || fallbackDesc;
  const pageDesc = buildMetaDescription(rawDesc, fallbackDesc);
  const dateModified = toIsoDate(comic.updated_at || comic.updatedAt);
  const coverImage = comic.anh_bia || comic.cover || APP_AVATAR_URL;

  const schemaComic: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ComicSeries',
    '@id': `${currentUrl}#comic`,
    name: title,
    url: currentUrl,
    image: coverImage,
    description: cleanDescription.slice(0, 500),
    author: authorName ? { '@type': 'Person', name: authorName } : undefined,
    genre: genres,
    inLanguage: 'vi',
    dateModified: dateModified || undefined,
    numberOfIssues:
      typeof chaptersCount === 'number' && chaptersCount > 0 ? chaptersCount : undefined,
    publisher: {
      '@type': 'Organization',
      '@id': `${baseDomain}/#organization`,
      name: SITE_NAME,
    },
  };

  setJsonLd('schema-comic-jsonld', schemaComic);
  setJsonLd('schema-movie-jsonld', null);
  setJsonLd('schema-novel-jsonld', null);

  const pageTitle = buildPageTitle(title, ` – Đọc truyện tranh BL online | ${SITE_NAME}`);
  const keywords =
    comic.tu_khoa ||
    `${title}, ${title} manhua, đọc truyện tranh ${title}, truyện tranh BL, đọc truyện đam mỹ, ${genres.join(', ')}`;

  updateSEO({
    title: pageTitle,
    description: pageDesc,
    keywords,
    image: coverImage,
    imageAlt: `${title} – Truyện tranh BL ${genres.slice(0, 2).join(', ')}`,
    url: currentUrl,
    type: 'article',
  });
}

/**
 * Injects dynamic Schema.org Book JSON-LD for novels (NO fabricated ratings)
 */
export function injectNovelSchema(novel: NovelItem, chaptersCount?: number) {
  if (!novel) return;

  const baseDomain = getSiteOrigin();
  const currentUrl = buildCanonicalUrl(`/tieu-thuyet/${novel.slug}`);
  const title = (novel.ten_truyen || novel.title || '').trim();
  const authorName =
    novel.author && novel.author.toLowerCase() !== 'đang cập nhật'
      ? novel.author
      : undefined;
  const genres = novel.genres?.filter(Boolean) || ['Đam Mỹ', 'BL'];
  const rawDesc = novel.mo_ta_seo || novel.noi_dung || novel.synopsis || '';
  const fallbackDesc = `Đọc tiểu thuyết đam mỹ ${title}${
    authorName ? ` của tác giả ${authorName}` : ''
  }, thể loại ${genres.slice(0, 2).join(', ')}. Bản dịch mượt mà, dễ đọc trên điện thoại tại ${SITE_NAME}.`;
  const cleanDescription = stripPlainText(rawDesc) || fallbackDesc;
  const pageDesc = buildMetaDescription(rawDesc, fallbackDesc);
  const dateModified = toIsoDate(novel.updated_at || novel.updatedAt);
  const coverImage = novel.anh_bia || novel.cover || APP_AVATAR_URL;

  const schemaNovel: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    '@id': `${currentUrl}#book`,
    name: title,
    url: currentUrl,
    image: coverImage,
    description: cleanDescription.slice(0, 500),
    author: authorName ? { '@type': 'Person', name: authorName } : undefined,
    genre: genres,
    inLanguage: 'vi',
    bookFormat: 'https://schema.org/EBook',
    dateModified: dateModified || undefined,
    numberOfPages:
      typeof chaptersCount === 'number' && chaptersCount > 0 ? chaptersCount : undefined,
    publisher: {
      '@type': 'Organization',
      '@id': `${baseDomain}/#organization`,
      name: SITE_NAME,
    },
  };

  setJsonLd('schema-novel-jsonld', schemaNovel);
  setJsonLd('schema-movie-jsonld', null);
  setJsonLd('schema-comic-jsonld', null);

  const pageTitle = buildPageTitle(title, ` – Đọc tiểu thuyết BL | ${SITE_NAME}`);
  const keywords =
    novel.tu_khoa ||
    `${title}, đọc tiểu thuyết ${title}, tiểu thuyết đam mỹ, truyện chữ BL, ${genres.join(', ')}`;

  updateSEO({
    title: pageTitle,
    description: pageDesc,
    keywords,
    image: coverImage,
    imageAlt: `${title} – Tiểu thuyết đam mỹ ${genres.slice(0, 2).join(', ')}`,
    url: currentUrl,
    type: 'book',
  });
}

/**
 * Injects Schema.org ItemList for list/hub/genre/country/ranking pages
 */
export function injectItemListSchema(
  listName: string,
  items: { name: string; url: string; image?: string }[]
) {
  if (!items || items.length === 0) {
    setJsonLd('schema-itemlist-jsonld', null);
    return;
  }
  const baseDomain = getSiteOrigin();
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    numberOfItems: items.length,
    itemListElement: items.slice(0, 24).map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      url: item.url.startsWith('http') ? item.url : `${baseDomain}${item.url}`,
      image: item.image || undefined,
    })),
  };
  setJsonLd('schema-itemlist-jsonld', schema);
}

/**
 * Injects Schema.org FAQPage ONLY when FAQ items are actually rendered on screen
 */
export function injectFaqSchema(faqs: { question: string; answer: string }[]) {
  if (!faqs || faqs.length === 0) {
    setJsonLd('schema-faq-jsonld', null);
    return;
  }
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
  setJsonLd('schema-faq-jsonld', schema);
}

/**
 * Injects Schema.org BreadcrumbList for rich navigation snippets
 */
export function injectBreadcrumbSchema(items: { name: string; url?: string }[]) {
  const baseDomain = getSiteOrigin();

  const itemListElement = items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url
      ? item.url.startsWith('http')
        ? item.url
        : `${baseDomain}${item.url}`
      : baseDomain,
  }));

  const schemaBreadcrumbs: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${baseDomain}${typeof window !== 'undefined' ? window.location.pathname : '/'}#breadcrumbs`,
    itemListElement,
  };

  setJsonLd('schema-breadcrumb-jsonld', schemaBreadcrumbs);
}

/**
 * Resets SEO metadata to homepage or category listing default
 */
export function resetDefaultSEO(
  categoryLabel?: string,
  options?: { isNoIndex?: boolean; page?: number; description?: string }
) {
  const baseDomain = getSiteOrigin();
  const isNoIndex = Boolean(options?.isNoIndex);
  const page = options?.page;
  const canonicalUrl = buildCanonicalUrl(undefined, page);

  clearDetailSchemas();

  if (
    categoryLabel &&
    categoryLabel !== 'Phim Mới Cập Nhật' &&
    categoryLabel !== 'Tất Cả Phim BL' &&
    categoryLabel !== 'Bảng Tin Thảo Luận Boys Love'
  ) {
    const pageSuffix = page && page > 1 ? ` - Trang ${page}` : '';
    const title = buildPageTitle(
      `${categoryLabel}${pageSuffix}`,
      ` | ${SITE_NAME}`
    );
    const description = buildMetaDescription(
      options?.description,
      `Tổng hợp ${categoryLabel} chọn lọc hay nhất, cập nhật liên tục chất lượng cao và dễ xem trên điện thoại tại ${SITE_NAME}.`
    );

    updateSEO({
      title,
      description,
      url: canonicalUrl,
      image: APP_AVATAR_URL,
      type: 'website',
      robots: isNoIndex ? 'noindex, follow' : DEFAULT_ROBOTS,
    });

    injectBreadcrumbSchema([
      { name: 'Trang Chủ', url: '/' },
      {
        name: categoryLabel,
        url: typeof window !== 'undefined' ? window.location.pathname || '/' : '/',
      },
    ]);
  } else {
    const pageSuffix = page && page > 1 ? ` – Trang ${page}` : '';
    updateSEO({
      title: `${DEFAULT_SEO.title}${pageSuffix}`.slice(0, 65),
      description: DEFAULT_SEO.description,
      keywords: DEFAULT_SEO.keywords,
      url: page && page > 1 ? canonicalUrl : baseDomain,
      image: APP_AVATAR_URL,
      type: 'website',
      robots: isNoIndex ? 'noindex, follow' : DEFAULT_ROBOTS,
    });

    injectBreadcrumbSchema([{ name: 'Trang Chủ', url: '/' }]);
  }
}
