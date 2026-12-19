/**
 * Reading History & Progress Management Service for BLSub
 * Automatically persists to localStorage with multi-device/tab synchronization:
 * - Story slug, category type (comic/novel)
 * - Current reading chapter ID and number
 * - Current chapter title
 * - Last read timestamp (thời gian đọc gần nhất)
 * - List of all read chapters for each story (danh sách các chương đã đọc)
 */

export interface ReadingHistoryItem {
  slug: string;
  type: 'comic' | 'novel';
  title: string;
  cover: string;
  chapterNumber: number;
  chapterId?: string;
  chapterTitle?: string;
  totalChapters?: number;
  lastReadAt: number; // Timestamp in milliseconds
  timestamp: number; // Alias for backward compatibility
  readChapters: number[]; // List of completed/read chapter numbers
}

const READING_HISTORY_KEY = 'blsub_reading_history_v2';
const LEGACY_RECENT_READING_KEY = 'blsub_recent_reading_v1';
const READ_CHAPTERS_MAP_KEY = 'blsub_read_chapters_v1';
const MAX_HISTORY_ITEMS = 30;

/**
 * Helper to safely retrieve legacy read chapters map
 */
function getLegacyReadChaptersMap(): Record<string, number[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(READ_CHAPTERS_MAP_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Helper to safely save legacy read chapters map
 */
function saveLegacyReadChaptersMap(map: Record<string, number[]>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(READ_CHAPTERS_MAP_KEY, JSON.stringify(map));
  } catch (e) {
    console.error('Error saving legacy read chapters map', e);
  }
}

/**
 * Retrieve all reading history items, sorted by most recent first.
 * Gracefully migrates/merges any legacy records.
 */
export function getReadingHistory(): ReadingHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(READING_HISTORY_KEY);
    let history: ReadingHistoryItem[] = raw ? JSON.parse(raw) : [];

    // If v2 history is empty, check legacy v1 and migrate
    if (history.length === 0) {
      const legacyRaw = localStorage.getItem(LEGACY_RECENT_READING_KEY);
      if (legacyRaw) {
        const legacyItems = JSON.parse(legacyRaw);
        if (Array.isArray(legacyItems) && legacyItems.length > 0) {
          const readMap = getLegacyReadChaptersMap();
          history = legacyItems.map((item: any) => {
            const slug = item.slug;
            const existingRead = readMap[slug] || [];
            const readChapters = existingRead.includes(item.chapterNumber)
              ? existingRead
              : [...existingRead, item.chapterNumber];

            return {
              slug: item.slug,
              type: item.type || 'comic',
              title: item.title,
              cover: item.cover,
              chapterNumber: item.chapterNumber,
              chapterId: item.chapterId || `chap-${item.chapterNumber}`,
              chapterTitle: item.chapterTitle || `Chương ${item.chapterNumber}`,
              totalChapters: item.totalChapters,
              lastReadAt: item.timestamp || Date.now(),
              timestamp: item.timestamp || Date.now(),
              readChapters,
            };
          });
          // Save migrated data
          localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(history));
        }
      }
    }

    return history.sort((a, b) => b.lastReadAt - a.lastReadAt);
  } catch (e) {
    console.warn('Failed to parse reading history', e);
    return [];
  }
}

/**
 * Get reading history for a specific story by slug
 */
export function getStoryReadingHistory(slug: string): ReadingHistoryItem | null {
  const history = getReadingHistory();
  return history.find((h) => h.slug === slug) || null;
}

/**
 * Get list of read chapters for a given story slug
 */
export function getReadChapters(slug: string): number[] {
  const storyHistory = getStoryReadingHistory(slug);
  if (storyHistory && Array.isArray(storyHistory.readChapters)) {
    return storyHistory.readChapters;
  }
  // Fallback to legacy map
  const legacyMap = getLegacyReadChaptersMap();
  return legacyMap[slug] || [];
}

/**
 * Check if a specific chapter has already been read
 */
export function isChapterRead(slug: string, chapterNumber: number): boolean {
  const chapters = getReadChapters(slug);
  return chapters.includes(chapterNumber);
}

/**
 * Mark a specific chapter as read without necessarily updating current position
 */
export function markChapterAsRead(slug: string, chapterNumber: number): void {
  if (typeof window === 'undefined') return;
  try {
    const history = getReadingHistory();
    const existingIndex = history.findIndex((h) => h.slug === slug);

    if (existingIndex !== -1) {
      const item = history[existingIndex];
      const readChapters = item.readChapters || [];
      if (!readChapters.includes(chapterNumber)) {
        item.readChapters = [...readChapters, chapterNumber];
        history[existingIndex] = item;
        localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(history));
      }
    }

    // Also sync legacy map
    const legacyMap = getLegacyReadChaptersMap();
    const existingList = legacyMap[slug] || [];
    if (!existingList.includes(chapterNumber)) {
      legacyMap[slug] = [...existingList, chapterNumber];
      saveLegacyReadChaptersMap(legacyMap);
    }

    // Broadcast change
    window.dispatchEvent(new CustomEvent('blsub_reading_progress_updated', {
      detail: { slug, chapterNumber, markedRead: true },
    }));
  } catch (e) {
    console.error('Error marking chapter as read', e);
  }
}

