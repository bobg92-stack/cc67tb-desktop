import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEngineerSystemPrompt,
  computeFeatureSummary,
  diagnoseAndAutoCorrect,
  executeBenchCliCommand,
  generateKaliBridgeScript,
  generateKaliStartScript,
  validateChangelogDraft,
} from './benchEngine';
import {
  INITIAL_CHANGELOG,
  INITIAL_MEMORY_FACTS,
  INITIAL_STARTUP_FEATURES,
} from '../data/kaliEngineerData';

test('computeFeatureSummary accurately counts confirmed, assumed, and issue states', () => {
  const summary = computeFeatureSummary(INITIAL_STARTUP_FEATURES);
  assert.equal(summary.total, INITIAL_STARTUP_FEATURES.length);
  assert.ok(summary.confirmed >= 6, 'should include confirmed live boards');
  assert.ok(summary.assumed >= 5, 'should include assumed checks to confirm');
  assert.equal(summary.confirmed + summary.assumed + summary.issue, summary.total);

  const mutated = INITIAL_STARTUP_FEATURES.map((f, idx) =>
    idx === 0 ? { ...f, status: 'issue' as const } : f
  );
  const after = computeFeatureSummary(mutated);
  assert.equal(after.issue, 1);
  assert.equal(after.confirmed, summary.confirmed - 1);
});

test('diagnoseAndAutoCorrect handles Kali GTX 1050 4 GB VRAM & Ollama CORS faults', () => {
  const res = diagnoseAndAutoCorrect('CUDA out of memory on GTX 1050 4GB VRAM with ollama');
  assert.equal(res.matched, true);
  assert.match(res.subsystem, /GTX 1050/);
  assert.ok(res.commands.some((c) => c.includes('qwen2.5-coder:3b')));
  assert.ok(res.commands.some((c) => c.includes('OLLAMA_FLASH_ATTENTION=1')));
});

test('diagnoseAndAutoCorrect handles PSoC offline, RingNet PA_RAMP_ERR, and 67TB safety', () => {
  const psoc = diagnoseAndAutoCorrect('NO PSOC FOUND on /dev/ttyACM0');
  assert.equal(psoc.matched, true);
  assert.equal(psoc.severity, 'Critical');
  assert.ok(psoc.autoCorrectSteps.some((s) => s.includes('SW2')));

  const ring = diagnoseAndAutoCorrect('RingNet sx_err 0x0100 PA_RAMP_ERR');
  assert.equal(ring.matched, true);
  assert.match(ring.safetyCheck, /\+14 dBm/);

  const bonanza = diagnoseAndAutoCorrect('67TB audio loud 121.5 dB');
  assert.equal(bonanza.matched, true);
  assert.ok(bonanza.commands.some((c) => c.includes('bonanza-hw audio mute')));

  const ipConfig = diagnoseAndAutoCorrect('67TB stuck after IP-Config with BusyBox 1.38');
  assert.equal(ipConfig.matched, true);
  assert.ok(ipConfig.commands.some((c) => c.includes('bonanza_bench.py boot-66')));
  assert.ok(ipConfig.commands.some((c) => c.includes('/var/lib/tftpboot')));

  const wifiRoute = diagnoseAndAutoCorrect('67TB bonanza-eth0 killed my wifi default route');
  assert.equal(wifiRoute.matched, true);
  assert.ok(wifiRoute.commands.some((c) => c.includes('ipv4.never-default yes')));
});

test('executeBenchCliCommand supports status, verify, manuals, confirm mutation, and remember', () => {
  const ctx = {
    features: INITIAL_STARTUP_FEATURES,
    memoryFacts: INITIAL_MEMORY_FACTS,
    localBridgeConnected: false,
  };

  const statusRes = executeBenchCliCommand('status', ctx);
  assert.equal(statusRes.status, 'ok');
  assert.ok(statusRes.lines.some((l) => l.includes('HP Pavilion Gaming 15-cx0058wm')));

  const manualsRes = executeBenchCliCommand('manuals', ctx);
  assert.equal(manualsRes.status, 'ok');
  assert.ok(manualsRes.lines.some((l) => l.includes('CAPTIONCALL_67TB_CONNECTION_GUIDE')));
  assert.ok(manualsRes.lines.some((l) => l.includes('67TB_AND_PSOC5LP_HUMAN_USER_GUIDE')));

  const uniteRes = executeBenchCliCommand('unite', ctx);
  assert.equal(uniteRes.status, 'ok');
  assert.ok(uniteRes.lines.some((l) => l.includes('United Multi-Device Interactive GUI')));

  const confirmRes = executeBenchCliCommand('confirm kali-gpu-ollama', ctx);
  assert.equal(confirmRes.status, 'ok');
  assert.deepEqual(confirmRes.mutation?.type, 'set_feature_status');

  const rememberRes = executeBenchCliCommand('remember Measured J5 Pin 4 = 3.33V idle', ctx);
  assert.equal(rememberRes.status, 'ok');
  assert.equal(rememberRes.mutation?.type, 'add_memory');
});

test('buildEngineerSystemPrompt injects safety rules, attached manual specifics, verification status, and memory', () => {
  const prompt = buildEngineerSystemPrompt(
    INITIAL_STARTUP_FEATURES,
    INITIAL_MEMORY_FACTS,
    INITIAL_CHANGELOG,
    true
  );
  assert.match(prompt, /HP Pavilion Gaming 15-cx0058wm/);
  assert.match(prompt, /57600 baud/);
  assert.match(prompt, /bonanza_bench\.py/);
  assert.match(prompt, /SF12_OK=1/);
  assert.match(prompt, /ASSUMED \/ NEEDS VERIFICATION/);
  assert.match(prompt, /PERSISTENT HARDWARE MEMORY/);
});

test('validateChangelogDraft rejects empty fields and accepts valid entries', () => {
  const invalid = validateChangelogDraft({ title: 'ab', summary: 'short', artifacts: '' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.summary);

  const valid = validateChangelogDraft({
    title: 'Confirmed Ollama 3B GPU Offload',
    summary: 'Verified qwen2.5-coder:3b running at 52 tok/s on GTX 1050 4 GB.',
    artifacts: 'ollama',
  });
  assert.equal(valid.valid, true);
});

test('Kali script generators produce valid Python bridge and bash launcher', () => {
  const bridge = generateKaliBridgeScript();
  assert.match(bridge, /127\.0\.0\.1/);
  assert.match(bridge, /ALLOWED_ACTIONS/);
  assert.match(bridge, /cp2102_check/);
  assert.match(bridge, /tftp_check/);
  assert.match(bridge, /bonanza_probe/);
  assert.match(bridge, /bonanza_safe_mute/);
  assert.match(bridge, /psoc_lcd_sync/);
  assert.match(bridge, /lpc_nsh_info/);

  const start = generateKaliStartScript();
  assert.match(start, /OLLAMA_FLASH_ATTENTION=1/);
  assert.match(start, /kali_bench_bridge\.py/);
});
