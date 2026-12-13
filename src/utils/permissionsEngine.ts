// Pure, decoupled Permissions & AI Decision Pattern Governance Engine
// Governs every capability across the Workbench App, AI Engineer, Kali Bridge, and Hardware Targets.

export type PermissionPolicyLevel = 'auto_allow' | 'ask_session' | 'require_confirm' | 'hard_deny';

export type PermissionDomain =
  | 'App & Stock Evolution'
  | 'IDE & Local Workspace'
  | 'Hardware Flash & Boot'
  | 'Power, Analog & RF Rails'
  | 'Debug, GDB & Telemetry'
  | 'Web & AI Retrieval';

export type RiskTier = 'Low' | 'Medium' | 'High' | 'Critical';

export interface PermissionRule {
  id: string;
  title: string;
  domain: PermissionDomain;
  risk: RiskTier;
  description: string;
  hardwareScope: string;
  policy: PermissionPolicyLevel;
  safetyLocked?: boolean; // Immutable hardware-protection default (prevents accidental bricking/damage)
  rationale: string;
}

export interface DecisionPatternPreset {
  id: string;
  name: string;
  tagline: string;
  summary: string;
  idealFor: string;
  overrides: Record<string, PermissionPolicyLevel>;
}

export interface PermissionAuditEntry {
  id: string;
  timestamp: string;
  ruleId: string;
  ruleTitle: string;
  actor: 'AI Engineer' | 'Operator' | 'Auto-Heal' | 'IDE Build';
  outcome: 'allowed' | 'session_approved' | 'prompted' | 'blocked';
  note: string;
}

export interface PermissionEvaluation {
  ruleId: string;
  ruleTitle: string;
  policy: PermissionPolicyLevel;
  allowedImmediately: boolean;
  requiresPrompt: boolean;
  hardBlocked: boolean;
  reason: string;
}

export const PERMISSION_LEVEL_META: Record<
  PermissionPolicyLevel,
  { label: string; shortLabel: string; description: string }
> = {
  auto_allow: {
    label: 'Auto-Allow',
    shortLabel: 'AUTO',
    description: 'AI Engineer and automated workflows may execute this action immediately without pausing.',
  },
  ask_session: {
    label: 'Ask Once / Session',
    shortLabel: 'SESSION',
    description: 'Prompts you once; once approved, allowed for the rest of this workbench session.',
  },
  require_confirm: {
    label: 'Confirm Every Time',
    shortLabel: 'CONFIRM',
    description: 'Requires explicit click-to-approve + safety gate review before every execution.',
  },
  hard_deny: {
    label: 'Hard Deny (Locked)',
    shortLabel: 'DENY',
    description: 'Blocked everywhere across AI Engineer, Auto-Heal, IDE, and Kali Bridge.',
  },
};

