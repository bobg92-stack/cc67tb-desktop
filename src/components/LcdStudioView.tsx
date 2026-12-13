import React, { useMemo, useState } from 'react';
import { Terminal, CornerDownLeft, RotateCcw, Crosshair } from 'lucide-react';
import { ELF_CATALOG, SYSTEM_META } from '../data/benchData';

type ScreenApp = 'LAUNCHER' | 'RFNET' | 'WISPY' | 'PROGLAB' | 'PSOCLAB';
type RfTab = 'SPEC' | 'MESH' | 'SUB-RX' | '2.4G' | 'IO/SEN' | 'LINK';
type PsocTab = 'IC/ROM' | 'DMM' | 'SCOPE' | 'AWG' | 'CURVE' | 'DIGI' | 'HACK';

const RF_PROTECTED_PINS = new Set([0, 1, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 21, 22]);

const PRESET_COMMANDS = [
  'ringtool.elf caps',
  'ringtool.elf auto sio',
  'ringtool.elf radio info',
  'ringtool.elf radio spec',
  'ringtool.elf radio mesh longfast',
  'ringtool.elf radio aes',
  'i2c dev -b 0 0x03 0x77',
  'free',
  'ps',
];

function evalNshCommand(raw: string): string[] {
  const cmd = raw.trim();
  if (!cmd) return [];
  if (cmd === 'help') {
    return [
      'Available verified commands:',
      '  ringtool.elf caps | sense sio | auto sio | probe | j15reset',
      '  ringtool.elf radio info | spec | 24g | mesh longfast | aes | meshtx "..."',
      '  i2c dev -b 0 0x03 0x77 | free | ps | uname -a | clear',
    ];
  }
  if (cmd === 'uname -a') {
    return ['NuttX 13.1.1-RC0 2026-12-09 arm open1788 (LPC1788 120MHz 32MiB SDRAM)'];
  }
  if (cmd === 'free') {
    return [
      '              total       used       free    largest  nused  nfree',
      'Umem:      32537340     314820   32222520   32194496     68      5',
      'Flash:       524288     491088      33200  (93.67% used, 91 syms)',
    ];
  }
  if (cmd === 'ps') {
    return [
      '  PID PRI POLICY   TYPE    STATE    COMMAND',
      '    0   0 FIFO     Kthread Ready    Idle_Task',
      '    1 192 RR       Kthread Waiting  hpwork',
      '    2 110 RR       Kthread Waiting  lpwork',
      '    4  50 RR       Kthread Waiting  usbhost (OHCI 12KiB Bank1)',
      '    5 100 RR       Task    Running  nsh_main',
      '    7 100 RR       Task    Waiting  nxwm',
      '   10 100 RR       Task    Waiting  telnetd (:23)',
      '   21 100 RR       Task    Waiting  /mnt/sdcard/bin/httpd.elf -d',
    ];
  }
  if (cmd.startsWith('i2c dev')) {
    return [
      '     0  1  2  3  4  5  6  7  8  9  a  b  c  d  e  f',
      '10: -- -- -- -- -- -- -- -- -- -- -- -- -- 1d -- --  (MMA7455L)',
      '40: -- -- -- -- -- -- -- -- 48 -- -- -- -- -- -- --  (LM75A)',
      '50: 50 -- -- -- -- 55 56 57 58 -- -- -- -- -- -- --  (EEPROM + PSoC 0x58)',
      '60: 60 -- -- -- 64 -- -- -- -- -- -- -- -- -- -- --  (PCA9532 + LCD PWM)',
    ];
  }
  if (cmd.startsWith('ringtool.elf caps')) {
    return [
      'PSoC Link : /dev/ttyACM0 (04b4:f232) RPC OK',
      'FW Version: v2.2 (CY8C5868AXI-LP035, dev=0x2E123069)',
      'PCAP=0x00001FFF  CCAP=0x000007FF  UNIPROBE=YES (CMD 0x6F)',
      'USB_MODE=0 (RPC)  BUS_IO=SIO_5VT  VDDA=5019 mV (calibrated)',
    ];
  }
  if (cmd.startsWith('ringtool.elf sense')) {
    return [
      'CMD_UNIPROBE SENSE (BUS=SIO_5VT, 4x470R + 2x220R harness):',
      '  W0 P12[4]: PU    (3298 mV, Rpu~10k)   -> cand SWCLK',
      '  W1 P12[5]: PU    (3304 mV, Rpu~10k)   -> cand SWDIO',
      '  W2 P12[6]: FLT   (  18 mV)            -> unused',
      '  W3 P12[7]: FLT   (  14 mV)            -> unused',
      '  W4 P12[2]: GND   (   3 mV, stiff)     -> LOCKED PROT',
      '  W5 P12[3]: VTREF (3312 mV, stiff)     -> LOCKED PROT',
    ];
  }
  if (cmd.startsWith('ringtool.elf auto')) {
    return [
      'CMD_UNIPROBE AUTO (SIO):',
      '  PASSIVE : W4=GND (LOCK)  W5=VTREF 3312mV (LOCK)  PROT=0x30',
      '  DETECTED: SWD_ARM (DPIDR=0x2BA01477, CTRL_AP=0x02880000 nRF52832)',
      '  CROSSBAR: g_pbus_map = [CLK:W0, DIO:W1, TDI:W2, TDO:W3, RST:W4*, 1W:W5*]',
      '  TARGET  : DEVID=D3E9DE5F4E5E3596  FLASH=512K  RAM=64K  APPROTECT=OPEN',
    ];
  }
  if (cmd.startsWith('ringtool.elf j15reset')) {
    return [
      'J15 SWD -> PSoC 5LP RESET_CR2 (0x400046F6) = 0x01 + nRST pulse 60ms',
      'PSoC unhalted cleanly. Remember to unplug J15 -> J3 before USB RPC.',
    ];
  }
  if (cmd.startsWith('ringtool.elf radio info')) {
    return [
      'RFNT v2 Mailbox @ 0x20004000 (MAGIC=0x52464E54) LINK=J15_SWD',
      'NODE=4E5E3596  DEVID=D3E9DE5F4E5E3596  VDD=3312mV  TEMP=27.4C',
      'SX1262: STATUS=0x22 (RX)  SF12_OK=1  ERR=0x0000  CDS=558mV  PIR=4',
      'SUB=SUB_MESH (906.875MHz LONGF)  2.4G=BLE_ACTV  AES_OK=0x03  RX=12 TX=3',
    ];
  }
  if (cmd.startsWith('ringtool.elf radio spec')) {
    return [
      'SX1262 SUB_SPEC: 902.200..927.600 MHz (128 bins @ 200 kHz)',
      'Peak: -58 dBm @ 906.800 MHz   Floor: -112 dBm   Sweep #142',
      '▁▁▁▁▂▁▁▁▁▁█▆▂▁▁▁▁▂▃▁▁▁▁▁▁▁▁▄▂▁▁▁▁▁▁▁▁▁▁▁▂▁▁▁▁▁▁▁',
    ];
  }
  if (cmd.startsWith('ringtool.elf radio mesh')) {
    if (cmd.includes('meshtx')) {
      const msg = cmd.split('meshtx')[1]?.trim().replace(/^"|"$/g, '') || 'CQ FIELD TEST';
      return [
        `HW AES-128-CTR (AQ==) -> Meshtastic US915 906.875MHz SF11/250k`,
        `TX OK: NODE=4E5E3596 PORT=TEXT_MESSAGE_APP HOP=3 "${msg}"`,
      ];
    }
    return [
      'Meshtastic US915 configured: preset=LONG_FAST (SF11 BW250 CR4/5)',
      'Freq=906.875 MHz  SyncWord=0x24B4  ChHash=0x08  TX=+14dBm (J15 safe)',
      'Sub-GHz mode switched to SUB_MESH (RX continuous).',
    ];
  }
  if (cmd.startsWith('ringtool.elf radio aes')) {
    return [
      'Running nRF52832 HW ECB + Meshtastic AES-128-CTR + Protobuf KAT...',
      '  ECB_KAT  : PASS (bit 0)',
      '  CTR_KAT  : PASS (bit 1)',
      '  aes_ok   : 0x03 [OK]',
    ];
  }
  if (cmd.startsWith('ringtool.elf radio 24g')) {
    return [
      'nRF52 2.4G SPEC: 2400..2483 MHz (84 channels @ 1 MHz)',
      'Peak: -49 dBm @ 2412 MHz (Wi-Fi Ch1)  Floor: -96 dBm',
      '▁▂▄▇█▆▃▂▁▁▁▂▃▅▆▄▂▁▁▁▁▁▂▄▆▇▅▂▁▁▁▁▁▁▂▁▁▁▁▁▁▁',
    ];
  }
  return [`nsh: ${cmd}: simulated command — try "help" or click a preset below.`];
}

