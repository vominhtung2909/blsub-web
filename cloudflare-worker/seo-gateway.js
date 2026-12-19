/**
 * BLSub.top — Cloudflare Worker SEO Gateway (blsub-seo-gateway)
 *
 * Tính năng chính:
 * 1. Chèn sẵn <title>, meta description, robots, canonical, Open Graph, Twitter Card,
 *    JSON-LD (WebSite, Organization, BreadcrumbList, ComicSeries/Book/TVSeries/Movie,
 *    ItemList, FAQPage) và HTML nội dung chính (H1, ảnh bìa + alt, mô tả, liên kết nội bộ, FAQ)
 *    vào <div id="root"> cho MỌI người dùng và bot giống hệt nhau (KHÔNG cloaking).
 * 2. Chống vòng lặp vô tận (Infinite Loop) bằng cách tách rõ SITE_DOMAIN và ORIGIN_URL.
 * 3. Sinh động GET /sitemap.xml trực tiếp từ 3 tab Google Sheets (Phim, TruyenTranh, TieuThuyet)
 *    qua SHEET_ID 1ja01x5QVafNjTDrkNMwACGPO9E1q1jVQkslrrNL6Xgg (kèm fallback sang CSV publish cũ),
 *    cache edge 1 giờ (max-age=3600) bằng caches.default.
 * 4. Sinh động /robots.txt, HTTP 301 cho slug cũ/tên phụ trong ngoặc, HTTP 404 thật cho URL sai.
 */

const CONFIG = {
  SITE_NAME: 'BLSub',
  SITE_BRAND_DOMAIN: 'BLSub.top',
  // Domain công khai dùng cho canonical, Open Graph, JSON-LD và sitemap.xml
  SITE_DOMAIN: 'https://blsub.top',
  // ⚠️ CHỐNG VÒNG LẶP VÔ TẬN:
  // TUYỆT ĐỐI KHÔNG đặt ORIGIN_URL trùng https://blsub.top nếu Worker đang gắn route blsub.top/*.
  // Hãy thay bằng link host gốc của bản build tĩnh (Cloudflare Pages / Vercel / GitHub Pages).
  ORIGIN_URL: 'DAN_LINK_HOST_GOC_CUA_WEB_TINH',
  DEFAULT_OG_IMAGE:
    'https://i.postimg.cc/mDbBJ4SG/z6859167247794-6d9c3bca7be3f1d827aeba837e8c845a.jpg',

  // Google Sheet ID chính dùng chung cho 3 tab: Phim, TruyenTranh, TieuThuyet
  SHEET_ID: '1ja01x5QVafNjTDrkNMwACGPO9E1q1jVQkslrrNL6Xgg',
  SHEET_TABS: {
    movies: 'Phim',
    comics: 'TruyenTranh',
    novels: 'TieuThuyet',
  },

  // Nguồn CSV "Publish to web" dự phòng (đồng bộ đúng với src/services/sheet*.ts của web)
  FALLBACK_SHEETS: {
    movies:
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGo-5Icf_04efclMe9DXReh3AXZo_eTzo8ksVpCIM6K4F3Eor1Yga8wfrDKpa4p7y4oE6f2RUMfggr/pub?output=csv',
    comics:
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGo-5Icf_04efclMe9DXReh3AXZo_eTzo8ksVpCIM6K4F3Eor1Yga8wfrDKpa4p7y4oE6f2RUMfggr/pub?gid=2111833565&single=true&output=csv',
    novels:
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGo-5Icf_04efclMe9DXReh3AXZo_eTzo8ksVpCIM6K4F3Eor1Yga8wfrDKpa4p7y4oE6f2RUMfggr/pub?gid=878582790&single=true&output=csv',
  },

  // Thời gian cache ở edge (giây)
  CACHE_TTL: {
    sheetData: 300, // 5 phút cho HTML SSR/meta
    sitemap: 3600, // 1 giờ (3600s) cho /sitemap.xml để hạn chế gọi Google Sheets
    html: 300, // 5 phút
  },
};

// Map 301 thủ công cho các slug đã đổi tên (thêm khi cần)
const SLUG_REDIRECTS = {
  // '/truyen-tranh/slug-cu': '/truyen-tranh/slug-moi',
};

const TRUST_PAGES = {
  '/gioi-thieu': {
    title: 'Giới thiệu về BLSub',
    desc: 'Tìm hiểu về BLSub.top – nền tảng tổng hợp phim BL Vietsub, truyện tranh BL và tiểu thuyết đam mỹ dành cho độc giả Việt Nam.',
    body: 'BLSub.top mang đến không gian gọn nhẹ, tối ưu cho điện thoại di động để bạn theo dõi phim BL Vietsub, truyện tranh BL (manhua, manhwa, manga) và tiểu thuyết đam mỹ có phân loại rõ ràng, không popup che nội dung và không đánh giá giả mạo.',
  },
  '/lien-he': {
    title: 'Liên hệ & Góp ý',
    desc: 'Kênh tiếp nhận báo lỗi tập/chương, đề xuất tác phẩm và trao đổi bản quyền tại BLSub.top.',
    body: 'Liên hệ ban quản trị qua email contact@blsub.top (hãy thay bằng email chính thức). Khi báo lỗi, vui lòng gửi kèm đường dẫn trang, số tập/chương và mô tả ngắn sự cố.',
  },
  '/chinh-sach-bao-mat': {
    title: 'Chính sách bảo mật',
    desc: 'Thông tin về cách BLSub.top xử lý dữ liệu lưu cục bộ trên trình duyệt và quyền riêng tư của người dùng.',
    body: 'BLSub.top tôn trọng quyền riêng tư của bạn. Các danh sách yêu thích và lịch sử đọc/xem được lưu cục bộ trên trình duyệt thiết bị. Website có thể sử dụng công cụ đo lường ẩn danh để cải thiện tốc độ và trải nghiệm.',
  },
  '/dieu-khoan-su-dung': {
    title: 'Điều khoản sử dụng',
    desc: 'Các quy định cơ bản khi truy cập, đọc truyện và xem phim trên nền tảng BLSub.top.',
    body: 'Người dùng cần tuân thủ nhãn cảnh báo độ tuổi (18+) với nội dung trưởng thành, tôn trọng cộng đồng trong khu vực bình luận và không sử dụng các biện pháp kỹ thuật gây quá tải hệ thống.',
  },
  '/ban-quyen-dmca': {
    title: 'Bản quyền & DMCA',
    desc: 'Quy trình tiếp nhận và xử lý yêu cầu gỡ bỏ nội dung theo DMCA tại BLSub.top.',
    body: 'Nếu bạn là chủ sở hữu bản quyền và phát hiện nội dung vi phạm trên website, vui lòng gửi thông báo gồm đường dẫn cụ thể và bằng chứng sở hữu tới email bản quyền để chúng tôi xem xét và gỡ bỏ kịp thời.',
  },
};

