/**
 * URL Google Apps Script Web App dùng chung cho:
 * - Tự động ghi lượt xem (GET ?action=view&type={phim|truyen|tieuthuyet}&stt={stt})
 * - Các tác vụ API Apps Script khác (nếu có)
 */
export const API_URL =
  'https://script.google.com/macros/s/AKfycbyqJQib-gtkVDDoOH4tMU5o9AVoX1piqjcGdT2EcJ16_0zU_pTEhT6a1HxzIQ-RKXI/exec';

export type AppsScriptViewType = 'phim' | 'truyen' | 'tieuthuyet';

export function isAppsScriptApiConfigured(url: string = API_URL): boolean {
  const clean = (url || '').trim();
  return /^https?:\/\//i.test(clean) && !clean.includes('DAN_URL_WEB_APP_CUA_BAN');
}

/**
 * Gửi lượt xem không chặn render (GET mode: 'no-cors') và chống F5 spam bằng sessionStorage
 * Key: viewed_{type}_{stt}
 */
export function sendViewTrackingPing(
  type: AppsScriptViewType,
  stt: string | number | undefined | null
): void {
  const cleanStt = String(stt ?? '').trim();
  if (
    !cleanStt ||
    cleanStt === 'undefined' ||
    cleanStt === 'null' ||
    cleanStt.startsWith('custom-') ||
    cleanStt.startsWith('sheet-') ||
    cleanStt.startsWith('remote-')
  ) {
    return;
  }

  const sessionKey = `viewed_${type}_${cleanStt}`;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (window.sessionStorage.getItem(sessionKey) === '1') {
        return;
      }
      window.sessionStorage.setItem(sessionKey, '1');
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }

  if (!isAppsScriptApiConfigured(API_URL)) {
    return;
  }

  try {
    const url = `${API_URL}?action=view&type=${encodeURIComponent(type)}&stt=${encodeURIComponent(cleanStt)}`;
    fetch(url, { method: 'GET', mode: 'no-cors' }).catch(() => {
      // Không làm gián đoạn hoặc chậm trang nếu API thống kê gặp sự cố
    });
  } catch {
    // Bỏ qua lỗi mạng/trình duyệt
  }
}

