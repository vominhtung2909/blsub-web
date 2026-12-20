import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  List,
  Maximize2,
  ArrowUp,
  ArrowDown,
  Bookmark,
  Sparkles,
  Check,
  X,
  RotateCcw,
  Search,
  Loader2,
} from 'lucide-react';
import { ComicItem, ComicChapter } from '../types/comic';
import {
  saveComicProgress,
  isComicBookmarked,
  toggleComicBookmark,
  saveRecentReading,
  markChapterAsRead,
  isChapterRead,
} from '../services/storage';
import { fetchLiveComicChapter } from '../services/comicService';
import { updateSEO, resetDefaultSEO } from '../services/seo';
import { trackContentView } from '../services/weeklyRankingService';
import {
  buildChapterSlug,
  cleanChapterTitle,
  compareChaptersByNumber,
  extractRealChapterNumber,
} from '../utils/slug';
import { CommentSection } from './CommentSection';

export interface ComicReaderProps {
  comic: ComicItem;
  chapter?: ComicChapter;
  initialChapterNumber?: number;
  onBack?: () => void;
  onBackToDetail?: () => void;
  onSelectChapter?: (chapNum: number) => void;
  onChangeChapter?: (chapNum: number) => void;
  onBookmarkChanged?: () => void;
}

// Individual Webtoon Image with Native Lazy Loading & Zero-Gap Seamless Stacking
const ComicWebtoonPage: React.FC<{
  imgUrl: string;
  pageIndex: number;
}> = ({ imgUrl, pageIndex }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  if (!imgUrl || !imgUrl.trim()) {
    return null;
  }

  return (
    <div
      className="w-full relative p-0 m-0 border-0 block leading-none select-none overflow-hidden"
      style={
        !isLoaded && !hasError
          ? { minHeight: '260px', backgroundColor: '#121212' }
          : { backgroundColor: '#121212' }
      }
    >
      {/* Khung xám tối nhẹ khi ảnh chưa nạp xong */}
      {!isLoaded && !hasError && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{ backgroundColor: '#121212' }}
        />
      )}

      {/* Khi ảnh lỗi: hiển thị nút tải lại gọn gàng */}
      {hasError ? (
        <div
          className="w-full flex flex-col items-center justify-center p-8 gap-3 text-base leading-normal"
          style={{ minHeight: '260px', backgroundColor: '#121212' }}
        >
          <button
            onClick={() => {
              setHasError(false);
              setIsLoaded(false);
              setRetryKey((k) => k + 1);
            }}
            className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-medium transition-all cursor-pointer flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tải lại trang {pageIndex + 1}</span>
          </button>
        </div>
      ) : (
        <img
          key={`${imgUrl}-${retryKey}`}
          src={imgUrl}
          alt={`Trang ${pageIndex + 1}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          style={{ width: '100%', display: 'block' }}
          className={`w-full h-auto block p-0 m-0 border-0 align-top leading-none select-none transition-opacity duration-200 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};

export const ComicReader: React.FC<ComicReaderProps> = ({
  comic,
  chapter,
  initialChapterNumber,
  onBack,
  onBackToDetail,
  onSelectChapter,
  onChangeChapter,
  onBookmarkChanged,
}) => {
  const [comicData, setComicData] = useState<ComicItem>(comic);

  useEffect(() => {
    setComicData((prev) =>
      prev.slug === comic.slug
        ? {
            ...comic,
            chapters:
              comic.chapters && comic.chapters.length > 0
                ? comic.chapters
                : prev.chapters,
          }
        : comic
    );
  }, [comic]);

  const rawChapters = comicData.chapters || comic.chapters || [];
  // Ensure ascending natural numeric order by real chapter number
  const chapters = useMemo(() => {
    return [...rawChapters].sort(compareChaptersByNumber);
  }, [rawChapters]);

  const defaultChapterNum =
    typeof initialChapterNumber === 'number' && initialChapterNumber >= 0
      ? initialChapterNumber
      : typeof chapter?.chapterNumber === 'number' && chapter.chapterNumber >= 0
      ? chapter.chapterNumber
      : chapters.length > 0
      ? chapters[0].chapterNumber
      : 1;

  const [currentChapterNum, setCurrentChapterNum] = useState(defaultChapterNum);
  const [readerWidth, setReaderWidth] = useState<'standard' | 'narrow' | 'wide' | 'full'>('standard');
  const [isChapterDrawerOpen, setIsChapterDrawerOpen] = useState(false);
  const [isQuickSelectOpen, setIsQuickSelectOpen] = useState(false);
  const [quickChapterFilter, setQuickChapterFilter] = useState('');
  const [isSaved, setIsSaved] = useState(() => isComicBookmarked(comic.slug));
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showFloatingBar, setShowFloatingBar] = useState(true);
  const lastScrollY = useRef(0);
  const quickSelectRef = useRef<HTMLDivElement>(null);

  const filteredQuickChapters = useMemo(() => {
    if (!quickChapterFilter.trim()) return chapters;
    const q = quickChapterFilter.trim().toLowerCase();
    return chapters.filter(
      (ch) =>
        (cleanChapterTitle(ch.title) || ch.title).toLowerCase().includes(q) ||
        ch.chapterNumber.toString().includes(q)
    );
  }, [chapters, quickChapterFilter]);

  // Sync state if chapter prop changes
  useEffect(() => {
    if (typeof chapter?.chapterNumber === 'number') {
      setCurrentChapterNum(chapter.chapterNumber);
    } else if (typeof initialChapterNumber === 'number') {
      setCurrentChapterNum(initialChapterNumber);
    }
  }, [chapter?.chapterNumber, initialChapterNumber]);

  // Click outside to close quick select dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (quickSelectRef.current && !quickSelectRef.current.contains(e.target as Node)) {
        setIsQuickSelectOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleGoBack = () => {
    if (onBack) onBack();
    else if (onBackToDetail) onBackToDetail();
  };

  const handleSelectChapter = (chapNum: number) => {
    setCurrentChapterNum(chapNum);
    if (typeof onChangeChapter === 'function') {
      onChangeChapter(chapNum);
    } else if (typeof onSelectChapter === 'function') {
      onSelectChapter(chapNum);
    }
  };

  const currentChapter =
    chapters.find((c) => c.chapterNumber === currentChapterNum) ||
    (chapter?.chapterNumber === currentChapterNum ? chapter : undefined);
  const currentChapterIndex = chapters.findIndex((c) => c.chapterNumber === currentChapterNum);
  const activeChapterNum = currentChapter?.chapterNumber ?? currentChapterNum;
  const activeChapterTitle =
    cleanChapterTitle(currentChapter?.title) || `Chương ${activeChapterNum}`;
  const activeChapterShortNum =
    extractRealChapterNumber(activeChapterTitle) ?? activeChapterNum;

  const [livePages, setLivePages] = useState<string[]>([]);
  const [isPagesLoading, setIsPagesLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [emptyNotice, setEmptyNotice] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Always fetch fresh chapter data directly from GitHub comics_chapters.json (?t=Date.now())
  useEffect(() => {
    let isCancelled = false;
    setIsPagesLoading(true);
    setPageError(null);
    setEmptyNotice(null);
    setLivePages([]);

    fetchLiveComicChapter(comic.slug, currentChapterNum, comic)
      .then((res) => {
        if (isCancelled) return;
        if (!res) {
          setEmptyNotice('Truyện này hiện chưa có dữ liệu chương hoặc hình ảnh.');
          return;
        }

        if (res.comic) {
          setComicData(res.comic);
        }

        if (!res.foundComic || !res.comic.chapters || res.comic.chapters.length === 0) {
          setEmptyNotice('Truyện này hiện chưa có chương hoặc hình ảnh trong dữ liệu.');
          return;
        }

        if (!res.chapter) {
          setEmptyNotice(`Chương ${currentChapterNum} hiện chưa có trong dữ liệu.`);
          return;
        }

        // Sync chapter number if legacy /chap-0 redirected to first chapter
        if (res.chapter.chapterNumber !== currentChapterNum) {
          setCurrentChapterNum(res.chapter.chapterNumber);
        }

        if (res.chapter.pages && res.chapter.pages.length > 0) {
          setLivePages(res.chapter.pages);
          setEmptyNotice(null);
        } else {
          setEmptyNotice(
            `${cleanChapterTitle(res.chapter.title) || `Chương ${res.chapter.chapterNumber}`} hiện chưa có hình ảnh trong dữ liệu.`
          );
        }
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error('Failed to load chapter pages from remote JSON:', err);
        setPageError('Không thể tải dữ liệu chương truyện. Vui lòng thử lại.');
      })
      .finally(() => {
        if (!isCancelled) setIsPagesLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [comic.slug, comic.stt, comic.ten_truyen, comic.title, currentChapterNum, reloadNonce]);

  const pages = livePages;
  const hasPrev = currentChapterIndex > 0;
  const hasNext = currentChapterIndex !== -1 && currentChapterIndex < chapters.length - 1;

  // Tự động ghi lượt xem về Google Sheet (GET no-cors, sessionStorage key: viewed_truyen_{stt})
  useEffect(() => {
    const targetStt = comicData?.stt || comic?.stt;
    if (targetStt !== undefined && targetStt !== null && String(targetStt).trim() !== '') {
      trackContentView('comic', comic?.slug || '', targetStt);
    }
  }, [comic?.slug, comic?.stt, comicData?.stt]);

  // Save reading progress to local storage & track recent history
  useEffect(() => {
    saveComicProgress(comic.slug, activeChapterNum);
    saveRecentReading({
      slug: comic.slug,
      type: 'comic',
      title: comic.title,
      cover: comic.cover,
      chapterNumber: activeChapterNum,
      chapterTitle: activeChapterTitle,
      totalChapters: comic.totalChapters || chapters.length,
    });
    markChapterAsRead(comic.slug, activeChapterNum);
  }, [comic.slug, activeChapterNum, comic.title, comic.cover, comic.totalChapters, chapters.length, activeChapterTitle]);

  // Dynamic SEO Title: "[Tên Truyện] - [Tên Chương] | BLSUB.top"
  useEffect(() => {
    const displayTitle = comicData?.title || comic?.title;
    if (displayTitle) {
      const chapLabel = activeChapterTitle;
      const pageTitle = `${displayTitle} - ${chapLabel} | BLSUB.top`;
      updateSEO({
        title: pageTitle,
        description: `Đọc online ${displayTitle} - ${chapLabel} sắc nét, tải nhanh, không quảng cáo tại BLSUB.top.`,
        image: comicData?.cover || comic?.cover,
        type: 'article',
      });
    }
    return () => {
      resetDefaultSEO();
    };
  }, [comicData?.title, comicData?.cover, comic?.title, comic?.cover, activeChapterTitle, activeChapterNum]);

  // Scroll listener for progress and floating bar visibility
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
        setScrollProgress(progress);
      }

      // Hide or show floating bar on scroll
      if (window.scrollY > lastScrollY.current + 60) {
        setShowFloatingBar(false); // scrolling down fast
      } else if (window.scrollY < lastScrollY.current - 20) {
        setShowFloatingBar(true); // scrolling up
      }
      lastScrollY.current = window.scrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && hasPrev) {
        handlePrevChapter();
      } else if (e.key === 'ArrowRight' && hasNext) {
        handleNextChapter();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasPrev, hasNext, currentChapterNum, currentChapterIndex]);

  const handlePrevChapter = () => {
    if (hasPrev && currentChapterIndex > 0) {
      const prevChapter = chapters[currentChapterIndex - 1];
      handleSelectChapter(prevChapter.chapterNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNextChapter = () => {
    if (hasNext && currentChapterIndex !== -1 && currentChapterIndex < chapters.length - 1) {
      const nextChapter = chapters[currentChapterIndex + 1];
      handleSelectChapter(nextChapter.chapterNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBottom = () => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth',
    });
  };

  const handleBookmarkToggle = () => {
    const state = toggleComicBookmark(comic);
    setIsSaved(state);
    if (onBookmarkChanged) onBookmarkChanged();
  };

  // Width container classes: 100% full bleed on mobile, centered max-width on desktop
  const getContainerMaxWidth = () => {
    switch (readerWidth) {
      case 'narrow':
        return 'w-full sm:max-w-[650px] mx-auto';
      case 'standard':
        return 'w-full sm:max-w-[800px] mx-auto';
      case 'wide':
        return 'w-full sm:max-w-[1000px] mx-auto';
      case 'full':
        return 'w-full max-w-full';
    }
  };

  return (
    <div className="min-h-screen bg-[#050713] text-slate-100 flex flex-col items-center relative select-none pb-28 pt-16 sm:pt-20">
      {/* Top Sticky Progress Indicator */}
      <div className="fixed top-0 left-0 w-full h-1 bg-purple-950/40 z-[1050]">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Top Header Bar */}
      <header className="fixed top-1 left-0 right-0 z-[1040] bg-[#070b1e]/90 backdrop-blur-xl border-b border-purple-500/20 px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between shadow-lg shadow-black/80">
        <div className="flex items-center gap-2 sm:gap-2.5 truncate max-w-[50%] sm:max-w-[60%]">
          <button
            onClick={handleGoBack}
            className="p-1.5 rounded-xl bg-purple-950/70 hover:bg-purple-900 border border-purple-500/30 text-cyan-300 hover:text-white transition-all cursor-pointer shrink-0"
            title="Quay lại chi tiết truyện"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="truncate">
            <h1 className="text-xs sm:text-sm font-bold text-white truncate">
              {comicData.title || comic.title}
            </h1>
            <button
              onClick={() => setIsQuickSelectOpen(!isQuickSelectOpen)}
              className="text-[10px] sm:text-[11px] text-cyan-300 hover:text-cyan-200 font-semibold truncate flex items-center gap-1 cursor-pointer"
            >
              <span>{activeChapterTitle}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Center: Quick Prev / Next Chapter Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handlePrevChapter}
            disabled={!hasPrev}
            title={hasPrev ? 'Chuyển sang chương trước' : 'Đang ở chương đầu tiên'}
            className={`px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
              hasPrev
                ? 'bg-purple-950/70 hover:bg-cyan-950 border border-purple-500/30 text-cyan-300 hover:text-white'
                : 'text-slate-600 border border-slate-800/40 cursor-not-allowed opacity-40'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Trước</span>
          </button>

          <button
            onClick={() => setIsQuickSelectOpen(!isQuickSelectOpen)}
            className="px-2.5 py-1.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
            title="Mở popup chọn chương nhanh"
          >
            <List className="w-3 h-3 text-cyan-400" />
            <span className="text-[11px]">Chap {activeChapterShortNum}</span>
          </button>

          <button
            onClick={handleNextChapter}
            disabled={!hasNext}
            title={hasNext ? 'Chuyển sang chương sau' : 'Đang ở chương mới nhất'}
            className={`px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
              hasNext
                ? 'btn-dammy text-white hover:scale-105'
                : 'text-slate-600 border border-slate-800/40 cursor-not-allowed opacity-40'
            }`}
          >
            <span className="hidden sm:inline text-[11px]">Sau</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={handleBookmarkToggle}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              isSaved
                ? 'bg-rose-600 border-rose-400 text-white shadow-md shadow-rose-900/50'
                : 'bg-purple-950/70 border-purple-500/30 text-slate-300 hover:text-white'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            <span className="hidden md:inline">{isSaved ? 'Đã lưu' : 'Lưu'}</span>
          </button>

          <button
            onClick={() => setIsChapterDrawerOpen(true)}
            className="p-2 rounded-xl bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
            title="Xem toàn bộ mục lục chương"
          >
            <List className="w-4 h-4" />
            <span className="hidden md:inline">Mục Lục</span>
          </button>
        </div>
      </header>

      {/* Webtoon Continuous Scroll Canvas */}
      <main className={`w-full ${getContainerMaxWidth()} transition-all duration-300 flex flex-col items-center px-0 sm:px-3`}>
        {/* Chapter Header Card */}
        <div className="w-full bg-[#0a0f28]/90 border border-cyan-500/20 rounded-none sm:rounded-2xl p-4 my-2 sm:my-4 text-center shadow-lg">
          <h2 className="text-base sm:text-xl font-black text-white">
            {activeChapterTitle}
          </h2>
        </div>

        {/* Continuous Webtoon Images - Zero Gap Vertical Strip */}
        <div
          data-protect-images="true"
          className="comic-reader-protected w-full flex flex-col items-center gap-0 p-0 m-0 border-0 leading-none text-[0px] shadow-2xl shadow-black/90 rounded-none sm:rounded-2xl overflow-hidden bg-[#121212]"
        >
          {isPagesLoading ? (
            <div
              className="w-full flex flex-col items-center justify-center p-12 gap-3 text-base leading-normal"
              style={{ minHeight: '360px', backgroundColor: '#121212' }}
            >
              <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
              <p className="text-xs sm:text-sm text-slate-300">Đang tải danh sách ảnh chương...</p>
            </div>
          ) : pageError ? (
            <div
              className="w-full flex flex-col items-center justify-center p-10 gap-3 text-center text-base leading-normal"
              style={{ minHeight: '360px', backgroundColor: '#121212' }}
            >
              <p className="text-xs sm:text-sm text-slate-300">{pageError}</p>
              <button
                onClick={() => setReloadNonce((n) => n + 1)}
                className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-medium transition-all cursor-pointer flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tải lại trang</span>
              </button>
            </div>
          ) : pages && pages.filter((u) => Boolean(u && u.trim())).length > 0 ? (
            pages
              .filter((u) => Boolean(u && u.trim()))
              .map((imgUrl, idx) => (
                <ComicWebtoonPage
                  key={`${currentChapterNum}-${idx}-${imgUrl}`}
                  imgUrl={imgUrl.trim()}
                  pageIndex={idx}
                />
              ))
          ) : (
            <div
              className="w-full flex flex-col items-center justify-center p-12 gap-3 text-center text-slate-400 text-base leading-normal"
              style={{ minHeight: '360px', backgroundColor: '#121212' }}
            >
              <p className="text-sm text-slate-300">
                {emptyNotice || 'Chương này hiện chưa có hình ảnh trong dữ liệu.'}
              </p>
              <button
                onClick={() => setReloadNonce((n) => n + 1)}
                className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-medium transition-all cursor-pointer flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kiểm tra lại</span>
              </button>
            </div>
          )}
        </div>

        {/* End of Chapter Navigation Box */}
        <div className="w-full bg-[#0a0f28]/90 border border-purple-500/30 rounded-none sm:rounded-2xl px-2.5 py-5 sm:p-6 mt-6 sm:mt-8 mb-6 text-center shadow-xl space-y-4">
          <h3 className="text-base sm:text-lg font-bold text-white">
            Bạn muốn đọc tiếp chương sau?
          </h3>

          <div className="flex flex-nowrap items-center justify-center gap-1.5 sm:gap-3 pt-2">
            <button
              onClick={handlePrevChapter}
              disabled={!hasPrev}
              className={`px-2 sm:px-5 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                hasPrev
                  ? 'bg-purple-950/80 hover:bg-purple-900 border border-purple-500/40 text-white'
                  : 'bg-slate-900/50 text-slate-600 border border-slate-800 cursor-not-allowed'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Chương trước
            </button>

            <button
              type="button"
              onClick={handleGoBack}
              className="px-3 sm:px-5 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center whitespace-nowrap shrink-0 transition-all cursor-pointer bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-200 hover:text-white shadow-md"
            >
              Chi tiết
            </button>

            <button
              onClick={handleNextChapter}
              disabled={!hasNext}
              className={`px-2.5 sm:px-6 py-2.5 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all shadow-lg cursor-pointer ${
                hasNext
                  ? 'btn-dammy text-white hover:scale-105 shadow-violet-900/50'
                  : 'bg-slate-900/50 text-slate-600 border border-slate-800 cursor-not-allowed'
              }`}
            >
              Chương tiếp theo <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Khu vực Bình luận riêng theo từng chương truyện tranh */}
        <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 mt-6 pb-8">
          <CommentSection
            contentType="comic"
            itemSlug={comicData.slug || comic.slug}
            chapterSlug={buildChapterSlug(activeChapterNum, activeChapterTitle)}
            episodeLabel={activeChapterTitle}
          />
        </div>
      </main>

      {/* Floating Action Bar at Bottom */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[1040] transition-all duration-300 max-w-[95vw] ${
          showFloatingBar ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-1 sm:gap-2 bg-[#080d24]/95 backdrop-blur-2xl border border-cyan-500/40 px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl shadow-2xl shadow-black/90">
          {/* Nút trở về trang chi tiết truyện */}
          <button
            onClick={handleGoBack}
            title="Trở về chi tiết truyện"
            className="p-2 rounded-xl bg-purple-950/70 hover:bg-purple-900 border border-purple-500/30 text-cyan-300 hover:text-white transition-all cursor-pointer shrink-0 flex items-center gap-1 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden md:inline">Chi tiết</span>
          </button>

          {/* Nút chuyển Chap trước */}
          <button
            onClick={handlePrevChapter}
            disabled={!hasPrev}
            title="Chương trước"
            className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
              hasPrev
                ? 'bg-purple-950/60 hover:bg-cyan-950 text-cyan-300 hover:text-white border border-purple-500/30'
                : 'text-slate-600 border border-slate-800/40 cursor-not-allowed opacity-40'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Nút chọn nhanh chương (Dropdown chọn Chap 1, Chap 7...) */}
          <div className="relative" ref={quickSelectRef}>
            <button
              onClick={() => setIsQuickSelectOpen(!isQuickSelectOpen)}
              title="Chọn nhanh chương"
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-950/90 to-indigo-950/90 hover:from-purple-900 hover:to-indigo-900 border border-cyan-500/40 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer shrink-0"
            >
              <List className="w-3.5 h-3.5 text-cyan-400" />
              <span>Chap {activeChapterShortNum}</span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isQuickSelectOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Quick Dropdown Popover */}
            {isQuickSelectOpen && (
              <div className="absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 w-72 sm:w-80 max-h-80 flex flex-col bg-[#080d26]/98 backdrop-blur-2xl border border-cyan-500/40 rounded-2xl shadow-2xl p-2.5 z-[1050] scrollbar-thin">
                <div className="px-1.5 pb-2 text-[11px] font-bold text-cyan-300 flex items-center justify-between border-b border-purple-500/20 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <List className="w-3.5 h-3.5 text-cyan-400" />
                    <span>CHỌN CHƯƠNG NHANH</span>
                  </div>
                  <button
                    onClick={() => {
                      setIsQuickSelectOpen(false);
                      setIsChapterDrawerOpen(true);
                    }}
                    className="text-[10px] text-pink-400 hover:text-pink-300 underline cursor-pointer"
                  >
                    Mục lục chi tiết
                  </button>
                </div>

                {/* Quick Chapter Search Input */}
                <div className="relative my-2 shrink-0">
                  <input
                    type="text"
                    value={quickChapterFilter}
                    onChange={(e) => setQuickChapterFilter(e.target.value)}
                    placeholder="Nhập số chương (ví dụ: 1, 5, 20)..."
                    className="w-full bg-[#0d1438] border border-purple-500/30 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-400 outline-none focus:border-cyan-400"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  {quickChapterFilter && (
                    <button
                      onClick={() => setQuickChapterFilter('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Fast Jumps: Chap Đầu & Chap Cuối */}
                <div className="flex items-center gap-1.5 pb-2 mb-1 border-b border-white/5 shrink-0">
                  {chapters.length > 0 && (
                    <button
                      onClick={() => {
                        handleSelectChapter(chapters[0].chapterNumber);
                        setIsQuickSelectOpen(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="flex-1 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-[10px] font-semibold border border-white/5 transition-all text-center cursor-pointer"
                    >
                      Chương Đầu ({extractRealChapterNumber(chapters[0].title) ?? chapters[0].chapterNumber})
                    </button>
                  )}
                  {chapters.length > 1 && (
                    <button
                      onClick={() => {
                        handleSelectChapter(chapters[chapters.length - 1].chapterNumber);
                        setIsQuickSelectOpen(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="flex-1 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-[10px] font-semibold border border-white/5 transition-all text-center cursor-pointer"
                    >
                      Mới Nhất ({extractRealChapterNumber(chapters[chapters.length - 1].title) ?? chapters[chapters.length - 1].chapterNumber})
                    </button>
                  )}
                </div>

                {/* Chapters List */}
                <div className="flex-1 overflow-y-auto space-y-1 max-h-52 custom-scrollbar pr-0.5">
                  {filteredQuickChapters.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Không tìm thấy chương phù hợp
                    </div>
                  ) : (
                    filteredQuickChapters.map((ch) => {
                      const isCurrent = ch.chapterNumber === activeChapterNum;
                      const isRead = isChapterRead(comic.slug, ch.chapterNumber);
                      return (
                        <button
                          key={ch.id}
                          onClick={() => {
                            handleSelectChapter(ch.chapterNumber);
                            setIsQuickSelectOpen(false);
                            setQuickChapterFilter('');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-cyan-950/90 border border-cyan-500/50 text-cyan-300 font-bold'
                              : isRead
                              ? 'hover:bg-purple-950/50 text-slate-400'
                              : 'hover:bg-purple-950/50 text-slate-200'
                          }`}
                        >
                          <span className="truncate pr-2">
                            {cleanChapterTitle(ch.title) || `Chương ${ch.chapterNumber}`}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isRead && !isCurrent && (
                              <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-400">
                                Đã đọc
                              </span>
                            )}
                            {isCurrent && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Nút chuyển Chap sau */}
          <button
            onClick={handleNextChapter}
            disabled={!hasNext}
            title="Chương sau"
            className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
              hasNext
                ? 'bg-purple-950/60 hover:bg-cyan-950 text-cyan-300 hover:text-white border border-purple-500/30'
                : 'text-slate-600 border border-slate-800/40 cursor-not-allowed opacity-40'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Divider */}
          <div className="w-[1px] h-5 bg-purple-500/30 mx-0.5" />

          {/* Nút cuộn nhanh lên đầu trang */}
          <button
            onClick={scrollToTop}
            title="Cuộn lên đầu trang"
            className="p-2 rounded-xl bg-purple-950/50 hover:bg-purple-900 border border-purple-500/30 text-slate-300 hover:text-cyan-300 transition-all cursor-pointer shrink-0"
          >
            <ArrowUp className="w-4 h-4" />
          </button>

          {/* Nút cuộn nhanh xuống cuối trang */}
          <button
            onClick={scrollToBottom}
            title="Cuộn xuống cuối trang"
            className="p-2 rounded-xl bg-purple-950/50 hover:bg-purple-900 border border-purple-500/30 text-slate-300 hover:text-cyan-300 transition-all cursor-pointer shrink-0"
          >
            <ArrowDown className="w-4 h-4" />
          </button>

          {/* Width Mode Selector (Desktop only) */}
          <button
            onClick={() => {
              const modes: ('standard' | 'narrow' | 'wide' | 'full')[] = ['standard', 'wide', 'full', 'narrow'];
              const nextIdx = (modes.indexOf(readerWidth) + 1) % modes.length;
              setReaderWidth(modes[nextIdx]);
            }}
            title="Chỉnh độ rộng trang"
            className="p-2 rounded-xl hover:bg-purple-950/60 text-slate-400 hover:text-white transition-all cursor-pointer hidden md:flex shrink-0"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chapter Drawer / Full Modal */}
      {isChapterDrawerOpen && (
        <div className="fixed inset-0 z-[1100] bg-black/80 backdrop-blur-md flex justify-end animate-fade-in">
          <div className="w-full max-w-sm bg-[#080d24] border-l border-purple-500/30 h-full flex flex-col shadow-2xl">
            {/* Drawer Header */}
            <div className="p-4 border-b border-purple-500/20 flex items-center justify-between bg-[#0a0f2c]">
              <div>
                <h3 className="font-bold text-white text-base">Danh Sách Chương</h3>
                <p className="text-xs text-cyan-300">{comic.title}</p>
              </div>
              <button
                onClick={() => setIsChapterDrawerOpen(false)}
                className="p-2 rounded-xl hover:bg-purple-950 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chapters List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin">
              {chapters.map((ch) => {
                const isCurrent = ch.chapterNumber === activeChapterNum;
                const isRead = isChapterRead(comic.slug, ch.chapterNumber);
                return (
                  <button
                    key={ch.id}
                    onClick={() => {
                      handleSelectChapter(ch.chapterNumber);
                      setIsChapterDrawerOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between cursor-pointer ${
                      isCurrent
                        ? 'bg-cyan-950/80 border border-cyan-500/60 text-cyan-300 font-bold shadow-md'
                        : isRead
                        ? 'bg-[#0a0f28]/40 hover:bg-purple-950/50 border border-purple-500/10 text-slate-400'
                        : 'bg-[#0a0f28]/60 hover:bg-purple-950/50 border border-purple-500/10 text-slate-300'
                    }`}
                  >
                    <div className="truncate mr-2">
                      <span className="text-xs font-bold block truncate">{cleanChapterTitle(ch.title) || `Chương ${ch.chapterNumber}`}</span>
                      {(isRead || isCurrent) && (
                        <div className="flex items-center gap-2 mt-0.5">
                          {isRead && !isCurrent && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 font-medium">
                              Đã đọc
                            </span>
                          )}
                          {isCurrent && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 font-medium">
                              Đang đọc
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {isCurrent && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