const CORE_GENRE_INTROS = {
  abo: 'Thể loại ABO khai thác thế giới quan Alpha - Beta - Omega với tin tức tố đặc trưng, mối liên kết định mệnh và hành trình vượt qua định kiến. Khám phá bộ sưu tập truyện tranh BL, tiểu thuyết đam mỹ và phim BL ABO chọn lọc tại BLSub.top.',
  'trong-sinh':
    'Truyện đam mỹ trọng sinh hấp dẫn nhờ cốt truyện quay về quá khứ sửa chữa sai lầm, báo thù và trân trọng người thương. Cập nhật liên tục manhua, tiểu thuyết trọng sinh ngọt sủng và quyền mưu tại BLSub.top.',
  'vuon-truong':
    'Thể loại vườn trường đưa người đọc trở về thanh xuân tươi đẹp với rung động đầu đời trong trẻo, bạn cùng bàn và tình cảm nhẹ nhàng chữa lành. Xem danh sách phim, truyện tranh BL vườn trường tại BLSub.top.',
  'hoc-duong':
    'Phim và truyện BL học đường mang năng lượng tích cực với bối cảnh lớp học, câu lạc bộ và mùa thi đáng nhớ. Tổng hợp phim BL học đường Vietsub và truyện tranh sắc nét trên điện thoại.',
  'co-trang':
    'Đam mỹ cổ trang giàu chiều sâu với cung đình quyền mưu, giang hồ hiệp khách, tiên hiệp tu chân và tạo hình công phu. Khám phá manhua cổ trang, tiểu thuyết cổ đại và phim BL cổ trang Vietsub tại BLSub.top.',
  'do-thi':
    'Truyện đam mỹ đô thị phản ánh nhịp sống hiện đại công sở, showbiz và tình cảm trưởng thành đầy cuốn hút. Theo dõi trọn bộ truyện tranh BL và tiểu thuyết đô thị mới nhất tại BLSub.top.',
};

const ADULT_KEYWORDS = ['18+', 'r18', 'cao h', 'h+', 'nsfw', 'adult', 'giam cầm', 'hắc bang'];

const STATIC_EXTENSIONS_RE =
  /\.(?:js|mjs|css|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|json|map|txt|webmanifest)$/i;

/* =========================== Helpers =========================== */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function stripTags(raw) {
  return String(raw || '')
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMainTitle(text) {
  if (!text) return '';
  const s = String(text).trim();
  const stripped = s
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*\[[^\]]*\]\s*/g, ' ')
    .replace(/\s*（[^）]*）\s*/g, ' ')
    .replace(/\s*【[^】]*】\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped || s;
}

/**
 * Đồng bộ chính xác với hàm toSlug() trong src/utils/slug.ts
 */
function toSlug(text) {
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

function toStorySlug(text) {
  const main = extractMainTitle(text);
  return toSlug(main) || toSlug(text);
}

function buildTitle(name, suffix, maxLen = 60) {
  const clean = extractMainTitle(name) || String(name || '').trim();
  const full = `${clean}${suffix}`;
  if (full.length <= maxLen) return full;
  const shortSuffix = ` | ${CONFIG.SITE_NAME}`;
  if (clean.length + shortSuffix.length <= maxLen) return `${clean}${shortSuffix}`;
  const allowed = Math.max(12, maxLen - shortSuffix.length - 1);
  const sliced = clean.slice(0, allowed);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 10 ? sliced.slice(0, lastSpace) : sliced).trim()}…${shortSuffix}`;
}

function buildMetaDescription(raw, fallback, minLen = 140, maxLen = 160) {
  const clean = stripTags(raw);
  const base = clean.length >= 40 ? clean : stripTags(fallback);
  if (base.length <= maxLen) return base;
  const slice = base.slice(0, maxLen);
  const lastSentence = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (lastSentence >= minLen - 35) return slice.slice(0, lastSentence + 1).trim();
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 80 ? slice.slice(0, lastSpace) : slice).replace(/[,;:\s-]+$/, '')}...`;
}

function toIsoDate(raw) {
  if (!raw) return undefined;
  const s = String(raw).trim();
  if (!s) return undefined;
  const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
  if (dmy) {
    const d = new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])));
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const t = Date.parse(s);
  return isNaN(t) ? undefined : new Date(t).toISOString();
}

function splitTags(raw) {
  return String(raw || '')
    .split(/[,;|/]/)
    .map((x) => x.trim())
    .filter((x) => x && x.toLowerCase() !== 'đang cập nhật');
}

function isAdultItem(genres, flag, title) {
  const f = String(flag || '').toLowerCase().trim();
  if (['1', 'true', 'yes', 'co', 'có', '18+', 'r18'].includes(f)) return true;
  const hay = `${(genres || []).join(' ')} ${f} ${title || ''}`.toLowerCase();
  return ADULT_KEYWORDS.some((kw) => hay.includes(kw));
}

function parseFaq(rawFaq) {
  if (!rawFaq || !String(rawFaq).trim()) return [];
  const trimmed = String(rawFaq).trim();
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) {
        return arr
          .map((item) => ({
            question: String(item?.question || item?.q || '').trim(),
            answer: String(item?.answer || item?.a || '').trim(),
          }))
          .filter((x) => x.question && x.answer)
          .slice(0, 6);
      }
    } catch {
      // fall through
    }
  }
  return trimmed
    .split(/\r?\n|;;/)
    .map((line) => line.split('|'))
    .filter((parts) => parts.length >= 2)
    .map((parts) => ({
      question: parts[0].replace(/^(?:Q|Hỏi)\s*[:.]\s*/i, '').trim(),
      answer: parts.slice(1).join('|').replace(/^(?:A|Đáp)\s*[:.]\s*/i, '').trim(),
    }))
    .filter((x) => x.question && x.answer)
    .slice(0, 6);
}

/* =========================== Kiểm tra chống lặp vô tận =========================== */

function normalizeOriginUrl(raw) {
  return String(raw || '').trim().replace(/\/+$/, '');
}

function isValidDistinctOrigin(originUrl, siteDomain) {
  if (!originUrl || originUrl.includes('DAN_LINK_HOST_GOC_CUA_WEB_TINH')) {
    return {
      ok: false,
      reason:
        'Chưa cấu hình ORIGIN_URL (host gốc web tĩnh). Hãy cập nhật ORIGIN_URL trong wrangler.toml hoặc seo-gateway.js.',
    };
  }
  try {
    const o = new URL(originUrl);
    const s = new URL(siteDomain);
    if (o.hostname.toLowerCase() === s.hostname.toLowerCase()) {
      return {
        ok: false,
        reason:
          'ORIGIN_URL đang trùng với SITE_DOMAIN (blsub.top). Để tránh vòng lặp vô tận khi gắn route blsub.top/*, hãy trỏ ORIGIN_URL về domain gốc của host web tĩnh.',
      };
    }
    return { ok: true, origin: `${o.protocol}//${o.host}${o.pathname.replace(/\/+$/, '')}` };
  } catch {
    return {
      ok: false,
      reason: 'ORIGIN_URL không phải URL hợp lệ (phải bắt đầu bằng https://).',
    };
  }
}

