import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { StartupVerifyView } from './components/StartupVerifyView';
import { HardwareIdeView } from './components/HardwareIdeView';
import { AiEngineerView } from './components/AiEngineerView';
import { ConnectCliView } from './components/ConnectCliView';
import { HardwareSuiteView } from './components/HardwareSuiteView';
import { PermissionsHubView } from './components/PermissionsHubView';
import { ManualsDrawer } from './components/ManualsDrawer';
import { SYSTEM_META } from './data/benchData';
import {
  ChangelogEntry,
  FeatureVerificationStatus,
  HardwareBoardScope,
  INITIAL_CHANGELOG,
  INITIAL_MEMORY_FACTS,
  INITIAL_STARTUP_FEATURES,
  KALI_HOST_PROFILE,
  MemoryFact,
  StartupFeatureCheck,
} from './data/kaliEngineerData';
import {
  DebugSkill,
  INITIAL_DEBUG_SKILLS,
  INITIAL_IDE_FILES,
  IdeWorkspaceFile,
} from './utils/hardwareIdeEngine';
import {
  INITIAL_RUNTIME_PLUGINS,
  RuntimePluginSpec,
} from './utils/advancedBenchEngine';
import {
  DECISION_PATTERN_PRESETS,
  INITIAL_PERMISSION_RULES,
  PermissionAuditEntry,
  PermissionPolicyLevel,
  PermissionRule,
  applyDecisionPatternPreset,
  applyPermissionPatch,
} from './utils/permissionsEngine';

type ActiveView = 'verify' | 'ide' | 'ai' | 'connect' | 'hardware' | 'permissions';

const NAV_ITEMS: Array<{ id: ActiveView; label: string }> = [
  { id: 'verify', label: 'Verify & Host' },
  { id: 'ide', label: 'Hardware IDE' },
  { id: 'ai', label: 'AI Engineer' },
  { id: 'connect', label: 'Connect & CLI' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'permissions', label: 'Permissions & Log' },
];

const STORAGE_KEYS = {
  features: 'kali_lpc5lp_features_v1',
  memory: 'kali_lpc5lp_memory_v1',
  changelog: 'kali_lpc5lp_changelog_v1',
  ideFiles: 'kali_lpc5lp_ide_files_v1',
  skills: 'kali_lpc5lp_debug_skills_v1',
  permissions: 'kali_lpc5lp_permissions_v1',
  patternName: 'kali_lpc5lp_pattern_name_v1',
  permAudit: 'kali_lpc5lp_perm_audit_v1',
  plugins: 'kali_lpc5lp_plugins_v1',
};

const LOCAL_BRIDGE_URL = 'http://127.0.0.1:8765';

