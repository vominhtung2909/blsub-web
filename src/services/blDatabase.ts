import { MovieDetail, EpisodeServer } from '../types/movie';

export interface BLTagOption {
  name: string;
  slug: string;
  color?: string;
}

export const BL_TAGS: BLTagOption[] = [
  { name: 'Tất cả', slug: 'all' },
  { name: 'Ngọt ngào', slug: 'ngot-ngao', color: 'pink' },
  { name: 'Học đường', slug: 'hoc-duong', color: 'cyan' },
  { name: 'Cổ trang', slug: 'co-trang', color: 'amber' },
  { name: 'Hài hước', slug: 'hai-huoc', color: 'yellow' },
  { name: 'Tổng tài / Đô thị', slug: 'tong-tai', color: 'purple' },
  { name: 'Thanh xuân', slug: 'thanh-xuan', color: 'emerald' },
  { name: 'Kỳ ảo / Hệ thống', slug: 'ky-ao', color: 'fuchsia' },
  { name: 'Giới giải trí', slug: 'gioi-giai-tri', color: 'rose' },
  { name: 'Niên hạ', slug: 'nien-ha', color: 'indigo' },
  { name: 'Cường cường', slug: 'cuong-cuong', color: 'red' },
];

// No mock data - completely driven by live Google Sheet CSV
export const CURATED_BL_MOVIES: MovieDetail[] = [];

export function getCuratedBLMovies(): MovieDetail[] {
  return [];
}

export function findCuratedBLDetail(_slugOrId: string): MovieDetail | undefined {
  return undefined;
}

export function ensureBLServers(detail: MovieDetail): MovieDetail {
  if (detail.episodes && detail.episodes.length > 0) {
    return detail;
  }
  return {
    ...detail,
    episodes: [
      {
        server_name: 'Server 1',
        server_key: 'voe',
        server_type: 'server_voe',
        items: [],
      },
      {
        server_name: 'Server 2',
        server_key: 'dailymotion',
        server_type: 'server_dailymotion',
        items: [],
      },
      {
        server_name: 'Server 3',
        server_key: 'okru',
        server_type: 'server_okru',
        items: [],
      },
    ],
  };
}
