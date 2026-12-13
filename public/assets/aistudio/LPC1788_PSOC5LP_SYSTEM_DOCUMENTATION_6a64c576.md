# LPC1788 + CY8CKIT-050B + Wi-Spy + RingNet C50 — Multi-Board Hardware Bench & RF System Documentation

**Workspace:** `/home/bg9211014/lpc1788_workspace`  
**Last Updated:** 2026-12-09  
**Active Hardware & Firmware Stack:**
1. **Embedded Artists LPC1788 OEM Base Board Rev C** — **Apache NuttX 13.1.1** (`nuttx/nuttx.bin`, `491,088` B, **`42` dynamic SD ELFs**)
2. **Infineon/Cypress CY8CKIT-050B (`CY8C5868AXI-LP035`)** — **PSoC 5LP Universal Coprocessor + Auto-Probe Firmware `v2.2`** (`psoc5lp_coproc.bin`, `48,540` B, `dev=0x2E123069`)
3. **MetaGeek Wi-Spy** USB HID RF Spectrum Analyzer — **NuttX Kernel `/dev/wispy0..N`** + **`wispy.elf`** (`2.4x / 2.4i / DBx / Gen1a / Gen1b`)
4. **RingNet C50 REV6-T** Dual-Radio Node (`nRF52832-QFAA` + `Semtech SX1262` [`LLCC 062`] + `LP8072` PIR) — **Simultaneous Dual-Radio + Meshtastic `v2`** (`ring_c50_radio.bin`, `11,348` B) & **Pin-Scout** (`ring_c50_scout.bin`, `3,308` B)
5. **Planned Expansion:** **ESP32-D** Wi-Fi / BLE companion module (wiring options documented in §2.1.F)

---

## 1. System Overview, Current Builds & Interconnect Topology

This workstation pairs an **LPC1788** UI/network/USB-host controller (`480×272` resistive touchscreen, 32 MiB executable SDRAM, microSD FAT32, Ethernet `10.0.0.2/24`, CAN1, `/dev/prog` on `J15`, OHCI USB Host on `J22`) with three peripheral instruments:

- **CY8CKIT-050B PSoC 5LP (`v2.2`):** Precision 20-bit DelSig DMM, Dual-SAR 781.5 kS/s oscilloscope, dual 50 kHz HW-ISR AWG, curve tracer, 16-ch LA16, Parallel EPROM/EEPROM/SRAM/NOR/NAND/IC tester, hardware hacking suite, and the **6-wire Universal Auto-Connecting Multi-Voltage Probe (`CMD_UNIPROBE` `0x6F`)** with breadboard series protection resistors.
- **MetaGeek Wi-Spy:** Direct USB HID 2.4 GHz / 5 GHz hardware spectrum analyzer + scrolling waterfall over `/dev/wispy0..N` (`wispy.elf`).
- **RingNet C50 REV6-T (`RFNT v2`):** Tethered or docked dual-radio SDR/node (`Sub-GHz SX1262` + `2.4 GHz nRF52832` running concurrently) controlled zero-interrupt over SWD RAM mailbox (`0x20004000`, `3,480` B) from **RF NET** (`rfnet.elf`) or **NSH** (`ringtool.elf`) — supporting live Sub-GHz & 2.4 GHz spectrum sweeps, LoRa, **Meshtastic OTA** (US915 `906.875 MHz`, `SW=0x24B4`, HW `AES-128-CTR`, protobuf + flood repeater), `(G)FSK`, `OOK` pulse capture, `CAD`, active/passive BLE scanning, Nordic `ESB`/`ShockBurst`, `TRNG`, `AES-128`, `SAADC`, and `LP8072` PIR counting.

### 1.1 Master Current Build Inventory (Verified 2026-12-09)

| Component / Artifact | Workspace Path (Staged SD Copy) | Binary Size | ELF Section Breakdown (`arm-none-eabi-size`) | Version / Key Capabilities |
|---|---|---:|---|---|
| **LPC1788 Kernel** | `nuttx/nuttx.bin` *(note: `sdcard_pack/fw/nuttx.bin` still holds the Dec 8 `488,040` B backup)* | **`491,088` B** | `text=487460 data=3628 bss=33504` (`93.67%` of 512 KiB Flash; `33,200` B free) | NuttX 13.1.1, NxWM, `usbhost_wispy`, `12 KiB` OHCI RAM, `/dev/prog` (`J15`), `91`-sym `g_symtab` |
| **CY8CKIT-050B PSoC 5LP** | `psoc5lp_coproc/psoc5lp_coproc.bin` (`sdcard_pack/fw/psoc5lp_coproc.bin`, `.hex` `136,569` B) | **`48,540` B** | `text=48440 data=100 bss=38560` | **FW `v2.2`**: RPC `0x01..0x6F`, **Universal Probe (`CMD_UNIPROBE` `0x6F`)**, DelSig+DualSAR+AWG+LA16+ROM |
| **RingNet C50 Dual-Radio** | `ring_c50_fw/radio/ring_c50_radio.bin` (`sdcard_pack/fw/ring_c50_radio.bin`, `.hex` `31,939` B) | **`11,348` B** | `text=11348 data=0 bss=1392` (`_ebss=0x20000570`) | **FW `v2`** (`RFNT` mailbox `0x20004000`, `3,480` B): Concurrent Sub-GHz SX1262 + Meshtastic + 2.4 GHz nRF52 |
| **RingNet C50 Pin-Scout** | `ring_c50_fw/scout/ring_c50_scout.bin` (`sdcard_pack/fw/ring_c50_scout.bin`, `.hex` `9,320` B) | **`3,308` B** | `text=3308 data=0 bss=4` | SRAM board probe (`0x20004000`): discovers SX1262/LLCC SPI+DIO/NRESET/RFSW & `SAADC` pins |
| **SD-Card ELF Suite** | `sdcard_pack/bin/*.elf` (**`42` ELFs**) | **`446,908` B** (`436.4 KiB`) | Relocatable `arm-none-eabi-ld -r` ELFs (`0` missing symbols vs `91`-sym `g_symtab`) | `launcher.elf` + `40` tiled UI apps (`RF NET`, `WI-SPY`, `PROG LAB`, `PSOC LAB`, etc.) + `ringtool.elf` CLI |

### 1.2 Full Bench Interconnect Diagram

