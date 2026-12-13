# LPC1788 + CY8CKIT-050B (PSoC 5LP) Dual-MCU Hardware Bench & Universal Programmer — System Documentation

**Workspace:** `/home/bg9211014/lpc1788_workspace`  
**Last Updated:** 2026-12-08  
**Platform Pair:** Embedded Artists LPC1788 OEM Base Board Rev C (**Apache NuttX 13.1.1**) + Infineon/Cypress CY8CKIT-050B `CY8C5868AXI-LP035` (**PSoC 5LP Universal Coprocessor Firmware v2.1**)

---

## 1. System Overview & Architecture

This project turns an **Embedded Artists LPC1788 OEM Base Board Rev C** (`480×272` resistive touchscreen, 32 MiB SDRAM, microSD, Ethernet, CAN, USB Host) and a **CY8CKIT-050B PSoC 5LP** development kit (`CY8C5868AXI-LP035`, `dev=0x2E123069`, 16×2 LCD, potentiometer, `P12` SIO hot-swap/1.8 V–5.5 V I/O, dual SAR + 20-bit DelSig ADC, 4× DAC/OpAmp, 62 GPIO) into a self-contained portable embedded engineering workstation, logic/analog analyzer, hardware-hacking multitool, GDB server, and multi-voltage chip programmer.

- **Primary Controller (UI, Storage, Networking, Host Control):** LPC1788 runs **NuttX 13.1.1** (`nuttx/nuttx.bin`, `488,040` bytes) and boots directly into **NxWM**, autostarting a fullscreen launcher (`launcher.elf`) with **38 tiled tools** plus itself (`39` dynamic relocatable ELFs total on `/mnt/sdcard/bin/`).
- **Co-Processor (High-Speed Timed I/O, Multi-Voltage Level Shifting, Precision Analog & Parallel Bus):** CY8CKIT-050B runs a bare-metal (`-nostdlib`) Cortex-M3 firmware (`psoc5lp_coproc.bin`, `40,484` bytes) with USBFS CDC-ACM (`04b4:f232`, enumerated on the LPC1788 at `/dev/ttyACM0`) plus UART2 (`/dev/ttyS1`) and I²C0 slave (`0x58`) backup transports sharing the same CRC-16/CCITT binary RPC engine.

```mermaid
flowchart LR
    PC["Host PC (Linux)\n10.0.0.1 / /dev/ttyUSB0"] -->|Ethernet HTTP :80 / Telnet :23 / GDB :3333| ETH["LPC1788 Ethernet MAC\n10.0.0.2/24 (MAC deadbeef00e0)"]
    PC -->|UART0 ISP 57600 8N1 (lpc21isp)| LPC_UART0["LPC1788 UART0 (/dev/ttyUSB0)"]

    subgraph LPC["LPC1788 OEM Base Board Rev C (NuttX 13.1.1)"]
        ETH --> KERNEL["NuttX Kernel\n512K Flash / 64K SRAM / 32M SDRAM\n91 Exported Symbols (g_symtab)"]
        LPC_UART0 --> KERNEL
        KERNEL --> LCD["4.3-in 480x272 RGB565 LCD\n+ ADS7843E Light-Tap Touch"]
        KERNEL --> SD["SD Card FAT32 (/mnt/sdcard)\n39 Dynamic ELFs + FW/Logs/Dumps"]
        KERNEL --> OHCI["OHCI USB Host (J22)\n12 KiB AHB Bank1 + Fixed CDC-ACM"]
        KERNEL --> PROG["Local /dev/prog + UART2 + I2C0 (J15)"]
    end

    OHCI -->|"Primary Link: USB CDC-ACM (/dev/ttyACM0)\nVID:PID 04B4:F232 (~420+ KB/s zero-delay RX)"| PSOC_USB["PSoC USBFS (J2 / P15[6..7])"]
    PROG -->|"Backup RPC: I2C0 0x58 (J15-9/10) or UART2\nOR Direct Local SWD Flash: J15 -> J3"| PSOC_IO["PSoC I2C0 0x58 (P12[0..1]) / SWD (J3)"]

    subgraph PSOC["CY8CKIT-050B CY8C5868AXI-LP035 (Bare-Metal FW v2.1 @ 60 MHz)"]
        PSOC_USB --> DISPATCH["Binary RPC Dispatcher (0xAA 0x55 + CRC-16)\n+ Switchable PC USB Modes (Serprog/OpenOCD/SUMP/BusPirate)"]
        PSOC_IO --> DISPATCH
        DISPATCH --> DIG["Target Debug & Prog Bus\nP3[0..5] VDDD or SIO P12[2..7] 1.8V/5.5V-tol\n+ 16-ch LA (P4+P5) + 4x 20us PWM/Servo"]
        DISPATCH --> PAR["Parallel ROM / IC Tester\nP4[0..7] Data, P5+P3+P1+P6[0,6] A0..A19"]
        DISPATCH --> ANA["Analog Bench\nDual SAR 781.5 kS/s (P3[6..7]), 20-bit DelSig (P0[6..7])\nDual 50 kHz ISR AWG (P0[1],P0[0]), IDAC (P0[5])"]
    end

    DIG --> TGT["External Targets\nARM SWD/RP2040, STM8 SWIM, CH32V SDI, AVR ISP/UPDI/PDI/TPI/dW,\nPIC14..32, C2, CCDBG, BDM, cJTAG, SBW, QSPI, SPI-NAND, 1-Wire, UNI/O"]
    PAR --> CHIPS["27C/28C/62xx/NOR/NAND & 74xx/40xx DIP ICs"]
    ANA --> DUT["Mixed-Signal DUTs, Components (TP1/TP2/TP3), Servo/Maker Bus"]
```

---

## 2. Hardware Reference, Memory Maps & Pinouts

