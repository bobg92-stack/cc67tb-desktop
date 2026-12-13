import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface AiChatBody {
  messages?: unknown;
  systemPrompt?: unknown;
  model?: unknown;
}

const ALLOWED_WEB_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeMessages(raw: unknown): ChatMessageInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 40) {
    return null;
  }
  const clean: ChatMessageInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
      return null;
    }
    const trimmed = content.trim();
    if (!trimmed) continue;
    clean.push({
      role,
      content: trimmed.slice(0, 12000),
    });
  }
  return clean.length > 0 ? clean : null;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      ok: true,
      mode: IS_PROD ? 'production' : 'development',
      webAiReady: geminiConfigured,
      defaultWebModel: 'gemini-4-hydrogen',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body as AiChatBody;
      const messages = sanitizeMessages(body?.messages);
      if (!messages) {
        res.status(400).json({
          error: 'Invalid chat payload. Provide a non-empty messages array.',
        });
        return;
      }

      const requestedModel =
        typeof body.model === 'string' && ALLOWED_WEB_MODELS.has(body.model)
          ? body.model
          : 'gemini-4-hydrogen';

      const systemPrompt =
        typeof body.systemPrompt === 'string'
          ? body.systemPrompt.slice(0, 24000)
          : 'You are an expert embedded systems and Kali Linux hardware/software engineer.';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Web Gemini model is not configured on this server. Select a key in Settings > Secrets, or switch to Local Model (Ollama / llama.cpp) for offline Kali Linux operation.',
          code: 'GEMINI_KEY_MISSING',
        });
        return;
      }

      const contents = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const response = await ai.models.generateContent({
        model: requestedModel,
        contents,
        config: {
          systemInstruction: systemPrompt,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'The web model returned an empty response. Please retry your request.',
        });
        return;
      }

      res.json({
        reply: replyText,
        model: requestedModel,
        provider: 'gemini-web',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(status).json({
        error: `Web model request failed: ${message}`,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kali LPC5LP Workbench server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
