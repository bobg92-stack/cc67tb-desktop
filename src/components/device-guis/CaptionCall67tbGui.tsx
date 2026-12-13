import React, { useMemo, useState } from 'react';
import { ShieldAlert, VolumeX, Keyboard } from 'lucide-react';
import {
  BonanzaAudioRoute,
  BonanzaCtrlTab,
  BonanzaDeckTab,
  BonanzaLedKey,
  CpuGovernor,
  Esp32RfPort,
  MeshPreset,
  PsocBusIoMode,
  PsocTransportMode,
  PsocUsbPersonality,
  UnifiedAction,
  UnifiedBenchState,
} from '../../utils/unifiedBenchState';

interface CaptionCall67tbGuiProps {
  state: UnifiedBenchState;
  dispatch: React.Dispatch<UnifiedAction>;
  onOpenLpcStudio: () => void;
}

const DECK_TABS: Array<{ id: BonanzaDeckTab; label: string }> = [
  { id: 'PSOC', label: 'PSoC 5LP Lab' },
  { id: 'LPC', label: 'LPC1788 Console' },
  { id: 'RFSPEC', label: 'RF Spectrum' },
  { id: 'LORA_MQTT', label: 'LoRa & MQTT' },
  { id: 'PHONE_APPS', label: 'Phone & Apps' },
];

const CTRL_TABS: Array<{ id: BonanzaCtrlTab; label: string }> = [
  { id: 'SYSTEM', label: 'System & Perf' },
  { id: 'DISPLAY_LED', label: 'Display & LEDs' },
  { id: 'AUDIO_SAFETY', label: 'Audio & Safety' },
  { id: 'PSTN_BENCH', label: 'PSTN & Bench' },
];

const LED_LIST: Array<{ key: BonanzaLedKey; label: string; activeClass: string }> = [
  { key: 'keypad_backlight', label: 'keypad_backlight', activeClass: 'bg-slate-200 text-slate-950 border-slate-300' },
  { key: 'blue_caption', label: 'blue_caption', activeClass: 'bg-sky-500/30 text-sky-200 border-sky-400' },
  { key: 'green_caption', label: 'green_caption', activeClass: 'bg-emerald-500/30 text-emerald-200 border-emerald-400' },
  { key: 'red_caption', label: 'red_caption', activeClass: 'bg-rose-500/30 text-rose-200 border-rose-400' },
  { key: 'warning', label: 'warning_led', activeClass: 'bg-amber-500/30 text-amber-200 border-amber-400' },
  { key: 'speaker_blue', label: 'speaker_blue', activeClass: 'bg-cyan-500/30 text-cyan-200 border-cyan-400' },
  { key: 'speaker_red', label: 'speaker_red', activeClass: 'bg-rose-500/30 text-rose-200 border-rose-400' },
  { key: 'speaker_green', label: 'speaker_green', activeClass: 'bg-emerald-500/30 text-emerald-200 border-emerald-400' },
];

const AUDIO_ROUTES: Array<{ id: BonanzaAudioRoute; label: string }> = [
  { id: 'SAFE_MUTE', label: 'Safe Mute' },
  { id: 'HANDSET', label: 'Handset' },
  { id: 'SPEAKERPHONE', label: 'Speakerphone' },
  { id: 'NECKLOOP', label: 'Neckloop T-Coil' },
  { id: 'PSTN_DAA', label: 'PSTN DAA' },
  { id: 'BT_SCO', label: 'BT SCO' },
];