### 2.1 Embedded Artists LPC1788 OEM Base Board Rev C
- **SoC / Clocks:** NXP `LPC1788FET208` (ARM Cortex-M3 @ 120 MHz, hardware MPU enabled, 12 MHz crystal).
- **Memory Layout & Utilization (`nuttx/nuttx.bin`, built `2026-12-08 16:31`):**
  - **Internal Flash (`0x00000000`, 512 KiB):** `488,040` bytes used (**93.09%** of `524,288` B limit; `36,248` B free). Note: ISP programmer/bootloader expects the ARM vector table checksum at offset `0x1C` (handled by ISP/Flash tool; raw `objcopy` output matches `nuttx.hex`).
  - **Main SRAM (`0x10000000`, 64 KiB):** `37,120` bytes statically allocated (**56.64%** used).
  - **AHB SRAM Bank 0 (`0x20000000`, 16 KiB):** Split `AHBRAM8_B0A` (`8K` @ `0x20000000`) + `AHBRAM8_B0B` (`8K` @ `0x20002000`) — Ethernet EMAC DMA RAM (`0 B` static sections).
  - **AHB SRAM Bank 1 (`0x20004000`, 16 KiB):**
    - `0x20004000..0x20004FFF` (`4,096` B): `LPC17_40_BANK1_HEAPBASE` added to heap.
    - `0x20005000..0x20007FFF` (**`12,288` B OHCI RAM**, `CONFIG_LPC17_40_OHCIRAM_SIZE=12288`):
      - `0x20005000` HCCA (`256` B)
      - `0x20005100` TDTAIL (`32` B)
      - `0x20005120` EDCTRL (`64` B)
      - `0x20005160` Free EDs (`12 × 64` B = `768` B, `CONFIG_LPC17_40_USBHOST_NEDS=12`)
      - `0x20005460` Free TDs (`16 × 32` B = `512` B, `CONFIG_LPC17_40_USBHOST_NTDS=16`)
      - `0x20005660` Free TD Buffers (`4 × 128` B = `512` B)
      - `0x20005860..0x20007FFF` IO Buffers (`19 × 512` B = `9,728` B, `CONFIG_LPC17_40_USBHOST_IOBUFSIZE=512`, `416` B remainder)
  - **External SDRAM (`0xA0000000`, 32 MiB EMC):** `Umem` heap (`32,537,340` B total, ~`32.2 MB` free at runtime), configured **executable** via `lpc17_40_mpu_sdram_exec()` in `lpc17_40_mpuinit.c` so relocatable SD ELFs run directly from SDRAM.

- **Network & Display Configuration:**
  - **Ethernet:** `eth0` configured with static IP `10.0.0.2/24` (`CONFIG_NETINIT_IPADDR=0x0a000002`, gateway `10.0.0.1`, netmask `255.255.255.0`), software MAC `00:e0:de:ad:be:ef` (`CONFIG_NETINIT_MACADDR_1=0xdeadbeef`, `CONFIG_NETINIT_MACADDR_2=0x00e0`). Telnet daemon runs on port `23`; `httpd.elf` serves on port `80`; `gdbstub.elf` serves on port `3333`.
  - **LCD & Touch:** 4.3" `480×272` RGB565 TFT (`/dev/fb0`) + `ADS7843E` resistive touch controller (`/dev/input0`) with calibration EEPROM at **I²C0 `0x56`**.

- **I²C0 Bus Address Map (`/dev/i2c0`, shared on `J15-9/10`):**
  Observed live on `nsh> i2c dev -b 0 0x50 0x60`:
  - `0x50`: `24LC64` EEPROM (`eeprom.elf`)
  - `0x55`, `0x56`, `0x57`: Onboard Base Board EEPROMs / Touch Calibration (`0x56` used by `fbui_load_cal()`; **`0x55` collided with the original PSoC I²C slave address**)
  - **`0x58`**: **PSoC 5LP backup RPC slave address (`PSOC_I2C_ADDR`)** — moved from `0x55` to `0x58` to eliminate collision on `/dev/i2c0`
  - `0x60`: `PCA9532` LED/GPIO expander (`pwmled.elf`, `gpiotest.elf`)
  - Also on I²C0: `LM75A` temperature sensor (`0x48`..), `MMA7455L` accelerometer (`0x1D`).

- **`J15` Expansion Header & USB Host (`J22`):**
  - `J15` (`/dev/prog`, 470 Ω series-protected GPIOs in `lpc17_40_prog.c`):
    - `J15-6` -> `P2.14` (`TCK` / `SWCLK` / `SCK` / `PGC`)
    - `J15-11` -> `P1.18` (`TMS` / `SWDIO` / `CS#` / `BOOT0`)
    - `J15-12` -> `P2.21` (`TDI` / `MOSI`)
    - `J15-13` -> `P0.23` (`TDO` / `MISO`, muxed with `AD0.0`)
    - `J15-14` -> `P0.24` (`nRST` open-drain, muxed with `AD0.1`)
    - `J15-7/8` -> `UART2` (`/dev/ttyS1`, TX/RX & local 1-wire UPDI)
    - `J15-9/10` -> `I2C0` (`/dev/i2c0` SCL/SDA)
  - `J22` USB Host: OHCI Root Hub Port 2 (`0x2008C058` `HcRhPortStatus2`). Connects directly to CY8CKIT-050B `J2` USB Port (`P15[6..7]` `USBDP`/`USBDM`).

### 2.2 CY8CKIT-050B (`CY8C5868AXI-LP035`) PSoC 5LP Pinout & Subsystems
- **Silicon & Clocking:** `PANTHER_DEVICE_ID = 0x2E123069`, ARM Cortex-M3 @ **60.0 MHz** (`24 MHz` IMO × PLL `P=20 / (Q+1)=8` + `IMO2X` `48 MHz` USB clock from `FLSHID_IMO_USB`, 4 flash wait states + I-cache, `SysTick` @ **50 kHz** / 20 µs hardware tick + `50:1` sub-divider for `1 kHz` `g_ms_ticks`, `DWT->CYCCNT` @ `60` cycles/µs).
- **Memory:** 256 KiB Flash, 64 KiB SRAM (including `32 KiB` shared capture buffer `g_cap_buf[32768]` for Dual SAR Scope and LA16).

