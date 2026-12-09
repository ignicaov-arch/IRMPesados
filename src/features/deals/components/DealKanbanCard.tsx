import { PointerEvent as ReactPointerEvent, useRef } from 'react';
import { computeDealPillarProgress, formatBrlCents, getNextStage } from '../../../domain/deal.rules';
import { DealRecord, DealStage } from '../../../domain/deal.types';
import { CameraUploadIcon, ChevronRightIcon, GripDotsIcon } from '../../../shared/icons/IrmIcons';

interface DealKanbanCardProps {
  deal: DealRecord;
  onOpen: (id: string) => void;
  onAdvance: (deal: DealRecord, nextStage: DealStage) => void;
  isDraggingSource?: boolean;
  onCardPointerDown?: (
    e: ReactPointerEvent<HTMLElement>,
    deal: DealRecord,
    cardEl: HTMLElement | null,
    fromHandle: boolean
  ) => void;
}

const PRIORITY_STYLES: Record<DealRecord['priority'], string> = {
  urgente: 'bg-red-600/15 text-red-700 dark:text-red-300 border-red-600/30',
  alta: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  normal: 'bg-slate-500/12 text-[var(--ui-muted)] border-[var(--ui-border)]',
};

export function DealKanbanCard({
  deal,
  onOpen,
  onAdvance,
  isDraggingSource = false,
  onCardPointerDown,
}: DealKanbanCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const progress = computeDealPillarProgress(deal);
  const nextStage = getNextStage(deal.stage);

  const pillars = [
    { key: '1º Pagto', ok: progress.paymentOk },
    { key: 'Docs', ok: progress.docsOk },
    { key: 'Contrato', ok: progress.contractOk },
    { key: 'Estruturação', ok: progress.structuringOk },
  ];

  return (
    <article
      ref={cardRef}
      data-card-drag={deal.id}
      onPointerDown={(e) => onCardPointerDown?.(e, deal, cardRef.current, false)}
      className={`irm-card-surface p-3 rounded-[24px] flex flex-col gap-2 shrink-0 select-none transition-opacity duration-150 ${
        isDraggingSource
          ? 'opacity-35 scale-[0.98] border-dashed border-[#0071e3]/60'
          : onCardPointerDown
            ? 'cursor-grab'
            : ''
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap bg-[#0071e3]/12 text-[#0071e3] dark:text-[#60a5fa]">
          {deal.ticket_code}
        </span>
        <div className="flex items-center gap-1">
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap border ${PRIORITY_STYLES[deal.priority]}`}>
            {deal.priority.toUpperCase()}
          </span>
          {onCardPointerDown && (
            <button
              type="button"
              aria-label={`Arrastar ficha ${deal.ticket_code}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                onCardPointerDown(e, deal, cardRef.current, true);
              }}
              className="irm-drag-handle h-7 w-7 rounded-lg text-[var(--ui-muted)] hover:text-[var(--ui-ink)] hover:bg-[var(--ui-surface-hover)] flex items-center justify-center shrink-0"
            >
              <GripDotsIcon size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[var(--ui-surface-hover)] flex flex-col gap-0.5">
        <h3 className="text-[15px] font-semibold text-[var(--ui-ink)] leading-snug line-clamp-1">
          {deal.client_name}
        </h3>
        <p className="text-xs text-[var(--ui-muted)] line-clamp-1">
          {deal.machine_category}: {deal.machine_model}
          {deal.machine_year ? ` (${deal.machine_year})` : ''}
        </p>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-[var(--ui-ink)]">
            {formatBrlCents(deal.machine_value_cents)}
          </span>
          <span className="text-xs text-[var(--ui-muted)] inline-flex items-center gap-1">
            <CameraUploadIcon size={13} />
            {deal.attachments_count ?? 0}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1" aria-label="Status dos 4 pilares">
        {pillars.map((p) => (
          <div
            key={p.key}
            className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center justify-between border ${
              p.ok
                ? 'bg-emerald-600/12 text-emerald-700 dark:text-emerald-300 border-emerald-600/25'
                : 'bg-transparent text-[var(--ui-muted)] border-[var(--ui-border)]'
            }`}
          >
            <span className="truncate">{p.key}</span>
            <span>{p.ok ? 'OK' : '...'}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => onOpen(deal.id)}
          className="irm-btn min-h-[46px] lg:min-h-[38px] px-2.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-hover)] hover:bg-[#0071e3] hover:text-white hover:border-[#0071e3] text-xs sm:text-sm font-semibold text-[var(--ui-ink)] cursor-pointer transition-colors"
        >
          Abrir Ficha
        </button>
        {nextStage ? (
          <button
            type="button"
            onClick={() => onAdvance(deal, nextStage)}
            className="irm-btn min-h-[46px] lg:min-h-[38px] px-2.5 rounded-xl bg-[#0071e3] hover:bg-[#0062c4] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <span>Avançar</span>
            <ChevronRightIcon size={14} />
          </button>
        ) : (
          <div className="min-h-[46px] lg:min-h-[38px] px-2.5 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold flex items-center justify-center">
            Concluída
          </div>
        )}
      </div>
    </article>
  );
}
