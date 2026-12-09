// Приложение из стора (iOS/Android WebView) — единственное место, где включаются
// нативные элементы: нижние вкладки, отключение «резинки» прокрутки, слайд-переходы.
// В браузере (компьютер и телефон) всё остаётся как было.
//
// Признаки: window.base44App появляется в WebView, base44_native=1 приходит
// в первой ссылке — её читаем один раз, потому что дальше ссылки его теряют.
// Android-оболочка стора присылает себя как WebView: в user-agent есть Android
// и метка wv (либо связка Version/x.x … Chrome/). Обычный Chrome на телефоне
// этих меток не содержит, поэтому сайт в браузере не меняется.

const ENTRY_KEY = 'barakat_native_entry';

try {
  if (new URLSearchParams(window.location.search).get('base44_native') === '1') {
    sessionStorage.setItem(ENTRY_KEY, '1');
  }
} catch (_) {}

// Android WebView внутри приложения из стора
function isAndroidWebView() {
  try {
    const ua = navigator.userAgent || '';
    if (!/Android/i.test(ua)) return false;
    return /;\s*wv\)/i.test(ua) || /\bwv\b/i.test(ua) || /Version\/\d+(\.\d+)?.*Chrome\//i.test(ua);
  } catch (_) {
    return false;
  }
}

export function isNativeApp() {
  if (typeof window === 'undefined') return false;
  if (window.base44App) return true;
  if (isAndroidWebView()) return true;
  try {
    return sessionStorage.getItem(ENTRY_KEY) === '1';
  } catch (_) {
    return false;
  }
}