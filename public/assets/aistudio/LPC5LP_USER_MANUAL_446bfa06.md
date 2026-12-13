# LPC5LP User & Operator Manual (`LPC1788 + CY8CKIT-050B PSoC 5LP v2.2 + Wi-Spy + RingNet C50 v2`)

**Applies to Workspace:** `/home/bg9211014/lpc1788_workspace`  
**Firmware & Kernel Covered:**
- **LPC1788 OEM Base Board Rev C:** Apache NuttX 13.1.1 (`nuttx/nuttx.bin`, `491,088` B) + NxWM + **`42` dynamic SD-card ELFs** (`/mnt/sdcard/bin/`)
- **CY8CKIT-050B PSoC 5LP (`CY8C5868AXI-LP035`):** Coprocessor Firmware **`v2.2`** (`psoc5lp_coproc.bin`, `48,540` B, Universal Auto-Probe `CMD_UNIPROBE 0x6F`)
- **MetaGeek Wi-Spy USB Spectrum Analyzer:** NuttX `/dev/wispy0..N` HID driver + `wispy.elf`
- **RingNet C50 REV6-T Dual-Radio + Meshtastic Node (`nRF52832` + `SX1262` + `LP8072` PIR):** Firmware **`v2`** (`ring_c50_radio.bin`, `11,348` B) & Pin-Scout (`ring_c50_scout.bin`, `3,308` B)

---

## 1. Getting Started, Navigation & System Overview

### 1.1 Boot Flow & Desktop Navigation
1. Power on the LPC1788 board. NuttX boots (`NuttX 13.1.1`), initializes `/dev/prog` (`J15`), `/dev/i2c0`, `eth0` (`10.0.0.2/24`), OHCI USB Host (`J22`), `/dev/adc0`, `/dev/dac0`, `/dev/can0`, mounts `/mnt/sdcard`, and runs `nxwm &` (`rcS`).
2. `NxWM` starts touchscreen calibration if `/mnt/sdcard/ts.cal` does not exist, then launches the fullscreen desktop **`launcher.elf`** displaying **40 app tiles** (plus `launcher.elf` itself and the NSH CLI `ringtool.elf` = **`42` dynamic ELFs** in `/mnt/sdcard/bin/`).
3. **Universal Screen & Keyboard Controls (`fbui.h`):**
   - **Exit Any App:** Tap the red **`EXIT`** button in the top-right header (`x >= 406, y <= 36` on `480×272`), or press **`q`** / **`ESC`** on a connected USB keyboard (`/dev/kbd0`).
   - **On-Screen Keyboard Modal (`fbui_kbd_modal`):** Used across apps whenever a button opens text, hex, or numeric input.
   - **Launcher Desktop (`launcher.elf`):**
     - Category tabs filter apps into **`ALL`**, **`HW`** (Hardware & Buses), **`SYS`** (System & Network), and **`FUN`** (Games, Audio & Utilities), with page navigation (`<` / `>`).
     - **`KBD`** button (top bar): Prompts for any NSH command, runs `cmd > /mnt/sdcard/.nsh.out`, and immediately opens `shell.elf` to view the output.
     - **`WEB`** cyan status badge: Appears in the top bar whenever `/mnt/sdcard/.httpd.run` exists (`httpd.elf -d` background web server active).
     - **`NXWM`** button (or `EXIT`): Closes `launcher.elf` back to the `NxWM` desktop.
   - **Touch Recalibration:** Open **`TOUCHPAD`** (`touchpad.elf`) and tap **`RECAL ON BOOT`**, which deletes `/mnt/sdcard/ts.cal`. On the next reboot, `NxWM` runs the 4-point touchscreen calibration wizard.

### 1.2 Host PC Access Endpoints (`10.0.0.2/24`, Host PC `10.0.0.1`)

| Interface | Address / Port | Purpose |
|---|---|---|
| **Telnet NSH Shell** | `telnet 10.0.0.2 23` | Remote NuttX NSH terminal, running `ringtool.elf`, `wget`, `ps`, `free`, `i2c`, etc. |
| **Web Dashboard** | `http://10.0.0.2/` (`httpd.elf`, TCP `:80`) | SD-card file manager, upload/download, remote NSH runner, live `/screen.bmp` |
| **GDB Remote Server** | `10.0.0.2:3333` (`gdbstub.elf`, TCP `:3333`) | Multi-arch hardware debugger (`Cortex-M`, `RP2040`, `RISC-V`, `CH32V`, `STM8`) |
| **SUMP Logic Analyzer** | `10.0.0.2:9999` (`logican.elf`, TCP `:9999`) | sigrok / PulseView OLS client for local 5-ch `J15` capture |
| **Direct PSoC PC USB** | `/dev/ttyACM0` (PSoC `J2` plugged into PC) | Direct PC control via `psoc5lp_coproc/psoc_cli.py`, `flashrom`, `OpenOCD`, `PulseView`, or Bus Pirate shell |

### 1.3 SD-Card Directory & File Artifact Map (`/mnt/sdcard/`)

| Path | Created / Used By | Contents |
|---|---|---|
| `/mnt/sdcard/bin/*.elf` | Launcher & NSH | All **`42`** dynamically loaded SDRAM ELFs (`446,908` B total) |
| `/mnt/sdcard/fw/` | Flashers & `PSOC LAB` | Firmware images: `psoc5lp_coproc.bin`, `ring_c50_radio.bin`, `ring_c50_scout.bin`, `ring_factory.bin`, `par_dump.bin`, plus custom ROM files |
| `/mnt/sdcard/dumps/` | `PROG LAB` (`psoc_v2_action`) | Auto-named protocol dumps: `rp2040.bin`, `stm8.bin`, `ch32v.bin`, `qspi.bin`, `spinand.bin`, `unio.bin`, `updi.bin`, `c2.bin` |
| `/mnt/sdcard/dump_swd.bin` | `PROG LAB` (Standard SWD) | Standard SWD flash dump (`J15` or PSoC) |
| `/mnt/sdcard/dump_spi25.bin` | `PROG LAB` (`SPI25`) | Standard SPI NOR flash dump |
| `/mnt/sdcard/logs/dmm.csv` | `PSOC LAB -> DMM` | Appended `uptime_ms,mode,uv,ohm_x10` |
| `/mnt/sdcard/logs/scope.csv` | `PSOC LAB -> SCOPE` | Saved `idx,ch1,ch2` ADC samples (`256`/`1024`/`4096` pts) |
| `/mnt/sdcard/logs/curve.csv` | `PSOC LAB -> CURVE` | Saved `idx,v_drv_mv,v_dut_mv,i_ua` |
| `/mnt/sdcard/logs/la16.csv` | `PSOC LAB -> DIGI` | Saved `idx,p4_d0_7,p5_a0_7` LA16 samples (`256`–`16384` pts) |
| `/mnt/sdcard/logs/can.csv` | `CAN SNIF` (`cansniff.elf`) | Appended CAN bus traffic log |
| `/mnt/sdcard/logs/prog.log` | `PROG LAB` (`save`) | Saved programmer terminal scrollback |
| `/mnt/sdcard/templog.csv` | `TEMP LOG` (`templog.elf`) | Appended `LM75A` `0x48` temperature log |
| `/mnt/sdcard/note.txt` | `EDITOR` (`editor.elf`) | Default editable note / shell script (`RUN SH`) |
| `/mnt/sdcard/ts.cal` | `NxWM` & `TOUCHPAD` | Calibration file (delete or tap `RECAL ON BOOT` to recalibrate) |
| `/mnt/sdcard/.httpd.run` / `.httpd.stop` | `httpd.elf` & `launcher.elf` | Background daemon PID/run flag and clean stop semaphore |
| `/mnt/sdcard/.nsh.out` | `launcher.elf`, `shell.elf`, `httpd.elf` | Captured stdout from quick NSH commands and `/api/cmd` |

---

## 2. Complete Touchscreen App & Feature Guide

### 2.1 `PROG LAB` (`progstudio.elf`) — Multi-Voltage Programmer & Auto-Probe

#### Views & Navigation
Top tabs switch between **`PROG`**, **`FILES`**, **`TERM`**, and **`PINS`**.
- **`LINK` Button (`[PROG]` view):** Cycles transport & voltage level:
  `LINK:J15` -> `PSOC:P3` (`VDDD`) -> `SIO:1.8V` (`P12` `1.8 V VCCD`) -> `SIO:5VT` (`P12` `3.3 V` out, `5.5 V`-tolerant) -> back to `LINK:J15`.
