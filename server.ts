import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlashInfoScraperService } from './server/scraper';
import {
  buildControllerCompatibilityIndex,
  findNandsByController,
} from './src/utils/nandParser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const scraper = new FlashInfoScraperService();

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, status: scraper.getStatus() });
  });

  app.get('/api/nand', (_req: Request, res: Response) => {
    res.json({
      records: scraper.getAllRecords(),
      status: scraper.getStatus(),
      logs: scraper.getLogs(),
    });
  });

  app.get('/api/controllers', (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const records = scraper.getAllRecords();
    const controllers = buildControllerCompatibilityIndex(records);

    if (q) {
      const matchedNands = findNandsByController(records, q);
      res.json({
        query: q,
        matchedNands,
        controllers: controllers.filter((c) =>
          c.name.toUpperCase().includes(q.toUpperCase()),
        ),
      });
      return;
    }

    res.json({ controllers });
  });

  app.get('/api/nand/query', async (req: Request, res: Response) => {
    const rawPn = typeof req.query.pn === 'string' ? req.query.pn : '';
    if (!rawPn.trim()) {
      res.status(400).json({ error: 'Parameter pn wajib diisi.' });
      return;
    }

    const result = await scraper.queryLivePartNumber(rawPn);
    if (!result.sanitized) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/scrape/trigger', async (req: Request, res: Response) => {
    const rawBatch = Number(req.body?.batchSize);
    const batchSize = Number.isFinite(rawBatch) ? Math.min(12, Math.max(1, Math.round(rawBatch))) : 6;
    const outcome = await scraper.runScrapeBatch({ mode: 'manual', batchSize });
    res.json({
      ...outcome,
      records: scraper.getAllRecords(),
      logs: scraper.getLogs(),
    });
  });

  app.post('/api/scraper/config', (req: Request, res: Response) => {
    const { autoEnabled, intervalSec } = req.body ?? {};
    if (autoEnabled !== undefined && typeof autoEnabled !== 'boolean') {
      res.status(400).json({ error: 'autoEnabled harus berupa boolean.' });
      return;
    }
    if (intervalSec !== undefined && (typeof intervalSec !== 'number' || !Number.isFinite(intervalSec))) {
      res.status(400).json({ error: 'intervalSec harus berupa angka.' });
      return;
    }

    const status = scraper.updateConfig({ autoEnabled, intervalSec });
    res.json({ status });
  });

  app.get('/api/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (payload: unknown): void => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    sendEvent({
      type: 'init',
      status: scraper.getStatus(),
      records: scraper.getAllRecords(),
      logs: scraper.getLogs(),
    });

    const onUpdate = (payload: unknown): void => {
      sendEvent({
        ...(typeof payload === 'object' && payload !== null ? payload : {}),
        logs: scraper.getLogs(),
      });
    };

    scraper.on('update', onUpdate);
    const heartbeat = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(heartbeat);
      scraper.off('update', onUpdate);
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`BlackFlash server listening on http://localhost:${PORT}`);
  });

  const shutdown = (): void => {
    scraper.stop();
    server.close();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

void startServer();
