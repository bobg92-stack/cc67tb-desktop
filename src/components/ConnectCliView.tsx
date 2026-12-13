import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Play, Terminal } from 'lucide-react';
import {
  CONNECTION_PATHWAYS,
  ConnectionPathway,
  FeatureVerificationStatus,
  HardwareBoardScope,
  MemoryFact,
  StartupFeatureCheck,
} from '../data/kaliEngineerData';
import { executeBenchCliCommand } from '../utils/benchEngine';
import { CliRunbookView } from './CliRunbookView';
import { WiringSafetyMatrix } from './WiringSafetyMatrix';

type ConnectSubTab = 'matrix' | 'wiring_safety' | 'interactive_cli' | 'reference_runbook';

interface CliHistoryLine {
  id: string;
  kind: 'cmd' | 'ok' | 'warn' | 'error';
  text: string;
}

interface ConnectCliViewProps {
  features: StartupFeatureCheck[];
  memoryFacts: MemoryFact[];
  localBridgeUrl: string;
  localBridgeStatus: 'unknown' | 'connected' | 'offline';
  onTestLocalBridge: () => Promise<void>;
  onSetFeatureStatus: (id: string, status: FeatureVerificationStatus, note?: string) => void;
  onAddMemoryFact: (fact: { scope: HardwareBoardScope; title: string; detail: string }) => void;
  onEscalateToAi: (prompt: string) => void;
}

const CONN_CATEGORIES: Array<'ALL' | ConnectionPathway['category']> = [
  'ALL',
  'Network / LAN',
  'USB / Serial',
  'Debug / SWD / JTAG',
  'I2C / Bus',
  'AI / Local Bridge',
];

const BRIDGE_ACTIONS = [
  { id: 'gpu_ram', label: 'GPU & RAM' },
  { id: 'usb_devices', label: 'USB Bench Scan' },
  { id: 'ping_bench', label: 'Ping 10.0.0.2 / .3' },
  { id: 'psoc_selftest', label: 'PSoC Self-Test' },
  { id: 'sdr_status', label: 'SDR :8090 Status' },
  { id: 'ollama_tags', label: 'Ollama Models' },
  { id: 'elf_symbol_check', label: '91-Sym ELF Check' },
  { id: 'cp2102_check', label: 'CP2102 Serial' },
  { id: 'tftp_check', label: 'TFTP Boot' },
  { id: 'bonanza_probe', label: '67TB Probe' },
];

