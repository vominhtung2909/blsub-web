export interface UserProfile {
  name: string;
  avatar: string;
  bio: string;
  vipTier: 'Member' | 'Silver' | 'Gold' | 'Diamond';
  joinedYear: number;
}

export const PRESET_AVATARS = [
  'https://i.postimg.cc/mDbBJ4SG/z6859167247794-6d9c3bca7be3f1d827aeba837e8c845a.jpg',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80',
];

const USER_PROFILE_KEY = 'blsub_user_profile_v1';

export function getUserProfile(): UserProfile {
  if (typeof window === 'undefined') {
    return {
      name: 'Mọt Phim & Truyện BL',
      avatar: PRESET_AVATARS[0],
      bio: 'Yêu thích Boys\' Love, Đam Mỹ, Webtoon ngọt sủng và ngược luyến.',
      vipTier: 'Diamond',
      joinedYear: 2024,
    };
  }

  try {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Error loading user profile', e);
  }

  return {
    name: 'Mọt Phim & Truyện BL',
    avatar: PRESET_AVATARS[0],
    bio: 'Yêu thích Boys\' Love, Đam Mỹ, Webtoon ngọt sủng và ngược luyến.',
    vipTier: 'Diamond',
    joinedYear: 2024,
  };
}

export function saveUserProfile(profile: Partial<UserProfile>): UserProfile {
  const current = getUserProfile();
  const updated: UserProfile = { ...current, ...profile };
  try {
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Error saving user profile', e);
  }
  return updated;
}
