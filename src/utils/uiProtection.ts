let isUiProtectionInstalled = false;

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toUpperCase();
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  return target.isContentEditable || Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function isProtectedImageTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.tagName.toUpperCase() === 'IMG') return true;
  return Boolean(target.closest('[data-protect-images="true"], .comic-reader-protected'));
}

/**
 * Kích hoạt lớp bảo vệ giao diện cơ bản:
 * 1. Chặn menu chuột phải (contextmenu) trên toàn trang.
 * 2. Chặn phím tắt mở công cụ kiểm tra/xem mã nguồn (F12, Ctrl+Shift+I/J/C, Ctrl+U, Cmd+Option+I/J/C/U, Cmd+U).
 * 3. Chặn kéo/bôi đen chọn ảnh truyện (chỉ áp dụng cho <img> và vùng đọc truyện, giữ nguyên ô tìm kiếm/form).
 */
export function initUiProtection(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (isUiProtectionInstalled) return;
  isUiProtectionInstalled = true;

  // 1. Chặn chuột phải trên toàn trang
  document.addEventListener(
    'contextmenu',
    (event: MouseEvent) => {
      event.preventDefault();
    },
    true
  );

  // 2. Chặn các phím tắt DevTools & xem nguồn trang
  document.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      const key = (event.key || '').toLowerCase();
      const code = event.code || '';

      const isF12 = event.key === 'F12' || code === 'F12' || event.keyCode === 123;
      const isCtrlShiftInspect =
        event.ctrlKey &&
        event.shiftKey &&
        !event.altKey &&
        (key === 'i' ||
          key === 'j' ||
          key === 'c' ||
          code === 'KeyI' ||
          code === 'KeyJ' ||
          code === 'KeyC');
      const isMacOptionInspect =
        event.metaKey &&
        event.altKey &&
        (key === 'i' ||
          key === 'j' ||
          key === 'c' ||
          key === 'u' ||
          code === 'KeyI' ||
          code === 'KeyJ' ||
          code === 'KeyC' ||
          code === 'KeyU');
      const isViewSource =
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        (key === 'u' || code === 'KeyU');

      if (isF12 || isCtrlShiftInspect || isMacOptionInspect || isViewSource) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true
  );

  // 3. Chặn kéo ảnh và bôi đen chọn ảnh trong vùng đọc truyện (không chặn input/form)
  document.addEventListener(
    'dragstart',
    (event: DragEvent) => {
      if (isEditableElement(event.target)) return;
      if (isProtectedImageTarget(event.target)) {
        event.preventDefault();
      }
    },
    true
  );

  document.addEventListener(
    'selectstart',
    (event: Event) => {
      if (isEditableElement(event.target)) return;
      if (isProtectedImageTarget(event.target)) {
        event.preventDefault();
      }
    },
    true
  );
}
