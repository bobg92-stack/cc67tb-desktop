export type FeatureVerificationStatus = 'confirmed' | 'assumed' | 'issue';

export type HardwareBoardScope =
  | 'Kali Host (HP 15)'
  | 'LPC1788 NuttX'
  | 'PSoC 5LP v2.2'
  | 'RingNet C50'
  | 'CaptionCall 67TB'
  | 'RF / SDR & ESP32';

export interface StartupFeatureCheck {
  id: string;
  board: HardwareBoardScope;
  title: string;
  initialStatus: FeatureVerificationStatus;
  status: FeatureVerificationStatus;
  evidence: string;
  verifyCommand: string;
  expectedOutput: string;
  autoCorrectHint: string;
  lastCheckedAt?: string;
  lastNote?: string;
}

export interface LocalModelPreset {
  id: string;
  name: string;
  ollamaTag: string;
  vramGb: string;
  ramGb: string;
  ctxWindow: number;
  gpuLayers: string;
  speedEstimate: string;
  bestFor: string;
  pullCommand: string;
  recommended?: boolean;
}

export interface ConnectionPathway {
  id: string;
  name: string;
  category: 'Network / LAN' | 'USB / Serial' | 'Debug / SWD / JTAG' | 'I2C / Bus' | 'AI / Local Bridge';
  endpoints: string;
  protocol: string;
  portOrDevice: string;
  safetyNote: string;
  connectCommand: string;
  testCommand: string;
  autoFixCommand: string;
}

export interface ChangelogEntry {
  id: string;
  date: string;
  subsystem: 'Kernel' | 'Firmware' | 'Hardware Mod' | '67TB / SDR' | 'Kali Host' | 'Auto-Fix';
  status: 'Verified' | 'Staged' | 'Planned';
  title: string;
  summary: string;
  artifacts: string;
}

export interface MemoryFact {
  id: string;
  scope: HardwareBoardScope;
  title: string;
  detail: string;
  pinned: boolean;
  createdAt: string;
}

export const KALI_HOST_PROFILE = {
  model: 'HP Pavilion Gaming 15-cx0058wm (15-cx0058wrm)',
  os: 'Kali Linux (Debian-based Rolling)',
  ramTotalGb: 8,
  gpuModel: 'NVIDIA GeForce GTX 1050 (Pascal GP107)',
  vramTotalGb: 4,
  computeCapability: '6.1 (CUDA / cuBLAS)',
  workspacePath: '/home/bg9211014/lpc1788_workspace',
  benchIp: '10.0.0.1/24',
  safeVramBudgetGb: 3.1,
  safeRamBudgetGb: 5.5,
  recommendedEnvVars: [
    'OLLAMA_FLASH_ATTENTION=1',
    'OLLAMA_KV_CACHE_TYPE=q8_0',
    'OLLAMA_MAX_LOADED_MODELS=1',
    'OLLAMA_NUM_PARALLEL=1',
    'OLLAMA_KEEP_ALIVE=5m',
    'OLLAMA_ORIGINS="*"',
  ],
  systemTuningCommands: `# 1. Verify NVIDIA GTX 1050 4GB driver & VRAM headroom on Kali:
nvidia-smi --query-gpu=name,memory.total,memory.free,driver_version --format=csv

# 2. Enable zram swap (prevents 8 GB RAM OOM during NuttX builds + local LLM):
sudo apt update && sudo apt install -y zram-tools
echo -e "ALGO=zstd\\nPERCENT=50" | sudo tee /etc/default/zramswap
sudo systemctl enable --now zramswap
sudo sysctl -w vm.swappiness=10

# 3. Start Ollama tuned for GTX 1050 4 GB VRAM + CORS for in-app local link:
OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=q8_0 \\
  OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_NUM_PARALLEL=1 \\
  OLLAMA_ORIGINS="*" ollama serve`,
};

export const LOCAL_MODEL_PRESETS: LocalModelPreset[] = [
  {
    id: 'qwen-coder-3b',
    name: 'Qwen 2.5 Coder 3B (Q4_K_M)',
    ollamaTag: 'qwen2.5-coder:3b',
    vramGb: '~2.1 GB',
    ramGb: '~0.9 GB',
    ctxWindow: 8192,
    gpuLayers: '100% GPU (all 36 layers)',
    speedEstimate: '42–65 tok/s',
    bestFor: 'Daily C/NuttX/Python coding, CLI auto-correct, fast hardware troubleshooting with 1.9 GB VRAM left for desktop.',
    pullCommand: 'ollama pull qwen2.5-coder:3b',
    recommended: true,
  },
  {
    id: 'qwen-coder-7b-hybrid',
    name: 'Qwen 2.5 Coder 7B (Partial GPU Offload)',
    ollamaTag: 'qwen2.5-coder:7b',
    vramGb: '~3.2 GB (20 layers)',
    ramGb: '~2.4 GB',
    ctxWindow: 4096,
    gpuLayers: 'num_gpu: 20 (hybrid GTX 1050 + RAM)',
    speedEstimate: '10–16 tok/s',
    bestFor: 'Deep multi-file C debugging, NuttX driver audits, and linker/register analysis when desktop browser tabs are closed.',
    pullCommand: 'ollama pull qwen2.5-coder:7b',
  },
  {
    id: 'phi35-mini',
    name: 'Phi-3.5 Mini 3.8B (Q4_K_M)',
    ollamaTag: 'phi3.5:3.8b',
    vramGb: '~2.4 GB',
    ramGb: '~1.0 GB',
    ctxWindow: 8192,
    gpuLayers: '100% GPU',
    speedEstimate: '35–50 tok/s',
    bestFor: 'Hardware reasoning, RF/SDR calculations, wiring checklists, and concise step-by-step repair plans.',
    pullCommand: 'ollama pull phi3.5:3.8b',
  },
  {
    id: 'deepseek-1.3b',
    name: 'DeepSeek Coder 1.3B (Ultra-Light)',
    ollamaTag: 'deepseek-coder:1.3b',
    vramGb: '~1.0 GB',
    ramGb: '~0.6 GB',
    ctxWindow: 4096,
    gpuLayers: '100% GPU',
    speedEstimate: '85–110 tok/s',
    bestFor: 'Instant command lookup & script patches while compiling NuttX or running SDR waterfall on 8 GB RAM.',
    pullCommand: 'ollama pull deepseek-coder:1.3b',
  },
];

