export type FeedContentType = 'movie' | 'comic' | 'novel';

export interface FeedCommentReply {
  id: string;
  author: string;
  avatar?: string;
  text: string;
  createdAt: number;
  likes: number;
  likedByMe?: boolean;
}

export interface FeedComment {
  id: string;
  author: string;
  avatar?: string;
  text: string;
  createdAt: number;
  likes: number;
  likedByMe?: boolean;
  replies?: FeedCommentReply[];
}

export interface BloomOrbitFeedItem {
  id: string; // unique key e.g. "movie:slug" or "comic:slug" or "novel:slug"
  type: FeedContentType;
  slug: string;
  title: string;
  subTitle?: string;
  cover: string;
  authorOrDirector?: string;
  country?: string;
  status?: string;
  genres: string[];
  summary: string;
  updatedAt?: string | number;
  views?: number;
  rating?: number;
  episodesOrChaptersCount?: number;
  sourceUrl?: string;
}