export const CaptionCall67tbGui: React.FC<CaptionCall67tbGuiProps> = ({
  state,
  dispatch,
  onOpenLpcStudio,
}) => {
  const [lcdInput1, setLcdInput1] = useState('BONANZA READY');
  const [lcdInput2, setLcdInput2] = useState('67TB -> 5LP OK');
  const [nshInput, setNshInput] = useState('ringtool.elf radio info');
  const [meshMsgInput, setMeshMsgInput] = useState('CQ FROM 67TB BENCH');
  const [rfHoverIdx, setRfHoverIdx] = useState<number | null>(null);

  const { bonanza, psoc, lpc, rfHub } = state;

  // Deterministic live Cairo-style spectrum trace driven by band & sweep seed
  const spectrumPoints = useMemo(() => {
    const count = lpc.rfSweepBand === 'US915' ? 96 : 84;
    const peakCenter = lpc.rfSweepBand === 'US915' ? 18 : 12;
    const arr: number[] = [];
    for (let i = 0; i < count; i++) {
      const d1 = Math.abs(i - peakCenter);
      const d2 = Math.abs(i - (lpc.rfSweepBand === 'US915' ? 62 : 37));
      const d3 = Math.abs(i - (lpc.rfSweepBand === 'US915' ? 78 : 62));
      const l1 = Math.exp(-(d1 * d1) / 10) * 48;
      const l2 = Math.exp(-(d2 * d2) / 14) * 32;
      const l3 = Math.exp(-(d3 * d3) / 12) * 26;
      const noise = ((i * 17 + lpc.rfSweepSeed * 13) % 9) * 0.85;
      const floor = lpc.rfSweepBand === 'US915' ? -112 : -96;
      arr.push(Math.max(floor, Math.min(-42, floor + l1 + l2 + l3 + noise)));
    }
    return arr;
  }, [lpc.rfSweepBand, lpc.rfSweepSeed]);

  const backlightCap = bonanza.thermalUnlock ? 19 : 13;

  return (
    <div className="bg-[#0D111A] border border-slate-800 flex flex-col">
      {/* Device Bezel Header */}
      <div className="px-4 py-3 border-b border-slate-800 bg-[#0A0E17] flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-mono text-emerald-400">
            CaptionCall 67TB (&quot;Bonanza&quot;) · 10.0.0.3/24 · Debian 13 (6.12.121)
          </div>
          <h3 className="text-sm font-semibold text-slate-100 mt-0.5">
            1024×600 Interactive Touchscreen &amp; Physical Keypad Console
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => dispatch({ type: 'BONANZA_SET_SCREEN', screen: 'BENCH_DECK' })}
            className={`px-2.5 py-1 text-xs font-mono border whitespace-nowrap transition-colors ${
              bonanza.activeScreen === 'BENCH_DECK'
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-[#070A11] text-slate-400 hover:text-slate-200'
            }`}
          >
            Bonanza Bench Deck
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'BONANZA_SET_SCREEN', screen: 'CTRL_CENTER' })}
            className={`px-2.5 py-1 text-xs font-mono border whitespace-nowrap transition-colors ${
              bonanza.activeScreen === 'CTRL_CENTER'
                ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 bg-[#070A11] text-slate-400 hover:text-slate-200'
            }`}
          >
            Hardware Control Center
          </button>
        </div>
      </div>

      {/* Main Split: 1024x600 Touch Viewport + Physical Right-Side Keypad & Rotary Dial */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        {/* LEFT: 1024x600 XFCE Touch Screen */}
        <div className="xl:col-span-9 p-4 border-b xl:border-b-0 xl:border-r border-slate-800 bg-[#05080F] flex flex-col justify-between min-h-[470px]">
          {/* XFCE Panel Bar */}
          <div className="pb-2.5 mb-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <div className="flex items-center gap-3 text-slate-300">
              <span className="text-emerald-400 font-semibold">XFCE · 1024×600</span>
              <span>BL:{bonanza.backlightLevel}/{backlightCap}</span>
              <span className={bonanza.audioRoute === 'SAFE_MUTE' ? 'text-emerald-400' : 'text-amber-300'}>
                AUDIO:{bonanza.audioRoute} ({bonanza.volumePct}%)
              </span>
            </div>
            <div className="flex items-center gap-3 text-slate-400 tabular-nums">
              <span>MQTT:{bonanza.mqttConnected ? '10.0.0.3:1883' : 'OFF'}</span>
              <span>LPC:{lpc.httpdRunning ? 'ONLINE' : 'OFFLINE'}</span>
              <span>GOV:{bonanza.cpuGovernor}</span>
            </div>
          </div>

          {/* App Window Body */}
          {bonanza.activeScreen === 'BENCH_DECK' ? (
            <div className="flex-1 flex flex-col space-y-3">
              {/* 5 Bench Deck Tabs */}
              <div className="flex flex-wrap gap-1 border-b border-slate-800 pb-2" role="tablist" aria-label="Bonanza Bench Deck tabs">
                {DECK_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={bonanza.deckTab === tab.id}
                    onClick={() => dispatch({ type: 'BONANZA_SET_DECK_TAB', tab: tab.id })}
                    className={`px-2.5 py-1.5 text-xs font-mono border whitespace-nowrap transition-colors ${
                      bonanza.deckTab === tab.id
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: PSoC 5LP Lab */}
              {bonanza.deckTab === 'PSOC' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Transport Selector */}
                    <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                      <div className="font-mono text-slate-400">PSoC 5LP Transport Link (A–D)</div>
                      <div className="grid grid-cols-2 gap-1.5 font-mono">
                        {([
                          ['tcp_5050', 'A: TCP :5050'],
                          ['lpc_usb', 'B: Via LPC .2'],
                          ['i2c2_0x58', 'C: I2C2 0x58'],
                          ['uart4', 'D: UART4 3.3V'],
                        ] as [PsocTransportMode, string][]).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => dispatch({ type: 'PSOC_SET_TRANSPORT', transport: id })}
                            className={`px-2 py-1.5 text-left border transition-colors ${
                              psoc.transport === id
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                                : 'border-slate-800 bg-[#070A11] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Active J10/J11: <span className={psoc.j10j11Voltage === '3.3V' ? 'text-emerald-300' : 'text-amber-300'}>{psoc.j10j11Voltage}</span> · USB: <span className="text-cyan-300">{psoc.usbMode}</span>
                      </div>
                    </div>

                    {/* Live 16x2 LCD Writer -> pushes straight to CY8CKIT-050B faceplate */}
                    <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                      <div className="font-mono text-slate-400">Write CY8CKIT-050B 16×2 LCD</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          maxLength={16}
                          aria-label="PSoC LCD Line 1"
                          value={lcdInput1}
                          onChange={(e) => setLcdInput1(e.target.value)}
                          placeholder="Line 1 (16 chars)"
                          className="px-2 py-1 bg-[#070A11] border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
                        />
                        <input
                          type="text"
                          maxLength={16}
                          aria-label="PSoC LCD Line 2"
                          value={lcdInput2}
                          onChange={(e) => setLcdInput2(e.target.value)}
                          placeholder="Line 2 (16 chars)"
                          className="px-2 py-1 bg-[#070A11] border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5 font-mono">
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'PSOC_WRITE_LCD', line1: lcdInput1, line2: lcdInput2 })}
                          className="px-2.5 py-1 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                        >
                          Write 16×2 LCD
                        </button>
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'PSOC_TOGGLE_LED', led: 'led3' })}
                          className={`px-2 py-1 border ${psoc.led3 ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200' : 'border-slate-700 text-slate-400'}`}
                        >
                          LED3:{psoc.led3 ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'PSOC_TOGGLE_LED', led: 'led4' })}
                          className={`px-2 py-1 border ${psoc.led4 ? 'border-amber-400 bg-amber-500/20 text-amber-200' : 'border-slate-700 text-slate-400'}`}
                        >
                          LED4:{psoc.led4 ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* UniProbe + Bus IO + USB Personality */}
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-slate-300">UniProbe 0x6F &amp; Bus Level Control</span>
                      <div className="flex flex-wrap gap-1.5 font-mono">
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'PSOC_RUN_UNIPROBE', mode: 'SENSE' })}
                          className="px-2.5 py-1 border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                        >
                          UniProbe SENSE
                        </button>
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'PSOC_RUN_UNIPROBE', mode: 'AUTO' })}
                          className="px-2.5 py-1 border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                        >
                          UniProbe AUTO
                        </button>
                        {(['SIO_5VT', 'SIO_1V8', 'SIO_LVTTL', 'P3_VDDD'] as PsocBusIoMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => dispatch({ type: 'PSOC_SET_BUS_IO', busIo: mode })}
                            className={`px-2 py-1 border ${psoc.busIo === mode ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="font-mono text-[11px] bg-[#060910] border border-slate-800 px-3 py-2 text-cyan-200">
                      {psoc.uniprobeResult}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 font-mono">
                      <span className="text-slate-400">USB Personality (SW2 1s rescues RPC):</span>
                      <div className="flex flex-wrap gap-1">
                        {(['RPC', 'SERPROG', 'BITBANG', 'SUMP', 'BUSPIRATE'] as PsocUsbPersonality[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => dispatch({ type: 'PSOC_SET_USB_MODE', mode: m })}
                            className={`px-2 py-0.5 text-[11px] border ${
                              psoc.usbMode === m
                                ? m === 'RPC'
                                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                  : 'border-amber-400 bg-amber-500/20 text-amber-200'
                                : 'border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LPC1788 Console */}
              {bonanza.deckTab === 'LPC' && (
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B101B] border border-slate-800 p-3">
                    <div className="font-mono space-y-0.5">
                      <div className="text-slate-200">
                        LPC1788 NuttX 13.1.1 (10.0.0.2) ·{' '}
                        <span className={lpc.httpdRunning ? 'text-emerald-400' : 'text-rose-300'}>
                          {lpc.httpdRunning ? 'HTTPD :80 ONLINE' : 'HTTPD STOPPED'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Mirrored to 67TB front LED: green_caption_led = {bonanza.leds.green_caption ? 'ON' : 'OFF'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono">
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'LPC_TOGGLE_HTTPD' })}
                        className="px-2.5 py-1 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                      >
                        {lpc.httpdRunning ? 'Stop httpd -d' : 'Start httpd -d'}
                      </button>
                      <button
                        type="button"
                        onClick={onOpenLpcStudio}
                        className="px-2.5 py-1 border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-400"
                      >
                        Open Full 480×272 LCD
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                      <span className="text-slate-400">Safe NSH Runner (enforces 78-char NuttX limit):</span>
                      <div className="flex flex-wrap gap-1">
                        {['ringtool.elf caps', 'ringtool.elf radio info', 'free', 'ringtool.elf j15reset'].map((cmd) => (
                          <button
                            key={cmd}
                            type="button"
                            onClick={() => {
                              setNshInput(cmd);
                              dispatch({ type: 'LPC_RUN_NSH', cmd });
                            }}
                            className="px-2 py-0.5 text-[11px] border border-slate-700 bg-[#070A11] text-cyan-200 hover:border-cyan-400"
                          >
                            {cmd.replace('ringtool.elf ', '')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        dispatch({ type: 'LPC_RUN_NSH', cmd: nshInput });
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        aria-label="LPC1788 NSH Command"
                        value={nshInput}
                        onChange={(e) => setNshInput(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 bg-[#060910] border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
                      />
                      <span className={`self-center font-mono text-[11px] tabular-nums ${nshInput.length > 78 ? 'text-rose-400' : 'text-slate-500'}`}>
                        {nshInput.length}/78
                      </span>
                      <button
                        type="submit"
                        className="px-3 py-1.5 font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                      >
                        Send NSH
                      </button>
                    </form>

                    <div className="bg-[#04070D] border border-slate-800 p-2.5 font-mono text-[11px] text-emerald-200 space-y-1">
                      {lpc.lastNshOutput.map((line, i) => (
                        <div key={i}>{line}</div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: RF Spectrum (Cairo-style live sweep with Yellow Peak-Hold) */}
              {bonanza.deckTab === 'RFSPEC' && (
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'LPC_SWEEP_RF', band: 'US915' })}
                        className={`px-2.5 py-1 border ${lpc.rfSweepBand === 'US915' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                      >
                        Sweep 902–928 MHz (SX1262)
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'LPC_SWEEP_RF', band: '2.4G' })}
                        className={`px-2.5 py-1 border ${lpc.rfSweepBand === '2.4G' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                      >
                        Sweep 2.4 GHz (nRF52)
                      </button>
                    </div>
                    <span className="text-slate-400 tabular-nums">
                      {rfHoverIdx !== null
                        ? `${lpc.rfSweepBand === 'US915' ? (902.2 + rfHoverIdx * 0.27).toFixed(2) : (2400 + rfHoverIdx).toFixed(0)} MHz · ${spectrumPoints[rfHoverIdx].toFixed(1)} dBm`
                        : `Sweep #${lpc.rfSweepSeed} · Yellow = Peak Hold`}
                    </span>
                  </div>

                  <div className="bg-[#03050A] border border-slate-800 p-2">
                    <svg
                      viewBox="0 0 600 175"
                      className="w-full h-[175px] cursor-crosshair"
                      role="img"
                      aria-label="CaptionCall 67TB Cairo RF Spectrum Plot"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                        setRfHoverIdx(Math.min(spectrumPoints.length - 1, Math.floor(frac * spectrumPoints.length)));
                      }}
                      onMouseLeave={() => setRfHoverIdx(null)}
                    >
                      {[30, 65, 100, 135].map((y) => (
                        <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#1E293B" strokeDasharray="3 3" strokeWidth="0.7" />
                      ))}
                      {/* Yellow Peak-Hold */}
                      <polyline
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="1.25"
                        strokeOpacity="0.8"
                        points={spectrumPoints
                          .map((dbm, i) => {
                            const x = (i / (spectrumPoints.length - 1)) * 600;
                            const y = 165 - ((dbm + 115 + 4) / 78) * 150;
                            return `${x.toFixed(1)},${Math.max(8, y).toFixed(1)}`;
                          })
                          .join(' ')}
                      />
                      {/* Cyan Live Trace */}
                      <polyline
                        fill="none"
                        stroke="#22D3EE"
                        strokeWidth="1.75"
                        points={spectrumPoints
                          .map((dbm, i) => {
                            const x = (i / (spectrumPoints.length - 1)) * 600;
                            const y = 165 - ((dbm + 115) / 78) * 150;
                            return `${x.toFixed(1)},${Math.max(10, y).toFixed(1)}`;
                          })
                          .join(' ')}
                      />
                      {rfHoverIdx !== null && (
                        <line
                          x1={(rfHoverIdx / (spectrumPoints.length - 1)) * 600}
                          y1="0"
                          x2={(rfHoverIdx / (spectrumPoints.length - 1)) * 600}
                          y2="175"
                          stroke="#E2E8F0"
                          strokeWidth="0.8"
                          strokeDasharray="2 2"
                        />
                      )}
                    </svg>
                  </div>

                  {/* ESP32-D Smart RF Switch & PE4302 Attenuator Control */}
                  <div className="bg-[#0B101B] border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-slate-400 mr-1">HMC241 Switch:</span>
                      {([
                        [0, 'P0: 50Ω Dummy'],
                        [1, 'P1: UHF/VHF'],
                        [2, 'P2: JFET (RX)'],
                        [3, 'P3: 915 Coax'],
                      ] as [Esp32RfPort, string][]).map(([p, label]) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => dispatch({ type: 'RFHUB_SET_ESP32_PORT', port: p })}
                          className={`px-2 py-1 border ${rfHub.esp32Port === p ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">PE4302 Atten:</span>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'RFHUB_SET_ATTEN', attenDb: rfHub.esp32AttenDb - 3 })}
                        className="px-1.5 py-0.5 border border-slate-700 text-slate-200"
                      >
                        -3 dB
                      </button>
                      <span className="text-amber-300 tabular-nums">{rfHub.esp32AttenDb.toFixed(1)} dB</span>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'RFHUB_SET_ATTEN', attenDb: rfHub.esp32AttenDb + 3 })}
                        className="px-1.5 py-0.5 border border-slate-700 text-slate-200"
                      >
                        +3 dB
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: LoRa & MQTT */}
              {bonanza.deckTab === 'LORA_MQTT' && (
                <div className="space-y-3 text-xs">
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                      <span className="text-cyan-300">RingNet C50 US915 (906.875 MHz) · Mosquitto 10.0.0.3:1883</span>
                      <div className="flex flex-wrap gap-1">
                        {(['LONG_FAST', 'MED_FAST', 'SHORT_FAST'] as MeshPreset[]).map((pr) => (
                          <button
                            key={pr}
                            type="button"
                            onClick={() => dispatch({ type: 'LPC_SET_MESH_PRESET', preset: pr })}
                            className={`px-2 py-0.5 text-[11px] border ${lpc.meshPreset === pr ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                          >
                            {pr}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'LPC_TOGGLE_REPEATER' })}
                          className={`px-2 py-0.5 text-[11px] border ${lpc.meshRepeater ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200' : 'border-slate-800 text-slate-400'}`}
                        >
                          RPT:{lpc.meshRepeater ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        dispatch({ type: 'LPC_SEND_MESHTASTIC', text: meshMsgInput, origin: '67TB' });
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        aria-label="Meshtastic OTA message"
                        value={meshMsgInput}
                        onChange={(e) => setMeshMsgInput(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 bg-[#060910] border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap"
                      >
                        Send Meshtastic
                      </button>
                    </form>
                  </div>

                  <div className="bg-[#04070D] border border-slate-800 p-3 space-y-1.5 max-h-[165px] overflow-y-auto font-mono text-[11px]" data-testid="bonanza-mqtt-log">
                    <div className="text-slate-500">Live SQLite Log (~/bench_mesh.db · flashes blue_caption_led):</div>
                    {bonanza.mqttMessages.map((m, idx) => (
                      <div key={idx} className="text-slate-200">
                        <span className="text-slate-500">{m.time}</span>{' '}
                        <span className="text-cyan-300">{m.topic}</span>{' '}
                        <span>{m.payload}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: Phone & Apps */}
              {bonanza.deckTab === 'PHONE_APPS' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2.5">
                    <div className="text-slate-300 font-semibold">Telephony &amp; Audio DSP</div>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'BONANZA_TOGGLE_HOOK_ROUTER' })}
                      className={`w-full px-3 py-2 text-left border transition-colors ${
                        bonanza.hookRouterEnabled
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-700 bg-[#070A11] text-slate-300'
                      }`}
                    >
                      Handset Hook Router (bonanza-hook-watch): {bonanza.hookRouterEnabled ? 'ACTIVE' : 'OFF (Safe)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'BONANZA_TOGGLE_HOST_MOUNT' })}
                      className={`w-full px-3 py-2 text-left border transition-colors ${
                        bonanza.hostMounted
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-700 bg-[#070A11] text-slate-300'
                      }`}
                    >
                      SSHFS /home/bonanza/host_bench: {bonanza.hostMounted ? 'MOUNTED (10.0.0.1)' : 'UNMOUNTED'}
                    </button>
                  </div>
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-1.5 text-[11px] text-slate-300">
                    <div className="text-slate-200 font-semibold">Installed Tiers 1–5 Quick Launchers</div>
                    <div>baresip-gtk · multimon-ng (DTMF/POCSAG/AFSK)</div>
                    <div>direwolf APRS · PulseView SUMP · gdb-multiarch</div>
                    <div>remmina · gtkterm · xournalpp · geany · zathura</div>
                    <div className="text-emerald-400 pt-1">2.2 GB / 3.5 GB eMMC · 1.2 GB free</div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* HARDWARE CONTROL CENTER (4 TABS) */
            <div className="flex-1 flex flex-col space-y-3">
              <div className="flex flex-wrap gap-1 border-b border-slate-800 pb-2" role="tablist" aria-label="Bonanza Hardware Control Center tabs">
                {CTRL_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={bonanza.ctrlTab === tab.id}
                    onClick={() => dispatch({ type: 'BONANZA_SET_CTRL_TAB', tab: tab.id })}
                    className={`px-2.5 py-1.5 text-xs font-mono border whitespace-nowrap transition-colors ${
                      bonanza.ctrlTab === tab.id
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {bonanza.ctrlTab === 'SYSTEM' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                    <div className="text-slate-400">i.MX6DL CPU Governor (792 MHz · 44.2 °C)</div>
                    <div className="flex gap-1.5">
                      {(['ondemand', 'performance', 'powersave'] as CpuGovernor[]).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => dispatch({ type: 'BONANZA_SET_GOVERNOR', gov: g })}
                          className={`px-2.5 py-1.5 border ${bonanza.cpuGovernor === g ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                    <div className="text-slate-400">Remote Desktop (Opt-in to preserve 1 GB RAM)</div>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'BONANZA_TOGGLE_VNC' })}
                      className={`w-full px-3 py-1.5 border text-left ${bonanza.vncEnabled ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200' : 'border-slate-700 text-slate-300'}`}
                    >
                      VNC + noVNC (:6080): {bonanza.vncEnabled ? 'ACTIVE (http://10.0.0.3:6080/vnc.html)' : 'STOPPED'}
                    </button>
                  </div>
                </div>
              )}

              {bonanza.ctrlTab === 'DISPLAY_LED' && (
                <div className="space-y-3 text-xs font-mono">
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-300">
                        LCD Backlight: <span className="text-cyan-300 tabular-nums">{bonanza.backlightLevel} / {backlightCap}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'BONANZA_TOGGLE_THERMAL_UNLOCK' })}
                        className={`px-2 py-0.5 text-[11px] border ${bonanza.thermalUnlock ? 'border-amber-400 bg-amber-500/20 text-amber-200' : 'border-slate-700 text-slate-400'}`}
                      >
                        Thermal Cap 13/19: {bonanza.thermalUnlock ? 'UNLOCKED' : 'SAFE'}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={backlightCap}
                      aria-label="67TB LCD Backlight Level"
                      value={bonanza.backlightLevel}
                      onChange={(e) => dispatch({ type: 'BONANZA_SET_BACKLIGHT', level: Number(e.target.value) })}
                      className="w-full accent-cyan-400"
                    />
                  </div>
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                    <div className="text-slate-400">All 8 Board LEDs (Click to toggle live sysfs GPIO):</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {LED_LIST.map((led) => {
                        const on = bonanza.leds[led.key];
                        return (
                          <button
                            key={led.key}
                            type="button"
                            onClick={() => dispatch({ type: 'BONANZA_TOGGLE_LED', led: led.key })}
                            className={`px-2 py-1.5 text-[11px] border text-left transition-colors ${
                              on ? led.activeClass : 'border-slate-800 bg-[#070A11] text-slate-500'
                            }`}
                          >
                            {led.label}: {on ? 'ON' : 'OFF'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {bonanza.ctrlTab === 'AUDIO_SAFETY' && (
                <div className="space-y-3 text-xs font-mono">
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-amber-300 inline-flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        121.5 dB SPL Hearing-Assistance Amp Guard
                      </span>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'BONANZA_TOGGLE_GAIN_UNLOCK' })}
                        className={`px-2.5 py-1 border ${bonanza.gainUnlocked ? 'border-rose-400 bg-rose-500/20 text-rose-200' : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'}`}
                      >
                        {bonanza.gainUnlocked ? 'Full Gain UNLOCKED (Click to Lock)' : 'Safe -20 dB Cap Active'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {AUDIO_ROUTES.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => dispatch({ type: 'BONANZA_SET_AUDIO_ROUTE', route: r.id })}
                          className={`px-2.5 py-2 border text-left transition-colors ${
                            bonanza.audioRoute === r.id
                              ? r.id === 'SAFE_MUTE'
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-800 bg-[#070A11] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {bonanza.ctrlTab === 'PSTN_BENCH' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-1.5">
                    <div className="text-slate-400">Live DAA Line Sensors</div>
                    <div className="text-slate-200">hook_switch: ON-HOOK · ring_detect: 0</div>
                    <div className="text-slate-200">line_in_use: {bonanza.pstnSeized ? '1 (SEIZED)' : '0'} · dead_line: 0</div>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'BONANZA_TOGGLE_PSTN_SEIZE' })}
                      className={`mt-2 w-full px-3 py-1.5 border ${bonanza.pstnSeized ? 'border-rose-400 bg-rose-500/20 text-rose-200' : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'}`}
                    >
                      {bonanza.pstnSeized ? 'Release ON-HOOK Immediately' : 'Timed 30 s PSTN Line Seize'}
                    </button>
                  </div>
                  <div className="bg-[#0B101B] border border-slate-800 p-3 space-y-2">
                    <div className="text-slate-400">Quick Bench Launch</div>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'BONANZA_SET_SCREEN', screen: 'BENCH_DECK' })}
                      className="w-full px-3 py-2 border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Open Bonanza Bench Deck
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Optional Onboard Touch Keyboard Preview */}
          {bonanza.onboardKeyboardOpen && (
            <div className="mt-3 pt-2 border-t border-slate-800 bg-[#090D16] p-2 font-mono text-[11px] flex items-center justify-between text-cyan-200">
              <span className="inline-flex items-center gap-1.5">
                <Keyboard className="w-3.5 h-3.5" />
                Onboard AT-SPI Touch Keyboard Visible · Keypad buffer: [{bonanza.dialBuffer || 'empty'}]
              </span>
              <button
                type="button"
                onClick={() => dispatch({ type: 'BONANZA_TOGGLE_KEYBOARD' })}
                className="px-2 py-0.5 border border-slate-700 text-slate-300"
              >
                Hide
              </button>
            </div>
          )}
        </div>

        {/* RIGHT: Physical 67TB Front-Panel Keypad, Buttons & Side Rotary Dial */}
        <div className="xl:col-span-3 p-4 bg-[#0A0E17] flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="text-xs font-mono text-slate-400 border-b border-slate-800 pb-2">
              Physical 67TB Controls
            </div>

            {/* Caption & Speaker Hardware Buttons */}
            <div className="space-y-2 font-mono text-xs">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_SET_SCREEN', screen: 'BENCH_DECK' })}
                  className="px-2 py-2 border border-slate-700 bg-[#0D1320] text-slate-200 hover:border-cyan-400 text-[11px]"
                >
                  Caption (Tap)
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_SET_SCREEN', screen: 'CTRL_CENTER' })}
                  className="px-2 py-2 border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 text-[11px]"
                >
                  Caption (&gt;=0.65s)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_TOGGLE_KEYBOARD' })}
                  className="px-2 py-2 border border-slate-700 bg-[#0D1320] text-slate-200 hover:border-cyan-400 text-[11px]"
                >
                  Speaker (Kbd)
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_EMERGENCY_MUTE' })}
                  className="px-2 py-2 border border-rose-500/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 text-[11px] inline-flex items-center justify-center gap-1"
                >
                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                  Mute (&gt;=0.65s)
                </button>
              </div>
            </div>

            {/* Side Rotary Dial + Modifiers */}
            <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Side Rotary Dial</span>
                <span className="text-cyan-300">
                  {bonanza.captionHoldMode ? 'Backlight' : bonanza.hashHoldMode ? 'Scroll' : 'Volume'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_TURN_DIAL', delta: -1 })}
                  className="px-2 py-1.5 border border-slate-700 bg-[#0D1320] text-slate-200 hover:border-cyan-400"
                >
                  Dial -
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_TURN_DIAL', delta: 1 })}
                  className="px-2 py-1.5 border border-slate-700 bg-[#0D1320] text-slate-200 hover:border-cyan-400"
                >
                  Dial +
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_TOGGLE_MODIFIER', modifier: 'caption' })}
                  className={`px-1.5 py-1 border ${bonanza.captionHoldMode ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                >
                  Hold Caption
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'BONANZA_TOGGLE_MODIFIER', modifier: 'hash' })}
                  className={`px-1.5 py-1 border ${bonanza.hashHoldMode ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                >
                  Hold #
                </button>
              </div>
            </div>

            {/* 0-9 * # Keypad */}
            <div className="space-y-1.5 font-mono">
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Keypad</span>
                <span className="text-cyan-300 truncate max-w-[120px]">{bonanza.dialBuffer || 'ready'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => dispatch({ type: 'BONANZA_KEYPAD_PRESS', key: k })}
                    className="py-1.5 text-xs border border-slate-800 bg-[#0D1320] text-slate-200 hover:border-cyan-400"
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Front LED Telemetry Strip */}
          <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>green_caption (LPC):</span>
              <span className={bonanza.leds.green_caption ? 'text-emerald-400' : 'text-slate-600'}>
                {bonanza.leds.green_caption ? 'LIT' : 'OFF'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>blue_caption (MQTT):</span>
              <span className={bonanza.leds.blue_caption ? 'text-sky-400' : 'text-slate-600'}>
                {bonanza.leds.blue_caption ? 'LIT' : 'OFF'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>speaker_red (Mute):</span>
              <span className={bonanza.leds.speaker_red ? 'text-rose-400' : 'text-slate-600'}>
                {bonanza.leds.speaker_red ? 'MUTED' : 'LIVE'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
