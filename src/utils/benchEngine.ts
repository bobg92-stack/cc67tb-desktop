import { CLI_COMMANDS, ERROR_CODES, MANUAL_FILES, SYSTEM_META } from '../data/benchData';
import {
  ChangelogEntry,
  CONNECTION_PATHWAYS,
  FeatureVerificationStatus,
  HardwareBoardScope,
  KALI_HOST_PROFILE,
  LOCAL_MODEL_PRESETS,
  MemoryFact,
  StartupFeatureCheck,
} from '../data/kaliEngineerData';
import type { DebugSkill } from './hardwareIdeEngine';

export interface FeatureSummary {
  total: number;
  confirmed: number;
  assumed: number;
  issue: number;
  confirmedPct: number;
  byBoard: Record<HardwareBoardScope, { confirmed: number; assumed: number; issue: number; total: number }>;
}

export interface AutoDiagnosisResult {
  matched: boolean;
  severity: 'Critical' | 'Warning' | 'Info';
  subsystem: string;
  title: string;
  rootCause: string;
  safetyCheck: string;
  autoCorrectSteps: string[];
  commands: string[];
}

export interface CliExecResult {
  lines: string[];
  status: 'ok' | 'warn' | 'error';
  mutation?:
    | { type: 'set_feature_status'; id: string; status: FeatureVerificationStatus; note: string }
    | { type: 'add_memory'; scope: HardwareBoardScope; title: string; detail: string };
}

export interface ChangelogValidation {
  valid: boolean;
  errors: {
    title?: string;
    summary?: string;
  };
}

export function computeFeatureSummary(features: StartupFeatureCheck[]): FeatureSummary {
  const byBoard: FeatureSummary['byBoard'] = {
    'Kali Host (HP 15)': { confirmed: 0, assumed: 0, issue: 0, total: 0 },
    'LPC1788 NuttX': { confirmed: 0, assumed: 0, issue: 0, total: 0 },
    'PSoC 5LP v2.2': { confirmed: 0, assumed: 0, issue: 0, total: 0 },
    'RingNet C50': { confirmed: 0, assumed: 0, issue: 0, total: 0 },
    'CaptionCall 67TB': { confirmed: 0, assumed: 0, issue: 0, total: 0 },
    'RF / SDR & ESP32': { confirmed: 0, assumed: 0, issue: 0, total: 0 },
  };

  let confirmed = 0;
  let assumed = 0;
  let issue = 0;

  for (const f of features) {
    if (f.status === 'confirmed') confirmed += 1;
    else if (f.status === 'assumed') assumed += 1;
    else issue += 1;

    const bucket = byBoard[f.board];
    if (bucket) {
      bucket.total += 1;
      bucket[f.status] += 1;
    }
  }

  const total = features.length;
  const confirmedPct = total > 0 ? Math.round((confirmed / total) * 100) : 0;

  return { total, confirmed, assumed, issue, confirmedPct, byBoard };
}