export const INITIAL_PERMISSION_RULES: PermissionRule[] = [
  // Domain 1: App & Stock Evolution
  {
    id: 'perm-app-memory',
    title: 'Update Hardware Memory & Verification Status',
    domain: 'App & Stock Evolution',
    risk: 'Low',
    description: 'Allow AI Engineer & Auto-Detect to save memory facts and update Confirmed/Assumed/Issue states.',
    hardwareScope: 'Workbench State',
    policy: 'auto_allow',
    rationale: 'Keeps startup verification matrix synchronized with live hardware test results.',
  },
  {
    id: 'perm-app-evolve-stock',
    title: 'Enhance & Correct Stock App Features / Skills',
    domain: 'App & Stock Evolution',
    risk: 'Medium',
    description: 'Allow AI Engineer to update stock startup checks, built-in debug skills, and starter IDE templates when new hardware facts arise.',
    hardwareScope: 'Workbench Stock Features',
    policy: 'ask_session',
    rationale: 'Lets the workbench evolve automatically with new findings while giving you session oversight.',
  },
  {
    id: 'perm-app-runtime-plugin',
    title: 'Mount New Runtime Custom Tools / Widgets',
    domain: 'App & Stock Evolution',
    risk: 'Low',
    description: 'Allow AI Feature Forge to register and render new declarative Custom Tool widgets in the IDE Plugin Runner.',
    hardwareScope: 'Workbench UI Sandbox',
    policy: 'auto_allow',
    rationale: 'Declarative sandbox plugins cannot execute arbitrary JS or harm connected boards.',
  },
  // Domain 2: IDE & Local Workspace
  {
    id: 'perm-ide-write-workspace',
    title: 'Write & Patch Files in Kali Workspace',
    domain: 'IDE & Local Workspace',
    risk: 'Medium',
    description: 'Save IDE files directly into /home/bg9211014/lpc1788_workspace via Kali Bridge (:8765) path-confined API.',
    hardwareScope: 'Kali HP 15 Workspace',
    policy: 'ask_session',
    rationale: 'Speeds up edit-compile-debug cycles while confining writes strictly inside workspace root.',
  },
  {
    id: 'perm-ide-compile-lint',
    title: 'Run Local Compilers & 91-Sym ELF Audits',
    domain: 'IDE & Local Workspace',
    risk: 'Low',
    description: 'Execute arm-none-eabi-gcc, comm -23 symbol checks, and Python syntax checks via Kali Bridge.',
    hardwareScope: 'Kali Host Toolchain',
    policy: 'auto_allow',
    rationale: 'Read/build-only host operations with zero physical hardware side effects.',
  },
  {
    id: 'perm-ide-deploy-elf',
    title: 'Stage ELFs to LPC1788 SD / SCP Panels to 67TB',
    domain: 'IDE & Local Workspace',
    risk: 'Medium',
    description: 'Push compiled .elf binaries to LPC1788 /mnt/sdcard/bin/ or Python UI panels to 67TB (10.0.0.3).',
    hardwareScope: 'LPC1788 SD & 67TB Rootfs',
    policy: 'require_confirm',
    rationale: 'Modifies live target filesystems; confirming prevents accidental overwrite of working apps.',
  },
  // Domain 3: Hardware Flash & Boot
  {
    id: 'perm-hw-flash-lpc',
    title: 'Flash LPC1788 NuttX Kernel (lpc21isp 57600)',
    domain: 'Hardware Flash & Boot',
    risk: 'High',
    description: 'Write nuttx.bin (<= 524,288 B) to LPC1788 internal flash via /dev/ttyUSB0 at 57600 baud.',
    hardwareScope: 'LPC1788 Internal Flash',
    policy: 'require_confirm',
    rationale: 'Verifies flash budget <= 512 KiB and ensures /dev/ttyUSB0 is free before erasing flash.',
  },
  {
    id: 'perm-hw-flash-psoc-ring',
    title: 'Flash PSoC 5LP v2.2 or RingNet C50 over SWD',
    domain: 'Hardware Flash & Boot',
    risk: 'High',
    description: 'Program CY8CKIT-050B via J15->J3 or unlock/flash RingNet C50 nRF52832 over J15->CN1 SWD.',
    hardwareScope: 'PSoC 5LP & RingNet C50',
    policy: 'require_confirm',
    rationale: 'Requires confirming correct SWD jumper target (CN1 vs J3) and BAT+/- removal.',
  },
  {
    id: 'perm-hw-67tb-ramboot',
    title: 'Run CaptionCall 67TB RAM-Only TFTP Recovery',
    domain: 'Hardware Flash & Boot',
    risk: 'High',
    description: 'Stage uImage-6.6-bonanza & uRamdisk-ramonly.uimage and run bonanza_bench.py boot-66 over J5 CP2102.',
    hardwareScope: 'CaptionCall 67TB RAM',
    policy: 'require_confirm',
    rationale: 'Non-destructive RAM boot, but requires J5 UART cable & 12 V J7 barrel power verification.',
  },
  {
    id: 'perm-hw-67tb-factory-p3',
    title: 'Write 67TB Factory eMMC p3 or U-Boot saveenv',
    domain: 'Hardware Flash & Boot',
    risk: 'Critical',
    description: 'Protect factory Slot 1 (mmcblk0p3 / mmcblk1p3) and U-Boot environment from irreversible writes.',
    hardwareScope: 'CaptionCall 67TB eMMC p3',
    policy: 'hard_deny',
    safetyLocked: true,
    rationale: 'Permanent bench safety rule: keep factory Slot 1 untouched and recover strictly in RAM.',
  },
  // Domain 4: Power, Analog & RF Rails
  {
    id: 'perm-rf-mesh-tx',
    title: 'RingNet SX1262 LoRa TX (<= +14 dBm on J15-2)',
    domain: 'Power, Analog & RF Rails',
    risk: 'Medium',
    description: 'Transmit US915 Meshtastic packets or RF sweeps within the +14 dBm J15-2 rail ceiling.',
    hardwareScope: 'RingNet SX1262 RF',
    policy: 'ask_session',
    rationale: 'Requires confirming a 50-ohm antenna is attached to prevent PA mismatch damage.',
  },
  {
    id: 'perm-hw-67tb-audio-unlock',
    title: 'Unmute / Unlock 67TB Audio (> -20 dB SPL)',
    domain: 'Power, Analog & RF Rails',
    risk: 'High',
    description: 'Release CaptionCall 67TB Safe Mute interlock (speaker path can reach 121.5 dB SPL).',
    hardwareScope: 'CaptionCall 67TB Audio',
    policy: 'require_confirm',
    rationale: 'Hearing protection safeguard: Safe Mute stays active unless handset route is armed.',
  },
  {
    id: 'perm-hw-psoc-usb-mode',
    title: 'Switch PSoC 5LP USB Personality (SUMP/Serprog/etc.)',
    domain: 'Power, Analog & RF Rails',
    risk: 'Medium',
    description: 'Switch CY8CKIT-050B out of USB_MODE_RPC (drops /dev/ttyACM0 RPC until SW2 1s rescue).',
    hardwareScope: 'PSoC 5LP USBFS',
    policy: 'require_confirm',
    rationale: 'Prevents unintended loss of RPC link mid-session.',
  },
  {
    id: 'perm-hw-forbidden-rails',
    title: 'Forbidden Hardware Hazard Operations (i2c-0 / JFET TX / 0x2008c110)',
    domain: 'Power, Analog & RF Rails',
    risk: 'Critical',
    description: 'Blocks touching 67TB /dev/i2c-0, transmitting into powered JFET HF whip, touching P0[2]/P0[4], or reading LPC 0x2008c110.',
    hardwareScope: 'Cross-Board Physical Safety',
    policy: 'hard_deny',
    safetyLocked: true,
    rationale: 'Hardware-damage & bus-fault protection invariant across all boards.',
  },
  // Domain 5: Debug, GDB & Telemetry
  {
    id: 'perm-debug-read-probes',
    title: 'Run Read-Only Bench Probes & Telemetry Captures',
    domain: 'Debug, GDB & Telemetry',
    risk: 'Low',
    description: 'Execute ping, lsusb, psoc_cli --selftest, DMM/Scope/LA16 reads, SDR status, and LPC screen.bmp capture.',
    hardwareScope: 'All Boards (Read-Only)',
    policy: 'auto_allow',
    rationale: 'Safe passive inspection required for Auto-Detect and Live Telemetry.',
  },
  {
    id: 'perm-debug-gdb-control',
    title: 'Halt / Reset / Write Memory via GDB RSP (:3333)',
    domain: 'Debug, GDB & Telemetry',
    risk: 'Medium',
    description: 'Set up to 6 ARM FPB breakpoints, halt/resume CPU cores, or patch live RAM over gdbstub.elf.',
    hardwareScope: 'ARM / RISC-V / STM8 Targets',
    policy: 'ask_session',
    rationale: 'Halting a running target can pause USB/RF tasks until resumed.',
  },
  {
    id: 'perm-debug-autoheal-run',
    title: 'Execute AI Self-Healing Recovery Commands via Bridge',
    domain: 'Debug, GDB & Telemetry',
    risk: 'Medium',
    description: 'Allow AI Self-Heal Runbooks to invoke allowlisted recovery commands (e.g., Safe Mute, j15reset, nmcli route fix).',
    hardwareScope: 'Kali Bridge Allowlist',
    policy: 'require_confirm',
    rationale: 'Step-by-step approval ensures every automated repair passes your safety gate.',
  },
  // Domain 6: Web & AI Retrieval
  {
    id: 'perm-ai-web-skills',
    title: 'Retrieve New Debug Skills via Grounded Web Search',
    domain: 'Web & AI Retrieval',
    risk: 'Low',
    description: 'Query server-side Gemini with Google Search grounding to pull datasheets, errata, and protocol debug skills.',
    hardwareScope: 'Web Research & Skill Bank',
    policy: 'auto_allow',
    rationale: 'Read-only external lookup that expands your local offline skill bank with cited sources.',
  },
];

