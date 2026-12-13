# CaptionCall 67TB (`CapCall Bonanza Board V1`) — Complete Hardware Reverse-Engineering Dossier, Live Query Toolkit & Custom Full-Feature Linux Master Blueprint

**Document Class:** Master Hardware & Custom Linux Engineering Specification  
**Last Verified Live:** 2026-12-10  
**Unit Under Test:** `© 2015 CAPTIONCALL` · `CapCall Bonanza Board V1` (`hardware_revision=5`)  
**Current Access State:** **FULL LIVE `uid=0(root)` ACHIEVED** (RAM-only `tftpboot` static ARMv7 `musl` BusyBox `uRamdisk` overlay on `10.0.0.3:4444`, zero eMMC writes, **HAB Secure Boot UNFUSED `imxotp read 6 = 0x0`**)

---

## Purpose of This Document

This specification serves two roles:
1. **Authoritative Knowledge Base:** Consolidates every live-verified silicon, bus, memory, eMMC, debug-header, bootloader, and kernel fact captured directly from this exact CaptionCall 67TB unit (correcting generic web guides that describe other revisions).
2. **Self-Contained Expert & Query Blueprint:** Gives any embedded Linux engineer (or AI technical specialist) both the **live recon scripts** to extract every remaining board-level register/GPIO/pinmux/firmware fact directly from the running board, and the **complete architecture** to build a maximally versatile custom Linux OS utilizing **100% of the hardware** (display, touch, GPU, VPU, audio handset/speaker, Wi-Fi, Bluetooth, Ethernet, USB Host, keypad, rotary dial, hookswitch/ringer, 8 RGB/status LEDs, PWM backlight, CAAM crypto, RTC, thermal, and 3.68 GiB eMMC).

---

## 1. Live-Verified Hardware & Silicon Architecture

> **Critical Warning vs Generic Guides:** Several online teardowns describe an i.MX6 **Quad** with an **`800×480`** LCD. Live boot logs from **this** board prove it is an **i.MX6 DualLite (`i.MX6DL`)** with a **`1024×600@60`** LVDS RGB666 panel and **unfused HAB security**. Always trust this table over generic specs.

### 1.1 SoC, Clocks, Memory & Security
| Subsystem | Verified Live Value | Mainline Linux 6.x Driver / Notes |
|---|---|---|
| **SoC** | **NXP i.MX6 DualLite (`i.MX6DL`)** · 2× ARMv7 Cortex-A9 (`412fc09a` r2p10) @ `792 MHz` (`3151.87 BogoMIPS`) | `mach-imx` (`imx6dl`), SMP, VFPv3, NEON, 7 PMU counters, 6 HW breakpoints |
| **L2 Cache** | `PL310 / l2x0` 512 KiB, 16-way (`CACHE_ID 0x410000c8`, `AUX_CTRL 0x02050000`) | Built-in `cache-l2x0` |
| **DRAM** | **1 GB DDR3** @ `396 MHz` (`896 MB` Linux lowmem: `640 MB + 256 MB`, `fbmem=28M`) | Full 1 GB usable (with `CONFIG_HIGHMEM` or `3G/1G` / `2G/2G` VMSPLIT) |
| **Clocks** | `PLL1=792M`, `PLL2=528M` (`pfd_400M`), `PLL3=480M`, `PLL4=786.432M` (audio), `PLL8=50M`, `IPG=66M`, `UART=80M`, `AHB=132M`, `AXI=198M`, `IPU=260M`, `USDHC1..4=198M` | `clk-imx6q` (standard i.MX6DL CCM) |
| **HAB Secure Boot** | **`imxotp read 6` = `0x0`** (**UNFUSED / OPEN**) | **Zero signature lock!** Boots any unsigned U-Boot, zImage, DTB, or initramfs |
| **HW Crypto & RNG** | **CAAM** (`0x0a16010000000100`, 2 job rings, `rng-caam`, AES/3DES/DES/HMAC-SHA256) | `caam`, `caam_jr`, `caam_alg`, `caam_rng` (accelerates WireGuard/SSH/TLS/dm-crypt) |
| **Thermal & PM** | `anatop_thermal` (`cal=0x5aa53a5f`), `vddcore/vddsoc/vddpu/vdd2p5/vdd1p1/vdd3p0` internal LDOs | `imx_thermal`, `cpufreq-dt` / `imx6q-cpufreq` |
| **Watchdog** | `imx2-wdt.0` (`0x020BC000`) · stock kernel forces `timeout=60s (nowayout=1)` | `imx2_wdt` (configurable in mainline; no forced `nowayout` unless desired) |
| **RTC** | `snvs_rtc` (`/dev/rtc0`) | `rtc-snvs` (battery/coin-cell backed real-time clock) |

### 1.2 Storage & Exact eMMC Partition Map (`SanDisk SDIN7DP2-4G` / `SEM04G`)
- **Controller:** `usdhc4` (`sdhci-esdhc-imx.3` -> Linux `mmc1`, U-Boot `mmc dev 3`), 8-bit DDR @ `52 MHz`, ADMA, `3,959,422,976` bytes (`3.68 GiB`).
- **Live `/proc/partitions` & U-Boot Block Map (512-byte sectors):**

