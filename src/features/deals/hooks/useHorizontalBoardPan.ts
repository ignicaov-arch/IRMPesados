import { PointerEvent as ReactPointerEvent, RefObject, useEffect, useRef, useState } from 'react';

export function useHorizontalBoardPan(
  scrollerRef: RefObject<HTMLDivElement | null>,
  disabled: boolean
) {
  const [isPanning, setIsPanning] = useState(false);
  const momentumRaf = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (momentumRaf.current !== null) {
        cancelAnimationFrame(momentumRaf.current);
      }
    };
  }, []);

  const stopMomentum = () => {
    if (momentumRaf.current !== null) {
      cancelAnimationFrame(momentumRaf.current);
      momentumRaf.current = null;
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || e.pointerType !== 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea, [data-card-drag]')) return;

    const el = scrollerRef.current;
    if (!el) return;

    stopMomentum();
    const startX = e.clientX;
    const startScrollLeft = el.scrollLeft;
    let lastX = e.clientX;
    let lastTime = performance.now();
    let velocityX = 0;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) < 4) return;
      if (!moved) {
        moved = true;
        setIsPanning(true);
      }
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      velocityX = (ev.clientX - lastX) / dt;
      lastX = ev.clientX;
      lastTime = now;
      el.scrollLeft = startScrollLeft - dx;
    };

    const onEnd = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      setIsPanning(false);

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!moved || reduceMotion || Math.abs(velocityX) <= 0.35) return;

      let v = velocityX * 16;
      const step = () => {
        el.scrollLeft -= v;
        v *= 0.92;
        if (Math.abs(v) > 0.35) {
          momentumRaf.current = requestAnimationFrame(step);
        } else {
          momentumRaf.current = null;
        }
      };
      momentumRaf.current = requestAnimationFrame(step);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  };

  const scrollByStep = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    stopMomentum();
    el.scrollBy({ left: dir * 300, behavior: 'smooth' });
  };

  return { isPanning, onPointerDown, scrollByStep };
}
