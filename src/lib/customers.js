// Общие правила для клиентов: уникальный номер, проверка дубликатов и обязательных данных.

export const normalizePhone = (p = '') => String(p).replace(/\D/g, '');

export const normalizeName = (n = '') => String(n).trim().toLowerCase().replace(/\s+/g, ' ');

// Имя и фамилия — минимум два слова
export const isFullName = (name = '') => normalizeName(name).split(' ').filter(Boolean).length >= 2;

// Уникальный номер клиента: CL-0001, CL-0002 ...
export function nextCustomerCode(customers = []) {
  const withCode = customers.filter(c => c?.customer_code);
  const max = withCode.reduce((m, c) => {
    const match = /^CL-(\d+)$/.exec(c.customer_code);
    return match ? Math.max(m, parseInt(match[1], 10)) : m;
  }, 0);
  const next = Math.max(max, withCode.length) + 1;
  return `CL-${String(next).padStart(4, '0')}`;
}

// Слова имени в одном порядке — чтобы «Иван Иванов» и «Иванов Иван» считались одним клиентом
const nameWords = (name = '') => normalizeName(name).split(' ').filter(Boolean).sort().join(' ');

// Поиск клиента с такими же данными: сначала по телефону, затем по имени и фамилии
export function findCustomerDuplicate({ name, phone } = {}, customers = []) {
  const phoneNorm = normalizePhone(phone);
  if (phoneNorm.length >= 7) {
    const byPhone = customers.find(c => normalizePhone(c.phone) === phoneNorm);
    if (byPhone) return byPhone;
  }
  const nameNorm = normalizeName(name);
  if (nameNorm.length >= 3) {
    const byName = customers.find(c => normalizeName(c.name) === nameNorm);
    if (byName) return byName;
    const words = nameWords(name);
    const byWords = customers.find(c => normalizeName(c.name).length >= 3 && nameWords(c.name) === words);
    if (byWords) return byWords;
  }
  return null;
}

// Проверка нового клиента: имя и фамилия, телефон, адрес (если требуется)
export function validateNewCustomer({ name, phone, address } = {}, customers = [], { requireAddress = false } = {}) {
  const nameOk = isFullName(name);
  const phoneOk = normalizePhone(phone).length >= 7;
  const addressOk = !requireAddress || String(address || '').trim().length >= 3;
  const duplicate = findCustomerDuplicate({ name, phone }, customers);
  return { nameOk, phoneOk, addressOk, duplicate, ok: nameOk && phoneOk && addressOk && !duplicate };
}