| Function Group | PSoC 5LP Pins / Port | Hardware Role & Notes |
|---|---|---|
| **USBFS CDC-ACM (`J2`)** | `P15[6]` (`DP`), `P15[7]` (`DM`) | Full-speed USB CDC (`04b4:f232`), 64 B EP2 IN / EP3 OUT, EP1 IN INT |
| **SWD Flash/Debug (`J3`)** | `J3` SWD header | Direct SWD target programming from LPC1788 `J15` (`PROG LAB -> SWD -> PSOC5LP`) |
| **I²C0 Slave Backup** | `P12[0]` (`SCL`), `P12[1]` (`SDA`) | Fixed-function I²C slave @ **`0x58`** (`400 kHz`, wired to `J15-9/10`) |
| **Target Prog Bus (`P3`)** | `P3[0]=CLK`, `P3[1]=TMS/DIO/CS/SDA`, `P3[2]=TDI`, `P3[3]=TDO`, `P3[4]=nRST`, `P3[5]=1W/UPDI/SWIM/SDI` | Standard `VDDD` drive (`3.3 V` USB / `5 V` ext) + RS-232/Card/IR/Wiegand shared functions |
| **SIO Multi-V Bus (`P12`)** | `P12[4]=CLK`, `P12[5]=TMS/DIO`, `P12[6]=TDI`, `P12[7]=TDO`, `P12[2]=nRST`, `P12[3]=1W/SDI/SWIM` | Selectable `1.8 V` `VCCD` reg, `3.3 V` 5.5 V-tolerant hot-swap, or `LVTTL` (`1.4 V` thresh) via `CMD_BUS_IO_CFG` |
| **Parallel ROM / IC / LA16** | `P4[0..7]=D0..7/LA0..7`, `P5[0..7]=A0..7/LA8..15`, `P3[0..7]=A8..15`, `P1[4..5]=A16..17`, `P6[0,6]=A18..19` | Supports `27C64..27C040`, `28C64/256`, `6264/62256`, JEDEC NOR (`SST39SF040`), 8-bit NAND (`CLE/ALE/RE#/WE#/R/B#`), 27 DIP ICs, 16-ch LA up to 16,384 samples |
| **Analog Bench (`DSM`+`SAR`+`DAC`)** | `P0[1]=AWG1` (`OPAMP0`), `P0[0]=AWG2` (`OPAMP2`), `P0[5]=IDAC0`, `P0[6..7]=DMM (+/-)`, `P3[6..7]=Scope CH1/CH2`, `P6[5]=Pot` | **Leave `P0[2]` & `P0[4]` untouched** (CY8CKIT-050B SAR external bypass capacitors) |
| **3-Pin Component ID** | `TP1=P3[6]`, `TP2=P3[7]`, `TP3=P0[6]` | True 6-permutation transistor/FET/diode/LED/R/C scan (with legacy `P0[5]`/`P4[0]` fallback) |
| **PWM/Servo, Freq & Hacking** | `P6[0],P6[6],P12[4],P12[5]=PWM0..3`, `P2[7]=Freq/IR RX`, `P3[0]=IR TX`, `P3[2..3]=Wiegand`, `P12[6..7]=RS-232`, `P2[0..6]=LCD` | `SW2=P6[1]` (hold 1 s to force `USB_MODE_RPC`), `SW3=P15[5]`, `LED3/4=P6[2..3]` |

### 2.3 Critical Hardware Rules & Known Hazards
1. **Do NOT connect a straight 10-pin ribbon between LPC1788 `J7` and CY8CKIT-050B headers** — pinouts do not match 1:1.
2. **Never read `0x2008c110` on the LPC1788** — causes OHCI/bus fault.
3. **Always disconnect `J15 -> J3` SWD wires before running normal USB (`J2 -> J22`) sessions** cleanly, and keep `/dev/ttyUSB0` free from background daemons unless explicitly flashing with `lpc21isp`.
4. **Never touch host `04b4:5682` (CySmart BLE Dongle)** — belongs to the user's host environment.
5. **USB Personality Switch Recovery:** Switching `PSoC USB` away from `USB_MODE_RPC` (to Serprog/OpenOCD/SUMP/Bus Pirate) drops `/dev/ttyACM0` RPC on the LPC1788 (guarded by a 2-tap confirmation in `psoclab.elf`); hold **`SW2`** (`P6[1]`) on the CY8CKIT-050B for 1 second (or send `'Q'` in `bitbang` mode) to restore `USB_MODE_RPC`.

---

## 3. NuttX 13.1.1 Kernel & `apps/` Modifications

All kernel and built-in `apps/` modifications sit in `nuttx/` (**31 modified files** + board config/drivers) and `apps/` (**21 modified files** + `sdcard_syms.txt`). Key changes across all phases and Tier 3 optimization:

### 3.1 Boot Flow, MPU, Symbol Table & NxWM Integration
- **`nuttx/arch/arm/src/lpc17xx_40xx/lpc17_40_mpuinit.c` & `.h`:** Added `lpc17_40_mpu_sdram_exec()` so external 32 MiB SDRAM (`0xA0000000`) allows instruction fetch for dynamic ELF execution (`CONFIG_ELF=y`).
- **`nuttx/boards/arm/lpc17xx_40xx/open1788/src/lpc17_40_bringup.c`:** Registers HID keyboard (`usbhost_kbdinit()`), HID mouse (`usbhost_mouse_init()`), OHCI USB host, `/dev/prog` (`lpc17_40_proginitialize()`), calls `lpc17_40_mpu_sdram_exec()`, mounts SD card (`/mnt/sdcard`).
- **`nuttx/boards/arm/lpc17xx_40xx/open1788/src/etc/init.d/rcS`:** Autostarts `nxwm &` at boot.
- **`apps/graphics/nxwm/src/{nxwm_main.cxx, csdcard.cxx, cstartwindow.cxx, ctaskbar.cxx, cwindowmessenger.cxx}` & `apps/Makefile`:**
  - Boots into Master UI (`launcher.elf`) cleanly, exposes `nxwm_pause_touch()` so fullscreen SD ELFs take exclusive touchscreen control without NxWM swallowing taps, and allows direct `.elf` launch from SD browser.
  - **`apps/sdcard_syms.txt` (91 exported symbols)** wired via `SYMTABEXT="-a /home/bg9211014/lpc1788_workspace/apps/sdcard_syms.txt"` into `g_symtab` (`0x0007613c`) and `g_nsymbols` (`0x00076138`) in `nuttx/nuttx`.