- **`PSOC FW` Button:** One-tap loader that switches to `LINK:J15`, `SWD -> PSOC5LP`, `SPD:SLOW`, and loads `/mnt/sdcard/fw/psoc5lp_coproc.bin`.
- **`PICK FILE` / `[FILES]` View:** Browse `/SD`, `/USB` (`/dev/sda1` / `/dev/sda` FAT32 flash drive auto-mount), `/FW`, `/BIN`, or `..` (`PG-` / `PG+`). Tapping a file loads `.bin`, `.hex` (Intel HEX), `.svf`, `.xsvf`, or `.bit` (auto-finds `0xAA995566` Xilinx sync header) into SDRAM.
- **`SET ADDR` Button:** On `I2C/MW`, cycles I²C EEPROM slave address `0x50..0x57`; otherwise opens hex modal for `SWD` target base address.
- **5 Action Buttons:** **`AUTO`** (runs PSoC `v2.2` `CMD_UNIPROBE` `OP_AUTO`), **`PROBE`**, **`FLASH`**, **`VERIFY`**, **`DUMP`**.
- **Bottom Utility Strip:** `PULSE RST` (`60 ms` `nRST`), sub-protocol cycle button, `SPD:FAST/MED/SLOW` (`4`/`16`/`48` delay loops), `TERM >>` (opens full 12-line scrollable terminal), and `KBD CMD` (run terminal command directly).

#### Supported Protocols & Sub-Modes

| Family Tab | Sub-Modes (Tap Bottom Sub-Protocol Button to Cycle) | Target / Capabilities |
|---|---|---|
| **`JTAG`** | `JTAG`, `cJTAG`, `RISCV`, `SBW` | Standard IEEE 1149.1 (IDCODE/IR-DR/SVF/XSVF/BIT), 2-wire OScan1 cJTAG, RISC-V DTM/DM, TI MSP430 Spy-Bi-Wire |
| **`SWD`** | `SRAM`, `STM32F1`, `STM32F4`, `STM32G0`, `NRF52`, `PSOC5LP`, `RP2040`, `STM8`, `CH32V` | ARM Cortex-M SRAM/Flash (`DPIDR`/`CPUID`/`FLASH`/`VERIFY`/`DUMP`), nRF52 `NVMC`, PSoC 5LP `SPC` row programming, `RP2040` SWDv2 dormant `TARGETSEL=0x01002927` SRAM + XIP dump (`64 KiB` -> `/mnt/sdcard/dumps/rp2040.bin`), `STM8` SWIM `8 KiB`, `CH32V` 1-wire SDI `16 KiB` |
| **`SPI25`** | `SPI NOR`, `QSPI 4W`, `SPINAND`, `AT89S51` | Standard 25xx SPI NOR (`JEDEC` ID/erase/write/64K dump), QSPI (`64 KiB` -> `qspi.bin`), SPI-NAND (`64 KiB` -> `spinand.bin`), AT89S51 |
| **`I2C/MW`** | `I2C` (`2/8/32/64` KB), `93Cxx`, `I2CSCAN`, `1-WIRE`, `UNI/O` | `24Cxx` I²C EEPROMs (`8`/`16`-bit addressing), Microwire `93Cxx`, Multi-V I²C `0x03..0x77` scanner, Maxim 1-Wire SearchROM, Microchip `11AAxxx` UNI/O (`2 KiB` -> `unio.bin`) |
| **`AVR/PIC`** | `AVR ISP`, `UPDI`, `PIC14`, `XMG PDI`, `AT TPI`, `dWIRE`, `PIC18`, `PIC24`, `PIC32`, `EFM8 C2`, `CC-DBG`, `NXP BDM` | Classic AVR SPI ISP, AVR UPDI (`8 KiB` -> `updi.bin`), XMEGA PDI, tinyAVR TPI, debugWIRE, PIC14/18/24/32 ICSP, SiLabs EFM8/C8051F C2 (`8 KiB` -> `c2.bin`), TI CC25xx CC-Debug, NXP HCS08/S12 BDM |
| **`UART`** | `RAW`, `STM32`, `LPC`, `P3-MV`, `ESP32`, `ARM-SWO` | Raw bidirectional UART console (`9600..115200`, `HEX`/`ASC` display toggle), STM32 ROM bootloader ISP (`BOOT0` + reset), LPC ISP, Multi-V PSoC UART (`P3`/`SIO`), ESP32, ARM SWO |

#### Universal Auto-Probe `v2.2` Workflow (`[PINS]` View & `AUTO`)
> **Caution:** `AUTO` is an active multi-protocol scan. It can clock/drive candidate wires and attempt reset-style probing; do not run it on the CaptionCall. Use the direct LPC UART2 path or the existing PSoC crossbar mapping for its known UART wires instead.

1. Connect your target's debug/serial pins to the CY8CKIT-050B 6-wire harness (**`SIO P12[4,5,6,7,2,3]`** recommended for `1.8 V–5.5 V` hot-swap, or **`P3[0..5]`** for exact-mV SAR1 passive measurement) plus common **`GND`**.
2. Tap **`AUTO`** only for targets that can tolerate the active scans (or type `auto` in `[TERM]`). PSoC `v2.2` (`uniprobe.c`):
   - Measures Hi-Z, weak pull-up, and weak pull-down stiffness/voltages across `W0..W5` at `prog_set_delay(8)` (`~150–300 kHz`).
   - Locks detected **`GND`** and **`VTREF`** lines Hi-Z in `g_pbus_prot_mask` so they are never driven.
   - Auto-selects `1.8 V VCCD` (`1.3–2.2 V` targets) or `5.5 V`-tolerant (`3.3–5.0 V` targets).
   - Scans unlocked wires for **SWD, SWDv2, JTAG, I²C, C2, SWIM, UPDI, and passive UART**, programs `g_pbus_map[6]` dynamically, switches `PROG LAB` to the detected protocol, and updates the CY8CKIT-050B 16×2 LCD.
3. Open **`[PINS]`** to see live per-wire `CLASS` (`GND`, `VTREF`, `PU`, `PD`, `FLT`, `MID`), voltage (`mV`), mapped signal role (`LOCK(HIZ)`, `CLK/SCK`, `DIO/TMS`, `TDI/MOSI`, `TDO/MISO`, `nRST`, `AUX/1W`), and live `HI`/`LO` logic states. Tap **`RST MAP`** to clear locks and restore 1:1 wire mapping.

#### Self-Flashing the CY8CKIT-050B Firmware (`J15 -> J3`)
1. Disconnect USB from PSoC `J2` (or leave USB off `J2` during SWD flash) and wire temporary jumpers: `J15-1 -> J3-3 (GND)`, `J15-6 -> J3-4 (SWCLK)`, `J15-11 -> J3-2 (SWDIO)`, `J15-14 -> J3-10 (XRES)` + power CY8CKIT-050B.
2. Open **`PROG LAB`** -> tap **`PSOC FW`** -> tap **`PROBE`** (verify `DPIDR`) -> tap **`FLASH`** -> tap **`VERIFY`**.
3. **Disconnect the temporary `J15 -> J3` wires**, then reconnect `J2 -> J22` USB (if the PSoC remained halted, run `ringtool.elf j15reset` before disconnecting or cycle power).

---

### 2.2 `PSOC LAB` (`psoclab.elf`) — 7-Tab Mixed-Signal, ROM, IC & Hacking Bench

Top tab bar: **`IC/ROM` | `DMM` | `SCOPE` | `AWG` | `CURVE` | `DIGI` | `HACK`**.