export const INITIAL_STARTUP_FEATURES: StartupFeatureCheck[] = [
  // CONFIRMED ON LIVE HARDWARE
  {
    id: 'lpc-nuttx-kernel',
    board: 'LPC1788 NuttX',
    title: 'NuttX 13.1.1 Kernel (491,088 B · 93.67% Flash) + Executable 32 MiB SDRAM',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: 'Verified live 2026-12-09 on EA LPC1788 Rev C (10.0.0.2/24, 91-sym g_symtab, 32.2 MB free SDRAM).',
    verifyCommand: 'telnet 10.0.0.2 23 # run: uname -a && free',
    expectedOutput: 'NuttX 13.1.1, Umem ~32.2 MB free, eth0 10.0.0.2',
    autoCorrectHint: 'If kernel fails to boot or misses symbols, rebuild with SYMTABEXT="-a apps/sdcard_syms.txt" and flash at 57600 baud via lpc21isp.',
  },
  {
    id: 'lpc-ohci-usb',
    board: 'LPC1788 NuttX',
    title: 'OHCI 12 KiB Bank1 + Zero-Delay CDC-ACM + Wi-Spy USB HID Driver',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: 'ED_SIZE=64 fix, LPWORK spinlock race fix, zero-delay RX requeue, and /dev/wispy0 confirmed.',
    verifyCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ls+/dev"',
    expectedOutput: '/dev/ttyACM0, /dev/wispy0, /dev/prog, /dev/i2c0',
    autoCorrectHint: 'Unplug temporary J15->J3 SWD jumpers, hold PSoC SW2 1 s for RPC mode, and reseat J2->J22 USB cable.',
  },
  {
    id: 'lpc-elf-suite',
    board: 'LPC1788 NuttX',
    title: '42 Relocatable SD-Card ELFs (Zero Missing Symbols vs 91-Sym Table)',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: '446,908 B staged in /mnt/sdcard/bin/*.elf; verified via comm -23 against apps/sdcard_syms.txt.',
    verifyCommand: 'comm -23 <(arm-none-eabi-nm -u sdcard_pack/bin/*.elf | awk \'$1=="U"{print $2}\' | LC_ALL=C sort -u) <(LC_ALL=C sort -u apps/sdcard_syms.txt)',
    expectedOutput: '(empty output — 0 unresolved symbols)',
    autoCorrectHint: 'Replace unexported libc calls (strtoul, memcmp, strdup, fputc -> fwrite) and re-link with nuttx_reloc.ld.',
  },
  {
    id: 'psoc-fw-v22',
    board: 'PSoC 5LP v2.2',
    title: 'CY8CKIT-050B Bare-Metal FW v2.2 (48,540 B · CMD_UNIPROBE 0x6F)',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: 'dev=0x2E123069 @ 60 MHz, VDDA=5019 mV, 20-bit DelSig, 781.5 kS/s Dual SAR, 50 kHz AWG, I2C0 0x58.',
    verifyCommand: 'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest',
    expectedOutput: 'CRC-16=0x29B1 PASS, UNIPROBE=YES, PCAP=0x001FFFFF',
    autoCorrectHint: 'Reflash psoc5lp_coproc.bin via PROG LAB (J15->J3), then disconnect J15->J3 and run ringtool.elf j15reset.',
  },
  {
    id: 'ringnet-dual-radio',
    board: 'RingNet C50',
    title: 'RingNet C50 REV6-T Dual-Radio v2 + Meshtastic US915 HW AES-128-CTR',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: 'nRF52832 + SX1262 (11,348 B) + SWD mailbox 0x20004000 (MAGIC 0x52464E54) + AES KAT aes_ok=0x03.',
    verifyCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+info"',
    expectedOutput: 'RFNT magic valid, NODE 4E5E3596, SX1262 ready, AES:OK',
    autoCorrectHint: 'If APPROTECT=LOCKED run ringtool.elf unlock; if PA_RAMP_ERR lower TX <= +14 dBm on J15-2.',
  },
  {
    id: 'bonanza-trixie-os',
    board: 'CaptionCall 67TB',
    title: 'CaptionCall 67TB Live Debian 13 (Trixie armhf · Linux 6.12.121 · 10.0.0.3)',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: '1024x600 ft5x06 touch XFCE, Mosquitto :1883, safe-mute audio interlock (-20 dB), factory mmcblk1p3 untouched.',
    verifyCommand: 'ssh bonanza@10.0.0.3 "uname -r && bonanza-hw status"',
    expectedOutput: '6.12.121, 10.0.0.3 up, Safe Mute active, zram0 384M',
    autoCorrectHint: 'Verify 12 V DC barrel jack on J7 and Ethernet link on 10.0.0.3/24; use J5 UART2 recovery if unreachable.',
  },
  {
    id: 'bonanza-emmc-backup',
    board: 'CaptionCall 67TB',
    title: '67TB Factory eMMC SHA-256 Backups (boot0/1, MBR, p1..p6) & Open HAB (0x0)',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: 'Verified SHA256SUMS OK (incl. 3.7 GiB p6 21d7a945...) in /home/bg9211014/captioncall_backups/; HAB unfused (imxotp read 6 = 0x0).',
    verifyCommand: 'cd /home/bg9211014/captioncall_backups && sha256sum -c SHA256SUMS.txt',
    expectedOutput: 'All boot0, boot1, mbr, p1, p2, p3, p5 images OK; p3 factory slot untouched',
    autoCorrectHint: 'Never write mmcblk0p3 or run saveenv; keep all experimental boots RAM-only via bonanza_bench.py.',
  },
  {
    id: 'sdr-hub-software',
    board: 'RF / SDR & ESP32',
    title: 'Wideband SDR Hub Software (:8090 Web Waterfall · :1234 rtl_tcp · 9 Presets)',
    initialStatus: 'confirmed',
    status: 'confirmed',
    evidence: 'rf_bench_hub.py runs zero-sudo on 10.0.0.1 using librtlsdr.so.0 or --demo synthetic multi-band IQ.',
    verifyCommand: 'curl -s http://10.0.0.1:8090/api/status',
    expectedOutput: 'JSON status with active preset, 256-bin FFT, rtl_tcp :1234',
    autoCorrectHint: 'Launch /home/bg9211014/lpc1788_workspace/rf_bench/start_rf_bench.sh --with-psoc on Kali host.',
  },

  // ASSUMED / PENDING BENCH CONFIRMATION
  {
    id: 'kali-gpu-ollama',
    board: 'Kali Host (HP 15)',
    title: 'HP 15-cx0058wm NVIDIA GTX 1050 4 GB Driver + Ollama Local LLM Active',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Assumed from laptop model spec (8 GB RAM / GTX 1050 4 GB). Needs live nvidia-smi + Ollama :11434 check.',
    verifyCommand: 'nvidia-smi && curl -s http://127.0.0.1:11434/api/tags',
    expectedOutput: 'GTX 1050 4096 MiB visible + qwen2.5-coder:3b listed',
    autoCorrectHint: 'Install nvidia-driver on Kali, enable zram-tools (50% zstd), and start Ollama with OLLAMA_FLASH_ATTENTION=1 OLLAMA_ORIGINS="*".',
  },
  {
    id: 'kali-zram-tuning',
    board: 'Kali Host (HP 15)',
    title: 'Kali 8 GB RAM zram Swap (zstd 50%) & Toolchain Permissions (dialout/plugdev)',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Assumed needed so NuttX -j4 builds, SDR Hub, and local 3B/7B models never trigger OOM on 8 GB RAM.',
    verifyCommand: 'swapon --show && groups $USER && which arm-none-eabi-gcc lpc21isp',
    expectedOutput: '/dev/zram0 active, user in dialout/plugdev, arm-none-eabi-gcc & lpc21isp found',
    autoCorrectHint: 'Run: sudo apt install -y zram-tools gcc-arm-none-eabi lpc21isp && sudo usermod -aG dialout,plugdev $USER',
  },
  {
    id: 'kali-local-bridge',
    board: 'Kali Host (HP 15)',
    title: 'Kali Local Hardware Bridge Daemon (127.0.0.1:8765) for Live CLI Execution',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Assumed not yet launched on your Kali desktop. Download & run kali_bench_bridge.py from this tab to enable live host execution.',
    verifyCommand: 'curl -s http://127.0.0.1:8765/health',
    expectedOutput: '{"ok": true, "host": "kali-lpc5lp-bridge"}',
    autoCorrectHint: 'Click "Download Kali Bridge" below and run: python3 ~/lpc1788_workspace/kali_bench_bridge.py',
  },
  {
    id: 'psoc-j10-j11-3v3',
    board: 'PSoC 5LP v2.2',
    title: 'CY8CKIT-050B J10 & J11 Jumpers Verified at 3.3 V (Before Direct 67TB/Port D Wire)',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Assumed 3.3 V ceiling before wiring Port D I2C0/I2C2 or UART4. Must physically inspect J10/J11 pins 1-2!',
    verifyCommand: 'psoc-cli -t tcp -p 10.0.0.1:5050 info # verify VDDA & check J10/J11 jumper position',
    expectedOutput: 'J10=3.3V (pins 1-2), J11=3.3V (pins 1-2), P0[2]/P0[4] open',
    autoCorrectHint: 'Power down CY8CKIT-050B, move J10 & J11 to 3.3 V (pins 1-2) before attaching any 3.3 V direct wire to 67TB or LPC1788 Port D.',
  },
  {
    id: 'psoc-resistor-harness',
    board: 'PSoC 5LP v2.2',
    title: 'CY8CKIT-050B 6-Wire Center Breadboard Harness (4x 470Ω + 2x 220Ω + Direct GND)',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Recommended inline current-limiting resistor harness on SIO P12[4,5,6,7,2,3] for safe UniProbe AUTO target discovery.',
    verifyCommand: 'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py uniprobe-sense --bus sio',
    expectedOutput: 'Clean W0..W5 passive pull-up/down classification; direct VSSD GND lead (no resistor on GND)',
    autoCorrectHint: 'Bridge W0..W3 with 470Ω (Yel-Vio-Brn-Gold), W4..W5 with 220Ω (Red-Red-Brn-Gold), and wire VSSD straight to target GND.',
  },
  {
    id: 'bonanza-j5-tftp-recovery',
    board: 'CaptionCall 67TB',
    title: '67TB J5 UART Link (CP2102 EN->GND or LPC J15-7/8) & /var/lib/tftpboot Ready',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Assumed standby until CP2102 by-id serial node and tftpd-hpa (/var/lib/tftpboot/uImage-6.6-bonanza + uRamdisk-ramonly.uimage) are verified live.',
    verifyCommand: 'ls -l /dev/serial/by-id/usb-Silicon_Labs_CP2102* /var/lib/tftpboot/ && systemctl is-active tftpd-hpa',
    expectedOutput: 'CP2102 by-id present, tftpd-hpa active, uImage-6.6-bonanza & uRamdisk-ramonly.uimage staged',
    autoCorrectHint: 'Copy images with sudo cp /srv/tftp/uRamdisk-ramonly.uimage /srv/tftp/uImage-6.6-bonanza /var/lib/tftpboot/ and keep EN->GND on bypassed ESP32.',
  },
  {
    id: 'ringnet-coax-mod',
    board: 'RingNet C50',
    title: 'Phase 1 RingNet SX1262 850–1950 MHz Coax Antenna Upgrade',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Planned $0 on-hand mod replacing copper coil with cellular coax (unshielded leads <= 2-3 mm, braid on shield rim).',
    verifyCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+spec+902200+200"',
    expectedOutput: 'Cleaner 902–928 MHz noise floor and stronger US915 Mesh RSSI/SNR',
    autoCorrectHint: 'Ensure 50Ω antenna is attached before TX; never transmit SX1262 into an open pad or into the powered JFET whip.',
  },
  {
    id: 'rtlsdr-v4-dongle',
    board: 'RF / SDR & ESP32',
    title: 'Phase 2 Physical RTL-SDR Blog V4 Dongle Connected on Kali USB',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Assumed demo IQ mode until physical RTL-SDR Blog V4 (0bda:2838) is plugged into Kali USB (keep 04b4:5682 untouched).',
    verifyCommand: 'lsusb | grep -iE "0bda:2838|Realtek"',
    expectedOutput: 'Bus xxx Device xxx: ID 0bda:2838 Realtek RTL2838 DVB-T',
    autoCorrectHint: 'Plug RTL-SDR V4 into Kali USB and restart start_rf_bench.sh (switches automatically from --demo to live hardware IQ).',
  },
  {
    id: 'esp32-rf-hub',
    board: 'RF / SDR & ESP32',
    title: 'Phase 3 ESP32-D MQTT RF Switch (HMC241 + PE4302 + AD8317)',
    initialStatus: 'assumed',
    status: 'assumed',
    evidence: 'Blueprint staged (esp32_rf_hub.ino). Assumed unbuilt until powered from J23 +5 V (>= 500 mA, NEVER J15-2).',
    verifyCommand: 'mosquitto_sub -h 10.0.0.3 -t "bonanza/rfhub/#" -C 1 -W 3',
    expectedOutput: 'MQTT telemetry from ESP32-D RF hub (port=0 50ohm default, atten_db, ad8317_dbm)',
    autoCorrectHint: 'Power ESP32-D from >= 500 mA J23 +5 V rail, flash esp32_rf_hub.ino, and verify Mosquitto on 10.0.0.3:1883.',
  },
];