### 3.2 Touchscreen, Display, Storage & Peripherals
- **`nuttx/drivers/input/ads7843e.c`, `ads7843e.h`, `nuttx/boards/.../lpc17_40_touchscreen.c`:** Tuned touch responsiveness for light taps instead of requiring firm pressure, filtering bounce while reporting fast clicks cleanly to `/dev/input0`.
- **`nuttx/fs/fat/fs_fat32dirent.c`:** Fixed VFAT 11-character filename stack buffer overread crash during FAT32 directory enumeration.
- **`nuttx/arch/arm/src/lpc17xx_40xx/lpc17_40_sdcard.c`, `lpc17_40_lcd.c`, `lpc17_40_ethernet.c`, `lpc17_40_can.c`, `lpc17_40_serial.c`:** DMA SD stability, RGB565 panel timing, EMAC static MAC/`ifup`/`ifdown`, CAN1, and serial UART0/UART2 refinements.
- **`nuttx/boards/arm/lpc17xx_40xx/open1788/src/lpc17_40_prog.c` & `include/prog_ioctl.h`:** Implements `/dev/prog` kernel bit-banging character driver on `J15` (`PROGIOC_SETMODE`, `PROGIOC_SETDELAY`, `PROGIOC_RESET`, `PROGIOC_JTAG_SEQ`, `PROGIOC_SWD_LINE`, `PROGIOC_SWD_XFER`, `PROGIOC_SPI_XFER`, `PROGIOC_I2C_XFER`, `PROGIOC_ICSP_XFER`, `PROGIOC_MW_XFER`).

### 3.3 OHCI USB Host Bug Fixes & Tier 3 Throughput Upgrade
Three critical bugs in upstream NuttX's LPC1788 OHCI + CDC-ACM stack were diagnosed against live hardware memory (`0x2008c000` / `0x20005000`) and fixed, followed by Tier 3 throughput tuning:

1. **`ED_SIZE` Memory Corruption (`nuttx/arch/arm/src/lpc17xx_40xx/lpc17_40_ohciram.h`, `lpc17_40_usbhost.c`):**
   - `sizeof(struct lpc17_40_ed_s)` was **40 bytes**, while `LPC17_40_ED_SIZE` was only **32 bytes**. Allocating the second ED (`bulkin`) ran `memset(ed, 0, 40)` over the start of the first ED (`bulkout`), wiping `hw.ctrl` and `hw.tailp` and blocking all Bulk OUT writes.
   - **Fix:** Bumped `LPC17_40_ED_SIZE` from `32` -> `64` and added compile-time `_Static_assert` checks for `struct lpc17_40_ed_s` and `struct lpc17_40_gtd_s` in `lpc17_40_usbhost.c`, plus boot-time `CSC` / root-hub enumeration and clean `cancel()` handling.
2. **CDC-ACM `LPWORK` Priority Race (`nuttx/drivers/usbhost/usbhost_cdcacm.c`):**
   - `usbhost_txint()` and `usbhost_rxint()` queued `LPWORK` (prio `110`) *before* setting `priv->txena` / `priv->rxena = true` (app ran at prio `100`), so `lpwork` preempted immediately, saw `txena == false`, and dropped TX silently — hanging `psoc_rpc()` and stalling `close("/dev/ttyACM0")` in `uart_tcdrain()`.
   - **Fix:** Set `txena`/`rxena` under `priv->spinlock` *before* `work_queue()`, added `txactive`/`rxactive` serialization guards to `usbhost_txdata_work()` / `usbhost_rxdata_work()`, and cancelled pending work/TDs in `usbhost_shutdown()`.
3. **Tier 3 Throughput & Buffer Upgrade (`usbhost_cdcacm.c` + `nuttx/.config`):**
   - Previously `usbhost_rxdata_work()` exited after a single 64-byte Bulk IN packet (`break;` after `uart_datareceived()`) and unconditionally waited `USBHOST_CDCACM_RXDELAY` (`10 ms` tick), capping bulk capture transfers (`4096`-pt scope / `16384`-pt LA) to ~6.4 KB/s.
   - **Fix in `usbhost_rxdata_work()`:** Tracks `bool got_full = (nread == (ssize_t)priv->pktsize);` and requeues with **`0` ticks** (`(got_full && priv->nrxbytes == 0) ? 0 : USBHOST_CDCACM_RXDELAY`), falling back to 10 ms delay only on short/ZLP packets or when the ring buffer is full.
   - **Kernel `.config` upgrades (`nuttx/include/nuttx/config.h` verified):**
     - `CONFIG_LPC17_40_OHCIRAM_SIZE=12288` (up from `4096`, yielding `19 × 512 B` IO buffers vs `4`)
     - `CONFIG_LPC17_40_USBHOST_NEDS=12` (up from `8`)
     - `CONFIG_LPC17_40_USBHOST_NTDS=16` (up from `12`)
     - `CONFIG_USBHOST_CDCACM_RXBUFSIZE=1024` (up from `128`)
     - `CONFIG_USBHOST_CDCACM_TXBUFSIZE=1024` (up from `128`)
     - `CONFIG_RAW_BINARY=y` (ensures `make` regenerates `nuttx/nuttx.bin` automatically alongside `nuttx.hex`)

---

## 4. SD-Card Dynamic ELF Application Suite (`apps_elf_ui/` -> `sdcard_pack/bin/`)

### 4.1 ELF Build & Symbol Constraints
All `39` applications are compiled as Cortex-M3 THUMB relocatable binaries (`-Os -mcpu=cortex-m3 -mthumb -mlong-calls -fno-common -Wall -Wextra`), linked via `arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main`, and executed directly from SDRAM by NuttX's ELF loader against the **91 symbols** listed in [sdcard_syms.txt](file:///home/bg9211014/lpc1788_workspace/apps/sdcard_syms.txt).

> **Important Compiler Pitfall Avoided:** Because `g_symtab` exports only those exact 91 symbols, ELF sources must avoid unexported libc helpers (`strtoul`, `memcmp`, `strdup`, `isxdigit`, `fputc`). Notably, GCC optimizes single-character `fputs("1", fp)` into `fputc('1', fp)` unless written as `fwrite("1", 1, 1, fp)`. Zero missing symbols across all 39 ELFs is verified before deployment via `comm -23` against `apps/sdcard_syms.txt`.

