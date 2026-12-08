import { sanitizeTextValue } from '../../domain/deal.rules';
import { AttachmentCategory, DealAttachment } from '../../domain/deal.types';

const WORKSPACE_ID = 'irm-pesados';

export async function insertAttachmentInD1(
  db: D1Database,
  params: {
    id: string;
    dealId: string;
    category: AttachmentCategory;
    r2Key: string;
    originalName: string;
    caption: string;
    mimeType: string;
    sizeBytes: number;
  }
): Promise<DealAttachment> {
  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO deal_attachments (
      id, deal_id, workspace_id, category, r2_key, original_name, caption, mime_type, size_bytes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    params.id,
    params.dealId,
    WORKSPACE_ID,
    params.category,
    params.r2Key,
    sanitizeTextValue(params.originalName).slice(0, 180) || 'arquivo',
    sanitizeTextValue(params.caption).slice(0, 160),
    params.mimeType,
    params.sizeBytes,
    now
  ).run();

  const row = await findAttachmentByIdInD1(db, params.id);
  if (!row) throw new Error('ATTACHMENT_INSERT_FAILED');
  return row;
}

export async function listDealAttachmentsFromD1(db: D1Database, dealId: string): Promise<DealAttachment[]> {
  const res = await db.prepare(
    `SELECT id, deal_id, workspace_id, category, r2_key, original_name, caption, mime_type, size_bytes, created_at
     FROM deal_attachments
     WHERE deal_id = ? AND workspace_id = ?
     ORDER BY created_at DESC
     LIMIT 100`
  ).bind(dealId, WORKSPACE_ID).all<DealAttachment>();
  return res.results ?? [];
}

export async function findAttachmentByIdInD1(db: D1Database, attachmentId: string): Promise<DealAttachment | null> {
  const row = await db.prepare(
    `SELECT id, deal_id, workspace_id, category, r2_key, original_name, caption, mime_type, size_bytes, created_at
     FROM deal_attachments
     WHERE id = ? AND workspace_id = ?`
  ).bind(attachmentId, WORKSPACE_ID).first<DealAttachment>();
  return row ?? null;
}

export async function deleteAttachmentFromD1(db: D1Database, attachmentId: string): Promise<boolean> {
  const res = await db.prepare(
    `DELETE FROM deal_attachments WHERE id = ? AND workspace_id = ?`
  ).bind(attachmentId, WORKSPACE_ID).run();
  return (res.meta?.changes ?? 0) > 0;
}
