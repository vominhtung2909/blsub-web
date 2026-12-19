export const DEFAULT_MOVIE_POSTER = 'https://placehold.co/300x450/090d1f/38bdf8?text=Phim+BL';
export const DEFAULT_COMIC_COVER = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80';
export const DEFAULT_NOVEL_COVER = 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80';
export const DEFAULT_AVATAR = 'https://api.dicebear.com/7.x/bottts/svg?seed=BLSub';

/**
 * Returns a guaranteed non-empty image URL.
 * If the provided src is null, undefined, empty string (""), or whitespace,
 * it returns the provided fallback URL to avoid React empty-string src warnings.
 */
export function getSafeImageSrc(
  src?: string | null,
  fallback: string = DEFAULT_MOVIE_POSTER
): string {
  if (typeof src === 'string' && src.trim() !== '') {
    return src.trim();
  }
  return fallback;
}
