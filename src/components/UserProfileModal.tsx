import React, { useState } from 'react';
import {
  X,
  User,
  Bookmark,
  History,
  Sparkles,
  ShieldCheck,
  Edit2,
  Check,
  BookOpen,
  Book,
  Film,
  Award,
  Settings,
  Heart,
} from 'lucide-react';
import {
  getUserProfile,
  saveUserProfile,
  PRESET_AVATARS,
  UserProfile,
} from '../services/userProfile';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFavorites: (tab?: 'favorites' | 'history') => void;
  savedCounts: {
    movies: number;
    comics: number;
    novels: number;
    total: number;
  };
  historyCounts: {
    movies: number;
    reading: number;
    total: number;
  };
  onProfileUpdated?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  onOpenFavorites,
  savedCounts,
  historyCounts,
  onProfileUpdated,
}) => {
  const [profile, setProfile] = useState<UserProfile>(() => getUserProfile());
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [bioInput, setBioInput] = useState(profile.bio);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  if (!isOpen) return null;

  const handleSaveProfile = () => {
    const updated = saveUserProfile({
      name: nameInput.trim() || 'Mọt Phim BLSub',
      bio: bioInput.trim(),
    });
    setProfile(updated);
    setIsEditingName(false);
    if (onProfileUpdated) onProfileUpdated();
  };

  const handleSelectAvatar = (url: string) => {
    const updated = saveUserProfile({ avatar: url });
    setProfile(updated);
    setShowAvatarPicker(false);
    if (onProfileUpdated) onProfileUpdated();
  };

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#070a1e] border border-purple-500/30 rounded-3xl shadow-[0_0_50px_rgba(236,72,153,0.25)] flex flex-col overflow-hidden">
        {/* Banner Cover Top */}
        <div className="h-28 sm:h-32 w-full relative bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-500 p-4 flex items-start justify-between">
          <div className="flex items-center gap-2 text-white/90 text-xs font-bold bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>BLSub Member #{profile.joinedYear}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Content Body */}
        <div className="px-5 sm:px-6 pb-6 pt-0 relative -mt-12 space-y-5">
          {/* Avatar and Info Header */}
          <div className="flex items-end justify-between gap-3">
            <div className="relative group">
              <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[#090d26] border-4 border-[#070a1e] shadow-2xl p-0.5">
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="w-full h-full object-cover rounded-[12px]"
                  referrerPolicy="no-referrer"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                title="Đổi ảnh đại diện"
                className="absolute bottom-0 right-0 w-7 h-7 rounded-xl btn-dammy text-white flex items-center justify-center shadow-md cursor-pointer hover:scale-105 transition-transform"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-amber-500 to-pink-500 text-white shadow-md">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{profile.vipTier} VIP</span>
              </span>
            </div>
          </div>

          {/* Avatar Preset Picker (Expandable) */}
          {showAvatarPicker && (
            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-2 animate-in fade-in">
              <p className="text-xs text-slate-300 font-bold">Chọn ảnh đại diện phong cách BL:</p>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_AVATARS.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectAvatar(url)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      profile.avatar === url
                        ? 'border-pink-400 scale-105 shadow-md shadow-pink-500/50'
                        : 'border-transparent hover:border-white/50 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="Preset avatar" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Name & Bio Editor */}
          <div>
            {isEditingName ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={35}
                  placeholder="Tên hiển thị của bạn..."
                  className="w-full px-3 py-2 rounded-xl bg-white/10 border border-pink-400/50 text-white text-sm outline-none focus:ring-2 focus:ring-pink-500/40 font-bold"
                />
                <textarea
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  maxLength={120}
                  rows={2}
                  placeholder="Tiểu sử / Giới thiệu bản thân..."
                  className="w-full px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-slate-200 text-xs outline-none focus:border-pink-400 resize-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingName(false)}
                    className="px-3 py-1 rounded-xl text-xs text-slate-300 hover:text-white bg-white/10"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    className="px-3.5 py-1 rounded-xl text-xs font-bold btn-dammy text-white flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Lưu lại
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-white font-heading tracking-tight flex items-center gap-2">
                    <span>{profile.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNameInput(profile.name);
                        setBioInput(profile.bio);
                        setIsEditingName(true);
                      }}
                      title="Chỉnh sửa tên & tiểu sử"
                      className="text-slate-400 hover:text-pink-300 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {profile.bio || 'Chưa cập nhật tiểu sử.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quick Stats Grid: Movies, Comics, Novels */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {/* Phim BL */}
            <div className="p-3 rounded-2xl bg-[#0b0f2a] border border-violet-500/20 flex flex-col items-center justify-center text-center">
              <Film className="w-4 h-4 text-violet-400 mb-1" />
              <span className="text-xs text-slate-400">Phim BL</span>
              <span className="text-base sm:text-lg font-black text-white mt-0.5">
                {savedCounts.movies}
              </span>
              <span className="text-[10px] text-violet-300">Đã lưu</span>
            </div>

            {/* Truyện Tranh */}
            <div className="p-3 rounded-2xl bg-[#0b0f2a] border border-cyan-500/20 flex flex-col items-center justify-center text-center">
              <BookOpen className="w-4 h-4 text-cyan-400 mb-1" />
              <span className="text-xs text-slate-400">Truyện Tranh</span>
              <span className="text-base sm:text-lg font-black text-white mt-0.5">
                {savedCounts.comics}
              </span>
              <span className="text-[10px] text-cyan-300">Đã lưu</span>
            </div>

            {/* Tiểu Thuyết */}
            <div className="p-3 rounded-2xl bg-[#0b0f2a] border border-pink-500/20 flex flex-col items-center justify-center text-center">
              <Book className="w-4 h-4 text-pink-400 mb-1" />
              <span className="text-xs text-slate-400">Tiểu Thuyết</span>
              <span className="text-base sm:text-lg font-black text-white mt-0.5">
                {savedCounts.novels}
              </span>
              <span className="text-[10px] text-pink-300">Đã lưu</span>
            </div>
          </div>

          {/* Direct Navigation to Favorites & History */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFavorites('favorites');
              }}
              className="w-full p-3 rounded-2xl bg-gradient-to-r from-pink-500/20 via-purple-500/20 to-cyan-500/20 border border-pink-400/30 hover:border-pink-400 text-white flex items-center justify-between transition-all cursor-pointer group shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <Bookmark className="w-4 h-4 text-pink-400 group-hover:fill-pink-400 transition-colors" />
                <span className="text-xs sm:text-sm font-bold">
                  Kho Phim & Truyện Đã Lưu ({savedCounts.total})
                </span>
              </div>
              <span className="text-[11px] font-bold text-pink-300">Mở kho lưu ➔</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFavorites('history');
              }}
              className="w-full p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white flex items-center justify-between transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2.5">
                <History className="w-4 h-4 text-cyan-400" />
                <span className="text-xs sm:text-sm font-bold">
                  Lịch Sử Xem & Đọc Gần Đây ({historyCounts.total})
                </span>
              </div>
              <span className="text-[11px] text-slate-400 group-hover:text-white">Xem lại ➔</span>
            </button>
          </div>

          {/* Badges / Achievements */}
          <div className="p-3 bg-white/[0.03] rounded-2xl border border-white/5 space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Huy hiệu thành viên</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-violet-950/70 text-violet-300 border border-violet-500/30">
                🎬 Mọt Phim BL
              </span>
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-cyan-950/70 text-cyan-300 border border-cyan-500/30">
                📖 Tín Đồ Webtoon
              </span>
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-pink-950/70 text-pink-300 border border-pink-500/30">
                ✨ Độc Giả Tiểu Thuyết
              </span>
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-950/70 text-amber-300 border border-amber-500/30">
                🌟 Trải Nghiệm Mượt Mà
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