/* =========================== RFC-4180 CSV Parser =========================== */

function parseCsvRows(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length === 0) return [];

  const headers = rows[0].map((h) => String(h || '').trim().toLowerCase());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = String(cols[idx] ?? '').trim();
    });
    return obj;
  });
}

function countEpisodesFromRow(raw) {
  const candidates = [
    raw.episodes_x || raw.episodes_twitter || raw.episodes_vip || raw.server_x || raw.x_vip || '',
    raw.episodes_telegram || raw.episodes_tg || raw.telegram || raw.episodes_dailymotion || '',
    raw.episodes_okru || raw.episodes_ok_ru || raw.okru || '',
    raw.episodes_doodstream || raw.episodes_dood || raw.doodstream || raw.dood || '',
  ];
  let maxCount = 0;
  for (const rawJson of candidates) {
    if (!rawJson || typeof rawJson !== 'string') continue;
    try {
      const parsed = JSON.parse(rawJson.trim());
      if (Array.isArray(parsed) && parsed.length > maxCount) {
        maxCount = parsed.length;
        continue;
      }
    } catch {
      // Fallback đếm sơ bộ nếu JSON có lỗi dấu phẩy cuối
    }
    const objMatches = rawJson.match(/\{\s*"(?:title|Title|name|url|Url|link)"/g);
    if (objMatches && objMatches.length > maxCount) {
      maxCount = objMatches.length;
    }
  }
  const declaredCount = parseInt(String(raw.so_tap || raw.total_episodes || '0').replace(/\D/g, ''), 10);
  if (!isNaN(declaredCount) && declaredCount > maxCount && declaredCount <= 500) {
    maxCount = declaredCount;
  }
  return maxCount > 0 ? maxCount : 1;
}

function normalizeStoryRow(raw, kind) {
  const title =
    raw.ten_truyen ||
    raw.ten_viet ||
    raw.ten_phim ||
    raw.name ||
    raw.title ||
    '';
  if (!title) return null;
  const stt = String(raw.stt || raw.id || '').trim();
  const fullSlug = toSlug(title);
  const slug =
    kind === 'movies'
      ? raw.slug
        ? toSlug(raw.slug)
        : fullSlug || (stt ? `phim-${stt}` : '')
      : raw.slug
      ? toStorySlug(raw.slug)
      : toStorySlug(title);
  const cover =
    raw.anh_bia ||
    raw.poster_url ||
    raw.thumb_url ||
    raw.poster ||
    CONFIG.DEFAULT_OG_IMAGE;
  const genres = splitTags(raw.the_loai || raw.genres);
  const countries = splitTags(raw.quoc_gia || raw.country);
  return {
    kind,
    stt,
    title,
    slug,
    fullSlug,
    cover,
    author: raw.tac_gia || raw.author || '',
    genres: genres.length > 0 ? genres : ['Đam Mỹ', 'BL'],
    countries,
    status: raw.trang_thai || 'Đang cập nhật',
    synopsis: raw.noi_dung || raw.description || '',
    moTaSeo: raw.mo_ta_seo || '',
    tuKhoa: raw.tu_khoa || '',
    faq: raw.faq || '',
    canhBao18: raw.canh_bao_18 || '',
    updatedAt: toIsoDate(raw.updated_at || raw.modified),
    typeRaw: raw.loai || raw.type || '',
    totalEpisodes: raw.so_tap || raw.total_episodes || '',
    episodeCount: kind === 'movies' ? countEpisodesFromRow(raw) : 1,
  };
}

/**
 * Đọc dữ liệu Google Sheets theo thứ tự ưu tiên:
 * 1) gviz CSV theo SHEET_ID (1ja01x5QVafNjTDrkNMwACGPO9E1q1jVQkslrrNL6Xgg) & tên tab (Phim / TruyenTranh / TieuThuyet)
 * 2) Dự phòng sang link "Publish to web" (FALLBACK_SHEETS) mà web đang dùng
 */
async function fetchSheetItems(kind, env, ctx, ttlSeconds = CONFIG.CACHE_TTL.sheetData) {
  const sheetId = (env && env.SHEET_ID) || CONFIG.SHEET_ID;
  const tabName = CONFIG.SHEET_TABS[kind];
  const fallbackUrl = CONFIG.FALLBACK_SHEETS[kind];
  if (!tabName && !fallbackUrl) return [];

  const cache = caches.default;
  const cacheKey = new Request(`https://blsub-seo-cache.internal/sheet/${kind}`);
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const candidateUrls = [];
  if (sheetId && tabName) {
    candidateUrls.push(
      `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`
    );
  }
  if (fallbackUrl) {
    candidateUrls.push(fallbackUrl);
  }

  let items = [];
  for (const csvUrl of candidateUrls) {
    try {
      const res = await fetch(csvUrl, { cf: { cacheTtl: ttlSeconds } });
      if (!res.ok) continue;
      const text = await res.text();
      // Bỏ qua nếu Google trả về trang HTML đăng nhập thay vì CSV
      if (!text || /^\s*<!doctype html/i.test(text) || /^\s*<html/i.test(text)) {
        continue;
      }
      const parsed = parseCsvRows(text)
        .map((r) => normalizeStoryRow(r, kind))
        .filter(Boolean);
      if (parsed.length > 0) {
        // Chỉ thêm hậu tố -2, -3... khi có từ 2 mục trùng hoàn toàn slug
        const usedSlugs = new Set();
        items = parsed.map((item) => {
          const baseSlug = item.slug || (item.stt ? `phim-${item.stt}` : 'item');
          let uniqueSlug = baseSlug;
          let suffix = 2;
          while (usedSlugs.has(uniqueSlug)) {
            uniqueSlug = `${baseSlug}-${suffix}`;
            suffix += 1;
          }
          usedSlugs.add(uniqueSlug);
          return uniqueSlug === item.slug ? item : { ...item, slug: uniqueSlug };
        });
        break;
      }
    } catch {
      // Thử nguồn dự phòng tiếp theo
    }
  }

  if (items.length > 0) {
    const response = new Response(JSON.stringify(items), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': `public, max-age=${ttlSeconds}`,
      },
    });
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
  }

  return items;
}

/* =========================== Sitemaps & Robots =========================== */

function renderRobotsTxt(siteDomain) {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /tim-kiem',
    'Disallow: /*?q=',
    'Disallow: /*?search=',
    'Disallow: /*?sort=',
    'Disallow: /*?filter=',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /tim-kiem',
    'Disallow: /*?q=',
    'Disallow: /*?search=',
    'Disallow: /*?sort=',
    'Disallow: /*?filter=',
    '',
    'User-agent: Googlebot-Image',
    'Allow: /',
    '',
    `Sitemap: ${siteDomain}/sitemap.xml`,
    '',
  ].join('\n');
}

