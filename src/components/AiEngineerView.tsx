import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Globe,
  Pin,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  ChangelogEntry,
  HardwareBoardScope,
  LOCAL_MODEL_PRESETS,
  MemoryFact,
  StartupFeatureCheck,
} from '../data/kaliEngineerData';
import {
  AutoDiagnosisResult,
  buildEngineerSystemPrompt,
  computeFeatureSummary,
  diagnoseAndAutoCorrect,
} from '../utils/benchEngine';
import type { DebugSkill } from '../utils/hardwareIdeEngine';

type ModelProviderMode = 'web-gemini' | 'local-ollama' | 'local-openai';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modelLabel?: string;
  timestamp: string;
}

interface AiEngineerViewProps {
  features: StartupFeatureCheck[];
  memoryFacts: MemoryFact[];
  changelog: ChangelogEntry[];
  debugSkills?: DebugSkill[];
  onAddMemoryFact: (fact: { scope: HardwareBoardScope; title: string; detail: string }) => void;
  onTogglePinMemory: (id: string) => void;
  onDeleteMemory: (id: string) => void;
  prefilledPrompt: string | null;
  onConsumePrefilledPrompt: () => void;
}

const QUICK_PROMPTS = [
  'Audit all ASSUMED features in my build and give me the safest ordered verification sequence.',
  'My PSoC 5LP /dev/ttyACM0 disappeared after switching USB modes. Give me exact recovery commands.',
  'Optimize Ollama + NuttX compilation on my HP 15-cx0058wm (8 GB RAM + GTX 1050 4 GB VRAM).',
  'Write a safe verification script for LPC1788 (10.0.0.2), RingNet C50 Meshtastic, and 67TB (10.0.0.3).',
];

const SCOPE_OPTIONS: HardwareBoardScope[] = [
  'Kali Host (HP 15)',
  'LPC1788 NuttX',
  'PSoC 5LP v2.2',
  'RingNet C50',
  'CaptionCall 67TB',
  'RF / SDR & ESP32',
];

