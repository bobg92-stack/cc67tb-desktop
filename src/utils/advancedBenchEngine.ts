// Pure, decoupled Advanced Bench Engines:
// 1. Visual Wiring & Voltage-Safety Conflict Matrix (LPC1788, PSoC 5LP, RingNet, 67TB, ESP32-D)
// 2. Scope / LA16 CSV Parser, Cursors & SPI/I2C/UART Protocol Decoder
// 3. GDB RSP (:3333) 6-FPB Manager, RingNet 0x20004000 RFNT Mailbox Decoder & ARM HardFault Analyzer
// 4. Pre-Flash Safety Vault & Flash Budget Calculator
// 5. Declarative Runtime Custom Plugin Engine (Zero-Rebuild Workbench Widgets)
// 6. Closed-Loop AI Self-Healing Runbook & Stock Evolution Patch Parser

import { HardwareBoardScope } from '../data/kaliEngineerData';
import type { PermissionPolicyLevel } from './permissionsEngine';

// ============================================================================
// 1. VISUAL WIRING & VOLTAGE-SAFETY MATRIX
// ============================================================================

export type WiringModeId =
  | 'psoc_usb_rpc'
  | 'psoc_swd_flash'
  | 'ringnet_swd_radio'
  | 'bonanza_j5_tftp'
  | 'bonanza_i2c2_portd'
  | 'esp32_rf_hub';

export interface BenchWiringConfig {
  activeModes: WiringModeId[];
  psocJ10J11Voltage: '3.3V' | '5.0V';
  psocP02P04Touched: boolean;
  ringnetBatteryAttached: boolean;
  ringnetTxDbm: number;
  esp32PowerRail: 'J23_5V_500mA' | 'J15_2_3V3';
  jfetWhipTxArmed: boolean;
  bonanzaPowerSource: 'J7_12V_BARREL' | 'J5_VCC_FEED';
  psocUniprobeAutoOn67tb: boolean;
}

export interface WiringPinLink {
  mode: WiringModeId;
  sourceBoard: string;
  sourcePin: string;
  targetBoard: string;
  targetPin: string;
  signal: string;
  voltage: string;
  notes: string;
}

export interface WiringConflict {
  id: string;
  severity: 'critical' | 'warning';
  title: string;
  detail: string;
  fix: string;
}

export const DEFAULT_SAFE_WIRING: BenchWiringConfig = {
  activeModes: ['psoc_usb_rpc', 'bonanza_j5_tftp'],
  psocJ10J11Voltage: '3.3V',
  psocP02P04Touched: false,
  ringnetBatteryAttached: false,
  ringnetTxDbm: 14,
  esp32PowerRail: 'J23_5V_500mA',
  jfetWhipTxArmed: false,
  bonanzaPowerSource: 'J7_12V_BARREL',
  psocUniprobeAutoOn67tb: false,
};

export const WIRING_MODE_SPECS: Record<
  WiringModeId,
  { label: string; summary: string; links: WiringPinLink[] }
