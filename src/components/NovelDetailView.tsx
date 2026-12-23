import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Layers,
  ArrowLeft,
  Search,
  ArrowDownUp,
  Sparkles,
  Loader2,
  RotateCcw,
  Bookmark,
} from 'lucide-react';
import { NovelItem, NovelChapter } from '../types/novel';
import { getNovelProgress, isNovelBookmarked, toggleNovelBookmark } from '../services/storage';
import {
  fetchNovelChaptersFromRemote,
  getCachedNovelChapters,
  getAllNovels,
} from '../services/novelService';
import { normalizeImageUrl } from '../services/imageUtils';
import {
  injectNovelSchema,
  injectBreadcrumbSchema,
  resetDefaultSEO,
} from '../services/seo';
import { getStoryStatusLabel, isStoryCompleted } from '../utils/storyHelpers';
import { buildDetailFaqs, isAdultContent } from '../data/seoContent';
import { SeoBreadcrumb } from './SeoBreadcrumb';
import { AdultWarningBanner, DetailSeoEnhancements } from './DetailSeoEnhancements';
import { NovelCard } from './NovelCard';
import { toSlug } from '../utils/slug';

interface NovelDetailViewProps {
  novel?: NovelItem | null;
  isLoading?: boolean;
  relatedNovels?: NovelItem[];
  onBack?: () => void;
  onReadChapter?: (chapterNum: number) => void;
  onSelectNovel?: (slug: string) => void;
  onSelectGenre?: (genre: string) => void;
  onBookmarkChanged?: () => void;
}

