import React from 'react';
import { Filter, RotateCcw, Sparkles } from 'lucide-react';
import { GENRES, COMIC_COUNTRIES, NOVEL_COUNTRIES } from '../services/sheetStoriesService';
import { toSlug } from '../utils/slug';

interface StoryFilterBarProps {
  type: 'comic' | 'novel';
  selectedGenre: string;
  onGenreChange: (genre: string) => void;
  selectedCountry: string;
  onCountryChange: (country: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  sortBy: 'updated' | 'views' | 'rating' | 'chapters';
  onSortChange: (sort: 'updated' | 'views' | 'rating' | 'chapters') => void;
  totalCount: number;
  onReset: () => void;
  dynamicGenres?: string[];
  dynamicCountries?: string[];
}

export const StoryFilterBar: React.FC<StoryFilterBarProps> = ({
  type,
  selectedGenre,
  onGenreChange,
  selectedCountry,
  onCountryChange,
  selectedStatus,
  onStatusChange,
  sortBy,
  onSortChange,
  totalCount,
  onReset,
  dynamicGenres,
  dynamicCountries,
}) => {
  const isComic = type === 'comic';

  // Đầy đủ thẻ thể loại & quốc gia lấy trực tiếp từ Sheet (fallback mặc định khi đang tải)
  const genreList: string[] =
    dynamicGenres && dynamicGenres.length > 0
      ? ['Tất Cả', ...dynamicGenres]
      : [...GENRES];

  const countryList: string[] =
    dynamicCountries && dynamicCountries.length > 0
      ? dynamicCountries
      : isComic
      ? [...COMIC_COUNTRIES]
      : [...NOVEL_COUNTRIES];

  const isFiltered =
    (selectedGenre !== 'Tất Cả' && selectedGenre !== 'all') ||
    selectedCountry !== 'all' ||
    selectedStatus !== 'all' ||
    sortBy !== 'updated';

  // Đồng bộ phong cách khung bộ lọc theo trang Tiểu Thuyết (tím-hồng vũ trụ) cho cả 2 trang
  const accentBorder = 'border-pink-500/25';
  const activeChipClass =
    'btn-dammy text-white font-bold shadow-md shadow-pink-500/25 border-pink-400/40';

  return (
    <div
      id={`${type}-filter-section`}
      className={`w-full rounded-2xl bg-[#090d24]/85 backdrop-blur-xl border ${accentBorder} shadow-2xl p-4 sm:p-5 transition-all`}
    >
      {/* Top Header: Title & Total count & Reset button */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-pink-500/15 text-pink-400 border border-pink-400/30">
            <Filter className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <span>{isComic ? 'Bộ Lọc Truyện Tranh' : 'Bộ Lọc Tiểu Thuyết'}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full font-bold border bg-pink-500/10 text-pink-300 border-pink-500/30">
                {totalCount} tác phẩm
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Lọc theo thể loại, xuất xứ, tình trạng và thứ tự sắp xếp
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-white/10"
            >
              <RotateCcw className="w-3.5 h-3.5 text-pink-400" />
              <span>Đặt lại</span>
            </button>
          )}

          {/* Quick Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as any)}
            className="bg-[#05081c] border border-white/15 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-pink-400 cursor-pointer"
          >
            <option value="updated">Mới cập nhật</option>
            <option value="views">Lượt xem nhiều nhất</option>
            <option value="rating">Đánh giá cao nhất</option>
            <option value="chapters">Số chương nhiều nhất</option>
          </select>
        </div>
      </div>

      {/* Filter Rows */}
      <div className="pt-3.5 space-y-3">
        {/* 1. THỂ LOẠI (GENRES FROM SHEET) */}
        <div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-pink-400" />
            <span>Thể Loại</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {genreList.map((g) => {
              const isSelected =
                selectedGenre === g ||
                (g === 'Tất Cả' && (!selectedGenre || selectedGenre === 'all')) ||
                (g !== 'Tất Cả' && Boolean(selectedGenre) && toSlug(selectedGenre) === toSlug(g));
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onGenreChange(g)}
                  className={`px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer border ${
                    isSelected
                      ? activeChipClass
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/5'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. XUẤT XỨ / QUỐC GIA & TÌNH TRẠNG */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-white/5">
          {/* Xuất Xứ */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Xuất Xứ / Quốc Gia
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onCountryChange('all')}
                className={`px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer border ${
                  selectedCountry === 'all' || !selectedCountry
                    ? activeChipClass
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/5'
                }`}
              >
                Tất Cả
              </button>
              {countryList.map((c) => {
                const isSelected =
                  selectedCountry === c ||
                  (selectedCountry !== 'all' && Boolean(selectedCountry) && toSlug(selectedCountry) === toSlug(c));
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onCountryChange(c)}
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer border ${
                      isSelected
                        ? activeChipClass
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/5'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tình Trạng */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Tình Trạng
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Tất Cả', value: 'all' },
                { label: 'Đang phát', value: 'ongoing' },
                { label: 'Hoàn tất', value: 'completed' },
              ].map((st) => {
                const isSelected = selectedStatus === st.value || (!selectedStatus && st.value === 'all');
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => onStatusChange(st.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer border ${
                      isSelected
                        ? activeChipClass
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/5'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