export const CONNECTION_PATHWAYS: ConnectionPathway[] = [
  {
    id: 'conn-lpc-telnet',
    name: 'LPC1788 NSH Telnet Console',
    category: 'Network / LAN',
    endpoints: 'Kali (10.0.0.1) <-> LPC1788 (10.0.0.2)',
    protocol: 'TCP Telnet :23 (NuttX NSH)',
    portOrDevice: '10.0.0.2:23',
    safetyNote: 'Keep NSH command lines <= 78 chars; avoid * globs in NSH.',
    connectCommand: 'telnet 10.0.0.2 23',
    testCommand: 'ping -c 2 10.0.0.2 && nc -zv -w 2 10.0.0.2 23',
    autoFixCommand: 'sudo ip addr replace 10.0.0.1/24 dev eth0 && sudo ip link set eth0 up',
  },
  {
    id: 'conn-lpc-http',
    name: 'LPC1788 Web Dashboard & Upload API',
    category: 'Network / LAN',
    endpoints: 'Kali / 67TB <-> LPC1788 httpd.elf -d',
    protocol: 'HTTP :80 (/api/cmd, /upload, /screen.bmp)',
    portOrDevice: 'http://10.0.0.2/',
    safetyNote: 'Start daemon with /mnt/sdcard/bin/httpd.elf -d & or WEB DASH -> RUN IN BG.',
    connectCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ps"',
    testCommand: 'curl -sf -o /dev/null -w "%{http_code}\\n" http://10.0.0.2/',
    autoFixCommand: 'printf "/mnt/sdcard/bin/httpd.elf -d &\\n" | nc -w 2 10.0.0.2 23',
  },
  {
    id: 'conn-lpc-isp',
    name: 'LPC1788 UART0 ISP Flasher & Boot Console',
    category: 'USB / Serial',
    endpoints: 'Kali USB-Serial <-> LPC1788 UART0',
    protocol: 'UART 57600 8N1 (Mandatory ISP Baud)',
    portOrDevice: '/dev/ttyUSB0 @ 57600',
    safetyNote: 'Close picocom/minicom before lpc21isp; press SW1 after verify.',
    connectCommand: 'picocom -b 115200 /dev/ttyUSB0',
    testCommand: 'ls -l /dev/ttyUSB0 && fuser /dev/ttyUSB0 || true',
    autoFixCommand: 'lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000',
  },
  {
    id: 'conn-psoc-usb',
    name: 'PSoC 5LP USB CDC-ACM Binary RPC',
    category: 'USB / Serial',
    endpoints: 'CY8CKIT-050B J2 <-> Kali or LPC1788 J22',
    protocol: 'USBFS CDC-ACM 04b4:f232 (0xAA 0x55 + CRC-16)',
    portOrDevice: '/dev/ttyACM0 (115200 8N1)',
    safetyNote: 'Disconnect J15->J3 SWD wires first! Never touch host USB 04b4:5682.',
    connectCommand: 'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py info',
    testCommand: 'lsusb -d 04b4:f232 && ls -l /dev/ttyACM0',
    autoFixCommand: '# Hold physical SW2 (P6[1]) on CY8CKIT-050B for 1 s -> restores USB_MODE_RPC',
  },
  {
    id: 'conn-psoc-tcp',
    name: 'PSoC 5LP Host-to-67TB TCP Bridge',
    category: 'Network / LAN',
    endpoints: 'Kali (/dev/ttyACM0) -> CaptionCall 67TB (10.0.0.3)',
    protocol: 'Raw TCP Serial Bridge :5050',
    portOrDevice: 'tcp://10.0.0.1:5050',
    safetyNote: 'Safest daily 67TB link — zero physical wires attached to 67TB motherboard.',
    connectCommand: '/home/bg9211014/lpc1788_workspace/psoc5lp_coproc/share_psoc_to_67tb.sh',
    testCommand: 'nc -zv -w 2 10.0.0.1 5050',
    autoFixCommand: 'pkill -f share_psoc_to_67tb || true; /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/share_psoc_to_67tb.sh &',
  },
  {
    id: 'conn-psoc-i2c',
    name: 'PSoC 5LP Direct I2C Backup RPC (0x58)',
    category: 'I2C / Bus',
    endpoints: 'PSoC P12[0..1] <-> LPC J15-9/10 or 67TB I2C2 (/dev/i2c-1)',
    protocol: '400 kHz I2C Slave @ 0x58 (Moved from 0x55)',
    portOrDevice: '/dev/i2c0 (LPC) or /dev/i2c-1 (67TB)',
    safetyNote: 'SET CY8CKIT J10 & J11 = 3.3 V FIRST! Never touch 67TB /dev/i2c-0 (audio/touch).',
    connectCommand: 'psoc-cli -t i2c -p 1 info',
    testCommand: 'i2cdetect -y 1 # expect 0x58 on 67TB or: i2c dev -b 0 0x50 0x60 on LPC',
    autoFixCommand: '# Verify J10/J11=3.3V, check P12[0]=SCL P12[1]=SDA + common GND',
  },
  {
    id: 'conn-67tb-ssh',
    name: 'CaptionCall 67TB SSH, MQTT & noVNC',
    category: 'Network / LAN',
    endpoints: 'Kali (10.0.0.1) <-> 67TB Trixie (10.0.0.3)',
    protocol: 'SSH :22 · Mosquitto :1883 · noVNC :6080',
    portOrDevice: 'ssh bonanza@10.0.0.3',
    safetyNote: 'Power 67TB ONLY from 12 V barrel jack J7. Boots safe-muted (-20 dB); bonanza-eth0 uses never-default=true.',
    connectCommand: 'ssh bonanza@10.0.0.3',
    testCommand: 'ping -c 2 10.0.0.3 && nc -zv -w 2 10.0.0.3 22 1883',
    autoFixCommand: 'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio mute && bonanza-hw bench"',
  },
  {
    id: 'conn-67tb-j5-cp2102',
    name: '67TB J5 UART via Bypassed ESP32 CP2102 (EN -> GND)',
    category: 'USB / Serial',
    endpoints: 'Kali CP2102 by-id <-> 67TB J5-1(GND), J5-3(RX), J5-4(TX)',
    protocol: 'UART 115200 8N1 (3.3 V LVTTL, No Flow Control)',
    portOrDevice: '/dev/serial/by-id/usb-Silicon_Labs_CP2102_USB_to_UART_Bridge_Controller_0001-if00-port0',
    safetyNote: 'Jumper EN->GND on ESP32 so CP2102 runs purely in hardware; leave 3V3/5V open; straight-through ESP32 TX0->J5-4, RX0->J5-3.',
    connectCommand: 'python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py probe --wait 30',
    testCommand: 'ls -l /dev/serial/by-id/usb-Silicon_Labs_CP2102*',
    autoFixCommand: 'sg dialout -c "picocom -b 115200 /dev/serial/by-id/usb-Silicon_Labs_CP2102_USB_to_UART_Bridge_Controller_0001-if00-port0"',
  },
  {
    id: 'conn-67tb-j5-lpc',
    name: '67TB J5 Permanent Console via LPC1788 UART2 (J15-7/8)',
    category: 'USB / Serial',
    endpoints: 'LPC1788 J15-1/7/8 (/dev/ttyS1) <-> 67TB J5-1/4/3',
    protocol: 'Hardware 16550 UART2 115200 8N1 (470Ω R100/R101)',
    portOrDevice: '/dev/ttyS1 (uartmon.elf) · JP6 CLOSED (1-2,3-4,5-6)',
    safetyNote: 'Keep all 3 JP6 jumpers CLOSED on LPC Base Board; J15-7(RX)->J5-4(TX), J15-8(TX)->J5-3(RX), J15-1->J5-1; leave J15-2 OPEN.',
    connectCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ls+-l+/dev/ttyS1"',
    testCommand: 'telnet 10.0.0.2 23 # launch uartmon.elf on 480x272 screen',
    autoFixCommand: '# Verify JP6 (1-2, 3-4, 5-6) closed on LPC Base Board and J5-1/3/4 wiring (no VCC)',
  },
  {
    id: 'conn-67tb-tftp-ramboot',
    name: '67TB U-Boot TFTP RAM-Boot (Mainline 6.6.164 / Factory 3.0.35)',
    category: 'Network / LAN',
    endpoints: 'Kali tftpd-hpa (10.0.0.1:69) -> 67TB FEC0 (10.0.0.3)',
    protocol: 'TFTP UDP :69 -> RAM bootm (Telnet :23 & nc :4444)',
    portOrDevice: '/var/lib/tftpboot/ · 10.0.0.3:23 / :4444',
    safetyNote: 'Strictly RAM-only (no saveenv / mmc write). Keep eth=48:65:EE:22:41:C2 in bootargs; use SYSV BusyBox 1.31.0 uRamdisk-ramonly.uimage.',
    connectCommand: 'python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py boot-66',
    testCommand: 'systemctl is-active tftpd-hpa && ls -lh /var/lib/tftpboot/',
    autoFixCommand: 'sudo cp /srv/tftp/uRamdisk-ramonly.uimage /srv/tftp/uImage-6.6-bonanza /var/lib/tftpboot/ && sudo systemctl restart tftpd-hpa',
  },
  {
    id: 'conn-67tb-j9-jtag',
    name: '67TB Unpopulated J9 ARM JTAG & SW1 Emergency Recovery',
    category: 'Debug / SWD / JTAG',
    endpoints: 'PSoC 5LP Bitbang / OpenOCD <-> 67TB J9 (2x5 Pads)',
    protocol: 'ARM JTAG (3.33 V U29 Buffered) · HAB Unfused (0x0)',
    portOrDevice: 'J9: 1=VTREF(no pwr), 3/5=GND, 2=TMS, 4=TCK, 6=TDO, 8=TDI, 10=nSRST',
    safetyNote: 'Factory SW1 is 1=ON, 2=OFF (eMMC boot). NEVER feed target power into J9 Pin 1; hold PSoC SW2 1 s to return from bitbang.',
    connectCommand: 'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py usb-mode bitbang',
    testCommand: '# Verify SW1 = 1:ON, 2:OFF and common GND before attaching OpenOCD',
    autoFixCommand: '# Send "Q" in bitbang mode or hold CY8CKIT-050B SW2 for 1 s to restore USB_MODE_RPC',
  },
  {
    id: 'conn-sdr-hub',
    name: 'Wideband SDR Hub & rtl_tcp Server',
    category: 'Network / LAN',
    endpoints: 'Kali (10.0.0.1) -> Browser / 67TB / GQRX / SDR++',
    protocol: 'HTTP :8090 (FFT/PCM) + rtl_tcp :1234',
    portOrDevice: 'http://10.0.0.1:8090/ · :1234',
    safetyNote: 'Port B JFET whip is RX-ONLY. Never TX into SDR input (>30 dB isolation).',
    connectCommand: '/home/bg9211014/lpc1788_workspace/rf_bench/start_rf_bench.sh --with-psoc',
    testCommand: 'curl -s http://10.0.0.1:8090/api/status && nc -zv -w 2 10.0.0.1 1234',
    autoFixCommand: '/home/bg9211014/lpc1788_workspace/rf_bench/start_rf_bench.sh --demo --with-psoc',
  },
  {
    id: 'conn-gdb-swd',
    name: 'Multi-Arch GDB Remote & SWD /dev/prog',
    category: 'Debug / SWD / JTAG',
    endpoints: 'Kali gdb-multiarch <-> LPC1788 :3333 <-> Target SWD',
    protocol: 'GDB RSP TCP :3333 (6 ARM FPB HW BPs, RP2040, RISC-V, STM8)',
    portOrDevice: '10.0.0.2:3333 (J15 or PSoC SIO)',
    safetyNote: 'rswd_is_nrf52() blocks flashing nRF52 onto PSoC; RingNet TX <= +14 dBm on J15-2.',
    connectCommand: 'gdb-multiarch fw.elf -ex "target remote 10.0.0.2:3333"',
    testCommand: 'nc -zv -w 2 10.0.0.2 3333',
    autoFixCommand: 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+j15reset"',
  },
  {
    id: 'conn-ollama-local',
    name: 'Kali Local AI (Ollama / llama.cpp · GTX 1050 4 GB)',
    category: 'AI / Local Bridge',
    endpoints: 'Workbench UI <-> Kali Localhost GPU Server',
    protocol: 'Ollama REST / OpenAI-Compatible API',
    portOrDevice: 'http://127.0.0.1:11434',
    safetyNote: 'Use qwen2.5-coder:3b (Q4_K_M, ~2.1 GB VRAM) + OLLAMA_FLASH_ATTENTION=1 to stay under 4 GB VRAM.',
    connectCommand: 'OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=q8_0 OLLAMA_ORIGINS="*" ollama serve',
    testCommand: 'curl -s http://127.0.0.1:11434/api/tags',
    autoFixCommand: 'ollama pull qwen2.5-coder:3b && OLLAMA_FLASH_ATTENTION=1 OLLAMA_ORIGINS="*" ollama serve',
  },
  {
    id: 'conn-kali-bridge',
    name: 'Kali Local Hardware Bridge (Live CLI Exec)',
    category: 'AI / Local Bridge',
    endpoints: 'Workbench UI <-> Kali Local Python Bridge',
    protocol: 'Localhost JSON RPC (Allowlisted Hardware Commands)',
    portOrDevice: 'http://127.0.0.1:8765',
    safetyNote: 'Binds strictly to 127.0.0.1 loopback on Kali; runs allowlisted bench tools safely.',
    connectCommand: 'python3 /home/bg9211014/lpc1788_workspace/kali_bench_bridge.py',
    testCommand: 'curl -s http://127.0.0.1:8765/health',
    autoFixCommand: '# Download kali_bench_bridge.py from Verify & Host tab and start in terminal',
  },
];