function xmlUrlEntry({ loc, lastmod, changefreq, priority, image, imageTitle }) {
  const parts = ['  <url>', `    <loc>${escapeXml(loc)}</loc>`];
  if (lastmod) parts.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
  if (changefreq) parts.push(`    <changefreq>${changefreq}</changefreq>`);
  if (priority) parts.push(`    <priority>${priority}</priority>`);
  if (image && /^https?:\/\//i.test(image)) {
    parts.push('    <image:image>');
    parts.push(`      <image:loc>${escapeXml(image)}</image:loc>`);
    if (imageTitle) parts.push(`      <image:title>${escapeXml(imageTitle)}</image:title>`);
    parts.push('    </image:image>');
  }
  parts.push('  </url>');
  return parts.join('\n');
}

/**
 * Sinh động GET /sitemap.xml trực tiếp từ 3 tab Google Sheets (Phim, TruyenTranh, TieuThuyet)
 * Cache edge 1 giờ (max-age=3600) bằng caches.default để không gọi Google Sheets quá nhiều.
 */
async function buildCombinedSitemapXml(siteDomain, env, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(`https://blsub-seo-cache.internal/sitemap-xml-v2`);
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const [movies, comics, novels] = await Promise.all([
    fetchSheetItems('movies', env, ctx, CONFIG.CACHE_TTL.sitemap),
    fetchSheetItems('comics', env, ctx, CONFIG.CACHE_TTL.sitemap),
    fetchSheetItems('novels', env, ctx, CONFIG.CACHE_TTL.sitemap),
  ]);

  const staticPaths = [
    ['/', 'daily', '1.0'],
    ['/truyen-tranh', 'daily', '0.9'],
    ['/tieu-thuyet', 'daily', '0.9'],
    ['/moi-cap-nhat', 'hourly', '0.85'],
    ['/xep-hang', 'daily', '0.8'],
    ['/gioi-thieu', 'monthly', '0.4'],
    ['/lien-he', 'monthly', '0.4'],
    ['/chinh-sach-bao-mat', 'monthly', '0.3'],
    ['/dieu-khoan-su-dung', 'monthly', '0.3'],
    ['/ban-quyen-dmca', 'monthly', '0.3'],
  ];

  const entries = staticPaths.map(([p, cf, pr]) =>
    xmlUrlEntry({ loc: `${siteDomain}${p}`, changefreq: cf, priority: pr })
  );

  const appendItems = (items, prefix) => {
    const seen = new Set();
    for (const item of items) {
      if (!item.slug || seen.has(item.slug)) continue;
      seen.add(item.slug);
      if (prefix === '/phim') {
        const epTotal = Math.max(1, Number(item.episodeCount) || 1);
        for (let ep = 1; ep <= epTotal; ep += 1) {
          entries.push(
            xmlUrlEntry({
              loc: `${siteDomain}/phim/${item.slug}/tap-${ep}`,
              lastmod: item.updatedAt,
              changefreq: 'weekly',
              priority: ep === 1 ? '0.8' : '0.6',
              image: item.cover,
              imageTitle: `${item.title} Tập ${ep} – ${item.genres.slice(0, 2).join(', ')}`,
            })
          );
        }
      } else {
        entries.push(
          xmlUrlEntry({
            loc: `${siteDomain}${prefix}/${item.slug}`,
            lastmod: item.updatedAt,
            changefreq: 'weekly',
            priority: '0.8',
            image: item.cover,
            imageTitle: `${item.title} – ${item.genres.slice(0, 2).join(', ')}`,
          })
        );
      }
    }
  };

  appendItems(movies, '/phim');
  appendItems(comics, '/truyen-tranh');
  appendItems(novels, '/tieu-thuyet');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>`;

  const response = new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, max-age=${CONFIG.CACHE_TTL.sitemap}, s-maxage=${CONFIG.CACHE_TTL.sitemap}`,
    },
  });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

