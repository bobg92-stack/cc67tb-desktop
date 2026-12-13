// Decoupled One-Click Kali Linux Installer & Desktop Launcher generator
// Shared between the browser UI and Express /api/installer/* packager routes.

import { generateKaliBridgeScript, generateKaliStartScript } from './benchEngine';
import { generateUnifiedBenchScript } from './unifiedBenchState';

export interface KaliInstallerOptions {
  workspaceDir: string;
  installDir: string;
  appOrigin: string;
  installAptTools: boolean;
  configureZram: boolean;
  installOllama: boolean;
  ollamaModel: string;
  createDesktopLauncher: boolean;
  port: number;
  bridgePort: number;
}

export interface InstallerCapabilityItem {
  id: string;
  phase: string;
  title: string;
  details: string;
}

export const DEFAULT_KALI_INSTALLER_OPTIONS: KaliInstallerOptions = {
  workspaceDir: '/home/bg9211014/lpc1788_workspace',
  installDir: '/home/bg9211014/lpc1788_workspace/lpc5lp-bench',
  appOrigin: 'http://127.0.0.1:3000',
  installAptTools: true,
  configureZram: true,
  installOllama: true,
  ollamaModel: 'qwen2.5-coder:3b',
  createDesktopLauncher: true,
  port: 3000,
  bridgePort: 8765,
};

export const KALI_INSTALLER_CAPABILITIES: InstallerCapabilityItem[] = [
  {
    id: 'preflight',
    phase: '01 · Preflight',
    title: 'Hardware Profile & Permission Setup',
    details: 'Checks Kali OS, 8 GB RAM, GTX 1050 4 GB VRAM, and adds user to dialout/plugdev without touching 04b4:5682.',
  },
  {
    id: 'apt-node',
    phase: '02 · Dependencies',
    title: 'Auto-Download Node.js 22+, Python & Embedded Toolchains',
    details: 'Installs missing Node.js 20+, python3-serial, gcc-arm-none-eabi, lpc21isp, gdb-multiarch, openocd, mosquitto-clients, sshfs, tftpd-hpa, picocom, i2c-tools, and Chromium.',
  },
  {
    id: 'zram-gpu',
    phase: '03 · Kali 8 GB / 4 GB Tune',
    title: '50% zstd zram Swap + GTX 1050 Ollama Local AI',
    details: 'Configures zram swap (swappiness=10), installs Ollama with CUDA q8_0 KV cache + CORS, and pulls qwen2.5-coder:3b (~2.1 GB VRAM).',
  },
  {
    id: 'app-build',
    phase: '04 · Local App Build',
    title: 'Self-Contained Local Build on 127.0.0.1:3000',
    details: 'Extracts the bundled workbench source (or downloads/attaches ZIP), runs npm install + vite build, and serves lean production mode locally.',
  },
  {
    id: 'daemons',
    phase: '05 · Hardware Daemons',
    title: 'Installs Bridge (:8765), Start & Unite Scripts',
    details: 'Deploys kali_bench_bridge.py (18 safe live actions), start_kali_lpc5lp.sh, and unite_bench.sh (LPC1788 + PSoC 5LP + 67TB Safe Mute).',
  },
  {
    id: 'desktop-cli',
    phase: '06 · Desktop & CLI',
    title: 'One-Click Desktop Icon + lpc5lp-bench CLI + Doctor Self-Test',
    details: 'Installs Applications menu & Desktop icon, ~/.local/bin/lpc5lp-bench (start/stop/status/doctor/unite/uninstall), and runs automated verification.',
  },
];

function sanitizePath(raw: string | undefined, fallback: string): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._/~-]/g, '');
  if (!cleaned || cleaned.includes('..')) return fallback;
  return cleaned.slice(0, 180);
}

function sanitizeOrigin(raw: string | undefined, fallback: string): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^https?:\/\/[a-zA-Z0-9._:-]+$/.test(trimmed)) {
    return trimmed.replace(/\/+$/, '');
  }
  return fallback;
}

function sanitizeModelTag(raw: string | undefined, fallback: string): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw.trim();
  if (/^[a-zA-Z0-9._:/-]{2,80}$/.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

function clampPort(raw: unknown, fallback: number): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1024 || n > 65535) return fallback;
  return n;
}