| Device | 1 KiB Blocks | U-Boot Hex Start / Count | Approx Size | Role & Contents |
|---|---:|---|---:|---|
| `/dev/mmcblk0` | `3,866,624` | `0x0` | `3.68 GiB` | Raw eMMC user area + MBR partition table |
| `/dev/mmcblk0p1` | `2,040` | `0x0` / `0x1000` | `2.0 MiB` | **U-Boot** (`U-Boot 2009.08`, Mar 31 2017) |
| `/dev/mmcblk0p2` | `256` | `0x1000` / `0x200` | `256 KiB` | **U-Boot Environment** (`/etc/fw_env.config` points here) |
| `/dev/mmcblk0p3` | `32,768` | `0x1200` / `0x10000` | `32 MiB` | **Kernel Slot 1 (`Image 1`)**: `Linux-BSP10.15-CC2.1.12.9` (`16,661,220 B` uncompressed `uImage` + 13.7 MB embedded `initramfs`) |
| `/dev/mmcblk0p4` | `1` | — | Extended | MBR Extended partition container (`p5`, `p6`) |
| `/dev/mmcblk0p5` | `32,768` | `0x11400` / `0x10000` | `32 MiB` | **Kernel Slot 2 (`Image 2`)**: `Linux-BSP10.15-CC2.1.12.8` (**ideal safe A/B test slot!**) |
| `/dev/mmcblk0p6` | `3,798,525` | ext2/3/4 | **`3.62 GiB`** | **`/mnt/data`** — readable ext filesystem (`/bin`, `/database`, `/helpfiles`, `/photos`, `/scripts`, `/saved`, `/voice`, `/logs`, `/uploads`, `bonanza.log`) |
| `/dev/mmcblk0boot0` | `2,048` | eMMC HW boot0 | `2.0 MiB` | eMMC hardware boot partition 0 |
| `/dev/mmcblk0boot1` | `2,048` | eMMC HW boot1 | `2.0 MiB` | eMMC hardware boot partition 1 |

