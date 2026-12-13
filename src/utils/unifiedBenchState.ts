// Pure, decoupled multi-device state machine, hardware safety interlocks,
// and real CLI/script generators uniting Kali Host (10.0.0.1), LPC1788 (10.0.0.2),
// CY8CKIT-050B PSoC 5LP v2.2, RingNet C50 v2, and CaptionCall 67TB (10.0.0.3).

export type PsocTransportMode = 'tcp_5050' | 'lpc_usb' | 'i2c2_0x58' | 'uart4';
export type PsocUsbPersonality = 'RPC' | 'SERPROG' | 'BITBANG' | 'SUMP' | 'BUSPIRATE';
export type PsocBusIoMode = 'SIO_5VT' | 'SIO_1V8' | 'SIO_LVTTL' | 'P3_VDDD';
export type PsocJumperVoltage = '3.3V' | '5.0V';

export type BonanzaAudioRoute =
  | 'SAFE_MUTE'
  | 'HANDSET'
  | 'SPEAKERPHONE'
  | 'NECKLOOP'
  | 'PSTN_DAA'
  | 'BT_SCO';

export type BonanzaAppScreen = 'BENCH_DECK' | 'CTRL_CENTER';
export type BonanzaDeckTab = 'PSOC' | 'LPC' | 'RFSPEC' | 'LORA_MQTT' | 'PHONE_APPS';
export type BonanzaCtrlTab = 'SYSTEM' | 'DISPLAY_LED' | 'AUDIO_SAFETY' | 'PSTN_BENCH';
export type CpuGovernor = 'ondemand' | 'performance' | 'powersave';

export type LpcJ15Target = 'RINGNET_CN1' | 'PSOC_J3_TEMP' | '67TB_J5_UART2' | 'IDLE';
export type MeshPreset = 'LONG_FAST' | 'MED_FAST' | 'SHORT_FAST' | 'LONG_SLOW';
export type Esp32RfPort = 0 | 1 | 2 | 3;

export type BonanzaLedKey =
  | 'keypad_backlight'
  | 'blue_caption'
  | 'green_caption'
  | 'red_caption'
  | 'warning'
  | 'speaker_blue'
  | 'speaker_red'
  | 'speaker_green';

export interface UnifiedEvent {
  id: string;
  time: string;
  source: '67TB' | 'PSoC 5LP' | 'LPC1788' | 'Kali Host' | 'Safety';
  target: '67TB' | 'PSoC 5LP' | 'LPC1788' | 'Kali Host' | 'All Bench' | 'RingNet C50';
  severity: 'info' | 'ok' | 'warn' | 'blocked';
  message: string;
  command: string;
}

export interface UnifiedBenchState {
  psoc: {
    transport: PsocTransportMode;
    usbMode: PsocUsbPersonality;
    j10j11Voltage: PsocJumperVoltage;
    busIo: PsocBusIoMode;
    lcdLine1: string;
    lcdLine2: string;
    led3: boolean;
    led4: boolean;
    potMv: number;
    dmmMode: 'VOLTS' | 'OHM' | 'DIODE';
    sw2RescueCount: number;
    targetAttached: 'RINGNET_NRF52' | 'EXTERNAL_MCU' | 'LIVE_67TB_PASSIVE';
    uniprobeResult: string;
    wireRoles: [string, string, string, string, string, string];
  };
  lpc: {
    httpdRunning: boolean;
    j15Target: LpcJ15Target;
    mirrorOnlineTo67tbLed: boolean;
    ringnetTxDbm: number;
    meshPreset: MeshPreset;
    meshRepeater: boolean;
    lastNshOutput: string[];
    rfSweepBand: 'US915' | '2.4G';
    rfAutoRefresh: boolean;
    rfSweepSeed: number;
  };
  bonanza: {
    activeScreen: BonanzaAppScreen;
    deckTab: BonanzaDeckTab;
    ctrlTab: BonanzaCtrlTab;
    audioRoute: BonanzaAudioRoute;
    gainUnlocked: boolean;
    volumePct: number;
    backlightLevel: number; // 0..13 safe ceiling (160/255), up to 19 only if thermal override
    thermalUnlock: boolean;
    hookRouterEnabled: boolean;
    vncEnabled: boolean;
    hostMounted: boolean;
    cpuGovernor: CpuGovernor;
    pstnSeized: boolean;
    onboardKeyboardOpen: boolean;
    captionHoldMode: boolean;
    hashHoldMode: boolean;
    dialBuffer: string;
    leds: Record<BonanzaLedKey, boolean>;
    mqttConnected: boolean;
    mqttMessages: Array<{ time: string; topic: string; payload: string }>;
  };
  rfHub: {
    sdrPresetId: string;
    esp32Port: Esp32RfPort;
    esp32AttenDb: number;
  };
  lastAlert: { severity: 'ok' | 'warn' | 'blocked'; text: string } | null;
  events: UnifiedEvent[];
}

export function clampLcd16(text: string): string {
  const clean = text.replace(/[^\x20-\x7E]/g, ' ').trimEnd();
  return clean.slice(0, 16).padEnd(16, ' ');
}

