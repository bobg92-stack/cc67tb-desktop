export interface BuildArtifact {
  id: string;
  name: string;
  platform: string;
  version: string;
  workspacePath: string;
  stagedPath: string;
  sizeBytes: number;
  sections: string;
  budgetPct?: string;
  capabilities: string;
  verifiedDate: string;
}

export interface ElfApp {
  binary: string;
  tile: string;
  category: 'HW' | 'SYS' | 'FUN';
  sizeBytes: number;
  summary: string;
  hardware: string;
  isCliOnly?: boolean;
  isLauncher?: boolean;
}

export interface J15Pin {
  pin: number;
  net: string;
  resistor: string;
  gpio: string;
  role: string;
  dockRole?: string;
  caution?: string;
}

export interface I2cDevice {
  address: string;
  device: string;
  app: string;
  notes: string;
}

export interface WispyModel {
  vidPid: string;
  constant: string;
  generation: string;
}

export interface CliCommand {
  tool: 'NSH' | 'ringtool' | 'proglab' | 'psoc_cli' | 'usb_modes' | 'gdb_http';
  command: string;
  args: string;
  description: string;
}

export interface ErrorEntry {
  subsystem: 'PSoC RPC' | 'SWD /dev/prog' | 'RingNet C50' | 'PROG / PSOC UI' | 'GDB / HTTP / Wi-Spy';
  code: string;
  symbol: string;
  meaning: string;
  fix: string;
}

export interface SafetyRule {
  id: number;
  title: string;
  detail: string;
  severity: 'Critical' | 'Caution';
}

export interface RunbookBlock {
  id: string;
  title: string;
  subtitle: string;
  command: string;
  note?: string;
}

export interface OperatorRecipe {
  id: number;
  title: string;
  summary: string;
  steps: string[];
}

export const SYSTEM_META = {
  workspace: '/home/bg9211014/lpc1788_workspace',
  lastUpdated: '2026-12-12',
  hostIp: '10.0.0.1',
  boardIp: '10.0.0.2/24',
  bonanzaIp: '10.0.0.3/24',
  bonanzaOs: 'Debian 13 (Trixie armhf)',
  bonanzaKernel: '6.12.121',
  boardMac: '00:e0:de:ad:be:ef',
  kernelBytes: 491088,
  flashTotalBytes: 524288,
  sdramFreeMb: 32.2,
  symtabCount: 91,
  elfCount: 42,
  elfTotalBytes: 446908,
  psocFwVersion: 'v2.2',
  psocBytes: 48540,
  psocVddaMv: 5019,
  ringRadioBytes: 11348,
  ringScoutBytes: 3308,
  ringNodeId: '4E5E3596',
  ringDevId: 'D3E9DE5F4E5E3596',
};

export const MANUAL_FILES = [
  {
    id: '67tb-psoc5lp-human-guide',
    title: 'CaptionCall 67TB & PSoC 5LP Plain-English User Guide',
    filename: '67TB_AND_PSOC5LP_HUMAN_USER_GUIDE.md',
    url: '/assets/aistudio/67TB_AND_PSOC5LP_HUMAN_USER_GUIDE_faeb88c7.md',
    scope: 'Live Debian 13 Trixie (6.12.121) 67TB guide: physical keypad/dial controls, 121.5 dB SPL audio safety, Bench Deck & Control Center, Tiers 1–5 apps, 4 PSoC link modes, CLI & Wideband SDR',
    updated: '2026-12-12',
  },
  {
    id: 'captioncall-connection-guide',
    title: 'CaptionCall 67TB Complete Connection, Instrumentation & RAM-Boot Guide',
    filename: 'CAPTIONCALL_67TB_CONNECTION_GUIDE.md',
    url: '/assets/aistudio/CAPTIONCALL_67TB_CONNECTION_GUIDE_87c5c00b.md',
    scope: 'Verified i.MX6DL silicon & eMMC SHA-256 backups, J5 bypassed ESP32 CP2102 (EN->GND) & LPC J15-7/8 UART2, FEC0 10.0.0.3 TFTP/NFS, passive PSoC scope/SUMP, J9 JTAG, and bonanza_bench.py RAM boot',
    updated: '2026-12-12',
  },
  {
    id: 'user-manual',
    title: 'LPC5LP User & Operator Manual (v2.2 + 42 ELFs + Error Codes)',
    filename: 'LPC5LP_USER_MANUAL.md',
    url: '/assets/aistudio/LPC5LP_USER_MANUAL_446bfa06.md',
    scope: 'All 42 ELFs, PROG LAB, PSOC LAB, RF NET, Wi-Spy, ringtool.elf & psoc_cli.py commands, USB personalities, GDB :3333, HTTP :80, master error codes & 6 recipes',
    updated: '2026-12-09',
  },
  {
    id: 'system-doc',
    title: 'Multi-Board System & Wiring Documentation (LPC1788 + PSoC + Wi-Spy + RingNet)',
    filename: 'LPC1788_PSOC5LP_SYSTEM_DOCUMENTATION.md',
    url: '/assets/aistudio/LPC1788_PSOC5LP_SYSTEM_DOCUMENTATION_6a64c576.md',
    scope: 'Verified 2026-12-09 builds, full 14-pin J15 table, CY8CKIT-050B headers, RingNet nRF52832<->SX1262 pinout (P0.11..22), ESP32-D wiring, memory maps & build/flash runbook',
    updated: '2026-12-09',
  },
  {
    id: 'bonanza-status-roadmap',
    title: 'CaptionCall 67TB Master Status, Discoveries & Roadmap',
    filename: 'BONANZA_STATUS_AND_ROADMAP.md',
    url: '/assets/aistudio/BONANZA_STATUS_AND_ROADMAP_e8e97778.md',
    scope: 'Prime safety directives, solved ARP MAC (48:65:EE vs 1e:ed) & cpio mysteries, decision tree, end-state OS options, and session-learned Kali/TFTP gotchas',
    updated: '2026-12-11',
  },
  {
    id: 'captioncall-current-state',
    title: 'CaptionCall 67TB Project State, Evidence Matrix & Engineering Prompt',
    filename: 'CAPTIONCALL_PROJECT_CURRENT_STATE_20261211.md',
    url: '/assets/aistudio/CAPTIONCALL_PROJECT_CURRENT_STATE_20261211_7bbef34d.md',
    scope: 'Evidence-confidence taxonomy (Live-verified vs Assumed/Historical), cc_project.py audit/backup/flash-guard spec, kernel1/kernel2 SHA-256 hashes & reusable prompt',
    updated: '2026-12-11',
  },
  {
    id: 'wideband-rf-sdr-plan',
    title: 'Wideband RF, Multi-Radio SDR & Enclosure Integration Plan',
    filename: 'WIDEBAND_RF_AND_SDR_BENCH_PLAN.md',
    url: '/assets/aistudio/WIDEBAND_RF_AND_SDR_BENCH_PLAN_1bed9575.md',
    scope: '500 kHz – 1.7 GHz + 2.4 GHz SDR Hub (rf_bench_hub.py :8090 / rtl_tcp :1234 / PSoC :5050), Phase 1 RingNet 850–1950 MHz coax mod, single-enclosure Port D/E wiring & Phase 3 ESP32-D RF Hub',
    updated: '2026-12-12',
  },
];

export const BUILD_ARTIFACTS: BuildArtifact[] = [
  {
    id: 'lpc1788',
    name: 'LPC1788 NuttX Kernel',
    platform: 'Embedded Artists LPC1788 OEM Base Board Rev C (Cortex-M3 @ 120 MHz)',
    version: 'NuttX 13.1.1',
    workspacePath: 'nuttx/nuttx.bin',
    stagedPath: 'Flashed via UART0 ISP (57600)',
    sizeBytes: 491088,
    sections: 'text=487460 data=3628 bss=33504 (33,200 B flash free)',
    budgetPct: '93.67% of 512 KiB',
    capabilities: 'NxWM, usbhost_wispy, 12 KiB OHCI Bank1, /dev/prog J15, executable 32 MiB SDRAM, 91-sym g_symtab',
    verifiedDate: '2026-12-09',
  },
  {
    id: 'psoc5lp',
    name: 'CY8CKIT-050B Coprocessor',
    platform: 'Infineon/Cypress CY8C5868AXI-LP035 (Cortex-M3 @ 60 MHz, dev=0x2E123069)',
    version: 'FW v2.2',
    workspacePath: 'psoc5lp_coproc/psoc5lp_coproc.bin',
    stagedPath: '/mnt/sdcard/fw/psoc5lp_coproc.bin',
    sizeBytes: 48540,
    sections: 'text=48440 data=100 bss=38560 (32 KiB shared capture RAM)',
    budgetPct: '18.52% of 256 KiB',
    capabilities: 'RPC 0x01..0x6F, CMD_UNIPROBE (0x6F), 20-bit DelSig, Dual SAR 781.5 kS/s, 50 kHz AWG, LA16, ROM/IC, USB modes',
    verifiedDate: '2026-12-09',
  },
  {
    id: 'ring-radio',
    name: 'RingNet C50 Dual-Radio + Meshtastic',
    platform: 'RingNet C50 REV6-T (nRF52832-QFAA + Semtech SX1262 + LP8072 PIR)',
    version: 'RFNT FW v2',
    workspacePath: 'ring_c50_fw/radio/ring_c50_radio.bin',
    stagedPath: '/mnt/sdcard/fw/ring_c50_radio.bin',
    sizeBytes: 11348,
    sections: 'text=11348 data=0 bss=1392 (_ebss=0x20000570, mbox @ 0x20004000)',
    budgetPct: '2.16% of 512 KiB',
    capabilities: 'Concurrent SX1262 (SPEC/LoRa/Meshtastic US915/FSK/OOK/CAD) + nRF52 2.4 GHz (BLE/ESB/84-ch SPEC), HW AES-128 & TRNG',
    verifiedDate: '2026-12-09',
  },
  {
    id: 'ring-scout',
    name: 'RingNet C50 Pin-Scout',
    platform: 'nRF52832-QFAA SRAM Board Discovery Tool',
    version: 'Scout v1',
    workspacePath: 'ring_c50_fw/scout/ring_c50_scout.bin',
    stagedPath: '/mnt/sdcard/fw/ring_c50_scout.bin',
    sizeBytes: 3308,
    sections: 'text=3308 data=0 bss=4 (reports 100 B struct @ 0x20004000)',
    budgetPct: '0.63% of 512 KiB',
    capabilities: 'Discovers SX1262/LLCC SPI + BUSY/DIO1/NRESET/RFSW pins, SAADC voltages, VDD & pull states',
    verifiedDate: '2026-12-09',
  },
  {
    id: 'elf-suite',
    name: 'SD-Card Dynamic ELF Suite',
    platform: '32 MiB Executable SDRAM (Relocatable ARM Thumb-2)',
    version: '42 ELFs',
    workspacePath: 'sdcard_pack/bin/*.elf',
    stagedPath: '/mnt/sdcard/bin/*.elf',
    sizeBytes: 446908,
    sections: '40 tiled UI apps + launcher.elf + ringtool.elf CLI (0 missing symbols)',
    budgetPct: '436.4 KiB on FAT32',
    capabilities: 'PROG LAB, PSOC LAB, RF NET, WI-SPY, GDB :3333, WEB DASH :80, LOGIC AN :9999 + 35 tools',
    verifiedDate: '2026-12-09',
  },
];

export const HOST_ENDPOINTS = [
  { service: 'Wideband SDR Waterfall', address: 'http://10.0.0.1:8090/', provider: 'rf_bench_hub.py (Host PC)', purpose: '256-bin FFT waterfall, 9 RF presets (500 kHz – 1.7 GHz), REST /api/* & 22050 Hz PCM /api/audio.raw' },
  { service: 'SDR rtl_tcp IQ Stream', address: 'tcp://10.0.0.1:1234', provider: 'rf_bench_hub.py rtl_tcp v0', purpose: 'Standard RTL0 IQ stream for GQRX, SDR++, multimon-ng, rtl_433 & bonanza-sdr-client' },
  { service: 'PSoC USB-to-TCP Bridge', address: 'tcp://10.0.0.1:5050', provider: 'share_psoc_to_67tb.sh (PC)', purpose: 'Bridges Host PC /dev/ttyACM0 (115200 8N1) to CaptionCall 67TB Bench Deck & psoc-cli' },
  { service: '67TB MQTT Broker', address: '10.0.0.3:1883', provider: 'Mosquitto on 67TB Trixie', purpose: 'bonanza/mesh/# & bonanza/rfhub/# telemetry -> ~/bench_mesh.db + blue_caption_led blink' },
  { service: '67TB Remote Desktop', address: 'http://10.0.0.3:6080/vnc.html', provider: 'noVNC (:6080) / VNC (:5900)', purpose: 'Opt-in remote 1024x600 XFCE desktop (toggle in Control Center -> System & Perf)' },
  { service: '67TB Workstation SSH', address: 'ssh bonanza@10.0.0.3', provider: 'Debian 13 Trixie · 6.12.121', purpose: 'Login bonanza / bonanza; dual-homed Wi-Fi Internet + end0 10.0.0.3 (never-default=true)' },
  { service: 'LPC1788 Web Dashboard', address: 'http://10.0.0.2/', provider: 'httpd.elf (:80, -d daemon)', purpose: 'SD file manager, raw upload/download, remote NSH & on-demand /screen.bmp' },
  { service: 'LPC1788 Telnet NSH', address: 'telnet 10.0.0.2 23', provider: 'NuttX telnetd', purpose: 'Remote NSH console, ringtool.elf, wget deploy (<= 78 chars), i2c, ps, free' },
  { service: 'LPC1788 GDB Remote', address: '10.0.0.2:3333', provider: 'gdbstub.elf (TCP :3333)', purpose: 'Multi-arch debugger: Cortex-M (6 FPB BPs), RP2040, RISC-V, CH32V, STM8' },
  { service: 'LPC1788 SUMP LA', address: '10.0.0.2:9999', provider: 'logican.elf (TCP :9999)', purpose: 'sigrok / PulseView OLS client for local 5-ch J15 capture' },
];