### 1.3 Every Peripheral Onboard (Full Hardware Utilization Matrix)
| Category | Verified Hardware / Stock Driver | Observed Addresses / Details | Mainline Linux 6.x Driver & Versatility |
|---|---|---|---|
| **Display (Primary)** | 7" **`1024×600@60`** LVDS (`LDB`, `RGB666`, `pixclk=64.998 MHz`, `IPU0 DI0`) | `mxcfb0`, `fbmem=28M`, `IPU_CONF=0x660` | `imx-drm` + `imx-ldb` + `panel-simple` (KMS/DRM, Wayland/Weston, Xorg modesetting, console) |
| **Display (Secondary)** | `imx-hdmi` core & PHY registered in board init | `imx-hdmi-soc-dai` probed | `dw-hdmi-imx` (check PCB routing in hardware audit; dual-head if wired) |
| **2D / 3D GPU** | Vivante GC880/GC320 (`Adding VIV`) | i.MX6DL integrated GPU | **`etnaviv`** + Mesa OpenGL ES 2.0 (smooth Wayland/compositing, SDL2, UI, shaders) |
| **Video Codec (VPU)** | Chips&Media `CODA960` + `mxc_vdoa` | `VPU initialized`, `mxc_vdoa` probed | **`coda`** V4L2 M2M (1080p H.264/MPEG4 HW decode/encode for streaming/cameras/video!) |
| **Touchscreen** | FocalTech **`ft5x06`** capacitive I²C touch | `J1527FPCV1-67T` (`2:VDD,4:GND,5:INT,8:SCL,9:SDA,10:RST`), `input2` | `edt-ft5x06` (native multitouch `libinput` / Wayland / Xorg!) |
| **Keypad Matrix** | Freescale **`imx-keypad`** (`KPP`) | `input1` (full telephone + function key matrix) | `imx_keypad` (remap keys as shortcuts, VT switch, workspace switch, macros, DTMF, numpad!) |
| **Rotary Encoder** | **`rotary-encoder.0`** | `input3` (physical front/side rotary dial) | `rotary_encoder` (volume, brightness, scroll wheel, SDR frequency tuning, scope timebase!) |
| **Buttons & Hook** | **`gpio-keys`** (`input0`) + **`bonanza-ringer`** (`input4`) | Physical switches, handset cradle hook, ringer | `gpio-keys` (handset lift/hangup automation, mute, power/sleep, custom daemon triggers!) |
| **8× Status & RGB LEDs** | `keypad_backlight_led`, `{blue,green,red}_caption_led`, `warning_led`, `speaker_{blue,red,green}` | `/sys/class/leds/*` (PWM/GPIO driven) | `leds-gpio` / `leds-pwm` (CPU/net/RF activity triggers, RGB alerts, keypad dim/glow!) |
| **PWM / Backlight** | i.MX6 PWM (`Adding PWMs`) | Controls 7" LCD backlight brightness | `pwm-imx27` + `pwm-backlight` (smooth `0–100%` dimming & idle screensaver) |
| **Audio Codec** | **NXP `SGTL5000`** rev 17 (`I²C 0-000a`) | `sgtl5000 <-> imx-ssi.1`, `PLL4=786.432 MHz`, `VDDD=1.2V`, `VDDA/VDDIO=3.3V` | `snd-soc-sgtl5000` + `fsl-ssi` + `imx-audmux` (handset earpiece/mic, speakerphone, line/HP, VoIP/SIP, synth, SDR audio!) |
| **Bluetooth Audio** | `bt-audio` (`bt-dai <-> imx-ssi.2`) | `imx_audmux_config: slave 6 master 4` | Full Bluetooth HFP/SCO/A2DP audio routing |
| **Ethernet** | **`FEC0`** (`48:65:EE:22:41:C2`) | Verified `100M` full-duplex in U-Boot & Linux (`10.0.0.3/24`) | `fec` (fast bench LAN, TFTP/NFS, SSH, VNC/RDP, GDB/OpenOCD bridge) |
| **Wi-Fi (SDIO)** | **Ampak Broadcom `BCM4330`** (`SD2` / `mmc0`) | High-speed SDIO `0001`, stock `wlc` | **`brcmfmac`** (modern WPA2/WPA3, AP hotspot mode, wireless workbench; pull NVRAM from stock!) |
| **Bluetooth** | **Broadcom `BCM4330B2`** (`48:65:EE:22:41:C3`) | `/bcm4330b2.hcd` (`36,156 B`) right in stock `/`!, HCI UART H4/BCSP/HCILL | **`hci_uart` (`btbcm`)** + BlueZ (BT keyboards, mice, audio headsets, BLE scanning/GATT!) |
| **USB 2.0 Host (×2)** | `fsl-ehci.0` (`0x02184000`, IRQ 75) & `fsl-ehci.1` (`0x02184200`, IRQ 72) | Stock kernel already includes `usb-storage`, `ftdi_sio`, `usbhid` | `ci_hdrc_imx` (USB hubs, NVMe/SSD/flash rootfs, CY8CKIT-050B PSoC 5LP `cdc_acm`, LPC1788 FTDI, RTL-SDR, Wi-Spy, UVC webcams, keyboards!) |
| **UARTs (×3)** | `ttymxc0` (`0x02020000` IRQ 58), `ttymxc1` (`0x021E8000` IRQ 59, **`J5`**), `ttymxc3` (`0x021F0000` IRQ 61) | `J5` = `ttymxc1` (`115200 8N1`); one of `ttymxc0`/`ttymxc3` likely feeds `BCM4330` BT HCI | `imx` serial (console + Bluetooth HCI + spare hardware UART!) |
| **I²C Buses (×3)** | `i2c1`, `i2c2`, `i2c3` (`pca953x` probed on bus 1 `0x20..0x22` -> absent on rev 5; `sgtl5000` at `0-000a`; `ft5x06` + `isl29023` light sensor) | Exact addresses verified via Live Audit (§3) | `i2c-imx` (full codec, touch, light sensor, and potential external I²C expansion!) |
| **Hardware Debug** | **`J5` UART** (`1=GND, 3=RX, 4=TX 3.33V`) · **`J9` ARM JTAG** (`2.54mm 2×5`, `U29 SN74LVC244A`, `3.33V`) · **`SW1`** (`CTS 219` 2-pos boot DIP) | `J9`: `1=VTREF(3.33V DNC), 3/5=GND, 2=TMS, 4=TCK, 6=TDO, 8=TDI, 10=nSRST` | Guaranteed unbrick via `J5` U-Boot, `download_mode` / `SW1` USB SDP (`uuu`), or `J9` OpenOCD! |

---

## 2. Proven Zero-Risk Root Access & Backup Method (Live-Verified)

### 2.1 Why Standard `rdinit=/bin/sh` Appeared Silent (Solved!)
1. Stock `Image 1` (`Linux-BSP10.15-CC2.1.12.9`) embeds a 13.7 MB `initramfs` and runs `/etc/inittab`:
   ```text
   ::sysinit:/etc/rc.sh
   ::respawn:/sbin/syslogd -n -O /mnt/data/logs/bonanza -l 8 -S -s 1024 -b 10
   ::respawn:/etc/scripts/system_data.sh
   ::respawn:/usr/bin/bonanza 2>/tmp/stderr >/tmp/stdout
   ::respawn:/sbin/getty 115200 ttymxc1 vt100 -w -n -i
   ```