function nowStamp(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function makeEvent(
  source: UnifiedEvent['source'],
  target: UnifiedEvent['target'],
  severity: UnifiedEvent['severity'],
  message: string,
  command: string
): UnifiedEvent {
  return {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    time: nowStamp(),
    source,
    target,
    severity,
    message,
    command,
  };
}

export function createInitialUnifiedBenchState(): UnifiedBenchState {
  return {
    psoc: {
      transport: 'tcp_5050',
      usbMode: 'RPC',
      j10j11Voltage: '3.3V',
      busIo: 'SIO_5VT',
      lcdLine1: clampLcd16('PSoC v2.2 RPC OK'),
      lcdLine2: clampLcd16('SIO5VT  3.3V J10'),
      led3: true,
      led4: false,
      potMv: 1648,
      dmmMode: 'VOLTS',
      sw2RescueCount: 0,
      targetAttached: 'RINGNET_NRF52',
      uniprobeResult: 'SWD_ARM DPIDR=0x2BA01477 (nRF52832 · W4=GND W5=VTREF LOCKED)',
      wireRoles: ['SWCLK', 'SWDIO', 'TDI', 'TDO', 'GND*', 'VTREF*'],
    },
    lpc: {
      httpdRunning: true,
      j15Target: 'RINGNET_CN1',
      mirrorOnlineTo67tbLed: true,
      ringnetTxDbm: 14,
      meshPreset: 'LONG_FAST',
      meshRepeater: true,
      lastNshOutput: [
        'NuttX 13.1.1-RC0 open1788 · 10.0.0.2/24 · httpd.elf -d active',
        'RFNT v2 Mailbox @ 0x20004000 · NODE=4E5E3596 · SX1262 SF12_OK=1 · AES=0x03',
      ],
      rfSweepBand: 'US915',
      rfAutoRefresh: false,
      rfSweepSeed: 1,
    },
    bonanza: {
      activeScreen: 'BENCH_DECK',
      deckTab: 'PSOC',
      ctrlTab: 'AUDIO_SAFETY',
      audioRoute: 'SAFE_MUTE',
      gainUnlocked: false,
      volumePct: 0,
      backlightLevel: 10,
      thermalUnlock: false,
      hookRouterEnabled: false,
      vncEnabled: false,
      hostMounted: true,
      cpuGovernor: 'ondemand',
      pstnSeized: false,
      onboardKeyboardOpen: false,
      captionHoldMode: false,
      hashHoldMode: false,
      dialBuffer: '',
      leds: {
        keypad_backlight: true,
        blue_caption: false,
        green_caption: true,
        red_caption: false,
        warning: false,
        speaker_blue: false,
        speaker_red: false,
        speaker_green: false,
      },
      mqttConnected: true,
      mqttMessages: [
        {
          time: '21:14:02',
          topic: 'bonanza/mesh/rx',
          payload: '!a19f02c4 RSSI:-71 SNR:+9.5 "BASE PING" -> sqlite ~/bench_mesh.db',
        },
        {
          time: '21:18:45',
          topic: 'bonanza/lpc/status',
          payload: '10.0.0.2 ONLINE · /dev/ttyACM0 RPC · 42 ELFs ready',
        },
      ],
    },
    rfHub: {
      sdrPresetId: 'lora_915',
      esp32Port: 0,
      esp32AttenDb: 10,
    },
    lastAlert: {
      severity: 'ok',
      text: 'United Bench Ready: 67TB Safe Mute active, PSoC J10/J11 at 3.3 V, LPC1788 10.0.0.2 online.',
    },
    events: [
      makeEvent(
        'Kali Host',
        'All Bench',
        'ok',
        'Initialized united state: Kali (10.0.0.1) <-> LPC1788 (10.0.0.2) <-> PSoC v2.2 <-> 67TB (10.0.0.3).',
        '/home/bg9211014/lpc1788_workspace/psoc5lp_coproc/share_psoc_to_67tb.sh'
      ),
    ],
  };
}

export type UnifiedAction =
  | { type: 'PSOC_SET_JUMPER'; voltage: PsocJumperVoltage }
  | { type: 'PSOC_SET_TRANSPORT'; transport: PsocTransportMode }
  | { type: 'PSOC_SET_USB_MODE'; mode: PsocUsbPersonality }
  | { type: 'PSOC_SW2_RESCUE' }
  | { type: 'PSOC_SET_BUS_IO'; busIo: PsocBusIoMode }
  | { type: 'PSOC_WRITE_LCD'; line1: string; line2: string }
  | { type: 'PSOC_TOGGLE_LED'; led: 'led3' | 'led4' }
  | { type: 'PSOC_SET_POT'; mv: number }
  | { type: 'PSOC_SET_TARGET'; target: UnifiedBenchState['psoc']['targetAttached'] }
  | { type: 'PSOC_RUN_UNIPROBE'; mode: 'SENSE' | 'AUTO' }
  | { type: 'BONANZA_SET_SCREEN'; screen: BonanzaAppScreen }
  | { type: 'BONANZA_SET_DECK_TAB'; tab: BonanzaDeckTab }
  | { type: 'BONANZA_SET_CTRL_TAB'; tab: BonanzaCtrlTab }
  | { type: 'BONANZA_EMERGENCY_MUTE' }
  | { type: 'BONANZA_SET_AUDIO_ROUTE'; route: BonanzaAudioRoute }
  | { type: 'BONANZA_TOGGLE_GAIN_UNLOCK' }
  | { type: 'BONANZA_TURN_DIAL'; delta: -1 | 1 }
  | { type: 'BONANZA_KEYPAD_PRESS'; key: string }
  | { type: 'BONANZA_TOGGLE_LED'; led: BonanzaLedKey }
  | { type: 'BONANZA_SET_BACKLIGHT'; level: number }
  | { type: 'BONANZA_TOGGLE_THERMAL_UNLOCK' }
  | { type: 'BONANZA_TOGGLE_HOOK_ROUTER' }
  | { type: 'BONANZA_TOGGLE_VNC' }
  | { type: 'BONANZA_TOGGLE_HOST_MOUNT' }
  | { type: 'BONANZA_SET_GOVERNOR'; gov: CpuGovernor }
  | { type: 'BONANZA_TOGGLE_PSTN_SEIZE' }
  | { type: 'BONANZA_TOGGLE_KEYBOARD' }
  | { type: 'BONANZA_TOGGLE_MODIFIER'; modifier: 'caption' | 'hash' }
  | { type: 'LPC_TOGGLE_HTTPD' }
  | { type: 'LPC_SET_J15_TARGET'; target: LpcJ15Target }
  | { type: 'LPC_SET_RINGNET_TX_DBM'; dbm: number }
  | { type: 'LPC_SEND_MESHTASTIC'; text: string; origin: '67TB' | 'LPC1788' }
  | { type: 'LPC_SET_MESH_PRESET'; preset: MeshPreset }
  | { type: 'LPC_TOGGLE_REPEATER' }
  | { type: 'LPC_RUN_NSH'; cmd: string }
  | { type: 'LPC_SWEEP_RF'; band: 'US915' | '2.4G' }
  | { type: 'RFHUB_SET_ESP32_PORT'; port: Esp32RfPort; txActive?: boolean }
  | { type: 'RFHUB_SET_ATTEN'; attenDb: number }
  | { type: 'MACRO_UNITE_ALL' };

function pushEvent(state: UnifiedBenchState, evt: UnifiedEvent): UnifiedEvent[] {
  return [evt, ...state.events].slice(0, 20);
}

export function reduceUnifiedBench(
  state: UnifiedBenchState,
  action: UnifiedAction
): UnifiedBenchState {
  switch (action.type) {
    case 'PSOC_SET_JUMPER': {
      const movingTo5v = action.voltage === '5.0V';
      const directTo67tb = state.psoc.transport === 'i2c2_0x58' || state.psoc.transport === 'uart4';
      if (movingTo5v && directTo67tb) {
        const msg =
          'Safety Interlock: Cannot set CY8CKIT J10/J11 to 5.0 V while directly wired to 67TB I2C2/UART4 (3.3 V i.MX6 limit). Switch transport to TCP :5050 first.';
        return {
          ...state,
          lastAlert: { severity: 'blocked', text: msg },
          events: pushEvent(
            state,
            makeEvent('Safety', 'PSoC 5LP', 'blocked', msg, '# Keep J10/J11 = 3.3V (pins 1-2) for 67TB')
          ),
        };
      }
      const lcdLine2 = clampLcd16(`${state.psoc.busIo} ${action.voltage} J10`);
      return {
        ...state,
        psoc: {
          ...state.psoc,
          j10j11Voltage: action.voltage,
          lcdLine2,
        },
        lastAlert: {
          severity: movingTo5v ? 'warn' : 'ok',
          text: movingTo5v
            ? 'CY8CKIT J10/J11 set to 5.0 V (AVR/legacy 5 V mode — direct 67TB I2C2/UART4 locked out).'
            : 'CY8CKIT J10/J11 verified at 3.3 V (pins 1–2) — safe for LPC1788 Port D & 67TB I2C2/UART4.',
        },
        events: pushEvent(
          state,
          makeEvent(
            'PSoC 5LP',
            'All Bench',
            movingTo5v ? 'warn' : 'ok',
            `CY8CKIT-050B J10/J11 jumpers set to ${action.voltage}.`,
            'psoc-cli -t tcp -p 10.0.0.1:5050 info'
          )
        ),
      };
    }

    case 'PSOC_SET_TRANSPORT': {
      const isDirect67tb = action.transport === 'i2c2_0x58' || action.transport === 'uart4';
      if (isDirect67tb && state.psoc.j10j11Voltage !== '3.3V') {
        const msg =
          'Blocked: Direct 67TB I2C2 (/dev/i2c-1) or UART4 (/dev/ttymxc3) requires CY8CKIT J10 & J11 set to 3.3 V first!';
        return {
          ...state,
          lastAlert: { severity: 'blocked', text: msg },
          events: pushEvent(
            state,
            makeEvent('Safety', '67TB', 'blocked', msg, '# Power down PSoC and move J10/J11 to 3.3V pins 1-2')
          ),
        };
      }
      if (action.transport === 'lpc_usb' && state.lpc.j15Target === 'PSOC_J3_TEMP') {
        const msg =
          'Blocked: Unplug temporary LPC1788 J15 -> PSoC J3 SWD jumpers before using J22 USB /dev/ttyACM0 RPC!';
        return {
          ...state,
          lastAlert: { severity: 'blocked', text: msg },
          events: pushEvent(
            state,
            makeEvent('Safety', 'LPC1788', 'blocked', msg, 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+j15reset"')
          ),
        };
      }
      const cmdMap: Record<PsocTransportMode, string> = {
        tcp_5050: 'psoc-cli -t tcp -p 10.0.0.1:5050 info',
        lpc_usb: 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+caps"',
        i2c2_0x58: 'psoc-cli -t i2c -p 1 ping  # /dev/i2c-1 I2C2 addr 0x58 (NEVER /dev/i2c-0!)',
        uart4: 'psoc-cli -t serial -p /dev/ttymxc3 ping  # 67TB UART4 3.3V',
      };
      const labelMap: Record<PsocTransportMode, string> = {
        tcp_5050: 'Method A: Host TCP 10.0.0.1:5050',
        lpc_usb: 'Method B: Via LPC1788 10.0.0.2',
        i2c2_0x58: 'Method C: 67TB I2C2 /dev/i2c-1 (0x58)',
        uart4: 'Method D: 67TB UART4 /dev/ttymxc3',
      };
      return {
        ...state,
        psoc: {
          ...state.psoc,
          transport: action.transport,
          lcdLine1: clampLcd16(`LINK:${action.transport.toUpperCase()}`),
        },
        lastAlert: { severity: 'ok', text: `PSoC 5LP transport switched to ${labelMap[action.transport]}.` },
        events: pushEvent(
          state,
          makeEvent('67TB', 'PSoC 5LP', 'ok', `Switched PSoC transport -> ${labelMap[action.transport]}`, cmdMap[action.transport])
        ),
      };
    }

    case 'PSOC_SET_USB_MODE': {
      const isRpc = action.mode === 'RPC';
      const cmd = `psoc-cli -t tcp -p 10.0.0.1:5050 usb-mode ${action.mode.toLowerCase()}`;
      return {
        ...state,
        psoc: {
          ...state.psoc,
          usbMode: action.mode,
          lcdLine1: clampLcd16(`USB:${action.mode}`),
          lcdLine2: clampLcd16(isRpc ? 'RPC ACTIVE OK' : 'HOLD SW2 1S->RPC'),
        },
        lastAlert: {
          severity: isRpc ? 'ok' : 'warn',
          text: isRpc
            ? 'PSoC USB returned to default RPC mode (/dev/ttyACM0 active).'
            : `PSoC USB switched to ${action.mode} — /dev/ttyACM0 RPC paused. Hold physical SW2 (P6[1]) 1 s to restore RPC.`,
        },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'PSoC 5LP',
            isRpc ? 'ok' : 'warn',
            `USB personality -> ${action.mode}${isRpc ? '' : ' (Hold SW2 1s to rescue)'}`,
            cmd
          )
        ),
      };
    }

    case 'PSOC_SW2_RESCUE': {
      return {
        ...state,
        psoc: {
          ...state.psoc,
          usbMode: 'RPC',
          sw2RescueCount: state.psoc.sw2RescueCount + 1,
          lcdLine1: clampLcd16('SW2 RESCUE: RPC'),
          lcdLine2: clampLcd16('04B4:F232 READY'),
        },
        lastAlert: {
          severity: 'ok',
          text: 'Physical SW2 (P6[1]) 1-second rescue executed — PSoC USB snapped cleanly back to RPC mode.',
        },
        events: pushEvent(
          state,
          makeEvent(
            'PSoC 5LP',
            'All Bench',
            'ok',
            'SW2 held >= 1 s: forced USB_MODE_RPC (04b4:f232).',
            'python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest'
          )
        ),
      };
    }

    case 'PSOC_SET_BUS_IO': {
      const cmd = `psoc-cli -t tcp -p 10.0.0.1:5050 bus-io ${action.busIo.toLowerCase()}`;
      return {
        ...state,
        psoc: {
          ...state.psoc,
          busIo: action.busIo,
          lcdLine2: clampLcd16(`${action.busIo} ${state.psoc.j10j11Voltage}`),
        },
        events: pushEvent(
          state,
          makeEvent('PSoC 5LP', 'PSoC 5LP', 'info', `Prog Bus I/O mode -> ${action.busIo}`, cmd)
        ),
      };
    }

    case 'PSOC_WRITE_LCD': {
      const l1 = clampLcd16(action.line1);
      const l2 = clampLcd16(action.line2);
      const safe1 = action.line1.replace(/"/g, "'");
      const safe2 = action.line2.replace(/"/g, "'");
      return {
        ...state,
        psoc: { ...state.psoc, lcdLine1: l1, lcdLine2: l2 },
        lastAlert: { severity: 'ok', text: `Wrote live text to CY8CKIT-050B 16×2 LCD: "${l1.trim()}"` },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'PSoC 5LP',
            'ok',
            `16×2 LCD updated: "${l1.trim()}" / "${l2.trim()}"`,
            `psoc-cli -t tcp -p 10.0.0.1:5050 lcd "${safe1}" "${safe2}"`
          )
        ),
      };
    }

    case 'PSOC_TOGGLE_LED': {
      const nextVal = !state.psoc[action.led];
      const nextLed3 = action.led === 'led3' ? nextVal : state.psoc.led3;
      const nextLed4 = action.led === 'led4' ? nextVal : state.psoc.led4;
      const mask = (nextLed3 ? 1 : 0) | (nextLed4 ? 2 : 0);
      return {
        ...state,
        psoc: { ...state.psoc, [action.led]: nextVal },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'PSoC 5LP',
            'info',
            `Toggled CY8CKIT ${action.led.toUpperCase()} -> ${nextVal ? 'ON' : 'OFF'} (mask 0x0${mask})`,
            `psoc-cli -t tcp -p 10.0.0.1:5050 led ${mask}`
          )
        ),
      };
    }

    case 'PSOC_SET_POT': {
      const maxMv = state.psoc.j10j11Voltage === '5.0V' ? 5000 : 3300;
      const mv = Math.max(0, Math.min(maxMv, Math.round(action.mv)));
      return {
        ...state,
        psoc: {
          ...state.psoc,
          potMv: mv,
          lcdLine2: clampLcd16(`DMM P6[5]:${(mv / 1000).toFixed(3)}V`),
        },
      };
    }

    case 'PSOC_SET_TARGET': {
      return {
        ...state,
        psoc: { ...state.psoc, targetAttached: action.target },
        lastAlert:
          action.target === 'LIVE_67TB_PASSIVE'
            ? {
                severity: 'warn',
                text: 'Target set to Live 67TB: UniProbe AUTO is locked out — passive SAR Scope & DelSig DMM only.',
              }
            : { severity: 'ok', text: `PSoC target clip set to ${action.target}.` },
      };
    }

    case 'PSOC_RUN_UNIPROBE': {
      if (action.mode === 'AUTO' && state.psoc.targetAttached === 'LIVE_67TB_PASSIVE') {
        const msg =
          'Blocked: NEVER run PSoC UniProbe AUTO against the live CaptionCall 67TB! Use passive DMM/Scope (P3[6]/P3[7]) or switch target to disconnected MCU.';
        return {
          ...state,
          lastAlert: { severity: 'blocked', text: msg },
          events: pushEvent(
            state,
            makeEvent('Safety', 'PSoC 5LP', 'blocked', msg, 'psoc-cli -t tcp -p 10.0.0.1:5050 dmm-v')
          ),
        };
      }
      if (action.mode === 'SENSE') {
        const res =
          state.psoc.targetAttached === 'LIVE_67TB_PASSIVE'
            ? 'PASSIVE SENSE: J5-1=GND(2mV), J5-3=RX(3.31V PU), J5-4=TX(3.32V idle)'
            : 'PASSIVE SENSE: W0/W1=3.30V PU, W2/W3=FLT, W4=GND(3mV LOCK), W5=VTREF(3312mV LOCK)';
        return {
          ...state,
          psoc: {
            ...state.psoc,
            uniprobeResult: res,
            lcdLine1: clampLcd16('UNIPROBE SENSE'),
            lcdLine2: clampLcd16('PASSIVE READ OK'),
          },
          lastAlert: { severity: 'ok', text: res },
          events: pushEvent(
            state,
            makeEvent(
              'PSoC 5LP',
              'PSoC 5LP',
              'ok',
              res,
              `psoc-cli -t tcp -p 10.0.0.1:5050 uniprobe-sense --bus ${state.psoc.busIo === 'P3_VDDD' ? 'p3' : 'sio'}`
            )
          ),
        };
      }
      const res =
        state.psoc.targetAttached === 'RINGNET_NRF52'
          ? 'SWD_ARM LOCKED: DPIDR=0x2BA01477 (nRF52832) · W0=SWCLK W1=SWDIO · W4/W5 PROT'
          : 'UART/SWD AUTO: Discovered 115200 8N1 TX=W0 RX=W1 · Crossbar g_pbus_map active';
      return {
        ...state,
        psoc: {
          ...state.psoc,
          uniprobeResult: res,
          wireRoles:
            state.psoc.targetAttached === 'RINGNET_NRF52'
              ? ['SWCLK', 'SWDIO', 'TDI', 'TDO', 'GND*', 'VTREF*']
              : ['UART_TX', 'UART_RX', 'SDA', 'SCL', 'GND*', 'VTREF*'],
          lcdLine1: clampLcd16(state.psoc.targetAttached === 'RINGNET_NRF52' ? 'AUTO: SWD_ARM' : 'AUTO: UART 115K'),
          lcdLine2: clampLcd16('W0:CLK W1:DIO'),
        },
        lastAlert: { severity: 'ok', text: res },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'PSoC 5LP',
            'ok',
            res,
            `psoc-cli -t tcp -p 10.0.0.1:5050 uniprobe-auto --bus ${state.psoc.busIo === 'P3_VDDD' ? 'p3' : 'sio'}`
          )
        ),
      };
    }

    case 'BONANZA_SET_SCREEN':
      return { ...state, bonanza: { ...state.bonanza, activeScreen: action.screen } };

    case 'BONANZA_SET_DECK_TAB':
      return { ...state, bonanza: { ...state.bonanza, activeScreen: 'BENCH_DECK', deckTab: action.tab } };

    case 'BONANZA_SET_CTRL_TAB':
      return { ...state, bonanza: { ...state.bonanza, activeScreen: 'CTRL_CENTER', ctrlTab: action.tab } };

    case 'BONANZA_EMERGENCY_MUTE': {
      return {
        ...state,
        bonanza: {
          ...state.bonanza,
          audioRoute: 'SAFE_MUTE',
          gainUnlocked: false,
          volumePct: 0,
          leds: {
            ...state.bonanza.leds,
            speaker_red: true,
            speaker_green: false,
            speaker_blue: false,
          },
        },
        lastAlert: {
          severity: 'ok',
          text: '67TB Emergency Safe Audio Mute engaged (Speaker >= 0.65 s): Ext Spk OFF, Headphone OFF, -20 dB safe gain locked.',
        },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            'ok',
            'Emergency Safe Mute triggered (121.5 dB SPL amps powered down).',
            'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio mute"'
          )
        ),
      };
    }

    case 'BONANZA_SET_AUDIO_ROUTE': {
      const safeVol = action.route === 'SAFE_MUTE' ? 0 : Math.min(state.bonanza.volumePct || 25, state.bonanza.gainUnlocked ? 100 : 40);
      const cliRoute = action.route.toLowerCase().replace('_', '-');
      return {
        ...state,
        bonanza: {
          ...state.bonanza,
          audioRoute: action.route,
          volumePct: safeVol,
          leds: {
            ...state.bonanza.leds,
            speaker_green: action.route === 'SPEAKERPHONE',
            speaker_blue: action.route === 'HANDSET' || action.route === 'BT_SCO',
            speaker_red: action.route === 'SAFE_MUTE',
          },
        },
        lastAlert: {
          severity: action.route === 'SPEAKERPHONE' && state.bonanza.gainUnlocked ? 'warn' : 'ok',
          text:
            action.route === 'SAFE_MUTE'
              ? '67TB audio routed to SAFE_MUTE.'
              : `67TB audio routed to ${action.route} (${state.bonanza.gainUnlocked ? 'Full Gain Unlocked' : '-20 dB safe cap'}).`,
        },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            action.route === 'SPEAKERPHONE' ? 'warn' : 'ok',
            `Audio route -> ${action.route} (Vol ${safeVol}%)`,
            `ssh bonanza@10.0.0.3 "sudo bonanza-hw audio ${cliRoute === 'safe-mute' ? 'mute' : cliRoute}"`
          )
        ),
      };
    }

    case 'BONANZA_TOGGLE_GAIN_UNLOCK': {
      const next = !state.bonanza.gainUnlocked;
      return {
        ...state,
        bonanza: {
          ...state.bonanza,
          gainUnlocked: next,
          leds: { ...state.bonanza.leds, warning: next },
        },
        lastAlert: {
          severity: next ? 'warn' : 'ok',
          text: next
            ? 'Caution: 67TB full amp gain unlocked (121.5 dB SPL capable). Hold Speaker >= 0.65 s anytime to mute.'
            : '67TB -20 dB safe audio cap re-engaged.',
        },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            next ? 'warn' : 'ok',
            next ? 'Full audio gain unlocked (--unlock-gain).' : 'Safe -20 dB gain ceiling restored.',
            next
              ? 'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio handset --unlock-gain"'
              : 'ssh bonanza@10.0.0.3 "sudo bonanza-hw audio mute"'
          )
        ),
      };
    }

    case 'BONANZA_TURN_DIAL': {
      if (state.bonanza.captionHoldMode) {
        const cap = state.bonanza.thermalUnlock ? 19 : 13;
        const nextLevel = Math.max(0, Math.min(cap, state.bonanza.backlightLevel + action.delta));
        return {
          ...state,
          bonanza: { ...state.bonanza, backlightLevel: nextLevel },
          events: pushEvent(
            state,
            makeEvent(
              '67TB',
              '67TB',
              'info',
              `Hold Caption + Dial -> Backlight ${nextLevel}/${cap}`,
              `ssh bonanza@10.0.0.3 "sudo bonanza-hw backlight ${nextLevel}"`
            )
          ),
        };
      }
      if (state.bonanza.hashHoldMode) {
        return {
          ...state,
          lastAlert: {
            severity: 'ok',
            text: `Hold # + Dial -> Sent X11 mouse wheel scroll ${action.delta > 0 ? 'DOWN' : 'UP'}.`,
          },
        };
      }
      const maxVol = state.bonanza.gainUnlocked ? 100 : 40;
      const nextVol = Math.max(0, Math.min(maxVol, state.bonanza.volumePct + action.delta * 5));
      return {
        ...state,
        bonanza: { ...state.bonanza, volumePct: nextVol },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            'info',
            `Rotary Dial -> Volume ${nextVol}% (cap ${maxVol}%)`,
            `ssh bonanza@10.0.0.3 "amixer set Master ${nextVol}%"`
          )
        ),
      };
    }

    case 'BONANZA_KEYPAD_PRESS': {
      let nextBuf = state.bonanza.dialBuffer;
      if (action.key === '#') {
        nextBuf = nextBuf.slice(0, -1);
      } else if (action.key === '*') {
        nextBuf = `${nextBuf}↵`;
      } else {
        nextBuf = (nextBuf + action.key).slice(-18);
      }
      return {
        ...state,
        bonanza: { ...state.bonanza, dialBuffer: nextBuf },
      };
    }

    case 'BONANZA_TOGGLE_LED': {
      const nextVal = !state.bonanza.leds[action.led];
      return {
        ...state,
        bonanza: {
          ...state.bonanza,
          leds: { ...state.bonanza.leds, [action.led]: nextVal },
        },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            'info',
            `Board LED ${action.led}_led -> ${nextVal ? 'ON' : 'OFF'}`,
            `ssh bonanza@10.0.0.3 "sudo bonanza-hw led ${action.led} ${nextVal ? 1 : 0}"`
          )
        ),
      };
    }

    case 'BONANZA_SET_BACKLIGHT': {
      const cap = state.bonanza.thermalUnlock ? 19 : 13;
      const clamped = Math.max(0, Math.min(cap, action.level));
      return {
        ...state,
        bonanza: { ...state.bonanza, backlightLevel: clamped },
      };
    }

    case 'BONANZA_TOGGLE_THERMAL_UNLOCK': {
      const next = !state.bonanza.thermalUnlock;
      return {
        ...state,
        bonanza: {
          ...state.bonanza,
          thermalUnlock: next,
          backlightLevel: next ? state.bonanza.backlightLevel : Math.min(13, state.bonanza.backlightLevel),
        },
      };
    }

    case 'BONANZA_TOGGLE_HOOK_ROUTER': {
      const next = !state.bonanza.hookRouterEnabled;
      return {
        ...state,
        bonanza: { ...state.bonanza, hookRouterEnabled: next },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            'ok',
            `Handset Hook Router (bonanza-hook-watch) -> ${next ? 'ENABLED' : 'STOPPED'}`,
            `ssh bonanza@10.0.0.3 "sudo bonanza-hook-watch ${next ? 'start' : 'stop'}"`
          )
        ),
      };
    }

    case 'BONANZA_TOGGLE_VNC': {
      const next = !state.bonanza.vncEnabled;
      return {
        ...state,
        bonanza: { ...state.bonanza, vncEnabled: next },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'Kali Host',
            'ok',
            next ? 'VNC + noVNC enabled at http://10.0.0.3:6080/vnc.html' : 'VNC + noVNC stopped to conserve 1 GB DDR3.',
            `ssh bonanza@10.0.0.3 "sudo systemctl ${next ? 'start' : 'stop'} bonanza-novnc"`
          )
        ),
      };
    }

    case 'BONANZA_TOGGLE_HOST_MOUNT': {
      const next = !state.bonanza.hostMounted;
      return {
        ...state,
        bonanza: { ...state.bonanza, hostMounted: next },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'Kali Host',
            'ok',
            next
              ? 'Mounted Host PC workspace via SSHFS at /home/bonanza/host_bench'
              : 'Unmounted /home/bonanza/host_bench cleanly.',
            `ssh bonanza@10.0.0.3 "bonanza-host-mount ${next ? 'mount' : 'umount'}"`
          )
        ),
      };
    }

    case 'BONANZA_SET_GOVERNOR': {
      return {
        ...state,
        bonanza: { ...state.bonanza, cpuGovernor: action.gov },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            'info',
            `i.MX6DL CPU governor -> ${action.gov}`,
            `ssh bonanza@10.0.0.3 "sudo cpufreq-set -g ${action.gov}"`
          )
        ),
      };
    }

    case 'BONANZA_TOGGLE_PSTN_SEIZE': {
      const next = !state.bonanza.pstnSeized;
      return {
        ...state,
        bonanza: { ...state.bonanza, pstnSeized: next },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            '67TB',
            next ? 'warn' : 'ok',
            next ? 'PSTN DAA line seized (30 s auto-release guard armed).' : 'PSTN DAA released ON-HOOK.',
            `ssh bonanza@10.0.0.3 "sudo bonanza-hw pstn ${next ? 'seize 30' : 'release'}"`
          )
        ),
      };
    }

    case 'BONANZA_TOGGLE_KEYBOARD':
      return {
        ...state,
        bonanza: { ...state.bonanza, onboardKeyboardOpen: !state.bonanza.onboardKeyboardOpen },
      };

    case 'BONANZA_TOGGLE_MODIFIER':
      return {
        ...state,
        bonanza: {
          ...state.bonanza,
          captionHoldMode: action.modifier === 'caption' ? !state.bonanza.captionHoldMode : false,
          hashHoldMode: action.modifier === 'hash' ? !state.bonanza.hashHoldMode : false,
        },
      };

    case 'LPC_TOGGLE_HTTPD': {
      const next = !state.lpc.httpdRunning;
      return {
        ...state,
        lpc: { ...state.lpc, httpdRunning: next },
        bonanza: {
          ...state.bonanza,
          leds: {
            ...state.bonanza.leds,
            green_caption: state.lpc.mirrorOnlineTo67tbLed ? next : state.bonanza.leds.green_caption,
          },
        },
        events: pushEvent(
          state,
          makeEvent(
            'LPC1788',
            '67TB',
            next ? 'ok' : 'warn',
            next
              ? 'LPC1788 httpd.elf -d started (:80) -> mirrored to 67TB green_caption_led.'
              : 'LPC1788 httpd.elf stopped -> 67TB green_caption_led OFF.',
            next
              ? 'telnet 10.0.0.2 23 # run: /mnt/sdcard/bin/httpd.elf -d'
              : 'curl -s http://10.0.0.2/api/stop'
          )
        ),
      };
    }

    case 'LPC_SET_J15_TARGET': {
      return {
        ...state,
        lpc: { ...state.lpc, j15Target: action.target },
        lastAlert:
          action.target === 'PSOC_J3_TEMP'
            ? {
                severity: 'warn',
                text: 'J15 wired to PSoC J3 SWD (Flash Mode): disconnect J15->J3 and run ringtool.elf j15reset before using J22 USB RPC.',
              }
            : { severity: 'ok', text: `LPC1788 J15 expansion header mapped to ${action.target}.` },
      };
    }

    case 'LPC_SET_RINGNET_TX_DBM': {
      const clamped = Math.max(2, Math.min(22, action.dbm));
      const overRail = state.lpc.j15Target === 'RINGNET_CN1' && clamped > 14;
      return {
        ...state,
        lpc: { ...state.lpc, ringnetTxDbm: clamped },
        lastAlert: overRail
          ? {
              severity: 'warn',
              text: `Warning: +${clamped} dBm exceeds J15-2 safe +14 dBm rail limit (risks SX1262 PA_RAMP_ERR 0x0100). Lower to <= +14 dBm or use external 3.3 V.`,
            }
          : { severity: 'ok', text: `RingNet C50 SX1262 TX set to +${clamped} dBm (J15-2 safe).` },
      };
    }

    case 'LPC_SEND_MESHTASTIC': {
      const clean = action.text.trim() || 'CQ UNITED BENCH';
      const entry = {
        time: nowStamp(),
        topic: 'bonanza/mesh/tx',
        payload: `NODE=4E5E3596 (${state.lpc.meshPreset}, +${state.lpc.ringnetTxDbm}dBm) "${clean}" -> sqlite OK`,
      };
      const cmd = `curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+meshtx+${encodeURIComponent(clean)}" && mosquitto_pub -h 10.0.0.3 -t bonanza/mesh/tx -m "${clean.replace(/"/g, "'")}"`;
      return {
        ...state,
        bonanza: {
          ...state.bonanza,
          leds: { ...state.bonanza.leds, blue_caption: true },
          mqttMessages: [entry, ...state.bonanza.mqttMessages].slice(0, 10),
        },
        lpc: {
          ...state.lpc,
          lastNshOutput: [
            `HW AES-128-CTR (AQ==) -> US915 906.875 MHz ${state.lpc.meshPreset}`,
            `TX OK: !4E5E3596 "${clean}" · 67TB MQTT logged & blue_caption_led pulsed`,
          ],
        },
        lastAlert: {
          severity: 'ok',
          text: `Meshtastic OTA transmitted via LPC1788 -> RingNet C50, logged to 67TB MQTT (:1883), and pulsed blue_caption_led.`,
        },
        events: pushEvent(
          state,
          makeEvent(action.origin, 'RingNet C50', 'ok', `Meshtastic TX + 67TB MQTT sync: "${clean}"`, cmd)
        ),
      };
    }

    case 'LPC_SET_MESH_PRESET': {
      const cliName = action.preset.toLowerCase().replace('_', '');
      return {
        ...state,
        lpc: { ...state.lpc, meshPreset: action.preset },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'RingNet C50',
            'ok',
            `Meshtastic US915 preset -> ${action.preset}`,
            `curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+mesh+${cliName}"`
          )
        ),
      };
    }

    case 'LPC_TOGGLE_REPEATER': {
      const next = !state.lpc.meshRepeater;
      return {
        ...state,
        lpc: { ...state.lpc, meshRepeater: next },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'RingNet C50',
            'info',
            `RingNet C50 Meshtastic Repeater -> ${next ? 'ON' : 'OFF'}`,
            `curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+rpt+${next ? 1 : 0}"`
          )
        ),
      };
    }

    case 'LPC_RUN_NSH': {
      const trimmed = action.cmd.trim();
      if (!trimmed) return state;
      if (trimmed.length > 78) {
        const msg = `Blocked: NSH line length is ${trimmed.length} chars (exceeds NuttX 78-char limit). Shorten command first.`;
        return {
          ...state,
          lastAlert: { severity: 'blocked', text: msg },
          events: pushEvent(state, makeEvent('Safety', 'LPC1788', 'blocked', msg, '# Keep NSH lines <= 78 chars')),
        };
      }
      let out = [`nsh> ${trimmed}`, 'OK · executed over http://10.0.0.2/api/cmd'];
      if (trimmed.includes('caps')) {
        out = [
          'PSoC /dev/ttyACM0 (04b4:f232) · FW v2.2 · UNIPROBE=YES (0x6F)',
          `VDDA=5019 mV · BUS=${state.psoc.busIo} · USB_MODE=${state.psoc.usbMode}`,
        ];
      } else if (trimmed.includes('radio info')) {
        out = [
          `RFNT v2 @ 0x20004000 · NODE=4E5E3596 · TX=+${state.lpc.ringnetTxDbm}dBm`,
          `SX1262 SF12_OK=1 · PRESET=${state.lpc.meshPreset} · RPT=${state.lpc.meshRepeater ? 'ON' : 'OFF'} · AES=0x03`,
        ];
      } else if (trimmed.includes('free')) {
        out = ['Umem: 32,537,340 total · 32,222,520 free (32 MiB SDRAM exec)'];
      } else if (trimmed.includes('j15reset')) {
        out = ['RESET_CR2 (0x400046F6)=0x01 + nRST 60ms -> PSoC unhalted cleanly'];
      }
      return {
        ...state,
        lpc: { ...state.lpc, lastNshOutput: out },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'LPC1788',
            'ok',
            `NSH executed: ${trimmed}`,
            `curl -s "http://10.0.0.2/api/cmd?c=${encodeURIComponent(trimmed)}"`
          )
        ),
      };
    }

    case 'LPC_SWEEP_RF': {
      const cmd =
        action.band === 'US915'
          ? 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+spec"'
          : 'curl -s "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+24g"';
      return {
        ...state,
        lpc: {
          ...state.lpc,
          rfSweepBand: action.band,
          rfSweepSeed: state.lpc.rfSweepSeed + 1,
        },
        events: pushEvent(
          state,
          makeEvent('67TB', 'RingNet C50', 'ok', `Live RF sweep triggered (${action.band}) -> plotted on 67TB Cairo chart`, cmd)
        ),
      };
    }

    case 'RFHUB_SET_ESP32_PORT': {
      if (action.port === 2 && action.txActive) {
        const msg =
          'Blocked: Port 2 (JFET Telescopic Whip) is STRICTLY RX-ONLY! Never route SX1262/Wi-Fi TX into the powered JFET whip.';
        return {
          ...state,
          lastAlert: { severity: 'blocked', text: msg },
          events: pushEvent(
            state,
            makeEvent('Safety', 'All Bench', 'blocked', msg, 'mosquitto_pub -h 10.0.0.3 -t bonanza/rfhub/port -m 0')
          ),
        };
      }
      return {
        ...state,
        rfHub: { ...state.rfHub, esp32Port: action.port },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'All Bench',
            'ok',
            `ESP32-D HMC241 RF Switch -> Port ${action.port}`,
            `mosquitto_pub -h 10.0.0.3 -t bonanza/rfhub/port -m ${action.port}`
          )
        ),
      };
    }

    case 'RFHUB_SET_ATTEN': {
      const clamped = Math.max(0, Math.min(31.5, Math.round(action.attenDb * 2) / 2));
      return {
        ...state,
        rfHub: { ...state.rfHub, esp32AttenDb: clamped },
        events: pushEvent(
          state,
          makeEvent(
            '67TB',
            'All Bench',
            'info',
            `PE4302 Step Attenuator -> ${clamped.toFixed(1)} dB`,
            `mosquitto_pub -h 10.0.0.3 -t bonanza/rfhub/atten -m ${clamped.toFixed(1)}`
          )
        ),
      };
    }

    case 'MACRO_UNITE_ALL': {
      return {
        ...state,
        psoc: {
          ...state.psoc,
          j10j11Voltage: '3.3V',
          usbMode: 'RPC',
          transport: 'tcp_5050',
          lcdLine1: clampLcd16('UNITED BENCH OK'),
          lcdLine2: clampLcd16('LPC+5LP+67TB .1'),
          led3: true,
        },
        lpc: {
          ...state.lpc,
          httpdRunning: true,
          ringnetTxDbm: 14,
          rfSweepSeed: state.lpc.rfSweepSeed + 1,
        },
        bonanza: {
          ...state.bonanza,
          audioRoute: 'SAFE_MUTE',
          gainUnlocked: false,
          volumePct: 0,
          hostMounted: true,
          mqttConnected: true,
          leds: {
            ...state.bonanza.leds,
            green_caption: true,
            blue_caption: true,
            speaker_red: true,
            warning: false,
          },
          mqttMessages: [
            {
              time: nowStamp(),
              topic: 'bonanza/bench/sync',
              payload: 'ALL NODES UNITED: Kali(.1) + LPC(.2) + PSoC(:5050) + 67TB(.3) + Safe Mute',
            },
            ...state.bonanza.mqttMessages,
          ].slice(0, 10),
        },
        lastAlert: {
          severity: 'ok',
          text: 'All hardware synchronized: 67TB Safe Mute verified, PSoC 3.3 V RPC (:5050) active, LPC1788 :80 mirrored, MQTT live.',
        },
        events: pushEvent(
          state,
          makeEvent(
            'Kali Host',
            'All Bench',
            'ok',
            'Executed Full Bench Unite Macro across Kali, LPC1788, PSoC 5LP, RingNet C50, and 67TB.',
            'bash ~/lpc1788_workspace/unite_bench.sh'
          )
        ),
      };
    }
  }
}

