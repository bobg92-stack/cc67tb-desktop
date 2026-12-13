import React, { useState } from 'react';
import {
  BUILD_ARTIFACTS,
  HOST_ENDPOINTS,
  SD_DIRECTORY_MAP,
  SYSTEM_META,
} from '../data/benchData';

type NodeId = 'pc' | 'lpc1788' | 'psoc5lp' | 'ringnet' | 'wispy' | 'captioncall' | 'esp32';

interface NodeDetail {
  id: NodeId;
  title: string;
  subtitle: string;
  role: string;
  verifiedState: string;
  linkSummary: string;
  specs: Array<{ label: string; value: string }>;
}

const NODE_DETAILS: Record<NodeId, NodeDetail> = {
  lpc1788: {
    id: 'lpc1788',
    title: 'LPC1788 OEM Base Board Rev C',
    subtitle: 'NXP LPC1788FET208 · ARM Cortex-M3 @ 120 MHz · Apache NuttX 13.1.1',
    role: 'Primary UI, storage, Ethernet, OHCI USB host, and J15 direct SWD/JTAG/UART/I2C host controller.',
    verifiedState: 'Verified live 2026-12-09 on 10.0.0.2/24',
    linkSummary: 'J22 OHCI USB Host -> CY8CKIT-050B (/dev/ttyACM0) & Wi-Spy (/dev/wispy0) · J15 -> RingNet CN1 or temp PSoC J3',
    specs: [
      { label: 'Internal Flash', value: '491,088 / 524,288 B (93.67%)' },
      { label: 'Main SRAM (Static)', value: '37,132 / 65,536 B' },
      { label: 'AHB Bank 1 OHCI RAM', value: '12,288 B (12 EDs, 16 TDs, 19x512 B)' },
      { label: 'External EMC SDRAM', value: '32 MiB Executable (~32.2 MB free)' },
      { label: 'Exported g_symtab', value: '91 symbols (0 missing across 42 ELFs)' },
      { label: 'Display & Touch', value: '480x272 RGB565 /dev/fb0 + ADS7843E' },
    ],
  },
  psoc5lp: {
    id: 'psoc5lp',
    title: 'CY8CKIT-050B PSoC 5LP Coprocessor',
    subtitle: 'CY8C5868AXI-LP035 · Cortex-M3 @ 60 MHz · Bare-Metal FW v2.2',
    role: 'Multi-voltage Universal Auto-Probe (CMD_UNIPROBE 0x6F), 20-bit DelSig DMM, 781.5 kS/s Dual SAR Scope, 50 kHz AWG, 16-ch LA, ROM/IC tester, and switchable PC USB personalities.',
    verifiedState: 'Live 2026-12-12 · 4 link modes to 67TB (TCP :5050, LPC, I2C2 0x58, UART4)',
    linkSummary: 'Enclosure: Port D (Pin 34/33/37 -> J15-9/10/1, Pin 38/40 <- J23 +5V/GND, J10/J11=3.3V) · External Port E (P1) w/ 4x 470Ω on J23/J20/J17/J13',
    specs: [
      { label: 'Firmware Image', value: '48,540 B (PCAP=0x001FFFFF, UNIPROBE=YES)' },
      { label: 'Silicon / VDDA', value: '0x2E123069 · 5,019 mV calibrated' },
      { label: 'Universal Probe Bus', value: 'SIO P12[4..7,2..3] (1.8V–5.5V) or P3[0..5]' },
      { label: 'Protection Harness', value: '4x 470Ω + 2x 220Ω + direct GND (Port E)' },
      { label: '67TB TCP Bridge', value: 'tcp://10.0.0.1:5050 (share_psoc_to_67tb.sh)' },
      { label: 'Rescue / Guard', value: 'Hold SW2 1s -> RPC · Leave P0[2]/P0[4] open' },
    ],
  },
  ringnet: {
    id: 'ringnet',
    title: 'RingNet C50 REV6-T Dual-Radio Node',
    subtitle: 'nRF52832-QFAA + Semtech SX1262 (LLCC 062) + LP8072 PIR · RFNT FW v2',
    role: 'Concurrent Sub-GHz SDR/Meshtastic node and 2.4 GHz BLE/ESB/Spectrum radio controlled via SWD SRAM mailbox (0x20004000) and monitored live in 67TB Bench Deck.',
    verifiedState: 'Live 2026-12-12 · Phase 1 850–1950 MHz cellular coax antenna upgrade planned',
    linkSummary: 'Internal Dock: LPC1788 J15-1,2,6,11 -> CN1 (TX <= +14 dBm, no battery) · 67TB MQTT logging on bonanza/mesh/#',
    specs: [
      { label: 'Radio / Scout Sizes', value: '11,348 B (radio) · 3,308 B (scout)' },
      { label: 'SWD Mailbox RAM', value: '0x20004000 (3,480 B, MAGIC=0x52464E54)' },
      { label: 'Meshtastic OTA', value: 'US915 906.875 MHz · SW 0x24B4 · AES-128-CTR' },
      { label: 'Phase 1 Antenna Mod', value: '850–1950 MHz coax (leads <= 2–3 mm, braid on shield rim)' },
      { label: '2.4 GHz Modes', value: 'BLE Passive/Active, 84-ch SPEC, ESB 1M/2M' },
      { label: 'Safety Guard', value: 'rswd_is_nrf52() enforces CTRL-AP 0x02880000' },
    ],
  },
  wispy: {
    id: 'wispy',
    title: 'MetaGeek Wi-Spy RF Spectrum Analyzer',
    subtitle: 'NuttX Kernel Driver usbhost_wispy.c · /dev/wispy0..N · spectool_net',
    role: 'Direct hardware 2.4 GHz and 5 GHz USB HID spectrum sweep on LPC1788 J22 (wispy.elf) or Host PC USB streaming to 67TB via spectool_curses / spectool_net.',
    verifiedState: 'Verified live on Wi-Spy 2.4x (covers 2.4 GHz alongside RingNet nRF52)',
    linkSummary: 'LPC1788 J22 USB-A (kept accessible outside enclosure) or Host PC USB -> spectool_net :30569',
    specs: [
      { label: 'Kernel Driver', value: 'CONFIG_USBHOST_WISPY=y (/dev/wispy0..15)' },
      { label: 'Supported Models', value: 'Gen 1a/1b, 2.4i, 2.4x v1/v2, DBx v1/v2/v3' },
      { label: '2.4x v1 Resolution', value: '256 bins (~328 kHz spacing, CC2500)' },
      { label: '67TB Integration', value: 'spectool_curses & spectool_net (:30569)' },
      { label: 'UI Overlays', value: 'Wi-Fi 1/6/11, BLE Adv/Data, ZigBee, TURBO' },
      { label: 'Touchscreen App', value: 'wispy.elf (11,760 B)' },
    ],
  },
  pc: {
    id: 'pc',
    title: 'Host PC · Wideband SDR & Build Hub',
    subtitle: '10.0.0.1/24 Ethernet · rf_bench_hub.py (:8090 / :1234) · PSoC Bridge (:5050)',
    role: 'Runs the zero-sudo Wideband SDR Hub (500 kHz – 1.7 GHz via librtlsdr.so.0 or --demo synthetic IQ), bridges PSoC USB to TCP :5050, shares workspace via SSHFS, and compiles firmware.',
    verifiedState: 'Active SDR Hub + Build/Deploy Host (2026-12-12)',
    linkSummary: 'Ethernet 10.0.0.1 -> 67TB (10.0.0.3) & LPC1788 (10.0.0.2) · USB -> RTL-SDR V4 & PSoC J2',
    specs: [
      { label: 'Web Waterfall / REST', value: 'http://10.0.0.1:8090/ (256-bin FFT + PCM)' },
      { label: 'rtl_tcp IQ Stream', value: 'tcp://10.0.0.1:1234 (RTL0 v0 · 9 Presets)' },
      { label: 'PSoC TCP Bridge', value: 'tcp://10.0.0.1:5050 (share_psoc_to_67tb.sh)' },
      { label: 'SSHFS Workspace', value: 'Mounts on 67TB at /home/bonanza/host_bench' },
      { label: 'ISP / GDB / Deploy', value: 'lpc21isp 57600 · gdb :3333 · deploy_rf_suite' },
      { label: 'Host Guardrail', value: 'Never touch USB 04b4:5682 (mouse dongle)' },
    ],
  },
  captioncall: {
    id: 'captioncall',
    title: 'CaptionCall 67TB ("Bonanza") Workstation',
    subtitle: 'i.MX6DL @ 792 MHz · Debian 13 (Trixie armhf) · Linux 6.12.121 · 10.0.0.3/24',
    role: 'Main 1024x600 touchscreen workstation, Mosquitto MQTT hub (:1883), Bonanza Bench Deck (PSoC/LPC/RF/LoRa/SDR), Hardware Control Center (121.5 dB SPL safe mute), SIP phone, and Tiers 1–5 lab suite.',
    verifiedState: 'Live Debian 13 Trixie (6.12.121) · Factory Slot 1 mmcblk1p3 untouched',
    linkSummary: 'Dual-homed: Wi-Fi (Internet) + end0 10.0.0.3/24 (never-default=true) · NO populated USB ports on PCB (black part beside S1 is fuse F1)',
    specs: [
      { label: 'OS & Kernel', value: 'Debian 13 Trixie armhf · Linux 6.12.121' },
      { label: 'RAM & Storage', value: '1 GB DDR3 + 384M zram0 · 2.2G/3.5G eMMC (66%)' },
      { label: 'Credentials & VNC', value: 'bonanza / bonanza · noVNC :6080 (opt-in)' },
      { label: 'MQTT Telemetry', value: 'Mosquitto 10.0.0.3:1883 (~/bench_mesh.db)' },
      { label: 'Audio Safety', value: 'Boots muted (-20 dB) · Hold Speaker >=0.65s' },
      { label: 'Power Rule', value: '12 V DC jack (J7) ONLY — GND+signals on headers' },
    ],
  },
  esp32: {
    id: 'esp32',
    title: 'Optional Phase 3: ESP32-D Smart RF Hub',
    subtitle: 'HMC241 SP4T Switch · PE4302 Attenuator · AD8317 Power Meter · MQTT',
    role: 'Optional ~$25 MQTT-controlled RF antenna switch, 0–31.5 dB step attenuator, log power detector, and passive Wi-Fi/BLE scanner publishing to 67TB Mosquitto (bonanza/rfhub/#).',
    verifiedState: 'Blueprint staged (rf_bench/esp32_rf_hub_sketch/esp32_rf_hub.ino)',
    linkSummary: 'Power: >= 500 mA from J23 +5 V rail (NEVER J15-2!) · UART2 J15-7/8 (JP6 closed) + MQTT 10.0.0.3:1883',
    specs: [
      { label: 'HMC241 SP4T Switch', value: 'CTL_A=GPIO16, CTL_B=GPIO17 (P0=50Ω dummy)' },
      { label: 'PE4302 Attenuator', value: 'LE=GPIO18, CLK=GPIO19, DATA=GPIO21 (0–31.5 dB)' },
      { label: 'AD8317 Log Detector', value: 'VOUT -> GPIO34 (ADC1_CH6 live dBm)' },
      { label: 'MQTT Topic Tree', value: 'bonanza/rfhub/# @ 10.0.0.3:1883' },
      { label: 'Power Guardrail', value: 'NEVER use J15-2 (250 mA max); needs >= 500 mA' },
      { label: 'RF Guardrail', value: 'Port 2 JFET Whip RX-ONLY (> 30 dB TX iso)' },
    ],
  },
};

