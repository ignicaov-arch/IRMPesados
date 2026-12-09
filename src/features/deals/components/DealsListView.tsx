import { computeDealPillarProgress, formatBrlCents } from '../../../domain/deal.rules';
import { DealRecord, DealStage, KANBAN_STAGES } from '../../../domain/deal.types';

interface DealsListViewProps {
  deals: ReadonlyArray<DealRecord>;
  onOpenDeal: (id: string) => void;
  onMoveStage: (deal: DealRecord, stage: DealStage) => void;
}

export function DealsListView({ deals, onOpenDeal, onMoveStage }: DealsListViewProps) {
  return (
    <section
      aria-label="Lista operacional de fichas"
      className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden ui-scroll-area pr-1 flex flex-col gap-2.5"
    >
      {deals.map((deal) => {
        const prog = computeDealPillarProgress(deal);
        return (
          <article
            key={deal.id}
            className="irm-card-surface p-4 rounded-[28px] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
          >
            <div className="p-3 rounded-xl bg-[var(--ui-surface-hover)] flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#0071e3]/12 text-[#0071e3] dark:text-[#60a5fa]">
                    {deal.ticket_code}
                  </span>
                  <span className="text-xs text-[var(--ui-muted)]">Vendedor: {deal.seller_name}</span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-[var(--ui-ink)]">{deal.client_name}</h3>
                <p className="text-sm text-[var(--ui-muted)]">
                  {deal.machine_category}: {deal.machine_model}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-base font-bold text-[var(--ui-ink)]">
                  {formatBrlCents(deal.machine_value_cents)}
                </p>
                <p className="text-xs text-[var(--ui-muted)]">
                  {prog.completedCount}/4 pilares concluídos · {deal.attachments_count ?? 0} anexos
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:min-w-[340px]">
              <label htmlFor={`list-stage-${deal.id}`} className="sr-only">
                Etapa da ficha {deal.ticket_code}
              </label>
              <select
                id={`list-stage-${deal.id}`}
                value={deal.stage}
                onChange={(e) => onMoveStage(deal, e.target.value as DealStage)}
                className="ui-select sm:flex-1"
              >
                {KANBAN_STAGES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onOpenDeal(deal.id)}
                className="irm-btn min-h-[52px] px-5 rounded-xl bg-[#0071e3] hover:bg-[#0062c4] text-white text-base font-semibold cursor-pointer whitespace-nowrap"
              >
                Abrir Ficha
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
