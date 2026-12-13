import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { ChangelogEntry } from '../data/kaliEngineerData';
import { validateChangelogDraft } from '../utils/benchEngine';

interface ChangelogViewProps {
  entries: ChangelogEntry[];
  onAddEntry: (entry: Omit<ChangelogEntry, 'id' | 'date'>) => void;
  onDeleteEntry: (id: string) => void;
}

const SUBSYSTEMS: Array<'ALL' | ChangelogEntry['subsystem']> = [
  'ALL',
  'Kernel',
  'Firmware',
  'Hardware Mod',
  '67TB / SDR',
  'Kali Host',
  'Auto-Fix',
];

export const ChangelogView: React.FC<ChangelogViewProps> = ({
  entries,
  onAddEntry,
  onDeleteEntry,
}) => {
  const [subFilter, setSubFilter] = useState<'ALL' | ChangelogEntry['subsystem']>('ALL');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [subsystem, setSubsystem] = useState<ChangelogEntry['subsystem']>('Auto-Fix');
  const [status, setStatus] = useState<ChangelogEntry['status']>('Verified');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [artifacts, setArtifacts] = useState('');
  const [errors, setErrors] = useState<{ title?: string; summary?: string }>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (subFilter !== 'ALL' && item.subsystem !== subFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.artifacts.toLowerCase().includes(q) ||
        item.date.toLowerCase().includes(q)
      );
    });
  }, [entries, subFilter, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateChangelogDraft({ title, summary, artifacts });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onAddEntry({
      subsystem,
      status,
      title: title.trim(),
      summary: summary.trim(),
      artifacts: artifacts.trim() || 'Manual bench verification log',
    });
    setTitle('');
    setSummary('');
    setArtifacts('');
    setErrors({});
    setShowForm(false);
  };

  const handleExportMarkdown = () => {
    const md = [
      '# LPC1788 + PSoC 5LP + RingNet + 67TB + Kali Workbench Change Log',
      '',
      ...entries.map(
        (e) =>
          `## ${e.date} — ${e.title}\n- **Subsystem:** ${e.subsystem} · **Status:** ${e.status}\n- **Artifacts:** \`${e.artifacts}\`\n- ${e.summary}\n`
      ),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LPC5LP_KALI_CHANGELOG_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Full Hardware, Firmware, Kernel &amp; Auto-Fix Change Log
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Chronological record of every verified build, bug fix, wiring mod, and Kali optimization — persisted in memory and shared with the AI Engineer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-slate-700 bg-[#0D111A] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export .md
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Change / Fix
          </button>
        </div>
      </div>

      {/* Add Change Log Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#0D111A] border border-cyan-500/40 p-5 space-y-4"
          aria-label="Log new build change or hardware fix"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-100">Record New Change, Flash, or Hardware Mod</h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setErrors({});
              }}
              className="text-xs font-mono text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="chg-subsystem" className="block text-xs font-medium text-slate-300 mb-1">
                Subsystem
              </label>
              <select
                id="chg-subsystem"
                value={subsystem}
                onChange={(e) => setSubsystem(e.target.value as ChangelogEntry['subsystem'])}
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
              >
                {SUBSYSTEMS.filter((s) => s !== 'ALL').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="chg-status" className="block text-xs font-medium text-slate-300 mb-1">
                Status
              </label>
              <select
                id="chg-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ChangelogEntry['status'])}
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100"
              >
                <option value="Verified">Verified</option>
                <option value="Staged">Staged</option>
                <option value="Planned">Planned</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="chg-title" className="block text-xs font-medium text-slate-300 mb-1">
                Change Title
              </label>
              <input
                id="chg-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Confirmed RingNet SX1262 cellular coax solder & 915 MHz sweep"
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500"
              />
              {errors.title && (
                <p role="alert" className="text-xs text-rose-400 mt-1">
                  {errors.title}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="chg-summary" className="block text-xs font-medium text-slate-300 mb-1">
                Technical Summary &amp; Verification Result
              </label>
              <textarea
                id="chg-summary"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Detail exact files modified, jumper voltages checked, or fix outcome..."
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500"
              />
              {errors.summary && (
                <p role="alert" className="text-xs text-rose-400 mt-1">
                  {errors.summary}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="chg-artifacts" className="block text-xs font-medium text-slate-300 mb-1">
                Affected Files / Hardware
              </label>
              <input
                id="chg-artifacts"
                type="text"
                value={artifacts}
                onChange={(e) => setArtifacts(e.target.value)}
                placeholder="e.g., nuttx.bin, J15-7/8, ollama"
                className="w-full px-3 py-2 bg-[#070A11] border border-slate-700 text-xs font-mono text-slate-100 placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-mono border border-cyan-400 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30"
            >
              Save Entry to Change Log
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1 border border-slate-800 bg-[#0D111A] p-1">
          {SUBSYSTEMS.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubFilter(sub)}
              className={`px-2.5 py-1 text-xs font-mono whitespace-nowrap shrink-0 transition-colors ${
                subFilter === sub
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {sub === 'ALL' ? `All (${entries.length})` : sub}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search change log"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dates, files, fixes..."
            className="w-full md:w-64 pl-8 pr-3 py-1.5 bg-[#0D111A] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
        </div>
      </div>

      {/* Change Log List */}
      <div className="bg-[#0D111A] border border-slate-800 divide-y divide-slate-800/80" data-testid="changelog-list">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No change log entries match your filter.
          </div>
        ) : (
          filtered.map((entry) => (
            <article key={entry.id} className="p-5 hover:bg-slate-900/35 transition-colors space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="text-slate-300 tabular-nums">{entry.date}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-cyan-300">{entry.subsystem}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span
                    className={
                      entry.status === 'Verified'
                        ? 'text-emerald-400'
                        : entry.status === 'Staged'
                          ? 'text-cyan-300'
                          : 'text-amber-300'
                    }
                  >
                    {entry.status}
                  </span>
                </div>

                {entry.id.startsWith('chg-custom-') && (
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`Delete change log entry ${entry.title}`}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-500/40"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                )}
              </div>

              <h2 className="text-sm font-semibold text-slate-100">{entry.title}</h2>
              <p className="text-xs text-slate-300 leading-relaxed">{entry.summary}</p>
              <div className="text-xs font-mono text-slate-500">
                Artifacts: <span className="text-slate-400">{entry.artifacts}</span>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
