import { z } from 'zod';

const STAGE_VALUES = [
  'pre_aprovada',
  'documentacao',
  'estruturacao',
  'contrato',
  'primeiro_pagamento',
  'entrega_concluida',
] as const;

const PRIORITY_VALUES = ['normal', 'alta', 'urgente'] as const;
const PAYMENT_STATUS_VALUES = ['pendente', 'parcial', 'confirmado'] as const;
const DOCS_STATUS_VALUES = ['pendente', 'em_conferencia', 'aprovada'] as const;
const CONTRACT_STATUS_VALUES = ['rascunho', 'enviado_assinatura', 'assinado'] as const;
const STRUCTURING_STATUS_VALUES = ['em_montagem', 'revisada', 'concluida'] as const;
const CATEGORY_VALUES = ['primeiro_pagamento', 'documentacao', 'contrato', 'estruturacao'] as const;

export function validateSafeExternalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === '') return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const CreateDealSchema = z.object({
  client_name: z.string().trim().min(2).max(120),
  client_document: z.string().trim().max(32).optional().default(''),
  client_phone: z.string().trim().max(32).optional().default(''),
  client_city_uf: z.string().trim().max(80).optional().default(''),
  seller_name: z.string().trim().min(2).max(60).optional().default('Bruno'),
  priority: z.enum(PRIORITY_VALUES).optional().default('normal'),
  machine_category: z.string().trim().min(2).max(60),
  machine_model: z.string().trim().min(2).max(120),
  machine_year: z.string().trim().max(16).optional().default(''),
  machine_hours: z.string().trim().max(24).optional().default(''),
  machine_value_cents: z.number().int().min(0).max(5_000_000_000),
  first_payment_cents: z.number().int().min(0).max(5_000_000_000).optional().default(0),
  first_payment_method: z.string().trim().max(60).optional().default('PIX'),
  structuring_notes: z.string().trim().max(2000).optional().default(''),
}).strict();

export const UpdateDealSchema = z.object({
  version: z.number().int().min(1),
  stage: z.enum(STAGE_VALUES).optional(),
  priority: z.enum(PRIORITY_VALUES).optional(),
  client_name: z.string().trim().min(2).max(120).optional(),
  client_document: z.string().trim().max(32).optional(),
  client_phone: z.string().trim().max(32).optional(),
  client_city_uf: z.string().trim().max(80).optional(),
  seller_name: z.string().trim().min(2).max(60).optional(),
  machine_category: z.string().trim().min(2).max(60).optional(),
  machine_model: z.string().trim().min(2).max(120).optional(),
  machine_year: z.string().trim().max(16).optional(),
  machine_hours: z.string().trim().max(24).optional(),
  machine_value_cents: z.number().int().min(0).max(5_000_000_000).optional(),
  first_payment_status: z.enum(PAYMENT_STATUS_VALUES).optional(),
  first_payment_cents: z.number().int().min(0).max(5_000_000_000).optional(),
  first_payment_method: z.string().trim().max(60).optional(),
  first_payment_date: z.string().trim().max(32).optional(),
  first_payment_notes: z.string().trim().max(2000).optional(),
  docs_status: z.enum(DOCS_STATUS_VALUES).optional(),
  doc_cnh_cnpj_ok: z.boolean().optional(),
  doc_address_ok: z.boolean().optional(),
  doc_preapproval_ok: z.boolean().optional(),
  doc_references_ok: z.boolean().optional(),
  docs_notes: z.string().trim().max(2000).optional(),
  contract_status: z.enum(CONTRACT_STATUS_VALUES).optional(),
  contract_number: z.string().trim().max(60).optional(),
  contract_modality: z.string().trim().max(60).optional(),
  contract_signed_date: z.string().trim().max(32).optional(),
  contract_external_url: z.string().trim().max(300).refine(validateSafeExternalUrl, {
    message: 'URL do contrato deve iniciar com https://',
  }).optional(),
  contract_notes: z.string().trim().max(2000).optional(),
  structuring_status: z.enum(STRUCTURING_STATUS_VALUES).optional(),
  installments_count: z.number().int().min(1).max(120).optional(),
  payment_schedule: z.string().trim().max(2000).optional(),
  trade_in_details: z.string().trim().max(2000).optional(),
  freight_logistics: z.string().trim().max(1000).optional(),
  inspection_checklist_ok: z.boolean().optional(),
  structuring_notes: z.string().trim().max(4000).optional(),
}).strict();

export const MoveDealStageSchema = z.object({
  stage: z.enum(STAGE_VALUES),
  version: z.number().int().min(1).optional(),
}).strict();

export const UploadAttachmentMetaSchema = z.object({
  category: z.enum(CATEGORY_VALUES),
  caption: z.string().trim().max(160).optional().default(''),
}).strict();

export type CreateDealInput = z.infer<typeof CreateDealSchema>;
export type UpdateDealInput = z.infer<typeof UpdateDealSchema>;
