import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
  Settings,
  Maximize,
  Minimize,
  PictureInPicture2,
  Check,
  AlertTriangle,
  RefreshCw,
  Server,
} from 'lucide-react';
import { EpisodeItem } from '../types/movie';

declare global {
  interface Window {
    Artplayer?: any;
    art?: any;
  }
}

interface MoviePlayerProps {
  serverIndex: number; // 0: Server 1 (X), 1: Server 2 (Rumble), 2: Server 3 (Telegram), 3: Server 4 (OK.ru), 4: Server 5 (DoodStream)
  episode: EpisodeItem | undefined;
  episodeIndex?: number;
  movieTitle: string;
  defaultPoster?: string;
  onSelectServer?: (index: number) => void;
  availableServers?: { s0: boolean; s1: boolean; s2: boolean; s3?: boolean; s4?: boolean };
}

const SERVER1_CACHE_TTL_MS = 20 * 60 * 1000; // 20 phút

interface Server1CacheEntry {
  url: string;
  poster: string;
  time: number;
}

const server1StreamCache = new Map<string, Server1CacheEntry>();

/**
 * Chuẩn hóa Stream ID: Lấy giá trị chuỗi (hỗ trợ cả item.url lẫn item.title / embed)
 */
export function extractStreamId(urlOrId: string, titleFallback?: string): string {
  const rawUrl = String(urlOrId || '').trim();
  const rawTitle = String(titleFallback || '').trim();

  // Thử match tham số ?id=... hoặc &id=...
  const matchParam = rawUrl.match(/[?&]id=(\d+)/i);
  if (matchParam && matchParam[1]) return matchParam[1];

  // Thử match đường dẫn /status/ hoặc /statuses/
  const matchStatus = rawUrl.match(/\/status(?:es)?\/(\d+)/i);
  if (matchStatus && matchStatus[1]) return matchStatus[1];

  // Ưu tiên match dãy 10-30 chữ số từ URL
  const matchUrl = rawUrl.match(/\d{10,30}/)?.[0];
  if (matchUrl) return matchUrl;

  // Nếu URL không có hoặc rỗng, thử match từ Title
  const matchTitle = rawTitle.match(/\d{10,30}/)?.[0];
  if (matchTitle) return matchTitle;

  // Nếu chỉ toàn số >= 8 ký tự
  const digitsOnly = rawUrl.replace(/\D/g, '');
  if (digitsOnly.length >= 8) return digitsOnly;

  return rawUrl || rawTitle;
}

// Alias for backward compatibility
export const extractTweetId = extractStreamId;

/**
 * Hàm nhận diện và chuẩn hóa link nhúng (Embed URL) dùng chung cho tất cả Server.
 * - Hỗ trợ tách src khi người dùng dán cả thẻ <iframe ... src="...">.
 * - Chuẩn hóa YouTube (watch, youtu.be, shorts, embed) -> https://www.youtube.com/embed/{id}?rel=0&modestbranding=1
 * - Nhận diện sẵn các link embed phổ biến (OK.ru, DoodStream, Dailymotion, Vimeo, /embed/, /e/).
 * - Trả về null nếu không phải link embed (vd: ID/link X/Twitter, HF Space /stream/..., .mp4, .m3u8).
 */
export function normalizeEmbedUrl(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  let candidate = rawUrl.trim();
  if (!candidate) return null;

  let extractedFromIframe = false;

  // Nếu người dùng dán cả thẻ <iframe ... src="...">, tách lấy giá trị src
  if (/<iframe\b/i.test(candidate)) {
    const srcMatch =
      candidate.match(/\bsrc\s*=\s*"([^"]+)"/i) ||
      candidate.match(/\bsrc\s*=\s*'([^']+)'/i) ||
      candidate.match(/\bsrc\s*=\s*([^\s>]+)/i);
    if (!srcMatch || !srcMatch[1]) return null;
    candidate = srcMatch[1].replace(/&amp;/gi, '&').trim();
    extractedFromIframe = true;
  }

  // Hỗ trợ URL dạng protocol-relative: //ok.ru/... -> https://ok.ru/...
  if (candidate.startsWith('//')) {
    candidate = `https:${candidate}`;
  }

  // Chỉ chấp nhận http:// hoặc https:// (chặn javascript:, data:, chuỗi ID thuần...)
  if (!/^https?:\/\//i.test(candidate)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname;
  const lowerPath = pathname.toLowerCase();

  // Loại trừ link media trực tiếp (.mp4, .m3u8, .webm, ...) và HF Space /stream/...
  if (
    /\.(mp4|m3u8|webm|mkv|mov|ts)(\?|$)/i.test(lowerPath) ||
    (host.includes('hf.space') && lowerPath.includes('/stream/'))
  ) {
    return null;
  }

  // Loại trừ link X / Twitter (xử lý qua Cloudflare Worker + ArtPlayer)
  if (
    host === 'x.com' ||
    host.endsWith('.x.com') ||
    host === 'twitter.com' ||
    host.endsWith('.twitter.com') ||
    host.endsWith('.twimg.com')
  ) {
    return null;
  }

  // 1. YouTube: watch?v=, youtu.be/, shorts/, embed/, live/
  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com')
  ) {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (lowerPath.startsWith('/watch')) {
      videoId = parsed.searchParams.get('v') || '';
    } else if (lowerPath.startsWith('/shorts/')) {
      videoId = pathname.split('/shorts/')[1]?.split('/')[0] || '';
    } else if (lowerPath.startsWith('/embed/')) {
      videoId = pathname.split('/embed/')[1]?.split('/')[0] || '';
    } else if (lowerPath.startsWith('/live/')) {
      videoId = pathname.split('/live/')[1]?.split('/')[0] || '';
    }

    const cleanVideoId = videoId.replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleanVideoId) {
      return `https://www.youtube.com/embed/${cleanVideoId}?rel=0&modestbranding=1`;
    }
  }

  // 2. OK.ru: videoembed/ hoặc video/
  if (host === 'ok.ru' || host.endsWith('.ok.ru') || host === 'odnoklassniki.ru' || host.endsWith('.odnoklassniki.ru')) {
    if (lowerPath.includes('/videoembed/')) {
      return parsed.toString();
    }
    const okMatch = pathname.match(/\/video\/(\d+)/i);
    if (okMatch && okMatch[1]) {
      return `https://ok.ru/videoembed/${okMatch[1]}`;
    }
  }

  // 3. Dailymotion: geo.dailymotion.com/player.html, dailymotion.com/embed/video/, /video/, dai.ly/
  if (host === 'geo.dailymotion.com' && lowerPath.includes('/player.html')) {
    return parsed.toString();
  }
  if (host === 'dai.ly') {
    const dmId = pathname.replace(/^\/+/, '').split('/')[0];
    if (dmId) return `https://www.dailymotion.com/embed/video/${dmId}`;
  }
  if (host === 'dailymotion.com' || host.endsWith('.dailymotion.com')) {
    if (lowerPath.includes('/embed/')) {
      return parsed.toString();
    }
    const dmMatch = pathname.match(/\/video\/([a-zA-Z0-9]+)/i);
    if (dmMatch && dmMatch[1]) {
      return `https://www.dailymotion.com/embed/video/${dmMatch[1]}`;
    }
  }

  // 4. Vimeo: player.vimeo.com/video/ hoặc vimeo.com/<id>
  if (host === 'player.vimeo.com' && lowerPath.includes('/video/')) {
    return parsed.toString();
  }
  if (host === 'vimeo.com' || host === 'www.vimeo.com') {
    const vimeoMatch = pathname.match(/^\/(\d+)/);
    if (vimeoMatch && vimeoMatch[1]) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
  }

  // 5. DoodStream & các domain mirror phổ biến (/e/... hoặc /d/...)
  const isDoodHost =
    /(?:^|\.)(doodstream|dood|d000d|d0000d|ds2play|doods|do0od|myvidplay|doodcdn|vidply)\.[a-z]+$/i.test(host);
  if (isDoodHost) {
    if (lowerPath.startsWith('/d/')) {
      parsed.pathname = pathname.replace(/^\/d\//i, '/e/');
      return parsed.toString();
    }
    if (lowerPath.startsWith('/e/')) {
      return parsed.toString();
    }
  }

  // 6. Các URL embed chuẩn khác chứa /embed/, /videoembed/, /e/ hoặc được dán nguyên thẻ <iframe>
  if (
    lowerPath.includes('/embed/') ||
    lowerPath.includes('/videoembed/') ||
    /(^|\/)e\/[^/]+/i.test(lowerPath) ||
    extractedFromIframe
  ) {
    return parsed.toString();
  }

  return null;
}

