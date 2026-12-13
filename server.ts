import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  generateDesktopEntry,
  generateOneClickKaliInstaller,
  generateReadmeKaliInstall,
  sanitizeInstallerOptions,
  type KaliInstallerOptions,
} from './src/utils/kaliInstaller';
import { generateKaliBridgeScript, generateKaliStartScript } from './src/utils/benchEngine';
import { generateUnifiedBenchScript } from './src/utils/unifiedBenchState';
import {
  extractCodeBlock,
  parseRetrievedSkillResponse,
  type DebugSkillSource,
} from './src/utils/hardwareIdeEngine';
import { parsePermissionAdvisorResponse } from './src/utils/permissionsEngine';
import { parseStockEvolutionResponse } from './src/utils/advancedBenchEngine';
import type { HardwareBoardScope } from './src/data/kaliEngineerData';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SOURCE_ALLOWLIST = [
  '.env.example',
  '.gitignore',
  'index.html',
  'metadata.json',
  'package.json',
  'server.ts',
  'tsconfig.json',
  'vite.config.ts',
  'src',
];

const PUBLIC_REFERENCED_ASSETS = [
  'assets/aistudio/67TB_AND_PSOC5LP_HUMAN_USER_GUIDE_faeb88c7.md',
  'assets/aistudio/CAPTIONCALL_67TB_CONNECTION_GUIDE_87c5c00b.md',
  'assets/aistudio/LPC5LP_USER_MANUAL_446bfa06.md',
  'assets/aistudio/LPC1788_PSOC5LP_SYSTEM_DOCUMENTATION_6a64c576.md',
  'assets/aistudio/BONANZA_STATUS_AND_ROADMAP_e8e97778.md',
  'assets/aistudio/CAPTIONCALL_PROJECT_CURRENT_STATE_20261211_7bbef34d.md',
  'assets/aistudio/WIDEBAND_RF_AND_SDR_BENCH_PLAN_1bed9575.md',
  'assets/aistudio/IMG_20261209_173208858_bf7efb73.jpg',
  'assets/aistudio/IMG_20261209_173212368_dc8bd50a.jpg',
  'assets/aistudio/IMG_20261209_173227471_cd404917.jpg',
  'assets/aistudio/IMG_20261209_204627915_HDR_7e40cb87.jpg',
  'assets/aistudio/IMG_20261209_204610973_HDR_50e47032.jpg',
];

