import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import {
  BenchWiringConfig,
  DEFAULT_SAFE_WIRING,
  WIRING_MODE_SPECS,
  WiringModeId,
  evaluateWiringSafety,
} from '../utils/advancedBenchEngine';

interface WiringSafetyMatrixProps {
  onEscalateToAi: (prompt: string) => void;
}

const MODE_IDS: WiringModeId[] = [
  'psoc_usb_rpc',
  'psoc_swd_flash',
  'ringnet_swd_radio',
  'bonanza_j5_tftp',
  'bonanza_i2c2_portd',
  'esp32_rf_hub',
];

export const WiringSafetyMatrix: React.FC<WiringSafetyMatrixProps> = ({ onEscalateToAi }) => {
  const [config, setConfig] = useState<BenchWiringConfig>(DEFAULT_SAFE_WIRING);

  const report = useMemo(() => evaluateWiringSafety(config), [config]);

  const toggleMode = (mode: WiringModeId) => {
    setConfig((prev) => ({
      ...prev,
      activeModes: prev.activeModes.includes(mode)
        ? prev.activeModes.filter((m) => m !== mode)
        : [...prev.activeModes, mode],
    }));
  };

  return (
    <section className="space-y-5">
      {/* Status Banner */}
      <div
        className={`p-4 border flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between ${
          report.safeToPower
            ? 'border-emerald-500/40 bg-emerald-500/10'
            : 'border-rose-500/50 bg-rose-500/10'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {report.safeToPower ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="text-sm font-semibold text-slate-100">
              {report.safeToPower
                ? 'SAFE TO POWER — Zero Critical Wiring or Voltage Conflicts'
                : `DO NOT POWER ON — ${report.conflicts.length} Hardware Hazard(s) Detected`}
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Toggle your planned cables, jumpers, and power rails below before energizing LPC1788, CY8CKIT-050B, RingNet C50, CaptionCall 67TB, or ESP32-D.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setConfig(DEFAULT_SAFE_WIRING)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset to Safe Bench Preset
          </button>
          <button
            type="button"
            onClick={() =>
              onEscalateToAi(
                `Audit my active bench wiring configuration:\nActive Links: ${config.activeModes.join(', ')}\nJ10/J11=${config.psocJ10J11Voltage}, RingNet TX=+${config.ringnetTxDbm} dBm, ESP32 rail=${config.esp32PowerRail}\nConflicts detected: ${report.conflicts.map((c) => c.title).join('; ') || 'None'}. Give me the exact safe step-by-step wiring order.`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Wiring Check
          </button>
        </div>
      </div>

      {/* Controls Grid: Active Connections + Physical Jumpers & Rails */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            1. Select Active Inter-Board Cables / Harnesses
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MODE_IDS.map((mode) => {
              const active = config.activeModes.includes(mode);
              const spec = WIRING_MODE_SPECS[mode];
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => toggleMode(mode)}
                  className={`p-3 border text-left transition-colors ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/10'
                      : 'border-slate-800 bg-[#070A11] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-100">{spec.label}</span>
                    <span className={`text-[10px] font-mono ${active ? 'text-cyan-300' : 'text-slate-500'}`}>
                      {active ? 'WIRED' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{spec.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0D111A] border border-slate-800 p-4 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-slate-100">2. Physical Jumpers, Power Rails &amp; RF Interlocks</h2>

          <div className="space-y-2.5 font-mono">
            <div className="flex items-center justify-between gap-2 p-2.5 border border-slate-800 bg-[#070A11]">
              <span className="text-slate-300">CY8CKIT J10 &amp; J11 Voltage</span>
              <div className="flex gap-1">
                {(['3.3V', '5.0V'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, psocJ10J11Voltage: v }))}
                    className={`px-2 py-0.5 border ${
                      config.psocJ10J11Voltage === v
                        ? v === '3.3V'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 border border-slate-800 bg-[#070A11]">
              <span className="text-slate-300">RingNet TX Power (dBm)</span>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  aria-label="RingNet TX power dBm"
                  min={0}
                  max={22}
                  value={config.ringnetTxDbm}
                  onChange={(e) => setConfig((p) => ({ ...p, ringnetTxDbm: Number(e.target.value) }))}
                  className="w-24 accent-cyan-400"
                />
                <span className={config.ringnetTxDbm > 14 ? 'text-amber-300 font-semibold' : 'text-emerald-300'}>
                  +{config.ringnetTxDbm} dBm
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 border border-slate-800 bg-[#070A11]">
              <span className="text-slate-300">ESP32-D Power Source</span>
              <select
                aria-label="ESP32 power source"
                value={config.esp32PowerRail}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, esp32PowerRail: e.target.value as 'J23_5V_500mA' | 'J15_2_3V3' }))
                }
                className="px-2 py-1 bg-[#0D111A] border border-slate-700 text-slate-100"
              >
                <option value="J23_5V_500mA">J23 +5 V (&gt;= 500 mA)</option>
                <option value="J15_2_3V3">LPC J15-2 +3.3 V (Unsafe!)</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 border border-slate-800 bg-[#070A11]">
              <span className="text-slate-300">67TB Power Input</span>
              <select
                aria-label="67TB power input"
                value={config.bonanzaPowerSource}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, bonanzaPowerSource: e.target.value as 'J7_12V_BARREL' | 'J5_VCC_FEED' }))
                }
                className="px-2 py-1 bg-[#0D111A] border border-slate-700 text-slate-100"
              >
                <option value="J7_12V_BARREL">J7 12 V Barrel Jack</option>
                <option value="J5_VCC_FEED">Feed VCC on J5 (Unsafe!)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {(
                [
                  ['psocP02P04Touched', 'P0[2]/P0[4] Wired'],
                  ['ringnetBatteryAttached', 'RingNet BAT+/- On'],
                  ['jfetWhipTxArmed', 'TX into JFET Whip'],
                  ['psocUniprobeAutoOn67tb', 'UniProbe AUTO on 67TB'],
                ] as const
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex items-center gap-2 p-2 border border-slate-800 bg-[#070A11] cursor-pointer text-[11px] text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={config[field]}
                    onChange={(e) => setConfig((p) => ({ ...p, [field]: e.target.checked }))}
                    className="accent-rose-400"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Conflict Findings */}
      {report.conflicts.length > 0 && (
        <div className="space-y-2" data-testid="wiring-conflicts">
          {report.conflicts.map((c) => (
            <div
              key={c.id}
              className={`p-3.5 border text-xs flex items-start gap-2.5 ${
                c.severity === 'critical'
                  ? 'border-rose-500/45 bg-rose-500/10 text-rose-100'
                  : 'border-amber-500/45 bg-amber-500/10 text-amber-100'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold">{c.title}</div>
                <div className="opacity-90">{c.detail}</div>
                <div className="font-mono text-[11px] text-emerald-200 pt-0.5">Fix: {c.fix}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Pin-to-Pin Hookup Table */}
      <div className="bg-[#0D111A] border border-slate-800 overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-800 text-xs font-semibold text-slate-100">
          Verified Pin-to-Pin Hookup Map ({report.activeLinks.length} active wire group(s))
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400">
              <th className="py-2.5 px-4">Source</th>
              <th className="py-2.5 px-4">Target</th>
              <th className="py-2.5 px-4">Signal</th>
              <th className="py-2.5 px-4">Rail</th>
              <th className="py-2.5 px-4">Safety Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 font-mono text-[11px]">
            {report.activeLinks.map((lnk, idx) => (
              <tr key={idx} className="hover:bg-slate-900/40">
                <td className="py-2.5 px-4 text-cyan-300">
                  {lnk.sourceBoard} · {lnk.sourcePin}
                </td>
                <td className="py-2.5 px-4 text-emerald-300">
                  {lnk.targetBoard} · {lnk.targetPin}
                </td>
                <td className="py-2.5 px-4 text-slate-200">{lnk.signal}</td>
                <td className="py-2.5 px-4 text-amber-300">{lnk.voltage}</td>
                <td className="py-2.5 px-4 text-slate-400 font-sans text-xs">{lnk.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
