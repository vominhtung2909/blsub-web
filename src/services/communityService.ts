import { ThreadPost, ThreadReply } from '../types/community';

const THREADS_STORAGE_KEY = 'bl_community_threads_v1';
const USER_NICKNAME_KEY = 'bl_community_user_nickname';

export const POPULAR_TAGS = [
  '#ReviewPhim',
  '#GócTruyện',
  '#HóngHớt',
  '#TìmPhim',
  '#TiểuThuyết',
  '#ThảoLuận',
  '#Spoiler',
  '#NgọtSâuRăng',
  '#CổTrang',
  '#ThanhXuân',
];

const INITIAL_THREADS: ThreadPost[] = [
  {
    id: 'thread-1',
    authorName: 'Hạ Tuyết Chi',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    authorBadge: 'Tác Giả Đam Mỹ',
    content:
      'Hôm nay xem lại Sơn Hà Lệnh và Trần Tình Lệnh trên BLSub, cảm xúc vẫn vẹn nguyên như ngày đầu. Ánh mắt Chu Tử Thư nhìn Ôn Khách Hành giữa làn tuyết rơi thực sự không cần nói một lời nào cũng đủ hiểu thấu tâm can... Mọi người thích couple cổ trang nào nhất trong vũ trụ đam mỹ ạ?',
    tags: ['#ReviewPhim', '#CổTrang', '#ThảoLuận'],
    createdAt: Date.now() - 1000 * 60 * 25, // 25 mins ago
    likes: 142,
    isLiked: false,
    replies: [
      {
        id: 'reply-1-1',
        authorName: 'Lam Vong Nguyệt',
        authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        content: 'Vẫn mãi mê Vong Tiện! Nhạc phim Vô Kiền mỗi lần bật lên là nổi da gà luôn á tỷ.',
        createdAt: Date.now() - 1000 * 60 * 18,
        likes: 34,
      },
      {
        id: 'reply-1-2',
        authorName: 'Ôn Tiểu Quỷ',
        authorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        content: 'Ôn Khách Hành cười một cái là cả giang hồ điên đảo. Vote 1000 phiếu cho Ôn Chu!',
        createdAt: Date.now() - 1000 * 60 * 10,
        likes: 19,
      },
    ],
  },
  {
    id: 'thread-2',
    authorName: 'Tiêu Mộng Hủ',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    authorBadge: 'Hủ Nữ Cấp 10',
    content:
      'Cảnh báo mê đắm: Bộ truyện tranh Dạ Ký (Painter of the Night) và Hoa Nở Nơi Đáy Vực trên tab Truyện Tranh vừa cập nhật chap mới nét vẽ siêu cuốn! Nét vẽ công phúc hắc, thụ mỹ nhân vẽ tỉ mỉ từng sợi tóc. Ai đang đói manhwa chất lượng cao thì cày ngay nhé!',
    tags: ['#GócTruyện', '#Manhwa', '#NgọtSâuRăng'],
    createdAt: Date.now() - 1000 * 60 * 95, // 1.5 hours ago
    likes: 98,
    isLiked: false,
    replies: [
      {
        id: 'reply-2-1',
        authorName: 'Khang Du',
        authorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
        content: 'Chap mới công ghen xỉu luôn, xem vừa nghẹn vừa kích thích!',
        createdAt: Date.now() - 1000 * 60 * 60,
        likes: 12,
      },
    ],
  },
  {
    id: 'thread-3',
    authorName: 'Lạc Vô Ưu',
    authorAvatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80',
    authorBadge: 'Mọt Tiểu Thuyết',
    content:
      'Bộ tiểu thuyết "Thâm Tình Trọng Sinh: Sát Thủ Trở Về" chuẩn 30 chương trên app đọc cuốn không dứt ra được. Ngôi kể thứ nhất ("Tôi") bộc lộ nội tâm giằng xé giữa thù hận và tình yêu cực kỳ chân thực. Đặc biệt tính năng Code Execution Python gộp full story copy 1 click quá tiện cho ai thích lưu trữ offline đọc máy tính bảng!',
    tags: ['#TiểuThuyết', '#30Chương', '#ReviewPhim'],
    createdAt: Date.now() - 1000 * 60 * 180, // 3 hours ago
    likes: 215,
    isLiked: true,
    replies: [
      {
        id: 'reply-3-1',
        authorName: 'Bạch Thố',
        authorAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
        content: 'Công nhận nút gộp file Python đỉnh thật, tải về nguyên cuốn 30.000 chữ lưu đọc máy bay chuẩn bài.',
        createdAt: Date.now() - 1000 * 60 * 120,
        likes: 45,
      },
    ],
  },
  {
    id: 'thread-4',
    authorName: 'Minh Triết BL',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    authorBadge: 'Thành Viên Tích Cực',
    content:
      'Series BL học đường Thái Lan tuần này plot twist sốc óc quá anh em ơi! Nam chính thừa nhận tình cảm ngay giữa sân trường dưới mưa... Chemistry nổ tung màn hình! Mọi người đã xem tập mới chưa vào thảo luận với tui đi!',
    tags: ['#HóngHớt', '#ReviewPhim', '#ThanhXuân'],
    createdAt: Date.now() - 1000 * 60 * 360, // 6 hours ago
    likes: 87,
    isLiked: false,
    replies: [],
  },
  {
    id: 'thread-5',
    authorName: 'Hàn Nguyệt Dạ',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    authorBadge: 'Góc Gợi Ý',
    content:
      'Mọi người ơi cho em xin vài tựa phim hoặc truyện tranh đề tài ABO hoặc thanh xuân vườn trường có kết HE (Happy Ending) với ạ! Đang bị stress cần nạp vitamin ngọt ngào gấp hihi!',
    tags: ['#TìmPhim', '#ThảoLuận', '#NgọtSâuRăng'],
    createdAt: Date.now() - 1000 * 60 * 600, // 10 hours ago
    likes: 63,
    isLiked: false,
    replies: [
      {
        id: 'reply-5-1',
        authorName: 'Tiểu Mộc',
        authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        content: 'Cày ngay Semantic Error (Lỗi Logic) hoặc Cherry Magic bản Thái nha bồ, ngọt muốn sâu răng luôn!',
        createdAt: Date.now() - 1000 * 60 * 400,
        likes: 21,
      },
    ],
  },
];

