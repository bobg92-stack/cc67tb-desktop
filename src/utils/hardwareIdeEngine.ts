// Pure, decoupled Custom Hardware IDE engine:
// - Target workspace specs & starter files for LPC1788, PSoC 5LP, RingNet, 67TB, ESP32-D, and Workbench Plugins
// - Target-aware static & hardware-safety linter (91-sym NuttX ELF check, P0[2]/P0[4], 67TB p3/i2c-0, RF guards)
// - Auto-Detect Bench Feature probe evaluator + standalone autodetect_bench.sh generator
// - Hardware Debug Skills Library + Grounded Skill parser + AI Feature Forge prompt/code extractor

import {
  FeatureVerificationStatus,
  HardwareBoardScope,
  MemoryFact,
  StartupFeatureCheck,
} from '../data/kaliEngineerData';

export type IdeTargetId =
  | 'lpc1788_elf'
  | 'psoc5lp_fw'
  | 'ringnet_fw'
  | 'bonanza_67tb'
  | 'esp32_rf_hub'
  | 'workbench_ui'
  | 'kali_bridge';

export interface IdeTargetSpec {
  id: IdeTargetId;
  label: string;
  board: HardwareBoardScope;
  language: 'c' | 'python' | 'cpp' | 'typescript';
  extension: string;
  defaultDir: string;
  compileCmd: string;
  verifyCmd: string;
  deployCmd: string;
  summary: string;
}

export interface IdeWorkspaceFile {
  id: string;
  name: string;
  path: string;
  target: IdeTargetId;
  language: 'c' | 'python' | 'cpp' | 'typescript';
  content: string;
  updatedAt: string;
  origin: 'template' | 'user' | 'ai-forge';
}

export interface IdeLintFinding {
  severity: 'error' | 'warn' | 'info';
  line: number;
  rule: string;
  message: string;
  fix: string;
}

export interface IdeLintReport {
  target: IdeTargetId;
  passed: boolean;
  errorCount: number;
  warnCount: number;
  findings: IdeLintFinding[];
  compileCommand: string;
  deployCommand: string;
}

export interface DebugSkillSource {
  title: string;
  uri: string;
}

export interface DebugSkill {
  id: string;
  title: string;
  board: HardwareBoardScope;
  category: 'USB / Bus' | 'Firmware / ELF' | 'RF / SDR' | 'Recovery / Boot' | 'Analog / Power' | 'Host / AI';
  sourceType: 'built-in' | 'web-retrieved' | 'local-ai' | 'custom';
  symptoms: string[];
  summary: string;
  steps: string[];
  commands: string[];
  safetyGate: string;
  sources?: DebugSkillSource[];
  createdAt: string;
}

export interface AutoDetectProbeSpec {
  id: string;
  featureId: string;
  label: string;
  board: HardwareBoardScope;
  bridgeAction?: string;
  directEndpoint?: 'web-health' | 'ollama-tags';
  verifyCommand: string;
}

export interface AutoDetectResult {
  probeId: string;
  featureId: string;
  label: string;
  board: HardwareBoardScope;
  status: FeatureVerificationStatus;
  detail: string;
  autoCorrectCmd?: string;
  checkedAt: string;
}

export const IDE_TARGET_SPECS: Record<IdeTargetId, IdeTargetSpec> = {
  lpc1788_elf: {
    id: 'lpc1788_elf',
    label: 'LPC1788 NuttX SD ELF (C)',
    board: 'LPC1788 NuttX',
    language: 'c',
    extension: '.c',
    defaultDir: 'apps_elf_ui',
    compileCmd:
      'arm-none-eabi-gcc -Os -mcpu=cortex-m3 -mthumb -mlong-calls -fno-common -Wall -Wextra -c <file> -o /tmp/app.o && arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main /tmp/app.o -o sdcard_pack/bin/<name>.elf',
    verifyCmd:
      "comm -23 <(arm-none-eabi-nm -u sdcard_pack/bin/<name>.elf | awk '$1==\"U\"{print $2}' | LC_ALL=C sort -u) <(LC_ALL=C sort -u apps/sdcard_syms.txt)",
    deployCmd:
      'curl -sf -X POST --data-binary @sdcard_pack/bin/<name>.elf "http://10.0.0.2/api/upload?path=/mnt/sdcard/bin/<name>.elf"',
    summary: 'Relocatable Cortex-M3 THUMB ELF executing from 32 MiB SDRAM against the 91-symbol kernel g_symtab.',
  },
  psoc5lp_fw: {
    id: 'psoc5lp_fw',
    label: 'CY8CKIT-050B PSoC 5LP v2.2 (C)',
    board: 'PSoC 5LP v2.2',
    language: 'c',
    extension: '.c',
    defaultDir: 'psoc5lp_coproc',
    compileCmd:
      'make -C /home/bg9211014/lpc1788_workspace/psoc5lp_coproc all',
    verifyCmd:
      'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
    deployCmd:
      'Stage psoc5lp_coproc.bin to /mnt/sdcard/fw/, wire J15->J3, flash via PROG LAB -> SWD -> PSOC5LP, then disconnect J15->J3.',
    summary: 'Bare-metal (-nostdlib) 60 MHz Cortex-M3 coprocessor with CRC-16/CCITT RPC, SIO P12[2..7], and 0x58 I2C0 slave.',
  },
  ringnet_fw: {
    id: 'ringnet_fw',
    label: 'RingNet C50 nRF52832 + SX1262 (C)',
    board: 'RingNet C50',
    language: 'c',
    extension: '.c',
    defaultDir: 'ringnet_v2',
    compileCmd:
      'make -C /home/bg9211014/lpc1788_workspace/ringnet_v2',
    verifyCmd:
      'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+info"',
    deployCmd:
      'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+flash+/mnt/sdcard/fw/ring_radio_v2.bin"',
    summary: 'Dual-radio nRF52832 + SX1262 firmware with SWD mailbox at 0x20004000 (MAGIC RFNT) and US915 Meshtastic AES-128-CTR.',
  },
  bonanza_67tb: {
    id: 'bonanza_67tb',
    label: 'CaptionCall 67TB Bonanza App (Python)',
    board: 'CaptionCall 67TB',
    language: 'python',
    extension: '.py',
    defaultDir: 'bonanza_deck',
    compileCmd: 'python3 -m py_compile <file>',
    verifyCmd: 'ssh bonanza@10.0.0.3 "bonanza-hw status && mosquitto_sub -h 127.0.0.1 -t bonanza/# -C 1 -W 2"',
    deployCmd: 'scp <file> bonanza@10.0.0.3:/home/bonanza/bench_plugins/',
    summary: 'Debian 13 Trixie armhf (Linux 6.12.121) 1024x600 GTK/Python workstation app with Mosquitto :1883 and Safe Mute interlock.',
  },
  esp32_rf_hub: {
    id: 'esp32_rf_hub',
    label: 'ESP32-D MQTT RF Switch Hub (C++)',
    board: 'RF / SDR & ESP32',
    language: 'cpp',
    extension: '.ino',
    defaultDir: 'esp32_rf_hub',
    compileCmd: 'arduino-cli compile --fqbn esp32:esp32:esp32 <file>',
    verifyCmd: 'mosquitto_sub -h 10.0.0.3 -t "bonanza/rfhub/#" -C 1 -W 3',
    deployCmd: 'arduino-cli upload -p /dev/ttyUSB0 --fqbn esp32:esp32:esp32 <file>',
    summary: 'MQTT-controlled HMC241 SP4T + PE4302 attenuator + AD8317 power detector powered from J23 +5 V (>= 500 mA).',
  },
  workbench_ui: {
    id: 'workbench_ui',
    label: 'Workbench IDE Feature Module (React/TS)',
    board: 'Kali Host (HP 15)',
    language: 'typescript',
    extension: '.tsx',
    defaultDir: 'src/components/plugins',
    compileCmd: 'npm run lint && npm run build',
    verifyCmd: 'npx --yes tsx --test src/utils/*.test.ts',
    deployCmd: 'Save into ~/lpc1788_workspace/lpc5lp-bench/src/components/plugins/ and run lpc5lp-bench restart',
    summary: 'Extends this Kali Linux desktop IDE with new React/TypeScript panels, visualizers, or hardware controls.',
  },
  kali_bridge: {
    id: 'kali_bridge',
    label: 'Kali Bridge Live Action (Python)',
    board: 'Kali Host (HP 15)',
    language: 'python',
    extension: '.py',
    defaultDir: 'kali_bridge_actions',
    compileCmd: 'python3 -m py_compile <file>',
    verifyCmd: 'curl -s http://127.0.0.1:8765/health',
    deployCmd: 'Register allowlisted action in ~/lpc1788_workspace/kali_bench_bridge.py and run lpc5lp-bench restart',
    summary: 'Adds a safe, allowlisted live OS/hardware automation command to the 127.0.0.1:8765 Kali bridge daemon.',
  },
};

