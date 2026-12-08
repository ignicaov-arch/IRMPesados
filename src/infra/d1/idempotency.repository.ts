const WORKSPACE_ID = 'irm-pesados';

export function canonicalizePayload(val: unknown): string {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map(canonicalizePayload).join(',') + ']';
  const obj = val as Record<string, unknown>;
  return '{' + Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${canonicalizePayload(obj[k])}`).join(',') + '}';
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

interface IdempotencyRow {
  status: string;
  request_hash: string;
  request_path: string;
  response_status: number | null;
  response_body: string | null;
}

export async function withD1Idempotency<T>(
  db: D1Database,
  key: string | null,
  reqPath: string,
  payload: unknown,
  handler: () => Promise<{ status: number; body: T }>
): Promise<{ status: number; body: T; replayed?: boolean }> {
  const cleanKey = key?.trim() ?? '';
  if (!cleanKey) return handler();

  const reqHash = await sha256Hex(canonicalizePayload(payload ?? {}));
  const nowIso = new Date().toISOString();
  const staleBeforeIso = new Date(Date.now() - 120_000).toISOString();
  const expiresIso = new Date(Date.now() + 86_400_000).toISOString();

  await db.prepare(
    `DELETE FROM idempotency_keys WHERE workspace_id = ? AND idem_key = ? AND (expires_at < ? OR (status = 'PENDING' AND locked_at < ?))`
  ).bind(WORKSPACE_ID, cleanKey, nowIso, staleBeforeIso).run();

  const claim = await db.prepare(
    `INSERT INTO idempotency_keys (workspace_id, idem_key, request_path, request_hash, status, locked_at, expires_at)
     VALUES (?, ?, ?, ?, 'PENDING', ?, ?)
     ON CONFLICT (workspace_id, idem_key) DO NOTHING`
  ).bind(WORKSPACE_ID, cleanKey, reqPath, reqHash, nowIso, expiresIso).run();

  if ((claim.meta?.changes ?? 0) === 0) {
    const existing = await db.prepare(
      `SELECT status, request_hash, request_path, response_status, response_body FROM idempotency_keys WHERE workspace_id = ? AND idem_key = ?`
    ).bind(WORKSPACE_ID, cleanKey).first<IdempotencyRow>();

    if (!existing) {
      return { status: 409, body: { error: 'Operação concorrente em andamento.' } as unknown as T };
    }
    if (existing.request_hash !== reqHash || existing.request_path !== reqPath) {
      return { status: 422, body: { error: 'Idempotency-Key reutilizada com rota ou payload diferente.' } as unknown as T };
    }
    if (existing.status === 'RESOLVED' && existing.response_status && existing.response_body) {
      return {
        status: existing.response_status,
        body: JSON.parse(existing.response_body) as T,
        replayed: true,
      };
    }
    return { status: 409, body: { error: 'Operação em processamento simultâneo.' } as unknown as T };
  }

  try {
    const result = await handler();
    if (result.status >= 500) {
      await db.prepare(`DELETE FROM idempotency_keys WHERE workspace_id = ? AND idem_key = ?`).bind(WORKSPACE_ID, cleanKey).run();
    } else {
      await db.prepare(
        `UPDATE idempotency_keys SET status = 'RESOLVED', response_status = ?, response_body = ? WHERE workspace_id = ? AND idem_key = ?`
      ).bind(result.status, JSON.stringify(result.body), WORKSPACE_ID, cleanKey).run();
    }
    return result;
  } catch (err) {
    await db.prepare(`DELETE FROM idempotency_keys WHERE workspace_id = ? AND idem_key = ?`).bind(WORKSPACE_ID, cleanKey).run();
    throw err;
  }
}