export const SD_DIRECTORY_MAP = [
  { path: '/mnt/sdcard/bin/*.elf', owner: 'Launcher & NSH', contents: 'All 42 relocatable SDRAM ELFs (446,908 B total)' },
  { path: '/mnt/sdcard/fw/', owner: 'Flashers & PSOC LAB', contents: 'psoc5lp_coproc.bin, ring_c50_radio.bin, ring_c50_scout.bin, ring_factory.bin, par_dump.bin' },
  { path: '/mnt/sdcard/dumps/', owner: 'PROG LAB (psoc_v2_action)', contents: 'Auto-named dumps: rp2040.bin, stm8.bin, ch32v.bin, qspi.bin, spinand.bin, unio.bin, updi.bin, c2.bin' },
  { path: '/mnt/sdcard/logs/', owner: 'PSOC LAB, CAN, PROG LAB', contents: 'dmm.csv, scope.csv, curve.csv, la16.csv, can.csv, prog.log' },
  { path: '/mnt/sdcard/ts.cal', owner: 'NxWM & TOUCHPAD', contents: 'Resistive touch calibration (delete or tap RECAL ON BOOT to recalibrate)' },
  { path: '/mnt/sdcard/.httpd.run', owner: 'httpd.elf & launcher.elf', contents: 'Background HTTP daemon PID marker (.httpd.stop triggers clean exit)' },
];

export const ELF_CATALOG: ElfApp[] = [
  { binary: 'progstudio.elf', tile: 'PROG LAB', category: 'HW', sizeBytes: 72668, summary: 'Multi-target JTAG/SWD/SPI/I2C/AVR/PIC/UART programmer + Universal Probe v2.2 live pin table', hardware: '/dev/prog, PSoC v2.2 SIO/P3, /dev/ttyS1' },
  { binary: 'psoclab.elf', tile: 'PSOC LAB', category: 'HW', sizeBytes: 56004, summary: '7-tab CY8CKIT-050B bench: 27 DIP ICs, ROM/NOR/NAND, 20-bit DelSig DMM, 4k Scope, 50kHz AWG, LA16, Hacking', hardware: 'CY8CKIT-050B (/dev/ttyACM0 or I2C0 0x58)' },
  { binary: 'rfnet.elf', tile: 'RF NET', category: 'HW', sizeBytes: 30004, summary: 'RingNet C50 v2 6-tab touchscreen SDR & Meshtastic studio (SPEC, MESH, SUB-RX, 2.4G, IO/SEN, LINK)', hardware: 'RingNet C50 SWD mailbox (J15 or PSoC)' },
  { binary: 'ringtool.elf', tile: 'ringtool CLI', category: 'HW', sizeBytes: 25264, summary: 'NSH CLI for Universal Probe, nRF52 unlock/flash/scout, j15reset & live dual-radio/Meshtastic control', hardware: 'NSH CLI (--j15 / --psoc)', isCliOnly: true },
  { binary: 'gdbstub.elf', tile: 'GDB :3333', category: 'HW', sizeBytes: 16176, summary: 'Multi-arch GDB RSP TCP server (6 ARM FPB HW BPs, RP2040, RISC-V, CH32V, STM8, qRcmd)', hardware: 'eth0 :3333 + J15 or PSoC' },
  { binary: 'launcher.elf', tile: 'LAUNCHER', category: 'SYS', sizeBytes: 13128, summary: '40-tile fullscreen desktop with ALL/HW/SYS/FUN filters, KBD NSH runner, live WEB badge & NXWM exit', hardware: '/dev/fb0, /dev/input0', isLauncher: true },
  { binary: 'httpd.elf', tile: 'WEB DASH', category: 'SYS', sizeBytes: 12368, summary: 'HTTP file manager, raw upload/download, remote NSH & on-demand /screen.bmp with -d background daemon', hardware: 'eth0 :80, /dev/fb0' },
  { binary: 'wispy.elf', tile: 'WI-SPY', category: 'HW', sizeBytes: 11760, summary: 'MetaGeek USB 2.4/5 GHz RF spectrum analyzer with peak hold, Wi-Fi/BLE/ZigBee overlays & waterfall', hardware: '/dev/wispy0 (J22 USB HID)' },
  { binary: 'files.elf', tile: 'FILE MGR', category: 'SYS', sizeBytes: 11612, summary: 'SD & USB mass-storage browser, ELF runner, /dev & /proc inspector, mount/unmount & MKFATFS', hardware: '/mnt/sdcard, /dev/sda1' },
  { binary: 'editor.elf', tile: 'EDITOR', category: 'SYS', sizeBytes: 9884, summary: 'On-screen keyboard text editor for /mnt/sdcard/note.txt with direct RUN SH execution', hardware: '/mnt/sdcard' },
  { binary: 'shell.elf', tile: 'NSH SHELL', category: 'SYS', sizeBytes: 9612, summary: 'Interactive touch NSH terminal with quick command buttons and scrollback', hardware: 'NSH shell' },
  { binary: 'cansniff.elf', tile: 'CAN SNIF', category: 'HW', sizeBytes: 9548, summary: 'CAN1 RX/TX sniffer with baud cycling, OBD-II filter, AUTO TX & CSV logging to /mnt/sdcard/logs/can.csv', hardware: '/dev/can0 (CAN1)' },
  { binary: 'netping.elf', tile: 'NET PING', category: 'SYS', sizeBytes: 8980, summary: 'ICMP ping x3 and TCP :80/:8000/:23 port probe utility with custom IP keyboard entry', hardware: 'eth0 LAN8720' },
  { binary: 'clock.elf', tile: 'CLOCK', category: 'SYS', sizeBytes: 8148, summary: 'Hardware battery-backed RTC clock and precision stopwatch', hardware: '/dev/rtc0' },
  { binary: 'logican.elf', tile: 'LOGIC AN', category: 'HW', sizeBytes: 8132, summary: 'Local 5-ch J15 logic analyzer with inline UART/SPI/I2C decoders + simultaneous SUMP TCP :9999 server', hardware: '/dev/prog (J15), eth0 :9999' },
  { binary: 'siglab.elf', tile: 'SIG LAB', category: 'HW', sizeBytes: 7848, summary: 'Local /dev/adc0 FFT spectrum analyzer + /dev/dac0 DDS waveform generator', hardware: '/dev/adc0, /dev/dac0' },
  { binary: 'crypto.elf', tile: 'CRYPTO', category: 'FUN', sizeBytes: 7760, summary: 'Interactive FNV-1a and CRC-32 hash calculator utility', hardware: 'CPU / SDRAM' },
  { binary: 'uartmon.elf', tile: 'UART2 RS', category: 'HW', sizeBytes: 7752, summary: 'Serial monitor on J15-7/8 (115200 8N1) with on-screen keyboard TX (requires JP6 jumpers closed)', hardware: '/dev/ttyS1 (UART2)' },
  { binary: 'calc.elf', tile: 'HEX CALC', category: 'SYS', sizeBytes: 6496, summary: 'Hex / Dec / Bin programmer calculator for bitmasks and register math', hardware: 'Touch UI' },
  { binary: 'bench.elf', tile: 'BENCH', category: 'SYS', sizeBytes: 6276, summary: 'SD card FAT32 and 32 MiB SDRAM read/write throughput benchmark', hardware: '/mnt/sdcard, EMC SDRAM' },
  { binary: 'pwmled.elf', tile: 'PWM LEDS', category: 'HW', sizeBytes: 5916, summary: 'LCD backlight PWM brightness control and PCA9532 (0x60) LED control', hardware: '/dev/i2c0 (0x60, 0x64)' },
  { binary: 'tetris.elf', tile: 'TETRIS', category: 'FUN', sizeBytes: 5680, summary: 'Touchscreen Tetris running from executable SDRAM', hardware: '/dev/fb0, /dev/input0' },
  { binary: 'sensors.elf', tile: 'SENSORS', category: 'HW', sizeBytes: 5640, summary: 'Live LM75A (0x48) temperature, MMA7455L (0x1D) 3-axis accelerometer & ADC0 R94 potentiometer dashboard', hardware: '/dev/i2c0, /dev/adc0' },
  { binary: 'joystick.elf', tile: 'JOYSTICK', category: 'HW', sizeBytes: 5400, summary: 'Interactive tester for Base Board 5-way directional joystick', hardware: '/dev/djoy0' },
  { binary: 'life.elf', tile: 'GAME LIFE', category: 'FUN', sizeBytes: 5360, summary: "Conway's Game of Life cellular automaton on 480x272 TFT", hardware: '/dev/fb0' },
  { binary: 'sysinfo.elf', tile: 'SYS INFO', category: 'SYS', sizeBytes: 5332, summary: 'Live 32 MiB SDRAM heap usage, OS uptime, SD storage & joystick diagnostics', hardware: '/proc, Umem' },
  { binary: 'snake.elf', tile: 'SNAKE', category: 'FUN', sizeBytes: 5112, summary: 'Touchscreen Snake arcade game', hardware: '/dev/fb0, /dev/input0' },
  { binary: 'touchpad.elf', tile: 'TOUCHPAD', category: 'HW', sizeBytes: 5016, summary: 'Resistive touch accuracy reticle + RECAL ON BOOT (deletes /mnt/sdcard/ts.cal)', hardware: '/dev/input0 ADS7843E' },
  { binary: 'gpiotest.elf', tile: 'GPIO IO', category: 'HW', sizeBytes: 4828, summary: 'Toggle PCA9532 (0x60) LED22..29 outputs and read Base Board SW2..SW5 buttons', hardware: '/dev/i2c0 (0x60)' },
  { binary: 'scope.elf', tile: 'SCOPE', category: 'HW', sizeBytes: 4788, summary: 'Local 480-pixel live waveform viewer for /dev/adc0 R94 CH2', hardware: '/dev/adc0' },
  { binary: 'usbinfo.elf', tile: 'USB HOST', category: 'SYS', sizeBytes: 4736, summary: 'J22 OHCI USB Host & Hub inspector showing /dev/sda*, /dev/kbd0, /dev/mouse0, /dev/ttyACM0 & /dev/wispy0', hardware: 'J22 OHCI USB Host' },
  { binary: 'i2cscan.elf', tile: 'I2C SCAN', category: 'HW', sizeBytes: 4700, summary: 'Interactive 0x03..0x77 bus matrix scanner for /dev/i2c0', hardware: '/dev/i2c0 (J15-9/10)' },
  { binary: 'eeprom.elf', tile: 'EEPROM', category: 'HW', sizeBytes: 4684, summary: '64-byte paged hex viewer/editor for onboard 24LC64 EEPROM (0x50 / 0x56)', hardware: '/dev/i2c0' },
  { binary: 'netinfo.elf', tile: 'NET ETH0', category: 'SYS', sizeBytes: 4672, summary: 'LAN8720 Ethernet link state, static IP 10.0.0.2/24 and MAC status', hardware: 'eth0 EMAC' },
  { binary: 'templog.elf', tile: 'TEMP LOG', category: 'FUN', sizeBytes: 4648, summary: 'Live LM75A temperature bar chart and continuous CSV logger (/mnt/sdcard/templog.csv)', hardware: '/dev/i2c0 (0x48)' },
  { binary: 'level.elf', tile: 'LEVEL', category: 'HW', sizeBytes: 4508, summary: '2D bubble inclinometer driven by MMA7455L accelerometer', hardware: '/dev/i2c0 (0x1D)' },
  { binary: 'playwav.elf', tile: 'WAV PLAY', category: 'FUN', sizeBytes: 4508, summary: 'Audio chime and WAV playback through onboard DAC0 -> LM386 amplifier', hardware: '/dev/dac0 (P0.26)' },
  { binary: 'synth.elf', tile: 'SYNTH', category: 'FUN', sizeBytes: 4472, summary: 'Touchscreen interactive audio tone synthesizer on /dev/dac0', hardware: '/dev/dac0 (P0.26)' },
  { binary: 'coremark.elf', tile: 'COREMARK', category: 'SYS', sizeBytes: 4452, summary: 'ARM Cortex-M3 120 MHz CoreMark CPU benchmark running from SDRAM', hardware: 'LPC1788 Core' },
  { binary: 'paint.elf', tile: 'PAINT', category: 'FUN', sizeBytes: 4448, summary: 'Resistive touchscreen color drawing canvas', hardware: '/dev/fb0, /dev/input0' },
  { binary: 'horizon.elf', tile: 'HORIZON', category: 'HW', sizeBytes: 4372, summary: 'Aviation artificial horizon pitch & roll indicator from MMA7455L', hardware: '/dev/i2c0 (0x1D)' },
  { binary: 'memtest.elf', tile: 'MEM TEST', category: 'SYS', sizeBytes: 4216, summary: '32 MiB external EMC SDRAM pattern integrity test', hardware: 'EMC CS0 0xA0000000' },
];

