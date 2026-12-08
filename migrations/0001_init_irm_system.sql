-- IRM System (Cloudflare D1 / SQLite ACID Schema)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS ticket_counters (
  workspace_id TEXT NOT NULL,
  counter_year INTEGER NOT NULL,
  last_seq INTEGER NOT NULL DEFAULT 0 CHECK (last_seq >= 0),
  PRIMARY KEY (workspace_id, counter_year)
);

CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'irm-pesados',
  sale_number INTEGER NOT NULL CHECK (sale_number > 0),
  ticket_code TEXT NOT NULL UNIQUE,
  stage TEXT NOT NULL CHECK (stage IN (
    'pre_aprovada',
    'documentacao',
    'estruturacao',
    'contrato',
    'primeiro_pagamento',
    'entrega_concluida'
  )),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'alta', 'urgente')),
  client_name TEXT NOT NULL,
  client_document TEXT NOT NULL DEFAULT '',
  client_phone TEXT NOT NULL DEFAULT '',
  client_city_uf TEXT NOT NULL DEFAULT '',
  seller_name TEXT NOT NULL DEFAULT 'Bruno',
  machine_category TEXT NOT NULL,
  machine_model TEXT NOT NULL,
  machine_year TEXT NOT NULL DEFAULT '',
  machine_hours TEXT NOT NULL DEFAULT '',
  machine_value_cents INTEGER NOT NULL DEFAULT 0 CHECK (machine_value_cents >= 0),

  -- Pilar 1: Primeiro Pagamento do Cliente
  first_payment_status TEXT NOT NULL DEFAULT 'pendente' CHECK (first_payment_status IN ('pendente', 'parcial', 'confirmado')),
  first_payment_cents INTEGER NOT NULL DEFAULT 0 CHECK (first_payment_cents >= 0),
  first_payment_method TEXT NOT NULL DEFAULT 'PIX',
  first_payment_date TEXT NOT NULL DEFAULT '',
  first_payment_notes TEXT NOT NULL DEFAULT '',

  -- Pilar 2: Documentacao do Cliente
  docs_status TEXT NOT NULL DEFAULT 'pendente' CHECK (docs_status IN ('pendente', 'em_conferencia', 'aprovada')),
  doc_cnh_cnpj_ok INTEGER NOT NULL DEFAULT 0 CHECK (doc_cnh_cnpj_ok IN (0, 1)),
  doc_address_ok INTEGER NOT NULL DEFAULT 0 CHECK (doc_address_ok IN (0, 1)),
  doc_preapproval_ok INTEGER NOT NULL DEFAULT 1 CHECK (doc_preapproval_ok IN (0, 1)),
  doc_references_ok INTEGER NOT NULL DEFAULT 0 CHECK (doc_references_ok IN (0, 1)),
  docs_notes TEXT NOT NULL DEFAULT '',

  -- Pilar 3: Contrato de Cliente
  contract_status TEXT NOT NULL DEFAULT 'rascunho' CHECK (contract_status IN ('rascunho', 'enviado_assinatura', 'assinado')),
  contract_number TEXT NOT NULL DEFAULT '',
  contract_modality TEXT NOT NULL DEFAULT 'Venda Direta',
  contract_signed_date TEXT NOT NULL DEFAULT '',
  contract_external_url TEXT NOT NULL DEFAULT '',
  contract_notes TEXT NOT NULL DEFAULT '',

  -- Pilar 4: Toda Estruturacao
  structuring_status TEXT NOT NULL DEFAULT 'em_montagem' CHECK (structuring_status IN ('em_montagem', 'revisada', 'concluida')),
  financed_balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (financed_balance_cents >= 0),
  installments_count INTEGER NOT NULL DEFAULT 1 CHECK (installments_count >= 1 AND installments_count <= 120),
  payment_schedule TEXT NOT NULL DEFAULT '',
  trade_in_details TEXT NOT NULL DEFAULT '',
  freight_logistics TEXT NOT NULL DEFAULT '',
  inspection_checklist_ok INTEGER NOT NULL DEFAULT 0 CHECK (inspection_checklist_ok IN (0, 1)),
  structuring_notes TEXT NOT NULL DEFAULT '',

  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deals_workspace_stage ON deals(workspace_id, stage, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_deals_ticket ON deals(ticket_code);
CREATE INDEX IF NOT EXISTS idx_deals_sale_num ON deals(workspace_id, sale_number DESC);

CREATE TABLE IF NOT EXISTS deal_attachments (
  id TEXT PRIMARY KEY,
  deal_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL DEFAULT 'irm-pesados',
  category TEXT NOT NULL CHECK (category IN ('primeiro_pagamento', 'documentacao', 'contrato', 'estruturacao')),
  r2_key TEXT NOT NULL UNIQUE,
  original_name TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_attachments_deal_cat ON deal_attachments(deal_id, category, created_at DESC);

CREATE TABLE IF NOT EXISTS deal_activities (
  id TEXT PRIMARY KEY,
  deal_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL DEFAULT 'irm-pesados',
  event_type TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_activities_deal ON deal_activities(deal_id, created_at DESC);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  workspace_id TEXT NOT NULL,
  idem_key TEXT NOT NULL,
  request_path TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RESOLVED')),
  response_status INTEGER,
  response_body TEXT,
  locked_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, idem_key)
);

CREATE INDEX IF NOT EXISTS idx_idempotency_exp ON idempotency_keys(expires_at);