export const DECISION_PATTERN_PRESETS: DecisionPatternPreset[] = [
  {
    id: 'strict-guard',
    name: 'Strict Hardware Guard',
    tagline: 'Manual confirmation for every write, debug halt, RF TX, and stock update',
    summary:
      'AI Engineer can freely run read-only diagnostics, compile/lint checks, and web skill retrieval, but pauses for explicit approval on every file write, stock feature change, debug halt, or hardware action.',
    idealFor: 'First-time wiring bring-up, delicate 67TB recovery, and high-voltage/RF experiments.',
    overrides: {
      'perm-app-memory': 'auto_allow',
      'perm-app-evolve-stock': 'require_confirm',
      'perm-app-runtime-plugin': 'ask_session',
      'perm-ide-write-workspace': 'require_confirm',
      'perm-ide-compile-lint': 'auto_allow',
      'perm-ide-deploy-elf': 'require_confirm',
      'perm-hw-flash-lpc': 'require_confirm',
      'perm-hw-flash-psoc-ring': 'require_confirm',
      'perm-hw-67tb-ramboot': 'require_confirm',
      'perm-hw-67tb-factory-p3': 'hard_deny',
      'perm-rf-mesh-tx': 'require_confirm',
      'perm-hw-67tb-audio-unlock': 'require_confirm',
      'perm-hw-psoc-usb-mode': 'require_confirm',
      'perm-hw-forbidden-rails': 'hard_deny',
      'perm-debug-read-probes': 'auto_allow',
      'perm-debug-gdb-control': 'require_confirm',
      'perm-debug-autoheal-run': 'require_confirm',
      'perm-ai-web-skills': 'auto_allow',
    },
  },
  {
    id: 'balanced-copilot',
    name: 'Balanced Bench Co-Pilot (Recommended)',
    tagline: 'Fast software iteration + session trust for debug, strict confirmation for flashing & power/audio',
    summary:
      'Auto-allows telemetry, compilation, memory sync, and custom plugins; asks once per session for stock app enhancements, workspace writes, GDB control, and <=+14 dBm LoRa TX; always confirms MCU flashing and audio unlock.',
    idealFor: 'Daily embedded development across LPC1788, PSoC 5LP, RingNet, and 67TB.',
    overrides: {
      'perm-app-memory': 'auto_allow',
      'perm-app-evolve-stock': 'ask_session',
      'perm-app-runtime-plugin': 'auto_allow',
      'perm-ide-write-workspace': 'ask_session',
      'perm-ide-compile-lint': 'auto_allow',
      'perm-ide-deploy-elf': 'require_confirm',
      'perm-hw-flash-lpc': 'require_confirm',
      'perm-hw-flash-psoc-ring': 'require_confirm',
      'perm-hw-67tb-ramboot': 'require_confirm',
      'perm-hw-67tb-factory-p3': 'hard_deny',
      'perm-rf-mesh-tx': 'ask_session',
      'perm-hw-67tb-audio-unlock': 'require_confirm',
      'perm-hw-psoc-usb-mode': 'require_confirm',
      'perm-hw-forbidden-rails': 'hard_deny',
      'perm-debug-read-probes': 'auto_allow',
      'perm-debug-gdb-control': 'ask_session',
      'perm-debug-autoheal-run': 'require_confirm',
      'perm-ai-web-skills': 'auto_allow',
    },
  },
  {
    id: 'autonomous-software',
    name: 'Autonomous Software & Self-Heal + Guarded Flash',
    tagline: 'AI Engineer freely evolves app features, writes code, and runs safe self-heal steps; flashing stays guarded',
    summary:
      'Maximizes AI Engineer speed for app upgrades, workspace code patching, GDB inspection, and non-destructive bridge self-healing while keeping all MCU flash writes, 67TB audio unlock, and critical hardware locks protected.',
    idealFor: 'Rapid feature engineering, automated regression loops, and continuous bench optimization.',
    overrides: {
      'perm-app-memory': 'auto_allow',
      'perm-app-evolve-stock': 'auto_allow',
      'perm-app-runtime-plugin': 'auto_allow',
      'perm-ide-write-workspace': 'auto_allow',
      'perm-ide-compile-lint': 'auto_allow',
      'perm-ide-deploy-elf': 'ask_session',
      'perm-hw-flash-lpc': 'require_confirm',
      'perm-hw-flash-psoc-ring': 'require_confirm',
      'perm-hw-67tb-ramboot': 'require_confirm',
      'perm-hw-67tb-factory-p3': 'hard_deny',
      'perm-rf-mesh-tx': 'auto_allow',
      'perm-hw-67tb-audio-unlock': 'require_confirm',
      'perm-hw-psoc-usb-mode': 'ask_session',
      'perm-hw-forbidden-rails': 'hard_deny',
      'perm-debug-read-probes': 'auto_allow',
      'perm-debug-gdb-control': 'auto_allow',
      'perm-debug-autoheal-run': 'ask_session',
      'perm-ai-web-skills': 'auto_allow',
    },
  },
  {
    id: 'read-only-audit',
    name: 'Read-Only Observer Mode',
    tagline: 'Zero mutations or hardware writes — safe inspection & planning only',
    summary:
      'Locks down all file writes, stock mutations, deployments, flashing, and RF transmissions to Hard Deny while allowing passive probes, linting, and AI diagnostics.',
    idealFor: 'Reviewing unfamiliar hardware states, auditing logs, or handing the laptop to another operator.',
    overrides: {
      'perm-app-memory': 'ask_session',
      'perm-app-evolve-stock': 'hard_deny',
      'perm-app-runtime-plugin': 'hard_deny',
      'perm-ide-write-workspace': 'hard_deny',
      'perm-ide-compile-lint': 'auto_allow',
      'perm-ide-deploy-elf': 'hard_deny',
      'perm-hw-flash-lpc': 'hard_deny',
      'perm-hw-flash-psoc-ring': 'hard_deny',
      'perm-hw-67tb-ramboot': 'hard_deny',
      'perm-hw-67tb-factory-p3': 'hard_deny',
      'perm-rf-mesh-tx': 'hard_deny',
      'perm-hw-67tb-audio-unlock': 'hard_deny',
      'perm-hw-psoc-usb-mode': 'hard_deny',
      'perm-hw-forbidden-rails': 'hard_deny',
      'perm-debug-read-probes': 'auto_allow',
      'perm-debug-gdb-control': 'hard_deny',
      'perm-debug-autoheal-run': 'hard_deny',
      'perm-ai-web-skills': 'auto_allow',
    },
  },
];

