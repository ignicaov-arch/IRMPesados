import { formatBrlCents } from '../../../domain/deal.rules';
import { BoardSummary } from '../../../domain/deal.types';

interface KpiBentoStripProps {
  summary: BoardSummary;
}

export function KpiBentoStrip({ summary }: KpiBentoStripProps) {
  const items = [
    {
      label: 'Volume em Esteira',
      value: formatBrlCents(summary.totalPipelineCents),
      hint: 'Máquinas pré-aprovadas',
    },
    {
      label: 'Fichas Ativas',
      value: String(summary.totalDeals),
      hint: 'Negócios no fluxo',
    },
    {
      label: '1º Pagamentos',
      value: formatBrlCents(summary.confirmedFirstPaymentCents),
      hint: 'Confirmados / parciais',
    },
    {
      label: 'Entregas Liberadas',
      value: String(summary.deliveredCount),
      hint: 'Operações concluídas',
    },
  ];

  return (
    <section aria-label="Resumo operacional" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <article key={item.label} className="irm-card-surface p-4 rounded-[28px]">
          <div className="p-3 rounded-xl bg-[var(--ui-surface-hover)]">
            <p className="text-xs font-semibold text-[var(--ui-muted)]">{item.label}</p>
            <p className="mt-1 text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ui-ink)]">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-[var(--ui-muted)]">{item.hint}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
