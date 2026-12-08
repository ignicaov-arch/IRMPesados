import { formatTicketCode, recalcServerPrice, sanitizeTextValue } from '../../domain/deal.rules';
import { CreateDealInput, UpdateDealInput } from '../../domain/deal.schemas';
import { DealActivity, DealRecord, DealStage } from '../../domain/deal.types';

const WORKSPACE_ID = 'irm-pesados';

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export async function listDealsFromD1(
  db: D1Database,
  filters: { q?: string; stage?: string; priority?: string }
): Promise<DealRecord[]> {
  const stageVal = filters.stage?.trim() || null;
  const priorityVal = filters.priority?.trim() || null;
  const qRaw = filters.q?.trim() || '';
  const qLike = qRaw ? `%${escapeLikePattern(qRaw)}%` : null;

  const res = await db.prepare(
    `SELECT d.*, COALESCE(a.cnt, 0) AS attachments_count
     FROM deals d
     LEFT JOIN (
       SELECT deal_id, COUNT(*) AS cnt FROM deal_attachments GROUP BY deal_id
     ) a ON a.deal_id = d.id
     WHERE d.workspace_id = ?
       AND (? IS NULL OR d.stage = ?)
       AND (? IS NULL OR d.priority = ?)
       AND (? IS NULL OR d.client_name LIKE ? ESCAPE '\\' OR d.ticket_code LIKE ? ESCAPE '\\' OR d.machine_model LIKE ? ESCAPE '\\')
     ORDER BY d.sale_number DESC
     LIMIT 200`
  ).bind(
    WORKSPACE_ID,
    stageVal, stageVal,
    priorityVal, priorityVal,
    qLike, qLike, qLike, qLike
  ).all<DealRecord>();
  return res.results ?? [];
}

export async function findDealByIdInD1(db: D1Database, id: string): Promise<DealRecord | null> {
  const row = await db.prepare(
    `SELECT d.*, COALESCE((SELECT COUNT(*) FROM deal_attachments a WHERE a.deal_id = d.id), 0) AS attachments_count
     FROM deals d WHERE d.id = ? AND d.workspace_id = ?`
  ).bind(id, WORKSPACE_ID).first<DealRecord>();
  return row ?? null;
}

async function allocateNextTicket(db: D1Database): Promise<{ saleNumber: number; ticketCode: string }> {
  const year = new Date().getUTCFullYear();
  await db.prepare(
    `INSERT INTO ticket_counters (workspace_id, counter_year, last_seq) VALUES (?, ?, 0) ON CONFLICT (workspace_id, counter_year) DO NOTHING`
  ).bind(WORKSPACE_ID, year).run();

  const updated = await db.prepare(
    `UPDATE ticket_counters SET last_seq = last_seq + 1 WHERE workspace_id = ? AND counter_year = ? RETURNING last_seq`
  ).bind(WORKSPACE_ID, year).first<{ last_seq: number }>();

  const saleNumber = updated?.last_seq ?? 1;
  return { saleNumber, ticketCode: formatTicketCode(year, saleNumber) };
}

