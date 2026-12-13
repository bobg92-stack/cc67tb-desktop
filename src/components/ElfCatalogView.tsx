import React, { useMemo, useState } from 'react';
import { Search, ArrowUpDown } from 'lucide-react';
import { ELF_CATALOG, OPERATOR_RECIPES, SYSTEM_META } from '../data/benchData';

export const ElfCatalogView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'ALL' | 'HW' | 'SYS' | 'FUN'>('ALL');
  const [sortBy, setSortBy] = useState<'size' | 'name'>('size');
  const [sortAsc, setSortAsc] = useState(false);

  const counts = useMemo(() => {
    return {
      ALL: ELF_CATALOG.length,
      HW: ELF_CATALOG.filter((e) => e.category === 'HW').length,
      SYS: ELF_CATALOG.filter((e) => e.category === 'SYS').length,
      FUN: ELF_CATALOG.filter((e) => e.category === 'FUN').length,
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ELF_CATALOG.filter((item) => {
      if (category !== 'ALL' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.binary.toLowerCase().includes(q) ||
        item.tile.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.hardware.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const cmp = sortBy === 'size' ? a.sizeBytes - b.sizeBytes : a.binary.localeCompare(b.binary);
      return sortAsc ? cmp : -cmp;
    });
  }, [query, category, sortBy, sortAsc]);

  const totalFilteredBytes = useMemo(
    () => filtered.reduce((acc, item) => acc + item.sizeBytes, 0),
    [filtered]
  );

  const toggleSort = (col: 'size' | 'name') => {
    if (sortBy === col) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(col);
      setSortAsc(col === 'name');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Filter Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            SD-Card Dynamic ELF Application Suite ({SYSTEM_META.elfCount} Binaries)
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Relocatable ARM Thumb-2 ELFs in <span className="font-mono text-slate-300">/mnt/sdcard/bin/</span> executed directly from 32 MiB SDRAM against {SYSTEM_META.symtabCount} exported kernel symbols · zero unresolved symbols.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter binary, tile, hardware..."
              className="w-64 pl-8 pr-3 py-1.5 bg-[#0D111A] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
            />
          </div>

          <div className="flex items-center border border-slate-800 bg-[#0D111A] p-0.5">
            {(['ALL', 'HW', 'SYS', 'FUN'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 text-xs font-mono tabular-nums transition-colors ${
                  category === cat
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {cat} ({counts[cat]})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ELF Table */}
      <div className="bg-[#0D111A] border border-slate-800 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <span className="tabular-nums">
            Showing {filtered.length} of {SYSTEM_META.elfCount} binaries · {(totalFilteredBytes / 1024).toFixed(1)} KiB ({totalFilteredBytes.toLocaleString()} B)
          </span>
          <span className="text-slate-500">40 tiled UI apps · launcher.elf · ringtool.elf CLI</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#090D15] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-2.5 px-4">
                  <button
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    Binary
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4">Launcher Tile</th>
                <th className="py-2.5 px-4">Cat</th>
                <th className="py-2.5 px-4 text-right">
                  <button
                    onClick={() => toggleSort('size')}
                    className="inline-flex items-center gap-1 hover:text-slate-200"
                  >
                    Size (B)
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4">Hardware Interface</th>
                <th className="py-2.5 px-4">Capabilities</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filtered.map((app) => (
                <tr key={app.binary} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-cyan-300 whitespace-nowrap">
                    {app.binary}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-200 whitespace-nowrap">
                    {app.tile}
                    {app.isCliOnly && <span className="ml-2 text-[11px] text-amber-400">· CLI</span>}
                    {app.isLauncher && <span className="ml-2 text-[11px] text-emerald-400">· SHELL</span>}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                    <span
                      className={
                        app.category === 'HW'
                          ? 'text-cyan-400'
                          : app.category === 'SYS'
                          ? 'text-slate-300'
                          : 'text-emerald-400'
                      }
                    >
                      {app.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-200 whitespace-nowrap">
                    {app.sizeBytes.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                    {app.hardware}
                  </td>
                  <td className="py-2.5 px-4 text-slate-300 leading-relaxed min-w-[280px]">
                    {app.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6 Quick-Start Operator Recipes */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-slate-800 pb-2">
          <h3 className="text-base font-semibold text-slate-100">
            Quick-Start Operator Recipes
          </h3>
          <span className="text-xs font-mono text-slate-500">
            6 verified end-to-end bench workflows
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {OPERATOR_RECIPES.map((recipe) => (
            <div key={recipe.id} className="bg-[#0D111A] border border-slate-800 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-cyan-400 mb-1.5">
                  <span>RECIPE 0{recipe.id}</span>
                </div>
                <h4 className="text-sm font-semibold text-slate-100 leading-snug">
                  {recipe.title}
                </h4>
                <p className="mt-1 text-xs text-slate-400">{recipe.summary}</p>
                <ol className="mt-3 space-y-1.5 text-xs text-slate-300 list-decimal list-inside">
                  {recipe.steps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