export const ConnectCliView: React.FC<ConnectCliViewProps> = ({
  features,
  memoryFacts,
  localBridgeUrl,
  localBridgeStatus,
  onTestLocalBridge,
  onSetFeatureStatus,
  onAddMemoryFact,
  onEscalateToAi,
}) => {
  const [subTab, setSubTab] = useState<ConnectSubTab>('matrix');
  const [catFilter, setCatFilter] = useState<'ALL' | ConnectionPathway['category']>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Interactive CLI state
  const [cliInput, setCliInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [outputLines, setOutputLines] = useState<CliHistoryLine[]>([
    {
      id: 'init-1',
      kind: 'ok',
      text: 'Kali LPC5LP Interactive Bench CLI — type "help", "status", "verify", "diagnose NO PSOC", or "kali-tune".',
    },
  ]);
  const [runningBridgeAction, setRunningBridgeAction] = useState<string | null>(null);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  const filteredConnections = useMemo(() => {
    if (catFilter === 'ALL') return CONNECTION_PATHWAYS;
    return CONNECTION_PATHWAYS.filter((c) => c.category === catFilter);
  }, [catFilter]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const appendLines = (items: Array<{ kind: CliHistoryLine['kind']; text: string }>) => {
    setOutputLines((prev) => [
      ...prev.slice(-180),
      ...items.map((it, i) => ({ id: `${Date.now()}-${i}-${Math.random()}`, ...it })),
    ]);
    window.setTimeout(() => terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);
  };

  const runCliCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
    setHistoryIdx(-1);

    if (trimmed.toLowerCase() === 'clear') {
      setOutputLines([]);
      setCliInput('');
      return;
    }

    const res = executeBenchCliCommand(trimmed, {
      features,
      memoryFacts,
      localBridgeConnected: localBridgeStatus === 'connected',
    });

    if (res.mutation?.type === 'set_feature_status') {
      onSetFeatureStatus(res.mutation.id, res.mutation.status, res.mutation.note);
    } else if (res.mutation?.type === 'add_memory') {
      onAddMemoryFact({
        scope: res.mutation.scope,
        title: res.mutation.title,
        detail: res.mutation.detail,
      });
    }

    appendLines([
      { kind: 'cmd', text: `kali@hp15-lpc5lp:~$ ${trimmed}` },
      ...res.lines.map((line) => ({ kind: res.status, text: line })),
    ]);
    setCliInput('');
  };

  const runBridgeAction = async (actionId: string, label: string) => {
    setRunningBridgeAction(actionId);
    appendLines([{ kind: 'cmd', text: `[kali-bridge :8765] run ${actionId} (${label})` }]);
    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: actionId }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        stdout?: string;
        stderr?: string;
        error?: string;
      };
      if (!res.ok || data.error) {
        appendLines([{ kind: 'error', text: data.error || `HTTP ${res.status}` }]);
      } else {
        const text = [data.stdout?.trim(), data.stderr?.trim()].filter(Boolean).join('\n') || '(completed with no output)';
        appendLines([{ kind: data.ok ? 'ok' : 'warn', text }]);
      }
    } catch {
      appendLines([
        {
          kind: 'warn',
          text: `Local Kali bridge (${localBridgeUrl}) is not running yet. Download kali_bench_bridge.py from Verify & Host and run: python3 kali_bench_bridge.py`,
        },
      ]);
    } finally {
      setRunningBridgeAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            All Connection Pathways, Visual Wiring Matrix &amp; Interactive CLI
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Every physical &amp; network interface across Kali (10.0.0.1), LPC1788 (10.0.0.2), 67TB (10.0.0.3), PSoC 5LP, RingNet C50, SDR Hub, and Local AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['matrix', `Connection Matrix (${CONNECTION_PATHWAYS.length})`],
            ['wiring_safety', 'Visual Wiring & Safety Matrix'],
            ['interactive_cli', 'Interactive Bench CLI'],
            ['reference_runbook', 'CLI Reference & Runbook'],
          ] as [ConnectSubTab, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-2 text-xs font-mono border whitespace-nowrap shrink-0 transition-colors ${
                subTab === id
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* SUB-TAB: VISUAL WIRING & VOLTAGE-SAFETY MATRIX */}
      {subTab === 'wiring_safety' && (
        <WiringSafetyMatrix onEscalateToAi={onEscalateToAi} />
      )}

      {/* SUB-TAB 1: ALL CONNECTION METHODS */}
      {subTab === 'matrix' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1 border border-slate-800 bg-[#0D111A] p-1">
              {CONN_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-2.5 py-1 text-xs font-mono whitespace-nowrap shrink-0 transition-colors ${
                    catFilter === cat
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {cat === 'ALL' ? 'All Interfaces' : cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void onTestLocalBridge()}
              className="px-3 py-1.5 text-xs font-mono border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
            >
              Kali Bridge (:8765): {localBridgeStatus === 'connected' ? 'Connected' : 'Test Connection'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredConnections.map((conn) => (
              <div key={conn.id} className="bg-[#0D111A] border border-slate-800 p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2 text-xs font-mono">
                    <span className="text-cyan-400">{conn.category}</span>
                    <span className="text-slate-300 tabular-nums">{conn.portOrDevice}</span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-100">{conn.name}</h2>
                  <div className="text-xs font-mono text-slate-400">
                    {conn.endpoints} · {conn.protocol}
                  </div>
                  <p className="text-xs text-amber-200/90 leading-relaxed">
                    Safety / Rule: {conn.safetyNote}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-800 text-xs font-mono">
                  {([
                    ['Connect', conn.connectCommand, `${conn.id}-conn`, 'text-cyan-300'],
                    ['Verify', conn.testCommand, `${conn.id}-test`, 'text-emerald-300'],
                    ['Auto-Fix', conn.autoFixCommand, `${conn.id}-fix`, 'text-amber-300'],
                  ] as const).map(([label, cmd, key, color]) => (
                    <div key={key} className="bg-[#070A11] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 overflow-x-auto whitespace-nowrap">
                        <span className="text-slate-500 mr-2">{label}:</span>
                        <code className={color}>{cmd}</code>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(key, cmd)}
                        aria-label={`Copy ${label} command for ${conn.name}`}
                        className="text-[11px] text-slate-400 hover:text-cyan-200 shrink-0 inline-flex items-center gap-1"
                      >
                        {copiedId === key ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedId === key ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: INTERACTIVE BENCH CLI */}
      {subTab === 'interactive_cli' && (
        <div className="space-y-4">
          <div className="bg-[#0D111A] border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-mono text-slate-400 mr-1">Built-In CLI:</span>
              {['status', 'verify', 'unite', 'manuals', 'diagnose IP-Config BusyBox', 'connect', 'kali-tune', 'memory', 'help'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => runCliCommand(c)}
                  className="px-2.5 py-1 text-xs font-mono border border-slate-700 bg-[#070A11] text-cyan-200 hover:border-cyan-400"
                >
                  {c}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOutputLines([])}
              className="px-2.5 py-1 text-xs font-mono border border-slate-800 text-slate-400 hover:text-slate-200"
            >
              Clear
            </button>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 p-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-emerald-400 mr-1">
              Live Kali Bridge (:8765):
            </span>
            {BRIDGE_ACTIONS.map((a) => (
              <button
                key={a.id}
                type="button"
                disabled={runningBridgeAction === a.id}
                onClick={() => void runBridgeAction(a.id, a.label)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50"
              >
                <Play className="w-3 h-3" />
                {a.label}
              </button>
            ))}
          </div>

          {/* Terminal Window */}
          <div className="bg-[#05080F] border border-slate-800 flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-[#0A0E17] flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="inline-flex items-center gap-2 text-slate-200">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                kali@hp15-lpc5lp:~/lpc1788_workspace
              </span>
              <span>Up/Down history · confirm &lt;id&gt; · remember &lt;note&gt;</span>
            </div>

            <div
              className="p-4 h-[380px] overflow-y-auto font-mono text-xs space-y-1.5 leading-relaxed"
              data-testid="cli-output"
            >
              {outputLines.map((line) => (
                <pre
                  key={line.id}
                  className={`whitespace-pre-wrap break-words ${
                    line.kind === 'cmd'
                      ? 'text-cyan-300 font-semibold mt-2'
                      : line.kind === 'error'
                        ? 'text-rose-300'
                        : line.kind === 'warn'
                          ? 'text-amber-300'
                          : 'text-slate-200'
                  }`}
                >
                  {line.text}
                </pre>
              ))}
              <div ref={terminalEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCliCommand(cliInput);
              }}
              className="border-t border-slate-800 px-4 py-2.5 flex items-center gap-2 bg-[#080B13]"
            >
              <span className="font-mono text-xs text-emerald-400 shrink-0">kali@hp15:~$</span>
              <input
                type="text"
                aria-label="Interactive bench CLI command input"
                value={cliInput}
                onChange={(e) => setCliInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
                    e.preventDefault();
                    const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
                    setHistoryIdx(nextIdx);
                    setCliInput(cmdHistory[nextIdx]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (historyIdx <= 0) {
                      setHistoryIdx(-1);
                      setCliInput('');
                    } else {
                      const nextIdx = historyIdx - 1;
                      setHistoryIdx(nextIdx);
                      setCliInput(cmdHistory[nextIdx]);
                    }
                  }
                }}
                placeholder="Type status, verify, confirm kali-gpu-ollama, diagnose PA_RAMP_ERR, lookup ringtool..."
                className="flex-1 bg-transparent font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 shrink-0"
              >
                Run
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: AUTHORITATIVE CLI REFERENCE, ERRORS & RUNBOOK */}
      {subTab === 'reference_runbook' && <CliRunbookView />}
    </div>
  );
};