```mermaid
flowchart LR
    PC["Host PC Linux\n10.0.0.1 and ttyUSB0"] -->|"Ethernet HTTP :80 / Telnet :23 / GDB :3333"| ETH["LPC1788 Ethernet MAC\n10.0.0.2/24 MAC 00:e0:de:ad:be:ef"]
    PC -->|"UART0 ISP 57600 lpc21isp\n115200 NSH Console"| LPC_UART0["LPC1788 UART0 /dev/ttyUSB0"]

    subgraph LPC["LPC1788 OEM Base Board Rev C - NuttX 13.1.1"]
        ETH --> KERNEL["NuttX Kernel\n512K Flash / 64K SRAM / 32M SDRAM\n91 Exported Symbols g_symtab"]
        LPC_UART0 --> KERNEL
        KERNEL --> LCD["4.3-in 480x272 RGB565 LCD\n+ ADS7843E Light-Tap Touch"]
        KERNEL --> SD["SD Card FAT32 /mnt/sdcard\n42 Dynamic ELFs + FW + Dumps"]
        KERNEL --> OHCI["OHCI USB Host J22\n12 KiB Bank1 + CDC-ACM + Wi-Spy HID"]
        KERNEL --> J15["J15 2x7 Expansion Header\n/dev/prog + I2C0 + UART2 + 3.3V"]
    end

    OHCI -->|"USB Direct or Hub\nCDC-ACM /dev/ttyACM0 04B4:F232"| PSOC_USB["CY8CKIT-050B USBFS J2 P15[6..7]"]
    OHCI -->|"USB Direct or Hub\nHID /dev/wispy0"| WISPY["MetaGeek Wi-Spy\n2.4x / 2.4i / DBx / Gen1"]

    J15 -->|"Option A Permanent Non-Soldered Dock\nJ15-1,2,6,11 to CN1"| RING["RingNet C50 REV6-T\nnRF52832 + SX1262 + LP8072 PIR"]
    J15 -.->|"Temporary Self-Flash Only\nJ15 -> J3 SWD then unplug"| PSOC_SWD["PSoC J3 SWD + RESET_CR2 j15reset"]
    J15 -.->|"Backup I2C0 0x58 J15-9/10\nor Planned ESP32-D UART2 J15-7/8"| EXP["CY8CKIT P12[0..1] or ESP32-D"]

    subgraph PSOC["CY8CKIT-050B PSoC 5LP - Bare-Metal FW v2.2 @ 60 MHz"]
        PSOC_USB --> DISPATCH["Binary RPC 0xAA 0x55 + CRC16\nCmds 0x01..0x6F + USB Mode Switch"]
        PSOC_SWD --> DISPATCH
        DISPATCH --> UNI["v2.2 6-Wire Universal Auto-Probe\nSIO P12[4..7,2..3] or ADC P3[0..5]\n4x 470R + 2x 220R Series Harness"]
        DISPATCH --> PAR["Parallel ROM / IC Tester / LA16\nP4[0..7] Data, P5+P3+P1+P6 A0..A19"]
        DISPATCH --> ANA["Analog Bench\nDual SAR 781.5kS/s, 20b DelSig,\n50kHz AWG, IDAC, Comp-ID TP1..TP3"]
    end

    UNI -->|"Option B Bridge Mode -> CN1\nOR Auto-Sense Any External Target"| TGT["RingNet C50 or External MCUs\nSWD / SWDv2 / JTAG / I2C / C2 / SWIM / UPDI / UART"]
    PAR --> CHIPS["27C / 28C / 62xx / NOR / NAND and 74xx/40xx ICs"]
    ANA --> DUT["Mixed-Signal DUTs, Components, Servos, Maker Bus"]
```

---

## 2. Wiring & Connection Playbook ("How to Connect Everything")

### 2.1 Connecting Bench Components to Each Other

#### A. Host PC <-> LPC1788 OEM Base Board
- **Ethernet:** Static IP `10.0.0.2/24` on `eth0` (Host PC `10.0.0.1`, gateway `10.0.0.1`, netmask `255.255.255.0`, MAC `00:e0:de:ad:be:ef`). Runs Telnet NSH (`:23`), optional HTTP file/screenshot dashboard (`httpd.elf` on `:80`), and GDB RSP (`gdbstub.elf` on `:3333`).
- **UART0 / ISP (`/dev/ttyUSB0` on Host PC):** FTDI serial console at `115200 8N1` during normal boot, and `57600 8N1` (`12000` kHz crystal) for `lpc21isp` flashing. Keep `/dev/ttyUSB0` idle/closed on the PC except when actively running `lpc21isp`.

#### B. LPC1788 <-> CY8CKIT-050B PSoC 5LP
1. **Normal Operation (USB RPC Link):**
   - Connect CY8CKIT-050B **`J2`** (Target PSoC `USBFS`, `P15[6]=DP`, `P15[7]=DM`, VID:PID `04b4:f232`) to LPC1788 **`J22`** USB Host (directly or via a USB hub).
   - NuttX enumerates `/dev/ttyACM0` automatically with zero-delay multi-packet RX (~420+ KB/s).
   - **Optional Backup I²C0 RPC:** Wire LPC1788 `J15-9 (SCL)` -> `P12[0]`, `J15-10 (SDA)` -> `P12[1]`, and `J15-1 (GND)` -> PSoC `VSSD` (I²C slave address **`0x58`**, moved from `0x55` to avoid colliding with Base Board EEPROMs).
2. **Temporary PSoC 5LP Self-Flashing (`J15 -> J3` — Disconnect After Use!):**
   - Wire `J15-1 (GND)` -> `J3-3`, `J15-6 (SWCLK)` -> `J3-4`, `J15-11 (SWDIO)` -> `J3-2`, and `J15-14 (nRST)` -> `J3-10 (XRES)`.
   - Power CY8CKIT-050B, open **PROG LAB -> SWD -> PSOC5LP -> FILES -> `/mnt/sdcard/fw/psoc5lp_coproc.bin` -> `LINK:J15` -> PROBE -> FLASH -> VERIFY**.
   - **Important:** Disconnect the `J15 -> J3` wires afterward before plugging in `J2 -> J22` USB or docking another SWD target on `J15`. If `J15` ever halts the PSoC and drops `/dev/ttyACM0`, run `ringtool.elf j15reset` (which detects `PANTHER_DEVICE_ID = 0x2E123069`, clears `DHCSR`/`DEMCR`, and writes `0x01` to Cypress `RESET_CR2` `0x400046F6` for a clean hardware `SRES` + `/dev/ttyACM0` re-enumeration).

#### C. LPC1788 <-> MetaGeek Wi-Spy (`J22` USB Host)
- Plug the MetaGeek Wi-Spy directly into LPC1788 **`J22`**, OR plug both the Wi-Spy and CY8CKIT-050B `J2` into a USB hub on `J22`.
- NuttX `usbhost_wispy.c` (`CONFIG_USBHOST_WISPY=y`) automatically binds and creates `/dev/wispy0` (up to `16` devices), read live by **WI-SPY** (`wispy.elf`).
- **Supported Wi-Spy Models (`nuttx/include/nuttx/usb/wispy.h`):**

| VID:PID | Model Constant | Hardware Generation |
|---|---|---|
| `04b4:0bad` | `WISPY_MODEL_GEN1A` | Wi-Spy Gen 1a (original Cypress, 83 bins @ 1 MHz) |
| `1781:083e` | `WISPY_MODEL_GEN1B` | Wi-Spy Gen 1b (Low-Speed HID) |
| `1781:083f` | `WISPY_MODEL_24X_V1` | Wi-Spy 2.4x v1 (`C8051` + `CC2500`, 256 bins / ~328 kHz) |
| `1dd5:2400` | `WISPY_MODEL_24I` | Wi-Spy 2.4i |
| `1dd5:2410` | `WISPY_MODEL_24X_V2` | Wi-Spy 2.4x v2 |
| `1dd5:5000` / `5001` / `5002` | `WISPY_MODEL_DBX_V1..V3` | Wi-Spy DBx v1 / v2 / v3 (dual-band 2.4 + 5 GHz) |

#### D. LPC1788 <-> RingNet C50 REV6-T — Option A: Permanent Non-Soldered `J15` Dock (Recommended)
Connecting RingNet C50 directly to `J15` frees up your entire CY8CKIT-050B Universal Probe for other targets while giving `RF NET` (`rfnet.elf`) and `ringtool.elf` low-latency SWD mailbox access.

1. **Before plugging in:**
   - Remove batteries from RingNet C50 (`BAT+` / `BAT-` disconnected).
   - Remove any temporary `J15 -> J3` PSoC SWD flash wires.
2. **4-Wire Hookup (can use a keyed `2×7` female DuPont plug on `J15` with zero soldering):**