| Tab | Sub-Modes & Features | Exact Wiring & How to Operate |
|---|---|---|
| **0. `IC/ROM`** | **Digital IC Mode:** Tests **27 DIP ICs** (`74HC00, 02, 04, 08, 10, 11, 14, 20, 21, 27, 30, 32, 86, 125, 126, 74, 138, 139, 157, 164, 595` and `CD4001, 4011, 4069, 4070, 4071, 4081`).<br>**Parallel Mem Mode:** 13 chips (`27C64..27C040` read-only EPROM, `28C64/256`, `6264/62256` SRAM walk-bit test, `SST39SF040` NOR, `NAND 8-BIT`). | **DIP IC:** Insert 14/16-pin IC (`P4[0..7]=pins 1..8`, `P5[0..7]=pins 9..16`; no external power needed) -> tap **`AUTO-ID`** or **`TEST IC`**. Fail mask shows failing pin bitmask (`FAIL MASK=0xXXXX`).<br>**Parallel Memory:** `P4=D0..7`, `P5=A0..7`, `P3=A8..15`, `P1[4..5]=A16..17`, `P6[0,6]=A18..19`, `P1[6]=CE#`, `P1[7]=OE#`, `P1[2]=WE#` (`NAND CLE/ALE/RB=P5[0..2]`). Tap **`FILE`** to set `/mnt/sdcard/fw/` image name (`par_dump.bin`), then **`DUMP -> SD`**, **`VERIFY FILE`**, **`WRITE MEM`**, or 2-tap armed **`CHIP ERASE` / `ERASE`** (`NOR`/`NAND`). |
| **1. `DMM`** | 5 modes: `P0[6] SE`, `P0[7] SE`, `DIFF 6-7`, `POT P6[5]`, `OHM P0[5]` (`IDAC0` `P0[5]` -> `P0[6]`). 20-bit DelSig (`DSM-20B`) or toggleable `ADC:SAR12`. | Tap **`RNG:VDDA`** / **`2.0V`**, **`GAIN:1x..8x`**, **`VDD:AUTO/3.3V/5.0V`**, **`REL`** (zero relative offset), **`I:uu`** (`64/256/1024/2040 µA`), **`LCD:ON`** (mirrors live readings to PSoC 16×2 LCD), **`LOG DMM.CSV`** (appends `/mnt/sdcard/logs/dmm.csv`). |
| **2. `SCOPE`** | Dual 12-bit SAR (`up to 781.5 kS/s`): **`CH1`**, **`CH2`**, **`DUAL`**, **`FFT`** (256-pt magnitude spectrum + peak Hz). | Select input **`P3[6]` / `POT` / `AWG1`** (internal `BUS_SW2` loopback), ref **`VDDA` / `2.04V`**, sample divider **`DIV:0..64`**, trigger **`AUTO / RISE / FALL`** (`T-`/`T+` threshold), depth **`256PT / 1024 / 4096`**, zoom/pan **`Z-/Z+/<< />>`**, **`RUN CONT`** / **`SINGLE`**, and **`SAVE CSV`** -> `/mnt/sdcard/logs/scope.csv`. |
| **3. `AWG`** | Dual 50 kS/s HW-ISR VDAC **`CH1` (`OPAMP0 -> P0[1]`)** and **`CH2` (`OPAMP2 -> P0[0]`)** + **`IDAC0` (`P0[5]`)**. | Pick **`OFF / DC / SIN / SQR / TRI / SAW`**, frequency (`1..20000 Hz`, **`SET HZ`** keyboard modal), amplitude `0..100%`, DC offset `0..4080 mV`, range **`1.02V` / `4.08V`**, **`APPLY`** / **`ALL OFF`**, and `IDAC0` `0..2040 µA` (`-80uA/+80uA/0uA/SET IDAC0`). |
| **4. `CURVE`** | Semiconductor I-V tracer: **`DIODE/LED`**, **`RESISTOR`**, **`BJT 4-STP`**, **`CAP RC`**. | Wire `AWG1 P0[1] -> P3[7] -- Rs -- P3[6] -> DUT -> GND` (`P0[0]` drives BJT base step). Choose `Rs:100R/1K/10K`, `SWP:4.0V/1.0V`, tap **`RUN SWEEP`** and **`SAVE CSV`** -> `/mnt/sdcard/logs/curve.csv`. |
| **5. `DIGI`** | 4 sub-tabs:<br>1) **`LA16 (P4+P5)`**<br>2) **`PWM/SERVO+FRQ`**<br>3) **`62-PIN GPIO`**<br>4) **`LCD / UART`** | 1) Capture `256..16384` samples (`CH0..7` / `CH8..15`), decode `SPI`/`I2C`/`UART`, save `/mnt/sdcard/logs/la16.csv`.<br>2) 4-ch `10 µs` hardware-tick PWM on `P6[0], P6[6], P12[4], P12[5]` (`SERVO 50Hz` `1.0–2.0 ms`, `PWM 1kHz`, `PWM 10kHz`, `MID/50%`) + cycle-accurate DWT freq/duty counter on **`P2[7]`** (`MEASURE P2[7]`).<br>3) Inspect/toggle all 62 GPIOs (`STRONG`, `HIZ`, `PULLUP`); grayed/muted pins are protected (`P1[0..1]`, `P0[2,4]`, `P6[4]`, `P12[0..1]`, `P15[!5]`).<br>4) Edit/send `16×2` LCD lines + `LED3/LED4` (`P6[2..3]`) + **Logic-Level UART ONLY (`P12[6]=RX`, `P12[7]=TX`)** (`9600/38400/57600/115200` — **NOT `+/-12 V` RS-232**). RX-only polling leaves P12[7] high-impedance; P12[7] is driven only for a non-empty transmit. |
| **6. `HACK`** | 5 sub-tabs:<br>1) **`JTAGUL`**<br>2) **`GLITCH`**<br>3) **`CARD/RF`**<br>4) **`COMP/LCR`**<br>5) **`BUS/USB`** | 1) `SCAN PINS` (JTAG/SWD/UART on `P4`, `P3`, `SIO P12`) or **`AUTO+MAP`** (runs `CMD_UNIPROBE`).<br>2) 60 MHz (`16.67 ns`/step) crowbar/clock fault pulse on `P3[0]` or `P6[0]` (`TRIG: IMM / P3.3^ / P3.3v`).<br>3) ISO-7816 (`P3[0]=CLK, P3[4]=RST, P3[5]=IO`, `ISO ATR`, `SEND/EDIT APDU`), IR (`P2[7]` RX / `P3[0]` 38 kHz TX, `NEC/SIRC/RC5`), Wiegand (`P3[2..3]` 26/34-bit RX/TX).<br>4) **`AUTO COMP ID (3-PIN)`** (`TP1=P3[6], TP2=P3[7], TP3=P0[6]`) + **`LCR+BODE SWEEP`** (`P0[1]->P3[7]--Rref--P3[6]`, `CFG SWEEP`).<br>5) Bus voltage (`P3 / SIO 1.8V / SIO 5VTOL / LVTTL`), Maker Bus (`WS2812B`, `Modbus CRC`, `K-Line 5-baud 0x33`, `Chiptune 880 Hz`, `DMX512 250k`, `Retro CPU step`, `EDIT HEX`), and **2-tap armed `USB` Personality switcher** (hold PSoC **`SW2` for 1 s** to recover `RPC`). |

---

### 2.3 `RF NET` (`rfnet.elf`) — RingNet C50 Dual-Radio & Meshtastic `v2` (6 Tabs)

1. **`SPEC` Tab (Sub-GHz Spectrum + Waterfall):**
   - Live 128-bin RSSI trace + peak hold + scrolling heatmap waterfall from `SX1262`.
   - Buttons: Cycle **`BAND:US915`** (`902.2 MHz`, step `200 kHz`), **`BAND:EU868`** (`863.0 MHz`, step `100 kHz`), **`BAND:ISM433`** (`430.0 MHz`, step `100 kHz`); **`CLR PEAK`**; **`RFSW:0..3`**; **`RUN:SPEC` / `PAUSED`**.
2. **`MESH` Tab (Meshtastic OTA US915):**
   - Cycles **`PR:LONGF`** (`SF11 BW250`), **`PR:MEDF`** (`SF9`), **`PR:SHRTF`** (`SF7`), **`PR:LONGS`** (`SF12 BW125`) — all at **`906.875 MHz`**, syncword **`0x24B4`**, preamble `16`, channel hash **`0x08`**, hardware AES-128-CTR (`AQ==`).
   - Top toggles: **`RPT:ON/OFF`** (flood repeater `hop > 0`), **`BRG:ON/OFF`** (bridge Mesh/PIR telemetry into BLE mfg adv), **`AES KAT`** (runs NIST + Meshtastic CTR/Protobuf self-test -> **`AES:OK`** when `aes_ok == 0x03`), **`PIR:ON/OFF`** (`LP8072` motion alert TX).
   - Bottom actions: **`TX MSG`** (keyboard text), **`NODEINFO`** (`NODEINFO_APP` + `TELEMETRY_APP`), **`TX HELLO`**, **`LISTEN RX`**.
3. **`SUB-RX` Tab (LoRa / FSK / OOK / CAD):**
   - Cycles **`MOD:LORA` / `MOD:FSK` / `MOD:OOK` / `MOD:CAD`**, frequency (`915000` / `906875` / `868100` / `433920` kHz), `SF7..12`, `BW:125k/250k/500k`, TX power (`+14`, `+22`, `0` dBm). Keep `<= +14 dBm` if powered from `J15-2`.
   - **`TX PING`**, **`TX CUSTOM`**, **`APPLY CFG`**, **`LISTEN RX`**.
4. **`2.4G` Tab (Concurrent nRF52832 2.4 GHz Radio):**
   - Modes (**cycle bottom-left button**): **`2.4G:PASS`** (passive BLE Ch 37/38/39), **`2.4G:ACTV`** (active `SCAN_REQ` -> `SCAN_RSP` names/mfg), **`2.4G:SPEC`** (2400–2483 MHz 84-ch sweep), **`2.4G:ESB`** (Nordic ShockBurst 1M/2M), **`2.4G:2M`** (`BLE 2M` PHY).
   - Buttons: **`BCN:ON/OFF`** (`200 ms` BLE beacon), **`ESB TX`** (`LPC1788-ESB`), **`CLR PEAK`** / **`NEXT/CLR`**.
5. **`IO/SEN` Tab (SoC Telemetry, PIR, TRNG, AES & 32-Pin GPIO):**
   - Shows live `VDD` (mV), die temp, `PIR` count, `SAADC AIN0..7` (`P0.02..05`, `P0.28..31`), 16-byte HW `TRNG`, interactive `P0[0..31]` grid (amber pins are protected SX1262/XTAL lines and cannot be toggled), **`NEW HW TRNG`**, **`RUN AES KAT`**, **`MESHTASTIC`**.
6. **`LINK` Tab (SWD Transport, Unlock & Flash):**
   - Cycles **`PREF:AUTO` / `PREF:J15` / `PREF:PSOC`**, **`RECONNECT`**, **`UNLOCK AP`** (CTRL-AP mass erase if `APPROTECT` locked), **`FLASH RADIO`** (`/mnt/sdcard/fw/ring_c50_radio.bin`), and displays the 4-wire `J15 -> CN1` permanent dock pinout.

---

### 2.4 `WI-SPY` (`wispy.elf`) — USB 2.4 / 5 GHz Spectrum Analyzer

