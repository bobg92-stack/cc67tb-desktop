# CaptionCall 67TB (Bonanza V1) — Live Hardware Profile, Progress Log & Full Unlock / Bench Integration Guide

**Last Updated:** 2026-12-10  
**Unit Under Test:** `© 2015 CAPTIONCALL` · `CapCall Bonanza Board V1` (`hardware_revision=5`)  
**Host Bench:** Kali Linux (`10.0.0.1/24`) + LPC1788 OEM Base Board Rev C (`10.0.0.2/24`, NuttX 13.1.1) + CY8CKIT-050B PSoC 5LP (`FW v2.2`) + ESP32-D CP2102 Bridge (`/dev/ttyUSB0`)

---

## 1. Current Progress Status (Verified Live 2026-12-10)

- [x] **PCB Visual Audit & Connector Identification:**
  - Confirmed `© 2015 CAPTIONCALL` mainboard with **SanDisk `SDIN7DP2-4G`** 4 GB eMMC (`SEM04G`).
  - Confirmed **`J23`** (3-pin white header on right edge, blue/red/yellow wires) feeds the factory **`J1`/`ANT`** sub-board — **NOT** UART.
  - Confirmed **`J19`** (4-pin row directly above `J5`) is the **only cut header** on this board.
  - Confirmed **`J9`** (unpopulated 2×5 10-pin ARM JTAG footprint below `SW1`) is **active with live voltages** (NOT cut on this revision).
  - Confirmed **`J1527FPCV1-67T`** 10-pin I²C capacitive touch ribbon (`2:VDD, 4:GND, 5:INT, 8:SCL, 9:SDA, 10:REST`).
- [x] **Exact 5-Pin `J5` UART Pinout Confirmed Live:**
  - **Pin 1:** `GND` (`0 V`, continuity to `GND5`)
  - **Pin 3:** `Phone RX` (`ttymxc1` RX — confirmed with full two-way typing in `Bonanza U-Boot >`)
  - **Pin 4:** `Phone TX` (`ttymxc1` TX — `3.33 V` idle, drops on reboot; confirmed `115200 8N1`)
  - **Pins 2 & 5:** Leave disconnected (never connect `VCC`).
- [x] **Full Clean Boot Log Captured (`115200 8N1`):**
  - Captured complete `U-Boot 2009.08` + `Linux 3.0.35` (`Linux-BSP10.15-CC2.1.12.9`, Jul 2 2025) boot output via ESP32-D CP2102 bridge on Kali (`/dev/ttyUSB0`, logged to `/tmp/captioncall_boot.log`).
- [x] **Interactive `Bonanza U-Boot >` Shell Achieved & `printenv` Saved:**
  - Stopped autoboot cleanly (`bootdelay=1`) and captured complete environment (`1808/8188` bytes) without touching flash.
- [x] **First Non-Destructive RAM Boot Tested (`rdinit=/bin/sh`):**
  - Successfully booted `Image 1` with `rdinit=/bin/sh` appended in RAM (zero eMMC writes, no `saveenv`).
  - Skipped CaptionCall startup and `(none) login:` with no kernel panic, stopping silently after `DVFS driver module loaded` (neither Enter nor `Ctrl-J` responded yet).
- [ ] **Immediate Next Step:** Inspect `Bonanza U-Boot > help` + boot with `loglevel=8` (and test whether Linux `ttymxc1` RX responds at normal `(none) login:` or requires an initramfs/TFTP/USB rootfs path).
- [ ] **Remaining Milestones:** Full non-destructive eMMC & `Image 1`/`Image 2` backup -> root shell / watchdog handling -> Debian `armhf` external USB/SD rootfs (`1024×600` Xorg + `ft5x06` touch + keypad `evdev`) -> permanent `10.0.0.3/24` LPC1788 + PSoC 5LP bench integration.

---

## 2. Live-Verified Hardware Profile (Exact Silicon — Overrides Generic Guides)

