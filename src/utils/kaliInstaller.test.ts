import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  generateDesktopEntry,
  generateLauncherIconSvg,
  generateLauncherScript,
  generateOneClickKaliInstaller,
  generateReadmeKaliInstall,
  sanitizeInstallerOptions,
} from './kaliInstaller';
import { generateKaliBridgeScript, generateKaliStartScript } from './benchEngine';
import { generateUnifiedBenchScript } from './unifiedBenchState';

test('sanitizeInstallerOptions blocks shell injection, traversal, and invalid ports', () => {
  const safe = sanitizeInstallerOptions({
    workspaceDir: '/home/user; rm -rf / && $(whoami)',
    appOrigin: 'javascript:alert(1)',
    ollamaModel: 'bad model; reboot',
    port: 80,
    bridgePort: 999999,
  });

  assert.equal(safe.workspaceDir.includes(';'), false);
  assert.equal(safe.workspaceDir.includes('$'), false);
  assert.equal(safe.appOrigin, 'http://127.0.0.1:3000');
  assert.equal(safe.ollamaModel, 'qwen2.5-coder:3b');
  assert.equal(safe.port, 3000);
  assert.equal(safe.bridgePort, 8765);
});

test('all generated bash installer, launcher, startup, and unite scripts pass real bash -n syntax check', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lpc5lp-bash-test-'));
  try {
    const scripts: Record<string, string> = {
      'install_lpc5lp_workbench.sh': generateOneClickKaliInstaller({
        workspaceDir: '/home/bg9211014/lpc1788_workspace',
        appOrigin: 'http://127.0.0.1:3000',
        ollamaModel: 'qwen2.5-coder:3b',
      }),
      'lpc5lp-bench': generateLauncherScript(),
      'start_kali_lpc5lp.sh': generateKaliStartScript(),
      'unite_bench.sh': generateUnifiedBenchScript(),
    };

    for (const [name, content] of Object.entries(scripts)) {
      const fullPath = path.join(tmpDir, name);
      fs.writeFileSync(fullPath, content, { encoding: 'utf-8', mode: 0o755 });
      execFileSync('bash', ['-n', fullPath], { stdio: 'pipe' });
    }

    // Also run real --dry-run execution of the one-click installer
    const dryRunOut = execFileSync(
      'bash',
      [path.join(tmpDir, 'install_lpc5lp_workbench.sh'), '--dry-run'],
      { encoding: 'utf-8' }
    );
    assert.match(dryRunOut, /Dry-run mode verified successfully/);
    assert.match(dryRunOut, /qwen2\.5-coder:3b/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('generated kali_bench_bridge.py passes real python3 -m py_compile', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lpc5lp-py-test-'));
  try {
    const pyPath = path.join(tmpDir, 'kali_bench_bridge.py');
    fs.writeFileSync(pyPath, generateKaliBridgeScript(), 'utf-8');
    execFileSync('python3', ['-m', 'py_compile', pyPath], { stdio: 'pipe' });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('generated .desktop entry, SVG icon, and README contain all required launch metadata', () => {
  const desktop = generateDesktopEntry({ port: 3000, bridgePort: 8765 });
  assert.match(desktop, /\[Desktop Entry\]/);
  assert.match(desktop, /Type=Application/);
  assert.match(desktop, /Name=LPC5LP Hardware Bench/);
  assert.match(desktop, /lpc5lp-bench start/);
  assert.match(desktop, /Icon=lpc5lp-workbench/);

  const svg = generateLauncherIconSvg();
  assert.match(svg, /^<svg /);
  assert.match(svg, /LPC5LP/);
  assert.match(svg, /<\/svg>\s*$/);

  const readme = generateReadmeKaliInstall();
  assert.match(readme, /install_lpc5lp_workbench\.sh/);
  assert.match(readme, /04b4:5682/);
});