export const INITIAL_IDE_FILES: IdeWorkspaceFile[] = [
  {
    id: 'file-lpc-elf',
    name: 'bench_ping_elf.c',
    path: 'apps_elf_ui/bench_ping_elf.c',
    target: 'lpc1788_elf',
    language: 'c',
    updatedAt: '2026-12-13',
    origin: 'template',
    content: `/* LPC1788 NuttX 13.1.1 Relocatable SD-Card ELF (91-Symbol g_symtab Safe)
 * Build: arm-none-eabi-gcc -Os -mcpu=cortex-m3 -mthumb -mlong-calls -fno-common -c bench_ping_elf.c -o /tmp/bench_ping.o
 * Link : arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main /tmp/bench_ping.o -o sdcard_pack/bin/bench_ping.elf
 */
#include <stdio.h>
#include <fcntl.h>
#include <unistd.h>
#include <string.h>

static void write_status_flag(const char *path)
{
  FILE *fp = fopen(path, "w");
  if (fp != NULL)
    {
      /* Use fwrite instead of single-char fputs() to avoid GCC fputc optimization */
      fwrite("1", 1, 1, fp);
      fclose(fp);
    }
}

int main(int argc, char *argv[])
{
  (void)argc;
  (void)argv;
  printf("LPC1788 Bench Probe ELF online (SDRAM exec, 10.0.0.2)\\n");

  int fd = open("/dev/ttyACM0", O_RDWR);
  if (fd >= 0)
    {
      printf("PSoC 5LP CDC-ACM /dev/ttyACM0 READY\\n");
      close(fd);
    }
  else
    {
      printf("PSoC /dev/ttyACM0 standby (check J2->J22 or I2C0 0x58)\\n");
    }

  write_status_flag("/mnt/sdcard/.bench_probe.ok");
  return 0;
}
`,
  },
  {
    id: 'file-psoc-rpc',
    name: 'cmd_custom_opcode.c',
    path: 'psoc5lp_coproc/cmd_custom_opcode.c',
    target: 'psoc5lp_fw',
    language: 'c',
    updatedAt: '2026-12-13',
    origin: 'template',
    content: `/* CY8CKIT-050B PSoC 5LP v2.2 Bare-Metal (-nostdlib) RPC Handler Template
 * Clock: 60.0 MHz | I2C0 Slave: 0x58 | USBFS: 04b4:f232 | CRC-16/CCITT 0x29B1
 * SAFETY: Never touch P0[2] or P0[4] (SAR external bypass capacitors).
 */
#include <stdint.h>

#define PSOC_I2C_SLAVE_ADDR  0x58u
#define CMD_CUSTOM_DIAG      0x70u

typedef struct {
  uint16_t vdda_mv;
  uint8_t  bus_mode;   /* 0=P3_VDDD, 1=SIO_1V8, 2=SIO_5VT, 3=SIO_LVTTL */
  uint8_t  flags;
} custom_diag_rsp_t;

int handle_cmd_custom_diag(const uint8_t *req, uint16_t req_len,
                           uint8_t *rsp, uint16_t *rsp_len)
{
  (void)req;
  (void)req_len;
  /* Populate compact telemetry response without touching P0[2]/P0[4] */
  rsp[0] = CMD_CUSTOM_DIAG;
  rsp[1] = PSOC_I2C_SLAVE_ADDR;
  rsp[2] = 0x22; /* FW v2.2 */
  rsp[3] = 0x01; /* OK */
  *rsp_len = 4u;
  return 0;
}
`,
  },
  {
    id: 'file-ringnet-hook',
    name: 'mesh_tx_guard.c',
    path: 'ringnet_v2/mesh_tx_guard.c',
    target: 'ringnet_fw',
    language: 'c',
    updatedAt: '2026-12-13',
    origin: 'template',
    content: `/* RingNet C50 REV6-T (nRF52832 + SX1262) Safe TX & SWD Mailbox Hook
 * SWD Mailbox: 0x20004000 | MAGIC: 0x52464E54 ("RFNT")
 * SAFETY: Clamp TX <= +14 dBm when powered from LPC1788 J15-2 (+3.3V) to prevent PA_RAMP_ERR.
 */
#include <stdint.h>

#define RFNT_MAILBOX_ADDR   0x20004000u
#define RFNT_MAGIC          0x52464E54u
#define MAX_J15_TX_DBM      14

int8_t ringnet_clamp_tx_power(int8_t requested_dbm, uint8_t powered_by_j15)
{
  if (powered_by_j15 && requested_dbm > MAX_J15_TX_DBM)
    {
      return MAX_J15_TX_DBM;
    }
  if (requested_dbm < -9)
    {
      return -9;
    }
  return requested_dbm;
}
`,
  },
  {
    id: 'file-67tb-plugin',
    name: 'mqtt_mesh_panel.py',
    path: 'bonanza_deck/mqtt_mesh_panel.py',
    target: 'bonanza_67tb',
    language: 'python',
    updatedAt: '2026-12-13',
    origin: 'template',
    content: `#!/usr/bin/env python3
"""CaptionCall 67TB ("Bonanza", 10.0.0.3) 1024x600 Bench Deck Plugin
- Connects to local Mosquitto (:1883) and PSoC TCP bridge (10.0.0.1:5050)
- SAFETY: Never touch /dev/i2c-0, never write mmcblk1p3, keep Safe Mute active
"""
import json
import subprocess

MQTT_HOST = "10.0.0.3"
I2C_USER_BUS = "/dev/i2c-1"   # I2C2 user bus ONLY (never /dev/i2c-0)
MAX_SAFE_BACKLIGHT = 13       # Thermal cap: 13/19

def enforce_safe_mute() -> None:
    """Keep 121.5 dB SPL audio path muted until handset route is explicitly unlocked."""
    subprocess.run(["sudo", "bonanza-hw", "audio", "mute"], check=False)

def publish_bench_heartbeat(node_id: str, rssi_dbm: int) -> None:
    payload = json.dumps({"node": node_id, "rssi": rssi_dbm, "bus": I2C_USER_BUS})
    subprocess.run(
        ["mosquitto_pub", "-h", MQTT_HOST, "-t", "bonanza/mesh/heartbeat", "-m", payload],
        check=False,
    )

if __name__ == "__main__":
    enforce_safe_mute()
    publish_bench_heartbeat("4E5E3596", -68)
`,
  },
  {
    id: 'file-esp32-hub',
    name: 'rf_switch_guard.ino',
    path: 'esp32_rf_hub/rf_switch_guard.ino',
    target: 'esp32_rf_hub',
    language: 'cpp',
    updatedAt: '2026-12-13',
    origin: 'template',
    content: `// ESP32-D MQTT RF Switch Hub (HMC241 SP4T + PE4302 + AD8317)
// POWER: Dedicated J23 +5 V (>= 500 mA) ONLY — NEVER LPC1788 J15-2.
// SAFETY: Default Port 0 = 50-ohm termination; Port 2 (JFET whip) is RX-ONLY.

static const int PORT_50OHM_SAFE = 0;
static const int PORT_JFET_WHIP_RX_ONLY = 2;

int selectSafeRfPort(int requestedPort, bool txActive) {
  if (requestedPort < 0 || requestedPort > 3) {
    return PORT_50OHM_SAFE;
  }
  if (txActive && requestedPort == PORT_JFET_WHIP_RX_ONLY) {
    // Hard interlock: block TX into powered JFET active HF whip
    return PORT_50OHM_SAFE;
  }
  return requestedPort;
}
`,
  },
  {
    id: 'file-workbench-plugin',
    name: 'CustomBenchWidget.tsx',
    path: 'src/components/plugins/CustomBenchWidget.tsx',
    target: 'workbench_ui',
    language: 'typescript',
    updatedAt: '2026-12-13',
    origin: 'template',
    content: `import React, { useState } from 'react';

export const CustomBenchWidget: React.FC<{ bridgeUrl?: string }> = ({
  bridgeUrl = 'http://127.0.0.1:8765',
}) => {
  const [output, setOutput] = useState<string>('Ready to query Kali Hardware Bridge.');

  const runCheck = async () => {
    const res = await fetch(\`\${bridgeUrl}/run\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ping_bench' }),
    });
    const data = await res.json();
    setOutput(data.stdout || data.error || 'No response');
  };

  return (
    <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-cyan-400">Custom Bench Plugin</span>
        <button
          type="button"
          onClick={() => void runCheck()}
          className="px-2.5 py-1 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
        >
          Ping LPC &amp; 67TB
        </button>
      </div>
      <pre className="text-xs font-mono text-slate-300 bg-[#070A11] p-2.5 border border-slate-800">
        {output}
      </pre>
    </div>
  );
};
`,
  },
];

