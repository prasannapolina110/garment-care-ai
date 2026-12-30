import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  addCustomDocument,
  ensureFileSearchStore,
  getKnowledgeBaseStatus,
  getLocalDocumentById,
  queryCareAssistant,
} from './server/fileSearchRag.ts';
import type { FabricCategory } from './src/types/care.ts';

const ALLOWED_FABRICS: FabricCategory[] = [
  'Cotton',
  'Polyester',
  'Silk',
  'Wool',
  'Linen',
  'Blended Fabrics',
];

function formatError(err: unknown): { status: number; message: string } {
  const e = err as { statusCode?: number; status?: number; code?: number; message?: string };
  const statusCandidate = e?.statusCode || e?.status || e?.code;
  const status =
    typeof statusCandidate === 'number' && statusCandidate >= 400 && statusCandidate < 600
      ? statusCandidate
      : 500;
  const rawMessage = e?.message || 'Unexpected server error.';

  if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        'Gemini API access was denied. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Please wait briefly or check your billing tier in Settings > Secrets.',
    };
  }

  return { status, message: rawMessage };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/knowledge-base', (_req: Request, res: Response) => {
    try {
      const status = getKnowledgeBaseStatus();
      res.json(status);
    } catch (err) {
      const formatted = formatError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.get('/api/knowledge-base/doc/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id || id.includes('..') || id.includes('/')) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }
    const doc = getLocalDocumentById(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found in the knowledge base.' });
      return;
    }
    res.json({
      id: doc.id,
      fileName: doc.fileName,
      title: doc.title,
      category: doc.category,
      reference: doc.reference,
      source: doc.source,
      sizeBytes: doc.sizeBytes,
      content: doc.content,
    });
  });

  app.post('/api/knowledge-base/sync', async (_req: Request, res: Response) => {
    try {
      await ensureFileSearchStore();
      res.json(getKnowledgeBaseStatus());
    } catch (err) {
      const formatted = formatError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/knowledge-base/upload', async (req: Request, res: Response) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const category =
        typeof req.body?.category === 'string' ? req.body.category.trim() : 'Custom Care Document';
      const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

      if (title.length < 3 || title.length > 120) {
        res.status(400).json({ error: 'Document title must be between 3 and 120 characters.' });
        return;
      }
      if (content.length < 20 || content.length > 50000) {
        res
          .status(400)
          .json({ error: 'Document content must be between 20 and 50,000 characters.' });
        return;
      }

      const uploaded = await addCustomDocument({ title, category, content });
      res.status(201).json({
        document: uploaded,
        knowledgeBase: getKnowledgeBaseStatus(),
      });
    } catch (err) {
      const formatted = formatError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/care-advice', async (req: Request, res: Response) => {
    try {
      const fabric = req.body?.fabric as FabricCategory;
      const composition =
        typeof req.body?.composition === 'string' ? req.body.composition.trim() : '';
      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';

      if (!ALLOWED_FABRICS.includes(fabric)) {
        res.status(400).json({ error: 'Please select a supported fabric category.' });
        return;
      }
      if (composition.length < 2 || composition.length > 240) {
        res.status(400).json({
          error: 'Please enter a valid fabric composition (for example, "65% Cotton, 35% Polyester").',
        });
        return;
      }
      if (question.length < 4 || question.length > 1000) {
        res.status(400).json({
          error: 'Please enter a garment care question between 4 and 1,000 characters.',
        });
        return;
      }

      const result = await queryCareAssistant({ fabric, composition, question });
      res.json(result);
    } catch (err) {
      const formatted = formatError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Smart Garment Care Assistant server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