Plug any supported MetaGeek Wi-Spy (`Gen 1a/1b`, `2.4i`, `2.4x v1/v2`, `DBx v1/v2/v3`) into **`J22`** USB Host (directly or via hub -> `/dev/wispy0`):
- **Crosshair:** Drag anywhere on the spectrum plot or scrolling waterfall to read exact center frequency (`MHz`), channel number, live dBm, and packet/error counters.
- **6 Bottom Buttons:**
  1. **`Z:FULL` / `Z:CH1-6` / `Z:C6-11` / `Z:C9-13` / `TURBO`:** Zoom across 2.4 GHz Wi-Fi channel groups (`TURBO` mode available on v2 / DBx).
  2. **`OVL:WIFI` / `OVL:BLE` / `OVL:ZIGB` / `OVL:OFF`:** Toggle Wi-Fi 1/6/11, BLE advertising/data, or ZigBee channel band overlays.
  3. **`PK:ON` / `PK:OFF`:** Toggle red max-hold peak trace.
  4. **`CLR PK`:** Reset max-hold and rolling average traces.
  5. **`HOLD` / `RUN`:** Freeze/resume capture.
  6. **`RECFG`:** Close, reopen, and reinitialize `/dev/wispy0`.

---

### 2.5 Network, Debug, Bus & Remaining Utility ELFs (All 40 Tiled UI Apps)

- **`WEB DASH` (`httpd.elf`):** Starts HTTP server on `10.0.0.2:80`. Tap **`RUN IN BG`** to detach `-d` daemon mode (`/mnt/sdcard/.httpd.run`) and return to Launcher; tap **`STOP BG`** or open `/api/stop` to stop it cleanly.
- **`GDB :3333` (`gdbstub.elf`):** Multi-arch GDB RSP server on `10.0.0.2:3333`. Select **`LINK:J15 3V3` / `LINK:PSOC P3` / `LINK:SIO 1.8`** and **`ARCH:ARM-SWD` / `RP2040` / `RISCV-D` / `CH32V-1` / `STM8-SW`**, then tap **`PROBE TARGET`**, **`HALT TARGET`**, **`RESET TARGET`**, or **`DROP CLIENT`**. Supports **6 FPB hardware breakpoints**.
- **`LOGIC AN` (`logican.elf`):** Local 5-ch capture on `J15` (`/dev/prog`: `0:P2.14, 1:P1.18, 2:P2.21, 3:P0.23, 4:P0.24`), rates `MAX/500K/100K/20K`, triggers `FREE/CH0^/CH0v/CH1v/CH2v`, inline decoders `DEC:OFF/UART0/SPI/I2C`, **`Z-/Z+/<< />>`**, and simultaneous **SUMP TCP `:9999`** server.
- **`UART2 RS` (`uartmon.elf`):** `/dev/ttyS1` monitor on `J15-7/8` (`115200 8N1`). Base Board **`JP6`** (`74HC4052` `U11` `A,B,INH` pulled up to `+3V3`) must have all 3 jumpers installed (`Default for JP6`: `1-2`, `3-4`, `5-6`) to route `UART2` TX/RX to `J15-7/8` (`SIE_UART_RXD/TXD`).
- **CaptionCall 67TB UART (user-reported starting point):** The user reports prior communication through an ESP32-D HiLetgo board using CaptionCall `J5-1` as ground and `J5-4/J5-5` as communication lines. Reuse the known ESP32 direction mapping and any voltage conditioning: the J5 pin wired to ESP32 RX is phone TX; the one wired to ESP32 TX is phone RX. For LPC UART2, connect phone TX to `J15-7`, `J15-8` to phone RX, and `J5-1` to `J15-1`. Alternatively use PSoC `P12[6]` as RX and `P12[7]` as TX; the LAB UI provides `KBD TX UART` and `POLL UART RX` plus baud selection. RX polling is not a read-only restriction: explicit non-empty PSoC transmissions drive P12[7]. The J5 direction, voltage, and UART settings have not been independently verified; preserve the working ESP32 setup's settings and conditioning. Never connect phone VCC or RJ11 telephone-line wiring to GPIO.
- **`CAN SNIF` (`cansniff.elf`):** `/dev/can0` monitor with baud cycling, `OBD-II` filter/mode, `TX KBD`, `AUTO TX`, and `LOG CSV` -> `/mnt/sdcard/logs/can.csv`.
- **`FILE MGR` (`files.elf`):** Browse `/SD`, `/USB`, `/dev`, `/proc`, `/etc`, **`MNT SD` / `UMNT SD`**, **`OPEN/RUN`** ELFs, **`DEL`**, and **`MKFATFS`** *(caution: formats SD card!)*.
- **`EDITOR` (`editor.elf`):** Edit `/mnt/sdcard/note.txt` (or custom file) and execute it directly as an NSH shell script via **`RUN SH`**.
- **`NSH SHELL` (`shell.elf`):** On-screen touch terminal (`TYPE CMD`, quick buttons `ps`, `free`, `df`, `ifconfig`, `ls /dev`, `i2c bus`, `help`, `dmesg`, `UP`/`DN`/`CLR`).

| Category | App Tile (`.elf`) | What It Does |
|---|---|---|
| **HW** | **`SIG LAB`** (`siglab.elf`) | Local `/dev/adc0` FFT analyzer + `/dev/dac0` DDS waveform generator |
| **HW** | **`SENSORS`** (`sensors.elf`) | Live `LM75A` (`0x48`) temp + `MMA7455L` (`0x1D`) accel + `adc0` dashboard |
| **HW** | **`SCOPE`** (`scope.elf`) | Local `/dev/adc0` `R94 CH2` 440-pt live oscilloscope |
| **HW** | **`LEVEL`** / **`HORIZON`** (`level.elf`, `horizon.elf`) | Bubble inclinometer & aviation artificial horizon from `MMA7455L` |
| **HW** | **`I2C SCAN`** (`i2cscan.elf`) | Scans `/dev/i2c0` `0x03..0x77` grid (`0x1D, 0x48, 0x50, 0x55..0x58, 0x60`) |
| **HW** | **`PWM LEDS`** (`pwmled.elf`) | LCD backlight PWM & `PCA9532` (`0x60`) LEDs |
| **HW** | **`GPIO IO`** (`gpiotest.elf`) | Toggles `PCA9532` (`0x60`) LED22..29 and reads Base Board `SW2..SW5` |
| **HW** | **`JOYSTICK`** (`joystick.elf`) | Tests Base Board 5-way joystick (`/dev/djoy0`) |
| **HW** | **`EEPROM`** (`eeprom.elf`) | 64-byte paged hex viewer (`PAGE -/+`, `0..127`) for I²C0 `0x56` `24LC64` |
| **HW** | **`TOUCHPAD`** (`touchpad.elf`) | Touch accuracy reticle + `RECAL ON BOOT` (deletes `/mnt/sdcard/ts.cal`) |
| **SYS** | **`USB HOST`** (`usbinfo.elf`) | Shows presence of `/dev/sda`, `/dev/sda1`, `/dev/kbd0`, `/dev/mouse0`, `/dev/ttyACM0`, `/dev/wispy0` + live USB keyboard buffer |
| **SYS** | **`NET PING`** / **`NET ETH0`** (`netping.elf`, `netinfo.elf`) | `PING x3`, TCP `:80`/`:8000`/`:23` port probe (`SET IP`); `eth0` `LAN8720` link/IP/mask status |
| **SYS** | **`SYS INFO`** (`sysinfo.elf`) / **`BENCH`** (`bench.elf`) / **`COREMARK`** (`coremark.elf`) / **`MEM TEST`** (`memtest.elf`) | SDRAM heap/SD/uptime stats; SD & SDRAM read/write speed benchmark; CPU CoreMark; 32 MiB SDRAM pattern test |
| **SYS** | **`CLOCK`** / **`HEX CALC`** (`clock.elf`, `calc.elf`) | RTC clock/stopwatch; Hex/Dec/Bin programmer calculator |
| **FUN** | **`TEMP LOG`** (`templog.elf`), **`WAV PLAY`** (`playwav.elf`), **`SYNTH`** (`synth.elf`), **`CRYPTO`** (`crypto.elf`), **`PAINT`** (`paint.elf`), **`GAME LIFE`** (`life.elf`), **`TETRIS`** (`tetris.elf`), **`SNAKE`** (`snake.elf`) | `LM75A` bar chart + `/mnt/sdcard/templog.csv`; `/dev/dac0` chime & touch synth; FNV-1a/CRC-32; resistive paint; Conway's Life, Tetris & Snake |

---

## 3. Complete Terminal, CLI & Protocol Command Reference

### 3.1 NuttX NSH Terminal (`telnet 10.0.0.2 23`, `shell.elf`, or `KBD`)

> [!IMPORTANT]
> **Two NSH Quirks:**
> 1. Keep every command line **`<= 78` characters** (long commands truncate/drop in Telnet NSH).
> 2. NSH does **not** expand `*` filename wildcards — use `ls /mnt/sdcard/bin` instead of `ls *.elf`.

