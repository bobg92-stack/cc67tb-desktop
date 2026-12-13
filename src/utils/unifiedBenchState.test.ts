import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampLcd16,
  createInitialUnifiedBenchState,
  generateUnifiedBenchScript,
  reduceUnifiedBench,
} from './unifiedBenchState';

test('PSoC J10/J11 5.0V voltage guard blocks direct 67TB I2C2 and UART4 transports', () => {
  let st = createInitialUnifiedBenchState();
  // Move J10/J11 to 5.0V while on TCP :5050 (allowed)
  st = reduceUnifiedBench(st, { type: 'PSOC_SET_JUMPER', voltage: '5.0V' });
  assert.equal(st.psoc.j10j11Voltage, '5.0V');

  // Attempt direct 67TB I2C2 0x58 -> must be blocked
  st = reduceUnifiedBench(st, { type: 'PSOC_SET_TRANSPORT', transport: 'i2c2_0x58' });
  assert.equal(st.psoc.transport, 'tcp_5050');
  assert.equal(st.lastAlert?.severity, 'blocked');

  // Return to 3.3V -> I2C2 0x58 now allowed
  st = reduceUnifiedBench(st, { type: 'PSOC_SET_JUMPER', voltage: '3.3V' });
  st = reduceUnifiedBench(st, { type: 'PSOC_SET_TRANSPORT', transport: 'i2c2_0x58' });
  assert.equal(st.psoc.transport, 'i2c2_0x58');
  assert.equal(st.lastAlert?.severity, 'ok');
});

test('PSoC SW2 1-second rescue snaps SUMP mode back to RPC and updates 16x2 LCD', () => {
  let st = createInitialUnifiedBenchState();
  st = reduceUnifiedBench(st, { type: 'PSOC_SET_USB_MODE', mode: 'SUMP' });
  assert.equal(st.psoc.usbMode, 'SUMP');
  assert.equal(st.lastAlert?.severity, 'warn');

  st = reduceUnifiedBench(st, { type: 'PSOC_SW2_RESCUE' });
  assert.equal(st.psoc.usbMode, 'RPC');
  assert.equal(st.psoc.sw2RescueCount, 1);
  assert.match(st.psoc.lcdLine1, /SW2 RESCUE/);
});

test('PSoC UniProbe AUTO is blocked when target is live 67TB, while passive SENSE succeeds', () => {
  let st = createInitialUnifiedBenchState();
  st = reduceUnifiedBench(st, { type: 'PSOC_SET_TARGET', target: 'LIVE_67TB_PASSIVE' });

  st = reduceUnifiedBench(st, { type: 'PSOC_RUN_UNIPROBE', mode: 'AUTO' });
  assert.equal(st.lastAlert?.severity, 'blocked');

  st = reduceUnifiedBench(st, { type: 'PSOC_RUN_UNIPROBE', mode: 'SENSE' });
  assert.equal(st.lastAlert?.severity, 'ok');
  assert.match(st.psoc.uniprobeResult, /PASSIVE SENSE/);
});

test('67TB Emergency Safe Mute resets audio route, gain unlock, and volume immediately', () => {
  let st = createInitialUnifiedBenchState();
  st = reduceUnifiedBench(st, { type: 'BONANZA_TOGGLE_GAIN_UNLOCK' });
  st = reduceUnifiedBench(st, { type: 'BONANZA_SET_AUDIO_ROUTE', route: 'SPEAKERPHONE' });
  assert.equal(st.bonanza.gainUnlocked, true);
  assert.equal(st.bonanza.audioRoute, 'SPEAKERPHONE');

  st = reduceUnifiedBench(st, { type: 'BONANZA_EMERGENCY_MUTE' });
  assert.equal(st.bonanza.audioRoute, 'SAFE_MUTE');
  assert.equal(st.bonanza.gainUnlocked, false);
  assert.equal(st.bonanza.volumePct, 0);
  assert.equal(st.bonanza.leds.speaker_red, true);
});

test('Meshtastic TX syncs across LPC1788, RingNet C50, 67TB MQTT log, and blue_caption LED', () => {
  let st = createInitialUnifiedBenchState();
  const prevCount = st.bonanza.mqttMessages.length;

  st = reduceUnifiedBench(st, {
    type: 'LPC_SEND_MESHTASTIC',
    text: 'BENCH LINK TEST',
    origin: '67TB',
  });

  assert.equal(st.bonanza.mqttMessages.length, prevCount + 1);
  assert.match(st.bonanza.mqttMessages[0].payload, /BENCH LINK TEST/);
  assert.equal(st.bonanza.leds.blue_caption, true);
});

test('NSH 78-char limit, JFET RX-only TX block, 16-char LCD clamp, and unite script work', () => {
  let st = createInitialUnifiedBenchState();
  const longCmd = 'a'.repeat(85);
  st = reduceUnifiedBench(st, { type: 'LPC_RUN_NSH', cmd: longCmd });
  assert.equal(st.lastAlert?.severity, 'blocked');

  st = reduceUnifiedBench(st, { type: 'RFHUB_SET_ESP32_PORT', port: 2, txActive: true });
  assert.equal(st.lastAlert?.severity, 'blocked');
  assert.equal(st.rfHub.esp32Port, 0);

  assert.equal(clampLcd16('0123456789ABCDEFXXXX').length, 16);
  const script = generateUnifiedBenchScript();
  assert.match(script, /bonanza-hw audio mute/);
  assert.match(script, /share_psoc_to_67tb\.sh/);
  assert.match(script, /mosquitto_pub/);
});
