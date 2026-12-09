import React from 'react';
import { TrendingUp, Package, ShoppingCart, Users, User } from 'lucide-react';
import { cn } from '@/lib/utils';

// Нижние вкладки приложения из стора. На сайте не показываются.
export const NATIVE_TABS = [
  { name: 'Analytics', label: 'Аналитика', icon: TrendingUp },
  { name: 'Products', label: 'Товары', icon: Package },
  { name: 'Sales', label: 'Продажи', icon: ShoppingCart },
  { name: 'Customers', label: 'Клиенты', icon: Users },
  { name: 'Profile', label: 'Профиль', icon: User },
];

export default function NativeTabBar({ allowedNames = [], activeName, onSelect }) {
  const items = NATIVE_TABS.filter((tab) => allowedNames.includes(tab.name));
  if (items.length === 0) return null;

  return (
    <nav className="native-tabbar" aria-label="Основные разделы">
      {items.map(({ name, label, icon: Icon }) => {
        const active = activeName === name;
        return (
          <button
            key={name}
            type="button"
            onClick={() => onSelect?.(name)}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            className={cn('native-tab', active && 'on')}
          >
            <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
            <span className="native-tab-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}