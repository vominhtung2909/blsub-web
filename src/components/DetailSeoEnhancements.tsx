import React, { useEffect } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { FaqItem } from '../data/seoContent';
import { setJsonLd } from '../services/seo';

interface AdultWarningBannerProps {
  className?: string;
}

/**
 * Cảnh báo nội dung 18+ rõ ràng, không popup che nội dung
 */
export const AdultWarningBanner: React.FC<AdultWarningBannerProps> = ({ className = '' }) => (
  <div
    role="note"
    aria-label="Cảnh báo độ tuổi 18+"
    className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs leading-relaxed ${className}`}
  >
    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
    <p>
      <strong className="text-rose-300 font-bold">Cảnh báo 18+:</strong> Tác phẩm có thể chứa
      yếu tố trưởng thành, tâm lý nặng hoặc tình tiết nhạy cảm. Chỉ phù hợp với độc giả từ đủ
      18 tuổi trở lên.
    </p>
  </div>
);

interface DetailSeoEnhancementsProps {
  title: string;
  editorialText?: string;
  genres?: string[];
  country?: string;
  faqs?: FaqItem[];
  onSelectGenre?: (genre: string) => void;
  onSelectCountry?: (countrySlug: string, countryName: string) => void;
  relatedSlot?: React.ReactNode;
}

/**
 * Hiển thị bài giới thiệu SEO (mo_ta_seo nếu có) và khu vực gợi ý cùng thể loại/tác giả.
 */
export const DetailSeoEnhancements: React.FC<DetailSeoEnhancementsProps> = ({
  title,
  editorialText,
  relatedSlot,
}) => {
  // Đảm bảo không giữ schema FAQPage khi phần FAQ đã bị gỡ khỏi giao diện
  useEffect(() => {
    setJsonLd('schema-faq-jsonld', null);
  }, []);

  const cleanEditorial = (editorialText || '').trim();

  if (!cleanEditorial && !relatedSlot) {
    return null;
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Bài giới thiệu / Review SEO từ cột mo_ta_seo */}
      {cleanEditorial && (
        <section className="rounded-3xl bg-[#090d24]/85 border border-purple-500/20 p-5 sm:p-6 shadow-xl">
          <h2 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-pink-400 shrink-0" />
            <span>Giới thiệu &amp; Đánh giá {title}</span>
          </h2>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line space-y-2">
            {cleanEditorial}
          </div>
        </section>
      )}

      {/* Tác phẩm liên quan (cùng thể loại / cùng tác giả) */}
      {relatedSlot}
    </div>
  );
};