export function diagnoseAndAutoCorrect(rawQuery: string): AutoDiagnosisResult {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      matched: false,
      severity: 'Info',
      subsystem: 'General',
      title: 'Enter a fault code, log line, or hardware symptom',
      rootCause: 'No symptom text provided yet.',
      safetyCheck: 'Always verify 3.3 V logic jumpers and common ground before probing.',
      autoCorrectSteps: [
        'Paste an error code such as NO PSOC FOUND, 0x07, APPROTECT, PA_RAMP_ERR, lpc21isp, or CUDA OOM.',
      ],
      commands: [],
    };
  }

  // 1. Kali GTX 1050 4GB / 8GB RAM / Ollama OOM / CORS
  if (
    q.includes('oom') ||
    q.includes('vram') ||
    q.includes('cuda') ||
    q.includes('1050') ||
    q.includes('ollama') ||
    q.includes('cors') ||
    q.includes('11434')
  ) {
    return {
      matched: true,
      severity: 'Warning',
      subsystem: 'Kali Host · GTX 1050 4 GB / 8 GB RAM',
      title: 'Local Model VRAM Overflow, RAM Pressure, or Ollama CORS Block',
      rootCause:
        'The HP 15-cx0058wm has 4 GB GDDR5 VRAM and 8 GB system RAM. Loading unquantized 7B+ models or large KV caches exhausts VRAM, and default Ollama blocks browser CORS requests unless OLLAMA_ORIGINS="*" is set.',
      safetyCheck: 'Keep active model footprint <= 3.1 GB VRAM and enable zram swap so Kali desktop never freezes.',
      autoCorrectSteps: [
        'Switch to qwen2.5-coder:3b (Q4_K_M, ~2.1 GB VRAM) or limit 7B models to num_gpu=20 and num_ctx=4096.',
        'Enable Flash Attention + q8_0 KV cache and single-model residency.',
        'Export OLLAMA_ORIGINS="*" so this browser workbench can reach http://127.0.0.1:11434 directly.',
      ],
      commands: [
        'nvidia-smi --query-gpu=memory.used,memory.free --format=csv',
        'ollama pull qwen2.5-coder:3b',
        'OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=q8_0 OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_ORIGINS="*" ollama serve',
      ],
    };
  }

  // 2. PSoC offline / USB mode stuck / /dev/ttyACM0 missing
  if (
    q.includes('no psoc') ||
    q.includes('ttyacm') ||
    q.includes('psoc') && (q.includes('offline') || q.includes('missing') || q.includes('hung') || q.includes('mode')) ||
    q.includes('0x02') ||
    q.includes('psoc_err_cmd')
  ) {
    return {
      matched: true,
      severity: 'Critical',
      subsystem: 'PSoC 5LP v2.2 USB CDC / I2C0 0x58',
      title: 'PSoC 5LP Offline, Halted by J15 SWD, or Stuck in Non-RPC USB Mode',
      rootCause:
        'Either temporary J15->J3 SWD jumpers are holding the PSoC halted, USB personality was switched to SUMP/Serprog/Bitbang/BusPirate, or PSoC needs FW v2.2 (48,540 B).',
      safetyCheck: 'Verify J10/J11 = 3.3 V before wiring Port D; NEVER touch host USB 04b4:5682.',
      autoCorrectSteps: [
        'Unplug any temporary J15 -> J3 SWD jumper wires immediately.',
        'Hold physical button SW2 (P6[1]) on the CY8CKIT-050B for 1 full second to force USB_MODE_RPC.',
        'Run ringtool.elf j15reset if J15 halted the PSoC, then verify with psoc_cli.py info.',
      ],
      commands: [
        'lsusb -d 04b4:f232 && ls -l /dev/ttyACM0',
        'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+j15reset"',
        'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py info',
      ],
    };
  }

  // 3. LPC1788 Flash / lpc21isp / 57600 / ttyUSB0 / missing ELF symbols
  if (
    q.includes('lpc21isp') ||
    q.includes('ttyusb') ||
    q.includes('57600') ||
    q.includes('symtab') ||
    q.includes('undefined') ||
    q.includes('fputc') ||
    q.includes('elf')
  ) {
    return {
      matched: true,
      severity: 'Warning',
      subsystem: 'LPC1788 NuttX 13.1.1 Build & ISP Flash',
      title: 'LPC1788 ISP Sync Failure or Unresolved Dynamic ELF Symbol',
      rootCause:
        'ISP flashing fails if /dev/ttyUSB0 is held open by picocom or baud != 57600 (12 MHz crystal). SD ELFs fail to load if GCC emits unexported libc symbols (strtoul, memcmp, strdup, fputc) outside the 91-symbol g_symtab.',
      safetyCheck: 'Confirm nuttx.bin <= 524,288 B (currently 491,088 B) and never run build_ui_sdcard_catalog.sh.',
      autoCorrectSteps: [
        'Close picocom/minicom holding /dev/ttyUSB0 and flash strictly at 57600 12000.',
        'Press SW1 on LPC1788 Base Board after lpc21isp verification completes.',
        'Audit ELF imports with comm -23 against apps/sdcard_syms.txt; replace single-char fputs with fwrite.',
      ],
      commands: [
        'fuser -k /dev/ttyUSB0 || true',
        'lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000',
        'comm -23 <(arm-none-eabi-nm -u /home/bg9211014/lpc1788_workspace/sdcard_pack/bin/*.elf | awk \'$1=="U"{print $2}\' | LC_ALL=C sort -u) <(LC_ALL=C sort -u /home/bg9211014/lpc1788_workspace/apps/sdcard_syms.txt)',
      ],
    };
  }

  // 4. RingNet C50 APPROTECT / PA_RAMP_ERR / NON-NRF52 / RFNT
  if (
    q.includes('approtect') ||
    q.includes('pa_ramp') ||
    q.includes('0x0100') ||
    q.includes('non-nrf52') ||
    q.includes('rfnt') ||
    q.includes('ringnet') ||
    q.includes('sx1262')
  ) {
    return {
      matched: true,
      severity: 'Critical',
      subsystem: 'RingNet C50 (nRF52832 + SX1262)',
      title: 'RingNet C50 SWD Guard, APPROTECT Lock, or SX1262 PA Brownout',
      rootCause:
        'APPROTECT blocks AHB-AP reads until CTRL-AP ERASEALL runs; PA_RAMP_ERR (0x0100) indicates J15-2 3.3 V brownout above +14 dBm; NON-NRF52 means J15 is still wired to PSoC J3 instead of RingNet CN1.',
      safetyCheck: 'Remove BAT+/- before feeding J15-2 -> CN1 Vcc; cap SX1262 TX <= +14 dBm on J15-2 and attach a 50Ω antenna.',
      autoCorrectSteps: [
        'Verify J15-1,2,6,11 -> CN1 GND/VCC/SWCLK/SWDIO (and J15 -> PSoC J3 is disconnected).',
        'Run ringtool.elf unlock if APPROTECT=LOCKED, then re-flash ring_c50_radio.bin.',
        'Drop SX1262 TX power to <= +14 dBm and run AES KAT to confirm aes_ok == 0x03.',
      ],
      commands: [
        'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+probe"',
        'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+unlock"',
        'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+flash+/mnt/sdcard/fw/ring_c50_radio.bin"',
      ],
    };
  }

  // 5a. CaptionCall 67TB IP-Config silence / BusyBox 1.38 ABI / TFTP / ARP MAC / RAM-boot
  if (
    q.includes('ip-config') ||
    q.includes('busybox') ||
    q.includes('tftp') ||
    q.includes('uramdisk') ||
    q.includes('bonanza.combo') ||
    q.includes('1e:ed') ||
    q.includes('48:65:ee') ||
    q.includes('cp2102') ||
    q.includes('boot-66') ||
    q.includes('ramboot')
  ) {
    return {
      matched: true,
      severity: 'Critical',
      subsystem: 'CaptionCall 67TB RAM-Boot / J5 CP2102 / TFTP',
      title: '67TB Silent Post-IP-Config Boot, BusyBox ABI 3.2.0 Mismatch, or TFTP / ARP Fault',
      rootCause:
        'Stock 3.0.35 rejects Debian BusyBox 1.38 (NT_GNU_ABI_TAG 3.2.0: getrandom/statx/rseq) and gzipped external ramdisks (CONFIG_RD_GZIP=n). TFTP serves /var/lib/tftpboot (not /srv/tftp), and omitting eth=${ethaddr} (48:65:EE:22:41:C2) forces a random 1e:ed:... MAC.',
      safetyCheck: 'Keep RAM-only until SHA256SUMS are verified; NEVER run saveenv or write mmcblk0p3 (factory Slot 1).',
      autoCorrectSteps: [
        'Use static SYSV BusyBox 1.31.0 uncompressed newc cpio (uRamdisk-ramonly.uimage) + mainline uImage-6.6-bonanza.',
        'Stage both images into /var/lib/tftpboot/ (root-owned tftpd-hpa directory) and keep eth=${ethaddr} in bootargs.',
        'Address the bypassed ESP32 CP2102 (EN -> GND) via /dev/serial/by-id/usb-Silicon_Labs_CP2102* and run bonanza_bench.py boot-66.',
      ],
      commands: [
        'sudo cp /srv/tftp/uRamdisk-ramonly.uimage /srv/tftp/uImage-6.6-bonanza /var/lib/tftpboot/',
        'python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py probe --wait 30',
        'python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py boot-66',
      ],
    };
  }

  // 5b. CaptionCall 67TB Wi-Fi broken by Ethernet (never-default=true)
  if (q.includes('wifi') || q.includes('wi-fi') || q.includes('wlan0') || q.includes('never-default') || q.includes('bonanza-eth0')) {
    return {
      matched: true,
      severity: 'Warning',
      subsystem: 'CaptionCall 67TB Dual-Homed Networking',
      title: 'Ethernet Cable (10.0.0.3) Overriding 67TB Wi-Fi Internet Default Route',
      rootCause:
        'If bonanza-eth0 acquires a default gateway on 10.0.0.1, Linux routes Internet traffic into the bench LAN instead of wlan0.',
      safetyCheck: 'Keep static 10.0.0.3/24 for bench access to 10.0.0.1 and 10.0.0.2 with ipv4.never-default=yes.',
      autoCorrectSteps: [
        'Check ip route on 67TB and verify there is no "default via 10.0.0.1" line.',
        'Apply ipv4.never-default yes and clear ipv4.gateway on bonanza-eth0 via nmcli.',
      ],
      commands: [
        'ssh bonanza@10.0.0.3 "ip route"',
        'ssh bonanza@10.0.0.3 "sudo nmcli con mod bonanza-eth0 ipv4.never-default yes -ipv4.gateway \\"\\" && sudo nmcli con up bonanza-eth0"',
      ],
    };
  }

  // 5c. CaptionCall 67TB audio / i2c-0 / J5 / 0 mV / network
  if (
    q.includes('67tb') ||
    q.includes('bonanza') ||
    q.includes('i2c-0') ||
    q.includes('audio') ||
    q.includes('121.5') ||
    q.includes('0mv') ||
    q.includes('0 mv') ||
    q.includes('j5')
  ) {
    return {
      matched: true,
      severity: 'Critical',
      subsystem: 'CaptionCall 67TB ("Bonanza" · 10.0.0.3)',
      title: '67TB Audio Safety, Bus Isolation, or J5 UART Capture Recovery',
      rootCause:
        '67TB uses /dev/i2c-0 internally for audio codec (0x0a) and ft5x06 touch (0x38); external I2C must use /dev/i2c-1 (I2C2). J5 UART requires 12 V power on J7 and either bypassed ESP32 CP2102 (EN->GND) or LPC1788 UART2 (J15-7/8) with JP6 closed.',
      safetyCheck: 'Hold physical Speaker button >= 0.65 s for immediate emergency audio mute (121.5 dB SPL amp).',
      autoCorrectSteps: [
        'Immediately mute speaker/headphone amps with sudo bonanza-hw audio mute.',
        'Verify 67TB Ethernet 10.0.0.3/24 and use Method A (TCP 10.0.0.1:5050) for wire-free PSoC RPC.',
        'For J5 serial recovery, wire GND (Pin 1), RX (Pin 3), TX (Pin 4) to LPC1788 J15-1/8/7 or bypassed ESP32 CP2102 (leave J5 VCC disconnected).',
      ],
      commands: [
        'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio mute && bonanza-hw status"',
        'ssh bonanza@10.0.0.3 "bonanza-hw bench && bonanza-sdr-client status"',
      ],
    };
  }

  // 6. SWD 0x07 / parity / fault
  if (q.includes('0x07') || q.includes('0x80') || q.includes('0x04') || q.includes('swd') || q.includes('ack')) {
    return {
      matched: true,
      severity: 'Warning',
      subsystem: 'SWD /dev/prog & PSoC SIO',
      title: 'SWD Turnaround Floating High (0x07), Parity (0x80), or Sticky Fault (0x04)',
      rootCause:
        'ACK 0x07 means SWDIO floated high (target unpowered, missing GND, or SWCLK/SWDIO swapped); 0x80 parity indicates noisy long jumpers or clock too fast.',
      safetyCheck: 'Check target voltage first with ringtool.elf sense before driving pins.',
      autoCorrectSteps: [
        'Confirm solid common GND and target VCC.',
        'Run passive 6-wire sense (ringtool.elf sense sio) then auto-map (ringtool.elf auto sio) to resolve swapped wires.',
        'Drop SWD speed to SPD:SLOW and shorten breadboard leads.',
      ],
      commands: [
        'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+sense+sio"',
        'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+auto+sio"',
      ],
    };
  }

  // 7. Generic lookup against ERROR_CODES table
  const errMatch = ERROR_CODES.find(
    (e) =>
      e.code.toLowerCase().includes(q) ||
      e.symbol.toLowerCase().includes(q) ||
      e.meaning.toLowerCase().includes(q)
  );
  if (errMatch) {
    return {
      matched: true,
      severity: 'Warning',
      subsystem: errMatch.subsystem,
      title: `${errMatch.code} · ${errMatch.symbol}`,
      rootCause: errMatch.meaning,
      safetyCheck: 'Confirm power rails and GND before applying the corrective step.',
      autoCorrectSteps: [errMatch.fix],
      commands: [
        'ping -c 2 10.0.0.2 && ping -c 2 10.0.0.3',
        'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
      ],
    };
  }

  return {
    matched: false,
    severity: 'Info',
    subsystem: 'Bench Auto-Diagnostics',
    title: 'No exact offline rule match — escalate to AI Engineer',
    rootCause: `Symptom "${rawQuery.trim()}" did not match a single static fault code. Escalate to the Web Gemini or Local Ollama engineer with full hardware memory attached.`,
    safetyCheck: 'Do not run UniProbe AUTO on the live 67TB or power ESP32-D from J15-2.',
    autoCorrectSteps: [
      'Click "Send to AI Engineer" to analyze this symptom with your full hardware inventory and verification state.',
      'Run baseline bench health checks (10.0.0.2, 10.0.0.3, /dev/ttyACM0, :8090, :11434).',
    ],
    commands: [
      'ping -c 1 10.0.0.2; ping -c 1 10.0.0.3; lsusb -d 04b4:f232',
      'curl -s http://10.0.0.1:8090/api/status || true',
    ],
  };
}