export const LcdStudioView: React.FC = () => {
  const [activeApp, setActiveApp] = useState<ScreenApp>('RFNET');

  // Launcher state
  const [launcherCat, setLauncherCat] = useState<'ALL' | 'HW' | 'SYS' | 'FUN'>('ALL');
  const [launcherPage, setLauncherPage] = useState(0);
  const [webBgOn, setWebBgOn] = useState(true);
  const [launcherNotice, setLauncherNotice] = useState('READY · 32.2 MB SDRAM FREE · /dev/ttyACM0 OK');

  // RF NET state
  const [rfTab, setRfTab] = useState<RfTab>('SPEC');
  const [rfBand, setRfBand] = useState<'US915' | 'EU868' | 'ISM433'>('US915');
  const [rfRun, setRfRun] = useState(true);
  const [rfPeakReset, setRfPeakReset] = useState(0);
  const [rfHoverBin, setRfHoverBin] = useState<number | null>(null);
  const [meshPreset, setMeshPreset] = useState<'LONGF' | 'MEDF' | 'SHRTF' | 'LONGS'>('LONGF');
  const [meshRpt, setMeshRpt] = useState(true);
  const [meshBrg, setMeshBrg] = useState(false);
  const [meshPir, setMeshPir] = useState(true);
  const [aesKatDone, setAesKatDone] = useState(true);
  const [meshLog, setMeshLog] = useState<string[]>([
    'RX !a19f02c4 RSSI:-71 SNR:+9.5 TEXT "BASE PING"',
    'RX !4e5e3596 RSSI:-58 SNR:+11.0 NODEINFO "C50-LAB"',
  ]);
  const [subMod, setSubMod] = useState<'LORA' | 'FSK' | 'OOK' | 'CAD'>('LORA');
  const [subTxDbm, setSubTxDbm] = useState(14);
  const [rf24Mode, setRf24Mode] = useState<'ACTV' | 'PASS' | 'SPEC' | 'ESB' | '2M'>('SPEC');
  const [gpioStates, setGpioStates] = useState<Record<number, boolean>>({ 2: false, 3: true, 4: false, 6: true, 24: false, 25: true });
  const [rfLinkPref, setRfLinkPref] = useState<'AUTO' | 'J15' | 'PSOC'>('AUTO');
  const [rfLinkStatus, setRfLinkStatus] = useState('J15_SWD · RFNT v2 · DEVID D3E9DE5F4E5E3596');

  // Wi-Spy state
  const [wispyZoom, setWispyZoom] = useState<'FULL' | 'CH1-6' | 'C6-11' | 'C9-13' | 'TURBO'>('FULL');
  const [wispyOverlay, setWispyOverlay] = useState<'WIFI' | 'BLE' | 'ZIGB' | 'OFF'>('WIFI');
  const [wispyPeak, setWispyPeak] = useState(true);
  const [wispyHold, setWispyHold] = useState(false);
  const [wispyHoverX, setWispyHoverX] = useState<number | null>(null);

  // PROG LAB state
  const [progLink, setProgLink] = useState<'LINK:J15' | 'PSOC:P3' | 'SIO:1.8V' | 'SIO:5VT'>('SIO:5VT');
  const [progFamily, setProgFamily] = useState<'JTAG' | 'SWD' | 'SPI25' | 'I2C/MW' | 'AVR/PIC' | 'UART'>('SWD');
  const [probeRan, setProbeRan] = useState(true);
  const [probePins, setProbePins] = useState([
    { w: 'W0', pin: 'P12[4]', state: 'PU', mv: 3298, role: 'SWCLK' },
    { w: 'W1', pin: 'P12[5]', state: 'PU', mv: 3304, role: 'SWDIO' },
    { w: 'W2', pin: 'P12[6]', state: 'FLT', mv: 18, role: 'TDI' },
    { w: 'W3', pin: 'P12[7]', state: 'FLT', mv: 14, role: 'TDO' },
    { w: 'W4', pin: 'P12[2]', state: 'GND', mv: 3, role: 'LOCKED' },
    { w: 'W5', pin: 'P12[3]', state: 'VTREF', mv: 3312, role: 'LOCKED' },
  ]);
  const [progMsg, setProgMsg] = useState('UNIPROBE AUTO: SWD_ARM DPIDR=0x2BA01477 (nRF52832)');

  // PSOC LAB state
  const [psocTab, setPsocTab] = useState<PsocTab>('SCOPE');
  const [icTarget, setIcTarget] = useState<'74HC00' | '74HC595' | '27C256' | 'SST39SF040'>('74HC595');
  const [icResult, setIcResult] = useState('PASS 16/16 VECTORS (MASK=0x0000)');
  const [dmmGain, setDmmGain] = useState<1 | 2 | 4 | 8>(1);
  const [scopeDepth, setScopeDepth] = useState<256 | 1024 | 4096>(1024);
  const [scopeTrig, setScopeTrig] = useState(50);
  const [scopeZoom, setScopeZoom] = useState(1);
  const [awgWave, setAwgWave] = useState<'SINE' | 'TRI' | 'SQR' | 'SAW'>('SINE');
  const [awgHz, setAwgHz] = useState(5000);
  const [laDecode, setLaDecode] = useState<'SPI' | 'I2C' | 'UART'>('SPI');
  const [servoUs, setServoUs] = useState(1500);
  const [usbModeTarget, setUsbModeTarget] = useState<'RPC' | 'SERPROG' | 'BITBANG' | 'SUMP' | 'BUSPIRATE'>('RPC');
  const [usbArmed, setUsbArmed] = useState(false);

  // Console state
  const [consoleLog, setConsoleLog] = useState<Array<{ cmd: string; out: string[] }>>([
    {
      cmd: 'ringtool.elf caps',
      out: evalNshCommand('ringtool.elf caps'),
    },
    {
      cmd: 'ringtool.elf radio info',
      out: evalNshCommand('ringtool.elf radio info'),
    },
  ]);
  const [consoleInput, setConsoleInput] = useState('');

  const runConsole = (cmdStr: string) => {
    const trimmed = cmdStr.trim();
    if (!trimmed) return;
    if (trimmed === 'clear') {
      setConsoleLog([]);
      setConsoleInput('');
      return;
    }
    const out = evalNshCommand(trimmed);
    setConsoleLog((prev) => [...prev.slice(-8), { cmd: trimmed, out }]);
    setConsoleInput('');
  };

  // Filtered launcher tiles
  const tiledApps = useMemo(() => {
    const base = ELF_CATALOG.filter((a) => !a.isCliOnly && !a.isLauncher);
    if (launcherCat === 'ALL') return base;
    return base.filter((a) => a.category === launcherCat);
  }, [launcherCat]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(tiledApps.length / pageSize));
  const safePage = Math.min(launcherPage, totalPages - 1);
  const pageItems = tiledApps.slice(safePage * pageSize, safePage * pageSize + pageSize);

  // RF Spectrum curve (128 bins)
  const rfSpecBins = useMemo(() => {
    const arr: number[] = [];
    const peakCenter = rfBand === 'US915' ? 23 : rfBand === 'EU868' ? 54 : 68;
    for (let i = 0; i < 128; i++) {
      const dist1 = Math.abs(i - peakCenter);
      const dist2 = Math.abs(i - 84);
      const lobe1 = Math.exp(-(dist1 * dist1) / 14) * 52;
      const lobe2 = Math.exp(-(dist2 * dist2) / 9) * 28;
      const ripple = ((i * 19 + rfPeakReset * 7) % 11) * 0.7;
      const dbm = Math.max(-114, Math.min(-45, -112 + lobe1 + lobe2 + ripple));
      arr.push(dbm);
    }
    return arr;
  }, [rfBand, rfPeakReset]);

  const rfBandInfo = useMemo(() => {
    if (rfBand === 'US915') return { start: 902.2, step: 0.2, label: '902.2–927.6 MHz' };
    if (rfBand === 'EU868') return { start: 863.0, step: 0.055, label: '863.0–870.0 MHz' };
    return { start: 430.0, step: 0.08, label: '430.0–440.2 MHz' };
  }, [rfBand]);

  // Wi-Spy 2.4 GHz curve (84 bins)
  const wispyBins = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < 84; i++) {
      // Wi-Fi Ch1 (2412 = bin 12), Ch6 (2437 = bin 37), Ch11 (2462 = bin 62)
      const c1 = Math.exp(-Math.pow(i - 12, 2) / 36) * 44;
      const c6 = Math.exp(-Math.pow(i - 37, 2) / 40) * 32;
      const c11 = Math.exp(-Math.pow(i - 62, 2) / 30) * 38;
      const ble = i === 2 || i === 26 || i === 80 ? 22 : 0;
      const noise = ((i * 13) % 7) * 0.9;
      arr.push(Math.max(-98, Math.min(-38, -96 + c1 + c6 + c11 + ble + noise)));
    }
    return arr;
  }, []);

  const wispyRange = useMemo(() => {
    switch (wispyZoom) {
      case 'CH1-6': return { start: 0, end: 46, label: '2400–2446 MHz' };
      case 'C6-11': return { start: 26, end: 73, label: '2426–2473 MHz' };
      case 'C9-13': return { start: 42, end: 83, label: '2442–2483 MHz' };
      default: return { start: 0, end: 83, label: '2400–2483 MHz' };
    }
  }, [wispyZoom]);

  const handleRunUniprobe = (mode: 'AUTO' | 'SENSE') => {
    setProbeRan(true);
    if (mode === 'SENSE') {
      setProgMsg('CMD_UNIPROBE SENSE: 2 stiff rails (W4=GND, W5=VTREF 3.31V), 2 PU');
    } else {
      setProgMsg(`CMD_UNIPROBE AUTO (${progLink}): SWD_ARM locked, crossbar active`);
    }
    setProbePins([
      { w: 'W0', pin: progLink === 'PSOC:P3' ? 'P3[0]' : 'P12[4]', state: 'PU', mv: 3298, role: 'SWCLK' },
      { w: 'W1', pin: progLink === 'PSOC:P3' ? 'P3[1]' : 'P12[5]', state: 'PU', mv: 3304, role: 'SWDIO' },
      { w: 'W2', pin: progLink === 'PSOC:P3' ? 'P3[2]' : 'P12[6]', state: 'FLT', mv: 18, role: 'TDI' },
      { w: 'W3', pin: progLink === 'PSOC:P3' ? 'P3[3]' : 'P12[7]', state: 'FLT', mv: 14, role: 'TDO' },
      { w: 'W4', pin: progLink === 'PSOC:P3' ? 'P3[4]' : 'P12[2]', state: 'GND', mv: 3, role: 'LOCKED' },
      { w: 'W5', pin: progLink === 'PSOC:P3' ? 'P3[5]' : 'P12[3]', state: 'VTREF', mv: 3312, role: 'LOCKED' },
    ]);
  };

  const handleResetMap = () => {
    setProbeRan(false);
    setProgMsg('g_pbus_map reset to 1:1 defaults · PROT mask cleared');
    setProbePins([
      { w: 'W0', pin: 'P12[4]', state: '1:1', mv: 0, role: 'CLK' },
      { w: 'W1', pin: 'P12[5]', state: '1:1', mv: 0, role: 'TMS/DIO' },
      { w: 'W2', pin: 'P12[6]', state: '1:1', mv: 0, role: 'TDI' },
      { w: 'W3', pin: 'P12[7]', state: '1:1', mv: 0, role: 'TDO' },
      { w: 'W4', pin: 'P12[2]', state: '1:1', mv: 0, role: 'RST' },
      { w: 'W5', pin: 'P12[3]', state: '1:1', mv: 0, role: '1W/SDI' },
    ]);
  };

  const openTileFromLauncher = (tile: string) => {
    if (tile === 'RF NET') setActiveApp('RFNET');
    else if (tile === 'WI-SPY') setActiveApp('WISPY');
    else if (tile === 'PROG LAB') setActiveApp('PROGLAB');
    else if (tile === 'PSOC LAB') setActiveApp('PSOCLAB');
    else setLauncherNotice(`EXEC /mnt/sdcard/bin/${tile.toLowerCase().replace(/[^a-z0-9]/g, '')}.elf -> SDRAM OK`);
  };

  return (
    <div className="space-y-6">
      {/* Header strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            480×272 Interactive Touchscreen Studio & NSH Console
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Live simulator of the LPC1788 RGB565 TFT framebuffer apps paired with a Telnet NSH &amp; <span className="font-mono text-slate-300">ringtool.elf</span> command terminal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 border border-slate-800 bg-[#0D111A] p-1">
          {([
            ['LAUNCHER', 'Launcher'],
            ['RFNET', 'RF NET'],
            ['WISPY', 'Wi-Spy'],
            ['PROGLAB', 'PROG LAB'],
            ['PSOCLAB', 'PSOC LAB'],
          ] as [ScreenApp, string][]).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setActiveApp(id)}
              className={`px-2.5 py-1 text-xs font-mono transition-colors ${
                activeApp === id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Asymmetric Split Console */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: 480x272 Framebuffer Simulator */}
        <div className="xl:col-span-7 bg-[#0D111A] border border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 pb-3 mb-3 border-b border-slate-800">
            <span>/dev/fb0 · 480×272 RGB565 · ADS7843E /dev/input0</span>
            <span className="tabular-nums text-slate-500">
              APP: <span className="text-cyan-400">{activeApp}</span>
            </span>
          </div>

          {/* Scaled 480:272 Screen Surface */}
          <div className="w-full overflow-x-auto">
            <div className="min-w-[480px] w-full aspect-[480/272] bg-[#04070D] border border-slate-700 flex flex-col select-none font-mono text-[11px] leading-tight text-slate-200 overflow-hidden">
              {/* --- 1. LAUNCHER --- */}
              {activeApp === 'LAUNCHER' && (
                <div className="flex flex-col h-full">
                  <div className="h-8 bg-[#0E1624] border-b border-slate-800 px-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-300 font-semibold">LPC5LP LAUNCHER</span>
                      <span className="text-slate-500">·</span>
                      <button
                        onClick={() => setWebBgOn((v) => !v)}
                        className={webBgOn ? 'text-cyan-400 font-semibold' : 'text-slate-600'}
                        title="Toggle background httpd.elf badge"
                      >
                        WEB:{webBgOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['ALL', 'HW', 'SYS', 'FUN'] as const).map((cat) => (
                        <button
                          key={cat}
                          onClick={() => {
                            setLauncherCat(cat);
                            setLauncherPage(0);
                          }}
                          className={`px-1.5 py-0.5 text-[10px] border ${
                            launcherCat === cat
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : 'border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 grid grid-cols-4 grid-rows-3 gap-1.5 p-2 bg-[#050911]">
                    {pageItems.map((app) => {
                      const isLiveSim = ['RF NET', 'WI-SPY', 'PROG LAB', 'PSOC LAB'].includes(app.tile);
                      return (
                        <button
                          key={app.binary}
                          onClick={() => openTileFromLauncher(app.tile)}
                          className={`flex flex-col justify-between p-1.5 text-left border transition-colors ${
                            isLiveSim
                              ? 'border-cyan-500/50 bg-[#0D1A2B] hover:bg-[#13253D]'
                              : 'border-slate-800 bg-[#0B101B] hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`font-semibold text-[11px] truncate ${isLiveSim ? 'text-cyan-300' : 'text-slate-200'}`}>
                              {app.tile}
                            </span>
                            <span className="text-[9px] text-slate-500">{app.category}</span>
                          </div>
                          <div className="text-[9px] text-slate-400 truncate">{app.binary}</div>
                          <div className="flex items-center justify-between text-[9px] tabular-nums text-slate-500">
                            <span>{(app.sizeBytes / 1024).toFixed(1)}K</span>
                            {isLiveSim && <span className="text-emerald-400">OPEN</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="h-7 bg-[#0E1624] border-t border-slate-800 px-2 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 truncate max-w-[320px]">{launcherNotice}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setLauncherPage((p) => Math.max(0, p - 1))}
                        className="px-1.5 py-0.5 border border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        &lt;
                      </button>
                      <span className="tabular-nums text-slate-400">
                        {safePage + 1}/{totalPages}
                      </span>
                      <button
                        onClick={() => setLauncherPage((p) => Math.min(totalPages - 1, p + 1))}
                        className="px-1.5 py-0.5 border border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        &gt;
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* --- 2. RF NET (rfnet.elf) --- */}
              {activeApp === 'RFNET' && (
                <div className="flex flex-col h-full">
                  <div className="h-8 bg-[#0E1624] border-b border-slate-800 px-2 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {(['SPEC', 'MESH', 'SUB-RX', '2.4G', 'IO/SEN', 'LINK'] as RfTab[]).map((t) => (
                        <button
                          key={t}
                          onClick={() => setRfTab(t)}
                          className={`px-1.5 py-0.5 text-[10px] border ${
                            rfTab === t
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : 'border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setActiveApp('LAUNCHER')}
                      className="px-2 py-0.5 border border-rose-500/50 bg-rose-500/15 text-rose-300 text-[10px]"
                    >
                      EXIT
                    </button>
                  </div>

                  {/* RF NET Body */}
                  <div className="flex-1 p-2 flex flex-col justify-between bg-[#05080F] overflow-hidden">
                    {rfTab === 'SPEC' && (
                      <>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                          <span className="tabular-nums">
                            SX1262 {rfBand} ({rfBandInfo.label}) · PEAK: <span className="text-amber-300">-58 dBm</span> · FLOOR: -112 dBm
                          </span>
                          <span className="tabular-nums text-cyan-300">
                            {rfHoverBin !== null
                              ? `${(rfBandInfo.start + rfHoverBin * rfBandInfo.step).toFixed(2)} MHz · ${rfSpecBins[rfHoverBin].toFixed(0)} dBm`
                              : 'Hover trace'}
                          </span>
                        </div>
                        <div className="flex-1 border border-slate-800 bg-[#03050A] relative overflow-hidden">
                          <svg
                            viewBox="0 0 460 140"
                            className="w-full h-full cursor-crosshair"
                            onMouseMove={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const x = (e.clientX - rect.left) / rect.width;
                              setRfHoverBin(Math.max(0, Math.min(127, Math.floor(x * 128))));
                            }}
                            onMouseLeave={() => setRfHoverBin(null)}
                          >
                            {[25, 55, 85, 115].map((y) => (
                              <line key={y} x1="0" y1={y} x2="460" y2={y} stroke="#1E293B" strokeWidth="0.6" strokeDasharray="3 3" />
                            ))}
                            {/* Peak Hold */}
                            <polyline
                              fill="none"
                              stroke="#F59E0B"
                              strokeOpacity="0.65"
                              strokeWidth="1"
                              points={rfSpecBins
                                .map((dbm, i) => {
                                  const x = (i / 127) * 460;
                                  const y = 132 - ((dbm + 115 + 4) / 75) * 120;
                                  return `${x.toFixed(1)},${Math.max(6, y).toFixed(1)}`;
                                })
                                .join(' ')}
                            />
                            {/* Live trace */}
                            <polyline
                              fill="none"
                              stroke="#22D3EE"
                              strokeWidth="1.5"
                              points={rfSpecBins
                                .map((dbm, i) => {
                                  const x = (i / 127) * 460;
                                  const y = 132 - ((dbm + 115) / 75) * 120;
                                  return `${x.toFixed(1)},${Math.max(8, y).toFixed(1)}`;
                                })
                                .join(' ')}
                            />
                            {rfHoverBin !== null && (
                              <line
                                x1={(rfHoverBin / 127) * 460}
                                y1="0"
                                x2={(rfHoverBin / 127) * 460}
                                y2="140"
                                stroke="#E2E8F0"
                                strokeWidth="0.8"
                                strokeDasharray="2 2"
                              />
                            )}
                          </svg>
                        </div>
                        {/* Waterfall bar strip */}
                        <div className="h-7 mt-1 border border-slate-800 flex overflow-hidden">
                          {rfSpecBins.map((dbm, i) => {
                            const norm = Math.max(0, Math.min(1, (dbm + 114) / 62));
                            const bg =
                              norm > 0.72 ? '#EF4444' : norm > 0.45 ? '#F59E0B' : norm > 0.22 ? '#0891B2' : '#0B1324';
                            return <div key={i} className="flex-1 h-full" style={{ backgroundColor: bg }} />;
                          })}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[10px]">
                          <div className="flex gap-1">
                            <button
                              onClick={() =>
                                setRfBand((b) => (b === 'US915' ? 'EU868' : b === 'EU868' ? 'ISM433' : 'US915'))
                              }
                              className="px-2 py-0.5 border border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                            >
                              BAND:{rfBand}
                            </button>
                            <button
                              onClick={() => setRfPeakReset((n) => n + 1)}
                              className="px-2 py-0.5 border border-slate-700 text-slate-300"
                            >
                              CLR PEAK
                            </button>
                            <button
                              onClick={() => setRfRun((r) => !r)}
                              className="px-2 py-0.5 border border-slate-700 text-slate-300"
                            >
                              {rfRun ? 'RUN' : 'PAUSED'}
                            </button>
                          </div>
                          <span className="text-slate-500 tabular-nums">SF12_OK=1 · SWEEP 128-BIN</span>
                        </div>
                      </>
                    )}

                    {rfTab === 'MESH' && (
                      <div className="flex flex-col h-full justify-between">
                        <div className="flex items-center justify-between text-[10px] border-b border-slate-800 pb-1">
                          <span className="text-cyan-300 tabular-nums">
                            US915 906.875 MHz · SW=0x24B4 · CH=0x08 · NODE !4E5E3596
                          </span>
                          <span className={aesKatDone ? 'text-emerald-400' : 'text-amber-300'}>
                            {aesKatDone ? 'AES:OK (0x03)' : 'AES:PENDING'}
                          </span>
                        </div>
                        <div className="flex-1 my-1.5 p-2 bg-[#080D17] border border-slate-800 space-y-1 overflow-y-auto text-[10px]">
                          {meshLog.map((line, i) => (
                            <div key={i} className="text-slate-300 tabular-nums">
                              {line}
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1 text-[10px]">
                          <button
                            onClick={() =>
                              setMeshPreset((p) =>
                                p === 'LONGF' ? 'MEDF' : p === 'MEDF' ? 'SHRTF' : p === 'SHRTF' ? 'LONGS' : 'LONGF'
                              )
                            }
                            className="px-1.5 py-0.5 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                          >
                            PR:{meshPreset}
                          </button>
                          <button
                            onClick={() => setMeshRpt((v) => !v)}
                            className={`px-1.5 py-0.5 border ${meshRpt ? 'border-emerald-500/50 text-emerald-300' : 'border-slate-700 text-slate-400'}`}
                          >
                            RPT:{meshRpt ? 'ON' : 'OFF'}
                          </button>
                          <button
                            onClick={() => setMeshBrg((v) => !v)}
                            className={`px-1.5 py-0.5 border ${meshBrg ? 'border-emerald-500/50 text-emerald-300' : 'border-slate-700 text-slate-400'}`}
                          >
                            BRG:{meshBrg ? 'ON' : 'OFF'}
                          </button>
                          <button
                            onClick={() => setMeshPir((v) => !v)}
                            className={`px-1.5 py-0.5 border ${meshPir ? 'border-amber-500/50 text-amber-300' : 'border-slate-700 text-slate-400'}`}
                          >
                            PIR:{meshPir ? 'ON' : 'OFF'}
                          </button>
                          <button
                            onClick={() => {
                              setAesKatDone(true);
                              setMeshLog((l) => [...l.slice(-4), 'KAT PASS: HW ECB + AES-128-CTR + Protobuf (aes_ok=0x03)']);
                            }}
                            className="px-1.5 py-0.5 border border-slate-700 text-slate-200"
                          >
                            AES KAT
                          </button>
                          <button
                            onClick={() =>
                              setMeshLog((l) => [
                                ...l.slice(-4),
                                `TX !4e5e3596 (${meshPreset}) "CQ BENCH TEST"`,
                              ])
                            }
                            className="px-1.5 py-0.5 border border-cyan-500/50 bg-cyan-500/20 text-cyan-200"
                          >
                            TX MSG
                          </button>
                          <button
                            onClick={() =>
                              setMeshLog((l) => [
                                ...l.slice(-4),
                                'TX !4e5e3596 NODEINFO_APP + TELEMETRY (VDD=3.31V)',
                              ])
                            }
                            className="px-1.5 py-0.5 border border-slate-700 text-slate-200"
                          >
                            NODEINFO
                          </button>
                        </div>
                      </div>
                    )}

                    {rfTab === 'SUB-RX' && (
                      <div className="flex flex-col h-full justify-between">
                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          <div className="p-2 border border-slate-800 bg-[#080D17]">
                            <div className="text-slate-500">MODULATION</div>
                            <div className="text-cyan-300 font-semibold mt-0.5">{subMod} · 915.0 MHz</div>
                          </div>
                          <div className="p-2 border border-slate-800 bg-[#080D17]">
                            <div className="text-slate-500">TX POWER</div>
                            <div className={`font-semibold mt-0.5 tabular-nums ${subTxDbm > 14 ? 'text-amber-300' : 'text-emerald-300'}`}>
                              +{subTxDbm} dBm {subTxDbm > 14 ? '▲ >J15' : '● J15 OK'}
                            </div>
                          </div>
                          <div className="p-2 border border-slate-800 bg-[#080D17]">
                            <div className="text-slate-500">SX1262 STATUS</div>
                            <div className="text-slate-200 mt-0.5 tabular-nums">ERR=0x0000 · SF12</div>
                          </div>
                        </div>
                        <div className="p-2 border border-slate-800 bg-[#080D17] text-[10px] text-slate-300 space-y-1">
                          <div>LAST PKT: [LoRa SF9 BW125] LEN=24 RSSI=-64 dBm SNR=+8.2 dB</div>
                          <div className="text-slate-400">HEX: 52 46 4E 54 02 00 4E 5E 35 96 00 1A 7F C2 11 08</div>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <div className="flex gap-1">
                            {(['LORA', 'FSK', 'OOK', 'CAD'] as const).map((m) => (
                              <button
                                key={m}
                                onClick={() => setSubMod(m)}
                                className={`px-2 py-0.5 border ${subMod === m ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 text-slate-400'}`}
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-1 items-center">
                            <button
                              onClick={() => setSubTxDbm((p) => Math.max(2, p - 2))}
                              className="px-2 py-0.5 border border-slate-700 text-slate-300"
                            >
                              PWR-
                            </button>
                            <button
                              onClick={() => setSubTxDbm((p) => Math.min(22, p + 2))}
                              className="px-2 py-0.5 border border-slate-700 text-slate-300"
                            >
                              PWR+
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {rfTab === '2.4G' && (
                      <div className="flex flex-col h-full justify-between">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-cyan-300">nRF52832 2.4 GHz · MODE:{rf24Mode} (Concurrent w/ SX1262)</span>
                          <div className="flex gap-1">
                            {(['SPEC', 'ACTV', 'PASS', 'ESB', '2M'] as const).map((m) => (
                              <button
                                key={m}
                                onClick={() => setRf24Mode(m)}
                                className={`px-1.5 py-0.5 border ${rf24Mode === m ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 text-slate-400'}`}
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                        </div>
                        {rf24Mode === 'SPEC' ? (
                          <div className="flex-1 my-1.5 border border-slate-800 bg-[#03050A]">
                            <svg viewBox="0 0 460 120" className="w-full h-full">
                              <polyline
                                fill="none"
                                stroke="#38BDF8"
                                strokeWidth="1.5"
                                points={wispyBins
                                  .map((dbm, i) => {
                                    const x = (i / 83) * 460;
                                    const y = 112 - ((dbm + 100) / 65) * 102;
                                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                                  })
                                  .join(' ')}
                              />
                            </svg>
                          </div>
                        ) : (
                          <div className="flex-1 my-1.5 p-2 border border-slate-800 bg-[#080D17] space-y-1 text-[10px] tabular-nums">
                            <div className="text-slate-500">MAC               RSSI   TYPE   NAME / MFG</div>
                            <div className="text-slate-200">E4:61:8B:22:09:A1 -52dBm ADV    RingNet-Bridge (0xFFFF)</div>
                            <div className="text-slate-300">C8:2B:96:44:10:FE -67dBm SCAN   ESP32-Lab-Sensor</div>
                            <div className="text-slate-400">74:DA:EA:19:03:7C -79dBm ADV    Apple Inc. (0x004C)</div>
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 tabular-nums">
                          2400–2483 MHz · 84 CH · PEAK -49 dBm @ 2412 MHz · FLOOR -96 dBm
                        </div>
                      </div>
                    )}

                    {rfTab === 'IO/SEN' && (
                      <div className="flex flex-col h-full justify-between">
                        <div className="flex items-center justify-between text-[10px] tabular-nums border-b border-slate-800 pb-1">
                          <span>VDD: <span className="text-emerald-300">3312 mV</span></span>
                          <span>DIE: <span className="text-cyan-300">27.4 °C</span></span>
                          <span>CDS: <span className="text-slate-200">558 mV</span></span>
                          <span>PIR: <span className="text-amber-300">4</span></span>
                          <span>TRNG: <span className="text-slate-400">0x9A4F2C11</span></span>
                        </div>
                        <div className="grid grid-cols-8 gap-1 my-1.5">
                          {Array.from({ length: 32 }, (_, pin) => {
                            const locked = RF_PROTECTED_PINS.has(pin);
                            const high = Boolean(gpioStates[pin]);
                            return (
                              <button
                                key={pin}
                                disabled={locked}
                                onClick={() => setGpioStates((prev) => ({ ...prev, [pin]: !prev[pin] }))}
                                className={`py-1 text-[9px] tabular-nums border ${
                                  locked
                                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 cursor-not-allowed'
                                    : high
                                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                                    : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:border-slate-600'
                                }`}
                                title={locked ? 'PROTECTED_PIN_MASK (SX1262/XTAL/NFC)' : 'Toggle safe GPIO'}
                              >
                                P0.{pin.toString().padStart(2, '0')}
                              </button>
                            );
                          })}
                        </div>
                        <div className="text-[9px] text-slate-500">
                          Amber pins locked by firmware PROTECTED_PIN_MASK (st=-2) · Click any grey/green pin to toggle
                        </div>
                      </div>
                    )}

                    {rfTab === 'LINK' && (
                      <div className="flex flex-col h-full justify-between">
                        <div className="p-2 border border-slate-800 bg-[#080D17] text-[10px] space-y-1">
                          <div className="text-cyan-300">STATUS: {rfLinkStatus}</div>
                          <div className="text-slate-400">MAILBOX: 0x20004000 (RFNT v2) · CTRL_AP_IDR=0x02880000</div>
                          <div className="text-slate-500">SAFETY: rswd_is_nrf52() active · blocks non-nRF52 flash</div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[10px]">
                          <button
                            onClick={() =>
                              setRfLinkPref((p) => (p === 'AUTO' ? 'J15' : p === 'J15' ? 'PSOC' : 'AUTO'))
                            }
                            className="px-2 py-1 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                          >
                            PREF:{rfLinkPref}
                          </button>
                          <button
                            onClick={() => setRfLinkStatus(`${rfLinkPref} RECONNECTED · RFNT v2 OK`)}
                            className="px-2 py-1 border border-slate-700 text-slate-200"
                          >
                            RECONNECT
                          </button>
                          <button
                            onClick={() => setRfLinkStatus('APPROTECT ALREADY OPEN (CTRL_AP=0x02880000)')}
                            className="px-2 py-1 border border-slate-700 text-slate-200"
                          >
                            UNLOCK AP
                          </button>
                          <button
                            onClick={() => setRfLinkStatus('VERIFIED ring_c50_radio.bin (11,348 B) IN FLASH')}
                            className="px-2 py-1 border border-emerald-500/40 text-emerald-300"
                          >
                            FLASH RADIO
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* --- 3. WI-SPY (wispy.elf) --- */}
              {activeApp === 'WISPY' && (
                <div className="flex flex-col h-full">
                  <div className="h-8 bg-[#0E1624] border-b border-slate-800 px-2 flex items-center justify-between text-[10px]">
                    <span className="text-cyan-300 font-semibold">
                      WI-SPY /dev/wispy0 · {wispyRange.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 tabular-nums">
                        {wispyHoverX !== null
                          ? `${2400 + wispyHoverX} MHz · ${wispyBins[wispyHoverX].toFixed(0)} dBm`
                          : 'PEAK -49 dBm @ Ch1'}
                      </span>
                      <button
                        onClick={() => setActiveApp('LAUNCHER')}
                        className="px-2 py-0.5 border border-rose-500/50 bg-rose-500/15 text-rose-300"
                      >
                        EXIT
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 p-2 flex flex-col justify-between bg-[#05080F]">
                    <div className="flex-1 border border-slate-800 bg-[#03050A] relative overflow-hidden">
                      <svg
                        viewBox="0 0 460 135"
                        className="w-full h-full cursor-crosshair"
                        onMouseMove={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                          const bin = Math.round(wispyRange.start + frac * (wispyRange.end - wispyRange.start));
                          setWispyHoverX(Math.max(0, Math.min(83, bin)));
                        }}
                        onMouseLeave={() => setWispyHoverX(null)}
                      >
                        {wispyOverlay === 'WIFI' &&
                          [
                            { label: 'Ch1', bin: 12 },
                            { label: 'Ch6', bin: 37 },
                            { label: 'Ch11', bin: 62 },
                          ].map((ch) => {
                            if (ch.bin < wispyRange.start || ch.bin > wispyRange.end) return null;
                            const x = ((ch.bin - wispyRange.start) / (wispyRange.end - wispyRange.start)) * 460;
                            return (
                              <g key={ch.label}>
                                <line x1={x} y1="0" x2={x} y2="135" stroke="#1E293B" strokeWidth="1" />
                                <text x={x + 3} y="12" fill="#64748B" fontSize="9">
                                  {ch.label}
                                </text>
                              </g>
                            );
                          })}
                        {wispyOverlay === 'BLE' &&
                          [2, 26, 80].map((bin) => {
                            if (bin < wispyRange.start || bin > wispyRange.end) return null;
                            const x = ((bin - wispyRange.start) / (wispyRange.end - wispyRange.start)) * 460;
                            return (
                              <line key={bin} x1={x} y1="0" x2={x} y2="135" stroke="#38BDF8" strokeOpacity="0.35" strokeDasharray="2 2" />
                            );
                          })}
                        {wispyOverlay === 'ZIGB' &&
                          [5, 25, 50, 75].map((bin) => {
                            if (bin < wispyRange.start || bin > wispyRange.end) return null;
                            const x = ((bin - wispyRange.start) / (wispyRange.end - wispyRange.start)) * 460;
                            return (
                              <line key={bin} x1={x} y1="0" x2={x} y2="135" stroke="#10B981" strokeOpacity="0.35" strokeDasharray="2 2" />
                            );
                          })}
                        {wispyPeak && (
                          <polyline
                            fill="none"
                            stroke="#F59E0B"
                            strokeWidth="1"
                            strokeOpacity="0.7"
                            points={wispyBins
                              .slice(wispyRange.start, wispyRange.end + 1)
                              .map((dbm, idx, arr) => {
                                const x = (idx / Math.max(1, arr.length - 1)) * 460;
                                const y = 128 - ((dbm + 100 + 5) / 68) * 116;
                                return `${x.toFixed(1)},${Math.max(5, y).toFixed(1)}`;
                              })
                              .join(' ')}
                          />
                        )}
                        <polyline
                          fill="none"
                          stroke="#22D3EE"
                          strokeWidth="1.6"
                          points={wispyBins
                            .slice(wispyRange.start, wispyRange.end + 1)
                            .map((dbm, idx, arr) => {
                              const x = (idx / Math.max(1, arr.length - 1)) * 460;
                              const y = 128 - ((dbm + 100) / 68) * 116;
                              return `${x.toFixed(1)},${Math.max(8, y).toFixed(1)}`;
                            })
                            .join(' ')}
                        />
                        {wispyHoverX !== null && (
                          <line
                            x1={((wispyHoverX - wispyRange.start) / (wispyRange.end - wispyRange.start)) * 460}
                            y1="0"
                            x2={((wispyHoverX - wispyRange.start) / (wispyRange.end - wispyRange.start)) * 460}
                            y2="135"
                            stroke="#E2E8F0"
                            strokeWidth="0.8"
                          />
                        )}
                      </svg>
                    </div>
                    <div className="h-7 mt-1 border border-slate-800 flex overflow-hidden">
                      {wispyBins.slice(wispyRange.start, wispyRange.end + 1).map((dbm, i) => {
                        const norm = Math.max(0, Math.min(1, (dbm + 98) / 55));
                        const bg = norm > 0.7 ? '#EF4444' : norm > 0.48 ? '#F59E0B' : norm > 0.25 ? '#0EA5E9' : '#0B1324';
                        return <div key={i} className="flex-1 h-full" style={{ backgroundColor: bg }} />;
                      })}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px]">
                      <div className="flex gap-1">
                        <button
                          onClick={() =>
                            setWispyZoom((z) =>
                              z === 'FULL' ? 'CH1-6' : z === 'CH1-6' ? 'C6-11' : z === 'C6-11' ? 'C9-13' : z === 'C9-13' ? 'TURBO' : 'FULL'
                            )
                          }
                          className="px-1.5 py-0.5 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                        >
                          Z:{wispyZoom}
                        </button>
                        <button
                          onClick={() =>
                            setWispyOverlay((o) => (o === 'WIFI' ? 'BLE' : o === 'BLE' ? 'ZIGB' : o === 'ZIGB' ? 'OFF' : 'WIFI'))
                          }
                          className="px-1.5 py-0.5 border border-slate-700 text-slate-300"
                        >
                          OVL:{wispyOverlay}
                        </button>
                        <button
                          onClick={() => setWispyPeak((p) => !p)}
                          className="px-1.5 py-0.5 border border-slate-700 text-slate-300"
                        >
                          PK:{wispyPeak ? 'ON' : 'OFF'}
                        </button>
                        <button
                          onClick={() => setWispyHold((h) => !h)}
                          className="px-1.5 py-0.5 border border-slate-700 text-slate-300"
                        >
                          {wispyHold ? 'HOLD' : 'RUN'}
                        </button>
                      </div>
                      <span className="text-slate-500">8 USB HID MODELS</span>
                    </div>
                  </div>
                </div>
              )}

              {/* --- 4. PROG LAB (progstudio.elf) --- */}
              {activeApp === 'PROGLAB' && (
                <div className="flex flex-col h-full">
                  <div className="h-8 bg-[#0E1624] border-b border-slate-800 px-2 flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-cyan-300 font-semibold">PROG LAB v2.2</span>
                      <button
                        onClick={() =>
                          setProgLink((l) =>
                            l === 'LINK:J15' ? 'PSOC:P3' : l === 'PSOC:P3' ? 'SIO:1.8V' : l === 'SIO:1.8V' ? 'SIO:5VT' : 'LINK:J15'
                          )
                        }
                        className="px-1.5 py-0.5 border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      >
                        {progLink}
                      </button>
                    </div>
                    <button
                      onClick={() => setActiveApp('LAUNCHER')}
                      className="px-2 py-0.5 border border-rose-500/50 bg-rose-500/15 text-rose-300"
                    >
                      EXIT
                    </button>
                  </div>
                  <div className="flex-1 p-2 flex flex-col justify-between bg-[#05080F]">
                    <div className="flex gap-1 text-[10px]">
                      {(['JTAG', 'SWD', 'SPI25', 'I2C/MW', 'AVR/PIC', 'UART'] as const).map((fam) => (
                        <button
                          key={fam}
                          onClick={() => setProgFamily(fam)}
                          className={`px-1.5 py-0.5 border ${progFamily === fam ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                        >
                          {fam}
                        </button>
                      ))}
                    </div>

                    {/* Live [PINS] Universal Probe Table */}
                    <div className="my-1.5 border border-slate-800 bg-[#080D17] p-1.5">
                      <div className="flex items-center justify-between text-[9px] text-slate-400 border-b border-slate-800 pb-1 mb-1">
                        <span>[PINS] CMD_UNIPROBE (0x6F) · 4×470Ω + 2×220Ω HARNESS</span>
                        <span className="text-cyan-300">{probeRan ? 'MAP:DYNAMIC' : 'MAP:1:1'}</span>
                      </div>
                      <div className="grid grid-cols-6 gap-1 text-center text-[9px] tabular-nums">
                        {probePins.map((p) => (
                          <div key={p.w} className="border border-slate-800 bg-[#0B111E] p-1">
                            <div className="text-slate-300 font-semibold">{p.w}</div>
                            <div className="text-slate-500">{p.pin}</div>
                            <div
                              className={
                                p.state === 'VTREF'
                                  ? 'text-amber-300 font-semibold'
                                  : p.state === 'GND'
                                  ? 'text-rose-300 font-semibold'
                                  : p.state === 'PU'
                                  ? 'text-emerald-300'
                                  : 'text-slate-500'
                              }
                            >
                              {p.state}
                            </div>
                            <div className="text-cyan-300">{p.role}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-300 truncate">{progMsg}</div>

                    <div className="flex items-center justify-between text-[10px]">
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleRunUniprobe('AUTO')}
                          className="px-2 py-0.5 border border-cyan-500/50 bg-cyan-500/20 text-cyan-200"
                        >
                          AUTO
                        </button>
                        <button
                          onClick={() => handleRunUniprobe('SENSE')}
                          className="px-2 py-0.5 border border-slate-700 text-slate-200"
                        >
                          SENSE
                        </button>
                        <button
                          onClick={handleResetMap}
                          className="px-2 py-0.5 border border-slate-700 text-slate-400"
                        >
                          RST MAP
                        </button>
                      </div>
                      <span className="text-slate-500">DUMPS -&gt; /mnt/sdcard/dumps/</span>
                    </div>
                  </div>
                </div>
              )}

              {/* --- 5. PSOC LAB (psoclab.elf) --- */}
              {activeApp === 'PSOCLAB' && (
                <div className="flex flex-col h-full">
                  <div className="h-8 bg-[#0E1624] border-b border-slate-800 px-2 flex items-center justify-between text-[10px]">
                    <div className="flex gap-1">
                      {(['IC/ROM', 'DMM', 'SCOPE', 'AWG', 'CURVE', 'DIGI', 'HACK'] as PsocTab[]).map((t) => (
                        <button
                          key={t}
                          onClick={() => setPsocTab(t)}
                          className={`px-1.5 py-0.5 border ${psocTab === t ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setActiveApp('LAUNCHER')}
                      className="px-2 py-0.5 border border-rose-500/50 bg-rose-500/15 text-rose-300"
                    >
                      EXIT
                    </button>
                  </div>

                  <div className="flex-1 p-2 flex flex-col justify-between bg-[#05080F]">
                    {psocTab === 'IC/ROM' && (
                      <>
                        <div className="flex gap-1 text-[10px]">
                          {(['74HC00', '74HC595', '27C256', 'SST39SF040'] as const).map((ic) => (
                            <button
                              key={ic}
                              onClick={() => {
                                setIcTarget(ic);
                                setIcResult(`SELECTED ${ic} · READY ON P4/P5 PARALLEL BUS`);
                              }}
                              className={`px-2 py-0.5 border ${icTarget === ic ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 text-slate-400'}`}
                            >
                              {ic}
                            </button>
                          ))}
                        </div>
                        <div className="p-2.5 border border-slate-800 bg-[#080D17] text-[10px] space-y-1">
                          <div className="text-emerald-300 font-semibold">{icResult}</div>
                          <div className="text-slate-400">27 DIP ICs (74xx/40xx) · 13 Parallel Chips (27C/28C/62xx/NOR/8-bit NAND)</div>
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <button
                            onClick={() => setIcResult(`TESTED ${icTarget}: PASS 16/16 (FAIL MASK=0x0000)`)}
                            className="px-2 py-0.5 border border-cyan-500/50 bg-cyan-500/20 text-cyan-200"
                          >
                            RUN TEST / READ
                          </button>
                          <span className="text-slate-500">FILE: /mnt/sdcard/fw/par_dump.bin</span>
                        </div>
                      </>
                    )}

                    {psocTab === 'DMM' && (
                      <>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>20-BIT DELSIG ADC · P0[6..7] DIFF</span>
                          <span className="tabular-nums text-cyan-300">VDDA={SYSTEM_META.psocVddaMv} mV</span>
                        </div>
                        <div className="p-3 border border-slate-800 bg-[#080D17] flex items-baseline justify-between">
                          <span className="text-2xl font-semibold tabular-nums text-emerald-300">
                            {dmmGain >= 4 ? '[SAT!] >2.500 V' : `${(3.3142).toFixed(4)} V`}
                          </span>
                          <span className="text-xs text-slate-400 tabular-nums">PGA {dmmGain}×</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <div className="flex gap-1">
                            {([1, 2, 4, 8] as const).map((g) => (
                              <button
                                key={g}
                                onClick={() => setDmmGain(g)}
                                className={`px-2 py-0.5 border ${dmmGain === g ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 text-slate-400'}`}
                              >
                                {g}×
                              </button>
                            ))}
                          </div>
                          <span className="text-slate-500">LOG -&gt; /mnt/sdcard/logs/dmm.csv</span>
                        </div>
                      </>
                    )}

                    {psocTab === 'SCOPE' && (
                      <>
                        <div className="flex justify-between text-[10px] tabular-nums text-slate-400">
                          <span>DUAL SAR 781.5 kS/s · CH1 P3[6] · CH2 P3[7]</span>
                          <span className="text-cyan-300">{scopeDepth} PTS · Z:{scopeZoom}×</span>
                        </div>
                        <div className="flex-1 my-1 border border-slate-800 bg-[#03050A]">
                          <svg viewBox="0 0 460 120" className="w-full h-full">
                            <line
                              x1="0"
                              y1={120 - scopeTrig}
                              x2="460"
                              y2={120 - scopeTrig}
                              stroke="#F43F5E"
                              strokeDasharray="4 3"
                              strokeWidth="0.9"
                            />
                            <polyline
                              fill="none"
                              stroke="#22D3EE"
                              strokeWidth="1.5"
                              points={Array.from({ length: 115 }, (_, i) => {
                                const x = i * 4;
                                const y = 60 - Math.sin((i * 0.22) / scopeZoom) * 38;
                                return `${x},${y.toFixed(1)}`;
                              }).join(' ')}
                            />
                            <polyline
                              fill="none"
                              stroke="#F59E0B"
                              strokeWidth="1.2"
                              points={Array.from({ length: 115 }, (_, i) => {
                                const x = i * 4;
                                const y = 60 - (Math.sin((i * 0.22) / scopeZoom + 1.1) > 0 ? 22 : -22);
                                return `${x},${y.toFixed(1)}`;
                              }).join(' ')}
                            />
                          </svg>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <div className="flex gap-1">
                            <button
                              onClick={() => setScopeDepth((d) => (d === 256 ? 1024 : d === 1024 ? 4096 : 256))}
                              className="px-1.5 py-0.5 border border-cyan-500/40 text-cyan-200"
                            >
                              PTS:{scopeDepth}
                            </button>
                            <button
                              onClick={() => setScopeTrig((t) => Math.max(15, t - 10))}
                              className="px-1.5 py-0.5 border border-slate-700 text-slate-300"
                            >
                              T-
                            </button>
                            <button
                              onClick={() => setScopeTrig((t) => Math.min(105, t + 10))}
                              className="px-1.5 py-0.5 border border-slate-700 text-slate-300"
                            >
                              T+
                            </button>
                            <button
                              onClick={() => setScopeZoom((z) => (z >= 4 ? 1 : z * 2))}
                              className="px-1.5 py-0.5 border border-slate-700 text-slate-300"
                            >
                              Z:{scopeZoom}×
                            </button>
                          </div>
                          <span className="text-slate-500">NEVER TOUCH P0[2]/P0[4]</span>
                        </div>
                      </>
                    )}

                    {psocTab === 'AWG' && (
                      <>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-cyan-300">DUAL 50 kS/s HW-ISR VDAC · P0[1] AWG1 / P0[0] AWG2</span>
                          <span className="text-emerald-300 tabular-nums">{awgHz} Hz · {awgWave}</span>
                        </div>
                        <div className="p-2.5 border border-slate-800 bg-[#080D17] text-[10px] space-y-1">
                          <div>SysTick 50 kHz ISR DDS · IDAC0 on P0[5] (0–2040 µA)</div>
                          <div className="text-slate-400">Range: 1 Hz .. 20,000 Hz · Buffered via OPAMP0 &amp; OPAMP2</div>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <div className="flex gap-1">
                            {(['SINE', 'TRI', 'SQR', 'SAW'] as const).map((w) => (
                              <button
                                key={w}
                                onClick={() => setAwgWave(w)}
                                className={`px-1.5 py-0.5 border ${awgWave === w ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 text-slate-400'}`}
                              >
                                {w}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-1">
                            {[1000, 5000, 10000].map((hz) => (
                              <button
                                key={hz}
                                onClick={() => setAwgHz(hz)}
                                className={`px-1.5 py-0.5 border tabular-nums ${awgHz === hz ? 'border-emerald-400 text-emerald-300' : 'border-slate-700 text-slate-400'}`}
                              >
                                {hz / 1000}k
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {psocTab === 'CURVE' && (
                      <>
                        <div className="text-[10px] text-cyan-300">COHERENT I/Q BODE / IMPEDANCE SWEEP (100 Hz – 20 kHz)</div>
                        <div className="flex-1 my-1 border border-slate-800 bg-[#03050A]">
                          <svg viewBox="0 0 460 115" className="w-full h-full">
                            <polyline
                              fill="none"
                              stroke="#10B981"
                              strokeWidth="1.5"
                              points="10,24 90,26 180,34 260,55 340,84 440,102"
                            />
                            <polyline
                              fill="none"
                              stroke="#F59E0B"
                              strokeDasharray="3 3"
                              strokeWidth="1.2"
                              points="10,95 110,90 210,64 310,36 440,22"
                            />
                          </svg>
                        </div>
                        <div className="text-[10px] text-slate-500 tabular-nums">
                          |Z| @ 1 kHz = 1.02 kΩ · Phase = -44.2° · Rref = 1000 Ω
                        </div>
                      </>
                    )}

                    {psocTab === 'DIGI' && (
                      <>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-cyan-300">16-CH LA (16,384 PTS, P4+P5) · DECODER: {laDecode}</span>
                          <span className="text-amber-300 tabular-nums">SERVO: {(servoUs / 1000).toFixed(2)} ms @ 50 Hz</span>
                        </div>
                        <div className="flex-1 my-1 p-2 border border-slate-800 bg-[#080D17] text-[10px] space-y-1 tabular-nums">
                          <div className="text-slate-400">LA0 CLK : ▄▀▄▀▄▀▄▀▄▀▄▀▄▀▄▀▄▀▄▀</div>
                          <div className="text-cyan-300">LA1 DAT : ▄▄▀▀▄▀▀▄▄▀▀▄▀▀▄▄▀▄▀▀</div>
                          <div className="text-emerald-300">DECODED : {laDecode === 'SPI' ? '0x9F 0xEF 0x40 0x18 (W25Q128)' : laDecode === 'I2C' ? 'START 0x58 W ACK 0x00' : '115200 8N1 "OK\\r\\n"'}</div>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <div className="flex gap-1">
                            {(['SPI', 'I2C', 'UART'] as const).map((d) => (
                              <button
                                key={d}
                                onClick={() => setLaDecode(d)}
                                className={`px-1.5 py-0.5 border ${laDecode === d ? 'border-cyan-400 text-cyan-200' : 'border-slate-700 text-slate-400'}`}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-1">
                            <button onClick={() => setServoUs(1000)} className="px-1.5 py-0.5 border border-slate-700 text-slate-300">1.0ms</button>
                            <button onClick={() => setServoUs(1500)} className="px-1.5 py-0.5 border border-slate-700 text-slate-300">1.5ms</button>
                            <button onClick={() => setServoUs(2000)} className="px-1.5 py-0.5 border border-slate-700 text-slate-300">2.0ms</button>
                          </div>
                        </div>
                      </>
                    )}

                    {psocTab === 'HACK' && (
                      <>
                        <div className="p-2 border border-slate-800 bg-[#080D17] text-[10px] space-y-1">
                          <div className="text-emerald-300">3-PIN COMP ID (TP1=P3[6], TP2=P3[7], TP3=P0[6]): NMOS · G=TP1 D=TP2 S=TP3 · Vth=1.82V</div>
                          <div className="text-slate-400">IR: NEC/SIRC/RC5 · Wiegand · ISO-7816 APDU · 16.67 ns Glitcher</div>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <div className="flex gap-1">
                            {(['RPC', 'SERPROG', 'BITBANG', 'SUMP', 'BUSPIRATE'] as const).map((m) => (
                              <button
                                key={m}
                                onClick={() => {
                                  if (m === 'RPC') {
                                    setUsbModeTarget('RPC');
                                    setUsbArmed(false);
                                  } else if (usbArmed && usbModeTarget === m) {
                                    setUsbArmed(false);
                                  } else {
                                    setUsbModeTarget(m);
                                    setUsbArmed(true);
                                  }
                                }}
                                className={`px-1.5 py-0.5 border ${
                                  usbModeTarget === m ? 'border-amber-400 bg-amber-500/20 text-amber-200' : 'border-slate-700 text-slate-400'
                                }`}
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                          <span className="text-amber-300">
                            {usbArmed ? 'TAP AGAIN TO SWITCH (SW2 1s recovers)' : 'USB_MODE_RPC'}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
              Hover RF NET SPEC or WI-SPY traces for live MHz / dBm readout
            </span>
            <span className="text-slate-500">Top-right EXIT returns to LAUNCHER</span>
          </div>
        </div>

        {/* RIGHT: Live NSH & ringtool.elf Console */}
        <div className="xl:col-span-5 bg-[#0D111A] border border-slate-800 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-200">
              <Terminal className="w-3.5 h-3.5 text-cyan-400" />
              <span>NSH Telnet · 10.0.0.2:23</span>
            </div>
            <button
              onClick={() => setConsoleLog([])}
              className="text-xs font-mono text-slate-500 hover:text-slate-300 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          </div>

          {/* Preset Quick Commands */}
          <div className="px-4 py-2.5 border-b border-slate-800 bg-[#090D15]">
            <div className="text-[11px] font-mono text-slate-500 mb-2">
              VERIFIED COMMAND PRESETS (CLICK TO RUN)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  onClick={() => runConsole(cmd)}
                  className="px-2 py-1 text-[11px] font-mono border border-slate-800 bg-[#0D111A] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Terminal Scrollback */}
          <div className="p-4 font-mono text-xs space-y-3 h-[310px] overflow-y-auto bg-[#06090F]">
            {consoleLog.length === 0 ? (
              <div className="text-slate-500">
                NuttShell (NSH) NuttX-13.1.1-RC0 — type &quot;help&quot; or select a preset above.
              </div>
            ) : (
              consoleLog.map((entry, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="text-cyan-400">
                    nsh&gt; <span className="text-slate-100">{entry.cmd}</span>
                  </div>
                  <div className="text-slate-300 whitespace-pre-wrap pl-2 border-l border-slate-800 space-y-0.5">
                    {entry.out.map((line, i) => (
                      <div key={i} className="tabular-nums">
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runConsole(consoleInput);
            }}
            className="p-3 border-t border-slate-800 bg-[#090D15] flex items-center gap-2"
          >
            <span className="font-mono text-xs text-cyan-400">nsh&gt;</span>
            <input
              type="text"
              value={consoleInput}
              onChange={(e) => setConsoleInput(e.target.value)}
              placeholder="ringtool.elf radio meshtx &quot;CQ&quot; (max 78 chars)"
              maxLength={78}
              className="flex-1 bg-transparent font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none"
            />
            <button
              type="submit"
              className="px-2.5 py-1 text-xs font-mono border border-slate-700 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 flex items-center gap-1"
            >
              Run
              <CornerDownLeft className="w-3 h-3" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
