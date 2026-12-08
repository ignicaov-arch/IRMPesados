import { UpdateDealInput } from './deal.schemas';
import { BoardSummary, DealRecord, DealStage, KANBAN_STAGES } from './deal.types';

const BIDI_RE = /[\u202A-\u202E\u2066-\u2069]/g;

export function sanitizeTextValue(raw: string): string {
  const nfc = raw.normalize('NFC').replace(BIDI_RE, '');
  let clean = '';
  for (let i = 0; i < nfc.length; i++) {
    const code = nfc.charCodeAt(i);
    const isUnsafeCtrl = (code >= 0 && code <= 8) || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127;
    if (!isUnsafeCtrl) clean += nfc[i];
  }
  return clean.trim();
}

export function recalcServerPrice(machineValueCents: number, firstPaymentCents: number): {
  machineValueCents: number;
  firstPaymentCents: number;
  financedBalanceCents: number;
} {
  const safeMachine = Math.max(0, Math.round(machineValueCents));
  const safeFirst = Math.max(0, Math.round(firstPaymentCents));
  const financedBalanceCents = Math.max(0, safeMachine - safeFirst);
  return {
    machineValueCents: safeMachine,
    firstPaymentCents: safeFirst,
    financedBalanceCents,
  };
}

export function formatBrlCents(cents: number): string {
  const value = Number.isFinite(cents) ? cents / 100 : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function parseBrlInputToCents(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 0;
  const num = Number.parseInt(digits, 10);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(num, 5_000_000_000);
}

export function centsToInputString(cents: number): string {
  if (!cents || cents <= 0) return '';
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function computeDealPillarProgress(deal: DealRecord): {
  paymentOk: boolean;
  docsOk: boolean;
  contractOk: boolean;
  structuringOk: boolean;
  completedCount: number;
} {
  const paymentOk = deal.first_payment_status === 'confirmado';
  const docsOk = deal.docs_status === 'aprovada';
  const contractOk = deal.contract_status === 'assinado';
  const structuringOk = deal.structuring_status === 'concluida';
  const completedCount = [paymentOk, docsOk, contractOk, structuringOk].filter(Boolean).length;
  return { paymentOk, docsOk, contractOk, structuringOk, completedCount };
}

export function summarizeBoardDeals(deals: ReadonlyArray<DealRecord>): BoardSummary {
  let totalPipelineCents = 0;
  let confirmedFirstPaymentCents = 0;
  let deliveredCount = 0;

  for (const deal of deals) {
    totalPipelineCents += deal.machine_value_cents;
    if (deal.first_payment_status === 'confirmado' || deal.first_payment_status === 'parcial') {
      confirmedFirstPaymentCents += deal.first_payment_cents;
    }
    if (deal.stage === 'entrega_concluida') {
      deliveredCount += 1;
    }
  }

  return {
    totalDeals: deals.length,
    totalPipelineCents,
    confirmedFirstPaymentCents,
    deliveredCount,
  };
}

export function getNextStage(current: DealStage): DealStage | null {
  const idx = KANBAN_STAGES.findIndex((s) => s.id === current);
  if (idx === -1 || idx >= KANBAN_STAGES.length - 1) return null;
  return KANBAN_STAGES[idx + 1].id;
}

export function formatTicketCode(year: number, seq: number): string {
  return `IRM-${year}-${String(seq).padStart(4, '0')}`;
}

export function getStageLabel(stage: DealStage): string {
  return KANBAN_STAGES.find((s) => s.id === stage)?.label ?? stage;
}

export function toUpdateDealPayload(draft: DealRecord): UpdateDealInput {
  return {
    version: draft.version,
    stage: draft.stage,
    priority: draft.priority,
    client_name: draft.client_name,
    client_document: draft.client_document,
    client_phone: draft.client_phone,
    client_city_uf: draft.client_city_uf,
    seller_name: draft.seller_name,
    machine_category: draft.machine_category,
    machine_model: draft.machine_model,
    machine_year: draft.machine_year,
    machine_hours: draft.machine_hours,
    machine_value_cents: draft.machine_value_cents,
    first_payment_status: draft.first_payment_status,
    first_payment_cents: draft.first_payment_cents,
    first_payment_method: draft.first_payment_method,
    first_payment_date: draft.first_payment_date,
    first_payment_notes: draft.first_payment_notes,
    docs_status: draft.docs_status,
    doc_cnh_cnpj_ok: draft.doc_cnh_cnpj_ok === 1,
    doc_address_ok: draft.doc_address_ok === 1,
    doc_preapproval_ok: draft.doc_preapproval_ok === 1,
    doc_references_ok: draft.doc_references_ok === 1,
    docs_notes: draft.docs_notes,
    contract_status: draft.contract_status,
    contract_number: draft.contract_number,
    contract_modality: draft.contract_modality,
    contract_signed_date: draft.contract_signed_date,
    contract_external_url: draft.contract_external_url,
    contract_notes: draft.contract_notes,
    structuring_status: draft.structuring_status,
    installments_count: draft.installments_count,
    payment_schedule: draft.payment_schedule,
    trade_in_details: draft.trade_in_details,
    freight_logistics: draft.freight_logistics,
    inspection_checklist_ok: draft.inspection_checklist_ok === 1,
    structuring_notes: draft.structuring_notes,
  };
}