export const J15_PINS: J15Pin[] = [
  { pin: 1, net: 'GND', resistor: 'Direct', gpio: 'Ground', role: 'Common Ground Reference', dockRole: 'RingNet CN1 Gnd / PSoC J3-3' },
  { pin: 2, net: '+3V3 (L3)', resistor: 'Ferrite', gpio: '+3.3 V Rail', role: 'Target Power (250 mA max total)', dockRole: 'RingNet CN1 Vcc (remove BAT+/-; TX <= +14 dBm)', caution: 'Never power ESP32-D from J15-2' },
  { pin: 3, net: 'GPIO29_SPI-SCK', resistor: 'R96 470Ω', gpio: 'P0.15 (SSP0_SCK)', role: 'Shared with ADS7843E Touchscreen', caution: 'Avoid external drive while touch active' },
  { pin: 4, net: 'GPIO32_SPI-MOSI', resistor: 'R97 470Ω', gpio: 'P0.18 (SSP0_MOSI)', role: 'Shared with ADS7843E Touchscreen', caution: 'Avoid external drive while touch active' },
  { pin: 5, net: 'GPIO31_SPI-MISO', resistor: 'R98 470Ω', gpio: 'P0.17 (SSP0_MISO)', role: 'Shared with ADS7843E Touchscreen', caution: 'Avoid external drive while touch active' },
  { pin: 6, net: 'GPIO69 / SPI-SSEL', resistor: 'R99 470Ω', gpio: 'P2.14', role: '/dev/prog CLK: SWCLK, TCK, SCK, PGC, LA0', dockRole: 'RingNet CN1 Swclk / PSoC J3-4' },
  { pin: 7, net: 'SIE_UART_RXD', resistor: 'R100 470Ω', gpio: 'P0.11 (UART2 RX)', role: '/dev/ttyS1 RX (3.3 V TTL, requires JP6 closed)', dockRole: 'Planned ESP32-D TX (3.3 V)' },
  { pin: 8, net: 'SIE_UART_TXD', resistor: 'R101 470Ω', gpio: 'P0.10 (UART2 TX)', role: '/dev/ttyS1 TX (bridge TX->1k->RX for UPDI)', dockRole: 'Planned ESP32-D RX (3.3 V)' },
  { pin: 9, net: 'I2C-SCL', resistor: 'R102 470Ω', gpio: 'P0.28 (I2C0 SCL)', role: '/dev/i2c0 SCL (0x1D..0x60)', dockRole: 'PSoC backup I2C0 0x58 P12[0]' },
  { pin: 10, net: 'I2C-SDA', resistor: 'R103 470Ω', gpio: 'P0.27 (I2C0 SDA)', role: '/dev/i2c0 SDA', dockRole: 'PSoC backup I2C0 0x58 P12[1]' },
  { pin: 11, net: 'GPIO42_USB1-UPLED', resistor: 'R105 470Ω', gpio: 'P1.18', role: '/dev/prog TMS: SWDIO, TMS, CS#, PGD, BOOT0, LA1', dockRole: 'RingNet CN1 Swdio / PSoC J3-2' },
  { pin: 12, net: 'GPIO72', resistor: 'R106 470Ω', gpio: 'P2.21', role: '/dev/prog TDI: TDI, MOSI, DI, LA2', dockRole: 'JTAG/SPI target' },
  { pin: 13, net: 'GPIO37_AIN0', resistor: 'R107 470Ω', gpio: 'P0.23 (AD0.0)', role: '/dev/prog TDO: TDO, MISO, DO, AD0.0, LA3', dockRole: 'Restored to AD0.0 on OFF' },
  { pin: 14, net: 'GPIO38_AIN1', resistor: 'R108 470Ω', gpio: 'P0.24 (AD0.1)', role: '/dev/prog RST: nRST/nMCLR open-drain + PU, LA4', dockRole: 'PSoC J3-10 XRES (temp flash only)' },
];

export const I2C0_MAP: I2cDevice[] = [
  { address: '0x1D', device: 'MMA7455L 3-Axis Accelerometer', app: 'sensors.elf, level.elf, horizon.elf', notes: '2g measurement mode via reg 0x16 = 0x05' },
  { address: '0x48', device: 'LM75A Digital Temperature Sensor', app: 'sensors.elf, templog.elf', notes: '0.125 °C resolution ambient monitor' },
  { address: '0x50', device: '24LC64 Onboard EEPROM', app: 'eeprom.elf', notes: 'General-purpose 64 Kbit I2C EEPROM' },
  { address: '0x55', device: 'Base Board EEPROM (Collided)', app: 'System', notes: 'Original PSoC address collided here; PSoC moved to 0x58' },
  { address: '0x56', device: 'Touch Calibration EEPROM', app: 'fbui_load_cal(), eeprom.elf', notes: 'Onboard Base Board calibration / EEPROM' },
  { address: '0x57', device: 'Base Board EEPROM', app: 'System', notes: 'Reserved onboard EEPROM' },
  { address: '0x58', device: 'CY8CKIT-050B Backup RPC Slave', app: 'psoc_link.h (P12[0..1])', notes: '400 kHz fixed-function I2C slave (reg 0x00 status, 0x01 TX, 0x02 RX)' },
  { address: '0x60', device: 'PCA9532 Base Board Expander', app: 'pwmled.elf, gpiotest.elf', notes: 'Controls LED22..29 & Card Detect' },
  { address: '0x64', device: 'PCA9532 LCD Backlight PWM', app: 'pwmled.elf, sensors.elf', notes: 'Display power rails & PWM0 backlight brightness' },
];

export const WISPY_MODELS: WispyModel[] = [
  { vidPid: '04b4:0bad', constant: 'WISPY_MODEL_GEN1A', generation: 'Wi-Spy Gen 1a (original Cypress, 83 bins @ 1 MHz)' },
  { vidPid: '1781:083e', constant: 'WISPY_MODEL_GEN1B', generation: 'Wi-Spy Gen 1b (Low-Speed HID)' },
  { vidPid: '1781:083f', constant: 'WISPY_MODEL_24X_V1', generation: 'Wi-Spy 2.4x v1 (C8051 + CC2500, 256 bins / ~328 kHz)' },
  { vidPid: '1dd5:2400', constant: 'WISPY_MODEL_24I', generation: 'Wi-Spy 2.4i' },
  { vidPid: '1dd5:2410', constant: 'WISPY_MODEL_24X_V2', generation: 'Wi-Spy 2.4x v2 (supports TURBO)' },
  { vidPid: '1dd5:5000..5002', constant: 'WISPY_MODEL_DBX_V1..V3', generation: 'Wi-Spy DBx v1 / v2 / v3 (dual-band 2.4 + 5 GHz)' },
];

export const PSOC_PIN_GROUPS = [
  { group: 'USBFS CDC-ACM (J2)', pins: 'P15[6] (DP), P15[7] (DM)', details: 'Full-speed USB CDC (04b4:f232), 64 B EP2 IN / EP3 OUT -> LPC1788 J22 (/dev/ttyACM0) or PC' },
  { group: 'Onboard SWD (J3)', pins: 'J3-2 SWDIO, J3-3 GND, J3-4 SWCLK, J3-10 XRES', details: 'Temporary self-flash from LPC1788 J15; ALWAYS disconnect after flashing' },
  { group: 'I2C0 Backup Slave', pins: 'P12[0] (SCL), P12[1] (SDA)', details: 'Fixed-function I2C slave @ 0x58 (400 kHz), wired to J15-9/10' },
  { group: 'Universal Probe (Primary SIO)', pins: 'W0..W5 = P12[4, 5, 6, 7, 2, 3]', details: 'Programmable 1.8 V VCCD / 5.5 V-tolerant hot-swap; 4x 470Ω + 2x 220Ω breadboard harness; dynamic remap' },
  { group: 'Universal Probe (Alternate P3)', pins: 'W0..W5 = P3[0..5]', details: 'VDDD drive (3.3 V USB / 5 V ext) with true passive SAR1 exact-mV sensing' },
  { group: 'Parallel ROM / IC / LA16', pins: 'P4[0..7] D0..7/LA0..7, P5[0..7] A0..7/LA8..15, P3 A8..15, P1[4..5] A16..17, P6[0,6] A18..19', details: '27C/28C/62xx/SST39SF040 NOR/8-bit NAND, 27 DIP 74xx/40xx ICs, 16-ch LA up to 16,384 pts' },
  { group: 'Analog Bench (DSM+SAR+DAC)', pins: 'P0[1] AWG1, P0[0] AWG2, P0[5] IDAC0, P0[6..7] DMM (+/-), P3[6..7] Scope CH1/2, P6[5] Pot', details: '20-bit DelSig + 781.5 kS/s Dual SAR + 50 kS/s HW-ISR AWG. NEVER touch P0[2] or P0[4] (SAR bypass caps)' },
  { group: '3-Pin Component ID', pins: 'TP1=P3[6], TP2=P3[7], TP3=P0[6]', details: 'True 6-permutation NMOS/PMOS/NPN/PNP/Diode/LED/R/C detector (2-pin P0[5]/P4[0] fallback)' },
  { group: 'PWM, Freq & Hacking', pins: 'P6[0,6], P12[4,5] PWM0..3; P2[7] Freq/IR RX; P3[0] IR TX; P3[2..3] Wiegand; P12[6..7] Logic UART', details: 'SW2=P6[1] (hold 1 s -> USB_MODE_RPC), LED3/4=P6[2..3]. P12[6..7] is logic-level ONLY (NO +/-12V RS-232)' },
];

export const RINGNET_PINS = [
  { signal: 'SPI NSS', pin: 'P0.11', role: 'SX1262 active-low chip select (protected)' },
  { signal: 'SPI MOSI / MISO / SCK', pin: 'P0.12 / P0.13 / P0.14', role: 'Mode 0 SPI bus to SX1262 (LLCC 062, SF12_OK=1)' },
  { signal: 'SX1262 BUSY / DIO1 / NRESET', pin: 'P0.15 / P0.19 / P0.22', role: 'Command busy poll, IRQ flag & active-low reset (protected)' },
  { signal: 'RFSW0 / RFSW1', pin: 'P0.17 / P0.18', role: 'Strapped RF switch lines (DIO2 drives internal TX/RX via 0x9D)' },
  { signal: 'CDS Light Sensor', pin: 'P0.28 (AIN4)', role: 'SAADC channel 4 ambient photoresistor (~558 mV baseline)' },
  { signal: 'LP8072 PIR Motion', pin: 'On-board PIR IRQ', role: 'Rising-edge counter (pir_cnt) + optional Mesh/BLE alert trigger' },
  { signal: 'CN1 Header (4-Pin)', pin: 'Vcc, Swdio, Swclk, Gnd', role: 'Permanent J15 Dock (J15-1,2,6,11) or PSoC SIO Bridge' },
  { signal: 'CN2 Header (4-Pin)', pin: 'TX, RX, GND, VCC', role: 'UART expansion (3.3 V when powered via CN1 Vcc; 2.5 V on BAT LDO)' },
];

export const SAFETY_RULES: SafetyRule[] = [
  { id: 1, severity: 'Critical', title: 'P12[6..7] Is Logic-Level UART Only', detail: 'There is no RS-232 transceiver on CY8CKIT-050B P12[6..7]. Connecting +/-12 V RS-232 signals directly will destroy the PSoC 5LP.' },
  { id: 2, severity: 'Critical', title: 'Respect J15-2 +3.3 V Rail (250 mA Max)', detail: 'Keep RingNet C50 Sub-GHz TX <= +14 dBm when powered from J15-2, disconnect BAT+/- batteries before feeding J15-2 into CN1 Vcc, and NEVER power an ESP32-D Wi-Fi rail from J15-2.' },
  { id: 3, severity: 'Critical', title: 'Disconnect Temporary J15 -> J3 Wires After Flashing', detail: 'Remove J15 -> J3 SWD jumpers before USB sessions or RingNet docking. rswd_is_nrf52() blocks flashing nRF52 images onto a PSoC; run ringtool.elf j15reset if J15 halted the PSoC.' },
  { id: 4, severity: 'Critical', title: 'Leave PSoC P0[2] and P0[4] Unconnected', detail: 'Dedicated external SAR bypass capacitors on the CY8CKIT-050B board.' },
  { id: 5, severity: 'Critical', title: 'Do Not Use a Straight 10-Pin Ribbon (J7 -> CY8CKIT)', detail: 'LPC1788 J7 and CY8CKIT-050B header pinouts do not match 1:1.' },
  { id: 6, severity: 'Caution', title: 'Host & Kernel Guardrails', detail: 'Never read 0x2008c110 on LPC1788 (OHCI bus fault); keep host /dev/ttyUSB0 idle unless running lpc21isp; never touch host USB 04b4:5682 (wireless mouse dongle); do NOT run build_ui_sdcard_catalog.sh.' },
  { id: 7, severity: 'Caution', title: 'PSoC USB Personality Recovery', detail: 'Switching away from USB_MODE_RPC drops /dev/ttyACM0 on the LPC1788. Hold SW2 (P6[1]) on CY8CKIT-050B for 1 second (or send Q / exit) to restore RPC.' },
  { id: 8, severity: 'Caution', title: 'LPC1788 Rev C Pin Conflicts', detail: 'Keep CAN2, USB1 OTG, and UART1 disabled while the 480x272 RGB565 LCD and 32-bit SDRAM bus are active.' },
];

