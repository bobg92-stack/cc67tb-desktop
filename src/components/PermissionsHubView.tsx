import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Lock,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Loader2,
  History,
} from 'lucide-react';
import { ChangelogEntry } from '../data/kaliEngineerData';
import { ChangelogView } from './ChangelogView';
import {
  DECISION_PATTERN_PRESETS,
  PERMISSION_LEVEL_META,
  PermissionAuditEntry,
  PermissionDomain,
  PermissionPolicyLevel,
  PermissionRule,
  evaluatePermission,
  summarizePermissionPolicy,
} from '../utils/permissionsEngine';

type HubMode = 'codesign' | 'full_menu' | 'changelog';

interface PermissionsHubViewProps {
  rules: PermissionRule[];
  activePatternName: string;
  sessionApprovedIds: string[];
  auditLog: PermissionAuditEntry[];
  onSetRulePolicy: (ruleId: string, policy: PermissionPolicyLevel) => void;
  onApplyPreset: (presetId: string) => void;
  onApplyOverrides: (
    patternName: string,
    overrides: Partial<Record<string, PermissionPolicyLevel>>,
    note: string
  ) => void;
  onClearSessionApprovals: () => void;
  onLogAudit: (entry: Omit<PermissionAuditEntry, 'id' | 'timestamp'>) => void;
  changelog: ChangelogEntry[];
  onAddChangelog: (entry: Omit<ChangelogEntry, 'id' | 'date'>) => void;
  onDeleteChangelog: (id: string) => void;
  onEscalateToAi: (prompt: string) => void;
}

const DOMAINS: PermissionDomain[] = [
  'App & Stock Evolution',
  'IDE & Local Workspace',
  'Hardware Flash & Boot',
  'Power, Analog & RF Rails',
  'Debug, GDB & Telemetry',
  'Web & AI Retrieval',
];

const POLICY_LEVELS: PermissionPolicyLevel[] = [
  'auto_allow',
  'ask_session',
  'require_confirm',
  'hard_deny',
];

