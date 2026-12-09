import { useRef, useState } from 'react';
import { DealRecord, DealStage, KANBAN_STAGES } from '../../../domain/deal.types';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../../../shared/icons/IrmIcons';
import { useHorizontalBoardPan } from '../hooks/useHorizontalBoardPan';
import { useKanbanCardDrag } from '../hooks/useKanbanCardDrag';
import { KanbanColumn } from './KanbanColumn';
import { KanbanDragOverlay } from './KanbanDragOverlay';
import { StageMobileTabs } from './StageMobileTabs';

interface KanbanBoardProps {
  deals: ReadonlyArray<DealRecord>;
  onOpenDeal: (id: string) => void;
  onMoveStage: (deal: DealRecord, targetStage: DealStage) => void;
  onOpenNewDeal: () => void;
}

export function KanbanBoard({ deals, onOpenDeal, onMoveStage, onOpenNewDeal }: KanbanBoardProps) {
  const [mobileStage, setMobileStage] = useState<DealStage>('pre_aprovada');
  const desktopScrollerRef = useRef<HTMLDivElement | null>(null);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);

  const drag = useKanbanCardDrag({ scrollerRef: desktopScrollerRef, onMoveStage });
  const pan = useHorizontalBoardPan(desktopScrollerRef, Boolean(drag.dragState));

  const handleSelectMobileStage = (stage: DealStage) => {
    setMobileStage(stage);
    const track = mobileTrackRef.current;
    const idx = KANBAN_STAGES.findIndex((s) => s.id === stage);
    if (track && idx >= 0) {
      track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
    }
  };

  const handleMobileTrackScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || track.clientWidth === 0) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    const stage = KANBAN_STAGES[idx];
    if (stage && stage.id !== mobileStage) {
      setMobileStage(stage.id);
    }
  };

  if (deals.length === 0) {
    return (
      <section className="irm-card-surface flex-1 min-h-0 p-6 sm:p-8 rounded-[32px] text-center flex flex-col items-center justify-center gap-4">
        <h2 className="text-xl font-semibold text-[var(--ui-ink)]">
          Nenhuma ficha pré-aprovada nesta visão
        </h2>
        <p className="text-sm sm:text-base text-[var(--ui-muted)] max-w-md">
          Cadastre a primeira máquina pesada pré-aprovada para controlar pagamento, documentação, contrato e estruturação.
        </p>
        <button
          type="button"
          onClick={onOpenNewDeal}
          className="irm-btn min-h-[52px] px-6 rounded-full bg-[#0071e3] text-white font-semibold text-base inline-flex items-center gap-2 cursor-pointer"
        >
          <PlusIcon size={20} />
          <span>Cadastrar Ficha Pré-Aprovada</span>
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Quadro Kanban Operacional" className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
      <div className="hidden lg:flex items-center justify-between px-1 shrink-0">
        <p className="text-xs text-[var(--ui-muted)]">
          Arraste a tela para os lados nas áreas livres ou mova as fichas entre colunas
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Rolar quadro para esquerda"
            onClick={() => pan.scrollByStep(-1)}
            className="irm-btn h-7 w-7 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] text-[var(--ui-ink)] flex items-center justify-center cursor-pointer"
          >
            <ChevronLeftIcon size={15} />
          </button>
          <button
            type="button"
            aria-label="Rolar quadro para direita"
            onClick={() => pan.scrollByStep(1)}
            className="irm-btn h-7 w-7 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] text-[var(--ui-ink)] flex items-center justify-center cursor-pointer"
          >
            <ChevronRightIcon size={15} />
          </button>
        </div>
      </div>

      <StageMobileTabs activeStage={mobileStage} onSelectStage={handleSelectMobileStage} deals={deals} />

      <div
        ref={mobileTrackRef}
        onScroll={handleMobileTrackScroll}
        className="flex lg:hidden flex-1 min-h-0 overflow-x-auto overflow-y-hidden snap-x snap-mandatory gap-3 ui-scroll-area pb-1"
      >
        {KANBAN_STAGES.map((stage) => (
          <KanbanColumn
            key={stage.id}
            variant="mobile"
            stageId={stage.id}
            stageLabel={stage.label}
            deals={deals.filter((d) => d.stage === stage.id)}
            onOpenDeal={onOpenDeal}
            onMoveStage={onMoveStage}
          />
        ))}
      </div>

      <div
        ref={desktopScrollerRef}
        onPointerDown={pan.onPointerDown}
        className={`hidden lg:flex flex-1 min-h-0 gap-3 overflow-x-auto overflow-y-hidden ui-scroll-area pb-1 irm-board-pan ${
          pan.isPanning ? 'is-panning' : ''
        }`}
      >
        {KANBAN_STAGES.map((stage) => {
          const isOver = drag.dragState?.overStage === stage.id;
          const showDropSlot = Boolean(isOver && drag.dragState && drag.dragState.deal.stage !== stage.id);
          return (
            <KanbanColumn
              key={stage.id}
              variant="desktop"
              stageId={stage.id}
              stageLabel={stage.label}
              deals={deals.filter((d) => d.stage === stage.id)}
              onOpenDeal={onOpenDeal}
              onMoveStage={onMoveStage}
              isOver={isOver}
              showDropSlot={showDropSlot}
              draggingDealId={drag.dragState?.deal.id ?? null}
              onCardPointerDown={drag.startCardPointerDown}
            />
          );
        })}
      </div>

      {drag.dragState && (
        <KanbanDragOverlay
          deal={drag.dragState.deal}
          x={drag.dragState.x}
          y={drag.dragState.y}
          width={drag.dragState.width}
          overStage={drag.dragState.overStage}
        />
      )}

      <div className="sr-only" aria-live="polite">
        {drag.liveAnnouncement}
      </div>
    </section>
  );
}
