import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { PaginateInfo } from '../types/movie';
import { useLanguage } from '../context/LanguageContext';

interface PaginationProps {
  paginate: PaginateInfo;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export const Pagination: React.FC<PaginationProps> = ({ paginate, onPageChange, itemLabel }) => {
  const { language } = useLanguage();
  const [jumpPage, setJumpPage] = useState('');
  const { current_page, total_page } = paginate;

  if (total_page <= 1) return null;

  // Localized texts based on language
  const texts = {
    vi: { page: 'Trang', movies: 'phim', first: 'Trang đầu', prev: 'Trang trước', next: 'Trang kế tiếp', last: 'Trang cuối', goTo: 'Đi tới trang:', go: 'Đi' },
    en: { page: 'Page', movies: 'titles', first: 'First', prev: 'Previous', next: 'Next', last: 'Last', goTo: 'Go to page:', go: 'Go' },
    th: { page: 'หน้า', movies: 'เรื่อง', first: 'หน้าแรก', prev: 'ก่อนหน้า', next: 'ถัดไป', last: 'หน้าสุดท้าย', goTo: 'ไปที่หน้า:', go: 'ไป' },
    ko: { page: '페이지', movies: '개', first: '첫 페이지', prev: '이전', next: '다음', last: '마지막', goTo: '페이지 이동:', go: '이동' },
    ja: { page: 'ページ', movies: '作品', first: '最初', prev: '前へ', next: '次へ', last: '最後', goTo: 'ページ移動:', go: '移動' },
    zh: { page: '页码', movies: '部影片', first: '首页', prev: '上一页', next: '下一页', last: '尾页', goTo: '前往页码:', go: '前往' },
  }[language] || { page: 'Trang', movies: 'phim', first: 'Trang đầu', prev: 'Trang trước', next: 'Trang kế tiếp', last: 'Trang cuối', goTo: 'Đi tới trang:', go: 'Đi' };

  // Generate page numbers with smart sliding window
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const delta = 2; // Show 2 pages before and after current

    const left = Math.max(1, current_page - delta);
    const right = Math.min(total_page, current_page + delta);

    if (left > 1) {
      pages.push(1);
      if (left > 2) pages.push('...');
    }

    for (let i = left; i <= right; i++) {
      pages.push(i);
    }

    if (right < total_page) {
      if (right < total_page - 1) pages.push('...');
      pages.push(total_page);
    }

    return pages;
  };

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(jumpPage, 10);
    if (!isNaN(p) && p >= 1 && p <= total_page) {
      onPageChange(p);
      setJumpPage('');
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-white/10">
      {/* Page Info */}
      <span className="text-xs sm:text-sm text-slate-400 font-medium">
        {texts.page} <strong className="text-cyan-400 font-bold">{current_page}</strong> /{' '}
        <strong className="text-white">{total_page}</strong> ({paginate.total_items.toLocaleString()} {itemLabel || texts.movies})
      </span>

      {/* Pagination Controls */}
      <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
        {/* First Page */}
        <button
          onClick={() => onPageChange(1)}
          disabled={current_page <= 1}
          title={texts.first}
          className="p-2 rounded-xl btn-dammy-subtle hover:btn-dammy disabled:opacity-20 disabled:pointer-events-none text-white transition-all cursor-pointer shadow-sm"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>

        {/* Prev Page */}
        <button
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page <= 1}
          title={texts.prev}
          className="p-2 rounded-xl btn-dammy-subtle hover:btn-dammy disabled:opacity-20 disabled:pointer-events-none text-white transition-all cursor-pointer shadow-sm"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Page numbers */}
        {getPageNumbers().map((page, idx) => {
          if (page === '...') {
            return (
              <span key={`ellipsis-${idx}`} className="px-2 py-1 text-slate-500 text-xs font-mono">
                ...
              </span>
            );
          }

          const pageNum = Number(page);
          const isActive = pageNum === current_page;

          return (
            <button
              key={`page-${pageNum}`}
              onClick={() => onPageChange(pageNum)}
              className={`min-w-[36px] h-9 px-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-sm ${
                isActive
                  ? 'btn-dammy text-white scale-105 shadow-md'
                  : 'btn-dammy-subtle text-slate-200 hover:text-white hover:btn-dammy'
              }`}
            >
              {pageNum}
            </button>
          );
        })}

        {/* Next Page */}
        <button
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page >= total_page}
          title={texts.next}
          className="p-2 rounded-xl btn-dammy-subtle hover:btn-dammy disabled:opacity-20 disabled:pointer-events-none text-white transition-all cursor-pointer shadow-sm"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Last Page */}
        <button
          onClick={() => onPageChange(total_page)}
          disabled={current_page >= total_page}
          title={texts.last}
          className="p-2 rounded-xl btn-dammy-subtle hover:btn-dammy disabled:opacity-20 disabled:pointer-events-none text-white transition-all cursor-pointer shadow-sm"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </div>

      {/* Jump to page form */}
      <form onSubmit={handleJump} className="flex items-center gap-2 text-xs sm:text-sm">
        <span className="text-slate-400 hidden lg:inline">{texts.goTo}</span>
        <input
          type="number"
          min={1}
          max={total_page}
          value={jumpPage}
          placeholder="#"
          onChange={(e) => setJumpPage(e.target.value)}
          className="w-16 bg-[#070a1c] border border-purple-500/30 focus:border-cyan-400 rounded-xl px-2.5 py-1.5 text-center text-xs sm:text-sm text-white outline-none"
        />
        <button
          type="submit"
          disabled={!jumpPage}
          className="px-3.5 py-1.5 rounded-xl btn-dammy disabled:opacity-30 text-white text-xs font-bold transition-all cursor-pointer shadow-md"
        >
          {texts.go}
        </button>
      </form>
    </div>
  );
};