async function handleSitemapRequest(pathname, siteDomain, env, ctx) {
  // Route chính: GET /sitemap.xml (xuất đầy đủ URL từ 3 tab Sheets, cache edge 1 giờ)
  if (pathname === '/sitemap.xml') {
    return buildCombinedSitemapXml(siteDomain, env, ctx);
  }

  const xmlHeaders = {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': `public, max-age=${CONFIG.CACHE_TTL.sitemap}, s-maxage=${CONFIG.CACHE_TTL.sitemap}`,
  };

  // Các sitemap tách riêng (tùy chọn khi muốn submit từng sitemap con)
  if (pathname === '/sitemap-pages.xml') {
    const staticPaths = [
      ['/', 'daily', '1.0'],
      ['/truyen-tranh', 'daily', '0.9'],
      ['/tieu-thuyet', 'daily', '0.9'],
      ['/moi-cap-nhat', 'hourly', '0.85'],
      ['/xep-hang', 'daily', '0.8'],
      ['/gioi-thieu', 'monthly', '0.4'],
      ['/lien-he', 'monthly', '0.4'],
      ['/chinh-sach-bao-mat', 'monthly', '0.3'],
      ['/dieu-khoan-su-dung', 'monthly', '0.3'],
      ['/ban-quyen-dmca', 'monthly', '0.3'],
    ];
    const entries = staticPaths.map(([p, cf, pr]) =>
      xmlUrlEntry({ loc: `${siteDomain}${p}`, changefreq: cf, priority: pr })
    );
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`,
      { headers: xmlHeaders }
    );
  }

  if (
    pathname === '/sitemap-phim.xml' ||
    pathname === '/sitemap-truyen-tranh.xml' ||
    pathname === '/sitemap-tieu-thuyet.xml'
  ) {
    const kind =
      pathname === '/sitemap-phim.xml'
        ? 'movies'
        : pathname === '/sitemap-truyen-tranh.xml'
        ? 'comics'
        : 'novels';
    const prefix =
      kind === 'movies' ? '/phim' : kind === 'comics' ? '/truyen-tranh' : '/tieu-thuyet';
    const items = await fetchSheetItems(kind, env, ctx, CONFIG.CACHE_TTL.sitemap);
    const seen = new Set();
    const entries = [];
    for (const item of items) {
      if (!item.slug || seen.has(item.slug)) continue;
      seen.add(item.slug);
      if (kind === 'movies') {
        const epTotal = Math.max(1, Number(item.episodeCount) || 1);
        for (let ep = 1; ep <= epTotal; ep += 1) {
          entries.push(
            xmlUrlEntry({
              loc: `${siteDomain}/phim/${item.slug}/tap-${ep}`,
              lastmod: item.updatedAt,
              changefreq: 'weekly',
              priority: ep === 1 ? '0.8' : '0.6',
              image: item.cover,
              imageTitle: `${item.title} Tập ${ep} – ${item.genres.slice(0, 2).join(', ')}`,
            })
          );
        }
      } else {
        entries.push(
          xmlUrlEntry({
            loc: `${siteDomain}${prefix}/${item.slug}`,
            lastmod: item.updatedAt,
            changefreq: 'weekly',
            priority: '0.8',
            image: item.cover,
            imageTitle: `${item.title} – ${item.genres.slice(0, 2).join(', ')}`,
          })
        );
      }
    }
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join('\n')}\n</urlset>`,
      { headers: xmlHeaders }
    );
  }

  if (pathname === '/sitemap-the-loai.xml') {
    const [movies, comics, novels] = await Promise.all([
      fetchSheetItems('movies', env, ctx, CONFIG.CACHE_TTL.sitemap),
      fetchSheetItems('comics', env, ctx, CONFIG.CACHE_TTL.sitemap),
      fetchSheetItems('novels', env, ctx, CONFIG.CACHE_TTL.sitemap),
    ]);
    const genreSlugs = new Set(Object.keys(CORE_GENRE_INTROS));
    const countrySlugs = new Set();
    for (const item of [...movies, ...comics, ...novels]) {
      item.genres.forEach((g) => {
        const s = toSlug(g);
        if (s) genreSlugs.add(s);
      });
      item.countries.forEach((c) => {
        const s = toSlug(c);
        if (s) countrySlugs.add(s);
      });
    }
    const entries = [
      ...[...genreSlugs].map((s) =>
        xmlUrlEntry({ loc: `${siteDomain}/the-loai/${s}`, changefreq: 'weekly', priority: '0.7' })
      ),
      ...[...countrySlugs].map((s) =>
        xmlUrlEntry({ loc: `${siteDomain}/quoc-gia/${s}`, changefreq: 'weekly', priority: '0.65' })
      ),
    ];
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`,
      { headers: xmlHeaders }
    );
  }

  return null;
}

/* =========================== SEO Page Resolver =========================== */

function baseGraph(siteDomain) {
  return [
    {
      '@type': 'Organization',
      '@id': `${siteDomain}/#organization`,
      name: CONFIG.SITE_NAME,
      alternateName: [CONFIG.SITE_NAME, CONFIG.SITE_BRAND_DOMAIN],
      url: siteDomain,
      logo: {
        '@type': 'ImageObject',
        url: CONFIG.DEFAULT_OG_IMAGE,
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${siteDomain}/#website`,
      url: siteDomain,
      name: CONFIG.SITE_BRAND_DOMAIN,
      alternateName: [CONFIG.SITE_NAME, CONFIG.SITE_BRAND_DOMAIN],
      inLanguage: 'vi',
      publisher: { '@id': `${siteDomain}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${siteDomain}/tim-kiem?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

function buildBreadcrumbLd(siteDomain, items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      item: it.url ? `${siteDomain}${it.url}` : siteDomain,
    })),
  };
}

function renderBreadcrumbHtml(items) {
  return `<nav aria-label="Breadcrumb" style="font-size:13px;margin-bottom:12px;opacity:.85">${items
    .map((it, i) =>
      i < items.length - 1 && it.url
        ? `<a href="${escapeHtml(it.url)}">${escapeHtml(it.name)}</a> &rsaquo; `
        : `<span>${escapeHtml(it.name)}</span>`
    )
    .join('')}</nav>`;
}

function renderDetailSsrHtml(item, relatedItems, _siteDomain, breadcrumbs, faqs) {
  const prefix =
    item.kind === 'movies' ? '/phim' : item.kind === 'comics' ? '/truyen-tranh' : '/tieu-thuyet';
  const kindLabel =
    item.kind === 'movies'
      ? 'Phim BL Vietsub'
      : item.kind === 'comics'
      ? 'Truyện tranh BL'
      : 'Tiểu thuyết đam mỹ';
  const adult = isAdultItem(item.genres, item.canhBao18, item.title);
  const alt = `${item.title} – ${kindLabel} ${item.genres.slice(0, 2).join(', ')}`;
  const bodyDesc =
    stripTags(item.moTaSeo || item.synopsis) ||
    `${item.title} – ${kindLabel} tại ${CONFIG.SITE_BRAND_DOMAIN}.`;

  const genreLinks = item.genres
    .map((g) => `<a href="/the-loai/${escapeHtml(toSlug(g))}">${escapeHtml(g)}</a>`)
    .join(', ');
  const countryLinks = item.countries
    .map((c) => `<a href="/quoc-gia/${escapeHtml(toSlug(c))}">${escapeHtml(c)}</a>`)
    .join(', ');

  const relatedHtml = relatedItems.length
    ? `<section><h2>${item.kind === 'movies' ? 'Phim cùng thể loại' : 'Truyện cùng thể loại / cùng tác giả'}</h2><ul>${relatedItems
        .slice(0, 8)
        .map(
          (r) =>
            `<li><a href="${prefix}/${escapeHtml(r.slug)}${item.kind === 'movies' ? '/tap-1' : ''}">${escapeHtml(r.title)}</a></li>`
        )
        .join('')}</ul></section>`
    : '';

  const faqHtml = faqs.length
    ? `<section><h2>Câu hỏi thường gặp</h2>${faqs
        .map(
          (f) =>
            `<article><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`
        )
        .join('')}</section>`
    : '';

  return `<main style="max-width:960px;margin:0 auto;padding:96px 16px 32px;color:#e2e8f0;font-family:system-ui,sans-serif">
  ${renderBreadcrumbHtml(breadcrumbs)}
  ${adult ? '<p role="alert"><strong>Cảnh báo nội dung 18+:</strong> Tác phẩm có thể chứa yếu tố trưởng thành. Chỉ dành cho khán giả từ 18 tuổi trở lên.</p>' : ''}
  <article>
    <h1>${escapeHtml(item.title)}</h1>
    <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(alt)}" width="250" height="375" />
    <p><strong>Thể loại:</strong> ${genreLinks}</p>
    ${item.author ? `<p><strong>Tác giả:</strong> ${escapeHtml(item.author)}</p>` : ''}
    ${countryLinks ? `<p><strong>Quốc gia:</strong> ${countryLinks}</p>` : ''}
    <p><strong>Trạng thái:</strong> ${escapeHtml(item.status)}</p>
    <h2>Nội dung &amp; Giới thiệu</h2>
    <p>${escapeHtml(bodyDesc)}</p>
  </article>
  ${relatedHtml}
  ${faqHtml}
</main>`;
}

async function resolveSeoPayload(url, siteDomain, env, ctx) {
  const rawPath = url.pathname || '/';
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : '/';
  const segments = pathname.split('/').filter(Boolean);
  const pageParam = Number(url.searchParams.get('page') || '1');
  const pageSuffix = pageParam > 1 ? `?page=${pageParam}` : '';
  const hasFilterQuery =
    url.searchParams.has('q') ||
    url.searchParams.has('search') ||
    url.searchParams.has('sort') ||
    url.searchParams.has('filter');

  const defaultRobots = hasFilterQuery
    ? 'noindex, follow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  // 301 manual redirects
  if (SLUG_REDIRECTS[pathname]) {
    return { redirect: `${siteDomain}${SLUG_REDIRECTS[pathname]}` };
  }
  if (pathname === '/phim') {
    return { redirect: `${siteDomain}/` };
  }
  if (segments[0] === 'danh-muc' && segments.length === 2) {
    return { redirect: `${siteDomain}/phim/danh-sach/${toSlug(segments[1])}` };
  }

  // Homepage
  if (pathname === '/') {
    const movies = await fetchSheetItems('movies', env, ctx);
    const breadcrumbs = [{ name: 'Trang Chủ', url: '/' }];
    const itemList = {
      '@type': 'ItemList',
      name: 'Phim BL Mới Cập Nhật',
      itemListElement: movies.slice(0, 20).map((m, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: m.title,
        url: `${siteDomain}/phim/${m.slug}/tap-1`,
      })),
    };
    return {
      status: 200,
      title: `BLSub.top – Phim BL Vietsub, Truyện Tranh & Tiểu Thuyết Đam Mỹ`,
      description:
        'BLSub.top - Đọc truyện tranh BL, tiểu thuyết đam mỹ và xem phim BL Vietsub chất lượng cao miễn phí trên điện thoại. Cập nhật manhua, manhwa mới mỗi ngày.',
      canonical: `${siteDomain}/${pageSuffix}`,
      robots: defaultRobots,
      image: CONFIG.DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [...baseGraph(siteDomain), buildBreadcrumbLd(siteDomain, breadcrumbs), itemList],
      },
      html: `<main style="max-width:960px;margin:0 auto;padding:96px 16px 32px;color:#e2e8f0"><h1>BLSub.top – Phim BL Vietsub, Truyện Tranh &amp; Tiểu Thuyết Đam Mỹ</h1><p>Xem phim BL vietsub, đọc truyện tranh BL và tiểu thuyết đam mỹ cập nhật mỗi ngày trên điện thoại.</p><ul>${movies
        .slice(0, 18)
        .map((m) => `<li><a href="/phim/${escapeHtml(m.slug)}/tap-1">${escapeHtml(m.title)}</a></li>`)
        .join('')}</ul></main>`,
    };
  }

  // Detail pages: /truyen-tranh/:slug | /tieu-thuyet/:slug | /phim/:slug
  const detailMap = {
    'truyen-tranh': {
      kind: 'comics',
      schemaType: 'ComicSeries',
      titleSuffix: ` – Đọc truyện tranh BL online | ${CONFIG.SITE_NAME}`,
      ogType: 'article',
    },
    'tieu-thuyet': {
      kind: 'novels',
      schemaType: 'Book',
      titleSuffix: ` – Đọc tiểu thuyết BL | ${CONFIG.SITE_NAME}`,
      ogType: 'book',
    },
    phim: {
      kind: 'movies',
      schemaType: 'TVSeries',
      titleSuffix: ` – Xem phim BL Vietsub | ${CONFIG.SITE_NAME}`,
      ogType: 'video.tv_show',
    },
  };

  if (
    detailMap[segments[0]] &&
    (segments.length === 2 || (segments[0] === 'phim' && segments.length === 3)) &&
    !['the-loai', 'danh-sach', 'quoc-gia'].includes(segments[1])
  ) {
    const cfg = detailMap[segments[0]];
    const requestedSlug = decodeURIComponent(segments[1]).toLowerCase();
    const episodeSegment =
      segments[0] === 'phim' && segments[2] ? toSlug(decodeURIComponent(segments[2])) : '';
    const legacyMovieMatch =
      cfg.kind === 'movies' ? requestedSlug.match(/^phim-(\d+)-(.+)$/i) : null;
    const legacyId = legacyMovieMatch ? legacyMovieMatch[1] : '';
    const legacyBaseSlug = legacyMovieMatch ? toSlug(legacyMovieMatch[2]) : '';

    const items = await fetchSheetItems(cfg.kind, env, ctx);
    let matched = items.find(
      (it) => it.slug === requestedSlug || it.fullSlug === requestedSlug
    );
    if (!matched && legacyMovieMatch) {
      matched =
        items.find(
          (it) =>
            String(it.stt) === legacyId &&
            (it.fullSlug === legacyBaseSlug || it.slug.startsWith(legacyBaseSlug))
        ) ||
        items.find((it) => it.slug === legacyBaseSlug || it.fullSlug === legacyBaseSlug) ||
        items.find((it) => String(it.stt) === legacyId);
    }

    if (!matched) {
      return {
        status: 404,
        title: `404 - Không Tìm Thấy Trang | ${CONFIG.SITE_NAME}`,
        description: 'Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.',
        canonical: `${siteDomain}${pathname}`,
        robots: 'noindex, nofollow',
        image: CONFIG.DEFAULT_OG_IMAGE,
        ogType: 'website',
        jsonLd: null,
        html: `<main style="max-width:720px;margin:0 auto;padding:120px 16px;text-align:center;color:#e2e8f0"><h1>404 – Không tìm thấy nội dung</h1><p>Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.</p><p><a href="/">Quay về trang chủ BLSub.top</a></p></main>`,
      };
    }

    // 301 redirect nếu người dùng/bot truy cập slug cũ (phim-{id}-{slug} hoặc slug có tên phụ trong ngoặc)
    if (matched.slug !== requestedSlug) {
      const suffix =
        cfg.kind === 'movies'
          ? `/${episodeSegment || 'tap-1'}`
          : '';
      return { redirect: `${siteDomain}/${segments[0]}/${matched.slug}${suffix}` };
    }

    const related = items.filter((other) => {
      if (other.slug === matched.slug) return false;
      const sameAuthor = matched.author && other.author === matched.author;
      const sharedGenre = other.genres.some((g) => matched.genres.includes(g));
      return sameAuthor || sharedGenre;
    });

    const isMovie = cfg.kind === 'movies' && matched.typeRaw.toLowerCase().includes('lẻ');
    const entityType = isMovie ? 'Movie' : cfg.schemaType;
    const desc = buildMetaDescription(
      matched.moTaSeo || matched.synopsis,
      `${matched.title} – ${matched.genres.slice(0, 2).join(', ')} trên ${CONFIG.SITE_BRAND_DOMAIN}.`
    );
    const breadcrumbs = [
      { name: 'Trang Chủ', url: '/' },
      {
        name:
          cfg.kind === 'comics'
            ? 'Truyện Tranh BL'
            : cfg.kind === 'novels'
            ? 'Tiểu Thuyết Đam Mỹ'
            : 'Phim BL Vietsub',
        url: cfg.kind === 'movies' ? '/' : `/${segments[0]}`,
      },
      { name: matched.title },
    ];
    const customFaqs = parseFaq(matched.faq);
    const faqs =
      customFaqs.length > 0
        ? customFaqs
        : [
            {
              question: `${matched.title} thuộc thể loại gì?`,
              answer: `${matched.title} thuộc thể loại ${matched.genres.join(', ')}.`,
            },
            {
              question: `Tình trạng hiện tại của ${matched.title} là gì?`,
              answer: `Trạng thái hiện tại: ${matched.status}.`,
            },
          ];

    const canonicalPath =
      cfg.kind === 'movies'
        ? `/phim/${matched.slug}/${episodeSegment && episodeSegment !== 'tap-1' ? episodeSegment : 'tap-1'}`
        : `/${segments[0]}/${matched.slug}`;
    const canonicalUrl = `${siteDomain}${canonicalPath}`;

    const entityLd = {
      '@type': entityType,
      '@id': `${canonicalUrl}#item`,
      name: matched.title,
      url: canonicalUrl,
      image: matched.cover,
      description: stripTags(matched.moTaSeo || matched.synopsis).slice(0, 500) || desc,
      genre: matched.genres,
      inLanguage: 'vi',
      ...(matched.author ? { author: { '@type': 'Person', name: matched.author } } : {}),
      ...(matched.updatedAt ? { dateModified: matched.updatedAt } : {}),
    };

    const faqLd = {
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    };

    return {
      status: 200,
      title: buildTitle(matched.title, cfg.titleSuffix),
      description: desc,
      keywords:
        matched.tuKhoa ||
        `${matched.title}, ${matched.genres.join(', ')}, ${cfg.kind === 'movies' ? 'xem phim BL vietsub' : 'đọc truyện đam mỹ'}`,
      canonical: canonicalUrl,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      image: matched.cover,
      ogType: isMovie ? 'video.movie' : cfg.ogType,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [...baseGraph(siteDomain), buildBreadcrumbLd(siteDomain, breadcrumbs), entityLd, faqLd],
      },
      html: renderDetailSsrHtml(matched, related, siteDomain, breadcrumbs, faqs),
    };
  }

  // Hubs: /truyen-tranh, /tieu-thuyet
  if (pathname === '/truyen-tranh' || pathname === '/tieu-thuyet') {
    const isComic = pathname === '/truyen-tranh';
    const items = await fetchSheetItems(isComic ? 'comics' : 'novels', env, ctx);
    const label = isComic ? 'Truyện Tranh BL' : 'Tiểu Thuyết Đam Mỹ';
    const desc = isComic
      ? 'Đọc truyện tranh BL, manhua đam mỹ, manhwa BL sắc nét và miễn phí trên điện thoại tại BLSub.top.'
      : 'Đọc tiểu thuyết đam mỹ, truyện chữ BL dịch trọn bộ mượt mà, cập nhật liên tục tại BLSub.top.';
    const breadcrumbs = [
      { name: 'Trang Chủ', url: '/' },
      { name: label, url: pathname },
    ];
    return {
      status: 200,
      title: buildTitle(
        pageParam > 1 ? `${label} - Trang ${pageParam}` : label,
        ` | ${CONFIG.SITE_NAME}`
      ),
      description: desc,
      canonical: `${siteDomain}${pathname}${pageSuffix}`,
      robots: defaultRobots,
      image: CONFIG.DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...baseGraph(siteDomain),
          buildBreadcrumbLd(siteDomain, breadcrumbs),
          {
            '@type': 'ItemList',
            name: label,
            itemListElement: items.slice(0, 24).map((it, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: it.title,
              url: `${siteDomain}${pathname}/${it.slug}`,
            })),
          },
        ],
      },
      html: `<main style="max-width:960px;margin:0 auto;padding:96px 16px 32px;color:#e2e8f0">${renderBreadcrumbHtml(breadcrumbs)}<h1>${escapeHtml(label)}</h1><p>${escapeHtml(desc)}</p><ul>${items
        .slice(0, 24)
        .map((it) => `<li><a href="${pathname}/${escapeHtml(it.slug)}">${escapeHtml(it.title)}</a></li>`)
        .join('')}</ul></main>`,
    };
  }

  // Genre & Country pages
  if ((segments[0] === 'the-loai' || segments[0] === 'quoc-gia') && segments.length === 2) {
    const isGenre = segments[0] === 'the-loai';
    const slug = toSlug(decodeURIComponent(segments[1]));
    const readable = slug.replace(/-/g, ' ');
    const label = isGenre ? `Thể loại ${readable}` : `Quốc gia ${readable}`;
    const intro =
      (isGenre && CORE_GENRE_INTROS[slug]) ||
      `Tổng hợp phim BL Vietsub, truyện tranh BL và tiểu thuyết đam mỹ ${label.toLowerCase()} chọn lọc, cập nhật liên tục và tối ưu hiển thị trên điện thoại tại BLSub.top.`;
    const breadcrumbs = [
      { name: 'Trang Chủ', url: '/' },
      { name: label, url: pathname },
    ];
    return {
      status: 200,
      title: buildTitle(label, ` – Phim & Truyện BL | ${CONFIG.SITE_NAME}`),
      description: buildMetaDescription(intro, intro),
      canonical: `${siteDomain}${pathname}${pageSuffix}`,
      robots: defaultRobots,
      image: CONFIG.DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [...baseGraph(siteDomain), buildBreadcrumbLd(siteDomain, breadcrumbs)],
      },
      html: `<main style="max-width:960px;margin:0 auto;padding:96px 16px 32px;color:#e2e8f0">${renderBreadcrumbHtml(breadcrumbs)}<h1>${escapeHtml(label)}</h1><p>${escapeHtml(intro)}</p></main>`,
    };
  }

  // Trust pages
  if (TRUST_PAGES[pathname]) {
    const info = TRUST_PAGES[pathname];
    const breadcrumbs = [
      { name: 'Trang Chủ', url: '/' },
      { name: info.title, url: pathname },
    ];
    return {
      status: 200,
      title: buildTitle(info.title, ` | ${CONFIG.SITE_NAME}`),
      description: info.desc,
      canonical: `${siteDomain}${pathname}`,
      robots: 'index, follow',
      image: CONFIG.DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [...baseGraph(siteDomain), buildBreadcrumbLd(siteDomain, breadcrumbs)],
      },
      html: `<main style="max-width:780px;margin:0 auto;padding:96px 16px 32px;color:#e2e8f0">${renderBreadcrumbHtml(breadcrumbs)}<h1>${escapeHtml(info.title)}</h1><p>${escapeHtml(info.body)}</p></main>`,
    };
  }

  // Search page (always noindex)
  if (pathname === '/tim-kiem') {
    return {
      status: 200,
      title: `Tìm kiếm | ${CONFIG.SITE_NAME}`,
      description: 'Tìm kiếm phim BL, truyện tranh và tiểu thuyết đam mỹ trên BLSub.top.',
      canonical: `${siteDomain}/tim-kiem`,
      robots: 'noindex, follow',
      image: CONFIG.DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLd: null,
      html: null,
    };
  }

  // Known SPA listing routes allowed to pass through with 200
  if (
    pathname === '/moi-cap-nhat' ||
    pathname === '/xep-hang' ||
    (segments[0] === 'phim' &&
      ['the-loai', 'danh-sach', 'quoc-gia'].includes(segments[1]) &&
      segments.length === 3) ||
    (segments[0] === 'vu-tru-the-loai' && segments.length === 2) ||
    ((segments[0] === 'truyen-tranh' || segments[0] === 'tieu-thuyet') &&
      segments[1] === 'the-loai' &&
      segments.length === 3) ||
    ((segments[0] === 'truyen-tranh' || segments[0] === 'tieu-thuyet' || segments[0] === 'phim') &&
      segments.length === 3)
  ) {
    return {
      status: 200,
      title: `${CONFIG.SITE_BRAND_DOMAIN} – Phim BL Vietsub, Truyện Tranh & Tiểu Thuyết`,
      description:
        'Khám phá phim BL Vietsub, truyện tranh BL và tiểu thuyết đam mỹ cập nhật liên tục tại BLSub.top.',
      canonical: `${siteDomain}${pathname}${pageSuffix}`,
      robots: defaultRobots,
      image: CONFIG.DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLd: null,
      html: null,
    };
  }

  // Everything else -> true HTTP 404
  return {
    status: 404,
    title: `404 - Không Tìm Thấy Trang | ${CONFIG.SITE_NAME}`,
    description: 'Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.',
    canonical: `${siteDomain}${pathname}`,
    robots: 'noindex, nofollow',
    image: CONFIG.DEFAULT_OG_IMAGE,
    ogType: 'website',
    jsonLd: null,
    html: `<main style="max-width:720px;margin:0 auto;padding:120px 16px;text-align:center;color:#e2e8f0"><h1>404 – Không tìm thấy trang</h1><p>Đường dẫn không tồn tại.</p><p><a href="/">Về trang chủ BLSub.top</a></p></main>`,
  };
}

