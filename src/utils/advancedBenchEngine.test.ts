import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SAFE_WIRING,
  buildSelfHealRunbook,
  computeFlashBudget,
  decodeArmHardFault,
  decodeLa16Words,
  decodeRingNetMailbox,
  evaluateWiringSafety,
  parseScopeCsv,
  parseStockEvolutionResponse,
} from './advancedBenchEngine';

test('evaluateWiringSafety passes default safe setup and catches every critical bench wiring conflict', () => {
  const safeRes = evaluateWiringSafety(DEFAULT_SAFE_WIRING);
  assert.equal(safeRes.safeToPower, true);
  assert.equal(safeRes.conflicts.length, 0);

  const hazardous = evaluateWiringSafety({
    activeModes: ['psoc_usb_rpc', 'psoc_swd_flash', 'ringnet_swd_radio', 'bonanza_i2c2_portd', 'esp32_rf_hub'],
    psocJ10J11Voltage: '5.0V',
    psocP02P04Touched: true,
    ringnetBatteryAttached: true,
    ringnetTxDbm: 20,
    esp32PowerRail: 'J15_2_3V3',
    jfetWhipTxArmed: true,
    bonanzaPowerSource: 'J5_VCC_FEED',
    psocUniprobeAutoOn67tb: true,
  });
  assert.equal(hazardous.safeToPower, false);
  const ids = new Set(hazardous.conflicts.map((c) => c.id));
  assert.equal(ids.has('w-swd-usb-overlap'), true);
  assert.equal(ids.has('w-j15-swd-bus-clash'), true);
  assert.equal(ids.has('w-j10-5v-damage'), true);
  assert.equal(ids.has('w-psoc-sar-caps'), true);
  assert.equal(ids.has('w-ringnet-bat-backfeed'), true);
  assert.equal(ids.has('w-ringnet-pa-brownout'), true);
  assert.equal(ids.has('w-esp32-j15-overload'), true);
  assert.equal(ids.has('w-jfet-tx-hazard'), true);
  assert.equal(ids.has('w-uniprobe-auto-67tb'), true);
});

test('parseScopeCsv and decodeLa16Words accurately extract voltage metrics and SPI/I2C bytes', () => {
  const scope = parseScopeCsv('0,1000,0\n10,3000,3300\n20,1000,0\n30,3000,3300\n40,1000,0');
  assert.equal(scope.sampleCount, 5);
  assert.equal(scope.ch1MinMv, 1000);
  assert.equal(scope.ch1MaxMv, 3000);
  assert.equal(scope.ch1VppMv, 2000);

  // Build synthetic SPI byte 0xA5 (10100101) with CS#=0 (bit2=0), CLK=bit0, MOSI=bit1
  const bits = [1, 0, 1, 0, 0, 1, 0, 1];
  const spiWords: number[] = [4]; // CS# high idle
  for (const b of bits) {
    spiWords.push((b << 1) | 0); // CLK low, CS# low
    spiWords.push((b << 1) | 1); // CLK rising edge
  }
  spiWords.push(4);
  const spiRes = decodeLa16Words(spiWords, 'SPI');
  assert.deepEqual(spiRes.decodedBytes, ['0xA5']);
});

test('decodeArmHardFault, decodeRingNetMailbox, computeFlashBudget, runbooks, and evolution parser work cleanly', () => {
  const busFault = decodeArmHardFault('0x00008200', '0x40000000', '0x00024108');
  assert.equal(busFault.valid, true);
  assert.equal(busFault.faultFlags.some((f) => f.includes('PRECISERR')), true);
  assert.equal(busFault.faultFlags.some((f) => f.includes('BFARVALID')), true);

  const mbOk = decodeRingNetMailbox({
    magicHex: '0x52464E54',
    aesOkHex: '0x03',
    freqKhz: 906875,
    txDbm: 14,
    nodeId: '4E5E3596',
  });
  assert.equal(mbOk.magicValid, true);
  assert.equal(mbOk.aesHealthy, true);
  assert.equal(mbOk.railSafe, true);

  const budget = computeFlashBudget(491088, 524288);
  assert.equal(budget.level, 'tight');
  assert.equal(budget.freeBytes, 33200);

  const runbook = buildSelfHealRunbook('PSoC /dev/ttyACM0 offline');
  assert.equal(runbook.board, 'PSoC 5LP v2.2');
  assert.equal(runbook.steps.length, 3);

  const evo = parseStockEvolutionResponse(
    '{"title":"Upgrade 67TB Fan Thermal Skill","board":"CaptionCall 67TB","summary":"Adds thermal throttle check","memoryFact":{"scope":"CaptionCall 67TB","title":"67TB Thermal Cap","detail":"Keep backlight <=13/19"},"hardwarePatchNote":"Run bonanza-hw status"}',
    'CaptionCall 67TB',
    'Backlight >13 heats panel'
  );
  assert.equal(evo.title, 'Upgrade 67TB Fan Thermal Skill');
  assert.equal(evo.memoryFact.title, '67TB Thermal Cap');
});
