import React, { useMemo, useState } from 'react';
import { Users, Building2, ShoppingCart, TrendingDown, TrendingUp } from 'lucide-react';
import { format, parseISO, isWithinInterval, startOfDay, endOfDay, subDays } from 'date-fns';
import { ru } from 'date-fns/locale';

const PERIODS = [
  { key: 'all', label: 'Всё время' },
  { key: 'today', label: 'Сегодня' },
  { key: 'week', label: '7 дней' },
  { key: 'month', label: '30 дней' },
];

const PAY_TYPES = [
  { key: 'all', label: 'Все' },
  { key: 'cash', label: 'Наличные' },
  { key: 'debt', label: 'В долг' },
];

// Обзор бизнеса для админ-панели: клиенты, оборот, склады, продажи с фильтрами и расходы
export default function BusinessOverview({ businessId, sales = [], products = [], warehouses = [], customers = [], expenses = [] }) {
  const [period, setPeriod] = useState('all');
  const [payType, setPayType] = useState('all');

  const bizSales = useMemo(() => sales.filter(s => s.business_id === businessId && !s.is_cancelled), [sales, businessId]);
  const bizProducts = useMemo(() => products.filter(p => p.business_id === businessId), [products, businessId]);
  const bizWarehouses = useMemo(() => warehouses.filter(w => w.business_id === businessId), [warehouses, businessId]);
  const bizCustomers = useMemo(() => customers.filter(c => c.business_id === businessId), [customers, businessId]);
  const bizExpenses = useMemo(() => expenses.filter(e => e.business_id === businessId), [expenses, businessId]);

  const productMap = useMemo(() => {
    const map = {};
    bizProducts.forEach(p => { map[p.id] = p; });
    return map;
  }, [bizProducts]);

  const turnover = bizSales.reduce((sum, s) => sum + (s.total_amount || 0), 0);
  const profit = bizSales.reduce((sum, s) => sum + (s.profit || 0), 0);
  const expensesTotal = bizExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  const range = useMemo(() => {
    const now = new Date();
    if (period === 'today') return { start: startOfDay(now), end: endOfDay(now) };
    if (period === 'week') return { start: startOfDay(subDays(now, 7)), end: endOfDay(now) };
    if (period === 'month') return { start: startOfDay(subDays(now, 30)), end: endOfDay(now) };
    return null;
  }, [period]);

  const visibleSales = useMemo(() => {
    return bizSales
      .filter(s => {
        const matchesPay = payType === 'all' || (payType === 'debt' ? !!s.is_debt : !s.is_debt);
        if (!matchesPay) return false;
        if (!range) return true;
        const date = new Date(s.sale_date || s.created_date);
        return isWithinInterval(date, range);
      })
      .sort((a, b) => new Date(b.sale_date || b.created_date) - new Date(a.sale_date || a.created_date));
  }, [bizSales, payType, range]);

  const visibleTurnover = visibleSales.reduce((sum, s) => sum + (s.total_amount || 0), 0);

  const kpis = [
    { label: 'Клиентов', value: bizCustomers.length, icon: Users, color: 'text-purple-600' },
    { label: 'Оборот', value: `${turnover.toLocaleString()} с.`, icon: TrendingUp, color: 'text-emerald-600' },
    { label: 'Складов', value: bizWarehouses.length, icon: Building2, color: 'text-cyan-600' },
    { label: 'Записей продаж', value: bizSales.length, icon: ShoppingCart, color: 'text-blue-600' },
    { label: 'Расходы', value: `${expensesTotal.toLocaleString()} с.`, icon: TrendingDown, color: 'text-red-600' },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {kpis.map(k => (
          <div key={k.label} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
            <k.icon className={`w-4 h-4 ${k.color} mb-1.5`} />
            <p className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{k.value}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{k.label}</p>
          </div>
        ))}
        <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Прибыль</p>
          <p className="text-lg font-bold text-emerald-600 leading-tight">{profit.toLocaleString()} с.</p>
          <p className="text-[11px] text-slate-400">по продажам</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="flex flex-wrap items-center gap-1.5 p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          {PERIODS.map(p => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${period === p.key ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}`}
            >
              {p.label}
            </button>
          ))}
          <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />
          {PAY_TYPES.map(t => (
            <button
              key={t.key}
              onClick={() => setPayType(t.key)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${payType === t.key ? 'bg-slate-900 text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}`}
            >
              {t.label}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-500 dark:text-slate-400">
            {visibleSales.length} продаж · {visibleTurnover.toLocaleString()} с.
          </span>
        </div>

        <div className="max-h-60 overflow-y-auto custom-scroll divide-y divide-slate-100 dark:divide-slate-800">
          {visibleSales.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-400">Продаж за этот период нет</p>
          ) : visibleSales.slice(0, 100).map(s => {
            const product = productMap[s.product_id];
            return (
              <div key={s.id} className="px-3 py-2 flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                    {product ? `${product.brand || ''} ${product.model || ''}`.trim() : 'Товар удалён'}
                    {s.customer_name ? ` · ${s.customer_name}` : ''}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {s.sale_date || s.created_date ? format(parseISO(s.sale_date || s.created_date), 'dd.MM.yyyy HH:mm', { locale: ru }) : '—'}
                    {' · '}{s.boxes_sold || 0} кор.
                  </p>
                </div>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${s.is_debt ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {s.is_debt ? 'долг' : 'нал.'}
                </span>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  {(s.total_amount || 0).toLocaleString()} с.
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {bizExpenses.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
            Расходы · {bizExpenses.length}
          </p>
          <div className="max-h-40 overflow-y-auto custom-scroll space-y-1">
            {bizExpenses.slice(0, 50).map(e => (
              <div key={e.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300 truncate">
                  {e.category || 'Прочее'}{e.description ? ` · ${e.description}` : ''}
                </span>
                <span className="font-semibold text-red-600 whitespace-nowrap">{(e.amount || 0).toLocaleString()} с.</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}