function copyCleanAppSource(destDir: string) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of SOURCE_ALLOWLIST) {
    const srcPath = path.join(__dirname, entry);
    if (fs.existsSync(srcPath)) {
      fs.cpSync(srcPath, path.join(destDir, entry), { recursive: true });
    }
  }
  const publicDest = path.join(destDir, 'public');
  for (const rel of PUBLIC_REFERENCED_ASSETS) {
    const srcPath = path.join(__dirname, 'public', rel);
    if (fs.existsSync(srcPath)) {
      const dstPath = path.join(publicDest, rel);
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function parseInstallerQuery(req: Request): KaliInstallerOptions {
  const q = req.query;
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || `127.0.0.1:${PORT}`;
  const defaultOrigin = process.env.APP_URL?.trim() || `${proto}://${host}`;
  const boolParam = (val: unknown, fallback: boolean): boolean => {
    if (val === '0' || val === 'false') return false;
    if (val === '1' || val === 'true') return true;
    return fallback;
  };
  return sanitizeInstallerOptions({
    workspaceDir: typeof q.workspace === 'string' ? q.workspace : undefined,
    appOrigin: typeof q.origin === 'string' ? q.origin : defaultOrigin,
    ollamaModel: typeof q.model === 'string' ? q.model : undefined,
    installAptTools: boolParam(q.apt, true),
    configureZram: boolParam(q.zram, true),
    installOllama: boolParam(q.ollama, true),
    createDesktopLauncher: boolParam(q.desktop, true),
    port: typeof q.port === 'string' ? Number(q.port) : undefined,
    bridgePort: typeof q.bridgePort === 'string' ? Number(q.bridgePort) : undefined,
  });
}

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

  app.post('/api/ai/skills/retrieve', async (req: Request, res: Response) => {
    try {
      const body = req.body as { topic?: unknown; board?: unknown };
      const topic = typeof body?.topic === 'string' ? body.topic.trim().slice(0, 300) : '';
      if (topic.length < 3) {
        res.status(400).json({ error: 'Enter a hardware debug topic or chip/protocol query (at least 3 characters).' });
        return;
      }
      const validBoards = new Set<HardwareBoardScope>([
        'Kali Host (HP 15)',
        'LPC1788 NuttX',
        'PSoC 5LP v2.2',
        'RingNet C50',
        'CaptionCall 67TB',
        'RF / SDR & ESP32',
      ]);
      const board: HardwareBoardScope =
        typeof body?.board === 'string' && validBoards.has(body.board as HardwareBoardScope)
          ? (body.board as HardwareBoardScope)
          : 'LPC1788 NuttX';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Web Gemini model is not configured on this server. Add GEMINI_API_KEY or switch to Local Ollama in the Skill Retriever.',
          code: 'GEMINI_KEY_MISSING',
        });
        return;
      }

      const prompt = [
        `Research and synthesize a practical embedded hardware debugging skill for: "${topic}"`,
        `Target Board Context: ${board} on an EA LPC1788 (NuttX 13.1.1) + CY8CKIT-050B PSoC 5LP v2.2 + RingNet C50 (nRF52832+SX1262) + CaptionCall 67TB (i.MX6DL Debian 13) + Kali Linux bench.`,
        'Return ONLY a single JSON object (no surrounding markdown prose) with these exact keys:',
        '{"title":"string","category":"USB / Bus|Firmware / ELF|RF / SDR|Recovery / Boot|Analog / Power|Host / AI","symptoms":["..."],"summary":"2-sentence technical overview","steps":["step 1","step 2","step 3","step 4"],"commands":["exact command 1","exact command 2"],"safetyGate":"critical hardware safety constraint"}',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = response.text?.trim() || '';
      if (!rawText) {
        res.status(502).json({ error: 'Skill retrieval returned an empty response. Please retry.' });
        return;
      }

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUris = new Set<string>();
      const sources: DebugSkillSource[] = [];
      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (uri && !seenUris.has(uri)) {
          seenUris.add(uri);
          sources.push({ title: title || uri, uri });
        }
      }

      const skill = parseRetrievedSkillResponse(rawText, topic, board, 'web-retrieved', sources);
      res.json({ ok: true, skill, sourcesCount: sources.length });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(status).json({ error: `Grounded skill retrieval failed: ${message}` });
    }
  });

  app.post('/api/ai/forge', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        featureRequest?: unknown;
        systemPrompt?: unknown;
        existingCode?: unknown;
        model?: unknown;
      };
      const featureRequest =
        typeof body?.featureRequest === 'string' ? body.featureRequest.trim().slice(0, 4000) : '';
      if (featureRequest.length < 5) {
        res.status(400).json({ error: 'Describe the hardware or workbench feature you want the AI Engineer to build.' });
        return;
      }

      const requestedModel =
        typeof body.model === 'string' && ALLOWED_WEB_MODELS.has(body.model)
          ? body.model
          : 'gemini-4-hydrogen';

      const systemPrompt =
        typeof body.systemPrompt === 'string'
          ? body.systemPrompt.slice(0, 24000)
          : 'You are an expert embedded systems and Kali Linux IDE engineer.';

      const existingCode =
        typeof body.existingCode === 'string' ? body.existingCode.slice(0, 14000) : '';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Web Gemini model is not configured on this server. Select a key in Settings > Secrets, or switch AI Feature Forge to Local Ollama.',
          code: 'GEMINI_KEY_MISSING',
        });
        return;
      }

      const userPrompt = existingCode
        ? `FEATURE REQUEST:\n${featureRequest}\n\nEXISTING ACTIVE FILE FOR REFERENCE:\n\`\`\`\n${existingCode}\n\`\`\`\nGenerate the complete updated or new file now.`
        : `FEATURE REQUEST:\n${featureRequest}\nGenerate the complete compile-ready file now.`;

      const response = await ai.models.generateContent({
        model: requestedModel,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
        },
      });

      const rawReply = response.text?.trim() || '';
      if (!rawReply) {
        res.status(502).json({ error: 'AI Feature Forge returned an empty response. Please retry.' });
        return;
      }

      const { code, notes } = extractCodeBlock(rawReply);
      res.json({
        ok: true,
        rawReply,
        code,
        notes,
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
      res.status(status).json({ error: `AI Feature Forge failed: ${message}` });
    }
  });

  app.post('/api/ai/permissions/advisor', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        userGoals?: unknown;
        currentPolicyDigest?: unknown;
      };
      const userGoals =
        typeof body?.userGoals === 'string' ? body.userGoals.trim().slice(0, 2000) : '';
      if (userGoals.length < 4) {
        res.status(400).json({ error: 'Describe how you want permissions and automation to behave (at least 4 characters).' });
        return;
      }
      const currentDigest =
        typeof body?.currentPolicyDigest === 'string' ? body.currentPolicyDigest.slice(0, 8000) : '';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Web Gemini model is not configured on this server. Add GEMINI_API_KEY or choose a built-in Decision Pattern preset.',
          code: 'GEMINI_KEY_MISSING',
        });
        return;
      }

      const prompt = [
        'You are co-designing an operator Permission Decision Pattern with the owner of an LPC1788 + CY8CKIT-050B PSoC 5LP + RingNet C50 + CaptionCall 67TB + Kali Linux hardware bench.',
        'Allowed policy values ONLY: "auto_allow", "ask_session", "require_confirm", "hard_deny".',
        'CRITICAL INVARIANT: perm-hw-67tb-factory-p3 and perm-hw-forbidden-rails MUST stay "hard_deny".',
        `CURRENT RULES:\n${currentDigest}`,
        `OPERATOR GOALS:\n${userGoals}`,
        'Return ONLY a single JSON object (no extra prose) with exact keys:',
        '{"patternName":"short name","summary":"2-sentence rationale explaining the trade-off","questionsToReview":["follow-up question 1","follow-up question 2"],"recommendedOverrides":{"perm-...":"auto_allow|ask_session|require_confirm|hard_deny"}}',
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const rawText = response.text?.trim() || '';
      if (!rawText) {
        res.status(502).json({ error: 'Permission advisor returned an empty response. Please retry.' });
        return;
      }

      const advice = parsePermissionAdvisorResponse(rawText);
      res.json({ ok: true, advice, model: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      res.status(502).json({ error: `Permission advisor failed: ${message}` });
    }
  });

  app.post('/api/ai/evolve', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        newInformation?: unknown;
        board?: unknown;
        systemPrompt?: unknown;
      };
      const newInformation =
        typeof body?.newInformation === 'string' ? body.newInformation.trim().slice(0, 4000) : '';
      if (newInformation.length < 6) {
        res.status(400).json({ error: 'Provide the new hardware finding, datasheet detail, or feature enhancement goal (at least 6 characters).' });
        return;
      }
      const validBoards = new Set<HardwareBoardScope>([
        'Kali Host (HP 15)',
        'LPC1788 NuttX',
        'PSoC 5LP v2.2',
        'RingNet C50',
        'CaptionCall 67TB',
        'RF / SDR & ESP32',
      ]);
      const board: HardwareBoardScope =
        typeof body?.board === 'string' && validBoards.has(body.board as HardwareBoardScope)
          ? (body.board as HardwareBoardScope)
          : 'LPC1788 NuttX';

      const systemPrompt =
        typeof body?.systemPrompt === 'string'
          ? body.systemPrompt.slice(0, 22000)
          : 'You are the Senior Hardware & Software Engineer evolving this multi-board bench app.';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Web Gemini model is not configured on this server. Add GEMINI_API_KEY or switch to Local Ollama.',
          code: 'GEMINI_KEY_MISSING',
        });
        return;
      }

      const prompt = [
        `NEW BENCH INFORMATION OR ENHANCEMENT REQUEST (Target Board: ${board}):`,
        newInformation,
        'Synthesize a structured upgrade that corrects or enhances stock features in BOTH the workbench app (memory fact, debug skill, optional zero-rebuild runtime plugin) AND the target hardware (patch/command notes).',
        'Return ONLY a single JSON object with these keys:',
        '{"title":"string","board":"' + board + '","summary":"2-sentence explanation","memoryFact":{"scope":"' + board + '","title":"short title","detail":"concise factual update"},"newOrUpdatedSkill":{"title":"skill title","category":"USB / Bus|Firmware / ELF|RF / SDR|Recovery / Boot|Analog / Power|Host / AI","symptoms":["..."],"summary":"...","steps":["..."],"commands":["..."],"safetyGate":"..."},"newPlugin":{"name":"widget title","board":"' + board + '","description":"...","metrics":[{"label":"...","value":"...","tone":"cyan"}],"actions":[{"id":"act-1","label":"button label","commandText":"exact cli cmd","permissionRuleId":"perm-debug-read-probes"}]},"hardwarePatchNote":"exact firmware/device change instructions"}',
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: { systemInstruction: systemPrompt },
      });

      const rawText = response.text?.trim() || '';
      if (!rawText) {
        res.status(502).json({ error: 'Stock evolution engine returned an empty response. Please retry.' });
        return;
      }

      const proposal = parseStockEvolutionResponse(rawText, board, newInformation);
      res.json({ ok: true, proposal, model: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      res.status(502).json({ error: `Stock feature evolution failed: ${message}` });
    }
  });

  app.get('/api/installer/install.sh', (req: Request, res: Response) => {
    const opts = parseInstallerQuery(req);
    const script = generateOneClickKaliInstaller(opts);
    res.setHeader('Content-Type', 'text/x-shellscript; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="install_lpc5lp_workbench.sh"');
    res.send(script);
  });

  app.get('/api/installer/source-bundle.tar.gz', async (_req: Request, res: Response) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lpc5lp-src-'));
    try {
      const stageDir = path.join(tmpDir, 'src');
      copyCleanAppSource(stageDir);
      const outArchive = path.join(tmpDir, 'lpc5lp-source.tar.gz');
      await execFileAsync('tar', ['-czf', outArchive, '-C', stageDir, '.'], {
        timeout: 25000,
      });
      const buf = fs.readFileSync(outArchive);
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', 'attachment; filename="lpc5lp-workbench-source.tar.gz"');
      res.setHeader('Content-Length', String(buf.length));
      res.send(buf);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to build source archive';
      res.status(500).json({ error: msg });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  app.get('/api/installer/kali-package.tar.gz', async (req: Request, res: Response) => {
    const opts = parseInstallerQuery(req);
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lpc5lp-kali-'));
    try {
      const rootName = 'lpc5lp-workbench-kali';
      const pkgDir = path.join(tmpDir, rootName);
      const appSubDir = path.join(pkgDir, 'app');
      copyCleanAppSource(appSubDir);

      const writeExec = (name: string, content: string, mode = 0o755) => {
        const dest = path.join(pkgDir, name);
        fs.writeFileSync(dest, content, { encoding: 'utf-8', mode });
      };

      writeExec('install_lpc5lp_workbench.sh', generateOneClickKaliInstaller(opts), 0o755);
      writeExec('kali_bench_bridge.py', generateKaliBridgeScript(), 0o755);
      writeExec('start_kali_lpc5lp.sh', generateKaliStartScript(), 0o755);
      writeExec('unite_bench.sh', generateUnifiedBenchScript(), 0o755);
      writeExec('lpc5lp-workbench.desktop', generateDesktopEntry(opts), 0o755);
      writeExec('README_KALI_INSTALL.txt', generateReadmeKaliInstall(opts), 0o644);

      const outArchive = path.join(tmpDir, 'lpc5lp-workbench-kali-installer.tar.gz');
      await execFileAsync('tar', ['-czf', outArchive, '-C', tmpDir, rootName], {
        timeout: 30000,
      });

      const buf = fs.readFileSync(outArchive);
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="lpc5lp-workbench-kali-installer.tar.gz"'
      );
      res.setHeader('Content-Length', String(buf.length));
      res.send(buf);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to package Kali installer bundle';
      res.status(500).json({ error: msg });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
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