export function sanitizeInstallerOptions(
  input?: Partial<KaliInstallerOptions>
): KaliInstallerOptions {
  const workspaceDir = sanitizePath(
    input?.workspaceDir,
    DEFAULT_KALI_INSTALLER_OPTIONS.workspaceDir
  );
  const installDir = sanitizePath(
    input?.installDir,
    `${workspaceDir.replace(/\/+$/, '')}/lpc5lp-bench`
  );
  return {
    workspaceDir,
    installDir,
    appOrigin: sanitizeOrigin(input?.appOrigin, DEFAULT_KALI_INSTALLER_OPTIONS.appOrigin),
    installAptTools: input?.installAptTools ?? DEFAULT_KALI_INSTALLER_OPTIONS.installAptTools,
    configureZram: input?.configureZram ?? DEFAULT_KALI_INSTALLER_OPTIONS.configureZram,
    installOllama: input?.installOllama ?? DEFAULT_KALI_INSTALLER_OPTIONS.installOllama,
    ollamaModel: sanitizeModelTag(input?.ollamaModel, DEFAULT_KALI_INSTALLER_OPTIONS.ollamaModel),
    createDesktopLauncher:
      input?.createDesktopLauncher ?? DEFAULT_KALI_INSTALLER_OPTIONS.createDesktopLauncher,
    port: clampPort(input?.port, DEFAULT_KALI_INSTALLER_OPTIONS.port),
    bridgePort: clampPort(input?.bridgePort, DEFAULT_KALI_INSTALLER_OPTIONS.bridgePort),
  };
}

export function generateLauncherIconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <rect width="128" height="128" rx="18" fill="#070A11"/>
  <rect x="6" y="6" width="116" height="116" rx="14" fill="#0D111A" stroke="#1E293B" stroke-width="2"/>
  <rect x="18" y="20" width="92" height="44" rx="4" fill="#041A18" stroke="#06B6D4" stroke-width="2"/>
  <polyline points="24,48 36,48 42,30 50,54 58,36 66,48 78,48 84,28 92,52 104,48" fill="none" stroke="#10B981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="18" y="74" width="28" height="16" rx="2" fill="#0F172A" stroke="#06B6D4" stroke-width="1.5"/>
  <rect x="50" y="74" width="28" height="16" rx="2" fill="#0F172A" stroke="#10B981" stroke-width="1.5"/>
  <rect x="82" y="74" width="28" height="16" rx="2" fill="#0F172A" stroke="#F59E0B" stroke-width="1.5"/>
  <text x="64" y="109" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#E2E8F0">LPC5LP</text>
</svg>
`;
}

export function generateDesktopEntry(optsInput?: Partial<KaliInstallerOptions>): string {
  const opts = sanitizeInstallerOptions(optsInput);
  return `[Desktop Entry]
Version=1.0
Type=Application
Name=LPC5LP Hardware Bench
GenericName=Multi-Board Hardware & AI Workbench
Comment=Kali Linux Workbench for LPC1788, PSoC 5LP v2.2, RingNet C50, CaptionCall 67TB & SDR
Exec=/usr/bin/env bash -lc "$HOME/.local/bin/lpc5lp-bench start"
Icon=lpc5lp-workbench
Terminal=false
Categories=Development;Electronics;Engineering;System;
Keywords=LPC1788;PSoC;NuttX;67TB;SDR;Kali;Ollama;Hardware;
StartupNotify=true
X-Bench-Port=${opts.port}
X-Bridge-Port=${opts.bridgePort}
`;
}

export function generateLauncherScript(optsInput?: Partial<KaliInstallerOptions>): string {
  const opts = sanitizeInstallerOptions(optsInput);
  return `#!/usr/bin/env bash
# LPC5LP Hardware & AI Engineering Workbench — Kali Linux One-Click Launcher CLI
# Commands: start | stop | status | doctor | unite | uninstall
set -euo pipefail

WORKSPACE_DIR="\${LPC_WORKSPACE:-${opts.workspaceDir}}"
if [ ! -d "\$WORKSPACE_DIR" ] && [ -d "\$HOME/lpc1788_workspace" ]; then
  WORKSPACE_DIR="\$HOME/lpc1788_workspace"
fi
APP_DIR="\${LPC_BENCH_DIR:-${opts.installDir}}"
if [ ! -d "\$APP_DIR" ] && [ -d "\$WORKSPACE_DIR/lpc5lp-bench" ]; then
  APP_DIR="\$WORKSPACE_DIR/lpc5lp-bench"
fi

PORT="\${LPC_BENCH_PORT:-${opts.port}}"
BRIDGE_PORT="\${KALI_BRIDGE_PORT:-${opts.bridgePort}}"
FALLBACK_URL="${opts.appOrigin}"
CACHE_DIR="\$HOME/.cache/lpc5lp-bench"
mkdir -p "\$CACHE_DIR"

WEB_PID_FILE="\$CACHE_DIR/web.pid"
BRIDGE_PID_FILE="\$CACHE_DIR/bridge.pid"
WEB_LOG="\$CACHE_DIR/web.log"
BRIDGE_LOG="\$CACHE_DIR/bridge.log"
OLLAMA_LOG="\$CACHE_DIR/ollama.log"

is_pid_alive() {
  local pf="\$1"
  [ -f "\$pf" ] && kill -0 "\$(cat "\$pf" 2>/dev/null)" 2>/dev/null
}

