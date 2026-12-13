# CaptionCall 67TB (`CapCall Bonanza Board V1`) — Complete Connection, Instrumentation & RAM-Boot Guide

**Workspace:** [`/home/bg9211014/lpc1788_workspace`](file:///home/bg9211014/lpc1788_workspace)  
**Target Hardware:** `© 2015 CAPTIONCALL` · `CapCall Bonanza Board V1` (`hardware_revision=5`, `Serial: 191851d4ea9957c5`)  
**Verified Status:** Full factory eMMC backups (`boot0`, `boot1`, MBR, `p1..p6`) verified by SHA-256; HAB Secure Boot **unfused (`imxotp read 6 = 0x0`)**; live IOMUXC & hardware audit completed.

---

## 1. Verified Hardware & Silicon Map

> **Hardware Corrections (Verified Against PCB Photos & Live Boot Audit):**
> - **No populated USB port exists on this board:** Look closely at [IMG_20261209_173208858.jpg](file:///home/bg9211014/lpc1788_workspace/IMG_20261209_173208858.jpg) — the shrouded black rectangular part next to tactile button `S1` is **`F1`** on the RJ11 telecom/DAA line isolation circuit (beside `C159`/`C141`), and **`J22`** along the right PCB edge is an **unpopulated** 5-pin Micro-USB OTG footprint. Even though the i.MX6 SoC enumerates internal EHCI controllers in `dmesg`, **do not plan around USB flash drives or direct USB-host cabling on this board** — use **Ethernet (`10.0.0.0/24`) + TFTP/NFS** for RAM work and internal eMMC `/dev/mmcblk0p6` (`3.62 GiB`) for persistent storage.
> - **Unpopulated Headers:** `J12` (microSD slot), `J19` (5-pin inline header beside `J5`), `J9` (2×5 ARM JTAG), and `J22` (Micro-USB OTG) are unpopulated PCB pads/footprints.
> - **No `pca953x` GPIO Expanders on Rev 5:** Stock kernel probes for `pca953x` at `0x20..0x22` fail on `hardware_revision=5` because this revision drives LEDs, keypad, rotary encoder, hookswitch, and ringer on **native i.MX6 GPIOs** (mapped in [imx6dl-captioncall-bonanza.dts](file:///home/bg9211014/captioncall_hw_audit/imx6dl-captioncall-bonanza.dts)).

### 1.1 Verified Silicon, Peripherals & eMMC Layout

| Subsystem | Live-Verified Hardware / Address | Notes |
|---|---|---|
| **SoC** | **NXP i.MX6 DualLite (`i.MX6DL`)** · 2× Cortex-A9 (`412fc09a` r2p10) @ `792 MHz` | `512 KiB` PL310 L2 cache, CAAM hardware crypto/RNG, SNVS RTC (`rtc0`), `imx2-wdt` (`60 s`, `nowayout=1` in stock `3.0.35`) |
| **Memory** | **1 GB DDR3** (`U12`/`U13`, `396 MHz`, `896 MB` Linux lowmem) | Load kernel at `0x10900000` (uncompressed `entry 0x10008000`), ramdisk at `0x14000000` |
| **HAB Security** | **`imxotp read 6 = 0x0`** (**UNFUSED / OPEN**) | No signature lock; boots unsigned kernels, appended DTBs, and initramfs images |
| **eMMC (`U32`)** | **`SanDisk SDIN7DP2-4G` (`SEM04G`, `3.68 GiB`)** on `usdhc4` (`mmc1` / U-Boot `mmc dev 3`) | Partitions: `p1` U-Boot (`2 MiB`), `p2` Env (`256 KiB`), `p3` Slot 1 Factory (`Linux-BSP10.15-CC2.1.12.9`, `32 MiB`), `p4` Ext, `p5` Slot 2 (`32 MiB`, `6.6.164` test slot), `p6` Data (`3.62 GiB`), plus `boot0`/`boot1` (`2 MiB` each) |
| **Ethernet** | **`FEC0`** + **`Davicom DM9161A` (`U18`)** (`100/Full`, shielded RJ45 beside `J7`) | Factory `ethaddr=48:65:EE:22:41:C2` (stored in `p2` env); bench IP `10.0.0.3/24` |
| **Wi-Fi & BT** | **Ampak Broadcom `BCM4330`** (shielded module) | SDIO Wi-Fi on `mmc0` (`usdhc3`); Bluetooth UART on `ttymxc0` (`uart1`), `btaddr=48:65:EE:22:41:C3` |
| **Display & Touch** | `1024×600@60` LVDS `RGB666` panel + **FocalTech `FT5x06`** (`i2c 0x38`, `J1527FPCV1-67T`) | Touch FPC pinout silkscreened on ribbon: `1:NC 2:VDD 3:NC 4:GND 5:INT 6:NC 7:NC 8:SCL 9:SDA 10:REST` |
| **Audio & UI Controls** | **`SGTL5000`** (`i2c1 0x0a`), `imx-keypad`, `rotary-encoder`, `gpio-keys`, `bonanza-ringer`, 8× native GPIO LEDs | Handset/speakerphone audio routes through `AUD5`/`imx-ssi.1`; BT voice through `AUD4`/`imx-ssi.2` |

---

## 2. Non-Negotiable Bench Safety Rules

1. **Power Only From the 12 V DC Adapter (`J7`):** Always power the CaptionCall 67TB through its `12 V` DC barrel jack (`J7`). **Never** connect `J5` VCC or `J9` Pin 1 (`VTREF 3.33 V`) to host USB-UART bridges, LPC1788 `+3.3 V`, or PSoC 5LP power pins — common **`GND`** plus signal lines only.
2. **RAM-Only Until Verified:** Test every kernel and rootfs via TFTP/RAM `bootm` first. Keep factory **`mmcblk0p3` (`Image 1`: `Linux-BSP10.15-CC2.1.12.9`)** untouched as your guaranteed fallback slot. [bonanza_bench.py](file:///home/bg9211014/lpc1788_workspace/bonanza_bench.py) explicitly rejects `saveenv`, `mmc write`, `mmc erase`, `mw.`, and `nm `.
3. **Never Run PSoC 5LP `AUTO` / `UniProbe` Against the Phone:** `SENSE`/`AUTO` applies pull-ups/downs and active clock/reset protocol scans. Use the CY8CKIT-050B against the 67TB **exclusively for passive instrumentation** (Dual-SAR Scope, DMM, 16-ch SUMP Logic Analyzer) or intentional `J9` OpenOCD recovery.
4. **Keep `±12 V` RS-232 Off the 67TB:** Never connect CY8CKIT-050B `P7` DB9 (`±12 V` RS-232) to `J5` (`3.3 V` LVTTL).
5. **Respect Host USB Devices & Serial Port Identity:** **Never** touch USB device `04b4:5682` (host wireless mouse dongle). Always address the CP2102 bridge via `/dev/serial/by-id/usb-Silicon_Labs_CP2102_USB_to_UART_Bridge_Controller_0001-if00-port0` rather than `/dev/ttyUSB0`, because the LPC1788's FTDI UART0 also enumerates as `/dev/ttyUSB*` when plugged in.

---

## 3. All Physical & Network Connection Methods

### Method 1 (Active / Fastest): `J5` UART via Bypassed ESP32 CP2102 (`EN -> GND`)

`J5` is the white 6-pin shrouded `0.1"` header near the bottom edge of the mainboard (`uart2`, `0x021E8000`, Linux `/dev/ttymxc1`, **`115200 8N1`**, `3.3 V` LVTTL, no flow control). Pin 1 is at the top-left of the connector beside `U32`, directly above the `GND5` test via.

| `J5` Pin | CaptionCall Signal | Wire to Bypassed ESP32 Dev Board (`EN` jumpered to `GND`) |
|---:|---|---|
| **1** | `GND` | `GND` |
| **3** | `RX` (`UART2 RX` into i.MX6) | `ESP32 RX0` *(straight-through: drives CP2102 `TXD`)* |
| **4** | `TX` (`UART2 TX` out of i.MX6) | `ESP32 TX0` *(straight-through: feeds CP2102 `RXD`)* |
| *(others)* | Power / reserved | **Do not connect (`3V3` / `5V` left open)** |

> **Why `EN -> GND` and straight-through `TX0/RX0`?**
> - Jumping **`EN` -> `GND`** holds the ESP32 silicon permanently in reset (high-Z), turning the board into a pure hardware **Silicon Labs CP2102** USB-to-UART adapter (`0` ESP32 boot banners on port open, no DTR reset drops, no software character-pacing glitches).
> - Because the ESP32 board's **`TX0`** pin traces to the CP2102's **`RXD`** (and **`RX0`** traces to **`TXD`**), `J5` typically wires straight-through (`ESP32 TX0 -> J5-4 TX`, `ESP32 RX0 -> J5-3 RX`). If a full phone power-cycle shows `0` received bytes with `probe --wait 30`, swap `TX0` and `RX0` at `J5-3`/`J5-4`.

- **Stable Linux Device Node:**
  `/dev/serial/by-id/usb-Silicon_Labs_CP2102_USB_to_UART_Bridge_Controller_0001-if00-port0`

---

### Method 2 (Best Permanent Bench Link): `J5` UART via LPC1788 `J15-7/8` (`UART2`, `/dev/ttyS1`)

For an integrated bench where your **LPC1788 (`10.0.0.2`)** permanently hosts the CaptionCall serial console over Ethernet without tying up a PC USB port or your ESP32-D:

- **Verified Base Board Strapping (`OEM_Base_Board_rev_C` Sheet 9, `U11` `74HC4052`):** Keep all three factory **`JP6` (`2×3`) jumpers CLOSED (`1-2`, `3-4`, `5-6`)** so LPC1788 `UART2` (`/dev/ttyS1`, hardware 16550 FIFO) routes cleanly to `J15-7` and `J15-8` through built-in **`470 Ω`** protection resistors (`R100`/`R101`).

| LPC1788 `J15` Pin | LPC1788 Net | CaptionCall `J5` Pin | Notes |
|---:|---|---:|---|
| **`J15-1`** | `GND` | **`J5-1`** (`GND`) | Common `GND` |
| **`J15-7`** | `P0.11` (`UART2 RX`, `R100 470 Ω`) | **`J5-4`** (`TX`) | `3.3 V` LVTTL (`115200 8N1`) |
| **`J15-8`** | `P0.10` (`UART2 TX`, `R101 470 Ω`) | **`J5-3`** (`RX`) | `3.3 V` LVTTL (`115200 8N1`) |
| *(leave open)* | `J15-2` (`+3.3 V`) | *(leave open)* | Never bridge power rails |

*(Note: When `J15-7/8` is dedicated to `J5`, wire any ESP32-D module to RingNet C50 `CN2` or a PC USB hub instead.)*

---

### Method 3: Ethernet Bench LAN (`FEC0` / Shielded RJ45 <-> `10.0.0.0/24`)

All three major bench hosts share one `10.0.0.0/24` subnet via the shielded RJ45 Ethernet jack beside `J7` (`Davicom DM9161A` `U18`):

| Host | Interface | Static IP / Subnet | Active Services / Role |
|---|---|---|---|
| **Kali Linux PC** | `eth0` | `10.0.0.1/24` | `tftpd-hpa` UDP `:69` (`tftpd-hpa.socket`), optional NFS server (`CONFIG_ROOT_NFS=y` in `6.6.164`) |
| **LPC1788 Bench** | `eth0` | `10.0.0.2/24` | NuttX NSH Telnet `:23`, HTTP `:80`, GDB `:3333`, hosts CY8CKIT-050B + Wi-Spy (`J22`) |
| **CaptionCall 67TB** | `FEC0` (`eth0`) | `10.0.0.3/24` | U-Boot `tftpboot`, RAM-shell Telnet `:23` & `nc` `:4444` |

**Critical Ethernet & TFTP Rules:**
- **TFTP Root Directory:** `tftpd-hpa` serves **`/var/lib/tftpboot/`** (root-owned; stage builds in user-writable `/srv/tftp/`, then copy with `sudo cp`).
- **Deterministic MAC Address:** Stock U-Boot stores `ethaddr=48:65:EE:22:41:C2` and `btaddr=48:65:EE:22:41:C3` in `mmcblk0p2` (`48:65:EE` is the Ampak OUI used sequentially by CaptionCall for both interfaces). Always keep **`eth=${ethaddr}`** in `bootargs` (automatically included by `run bootargs_mmc` and `bonanza_bench.py boot-66`); dropping it forces kernel `3.0.35` to invent a random locally-administered MAC (`1e:ed:...`) that breaks static ARP assumptions.
- **NFS-Root Replacement (Since USB Is Unpopulated):** `uImage-6.6-bonanza` is already built with **`CONFIG_ROOT_NFS=y`**, `CONFIG_NFS_FS=y`, and `CONFIG_IP_PNP=y`, making Ethernet NFS-root from `10.0.0.1` the cleanest zero-flash way to iterate on full Debian/Alpine root filesystems.

---

### Method 4: Passive Instrumentation via CY8CKIT-050B PSoC 5LP (`J2`)

Keep your CY8CKIT-050B plugged into either your PC (`psoc_cli.py`) or LPC1788 `J22` (`PSOC LAB`) for **passive diagnostics** on `J5` or power/reset rails (remember **Prime Directive #3: never run `AUTO`/`UniProbe`**):

- **Dual-SAR Oscilloscope (`P3[6]` CH1, `P3[7]` CH2 + `GND`):** Captures up to `781.5 kS/s` (`4096` pts, `SAVE CSV`) across `J5` TX/RX to distinguish UART clock gating (idle high) from reset/brownout (glitches/low).
- **Precision 20-bit DMM (`P0[6]` `+`, `P0[7]` `-` + `GND`):** Verifies idle logic levels (`~3.33 V` TX idle) before connecting adapters. Keep `P0[2]` and `P0[4]` (SAR bypass capacitors) untouched.
- **16-Channel SUMP Logic Analyzer (`P4[0..7]`, `P5[0..7]`):** Run `python3 psoc5lp_coproc/psoc_cli.py usb-mode sump` (or via `PSOC LAB`) and open in PulseView to protocol-decode `115200 8N1` UART frames with exact timestamps. (Hold `SW2` (`P6[1]`) for `1 s` afterward to restore `USB_MODE_RPC`.)
- **Why PSoC `v2.2` `P12[6..7]` Is Not Used as Your Primary Console Bridge:** The software bit-bang UART in [digital_lab.c](file:///home/bg9211014/lpc1788_workspace/psoc5lp_coproc/digital_lab.c#L114-L157) disables interrupts and runs synchronously inside RPC polls without a background RX FIFO, so continuous kernel boot logs drop bytes. Also verify CY8CKIT-050B `J10`/`J11` jumpers select `3.3 V` (never `5 V`) before hooking `P4`/`P5` or any PSoC I/O directly to `3.3 V` CaptionCall logic.

---

### Method 5: Unpopulated Recovery Pads (`J9` ARM JTAG & `SW1` / `J22`)

Even if `p1` (U-Boot) or `p5` were misflashed later, `imxotp read 6 = 0x0` (open HAB) plus two board-level recovery paths protect the unit:

- **`J9` ARM JTAG (`2×5` `0.1"` unpopulated pads above `SW1`, buffered by `U29` `SN74LVC244A` @ `3.33 V`):**
  - Silkscreen bottom-right square pad is Pin `1` (`1=VTREF 3.33 V [Do Not Power Target]`, `3/5=GND`, `2=TMS`, `4=TCK`, `6=TDO`, `8=TDI`, `10=nSRST`).
  - Directly compatible with OpenOCD via CY8CKIT-050B `psoc_cli.py usb-mode bitbang`.
- **`SW1` Boot Mode DIP Switch (`CTS 219`, 2-pos) & `J22` Unpopulated Micro-USB OTG Pads:**
  - Factory setting inspected in [IMG_20261209_173208858.jpg](file:///home/bg9211014/lpc1788_workspace/IMG_20261209_173208858.jpg): **`1=ON, 2=OFF`** (`BOOT_MODE[1:0]` normal internal eMMC boot). Switching to Serial Downloader mode (`01b`) pairs with the unpopulated `J22` USB OTG pads for NXP `uuu` RAM recovery.

---

## 4. Proven RAM-Boot Workflow & Key Root-Cause Findings

### 4.1 Why Earlier Dec 11 `bonanza.combo` / Debian BusyBox 1.38 Runs Went Silent After `IP-Config`
1. **`GLIBC` ABI / Syscall Mismatch on Kernel `3.0.35`:** Debian `busybox-static 1:1.38.0` ([ramroot/bin/busybox](file:///home/bg9211014/lpc1788_workspace/dumping-ground-main/bonanza_hacks/ramroot/bin/busybox)) carries **`NT_GNU_ABI_TAG: OS: Linux, ABI: 3.2.0`** and `VFPv3 + NEONv1`, and `qemu-arm -strace` shows startup syscalls `getrandom()`, `statx()`, `rseq()`, and `socket(AF_INET6)` which `3.0.35` lacks (`qemu-arm` masked this locally by translating to the host 6.x kernel). Use static `SYSV` BusyBox v1.31.0 ([captioncall_ramonly/busybox](file:///home/bg9211014/lpc1788_workspace/captioncall_ramonly/busybox)) instead.
2. **Broken `init` Script & `cpio` Overlays:** [ramroot/init](file:///home/bg9211014/lpc1788_workspace/dumping-ground-main/bonanza_hacks/ramroot/init) called `log` on line 13 before defining `log()` on line 15 and never logged to `/dev/kmsg`, while packaging `/dev/` and overwriting `/sbin/init`.
3. **Stock `3.0.35` Ramdisk Constraints:** `CONFIG_RD_GZIP` is disabled in the stock kernel — external initramfs for `3.0.35` **must** be uncompressed `070701` `newc` cpio (`-C none`).
4. **No U-Boot Hexpatch Needed for Mainline `6.6.164`:** Inspecting [mmcblk0p1_uboot.bin](file:///home/bg9211014/captioncall_backups/mmcblk0p1_uboot.bin) proves U-Boot's slot version check simply runs `sscanf` for `Linux-BSP%d.%d-CC%d.%d.%d.%d` against the 32-byte `mkimage -n` Image Name. Wrapping a final `p5` kernel with `-n "Linux-BSP99.0-CC9.9.9.9"` lets stock U-Boot auto-select Slot 2 (`p5`) while keeping factory Slot 1 (`p3`) intact as an automatic fallback (note that `bootflash2` passes only one address to `bootm`, so final standalone `p5` auto-boot should embed its initramfs or mount `/dev/mmcblk0p6` directly).

### 4.2 Running `bonanza_bench.py` (Strictly RAM-Only)

Stage the two TFTP images into `tftpd-hpa`'s root once:

```bash
sudo cp /srv/tftp/uRamdisk-ramonly.uimage /srv/tftp/uImage-6.6-bonanza /var/lib/tftpboot/
```

Then run [bonanza_bench.py](file:///home/bg9211014/lpc1788_workspace/bonanza_bench.py):

- **Verify bypassed CP2102 TX/RX across a reset (no TFTP required):**
  ```bash
  python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py probe --wait 30
  ```
- **Boot mainline Linux `6.6.164` + universal RAM shell (TFTP `uImage-6.6-bonanza` + `uRamdisk-ramonly.uimage`):**
  ```bash
  python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py boot-66
  ```
  *(Pass `--from-p5` to read `uImage-6.6-bonanza` from `p5` `0x11400` instead of TFTP, or `--at-prompt` if already stopped at `Bonanza U-Boot >`.)*
- **Boot factory `3.0.35` from `p3` + universal RAM shell:**
  ```bash
  python3 /home/bg9211014/lpc1788_workspace/bonanza_bench.py boot-30
  ```
- **Connect once `SHELL LIVE` appears:**
  - `telnet 10.0.0.3` (port `23`)
  - `nc 10.0.0.3 4444` (scriptable root shell)
  - Direct interactive `/bin/rsh` on `J5` serial after `bonanza_bench.py` exits.

---

## 5. Verified Local Backups & Workspace Artifact Map

| Path | Contents & Verification |
|---|---|
| [SHA256SUMS.txt](file:///home/bg9211014/captioncall_backups/SHA256SUMS.txt) | Verified (`OK`): `mmcblk0boot0.bin` (`2 MiB`), `mmcblk0boot1.bin` (`2 MiB`), `mmcblk0_mbr_1mb.bin` (`1 MiB`), `mmcblk0p1_uboot.bin` (`2 MiB`), `mmcblk0p2_env.bin` (`256 KiB`), `mmcblk0p3_img1.bin` (`32 MiB`), `mmcblk0p5_img2.bin` (`32 MiB`) |
| [SHA256SUMS_p6.txt](file:///home/bg9211014/captioncall_backups/SHA256SUMS_p6.txt) | Verified (`OK`): `mmcblk0p6_data.bin` (`3.7 GiB` / `3,889,690,112` B), SHA-256 `21d7a945f6c2daa500c46dd29f4a2731539372b1d557fea796f60aa63e7ce639` |
| [live_hw_audit.txt](file:///home/bg9211014/captioncall_hw_audit/live_hw_audit.txt) & [imx6dl-captioncall-bonanza.dts](file:///home/bg9211014/captioncall_hw_audit/imx6dl-captioncall-bonanza.dts) | Full `3.0.35` hardware/IOMUXC/I²C/GPIO audit (`iomuxc_dump.txt`, `iomuxc_active_pads.txt`) and compiled mainline `.dtb` |
| [uImage-6.6-bonanza](file:///home/bg9211014/captioncall_os/uImage-6.6-bonanza) | Compiled Linux `6.6.164` ARMv7 `uImage` (`9,667,477` B) with DTB appended (`CONFIG_ARM_APPENDED_DTB=y`, `CONFIG_SERIAL_IMX_EARLYCON=y`, `CONFIG_ROOT_NFS=y`, `CONFIG_DRM_IMX=y`, `CONFIG_DRM_ETNAVIV=y`) |
| [uRamdisk-ramonly.uimage](file:///home/bg9211014/lpc1788_workspace/captioncall_ramonly/uRamdisk-ramonly.uimage) | Universal RAM-only `newc` cpio (`1,155,136` B, built by [build_uramdisk.py](file:///home/bg9211014/lpc1788_workspace/captioncall_ramonly/build_uramdisk.py)), compatible with both `3.0.35` and `6.6.164` |
| [bonanza_bench.py](file:///home/bg9211014/lpc1788_workspace/bonanza_bench.py) | Safe strictly RAM-only boot/probe driver (`/tmp/bonanza_probe.log`, `/tmp/bonanza_boot30.log`, `/tmp/bonanza_boot66.log`) |