export function generateUnifiedBenchScript(): string {
  return `#!/usr/bin/env bash
# unite_bench.sh — Unite Kali HP 15-cx0058wm (10.0.0.1) + LPC1788 (10.0.0.2) + PSoC 5LP v2.2 + CaptionCall 67TB (10.0.0.3)
set -euo pipefail

WS="/home/bg9211014/lpc1788_workspace"
echo "=== 1. Verifying Host Ethernet (10.0.0.1) without breaking Wi-Fi ==="
ip -brief addr show | grep -E "10\\.0\\.0\\.1|wlan|eth|enp" || true

echo "=== 2. Enforcing 67TB Safe Mute & Checking Debian 13 (10.0.0.3) ==="
if ping -c1 -W1 10.0.0.3 >/dev/null 2>&1; then
  ssh -o ConnectTimeout=3 bonanza@10.0.0.3 "sudo bonanza-hw audio mute && uname -r" || true
else
  echo "  [INFO] 67TB (10.0.0.3) offline — use bonanza_bench.py boot-66 if booting RAM-only."
fi

echo "=== 3. Checking LPC1788 NuttX 13.1.1 (10.0.0.2) & RingNet C50 ==="
if ping -c1 -W1 10.0.0.2 >/dev/null 2>&1; then
  curl -fsS "http://10.0.0.2/api/cmd?c=ringtool.elf+caps" || true
  curl -fsS "http://10.0.0.2/api/cmd?c=ringtool.elf+radio+info" || true
else
  echo "  [INFO] LPC1788 (10.0.0.2) offline."
fi

echo "=== 4. Starting PSoC 5LP TCP Bridge (:5050) & Writing 16x2 LCD Banner ==="
if [ -x "$WS/psoc5lp_coproc/share_psoc_to_67tb.sh" ] && [ -e /dev/ttyACM0 ]; then
  setsid nohup "$WS/psoc5lp_coproc/share_psoc_to_67tb.sh" >/tmp/psoc_tcp_5050.log 2>&1 < /dev/null &
  sleep 1
  python3 "$WS/psoc5lp_coproc/psoc_cli.py" lcd "UNITED BENCH OK" "LPC+5LP+67TB .1" || true
fi

echo "=== 5. Starting Wideband SDR Hub (:8090 / :1234) ==="
if [ -x "$WS/rf_bench/start_rf_bench.sh" ]; then
  setsid nohup "$WS/rf_bench/start_rf_bench.sh" --with-psoc >/tmp/rf_bench_hub.log 2>&1 < /dev/null &
fi

echo "=== 6. Publishing United Sync Heartbeat to 67TB Mosquitto (:1883) ==="
if command -v mosquitto_pub >/dev/null 2>&1; then
  mosquitto_pub -h 10.0.0.3 -t "bonanza/bench/sync" -m "UNITED_ONLINE $(date -Iseconds)" || true
fi

echo "=== Done! Open 67TB Bench Deck, LPC1788 http://10.0.0.2, or SDR http://10.0.0.1:8090 ==="
`;
}
