import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { createServer as createViteServer } from 'vite';
import { DbAdapter, handleApiRequest, SCHEMA_SQL } from './shared/backendCore';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Initialize local SQLite database (mirrors Cloudflare D1 schema)
const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
const sqlite = new DatabaseSync(path.join(dataDir, 'local.db'));
sqlite.exec(SCHEMA_SQL);

const dbAdapter: DbAdapter = {
  async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const stmt = sqlite.prepare(sql);
    return stmt.all(...(params as never[])) as T[];
  },
  async first<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    const stmt = sqlite.prepare(sql);
    const row = stmt.get(...(params as never[]));
    return (row as T | undefined) ?? null;
  },
  async run(sql: string, params: unknown[] = []): Promise<void> {
    const stmt = sqlite.prepare(sql);
    stmt.run(...(params as never[]));
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Mount API routes
  app.all('/api/*', async (req, res) => {
    try {
      const result = await handleApiRequest({
        method: req.method.toUpperCase(),
        path: req.path,
        authHeader: req.header('Authorization') || null,
        body: req.body,
        env: {
          ADMIN_EMAIL: process.env.ADMIN_EMAIL,
          ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
          SESSION_SECRET: process.env.SESSION_SECRET,
        },
        db: dbAdapter,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.status(result.status).json(result.body);
    } catch (err) {
      console.error('API Error:', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Remote Career server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