- **System & Diagnostics:** `help`, `ps`, `top`, `free`, `uptime`, `uname -a`, `dmesg`, `fdinfo`
- **Filesystem & Storage:** `ls [dir]`, `cd <dir>`, `pwd`, `cat <file>`, `cp <src> <dst>`, `mv <src> <dst>`, `rm <file>`, `mkdir <dir>`, `rmdir <dir>`, `hexdump <file>`, `dd if=... of=... bs=... count=...`, `df`, `du`, `truncate`, `mount -t vfat /dev/sda1 /mnt/usb`, `umount /mnt/sdcard`, `vi <file>`, `hexed <file>`, `mkfatfs <dev>` *(destructive!)*
- **Networking & Deployment:** `ifconfig`, `ifup eth0`, `ifdown eth0`, `arp`, `ping <ip>`, `nslookup <host>`, `wget -o /mnt/sdcard/<path> http://10.0.0.1:8000/<file>`, `nc <host> <port>`
- **I²C Bus Tool (`CONFIG_SYSTEM_I2CTOOL=y`):**
  - `i2c bus` — list buses
  - `i2c dev -b 0 0x03 0x77` — probe address range on `/dev/i2c0`
  - `i2c get -b 0 -a 0x58 -r 0x00` — read register
  - `i2c set -b 0 -a 0x58 -r 0x01 <val>` — write byte
- **Launching Apps & Background Services from NSH:**
  - Any ELF: `/mnt/sdcard/bin/ringtool.elf radio info`
  - Start web server in background: `/mnt/sdcard/bin/httpd.elf -d &`
  - Stop background web server: touch `/mnt/sdcard/.httpd.stop` or `wget http://10.0.0.2/api/stop`

---

### 3.2 `ringtool.elf` CLI Reference (`/mnt/sdcard/bin/ringtool.elf`)

**Syntax:** `/mnt/sdcard/bin/ringtool.elf [--j15 | --psoc] <command> [args]`  
*(Default transport is `AUTO`: probes `J15` first and only accepts `CTRL-AP IDR == 0x02880000` [nRF52]; otherwise uses CY8CKIT-050B USB/I²C/UART with auto-UniProbe.)*

| Command | Arguments & Defaults | Action & Example |
|---|---|---|
| **`caps`** | *(none)* | Query PSoC FW version, `PCAP`/`CCAP`, `UNIPROBE=YES/NO`, USB mode, `BUS_IO`, `VDDA` (`ringtool.elf caps`) |
| **`sense`** | `[sio\|p3\|cur]` (def `sio`) | Passive wire voltage/pull stiffness classification (`GND/VTREF/PU/PD/FLT/MID`) on W0..W5 |
| **`auto`** | `[sio\|p3\|cur]` (def `sio`) | Auto-detect voltage + protocol (`SWD/SWDV2/JTAG/I2C/C2/SWIM/UPDI/UART`), lock `GND/VTREF`, apply `g_pbus_map[6]` |
| **`probe`** | `[sio\|p3\|cur]` (def `sio`) | Connect SWD, print `DPIDR`, `CTRL_AP_IDR`, `APPROTECT` (`OPEN`/`LOCKED`), `FICR PART/VAR/FLASH/RAM/DEVID` |
| **`unlock`** | *(none)* | Execute nRF52 `CTRL-AP` `ERASEALL` mass-erase to unlock `APPROTECT`, then re-probe |
| **`j15reset`** | *(none)* | Unhalt and hardware-reset PSoC 5LP on `J15` (`RESET_CR2 0x400046F6 = 0x01`) + pulse `nRST` (`PROGIOC_RESET`) |
| **`dump`** | `[path] [len]` (def `/mnt/sdcard/fw/ring_factory.bin` `524288`) | Read flash/memory from target via SWD (`ringtool.elf dump /mnt/sdcard/dumps/out.bin 65536`) |
| **`flash`** | `<bin_path>` | Program & verify binary on nRF52 (`rswd_is_nrf52()` blocks non-nRF52 targets!) |
| **`scout`** | `[noflash]` | Flash `ring_c50_scout.bin` (unless `noflash`), read `0x20004000`, report `SAADC`, `VDD`, pull state & `SX1262` pinout |
| **`watch`** | `[sec]` (def `15`) | Live-poll `P0.00..31` pin state changes (`SW1/SW2/PIR/CdS/CN2`) over SWD |
| **`radio info`** | *(none)* | Print `MAGIC=RFNT`, link, `VDD`, temp, `NODE`, `SX1262` config/errors, packet counters, RX & Mesh rings |
| **`radio spec`** | `[start_khz step_khz]` (def `902200 200`) | Switch SX1262 to `SUB_SPEC`, sweep 128 bins (`25.4 MHz` @ `200 kHz` step), print Peak/Floor & ASCII sparkline |
| **`radio 24g`** | *(none)* | Switch nRF52 to `R24_24G_SPEC` (`2400–2483 MHz`, 84 bins), print Peak/Floor & sparkline |
| **`radio ble`** | `[sec \| clear]` (def `2`, max `10`) | Passive BLE Ch 37/38/39 scanner (or `clear` BLE table) |
| **`radio bleact`** | `[sec]` (def `2`, max `10`) | Active BLE scanner (`SCAN_REQ` -> `SCAN_RSP` device names & manufacturer IDs) |
| **`radio mesh`** | `[longfast\|mediumfast\|shortfast\|longslow] [node_id] [hop]` | Configure Meshtastic US915 preset (`906.875 MHz`, `SW=0x24B4`, `CH=0x08`) and switch to `SUB_MESH` |
| **`radio meshtx`** | `["<text>"]` (def `"HELLO-MESH"`, <=230 B) | Encrypt (`AES-128-CTR` `AQ==`) & transmit Meshtastic `TEXT_MESSAGE_APP` packet |
| **`radio meshinfo`** | *(none)* | Broadcast Meshtastic `NODEINFO_APP` + `TELEMETRY_APP` packets |
| **`radio meshlog`** | *(none)* | Print received/decrypted Meshtastic packets ring (`seq, from->to, RSSI, SNR, portnum, dec_ok, text`) |
| **`radio repeat`** | `<on\|off>` | Toggle `RFLAG_MESH_REPEAT` flood repeater |
| **`radio bridge`** | `<on\|off> [name]` | Toggle `RFLAG_BRIDGE \| RFLAG_BEACON` (LoRa/Mesh/PIR telemetry -> BLE mfg adv) |
| **`radio beacon`** | `<on\|off> [name]` | Toggle `RFLAG_BEACON` (`200 ms` `ADV_NONCONN_IND`) |
| **`radio cad`** | `[sf]` | Configure optional SF and run SX1262 Channel Activity Detection (`cad_hits / cad_scans`) |
| **`radio ook`** | `[freq_khz]` (def `433920`) | Capture wideband OOK/ASK pulse widths (`us`) |
| **`radio esb`** | `[ch] [0\|1\|2] [msg]` | `ch` `0..100` (def `40`), `0=ESB 1M`, `1=ESB 2M`, `2=BLE 2M RX`, optional `msg` (`<= 32` B TX) |
| **`radio aes`** | *(none)* | Run hardware ECB + Meshtastic CTR+Protobuf Known-Answer Test (`aes_ok == 0x03` = pass) |
| **`radio gpio`** | `<pin 0..31> <in\|lo\|hi\|tog\|pir\|led>` | Configure/toggle safe GPIO or assign PIR/LED pin (returns `st=-2` on `PROTECTED_PIN_MASK`) |
| **`radio tx`** | `["<msg>"]` (def `"PING-LPC1788"`, <=255 B) | Transmit raw packet on active `SUB_LORA` or `SUB_FSK` modem |
| **`radio rx`** / **`fsk`** | *(none)* | Switch SX1262 to continuous `SUB_LORA` or `SUB_FSK` RX |
| **`radio fskcfg`** | `[bps] [fdev_hz] [rxbw_hex] [sync16_hex]` | Configure `(G)FSK` modem (`50000 25000 0x0A 0xD391` defaults) |
| **`radio trng`** | *(none)* | Generate and print 16 hardware random bytes (`trng[16]`) |
| **`radio rfsw`** | `<0..3>` | Switch RF switch mode (`0..3`) |
| **`radio lora`** | `[f_khz] [sf] [bw] [cr] [pwr] [sw] [pre]` | Custom LoRa params (`bw`: `4=125k, 5=250k, 6=500k`; `cr`: `1=4/5..4=4/8`; def `915000 7 4 1 14 0x1424 8`) |

---

### 3.3 `PROG LAB` Interactive `[TERM]` Commands (`progstudio.elf`)

Open **`[TERM]`** (or tap **`KBD CMD`** in `[PROG]`).  
*Note: When mode is **`UART`**, plain text sends directly over `/dev/ttyS1` unless prefixed with `/` (e.g., `/help`, `/caps`, `/auto`).*