2. Kernel `gzip` initramfs decompression is **disabled** (`Initramfs unpacking failed: compression method gzip not configured`), whereas **uncompressed raw `newc` `cpio`** unpacks cleanly (`Freeing initrd memory: 1124K`) over top of the embedded initramfs.
3. Stock `3.0.35` uses **`mdev -s`** (not `devtmpfs`) to populate `/dev/mmcblk0*`, `/dev/fb0`, `/dev/input/*`, `/dev/i2c-*`, and `/dev/watchdog`.
4. **Proven RAM-Only Root Method:** Serve an uncompressed `newc` `cpio` `uRamdisk` (`IH_TYPE_RAMDISK`, `IH_COMP_NONE`) containing static ARMv7 `musl` **`/bin/busybox`** (`busybox-armv7l` 1.31.0 — zero glibc version check!) + `/bin/rsh` + `/init` over `eth0` TFTP (`10.0.0.1:69` -> `10.0.0.3`), then boot `bootm 0x10900000 0x14000000`. Our `/init` feeds `/dev/watchdog` every 15 s, runs `mdev -s`, brings up `eth0 10.0.0.3/24`, and serves passwordless root on `10.0.0.3:4444` (with zero eMMC writes!).

### 2.2 Mandatory Bit-Exact Factory Backup (Before Writing ANY eMMC Sector)
With `10.0.0.3:4444` running from `/tmp/bonanza_root2.py`:
```bash
# 1. Populate /dev/mmcblk0* using mdev -s
printf "/bin/busybox mdev -s; ls -la /dev/mmcblk*; exit\n" | nc -w 3 10.0.0.3 4444

# 2. Pull bit-exact backups of MBR, p1(U-Boot), p2(Env), p3(Image 1), p5(Image 2), boot0, boot1
python3 /tmp/cc_backup.py
```
Verify every file in `~/captioncall_backups/` is non-zero (`p1` ~`2.0M`, `p2` `256K`, `p3` `32M`, `p5` `32M`, `boot0` `2M`, `boot1` `2M`, `mbr` `1M`) and archive the `sha256sum` output!

---

## 3. Master Hardware Query & Reverse-Engineering Toolkit (Run Live Over `10.0.0.3:4444`)

To build a **100%-complete Mainline Linux 6.x Device Tree (`imx6dl-captioncall-bonanza.dts`)** and utilize every single peripheral with zero guesswork, run the following **2-stage extraction toolkit** from Kali. It queries every runtime register, pinmux, GPIO, I²C device, firmware blob, and board init script straight from the live phone and saves everything into `~/captioncall_hw_audit/`.

### 3.1 Stage A — Live Kernel & Hardware Register Audit Script (Runs on Phone via `10.0.0.3:4444`)
Save and execute on Kali while `10.0.0.3:4444` is live:

```bash
cat << 'EOF' > /tmp/cc_hw_audit.py
import os, socket, time

OUT = os.path.expanduser("~/captioncall_hw_audit")
os.makedirs(OUT, exist_ok=True)

AUDIT_SH = r"""
/bin/busybox mdev -s 2>/dev/null
mkdir -p /mnt/p6
mount -o ro /dev/mmcblk0p6 /mnt/p6 2>/dev/null

echo "===== 1. KERNEL & CPU & MEMORY ====="
uname -a
cat /proc/cmdline
cat /proc/cpuinfo
cat /proc/meminfo | head -n 10
cat /proc/partitions
cat /proc/mtd 2>/dev/null
zcat /proc/config.gz 2>/dev/null | head -n 5 || echo "(no /proc/config.gz)"

echo "===== 2. INTERRUPTS & IOMEM ====="
cat /proc/interrupts
cat /proc/iomem

echo "===== 3. INPUT DEVICES (TOUCH, KEYPAD, ROTARY, KEYS, RINGER) ====="
cat /proc/bus/input/devices

echo "===== 4. LEDS, BACKLIGHT, PWM, REGULATORS, THERMAL ====="
for d in /sys/class/leds/* /sys/class/backlight/* /sys/class/regulator/* /sys/class/thermal/*; do
  [ -e "$d" ] || continue
  echo "--- $d ---"
  for f in name state microvolts brightness max_brightness trigger temp type; do
    [ -r "$d/$f" ] && echo "  $f=$(cat "$d/$f" 2>/dev/null)"
  done
done

echo "===== 5. EXPORTED GPIOS & SYSFS GPIO CHIPS ====="
for d in /sys/class/gpio/*; do
  [ -e "$d" ] || continue
  echo "$d: label=$(cat $d/label 2>/dev/null) base=$(cat $d/base 2>/dev/null) ngpio=$(cat $d/ngpio 2>/dev/null) dir=$(cat $d/direction 2>/dev/null) val=$(cat $d/value 2>/dev/null)"
done

echo "===== 6. I2C BUSES & BOUND DEVICES ====="
for d in /sys/bus/i2c/devices/*; do
  [ -e "$d" ] && echo "$d -> name=$(cat $d/name 2>/dev/null) modalias=$(cat $d/modalias 2>/dev/null)"
done

echo "===== 7. PLATFORM & SDIO & USB DEVICES ====="
ls -la /sys/bus/sdio/devices/ /sys/bus/usb/devices/ /sys/bus/platform/devices/ 2>/dev/null
for d in /sys/bus/sdio/devices/*; do
  [ -e "$d" ] && echo "SDIO $d: vendor=$(cat $d/vendor 2>/dev/null) device=$(cat $d/device 2>/dev/null) uevent=$(tr '\n' ' ' < $d/uevent 2>/dev/null)"
done

echo "===== 8. AUDIO (ALSA / SGTL5000 / BT-AUDIO) ====="
cat /proc/asound/cards /proc/asound/devices /proc/asound/pcm 2>/dev/null
ls -la /etc/sound /lib/firmware /lib/modules 2>/dev/null

echo "===== 9. STOCK BOOT SCRIPTS & CONFIGS ====="
for f in /etc/fstab /etc/fw_env.config /etc/inittab /etc/rc.sh /etc/passwd /etc/shadow /etc/scripts/* /mnt/p6/scripts/*; do
  [ -f "$f" ] || continue
  echo ">>> FILE: $f <<<"
  head -n 200 "$f" 2>/dev/null
done

echo "===== 10. KEY i.MX6 HARDWARE REGISTERS (IOMUXC, LDB, CCM, GPIO, AUDMUX, WDOG) ====="
# LDB_CTRL (0x020E0008), IOMUXC GPR0..GPR13 (0x020E0000..0x020E0034)
for off in 00 04 08 0c 10 14 18 1c 20 24 28 2c 30 34; do
  printf "IOMUXC_GPR+0x%s = %s\n" "$off" "$(/bin/busybox devmem 0x020e00$off 32 2>/dev/null)"
done
# GPIO1..GPIO7 DR (data) & GDIR (direction)
for base in 0x0209c000 0x020a0000 0x020a4000 0x020a8000 0x020ac000 0x020b0000 0x020b4000; do
  dr=$(/bin/busybox devmem $base 32 2>/dev/null)
  gdir=$(/bin/busybox devmem $(printf "0x%x" $((base + 4))) 32 2>/dev/null)
  psr=$(/bin/busybox devmem $(printf "0x%x" $((base + 8))) 32 2>/dev/null)
  echo "GPIO@$base: DR=$dr GDIR=$gdir PSR=$psr"
done
# WDOG1 WCR (0x020BC000) & OCOTP fuses
echo "WDOG1_WCR = $(/bin/busybox devmem 0x020bc000 16 2>/dev/null)"
echo "===== AUDIT COMPLETE ====="
"""

def connect_shell():
    for _ in range(20):
        try:
            return socket.create_connection(("10.0.0.3", 4444), timeout=3.0)
        except OSError:
            time.sleep(0.5)
    raise RuntimeError("10.0.0.3:4444 unreachable")

sh = connect_shell()
sh.settimeout(5.0)
sh.sendall((AUDIT_SH + "\nexit\n").encode())
buf = b""
while True:
    try:
        d = sh.recv(8192)
        if not d: break
        buf += d
    except socket.timeout:
        break
sh.close()

report = os.path.join(OUT, "live_hw_audit.txt")
open(report, "wb").write(buf)
print(f"[+] Saved {len(buf)} bytes to {report}")
EOF
python3 /tmp/cc_hw_audit.py
```

### 3.2 Stage B — Full IOMUXC Pad-Mux Dump (For 100%-Exact Mainline `.dts` Pinmux Generation)
Because `i.MX6DL` stores every active pin's alternate function (`SW_MUX_CTL_PAD_*` at `0x020E004C..0x020E0360`) and electrical drive/pull (`SW_PAD_CTL_PAD_*` at `0x020E0364..0x020E0748`) in memory-mapped `IOMUXC`, dumping those ~450 32-bit words via `devmem` lets an expert reconstruct the **exact factory pinmux table** for every single pin on the board (LCD, touch INT/RST, keypad rows/cols, rotary A/B, LEDs, `SGTL5000` MCLK/SSI, `BCM4330` Wi-Fi `WL_REG_ON` & `BT_REG_ON`, Ethernet PHY RST/MDIO, USB VBUS enable)!

```bash
# Run against 10.0.0.3:4444 to dump full i.MX6DL IOMUXC (0x020E0000..0x020E0960)
python3 -c '
import socket, os
s = socket.create_connection(("10.0.0.3", 4444), timeout=5)
s.settimeout(5)
cmd = "a=0x020e0000; while [ $a -le 0x020e0960 ]; do printf \"0x%08x %s\\n\" $a $(/bin/busybox devmem $a 32); a=$((a+4)); done; exit\n"
s.sendall(cmd.encode())
data = b""
while True:
    try:
        c = s.recv(8192)
        if not c: break
        data += c
    except socket.timeout: break
os.makedirs(os.path.expanduser("~/captioncall_hw_audit"), exist_ok=True)
open(os.path.expanduser("~/captioncall_hw_audit/iomuxc_dump.txt"), "wb").write(data)
print("Saved", len(data), "bytes")
'
```

