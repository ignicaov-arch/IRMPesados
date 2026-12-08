import { useState } from 'react';
import { formatBrlCents } from '../../../domain/deal.rules';
import { DealRecord, DealStage, KANBAN_STAGES } from '../../../domain/deal.types';
import { PlusIcon } from '../../../shared/icons/IrmIcons';
import { DealKanbanCard } from './DealKanbanCard';
import { StageMobileTabs } from './StageMobileTabs';

interface KanbanBoardProps {
  deals: ReadonlyArray<DealRecord>;
  onOpenDeal: (id: string) => void;
  onMoveStage: (deal: DealRecord, targetStage: DealStage) => void;
  onOpenNewDeal: () => void;
}

export function KanbanBoard({ deals, onOpenDeal, onMoveStage, onOpenNewDeal }: KanbanBoardProps) {
  const [mobileStage, setMobileStage] = useState<DealStage>('pre_aprovada');
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null);

  const handleDrop = (targetStage: DealStage) => {
    setDragOverStage(null);
    if (!draggedDealId) return;
    const found = deals.find((d) => d.id === draggedDealId);
    setDraggedDealId(null);
    if (found && found.stage !== targetStage) {
      onMoveStage(found, targetStage);
    }
  };

  if (deals.length === 0) {
    return (
      <section className="irm-card-surface p-8 rounded-[32px] text-center flex flex-col items-center gap-4">
        <h2 className="text-xl font-semibold text-[var(--ui-ink)]">
          Nenhuma ficha pré-aprovada nesta visão
        </h2>
        <p className="text-base text-[var(--ui-muted)] max-w-md">
          Cadastre a primeira máquina pesada pré-aprovada para controlar pagamento, documentação, contrato e estruturação.
        </p>
        <button
          type="button"
          onClick={onOpenNewDeal}
          className="irm-btn min-h-[54px] px-6 rounded-full bg-[#0071e3] text-white font-semibold text-base inline-flex items-center gap-2 cursor-pointer"
        >
          <PlusIcon size={20} />
          <span>Cadastrar Ficha Pré-Aprovada</span>
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Quadro Kanban Operacional" className="flex flex-col gap-4">
      <StageMobileTabs activeStage={mobileStage} onSelectStage={setMobileStage} deals={deals} />

      <div className="lg:hidden flex flex-col gap-3">
        {deals
          .filter((d) => d.stage === mobileStage)
          .map((deal) => (
            <DealKanbanCard
              key={deal.id}
              deal={deal}
              onOpen={onOpenDeal}
              onAdvance={onMoveStage}
            />
          ))}
        {deals.filter((d) => d.stage === mobileStage).length === 0 && (
          <div className="irm-card-surface p-6 rounded-[28px] text-center text-sm text-[var(--ui-muted)]">
            Sem fichas nesta etapa no momento.
          </div>
        )}
      </div>

      <div className="hidden lg:flex lg:gap-4 lg:items-start lg:overflow-x-auto ui-scroll-area pb-4">
        {KANBAN_STAGES.map((stage) => {
          const colDeals = deals.filter((d) => d.stage === stage.id);
          const colTotal = colDeals.reduce((acc, d) => acc + d.machine_value_cents, 0);
          const isOver = dragOverStage === stage.id;
          return (
            <div
              key={stage.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage.id);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stage.id)}
              className={`min-w-[290px] w-[290px] xl:flex-1 xl:min-w-[275px] shrink-0 p-3.5 rounded-[32px] transition-colors min-h-[440px] flex flex-col gap-3 ${
                isOver ? 'irm-kanban-col-active' : 'irm-kanban-col'
              }`}
            >
              <div className="p-3 rounded-xl bg-[var(--ui-surface-hover)] flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--ui-ink)]">{stage.label}</h2>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--ui-surface-solid)] border border-[var(--ui-border)]">
                    {colDeals.length}
                  </span>
                </div>
                <p className="text-xs font-medium text-[var(--ui-muted)]">{formatBrlCents(colTotal)}</p>
              </div>

              <div className="flex flex-col gap-3">
                {colDeals.map((deal) => (
                  <DealKanbanCard
                    key={deal.id}
                    deal={deal}
                    onOpen={onOpenDeal}
                    onAdvance={onMoveStage}
                    onDragStart={setDraggedDealId}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