> = {
  psoc_usb_rpc: {
    label: 'PSoC 5LP USB RPC (J2 -> J22)',
    summary: 'Primary 420+ KB/s USB CDC-ACM link (/dev/ttyACM0, 04b4:f232) + I2C0 0x58 backup.',
    links: [
      {
        mode: 'psoc_usb_rpc',
        sourceBoard: 'LPC1788',
        sourcePin: 'J22 USB Host',
        targetBoard: 'CY8CKIT-050B',
        targetPin: 'J2 USBFS (P15[6..7])',
        signal: 'USB D+/D-',
        voltage: '5.0 V USB',
        notes: 'Disconnect J15->J3 SWD before USB session.',
      },
      {
        mode: 'psoc_usb_rpc',
        sourceBoard: 'LPC1788',
        sourcePin: 'J15-9 / J15-10',
        targetBoard: 'CY8CKIT-050B',
        targetPin: 'P12[0] SCL / P12[1] SDA',
        signal: 'I2C0 Backup (0x58)',
        voltage: '3.3 V',
        notes: 'Address 0x58 avoids Base Board 0x55 EEPROM collision.',
      },
    ],
  },
  psoc_swd_flash: {
    label: 'PSoC 5LP Direct SWD Flash (J15 -> J3)',
    summary: 'Temporary SWD flashing harness from LPC1788 /dev/prog to CY8CKIT-050B J3.',
    links: [
      {
        mode: 'psoc_swd_flash',
        sourceBoard: 'LPC1788',
        sourcePin: 'J15-6 / J15-11 / J15-14',
        targetBoard: 'CY8CKIT-050B',
        targetPin: 'J3 SWCLK / SWDIO / nRST',
        signal: 'SWD Flash',
        voltage: '3.3 V',
        notes: 'Unplug immediately after PROG LAB verifies psoc5lp_coproc.bin.',
      },
    ],
  },
  ringnet_swd_radio: {
    label: 'RingNet C50 REV6-T SWD & LoRa (J15 -> CN1)',
    summary: 'nRF52832 SWD mailbox 0x20004000 (RFNT) + SX1262 US915 Meshtastic radio.',
    links: [
      {
        mode: 'ringnet_swd_radio',
        sourceBoard: 'LPC1788',
        sourcePin: 'J15-1 GND / J15-2 +3.3V',
        targetBoard: 'RingNet C50',
        targetPin: 'CN1 GND / VCC',
        signal: 'Power + GND',
        voltage: '3.3 V (<= +14 dBm)',
        notes: 'Remove BAT+/- before feeding J15-2.',
      },
      {
        mode: 'ringnet_swd_radio',
        sourceBoard: 'LPC1788',
        sourcePin: 'J15-6 SWCLK / J15-11 SWDIO',
        targetBoard: 'RingNet C50',
        targetPin: 'CN1 SWCLK / SWDIO',
        signal: 'ARM SWD',
        voltage: '3.3 V',
        notes: '470-ohm protected on LPC1788 J15.',
      },
    ],
  },
  bonanza_j5_tftp: {
    label: 'CaptionCall 67TB J5 UART & RAM-TFTP',
    summary: '115200 8N1 3.3 V console via bypassed ESP32 CP2102 (EN->GND) + Ethernet 10.0.0.3.',
    links: [
      {
        mode: 'bonanza_j5_tftp',
        sourceBoard: 'CP2102 (EN->GND)',
        sourcePin: 'GND / TX / RX',
        targetBoard: '67TB J5',
        targetPin: 'J5-1 GND / J5-3 RX / J5-4 TX',
        signal: 'UART Console 115200',
        voltage: '3.3 V (No VCC!)',
        notes: 'Power 67TB strictly via 12 V DC barrel jack J7.',
      },
    ],
  },
  bonanza_i2c2_portd: {
    label: 'PSoC 5LP SIO -> 67TB I2C2 (/dev/i2c-1)',
    summary: 'Safe 3.3 V bench bus link between CY8CKIT-050B Port D SIO and 67TB user I2C2.',
    links: [
      {
        mode: 'bonanza_i2c2_portd',
        sourceBoard: 'CY8CKIT-050B',
        sourcePin: 'SIO P12[4..5] (470Ω inline)',
        targetBoard: '67TB I2C2',
        targetPin: '/dev/i2c-1 SCL/SDA + GND',
        signal: 'User I2C2 (0x58)',
        voltage: '3.3 V ONLY',
        notes: 'J10 & J11 MUST be 3.3 V; NEVER wire to /dev/i2c-0.',
      },
    ],
  },
  esp32_rf_hub: {
    label: 'Phase 3 ESP32-D RF Switch Hub',
    summary: 'HMC241 4-way RF switch + PE4302 attenuator + AD8317 power detector over MQTT :1883.',
    links: [
      {
        mode: 'esp32_rf_hub',
        sourceBoard: 'LPC1788 / Bench PSU',
        sourcePin: 'J23 +5 V (>= 500 mA)',
        targetBoard: 'ESP32-D',
        targetPin: 'VIN 5V / GND',
        signal: '5 V High-Current Rail',
        voltage: '5.0 V',
        notes: 'NEVER power ESP32-D from LPC1788 J15-2.',
      },
    ],
  },
};

