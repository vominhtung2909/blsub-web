export interface MovieItem {
  id?: string;
  stt?: string | number;
  name: string;
  slug: string;
  ten_viet?: string;
  ten_tieng_anh?: string;
  ten_goc?: string;
  anh_bia?: string;
  noi_dung?: string;
  nam_phat_hanh?: string | number;
  thoi_luong?: string;
  dien_vien?: string;
  trang_thai?: string;
  type?: string;
  genres?: string;
  updated_at?: string;
  views?: number | string;
  views_week?: number | string;
  views_last_week?: number | string;
  display_views?: number;
  original_name?: string;
  thumb_url: string;
  poster_url: string;
  created?: string;
  modified?: string;
  description?: string;
  total_episodes?: number | string;
  current_episode?: string;
  time?: string;
  quality?: string;
  language?: string;
  director?: string | null;
  casts?: string | null;
  rating?: number | string;
  country?: string;
  tag?: string;
  subtitles?: SubtitleItem[];
  category?: Record<string, CategoryGroup>;
  mo_ta_seo?: string;
  tu_khoa?: string;
  faq?: string;
  canh_bao_18?: string;
}

export interface SubtitleItem {
  lang: string; // 'vi' | 'en' | 'th' | 'ko' | 'ja' | 'zh'
  label: string;
  url: string;
}

export interface CategoryGroup {
  group: {
    id: string;
    name: string;
  };
  list: CategoryItem[];
}

export interface CategoryItem {
  id: string;
  name: string;
}

export interface EpisodeItem {
  name: string;
  title?: string;
  Title?: string;
  slug: string;
  embed: string;
  url?: string;
  m3u8?: string;
  server_type?: string;
}

export interface EpisodeServer {
  server_name: string;
  server_key?: string;
  server_type?: string;
  items: EpisodeItem[];
}

export interface MovieDetail extends MovieItem {
  episodes: EpisodeServer[];
  episodes_voe?: { title: string; Title?: string; url: string }[];
  episodes_dailymotion?: { title: string; Title?: string; url: string }[];
  episodes_x?: { title: string; Title?: string; url: string }[];
  episodes_rumble?: { title: string; Title?: string; url: string }[];
  episodes_telegram?: { title: string; Title?: string; url: string }[];
  episodes_okru?: { title: string; Title?: string; url: string }[];
  episodes_doodstream?: { title: string; Title?: string; url: string }[];
}

export interface PaginateInfo {
  current_page: number;
  total_page: number;
  total_items: number;
  items_per_page: number;
}

export interface ApiResponseList {
  status: string;
  paginate?: PaginateInfo;
  cat?: {
    name: string;
    title: string;
    slug: string;
  };
  items: MovieItem[];
}

export interface ApiResponseDetail {
  status: string;
  movie: MovieDetail;
  msg?: string;
}

export interface WatchHistoryItem {
  slug: string;
  name: string;
  poster_url: string;
  thumb_url?: string;
  serverIndex: number;
  serverName: string;
  episodeIndex: number;
  episodeName: string;
  episodeSlug: string;
  timestamp: number;
  quality?: string;
  current_episode?: string;
}

export interface BookmarkItem {
  slug: string;
  name: string;
  poster_url: string;
  thumb_url?: string;
  original_name?: string;
  quality?: string;
  current_episode?: string;
  addedAt: number;
}

export type ViewMode =
  | 'home'
  | 'movies'
  | 'watch'
  | 'search'
  | 'list'
  | 'favorites'
  | 'history'
  | 'source_code'
  | 'comic_hub'
  | 'comic_detail'
  | 'comic_reader'
  | 'novel_hub'
  | 'novel_detail'
  | 'novel_reader'
  | 'universal_genre'
  | 'universal_country'
  | 'latest_updates'
  | 'rankings'
  | 'trust_about'
  | 'trust_contact'
  | 'trust_privacy'
  | 'trust_terms'
  | 'trust_dmca'
  | 'not_found';

export interface Category {
  id?: string;
  name: string;
  slug: string;
  description?: string;
}

export interface CategoryOption {
  name: string;
  slug: string;
  description?: string;
}