| LPC1788 `J15` Pin | LPC Signal | RingNet C50 `CN1` Pin | Notes |
|---|---|---|---|
| **`J15-1`** | `GND` | **`Gnd`** | Common ground reference |
| **`J15-2`** | `+3.3 V` (`250 mA` max) | **`Vcc`** | Powers `nRF52832` + `SX1262` (`3.3 V`, keeps UART `CN2` at `3.3 V` TTL) |
| **`J15-6`** | `P2.14` (`SWCLK`, 470 Ω) | **`Swclk`** | Direct `/dev/prog` SWD clock |
| **`J15-11`** | `P1.18` (`SWDIO`, 470 Ω) | **`Swdio`** | Direct `/dev/prog` bidirectional SWD data |

3. **Power & Safety Limits:** Keep Sub-GHz SX1262 TX power `<= +14 dBm` when powered from `J15-2` (`250 mA` limit). To run full `+22 dBm` TX bursts, leave `J15-2` unconnected and power `BAT+` / `BAT-` from an external `3.0–5.0 V` supply while keeping `J15-1` -> `Gnd`.
4. **Software Selection:** `RF NET` defaults to `PREF:AUTO` (`ringtool.elf` default), which tries `J15` first and verifies **`CTRL-AP IDR = 0x02880000`** (`rswd_is_nrf52()`) so non-nRF52 chips cannot be touched by accident; or force `--j15` / `PREF:J15`.

#### E. CY8CKIT-050B <-> RingNet C50 REV6-T — Option B: Universal Probe Bridge (Current Active Setup)
Use this when RingNet C50 is bridged through the PSoC 5LP (`USB -> /dev/ttyACM0 -> SIO P12 -> CN1`):
- **Power & Ground:** `P6 V5.0` -> RingNet `BAT+`; `P6 VSSD` -> RingNet `BAT-`; `P9 VSSD` (or harness `GND`) -> RingNet `CN1 Gnd`.
- **Target Signals:** Connect RingNet `CN1 Vcc`, `CN1 Swclk`, and `CN1 Swdio` to **any 3 wires** of the SIO breadboard resistor harness (`P12[4..7,2..3]`, see §2.2.A) in any order.
- Run `ringtool.elf auto sio` (or `RF NET` -> `PREF:PSOC` -> `RECONNECT`), which senses `~2.5–3.3 V`, locks `VTREF`/`GND` Hi-Z, discovers SWD `DPIDR=0x2BA01477`, and sets `g_pbus_map[6]` dynamically.

#### F. Planned Expansion — Connecting an ESP32-D
When integrating the **ESP32-D** later, use any of these four clean hookup paths:
1. **LPC1788 UART2 Bridge (`J15-7/8`, Recommended for AT/PPP/Wi-Fi Co-Proc):**
   - `J15-8 (P0.10 UART2 TX)` -> ESP32 `RX` (3.3 V TTL)
   - `J15-7 (P0.11 UART2 RX)` <- ESP32 `TX` (3.3 V TTL)
   - `J15-1 (GND)` <-> ESP32 `GND`
   - **Power Warning:** **NEVER power an ESP32-D from `J15-2` (`+3.3 V`, `250 mA` max)** — ESP32 Wi-Fi TX calibration spikes reach `350–500 mA` and will brown out the LPC1788 rail. Feed the ESP32-D from its own USB or external `>= 500 mA` `3.3 V` / `5 V` regulator sharing `GND` (`J15-1`), and verify Base Board `JP6` jumper state so UART2 TTL is not conflicted by RS-422/RS-485 (`U11P`).
2. **USB Host Hub (`J22`):** Plug an ESP32-D dev board's USB-UART adapter into a USB hub on `J22` (sharing hub bandwidth with PSoC 5LP and/or Wi-Spy).
3. **I²C0 Slave/Master (`J15-9/10`):** Wire ESP32 `SCL/SDA` + `GND` to `J15-9 (P0.28)` / `J15-10 (P0.27)` and choose a free 7-bit address outside `{0x1D, 0x48, 0x50, 0x55..0x58, 0x60}`.
4. **Direct ESP32-D <-> RingNet C50 `CN2` Serial Bridge (Dedicated Meshtastic Companion):** Wire ESP32 `TX/RX/GND` to RingNet C50 `CN2` (`RX/TX/GND`). Power RingNet `CN1 Vcc` at `3.3 V` so `CN2` UART runs at `3.3 V` CMOS (if battery-powered via `BAT+/-`, RingNet regulates `VDD` to **`2.5 V`**, requiring logic-level tolerance check).

---

### 2.2 Connecting External Chips, Boards & Test Targets ("Connecting to Other Things")

#### A. CY8CKIT-050B `v2.2` 6-Wire Universal Auto-Probe (`CMD_UNIPROBE` `0x6F`)
Firmware `v2.2` (`psoc5lp_coproc/uniprobe.c`) can help discover compatible debug/serial pinouts in **any permutation** (plus common `GND`). `SENSE` uses weak pull-ups/downs; `AUTO` continues into active protocol scans, may clock/drive candidate wires, and can attempt reset-style probing. Do not run `AUTO` against a live phone or other target that cannot tolerate those signals. For a known UART pair, use the direct LPC UART2 path or the existing PSoC crossbar mapping instead.

- **Two Selectable Probe Ports:**

| Probe Port | Mode Flag | Physical PSoC Pins (`W0..W5`) | Voltage & Sensing Advantage | When to Use |
|---|---|---|---|---|
| **Primary SIO Port** *(Recommended)* | `UNIPROBE_BUS_SIO` (`BUS_IO_SIO_1V8` / `5VTOL` / `LVTTL`) | `W0=P12[4]`, `W1=P12[5]`, `W2=P12[6]`, `W3=P12[7]`, `W4=P12[2]`, `W5=P12[3]` | Programmable SIO differential comparators (`0.90 / 1.32 / 1.65 / 1.80 V`); auto-selects `1.8 V VCCD` drive or `3.3 V` / `5.5 V`-tolerant hot-swap; **preserves `P12[0..1]` for I²C0 `0x58`** | Default for all targets (`1.8 V–5.5 V`), hot-plugging, or level-mismatched boards |
| **Alternate ADC Port** | `UNIPROBE_BUS_P3` (`BUS_IO_P3_VDDD`) | `W0..W5 = P3[0..5]` | True passive **SAR1 exact-mV measurement** at `VDDD` (`3.3 V` USB / `5 V` ext) with Hi-Z / PU / PD stiffness test | When exact millivolt readings (`v_hiz` / `v_pd` in mV) or `5 V` AVR ISP/HV/UPDI (`VDDD=5V`) are needed |

- **Center Breadboard Series Protection Harness:**
  Route `W0..W5` across the CY8CKIT-050B onboard breadboard through inline current-limiting resistors between PSoC headers (`P12[4..7,2..3]` or `P3[0..5]`) and your external flying target leads:
  - **`4× 470 Ω`** (color bands: **yellow – violet – brown – gold**) + **`2× 220 Ω`** (color bands: **red – red – brown – gold**) + a **dedicated direct common `GND` lead** (`VSSD`).
  - `uniprobe.c` automatically runs discovery at `prog_set_delay(8u)` (`~150–300 kHz`), which maintains clean square edges across `220–470 Ω` protection while preventing contention damage if `VTREF` or `GND` is touched first.
