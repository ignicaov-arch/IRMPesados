import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { IrmEnv } from '../../functions/env.types';

export function createTestEdgeEnv(): IrmEnv & { close: () => void } {
  const sqlite = new DatabaseSync(':memory:');
  const migrationSql = fs.readFileSync(
    path.resolve(process.cwd(), 'migrations/0001_init_irm_system.sql'),
    'utf8'
  );
  sqlite.exec(migrationSql);

  const r2Store = new Map<string, { data: Uint8Array; contentType: string }>();
  const kvStore = new Map<string, string>();

  const DB = {
    prepare: (sql: string) => {
      const makeExec = (bound: (string | number | bigint | Uint8Array | null)[]) => ({
        first: async <T = Record<string, unknown>>() => {
          const stmt = sqlite.prepare(sql);
          const row = stmt.get(...bound) as T | undefined;
          return row ?? null;
        },
        all: async <T = Record<string, unknown>>() => {
          const stmt = sqlite.prepare(sql);
          const results = stmt.all(...bound) as T[];
          return { results, success: true, meta: { changes: 0, duration: 0, last_row_id: 0, changed_db: false, size_after: 0, rows_read: results.length, rows_written: 0 } };
        },
        run: async () => {
          const stmt = sqlite.prepare(sql);
          const res = stmt.run(...bound);
          return {
            success: true,
            meta: {
              changes: Number(res.changes ?? 0),
              duration: 0,
              last_row_id: Number(res.lastInsertRowid ?? 0),
              changed_db: Number(res.changes ?? 0) > 0,
              size_after: 0,
              rows_read: 0,
              rows_written: Number(res.changes ?? 0),
            },
          };
        },
      });
      return {
        ...makeExec([]),
        bind: (...args: unknown[]) =>
          makeExec(args.map((a) => (a === undefined ? null : a)) as (string | number | bigint | Uint8Array | null)[]),
      };
    },
  } as unknown as D1Database;

  const STORAGE = {
    put: async (key: string, value: ArrayBuffer | ArrayBufferView | string, opts?: { httpMetadata?: { contentType?: string } }) => {
      const bytes =
        typeof value === 'string'
          ? new TextEncoder().encode(value)
          : value instanceof Uint8Array
            ? new Uint8Array(value)
            : new Uint8Array(value as ArrayBuffer);
      r2Store.set(key, {
        data: bytes,
        contentType: opts?.httpMetadata?.contentType || 'application/octet-stream',
      });
      return { key, size: bytes.byteLength } as unknown as R2Object;
    },
    get: async (key: string) => {
      const entry = r2Store.get(key);
      if (!entry) return null;
      return {
        key,
        size: entry.data.byteLength,
        body: new Blob([new Uint8Array(entry.data)]).stream(),
        httpMetadata: { contentType: entry.contentType },
      } as unknown as R2ObjectBody;
    },
    delete: async (key: string | string[]) => {
      const keys = Array.isArray(key) ? key : [key];
      for (const k of keys) r2Store.delete(k);
    },
  } as unknown as R2Bucket;

  const CACHE_KV = {
    get: async (key: string) => kvStore.get(key) ?? null,
    put: async (key: string, value: string) => {
      kvStore.set(key, value);
    },
    delete: async (key: string) => {
      kvStore.delete(key);
    },
  } as unknown as KVNamespace;

  return {
    DB,
    STORAGE,
    CACHE_KV,
    close: () => sqlite.close(),
  };
}

export function buildCtx(request: Request, env: IrmEnv, params: Record<string, string> = {}) {
  return {
    request,
    env,
    params,
    waitUntil: () => {},
    passThroughOnException: () => {},
    next: async () => new Response('ok', { status: 200 }),
    data: {},
  } as unknown as Parameters<PagesFunction<IrmEnv>>[0];
}
