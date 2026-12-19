import React from 'react';
import {
  Heart,
  GraduationCap,
  Target,
  Flame,
  Layers,
  Crown,
  Rocket,
  Sparkles,
  Eye,
  Brain,
  Smile,
  Globe,
  Compass,
  Shield,
  Ghost,
  Atom,
  Wand2,
  Music,
  Film,
  Tv,
  Clapperboard,
  Zap,
} from 'lucide-react';

export interface CategoryStyle {
  sticker: string;
  badgeBg: string;
  borderColor: string;
  textColor: string;
  glowShadow: string;
  gradient: string;
  description: string;
  iconBg: string;
  iconBorder: string;
  iconColor: string;
  icon: React.ReactNode;
}

export const GENRE_STYLE_MAP: Record<string, CategoryStyle> = {
  'tinh-cam': {
    sticker: '💖',
    icon: <Heart className="w-4 h-4 text-pink-400" />,
    badgeBg: 'bg-pink-500/10',
    borderColor: 'border-pink-500/30',
    textColor: 'text-pink-300',
    glowShadow: 'shadow-[0_0_15px_rgba(244,114,182,0.25)]',
    gradient: 'from-pink-600 via-rose-500 to-red-500',
    description: 'Lãng mạn, ngọt ngào, tình yêu',
    iconBg: 'bg-pink-500/10',
    iconBorder: 'border-pink-500/40',
    iconColor: 'text-pink-400',
  },
  'hoc-duong': {
    sticker: '🏫',
    icon: <GraduationCap className="w-4 h-4 text-sky-400" />,
    badgeBg: 'bg-sky-500/10',
    borderColor: 'border-sky-500/30',
    textColor: 'text-sky-300',
    glowShadow: 'shadow-[0_0_15px_rgba(56,189,248,0.25)]',
    gradient: 'from-sky-600 via-blue-500 to-teal-500',
    description: 'Vườn trường, áo trắng, mối tình đầu',
    iconBg: 'bg-sky-500/10',
    iconBorder: 'border-sky-500/40',
    iconColor: 'text-sky-400',
  },
  'toi-pham': {
    sticker: '🎯',
    icon: <Target className="w-4 h-4 text-amber-400" />,
    badgeBg: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    textColor: 'text-amber-300',
    glowShadow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
    gradient: 'from-amber-600 via-orange-600 to-yellow-600',
    description: 'Phá án, hình sự, gay cấn & hồi hộp',
    iconBg: 'bg-amber-500/10',
    iconBorder: 'border-amber-500/40',
    iconColor: 'text-amber-400',
  },
  'hanh-dong': {
    sticker: '🔥',
    icon: <Flame className="w-4 h-4 text-rose-400" />,
    badgeBg: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
    textColor: 'text-rose-300',
    glowShadow: 'shadow-[0_0_15px_rgba(244,63,94,0.25)]',
    gradient: 'from-rose-600 via-red-600 to-amber-600',
    description: 'Hành động, gay cấn & kịch tính',
    iconBg: 'bg-rose-500/10',
    iconBorder: 'border-rose-500/40',
    iconColor: 'text-rose-400',
  },
  'hien-dai': {
    sticker: '🏙️',
    icon: <Layers className="w-4 h-4 text-sky-400" />,
    badgeBg: 'bg-sky-500/10',
    borderColor: 'border-sky-500/30',
    textColor: 'text-sky-300',
    glowShadow: 'shadow-[0_0_15px_rgba(56,189,248,0.25)]',
    gradient: 'from-sky-600 via-blue-600 to-indigo-600',
    description: 'Bối cảnh đô thị, công sở hiện đại',
    iconBg: 'bg-sky-500/10',
    iconBorder: 'border-sky-500/40',
    iconColor: 'text-sky-400',
  },
  'co-trang': {
    sticker: '👑',
    icon: <Crown className="w-4 h-4 text-yellow-400" />,
    badgeBg: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/30',
    textColor: 'text-yellow-300',
    glowShadow: 'shadow-[0_0_15px_rgba(234,179,8,0.25)]',
    gradient: 'from-amber-600 via-orange-600 to-yellow-700',
    description: 'Kiếm hiệp, cung đấu, lịch sử',
    iconBg: 'bg-yellow-500/10',
    iconBorder: 'border-yellow-500/40',
    iconColor: 'text-yellow-400',
  },
  'vien-tuong': {
    sticker: '🚀',
    icon: <Rocket className="w-4 h-4 text-teal-400" />,
    badgeBg: 'bg-teal-500/10',
    borderColor: 'border-teal-500/30',
    textColor: 'text-teal-300',
    glowShadow: 'shadow-[0_0_15px_rgba(20,184,166,0.25)]',
    gradient: 'from-teal-600 via-cyan-600 to-blue-600',
    description: 'Sci-Fi, vũ trụ & tương lai',
    iconBg: 'bg-teal-500/10',
    iconBorder: 'border-teal-500/40',
    iconColor: 'text-teal-400',
  },
  'thanh-xuan': {
    sticker: '🌸',
    icon: <Sparkles className="w-4 h-4 text-lime-400" />,
    badgeBg: 'bg-lime-500/10',
    borderColor: 'border-lime-500/30',
    textColor: 'text-lime-300',
    glowShadow: 'shadow-[0_0_15px_rgba(132,204,22,0.25)]',
    gradient: 'from-lime-600 via-emerald-500 to-teal-500',
    description: 'Ký ức tuổi trẻ rực rỡ và nồng nhiệt',
    iconBg: 'bg-lime-500/10',
    iconBorder: 'border-lime-500/40',
    iconColor: 'text-lime-400',
  },
  'bi-an': {
    sticker: '👁️',
    icon: <Eye className="w-4 h-4 text-indigo-400" />,
    badgeBg: 'bg-indigo-500/10',
    borderColor: 'border-indigo-500/30',
    textColor: 'text-indigo-300',
    glowShadow: 'shadow-[0_0_15px_rgba(99,102,241,0.25)]',
    gradient: 'from-indigo-900 via-purple-900 to-slate-900',
    description: 'Trinh thám, phá án, bí ẩn',
    iconBg: 'bg-indigo-500/10',
    iconBorder: 'border-indigo-500/40',
    iconColor: 'text-indigo-400',
  },
  'tam-ly': {
    sticker: '🧠',
    icon: <Brain className="w-4 h-4 text-purple-400" />,
    badgeBg: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
    textColor: 'text-purple-300',
    glowShadow: 'shadow-[0_0_15px_rgba(168,85,247,0.25)]',
    gradient: 'from-purple-600 via-indigo-600 to-pink-600',
    description: 'Sâu sắc, lắng đọng cảm xúc',
    iconBg: 'bg-purple-500/10',
    iconBorder: 'border-purple-500/40',
    iconColor: 'text-purple-400',
  },
  'hai-huoc': {
    sticker: '😄',
    icon: <Smile className="w-4 h-4 text-amber-400" />,
    badgeBg: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    textColor: 'text-amber-300',
    glowShadow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
    gradient: 'from-violet-600 via-purple-500 to-pink-500',
    description: 'Vui nhộn, hóm hỉnh, giải trí',
    iconBg: 'bg-amber-500/10',
    iconBorder: 'border-amber-500/40',
    iconColor: 'text-amber-400',
  },
  // Additional fallback styles
  'dam-my': {
    sticker: '✨',
    icon: <Sparkles className="w-4 h-4 text-fuchsia-400" />,
    badgeBg: 'bg-fuchsia-500/10',
    borderColor: 'border-fuchsia-500/30',
    textColor: 'text-fuchsia-300',
    glowShadow: 'shadow-[0_0_15px_rgba(217,70,239,0.25)]',
    gradient: 'from-fuchsia-600 to-pink-500',
    description: 'Tình cảm boy love, thanh xuân',
    iconBg: 'bg-fuchsia-500/10',
    iconBorder: 'border-fuchsia-500/40',
    iconColor: 'text-fuchsia-400',
  },
  'vo-thuat': {
    sticker: '🛡️',
    icon: <Shield className="w-4 h-4 text-amber-500" />,
    badgeBg: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    textColor: 'text-amber-300',
    glowShadow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
    gradient: 'from-amber-600 to-orange-600',
    description: 'Kungfu, võ thuật đỉnh cao',
    iconBg: 'bg-amber-500/10',
    iconBorder: 'border-amber-500/40',
    iconColor: 'text-amber-500',
  },
  'phieu-luu': {
    sticker: '🧭',
    icon: <Compass className="w-4 h-4 text-emerald-400" />,
    badgeBg: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    textColor: 'text-emerald-300',
    glowShadow: 'shadow-[0_0_15px_rgba(16,185,129,0.25)]',
    gradient: 'from-emerald-600 to-teal-600',
    description: 'Khám phá, thám hiểm mạo hiểm',
    iconBg: 'bg-emerald-500/10',
    iconBorder: 'border-emerald-500/40',
    iconColor: 'text-emerald-400',
  },
  'khoa-hoc': {
    sticker: '⚛️',
    icon: <Atom className="w-4 h-4 text-cyan-400" />,
    badgeBg: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
    textColor: 'text-cyan-300',
    glowShadow: 'shadow-[0_0_15px_rgba(6,182,212,0.25)]',
    gradient: 'from-cyan-600 to-blue-600',
    description: 'Khoa học, công nghệ hiện đại',
    iconBg: 'bg-cyan-500/10',
    iconBorder: 'border-cyan-500/40',
    iconColor: 'text-cyan-400',
  },
  'than-thoai': {
    sticker: '🪄',
    icon: <Wand2 className="w-4 h-4 text-fuchsia-400" />,
    badgeBg: 'bg-fuchsia-500/10',
    borderColor: 'border-fuchsia-500/30',
    textColor: 'text-fuchsia-300',
    glowShadow: 'shadow-[0_0_15px_rgba(217,70,239,0.25)]',
    gradient: 'from-fuchsia-600 to-purple-600',
    description: 'Tiên hiệp, phép thuật huyền bí',
    iconBg: 'bg-fuchsia-500/10',
    iconBorder: 'border-fuchsia-500/40',
    iconColor: 'text-fuchsia-400',
  },
  'chinh-kich': {
    sticker: '📚',
    icon: <Layers className="w-4 h-4 text-indigo-400" />,
    badgeBg: 'bg-indigo-500/10',
    borderColor: 'border-indigo-500/30',
    textColor: 'text-indigo-300',
    glowShadow: 'shadow-[0_0_15px_rgba(99,102,241,0.25)]',
    gradient: 'from-indigo-600 to-violet-600',
    description: 'Kịch tính, đời thực, nhân văn',
    iconBg: 'bg-indigo-500/10',
    iconBorder: 'border-indigo-500/40',
    iconColor: 'text-indigo-400',
  },
  'kinh-di': {
    sticker: '👻',
    icon: <Ghost className="w-4 h-4 text-purple-400" />,
    badgeBg: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
    textColor: 'text-purple-300',
    glowShadow: 'shadow-[0_0_15px_rgba(168,85,247,0.25)]',
    gradient: 'from-purple-900 to-rose-900',
    description: 'Rùng rợn, giật gân, hồi hộp',
    iconBg: 'bg-purple-500/10',
    iconBorder: 'border-purple-500/40',
    iconColor: 'text-purple-400',
  },
  'am-nhac': {
    sticker: '🎵',
    icon: <Music className="w-4 h-4 text-rose-400" />,
    badgeBg: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
    textColor: 'text-rose-300',
    glowShadow: 'shadow-[0_0_15px_rgba(244,63,94,0.25)]',
    gradient: 'from-rose-600 to-pink-600',
    description: 'Giai điệu, thần tượng & cảm xúc',
    iconBg: 'bg-rose-500/10',
    iconBorder: 'border-rose-500/40',
    iconColor: 'text-rose-400',
  },
};

