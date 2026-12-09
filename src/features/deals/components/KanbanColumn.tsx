import { PointerEvent as ReactPointerEvent } from 'react';
import { formatBrlCents } from '../../../domain/deal.rules';
import { DealRecord, DealStage } from '../../../domain/deal.types';
import { DealKanbanCard } from './DealKanbanCard';

interface KanbanColumnProps {
  stageId: DealStage;
  stageLabel: string;
  deals: ReadonlyArray<DealRecord>;
  onOpenDeal: (id: string) => void;
  onMoveStage: (deal: DealRecord, targetStage: DealStage) => void;
  isOver?: boolean;
  showDropSlot?: boolean;
  draggingDealId?: string | null;
  onCardPointerDown?: (
    e: ReactPointerEvent<HTMLElement>,
    deal: DealRecord,
    cardEl: HTMLElement | null,
    fromHandle: boolean
  ) => void;
  variant: 'mobile' | 'desktop';
}

export function KanbanColumn({
  stageId,
  stageLabel,
  deals,
  onOpenDeal,
  onMoveStage,
  isOver = false,
  showDropSlot = false,
  draggingDealId = null,
  onCardPointerDown,
  variant,
}: KanbanColumnProps) {
  const colTotal = deals.reduce((acc, d) => acc + d.machine_value_cents, 0);
  const sizeClass =
    variant === 'mobile'
      ? 'w-full shrink-0 snap-start h-full min-h-0'
      : 'h-full min-h-0 w-[276px] min-w-[276px] 2xl:flex-1 2xl:min-w-[252px] shrink-0 transition-colors';

  return (
    <div
      data-stage-col={variant === 'desktop' ? stageId : undefined}
      className={`${sizeClass} p-2.5 rounded-[26px] flex flex-col gap-2 ${
        isOver ? 'irm-kanban-col-active' : 'irm-kanban-col'
      }`}
    >
      <div className="px-3 py-2 rounded-2xl bg-[var(--ui-surface-hover)] shrink-0 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[var(--ui-ink)] truncate">{stageLabel}</h2>
          <p className="text-xs font-medium text-[var(--ui-muted)] truncate">{formatBrlCents(colTotal)}</p>
        </div>
        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--ui-surface-solid)] border border-[var(--ui-border)] shrink-0">
          {deals.length}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden ui-scroll-area pr-0.5 flex flex-col gap-2">
        {showDropSlot && (
          <div className="h-14 rounded-2xl border-2 border-dashed border-[#0071e3]/60 bg-[#0071e3]/10 flex items-center justify-center text-xs font-semibold text-[#0071e3] shrink-0">
            Soltar ficha aqui
          </div>
        )}
        {deals.map((deal) => (
          <DealKanbanCard
            key={deal.id}
            deal={deal}
            onOpen={onOpenDeal}
            onAdvance={onMoveStage}
            isDraggingSource={draggingDealId === deal.id}
            onCardPointerDown={onCardPointerDown}
          />
        ))}
        {variant === 'mobile' && deals.length === 0 && (
          <div className="p-6 rounded-2xl border border-dashed border-[var(--ui-border)] text-center text-sm text-[var(--ui-muted)]">
            Sem fichas nesta etapa no momento.
          </div>
        )}
      </div>
    </div>
  );
}
