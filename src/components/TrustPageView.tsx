import React, { useEffect } from 'react';
import { ArrowLeft, ShieldCheck, Mail, FileText, Scale, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SeoBreadcrumb } from './SeoBreadcrumb';
import { injectBreadcrumbSchema, resetDefaultSEO } from '../services/seo';

export type TrustPageType = 'about' | 'contact' | 'privacy' | 'terms' | 'dmca';

interface TrustPageConfig {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ReactNode;
  sections: { heading: string; paragraphs: string[] }[];
}

const TRUST_PAGES: Record<TrustPageType, TrustPageConfig> = {
  about: {
    slug: '/gioi-thieu',
    title: 'Giới thiệu về BLSub',
    subtitle: 'Nền tảng giải trí BL tiếng Việt tối ưu cho trải nghiệm đọc và xem trên di động',
    description:
      'Tìm hiểu về BLSub – nền tảng tổng hợp phim BL Vietsub, truyện tranh BL và tiểu thuyết đam mỹ dành cho cộng đồng người dùng Việt Nam.',
    icon: <Info className="w-6 h-6 text-pink-400" />,
    sections: [
      {
        heading: 'Sứ mệnh biên tập',
        paragraphs: [
          'BLSub được xây dựng nhằm mang lại một không gian gọn nhẹ, dễ sử dụng cho độc giả và khán giả yêu thích thể loại Boys Love (BL / Đam Mỹ) tại Việt Nam. Chúng tôi tập trung vào tốc độ tải nhanh, bố cục thân thiện với điện thoại di động và phân loại tác phẩm rõ ràng theo thể loại, quốc gia, tình trạng cập nhật.',
          'Toàn bộ danh mục phim BL Vietsub, truyện tranh BL (manhua, manhwa, manga) và tiểu thuyết đam mỹ đều được trình bày có cấu trúc kèm tóm tắt nội dung trung thực, giúp người dùng nhanh chóng chọn được tác phẩm phù hợp với sở thích.',
        ],
      },
      {
        heading: 'Tiêu chuẩn chất lượng & an toàn',
        paragraphs: [
          'Chúng tôi không chèn popup che nội dung, không tạo thông tin đánh giá giả mạo và luôn gắn cảnh báo rõ ràng đối với các tác phẩm có yếu tố trưởng thành (18+).',
          'Mọi phản hồi về lỗi hiển thị, sai sót thông tin tác phẩm hoặc góp ý nội dung đều được tiếp nhận qua trang Liên hệ.',
        ],
      },
    ],
  },
  contact: {
    slug: '/lien-he',
    title: 'Liên hệ & Góp ý',
    subtitle: 'Kênh tiếp nhận báo lỗi, đề xuất tác phẩm và trao đổi bản quyền',
    description:
      'Thông tin liên hệ ban biên tập BLSub để báo lỗi tập/chương, đề xuất phim/truyện BL hoặc gửi yêu cầu bản quyền DMCA.',
    icon: <Mail className="w-6 h-6 text-cyan-400" />,
    sections: [
      {
        heading: 'Thông tin liên hệ trực tiếp',
        paragraphs: [
          'Email ban quản trị: contact@blsub.top (hãy thay bằng địa chỉ email quản trị chính thức của bạn trước khi vận hành).',
          'Thời gian phản hồi dự kiến: từ 24 đến 72 giờ làm việc đối với các yêu cầu báo lỗi liên kết, cập nhật thông tin tác phẩm hoặc khiếu nại bản quyền.',
        ],
      },
      {
        heading: 'Nội dung nên cung cấp khi báo lỗi',
        paragraphs: [
          'Vui lòng ghi rõ đường dẫn trang (URL), tên phim hoặc truyện, số tập/chương gặp sự cố và thiết bị bạn đang sử dụng để đội ngũ kiểm tra và khắc phục nhanh nhất.',
          'Đối với yêu cầu gỡ bỏ nội dung vì lý do bản quyền, vui lòng gửi kèm chứng minh quyền sở hữu hợp pháp qua mục Bản quyền / DMCA.',
        ],
      },
    ],
  },
  privacy: {
    slug: '/chinh-sach-bao-mat',
    title: 'Chính sách bảo mật',
    subtitle: 'Minh bạch về dữ liệu trình duyệt và quyền riêng tư của người dùng',
    description:
      'Chính sách bảo mật của BLSub giải thích cách dữ liệu lưu cục bộ trên trình duyệt, cookie phân tích và quyền riêng tư của bạn được bảo vệ.',
    icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
    sections: [
      {
        heading: 'Dữ liệu lưu cục bộ trên thiết bị',
        paragraphs: [
          'Các tính năng như Tủ truyện đã lưu, Lịch sử xem/đọc và tùy chỉnh phông chữ trình đọc được lưu trực tiếp trong bộ nhớ cục bộ (localStorage) trên trình duyệt của bạn. BLSub không yêu cầu cung cấp thông tin cá nhân nhạy cảm để đọc hoặc xem nội dung.',
        ],
      },
      {
        heading: 'Phân tích lưu lượng & bên thứ ba',
        paragraphs: [
          'Website có thể sử dụng công cụ đo lường tiêu chuẩn (như Google Analytics 4) nhằm thống kê lượt truy cập ẩn danh và cải thiện hiệu năng trên điện thoại. Một số hình ảnh hoặc trình phát video được tải từ máy chủ lưu trữ bên thứ ba và tuân theo chính sách riêng tư của nhà cung cấp đó.',
        ],
      },
    ],
  },
  terms: {
    slug: '/dieu-khoan-su-dung',
    title: 'Điều khoản sử dụng',
    subtitle: 'Quy định chung khi truy cập và tương tác trên BLSub',
    description:
      'Điều khoản sử dụng khi đọc truyện tranh BL, tiểu thuyết đam mỹ, xem phim BL Vietsub và bình luận trên nền tảng BLSub.',
    icon: <FileText className="w-6 h-6 text-violet-400" />,
    sections: [
      {
        heading: 'Trách nhiệm về độ tuổi & nội dung',
        paragraphs: [
          'Người dùng cam kết tự kiểm soát độ tuổi khi truy cập các tác phẩm có gắn cảnh báo 18+. Các tác phẩm mang tính chất giải trí hư cấu và không nhằm cổ súy hành vi trái pháp luật hoặc gây hại trong đời thực.',
        ],
      },
      {
        heading: 'Quy tắc cộng đồng',
        paragraphs: [
          'Khi gửi bình luận, vui lòng tôn trọng tác giả, nhóm dịch và các độc giả khác. Nghiêm cấm đăng tải spam, đường dẫn độc hại, ngôn từ thù ghét hoặc tiết lộ nội dung gây ảnh hưởng tới trải nghiệm của người mới đọc.',
        ],
      },
    ],
  },
  dmca: {
    slug: '/ban-quyen-dmca',
    title: 'Bản quyền & DMCA',
    subtitle: 'Chính sách tôn trọng sở hữu trí tuệ và quy trình xử lý gỡ bỏ',
    description:
      'Chính sách bản quyền và quy trình gửi yêu cầu gỡ bỏ DMCA tại BLSub dành cho tác giả, nhà xuất bản và đơn vị nắm giữ bản quyền.',
    icon: <Scale className="w-6 h-6 text-amber-400" />,
    sections: [
      {
        heading: 'Tuyên bố nguồn nội dung',
        paragraphs: [
          'BLSub tôn trọng quyền sở hữu trí tuệ của các tác giả, họa sĩ, nhà xuất bản và đơn vị sản xuất phim. Website đóng vai trò tổng hợp liên kết và thông tin giới thiệu từ các nguồn công khai trên Internet; chúng tôi không tự ý tuyên bố quyền sở hữu đối với tác phẩm của bên thứ ba.',
        ],
      },
      {
        heading: 'Quy trình gửi yêu cầu gỡ bỏ (DMCA)',
        paragraphs: [
          'Nếu bạn là chủ sở hữu bản quyền hoặc đại diện hợp pháp và nhận thấy liên kết/nội dung trên BLSub xâm phạm quyền lợi của mình, vui lòng gửi email tới contact@blsub.top kèm theo: (1) thông tin liên hệ xác thực, (2) URL cụ thể cần gỡ bỏ, (3) bằng chứng quyền sở hữu hợp pháp và (4) tuyên bố thiện chí xác nhận thông tin chính xác.',
          'Sau khi xác minh hợp lệ, chúng tôi sẽ tiến hành gỡ bỏ hoặc ẩn liên kết liên quan trong thời gian sớm nhất (tối đa 48 giờ làm việc).',
        ],
      },
    ],
  },
};