export const COUNTRY_STYLE_MAP: Record<string, CategoryStyle> = {
  'trung-quoc': {
    sticker: '🇨🇳',
    icon: <Globe className="w-4 h-4 text-red-400" />,
    badgeBg: 'bg-red-500/10',
    borderColor: 'border-red-500/30',
    textColor: 'text-red-300',
    glowShadow: 'shadow-[0_0_15px_rgba(239,68,68,0.25)]',
    gradient: 'from-red-600 to-rose-600',
    description: 'C-Drama • Hoa Ngữ • Cổ Trang',
    iconBg: 'bg-red-500/10',
    iconBorder: 'border-red-500/40',
    iconColor: 'text-red-400',
  },
  'han-quoc': {
    sticker: '🇰🇷',
    icon: <Globe className="w-4 h-4 text-sky-400" />,
    badgeBg: 'bg-sky-500/10',
    borderColor: 'border-sky-500/30',
    textColor: 'text-sky-300',
    glowShadow: 'shadow-[0_0_15px_rgba(56,189,248,0.25)]',
    gradient: 'from-sky-600 to-blue-600',
    description: 'K-Drama • Hallyu • Tình Cảm',
    iconBg: 'bg-sky-500/10',
    iconBorder: 'border-sky-500/40',
    iconColor: 'text-sky-400',
  },
  'nhat-ban': {
    sticker: '🇯🇵',
    icon: <Globe className="w-4 h-4 text-pink-400" />,
    badgeBg: 'bg-pink-500/10',
    borderColor: 'border-pink-500/30',
    textColor: 'text-pink-300',
    glowShadow: 'shadow-[0_0_15px_rgba(244,114,182,0.25)]',
    gradient: 'from-pink-600 to-rose-600',
    description: 'Anime • J-Drama • Live Action',
    iconBg: 'bg-pink-500/10',
    iconBorder: 'border-pink-500/40',
    iconColor: 'text-pink-400',
  },
  'au-my': {
    sticker: '🇺🇸',
    icon: <Globe className="w-4 h-4 text-indigo-400" />,
    badgeBg: 'bg-indigo-500/10',
    borderColor: 'border-indigo-500/30',
    textColor: 'text-indigo-300',
    glowShadow: 'shadow-[0_0_15px_rgba(99,102,241,0.25)]',
    gradient: 'from-indigo-600 to-blue-600',
    description: 'Hollywood • US-UK • Bom Tấn',
    iconBg: 'bg-indigo-500/10',
    iconBorder: 'border-indigo-500/40',
    iconColor: 'text-indigo-400',
  },
  'thai-lan': {
    sticker: '🇹🇭',
    icon: <Globe className="w-4 h-4 text-amber-400" />,
    badgeBg: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    textColor: 'text-amber-300',
    glowShadow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
    gradient: 'from-amber-600 to-yellow-600',
    description: 'T-Drama • Lakorn • Hài Hước',
    iconBg: 'bg-amber-500/10',
    iconBorder: 'border-amber-500/40',
    iconColor: 'text-amber-400',
  },
  'dai-loan': {
    sticker: '🇹🇼',
    icon: <Globe className="w-4 h-4 text-emerald-400" />,
    badgeBg: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    textColor: 'text-emerald-300',
    glowShadow: 'shadow-[0_0_15px_rgba(16,185,129,0.25)]',
    gradient: 'from-emerald-600 to-teal-600',
    description: 'BL Đài Loan • Tình Cảm • Tiên Phong',
    iconBg: 'bg-emerald-500/10',
    iconBorder: 'border-emerald-500/40',
    iconColor: 'text-emerald-400',
  },
  'viet-nam': {
    sticker: '🇻🇳',
    icon: <Globe className="w-4 h-4 text-rose-400" />,
    badgeBg: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
    textColor: 'text-rose-300',
    glowShadow: 'shadow-[0_0_15px_rgba(244,63,94,0.25)]',
    gradient: 'from-rose-600 to-red-600',
    description: 'BL Việt Nam • Gần Gũi • Đặc Sắc',
    iconBg: 'bg-rose-500/10',
    iconBorder: 'border-rose-500/40',
    iconColor: 'text-rose-400',
  },
  'hong-kong': {
    sticker: '🇭🇰',
    icon: <Globe className="w-4 h-4 text-orange-400" />,
    badgeBg: 'bg-orange-500/10',
    borderColor: 'border-orange-500/30',
    textColor: 'text-orange-300',
    glowShadow: 'shadow-[0_0_15px_rgba(249,115,22,0.25)]',
    gradient: 'from-orange-600 to-amber-600',
    description: 'HK Cinema • Độc Đáo • Hoài Niệm',
    iconBg: 'bg-orange-500/10',
    iconBorder: 'border-orange-500/40',
    iconColor: 'text-orange-400',
  },
  'quoc-gia-khac': {
    sticker: '🌏',
    icon: <Globe className="w-4 h-4 text-cyan-400" />,
    badgeBg: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
    textColor: 'text-cyan-300',
    glowShadow: 'shadow-[0_0_15px_rgba(6,182,212,0.25)]',
    gradient: 'from-cyan-600 to-sky-600',
    description: 'Toàn Cầu • Quốc Tế • Đa Dạng',
    iconBg: 'bg-cyan-500/10',
    iconBorder: 'border-cyan-500/40',
    iconColor: 'text-cyan-400',
  },
};

