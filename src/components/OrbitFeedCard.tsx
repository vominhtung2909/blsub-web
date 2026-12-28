import React, { useState, useMemo, useRef } from 'react';
import {
  Play,
  BookOpen,
  Book,
  Heart,
  MessageCircle,
  Share2,
  Send,
  ChevronDown,
  ChevronUp,
  Clock,
  Bookmark,
  Check,
  CornerDownRight,
  User,
} from 'lucide-react';
import { BloomOrbitFeedItem, FeedComment, FeedCommentReply } from '../types/orbitFeed';
import { normalizeImageUrl } from '../services/imageUtils';
import {
  getOrbitComments,
  addOrbitComment,
  addOrbitReply,
  toggleCommentLike,
} from '../services/orbitCommentService';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';

interface OrbitFeedCardProps {
  item: BloomOrbitFeedItem;
  onOpenMovie?: (slug: string) => void;
  onOpenComic?: (slug: string) => void;
  onOpenNovel?: (slug: string) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (item: BloomOrbitFeedItem) => void;
}

function formatTimeAgo(timestamp: number): string {
  const diff = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(diff / (1000 * 60));
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return new Date(timestamp).toLocaleDateString('vi-VN');
}

export const OrbitFeedCard: React.FC<OrbitFeedCardProps> = ({
  item,
  onOpenMovie,
  onOpenComic,
  onOpenNovel,
  isBookmarked = false,
  onToggleBookmark,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [comments, setComments] = useState<FeedComment[]>(() => getOrbitComments(item.id));
  const [commentInput, setCommentInput] = useState('');
  const [activeReplyCommentId, setActiveReplyCommentId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [authorName] = useState(() => {
    try {
      return localStorage.getItem('bloom_user_display_name') || 'Thành Viên';
    } catch {
      return 'Thành Viên';
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const commentInputRef = useRef<HTMLInputElement>(null);

  // Badge metadata config based on item type
  const typeConfig = useMemo(() => {
    switch (item.type) {
      case 'movie':
        return {
          label: '🎬 Phim',
          badgeClass:
            'bg-pink-500/15 text-pink-300 border-pink-500/40 shadow-sm shadow-pink-500/20',
          actionText: 'Xem Phim',
          actionIcon: <Play className="w-4 h-4 fill-current" />,
          actionBtnClass:
            'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-md shadow-pink-900/30',
          tagClass: 'bg-pink-950/40 text-pink-300 border-pink-500/25',
          borderHover: 'hover:border-pink-500/30',
        };
      case 'comic':
        return {
          label: '📖 Truyện Tranh',
          badgeClass:
            'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 shadow-sm shadow-cyan-500/20',
          actionText: 'Đọc Ngay',
          actionIcon: <BookOpen className="w-4 h-4" />,
          actionBtnClass:
            'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-md shadow-cyan-900/30',
          tagClass: 'bg-cyan-950/40 text-cyan-300 border-cyan-500/25',
          borderHover: 'hover:border-cyan-500/30',
        };
      case 'novel':
        return {
          label: '📜 Tiểu Thuyết',
          badgeClass:
            'bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/20',
          actionText: 'Đọc Ngay',
          actionIcon: <Book className="w-4 h-4" />,
          actionBtnClass:
            'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-md shadow-amber-900/30',
          tagClass: 'bg-amber-950/40 text-amber-300 border-amber-500/25',
          borderHover: 'hover:border-amber-500/30',
        };
    }
  }, [item.type]);

  // Determine top-voted comment (highest likes with >= 2 likes)
  const { topComment, otherComments } = useMemo(() => {
    if (comments.length === 0) return { topComment: null, otherComments: [] };
    const sorted = [...comments].sort((a, b) => b.likes - a.likes);
    const highest = sorted[0];
    if (highest && highest.likes >= 3) {
      return {
        topComment: highest,
        otherComments: comments.filter((c) => c.id !== highest.id),
      };
    }
    return {
      topComment: null,
      otherComments: comments,
    };
  }, [comments]);

  const itemHref = buildContentHref(item.type, item.slug);

  const handleAction = (e?: React.MouseEvent) => {
    if (e) {
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
    }
    if (item.type === 'movie' && onOpenMovie) onOpenMovie(item.slug);
    else if (item.type === 'comic' && onOpenComic) onOpenComic(item.slug);
    else if (item.type === 'novel' && onOpenNovel) onOpenNovel(item.slug);
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const newComm = addOrbitComment(item.id, authorName, commentInput);
    setComments((prev) => [newComm, ...prev]);
    setCommentInput('');
    setIsSubmitting(false);
  };

  const handleSendReply = (parentCommentId: string) => {
    if (!replyInput.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const newReply = addOrbitReply(item.id, parentCommentId, authorName, replyInput);
    if (newReply) {
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === parentCommentId) {
            return {
              ...c,
              replies: [...(c.replies || []), newReply],
            };
          }
          return c;
        })
      );
      setReplyInput('');
      setActiveReplyCommentId(null);
    }
    setIsSubmitting(false);
  };

  const handleLikeComment = (commentId: string) => {
    const { isLiked } = toggleCommentLike(commentId);
    setComments((prev) =>
      prev.map((c) => {
        if (c.id === commentId) {
          return {
            ...c,
            likes: Math.max(0, c.likes + (isLiked ? 1 : -1)),
            likedByMe: isLiked,
          };
        }
        if (c.replies && c.replies.length > 0) {
          return {
            ...c,
            replies: c.replies.map((r) =>
              r.id === commentId
                ? {
                    ...r,
                    likes: Math.max(0, r.likes + (isLiked ? 1 : -1)),
                    likedByMe: isLiked,
                  }
                : r
            ),
          };
        }
        return c;
      })
    );
  };

  const handleShare = () => {
    const url = `${window.location.origin}?type=${item.type}&slug=${item.slug}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const startReply = (comment: FeedComment) => {
    setActiveReplyCommentId((prev) => (prev === comment.id ? null : comment.id));
    setReplyInput(`@${comment.author} `);
  };

  return (
    <article
      id={`feed-${item.id}`}
      className={`relative rounded-3xl p-4 sm:p-6 bg-slate-900/80 backdrop-blur-xl border border-white/10 shadow-xl transition-all duration-300 ${typeConfig.borderHover} overflow-hidden`}
    >
      {/* HEADER: Badge phân loại + Ngày đăng + Hành động Lưu/Chia sẻ */}
      <div className="relative z-10 flex items-center justify-between gap-3 mb-4 pb-3 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          {/* Nhãn phân loại bài viết */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all ${typeConfig.badgeClass}`}
          >
            {typeConfig.label}
          </span>

          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Clock className="w-3 h-3 text-slate-500" />
            <span>
              {typeof item.updatedAt === 'number'
                ? new Date(item.updatedAt).toLocaleDateString('vi-VN')
                : item.updatedAt}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleBookmark && (
            <button
              onClick={() => onToggleBookmark(item)}
              title={isBookmarked ? 'Bỏ lưu' : 'Lưu tác phẩm'}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isBookmarked
                  ? 'bg-pink-500/20 text-pink-400 border-pink-400/40'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white border-white/5'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
          )}

          <button
            onClick={handleShare}
            title="Chia sẻ bài viết"
            className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white border border-white/5 transition-all cursor-pointer flex items-center gap-1 text-xs"
          >
            {copiedLink ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* NỘI DUNG TÁC PHẨM: Ảnh bìa bo góc + Tiêu đề in đậm + Tác giả + Thể loại + Tóm tắt */}
      <div className="relative z-10 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
        {/* Ảnh bìa bo góc */}
        <a
          href={itemHref}
          onClick={handleAction}
          className="relative block w-full sm:w-[145px] md:w-[165px] shrink-0 rounded-2xl overflow-hidden border border-white/10 shadow-lg cursor-pointer group/cover aspect-[3/4]"
        >
          <img
            src={normalizeImageUrl(item.cover)}
            alt={item.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover rounded-xl transition-transform duration-500 group-hover/cover:scale-105"
            onError={(e) => {
              e.currentTarget.src = 'https://placehold.co/300x400?text=BLSUB.top+BL';
            }}
          />
          {/* Overlay hover */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/cover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="p-3 rounded-full bg-white/20 backdrop-blur-md text-white shadow-lg scale-90 group-hover/cover:scale-100 transition-transform">
              {typeConfig.actionIcon}
            </span>
          </div>

          {item.status && (
            <div className="absolute top-2 left-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/75 backdrop-blur-md text-slate-200 border border-white/10">
                {item.status}
              </span>
            </div>
          )}
        </a>

        {/* Cột thông tin chi tiết */}
        <div className="flex-1 min-w-0 space-y-3 w-full">
          <div>
            <a href={itemHref} onClick={handleAction} className="block">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white hover:text-cyan-300 transition-colors font-heading tracking-normal cursor-pointer line-clamp-2">
                {item.title}
              </h2>
            </a>

            {item.subTitle && (
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5 font-medium line-clamp-1">
                {item.subTitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs text-slate-300">
              {item.authorOrDirector && (
                <span className="flex items-center gap-1">
                  <span className="text-slate-400">Tác giả / Studio:</span>
                  <strong className="text-white font-medium">{item.authorOrDirector}</strong>
                </span>
              )}
              {item.country && (
                <span className="flex items-center gap-1">
                  <span className="text-slate-400">Quốc gia:</span>
                  <span className="text-slate-200 font-medium">{item.country}</span>
                </span>
              )}
              {item.episodesOrChaptersCount !== undefined && (
                <span className="text-pink-300 font-medium">
                  {item.type === 'movie'
                    ? `${item.episodesOrChaptersCount} tập`
                    : `${item.episodesOrChaptersCount} chương`}
                </span>
              )}
            </div>
          </div>

          {/* Tag Thể loại */}
          {item.genres.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {item.genres.map((g, idx) => (
                <span
                  key={idx}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${typeConfig.tagClass}`}
                >
                  #{g}
                </span>
              ))}
            </div>
          )}

          {/* Tóm tắt nội dung ngắn với Xem thêm / Thu gọn */}
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-black/25 p-3 rounded-2xl border border-white/5">
            <p className={isExpanded ? '' : 'line-clamp-2 sm:line-clamp-3'}>
              {item.summary || 'Chưa có tóm tắt chi tiết cho tác phẩm này.'}
            </p>
            {item.summary && item.summary.length > 110 && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="mt-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                {isExpanded ? (
                  <>
                    <span>Thu gọn</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Xem thêm...</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

          {/* Nút hành động chính: "Xem Phim" hoặc "Đọc Ngay" */}
          <div className="pt-1 flex items-center justify-between gap-3">
            <button
              onClick={handleAction}
              className={`px-4 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-all hover:opacity-90 active:scale-95 ${typeConfig.actionBtnClass}`}
            >
              {typeConfig.actionIcon}
              <span>{typeConfig.actionText}</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1 text-slate-300 font-medium">
                <MessageCircle className="w-3.5 h-3.5 text-slate-400" />
                <span>{comments.length} thảo luận</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KHU VỰC BÌNH LUẬN TRỰC TIẾP DƯỚI BÀI ĐĂNG */}
      <div className="relative z-10 mt-5 pt-4 border-t border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <MessageCircle className="w-4 h-4 text-cyan-400" />
            <span>Bình Luận ({comments.length})</span>
          </div>
          <span className="text-[11px] text-slate-400">Thảo luận trực tiếp không tải lại trang</span>
        </div>

        {/* BÌNH LUẬN ĐƯỢC NHIỀU LƯỢT THÍCH NHẤT - GHIM HÀNG ĐẦU */}
        {topComment && (
          <div className="mb-3.5 p-3 sm:p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-bold">
                  🔥 Bình luận hàng đầu
                </span>
                <span className="text-xs font-bold text-white">{topComment.author}</span>
              </div>
              <span className="text-[11px] text-slate-400">
                {formatTimeAgo(topComment.createdAt)}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed mb-2.5">
              {topComment.text}
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleLikeComment(topComment.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  topComment.likedByMe
                    ? 'bg-pink-500/20 text-pink-400 border border-pink-500/30'
                    : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/5'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    topComment.likedByMe ? 'fill-pink-400 text-pink-400' : ''
                  }`}
                />
                <span>Thích ({topComment.likes})</span>
              </button>

              <button
                onClick={() => startReply(topComment)}
                className="text-xs text-slate-400 hover:text-cyan-300 font-medium flex items-center gap-1 cursor-pointer"
              >
                <CornerDownRight className="w-3.5 h-3.5" />
                <span>Trả lời</span>
              </button>
            </div>

            {/* Trả lời con cho Top Comment */}
            {topComment.replies && topComment.replies.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-amber-500/20 space-y-1.5 pl-3 border-l-2 border-l-amber-500/30">
                {topComment.replies.map((reply) => (
                  <div key={reply.id} className="text-xs py-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-cyan-300">{reply.author}</span>
                      <span className="text-[10px] text-slate-400">
                        {formatTimeAgo(reply.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-200 mt-0.5">{reply.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Ô NHẬP BÌNH LUẬN NHANH */}
        <form onSubmit={handleSendComment} className="mb-3.5 flex items-center gap-2">
          <input
            ref={commentInputRef}
            type="text"
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="Viết bình luận của bạn..."
            className="flex-1 bg-black/40 border border-white/10 focus:border-cyan-400 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder-slate-400 outline-none transition-all shadow-inner"
          />
          <button
            type="submit"
            disabled={!commentInput.trim() || isSubmitting}
            title="Gửi bình luận"
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-cyan-950/40"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Gửi</span>
          </button>
        </form>

        {/* DANH SÁCH CÁC BÌNH LUẬN KHÁC */}
        {otherComments.length > 0 && (
          <div className="space-y-2.5">
            {otherComments.slice(0, 3).map((comm) => (
              <div
                key={comm.id}
                className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 text-[10px] font-bold">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-semibold text-white">{comm.author}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {formatTimeAgo(comm.createdAt)}
                  </span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed pl-8">{comm.text}</p>

                <div className="flex items-center gap-4 pl-8 text-xs">
                  <button
                    onClick={() => handleLikeComment(comm.id)}
                    className={`flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                      comm.likedByMe
                        ? 'text-pink-400'
                        : 'text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        comm.likedByMe ? 'fill-pink-400 text-pink-400' : ''
                      }`}
                    />
                    <span>Thích ({comm.likes})</span>
                  </button>

                  <button
                    onClick={() => startReply(comm)}
                    className="text-slate-400 hover:text-cyan-300 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <CornerDownRight className="w-3.5 h-3.5" />
                    <span>Trả lời</span>
                  </button>
                </div>

                {/* Danh sách phản hồi (Replies) */}
                {comm.replies && comm.replies.length > 0 && (
                  <div className="ml-8 mt-2 pt-2 border-t border-white/5 space-y-1.5 pl-3 border-l border-white/10">
                    {comm.replies.map((reply) => (
                      <div key={reply.id} className="text-xs py-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-cyan-300">{reply.author}</span>
                          <span className="text-[10px] text-slate-400">
                            {formatTimeAgo(reply.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-200 mt-0.5">{reply.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Form trả lời nhanh cho bình luận này */}
                {activeReplyCommentId === comm.id && (
                  <div className="ml-8 mt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={replyInput}
                      onChange={(e) => setReplyInput(e.target.value)}
                      placeholder={`Trả lời ${comm.author}...`}
                      autoFocus
                      className="flex-1 bg-black/50 border border-white/10 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-400 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(comm.id)}
                      disabled={!replyInput.trim()}
                      className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Gửi
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
};
