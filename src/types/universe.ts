import { MovieItem } from './movie';
import { ComicItem } from './comic';
import { NovelItem } from './novel';

export type UniverseMediaType = 'all' | 'movies' | 'comics' | 'novels';

export interface UniversalGenre {
  name: string;
  slug: string;
  color: string;
  description: string;
  iconName?: string;
}

export const UNIVERSAL_GENRES: UniversalGenre[] = [
  { name: 'Cổ Trang', slug: 'co-trang', color: '#f59e0b', description: 'Cung đình, kiếm hiệp, giang hồ tiên hiệp' },
  { name: 'Hiện Đại', slug: 'hien-dai', color: '#38bdf8', description: 'Đô thị, công sở, tình cảm lãng mạn' },
  { name: 'Trọng Sinh', slug: 'trong-sinh', color: '#a855f7', description: 'Tái sinh làm lại cuộc đời, vương giả trở lại' },
  { name: 'ABO (Alpha/Omega)', slug: 'abo', color: '#ec4899', description: 'Thế giới tin tức tố phân hóa đặc biệt' },
  { name: 'Ngọt Sủng', slug: 'ngot-sung', color: '#f43f5e', description: 'Ngọt ngào vô hạn, cưng chiều hết mực' },
  { name: 'Ngược Tâm', slug: 'nguoc-tam', color: '#6366f1', description: 'Trắc trở đau lòng, gương vỡ lại lành' },
  { name: 'Học Đường', slug: 'hoc-duong', color: '#10b981', description: 'Thanh xuân vườn trường, mối tình đầu' },
  { name: 'Giới Giải Trí', slug: 'gioi-giai-tri', color: '#e11d48', description: 'Ảnh đế, minh tinh, hào quang showbiz' },
  { name: 'Huyền Huyễn', slug: 'huyen-huyen', color: '#8b5cf6', description: 'Phép thuật, ma pháp, tu tiên kỳ ảo' },
  { name: 'Kinh Dị / Huyền Nghi', slug: 'kinh-di', color: '#ef4444', description: 'Tâm linh kinh dị, phá án ly kỳ, nghẹt thở' },
];

export interface UnifiedSearchResult {
  movies: MovieItem[];
  comics: ComicItem[];
  novels: NovelItem[];
  total: number;
}