/* =========================== Main Worker Handler =========================== */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const siteDomain = normalizeOriginUrl((env && env.SITE_DOMAIN) || CONFIG.SITE_DOMAIN);
    const rawOriginUrl = normalizeOriginUrl((env && env.ORIGIN_URL) || CONFIG.ORIGIN_URL);

    // 1. Dynamic /robots.txt (không phụ thuộc ORIGIN_URL)
    if (url.pathname === '/robots.txt') {
      return new Response(renderRobotsTxt(siteDomain), {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // 2. Dynamic /sitemap.xml & split sitemaps (đọc thẳng 3 tab Google Sheets, cache 1 giờ)
    if (url.pathname.startsWith('/sitemap')) {
      const sitemapRes = await handleSitemapRequest(url.pathname, siteDomain, env, ctx);
      if (sitemapRes) return sitemapRes;
    }

    // Chặn vòng lặp vô tận nếu ORIGIN_URL chưa cấu hình hoặc trùng với SITE_DOMAIN
    const originCheck = isValidDistinctOrigin(rawOriginUrl, siteDomain);
    if (!originCheck.ok) {
      return new Response(originCheck.reason, {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    const originUrl = originCheck.origin;

    // 3. Pass through static assets & API requests unchanged (chống lặp header tùy chọn)
    if (
      request.method !== 'GET' ||
      url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/assets/') ||
      url.pathname.startsWith('/fonts/') ||
      STATIC_EXTENSIONS_RE.test(url.pathname)
    ) {
      return fetch(new Request(`${originUrl}${url.pathname}${url.search}`, request));
    }

    // 4. Resolve SEO metadata, 301 redirects, or 404 status
    const seo = await resolveSeoPayload(url, siteDomain, env, ctx);
    if (seo.redirect) {
      return Response.redirect(seo.redirect, 301);
    }

    // 5. Fetch base SPA index.html from origin host (KHÔNG phải SITE_DOMAIN!)
    const originRes = await fetch(`${originUrl}/index.html`, {
      cf: { cacheTtl: CONFIG.CACHE_TTL.html },
    });
    const baseHtml = new Response(originRes.body, {
      status: seo.status || 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control':
          seo.status === 404
            ? 'no-store'
            : `public, max-age=${CONFIG.CACHE_TTL.html}, s-maxage=${CONFIG.CACHE_TTL.html}`,
      },
    });

    // 6. Rewrite HTML identically for both users and Googlebot (no cloaking)
    const rewriter = new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(escapeHtml(seo.title));
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute('content', seo.description);
        },
      })
      .on('meta[name="robots"]', {
        element(el) {
          el.setAttribute('content', seo.robots);
        },
      })
      .on('meta[name="googlebot"]', {
        element(el) {
          el.setAttribute('content', seo.robots);
        },
      })
      .on('link[rel="canonical"]', {
        element(el) {
          el.setAttribute('href', seo.canonical);
        },
      })
      .on('meta[property="og:title"]', {
        element(el) {
          el.setAttribute('content', seo.title);
        },
      })
      .on('meta[property="og:description"]', {
        element(el) {
          el.setAttribute('content', seo.description);
        },
      })
      .on('meta[property="og:url"]', {
        element(el) {
          el.setAttribute('content', seo.canonical);
        },
      })
      .on('meta[property="og:image"]', {
        element(el) {
          el.setAttribute('content', seo.image);
        },
      })
      .on('meta[property="og:type"]', {
        element(el) {
          el.setAttribute('content', seo.ogType || 'website');
        },
      })
      .on('meta[name="twitter:title"]', {
        element(el) {
          el.setAttribute('content', seo.title);
        },
      })
      .on('meta[name="twitter:description"]', {
        element(el) {
          el.setAttribute('content', seo.description);
        },
      })
      .on('meta[name="twitter:image"]', {
        element(el) {
          el.setAttribute('content', seo.image);
        },
      })
      .on('head', {
        element(el) {
          if (seo.jsonLd) {
            el.append(
              `<script type="application/ld+json" id="schema-edge-jsonld">${safeJsonLd(seo.jsonLd)}</script>`,
              { html: true }
            );
          }
          if (seo.keywords) {
            el.append(`<meta name="keywords" content="${escapeHtml(seo.keywords)}" />`, {
              html: true,
            });
          }
        },
      });

    if (seo.html) {
      rewriter.on('#root', {
        element(el) {
          el.setInnerContent(seo.html, { html: true });
        },
      });
    }

    return rewriter.transform(baseHtml);
  },
};