export const OPERATOR_RECIPES: OperatorRecipe[] = [
  {
    id: 1,
    title: 'Auto-Connect an Unknown Chip (PSoC v2.2 Universal Probe)',
    summary: 'Zero-guesswork 6-wire discovery with breadboard resistor protection.',
    steps: [
      'Wire common GND + up to 6 target debug/serial pins to the P12 SIO harness (4x 470Ω + 2x 220Ω).',
      'Open PROG LAB -> tap LINK until SIO:5VT (or tap AUTO directly) to run CMD_UNIPROBE.',
      'Inspect [PINS] to verify locked VTREF/GND lines and mapped CLK/DIO/RST roles, then run PROBE / FLASH / DUMP.',
    ],
  },
  {
    id: 2,
    title: 'Send & Monitor Meshtastic Traffic on RingNet C50',
    summary: 'US915 906.875 MHz OTA with HW AES-128-CTR and flood repeating.',
    steps: [
      'Open RF NET -> MESH tab -> select PR:LONGF (or MEDF / SHRTF / LONGS).',
      'Toggle RPT:ON for flood repeater mode and tap AES KAT to verify AES:OK (aes_ok == 0x03).',
      'Tap TX MSG or NODEINFO (or run ringtool.elf radio meshtx "CQ FIELD TEST" over Telnet NSH).',
    ],
  },
  {
    id: 3,
    title: 'Dual-Band RF Sweep (Wi-Spy + RingNet C50 Simultaneously)',
    summary: 'Concurrent 902–928 MHz Sub-GHz and 2.4/5 GHz spectrum monitoring.',
    steps: [
      'Plug MetaGeek Wi-Spy and CY8CKIT-050B J2 into a USB hub on LPC1788 J22.',
      'Open WI-SPY for live 2.4/5 GHz spectrum waterfall with Wi-Fi/BLE/ZigBee overlays.',
      'Or run RF NET -> SPEC (Sub-GHz SX1262) concurrently with 2.4G -> 2.4G:SPEC (84-ch nRF52).',
    ],
  },
  {
    id: 4,
    title: 'Remote Multi-Arch Debugging (GDB :3333)',
    summary: '6 ARM FPB hardware breakpoints plus RP2040, RISC-V, CH32V, and STM8.',
    steps: [
      'Launch GDB :3333 -> pick LINK (J15 / PSOC P3 / SIO 1.8) and ARCH -> tap PROBE TARGET.',
      'On host PC run: gdb-multiarch fw.elf -ex "target remote 10.0.0.2:3333".',
      'Use monitor reset halt, monitor halt, monitor resume, and standard load/break commands.',
    ],
  },
  {
    id: 5,
    title: 'Background Web File Manager & Live Screenshots',
    summary: 'Serve SD uploads, downloads, and on-demand /screen.bmp while using other apps.',
    steps: [
      'Open WEB DASH (httpd.elf) and tap RUN IN BG (creates /mnt/sdcard/.httpd.run).',
      'Browse http://10.0.0.2/ from PC or fetch http://10.0.0.2/screen.bmp on demand.',
      'Stop cleanly via STOP BG button or GET http://10.0.0.2/api/stop.',
    ],
  },
  {
    id: 6,
    title: 'Self-Update CY8CKIT-050B Firmware (J15 -> J3)',
    summary: 'Reflash PSoC 5LP directly from the LPC1788 SD card with zero external programmer.',
    steps: [
      'Stage psoc5lp_coproc.bin in /mnt/sdcard/fw/ and wire temporary J15 -> J3 (GND/CLK/DIO/XRES).',
      'Open PROG LAB -> tap PSOC FW -> PROBE -> FLASH -> VERIFY.',
      'Disconnect J15 -> J3 wires cleanly, then reconnect J2 -> J22 USB (or run ringtool.elf j15reset first).',
    ],
  },
];

export const CLI_COMMANDS: CliCommand[] = [
  // ringtool.elf
  { tool: 'ringtool', command: 'ringtool.elf caps', args: '[--j15 | --psoc]', description: 'Query PSoC FW version, PCAP/CCAP, UNIPROBE=YES/NO, USB mode, BUS_IO & calibrated VDDA' },
  { tool: 'ringtool', command: 'ringtool.elf sense', args: '[sio | p3 | cur]', description: 'Passive 6-wire voltage/pull stiffness classification (GND/VTREF/PU/PD/FLT/MID)' },
  { tool: 'ringtool', command: 'ringtool.elf auto', args: '[sio | p3 | cur]', description: 'Auto-detect voltage + protocol (SWD/SWDv2/JTAG/I2C/C2/SWIM/UPDI/UART), lock GND/VTREF, apply crossbar map' },
  { tool: 'ringtool', command: 'ringtool.elf probe', args: '[sio | p3 | cur]', description: 'Connect SWD and print DPIDR, CTRL_AP_IDR (0x02880000), APPROTECT, FICR PART/FLASH/RAM/DEVID' },
  { tool: 'ringtool', command: 'ringtool.elf unlock', args: '(none)', description: 'Execute nRF52 CTRL-AP ERASEALL mass-erase to unlock APPROTECT' },
  { tool: 'ringtool', command: 'ringtool.elf j15reset', args: '(none)', description: 'Unhalt & hardware-reset PSoC 5LP on J15 (RESET_CR2 0x400046F6 = 0x01) + pulse nRST' },
  { tool: 'ringtool', command: 'ringtool.elf flash', args: '<bin_path>', description: 'Program & verify binary on nRF52 (rswd_is_nrf52() blocks non-nRF52 targets)' },
  { tool: 'ringtool', command: 'ringtool.elf dump', args: '[path] [len]', description: 'Read flash/memory over SWD (defaults to /mnt/sdcard/fw/ring_factory.bin 524288)' },
  { tool: 'ringtool', command: 'ringtool.elf scout', args: '[noflash]', description: 'Run ring_c50_scout.bin and decode SAADC, VDD, pull states & SX1262 pinout' },
  { tool: 'ringtool', command: 'ringtool.elf radio info', args: '(none)', description: 'Print RFNT magic, VDD, temp, NODE, SX1262 status/errors, packet counters & rings' },
  { tool: 'ringtool', command: 'ringtool.elf radio spec', args: '[start_khz step_khz]', description: 'Switch SX1262 to SUB_SPEC 128-bin sweep (def 902200 200) and print Peak/Floor + sparkline' },
  { tool: 'ringtool', command: 'ringtool.elf radio 24g', args: '(none)', description: 'Switch nRF52 to 2400–2483 MHz 84-ch sweep and print Peak/Floor + sparkline' },
  { tool: 'ringtool', command: 'ringtool.elf radio bleact', args: '[sec]', description: 'Active BLE scanner (SCAN_REQ -> SCAN_RSP device names & manufacturer IDs)' },
  { tool: 'ringtool', command: 'ringtool.elf radio mesh', args: '[longfast|mediumfast|shortfast|longslow] [id] [hop]', description: 'Configure Meshtastic US915 preset (906.875 MHz, SW=0x24B4, CH=0x08) and enter SUB_MESH' },
  { tool: 'ringtool', command: 'ringtool.elf radio meshtx', args: '["<text>"]', description: 'Encrypt (HW AES-128-CTR AQ==) and transmit Meshtastic TEXT_MESSAGE_APP packet' },
  { tool: 'ringtool', command: 'ringtool.elf radio meshinfo', args: '(none)', description: 'Broadcast Meshtastic NODEINFO_APP + TELEMETRY_APP packets' },
  { tool: 'ringtool', command: 'ringtool.elf radio meshlog', args: '(none)', description: 'Dump received/decrypted Meshtastic packet ring (RSSI, SNR, portnum, dec_ok, text)' },
  { tool: 'ringtool', command: 'ringtool.elf radio repeat', args: '<on | off>', description: 'Toggle RFLAG_MESH_REPEAT flood repeater' },
  { tool: 'ringtool', command: 'ringtool.elf radio bridge', args: '<on | off> [name]', description: 'Bridge LoRa/Mesh/PIR/VDD telemetry into BLE manufacturer advertisements' },
  { tool: 'ringtool', command: 'ringtool.elf radio aes', args: '(none)', description: 'Run HW ECB + Meshtastic AES-CTR + Protobuf Known-Answer Test (aes_ok == 0x03)' },
  { tool: 'ringtool', command: 'ringtool.elf radio gpio', args: '<0..31> <in|lo|hi|tog|pir|led>', description: 'Safe GPIO control or PIR/LED assignment (returns st=-2 on PROTECTED_PIN_MASK)' },
  // NSH
  { tool: 'NSH', command: 'wget -o /mnt/sdcard/... http://10.0.0.1:8000/<file>', args: '<= 78 chars max', description: 'Pull updated ELFs or firmware binaries over Ethernet (avoid * globs in NSH)' },
  { tool: 'NSH', command: 'i2c dev -b 0 0x03 0x77', args: 'Bus 0 range', description: 'Scan /dev/i2c0 (shows 0x1D, 0x48, 0x50, 0x55..0x58, 0x60, 0x64)' },
  { tool: 'NSH', command: '/mnt/sdcard/bin/httpd.elf -d &', args: 'Daemon mode', description: 'Start headless HTTP dashboard on 10.0.0.2:80 (stop via /api/stop or .httpd.stop)' },
  { tool: 'NSH', command: 'free / ps / uname -a / dmesg', args: 'Diagnostics', description: 'Inspect 32.2 MB free SDRAM Umem heap, running tasks, kernel build date & logs' },
  // PROG LAB [TERM]
  { tool: 'proglab', command: 'auto [p3|sio] / sense [p3|sio]', args: 'Universal Probe', description: 'Run CMD_UNIPROBE auto-discovery or passive sense from [TERM] (prefix / when in UART mode)' },
  { tool: 'proglab', command: 'busp3 / sio1v8 / sio5v', args: 'Bus voltage', description: 'Switch PSoC target bus between P3 VDDD, SIO 1.8 V VCCD, and SIO 5.5 V-tolerant' },
  { tool: 'proglab', command: 'map / unmap', args: 'Crossbar', description: 'Print active 6-wire crossbar pin map & PROT mask, or reset 1:1' },
  { tool: 'proglab', command: 'md <hex_addr> [cnt] / mw <addr> <val>', args: 'SWD / SPI25', description: 'Read 1..32 words or write a 32-bit word via SWD (or bytes via SPI25)' },
  { tool: 'proglab', command: 'halt / run / rst / boot <0|1>', args: 'Core control', description: 'Halt/resume Cortex-M DHCSR, pulse nRST 60 ms, or toggle BOOT0 into ROM ISP' },
  { tool: 'proglab', command: 'jtag / spi / i2c / i2cscan / 1wscan', args: 'Raw buses', description: 'Manual JTAG IR/DR shifts, SPI transfers, I2C register reads & multi-V scans' },
  // psoc_cli.py
  { tool: 'psoc_cli', command: 'psoc_cli.py --selftest', args: 'Offline', description: 'Verify CRC-16 (0x29B1), frame builder, SWD header & 100 B Pin-Scout struct' },
  { tool: 'psoc_cli', command: 'psoc_cli.py uniprobe-auto', args: '[--bus sio|p3] [--allsig]', description: 'Auto-discover protocol & program g_pbus_map[6] directly from Linux PC' },
  { tool: 'psoc_cli', command: 'psoc_cli.py nrf52-scout', args: '[--watch] [--auto]', description: 'Run RingNet Pin-Scout from PC and stream live P0.xx edge changes' },
  { tool: 'psoc_cli', command: 'psoc_cli.py usb-mode', args: '<rpc|serprog|bitbang|sump|buspirate>', description: 'Switch PSoC USB CDC tool personality (hold SW2 1 s on PSoC to return to RPC)' },
  { tool: 'psoc_cli', command: 'psoc_cli.py glitch / lcr / jtagulator', args: 'Lab & Hacking', description: 'Fire 16.67 ns crowbar glitch, run coherent I/Q Bode sweep, or scan JTAG/SWD/UART' },
  // USB CDC Personalities
  { tool: 'usb_modes', command: '0: USB_MODE_RPC', args: 'Default (0xAA 0x55)', description: 'Native CRC-16 binary RPC for LPC1788 apps (PSOC LAB, PROG LAB, RF NET, GDB) & psoc_cli.py' },
  { tool: 'usb_modes', command: '1: USB_MODE_SERPROG', args: 'flashrom -p serprog', description: 'Emulates PSoC5LP-UniProg SPI NOR programmer; hold SW2 (P6[1]) 1 s to exit' },
  { tool: 'usb_modes', command: '2: USB_MODE_BITBANG', args: 'OpenOCD remote_bitbang', description: 'JTAG bitbang over CDC; send Q (or hold SW2 1 s) to restore USB_MODE_RPC' },
  { tool: 'usb_modes', command: '3: USB_MODE_SUMP', args: 'sigrok / PulseView OLS', description: '16-ch 10 MHz max 32 KiB LA (1ALS / PSoC5LP-16CH); send Q or hold SW2 1 s to exit' },
  { tool: 'usb_modes', command: '4: USB_MODE_BUSPIRATE', args: '115200 8N1 ASCII shell', description: 'Interactive help, info, p3, sio1v8, sio5v, i2c, 1w, spi; type exit or rpc to return' },
  // GDB & HTTP
  { tool: 'gdb_http', command: 'gdb-multiarch fw.elf -ex "target remote 10.0.0.2:3333"', args: 'GDB RSP :3333', description: 'Supports monitor reset / reset halt / halt / resume / info, 6 FPB HW BPs & X binary load' },
  { tool: 'gdb_http', command: 'GET /screen.bmp | /dl?p=... | /api/cmd?c=ps', args: 'HTTP :80', description: 'On-demand 480x272 24-bit BMP capture, file download, remote NSH & /api/stop' },
  { tool: 'gdb_http', command: 'curl --data-binary @f.bin "http://10.0.0.2/upload?dir=/mnt/sdcard/fw&name=f.bin"', args: 'HTTP POST :80', description: 'Direct raw binary file upload to LPC1788 SD card over Ethernet' },
];