### 4.2 Complete Inventory of All 39 SD-Card ELFs (`464 KiB` total)

| App Tile / Binary | Cat | Size (B) | Summary & Hardware Interface |
|---|---|---:|---|
| `launcher.elf` | SYS | 12,952 | 38-app tiled desktop, category filters, `KBD` modal NSH runner, live **`WEB`** background status badge, `NXWM` exit |
| `progstudio.elf` (**PROG LAB**) | HW | 67,956 | Multi-target JTAG/SWD/SPI/I2C/AVR/PIC/UART programmer & interactive terminal (see §4.3) |
| `psoclab.elf` (**PSOC LAB**) | HW | 55,048 | Full CY8CKIT-050B Mixed-Signal Lab, IC/ROM/NOR/NAND, LA16, PWM/Servo, Hardware-Hacking Suite (see §4.3) |
| `gdbstub.elf` (**GDB :3333**) | HW | 16,176 | GDB RSP TCP server (`:3333`) over J15 or PSoC (Cortex-M, RISC-V, STM8; see §4.3) |
| `httpd.elf` (**WEB DASH**) | SYS | 12,368 | HTTP file manager & screenshot server (`10.0.0.2:80`) with `-d` daemon mode (see §4.3) |
| `files.elf` (**FILE MGR**) | SYS | 11,612 | SD card browser, file ops, `/dev` & FAT format tool |
| `editor.elf` (**EDITOR**) | SYS | 9,884 | On-screen keyboard text editor |
| `shell.elf` (**NSH SHELL**) | SYS | 9,612 | Interactive touch NSH terminal |
| `cansniff.elf` (**CAN SNIF**) | HW | 9,548 | CAN1 RX/TX sniffer (`/dev/can0`) |
| `netping.elf` (**NET PING**) | SYS | 8,980 | ICMP ping & TCP port probe |
| `clock.elf` (**CLOCK**) | SYS | 8,148 | RTC clock & stopwatch |
| `logican.elf` (**LOGIC AN**) | HW | 8,132 | Local 5-ch J15 LA + SUMP TCP server (`:9999`) |
| `siglab.elf` (**SIG LAB**) | HW | 7,848 | Local `adc0` FFT + `dac0` DDS generator |
| `crypto.elf` (**CRYPTO**) | FUN | 7,760 | FNV-1a & CRC-32 calculator |
| `uartmon.elf` (**UART2 RS**) | HW | 7,752 | `/dev/ttyS1` UART2 monitor + keyboard TX |
| `calc.elf` (**HEX CALC**) | SYS | 6,496 | Hex / Dec / Bin programmer calculator |
| `bench.elf` (**BENCH**) | SYS | 6,276 | SD card & SDRAM throughput benchmark |
| `pwmled.elf` (**PWM LEDS**) | HW | 5,916 | Backlight PWM + `PCA9532` (`0x60`) LED control |
| `tetris.elf` (**TETRIS**) | FUN | 5,680 | Touchscreen Tetris |
| `sensors.elf` (**SENSORS**) | HW | 5,640 | `LM75A` temp + `MMA7455L` accel + `adc0` dashboard |
| `joystick.elf` (**JOYSTICK**) | HW | 5,400 | 5-way joystick tester (`/dev/djoy0`) |
| `life.elf` (**GAME LIFE**) | FUN | 5,360 | Conway's Game of Life |
| `sysinfo.elf` (**SYS INFO**) | SYS | 5,332 | SDRAM heap, OS uptime & joystick diagnostics |
| `snake.elf` (**SNAKE**) | FUN | 5,112 | Touchscreen Snake |
| `touchpad.elf` (**TOUCHPAD**) | HW | 5,016 | Touch accuracy & coordinate tester |
| `gpiotest.elf` (**GPIO IO**) | HW | 4,828 | Raw `PCA9532` LED/GPIO control |
| `scope.elf` (**SCOPE**) | HW | 4,788 | Local `480 px` `/dev/adc0` waveform viewer |
| `usbinfo.elf` (**USB HOST**) | SYS | 4,708 | `J22` USB Hub & `/dev/ttyACM0` inspector |
| `i2cscan.elf` (**I2C SCAN**) | HW | 4,700 | `/dev/i2c0` `0x03..0x77` bus scanner |
| `eeprom.elf` (**EEPROM**) | HW | 4,684 | `24LC64` (`0x50`) hex viewer/editor |
| `netinfo.elf` (**NET ETH0**) | SYS | 4,672 | Ethernet link & IP status |
| `templog.elf` (**TEMP LOG**) | FUN | 4,648 | Continuous temperature CSV logger |
| `level.elf` (**LEVEL**) | HW | 4,508 | 2D inclinometer bubble level (`MMA7455L`) |
| `playwav.elf` (**WAV PLAY**) | FUN | 4,508 | `/dev/dac0` audio chime / WAV playback |
| `synth.elf` (**SYNTH**) | FUN | 4,472 | Touch audio tone synthesizer (`dac0`) |
| `coremark.elf` (**COREMARK**) | SYS | 4,452 | CPU CoreMark benchmark |
| `paint.elf` (**PAINT**) | FUN | 4,448 | Resistive touch drawing canvas |
| `horizon.elf` (**HORIZON**) | HW | 4,372 | Artificial horizon pitch/roll indicator |
| `memtest.elf` (**MEM TEST**) | SYS | 4,216 | 32 MiB SDRAM pattern test |

### 4.3 Tier 1 Upgrades Implemented Across Key Applications
- **`httpd.elf` ([httpd.c](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/httpd.c)) & `launcher.elf` ([launcher.c](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/launcher.c)):**
  - Added `-d` headless background daemon mode (writes PID to `/mnt/sdcard/.httpd.run`, cleanly exits when `/mnt/sdcard/.httpd.stop` is created by `POST`/`GET /api/stop` or UI `STOP BG` button).
  - Converted `/screen.bmp` to on-demand `/dev/fb0` capture (removing frame-to-frame overhead when idle), replaced `fputs("1", sf)` -> `fwrite("1", 1, 1, sf)`, and added `RUN IN BG` / `STOP BG` UI buttons plus a live cyan **`WEB`** indicator badge in `launcher.elf`.