/**
 * Save or update reading progress for a story:
 * - Records current chapter & title
 * - Updates lastReadAt timestamp
 * - Automatically marks current chapter in readChapters list
 * - Dispatches cross-component & cross-tab events
 */
export function saveReadingProgress(input: {
  slug: string;
  type: 'comic' | 'novel';
  title: string;
  cover: string;
  chapterNumber: number;
  chapterId?: string;
  chapterTitle?: string;
  totalChapters?: number;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const history = getReadingHistory();
    const now = Date.now();

    const existingIndex = history.findIndex((h) => h.slug === input.slug);
    const existingItem = existingIndex !== -1 ? history[existingIndex] : null;

    const existingReadChapters = existingItem?.readChapters || getLegacyReadChaptersMap()[input.slug] || [];
    const updatedReadChapters = existingReadChapters.includes(input.chapterNumber)
      ? existingReadChapters
      : [...existingReadChapters, input.chapterNumber];

    const defaultCover =
      input.type === 'comic'
        ? 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80';

    const safeCover = input.cover && input.cover.trim() ? input.cover.trim() : (existingItem?.cover || defaultCover);

    const updatedItem: ReadingHistoryItem = {
      slug: input.slug,
      type: input.type,
      title: input.title || existingItem?.title || input.slug,
      cover: safeCover,
      chapterNumber: input.chapterNumber,
      chapterId: input.chapterId || `chap-${input.chapterNumber}`,
      chapterTitle: input.chapterTitle || `Chương ${input.chapterNumber}`,
      totalChapters: input.totalChapters || existingItem?.totalChapters,
      lastReadAt: now,
      timestamp: now,
      readChapters: updatedReadChapters,
    };

    // Remove existing item if present and put updated at the top
    const filtered = history.filter((h) => h.slug !== input.slug);
    filtered.unshift(updatedItem);

    const trimmedHistory = filtered.slice(0, MAX_HISTORY_ITEMS);
    localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(trimmedHistory));

    // Also sync legacy keys for backward compatibility
    const legacyList = trimmedHistory.map((item) => ({
      slug: item.slug,
      type: item.type,
      title: item.title,
      cover: item.cover,
      chapterNumber: item.chapterNumber,
      chapterTitle: item.chapterTitle,
      totalChapters: item.totalChapters,
      timestamp: item.lastReadAt,
    }));
    localStorage.setItem(LEGACY_RECENT_READING_KEY, JSON.stringify(legacyList));

    const legacyMap = getLegacyReadChaptersMap();
    legacyMap[input.slug] = updatedReadChapters;
    saveLegacyReadChaptersMap(legacyMap);

    // Dispatch global events for instant UI synchronization
    window.dispatchEvent(new CustomEvent('blsub_reading_progress_updated', { detail: updatedItem }));
    window.dispatchEvent(new Event('storage'));
  } catch (e) {
    console.error('Error saving reading progress', e);
  }
}

/**
 * Remove an item from reading history
 */
export function removeReadingHistory(slug: string): void {
  if (typeof window === 'undefined') return;
  try {
    const history = getReadingHistory().filter((h) => h.slug !== slug);
    localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(history));

    // Also remove from legacy list
    const legacyRaw = localStorage.getItem(LEGACY_RECENT_READING_KEY);
    if (legacyRaw) {
      const list = JSON.parse(legacyRaw).filter((r: any) => r.slug !== slug);
      localStorage.setItem(LEGACY_RECENT_READING_KEY, JSON.stringify(list));
    }

    window.dispatchEvent(new CustomEvent('blsub_reading_progress_updated', {
      detail: { slug, removed: true },
    }));
    window.dispatchEvent(new Event('storage'));
  } catch (e) {
    console.error('Error removing reading history', e);
  }
}

/**
 * Clear all reading history
 */
export function clearReadingHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(READING_HISTORY_KEY);
    localStorage.removeItem(LEGACY_RECENT_READING_KEY);
    localStorage.removeItem(READ_CHAPTERS_MAP_KEY);

    window.dispatchEvent(new CustomEvent('blsub_reading_progress_updated', {
      detail: { cleared: true },
    }));
    window.dispatchEvent(new Event('storage'));
  } catch (e) {
    console.error('Error clearing reading history', e);
  }
}

// Aliases for unified backward compatibility
export const saveRecentReading = saveReadingProgress;
export const getRecentReadings = getReadingHistory;
export const removeRecentReading = removeReadingHistory;
export const clearRecentReadings = clearReadingHistory;
