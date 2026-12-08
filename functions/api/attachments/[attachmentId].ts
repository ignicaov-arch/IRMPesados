import { deleteAttachmentFromD1, findAttachmentByIdInD1 } from '../../../src/infra/d1/attachment.repository';
import { insertDealActivity } from '../../../src/infra/d1/deal.repository';
import { purgeBoardSummaryCache } from '../../../src/infra/edge/kv-rate-limit';
import { errorResponse, IrmEnv, jsonNoStore } from '../../env.types';

export const onRequestGet: PagesFunction<IrmEnv> = async ({ params, env }) => {
  const attachmentId = String(params.attachmentId || '').trim();
  if (!attachmentId) return errorResponse('Anexo não encontrado.', 404);

  const meta = await findAttachmentByIdInD1(env.DB, attachmentId);
  if (!meta) return errorResponse('Anexo não encontrado.', 404);

  const obj = await env.STORAGE.get(meta.r2_key);
  if (!obj) return errorResponse('Arquivo indisponível no cofre.', 404);

  const headers = new Headers({
    'Content-Type': meta.mime_type,
    'Content-Length': String(meta.size_bytes),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Cache-Control': 'private, max-age=3600',
    'Content-Disposition': `inline; filename="${meta.id}.${meta.r2_key.split('.').pop() || 'bin'}"`,
  });

  return new Response(obj.body, { status: 200, headers });
};

export const onRequestDelete: PagesFunction<IrmEnv> = async ({ params, env }) => {
  const attachmentId = String(params.attachmentId || '').trim();
  if (!attachmentId) return errorResponse('Anexo não encontrado.', 404);

  const meta = await findAttachmentByIdInD1(env.DB, attachmentId);
  if (!meta) return errorResponse('Anexo não encontrado.', 404);

  await env.STORAGE.delete(meta.r2_key);
  await deleteAttachmentFromD1(env.DB, attachmentId);
  await insertDealActivity(env.DB, meta.deal_id, 'ATTACHMENT_REMOVED', `Anexo removido (${meta.category}).`);
  await purgeBoardSummaryCache(env.CACHE_KV);

  return jsonNoStore({ deleted: true, id: attachmentId });
};