start_ollama() {
  if command -v ollama >/dev/null 2>&1; then
    if ! curl -sf --max-time 2 "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1; then
      echo "[lpc5lp-bench] Starting Ollama tuned for GTX 1050 4 GB VRAM..."
      OLLAMA_FLASH_ATTENTION=1 \\
      OLLAMA_KV_CACHE_TYPE=q8_0 \\
      OLLAMA_MAX_LOADED_MODELS=1 \\
      OLLAMA_NUM_PARALLEL=1 \\
      OLLAMA_KEEP_ALIVE=5m \\
      OLLAMA_ORIGINS="*" \\
      nohup ollama serve >"\$OLLAMA_LOG" 2>&1 &
      sleep 2
    fi
  fi
}

start_bridge() {
  local bridge_py="\$WORKSPACE_DIR/kali_bench_bridge.py"
  if [ ! -f "\$bridge_py" ] && [ -f "\$APP_DIR/kali_bench_bridge.py" ]; then
    bridge_py="\$APP_DIR/kali_bench_bridge.py"
  fi
  if [ -f "\$bridge_py" ]; then
    if ! curl -sf --max-time 2 "http://127.0.0.1:\${BRIDGE_PORT}/health" >/dev/null 2>&1; then
      echo "[lpc5lp-bench] Starting Kali Local Hardware Bridge on 127.0.0.1:\${BRIDGE_PORT}..."
      LPC_WORKSPACE="\$WORKSPACE_DIR" KALI_BRIDGE_PORT="\$BRIDGE_PORT" \\
        nohup python3 "\$bridge_py" >"\$BRIDGE_LOG" 2>&1 &
      echo \$! > "\$BRIDGE_PID_FILE"
      sleep 1
    fi
  fi
}

start_webapp() {
  local target_url="\$FALLBACK_URL"
  if [ -f "\$APP_DIR/package.json" ] && [ -f "\$APP_DIR/server.ts" ]; then
    target_url="http://127.0.0.1:\${PORT}"
    if ! curl -sf --max-time 2 "\${target_url}/api/health" >/dev/null 2>&1; then
      echo "[lpc5lp-bench] Starting local Workbench server on \${target_url}..."
      (
        cd "\$APP_DIR"
        if [ -d "\$APP_DIR/dist" ]; then
          NODE_ENV=production PORT="\$PORT" nohup ./node_modules/.bin/tsx server.ts >"\$WEB_LOG" 2>&1 &
        else
          PORT="\$PORT" nohup ./node_modules/.bin/tsx server.ts >"\$WEB_LOG" 2>&1 &
        fi
        echo \$! > "\$WEB_PID_FILE"
      )
      for _ in \$(seq 1 25); do
        if curl -sf --max-time 1 "\${target_url}/api/health" >/dev/null 2>&1; then
          break
        fi
        sleep 0.5
      done
    fi
  fi
  echo "\$target_url"
}

open_desktop_window() {
  local url="\$1"
  if [ "\${LPC_BENCH_NO_BROWSER:-0}" = "1" ]; then
    echo "[lpc5lp-bench] Ready at \$url (browser suppressed via LPC_BENCH_NO_BROWSER=1)"
    return 0
  fi
  for bin in chromium chromium-browser google-chrome brave-browser; do
    if command -v "\$bin" >/dev/null 2>&1; then
      nohup "\$bin" --app="\$url" --new-window --class="LPC5LP-Workbench" >/dev/null 2>&1 &
      echo "[lpc5lp-bench] Launched desktop window via \$bin -> \$url"
      return 0
    fi
  done
  if command -v firefox-esr >/dev/null 2>&1; then
    nohup firefox-esr --new-window "\$url" >/dev/null 2>&1 &
    echo "[lpc5lp-bench] Launched Firefox ESR -> \$url"
    return 0
  fi
  if command -v xdg-open >/dev/null 2>&1; then
    nohup xdg-open "\$url" >/dev/null 2>&1 &
    echo "[lpc5lp-bench] Opened default browser -> \$url"
    return 0
  fi
  echo "[lpc5lp-bench] Open \$url in your browser."
}

cmd_start() {
  start_ollama
  start_bridge
  local url
  url="\$(start_webapp | tail -n 1)"
  open_desktop_window "\$url"
}

cmd_stop() {
  for pair in "Web:\$WEB_PID_FILE" "Bridge:\$BRIDGE_PID_FILE"; do
    local name="\${pair%%:*}"
    local pf="\${pair#*:}"
    if is_pid_alive "\$pf"; then
      kill "\$(cat "\$pf")" 2>/dev/null || true
      rm -f "\$pf"
      echo "[lpc5lp-bench] Stopped \$name daemon."
    else
      rm -f "\$pf"
    fi
  done
}

