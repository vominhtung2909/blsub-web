import { MovieDetail, MovieItem } from '../types/movie';

/**
 * Định dạng nhãn tập cho phim đã hoàn tất (ví dụ: "Tập 10" -> "Tập 10/10").
 * Giữ nguyên các nhãn đặc biệt như "Full", "Giới thiệu", hoặc nhãn đã có sẵn dấu "/".
 */
export function formatCompletedEpisodeBadge(baseLabel: string, completed: boolean): string {
  const trimmed = String(baseLabel || '').trim();
  if (!trimmed) return '';
  if (!completed || trimmed.includes('/')) return trimmed;

  const singleEpMatch = trimmed.match(/^(tập|tap|ep|episode)\s*(\d+)$/i);
  if (singleEpMatch) {
    return `${singleEpMatch[1]} ${singleEpMatch[2]}/${singleEpMatch[2]}`;
  }

  const rangeEpMatch = trimmed.match(/^(tập|tap|ep|episode)\s*(\d+)\s*[-–]\s*(\d+)$/i);
  if (rangeEpMatch) {
    return `${rangeEpMatch[1]} ${rangeEpMatch[2]}-${rangeEpMatch[3]}/${rangeEpMatch[3]}`;
  }

  return trimmed;
}

/**
 * Lấy nhãn tập hiển thị ở góc poster card:
 * Lấy đúng label của phần tử cuối cùng trong danh sách tập khả dụng
 * (ưu tiên: episodes_x -> episodes_rumble -> episodes_telegram -> episodes_okru -> episodes_doodstream).
 * Nếu phim đã hoàn tất (trang_thai = Hoàn tất), hiển thị dạng "Tập 10/10".
 * Fallback sang movie.current_episode nếu đối tượng là MovieItem rút gọn.
 */
export function getPosterEpisodeBadge(movie: MovieItem | MovieDetail): string {
  const detail = movie as Partial<MovieDetail>;
  const lists = [
    detail.episodes_x,
    detail.episodes_rumble,
    detail.episodes_telegram,
    detail.episodes_okru,
    detail.episodes_doodstream,
  ];

  let baseLabel = '';
  for (const list of lists) {
    if (Array.isArray(list) && list.length > 0) {
      const lastEp = list[list.length - 1] as { title?: string; Title?: string; name?: string } | undefined;
      if (lastEp) {
        const label = String(lastEp.title ?? lastEp.Title ?? lastEp.name ?? '').trim();
        if (label) {
          baseLabel = label;
          break;
        }
      }
    }
  }

  if (!baseLabel) {
    baseLabel = String(movie.current_episode || '').trim();
  }

  return formatCompletedEpisodeBadge(baseLabel, isMovieCompleted(movie));
}

/**
 * Checks if a movie is completed (hoàn tất) based on trang_thai or quality
 */
export function isMovieCompleted(movie: MovieItem): boolean {
  const rawStatus = (movie.trang_thai || movie.quality || '').toLowerCase().trim();
  return (
    rawStatus.includes('hoàn') ||
    rawStatus.includes('hoan tat') ||
    rawStatus.includes('full') ||
    rawStatus.includes('completed') ||
    rawStatus.includes('end')
  );
}

/**
 * Get distinct styling for status label (cột trang_thai)
 */
export function getStatusBadgeStyle(statusText: string, isCompleted: boolean): string {
  const lower = (statusText || '').toLowerCase().trim();

  if (isCompleted || lower.includes('hoàn') || lower.includes('full')) {
    return 'bg-rose-950/90 text-rose-300 border-rose-500/60 shadow-[0_0_8px_rgba(244,63,94,0.3)]';
  }

  if (lower.includes('trailer') || lower.includes('sắp') || lower.includes('coming')) {
    return 'bg-amber-950/90 text-amber-300 border-amber-500/60 shadow-[0_0_8px_rgba(245,158,11,0.3)]';
  }

  // Đang chiếu / Ongoing (xanh lục emerald sáng nổi bật)
  return 'bg-emerald-950/90 text-emerald-300 border-emerald-500/60 shadow-[0_0_8px_rgba(16,185,129,0.3)]';
}

/**
 * Get distinct styling for type label (cột type) - guaranteed different color from status
 */
export function getTypeBadgeStyle(typeText: string): string {
  const lower = (typeText || '').toLowerCase().trim();

  if (lower.includes('ai')) {
    // Hồng Fuchsia neon cho Phim AI
    return 'bg-fuchsia-950/90 text-fuchsia-300 border-fuchsia-400/60 shadow-[0_0_8px_rgba(217,70,239,0.35)]';
  }

  if (lower.includes('lẻ') || lower.includes('movie')) {
    // Tím Purple đậm cho Phim Lẻ
    return 'bg-purple-950/90 text-purple-300 border-purple-400/60 shadow-[0_0_8px_rgba(168,85,247,0.3)]';
  }

  if (lower.includes('tv') || lower.includes('show')) {
    // Xanh Chàm Indigo cho TV Shows
    return 'bg-indigo-950/90 text-indigo-300 border-indigo-400/60 shadow-[0_0_8px_rgba(99,102,241,0.3)]';
  }

  // Xanh Biển Sky sáng cho Phim Bộ
  return 'bg-sky-950/90 text-sky-300 border-sky-400/60 shadow-[0_0_8px_rgba(56,189,248,0.3)]';
}