| Subsystem | Live-Verified Value (From Boot Log) | Important Difference vs Generic 67TB Notes |
|---|---|---|
| **Board / Rev** | `CapCall Bonanza Board V1`, `hardware_revision=5` | Confirmed Bonanza V1 rev 5 |
| **SoC / CPU** | **NXP i.MX6 DualLite (`i.MX6DL`)**, **2× Cortex-A9 @ 792 MHz** (`3151.87 BogoMIPS`) | **Dual-core (`i.MX6DL`), NOT Quad!** |
| **RAM** | **1 GB DDR3** @ 396 MHz (`896 MB` Linux usable: `640 MB + 256 MB`) | Confirmed 1 GB |
| **Display** | **`1024 × 600 @ 60 Hz`** LVDS (`video=mxcfb0:dev=ldb,1024x600@60,if=RGB666`, `fbmem=28M`) | **`1024×600`, NOT `800×480`!** |
| **Touchscreen** | **`ft5x06`** (`/dev/input/event2`, FocalTech I²C over `J1527FPCV1-67T`) | Confirmed `ft5x06` driver |
| **Physical Inputs** | `gpio-keys` (`input0`), `imx-keypad` (`input1`), `rotary-encoder` (`input3`), `bonanza-ringer` (`input4`) | All 5 evdev devices already active in kernel |
| **Audio** | ALSA `#0: sgtl5000-audio` (rev 17, I²C `0-000a`) + `#1: bt-audio` | Built-in codec + BT SCO |
| **eMMC Flash** | `mmc1:0001 SEM04G 3.68 GiB` (`SanDisk SDIN7DP2-4G`) · partitions `p1 p2 p3 p4 < p5 p6 >` | Dual A/B kernel slots (`Image 1` + `Image 2`) |
| **Bootloader** | `U-Boot 2009.08 (Mar 31 2017 - 15:09:51)` · `bootdelay=1` | Open interactive `Bonanza U-Boot >` prompt |
| **Kernel** | `Linux 3.0.35-2213-g7e8c89c` (`Wed Jul 2 17:06:00 UTC 2025`) | `Image 1 = CC2.1.12.9` (15.9 MB uncompressed `uImage` w/ 13.7 MB embedded `initramfs`), `Image 2 = CC2.1.12.8` |
| **Serial Console** | **`ttymxc1`** (`MMIO 0x21e8000`, `115200 8N1`) on **`J5`** | Also present: `ttymxc0`, `ttymxc3` |
| **Ethernet & BT** | `FEC0` Ethernet `48:65:EE:22:41:C2` · Bluetooth `48:65:EE:22:41:C3` | Matches PCB barcode labels verbatim |
| **USB Host** | 2× EHCI USB 2.0 (`fsl-ehci.0`, `fsl-ehci.1`) | **`usb-storage`, `ftdi_sio`, and `usbhid` already built into stock kernel!** |
| **Crypto / Wi-Fi** | `CAAM` HW crypto (`0x0a16010000000100`) + SDIO Wi-Fi (`mmc0`, Broadcom `wlc`) | HW AES/RNG ready |
| **Watchdog** | **`imx2-wdt.0`: `timeout=60s (nowayout=1)`** | **CRITICAL:** Watchdog cannot be stopped once opened (`nowayout=1`) |

---

## 3. Exact Wiring & Bench Connection Reference

### Path A — Active High-Speed Console: CaptionCall `J5` <-> ESP32-D CP2102 <-> Kali PC (Current Working Setup)
- **CaptionCall `J5` Pin 1 (`GND`)** `<->` **ESP32-D `GND`**
- **CaptionCall `J5` Pin 4 (`Phone TX`, `3.33 V` idle)** `-->` **ESP32-D RX** *(or silkscreen `TX0` if holding `EN -> GND` to use CP2102 directly)*
- **CaptionCall `J5` Pin 3 (`Phone RX`)** `<--` **(`470Ω` series resistor)** `<--` **ESP32-D TX** *(or silkscreen `RX0` if `EN -> GND`)*
- **CaptionCall `J5` Pins 2 & 5 / `VCC`:** **LEAVE UNCONNECTED** (power CaptionCall from its 12 V DC barrel jack).
- **Kali Linux Command (CP2102 detected at `/dev/ttyUSB0`):**
  ```bash
  picocom -b 115200 -g /tmp/captioncall_boot.log /dev/ttyUSB0
  # Exit picocom: Ctrl-A then Ctrl-X
  ```