function loadStoredArray<T extends { id: string }>(key: string, fallback: T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return fallback;
    const existing = parsed as T[];
    const seen = new Set(existing.map((item) => item.id));
    const missingDefaults = fallback.filter((item) => !seen.has(item.id));
    return missingDefaults.length > 0 ? [...existing, ...missingDefaults] : existing;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('verify');
  const [manualsOpen, setManualsOpen] = useState(false);

  // Persistent Hardware State & Memory
  const [features, setFeatures] = useState<StartupFeatureCheck[]>(() =>
    loadStoredArray<StartupFeatureCheck>(STORAGE_KEYS.features, INITIAL_STARTUP_FEATURES)
  );
  const [memoryFacts, setMemoryFacts] = useState<MemoryFact[]>(() =>
    loadStoredArray<MemoryFact>(STORAGE_KEYS.memory, INITIAL_MEMORY_FACTS)
  );
  const [changelog, setChangelog] = useState<ChangelogEntry[]>(() =>
    loadStoredArray<ChangelogEntry>(STORAGE_KEYS.changelog, INITIAL_CHANGELOG)
  );
  const [ideFiles, setIdeFiles] = useState<IdeWorkspaceFile[]>(() =>
    loadStoredArray<IdeWorkspaceFile>(STORAGE_KEYS.ideFiles, INITIAL_IDE_FILES)
  );
  const [debugSkills, setDebugSkills] = useState<DebugSkill[]>(() =>
    loadStoredArray<DebugSkill>(STORAGE_KEYS.skills, INITIAL_DEBUG_SKILLS)
  );
  const [permissionRules, setPermissionRules] = useState<PermissionRule[]>(() =>
    loadStoredArray<PermissionRule>(STORAGE_KEYS.permissions, INITIAL_PERMISSION_RULES)
  );
  const [activePatternName, setActivePatternName] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.patternName) || 'Balanced Co-Pilot (Recommended)';
    } catch {
      return 'Balanced Co-Pilot (Recommended)';
    }
  });
  const [permissionAudit, setPermissionAudit] = useState<PermissionAuditEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.permAudit);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as PermissionAuditEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [runtimePlugins, setRuntimePlugins] = useState<RuntimePluginSpec[]>(() =>
    loadStoredArray<RuntimePluginSpec>(STORAGE_KEYS.plugins, INITIAL_RUNTIME_PLUGINS)
  );
  // Session-scoped approvals (intentionally cleared on page reload)
  const [sessionApprovedIds, setSessionApprovedIds] = useState<string[]>([]);

  // Cross-tab escalation & Kali Local Bridge state
  const [prefilledAiPrompt, setPrefilledAiPrompt] = useState<string | null>(null);
  const [localBridgeStatus, setLocalBridgeStatus] = useState<'unknown' | 'connected' | 'offline'>('unknown');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.features, JSON.stringify(features));
    } catch {
      // Ignore storage quota errors
    }
  }, [features]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.memory, JSON.stringify(memoryFacts));
    } catch {
      // Ignore storage quota errors
    }
  }, [memoryFacts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.changelog, JSON.stringify(changelog));
    } catch {
      // Ignore storage quota errors
    }
  }, [changelog]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ideFiles, JSON.stringify(ideFiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [ideFiles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.skills, JSON.stringify(debugSkills));
    } catch {
      // Ignore storage quota errors
    }
  }, [debugSkills]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.permissions, JSON.stringify(permissionRules));
    } catch {
      // Ignore storage quota errors
    }
  }, [permissionRules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.patternName, activePatternName);
    } catch {
      // Ignore storage quota errors
    }
  }, [activePatternName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.permAudit, JSON.stringify(permissionAudit.slice(0, 100)));
    } catch {
      // Ignore storage quota errors
    }
  }, [permissionAudit]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.plugins, JSON.stringify(runtimePlugins));
    } catch {
      // Ignore storage quota errors
    }
  }, [runtimePlugins]);

  const handleTestLocalBridge = useCallback(async () => {
    try {
      const res = await fetch(`${LOCAL_BRIDGE_URL}/health`);
      if (res.ok) {
        setLocalBridgeStatus('connected');
        setFeatures((prev) =>
          prev.map((f) =>
            f.id === 'kali-local-bridge'
              ? {
                  ...f,
                  status: 'confirmed',
                  lastCheckedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  lastNote: 'Live handshake succeeded on http://127.0.0.1:8765/health',
                }
              : f
          )
        );
        return;
      }
      setLocalBridgeStatus('offline');
    } catch {
      setLocalBridgeStatus('offline');
    }
  }, []);

  const handleSetFeatureStatus = useCallback(
    (id: string, status: FeatureVerificationStatus, note?: string) => {
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setFeatures((prev) =>
        prev.map((f) =>
          f.id === id
            ? {
                ...f,
                status,
                lastCheckedAt: stamp,
                lastNote: note ?? f.lastNote,
              }
            : f
        )
      );
    },
    []
  );

  const handleAddFeature = useCallback((feature: Omit<StartupFeatureCheck, 'id' | 'initialStatus'>) => {
    const id = `custom-${Date.now()}`;
    setFeatures((prev) => [
      {
        ...feature,
        id,
        initialStatus: feature.status,
        lastCheckedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
  }, []);

  const handleResetDefaults = useCallback(() => {
    setFeatures(INITIAL_STARTUP_FEATURES);
  }, []);

  const handleAddMemoryFact = useCallback(
    (fact: { scope: HardwareBoardScope; title: string; detail: string }) => {
      const entry: MemoryFact = {
        id: `mem-${Date.now()}`,
        scope: fact.scope,
        title: fact.title,
        detail: fact.detail,
        pinned: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setMemoryFacts((prev) => [entry, ...prev]);
    },
    []
  );

  const handleTogglePinMemory = useCallback((id: string) => {
    setMemoryFacts((prev) => prev.map((m) => (m.id === id ? { ...m, pinned: !m.pinned } : m)));
  }, []);

  const handleDeleteMemory = useCallback((id: string) => {
    setMemoryFacts((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleAddChangelog = useCallback((entry: Omit<ChangelogEntry, 'id' | 'date'>) => {
    const created: ChangelogEntry = {
      ...entry,
      id: `chg-custom-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
    };
    setChangelog((prev) => [created, ...prev]);
  }, []);

  const handleDeleteChangelog = useCallback((id: string) => {
    setChangelog((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const handleSaveIdeFile = useCallback((updated: IdeWorkspaceFile) => {
    setIdeFiles((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
  }, []);

  const handleCreateIdeFile = useCallback((created: IdeWorkspaceFile) => {
    setIdeFiles((prev) => [created, ...prev]);
  }, []);

  const handleDeleteIdeFile = useCallback((id: string) => {
    setIdeFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleAddDebugSkill = useCallback((skill: DebugSkill) => {
    setDebugSkills((prev) => [skill, ...prev.filter((s) => s.id !== skill.id)]);
  }, []);

  const handleDeleteDebugSkill = useCallback((id: string) => {
    setDebugSkills((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleLogAudit = useCallback(
    (entry: Omit<PermissionAuditEntry, 'id' | 'timestamp'>) => {
      const created: PermissionAuditEntry = {
        ...entry,
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      };
      setPermissionAudit((prev) => [created, ...prev.slice(0, 99)]);
    },
    []
  );

  const handleSetRulePolicy = useCallback(
    (ruleId: string, policy: PermissionPolicyLevel) => {
      setPermissionRules((prev) => applyPermissionPatch(prev, { [ruleId]: policy }).updated);
      setActivePatternName('Custom Co-Designed Pattern');
      handleLogAudit({
        ruleId,
        ruleTitle: INITIAL_PERMISSION_RULES.find((r) => r.id === ruleId)?.title || ruleId,
        actor: 'Operator',
        outcome: policy === 'hard_deny' ? 'blocked' : 'allowed',
        note: `Updated permission policy to ${policy}`,
      });
    },
    [handleLogAudit]
  );

  const handleApplyPermissionPreset = useCallback(
    (presetId: string) => {
      const preset = DECISION_PATTERN_PRESETS.find((p) => p.id === presetId);
      setPermissionRules((prev) => applyDecisionPatternPreset(prev, presetId));
      if (preset) {
        setActivePatternName(preset.name);
        handleLogAudit({
          ruleId: preset.id,
          ruleTitle: preset.name,
          actor: 'Operator',
          outcome: 'allowed',
          note: `Applied baseline decision pattern "${preset.name}"`,
        });
      }
    },
    [handleLogAudit]
  );

  const handleApplyPermissionOverrides = useCallback(
    (
      patternName: string,
      overrides: Partial<Record<string, PermissionPolicyLevel>>,
      note: string
    ) => {
      setPermissionRules((prev) => applyPermissionPatch(prev, overrides).updated);
      setActivePatternName(patternName);
      handleLogAudit({
        ruleId: 'co-design-pattern',
        ruleTitle: patternName,
        actor: 'AI Engineer',
        outcome: 'allowed',
        note,
      });
    },
    [handleLogAudit]
  );

  const handleApproveSession = useCallback((ruleId: string) => {
    setSessionApprovedIds((prev) => (prev.includes(ruleId) ? prev : [...prev, ruleId]));
  }, []);

  const handleClearSessionApprovals = useCallback(() => {
    setSessionApprovedIds([]);
    handleLogAudit({
      ruleId: 'session-reset',
      ruleTitle: 'Session Approvals Cleared',
      actor: 'Operator',
      outcome: 'allowed',
      note: 'Cleared all temporary session-scoped approvals.',
    });
  }, [handleLogAudit]);

  const handleAddRuntimePlugin = useCallback((plugin: RuntimePluginSpec) => {
    setRuntimePlugins((prev) => [plugin, ...prev.filter((p) => p.id !== plugin.id)]);
  }, []);

  const handleDeleteRuntimePlugin = useCallback((id: string) => {
    setRuntimePlugins((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleExportSnapshot = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      host: KALI_HOST_PROFILE.model,
      features,
      memoryFacts,
      changelog,
      ideFiles,
      debugSkills,
      permissionRules,
      activePatternName,
      runtimePlugins,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kali-lpc5lp-memory-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [features, memoryFacts, changelog, ideFiles, debugSkills, permissionRules, activePatternName, runtimePlugins]);

  const handleImportSnapshot = useCallback((jsonText: string): { ok: boolean; message: string } => {
    try {
      const data = JSON.parse(jsonText) as {
        features?: StartupFeatureCheck[];
        memoryFacts?: MemoryFact[];
        changelog?: ChangelogEntry[];
        ideFiles?: IdeWorkspaceFile[];
        debugSkills?: DebugSkill[];
        permissionRules?: PermissionRule[];
        activePatternName?: string;
        runtimePlugins?: RuntimePluginSpec[];
      };
      let updated = 0;
      if (Array.isArray(data.features) && data.features.length > 0) {
        setFeatures(data.features);
        updated += 1;
      }
      if (Array.isArray(data.memoryFacts) && data.memoryFacts.length > 0) {
        setMemoryFacts(data.memoryFacts);
        updated += 1;
      }
      if (Array.isArray(data.changelog) && data.changelog.length > 0) {
        setChangelog(data.changelog);
        updated += 1;
      }
      if (Array.isArray(data.ideFiles) && data.ideFiles.length > 0) {
        setIdeFiles(data.ideFiles);
        updated += 1;
      }
      if (Array.isArray(data.debugSkills) && data.debugSkills.length > 0) {
        setDebugSkills(data.debugSkills);
        updated += 1;
      }
      if (Array.isArray(data.permissionRules) && data.permissionRules.length > 0) {
        setPermissionRules(data.permissionRules);
        updated += 1;
      }
      if (typeof data.activePatternName === 'string' && data.activePatternName.trim()) {
        setActivePatternName(data.activePatternName.trim());
      }
      if (Array.isArray(data.runtimePlugins) && data.runtimePlugins.length > 0) {
        setRuntimePlugins(data.runtimePlugins);
        updated += 1;
      }
      if (updated === 0) {
        return {
          ok: false,
          message: 'JSON file did not contain valid workbench memory arrays.',
        };
      }
      return { ok: true, message: `Imported hardware memory snapshot successfully (${updated} sections restored).` };
    } catch {
      return { ok: false, message: 'Invalid JSON file. Export a fresh snapshot first.' };
    }
  }, []);

  const handleEscalateToAi = useCallback((prompt: string) => {
    setPrefilledAiPrompt(prompt);
    setActiveView('ai');
  }, []);

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#07090E]/95 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 md:py-0 md:h-14 flex flex-wrap md:flex-nowrap items-center justify-between gap-y-2 md:gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('verify')}
            className="order-1 text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-cyan-300 transition-colors"
          >
            LPC5LP Bench
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary sections"
            className="order-3 w-full md:order-2 md:w-auto border-t border-slate-800/70 pt-2 md:border-t-0 md:pt-0 flex items-center gap-3 sm:gap-5 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-cyan-400 text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={() => setManualsOpen(true)}
            className="order-2 md:order-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Manuals
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeView === 'verify' && (
          <StartupVerifyView
            features={features}
            onSetFeatureStatus={handleSetFeatureStatus}
            onAddFeature={handleAddFeature}
            onResetDefaults={handleResetDefaults}
            onExportSnapshot={handleExportSnapshot}
            onImportSnapshot={handleImportSnapshot}
            onEscalateToAi={handleEscalateToAi}
            localBridgeUrl={LOCAL_BRIDGE_URL}
            localBridgeStatus={localBridgeStatus}
            onTestLocalBridge={handleTestLocalBridge}
          />
        )}

        {activeView === 'ide' && (
          <HardwareIdeView
            files={ideFiles}
            onSaveFile={handleSaveIdeFile}
            onCreateFile={handleCreateIdeFile}
            onDeleteFile={handleDeleteIdeFile}
            skills={debugSkills}
            onAddSkill={handleAddDebugSkill}
            onDeleteSkill={handleDeleteDebugSkill}
            features={features}
            memoryFacts={memoryFacts}
            onSetFeatureStatus={handleSetFeatureStatus}
            onAddChangelog={handleAddChangelog}
            onAddMemoryFact={handleAddMemoryFact}
            onEscalateToAi={handleEscalateToAi}
            localBridgeUrl={LOCAL_BRIDGE_URL}
            localBridgeStatus={localBridgeStatus}
            onTestLocalBridge={handleTestLocalBridge}
            permissionRules={permissionRules}
            sessionApprovedIds={sessionApprovedIds}
            onApproveSession={handleApproveSession}
            onLogAudit={handleLogAudit}
            runtimePlugins={runtimePlugins}
            onAddPlugin={handleAddRuntimePlugin}
            onDeletePlugin={handleDeleteRuntimePlugin}
          />
        )}

        {activeView === 'ai' && (
          <AiEngineerView
            features={features}
            memoryFacts={memoryFacts}
            changelog={changelog}
            debugSkills={debugSkills}
            onAddMemoryFact={handleAddMemoryFact}
            onTogglePinMemory={handleTogglePinMemory}
            onDeleteMemory={handleDeleteMemory}
            prefilledPrompt={prefilledAiPrompt}
            onConsumePrefilledPrompt={() => setPrefilledAiPrompt(null)}
            permissionRules={permissionRules}
            sessionApprovedIds={sessionApprovedIds}
            onApproveSession={handleApproveSession}
            onLogAudit={handleLogAudit}
            localBridgeUrl={LOCAL_BRIDGE_URL}
            onAddDebugSkill={handleAddDebugSkill}
            onAddRuntimePlugin={handleAddRuntimePlugin}
            onAddChangelog={handleAddChangelog}
            onOpenPermissions={() => setActiveView('permissions')}
          />
        )}

        {activeView === 'connect' && (
          <ConnectCliView
            features={features}
            memoryFacts={memoryFacts}
            localBridgeUrl={LOCAL_BRIDGE_URL}
            localBridgeStatus={localBridgeStatus}
            onTestLocalBridge={handleTestLocalBridge}
            onSetFeatureStatus={handleSetFeatureStatus}
            onAddMemoryFact={handleAddMemoryFact}
            onEscalateToAi={handleEscalateToAi}
          />
        )}

        {activeView === 'hardware' && (
          <HardwareSuiteView
            localBridgeUrl={LOCAL_BRIDGE_URL}
            localBridgeStatus={localBridgeStatus}
            onJumpToCli={() => setActiveView('connect')}
            onEscalateToAi={handleEscalateToAi}
            onAddMemoryFact={handleAddMemoryFact}
          />
        )}

        {activeView === 'permissions' && (
          <PermissionsHubView
            rules={permissionRules}
            activePatternName={activePatternName}
            sessionApprovedIds={sessionApprovedIds}
            auditLog={permissionAudit}
            onSetRulePolicy={handleSetRulePolicy}
            onApplyPreset={handleApplyPermissionPreset}
            onApplyOverrides={handleApplyPermissionOverrides}
            onClearSessionApprovals={handleClearSessionApprovals}
            onLogAudit={handleLogAudit}
            changelog={changelog}
            onAddChangelog={handleAddChangelog}
            onDeleteChangelog={handleDeleteChangelog}
            onEscalateToAi={handleEscalateToAi}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#07090E]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs font-mono text-slate-500">
          <div className="truncate">
            Kali HP 15-cx0058wm (8 GB / GTX 1050 4 GB) · LPC {SYSTEM_META.boardIp} · 67TB {SYSTEM_META.bonanzaIp} · SDR :8090
          </div>
          <button
            type="button"
            onClick={() => setManualsOpen(true)}
            className="self-start sm:self-auto text-slate-400 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            Download .md Manuals ({SYSTEM_META.lastUpdated})
          </button>
        </div>
      </footer>

      <ManualsDrawer open={manualsOpen} onClose={() => setManualsOpen(false)} />
    </div>
  );
}