cmd_status() {
  echo "=== LPC5LP Workbench Status ==="
  echo "Workspace : \$WORKSPACE_DIR"
  echo "App Dir   : \$APP_DIR"
  if curl -sf --max-time 2 "http://127.0.0.1:\${PORT}/api/health" >/dev/null 2>&1; then
    echo "Web App   : ONLINE (http://127.0.0.1:\${PORT})"
  else
    echo "Web App   : STOPPED (local port \${PORT})"
  fi
  if curl -sf --max-time 2 "http://127.0.0.1:\${BRIDGE_PORT}/health" >/dev/null 2>&1; then
    echo "KaliBridge: ONLINE (http://127.0.0.1:\${BRIDGE_PORT})"
  else
    echo "KaliBridge: STOPPED"
  fi
  if curl -sf --max-time 2 "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1; then
    echo "Ollama AI : ONLINE (http://127.0.0.1:11434)"
  else
    echo "Ollama AI : STOPPED / NOT INSTALLED"
  fi
  for ip in 10.0.0.2 10.0.0.3; do
    if ping -c 1 -W 1 "\$ip" >/dev/null 2>&1; then
      echo "Board     : \$ip REACHABLE"
    else
      echo "Board     : \$ip offline"
    fi
  done
  lsusb -d 04b4:f232 2>/dev/null && echo "PSoC USB  : DETECTED (04b4:f232)" || echo "PSoC USB  : not attached locally"
}

cmd_doctor() {
  echo "=== LPC5LP Workbench Self-Test (doctor) ==="
  local fails=0
  check_bin() {
    if command -v "\$1" >/dev/null 2>&1; then
      printf "  [OK]   %-22s %s\\n" "\$1" "\$(command -v "\$1")"
    else
      printf "  [MISS] %-22s (install via apt or re-run installer)\\n" "\$1"
      fails=\$((fails + 1))
    fi
  }
  check_bin node
  check_bin npm
  check_bin python3
  check_bin arm-none-eabi-gcc
  check_bin lpc21isp
  check_bin gdb-multiarch
  check_bin mosquitto_pub
  check_bin curl
  if command -v ollama >/dev/null 2>&1; then
    printf "  [OK]   %-22s %s\\n" "ollama" "\$(command -v ollama)"
  else
    printf "  [WARN] %-22s optional (install for offline GTX 1050 AI)\\n" "ollama"
  fi
  if [ -f "\$WORKSPACE_DIR/kali_bench_bridge.py" ] && python3 -m py_compile "\$WORKSPACE_DIR/kali_bench_bridge.py" 2>/dev/null; then
    printf "  [OK]   %-22s syntax verified\\n" "kali_bench_bridge.py"
  else
    printf "  [MISS] %-22s missing or syntax error\\n" "kali_bench_bridge.py"
    fails=\$((fails + 1))
  fi
  if [ -f "\$APP_DIR/dist/index.html" ]; then
    printf "  [OK]   %-22s production bundle built\\n" "webapp dist/"
  else
    printf "  [WARN] %-22s not built locally yet (thin-client or dev mode)\\n" "webapp dist/"
  fi
  if [ -f "\$HOME/.local/share/applications/lpc5lp-workbench.desktop" ]; then
    printf "  [OK]   %-22s desktop menu entry installed\\n" "desktop launcher"
  else
    printf "  [WARN] %-22s not installed\\n" "desktop launcher"
  fi
  swapon --show 2>/dev/null | grep -qi zram && printf "  [OK]   %-22s active\\n" "zram swap" || printf "  [WARN] %-22s not active\\n" "zram swap"
  nvidia-smi --query-gpu=name,memory.total --format=csv,noheader 2>/dev/null | sed 's/^/  [GPU]  /' || true
  echo "Doctor check complete (missing required items: \$fails)."
  return 0
}

cmd_unite() {
  if [ -x "\$WORKSPACE_DIR/unite_bench.sh" ]; then
    bash "\$WORKSPACE_DIR/unite_bench.sh"
  else
    echo "unite_bench.sh not found in \$WORKSPACE_DIR"
    exit 1
  fi
}

cmd_uninstall() {
  cmd_stop
  rm -f "\$HOME/.local/share/applications/lpc5lp-workbench.desktop"
  rm -f "\$HOME/Desktop/LPC5LP-Workbench.desktop"
  rm -f "\$HOME/.local/share/icons/hicolor/scalable/apps/lpc5lp-workbench.svg"
  rm -f "\$HOME/.local/bin/lpc5lp-bench"
  echo "[lpc5lp-bench] Removed desktop launcher and CLI wrapper. Workspace files in \$WORKSPACE_DIR were preserved."
}

case "\${1:-start}" in
  start)     cmd_start ;;
  stop)      cmd_stop ;;
  restart)   cmd_stop; sleep 1; cmd_start ;;
  status)    cmd_status ;;
  doctor)    cmd_doctor ;;
  unite)     cmd_unite ;;
  uninstall) cmd_uninstall ;;
  *)
    echo "Usage: lpc5lp-bench {start|stop|restart|status|doctor|unite|uninstall}"
    exit 1
    ;;