- **`gdbstub.elf` ([gdbstub.c](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/gdbstub.c)):**
  - Expanded ARM hardware breakpoints from 1 to **6 FPB comparator slots** (`bp_addr[6]` at `0xE0002008 + i*4`).
  - Added `qRcmd,` monitor commands (`reset`, `reset halt`, `halt`, `resume`, `info`), `X` binary memory write (`0x7D` escape unescaping), STM8 SWIM register writes (`tgt_w_reg()`), and live running->halted polling every 4th loop across Cortex-M, RISC-V/CH32V (`DMSTATUS`), and STM8 (`DM_CSR2`).
- **`psoclab.elf` ([psoclab.c](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/psoclab.c)):**
  - **Tab 0 (`IC/ROM`):** Custom `/mnt/sdcard/fw/` ROM filename keyboard modal (`par_file`), two-tap armed NOR sector/chip erase & NAND block erase (`CMD_PAR_NOR`/`CMD_PAR_NAND`), plus multi-page NAND read/program (`nand_pages`).
  - **Tab 1 (`DMM`):** Added PGA gain cycling (`1x`, `2x`, `4x`, `8x`), live calibrated `VDDA` & `DelSig` / `SAR` mode status (`CMD_DMM_CFG` 6-byte request + `CMD_PROTO_CAPS` 16-byte probe).
  - **Tab 2 (`SCOPE`):** Selectable `256` / `1024` / `4096`-pt capture depth fetched in chunked RPC bursts, `T-`/`T+` adjustable trigger level with dashed red trigger line, `Z-`/`Z+`/`<<`/`>>` zoom & pan across time-domain and 256-pt FFT windows, calibrated `st->vdda_mv` voltage scaling, and full-depth `/mnt/sdcard/logs/scope.csv` export.
  - **Tab 3 (`AWG`):** Exact `1..20000` Hz `SET HZ` keyboard modal and `50KSPS HW-ISR` status badge.
  - **Tab 5 (`DIGI`):** 16-channel LA expanded to `256 / 1024 / 4096 / 16384` samples with `Z-`/`Z+`/`<<`/`>>` zoom & pan, inline `SPI` (`C0=CLK,C1=MOSI,C2=CS#`) / `I2C` (`C0=SCL,C1=SDA`) / `UART` (auto-baud `C0`) hex decoders (`la_decode()`), `/mnt/sdcard/logs/la16.csv` export; upgraded `DIGI_PWM` to 7-byte **10 µs hardware-tick** `CMD_PWM_SET` (`SERVO 50Hz` `1.00–2.00 ms`, `PWM 1kHz`, `PWM 10kHz`, plus `MID/50%` preset).
  - **Tab 6 (`HACK`):** Selectable `NEC`/`SIRC`/`RC5` IR protocols + editable IR, Wiegand, and ISO-7816 APDU hex payloads (`SEND APDU`/`EDIT APDU`); 3-pin Component ID role decoding (`G/D/S` or `B/C/E` or `A/K` across `TP1/TP2/TP3`) + `CFG SWEEP` (`f0 f1 rref`) modal; Maker Bus `EDIT HEX` modal + 2-tap `usb_confirm_armed` safety guard before switching USB personality away from RPC.
- **`progstudio.elf` ([progstudio.c](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/progstudio.c)):**
  - Replaced probe-only stubs in `psoc_v2_action()` with full Probe / Flash / Verify / Dump engines (streaming to `/mnt/sdcard/dumps/*.bin`, bounded by `psoc_req[268]`/`psoc_rsp[512]` chunking) for:
    1. `SWD_RP2040`: SWDv2 dormant `TARGETSEL` (`0x01002927`), `CHIPID` read, halt + SRAM `.bin` load (`0x20000000` + `VTOR`), XIP `64 KiB` dump/verify.
    2. `SWD_STM8`: SWIM enter + `FLASH_PUKR` (`0x5062 <- 0x56, 0xAE`) + `FLASH_IAPSR` (`0x505F` EOP poll) flash write, `8 KiB` ROTF dump/verify.
    3. `SWD_CH32V`: SDI 1-wire DM unlock (`0x7E <- 0x5AA50000`), abstract memory RD/WR (`DATA1`/`DATA0`/`COMMAND` `0x00220000`/`0x00230000`), 1 KB Flash page erase & word write at `0x08000000`, `16 KiB` dump/verify.
    4. `AVR_UPDI`: routed PSoC Flash/Verify/Dump through `run_action()` (`act > 0`) using `CMD_PROG_UPDI` with `NVMErase` + `NVMPROG` keys, `RSD` (`STCS 0x02=0x08`) 64 B page streaming without half-duplex collision, `8 KiB` dump/verify.
    5. `SPI_QSPI`: 4 KB sector erase (`0x20`), 128 B page program (`0x02`), WIP polling (`0x05`), `64 KiB` dump/verify.
    6. `SPI_NAND`: Block unlock (`0x1F 0xA0 0x00`), 64-page block erase (`0xD8`), cache loads (`0x02`/`0x84`) + Program Execute (`0x10`) + OIP polling (`0x0F 0xC0`), `64 KiB` (`32 × 2048 B` pages) dump/verify.
    7. `EE_UNIO`: `16 B` page writes (`0x96 WREN`, `0x6C WRITE`, `0x05 RDSR`), `2 KiB` dump/verify (`0xA0`).
    8. `AVR_C2`: FPI enable (`FPCTL 0x02 <- 0x02, 0x04, 0x01`), `FPDAT 0xB4` Device Erase (`0x03`), Block Write (`0x07`), Block Read (`0x06`), `8 KiB` dump/verify.
  - Updated `render_pins_view()` documentation text to reference I²C backup address `0x58`.

---

## 5. PSoC 5LP Universal Coprocessor Firmware (`psoc5lp_coproc/` — v2.1)

### 5.1 Source Files & Build Footprint
- **Final binary size:** `text=40388, data=96, bss=38548` -> **`psoc5lp_coproc.bin = 40,484` bytes** (`-Wall -Wextra -Werror`, zero warnings).
- **Files:** `startup.c`, `main.c`, `cy58lp_regs.h`, `prog_common.h`, `lcd1602.c`, `i2c_slave.c`, `usb_cdc.c`, `prog_engine.c`, `prog_ext.c`, `prog_ext2.c`, `comm_apps.c`, `analog_lab.c`, `digital_lab.c`, `link.ld`, `Makefile`, `psoc_cli.py`, `flash_openocd.cfg`.

