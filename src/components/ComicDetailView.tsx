import React, { useState, useEffect } from 'react';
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
import { ComicChapter, ComicItem } from '../types/comic';
import { getComicProgress, isComicBookmarked, toggleComicBookmark } from '../services/storage';
import { fetchComicChaptersFromRemote, getAllComics } from '../services/comicService';
import {
  injectComicSchema,
  injectBreadcrumbSchema,
  resetDefaultSEO,
} from '../services/seo';
import { normalizeImageUrl } from '../services/imageUtils';
import { getStoryStatusLabel, isStoryCompleted } from '../utils/storyHelpers';
import { buildDetailFaqs, isAdultContent } from '../data/seoContent';
import { SeoBreadcrumb } from './SeoBreadcrumb';
import { AdultWarningBanner, DetailSeoEnhancements } from './DetailSeoEnhancements';
import { ComicCard } from './ComicCard';
import { cleanChapterTitle, compareChaptersByNumber, toSlug } from '../utils/slug';

interface ComicDetailViewProps {
  comic?: ComicItem | null;
  isLoading?: boolean;
  relatedComics?: ComicItem[];
  onBack?: () => void;
  onReadChapter?: (chapterNum: number) => void;
  onSelectComic?: (slug: string) => void;
  onSelectGenre?: (genre: string) => void;
  onBookmarkChanged?: () => void;
}