const DYNAMIC_GENRE_PALETTES = [
  {
    icon: <Sparkles className="w-4 h-4 text-violet-400" />,
    badgeBg: 'bg-violet-500/10',
    borderColor: 'border-violet-500/30',
    textColor: 'text-violet-300',
    glowShadow: 'shadow-[0_0_15px_rgba(168,85,247,0.25)]',
    gradient: 'from-violet-600 to-purple-500',
    description: 'Đặc sắc, cuốn hút & hấp dẫn',
    iconBg: 'bg-violet-500/10',
    iconBorder: 'border-violet-500/40',
    iconColor: 'text-violet-400',
  },
  {
    icon: <Zap className="w-4 h-4 text-cyan-400" />,
    badgeBg: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
    textColor: 'text-cyan-300',
    glowShadow: 'shadow-[0_0_15px_rgba(6,182,212,0.25)]',
    gradient: 'from-cyan-600 to-sky-500',
    description: 'Chất lượng cao, nội dung phong phú',
    iconBg: 'bg-cyan-500/10',
    iconBorder: 'border-cyan-500/40',
    iconColor: 'text-cyan-400',
  },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getCategoryStyle(
  slug: string,
  name: string,
  type: 'genre' | 'country' | 'type' = 'genre'
): CategoryStyle {
  const cleanSlug = (slug || '').toLowerCase().trim();
  const cleanName = (name || '').toLowerCase().trim();

  if (type === 'country') {
    if (COUNTRY_STYLE_MAP[cleanSlug]) return COUNTRY_STYLE_MAP[cleanSlug];
    for (const [k, v] of Object.entries(COUNTRY_STYLE_MAP)) {
      if (cleanName.includes(k.replace(/-/g, ' ')) || cleanSlug.includes(k)) {
        return v;
      }
    }
    // Fallback country style with Globe icon
    return {
      sticker: '🌏',
      icon: <Globe className="w-4 h-4 text-cyan-400" />,
      badgeBg: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/30',
      textColor: 'text-cyan-300',
      glowShadow: 'shadow-[0_0_15px_rgba(6,182,212,0.25)]',
      gradient: 'from-cyan-600 to-sky-600',
      description: `${name} • Phim BL Đặc Sắc`,
      iconBg: 'bg-cyan-500/10',
      iconBorder: 'border-cyan-500/40',
      iconColor: 'text-cyan-400',
    };
  }

  if (GENRE_STYLE_MAP[cleanSlug]) return GENRE_STYLE_MAP[cleanSlug];
  for (const [k, v] of Object.entries(GENRE_STYLE_MAP)) {
    if (cleanName.includes(k.replace(/-/g, ' ')) || cleanSlug.includes(k)) {
      return v;
    }
  }

  // Fallback deterministic palette
  const hash = hashString(cleanSlug || cleanName);
  const selected = DYNAMIC_GENRE_PALETTES[hash % DYNAMIC_GENRE_PALETTES.length];
  return {
    sticker: '✨',
    ...selected,
    description: selected.description || `${name} đặc sắc`,
  };
}
