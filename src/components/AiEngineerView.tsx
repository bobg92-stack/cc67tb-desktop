import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Globe,
  Loader2,
  Lock,
  Pin,
  Play,
  Plus,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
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
import {
  RuntimePluginSpec,
  SelfHealStep,
  StockEvolutionProposal,
  buildSelfHealRunbook,
  parseStockEvolutionResponse,
} from '../utils/advancedBenchEngine';
import {
  PermissionAuditEntry,
  PermissionRule,
  evaluatePermission,
  summarizePermissionPolicy,
} from '../utils/permissionsEngine';

type ModelProviderMode = 'web-gemini' | 'local-ollama' | 'local-openai';
type EngineerSubTab = 'chat_heal' | 'stock_evolution';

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
  permissionRules: PermissionRule[];
  sessionApprovedIds: string[];
  onApproveSession: (ruleId: string) => void;
  onLogAudit: (entry: Omit<PermissionAuditEntry, 'id' | 'timestamp'>) => void;
  localBridgeUrl: string;
  onAddDebugSkill: (skill: DebugSkill) => void;
  onAddRuntimePlugin: (plugin: RuntimePluginSpec) => void;
  onAddChangelog: (entry: Omit<ChangelogEntry, 'id' | 'date'>) => void;
  onOpenPermissions: () => void;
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
  permissionRules,
  sessionApprovedIds,
  onApproveSession,
  onLogAudit,
  localBridgeUrl,
  onAddDebugSkill,
  onAddRuntimePlugin,
  onAddChangelog,
  onOpenPermissions,
}) => {
  const [subTab, setSubTab] = useState<EngineerSubTab>('chat_heal');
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

  // Auto-Corrector + Closed-Loop Self-Heal Runbook state
  const [faultInput, setFaultInput] = useState('');
  const [diagnosis, setDiagnosis] = useState<AutoDiagnosisResult | null>(null);
  const [runbookTitle, setRunbookTitle] = useState<string | null>(null);
  const [runbookSteps, setRunbookSteps] = useState<SelfHealStep[]>([]);
  const [runningStepId, setRunningStepId] = useState<string | null>(null);
  const [pendingStepGate, setPendingStepGate] = useState<{
    step: SelfHealStep;
    isSessionAsk: boolean;
    reason: string;
  } | null>(null);

  // Stock Feature Evolution Engine state
  const [evoBoard, setEvoBoard] = useState<HardwareBoardScope>('LPC1788 NuttX');
  const [evoFinding, setEvoFinding] = useState('');
  const [evolving, setEvolving] = useState(false);
  const [evoError, setEvoError] = useState<string | null>(null);
  const [evoProposal, setEvoProposal] = useState<StockEvolutionProposal | null>(null);
  const [evoAppliedMsg, setEvoAppliedMsg] = useState<string | null>(null);
  const [pendingEvoConfirm, setPendingEvoConfirm] = useState<{
    isSessionAsk: boolean;
    reason: string;
  } | null>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      modelLabel: 'Hardware Memory Loaded',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content:
        'Ready as your LPC1788 + CY8CKIT-050B PSoC 5LP + RingNet C50 + CaptionCall 67TB + Kali HP 15-cx0058wm hardware & software engineer. I have your live Confirmed vs. Assumed verification state, active Permission Decision Pattern, all pinouts/safety rules, and persistent memory facts loaded. Ask a question, launch a Closed-Loop Self-Heal Runbook, or open the Stock Feature Evolution tab to upgrade app & hardware tooling from new findings.',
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
  const permSummary = useMemo(() => summarizePermissionPolicy(permissionRules), [permissionRules]);

  const systemPrompt = useMemo(
    () =>
      buildEngineerSystemPrompt(
        features,
        memoryFacts,
        changelog,
        compact4kCtx && providerMode !== 'web-gemini',
        debugSkills,
        permSummary.promptDigest
      ),
    [features, memoryFacts, changelog, compact4kCtx, providerMode, debugSkills, permSummary.promptDigest]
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
    const rb = buildSelfHealRunbook(faultInput);
    setRunbookTitle(rb.title);
    setRunbookSteps(rb.steps);
    setPendingStepGate(null);
  };

  const handleLoadRunbook = (symptomText: string) => {
    const rb = buildSelfHealRunbook(symptomText);
    setRunbookTitle(rb.title);
    setRunbookSteps(rb.steps);
    setPendingStepGate(null);
  };

  const handleExecuteSelfHealStep = async (step: SelfHealStep, bypassPrompt = false) => {
    const ev = evaluatePermission(permissionRules, step.permissionRuleId, sessionApprovedIds);
    if (ev.hardBlocked) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'Auto-Heal',
        outcome: 'blocked',
        note: `Blocked runbook step "${step.title}"`,
      });
      setRunbookSteps((prev) =>
        prev.map((s) =>
          s.id === step.id ? { ...s, status: 'blocked', output: `BLOCKED: ${ev.reason}` } : s
        )
      );
      return;
    }

    if (ev.requiresPrompt && !bypassPrompt) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'Auto-Heal',
        outcome: 'prompted',
        note: `Awaiting confirmation for runbook step "${step.title}"`,
      });
      setPendingStepGate({
        step,
        isSessionAsk: ev.policy === 'ask_session',
        reason: ev.reason,
      });
      return;
    }

    setPendingStepGate(null);
    setRunningStepId(step.id);
    onLogAudit({
      ruleId: ev.ruleId,
      ruleTitle: ev.ruleTitle,
      actor: 'Auto-Heal',
      outcome: ev.allowedImmediately ? 'allowed' : 'session_approved',
      note: `Executed runbook step "${step.title}"`,
    });

    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: step.bridgeAction || 'ping_bench' }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        stdout?: string;
        stderr?: string;
        error?: string;
      };
      setRunbookSteps((prev) =>
        prev.map((s) =>
          s.id === step.id
            ? {
                ...s,
                status: data.ok ? 'passed' : 'failed',
                output: (data.stdout || data.stderr || data.error || '(empty output)').trim(),
              }
            : s
        )
      );
    } catch {
      setRunbookSteps((prev) =>
        prev.map((s) =>
          s.id === step.id
            ? {
                ...s,
                status: 'failed',
                output: `Kali Bridge (${localBridgeUrl}) standby. Copy command: ${step.command}`,
              }
            : s
        )
      );
    } finally {
      setRunningStepId(null);
    }
  };

  const handleGenerateEvolution = async (e: React.FormEvent) => {
    e.preventDefault();
    const info = evoFinding.trim();
    if (info.length < 6) {
      setEvoError('Describe the new hardware discovery, measured value, or stock feature enhancement.');
      return;
    }
    setEvolving(true);
    setEvoError(null);
    setEvoAppliedMsg(null);
    setPendingEvoConfirm(null);

    try {
      if (providerMode === 'web-gemini') {
        const res = await fetch('/api/ai/evolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            board: evoBoard,
            newInfo: info,
            systemContext: systemPrompt,
          }),
        });
        const data = (await res.json()) as { proposal?: StockEvolutionProposal; error?: string };
        if (!res.ok || !data.proposal) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        setEvoProposal(data.proposal);
      } else {
        const base = localEndpoint.trim().replace(/\/+$/, '');
        const res = await fetch(`${base}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: localModelTag.trim(),
            stream: false,
            options: { num_ctx: 4096 },
            messages: [
              {
                role: 'system',
                content:
                  'Return ONLY JSON with keys: title, board, summary, memoryFact {scope,title,detail}, newOrUpdatedSkill {title,category,symptoms,summary,steps,commands,safetyGate}, hardwarePatchNote.',
              },
              { role: 'user', content: `Board: ${evoBoard}\nNew info / upgrade request:\n${info}` },
            ],
          }),
        });
        if (!res.ok) throw new Error(`Local Ollama HTTP ${res.status}`);
        const data = (await res.json()) as { message?: { content?: string } };
        setEvoProposal(parseStockEvolutionResponse(data.message?.content || '', evoBoard, info));
      }
    } catch (err: unknown) {
      setEvoError(err instanceof Error ? err.message : 'Stock evolution synthesis failed.');
    } finally {
      setEvolving(false);
    }
  };

  const handleApplyEvolution = (bypassPrompt = false) => {
    if (!evoProposal) return;
    const ev = evaluatePermission(permissionRules, 'perm-app-evolve-stock', sessionApprovedIds);
    if (ev.hardBlocked) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'AI Engineer',
        outcome: 'blocked',
        note: `Blocked applying stock enhancement "${evoProposal.title}"`,
      });
      setEvoError(`Blocked by active permissions: ${ev.reason}`);
      return;
    }
    if (ev.requiresPrompt && !bypassPrompt) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'AI Engineer',
        outcome: 'prompted',
        note: `Awaiting confirmation to apply stock enhancement "${evoProposal.title}"`,
      });
      setPendingEvoConfirm({
        isSessionAsk: ev.policy === 'ask_session',
        reason: ev.reason,
      });
      return;
    }

    setPendingEvoConfirm(null);
    onAddMemoryFact(evoProposal.memoryFact);
    if (evoProposal.newOrUpdatedSkill) {
      onAddDebugSkill({
        id: `skill-evo-${Date.now()}`,
        title: evoProposal.newOrUpdatedSkill.title,
        board: evoProposal.board,
        category: evoProposal.newOrUpdatedSkill.category || 'Firmware / ELF',
        sourceType: 'web-retrieved',
        symptoms: evoProposal.newOrUpdatedSkill.symptoms || [evoProposal.title],
        summary: evoProposal.newOrUpdatedSkill.summary,
        steps: evoProposal.newOrUpdatedSkill.steps || [evoProposal.hardwarePatchNote],
        commands: evoProposal.newOrUpdatedSkill.commands || ['lpc5lp-bench status'],
        safetyGate: evoProposal.newOrUpdatedSkill.safetyGate || 'Verify 3.3 V ceiling before applying.',
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }
    if (evoProposal.newPlugin) {
      onAddRuntimePlugin(evoProposal.newPlugin);
    }
    onAddChangelog({
      subsystem: 'Auto-Fix',
      status: 'Verified',
      title: `Stock Evolution: ${evoProposal.title}`,
      summary: `${evoProposal.summary} | Hardware note: ${evoProposal.hardwarePatchNote}`,
      artifacts: `${evoProposal.board} · Memory + Skill${evoProposal.newPlugin ? ' + Plugin' : ''}`,
    });
    onLogAudit({
      ruleId: ev.ruleId,
      ruleTitle: ev.ruleTitle,
      actor: 'AI Engineer',
      outcome: ev.allowedImmediately ? 'allowed' : 'session_approved',
      note: `Applied stock enhancement "${evoProposal.title}" to Memory, Skills & Changelog`,
    });
    setEvoAppliedMsg(
      `Applied "${evoProposal.title}" to Persistent Hardware Memory, Debug Skills${evoProposal.newPlugin ? ', Runtime Plugins' : ''}, and Change Log.`
    );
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
            AI Hardware &amp; Software Engineer · Self-Heal · Stock Evolution
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live build memory loaded ({featureSummary.confirmed}/{featureSummary.total} confirmed ·{' '}
            {memoryFacts.length} facts · {debugSkills.length} skills · {permSummary.autoAllow} Auto / {permSummary.requireConfirm} Confirm / {permSummary.hardDeny} Deny).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPermissions}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
          >
            <Shield className="w-3.5 h-3.5" />
            Permissions Policy
          </button>
          <div className="flex flex-wrap items-center border border-slate-800 bg-[#0D111A] p-1">
            {([
              ['web-gemini', 'Web Model (Gemini)'],
              ['local-ollama', 'Local Ollama (GTX 1050)'],
              ['local-openai', 'Local llama.cpp'],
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
        </div>
      </section>

      {/* AI Engineer Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('chat_heal')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border transition-colors ${
            subTab === 'chat_heal'
              ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
              : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          Engineer Chat &amp; Closed-Loop Self-Heal
        </button>
        <button
          type="button"
          onClick={() => setSubTab('stock_evolution')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border transition-colors ${
            subTab === 'stock_evolution'
              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
              : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Stock Feature &amp; Hardware Evolution Engine
        </button>
      </div>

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

      {subTab === 'stock_evolution' ? (
        <section className="space-y-5">
          <div className="bg-[#0D111A] border border-emerald-500/35 p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                Live App &amp; Hardware Enhancement Engine · Permission-Gated
              </div>
              <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                Correct &amp; Enhance Stock Features When New Information Arises
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
                Paste any new hardware discovery, measured voltage/pinout, datasheet revision, or enhancement request. The AI Engineer synthesizes a structured upgrade for your Persistent Memory, Debug Skills library, Runtime Custom Widgets, and hardware patch notes—applied only after passing your Permissions Policy.
              </p>
            </div>

            <form onSubmit={(e) => void handleGenerateEvolution(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="evo-board" className="block text-[11px] font-mono text-slate-400 mb-1">
                    Target Hardware Scope
                  </label>
                  <select
                    id="evo-board"
                    value={evoBoard}
                    onChange={(e) => setEvoBoard(e.target.value as HardwareBoardScope)}
                    className="w-full px-2.5 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
                  >
                    {SCOPE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="evo-finding" className="block text-[11px] font-mono text-slate-400 mb-1">
                    New Hardware Finding or Stock Feature Enhancement Goal
                  </label>
                  <input
                    id="evo-finding"
                    type="text"
                    value={evoFinding}
                    onChange={(e) => setEvoFinding(e.target.value)}
                    placeholder="e.g., Upgraded PSoC 5LP v2.2 with opcode 0x72 current-sense check, or 67TB kernel 6.12.122 new ALSA route..."
                    className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                  {[
                    'Add LPC1788 SD ELF pre-flight flash size & 91-symbol guard enhancement',
                    'Update PSoC 5LP v2.2 UniProbe 0x6F passive probe timing and safety skill',
                    'Add CaptionCall 67TB dual-homed Wi-Fi + eth0 metric auto-heal widget',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setEvoFinding(sample)}
                      className="px-2 py-1 border border-slate-800 bg-[#070A11] text-slate-400 hover:text-emerald-200 hover:border-emerald-500/40"
                    >
                      {sample.slice(0, 46)}...
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={evolving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50"
                >
                  {evolving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Synthesize Stock Upgrade
                </button>
              </div>
            </form>

            {evoError && (
              <div role="alert" className="p-3 border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200">
                {evoError}
              </div>
            )}

            {evoAppliedMsg && (
              <div className="p-3 border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{evoAppliedMsg}</span>
              </div>
            )}

            {pendingEvoConfirm && evoProposal && (
              <div className="p-3.5 border border-amber-500/50 bg-amber-500/10 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between text-xs">
                <div className="text-amber-100">
                  <div className="font-mono font-semibold text-amber-300">
                    Permission Gate: Enhance Stock App Features
                  </div>
                  <p className="mt-0.5">{pendingEvoConfirm.reason}</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPendingEvoConfirm(null)}
                    className="px-2.5 py-1.5 font-mono border border-slate-700 text-slate-300"
                  >
                    Cancel
                  </button>
                  {pendingEvoConfirm.isSessionAsk && (
                    <button
                      type="button"
                      onClick={() => {
                        onApproveSession('perm-app-evolve-stock');
                        handleApplyEvolution(true);
                      }}
                      className="px-3 py-1.5 font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-100"
                    >
                      Approve Session &amp; Apply
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleApplyEvolution(true)}
                    className="px-3 py-1.5 font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100"
                  >
                    Confirm Once &amp; Apply
                  </button>
                </div>
              </div>
            )}

            {evoProposal && (
              <div className="p-4 bg-[#070A11] border border-cyan-500/40 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <span className="font-mono text-cyan-400">{evoProposal.board}</span>
                    <h3 className="text-sm font-semibold text-slate-100 mt-0.5">{evoProposal.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyEvolution()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Apply Stock Enhancement to App &amp; Memory
                  </button>
                </div>
                <p className="text-slate-300 leading-relaxed">{evoProposal.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-[#0D111A] border border-slate-800 space-y-1">
                    <div className="font-mono text-[11px] text-cyan-300">Memory Fact Update</div>
                    <div className="font-semibold text-slate-100">{evoProposal.memoryFact.title}</div>
                    <div className="text-slate-400">{evoProposal.memoryFact.detail}</div>
                  </div>
                  <div className="p-3 bg-[#0D111A] border border-slate-800 space-y-1">
                    <div className="font-mono text-[11px] text-amber-300">Hardware Patch / Verification Note</div>
                    <div className="text-slate-300">{evoProposal.hardwarePatchNote}</div>
                  </div>
                </div>
                {evoProposal.newOrUpdatedSkill && (
                  <div className="p-3 bg-[#0D111A] border border-slate-800 space-y-1">
                    <div className="font-mono text-[11px] text-emerald-300">
                      New / Enhanced Debug Skill: {evoProposal.newOrUpdatedSkill.title}
                    </div>
                    <div className="text-slate-400">{evoProposal.newOrUpdatedSkill.summary}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Instant Offline Auto-Diagnose & Closed-Loop Self-Heal Runbook */}
          <section className="bg-[#0D111A] border border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                <h2 className="text-sm font-semibold text-slate-100">
                  Instant Auto-Diagnose &amp; Closed-Loop Self-Heal Runbook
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
                      handleLoadRunbook(sample);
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
                Diagnose &amp; Build Runbook
              </button>
              <button
                type="button"
                onClick={() => handleLoadRunbook(faultInput || 'bench check')}
                className="px-3.5 py-2 text-xs font-mono border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
              >
                Full Bench Self-Heal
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

            {/* Closed-Loop Permission-Gated Self-Heal Runbook */}
            {runbookSteps.length > 0 && (
              <div className="border border-cyan-500/35 bg-[#070A11] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div>
                    <div className="font-mono text-[11px] text-cyan-400">
                      Closed-Loop Self-Heal Executor · Governed by Active Permissions
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100">{runbookTitle}</h3>
                  </div>
                </div>

                {pendingStepGate && (
                  <div className="p-3 border border-amber-500/50 bg-amber-500/10 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-amber-100">
                      <div className="font-mono font-semibold text-amber-300">
                        Permission Gate: {pendingStepGate.step.title}
                      </div>
                      <p className="mt-0.5">{pendingStepGate.reason}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPendingStepGate(null)}
                        className="px-2.5 py-1 font-mono border border-slate-700 text-slate-300"
                      >
                        Cancel
                      </button>
                      {pendingStepGate.isSessionAsk && (
                        <button
                          type="button"
                          onClick={() => {
                            onApproveSession(pendingStepGate.step.permissionRuleId);
                            void handleExecuteSelfHealStep(pendingStepGate.step, true);
                          }}
                          className="px-3 py-1 font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-100"
                        >
                          Approve Session &amp; Run
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleExecuteSelfHealStep(pendingStepGate.step, true)}
                        className="px-3 py-1 font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100"
                      >
                        Confirm Once &amp; Run
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {runbookSteps.map((step, idx) => {
                    const ev = evaluatePermission(
                      permissionRules,
                      step.permissionRuleId,
                      sessionApprovedIds
                    );
                    return (
                      <div
                        key={step.id}
                        className="p-3 bg-[#0D111A] border border-slate-800 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-semibold text-slate-100">
                            {idx + 1}. {step.title}
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 border ${
                                step.status === 'passed'
                                  ? 'border-emerald-500/40 text-emerald-300'
                                  : step.status === 'blocked' || step.status === 'failed'
                                    ? 'border-rose-500/40 text-rose-300'
                                    : 'border-slate-700 text-slate-400'
                              }`}
                            >
                              {step.status.toUpperCase()}
                            </span>
                            <button
                              type="button"
                              disabled={runningStepId === step.id || ev.hardBlocked}
                              onClick={() => void handleExecuteSelfHealStep(step)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[11px] border ${
                                ev.hardBlocked
                                  ? 'border-rose-500/40 text-rose-300 cursor-not-allowed'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                              }`}
                            >
                              {runningStepId === step.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : ev.hardBlocked ? (
                                <Lock className="w-3 h-3" />
                              ) : (
                                <Play className="w-3 h-3" />
                              )}
                              Run Step
                            </button>
                          </div>
                        </div>
                        <div className="font-mono text-[11px] text-cyan-300">{step.command}</div>
                        <div className="text-[11px] text-amber-200/80">Safety: {step.safetyGate}</div>
                        {step.output && (
                          <pre className="p-2 bg-[#05080F] border border-slate-800 text-[11px] font-mono text-slate-200 overflow-x-auto whitespace-pre-wrap">
                            {step.output}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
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
        </>
      )}
    </div>
  );
};
