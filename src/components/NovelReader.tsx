import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  Settings,
  Type,
  Bookmark,
  Sparkles,
  Copy,
  Check,
  X,
  Code2,
  Sun,
  Moon,
  Coffee,
  ArrowUp,
  BookOpen,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { NovelItem, NovelChapter, ReaderFont, ReaderSettings } from '../types/novel';
import {
  saveNovelProgress,
  isNovelBookmarked,
  toggleNovelBookmark,
  getReaderSettings,
  saveReaderSettings,
  saveRecentReading,
  markChapterAsRead,
  isChapterRead,
} from '../services/storage';
import {
  getMergedFullBookText,
  generatePythonExecutionCode,
  fetchLiveNovelChapter,
  getCachedNovelChapters,
  stripHtmlToPlainText,
} from '../services/novelService';
import { updateSEO, resetDefaultSEO } from '../services/seo';
import { trackContentView } from '../services/weeklyRankingService';
import { buildChapterSlug } from '../utils/slug';
import { CommentSection } from './CommentSection';

const BLOCKED_HTML_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'noscript',
  'svg',
  'math',
  'meta',
  'link',
  'head',
  'title',
  'audio',
  'video',
  'source',
  'canvas',
  'template',
]);

const BLOCK_LEVEL_TAGS = new Set([
  'p',
  'div',
  'section',
  'article',
  'main',
  'header',
  'footer',
  'blockquote',
  'ul',
  'ol',
  'li',
  'pre',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'table',
  'figure',
]);

function getSafeHttpUrl(raw?: string | null): string | null {
  const value = String(raw || '').trim();
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function hasVisibleText(value?: string | null): boolean {
  return String(value || '').replace(/\u00a0/g, ' ').trim().length > 0;
}

function hasRenderableChildren(nodes: React.ReactNode[]): boolean {
  return nodes.some((node) => {
    if (node === null || node === undefined || typeof node === 'boolean') return false;
    if (typeof node === 'string') return hasVisibleText(node);
    return true;
  });
}

function containsBlockDescendant(el: Element): boolean {
  for (let i = 0; i < el.children.length; i += 1) {
    const child = el.children[i];
    if (BLOCK_LEVEL_TAGS.has(child.tagName.toLowerCase())) {
      return true;
    }
  }
  return false;
}

function renderSafeHtmlNode(
  node: ChildNode,
  key: string,
  isRootLevel = false
): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    const rawText = node.textContent || '';
    if (isRootLevel) {
      const trimmed = rawText.replace(/\u00a0/g, ' ').trim();
      if (!trimmed) return null;
      return (
        <p key={key} className="mb-5 indent-8 leading-[inherit]">
          {trimmed}
        </p>
      );
    }
    return rawText;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (BLOCKED_HTML_TAGS.has(tag)) {
    return null;
  }

  if (tag === 'br') {
    return <br key={key} />;
  }

  if (tag === 'hr') {
    return <hr key={key} className="my-8 border-current/20" />;
  }

  if (tag === 'img') {
    const safeSrc = getSafeHttpUrl(el.getAttribute('src'));
    if (!safeSrc) return null;
    const alt = el.getAttribute('alt') || '';
    return (
      <img
        key={key}
        src={safeSrc}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="my-6 max-w-full h-auto mx-auto rounded-xl block"
      />
    );
  }

  const childNodes = Array.from(el.childNodes)
    .map((child, idx) => renderSafeHtmlNode(child, `${key}-${idx}`, false))
    .filter((item) => item !== null && item !== undefined);

  if (!hasRenderableChildren(childNodes)) {
    return null;
  }

  switch (tag) {
    case 'p':
      return (
        <p key={key} className="mb-5 indent-8 leading-[inherit]">
          {childNodes}
        </p>
      );
    case 'div':
    case 'section':
    case 'article':
    case 'main':
    case 'header':
    case 'footer':
      if (!containsBlockDescendant(el)) {
        return (
          <p key={key} className="mb-5 indent-8 leading-[inherit]">
            {childNodes}
          </p>
        );
      }
      return (
        <div key={key} className="mb-4 space-y-4 leading-[inherit]">
          {childNodes}
        </div>
      );
    case 'h1':
      return (
        <h1 key={key} className="text-[1.35em] font-semibold mt-8 mb-4 leading-snug">
          {childNodes}
        </h1>
      );
    case 'h2':
      return (
        <h2 key={key} className="text-[1.25em] font-semibold mt-7 mb-3.5 leading-snug">
          {childNodes}
        </h2>
      );
    case 'h3':
      return (
        <h3 key={key} className="text-[1.15em] font-semibold mt-6 mb-3 leading-snug">
          {childNodes}
        </h3>
      );
    case 'h4':
    case 'h5':
    case 'h6':
      return (
        <h4 key={key} className="text-[1.05em] font-semibold mt-5 mb-2.5 leading-snug">
          {childNodes}
        </h4>
      );
    case 'blockquote':
      return (
        <blockquote
          key={key}
          className="my-6 pl-4 border-l-4 border-current/30 italic opacity-90 space-y-3"
        >
          {childNodes}
        </blockquote>
      );
    case 'ul':
      return (
        <ul key={key} className="my-5 pl-6 list-disc space-y-2">
          {childNodes}
        </ul>
      );
    case 'ol':
      return (
        <ol key={key} className="my-5 pl-6 list-decimal space-y-2">
          {childNodes}
        </ol>
      );
    case 'li':
      return (
        <li key={key} className="leading-[inherit]">
          {childNodes}
        </li>
      );
    case 'pre':
      return (
        <pre
          key={key}
          className="my-5 p-4 rounded-xl border border-current/15 bg-black/10 overflow-x-auto text-[0.9em] whitespace-pre-wrap"
        >
          {childNodes}
        </pre>
      );
    case 'strong':
    case 'b':
      return (
        <strong key={key} className="font-semibold">
          {childNodes}
        </strong>
      );
    case 'em':
    case 'i':
      return (
        <em key={key} className="italic">
          {childNodes}
        </em>
      );
    case 'u':
      return (
        <u key={key} className="underline underline-offset-4">
          {childNodes}
        </u>
      );
    case 's':
    case 'del':
      return (
        <del key={key} className="line-through opacity-75">
          {childNodes}
        </del>
      );
    case 'sup':
      return <sup key={key}>{childNodes}</sup>;
    case 'sub':
      return <sub key={key}>{childNodes}</sub>;
    case 'small':
      return (
        <small key={key} className="text-[0.875em] opacity-85">
          {childNodes}
        </small>
      );
    case 'mark':
      return (
        <mark key={key} className="px-1 rounded bg-amber-400/25 text-inherit">
          {childNodes}
        </mark>
      );
    case 'code':
      return (
        <code key={key} className="px-1.5 py-0.5 rounded bg-black/10 text-[0.9em] font-mono">
          {childNodes}
        </code>
      );
    case 'span':
      return <span key={key}>{childNodes}</span>;
    case 'a': {
      const safeHref = getSafeHttpUrl(el.getAttribute('href'));
      if (!safeHref) {
        return <React.Fragment key={key}>{childNodes}</React.Fragment>;
      }
      return (
        <a
          key={key}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 opacity-90 hover:opacity-100"
        >
          {childNodes}
        </a>
      );
    }
    default:
      return <React.Fragment key={key}>{childNodes}</React.Fragment>;
  }
}