export function evaluateWiringSafety(config: BenchWiringConfig): {
  safeToPower: boolean;
  conflicts: WiringConflict[];
  activeLinks: WiringPinLink[];
} {
  const conflicts: WiringConflict[] = [];
  const has = (m: WiringModeId) => config.activeModes.includes(m);

  if (has('psoc_usb_rpc') && has('psoc_swd_flash')) {
    conflicts.push({
      id: 'w-swd-usb-overlap',
      severity: 'critical',
      title: 'J15 -> J3 SWD Wired During J2 -> J22 USB Session',
      detail: 'Leaving LPC1788 J15 SWD wired to CY8CKIT-050B J3 can hold PSoC halted and break /dev/ttyACM0 enumeration.',
      fix: 'Unplug J15 -> J3 SWD jumpers before running normal J2 -> J22 USB CDC-ACM sessions.',
    });
  }

  if (has('psoc_swd_flash') && has('ringnet_swd_radio')) {
    conflicts.push({
      id: 'w-j15-swd-bus-clash',
      severity: 'critical',
      title: 'LPC1788 J15 SWD Shared by Both PSoC J3 and RingNet CN1',
      detail: 'J15 has only one SWCLK/SWDIO pair; wiring two Cortex-M SWD targets simultaneously causes ACK/NON-NRF52 faults.',
      fix: 'Connect J15 to either CY8CKIT J3 OR RingNet CN1 one at a time.',
    });
  }

  if (config.psocJ10J11Voltage === '5.0V' && (has('bonanza_i2c2_portd') || has('ringnet_swd_radio'))) {
    conflicts.push({
      id: 'w-j10-5v-damage',
      severity: 'critical',
      title: 'CY8CKIT J10/J11 Set to 5.0 V with 3.3 V Target Connected',
      detail: '5.0 V VDDD logic can permanently damage CaptionCall 67TB i.MX6DL I2C2 or RingNet nRF52832 pins.',
      fix: 'Power down CY8CKIT-050B and move J10 & J11 jumpers to 3.3 V (pins 1-2) before connecting 3.3 V targets.',
    });
  }

  if (config.psocP02P04Touched) {
    conflicts.push({
      id: 'w-psoc-sar-caps',
      severity: 'critical',
      title: 'PSoC 5LP P0[2] / P0[4] SAR Bypass Capacitor Conflict',
      detail: 'CY8CKIT-050B routes external SAR ADC bypass capacitors to P0[2] and P0[4].',
      fix: 'Leave P0[2] and P0[4] completely open; use P3[0..5], SIO P12[2..7], or P0[0,1,5,6,7].',
    });
  }

  if (has('ringnet_swd_radio') && config.ringnetBatteryAttached) {
    conflicts.push({
      id: 'w-ringnet-bat-backfeed',
      severity: 'critical',
      title: 'RingNet BAT+/- Attached While Fed by LPC1788 J15-2 (+3.3 V)',
      detail: 'Parallel power rails cause back-feeding between battery and LPC1788 3.3 V regulator.',
      fix: 'Disconnect RingNet BAT+/- before powering CN1 VCC from J15-2.',
    });
  }

  if (has('ringnet_swd_radio') && config.ringnetTxDbm > 14) {
    conflicts.push({
      id: 'w-ringnet-pa-brownout',
      severity: 'warning',
      title: `RingNet TX Power +${config.ringnetTxDbm} dBm Exceeds +14 dBm J15-2 Limit`,
      detail: 'SX1262 high-power PA ramps brown out LPC1788 J15-2 (+3.3 V) and trigger PA_RAMP_ERR (0x0100).',
      fix: 'Clamp SX1262 TX power to <= +14 dBm on J15-2 (and verify 50-ohm antenna is attached).',
    });
  }

  if (has('esp32_rf_hub') && config.esp32PowerRail === 'J15_2_3V3') {
    conflicts.push({
      id: 'w-esp32-j15-overload',
      severity: 'critical',
      title: 'ESP32-D Powered from LPC1788 J15-2 Instead of J23 +5 V',
      detail: 'ESP32-D Wi-Fi/MQTT bursts draw >= 500 mA peaks and will brown out or damage J15-2.',
      fix: 'Power ESP32-D strictly from J23 +5 V (>= 500 mA) or dedicated 5 V bench supply.',
    });
  }

  if (config.jfetWhipTxArmed) {
    conflicts.push({
      id: 'w-jfet-tx-hazard',
      severity: 'critical',
      title: 'TX Armed Into Powered JFET Active HF Whip (Port 2)',
      detail: 'Transmitting RF energy into the active JFET amplifier destroys the front-end transistor immediately.',
      fix: 'Keep HMC241 Port 2 strictly RX-only; switch to Port 0 (50-ohm termination) or Port 1/3 passive antenna.',
    });
  }

  if (has('bonanza_j5_tftp') && config.bonanzaPowerSource === 'J5_VCC_FEED') {
    conflicts.push({
      id: 'w-67tb-j5-vcc',
      severity: 'critical',
      title: 'Feeding VCC Into CaptionCall 67TB J5 Header',
      detail: 'J5 is UART GND/RX/TX only; feeding external VCC risks damaging the i.MX6DL board.',
      fix: 'Power 67TB strictly via its 12 V DC barrel jack (J7) and wire only J5-1 GND, J5-3 RX, J5-4 TX.',
    });
  }

  if (config.psocUniprobeAutoOn67tb) {
    conflicts.push({
      id: 'w-uniprobe-auto-67tb',
      severity: 'critical',
      title: 'UniProbe AUTO Active Probing Armed on Live CaptionCall 67TB',
      detail: 'Active drive sweeps on live 67TB buses can contend with i.MX6DL rails or PMIC lines.',
      fix: 'Use passive SENSE mode only on live 67TB; reserve UniProbe AUTO for isolated unknown chips with resistor harness.',
    });
  }

  const activeLinks = config.activeModes.flatMap((m) => WIRING_MODE_SPECS[m].links);
  return {
    safeToPower: conflicts.every((c) => c.severity !== 'critical'),
    conflicts,
    activeLinks,
  };
}

// ============================================================================
// 2. PSOC 5LP SCOPE / LA16 TELEMETRY PARSER & PROTOCOL DECODER
// ============================================================================

export interface ScopeSample {
  idx: number;
  timeUs: number;
  ch1Mv: number;
  ch2Mv: number;
}

export interface ScopeAnalysis {
  sampleCount: number;
  sampleRateKsps: number;
  ch1MinMv: number;
  ch1MaxMv: number;
  ch1VppMv: number;
  ch2MinMv: number;
  ch2MaxMv: number;
  ch2VppMv: number;
  estFreqHz: number;
  samples: ScopeSample[];
}

export function generateDemoScopeSamples(vddaMv = 5019): ScopeSample[] {
  const out: ScopeSample[] = [];
  const dtUs = 1.28; // ~781.25 kS/s Dual SAR
  for (let i = 0; i < 128; i++) {
    const t = i * dtUs;
    const ch1 = Math.round(vddaMv * 0.5 + 1150 * Math.sin((2 * Math.PI * i) / 32));
    const ch2 = (i % 16) < 8 ? 3300 : 120;
    out.push({ idx: i, timeUs: Number(t.toFixed(2)), ch1Mv: ch1, ch2Mv: ch2 });
  }
  return out;
}

