import { MoveDealStageSchema } from '../../../../src/domain/deal.schemas';
import { findDealByIdInD1, moveDealStageInD1 } from '../../../../src/infra/d1/deal.repository';
import { purgeBoardSummaryCache } from '../../../../src/infra/edge/kv-rate-limit';
import { errorResponse, IrmEnv, jsonNoStore } from '../../../env.types';

export const onRequestPatch: PagesFunction<IrmEnv> = async ({ params, request, env }) => {
  const id = String(params.id || '').trim();
  if (!id) return errorResponse('Ficha não encontrada.', 404);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse('JSON inválido na mudança de etapa.', 400);
  }

  const parsed = MoveDealStageSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse('Etapa inválida.', 400);
  }

  const existing = await findDealByIdInD1(env.DB, id);
  if (!existing) return errorResponse('Ficha não encontrada.', 404);

  const updated = await moveDealStageInD1(env.DB, id, parsed.data.stage, parsed.data.version);
  if (!updated) {
    return errorResponse('Conflito de versão ao mover etapa. Recarregue.', 409);
  }

  await purgeBoardSummaryCache(env.CACHE_KV);
  return jsonNoStore({ deal: updated });
};