export async function insertDealActivity(
  db: D1Database,
  dealId: string,
  eventType: string,
  description: string
): Promise<void> {
  await db.prepare(
    `INSERT INTO deal_activities (id, deal_id, workspace_id, event_type, description, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  ).bind(crypto.randomUUID(), dealId, WORKSPACE_ID, eventType, sanitizeTextValue(description), new Date().toISOString()).run();
}

export async function listDealActivitiesFromD1(db: D1Database, dealId: string): Promise<DealActivity[]> {
  const res = await db.prepare(
    `SELECT id, deal_id, workspace_id, event_type, description, created_at FROM deal_activities WHERE deal_id = ? AND workspace_id = ? ORDER BY created_at DESC LIMIT 60`
  ).bind(dealId, WORKSPACE_ID).all<DealActivity>();
  return res.results ?? [];
}

export async function createDealInD1(db: D1Database, input: CreateDealInput): Promise<DealRecord> {
  const { saleNumber, ticketCode } = await allocateNextTicket(db);
  const pricing = recalcServerPrice(input.machine_value_cents, input.first_payment_cents ?? 0);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.prepare(
    `INSERT INTO deals (
      id, workspace_id, sale_number, ticket_code, stage, priority,
      client_name, client_document, client_phone, client_city_uf, seller_name,
      machine_category, machine_model, machine_year, machine_hours, machine_value_cents,
      first_payment_cents, first_payment_method, financed_balance_cents, structuring_notes,
      version, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'pre_aprovada', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).bind(
    id, WORKSPACE_ID, saleNumber, ticketCode, input.priority,
    sanitizeTextValue(input.client_name), sanitizeTextValue(input.client_document),
    sanitizeTextValue(input.client_phone), sanitizeTextValue(input.client_city_uf),
    sanitizeTextValue(input.seller_name), sanitizeTextValue(input.machine_category),
    sanitizeTextValue(input.machine_model), sanitizeTextValue(input.machine_year),
    sanitizeTextValue(input.machine_hours), pricing.machineValueCents,
    pricing.firstPaymentCents, sanitizeTextValue(input.first_payment_method),
    pricing.financedBalanceCents, sanitizeTextValue(input.structuring_notes), now, now
  ).run();

  await insertDealActivity(db, id, 'CREATED', `Ficha pré-aprovada ${ticketCode} criada.`);
  const created = await findDealByIdInD1(db, id);
  if (!created) throw new Error('DEAL_CREATE_FAILED');
  return created;
}

export async function updateDealInD1(
  db: D1Database,
  current: DealRecord,
  patch: UpdateDealInput
): Promise<DealRecord | null> {
  const pricing = recalcServerPrice(
    patch.machine_value_cents ?? current.machine_value_cents,
    patch.first_payment_cents ?? current.first_payment_cents
  );
  const now = new Date().toISOString();
  const boolToInt = (val: boolean | undefined, fallback: number) => (val === undefined ? fallback : val ? 1 : 0);

  const res = await db.prepare(
    `UPDATE deals SET
      stage = ?, priority = ?, client_name = ?, client_document = ?, client_phone = ?, client_city_uf = ?, seller_name = ?,
      machine_category = ?, machine_model = ?, machine_year = ?, machine_hours = ?, machine_value_cents = ?,
      first_payment_status = ?, first_payment_cents = ?, first_payment_method = ?, first_payment_date = ?, first_payment_notes = ?,
      docs_status = ?, doc_cnh_cnpj_ok = ?, doc_address_ok = ?, doc_preapproval_ok = ?, doc_references_ok = ?, docs_notes = ?,
      contract_status = ?, contract_number = ?, contract_modality = ?, contract_signed_date = ?, contract_external_url = ?, contract_notes = ?,
      structuring_status = ?, financed_balance_cents = ?, installments_count = ?, payment_schedule = ?, trade_in_details = ?, freight_logistics = ?,
      inspection_checklist_ok = ?, structuring_notes = ?, version = version + 1, updated_at = ?
    WHERE id = ? AND workspace_id = ? AND version = ?`
  ).bind(
    patch.stage ?? current.stage, patch.priority ?? current.priority,
    sanitizeTextValue(patch.client_name ?? current.client_name), sanitizeTextValue(patch.client_document ?? current.client_document),
    sanitizeTextValue(patch.client_phone ?? current.client_phone), sanitizeTextValue(patch.client_city_uf ?? current.client_city_uf),
    sanitizeTextValue(patch.seller_name ?? current.seller_name), sanitizeTextValue(patch.machine_category ?? current.machine_category),
    sanitizeTextValue(patch.machine_model ?? current.machine_model), sanitizeTextValue(patch.machine_year ?? current.machine_year),
    sanitizeTextValue(patch.machine_hours ?? current.machine_hours), pricing.machineValueCents,
    patch.first_payment_status ?? current.first_payment_status, pricing.firstPaymentCents,
    sanitizeTextValue(patch.first_payment_method ?? current.first_payment_method),
    sanitizeTextValue(patch.first_payment_date ?? current.first_payment_date),
    sanitizeTextValue(patch.first_payment_notes ?? current.first_payment_notes),
    patch.docs_status ?? current.docs_status, boolToInt(patch.doc_cnh_cnpj_ok, current.doc_cnh_cnpj_ok),
    boolToInt(patch.doc_address_ok, current.doc_address_ok), boolToInt(patch.doc_preapproval_ok, current.doc_preapproval_ok),
    boolToInt(patch.doc_references_ok, current.doc_references_ok), sanitizeTextValue(patch.docs_notes ?? current.docs_notes),
    patch.contract_status ?? current.contract_status, sanitizeTextValue(patch.contract_number ?? current.contract_number),
    sanitizeTextValue(patch.contract_modality ?? current.contract_modality), sanitizeTextValue(patch.contract_signed_date ?? current.contract_signed_date),
    sanitizeTextValue(patch.contract_external_url ?? current.contract_external_url), sanitizeTextValue(patch.contract_notes ?? current.contract_notes),
    patch.structuring_status ?? current.structuring_status, pricing.financedBalanceCents,
    patch.installments_count ?? current.installments_count, sanitizeTextValue(patch.payment_schedule ?? current.payment_schedule),
    sanitizeTextValue(patch.trade_in_details ?? current.trade_in_details), sanitizeTextValue(patch.freight_logistics ?? current.freight_logistics),
    boolToInt(patch.inspection_checklist_ok, current.inspection_checklist_ok),
    sanitizeTextValue(patch.structuring_notes ?? current.structuring_notes), now,
    current.id, WORKSPACE_ID, patch.version
  ).run();

  if ((res.meta?.changes ?? 0) === 0) return null;
  await insertDealActivity(db, current.id, 'UPDATED', 'Dados da ficha e estruturação atualizados.');
  return findDealByIdInD1(db, current.id);
}

export async function moveDealStageInD1(
  db: D1Database,
  id: string,
  nextStage: DealStage,
  expectedVersion?: number
): Promise<DealRecord | null> {
  const now = new Date().toISOString();
  const sql = expectedVersion !== undefined
    ? `UPDATE deals SET stage = ?, version = version + 1, updated_at = ? WHERE id = ? AND workspace_id = ? AND version = ?`
    : `UPDATE deals SET stage = ?, version = version + 1, updated_at = ? WHERE id = ? AND workspace_id = ?`;
  const args = expectedVersion !== undefined
    ? [nextStage, now, id, WORKSPACE_ID, expectedVersion]
    : [nextStage, now, id, WORKSPACE_ID];

  const res = await db.prepare(sql).bind(...args).run();
  if ((res.meta?.changes ?? 0) === 0) return null;
  await insertDealActivity(db, id, 'STAGE_MOVED', `Movida para etapa ${nextStage}.`);
  return findDealByIdInD1(db, id);
}

export async function deleteDealInD1(db: D1Database, id: string): Promise<boolean> {
  const res = await db.prepare(`DELETE FROM deals WHERE id = ? AND workspace_id = ?`).bind(id, WORKSPACE_ID).run();
  return (res.meta?.changes ?? 0) > 0;
}
