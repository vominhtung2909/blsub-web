import { FeedComment, FeedCommentReply } from '../types/orbitFeed';

const ORBIT_COMMENTS_STORAGE_KEY = 'bloom_social_feed_comments_v2';
const ORBIT_LIKES_STORAGE_KEY = 'bloom_social_feed_likes_v2';

// Natural starter comments using standard social media style
const STARTER_COMMENTS: Record<string, FeedComment[]> = {
  default: [
    {
      id: 'comm-default-1',
      author: 'Mai Anh (Hủ Nữ Chính Hiệu)',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      text: 'Bộ này hay dã man mọi người ơi! Hai bạn diễn xuất siêu tự nhiên, chemistry ngọt lịm từ đầu đến cuối luôn á ❤️',
      createdAt: Date.now() - 1000 * 60 * 60 * 3,
      likes: 42,
      replies: [
        {
          id: 'reply-default-1',
          author: 'Trần Bảo',
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
          text: 'Công nhận luôn, đoạn cao trào xem mà xúc động rơm rớm nước mắt 😭',
          createdAt: Date.now() - 1000 * 60 * 60 * 1,
          likes: 8,
        },
      ],
    },
    {
      id: 'comm-default-2',
      author: 'Hoàng Nam',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
      text: 'Nét vẽ và bối cảnh được đầu tư cực kỳ tỉ mỉ. 10/10 điểm rất đáng để cày ngay đêm nay!',
      createdAt: Date.now() - 1000 * 60 * 60 * 9,
      likes: 19,
      replies: [],
    },
  ],
};

export function getOrbitComments(feedItemId: string): FeedComment[] {
  try {
    const raw = localStorage.getItem(ORBIT_COMMENTS_STORAGE_KEY);
    const allComments: Record<string, FeedComment[]> = raw ? JSON.parse(raw) : {};

    let itemComments = allComments[feedItemId];

    if (!itemComments || itemComments.length === 0) {
      itemComments = (STARTER_COMMENTS[feedItemId] || STARTER_COMMENTS.default).map((c) => ({
        ...c,
        id: `${feedItemId}-${c.id}`,
        replies: (c.replies || []).map((r) => ({
          ...r,
          id: `${feedItemId}-${r.id}`,
        })),
      }));
    }

    // Merge liked status from liked storage
    const likedSet = getMyLikedComments();
    return itemComments.map((c) => ({
      ...c,
      likedByMe: likedSet.has(c.id),
      replies: (c.replies || []).map((r) => ({
        ...r,
        likedByMe: likedSet.has(r.id),
      })),
    }));
  } catch (e) {
    console.warn('[FeedComments] getOrbitComments error:', e);
    return [];
  }
}

export function addOrbitComment(feedItemId: string, author: string, text: string): FeedComment {
  const newComment: FeedComment = {
    id: `comm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author: author.trim() || 'Người Dùng Khách',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    text: text.trim(),
    createdAt: Date.now(),
    likes: 1,
    likedByMe: true,
    replies: [],
  };

  try {
    const raw = localStorage.getItem(ORBIT_COMMENTS_STORAGE_KEY);
    const allComments: Record<string, FeedComment[]> = raw ? JSON.parse(raw) : {};

    const currentList = allComments[feedItemId] || (STARTER_COMMENTS[feedItemId] || STARTER_COMMENTS.default).map((c) => ({
      ...c,
      id: `${feedItemId}-${c.id}`,
      replies: (c.replies || []).map((r) => ({
        ...r,
        id: `${feedItemId}-${r.id}`,
      })),
    }));

    const updated = [newComment, ...currentList];
    allComments[feedItemId] = updated;
    localStorage.setItem(ORBIT_COMMENTS_STORAGE_KEY, JSON.stringify(allComments));

    // Mark as liked by current user
    toggleCommentLike(newComment.id, true);

    window.dispatchEvent(new CustomEvent('bloom_social_comment_added', { detail: { feedItemId, comment: newComment } }));
  } catch (e) {
    console.error('[FeedComments] addOrbitComment error:', e);
  }

  return newComment;
}

export function addOrbitReply(
  feedItemId: string,
  parentCommentId: string,
  author: string,
  text: string
): FeedCommentReply | null {
  const newReply: FeedCommentReply = {
    id: `reply-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author: author.trim() || 'Người Dùng Khách',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    text: text.trim(),
    createdAt: Date.now(),
    likes: 1,
    likedByMe: true,
  };

  try {
    const raw = localStorage.getItem(ORBIT_COMMENTS_STORAGE_KEY);
    const allComments: Record<string, FeedComment[]> = raw ? JSON.parse(raw) : {};

    const currentList = allComments[feedItemId] || (STARTER_COMMENTS[feedItemId] || STARTER_COMMENTS.default).map((c) => ({
      ...c,
      id: `${feedItemId}-${c.id}`,
      replies: (c.replies || []).map((r) => ({
        ...r,
        id: `${feedItemId}-${r.id}`,
      })),
    }));

    const targetComment = currentList.find((c) => c.id === parentCommentId);
    if (targetComment) {
      if (!targetComment.replies) targetComment.replies = [];
      targetComment.replies.push(newReply);

      allComments[feedItemId] = currentList;
      localStorage.setItem(ORBIT_COMMENTS_STORAGE_KEY, JSON.stringify(allComments));
      toggleCommentLike(newReply.id, true);

      window.dispatchEvent(
        new CustomEvent('bloom_social_reply_added', {
          detail: { feedItemId, parentCommentId, reply: newReply },
        })
      );
      return newReply;
    }
  } catch (e) {
    console.error('[FeedComments] addOrbitReply error:', e);
  }

  return null;
}

export function getMyLikedComments(): Set<string> {
  try {
    const raw = localStorage.getItem(ORBIT_LIKES_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function toggleCommentLike(commentId: string, forceLike = false): { isLiked: boolean } {
  try {
    const likedSet = getMyLikedComments();
    let isLiked = false;

    if (forceLike || !likedSet.has(commentId)) {
      likedSet.add(commentId);
      isLiked = true;
    } else {
      likedSet.delete(commentId);
      isLiked = false;
    }

    localStorage.setItem(ORBIT_LIKES_STORAGE_KEY, JSON.stringify(Array.from(likedSet)));

    // Update count in comment/reply records in storage
    const rawComments = localStorage.getItem(ORBIT_COMMENTS_STORAGE_KEY);
    if (rawComments) {
      const allComments: Record<string, FeedComment[]> = JSON.parse(rawComments);
      let changed = false;

      for (const feedKey of Object.keys(allComments)) {
        const list = allComments[feedKey];
        for (const c of list) {
          if (c.id === commentId) {
            c.likes = Math.max(0, c.likes + (isLiked ? 1 : -1));
            changed = true;
            break;
          }
          if (c.replies) {
            const r = c.replies.find((reply) => reply.id === commentId);
            if (r) {
              r.likes = Math.max(0, r.likes + (isLiked ? 1 : -1));
              changed = true;
              break;
            }
          }
        }
        if (changed) break;
      }

      if (changed) {
        localStorage.setItem(ORBIT_COMMENTS_STORAGE_KEY, JSON.stringify(allComments));
      }
    }

    window.dispatchEvent(new CustomEvent('bloom_social_like_changed', { detail: { commentId, isLiked } }));
    return { isLiked };
  } catch (e) {
    console.error('[FeedComments] toggleCommentLike error:', e);
    return { isLiked: false };
  }
}
