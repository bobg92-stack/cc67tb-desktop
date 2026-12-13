import React, { useState } from 'react';
import { Copy, Check, RotateCw, AlertTriangle } from 'lucide-react';
import {
  BONANZA_CLI_CHEATSHEET,
  BONANZA_DASHBOARDS,
  BONANZA_KEYPAD_CONTROLS,
  BONANZA_SAFETY_RULES,
  BONANZA_SOFTWARE_TIERS,
  CAPTIONCALL_LANDMARKS,
  CAPTIONCALL_PHOTOS,
  ENCLOSURE_PHASES,
  PSOC_67TB_LINK_MODES,
  WIDEBAND_SDR_PRESETS,
} from '../data/benchData';

type SubTab = 'workstation' | 'sdr' | 'links' | 'cli_evidence';

const SUB_TABS: Array<{ id: SubTab; label: string }> = [
  { id: 'workstation', label: '67TB Controls & Apps' },
  { id: 'sdr', label: 'Wideband SDR & RF Plan' },
  { id: 'links', label: '4 PSoC Links & Enclosure' },
  { id: 'cli_evidence', label: 'CLI Cheat Sheet & PCB' },
];

export const CaptionCallView: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('workstation');
  const [dashboardFilter, setDashboardFilter] = useState<'Bonanza Bench Deck' | 'Hardware Control Center'>(
    'Bonanza Bench Deck'
  );
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('lora_915');
  const [selectedLinkId, setSelectedLinkId] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>(CAPTIONCALL_PHOTOS[0].id);
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activePreset =
    WIDEBAND_SDR_PRESETS.find((p) => p.id === selectedPresetId) || WIDEBAND_SDR_PRESETS[0];
  const activeLink =
    PSOC_67TB_LINK_MODES.find((m) => m.id === selectedLinkId) || PSOC_67TB_LINK_MODES[0];
  const activePhoto =
    CAPTIONCALL_PHOTOS.find((p) => p.id === selectedPhotoId) || CAPTIONCALL_PHOTOS[0];

  const filteredDashboardTabs = BONANZA_DASHBOARDS.filter((d) => d.app === dashboardFilter);
  const filteredTiers =
    tierFilter === 'ALL'
      ? BONANZA_SOFTWARE_TIERS
      : BONANZA_SOFTWARE_TIERS.filter((t) => t.tier === tierFilter);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            CaptionCall 67TB (&quot;Bonanza&quot;) &amp; Wideband RF / SDR Bench
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Live <span className="font-mono text-emerald-300">Debian 13 (Trixie armhf)</span> workstation on Linux{' '}
            <span className="font-mono text-slate-200">6.12.121</span> paired with the Host PC{' '}
            <span className="font-mono text-cyan-300">500 kHz – 1.7 GHz + 2.4 GHz</span> SDR Hub and{' '}
            <span className="font-mono text-amber-300">CY8CKIT-050B PSoC 5LP v2.2</span>.
          </p>
        </div>
        <span className="text-xs font-mono text-emerald-400 whitespace-nowrap">
          ● Live 2026-12-12 · Factory mmcblk1p3 Untouched
        </span>
      </div>

      {/* Live 4-Column Status Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-800 border border-slate-800 rounded-lg overflow-hidden">
        <div className="bg-[#0D111A] p-4">
          <div className="text-xs font-medium text-slate-400">67TB OS &amp; Compute</div>
          <div className="mt-1.5 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-emerald-400">6.12.121</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">Trixie</span>
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-400">
            i.MX6DL 792 MHz · 1 GB + 384M zram0
          </div>
        </div>

        <div className="bg-[#0D111A] p-4">
          <div className="text-xs font-medium text-slate-400">Storage &amp; Audio Interlock</div>
          <div className="mt-1.5 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-100">2.2 / 3.5</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">GB (66%)</span>
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-400">
            1.2 GB free · Safe Mute (-20 dB boot)
          </div>
        </div>

        <div className="bg-[#0D111A] p-4">
          <div className="text-xs font-medium text-slate-400">Dual-Homed LAN &amp; Services</div>
          <div className="mt-1.5 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-cyan-400">10.0.0.3</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">/24 + Wi-Fi</span>
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-400">
            MQTT :1883 · noVNC :6080 · bonanza/bonanza
          </div>
        </div>

        <div className="bg-[#0D111A] p-4">
          <div className="text-xs font-medium text-slate-400">Wideband SDR &amp; PSoC Bridges</div>
          <div className="mt-1.5 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-amber-400">:8090</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">HTTP + :1234</span>
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-400">
            500k–1.7G Hz (9 presets) · PSoC :5050
          </div>
        </div>
      </section>

      {/* Clean Segmented Sub-Tab Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3" role="tablist" aria-label="67TB and SDR views">
        {SUB_TABS.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-mono border transition-colors whitespace-nowrap ${
                active
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: 67TB CONTROLS, SAFETY, BUILT-IN APPS & TIERS 1-5       */}
      {/* ================================================================= */}
      {subTab === 'workstation' && (
        <div className="space-y-6">
          {/* Five Non-Negotiable Hardware Safety Rules */}
          <section className="bg-[#0D111A] border border-amber-500/35 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-amber-500/10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <h3 className="text-sm font-semibold text-amber-200">
                  Five Non-Negotiable 67TB, PSoC 5LP &amp; RF Hardware Safety Rules
                </h3>
              </div>
              <span className="text-xs font-mono text-amber-300 hidden sm:inline">
                ▲ Hold Speaker &gt;= 0.65 s for Emergency Mute
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-px bg-slate-800">
              {BONANZA_SAFETY_RULES.map((rule) => (
                <div key={rule.id} className="bg-[#0D111A] p-4 space-y-1.5">
                  <div className="text-xs font-mono text-amber-400 font-semibold">
                    0{rule.id} · CRITICAL
                  </div>
                  <div className="text-xs font-semibold text-slate-100 leading-snug">
                    {rule.title}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{rule.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Physical Keypad & Built-in Dashboards Split */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Physical Keypad, Buttons & Rotary Dial */}
            <div className="lg:col-span-6 bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800">
                <h3 className="text-base font-semibold text-slate-100">
                  Physical Keypad, Buttons &amp; Rotary Dial Map
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Single tap left-clicks everywhere; tapping any text field auto-opens Onboard keyboard via AT-SPI.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400 font-mono">
                      <th className="py-2.5 px-5">Control</th>
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-5">Desktop Behavior</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {BONANZA_KEYPAD_CONTROLS.map((row) => (
                      <tr key={`${row.control}-${row.action}`} className="hover:bg-slate-900/50">
                        <td className="py-2.5 px-5 font-mono font-medium text-cyan-300 whitespace-nowrap">
                          {row.control}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">
                          {row.action}
                        </td>
                        <td
                          className={`py-2.5 px-5 leading-relaxed ${
                            row.safety ? 'text-rose-300 font-medium' : 'text-slate-300'
                          }`}
                        >
                          {row.safety ? '▲ ' : ''}
                          {row.effect}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Built-in GTK Dashboards Switcher */}
            <div className="lg:col-span-6 bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">Built-In 67TB Dashboards</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Desktop icons &amp; Caption long-press (`&gt;= 0.65 s`) Hardware Control Center.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['Bonanza Bench Deck', 'Hardware Control Center'] as const).map((app) => (
                    <button
                      key={app}
                      onClick={() => setDashboardFilter(app)}
                      className={`px-2.5 py-1 text-xs font-mono border transition-colors ${
                        dashboardFilter === app
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-800 bg-[#090D15] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {app === 'Bonanza Bench Deck' ? 'Bench Deck (5)' : 'Control Center (4)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-800/80">
                {filteredDashboardTabs.map((item) => (
                  <div key={item.tab} className="px-5 py-3.5 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-cyan-300">{item.tab}</span>
                      <span className="text-[11px] font-mono text-slate-500">{item.app}</span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">{item.summary}</p>
                    <p className="text-xs text-slate-400 font-mono leading-relaxed">{item.highlights}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Tiers 1-5 Installed Software Directory */}
          <section className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  Installed Debian 13 Software Suite (Tiers 1–5)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  All 5 tiers occupy 2.2 GB / 3.5 GB eMMC (66% used, 1.2 GB free) with zero bloat.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'Tier 1', 'Tier 2–3', 'Tier 4', 'Tier 5'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTierFilter(t)}
                    className={`px-2.5 py-1 text-xs font-mono border transition-colors ${
                      tierFilter === t
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#090D15] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t === 'ALL' ? 'All Tiers' : t}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-800/80">
              {filteredTiers.map((tier) => (
                <div key={tier.tier} className="px-5 py-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-baseline">
                  <div className="lg:col-span-3">
                    <div className="text-xs font-mono font-semibold text-emerald-400">{tier.tier}</div>
                    <div className="text-sm font-medium text-slate-100 mt-0.5">{tier.category}</div>
                  </div>
                  <div className="lg:col-span-5 font-mono text-xs text-cyan-200 leading-relaxed">
                    {tier.packages.join(' · ')}
                  </div>
                  <div className="lg:col-span-4 text-xs text-slate-400 leading-relaxed">
                    {tier.notes}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: WIDEBAND SDR PRESET CONSOLE & 3-PHASE RF PLAN          */}
      {/* ================================================================= */}
      {subTab === 'sdr' && (
        <div className="space-y-6">
          {/* Interactive 9-Preset Wideband SDR Selector */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">
                    Wideband SDR Hub · 9 Tuned Presets (500 kHz – 1.7 GHz)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Select any band preset to inspect antenna routing, demodulator pipeline, and exact 67TB CLI command.
                  </p>
                </div>
                <span className="text-xs font-mono text-cyan-400">rf_bench_hub.py :8090</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400 font-mono">
                      <th className="py-2.5 px-5">Preset ID</th>
                      <th className="py-2.5 px-3">Service</th>
                      <th className="py-2.5 px-3 text-right">Frequency (MHz)</th>
                      <th className="py-2.5 px-3">Mode</th>
                      <th className="py-2.5 px-5">Band</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {WIDEBAND_SDR_PRESETS.map((preset) => {
                      const active = preset.id === activePreset.id;
                      return (
                        <tr
                          key={preset.id}
                          onClick={() => setSelectedPresetId(preset.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-cyan-500/15' : 'hover:bg-slate-900/50'
                          }`}
                        >
                          <td className="py-2.5 px-5 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                            {active ? '▸ ' : ''}
                            {preset.id}
                          </td>
                          <td className="py-2.5 px-3 text-slate-100 whitespace-nowrap">{preset.label}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                            {preset.freqMhz}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-amber-300 whitespace-nowrap">
                            {preset.mode}
                          </td>
                          <td className="py-2.5 px-5 font-mono text-slate-400 whitespace-nowrap">
                            {preset.band}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Active Preset Inspector & Command Builder */}
            <div className="lg:col-span-5 bg-[#0D111A] border border-slate-800 rounded-lg p-5 space-y-4">
              <div className="border-b border-slate-800 pb-3">
                <div className="text-xs font-mono text-cyan-400">
                  Selected Preset · {activePreset.band}
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold text-slate-100">{activePreset.label}</h3>
                  <span className="font-mono tabular-nums text-lg font-semibold text-cyan-300">
                    {activePreset.freqMhz} <span className="text-xs text-slate-400">MHz</span>
                  </span>
                </div>
                <div className="text-xs font-mono text-amber-300 mt-1">
                  Demodulation: {activePreset.mode} · 256-bin Hanning FFT + 22050 Hz PCM
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-slate-400 font-medium">Recommended Antenna Path</div>
                  <div className="mt-1 font-mono text-slate-200 leading-relaxed">{activePreset.antenna}</div>
                </div>
                <div>
                  <div className="text-slate-400 font-medium">DSP &amp; Decoder Pipeline</div>
                  <div className="mt-1 text-slate-300 leading-relaxed">{activePreset.decodeHint}</div>
                </div>
              </div>

              {activePreset.id === 'hf_am_swl' && (
                <div className="p-3 border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 leading-relaxed">
                  <span className="font-semibold">✖ Strictly RX-Only:</span> Never connect any transmitter (SX1262, Wi-Fi, ESP32, RingNet) to the powered JFET telescopic whip — TX RF voltage destroys the JFET input immediately.
                </div>
              )}

              {activePreset.id === 'fm_bcast' && (
                <div className="p-3 border border-amber-500/40 bg-amber-500/10 text-xs text-amber-200 leading-relaxed">
                  <span className="font-semibold">▲ Audio Safety:</span> 67TB boots muted. Explicitly route safe handset audio (`sudo bonanza-hw audio handset`) before passing `--audio`.
                </div>
              )}

              <div className="border border-slate-800 bg-[#070A11] rounded overflow-hidden">
                <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">Run on CaptionCall 67TB (10.0.0.3)</span>
                  <button
                    onClick={() => handleCopy('sdr-preset-cmd', activePreset.cliCmd)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
                  >
                    {copiedId === 'sdr-preset-cmd' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3 text-xs font-mono text-slate-100 overflow-x-auto">
                  <code>{activePreset.cliCmd}</code>
                </pre>
              </div>

              <div className="border border-slate-800 bg-[#070A11] rounded overflow-hidden">
                <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">Host PC Launcher (10.0.0.1 · Zero Sudo)</span>
                  <button
                    onClick={() =>
                      handleCopy(
                        'sdr-host-start',
                        '/home/bg9211014/lpc1788_workspace/rf_bench/start_rf_bench.sh --with-psoc'
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
                  >
                    {copiedId === 'sdr-host-start' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3 text-xs font-mono text-slate-300 overflow-x-auto">
                  <code>/home/bg9211014/lpc1788_workspace/rf_bench/start_rf_bench.sh --with-psoc</code>
                </pre>
              </div>
            </div>
          </section>

          {/* 3-Phase RF & Single-Enclosure Integration Plan */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-2">
              <h3 className="text-base font-semibold text-slate-100">
                Ordered 3-Phase RF &amp; Single-Enclosure Upgrade Roadmap
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Phase 1 ($0 Today) -&gt; Phase 2 (~$40 RTL-SDR V4) -&gt; Phase 3 (~$25 ESP32-D MQTT RF Hub)
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {ENCLOSURE_PHASES.map((phase) => (
                <div
                  key={phase.phase}
                  className="bg-[#0D111A] border border-slate-800 rounded-lg p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2 border-b border-slate-800 pb-2.5">
                      <span className="text-xs font-mono font-semibold text-cyan-400">{phase.phase}</span>
                      <span className="text-xs font-mono text-emerald-400">{phase.cost}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-100 leading-snug">{phase.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{phase.summary}</p>
                    <ul className="space-y-2 text-xs text-slate-300 list-disc list-inside">
                      {phase.steps.map((s, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 leading-relaxed">
                    <span className="font-mono font-semibold text-amber-300">▲ Guardrail: </span>
                    {phase.guardrail}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: ALL 4 PSOC-TO-67TB LINK MODES & ENCLOSURE WIRING       */}
      {/* ================================================================= */}
      {subTab === 'links' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: 4-Method Selector */}
            <div className="lg:col-span-5 space-y-2.5">
              <div className="pb-1">
                <h3 className="text-base font-semibold text-slate-100">
                  All 4 Ways to Link PSoC 5LP &lt;-&gt; CaptionCall 67TB
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Ordered safest first. Select a mode to inspect wiring, voltage checks, and `psoc-cli` commands.
                </p>
              </div>

              {PSOC_67TB_LINK_MODES.map((mode) => {
                const active = mode.id === activeLink.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => setSelectedLinkId(mode.id)}
                    className={`w-full text-left p-4 border rounded-lg transition-colors ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/10'
                        : 'border-slate-800 bg-[#0D111A] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-cyan-300">{mode.name}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-slate-400">{mode.badge}</span>
                      <span
                        className={
                          mode.safetyLevel.startsWith('Direct') ? 'text-amber-300' : 'text-emerald-400'
                        }
                      >
                        {mode.safetyLevel.startsWith('Direct') ? '▲ ' : '● '}
                        {mode.safetyLevel}
                      </span>
                    </div>
                  </button>
                );
              })}

              <div className="p-4 border border-slate-800 bg-[#090D15] rounded-lg text-xs text-slate-300 space-y-1.5">
                <div className="font-mono font-semibold text-cyan-300">
                  SW2 1-Second USB Personality Rescue
                </div>
                <p className="leading-relaxed text-slate-400">
                  If PSoC USB (<span className="font-mono text-slate-200">/dev/ttyACM0</span>) disappears after switching to{' '}
                  <span className="font-mono text-slate-200">SUMP / SERPROG / BITBANG / BUSPIRATE</span>, hold physical button{' '}
                  <span className="font-mono text-amber-300">SW2 (P6[1])</span> on the CY8CKIT-050B for{' '}
                  <span className="font-mono text-slate-200">1 full second</span> to snap back to{' '}
                  <span className="font-mono text-emerald-300">RPC</span> mode.
                </p>
              </div>
            </div>

            {/* Right: Selected Link Method Blueprint */}
            <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 rounded-lg p-6 space-y-5">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-mono text-cyan-400">
                  Bench Deck Transport: {activeLink.transport}
                </div>
                <h3 className="text-lg font-semibold text-slate-100 mt-1">{activeLink.name}</h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{activeLink.bestFor}</p>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-mono font-semibold text-slate-200">Setup &amp; Wiring Checklist</div>
                <ol className="space-y-2 text-xs text-slate-300 list-decimal list-inside">
                  {activeLink.wiring.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {activeLink.caution && (
                <div className="p-3.5 border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 leading-relaxed">
                  <span className="font-mono font-semibold text-rose-300">✖ Critical Bus Warning: </span>
                  {activeLink.caution}
                </div>
              )}

              <div className="border border-slate-800 bg-[#070A11] rounded overflow-hidden">
                <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">Verify Link on 67TB Terminal</span>
                  <button
                    onClick={() => handleCopy(`link-${activeLink.id}`, activeLink.cliCommand)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
                  >
                    {copiedId === `link-${activeLink.id}` ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy Command
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 text-xs font-mono text-slate-100 overflow-x-auto">
                  <code>{activeLink.cliCommand}</code>
                </pre>
              </div>
            </div>
          </section>

          {/* Single-Enclosure Internal Wiring Matrix */}
          <section className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  Single-Enclosure Internal Wiring Matrix (Port D Internal · Port E External)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Keeps LPC1788 J22 USB-A (Wi-Spy) &amp; PSoC J2 USB-B (Host PC) exposed outside while protecting all external probe leads.
                </p>
              </div>
              <span className="text-xs font-mono text-amber-300">▲ Set CY8CKIT J10 &amp; J11 = 3.3 V First</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400 font-mono">
                    <th className="py-3 px-5">Subsystem Link</th>
                    <th className="py-3 px-4">Source Pins</th>
                    <th className="py-3 px-4">Destination Pins</th>
                    <th className="py-3 px-5">Protection &amp; Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  <tr className="hover:bg-slate-900/50">
                    <td className="py-3 px-5 font-medium text-slate-100 whitespace-nowrap">PSoC &lt;-&gt; LPC I2C0 (0x58)</td>
                    <td className="py-3 px-4 font-mono text-cyan-300">Port D Pin 34 (SCL) · Pin 33 (SDA) · Pin 37/40 (GND)</td>
                    <td className="py-3 px-4 font-mono text-slate-200">LPC1788 J15-9 · J15-10 · J15-1</td>
                    <td className="py-3 px-5 text-slate-300">CY8CKIT J10/J11 MUST be 3.3 V (pins 1–2). Leaves P12[2..7] free for SIO UniProbe.</td>
                  </tr>
                  <tr className="hover:bg-slate-900/50">
                    <td className="py-3 px-5 font-medium text-slate-100 whitespace-nowrap">Internal +5 V Power Split</td>
                    <td className="py-3 px-4 font-mono text-cyan-300">LPC1788 J23 Pin 1 (+5 V) · Pin 2 (GND)</td>
                    <td className="py-3 px-4 font-mono text-slate-200">PSoC Port D Pin 38 (V5.0) · Pin 40 (GND)</td>
                    <td className="py-3 px-5 text-slate-300">22 AWG / doubled leads off 5 V 3 A wall supply; Port D V5.0 protected by onboard MOSFETs Q1/Q3.</td>
                  </tr>
                  <tr className="hover:bg-slate-900/50">
                    <td className="py-3 px-5 font-medium text-slate-100 whitespace-nowrap">External Front-Panel Probe</td>
                    <td className="py-3 px-4 font-mono text-cyan-300">CY8CKIT NO LOAD pads J23, J20, J17, J13</td>
                    <td className="py-3 px-4 font-mono text-slate-200">Port E (P1) Pins 10, 20, 30, 36 + VSSD</td>
                    <td className="py-3 px-5 text-slate-300">4x 470Ω inline resistors (W0..W3) + 2x 220Ω (W4..W5) + solid direct GND wire.</td>
                  </tr>
                  <tr className="hover:bg-slate-900/50">
                    <td className="py-3 px-5 font-medium text-slate-100 whitespace-nowrap">RingNet C50 Internal Dock</td>
                    <td className="py-3 px-4 font-mono text-amber-300">LPC1788 J15-1, 2, 6, 11</td>
                    <td className="py-3 px-4 font-mono text-slate-200">RingNet CN1 GND, VCC, SWCLK, SWDIO</td>
                    <td className="py-3 px-5 text-slate-300">Remove BAT+/-; keep SX1262 TX &lt;= +14 dBm on J15-2; unplug temp J15-&gt;PSoC J3 first.</td>
                  </tr>
                  <tr className="hover:bg-slate-900/50">
                    <td className="py-3 px-5 font-medium text-slate-100 whitespace-nowrap">Optional ESP32-D RF Hub</td>
                    <td className="py-3 px-4 font-mono text-emerald-300">J23 +5 V (&gt;= 500 mA) + J15-7/8 UART2</td>
                    <td className="py-3 px-4 font-mono text-slate-200">ESP32 VIN/GND + 3.3 V UART + HMC241/PE4302/AD8317</td>
                    <td className="py-3 px-5 text-slate-300">NEVER power ESP32-D from J15-2 (250 mA max). Ensure LPC1788 JP6 jumpers closed.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 4: COPYABLE CLI CHEAT SHEET & VERIFIED PCB PHOTO EVIDENCE */}
      {/* ================================================================= */}
      {subTab === 'cli_evidence' && (
        <div className="space-y-8">
          {/* Quick Copyable CLI Cheat Sheet */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {BONANZA_CLI_CHEATSHEET.map((group) => (
              <div key={group.id} className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden flex flex-col">
                <div className="px-5 py-3.5 border-b border-slate-800 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-cyan-400">{group.host}</div>
                    <h4 className="text-sm font-semibold text-slate-100 mt-0.5">{group.title}</h4>
                    <p className="text-xs text-slate-400 mt-1">{group.description}</p>
                  </div>
                  <button
                    onClick={() => handleCopy(group.id, group.commands)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono border border-slate-700 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 shrink-0"
                  >
                    {copiedId === group.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 flex-1 overflow-x-auto text-xs font-mono text-slate-200 bg-[#070A11] leading-relaxed">
                  <code>{group.commands}</code>
                </pre>
              </div>
            ))}
          </section>

          {/* Bench Photo Evidence Inspector + Verified Landmarks */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-[#0D111A] border border-slate-800 rounded-lg p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Bench Photo Evidence ({CAPTIONCALL_PHOTOS.length} Captures)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    2015 CaptionCall 67TB PCB landmarks &amp; early bring-up captures.
                  </p>
                </div>
                <button
                  onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono border border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Rotate {rotateDeg}°
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {CAPTIONCALL_PHOTOS.map((photo, idx) => (
                  <button
                    key={photo.id}
                    onClick={() => {
                      setSelectedPhotoId(photo.id);
                      setRotateDeg(0);
                    }}
                    className={`px-2.5 py-1 text-xs font-mono border transition-colors ${
                      activePhoto.id === photo.id
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#090D15] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    0{idx + 1} · {photo.tag} ·{' '}
                    {photo.id === 'pcb-overview'
                      ? 'Mainboard'
                      : photo.id === 'pcb-right-j23'
                      ? 'J23 / Touch'
                      : photo.id === 'pcb-side-flex'
                      ? 'Side Flex'
                      : photo.id === 'lcd-prog-main'
                      ? 'PROG 0mV'
                      : 'TERM 00s'}
                  </button>
                ))}
              </div>

              <div className="bg-[#05080F] border border-slate-800 rounded overflow-hidden flex items-center justify-center h-[320px] p-2">
                <img
                  src={activePhoto.url}
                  alt={activePhoto.title}
                  style={{ transform: `rotate(${rotateDeg}deg)` }}
                  className="max-h-full max-w-full object-contain transition-transform duration-200"
                />
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800">
                <div className="text-sm font-medium text-slate-100">{activePhoto.title}</div>
                <p className="text-xs text-slate-400 mt-1">{activePhoto.caption}</p>
                <ul className="mt-2.5 space-y-1 text-xs text-slate-300 list-disc list-inside">
                  {activePhoto.findings.map((f, i) => (
                    <li key={i} className="leading-relaxed">
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Verified 67TB PCB Landmarks Table */}
            <div className="lg:col-span-6 bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800">
                <h3 className="text-sm font-semibold text-slate-100">
                  Verified 67TB Hardware &amp; Live OS Landmarks
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Confirmed live on your 2015 board; factory backups archived at ~/captioncall_backups/.
                </p>
              </div>
              <div className="divide-y divide-slate-800/80 text-xs">
                {CAPTIONCALL_LANDMARKS.map((lm) => (
                  <div key={lm.designator} className="px-5 py-3 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-mono font-semibold text-cyan-300">{lm.designator}</span>
                      <span className="font-mono text-emerald-400">● {lm.status}</span>
                    </div>
                    <div className="text-slate-100 font-medium">{lm.component}</div>
                    <div className="text-slate-400 leading-relaxed">{lm.notes}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