export function getCommunityThreads(): ThreadPost[] {
  try {
    const raw = localStorage.getItem(THREADS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(INITIAL_THREADS));
      return INITIAL_THREADS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error loading community threads', err);
    return INITIAL_THREADS;
  }
}

export function saveCommunityThreads(threads: ThreadPost[]): void {
  try {
    localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threads));
  } catch (err) {
    console.error('Error saving community threads', err);
  }
}

export function getUserNickname(): string {
  try {
    return localStorage.getItem(USER_NICKNAME_KEY) || 'Hủ Nữ Vũ Trụ';
  } catch {
    return 'Hủ Nữ Vũ Trụ';
  }
}

export function setUserNickname(name: string): void {
  try {
    localStorage.setItem(USER_NICKNAME_KEY, name);
  } catch {
    // ignore
  }
}

export function createThreadPost(
  content: string,
  tags: string[],
  authorName?: string
): ThreadPost {
  const threads = getCommunityThreads();
  const finalAuthor = authorName?.trim() || getUserNickname();
  setUserNickname(finalAuthor);

  const newPost: ThreadPost = {
    id: 'thread-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    authorName: finalAuthor,
    authorAvatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(finalAuthor)}`,
    authorBadge: 'Thành Viên Mới',
    content: content.trim(),
    tags: tags.length > 0 ? tags : ['#ThảoLuận'],
    createdAt: Date.now(),
    likes: 1,
    isLiked: true,
    replies: [],
    isUserPost: true,
  };

  const updated = [newPost, ...threads];
  saveCommunityThreads(updated);
  return newPost;
}

export function toggleThreadLike(threadId: string): { likes: number; isLiked: boolean } {
  const threads = getCommunityThreads();
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) return { likes: 0, isLiked: false };

  if (thread.isLiked) {
    thread.likes = Math.max(0, thread.likes - 1);
    thread.isLiked = false;
  } else {
    thread.likes = thread.likes + 1;
    thread.isLiked = true;
  }

  saveCommunityThreads(threads);
  return { likes: thread.likes, isLiked: thread.isLiked };
}

export function addThreadReply(
  threadId: string,
  content: string,
  authorName?: string
): ThreadReply | null {
  const threads = getCommunityThreads();
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) return null;

  const finalAuthor = authorName?.trim() || getUserNickname();
  setUserNickname(finalAuthor);

  const newReply: ThreadReply = {
    id: 'reply-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    authorName: finalAuthor,
    authorAvatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(finalAuthor)}`,
    content: content.trim(),
    createdAt: Date.now(),
    likes: 0,
    isLiked: false,
  };

  thread.replies.push(newReply);
  saveCommunityThreads(threads);
  return newReply;
}

export function deleteThreadPost(threadId: string): boolean {
  const threads = getCommunityThreads();
  const filtered = threads.filter((t) => t.id !== threadId);
  saveCommunityThreads(filtered);
  return true;
}

export function formatTimeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / (1000 * 60));
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
}
