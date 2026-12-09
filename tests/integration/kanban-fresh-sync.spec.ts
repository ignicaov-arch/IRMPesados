import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { onRequestGet as listDealsGet, onRequestPost as createDealPost } from '../../functions/api/deals/index';
import { onRequestPatch as moveStagePatch } from '../../functions/api/deals/[id]/stage';
import { writeBoardSummaryCache } from '../../src/infra/edge/kv-rate-limit';
import { buildCtx, createTestEdgeEnv } from '../helpers/edge-test-harness';

describe('IRM System — Consistência D1 vs KV Eventual Consistency (?fresh=1)', () => {
  let env: ReturnType<typeof createTestEdgeEnv>;

  beforeEach(() => {
    env = createTestEdgeEnv();
  });

  afterEach(() => {
    env.close();
  });

  it('bypassa KV stale quando ?fresh=1 é enviado e evita erro 409 em movimentações seguidas', async () => {
    const createRes = await createDealPost(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            client_name: 'Locadora Vale Verde',
            machine_category: 'Pá Carregadeira',
            machine_model: 'CAT 924K',
            machine_value_cents: 55_000_000,
          }),
        }),
        env
      )
    );
    expect(createRes.status).toBe(201);
    const { deal } = (await createRes.json()) as { deal: { id: string; version: number } };

    // Popula KV inicial com versão 1
    const firstList = await listDealsGet(buildCtx(new Request('https://irmpesados.pages.dev/api/deals'), env));
    const firstPayload = (await firstList.json()) as { deals: Array<{ version: number }>; summary: never; cachedAt: string };
    expect(firstPayload.deals[0].version).toBe(1);

    // Move etapa 1 -> version 2 no D1
    const move1 = await moveStagePatch(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}/stage`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ stage: 'documentacao', version: 1 }),
        }),
        env,
        { id: deal.id }
      )
    );
    expect(move1.status).toBe(200);

    // Simula eventual consistency do KV devolvendo versão obsoleta (1)
    await writeBoardSummaryCache(env.CACHE_KV, {
      deals: firstPayload.deals as never,
      summary: firstPayload.summary,
      cachedAt: new Date().toISOString(),
    });

    // ?fresh=1 consulta D1 diretamente e atualiza KV sem retornar versão velha
    const freshRes = await listDealsGet(buildCtx(new Request('https://irmpesados.pages.dev/api/deals?fresh=1'), env));
    expect(freshRes.status).toBe(200);
    const freshBody = (await freshRes.json()) as { source: string; deals: Array<{ version: number; stage: string }> };
    expect(freshBody.source).toBe('d1');
    expect(freshBody.deals[0].version).toBe(2);
    expect(freshBody.deals[0].stage).toBe('documentacao');

    // Segunda movimentação consecutiva com a versão fresca não sofre HTTP 409
    const move2 = await moveStagePatch(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}/stage`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ stage: 'estruturacao', version: freshBody.deals[0].version }),
        }),
        env,
        { id: deal.id }
      )
    );
    expect(move2.status).toBe(200);
    const move2Body = (await move2.json()) as { deal: { version: number; stage: string } };
    expect(move2Body.deal.version).toBe(3);
    expect(move2Body.deal.stage).toBe('estruturacao');
  });
});
