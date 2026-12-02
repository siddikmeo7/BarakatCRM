import React, { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, UserPlus, UserCheck, Phone, MapPin, X, AlertTriangle, Users } from 'lucide-react';
import { normalizePhone, isFullName, findCustomerDuplicate } from '@/lib/customers';

/**
 * Обязательный выбор клиента при продаже.
 * - Новый клиент: имя и фамилия, телефон, адрес (если требуется при продаже в долг).
 * - Если такие данные уже есть в базе — показываем красным и предлагаем выбрать существующего.
 * - Если клиент уже зарегистрирован — данные показываются готовыми, менять ничего не нужно.
 * Props:
 *  - customers: список клиентов бизнеса
 *  - value: { customer_id, name, phone, address }
 *  - onChange({ customer_id, name, phone, address })
 *  - requireAddress: адрес обязателен (продажа в долг новому клиенту)
 */
export default function MandatoryCustomerPicker({ customers = [], value, onChange, requireAddress = false }) {
  const [search, setSearch] = useState('');
  const [showExisting, setShowExisting] = useState(false);

  const resolved = value.customer_id
    ? customers.find(c => c.id === value.customer_id)
    : null;

  const matches = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = q
      ? customers.filter(c =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.phone || '').includes(q)
        )
      : customers;
    return list.slice(0, 8);
  }, [search, customers]);

  const selectExisting = (c) => {
    onChange({ customer_id: c.id, name: c.name, phone: c.phone || '', address: c.address || value.address || '' });
    setSearch('');
    setShowExisting(false);
  };

  const clearSelection = () => {
    onChange({ customer_id: '', name: '', phone: '', address: '' });
    setSearch('');
  };

  const duplicate = useMemo(
    () => findCustomerDuplicate({ name: value.name, phone: value.phone }, customers),
    [value.name, value.phone, customers]
  );

  const nameFilled = (value.name || '').trim();
  const phoneFilled = (value.phone || '').trim();
  const nameInvalid = nameFilled.length > 0 && !isFullName(nameFilled);
  const phoneInvalid = phoneFilled.length > 0 && normalizePhone(phoneFilled).length < 7;

  // Выбран существующий клиент — данные уже в системе, ничего вводить не нужно
  if (resolved) {
    return (
      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
          <UserCheck className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <p className="font-semibold text-slate-900 dark:text-white text-sm truncate">{resolved.name}</p>
          <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
            <Phone className="w-3 h-3 flex-shrink-0" /> {resolved.phone || '—'}
          </p>
          {resolved.address && (
            <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 flex-shrink-0" /> {resolved.address}
            </p>
          )}
          {resolved.customer_code && (
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{resolved.customer_code}</p>
          )}
          <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
            Клиент уже в системе — данные менять не нужно.
          </p>
        </div>
        <button
          type="button"
          onClick={clearSelection}
          className="text-slate-400 hover:text-red-500 p-1 flex-shrink-0"
          title="Сменить клиента"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Кнопка выбора существующего клиента */}
      {!showExisting && (
        <button
          type="button"
          onClick={() => setShowExisting(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-300 text-sm font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition"
        >
          <Users className="w-4 h-4" />
          Выбрать уже существующего клиента
        </button>
      )}

      {/* Список / поиск существующих клиентов */}
      {showExisting && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по имени или телефону..."
              className="pl-10"
            />
          </div>
          <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 custom-scroll">
            {matches.map((c) => (
              <div
                key={c.id}
                onClick={() => selectExisting(c)}
                className="p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    {c.name?.charAt(0)?.toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{c.name}</p>
                  <p className="text-xs text-slate-500 truncate">{c.phone}{c.address ? ` · ${c.address}` : ''}</p>
                </div>
                <UserCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
              </div>
            ))}
            {matches.length === 0 && (
              <div className="p-3">
                <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 flex-shrink-0" />
                  Не найдено — заполните поля ниже, клиент сохранится при продаже
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => { setShowExisting(false); setSearch(''); }}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            Скрыть список
          </button>
        </div>
      )}

      <div>
        <Label>Имя и фамилия клиента <span className="text-red-500">*</span></Label>
        <Input
          value={value.name}
          onChange={(e) => onChange({ ...value, customer_id: '', name: e.target.value })}
          placeholder="Введите имя и фамилию"
          className={`mt-1.5 ${(nameInvalid || duplicate) ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
        />
        {nameInvalid && (
          <p className="text-[11px] text-red-600 mt-1">Укажите имя и фамилию — минимум два слова.</p>
        )}
      </div>
      <div>
        <Label>Телефон клиента <span className="text-red-500">*</span></Label>
        <Input
          value={value.phone}
          onChange={(e) => onChange({ ...value, customer_id: '', phone: e.target.value })}
          placeholder="+992 XXX XX XX XX"
          className={`mt-1.5 ${phoneInvalid ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
          inputMode="tel"
        />
        {phoneInvalid && (
          <p className="text-[11px] text-red-600 mt-1">Введите полный номер телефона.</p>
        )}
      </div>
      <div>
        <Label>
          Адрес клиента {requireAddress && <span className="text-red-500">*</span>}
        </Label>
        <Input
          value={value.address || ''}
          onChange={(e) => onChange({ ...value, customer_id: '', address: e.target.value })}
          placeholder="Город, улица, дом"
          className="mt-1.5"
        />
        {requireAddress && !String(value.address || '').trim() && (
          <p className="text-[11px] text-amber-600 mt-1">При продаже в долг адрес обязателен.</p>
        )}
      </div>

      {/* Дубликат: такие данные уже есть — создавать нового нельзя */}
      {duplicate && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border-2 border-red-400">
          <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-red-700 dark:text-red-300">
              Такой клиент уже существует в системе
            </p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
              {duplicate.name} · {duplicate.phone || '—'}
            </p>
            <p className="text-[11px] text-red-500 mt-0.5">
              Дубликат создать нельзя — выберите существующего клиента.
            </p>
            <button
              type="button"
              onClick={() => selectExisting(duplicate)}
              className="mt-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:underline"
            >
              Выбрать этого клиента →
            </button>
          </div>
        </div>
      )}

      {/* Подсказка о новом клиенте */}
      {nameFilled && !duplicate && !nameInvalid && !phoneInvalid && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50/60 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-800/60">
          <UserPlus className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            {phoneFilled
              ? 'Новый клиент — будет автоматически сохранён в разделе «Клиенты» при продаже.'
              : 'Введите телефон, чтобы сохранить нового клиента.'}
          </p>
        </div>
      )}
    </div>
  );
}