export const OverviewView: React.FC<{ onJumpToTab: (tab: 'unified' | 'lcd' | 'wiring' | 'elfs' | 'cli' | 'captioncall') => void }> = ({
  onJumpToTab,
}) => {
  const [selectedNode, setSelectedNode] = useState<NodeId>('captioncall');
  const detail = NODE_DETAILS[selectedNode];

  const flashPct = ((SYSTEM_META.kernelBytes / SYSTEM_META.flashTotalBytes) * 100).toFixed(2);
  const flashFree = SYSTEM_META.flashTotalBytes - SYSTEM_META.kernelBytes;

  return (
    <div className="space-y-8">
      {/* Top Hero Metric Strip (4-column full-width strip, crisp tabular numerals) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-800 border border-slate-800 rounded-lg overflow-hidden">
        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">CaptionCall 67TB · Debian 13</div>
          <div className="mt-2 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-emerald-400">6.12.121</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">Linux</span>
          </div>
          <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-400">
            10.0.0.3 · 2.2G/3.5G eMMC (66%) · MQTT :1883
          </div>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">Wideband RF &amp; SDR Hub</div>
          <div className="mt-2 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-cyan-400">500k–1.7G</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">Hz</span>
          </div>
          <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-400">
            :8090 Waterfall · :1234 rtl_tcp · 9 Presets + 2.4G
          </div>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">LPC1788 NuttX 13.1.1 + ELFs</div>
          <div className="mt-2 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-100">491,088</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">B</span>
          </div>
          <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-400">
            {flashPct}% flash ({flashFree.toLocaleString()} B free) · 42 ELFs
          </div>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-medium text-slate-400">PSoC 5LP v2.2 + RingNet v2</div>
          <div className="mt-2 flex items-baseline">
            <span className="text-2xl font-semibold font-mono tabular-nums text-amber-400">48,540</span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">B</span>
          </div>
          <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-400">
            TCP :5050 / I2C 0x58 · RingNet 11,348 B
          </div>
        </div>
      </section>

      {/* Interactive Multi-Board Interconnect Architecture */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 rounded-lg p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Multi-Board Interconnect Topology</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Select any node on the bench diagram to inspect verified builds, memory maps, and active buses.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400">Updated {SYSTEM_META.lastUpdated}</span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 720 390" className="w-full h-auto min-w-[540px]" role="img" aria-label="LPC5LP Multi-Board Interconnect Diagram">
              <defs>
                <marker id="arrowCyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#06B6D4" />
                </marker>
                <marker id="arrowAmber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
                </marker>
                <marker id="arrowSlate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
                </marker>
              </defs>

              {/* Subtle grid */}
              <rect x="0" y="0" width="720" height="390" fill="#090C13" rx="6" />
              <g stroke="#161E2E" strokeWidth="1">
                <line x1="0" y1="65" x2="720" y2="65" />
                <line x1="0" y1="130" x2="720" y2="130" />
                <line x1="0" y1="195" x2="720" y2="195" />
                <line x1="0" y1="260" x2="720" y2="260" />
                <line x1="0" y1="325" x2="720" y2="325" />
              </g>

              {/* Bus Connections */}
              {/* PC -> LPC1788 */}
              <line x1="158" y1="115" x2="242" y2="115" stroke="#06B6D4" strokeWidth="1.75" markerEnd="url(#arrowCyan)" />
              <text x="200" y="106" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="IBM Plex Mono">ETH :80/:23</text>
              <text x="200" y="129" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono">UART0 57600</text>

              {/* LPC1788 J22 -> PSoC J2 */}
              <path d="M 438 98 L 496 98 L 496 74 L 528 74" fill="none" stroke="#06B6D4" strokeWidth="1.75" markerEnd="url(#arrowCyan)" />
              <text x="484" y="64" textAnchor="middle" fill="#22D3EE" fontSize="8.5" fontFamily="IBM Plex Mono">J22 ttyACM0</text>

              {/* LPC1788 J22 -> Wi-Spy */}
              <path d="M 438 122 L 496 122 L 496 175 L 528 175" fill="none" stroke="#06B6D4" strokeWidth="1.75" markerEnd="url(#arrowCyan)" />
              <text x="484" y="164" textAnchor="middle" fill="#22D3EE" fontSize="8.5" fontFamily="IBM Plex Mono">J22 wispy0</text>

              {/* LPC1788 J15 -> RingNet CN1 */}
              <path d="M 340 166 L 340 278 L 528 278" fill="none" stroke="#F59E0B" strokeWidth="1.75" markerEnd="url(#arrowAmber)" />
              <text x="434" y="269" textAnchor="middle" fill="#FBBF24" fontSize="9" fontFamily="IBM Plex Mono">Option A: J15-1,2,6,11 -&gt; CN1 SWD</text>

              {/* PSoC SIO -> RingNet CN1 (Option B dashed) */}
              <path d="M 615 114 L 615 130 M 672 114 L 672 246" fill="none" stroke="#94A3B8" strokeWidth="1.25" strokeDasharray="4 3" markerEnd="url(#arrowSlate)" />
              <text x="664" y="228" textAnchor="end" fill="#94A3B8" fontSize="8.5" fontFamily="IBM Plex Mono">Opt B: SIO Bridge</text>

              {/* LPC1788 J15 -> CaptionCall 67TB */}
              <path d="M 290 166 L 290 220 L 210 220" fill="none" stroke="#10B981" strokeWidth="1.75" markerEnd="url(#arrowCyan)" />
              <text x="258" y="211" textAnchor="middle" fill="#34D399" fontSize="8.5" fontFamily="IBM Plex Mono">J15-7/8 UART2 + LAN</text>

              {/* LPC1788 J15 -> Planned ESP32-D */}
              <path d="M 314 166 L 314 334 L 210 334" fill="none" stroke="#64748B" strokeWidth="1.25" strokeDasharray="4 3" markerEnd="url(#arrowSlate)" />
              <text x="262" y="325" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="IBM Plex Mono">UART2 / Hub</text>

              {/* Node: Host PC */}
              <g onClick={() => setSelectedNode('pc')} className="cursor-pointer">
                <rect
                  x="22" y="72" width="136" height="86" rx="6"
                  fill={selectedNode === 'pc' ? '#132032' : '#0F1522'}
                  stroke={selectedNode === 'pc' ? '#06B6D4' : '#334155'}
                  strokeWidth={selectedNode === 'pc' ? '2' : '1'}
                />
                <text x="34" y="96" fill="#F8FAFC" fontSize="12" fontWeight="600" fontFamily="IBM Plex Sans">Host PC · SDR</text>
                <text x="34" y="114" fill="#22D3EE" fontSize="9.5" fontFamily="IBM Plex Mono">10.0.0.1 · :8090</text>
                <text x="34" y="130" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono">rtl_tcp :1234</text>
                <text x="34" y="144" fill="#64748B" fontSize="9" fontFamily="IBM Plex Mono">PSoC :5050 · SSHFS</text>
              </g>

              {/* Node: LPC1788 */}
              <g onClick={() => setSelectedNode('lpc1788')} className="cursor-pointer">
                <rect
                  x="244" y="64" width="194" height="102" rx="6"
                  fill={selectedNode === 'lpc1788' ? '#132032' : '#0F1522'}
                  stroke={selectedNode === 'lpc1788' ? '#06B6D4' : '#334155'}
                  strokeWidth={selectedNode === 'lpc1788' ? '2' : '1'}
                />
                <text x="258" y="88" fill="#F8FAFC" fontSize="12.5" fontWeight="600" fontFamily="IBM Plex Sans">LPC1788 OEM Rev C</text>
                <text x="258" y="106" fill="#22D3EE" fontSize="9.5" fontFamily="IBM Plex Mono">NuttX 13.1.1 · 491,088 B</text>
                <text x="258" y="124" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono">480x272 LCD · 32M SDRAM</text>
                <text x="258" y="140" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono">42 SD ELFs · 10.0.0.2</text>
                <text x="258" y="155" fill="#64748B" fontSize="9" fontFamily="IBM Plex Mono">J22 OHCI 12K · J15 /dev/prog</text>
              </g>

              {/* Node: CY8CKIT-050B */}
              <g onClick={() => setSelectedNode('psoc5lp')} className="cursor-pointer">
                <rect
                  x="530" y="32" width="168" height="82" rx="6"
                  fill={selectedNode === 'psoc5lp' ? '#132032' : '#0F1522'}
                  stroke={selectedNode === 'psoc5lp' ? '#06B6D4' : '#334155'}
                  strokeWidth={selectedNode === 'psoc5lp' ? '2' : '1'}
                />
                <text x="542" y="54" fill="#F8FAFC" fontSize="12" fontWeight="600" fontFamily="IBM Plex Sans">CY8CKIT-050B</text>
                <text x="542" y="71" fill="#22D3EE" fontSize="9.5" fontFamily="IBM Plex Mono">PSoC 5LP FW v2.2</text>
                <text x="542" y="87" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono">CMD_UNIPROBE 0x6F</text>
                <text x="542" y="102" fill="#64748B" fontSize="9" fontFamily="IBM Plex Mono">DelSig · 781kS/s · LA16</text>
              </g>

              {/* Node: MetaGeek Wi-Spy */}
              <g onClick={() => setSelectedNode('wispy')} className="cursor-pointer">
                <rect
                  x="530" y="136" width="168" height="76" rx="6"
                  fill={selectedNode === 'wispy' ? '#132032' : '#0F1522'}
                  stroke={selectedNode === 'wispy' ? '#06B6D4' : '#334155'}
                  strokeWidth={selectedNode === 'wispy' ? '2' : '1'}
                />
                <text x="542" y="158" fill="#F8FAFC" fontSize="12" fontWeight="600" fontFamily="IBM Plex Sans">MetaGeek Wi-Spy</text>
                <text x="542" y="175" fill="#22D3EE" fontSize="9.5" fontFamily="IBM Plex Mono">/dev/wispy0 (USB HID)</text>
                <text x="542" y="191" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono">2.4 / 5 GHz · 8 Models</text>
                <text x="542" y="204" fill="#64748B" fontSize="9" fontFamily="IBM Plex Mono">wispy.elf Waterfall</text>
              </g>

              {/* Node: RingNet C50 */}
              <g onClick={() => setSelectedNode('ringnet')} className="cursor-pointer">
                <rect
                  x="530" y="248" width="168" height="92" rx="6"
                  fill={selectedNode === 'ringnet' ? '#1F1A10' : '#0F1522'}
                  stroke={selectedNode === 'ringnet' ? '#F59E0B' : '#334155'}
                  strokeWidth={selectedNode === 'ringnet' ? '2' : '1'}
                />
                <text x="542" y="270" fill="#F8FAFC" fontSize="12" fontWeight="600" fontFamily="IBM Plex Sans">RingNet C50 REV6-T</text>
                <text x="542" y="287" fill="#FBBF24" fontSize="9.5" fontFamily="IBM Plex Mono">RFNT v2 · nRF52 + SX1262</text>
                <text x="542" y="303" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono">Meshtastic US915 906.875</text>
                <text x="542" y="318" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono">BLE/ESB · LP8072 PIR</text>
                <text x="542" y="332" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono">SWD Mbox @ 0x20004000</text>
              </g>

              {/* Node: CaptionCall 67TB */}
              <g onClick={() => setSelectedNode('captioncall')} className="cursor-pointer">
                <rect
                  x="22" y="182" width="186" height="84" rx="6"
                  fill={selectedNode === 'captioncall' ? '#0F2421' : '#0F1522'}
                  stroke={selectedNode === 'captioncall' ? '#10B981' : '#334155'}
                  strokeWidth={selectedNode === 'captioncall' ? '2' : '1'}
                />
                <text x="34" y="203" fill="#F8FAFC" fontSize="12" fontWeight="600" fontFamily="IBM Plex Sans">CaptionCall 67TB</text>
                <text x="34" y="219" fill="#34D399" fontSize="9.5" fontFamily="IBM Plex Mono">Debian 13 · 6.12.121</text>
                <text x="34" y="235" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono">1024x600 · MQTT :1883</text>
                <text x="34" y="250" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono">10.0.0.3/24 · Bench Deck</text>
              </g>

              {/* Node: Planned ESP32-D */}
              <g onClick={() => setSelectedNode('esp32')} className="cursor-pointer">
                <rect
                  x="22" y="290" width="186" height="76" rx="6"
                  fill={selectedNode === 'esp32' ? '#132032' : '#0D121D'}
                  stroke={selectedNode === 'esp32' ? '#06B6D4' : '#334155'}
                  strokeWidth={selectedNode === 'esp32' ? '2' : '1'}
                  strokeDasharray={selectedNode === 'esp32' ? undefined : '4 3'}
                />
                <text x="34" y="310" fill="#E2E8F0" fontSize="12" fontWeight="600" fontFamily="IBM Plex Sans">Phase 3: ESP32-D Hub</text>
                <text x="34" y="326" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono">HMC241 · PE4302 · AD8317</text>
                <text x="34" y="341" fill="#64748B" fontSize="9" fontFamily="IBM Plex Mono">MQTT bonanza/rfhub/#</text>
                <text x="34" y="355" fill="#F59E0B" fontSize="8.5" fontFamily="IBM Plex Mono">J23 +5V &gt;= 500 mA only</text>
              </g>
            </svg>
          </div>
        </div>

        {/* Right Node Inspector */}
        <div className="lg:col-span-5 bg-[#0D111A] border border-slate-800 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono text-cyan-400">Selected Bench Node</div>
            <h3 className="text-xl font-semibold text-slate-100 mt-1">{detail.title}</h3>
            <p className="text-xs font-mono text-slate-400 mt-1">{detail.subtitle}</p>
            <p className="text-sm text-slate-300 mt-4 leading-relaxed">{detail.role}</p>

            <div className="mt-4 pt-4 border-t border-slate-800 space-y-2.5">
              <div className="text-xs text-slate-400">
                <span className="text-slate-200 font-medium">Status: </span>
                <span className="font-mono text-emerald-400">{detail.verifiedState}</span>
              </div>
              <div className="text-xs text-slate-400 leading-relaxed">
                <span className="text-slate-200 font-medium">Interconnect: </span>
                <span className="font-mono text-slate-300">{detail.linkSummary}</span>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-2.5 border-t border-slate-800 pt-4">
              {detail.specs.map((item) => (
                <div key={item.label} className="flex items-baseline justify-between gap-4 text-xs">
                  <dt className="text-slate-400 shrink-0">{item.label}</dt>
                  <dd className="font-mono tabular-nums text-slate-200 text-right">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap gap-3">
            {selectedNode === 'captioncall' || selectedNode === 'pc' || selectedNode === 'esp32' ? (
              <button
                onClick={() => onJumpToTab('captioncall')}
                className="px-4 py-2 text-xs font-medium rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0"
              >
                Open 67TB &amp; SDR Bench
              </button>
            ) : (
              <button
                onClick={() => onJumpToTab('lcd')}
                className="px-4 py-2 text-xs font-medium rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0"
              >
                Open 480x272 LCD Studio
              </button>
            )}
            <button
              onClick={() => onJumpToTab('unified')}
              className="px-4 py-2 text-xs font-medium rounded-md bg-cyan-500/15 text-cyan-200 border border-cyan-500/40 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0"
            >
              United Device GUIs
            </button>
            <button
              onClick={() => onJumpToTab('wiring')}
              className="px-4 py-2 text-xs font-medium rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              Inspect Wiring & Pins
            </button>
          </div>
        </div>
      </section>

      {/* Master Build Inventory Table */}
      <section className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Master Verified Build Inventory</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Workspace {SYSTEM_META.workspace} · Verified on live silicon {SYSTEM_META.lastUpdated}
            </p>
          </div>
          <button
            onClick={() => onJumpToTab('cli')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            View Build & Flash Runbook
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#0A0D14]">
                <th className="py-3 px-6">Component</th>
                <th className="py-3 px-4">Version</th>
                <th className="py-3 px-4 text-right">Size (Bytes)</th>
                <th className="py-3 px-4">Workspace & Staged Path</th>
                <th className="py-3 px-6">Sections & Verified Capabilities</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs">
              {BUILD_ARTIFACTS.map((b) => (
                <tr key={b.id} className="hover:bg-slate-900/50 transition-colors">
                  <td className="py-3.5 px-6 align-top">
                    <div className="font-medium text-slate-100">{b.name}</div>
                    <div className="text-slate-400 mt-0.5">{b.platform}</div>
                  </td>
                  <td className="py-3.5 px-4 align-top font-mono text-cyan-300 whitespace-nowrap">
                    {b.version}
                  </td>
                  <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    <div className="text-slate-100 font-medium">{b.sizeBytes.toLocaleString()} B</div>
                    {b.budgetPct && <div className="text-slate-500 mt-0.5">{b.budgetPct}</div>}
                  </td>
                  <td className="py-3.5 px-4 align-top font-mono text-slate-300">
                    <div>{b.workspacePath}</div>
                    <div className="text-slate-500 mt-0.5">{b.stagedPath}</div>
                  </td>
                  <td className="py-3.5 px-6 align-top">
                    <div className="font-mono text-slate-300">{b.sections}</div>
                    <div className="text-slate-400 mt-1">{b.capabilities}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Host Endpoints & SD Directory Map (2-column balanced split) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="text-base font-semibold text-slate-100">Bench Network &amp; SDR Endpoints</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Host PC {SYSTEM_META.hostIp} · LPC1788 {SYSTEM_META.boardIp} · CaptionCall 67TB {SYSTEM_META.bonanzaIp}
            </p>
          </div>
          <div className="divide-y divide-slate-800/80">
            {HOST_ENDPOINTS.map((ep) => (
              <div key={ep.service} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-slate-100">{ep.service}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{ep.purpose}</div>
                </div>
                <div className="sm:text-right shrink-0">
                  <div className="text-xs font-mono text-cyan-300">{ep.address}</div>
                  <div className="text-xs font-mono text-slate-500 mt-0.5">{ep.provider}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="text-base font-semibold text-slate-100">SD-Card Artifact & Directory Map</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              FAT32 mounted at /mnt/sdcard · 42 ELFs, firmware images, logs & captures
            </p>
          </div>
          <div className="divide-y divide-slate-800/80">
            {SD_DIRECTORY_MAP.map((dir) => (
              <div key={dir.path} className="px-6 py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-mono font-medium text-amber-300">{dir.path}</span>
                  <span className="text-xs text-slate-400">{dir.owner}</span>
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">{dir.contents}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