### 3.3 Stage C — Pull Proprietary Firmware Blobs & Extract Stock `Image 1` Offline on Kali
Once `~/captioncall_backups/mmcblk0p3_img1.bin` is on Kali, extract the embedded `initramfs`, `bcm4330b2.hcd`, Wi-Fi NVRAM (`nvram.txt` / `bcmdhd` firmware), ALSA `asound.state`, and kernel symbols (`board-mx6q_bonanza` GPIO tables) completely offline:

```bash
mkdir -p ~/captioncall_hw_audit/img1_extract && cd ~/captioncall_hw_audit/img1_extract
# 1. Strip 64-byte U-Boot uImage header -> raw uncompressed ARM kernel image
dd if=~/captioncall_backups/mmcblk0p3_img1.bin bs=64 skip=1 of=Image.raw

# 2. Locate embedded initramfs (raw cpio '070701' or XZ/LZMA/LZO stream) & kernel strings
grep -abo '070701' Image.raw | head -n 5
strings Image.raw | grep -iE 'bonanza|ft5x06|sgtl5000|bcm4330|keypad|rotary|backlight|caption_led|speaker_' | sort -u > kernel_hw_strings.txt
head -n 60 kernel_hw_strings.txt

# 3. Also pull /bcm4330b2.hcd, /etc/sound/*, and /lib/firmware/* directly from live phone:
#    (stream tar archive over TCP :9002 using the same clean receiver pattern as cc_backup.py)
```

### 3.4 Stage D — Targeted Interactive Queries (On-Demand Over `10.0.0.3:4444`)
Whenever an expert needs to verify a specific hardware question live:
- **Test any LED & confirm polarity:** `echo 255 > /sys/class/leds/speaker_blue/brightness` (or `keypad_backlight_led`, `green_caption_led`, `red_caption_led`, `blue_caption_led`, `warning_led`)
- **Test LCD framebuffer directly (`1024×600` RGB565):** `dd if=/dev/urandom of=/dev/fb0 bs=1024 count=1200` (static snow confirms live LVDS scanout!)
- **Test live input events (touch, keypad, rotary dial, hookswitch, ringer):** `hexdump -C /dev/input/event1` (keypad), `event2` (touch), `event3` (rotary dial), `event0` (gpio-keys)
- **Scan I²C buses (if `i2cdetect` or BusyBox `i2cdetect` is enabled):** `/bin/busybox i2cdetect -y -r 0` (and `1`, `2`)
- **Probe Wi-Fi firmware/NVRAM on `/mnt/p6` or `/lib`:** `find / /mnt/p6 -maxdepth 4 \( -name '*.bin' -o -name '*.hcd' -o -name '*nvram*' -o -name '*.ko' -o -name '*asound*' \) 2>/dev/null`

---

## 4. Two-Track Custom Linux Roadmap (Fast Win -> Ultimate Mainline OS)

### Track A — Immediate Full Unlocked Linux on Stock `3.0.35` Kernel (Zero Kernel Compile Needed!)
Because the stock `3.0.35` kernel **already has working drivers for every single CaptionCall peripheral** (`1024×600` LVDS, `ft5x06` touch, `sgtl5000` audio, `imx-keypad`, `rotary-encoder`, `gpio-keys`, 8× LEDs, `FEC0` Ethernet, `usb-storage`, `ftdi_sio`, `usbhid`, `CAAM`, Wi-Fi/BT), you can deploy a **full persistent unlocked Linux desktop/workstation immediately** with **zero glibc ABI crashes**:

1. **Why Alpine Linux `armv7` (`musl`) Beats Debian Bookworm on Kernel `3.0.35`:**
   - Modern Debian Bookworm/Kali `glibc >= 2.36` enforces minimum kernel `3.2` (`FATAL: kernel too old` on `3.0.35`).
   - **Alpine Linux `armv7` (`musl` libc)** runs natively on Linux `3.0.35`, has a full modern package repository (`apk`: `python3`, `openssh`, `xorg-server`, `xf86-video-fbdev`, `xf86-input-evdev`, `i3wm`/`openbox`, `alsa-utils`, `wireguard-tools`, `tmux`, `git`, `gdb`, `openocd`, `curl`, `socat`), and fits in `< 150 MB` on your `3.62 GiB` **`/dev/mmcblk0p6`** (or external USB drive)!
2. **Safe A/B Slot Deployment (Keep Factory `Image 1` 100% Untouched!):**
   - Never overwrite `mmcblk0p3` (`Image 1`) while testing.
   - Stage your patched `Image` (same `3.0.35` kernel + custom `/init` that feeds `/dev/watchdog`, mounts `/dev/mmcblk0p6` or `/dev/sda1`, and `switch_root`s into Alpine `armv7`) into **Slot 2 (`mmcblk0p5`, block `0x11400`)** — OR test it in RAM first via `tftpboot 0x10900000` + `bootm`!
   - Always keep a lightweight watchdog daemon (`/sbin/watchdog -t 15 /dev/watchdog`) running as an early service because stock `3.0.35` enforces `imx2-wdt timeout=60s (nowayout=1)`.

---