export const INITIAL_DEBUG_SKILLS: DebugSkill[] = [
  {
    id: 'skill-lpc-ohci',
    title: 'LPC1788 OHCI USB Host & Zero-Delay CDC-ACM Debugging',
    board: 'LPC1788 NuttX',
    category: 'USB / Bus',
    sourceType: 'built-in',
    symptoms: ['/dev/ttyACM0 missing', 'OHCI hang', 'slow USB capture', 'close() stall'],
    summary:
      'Diagnoses and verifies the 12 KiB AHB Bank1 OHCI pool (0x20005000), ED_SIZE=64 alignment, LPWORK spinlock race fix, and 0-tick RX requeue for 420+ KB/s PSoC bursts.',
    steps: [
      'Confirm temporary J15->J3 SWD jumpers are completely disconnected before enumerating J2->J22 USB.',
      'Check /dev/ttyACM0 and /dev/wispy0 via NSH or HTTP API.',
      'Verify CONFIG_LPC17_40_OHCIRAM_SIZE=12288 and ED_SIZE=64 in nuttx/.config if rebuilding kernel.',
      'If PSoC was switched to SUMP/Serprog/BusPirate, hold PSoC SW2 (P6[1]) for 1 second to force USB_MODE_RPC.',
    ],
    commands: [
      'curl -s "http://10.0.0.2/api/cmd?c=ls+/dev"',
      'curl -s "http://10.0.0.2/api/cmd?c=usbinfo.elf"',
    ],
    safetyGate: 'NEVER read memory address 0x2008c110 on the LPC1788 (causes immediate OHCI bus fault).',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-lpc-91sym',
    title: 'LPC1788 91-Symbol Relocatable ELF & SDRAM Exec Audit',
    board: 'LPC1788 NuttX',
    category: 'Firmware / ELF',
    sourceType: 'built-in',
    symptoms: ['unresolved symbol', 'ELF load failed', 'fputc missing', 'strtoul missing'],
    summary:
      'Ensures every dynamic SD-card ELF compiles cleanly against the 91 kernel symbols in apps/sdcard_syms.txt and runs directly from executable 32 MiB SDRAM.',
    steps: [
      'Avoid unexported libc helpers (strtoul, memcmp, strdup, isxdigit, fputc).',
      'Replace single-character fputs("1", fp) with fwrite("1", 1, 1, fp) to block GCC fputc optimization.',
      'Link with arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main and run the comm -23 symbol check.',
      'Keep NSH lines under 78 characters and flash kernel updates strictly at 57600 baud (12 MHz crystal).',
    ],
    commands: [
      "comm -23 <(arm-none-eabi-nm -u sdcard_pack/bin/*.elf | awk '$1==\"U\"{print $2}' | LC_ALL=C sort -u) <(LC_ALL=C sort -u apps/sdcard_syms.txt)",
      'curl -s "http://10.0.0.2/api/cmd?c=free"',
    ],
    safetyGate: 'Never run legacy build_ui_sdcard_catalog.sh; always verify 0 unresolved symbols before staging to /mnt/sdcard/bin/.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-psoc-uniprobe',
    title: 'CY8CKIT-050B PSoC 5LP v2.2 RPC, SW2 Rescue & UniProbe 0x6F',
    board: 'PSoC 5LP v2.2',
    category: 'USB / Bus',
    sourceType: 'built-in',
    symptoms: ['CRC-16 fail', 'PSoC offline', 'UniProbe pinout', 'I2C 0x55 collision'],
    summary:
      'Operates and recovers the 60 MHz CY8C5868AXI-LP035 bare-metal coprocessor across USB CDC (04b4:f232), TCP :5050, and I2C0 backup 0x58.',
    steps: [
      'Verify J10 & J11 jumpers are set to 3.3 V (pins 1-2) before wiring any 3.3 V target or 67TB Port D.',
      'Hold SW2 (P6[1]) for 1 second to snap back from SUMP/Serprog/Bitbang/BusPirate to USB_MODE_RPC.',
      'Use the 6-wire center breadboard resistor harness (W0..W3 = 470Ω, W4..W5 = 220Ω, direct VSSD GND) for UniProbe.',
      'Run psoc_cli.py --selftest and confirm CRC-16=0x29B1 PASS, UNIPROBE=YES, and I2C slave 0x58 (never 0x55).',
    ],
    commands: [
      'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
      'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py uniprobe-sense --bus sio',
    ],
    safetyGate: 'Leave P0[2] and P0[4] untouched (SAR bypass caps). NEVER run UniProbe AUTO on the live CaptionCall 67TB.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-psoc-analog',
    title: 'PSoC 5LP Precision Analog Bench (20-bit DelSig, Dual SAR, 50 kHz AWG)',
    board: 'PSoC 5LP v2.2',
    category: 'Analog / Power',
    sourceType: 'built-in',
    symptoms: ['DMM drift', 'SAR noise', 'AWG distortion', '3-pin component ID'],
    summary:
      'Calibrates VDDA, PGA 1x–8x gain stages, 781.5 kS/s Dual SAR scope triggers, and 6-permutation 3-pin component testing (TP1=P3[6], TP2=P3[7], TP3=P0[6]).',
    steps: [
      'Confirm P0[2] and P0[4] have no external jumper wires attached (hardware SAR bypass capacitors).',
      'Read live VDDA calibration via psoc_cli.py info before logging precision DelSig voltage measurements.',
      'Use P0[1] (OPAMP0) and P0[0] (OPAMP2) for dual 50 kHz ISR AWG outputs and P0[5] for IDAC0.',
      'Export full-depth 4096-pt scope traces to /mnt/sdcard/logs/scope.csv via psoclab.elf.',
    ],
    commands: [
      'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py info',
      'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py dmm --pga 1',
    ],
    safetyGate: 'Do not feed voltages exceeding VDDA or +/-12 V RS-232 into P12/P3/P0 analog pins.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-ringnet-mesh',
    title: 'RingNet C50 REV6-T SWD Mailbox, APPROTECT & SX1262 Meshtastic',
    board: 'RingNet C50',
    category: 'RF / SDR',
    sourceType: 'built-in',
    symptoms: ['APPROTECT LOCKED', 'PA_RAMP_ERR', 'RFNT invalid', 'no LoRa RX'],
    summary:
      'Debugs nRF52832 + SX1262 dual-radio firmware v2 (11,348 B) over LPC1788 J15 SWD mailbox 0x20004000 (MAGIC 0x52464E54) and US915 AES-128-CTR.',
    steps: [
      'If APPROTECT is locked, run ringtool.elf unlock before flashing ring_radio_v2.bin.',
      'Verify SWD mailbox magic 0x52464E54 and AES KAT status aes_ok=0x03 via ringtool.elf radio info.',
      'If SX1262 reports PA_RAMP_ERR on J15-2 (+3.3 V), clamp TX power to <= +14 dBm.',
      'Confirm 50-ohm antenna is connected on SX1262 before any US915 906.875 MHz transmission.',
    ],
    commands: [
      'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+info"',
      'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+spec+902200+200"',
    ],
    safetyGate: 'Remove BAT+/- when powered via J15-2, keep TX <= +14 dBm on J15-2, and never transmit into an open pad.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-67tb-recovery',
    title: 'CaptionCall 67TB i.MX6DL RAM-Only TFTP Recovery & J5 UART',
    board: 'CaptionCall 67TB',
    category: 'Recovery / Boot',
    sourceType: 'built-in',
    symptoms: ['67TB unreachable', 'U-Boot prompt', 'TFTP timeout', 'J5 UART silent'],
    summary:
      'Recovers CaptionCall 67TB ("Bonanza", 10.0.0.3) via J5 3.3 V UART (115200 8N1) and RAM-only TFTP boot while keeping factory mmcblk1p3 untouched.',
    steps: [
      'Wire J5-1=GND, J5-3=RX, J5-4=TX (never feed VCC into J5); keep EN->GND on bypassed ESP32 CP2102.',
      'Verify tftpd-hpa is active and /var/lib/tftpboot/ holds uImage-6.6-bonanza and uRamdisk-ramonly.uimage.',
      'Run bonanza_bench.py probe --wait 10 or boot-66 to boot strictly in RAM without touching eMMC p3.',
      'Verify factory SHA-256 backups in /home/bg9211014/captioncall_backups/ and confirm HAB unfused (imxotp read 6 = 0x0).',
    ],
    commands: [
      'ls -l /dev/serial/by-id/usb-Silicon_Labs_CP2102* /var/lib/tftpboot/ && systemctl is-active tftpd-hpa',
      'python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py probe --wait 10',
    ],
    safetyGate: 'Power 67TB ONLY from 12 V DC barrel jack J7. NEVER write mmcblk0p3/mmcblk1p3 or run U-Boot saveenv.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-67tb-audio-i2c',
    title: 'CaptionCall 67TB Safe-Mute Audio (121.5 dB SPL) & I2C2 Safety',
    board: 'CaptionCall 67TB',
    category: 'Analog / Power',
    sourceType: 'built-in',
    symptoms: ['loud speaker audio', 'I2C bus lock', 'display hot', 'codec mute'],
    summary:
      'Controls 67TB Bonanza audio safety interlocks, emergency mute, backlight thermal cap (13/19), and I2C2 (/dev/i2c-1) isolation.',
    steps: [
      'Trigger immediate Safe Mute via hardware Speaker long-press (>=0.65 s) or ssh sudo bonanza-hw audio mute.',
      'Use /dev/i2c-1 (I2C2) ONLY for bench peripherals (PSoC 0x58); NEVER touch /dev/i2c-0 (system PMIC/touch).',
      'Keep display backlight <= 13/19 to stay within thermal comfort budget.',
      'Confirm bonanza-eth0 stays on 10.0.0.3/24 with never-default=true.',
    ],
    commands: [
      'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio mute && bonanza-hw status"',
      'ssh bonanza@10.0.0.3 "i2cdetect -y 1"',
    ],
    safetyGate: '67TB speaker/handset path can reach 121.5 dB SPL; keep Safe Mute active until handset routing is explicitly armed.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-gdb-rsp',
    title: 'Multi-Arch GDB RSP (:3333) Hardware Debugging (ARM / RISC-V / STM8)',
    board: 'LPC1788 NuttX',
    category: 'Firmware / ELF',
    sourceType: 'built-in',
    symptoms: ['GDB disconnect', 'breakpoint limit', 'target halted', 'SWD debug'],
    summary:
      'Uses gdbstub.elf on 10.0.0.2:3333 with 6 ARM FPB hardware breakpoints, monitor reset halt, binary X memory writes, and live halt polling.',
    steps: [
      'Launch gdbstub.elf on LPC1788 (routes over local J15 /dev/prog or PSoC 5LP SWD/SDI/SWIM).',
      'Connect from Kali using gdb-multiarch -ex "target extended-remote 10.0.0.2:3333".',
      'Use monitor info, monitor reset halt, and up to 6 hardware breakpoints (hbreak) in flash.',
      'Use monitor resume and Ctrl-C to inspect live registers across Cortex-M, CH32V RISC-V, or STM8.',
    ],
    commands: [
      'gdb-multiarch -ex "target extended-remote 10.0.0.2:3333" -ex "monitor info"',
      'curl -s "http://10.0.0.2/api/cmd?c=ps"',
    ],
    safetyGate: 'Do not keep J15->J3 SWD jumpers wired to PSoC while running normal J2->J22 USB host sessions.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-sdr-esp32',
    title: 'Wideband SDR Hub (:8090 / :1234) & ESP32-D RF Switch Interlocks',
    board: 'RF / SDR & ESP32',
    category: 'RF / SDR',
    sourceType: 'built-in',
    symptoms: ['RTL-SDR demo mode', 'no waterfall', 'ESP32 brownout', 'HMC241 port'],
    summary:
      'Operates rf_bench_hub.py (:8090 Web Waterfall, :1234 rtl_tcp, 9 presets) and Phase 3 ESP32-D MQTT RF switch (HMC241 + PE4302 + AD8317).',
    steps: [
      'Check lsusb for RTL-SDR Blog V4 (0bda:2838); without physical dongle, hub runs synthetic --demo IQ cleanly.',
      'Start hub zero-sudo via start_rf_bench.sh --with-psoc and verify http://10.0.0.1:8090/api/status.',
      'Power ESP32-D strictly from J23 +5 V (>= 500 mA), verify MQTT bonanza/rfhub/# on 10.0.0.3:1883.',
      'Confirm default boot port is HMC241 Port 0 (50-ohm termination) and Port 2 (JFET whip) is RX-only.',
    ],
    commands: [
      'lsusb | grep -iE "0bda:2838|04b4:f232"',
      'curl -s http://10.0.0.1:8090/api/status',
    ],
    safetyGate: 'NEVER transmit into the powered JFET active HF whip (Port 2) and NEVER power ESP32-D from LPC1788 J15-2.',
    createdAt: '2026-12-13',
  },
  {
    id: 'skill-kali-gtx1050',
    title: 'Kali Linux HP 15-cx0058wm (8 GB RAM / GTX 1050 4 GB) Tuning & Bridge',
    board: 'Kali Host (HP 15)',
    category: 'Host / AI',
    sourceType: 'built-in',
    symptoms: ['CUDA OOM', 'Ollama CORS error', '8GB swap thrash', 'bridge offline'],
    summary:
      'Tunes local LLM inference, zram swap, serial/USB permissions, and 127.0.0.1:8765 hardware bridge on Kali HP 15-cx0058wm.',
    steps: [
      'Enable 50% zstd zram swap (vm.swappiness=10) so NuttX builds + local LLM + browser never OOM.',
      'Run Ollama with OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=q8_0 OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_ORIGINS="*".',
      'Use qwen2.5-coder:3b (~2.1 GB VRAM) for 100% GPU offload leaving ~1.9 GB VRAM for Kali desktop & SDR waterfall.',
      'Verify lpc5lp-bench status and http://127.0.0.1:8765/health for live GUI hardware execution.',
    ],
    commands: [
      'nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv && free -h | sed -n "1,3p"',
      'curl -s http://127.0.0.1:8765/health && curl -s http://127.0.0.1:11434/api/tags',
    ],
    safetyGate: 'NEVER unbind or touch host USB 04b4:5682 (user wireless mouse / CySmart dongle).',
    createdAt: '2026-12-13',
  },
];

