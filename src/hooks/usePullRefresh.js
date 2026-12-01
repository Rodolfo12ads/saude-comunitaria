import { useEffect, useRef, useState } from 'react';

// Só inicia o gesto no topo da página. Suporta toque e roda do mouse.
export default function usePullRefresh(onRefresh, disabled = false) {
  const callback = useRef(onRefresh), blocked = useRef(disabled), running = useRef(false);
  callback.current = onRefresh; blocked.current = disabled;
  const [distance, setDistance] = useState(0), [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    let live = true, start = null, amount = 0, wheel = 0, lastWheel = 0, lastRefresh = 0;
    const root = document.documentElement, previous = root.style.overscrollBehaviorY;
    root.style.overscrollBehaviorY = 'contain';
    const top = () => (document.scrollingElement?.scrollTop || window.scrollY || 0) <= 1;
    const can = () => !blocked.current && !running.current && Date.now() - lastRefresh > 1500;
    const reset = () => { start = null; amount = 0; setDistance(0); };
    const refresh = async () => {
      if (!can()) return;
      running.current = true; lastRefresh = Date.now(); setRefreshing(true);
      try { await callback.current(); }
      finally { running.current = false; if (live) setRefreshing(false); }
    };
    const down = e => {
      if (!top() || !can() || e.touches.length !== 1 || e.target.closest?.('input,textarea,select,button,a')) { reset(); return; }
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY }; amount = 0;
    };
    const move = e => {
      if (!start || e.touches.length !== 1) { reset(); return; }
      const dx = Math.abs(e.touches[0].clientX - start.x), dy = e.touches[0].clientY - start.y;
      if (dy < 0 || dx > Math.max(20, dy)) { reset(); return; }
      if (!top()) { reset(); return; }
      amount = Math.min(120, Math.max(0, dy));
      if (amount > 10 && e.cancelable) e.preventDefault();
      setDistance(amount);
    };
    const up = () => { const trigger = amount >= 70; reset(); if (trigger) void refresh(); };
    const scroll = e => {
      if (e.ctrlKey || e.deltaY >= 0 || !top() || !can()) { wheel = 0; return; }
      const now = Date.now();
      if (now - lastWheel > 400) wheel = 0;
      lastWheel = now; wheel += -e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (wheel >= 100) { wheel = 0; void refresh(); }
    };
    document.addEventListener('touchstart', down, { passive: true });
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', up, { passive: true });
    document.addEventListener('touchcancel', reset, { passive: true });
    window.addEventListener('wheel', scroll, { passive: true });
    return () => {
      live = false; root.style.overscrollBehaviorY = previous;
      document.removeEventListener('touchstart', down); document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', up); document.removeEventListener('touchcancel', reset);
      window.removeEventListener('wheel', scroll);
    };
  }, []);
  return { distance, refreshing };
}
