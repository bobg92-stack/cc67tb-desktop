import React, { useMemo, useState } from 'react';
import { X, Download, FileText, ExternalLink, Eye, ArrowLeft, Search, Copy, Check } from 'lucide-react';
import { MANUAL_FILES, SYSTEM_META } from '../data/benchData';

interface ManualsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const ManualsDrawer: React.FC<ManualsDrawerProps> = ({ open, onClose }) => {
  const [readingId, setReadingId] = useState<string | null>(null);
  const [docContent, setDocContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [findQuery, setFindQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const activeDoc = useMemo(
    () => MANUAL_FILES.find((m) => m.id === readingId) ?? null,
    [readingId]
  );

  const filteredLines = useMemo(() => {
    if (!docContent) return [];
    const lines = docContent.split('\n');
    const q = findQuery.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter((line) => line.toLowerCase().includes(q));
  }, [docContent, findQuery]);

  if (!open) return null;

  const handleOpenInApp = async (doc: (typeof MANUAL_FILES)[number]) => {
    setReadingId(doc.id);
    setDocContent('');
    setLoadError(null);
    setFindQuery('');
    setLoading(true);
    try {
      const res = await fetch(doc.url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const text = await res.text();
      setDocContent(text);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load manual content.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyContent = () => {
    if (!docContent) return;
    navigator.clipboard.writeText(docContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="System Manuals and Documentation Downloads"
    >
      <div
        className={`w-full ${
          activeDoc ? 'max-w-3xl' : 'max-w-xl'
        } h-full bg-[#0D111A] border-l border-slate-800 flex flex-col justify-between overflow-hidden transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0 gap-3">
          <div className="min-w-0">
            {activeDoc ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setReadingId(null)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono border border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  All Manuals
                </button>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-100 truncate">{activeDoc.title}</h2>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    {activeDoc.filename} · Updated {activeDoc.updated}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Attached Bench Manuals &amp; Reference Library ({MANUAL_FILES.length})
                </h2>
                <p className="text-xs font-mono text-slate-400 mt-0.5">
                  Authoritative local documentation · {SYSTEM_META.lastUpdated}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-600 shrink-0"
            aria-label="Close manuals panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {activeDoc ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-6 py-3 border-b border-slate-800 bg-[#090D15] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                  placeholder="Filter lines inside this manual (e.g., J5, 0x58, PA_RAMP_ERR, boot-66)..."
                  aria-label="Search inside manual"
                  className="w-full pl-8 pr-3 py-1.5 text-xs font-mono bg-[#07090E] border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyContent}
                  disabled={!docContent}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono border border-slate-700 text-slate-300 hover:text-cyan-200 hover:border-cyan-500/50 disabled:opacity-40"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy All'}
                </button>
                <a
                  href={activeDoc.url}
                  download={activeDoc.filename}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/30"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-[#07090E]">
              {loading && (
                <div className="text-xs font-mono text-cyan-300">Loading {activeDoc.filename}...</div>
              )}
              {loadError && (
                <div className="text-xs font-mono text-rose-300 border border-rose-500/40 bg-rose-500/10 p-3">
                  Failed to read manual: {loadError}
                </div>
              )}
              {!loading && !loadError && (
                <div className="space-y-2">
                  {findQuery.trim() && (
                    <div className="text-xs font-mono text-slate-400">
                      Showing {filteredLines.length} matching lines for "{findQuery.trim()}".
                    </div>
                  )}
                  <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                    {filteredLines.length > 0 ? filteredLines.join('\n') : 'No matching lines found.'}
                  </pre>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {MANUAL_FILES.map((doc) => (
              <div key={doc.id} className="border border-slate-800 bg-[#090D15] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <FileText className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-100">{doc.title}</h3>
                    <div className="text-xs font-mono text-slate-400 mt-0.5 truncate">
                      {doc.filename} · Updated {doc.updated}
                    </div>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">{doc.scope}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleOpenInApp(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Read In-App
                  </button>
                  <a
                    href={doc.url}
                    download={doc.filename}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/30 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .md
                  </a>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 text-slate-300 hover:border-slate-500 hover:text-slate-100 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Raw
                  </a>
                </div>
              </div>
            ))}

            <div className="border border-slate-800 bg-[#090D15] p-4 space-y-2 text-xs font-mono">
              <div className="text-slate-400 uppercase tracking-wider text-[11px]">
                Authoritative Build Baseline
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>LPC1788 Kernel</span>
                <span>{SYSTEM_META.kernelBytes.toLocaleString()} B (93.67%)</span>
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>PSoC 5LP Coprocessor</span>
                <span>{SYSTEM_META.psocFwVersion} · {SYSTEM_META.psocBytes.toLocaleString()} B</span>
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>RingNet C50 Radio v2</span>
                <span>{SYSTEM_META.ringRadioBytes.toLocaleString()} B · NODE {SYSTEM_META.ringNodeId}</span>
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>CaptionCall 67TB</span>
                <span>Debian 13 Trixie · Linux {SYSTEM_META.bonanzaKernel}</span>
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>SD-Card ELFs</span>
                <span>{SYSTEM_META.elfCount} binaries · {SYSTEM_META.elfTotalBytes.toLocaleString()} B</span>
              </div>
            </div>
          </div>
        )}

        <div className="px-6 py-3 border-t border-slate-800 text-xs font-mono text-slate-500 shrink-0">
          Workspace: {SYSTEM_META.workspace}
        </div>
      </div>
    </div>
  );
};
