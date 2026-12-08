import { IrmEnv } from '../functions/env.types';
import { handleWorkerApiRequest } from './irm-api.router';

export async function runMaintenanceCycle(env: IrmEnv): Promise<{ purgedKeys: number; snapshotKey: string }> {
  const nowIso = new Date().toISOString();
  const purgeRes = await env.DB.prepare(`DELETE FROM idempotency_keys WHERE expires_at < ?`).bind(nowIso).run();
  const purgedKeys = purgeRes.meta?.changes ?? 0;

  const dealsRes = await env.DB.prepare(
    `SELECT id, ticket_code, stage, client_name, machine_model, machine_value_cents, first_payment_cents, updated_at
     FROM deals WHERE workspace_id = ? ORDER BY sale_number DESC LIMIT 500`
  ).bind('irm-pesados').all();

  const snapshotKey = `backups/snapshots/${nowIso.slice(0, 10)}.json`;
  const payload = JSON.stringify({
    generatedAt: nowIso,
    count: dealsRes.results?.length ?? 0,
    deals: dealsRes.results ?? [],
  });

  await env.STORAGE.put(snapshotKey, payload, {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });

  await env.CACHE_KV.put(
    'worker:maintenance:last',
    JSON.stringify({ at: nowIso, purgedKeys, snapshotKey }),
    { expirationTtl: 86_400 }
  );

  return { purgedKeys, snapshotKey };
}

export default {
  async fetch(request: Request, env: IrmEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleWorkerApiRequest(request, env);
    }
    if (url.pathname === '/health') {
      const last = await env.CACHE_KV.get('worker:maintenance:last');
      return new Response(JSON.stringify({ status: 'ok', lastMaintenance: last ? JSON.parse(last) : null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' },
      });
    }
    return new Response(JSON.stringify({ service: 'irmpesados-worker', status: 'active' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  },

  async scheduled(_controller: ScheduledController, env: IrmEnv, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runMaintenanceCycle(env));
  },
};