export function parseScopeCsv(csvText: string): ScopeAnalysis {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const samples: ScopeSample[] = [];
  for (const line of lines) {
    const parts = line.split(/[,\t;]+/).map((p) => Number(p.trim()));
    if (parts.length >= 2 && parts.every((n) => Number.isFinite(n))) {
      if (parts.length >= 3) {
        samples.push({
          idx: samples.length,
          timeUs: parts[0],
          ch1Mv: parts[1],
          ch2Mv: parts[2],
        });
      } else {
        samples.push({
          idx: samples.length,
          timeUs: Number((samples.length * 1.28).toFixed(2)),
          ch1Mv: parts[0],
          ch2Mv: parts[1],
        });
      }
    }
  }

  const finalSamples = samples.length >= 4 ? samples : generateDemoScopeSamples();
  let ch1Min = Infinity;
  let ch1Max = -Infinity;
  let ch2Min = Infinity;
  let ch2Max = -Infinity;
  for (const s of finalSamples) {
    if (s.ch1Mv < ch1Min) ch1Min = s.ch1Mv;
    if (s.ch1Mv > ch1Max) ch1Max = s.ch1Mv;
    if (s.ch2Mv < ch2Min) ch2Min = s.ch2Mv;
    if (s.ch2Mv > ch2Max) ch2Max = s.ch2Mv;
  }

  // Rising zero-crossing frequency estimate on CH1
  const mid = (ch1Min + ch1Max) / 2;
  const crossings: number[] = [];
  for (let i = 1; i < finalSamples.length; i++) {
    if (finalSamples[i - 1].ch1Mv < mid && finalSamples[i].ch1Mv >= mid) {
      crossings.push(finalSamples[i].timeUs);
    }
  }
  let estFreqHz = 0;
  if (crossings.length >= 2) {
    const avgPeriodUs = (crossings[crossings.length - 1] - crossings[0]) / (crossings.length - 1);
    if (avgPeriodUs > 0) estFreqHz = Math.round(1_000_000 / avgPeriodUs);
  }
  const dtUs =
    finalSamples.length > 1
      ? Math.max(0.1, (finalSamples[finalSamples.length - 1].timeUs - finalSamples[0].timeUs) / (finalSamples.length - 1))
      : 1.28;

  return {
    sampleCount: finalSamples.length,
    sampleRateKsps: Number((1000 / dtUs).toFixed(1)),
    ch1MinMv: ch1Min,
    ch1MaxMv: ch1Max,
    ch1VppMv: ch1Max - ch1Min,
    ch2MinMv: ch2Min,
    ch2MaxMv: ch2Max,
    ch2VppMv: ch2Max - ch2Min,
    estFreqHz,
    samples: finalSamples,
  };
}

export interface La16DecodeResult {
  protocol: 'SPI' | 'I2C';
  decodedBytes: string[];
  summary: string;
}

export function decodeLa16Words(words: number[], protocol: 'SPI' | 'I2C'): La16DecodeResult {
  const bytes: string[] = [];
  if (protocol === 'SPI') {
    // C0 = CLK, C1 = MOSI, C2 = CS# (active low)
    let shift = 0;
    let bits = 0;
    for (let i = 1; i < words.length; i++) {
      const prevClk = words[i - 1] & 1;
      const curClk = words[i] & 1;
      const csLow = (words[i] & 4) === 0;
      if (!csLow) {
        shift = 0;
        bits = 0;
        continue;
      }
      if (prevClk === 0 && curClk === 1) {
        const mosi = (words[i] >> 1) & 1;
        shift = (shift << 1) | mosi;
        bits += 1;
        if (bits === 8) {
          bytes.push(`0x${shift.toString(16).toUpperCase().padStart(2, '0')}`);
          shift = 0;
          bits = 0;
        }
      }
    }
    return {
      protocol: 'SPI',
      decodedBytes: bytes,
      summary: bytes.length > 0 ? `Decoded ${bytes.length} SPI MOSI byte(s) while CS#=0.` : 'No complete 8-bit SPI frames found on C0/C1/C2.',
    };
  }

  // I2C: C0 = SCL, C1 = SDA
  let inFrame = false;
  let shift = 0;
  let bits = 0;
  for (let i = 1; i < words.length; i++) {
    const prevScl = words[i - 1] & 1;
    const curScl = words[i] & 1;
    const prevSda = (words[i - 1] >> 1) & 1;
    const curSda = (words[i] >> 1) & 1;

    if (prevScl === 1 && curScl === 1 && prevSda === 1 && curSda === 0) {
      inFrame = true;
      shift = 0;
      bits = 0;
      continue;
    }
    if (prevScl === 1 && curScl === 1 && prevSda === 0 && curSda === 1) {
      inFrame = false;
      continue;
    }
    if (inFrame && prevScl === 0 && curScl === 1) {
      if (bits < 8) {
        shift = (shift << 1) | curSda;
        bits += 1;
      } else {
        const ack = curSda === 0 ? 'ACK' : 'NACK';
        bytes.push(`0x${shift.toString(16).toUpperCase().padStart(2, '0')}(${ack})`);
        shift = 0;
        bits = 0;
      }
    }
  }
  return {
    protocol: 'I2C',
    decodedBytes: bytes,
    summary: bytes.length > 0 ? `Decoded ${bytes.length} I2C byte(s) on C0=SCL / C1=SDA.` : 'No I2C START+byte frames found on C0/C1.',
  };
}

// ============================================================================
// 3. GDB RSP (:3333), RINGNET 0x20004000 RFNT MAILBOX & ARM HARDFAULT DECODER
// ============================================================================

export interface FpbBreakpoint {
  slot: number; // 0..5 (6 ARM FPB slots at 0xE0002008 + i*4)
  address: string;
  enabled: boolean;
  label: string;
}

export interface HardFaultDiagnosis {
  valid: boolean;
  cfsrHex: string;
  hfsrHex: string;
  faultFlags: string[];
  likelyCause: string;
  recommendedSteps: string[];
}