export const ERROR_CODES: ErrorEntry[] = [
  // PSoC RPC
  { subsystem: 'PSoC RPC', code: '0x00', symbol: 'PSOC_OK', meaning: 'Command succeeded (response cmd = cmd | 0x80)', fix: 'Normal completion.' },
  { subsystem: 'PSoC RPC', code: '0x01', symbol: 'PSOC_ERR_CRC', meaning: 'CRC-16/CCITT (0x1021) mismatch on PSoC RX', fix: 'Check USB cable, 4.7k I2C0 pullups, or UART2 115200 baud.' },
  { subsystem: 'PSoC RPC', code: '0x02', symbol: 'PSOC_ERR_CMD', meaning: 'Unimplemented command or sub-op', fix: 'Run ringtool.elf caps and confirm PSoC is flashed with FW v2.2.' },
  { subsystem: 'PSoC RPC', code: '0x04 / 0x06', symbol: 'PSOC_ERR_BUSY / TIMEOUT', meaning: 'Coprocessor engine busy or peripheral timed out', fix: 'Check I2C0 0x58 status bit0, SAR/DelSig routing, or target power.' },
  { subsystem: 'PSoC RPC', code: 'OFFLINE', symbol: 'NO PSOC FOUND', meaning: '/dev/ttyACM0, I2C0 0x58, and /dev/ttyS1 all failed CMD_PING', fix: 'Re-plug J2 -> J22, unplug J15 -> J3, hold PSoC SW2 1 s, or run ringtool.elf j15reset.' },
  // SWD /dev/prog
  { subsystem: 'SWD /dev/prog', code: '0x01 / 0x02', symbol: 'PROG_SWD_OK / WAIT', meaning: 'Valid ACK (001) or target busy wait-state', fix: 'Host retries WAIT up to 24–32 times automatically.' },
  { subsystem: 'SWD /dev/prog', code: '0x04', symbol: 'PROG_SWD_FAULT', meaning: 'SWD sticky fault in DP_CTRL_STAT', fix: 'Driver auto-writes DP_ABORT (0x1E); inspect target address/alignment.' },
  { subsystem: 'SWD /dev/prog', code: '0x80', symbol: 'PROG_SWD_PARITY', meaning: 'Read parity mismatch on SWDIO', fix: 'Check common GND, shorten jumpers, or switch to SPD:SLOW.' },
  { subsystem: 'SWD /dev/prog', code: '0x07', symbol: 'Floating High ACK', meaning: 'SWDIO stuck HIGH during turnaround', fix: 'Target unpowered, disconnected, or SWCLK/SWDIO swapped.' },
  // RingNet C50
  { subsystem: 'RingNet C50', code: 'cmd_status -2', symbol: 'PROTECTED_PIN_MASK', meaning: 'Attempted RCMD_GPIO_CTRL write to XTAL/NFC/RESET or SX1262 pin', fix: 'Only toggle unprotected P0 pins (amber pins in RF NET IO/SEN are locked).' },
  { subsystem: 'RingNet C50', code: 'sx_err 0x0100', symbol: 'PA_RAMP_ERR', meaning: 'SX1262 PA overload or rail brownout during TX', fix: 'Lower TX power to <= +14 dBm when powered from J15-2, or use external supply.' },
  { subsystem: 'RingNet C50', code: 'sx_err 0x0010', symbol: 'IMG_CALIB_ERR', meaning: 'SX1262 image calibration band mismatch', fix: 'Re-issue RCMD_LORA_CFG or RCMD_SPEC_CFG for the active band.' },
  { subsystem: 'RingNet C50', code: 'NON-NRF52', symbol: 'J15 non-nRF52 target', meaning: 'Safety guard rswd_is_nrf52() saw CTRL-AP IDR != 0x02880000 (usually PSoC still on J15 -> J3)', fix: 'Unplug J15 -> J3, run ringtool.elf j15reset, wire J15 -> CN1 or pass --psoc.' },
  { subsystem: 'RingNet C50', code: 'APPROTECT', symbol: 'APPROTECT=LOCKED', meaning: 'nRF52 readback protection active (AHB-AP locked)', fix: 'Run ringtool.elf unlock (or RF NET -> LINK -> UNLOCK AP) for CTRL-AP ERASEALL.' },
  { subsystem: 'RingNet C50', code: 'NO RFNT', symbol: 'No RFNT magic', meaning: 'nRF52 SRAM 0x20004000 does not hold 0x52464E54', fix: 'Flash ring_c50_radio.bin via ringtool.elf flash or RF NET -> LINK -> FLASH RADIO.' },
  // PROG / PSOC UI
  { subsystem: 'PROG / PSOC UI', code: 'ROW N FAIL', symbol: 'PSOC5 ROW N FAIL SR=XX', meaning: 'PSoC 5LP SPC flash row programming error', fix: 'Power-cycle target, verify J15-14 -> J3-10 XRES wire, and use SPD:SLOW.' },
  { subsystem: 'PROG / PSOC UI', code: '[SAT!]', symbol: 'DMM Saturation', meaning: 'DelSig/SAR input clipped at or above reference', fix: 'Switch RNG:VDDA or lower PGA GAIN (8x -> 1x).' },
  { subsystem: 'PROG / PSOC UI', code: 'FAIL MASK', symbol: 'FAIL MASK=0xXXXX', meaning: 'Digital DIP IC test failed on pins matching 16-bit mask', fix: 'Check pin 1 orientation (bit0=pin1 .. bit15=pin16) and socket seating on P4/P5.' },
  { subsystem: 'PROG / PSOC UI', code: 'NO SYNC', symbol: 'STM32/LPC ISP / AVR ISP', meaning: 'Target bootloader or SPI ISP did not synchronize', fix: 'Verify JP6 jumpers (1-2, 3-4, 5-6 closed), UART2 TX/RX crossover, BOOT0, or SPD:SLOW.' },
  // GDB / HTTP / Wi-Spy
  { subsystem: 'GDB / HTTP / Wi-Spy', code: 'E01 / E02', symbol: 'GDB RSP Error', meaning: 'E01: memory read failed or all 6 ARM FPB slots full; E02: malformed write packet', fix: 'Halt target (monitor halt) or clear a breakpoint (z0/z1).' },
  { subsystem: 'GDB / HTTP / Wi-Spy', code: 'ERR:<errno>', symbol: 'Wi-Spy USB HID Error', meaning: 'POSIX errno on /dev/wispy0 (2=ENOENT, 19=ENODEV, 5=EIO)', fix: 'Reseat Wi-Spy on J22 / hub and tap RECFG in wispy.elf.' },
  { subsystem: 'GDB / HTTP / Wi-Spy', code: '0x07 NAK', symbol: 'Serprog NAK', meaning: 'Unsupported Serprog command or O_SPIOP rdlen > 512 B', fix: 'Check flashrom chunk/bus options; hold PSoC SW2 1 s to return to RPC.' },
];

export const RUNBOOK_BLOCKS: RunbookBlock[] = [
  {
    id: 'build-psoc',
    title: '01. Build PSoC 5LP Firmware v2.2 & Self-Test',
    subtitle: 'Runs offline CRC-16/struct self-test, compiles bare-metal Cortex-M3 binary (48,540 B), and stages to SD pack.',
    command: `python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest
make -C /home/bg9211014/lpc1788_workspace/psoc5lp_coproc clean all
cp -f /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc5lp_coproc.bin \\
      /home/bg9211014/lpc1788_workspace/sdcard_pack/fw/psoc5lp_coproc.bin`,
  },
  {
    id: 'build-ring',
    title: '02. Build RingNet C50 Dual-Radio v2 & Pin-Scout',
    subtitle: 'Compiles ring_c50_radio.bin (11,348 B) and ring_c50_scout.bin (3,308 B) and stages both to /sdcard_pack/fw/.',
    command: `make -C /home/bg9211014/lpc1788_workspace/ring_c50_fw/radio clean all
make -C /home/bg9211014/lpc1788_workspace/ring_c50_fw/scout clean all
cp -f /home/bg9211014/lpc1788_workspace/ring_c50_fw/radio/ring_c50_radio.bin \\
      /home/bg9211014/lpc1788_workspace/sdcard_pack/fw/ring_c50_radio.bin
cp -f /home/bg9211014/lpc1788_workspace/ring_c50_fw/scout/ring_c50_scout.bin \\
      /home/bg9211014/lpc1788_workspace/sdcard_pack/fw/ring_c50_scout.bin`,
  },
  {
    id: 'build-elfs',
    title: '03. Build SD-Card ELFs & Verify 91-Symbol Closure',
    subtitle: 'Compiles relocatable Thumb-2 ELFs with nuttx_reloc.ld and verifies zero unresolved symbols vs apps/sdcard_syms.txt.',
    note: 'Do NOT run build_ui_sdcard_catalog.sh. Avoid unexported libc calls (strtoul, memcmp, strdup, isxdigit, fputc).',
    command: `cd /home/bg9211014/lpc1788_workspace
for name in rfnet ringtool progstudio psoclab wispy launcher usbinfo httpd gdbstub; do
  arm-none-eabi-gcc -Os -mcpu=cortex-m3 -mthumb -mlong-calls -fno-common -Wall -Wextra \\
    -Iapps_elf_ui -Inuttx/include -Iapps/include \\
    -c "apps_elf_ui/\${name}.c" -o "/tmp/\${name}.o"
  arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main \\
    "/tmp/\${name}.o" -o "sdcard_pack/bin/\${name}.elf"
done
comm -23 \\
  <(arm-none-eabi-nm -u sdcard_pack/bin/*.elf | awk '$1 == "U" {print $2}' | LC_ALL=C sort -u) \\
  <(LC_ALL=C sort -u apps/sdcard_syms.txt)`,
  },
  {
    id: 'build-nuttx',
    title: '04. Rebuild NuttX 13.1.1 Kernel & Flash via ISP (57600)',
    subtitle: 'Links 91-symbol g_symtab, checks <= 524,288 B flash budget (491,088 B), and flashes over /dev/ttyUSB0.',
    note: 'Close picocom before flashing. 57600 baud is mandatory on this FTDI/12 MHz board; press SW1 after verify.',
    command: `make -C /home/bg9211014/lpc1788_workspace/nuttx -j$(nproc) \\
  SYMTABEXT="-a /home/bg9211014/lpc1788_workspace/apps/sdcard_syms.txt"
stat -c %s /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin
arm-none-eabi-nm /home/bg9211014/lpc1788_workspace/nuttx/nuttx | grep -E "g_nsymbols|g_symtab"
lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000`,
  },
  {
    id: 'deploy-eth',
    title: '05. Deploy Over Ethernet (10.0.0.1:8000 -> 10.0.0.2)',
    subtitle: 'Serve sdcard_pack on Kali and fetch into /mnt/sdcard/ over Telnet NSH (keep lines <= 78 chars) or HTTP POST.',
    command: `# On Kali host (10.0.0.1):
python3 -m http.server 8000 -d /home/bg9211014/lpc1788_workspace/sdcard_pack

# On LPC1788 NSH (telnet 10.0.0.2 23) — <= 78 chars per line:
wget -o /mnt/sdcard/bin/rfnet.elf http://10.0.0.1:8000/bin/rfnet.elf
wget -o /mnt/sdcard/fw/ring_c50_radio.bin http://10.0.0.1:8000/fw/ring_c50_radio.bin

# Or direct push when WEB DASH (httpd.elf -d) is active:
curl --data-binary @sdcard_pack/fw/psoc5lp_coproc.bin \\
  "http://10.0.0.2/upload?dir=/mnt/sdcard/fw&name=psoc5lp_coproc.bin"`,
  },
];

export interface BenchPhotoEvidence {
  id: string;
  title: string;
  tag: 'PCB' | 'LCD';
  url: string;
  caption: string;
  findings: string[];
}

export interface CaptionCallLandmark {
  designator: string;
  component: string;
  status: 'Verified on PCB' | 'Verify Passively' | 'Reported (Unverified)';
  location: string;
  notes: string;
}

export interface CaptionCallRunbookStep {
  id: string;
  phase: string;
  title: string;
  toolPath: string;
  summary: string;
  caution?: string;
  commands: string;
}

export const CAPTIONCALL_PHOTOS: BenchPhotoEvidence[] = [
  {
    id: 'pcb-overview',
    title: '2015 CaptionCall 67TB Mainboard Overview',
    tag: 'PCB',
    url: '/assets/aistudio/IMG_20261209_173208858_bf7efb73.jpg',
    caption: 'Full view of the "© 2015 CAPTIONCALL" mainboard showing eMMC, heatsinked SoC, Ethernet RJ45, and J5/J19/J9 headers.',
    findings: [
      'SanDisk SDIN7DP2-4G (4 GB eMMC) visually confirmed directly left of the black SoC heatsink.',
      'J5 is the open white 4-pin vertical shrouded header immediately below the eMMC, beside GND5 and 2-pos DIP switch SW1 (ON CTS).',
      'J19 (4-pin unpopulated row above J5) and J9 (10-pin 2x5 unpopulated ARM JTAG footprint below SW1) are visible.',
      'Shielded RJ45 Ethernet jack sits right beside the black RJ11 phone jack — enables direct 10.0.0.3/24 LAN integration with LPC1788 (10.0.0.2).',
    ],
  },
  {
    id: 'pcb-right-j23',
    title: 'Right Edge: J1527FPCV1-67T Touch Flex & J23 Harness',
    tag: 'PCB',
    url: '/assets/aistudio/IMG_20261209_173212368_dc8bd50a.jpg',
    caption: 'Close-up proving J23 is an occupied 3-wire factory harness (blue/red/yellow) to the J1/ANT sub-board — NOT the UART header.',
    findings: [
      'J23 (3-pin white connector) carries blue/red/yellow wires down to the bottom-right green board labeled J1 / ANT — do NOT treat J23 as UART.',
      'Top black flex cable J1527FPCV1-67T prints its exact 10-pin I2C capacitive touch pinout: 2:VDD, 4:GND, 5:INT, 8:SCL, 9:SDA, 10:REST.',
      'Middle 40-pin copper flex drives the 7-inch LCD panel.',
    ],
  },
  {
    id: 'pcb-side-flex',
    title: 'LCD Flex & J23 Side Profile',
    tag: 'PCB',
    url: '/assets/aistudio/IMG_20261209_173227471_cd404917.jpg',
    caption: 'Side view of the Txd 7-inch LCD ribbon flex and J23 3-wire lead entering the display carrier frame.',
    findings: [
      'Confirms the 3-wire J23 cable routes toward the front bezel / ANT module rather than a debug UART.',
      'Shows clearance available around the mainboard perimeter for routing a slim 3-wire J5 TTL serial tap.',
    ],
  },
  {
    id: 'lcd-prog-main',
    title: 'LPC1788 PROG STUDIO Capture (PSOC:P3 · 0 mV)',
    tag: 'LCD',
    url: '/assets/aistudio/IMG_20261209_204627915_HDR_7e40cb87.jpg',
    caption: 'Live bench photo showing why no CaptionCall UART traffic was captured: PROG STUDIO was scanning PSOC:P3 and measured 0 mV.',
    findings: [
      'Green transport button is set to PSOC:P3, scanning P3[0..5] — NOT SIO P12 and NOT LPC1788 J15 UART2.',
      'AUTO->UART [P3 0mV] ID=00002580 means 0 mV idle voltage on P3[0..5] (floating/grounded line, false 9600/0x2580 trigger).',
      'P3-MV @115200 RX(64 B): 00 00 00 00 confirms RX is stuck low (0 V) — a live 3.3 V TTL UART TX pin idles HIGH (~3.3 V).',
    ],
  },
  {
    id: 'lcd-prog-term',
    title: 'LPC1788 PROG STUDIO [TERM] Capture (Zero-Filled RX)',
    tag: 'LCD',
    url: '/assets/aistudio/IMG_20261209_204610973_HDR_50e47032.jpg',
    caption: 'Repeated UNIPROBE AUTO-SCANNING (P3[0..5]) mapping TDO=P3.5 at 0 mV with zero-filled RX buffers.',
    findings: [
      'Confirms zero CaptionCall bytes have arrived on P3[0..5] yet.',
      'Fix: First verify J5 pins passively with PSoC LAB DMM (P0[6..7]) or LA16 (P4[0..3]) against GND5, then wire verified J5 TX/RX/GND to LPC1788 native hardware UART2 (J15-7/8 + J15-1) for lossless 115200 8N1.',
    ],
  },
];

