import React from 'react';
import {
  Film,
  Sparkles,
  Zap,
  BookmarkCheck,
  Atom,
  MessageSquare,
  ArrowRight,
  Tv,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface CosmicFeaturesSectionProps {
  onSelectCategory?: (type: 'type' | 'genre' | 'country', value: string, label: string) => void;
  onOpenFavorites?: () => void;
}

export const CosmicFeaturesSection: React.FC<CosmicFeaturesSectionProps> = ({
  onSelectCategory,
  onOpenFavorites,
}) => {
  const { t } = useLanguage();

  const features = [
    {
      id: 'multi-universe',
      icon: Film,
      title: 'Kho Phim BL Đa Vũ Trụ',
      description:
        'Thái Lan, Hàn Quốc, Trung Quốc, Nhật Bản, Đài Loan và Âu Mỹ được cập nhật liên tục mỗi ngày với đầy đủ thể loại.',
      iconBg: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
      glow: 'group-hover:border-violet-500/50 group-hover:shadow-[0_0_30px_rgba(139,92,246,0.25)]',
      tag: '400+ Tác Phẩm',
      action: () => onSelectCategory && onSelectCategory('type', 'phim-bo', 'Phim Bộ BL'),
    },
    {
      id: 'vietsub-precision',
      icon: Sparkles,
      title: 'Phụ Đề Vietsub Chuẩn Xác',
      description:
        'Bản dịch phụ đề mượt mà, sâu sắc, truyền tải trọn vẹn cảm xúc và phong vị tác phẩm văn hóa của từng quốc gia.',
      iconBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      glow: 'group-hover:border-cyan-500/50 group-hover:shadow-[0_0_30px_rgba(56,189,248,0.25)]',
      tag: '100% Vietsub',
      action: () => onSelectCategory && onSelectCategory('type', 'phim-moi-cap-nhat', 'Phim Mới Cập Nhật'),
    },
    {
      id: 'high-speed-streaming',
      icon: Zap,
      title: 'Pipeline Streaming Siêu Tốc',
      description:
        'Hạ tầng truyền tải đa luồng tối ưu hóa tốc độ tải video, hỗ trợ chất lượng Full HD 1080p và 4K mượt mà, không quảng cáo khó chịu.',
      iconBg: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
      glow: 'group-hover:border-pink-500/50 group-hover:shadow-[0_0_30px_rgba(236,72,153,0.25)]',
      tag: '0s Độ Trễ',
      action: () => onSelectCategory && onSelectCategory('type', 'phim-le', 'Phim Lẻ BL'),
    },
    {
      id: 'smart-sync',
      icon: BookmarkCheck,
      title: 'Tủ Phim & Lịch Sử Tự Động',
      description:
        'Tự động ghi nhớ tập phim và mốc thời gian đang xem dở, quản lý danh sách yêu thích dễ dàng chỉ với 1 lần bấm.',
      iconBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      glow: 'group-hover:border-emerald-500/50 group-hover:shadow-[0_0_30px_rgba(16,185,129,0.25)]',
      tag: 'Tự Động Hóa',
      action: () => onOpenFavorites && onOpenFavorites(),
    },
    {
      id: 'cosmic-ui',
      icon: Atom,
      title: 'Giao Diện Thiên Hà Độc Quyền',
      description:
        'Thiết kế Cosmic Dark Mode với hiệu ứng Glassmorphism và bụi tinh vân phát sáng, bảo vệ mắt khi xem phim đêm khuya.',
      iconBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      glow: 'group-hover:border-amber-500/50 group-hover:shadow-[0_0_30px_rgba(245,158,11,0.25)]',
      tag: 'Cosmic Theme',
      action: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
    },
    {
      id: 'community-telegram',
      icon: MessageSquare,
      title: 'Cộng Đồng Telegram 24/7',
      description:
        'Tham gia kênh Telegram độc quyền để nhận thông báo tập mới ngay lập tức, thảo luận và giao lưu cùng các hủ nam/hủ nữ.',
      iconBg: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      glow: 'group-hover:border-blue-500/50 group-hover:shadow-[0_0_30px_rgba(59,130,246,0.25)]',
      tag: 'Hỗ Trợ 24/7',
      action: () => window.open('https://t.me/+NikcMc8yA4JlM2Y1', '_blank'),
    },
  ];

  return (
    <section className="relative w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-12 sm:py-16 overflow-hidden">
      {/* Section Header (Matching Screenshot 3 "TÍNH NĂNG NỔI BẬT") */}
      <div className="text-center space-y-3 mb-10 sm:mb-12 relative z-10 max-w-4xl mx-auto">
        <span className="text-cyan-400 font-bold text-xs sm:text-sm uppercase tracking-widest font-heading drop-shadow-[0_0_10px_rgba(56,189,248,0.5)]">
          TÍNH NĂNG VŨ TRỤ NỔI BẬT
        </span>
        <h2 className="text-lg sm:text-3xl md:text-4xl lg:text-5xl font-semibold text-white tracking-normal font-heading leading-tight">
          Mọi thứ bạn cần để tận hưởng thế giới{' '}
          <span className="bg-gradient-to-r from-violet-400 via-pink-300 to-cyan-300 bg-clip-text text-transparent">
            Phim Đam Mỹ đỉnh cao
          </span>
        </h2>
        <p className="text-xs sm:text-sm md:text-base text-purple-200/70 leading-relaxed max-w-3xl mx-auto">
          BLSub kết hợp công nghệ streaming siêu tốc, kho phim đa quốc gia và hệ thống phụ đề thông minh để mang lại trải nghiệm xem phim hoàn hảo.
        </p>
      </div>

      {/* 6 Feature Bento Cards Grid (Matching Screenshot 3) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 2xl:gap-8 relative z-10">
        {features.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              onClick={item.action}
              className={`group relative p-6 sm:p-7 rounded-2xl bg-[#090d24]/80 hover:bg-[#0d1230]/90 border border-purple-500/20 backdrop-blur-xl transition-all duration-300 cursor-pointer flex flex-col justify-between ${item.glow} hover:-translate-y-1`}
            >
              {/* Top Row: Icon Squircle + Tag Badge */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center border ${item.iconBg} shadow-inner transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/15 text-cyan-300 border border-cyan-400/30 tracking-wider">
                  {item.tag}
                </span>
              </div>

              {/* Title & Description */}
              <div className="space-y-2 mb-4">
                <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-cyan-200 transition-colors font-heading">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300/80 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Bottom Action Link */}
              <div className="pt-2 flex items-center gap-1.5 text-xs font-bold text-cyan-400 group-hover:text-cyan-300 transition-colors">
                <span>Khám phá ngay</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