export const PermissionsHubView: React.FC<PermissionsHubViewProps> = ({
  rules,
  activePatternName,
  sessionApprovedIds,
  auditLog,
  onSetRulePolicy,
  onApplyPreset,
  onApplyOverrides,
  onClearSessionApprovals,
  onLogAudit,
  changelog,
  onAddChangelog,
  onDeleteChangelog,
  onEscalateToAi,
}) => {
  const [mode, setMode] = useState<HubMode>('codesign');
  const [domainFilter, setDomainFilter] = useState<PermissionDomain | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Co-Design Advisor state
  const [coDesignGoal, setCoDesignGoal] = useState('');
  const [advising, setAdvising] = useState(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);
  const [advisorProposal, setAdvisorProposal] = useState<{
    patternName: string;
    summary: string;
    questionsToReview: string[];
    recommendedOverrides: Record<string, PermissionPolicyLevel>;
  } | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  // Simulator state
  const [simRuleId, setSimRuleId] = useState<string>('perm-ide-deploy-elf');

  const stats = useMemo(() => summarizePermissionPolicy(rules), [rules]);
  const simResult = useMemo(
    () => evaluatePermission(rules, simRuleId, sessionApprovedIds),
    [rules, simRuleId, sessionApprovedIds]
  );

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter((r) => {
      if (domainFilter !== 'ALL' && r.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.hardwareScope.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
      );
    });
  }, [rules, domainFilter, searchQuery]);

  const handleAskAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (coDesignGoal.trim().length < 4) {
      setAdvisorError('Describe how you want the AI Engineer and permissions to work together.');
      return;
    }
    setAdvising(true);
    setAdvisorError(null);
    setAppliedBanner(null);

    try {
      const res = await fetch('/api/ai/permissions/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userGoals: coDesignGoal.trim(),
          currentPolicyDigest: stats.promptDigest,
        }),
      });
      const data = (await res.json()) as {
        advice?: {
          patternName: string;
          summary: string;
          questionsToReview: string[];
          recommendedOverrides: Record<string, PermissionPolicyLevel>;
        };
        error?: string;
      };
      if (!res.ok || !data.advice) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setAdvisorProposal(data.advice);
    } catch (err: unknown) {
      setAdvisorError(err instanceof Error ? err.message : 'Advisor request failed');
    } finally {
      setAdvising(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
            Active Pattern: {activePatternName}
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100 mt-1">
            Permissions Governance, AI Decision Pattern &amp; Change Log
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Co-design how the AI Engineer collaborates with you across app evolution, Kali workspace builds, and live hardware safety gates—plus full granular per-capability controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
          <span className="px-2.5 py-1 border border-emerald-500/35 bg-emerald-500/10 text-emerald-300">
            AUTO: {stats.autoAllow}
          </span>
          <span className="px-2.5 py-1 border border-cyan-500/35 bg-cyan-500/10 text-cyan-300">
            SESSION: {stats.askSession}
          </span>
          <span className="px-2.5 py-1 border border-amber-500/35 bg-amber-500/10 text-amber-300">
            CONFIRM: {stats.requireConfirm}
          </span>
          <span className="px-2.5 py-1 border border-rose-500/35 bg-rose-500/10 text-rose-300">
            LOCKED/DENY: {stats.hardDeny}
          </span>
        </div>
      </section>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('codesign')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border transition-colors ${
              mode === 'codesign'
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Decision Pattern Workshop
          </button>
          <button
            type="button"
            onClick={() => setMode('full_menu')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border transition-colors ${
              mode === 'full_menu'
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Full Permissions Menu ({rules.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('changelog')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border transition-colors ${
              mode === 'changelog'
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Change Log ({changelog.length})
          </button>
        </div>

        {sessionApprovedIds.length > 0 && (
          <button
            type="button"
            onClick={onClearSessionApprovals}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 bg-[#0D111A] text-slate-300 hover:border-amber-400"
          >
            <RefreshCw className="w-3 h-3" />
            Clear {sessionApprovedIds.length} Session Approval(s)
          </button>
        )}
      </div>

      {appliedBanner && (
        <div
          role="status"
          className="px-4 py-3 border border-emerald-500/40 bg-emerald-500/10 text-xs font-mono text-emerald-200 flex items-center justify-between gap-2"
        >
          <span>{appliedBanner}</span>
          <button
            type="button"
            onClick={() => setAppliedBanner(null)}
            className="text-emerald-300 hover:text-emerald-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ===================================================================
          MODE 1: AI ENGINEER CO-DESIGN DECISION PATTERN WORKSHOP
         =================================================================== */}
      {mode === 'codesign' && (
        <div className="space-y-6">
          {/* Interactive Co-Design Session with AI Engineer */}
          <section className="bg-[#0D111A] border border-slate-800 p-5 space-y-4">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="text-[11px] font-mono text-cyan-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Collaborative Engineer Permission Co-Design
                </div>
                <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                  Define Your Decision Pattern Together with the AI Engineer
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-3xl">
                  Tell the AI Engineer how much autonomy you want across stock app upgrades, Kali workspace builds, GDB debugging, and hardware flashing. It will review all 18 rules with you, explain trade-offs, and propose an exact rule set you can inspect before applying.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onEscalateToAi(
                    `Let's walk through my current Permission Decision Pattern ("${activePatternName}") together and decide which capabilities should be Auto-Allow, Ask Once/Session, Confirm Every Time, or Hard Deny:\n\n${stats.promptDigest}`
                  )
                }
                className="px-3 py-2 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap shrink-0 self-start"
              >
                Open Full Chat Discussion
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
              {[
                'Let AI auto-enhance stock app skills, compile ELFs, and write workspace code automatically, ask once per session for GDB & LoRa TX, and always confirm before flashing any MCU or unmuting 67TB.',
                'Keep everything strict confirm-every-time except read-only probes, compiler lint checks, and grounded web skill retrieval.',
                'Maximize automation for Kali software & self-healing recovery commands, but keep all hardware flash & RF transmissions guarded.',
              ].map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCoDesignGoal(sample)}
                  className="px-2.5 py-1 border border-slate-800 bg-[#070A11] text-slate-400 hover:text-cyan-200 hover:border-slate-600 text-left truncate max-w-[410px]"
                >
                  {sample}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void handleAskAdvisor(e)} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Describe your preferred AI permission decision pattern"
                value={coDesignGoal}
                onChange={(e) => setCoDesignGoal(e.target.value)}
                placeholder="Describe what the AI Engineer should auto-run vs. ask once vs. always confirm..."
                className="flex-1 px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={advising}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {advising ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {advising ? 'Drafting Pattern...' : 'Co-Design Pattern with AI'}
              </button>
            </form>

            {advisorError && (
              <div role="alert" className="p-3 border border-rose-500/40 bg-rose-500/10 text-xs font-mono text-rose-200">
                {advisorError}
              </div>
            )}

            {advisorProposal && (
              <div className="border border-cyan-500/40 bg-[#070A11] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <div className="font-mono text-[11px] text-cyan-400">Proposed Co-Designed Decision Pattern</div>
                    <h3 className="text-sm font-semibold text-slate-100">{advisorProposal.patternName}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyOverrides(
                        advisorProposal.patternName,
                        advisorProposal.recommendedOverrides,
                        `Applied AI co-designed Decision Pattern "${advisorProposal.patternName}".`
                      );
                      setAppliedBanner(
                        `Applied Decision Pattern "${advisorProposal.patternName}" (${Object.keys(advisorProposal.recommendedOverrides).length} rule updates; locked safety invariants preserved).`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve &amp; Apply Pattern
                  </button>
                </div>

                <p className="text-slate-300 leading-relaxed">{advisorProposal.summary}</p>

                {Object.keys(advisorProposal.recommendedOverrides).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {Object.entries(advisorProposal.recommendedOverrides).map(([ruleId, level]) => {
                      const existing = rules.find((r) => r.id === ruleId);
                      return (
                        <div key={ruleId} className="p-2 border border-slate-800 bg-[#0D111A] flex items-center justify-between gap-2 font-mono text-[11px]">
                          <span className="text-slate-300 truncate">{existing?.title || ruleId}</span>
                          <span className="text-cyan-300 shrink-0">
                            {existing ? PERMISSION_LEVEL_META[existing.policy].shortLabel : '?'} &rarr;{' '}
                            {PERMISSION_LEVEL_META[level].shortLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {advisorProposal.questionsToReview.length > 0 && (
                  <div className="pt-2 border-t border-slate-800 space-y-1">
                    <div className="font-mono text-[11px] text-amber-300">Questions to review together before locking in:</div>
                    <ul className="list-disc list-inside text-slate-300 space-y-0.5">
                      {advisorProposal.questionsToReview.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 4 Baseline Decision Pattern Presets */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Baseline Decision Pattern Templates (One-Click Apply)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DECISION_PATTERN_PRESETS.map((preset) => {
                const isActive = activePatternName === preset.name;
                return (
                  <article
                    key={preset.id}
                    className={`bg-[#0D111A] border p-4 flex flex-col justify-between gap-3 ${
                      isActive ? 'border-cyan-400' : 'border-slate-800'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-100">{preset.name}</h3>
                        {isActive && (
                          <span className="text-[11px] font-mono text-cyan-300">ACTIVE</span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-cyan-400">{preset.tagline}</div>
                      <p className="text-xs text-slate-300 leading-relaxed">{preset.summary}</p>
                      <div className="text-[11px] text-slate-400 pt-1">
                        <span className="font-mono text-slate-300">Best for:</span> {preset.idealFor}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => setMode('full_menu')}
                        className="text-[11px] font-mono text-slate-400 hover:text-cyan-300"
                      >
                        Inspect 18 Rules &rarr;
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyPreset(preset.id);
                          setAppliedBanner(`Switched Decision Pattern to "${preset.name}".`);
                        }}
                        className="px-3 py-1.5 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                      >
                        Apply Pattern
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================
          MODE 2: FULL GRANULAR PERMISSIONS MENU + SIMULATOR + AUDIT LOG
         =================================================================== */}
      {mode === 'full_menu' && (
        <div className="space-y-6">
          {/* Domain Filter + Live Permission Gate Simulator */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  Filter Granular Capabilities
                </h2>
                <input
                  type="text"
                  aria-label="Search permission capabilities"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search rule, board, flash, GDB..."
                  className="px-2.5 py-1 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100 placeholder:text-slate-500 w-56"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setDomainFilter('ALL')}
                  className={`px-2.5 py-1 text-[11px] font-mono border ${
                    domainFilter === 'ALL'
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#070A11] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All Domains ({rules.length})
                </button>
                {DOMAINS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDomainFilter(d)}
                    className={`px-2.5 py-1 text-[11px] font-mono border ${
                      domainFilter === d
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#070A11] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Policy Gate Simulator */}
            <div className="lg:col-span-5 bg-[#0D111A] border border-slate-800 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-100">Live Permission Gate Tester</div>
              <select
                aria-label="Test permission rule"
                value={simRuleId}
                onChange={(e) => setSimRuleId(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
              >
                {rules.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
              <div
                className={`p-2.5 border text-xs font-mono ${
                  simResult.hardBlocked
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                    : simResult.allowedImmediately
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                }`}
              >
                <div className="font-semibold">
                  Decision:{' '}
                  {simResult.hardBlocked
                    ? 'HARD BLOCKED'
                    : simResult.allowedImmediately
                      ? 'ALLOWED IMMEDIATELY'
                      : 'PAUSE FOR OPERATOR APPROVAL'}
                </div>
                <div className="text-[11px] mt-1 opacity-90">{simResult.reason}</div>
              </div>
            </div>
          </section>

          {/* Complete 18-Rule Permissions Table */}
          <section className="bg-[#0D111A] border border-slate-800 divide-y divide-slate-800/80">
            {filteredRules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="text-cyan-400">{rule.domain}</span>
                    <span className="text-slate-600">·</span>
                    <span
                      className={
                        rule.risk === 'Critical'
                          ? 'text-rose-400 font-semibold'
                          : rule.risk === 'High'
                            ? 'text-amber-300 font-semibold'
                            : rule.risk === 'Medium'
                              ? 'text-cyan-300'
                              : 'text-emerald-400'
                      }
                    >
                      Risk: {rule.risk}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400">{rule.hardwareScope}</span>
                    {rule.safetyLocked && (
                      <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
                        <Lock className="w-3 h-3" />
                        Hardware Safety Lock
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-slate-100">{rule.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{rule.description}</p>
                  <div className="text-[11px] text-slate-500">
                    <span className="font-mono text-slate-400">Rationale:</span> {rule.rationale}
                  </div>
                </div>

                {/* 4-Way Policy Selector */}
                <div className="flex flex-wrap items-center gap-1 shrink-0">
                  {POLICY_LEVELS.map((lvl) => {
                    const active = rule.policy === lvl;
                    const disabled = Boolean(rule.safetyLocked && lvl !== 'hard_deny');
                    return (
                      <button
                        key={lvl}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          onSetRulePolicy(rule.id, lvl);
                          onLogAudit({
                            ruleId: rule.id,
                            ruleTitle: rule.title,
                            actor: 'Operator',
                            outcome: lvl === 'hard_deny' ? 'blocked' : 'allowed',
                            note: `Policy changed to ${PERMISSION_LEVEL_META[lvl].label}`,
                          });
                        }}
                        title={PERMISSION_LEVEL_META[lvl].description}
                        className={`px-2.5 py-1.5 text-[11px] font-mono border transition-colors ${
                          active
                            ? lvl === 'auto_allow'
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                              : lvl === 'ask_session'
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                                : lvl === 'require_confirm'
                                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                  : 'border-rose-400 bg-rose-500/20 text-rose-100'
                            : 'border-slate-800 bg-[#070A11] text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed'
                        }`}
                      >
                        {PERMISSION_LEVEL_META[lvl].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          {/* Permission Decision Audit Log */}
          <section className="bg-[#0D111A] border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <History className="w-4 h-4 text-cyan-400" />
                Permission Decision Audit Trail ({auditLog.length})
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                Records every AI, IDE Build, Auto-Heal &amp; Operator permission decision
              </span>
            </div>
            {auditLog.length === 0 ? (
              <p className="text-xs font-mono text-slate-500">
                No permission events logged yet. Adjust any rule or run an IDE/AI action to record events.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/70 max-h-56 overflow-y-auto text-xs font-mono">
                {auditLog.slice(0, 25).map((item) => (
                  <div key={item.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-slate-500">{item.timestamp}</span>
                      <span className="text-cyan-400">[{item.actor}]</span>
                      <span className="text-slate-200 truncate">{item.ruleTitle}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          item.outcome === 'blocked'
                            ? 'text-rose-400'
                            : item.outcome === 'prompted'
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                        }
                      >
                        {item.outcome.toUpperCase()}
                      </span>
                      <span className="text-slate-500 text-[11px]">{item.note}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="p-3.5 border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Two critical rules (67TB factory partition <span className="font-mono">p3 / saveenv</span> and forbidden hardware hazard rails <span className="font-mono">/dev/i2c-0, JFET TX, P0[2]/P0[4], 0x2008c110</span>) carry permanent hardware safety locks so neither the AI Engineer nor any automated script can brick or damage your boards.
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODE 3: CHANGE LOG
         =================================================================== */}
      {mode === 'changelog' && (
        <ChangelogView
          entries={changelog}
          onAddEntry={onAddChangelog}
          onDeleteEntry={onDeleteChangelog}
        />
      )}
    </div>
  );
};
