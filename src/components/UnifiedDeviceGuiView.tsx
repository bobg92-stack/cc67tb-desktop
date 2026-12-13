import React, { useReducer, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Play,
  Sparkles,
  VolumeX,
  Zap,
  BookmarkPlus,
  ExternalLink,
} from 'lucide-react';
import {
  createInitialUnifiedBenchState,
  generateUnifiedBenchScript,
  LpcJ15Target,
  reduceUnifiedBench,
} from '../utils/unifiedBenchState';
import { CaptionCall67tbGui } from './device-guis/CaptionCall67tbGui';
import { Psoc5lpFaceplateGui } from './device-guis/Psoc5lpFaceplateGui';
import { HardwareBoardScope } from '../data/kaliEngineerData';

interface UnifiedDeviceGuiViewProps {
  localBridgeUrl: string;
  localBridgeStatus: 'unknown' | 'connected' | 'offline';
  onOpenLpcStudio: () => void;
  onJumpToCli: () => void;
  onEscalateToAi: (prompt: string) => void;
  onAddMemoryFact: (fact: { scope: HardwareBoardScope; title: string; detail: string }) => void;
}

export const UnifiedDeviceGuiView: React.FC<UnifiedDeviceGuiViewProps> = ({
  localBridgeUrl,
  localBridgeStatus,
  onOpenLpcStudio,
  onJumpToCli,
  onEscalateToAi,
  onAddMemoryFact,
}) => {
  const [state, dispatch] = useReducer(reduceUnifiedBench, undefined, createInitialUnifiedBenchState);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bridgeMsg, setBridgeMsg] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const handleDownloadUniteScript = () => {
    const content = generateUnifiedBenchScript();
    const blob = new Blob([content], { type: 'text/x-shellscript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'unite_bench.sh';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRunBridge = async (actionId: string, label: string) => {
    setBridgeMsg(`Sending ${label} to Kali Bridge (${localBridgeUrl})...`);
    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: actionId }),
      });
      const data = await res.json();
      if (data.ok) {
        setBridgeMsg(`${label}: ${(data.stdout || 'OK').slice(0, 140)}`);
      } else {
        setBridgeMsg(`${label} returned error: ${data.stderr || data.error || 'failed'}`);
      }
    } catch {
      setBridgeMsg(
        `Kali Bridge (:8765) not running locally — copy the command below or download kali_bench_bridge.py from Verify & Host.`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & One-Click United Bench Actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800 pb-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            United Multi-Device Interactive GUI Suite
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Unites CaptionCall 67TB, CY8CKIT-050B PSoC 5LP, and LPC1788 with live cross-board state, hardware safety interlocks, and executable Kali commands.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => dispatch({ type: 'MACRO_UNITE_ALL' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap shrink-0"
          >
            <Zap className="w-3.5 h-3.5" />
            Unite All Boards
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'BONANZA_EMERGENCY_MUTE' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 whitespace-nowrap shrink-0"
          >
            <VolumeX className="w-3.5 h-3.5" />
            67TB Safe Mute
          </button>
          <button
            type="button"
            onClick={handleDownloadUniteScript}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 bg-[#0D111A] text-slate-200 hover:border-cyan-400 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download unite_bench.sh
          </button>
        </div>
      </div>

      {/* Live Interlock / Status Banner */}
      {state.lastAlert && (
        <div
          data-testid="unified-alert-banner"
          className={`px-4 py-3 border text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
            state.lastAlert.severity === 'blocked'
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
              : state.lastAlert.severity === 'warn'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <span>
            {state.lastAlert.severity === 'blocked'
              ? '✖ INTERLOCK: '
              : state.lastAlert.severity === 'warn'
                ? '▲ NOTICE: '
                : '● SYNCED: '}
            {state.lastAlert.text}
          </span>
          {state.lastAlert.severity === 'blocked' && (
            <button
              type="button"
              onClick={() =>
                onEscalateToAi(
                  `Hardware safety interlock triggered in United Device GUIs: "${state.lastAlert?.text}". Give me the exact safe wiring & command recovery sequence.`
                )
              }
              className="px-2.5 py-1 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 inline-flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3 h-3" /> Ask AI Engineer
            </button>
          )}
        </div>
      )}

      {/* Full-Width 4-Node Live Hardware Synchronizer Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-800 border border-slate-800">
        <div className="bg-[#0D111A] p-4 space-y-1">
          <div className="text-xs text-slate-400">CaptionCall 67TB · 10.0.0.3</div>
          <div className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
            {state.bonanza.audioRoute} · BL {state.bonanza.backlightLevel}/{state.bonanza.thermalUnlock ? 19 : 13}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            MQTT :1883 ({state.bonanza.mqttMessages.length} logs) · SSHFS {state.bonanza.hostMounted ? 'ON' : 'OFF'}
          </div>
        </div>

        <div className="bg-[#0D111A] p-4 space-y-1">
          <div className="text-xs text-slate-400">CY8CKIT-050B PSoC 5LP v2.2</div>
          <div className="font-mono text-sm font-semibold text-amber-300 tabular-nums">
            {state.psoc.usbMode} · {state.psoc.j10j11Voltage} · {state.psoc.busIo}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Link: {state.psoc.transport} · DMM {(state.psoc.potMv / 1000).toFixed(2)} V
          </div>
        </div>

        <div className="bg-[#0D111A] p-4 space-y-1">
          <div className="text-xs text-slate-400">LPC1788 NuttX · 10.0.0.2</div>
          <div className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
            {state.lpc.httpdRunning ? 'HTTPD :80 ON' : 'HTTPD OFF'} · J15 {state.lpc.j15Target}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            RingNet TX +{state.lpc.ringnetTxDbm} dBm · {state.lpc.meshPreset}
          </div>
        </div>

        <div className="bg-[#0D111A] p-4 space-y-1">
          <div className="text-xs text-slate-400">Kali Host · 10.0.0.1 &amp; RF Hub</div>
          <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
            Bridge: {localBridgeStatus === 'connected' ? 'LIVE :8765' : 'Standby'}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            HMC241 P{state.rfHub.esp32Port} · Atten {state.rfHub.esp32AttenDb.toFixed(1)} dB
          </div>
        </div>
      </section>

      {/* PRIMARY INTERACTIVE STAGE: 67TB 1024x600 GUI */}
      <CaptionCall67tbGui
        state={state}
        dispatch={dispatch}
        onOpenLpcStudio={onOpenLpcStudio}
      />

      {/* SECONDARY INTERACTIVE STAGE: PSoC 5LP Faceplate + LPC1788 Quick Control Deck */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7">
          <Psoc5lpFaceplateGui state={state} dispatch={dispatch} />
        </div>

        {/* LPC1788 480x272 Quick Deck & J15 Bus Switch */}
        <div className="xl:col-span-5 bg-[#0D111A] border border-slate-800 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-800 bg-[#0A0E17] flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-mono text-cyan-400">
                LPC1788 OEM Rev C · 10.0.0.2/24 · 480×272 RGB565
              </div>
              <h3 className="text-sm font-semibold text-slate-100 mt-0.5">
                LPC1788 J15 Bus Router, RingNet TX &amp; Live Bridge
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenLpcStudio}
              className="px-2.5 py-1 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ExternalLink className="w-3 h-3" />
              480×272 Studio
            </button>
          </div>

          <div className="p-4 space-y-4 text-xs font-mono">
            {/* J15 Target Router */}
            <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2">
              <div className="text-slate-400">J15 Expansion Header Assignment (470Ω protected):</div>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  ['RINGNET_CN1', 'RingNet CN1 SWD'],
                  ['PSOC_J3_TEMP', 'Temp PSoC J3 SWD'],
                  ['67TB_J5_UART2', '67TB J5 UART2'],
                  ['IDLE', 'Idle / Hi-Z'],
                ] as [LpcJ15Target, string][]).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => dispatch({ type: 'LPC_SET_J15_TARGET', target: id })}
                    className={`px-2.5 py-1.5 text-left border transition-colors ${
                      state.lpc.j15Target === id
                        ? id === 'PSOC_J3_TEMP'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* RingNet C50 SX1262 TX Power Safety Control */}
            <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">RingNet SX1262 TX Power (J15-2 safe &lt;= +14 dBm)</span>
                <span className={state.lpc.ringnetTxDbm > 14 ? 'text-amber-300 font-semibold' : 'text-emerald-300 font-semibold'}>
                  +{state.lpc.ringnetTxDbm} dBm
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'LPC_SET_RINGNET_TX_DBM', dbm: state.lpc.ringnetTxDbm - 2 })}
                  className="px-2.5 py-1 border border-slate-700 text-slate-200"
                >
                  -2 dBm
                </button>
                <input
                  type="range"
                  min={2}
                  max={22}
                  step={2}
                  aria-label="RingNet SX1262 TX power dBm"
                  value={state.lpc.ringnetTxDbm}
                  onChange={(e) => dispatch({ type: 'LPC_SET_RINGNET_TX_DBM', dbm: Number(e.target.value) })}
                  className="flex-1 accent-cyan-400"
                />
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'LPC_SET_RINGNET_TX_DBM', dbm: state.lpc.ringnetTxDbm + 2 })}
                  className="px-2.5 py-1 border border-slate-700 text-slate-200"
                >
                  +2 dBm
                </button>
              </div>
            </div>

            {/* Direct Live Kali Bridge Multi-Board Execution Row */}
            <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-emerald-400">Dispatch Live via Kali Bridge (:8765)</span>
                <button
                  type="button"
                  onClick={onJumpToCli}
                  className="text-[11px] text-cyan-300 hover:underline"
                >
                  Open CLI
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'bonanza_hw_status', label: '67TB Status' },
                  { id: 'bonanza_safe_mute', label: '67TB Mute' },
                  { id: 'lpc_nsh_info', label: 'LPC Caps' },
                  { id: 'psoc_lcd_sync', label: 'PSoC LCD Sync' },
                  { id: 'share_psoc_tcp_check', label: 'TCP :5050 Check' },
                ].map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => void handleRunBridge(a.id, a.label)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                  >
                    <Play className="w-3 h-3" />
                    {a.label}
                  </button>
                ))}
              </div>
              {bridgeMsg && (
                <div className="text-[11px] text-slate-300 bg-[#05080F] border border-slate-800 px-2.5 py-1.5">
                  {bridgeMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live Cross-Device Command & Synchronization Log */}
      <section className="bg-[#0D111A] border border-slate-800">
        <div className="px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Live Cross-Device Command &amp; Telemetry Bus ({state.events.length} events)
            </h3>
            <p className="text-xs text-slate-400">
              Every GUI action emits the exact real command for Kali, LPC1788, PSoC 5LP, or CaptionCall 67TB.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const latest = state.events[0];
              if (!latest) return;
              onAddMemoryFact({
                scope: latest.target === '67TB' ? 'CaptionCall 67TB' : latest.target === 'PSoC 5LP' ? 'PSoC 5LP v2.2' : 'LPC1788 NuttX',
                title: `Bench Event: ${latest.source} -> ${latest.target}`,
                detail: `${latest.message} | Cmd: ${latest.command}`,
              });
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Pin Latest to Memory
          </button>
        </div>

        <div className="divide-y divide-slate-800/80 max-h-[260px] overflow-y-auto" data-testid="unified-event-bus">
          {state.events.map((evt) => (
            <div key={evt.id} className="px-5 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs font-mono">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-500 tabular-nums">{evt.time}</span>
                  <span className="text-cyan-300">{evt.source} -&gt; {evt.target}</span>
                  <span
                    className={
                      evt.severity === 'blocked'
                        ? 'text-rose-400'
                        : evt.severity === 'warn'
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                    }
                  >
                    {evt.severity.toUpperCase()}
                  </span>
                </div>
                <div className="text-slate-200">{evt.message}</div>
                <div className="text-[11px] text-slate-400 truncate">{evt.command}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(evt.id, evt.command)}
                className="self-start md:self-center px-2.5 py-1 text-[11px] border border-slate-800 bg-[#070A11] text-slate-300 hover:border-cyan-400 hover:text-cyan-200 inline-flex items-center gap-1 shrink-0"
              >
                {copiedId === evt.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedId === evt.id ? 'Copied' : 'Copy Cmd'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
