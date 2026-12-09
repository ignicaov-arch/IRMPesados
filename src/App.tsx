import { useCallback, useEffect, useState } from 'react';
import { summarizeBoardDeals } from './domain/deal.rules';
import { CreateDealInput, UpdateDealInput } from './domain/deal.schemas';
import {
  BoardSummary,
  DealActivity,
  DealAttachment,
  DealRecord,
  DealStage,
} from './domain/deal.types';
import {
  createDealApi,
  deleteDealApi,
  fetchDealDetail,
  fetchDealsBoard,
  moveDealStageApi,
  updateDealApi,
} from './features/deals/api/deals.client';
import { DealsListView } from './features/deals/components/DealsListView';
import { DealWorkspaceDialog } from './features/deals/components/DealWorkspaceDialog';
import { KanbanBoard } from './features/deals/components/KanbanBoard';
import { KpiBentoStrip } from './features/deals/components/KpiBentoStrip';
import { NewDealDialog } from './features/deals/components/NewDealDialog';
import { TopGlassBar } from './features/deals/components/TopGlassBar';

const EMPTY_SUMMARY: BoardSummary = {
  totalDeals: 0,
  totalPipelineCents: 0,
  confirmedFirstPaymentCents: 0,
  deliveredCount: 0,
};

export function App() {
  const [deals, setDeals] = useState<DealRecord[]>([]);
  const [summary, setSummary] = useState<BoardSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [activeDeal, setActiveDeal] = useState<DealRecord | null>(null);
  const [attachments, setAttachments] = useState<DealAttachment[]>([]);
  const [activities, setActivities] = useState<DealActivity[]>([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const loadBoard = useCallback(async () => {
    try {
      const data = await fetchDealsBoard({ q: query, priority: priorityFilter });
      setDeals(data.deals);
      setSummary(data.summary);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Erro ao carregar fichas.');
    } finally {
      setLoading(false);
    }
  }, [query, priorityFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBoard();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadBoard]);

  const handleOpenDeal = async (id: string) => {
    try {
      const detail = await fetchDealDetail(id);
      setActiveDeal(detail.deal);
      setAttachments(detail.attachments);
      setActivities(detail.activities);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Erro ao abrir ficha.');
    }
  };

  const handleCreateDeal = async (input: CreateDealInput) => {
    const res = await createDealApi(input);
    setStatusMessage(`Ficha ${res.deal.ticket_code} criada com sucesso.`);
    await loadBoard();
  };

  const handleMoveStage = async (deal: DealRecord, stage: DealStage) => {
    if (deal.stage === stage) return;
    const prevDeals = deals;
    const optimisticDeals = deals.map((item) =>
      item.id === deal.id ? { ...item, stage, version: item.version + 1 } : item
    );
    setDeals(optimisticDeals);
    setSummary(summarizeBoardDeals(optimisticDeals));

    try {
      const res = await moveDealStageApi(deal.id, stage, deal.version);
      const syncedDeals = optimisticDeals.map((item) =>
        item.id === deal.id
          ? { ...res.deal, attachments_count: res.deal.attachments_count ?? item.attachments_count }
          : item
      );
      setDeals(syncedDeals);
      setSummary(summarizeBoardDeals(syncedDeals));
      setStatusMessage(`Ficha ${deal.ticket_code} movida no Kanban.`);
    } catch (err) {
      setDeals(prevDeals);
      setSummary(summarizeBoardDeals(prevDeals));
      setStatusMessage(err instanceof Error ? err.message : 'Erro ao mover ficha.');
      await loadBoard();
    }
  };

  const handleSaveDeal = async (id: string, patch: UpdateDealInput) => {
    const res = await updateDealApi(id, patch);
    setActiveDeal(res.deal);
    setStatusMessage(`Ficha ${res.deal.ticket_code} salva.`);
    await loadBoard();
  };

  const handleDeleteDeal = async (id: string) => {
    await deleteDealApi(id);
    setActiveDeal(null);
    setStatusMessage('Ficha excluída do sistema.');
    await loadBoard();
  };

  return (
    <div className="h-dvh max-h-dvh overflow-hidden flex flex-col">
      <TopGlassBar
        query={query}
        onQueryChange={setQuery}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenNewDeal={() => setNewDealOpen(true)}
      />

      <main className="flex-1 min-h-0 max-w-[1680px] w-full mx-auto px-3 sm:px-5 lg:px-6 py-2 lg:py-2.5 flex flex-col gap-2 lg:gap-2.5 overflow-hidden">
        {statusMessage && (
          <div role="status" aria-live="polite" className="px-3.5 py-1.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs sm:text-sm font-medium text-[var(--ui-ink)]">{statusMessage}</span>
            <button type="button" onClick={() => setStatusMessage('')} className="text-xs font-semibold text-[#0071e3] cursor-pointer">
              Dispensar
            </button>
          </div>
        )}

        <KpiBentoStrip summary={summary} />

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div key={n} className="irm-card-surface h-48 rounded-[28px] animate-pulse" />
            ))}
          </div>
        ) : viewMode === 'kanban' ? (
          <KanbanBoard
            deals={deals}
            onOpenDeal={handleOpenDeal}
            onMoveStage={handleMoveStage}
            onOpenNewDeal={() => setNewDealOpen(true)}
          />
        ) : (
          <DealsListView deals={deals} onOpenDeal={handleOpenDeal} onMoveStage={handleMoveStage} />
        )}
      </main>

      <NewDealDialog open={newDealOpen} onClose={() => setNewDealOpen(false)} onSubmit={handleCreateDeal} />

      <DealWorkspaceDialog
        deal={activeDeal}
        attachments={attachments}
        activities={activities}
        onClose={() => setActiveDeal(null)}
        onSave={handleSaveDeal}
        onDelete={handleDeleteDeal}
        onAttachmentAdded={(att) => {
          setAttachments((prev) => [att, ...prev]);
          void loadBoard();
        }}
        onAttachmentDeleted={(attId) => {
          setAttachments((prev) => prev.filter((a) => a.id !== attId));
          void loadBoard();
        }}
      />
    </div>
  );
}

export default App;