export function decodeArmHardFault(cfsrHexRaw: string, hfsrHexRaw = '0x40000000', pcHex = ''): HardFaultDiagnosis {
  const cfsr = parseInt(cfsrHexRaw.replace(/^0x/i, ''), 16);
  const hfsr = parseInt(hfsrHexRaw.replace(/^0x/i, ''), 16);
  if (!Number.isFinite(cfsr)) {
    return {
      valid: false,
      cfsrHex: cfsrHexRaw,
      hfsrHex: hfsrHexRaw,
      faultFlags: [],
      likelyCause: 'Enter a valid 32-bit hex CFSR value (e.g. 0x00008200 or 0x00020000).',
      recommendedSteps: ['Read CFSR at 0xE000ED28 and HFSR at 0xE000ED2C in gdb-multiarch.'],
    };
  }

  const flags: string[] = [];
  // MemManage (bits 0..7)
  if (cfsr & (1 << 0)) flags.push('IACCVIOL (Instruction fetch MPU violation — check SDRAM exec MPU region!)');
  if (cfsr & (1 << 1)) flags.push('DACCVIOL (Data access MPU violation)');
  if (cfsr & (1 << 7)) flags.push('MMARVALID (Faulting address valid in MMFAR 0xE000ED34)');
  // BusFault (bits 8..15)
  if (cfsr & (1 << 8)) flags.push('IBUSERR (Instruction bus error)');
  if (cfsr & (1 << 9)) flags.push('PRECISERR (Precise data bus fault — check forbidden 0x2008c110 or unclocked peripheral)');
  if (cfsr & (1 << 10)) flags.push('IMPRECISERR (Imprecise buffered write bus fault)');
  if (cfsr & (1 << 15)) flags.push('BFARVALID (Faulting bus address valid in BFAR 0xE000ED38)');
  // UsageFault (bits 16..31)
  if (cfsr & (1 << 16)) flags.push('UNDEFINSTR (Undefined instruction — bad relocation or unexported symbol jump)');
  if (cfsr & (1 << 17)) flags.push('INVSTATE (Invalid EPSR Thumb bit — missing Thumb bit +1 on function pointer)');
  if (cfsr & (1 << 18)) flags.push('INVPC (Corrupted EXC_RETURN / stack overflow)');
  if (cfsr & (1 << 24)) flags.push('UNALIGNED (Unaligned memory access)');
  if (cfsr & (1 << 25)) flags.push('DIVBYZERO (Integer divide by zero)');
  if (Number.isFinite(hfsr) && (hfsr & (1 << 30))) flags.push('HFSR.FORCED (Escalated configurable fault)');

  let likelyCause = 'Configurable Cortex-M3/M4 fault escalated to HardFault.';
  if (cfsr & (1 << 0)) {
    likelyCause = 'Instruction fetch blocked by MPU — verify lpc17_40_mpu_sdram_exec() is active for SDRAM ELFs.';
  } else if (cfsr & (1 << 9)) {
    likelyCause = 'Precise bus fault — commonly caused by reading LPC1788 0x2008c110 or accessing an unpowered peripheral register.';
  } else if (cfsr & ((1 << 16) | (1 << 17))) {
    likelyCause = 'Corrupted jump / Thumb state — check ELF relocation against apps/sdcard_syms.txt (91 symbols).';
  }

  return {
    valid: true,
    cfsrHex: `0x${(cfsr >>> 0).toString(16).toUpperCase().padStart(8, '0')}`,
    hfsrHex: `0x${((Number.isFinite(hfsr) ? hfsr : 0) >>> 0).toString(16).toUpperCase().padStart(8, '0')}`,
    faultFlags: flags.length > 0 ? flags : ['No CFSR fault bits set (check HFSR / external reset).'],
    likelyCause: pcHex ? `${likelyCause} (PC=${pcHex})` : likelyCause,
    recommendedSteps: [
      'gdb-multiarch -ex "target extended-remote 10.0.0.2:3333" -ex "x/4wx 0xE000ED28"',
      'Inspect stacked PC/LR via "info registers" and disassemble around faulting PC.',
      'For LPC1788 SD ELFs, verify 0 unresolved symbols against apps/sdcard_syms.txt.',
    ],
  };
}

export interface RingNetMailboxState {
  baseAddress: string;
  magicHex: string;
  magicValid: boolean;
  aesOkMask: string;
  aesHealthy: boolean;
  freqMhz: number;
  txDbm: number;
  railSafe: boolean;
  nodeId: string;
}

export function decodeRingNetMailbox(fields: {
  magicHex: string;
  aesOkHex: string;
  freqKhz: number;
  txDbm: number;
  nodeId: string;
}): RingNetMailboxState {
  const normMagic = fields.magicHex.trim().toUpperCase();
  const normAes = fields.aesOkHex.trim().toUpperCase();
  return {
    baseAddress: '0x20004000',
    magicHex: normMagic,
    magicValid: normMagic === '0X52464E54' || normMagic === '52464E54',
    aesOkMask: normAes,
    aesHealthy: normAes === '0X03' || normAes === '03' || normAes === '3',
    freqMhz: Number((fields.freqKhz / 1000).toFixed(3)),
    txDbm: fields.txDbm,
    railSafe: fields.txDbm <= 14,
    nodeId: fields.nodeId,
  };
}

// ============================================================================
// 4. PRE-FLASH SAFETY VAULT & FLASH BUDGET GUARD
// ============================================================================

export interface FlashVaultArtifact {
  id: string;
  board: HardwareBoardScope;
  name: string;
  path: string;
  usedBytes: number;
  limitBytes: number;
  expectedSha256Prefix: string;
  status: 'verified' | 'staged' | 'protected';
  rollbackCommand: string;
  verifyCommand: string;
}