export const CAPTIONCALL_LANDMARKS: CaptionCallLandmark[] = [
  {
    designator: 'J5 (5-Pin)',
    component: '5-Pin White Shrouded Vertical Header (ttymxc1 115200 8N1)',
    status: 'Verified on PCB',
    location: 'Lower-left PCB, directly below SanDisk eMMC & next to GND5 / SW1',
    notes: '100% VERIFIED LIVE (2-way Bonanza U-Boot >): Pin 1 = GND, Pin 3 = Phone RX, Pin 4 = Phone TX (3.33 V idle, ttymxc1 115200 8N1). Boot via rdinit=/bin/sh (embedded initramfs, no root=).',
  },
  {
    designator: 'GND5 / GND2',
    component: 'Exposed Ground Test Pads',
    status: 'Verified on PCB',
    location: 'GND5 immediately above J5; GND2 near lower-right edge',
    notes: 'Verified common ground reference points.',
  },
  {
    designator: 'SW1 (ON CTS)',
    component: '2-Position Micro DIP Switch',
    status: 'Verified on PCB',
    location: 'Immediately right of J5, left of SoC heatsink',
    notes: 'Factory position boots Image 1 (Linux-BSP10.15-CC2.1.12.9) from eMMC mmc3 block 4608.',
  },
  {
    designator: 'SEM04G (eMMC)',
    component: 'SanDisk SDIN7DP2-4G · 3.68 GiB eMMC (mmcblk0)',
    status: 'Verified on PCB',
    location: 'Left of black SoC heatsink',
    notes: 'Partitions: p1 p2 p3 p4 < p5 p6 >. Dual A/B kernel slots: Image 1 @ blk 4608 (CC2.1.12.9, 15.9 MB) & Image 2 @ blk 70656 (CC2.1.12.8).',
  },
  {
    designator: 'J23',
    component: '3-Pin White Connector (Blue/Red/Yellow)',
    status: 'Verified on PCB',
    location: 'Right edge below LCD flex -> routes to J1 / ANT mini-board',
    notes: 'Occupied factory harness to J1/ANT — NOT the debug UART header.',
  },
  {
    designator: 'J9 (2x5 Active)',
    component: '10-Pin ARM JTAG Footprint (Live Voltages)',
    status: 'Verified on PCB',
    location: 'Unpopulated 2x5 header below SW1',
    notes: 'Confirmed active with live voltages (NOT cut). Unbrick/OpenOCD path if needed.',
  },
  {
    designator: 'J19 (Cut)',
    component: 'Unpopulated 4-Pin Row (Traces Cut)',
    status: 'Verified on PCB',
    location: 'Directly above J5',
    notes: 'Confirmed as the only cut header on this 2015 board.',
  },
  {
    designator: 'J1527FPCV1-67T',
    component: '10-Pin Capacitive Touch FPC (ft5x06)',
    status: 'Verified on PCB',
    location: 'Upper-right PCB edge',
    notes: 'Verified driver: ft5x06 (input2) on 1024x600@60 RGB666 LVDS panel (fbmem=28M). Flex: 2:VDD, 4:GND, 5:INT, 8:SCL, 9:SDA, 10:REST.',
  },
  {
    designator: 'F1 (Beside S1)',
    component: 'Shrouded Black Telecom Fuse (NOT USB)',
    status: 'Verified on PCB',
    location: 'Adjacent to S1 — J22 Micro-USB & J12 microSD are unpopulated pads',
    notes: 'There are NO populated USB ports on the 67TB PCB. Move files & bridge instruments over Wi-Fi or Ethernet (10.0.0.3/24).',
  },
  {
    designator: 'SoC / OS / Boot',
    component: 'i.MX6DL (2-Core @ 792 MHz) · Debian 13 Trixie · Linux 6.12.121',
    status: 'Verified on PCB',
    location: '1 GB DDR3 + 384 MiB zram0 · 2.2G / 3.5G eMMC (66%, 1.2G free)',
    notes: 'Live 1024x600 touch XFCE desktop (bonanza/bonanza), Mosquitto :1883, noVNC :6080, 121.5 dB SPL safe-mute audio interlock. Factory Slot 1 (mmcblk1p3) untouched + SHA-256 backups on PC.',
  },
];

export const CAPTIONCALL_RUNBOOK: CaptionCallRunbookStep[] = [
  {
    id: 'cc-phase-1',
    phase: 'PHASE 1 · PASSIVE DISCOVERY (ZERO CONTENTION)',
    title: 'Identify Exact J5 Pinout Using PSoC 5LP DMM & LA16',
    toolPath: 'PSOC LAB -> DMM (P0[6..7]) & DIGI LA16 (P4[0..3])',
    summary: 'Never assume J5 pin order or drive PSoC P12[7] (strong-high TX) into an unknown pin. Measure all 4 pins of J5 passively against GND5, then capture a boot burst on LA16.',
    caution: 'PSoC LAB software UART sets P12[7] strong-high on init. Use passive DMM (P0[6..7]) or passive LA16 inputs (P4[0..3]) first — zero output drivers attached.',
    commands: `# 1. Phone OFF: Check continuity from each J5 pin (1..4) to GND5 -> marks J5 GND.
# 2. Phone ON (12V barrel): Measure each J5 pin vs GND5 using PSOC LAB -> DMM (P0[6]=+, P0[7]=GND5):
#    - 0.00 V               -> GND
#    - Steady 3.3 V or 5.0V -> VCC (LEAVE DISCONNECTED!)
#    - ~3.3 V idle, dips on boot -> Phone TX (i.MX6 -> LPC/PSoC)
#    - Floating / weak pull, no boot dips -> Phone RX (LPC/PSoC -> i.MX6)
#
# 3. Optional 100% Passive Boot Capture on CY8CKIT-050B LA16:
#    Wire J5 pins 1..4 -> PSoC P4[0..3] (through 470Ω breadboard resistors) + GND5 -> VSSD.
#    Open PSOC LAB -> DIGI -> LA16 (16384 pts, UART decoder) and power-cycle 67TB.
#    The pin showing crisp 115200 8N1 ASCII ("U-Boot ...") is confirmed Phone TX.`,
  },
  {
    id: 'cc-phase-2',
    phase: 'PHASE 2 · LIVE CONSOLE FROM LPC1788',
    title: 'Connect Verified J5 UART to LPC1788 Hardware UART2 (J15-7/8)',
    toolPath: 'LPC1788 J15-1/7/8 (/dev/ttyS1) -> uartmon.elf or PROG LAB (LINK:J15)',
    summary: 'Use LPC1788 native hardware UART2 instead of PSoC bit-banged P3-MV software UART so full 115200 8N1 U-Boot and Linux kernel boot logs stream cleanly with zero dropped bytes.',
    caution: 'Verify LPC1788 Base Board JP6 jumpers (1-2, 3-4, 5-6) are closed. Leave J5 VCC disconnected. Keep phone powered from its own 12V DC jack.',
    commands: `# 3-Wire Hardware UART2 Hookup (470Ω series-protected by R100/R101 on LPC1788):
#   67TB J5 GND  <->  LPC1788 J15-1 (GND)
#   67TB J5 TX   -->  LPC1788 J15-7 (P0.11 UART2 RX, R100 470Ω)
#   67TB J5 RX   <--  LPC1788 J15-8 (P0.10 UART2 TX, R101 470Ω)
#   67TB J5 VCC  ---  DO NOT CONNECT
#
# On LPC1788 480x272 Touchscreen:
#   Option A: Launch UART2 RS (uartmon.elf) — 115200 8N1 live RX + touch keyboard TX
#   Option B: Launch PROG LAB -> tap LINK until LINK:J15 -> UART -> [TERM]
#
# Or bridge /dev/ttyS1 directly from Kali over Telnet NSH (10.0.0.2:23):
nsh> stty -F /dev/ttyS1 115200 raw -echo
nsh> cat /dev/ttyS1`,
  },
  {
    id: 'cc-phase-3',
    phase: 'PHASE 3 · BOOTLOADER & NON-DESTRUCTIVE BACKUP',
    title: 'Capture U-Boot Env & Back Up /dev/mmcblk0 Partitions First',
    toolPath: '67TB U-Boot / Linux Serial Shell over LPC1788 UART2',
    summary: 'Confirm exact SoC, RAM, kernel version, and partition table on your specific 2015 board before writing a single byte to eMMC.',
    caution: 'Always dump factory kernel & rootfs partitions to USB/SD or over Ethernet before patching kernel1. Never flash third-party images blindly without verifying your board revision.',
    commands: `# At U-Boot prompt (interrupt countdown on J5 UART2):
printenv
mmc info
mmc part

# Once in Linux shell (root login or U-Boot bootargs init=/bin/sh):
uname -a
cat /proc/cpuinfo
cat /proc/partitions
lsblk

# Mandatory full backup of factory kernel partition before ANY modification:
dd if=/dev/mmcblk0p3 of=/tmp/kernel1_factory.img bs=1M
sha256sum /tmp/kernel1_factory.img`,
  },
  {
    id: 'cc-phase-4',
    phase: 'PHASE 4 · EXTERNAL DEBIAN ARMHF ROOTFS',
    title: 'Stage Debian armhf on External 32 GB USB/SD & Patch Watchdog',
    toolPath: 'Kali Host (debootstrap) + 67TB Linux Chroot',
    summary: 'Host full Debian armhf userspace (Xorg fbdev, i3wm/IceWM, Python 3, gdb-multiarch, sigrok) on external ext4 storage so internal eMMC stays recoverable.',
    commands: `# On 67TB Linux shell (external ext4 drive on /dev/sda1):
mkdir -p /mnt/debian
mount /dev/sda1 /mnt/debian
mount -t proc  /proc     /mnt/debian/proc
mount -t sysfs /sys      /mnt/debian/sys
mount -o bind  /dev      /mnt/debian/dev
mount -o bind  /dev/pts  /mnt/debian/dev/pts
chroot /mnt/debian /bin/bash

# Inside Debian armhf chroot — install bench client tools:
apt update && apt install -y python3 python3-serial curl telnet gdb-multiarch xorg i3`,
  },
  {
    id: 'cc-phase-5',
    phase: 'PHASE 5 · FULL LPC/5LP BENCH INTEGRATION',
    title: 'Join 10.0.0.x/24 Bench LAN (10.0.0.3) + Out-of-Band Serial + USB',
    toolPath: '67TB RJ45 (10.0.0.3) <-> LPC1788 (10.0.0.2) <-> Kali (10.0.0.1)',
    summary: 'Turn the 7-inch Quad-Core 67TB into a native workstation display, RF/Meshtastic control terminal, and debugger client for the entire LPC1788 + PSoC 5LP + RingNet C50 bench.',
    commands: `# 1. On CaptionCall 67TB (RJ45 connected to bench Ethernet switch):
ip addr add 10.0.0.3/24 dev eth0
ip link set eth0 up
ping -c 3 10.0.0.2

# 2. Control RingNet C50 & LPC1788 remotely from the 7-inch 67TB screen:
telnet 10.0.0.2 23                    # Run ringtool.elf radio spec / mesh / meshtx
curl -o /tmp/lpc.bmp http://10.0.0.2/screen.bmp   # Grab live LPC1788 LCD frame
gdb-multiarch fw.elf -ex "target remote 10.0.0.2:3333"

# 3. Direct PSoC 5LP USB control from 67TB USB Host (optional):
#    Plug CY8CKIT-050B J2 -> 67TB USB Host -> run psoc_cli.py directly on the 7" screen!
# 4. Keep LPC1788 J15-7/8 <-> 67TB J5 wired as an always-on out-of-band BMC recovery console.`,
  },
];

// ============================================================================
// 2026-12-12 Live CaptionCall 67TB (Debian 13 Trixie / 6.12.121) & Wideband SDR
// ============================================================================

export interface BonanzaControl {
  control: string;
  action: string;
  effect: string;
  safety?: boolean;
}

export interface BonanzaDashboardTab {
  app: 'Bonanza Bench Deck' | 'Hardware Control Center';
  tab: string;
  summary: string;
  highlights: string;
}

export interface BonanzaSoftwareTier {
  tier: string;
  category: string;
  packages: string[];
  notes: string;
}

export interface WidebandSdrPreset {
  id: string;
  label: string;
  freqMhz: string;
  mode: string;
  band: 'HF / SWL' | 'VHF' | 'UHF' | 'L-Band';
  antenna: string;
  decodeHint: string;
  cliCmd: string;
}

export interface PsocLinkMethod {
  id: 'A' | 'B' | 'C' | 'D';
  name: string;
  badge: string;
  transport: string;
  safetyLevel: 'Safest · Zero 67TB Wires' | 'Bench LAN · Zero 67TB Wires' | 'Direct 3.3 V Check Required';
  bestFor: string;
  wiring: string[];
  cliCommand: string;
  caution?: string;
}

export interface EnclosurePhase {
  phase: string;
  cost: string;
  title: string;
  summary: string;
  steps: string[];
  guardrail: string;
}