export const NovelDetailView: React.FC<NovelDetailViewProps> = ({
  novel,
  isLoading = false,
  relatedNovels = [],
  onBack,
  onReadChapter,
  onSelectNovel,
  onSelectGenre,
  onBookmarkChanged,
}) => {
  const [searchChapter, setSearchChapter] = useState('');
  const [isReversed, setIsReversed] = useState(false);
  const [remoteChapters, setRemoteChapters] = useState<NovelChapter[]>([]);
  const [isChaptersLoading, setIsChaptersLoading] = useState(false);
  const [chaptersError, setChaptersError] = useState<string | null>(null);
  const [chaptersReloadKey, setChaptersReloadKey] = useState(0);
  const lastReloadKeyRef = useRef(0);
  const [isSaved, setIsSaved] = useState<boolean>(() =>
    novel?.slug ? isNovelBookmarked(novel.slug) : false
  );

  useEffect(() => {
    setIsSaved(novel?.slug ? isNovelBookmarked(novel.slug) : false);
  }, [novel?.slug]);

  // Lazy-fetch individual novel JSON file (novels/{id}.json) with in-memory cache reuse
  useEffect(() => {
    if (!novel || isLoading) {
      return;
    }

    const forceRefresh = chaptersReloadKey !== lastReloadKeyRef.current;
    lastReloadKeyRef.current = chaptersReloadKey;

    const target = {
      id: novel.id,
      stt: novel.stt,
      ten_truyen: novel.ten_truyen || novel.title,
      title: novel.title,
      slug: novel.slug,
      linkNguonCao: novel.linkNguonCao || novel.link_nguon_cao,
    };

    // Reuse in-memory cache immediately if available (no loading flash, no duplicate fetch)
    if (!forceRefresh) {
      const cached = getCachedNovelChapters(target);
      if (cached) {
        setRemoteChapters(cached.chapters);
        setChaptersError(null);
        setIsChaptersLoading(false);
        return;
      }
      if (novel.chaptersLoaded && Array.isArray(novel.chapters)) {
        setRemoteChapters(novel.chapters);
        setChaptersError(null);
        setIsChaptersLoading(false);
        return;
      }
    }

    let isCancelled = false;
    setIsChaptersLoading(true);
    setChaptersError(null);

    fetchNovelChaptersFromRemote(target, { forceRefresh })
      .then((res) => {
        if (isCancelled) return;
        setRemoteChapters(res.chapters);
        setChaptersError(null);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error('[NovelDetailView] Failed to load remote novel chapters:', err);
        setRemoteChapters([]);
        setChaptersError('Không thể tải danh sách chương. Vui lòng thử lại.');
      })
      .finally(() => {
        if (!isCancelled) setIsChaptersLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [
    isLoading,
    novel?.id,
    novel?.slug,
    novel?.stt,
    novel?.ten_truyen,
    novel?.title,
    novel?.linkNguonCao,
    novel?.link_nguon_cao,
    novel?.chaptersLoaded,
    chaptersReloadKey,
  ]);

  // Dynamic SEO: "{Tên} – Đọc tiểu thuyết BL | BLSub" + Book + BreadcrumbList
  useEffect(() => {
    if (novel && novel.title) {
      const chaptersLen = remoteChapters.length || novel.totalChapters || 0;
      injectNovelSchema(novel, chaptersLen);
      const firstGenre = novel.genres?.[0];
      injectBreadcrumbSchema([
        { name: 'Trang Chủ', url: '/' },
        { name: 'Tiểu Thuyết Đam Mỹ', url: '/tieu-thuyet' },
        ...(firstGenre ? [{ name: firstGenre, url: `/the-loai/${toSlug(firstGenre)}` }] : []),
        { name: novel.ten_truyen || novel.title, url: `/tieu-thuyet/${novel.slug}` },
      ]);
    }
    return () => {
      resetDefaultSEO();
    };
  }, [novel, remoteChapters.length]);

  if (isLoading || !novel) {
    return (
      <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-16 pt-[100px] sm:pt-[72px] lg:pt-[84px] text-slate-200">
        {/* Back button skeleton */}
        <div className="w-36 h-8 rounded-xl bg-purple-950/50 border border-purple-500/20 mb-4 animate-pulse" />

        {/* Hero Header Box Skeleton */}
        <div className="relative rounded-3xl overflow-hidden bg-[#090d24]/90 border border-purple-500/30 p-5 sm:p-8 shadow-2xl animate-pulse">
          <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
            <div className="w-[180px] sm:w-[220px] lg:w-[250px] shrink-0 mx-auto md:mx-0 aspect-[3/4] rounded-2xl bg-pink-950/40 border border-pink-500/20 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-pink-500/40 animate-spin" />
            </div>
            <div className="flex-1 space-y-4 w-full">
              <div className="flex gap-2">
                <div className="w-20 h-5 rounded bg-pink-950/60" />
                <div className="w-24 h-5 rounded bg-purple-950/60" />
              </div>
              <div className="w-3/4 h-8 rounded-xl bg-purple-900/40" />
              <div className="w-1/2 h-4 rounded bg-purple-900/30" />
              <div className="w-full h-16 rounded-xl bg-amber-950/20 border border-amber-500/20" />
              <div className="w-full h-20 rounded-xl bg-[#06091d]/60 border border-purple-500/15" />
              <div className="flex gap-3 pt-2">
                <div className="w-36 h-10 rounded-xl bg-gradient-to-r from-pink-700/50 to-purple-700/50" />
                <div className="w-28 h-10 rounded-xl bg-purple-950/60" />
              </div>
            </div>
          </div>
        </div>

        {/* Chapters Section Skeleton */}
        <div className="mt-8 bg-[#090d24]/90 border border-purple-500/20 rounded-3xl p-4 sm:p-6 shadow-xl animate-pulse">
          <div className="w-48 h-6 rounded bg-purple-900/40 mb-4" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-[#06091d]/80 border border-purple-500/15" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const lastProgress = getNovelProgress(novel.slug);
  const chapters = remoteChapters;
  const sortedChaptersAsc = [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber);
  const firstChapter = sortedChaptersAsc[0];
  const firstChapterNum = firstChapter ? firstChapter.chapterNumber : 1;
  const hasProgressChapter = Boolean(
    lastProgress && chapters.some((ch) => ch.chapterNumber === lastProgress)
  );

  const filteredChapters = chapters
    .filter((ch) => ch.title.toLowerCase().includes(searchChapter.toLowerCase()))
    .sort((a, b) => (isReversed ? b.chapterNumber - a.chapterNumber : a.chapterNumber - b.chapterNumber));

  // Compute related novels (same author first, then same genre) when not passed in props
  const computedRelatedNovels: NovelItem[] =
    relatedNovels.length > 0
      ? relatedNovels
      : getAllNovels()
          .filter((item) => item.slug !== novel.slug)
          .map((item) => {
            let score = 0;
            if (
              novel.author &&
              novel.author.toLowerCase() !== 'đang cập nhật' &&
              item.author?.toLowerCase() === novel.author.toLowerCase()
            ) {
              score += 5;
            }
            const overlap = item.genres.filter((g) =>
              novel.genres.some((ng) => toSlug(ng) === toSlug(g))
            ).length;
            score += overlap;
            return { item, score };
          })
          .filter((entry) => entry.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 6)
          .map((entry) => entry.item);

  const novelTitle = novel.ten_truyen || novel.title;
  const novelStatusLabel = getStoryStatusLabel(novel);
  const novelAltText = `${novelTitle} – Tiểu thuyết đam mỹ ${novel.genres.slice(0, 2).join(', ') || 'BL'}`;
  const showAdultWarning = isAdultContent(novel.genres, novel.canh_bao_18, novelTitle);
  const novelFaqs = buildDetailFaqs({
    kind: 'novel',
    title: novelTitle,
    author: novel.author,
    genres: novel.genres,
    country: novel.country,
    statusLabel: novelStatusLabel,
    countLabel: chapters.length > 0 ? `${chapters.length} chương` : undefined,
    customFaq: novel.faq,
  });

  const breadcrumbItems = [
    { name: 'Trang Chủ', url: '/' },
    { name: 'Tiểu Thuyết Đam Mỹ', url: '/tieu-thuyet' },
    ...(novel.genres?.[0]
      ? [{ name: novel.genres[0], url: `/the-loai/${toSlug(novel.genres[0])}` }]
      : []),
    { name: novelTitle },
  ];

  return (
    <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-16 pt-[100px] sm:pt-[72px] lg:pt-[84px] text-slate-200">
      <SeoBreadcrumb items={breadcrumbItems} className="mb-3" />

      {/* Back button */}
      <button
        onClick={() => (onBack ? onBack() : window.history.back())}
        className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/70 border border-purple-500/30 text-xs sm:text-sm text-pink-300 font-semibold cursor-pointer transition-all"
      >
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách tiểu thuyết
      </button>

      {showAdultWarning && <AdultWarningBanner className="mb-4" />}

      {/* Hero Header Box */}
      <div className="relative rounded-3xl overflow-hidden bg-[#0a0e27]/90 border border-pink-500/30 backdrop-blur-xl p-5 sm:p-8 shadow-2xl shadow-black/80">
        {/* Ambient glow */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-10 filter blur-2xl pointer-events-none"
          style={{
            backgroundImage: `url(${
              (novel.banner && novel.banner.trim()) ||
              (novel.cover && novel.cover.trim()) ||
              'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80'
            })`,
          }}
        />

        <div className="relative z-10 flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
          {/* Cover image with 3D spine */}
          <div className="w-[180px] sm:w-[220px] lg:w-[240px] shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden shadow-2xl shadow-black/90 border-2 border-pink-400/40 relative">
            <img
              src={normalizeImageUrl(novel.anh_bia || novel.cover)}
              alt={novelAltText}
              width={240}
              height={360}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover rounded-lg aspect-[2/3]"
              onError={(e) => {
                e.currentTarget.src = 'https://placehold.co/300x400?text=BLSub+Novel';
              }}
            />
            <div className="absolute left-0 top-0 bottom-0 w-3 bg-gradient-to-r from-black/70 to-transparent pointer-events-none" />
            <div className="absolute top-2 left-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-pink-600 text-white shadow-md">
                {getStoryStatusLabel(novel)}
              </span>
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 space-y-3.5 w-full">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-pink-950/80 text-pink-300 border border-pink-500/30 text-xs font-bold">
                {isChaptersLoading ? (novel.totalChapters > 0 ? novel.totalChapters : '...') : chapters.length} Chương
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white font-heading tracking-normal text-center md:text-left">
              {novel.title}
            </h1>

            <div className="flex flex-wrap gap-y-1.5 gap-x-4 text-xs sm:text-sm text-slate-300">
              <p>
                <span className="text-slate-400">Tác giả:</span> <strong className="text-pink-300">{novel.author}</strong>
              </p>
              {novel.country && (
                <p>
                  <span className="text-slate-400">Quốc gia:</span> <strong>{novel.country}</strong>
                </p>
              )}
              <p>
                <span className="text-slate-400">Tình trạng:</span>{' '}
                <strong
                  className={
                    isStoryCompleted(novel) ? 'text-rose-400' : 'text-emerald-400'
                  }
                >
                  {getStoryStatusLabel(novel)}
                </strong>
              </p>
            </div>

            {/* Genres Tag Cloud */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {novel.genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onSelectGenre?.(g)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#11173d] text-pink-200 border border-pink-500/20 hover:border-pink-400/60 hover:text-white shadow-sm transition-colors cursor-pointer"
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Full-Width Synopsis & CTA Buttons below Cover */}
        <div className="relative z-10 mt-5 space-y-3 w-full">
          {/* Synopsis */}
          <div className="w-full text-xs sm:text-sm leading-relaxed text-slate-300/90 bg-[#06091d]/60 p-3.5 sm:p-4 rounded-xl border border-purple-500/15">
            <strong className="text-white block mb-1">Tóm tắt tiểu thuyết:</strong>
            {novel.synopsis}
          </div>

          {/* CTA Buttons - Trải ngang toàn bộ chiều rộng khung */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 w-full">
            <button
              onClick={() => chapters.length > 0 && onReadChapter && onReadChapter(firstChapterNum)}
              disabled={isChaptersLoading || chapters.length === 0}
              className={`w-full sm:flex-1 px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-black shadow-lg transition-all flex items-center justify-center gap-2 ${
                isChaptersLoading || chapters.length === 0
                  ? 'bg-purple-950/60 border border-purple-500/20 text-slate-400 cursor-not-allowed'
                  : 'btn-dammy shadow-pink-900/50 hover:scale-[1.01] cursor-pointer'
              }`}
            >
              {isChaptersLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Đang tải chương...</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {chapters.length > 0
                      ? `Đọc từ đầu (Chương ${firstChapterNum})`
                      : 'Chưa có chương'}
                  </span>
                </>
              )}
            </button>

            {hasProgressChapter && lastProgress && (
              <button
                onClick={() => onReadChapter && onReadChapter(lastProgress)}
                className="w-full sm:flex-1 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-pink-900/50 hover:scale-[1.01] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">Đọc tiếp (Chương {lastProgress})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const latestTitle =
                  chapters.length > 0
                    ? chapters[chapters.length - 1].title
                    : novel.latestChapter || 'Đang cập nhật';
                const nextState = toggleNovelBookmark({
                  id: novel.id,
                  slug: novel.slug,
                  title: novel.ten_truyen || novel.title,
                  cover: normalizeImageUrl(novel.anh_bia || novel.cover),
                  author: novel.tac_gia || novel.author || 'Đang cập nhật',
                  latestChapter: latestTitle,
                });
                setIsSaved(nextState);
                onBookmarkChanged?.();
              }}
              className={`w-full sm:flex-1 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                isSaved
                  ? 'bg-gradient-to-r from-pink-600 to-fuchsia-600 border-pink-400/70 text-white shadow-lg shadow-pink-900/40 hover:scale-[1.01]'
                  : 'btn-dammy-subtle hover:btn-dammy border-purple-500/35 text-slate-100 hover:text-white shadow-md hover:scale-[1.01]'
              }`}
            >
              <Bookmark className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-white text-white' : 'text-pink-400'}`} />
              <span>{isSaved ? 'Đã lưu truyện' : 'Lưu truyện'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Chapters Table of Contents */}
      <div className="mt-8 bg-[#0a0e27]/90 border border-purple-500/20 rounded-3xl p-4 sm:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-purple-500/20">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-pink-400" />
              <span>
                Mục Lục Chương ({isChaptersLoading ? (novel.totalChapters > 0 ? `${novel.totalChapters} chương` : '...') : `${chapters.length} chương`})
              </span>
            </h2>
            <p className="text-xs text-slate-400">Chọn chương bạn muốn đọc trong chế độ E-Reader</p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchChapter}
                onChange={(e) => setSearchChapter(e.target.value)}
                placeholder="Tìm tiêu đề chương..."
                className="w-full bg-[#06091d] border border-purple-500/30 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
              />
            </div>

            {/* Reverse Sort */}
            <button
              onClick={() => setIsReversed(!isReversed)}
              className="p-2 rounded-xl bg-purple-950/60 hover:bg-purple-900 border border-purple-500/30 text-pink-300 hover:text-white transition-all cursor-pointer shrink-0"
              title={isReversed ? 'Cũ nhất trước' : 'Mới nhất trước'}
            >
              <ArrowDownUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chapters Grid / States */}
        {isChaptersLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-300">
            <Loader2 className="w-7 h-7 text-pink-400 animate-spin" />
            <p className="text-xs sm:text-sm font-medium text-slate-300">
              Đang tải danh sách chương mới nhất...
            </p>
          </div>
        ) : chaptersError ? (
          <div className="py-10 px-4 text-center space-y-3">
            <p className="text-xs sm:text-sm text-rose-300 font-semibold">{chaptersError}</p>
            <button
              onClick={() => setChaptersReloadKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pink-950/80 hover:bg-pink-900 border border-pink-500/40 text-pink-200 text-xs font-bold cursor-pointer transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Thử lại
            </button>
          </div>
        ) : chapters.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-950/70 border border-purple-500/30 flex items-center justify-center mx-auto text-pink-300">
              <BookOpen className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-200">
              Tiểu thuyết này hiện chưa có chương hoặc nội dung trong dữ liệu.
            </p>
            <p className="text-xs text-slate-400">
              Danh sách chương sẽ tự động hiển thị ngay khi được cập nhật.
            </p>
            <button
              onClick={() => setChaptersReloadKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-950/70 hover:bg-purple-900 border border-purple-500/30 text-slate-200 text-xs font-bold cursor-pointer transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Tải lại
            </button>
          </div>
        ) : filteredChapters.length === 0 ? (
          <div className="py-10 px-4 text-center text-xs sm:text-sm text-slate-400">
            Không tìm thấy chương nào phù hợp với từ khóa &ldquo;{searchChapter}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-4">
            {filteredChapters.map((ch) => (
              <button
                key={ch.id}
                onClick={() => onReadChapter && onReadChapter(ch.chapterNumber)}
                className="text-left p-3 rounded-xl bg-[#06091d]/80 hover:bg-gradient-to-r hover:from-purple-950 hover:to-pink-950 border border-purple-500/15 hover:border-pink-400/50 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="truncate mr-2">
                  <span className="text-xs sm:text-[13px] font-bold text-slate-200 group-hover:text-pink-300 block truncate">
                    {ch.title}
                  </span>
                  <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                    {ch.words > 0
                      ? `${ch.words.toLocaleString('vi-VN')} chữ • ${ch.releasedAt}`
                      : 'Chưa có nội dung'}
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-pink-950/60 text-pink-300 border border-pink-500/20 group-hover:bg-pink-600 group-hover:text-white transition-all shrink-0">
                  Đọc
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SEO Enhancements: mo_ta_seo, Internal Genre/Country Links, Related Novels, FAQPage */}
      <DetailSeoEnhancements
        title={novelTitle}
        editorialText={novel.mo_ta_seo}
        genres={novel.genres}
        country={novel.country}
        faqs={novelFaqs}
        onSelectGenre={onSelectGenre}
        relatedSlot={
          computedRelatedNovels.length > 0 ? (
            <section className="rounded-3xl bg-[#0a0e27]/85 border border-purple-500/20 p-5 sm:p-6 shadow-xl space-y-4">
              <h2 className="text-base sm:text-lg font-semibold text-white">
                Tiểu thuyết cùng thể loại &amp; cùng tác giả
              </h2>
              <div className="media-card-grid gap-3 sm:gap-4">
                {computedRelatedNovels.map((item) => (
                  <NovelCard
                    key={item.id}
                    novel={item}
                    onSelect={(slug) => onSelectNovel?.(slug)}
                    onBookmarkChanged={onBookmarkChanged}
                  />
                ))}
              </div>
            </section>
          ) : null
        }
      />
    </div>
  );
};