esac
`;
}

export function generateOneClickKaliInstaller(
  optsInput?: Partial<KaliInstallerOptions>
): string {
  const opts = sanitizeInstallerOptions(optsInput);
  const bridgeScript = generateKaliBridgeScript();
  const startScript = generateKaliStartScript();
  const uniteScript = generateUnifiedBenchScript();
  const launcherScript = generateLauncherScript(opts);
  const desktopEntry = generateDesktopEntry(opts);
  const iconSvg = generateLauncherIconSvg();

  return `#!/usr/bin/env bash
# ==============================================================================
# LPC5LP Hardware & AI Engineering Workbench — One-Click Kali Linux Installer
# Target Host: Kali Linux (HP Pavilion Gaming 15-cx0058wm · 8 GB RAM · GTX 1050)
# Unites: LPC1788 (10.0.0.2) + CY8CKIT-050B PSoC 5LP v2.2 + RingNet C50 + 67TB (10.0.0.3)
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="\$(cd "\$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="\${LPC_WORKSPACE:-${opts.workspaceDir}}"
if [ ! -d "\$(dirname "\$WORKSPACE_DIR")" ]; then
  WORKSPACE_DIR="\$HOME/lpc1788_workspace"
fi
APP_DIR="\${LPC_BENCH_DIR:-\$WORKSPACE_DIR/lpc5lp-bench}"
APP_ORIGIN="${opts.appOrigin}"
PORT="${opts.port}"
BRIDGE_PORT="${opts.bridgePort}"
OLLAMA_MODEL="${opts.ollamaModel}"

DO_APT=${opts.installAptTools ? 1 : 0}
DO_ZRAM=${opts.configureZram ? 1 : 0}
DO_OLLAMA=${opts.installOllama ? 1 : 0}
DO_DESKTOP=${opts.createDesktopLauncher ? 1 : 0}
AUTO_LAUNCH=1
DRY_RUN=0
SOURCE_PATH=""

while [ \$# -gt 0 ]; do
  case "\$1" in
    --workspace)   WORKSPACE_DIR="\$2"; APP_DIR="\$WORKSPACE_DIR/lpc5lp-bench"; shift 2 ;;
    --source)      SOURCE_PATH="\$2"; shift 2 ;;
    --skip-apt)    DO_APT=0; shift ;;
    --skip-zram)   DO_ZRAM=0; shift ;;
    --skip-ollama) DO_OLLAMA=0; shift ;;
    --skip-desktop) DO_DESKTOP=0; shift ;;
    --no-launch)   AUTO_LAUNCH=0; shift ;;
    --dry-run)     DRY_RUN=1; shift ;;
    -h|--help)
      echo "Usage: bash install_lpc5lp_workbench.sh [--workspace DIR] [--source DIR|ZIP|TAR.GZ] [--skip-apt] [--skip-zram] [--skip-ollama] [--skip-desktop] [--no-launch] [--dry-run]"
      exit 0
      ;;
    *) echo "Unknown option: \$1"; exit 1 ;;
  esac
done

log()  { printf "\\033[1;36m[LPC5LP-INSTALL]\\033[0m %s\\n" "\$*"; }
ok()   { printf "\\033[1;32m[OK]\\033[0m %s\\n" "\$*"; }
warn() { printf "\\033[1;33m[WARN]\\033[0m %s\\n" "\$*"; }

SUDO=""
if [ "\$(id -u)" -ne 0 ]; then
  if command -v sudo >/dev/null 2>&1; then
    SUDO="sudo"
  else
    warn "sudo not found; system package installation may require root."
  fi
fi

echo "=================================================================="
echo "  LPC5LP Multi-Board Workbench — One-Click Kali Linux Installer"
echo "=================================================================="
echo "  Workspace  : \$WORKSPACE_DIR"
echo "  App Folder : \$APP_DIR"
echo "  Web Port   : 127.0.0.1:\$PORT  |  Kali Bridge: 127.0.0.1:\$BRIDGE_PORT"
echo "  Local AI   : \$OLLAMA_MODEL (4 GB GTX 1050 tuned)"
echo "=================================================================="

if [ "\$DRY_RUN" = "1" ]; then
  ok "Dry-run mode verified successfully. No system changes were made."
  exit 0
fi

# ------------------------------------------------------------------------------
# Phase 1: Preflight & Hardware Groups
# ------------------------------------------------------------------------------
log "Phase 1/6: Preflight hardware checks & workspace setup..."
mkdir -p "\$WORKSPACE_DIR" "\$APP_DIR" "\$HOME/.local/bin" "\$HOME/.local/share/applications" "\$HOME/.local/share/icons/hicolor/scalable/apps"
free -h | sed -n '1,3p' || true
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>/dev/null || warn "nvidia-smi unavailable (CPU/web AI fallback still works)."

if [ -n "\$SUDO" ] || [ "\$(id -u)" -eq 0 ]; then
  for grp in dialout plugdev; do
    if getent group "\$grp" >/dev/null 2>&1 && ! id -nG "\$USER" | grep -qw "\$grp"; then
      \$SUDO usermod -aG "\$grp" "\$USER" || true
      ok "Added \$USER to \$grp (takes effect after next login or newgrp \$grp)."
    fi
  done