| Command | Usage & Behavior |
|---|---|
| **`help`** | Print short command summary |
| **`caps`** | Query PSoC `FW` version, `PCAP`, `CCAP`, USB mode, and active `BUS` |
| **`busp3`** / **`sio1v8`** / **`sio5v`** | Switch PSoC target I/O bus: `P3[0..5]` `VDDD` vs `SIO P12` `1.8 V VCCD` vs `SIO P12` `5.5 V`-tolerant |
| **`auto [p3\|sio]`** | Run `CMD_UNIPROBE` `OP_AUTO` (auto voltage + protocol + dynamic pinmap) |
| **`sense [p3\|sio]`** | Run weak pull-up/down wire sensing (`CMD_UNIPROBE` `OP_SENSE`); this is not a fully Hi-Z measurement |
| **`map`** / **`unmap`** | Print active crossbar pin map & `PROT` mask / reset crossbar to 1:1 |
| **`probe`** *(or `id`)* / **`flash`** / **`verify`** / **`dump`** | Execute current protocol's Probe / Flash / Verify / Dump action |
| **`rst`** *(or `reset`)* | Pulse `nRST` (`P0.24`) LOW for `60 ms` |
| **`boot <0\|1>`** | Set `BOOT0` (`P1.18`), enter `UARTCTRL`, and pulse `nRST` `60 ms` |
| **`halt`** / **`run`** | Halt (`DHCSR 0xA05F0003`) or resume (`0xA05F0001`) Cortex-M core over SWD |
| **`md <hex_addr> [cnt]`** | Read `1..32` 32-bit words via SWD (or bytes via `SPI25` if in `SPI25` mode) |
| **`mw <hex_addr> <hex_val>`** | Write 32-bit word via SWD |
| **`jtag <ir_hex> <bits 1..64> <tdi_hex>`** | Shift JTAG IR then DR (`<= 64` bits) and print `TDO` |
| **`spi <hex_byte...>`** | Transfer up to `16` bytes (`CS_BOTH`) and print `SPI RX` |
| **`i2c <addr_hex> <reg_hex> [len 1..16]`** | Write 1-byte register address and read `1..16` bytes |
| **`i2cscan`** / **`1wscan`** | Run PSoC multi-voltage I²C (`0x03..0x77`) or 1-Wire SearchROM scan |
| **`jtagul`** / **`norid`** / **`nandid`** | Run `CMD_JTAGULATOR`, JEDEC parallel NOR ID, or parallel NAND ID |
| **`clear`** / **`save`** | Clear terminal buffer / save terminal history to `/mnt/sdcard/logs/prog.log` |

---

### 3.4 Host PC Python CLI (`psoc5lp_coproc/psoc_cli.py`)

Use when CY8CKIT-050B **`J2`** is plugged directly into your Linux PC (`--port /dev/ttyACM0`, default).

| Command | Flags & Action |
|---|---|
| `--selftest` | Offline CRC-16 (`0x29B1`), frame builder, SWD header, & 100 B Pin-Scout struct check |
| `ping` / `caps` / `info` | Verify `P5LP` echo, firmware caps (`PCAP/CCAP/UNIPROBE`), `PANTHER_DEVICE_ID`, temp, pot `mV` |
| `ic-auto` / `i2c-scan` / `ow-scan` / `comp-id` / `nor-id` / `nand-id` | Auto-identify DIP IC, scan I²C/1-Wire, 3-pin Component ID, NOR/NAND JEDEC ID |
| `uniprobe-sense [--bus p3\|sio\|cur]` | Passive 6-wire voltage/stiffness sense (`V_hiz`, `V_pd`, `PROT`, `REC`) |
| `uniprobe-auto [--bus p3\|sio\|cur] [--no-apply] [--no-autov] [--no-nrst] [--allsig]` | Auto-discover protocol & program `g_pbus_map[6]` |
| `uniprobe-map [--set CLK DIO TDI TDO RST AUX] [--prot N]` | Query or manually override 6-wire map & lock mask |
| `uniprobe-reset` | Reset crossbar map to `0..5` and clear locks |
| `bus-io <p3\|sio1v8\|sio5v\|siolvttl>` | Switch PSoC target I/O bus voltage/port |
| `usb-mode <rpc\|serprog\|bitbang\|sump\|buspirate>` | Switch PSoC USB CDC tool personality *(hold `SW2` 1 s on PSoC to return to `rpc`!)* |
| `jtagulator <jtag\|swd\|uart> [--port-sel p4\|p3]` | Scan `P4` or `P3` for JTAG/SWD/UART pinout |
| `glitch [--delay N] [--width N]` | Arm/fire `16.67 ns`-step crowbar glitch pulse (`delay` / `width` cycles) |
| `lcr [--f0 100] [--f1 10000] [--pts 8] [--rref 1000]` | Run coherent I/Q impedance / Bode sweep |
| `swdv2 [--targetsel 0x01002927]` | Send SWDv2 JTAG->Dormant + Selection Alert + `TARGETSEL` |
| `nrf52-probe [--auto] [--bus p3\|sio]` | Probe nRF52 `DPIDR`, `CTRL-AP APPROTECT`, & `FICR` |
| `nrf52-unlock --yes [--auto] [--bus p3\|sio]` | Perform `CTRL-AP` `ERASEALL` chip mass-erase |
| `nrf52-dump --out FILE [--addr 0x0] [--len 524288] [--auto] [--bus p3\|sio]` | Dump flash/RAM to binary file on PC |
| `nrf52-flash FILE [--addr 0x0] [--no-verify] [--no-run] [--auto] [--bus p3\|sio]` | Flash `.bin` to nRF52 over PSoC SWD |
| `nrf52-scout [--bin PATH] [--no-flash] [--watch] [--auto] [--bus p3\|sio]` | Run Pin-Scout and decode `SAADC`, pull state, `SX1262` pins (`--watch` streams live `P0.xx` edges) |

---

### 3.5 CY8CKIT-050B Switchable USB CDC Personalities (`usb_cdc.c`)

Switched via `PSOC LAB -> HACK -> BUS/USB` (2-tap confirm) or `psoc_cli.py usb-mode <mode>`:

| Mode ID & Name | Compatible Tool / Protocol | Control & Exit Back to `RPC` |
|---|---|---|
| `0: USB_MODE_RPC` | Default binary RPC (`0xAA 0x55`) | Native mode used by LPC1788 (`PSOC LAB`, `PROG LAB`, `GDB`, `RF NET`, `ringtool.elf`) & `psoc_cli.py` |
| `1: USB_MODE_SERPROG` | `flashrom -p serprog:dev=/dev/ttyACM0:115200` | Emulates `PSoC5LP-UniProg` SPI NOR (`0x00..0x05`, `0x10`, `0x12..0x15`); **hold `SW2` (`P6[1]`) 1 s** to exit |
| `2: USB_MODE_BITBANG` | OpenOCD `remote_bitbang` (`JTAG` bus) | `'0'..'7'` drives `{TCK,TMS,TDI}`, `'R'` reads `'0'/'1'` (`TDO`), `'r'/'t'` sets `nRST=1`, `'s'/'u'` sets `nRST=0`, **`'Q'`** restores `USB_MODE_RPC` (or hold `SW2` 1 s) |
| `3: USB_MODE_SUMP` | sigrok / PulseView OLS (`1ALS`, `PSoC5LP-16CH`, 16 ch, 10 MHz max, 32 KiB) | Commands `0x00` reset, `0x01` arm/stream, `0x02` ID, `0x04` metadata, `0x80/0x81/0xC0` div/count/trig; **`'Q'`** or hold `SW2` 1 s restores `RPC` |
| `4: USB_MODE_BUSPIRATE` | Interactive ASCII terminal (`115200 8N1`) | Commands: `help` / `?`, `info`, `p3`, `sio1v8`, `sio5v`, `i2c`, `1w`, `spi <hex...>`, **`exit`** or **`rpc`** (plus `SW2` 1 s) |

---

### 3.6 GDB Remote Server (`:3333`) & Web HTTP API (`:80`)

#### GDB RSP (`gdbstub.elf` on `10.0.0.2:3333`)
Connect from host PC:
```bash
gdb-multiarch your_firmware.elf -ex "target remote 10.0.0.2:3333"
```
Supported `monitor` (`qRcmd`) commands inside GDB:
- `monitor reset` / `monitor reset halt` / `monitor halt` / `monitor resume` (or `go`) / `monitor info`
- Hardware breakpoints (`Z0`/`Z1` -> 6 Cortex-M FPB slots), binary memory load (`X` with `0x7D` escape unescaping), register read/write (`g`, `G`), single-step (`s`), continue (`c`), detach (`k`).

#### Web HTTP Dashboard (`httpd.elf` on `10.0.0.2:80`)
- `GET /` — HTML status page, live screenshot preview, SD file manager (`/mnt/sdcard/{fw,logs,bin}`), NSH command form, upload widget
- `GET /screen.bmp` — On-demand `480×272` 24-bit BMP capture directly from `/dev/fb0`
- `GET /dl?p=/mnt/sdcard/logs/scope.csv` — Download any SD file
- `GET /rm?p=/mnt/sdcard/...` — Delete file under `/mnt/sdcard/` (`302 Found`)
- `POST /upload?dir=/mnt/sdcard/fw&name=test.bin` — Raw body file upload (`curl --data-binary @test.bin "http://10.0.0.2/upload?dir=/mnt/sdcard/fw&name=test.bin"`)
- `GET /api/cmd?c=ps` — Run NSH command (`> /mnt/sdcard/.nsh.out`) and stream output as `text/plain`
- `GET /api/stop` — Create `/mnt/sdcard/.httpd.stop` to terminate background `-d` daemon cleanly

