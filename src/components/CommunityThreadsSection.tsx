import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Heart,
  Send,
  Share2,
  Sparkles,
  Hash,
  Flame,
  User,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  Smile,
} from 'lucide-react';
import { ThreadPost } from '../types/community';
import {
  getCommunityThreads,
  createThreadPost,
  toggleThreadLike,
  addThreadReply,
  deleteThreadPost,
  getUserNickname,
  setUserNickname,
  POPULAR_TAGS,
  formatTimeAgo,
} from '../services/communityService';

export interface CommunityThreadsSectionProps {
  activeTag?: string;
  onTagChange?: (tag: string) => void;
  onNavigateMovies?: () => void;
  onNavigateComics?: () => void;
  onNavigateNovels?: () => void;
  onSelectMovie?: (slug: string) => void;
  onSelectComic?: (slug: string) => void;
  onSelectNovel?: (slug: string) => void;
}

export const CommunityThreadsSection: React.FC<CommunityThreadsSectionProps> = ({
  activeTag: propActiveTag,
  onTagChange,
  onNavigateMovies,
  onNavigateComics,
  onNavigateNovels,
  onSelectMovie,
  onSelectComic,
  onSelectNovel,
}) => {
  const [threads, setThreads] = useState<ThreadPost[]>([]);
  const [localActiveTag, setLocalActiveTag] = useState<string>('all');
  const [contentInput, setContentInput] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['#ReviewPhim']);
  const [authorName, setAuthorName] = useState<string>('');
  const [isAuthorEditing, setIsAuthorEditing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const activeTag = propActiveTag !== undefined ? propActiveTag : localActiveTag;

  const handleSetActiveTag = (tag: string) => {
    if (onTagChange) onTagChange(tag);
    setLocalActiveTag(tag);
  };

  // Expanded replies state: record threadId -> boolean
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  // Reply input per thread
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  // Share toast
  const [shareToastId, setShareToastId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load threads and author name on mount
  useEffect(() => {
    const list = getCommunityThreads();
    setThreads(list);
    setAuthorName(getUserNickname());
  }, []);

  // Auto-resize textarea
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContentInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 260)}px`;
    }
  };

  const toggleTagSelection = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentInput.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const newPost = createThreadPost(contentInput, selectedTags, authorName);
      setThreads((prev) => [newPost, ...prev]);
      setContentInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLike = (threadId: string) => {
    const res = toggleThreadLike(threadId);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, likes: res.likes, isLiked: res.isLiked } : t
      )
    );
  };

  const handleToggleReplyView = (threadId: string) => {
    setExpandedReplies((prev) => ({
      ...prev,
      [threadId]: !prev[threadId],
    }));
  };

  const handleSendReply = (threadId: string) => {
    const replyText = replyInputs[threadId]?.trim();
    if (!replyText) return;

    const newReply = addThreadReply(threadId, replyText, authorName);
    if (newReply) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? { ...t, replies: [...t.replies, newReply] } : t
        )
      );
      setReplyInputs((prev) => ({ ...prev, [threadId]: '' }));
      // Ensure replies are opened
      setExpandedReplies((prev) => ({ ...prev, [threadId]: true }));
    }
  };

  const handleDeletePost = (threadId: string) => {
    deleteThreadPost(threadId);
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
  };

  const handleShareThread = (thread: ThreadPost) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(
        `[BLSub Thảo Luận] "${thread.content.slice(0, 100)}..." - Xem tại: ${window.location.href}`
      );
      setShareToastId(thread.id);
      setTimeout(() => setShareToastId(null), 2500);
    }
  };

  // Filter threads by tag
  const filteredThreads = threads.filter((t) => {
    if (activeTag === 'all') return true;
    return t.tags.some((tag) => tag.toLowerCase() === activeTag.toLowerCase());
  });

  return (
    <section
      id="community-feed-section"
      className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border py-6 sm:py-8 text-slate-200"
    >
      {/* Section Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-3 pb-4 border-b border-purple-500/20">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-pink-500/20 to-purple-500/20 border border-pink-500/40 text-pink-300 text-xs font-black tracking-wider uppercase mb-2 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-pink-400" />
            <span>VŨ TRỤ THẢO LUẬN • CỘNG ĐỒNG HỦ NỮ & ĐAM MỸ</span>
          </div>
          <h2 className="text-base sm:text-2xl lg:text-3xl font-heading font-semibold tracking-normal text-white flex items-center gap-2.5">
            <span>Bảng Tin Thảo Luận & Chia Sẻ</span>
            <span className="text-xs sm:text-sm font-semibold text-cyan-300 px-2.5 py-0.5 rounded-full bg-cyan-950/60 border border-cyan-500/40">
              {threads.length} bài đăng
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Nơi chia sẻ cảm nhận sau khi cày phim, review truyện tranh, bàn luận tiểu thuyết 30 chương và hóng hớt tin tức Boys&apos; Love mới nhất!
          </p>
        </div>

        {/* User Identity Chip */}
        <div className="flex items-center gap-2 self-start md:self-auto bg-purple-950/40 border border-purple-500/30 rounded-2xl px-3 py-1.5 shadow-inner">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-pink-500 to-cyan-400 p-0.5 shrink-0 flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          {isAuthorEditing ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                onBlur={() => {
                  setUserNickname(authorName);
                  setIsAuthorEditing(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setUserNickname(authorName);
                    setIsAuthorEditing(false);
                  }
                }}
                className="bg-black/60 border border-cyan-400 rounded-lg px-2 py-0.5 text-xs text-white outline-none w-32 font-bold"
                autoFocus
              />
              <button
                onClick={() => {
                  setUserNickname(authorName);
                  setIsAuthorEditing(false);
                }}
                className="text-[10px] text-cyan-300 hover:text-white font-bold cursor-pointer"
              >
                Lưu
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white max-w-[120px] truncate">
                {authorName}
              </span>
              <button
                onClick={() => setIsAuthorEditing(true)}
                className="text-[10px] text-pink-300 hover:text-pink-200 underline cursor-pointer"
                title="Đổi tên hiển thị"
              >
                Đổi tên
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Create Post Card & Filter Bar (lg:col-span-5 xl:col-span-4) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          {/* Create Post Box */}
          <div className="rounded-3xl bg-gradient-to-b from-[#0e1335]/90 to-[#070a1e]/95 border border-purple-500/30 p-4 sm:p-5 shadow-2xl backdrop-blur-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-xl bg-pink-500/20 text-pink-400 border border-pink-500/30">
                <MessageSquare className="w-4 h-4" />
              </div>
              <h3 className="font-heading font-black text-sm text-white tracking-wide">
                Đăng Bài Thảo Luận Mới
              </h3>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3.5">
              {/* Textarea */}
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={contentInput}
                  onChange={handleContentChange}
                  placeholder="Hôm nay bạn đang xem phim gì? Có bộ đam mỹ hay manhwa nào muốn review cùng hội hủ nữ..."
                  rows={3}
                  className="w-full bg-black/40 border border-purple-500/30 focus:border-cyan-400 rounded-2xl p-3.5 text-xs sm:text-sm text-white placeholder-slate-400 outline-none transition-all resize-none font-sans leading-relaxed shadow-inner"
                  maxLength={800}
                />
                <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1 px-1">
                  <span>Hỗ trợ văn bản thuần túy • Tôn trọng cộng đồng</span>
                  <span>{contentInput.length}/800</span>
                </div>
              </div>

              {/* Hashtag Picker */}
              <div>
                <p className="text-[11px] font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                  <Hash className="w-3 h-3 text-cyan-400" />
                  <span>Chọn chủ đề / hashtag:</span>
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scrollbar p-1">
                  {POPULAR_TAGS.map((tag) => {
                    const isPicked = selectedTags.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleTagSelection(tag)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-all cursor-pointer border ${
                          isPicked
                            ? 'btn-dammy text-white shadow-md shadow-pink-900/40 border-pink-400/50 scale-105'
                            : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!contentInput.trim() || isSubmitting}
                className={`w-full py-2.5 sm:py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
                  contentInput.trim() && !isSubmitting
                    ? 'btn-dammy text-white shadow-pink-900/60 hover:scale-[1.02] active:scale-95'
                    : 'bg-white/10 text-slate-400 border border-white/10 cursor-not-allowed opacity-60'
                }`}
              >
                <Send className="w-4 h-4" />
                <span>Đăng Bài Thảo Luận Ngay</span>
              </button>
            </form>
          </div>

          {/* Quick Filter by Tag Card */}
          <div className="rounded-3xl bg-[#080b22]/80 border border-purple-500/20 p-4 shadow-xl backdrop-blur-md">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2.5 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-cyan-400" />
              <span>Chủ Đề Thịnh Hành</span>
            </h4>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => handleSetActiveTag('all')}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer border ${
                  activeTag === 'all'
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-sm'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                Tất cả ({threads.length})
              </button>
              {POPULAR_TAGS.map((tag) => {
                const count = threads.filter((t) =>
                  t.tags.some((tTag) => tTag.toLowerCase() === tag.toLowerCase())
                ).length;
                return (
                  <button
                    key={tag}
                    onClick={() => handleSetActiveTag(tag)}
                    className={`text-xs font-bold px-2.5 py-1.5 rounded-xl transition-all cursor-pointer border ${
                      activeTag === tag
                        ? 'bg-pink-500/20 border-pink-400 text-pink-300 shadow-sm'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {tag} {count > 0 && `(${count})`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Shortcuts to other hubs */}
          <div className="rounded-3xl bg-[#080c25]/85 border border-purple-500/20 p-4 shadow-xl space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
              Phân Hệ Khám Phá Khác
            </div>
            {onNavigateMovies && (
              <button
                onClick={onNavigateMovies}
                className="w-full p-2.5 rounded-2xl bg-white/5 hover:bg-pink-950/40 border border-white/10 hover:border-pink-500/40 flex items-center justify-between text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base">🎬</span>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-pink-300">
                      Kho Phim Boys&apos; Love
                    </div>
                    <div className="text-[10px] text-slate-400">Xem phim bộ, phim lẻ, TV shows</div>
                  </div>
                </div>
                <span className="text-xs text-slate-400 group-hover:text-pink-300">➔</span>
              </button>
            )}
            {onNavigateComics && (
              <button
                onClick={onNavigateComics}
                className="w-full p-2.5 rounded-2xl bg-white/5 hover:bg-cyan-950/40 border border-white/10 hover:border-cyan-500/40 flex items-center justify-between text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base">📚</span>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-cyan-300">
                      Kho Truyện Tranh BL
                    </div>
                    <div className="text-[10px] text-slate-400">Webtoon, Manhwa, Manga</div>
                  </div>
                </div>
                <span className="text-xs text-slate-400 group-hover:text-cyan-300">➔</span>
              </button>
            )}
            {onNavigateNovels && (
              <button
                onClick={onNavigateNovels}
                className="w-full p-2.5 rounded-2xl bg-white/5 hover:bg-amber-950/40 border border-white/10 hover:border-amber-500/40 flex items-center justify-between text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base">📖</span>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-amber-300">
                      Kho Tiểu Thuyết Đam Mỹ
                    </div>
                    <div className="text-[10px] text-slate-400">30 chương, Code Python gộp truyện</div>
                  </div>
                </div>
                <span className="text-xs text-slate-400 group-hover:text-amber-300">➔</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Feed Posts List (lg:col-span-7 xl:col-span-8) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          {filteredThreads.length === 0 ? (
            <div className="rounded-3xl bg-[#080b22]/70 border border-purple-500/20 p-8 text-center space-y-3">
              <Smile className="w-10 h-10 text-pink-400 mx-auto opacity-70" />
              <p className="text-sm font-bold text-white">Chưa có bài viết nào trong chủ đề này</p>
              <p className="text-xs text-slate-400">Hãy là người đầu tiên chia sẻ cảm nghĩ mở đầu cuộc trò chuyện nhé!</p>
              <button
                onClick={() => handleSetActiveTag('all')}
                className="px-4 py-2 rounded-xl btn-dammy text-white text-xs font-bold cursor-pointer"
              >
                Xem tất cả bài đăng
              </button>
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const isRepliesOpen = !!expandedReplies[thread.id];
              const replyText = replyInputs[thread.id] || '';

              return (
                <div
                  key={thread.id}
                  className="rounded-3xl bg-gradient-to-b from-[#090d29]/90 via-[#06091e]/95 to-[#050719] border border-purple-500/20 hover:border-purple-500/40 transition-all p-4 sm:p-5 shadow-xl backdrop-blur-xl group relative overflow-hidden"
                >
                  {/* Subtle Top Accent */}
                  <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-pink-500/30 to-transparent" />

                  {/* Author Row */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-10 rounded-2xl overflow-hidden bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-400 p-0.5 shrink-0 shadow-md">
                        <img
                          src={thread.authorAvatar}
                          alt={thread.authorName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover rounded-[14px]"
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                              thread.authorName
                            )}`;
                          }}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-heading font-black text-sm text-white">
                            {thread.authorName}
                          </h4>
                          {thread.authorBadge && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-400/30">
                              {thread.authorBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-400 font-medium">
                          {formatTimeAgo(thread.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Delete button if user's post */}
                    {thread.isUserPost && (
                      <button
                        onClick={() => handleDeletePost(thread.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
                        title="Xóa bài viết của bạn"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Content (Text-Only, High-Readability) */}
                  <div className="text-slate-100 text-xs sm:text-sm leading-relaxed font-normal whitespace-pre-line mb-3 px-1">
                    {thread.content}
                  </div>

                  {/* Tags */}
                  {thread.tags && thread.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3 px-1">
                      {thread.tags.map((tag) => (
                        <span
                          key={tag}
                          onClick={() => handleSetActiveTag(tag)}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-purple-950/60 text-cyan-300 border border-purple-500/30 hover:border-cyan-400 cursor-pointer transition-colors"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Action Bar: Like, Reply, Share */}
                  <div className="flex items-center justify-between pt-2.5 border-t border-white/5 px-1 text-xs">
                    <div className="flex items-center gap-2 sm:gap-3">
                      {/* Heart Button */}
                      <button
                        onClick={() => handleToggleLike(thread.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                          thread.isLiked
                            ? 'bg-pink-500/25 text-pink-300 border border-pink-500/50 scale-105'
                            : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            thread.isLiked ? 'fill-pink-400 text-pink-400' : 'text-slate-400'
                          }`}
                        />
                        <span>{thread.likes}</span>
                      </button>

                      {/* Reply Toggle */}
                      <button
                        onClick={() => handleToggleReplyView(thread.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 font-bold transition-all cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4 text-cyan-400" />
                        <span>{thread.replies.length} phản hồi</span>
                        {isRepliesOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    </div>

                    {/* Share Button */}
                    <div className="relative">
                      <button
                        onClick={() => handleShareThread(thread)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                        title="Sao chép liên kết chia sẻ"
                      >
                        {shareToastId === thread.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-[11px] text-emerald-300 font-bold">Đã chép!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline text-[11px]">Chia sẻ</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Replies Thread List & Input */}
                  {isRepliesOpen && (
                    <div className="mt-3.5 pt-3.5 border-t border-purple-500/15 space-y-3 animate-in fade-in duration-200">
                      {/* Replies List */}
                      {thread.replies.length > 0 && (
                        <div className="space-y-2.5 pl-3 border-l-2 border-purple-500/30">
                          {thread.replies.map((reply) => (
                            <div
                              key={reply.id}
                              className="p-2.5 rounded-2xl bg-white/[0.03] border border-white/5 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <img
                                    src={reply.authorAvatar}
                                    alt={reply.authorName}
                                    referrerPolicy="no-referrer"
                                    className="w-5 h-5 rounded-full object-cover"
                                  />
                                  <span className="font-bold text-white text-[11.5px]">
                                    {reply.authorName}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400">
                                  {formatTimeAgo(reply.createdAt)}
                                </span>
                              </div>
                              <p className="text-slate-200 pl-7 text-[11.5px] leading-relaxed">
                                {reply.content}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Quick Reply Box */}
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) =>
                            setReplyInputs((prev) => ({
                              ...prev,
                              [thread.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSendReply(thread.id);
                          }}
                          placeholder={`Viết phản hồi với tư cách "${authorName}"...`}
                          className="flex-1 bg-black/50 border border-purple-500/30 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 outline-none transition-all"
                        />
                        <button
                          onClick={() => handleSendReply(thread.id)}
                          disabled={!replyText.trim()}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                            replyText.trim()
                              ? 'btn-dammy text-white shadow-md'
                              : 'bg-white/5 text-slate-400 cursor-not-allowed opacity-50'
                          }`}
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Gửi</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};
