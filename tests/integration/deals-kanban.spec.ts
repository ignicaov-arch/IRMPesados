import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { onRequestGet as healthGet, onRequestHead as healthHead } from '../../functions/api/health';
import { onRequestGet as listDealsGet, onRequestPost as createDealPost } from '../../functions/api/deals/index';
import {
  onRequestDelete as deleteDeal,
  onRequestGet as getDeal,
  onRequestPatch as patchDeal,
} from '../../functions/api/deals/[id]/index';
import { onRequestPatch as moveStagePatch } from '../../functions/api/deals/[id]/stage';
import worker, { runMaintenanceCycle } from '../../workers/irm-maintenance.worker';
import { buildCtx, createTestEdgeEnv } from '../helpers/edge-test-harness';

describe('IRM System — Kanban, Enumeração de Vendas, 4 Pilares & Idempotência D1/KV', () => {
  let env: ReturnType<typeof createTestEdgeEnv>;

  beforeEach(() => {
    env = createTestEdgeEnv();
  });

  afterEach(() => {
    env.close();
  });

  it('health endpoint responde HTTP 200 em GET e HEAD com D1, KV e R2 ativos', async () => {
    const rGet = await healthGet(buildCtx(new Request('https://irmpesados.pages.dev/api/health'), env));
    expect(rGet.status).toBe(200);
    const body = (await rGet.json()) as { status: string; db: boolean; kv: boolean; r2: boolean };
    expect(body).toMatchObject({ status: 'ok', db: true, kv: true, r2: true });

    const rHead = await healthHead(buildCtx(new Request('https://irmpesados.pages.dev/api/health', { method: 'HEAD' }), env));
    expect(rHead.status).toBe(200);
  });

  it('cria fichas com numeração sequencial única e respeita Idempotency-Key em Promise.all', async () => {
    const payload = {
      client_name: 'Terraplenagem Horizonte Ltda',
      client_document: '12.345.678/0001-90',
      client_phone: '31999990000',
      client_city_uf: 'Belo Horizonte / MG',
      seller_name: 'Bruno',
      priority: 'alta',
      machine_category: 'Escavadeira Hidráulica',
      machine_model: 'CAT 320D2',
      machine_year: '2022',
      machine_hours: '2.400h',
      machine_value_cents: 65_000_000,
      first_payment_cents: 15_000_000,
      first_payment_method: 'PIX',
    };

    const req1 = new Request('https://irmpesados.pages.dev/api/deals', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': 'idem-cat-320' },
      body: JSON.stringify(payload),
    });
    const req2 = new Request('https://irmpesados.pages.dev/api/deals', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': 'idem-cat-320' },
      body: JSON.stringify(payload),
    });

    const [res1, res2] = await Promise.all([
      createDealPost(buildCtx(req1, env)),
      createDealPost(buildCtx(req2, env)),
    ]);

    expect([res1.status, res2.status].every((s) => s === 201 || s === 409)).toBe(true);
    const listRes = await listDealsGet(buildCtx(new Request('https://irmpesados.pages.dev/api/deals'), env));
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as { deals: Array<{ ticket_code: string; financed_balance_cents: number }> };
    expect(listed.deals.length).toBe(1);
    expect(listed.deals[0].ticket_code).toMatch(/^IRM-\d{4}-0001$/);
    expect(listed.deals[0].financed_balance_cents).toBe(50_000_000);

    // Mesma chave com payload diferente retorna 422
    const conflictReq = new Request('https://irmpesados.pages.dev/api/deals', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': 'idem-cat-320' },
      body: JSON.stringify({ ...payload, client_name: 'Outro Cliente' }),
    });
    const conflictRes = await createDealPost(buildCtx(conflictReq, env));
    expect(conflictRes.status).toBe(422);
  });

  it('atualiza 4 pilares com recálculo no servidor, optimistic lock 409, move etapas e exclui ficha', async () => {
    const createdRes = await createDealPost(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            client_name: 'Construtora Minas Sul',
            machine_category: 'Retroescavadeira',
            machine_model: 'JCB 3CX 4x4',
            machine_value_cents: 42_000_000,
            first_payment_cents: 8_000_000,
          }),
        }),
        env
      )
    );
    expect(createdRes.status).toBe(201);
    const { deal } = (await createdRes.json()) as { deal: { id: string; version: number } };

    const updateRes = await patchDeal(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            version: deal.version,
            first_payment_status: 'confirmado',
            first_payment_cents: 12_000_000,
            docs_status: 'aprovada',
            doc_cnh_cnpj_ok: true,
            doc_address_ok: true,
            contract_status: 'assinado',
            contract_number: 'CTR-2026-88',
            contract_external_url: 'https://assinatura.irm.example/doc-88',
            structuring_status: 'concluida',
            installments_count: 24,
            freight_logistics: 'Prancha dedicada para Uberlândia/MG',
            inspection_checklist_ok: true,
          }),
        }),
        env,
        { id: deal.id }
      )
    );
    expect(updateRes.status).toBe(200);
    const updatedBody = (await updateRes.json()) as {
      deal: { version: number; financed_balance_cents: number; contract_status: string };
    };
    expect(updatedBody.deal.financed_balance_cents).toBe(30_000_000);
    expect(updatedBody.deal.contract_status).toBe('assinado');

    // Tentativa com versão obsoleta retorna 409 Conflict
    const staleRes = await patchDeal(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ version: 1, priority: 'urgente' }),
        }),
        env,
        { id: deal.id }
      )
    );
    expect(staleRes.status).toBe(409);

    // Move no Kanban para contrato
    const moveRes = await moveStagePatch(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}/stage`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ stage: 'contrato', version: updatedBody.deal.version }),
        }),
        env,
        { id: deal.id }
      )
    );
    expect(moveRes.status).toBe(200);

    // Worker de manutenção gera snapshot no R2 e atualiza KV
    const cycle = await runMaintenanceCycle(env);
    expect(cycle.snapshotKey).toMatch(/^backups\/snapshots\/\d{4}-\d{2}-\d{2}\.json$/);
    const snapObj = await env.STORAGE.get(cycle.snapshotKey);
    expect(snapObj).not.toBeNull();

    const workerHealth = await worker.fetch(new Request('https://worker.local/health'), env);
    expect(workerHealth.status).toBe(200);

    // Preflight OPTIONS & CORS estrito no Worker API router
    const preflight = await worker.fetch(
      new Request('https://irmpesados-worker.ignicaov.workers.dev/api/deals', {
        method: 'OPTIONS',
        headers: { Origin: 'https://irmpesados.pages.dev' },
      }),
      env
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://irmpesados.pages.dev');

    const workerGetDeals = await worker.fetch(
      new Request('https://irmpesados-worker.ignicaov.workers.dev/api/deals', {
        headers: { Origin: 'https://irmpesados.pages.dev', 'Sec-Fetch-Site': 'cross-site' },
      }),
      env
    );
    expect(workerGetDeals.status).toBe(200);
    expect(workerGetDeals.headers.get('Access-Control-Allow-Origin')).toBe('https://irmpesados.pages.dev');

    const workerEvilPost = await worker.fetch(
      new Request('https://irmpesados-worker.ignicaov.workers.dev/api/deals', {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' },
      }),
      env
    );
    expect(workerEvilPost.status).toBe(403);

    const workerApiHealth = await worker.fetch(
      new Request('https://irmpesados-worker.ignicaov.workers.dev/api/health'),
      env
    );
    expect(workerApiHealth.status).toBe(200);

    const workerGetOne = await worker.fetch(
      new Request(`https://irmpesados-worker.ignicaov.workers.dev/api/deals/${deal.id}`),
      env
    );
    expect(workerGetOne.status).toBe(200);

    const workerUnknown = await worker.fetch(
      new Request('https://irmpesados-worker.ignicaov.workers.dev/api/nao-existe'),
      env
    );
    expect(workerUnknown.status).toBe(404);

    // PATCH stage e GET/DELETE via Worker router
    const workerStage = await worker.fetch(
      new Request(`https://irmpesados-worker.ignicaov.workers.dev/api/deals/${deal.id}/stage`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', Origin: 'https://irmpesados.pages.dev' },
        body: JSON.stringify({ stage: 'primeiro_pagamento' }),
      }),
      env
    );
    expect(workerStage.status).toBe(200);

    const pagesOnlyHealth = await healthGet(buildCtx(new Request('https://irmpesados.pages.dev/api/health'), {} as typeof env));
    expect(pagesOnlyHealth.status).toBe(200);

    // Busca com filtro parametrizado e exclusão
    const filtered = await listDealsGet(
      buildCtx(new Request('https://irmpesados.pages.dev/api/deals?q=JCB&stage=contrato'), env)
    );
    expect(filtered.status).toBe(200);

    const detailRes = await getDeal(buildCtx(new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}`), env, { id: deal.id }));
    expect(detailRes.status).toBe(200);

    const delRes = await deleteDeal(
      buildCtx(new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}`, { method: 'DELETE' }), env, { id: deal.id })
    );
    expect(delRes.status).toBe(200);

    const afterDel = await getDeal(buildCtx(new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}`), env, { id: deal.id }));
    expect(afterDel.status).toBe(404);
  });
});