---

## 4. Master Error Code & Troubleshooting Reference

### 4.1 PSoC 5LP Binary RPC & Transport Errors (`psoc_proto.h`, `psoc_link.h`)

| Code / Status | Symbol | Meaning & Fix |
|---|---|---|
| `0x00` | `PSOC_OK` | Command succeeded (`response[0] == 0x00`, response cmd is `cmd \| 0x80`) |
| `0x01` | `PSOC_ERR_CRC` | Frame CRC-16/CCITT (`0x1021`) mismatch on PSoC RX. Check USB cable / I²C pullups (`4.7k`) / UART2 baud (`115200`). |
| `0x02` | `PSOC_ERR_CMD` | Unimplemented command or sub-op for the installed PSoC firmware (check `ringtool.elf caps` confirms `FW=v2.2`). |
| `0x03` | `PSOC_ERR_ARG` | Payload shorter than required or invalid parameter count/range. |
| `0x04` | `PSOC_ERR_BUSY` | Coprocessor engine busy (e.g., I²C0 slave `0x58` status `bit0 = BUSY` while previous RPC in progress). |
| `0x05` | `PSOC_ERR_HW` | Coprocessor hardware operation error. |
| `0x06` | `PSOC_ERR_TIMEOUT` | Peripheral timeout inside PSoC (check SAR/DelSig/Bus target responsiveness). |
| **I²C0 `0x58` `reg 0x00`** | `status_flags` | Bit `0` = `BUSY`, Bit `1` = `RESP_READY`; byte `1` = `err`, bytes `2..3` = `len_lo/len_hi`. |
| **`NO PSOC FOUND` / `DISCONNECTED`** | `psoc_link_connect()` | `/dev/ttyACM0`, `/dev/i2c0:0x58`, and `/dev/ttyS1` all failed `CMD_PING`. Re-plug `J2 -> J22`, disconnect temporary `J15 -> J3` wires, or hold PSoC `SW2` for 1 s to exit non-RPC USB personality; run `ringtool.elf j15reset` if `J15` halted the PSoC. |

### 4.2 `/dev/prog` (`J15`) & ARM SWD Wire-Level Codes (`prog_ioctl.h`)

| Value | Name | Meaning & Action |
|---|---|---|
| `0x01` | `PROG_SWD_OK` | Valid SWD transfer ACK (`001` LSB-first) |
| `0x02` | `PROG_SWD_WAIT` | Target busy; host retries up to 24–32 times automatically (`AP`/`MEM` wait states) |
| `0x04` | `PROG_SWD_FAULT` | SWD sticky fault in `DP_CTRL_STAT`; driver auto-writes `DP_ABORT` (`0x1E`) |
| `0x80` | `PROG_SWD_PARITY` | Read parity bit mismatch on `SWDIO` — noisy wiring, missing common `GND`, or `470 Ω` speed too fast (`SPD:SLOW`) |
| `0x07` *(ack)* | Floating high | Line stuck HIGH — no target connected, unpowered target, or swapped `SWCLK`/`SWDIO` |

### 4.3 RingNet C50 Error Codes (`ring_swd.h` & `ring_c50_fw` Mailbox)

#### Mailbox `cmd_status`, `aes_ok` & Pin Guard
| Field | Value | Meaning & Resolution |
|---|---|---|
| `cmd_status` | `0` | Success |
| `cmd_status` | `-1` | Invalid command/submode, payload length `== 0` or `> 255` (TX), or `aes_run_kat()` failed (`aes_ok != 3`) |
| `cmd_status` | `-2` | **`PROTECTED_PIN_MASK` violation** in `RCMD_GPIO_CTRL` (`pin >= 32` or attempted write to XTAL/NFC/RESET `P0.00,01,09,10,21` or SX1262 `P0.11..15,17..19,22`) |
| `aes_ok` | `0x01` / `0x02` / **`0x03`** | Bit 0 = NIST ECB KAT pass; Bit 1 = Meshtastic AES-CTR + Protobuf KAT pass; **`0x03` = all OK** |

#### Semtech `SX1262` `sx_status` & `sx_err` (Displayed in `RF NET` & `ringtool.elf radio info`)
`sx_status` (8-bit): bits `[6:4]` = Chip Mode (`2=STBY_RC, 3=STBY_XOSC, 4=FS, 5=RX, 6=TX`), bits `[3:1]` = Command Status (`2=Data Available, 3=Cmd Timeout, 4=Cmd Processing Error, 5=Fail to Exec Cmd, 6=TX Done`).  
`sx_err` (16-bit `GetDeviceErrors` flags, normal = `0x0000`):
- `bit 0 (0x0001)`: `RC64K_CALIB_ERR` | `bit 1 (0x0002)`: `RC13M_CALIB_ERR`
- `bit 2 (0x0004)`: `PLL_CALIB_ERR` | `bit 3 (0x0008)`: `ADC_CALIB_ERR`
- `bit 4 (0x0010)`: `IMG_CALIB_ERR` *(image cal mismatch -> re-issue `RCMD_LORA_CFG` / `RCMD_SPEC_CFG`)*
- `bit 5 (0x0020)`: `XOSC_START_ERR` *(32 MHz TCXO/XTAL failed to start)*
- `bit 6 (0x0040)`: `PLL_LOCK_ERR` *(frequency synth lock failure)*
- `bit 8 (0x0100)`: `PA_RAMP_ERR` *(PA overload / power brownout — drop TX power to `<= +14 dBm` if on `J15-2`!)*

#### Complete `ringtool.elf` / `rfnet.elf` Error String Table (`ring_swd.h`)
| Error Message | Cause & Fix |
|---|---|
| `J15 non-nRF52 target` / `Refusing flash: not nRF52` | Safety guard `rswd_is_nrf52()` detected a chip on `J15` whose `CTRL-AP IDR != 0x02880000` (most often CY8CKIT-050B still wired to `J15 -> J3`!). Disconnect `J15 -> J3`, run `ringtool.elf j15reset`, and wire `J15 -> CN1` or pass `--psoc`. |
| `BAD CTRL-AP 0xXXXXXXXX` | `AP[1] IDR` is not Nordic nRF52 (`0x02880000`). Check SWD wiring or target chip family. |
| `APPROTECT=LOCKED` / `AHB-AP locked` | Readback protection enabled. Run `ringtool.elf unlock` (or `RF NET -> LINK -> UNLOCK AP`) to issue `CTRL-AP ERASEALL`. |
| `No RFNT magic (XXXXXXXX)` | nRF52 SRAM `0x20004000` does not contain `0x52464E54` (`RFNT`). Flash `ring_c50_radio.bin` (`ringtool.elf flash /mnt/sdcard/fw/ring_c50_radio.bin`). |
| `MBOX cmd N timeout` | Firmware halted or locked up before updating `ack_seq` within 5 s. Run `ringtool.elf probe` / `FLASH RADIO`. |
| `DP power-up timeout` / `J15 SWD_XFER err` | SWD target unpowered, missing common `GND`, or swapped `SWCLK`/`SWDIO`. |
| `UNIPROBE FAIL` / `NO SWD (proto=N)` | Universal Probe did not recognize SWD on the SIO/P3 harness (`N`: `0=NONE, 3=JTAG, 4=I2C, 5=C2, 6=SWIM, 7=UPDI, 8=UART`). Verify target power (`BAT+`/`BAT-` or `CN1 Vcc`) and `GND`. |
| `PSoC link offline` / `/dev/prog open fail` | No PSoC USB/I²C/UART RPC connection (`--psoc`), or `/dev/prog` failed to open (`--j15`). |
| `Halt timeout` / `NVMC timeout` / `ERASEALL TMO` | Core failed to halt in `DHCSR`, flash controller timed out, or mass-erase timed out — check `VDD >= 1.8 V`. |
| `Verify @XXXXX` / `Bad size N` / `Open err PATH` | Flash verification byte mismatch at address `0xXXXXX`, empty/`>512 KiB` file, or file missing on SD card. |

### 4.4 `PROG LAB` & `PSOC LAB` UI Error Reference