export const INITIAL_CHANGELOG: ChangelogEntry[] = [
  {
    id: 'chg-20261212-kali',
    date: '2026-12-12',
    subsystem: 'Kali Host',
    status: 'Verified',
    title: 'Kali Linux HP 15-cx0058wm (8 GB RAM / GTX 1050 4 GB) Workbench & Dual-AI Hub',
    summary: 'Added Startup Confirmed vs. Assumed verification matrix, dual Web Gemini + Local Ollama/llama.cpp engineer copilot tuned for 4 GB VRAM, offline rule-based auto-corrector, persistent hardware memory bank, interactive CLI, and downloadable Kali native bridge scripts.',
    artifacts: 'server.ts, kali_bench_bridge.py, start_kali_lpc5lp.sh',
  },
  {
    id: 'chg-20261212-67tb',
    date: '2026-12-12',
    subsystem: '67TB / SDR',
    status: 'Verified',
    title: 'CaptionCall 67TB Live Debian 13 (Trixie · Linux 6.12.121) + Wideband SDR Hub',
    summary: 'Full 1024x600 touch XFCE desktop (10.0.0.3/24 + Wi-Fi), Bonanza Bench Deck (5 tabs), Hardware Control Center (121.5 dB SPL safe-mute interlock), Mosquitto :1883, Tiers 1–5 apps (2.2/3.5 GB eMMC), and Host PC rf_bench_hub.py (:8090 waterfall / :1234 rtl_tcp).',
    artifacts: 'rf_bench_hub.py, bonanza-sdr-client, bonanza-hw, share_psoc_to_67tb.sh',
  },
  {
    id: 'chg-20261211-bonanza-ramboot',
    date: '2026-12-11',
    subsystem: '67TB / SDR',
    status: 'Verified',
    title: '67TB Full eMMC SHA-256 Backups, BusyBox ABI Root Cause & Mainline 6.6.164 RAM-Boot',
    summary: 'Captured & SHA-256 verified boot0/boot1/MBR/p1..p6 (3.7 GiB p6), confirmed unfused HAB (imxotp 6 = 0x0), diagnosed Debian BusyBox 1.38 ABI 3.2.0 failure on 3.0.35 -> built universal SYSV BusyBox 1.31.0 uRamdisk-ramonly.uimage, and proved bonanza_bench.py + uImage-6.6-bonanza RAM boot.',
    artifacts: 'bonanza_bench.py, uImage-6.6-bonanza, uRamdisk-ramonly.uimage, imx6dl-captioncall-bonanza.dts, SHA256SUMS.txt',
  },
  {
    id: 'chg-20261209-psoc22',
    date: '2026-12-09',
    subsystem: 'Firmware',
    status: 'Verified',
    title: 'PSoC 5LP Coprocessor FW v2.2 (CMD_UNIPROBE 0x6F) + RingNet C50 v2 Meshtastic',
    summary: 'Upgraded PSoC 5LP to 48,540 B with 6-wire passive voltage/pull stiffness sensing and dynamic crossbar remap; added RingNet C50 dual-radio v2 (11,348 B) with US915 Meshtastic HW AES-128-CTR and MetaGeek Wi-Spy NuttX USB HID driver (/dev/wispy0).',
    artifacts: 'psoc5lp_coproc.bin (48,540 B), ring_c50_radio.bin (11,348 B), nuttx.bin (491,088 B)',
  },
  {
    id: 'chg-20261208-ohci',
    date: '2026-12-08',
    subsystem: 'Kernel',
    status: 'Verified',
    title: 'LPC1788 OHCI ED_SIZE=64 Fix, CDC-ACM LPWORK Race Fix & 12 KiB Bank1 Upgrade',
    summary: 'Resolved Bulk OUT corruption (struct lpc17_40_ed_s 40 B vs 32 B slot), fixed LPWORK txena/rxena race under spinlock, switched CDC-ACM RX full packets to 0-tick requeue (~420+ KB/s), and moved PSoC I2C0 slave from 0x55 -> 0x58 to eliminate EEPROM collision.',
    artifacts: 'lpc17_40_ohciram.h, lpc17_40_usbhost.c, usbhost_cdcacm.c, nuttx/.config',
  },
  {
    id: 'chg-20261207-elf',
    date: '2026-12-07',
    subsystem: 'Auto-Fix',
    status: 'Verified',
    title: 'PLL1 Boot Hang Fix, Executable 32 MiB SDRAM MPU & 91-Symbol Dynamic ELF Loader',
    summary: 'Fixed PLL1 boot hang, enabled SDRAM instruction fetch via lpc17_40_mpu_sdram_exec(), fixed nuttx_reloc.ld entry point relocation, eliminated NxWM touch contention via nxwm_pause_touch(), and fixed VFAT 11-char stack overread.',
    artifacts: 'lpc17_40_mpuinit.c, nuttx_reloc.ld, apps/sdcard_syms.txt, 42 SD ELFs',
  },
  {
    id: 'chg-20261212-enclosure',
    date: '2026-12-12',
    subsystem: 'Hardware Mod',
    status: 'Planned',
    title: 'Phase 1 Single-Enclosure Port D/E Wiring + RingNet 850–1950 MHz Coax Upgrade',
    summary: 'Route PSoC Port D I2C/power internally (J10/J11=3.3 V), fit 4x 470Ω + 2x 220Ω probe resistors to front-panel Port E, upgrade RingNet SX1262 coil to cellular coax, and reserve J23 +5 V (>= 500 mA) for optional Phase 3 ESP32-D RF Hub.',
    artifacts: 'WIDEBAND_RF_AND_SDR_BENCH_PLAN.md, esp32_rf_hub.ino',
  },
];