- **How Auto-Discovery Works (`sense` -> `auto`):**
  1. **Passive Classification:** Classifies each wire `W0..W5` as `GND`, `VTREF`, `PU` (pulled-up: `SWDIO`/`TMS`/`nRST`/`SDA`/`SCL`/`SWIM`/`UPDI`/`TX`), `PD` (pulled-down: `SWCLK`/`TCK`), `FLOAT`, or `MID`.
  2. **Protection Masking:** Any detected `GND` or `VTREF` wires are locked Hi-Z in `g_pbus_prot_mask` so firmware never drives them. (Pass `UNIPROBE_FLG_ALLSIG` during `AUTO` to allow stiff-high pulled lines behind the `470 Ω` harness to be tested as signals.)
  3. **9-Protocol Permutation Scan & Dynamic Crossbar (`g_pbus_map[6]`):** Scans remaining wires across **ARM SWD** (normal + connect-under-reset), **SWDv2** (`RP2040` `TARGETSEL`), **JTAG** (incl. `BYPASS` TDI), **I²C** (`0x08..0x77` bus ACK scan), **SiLabs C2**, **STM8 SWIM**, **AVR UPDI** (`115200 8E2`), and **passive UART** auto-baud, then locks `g_pbus_map[6]` and reports the active map on `progstudio.elf`, `ringtool.elf`, and the `16×2` PSoC LCD.

#### B. Complete LPC1788 `J15` (`2×7` 0.1" Serial Expansion Connector) Pinout
Verified against EA OEM Base Board Rev C schematic (`470 Ω` series resistors `R96..R108` on all I/O lines):

| `J15` Pin | Schematic Net & Resistor | LPC1788 GPIO / Alt Function | Software Role (`/dev/prog` / Kernel) |
|---:|---|---|---|
| **1** | `GND` | Ground | Common `GND` |
| **2** | `+3V3` (`L3` ferrite) | `+3.3 V` supply | **Max `250 mA` total** for external targets |
| **3** | `GPIO29_SPI-SCK` (`R96 470Ω`) | `P0.15` (`SSP0_SCK`) | Shared with Touchscreen `ADS7843E` — avoid driving externally while LCD touch active |
| **4** | `GPIO32_SPI-MOSI` (`R97 470Ω`) | `P0.18` (`SSP0_MOSI`) | Shared with Touchscreen `ADS7843E` |
| **5** | `GPIO31_SPI-MISO` (`R98 470Ω`) | `P0.17` (`SSP0_MISO`) | Shared with Touchscreen `ADS7843E` |
| **6** | `GPIO69` / `SPI-SSEL` (`R99 470Ω`) | **`P2.14`** | `/dev/prog` `CLK`: **`SWCLK`**, `TCK`, `SCK`, `PGC`, `SK`, LA bit 0 |
| **7** | `SIE_UART_RXD` (`R100 470Ω`) | **`P0.11`** (`UART2 RX`) | `/dev/ttyS1` RX (3.3 V TTL); note Base Board `JP6` muxing |
| **8** | `SIE_UART_TXD` (`R101 470Ω`) | **`P0.10`** (`UART2 TX`) | `/dev/ttyS1` TX (3.3 V TTL; bridge TX->1K->RX for local UPDI) |
| **9** | `I2C-SCL` (`R102 470Ω`) | **`P0.28`** (`I2C0 SCL`) | `/dev/i2c0` SCL (`0x50..0x60`, PSoC backup slave `0x58`) |
| **10** | `I2C-SDA` (`R103 470Ω`) | **`P0.27`** (`I2C0 SDA`) | `/dev/i2c0` SDA |
| **11** | `GPIO42_USB1-UPLED` (`R105 470Ω`) | **`P1.18`** | `/dev/prog` `TMS`: **`SWDIO`**, `TMS`, `CS#`, `PGD`, `BOOT0`, LA bit 1 |
| **12** | `GPIO72` (`R106 470Ω`) | **`P2.21`** | `/dev/prog` `TDI`: **`TDI`**, `MOSI`, `DI`, LA bit 2 |
| **13** | `GPIO37_AIN0` (`R107 470Ω`) | **`P0.23`** (`AD0.0`) | `/dev/prog` `TDO`: **`TDO`**, `MISO`, `DO`, `AD0.0` (restored on `OFF`), LA bit 3 |
| **14** | `GPIO38_AIN1` (`R108 470Ω`) | **`P0.24`** (`AD0.1`) | `/dev/prog` `RST`: **`nRST`/`nMCLR`** open-drain + PU (`AD0.1` on `OFF`), LA bit 4 |

#### C. CY8CKIT-050B Mixed-Signal Bench, Parallel ROM/IC, LA16 & Hacking Header Map

| Function Group | PSoC 5LP Pins / Port | Hardware Role & External Target Wiring |
|---|---|---|
| **USBFS CDC-ACM (`J2`)** | `P15[6]` (`DP`), `P15[7]` (`DM`) | Full-speed USB CDC (`04b4:f232`), 64 B EP2 IN / EP3 OUT, EP1 IN INT (`J22` Host or PC) |
| **Onboard SWD (`J3`)** | `J3`: `2=SWDIO, 3=GND, 4=SWCLK, 10=XRES` | Self-flash from LPC1788 `J15` (`PROG LAB -> SWD -> PSOC5LP`); disconnect when done |
| **I²C0 Slave Backup** | `P12[0]` (`SCL`), `P12[1]` (`SDA`) | Fixed-function I²C slave @ **`0x58`** (`400 kHz`, wired to `J15-9/10`) |
| **Universal Probe — Primary SIO** | `P12[4,5,6,7,2,3]` (`W0..W5`) | Default mapped: `CLK, TMS/DIO, TDI, TDO, nRST, 1W`; **Universal Probe remaps dynamically** |
| **Universal Probe — Alternate P3** | `P3[0..5]` (`W0..W5`) | `@VDDD` (`3.3 V` USB / `5 V` ext) + exact mV SAR1 measurement |
| **Parallel ROM / IC / LA16** | `P4[0..7]=D0..7/LA0..7`, `P5[0..7]=A0..7/LA8..15`, `P3[0..7]=A8..15`, `P1[4..5]=A16..17`, `P6[0,6]=A18..19` | `27C64..27C040`, `28C64/256`, `6264/62256`, JEDEC NOR (`SST39SF040`), 8-bit NAND, 27 DIP ICs, 16-ch LA (`16,384` pts) |
| **Analog Bench (`DSM`+`SAR`+`DAC`)** | `P0[1]=AWG1` (`OPAMP0`), `P0[0]=AWG2` (`OPAMP2`), `P0[5]=IDAC0`, `P0[6..7]=DMM (+/-)`, `P3[6..7]=Scope CH1/CH2`, `P6[5]=Pot` | **NEVER connect anything to `P0[2]` & `P0[4]`** (CY8CKIT-050B external SAR bypass capacitors) |
| **3-Pin Component ID** | `TP1=P3[6]`, `TP2=P3[7]`, `TP3=P0[6]` | True 6-permutation NMOS/PMOS/NPN/PNP/Diode/LED/R/C test (2-pin legacy `P0[5]`/`P4[0]` fallback) |
| **PWM/Servo, Freq & Hacking** | `P6[0],P6[6],P12[4],P12[5]=PWM0..3`, `P2[7]=Freq/IR RX`, `P3[0]=IR TX`, `P3[2..3]=Wiegand`, `P12[6]=logic UART RX`, `P12[7]=logic UART TX` (no RS-232 voltage transceiver), `P2[0..6]=LCD` | `SW2=P6[1]` (hold 1 s -> `USB_MODE_RPC`), `SW3=P15[5]`, `LED3/4=P6[2..3]` |

#### D. RingNet C50 REV6-T Headers & Verified On-Board RF/Sensor Pinout

