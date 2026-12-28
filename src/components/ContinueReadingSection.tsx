import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Book,
  Clock,
  ArrowRight,
  X,
  Sparkles,
  ChevronRight,
  BookmarkCheck,
  Trash2,
} from 'lucide-react';
import {
  RecentReadingItem,
  getRecentReadings,
  removeRecentReading,
  clearRecentReadings,
} from '../services/storage';
import { buildContentHref, isPlainLeftClick } from '../utils/slug';

interface ContinueReadingSectionProps {
  onContinueReading: (type: 'comic' | 'novel', slug: string, chapterNumber: number) => void;
  onRefresh?: () => void;
  className?: string;
}

export const ContinueReadingSection: React.FC<ContinueReadingSectionProps> = ({
  onContinueReading,
  onRefresh,
  className = '',
}) => {
  const [items, setItems] = useState<RecentReadingItem[]>([]);

  const loadItems = () => {
    setItems(getRecentReadings());
  };

  useEffect(() => {
    loadItems();
    const handleUpdate = () => loadItems();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('blsub_reading_progress_updated', handleUpdate);
    window.addEventListener('focus', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('blsub_reading_progress_updated', handleUpdate);
      window.removeEventListener('focus', handleUpdate);
    };
  }, []);

  if (!items || items.length === 0) {
    return null;
  }

  const handleRemove = (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    removeRecentReading(slug);
    loadItems();
    if (onRefresh) onRefresh();
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Bạn có chắc muốn xóa toàn bộ lịch sử đọc truyện dở dang?')) {
      clearRecentReadings();
      loadItems();
      if (onRefresh) onRefresh();
    }
  };

  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return 'Vừa xong';
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    return `${Math.floor(diff / 86400)} ngày trước`;
  };

  return (
    <section className={`w-full ${className}`}>
      <div className="rounded-3xl p-4 sm:p-6 bg-gradient-to-r from-[#0d1236]/90 via-[#0a0f28]/95 to-[#160e30]/90 border border-purple-500/30 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-purple-500/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-pink-500/30">
              <BookmarkCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>Tiếp Tục Đọc</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/30 font-semibold">
                  {items.length} tác phẩm
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Tự động lưu từ thiết bị của bạn, bấm để đọc tiếp ngay lập tức
              </p>
            </div>
          </div>

          <button
            onClick={handleClearAll}
            title="Xóa toàn bộ lịch sử đọc"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-white/10 hover:border-rose-500/30 text-xs font-semibold transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Xóa lịch sử</span>
          </button>
        </div>

        {/* Horizontal scroll cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {items.slice(0, 8).map((item) => {
            const isComic = item.type === 'comic';
            return (
              <a
                key={item.slug}
                href={buildContentHref(item.type, item.slug)}
                onClick={(e) => {
                  if (!isPlainLeftClick(e)) return;
                  e.preventDefault();
                  onContinueReading(item.type, item.slug, item.chapterNumber);
                }}
                className="group relative flex items-center gap-3 p-2.5 rounded-2xl bg-[#06091d]/80 hover:bg-[#0f143a]/90 border border-purple-500/20 hover:border-cyan-400/50 transition-all cursor-pointer shadow-lg hover:shadow-cyan-950/40"
              >
                {/* Cover thumbnail */}
                <div className="relative w-14 h-18 sm:w-16 sm:h-20 rounded-xl overflow-hidden shrink-0 bg-slate-900 border border-purple-500/30 shadow-md">
                  <img
                    src={item.cover}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://placehold.co/100x140/181818/ffffff?text=BLSub';
                    }}
                  />
                  <span
                    className={`absolute top-1 left-1 px-1 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                      isComic
                        ? 'bg-cyan-900/90 text-cyan-200 border border-cyan-400/40'
                        : 'bg-pink-900/90 text-pink-200 border border-pink-400/40'
                    }`}
                  >
                    {isComic ? 'Tranh' : 'Chữ'}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 pr-6">
                  <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 truncate">
                    {item.title}
                  </h4>
                  <p className="text-[11px] font-medium text-pink-400 mt-0.5 truncate">
                    Đang đọc: {item.chapterTitle || `Chương ${item.chapterNumber}`}
                  </p>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>{formatTimeAgo(item.timestamp)}</span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-cyan-300 group-hover:translate-x-1 transition-transform">
                    <span>Đọc tiếp</span>
                    <ChevronRight className="w-3 h-3" />
                  </div>
                </div>

                {/* Dismiss button */}
                <button
                  type="button"
                  onClick={(e) => handleRemove(e, item.slug)}
                  title="Xóa khỏi lịch sử"
                  className="absolute top-2 right-2 p-1 rounded-lg text-slate-500 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