export function applyDecisionPatternPreset(
  rules: PermissionRule[],
  presetId: string
): PermissionRule[] {
  const preset = DECISION_PATTERN_PRESETS.find((p) => p.id === presetId);
  if (!preset) return rules;
  return rules.map((rule) => {
    if (rule.safetyLocked) {
      return { ...rule, policy: 'hard_deny' };
    }
    const next = preset.overrides[rule.id];
    return next ? { ...rule, policy: next } : rule;
  });
}

export function applyPermissionPatch(
  rules: PermissionRule[],
  overrides: Partial<Record<string, PermissionPolicyLevel>>
): { updated: PermissionRule[]; changedCount: number; skippedLocked: string[] } {
  let changedCount = 0;
  const skippedLocked: string[] = [];
  const validLevels = new Set<PermissionPolicyLevel>([
    'auto_allow',
    'ask_session',
    'require_confirm',
    'hard_deny',
  ]);

  const updated = rules.map((rule) => {
    const target = overrides[rule.id];
    if (!target || !validLevels.has(target)) return rule;
    if (rule.safetyLocked && target !== 'hard_deny') {
      skippedLocked.push(rule.id);
      return rule;
    }
    if (rule.policy !== target) {
      changedCount += 1;
      return { ...rule, policy: target };
    }
    return rule;
  });

  return { updated, changedCount, skippedLocked };
}