/**
 * Formats Dailymotion embed source (kept for backward compatibility)
 */
export function getDailymotionEmbedSrc(urlOrId: string): string {
  if (!urlOrId) return '';
  const clean = urlOrId.trim();

  if (clean.includes('dailymotion.com/embed/video/')) {
    return clean;
  }
  if (clean.includes('dai.ly/')) {
    const id = clean.split('dai.ly/')[1]?.split('?')[0]?.split('/')[0];
    return `https://www.dailymotion.com/embed/video/${id}`;
  }
  if (clean.includes('dailymotion.com/video/')) {
    const id = clean.split('dailymotion.com/video/')[1]?.split('?')[0]?.split('/')[0];
    return `https://www.dailymotion.com/embed/video/${id}`;
  }
  return `https://www.dailymotion.com/embed/video/${clean}`;
}

/**
 * Formats OK.ru embed source (supports iframe tag, full URL, or bare OK.ru video ID)
 */
export function getOkruEmbedSrc(urlOrId: string): string {
  if (!urlOrId) return '';
  const normalized = normalizeEmbedUrl(urlOrId);
  if (normalized) return normalized;

  const clean = urlOrId.trim();
  if (clean.includes('ok.ru/videoembed/')) {
    if (clean.startsWith('http')) return clean;
    if (clean.startsWith('//')) return `https:${clean}`;
    return `https://${clean}`;
  }
  if (clean.includes('ok.ru/video/')) {
    const id = clean.split('ok.ru/video/')[1]?.split('?')[0]?.split('/')[0];
    return `https://ok.ru/videoembed/${id}`;
  }
  if (/^\d+$/.test(clean)) {
    return `https://ok.ru/videoembed/${clean}`;
  }
  return '';
}

/**
 * Formats DoodStream embed source (supports iframe tag, full URL, /d/ or /e/ links)
 */
export function getDoodstreamEmbedSrc(urlOrId: string): string {
  if (!urlOrId) return '';
  const normalized = normalizeEmbedUrl(urlOrId);
  if (normalized) return normalized;

  const clean = urlOrId.trim();
  if (/^https?:\/\//i.test(clean)) {
    return clean.replace(/\/d\//i, '/e/');
  }
  if (clean.startsWith('//')) {
    return `https:${clean}`.replace(/\/d\//i, '/e/');
  }
  return '';
}

/**
 * Formats Rumble embed source (supports iframe tag and https://rumble.com/embed/... URLs)
 */
export function getRumbleEmbedSrc(urlOrId: string): string {
  if (!urlOrId) return '';
  const normalized = normalizeEmbedUrl(urlOrId);
  if (normalized) return normalized;

  const clean = urlOrId.trim();
  const candidate = clean.startsWith('//') ? `https:${clean}` : clean;
  if (!/^https?:\/\//i.test(candidate)) {
    return '';
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Nút Tua lùi 10s (Icon vòng cung 10)
 */
export const Replay10Icon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Vòng cung ngược chiều kim đồng hồ có mũi tên */}
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <text
      x="12"
      y="15.2"
      textAnchor="middle"
      fontSize="7.5"
      fontFamily="system-ui, -apple-system, sans-serif"
      fontWeight="bold"
      fill="currentColor"
      stroke="none"
    >
      10
    </text>
  </svg>
);

/**
 * Nút Tua tới 10s (Icon vòng cung 10)
 */
export const Forward10Icon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Vòng cung thuận chiều kim đồng hồ có mũi tên */}
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <text
      x="12"
      y="15.2"
      textAnchor="middle"
      fontSize="7.5"
      fontFamily="system-ui, -apple-system, sans-serif"
      fontWeight="bold"
      fill="currentColor"
      stroke="none"
    >
      10
    </text>
  </svg>
);

/**
 * Định dạng thời gian video: mm:ss hoặc hh:mm:ss (ví dụ: 00:35 / 50:43)
 */
export function formatPlayerTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => (n < 10 ? '0' + n : String(n));
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Đảm bảo thư viện ArtPlayer được nạp sẵn sàng từ CDN
 */
