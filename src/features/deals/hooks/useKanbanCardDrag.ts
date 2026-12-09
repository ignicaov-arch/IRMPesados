import { PointerEvent as ReactPointerEvent, RefObject, useEffect, useRef, useState } from 'react';
import { getStageLabel } from '../../../domain/deal.rules';
import { DealRecord, DealStage } from '../../../domain/deal.types';

export interface ActiveCardDragState {
  deal: DealRecord;
  x: number;
  y: number;
  width: number;
  overStage: DealStage;
}

interface UseKanbanCardDragOptions {
  scrollerRef: RefObject<HTMLDivElement | null>;
  onMoveStage: (deal: DealRecord, targetStage: DealStage) => void;
}

export function useKanbanCardDrag({ scrollerRef, onMoveStage }: UseKanbanCardDragOptions) {
  const [dragState, setDragState] = useState<ActiveCardDragState | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const latestMoveRef = useRef(onMoveStage);
  latestMoveRef.current = onMoveStage;

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('irm-dragging-card');
    };
  }, []);

  const detectStageAtPointer = (clientX: number, clientY: number, fallback: DealStage): DealStage => {
    const cols = document.querySelectorAll<HTMLElement>('[data-stage-col]');
    for (const col of cols) {
      const rect = col.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top - 40 &&
        clientY <= rect.bottom + 40
      ) {
        const stage = col.dataset.stageCol as DealStage | undefined;
        if (stage) return stage;
      }
    }
    return fallback;
  };

  const startCardPointerDown = (
    e: ReactPointerEvent<HTMLElement>,
    deal: DealRecord,
    cardEl: HTMLElement | null,
    fromHandle: boolean
  ) => {
    if (e.button !== 0 || !cardEl) return;
    if (e.pointerType === 'touch' && !fromHandle) return;

    const target = e.target as HTMLElement | null;
    if (!fromHandle && target?.closest('button, a, input, select, textarea')) return;

    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    const rect = cardEl.getBoundingClientRect();
    const offsetX = startX - rect.left;
    const offsetY = startY - rect.top;
    let active = false;
    let currentX = startX;
    let currentY = startY;
    let currentStage: DealStage = deal.stage;
    let autoScrollRaf: number | null = null;

    const stopAutoScroll = () => {
      if (autoScrollRaf !== null) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    };

    const tickAutoScroll = () => {
      const scroller = scrollerRef.current;
      if (active && scroller) {
        const box = scroller.getBoundingClientRect();
        const edge = 90;
        let delta = 0;
        if (currentX < box.left + edge) {
          delta = -Math.ceil(((box.left + edge - currentX) / edge) * 14);
        } else if (currentX > box.right - edge) {
          delta = Math.ceil(((currentX - (box.right - edge)) / edge) * 14);
        }
        if (delta !== 0) {
          scroller.scrollLeft += delta;
          currentStage = detectStageAtPointer(currentX, currentY, currentStage);
          setDragState((prev) => (prev ? { ...prev, overStage: currentStage } : prev));
        }
      }
      if (active) {
        autoScrollRaf = requestAnimationFrame(tickAutoScroll);
      }
    };

    const cleanup = () => {
      stopAutoScroll();
      document.documentElement.classList.remove('irm-dragging-card');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKeyDown);
      setDragState(null);
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      currentX = ev.clientX;
      currentY = ev.clientY;

      if (!active) {
        if (Math.hypot(currentX - startX, currentY - startY) < 5) return;
        active = true;
        document.documentElement.classList.add('irm-dragging-card');
        setLiveAnnouncement(`Arrastando ficha ${deal.ticket_code}. Use as setas ou solte sobre uma coluna.`);
        autoScrollRaf = requestAnimationFrame(tickAutoScroll);
      }

      currentStage = detectStageAtPointer(currentX, currentY, currentStage);
      setDragState({
        deal,
        x: currentX - offsetX,
        y: currentY - offsetY,
        width: rect.width,
        overStage: currentStage,
      });
    };

    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const wasActive = active;
      const finalStage = detectStageAtPointer(ev.clientX, ev.clientY, currentStage);
      cleanup();
      if (wasActive && finalStage !== deal.stage) {
        setLiveAnnouncement(`Ficha ${deal.ticket_code} movida para ${getStageLabel(finalStage)}.`);
        latestMoveRef.current(deal, finalStage);
      }
    };

    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        setLiveAnnouncement(`Arraste da ficha ${deal.ticket_code} cancelado.`);
        cleanup();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKeyDown);
  };

  return { dragState, liveAnnouncement, startCardPointerDown };
}