### Path B — Direct LPC1788 Standalone Console (`J15` Native Hardware `UART2` `/dev/ttyS1`)
Use this when you want the **LPC1788** itself to act as an always-on standalone serial console / out-of-band recovery terminal for the CaptionCall (no PC needed):
- **CaptionCall `J5` Pin 1 (`GND`)** `<->` **LPC1788 `J15-1` (`GND`)**
- **CaptionCall `J5` Pin 4 (`Phone TX`)** `-->` **LPC1788 `J15-7` (`P0.11` `UART2 RX`, onboard `R100 470Ω`)**
- **CaptionCall `J5` Pin 3 (`Phone RX`)** `<--` **LPC1788 `J15-8` (`P0.10` `UART2 TX`, onboard `R101 470Ω`)**
- **LPC1788 Base Board Check:** Verify **`JP6`** jumpers (1-2, 3-4, 5-6) are closed, leave `J15-2` (`+3.3 V`) disconnected, and launch **`UART2 RS` (`uartmon.elf`, `115200 8N1`)** or `PROG LAB -> LINK:J15 -> UART -> TERM`.

### Path C — CY8CKIT-050B (PSoC 5LP `v2.2`) Role & Key Lessons Learned
- **Why `PROG STUDIO` initially read `0 mV` / `00 00 00 00`:** Transport button was set to `PSOC:P3` (`P3[0..5]`) while wires were on `P12` SIO. Switching to `SIO:5VT` + tapping `VIEW:J15` -> `VIEW:PSOC` immediately revealed `W2 P12.6 = 3300 mV HI`.
- **Why `UNIPROBE` locked `P12[6]` as `VTREF`:** Because i.MX6 `UART_TXD` drives a stiff `3.33 V` CMOS idle level, `UNIPROBE`'s stiffness probe classified it as `VTREF` (`W2:LCK`).
- **Why `PSOC LAB` `P12[6]` software UART garbled `115200`:** Bit time at `115200` is `8.68 µs`, faster than PSoC's `20 µs` SysTick ISR. Use `P4[0]` (`LA16`) for passive baud capture, or hardware UART (Path A or Path B) for interactive `115200` consoles.
- **NEVER wire to the `RX`/`TX` pads above the CY8CKIT-050B breadboard:** Those belong to the onboard DB9 RS-232 transceiver (`MAX3232`), not directly to the PSoC 5LP MCU.
- **Best 5LP Use Going Forward:** Use the CY8CKIT-050B in **`USB_MODE_BITBANG`** (OpenOCD `remote_bitbang`) connected directly to Kali PC for live **`J9` (2×5 ARM JTAG)** debugging (see Path D below), or plug PSoC `J2` directly into the CaptionCall's USB Host port once Linux is unlocked to run `psoc_cli.py` on the 7-inch screen!

### Path D — Live `J9` (`2.54 mm` 2×5 ARM JTAG, Verified `3.33 V`) via CY8CKIT-050B PSoC 5LP -> Kali PC OpenOCD
Running **UART (`J5` -> ESP32-D -> `/dev/ttyUSB0`)** and **JTAG (`J9` -> CY8CKIT-050B -> `/dev/ttyACM0`)** simultaneously gives live Cortex-A9 halt, DDR RAM inspection (`__log_buf` / `dmesg`), and direct `dump_image` / `load_image`.

- **Verified Live Hardware (`2026-12-10`):**
  - `J9` is a **`2.54 mm` (`0.1"`) 2×5** standard ARM JTAG header buffered by **`U29` (`TI SN74LVC244A`)**, directly below **`SW1` (`CTS 219` 2-pos boot-mode DIP switch — leave untouched during normal work)**.
  - **Measured:** Pin 1 (square) = **`VTREF` (`3.33 V` power ON, `277 Ω` power OFF)**; Pins 3 & 5 = **`GND` (`0 Ω`)**; Pins 2, 4, 6, 8, 10 = `OL` to GND with power OFF.