- **External Board Headers & Test Points:**
  - **`CN1` (4-pin SWD + Power Header):** `Vcc`, `Swdio`, `Swclk`, `Gnd` (`3.3 V` compatible when batteries are removed; connects directly to `J15` for Option A Dock or Universal Probe `P12` for Option B Bridge).
  - **`CN2` (4-pin UART Expansion Header):** `TX`, `RX`, `GND`, `VCC` (operates at `3.3 V` when powered via `CN1 Vcc` @ `3.3 V`, or `2.5 V` when on onboard LDO from `BAT+/-`).
  - **`BAT+ / BAT-`:** Battery / external DC input (`3.0–5.0 V`, regulated onboard to **`2.5 V`** `VDD`). **Disconnect batteries before feeding `CN1 Vcc` from `J15-2`.**
  - **On-Board Peripherals:** `LP8072` PIR motion sensor, **`CDS`** ambient light photoresistor on `AIN4 (P0.28)` (measured `~558 mV` live), `LED+/-`, `SW1`, `SW2`.

- **Verified Internal `nRF52832-QFAA` <-> `Semtech SX1262` (`LLCC 062`) Pinout (`ring_c50_scout.bin`):**
  Silicon probes returned `SX1261 V2D 2D02.` with **`SF12_OK=1`** (confirms full **SX1262** silicon capability including SF12/BW125, not SF11-limited LLCC68).

| Function | nRF52832 Pin | Verified Live Behavior |
|---|---:|---|
| `SPI NSS` | `P0.11` | Active-low chip select |
| `SPI MOSI` | `P0.12` | Host -> SX1262 command/FIFO |
| `SPI MISO` | `P0.13` | SX1262 -> Host status/RSSI/FIFO |
| `SPI SCK` | `P0.14` | Mode 0 SPI clock |
| `SX1262 BUSY` | `P0.15` | Polled before every command/FIFO burst |
| `SX1262 DIO1` | `P0.19` | IRQ flag line |
| `SX1262 NRESET` | `P0.22` | Active-low hardware reset |
| `RFSW0 / RFSW1` | `P0.17 / P0.18` | `StiffLO` strapped RF switch paths (`DIO2` drives internal TX/RX switch via `0x9D`) |
| `CDS Light Sensor` | `P0.28` (`AIN4`) | SAADC channel 4 (`~558 mV` bench baseline) |
| **2.4 GHz** | Internal `2.4 GHz RADIO` | Runs concurrently with `SX1262` (`BLE 1M`, `BLE 2M`, `ESB`, `84-ch SPEC`) |

---

## 3. Hardware Reference, Memory Maps & Safety Rules

### 3.1 Embedded Artists LPC1788 OEM Base Board Rev C
- **SoC / Clocks:** NXP `LPC1788FET208` (ARM Cortex-M3 @ `120 MHz`, MPU enabled, `12 MHz` crystal).
- **Memory Map (`nuttx/nuttx.bin`, `491,088` B, built `2026-12-09 14:37`):**
  - **Internal Flash (`0x00000000`, 512 KiB):** `491,088` B binary (`text=487460, data=3628`), **93.67%** of `524,288` B (`33,200` B free).
  - **Main SRAM (`0x10000000`, 64 KiB):** `37,132` B statically used (`data+bss`).
  - **AHB SRAM Bank 0 (`0x20000000`, 16 KiB):** `8K` (`0x20000000`) + `8K` (`0x20002000`) Ethernet EMAC DMA.
  - **AHB SRAM Bank 1 (`0x20004000`, 16 KiB):** `0x20004000..0x20004FFF` (`4,096` B) added to heap; `0x20005000..0x20007FFF` (**`12,288` B OHCI RAM**, `CONFIG_LPC17_40_OHCIRAM_SIZE=12288`, `NEDS=12`, `NTDS=16`, `IOBUFSIZE=512`).
  - **External SDRAM (`0xA0000000`, 32 MiB EMC):** `Umem` heap (`~32.2 MB` free at runtime), marked **executable** by `lpc17_40_mpu_sdram_exec()` in `lpc17_40_mpuinit.c` for relocatable ELF loading.
- **I²C0 Bus Address Map (`/dev/i2c0`, shared on `J15-9/10`):**
  - `0x1D`: `MMA7455L` 3-axis accelerometer (`sensors.elf`, `level.elf`, `horizon.elf`)
  - `0x48`: `LM75A` temperature sensor (`sensors.elf`, `templog.elf`)
  - `0x50`: `24LC64` EEPROM (`eeprom.elf`)
  - `0x55`, `0x56`, `0x57`: Base Board EEPROMs & `ADS7843E` touch calibration (`0x56` used by `fbui_load_cal()`)
  - **`0x58`**: **CY8CKIT-050B backup I²C0 RPC slave (`PSOC_I2C_ADDR`)**
  - `0x60`: `PCA9532` LED/GPIO expander (`pwmled.elf`, `gpiotest.elf`)

### 3.2 CY8CKIT-050B & RingNet C50 Silicon Specs
- **CY8CKIT-050B (`CY8C5868AXI-LP035`):** `PANTHER_DEVICE_ID = 0x2E123069`, Cortex-M3 @ **`60.0 MHz`** (`24 MHz` IMO × PLL + `48 MHz` USB `IMO2X`, `50 kHz` / `20 µs` SysTick + `1 kHz` `g_ms_ticks`), `256 KiB` Flash, `64 KiB` SRAM (`32 KiB` `g_cap_buf` for Scope/LA16).
- **RingNet C50 (`nRF52832-QFAA`):** Cortex-M4F, `512 KiB` Flash, `64 KiB` SRAM, sample `DEVID = D3E9DE5F4E5E3596` (`NODE = 4E5E3596`), `APPROTECT = OPEN`, firmware `.bss` ends at **`0x20000570`**, and the zero-conflict SWD RPC mailbox sits at **`RING_MBOX_ADDR = 0x20004000`** (`3,480` B, `MAGIC = 0x52464E54` `"RFNT"` `v2`).

### 3.3 Critical Hardware Rules & Known Hazards
1. **Never connect a straight 10-pin ribbon between LPC1788 `J7` and CY8CKIT-050B headers** — pinouts do not match 1:1.
2. **Never read `0x2008c110` on the LPC1788** — causes OHCI/bus fault.
3. **Never touch host USB `04b4:5682`** (CySmart BLE wireless mouse dongle) or open `/dev/ttyUSB0` on the host except during explicit `lpc21isp` flashing.
4. **Always disconnect temporary `J15 -> J3` PSoC flash wires** before normal USB sessions or docking RingNet C50 on `J15`. Keep in mind `ring_swd.h` checks **`rswd_is_nrf52()`** (`CTRL-AP IDR == 0x02880000`) to refuse flashing nRF52 images onto a PSoC, and `ringtool.elf j15reset` can unhalt/SRES an accidentally halted PSoC (`RESET_CR2 = 0x01`).
5. **RingNet C50 Power Rules:** Remove `BAT+/-` before feeding `+3.3 V` into `CN1 Vcc` from `J15-2`. Keep Sub-GHz TX `<= +14 dBm` when powered from `J15-2` (`250 mA` limit). **Never power an ESP32-D from `J15-2`.**
6. **USB Personality Recovery:** Switching PSoC USB away from `USB_MODE_RPC` (to Serprog/OpenOCD/SUMP/Bus Pirate) drops `/dev/ttyACM0` RPC on the LPC1788 (2-tap armed in `psoclab.elf`); hold **`SW2`** (`P6[1]`) on the CY8CKIT-050B for 1 second (or send `'Q'` in `bitbang` mode) to restore `USB_MODE_RPC`.
7. **PSoC SAR Keep-Out:** Leave **`P0[2]`** and **`P0[4]`** unconnected (CY8CKIT-050B SAR bypass capacitors).
8. **Board-Level LPC1788 Conflicts (Rev C):** Keep **CAN2** and **USB1 OTG** disabled while the RGB565 LCD is active (`P0.4/0.5`, `P1.27..1.29`, `P2.7/2.8` overlap LCD), and leave UART1 disabled (conflicts with 32-bit SDRAM bus).

