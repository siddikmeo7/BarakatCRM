// Приложение из стора (iOS/Android WebView) — единственное место, где включаются
// нативные элементы: нижние вкладки, отключение «резинки» прокрутки, слайд-переходы.
// В браузере (компьютер и телефон) всё остаётся как было.
//
// Признаки: window.base44App появляется в WebView, а base44_native=1 приходит
// в первой ссылке — её читаем один раз, потому что дальше ссылки его теряют.

const ENTRY_KEY = 'barakat_native_entry';

try {
  if (new URLSearchParams(window.location.search).get('base44_native') === '1') {
    sessionStorage.setItem(ENTRY_KEY, '1');
  }
} catch (_) {}

export function isNativeApp() {
  if (typeof window === 'undefined') return false;
  if (window.base44App) return true;
  try {
    return sessionStorage.getItem(ENTRY_KEY) === '1';
  } catch (_) {
    return false;
  }
}