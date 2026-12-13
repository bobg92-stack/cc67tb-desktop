import React, { useState } from 'react';
import {
  I2C0_MAP,
  J15_PINS,
  PSOC_PIN_GROUPS,
  RINGNET_PINS,
  SAFETY_RULES,
  WISPY_MODELS,
} from '../data/benchData';

type WiringSubTab = 'j15' | 'psoc' | 'ringnet' | 'captioncall' | 'usb-i2c' | 'esp32' | 'safety';

export const WiringView: React.FC = () => {
  const [subTab, setSubTab] = useState<WiringSubTab>('j15');
  const [selectedJ15Pin, setSelectedJ15Pin] = useState<number>(6);

  const activePin = J15_PINS.find((p) => p.pin === selectedJ15Pin) || J15_PINS[0];

  const tabs: Array<{ id: WiringSubTab; label: string }> = [
    { id: 'j15', label: 'J15 Header (14-Pin)' },
    { id: 'psoc', label: 'CY8CKIT-050B & v2.2 Probe' },
    { id: 'ringnet', label: 'RingNet C50' },
    { id: 'captioncall', label: 'CaptionCall 67TB' },
    { id: 'usb-i2c', label: 'Wi-Spy & I2C0 Bus' },
    { id: 'esp32', label: 'Planned ESP32-D' },
    { id: 'safety', label: 'Safety Rules (8)' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Wiring, Pinouts & Hardware Safety Playbook</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verified against EA LPC1788 Base Board Rev C schematic, CY8CKIT-050B TRM, and RingNet C50 Pin-Scout.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0D111A] border border-slate-800 rounded-lg overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === t.id
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: J15 2x7 Expansion Header */}
      {subTab === 'j15' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#0D111A] border border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-100">LPC1788 J15 (2x7 0.1" Header)</h3>
            <p className="text-xs text-slate-400 mt-1">
              Click any pin to inspect series protection (R96..R108 470Ω), GPIO muxing, and dock assignments.
            </p>

            {/* Physical 2x7 Pin Grid */}
            <div className="mt-5 grid grid-cols-2 gap-2 font-mono text-xs">
              {J15_PINS.map((p) => {
                const isSelected = p.pin === selectedJ15Pin;
                const isPower = p.pin === 1 || p.pin === 2;
                const isWarn = Boolean(p.caution);
                return (
                  <button
                    key={p.pin}
                    onClick={() => setSelectedJ15Pin(p.pin)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded border text-left transition-colors ${
                      isSelected
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                        : isWarn
                        ? 'bg-[#121621] border-amber-500/35 text-slate-200 hover:border-amber-400/60'
                        : isPower
                        ? 'bg-[#121824] border-slate-700 text-slate-100 hover:border-slate-500'
                        : 'bg-[#0A0E17] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="tabular-nums font-semibold text-cyan-400">J15-{p.pin}</span>
                    <span className="truncate ml-2 text-[11px]">{p.gpio}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-slate-400">Selected Pin</span>
                <span className="font-mono font-semibold text-cyan-300">J15-{activePin.pin} ({activePin.net})</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-slate-400">LPC1788 Signal</span>
                <span className="font-mono text-slate-200">{activePin.gpio} · {activePin.resistor}</span>
              </div>
              <div className="text-slate-300 pt-1">{activePin.role}</div>
              {activePin.dockRole && (
                <div className="font-mono text-emerald-400 pt-1">Dock / Hookup: {activePin.dockRole}</div>
              )}
              {activePin.caution && (
                <div className="font-mono text-amber-400 pt-1">Caution: {activePin.caution}</div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400">
                    <th className="py-3 px-4">Pin</th>
                    <th className="py-3 px-4">GPIO / Net</th>
                    <th className="py-3 px-4">Protection</th>
                    <th className="py-3 px-4">Software Role & Dock Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {J15_PINS.map((p) => (
                    <tr
                      key={p.pin}
                      onClick={() => setSelectedJ15Pin(p.pin)}
                      className={`cursor-pointer transition-colors ${
                        p.pin === selectedJ15Pin ? 'bg-cyan-500/10' : 'hover:bg-slate-900/50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-cyan-300 whitespace-nowrap">
                        J15-{p.pin}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-200">
                        <div>{p.gpio}</div>
                        <div className="text-[11px] text-slate-500">{p.net}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-400 whitespace-nowrap">{p.resistor}</td>
                      <td className="py-2.5 px-4">
                        <div className="text-slate-200">{p.role}</div>
                        {p.dockRole && <div className="text-[11px] font-mono text-slate-400 mt-0.5">{p.dockRole}</div>}
                        {p.caution && <div className="text-[11px] font-mono text-amber-400 mt-0.5">Caution: {p.caution}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CY8CKIT-050B & v2.2 Universal Probe */}
      {subTab === 'psoc' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0D111A] border border-slate-800 rounded-lg p-6">
              <div className="text-xs font-mono text-cyan-400">Primary Recommended Port</div>
              <h3 className="text-base font-semibold text-slate-100 mt-1">Universal Probe SIO Port (P12)</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Uses programmable SIO differential comparators (0.90 / 1.32 / 1.65 / 1.80 V) and auto-selects 1.8 V VCCD or 3.3 V / 5.5 V-tolerant hot-swap while keeping P12[0..1] free for I2C0 0x58.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-xs">
                {[
                  ['W0', 'P12[4]', 'CLK'],
                  ['W1', 'P12[5]', 'DIO/TMS'],
                  ['W2', 'P12[6]', 'TDI'],
                  ['W3', 'P12[7]', 'TDO'],
                  ['W4', 'P12[2]', 'nRST'],
                  ['W5', 'P12[3]', '1W/AUX'],
                ].map(([w, p, role]) => (
                  <div key={w} className="bg-[#090D16] border border-slate-800 rounded p-2.5">
                    <div className="text-cyan-300 font-semibold">{w} · {p}</div>
                    <div className="text-slate-400 text-[11px] mt-0.5">{role}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0D111A] border border-slate-800 rounded-lg p-6">
              <div className="text-xs font-mono text-amber-400">Breadboard Protection & Alternate ADC Port</div>
              <h3 className="text-base font-semibold text-slate-100 mt-1">Series Resistor Harness + P3[0..5]</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Route W0..W5 across the CY8CKIT-050B center breadboard through inline series resistors plus a direct VSSD GND lead. uniprobe.c runs discovery at prog_set_delay(8) (~150–300 kHz) for clean edges with full contention safety.
              </p>
              <dl className="mt-4 space-y-2 text-xs border-t border-slate-800 pt-3">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">4x 470Ω Resistors</dt>
                  <dd className="font-mono text-slate-200">Yellow · Violet · Brown · Gold</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">2x 220Ω Resistors</dt>
                  <dd className="font-mono text-slate-200">Red · Red · Brown · Gold</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Alternate ADC Port</dt>
                  <dd className="font-mono text-slate-200">P3[0..5] (Exact-mV SAR1 sensing at VDDD)</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Auto-Scanned Protocols</dt>
                  <dd className="font-mono text-cyan-300">SWD, SWDv2, JTAG, I2C, C2, SWIM, UPDI, UART</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-slate-100">Complete CY8CKIT-050B Pinout & Subsystem Map</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400">
                    <th className="py-3 px-6">Function Group</th>
                    <th className="py-3 px-4">PSoC 5LP Pins</th>
                    <th className="py-3 px-6">Hardware Role & Wiring Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {PSOC_PIN_GROUPS.map((g) => (
                    <tr key={g.group} className="hover:bg-slate-900/50">
                      <td className="py-3 px-6 font-medium text-slate-100 whitespace-nowrap">{g.group}</td>
                      <td className="py-3 px-4 font-mono text-cyan-300">{g.pins}</td>
                      <td className="py-3 px-6 text-slate-300">{g.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RingNet C50 */}
      {subTab === 'ringnet' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0D111A] border border-slate-800 rounded-lg p-6">
              <div className="text-xs font-mono text-cyan-400">Option A · Recommended</div>
              <h3 className="text-base font-semibold text-slate-100 mt-1">Permanent Non-Soldered J15 Dock</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Frees the entire CY8CKIT-050B Universal Probe for other targets. Remove batteries (BAT+/-) and any temporary J15 -&gt; J3 wires first. Keep SX1262 TX &lt;= +14 dBm on J15-2 (250 mA limit).
              </p>
              <table className="w-full mt-4 text-xs font-mono border-t border-slate-800">
                <tbody className="divide-y divide-slate-800/80">
                  {[
                    ['J15-1 (GND)', 'CN1 Gnd', 'Common ground'],
                    ['J15-2 (+3.3V)', 'CN1 Vcc', '250 mA max (remove BAT+/-)'],
                    ['J15-6 (P2.14)', 'CN1 Swclk', '/dev/prog SWCLK (470Ω)'],
                    ['J15-11 (P1.18)', 'CN1 Swdio', '/dev/prog SWDIO (470Ω)'],
                  ].map(([a, b, n]) => (
                    <tr key={a}>
                      <td className="py-2 text-cyan-300">{a}</td>
                      <td className="py-2 text-amber-300">{b}</td>
                      <td className="py-2 text-slate-400 text-right">{n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#0D111A] border border-slate-800 rounded-lg p-6">
              <div className="text-xs font-mono text-amber-400">Option B · Current Active Setup</div>
              <h3 className="text-base font-semibold text-slate-100 mt-1">CY8CKIT-050B Universal Probe Bridge</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Bridges RingNet C50 through PSoC 5LP USB RPC (/dev/ttyACM0 -&gt; SIO P12 -&gt; CN1). Wire CN1 Vcc, Swclk, and Swdio to any 3 wires of the SIO resistor harness in any permutation.
              </p>
              <dl className="mt-4 space-y-2 text-xs border-t border-slate-800 pt-3">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Power Feed</dt>
                  <dd className="font-mono text-slate-200">P6 V5.0 -&gt; BAT+ · P6 VSSD -&gt; BAT-</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Ground Tie</dt>
                  <dd className="font-mono text-slate-200">P9 VSSD -&gt; CN1 Gnd</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Auto-Connect</dt>
                  <dd className="font-mono text-cyan-300">ringtool.elf auto sio (DPIDR 0x2BA01477)</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Verified Silicon</dt>
                  <dd className="font-mono text-emerald-400">SX1261 V2D 2D02 · SF12_OK=1 (full SX1262)</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-slate-100">Verified On-Board nRF52832 &lt;-&gt; SX1262 &amp; Header Pinout</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400">
                    <th className="py-3 px-6">Function</th>
                    <th className="py-3 px-4">nRF52832 / Header Pin</th>
                    <th className="py-3 px-6">Verified Live Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {RINGNET_PINS.map((rp) => (
                    <tr key={rp.signal} className="hover:bg-slate-900/50">
                      <td className="py-3 px-6 font-medium text-slate-100">{rp.signal}</td>
                      <td className="py-3 px-4 font-mono text-amber-300">{rp.pin}</td>
                      <td className="py-3 px-6 text-slate-300">{rp.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3B: CaptionCall 67TB */}
      {subTab === 'captioncall' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#0D111A] border border-slate-800 rounded-lg p-6">
            <div className="text-xs font-mono text-amber-400">Step 1 · Passive Zero-Contention Discovery</div>
            <h3 className="text-base font-semibold text-slate-100 mt-1">PSoC 5LP DMM &amp; LA16 -&gt; 67TB J5</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Do NOT probe J23 (it is the occupied 3-wire J1/ANT factory harness) and do NOT attach PSoC LAB P12[7] TX before confirming pin directions. Probe the open 4-pin white shrouded header J5 (next to SDIN7DP2-4G eMMC &amp; GND5) passively first.
            </p>
            <table className="w-full mt-4 text-xs font-mono border-t border-slate-800">
              <tbody className="divide-y divide-slate-800/80">
                {[
                  ['PSoC P0[7] / VSSD', '67TB GND5 pad', 'Reference ground'],
                  ['PSoC P0[6] (DMM +)', 'J5 pins 1..4 one by one', 'Find GND (0V), VCC, TX (~3.3V)'],
                  ['PSoC P4[0..3] (LA16)', 'J5 pins 1..4 via 470Ω', '100% passive boot burst capture'],
                ].map(([a, b, n]) => (
                  <tr key={a}>
                    <td className="py-2 text-cyan-300">{a}</td>
                    <td className="py-2 text-amber-300">{b}</td>
                    <td className="py-2 text-slate-400 text-right">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 rounded-lg p-6">
            <div className="text-xs font-mono text-emerald-400">Step 2 · Lossless 115200 8N1 Hardware Console</div>
            <h3 className="text-base font-semibold text-slate-100 mt-1">LPC1788 UART2 (J15-1/7/8) &lt;-&gt; Verified J5</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Once J5 GND, TX (~3.3 V idle), and RX are confirmed, wire directly to LPC1788 hardware UART2 (/dev/ttyS1, R100/R101 470Ω protected). Ensure JP6 jumpers (1-2, 3-4, 5-6) are closed, leave J5 VCC disconnected, and open uartmon.elf or PROG LAB (LINK:J15).
            </p>
            <table className="w-full mt-4 text-xs font-mono border-t border-slate-800">
              <tbody className="divide-y divide-slate-800/80">
                {[
                  ['J15-1 (GND)', 'Verified J5 GND', 'Common ground'],
                  ['J15-7 (P0.11 RX)', 'Verified J5 Phone TX', 'R100 470Ω protected'],
                  ['J15-8 (P0.10 TX)', 'Verified J5 Phone RX', 'R101 470Ω protected'],
                  ['(Do Not Wire)', 'Verified J5 VCC', 'Power 67TB via 12V jack'],
                  ['RJ45 Switch', '67TB eth0 (10.0.0.3)', 'Talks to LPC 10.0.0.2'],
                ].map(([a, b, n]) => (
                  <tr key={b}>
                    <td className="py-2 text-cyan-300">{a}</td>
                    <td className="py-2 text-emerald-300">{b}</td>
                    <td className="py-2 text-slate-400 text-right">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Wi-Spy & I2C0 Bus Map */}
      {subTab === 'usb-i2c' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-slate-100">MetaGeek Wi-Spy USB HID Models (/dev/wispy0..15)</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Plug directly into LPC1788 J22 or share a USB hub with CY8CKIT-050B J2.
              </p>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400">
                  <th className="py-2.5 px-6">VID:PID</th>
                  <th className="py-2.5 px-4">Kernel Constant</th>
                  <th className="py-2.5 px-4">Hardware Generation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {WISPY_MODELS.map((m) => (
                  <tr key={m.vidPid} className="hover:bg-slate-900/50">
                    <td className="py-3 px-6 font-mono text-cyan-300 whitespace-nowrap">{m.vidPid}</td>
                    <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">{m.constant}</td>
                    <td className="py-3 px-4 text-slate-300">{m.generation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-slate-100">LPC1788 /dev/i2c0 Address Map (J15-9/10)</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Observed live via i2c dev -b 0 0x03 0x77 · PSoC backup slave relocated to 0x58.
              </p>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400">
                  <th className="py-2.5 px-6">Addr</th>
                  <th className="py-2.5 px-4">Device</th>
                  <th className="py-2.5 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {I2C0_MAP.map((d) => (
                  <tr key={d.address} className="hover:bg-slate-900/50">
                    <td className="py-3 px-6 font-mono font-semibold text-amber-300 whitespace-nowrap">{d.address}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-100">{d.device}</div>
                      <div className="text-[11px] font-mono text-slate-500">{d.app}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{d.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Planned ESP32-D Expansion */}
      {subTab === 'esp32' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              kicker: 'Path 1 · Recommended for AT/PPP/Wi-Fi Co-Proc',
              title: 'LPC1788 UART2 Bridge (J15-7/8)',
              lines: [
                'J15-8 (P0.10 UART2 TX) -> ESP32 RX (3.3 V TTL)',
                'J15-7 (P0.11 UART2 RX) <- ESP32 TX (3.3 V TTL)',
                'J15-1 (GND) <-> ESP32 GND',
                'Verify Base Board JP6 jumpers (1-2, 3-4, 5-6) closed so UART2 routes to J15-7/8.',
                'POWER RULE: NEVER power ESP32-D from J15-2 (250 mA max). Wi-Fi TX peaks hit 350–500 mA; use external >= 500 mA 3.3V/5V supply.',
              ],
            },
            {
              kicker: 'Path 2 · Plug-and-Play USB',
              title: 'J22 OHCI USB Host Hub',
              lines: [
                'Plug an ESP32-D dev board USB-UART adapter into a USB hub on LPC1788 J22.',
                'Shares hub bandwidth cleanly with CY8CKIT-050B J2 (/dev/ttyACM0) and/or MetaGeek Wi-Spy (/dev/wispy0).',
                'Powered directly via powered USB hub port without loading LPC1788 J15-2.',
              ],
            },
            {
              kicker: 'Path 3 · Shared Control Bus',
              title: 'I2C0 Slave / Master (J15-9/10)',
              lines: [
                'Wire ESP32 SCL -> J15-9 (P0.28), SDA -> J15-10 (P0.27), and GND -> J15-1.',
                'Pick a free 7-bit address outside {0x1D, 0x48, 0x50, 0x55, 0x56, 0x57, 0x58, 0x60, 0x64}.',
              ],
            },
            {
              kicker: 'Path 4 · Dedicated Meshtastic Bridge',
              title: 'Direct ESP32-D <-> RingNet C50 CN2',
              lines: [
                'Wire ESP32 TX/RX/GND directly to RingNet C50 CN2 (RX/TX/GND).',
                'Power RingNet CN1 Vcc at 3.3 V so CN2 UART operates at 3.3 V CMOS.',
                'Note: If battery-powered via BAT+/-, RingNet LDO regulates VDD to 2.5 V — check logic threshold compatibility.',
              ],
            },
          ].map((card) => (
            <div key={card.title} className="bg-[#0D111A] border border-slate-800 rounded-lg p-6">
              <div className="text-xs font-mono text-cyan-400">{card.kicker}</div>
              <h3 className="text-base font-semibold text-slate-100 mt-1">{card.title}</h3>
              <ul className="mt-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                {card.lines.map((l) => (
                  <li key={l} className="font-mono text-[11.5px] text-slate-300">{l}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* TAB 6: Critical Hardware Safety Rules */}
      {subTab === 'safety' && (
        <div className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-slate-100">Critical Hardware Safety Rules & Guardrails</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Mandatory electrical and operational constraints verified across all four bench boards.
            </p>
          </div>
          <div className="divide-y divide-slate-800/80">
            {SAFETY_RULES.map((rule) => (
              <div key={rule.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-baseline gap-3">
                <div className="sm:w-28 shrink-0 font-mono text-xs">
                  <span className={rule.severity === 'Critical' ? 'text-rose-400 font-semibold' : 'text-amber-400 font-semibold'}>
                    {rule.severity === 'Critical' ? '✖ Critical' : '▲ Caution'}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-100">
                    0{rule.id}. {rule.title}
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{rule.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