export const AUTO_DETECT_PROBES: AutoDetectProbeSpec[] = [
  {
    id: 'probe-bridge',
    featureId: 'kali-local-bridge',
    label: 'Kali Local Hardware Bridge (:8765)',
    board: 'Kali Host (HP 15)',
    verifyCommand: 'curl -s http://127.0.0.1:8765/health',
  },
  {
    id: 'probe-gpu-ollama',
    featureId: 'kali-gpu-ollama',
    label: 'GTX 1050 4 GB + Ollama Local AI (:11434)',
    board: 'Kali Host (HP 15)',
    bridgeAction: 'gpu_ram',
    directEndpoint: 'ollama-tags',
    verifyCommand: 'nvidia-smi && curl -s http://127.0.0.1:11434/api/tags',
  },
  {
    id: 'probe-lpc-kernel',
    featureId: 'lpc-nuttx-kernel',
    label: 'LPC1788 NuttX 13.1.1 (10.0.0.2)',
    board: 'LPC1788 NuttX',
    bridgeAction: 'lpc_ps',
    verifyCommand: 'curl -sf http://10.0.0.2/api/cmd?c=ps',
  },
  {
    id: 'probe-lpc-elfs',
    featureId: 'lpc-elf-suite',
    label: '42 Relocatable ELFs (0 Unresolved vs 91-Sym)',
    board: 'LPC1788 NuttX',
    bridgeAction: 'elf_symbol_check',
    verifyCommand: "comm -23 <(arm-none-eabi-nm -u sdcard_pack/bin/*.elf | awk '$1==\"U\"{print $2}' | LC_ALL=C sort -u) <(LC_ALL=C sort -u apps/sdcard_syms.txt)",
  },
  {
    id: 'probe-psoc-v22',
    featureId: 'psoc-fw-v22',
    label: 'CY8CKIT-050B PSoC 5LP v2.2 Self-Test',
    board: 'PSoC 5LP v2.2',
    bridgeAction: 'psoc_selftest',
    verifyCommand: 'python3 ~/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
  },
  {
    id: 'probe-ringnet',
    featureId: 'ringnet-dual-radio',
    label: 'RingNet C50 REV6-T + SX1262 Mailbox',
    board: 'RingNet C50',
    bridgeAction: 'lpc_nsh_info',
    verifyCommand: 'curl -sf http://10.0.0.2/api/cmd?c=ringtool.elf+caps',
  },
  {
    id: 'probe-67tb',
    featureId: 'bonanza-trixie-os',
    label: 'CaptionCall 67TB Live Trixie (10.0.0.3)',
    board: 'CaptionCall 67TB',
    bridgeAction: 'bonanza_status',
    verifyCommand: 'ssh bonanza@10.0.0.3 "uname -r && bonanza-hw status"',
  },
  {
    id: 'probe-j5-tftp',
    featureId: 'bonanza-j5-tftp-recovery',
    label: '67TB J5 CP2102 Serial & TFTP Recovery',
    board: 'CaptionCall 67TB',
    bridgeAction: 'tftp_check',
    verifyCommand: 'systemctl is-active tftpd-hpa && ls /var/lib/tftpboot/',
  },
  {
    id: 'probe-sdr-hub',
    featureId: 'sdr-hub-software',
    label: 'Wideband SDR Hub (:8090 / :1234)',
    board: 'RF / SDR & ESP32',
    bridgeAction: 'sdr_status',
    verifyCommand: 'curl -sf http://10.0.0.1:8090/api/status',
  },
  {
    id: 'probe-rtlsdr-usb',
    featureId: 'rtlsdr-v4-dongle',
    label: 'Physical RTL-SDR Blog V4 USB (0bda:2838)',
    board: 'RF / SDR & ESP32',
    bridgeAction: 'usb_devices',
    verifyCommand: 'lsusb | grep -iE "0bda:2838|04b4:f232"',
  },
];

