export interface NovelChapter {
  id: string;
  chapterNumber: number;
  title: string;
  content: string; // Full chapter text
  words: number;
  releasedAt: string;
  updated_at?: string;
}

export interface NovelItem {
  id: string;
  stt?: string | number;
  title: string;
  slug: string;
  cover: string;
  banner?: string;
  author: string;
  totalChapters: number;
  latestChapter: string;
  status: 'ongoing' | 'completed';
  rawStatus?: string; // e.g. "Đang tiến hành" | "Đã hoàn thành"
  genres: string[];
  quoteSnippet: string; // 2-line romantic / deep quote
  synopsis: string;
  views: number;
  views_week?: number;
  views_last_week?: number;
  display_views?: number;
  rating: number;
  wordCount: string;
  country?: string;
  linkNguonCao?: string;
  updatedAt: string;
  lastChapterAt?: string;
  last_chapter_at?: string;
  chaptersLoaded?: boolean;
  badge?: string;
  chapters?: NovelChapter[];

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
  mo_ta_seo?: string;
  tu_khoa?: string;
  faq?: string;
  canh_bao_18?: string;
}

export interface NovelBookmarkItem {
  id: string;
  slug: string;
  title: string;
  cover: string;
  author: string;
  lastReadChapter?: number;
  addedAt: number;
}

export type ReaderTheme = 'cosmic' | 'dark' | 'sepia' | 'light';
export type ReaderFont = 'sans' | 'serif' | 'mono';

export interface ReaderSettings {
  fontSize: number; // e.g. 18
  fontFamily: ReaderFont;
  theme: ReaderTheme;
  lineHeight: number; // 1.6, 1.8, 2.0
  maxWidth: 'narrow' | 'medium' | 'wide';
}
