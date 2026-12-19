export interface ThreadReply {
  id: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  createdAt: number;
  likes: number;
  isLiked?: boolean;
}

export interface ThreadPost {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorBadge?: string;
  content: string;
  tags: string[];
  createdAt: number;
  likes: number;
  isLiked?: boolean;
  replies: ThreadReply[];
  isUserPost?: boolean;
}
