import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  FeatureVerificationStatus,
  HardwareBoardScope,
  KALI_HOST_PROFILE,
  LOCAL_MODEL_PRESETS,
  StartupFeatureCheck,
} from '../data/kaliEngineerData';
import {
  computeFeatureSummary,
  generateKaliBridgeScript,
  generateKaliStartScript,
} from '../utils/benchEngine';
import { KaliInstallerPanel } from './KaliInstallerPanel';

interface StartupVerifyViewProps {
  features: StartupFeatureCheck[];
  onSetFeatureStatus: (id: string, status: FeatureVerificationStatus, note?: string) => void;
  onAddFeature: (feature: Omit<StartupFeatureCheck, 'id' | 'initialStatus'>) => void;
  onResetDefaults: () => void;
  onExportSnapshot: () => void;
  onImportSnapshot: (jsonText: string) => { ok: boolean; message: string };
  onEscalateToAi: (prompt: string) => void;
  localBridgeUrl: string;
  localBridgeStatus: 'unknown' | 'connected' | 'offline';
  onTestLocalBridge: () => Promise<void>;
}

const BOARD_FILTERS: Array<'ALL' | HardwareBoardScope> = [
  'ALL',
  'Kali Host (HP 15)',
  'LPC1788 NuttX',
  'PSoC 5LP v2.2',
  'RingNet C50',
  'CaptionCall 67TB',
  'RF / SDR & ESP32',
];

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const StartupVerifyView: React.FC<StartupVerifyViewProps> = ({
  features,
  onSetFeatureStatus,
  onAddFeature,
  onResetDefaults,
  onExportSnapshot,
  onImportSnapshot,
  onEscalateToAi,
  localBridgeUrl,
  localBridgeStatus,
  onTestLocalBridge,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | FeatureVerificationStatus>('all');
  const [boardFilter, setBoardFilter] = useState<'ALL' | HardwareBoardScope>('ALL');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Add custom check form state
  const [newBoard, setNewBoard] = useState<HardwareBoardScope>('Kali Host (HP 15)');
  const [newTitle, setNewTitle] = useState('');
  const [newVerifyCmd, setNewVerifyCmd] = useState('');
  const [newExpected, setNewExpected] = useState('');
  const [newHint, setNewHint] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(() => computeFeatureSummary(features), [features]);

  const filteredFeatures = useMemo(() => {
    const q = query.trim().toLowerCase();
    return features.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (boardFilter !== 'ALL' && item.board !== boardFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.board.toLowerCase().includes(q) ||
        item.evidence.toLowerCase().includes(q) ||
        item.verifyCommand.toLowerCase().includes(q)
      );
    });
  }, [features, statusFilter, boardFilter, query]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const handleAutoCheck = async (item: StartupFeatureCheck) => {
    setCheckingId(item.id);
    try {
      // Attempt live local Kali bridge check if online
      if (localBridgeStatus === 'connected') {
        const actionMap: Record<string, string> = {
          'kali-gpu-ollama': 'ollama_tags',
          'lpc-elf-suite': 'elf_symbol_check',
          'psoc-fw-v22': 'psoc_selftest',
          'sdr-hub-software': 'sdr_status',
          'bonanza-trixie-os': 'bonanza_status',
          'rtlsdr-v4-dongle': 'usb_devices',
        };
        const action = actionMap[item.id] ?? 'ping_bench';
        const res = await fetch(`${localBridgeUrl}/run`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action }),
        });
        const data = (await res.json()) as { ok?: boolean; stdout?: string; stderr?: string; error?: string };
        if (data.ok) {
          onSetFeatureStatus(
            item.id,
            'confirmed',
            `Bridge verified (${action}): ${(data.stdout || 'OK').trim().slice(0, 140)}`
          );
          return;
        }
        onSetFeatureStatus(
          item.id,
          'issue',
          `Bridge check (${action}) failed: ${(data.stderr || data.error || 'Non-zero exit').trim().slice(0, 140)}`
        );
        return;
      }

      // Without the Kali bridge running on localhost, perform non-destructive check guidance
      if (item.id === 'kali-gpu-ollama') {
        try {
          const r = await fetch('http://127.0.0.1:11434/api/tags');
          if (r.ok) {
            const tags = (await r.json()) as { models?: Array<{ name: string }> };
            const names = (tags.models || []).map((m) => m.name).join(', ') || 'server active';
            onSetFeatureStatus(item.id, 'confirmed', `Local Ollama verified live: ${names}`);
            return;
          }
        } catch {
          // Local Ollama not reachable from current browser context
        }
      }

      onSetFeatureStatus(
        item.id,
        item.status,
        `Command staged for Kali terminal: ${item.verifyCommand} (Connect kali_bench_bridge.py for 1-click live OS verification)`
      );
    } finally {
      setCheckingId(null);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 4) {
      setFormError('Feature title must be at least 4 characters.');
      return;
    }
    if (newVerifyCmd.trim().length < 3) {
      setFormError('Provide a verification command or physical bench check.');
      return;
    }
    onAddFeature({
      board: newBoard,
      title: newTitle.trim(),
      status: 'assumed',
      evidence: 'User-added bench verification item awaiting confirmation.',
      verifyCommand: newVerifyCmd.trim(),
      expectedOutput: newExpected.trim() || 'Confirm expected hardware/CLI output.',
      autoCorrectHint: newHint.trim() || 'Escalate to AI Engineer if verification fails.',
    });
    setNewTitle('');
    setNewVerifyCmd('');
    setNewExpected('');
    setNewHint('');
    setFormError(null);
    setShowAddForm(false);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportSnapshot(text);
      setImportFeedback(result.message);
      window.setTimeout(() => setImportFeedback(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800 pb-5">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Startup Hardware Verification &amp; Kali Linux Host Readiness
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
            Review every <span className="text-emerald-300 font-medium">Confirmed</span> hardware build fact alongside{' '}
            <span className="text-amber-300 font-medium">Assumed</span> items awaiting live verification on your{' '}
            <span className="font-mono text-slate-200">{KALI_HOST_PROFILE.model}</span> (8 GB RAM · GTX 1050 4 GB VRAM).
            All confirmations persist in memory and automatically feed the AI Engineer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-slate-700 bg-[#0D111A] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export Memory JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-slate-700 bg-[#0D111A] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            Import Memory
            <input type="file" accept="application/json" onChange={handleFileImport} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Feature Check
          </button>
        </div>
      </section>

      {importFeedback && (
        <div
          role="status"
          className="px-4 py-3 border border-cyan-500/40 bg-cyan-500/10 text-xs font-mono text-cyan-200"
        >
          {importFeedback}
        </div>
      )}

      {/* 4-Column Readiness Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-800 border border-slate-800">
        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">Confirmed Features</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold font-mono tabular-nums text-emerald-400" data-testid="confirmed-count">
              {summary.confirmed}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              / {summary.total} ({summary.confirmedPct}%)
            </span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-slate-400">Verified on live silicon &amp; bench</div>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">Assumed (Pending Confirm)</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold font-mono tabular-nums text-amber-400" data-testid="assumed-count">
              {summary.assumed}
            </span>
            <span className="text-xs font-mono text-slate-400">checks awaiting sign-off</span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-slate-400">Click Confirm or Auto-Check below</div>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">Flagged Issues</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-semibold font-mono tabular-nums ${
                summary.issue > 0 ? 'text-rose-400' : 'text-slate-100'
              }`}
              data-testid="issue-count"
            >
              {summary.issue}
            </span>
            <span className="text-xs font-mono text-slate-400">active faults</span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-slate-400">Auto-Correct &amp; AI escalation ready</div>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">Kali Host &amp; Local Bridge</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold font-mono tabular-nums text-cyan-400">8 GB / 4 GB</span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-slate-400">
            HP 15-cx0058wm · GTX 1050 · Bridge:{' '}
            <span className={localBridgeStatus === 'connected' ? 'text-emerald-400' : 'text-slate-300'}>
              {localBridgeStatus === 'connected' ? 'Connected' : 'Standby'}
            </span>
          </div>
        </div>
      </section>

      {/* One-Click Kali Linux Desktop Installer & Launcher */}
      <KaliInstallerPanel />

      {/* Optional Add Custom Feature Check Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-[#0D111A] border border-cyan-500/40 p-5 space-y-4"
          aria-label="Add custom feature check"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-100">Add Custom Bench Feature to Verification Matrix</h2>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setFormError(null);
              }}
              className="text-xs font-mono text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div role="alert" className="px-3 py-2 bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="new-check-board" className="block text-xs font-medium text-slate-300 mb-1">
                Target Board / Host
              </label>
              <select
                id="new-check-board"
                value={newBoard}
                onChange={(e) => setNewBoard(e.target.value as HardwareBoardScope)}
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                {BOARD_FILTERS.filter((b) => b !== 'ALL').map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="new-check-title" className="block text-xs font-medium text-slate-300 mb-1">
                Feature or Assumption to Verify
              </label>
              <input
                id="new-check-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Verify J15-7/8 UART2 loopback at 115200 8N1"
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="new-check-cmd" className="block text-xs font-medium text-slate-300 mb-1">
                Verify Command
              </label>
              <input
                id="new-check-cmd"
                type="text"
                value={newVerifyCmd}
                onChange={(e) => setNewVerifyCmd(e.target.value)}
                placeholder="e.g., stty -F /dev/ttyS1 115200"
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label htmlFor="new-check-expected" className="block text-xs font-medium text-slate-300 mb-1">
                Expected Output
              </label>
              <input
                id="new-check-expected"
                type="text"
                value={newExpected}
                onChange={(e) => setNewExpected(e.target.value)}
                placeholder="e.g., Clean 115200 prompt"
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label htmlFor="new-check-hint" className="block text-xs font-medium text-slate-300 mb-1">
                Auto-Correct Hint
              </label>
              <input
                id="new-check-hint"
                type="text"
                value={newHint}
                onChange={(e) => setNewHint(e.target.value)}
                placeholder="e.g., Verify JP6 jumpers closed"
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-mono bg-cyan-500/20 border border-cyan-400 text-cyan-200 hover:bg-cyan-500/30 transition-colors"
            >
              Save to Startup Verification Matrix
            </button>
          </div>
        </form>
      )}

      {/* Main Feature Verification Matrix */}
      <section className="bg-[#0D111A] border border-slate-800">
        <div className="px-5 py-4 border-b border-slate-800 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Confirmed vs. Assumed Feature Matrix Across Entire Build
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Confirm items manually after inspecting hardware, run Auto-Check through your Kali bridge, or escalate faults directly to AI Engineer.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center border border-slate-800 bg-[#070A11] p-1">
                {([
                  ['all', `All (${summary.total})`],
                  ['confirmed', `Confirmed (${summary.confirmed})`],
                  ['assumed', `Assumed (${summary.assumed})`],
                  ['issue', `Issues (${summary.issue})`],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStatusFilter(val)}
                    className={`px-2.5 py-1 text-xs font-mono whitespace-nowrap shrink-0 transition-colors ${
                      statusFilter === val
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600 whitespace-nowrap shrink-0"
                title="Reset startup verification states to baseline"
              >
                <RefreshCw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1">
              {BOARD_FILTERS.map((board) => (
                <button
                  key={board}
                  type="button"
                  onClick={() => setBoardFilter(board)}
                  className={`px-2.5 py-1 text-xs font-mono border whitespace-nowrap shrink-0 transition-colors ${
                    boardFilter === board
                      ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#090D15] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {board === 'ALL' ? 'All Boards' : board}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Filter startup features"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search feature, command, board..."
                className="w-full md:w-64 pl-8 pr-3 py-1.5 bg-[#070A11] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
              />
            </div>
          </div>
        </div>

        {filteredFeatures.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No verification items match the current filter. Clear your search or switch status filter to see all checks.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredFeatures.map((item) => {
              const statusText =
                item.status === 'confirmed'
                  ? 'Confirmed'
                  : item.status === 'assumed'
                    ? 'Assumed'
                    : 'Issue Flagged';
              const statusColor =
                item.status === 'confirmed'
                  ? 'text-emerald-400'
                  : item.status === 'assumed'
                    ? 'text-amber-300'
                    : 'text-rose-400';

              return (
                <div key={item.id} className="p-5 hover:bg-slate-900/35 transition-colors space-y-3">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className={`font-semibold ${statusColor}`}>{statusText}</span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-cyan-300">{item.board}</span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-500">{item.id}</span>
                        {item.lastCheckedAt && (
                          <>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span className="text-slate-500 tabular-nums">Checked {item.lastCheckedAt}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{item.evidence}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSetFeatureStatus(item.id, 'confirmed', 'Manually confirmed by operator on bench')}
                        aria-label={`Confirm ${item.title}`}
                        className={`px-2.5 py-1.5 text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
                          item.status === 'confirmed'
                            ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-700 bg-[#070A11] text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300'
                        }`}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetFeatureStatus(item.id, 'assumed', 'Marked assumed for re-verification')}
                        aria-label={`Mark assumed ${item.title}`}
                        className={`px-2.5 py-1.5 text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
                          item.status === 'assumed'
                            ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700 bg-[#070A11] text-slate-300 hover:border-amber-500/50 hover:text-amber-300'
                        }`}
                      >
                        Assumed
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetFeatureStatus(item.id, 'issue', 'Flagged for diagnosis & auto-correct')}
                        aria-label={`Flag issue for ${item.title}`}
                        className={`px-2.5 py-1.5 text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
                          item.status === 'issue'
                            ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                            : 'border-slate-700 bg-[#070A11] text-slate-300 hover:border-rose-500/50 hover:text-rose-300'
                        }`}
                      >
                        Flag Issue
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAutoCheck(item)}
                        disabled={checkingId === item.id}
                        aria-label={`Auto-verify ${item.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                      >
                        <Play className="w-3 h-3" />
                        {checkingId === item.id ? 'Checking...' : 'Auto-Verify'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onEscalateToAi(
                            `Verify and auto-correct this bench item if needed:\nBoard: ${item.board}\nFeature: ${item.title}\nCurrent Status: ${item.status}\nVerify Command: ${item.verifyCommand}\nExpected: ${item.expectedOutput}\nKnown Hint: ${item.autoCorrectHint}`
                          )
                        }
                        aria-label={`Ask AI Engineer about ${item.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono border border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-3 h-3" />
                        AI Fix
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-800/70 text-xs">
                    <div className="lg:col-span-6 bg-[#070A11] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
                      <code className="font-mono text-cyan-300 overflow-x-auto whitespace-nowrap">
                        {item.verifyCommand}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.verifyCommand)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-cyan-300 shrink-0"
                        aria-label={`Copy verify command for ${item.title}`}
                      >
                        {copiedId === item.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedId === item.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="lg:col-span-3 text-slate-300">
                      <span className="text-slate-500 font-mono">Expected: </span>
                      {item.expectedOutput}
                    </div>
                    <div className="lg:col-span-3 text-amber-200/90">
                      <span className="text-amber-400 font-mono">Auto-Correct: </span>
                      {item.autoCorrectHint}
                    </div>
                  </div>

                  {item.lastNote && (
                    <div className="text-xs font-mono text-slate-300 bg-[#090D15] border border-slate-800 px-3 py-2">
                      Last verification note: {item.lastNote}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* HP 15-cx0058wm Kali Linux 8 GB RAM / GTX 1050 4 GB Optimization & Native Scripts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Kali Linux GTX 1050 (4 GB VRAM) + 8 GB RAM Local Model Matrix
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Tuned for {KALI_HOST_PROFILE.model} — keeps VRAM &le; {KALI_HOST_PROFILE.safeVramBudgetGb} GB so desktop, SDR waterfall, and compilers stay smooth.
              </p>
            </div>
            <span className="text-xs font-mono text-cyan-400">CUDA 6.1 · Q4_K_M + q8_0 KV</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#090D15] font-mono text-slate-400">
                  <th className="py-2.5 px-5">Model Preset</th>
                  <th className="py-2.5 px-3 text-right">VRAM</th>
                  <th className="py-2.5 px-3 text-right">RAM</th>
                  <th className="py-2.5 px-3 text-right">Speed</th>
                  <th className="py-2.5 px-5 text-right">Pull</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {LOCAL_MODEL_PRESETS.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-100">
                        {m.name} {m.recommended ? <span className="text-emerald-400 font-mono ml-1">(Recommended)</span> : null}
                      </div>
                      <div className="text-slate-400 mt-0.5 leading-relaxed">{m.bestFor}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {m.gpuLayers} · ctx {m.ctxWindow.toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-cyan-300 whitespace-nowrap">
                      {m.vramGb}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {m.ramGb}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-300 whitespace-nowrap">
                      {m.speedEstimate}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCopy(`pull-${m.id}`, m.pullCommand)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-cyan-200"
                      >
                        {copiedId === `pull-${m.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedId === `pull-${m.id}` ? 'Copied' : 'Copy'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0D111A] border border-slate-800 p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-slate-100">
              Native Kali Linux Bridge &amp; Startup Scripts
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Run these directly on your Kali HP 15-cx0058wm to connect live OS execution, Ollama GTX 1050 serving, and Wideband SDR Hub.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadTextFile('kali_bench_bridge.py', generateKaliBridgeScript())}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download kali_bench_bridge.py
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('start_kali_lpc5lp.sh', generateKaliStartScript())}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download start_kali_lpc5lp.sh
            </button>
            <button
              type="button"
              onClick={() => void onTestLocalBridge()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0"
            >
              Test Local Bridge (:8765)
            </button>
          </div>

          <div className="border border-slate-800 bg-[#070A11]">
            <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">HP 15-cx0058wm zram + GTX 1050 Ollama Setup</span>
              <button
                type="button"
                onClick={() => handleCopy('kali-tune-cmd', KALI_HOST_PROFILE.systemTuningCommands)}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
              >
                {copiedId === 'kali-tune-cmd' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedId === 'kali-tune-cmd' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="p-3 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
              <code>{KALI_HOST_PROFILE.systemTuningCommands}</code>
            </pre>
          </div>

          <div className="p-3 border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Keep <span className="font-mono text-amber-100">04b4:5682</span> (host wireless mouse dongle) untouched, set CY8CKIT{' '}
              <span className="font-mono text-amber-100">J10/J11 = 3.3 V</span> before direct wiring, and keep 67TB audio muted until handset routing is active.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