function renderSafeNovelHtml(rawHtml: string): React.ReactNode[] {
  const trimmed = String(rawHtml || '').trim();
  if (!trimmed) return [];

  const looksLikeHtml = /<[a-z][\s\S]*>/i.test(trimmed);
  if (!looksLikeHtml || typeof DOMParser === 'undefined') {
    const plain = looksLikeHtml ? stripHtmlToPlainText(trimmed) : trimmed;
    const paragraphs = plain
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .flatMap((block) => {
        const cleaned = block.trim();
        if (!cleaned) return [];
        if (cleaned.includes('\n')) {
          return cleaned.split('\n').map((line) => line.trim()).filter(Boolean);
        }
        return [cleaned];
      });

    return paragraphs.map((paragraph, idx) => (
      <p key={`plain-${idx}`} className="mb-5 indent-8 leading-[inherit]">
        {paragraph}
      </p>
    ));
  }

  try {
    const doc = new DOMParser().parseFromString(trimmed, 'text/html');
    const nodes = Array.from(doc.body.childNodes)
      .map((child, idx) => renderSafeHtmlNode(child, `root-${idx}`, true))
      .filter((item) => item !== null && item !== undefined);

    if (hasRenderableChildren(nodes)) {
      return nodes;
    }
  } catch {
    // Fallback to plain text below
  }

  const fallbackPlain = stripHtmlToPlainText(trimmed);
  if (!fallbackPlain) return [];
  return fallbackPlain
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => (
      <p key={`fallback-${idx}`} className="mb-5 indent-8 leading-[inherit]">
        {line}
      </p>
    ));
}

export interface NovelReaderProps {
  novel: NovelItem;
  chapter?: NovelChapter;
  initialChapterNumber?: number;
  onBack?: () => void;
  onBackToDetail?: () => void;
  onSelectChapter?: (chapNum: number) => void;
  onChangeChapter?: (chapNum: number) => void;
  onBookmarkChanged?: () => void;
}

