export type DealStage =
  | 'pre_aprovada'
  | 'documentacao'
  | 'estruturacao'
  | 'contrato'
  | 'primeiro_pagamento'
  | 'entrega_concluida';

export type DealPriority = 'normal' | 'alta' | 'urgente';
export type FirstPaymentStatus = 'pendente' | 'parcial' | 'confirmado';
export type DocsStatus = 'pendente' | 'em_conferencia' | 'aprovada';
export type ContractStatus = 'rascunho' | 'enviado_assinatura' | 'assinado';
export type StructuringStatus = 'em_montagem' | 'revisada' | 'concluida';
export type AttachmentCategory =
  | 'primeiro_pagamento'
  | 'documentacao'
  | 'contrato'
  | 'estruturacao';

export interface DealRecord {
  id: string;
  workspace_id: string;
  sale_number: number;
  ticket_code: string;
  stage: DealStage;
  priority: DealPriority;
  client_name: string;
  client_document: string;
  client_phone: string;
  client_city_uf: string;
  seller_name: string;
  machine_category: string;
  machine_model: string;
  machine_year: string;
  machine_hours: string;
  machine_value_cents: number;
  first_payment_status: FirstPaymentStatus;
  first_payment_cents: number;
  first_payment_method: string;
  first_payment_date: string;
  first_payment_notes: string;
  docs_status: DocsStatus;
  doc_cnh_cnpj_ok: number;
  doc_address_ok: number;
  doc_preapproval_ok: number;
  doc_references_ok: number;
  docs_notes: string;
  contract_status: ContractStatus;
  contract_number: string;
  contract_modality: string;
  contract_signed_date: string;
  contract_external_url: string;
  contract_notes: string;
  structuring_status: StructuringStatus;
  financed_balance_cents: number;
  installments_count: number;
  payment_schedule: string;
  trade_in_details: string;
  freight_logistics: string;
  inspection_checklist_ok: number;
  structuring_notes: string;
  version: number;
  created_at: string;
  updated_at: string;
  attachments_count?: number;
}

export interface DealAttachment {
  id: string;
  deal_id: string;
  workspace_id: string;
  category: AttachmentCategory;
  r2_key: string;
  original_name: string;
  caption: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface DealActivity {
  id: string;
  deal_id: string;
  workspace_id: string;
  event_type: string;
  description: string;
  created_at: string;
}

export interface BoardSummary {
  totalDeals: number;
  totalPipelineCents: number;
  confirmedFirstPaymentCents: number;
  deliveredCount: number;
}

export const KANBAN_STAGES: ReadonlyArray<{ id: DealStage; label: string; shortLabel: string }> = [
  { id: 'pre_aprovada', label: 'Ficha Pré-Aprovada', shortLabel: 'Pré-Aprovada' },
  { id: 'documentacao', label: 'Documentação', shortLabel: 'Documentação' },
  { id: 'estruturacao', label: 'Estruturação', shortLabel: 'Estruturação' },
  { id: 'contrato', label: 'Contrato', shortLabel: 'Contrato' },
  { id: 'primeiro_pagamento', label: '1º Pagamento', shortLabel: '1º Pagto' },
  { id: 'entrega_concluida', label: 'Liberado / Entregue', shortLabel: 'Entregue' },
];

export const MACHINE_CATEGORIES = [
  'Retroescavadeira',
  'Escavadeira Hidráulica',
  'Pá Carregadeira',
  'Trator de Esteira',
  'Motoniveladora',
  'Rolo Compactador',
  'Mini Escavadeira / Bobcat',
  'Caminhão Basculante / Munck',
] as const;

export const PAYMENT_METHODS = [
  'PIX',
  'TED Bancária',
  'Boleto Bancário',
  'Consórcio / Financiamento',
  'Permuta + Volta',
] as const;

export const CONTRACT_MODALITIES = [
  'Venda Direta',
  'Alienação Fiduciária',
  'Reserva de Domínio',
  'Financiamento Bancário',
] as const;

export const ATTACHMENT_CATEGORY_LABELS: Record<AttachmentCategory, string> = {
  primeiro_pagamento: 'Primeiro Pagamento',
  documentacao: 'Documentação do Cliente',
  contrato: 'Contrato de Cliente',
  estruturacao: 'Toda Estruturação',
};
