import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Package, Terminal, ShieldCheck, Loader2 } from 'lucide-react';
import { LOCAL_MODEL_PRESETS } from '../data/kaliEngineerData';
import {
  DEFAULT_KALI_INSTALLER_OPTIONS,
  KALI_INSTALLER_CAPABILITIES,
  generateDesktopEntry,
  generateLauncherScript,
  generateOneClickKaliInstaller,
  sanitizeInstallerOptions,
} from '../utils/kaliInstaller';

function triggerBlobDownload(filename: string, content: BlobPart, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const KaliInstallerPanel: React.FC = () => {
  const [workspaceDir, setWorkspaceDir] = useState(DEFAULT_KALI_INSTALLER_OPTIONS.workspaceDir);
  const [ollamaModel, setOllamaModel] = useState(DEFAULT_KALI_INSTALLER_OPTIONS.ollamaModel);
  const [installAptTools, setInstallAptTools] = useState(true);
  const [configureZram, setConfigureZram] = useState(true);
  const [installOllama, setInstallOllama] = useState(true);
  const [createDesktopLauncher, setCreateDesktopLauncher] = useState(true);

  const [downloadingPkg, setDownloadingPkg] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const appOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_KALI_INSTALLER_OPTIONS.appOrigin;

  const sanitizedOpts = useMemo(
    () =>
      sanitizeInstallerOptions({
        workspaceDir,
        appOrigin,
        ollamaModel,
        installAptTools,
        configureZram,
        installOllama,
        createDesktopLauncher,
      }),
    [
      workspaceDir,
      appOrigin,
      ollamaModel,
      installAptTools,
      configureZram,
      installOllama,
      createDesktopLauncher,
    ]
  );

  const bundleQuery = useMemo(() => {
    const params = new URLSearchParams({
      workspace: sanitizedOpts.workspaceDir,
      model: sanitizedOpts.ollamaModel,
      apt: sanitizedOpts.installAptTools ? '1' : '0',
      zram: sanitizedOpts.configureZram ? '1' : '0',
      ollama: sanitizedOpts.installOllama ? '1' : '0',
      desktop: sanitizedOpts.createDesktopLauncher ? '1' : '0',
      origin: sanitizedOpts.appOrigin,
    });
    return params.toString();
  }, [sanitizedOpts]);

  const runAfterDownloadCmd =
    'tar -xzf ~/Downloads/lpc5lp-workbench-kali-installer.tar.gz -C /tmp && bash /tmp/lpc5lp-workbench-kali/install_lpc5lp_workbench.sh';

  const handleCopy = (key: string, text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleDownloadFullPackage = async () => {
    setDownloadingPkg(true);
    setDownloadError(null);
    setDownloadStatus('Packaging complete Kali installer bundle (.tar.gz)...');
    try {
      const res = await fetch(`/api/installer/kali-package.tar.gz?${bundleQuery}`);
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 140)}`);
      }
      const blob = await res.blob();
      triggerBlobDownload('lpc5lp-workbench-kali-installer.tar.gz', blob, 'application/gzip');
      const kb = Math.max(1, Math.round(blob.size / 1024));
      setDownloadStatus(
        `Downloaded lpc5lp-workbench-kali-installer.tar.gz (${kb} KiB) with full app source, 7 manuals, Kali Bridge, and desktop installer.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Download failed';
      setDownloadError(
        `Package download failed (${msg}). Use "Download install.sh" for the standalone installer script.`
      );
      setDownloadStatus(null);
    } finally {
      setDownloadingPkg(false);
    }
  };

  const handleDownloadStandaloneScript = () => {
    const script = generateOneClickKaliInstaller(sanitizedOpts);
    triggerBlobDownload('install_lpc5lp_workbench.sh', script, 'text/x-shellscript;charset=utf-8');
    setDownloadError(null);
    setDownloadStatus(
      'Downloaded standalone install_lpc5lp_workbench.sh (run with: bash ~/Downloads/install_lpc5lp_workbench.sh).'
    );
  };

  const handleDownloadLauncherCli = () => {
    const script = generateLauncherScript(sanitizedOpts);
    triggerBlobDownload('lpc5lp-bench', script, 'text/x-shellscript;charset=utf-8');
    setDownloadError(null);
    setDownloadStatus('Downloaded ~/.local/bin/lpc5lp-bench launcher CLI script.');
  };

  const handleDownloadDesktopFile = () => {
    const desktop = generateDesktopEntry(sanitizedOpts);
    triggerBlobDownload('LPC5LP-Workbench.desktop', desktop, 'text/plain;charset=utf-8');
    setDownloadError(null);
    setDownloadStatus('Downloaded LPC5LP-Workbench.desktop launcher entry.');
  };

  return (
    <section
      id="kali-one-click-installer"
      className="bg-[#0D111A] border border-cyan-500/35 p-5 space-y-5"
      aria-label="One-Click Kali Linux Desktop Installer and Launcher"
    >
      {/* Header & Primary Action Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between border-b border-slate-800 pb-4">
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-cyan-400">
            Kali Linux · HP 15-cx0058wm (8 GB RAM · GTX 1050 4 GB)
          </div>
          <h2 className="text-lg font-semibold text-slate-100 mt-0.5">
            One-Click Kali Linux Desktop Installer &amp; Launcher
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
            Downloads the complete local app source, embedded ARM/RF/serial toolchains, 50% zstd zram swap, GTX 1050 Ollama AI, Kali Bridge (<span className="font-mono text-slate-300">:8765</span>), and your Kali Desktop &amp; Applications menu icon.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0 max-w-full">
          <button
            type="button"
            onClick={() => void handleDownloadFullPackage()}
            disabled={downloadingPkg}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium bg-cyan-500/20 border border-cyan-400 text-cyan-100 hover:bg-cyan-500/30 transition-colors sm:whitespace-nowrap shrink-0 disabled:opacity-60 max-w-full"
          >
            {downloadingPkg ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Package className="w-3.5 h-3.5" />
            )}
            {downloadingPkg ? 'Packaging...' : 'Download Full Kali Installer (.tar.gz)'}
          </button>

          <button
            type="button"
            onClick={handleDownloadStandaloneScript}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-slate-700 bg-[#070A11] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download install.sh
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {downloadStatus && (
        <div
          role="status"
          className="px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/40 text-xs font-mono text-emerald-200 flex items-center gap-2"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{downloadStatus}</span>
        </div>
      )}
      {downloadError && (
        <div
          role="alert"
          className="px-3.5 py-2.5 bg-rose-500/10 border border-rose-500/40 text-xs font-mono text-rose-200"
        >
          {downloadError}
        </div>
      )}

      {/* Installer Configuration Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-[#070A11] border border-slate-800 p-4">
        <div className="lg:col-span-5">
          <label htmlFor="installer-workspace-dir" className="block text-[11px] font-mono text-slate-400 mb-1">
            Kali Workspace Directory
          </label>
          <input
            id="installer-workspace-dir"
            type="text"
            value={workspaceDir}
            onChange={(e) => setWorkspaceDir(e.target.value)}
            className="w-full px-3 py-1.5 bg-[#0D111A] border border-slate-700 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="installer-ollama-model" className="block text-[11px] font-mono text-slate-400 mb-1">
            Local GTX 1050 AI Model
          </label>
          <select
            id="installer-ollama-model"
            value={ollamaModel}
            onChange={(e) => setOllamaModel(e.target.value)}
            className="w-full px-3 py-1.5 bg-[#0D111A] border border-slate-700 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            {LOCAL_MODEL_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.ollamaTag}>
                {preset.ollamaTag} ({preset.vramGb})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 gap-2 content-center pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={installAptTools}
              onChange={(e) => setInstallAptTools(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Node 22 + apt tools</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={configureZram}
              onChange={(e) => setConfigureZram(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>50% zstd zram</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={installOllama}
              onChange={(e) => setInstallOllama(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Ollama GTX 1050</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={createDesktopLauncher}
              onChange={(e) => setCreateDesktopLauncher(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Desktop + CLI</span>
          </label>
        </div>
      </div>

      {/* Run Command & Direct Asset Downloads */}
      <div className="bg-[#070A11] border border-slate-800 p-3.5 flex flex-col gap-3 min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 min-w-0">
            <Terminal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Run this single command in Kali Terminal after downloading the .tar.gz bundle:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('run-installer', runAfterDownloadCmd)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 whitespace-nowrap shrink-0"
            >
              {copiedKey === 'run-installer' ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              {copiedKey === 'run-installer' ? 'Copied' : 'Copy Command'}
            </button>
            <button
              type="button"
              onClick={handleDownloadLauncherCli}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-cyan-200 whitespace-nowrap shrink-0"
            >
              <Download className="w-3 h-3" />
              lpc5lp-bench CLI
            </button>
            <button
              type="button"
              onClick={handleDownloadDesktopFile}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-cyan-200 whitespace-nowrap shrink-0"
            >
              <Download className="w-3 h-3" />
              .desktop Icon
            </button>
          </div>
        </div>
        <code className="block px-3 py-2 bg-[#0D111A] border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-nowrap">
          {runAfterDownloadCmd}
        </code>
      </div>

      {/* 6-Phase Automated Installer Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-slate-800 border border-slate-800">
        {KALI_INSTALLER_CAPABILITIES.map((cap) => (
          <div key={cap.id} className="bg-[#090D15] p-3.5 space-y-1">
            <div className="text-[11px] font-mono text-cyan-400">{cap.phase}</div>
            <div className="text-xs font-semibold text-slate-100">{cap.title}</div>
            <p className="text-xs text-slate-400 leading-relaxed">{cap.details}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