export const NovelReader: React.FC<NovelReaderProps> = ({
  novel,
  chapter,
  initialChapterNumber,
  onBack,
  onBackToDetail,
  onSelectChapter,
  onChangeChapter,
  onBookmarkChanged,
}) => {
  const [novelData, setNovelData] = useState<NovelItem>(novel);
  const defaultChapterNum = initialChapterNumber || chapter?.chapterNumber || 1;
  const [currentChapterNum, setCurrentChapterNum] = useState(defaultChapterNum);
  const [settings, setSettings] = useState<ReaderSettings>(getReaderSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChapterDrawerOpen, setIsChapterDrawerOpen] = useState(false);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(() => isNovelBookmarked(novel.slug));
  const [scrollProgress, setScrollProgress] = useState(0);
  const [copiedFull, setCopiedFull] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [showFloatingBar, setShowFloatingBar] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);
  const lastReloadNonceRef = useRef(0);
  const lastScrollY = useRef(0);

  // Sync novelData when selected novel prop changes
  useEffect(() => {
    setNovelData(novel);
    setIsSaved(isNovelBookmarked(novel.slug));
  }, [novel]);

  // Sync state if chapter prop changes
  useEffect(() => {
    if (chapter?.chapterNumber) {
      setCurrentChapterNum(chapter.chapterNumber);
    } else if (initialChapterNumber) {
      setCurrentChapterNum(initialChapterNumber);
    }
  }, [chapter?.chapterNumber, initialChapterNumber]);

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

  const chapters = useMemo(
    () => [...(novelData.chapters || [])].sort((a, b) => a.chapterNumber - b.chapterNumber),
    [novelData.chapters]
  );

  const currentChapterIndex = chapters.findIndex((c) => c.chapterNumber === currentChapterNum);
  const currentChapter =
    (currentChapterIndex !== -1 ? chapters[currentChapterIndex] : undefined) ||
    (chapter?.chapterNumber === currentChapterNum ? chapter : undefined);

  const [liveChapterContent, setLiveChapterContent] = useState<string>('');
  const [isChapterContentLoading, setIsChapterContentLoading] = useState(true);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [emptyNotice, setEmptyNotice] = useState<string | null>(null);

  // Lazy-fetch novels/{id}.json once per novel and reuse in-memory cache when switching chapters
  useEffect(() => {
    let isCancelled = false;
    const forceRefresh = reloadNonce !== lastReloadNonceRef.current;
    lastReloadNonceRef.current = reloadNonce;

    // Instant in-memory cache hit when switching chapters within the same novel
    if (!forceRefresh) {
      const cached = getCachedNovelChapters({
        id: novel.id,
        stt: novel.stt,
        ten_truyen: novel.ten_truyen || novel.title,
        title: novel.title,
        slug: novel.slug,
        linkNguonCao: novel.linkNguonCao || novel.link_nguon_cao,
      });

      if (cached) {
        const matchedChapter =
          cached.chapters.find((ch) => ch.chapterNumber === currentChapterNum) ||
          (currentChapterNum <= 0 && cached.chapters.length > 0 ? cached.chapters[0] : null);

        setNovelData((prev) => ({
          ...(prev.slug === novel.slug ? prev : novel),
          stt: prev.stt ?? novel.stt ?? cached.sttKey,
          chapters: cached.chapters,
          chaptersLoaded: true,
          totalChapters: cached.chapters.length,
          latestChapter:
            cached.chapters.length > 0
              ? cached.chapters[cached.chapters.length - 1].title
              : prev.latestChapter,
        }));

        if (cached.chapters.length === 0) {
          setLiveChapterContent('');
          setEmptyNotice('Tiểu thuyết này hiện chưa có chương hoặc nội dung trong dữ liệu.');
        } else if (!matchedChapter || !String(matchedChapter.content || '').trim()) {
          setLiveChapterContent('');
          setEmptyNotice(`Chương ${currentChapterNum} hiện chưa có nội dung trong dữ liệu.`);
        } else {
          setLiveChapterContent(matchedChapter.content);
          setEmptyNotice(null);
        }

        setChapterError(null);
        setIsChapterContentLoading(false);
        return;
      }
    }

    setIsChapterContentLoading(true);
    setChapterError(null);
    setEmptyNotice(null);

    fetchLiveNovelChapter(novel.slug, currentChapterNum, novel, { forceRefresh })
      .then((res) => {
        if (isCancelled) return;
        if (!res) {
          setLiveChapterContent('');
          setEmptyNotice('Tiểu thuyết này hiện chưa có chương hoặc nội dung trong dữ liệu.');
          return;
        }

        setNovelData(res.novel);

        if (!res.foundNovel || !res.novel.chapters?.length) {
          setLiveChapterContent('');
          setEmptyNotice('Tiểu thuyết này hiện chưa có chương hoặc nội dung trong dữ liệu.');
          return;
        }

        if (!res.chapter || !String(res.chapter.content || '').trim()) {
          setLiveChapterContent('');
          setEmptyNotice(`Chương ${currentChapterNum} hiện chưa có nội dung trong dữ liệu.`);
          return;
        }

        setLiveChapterContent(res.chapter.content);
        setEmptyNotice(null);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error('[NovelReader] Failed to load remote novel chapter:', err);
        setLiveChapterContent('');
        setChapterError(`Không thể tải nội dung chương ${currentChapterNum}. Vui lòng thử lại.`);
      })
      .finally(() => {
        if (!isCancelled) setIsChapterContentLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [
    novel.id,
    novel.slug,
    novel.stt,
    novel.ten_truyen,
    novel.title,
    novel.linkNguonCao,
    novel.link_nguon_cao,
    currentChapterNum,
    reloadNonce,
  ]);

  const renderedChapterNodes = useMemo(
    () => renderSafeNovelHtml(liveChapterContent),
    [liveChapterContent]
  );

  const totalChaptersCount = chapters.length;
  const hasPrev = currentChapterIndex > 0;
  const hasNext = currentChapterIndex !== -1 && currentChapterIndex < chapters.length - 1;

  // Tự động ghi lượt xem về Google Sheet (GET no-cors, sessionStorage key: viewed_tieuthuyet_{stt})
  useEffect(() => {
    const targetStt = novelData?.stt || novel?.stt;
    if (targetStt !== undefined && targetStt !== null && String(targetStt).trim() !== '') {
      trackContentView('novel', novel?.slug || '', targetStt);
    }
  }, [novel?.slug, novel?.stt, novelData?.stt]);

  // Save reading progress to local storage & track read status
  useEffect(() => {
    saveNovelProgress(novelData.slug, currentChapterNum);
    saveRecentReading({
      slug: novelData.slug,
      type: 'novel',
      title: novelData.title,
      cover: novelData.cover,
      chapterNumber: currentChapterNum,
      chapterTitle: currentChapter?.title || `Chương ${currentChapterNum}`,
      totalChapters: totalChaptersCount,
    });
    markChapterAsRead(novelData.slug, currentChapterNum);
  }, [
    novelData.slug,
    currentChapterNum,
    novelData.title,
    novelData.cover,
    totalChaptersCount,
    currentChapter?.title,
  ]);

  // Dynamic SEO Title: "[Tên Truyện] - [Tên Chương] | BLSUB.top"
  useEffect(() => {
    if (novelData && novelData.title) {
      const chapLabel = currentChapter?.title || `Chương ${currentChapterNum}`;
      const pageTitle = `${novelData.title} - ${chapLabel} | BLSUB.top`;
      updateSEO({
        title: pageTitle,
        description: `Đọc online ${novelData.title} - ${chapLabel} bản dịch tiếng Việt mượt mà, chuẩn xác tại BLSUB.top.`,
        image: novelData.cover,
        type: 'article',
      });
    }
    return () => {
      resetDefaultSEO();
    };
  }, [novelData.title, novelData.cover, currentChapter?.title, currentChapterNum]);

  // Save settings when modified
  const updateSettings = (newSettings: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      saveReaderSettings(updated);
      return updated;
    });
  };

  // Scroll listener for reading progress & floating bar visibility
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
        setScrollProgress(progress);
      }

      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current + 35 && currentScrollY > 150) {
        setShowFloatingBar(false);
      } else if (currentScrollY < lastScrollY.current - 15 || currentScrollY < 100) {
        setShowFloatingBar(true);
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handlePrevChapter = () => {
    if (hasPrev) {
      const prevChap = chapters[currentChapterIndex - 1];
      handleSelectChapter(prevChap.chapterNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNextChapter = () => {
    if (hasNext) {
      const nextChap = chapters[currentChapterIndex + 1];
      handleSelectChapter(nextChap.chapterNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Keyboard shortcuts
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
  }, [hasPrev, hasNext, currentChapterIndex, chapters]);

  const handleBookmarkToggle = () => {
    const state = toggleNovelBookmark(novelData);
    setIsSaved(state);
    if (onBookmarkChanged) onBookmarkChanged();
  };

  const handleCopyFullStory = () => {
    const fullText = getMergedFullBookText(novelData);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fullText);
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 2500);
    }
  };

  const handleCopyPythonScript = () => {
    const script = generatePythonExecutionCode(novelData);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(script);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    }
  };

  // Theme styling classes
  const getThemeClasses = () => {
    switch (settings.theme) {
      case 'cosmic':
        return {
          bg: 'bg-[#050713]',
          text: 'text-[#e2e8f0]',
          panel: 'bg-[#0a0f28]/85 border-purple-500/20 text-[#e2e8f0]',
          header: 'bg-[#070b20]/90 border-purple-500/20 text-white',
          accent: 'text-cyan-400',
        };
      case 'dark':
        return {
          bg: 'bg-[#0c101d]',
          text: 'text-[#cbd5e1]',
          panel: 'bg-[#13192e] border-slate-700/40 text-[#cbd5e1]',
          header: 'bg-[#10162a]/95 border-slate-800 text-white',
          accent: 'text-violet-400',
        };
      case 'sepia':
        return {
          bg: 'bg-[#f7eedb]',
          text: 'text-[#2b1f13]',
          panel: 'bg-[#ebe0c8] border-[#d8c5a2] text-[#2b1f13]',
          header: 'bg-[#f3e7ce]/95 border-[#dbcbb0] text-[#2b1f13]',
          accent: 'text-amber-800',
        };
      case 'light':
        return {
          bg: 'bg-[#f8fafc]',
          text: 'text-[#0f172a]',
          panel: 'bg-[#ffffff] border-slate-200 text-[#0f172a]',
          header: 'bg-[#ffffff]/95 border-slate-200 text-[#0f172a]',
          accent: 'text-purple-600',
        };
    }
  };

  const themeClasses = getThemeClasses();

  // Font family classes
  const getFontFamilyStyle = () => {
    switch (settings.fontFamily) {
      case 'serif':
        return { fontFamily: '"Merriweather", Georgia, Cambria, "Times New Roman", serif' };
      case 'sans':
        return { fontFamily: '"Poppins", "Be Vietnam Pro", system-ui, -apple-system, sans-serif' };
      case 'mono':
        return { fontFamily: 'Consolas, Monaco, "Courier New", monospace' };
    }
  };

  // Max width classes
  const getMaxWidthClass = () => {
    switch (settings.maxWidth) {
      case 'narrow':
        return 'max-w-[650px]';
      case 'medium':
        return 'max-w-[820px]';
      case 'wide':
        return 'max-w-[1040px]';
    }
  };

  return (
    <div className={`min-h-screen ${themeClasses.bg} ${themeClasses.text} transition-colors duration-300 pb-24 pt-20 relative select-text`}>
      {/* Top Sticky Progress Indicator */}
      <div className="fixed top-0 left-0 w-full h-1 bg-purple-950/40 z-[1050]">
        <div
          className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Top Header Bar */}
      <header className={`fixed top-1 left-0 right-0 z-[1040] ${themeClasses.header} backdrop-blur-xl border-b px-4 py-2.5 flex items-center justify-between shadow-xl`}>
        <div className="flex items-center gap-2.5 truncate max-w-[55%] sm:max-w-[65%]">
          <button
            onClick={handleGoBack}
            className="p-1.5 rounded-xl border border-current/20 hover:bg-black/10 transition-all cursor-pointer shrink-0"
            title="Quay lại"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="truncate">
            <h1 className="text-xs sm:text-sm font-bold truncate">
              {novelData.title}
            </h1>
            <p className="text-[11px] opacity-80 truncate">
              {currentChapter?.title || `Chương ${currentChapterNum}`}
            </p>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Code Execution / Full Story Export button */}
          <button
            onClick={() => setIsCodeModalOpen(true)}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-purple-950/80 border border-purple-500/40 text-cyan-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            title="Bộ gộp Full Story Python"
          >
            <Code2 className="w-4 h-4 text-pink-400" />
            <span className="hidden md:inline">Gộp 30 Chương</span>
          </button>

          {/* Bookmark */}
          <button
            onClick={handleBookmarkToggle}
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isSaved
                ? 'bg-rose-600 border-rose-400 text-white shadow-md'
                : 'border-current/20 hover:bg-black/10'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{isSaved ? 'Đã lưu' : 'Lưu'}</span>
          </button>

          {/* Reader Settings button */}
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-current/20 hover:bg-black/10 transition-all cursor-pointer flex items-center gap-1 text-xs font-bold ${
              isSettingsOpen ? 'bg-purple-950/90 text-cyan-300' : ''
            }`}
            title="Cài đặt giao diện đọc"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Hiển Thị</span>
          </button>

          {/* Table of contents button */}
          <button
            onClick={() => setIsChapterDrawerOpen(true)}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 text-white border border-pink-400/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
          >
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">Mục Lục</span>
          </button>
        </div>
      </header>

      {/* Reader Settings Flyout Panel */}
      {isSettingsOpen && (
        <div className="fixed top-14 right-4 z-[1050] w-80 bg-[#080d24]/95 text-slate-200 border border-purple-500/40 rounded-2xl p-4 shadow-2xl backdrop-blur-2xl animate-fade-in space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
            <span className="font-bold text-sm text-white flex items-center gap-1.5">
              <Type className="w-4 h-4 text-cyan-400" /> Tùy Chỉnh E-Reader
            </span>
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="p-1 rounded-lg hover:bg-purple-900 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Font Size */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span>Cỡ chữ</span>
              <span className="text-cyan-300 font-bold">{settings.fontSize}px</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateSettings({ fontSize: Math.max(14, settings.fontSize - 1) })}
                className="w-8 h-8 rounded-lg bg-purple-950 hover:bg-purple-900 border border-purple-500/30 flex items-center justify-center text-xs font-bold cursor-pointer"
                title="Giảm cỡ chữ"
              >
                A-
              </button>
              <input
                type="range"
                min="14"
                max="30"
                value={settings.fontSize}
                onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
                className="flex-1 accent-cyan-400 cursor-pointer"
              />
              <button
                onClick={() => updateSettings({ fontSize: Math.min(30, settings.fontSize + 1) })}
                className="w-8 h-8 rounded-lg bg-purple-950 hover:bg-purple-900 border border-purple-500/30 flex items-center justify-center text-xs font-bold cursor-pointer"
                title="Tăng cỡ chữ"
              >
                A+
              </button>
            </div>
            {/* Quick Size Presets */}
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {[15, 18, 22, 26].map((sz) => (
                <button
                  key={sz}
                  onClick={() => updateSettings({ fontSize: sz })}
                  className={`py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer border ${
                    settings.fontSize === sz
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400'
                      : 'bg-purple-950/40 text-slate-400 border-purple-500/20 hover:text-white'
                  }`}
                >
                  {sz}px
                </button>
              ))}
            </div>
          </div>

          {/* Line Height (Giãn dòng) */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span>Giãn dòng</span>
              <span className="text-cyan-300 font-bold">{settings.lineHeight || 1.8}x</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { val: 1.5, label: '1.5 Gọn' },
                { val: 1.8, label: '1.8 Chuẩn' },
                { val: 2.2, label: '2.2 Thoáng' },
              ].map((lh) => (
                <button
                  key={lh.val}
                  onClick={() => updateSettings({ lineHeight: lh.val })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                    settings.lineHeight === lh.val
                      ? 'bg-cyan-600 text-white border-cyan-400 shadow-md'
                      : 'bg-purple-950/60 hover:bg-purple-900 text-slate-300 border-purple-500/20'
                  }`}
                >
                  {lh.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Family */}
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">Kiểu chữ</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['serif', 'sans', 'mono'] as ReaderFont[]).map((f) => (
                <button
                  key={f}
                  onClick={() => updateSettings({ fontFamily: f })}
                  className={`py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer border ${
                    settings.fontFamily === f
                      ? 'bg-cyan-600 text-white border-cyan-400 shadow-md'
                      : 'bg-purple-950/60 hover:bg-purple-900 text-slate-300 border-purple-500/20'
                  }`}
                >
                  {f === 'serif' ? 'Serif' : f === 'sans' ? 'Sans' : 'Mono'}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Reading Themes + Cosmic */}
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">Màu nền đọc sách</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all cursor-pointer bg-[#0c101d] text-slate-200 ${
                  settings.theme === 'dark' ? 'border-violet-400 ring-2 ring-violet-500/40' : 'border-slate-700'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-violet-400" />
                <div className="text-left">
                  <span className="block leading-none">Nền Tối</span>
                  <span className="text-[9.5px] text-slate-400 font-normal">Ban đêm</span>
                </div>
              </button>

              <button
                onClick={() => updateSettings({ theme: 'light' })}
                className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all cursor-pointer bg-[#f8fafc] text-slate-900 ${
                  settings.theme === 'light' ? 'border-purple-600 ring-2 ring-purple-500/40' : 'border-slate-300'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <div className="text-left">
                  <span className="block leading-none">Nền Sáng</span>
                  <span className="text-[9.5px] text-slate-600 font-normal">Ban ngày</span>
                </div>
              </button>

              <button
                onClick={() => updateSettings({ theme: 'sepia' })}
                className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all cursor-pointer bg-[#f7eedb] text-[#2b1f13] ${
                  settings.theme === 'sepia' ? 'border-amber-600 ring-2 ring-amber-500/50' : 'border-[#dbcab0]'
                }`}
              >
                <Coffee className="w-3.5 h-3.5 text-amber-800" />
                <div className="text-left">
                  <span className="block leading-none">Vàng Kem</span>
                  <span className="text-[9.5px] text-[#5e4b38] font-normal">Bảo vệ mắt</span>
                </div>
              </button>

              <button
                onClick={() => updateSettings({ theme: 'cosmic' })}
                className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all cursor-pointer bg-[#050713] text-cyan-300 ${
                  settings.theme === 'cosmic' ? 'border-cyan-400 ring-2 ring-cyan-500/40' : 'border-purple-500/30'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                <div className="text-left">
                  <span className="block leading-none">Vũ Trụ</span>
                  <span className="text-[9.5px] text-slate-400 font-normal">Huyền bí</span>
                </div>
              </button>
            </div>
          </div>

          {/* Width */}
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">Độ rộng trang</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['narrow', 'medium', 'wide'] as const).map((w) => (
                <button
                  key={w}
                  onClick={() => updateSettings({ maxWidth: w })}
                  className={`py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer border ${
                    settings.maxWidth === w
                      ? 'bg-purple-600 text-white border-purple-400'
                      : 'bg-purple-950/60 hover:bg-purple-900 text-slate-300 border-purple-500/20'
                  }`}
                >
                  {w === 'narrow' ? 'Hẹp' : w === 'medium' ? 'Vừa' : 'Rộng'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main E-Reader Text Content */}
      <main className={`w-full ${getMaxWidthClass()} mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-300`}>
        {/* Chapter Header Box */}
        <div className={`p-6 sm:p-8 rounded-3xl mb-8 border ${themeClasses.panel} shadow-xl text-center space-y-2`}>
          <span className="text-[11px] uppercase tracking-widest font-mono font-bold opacity-75">
            {novelData.author} • {novelData.title}
          </span>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-semibold">
            {currentChapter?.title || `Chương ${currentChapterNum}`}
          </h2>
          <div className="flex items-center justify-center gap-3 text-xs opacity-70 pt-1">
            <span>
              {currentChapter?.words
                ? `${currentChapter.words.toLocaleString('vi-VN')} chữ`
                : isChapterContentLoading
                ? 'Đang tải...'
                : 'Chưa có nội dung'}
            </span>
            <span>•</span>
            <span>
              Chương {currentChapterNum}/{totalChaptersCount}
            </span>
          </div>
        </div>

        {/* Chapter Content (Sanitized HTML rendered cleanly in sync with Light/Dark/Sepia/Cosmic themes) */}
        {isChapterContentLoading ? (
          <div className={`p-6 sm:p-8 rounded-3xl border ${themeClasses.panel} space-y-6 my-4`}>
            <div className="flex items-center justify-center gap-2.5 text-sm font-medium opacity-85">
              <Loader2 className={`w-5 h-5 animate-spin ${themeClasses.accent}`} />
              <span>Đang tải nội dung chương mới nhất...</span>
            </div>
            <div className="space-y-4 animate-pulse opacity-40">
              <div className="space-y-2.5">
                <div className="h-4 bg-current/20 rounded w-full" />
                <div className="h-4 bg-current/20 rounded w-11/12" />
                <div className="h-4 bg-current/20 rounded w-full" />
                <div className="h-4 bg-current/15 rounded w-4/5" />
              </div>
              <div className="space-y-2.5 pt-2">
                <div className="h-4 bg-current/20 rounded w-full" />
                <div className="h-4 bg-current/20 rounded w-5/6" />
                <div className="h-4 bg-current/15 rounded w-full" />
                <div className="h-4 bg-current/20 rounded w-3/4" />
              </div>
              <div className="space-y-2.5 pt-2">
                <div className="h-4 bg-current/20 rounded w-full" />
                <div className="h-4 bg-current/20 rounded w-10/12" />
                <div className="h-4 bg-current/15 rounded w-full" />
              </div>
            </div>
          </div>
        ) : chapterError ? (
          <div className={`p-8 rounded-3xl border ${themeClasses.panel} text-center space-y-4 my-8`}>
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-500">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="text-sm sm:text-base font-semibold max-w-md mx-auto">
              {chapterError}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                onClick={() => setReloadNonce((n) => n + 1)}
                className="px-4 py-2 rounded-xl border border-current/25 hover:bg-black/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Thử lại
              </button>
              <button
                onClick={handleGoBack}
                className="px-4 py-2 rounded-xl border border-current/20 opacity-85 hover:opacity-100 text-xs font-bold cursor-pointer transition-all"
              >
                Quay lại chi tiết
              </button>
            </div>
          </div>
        ) : emptyNotice || renderedChapterNodes.length === 0 ? (
          <div className={`p-8 sm:p-10 rounded-3xl border ${themeClasses.panel} text-center space-y-4 my-8`}>
            <div className="w-12 h-12 rounded-full border border-current/20 flex items-center justify-center mx-auto opacity-80">
              <BookOpen className={`w-6 h-6 ${themeClasses.accent}`} />
            </div>
            <p className="text-sm sm:text-base font-semibold max-w-md mx-auto">
              {emptyNotice || `Chương ${currentChapterNum} hiện chưa có nội dung trong dữ liệu.`}
            </p>
            <p className="text-xs opacity-70 max-w-sm mx-auto">
              Nội dung chương sẽ tự động hiển thị ngay khi được cập nhật.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                onClick={() => setReloadNonce((n) => n + 1)}
                className="px-4 py-2 rounded-xl border border-current/25 hover:bg-black/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Tải lại
              </button>
              <button
                onClick={handleGoBack}
                className="px-4 py-2 rounded-xl border border-current/20 opacity-85 hover:opacity-100 text-xs font-bold cursor-pointer transition-all"
              >
                Quay lại chi tiết
              </button>
            </div>
          </div>
        ) : (
          <article
            style={{
              ...getFontFamilyStyle(),
              fontSize: `${settings.fontSize || 18}px`,
              lineHeight: settings.lineHeight || 1.8,
            }}
            className="px-1 sm:px-2 text-justify break-words antialiased transition-all tracking-normal"
          >
            {renderedChapterNodes}
          </article>
        )}

        {/* End of Chapter Navigation Box */}
        <div className={`mt-12 px-3 py-5 sm:p-8 rounded-3xl border ${themeClasses.panel} shadow-2xl text-center space-y-4`}>
          <p className="text-xs uppercase tracking-widest font-bold opacity-75">
            HẾT CHƯƠNG {currentChapterNum} TRÊN TỔNG SỐ {totalChaptersCount} CHƯƠNG
          </p>

          <div className="flex flex-nowrap items-stretch justify-center gap-1.5 sm:gap-3 pt-2">
            <button
              onClick={handlePrevChapter}
              disabled={!hasPrev}
              className={`px-2 sm:px-5 py-2.5 rounded-xl text-[10.5px] sm:text-sm font-bold flex items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap transition-all cursor-pointer border ${
                hasPrev
                  ? 'bg-purple-950/70 hover:bg-purple-900 border-purple-500/40 text-white'
                  : 'opacity-40 border-current/20 cursor-not-allowed'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Chương trước
            </button>

            <button
              type="button"
              onClick={handleGoBack}
              className="px-2.5 sm:px-5 py-2.5 rounded-xl text-[10.5px] sm:text-sm font-bold flex items-center justify-center whitespace-nowrap transition-all cursor-pointer bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-200 hover:text-white shadow-md"
            >
              Chi tiết
            </button>

            <button
              onClick={handleNextChapter}
              disabled={!hasNext}
              className={`px-2 sm:px-6 py-2.5 rounded-xl text-[10.5px] sm:text-sm font-black flex items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap transition-all shadow-lg cursor-pointer ${
                hasNext
                  ? 'btn-dammy text-white hover:scale-105 shadow-pink-900/50'
                  : 'opacity-40 border-current/20 cursor-not-allowed'
              }`}
            >
              Chương tiếp theo <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Khu vực Bình luận riêng theo từng chương tiểu thuyết */}
        <div className="mt-6">
          <CommentSection
            contentType="novel"
            itemSlug={novelData.slug || novel.slug}
            chapterSlug={buildChapterSlug(currentChapterNum, currentChapter?.title)}
            episodeLabel={currentChapter?.title || `Chương ${currentChapterNum}`}
          />
        </div>
      </main>

      {/* Bottom Floating Navigation Bar */}
      <div
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[1040] transition-all duration-300 ${
          showFloatingBar ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-1.5 bg-[#080d26]/95 backdrop-blur-2xl px-3.5 py-2 rounded-2xl border border-purple-500/40 shadow-2xl text-slate-200">
          {/* Nút quay lại chi tiết */}
          <button
            onClick={handleGoBack}
            title="Trở về chi tiết truyện"
            className="p-2 rounded-xl bg-purple-950/70 hover:bg-purple-900 border border-purple-500/30 text-cyan-300 hover:text-white transition-all cursor-pointer shrink-0 flex items-center gap-1 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden md:inline">Chi tiết</span>
          </button>

          {/* Divider */}
          <div className="w-[1px] h-5 bg-purple-500/20 mx-0.5" />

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

          {/* Nút mở nhanh Mục lục Chương */}
          <button
            onClick={() => setIsChapterDrawerOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-900 border border-purple-500/30 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <List className="w-3.5 h-3.5 text-pink-400" />
            <span>Ch. {currentChapterNum}/{totalChaptersCount}</span>
          </button>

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
          <div className="w-[1px] h-5 bg-purple-500/20 mx-0.5" />

          {/* Nút Tùy chỉnh đọc sách (Cỡ chữ, nền, font) */}
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            title="Tùy chỉnh cỡ chữ, nền & giãn dòng"
            className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
              isSettingsOpen
                ? 'bg-cyan-600 text-white border border-cyan-400'
                : 'hover:bg-purple-950/70 text-slate-300 hover:text-cyan-300 border border-transparent hover:border-purple-500/20'
            }`}
          >
            <Type className="w-4 h-4" />
          </button>

          {/* Nút cuộn nhanh lên đầu trang */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            title="Lên đầu trang"
            className="p-2 rounded-xl hover:bg-purple-950/70 text-slate-300 hover:text-pink-300 border border-transparent hover:border-purple-500/20 transition-all cursor-pointer shrink-0"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chapters Table of Contents Drawer */}
      {isChapterDrawerOpen && (
        <div className="fixed inset-0 z-[1100] bg-black/80 backdrop-blur-md flex justify-end animate-fade-in">
          <div className="w-full max-w-sm bg-[#080d24] border-l border-purple-500/30 h-full flex flex-col shadow-2xl text-slate-200">
            {/* Drawer Header */}
            <div className="p-4 border-b border-purple-500/20 flex items-center justify-between bg-[#0a0f2c]">
              <div>
                <h3 className="font-bold text-white text-base">Mục Lục ({totalChaptersCount} chương)</h3>
                <p className="text-xs text-pink-300">{novelData.title}</p>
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
              {chapters.length === 0 ? (
                <div className="py-10 px-4 text-center text-xs text-slate-400 space-y-2">
                  <BookOpen className="w-6 h-6 mx-auto text-pink-400/70" />
                  <p>Chưa có chương nào trong dữ liệu.</p>
                </div>
              ) : (
                chapters.map((ch) => {
                  const isCurrent = ch.chapterNumber === currentChapterNum;
                  const isRead = isChapterRead(novelData.slug, ch.chapterNumber);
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
                          ? 'bg-pink-950/80 border border-pink-500/60 text-pink-300 font-bold shadow-md'
                          : isRead
                          ? 'bg-[#0a0f28]/40 hover:bg-purple-950/50 border border-purple-500/10 text-slate-400'
                          : 'bg-[#0a0f28]/80 hover:bg-purple-950/50 border border-purple-500/20 text-slate-200'
                      }`}
                    >
                      <div className="truncate mr-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold block truncate">{ch.title}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-slate-500">
                            {ch.words > 0 ? `${ch.words.toLocaleString('vi-VN')} chữ` : 'Chưa có nội dung'}
                          </span>
                          {isRead && !isCurrent && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 font-medium">
                              Đã đọc
                            </span>
                          )}
                          {isCurrent && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-pink-950/80 border border-pink-500/40 text-pink-300 font-medium">
                              Đang đọc
                            </span>
                          )}
                        </div>
                      </div>
                      {isCurrent && <Check className="w-4 h-4 text-pink-400 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Python Code Execution & Full Story Modal */}
      {isCodeModalOpen && (
        <div className="fixed inset-0 z-[1100] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-[#080d26] border border-cyan-500/40 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-purple-500/25 bg-[#0a1030] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-400">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base sm:text-lg">
                    Code Execution (Python): full_story &amp; Gộp 30 Chương
                  </h3>
                  <p className="text-xs text-cyan-300">
                    Phân tích sâu từ đa nguồn, chia 30 chương, mỗi chương 1000 chữ
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCodeModalOpen(false)}
                className="p-2 rounded-xl hover:bg-purple-950 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 font-sans text-xs sm:text-sm">
              <div className="bg-[#050713] p-3.5 rounded-2xl border border-purple-500/20 text-slate-300 space-y-2">
                <p className="text-cyan-300 font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-pink-400" /> Kỹ thuật lưu trữ Code Execution:
                </p>
                <p className="text-slate-400 leading-relaxed text-xs">
                  Sử dụng cấu trúc danh sách Python <code className="text-pink-400 bg-purple-950/60 px-1 py-0.5 rounded">full_story = []</code> để nạp lần lượt 30 chương truyện (ngôi thứ nhất &quot;Tôi&quot;, văn phong mạng Trung Quốc). Hệ thống đã tự động gộp tất cả thành một tài liệu duy nhất chuẩn bị sẵn sàng để bạn copy toàn bộ hoặc sao chép mã nguồn Python!
                </p>
              </div>

              {/* Code Snippet Box */}
              <div className="bg-[#03040c] rounded-2xl p-4 border border-cyan-500/30 font-mono text-[11px] sm:text-xs text-cyan-200 overflow-x-auto max-h-56">
                <pre>{generatePythonExecutionCode(novelData).slice(0, 1000)}... (Đã nạp {totalChaptersCount} chương)</pre>
              </div>

              {/* Stats overview */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/20">
                  <span className="text-[10px] text-slate-400 block">Tổng số chương</span>
                  <strong className="text-cyan-300 text-sm">{totalChaptersCount} Chương</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/20">
                  <span className="text-[10px] text-slate-400 block">Dung lượng chữ</span>
                  <strong className="text-pink-300 text-sm">{novelData.wordCount}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/20">
                  <span className="text-[10px] text-slate-400 block">Ngôi kể</span>
                  <strong className="text-amber-300 text-sm">Ngôi thứ nhất (&quot;Tôi&quot;)</strong>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 sm:p-5 border-t border-purple-500/25 bg-[#0a1030] flex flex-wrap items-center justify-end gap-2.5">
              <button
                onClick={handleCopyPythonScript}
                className="px-4 py-2 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-500/30 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                {copiedScript ? <Check className="w-4 h-4 text-green-400" /> : <Code2 className="w-4 h-4" />}
                <span>{copiedScript ? 'Đã copy Script Python!' : 'Copy Script Python'}</span>
              </button>

              <button
                onClick={handleCopyFullStory}
                className="px-5 py-2.5 rounded-xl btn-dammy text-white text-xs sm:text-sm font-black shadow-lg shadow-violet-900/50 flex items-center gap-1.5 cursor-pointer"
              >
                {copiedFull ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedFull ? 'ĐÃ COPY TRỌN BỘ 30 CHƯƠNG!' : 'Sao Chép Toàn Bộ Truyện (30 Chương)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
