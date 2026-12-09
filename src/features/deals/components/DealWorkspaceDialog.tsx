import { useEffect, useRef, useState } from 'react';
import { toUpdateDealPayload } from '../../../domain/deal.rules';
import { UpdateDealInput } from '../../../domain/deal.schemas';
import {
  DealActivity,
  DealAttachment,
  DealRecord,
  DealStage,
  KANBAN_STAGES,
} from '../../../domain/deal.types';
import { attachDialogLightDismissFallback } from '../../../shared/dom/dialogEnhancements';
import { CheckCircleIcon, CloseIcon, TrashIcon } from '../../../shared/icons/IrmIcons';
import {
  ContractPanel,
  DocumentationPanel,
  FirstPaymentPanel,
  StructuringPanel,
} from './DealPillarPanels';
import { DealSummaryTab } from './DealSummaryTab';

type TabKey = 'resumo' | 'pagamento' | 'documentacao' | 'contrato' | 'estruturacao' | 'historico';

interface DealWorkspaceDialogProps {
  deal: DealRecord | null;
  attachments: DealAttachment[];
  activities: DealActivity[];
  onClose: () => void;
  onSave: (id: string, patch: UpdateDealInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAttachmentAdded: (att: DealAttachment) => void;
  onAttachmentDeleted: (attId: string) => void;
}

const TABS: ReadonlyArray<{ key: TabKey; label: string }> = [
  { key: 'resumo', label: 'Resumo' },
  { key: 'pagamento', label: '1º Pagamento' },
  { key: 'documentacao', label: 'Documentação' },
  { key: 'contrato', label: 'Contrato' },
  { key: 'estruturacao', label: 'Estruturação' },
  { key: 'historico', label: 'Histórico' },
];

export function DealWorkspaceDialog(props: DealWorkspaceDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<DealRecord | null>(props.deal);
  const [tab, setTab] = useState<TabKey>('resumo');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setDraft(props.deal);
    setConfirmDelete(false);
    setErrorMsg('');
    if (props.deal) setTab('resumo');
  }, [props.deal]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (props.deal && !dlg.open) dlg.showModal();
    if (!props.deal && dlg.open) dlg.close();
    return attachDialogLightDismissFallback(dlg, props.onClose);
  }, [props.deal, props.onClose]);

  useEffect(() => {
    const activeTab = tablistRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    activeTab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tab]);

  const patchDraft = (partial: Partial<DealRecord>) => {
    setDraft((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  const handleSave = async () => {
    if (!draft) return;
    setErrorMsg('');
    setSaving(true);
    try {
      await props.onSave(draft.id, toUpdateDealPayload(draft));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar ficha.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialogRef} closedby="any" onClose={props.onClose} aria-labelledby="ws-title" className="irm-dialog">
      {draft && (
        <div className="flex flex-col max-h-[calc(100dvh-24px)]">
          <div className="irm-frosted-bar px-5 sm:px-6 py-4 border-b shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#0071e3] text-white shrink-0">
                {draft.ticket_code}
              </span>
              <div className="min-w-0">
                <h1 id="ws-title" className="text-lg sm:text-xl font-semibold text-[var(--ui-ink)] truncate">
                  {draft.client_name}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--ui-muted)] truncate">
                  {draft.machine_category}: {draft.machine_model}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="ws-stage" className="sr-only">Etapa do Kanban</label>
              <select id="ws-stage" className="ui-select min-w-[180px]" value={draft.stage} onChange={(e) => patchDraft({ stage: e.target.value as DealStage })}>
                {KANBAN_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <button type="button" onClick={props.onClose} aria-label="Fechar ficha" className="irm-btn min-h-[52px] min-w-[52px] rounded-2xl border border-[var(--ui-border)] flex items-center justify-center cursor-pointer">
                <CloseIcon size={20} />
              </button>
            </div>
          </div>

          <div ref={tablistRef} className="px-5 sm:px-6 py-3 border-b border-[var(--ui-border)] flex gap-2 ui-tablist-scroll shrink-0" role="tablist" aria-label="Seções da ficha">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`irm-btn shrink-0 snap-start min-h-[48px] px-4 rounded-2xl text-sm font-semibold whitespace-nowrap cursor-pointer ${tab === t.key ? 'bg-[#0071e3] text-white' : 'bg-[var(--ui-surface-hover)] text-[var(--ui-ink)]'}`}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="ui-scroll-area p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col gap-4">
            {errorMsg && <div role="alert" className="p-3.5 rounded-xl bg-red-600/12 text-red-700 dark:text-red-300 text-sm font-medium">{errorMsg}</div>}

            {tab === 'resumo' && <DealSummaryTab draft={draft} onChange={patchDraft} />}
            {tab === 'pagamento' && <FirstPaymentPanel deal={draft} onChange={patchDraft} attachments={props.attachments} onUploaded={props.onAttachmentAdded} onDeleted={props.onAttachmentDeleted} />}
            {tab === 'documentacao' && <DocumentationPanel deal={draft} onChange={patchDraft} attachments={props.attachments} onUploaded={props.onAttachmentAdded} onDeleted={props.onAttachmentDeleted} />}
            {tab === 'contrato' && <ContractPanel deal={draft} onChange={patchDraft} attachments={props.attachments} onUploaded={props.onAttachmentAdded} onDeleted={props.onAttachmentDeleted} />}
            {tab === 'estruturacao' && <StructuringPanel deal={draft} onChange={patchDraft} attachments={props.attachments} onUploaded={props.onAttachmentAdded} onDeleted={props.onAttachmentDeleted} />}
            {tab === 'historico' && (
              <ul className="flex flex-col gap-2">
                {props.activities.map((act) => (
                  <li key={act.id} className="p-3.5 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface-hover)] flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[var(--ui-ink)]">{act.description}</span>
                    <span className="text-xs text-[var(--ui-muted)] whitespace-nowrap">{new Date(act.created_at).toLocaleString('pt-BR')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="irm-frosted-bar px-5 sm:px-6 py-4 border-t shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {!confirmDelete ? (
              <button type="button" onClick={() => setConfirmDelete(true)} className="irm-btn min-h-[50px] px-4 rounded-2xl border border-red-600/30 text-red-600 font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
                <TrashIcon size={18} />
                <span>Excluir Ficha</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => props.onDelete(draft.id)} className="irm-btn min-h-[50px] px-4 rounded-2xl bg-red-600 text-white font-semibold text-sm cursor-pointer">
                  Confirmar Exclusão
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="irm-btn min-h-[50px] px-4 rounded-2xl border border-[var(--ui-border)] text-sm font-semibold cursor-pointer">
                  Cancelar
                </button>
              </div>
            )}

            <button type="button" disabled={saving} onClick={handleSave} className="irm-btn min-h-[52px] px-7 rounded-2xl bg-[#0071e3] hover:bg-[#0062c4] text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
              <CheckCircleIcon size={20} />
              <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
