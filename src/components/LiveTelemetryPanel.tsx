import React, { useMemo, useState } from 'react';
import { Activity, Monitor, Radio, RefreshCw, Sparkles, Terminal } from 'lucide-react';
import {
  decodeLa16Words,
  parseScopeCsv,
} from '../utils/advancedBenchEngine';

interface LiveTelemetryPanelProps {
  localBridgeUrl: string;
  localBridgeStatus: 'unknown' | 'connected' | 'offline';
  onEscalateToAi: (prompt: string) => void;
}

const SAMPLE_LA_SPI = '4,0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3,4';
const SDR_PRESETS = [
  { label: 'US915 LoRa Mesh', freqMhz: '906.875', bw: '250 kHz' },
  { label: '433 ISM Sensors', freqMhz: '433.920', bw: '200 kHz' },
  { label: '2m Amateur', freqMhz: '146.520', bw: '25 kHz' },
  { label: 'NOAA Weather', freqMhz: '162.550', bw: '25 kHz' },
  { label: 'Airband AM', freqMhz: '121.500', bw: '12.5 kHz' },
  { label: 'ADS-B 1090', freqMhz: '1090.000', bw: '2.0 MHz' },
];

export const LiveTelemetryPanel: React.FC<LiveTelemetryPanelProps> = ({
  localBridgeUrl,
  localBridgeStatus,
  onEscalateToAi,
}) => {
  const [scopeCsv, setScopeCsv] = useState('');
  const [cursorA, setCursorA] = useState(16);
  const [cursorB, setCursorB] = useState(48);

  const [laWordsText, setLaWordsText] = useState(SAMPLE_LA_SPI);
  const [laProto, setLaProto] = useState<'SPI' | 'I2C'>('SPI');

  const [selectedPreset, setSelectedPreset] = useState(SDR_PRESETS[0]);
  const [bridgeLog, setBridgeLog] = useState<string>('Ready. Connect Kali Bridge (:8765) for live PSoC DMM, SDR :8090, and LPC1788 screen.bmp telemetry.');
  const [screenNonce, setScreenNonce] = useState<number>(0);

  const scope = useMemo(() => parseScopeCsv(scopeCsv), [scopeCsv]);
  const sampleA = scope.samples[Math.min(cursorA, scope.samples.length - 1)] ?? scope.samples[0];
  const sampleB = scope.samples[Math.min(cursorB, scope.samples.length - 1)] ?? scope.samples[scope.samples.length - 1];

  const laDecode = useMemo(() => {
    const words = laWordsText
      .split(/[\s,;]+/)
      .map((w) => Number(w.trim()))
      .filter((n) => Number.isFinite(n));
    return decodeLa16Words(words, laProto);
  }, [laWordsText, laProto]);

  const buildPolyline = (pick: (s: (typeof scope.samples)[number]) => number, maxMv: number) => {
    const w = 600;
    const h = 150;
    return scope.samples
      .map((s, idx) => {
        const x = scope.samples.length > 1 ? (idx / (scope.samples.length - 1)) * w : 0;
        const y = h - Math.max(4, Math.min(h - 4, (pick(s) / Math.max(1, maxMv)) * (h - 12) + 6));
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const maxMv = Math.max(5200, scope.ch1MaxMv + 300, scope.ch2MaxMv + 300);

  const runLiveBridgePoll = async (action: string, label: string) => {
    setBridgeLog(`Running ${label} via ${localBridgeUrl}...`);
    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as { ok?: boolean; stdout?: string; stderr?: string; error?: string };
      setBridgeLog(
        `[${label}] ${data.ok ? 'OK' : 'WARN'}\n${(data.stdout || data.stderr || data.error || 'No output').trim()}`
      );
    } catch {
      setBridgeLog(`[${label}] Kali Bridge (:8765) offline. Run lpc5lp-bench start on Kali for live polling.`);
    }
  };

  return (
    <section className="space-y-5">
      {/* Dual-SAR Scope + Cursor Deltas */}
      <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-[11px] font-mono text-cyan-400">
              PSoC 5LP v2.2 Dual-SAR Scope (P3[6..7] · {scope.sampleRateKsps} kS/s · {scope.sampleCount} pts)
            </div>
            <h2 className="text-sm font-semibold text-slate-100">
              Interactive Waveform Viewer, Cursor Deltas &amp; CSV Import
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void runLiveBridgePoll('psoc_dmm_read', 'PSoC DMM Read')}
              className="px-2.5 py-1.5 text-[11px] font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400"
            >
              Poll Live PSoC DMM
            </button>
            <button
              type="button"
              onClick={() =>
                onEscalateToAi(
                  `Analyze this PSoC 5LP Dual-SAR scope capture:\nSamples=${scope.sampleCount}, Rate=${scope.sampleRateKsps} kS/s, CH1=${scope.ch1MinMv}..${scope.ch1MaxMv} mV (Vpp ${scope.ch1VppMv} mV, est ${scope.estFreqHz} Hz), CH2=${scope.ch2MinMv}..${scope.ch2MaxMv} mV.\nCursor delta: dT=${(sampleB.timeUs - sampleA.timeUs).toFixed(2)} us, dV1=${sampleB.ch1Mv - sampleA.ch1Mv} mV.`
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
            >
              <Sparkles className="w-3 h-3" />
              AI Decode Capture
            </button>
          </div>
        </div>

        {/* SVG Oscilloscope Canvas */}
        <div className="bg-[#05080F] border border-slate-800 p-3">
          <svg
            viewBox="0 0 600 150"
            className="w-full h-40 block"
            role="img"
            aria-label="PSoC 5LP Dual-SAR Oscilloscope Trace"
          >
            {[30, 60, 90, 120].map((y) => (
              <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#1E293B" strokeDasharray="3 3" strokeWidth="1" />
            ))}
            {[100, 200, 300, 400, 500].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="150" stroke="#1E293B" strokeDasharray="3 3" strokeWidth="1" />
            ))}
            <polyline fill="none" stroke="#22D3EE" strokeWidth="2" points={buildPolyline((s) => s.ch1Mv, maxMv)} />
            <polyline fill="none" stroke="#F59E0B" strokeWidth="1.6" points={buildPolyline((s) => s.ch2Mv, maxMv)} />
          </svg>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-3 border-t border-slate-800/80 text-[11px] font-mono">
            <div>
              <span className="text-cyan-400">CH1 Vpp:</span> {scope.ch1VppMv} mV ({scope.ch1MinMv}..{scope.ch1MaxMv})
            </div>
            <div>
              <span className="text-amber-300">CH2 Vpp:</span> {scope.ch2VppMv} mV
            </div>
            <div>
              <span className="text-emerald-400">Est Freq:</span> {scope.estFreqHz} Hz
            </div>
            <div>
              <span className="text-slate-300">dT / dV1:</span> {(sampleB.timeUs - sampleA.timeUs).toFixed(1)} µs ·{' '}
              {sampleB.ch1Mv - sampleA.ch1Mv} mV
            </div>
          </div>
        </div>

        {/* Cursor Controls & CSV Paste */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs font-mono">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Cursor A (#{cursorA}): {sampleA.timeUs} µs</span>
              <input
                type="range"
                aria-label="Scope cursor A"
                min={0}
                max={Math.max(1, scope.samples.length - 1)}
                value={cursorA}
                onChange={(e) => setCursorA(Number(e.target.value))}
                className="w-36 accent-cyan-400"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Cursor B (#{cursorB}): {sampleB.timeUs} µs</span>
              <input
                type="range"
                aria-label="Scope cursor B"
                min={0}
                max={Math.max(1, scope.samples.length - 1)}
                value={cursorB}
                onChange={(e) => setCursorB(Number(e.target.value))}
                className="w-36 accent-amber-400"
              />
            </div>
          </div>
          <div className="lg:col-span-7">
            <textarea
              aria-label="Paste PSoC scope.csv rows"
              rows={2}
              value={scopeCsv}
              onChange={(e) => setScopeCsv(e.target.value)}
              placeholder="Paste /mnt/sdcard/logs/scope.csv lines (time_us,ch1_mv,ch2_mv) to plot real captures..."
              className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-[11px] font-mono text-slate-200 placeholder:text-slate-500"
            />
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Split: LA16 Protocol Decoder + Device Mirror & Wideband SDR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LA16 Protocol Decoder */}
        <div className="lg:col-span-6 bg-[#0D111A] border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              LA16 Protocol Decoder (SPI / I²C)
            </h3>
            <div className="flex gap-1 text-[11px] font-mono">
              {(['SPI', 'I2C'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setLaProto(p)}
                  className={`px-2 py-0.5 border ${
                    laProto === p
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 text-slate-400'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <textarea
            aria-label="LA16 sample bitmask words"
            rows={2}
            value={laWordsText}
            onChange={(e) => setLaWordsText(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
          />
          <div className="p-2.5 bg-[#070A11] border border-slate-800 text-xs font-mono space-y-1">
            <div className="text-emerald-300">{laDecode.summary}</div>
            <div className="text-cyan-300 break-all">
              Bytes: {laDecode.decodedBytes.length > 0 ? laDecode.decodedBytes.join(' ') : '(none)'}
            </div>
          </div>
        </div>

        {/* Wideband SDR (:8090) + LPC1788 Screen Mirror + Bridge Output */}
        <div className="lg:col-span-6 bg-[#0D111A] border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              Wideband SDR (:8090) &amp; LPC1788 Screen Mirror
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Bridge: <span className={localBridgeStatus === 'connected' ? 'text-emerald-400' : 'text-amber-300'}>{localBridgeStatus.toUpperCase()}</span>
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SDR_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setSelectedPreset(p)}
                className={`px-2 py-1 text-[11px] font-mono border ${
                  selectedPreset.label === p.label
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#070A11] text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.label} ({p.freqMhz} MHz)
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void runLiveBridgePoll('sdr_status', 'SDR Hub :8090 Status')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400"
            >
              <RefreshCw className="w-3 h-3" />
              Poll SDR :8090
            </button>
            <button
              type="button"
              onClick={() => {
                setScreenNonce((n) => n + 1);
                void runLiveBridgePoll('lpc_screen_check', 'LPC 10.0.0.2/screen.bmp');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400"
            >
              <Monitor className="w-3 h-3" />
              Probe LPC Screen ({screenNonce})
            </button>
            <button
              type="button"
              onClick={() => void runLiveBridgePoll('bonanza_status', '67TB MQTT/Status')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400"
            >
              <Terminal className="w-3 h-3" />
              Poll 67TB :1883/Status
            </button>
          </div>

          <pre className="p-2.5 bg-[#05080F] border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-28 whitespace-pre-wrap">
            {`Active SDR Preset: ${selectedPreset.label} @ ${selectedPreset.freqMhz} MHz (BW ${selectedPreset.bw})\n${bridgeLog}`}
          </pre>
        </div>
      </div>
    </section>
  );
};