export function evaluatePermission(
  rules: PermissionRule[],
  ruleId: string,
  sessionApprovedIds: string[] = []
): PermissionEvaluation {
  const rule = rules.find((r) => r.id === ruleId);
  if (!rule) {
    return {
      ruleId,
      ruleTitle: ruleId,
      policy: 'require_confirm',
      allowedImmediately: false,
      requiresPrompt: true,
      hardBlocked: false,
      reason: 'Unrecognized permission rule — defaulting to explicit confirmation.',
    };
  }

  if (rule.safetyLocked || rule.policy === 'hard_deny') {
    return {
      ruleId: rule.id,
      ruleTitle: rule.title,
      policy: 'hard_deny',
      allowedImmediately: false,
      requiresPrompt: false,
      hardBlocked: true,
      reason: rule.safetyLocked
        ? `Locked by hardware safety invariant: ${rule.rationale}`
        : `Blocked by your active Permission Policy (${rule.title} is set to Hard Deny).`,
    };
  }

  if (rule.policy === 'auto_allow') {
    return {
      ruleId: rule.id,
      ruleTitle: rule.title,
      policy: 'auto_allow',
      allowedImmediately: true,
      requiresPrompt: false,
      hardBlocked: false,
      reason: `Auto-allowed by your Decision Pattern (${rule.domain}).`,
    };
  }

  if (rule.policy === 'ask_session') {
    const alreadyApproved = sessionApprovedIds.includes(rule.id);
    return {
      ruleId: rule.id,
      ruleTitle: rule.title,
      policy: 'ask_session',
      allowedImmediately: alreadyApproved,
      requiresPrompt: !alreadyApproved,
      hardBlocked: false,
      reason: alreadyApproved
        ? 'Approved once for this session — proceeding.'
        : 'Requires one-time session approval before running.',
    };
  }

  return {
    ruleId: rule.id,
    ruleTitle: rule.title,
    policy: 'require_confirm',
    allowedImmediately: false,
    requiresPrompt: true,
    hardBlocked: false,
    reason: `Explicit confirmation + safety gate required (${rule.rationale}).`,
  };
}