interface TrustPageViewProps {
  pageType: TrustPageType;
  onBackHome: () => void;
}

export const TrustPageView: React.FC<TrustPageViewProps> = ({ pageType, onBackHome }) => {
  const navigate = useNavigate();
  const config = TRUST_PAGES[pageType];

  useEffect(() => {
    resetDefaultSEO(config.title, { description: config.description });
    injectBreadcrumbSchema([
      { name: 'Trang Chủ', url: '/' },
      { name: config.title, url: config.slug },
    ]);
  }, [config]);

  const navItems: { type: TrustPageType; label: string; path: string }[] = [
    { type: 'about', label: 'Giới thiệu', path: '/gioi-thieu' },
    { type: 'contact', label: 'Liên hệ', path: '/lien-he' },
    { type: 'privacy', label: 'Bảo mật', path: '/chinh-sach-bao-mat' },
    { type: 'terms', label: 'Điều khoản', path: '/dieu-khoan-su-dung' },
    { type: 'dmca', label: 'DMCA', path: '/ban-quyen-dmca' },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-[104px] sm:pt-32 pb-16 text-slate-200 space-y-6">
      <SeoBreadcrumb
        items={[
          { name: 'Trang Chủ', url: '/' },
          { name: config.title },
        ]}
      />

      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/70 border border-purple-500/30 text-xs sm:text-sm text-cyan-300 font-semibold cursor-pointer transition-all"
      >
        <ArrowLeft className="w-4 h-4" /> Quay về Trang Chủ
      </button>

      <article className="rounded-3xl bg-[#090d24]/90 border border-purple-500/30 p-6 sm:p-10 shadow-2xl space-y-6">
        <header className="flex items-start gap-4 border-b border-purple-500/20 pb-5">
          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-purple-500/25 flex items-center justify-center shrink-0">
            {config.icon}
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white font-heading">
              {config.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">{config.subtitle}</p>
          </div>
        </header>

        <div className="space-y-6">
          {config.sections.map((section) => (
            <section key={section.heading} className="space-y-2.5">
              <h2 className="text-base sm:text-lg font-semibold text-cyan-200">
                {section.heading}
              </h2>
              {section.paragraphs.map((p, i) => (
                <p key={i} className="text-sm text-slate-300 leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>

        <nav
          aria-label="Các trang thông tin"
          className="pt-5 border-t border-purple-500/20 flex flex-wrap gap-2"
        >
          {navItems.map((item) => (
            <a
              key={item.type}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.path);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                item.type === pageType
                  ? 'bg-pink-500/20 border-pink-400/50 text-pink-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:border-cyan-400/40'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </article>
    </div>
  );
};
