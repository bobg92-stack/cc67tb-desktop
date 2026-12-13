import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Bug,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  Hammer,
  Loader2,
  Play,
  Plus,
  Puzzle,
  Radar,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  ChangelogEntry,
  FeatureVerificationStatus,
  HardwareBoardScope,
  LOCAL_MODEL_PRESETS,
  MemoryFact,
  StartupFeatureCheck,
} from '../data/kaliEngineerData';
import {
  AUTO_DETECT_PROBES,
  AutoDetectResult,
  DebugSkill,
  IDE_TARGET_SPECS,
  IdeTargetId,
  IdeWorkspaceFile,
  buildForgeSystemPrompt,
  evaluateProbeOutput,
  extractCodeBlock,
  generateAutoDetectBashScript,
  lintIdeFile,
  parseRetrievedSkillResponse,
} from '../utils/hardwareIdeEngine';
import type { RuntimePluginSpec } from '../utils/advancedBenchEngine';
import {
  PermissionAuditEntry,
  PermissionRule,
  evaluatePermission,
} from '../utils/permissionsEngine';
import { GdbVaultPanel, RuntimePluginPanel } from './IdeAdvancedPanels';

type IdeSubMode = 'editor' | 'gdb_vault' | 'plugins' | 'autodetect' | 'skills';

interface HardwareIdeViewProps {
  files: IdeWorkspaceFile[];
  onSaveFile: (file: IdeWorkspaceFile) => void;
  onCreateFile: (file: IdeWorkspaceFile) => void;
  onDeleteFile: (id: string) => void;
  skills: DebugSkill[];
  onAddSkill: (skill: DebugSkill) => void;
  onDeleteSkill: (id: string) => void;
  features: StartupFeatureCheck[];
  memoryFacts: MemoryFact[];
  onSetFeatureStatus: (id: string, status: FeatureVerificationStatus, note?: string) => void;
  onAddChangelog: (entry: Omit<ChangelogEntry, 'id' | 'date'>) => void;
  onAddMemoryFact: (fact: { scope: HardwareBoardScope; title: string; detail: string }) => void;
  onEscalateToAi: (prompt: string) => void;
  localBridgeUrl: string;
  localBridgeStatus: 'unknown' | 'connected' | 'offline';
  onTestLocalBridge: () => Promise<void>;
  permissionRules: PermissionRule[];
  sessionApprovedIds: string[];
  onApproveSession: (ruleId: string) => void;
  onLogAudit: (entry: Omit<PermissionAuditEntry, 'id' | 'timestamp'>) => void;
  runtimePlugins: RuntimePluginSpec[];
  onAddPlugin: (plugin: RuntimePluginSpec) => void;
  onDeletePlugin: (id: string) => void;
}

const TARGET_IDS: IdeTargetId[] = [
  'lpc1788_elf',
  'psoc5lp_fw',
  'ringnet_fw',
  'bonanza_67tb',
  'esp32_rf_hub',
  'workbench_ui',
  'kali_bridge',
];

const BOARD_SCOPES: HardwareBoardScope[] = [
  'LPC1788 NuttX',
  'PSoC 5LP v2.2',
  'RingNet C50',
  'CaptionCall 67TB',
  'RF / SDR & ESP32',
  'Kali Host (HP 15)',
];

const FORGE_BLUEPRINTS: Array<{ label: string; target: IdeTargetId; filename: string; prompt: string }> = [
  {
    label: 'LPC1788 I2C0 Monitor ELF',
    target: 'lpc1788_elf',
    filename: 'i2c0_watch_elf.c',
    prompt:
      'Write a relocatable LPC1788 NuttX 13.1.1 SD-card ELF in C using ONLY the 91 exported symbols that probes /dev/i2c0 for PSoC 0x58, 24LC64 0x50, and PCA9532 0x60 and logs status using fwrite() (no fputc/strtoul).',
  },
  {
    label: 'PSoC 5LP 0x71 Pin Fault Guard',
    target: 'psoc5lp_fw',
    filename: 'cmd_pin_guard.c',
    prompt:
      'Write a bare-metal (-nostdlib) CY8CKIT-050B PSoC 5LP v2.2 RPC handler opcode 0x71 that checks VDDA voltage and reports whether SIO P12[2..7] is safely configured for 3.3V targets without touching P0[2] or P0[4].',
  },
  {
    label: '67TB MQTT LoRa Alert Widget',
    target: 'bonanza_67tb',
    filename: 'bonanza_mesh_alert.py',
    prompt:
      'Write a Python script for CaptionCall 67TB (10.0.0.3) that subscribes to Mosquitto bonanza/mesh/#, logs alerts to ~/bench_mesh.db, pulses blue_caption LED, and keeps 121.5 dB SPL Safe Mute enforced.',
  },
  {
    label: 'Workbench RingNet RSSI Plugin',
    target: 'workbench_ui',
    filename: 'RingNetRssiPlugin.tsx',
    prompt:
      'Write a clean dark-console React/TypeScript panel for this Workbench IDE that polls http://127.0.0.1:8765/run with action lpc_nsh_info, displays RingNet C50 RSSI/SNR history, and highlights PA_RAMP_ERR warnings.',
  },
];