| Banner / Error Message | Meaning & Fix |
|---|---|
| `SWD NO TARGET ACK` / `SWD CONNECT ERR` | Check `J15-6=SWCLK, J15-11=SWDIO, GND` (or PSoC harness) and verify target `VDD`. |
| `PSOC5 ROW N FAIL SR=XX` | PSoC 5LP `SPC` flash row error (`PROG LAB`). Power-cycle target, verify `J15-14 -> J3-10` reset wire, use `SPD:SLOW`. |
| `SPI25 NO CHIP (JEDEC FF FF FF / 00 00 00)` | No SPI NOR flash response (`CS#/SCK/MOSI/MISO` wiring or 3.3 V supply). |
| `I2C24 0xXX NO ACK` | Missing I²C pull-ups (`2.2k–4.7k`), wrong 7-bit address (`0x50..0x57`), or `P3[0..1]` vs `J15-9/10` mismatch. |
| `AVR ISP NO SYNC` | AVR did not reply `0x53` sync; check `SCK/MOSI/MISO/nRST` and try `SPD:SLOW` (required when AVR runs `<= 1 MHz` internal RC). |
| `UPDI NO SIB` | Check 1-wire UPDI connection on `P3[5]` / `SIO AUX` (or `J15-7/8` with 1k resistor between TX and RX + `JP6` closed). |
| `PIC LVP NO ID` | PIC did not enter LVP or returned `0x0000`/`0x3FFF`; verify `PGC=P2.14, PGD=P1.18, MCLR=P0.24`. |
| `STM32 ISP NO ACK` / `LPC ISP NO SYNC` / `WR CMD\|ADDR\|DATA FAIL` | Verify `JP6` jumpers (`1-2, 3-4, 5-6` closed), `UART2 TX<->RX` crossover, and `BOOT0=P1.18` / `P2.10` ISP pin state. |
| `RP2040 SWDv2 DORMANT FAIL` / `STM8 SWIM NO SYNC` / `CH32V RD ERR` / `debugWIRE NO BREAK-SYNC` | Enable `PSOC:P3` or `SIO` mode first (`PR0/1` / `CLK/1W` wired); check target reset (`nRST`) line is connected. |
| `.BIT SYNC 0xAA995566 NOT FOUND` | Invalid FPGA bitstream file (does not contain Xilinx `0xAA995566` sync word). |
| `UNIPROBE AUTO FAIL` / `AUTO: NO TARGET DETECTED` | Check common `GND` lead and resistor harness continuity; inspect `[PINS]` after `sense`. |
| `X IS READ-ONLY EPROM (USE UV ERASE)` | Attempted `WRITE MEM` on OTP/UV EPROM (`27C64..27C040`) in `PSOC LAB`. |
| `FAIL MASK=0xXXXX` | Digital IC test failed on pins matching 16-bit pin bitmask (`bit0=pin1` .. `bit15=pin16`). |
| `[SAT!]` *(red DMM readout)* | DelSig/SAR input clipped `>=` reference limit — switch `RNG:VDDA` or lower `GAIN` (`8x -> 1x`). |
| `OFFLINE` / `SCOPE ARM ERR` / `AWG CFG ERR` / `CURVE SWEEP ERR` / `LA16 CAP ERR` / `APDU ERR` | PSoC RPC connection dropped or returned `!= PSOC_OK`; check `J2 -> J22` USB cable and ensure PSoC is in `USB_MODE_RPC`. |
| `FILE ERR/TOO BIG` / `OOM LOADING` / `ERR OPEN /mnt/sdcard/...` / `MISSING /mnt/sdcard/fw/...` | SD card unmounted/full, file `> 2 MiB`, or missing `/mnt/sdcard/logs` / `/mnt/sdcard/fw` directory. |

### 4.5 GDB, HTTP, Wi-Spy, Serprog & Bus Pirate Errors

| Tool | Error Code / String | Meaning & Fix |
|---|---|---|
| **GDB (`gdbstub.elf`)** | `E01` | Target memory read (`m`/`g`) failed (not halted or invalid bus address) OR all **6** ARM FPB hardware breakpoint slots full (`Z0`/`Z1`). Clear an existing breakpoint (`z0`/`z1`) or halt target (`monitor halt`). |
| **GDB (`gdbstub.elf`)** | `E02` | Malformed `M` or `X` memory write packet / write transaction error. |
| **Web (`httpd.elf`)** | `404 Not Found` | Unknown URI or missing file in `/dl?p=...`. |
| **Web (`httpd.elf`)** | `500 FB Err` / `FB IOCTL Err` | `/dev/fb0` open or `FBIOGET_VIDEOINFO`/`FBIOGET_PLANEINFO` ioctl failed during `/screen.bmp`. |
| **Wi-Spy (`wispy.elf`)** | `ERR:<errno>` *(header)* | POSIX `errno` on `/dev/wispy0` (e.g., `2=ENOENT` unplugged, `19=ENODEV` detached, `5=EIO` USB HID transfer error — tap **`RECFG`** or reseat `J22`). `PKT` vs `ERR` in status bar counts USB read retries. |
| **Serprog (`usb_cdc.c`)** | `0x06` (`ACK`) / `0x07` (`NAK`) | `0x07` = unsupported Serprog command or `O_SPIOP` `rdlen > 512 B` / TX buffer overflow (`flashrom` split too large). |
| **Bus Pirate (`usb_cdc.c`)** | `ERR` | Unrecognized Bus Pirate shell command (type `help` or `?`; `exit` or `rpc` returns to RPC). |

---

## 5. Quick-Start Operator Recipes & Critical Safety Rules

### 5.1 Six Fast Recipes
1. **Auto-Connect an Unknown Chip (`PSoC v2.2 Universal Probe`):**
   Wire `GND` + any `<= 6` target debug/serial pins to your `P12` `SIO` resistor harness (`4× 470 Ω + 2× 220 Ω`) -> open **`PROG LAB`** -> tap `LINK:J15` until **`SIO:5VT`** or tap **`AUTO`** directly -> check **`[PINS]`** to see identified `VTREF/GND/CLK/DIO/RST` -> run **`PROBE` / `FLASH` / `DUMP`**. *(Or in NSH: `/mnt/sdcard/bin/ringtool.elf auto sio`.)*
2. **Send & Monitor Meshtastic Traffic on RingNet C50 (`RF NET` or `ringtool.elf`):**
   - Touchscreen: Open **`RF NET`** -> **`MESH`** tab -> tap **`PR:LONGF`** (or desired US915 preset) -> toggle **`RPT:ON`** to act as a flood repeater -> tap **`AES KAT`** (confirm `AES:OK`) -> tap **`TX MSG`** or **`NODEINFO`**.
   - NSH Terminal: `/mnt/sdcard/bin/ringtool.elf radio mesh longfast`, `... radio repeat on`, `... radio meshtx "CQ FIELD TEST"`, `... radio meshlog`.
3. **Dual-Band RF Sweep (`Wi-Spy` + `RingNet C50` Simultaneously):**
   Plug MetaGeek Wi-Spy (`2.4 / 5 GHz`) into `J22` hub alongside PSoC 5LP -> launch **`WI-SPY`** for 2.4 GHz waterfall; or launch **`RF NET -> 2.4G -> 2.4G:SPEC`** concurrently with Sub-GHz **`SPEC`** (`902–928 MHz`).
4. **Remote ARM/RISC-V/STM8 Debugging (`GDB :3333`):**
   Launch **`GDB :3333`** -> select `LINK` & `ARCH` -> **`PROBE TARGET`** -> from PC run `gdb-multiarch fw.elf -ex "target remote 10.0.0.2:3333"` -> `monitor reset halt`.
5. **Upload Files & Grab Live Screenshots (`WEB DASH`):**
   Open **`WEB DASH`** -> tap **`RUN IN BG`** -> from PC browser open `http://10.0.0.2/` (or `wget http://10.0.0.2/screen.bmp`).
6. **Self-Update CY8CKIT-050B Firmware (`J15 -> J3`):**
   Stage `psoc5lp_coproc.bin` in `/mnt/sdcard/fw/` -> wire `J15 -> J3` (`GND/CLK/DIO/RST`) -> **`PROG LAB -> PSOC FW -> PROBE -> FLASH -> VERIFY`** -> disconnect `J15 -> J3` -> reboot/reconnect USB `J2 -> J22`.

### 5.2 Critical Hardware Safety Rules (Do Not Violate)
1. **`P12[6..7]` Is Logic-Level UART ONLY:** There is **no** RS-232 transceiver on the CY8CKIT-050B `P12` pins — connecting `+/-12 V` RS-232 signals directly will damage the PSoC 5LP.
2. **Respect `J15-2` `+3.3 V` (`250 mA` Max):** Keep RingNet C50 Sub-GHz TX `<= +14 dBm` when powered from `J15-2`, never leave RingNet `BAT+/-` batteries connected simultaneously with `J15-2`, and **never** power an ESP32 Wi-Fi TX rail from `J15-2`.
3. **Always Disconnect Temporary `J15 -> J3` Wires:** Leave `J15` clear for RingNet C50 (`J15 -> CN1`) or other targets once PSoC flashing completes. Never flash a RingNet/nRF52 binary if `J15` is still wired to `J3` (blocked automatically by `rswd_is_nrf52()`; recover PSoC via `ringtool.elf j15reset`).
4. **Leave PSoC `P0[2]` and `P0[4]` Unconnected:** Dedicated SAR bypass capacitors on CY8CKIT-050B.
5. **Do Not Connect a Straight 10-Pin Ribbon from LPC1788 `J7` to CY8CKIT-050B Headers** — pinouts do not match 1:1.
6. **Host / Kernel Hazard Guardrails:** Never read `0x2008c110` on LPC1788 (OHCI bus fault); leave host `/dev/ttyUSB0` idle unless flashing via `lpc21isp`; never touch host USB `04b4:5682` (wireless mouse dongle); and **do not run `build_ui_sdcard_catalog.sh`**.
7. **PSoC USB Recovery:** If you switch PSoC USB away from `RPC` and lose `/dev/ttyACM0`, hold **`SW2`** (`P6[1]`) on the CY8CKIT-050B for **1 second** (or send `'Q'` / `exit`) to restore `USB_MODE_RPC`.
