import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { onRequest as middleware } from '../../functions/_middleware';
import { onRequestPost as createDealPost } from '../../functions/api/deals/index';
import { onRequestPost as uploadAttachmentPost } from '../../functions/api/deals/[id]/attachments';
import { onRequestDelete as deleteAttachment, onRequestGet as getAttachment } from '../../functions/api/attachments/[attachmentId]';
import { buildCtx, createTestEdgeEnv } from '../helpers/edge-test-harness';

describe('IRM System — Cofre R2 (Magic Bytes), Zod .strict(), Rate Limit KV & Hostile Contracts', () => {
  let env: ReturnType<typeof createTestEdgeEnv>;

  beforeEach(() => {
    env = createTestEdgeEnv();
  });

  afterEach(() => {
    env.close();
  });

  it('aceita PNG/PDF válidos no R2, bloqueia SVG disfarçado com 415 e remove anexo com segurança', async () => {
    const dealRes = await createDealPost(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            client_name: 'Agropecuária Cerrado',
            machine_category: 'Pá Carregadeira',
            machine_model: 'Volvo L60F',
            machine_value_cents: 55_000_000,
          }),
        }),
        env
      )
    );
    const { deal } = (await dealRes.json()) as { deal: { id: string } };

    // 1. Upload PNG válido (Magic Bytes 89 50 4E 47 0D 0A 1A 0A)
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const validForm = new FormData();
    validForm.append('category', 'primeiro_pagamento');
    validForm.append('caption', 'Comprovante PIX entrada');
    validForm.append('file', new File([pngBytes], 'comprovante.png', { type: 'image/png' }));

    const uploadRes = await uploadAttachmentPost(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}/attachments`, {
          method: 'POST',
          body: validForm,
        }),
        env,
        { id: deal.id }
      )
    );
    expect(uploadRes.status).toBe(201);
    const { attachment } = (await uploadRes.json()) as { attachment: { id: string; mime_type: string } };
    expect(attachment.mime_type).toBe('image/png');

    // Download via R2 com CSP sandbox + nosniff
    const downloadRes = await getAttachment(
      buildCtx(new Request(`https://irmpesados.pages.dev/api/attachments/${attachment.id}`), env, {
        attachmentId: attachment.id,
      })
    );
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(downloadRes.headers.get('Content-Security-Policy')).toContain('sandbox');

    // 2. Upload malicioso SVG disfarçado de PNG retorna HTTP 415
    const svgForm = new FormData();
    svgForm.append('category', 'contrato');
    svgForm.append('file', new File(['<svg onload="alert(1)"></svg>'], 'fake.png', { type: 'image/png' }));
    const blockedRes = await uploadAttachmentPost(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/deals/${deal.id}/attachments`, {
          method: 'POST',
          body: svgForm,
        }),
        env,
        { id: deal.id }
      )
    );
    expect(blockedRes.status).toBe(415);

    // Exclusão do anexo
    const delRes = await deleteAttachment(
      buildCtx(
        new Request(`https://irmpesados.pages.dev/api/attachments/${attachment.id}`, { method: 'DELETE' }),
        env,
        { attachmentId: attachment.id }
      )
    );
    expect(delRes.status).toBe(200);
  });

  it('rejeita Mass Assignment (400), Origin hostil (403), ID inexistente (404) e aplica Rate Limit 429', async () => {
    const massAssignRes = await createDealPost(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            client_name: 'Teste Hostil',
            machine_category: 'Trator de Esteira',
            machine_model: 'Komatsu D61',
            machine_value_cents: 100000,
            role: 'admin',
            isAdmin: true,
          }),
        }),
        env
      )
    );
    expect(massAssignRes.status).toBe(400);

    const evilOriginRes = await middleware(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals', {
          method: 'POST',
          headers: { origin: 'https://evil.example' },
        }),
        env
      )
    );
    expect(evilOriginRes.status).toBe(403);

    const notFoundAtt = await getAttachment(
      buildCtx(new Request('https://irmpesados.pages.dev/api/attachments/inexistente'), env, {
        attachmentId: 'inexistente',
      })
    );
    expect(notFoundAtt.status).toBe(404);

    // Satura limite de escrita no KV para validar 429 + Retry-After
    const bucket = Math.floor(Date.now() / 60_000);
    await env.CACHE_KV.put(`rl:w:198.51.100.10:${bucket}`, '90');
    const rlRes = await middleware(
      buildCtx(
        new Request('https://irmpesados.pages.dev/api/deals', {
          method: 'POST',
          headers: { 'cf-connecting-ip': '198.51.100.10' },
        }),
        env
      )
    );
    expect(rlRes.status).toBe(429);
    expect(rlRes.headers.get('Retry-After')).toBe('60');
  });
});
