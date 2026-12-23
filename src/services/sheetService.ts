import Papa from 'papaparse';
import { MovieDetail, CategoryOption, EpisodeServer, SubtitleItem } from '../types/movie';
import { toSlug } from '../utils/slug';
import { normalizeImageUrl } from './imageUtils';
import { API_URL, sendViewTrackingPing } from '../config/appsScriptApi';

export const GOOGLE_SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGo-5Icf_04efclMe9DXReh3AXZo_eTzo8ksVpCIM6K4F3Eor1Yga8wfrDKpa4p7y4oE6f2RUMfggr/pub?output=csv';

export const APPS_SCRIPT_VIEW_URL = API_URL;

const DEFAULT_POSTER =
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80';

let cachedSheetMovies: MovieDetail[] | null = null;
let lastFetchTime = 0;
let inFlightSheetMoviesPromise: Promise<MovieDetail[]> | null = null;
const CACHE_TTL = 5 * 1000; // 5 seconds in-memory only (F5 always fetches fresh)

function cleanSheetText(value: unknown): string {
  if (value === undefined || value === null) return '';
  return String(value).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
}

export function slugifyVietnamese(str: string): string {
  return toSlug(str);
}

/**
 * Trigger background view increment on Google Apps Script (GET no-cors, sessionStorage deduplicated)
 */
export function triggerMovieViewIncrement(stt: string | number | undefined): void {
  sendViewTrackingPing('phim', stt);
}

export function getEpisodeLabel(ep: any, fallbackIndex?: number): string {
  if (!ep) return fallbackIndex !== undefined ? `Tập ${fallbackIndex + 1}` : '';
  const label = String(ep.title ?? ep.Title ?? ep.name ?? ep.Name ?? ep.tieu_de ?? '').trim();
  if (label) return label;
  return fallbackIndex !== undefined ? `Tập ${fallbackIndex + 1}` : '';
}

function mapEpisodeArray(arr: any[]): { title: string; url: string }[] {
  return arr
    .map((item: any, idx: number) => {
      if (typeof item === 'string') {
        return { title: `Tập ${idx + 1}`, url: item.trim() };
      }
      if (item && typeof item === 'object') {
        const rawLabel = String(
          item.title ??
            item.Title ??
            item.name ??
            item.Name ??
            item.tieu_de ??
            item.ep ??
            item.episode ??
            ''
        ).trim();
        let url =
          item.url ??
          item.Url ??
          item.URL ??
          item.link ??
          item.Link ??
          item.embed ??
          item.src ??
          item.href ??
          '';

        // Nếu trường url bị trống nhưng trường title/Title chứa link hoặc Tweet ID
        if (!url && rawLabel) {
          const matched = rawLabel.match(/\d{15,25}/)?.[0];
          if (matched || rawLabel.includes('http')) {
            url = rawLabel;
          }
        }

        if (url) {
          return {
            title: rawLabel || `Tập ${idx + 1}`,
            url: String(url).trim(),
          };
        }
      }
      return null;
    })
    .filter((ep): ep is { title: string; url: string } => Boolean(ep && ep.url));
}

/**
 * Safely and robustly parses episode JSON strings from Google Sheet CSV cells
 * Handles trailing commas, stray punctuation, single quotes, and malformed structures.
 */