export interface BonanzaCliGroup {
  id: string;
  title: string;
  host: 'CaptionCall 67TB (10.0.0.3)' | 'Host Linux PC (10.0.0.1)';
  description: string;
  commands: string;
}

export const BONANZA_KEYPAD_CONTROLS: BonanzaControl[] = [
  { control: 'Rotary Dial', action: 'Turn left / right', effect: 'System Volume Down / Up' },
  { control: 'Caption + Dial', action: 'Hold Caption, turn knob', effect: 'Adjust LCD Backlight (0..13/19, capped at 160/255 under 169/255 thermal ceiling)' },
  { control: '# + Dial', action: 'Hold #, turn knob', effect: 'Mouse Scroll Wheel (scroll web pages, PDFs, terminals, logs)' },
  { control: 'Caption Button', action: 'Short tap', effect: 'Open Applications Menu (Whisker Menu)' },
  { control: 'Caption Button', action: 'Long press (>= 0.65 s)', effect: 'Open Bonanza Hardware Control Center' },
  { control: 'Speaker Button', action: 'Short tap', effect: 'Show / Hide Onboard On-Screen Keyboard in any app' },
  { control: 'Speaker Button', action: 'Long press (>= 0.65 s)', effect: 'Emergency Safe Audio Mute (immediately powers down Speaker & Headphone amps)', safety: true },
  { control: '0 – 9 Keypad', action: 'Press', effect: 'Types digits 0 – 9 directly' },
  { control: '* Key', action: 'Short tap / Long (>= 0.65 s)', effect: 'Short tap: Enter · Long press: Tab' },
  { control: '# Key', action: 'Short tap', effect: 'Backspace key' },
];

export const BONANZA_DASHBOARDS: BonanzaDashboardTab[] = [
  {
    app: 'Bonanza Bench Deck',
    tab: '1 · PSoC 5LP Lab',
    summary: 'Multi-transport selector (Auto, I2C2 0x58, UART4, USB ACM, TCP 10.0.0.1:5050, Via LPC1788 10.0.0.2).',
    highlights: 'Ping, SysInfo, 16x2 LCD text, LED3/4, UniProbe SENSE/AUTO/MAP, SIO voltage modes, DMM, Component ID, DIP IC Auto, LCR Bode & guarded USB mode switcher.',
  },
  {
    app: 'Bonanza Bench Deck',
    tab: '2 · LPC1788 Console',
    summary: 'Live 10.0.0.2 online indicator (optional green_caption_led mirror) and 78-char safe NSH runner.',
    highlights: 'Opens Web Dashboard (:80), grabs /screen.bmp into feh, launches NSH Telnet (:23), GDB :3333 hint, ringtool caps/radio/j15reset.',
  },
  {
    app: 'Bonanza Bench Deck',
    tab: '3 · RF Spectrum',
    summary: 'Dark Cairo spectrum chart with yellow Peak-Hold curve across RingNet C50 and Wideband SDR Hub (:8090).',
    highlights: '902–928 MHz SX1262, 2.4 GHz nRF52, 9 Wideband SDR presets, Auto 2.5 s refresh, Web Waterfall (:8090), SDR->POCSAG/DTMF, SDR->APRS, spectool, linssid, wavemon, gpredict.',
  },
  {
    app: 'Bonanza Bench Deck',
    tab: '4 · LoRa & MQTT',
    summary: 'RingNet C50 US915 Meshtastic presets (LongFast/MedFast/ShortFast), Repeater ON/OFF, active BLE scan.',
    highlights: 'Local Mosquitto broker (10.0.0.3:1883) subscribes to bonanza/mesh/#, logs SQLite ~/bench_mesh.db, flashes blue_caption_led on RX + ESP32-D esptool/gtkterm.',
  },
  {
    app: 'Bonanza Bench Deck',
    tab: '5 · Phone & Apps',
    summary: 'Opt-in Handset Hook Router (OFF by default for safe mute), VoIP & DSP launchers, Host PC SSHFS mount.',
    highlights: 'baresip SIP, multimon-ng (DTMF/POCSAG/AFSK1200), direwolf APRS, cava, audacious, /home/bonanza/host_bench SSHFS, remmina, pulseview, xournalpp, geany, zathura.',
  },
  {
    app: 'Hardware Control Center',
    tab: 'System & Perf',
    summary: 'Live i.MX6 SoC temperature, CPU governor (ondemand/performance/powersave), VNC + noVNC (:6080) toggle.',
    highlights: 'VNC/noVNC defaults OFF to preserve 1 GB DDR3 + 384 MiB zram0 headroom; quick reboot controls.',
  },
  {
    app: 'Hardware Control Center',
    tab: 'Display & LEDs',
    summary: 'Safe LCD backlight slider (<= 13/19 = 160/255 thermal cap) and all 8 physical board LEDs.',
    highlights: 'Controls keypad_backlight_led, blue/green/red_caption_led, warning_led, speaker_blue/red/green & PWM 1..3.',
  },
  {
    app: 'Hardware Control Center',
    tab: 'Audio & Safety',
    summary: '121.5 dB SPL amplifier safety interlock: always boots muted at -20 dB safe gain.',
    highlights: 'Explicit routing for Safe Mute, Handset, Speakerphone, Neckloop T-Coil, PSTN DAA, BT SCO + explicit unlock before full gain.',
  },
  {
    app: 'Hardware Control Center',
    tab: 'PSTN & Bench',
    summary: 'Live DAA line sensors (hook_switch, line_in_use, dead_line, ring_detect, polarity) & timed 30 s line seize.',
    highlights: 'Instant Release ON-HOOK, Open Bench Deck, Open User Guide, Terminal, Serial, Wi-Fi, Bluetooth & System Monitor.',
  },
];

export const BONANZA_SOFTWARE_TIERS: BonanzaSoftwareTier[] = [
  {
    tier: 'Tier 1',
    category: 'Bench Notes, Docs, Remote & Network',
    packages: ['zathura', 'xournalpp', 'geany', 'mc', 'ncdu', 'sshfs', 'remmina', 'tigervnc-viewer', 'gtkterm', 'picocom', 'minicom', 'socat', 'linssid', 'wavemon', 'nmap', 'tshark', 'iperf3'],
    notes: 'Touch handwriting notes, datasheet PDFs, Host PC workspace mount (/home/bonanza/host_bench), Wi-Fi channel plots & packet capture.',
  },
  {
    tier: 'Tier 2–3',
    category: 'MCU Flashers, Debuggers & Logic Analyzers',
    packages: ['esptool', 'openocd', 'gdb-multiarch', 'avrdude', 'stm32flash', 'pulseview', 'sigrok-cli'],
    notes: 'Connects gdb-multiarch to LPC1788 :3333, flashes ESP32/AVR/STM32, and decodes 16-ch PSoC SUMP traces in PulseView.',
  },
  {
    tier: 'Tier 4',
    category: 'RF, Spectrum, LoRa & MQTT Telemetry',
    packages: ['mosquitto', 'mosquitto-clients', 'python3-paho-mqtt', 'spectools', 'rtl-sdr', 'aircrack-ng', 'gpredict'],
    notes: 'Always-on 10.0.0.3:1883 MQTT broker, Wi-Spy spectool_curses/net, SDR utilities & real-time orbital satellite tracker.',
  },
  {
    tier: 'Tier 5',
    category: 'SIP Telephony, Packet Radio & Media',
    packages: ['baresip', 'baresip-gtk', 'multimon-ng', 'direwolf', 'audacious', 'cava', 'mpv', 'yt-dlp', 'ffmpeg', 'sox'],
    notes: 'Safe handset VoIP calling, live DTMF/POCSAG/AFSK1200 audio decoding, APRS TNC & audio spectrum visualizer.',
  },
];

export const WIDEBAND_SDR_PRESETS: WidebandSdrPreset[] = [
  {
    id: 'hf_am_swl',
    label: 'HF / SWL 40m',
    freqMhz: '7.200',
    mode: 'AM',
    band: 'HF / SWL',
    antenna: 'Port B: Powered JFET Whip (STRICTLY RX-ONLY, 500 kHz – 30 MHz)',
    decodeHint: 'RTL-SDR Blog V4 native R828D upconverter (V3 uses Q-branch direct sampling)',
    cliCmd: 'bonanza-sdr-client sweep --preset hf_am_swl',
  },
  {
    id: 'fm_bcast',
    label: 'FM Broadcast',
    freqMhz: '98.100',
    mode: 'WBFM',
    band: 'VHF',
    antenna: 'Port A: V-Dipole / Discone',
    decodeHint: 'Quadrature WBFM -> 22050 Hz s16le PCM (/api/audio.raw). Unmute safely before --audio!',
    cliCmd: 'bonanza-sdr-client listen --preset fm_bcast --audio',
  },
  {
    id: 'airband_am',
    label: 'Airband Guard',
    freqMhz: '121.500',
    mode: 'AM',
    band: 'VHF',
    antenna: 'Port A: V-Dipole (~51 cm/leg) or Discone',
    decodeHint: 'Envelope AM demodulation for civil aviation VHF band (118–137 MHz)',
    cliCmd: 'bonanza-sdr-client tune airband_am',
  },
  {
    id: 'aprs_144',
    label: 'APRS Packet',
    freqMhz: '144.390',
    mode: 'NBFM',
    band: 'VHF',
    antenna: 'Port A: V-Dipole (~51 cm/leg)',
    decodeHint: 'Streams live NBFM demodulated PCM directly into direwolf AX.25/APRS TNC',
    cliCmd: 'bonanza-sdr-client decode-aprs',
  },
  {
    id: 'pocsag_152',
    label: 'POCSAG Pager',
    freqMhz: '152.480',
    mode: 'NBFM',
    band: 'VHF',
    antenna: 'Port A: V-Dipole / Discone',
    decodeHint: 'Pipes live /api/audio.raw into multimon-ng (POCSAG / FLEX / DTMF / AFSK1200)',
    cliCmd: 'bonanza-sdr-client decode-pocsag',
  },
  {
    id: 'noaa_wx',
    label: 'NOAA Weather',
    freqMhz: '162.550',
    mode: 'NBFM',
    band: 'VHF',
    antenna: 'Port A: V-Dipole / Discone',
    decodeHint: 'Continuous VHF weather broadcast — great receiver sanity check',
    cliCmd: 'bonanza-sdr-client tune noaa_wx',
  },
  {
    id: 'ism_433',
    label: 'ISM 433 MHz',
    freqMhz: '433.920',
    mode: 'OOK / AM',
    band: 'UHF',
    antenna: 'Port A: Mini Discone or V-Dipole (~16.5 cm/leg)',
    decodeHint: 'Weather sensors, TPMS & keyfobs (compatible with rtl_433 over rtl_tcp :1234)',
    cliCmd: 'bonanza-sdr-client sweep --preset ism_433',
  },
  {
    id: 'lora_915',
    label: 'LoRa / Mesh US915',
    freqMhz: '906.875',
    mode: 'LoRa',
    band: 'UHF',
    antenna: 'Port A: Security-Console 850–1950 MHz Ant or Mini Discone',
    decodeHint: 'Monitors RingNet C50 US915 Meshtastic OTA packets & local 902–928 MHz noise floor',
    cliCmd: 'bonanza-sdr-client sweep --preset lora_915',
  },
  {
    id: 'adsb_1090',
    label: 'ADS-B Aircraft',
    freqMhz: '1090.000',
    mode: '1090ES',
    band: 'L-Band',
    antenna: 'Port A: 850–1950 MHz Ant or V-Dipole (~6.8 cm/leg)',
    decodeHint: 'Aircraft transponder squitter band (1090 MHz) via rtl_tcp :1234',
    cliCmd: 'bonanza-sdr-client sweep --preset adsb_1090',
  },
];

export const PSOC_67TB_LINK_MODES: PsocLinkMethod[] = [
  {
    id: 'A',
    name: 'Method A · Host PC USB -> Ethernet TCP (:5050)',
    badge: 'Easiest & Safest Daily Setup',
    transport: 'TCP (Host 10.0.0.1:5050)',
    safetyLevel: 'Safest · Zero 67TB Wires',
    bestFor: 'Full-speed binary RPC (UniProbe, DMM, AWG, LCD, IC/ROM, LCR) with zero exposed wires near the 67TB motherboard.',
    wiring: [
      'Plug CY8CKIT-050B J2 Micro-USB into Host PC (/dev/ttyACM0).',
      'Run share_psoc_to_67tb.sh on Host PC (bridges /dev/ttyACM0 115200 8N1 <-> tcp://10.0.0.1:5050).',
      'In 67TB Bench Deck -> PSoC 5LP Lab, choose TCP (Host 10.0.0.1:5050) or Auto Probe.',
    ],
    cliCommand: 'psoc-cli -t tcp -p 10.0.0.1:5050 info',
  },
  {
    id: 'B',
    name: 'Method B · Via LPC1788 J22 USB Host (10.0.0.2)',
    badge: 'RF & RingNet Bench Setup',
    transport: 'Via LPC1788 (10.0.0.2)',
    safetyLevel: 'Bench LAN · Zero 67TB Wires',
    bestFor: 'When CY8CKIT-050B J2 is already plugged into LPC1788 J22 alongside Wi-Spy 2.4x and RingNet C50.',
    wiring: [
      'Keep CY8CKIT-050B J2 plugged into LPC1788 J22 (/dev/ttyACM0 on NuttX; remove temporary J15 -> J3 SWD wires).',
      'Verify httpd.elf -d (WEB DASH) is running on LPC1788 (launcher.elf shows WEB badge).',
      'Select Via LPC1788 (10.0.0.2) in 67TB Bench Deck (runs through ringtool.elf over LAN).',
    ],
    cliCommand: 'bonanza-hw bench && curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+caps"',
  },
  {
    id: 'C',
    name: 'Method C · Standalone Direct I2C2 (/dev/i2c-1 · 0x58)',
    badge: 'Standalone · No PC / LPC Needed',
    transport: 'I2C2 (0x58)',
    safetyLevel: 'Direct 3.3 V Check Required',
    bestFor: 'Running 67TB + PSoC 5LP completely standalone while keeping P12[2..7] free for Primary SIO UniProbe.',
    wiring: [
      'MANDATORY: Set CY8CKIT-050B J10 (VDDD) & J11 (VDDIO) jumpers to 3.3 V (NEVER 5 V!).',
      'Power CY8CKIT-050B separately — do NOT bridge VCC power rails to the 67TB.',
      'PSoC VSSD <-> 67TB GND · PSoC P12[0] (SCL) <-> 67TB I2C2 SCL · PSoC P12[1] (SDA) <-> 67TB I2C2 SDA.',
    ],
    cliCommand: 'psoc-cli -t i2c -p 1 ping && psoc-cli -t i2c -p 1 info',
    caution: 'NEVER use /dev/i2c-0 on 67TB — that bus drives the audio codec (0x0a) and touchscreen (0x38). Always use /dev/i2c-1 (I2C2)!',
  },
  {
    id: 'D',
    name: 'Method D · Standalone Direct UART4 (/dev/ttymxc3)',
    badge: 'Serial Auxiliary Link',
    transport: 'UART4 (/dev/ttymxc3)',
    safetyLevel: 'Direct 3.3 V Check Required',
    bestFor: 'Auxiliary 3.3 V serial console link (keeps J5 /dev/ttymxc1 free for U-Boot/Linux boot console).',
    wiring: [
      'MANDATORY: Verify VDDD = 3.3 V on CY8CKIT-050B J10/J11 first (never plug P7 ±12V RS-232!).',
      'Wire GND + 3.3 V TX/RX to 67TB &uart4 (/dev/ttymxc3 on CSI0_DAT12/13).',
      'Note: psoc5lp_coproc binary RPC listens primarily on USB CDC J2 & I2C0 0x58 — prefer Method A, B, or C for full binary RPC.',
    ],
    cliCommand: 'psoc-cli -t serial -p /dev/ttymxc3 ping',
    caution: 'Keep /dev/ttymxc1 (J5) reserved for U-Boot/Linux boot console.',
  },
];

