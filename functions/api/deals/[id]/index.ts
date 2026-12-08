import { UpdateDealSchema } from '../../../../src/domain/deal.schemas';
import { listDealAttachmentsFromD1 } from '../../../../src/infra/d1/attachment.repository';
import {
  deleteDealInD1,
  findDealByIdInD1,
  listDealActivitiesFromD1,
  updateDealInD1,
} from '../../../../src/infra/d1/deal.repository';
import { purgeBoardSummaryCache } from '../../../../src/infra/edge/kv-rate-limit';
import { errorResponse, IrmEnv, jsonNoStore } from '../../../env.types';

export const onRequestGet: PagesFunction<IrmEnv> = async ({ params, env }) => {
  const id = String(params.id || '').trim();
  if (!id) return errorResponse('Ficha não encontrada.', 404);

  const deal = await findDealByIdInD1(env.DB, id);
  if (!deal) return errorResponse('Ficha não encontrada.', 404);

  const [attachments, activities] = await Promise.all([
    listDealAttachmentsFromD1(env.DB, id),
    listDealActivitiesFromD1(env.DB, id),
  ]);

  return jsonNoStore({ deal, attachments, activities });
};

export const onRequestPatch: PagesFunction<IrmEnv> = async ({ params, request, env }) => {
  const id = String(params.id || '').trim();
  if (!id) return errorResponse('Ficha não encontrada.', 404);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse('JSON inválido na atualização.', 400);
  }

  const parsed = UpdateDealSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse('Dados inválidos ou campos não permitidos.', 400);
  }

  const current = await findDealByIdInD1(env.DB, id);
  if (!current) return errorResponse('Ficha não encontrada.', 404);

  const updated = await updateDealInD1(env.DB, current, parsed.data);
  if (!updated) {
    return errorResponse('Conflito de edição simultânea. Recarregue a ficha.', 409);
  }

  await purgeBoardSummaryCache(env.CACHE_KV);
  return jsonNoStore({ deal: updated });
};

export const onRequestDelete: PagesFunction<IrmEnv> = async ({ params, env }) => {
  const id = String(params.id || '').trim();
  if (!id) return errorResponse('Ficha não encontrada.', 404);

  const current = await findDealByIdInD1(env.DB, id);
  if (!current) return errorResponse('Ficha não encontrada.', 404);

  const attachments = await listDealAttachmentsFromD1(env.DB, id);
  for (const att of attachments) {
    await env.STORAGE.delete(att.r2_key);
  }

  const deleted = await deleteDealInD1(env.DB, id);
  if (!deleted) return errorResponse('Ficha não encontrada.', 404);

  await purgeBoardSummaryCache(env.CACHE_KV);
  return jsonNoStore({ deleted: true, id });
};