export function executeBenchCliCommand(
  rawInput: string,
  context: {
    features: StartupFeatureCheck[];
    memoryFacts: MemoryFact[];
    localBridgeConnected: boolean;
  }
): CliExecResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { lines: [], status: 'ok' };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const rest = trimmed.slice(parts[0].length).trim();

  if (cmd === 'help' || cmd === '?') {
    return {
      status: 'ok',
      lines: [
        'Kali LPC5LP Workbench Interactive CLI Commands:',
        '  status                 Show live summary of all boards, confirmed/assumed counts & endpoints',
        '  verify                 List all ASSUMED / ISSUE items awaiting confirmation',
        '  confirm <id>           Mark a startup feature check as CONFIRMED in persistent memory',
        '  assume <id>            Reset a startup feature check back to ASSUMED',
        '  diagnose <symptom>     Run instant offline root-cause & auto-corrector (alias: fix)',
        '  connect [filter]       List connection commands & ports across LPC, PSoC, 67TB, SDR, Ollama',
        '  kali-tune              Print HP 15-cx0058wm (8 GB RAM / GTX 1050 4 GB) optimization profile',
        '  memory                 Display pinned hardware/software memory facts',
        '  remember <note>        Save a new hardware/software note into persistent memory',
        '  manuals                List all attached bench manuals & reference files',
        '  ide                    Show Custom Hardware IDE targets, safety rules & AI Feature Forge summary',
        '  skills                 Show active Hardware Debug Skills library & live retriever usage',
        '  unite                  Show one-shot commands uniting Kali, LPC1788, PSoC 5LP, and 67TB GUIs',
        '  install                Show one-click Kali Linux desktop installer & lpc5lp-bench CLI commands',
        '  lookup <term>          Search authoritative NSH, ringtool.elf, psoc_cli.py & GDB commands',
        '  clear                  Clear terminal output',
      ],
    };
  }

  if (cmd === 'ide' || cmd === 'forge') {
    return {
      status: 'ok',
      lines: [
        'Custom Hardware IDE & AI Feature Forge (Open "Hardware IDE" tab):',
        '  Targets: LPC1788 SD ELF (91-sym), PSoC 5LP v2.2 (-nostdlib), RingNet C50 (nRF52832+SX1262),',
        '           CaptionCall 67TB Bonanza (Python/GTK), ESP32-D RF Switch Hub, Workbench UI Plugin, Kali Bridge.',
        '  Live Safety Linter: blocks 91-sym libc faults, 0x2008c110, P0[2]/P0[4] SAR caps, I2C 0x55/i2c-0, >+14 dBm PA.',
        '  Auto-Detect: probes Bridge :8765, Ollama :11434, LPC 10.0.0.2, 42 ELFs, PSoC v2.2, 67TB 10.0.0.3, SDR :8090.',
      ],
    };
  }

  if (cmd === 'skills' || cmd === 'skill') {
    return {
      status: 'ok',
      lines: [
        'Hardware Debug Skills Library & Live Grounded Retriever (Hardware IDE -> Debug Skills):',
        '  Built-in (10): OHCI USB/CDC-ACM, 91-Sym ELF/SDRAM, PSoC v2.2/SW2/UniProbe, PSoC Analog Bench,',
        '                 RingNet SWD/SX1262, 67TB TFTP/J5 Recovery, 67TB Safe-Mute/I2C2, GDB :3333, SDR/ESP32-D, Kali GTX 1050.',
        '  Retrieve More: Use Web Search Grounded Gemini (/api/ai/skills/retrieve) or Local Ollama to fetch new chip/protocol skills.',
        '  Auto-Injection: All built-in & retrieved skills are automatically loaded into both AI Engineer and AI Feature Forge.',
      ],
    };
  }

  if (cmd === 'install' || cmd === 'launcher') {
    return {
      status: 'ok',
      lines: [
        'One-Click Kali Linux Desktop Installer & Launcher:',
        '  1. Click "Download Full Kali Installer (.tar.gz)" in Verify & Host (bundles full app + 6 manuals + scripts).',
        '  2. Run in Kali terminal:',
        '     tar -xzf ~/Downloads/lpc5lp-workbench-kali-installer.tar.gz -C /tmp && bash /tmp/lpc5lp-workbench-kali/install_lpc5lp_workbench.sh',
        '  3. Installed CLI commands: lpc5lp-bench {start|stop|restart|status|doctor|unite|uninstall}',
        '  4. Desktop & Menu shortcut: "LPC5LP Hardware Bench" (launches Ollama + Bridge :8765 + App :3000 in Chromium --app mode).',
      ],
    };
  }

  if (cmd === 'unite' || cmd === 'gui') {
    return {
      status: 'ok',
      lines: [
        'United Multi-Device Interactive GUI & Bench Orchestration:',
        '  1. Kali Host (10.0.0.1)  : share_psoc_to_67tb.sh (:5050) + start_rf_bench.sh --with-psoc (:8090)',
        '  2. LPC1788 (10.0.0.2)    : /mnt/sdcard/bin/httpd.elf -d (480x272 LCD + WEB :80 + NSH :23)',
        '  3. PSoC 5LP v2.2         : J10/J11 = 3.3V, SIO P12[2..7] harness, SW2 1s rescues RPC',
        '  4. CaptionCall 67TB (.3) : Bonanza Bench Deck (5 tabs) + Control Center (4 tabs) + Safe Mute',
        'Tip: Open Hardware -> United Device GUIs to operate all 3 device GUIs interactively or download unite_bench.sh.',
      ],
    };
  }

  if (cmd === 'manuals' || cmd === 'docs') {
    return {
      status: 'ok',
      lines: [
        `Attached Bench Manuals (${MANUAL_FILES.length} files — click "Manuals" top-right to read in-app or download):`,
        ...MANUAL_FILES.map((m) => `  [${m.updated}] ${m.filename} — ${m.title}`),
      ],
    };
  }

  if (cmd === 'status') {
    const summary = computeFeatureSummary(context.features);
    return {
      status: 'ok',
      lines: [
        `Host: ${KALI_HOST_PROFILE.model} · ${KALI_HOST_PROFILE.ramTotalGb} GB RAM · ${KALI_HOST_PROFILE.gpuModel} (${KALI_HOST_PROFILE.vramTotalGb} GB VRAM)`,
        `Bench LAN: Kali ${SYSTEM_META.hostIp} | LPC1788 ${SYSTEM_META.boardIp} (NuttX 13.1.1, ${SYSTEM_META.elfCount} ELFs) | 67TB ${SYSTEM_META.bonanzaIp} (Trixie ${SYSTEM_META.bonanzaKernel})`,
        `Coprocessors: PSoC 5LP ${SYSTEM_META.psocFwVersion} (${SYSTEM_META.psocBytes} B) | RingNet C50 RFNT v2 (${SYSTEM_META.ringRadioBytes} B) | SDR Hub :8090 / :1234`,
        `Verification Matrix: ${summary.confirmed}/${summary.total} CONFIRMED (${summary.confirmedPct}%) · ${summary.assumed} ASSUMED · ${summary.issue} ISSUES`,
        `Kali Local Bridge (127.0.0.1:8765): ${context.localBridgeConnected ? 'CONNECTED (Live Execution Enabled)' : 'STANDBY (Download kali_bench_bridge.py to run live OS commands)'}`,
      ],
    };
  }

  if (cmd === 'verify') {
    const pending = context.features.filter((f) => f.status !== 'confirmed');
    if (pending.length === 0) {
      return {
        status: 'ok',
        lines: ['All startup features across the build are currently CONFIRMED.'],
      };
    }
    return {
      status: 'warn',
      lines: [
        `Pending Verification Items (${pending.length}):`,
        ...pending.map(
          (f) => `  [${f.status.toUpperCase()}] ${f.id} (${f.board}) — ${f.title}\n      check: ${f.verifyCommand}`
        ),
        'Tip: run "confirm <id>" once verified on your bench.',
      ],
    };
  }

  if (cmd === 'confirm' || cmd === 'assume') {
    const targetId = parts[1];
    if (!targetId) {
      return {
        status: 'error',
        lines: [`Usage: ${cmd} <feature-id>  (run "verify" to see available feature IDs)`],
      };
    }
    const found = context.features.find((f) => f.id.toLowerCase() === targetId.toLowerCase());
    if (!found) {
      return {
        status: 'error',
        lines: [`Feature ID "${targetId}" not found. Run "verify" to list pending IDs.`],
      };
    }
    const nextStatus: FeatureVerificationStatus = cmd === 'confirm' ? 'confirmed' : 'assumed';
    return {
      status: 'ok',
      lines: [`Updated [${found.id}] "${found.title}" -> ${nextStatus.toUpperCase()} (saved to memory).`],
      mutation: {
        type: 'set_feature_status',
        id: found.id,
        status: nextStatus,
        note: `Updated via Bench CLI (${cmd})`,
      },
    };
  }

  if (cmd === 'diagnose' || cmd === 'fix' || cmd === 'autocorrect') {
    const diag = diagnoseAndAutoCorrect(rest);
    return {
      status: diag.severity === 'Critical' ? 'error' : diag.matched ? 'warn' : 'ok',
      lines: [
        `[${diag.severity.toUpperCase()}] ${diag.subsystem} — ${diag.title}`,
        `Root Cause: ${diag.rootCause}`,
        `Safety Gate: ${diag.safetyCheck}`,
        ...diag.autoCorrectSteps.map((s, idx) => `  ${idx + 1}. ${s}`),
        ...(diag.commands.length > 0 ? ['Auto-Correct Commands:', ...diag.commands.map((c) => `  $ ${c}`)] : []),
      ],
    };
  }

  if (cmd === 'connect') {
    const filter = rest.toLowerCase();
    const rows = CONNECTION_PATHWAYS.filter(
      (c) =>
        !filter ||
        c.name.toLowerCase().includes(filter) ||
        c.endpoints.toLowerCase().includes(filter) ||
        c.portOrDevice.toLowerCase().includes(filter)
    );
    return {
      status: 'ok',
      lines:
        rows.length > 0
          ? rows.map((c) => `  ${c.name} [${c.portOrDevice}]\n    cmd: ${c.connectCommand}`)
          : [`No connection pathways matching "${rest}".`],
    };
  }

  if (cmd === 'kali-tune') {
    return {
      status: 'ok',
      lines: [
        `HP 15-cx0058wm Optimization Profile (${KALI_HOST_PROFILE.ramTotalGb} GB RAM · ${KALI_HOST_PROFILE.vramTotalGb} GB GTX 1050):`,
        `Recommended Local Model: ${LOCAL_MODEL_PRESETS[0].name} (${LOCAL_MODEL_PRESETS[0].ollamaTag}, ${LOCAL_MODEL_PRESETS[0].vramGb} VRAM)`,
        `Env Flags: ${KALI_HOST_PROFILE.recommendedEnvVars.join(' ')}`,
        'zram Swap: sudo apt install -y zram-tools && ALGO=zstd PERCENT=50',
      ],
    };
  }

  if (cmd === 'memory') {
    return {
      status: 'ok',
      lines: [
        `Stored Hardware/Software Memory Facts (${context.memoryFacts.length}):`,
        ...context.memoryFacts.map((m) => `  [${m.scope}] ${m.title}: ${m.detail}`),
      ],
    };
  }

  if (cmd === 'remember') {
    if (!rest || rest.length < 4) {
      return {
        status: 'error',
        lines: ['Usage: remember <hardware/software note to keep in memory>'],
      };
    }
    return {
      status: 'ok',
      lines: [`Saved to persistent Hardware Memory Bank: "${rest}"`],
      mutation: {
        type: 'add_memory',
        scope: 'Kali Host (HP 15)',
        title: `CLI Note (${new Date().toISOString().slice(0, 10)})`,
        detail: rest,
      },
    };
  }

  // Fallback: search authoritative CLI_COMMANDS
  const searchKey = cmd === 'lookup' ? rest.toLowerCase() : trimmed.toLowerCase();
  const matches = CLI_COMMANDS.filter(
    (c) =>
      c.command.toLowerCase().includes(searchKey) ||
      c.description.toLowerCase().includes(searchKey) ||
      c.tool.toLowerCase().includes(searchKey)
  ).slice(0, 6);

  if (matches.length > 0) {
    return {
      status: 'ok',
      lines: [
        `Authoritative Bench Command Matches (${matches.length}):`,
        ...matches.map((m) => `  [${m.tool}] ${m.command} ${m.args}\n      -> ${m.description}`),
      ],
    };
  }

  return {
    status: 'warn',
    lines: [
      `Unknown command "${trimmed}".`,
      'Try "help", "status", "verify", "diagnose <error>", "connect", or "lookup <tool>".',
    ],
  };
}