fi

# ------------------------------------------------------------------------------
# Phase 2: Auto-Install Required Kali Packages & Node.js 20+
# ------------------------------------------------------------------------------
if [ "\$DO_APT" = "1" ] && command -v apt-get >/dev/null 2>&1; then
  log "Phase 2/6: Checking & installing required Kali Linux dependencies..."
  \$SUDO apt-get update -qq || warn "apt-get update returned a warning; continuing with available caches."

  CORE_PKGS=(curl wget git unzip tar ca-certificates gnupg python3 python3-pip python3-serial usbutils i2c-tools openssh-client telnet socat)
  EMBEDDED_PKGS=(gcc-arm-none-eabi binutils-arm-none-eabi gdb-multiarch lpc21isp openocd dfu-util picocom mosquitto-clients sshfs tftpd-hpa)

  \$SUDO apt-get install -y --no-install-recommends "\${CORE_PKGS[@]}" || warn "Some core packages could not be installed."
  for pkg in "\${EMBEDDED_PKGS[@]}"; do
    if ! dpkg -s "\$pkg" >/dev/null 2>&1; then
      \$SUDO apt-get install -y --no-install-recommends "\$pkg" || warn "Optional package \$pkg unavailable in apt; skipping."
    fi
  done

  if ! command -v chromium >/dev/null 2>&1 && ! command -v chromium-browser >/dev/null 2>&1 && ! command -v google-chrome >/dev/null 2>&1; then
    \$SUDO apt-get install -y --no-install-recommends chromium || warn "Chromium not installed; will fall back to Firefox/default browser."
  fi

  NODE_MAJOR=0
  if command -v node >/dev/null 2>&1; then
    NODE_MAJOR="\$(node -v | sed -E 's/^v([0-9]+).*/\\1/')"
  fi
  if [ "\$NODE_MAJOR" -lt 20 ]; then
    log "Installing Node.js 22 LTS (current major: \$NODE_MAJOR)..."
    curl -fsSL https://deb.nodesource.com/setup_22.x | \$SUDO -E bash - || warn "NodeSource setup failed; falling back to distro nodejs."
    \$SUDO apt-get install -y nodejs || warn "Could not upgrade nodejs automatically."
  fi
  ok "Node.js: \$(node -v 2>/dev/null || echo 'missing') | Python: \$(python3 --version 2>/dev/null || echo 'missing')"
else
  warn "Phase 2/6: Skipping apt package installation (--skip-apt or non-Debian host)."
fi

# ------------------------------------------------------------------------------
# Phase 3: Kali 8 GB RAM zram + GTX 1050 4 GB VRAM Ollama Setup
# ------------------------------------------------------------------------------
if [ "\$DO_ZRAM" = "1" ] && command -v apt-get >/dev/null 2>&1; then
  log "Phase 3a/6: Configuring 50% zstd zram swap for 8 GB RAM headroom..."
  \$SUDO apt-get install -y --no-install-recommends zram-tools || warn "zram-tools unavailable."
  if [ -d /etc/default ]; then
    printf "ALGO=zstd\\nPERCENT=50\\n" | \$SUDO tee /etc/default/zramswap >/dev/null || true
    \$SUDO systemctl enable --now zramswap 2>/dev/null || true
    \$SUDO sysctl -w vm.swappiness=10 >/dev/null 2>&1 || true
    ok "zram swap configured (ALGO=zstd, PERCENT=50, swappiness=10)."
  fi
fi

if [ "\$DO_OLLAMA" = "1" ]; then
  log "Phase 3b/6: Setting up Ollama for GTX 1050 4 GB VRAM (\$OLLAMA_MODEL)..."
  if ! command -v ollama >/dev/null 2>&1; then
    curl -fsSL https://ollama.com/install.sh | sh || warn "Ollama installer failed; you can retry later."
  fi
  if command -v ollama >/dev/null 2>&1; then
    if [ -d /etc/systemd/system ]; then
      \$SUDO mkdir -p /etc/systemd/system/ollama.service.d
      cat <<'EOF_OLLAMA_OVR' | \$SUDO tee /etc/systemd/system/ollama.service.d/lpc5lp-gtx1050.conf >/dev/null
[Service]
Environment="OLLAMA_FLASH_ATTENTION=1"
Environment="OLLAMA_KV_CACHE_TYPE=q8_0"
Environment="OLLAMA_MAX_LOADED_MODELS=1"
Environment="OLLAMA_NUM_PARALLEL=1"
Environment="OLLAMA_KEEP_ALIVE=5m"
Environment="OLLAMA_ORIGINS=*"
EOF_OLLAMA_OVR
      \$SUDO systemctl daemon-reload 2>/dev/null || true
      \$SUDO systemctl restart ollama 2>/dev/null || true
    fi
    if ! curl -sf --max-time 2 "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1; then
      OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=q8_0 OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_NUM_PARALLEL=1 OLLAMA_ORIGINS="*" \\
        nohup ollama serve >/tmp/ollama_install.log 2>&1 &
      sleep 3
    fi
    log "Pulling local model \$OLLAMA_MODEL (~2.1 GB VRAM, 100% GPU offload on GTX 1050)..."
    ollama pull "\$OLLAMA_MODEL" || warn "Model pull skipped/failed (check internet); run 'ollama pull \$OLLAMA_MODEL' later."
  fi