---

## 4. Firmware, Kernel & Application Stack Reference

### 4.1 NuttX 13.1.1 Kernel & `apps/` Modifications
- **Boot / ELF Execution / Touch / Storage:** `lpc17_40_mpu_sdram_exec()` (executable 32 MiB SDRAM), `open1788_prog_initialize()` (`/dev/prog` on `J15`), `nxwm_pause_touch()` + light-tap `ads7843e.c`, `fs_fat32dirent.c` VFAT fix, and **`apps/sdcard_syms.txt` (`91` exported symbols)** linked into `g_symtab` (`0x00076d14`) / `g_nsymbols` (`0x00076d10`).
- **OHCI USB Host + Tier 3 CDC-ACM Fixes:**
  - `lpc17_40_ohciram.h` & `lpc17_40_usbhost.c`: bumped `LPC17_40_ED_SIZE` `32` -> `64` (fixing `sizeof(struct lpc17_40_ed_s) == 40` overlap), added `_Static_assert`s and root-hub CSC fixes, and expanded OHCI Bank1 RAM (`12,288` B, `19 × 512` B I/O buffers).
  - `usbhost_cdcacm.c`: fixed `LPWORK` `txena`/`rxena` race, enlarged `RXBUFSIZE`/`TXBUFSIZE` to `1024`, and implemented **zero-delay** (`0` ticks vs `10 ms`) requeueing on full 64 B Bulk IN bursts.