### Track B — Ultimate Goal: Mainline Linux `6.6 LTS` / `6.12 LTS` + Full Debian Bookworm / Kali `armhf`
Because **`imxotp read 6 == 0x0`** (HAB unfused), there is **zero hardware barrier** to running a modern mainline Linux 6.x kernel with full **Debian 12 Bookworm** or **Kali Linux `armhf`** and unlocking hardware acceleration that `3.0.35` never had cleanly:

#### What Mainline Linux 6.x Unlocks Over Stock `3.0.35`:
- **Modern `glibc` & Ecosystem:** Native `apt` Debian 12 Bookworm / Kali `armhf`, Python 3.12, modern OpenSSH, WireGuard in-kernel, Tailscale, Docker/Podman, `systemd`, `NetworkManager`, `PipeWire`.
- **Hardware-Accelerated Graphics (`imx-drm` + `etnaviv`):** OpenGL ES 2.0 acceleration on the Vivante GPU for tear-free Wayland (`Weston` / `Sway` / `Cage`) or Xorg modesetting at `1024×600@60`.
- **Hardware Video (`coda` V4L2 M2M):** Hardware H.264 decode/encode via i.MX6 `VPU` (`ffmpeg`, `gstreamer`, `mpv`, webcam/RTSP monitoring).
- **Modern Wireless (`brcmfmac` + `btbcm` / BlueZ 5):** WPA3 Wi-Fi + AP mode + Bluetooth 4.0 BLE/A2DP/HFP using the extracted `/bcm4330b2.hcd` and stock Wi-Fi NVRAM.
- **Full USB Host Driver Suite:** Built-in `cdc_acm` (direct CY8CKIT-050B PSoC 5LP `psoc_cli.py`!), `ftdi_sio` (direct LPC1788 NuttX console!), `cp210x`, `ch341`, `uvcvideo`, `usb-storage`, `usbhid`, `cdc_ether`, RTL-SDR, MetaGeek Wi-Spy (`hidraw`).
- **Clean Watchdog Control:** `imx2_wdt` configured cleanly (optional `nowayout=0` or `systemd` `RuntimeWatchdogSec=30s`).

#### Step-by-Step Mainline Bring-Up (100% RAM-Tested Before Touching Flash!):
1. **Generate `arch/arm/boot/dts/nxp/imx/imx6dl-captioncall-bonanza.dts`:**
   - Start from upstream `imx6dl.dtsi` + `imx6qdl-sabresd.dtsi` as reference.
   - Populate exact pinmux groups (`pinctrl_uart2`, `pinctrl_enet`, `pinctrl_usdhc3` Wi-Fi, `pinctrl_usdhc4` eMMC, `pinctrl_i2c1..3`, `pinctrl_audmux`, `pinctrl_kpp`, `pinctrl_leds`, `pinctrl_pwm*`, `pinctrl_touch`) directly from **`~/captioncall_hw_audit/iomuxc_dump.txt`** and **`live_hw_audit.txt`**!
   - Define `ldb` (`1024×600@60`, `fsl,data-mapping = "spwg"`, `fsl,data-width = <18>` for `RGB666`, exact pixel clock `64998000` Hz + timings from U-Boot `mxcfb` / `/sys/class/graphics/fb0/modes`).
   - Bind `sgtl5000@0a` on `i2c1` + `ssi1` + `audmux`, `edt-ft5x06` on I²C with verified INT/RST GPIOs, `gpio-keys`, `rotary-encoder`, `imx-keypad`, `leds-gpio` (all 8 LEDs), `pwm-backlight`, `brcmfmac` on `usdhc3` + `mmc-pwrseq-simple` (`WL_REG_ON`), `bluetooth` (`brcm,bcm4330-bt`) on its UART, `fec` Ethernet, `usbotg`/`usbh1`, `caam`, `vpu`, `gpu`.
2. **Test Mainline `6.6 LTS` Safely From Stock `U-Boot 2009.08` (Zero U-Boot Flash Risk!):**
   - Stock `U-Boot 2009.08` predates FDT (`bootm <k> <r> <dtb>`), so compile mainline `6.6 LTS` with:
     ```text
     CONFIG_ARM_APPENDED_DTB=y
     CONFIG_ARM_ATAG_DTB_COMPAT=y
     CONFIG_ARM_ATAG_DTB_COMPAT_CMDLINE_FROM_BOOTLOADER=y
     ```
   - Append the compiled DTB directly to `zImage` and wrap in a legacy `uImage`:
     ```bash
     cat arch/arm/boot/zImage arch/arm/boot/dts/nxp/imx/imx6dl-captioncall-bonanza.dtb > zImage-bonanza
     mkimage -A arm -O linux -T kernel -C none -a 0x10008000 -e 0x10008000 -n "Linux-6.6-Bonanza" -d zImage-bonanza uImage-6.6
     ```
   - Test completely in RAM via **`tftpboot 0x10900000 uImage-6.6`** + **`bootm 0x10900000`** with `root=/dev/sda1 rootwait rw` (external USB Debian Bookworm `armhf` rootfs) or `root=/dev/mmcblk0p6`!