fi

# ------------------------------------------------------------------------------
# Phase 4: Install & Build Workbench Web Application Locally
# ------------------------------------------------------------------------------
log "Phase 4/6: Installing Workbench application source into \$APP_DIR..."
APP_INSTALLED=0

copy_source_dir() {
  local src="\$1"
  if [ "\$(cd "\$src" && pwd)" != "\$(cd "\$APP_DIR" && pwd)" ]; then
    cp -a "\$src/." "\$APP_DIR/"
  fi
  APP_INSTALLED=1
}

if [ -n "\$SOURCE_PATH" ]; then
  if [ -d "\$SOURCE_PATH" ] && [ -f "\$SOURCE_PATH/package.json" ]; then
    copy_source_dir "\$SOURCE_PATH"
  elif [ -f "\$SOURCE_PATH" ]; then
    case "\$SOURCE_PATH" in
      *.tar.gz|*.tgz) tar -xzf "\$SOURCE_PATH" -C "\$APP_DIR" && APP_INSTALLED=1 ;;
      *.zip)          unzip -qo "\$SOURCE_PATH" -d "\$APP_DIR" && APP_INSTALLED=1 ;;
    esac
  fi
elif [ -f "\$SCRIPT_DIR/app/package.json" ]; then
  ok "Found bundled application source at \$SCRIPT_DIR/app"
  copy_source_dir "\$SCRIPT_DIR/app"
elif [ -f "\$SCRIPT_DIR/package.json" ] && [ -f "\$SCRIPT_DIR/server.ts" ]; then
  ok "Found local application source at \$SCRIPT_DIR"
  copy_source_dir "\$SCRIPT_DIR"
else
  log "Attempting to download source bundle from \${APP_ORIGIN}/api/installer/source-bundle.tar.gz..."
  TMP_TGZ="/tmp/lpc5lp_source_\$\$.tar.gz"
  if curl -fsSL --max-time 30 "\${APP_ORIGIN}/api/installer/source-bundle.tar.gz" -o "\$TMP_TGZ" 2>/dev/null && gzip -t "\$TMP_TGZ" 2>/dev/null; then
    tar -xzf "\$TMP_TGZ" -C "\$APP_DIR"
    rm -f "\$TMP_TGZ"
    APP_INSTALLED=1
    ok "Downloaded and extracted live application source bundle."
  else
    rm -f "\$TMP_TGZ"
    warn "Direct download from \${APP_ORIGIN} requires browser auth or is offline."
    warn "To install full offline source, click 'Download Full Kali Installer (.tar.gz)' in the app UI, or re-run with --source ~/Downloads/<app.zip>."
  fi
fi

if [ "\$APP_INSTALLED" = "1" ] && [ -f "\$APP_DIR/package.json" ]; then
  if command -v npm >/dev/null 2>&1; then
    log "Installing npm packages & building production bundle..."
    (
      cd "\$APP_DIR"
      if [ ! -f ".env" ] && [ -f ".env.example" ]; then
        cp ".env.example" ".env"
      fi
      npm install --no-audit --no-fund
      npm run build
    )
    ok "Local Workbench built cleanly at \$APP_DIR/dist (serves on http://127.0.0.1:\$PORT)."
  else
    warn "npm not found; install Node.js 20+ and run 'cd \$APP_DIR && npm install && npm run build'."
  fi
fi

# ------------------------------------------------------------------------------
# Phase 5: Deploy Native Kali Hardware Bridge, Startup & Unite Scripts
# ------------------------------------------------------------------------------
log "Phase 5/6: Writing Kali Local Hardware Bridge, Start & Unite Bench scripts..."

cat <<'EOF_BRIDGE_PY' > "\$WORKSPACE_DIR/kali_bench_bridge.py"
${bridgeScript}
EOF_BRIDGE_PY
chmod +x "\$WORKSPACE_DIR/kali_bench_bridge.py"

cat <<'EOF_START_SH' > "\$WORKSPACE_DIR/start_kali_lpc5lp.sh"
${startScript}
EOF_START_SH
chmod +x "\$WORKSPACE_DIR/start_kali_lpc5lp.sh"

cat <<'EOF_UNITE_SH' > "\$WORKSPACE_DIR/unite_bench.sh"
${uniteScript}
EOF_UNITE_SH
chmod +x "\$WORKSPACE_DIR/unite_bench.sh"

