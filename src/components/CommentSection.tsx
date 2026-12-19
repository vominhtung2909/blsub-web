import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  MessageSquare,
  Send,
  Clock,
  Reply,
  Loader2,
  AlertCircle,
  X,
  Trash2,
} from 'lucide-react';
import { API_URL, isAppsScriptApiConfigured } from '../config/appsScriptApi';

export type CommentContentType = 'movie' | 'comic' | 'novel';

export interface CommentItem {
  id: string;
  parentId: string;
  contentType: CommentContentType;
  itemSlug: string;
  chapterSlug: string;
  episodeLabel: string;
  author: string;
  content: string;
  createdAt: number | string;
}

export interface CommentSectionProps {
  contentType: CommentContentType;
  itemSlug: string;
  chapterSlug?: string;
  episodeLabel?: string;
  placeholder?: string;
}

const LEGACY_AUTHOR_STORAGE_KEYS = [
  'blsub_comment_author_name_v1',
  'comment_author_name',
  'authorName',
];
const MY_COMMENT_IDS_STORAGE_KEY = 'my_comment_ids';
const LOCAL_FALLBACK_STORAGE_KEY = 'blsub_comments_fallback_v2';
const COMMENTS_PURGE_FLAG_KEY = 'blsub_comments_purged_20261218_v1';
const MAX_COMMENT_LENGTH = 500;
const MAX_VISUAL_INDENT_DEPTH = 2;

function purgeExistingTestCommentsOnce(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (localStorage.getItem(COMMENTS_PURGE_FLAG_KEY) === '1') return;

    localStorage.removeItem(LOCAL_FALLBACK_STORAGE_KEY);
    localStorage.removeItem('blsub_comments_fallback_v1');
    localStorage.removeItem(MY_COMMENT_IDS_STORAGE_KEY);

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith('blsub_comments') ||
          k.startsWith('blsub_watch_comments') ||
          k.startsWith('watch_comments'))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(COMMENTS_PURGE_FLAG_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

purgeExistingTestCommentsOnce();

function clearLegacyAuthorNameStorage(): void {
  try {
    LEGACY_AUTHOR_STORAGE_KEYS.forEach((key) => {
      localStorage.removeItem(key);
    });
  } catch {
    // ignore storage errors
  }
}

function readMyCommentIds(): string[] {
  try {
    const raw = localStorage.getItem(MY_COMMENT_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((id) => String(id)).filter(Boolean);
  } catch {
    return [];
  }
}

function saveMyCommentIds(ids: string[]): void {
  try {
    const unique = Array.from(new Set(ids.map((id) => String(id)).filter(Boolean))).slice(-500);
    localStorage.setItem(MY_COMMENT_IDS_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage errors
  }
}

function readLocalComments(bucketKey: string): CommentItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_FALLBACK_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, CommentItem[]>) : {};
    return Array.isArray(map[bucketKey]) ? map[bucketKey] : [];
  } catch {
    return [];
  }
}

