import React from 'react';
import { RotateCcw, ShieldCheck, ShieldAlert } from 'lucide-react';
import { UnifiedAction, UnifiedBenchState } from '../../utils/unifiedBenchState';

interface Psoc5lpFaceplateGuiProps {
  state: UnifiedBenchState;
  dispatch: React.Dispatch<UnifiedAction>;
}

const WIRE_SPECS = [
  { w: 'W0', sio: 'P12[4]', p3: 'P3[0]', r: '470Ω' },
  { w: 'W1', sio: 'P12[5]', p3: 'P3[1]', r: '470Ω' },
  { w: 'W2', sio: 'P12[6]', p3: 'P3[2]', r: '470Ω' },
  { w: 'W3', sio: 'P12[7]', p3: 'P3[3]', r: '470Ω' },
  { w: 'W4', sio: 'P12[2]', p3: 'P3[4]', r: '220Ω' },
  { w: 'W5', sio: 'P12[3]', p3: 'P3[5]', r: '220Ω' },
];

export const Psoc5lpFaceplateGui: React.FC<Psoc5lpFaceplateGuiProps> = ({ state, dispatch }) => {
  const { psoc } = state;
  const maxMv = psoc.j10j11Voltage === '5.0V' ? 5000 : 3300;
  const usingP3 = psoc.busIo === 'P3_VDDD';

  return (
    <div className="bg-[#0D111A] border border-slate-800 flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800 bg-[#0A0E17] flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-mono text-amber-400">
            CY8CKIT-050B · CY8C5868AXI-LP035 (60 MHz) · FW v2.2
          </div>
          <h3 className="text-sm font-semibold text-slate-100 mt-0.5">
            PSoC 5LP 16×2 LCD, Jumpers, SW2 Rescue &amp; 6-Wire Harness
          </h3>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-400">
          USB: <span className={psoc.usbMode === 'RPC' ? 'text-emerald-400' : 'text-amber-300'}>{psoc.usbMode}</span>
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* Authentic 16x2 Character LCD Display */}
        <div className="bg-[#081C11] border-2 border-emerald-800/70 p-3 font-mono" data-testid="psoc-lcd-screen">
          <div className="text-[10px] text-emerald-500/80 mb-1 flex items-center justify-between">
            <span>P2[0..6] 16×2 HD44780 LCD</span>
            <span>VDDA {psoc.j10j11Voltage === '5.0V' ? '5019 mV' : '3308 mV'}</span>
          </div>
          <pre className="text-base sm:text-lg tracking-[0.14em] leading-snug text-emerald-300 select-all overflow-x-auto">
            {psoc.lcdLine1}
            {'\n'}
            {psoc.lcdLine2}
          </pre>
        </div>

        {/* Hardware Controls Row: J10/J11 Jumpers + SW2 1s Rescue + LED3/LED4 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
          {/* J10 / J11 Voltage Interlock */}
          <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">J10 / J11 VDD Jumpers</span>
              {psoc.j10j11Voltage === '3.3V' ? (
                <span className="text-emerald-400 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> 67TB Safe
                </span>
              ) : (
                <span className="text-amber-300 inline-flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> 5 V Only
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => dispatch({ type: 'PSOC_SET_JUMPER', voltage: '3.3V' })}
                className={`py-1.5 border transition-colors ${
                  psoc.j10j11Voltage === '3.3V'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                3.3 V (Pins 1–2)
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PSOC_SET_JUMPER', voltage: '5.0V' })}
                className={`py-1.5 border transition-colors ${
                  psoc.j10j11Voltage === '5.0V'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                5.0 V (AVR)
              </button>
            </div>
          </div>

          {/* SW2 1-Second Rescue & Onboard LEDs */}
          <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span>SW2 (P6[1]) &amp; LED3/4</span>
              <span className="tabular-nums text-[11px]">Rescues: {psoc.sw2RescueCount}</span>
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: 'PSOC_SW2_RESCUE' })}
              className="w-full py-1.5 px-2 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Hold SW2 (1 s) Rescue -&gt; RPC
            </button>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => dispatch({ type: 'PSOC_TOGGLE_LED', led: 'led3' })}
                className={`py-1 border ${psoc.led3 ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200' : 'border-slate-800 text-slate-500'}`}
              >
                LED3 P6[2]: {psoc.led3 ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PSOC_TOGGLE_LED', led: 'led4' })}
                className={`py-1 border ${psoc.led4 ? 'border-amber-400 bg-amber-500/20 text-amber-200' : 'border-slate-800 text-slate-500'}`}
              >
                LED4 P6[3]: {psoc.led4 ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </div>

        {/* Potentiometer P6[5] / 20-bit DelSig DMM Scrubber */}
        <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Onboard Potentiometer (P6[5]) · 20-bit DelSig DMM</span>
            <span className="text-cyan-300 tabular-nums font-semibold">
              {(psoc.potMv / 1000).toFixed(3)} V ({psoc.potMv} mV)
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={maxMv}
            step={10}
            aria-label="PSoC P6[5] Potentiometer millivolts"
            value={Math.min(psoc.potMv, maxMv)}
            onChange={(e) => dispatch({ type: 'PSOC_SET_POT', mv: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </div>

        {/* 6-Wire Center Breadboard Resistor Harness & Target Safety Clip */}
        <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2.5 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">Center Breadboard Harness (4×470Ω + 2×220Ω + Direct GND)</span>
            <div className="flex flex-wrap gap-1 text-[11px]">
              {([
                ['RINGNET_NRF52', 'Clip: RingNet'],
                ['EXTERNAL_MCU', 'Clip: Ext MCU'],
                ['LIVE_67TB_PASSIVE', 'Clip: Live 67TB'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => dispatch({ type: 'PSOC_SET_TARGET', target: id })}
                  className={`px-2 py-0.5 border ${
                    psoc.targetAttached === id
                      ? id === 'LIVE_67TB_PASSIVE'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px]">
            {WIRE_SPECS.map((wire, idx) => (
              <div key={wire.w} className="bg-[#0B101B] border border-slate-800 p-2 space-y-0.5">
                <div className="flex items-center justify-between text-slate-400">
                  <span>{wire.w}</span>
                  <span className="text-[10px] text-amber-300">{wire.r}</span>
                </div>
                <div className="text-slate-200">{usingP3 ? wire.p3 : wire.sio}</div>
                <div className="text-cyan-300 truncate">{psoc.wireRoles[idx]}</div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
            <span>I2C0 Slave: P12[0..1] @ 0x58 (always free on SIO)</span>
            <span className="text-rose-300">Keep-Out: Leave P0[2] &amp; P0[4] open (SAR bypass caps)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