export const ENCLOSURE_PHASES: EnclosurePhase[] = [
  {
    phase: 'Phase 1 · $0 On-Hand',
    cost: '$0 Today',
    title: 'RingNet 850–1950 MHz Antenna Mod + Single Bench Enclosure',
    summary: 'Replace the stock copper coil on RingNet C50 SX1262 with the security-console cellular antenna and house LPC1788 + CY8CKIT-050B + RingNet + optional ESP32-D inside one clean enclosure.',
    steps: [
      'RingNet SX1262 Coax Mod: Desolder helical coil; keep unshielded center & braid leads <= 2–3 mm (< 5 mm max); solder center -> feed pad, braid -> bottom rim of SX1262 shield can (1–2 s dwell); strain-relieve jacket.',
      'CY8CKIT J10/J11 = 3.3 V (pins 1–2) BEFORE wiring! Leave P0[2] and P0[4] open (SAR bypass caps).',
      'Internal Port D (P2) Link: Pin 34 (P12[0] SCL) -> J15-9 · Pin 33 (P12[1] SDA) -> J15-10 · Pin 37/40 (GND) -> J15-1.',
      'Internal Power Split (22 AWG): LPC1788 J23 Pin 1 (+5 V before D6) -> PSoC Port D Pin 38 (V5.0, MOSFET-protected Q1/Q3) · J23 Pin 2 -> Port D Pin 40 (GND).',
      'External Front-Panel Port E (P1): Mount flush outside case; fit 4x 470Ω inline resistors across NO LOAD pads J23, J20, J17, J13 (routing to Port E Pins 10, 20, 30, 36) + 2x 220Ω for W4/W5.',
      'Keep LPC1788 J22 USB-A (Wi-Spy) & PSoC J2 USB-B (Host PC) accessible outside; RingNet CN1 docks on J15-1,2,6,11 (TX <= +14 dBm, no battery).',
    ],
    guardrail: 'Optional ESP32-D MUST draw >= 500 mA from J23 +5 V (NEVER J15-2 3.3 V 250 mA rail). Keep 67TB J5 routed out when closing back cover.',
  },
  {
    phase: 'Phase 2 · Wideband SDR',
    cost: '~$40 Hardware',
    title: 'True 500 kHz – 1.766 GHz SDR Hub on Host PC (10.0.0.1)',
    summary: 'Add an RTL-SDR Blog V4 (native R828D HF upconverter) to Host PC USB feeding rf_bench_hub.py (:8090 Web Waterfall, :1234 rtl_tcp, /api/audio.raw) to 67TB Bench Deck.',
    steps: [
      'Software ALREADY runs today with zero sudo via pre-installed librtlsdr.so.0 + numpy + flask + paho-mqtt (auto-falls back to --demo synthetic multi-band IQ when no dongle is attached).',
      'Port A (118 MHz – 1.7 GHz): DIY Mini Discone (400 MHz – 3.5 GHz), 850–1950 MHz cellular antenna (LoRa 915 / ADS-B 1090), or V-dipole (51 cm @ 144 MHz, 16.5 cm @ 433 MHz, 6.8 cm @ 1090 MHz).',
      'Port B (500 kHz – 30 MHz HF): Connect powered JFET telescopic whip strictly to RX-ONLY RTL-SDR HF path.',
      '2.4 GHz already covered on-hand by MetaGeek Wi-Spy 2.4x (spectool_net) & RingNet nRF52832 (ringtool.elf radio 24g).',
    ],
    guardrail: 'NEVER transmit (SX1262, Wi-Fi, ESP32) into the powered JFET whip or passively Y-split TX and SDR RX (> 30 dB isolation required). Never touch USB 04b4:5682.',
  },
  {
    phase: 'Phase 3 · Optional MQTT RF Hub',
    cost: '~$25 Expansion',
    title: 'ESP32-D Smart Antenna Switch, Step Attenuator & Power Meter',
    summary: 'Software-controlled antenna routing and RF overload protection managed directly over 67TB Mosquitto MQTT (10.0.0.3:1883, topic bonanza/rfhub/#).',
    steps: [
      'HMC241 SP4T RF Switch: CTL_A = GPIO16, CTL_B = GPIO17 (Port 0 = 50Ω dummy load/parked, Port 1 = UHF/Discone, Port 2 = HF JFET Whip RX-only, Port 3 = Aux/2.4 GHz).',
      'PE4302 Digital Step Attenuator (0–31.5 dB): LE = GPIO18, CLK = GPIO19, DATA = GPIO21 to stop front-end overload near RingNet TX or strong FM/pagers.',
      'AD8317 RF Log Power Detector: VOUT -> GPIO34 (ADC1_CH6) for live dBm power telemetry.',
      'Flash rf_bench/esp32_rf_hub_sketch/esp32_rf_hub.ino onto ESP32-D to publish/subscribe on bonanza/rfhub/#.',
    ],
    guardrail: 'Always default HMC241 Port 0 to 50Ω termination/parked and enforce > 30 dB isolation from any TX source.',
  },
];

export const BONANZA_SAFETY_RULES: SafetyRule[] = [
  {
    id: 1,
    severity: 'Critical',
    title: 'Power 67TB ONLY via 12 V DC Wall Adapter (J7)',
    detail: 'Never feed 3.3 V or 5 V from any USB-UART adapter, LPC1788 J15-2, or PSoC 5LP into J5, J9, I2C2, or UART4. Connect GND + signal lines only.',
  },
  {
    id: 2,
    severity: 'Critical',
    title: 'No Populated USB Ports on 67TB PCB (Black Part Beside S1 Is Fuse F1)',
    detail: 'J22 (Micro-USB), J12 (microSD), and J9 (JTAG) on the 67TB PCB are unpopulated pads. Transfer files and bridge instruments over Wi-Fi or Ethernet (10.0.0.3).',
  },
  {
    id: 3,
    severity: 'Critical',
    title: 'Respect the 121.5 dB SPL Hearing-Assistance Audio Amplifier',
    detail: 'Always boots muted (-20 dB safe gain, Ext Spk OFF, Headphone OFF, Handset Hook Router OFF). Hold Speaker (>= 0.65 s) anytime for emergency mute; bonanza-sdr-client requires explicit --audio.',
  },
  {
    id: 4,
    severity: 'Critical',
    title: '3.3 V Logic Ceiling (J10/J11 = 3.3 V) & No ±12 V DB9 (P7)',
    detail: 'Before directly wiring PSoC 5LP to 67TB I2C2/UART4 or LPC1788 Port D, set CY8CKIT-050B jumpers J10 & J11 to 3.3 V (NEVER 5 V). Never connect P7 ±12 V RS-232 to 3.3 V boards.',
  },
  {
    id: 5,
    severity: 'Critical',
    title: 'UniProbe AUTO, P0[2]/P0[4], ESP32-D Power & JFET Whip RX-Only',
    detail: 'Never run UniProbe AUTO on the live 67TB; leave PSoC P0[2]/P0[4] open; power ESP32-D from >= 500 mA J23 +5 V (never J15-2); NEVER TX into the powered JFET whip or without a 50Ω load on SX1262.',
  },
];

export const BONANZA_CLI_CHEATSHEET: BonanzaCliGroup[] = [
  {
    id: 'cli-sdr-host',
    title: 'Start Host PC Wideband SDR Hub & PSoC TCP Bridge',
    host: 'Host Linux PC (10.0.0.1)',
    description: 'Zero-sudo Host PC launchers using pre-installed librtlsdr.so.0 (auto-falls back to --demo IQ) and bridging /dev/ttyACM0 -> :5050.',
    commands: `# Start Wideband SDR Hub (:8090 Web Waterfall, :1234 rtl_tcp, optional :5050 PSoC & spectool):
/home/bg9211014/lpc1788_workspace/rf_bench/start_rf_bench.sh --with-psoc

# Or bridge Host PC PSoC USB (/dev/ttyACM0) -> tcp://10.0.0.1:5050 standalone:
/home/bg9211014/lpc1788_workspace/psoc5lp_coproc/share_psoc_to_67tb.sh

# Push staged RF/SDR client updates to CaptionCall 67TB (10.0.0.3):
/home/bg9211014/lpc1788_workspace/rf_bench/deploy_rf_suite_to_67tb.sh`,
  },
  {
    id: 'cli-sdr-67tb',
    title: 'Wideband SDR Client & Decoders (bonanza-sdr-client)',
    host: 'CaptionCall 67TB (10.0.0.3)',
    description: 'Control 10.0.0.1:8090 / :1234 directly from the 67TB terminal or pipe demodulated PCM into multimon-ng and direwolf.',
    commands: `bonanza-sdr-client status                    # Show SDR hub state, freq & rtl_tcp port
bonanza-sdr-client presets                   # List all 9 wideband presets
bonanza-sdr-client tune noaa_wx              # Tune hub to 162.55 MHz NBFM (or pass MHz)
bonanza-sdr-client sweep --preset lora_915   # Print peak MHz/dBm + ASCII spectrum bar
bonanza-sdr-client rtl-tcp-check             # Verify 10.0.0.1:1234 RTL0 IQ stream
bonanza-sdr-client decode-pocsag             # Decode POCSAG / FLEX / DTMF / AFSK1200
bonanza-sdr-client decode-aprs               # Decode 144.39 MHz APRS via direwolf
bonanza-sdr-client listen --preset fm_bcast --audio   # Play ONLY after unmuting safely!`,
  },
  {
    id: 'cli-bonanza-hw',
    title: '67TB Hardware Safety, Audio, LEDs & PSTN (bonanza-hw)',
    host: 'CaptionCall 67TB (10.0.0.3)',
    description: 'Hardware status, safe audio routing, 8 onboard LEDs, safe backlight cap (13/19 = 160/255), PSTN DAA & bench ping.',
    commands: `bonanza-hw status                        # Temps, CPU, MACs, LEDs, PSTN, audio, zram
sudo bonanza-hw audio mute               # Immediately mute Speaker & Headphone amps
sudo bonanza-hw audio handset            # Route audio to handset at safe -20 dB default
sudo bonanza-hw led blue_caption_led 1   # Front blue Caption LED ON (0 = OFF)
sudo bonanza-hw backlight 13 --index     # Safe max LCD brightness (160/255)
bonanza-hw pstn status                   # Read DAA sensors (ring, polarity, line-in-use)
sudo bonanza-hw pstn seize --timeout 10  # Timed safe seize (pstn release for ON-HOOK)
bonanza-hw bench                         # Ping 10.0.0.1 (Host PC) & 10.0.0.2 (LPC1788)`,
  },
  {
    id: 'cli-psoc-mqtt',
    title: 'PSoC 5LP Multi-Transport CLI, SSHFS & MQTT',
    host: 'CaptionCall 67TB (10.0.0.3)',
    description: 'Talk to PSoC over TCP :5050 / I2C2 0x58, mount Host PC workspace on /home/bonanza/host_bench, and monitor MQTT :1883.',
    commands: `psoc-cli -t tcp -p 10.0.0.1:5050 info    # Talk to Host PC PSoC over :5050 TCP bridge
psoc-cli -t i2c -p 1 info                # Talk over direct 3.3 V I2C2 (/dev/i2c-1, 0x58)
psoc-cli uniprobe-sense --bus sio        # Passive 6-wire pull-up/down & voltage sense
psoc-cli uniprobe-auto --bus sio         # Auto-discover target protocol (NOT on live 67TB!)
psoc-cli usb-mode sump                   # Switch USB -> PulseView SUMP (Hold SW2 1s to revert!)
bonanza-host-mount mount                 # Mount PC lpc1788_workspace -> /home/bonanza/host_bench
bonanza-hook-watch status                # Opt-in handset hook router (default: stopped)
mosquitto_sub -h 10.0.0.3 -t 'bonanza/#' -v   # Watch all local Mesh & RF Hub MQTT messages`,
  },
];