- **Exact Wiring (`J9` <-> CY8CKIT-050B `P12` SIO `sio5v` — leave `J9` Pin 1 `VTREF` unconnected!):**
  - `J9 Pin 3` (or `5`, `GND`) `<->` **PSoC `GND`**
  - `J9 Pin 4` (`TCK`) `<--` **`P12[4]`**
  - `J9 Pin 2` (`TMS`) `<--` **`P12[5]`**
  - `J9 Pin 8` (`TDI`) `<--` **`P12[6]`**
  - `J9 Pin 6` (`TDO`) `-->` **`P12[7]`**
  - `J9 Pin 10` (`nSRST`, optional) `<--` **`P12[2]`**
- **Kali Linux Commands (CY8CKIT-050B `J2` -> `/dev/ttyACM0`, ESP32-D stays on `/dev/ttyUSB0`):**
  ```bash
  # 1. Select P12 3.3V/5V-tolerant SIO bus & switch PSoC into OpenOCD remote_bitbang mode:
  python3 ~/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --port /dev/ttyACM0 bus-io sio5v
  python3 ~/lpc1788_workspace/psoc5lp_coproc/psoc_cli.py --port /dev/ttyACM0 usb-mode bitbang

  # 2. Terminal A — Bridge /dev/ttyACM0 to local TCP :3335 for OpenOCD:
  socat TCP-LISTEN:3335,reuseaddr,fork FILE:/dev/ttyACM0,raw,echo=0

  # 3. Terminal B — Attach OpenOCD to the i.MX6DL via J9:
  openocd -c "adapter driver remote_bitbang" \
          -c "remote_bitbang host 127.0.0.1" \
          -c "remote_bitbang port 3335" \
          -f target/imx6.cfg
  ```
- **Restore RPC Mode Later:** Hold **`SW2` (`P6[1]`)** on CY8CKIT-050B for 1 second (or send `'Q'`) to return to `USB_MODE_RPC` for the LPC1788.

---

## 4. Captured `Bonanza U-Boot >` Environment & eMMC Memory Map

### eMMC (`mmc dev 3` / `/dev/mmcblk0`) Layout (512-byte sectors)
| Region | Hex Start Block | Decimal Block | Block Count (Hex / Dec) | Size | Notes |
|---|---:|---:|---:|---:|---|
| **U-Boot** | `0x0` | `0` | `0x1000` (`4,096`) | 2 MiB | `ubootblockstart=0`, `ubootblockcount=1000` |
| **U-Boot Env** | `0x1000` | `4,096` | `0x200` (`512`) | 256 KiB | `envblockstart=1000`, `envblockcount=200` |
| **Kernel Slot 1 (`Image 1`)** | `0x1200` | `4,608` | `0x10000` (`65,536`) | 32 MiB | `Linux-BSP10.15-CC2.1.12.9` (16,661,220 B, active) |
| **Kernel Slot 2 (`Image 2`)** | `0x11400` | `70,656` | `0x10000` (`65,536`) | 32 MiB | `Linux-BSP10.15-CC2.1.12.8` (built-in fallback slot!) |
| **Linux Partitions** | — | — | `p1 p2 p3 p4 < p5 p6 >` | ~3.68 GiB | User data / app / config partitions on `mmcblk0` |

### Key U-Boot Variables (`printenv` Snapshot)
```text
bootdelay=1
baudrate=115200
loadaddr=0x10900000
splashimage=10800000
ethact=FEC0
ethaddr=48:65:EE:22:41:C2
btaddr=48:65:EE:22:41:C3
ipaddr=192.168.1.88
serverip=192.168.1.100
netmask=255.255.255.0
bootargs_mmc=set bootargs console=${console} video=${video} eth=${ethaddr} bt=${btaddr} ${resetbutton} boot_image=${boot_image} hardware_revision=${hardware_revision} ip=off
bootflash1=set boot_image 1; run bootargs_mmc; mmc dev 3; mmc read ${loadaddr} ${kernel1blockstart} ${kernel1blockcount}; bootm; || run bootflash2;
bootflash2=set boot_image 2; run bootargs_mmc; mmc dev 3; mmc read ${loadaddr} ${kernel2blockstart} ${kernel2blockcount}; bootm; || run bootflash1;
```

