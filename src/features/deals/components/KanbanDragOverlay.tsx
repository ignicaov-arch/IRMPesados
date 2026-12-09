import { formatBrlCents, getStageLabel } from '../../../domain/deal.rules';
import { DealRecord, DealStage } from '../../../domain/deal.types';

interface KanbanDragOverlayProps {
  deal: DealRecord;
  x: number;
  y: number;
  width: number;
  overStage: DealStage;
}

const PRIORITY_BADGE: Record<DealRecord['priority'], string> = {
  urgente: 'bg-red-600/15 text-red-700 dark:text-red-300 border-red-600/30',
  alta: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  normal: 'bg-slate-500/12 text-[var(--ui-muted)] border-[var(--ui-border)]',
};

export function KanbanDragOverlay({ deal, x, y, width, overStage }: KanbanDragOverlayProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: `${width}px`,
        transform: `translate3d(${x}px, ${y}px, 0) scale(1.02)`,
      }}
      className="pointer-events-none fixed left-0 top-0 z-50 irm-drag-overlay-card p-3 rounded-[24px] flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap bg-[#0071e3]/12 text-[#0071e3] dark:text-[#60a5fa]">
          {deal.ticket_code}
        </span>
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap border ${PRIORITY_BADGE[deal.priority]}`}>
          {deal.priority.toUpperCase()}
        </span>
      </div>

      <div className="p-2.5 rounded-xl bg-[var(--ui-surface-hover)] flex flex-col gap-0.5">
        <p className="text-sm font-semibold text-[var(--ui-ink)] line-clamp-1">{deal.client_name}</p>
        <p className="text-xs text-[var(--ui-muted)] line-clamp-1">
          {deal.machine_category}: {deal.machine_model}
        </p>
        <p className="mt-0.5 text-sm font-bold text-[var(--ui-ink)]">
          {formatBrlCents(deal.machine_value_cents)}
        </p>
      </div>

      <div className="px-3 py-1.5 rounded-xl bg-[#0071e3] text-white text-xs font-semibold flex items-center justify-between gap-2">
        <span>Soltar em</span>
        <span className="truncate">{getStageLabel(overStage)}</span>
      </div>
    </div>
  );
}