export const AiEngineerView: React.FC<AiEngineerViewProps> = ({
  features,
  memoryFacts,
  changelog,
  debugSkills = [],
  onAddMemoryFact,
  onTogglePinMemory,
  onDeleteMemory,
  prefilledPrompt,
  onConsumePrefilledPrompt,
}) => {
  const [providerMode, setProviderMode] = useState<ModelProviderMode>('web-gemini');
  const [webModel, setWebModel] = useState<'gemini-4-hydrogen' | 'gemini-3.5-flash-lite'>('gemini-4-hydrogen');
  const [webServerReady, setWebServerReady] = useState<boolean | null>(null);

  // Local model config (Ollama / llama.cpp on Kali GTX 1050 4GB)
  const [localEndpoint, setLocalEndpoint] = useState('http://127.0.0.1:11434');
  const [localModelTag, setLocalModelTag] = useState(LOCAL_MODEL_PRESETS[0].ollamaTag);
  const [compact4kCtx, setCompact4kCtx] = useState(true);
  const [localTestState, setLocalTestState] = useState<{ status: 'idle' | 'ok' | 'err'; message: string }>({
    status: 'idle',
    message: 'Not tested yet. Run Ollama with OLLAMA_ORIGINS="*" on Kali.',
  });

  // Auto-Corrector state
  const [faultInput, setFaultInput] = useState('');
  const [diagnosis, setDiagnosis] = useState<AutoDiagnosisResult | null>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      modelLabel: 'Hardware Memory Loaded',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content:
        'Ready as your LPC1788 + CY8CKIT-050B PSoC 5LP + RingNet C50 + CaptionCall 67TB + Kali HP 15-cx0058wm hardware & software engineer. I have your live Confirmed vs. Assumed verification state, all pinouts/safety rules, and persistent memory facts loaded. Ask a question, paste a fault log into Auto-Diagnose above, or switch between Web Gemini and Local Ollama (GTX 1050 4 GB).',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Memory bank form state
  const [memScope, setMemScope] = useState<HardwareBoardScope>('Kali Host (HP 15)');
  const [memTitle, setMemTitle] = useState('');
  const [memDetail, setMemDetail] = useState('');
  const [memError, setMemError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const featureSummary = useMemo(() => computeFeatureSummary(features), [features]);

  const systemPrompt = useMemo(
    () =>
      buildEngineerSystemPrompt(
        features,
        memoryFacts,
        changelog,
        compact4kCtx && providerMode !== 'web-gemini',
        debugSkills
      ),
    [features, memoryFacts, changelog, compact4kCtx, providerMode, debugSkills]
  );

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { webAiReady?: boolean } | null) => {
        if (active && data) {
          setWebServerReady(Boolean(data.webAiReady));
        }
      })
      .catch(() => {
        if (active) setWebServerReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (prefilledPrompt) {
      setChatInput(prefilledPrompt);
      onConsumePrefilledPrompt();
    }
  }, [prefilledPrompt, onConsumePrefilledPrompt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const handleRunDiagnosis = (e: React.FormEvent) => {
    e.preventDefault();
    setDiagnosis(diagnoseAndAutoCorrect(faultInput));
  };

  const handleTestLocalModel = async () => {
    const base = localEndpoint.trim().replace(/\/+$/, '');
    if (!base.startsWith('http://') && !base.startsWith('https://')) {
      setLocalTestState({ status: 'err', message: 'Endpoint must start with http:// or https://' });
      return;
    }
    setLocalTestState({ status: 'idle', message: `Probing ${base}...` });
    try {
      const probeUrl = providerMode === 'local-ollama' ? `${base}/api/tags` : `${base}/models`;
      const res = await fetch(probeUrl);
      if (!res.ok) {
        setLocalTestState({ status: 'err', message: `HTTP ${res.status} from ${probeUrl}` });
        return;
      }
      const data = (await res.json()) as {
        models?: Array<{ name?: string }>;
        data?: Array<{ id?: string }>;
      };
      const names =
        data.models?.map((m) => m.name).filter(Boolean) ||
        data.data?.map((m) => m.id).filter(Boolean) ||
        [];
      setLocalTestState({
        status: 'ok',
        message:
          names.length > 0
            ? `Connected! Models available: ${names.slice(0, 5).join(', ')}`
            : `Connected to ${base} (no models listed yet — run ollama pull ${localModelTag}).`,
      });
    } catch {
      setLocalTestState({
        status: 'err',
        message: `Could not reach ${base} from this browser. On Kali run: OLLAMA_FLASH_ATTENTION=1 OLLAMA_ORIGINS="*" ollama serve`,
      });
    }
  };

  const handleSendMessage = async (overrideText?: string) => {
    const content = (overrideText ?? chatInput).trim();
    if (!content || sending) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setSending(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome-msg')
        .slice(-16)
        .map((m) => ({ role: m.role, content: m.content }));

      if (providerMode === 'web-gemini') {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: webModel,
            systemPrompt,
            messages: apiMessages,
          }),
        });
        const data = (await res.json()) as { reply?: string; error?: string; model?: string };
        if (!res.ok || !data.reply) {
          throw new Error(data.error || `Server returned HTTP ${res.status}`);
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            modelLabel: `Web · ${data.model || webModel}`,
            content: data.reply!,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else if (providerMode === 'local-ollama') {
        const base = localEndpoint.trim().replace(/\/+$/, '');
        const res = await fetch(`${base}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: localModelTag.trim(),
            stream: false,
            options: {
              num_ctx: compact4kCtx ? 4096 : 8192,
              num_gpu: localModelTag.includes('7b') ? 20 : 99,
            },
            messages: [
              { role: 'system', content: systemPrompt },
              ...apiMessages,
            ],
          }),
        });
        const data = (await res.json()) as { message?: { content?: string }; error?: string };
        const replyText = data.message?.content;
        if (!res.ok || !replyText) {
          throw new Error(data.error || `Local Ollama returned HTTP ${res.status}`);
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            modelLabel: `Local Ollama · ${localModelTag}`,
            content: replyText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        // Local OpenAI-compatible (llama.cpp server / LM Studio / vLLM)
        const base = localEndpoint.trim().replace(/\/+$/, '');
        const res = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: localModelTag.trim(),
            messages: [
              { role: 'system', content: systemPrompt },
              ...apiMessages,
            ],
          }),
        });
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          error?: { message?: string };
        };
        const reply = data.choices?.[0]?.message?.content;
        if (!res.ok || !reply) {
          throw new Error(data.error?.message || `Local OpenAI endpoint returned HTTP ${res.status}`);
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            modelLabel: `Local OpenAI · ${localModelTag}`,
            content: reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      setChatError(msg);
    } finally {
      setSending(false);
    }
  };

  const handleAddMemorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (memTitle.trim().length < 3 || memDetail.trim().length < 6) {
      setMemError('Enter both a short title (3+ chars) and technical detail (6+ chars).');
      return;
    }
    onAddMemoryFact({
      scope: memScope,
      title: memTitle.trim(),
      detail: memDetail.trim(),
    });
    setMemTitle('');
    setMemDetail('');
    setMemError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Provider Selector */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            AI Hardware &amp; Software Engineer · Auto-Corrector · Persistent Memory
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Full build memory injected automatically ({featureSummary.confirmed}/{featureSummary.total} confirmed ·{' '}
            {memoryFacts.length} memory facts · {debugSkills.length} debug skills). Link Web Gemini or your local GTX 1050 4 GB model on Kali.
          </p>
        </div>

        <div className="flex flex-wrap items-center border border-slate-800 bg-[#0D111A] p-1">
          {([
            ['web-gemini', 'Web Model (Gemini)'],
            ['local-ollama', 'Local Ollama (Kali GTX 1050)'],
            ['local-openai', 'Local llama.cpp / OpenAI'],
          ] as [ModelProviderMode, string][]).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setProviderMode(mode);
                if (mode === 'local-ollama' && localEndpoint.includes('8080')) {
                  setLocalEndpoint('http://127.0.0.1:11434');
                }
                if (mode === 'local-openai' && localEndpoint.includes('11434')) {
                  setLocalEndpoint('http://127.0.0.1:8080/v1');
                }
              }}
              className={`px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors ${
                providerMode === mode
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Model Configuration Strip */}
      <section className="bg-[#0D111A] border border-slate-800 p-4">
        {providerMode === 'web-gemini' ? (
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between text-xs">
            <div className="flex items-center gap-3">
              <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <div className="font-semibold text-slate-100">
                  Server-Side Web Model ·{' '}
                  <span className={webServerReady ? 'text-emerald-400 font-mono' : 'text-amber-300 font-mono'}>
                    {webServerReady === null ? 'Checking...' : webServerReady ? 'Ready' : 'Key Required in Settings > Secrets'}
                  </span>
                </div>
                <div className="text-slate-400 mt-0.5">
                  Calls <span className="font-mono text-slate-300">/api/ai/chat</span> with full hardware pinouts, verification matrix, and safety rules.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="web-model-select" className="font-mono text-slate-400">
                Model:
              </label>
              <select
                id="web-model-select"
                value={webModel}
                onChange={(e) => setWebModel(e.target.value as 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite')}
                className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Balanced)</option>
                <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Fast)</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4">
                <label htmlFor="local-endpoint-input" className="block font-mono text-slate-400 mb-1">
                  Local Server URL (Kali Loopback)
                </label>
                <input
                  id="local-endpoint-input"
                  type="text"
                  value={localEndpoint}
                  onChange={(e) => setLocalEndpoint(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#070A11] border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="md:col-span-4">
                <label htmlFor="local-model-input" className="block font-mono text-slate-400 mb-1">
                  Model Tag (GTX 1050 4 GB Optimized)
                </label>
                <input
                  id="local-model-input"
                  type="text"
                  value={localModelTag}
                  onChange={(e) => setLocalModelTag(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#070A11] border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="md:col-span-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleTestLocalModel()}
                  className="px-3 py-1.5 font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap shrink-0"
                >
                  Test Local Link
                </button>
                <label className="inline-flex items-center gap-1.5 font-mono text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compact4kCtx}
                    onChange={(e) => setCompact4kCtx(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  4K VRAM-Safe Ctx
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-slate-500">GTX 1050 Presets:</span>
                {LOCAL_MODEL_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setLocalModelTag(p.ollamaTag)}
                    className={`px-2 py-0.5 font-mono border transition-colors ${
                      localModelTag === p.ollamaTag
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#070A11] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p.ollamaTag} ({p.vramGb})
                  </button>
                ))}
              </div>
              <span
                className={`font-mono ${
                  localTestState.status === 'ok'
                    ? 'text-emerald-400'
                    : localTestState.status === 'err'
                      ? 'text-amber-300'
                      : 'text-slate-400'
                }`}
              >
                {localTestState.message}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Instant Offline Auto-Diagnose & Self-Heal Engine */}
      <section className="bg-[#0D111A] border border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-100">
              Instant Auto-Diagnose &amp; Self-Heal (Works 100% Offline)
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            {[
              'NO PSOC FOUND',
              'IP-Config BusyBox',
              '67TB Wi-Fi route',
              'PA_RAMP_ERR',
              'lpc21isp 57600',
              'SWD 0x07',
              'CUDA VRAM OOM',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setFaultInput(sample);
                  setDiagnosis(diagnoseAndAutoCorrect(sample));
                }}
                className="px-2 py-0.5 border border-slate-800 bg-[#070A11] text-slate-400 hover:text-cyan-300 hover:border-slate-600"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleRunDiagnosis} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label="Paste hardware error, fault code, or symptom"
            value={faultInput}
            onChange={(e) => setFaultInput(e.target.value)}
            placeholder="Paste any error code, NSH output, SWD ACK, lpc21isp log, 67TB issue, or GTX 1050 VRAM error..."
            className="flex-1 px-3 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-mono border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
          >
            Diagnose &amp; Auto-Correct
          </button>
        </form>

        {diagnosis && (
          <div className="border border-slate-800 bg-[#070A11] p-4 space-y-3 text-xs" data-testid="diagnosis-result">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <span
                  className={`font-mono font-semibold ${
                    diagnosis.severity === 'Critical'
                      ? 'text-rose-400'
                      : diagnosis.severity === 'Warning'
                        ? 'text-amber-300'
                        : 'text-cyan-300'
                  }`}
                >
                  {diagnosis.severity}
                </span>
                <span className="text-slate-600 mx-2">·</span>
                <span className="font-mono text-cyan-300">{diagnosis.subsystem}</span>
                <h3 className="text-sm font-semibold text-slate-100 mt-0.5">{diagnosis.title}</h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleSendMessage(
                    `Help me auto-correct this issue in detail:\nSymptom: ${faultInput}\nOffline Engine Diagnosis: ${diagnosis.title} (${diagnosis.rootCause})`
                  )
                }
                className="px-3 py-1.5 font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap shrink-0"
              >
                Escalate to AI Engineer
              </button>
            </div>

            <p className="text-slate-300 leading-relaxed">
              <span className="text-slate-400 font-medium">Root Cause: </span>
              {diagnosis.rootCause}
            </p>

            <div className="p-2.5 border border-amber-500/35 bg-amber-500/10 text-amber-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <span className="font-mono font-semibold">Safety Gate: </span>
                {diagnosis.safetyCheck}
              </span>
            </div>

            <ol className="list-decimal list-inside space-y-1 text-slate-200">
              {diagnosis.autoCorrectSteps.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>

            {diagnosis.commands.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-slate-400">Auto-Correct Commands</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('diag-cmds', diagnosis.commands.join('\n'))}
                    className="inline-flex items-center gap-1 font-mono text-cyan-300 hover:text-cyan-200"
                  >
                    {copiedId === 'diag-cmds' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedId === 'diag-cmds' ? 'Copied All' : 'Copy All'}
                  </button>
                </div>
                <pre className="p-3 bg-[#05080F] border border-slate-800 font-mono text-slate-100 overflow-x-auto leading-relaxed">
                  <code>{diagnosis.commands.join('\n')}</code>
                </pre>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main 2-Column Split: AI Engineer Chat + Persistent Hardware Memory Bank */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: AI Engineer Chat */}
        <div className="lg:col-span-8 bg-[#0D111A] border border-slate-800 flex flex-col min-h-[540px]">
          <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-sm font-semibold text-slate-100">Software / Hardware Engineer Session</span>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Active Engine:{' '}
              <span className="text-cyan-300">
                {providerMode === 'web-gemini' ? `Web ${webModel}` : `${providerMode} (${localModelTag})`}
              </span>
            </span>
          </div>

          {/* Chat Transcript */}
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[460px]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 border text-xs leading-relaxed space-y-2 ${
                  msg.role === 'user'
                    ? 'bg-[#101827] border-cyan-500/35 ml-8'
                    : 'bg-[#070A11] border-slate-800 mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                  <span className={msg.role === 'user' ? 'text-cyan-300 font-semibold' : 'text-emerald-300 font-semibold'}>
                    {msg.role === 'user' ? 'Operator (Kali Bench)' : msg.modelLabel || 'AI Engineer'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">{msg.timestamp}</span>
                    {msg.role === 'assistant' && msg.id !== 'welcome-msg' && (
                      <button
                        type="button"
                        onClick={() =>
                          onAddMemoryFact({
                            scope: 'Kali Host (HP 15)',
                            title: `AI Fix Note (${msg.timestamp})`,
                            detail: msg.content.slice(0, 260),
                          })
                        }
                        className="text-slate-400 hover:text-cyan-300"
                        title="Save this answer into Persistent Hardware Memory"
                      >
                        Pin to Memory
                      </button>
                    )}
                  </div>
                </div>
                <div className="whitespace-pre-wrap text-slate-200 font-sans text-xs leading-relaxed">
                  {msg.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="p-4 border border-slate-800 bg-[#070A11] text-xs font-mono text-cyan-300">
                Analyzing hardware memory &amp; generating engineering response...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {chatError && (
            <div role="alert" className="mx-5 mb-3 px-3.5 py-2.5 border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200">
              {chatError}
            </div>
          )}

          {/* Quick Prompts */}
          <div className="px-5 py-2.5 border-t border-slate-800/80 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setChatInput(q)}
                className="px-2.5 py-1 text-[11px] font-mono border border-slate-800 bg-[#070A11] text-slate-400 hover:text-cyan-200 hover:border-slate-600 text-left truncate max-w-[320px]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage();
            }}
            className="p-4 border-t border-slate-800 flex gap-2"
          >
            <input
              type="text"
              aria-label="Ask the AI hardware and software engineer"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask how to connect, debug, reflash, patch NuttX/PSoC/67TB, or auto-correct any fault..."
              className="flex-1 px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={sending || !chatInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono border border-cyan-500/40 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>

        {/* Right: Persistent Hardware Memory Bank */}
        <div className="lg:col-span-4 bg-[#0D111A] border border-slate-800 flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-800">
            <h2 className="text-sm font-semibold text-slate-100">
              Persistent Hardware Memory Bank ({memoryFacts.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Kept in local memory and injected into every Web &amp; Local AI prompt.
            </p>
          </div>

          <div className="divide-y divide-slate-800/80 max-h-[340px] overflow-y-auto">
            {memoryFacts.map((fact) => (
              <div key={fact.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-cyan-300">{fact.scope}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTogglePinMemory(fact.id)}
                      aria-label={`${fact.pinned ? 'Unpin' : 'Pin'} memory ${fact.title}`}
                      className={`p-1 border transition-colors ${
                        fact.pinned
                          ? 'border-amber-500/40 text-amber-300 bg-amber-500/10'
                          : 'border-slate-800 text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(fact.id)}
                      aria-label={`Delete memory ${fact.title}`}
                      className="p-1 border border-slate-800 text-slate-500 hover:text-rose-300 hover:border-rose-500/40"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="font-semibold text-slate-100">{fact.title}</div>
                <p className="text-slate-400 leading-relaxed">{fact.detail}</p>
              </div>
            ))}
          </div>

          {/* Add Memory Fact Form */}
          <form onSubmit={handleAddMemorySubmit} className="p-4 border-t border-slate-800 space-y-2.5 bg-[#090D15]">
            <div className="text-xs font-semibold text-slate-200">Store New Fact in Memory</div>
            {memError && (
              <div role="alert" className="text-xs text-rose-300">
                {memError}
              </div>
            )}
            <select
              aria-label="Memory hardware scope"
              value={memScope}
              onChange={(e) => setMemScope(e.target.value as HardwareBoardScope)}
              className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
            >
              {SCOPE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Memory fact title"
              value={memTitle}
              onChange={(e) => setMemTitle(e.target.value)}
              placeholder="Short title (e.g., Measured J5 Pin 4 voltage)"
              className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500"
            />
            <textarea
              aria-label="Memory fact detail"
              rows={2}
              value={memDetail}
              onChange={(e) => setMemDetail(e.target.value)}
              placeholder="Exact wiring, measured value, or working fix to remember..."
              className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
            >
              <Plus className="w-3.5 h-3.5" />
              Save to Hardware Memory
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
