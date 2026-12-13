import React, { useMemo, useState } from 'react';
import {
  Bug,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  HardDrive,
  Loader2,
  Lock,
  Play,
  Plus,
  Puzzle,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { HardwareBoardScope } from '../data/kaliEngineerData';
import {
  INITIAL_FLASH_VAULT,
  RuntimePluginAction,
  RuntimePluginSpec,
  computeFlashBudget,
  decodeArmHardFault,
  decodeRingNetMailbox,
} from '../utils/advancedBenchEngine';
import {
  PermissionAuditEntry,
  PermissionRule,
  evaluatePermission,
} from '../utils/permissionsEngine';

interface GdbVaultPanelProps {
  localBridgeUrl: string;
  localBridgeStatus: 'unknown' | 'connected' | 'offline';
  permissionRules: PermissionRule[];
  sessionApprovedIds: string[];
  onApproveSession: (ruleId: string) => void;
  onLogAudit: (entry: Omit<PermissionAuditEntry, 'id' | 'timestamp'>) => void;
  onEscalateToAi: (prompt: string) => void;
}

interface FpbSlot {
  index: number;
  registerHex: string;
  address: string;
  label: string;
  enabled: boolean;
}

const INITIAL_FPB_SLOTS: FpbSlot[] = [
  { index: 0, registerHex: '0xE0002008', address: '0x00001240', label: 'lpc17_40_mpu_sdram_exec', enabled: true },
  { index: 1, registerHex: '0xE000200C', address: '0x0003A810', label: 'usbhost_rxdata_work', enabled: true },
  { index: 2, registerHex: '0xE0002010', address: '0xA0000100', label: 'ELF SDRAM entry', enabled: false },
  { index: 3, registerHex: '0xE0002014', address: '0x00000000', label: 'Spare FPB Slot 3', enabled: false },
  { index: 4, registerHex: '0xE0002018', address: '0x00000000', label: 'Spare FPB Slot 4', enabled: false },
  { index: 5, registerHex: '0xE000201C', address: '0x00000000', label: 'Spare FPB Slot 5', enabled: false },
];

export const GdbVaultPanel: React.FC<GdbVaultPanelProps> = ({
  localBridgeUrl,
  localBridgeStatus,
  permissionRules,
  sessionApprovedIds,
  onApproveSession,
  onLogAudit,
  onEscalateToAi,
}) => {
  const [fpbSlots, setFpbSlots] = useState<FpbSlot[]>(INITIAL_FPB_SLOTS);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // HardFault decoder state
  const [cfsrInput, setCfsrInput] = useState('0x00008200');
  const [hfsrInput, setHfsrInput] = useState('0x40000000');
  const [pcInput, setPcInput] = useState('0xA000142C');

  // RingNet 0x20004000 RFNT Mailbox inspector state
  const [mbMagic, setMbMagic] = useState('0x52464E54');
  const [mbAes, setMbAes] = useState('0x03');
  const [mbFreqKhz, setMbFreqKhz] = useState(906875);
  const [mbTxDbm, setMbTxDbm] = useState(14);
  const [mbNodeId, setMbNodeId] = useState('!c50a1b2c');

  // Bridge execution & permission gate confirmation state
  const [bridgeOut, setBridgeOut] = useState<string | null>(null);
  const [runningAction, setRunningAction] = useState<string | null>(null);
  const [pendingGate, setPendingGate] = useState<{
    ruleId: string;
    action: string;
    label: string;
    isSessionAsk: boolean;
    reason: string;
  } | null>(null);

  const faultReport = useMemo(
    () => decodeArmHardFault(cfsrInput, hfsrInput, pcInput),
    [cfsrInput, hfsrInput, pcInput]
  );

  const mailboxState = useMemo(
    () =>
      decodeRingNetMailbox({
        magicHex: mbMagic,
        aesOkHex: mbAes,
        freqKhz: mbFreqKhz,
        txDbm: mbTxDbm,
        nodeId: mbNodeId,
      }),
    [mbMagic, mbAes, mbFreqKhz, mbTxDbm, mbNodeId]
  );

  const gdbScript = useMemo(() => {
    const active = fpbSlots.filter((s) => s.enabled && s.address.trim() !== '0x00000000');
    const bpLines = active.map((s) => `hbreak *${s.address.trim()} # FPB[${s.index}] ${s.label}`);
    return [
      'gdb-multiarch -q \\',
      '  -ex "target extended-remote 10.0.0.2:3333" \\',
      '  -ex "monitor halt" \\',
      '  -ex "info registers" \\',
      ...bpLines.map((b) => `  -ex "${b}" \\`),
      '  -ex "x/4wx 0xE000ED28"',
    ].join('\n');
  }, [fpbSlots]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  const executeBridgeAction = async (
    action: string,
    label: string,
    ruleId: string,
    bypassPrompt = false
  ) => {
    const ev = evaluatePermission(permissionRules, ruleId, sessionApprovedIds);
    if (ev.hardBlocked) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'IDE Build',
        outcome: 'blocked',
        note: `Blocked ${label}: ${ev.reason}`,
      });
      setBridgeOut(`[BLOCKED BY PERMISSIONS] ${ev.ruleTitle}: ${ev.reason}`);
      return;
    }

    if (ev.requiresPrompt && !bypassPrompt) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'IDE Build',
        outcome: 'prompted',
        note: `Awaiting confirmation for ${label}`,
      });
      setPendingGate({
        ruleId,
        action,
        label,
        isSessionAsk: ev.policy === 'ask_session',
        reason: ev.reason,
      });
      return;
    }

    setPendingGate(null);
    setRunningAction(action);
    onLogAudit({
      ruleId: ev.ruleId,
      ruleTitle: ev.ruleTitle,
      actor: 'IDE Build',
      outcome: ev.allowedImmediately ? 'allowed' : 'session_approved',
      note: `Executed ${label} via Kali Bridge (${action})`,
    });

    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        stdout?: string;
        stderr?: string;
        error?: string;
      };
      setBridgeOut(
        `[${label} · ${data.ok ? 'OK' : 'WARN'}]\n${(data.stdout || data.stderr || data.error || '(empty output)').trim()}`
      );
    } catch {
      setBridgeOut(
        `Kali Bridge (${localBridgeUrl}) is standby (${localBridgeStatus}). Start it via "lpc5lp-bench start" on Kali, or copy the gdb-multiarch / sha256sum commands shown here.`
      );
    } finally {
      setRunningAction(null);
    }
  };

  return (
    <section className="space-y-6">
      {/* Inline Permission Confirmation Banner when triggered */}
      {pendingGate && (
        <div className="p-4 border border-amber-500/50 bg-amber-500/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-amber-100">
            <div className="font-mono font-semibold text-amber-300">
              Permission Gate: {pendingGate.label}
            </div>
            <p className="mt-0.5 text-amber-200/90">{pendingGate.reason}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPendingGate(null)}
              className="px-2.5 py-1.5 text-xs font-mono border border-slate-700 text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            {pendingGate.isSessionAsk && (
              <button
                type="button"
                onClick={() => {
                  onApproveSession(pendingGate.ruleId);
                  void executeBridgeAction(pendingGate.action, pendingGate.label, pendingGate.ruleId, true);
                }}
                className="px-3 py-1.5 text-xs font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30"
              >
                Approve for Session &amp; Run
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                void executeBridgeAction(pendingGate.action, pendingGate.label, pendingGate.ruleId, true)
              }
              className="px-3 py-1.5 text-xs font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
            >
              Confirm Once &amp; Run
            </button>
          </div>
        </div>
      )}

      {/* Top Row: GDB RSP :3333 6-FPB Debugger + ARM HardFault Decoder */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Visual GDB RSP (:3333) & 6 ARM FPB Slots */}
        <div className="xl:col-span-6 bg-[#0D111A] border border-slate-800 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-400">
                <Bug className="w-3.5 h-3.5" />
                LPC1788 gdbstub.elf · 10.0.0.2:3333
              </div>
              <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                Visual GDB RSP &amp; 6-Slot ARM FPB Manager
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                void executeBridgeAction(
                  'gdb_regs_info',
                  'Poll GDB :3333 Registers',
                  'perm-debug-gdb-session'
                )
              }
              disabled={runningAction === 'gdb_regs_info'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
            >
              {runningAction === 'gdb_regs_info' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Poll Live Registers
            </button>
          </div>

          <div className="space-y-2">
            {fpbSlots.map((slot) => (
              <div
                key={slot.index}
                className="grid grid-cols-12 gap-2 items-center px-2.5 py-2 bg-[#070A11] border border-slate-800 text-xs"
              >
                <label className="col-span-3 flex items-center gap-2 font-mono text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slot.enabled}
                    onChange={(e) =>
                      setFpbSlots((prev) =>
                        prev.map((s) =>
                          s.index === slot.index ? { ...s, enabled: e.target.checked } : s
                        )
                      )
                    }
                    className="accent-cyan-400"
                  />
                  <span>FPB[{slot.index}]</span>
                </label>
                <span className="col-span-3 font-mono text-[11px] text-slate-500">
                  {slot.registerHex}
                </span>
                <input
                  type="text"
                  aria-label={`FPB slot ${slot.index} address`}
                  value={slot.address}
                  onChange={(e) =>
                    setFpbSlots((prev) =>
                      prev.map((s) =>
                        s.index === slot.index ? { ...s, address: e.target.value } : s
                      )
                    )
                  }
                  className="col-span-3 px-2 py-1 bg-[#0D111A] border border-slate-700 font-mono text-[11px] text-cyan-300"
                />
                <input
                  type="text"
                  aria-label={`FPB slot ${slot.index} symbol`}
                  value={slot.label}
                  onChange={(e) =>
                    setFpbSlots((prev) =>
                      prev.map((s) =>
                        s.index === slot.index ? { ...s, label: e.target.value } : s
                      )
                    )
                  }
                  className="col-span-3 px-2 py-1 bg-[#0D111A] border border-slate-700 font-mono text-[11px] text-slate-200"
                />
              </div>
            ))}
          </div>

          <div className="bg-[#070A11] border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-400">
                Generated gdb-multiarch Batch Command
              </span>
              <button
                type="button"
                onClick={() => handleCopy('gdb-script', gdbScript)}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
              >
                {copiedId === 'gdb-script' ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                {copiedId === 'gdb-script' ? 'Copied' : 'Copy GDB Cmd'}
              </button>
            </div>
            <pre className="text-[11px] font-mono text-cyan-200 overflow-x-auto whitespace-pre">
              {gdbScript}
            </pre>
          </div>
        </div>

        {/* Right: ARM HardFault CFSR/HFSR Decoder + RingNet 0x20004000 RFNT Mailbox */}
        <div className="xl:col-span-6 space-y-5">
          {/* ARM Cortex-M HardFault CFSR/HFSR Decoder */}
          <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <div className="text-[11px] font-mono text-amber-400">
                  Cortex-M3/M4 · 0xE000ED28 CFSR / 0xE000ED2C HFSR
                </div>
                <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                  ARM HardFault Register Decoder
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'BusFault 0x8200', cfsr: '0x00008200', hfsr: '0x40000000' },
                  { label: 'MPU 0x0001', cfsr: '0x00000001', hfsr: '0x40000000' },
                  { label: 'Thumb 0x20000', cfsr: '0x00020000', hfsr: '0x40000000' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCfsrInput(preset.cfsr);
                      setHfsrInput(preset.hfsr);
                    }}
                    className="px-2 py-1 text-[10px] font-mono border border-slate-700 bg-[#070A11] text-slate-300 hover:border-amber-400"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="gdb-cfsr" className="block text-[11px] font-mono text-slate-400 mb-1">
                  CFSR (0xE000ED28)
                </label>
                <input
                  id="gdb-cfsr"
                  type="text"
                  value={cfsrInput}
                  onChange={(e) => setCfsrInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-amber-300"
                />
              </div>
              <div>
                <label htmlFor="gdb-hfsr" className="block text-[11px] font-mono text-slate-400 mb-1">
                  HFSR (0xE000ED2C)
                </label>
                <input
                  id="gdb-hfsr"
                  type="text"
                  value={hfsrInput}
                  onChange={(e) => setHfsrInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-200"
                />
              </div>
              <div>
                <label htmlFor="gdb-pc" className="block text-[11px] font-mono text-slate-400 mb-1">
                  Faulting PC
                </label>
                <input
                  id="gdb-pc"
                  type="text"
                  value={pcInput}
                  onChange={(e) => setPcInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-cyan-300"
                />
              </div>
            </div>

            <div className="p-3 bg-[#070A11] border border-slate-800 space-y-2 text-xs">
              <div className="font-mono text-amber-300 font-semibold">{faultReport.likelyCause}</div>
              <ul className="space-y-1 text-slate-300 font-mono text-[11px]">
                {faultReport.faultFlags.map((fl, i) => (
                  <li key={i}>• {fl}</li>
                ))}
              </ul>
              <div className="pt-2 border-t border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onEscalateToAi(
                      `Analyze this ARM Cortex-M HardFault from my bench:\nCFSR=${faultReport.cfsrHex}, HFSR=${faultReport.hfsrHex}, PC=${pcInput}\nDecoded flags: ${faultReport.faultFlags.join('; ')}\nLikely cause: ${faultReport.likelyCause}\nGive me the exact gdb-multiarch inspection and code fix.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                >
                  <Sparkles className="w-3 h-3" />
                  AI Analyze HardFault
                </button>
              </div>
            </div>
          </div>

          {/* RingNet C50 0x20004000 RFNT SWD Mailbox Inspector */}
          <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                  <Cpu className="w-3.5 h-3.5" />
                  RingNet C50 REV6-T · nRF52832 SWD RAM Mailbox
                </div>
                <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                  0x20004000 RFNT Mailbox Decoder
                </h2>
              </div>
              <span
                className={`px-2 py-0.5 text-[11px] font-mono border ${
                  mailboxState.magicValid && mailboxState.aesHealthy && mailboxState.railSafe
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {mailboxState.magicValid && mailboxState.aesHealthy && mailboxState.railSafe
                  ? 'RFNT HEALTHY'
                  : 'CHECK MAILBOX'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">Magic</label>
                <input
                  type="text"
                  value={mbMagic}
                  onChange={(e) => setMbMagic(e.target.value)}
                  className="w-full px-2 py-1 bg-[#070A11] border border-slate-700 font-mono text-[11px] text-cyan-300"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">AES Mask</label>
                <input
                  type="text"
                  value={mbAes}
                  onChange={(e) => setMbAes(e.target.value)}
                  className="w-full px-2 py-1 bg-[#070A11] border border-slate-700 font-mono text-[11px] text-emerald-300"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">Freq (kHz)</label>
                <input
                  type="number"
                  value={mbFreqKhz}
                  onChange={(e) => setMbFreqKhz(Number(e.target.value) || 906875)}
                  className="w-full px-2 py-1 bg-[#070A11] border border-slate-700 font-mono text-[11px] text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">TX dBm</label>
                <input
                  type="number"
                  value={mbTxDbm}
                  onChange={(e) => setMbTxDbm(Number(e.target.value) || 0)}
                  className="w-full px-2 py-1 bg-[#070A11] border border-slate-700 font-mono text-[11px] text-amber-300"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">Node ID</label>
                <input
                  type="text"
                  value={mbNodeId}
                  onChange={(e) => setMbNodeId(e.target.value)}
                  className="w-full px-2 py-1 bg-[#070A11] border border-slate-700 font-mono text-[11px] text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
              <div className="p-2 bg-[#070A11] border border-slate-800">
                <div className="text-slate-500">RFNT Signature</div>
                <div className={mailboxState.magicValid ? 'text-emerald-400' : 'text-rose-400'}>
                  {mailboxState.magicValid ? '0x52464E54 VALID' : 'INVALID MAGIC'}
                </div>
              </div>
              <div className="p-2 bg-[#070A11] border border-slate-800">
                <div className="text-slate-500">AES-CTR Self-Test</div>
                <div className={mailboxState.aesHealthy ? 'text-emerald-400' : 'text-rose-400'}>
                  {mailboxState.aesHealthy ? '0x03 PASS' : `${mailboxState.aesOkMask} FAIL`}
                </div>
              </div>
              <div className="p-2 bg-[#070A11] border border-slate-800">
                <div className="text-slate-500">US915 Frequency</div>
                <div className="text-cyan-300">{mailboxState.freqMhz} MHz</div>
              </div>
              <div className="p-2 bg-[#070A11] border border-slate-800">
                <div className="text-slate-500">J15-2 Rail Guard</div>
                <div className={mailboxState.railSafe ? 'text-emerald-400' : 'text-rose-400'}>
                  {mailboxState.railSafe ? `+${mailboxState.txDbm} dBm SAFE` : `+${mailboxState.txDbm} dBm OVER`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {bridgeOut && (
        <pre className="p-3 bg-[#070A11] border border-cyan-500/40 text-xs font-mono text-cyan-200 overflow-x-auto whitespace-pre-wrap">
          {bridgeOut}
        </pre>
      )}

      {/* Pre-Flash Safety Vault & Flash Budget Guard */}
      <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
              <HardDrive className="w-3.5 h-3.5" />
              Pre-Flash Safety Vault · Flash Budget &amp; SHA-256 Rollback Guard
            </div>
            <h2 className="text-base font-semibold text-slate-100 mt-0.5">
              Golden Firmware Images &amp; Instant Rollback Vault
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              void executeBridgeAction(
                'sha256_vault_check',
                'Verify SHA-256 Vault on Kali',
                'perm-debug-read-probes'
              )
            }
            disabled={runningAction === 'sha256_vault_check'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
          >
            {runningAction === 'sha256_vault_check' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            Verify SHA-256 Vault (:8765)
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {INITIAL_FLASH_VAULT.map((item) => {
            const budget = computeFlashBudget(item.usedBytes, item.limitBytes);
            const barColor =
              budget.level === 'overflow'
                ? 'bg-rose-500'
                : budget.level === 'tight'
                  ? 'bg-amber-400'
                  : 'bg-emerald-400';

            return (
              <div
                key={item.id}
                className="p-3.5 bg-[#070A11] border border-slate-800 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-cyan-400">{item.board}</div>
                      <div className="text-sm font-semibold text-slate-100">{item.name}</div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">{item.path}</div>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] font-mono border border-slate-700 text-slate-300 uppercase shrink-0">
                      {item.status}
                    </span>
                  </div>

                  {/* Flash Budget Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">
                        {item.usedBytes.toLocaleString()} / {item.limitBytes.toLocaleString()} B ({budget.pct}%)
                      </span>
                      <span
                        className={
                          budget.level === 'overflow'
                            ? 'text-rose-400'
                            : budget.level === 'tight'
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                        }
                      >
                        {budget.freeBytes >= 0
                          ? `${budget.freeBytes.toLocaleString()} B free`
                          : 'OVERFLOW'}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full ${barColor}`}
                        style={{ width: `${Math.min(100, budget.pct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-[11px] font-mono">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 truncate">Check: {item.expectedSha256Prefix}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${item.id}-verify`, item.verifyCommand)}
                      className="text-cyan-300 hover:text-cyan-200 shrink-0"
                    >
                      {copiedId === `${item.id}-verify` ? 'Copied' : 'Copy Verify'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <code className="text-emerald-300 truncate">{item.rollbackCommand}</code>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${item.id}-rb`, item.rollbackCommand)}
                      className="text-emerald-300 hover:text-emerald-200 shrink-0"
                    >
                      {copiedId === `${item.id}-rb` ? 'Copied' : 'Copy Rollback'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// RUNTIME CUSTOM PLUGIN SANDBOX (ZERO-REBUILD WORKBENCH WIDGETS)
// ============================================================================

interface RuntimePluginPanelProps {
  plugins: RuntimePluginSpec[];
  onAddPlugin: (plugin: RuntimePluginSpec) => void;
  onDeletePlugin: (id: string) => void;
  permissionRules: PermissionRule[];
  sessionApprovedIds: string[];
  onApproveSession: (ruleId: string) => void;
  onLogAudit: (entry: Omit<PermissionAuditEntry, 'id' | 'timestamp'>) => void;
  localBridgeUrl: string;
  onJumpToForge: () => void;
}

const BOARD_SCOPES: HardwareBoardScope[] = [
  'LPC1788 NuttX',
  'PSoC 5LP v2.2',
  'RingNet C50',
  'CaptionCall 67TB',
  'RF / SDR & ESP32',
  'Kali Host (HP 15)',
];

export const RuntimePluginPanel: React.FC<RuntimePluginPanelProps> = ({
  plugins,
  onAddPlugin,
  onDeletePlugin,
  permissionRules,
  sessionApprovedIds,
  onApproveSession,
  onLogAudit,
  localBridgeUrl,
  onJumpToForge,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [board, setBoard] = useState<HardwareBoardScope>('LPC1788 NuttX');
  const [description, setDescription] = useState('');
  const [actionLabel, setActionLabel] = useState('');
  const [actionCmd, setActionCmd] = useState('');
  const [bridgeAction, setBridgeAction] = useState('ping_bench');
  const [permRuleId, setPermRuleId] = useState('perm-debug-read-probes');

  const [execLog, setExecLog] = useState<Record<string, string>>({});
  const [pendingAction, setPendingAction] = useState<{
    pluginId: string;
    action: RuntimePluginAction;
    isSessionAsk: boolean;
    reason: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  const handleRunPluginAction = async (
    pluginId: string,
    action: RuntimePluginAction,
    bypassPrompt = false
  ) => {
    const ev = evaluatePermission(permissionRules, action.permissionRuleId, sessionApprovedIds);
    if (ev.hardBlocked) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'Operator',
        outcome: 'blocked',
        note: `Plugin action "${action.label}" blocked by Hard Deny.`,
      });
      setExecLog((prev) => ({
        ...prev,
        [pluginId]: `[BLOCKED] ${ev.ruleTitle}: ${ev.reason}`,
      }));
      return;
    }

    if (ev.requiresPrompt && !bypassPrompt) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'Operator',
        outcome: 'prompted',
        note: `Plugin action "${action.label}" requires confirmation.`,
      });
      setPendingAction({
        pluginId,
        action,
        isSessionAsk: ev.policy === 'ask_session',
        reason: ev.reason,
      });
      return;
    }

    setPendingAction(null);
    onLogAudit({
      ruleId: ev.ruleId,
      ruleTitle: ev.ruleTitle,
      actor: 'Operator',
      outcome: ev.allowedImmediately ? 'allowed' : 'session_approved',
      note: `Ran plugin action "${action.label}"`,
    });

    if (!action.bridgeAction) {
      setExecLog((prev) => ({
        ...prev,
        [pluginId]: `[READY COMMAND] Copy & run on Kali:\n${action.commandText}`,
      }));
      return;
    }

    setExecLog((prev) => ({ ...prev, [pluginId]: `Running ${action.label} via Kali Bridge...` }));
    try {
      const res = await fetch(`${localBridgeUrl}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: action.bridgeAction }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        stdout?: string;
        stderr?: string;
        error?: string;
      };
      setExecLog((prev) => ({
        ...prev,
        [pluginId]: `[${action.label} · ${data.ok ? 'OK' : 'WARN'}]\n${(data.stdout || data.stderr || data.error || '(no output)').trim()}`,
      }));
    } catch {
      setExecLog((prev) => ({
        ...prev,
        [pluginId]: `Bridge (:8765) standby. Copy command:\n${action.commandText}`,
      }));
    }
  };

  const handleCreatePlugin = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3 || actionLabel.trim().length < 2) return;
    const ev = evaluatePermission(permissionRules, 'perm-app-runtime-plugin', sessionApprovedIds);
    if (ev.hardBlocked) {
      onLogAudit({
        ruleId: ev.ruleId,
        ruleTitle: ev.ruleTitle,
        actor: 'Operator',
        outcome: 'blocked',
        note: `Blocked mounting new runtime plugin "${name.trim()}"`,
      });
      return;
    }
    onAddPlugin({
      id: `plugin-user-${Date.now()}`,
      name: name.trim(),
      board,
      description: description.trim() || 'Custom zero-rebuild bench widget mounted in sandbox.',
      origin: 'user',
      createdAt: new Date().toISOString().slice(0, 10),
      metrics: [{ label: 'Board', value: board, tone: 'cyan' }],
      actions: [
        {
          id: `act-${Date.now()}`,
          label: actionLabel.trim(),
          bridgeAction: bridgeAction || undefined,
          commandText: actionCmd.trim() || `lpc5lp-bench status`,
          permissionRuleId: permRuleId,
        },
      ],
    });
    onLogAudit({
      ruleId: 'perm-app-runtime-plugin',
      ruleTitle: 'Mount New Runtime Custom Tools / Widgets',
      actor: 'Operator',
      outcome: 'allowed',
      note: `Mounted custom runtime widget "${name.trim()}"`,
    });
    setName('');
    setDescription('');
    setActionLabel('');
    setActionCmd('');
    setShowAddForm(false);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-400">
            <Puzzle className="w-3.5 h-3.5" />
            Zero-Rebuild Declarative Sandbox · Permission-Gated Execution
          </div>
          <h2 className="text-base font-semibold text-slate-100 mt-0.5">
            Runtime Custom Bench Widgets ({plugins.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
          >
            <Plus className="w-3.5 h-3.5" />
            Mount Custom Widget
          </button>
          <button
            type="button"
            onClick={onJumpToForge}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 bg-[#0D111A] text-slate-300 hover:border-cyan-400"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Forge More with AI
          </button>
        </div>
      </div>

      {pendingAction && (
        <div className="p-4 border border-amber-500/50 bg-amber-500/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-amber-100">
            <div className="font-mono font-semibold text-amber-300">
              Permission Gate: {pendingAction.action.label}
            </div>
            <p className="mt-0.5">{pendingAction.reason}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="px-2.5 py-1.5 text-xs font-mono border border-slate-700 text-slate-300"
            >
              Cancel
            </button>
            {pendingAction.isSessionAsk && (
              <button
                type="button"
                onClick={() => {
                  onApproveSession(pendingAction.action.permissionRuleId);
                  void handleRunPluginAction(pendingAction.pluginId, pendingAction.action, true);
                }}
                className="px-3 py-1.5 text-xs font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-100"
              >
                Approve Session &amp; Run
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                void handleRunPluginAction(pendingAction.pluginId, pendingAction.action, true)
              }
              className="px-3 py-1.5 text-xs font-mono border border-emerald-400 bg-emerald-500/20 text-emerald-100"
            >
              Confirm Once &amp; Run
            </button>
          </div>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreatePlugin}
          className="p-4 bg-[#0D111A] border border-cyan-500/40 space-y-3"
        >
          <div className="text-xs font-mono font-semibold text-cyan-300">
            Mount Declarative Runtime Widget (Persists Automatically)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Widget title (e.g. RingNet RSSI Monitor)"
              className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
              required
            />
            <select
              value={board}
              onChange={(e) => setBoard(e.target.value as HardwareBoardScope)}
              className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
            >
              {BOARD_SCOPES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description of what this widget checks or automates"
              className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={actionLabel}
              onChange={(e) => setActionLabel(e.target.value)}
              placeholder="Button label (e.g. Check USB Bench)"
              className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
              required
            />
            <select
              value={bridgeAction}
              onChange={(e) => setBridgeAction(e.target.value)}
              className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
            >
              <option value="ping_bench">Bridge: ping_bench</option>
              <option value="usb_devices">Bridge: usb_devices</option>
              <option value="psoc_selftest">Bridge: psoc_selftest</option>
              <option value="psoc_dmm_read">Bridge: psoc_dmm_read</option>
              <option value="bonanza_status">Bridge: bonanza_status</option>
              <option value="elf_symbol_check">Bridge: elf_symbol_check</option>
              <option value="build_lpc_elfs">Bridge: build_lpc_elfs</option>
              <option value="">Command-only (Copy)</option>
            </select>
            <select
              value={permRuleId}
              onChange={(e) => setPermRuleId(e.target.value)}
              className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
            >
              {permissionRules.map((r) => (
                <option key={r.id} value={r.id}>
                  Gate: {r.title.slice(0, 34)}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={actionCmd}
              onChange={(e) => setActionCmd(e.target.value)}
              placeholder="Fallback shell command"
              className="px-2.5 py-1.5 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs font-mono text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-100"
            >
              Mount Widget Now
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {plugins.map((plugin) => (
          <article
            key={plugin.id}
            className="bg-[#0D111A] border border-slate-800 p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-cyan-400">
                    {plugin.board} · {plugin.origin}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100 mt-0.5">{plugin.name}</h3>
                </div>
                {plugin.origin !== 'built-in' && (
                  <button
                    type="button"
                    onClick={() => onDeletePlugin(plugin.id)}
                    aria-label={`Remove ${plugin.name}`}
                    className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">{plugin.description}</p>

              {plugin.metrics.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {plugin.metrics.map((m, idx) => (
                    <div key={idx} className="p-2 bg-[#070A11] border border-slate-800">
                      <div className="text-[10px] font-mono text-slate-500">{m.label}</div>
                      <div
                        className={`text-xs font-mono font-medium ${
                          m.tone === 'emerald'
                            ? 'text-emerald-300'
                            : m.tone === 'amber'
                              ? 'text-amber-300'
                              : 'text-cyan-300'
                        }`}
                      >
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                {plugin.actions.map((act) => {
                  const ev = evaluatePermission(
                    permissionRules,
                    act.permissionRuleId,
                    sessionApprovedIds
                  );
                  return (
                    <div
                      key={act.id}
                      className="p-2 bg-[#070A11] border border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => void handleRunPluginAction(plugin.id, act)}
                          disabled={ev.hardBlocked}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border transition-colors ${
                            ev.hardBlocked
                              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300 cursor-not-allowed'
                              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                          }`}
                        >
                          {ev.hardBlocked ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Play className="w-3 h-3" />
                          )}
                          {act.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(act.id, act.commandText)}
                          className="text-[10px] font-mono text-slate-400 hover:text-cyan-200"
                        >
                          {copiedId === act.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                        <span className="truncate">{ev.ruleTitle}</span>
                        <span
                          className={
                            ev.hardBlocked
                              ? 'text-rose-400'
                              : ev.allowedImmediately
                                ? 'text-emerald-400'
                                : 'text-amber-300'
                          }
                        >
                          {ev.hardBlocked
                            ? 'DENY'
                            : ev.allowedImmediately
                              ? 'AUTO'
                              : ev.policy === 'ask_session'
                                ? 'SESSION'
                                : 'CONFIRM'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {execLog[plugin.id] && (
              <pre className="p-2 bg-[#070A11] border border-slate-800 text-[10px] font-mono text-cyan-200 overflow-x-auto whitespace-pre-wrap">
                {execLog[plugin.id]}
              </pre>
            )}
          </article>
        ))}
      </div>

      {/* Zero-rebuild security note */}
      <div className="p-3 bg-[#0D111A] border border-slate-800 text-xs text-slate-400 flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <span>
          Runtime Custom Widgets are declarative specifications gated by your active Permission Rules and Kali Bridge allowlist—zero arbitrary browser eval and zero Vite rebuild required.
        </span>
      </div>
    </section>
  );
};
