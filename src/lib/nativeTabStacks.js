// Независимые «стопки» экранов для нижних вкладок приложения.
// Каждая вкладка помнит, на каком экране пользователь остановился:
// переключение вкладки возвращает туда же, повторное нажатие — к началу раздела.
// Работает только в приложении из стора; сайт не затрагивает.

const KEY = 'barakat_native_tab_paths';

export const NATIVE_TAB_NAMES = ['Analytics', 'Products', 'Sales', 'Customers', 'Profile'];

export function tabForPath(pathname) {
  const segment = String(pathname || '').split('/').filter(Boolean)[0] || '';
  return NATIVE_TAB_NAMES.includes(segment) ? segment : null;
}

function readAll() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}') || {};
  } catch (_) {
    return {};
  }
}

export function rememberTabPath(tab, pathname) {
  if (!tab || !pathname) return;
  const all = readAll();
  all[tab] = pathname;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(all));
  } catch (_) {}
}

export function pathForTab(tab) {
  return readAll()[tab] || `/${tab}`;
}