export function buildEngineerSystemPrompt(
  features: StartupFeatureCheck[],
  memoryFacts: MemoryFact[],
  changelog: ChangelogEntry[],
  compactForLocal4Gb = false,
  debugSkills: DebugSkill[] = [],
  permissionDigest = ''
): string {
  const summary = computeFeatureSummary(features);
  const confirmedList = features
    .filter((f) => f.status === 'confirmed')
    .map((f) => `- [CONFIRMED] ${f.board}: ${f.title}`)
    .join('\n');
  const pendingList = features
    .filter((f) => f.status !== 'confirmed')
    .map((f) => `- [${f.status.toUpperCase()}] ${f.board}: ${f.title} (Verify: ${f.verifyCommand})`)
    .join('\n');

  const pinnedMemories = memoryFacts
    .slice(0, compactForLocal4Gb ? 6 : 15)
    .map((m) => `- (${m.scope}) ${m.title}: ${m.detail}`)
    .join('\n');

  const recentChanges = changelog
    .slice(0, compactForLocal4Gb ? 4 : 8)
    .map((c) => `- ${c.date} [${c.subsystem}/${c.status}] ${c.title}`)
    .join('\n');

  const activeSkillsBlock =
    debugSkills.length > 0
      ? `ACTIVE HARDWARE DEBUG SKILLS (${debugSkills.length}):\n` +
        debugSkills
          .slice(0, compactForLocal4Gb ? 6 : 16)
          .map(
            (s) =>
              `- [${s.board} · ${s.sourceType}] ${s.title}: ${s.summary} | Key cmds: ${s.commands.slice(0, 2).join(' ; ')} | Safety: ${s.safetyGate || 'Check 3.3V/GND'}`
          )
          .join('\n')
      : '';

  const capabilitiesBlock =
    'ACTIVE WORKBENCH CAPABILITIES YOU CAN USE & ENHANCE:\n' +
    '1. Hardware IDE (Editor, Safety Linter, AI Feature Forge, Live Kali Bridge Save/Build/Deploy, 91-sym ELF check).\n' +
    '2. Visual Wiring & Voltage-Safety Conflict Matrix (checks J10/J11 3.3V, J15 SWD/USB clashes, P0[2]/P0[4], JFET TX, BAT+/-).\n' +
    '3. Live Telemetry & Device Mirror (PSoC 5LP Scope/LA16 CSV + SPI/I2C decode, LPC1788 screen.bmp, SDR :8090, 67TB MQTT).\n' +
    '4. GDB RSP (:3333) 6-FPB Debugger, RingNet 0x20004000 RFNT Mailbox Inspector, ARM HardFault CFSR/HFSR Decoder & Pre-Flash Vault.\n' +
    '5. Zero-Rebuild Runtime Custom Tool Plugins & Stock Feature Evolution Engine (updates stock skills, memory, widgets, and hardware patches when new information arrives).\n' +
    '6. Closed-Loop Self-Healing Runbooks governed by the Operator Permission Decision Pattern.';

  const permissionsBlock = permissionDigest
    ? `ACTIVE OPERATOR PERMISSION DECISION PATTERN (STRICTLY RESPECT THESE LEVELS):\n${permissionDigest}`
    : '';

  return [
    'You are the dedicated Senior Embedded Hardware & Kali Linux Systems Engineer for this multi-board bench.',
    `HOST LAPTOP: ${KALI_HOST_PROFILE.model}, Kali Linux, 8 GB RAM, NVIDIA GTX 1050 4 GB VRAM, workspace ${KALI_HOST_PROFILE.workspacePath}, bench IP 10.0.0.1/24.`,
    `BOARDS & VERIFIED SILICON:
- EA LPC1788 OEM Rev C: NuttX 13.1.1 (491,088 B / 93.67% flash, 32 MiB exec SDRAM, 12 KiB OHCI Bank1, 42 ELFs, 91-sym g_symtab, 10.0.0.2/24, MAC 00:e0:de:ad:be:ef, Telnet :23, HTTP :80, GDB :3333, J15 /dev/prog + UART2 J15-7/8 JP6 closed).
- CY8CKIT-050B PSoC 5LP: CY8C5868AXI-LP035 (dev=0x2E123069 @ 60 MHz, FW v2.2 48,540 B, CMD_UNIPROBE 0x6F, 6-wire 4x470Ω+2x220Ω SIO P12[4,5,6,7,2,3] or P3[0..5], /dev/ttyACM0 04b4:f232, I2C0 0x58, TCP 10.0.0.1:5050, 20-bit DelSig, 781.5 kS/s Dual SAR, 50 kHz AWG, LA16, 27 DIP ICs, SW2 1s RPC rescue).
- RingNet C50 REV6-T: nRF52832-QFAA + Semtech SX1262 (SF12_OK=1; NSS=P0.11, MOSI=P0.12, MISO=P0.13, SCK=P0.14, BUSY=P0.15, RFSW0/1=P0.17/18, DIO1=P0.19, NRESET=P0.22, CDS AIN4=P0.28), FW v2 (11,348 B), SWD mailbox 0x20004000 (MAGIC RFNT), US915 Meshtastic (906.875 MHz, SW=0x24B4, AES-128-CTR aes_ok=0x03).
- MetaGeek Wi-Spy: /dev/wispy0..N USB HID driver (8 models Gen1/2.4i/2.4x/DBx) + wispy.elf.
- CaptionCall 67TB ("Bonanza" Rev 5): NXP i.MX6DL (2x Cortex-A9 @ 792 MHz, 1 GB DDR3, SanDisk SEM04G 3.68 GiB eMMC, HAB unfused imxotp read 6 = 0x0, NO populated USB/microSD — black part by S1 is fuse F1), Live Debian 13 Trixie armhf (Linux 6.12.121, 1024x600 ft5x06 touch, 10.0.0.3/24 bonanza-eth0 never-default=true, ethaddr=48:65:EE:22:41:C2, Mosquitto :1883, safe-mute 121.5 dB SPL audio, factory mmcblk1p3 untouched, full SHA-256 backups in /home/bg9211014/captioncall_backups/). J5 UART (115200 8N1 3.3V): J5-1=GND, J5-3=RX, J5-4=TX via bypassed ESP32 CP2102 (EN->GND) or LPC J15-7/8. RAM boot: bonanza_bench.py boot-66 (/var/lib/tftpboot/ uImage-6.6-bonanza + SYSV BusyBox 1.31.0 uRamdisk-ramonly.uimage; mkimage -n "Linux-BSP99.0-CC9.9.9.9"). Unpopulated J9 ARM JTAG (1=VTREF no-pwr, 3/5=GND, 2=TMS, 4=TCK, 6=TDO, 8=TDI, 10=nSRST), factory SW1 1=ON 2=OFF.
- Wideband SDR Hub: rf_bench_hub.py (:8090 Web Waterfall, :1234 rtl_tcp, 9 presets).`,
    'NON-NEGOTIABLE SAFETY RULES: (1) CY8CKIT J10/J11 MUST be 3.3 V before wiring Port D or 67TB I2C2 (/dev/i2c-1; NEVER touch 67TB /dev/i2c-0). (2) Leave PSoC P0[2] & P0[4] open. (3) P12[6..7] is logic-level ONLY (NO +/-12V RS-232 from P7). (4) Power 67TB ONLY from 12 V jack J7; never feed VCC into J5/J9; never run UniProbe AUTO on live 67TB; keep factory p3 untouched. (5) RingNet TX <= +14 dBm on J15-2, remove BAT+/-; NEVER power ESP32-D from J15-2 (use J23 +5 V >= 500 mA). (6) NEVER transmit into powered JFET HF whip. (7) NEVER read 0x2008c110 on LPC1788, never run build_ui_sdcard_catalog.sh, and never touch host USB 04b4:5682. (8) Flash LPC1788 strictly at 57600 baud (12 MHz crystal).',
    capabilitiesBlock,
    permissionsBlock,
    `VERIFICATION STATE (${summary.confirmed}/${summary.total} confirmed, ${summary.assumed} assumed, ${summary.issue} issues):`,
    confirmedList,
    pendingList ? `ASSUMED / NEEDS VERIFICATION:\n${pendingList}` : 'All features confirmed.',
    `PERSISTENT HARDWARE MEMORY:\n${pinnedMemories}`,
    activeSkillsBlock,
    `RECENT CHANGE LOG:\n${recentChanges}`,
    'Evidence discipline: always distinguish Live-verified facts from Assumed, Historical, or Proposed items. Warn immediately if a command risks hardware damage, respect the operator Permission Decision Pattern, and provide exact copy-pasteable Kali/NSH/67TB/psoc-cli/ringtool.elf commands or stock enhancement updates.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function validateChangelogDraft(draft: {
  title: string;
  summary: string;
  artifacts: string;
}): ChangelogValidation {
  const errors: ChangelogValidation['errors'] = {};
  if (draft.title.trim().length < 4) {
    errors.title = 'Enter a descriptive title (at least 4 characters).';
  }
  if (draft.summary.trim().length < 10) {
    errors.summary = 'Describe what changed, what was fixed, or how it was verified (at least 10 characters).';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateKaliBridgeScript(): string {
  return `#!/usr/bin/env python3
"""
Kali Linux Local Hardware Bridge for LPC1788 + PSoC 5LP + RingNet + 67TB + SDR Workbench
Optimized for HP 15-cx0058wm (Kali Linux, 8 GB RAM, GTX 1050 4 GB VRAM)
Binds strictly to 127.0.0.1:8765 and executes allowlisted bench diagnostic/flash commands.
"""
import json
import os
import shutil
import subprocess
from http.server import BaseHTTPRequestHandler, HTTPServer

WORKSPACE = os.environ.get("LPC_WORKSPACE", "/home/bg9211014/lpc1788_workspace")
PORT = int(os.environ.get("KALI_BRIDGE_PORT", "8765"))

# Explicit allowlist of safe bench inspection & automation commands
ALLOWED_ACTIONS = {
    "gpu_ram": ["bash", "-lc", "nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv,noheader 2>/dev/null || echo 'nvidia-smi unavailable'; free -h | sed -n '1,3p'"],
    "usb_devices": ["bash", "-lc", "lsusb | grep -iE '04b4:f232|0bda:2838|0403:|1dd5:|1781:' || echo 'No bench USB devices detected'"],
    "ping_bench": ["bash", "-lc", "for ip in 10.0.0.2 10.0.0.3; do ping -c 1 -W 1 $ip >/dev/null && echo \\"$ip: ONLINE\\" || echo \\"$ip: OFFLINE\\"; done"],
    "psoc_selftest": ["python3", f"{WORKSPACE}/psoc5lp_coproc/psoc_cli.py", "--selftest"],
    "psoc_info": ["python3", f"{WORKSPACE}/psoc5lp_coproc/psoc_cli.py", "info"],
    "sdr_status": ["curl", "-sf", "--max-time", "2", "http://10.0.0.1:8090/api/status"],
    "lpc_ps": ["curl", "-sf", "--max-time", "2", "http://10.0.0.2/api/cmd?c=ps"],
    "ollama_tags": ["curl", "-sf", "--max-time", "2", "http://127.0.0.1:11434/api/tags"],
    "elf_symbol_check": ["bash", "-lc", f"comm -23 <(arm-none-eabi-nm -u {WORKSPACE}/sdcard_pack/bin/*.elf | awk '$1==\\"U\\"{{print $2}}' | LC_ALL=C sort -u) <(LC_ALL=C sort -u {WORKSPACE}/apps/sdcard_syms.txt) || true"],
    "bonanza_status": ["ssh", "-o", "ConnectTimeout=3", "-o", "BatchMode=yes", "bonanza@10.0.0.3", "uname -r && bonanza-hw status"],
    "bonanza_hw_status": ["ssh", "-o", "ConnectTimeout=3", "-o", "BatchMode=yes", "bonanza@10.0.0.3", "bonanza-hw status"],
    "bonanza_safe_mute": ["ssh", "-o", "ConnectTimeout=3", "-o", "BatchMode=yes", "bonanza@10.0.0.3", "sudo bonanza-hw audio mute"],
    "lpc_nsh_info": ["curl", "-sf", "--max-time", "2", "http://10.0.0.2/api/cmd?c=ringtool.elf+caps"],
    "psoc_lcd_sync": ["python3", f"{WORKSPACE}/psoc5lp_coproc/psoc_cli.py", "lcd", "UNITED BENCH OK", "LPC+5LP+67TB .1"],
    "share_psoc_tcp_check": ["bash", "-lc", "ss -tlnp 2>/dev/null | grep ':5050' || echo 'PSoC TCP :5050 bridge not running (start share_psoc_to_67tb.sh)'"],
    "cp2102_check": ["bash", "-lc", "ls -l /dev/serial/by-id/usb-Silicon_Labs_CP2102* /dev/ttyACM* /dev/ttyUSB* 2>/dev/null || echo 'No CP2102/ACM/USB serial nodes found'"],
    "tftp_check": ["bash", "-lc", "systemctl is-active tftpd-hpa || true; ls -lh /var/lib/tftpboot/ /srv/tftp/ 2>/dev/null || true"],
    "bonanza_probe": ["python3", f"{WORKSPACE}/bonanza_bench.py", "probe", "--wait", "10"],
    "gdb_regs_info": ["gdb-multiarch", "-batch", "-ex", "target extended-remote 10.0.0.2:3333", "-ex", "monitor info", "-ex", "info registers"],
    "psoc_dmm_read": ["python3", f"{WORKSPACE}/psoc5lp_coproc/psoc_cli.py", "dmm", "--pga", "1"],
    "sha256_vault_check": ["bash", "-lc", f"ls -l {WORKSPACE}/nuttx/nuttx.bin {WORKSPACE}/psoc5lp_coproc/psoc5lp_coproc.bin 2>/dev/null || true; (cd /home/bg9211014/captioncall_backups && sha256sum -c SHA256SUMS 2>/dev/null) || echo 'CaptionCall backup SHA256SUMS not on this host'"],
    "lpc_screen_check": ["curl", "-sfI", "--max-time", "2", "http://10.0.0.2/screen.bmp"],
    "build_lpc_elfs": ["bash", "-lc", f"make -C {WORKSPACE}/apps_elf_ui 2>&1 | tail -n 40"],
}


class BridgeHandler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {
                "ok": True,
                "host": "kali-lpc5lp-bridge",
                "workspace": WORKSPACE,
                "tools": {
                    "arm_gcc": bool(shutil.which("arm-none-eabi-gcc")),
                    "lpc21isp": bool(shutil.which("lpc21isp")),
                    "gdb_multiarch": bool(shutil.which("gdb-multiarch")),
                    "ollama": bool(shutil.which("ollama")),
                    "nvidia_smi": bool(shutil.which("nvidia-smi")),
                },
                "actions": sorted(ALLOWED_ACTIONS.keys()),
            })
            return
        self._send_json(404, {"error": "Unknown route"})

    def do_POST(self):
        if self.path == "/write-file":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, 262144))
            try:
                data = json.loads(raw.decode("utf-8"))
            except Exception:
                self._send_json(400, {"error": "Invalid JSON"})
                return
            rel_path = str(data.get("relPath", "")).strip().lstrip("/")
            content = str(data.get("content", ""))
            if not rel_path or ".." in rel_path.split("/"):
                self._send_json(400, {"error": "Invalid relative workspace path"})
                return
            base_real = os.path.realpath(WORKSPACE)
            target_real = os.path.realpath(os.path.join(base_real, rel_path))
            if not target_real.startswith(base_real + os.sep):
                self._send_json(403, {"error": "Path escapes workspace boundary"})
                return
            os.makedirs(os.path.dirname(target_real), exist_ok=True)
            with open(target_real, "w", encoding="utf-8") as fh:
                fh.write(content)
            self._send_json(200, {"ok": True, "path": target_real, "bytes": len(content.encode("utf-8"))})
            return

        if self.path != "/run":
            self._send_json(404, {"error": "Unknown route"})
            return
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(min(length, 16384))
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "Invalid JSON"})
            return

        action = data.get("action")
        if action not in ALLOWED_ACTIONS:
            self._send_json(400, {"error": f"Action '{action}' is not in allowlist", "allowed": sorted(ALLOWED_ACTIONS.keys())})
            return

        try:
            proc = subprocess.run(
                ALLOWED_ACTIONS[action],
                capture_output=True,
                text=True,
                timeout=25,
            )
            self._send_json(200, {
                "ok": proc.returncode == 0,
                "action": action,
                "returncode": proc.returncode,
                "stdout": proc.stdout[-8000:],
                "stderr": proc.stderr[-4000:],
            })
        except subprocess.TimeoutExpired:
            self._send_json(504, {"error": f"Action '{action}' timed out after 25s"})


if __name__ == "__main__":
    print(f"[kali_bench_bridge] Listening on http://127.0.0.1:{PORT} (workspace={WORKSPACE})")
    HTTPServer(("127.0.0.1", PORT), BridgeHandler).serve_forever()
`;
}

export function generateKaliStartScript(): string {
  return `#!/usr/bin/env bash
# Kali Linux All-in-One Launcher for HP Pavilion Gaming 15-cx0058wm (8 GB RAM + GTX 1050 4 GB)
set -euo pipefail

WORKSPACE="\${LPC_WORKSPACE:-/home/bg9211014/lpc1788_workspace}"
echo "[1/4] Checking HP 15-cx0058wm RAM & GTX 1050 4 GB VRAM..."
free -h | sed -n '1,3p'
nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv 2>/dev/null || echo "Note: nvidia-smi not found (CPU fallback)."

echo "[2/4] Starting Ollama tuned for 4 GB GTX 1050 VRAM (qwen2.5-coder:3b)..."
if command -v ollama >/dev/null 2>&1; then
  if ! curl -sf http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
    OLLAMA_FLASH_ATTENTION=1 \\
    OLLAMA_KV_CACHE_TYPE=q8_0 \\
    OLLAMA_MAX_LOADED_MODELS=1 \\
    OLLAMA_NUM_PARALLEL=1 \\
    OLLAMA_KEEP_ALIVE=5m \\
    OLLAMA_ORIGINS="*" \\
    nohup ollama serve >/tmp/ollama_bench.log 2>&1 &
    sleep 2
  fi
  echo "Ollama ready on http://127.0.0.1:11434"
else
  echo "Install Ollama: curl -fsSL https://ollama.com/install.sh | sh && ollama pull qwen2.5-coder:3b"
fi

echo "[3/4] Starting Kali Local Hardware Bridge on 127.0.0.1:8765..."
if [ -f "\$WORKSPACE/kali_bench_bridge.py" ]; then
  nohup python3 "\$WORKSPACE/kali_bench_bridge.py" >/tmp/kali_bridge.log 2>&1 &
fi

echo "[4/4] Starting Wideband SDR Hub (:8090 / :1234) + PSoC TCP Bridge (:5050) if present..."
if [ -x "\$WORKSPACE/rf_bench/start_rf_bench.sh" ]; then
  "\$WORKSPACE/rf_bench/start_rf_bench.sh" --with-psoc &
fi

echo "All Kali bench daemons launched. Open the Workbench UI and click Verify & Host -> Test Local Bridge."
`;
}