export const INITIAL_FLASH_VAULT: FlashVaultArtifact[] = [
  {
    id: 'vault-lpc-nuttx',
    board: 'LPC1788 NuttX',
    name: 'nuttx.bin (Apache NuttX 13.1.1 · 91-Sym)',
    path: '/home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin',
    usedBytes: 491088,
    limitBytes: 524288,
    expectedSha256Prefix: 'verify-before-isp',
    status: 'verified',
    verifyCommand: 'ls -l /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin && sha256sum /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin',
    rollbackCommand: 'lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000',
  },
  {
    id: 'vault-psoc-fw',
    board: 'PSoC 5LP v2.2',
    name: 'psoc5lp_coproc.bin (FW v2.2 · UniProbe 0x6F)',
    path: '/home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc5lp_coproc.bin',
    usedBytes: 48540,
    limitBytes: 262144,
    expectedSha256Prefix: 'CRC-16=0x29B1',
    status: 'verified',
    verifyCommand: 'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
    rollbackCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+j15reset" # then flash psoc5lp_coproc.bin via PROG LAB',
  },
  {
    id: 'vault-ringnet-fw',
    board: 'RingNet C50',
    name: 'ring_c50_radio.bin (Dual-Radio v2 · RFNT)',
    path: '/mnt/sdcard/fw/ring_c50_radio.bin',
    usedBytes: 11348,
    limitBytes: 524288,
    expectedSha256Prefix: 'MAGIC=0x52464E54',
    status: 'verified',
    verifyCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+info"',
    rollbackCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+flash+/mnt/sdcard/fw/ring_c50_radio.bin"',
  },
  {
    id: 'vault-67tb-emmc',
    board: 'CaptionCall 67TB',
    name: 'Factory eMMC Golden Backup (boot0/1, MBR, p1..p6)',
    path: '/home/bg9211014/captioncall_backups/SHA256SUMS',
    usedBytes: 3951369912,
    limitBytes: 3951369912,
    expectedSha256Prefix: '21d7a945 (p6 3.7 GiB)',
    status: 'protected',
    verifyCommand: 'cd /home/bg9211014/captioncall_backups && sha256sum -c SHA256SUMS',
    rollbackCommand: 'python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py boot-66 # RAM-only safe recovery (NEVER touch p3)',
  },
];

export function computeFlashBudget(usedBytes: number, limitBytes: number): {
  pct: number;
  freeBytes: number;
  level: 'healthy' | 'tight' | 'overflow';
} {
  const freeBytes = limitBytes - usedBytes;
  const pct = limitBytes > 0 ? Number(((usedBytes / limitBytes) * 100).toFixed(2)) : 0;
  const level = freeBytes < 0 ? 'overflow' : pct >= 90 ? 'tight' : 'healthy';
  return { pct, freeBytes, level };
}

// ============================================================================
// 5. RUNTIME CUSTOM PLUGIN SANDBOX (ZERO-REBUILD WORKBENCH WIDGETS)
// ============================================================================

export interface RuntimePluginAction {
  id: string;
  label: string;
  bridgeAction?: string;
  commandText: string;
  permissionRuleId: string;
  safetyNote?: string;
}

export interface RuntimePluginSpec {
  id: string;
  name: string;
  board: HardwareBoardScope;
  description: string;
  origin: 'built-in' | 'ai-forged' | 'user';
  createdAt: string;
  metrics: Array<{ label: string; value: string; tone?: 'cyan' | 'emerald' | 'amber' }>;
  actions: RuntimePluginAction[];
}

