import { centsToInputString, formatBrlCents, parseBrlInputToCents, recalcServerPrice } from '../../../domain/deal.rules';
import {
  CONTRACT_MODALITIES,
  ContractStatus,
  DealAttachment,
  DealRecord,
  DocsStatus,
  FirstPaymentStatus,
  PAYMENT_METHODS,
  StructuringStatus,
} from '../../../domain/deal.types';
import { AttachmentVault } from './AttachmentVault';

interface PillarPanelProps {
  deal: DealRecord;
  onChange: (patch: Partial<DealRecord>) => void;
  attachments: ReadonlyArray<DealAttachment>;
  onUploaded: (att: DealAttachment) => void;
  onDeleted: (attId: string) => void;
}

export function FirstPaymentPanel({ deal, onChange, attachments, onUploaded, onDeleted }: PillarPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="fp-status" className="block text-sm font-semibold mb-1.5">Status do 1º Pagamento</label>
          <select id="fp-status" className="ui-select" value={deal.first_payment_status} onChange={(e) => onChange({ first_payment_status: e.target.value as FirstPaymentStatus })}>
            <option value="pendente">Pendente</option>
            <option value="parcial">Parcial Recebido</option>
            <option value="confirmado">Confirmado / Compensado</option>
          </select>
        </div>
        <div>
          <label htmlFor="fp-value" className="block text-sm font-semibold mb-1.5">Valor do 1º Pagamento (R$)</label>
          <input id="fp-value" className="ui-input" inputMode="numeric" defaultValue={centsToInputString(deal.first_payment_cents)} onBlur={(e) => onChange({ first_payment_cents: parseBrlInputToCents(e.target.value) })} placeholder="0,00" />
        </div>
        <div>
          <label htmlFor="fp-method" className="block text-sm font-semibold mb-1.5">Forma de Pagamento</label>
          <select id="fp-method" className="ui-select" value={deal.first_payment_method} onChange={(e) => onChange({ first_payment_method: e.target.value })}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="fp-date" className="block text-sm font-semibold mb-1.5">Data do Pagamento</label>
          <input id="fp-date" type="date" className="ui-input" value={deal.first_payment_date} onChange={(e) => onChange({ first_payment_date: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="fp-notes" className="block text-sm font-semibold mb-1.5">Observações do 1º Pagamento</label>
          <textarea id="fp-notes" className="ui-textarea" value={deal.first_payment_notes} onChange={(e) => onChange({ first_payment_notes: e.target.value })} placeholder="Conta recebedora, chave PIX, banco..." />
        </div>
      </div>
      <AttachmentVault dealId={deal.id} category="primeiro_pagamento" attachments={attachments} onUploaded={onUploaded} onDeleted={onDeleted} />
    </div>
  );
}

export function DocumentationPanel({ deal, onChange, attachments, onUploaded, onDeleted }: PillarPanelProps) {
  const checks = [
    { key: 'doc_cnh_cnpj_ok' as const, label: 'CNH / RG / CPF ou Contrato Social' },
    { key: 'doc_address_ok' as const, label: 'Comprovante de Endereço Atualizado' },
    { key: 'doc_preapproval_ok' as const, label: 'Ficha Pré-Aprovada Conferida' },
    { key: 'doc_references_ok' as const, label: 'Certidões / Referências Comerciais' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor="doc-status" className="block text-sm font-semibold mb-1.5">Status da Documentação</label>
        <select id="doc-status" className="ui-select" value={deal.docs_status} onChange={(e) => onChange({ docs_status: e.target.value as DocsStatus })}>
          <option value="pendente">Pendente</option>
          <option value="em_conferencia">Em Conferência</option>
          <option value="aprovada">Documentação Aprovada</option>
        </select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {checks.map((item) => (
          <label key={item.key} className="min-h-[52px] px-4 py-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface-hover)] flex items-center gap-3 cursor-pointer">
            <input type="checkbox" className="h-5 w-5 shrink-0" checked={deal[item.key] === 1} onChange={(e) => onChange({ [item.key]: e.target.checked ? 1 : 0 })} />
            <span className="text-sm font-medium text-[var(--ui-ink)]">{item.label}</span>
          </label>
        ))}
      </div>
      <div>
        <label htmlFor="doc-notes" className="block text-sm font-semibold mb-1.5">Notas da Documentação</label>
        <textarea id="doc-notes" className="ui-textarea" value={deal.docs_notes} onChange={(e) => onChange({ docs_notes: e.target.value })} placeholder="Pendências, validade de documentos, observações..." />
      </div>
      <AttachmentVault dealId={deal.id} category="documentacao" attachments={attachments} onUploaded={onUploaded} onDeleted={onDeleted} />
    </div>
  );
}

export function ContractPanel({ deal, onChange, attachments, onUploaded, onDeleted }: PillarPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ct-status" className="block text-sm font-semibold mb-1.5">Status do Contrato</label>
          <select id="ct-status" className="ui-select" value={deal.contract_status} onChange={(e) => onChange({ contract_status: e.target.value as ContractStatus })}>
            <option value="rascunho">Em Elaboração</option>
            <option value="enviado_assinatura">Enviado para Assinatura</option>
            <option value="assinado">Contrato Assinado</option>
          </select>
        </div>
        <div>
          <label htmlFor="ct-number" className="block text-sm font-semibold mb-1.5">Número do Contrato</label>
          <input id="ct-number" className="ui-input" value={deal.contract_number} onChange={(e) => onChange({ contract_number: e.target.value })} placeholder="Ex.: CTR-2026-014" />
        </div>
        <div>
          <label htmlFor="ct-mod" className="block text-sm font-semibold mb-1.5">Modalidade Jurídica</label>
          <select id="ct-mod" className="ui-select" value={deal.contract_modality} onChange={(e) => onChange({ contract_modality: e.target.value })}>
            {CONTRACT_MODALITIES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ct-date" className="block text-sm font-semibold mb-1.5">Data da Assinatura</label>
          <input id="ct-date" type="date" className="ui-input" value={deal.contract_signed_date} onChange={(e) => onChange({ contract_signed_date: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ct-url" className="block text-sm font-semibold mb-1.5">Link Externo Assinatura Digital (HTTPS opcional)</label>
          <input id="ct-url" type="url" className="ui-input" value={deal.contract_external_url} onChange={(e) => onChange({ contract_external_url: e.target.value })} placeholder="https://..." />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ct-notes" className="block text-sm font-semibold mb-1.5">Cláusulas e Observações do Contrato</label>
          <textarea id="ct-notes" className="ui-textarea" value={deal.contract_notes} onChange={(e) => onChange({ contract_notes: e.target.value })} placeholder="Testemunhas, reconhecimento de firma, cartório..." />
        </div>
      </div>
      <AttachmentVault dealId={deal.id} category="contrato" attachments={attachments} onUploaded={onUploaded} onDeleted={onDeleted} />
    </div>
  );
}

export function StructuringPanel({ deal, onChange, attachments, onUploaded, onDeleted }: PillarPanelProps) {
  const preview = recalcServerPrice(deal.machine_value_cents, deal.first_payment_cents);

  return (
    <div className="flex flex-col gap-4">
      <div className="p-4 rounded-[24px] bg-[var(--ui-surface-hover)] border border-[var(--ui-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--ui-muted)]">Saldo Restante Estruturado</span>
        <span className="text-xl font-bold text-[var(--ui-ink)]">{formatBrlCents(preview.financedBalanceCents)}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="st-status" className="block text-sm font-semibold mb-1.5">Status da Estruturação</label>
          <select id="st-status" className="ui-select" value={deal.structuring_status} onChange={(e) => onChange({ structuring_status: e.target.value as StructuringStatus })}>
            <option value="em_montagem">Em Montagem</option>
            <option value="revisada">Revisada</option>
            <option value="concluida">Estruturação Concluída</option>
          </select>
        </div>
        <div>
          <label htmlFor="st-inst" className="block text-sm font-semibold mb-1.5">Quantidade de Parcelas</label>
          <input id="st-inst" type="number" min={1} max={120} className="ui-input" value={deal.installments_count} onChange={(e) => onChange({ installments_count: Math.max(1, Math.min(120, Number(e.target.value) || 1)) })} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="st-sched" className="block text-sm font-semibold mb-1.5">Cronograma de Vencimentos / Parcelas</label>
          <textarea id="st-sched" className="ui-textarea" value={deal.payment_schedule} onChange={(e) => onChange({ payment_schedule: e.target.value })} placeholder="Ex.: 24x mensais de R$ 15.000,00 todo dia 10..." />
        </div>
        <div>
          <label htmlFor="st-trade" className="block text-sm font-semibold mb-1.5">Permuta / Garantias</label>
          <input id="st-trade" className="ui-input" value={deal.trade_in_details} onChange={(e) => onChange({ trade_in_details: e.target.value })} placeholder="Máquina na troca, avalista, imóvel..." />
        </div>
        <div>
          <label htmlFor="st-freight" className="block text-sm font-semibold mb-1.5">Logística de Entrega / Prancha</label>
          <input id="st-freight" className="ui-input" value={deal.freight_logistics} onChange={(e) => onChange({ freight_logistics: e.target.value })} placeholder="Transportadora, data de embarque, destino..." />
        </div>
        <div className="sm:col-span-2">
          <label className="min-h-[52px] px-4 py-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface-hover)] flex items-center gap-3 cursor-pointer">
            <input type="checkbox" className="h-5 w-5 shrink-0" checked={deal.inspection_checklist_ok === 1} onChange={(e) => onChange({ inspection_checklist_ok: e.target.checked ? 1 : 0 })} />
            <span className="text-sm font-semibold text-[var(--ui-ink)]">Vistoria Cautelar, Chassi e Horímetro Conferidos</span>
          </label>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="st-notes" className="block text-sm font-semibold mb-1.5">Toda Estruturação (Anotações Gerais)</label>
          <textarea id="st-notes" className="ui-textarea" value={deal.structuring_notes} onChange={(e) => onChange({ structuring_notes: e.target.value })} placeholder="Detalhes completos do fechamento..." />
        </div>
      </div>
      <AttachmentVault dealId={deal.id} category="estruturacao" attachments={attachments} onUploaded={onUploaded} onDeleted={onDeleted} />
    </div>
  );
}