export function summarizePermissionPolicy(rules: PermissionRule[]): {
  autoAllow: number;
  askSession: number;
  requireConfirm: number;
  hardDeny: number;
  lockedCount: number;
  promptDigest: string;
} {
  let autoAllow = 0;
  let askSession = 0;
  let requireConfirm = 0;
  let hardDeny = 0;
  let lockedCount = 0;

  for (const r of rules) {
    if (r.safetyLocked) lockedCount += 1;
    if (r.policy === 'auto_allow') autoAllow += 1;
    else if (r.policy === 'ask_session') askSession += 1;
    else if (r.policy === 'require_confirm') requireConfirm += 1;
    else hardDeny += 1;
  }

  const promptDigest = rules
    .map((r) => `- ${r.id} [${r.policy.toUpperCase()}${r.safetyLocked ? '/LOCKED' : ''}]: ${r.title}`)
    .join('\n');

  return { autoAllow, askSession, requireConfirm, hardDeny, lockedCount, promptDigest };
}

export function parsePermissionAdvisorResponse(
  rawText: string
): {
  patternName: string;
  summary: string;
  questionsToReview: string[];
  recommendedOverrides: Record<string, PermissionPolicyLevel>;
} {
  const validLevels = new Set<PermissionPolicyLevel>([
    'auto_allow',
    'ask_session',
    'require_confirm',
    'hard_deny',
  ]);
  const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as {
        patternName?: string;
        summary?: string;
        questionsToReview?: string[];
        recommendedOverrides?: Record<string, string>;
      };
      const overrides: Record<string, PermissionPolicyLevel> = {};
      if (parsed.recommendedOverrides && typeof parsed.recommendedOverrides === 'object') {
        for (const [k, v] of Object.entries(parsed.recommendedOverrides)) {
          if (validLevels.has(v as PermissionPolicyLevel)) {
            overrides[k] = v as PermissionPolicyLevel;
          }
        }
      }
      return {
        patternName: parsed.patternName?.trim() || 'Co-Designed Bench Pattern',
        summary: parsed.summary?.trim() || 'Tailored permission decision pattern balancing bench speed and physical safety.',
        questionsToReview: Array.isArray(parsed.questionsToReview)
          ? parsed.questionsToReview.filter((x) => typeof x === 'string' && x.trim().length > 0).slice(0, 5)
          : [],
        recommendedOverrides: overrides,
      };
    } catch {
      // Fall through to safe fallback
    }
  }

  return {
    patternName: 'Co-Designed Bench Pattern',
    summary: cleaned.slice(0, 280) || 'Review the recommended permission levels below.',
    questionsToReview: [
      'Should AI Engineer auto-update stock debug skills when new bench data arrives?',
      'Do you want session-level approval for workspace writes while keeping MCU flashing confirm-every-time?',
    ],
    recommendedOverrides: {},
  };
}