export function safeParseEpisodesJson(
  rawJson: string | undefined
): { title: string; url: string }[] {
  if (!rawJson || typeof rawJson !== 'string') return [];
  const trimmed = rawJson.trim();
  if (!trimmed) return [];

  // Tier 1: Direct JSON.parse
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      const items = mapEpisodeArray(parsed);
      if (items.length > 0) return items;
    }
  } catch {
    // Proceed to Tier 2
  }

  // Tier 2: Clean syntax errors common in Google Sheets / CSV manual entry
  // - Trailing commas before ] or }
  // - Stray punctuation between objects like },. { or },; { or }.. {
  // - Convert single quotes to double quotes
  let cleaned = trimmed
    .replace(/,\s*([\]\}])/g, '$1')
    .replace(/\}\s*[\.,;]+\s*\{/g, '},{')
    .replace(/,\s*,+/g, ',')
    .replace(/'/g, '"');

  if (!cleaned.startsWith('[')) {
    const firstBracket = cleaned.indexOf('[');
    if (firstBracket !== -1) {
      cleaned = cleaned.substring(firstBracket);
    } else {
      cleaned = '[' + cleaned + ']';
    }
  }
  if (!cleaned.endsWith(']')) {
    const lastBracket = cleaned.lastIndexOf(']');
    if (lastBracket !== -1) {
      cleaned = cleaned.substring(0, lastBracket + 1);
    } else {
      cleaned = cleaned + ']';
    }
  }
  cleaned = cleaned.replace(/,\s*([\]\}])/g, '$1');

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      const items = mapEpisodeArray(parsed);
      if (items.length > 0) return items;
    }
  } catch {
    // Proceed to Tier 3
  }

  // Tier 3: Block-by-block object extraction with regex
  const results: { title: string; url: string }[] = [];
  const objRegex = /\{[^{}]*\}/g;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = objRegex.exec(trimmed)) !== null) {
    const block = match[0];
    try {
      const cleanedBlock = block.replace(/,\s*\}/g, '}').replace(/'/g, '"');
      const obj = JSON.parse(cleanedBlock);
      const rawLabel = String(
        obj.title ??
          obj.Title ??
          obj.name ??
          obj.Name ??
          obj.tieu_de ??
          obj.ep ??
          obj.episode ??
          ''
      ).trim();
      let url =
        obj.url ??
        obj.Url ??
        obj.URL ??
        obj.link ??
        obj.Link ??
        obj.embed ??
        obj.src ??
        obj.href ??
        '';
      if (!url && rawLabel) {
        const matched = rawLabel.match(/\d{15,25}/)?.[0];
        if (matched || rawLabel.includes('http')) {
          url = rawLabel;
        }
      }
      if (url) {
        results.push({ title: rawLabel || `Tập ${idx + 1}`, url: String(url).trim() });
        idx++;
      }
    } catch {
      // Regex inside block for key-values
      const titleMatch = block.match(/["']?(?:title|name|tieu_de|ep)["']?\s*:\s*["']([^"']+)["']/i);
      const urlMatch = block.match(/["']?(?:url|link|embed|src|href)["']?\s*:\s*["']([^"']+)["']/i);
      let url = urlMatch ? urlMatch[1].trim() : '';
      const title = titleMatch ? titleMatch[1].trim() : `Tập ${idx + 1}`;
      if (!url && (title.includes('http') || /\d{15,25}/.test(title))) {
        url = title;
      }
      if (url) {
        results.push({ title, url });
        idx++;
      }
    }
  }

  if (results.length > 0) return results;

  // Tier 4: Fallback raw URL extraction
  const urlRegex = /(https?:\/\/[^\s"',]+)/g;
  let uMatch: RegExpExecArray | null;
  let uIdx = 1;
  while ((uMatch = urlRegex.exec(trimmed)) !== null) {
    results.push({ title: `Tập ${uIdx}`, url: uMatch[1] });
    uIdx++;
  }

  return results;
}

/**
 * Safely parses subtitle JSON array from Google Sheet CSV cell (Column S - subtitles)
 * Format: [{"lang":"vi","label":"Tiếng Việt","url":"..."},{"lang":"en","label":"English","url":"..."}]
 */
export function safeParseSubtitlesJson(rawJson: string | undefined): SubtitleItem[] {
  if (!rawJson || typeof rawJson !== 'string') return [];
  const trimmed = rawJson.trim();
  if (!trimmed) return [];

  // Tier 1: Direct JSON.parse
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      const valid = parsed
        .map((item: any) => {
          if (typeof item === 'object' && item) {
            const lang = String(item.lang || item.language || item.code || 'vi').toLowerCase();
            const label = String(item.label || item.name || item.title || (lang === 'vi' ? 'Tiếng Việt' : lang === 'en' ? 'English' : lang));
            const url = String(item.url || item.link || item.src || item.href || '').trim();
            if (url) {
              return { lang, label, url };
            }
          }
          return null;
        })
        .filter((sub): sub is SubtitleItem => Boolean(sub));
      if (valid.length > 0) return valid;
    }
  } catch {
    // Proceed to Tier 2
  }

  // Tier 2: Clean malformed JSON
  let cleaned = trimmed
    .replace(/,\s*([\]\}])/g, '$1')
    .replace(/\}\s*[\.,;]+\s*\{/g, '},{')
    .replace(/,\s*,+/g, ',')
    .replace(/'/g, '"');

  if (!cleaned.startsWith('[')) {
    const firstBracket = cleaned.indexOf('[');
    if (firstBracket !== -1) cleaned = cleaned.substring(firstBracket);
    else cleaned = '[' + cleaned + ']';
  }
  if (!cleaned.endsWith(']')) {
    const lastBracket = cleaned.lastIndexOf(']');
    if (lastBracket !== -1) cleaned = cleaned.substring(0, lastBracket + 1);
    else cleaned = cleaned + ']';
  }

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      const valid = parsed
        .map((item: any) => {
          if (typeof item === 'object' && item) {
            const lang = String(item.lang || item.language || item.code || 'vi').toLowerCase();
            const label = String(item.label || item.name || item.title || (lang === 'vi' ? 'Tiếng Việt' : lang === 'en' ? 'English' : lang));
            const url = String(item.url || item.link || item.src || item.href || '').trim();
            if (url) {
              return { lang, label, url };
            }
          }
          return null;
        })
        .filter((sub): sub is SubtitleItem => Boolean(sub));
      if (valid.length > 0) return valid;
    }
  } catch {
    // Proceed to Tier 3
  }

  // Tier 3: Regex match
  const results: SubtitleItem[] = [];
  const objRegex = /\{[^{}]*\}/g;
  let match: RegExpExecArray | null;
  while ((match = objRegex.exec(trimmed)) !== null) {
    const block = match[0];
    try {
      const langMatch = block.match(/["']?(?:lang|language|code)["']?\s*:\s*["']([^"']+)["']/i);
      const labelMatch = block.match(/["']?(?:label|name|title)["']?\s*:\s*["']([^"']+)["']/i);
      const urlMatch = block.match(/["']?(?:url|link|src|file|href)["']?\s*:\s*["']([^"']+)["']/i);
      if (urlMatch && urlMatch[1]) {
        const lang = langMatch ? langMatch[1].toLowerCase() : 'vi';
        const label = labelMatch ? labelMatch[1] : (lang === 'vi' ? 'Tiếng Việt' : 'English');
        results.push({ lang, label, url: urlMatch[1].trim() });
      }
    } catch {
      // ignore
    }
  }

  return results;
}

/**
 * Map exactly 18 columns from Google Sheet CSV row to MovieDetail
 */
export function mapCsvRowToMovieDetail(
  row: Record<string, string>,
  index: number
): MovieDetail {
  const getField = (keys: string[]): string => {
    for (const key of keys) {
      if (row[key] !== undefined && row[key] !== null) return cleanSheetText(row[key]);
      const lowerKey = key.toLowerCase().trim();
      for (const rowKey of Object.keys(row)) {
        if (cleanSheetText(rowKey).toLowerCase() === lowerKey) {
          return cleanSheetText(row[rowKey]);
        }
      }
    }
    return '';
  };

  const stt = getField(['stt', 'id']) || `${index + 1}`;
  const ten_viet = getField(['ten_viet', 'Tên việt', 'ten_chinh', 'title']);
  const ten_tieng_anh = getField(['ten_tieng_anh', 'tên tiếng anh', 'english_name', 'eng_name']);
  const ten_goc = getField(['ten_goc', 'tên gốc', 'original_name']);
  const rawAnhBia = getField(['anh_bia', 'poster_url', 'poster', 'thumb_url', 'thumb', 'image']);
  const anh_bia = rawAnhBia ? normalizeImageUrl(rawAnhBia) : DEFAULT_POSTER;
  const noi_dung = getField(['noi_dung', 'description', 'mo_ta', 'synopsis']);
  const country = getField(['country', 'quoc_gia', 'Quốc gia', 'Quốc Gia', 'quocgia']) || 'Đang cập nhật';
  const type = getField(['type', 'Type', 'TYPE', 'phan_loai', 'Phân loại', 'Phân Loại', 'loai_phim', 'Loại phim', 'Loại Phim', 'Định dạng', 'dinh_dang', 'format', 'Format']);
  const genres = getField(['genres', 'the_loai', 'Thể loại', 'Thể Loại', 'theloai']) || 'Đang cập nhật';
  const trang_thai = getField(['trang_thai', 'Trạng thái', 'Trạng Thái', 'status', 'Status', 'Tình trạng', 'Tình Trạng', 'tinh_trang']) || 'Đang cập nhật';
  const nam_phat_hanh = getField(['nam_phat_hanh', 'year', 'release_year', 'Năm phát hành', 'Nam phat hanh']) || 'Đang cập nhật';
  const thoi_luong = getField(['thoi_luong', 'duration', 'runtime', 'Thời lượng', 'Thoi luong']) || 'Đang cập nhật';
  const dien_vien = getField(['dien_vien', 'actors', 'cast', 'Diễn viên', 'Dien vien']) || 'Đang cập nhật';
  const updated_at = getField([
    'update_at',
    'updated_at',
    'ngay_cap_nhat',
    'Ngay cap nhat',
    'Cập nhật',
    'cap_nhat',
    'time_update',
    'thoi_gian_cap_nhat',
    'Thời gian cập nhật',
    'update_time',
    'updated_time',
    'date_updated',
  ]) || 'Vừa cập nhật';
  
  const parseViewNumber = (raw: string): number => {
    const digits = raw.replace(/[^0-9]/g, '');
    if (!digits) return 0;
    const parsed = parseInt(digits, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };
  const views = parseViewNumber(getField(['views', 'luot_xem', 'Lượt xem']));
  const views_week = parseViewNumber(
    getField(['views_week', 'view_week', 'viewsWeek', 'luot_xem_tuan', 'Lượt xem tuần'])
  );
  const views_last_week = parseViewNumber(
    getField([
      'views_last_week',
      'view_last_week',
      'viewsLastWeek',
      'luot_xem_tuan_truoc',
      'Lượt xem tuần trước',
    ])
  );

  // Title sanitization & fallbacks
  let displayViet = ten_viet;
  let displayEng = ten_tieng_anh;
  let displayGoc = ten_goc;

  if (!displayViet) {
    if (noi_dung) {
      const firstLine = noi_dung.split('\n')[0] || '';
      const titleBlock = firstLine.split('|')[0].trim();
      const parts = titleBlock.split(' - ').map((s) => s.trim()).filter(Boolean);
      if (parts[0]) displayViet = parts[0];
      if (!displayEng && parts[1]) displayEng = parts[1];
      if (!displayGoc && parts[2]) displayGoc = parts[2];
    }
  }

  if (!displayViet && displayGoc) {
    displayViet = displayGoc;
  }

  if (!displayViet) {
    displayViet = `Phim BL #${stt}`;
  }

  // Determine original_name
  let origCombined = '';
  if (displayEng && displayGoc) {
    origCombined = displayEng.toLowerCase() === displayGoc.toLowerCase() ? displayEng : `${displayEng} - ${displayGoc}`;
  } else if (displayEng) {
    origCombined = displayEng;
  } else if (displayGoc) {
    origCombined = displayGoc;
  }

  // Parse 4 servers from Google Sheet:
  // Server 1: episodes_x
  // Server 2: episodes_telegram
  // Server 3: episodes_okru
  // Server 4: episodes_doodstream
  const hasAnyNamedServerCol = Object.keys(row).some((k) => {
    const lower = k.toLowerCase().trim();
    return (
      lower === 'episodes_x' ||
      lower === 'episodes_telegram' ||
      lower === 'episodes_okru' ||
      lower === 'episodes_doodstream' ||
      lower === 'episodes_dailymotion'
    );
  });
  const rowVals = Object.values(row);

  const rawEpX =
    getField(['episodes_x', 'episodes_twitter', 'episodes_vip', 'server_x', 'x_vip', 'episodes_voe', 'episodes_voesx', 'episodes_voe_sx']) ||
    (!hasAnyNamedServerCol && rowVals.length >= 14 && typeof rowVals[13] === 'string' && rowVals[13].includes('{') ? rowVals[13] : '');

  const rawEpTelegram =
    getField(['episodes_telegram', 'episodes_tg', 'telegram', 'episodes_hf', 'episodes_space', 'episodes_dailymotion', 'episodes_daily', 'dailymotion']) ||
    (!hasAnyNamedServerCol && rowVals.length >= 15 && typeof rowVals[14] === 'string' && rowVals[14].includes('{') ? rowVals[14] : '');

  const rawEpOkru =
    getField(['episodes_okru', 'episodes_ok_ru', 'okru']) ||
    (!hasAnyNamedServerCol && rowVals.length >= 16 && typeof rowVals[15] === 'string' && rowVals[15].includes('{') ? rowVals[15] : '');

  const rawEpDoodstream =
    getField(['episodes_doodstream', 'episodes_dood', 'doodstream', 'dood']) ||
    (!hasAnyNamedServerCol && rowVals.length >= 17 && typeof rowVals[16] === 'string' && rowVals[16].includes('{') ? rowVals[16] : '');

  const epX = safeParseEpisodesJson(rawEpX);
  const epTelegram = safeParseEpisodesJson(rawEpTelegram);
  const epOkru = safeParseEpisodesJson(rawEpOkru);
  const epDoodstream = safeParseEpisodesJson(rawEpDoodstream);

  const maxEps = Math.max(epX.length, epTelegram.length, epOkru.length, epDoodstream.length, 1);
  const slug = slugifyVietnamese(displayViet) || `phim-${stt}`;

  // Convert to EpisodeServer lists (Only actual episodes from Sheet, keeping exact label from title/Title)
  const server1Items = epX.map((ep, i) => {
    const label = getEpisodeLabel(ep, i);
    return {
      name: label,
      title: label,
      slug: `tap-${i + 1}`,
      embed: ep.url,
      url: ep.url,
      server_type: 'x',
    };
  });

  const server2Items = epTelegram.map((ep, i) => {
    const label = getEpisodeLabel(ep, i);
    return {
      name: label,
      title: label,
      slug: `tap-${i + 1}`,
      embed: ep.url,
      url: ep.url,
      server_type: 'telegram',
    };
  });

  const server3Items = epOkru.map((ep, i) => {
    const label = getEpisodeLabel(ep, i);
    return {
      name: label,
      title: label,
      slug: `tap-${i + 1}`,
      embed: ep.url,
      url: ep.url,
      server_type: 'okru',
    };
  });

  const server4Items = epDoodstream.map((ep, i) => {
    const label = getEpisodeLabel(ep, i);
    return {
      name: label,
      title: label,
      slug: `tap-${i + 1}`,
      embed: ep.url,
      url: ep.url,
      server_type: 'doodstream',
    };
  });

  // EXACTLY 4 SERVERS IN ORDER:
  // Server 1 (X), Server 2 (Telegram), Server 3 (OK.ru), Server 4 (DoodStream)
  const episodeServers: EpisodeServer[] = [
    {
      server_name: 'Server 1',
      server_key: 'x',
      server_type: 'server_x',
      items: server1Items,
    },
    {
      server_name: 'Server 2',
      server_key: 'telegram',
      server_type: 'server_telegram',
      items: server2Items,
    },
    {
      server_name: 'Server 3',
      server_key: 'okru',
      server_type: 'server_okru',
      items: server3Items,
    },
    {
      server_name: 'Server 4',
      server_key: 'doodstream',
      server_type: 'server_doodstream',
      items: server4Items,
    },
  ];

  let normalizedTypeName = 'Phim Bộ';
  let typeSlug = 'phim-bo';
  const typeLower = (type || '').toLowerCase().trim();

  if (typeLower) {
    const typeLowerSlug = slugifyVietnamese(typeLower);
    const isAiType =
      typeLowerSlug === 'phim-ai' ||
      typeLowerSlug === 'ai' ||
      /\bai\b/i.test(typeLowerSlug.replace(/-/g, ' '));
    if (isAiType) {
      normalizedTypeName = 'Phim AI';
      typeSlug = 'phim-ai';
    } else if (typeLower.includes('bộ') || typeLowerSlug === 'phim-bo' || typeLower.includes('series')) {
      normalizedTypeName = 'Phim Bộ';
      typeSlug = 'phim-bo';
    } else if (typeLower.includes('lẻ') || typeLowerSlug === 'phim-le' || typeLower.includes('single') || typeLower.includes('movie')) {
      normalizedTypeName = 'Phim Lẻ';
      typeSlug = 'phim-le';
    } else if (typeLower.includes('show') || typeLower.includes('tv') || typeLower.includes('thực tế') || typeLower.includes('thuc te')) {
      normalizedTypeName = 'TV Shows';
      typeSlug = 'tv-shows';
    } else if (typeLower.includes('hoạt hình') || typeLower.includes('hoat hinh') || typeLower.includes('anime')) {
      normalizedTypeName = 'Hoạt Hình';
      typeSlug = 'hoat-hinh';
    } else {
      normalizedTypeName = type;
      typeSlug = typeLowerSlug || 'phim-bo';
    }
  } else {
    // If empty in Google Sheet: infer from movie properties
    if (
      /\bphim\s*ai\b/i.test(displayViet) ||
      /\bai\s*(movie|drama|series)\b/i.test(displayEng || '') ||
      (noi_dung && /\bphim\s*ai\b/i.test(noi_dung))
    ) {
      normalizedTypeName = 'Phim AI';
      typeSlug = 'phim-ai';
    } else if (maxEps > 1 || (thoi_luong && (thoi_luong.toLowerCase().includes('tập') || thoi_luong.toLowerCase().includes('ep')))) {
      normalizedTypeName = 'Phim Bộ';
      typeSlug = 'phim-bo';
    } else if (thoi_luong && thoi_luong.toLowerCase().includes('phút') && maxEps === 1 && !thoi_luong.toLowerCase().includes('tập')) {
      normalizedTypeName = 'Phim Lẻ';
      typeSlug = 'phim-le';
    } else {
      normalizedTypeName = 'Phim Bộ';
      typeSlug = 'phim-bo';
    }
  }

  const countryList = (country || '')
    .split(/[,;\/|]/)
    .map((c) => c.trim())
    .filter((c) => c && c.toLowerCase() !== 'đang cập nhật')
    .map((c) => ({
      id: slugifyVietnamese(c) || 'quoc-gia-khac',
      name: c,
    }));

  const primaryCountry = countryList.length > 0 ? countryList[0].name : (country || 'Đang cập nhật');
  const primaryCountrySlug = countryList.length > 0 ? countryList[0].id : slugifyVietnamese(country) || 'thai-lan';

  const genreList = (genres || '')
    .split(/[,;\/|]/)
    .map((g) => g.trim())
    .filter((g) => g && g.toLowerCase() !== 'đang cập nhật')
    .map((g) => ({
      id: slugifyVietnamese(g) || 'tinh-cam',
      name: g,
    }));

  // Clean synopsis description
  let cleanDesc = noi_dung;
  if (cleanDesc.includes('| Phim bl vietsub')) {
    const descLines = cleanDesc.split('\n');
    if (descLines.length > 1) {
      cleanDesc = descLines.slice(1).join('\n').trim();
    }
  }

  // Poster badge: lấy đúng label của phần tử cuối cùng trong danh sách tập khả dụng
  // Ưu tiên: episodes_x -> episodes_telegram -> episodes_okru -> episodes_doodstream
  const primaryEpisodeList =
    epX.length > 0
      ? epX
      : epTelegram.length > 0
      ? epTelegram
      : epOkru.length > 0
      ? epOkru
      : epDoodstream.length > 0
      ? epDoodstream
      : [];
  const lastEpisode =
    primaryEpisodeList.length > 0
      ? primaryEpisodeList[primaryEpisodeList.length - 1]
      : null;
  const lastEpisodeLabel = lastEpisode ? getEpisodeLabel(lastEpisode) : '';

  const isSingleMovie = type.toLowerCase().includes('lẻ') || (maxEps === 1 && (thoi_luong.includes('phút') || !type.toLowerCase().includes('bộ')));
  const rawCurrentEpStatus =
    lastEpisodeLabel || (maxEps > 1 ? `Tập ${maxEps}` : isSingleMovie ? 'Full' : 'Tập 1');
  const statusLower = (trang_thai || '').toLowerCase().trim();
  const isCompletedRow =
    statusLower.includes('hoàn') ||
    statusLower.includes('hoan tat') ||
    statusLower.includes('completed') ||
    statusLower.includes('end');
  let currentEpStatus = rawCurrentEpStatus;
  if (isCompletedRow && currentEpStatus && !currentEpStatus.includes('/')) {
    const singleEpMatch = currentEpStatus.match(/^(tập|tap|ep|episode)\s*(\d+)$/i);
    if (singleEpMatch) {
      currentEpStatus = `${singleEpMatch[1]} ${singleEpMatch[2]}/${singleEpMatch[2]}`;
    } else {
      const rangeEpMatch = currentEpStatus.match(/^(tập|tap|ep|episode)\s*(\d+)\s*[-–]\s*(\d+)$/i);
      if (rangeEpMatch) {
        currentEpStatus = `${rangeEpMatch[1]} ${rangeEpMatch[2]}-${rangeEpMatch[3]}/${rangeEpMatch[3]}`;
      }
    }
  }

  // Parse multi-language subtitles from Column S (subtitles / phu_de)
  const rawSubtitles = getField(['subtitles', 'subtitle', 'phu_de', 'Phụ đề', 'cc', 'phude']);
  const parsedSubtitles = safeParseSubtitlesJson(rawSubtitles);

  // Optional SEO columns
  const mo_ta_seo = getField(['mo_ta_seo', 'seo_description', 'review_seo']);
  const tu_khoa = getField(['tu_khoa', 'keywords', 'seo_keywords']);
  const faq = getField(['faq', 'cau_hoi_thuong_gap']);
  const canh_bao_18 = getField(['canh_bao_18', 'age_rating', 'gioi_han_tuoi', 'nsfw']);

  return {
    id: stt,
    stt,
    name: displayViet,
    slug,
    ten_viet: displayViet,
    ten_tieng_anh: displayEng,
    ten_goc: displayGoc,
    anh_bia,
    noi_dung: cleanDesc || 'Đang cập nhật',
    nam_phat_hanh,
    thoi_luong,
    dien_vien,
    trang_thai,
    type: normalizedTypeName,
    genres,
    updated_at,
    views,
    views_week,
    views_last_week,
    original_name: origCombined,
    thumb_url: anh_bia,
    poster_url: anh_bia,
    description: cleanDesc || 'Đang cập nhật',
    total_episodes: maxEps,
    current_episode: currentEpStatus,
    time: thoi_luong,
    quality: trang_thai || 'Đang cập nhật',
    language: 'Vietsub Chuẩn',
    director: 'Đang cập nhật',
    casts: dien_vien,
    rating: 4.95,
    country: primaryCountry,
    tag: `${normalizedTypeName} • ${genres}`,
    subtitles: parsedSubtitles,
    mo_ta_seo: mo_ta_seo || undefined,
    tu_khoa: tu_khoa || undefined,
    faq: faq || undefined,
    canh_bao_18: canh_bao_18 || undefined,
    episodes: episodeServers,
    episodes_x: epX,
    episodes_telegram: epTelegram,
    episodes_okru: epOkru,
    episodes_doodstream: epDoodstream,
    episodes_voe: epX,
    episodes_dailymotion: epTelegram,
    category: {
      type: {
        group: { id: 'danh-muc', name: 'Phân loại' },
        list: [{ id: typeSlug, name: normalizedTypeName }],
      },
      genre: {
        group: { id: 'the-loai', name: 'Thể loại' },
        list: genreList.length > 0 ? genreList : [{ id: 'tinh-cam', name: 'Tình cảm' }],
      },
      country: {
        group: { id: 'quoc-gia', name: 'Quốc gia' },
        list: countryList.length > 0 ? countryList : [{ id: primaryCountrySlug, name: primaryCountry }],
      },
    },
  };
}

/**
 * Fetch raw CSV string directly or via CORS proxies with cache-busting &_t=${Date.now()} and cache: 'no-store'
 */
async function fetchCsvContent(): Promise<string> {
  const separator = GOOGLE_SHEET_CSV_URL.includes('?') ? '&' : '?';
  const bustUrl = `${GOOGLE_SHEET_CSV_URL}${separator}_t=${Date.now()}`;

  // Strategy 1: Direct Google Sheet CSV fetch (anti-cache)
  try {
    const directRes = await fetch(bustUrl, {
      cache: 'no-store',
      headers: { Accept: 'text/csv,text/plain,*/*' },
    });
    if (directRes.ok) {
      const text = await directRes.text();
      if (text && text.length > 100 && text.includes(',')) {
        return text;
      }
    }
  } catch {
    // Direct fetch failed (CORS or network), fallback to public CORS proxies
  }

  // Strategy 2: Public CORS proxy (corsproxy.io)
  try {
    const proxyUrl1 = `https://corsproxy.io/?url=${encodeURIComponent(bustUrl)}`;
    const proxyRes1 = await fetch(proxyUrl1, { cache: 'no-store' });
    if (proxyRes1.ok) {
      const text = await proxyRes1.text();
      if (text && text.length > 100 && text.includes(',')) {
        return text;
      }
    }
  } catch {
    // Try next proxy
  }

  // Strategy 3: Public CORS proxy (allorigins.win)
  try {
    const proxyUrl2 = `https://api.allorigins.win/raw?url=${encodeURIComponent(bustUrl)}`;
    const proxyRes2 = await fetch(proxyUrl2, { cache: 'no-store' });
    if (proxyRes2.ok) {
      const text = await proxyRes2.text();
      if (text && text.length > 100 && text.includes(',')) {
        return text;
      }
    }
  } catch {
    // All fetch methods exhausted
  }

  throw new Error('Unable to retrieve CSV from any source');
}

/**
 * Main fetch function that downloads CSV and uses PapaParse to map all rows
 */
export async function fetchMoviesFromGoogleSheet(forceRefresh = false): Promise<MovieDetail[]> {
  const now = Date.now();
  if (!forceRefresh && cachedSheetMovies && cachedSheetMovies.length > 0 && now - lastFetchTime < CACHE_TTL) {
    return cachedSheetMovies;
  }

  if (inFlightSheetMoviesPromise) {
    return inFlightSheetMoviesPromise;
  }

  inFlightSheetMoviesPromise = (async () => {
    try {
      const csvText = await fetchCsvContent();

      return await new Promise<MovieDetail[]>((resolve) => {
        Papa.parse<Record<string, string>>(csvText, {
          header: true,
          skipEmptyLines: true,
          transformHeader: (header) => cleanSheetText(header),
          transform: (value) => (typeof value === 'string' ? cleanSheetText(value) : value),
          complete: (results) => {
            if (results.data && results.data.length > 0) {
              const rawList = results.data
                .filter(
                  (row) =>
                    row &&
                    (row['ten_viet'] ||
                      row['Tên việt'] ||
                      row['description'] ||
                      row['noi_dung'] ||
                      row['id'] ||
                      row['stt'] ||
                      row['poster_url'] ||
                      row['anh_bia'])
                )
                .map((row, idx) => mapCsvRowToMovieDetail(row, idx));

              // Chỉ thêm hậu tố -2, -3... khi có từ 2 phim trùng hoàn toàn slug
              const usedSlugs = new Set<string>();
              const list = rawList.map((movie) => {
                const baseSlug = movie.slug || `phim-${movie.stt || movie.id}`;
                let uniqueSlug = baseSlug;
                let suffix = 2;
                while (usedSlugs.has(uniqueSlug)) {
                  uniqueSlug = `${baseSlug}-${suffix}`;
                  suffix += 1;
                }
                usedSlugs.add(uniqueSlug);
                return uniqueSlug === movie.slug ? movie : { ...movie, slug: uniqueSlug };
              });

              cachedSheetMovies = list;
              lastFetchTime = Date.now();
              resolve(list);
            } else {
              resolve(cachedSheetMovies || []);
            }
          },
          error: () => {
            resolve(cachedSheetMovies || []);
          },
        });
      });
    } catch (err) {
      console.warn('Notice: Could not sync remote Google Sheet CSV:', err);
      return cachedSheetMovies || [];
    } finally {
      inFlightSheetMoviesPromise = null;
    }
  })();

  return inFlightSheetMoviesPromise;
}

export interface DynamicCategories {
  types: CategoryOption[];
  genres: CategoryOption[];
  countries: CategoryOption[];
}

export function extractCategoriesFromMovies(movies: MovieDetail[]): DynamicCategories {
  const typeMap = new Map<string, string>();
  const genreMap = new Map<string, string>();
  const countryMap = new Map<string, string>();

  // Base types
  typeMap.set('phim-moi-cap-nhat', 'Phim Mới Cập Nhật');
  typeMap.set('phim-bo', 'Phim Bộ');
  typeMap.set('phim-le', 'Phim Lẻ');
  typeMap.set('phim-ai', 'Phim AI');
  typeMap.set('tv-shows', 'TV Shows');

  // Base genres (from Sheet dropdowns)
  const BASE_GENRES: [string, string][] = [
    ['tinh-cam', 'Tình cảm'],
    ['hoc-duong', 'Học Đường'],
    ['toi-pham', 'Tội phạm'],
    ['hanh-dong', 'Hành động'],
    ['hien-dai', 'Hiện đại'],
    ['co-trang', 'Cổ trang'],
    ['vien-tuong', 'Viễn tưởng'],
    ['thanh-xuan', 'Thanh xuân'],
    ['bi-an', 'Bí ẩn'],
    ['tam-ly', 'Tâm lý'],
    ['hai-huoc', 'Hài hước'],
  ];
  BASE_GENRES.forEach(([slug, name]) => genreMap.set(slug, name));

  // Base countries (from Sheet dropdowns)
  const BASE_COUNTRIES: [string, string][] = [
    ['dai-loan', 'Đài Loan'],
    ['viet-nam', 'Việt Nam'],
    ['han-quoc', 'Hàn Quốc'],
    ['trung-quoc', 'Trung Quốc'],
    ['thai-lan', 'Thái Lan'],
    ['nhat-ban', 'Nhật Bản'],
    ['hong-kong', 'Hồng Kông'],
    ['quoc-gia-khac', 'Quốc Gia Khác'],
  ];
  BASE_COUNTRIES.forEach(([slug, name]) => countryMap.set(slug, name));

  // Extract dynamically from sheet movies
  movies.forEach((m) => {
    if (m.category?.type?.list) {
      m.category.type.list.forEach((t) => {
        if (t.id && t.name && t.name.toLowerCase() !== 'đang cập nhật') {
          typeMap.set(t.id, t.name);
        }
      });
    }

    if (m.category?.genre?.list) {
      m.category.genre.list.forEach((g) => {
        if (g.id && g.name && g.name.toLowerCase() !== 'đang cập nhật') {
          genreMap.set(g.id, g.name);
        }
      });
    }

    if (m.genres) {
      m.genres.split(/[,;\/|]/).forEach((gStr) => {
        const clean = gStr.trim();
        if (clean && clean.toLowerCase() !== 'đang cập nhật') {
          const s = slugifyVietnamese(clean);
          if (s) genreMap.set(s, clean);
        }
      });
    }

    if (m.category?.country?.list) {
      m.category.country.list.forEach((c) => {
        if (c.id && c.name && c.name.toLowerCase() !== 'đang cập nhật') {
          countryMap.set(c.id, c.name);
        }
      });
    }

    if (m.country) {
      m.country.split(/[,;\/|]/).forEach((cStr) => {
        const clean = cStr.trim();
        if (clean && clean.toLowerCase() !== 'đang cập nhật') {
          const s = slugifyVietnamese(clean);
          if (s) countryMap.set(s, clean);
        }
      });
    }
  });

  const types: CategoryOption[] = Array.from(typeMap.entries()).map(([slug, name]) => ({
    name,
    slug,
  }));

  const genres: CategoryOption[] = Array.from(genreMap.entries()).map(([slug, name]) => ({
    name,
    slug,
  }));

  const countries: CategoryOption[] = Array.from(countryMap.entries()).map(([slug, name]) => ({
    name,
    slug,
  }));

  return { types, genres, countries };
}

/**
 * Robustly parses various date/time formats from Google Sheet update_at column
 */
export function parseUpdateTimestamp(dateStr?: string): number {
  if (!dateStr) return 0;
  const s = String(dateStr).trim();
  if (!s || s.toLowerCase() === 'vừa cập nhật' || s.toLowerCase() === 'đang cập nhật') return 0;

  // 1. Unix timestamp (ms or sec)
  if (/^\d{10,13}$/.test(s)) {
    const num = parseInt(s, 10);
    return s.length === 10 ? num * 1000 : num;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY [HH:mm:ss]
  const dmyMatch = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    const year = parseInt(dmyMatch[3], 10);
    const hour = dmyMatch[4] ? parseInt(dmyMatch[4], 10) : 0;
    const minute = dmyMatch[5] ? parseInt(dmyMatch[5], 10) : 0;
    const second = dmyMatch[6] ? parseInt(dmyMatch[6], 10) : 0;
    const d = new Date(year, month, day, hour, minute, second);
    if (!isNaN(d.getTime())) return d.getTime();
  }

  // 2b. HH:mm[:ss] DD/MM/YYYY
  const timeDmyMatch = s.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s+(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
  if (timeDmyMatch) {
    const hour = parseInt(timeDmyMatch[1], 10);
    const minute = parseInt(timeDmyMatch[2], 10);
    const second = timeDmyMatch[3] ? parseInt(timeDmyMatch[3], 10) : 0;
    const day = parseInt(timeDmyMatch[4], 10);
    const month = parseInt(timeDmyMatch[5], 10) - 1;
    const year = parseInt(timeDmyMatch[6], 10);
    const d = new Date(year, month, day, hour, minute, second);
    if (!isNaN(d.getTime())) return d.getTime();
  }

  // 2c. ISO-8601 with timezone (Z / +HH:mm / -HH:mm) or fractional seconds (.sss)
  // Must run before local-time YYYY-MM-DD regex to preserve UTC offset and millisecond precision.
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(s) ||
      /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}\.\d+/i.test(s)) {
    const isoParsed = Date.parse(s);
    if (!isNaN(isoParsed)) return isoParsed;
  }

  // 3. YYYY/MM/DD or YYYY-MM-DD or YYYY.MM.DD [T| ]HH:mm[:ss] (local time without timezone/ms)
  const ymdMatch = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10) - 1;
    const day = parseInt(ymdMatch[3], 10);
    const hour = ymdMatch[4] ? parseInt(ymdMatch[4], 10) : 0;
    const minute = ymdMatch[5] ? parseInt(ymdMatch[5], 10) : 0;
    const second = ymdMatch[6] ? parseInt(ymdMatch[6], 10) : 0;
    const d = new Date(year, month, day, hour, minute, second);
    if (!isNaN(d.getTime())) return d.getTime();
  }

  // 4. Standard ISO or Date.parse
  const parsed = Date.parse(s);
  if (!isNaN(parsed)) return parsed;

  return 0;
}

/**
 * Sort movies by update_at timestamp descending (newest updated first)
 */
export function sortMoviesByUpdateAt<T extends { updated_at?: string; stt?: string | number }>(movies: T[]): T[] {
  return [...movies].sort((a, b) => {
    const timeA = parseUpdateTimestamp(a.updated_at);
    const timeB = parseUpdateTimestamp(b.updated_at);

    if (timeA > 0 && timeB > 0 && timeA !== timeB) {
      return timeB - timeA; // Mới nhất lên đầu
    }
    if (timeA > 0 && timeB === 0) return -1;
    if (timeB > 0 && timeA === 0) return 1;

    // Fallback nếu không có time hoặc bằng nhau: dựa theo STT giảm dần
    const sttA = typeof a.stt === 'number' ? a.stt : parseInt(String(a.stt || 0), 10);
    const sttB = typeof b.stt === 'number' ? b.stt : parseInt(String(b.stt || 0), 10);
    if (!isNaN(sttA) && !isNaN(sttB) && sttA !== sttB) {
      return sttB - sttA;
    }
    return 0;
  });
}

