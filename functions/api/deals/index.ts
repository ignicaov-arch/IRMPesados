import { summarizeBoardDeals } from '../../../src/domain/deal.rules';
import { CreateDealSchema } from '../../../src/domain/deal.schemas';
import { createDealInD1, listDealsFromD1 } from '../../../src/infra/d1/deal.repository';
import { withD1Idempotency } from '../../../src/infra/d1/idempotency.repository';
import {
  purgeBoardSummaryCache,
  readBoardSummaryCache,
  writeBoardSummaryCache,
} from '../../../src/infra/edge/kv-rate-limit';
import { errorResponse, IrmEnv, jsonNoStore } from '../../env.types';

export const onRequestGet: PagesFunction<IrmEnv> = async ({ request, env }) => {
  const url = new URL(request.url);
  const q = url.searchParams.get('q') ?? undefined;
  const stage = url.searchParams.get('stage') ?? undefined;
  const priority = url.searchParams.get('priority') ?? undefined;
  const forceFresh = url.searchParams.get('fresh') === '1';
  const hasFilters = Boolean(q?.trim() || stage?.trim() || priority?.trim());

  if (!hasFilters && !forceFresh) {
    const cached = await readBoardSummaryCache(env.CACHE_KV);
    if (cached) {
      return jsonNoStore({ ...cached, source: 'kv-cache' });
    }
  }

  const deals = await listDealsFromD1(env.DB, { q, stage, priority });
  const summary = summarizeBoardDeals(deals);
  const payload = { deals, summary, cachedAt: new Date().toISOString() };

  if (!hasFilters) {
    await writeBoardSummaryCache(env.CACHE_KV, payload);
  }
  return jsonNoStore({ ...payload, source: 'd1' });
};

export const onRequestPost: PagesFunction<IrmEnv> = async ({ request, env }) => {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse('JSON inválido na requisição.', 400);
  }

  const parsed = CreateDealSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse('Dados inválidos para criação da ficha.', 400);
  }

  const idemKey = request.headers.get('idempotency-key');
  const exec = await withD1Idempotency(env.DB, idemKey, '/api/deals', parsed.data, async () => {
    const deal = await createDealInD1(env.DB, parsed.data);
    await purgeBoardSummaryCache(env.CACHE_KV);
    return { status: 201, body: { deal } };
  });

  return jsonNoStore(
    exec.body,
    exec.status,
    exec.replayed ? { 'Idempotent-Replayed': 'true' } : undefined
  );
};