export const INITIAL_RUNTIME_PLUGINS: RuntimePluginSpec[] = [
  {
    id: 'plugin-psoc-health',
    name: 'PSoC 5LP v2.2 Quick Health & LCD Sync',
    board: 'PSoC 5LP v2.2',
    description: 'One-click self-test, SIO passive UniProbe check, and 16x2 LCD status banner sync.',
    origin: 'built-in',
    createdAt: '2026-12-13',
    metrics: [
      { label: 'FW / Bus', value: 'v2.2 · I2C0 0x58', tone: 'cyan' },
      { label: 'Safety', value: 'J10/J11 = 3.3V', tone: 'amber' },
    ],
    actions: [
      {
        id: 'act-psoc-st',
        label: 'Run PSoC --selftest',
        bridgeAction: 'psoc_selftest',
        commandText: 'python3 ~/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
        permissionRuleId: 'perm-debug-read-probes',
      },
      {
        id: 'act-psoc-lcd',
        label: 'Sync 16x2 LCD Banner',
        bridgeAction: 'psoc_lcd_sync',
        commandText: 'python3 ~/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py lcd "UNITED BENCH OK" "LPC+5LP+67TB .1"',
        permissionRuleId: 'perm-debug-read-probes',
      },
    ],
  },
  {
    id: 'plugin-67tb-guard',
    name: 'CaptionCall 67TB Safe-Mute & Route Guard',
    board: 'CaptionCall 67TB',
    description: 'Instant 121.5 dB SPL Safe Mute, live Trixie status check, and dual-homed Wi-Fi/Eth0 verification.',
    origin: 'built-in',
    createdAt: '2026-12-13',
    metrics: [
      { label: 'IP / Kernel', value: '10.0.0.3 · 6.12.121', tone: 'cyan' },
      { label: 'Factory p3', value: 'Protected R/O', tone: 'emerald' },
    ],
    actions: [
      {
        id: 'act-67tb-mute',
        label: 'Emergency Safe Mute',
        bridgeAction: 'bonanza_safe_mute',
        commandText: 'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio mute"',
        permissionRuleId: 'perm-debug-autoheal-run',
        safetyNote: 'Safe reduction to -20 dB / muted.',
      },
      {
        id: 'act-67tb-stat',
        label: 'Poll bonanza-hw status',
        bridgeAction: 'bonanza_status',
        commandText: 'ssh bonanza@10.0.0.3 "uname -r && bonanza-hw status"',
        permissionRuleId: 'perm-debug-read-probes',
      },
    ],
  },
  {
    id: 'plugin-elf-audit',
    name: 'LPC1788 91-Sym ELF & SDRAM Audit',
    board: 'LPC1788 NuttX',
    description: 'Verifies 0 unresolved libc symbols across all 42 ELFs and polls live NuttX tasks.',
    origin: 'built-in',
    createdAt: '2026-12-13',
    metrics: [
      { label: 'Flash Used', value: '93.67% (33 KB free)', tone: 'amber' },
      { label: 'SDRAM Exec', value: '32 MiB Umem', tone: 'emerald' },
    ],
    actions: [
      {
        id: 'act-elf-syms',
        label: 'Audit 91-Sym Table',
        bridgeAction: 'elf_symbol_check',
        commandText: "comm -23 <(arm-none-eabi-nm -u ~/lpc1788_workspace/sdcard_pack/bin/*.elf | awk '$1==\"U\"{print $2}' | LC_ALL=C sort -u) <(LC_ALL=C sort -u ~/lpc1788_workspace/apps/sdcard_syms.txt)",
        permissionRuleId: 'perm-ide-compile-lint',
      },
      {
        id: 'act-lpc-ps',
        label: 'Poll NuttX Tasks (ps)',
        bridgeAction: 'lpc_ps',
        commandText: 'curl -sf http://10.0.0.2/api/cmd?c=ps',
        permissionRuleId: 'perm-debug-read-probes',
      },
    ],
  },
];

// ============================================================================
// 6. CLOSED-LOOP SELF-HEAL RUNBOOKS & STOCK FEATURE EVOLUTION PARSER
// ============================================================================

export interface SelfHealStep {
  id: string;
  title: string;
  command: string;
  bridgeAction?: string;
  permissionRuleId: string;
  safetyGate: string;
  expectedSignal: string;
  status: 'pending' | 'passed' | 'failed' | 'blocked';
  output?: string;
}

export function buildSelfHealRunbook(symptom: string): {
  title: string;
  board: HardwareBoardScope;
  steps: SelfHealStep[];
} {
  const q = symptom.toLowerCase();

  if (q.includes('psoc') || q.includes('ttyacm') || q.includes('0x02') || q.includes('offline')) {
    return {
      title: 'PSoC 5LP v2.2 USB RPC & Bridge Recovery Runbook',
      board: 'PSoC 5LP v2.2',
      steps: [
        {
          id: 'sh-psoc-1',
          title: 'Check Kali USB Bus for PSoC 5LP (04b4:f232)',
          command: 'lsusb | grep -iE "04b4:f232|0bda:2838"',
          bridgeAction: 'usb_devices',
          permissionRuleId: 'perm-debug-read-probes',
          safetyGate: 'Keep host wireless dongle 04b4:5682 untouched.',
          expectedSignal: '04b4:f232 detected on USB bus',
          status: 'pending',
        },
        {
          id: 'sh-psoc-2',
          title: 'Release J15 Hold & Verify LPC1788 Link',
          command: 'curl -sf "http://10.0.0.2/api/cmd?c=ringtool.elf+caps"',
          bridgeAction: 'lpc_nsh_info',
          permissionRuleId: 'perm-debug-autoheal-run',
          safetyGate: 'Ensure physical J15 -> J3 SWD jumpers are removed and hold PSoC SW2 for 1 s if stuck in SUMP/Serprog.',
          expectedSignal: 'LPC1788 responds cleanly over 10.0.0.2',
          status: 'pending',
        },
        {
          id: 'sh-psoc-3',
          title: 'Verify PSoC v2.2 Self-Test (CRC-16=0x29B1)',
          command: 'python3 ~/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
          bridgeAction: 'psoc_selftest',
          permissionRuleId: 'perm-debug-read-probes',
          safetyGate: 'Verify J10/J11 = 3.3 V before attaching targets.',
          expectedSignal: 'CRC-16=0x29B1 PASS, UNIPROBE=YES',
          status: 'pending',
        },
      ],
    };
  }

  if (q.includes('67tb') || q.includes('bonanza') || q.includes('audio') || q.includes('tftp') || q.includes('wifi')) {
    return {
      title: 'CaptionCall 67TB Safe-Mute, TFTP & Network Self-Heal',
      board: 'CaptionCall 67TB',
      steps: [
        {
          id: 'sh-67tb-1',
          title: 'Engage Emergency Safe Mute on 67TB',
          command: 'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio mute"',
          bridgeAction: 'bonanza_safe_mute',
          permissionRuleId: 'perm-debug-autoheal-run',
          safetyGate: 'Protects hearing from 121.5 dB SPL speaker path; never touches /dev/i2c-0 or p3.',
          expectedSignal: 'Audio muted cleanly',
          status: 'pending',
        },
        {
          id: 'sh-67tb-2',
          title: 'Inspect TFTP Recovery Images (/var/lib/tftpboot)',
          command: 'systemctl is-active tftpd-hpa && ls -lh /var/lib/tftpboot/',
          bridgeAction: 'tftp_check',
          permissionRuleId: 'perm-debug-read-probes',
          safetyGate: 'Confirm uImage-6.6-bonanza + uRamdisk-ramonly.uimage staged for RAM-only boot.',
          expectedSignal: 'tftpd-hpa active + images present',
          status: 'pending',
        },
        {
          id: 'sh-67tb-3',
          title: 'Verify 67TB Live Trixie Status & Kernel 6.12.121',
          command: 'ssh bonanza@10.0.0.3 "uname -r && bonanza-hw status"',
          bridgeAction: 'bonanza_status',
          permissionRuleId: 'perm-debug-read-probes',
          safetyGate: 'Factory mmcblk1p3 remains untouched.',
          expectedSignal: '6.12.121 + bonanza-hw status OK',
          status: 'pending',
        },
      ],
    };
  }

  return {
    title: 'Full Multi-Board Bench Self-Heal & Verification Runbook',
    board: 'Kali Host (HP 15)',
    steps: [
      {
        id: 'sh-all-1',
        title: 'Check Kali HP 15 RAM / GTX 1050 4 GB VRAM Headroom',
        command: 'nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv,noheader; free -h',
        bridgeAction: 'gpu_ram',
        permissionRuleId: 'perm-debug-read-probes',
        safetyGate: 'Keep local LLM <= 3.1 GB VRAM and 50% zstd zram active.',
        expectedSignal: 'GTX 1050 headroom reported',
        status: 'pending',
      },
      {
        id: 'sh-all-2',
        title: 'Ping Bench LAN Nodes (LPC 10.0.0.2 & 67TB 10.0.0.3)',
        command: 'ping -c 1 10.0.0.2 && ping -c 1 10.0.0.3',
        bridgeAction: 'ping_bench',
        permissionRuleId: 'perm-debug-read-probes',
        safetyGate: 'Passive ICMP check only.',
        expectedSignal: '10.0.0.2 ONLINE, 10.0.0.3 ONLINE',
        status: 'pending',
      },
      {
        id: 'sh-all-3',
        title: 'Audit 42 Relocatable LPC1788 ELFs vs 91-Sym Table',
        command: "comm -23 <(arm-none-eabi-nm -u ~/lpc1788_workspace/sdcard_pack/bin/*.elf | awk '$1==\"U\"{print $2}' | LC_ALL=C sort -u) <(LC_ALL=C sort -u ~/lpc1788_workspace/apps/sdcard_syms.txt)",
        bridgeAction: 'elf_symbol_check',
        permissionRuleId: 'perm-ide-compile-lint',
        safetyGate: 'Read-only ELF symbol audit.',
        expectedSignal: 'Empty output (0 missing symbols)',
        status: 'pending',
      },
    ],
  };
}

