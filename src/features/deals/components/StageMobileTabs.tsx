import { useEffect, useRef } from 'react';
import { DealRecord, DealStage, KANBAN_STAGES } from '../../../domain/deal.types';

interface StageMobileTabsProps {
  activeStage: DealStage;
  onSelectStage: (stage: DealStage) => void;
  deals: ReadonlyArray<DealRecord>;
}

export function StageMobileTabs({ activeStage, onSelectStage, deals }: StageMobileTabsProps) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    activeEl?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [activeStage]);

  return (
    <div
      ref={listRef}
      className="lg:hidden flex gap-1.5 pb-1 shrink-0 ui-tablist-scroll"
      role="tablist"
      aria-label="Etapas do Kanban"
    >
      {KANBAN_STAGES.map((stage) => {
        const count = deals.filter((d) => d.stage === stage.id).length;
        const active = activeStage === stage.id;
        return (
          <button
            key={stage.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectStage(stage.id)}
            className={`irm-btn shrink-0 snap-start min-h-[42px] px-3.5 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              active
                ? 'bg-[#0071e3] text-white border-[#0071e3]'
                : 'bg-[var(--ui-surface-solid)] text-[var(--ui-ink)] border-[var(--ui-border)]'
            }`}
          >
            <span>{stage.shortLabel}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                active ? 'bg-white/20 text-white' : 'bg-[var(--ui-surface-hover)] text-[var(--ui-muted)]'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
