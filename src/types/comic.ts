export interface ComicChapter {
  id: string;
  chapterNumber: number;
  title: string;
  releasedAt: string;
  pages: string[];
  created_at?: string;
  updated_at?: string;
  createdAt?: string;
  updatedAt?: string;
  released_at?: string;
  published_at?: string;
}

export interface ComicItem {
  id: string;
  stt?: string | number;
  title: string;
  slug: string;
  cover: string;
  banner?: string;
  author: string;
  artist?: string;
  totalChapters: number;
  latestChapter: string;
  status: 'ongoing' | 'completed';
  rawStatus?: string; // e.g. "Đang tiến hành" | "Đã hoàn thành"
  genres: string[];
  synopsis: string;
  views: number;
  views_week?: number;
  views_last_week?: number;
  display_views?: number;
  rating: number;
  releaseYear?: number | string;
  country?: string;
  linkNguonCao?: string;
  updatedAt: string;
  lastChapterAt?: string;
  createdAt?: string;
  badge?: string;
  chapters?: ComicChapter[];

  // 11-column Google Sheet direct aliases + optional SEO columns
  ten_truyen?: string;
  anh_bia?: string;
  tac_gia?: string;
  the_loai?: string;
  quoc_gia?: string;
  trang_thai?: string;
  noi_dung?: string;
  link_nguon_cao?: string;
  updated_at?: string;
  created_at?: string;
  last_chapter_at?: string;
  mo_ta_seo?: string;
  tu_khoa?: string;
  faq?: string;
  canh_bao_18?: string;
}

export interface ComicBookmarkItem {
  id: string;
  slug: string;
  title: string;
  cover: string;
  latestChapter: string;
  lastReadChapter?: number;
  addedAt: number;
}
