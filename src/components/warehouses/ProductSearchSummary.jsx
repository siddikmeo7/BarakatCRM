import React, { useMemo, useState } from 'react';
import { Package, ShoppingCart, Boxes, Warehouse as WarehouseIcon, Layers, DollarSign, Layers3 } from 'lucide-react';
import ProductPhoto from '@/components/products/ProductPhoto';
import WarehouseViewSwitch from '@/components/warehouses/WarehouseViewSwitch';
import { createPageUrl } from '@/utils';
import { useNavigate } from 'react-router-dom';

// Сводка по найденным товарам: верхняя плашка закреплена (sticky), ниже — склады с их товарами
export default function ProductSearchSummary({ query, products, sales, warehouses, can }) {
  const navigate = useNavigate();
  const q = query.trim().toLowerCase();
  const [view, setView] = useState('list');

  const matched = useMemo(() => {
    if (!q) return [];
    return products.filter(p =>
      p.model?.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q) ||
      p.product_type?.toLowerCase().includes(q)
    );
  }, [q, products]);

  const matchedIds = useMemo(() => new Set(matched.map(p => p.id)), [matched]);

  const matchedSales = useMemo(
    () => sales.filter(s => matchedIds.has(s.product_id) && !s.is_cancelled),
    [sales, matchedIds]
  );

  // Группировка по складам (с товарами внутри)
  const byWarehouse = useMemo(() => {
    const map = {};
    matched.forEach(p => {
      const key = p.warehouse_id || 'unknown';
      if (!map[key]) map[key] = { warehouse: warehouses.find(w => w.id === p.warehouse_id), products: [], stock: 0, sold: 0 };
      map[key].products.push(p);
      map[key].stock += (p.boxes_in_stock || 0);
    });
    matchedSales.forEach(s => {
      const p = matched.find(mp => mp.id === s.product_id);
      const key = (p?.warehouse_id) || 'unknown';
      if (!map[key]) map[key] = { warehouse: warehouses.find(w => w.id === key), products: [], stock: 0, sold: 0 };
      map[key].sold += (s.boxes_sold || 0);
    });
    return Object.values(map).filter(g => g.products.length > 0);
  }, [matched, matchedSales, warehouses]);

  const totalStock = matched.reduce((s, p) => s + (p.boxes_in_stock || 0), 0);
  const totalSold = matchedSales.reduce((s, sale) => s + (sale.boxes_sold || 0), 0);
  const totalEver = totalStock + totalSold;
  // Общая сумма закупки остатков
  const totalPurchaseValue = matched.reduce((s, p) => s + ((p.boxes_in_stock || 0) * (p.purchase_price || 0)), 0);

  // По моделям: бренд+модель → остаток, продано, закупка остатков
  const byModel = useMemo(() => {
    const map = {};
    matched.forEach(p => {
      const key = `${p.brand || ''}|${p.model || ''}`;
      if (!map[key]) map[key] = { brand: p.brand, model: p.model, product_type: p.product_type, color: p.color, photo_url: p.photo_url, stock: 0, sold: 0, purchase: 0 };
      map[key].stock += (p.boxes_in_stock || 0);
      map[key].purchase += ((p.boxes_in_stock || 0) * (p.purchase_price || 0));
    });
    matchedSales.forEach(s => {
      const p = matched.find(mp => mp.id === s.product_id);
      if (!p) return;
      const key = `${p.brand || ''}|${p.model || ''}`;
      if (!map[key]) return;
      map[key].sold += (s.boxes_sold || 0);
    });
    return Object.values(map);
  }, [matched, matchedSales]);

  if (!q) return null;

  return (
    <div className="space-y-3 sh-scroll" style={{ paddingRight: 4 }}>
      {/* === Закреплённая верхняя сводка === */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur rounded-xl shadow-sm border border-indigo-200 px-2.5 py-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Layers className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
          <span className="font-bold text-indigo-700 text-xs mr-0.5">«{query}»</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[11px] font-semibold">
            <Boxes className="w-3 h-3" /> Всего: {can('view_warehouse_quantities') ? totalEver : '•••'}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-semibold">
            <ShoppingCart className="w-3 h-3" /> Прод: {can('view_warehouse_quantities') ? totalSold : '•••'}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-semibold">
            <Package className="w-3 h-3" /> Ост: {can('view_warehouse_quantities') ? totalStock : '•••'}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-600 text-[11px] font-semibold">
            <WarehouseIcon className="w-3 h-3" /> Скл: {byWarehouse.length}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[11px] font-semibold">
            <DollarSign className="w-3 h-3" /> {can('view_warehouse_cost') ? `${totalPurchaseValue.toLocaleString()} с.` : '•••••'}
          </span>
          <span className="sh-sp" />
          <WarehouseViewSwitch view={view} onChange={setView} />
        </div>
      </div>

      {/* === По моделям: остаток, продано, закупка === */}
      <div>
        <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5 px-1">
          <Layers3 className="w-4 h-4 text-indigo-500" /> По моделям
        </h4>
        <div className={view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2' : 'space-y-2'}>
          {byModel.map((g, i) => (
            <div key={i} className="bg-gradient-to-r from-white to-slate-50 border border-slate-200 rounded-2xl p-3 shadow-sm">
              <div className="flex items-center gap-3 mb-2.5">
                {/* Порядковый номер */}
                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0 shadow">
                  {i + 1}
                </div>
                <ProductPhoto
                  photoUrl={g.photo_url}
                  brand={g.brand}
                  className="w-10 h-10 rounded-lg flex-shrink-0"
                  placeholderClassName="bg-slate-100"
                  textClassName="text-slate-500 text-[8px]"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 text-sm truncate">{g.brand} {g.model}</p>
                  <p className="text-xs text-slate-400">{g.color} • {g.product_type}</p>
                </div>
              </div>
              {/* Мини-сетка статистики */}
              <div className="grid grid-cols-4 gap-1.5">
                <div className="bg-indigo-50 rounded-lg px-1.5 py-1.5 text-center">
                  <p className="text-[10px] text-slate-500 font-medium leading-tight">Всего</p>
                  <p className="text-sm font-bold text-indigo-600 leading-tight">{g.stock + g.sold}</p>
                </div>
                <div className="bg-blue-50 rounded-lg px-1.5 py-1.5 text-center">
                  <p className="text-[10px] text-slate-500 font-medium leading-tight">Продано</p>
                  <p className="text-sm font-bold text-blue-600 leading-tight">{g.sold}</p>
                </div>
                <div className="bg-emerald-50 rounded-lg px-1.5 py-1.5 text-center">
                  <p className="text-[10px] text-slate-500 font-medium leading-tight">Осталось</p>
                  <p className="text-sm font-bold text-emerald-600 leading-tight">{g.stock}</p>
                </div>
                <div className="bg-orange-50 rounded-lg px-1.5 py-1.5 text-center">
                  <p className="text-[10px] text-slate-500 font-medium leading-tight">Закупка</p>
                  <p className="text-xs font-bold text-orange-600 leading-tight">
                    {can('view_warehouse_cost') ? `${g.purchase.toLocaleString()} с.` : '•••••'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* === Склады с товарами внутри === */}
      <div className="space-y-3">
        {byWarehouse.map(({ warehouse, products: whProds, stock, sold }) => (
          <div key={warehouse?.id || 'unknown'} className="border border-slate-100 rounded-xl overflow-hidden bg-white">
            {/* Заголовок склада */}
            <div className="bg-slate-50 px-4 py-2.5 flex items-center gap-2 flex-wrap">
              <div className="p-1.5 bg-purple-100 rounded-lg">
                <WarehouseIcon className="w-4 h-4 text-purple-600" />
              </div>
              <span className="font-semibold text-slate-800 text-sm">{warehouse?.name || 'Без склада'}</span>
              <div className="ml-auto flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold">Продано: {sold} кор.</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">Осталось: {stock} кор.</span>
              </div>
            </div>
            {/* Товары этого склада */}
            <div className="divide-y divide-slate-50">
              {whProds.map(p => {
                const boxes = p.boxes_in_stock || 0;
                const prodSold = matchedSales.filter(s => s.product_id === p.id).reduce((s, sale) => s + (sale.boxes_sold || 0), 0);
                const noStock = boxes === 0;
                const lowStock = boxes > 0 && boxes <= 3;
                return (
                  <div
                    key={p.id}
                    className="px-4 py-2.5 flex items-center justify-between hover:bg-indigo-50 cursor-pointer group transition-colors"
                    onClick={() => navigate(createPageUrl('ProductDetail') + '?id=' + p.id)}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProductPhoto
                        photoUrl={p.photo_url}
                        brand={p.brand}
                        className="w-9 h-9 rounded-lg flex-shrink-0"
                        placeholderClassName={noStock ? 'bg-red-100' : lowStock ? 'bg-orange-100' : 'bg-slate-100'}
                        textClassName={noStock ? 'text-red-500 text-[8px]' : lowStock ? 'text-orange-500 text-[8px]' : 'text-slate-500 text-[8px]'}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 text-sm group-hover:text-indigo-700 truncate">{p.brand} {p.model}</p>
                        <p className="text-xs text-slate-400">{p.color} • {p.product_type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs text-blue-600 font-medium">Прод: {prodSold}</span>
                      <span className={`font-bold text-sm px-2.5 py-1 rounded-full ${
                        noStock ? 'bg-red-100 text-red-600'
                        : lowStock ? 'bg-orange-100 text-orange-600'
                        : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {boxes} кор.
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}