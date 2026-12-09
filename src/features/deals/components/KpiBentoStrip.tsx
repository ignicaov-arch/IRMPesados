import { formatBrlCents } from '../../../domain/deal.rules';
import { BoardSummary } from '../../../domain/deal.types';

interface KpiBentoStripProps {
  summary: BoardSummary;
}

export function KpiBentoStrip({ summary }: KpiBentoStripProps) {
  const items = [
    {
      label: 'Em Esteira',
      value: formatBrlCents(summary.totalPipelineCents),
    },
    {
      label: 'Fichas Ativas',
      value: String(summary.totalDeals),
    },
    {
      label: '1º Pagamentos',
      value: formatBrlCents(summary.confirmedFirstPaymentCents),
    },
    {
      label: 'Entregas',
      value: String(summary.deliveredCount),
    },
  ];

  return (
    <section aria-label="Resumo operacional" className="grid grid-cols-2 lg:grid-cols-4 gap-2 shrink-0">
      {items.map((item) => (
        <article
          key={item.label}
          className="irm-card-surface px-3 py-1.5 lg:px-3.5 lg:py-2 rounded-2xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-0.5 lg:gap-2 min-w-0"
        >
          <p className="text-[11px] sm:text-xs font-medium text-[var(--ui-muted)] truncate">
            {item.label}
          </p>
          <p className="text-sm sm:text-base font-bold tracking-[-0.02em] tabular-nums text-[var(--ui-ink)] whitespace-nowrap">
            {item.value}
          </p>
        </article>
      ))}
    </section>
  );
}