- **MetaGeek Wi-Spy USB HID Class Driver ([usbhost_wispy.c](file:///home/bg9211014/lpc1788_workspace/nuttx/drivers/usbhost/usbhost_wispy.c), [wispy.h](file:///home/bg9211014/lpc1788_workspace/nuttx/include/nuttx/usb/wispy.h)):** Registered via `usbhost_wispy_initialize()` in `lpc17_40_bringup.c` (`CONFIG_USBHOST_WISPY=y`), exposing `/dev/wispy0..N` with `WISPYIOC_GET_INFO`, `WISPYIOC_SET_REPORT`, `WISPYIOC_GET_REPORT`, and `WISPYIOC_FLUSH` across all 8 Wi-Spy Gen 1 / 2.4i / 2.4x / DBx USB IDs.

### 4.2 Complete Inventory of All `42` SD-Card Dynamic ELFs (`446,908` B / `436.4 KiB`)

All `42` ELFs are built with `-Os -mcpu=cortex-m3 -mthumb -mlong-calls -fno-common -Wall -Wextra`, linked via `arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main`, and pass `0` missing symbols against `apps/sdcard_syms.txt` (avoiding unexported libc calls such as `strtoul`, `memcmp`, `strdup`, `isxdigit`, and `fputc`; write single chars via `fwrite("1", 1, 1, fp)` rather than single-char `fputs`).

| Binary / Tile | Cat | Size (B) | Hardware Interface & Function Summary |
|---|---|---:|---|
| `progstudio.elf` (**PROG LAB**) | HW | 72,668 | Multi-target JTAG/SWD/SPI/I2C/AVR/PIC/UART + **Universal Probe `v2.2`** UI (`SENSE`/`AUTO`/`MAP` live pin table) |
| `psoclab.elf` (**PSOC LAB**) | HW | 56,004 | CY8CKIT-050B Mixed-Signal Lab (ROM/NOR/NAND/IC, DelSig DMM, 4k Scope, 50kHz AWG, LA16, Component ID, Maker Bus) |
| `rfnet.elf` (**RF NET**) | HW | 30,004 | RingNet C50 `v2` 6-tab touchscreen SDR/Mesh studio (`SPEC`, `MESH`, `SUB-RX`, `2.4G`, `IO/SEN`, `LINK`) |
| `ringtool.elf` *(NSH CLI)* | HW | 25,264 | NSH command-line tool (`--j15`/`--psoc`, `caps`, `sense`, `auto`, `probe`, `unlock`, `j15reset`, `dump`, `flash`, `scout`, `watch`, `radio ...`) |
| `gdbstub.elf` (**GDB :3333**) | HW | 16,176 | GDB RSP TCP `:3333` server (J15/PSoC; Cortex-M 6 FPB HW BPs, RISC-V/CH32V, STM8, `qRcmd`) |
| `launcher.elf` | SYS | 13,128 | 40-tile touchscreen desktop (`CAT_ALL/HW/SYS/FUN`), `KBD` modal NSH runner, live **`WEB`** badge, `NXWM` exit |
| `httpd.elf` (**WEB DASH**) | SYS | 12,368 | HTTP file manager & on-demand `/screen.bmp` server (`10.0.0.2:80`) with `-d` daemon mode |
| `wispy.elf` (**WI-SPY**) | HW | 11,760 | MetaGeek `/dev/wispy0` 2.4/5 GHz RF spectrum analyzer, peak hold, Wi-Fi/BLE/ZigBee overlays & waterfall |
| `files.elf` (**FILE MGR**) | SYS | 11,612 | SD card browser, file ops, `/dev` inspector & FAT format tool |
| `editor.elf` (**EDITOR**) | SYS | 9,884 | On-screen keyboard text editor |
| `shell.elf` (**NSH SHELL**) | SYS | 9,612 | Interactive touch NSH terminal |
| `cansniff.elf` (**CAN SNIF**) | HW | 9,548 | CAN1 RX/TX sniffer (`/dev/can0`) |
| `netping.elf` (**NET PING**) | SYS | 8,980 | ICMP ping & TCP port probe |
| `clock.elf` (**CLOCK**) | SYS | 8,148 | RTC clock & stopwatch |
| `logican.elf` (**LOGIC AN**) | HW | 8,132 | Local 5-ch `J15` `/dev/prog` LA + SUMP TCP server (`:9999`) |
| `siglab.elf` (**SIG LAB**) | HW | 7,848 | Local `adc0` FFT + `dac0` DDS generator |
| `crypto.elf` (**CRYPTO**) | FUN | 7,760 | FNV-1a & CRC-32 calculator |
| `uartmon.elf` (**UART2 RS**) | HW | 7,752 | `/dev/ttyS1` UART2 monitor + keyboard TX (`J15-7/8`) |
| `calc.elf` (**HEX CALC**) | SYS | 6,496 | Hex / Dec / Bin programmer calculator |
| `bench.elf` (**BENCH**) | SYS | 6,276 | SD card & SDRAM throughput benchmark |
| `pwmled.elf` (**PWM LEDS**) | HW | 5,916 | LCD backlight PWM + `PCA9532` (`0x60`) LED control |
| `tetris.elf` (**TETRIS**) | FUN | 5,680 | Touchscreen Tetris |
| `sensors.elf` (**SENSORS**) | HW | 5,640 | `LM75A` temp (`0x48`) + `MMA7455L` accel (`0x1D`) + `adc0` dashboard |
| `joystick.elf` (**JOYSTICK**) | HW | 5,400 | 5-way joystick tester (`/dev/djoy0`) |
| `life.elf` (**GAME LIFE**) | FUN | 5,360 | Conway's Game of Life |
| `sysinfo.elf` (**SYS INFO**) | SYS | 5,332 | SDRAM heap, OS uptime & joystick diagnostics |
| `snake.elf` (**SNAKE**) | FUN | 5,112 | Touchscreen Snake |
| `touchpad.elf` (**TOUCHPAD**) | HW | 5,016 | Touch accuracy & coordinate tester |
| `gpiotest.elf` (**GPIO IO**) | HW | 4,828 | Raw `PCA9532` LED/GPIO control |
| `scope.elf` (**SCOPE**) | HW | 4,788 | Local `480 px` `/dev/adc0` waveform viewer |
| `usbinfo.elf` (**USB HOST**) | SYS | 4,736 | `J22` USB Host, Hub, `/dev/ttyACM0` & `/dev/wispy0` inspector |
| `i2cscan.elf` (**I2C SCAN**) | HW | 4,700 | `/dev/i2c0` `0x03..0x77` bus scanner |
| `eeprom.elf` (**EEPROM**) | HW | 4,684 | `24LC64` (`0x50`) hex viewer/editor |
| `netinfo.elf` (**NET ETH0**) | SYS | 4,672 | Ethernet `eth0` link & IP status |
| `templog.elf` (**TEMP LOG**) | FUN | 4,648 | Continuous temperature CSV logger |
| `level.elf` (**LEVEL**) | HW | 4,508 | 2D inclinometer bubble level (`MMA7455L`) |
| `playwav.elf` (**WAV PLAY**) | FUN | 4,508 | `/dev/dac0` audio chime / WAV playback |
| `synth.elf` (**SYNTH**) | FUN | 4,472 | Touch audio tone synthesizer (`dac0`) |
| `coremark.elf` (**COREMARK**) | SYS | 4,452 | CPU CoreMark benchmark |
| `paint.elf` (**PAINT**) | FUN | 4,448 | Resistive touch drawing canvas |
| `horizon.elf` (**HORIZON**) | HW | 4,372 | Artificial horizon pitch/roll indicator |
| `memtest.elf` (**MEM TEST**) | SYS | 4,216 | 32 MiB SDRAM pattern test |

### 4.3 CY8CKIT-050B Firmware `v2.2` (`psoc5lp_coproc/`)
- **Source Modules (`Makefile`):** `startup.c`, `main.c`, `lcd1602.c`, `i2c_slave.c`, `usb_cdc.c`, `prog_engine.c`, `prog_ext.c`, `prog_ext2.c`, `comm_apps.c`, **`uniprobe.c`**, `analog_lab.c`, `digital_lab.c` (`-mcpu=cortex-m3 -mthumb -Os -Wall -Wextra -Werror`).
- **Binary RPC Engine ([psoc_proto.h](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/psoc_proto.h)):** `[0xAA][0x55][cmd][seq][len_lo][len_hi][payload...][crc16_lo][crc16_hi]` (`PSOC_MAX_PAYLOAD = 1024`, CRC-16/CCITT `0x1021`):
  - `0x01..0x04`: System (`PING`, `SYS_INFO` -> `v2.2`, `LCD_WRITE`, `LED_SET`)
  - `0x10..0x1B`: Classic JTAG/SWD/SPI/I2C/ICSP/MW/UPDI/PinMux
  - `0x20..0x26`: Parallel ROM & 74xx/40xx DIP IC Tester
  - `0x30..0x36`: DMM (`20-bit` DelSig), Dual SAR Scope (`781.5 kS/s`), 50 kHz HW-ISR AWG, IDAC, Curve Tracer
  - `0x40..0x47`: 16-ch LA (`16,384` pts), `20 µs` PWM/Servo, Freq Counter, Raw GPIO, logic-level UART on `P12[6..7]`
  - `0x50..0x6E`: SWDv2 (`RP2040`), cJTAG, SWIM, SBW, PDI, TPI, debugWIRE, `CH32V` SDI, `C2`, `CCDBG`, BDM, 1-Wire, UNI/O, QSPI, `P3` UART/SWO, PIC ICSP, PAR NOR/NAND, I²C Scan, RISC-V DM, `PROTO_CAPS`, JTAGulator, Glitch, ISO7816, IR, Wiegand, 3-pin Component ID (`TP1..TP3`), LCR/Bode, Maker Bus, USB Personality (`RPC/Serprog/OpenOCD/SUMP/BusPirate`), `BUS_IO_CFG`
  - **`0x6F` (`CMD_UNIPROBE`, `CCAP_UNIPROBE = 1 << 13`):** Sub-ops `UNIPROBE_OP_SENSE (0)`, `AUTO (1)`, `GETMAP (2)`, `SETMAP (3)`, `RESETMAP (4)`.
- **Verified Silicon Register Fixes Retained:** `PM_ACT_CFG0 |= 0x80` (`en_delay`), `CLKDIST_ACFG0/1_CFG3 = 0x01`, `SAR_CSR1` `muxref` (`0x46` `Vdda/2` / `0x86` `BG`), `BUS_SW2 = 0x08` (`ABUS3` loopback for `VDDA` cal), and `DSM0` (`CR2=0x79`, `REF0=0x44/0x4C`, `REF3=0x10`, `MISC=0x01`).

### 4.4 RingNet C50 Dual-Radio + Meshtastic `v2` (`ring_c50_fw/` + `ringtool.elf`)
- **Simultaneous Dual-Radio Architecture ([ring_radio_proto.h](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/ring_radio_proto.h)):**
  - **Sub-GHz (`SX1262`, independent `sub_mode`):**
    - `SUB_SPEC`: 128-bin live RSSI sweep (`STBY_XOSC`, `RxBw = 0x0A` [`234.3 kHz`], `250 µs` RX settle after `sx_wait_busy()`, default `902.2–927.6 MHz` step `200 kHz`).
    - `SUB_LORA`: Continuous variable-length LoRa RX/TX (`SF5..12`, `BW125/250/500`, `CR4/5..4/8`, up to 255 B).
    - `SUB_MESH`: **Meshtastic OTA** US915 presets (`LongFast` SF11/BW250, `MediumFast` SF9, `ShortFast` SF7, `LongSlow` SF12/BW125 @ **`906.875 MHz`**, `SW = 0x24B4`, `PRE = 16`, `CH = 0x08`, hardware `ECB` **AES-128-CTR** with default key `AQ==` [`d4 f1 bb ... 01`], protobuf `TEXT_MESSAGE_APP`, `NODEINFO_APP`, `POSITION_APP`, `TELEMETRY_APP`, flood repeater `RFLAG_MESH_REPEAT`, and PIR broadcast trigger `RFLAG_PIR_ALERT`).
    - `SUB_FSK` (programmable bps/fdev/RxBW/sync16), `SUB_OOK` (wideband envelope pulse-width capture `64 × uint16_t`), `SUB_CAD` (Channel Activity Detection counter).
  - **2.4 GHz (`nRF52832 RADIO`, concurrent `r24_mode`):** `R24_BLE_SCAN` (passive Ch 37/38/39), `R24_BLE_ACTV` (`SCAN_REQ` -> `SCAN_RSP` name/mfg extractor), `R24_24G_SPEC` (`2400–2483 MHz` 84-ch sweep), `R24_ESB_RX` (Nordic `ESB`/`ShockBurst` `1M`/`2M` + TX), `R24_BLE2M_RX` (`BLE 2M` PHY), plus `RFLAG_BEACON` / `RFLAG_BRIDGE` (`200 ms` BLE mfg advertisement carrying Sub-GHz/PIR/VDD telemetry).
  - **Hardware Utilities:** Continuous `VDD` (mV), die temp (`0.1 °C`), `SAADC AIN0..7`, `RCMD_TRNG`, `RCMD_AES_OP` (`16 B` NIST + Meshtastic CTR+Protobuf self-KAT), safe `RCMD_GPIO_CTRL` (protects SX1262/XTAL pins), and `LP8072` PIR rising-edge counter (`pir_cnt`).

- **NSH CLI Quick Reference (`ringtool.elf [--j15|--psoc] <cmd>`):**
  - Link & Recovery: `caps` | `sense [sio|p3]` | `auto [sio|p3]` | `probe [sio|p3|cur]` | `unlock` | `j15reset`
  - Firmware & Recon: `scout [noflash]` | `watch [sec]` | `dump <path> [len]` | `flash <bin>`
  - Dual-Radio Live Ops: `radio info` | `radio spec [start_khz step_khz]` | `radio 24g` | `radio ble [sec|clear]` | `radio bleact [sec]` | `radio lora <f_khz> <sf> <bw> <cr> <pwr> <sw> <pre>` | `radio tx <msg>` | `radio rx` | `radio fsk` | `radio fskcfg <bps> <fdev> <rxbw> <sync16>` | `radio ook [f_khz]` | `radio cad [sf]` | `radio esb [ch] [0|1|2] [msg]`
  - Meshtastic & Automation: `radio mesh [longfast|mediumfast|shortfast|longslow] [node_id] [hop]` | `radio meshtx "<msg>"` | `radio meshinfo` | `radio meshlog` | `radio repeat on|off` | `radio bridge on|off [name]` | `radio beacon on|off [name]`
  - SoC Tools: `radio aes` | `radio trng` | `radio rfsw <0..3>` | `radio gpio <pin> <in|lo|hi|tog|pir|led>`

---

## 5. Build, Flash, Deploy & Verification Runbook

### 5.1 Build Commands
1. **PSoC 5LP Firmware `v2.2` + Local Protocol Self-Test:**
   ```bash
   python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest
   make -C /home/bg9211014/lpc1788_workspace/psoc5lp_coproc clean all
   cp -f /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc5lp_coproc.bin \
         /home/bg9211014/lpc1788_workspace/sdcard_pack/fw/psoc5lp_coproc.bin
   ```
2. **RingNet C50 Bare-Metal Firmwares (`radio` + `scout`):**
   ```bash
   make -C /home/bg9211014/lpc1788_workspace/ring_c50_fw/radio clean all
   make -C /home/bg9211014/lpc1788_workspace/ring_c50_fw/scout clean all
   cp -f /home/bg9211014/lpc1788_workspace/ring_c50_fw/radio/ring_c50_radio.bin \
         /home/bg9211014/lpc1788_workspace/sdcard_pack/fw/ring_c50_radio.bin
   cp -f /home/bg9211014/lpc1788_workspace/ring_c50_fw/scout/ring_c50_scout.bin \
         /home/bg9211014/lpc1788_workspace/sdcard_pack/fw/ring_c50_scout.bin
   ```
3. **SD-Card ELFs + 91-Symbol Closure Verification *(DO NOT run `build_ui_sdcard_catalog.sh`)*:**
   ```bash
   for name in rfnet ringtool progstudio psoclab wispy launcher usbinfo httpd gdbstub; do
     arm-none-eabi-gcc -Os -mcpu=cortex-m3 -mthumb -mlong-calls -fno-common -Wall -Wextra \
       -Iapps_elf_ui -Inuttx/include -Iapps/include \
       -c "apps_elf_ui/${name}.c" -o "/tmp/${name}.o"
     arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main \
       "/tmp/${name}.o" -o "sdcard_pack/bin/${name}.elf"
   done
   comm -23 \
     <(arm-none-eabi-nm -u sdcard_pack/bin/*.elf | awk '$1 == "U" {print $2}' | LC_ALL=C sort -u) \
     <(LC_ALL=C sort -u apps/sdcard_syms.txt)
   # Expected output: empty (zero missing symbols)
   ```
4. **NuttX Kernel Rebuild (`<= 524,288` B + `91`-Symbol `g_symtab`):**
   ```bash
   make -C /home/bg9211014/lpc1788_workspace/nuttx -j$(nproc) \
     SYMTABEXT="-a /home/bg9211014/lpc1788_workspace/apps/sdcard_syms.txt"
   stat -c %s /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin
   arm-none-eabi-nm /home/bg9211014/lpc1788_workspace/nuttx/nuttx | grep -E "g_nsymbols|g_symtab"
   ```

### 5.2 Flashing & Deployment Workflow
- **LPC1788 Internal Flash (ISP `/dev/ttyUSB0`, `57600` baud, `12000` kHz):**
  ```bash
  lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000
  ```
- **Deploy ELFs & `.bin` Firmware Images to SD Card (`10.0.0.1:8000` -> `10.0.0.2:23` NSH `wget`):**
  - Keep every NSH command line `<= 78` chars (`wget -o /mnt/sdcard/... http://10.0.0.1:8000/<file>`) and avoid `*` wildcards in NSH `ls` (NSH does not expand globs).
  - Or launch **WEB DASH** (`httpd.elf`) with **`RUN IN BG`** to upload/download SD files or grab live screenshots (`/screen.bmp`) at `http://10.0.0.2/`.
- **Flash CY8CKIT-050B `v2.2`:** Connect `J15 -> J3`, run **PROG LAB -> SWD -> PSOC5LP -> `/mnt/sdcard/fw/psoc5lp_coproc.bin` -> `LINK:J15` -> FLASH -> VERIFY**, then disconnect `J15 -> J3`.
- **Flash RingNet C50 `v2`:** Run `/mnt/sdcard/bin/ringtool.elf flash /mnt/sdcard/fw/ring_c50_radio.bin` via NSH or tap **`FLASH RADIO`** inside **RF NET** (`LINK` tab).

### 5.3 Live-Verified Hardware State (As of 2026-12-09)
- **LPC1788 (`10.0.0.2`):** Online running `nuttx/nuttx.bin` (`491,088` B) with `usbhost_wispy` active (`wispy.elf` spectrum waterfall verified working on MetaGeek Wi-Spy 2.4x) and `/dev/ttyACM0` RPC active.
- **CY8CKIT-050B PSoC 5LP:** Flashed live with **FW `v2.2`** (`48,540` B); `ringtool.elf caps` verified `XPORT=USB-ACM FW=v2.2 PCAP=0x001FFFFF CCAP=0x00003FFF UNIPROBE=YES VDDA=5019mV`. Universal Probe `SIO` harness (`4×470 Ω + 2×220 Ω`) auto-detects targets (`AUTO -> SWD BUS=SIO TGT=3300mV MAP=[2,4,...]`) and recovers via `ringtool.elf j15reset`.
- **RingNet C50 REV6-T:** Verified live with **`ring_c50_radio.bin` `v2`** (`11,348` B, `MAGIC=RFNT v2`, `DEVID=D3E9DE5F4E5E3596`, `SX1262` `SF12_OK=1`), active concurrent `SUB_MESH` (`906.875 MHz`, `SW=0x24B4`, `CH=0x08`) + `R24_BLE_ACTV`, real Sub-GHz noise floor (`-116..-118 dBm` with `-92 dBm` peak), Meshtastic TX/NODEINFO/LOG + flood repeater, 2.4 GHz 84-ch sweep, `TRNG`, `AES-128 KAT` (`aes_ok=0x03`), and `rswd_is_nrf52()` link safety guard.