function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const HardwareIdeView: React.FC<HardwareIdeViewProps> = ({
  files,
  onSaveFile,
  onCreateFile,
  onDeleteFile,
  skills,
  onAddSkill,
  onDeleteSkill,
  features,
  memoryFacts,
  onSetFeatureStatus,
  onAddChangelog,
  onAddMemoryFact,
  onEscalateToAi,
  localBridgeUrl,
  localBridgeStatus,
  onTestLocalBridge,
  permissionRules,
  sessionApprovedIds,
  onApproveSession,
  onLogAudit,
  runtimePlugins,
  onAddPlugin,
  onDeletePlugin,
}) => {
  const [subMode, setSubMode] = useState<IdeSubMode>('editor');
  const [activeFileId, setActiveFileId] = useState<string>(files[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New file modal bar state
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileTarget, setNewFileTarget] = useState<IdeTargetId>('lpc1788_elf');

  // AI Feature Forge state
  const [forgeTarget, setForgeTarget] = useState<IdeTargetId>('lpc1788_elf');
  const [forgeFilename, setForgeFilename] = useState('custom_feature.c');
  const [forgePrompt, setForgePrompt] = useState('');
  const [forgeProvider, setForgeProvider] = useState<'web-gemini' | 'local-ollama'>('web-gemini');
  const [forgeOllamaUrl, setForgeOllamaUrl] = useState('http://127.0.0.1:11434');
  const [forgeOllamaModel, setForgeOllamaModel] = useState(LOCAL_MODEL_PRESETS[0].ollamaTag);
  const [includeActiveAsRef, setIncludeActiveAsRef] = useState(true);
  const [forging, setForging] = useState(false);
  const [forgeStatus, setForgeStatus] = useState<string | null>(null);
  const [forgeError, setForgeError] = useState<string | null>(null);
  const [forgeNotes, setForgeNotes] = useState<string | null>(null);

  // Bridge live run, save, build & permission gate state
  const [bridgeExecOut, setBridgeExecOut] = useState<string | null>(null);
  const [lastBuildStderr, setLastBuildStderr] = useState<string | null>(null);
  const [runningBridgeVerify, setRunningBridgeVerify] = useState(false);
  const [savingToKali, setSavingToKali] = useState(false);
  const [buildingElfs, setBuildingElfs] = useState(false);
  const [pendingIdeGate, setPendingIdeGate] = useState<{
    kind: 'save' | 'build';
    ruleId: string;
    label: string;
    reason: string;
    isSessionAsk: boolean;
  } | null>(null);

  // Auto-Detect Bench state
  const [detecting, setDetecting] = useState(false);
  const [detectResults, setDetectResults] = useState<AutoDetectResult[]>([]);
  const [detectSummaryMsg, setDetectSummaryMsg] = useState<string | null>(null);

  // Debug Skills Library + Retriever state
  const [skillFilterBoard, setSkillFilterBoard] = useState<HardwareBoardScope | 'ALL'>('ALL');
  const [skillSearch, setSkillSearch] = useState('');
  const [retrieveTopic, setRetrieveTopic] = useState('');
  const [retrieveBoard, setRetrieveBoard] = useState<HardwareBoardScope>('LPC1788 NuttX');
  const [retrieveProvider, setRetrieveProvider] = useState<'web-grounded' | 'local-ollama'>('web-grounded');
  const [retrievingSkill, setRetrievingSkill] = useState(false);
  const [retrieveFeedback, setRetrieveFeedback] = useState<string | null>(null);
  const [retrieveError, setRetrieveError] = useState<string | null>(null);

  // Manual custom skill form
  const [showCustomSkillForm, setShowCustomSkillForm] = useState(false);
  const [customSkillTitle, setCustomSkillTitle] = useState('');
  const [customSkillBoard, setCustomSkillBoard] = useState<HardwareBoardScope>('LPC1788 NuttX');
  const [customSkillSummary, setCustomSkillSummary] = useState('');
  const [customSkillCmd, setCustomSkillCmd] = useState('');
  const [customSkillSafety, setCustomSkillSafety] = useState('');

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) ?? files[0] ?? null,
    [files, activeFileId]
  );

  const lintReport = useMemo(
    () => (activeFile ? lintIdeFile(activeFile) : null),
    [activeFile]
  );

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return skills.filter((s) => {
      if (skillFilterBoard !== 'ALL' && s.board !== skillFilterBoard) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.symptoms.some((sym) => sym.toLowerCase().includes(q)) ||
        s.commands.some((cmd) => cmd.toLowerCase().includes(q))
      );
    });
  }, [skills, skillFilterBoard, skillSearch]);

  const handleCopy = (id: string, text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCreateNewFile = (e: React.FormEvent) => {
    e.preventDefault();
    const spec = IDE_TARGET_SPECS[newFileTarget];
    const rawName = newFileName.trim() || `custom_module${spec.extension}`;
    const safeName = rawName.includes('.') ? rawName : `${rawName}${spec.extension}`;
    const created: IdeWorkspaceFile = {
      id: `file-${Date.now()}`,
      name: safeName,
      path: `${spec.defaultDir}/${safeName}`,
      target: newFileTarget,
      language: spec.language,
      updatedAt: new Date().toISOString().slice(0, 10),
      origin: 'user',
      content: `/* ${spec.label} — ${safeName}\n * ${spec.summary}\n */\n`,
    };
    onCreateFile(created);
    setActiveFileId(created.id);
    setNewFileName('');
    setShowNewFile(false);
  };

  const handleEditorChange = (nextContent: string) => {
    if (!activeFile) return;
    onSaveFile({
      ...activeFile,
      content: nextContent,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleForgeFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    const requestText = forgePrompt.trim();
    if (requestText.length < 5) {
      setForgeError('Describe the feature or firmware module you want the AI Engineer to build.');
      return;
    }

    setForging(true);
    setForgeError(null);
    setForgeStatus(null);
    setForgeNotes(null);

    const spec = IDE_TARGET_SPECS[forgeTarget];
    const systemPrompt = buildForgeSystemPrompt(forgeTarget, skills, features, memoryFacts);
    const refCode = includeActiveAsRef && activeFile ? activeFile.content : '';

    try {
      let generatedCode = '';
      let notes = '';

      if (forgeProvider === 'web-gemini') {
        const res = await fetch('/api/ai/forge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            featureRequest: requestText,
            systemPrompt,
            existingCode: refCode,
            model: 'gemini-4-hydrogen',
          }),
        });
        const data = (await res.json()) as {
          code?: string;
          notes?: string;
          error?: string;
        };
        if (!res.ok || !data.code) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        generatedCode = data.code;
        notes = data.notes || '';
      } else {
        const base = forgeOllamaUrl.replace(/\/+$/, '');
        const userContent = refCode
          ? `FEATURE REQUEST:\n${requestText}\n\nEXISTING REFERENCE:\n\`\`\`\n${refCode}\n\`\`\``
          : `FEATURE REQUEST:\n${requestText}`;
        const res = await fetch(`${base}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: forgeOllamaModel,
            stream: false,
            options: { num_ctx: 4096 },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userContent },
            ],
          }),
        });
        if (!res.ok) {
          throw new Error(`Local Ollama HTTP ${res.status}. Ensure Ollama is running with OLLAMA_ORIGINS="*".`);
        }
        const data = (await res.json()) as { message?: { content?: string } };
        const raw = data.message?.content?.trim() || '';
        if (!raw) throw new Error('Local Ollama returned an empty response.');
        const extracted = extractCodeBlock(raw);
        generatedCode = extracted.code;
        notes = extracted.notes;
      }

      const rawName = forgeFilename.trim() || `forged_${forgeTarget}${spec.extension}`;
      const finalName = rawName.includes('.') ? rawName : `${rawName}${spec.extension}`;
      const createdFile: IdeWorkspaceFile = {
        id: `forge-${Date.now()}`,
        name: finalName,
        path: `${spec.defaultDir}/${finalName}`,
        target: forgeTarget,
        language: spec.language,
        content: generatedCode,
        updatedAt: new Date().toISOString().slice(0, 10),
        origin: 'ai-forge',
      };
      onCreateFile(createdFile);
      setActiveFileId(createdFile.id);
      setSubMode('editor');
      const check = lintIdeFile(createdFile);
      setForgeStatus(
        `Forged ${createdFile.path} (${check.passed ? 'Hardware Safety Lint PASSED' : `${check.errorCount} lint error(s) flagged below`}).`
      );
      setForgeNotes(notes || `Compile: ${check.compileCommand}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Forge request failed';
      setForgeError(msg);
    } finally {
      setForging(false);
    }
  };

  const handleRunAutoDetectAll = async () => {
    setSubMode('autodetect');
    setDetecting(true);
    setDetectSummaryMsg('Scanning Kali Bridge (:8765), local Ollama (:11434), and connected hardware boards...');
    const results: AutoDetectResult[] = [];

    // 1. Probe Kali Local Hardware Bridge
    let bridgeAlive = false;
    try {
      const res = await fetch(`${localBridgeUrl}/health`);
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; tools?: Record<string, boolean> };
        bridgeAlive = Boolean(data.ok);
        const toolList = data.tools
          ? Object.entries(data.tools)
              .map(([k, v]) => `${k}:${v ? 'OK' : 'MISS'}`)
              .join(' · ')
          : 'Bridge healthy';
        const r: AutoDetectResult = {
          probeId: 'probe-bridge',
          featureId: 'kali-local-bridge',
          label: 'Kali Local Hardware Bridge (:8765)',
          board: 'Kali Host (HP 15)',
          status: 'confirmed',
          detail: `Live bridge online (${toolList})`,
          checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        results.push(r);
        onSetFeatureStatus(r.featureId, 'confirmed', r.detail);
        await onTestLocalBridge();
      }
    } catch {
      await onTestLocalBridge();
      results.push({
        probeId: 'probe-bridge',
        featureId: 'kali-local-bridge',
        label: 'Kali Local Hardware Bridge (:8765)',
        board: 'Kali Host (HP 15)',
        status: 'assumed',
        detail: 'Kali bridge standby on 127.0.0.1:8765. Start via: lpc5lp-bench start (or python3 ~/lpc1788_workspace/kali_bench_bridge.py).',
        autoCorrectCmd: 'lpc5lp-bench start',
        checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }

    // 2. Direct browser probe to local Ollama (:11434) if reachable
    let ollamaDirectText = '';
    let ollamaDirectOk = false;
    try {
      const res = await fetch('http://127.0.0.1:11434/api/tags');
      if (res.ok) {
        const data = (await res.json()) as { models?: Array<{ name?: string }> };
        const names = (data.models || []).map((m) => m.name).filter(Boolean);
        ollamaDirectOk = true;
        ollamaDirectText = names.length > 0 ? `Ollama online · models: ${names.join(', ')}` : 'Ollama online (0 models pulled yet)';
      }
    } catch {
      ollamaDirectOk = false;
    }

    // 3. Run all remaining hardware probes
    for (const probe of AUTO_DETECT_PROBES) {
      if (probe.id === 'probe-bridge') continue;

      if (probe.directEndpoint === 'ollama-tags' && ollamaDirectOk && !bridgeAlive) {
        const evaluated = evaluateProbeOutput(probe, true, ollamaDirectText);
        results.push(evaluated);
        onSetFeatureStatus(evaluated.featureId, evaluated.status, evaluated.detail);
        continue;
      }

      if (bridgeAlive && probe.bridgeAction) {
        try {
          const res = await fetch(`${localBridgeUrl}/run`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: probe.bridgeAction }),
          });
          const data = (await res.json()) as { ok?: boolean; stdout?: string; stderr?: string; error?: string };
          const combinedStdout =
            probe.directEndpoint === 'ollama-tags' && ollamaDirectOk
              ? `${data.stdout || ''}\n${ollamaDirectText}`
              : data.stdout || '';
          const evaluated = evaluateProbeOutput(
            probe,
            Boolean(data.ok || (probe.directEndpoint === 'ollama-tags' && ollamaDirectOk)),
            combinedStdout,
            data.stderr || data.error || ''
          );
          results.push(evaluated);
          onSetFeatureStatus(evaluated.featureId, evaluated.status, evaluated.detail);
        } catch (err: unknown) {
          results.push(
            evaluateProbeOutput(probe, false, '', err instanceof Error ? err.message : 'Bridge call failed')
          );
        }
      } else {
        const existing = features.find((f) => f.id === probe.featureId);
        results.push({
          probeId: probe.id,
          featureId: probe.featureId,
          label: probe.label,
          board: probe.board,
          status: existing?.status ?? 'assumed',
          detail: bridgeAlive
            ? 'Manual check required.'
            : `Awaiting Kali Bridge (:8765) for live probe. Current memory state: ${(existing?.status ?? 'assumed').toUpperCase()}.`,
          autoCorrectCmd: probe.verifyCommand,
          checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    }

    setDetectResults(results);
    const confirmedNow = results.filter((r) => r.status === 'confirmed').length;
    const issuesNow = results.filter((r) => r.status === 'issue').length;
    const browserLiveNow = ollamaDirectOk ? 1 : 0;
    setDetectSummaryMsg(
      bridgeAlive
        ? `Live Auto-Detect complete: ${confirmedNow}/${results.length} confirmed, ${issuesNow} issue(s) flagged and synced to Verify & Host.`
        : `Browser scan complete (${browserLiveNow} live loopback detected · ${confirmedNow} previously confirmed in memory). Start Kali Bridge (:8765) or run autodetect_bench.sh on your Kali PC for full live USB/Ethernet probing.`
    );
    setDetecting(false);
  };

  const handleRetrieveMoreSkills = async (e: React.FormEvent) => {
    e.preventDefault();
    const topic = retrieveTopic.trim();
    if (topic.length < 3) {
      setRetrieveError('Enter a chip, protocol, error code, or hardware topic to retrieve a debug skill.');
      return;
    }
    setRetrievingSkill(true);
    setRetrieveError(null);
    setRetrieveFeedback(null);

    try {
      if (retrieveProvider === 'web-grounded') {
        const res = await fetch('/api/ai/skills/retrieve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, board: retrieveBoard }),
        });
        const data = (await res.json()) as {
          skill?: DebugSkill;
          sourcesCount?: number;
          error?: string;
        };
        if (!res.ok || !data.skill) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        onAddSkill(data.skill);
        setRetrieveTopic('');
        setRetrieveFeedback(
          `Retrieved and saved "${data.skill.title}" (${data.sourcesCount ?? 0} grounded web source(s)). Loaded into IDE & AI Engineer.`
        );
      } else {
        const base = forgeOllamaUrl.replace(/\/+$/, '');
        const res = await fetch(`${base}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: forgeOllamaModel,
            stream: false,
            options: { num_ctx: 4096 },
            messages: [
              {
                role: 'system',
                content:
                  'Return ONLY a JSON object with keys: title, category, symptoms (array), summary, steps (array), commands (array), safetyGate.',
              },
              {
                role: 'user',
                content: `Create a concise embedded hardware debugging skill for "${topic}" on ${retrieveBoard}.`,
              },
            ],
          }),
        });
        if (!res.ok) {
          throw new Error(`Local Ollama HTTP ${res.status}. Start Ollama with OLLAMA_ORIGINS="*".`);
        }
        const data = (await res.json()) as { message?: { content?: string } };
        const raw = data.message?.content?.trim() || '';
        const skill = parseRetrievedSkillResponse(raw, topic, retrieveBoard, 'local-ai');
        onAddSkill(skill);
        setRetrieveTopic('');
        setRetrieveFeedback(`Synthesized local skill "${skill.title}" via ${forgeOllamaModel}.`);
      }
    } catch (err: unknown) {
      setRetrieveError(err instanceof Error ? err.message : 'Failed to retrieve debug skill.');
    } finally {
      setRetrievingSkill(false);
    }
  };

  const handleAddCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (customSkillTitle.trim().length < 4 || customSkillSummary.trim().length < 8) return;
    onAddSkill({
      id: `skill-custom-${Date.now()}`,
      title: customSkillTitle.trim(),
      board: customSkillBoard,
      category: 'Firmware / ELF',
      sourceType: 'custom',
      symptoms: [customSkillTitle.trim()],
      summary: customSkillSummary.trim(),
      steps: [customSkillSummary.trim()],
      commands: customSkillCmd.trim() ? [customSkillCmd.trim()] : ['lpc5lp-bench status'],
      safetyGate: customSkillSafety.trim() || 'Verify 3.3 V ceiling and common GND before probing.',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setCustomSkillTitle('');
    setCustomSkillSummary('');
    setCustomSkillCmd('');
    setCustomSkillSafety('');
    setShowCustomSkillForm(false);
  };

  const handleRunBridgeVerifyForActive = async () => {
    if (!activeFile) return;
    setRunningBridgeVerify(true);
    setBridgeExecOut(null);
    const actionMap: Record<IdeTargetId, string> = {
      lpc1788_elf: 'elf_symbol_check',
      psoc5lp_fw: 'psoc_selftest',
      ringnet_fw: 'lpc_nsh_info',
      bonanza_67tb: 'bonanza_status',
      esp32_rf_hub: 'sdr_status',
      workbench_ui: 'gpu_ram',
      kali_bridge: 'ping_bench',
    };
    const action = actionMap[activeFile.target];
    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as { ok?: boolean; stdout?: string; stderr?: string; error?: string };
      if (!data.ok && (data.stderr || data.error)) {
        setLastBuildStderr((data.stderr || data.error || '').trim());
      }
      setBridgeExecOut(
        `[Bridge ${action}] ${data.ok ? 'OK' : 'ERR'}\n${(data.stdout || data.stderr || data.error || '(empty output)').trim()}`
      );
    } catch {
      setBridgeExecOut(
        `Kali Bridge (${localBridgeUrl}) is standby. Run "lpc5lp-bench start" on Kali, or copy the compile/verify command below.`
      );
    } finally {
      setRunningBridgeVerify(false);
    }
  };

  const handleSaveToKaliWorkspace = async (bypassPrompt = false) => {
    if (!activeFile) return;
    const ev = evaluatePermission(permissionRules, 'perm-ide-write-workspace', sessionApprovedIds);
    if (ev.hardBlocked) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'IDE Build',
        outcome: 'blocked',
        note: `Blocked saving ${activeFile.path} to Kali workspace`,
      });
      setBridgeExecOut(`[BLOCKED BY PERMISSIONS] ${ev.ruleTitle}: ${ev.reason}`);
      return;
    }
    if (ev.requiresPrompt && !bypassPrompt) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'IDE Build',
        outcome: 'prompted',
        note: `Awaiting approval to write ${activeFile.path} on Kali`,
      });
      setPendingIdeGate({
        kind: 'save',
        ruleId: ev.ruleId,
        label: `Save ${activeFile.name} to Kali Workspace`,
        reason: ev.reason,
        isSessionAsk: ev.policy === 'ask_session',
      });
      return;
    }

    setPendingIdeGate(null);
    setSavingToKali(true);
    setBridgeExecOut(null);
    onLogAudit({
      ruleId: ev.ruleId,
      ruleTitle: ev.ruleTitle,
      actor: 'IDE Build',
      outcome: ev.allowedImmediately ? 'allowed' : 'session_approved',
      note: `Writing ${activeFile.path} via Kali Bridge /write-file`,
    });

    try {
      const res = await fetch(`${localBridgeUrl}/write-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: activeFile.path, content: activeFile.content }),
      });
      const data = (await res.json()) as { ok?: boolean; written?: string; bytes?: number; error?: string };
      if (!res.ok || !data.ok) {
        setLastBuildStderr(data.error || `HTTP ${res.status}`);
        setBridgeExecOut(`[Save to Kali ERR] ${data.error || `HTTP ${res.status}`}`);
      } else {
        setBridgeExecOut(`[Save to Kali OK] Wrote ${data.bytes ?? activeFile.content.length} B -> ${data.written || activeFile.path}`);
        onAddChangelog({
          subsystem: 'Firmware',
          status: 'Staged',
          title: `Saved ${activeFile.name} to Kali workspace`,
          summary: `Path-confined save to ${data.written || activeFile.path} via Kali Bridge (:8765).`,
          artifacts: data.written || activeFile.path,
        });
      }
    } catch {
      setBridgeExecOut(
        `Kali Bridge (${localBridgeUrl}) is offline/standby. Start it with "lpc5lp-bench start" on Kali, or click Export to download ${activeFile.name}.`
      );
    } finally {
      setSavingToKali(false);
    }
  };

  const handleBuildElfsViaBridge = async (bypassPrompt = false) => {
    if (!activeFile) return;
    const ev = evaluatePermission(permissionRules, 'perm-ide-compile-lint', sessionApprovedIds);
    if (ev.hardBlocked) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'IDE Build',
        outcome: 'blocked',
        note: `Blocked running compiler build for ${activeFile.name}`,
      });
      setBridgeExecOut(`[BLOCKED BY PERMISSIONS] ${ev.ruleTitle}: ${ev.reason}`);
      return;
    }
    if (ev.requiresPrompt && !bypassPrompt) {
      setPendingIdeGate({
        kind: 'build',
        ruleId: ev.ruleId,
        label: 'Compile ELFs & 91-Sym Audit on Kali',
        reason: ev.reason,
        isSessionAsk: ev.policy === 'ask_session',
      });
      return;
    }

    setPendingIdeGate(null);
    setBuildingElfs(true);
    setBridgeExecOut(null);
    setLastBuildStderr(null);
    onLogAudit({
      ruleId: ev.ruleId,
      ruleTitle: ev.ruleTitle,
      actor: 'IDE Build',
      outcome: ev.allowedImmediately ? 'allowed' : 'session_approved',
      note: 'Executed build_lpc_elfs via Kali Bridge (:8765)',
    });

    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'build_lpc_elfs' }),
      });
      const data = (await res.json()) as { ok?: boolean; stdout?: string; stderr?: string; error?: string };
      if (!data.ok) {
        setLastBuildStderr((data.stderr || data.error || data.stdout || 'Build failed').trim());
      }
      setBridgeExecOut(
        `[Kali Build ELFs · ${data.ok ? 'PASS' : 'FAILED'}]\n${(data.stdout || data.stderr || data.error || '(empty output)').trim()}`
      );
    } catch {
      setLastBuildStderr('Kali Bridge (:8765) unreachable — run "lpc5lp-bench start" on Kali to compile live.');
      setBridgeExecOut(
        `Kali Bridge (${localBridgeUrl}) is standby. Start "lpc5lp-bench start" on Kali or copy the compile command below.`
      );
    } finally {
      setBuildingElfs(false);
    }
  };

  const handleLoadErrorIntoAiForge = () => {
    if (!activeFile) return;
    const errorContext =
      lastBuildStderr ||
      (lintReport && !lintReport.passed
        ? lintReport.findings.map((f) => `L${f.line} ${f.rule}: ${f.message} (${f.fix})`).join('\n')
        : 'Audit and fix any compiler, 91-symbol, or hardware safety warnings in this file.');
    setForgeTarget(activeFile.target);
    setForgeFilename(activeFile.name);
    setIncludeActiveAsRef(true);
    setForgePrompt(
      `Fix the following compiler / safety errors in ${activeFile.path} while preserving all board hardware constraints:\n${errorContext}`
    );
  };

  const lineNumbers = useMemo(() => {
    if (!activeFile) return [];
    const count = Math.max(1, activeFile.content.split(/\r?\n/).length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [activeFile]);

  return (
    <div className="space-y-6">
      {/* Header & IDE Mode Switcher */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800 pb-4">
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-cyan-400">
            LPC1788 · PSoC 5LP v2.2 · RingNet C50 · CaptionCall 67TB · ESP32-D · Workbench Plugins
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100 mt-0.5">
            Custom Hardware IDE &amp; AI Feature Forge
          </h1>
          <p className="mt-1 text-xs text-slate-400 max-w-3xl leading-relaxed">
            Develop and safety-lint firmware for every board or new features for this workbench, auto-detect live bench capabilities, and retrieve grounded hardware debug skills on demand.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleRunAutoDetectAll()}
            disabled={detecting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {detecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Radar className="w-3.5 h-3.5" />}
            Auto-Detect All Features
          </button>
          <button
            type="button"
            onClick={() => setSubMode('skills')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 transition-colors whitespace-nowrap shrink-0"
          >
            <BookMarked className="w-3.5 h-3.5" />
            Debug Skills ({skills.length})
          </button>
        </div>
      </section>

      {/* Sub-Navigation Bar */}
      <nav className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3" aria-label="Hardware IDE modes">
        {([
          { id: 'editor', label: `Code & AI Forge (${files.length})`, icon: Code2 },
          { id: 'gdb_vault', label: 'GDB :3333 & Safety Vault', icon: Bug },
          { id: 'plugins', label: `Custom Plugins (${runtimePlugins.length})`, icon: Puzzle },
          { id: 'autodetect', label: 'Auto-Detect Self-Test', icon: Radar },
          { id: 'skills', label: `Debug Skills (${skills.length})`, icon: BookMarked },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          const active = subMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubMode(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                  : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Inline Permission Gate Banner for Save/Build */}
      {pendingIdeGate && (
        <div className="p-4 border border-amber-500/50 bg-amber-500/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-amber-100">
            <div className="font-mono font-semibold text-amber-300">
              Permission Gate: {pendingIdeGate.label}
            </div>
            <p className="mt-0.5 text-amber-200/90">{pendingIdeGate.reason}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPendingIdeGate(null)}
              className="px-2.5 py-1.5 text-xs font-mono border border-slate-700 text-slate-300"
            >
              Cancel
            </button>
            {pendingIdeGate.isSessionAsk && (
              <button
                type="button"
                onClick={() => {
                  onApproveSession(pendingIdeGate.ruleId);
                  if (pendingIdeGate.kind === 'save') {
                    void handleSaveToKaliWorkspace(true);
                  } else {
                    void handleBuildElfsViaBridge(true);
                  }
                }}
                className="px-3 py-1.5 text-xs font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-100"
              >
                Approve Session &amp; Run
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (pendingIdeGate.kind === 'save') {
                  void handleSaveToKaliWorkspace(true);
                } else {
                  void handleBuildElfsViaBridge(true);
                }
              }}
              className="px-3 py-1.5 text-xs font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100"
            >
              Confirm Once &amp; Run
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 1: CODE EDITOR + TARGET SAFETY LINTER + AI FEATURE FORGE
         ===================================================================== */}
      {subMode === 'editor' && (
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Hardware Target File Explorer */}
          <div className="xl:col-span-3 bg-[#0D111A] border border-slate-800 flex flex-col">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-100">Workspace Explorer</div>
                <div className="text-[11px] font-mono text-slate-500">Multi-Board + App Plugins</div>
              </div>
              <button
                type="button"
                onClick={() => setShowNewFile((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
              >
                <Plus className="w-3 h-3" />
                New
              </button>
            </div>

            {showNewFile && (
              <form onSubmit={handleCreateNewFile} className="p-3 border-b border-slate-800 bg-[#070A11] space-y-2">
                <select
                  aria-label="New file target hardware"
                  value={newFileTarget}
                  onChange={(e) => setNewFileTarget(e.target.value as IdeTargetId)}
                  className="w-full px-2 py-1.5 bg-[#0D111A] border border-slate-700 text-xs font-mono text-slate-100"
                >
                  {TARGET_IDS.map((id) => (
                    <option key={id} value={id}>
                      {IDE_TARGET_SPECS[id].label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  placeholder={`filename${IDE_TARGET_SPECS[newFileTarget].extension}`}
                  className="w-full px-2 py-1.5 bg-[#0D111A] border border-slate-700 text-xs font-mono text-slate-100 placeholder:text-slate-500"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowNewFile(false)}
                    className="px-2 py-1 text-[11px] font-mono text-slate-400 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-[11px] font-mono bg-cyan-500/20 border border-cyan-400 text-cyan-100"
                  >
                    Create
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-800/70 max-h-[560px] overflow-y-auto">
              {files.map((file) => {
                const isSelected = activeFile?.id === file.id;
                const check = lintIdeFile(file);
                const spec = IDE_TARGET_SPECS[file.target];
                return (
                  <div
                    key={file.id}
                    className={`px-3.5 py-2.5 flex items-start justify-between gap-2 transition-colors ${
                      isSelected ? 'bg-cyan-500/10 border-l-2 border-cyan-400' : 'hover:bg-slate-900/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFileId(file.id);
                        setForgeTarget(file.target);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <FileCode2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="text-xs font-mono font-medium text-slate-100 truncate">
                          {file.name}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                        {spec.board} · {file.origin === 'ai-forge' ? 'AI Forged' : file.origin}
                      </div>
                      <div className="text-[10px] font-mono mt-1">
                        {check.passed ? (
                          <span className="text-emerald-400">SAFE · 0 errors</span>
                        ) : (
                          <span className="text-rose-400">{check.errorCount} safety error(s)</span>
                        )}
                      </div>
                    </button>

                    {file.origin !== 'template' && (
                      <button
                        type="button"
                        onClick={() => onDeleteFile(file.id)}
                        aria-label={`Delete ${file.name}`}
                        className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Center: Monospace Code Editor + Hardware Safety Linter & Build Console */}
          <div className="xl:col-span-5 space-y-4 min-w-0">
            {activeFile && lintReport && (
              <>
                <div className="bg-[#0D111A] border border-slate-800 overflow-hidden">
                  {/* Editor Toolbar */}
                  <div className="px-4 py-2.5 border-b border-slate-800 bg-[#090D15] flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-semibold text-slate-100 truncate">
                        {activeFile.path}
                      </div>
                      <div className="text-[11px] font-mono text-cyan-400">
                        {IDE_TARGET_SPECS[activeFile.target].label}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleSaveToKaliWorkspace()}
                        disabled={savingToKali}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50"
                      >
                        {savingToKali ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                        Save to Kali
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleBuildElfsViaBridge()}
                        disabled={buildingElfs}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                      >
                        {buildingElfs ? <Loader2 className="w-3 h-3 animate-spin" /> : <Hammer className="w-3 h-3" />}
                        Build ELFs
                      </button>
                      <button
                        type="button"
                        onClick={handleLoadErrorIntoAiForge}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                      >
                        <Wrench className="w-3 h-3" />
                        AI Fix Error
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy('active-code', activeFile.content)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-700 text-slate-300 hover:border-cyan-400"
                      >
                        {copiedId === 'active-code' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedId === 'active-code' ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadFile(activeFile.name, activeFile.content)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-700 text-slate-300 hover:border-cyan-400"
                      >
                        <Download className="w-3 h-3" />
                        Export
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onEscalateToAi(
                            `Review and optimize this ${IDE_TARGET_SPECS[activeFile.target].label} file (${activeFile.path}) for my hardware setup:\n\n\`\`\`${activeFile.language}\n${activeFile.content}\n\`\`\``
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                      >
                        <Sparkles className="w-3 h-3" />
                        AI Review
                      </button>
                    </div>
                  </div>

                  {/* Line-Numbered Code Editor */}
                  <div className="flex bg-[#070A11] font-mono text-xs leading-5">
                    <div
                      aria-hidden="true"
                      className="select-none py-3 px-2.5 text-right text-slate-600 bg-[#090D15] border-r border-slate-800/80 min-w-[2.5rem]"
                    >
                      {lineNumbers.map((n) => (
                        <div key={n}>{n}</div>
                      ))}
                    </div>
                    <textarea
                      aria-label={`Code editor for ${activeFile.name}`}
                      value={activeFile.content}
                      onChange={(e) => handleEditorChange(e.target.value)}
                      spellCheck={false}
                      rows={Math.min(24, Math.max(14, lineNumbers.length + 1))}
                      className="w-full p-3 bg-transparent text-slate-100 focus:outline-none resize-y overflow-x-auto whitespace-pre"
                    />
                  </div>
                </div>

                {/* Live Target Safety Linter & Build/Deploy Output */}
                <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      {lintReport.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-rose-400" />
                      )}
                      <span className="text-xs font-semibold text-slate-100">
                        Hardware Safety &amp; Symbol Verifier
                      </span>
                      <span
                        className={`text-[11px] font-mono ${
                          lintReport.passed ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {lintReport.passed
                          ? `PASS (${lintReport.warnCount} warn)`
                          : `${lintReport.errorCount} ERROR(S)`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRunBridgeVerifyForActive()}
                      disabled={runningBridgeVerify}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50"
                    >
                      {runningBridgeVerify ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      Verify via Bridge (:8765)
                    </button>
                  </div>

                  <div className="space-y-2">
                    {lintReport.findings.map((f, i) => (
                      <div
                        key={`${f.rule}-${f.line}-${i}`}
                        className={`p-2.5 border text-xs ${
                          f.severity === 'error'
                            ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                            : f.severity === 'warn'
                              ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        }`}
                      >
                        <div className="font-mono text-[11px] font-semibold">
                          L{f.line} · {f.rule}
                        </div>
                        <div className="mt-0.5">{f.message}</div>
                        <div className="mt-1 text-[11px] opacity-90 font-mono">Fix: {f.fix}</div>
                      </div>
                    ))}
                  </div>

                  {bridgeExecOut && (
                    <pre className="p-2.5 bg-[#070A11] border border-slate-800 text-[11px] font-mono text-cyan-200 overflow-x-auto whitespace-pre-wrap">
                      {bridgeExecOut}
                    </pre>
                  )}

                  <div className="space-y-2 pt-2 border-t border-slate-800 text-xs">
                    <div className="bg-[#070A11] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
                      <code className="font-mono text-[11px] text-cyan-300 overflow-x-auto whitespace-nowrap">
                        {lintReport.compileCommand}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy('compile-cmd', lintReport.compileCommand)}
                        className="text-[11px] font-mono text-slate-400 hover:text-cyan-200 shrink-0"
                      >
                        {copiedId === 'compile-cmd' ? 'Copied' : 'Copy Build'}
                      </button>
                    </div>
                    <div className="bg-[#070A11] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
                      <code className="font-mono text-[11px] text-emerald-300 overflow-x-auto whitespace-nowrap">
                        {lintReport.deployCommand}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy('deploy-cmd', lintReport.deployCommand)}
                        className="text-[11px] font-mono text-slate-400 hover:text-emerald-200 shrink-0"
                      >
                        {copiedId === 'deploy-cmd' ? 'Copied' : 'Copy Deploy'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right: AI Feature Forge (Build Device Firmware OR New Workbench App Features) */}
          <div className="xl:col-span-4 bg-[#0D111A] border border-cyan-500/35 p-4 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
                <Hammer className="w-3.5 h-3.5" />
                AI Feature Forge
              </div>
              <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                Generate Hardware or Workbench Features
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Uses your live hardware knowledge, {skills.length} debug skills, and safety rules to write code for your boards or new plugins for this IDE.
              </p>
            </div>

            {/* Quick Feature Blueprints */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-slate-400">Quick Feature Blueprints:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {FORGE_BLUEPRINTS.map((bp) => (
                  <button
                    key={bp.label}
                    type="button"
                    onClick={() => {
                      setForgeTarget(bp.target);
                      setForgeFilename(bp.filename);
                      setForgePrompt(bp.prompt);
                    }}
                    className="px-2.5 py-1.5 text-left text-[11px] font-mono border border-slate-800 bg-[#070A11] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors"
                  >
                    {bp.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={(e) => void handleForgeFeature(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="forge-target" className="block text-[11px] font-mono text-slate-400 mb-1">
                    Build Target
                  </label>
                  <select
                    id="forge-target"
                    value={forgeTarget}
                    onChange={(e) => {
                      const next = e.target.value as IdeTargetId;
                      setForgeTarget(next);
                      const ext = IDE_TARGET_SPECS[next].extension;
                      setForgeFilename(`custom_${next}${ext}`);
                    }}
                    className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
                  >
                    {TARGET_IDS.map((id) => (
                      <option key={id} value={id}>
                        {IDE_TARGET_SPECS[id].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="forge-filename" className="block text-[11px] font-mono text-slate-400 mb-1">
                    Output Filename
                  </label>
                  <input
                    id="forge-filename"
                    type="text"
                    value={forgeFilename}
                    onChange={(e) => setForgeFilename(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center border border-slate-800 bg-[#070A11] p-0.5">
                  <button
                    type="button"
                    onClick={() => setForgeProvider('web-gemini')}
                    className={`px-2 py-1 text-[11px] font-mono ${
                      forgeProvider === 'web-gemini'
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                        : 'text-slate-400 border border-transparent'
                    }`}
                  >
                    Web Gemini
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgeProvider('local-ollama')}
                    className={`px-2 py-1 text-[11px] font-mono ${
                      forgeProvider === 'local-ollama'
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                        : 'text-slate-400 border border-transparent'
                    }`}
                  >
                    Local Ollama
                  </button>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeActiveAsRef}
                    onChange={(e) => setIncludeActiveAsRef(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  Ref active file
                </label>
              </div>

              {forgeProvider === 'local-ollama' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    aria-label="Ollama URL"
                    value={forgeOllamaUrl}
                    onChange={(e) => setForgeOllamaUrl(e.target.value)}
                    className="px-2 py-1 bg-[#070A11] border border-slate-700 text-[11px] font-mono text-slate-200"
                  />
                  <select
                    aria-label="Ollama model"
                    value={forgeOllamaModel}
                    onChange={(e) => setForgeOllamaModel(e.target.value)}
                    className="px-2 py-1 bg-[#070A11] border border-slate-700 text-[11px] font-mono text-slate-200"
                  >
                    {LOCAL_MODEL_PRESETS.map((p) => (
                      <option key={p.id} value={p.ollamaTag}>
                        {p.ollamaTag}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="forge-prompt" className="block text-[11px] font-mono text-slate-400 mb-1">
                  Describe the New Feature to Build
                </label>
                <textarea
                  id="forge-prompt"
                  rows={4}
                  value={forgePrompt}
                  onChange={(e) => setForgePrompt(e.target.value)}
                  placeholder="e.g., Build a PSoC 5LP v2.2 opcode for automatic I2C pull-up measurement, OR a new React dashboard widget for 67TB thermal monitoring..."
                  className="w-full p-2.5 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={forging}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-mono font-medium bg-cyan-500/20 border border-cyan-400 text-cyan-100 hover:bg-cyan-500/30 transition-colors disabled:opacity-60"
              >
                {forging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {forging ? 'Forging & Safety-Checking Code...' : 'Generate & Load into IDE Editor'}
              </button>
            </form>

            {forgeStatus && (
              <div role="status" className="p-3 bg-emerald-500/10 border border-emerald-500/40 text-xs font-mono text-emerald-200 space-y-2">
                <div>{forgeStatus}</div>
                {forgeNotes && <div className="text-[11px] text-slate-300 whitespace-pre-wrap">{forgeNotes.slice(0, 320)}</div>}
                <button
                  type="button"
                  onClick={() => {
                    const subsystemMap: Record<IdeTargetId, ChangelogEntry['subsystem']> = {
                      lpc1788_elf: 'Firmware',
                      psoc5lp_fw: 'Firmware',
                      ringnet_fw: 'Firmware',
                      bonanza_67tb: '67TB / SDR',
                      esp32_rf_hub: '67TB / SDR',
                      workbench_ui: 'Kali Host',
                      kali_bridge: 'Kali Host',
                    };
                    onAddChangelog({
                      subsystem: subsystemMap[forgeTarget],
                      title: `AI Forged ${forgeFilename}`,
                      summary: forgePrompt.slice(0, 180),
                      artifacts: `${IDE_TARGET_SPECS[forgeTarget].defaultDir}/${forgeFilename}`,
                      status: 'Staged',
                    });
                    setForgeStatus(`Logged "${forgeFilename}" to Change Log.`);
                  }}
                  className="px-2.5 py-1 text-[11px] font-mono border border-emerald-400/50 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25"
                >
                  Log New Feature to Change Log
                </button>
              </div>
            )}

            {forgeError && (
              <div role="alert" className="p-3 bg-rose-500/10 border border-rose-500/40 text-xs font-mono text-rose-200">
                {forgeError}
              </div>
            )}
          </div>
        </section>
      )}

      {/* =====================================================================
          MODE 2: AUTO-DETECT ALL HARDWARE & SOFTWARE FEATURES
         ===================================================================== */}
      {subMode === 'autodetect' && (
        <section className="space-y-5">
          <div className="bg-[#0D111A] border border-slate-800 p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Live Multi-Board Auto-Detection &amp; Self-Verification Engine
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
                Automatically probes your Kali Bridge (<span className="font-mono text-slate-300">127.0.0.1:8765</span>), local GTX 1050 Ollama (<span className="font-mono text-slate-300">:11434</span>), LPC1788 (<span className="font-mono text-slate-300">10.0.0.2</span>), 91-sym ELFs, PSoC 5LP v2.2 self-test, RingNet C50, CaptionCall 67TB (<span className="font-mono text-slate-300">10.0.0.3</span>), TFTP recovery, and Wideband SDR Hub, updating your startup matrix automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleRunAutoDetectAll()}
                disabled={detecting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono bg-emerald-500/20 border border-emerald-400 text-emerald-100 hover:bg-emerald-500/30 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {detecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                {detecting ? 'Probing All Boards...' : 'Run Full Auto-Detect Sweep'}
              </button>
              <button
                type="button"
                onClick={() => downloadFile('autodetect_bench.sh', generateAutoDetectBashScript())}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download autodetect_bench.sh
              </button>
            </div>
          </div>

          {detectSummaryMsg && (
            <div role="status" className="px-4 py-3 bg-cyan-500/10 border border-cyan-500/40 text-xs font-mono text-cyan-200">
              {detectSummaryMsg} · Bridge Status: <span className="uppercase">{localBridgeStatus}</span>
            </div>
          )}

          <div className="bg-[#0D111A] border border-slate-800 divide-y divide-slate-800/80">
            {(detectResults.length > 0
              ? detectResults
              : AUTO_DETECT_PROBES.map((p) => {
                  const existing = features.find((f) => f.id === p.featureId);
                  return {
                    probeId: p.id,
                    featureId: p.featureId,
                    label: p.label,
                    board: p.board,
                    status: existing?.status ?? ('assumed' as FeatureVerificationStatus),
                    detail: existing?.lastNote || 'Click "Run Full Auto-Detect Sweep" to probe live hardware.',
                    autoCorrectCmd: p.verifyCommand,
                    checkedAt: existing?.lastCheckedAt || 'not probed yet',
                  };
                })
            ).map((row) => (
              <div key={row.probeId} className="p-4 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span
                      className={
                        row.status === 'confirmed'
                          ? 'text-emerald-400 font-semibold'
                          : row.status === 'issue'
                            ? 'text-rose-400 font-semibold'
                            : 'text-amber-400 font-semibold'
                      }
                    >
                      [{row.status.toUpperCase()}]
                    </span>
                    <span className="text-cyan-400">{row.board}</span>
                    <span className="text-slate-500">· {row.checkedAt}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-100 mt-0.5">{row.label}</div>
                  <div className="text-xs font-mono text-slate-400 mt-0.5 break-words">{row.detail}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {row.autoCorrectCmd && (
                    <button
                      type="button"
                      onClick={() => handleCopy(`probe-${row.probeId}`, row.autoCorrectCmd!)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono border border-slate-700 bg-[#070A11] text-slate-300 hover:border-cyan-400"
                    >
                      {copiedId === `probe-${row.probeId}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedId === `probe-${row.probeId}` ? 'Copied Cmd' : 'Copy Probe'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onEscalateToAi(
                        `Auto-Detect reported [${row.status.toUpperCase()}] for ${row.label} (${row.board}). Detail: ${row.detail}. Give me the exact auto-correction sequence.`
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Sparkles className="w-3 h-3" />
                    AI Auto-Fix
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          MODE 3: HARDWARE DEBUG SKILLS LIBRARY & LIVE GROUNDED RETRIEVER
         ===================================================================== */}
      {subMode === 'skills' && (
        <section className="space-y-5">
          {/* Live Skill Retriever Bar */}
          <div className="bg-[#0D111A] border border-cyan-500/35 p-5 space-y-4">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-400">
                  <Globe className="w-3.5 h-3.5" />
                  Live Debug Skill Retriever (Google Search Grounded + Local Ollama Offline Mode)
                </div>
                <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                  Retrieve New Hardware Debug Skills On Demand
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomSkillForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400 self-start lg:self-auto whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Manual Skill
              </button>
            </div>

            <form onSubmit={(e) => void handleRetrieveMoreSkills(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-5">
                <input
                  type="text"
                  aria-label="Debug skill topic to retrieve"
                  value={retrieveTopic}
                  onChange={(e) => setRetrieveTopic(e.target.value)}
                  placeholder="e.g., i.MX6DL I2C bus recovery, SX1262 CAD timing, STM8 SWIM unlock, nRF52832 DCDC..."
                  className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="lg:col-span-2">
                <select
                  aria-label="Target board for retrieved skill"
                  value={retrieveBoard}
                  onChange={(e) => setRetrieveBoard(e.target.value as HardwareBoardScope)}
                  className="w-full px-2.5 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
                >
                  {BOARD_SCOPES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <select
                  aria-label="Skill retrieval engine"
                  value={retrieveProvider}
                  onChange={(e) => setRetrieveProvider(e.target.value as 'web-grounded' | 'local-ollama')}
                  className="w-full px-2.5 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
                >
                  <option value="web-grounded">Web Search + Gemini</option>
                  <option value="local-ollama">Local Ollama (Offline)</option>
                </select>
              </div>
              <div className="lg:col-span-3">
                <button
                  type="submit"
                  disabled={retrievingSkill}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono bg-cyan-500/20 border border-cyan-400 text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-60 whitespace-nowrap"
                >
                  {retrievingSkill ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  {retrievingSkill ? 'Retrieving Skill...' : 'Retrieve & Save Skill'}
                </button>
              </div>
            </form>

            {retrieveFeedback && (
              <div role="status" className="px-3 py-2 bg-emerald-500/10 border border-emerald-500/40 text-xs font-mono text-emerald-200">
                {retrieveFeedback}
              </div>
            )}
            {retrieveError && (
              <div role="alert" className="px-3 py-2 bg-rose-500/10 border border-rose-500/40 text-xs font-mono text-rose-200">
                {retrieveError}
              </div>
            )}

            {showCustomSkillForm && (
              <form onSubmit={handleAddCustomSkill} className="p-4 bg-[#070A11] border border-slate-800 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={customSkillTitle}
                    onChange={(e) => setCustomSkillTitle(e.target.value)}
                    placeholder="Skill title (e.g., JTAG Boundary Scan Check)"
                    className="md:col-span-2 px-3 py-1.5 bg-[#0D111A] border border-slate-700 text-xs text-slate-100"
                  />
                  <select
                    value={customSkillBoard}
                    onChange={(e) => setCustomSkillBoard(e.target.value as HardwareBoardScope)}
                    className="px-3 py-1.5 bg-[#0D111A] border border-slate-700 text-xs font-mono text-slate-100"
                  >
                    {BOARD_SCOPES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  value={customSkillSummary}
                  onChange={(e) => setCustomSkillSummary(e.target.value)}
                  placeholder="Diagnostic procedure & root-cause notes..."
                  className="w-full px-3 py-1.5 bg-[#0D111A] border border-slate-700 text-xs text-slate-100"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={customSkillCmd}
                    onChange={(e) => setCustomSkillCmd(e.target.value)}
                    placeholder="Command (e.g., psoc_cli.py --selftest)"
                    className="px-3 py-1.5 bg-[#0D111A] border border-slate-700 text-xs font-mono text-slate-100"
                  />
                  <input
                    type="text"
                    value={customSkillSafety}
                    onChange={(e) => setCustomSkillSafety(e.target.value)}
                    placeholder="Safety gate warning..."
                    className="px-3 py-1.5 bg-[#0D111A] border border-slate-700 text-xs text-slate-100"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomSkillForm(false)}
                    className="px-3 py-1.5 text-xs font-mono text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-mono bg-emerald-500/20 border border-emerald-400 text-emerald-100"
                  >
                    Save Debug Skill
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Filter & Skill Cards */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', ...BOARD_SCOPES] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSkillFilterBoard(b)}
                  className={`px-2.5 py-1 text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
                    skillFilterBoard === b
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                      : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {b === 'ALL' ? `All Skills (${skills.length})` : b}
                </button>
              ))}
            </div>
            <input
              type="text"
              aria-label="Filter debug skills"
              value={skillSearch}
              onChange={(e) => setSkillSearch(e.target.value)}
              placeholder="Search symptoms, chips, commands..."
              className="sm:w-64 px-3 py-1.5 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredSkills.map((skill) => (
              <article
                key={skill.id}
                className="bg-[#0D111A] border border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                        <span className="text-cyan-400">{skill.board}</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-slate-400">{skill.category}</span>
                        <span className="text-slate-600">·</span>
                        <span
                          className={
                            skill.sourceType === 'web-retrieved'
                              ? 'text-emerald-400'
                              : skill.sourceType === 'local-ai'
                                ? 'text-amber-300'
                                : 'text-slate-500'
                          }
                        >
                          {skill.sourceType}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-100 mt-0.5">{skill.title}</h3>
                    </div>

                    {skill.sourceType !== 'built-in' && (
                      <button
                        type="button"
                        onClick={() => onDeleteSkill(skill.id)}
                        aria-label={`Delete skill ${skill.title}`}
                        className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{skill.summary}</p>

                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-400">
                    {skill.steps.map((st, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {st}
                      </li>
                    ))}
                  </ol>

                  {skill.commands.length > 0 && (
                    <div className="space-y-1">
                      {skill.commands.map((cmd, idx) => (
                        <div
                          key={idx}
                          className="px-2.5 py-1.5 bg-[#070A11] border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <code className="text-[11px] font-mono text-cyan-300 overflow-x-auto whitespace-nowrap">
                            {cmd}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(`${skill.id}-cmd-${idx}`, cmd)}
                            className="text-[11px] font-mono text-slate-400 hover:text-cyan-200 shrink-0"
                          >
                            {copiedId === `${skill.id}-cmd-${idx}` ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-2 bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{skill.safetyGate}</span>
                  </div>

                  {skill.sources && skill.sources.length > 0 && (
                    <div className="pt-1 space-y-1">
                      <div className="text-[10px] font-mono text-slate-500">Grounded References:</div>
                      <div className="flex flex-wrap gap-2">
                        {skill.sources.slice(0, 4).map((src, idx) => (
                          <a
                            key={idx}
                            href={src.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {src.title.slice(0, 38)}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAddMemoryFact({
                        scope: skill.board,
                        title: `Skill: ${skill.title.slice(0, 48)}`,
                        detail: `${skill.summary} | Safety: ${skill.safetyGate}`,
                      })
                    }
                    className="px-2.5 py-1 text-[11px] font-mono border border-slate-700 text-slate-300 hover:border-emerald-400 hover:text-emerald-200"
                  >
                    Pin to Hardware Memory
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onEscalateToAi(
                        `Apply this hardware debug skill to my live bench:\nSkill: ${skill.title} (${skill.board})\nProcedure: ${skill.steps.join(' -> ')}\nSafety Gate: ${skill.safetyGate}\nWalk me through verifying this on hardware now.`
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Sparkles className="w-3 h-3" />
                    Run with AI Engineer
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {subMode === 'gdb_vault' && (
        <GdbVaultPanel
          localBridgeUrl={localBridgeUrl}
          localBridgeStatus={localBridgeStatus}
          permissionRules={permissionRules}
          sessionApprovedIds={sessionApprovedIds}
          onApproveSession={onApproveSession}
          onLogAudit={onLogAudit}
          onEscalateToAi={onEscalateToAi}
        />
      )}

      {subMode === 'plugins' && (
        <RuntimePluginPanel
          plugins={runtimePlugins}
          onAddPlugin={onAddPlugin}
          onDeletePlugin={onDeletePlugin}
          permissionRules={permissionRules}
          sessionApprovedIds={sessionApprovedIds}
          onApproveSession={onApproveSession}
          onLogAudit={onLogAudit}
          localBridgeUrl={localBridgeUrl}
          onJumpToForge={() => setSubMode('editor')}
        />
      )}
    </div>
  );
};
