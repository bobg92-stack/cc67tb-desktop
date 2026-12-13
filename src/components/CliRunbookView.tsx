import React, { useMemo, useState } from 'react';
import { Copy, Check, Search } from 'lucide-react';
import { CLI_COMMANDS, ERROR_CODES, RUNBOOK_BLOCKS, CliCommand, ErrorEntry } from '../data/benchData';

type RunbookTab = 'cli' | 'errors' | 'runbook';

const TOOL_LABELS: Array<{ id: 'ALL' | CliCommand['tool']; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'ringtool', label: 'ringtool.elf' },
  { id: 'NSH', label: 'NSH' },
  { id: 'proglab', label: 'PROG LAB [TERM]' },
  { id: 'psoc_cli', label: 'psoc_cli.py' },
  { id: 'usb_modes', label: 'USB CDC Modes' },
  { id: 'gdb_http', label: 'GDB / HTTP' },
];

const ERROR_SUBSYSTEMS: Array<'ALL' | ErrorEntry['subsystem']> = [
  'ALL',
  'PSoC RPC',
  'SWD /dev/prog',
  'RingNet C50',
  'PROG / PSOC UI',
  'GDB / HTTP / Wi-Spy',
];

export const CliRunbookView: React.FC = () => {
  const [tab, setTab] = useState<RunbookTab>('cli');
  const [toolFilter, setToolFilter] = useState<'ALL' | CliCommand['tool']>('ALL');
  const [cliQuery, setCliQuery] = useState('');
  const [errSub, setErrSub] = useState<'ALL' | ErrorEntry['subsystem']>('ALL');
  const [errQuery, setErrQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const filteredCli = useMemo(() => {
    const q = cliQuery.trim().toLowerCase();
    return CLI_COMMANDS.filter((c) => {
      if (toolFilter !== 'ALL' && c.tool !== toolFilter) return false;
      if (!q) return true;
      return (
        c.command.toLowerCase().includes(q) ||
        c.args.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [toolFilter, cliQuery]);

  const filteredErrors = useMemo(() => {
    const q = errQuery.trim().toLowerCase();
    return ERROR_CODES.filter((e) => {
      if (errSub !== 'ALL' && e.subsystem !== errSub) return false;
      if (!q) return true;
      return (
        e.code.toLowerCase().includes(q) ||
        e.symbol.toLowerCase().includes(q) ||
        e.meaning.toLowerCase().includes(q) ||
        e.fix.toLowerCase().includes(q)
      );
    });
  }, [errSub, errQuery]);

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            CLI Reference, Master Error Lookup &amp; Build Runbook
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Authoritative commands for NSH, <span className="font-mono text-slate-300">ringtool.elf</span>, <span className="font-mono text-slate-300">psoc_cli.py</span>, fault codes across all 5 subsystems, and verified build/flash steps.
          </p>
        </div>

        <div className="flex items-center border border-slate-800 bg-[#0D111A] p-1">
          {([
            ['cli', 'CLI & Protocols'],
            ['errors', 'Error Lookup'],
            ['runbook', 'Build & Flash Runbook'],
          ] as [RunbookTab, string][]).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-mono transition-colors ${
                tab === id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: CLI & Protocols */}
      {tab === 'cli' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1 border border-slate-800 bg-[#0D111A] p-1">
              {TOOL_LABELS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setToolFilter(t.id)}
                  className={`px-2.5 py-1 text-xs font-mono transition-colors ${
                    toolFilter === t.id
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cliQuery}
                onChange={(e) => setCliQuery(e.target.value)}
                placeholder="Search commands..."
                className="w-full md:w-64 pl-8 pr-3 py-1.5 bg-[#0D111A] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
              />
            </div>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#090D15] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-4">Tool</th>
                  <th className="py-2.5 px-4">Command</th>
                  <th className="py-2.5 px-4">Arguments</th>
                  <th className="py-2.5 px-4">Behavior</th>
                  <th className="py-2.5 px-4 text-right">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredCli.map((row, idx) => {
                  const id = `cli-${idx}`;
                  return (
                    <tr key={id} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {row.tool}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-cyan-300 whitespace-nowrap">
                        {row.command}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {row.args}
                      </td>
                      <td className="py-2.5 px-4 text-slate-300 leading-relaxed min-w-[260px]">
                        {row.description}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleCopy(id, row.command)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-800 text-slate-400 hover:border-cyan-500/50 hover:text-cyan-300"
                        >
                          {copiedId === id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Master Error Lookup */}
      {tab === 'errors' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1 border border-slate-800 bg-[#0D111A] p-1">
              {ERROR_SUBSYSTEMS.map((sub) => (
                <button
                  key={sub}
                  onClick={() => setErrSub(sub)}
                  className={`px-2.5 py-1 text-xs font-mono transition-colors ${
                    errSub === sub
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={errQuery}
                onChange={(e) => setErrQuery(e.target.value)}
                placeholder="Search code, symbol, fix..."
                className="w-full md:w-64 pl-8 pr-3 py-1.5 bg-[#0D111A] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
              />
            </div>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#090D15] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-4">Subsystem</th>
                  <th className="py-2.5 px-4">Code</th>
                  <th className="py-2.5 px-4">Symbol / Message</th>
                  <th className="py-2.5 px-4">Root Cause</th>
                  <th className="py-2.5 px-4">Operator Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredErrors.map((err, i) => (
                  <tr key={`${err.subsystem}-${i}`} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                      {err.subsystem}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-amber-300 whitespace-nowrap">
                      {err.code}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-100 whitespace-nowrap">
                      {err.symbol}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300 leading-relaxed min-w-[220px]">
                      {err.meaning}
                    </td>
                    <td className="py-2.5 px-4 text-emerald-300/90 leading-relaxed min-w-[240px]">
                      {err.fix}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Build, Flash & Deploy Runbook */}
      {tab === 'runbook' && (
        <div className="space-y-4">
          {RUNBOOK_BLOCKS.map((block) => (
            <div key={block.id} className="bg-[#0D111A] border border-slate-800">
              <div className="px-4 py-3 border-b border-slate-800 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">{block.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{block.subtitle}</p>
                </div>
                <button
                  onClick={() => handleCopy(block.id, block.command)}
                  className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300"
                >
                  {copiedId === block.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Block
                    </>
                  )}
                </button>
              </div>
              {block.note && (
                <div className="px-4 py-2 bg-amber-500/10 border-b border-slate-800 text-xs font-mono text-amber-300">
                  ▲ Caution: {block.note}
                </div>
              )}
              <pre className="p-4 overflow-x-auto text-xs font-mono text-slate-200 bg-[#070A11] leading-relaxed">
                <code>{block.command}</code>
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
