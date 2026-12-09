import React, { useState, useRef } from 'react'
import { RotateCcw } from 'lucide-react'

// Подсказка на языке приложения: русский, английский, таджикский.
const LABELS = {
  ru: { pull: 'Потяните, чтобы обновить', release: 'Отпустите, чтобы обновить' },
  en: { pull: 'Pull to refresh', release: 'Release to refresh' },
  tj: { pull: 'Барои навсозӣ кашед', release: 'Барои навсозӣ раҳо кунед' },
}

function appLanguage() {
  try {
    const code = window.__barakatBusiness?.language
    if (code && LABELS[code]) return code
  } catch (_) {}
  return 'ru'
}

export default function PullToRefresh({ onRefresh, children, lang }) {
  const [pulling, setPulling] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const startYRef = useRef(0)
  const containerRef = useRef(null)

  const labels = LABELS[lang] || LABELS[appLanguage()] || LABELS.ru

  // Прокручивается обычно <main>, а не этот контейнер: обновление включаем
  // только когда страница действительно находится в самом верху.
  const atTop = () => {
    const host = containerRef.current
    const scroller = host?.closest('main') || host
    return !scroller || scroller.scrollTop <= 0
  }

  const handleTouchStart = (e) => {
    if (atTop()) {
      startYRef.current = e.touches[0].clientY
    } else {
      startYRef.current = 0
    }
  }

  const handleTouchMove = (e) => {
    if (!startYRef.current || !atTop() || isRefreshing) return

    const currentY = e.touches[0].clientY
    const distance = Math.max(0, currentY - startYRef.current)

    setPullDistance(distance)
    setPulling(distance > 80)
  }

  const handleTouchEnd = async () => {
    if (pulling && !isRefreshing) {
      setIsRefreshing(true)
      try {
        await onRefresh()
      } finally {
        setIsRefreshing(false)
      }
    }
    startYRef.current = 0
    setPullDistance(0)
    setPulling(false)
  }

  const handleScroll = () => {
    if (!atTop()) {
      setPullDistance(0)
      setPulling(false)
    }
  }

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onScroll={handleScroll}
      className="relative w-full h-full overflow-auto"
    >
      {/* Pull indicator */}
      <div
        className="flex items-center justify-center overflow-hidden transition-all duration-300"
        style={{
          height: `${Math.min(pullDistance, 80)}px`,
        }}
      >
        <div className="flex flex-col items-center gap-2">
          <RotateCcw
            className={`w-5 h-5 text-indigo-600 transition-transform duration-300 ${
              isRefreshing ? 'animate-spin' : ''
            }`}
            style={{
              transform: `rotate(${Math.min(pullDistance, 80) * 2.25}deg)`,
              opacity: Math.min(pullDistance / 80, 1),
            }}
          />
          {!isRefreshing && pullDistance > 0 && (
            <span className="text-xs text-slate-500">
              {pulling ? labels.release : labels.pull}
            </span>
          )}
        </div>
      </div>

      {children}
    </div>
  )
}