### 5.2 Shared Binary RPC Protocol & Command Map ([psoc_proto.h](file:///home/bg9211014/lpc1788_workspace/apps_elf_ui/psoc_proto.h))
- **Framing (`stream` on USBFS `/dev/ttyACM0` or UART2 `/dev/ttyS1`):**
  `[0xAA] [0x55] [cmd] [seq] [len_lo] [len_hi] [payload[0..len-1]] [crc16_lo] [crc16_hi]` (`PSOC_MAX_PAYLOAD = 1024`, CRC-16/CCITT `0x1021` over bytes `[2 .. 6+len-1]`, response `cmd |= 0x80`).
- **Backup I²C0 Slave Framing (`0x58`):**
  `reg 0x01` write enqueues TX request frame (64 B chunks); `reg 0x00` read returns `{flags (bit0=BUSY, bit1=RESP_READY), err, len_lo, len_hi}`; `reg 0x02` read drains response frame.
- **Command Groups:**
  - `0x01..0x04`: `CMD_PING`, `CMD_SYS_INFO`, `CMD_LCD_WRITE`, `CMD_LED_SET`
  - `0x10..0x1B`: `CMD_PROG_MODE`, `CMD_PROG_DELAY`, `CMD_PROG_RESET`, `CMD_PROG_JTAG`, `CMD_PROG_SWD_LINE`, `CMD_PROG_SWD_XFER`, `CMD_PROG_SPI`, `CMD_PROG_I2C`, `CMD_PROG_ICSP`, `CMD_PROG_MW`, `CMD_PROG_UPDI`, `CMD_PROG_PINS`
  - `0x20..0x26`: `CMD_PAR_CFG`, `CMD_PAR_READ`, `CMD_PAR_WRITE`, `CMD_PAR_SRAM_TEST`, `CMD_IC_LIST`, `CMD_IC_TEST`, `CMD_IC_AUTO`
  - `0x30..0x36`: `CMD_DMM_CFG`, `CMD_DMM_READ`, `CMD_SCOPE_ARM`, `CMD_SCOPE_FETCH`, `CMD_AWG_CFG`, `CMD_IDAC_SET`, `CMD_CURVE_SWEEP`
  - `0x40..0x47`: `CMD_LA16_CAP`, `CMD_LA16_FETCH`, `CMD_PWM_SET`, `CMD_FREQ_MEAS`, `CMD_GPIO_GETALL`, `CMD_GPIO_SETPIN`, `CMD_RS232_CFG`, `CMD_RS232_XFER`
  - `0x50..0x64` (`v2.0/v2.1`): `CMD_SWD_DORMANT`, `CMD_CJTAG_XFER`, `CMD_SWIM_OP`, `CMD_SBW_OP`, `CMD_PDI_OP`, `CMD_TPI_OP`, `CMD_DW_OP`, `CMD_SDI_OP`, `CMD_C2_OP`, `CMD_CCDBG_OP`, `CMD_BDM_OP`, `CMD_OW_OP`, `CMD_UNIO_OP`, `CMD_QSPI_OP`, `CMD_P3_UART`, `CMD_PIC_ICSP_EX`, `CMD_PAR_NOR`, `CMD_PAR_NAND`, `CMD_I2C_SCAN`, `CMD_RISCV_DM`, `CMD_PROTO_CAPS` (`16 B`: includes `vdda_mv` and `delsig_ok`)
  - `0x65..0x6E`: `CMD_JTAGULATOR`, `CMD_GLITCH`, `CMD_ISO7816`, `CMD_IR_OP`, `CMD_WIEGAND`, `CMD_COMP_ID`, `CMD_LCR_BODE`, `CMD_MAKER_BUS` (WS2812B/DMX512/Modbus/PS2/MIDI/Retro/K-Line), `CMD_USB_PERSONALITY`, `CMD_BUS_IO_CFG`

