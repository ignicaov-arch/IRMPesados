import { DealRecord, DealStage, KANBAN_STAGES } from '../../../domain/deal.types';

interface StageMobileTabsProps {
  activeStage: DealStage;
  onSelectStage: (stage: DealStage) => void;
  deals: ReadonlyArray<DealRecord>;
}

export function StageMobileTabs({ activeStage, onSelectStage, deals }: StageMobileTabsProps) {
  return (
    <div className="lg:hidden flex gap-2 overflow-x-auto pb-2 ui-scroll-area" role="tablist" aria-label="Etapas do Kanban">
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
            className={`irm-btn min-h-[48px] px-4 rounded-2xl border text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 cursor-pointer transition-colors ${
              active
                ? 'bg-[#0071e3] text-white border-[#0071e3]'
                : 'bg-[var(--ui-surface-solid)] text-[var(--ui-ink)] border-[var(--ui-border)]'
            }`}
          >
            <span>{stage.shortLabel}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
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