export interface StockEvolutionProposal {
  id: string;
  title: string;
  board: HardwareBoardScope;
  summary: string;
  memoryFact: { scope: HardwareBoardScope; title: string; detail: string };
  newOrUpdatedSkill?: {
    title: string;
    category: 'USB / Bus' | 'Firmware / ELF' | 'RF / SDR' | 'Recovery / Boot' | 'Analog / Power' | 'Host / AI';
    symptoms: string[];
    summary: string;
    steps: string[];
    commands: string[];
    safetyGate: string;
  };
  newPlugin?: RuntimePluginSpec;
  hardwarePatchNote: string;
  recommendedPermissionChanges?: Record<string, PermissionPolicyLevel>;
}

export function parseStockEvolutionResponse(
  rawText: string,
  fallbackBoard: HardwareBoardScope,
  newInfoText: string
): StockEvolutionProposal {
  const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Partial<StockEvolutionProposal>;
      return {
        id: `evo-${Date.now()}`,
        title: parsed.title?.trim() || `Bench Enhancement (${fallbackBoard})`,
        board: parsed.board || fallbackBoard,
        summary: parsed.summary?.trim() || 'Updates workbench knowledge, skills, and hardware tooling based on new information.',
        memoryFact: parsed.memoryFact?.title
          ? parsed.memoryFact
          : {
              scope: fallbackBoard,
              title: `Updated Hardware Finding (${new Date().toISOString().slice(0, 10)})`,
              detail: newInfoText.slice(0, 240),
            },
        newOrUpdatedSkill: parsed.newOrUpdatedSkill,
        newPlugin: parsed.newPlugin
          ? {
              ...parsed.newPlugin,
              id: `plugin-evo-${Date.now()}`,
              origin: 'ai-forged',
              createdAt: new Date().toISOString().slice(0, 10),
            }
          : undefined,
        hardwarePatchNote:
          parsed.hardwarePatchNote?.trim() || 'Review generated verification commands before staging to live hardware.',
        recommendedPermissionChanges: parsed.recommendedPermissionChanges,
      };
    } catch {
      // Fallback below
    }
  }

  return {
    id: `evo-${Date.now()}`,
    title: `Hardware Update: ${fallbackBoard}`,
    board: fallbackBoard,
    summary: cleaned.slice(0, 240) || 'Captured new bench observation and staged a stock memory update.',
    memoryFact: {
      scope: fallbackBoard,
      title: `Bench Update (${new Date().toISOString().slice(0, 10)})`,
      detail: newInfoText.slice(0, 260),
    },
    hardwarePatchNote: cleaned.slice(0, 320),
  };
}