### 5.3 Tier 2 Upgrades & Live-Silicon Hardware Register Fixes (`CY8C58LP`)
1. **50 kHz SysTick + Hardware-ISR AWG & 20 µs PWM ([startup.c](file:///home/bg9211014/lpc1788_workspace/psoc5lp_coproc/startup.c), [analog_lab.c](file:///home/bg9211014/lpc1788_workspace/psoc5lp_coproc/analog_lab.c), [digital_lab.c](file:///home/bg9211014/lpc1788_workspace/psoc5lp_coproc/digital_lab.c)):**
   - Moved SysTick from 1 kHz to **50 kHz** (`SysTick_Fast_Hook()`) with a 50:1 divider preserving 1 kHz `g_ms_ticks`.
   - Upgraded AWG to precompute a 64-entry LUT per channel driven by `awg_50khz_tick()` in the 50 kHz ISR (`analog_stop_awg()` silences AC playback cleanly before LCR/MIDI calls).
   - Upgraded `CMD_PWM_SET` to support 7-byte **10 µs resolution** (`in[6]==1`) via 20 µs `pwm_20us_tick()` with full backwards compatibility for legacy 6-byte millisecond callers.
2. **True 3-Pin Component ID ([comm_apps.c](file:///home/bg9211014/lpc1788_workspace/psoc5lp_coproc/comm_apps.c)):**
   - Tests all 6 permutations across `TP1=P3[6], TP2=P3[7], TP3=P0[6]` to identify `NMOS`, `PMOS`, `NPN`, `PNP`, `DIODE`, `LED`, `RES`, and `CAP` (returning pin role packing in `out[10..11]`), keeping `P0[5]/P4[0]` as legacy 2-pin fallback.
3. **Live-Silicon Analog Clock & DelSig TRM Fixes ([analog_lab.c](file:///home/bg9211014/lpc1788_workspace/psoc5lp_coproc/analog_lab.c), [cy58lp_regs.h](file:///home/bg9211014/lpc1788_workspace/psoc5lp_coproc/cy58lp_regs.h)):**
   - Verified against PSoC 5LP Registers TRM (`001-82120 Rev. *G`) & Architecture TRM (`001-78426 Rev. *G`):
     - **`PM_ACT_CFG0 |= 0x80u` / `PM_STBY_CFG0 |= 0x80u` (`en_delay`):** Must be set for *any* `clk_a[0..3]` analog clock to toggle; without it, both SAR and DelSig timed out.
     - **`CLKDIST_ACFG0_CFG3 = 0x01u` / `CLKDIST_ACFG1_CFG3 = 0x01u`:** `PHASE_DLY = 0x00` means *Clock Disabled*; `0x01` selects 0 ns delay (Clock Enabled) cleanly configured while gating `PM_ACT_CFG1`.
     - **`SAR_CSR1` `muxref`:** Updated `sar_init_pair()` and `sar_route()` to write `0x46` (`Vdda/2`) when `use_vdda != 0` and `0x86` (`BG vref1 = 1.024 V`) when `use_vdda == 0`.
     - **`sar_route()` `BUS_SW2 = 0x08u`:** Bridges `ABUSL3 <-> ABUSR3` when `ch0_src == 2` (`DAC1/OPAMP0`), enabling internal loopback for `analog_calibrate_vdda()` and Scope `AWG1`.
     - **DelSig (`DSM0`) fixes (`40,484` B build currently staged on `/mnt/sdcard/fw/`):** Set `DSM0_CR(2u) = 0x79u` (`reset1..3_en` + `mod_chop_en`), `DSM0_REF0 = 0x44u`/`0x4Cu` (`vcmsel = 01` selecting `0.8 V` bandgap VCM buffer), `DSM0_REF3 = 0x10u` (`S12` closed from `REFBUF0` -> `REFBUF1` per TRM Fig 37-4), and `DSM0_MISC = 0x01u` (`sel_iclk_cp = 1` internal charge-pump clock).

---

## 6. Build, Flash, Deploy & Verification Runbook

### 6.1 Build Commands
1. **PSoC 5LP Firmware v2.1 + Self-Test:**
   ```bash
   python3 /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --selftest
   make -C /home/bg9211014/lpc1788_workspace/psoc5lp_coproc clean all
   cp -f /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/psoc5lp_coproc.bin \
         /home/bg9211014/lpc1788_workspace/sdcard_pack/fw/psoc5lp_coproc.bin
   ```
2. **SD-Card ELFs + 91-Symbol Closure Verification:**
   ```bash
   for name in psoclab progstudio gdbstub httpd launcher; do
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
3. **NuttX Kernel Rebuild (`<= 524,288` B + `g_symtab`):**
   ```bash
   make -C /home/bg9211014/lpc1788_workspace/nuttx -j$(nproc) \
     SYMTABEXT="-a /home/bg9211014/lpc1788_workspace/apps/sdcard_syms.txt"
   stat -c %s /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin
   arm-none-eabi-nm /home/bg9211014/lpc1788_workspace/nuttx/nuttx | grep -E "g_nsymbols|g_symtab"
   ```

### 6.2 Flashing & Deployment
- **LPC1788 Internal Flash (via UART0 `/dev/ttyUSB0`):**
  ```bash
  lpc21isp -bin -wipe /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000
  ```
- **Deploy to SD Card over Ethernet (`10.0.0.1:8000` -> `10.0.0.2:23` telnet + NSH `wget`):**
  Note: keep NSH commands `<= 78` chars, use `wget -o /mnt/sdcard/... http://10.0.0.1:8000/<short>`, and avoid `*` wildcards in NSH `ls` (NSH does not glob `*`). Optionally start **WEB DASH** (`httpd.elf`) with **`RUN IN BG`** to upload/download files or capture `/screen.bmp` over `http://10.0.0.2/`.
- **CY8CKIT-050B Firmware Flash:**
  1. Connect `J15 -> J3` SWD (`GND`, `SWCLK`, `SWDIO`) and power the CY8CKIT-050B.
  2. Open **PROG LAB -> SWD -> PSOC5LP -> FILES -> `/mnt/sdcard/fw/psoc5lp_coproc.bin` -> `LINK:J15` -> PROBE -> FLASH -> VERIFY**.
  3. Disconnect `J15 -> J3` SWD and connect `J2 -> J22` USB (plus optional `P12[0..1] -> J15-9/10` I²C0 `0x58`).

### 6.3 Observed Live Hardware Verification State (As of 2026-12-08)
- **LPC1788 Kernel:** Live `NuttX 13.1.1 c68c0bfbc1-dirty Dec 8 2026 16:30:37 arm open1788` (`488,040` B), `32,203,896` B free `Umem`, `eth0` `10.0.0.2` up (`~0.15 ms` RTT), `/dev/ttyACM0` enumerating and sustaining zero-drop Bulk IN bursts.
- **Deployed Files Verified Byte-for-Byte on `/mnt/sdcard/`:**
  - `/mnt/sdcard/bin/{psoclab.elf (55048), progstudio.elf (67956), gdbstub.elf (16176), httpd.elf (12368), launcher.elf (12952)}`
  - `/mnt/sdcard/fw/psoc5lp_coproc.bin` (`40,484` B — includes the latest DelSig `DSM0` + `ABUS3` TRM register patch, staged on SD card ready for SWD flash).
- **Live `/dev/ttyACM0` RPC Check (after initial analog clock fix, prior to flashing `40,484` B DelSig patch):**
  - `CMD_PING`: `P5LP` (`rc=0x81`)
  - `CMD_SYS_INFO`: `fw=2.1`, `dev=0x2E123069`, `caps=0x3F`, live `pot=59 mV`
  - `CMD_DMM_READ` (Pot): `uv=59619` (`59.6 mV`, `raw=73`, 2048-sample oversampled SAR)
  - `CMD_SCOPE_ARM` + `CMD_SCOPE_FETCH` (4096 pts): **`rate=781,510 Hz`**, `fetched=8192 B`, `min=73`, `max=75` (`ALL_RPC_OK`)
  - Pending user flash of the newly uploaded `40,484` B `/mnt/sdcard/fw/psoc5lp_coproc.bin` to enable `delsig_ok=1` (20-bit hardware DelSig DMM) and `BUS_SW2` live `VDDA` calibration.