export function lintIdeFile(file: IdeWorkspaceFile): IdeLintReport {
  const spec = IDE_TARGET_SPECS[file.target];
  const findings: IdeLintFinding[] = [];
  const lines = file.content.split(/\r?\n/);

  const add = (
    severity: IdeLintFinding['severity'],
    line: number,
    rule: string,
    message: string,
    fix: string
  ) => {
    findings.push({ severity, line, rule, message, fix });
  };

  let inPyDocstring = false;

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    if (file.language === 'python') {
      const tripleMatches = trimmed.match(/"""/g);
      if (tripleMatches && tripleMatches.length % 2 === 1) {
        inPyDocstring = !inPyDocstring;
        return;
      }
      if (inPyDocstring || trimmed.startsWith('"""') || trimmed.startsWith('#')) {
        return;
      }
    } else if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
      return;
    }

    const line =
      file.language === 'python'
        ? trimmed.replace(/\s+#.*$/, '')
        : trimmed.replace(/\s+\/\/.*$/, '');
    if (!line) return;

    if (file.target === 'lpc1788_elf') {
      const forbiddenSyms = ['strtoul', 'memcmp', 'strdup', 'isxdigit', 'fputc'];
      for (const sym of forbiddenSyms) {
        if (new RegExp(`\\b${sym}\\s*\\(`).test(line)) {
          add(
            'error',
            lineNo,
            'NUTTX_91SYM_MISSING',
            `Unexported libc symbol "${sym}()" will fail relocatable ELF loading against apps/sdcard_syms.txt.`,
            `Replace ${sym}() with an inline helper or exported 91-symbol alternative.`
          );
        }
      }
      if (/fputs\s*\(\s*"[^\\"]"\s*,/.test(line)) {
        add(
          'error',
          lineNo,
          'GCC_FPUTC_TRAP',
          'Single-character fputs("x", fp) is optimized by GCC into unexported fputc().',
          'Use fwrite("x", 1, 1, fp) instead.'
        );
      }
      if (/0x2008c110/i.test(line)) {
        add(
          'error',
          lineNo,
          'LPC_OHCI_FAULT_ADDR',
          'Forbidden LPC1788 address 0x2008c110 triggers an OHCI/bus fault.',
          'Remove all reads/writes to 0x2008c110.'
        );
      }
    }

    if (file.target === 'psoc5lp_fw') {
      if (/\bP0\s*\[\s*[24]\s*\]|\bPRT0_.*[24]\b|\bPIN_P0_[24]\b/i.test(line)) {
        add(
          'error',
          lineNo,
          'PSOC_SAR_BYPASS_PIN',
          'Touching P0[2] or P0[4] conflicts with CY8CKIT-050B SAR external bypass capacitors.',
          'Keep P0[2] and P0[4] strictly untouched; route signals to P3[0..5], SIO P12[2..7], or P0[0,1,5,6,7].'
        );
      }
      if (/I2C.*0x55\b|SLAVE_ADDR.*0x55\b/i.test(line)) {
        add(
          'error',
          lineNo,
          'PSOC_I2C_0X55_COLLISION',
          'I2C slave address 0x55 collides with the onboard LPC1788 Base Board EEPROM.',
          'Use PSOC_I2C_SLAVE_ADDR = 0x58.'
        );
      }
      if (/stdlib\.h|malloc\s*\(/.test(line)) {
        add(
          'warn',
          lineNo,
          'PSOC_NOSTDLIB',
          'PSoC 5LP firmware builds bare-metal (-nostdlib) without heap malloc.',
          'Use fixed static buffers or g_cap_buf[32768].'
        );
      }
    }

    if (file.target === 'ringnet_fw') {
      const txMatch = line.match(/(?:tx_power|tx_dbm|TX_DBM|SetTxParams)[^\d-]*(\d+)/i);
      if (txMatch && Number(txMatch[1]) > 14) {
        add(
          'error',
          lineNo,
          'RINGNET_PA_RAMP_LIMIT',
          `Requested TX power +${txMatch[1]} dBm exceeds the +14 dBm J15-2 rail limit (triggers PA_RAMP_ERR).`,
          'Clamp TX power <= +14 dBm when powered from LPC1788 J15-2 (+3.3 V).'
        );
      }
    }

    if (file.target === 'bonanza_67tb') {
      if (/\/dev\/i2c-0\b/.test(line)) {
        add(
          'error',
          lineNo,
          'BONANZA_I2C0_PROTECTED',
          'Accessing /dev/i2c-0 risks locking 67TB system PMIC/touch rails.',
          'Use /dev/i2c-1 (I2C2 user bus) exclusively for bench hardware.'
        );
      }
      if (/mmcblk[01]p3|\bsaveenv\b/.test(line)) {
        add(
          'error',
          lineNo,
          'BONANZA_FACTORY_P3_GUARD',
          'Writing mmcblk0p3/mmcblk1p3 or running U-Boot saveenv risks overwriting the factory partition.',
          'Keep factory partition p3 read-only and perform experimental boots RAM-only via bonanza_bench.py.'
        );
      }
      const blMatch = line.match(/brightness[^\d]*(\d+)/i);
      if (blMatch && Number(blMatch[1]) > 13) {
        add(
          'warn',
          lineNo,
          'BONANZA_BACKLIGHT_THERMAL',
          `Backlight value ${blMatch[1]} exceeds the recommended 13/19 thermal comfort cap.`,
          'Cap backlight brightness at <= 13.'
        );
      }
    }

    if (file.target === 'esp32_rf_hub') {
      if (/PORT_JFET.*TX|tx.*port\s*==\s*2/i.test(line) && !/return\s+PORT_50OHM_SAFE|block|deny|false/i.test(line)) {
        add(
          'warn',
          lineNo,
          'RF_JFET_WHIP_RX_ONLY',
          'Ensure HMC241 Port 2 (powered JFET HF whip) is strictly RX-only and switches to Port 0 on TX.',
          'Add an explicit txActive guard returning PORT_50OHM_SAFE (0).'
        );
      }
    }

    if (file.target === 'workbench_ui') {
      if (/AIza[0-9A-Za-z_-]{20,}|GEMINI_API_KEY\s*=\s*["']/.test(line)) {
        add(
          'error',
          lineNo,
          'NO_CLIENT_API_KEYS',
          'Hardcoded API key detected in client component.',
          'Route all Gemini calls through server-side /api/ai/* endpoints.'
        );
      }
      if (/window\.alert\s*\(|window\.open\s*\(/.test(line)) {
        add(
          'warn',
          lineNo,
          'IFRAME_SAFE_UI',
          'Avoid window.alert() or window.open() inside desktop/iframe panels.',
          'Render inline status banners or dialogs instead.'
        );
      }
    }

    if (file.target === 'kali_bridge') {
      if (/shell\s*=\s*True/.test(line)) {
        add(
          'error',
          lineNo,
          'BRIDGE_NO_SHELL_TRUE',
          'subprocess(..., shell=True) risks shell injection on the local bridge.',
          'Pass an explicit argument list to ALLOWED_ACTIONS with shell=False.'
        );
      }
      if (/0\.0\.0\.0/.test(line)) {
        add(
          'error',
          lineNo,
          'BRIDGE_LOCALHOST_ONLY',
          'Kali Hardware Bridge must bind strictly to 127.0.0.1, not 0.0.0.0.',
          'Bind HTTPServer(("127.0.0.1", PORT), ...).'
        );
      }
    }
  });

  if (findings.length === 0) {
    add(
      'info',
      1,
      'HARDWARE_SAFETY_PASS',
      `Static & hardware safety check passed for ${spec.label} (0 rule violations).`,
      'Ready to export or compile with the target toolchain command below.'
    );
  }

  const errorCount = findings.filter((f) => f.severity === 'error').length;
  const warnCount = findings.filter((f) => f.severity === 'warn').length;
  const baseName = file.name.replace(/\.[^.]+$/, '');

  return {
    target: file.target,
    passed: errorCount === 0,
    errorCount,
    warnCount,
    findings,
    compileCommand: spec.compileCmd.replace(/<file>/g, file.path).replace(/<name>/g, baseName),
    deployCommand: spec.deployCmd.replace(/<file>/g, file.path).replace(/<name>/g, baseName),
  };
}

export function evaluateProbeOutput(
  probe: AutoDetectProbeSpec,
  ok: boolean,
  stdout: string,
  stderr = ''
): AutoDetectResult {
  const combined = `${stdout}\n${stderr}`.trim();
  const checkedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (!ok) {
    return {
      probeId: probe.id,
      featureId: probe.featureId,
      label: probe.label,
      board: probe.board,
      status: 'issue',
      detail: combined ? combined.slice(0, 180) : 'Endpoint unreachable or non-zero exit code.',
      autoCorrectCmd: probe.verifyCommand,
      checkedAt,
    };
  }

  switch (probe.featureId) {
    case 'lpc-elf-suite': {
      const unresolved = stdout
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (unresolved.length === 0) {
        return {
          probeId: probe.id,
          featureId: probe.featureId,
          label: probe.label,
          board: probe.board,
          status: 'confirmed',
          detail: '0 unresolved symbols across all SD-card ELFs vs 91-sym g_symtab.',
          checkedAt,
        };
      }
      return {
        probeId: probe.id,
        featureId: probe.featureId,
        label: probe.label,
        board: probe.board,
        status: 'issue',
        detail: `Found ${unresolved.length} unresolved symbol(s): ${unresolved.slice(0, 4).join(', ')}`,
        autoCorrectCmd: 'Replace unexported libc symbols (strtoul/memcmp/strdup/fputc) and rebuild.',
        checkedAt,
      };
    }

    case 'psoc-fw-v22': {
      const pass = /0x29B1|PASS|UNIPROBE|0x2E123069/i.test(combined);
      return {
        probeId: probe.id,
        featureId: probe.featureId,
        label: probe.label,
        board: probe.board,
        status: pass ? 'confirmed' : 'issue',
        detail: pass
          ? `PSoC 5LP v2.2 self-test PASSED: ${combined.slice(0, 120)}`
          : `Unexpected PSoC response: ${combined.slice(0, 120)}`,
        autoCorrectCmd: pass ? undefined : 'Hold SW2 (P6[1]) 1 s for RPC rescue, then re-run psoc_cli.py --selftest',
        checkedAt,
      };
    }

    case 'rtlsdr-v4-dongle': {
      const foundRtl = /0bda:2838|Realtek/i.test(combined);
      return {
        probeId: probe.id,
        featureId: probe.featureId,
        label: probe.label,
        board: probe.board,
        status: foundRtl ? 'confirmed' : 'assumed',
        detail: foundRtl
          ? 'Physical RTL-SDR Blog V4 (0bda:2838) detected on Kali USB.'
          : 'No 0bda:2838 USB dongle plugged in (SDR Hub uses --demo IQ cleanly).',
        checkedAt,
      };
    }

    case 'kali-gpu-ollama': {
      const hasGpuOrModel = /GTX|NVIDIA|models|qwen|phi|deepseek/i.test(combined);
      return {
        probeId: probe.id,
        featureId: probe.featureId,
        label: probe.label,
        board: probe.board,
        status: hasGpuOrModel ? 'confirmed' : 'assumed',
        detail: combined ? combined.slice(0, 150) : 'Checked local GPU/Ollama endpoint.',
        checkedAt,
      };
    }

    default:
      return {
        probeId: probe.id,
        featureId: probe.featureId,
        label: probe.label,
        board: probe.board,
        status: 'confirmed',
        detail: combined ? combined.slice(0, 150) : 'Live probe succeeded.',
        checkedAt,
      };
  }
}

export function generateAutoDetectBashScript(): string {
  return `#!/usr/bin/env bash
# Full Multi-Board Auto-Detection Sweep for Kali HP 15-cx0058wm
# Probes LPC1788 (10.0.0.2), PSoC 5LP (04b4:f232), RingNet C50, CaptionCall 67TB (10.0.0.3), SDR (:8090), and Ollama (:11434)
set -u

WORKSPACE="\${LPC_WORKSPACE:-/home/bg9211014/lpc1788_workspace}"
echo "=== LPC5LP Hardware IDE Auto-Detect Sweep ==="
echo "[1/7] Host RAM, zram & NVIDIA GTX 1050:"
free -h | sed -n '1,3p'
swapon --show 2>/dev/null || true
nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv,noheader 2>/dev/null || echo "  nvidia-smi unavailable"

echo "[2/7] Local Ollama AI (:11434) & Kali Bridge (:8765):"
curl -sf --max-time 2 http://127.0.0.1:11434/api/tags >/dev/null && echo "  Ollama: ONLINE" || echo "  Ollama: OFFLINE"
curl -sf --max-time 2 http://127.0.0.1:8765/health >/dev/null && echo "  Bridge: ONLINE" || echo "  Bridge: OFFLINE"

echo "[3/7] USB Hardware Scan (04b4:5682 untouched):"
lsusb | grep -iE "04b4:f232|0bda:2838|10c4:ea60|0403:|1dd5:" || echo "  No bench USB peripherals attached locally"

echo "[4/7] LPC1788 NuttX 13.1.1 (10.0.0.2) & RingNet C50:"
if ping -c 1 -W 1 10.0.0.2 >/dev/null 2>&1; then
  echo "  LPC1788 10.0.0.2: ONLINE"
  curl -sf --max-time 2 "http://10.0.0.2/api/cmd?c=ringtool.elf+caps" | head -n 4 || true
else
  echo "  LPC1788 10.0.0.2: OFFLINE"
fi

echo "[5/7] CY8CKIT-050B PSoC 5LP v2.2 Self-Test:"
if [ -f "\$WORKSPACE/psoc5lp_coproc/psoc_cli.py" ]; then
  python3 "\$WORKSPACE/psoc5lp_coproc/psoc_cli.py" --selftest 2>&1 | head -n 6 || true
else
  echo "  psoc_cli.py not found in \$WORKSPACE/psoc5lp_coproc"
fi

echo "[6/7] CaptionCall 67TB Bonanza (10.0.0.3):"
if ping -c 1 -W 1 10.0.0.3 >/dev/null 2>&1; then
  echo "  67TB 10.0.0.3: ONLINE"
  ssh -o ConnectTimeout=2 -o BatchMode=yes bonanza@10.0.0.3 "uname -r && bonanza-hw status" 2>/dev/null | head -n 5 || true
else
  echo "  67TB 10.0.0.3: OFFLINE"
fi

echo "[7/7] Wideband SDR Hub (:8090):"
curl -sf --max-time 2 http://10.0.0.1:8090/api/status >/dev/null && echo "  SDR Hub :8090: ONLINE" || echo "  SDR Hub :8090: STANDBY"
echo "=== Auto-Detect Sweep Complete ==="
`;
}

export function extractCodeBlock(rawResponse: string): { code: string; notes: string } {
  const fenceMatch = rawResponse.match(/```[a-zA-Z0-9_+-]*\r?\n([\s\S]*?)```/);
  if (!fenceMatch) {
    return { code: rawResponse.trim(), notes: '' };
  }
  const code = fenceMatch[1].trim();
  const notes = rawResponse.replace(fenceMatch[0], '').trim();
  return { code, notes };
}

export function parseRetrievedSkillResponse(
  rawText: string,
  fallbackTopic: string,
  fallbackBoard: HardwareBoardScope,
  sourceType: DebugSkill['sourceType'],
  sources: DebugSkillSource[] = []
): DebugSkill {
  const trimmed = rawText.trim();
  let parsed: Partial<{
    title: string;
    category: DebugSkill['category'];
    symptoms: string[];
    summary: string;
    steps: string[];
    commands: string[];
    safetyGate: string;
  }> | null = null;

  try {
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0]);
    }
  } catch {
    parsed = null;
  }

  const validCats: DebugSkill['category'][] = [
    'USB / Bus',
    'Firmware / ELF',
    'RF / SDR',
    'Recovery / Boot',
    'Analog / Power',
    'Host / AI',
  ];
  const category =
    parsed?.category && validCats.includes(parsed.category)
      ? parsed.category
      : 'Firmware / ELF';

  const steps =
    Array.isArray(parsed?.steps) && parsed.steps.length > 0
      ? parsed.steps.map(String).slice(0, 8)
      : trimmed
          .split(/\r?\n/)
          .map((l) => l.replace(/^[-*\d.)\s]+/, '').trim())
          .filter((l) => l.length > 8)
          .slice(0, 5);

  const commands =
    Array.isArray(parsed?.commands) && parsed.commands.length > 0
      ? parsed.commands.map(String).slice(0, 5)
      : ['lpc5lp-bench status'];

  const symptoms =
    Array.isArray(parsed?.symptoms) && parsed.symptoms.length > 0
      ? parsed.symptoms.map(String).slice(0, 5)
      : [fallbackTopic.slice(0, 48)];

  return {
    id: `skill-${Date.now()}`,
    title: parsed?.title?.trim() || `${fallbackTopic.trim().slice(0, 72)} Debug Skill`,
    board: fallbackBoard,
    category,
    sourceType,
    symptoms,
    summary:
      parsed?.summary?.trim() ||
      trimmed.replace(/```[\s\S]*?```/g, '').slice(0, 260) ||
      `Retrieved diagnostic skill for ${fallbackTopic}.`,
    steps: steps.length > 0 ? steps : ['Run baseline bench verification and inspect hardware logs.'],
    commands,
    safetyGate:
      parsed?.safetyGate?.trim() ||
      'Verify 3.3 V logic levels, J10/J11 jumpers, and 67TB Safe Mute before applying commands.',
    sources: sources.length > 0 ? sources : undefined,
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

export function buildForgeSystemPrompt(
  target: IdeTargetId,
  skills: DebugSkill[],
  features: StartupFeatureCheck[],
  memoryFacts: MemoryFact[]
): string {
  const spec = IDE_TARGET_SPECS[target];
  const relevantSkills = skills
    .filter((s) => s.board === spec.board || s.sourceType !== 'built-in')
    .slice(0, 6)
    .map((s) => `- ${s.title}: ${s.summary} (Safety: ${s.safetyGate})`)
    .join('\n');

  const confirmedCount = features.filter((f) => f.status === 'confirmed').length;
  const memSummary = memoryFacts
    .slice(0, 8)
    .map((m) => `- [${m.scope}] ${m.title}: ${m.detail}`)
    .join('\n');

  return [
    `You are the Custom Hardware IDE AI Feature Forge for ${spec.label}.`,
    `TARGET SPEC: ${spec.summary}`,
    `COMPILE CMD: ${spec.compileCmd}`,
    `DEPLOY CMD: ${spec.deployCmd}`,
    `BENCH STATE: ${confirmedCount}/${features.length} startup features confirmed.`,
    'MANDATORY HARDWARE CONSTRAINTS:',
    '- LPC1788 SD ELF: ONLY use symbols in the 91-symbol g_symtab (NO strtoul, memcmp, strdup, isxdigit, fputc; use fwrite for single chars; NEVER read 0x2008c110).',
    '- CY8CKIT-050B PSoC 5LP v2.2: bare-metal -nostdlib, I2C slave 0x58 (NOT 0x55), NEVER touch P0[2] or P0[4], J10/J11=3.3V before 67TB/Port D.',
    '- RingNet C50: nRF52832 + SX1262, SWD mailbox 0x20004000 (MAGIC 0x52464E54), clamp TX <= +14 dBm on J15-2.',
    '- CaptionCall 67TB: Debian 13 armhf 1024x600, ONLY /dev/i2c-1 (NEVER /dev/i2c-0), NEVER touch mmcblk0p3/mmcblk1p3 or saveenv, enforce Safe Mute (-20 dB / 121.5 dB SPL guard) and backlight <= 13.',
    '- ESP32-D RF Hub: power from J23 +5V >= 500 mA only, default Port 0 = 50ohm, Port 2 JFET whip RX-only.',
    '- Workbench UI / Kali Bridge: bind bridge strictly to 127.0.0.1, shell=False allowlisted args, no hardcoded API keys.',
    relevantSkills ? `LOADED DEBUG SKILLS:\n${relevantSkills}` : '',
    memSummary ? `PINNED HARDWARE MEMORY:\n${memSummary}` : '',
    `OUTPUT FORMAT: Return ONE complete, ready-to-compile \`\`\`${spec.language} code block followed by 2-3 concise build/test steps.`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
