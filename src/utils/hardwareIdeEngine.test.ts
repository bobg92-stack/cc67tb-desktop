import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  AUTO_DETECT_PROBES,
  INITIAL_DEBUG_SKILLS,
  INITIAL_IDE_FILES,
  buildForgeSystemPrompt,
  evaluateProbeOutput,
  extractCodeBlock,
  generateAutoDetectBashScript,
  lintIdeFile,
  parseRetrievedSkillResponse,
} from './hardwareIdeEngine';
import { INITIAL_MEMORY_FACTS, INITIAL_STARTUP_FEATURES } from '../data/kaliEngineerData';

test('all initial IDE starter templates pass hardware safety linter with zero errors', () => {
  for (const file of INITIAL_IDE_FILES) {
    const report = lintIdeFile(file);
    assert.equal(report.passed, true, `Expected ${file.name} to pass lint, got: ${JSON.stringify(report.findings)}`);
    assert.equal(report.errorCount, 0);
  }
});

test('target-aware linter catches critical LPC1788, PSoC 5LP, RingNet, 67TB, and Kali Bridge hazards', () => {
  const lpcBad = lintIdeFile({
    id: 't1',
    name: 'bad.c',
    path: 'apps_elf_ui/bad.c',
    target: 'lpc1788_elf',
    language: 'c',
    updatedAt: '2026-12-13',
    origin: 'user',
    content: 'unsigned long x = strtoul(s, 0, 16);\nfputs("1", fp);\nvolatile uint32_t v = *(uint32_t *)0x2008c110;',
  });
  assert.equal(lpcBad.passed, false);
  assert.equal(lpcBad.findings.some((f) => f.rule === 'NUTTX_91SYM_MISSING'), true);
  assert.equal(lpcBad.findings.some((f) => f.rule === 'GCC_FPUTC_TRAP'), true);
  assert.equal(lpcBad.findings.some((f) => f.rule === 'LPC_OHCI_FAULT_ADDR'), true);

  const psocBad = lintIdeFile({
    id: 't2',
    name: 'bad_psoc.c',
    path: 'psoc5lp_coproc/bad_psoc.c',
    target: 'psoc5lp_fw',
    language: 'c',
    updatedAt: '2026-12-13',
    origin: 'user',
    content: '#define PSOC_I2C_SLAVE_ADDR 0x55\nP0[2] = 1;',
  });
  assert.equal(psocBad.passed, false);
  assert.equal(psocBad.findings.some((f) => f.rule === 'PSOC_I2C_0X55_COLLISION'), true);
  assert.equal(psocBad.findings.some((f) => f.rule === 'PSOC_SAR_BYPASS_PIN'), true);

  const ringBad = lintIdeFile({
    id: 't3',
    name: 'bad_ring.c',
    path: 'ringnet_v2/bad_ring.c',
    target: 'ringnet_fw',
    language: 'c',
    updatedAt: '2026-12-13',
    origin: 'user',
    content: 'int tx_power = 22;',
  });
  assert.equal(ringBad.passed, false);
  assert.equal(ringBad.findings.some((f) => f.rule === 'RINGNET_PA_RAMP_LIMIT'), true);

  const bonanzaBad = lintIdeFile({
    id: 't4',
    name: 'bad_67tb.py',
    path: 'bonanza_deck/bad_67tb.py',
    target: 'bonanza_67tb',
    language: 'python',
    updatedAt: '2026-12-13',
    origin: 'user',
    content: 'bus = "/dev/i2c-0"\ndd_target = "/dev/mmcblk1p3"',
  });
  assert.equal(bonanzaBad.passed, false);
  assert.equal(bonanzaBad.findings.some((f) => f.rule === 'BONANZA_I2C0_PROTECTED'), true);
  assert.equal(bonanzaBad.findings.some((f) => f.rule === 'BONANZA_FACTORY_P3_GUARD'), true);

  const bridgeBad = lintIdeFile({
    id: 't5',
    name: 'bad_bridge.py',
    path: 'kali_bridge_actions/bad_bridge.py',
    target: 'kali_bridge',
    language: 'python',
    updatedAt: '2026-12-13',
    origin: 'user',
    content: 'subprocess.run(cmd, shell=True)\nHTTPServer(("0.0.0.0", 8765), H)',
  });
  assert.equal(bridgeBad.passed, false);
  assert.equal(bridgeBad.findings.some((f) => f.rule === 'BRIDGE_NO_SHELL_TRUE'), true);
  assert.equal(bridgeBad.findings.some((f) => f.rule === 'BRIDGE_LOCALHOST_ONLY'), true);
});

test('evaluateProbeOutput classifies ELF symbols, PSoC selftest, and RTL-SDR accurately', () => {
  const elfProbe = AUTO_DETECT_PROBES.find((p) => p.featureId === 'lpc-elf-suite')!;
  assert.equal(evaluateProbeOutput(elfProbe, true, '').status, 'confirmed');
  const badElf = evaluateProbeOutput(elfProbe, true, 'strtoul\nfputc\n');
  assert.equal(badElf.status, 'issue');
  assert.match(badElf.detail, /strtoul/);

  const psocProbe = AUTO_DETECT_PROBES.find((p) => p.featureId === 'psoc-fw-v22')!;
  assert.equal(evaluateProbeOutput(psocProbe, true, 'CRC-16=0x29B1 PASS UNIPROBE=YES').status, 'confirmed');
  assert.equal(evaluateProbeOutput(psocProbe, false, '', 'timeout').status, 'issue');

  const rtlProbe = AUTO_DETECT_PROBES.find((p) => p.featureId === 'rtlsdr-v4-dongle')!;
  assert.equal(evaluateProbeOutput(rtlProbe, true, 'ID 0bda:2838 Realtek').status, 'confirmed');
  assert.equal(evaluateProbeOutput(rtlProbe, true, 'No bench USB devices detected').status, 'assumed');
});

test('autodetect_bench.sh passes bash -n, and skill parser & forge extractor handle AI output cleanly', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lpc5lp-autodetect-'));
  try {
    const scriptPath = path.join(tmpDir, 'autodetect_bench.sh');
    fs.writeFileSync(scriptPath, generateAutoDetectBashScript(), 'utf-8');
    execFileSync('bash', ['-n', scriptPath], { stdio: 'pipe' });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const parsedSkill = parseRetrievedSkillResponse(
    '```json\n{"title":"SX1262 CAD & RSSI Tuning","category":"RF / SDR","symptoms":["high noise"],"summary":"Tunes SX1262 CAD.","steps":["Check antenna"],"commands":["ringtool.elf radio info"],"safetyGate":"Keep TX <= +14 dBm"}\n```',
    'SX1262 CAD',
    'RingNet C50',
    'web-retrieved',
    [{ title: 'Semtech SX1262 Datasheet', uri: 'https://example.com/sx1262' }]
  );
  assert.equal(parsedSkill.title, 'SX1262 CAD & RSSI Tuning');
  assert.equal(parsedSkill.sources?.length, 1);

  const extracted = extractCodeBlock('Here is your code:\n```c\nint main(void) { return 0; }\n```\nBuild with make.');
  assert.equal(extracted.code, 'int main(void) { return 0; }');
  assert.match(extracted.notes, /Build with make/);

  const prompt = buildForgeSystemPrompt(
    'lpc1788_elf',
    INITIAL_DEBUG_SKILLS,
    INITIAL_STARTUP_FEATURES,
    INITIAL_MEMORY_FACTS
  );
  assert.match(prompt, /91-symbol g_symtab/);
  assert.match(prompt, /0x2008c110/);
});
