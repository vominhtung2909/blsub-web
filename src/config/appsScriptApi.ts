/**
 * URL Google Apps Script Web App dùng chung cho:
 * - Đếm lượt xem (POST action="view")
 * - Bảng xếp hạng Top 10 Tuần (GET action="top")
 * - Hệ thống Bình luận & Trả lời (GET action="comments", POST action="comment")
 *
 * Chỉ cần dán URL Web App đã triển khai của bạn vào hằng số API_URL bên dưới.
 */
export const API_URL = 'DAN_URL_WEB_APP_CUA_BAN';

export function isAppsScriptApiConfigured(url: string = API_URL): boolean {
  const clean = (url || '').trim();
  return /^https?:\/\//i.test(clean) && !clean.includes('DAN_URL_WEB_APP_CUA_BAN');
}