> **U-Boot Typing Rule (CRITICAL):** Always type/paste **one single line at a time** into `Bonanza U-Boot >` and **never use double quotes** around `set bootargs ...` (fast multi-line pasting overflows U-Boot's RX FIFO and an unclosed `"` locks the parser until reboot).

---

## 5. Complete Step-by-Step Unlock, Root Shell & Bench Integration Plan

### Phase 1 — Inspect U-Boot Capabilities & Diagnose `rdinit=/bin/sh` Silence (DO THIS NEXT)
Reboot the CaptionCall and stop at `Bonanza U-Boot >`. Type these **one line at a time**:

1. **List all built-in U-Boot commands** (check for `tftp`, `tftpput`, `usb`, `fatls`, `ext2ls`, `md`, `mw`, `mmc`):
   ```text
   help
   ```
2. **Test `rdinit=/bin/sh` with verbose kernel output (`loglevel=8`)** so we see what happens immediately after `DVFS driver module loaded`:
   ```text
   set boot_image 1
   run bootargs_mmc
   set bootargs ${bootargs} loglevel=8 rdinit=/bin/sh
   mmc dev 3
   mmc read 0x10900000 1200 10000
   bootm 0x10900000
   ```
3. **Also check `ttymxc1` RX in normal Linux boot:** Let it boot normally once to `(none) login:` and type `root` + Enter.
   - **If characters DO echo at `(none) login:`** -> Linux `ttymxc1` RX works fine, and `rdinit=/bin/sh` simply didn't exist at `/bin/sh` or lacked `/dev/console` setup (check `rdinit=/bin/busybox` or `rdinit=/sbin/init` / `single` / external rootfs!).
   - **If characters do NOT echo at `(none) login:`** -> Linux `imx-uart.1` has RX pinmux/flow-control or `getty` restriction even though U-Boot RX works! In that case, **Phase 2 (U-Boot TFTP/USB RAM-boot)** bypasses the vendor initramfs completely!

---

### Phase 2 — Cleanest Zero-Risk Unlock: Boot Your Own Root Shell or External USB Rootfs From U-Boot
Because `Bonanza U-Boot >` is **completely unlocked** (`mmc read`, `bootm`, `FEC0` Ethernet, no HAB secure-boot lockout observed), you have **two clean paths to full root** without touching `Image 1`:

#### Path 2A — If `rdinit=/bin/sh` (or `rdinit=/bin/ash` / `single`) Drops to `#`:
Once at `#`, first check whether `imx2-wdt` is ticking (if it reboots at 60 s, start a background keepalive loop immediately after boot):
```sh
mount -t proc proc /proc
mount -t sysfs sysfs /sys
mount -t devtmpfs devtmpfs /dev 2>/dev/null || true
# Only run if watchdog is ticking and reboots at 60s:
# (while true; do printf '\0' > /dev/watchdog; sleep 20; done) &
ls -la / /etc /etc/init.d
cat /proc/partitions
```

#### Path 2B — Direct External USB Rootfs Boot (Zero eMMC Modification!)
Notice from your boot log that **`usb-storage` is compiled straight into the stock `3.0.35` kernel**! You can format a USB flash drive as `ext3`/`ext4` on Kali, place a **Debian `armhf`** root filesystem (or minimal BusyBox `/sbin/init` shell) on partition 1 (`/dev/sda1`), plug it into the CaptionCall's USB port, and boot the stock kernel straight onto your USB drive from `Bonanza U-Boot >` (RAM-only test, zero eMMC writes!):
```text
set boot_image 1
run bootargs_mmc
set bootargs ${bootargs} root=/dev/sda1 rootwait rw init=/bin/sh
mmc dev 3
mmc read 0x10900000 1200 10000
bootm 0x10900000
```
*(Note: Because the stock kernel has an embedded `initramfs`, verify whether `/init` checks `root=` or whether booting a small standalone `uImage` / patched `initramfs` via **`tftp 0x10900000`** over Ethernet `FEC0` is cleaner. Checking `help` in Phase 1 tells us immediately if `tftp` is compiled in!)*

#### Path 2C — Dump `Image 1` Directly From U-Boot Over Ethernet or Serial (If Needed)
If `tftp` / `tftpput` or `usb` is present in `help`, you can pull the exact 15.9 MB `Image 1` (`0x10900000`, `16,661,220` bytes) straight onto Kali (`10.0.0.1`), extract its embedded `initramfs` (`binwalk` / `cpio`), inspect `/init`, `/etc/shadow`, and `/etc/init.d/*`, and patch out the CaptionCall Qt app & login lock **offline on Kali** before testing it in RAM via `tftp` + `bootm`!

---

### Phase 3 — Mandatory Non-Destructive eMMC Backup (Before Writing ANY Flash Block)
Once you have a root Linux shell (via Phase 2A, 2B, or 2C), mount a USB drive (`/dev/sda1`) or bring up Ethernet (`eth0` = `10.0.0.3/24`) and back up every critical eMMC region to Kali **before modifying a single sector**:

```sh
# Bring up Ethernet on bench LAN (10.0.0.3 -> Kali 10.0.0.1 / LPC1788 10.0.0.2)
ifconfig eth0 10.0.0.3 netmask 255.255.255.0 up
ping -c 2 10.0.0.1

# Backup U-Boot (2 MiB), Env (256 KiB), Image 1 (32 MiB), Image 2 (32 MiB)
dd if=/dev/mmcblk0 bs=512 skip=0     count=4096  of=/tmp/uboot_factory.bin
dd if=/dev/mmcblk0 bs=512 skip=4096  count=512   of=/tmp/uboot_env_factory.bin
dd if=/dev/mmcblk0 bs=512 skip=4608  count=65536 of=/tmp/image1_CC2.1.12.9.uImage
dd if=/dev/mmcblk0 bs=512 skip=70656 count=65536 of=/tmp/image2_CC2.1.12.8.uImage

# Stream backups cleanly off to Kali (run `nc -l -p 9001 > image1.uImage` on Kali):
# dd if=/dev/mmcblk0 bs=512 skip=4608 count=65536 | nc 10.0.0.1 9001
```

---

### Phase 4 — Safe A/B Custom Image & Watchdog-Safe Debian `armhf` Setup
Because your board has **dual A/B kernel slots (`Image 1` and `Image 2`)**:
1. **Keep `Image 1` (`0x1200`) untouched as your factory backup** while testing, OR test patched images in RAM (`tftp 0x10900000 ...; bootm`) first!
2. On Kali, unpack the `uImage` (`dd bs=64 skip=1`) -> extract the embedded `initramfs` (`cpio -idmv`) -> disable the proprietary CaptionCall UI auto-launch, keep a lightweight watchdog feeder daemon (or kernel watchdog support for `imx2-wdt` 60 s `nowayout=1`), and add a clean script that mounts `/dev/sda1` (your 32 GB Debian `armhf` USB/SD drive) and `switch_root` / `chroot`s into it.
3. Build the external **Debian `armhf`** rootfs on Kali (using `qemu-user-static` + `debootstrap --arch=armhf`, compatible with kernel `3.0.35` ABI — e.g., Debian Jessie/Stretch `armhf` or static/older glibc matching `3.0.35`, since newer Debian Bookworm glibc requires Linux `>= 3.2`!):
   > **CRITICAL KERNEL ABI NOTE:** Your stock kernel is **`Linux 3.0.35`**. Modern Debian Bookworm/Trixie `glibc` requires kernel `>= 3.2` and will fail with `FATAL: kernel too old`! Use either:
   > - **Debian 8 (Jessie) / Debian 9 (Stretch) `armhf`** (or Alpine/Buildroot `armhf` compiled for `3.0.35`), **OR**
   > - Boot a **newer mainline/Freescale i.MX6DL Linux kernel** (4.x/5.x/6.x) from U-Boot via TFTP/eMMC if you want modern Debian Bookworm/Kali `armhf`!
4. Configure **Xorg `fbdev`** for the verified **`1024 × 600`** panel (`/dev/fb0`), **`evdev`** for **`ft5x06`** (`/dev/input/event2`), and Parker Reed's C daemon for `imx-keypad` (`input1`), `rotary-encoder` (`input3`), and `gpio-keys` (`input0`).

---

### Phase 5 — Full Integration Into Your LPC1788 + PSoC 5LP + RingNet C50 Bench
Once the CaptionCall 67TB is running Linux with Ethernet (`10.0.0.3/24`) and USB Host:

1. **Ethernet Bench Network (`10.0.0.x/24`):**
   - `10.0.0.1` — Kali Linux Build Host
   - `10.0.0.2` — LPC1788 OEM Base Board Rev C (NuttX 13.1.1: Telnet `:23`, HTTP `:80`, GDB `:3333`, SUMP `:9999`)
   - `10.0.0.3` — **CaptionCall 67TB** (`1024×600` 7" Dual-Core Linux Workstation & Display)
   ```sh
   # From the 7-inch 1024x600 CaptionCall screen:
   telnet 10.0.0.2 23                                 # Control RingNet C50 (ringtool.elf) & LPC1788 NSH
   curl -o /tmp/lpc.bmp http://10.0.0.2/screen.bmp    # Mirror LPC1788 480x272 screen live
   gdb-multiarch fw.elf -ex "target remote 10.0.0.2:3333"
   ```
2. **Direct USB Host Integration (Built Into Stock Kernel!):**
   - Because **`ftdi_sio`** is already built into the 67TB kernel, plugging the LPC1788 FTDI UART0 USB cable into the 67TB gives direct `/dev/ttyUSB0` serial access to NuttX NSH without even needing Ethernet!
   - Plugging the **CY8CKIT-050B `J2`** USB port into the 67TB (with `cdc_acm` module or newer kernel) lets you run **`psoc_cli.py`** (`DMM`, `Scope`, `LA16`, `Universal Probe`) right on the 7-inch `1024×600` display.
3. **Out-of-Band Serial Recovery Link:**
   - Keep `CaptionCall J5 (1, 3, 4)` wired to **`LPC1788 J15 (1, 8, 7)`** (`UART2` `470Ω` protected) whenever you aren't using the ESP32-D bridge, so the LPC1788 can monitor/recover the 67TB standalone via `uartmon.elf`.
4. **Unbrick Insurance via Live `J9` (2×5 ARM JTAG):**
   - Because `J9` is live on your board, switching CY8CKIT-050B to **`USB_MODE_BITBANG`** (`psoc_cli.py usb-mode bitbang`) lets OpenOCD (`target/imx6.cfg`) halt the i.MX6DL cores and recover DDR3/eMMC if an experiment ever fails to boot.

---

## 6. Critical Safety Checklist
1. **Never connect `J5` `VCC` (or `J15-2`)** — power the CaptionCall strictly from its 12 V DC barrel adapter.
2. **Always put a `470Ω` resistor** in series when testing unknown serial/JTAG lines (already built into LPC1788 `J15-7/8`).
3. **Never run `saveenv`** in `Bonanza U-Boot >` while experimenting — keep `bootargs` changes temporary in RAM until verified.
4. **Paste one line at a time** into `Bonanza U-Boot >` without double quotes around `set bootargs`.
5. **Respect `imx2-wdt` (`timeout=60s, nowayout=1`)** and the **`Linux 3.0.35` glibc ABI limit** (`>= 3.2` required by modern Bookworm glibc unless using Jessie/Stretch/Buildroot or booting a newer i.MX6DL kernel).
6. **Always back up `Image 1` (`blk 4608`) and `Image 2` (`blk 70656`)** before writing to `/dev/mmcblk0`.