function ensureArtplayer(): Promise<any> {
  if (typeof window !== 'undefined' && window.Artplayer) {
    return Promise.resolve(window.Artplayer);
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src*="artplayer"]') as HTMLScriptElement | null;
    if (existing) {
      if (window.Artplayer) {
        resolve(window.Artplayer);
        return;
      }
      let elapsed = 0;
      const timer = setInterval(() => {
        elapsed += 50;
        if (window.Artplayer) {
          clearInterval(timer);
          resolve(window.Artplayer);
        } else if (elapsed > 4000) {
          clearInterval(timer);
          reject(new Error('Artplayer load timeout'));
        }
      }, 50);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/artplayer/dist/artplayer.js';
    script.async = true;
    script.onload = () => {
      if (window.Artplayer) {
        resolve(window.Artplayer);
      } else {
        reject(new Error('Artplayer not found'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load Artplayer script'));
    document.head.appendChild(script);
  });
}

export const MoviePlayer: React.FC<MoviePlayerProps> = ({
  serverIndex,
  episode,
  episodeIndex,
  movieTitle,
  defaultPoster = '',
  onSelectServer,
  availableServers = { s0: true, s1: false, s2: false, s3: false, s4: false },
}) => {
  // Trạng thái tải video
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Trạng thái thanh điều khiển & tự động ẩn (Auto-Hide Controls)
  const [showControls, setShowControls] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [buffered, setBuffered] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [splashIcon, setSplashIcon] = useState<'play' | 'pause' | null>(null);

  // Trạng thái hover trên thanh tiến trình (Timeline)
  const [hoverPercent, setHoverPercent] = useState<number>(0);
  const [hoverTime, setHoverTime] = useState<number | null>(null);

  const episodeUrl = (episode?.url || episode?.embed || (episode as any)?.link || '').trim();
  const episodeName = String(
    episode?.title ?? episode?.Title ?? episode?.name ?? ''
  ).trim();
  const episodeKey =
    episodeName.toLowerCase() || (episodeIndex !== undefined ? String(episodeIndex) : episode?.slug || '');

  // Nhận diện link nhúng dùng chung (YouTube, OK.ru, DoodStream, Dailymotion, Vimeo, <iframe>...)
  const normalizedEmbedUrl = useMemo(() => normalizeEmbedUrl(episodeUrl), [episodeUrl]);
  const isDirectArtPlayerMode = (serverIndex === 0 || serverIndex === 2) && !normalizedEmbedUrl;

  const rumbleEmbedSrc = useMemo(
    () => (serverIndex === 1 ? getRumbleEmbedSrc(episodeUrl) : ''),
    [serverIndex, episodeUrl]
  );
  const okruEmbedSrc = useMemo(
    () => (serverIndex === 3 ? getOkruEmbedSrc(episodeUrl) : ''),
    [serverIndex, episodeUrl]
  );
  const doodstreamEmbedSrc = useMemo(
    () => (serverIndex === 4 ? getDoodstreamEmbedSrc(episodeUrl) : ''),
    [serverIndex, episodeUrl]
  );

  // Refs quản lý tương tác và vòng đời
  const playerRootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hideTimerRef = useRef<any>(null);
  const isPlayingRef = useRef<boolean>(false);
  isPlayingRef.current = isPlaying;
  const isDraggingRef = useRef<boolean>(false);
  const clickTimeoutRef = useRef<any>(null);
  const splashTimerRef = useRef<any>(null);
  const requestIdRef = useRef<number>(0);

  // Lưu mốc thời gian đang xem khi chuyển đổi giữa Server 1 (X) <-> Server 3 (Telegram) cùng tập
  const savedTimeRef = useRef<number>(0);
  const lastDirectSessionRef = useRef<{ serverIndex: number; episodeKey: string } | null>(null);

  /**
   * Helper: lấy phần tử HTMLVideoElement của ArtPlayer
   */
  const getVideoEl = (): HTMLVideoElement | null => {
    if (videoRef.current) return videoRef.current;
    if (window.art && window.art.video) return window.art.video;
    if (containerRef.current) {
      const v = containerRef.current.querySelector('video');
      if (v) {
        videoRef.current = v;
        return v;
      }
    }
    return null;
  };

  /**
   * CƠ CHẾ TỰ ĐỘNG ẨN (AUTO-HIDE CONTROLS):
   * - Khi người dùng di chuột vào khung player (onMouseMove): Đặt showControls = true. Xóa bộ đếm cũ clearTimeout.
   * - Nếu video đang phát (isPlaying === true), sau 2.5 giây không di chuyển chuột thì đặt showControls = false.
   */
  const triggerUserActivity = () => {
    setShowControls(true);
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    // Nếu đang phát và không đang kéo tua timeline
    if (isPlayingRef.current && !isDraggingRef.current) {
      hideTimerRef.current = setTimeout(() => {
        setShowControls(false);
        setShowSettings(false);
      }, 2500);
    }
  };

  const handleMouseMove = () => {
    triggerUserActivity();
  };

  /**
   * Khi chuột rời khỏi khung player (onMouseLeave):
   * Lập tức ẩn thanh điều khiển sau 0.5 giây (nếu video đang phát).
   */
  const handleMouseLeave = () => {
    if (isPlayingRef.current && !isDraggingRef.current) {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = setTimeout(() => {
        setShowControls(false);
        setShowSettings(false);
      }, 500);
    }
  };

  /**
   * Khi video đang tạm dừng (paused):
   * Luôn giữ thanh điều khiển hiển thị, không tự ẩn để người dùng dễ thao tác.
   */
  useEffect(() => {
    if (!isPlaying) {
      setShowControls(true);
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    } else {
      triggerUserActivity();
    }
  }, [isPlaying]);

  /**
   * Chức năng: Phát / Tạm dừng
   */
  const togglePlay = () => {
    const video = getVideoEl();
    if (!video) return;

    if (video.paused || video.ended) {
      setIsPlaying(true);
      setSplashIcon('play');
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      video.pause();
      setIsPlaying(false);
      setSplashIcon('pause');
    }

    if (splashTimerRef.current) {
      clearTimeout(splashTimerRef.current);
    }
    splashTimerRef.current = setTimeout(() => {
      setSplashIcon(null);
      splashTimerRef.current = null;
    }, 500);
    triggerUserActivity();
  };

  /**
   * Chức năng: Tua thời gian tương đối (-10s hoặc +10s)
   */
  const seekRelative = (delta: number) => {
    const video = getVideoEl();
    if (!video) return;
    const maxDuration = video.duration || duration || 0;
    const nextTime = Math.max(0, Math.min(maxDuration, video.currentTime + delta));
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
    triggerUserActivity();
  };

  /**
   * Chức năng: Điều chỉnh âm lượng & Mute
   */
  const handleVolumeChange = (newVal: number) => {
    const video = getVideoEl();
    const clamped = Math.max(0, Math.min(1, newVal));
    setVolume(clamped);
    if (video) {
      video.volume = clamped;
      video.muted = clamped === 0;
    }
    setIsMuted(clamped === 0);
    triggerUserActivity();
  };

  const toggleMute = () => {
    const video = getVideoEl();
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    triggerUserActivity();
  };

  /**
   * Chức năng: Cài đặt tốc độ phát
   */
  const handleSetPlaybackRate = (rate: number) => {
    const video = getVideoEl();
    if (video) {
      video.playbackRate = rate;
    }
    setPlaybackRate(rate);
    setShowSettings(false);
    triggerUserActivity();
  };

  /**
   * Chức năng: Thu nhỏ cửa sổ PiP (Picture-in-Picture)
   */
  const togglePip = async () => {
    const video = getVideoEl();
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (video.requestPictureInPicture) {
        await video.requestPictureInPicture();
      }
    } catch (err) {
      console.warn('PiP error:', err);
    }
    triggerUserActivity();
  };

  /**
   * Chức năng: Phóng to Toàn màn hình (Full-Screen)
   */
  const toggleFullscreen = async () => {
    const target = playerRootRef.current;
    if (!target) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen error:', err);
    }
    triggerUserActivity();
  };

  // Đồng bộ trạng thái Fullscreen
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  /**
   * Xử lý click trên mặt video:
   * - Click đơn: Play/Pause
   * - Double click: Phóng to/thu nhỏ Toàn màn hình
   */
  const handleVideoAreaClick = (e: React.MouseEvent) => {
    // Nếu click vào khu vực thanh controls thì không xử lý
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
      toggleFullscreen();
    } else {
      clickTimeoutRef.current = setTimeout(() => {
        clickTimeoutRef.current = null;
        togglePlay();
      }, 230);
    }
  };

  /**
   * Tương tác trên thanh tiến trình (Timeline): Click và Kéo (Drag)
   */
  const calculateSeekTime = (clientX: number): number => {
    if (!timelineRef.current) return 0;
    const rect = timelineRef.current.getBoundingClientRect();
    const offsetX = clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, offsetX / rect.width));
    const maxDuration = videoRef.current?.duration || duration || 0;
    return ratio * maxDuration;
  };

  const handleTimelineHover = (e: React.MouseEvent) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, offsetX / rect.width));
    const maxDuration = videoRef.current?.duration || duration || 0;
    setHoverPercent(ratio * 100);
    setHoverTime(ratio * maxDuration);
  };

  const handleTimelineMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;
    setShowControls(true);

    const video = getVideoEl();
    const targetTime = calculateSeekTime(e.clientX);
    setCurrentTime(targetTime);
    if (video) video.currentTime = targetTime;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const time = calculateSeekTime(moveEvent.clientX);
      setCurrentTime(time);
      if (video) video.currentTime = time;
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      const time = calculateSeekTime(upEvent.clientX);
      if (video) video.currentTime = time;
      setCurrentTime(time);
      isDraggingRef.current = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      triggerUserActivity();
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleTimelineTouchStart = (e: React.TouchEvent) => {
    if (!e.touches[0]) return;
    isDraggingRef.current = true;
    setShowControls(true);

    const video = getVideoEl();
    const targetTime = calculateSeekTime(e.touches[0].clientX);
    setCurrentTime(targetTime);
    if (video) video.currentTime = targetTime;

    const onTouchMove = (moveEvent: TouchEvent) => {
      if (!moveEvent.touches[0]) return;
      const time = calculateSeekTime(moveEvent.touches[0].clientX);
      setCurrentTime(time);
      if (video) video.currentTime = time;
    };

    const onTouchEnd = (endEvent: TouchEvent) => {
      if (endEvent.changedTouches[0]) {
        const time = calculateSeekTime(endEvent.changedTouches[0].clientX);
        if (video) video.currentTime = time;
        setCurrentTime(time);
      }
      isDraggingRef.current = false;
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      triggerUserActivity();
    };

    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);
  };

  /**
   * Phím tắt bàn phím tiện ích (Hotkeys):
   * - Space: Play / Pause
   * - ←: Tua lùi 10s
   * - →: Tua tới 10s
   * - ↑ / ↓: Tăng / giảm âm lượng
   * - M: Bật / tắt tiếng
   * - F: Toàn màn hình
   */
  useEffect(() => {
    if (!isDirectArtPlayerMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          (activeEl as HTMLElement).isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekRelative(-10);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekRelative(10);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        handleVolumeChange(volume + 0.1);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleVolumeChange(volume - 0.1);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDirectArtPlayerMode, isPlaying, volume, isMuted, isFullscreen, duration]);

  /**
   * Hủy an toàn instance ArtPlayer hiện tại
   */
  const destroyCurrentArtPlayer = () => {
    if (typeof window !== 'undefined' && window.art) {
      try {
        window.art.destroy(false);
      } catch (err) {
        console.warn('Hủy Artplayer cũ:', err);
      }
      window.art = null;
    }
    videoRef.current = null;
  };

  /**
   * Khởi tạo ArtPlayer dùng chung cho Server 1 (X) và Server 3 (Telegram / Direct Stream)
   */
  async function mountArtPlayerStream(params: {
    mode: 'server1' | 'server2';
    streamUrl: string;
    streamPoster?: string;
    streamIdForCache?: string;
    currentReq: number;
    isCancelledFn?: () => boolean;
  }) {
    const { mode, streamUrl, streamPoster = '', streamIdForCache, currentReq, isCancelledFn } = params;
    const ArtplayerClass = await ensureArtplayer();

    if (isCancelledFn?.() || currentReq !== requestIdRef.current) return;

    destroyCurrentArtPlayer();

    const containerEl = containerRef.current || document.getElementById('bloom-player');
    if (!containerEl) {
      throw new Error('Container #bloom-player không tìm thấy');
    }
    containerEl.innerHTML = '';

    const isHls = /\.m3u8(\?|$)/i.test(streamUrl);
    const moreVideoAttr =
      mode === 'server1'
        ? {
            referrerPolicy: 'no-referrer',
            playsInline: true,
          }
        : {
            preload: 'metadata',
            playsInline: true,
          };

    // Khởi tạo ArtPlayer với controls: false để giao diện React kiểm soát hoàn toàn
    const art = new ArtplayerClass({
      container: containerEl,
      url: streamUrl,
      poster: streamPoster || defaultPoster || '',
      type: isHls ? 'm3u8' : 'mp4',
      theme: '#ec4899',
      autoplay: false,
      autoSize: false,
      autoMini: false,
      playsInline: true,
      moreVideoAttr,
      isControls: false, // Tắt thanh điều khiển mặc định của ArtPlayer
      playbackRate: true,
      aspectRatio: false,
      fullscreen: false,
      fullscreenWeb: false,
      pip: false,
      setting: false,
      hotkey: false, // Đã xử lý phím tắt trực tiếp trong React
      fastForward: false,
      icons: {
        state: '',
      },
    });

    window.art = art;

    // Đồng bộ sự kiện video
    const bindVideoEvents = (v: HTMLVideoElement) => {
      videoRef.current = v;
      v.playsInline = true;
      v.removeAttribute('crossorigin');

      if (mode === 'server1') {
        v.setAttribute('referrerpolicy', 'no-referrer');
      } else {
        v.preload = 'metadata';
      }

      const restoreSavedPosition = () => {
        if (savedTimeRef.current > 0) {
          const targetTime =
            v.duration && !isNaN(v.duration) && isFinite(v.duration)
              ? Math.min(savedTimeRef.current, Math.max(0, v.duration - 1))
              : savedTimeRef.current;
          if (targetTime > 0) {
            try {
              v.currentTime = targetTime;
              setCurrentTime(targetTime);
            } catch {
              // ignore seek errors prior to ready state
            }
          }
          savedTimeRef.current = 0;
        }
      };

      v.addEventListener('play', () => {
        setIsPlaying(true);
        setIsBuffering(false);
      });
      v.addEventListener('pause', () => {
        setIsPlaying(false);
      });
      v.addEventListener('timeupdate', () => {
        if (!isDraggingRef.current) {
          setCurrentTime(v.currentTime);
        }
      });
      v.addEventListener('durationchange', () => {
        if (v.duration && !isNaN(v.duration)) {
          setDuration(v.duration);
        }
      });
      v.addEventListener('loadedmetadata', () => {
        if (v.duration && !isNaN(v.duration)) {
          setDuration(v.duration);
        }
        restoreSavedPosition();
      });
      v.addEventListener('volumechange', () => {
        setVolume(v.volume);
        setIsMuted(v.muted);
      });
      v.addEventListener('waiting', () => {
        setIsBuffering(true);
      });
      v.addEventListener('playing', () => {
        setIsBuffering(false);
        setIsPlaying(true);
      });
      v.addEventListener('canplay', () => {
        setIsBuffering(false);
      });
      v.addEventListener('progress', () => {
        if (v.buffered.length > 0 && v.duration > 0) {
          const bufEnd = v.buffered.end(v.buffered.length - 1);
          setBuffered((bufEnd / v.duration) * 100);
        }
      });
      v.addEventListener('ended', () => {
        setIsPlaying(false);
      });
      v.addEventListener('error', () => {
        if (isCancelledFn?.() || currentReq !== requestIdRef.current) return;
        if (!v.currentSrc || !v.error) return;
        if (mode === 'server1' && streamIdForCache) {
          server1StreamCache.delete(streamIdForCache);
        }
        setIsBuffering(false);
        setIsPlaying(false);
        setErrorMessage(
          mode === 'server1'
            ? 'Luồng video trên Server 1 gặp lỗi hoặc bị gián đoạn không thể phát. Vui lòng thử tải lại hoặc chuyển sang Server khác để tiếp tục xem.'
            : 'Luồng video trên Server 3 gặp lỗi hoặc bị gián đoạn không thể phát. Vui lòng thử tải lại hoặc chuyển sang Server khác để tiếp tục xem.'
        );
        setStatus('error');
      });

      // Nếu metadata đã sẵn sàng ngay lúc bind
      if (v.readyState >= 1) {
        if (v.duration && !isNaN(v.duration)) {
          setDuration(v.duration);
        }
        restoreSavedPosition();
      }
    };

    if (art.video) {
      bindVideoEvents(art.video);
    } else {
      art.on('ready', () => {
        if (art.video) bindVideoEvents(art.video);
      });
    }

    setStatus('ready');
    setShowControls(true);
  }

  /**
   * Vòng đời nạp video cho Server 1 (X / Cloudflare Worker + Cache 20 phút + ArtPlayer)
   */
  async function loadVideoServer1(isCancelledFn?: () => boolean, abortSignal?: AbortSignal) {
    destroyCurrentArtPlayer();

    const streamId = extractStreamId(episodeUrl, episodeName);

    if (!streamId) {
      setStatus('error');
      setErrorMessage(
        'Không thể tải luồng phát cho tập này. Vui lòng chuyển sang Server khác để tiếp tục xem.'
      );
      return;
    }

    setStatus('loading');
    setErrorMessage('');
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
    setBuffered(0);

    const currentReq = ++requestIdRef.current;

    try {
      let streamUrl = '';
      let streamPoster = '';

      // Kiểm tra bộ nhớ đệm (Cache 20 phút) trước khi gọi Worker
      const cached = server1StreamCache.get(streamId);
      if (cached && Date.now() - cached.time < SERVER1_CACHE_TTL_MS) {
        streamUrl = cached.url;
        streamPoster = cached.poster;
      } else {
        if (cached) {
          server1StreamCache.delete(streamId);
        }

        const res = await fetch(
          `https://bili-proxy.trachanh29092005.workers.dev/?id=${encodeURIComponent(streamId)}`,
          { signal: abortSignal }
        );
        const data = await res.json();

        if (isCancelledFn?.() || currentReq !== requestIdRef.current) return;

        if (data && data.success && data.url) {
          streamUrl = data.url;
          streamPoster = data.poster || '';
          server1StreamCache.set(streamId, {
            url: streamUrl,
            poster: streamPoster,
            time: Date.now(),
          });
        }
      }

      if (isCancelledFn?.() || currentReq !== requestIdRef.current) return;

      if (streamUrl) {
        await mountArtPlayerStream({
          mode: 'server1',
          streamUrl,
          streamPoster,
          streamIdForCache: streamId,
          currentReq,
          isCancelledFn,
        });
      } else {
        setErrorMessage(
          'Không thể tải luồng phát cho tập này. Vui lòng chuyển sang Server khác để tiếp tục xem.'
        );
        setStatus('error');
      }
    } catch (e: any) {
      if (isCancelledFn?.() || (e && e.name === 'AbortError') || currentReq !== requestIdRef.current) return;
      setErrorMessage(
        'Không thể tải luồng phát cho tập này. Vui lòng chuyển sang Server khác để tiếp tục xem.'
      );
      setStatus('error');
    }
  }

  /**
   * Vòng đời nạp video cho Server 3 (Telegram / HF Space / Direct MP4 & M3U8 + ArtPlayer)
   */
  async function loadVideoServer2(isCancelledFn?: () => boolean) {
    destroyCurrentArtPlayer();

    if (!episodeUrl) {
      setStatus('error');
      setErrorMessage(
        'Không tìm thấy đường dẫn phát cho tập này trên Server 3. Vui lòng chuyển sang Server khác để tiếp tục xem.'
      );
      return;
    }

    setStatus('loading');
    setErrorMessage('');
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
    setBuffered(0);

    const currentReq = ++requestIdRef.current;

    try {
      await mountArtPlayerStream({
        mode: 'server2',
        streamUrl: episodeUrl,
        streamPoster: defaultPoster || '',
        currentReq,
        isCancelledFn,
      });
    } catch (e: any) {
      if (isCancelledFn?.() || currentReq !== requestIdRef.current) return;
      setErrorMessage(
        'Không thể tải luồng phát trên Server 3. Vui lòng thử tải lại hoặc chuyển sang Server khác để tiếp tục xem.'
      );
      setStatus('error');
    }
  }

  // Tải video khi chuyển server hoặc chọn tập mới (giữ mốc thời gian khi đổi Server 1 <-> Server 3 cùng tập)
  useEffect(() => {
    let isCancelled = false;
    const abortController = new AbortController();

    const prevSession = lastDirectSessionRef.current;
    const isSwitchingDirectSameEpisode = Boolean(
      prevSession &&
        isDirectArtPlayerMode &&
        (prevSession.serverIndex === 0 || prevSession.serverIndex === 2) &&
        prevSession.serverIndex !== serverIndex &&
        prevSession.episodeKey &&
        prevSession.episodeKey === episodeKey
    );

    if (!isSwitchingDirectSameEpisode) {
      savedTimeRef.current = 0;
    }

    lastDirectSessionRef.current = isDirectArtPlayerMode
      ? { serverIndex, episodeKey }
      : null;

    if (isDirectArtPlayerMode) {
      if (serverIndex === 0) {
        loadVideoServer1(() => isCancelled, abortController.signal);
      } else if (serverIndex === 2) {
        loadVideoServer2(() => isCancelled);
      }
    } else {
      destroyCurrentArtPlayer();
    }

    return () => {
      isCancelled = true;
      abortController.abort();

      // Lưu lại vị trí đang xem trước khi hủy ArtPlayer (dùng khi chuyển Server 1 <-> Server 3 cùng tập)
      if (isDirectArtPlayerMode) {
        const activeVideo = videoRef.current || (window.art && window.art.video) || null;
        if (
          activeVideo &&
          typeof activeVideo.currentTime === 'number' &&
          !isNaN(activeVideo.currentTime) &&
          activeVideo.currentTime > 0
        ) {
          savedTimeRef.current = activeVideo.currentTime;
        }
      }

      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
        clickTimeoutRef.current = null;
      }
      if (splashTimerRef.current) {
        clearTimeout(splashTimerRef.current);
        splashTimerRef.current = null;
      }
      destroyCurrentArtPlayer();
    };
  }, [serverIndex, episodeUrl, episodeName, episodeKey, isDirectArtPlayerMode]);

  // Danh sách các server khác khả dụng để hiển thị nút chuyển nhanh khi lỗi
  const otherAvailableServerIndices = [0, 1, 2, 3, 4].filter((idx) => {
    if (idx === serverIndex) return false;
    if (idx === 0) return Boolean(availableServers.s0);
    if (idx === 1) return Boolean(availableServers.s1);
    if (idx === 2) return Boolean(availableServers.s2);
    if (idx === 3) return Boolean(availableServers.s3);
    if (idx === 4) return Boolean(availableServers.s4);
    return false;
  });

  // Tính phần trăm tiến trình
  const currentPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const bufferedPercent = Math.min(100, Math.max(0, buffered));

  return (
    <div
      ref={playerRootRef}
      onMouseMove={isDirectArtPlayerMode ? handleMouseMove : undefined}
      onMouseLeave={isDirectArtPlayerMode ? handleMouseLeave : undefined}
      onTouchStart={isDirectArtPlayerMode ? triggerUserActivity : undefined}
      className={`relative w-full h-full aspect-video rounded-2xl overflow-hidden bg-black select-none ${
        isDirectArtPlayerMode && !showControls && isPlaying ? 'cursor-none' : 'cursor-default'
      }`}
    >
      {/* ================= SERVER 1 (X) & SERVER 3 (TELEGRAM) - ARTPLAYER + CUSTOM REACT CONTROLS ================= */}
      {isDirectArtPlayerMode && (
        <div
          onClick={handleVideoAreaClick}
          className="relative w-full h-full aspect-video bg-black flex items-center justify-center overflow-hidden rounded-2xl cursor-pointer"
        >
          {/* Vùng chứa player video (pointer-events-none để ArtPlayer không bắt sự kiện click gây xung đột) */}
          <div
            ref={containerRef}
            id="bloom-player"
            className="w-full h-full aspect-video rounded-2xl overflow-hidden bg-black pointer-events-none"
          />

          {/* Nút Play trung tâm khi video đang tạm dừng */}
          {status === 'ready' && !isPlaying && !isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (clickTimeoutRef.current) {
                    clearTimeout(clickTimeoutRef.current);
                    clickTimeoutRef.current = null;
                  }
                  togglePlay();
                }}
                onDoubleClick={(e) => e.stopPropagation()}
                aria-label="Phát video"
                className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/65 hover:bg-pink-500/90 border-2 border-pink-500/80 hover:border-white flex items-center justify-center text-white shadow-[0_0_30px_rgba(236,72,153,0.65)] hover:shadow-[0_0_40px_rgba(236,72,153,0.95)] hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer backdrop-blur-md"
              >
                <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1" />
              </button>
            </div>
          )}

          {/* Icon Splash trung tâm khi Play/Pause */}
          {splashIcon && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
              <div className="w-16 h-16 rounded-full bg-black/70 border border-pink-500/60 flex items-center justify-center text-pink-400 shadow-[0_0_25px_rgba(236,72,153,0.6)] animate-video-splash">
                {splashIcon === 'play' ? (
                  <Play className="w-8 h-8 fill-current ml-1" />
                ) : (
                  <Pause className="w-8 h-8 fill-current" />
                )}
              </div>
            </div>
          )}

          {/* Vòng xoay Buffering */}
          {isBuffering && status === 'ready' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className="w-12 h-12 rounded-full border-3 border-pink-500 border-t-transparent animate-spin shadow-[0_0_15px_rgba(236,72,153,0.6)]" />
            </div>
          )}

          {/* TRẠNG THÁI 1: ĐANG NẠP DỮ LIỆU */}
          {status === 'loading' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/95 text-pink-500 gap-3 p-6 text-center pointer-events-auto">
              <div className="w-11 h-11 rounded-full border-3 border-pink-500 border-t-transparent animate-spin" />
              <p className="text-sm font-semibold text-slate-300 tracking-wide">
                Đang kết nối luồng phát...
              </p>
            </div>
          )}

          {/* TRẠNG THÁI 2: LỖI HOẶC TẬP KHÔNG KHẢ DỤNG TRÊN SERVER 1 / SERVER 3 */}
          {status === 'error' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center gap-3 bg-black/95 pointer-events-auto"
            >
              <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 shrink-0 shadow-inner">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-pink-200 text-sm sm:text-base font-medium">
                Không thể tải, vui lòng đổi server khác
              </p>
            </div>
          )}

          {/* ================= THANH ĐIỀU KHIỂN CHUẨN GIAO DIỆN (RESPONSIVE MOBILE & DESKTOP) ================= */}
          {status === 'ready' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute bottom-0 left-0 right-0 w-full max-w-full box-border pt-8 pb-2.5 sm:pb-3 px-2 sm:px-3 z-20 select-none ${
                showControls
                  ? 'opacity-100 pointer-events-auto translate-y-0'
                  : 'opacity-0 pointer-events-none translate-y-2'
              }`}
              style={{
                background:
                  'linear-gradient(to top, rgba(0, 0, 0, 0.88) 0%, rgba(0, 0, 0, 0.5) 65%, transparent 100%)',
                transition: 'opacity 0.3s ease, transform 0.3s ease',
              }}
            >
              {/* 1. THANH TIẾN TRÌNH (TIMELINE) */}
              <div
                ref={timelineRef}
                onMouseMove={handleTimelineHover}
                onMouseLeave={() => setHoverTime(null)}
                onMouseDown={handleTimelineMouseDown}
                onTouchStart={handleTimelineTouchStart}
                className="relative w-full max-w-full box-border h-4 flex items-center cursor-pointer group mb-1.5"
              >
                {/* Tooltip hiển thị thời gian khi rê chuột */}
                {hoverTime !== null && (
                  <div
                    className="absolute -top-7 transform -translate-x-1/2 px-2 py-0.5 rounded-md bg-black/90 text-white text-[11px] font-mono font-semibold pointer-events-none shadow-lg border border-pink-500/40 z-30 whitespace-nowrap"
                    style={{ left: `${hoverPercent}%` }}
                  >
                    {formatPlayerTime(hoverTime)}
                  </div>
                )}

                {/* Đường thanh: Chiều cao h-1, hover:h-2, màu xám mờ bán trong suốt rgba(255,255,255,0.2) */}
                <div className="relative w-full h-1 group-hover:h-2 rounded-full bg-white/20 transition-all duration-150 overflow-visible">
                  {/* Đoạn đã tải (Buffered) */}
                  <div
                    className="absolute top-0 left-0 h-full rounded-full bg-white/35 transition-all duration-200"
                    style={{ width: `${bufferedPercent}%` }}
                  />

                  {/* Đoạn đã xem: Màu hồng neon #ec4899 rực rỡ */}
                  <div
                    className="absolute top-0 left-0 h-full rounded-full bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.9)] transition-all duration-75"
                    style={{ width: `${currentPercent}%` }}
                  />

                  {/* Đầu chấm tròn nhỏ xuất hiện khi kéo tua / hover */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white border-2 border-pink-500 rounded-full shadow-[0_0_10px_#ec4899] opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none"
                    style={{ left: `${currentPercent}%` }}
                  />
                </div>
              </div>

              {/* 2. HÀNG NÚT BÊN DƯỚI */}
              <div className="flex items-center justify-between gap-1.5 sm:gap-3 w-full max-w-full min-w-0 h-9 box-border">
                {/* DÃY BÊN TRÁI: Play/Pause -> Tua lùi 10s -> Tua tới 10s -> Loa (thanh kéo ẩn trên mobile) -> Thời gian */}
                <div className="flex items-center gap-1 sm:gap-3 min-w-0">
                  {/* Nút Play/Pause */}
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="text-white hover:text-pink-400 hover:scale-110 active:scale-95 transition-all p-1.5 sm:p-2 cursor-pointer flex items-center justify-center shrink-0"
                    title={isPlaying ? 'Tạm dừng (Space)' : 'Phát (Space)'}
                  >
                    {isPlaying ? (
                      <Pause className="w-[18px] h-[18px] sm:w-5 sm:h-5 fill-current" />
                    ) : (
                      <Play className="w-[18px] h-[18px] sm:w-5 sm:h-5 fill-current ml-0.5" />
                    )}
                  </button>

                  {/* Nút Tua lùi 10s (icon vòng cung 10) */}
                  <button
                    type="button"
                    onClick={() => seekRelative(-10)}
                    className="text-white hover:text-pink-400 hover:scale-110 active:scale-95 transition-all p-1.5 sm:p-2 cursor-pointer flex items-center justify-center shrink-0"
                    title="Tua lùi 10 giây (←)"
                  >
                    <Replay10Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                  </button>

                  {/* Nút Tua tới 10s (icon vòng cung 10) */}
                  <button
                    type="button"
                    onClick={() => seekRelative(10)}
                    className="text-white hover:text-pink-400 hover:scale-110 active:scale-95 transition-all p-1.5 sm:p-2 cursor-pointer flex items-center justify-center shrink-0"
                    title="Tua tới 10 giây (→)"
                  >
                    <Forward10Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                  </button>

                  {/* Icon Âm lượng (thanh kéo ngang chỉ hiện từ sm: trở lên) */}
                  <div className="flex items-center gap-1 sm:gap-1.5 group/vol relative shrink-0">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="text-white hover:text-pink-400 hover:scale-110 active:scale-95 transition-all p-1.5 sm:p-2 cursor-pointer flex items-center justify-center shrink-0"
                      title={isMuted ? 'Bật âm (M)' : 'Tắt âm (M)'}
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                      ) : volume < 0.5 ? (
                        <Volume1 className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                      ) : (
                        <Volume2 className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                      )}
                    </button>

                    {/* Thanh trượt âm lượng: ẩn trên mobile (< 640px) */}
                    <div className="hidden sm:flex items-center w-16 md:w-18 h-4 cursor-pointer">
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.02"
                        value={isMuted ? 0 : volume}
                        onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                        className="w-full h-1 bg-white/25 rounded-lg appearance-none cursor-pointer accent-pink-500 hover:accent-pink-400"
                        title={`Âm lượng: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
                      />
                    </div>
                  </div>

                  {/* Bộ đếm thời gian: 00:00 / 44:58 */}
                  <div className="text-[11px] sm:text-xs font-mono text-slate-100 font-semibold tracking-tight sm:tracking-wide ml-0.5 sm:ml-1 select-none whitespace-nowrap shrink-0">
                    <span>{formatPlayerTime(currentTime)}</span>
                    <span className="text-white/40 mx-0.5 sm:mx-1">/</span>
                    <span className="text-white/70">{formatPlayerTime(duration)}</span>
                  </div>
                </div>

                {/* DÃY BÊN PHẢI: Cài đặt (bánh răng) -> PiP (ẩn trên mobile) -> Fullscreen */}
                <div className="flex items-center gap-1 sm:gap-2 relative shrink-0">
                  {/* Icon Cài đặt (bánh răng) */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSettings(!showSettings)}
                      className={`text-white hover:text-pink-400 hover:scale-110 active:scale-95 transition-all p-1.5 sm:p-2 cursor-pointer flex items-center justify-center shrink-0 ${
                        showSettings ? 'text-pink-400 rotate-45' : ''
                      }`}
                      title="Cài đặt tốc độ phát"
                    >
                      <Settings className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                    </button>

                    {/* Menu Tốc độ phát */}
                    {showSettings && (
                      <div className="absolute bottom-full right-0 mb-3 w-40 p-2 rounded-xl bg-slate-950/95 border border-pink-500/40 shadow-[0_4px_25px_rgba(0,0,0,0.8)] backdrop-blur-xl z-40 text-xs font-semibold space-y-1 animate-in fade-in zoom-in-95 duration-150">
                        <div className="px-2 py-1 text-[11px] font-bold text-pink-400 uppercase tracking-wider border-b border-white/10 mb-1">
                          Tốc độ phát
                        </div>
                        {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => handleSetPlaybackRate(rate)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-all cursor-pointer ${
                              playbackRate === rate
                                ? 'bg-pink-500/25 text-pink-300 font-bold'
                                : 'text-slate-200 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span>{rate === 1.0 ? '1.0x (Chuẩn)' : `${rate}x`}</span>
                            {playbackRate === rate && <Check className="w-3.5 h-3.5 text-pink-400" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Icon Thu nhỏ PiP: ẩn trên mobile (< 640px) để nhường chỗ cho Fullscreen */}
                  {document.pictureInPictureEnabled && (
                    <button
                      type="button"
                      onClick={togglePip}
                      className="hidden sm:inline-flex items-center justify-center text-white hover:text-pink-400 hover:scale-110 active:scale-95 transition-all p-1.5 sm:p-2 cursor-pointer shrink-0"
                      title="Thu nhỏ cửa sổ PiP"
                    >
                      <PictureInPicture2 className="w-5 h-5" />
                    </button>
                  )}

                  {/* Icon Phóng to Toàn màn hình */}
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="text-white hover:text-pink-400 hover:scale-110 active:scale-95 transition-all p-1.5 sm:p-2 cursor-pointer flex items-center justify-center shrink-0"
                    title={isFullscreen ? 'Thu nhỏ màn hình (F)' : 'Toàn màn hình (F)'}
                  >
                    {isFullscreen ? (
                      <Minimize className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                    ) : (
                      <Maximize className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= SERVER 1 / SERVER 3 EMBED (YOUTUBE, VIMEO, DAILYMOTION...) ================= */}
      {(serverIndex === 0 || serverIndex === 2) && normalizedEmbedUrl && (
        <iframe
          id={`video-player-server${serverIndex + 1}-embed`}
          key={`embed_${serverIndex}_${episode?.slug}_${normalizedEmbedUrl}`}
          src={normalizedEmbedUrl}
          width="100%"
          height="100%"
          frameBorder="0"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          className="w-full h-full border-0 bg-black aspect-video rounded-2xl"
          title={`${movieTitle} - ${episodeName || `Server ${serverIndex + 1}`}`}
        />
      )}

      {/* ================= SERVER 2 (RUMBLE IFRAME) ================= */}
      {serverIndex === 1 && (
        <>
          {rumbleEmbedSrc ? (
            <iframe
              id="video-player-server2"
              key={`server2_${episode?.slug}_${rumbleEmbedSrc}`}
              src={rumbleEmbedSrc}
              width="100%"
              height="100%"
              frameBorder="0"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              className="w-full h-full border-0 bg-black aspect-video rounded-2xl"
              title={`${movieTitle} - ${episodeName || 'Server 2'}`}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full bg-black/95 p-6 text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 shrink-0 shadow-inner">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-pink-200 text-sm sm:text-base font-medium">
                Không thể tải, vui lòng đổi server khác
              </p>
            </div>
          )}
        </>
      )}

      {/* ================= SERVER 4 (OK.RU IFRAME) ================= */}
      {serverIndex === 3 && (
        <>
          {okruEmbedSrc ? (
            <iframe
              id="video-player-server4"
              key={`server4_${episode?.slug}_${okruEmbedSrc}`}
              src={okruEmbedSrc}
              width="100%"
              height="100%"
              frameBorder="0"
              allowFullScreen
              allow="autoplay; fullscreen; picture-in-picture"
              className="w-full h-full border-0 bg-black aspect-video rounded-2xl"
              title={`${movieTitle} - ${episodeName || 'Server 4'}`}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full bg-black/95 p-6 text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 shrink-0 shadow-inner">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-pink-200 text-sm sm:text-base font-medium">
                Không thể tải, vui lòng đổi server khác
              </p>
            </div>
          )}
        </>
      )}

      {/* ================= SERVER 5 (DOODSTREAM IFRAME) ================= */}
      {serverIndex === 4 && (
        <>
          {doodstreamEmbedSrc ? (
            <iframe
              id="video-player-server5"
              key={`server5_${episode?.slug}_${doodstreamEmbedSrc}`}
              src={doodstreamEmbedSrc}
              width="100%"
              height="100%"
              frameBorder="0"
              scrolling="no"
              allowFullScreen
              allow="autoplay; fullscreen; picture-in-picture"
              className="w-full h-full border-0 bg-black aspect-video rounded-2xl"
              title={`${movieTitle} - ${episodeName || 'Server 5'}`}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full bg-black/95 p-6 text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 shrink-0 shadow-inner">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-pink-200 text-sm sm:text-base font-medium">
                Không thể tải, vui lòng đổi server khác
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};