export const INITIAL_MEMORY_FACTS: MemoryFact[] = [
  {
    id: 'mem-kali-host',
    scope: 'Kali Host (HP 15)',
    title: 'HP 15-cx0058wm Resource Ceiling (8 GB RAM / GTX 1050 4 GB)',
    detail: 'Keep local LLM VRAM under ~3.1 GB using qwen2.5-coder:3b (Q4_K_M) + OLLAMA_FLASH_ATTENTION=1 + OLLAMA_KV_CACHE_TYPE=q8_0 + zram (50% zstd). Never touch host USB 04b4:5682 (wireless mouse dongle).',
    pinned: true,
    createdAt: '2026-12-12',
  },
  {
    id: 'mem-lpc-flash',
    scope: 'LPC1788 NuttX',
    title: 'Mandatory 57600 Baud ISP & 91-Symbol ELF Closure',
    detail: 'Always flash nuttx.bin (491,088 B <= 524,288 B) via lpc21isp at 57600 baud (12 MHz crystal) with picocom closed. Never use unexported libc helpers (strtoul, memcmp, strdup, fputc) in SD ELFs. Never read 0x2008c110.',
    pinned: true,
    createdAt: '2026-12-09',
  },
  {
    id: 'mem-psoc-safety',
    scope: 'PSoC 5LP v2.2',
    title: 'PSoC 3.3 V Jumper Rule, P0[2]/P0[4] & SW2 Recovery',
    detail: 'Set CY8CKIT J10 & J11 to 3.3 V before wiring Port D or 67TB I2C2. Leave P0[2] & P0[4] unconnected (SAR bypass caps). P12[6..7] is logic-level ONLY (no +/-12 V RS-232). Hold SW2 (P6[1]) 1 s to snap USB back to RPC.',
    pinned: true,
    createdAt: '2026-12-12',
  },
  {
    id: 'mem-67tb-audio',
    scope: 'CaptionCall 67TB',
    title: '67TB 12 V Power-Only, No USB Ports & 121.5 dB Audio Safe Mute',
    detail: 'Power 67TB strictly via 12 V DC barrel jack J7. Black component beside S1 is telecom fuse F1 (no populated USB/microSD). Boots safe-muted at -20 dB; hold Speaker >= 0.65 s for emergency mute. Use /dev/i2c-1 (never /dev/i2c-0).',
    pinned: true,
    createdAt: '2026-12-12',
  },
  {
    id: 'mem-rf-safety',
    scope: 'RF / SDR & ESP32',
    title: 'RF Isolation & Power Rail Guardrails',
    detail: 'Keep RingNet SX1262 TX <= +14 dBm when powered from J15-2 (250 mA max, remove BAT+/-). NEVER power ESP32-D from J15-2 (use J23 +5 V >= 500 mA). NEVER transmit into powered JFET HF whip (RX-ONLY).',
    pinned: true,
    createdAt: '2026-12-12',
  },
  {
    id: 'mem-67tb-ramboot',
    scope: 'CaptionCall 67TB',
    title: '67TB J5 UART (CP2102 EN->GND), /var/lib/tftpboot & BusyBox ABI Rules',
    detail: 'Verified J5-1=GND, J5-3=RX, J5-4=TX (115200 8N1 3.3V); always use /dev/serial/by-id/usb-Silicon_Labs_CP2102*. Keep eth=48:65:EE:22:41:C2 in bootargs; stage TFTP in /var/lib/tftpboot/. Stock 3.0.35 rejects gzip initramfs & Debian BusyBox 1.38 (ABI 3.2.0) — use uRamdisk-ramonly.uimage (SYSV 1.31.0) & bonanza_bench.py.',
    pinned: true,
    createdAt: '2026-12-12',
  },
  {
    id: 'mem-ringnet-pinout',
    scope: 'RingNet C50',
    title: 'Verified RingNet C50 Internal nRF52832<->SX1262 Pinout & Safety Guard',
    detail: 'SX1262 (SF12_OK=1): NSS=P0.11, MOSI=P0.12, MISO=P0.13, SCK=P0.14, BUSY=P0.15, RFSW0/1=P0.17/18, DIO1=P0.19, NRESET=P0.22; CDS AIN4=P0.28. Mailbox at 0x20004000 (MAGIC RFNT). Always separate live-verified measurements from assumed/historical reports.',
    pinned: true,
    createdAt: '2026-12-09',
  },
];