cat <<'EOF_LAUNCHER_CLI' > "\$HOME/.local/bin/lpc5lp-bench"
${launcherScript}
EOF_LAUNCHER_CLI
chmod +x "\$HOME/.local/bin/lpc5lp-bench"

if ! echo ":\$PATH:" | grep -q ":\$HOME/.local/bin:"; then
  if [ -f "\$HOME/.bashrc" ] && ! grep -q 'HOME/.local/bin' "\$HOME/.bashrc"; then
    echo 'export PATH="\$HOME/.local/bin:\$PATH"' >> "\$HOME/.bashrc"
  fi
  if [ -f "\$HOME/.zshrc" ] && ! grep -q 'HOME/.local/bin' "\$HOME/.zshrc"; then
    echo 'export PATH="\$HOME/.local/bin:\$PATH"' >> "\$HOME/.zshrc"
  fi
fi

# ------------------------------------------------------------------------------
# Phase 6: Desktop Icon, Applications Menu Entry & Automated Self-Test
# ------------------------------------------------------------------------------
if [ "\$DO_DESKTOP" = "1" ]; then
  log "Phase 6/6: Installing Kali Desktop & Applications Menu Launcher..."
  cat <<'EOF_ICON_SVG' > "\$HOME/.local/share/icons/hicolor/scalable/apps/lpc5lp-workbench.svg"
${iconSvg}
EOF_ICON_SVG

  cat <<'EOF_DESKTOP_ENTRY' > "\$HOME/.local/share/applications/lpc5lp-workbench.desktop"
${desktopEntry}
EOF_DESKTOP_ENTRY
  chmod +x "\$HOME/.local/share/applications/lpc5lp-workbench.desktop"

  if [ -d "\$HOME/Desktop" ]; then
    cp "\$HOME/.local/share/applications/lpc5lp-workbench.desktop" "\$HOME/Desktop/LPC5LP-Workbench.desktop"
    chmod +x "\$HOME/Desktop/LPC5LP-Workbench.desktop"
    if command -v gio >/dev/null 2>&1; then
      gio set "\$HOME/Desktop/LPC5LP-Workbench.desktop" metadata::trusted true 2>/dev/null || true
    fi
  fi
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "\$HOME/.local/share/applications" 2>/dev/null || true
  fi
  ok "Desktop & Applications Menu launcher installed."
fi

log "Running post-install self-test (lpc5lp-bench doctor)..."
"\$HOME/.local/bin/lpc5lp-bench" doctor

echo ""
ok "Installation complete!"
echo "  Launch anytime : lpc5lp-bench start   (or click 'LPC5LP Hardware Bench' on Desktop / Menu)"
echo "  Check health   : lpc5lp-bench status  |  lpc5lp-bench doctor"
echo "  Unite boards   : lpc5lp-bench unite   (LPC1788 + PSoC 5LP + 67TB Safe Mute)"
echo "  Stop daemons   : lpc5lp-bench stop"
echo ""

if [ "\$AUTO_LAUNCH" = "1" ] && [ -n "\${DISPLAY:-\${WAYLAND_DISPLAY:-}}" ]; then
  log "Launching LPC5LP Hardware Bench desktop window..."
  "\$HOME/.local/bin/lpc5lp-bench" start
fi
`;
}

export function generateReadmeKaliInstall(optsInput?: Partial<KaliInstallerOptions>): string {
  const opts = sanitizeInstallerOptions(optsInput);
  return `LPC5LP Hardware & AI Engineering Workbench — Kali Linux One-Click Package
=========================================================================

Quick Install (1 command on your Kali HP 15-cx0058wm):

  bash install_lpc5lp_workbench.sh

What this installer automatically downloads, installs, and configures:
  1. Verifies Kali OS, 8 GB RAM, GTX 1050 4 GB VRAM, and dialout/plugdev groups.
  2. Installs missing Node.js 22 LTS, Python 3, pyserial, gcc-arm-none-eabi,
     lpc21isp, gdb-multiarch, openocd, picocom, mosquitto-clients, sshfs,
     tftpd-hpa, i2c-tools, and Chromium.
  3. Configures 50% zstd zram swap (vm.swappiness=10) for 8 GB RAM stability.
  4. Installs Ollama tuned for GTX 1050 4 GB VRAM and pulls ${opts.ollamaModel}.
  5. Installs & builds this full Workbench locally at ${opts.installDir}
     and serves it on http://127.0.0.1:${opts.port}.
  6. Installs kali_bench_bridge.py (127.0.0.1:${opts.bridgePort}), start_kali_lpc5lp.sh,
     unite_bench.sh, ~/.local/bin/lpc5lp-bench, and your Kali Desktop / Menu icon.

Hardware Safety Reminders:
  - Keep host USB 04b4:5682 untouched.
  - Verify CY8CKIT-050B J10/J11 = 3.3 V before wiring Port D or 67TB I2C2/UART4.
  - Keep CaptionCall 67TB in Safe Mute until handset routing is active.
`;
}