export const ComicDetailView: React.FC<ComicDetailViewProps> = ({
  comic,
  isLoading = false,
  relatedComics = [],
  onBack,
  onReadChapter,
  onSelectComic,
  onSelectGenre,
  onBookmarkChanged,
}) => {
  const [searchChapter, setSearchChapter] = useState('');
  const [isReversed, setIsReversed] = useState(false);
  const [remoteChapters, setRemoteChapters] = useState<ComicChapter[]>(comic?.chapters || []);
  const [isChaptersLoading, setIsChaptersLoading] = useState<boolean>(false);
  const [chaptersError, setChaptersError] = useState<string | null>(null);
  const [chaptersReloadKey, setChaptersReloadKey] = useState<number>(0);
  const [isSaved, setIsSaved] = useState<boolean>(() =>
    comic?.slug ? isComicBookmarked(comic.slug) : false
  );

  useEffect(() => {
    setIsSaved(comic?.slug ? isComicBookmarked(comic.slug) : false);
  }, [comic?.slug]);

  // Fetch latest chapters directly from GitHub comics_chapters.json (?t=Date.now())
  useEffect(() => {
    if (!comic || !comic.slug) {
      setRemoteChapters([]);
      setIsChaptersLoading(false);
      setChaptersError(null);
      return;
    }

    let isCancelled = false;
    setIsChaptersLoading(true);
    setChaptersError(null);

    fetchComicChaptersFromRemote({
      stt: comic.stt,
      ten_truyen: comic.ten_truyen || comic.title,
      title: comic.title,
      slug: comic.slug,
      linkNguonCao: comic.linkNguonCao || comic.link_nguon_cao,
    })
      .then((result) => {
        if (isCancelled) return;
        setRemoteChapters(result.chapters || []);
        setChaptersError(null);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.warn('[ComicDetailView] Failed to fetch remote chapters JSON:', err);
        setRemoteChapters([]);
        setChaptersError('Không thể tải danh sách chương. Vui lòng thử lại.');
      })
      .finally(() => {
        if (!isCancelled) setIsChaptersLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [comic?.slug, comic?.stt, comic?.ten_truyen, comic?.title, chaptersReloadKey]);

  // Dynamic SEO: "{Tên} – Đọc truyện tranh BL online | BLSub" + ComicSeries + BreadcrumbList
  useEffect(() => {
    if (comic && comic.title) {
      const chaptersLen = remoteChapters.length || comic.totalChapters || 0;
      injectComicSchema(comic, chaptersLen);
      const firstGenre = comic.genres?.[0];
      injectBreadcrumbSchema([
        { name: 'Trang Chủ', url: '/' },
        { name: 'Truyện Tranh BL', url: '/truyen-tranh' },
        ...(firstGenre ? [{ name: firstGenre, url: `/the-loai/${toSlug(firstGenre)}` }] : []),
        { name: comic.ten_truyen || comic.title, url: `/truyen-tranh/${comic.slug}` },
      ]);
    }
    return () => {
      resetDefaultSEO();
    };
  }, [comic, remoteChapters.length]);

  if (isLoading || !comic) {
    return (
      <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-16 pt-[100px] sm:pt-[72px] lg:pt-[84px] text-slate-200">
        {/* Back button skeleton */}
        <div className="w-36 h-8 rounded-xl bg-purple-950/50 border border-purple-500/20 mb-4 animate-pulse" />

        {/* Hero Header Box Skeleton */}
        <div className="relative rounded-3xl overflow-hidden bg-[#090d24]/90 border border-purple-500/30 p-5 sm:p-8 shadow-2xl animate-pulse">
          <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
            <div className="w-[180px] sm:w-[220px] lg:w-[250px] shrink-0 mx-auto md:mx-0 aspect-[3/4] rounded-2xl bg-purple-950/60 border border-cyan-500/20 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-cyan-500/40 animate-spin" />
            </div>
            <div className="flex-1 space-y-4 w-full">
              <div className="w-24 h-5 rounded-full bg-cyan-950/60" />
              <div className="w-3/4 h-8 rounded-xl bg-purple-900/40" />
              <div className="w-1/2 h-4 rounded bg-purple-900/30" />
              <div className="flex gap-2">
                <div className="w-16 h-6 rounded-lg bg-[#101538]" />
                <div className="w-20 h-6 rounded-lg bg-[#101538]" />
                <div className="w-16 h-6 rounded-lg bg-[#101538]" />
              </div>
              <div className="w-full h-20 rounded-xl bg-[#06091d]/60 border border-purple-500/15" />
              <div className="flex gap-3 pt-2">
                <div className="w-36 h-10 rounded-xl bg-gradient-to-r from-purple-700/50 to-pink-700/50" />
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

  const lastProgress = getComicProgress(comic.slug);
  const chapters = remoteChapters;
  const sortedChaptersAsc = [...chapters].sort(compareChaptersByNumber);
  const firstChapter = sortedChaptersAsc.length > 0 ? sortedChaptersAsc[0] : null;
  const firstChapterNum = firstChapter ? firstChapter.chapterNumber : 1;
  const lastProgressChapter =
    typeof lastProgress === 'number'
      ? sortedChaptersAsc.find((ch) => ch.chapterNumber === lastProgress)
      : undefined;
  const hasLastProgressChapter = Boolean(lastProgressChapter);

  // Default ascending: natural numeric sort (Chap 0 -> Chap 1 -> Chap 1.5 -> Chap 2 -> ...)
  const filteredChapters = chapters
    .filter((ch) =>
      (cleanChapterTitle(ch.title) || ch.title)
        .toLowerCase()
        .includes(searchChapter.toLowerCase())
    )
    .sort((a, b) =>
      isReversed ? compareChaptersByNumber(b, a) : compareChaptersByNumber(a, b)
    );

  // Compute related comics (same author first, then same genre) when not passed in props
  const computedRelatedComics: ComicItem[] =
    relatedComics.length > 0
      ? relatedComics
      : getAllComics()
          .filter((item) => item.slug !== comic.slug)
          .map((item) => {
            let score = 0;
            if (
              comic.author &&
              comic.author.toLowerCase() !== 'đang cập nhật' &&
              item.author?.toLowerCase() === comic.author.toLowerCase()
            ) {
              score += 5;
            }
            const overlap = item.genres.filter((g) =>
              comic.genres.some((cg) => toSlug(cg) === toSlug(g))
            ).length;
            score += overlap;
            return { item, score };
          })
          .filter((entry) => entry.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 6)
          .map((entry) => entry.item);

  const comicTitle = comic.ten_truyen || comic.title;
  const comicStatusLabel = getStoryStatusLabel(comic);
  const comicAltText = `${comicTitle} – Truyện tranh BL ${comic.genres.slice(0, 2).join(', ') || 'Đam Mỹ'}`;
  const showAdultWarning = isAdultContent(comic.genres, comic.canh_bao_18, comicTitle);
  const comicFaqs = buildDetailFaqs({
    kind: 'comic',
    title: comicTitle,
    author: comic.author,
    genres: comic.genres,
    country: comic.country,
    statusLabel: comicStatusLabel,
    countLabel: chapters.length > 0 ? `${chapters.length} chương` : undefined,
    customFaq: comic.faq,
  });

  const breadcrumbItems = [
    { name: 'Trang Chủ', url: '/' },
    { name: 'Truyện Tranh BL', url: '/truyen-tranh' },
    ...(comic.genres?.[0]
      ? [{ name: comic.genres[0], url: `/the-loai/${toSlug(comic.genres[0])}` }]
      : []),
    { name: comicTitle },
  ];

  return (
    <div className="w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 box-border pb-16 pt-[100px] sm:pt-[72px] lg:pt-[84px] text-slate-200">
      <SeoBreadcrumb items={breadcrumbItems} className="mb-3" />

      {/* Back button */}
      <button
        onClick={() => (onBack ? onBack() : window.history.back())}
        className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/70 border border-purple-500/30 text-xs sm:text-sm text-cyan-300 font-semibold cursor-pointer transition-all"
      >
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách
      </button>

      {showAdultWarning && <AdultWarningBanner className="mb-4" />}

      {/* Hero Header Box */}
      <div className="relative rounded-3xl overflow-hidden bg-[#090d24]/90 border border-purple-500/30 backdrop-blur-xl p-5 sm:p-8 shadow-2xl shadow-black/80">
        {/* Background ambient glow */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-10 filter blur-2xl pointer-events-none"
          style={{
            backgroundImage: `url(${
              (comic.banner && comic.banner.trim()) ||
              (comic.cover && comic.cover.trim()) ||
              'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80'
            })`,
          }}
        />

        <div className="relative z-10 flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
          {/* Cover image 3:4 */}
          <div className="w-[180px] sm:w-[220px] lg:w-[250px] shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden shadow-2xl shadow-purple-950/80 border-2 border-cyan-400/40 group relative">
            <img
              src={normalizeImageUrl(comic.anh_bia || comic.cover)}
              alt={comicAltText}
              width={250}
              height={375}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover rounded-lg aspect-[2/3]"
              onError={(e) => {
                e.currentTarget.src = 'https://placehold.co/300x400?text=BLSub+Comic';
              }}
            />
            <div className="absolute top-2 left-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-600 text-white shadow-md">
                {getStoryStatusLabel(comic)}
              </span>
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 space-y-3.5 w-full">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-950/80 text-cyan-300 border border-cyan-500/30 text-xs font-bold">
                {isChaptersLoading ? '...' : chapters.length} Chương
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white font-heading tracking-normal text-center md:text-left">
              {comic.title}
            </h1>

            <div className="flex flex-wrap gap-y-1.5 gap-x-4 text-xs sm:text-sm text-slate-300">
              <p>
                <span className="text-slate-400">Tác giả:</span> <strong className="text-cyan-300">{comic.author}</strong>
              </p>
              {comic.artist && (
                <p>
                  <span className="text-slate-400">Họa sĩ:</span> <strong className="text-pink-300">{comic.artist}</strong>
                </p>
              )}
              {comic.country && (
                <p>
                  <span className="text-slate-400">Quốc gia:</span> <strong>{comic.country}</strong>
                </p>
              )}
              <p>
                <span className="text-slate-400">Tình trạng:</span>{' '}
                <strong
                  className={
                    isStoryCompleted(comic) ? 'text-rose-400' : 'text-emerald-400'
                  }
                >
                  {getStoryStatusLabel(comic)}
                </strong>
              </p>
            </div>

            {/* Genres Tag Cloud */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {comic.genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onSelectGenre?.(g)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#101538] text-cyan-200 border border-cyan-500/20 hover:border-cyan-400/60 hover:text-white shadow-sm transition-colors cursor-pointer"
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
            <strong className="text-white block mb-1">Tóm tắt nội dung:</strong>
            {comic.synopsis}
          </div>

          {/* CTA Buttons - Trải ngang toàn bộ chiều rộng khung */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 w-full">
            <button
              onClick={() => firstChapter && onReadChapter && onReadChapter(firstChapterNum)}
              disabled={isChaptersLoading || !firstChapter}
              className={`w-full sm:flex-1 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black shadow-lg flex items-center justify-center gap-2 transition-all ${
                !isChaptersLoading && firstChapter
                  ? 'btn-dammy text-white shadow-violet-900/50 hover:scale-[1.01] cursor-pointer'
                  : 'bg-slate-800/70 text-slate-400 border border-slate-700/60 cursor-not-allowed'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />{' '}
              <span className="truncate">
                {isChaptersLoading
                  ? 'Đang tải chương...'
                  : firstChapter
                  ? `Đọc từ đầu (${cleanChapterTitle(firstChapter.title) || `Chương ${firstChapterNum}`})`
                  : 'Chưa có chương'}
              </span>
            </button>

            {hasLastProgressChapter && typeof lastProgress === 'number' && (
              <button
                onClick={() => onReadChapter && onReadChapter(lastProgress)}
                className="w-full sm:flex-1 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-cyan-900/50 hover:scale-[1.01] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Đọc tiếp ({lastProgressChapter ? cleanChapterTitle(lastProgressChapter.title) || `Chương ${lastProgress}` : `Chương ${lastProgress}`})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const latestTitle =
                  sortedChaptersAsc.length > 0
                    ? cleanChapterTitle(sortedChaptersAsc[sortedChaptersAsc.length - 1].title) ||
                      `Chương ${sortedChaptersAsc[sortedChaptersAsc.length - 1].chapterNumber}`
                    : cleanChapterTitle(comic.latestChapter) || 'Đang cập nhật';
                const nextState = toggleComicBookmark({
                  id: comic.id,
                  slug: comic.slug,
                  title: comic.ten_truyen || comic.title,
                  cover: normalizeImageUrl(comic.anh_bia || comic.cover),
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

      {/* Chapters Section */}
      <div className="mt-8 bg-[#090d24]/90 border border-purple-500/20 rounded-3xl p-4 sm:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-purple-500/20">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              <span>Danh Sách Chương ({chapters.length})</span>
            </h2>
            <p className="text-xs text-slate-400">Chọn chương bạn muốn đọc ngay</p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Search chapter */}
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchChapter}
                onChange={(e) => setSearchChapter(e.target.value)}
                placeholder="Tìm số chương..."
                className="w-full bg-[#06091d] border border-purple-500/30 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            {/* Reverse Sort */}
            <button
              onClick={() => setIsReversed(!isReversed)}
              className="p-2 rounded-xl bg-purple-950/60 hover:bg-purple-900 border border-purple-500/30 text-cyan-300 hover:text-white transition-all cursor-pointer shrink-0"
              title={isReversed ? 'Cũ nhất trước' : 'Mới nhất trước'}
            >
              <ArrowDownUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chapters Grid / Loading / Empty State */}
        {isChaptersLoading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-300">
            <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
            <p className="text-xs sm:text-sm text-slate-400">Đang tải danh sách chương...</p>
          </div>
        ) : chaptersError ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
            <p className="text-xs sm:text-sm text-slate-300">{chaptersError}</p>
            <button
              onClick={() => setChaptersReloadKey((k) => k + 1)}
              className="px-4 py-2 rounded-xl bg-purple-950/70 hover:bg-purple-900 border border-purple-500/30 text-cyan-300 hover:text-white text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : chapters.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-xs sm:text-sm text-slate-400">
              Truyện này hiện chưa có chương hoặc hình ảnh trong dữ liệu.
            </p>
          </div>
        ) : filteredChapters.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-xs sm:text-sm text-slate-400">
              Không tìm thấy chương phù hợp với từ khóa &ldquo;{searchChapter}&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-4">
            {filteredChapters.map((ch) => (
              <button
                key={ch.id}
                onClick={() => onReadChapter && onReadChapter(ch.chapterNumber)}
                className="text-left p-3 rounded-xl bg-[#06091d]/80 hover:bg-gradient-to-r hover:from-purple-950 hover:to-indigo-950 border border-purple-500/15 hover:border-cyan-400/50 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="truncate mr-2">
                  <span className="text-xs sm:text-[13px] font-bold text-slate-200 group-hover:text-cyan-300 block truncate">
                    {cleanChapterTitle(ch.title) || `Chương ${ch.chapterNumber}`}
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-500/20 group-hover:bg-cyan-500 group-hover:text-black transition-all shrink-0">
                  Đọc
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SEO Enhancements: mo_ta_seo, Internal Genre/Country Links, Related Comics, FAQPage */}
      <DetailSeoEnhancements
        title={comicTitle}
        editorialText={comic.mo_ta_seo}
        genres={comic.genres}
        country={comic.country}
        faqs={comicFaqs}
        onSelectGenre={onSelectGenre}
        relatedSlot={
          computedRelatedComics.length > 0 ? (
            <section className="rounded-3xl bg-[#090d24]/85 border border-purple-500/20 p-5 sm:p-6 shadow-xl space-y-4">
              <h2 className="text-base sm:text-lg font-semibold text-white">
                Truyện tranh cùng thể loại &amp; cùng tác giả
              </h2>
              <div className="media-card-grid gap-3 sm:gap-4">
                {computedRelatedComics.map((item) => (
                  <ComicCard
                    key={item.id}
                    comic={item}
                    onSelect={(slug) => onSelectComic?.(slug)}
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