3. **Optional Later Upgrade — Mainline U-Boot (`2024.x`+):**
   - Only after mainline Linux 6.6 boots cleanly and every peripheral is verified, optionally build mainline U-Boot SPL + `u-boot.img` (supports native FDT, `ext4load`, `bootstd`, USB boot, and `fastboot`). Keep `mmcblk0p1_uboot.bin` backed up and remember **`SW1` (`BOOT_MODE[1:0]`)** + **`download_mode`** (`uuu` USB SDP) + **`J9` JTAG** guarantee full recovery even if `p1` is ever misflashed.

---

## 5. Maximum-Versatility Software Stack & Hardware-Mapped Roles

Once running custom Linux (Alpine `armv7` on Track A, or Debian Bookworm / Kali `armhf` on Track B), map **every physical control** so the CaptionCall 67TB behaves like a bespoke embedded console:

1. **Physical Hardware Control Daemon (`bonanza-ctrl`, Python `evdev` + `/sys/class/leds`):**
   - **Rotary Dial (`rotary-encoder`):** Adjusts ALSA volume (default), LCD backlight PWM brightness (when held/toggled), or forwards scroll/tuning events to active bench apps (SDR frequency, oscilloscope timebase).
   - **Telephone Keypad (`imx-keypad`):** Mode-switchable between numeric pad, workspace launcher (`1`: Terminal, `2`: LPC1788/PSoC Bench, `3`: RF/Wi-Spy/SDR, `4`: Audio/SIP, `5`: System Monitor), and quick macros (`*`: screenshot, `#`: toggle backlight/sleep).
   - **Handset Hookswitch (`gpio-keys`):** Lifting handset automatically routes `SGTL5000` ALSA profile from speakerphone to handset earpiece + mic (for VoIP/SIP, radio monitoring, or voice notes); hanging up switches back to speakerphone or mutes!
   - **8× RGB & Status LEDs:**
     - `speaker_{red,green,blue}`: Live system/network/SSH/RF status ring (Green = bench LAN up, Blue = active SSH/GDB/PSoC session, Red = alert/high CPU temp).
     - `{red,green,blue}_caption_led` & `warning_led`: Hardware trigger indicators (`mmc0`/`heartbeat`/`netdev` or custom bench alerts).
     - `keypad_backlight_led`: Auto-dimming tactile keypad glow.
2. **Switchable Operational Profiles (All Coexisting on 1 System):**
   - **Mode 1 — LPC1788 + PSoC 5LP + RingNet C50 Workbench Host (`10.0.0.3/24`):** Direct USB `cdc_acm` to CY8CKIT-050B (`psoc_cli.py`), direct USB `ftdi_sio` to LPC1788 NuttX NSH, Ethernet `telnet 10.0.0.2:23`, `http://10.0.0.2/screen.bmp` live mirror, `gdb-multiarch` `:3333`, `sigrok-cli`/`PulseView`, `OpenOCD`.
   - **Mode 2 — Portable Linux / Kali `armhf` Security & RF Station:** Dual-core ARMv7 + `CAAM` HW-accelerated WireGuard/SSH + `brcmfmac` Wi-Fi + BlueZ BLE + USB Host for RTL-SDR / HackRF / MetaGeek Wi-Spy / Proxmark3 on a sharp 7" `1024×600` touchscreen.
   - **Mode 3 — Multimedia / Desk Dashboard / SIP Console:** `etnaviv` Wayland/Xorg UI, `CODA960` H.264 RTSP camera viewer, `SGTL5000` full-duplex handset/speakerphone SIP/Intercom client, Bluetooth A2DP/HFP speakerphone, Home Assistant / telemetry kiosk.

---

## 6. Non-Negotiable Safety & Recovery Rules
1. **Backup First:** Never modify `p1`, `p2`, `p3`, `p5`, or `p6` until `~/captioncall_backups/*.bin` are verified non-zero with saved `sha256sum` hashes.
2. **Keep `Image 1` (`mmcblk0p3`) Factory:** Always test kernels in RAM (`tftpboot` + `bootm`) first, and write persistent custom images to **Slot 2 (`mmcblk0p5`)** until battle-tested.
3. **Never Connect `J5` `VCC` or `J9` Pin 1 (`VTREF 3.33V`)** to host adapters — power the CaptionCall exclusively from its 12 V DC adapter.
4. **Watchdog Awareness:** On stock `3.0.35`, `imx2-wdt` (`nowayout=1`) reboots in 60 s if `/dev/watchdog` isn't fed once opened; always start the watchdog feeder first in any custom `/init`.
5. **Triple Unbrick Insurance:** (1) `J5` interactive `Bonanza U-Boot >` (`tftpboot`, `loady`, `mmc write`), (2) `download_mode` / `SW1` (`CTS 219` `BOOT_MODE[1:0]`) i.MX6 USB Serial Downloader (`uuu`), and (3) live `3.33 V` `J9` ARM JTAG (`SN74LVC244A`) via CY8CKIT-050B `USB_MODE_BITBANG` + OpenOCD.
