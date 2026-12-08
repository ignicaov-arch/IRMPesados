import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  centsToInputString,
  computeDealPillarProgress,
  formatBrlCents,
  getNextStage,
  getStageLabel,
  parseBrlInputToCents,
  toUpdateDealPayload,
} from '../../src/domain/deal.rules';
import { validateSafeExternalUrl } from '../../src/domain/deal.schemas';
import { verifyAttachmentMagicBytes } from '../../src/domain/file-magic.rules';
import { DealRecord } from '../../src/domain/deal.types';
import { onRequestGet as healthGet } from '../../functions/api/health';
import { onRequest as middleware } from '../../functions/_middleware';
import { onRequestGet as listDealsGet, onRequestPost as createDealPost } from '../../functions/api/deals/index';
import { onRequestDelete as deleteDeal, onRequestPatch as patchDeal } from '../../functions/api/deals/[id]/index';
import { onRequestPost as uploadAttachmentPost } from '../../functions/api/deals/[id]/attachments';
import { onRequestPatch as moveStagePatch } from '../../functions/api/deals/[id]/stage';
import { onRequestDelete as deleteAttachment } from '../../functions/api/attachments/[attachmentId]';
import worker from '../../workers/irm-maintenance.worker';
import { buildCtx, createTestEdgeEnv } from '../helpers/edge-test-harness';

