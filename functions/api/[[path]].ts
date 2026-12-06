import { AuthEnv, DbAdapter, handleApiRequest } from '../../shared/backendCore';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface CloudflareEnv extends AuthEnv {
  DB?: D1Database;
}

interface PagesContext {
  request: Request;
  env: CloudflareEnv;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  if (!env.DB) {
    return new Response(
      JSON.stringify({
        error: 'Cloudflare D1 database binding "DB" is not configured in Pages settings.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const d1 = env.DB;
  const dbAdapter: DbAdapter = {
    async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = params.length > 0 ? d1.prepare(sql).bind(...params) : d1.prepare(sql);
      const result = await stmt.all<T>();
      return result.results || [];
    },
    async first<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = params.length > 0 ? d1.prepare(sql).bind(...params) : d1.prepare(sql);
      return (await stmt.first<T>()) ?? null;
    },
    async run(sql: string, params: unknown[] = []): Promise<void> {
      const stmt = params.length > 0 ? d1.prepare(sql).bind(...params) : d1.prepare(sql);
      await stmt.run();
    },
  };

  const url = new URL(request.url);
  let body: unknown = null;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
  }

  try {
    const result = await handleApiRequest({
      method: request.method.toUpperCase(),
      path: url.pathname,
      authHeader: request.headers.get('Authorization'),
      body,
      env,
      db: dbAdapter,
    });

    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Cloudflare API error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