function saveLocalComments(bucketKey: string, items: CommentItem[]): void {
  try {
    const raw = localStorage.getItem(LOCAL_FALLBACK_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, CommentItem[]>) : {};
    map[bucketKey] = items.slice(0, 200);
    localStorage.setItem(LOCAL_FALLBACK_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function parseTimestamp(value: number | string | undefined): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value < 1e12 ? value * 1000 : value;
  }
  if (typeof value === 'string' && value.trim()) {
    const numeric = Number(value.trim());
    if (!Number.isNaN(numeric) && Number.isFinite(numeric)) {
      return numeric < 1e12 ? numeric * 1000 : numeric;
    }
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

function formatRelativeTime(createdAt: number | string | undefined): string {
  const ts = parseTimestamp(createdAt);
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;

  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function normalizeComment(
  raw: any,
  fallbackType: CommentContentType,
  fallbackSlug: string
): CommentItem {
  return {
    id: String(raw?.id ?? `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`),
    parentId: String(raw?.parentId ?? raw?.parent_id ?? '').trim(),
    contentType: (raw?.contentType || fallbackType) as CommentContentType,
    itemSlug: String(raw?.itemSlug ?? raw?.item_slug ?? fallbackSlug).trim(),
    chapterSlug: String(raw?.chapterSlug ?? raw?.chapter_slug ?? '').trim(),
    episodeLabel: String(raw?.episodeLabel ?? raw?.episode_label ?? '').trim(),
    author: String(raw?.author ?? 'Khách').trim(),
    content: String(raw?.content ?? '').trim(),
    createdAt: raw?.createdAt ?? raw?.created_at ?? raw?.timestamp ?? Date.now(),
  };
}

function collectSubtreeIds(rootId: string, allComments: CommentItem[]): string[] {
  const toDelete = new Set<string>([rootId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const c of allComments) {
      if (c.parentId && toDelete.has(c.parentId) && !toDelete.has(c.id)) {
        toDelete.add(c.id);
        expanded = true;
      }
    }
  }
  return Array.from(toDelete);
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  contentType,
  itemSlug,
  chapterSlug = '',
  episodeLabel = '',
  placeholder,
}) => {
  // Phim: gộp chung theo itemSlug (không truyền chapterSlug)
  // Truyện tranh & Tiểu thuyết: tách riêng từng chương theo itemSlug + chapterSlug
  const effectiveChapterSlug = contentType === 'movie' ? '' : chapterSlug.trim();
  const bucketKey =
    contentType === 'movie'
      ? `movie__${itemSlug}`
      : `${contentType}__${itemSlug}__${effectiveChapterSlug || 'default'}`;

  // Luôn để trống ô tên người gửi, không tự điền từ localStorage
  const [authorName, setAuthorName] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Danh sách ID bình luận do chính trình duyệt này gửi (lưu trong localStorage key "my_comment_ids")
  const [myCommentIds, setMyCommentIds] = useState<string[]>(() => readMyCommentIds());
  const myCommentIdSet = useMemo(() => new Set(myCommentIds), [myCommentIds]);

  // Trạng thái trả lời nhiều cấp
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState<string>('');
  const [replyContent, setReplyContent] = useState<string>('');
  const [isSubmittingReply, setIsSubmittingReply] = useState<boolean>(false);
  const [replyErrorMsg, setReplyErrorMsg] = useState<string | null>(null);

  // Trạng thái xóa bình luận
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<{ id: string; message: string } | null>(null);

  // Dọn dữ liệu tên người gửi cũ còn sót trong localStorage khi khởi chạy
  useEffect(() => {
    clearLegacyAuthorNameStorage();
  }, []);

  const defaultPlaceholder =
    placeholder ||
    (contentType === 'movie'
      ? 'Chia sẻ cảm nghĩ của bạn về bộ phim này...'
      : contentType === 'comic'
      ? 'Chia sẻ cảm nghĩ của bạn về chương truyện này...'
      : 'Chia sẻ cảm nghĩ của bạn về chương tiểu thuyết này...');

  // Tải bình luận khi đổi phim hoặc đổi chương truyện
  useEffect(() => {
    if (!itemSlug) {
      setComments([]);
      return;
    }

    let isCancelled = false;
    setErrorMsg(null);
    setReplyingToId(null);
    setReplyAuthor('');
    setReplyContent('');
    setReplyErrorMsg(null);
    setConfirmDeleteId(null);
    setDeleteError(null);

    if (!isAppsScriptApiConfigured(API_URL)) {
      setComments(readLocalComments(bucketKey));
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const separator = API_URL.includes('?') ? '&' : '?';
    const chapterParam =
      contentType !== 'movie' && effectiveChapterSlug
        ? `&chapterSlug=${encodeURIComponent(effectiveChapterSlug)}`
        : '';
    const url = `${API_URL}${separator}action=comments&contentType=${encodeURIComponent(
      contentType
    )}&itemSlug=${encodeURIComponent(itemSlug)}${chapterParam}`;

    fetch(url, { method: 'GET' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (isCancelled) return;
        const rawList = Array.isArray(data?.comments) ? data.comments : [];
        const normalized = rawList.map((item: any) =>
          normalizeComment(item, contentType, itemSlug)
        );
        setComments(normalized);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.warn('[CommentSection] Lỗi tải bình luận:', err);
        setErrorMsg('Không thể tải bình luận lúc này. Vui lòng thử lại sau.');
        setComments([]);
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [contentType, itemSlug, effectiveChapterSlug, bucketKey]);

  const registerOwnedCommentId = useCallback((commentId: string) => {
    setMyCommentIds((prev) => {
      if (prev.includes(commentId)) return prev;
      const next = [...prev, commentId];
      saveMyCommentIds(next);
      return next;
    });
  }, []);

  const unregisterOwnedCommentIds = useCallback((idsToRemove: Set<string>) => {
    setMyCommentIds((prev) => {
      const next = prev.filter((id) => !idsToRemove.has(id));
      saveMyCommentIds(next);
      return next;
    });
  }, []);

  // Gửi bình luận gốc hoặc bình luận trả lời lên Apps Script API
  const postComment = useCallback(
    async (payload: { parentId: string; author: string; content: string }) => {
      const trimmedAuthor = payload.author.trim();
      const trimmedContent = payload.content.trim().slice(0, MAX_COMMENT_LENGTH);
      if (!trimmedAuthor || !trimmedContent) {
        return { ok: false, error: 'Vui lòng nhập đầy đủ tên và nội dung bình luận.' };
      }

      const requestBody = {
        action: 'comment',
        parentId: payload.parentId,
        contentType,
        itemSlug,
        chapterSlug: contentType === 'movie' ? '' : effectiveChapterSlug,
        episodeLabel: episodeLabel || '',
        author: trimmedAuthor,
        content: trimmedContent,
      };

      if (!isAppsScriptApiConfigured(API_URL)) {
        const localComment: CommentItem = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          parentId: payload.parentId,
          contentType,
          itemSlug,
          chapterSlug: requestBody.chapterSlug,
          episodeLabel: requestBody.episodeLabel,
          author: trimmedAuthor,
          content: trimmedContent,
          createdAt: Date.now(),
        };
        setComments((prev) => {
          const updated = [localComment, ...prev];
          saveLocalComments(bucketKey, updated);
          return updated;
        });
        registerOwnedCommentId(localComment.id);
        return { ok: true, comment: localComment };
      }

      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(requestBody),
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (data?.ok === true && data?.comment) {
          const added = normalizeComment(data.comment, contentType, itemSlug);
          setComments((prev) => [added, ...prev]);
          registerOwnedCommentId(added.id);
          return { ok: true, comment: added };
        }
        return {
          ok: false,
          error: data?.error || data?.message || 'Gửi bình luận thất bại. Vui lòng thử lại.',
        };
      } catch (err) {
        console.warn('[CommentSection] Lỗi gửi bình luận:', err);
        return {
          ok: false,
          error: 'Lỗi kết nối mạng. Không thể gửi bình luận lúc này.',
        };
      }
    },
    [
      contentType,
      itemSlug,
      effectiveChapterSlug,
      episodeLabel,
      bucketKey,
      registerOwnedCommentId,
    ]
  );

  // Xóa bình luận (gọi POST action: "delete")
  const handleConfirmDelete = useCallback(
    async (commentId: string) => {
      if (deletingId) return;
      setDeletingId(commentId);
      setDeleteError(null);

      if (!isAppsScriptApiConfigured(API_URL)) {
        const removedIds = new Set(collectSubtreeIds(commentId, comments));
        setComments((prev) => {
          const updated = prev.filter((c) => !removedIds.has(c.id));
          saveLocalComments(bucketKey, updated);
          return updated;
        });
        unregisterOwnedCommentIds(removedIds);
        if (replyingToId && removedIds.has(replyingToId)) {
          setReplyingToId(null);
          setReplyContent('');
          setReplyAuthor('');
        }
        setConfirmDeleteId(null);
        setDeletingId(null);
        return;
      }

      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'delete', id: commentId }),
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (data?.ok === true) {
          const rawDeleted = Array.isArray(data?.deletedIds) && data.deletedIds.length > 0
            ? data.deletedIds.map((item: any) => String(item))
            : collectSubtreeIds(commentId, comments);
          const removedIds = new Set<string>(rawDeleted);

          setComments((prev) => prev.filter((c) => !removedIds.has(c.id)));
          unregisterOwnedCommentIds(removedIds);
          if (replyingToId && removedIds.has(replyingToId)) {
            setReplyingToId(null);
            setReplyContent('');
            setReplyAuthor('');
          }
          setConfirmDeleteId(null);
        } else {
          setDeleteError({
            id: commentId,
            message: data?.error || data?.message || 'Không thể xóa bình luận. Vui lòng thử lại.',
          });
        }
      } catch (err) {
        console.warn('[CommentSection] Lỗi xóa bình luận:', err);
        setDeleteError({
          id: commentId,
          message: 'Lỗi kết nối mạng. Không thể xóa bình luận lúc này.',
        });
      } finally {
        setDeletingId(null);
      }
    },
    [deletingId, comments, bucketKey, replyingToId, unregisterOwnedCommentIds]
  );

  const handleSubmitRoot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !content.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    const result = await postComment({
      parentId: '',
      author: authorName,
      content,
    });
    setIsSubmitting(false);

    if (result.ok) {
      setContent('');
    } else if (result.error) {
      setErrorMsg(result.error);
    }
  };

  const handleOpenReply = (targetComment: CommentItem) => {
    if (replyingToId === targetComment.id) {
      setReplyingToId(null);
      setReplyAuthor('');
      setReplyContent('');
      setReplyErrorMsg(null);
      return;
    }
    setConfirmDeleteId(null);
    setDeleteError(null);
    setReplyingToId(targetComment.id);
    setReplyAuthor('');
    setReplyContent('');
    setReplyErrorMsg(null);
  };

  const handleSubmitReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!replyAuthor.trim() || !replyContent.trim() || isSubmittingReply) return;

    setIsSubmittingReply(true);
    setReplyErrorMsg(null);
    const result = await postComment({
      parentId,
      author: replyAuthor,
      content: replyContent,
    });
    setIsSubmittingReply(false);

    if (result.ok) {
      setReplyAuthor('');
      setReplyContent('');
      setReplyingToId(null);
    } else if (result.error) {
      setReplyErrorMsg(result.error);
    }
  };

  // Xây dựng cấu trúc cây bình luận nhiều cấp (hỗ trợ đệ quy)
  const { rootComments, childrenByParent, commentById } = useMemo(() => {
    const byId = new Map<string, CommentItem>();
    for (const c of comments) {
      byId.set(c.id, c);
    }

    const roots: CommentItem[] = [];
    const childrenMap: Record<string, CommentItem[]> = {};

    for (const c of comments) {
      if (c.parentId && c.parentId !== c.id && byId.has(c.parentId)) {
        if (!childrenMap[c.parentId]) childrenMap[c.parentId] = [];
        childrenMap[c.parentId].push(c);
      } else {
        roots.push(c);
      }
    }

    // Bình luận gốc: mới nhất lên đầu
    roots.sort((a, b) => parseTimestamp(b.createdAt) - parseTimestamp(a.createdAt));

    // Bình luận trả lời: cũ -> mới để dễ theo dõi mạch hội thoại
    Object.keys(childrenMap).forEach((pid) => {
      childrenMap[pid].sort((a, b) => parseTimestamp(a.createdAt) - parseTimestamp(b.createdAt));
    });

    return { rootComments: roots, childrenByParent: childrenMap, commentById: byId };
  }, [comments]);

  const countDescendants = useCallback(
    (commentId: string, seen = new Set<string>()): number => {
      if (seen.has(commentId)) return 0;
      seen.add(commentId);
      const kids = childrenByParent[commentId] || [];
      let total = kids.length;
      for (const kid of kids) {
        total += countDescendants(kid.id, seen);
      }
      return total;
    },
    [childrenByParent]
  );

  const totalCommentsCount = comments.length;
  const canSubmitRoot = Boolean(authorName.trim() && content.trim()) && !isSubmitting;
  const canSubmitReply = Boolean(replyAuthor.trim() && replyContent.trim()) && !isSubmittingReply;

  // Render nội dung bình luận kèm thẻ @Tên cho các phản hồi sâu (không bị lặp nếu nội dung đã có @Tên)
  const renderCommentContent = (item: CommentItem, depth: number) => {
    const parentComment = item.parentId ? commentById.get(item.parentId) : undefined;
    const shouldShowMentionTag = depth >= 2 && Boolean(parentComment?.author);

    if (!shouldShowMentionTag || !parentComment) {
      return item.content;
    }

    const mentionPrefix = `@${parentComment.author}`;
    const trimmedContent = item.content.trimStart();
    if (trimmedContent.toLowerCase().startsWith(mentionPrefix.toLowerCase())) {
      const rest = trimmedContent.slice(mentionPrefix.length).trimStart();
      return (
        <>
          <span className="inline-block text-[11px] font-semibold text-pink-300 bg-pink-500/15 border border-pink-400/25 px-1.5 py-0.2 rounded-md mr-1.5 align-baseline">
            {mentionPrefix}
          </span>
          {rest}
        </>
      );
    }

    return (
      <>
        <span className="inline-block text-[11px] font-semibold text-pink-300 bg-pink-500/15 border border-pink-400/25 px-1.5 py-0.2 rounded-md mr-1.5 align-baseline">
          {mentionPrefix}
        </span>
        {item.content}
      </>
    );
  };

  // Hiển thị cây bình luận đệ quy, giới hạn độ thụt lề tối đa 2 cấp (depth 0 -> 1 -> 2, từ depth >= 3 giữ thẳng hàng ở mức thụt cấp 2)
  const renderCommentTree = (
    item: CommentItem,
    depth: number,
    visited: Set<string> = new Set()
  ): React.ReactNode => {
    if (visited.has(item.id)) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(item.id);

    const isRoot = depth === 0;
    const initial = (item.author.trim().charAt(0) || 'K').toUpperCase();
    const children = childrenByParent[item.id] || [];
    const totalReplies = isRoot ? countDescendants(item.id) : 0;
    const isReplying = replyingToId === item.id;
    const isOwnedByMe = myCommentIdSet.has(item.id);
    const isConfirmingDelete = confirmDeleteId === item.id;
    const isDeletingThis = deletingId === item.id;
    const itemDeleteError = deleteError?.id === item.id ? deleteError.message : null;

    const shouldIndentChildren = depth < MAX_VISUAL_INDENT_DEPTH;
    const shouldIndentReplyForm = depth < MAX_VISUAL_INDENT_DEPTH;

    const cardNode = (
      <div
        className={
          isRoot
            ? 'p-3 rounded-xl bg-[#090d1f]/80 border border-purple-500/20 space-y-1.5'
            : 'p-2.5 rounded-xl bg-[#080b1c]/80 border border-purple-500/15 space-y-1'
        }
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span
              className={
                isRoot
                  ? 'w-6 h-6 rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-600 to-cyan-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-sm'
                  : 'w-5 h-5 rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-cyan-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0'
              }
            >
              {initial}
            </span>
            <span
              className={
                isRoot
                  ? 'text-xs font-bold text-white truncate max-w-[140px] sm:max-w-[200px]'
                  : 'text-xs font-bold text-slate-100 truncate max-w-[130px] sm:max-w-[180px]'
              }
            >
              {item.author}
            </span>
            {contentType === 'movie' && item.episodeLabel && (
              <span
                className={
                  isRoot
                    ? 'text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/20 border border-purple-400/30 text-cyan-300 shrink-0 max-w-[110px] truncate'
                    : 'text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-purple-500/15 border border-purple-400/25 text-cyan-300 shrink-0 max-w-[100px] truncate'
                }
              >
                {item.episodeLabel}
              </span>
            )}
          </div>
          <span className="flex items-center gap-1 text-[10px] text-slate-400 shrink-0 whitespace-nowrap">
            <Clock
              className={isRoot ? 'w-3 h-3 text-purple-400/70' : 'w-2.5 h-2.5 text-purple-400/70'}
            />
            {formatRelativeTime(item.createdAt)}
          </span>
        </div>

        <p
          className={
            isRoot
              ? 'text-xs sm:text-[13px] text-slate-200 leading-relaxed whitespace-pre-wrap break-words pl-8'
              : 'text-xs text-slate-200 leading-relaxed whitespace-pre-wrap break-words pl-7'
          }
        >
          {renderCommentContent(item, depth)}
        </p>

        {/* Thanh hành động: Trả lời + Xóa (cho bình luận do trình duyệt này đăng) */}
        <div className={`${isRoot ? 'pl-8' : 'pl-7'} pt-0.5 flex flex-wrap items-center gap-3`}>
          <button
            type="button"
            onClick={() => handleOpenReply(item)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300/90 hover:text-pink-300 transition-colors cursor-pointer"
          >
            <Reply className="w-3 h-3" />
            <span>Trả lời</span>
          </button>

          {isOwnedByMe && !isConfirmingDelete && (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setConfirmDeleteId(item.id);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Xóa</span>
            </button>
          )}

          {isRoot && totalReplies > 0 && (
            <span className="text-[10px] text-slate-500 font-medium tabular-nums">
              {totalReplies} phản hồi
            </span>
          )}
        </div>

        {/* Hộp xác nhận xóa nhanh ngay trong thẻ bình luận */}
        {isOwnedByMe && isConfirmingDelete && (
          <div
            className={`${
              isRoot ? 'ml-8' : 'ml-7'
            } mt-1.5 px-2.5 py-2 rounded-lg bg-rose-950/35 border border-rose-500/30 flex flex-wrap items-center justify-between gap-2`}
          >
            <span className="text-[11px] text-rose-200 font-medium">
              Bạn có chắc muốn xóa bình luận này?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isDeletingThis}
                onClick={() => {
                  setConfirmDeleteId(null);
                  setDeleteError(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-500/25 text-slate-300 hover:text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50 transition-colors"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeletingThis}
                onClick={() => handleConfirmDelete(item.id)}
                className="px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors"
              >
                {isDeletingThis ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xóa</span>
                )}
              </button>
            </div>
          </div>
        )}

        {itemDeleteError && (
          <div
            className={`${
              isRoot ? 'ml-8' : 'ml-7'
            } mt-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-950/50 border border-rose-500/35 text-rose-300 text-[11px]`}
          >
            <AlertCircle className="w-3 h-3 shrink-0" />
            <span>{itemDeleteError}</span>
          </div>
        )}
      </div>
    );

    const replyFormNode = isReplying ? (
      <form
        onSubmit={(e) => handleSubmitReply(e, item.id)}
        className={`${
          shouldIndentReplyForm ? 'ml-4 sm:ml-6 ' : ''
        }pl-3 border-l-2 border-pink-400/45 space-y-2 py-1`}
      >
        <div className="flex items-center justify-between gap-2 text-[11px] text-purple-200/90">
          <span>
            Đang trả lời <span className="font-bold text-pink-300">@{item.author}</span>
          </span>
        </div>

        <input
          type="text"
          value={replyAuthor}
          onChange={(e) => setReplyAuthor(e.target.value)}
          maxLength={60}
          autoComplete="off"
          placeholder="Nhập tên của bạn..."
          className="w-full bg-[#090d1f]/90 border border-purple-500/25 focus:border-pink-400/70 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-400 outline-none transition-colors"
        />

        <div className="relative">
          <textarea
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
            rows={2}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder={`Trả lời @${item.author}...`}
            className="w-full bg-[#090d1f]/90 border border-purple-500/25 focus:border-pink-400/70 rounded-xl px-3 pt-2 pb-6 text-xs text-white placeholder-slate-400 outline-none transition-colors resize-none leading-relaxed"
          />
          <span className="absolute bottom-1.5 right-2.5 text-[10px] font-mono tabular-nums text-slate-400 pointer-events-none select-none">
            {replyContent.length} / {MAX_COMMENT_LENGTH}
          </span>
        </div>

        {replyErrorMsg && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-950/50 border border-rose-500/35 text-rose-300 text-[11px]">
            <AlertCircle className="w-3 h-3 shrink-0" />
            <span>{replyErrorMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setReplyingToId(null);
              setReplyAuthor('');
              setReplyContent('');
              setReplyErrorMsg(null);
            }}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/25 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <X className="w-3 h-3" />
            <span>Hủy</span>
          </button>
          <button
            type="submit"
            disabled={!canSubmitReply}
            className="px-4 py-1.5 rounded-xl btn-dammy text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:pointer-events-none transition-all shadow-sm"
          >
            {isSubmittingReply ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Đang gửi...</span>
              </>
            ) : (
              <>
                <Send className="w-3 h-3" />
                <span>Gửi</span>
              </>
            )}
          </button>
        </div>
      </form>
    ) : null;

    // Nếu đã đạt giới hạn thụt lề cấp 2 (depth >= 2), các phản hồi con hiển thị thẳng hàng cùng mức cấp 2
    if (!shouldIndentChildren) {
      return (
        <React.Fragment key={item.id}>
          {cardNode}
          {replyFormNode}
          {children.map((child) => renderCommentTree(child, depth + 1, nextVisited))}
        </React.Fragment>
      );
    }

    return (
      <div key={item.id} className="space-y-2">
        {cardNode}
        {replyFormNode}
        {children.length > 0 && (
          <div
            className={`ml-4 sm:ml-6 pl-3 border-l-2 ${
              depth === 0 ? 'border-purple-500/30' : 'border-purple-500/20'
            } space-y-2`}
          >
            {children.map((child) => renderCommentTree(child, depth + 1, nextVisited))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="cosmic-glass w-full rounded-none sm:rounded-2xl border-x-0 sm:border border-purple-500/30 p-3.5 sm:p-5 bg-[#060919]/85 backdrop-blur-xl shadow-[0_0_30px_rgba(139,92,246,0.15)] space-y-3.5 text-slate-200">
      {/* Header: Icon chat + Bình luận (tổng số lượng) bên trái, badge tập/chương đang xem bên phải */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-purple-500/20">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-pink-400 shrink-0" />
          <h3 className="text-sm font-bold text-white tracking-wide truncate">
            Bình luận{' '}
            <span className="text-purple-300/80 font-semibold tabular-nums">
              ({totalCommentsCount})
            </span>
          </h3>
        </div>
        {episodeLabel && (
          <span
            title={episodeLabel}
            className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-purple-500/20 border border-purple-400/35 text-cyan-300 shrink-0 max-w-[160px] truncate"
          >
            {episodeLabel}
          </span>
        )}
      </div>

      {/* Form nhập bình luận gốc */}
      <form onSubmit={handleSubmitRoot} className="space-y-2.5">
        <input
          type="text"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          maxLength={60}
          autoComplete="off"
          placeholder="Nhập tên của bạn..."
          className="w-full bg-[#090d1f]/90 border border-purple-500/25 focus:border-pink-400/70 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder-slate-400 outline-none transition-colors"
        />

        <div className="relative">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder={defaultPlaceholder}
            className="w-full bg-[#090d1f]/90 border border-purple-500/25 focus:border-pink-400/70 rounded-xl px-3.5 pt-2.5 pb-7 text-xs sm:text-sm text-white placeholder-slate-400 outline-none transition-colors resize-none leading-relaxed"
          />
          <span className="absolute bottom-2 right-3 text-[11px] font-mono tabular-nums text-slate-400 pointer-events-none select-none">
            {content.length} / {MAX_COMMENT_LENGTH}
          </span>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-950/50 border border-rose-500/35 text-rose-300 text-xs">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmitRoot}
          className="w-full py-2.5 px-4 rounded-xl btn-dammy text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:pointer-events-none transition-all shadow-md"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
              <span>Đang gửi...</span>
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Gửi bình luận</span>
            </>
          )}
        </button>
      </form>

      {/* Danh sách bình luận */}
      <div className="pt-2 border-t border-purple-500/15">
        {isLoading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-400">
            <Loader2 className="w-4 h-4 text-pink-400 animate-spin" />
            <span>Đang tải bình luận...</span>
          </div>
        ) : rootComments.length === 0 ? (
          <div className="py-6 px-3 text-center">
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nghĩ nhé!
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1 custom-scrollbar">
            {rootComments.map((item) => renderCommentTree(item, 0))}
          </div>
        )}
      </div>
    </div>
  );
};