describe('IRM System — Regras Puras, Magic Bytes (JPG/WebP/PDF) & Bordas HTTP', () => {
  let env: ReturnType<typeof createTestEdgeEnv>;

  beforeEach(() => {
    env = createTestEdgeEnv();
  });

  afterEach(() => {
    env.close();
  });

  it('formata valores BRL, calcula progresso dos 4 pilares e valida etapas do Kanban', () => {
    expect(formatBrlCents(125050)).toContain('1.250,50');
    expect(parseBrlInputToCents('R$ 420.000,00')).toBe(42_000_000);
    expect(parseBrlInputToCents('')).toBe(0);
    expect(centsToInputString(0)).toBe('');
    expect(centsToInputString(150000)).toBe('1.500,00');

    expect(getNextStage('pre_aprovada')).toBe('documentacao');
    expect(getNextStage('entrega_concluida')).toBeNull();
    expect(getStageLabel('primeiro_pagamento')).toBe('1º Pagamento');

    expect(validateSafeExternalUrl('')).toBe(true);
    expect(validateSafeExternalUrl('https://irm.example/contrato.pdf')).toBe(true);
    expect(validateSafeExternalUrl('http://insecure.example')).toBe(false);
    expect(validateSafeExternalUrl('not-a-url')).toBe(false);

    const deal = {
      first_payment_status: 'confirmado',
      docs_status: 'aprovada',
      contract_status: 'assinado',
      structuring_status: 'concluida',
    } as DealRecord;
    const mapped = toUpdateDealPayload({
      ...deal,
      version: 2,
      stage: 'contrato',
      priority: 'alta',
      client_name: 'Cliente Mapeado',
      doc_cnh_cnpj_ok: 1,
      doc_address_ok: 0,
      doc_preapproval_ok: 1,
      doc_references_ok: 1,
      inspection_checklist_ok: 1,
    });
    expect(mapped.doc_cnh_cnpj_ok).toBe(true);
    expect(mapped.doc_address_ok).toBe(false);
    expect(mapped.inspection_checklist_ok).toBe(true);

    expect(computeDealPillarProgress(deal)).toEqual({
      paymentOk: true,
      docsOk: true,
      contractOk: true,
      structuringOk: true,
      completedCount: 4,
    });
  });

  it('valida assinaturas binárias JPG, WebP e PDF e rejeita vazios ou HTML', () => {
    expect(verifyAttachmentMagicBytes(new Uint8Array([]))).toBeNull();
    expect(verifyAttachmentMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.mimeType).toBe('image/jpeg');
    expect(
      verifyAttachmentMagicBytes(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])
      )?.mimeType
    ).toBe('image/webp');
    expect(verifyAttachmentMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))?.mimeType).toBe('application/pdf');
    expect(verifyAttachmentMagicBytes(new TextEncoder().encode('<html><body>x</body></html>'))).toBeNull();
  });

  it('middleware trata fluxo normal, erros internos sem stack trace e bordas 400/404/409 + KV cache', async () => {
    const okRes = await middleware(buildCtx(new Request('https://irmpesados.pages.dev/api/deals'), env));
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('X-Content-Type-Options')).toBe('nosniff');

    const errCtx = buildCtx(new Request('https://irmpesados.pages.dev/api/deals'), env);
    errCtx.next = async () => {
      throw new Error('Falha simulada');
    };
    const errRes = await middleware(errCtx);
    expect(errRes.status).toBe(500);
    const errText = await errRes.text();
    expect(errText).not.toContain('Falha simulada');

    // Cache KV hit na listagem sem filtros
    const firstList = await listDealsGet(buildCtx(new Request('https://irmpesados.pages.dev/api/deals'), env));
    expect(((await firstList.json()) as { source: string }).source).toBe('d1');
    const cachedList = await listDealsGet(buildCtx(new Request('https://irmpesados.pages.dev/api/deals'), env));
    expect(((await cachedList.json()) as { source: string }).source).toBe('kv-cache');

    // JSON malformado retorna 400
    const badJsonCreate = await createDealPost(
      buildCtx(new Request('https://irmpesados.pages.dev/api/deals', { method: 'POST', body: '{bad' }), env)
    );
    expect(badJsonCreate.status).toBe(400);

    const badJsonPatch = await patchDeal(
      buildCtx(new Request('https://irmpesados.pages.dev/api/deals/1', { method: 'PATCH', body: '{bad' }), env, { id: '1' })
    );
    expect(badJsonPatch.status).toBe(400);

    const notFoundPatch = await patchDeal(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals/nope', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ version: 1 }),
        }),
        env,
        { id: 'nope' }
      )
    );
    expect(notFoundPatch.status).toBe(404);

    const badStage = await moveStagePatch(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals/nope/stage', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ stage: 'invalida' }),
        }),
        env,
        { id: 'nope' }
      )
    );
    expect(badStage.status).toBe(400);

    const missingDealAtt = await uploadAttachmentPost(
      buildCtx(new Request('https://irmpesados.pages.dev/api/deals/nope/attachments', { method: 'POST' }), env, {
        id: 'nope',
      })
    );
    expect(missingDealAtt.status).toBe(404);

    // Scheduled cron do worker
    const waitPromises: Promise<unknown>[] = [];
    await worker.scheduled(
      { cron: '0 */6 * * *', scheduledTime: Date.now(), noRetry: () => {} } as ScheduledController,
      env,
      { waitUntil: (p: Promise<unknown>) => waitPromises.push(p), passThroughOnException: () => {} } as unknown as ExecutionContext
    );
    await Promise.all(waitPromises);
    const rootWorker = await worker.fetch(new Request('https://worker.local/'), env);
    expect(rootWorker.status).toBe(200);

    // Health degraded (503) quando DB/KV falham
    const brokenEnv = {
      DB: { prepare: () => { throw new Error('db down'); } } as unknown as D1Database,
      STORAGE: env.STORAGE,
      CACHE_KV: { get: async () => { throw new Error('kv down'); } } as unknown as KVNamespace,
    };
    const degradedHealth = await healthGet(buildCtx(new Request('https://irmpesados.pages.dev/api/health'), brokenEnv));
    expect(degradedHealth.status).toBe(503);

    // 404 em deleteDeal, deleteAttachment e moveStage
    const del404 = await deleteDeal(buildCtx(new Request('https://irmpesados.pages.dev/api/deals/nope', { method: 'DELETE' }), env, { id: 'nope' }));
    expect(del404.status).toBe(404);
    const delAtt404 = await deleteAttachment(buildCtx(new Request('https://irmpesados.pages.dev/api/attachments/nope', { method: 'DELETE' }), env, { attachmentId: 'nope' }));
    expect(delAtt404.status).toBe(404);
    const stage404 = await moveStagePatch(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals/nope/stage', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ stage: 'contrato' }),
        }),
        env,
        { id: 'nope' }
      )
    );
    const badStageJson = await moveStagePatch(
      buildCtx(new Request('https://irmpesados.pages.dev/api/deals/nope/stage', { method: 'PATCH', body: '{' }), env, { id: 'nope' })
    );
    expect(badStageJson.status).toBe(400);

    const badAttForm = new FormData();
    badAttForm.append('category', 'invalid_cat');
    const createdDealRes = await createDealPost(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            client_name: 'Cliente Borda',
            machine_category: 'Rolo Compactador',
            machine_model: 'Dynapac CA250',
            machine_value_cents: 20_000_000,
          }),
        }),
        env
      )
    );
    const { deal: bordaDeal } = (await createdDealRes.json()) as { deal: { id: string } };
    const invalidCatRes = await uploadAttachmentPost(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${bordaDeal.id}/attachments`, { method: 'POST', body: badAttForm }),
        env,
        { id: bordaDeal.id }
      )
    );
    expect(invalidCatRes.status).toBe(400);

    const missingFileForm = new FormData();
    missingFileForm.append('category', 'contrato');
    const missingFileRes = await uploadAttachmentPost(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${bordaDeal.id}/attachments`, { method: 'POST', body: missingFileForm }),
        env,
        { id: bordaDeal.id }
      )
    );
    expect(missingFileRes.status).toBe(400);

    expect(stage404.status).toBe(404);
  });
});
