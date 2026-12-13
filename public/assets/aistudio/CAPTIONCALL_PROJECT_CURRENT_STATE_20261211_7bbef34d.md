# CaptionCall 67TB / CapCall Bonanza Board V1 - Complete Project State

**Snapshot date:** 2026-12-11  
**Workspace:** `/home/bg9211014/lpc1788_workspace`  
**Project directory:** `/home/bg9211014/lpc1788_workspace/dumping-ground-main/bonanza_hacks`  
**Scope:** CaptionCall project only  
**Overall status:** RAM-recovery work is prepared and stock-kernel RAM boot has been proven; live shell reachability, backup capture, hardware audit, and all eMMC changes remain incomplete.

## 1. Executive summary

The project has successfully:

- accessed J5 U-Boot over a CP2102 serial adapter;
- proven the FEC Ethernet link and host/board recovery network;
- configured the host and board TFTP recovery path;
- loaded the stock/modified uImage and a RAM disk image over TFTP;
- booted the stock Linux 3.0.35 kernel far enough to enumerate two i.MX6DL CPUs and major hardware;
- created an ARMHF BusyBox static RAM root;
- generated a stock package and verified its SHA-256 manifest;
- created a guarded backup/audit/staging/flash tooling script;
- made no eMMC writes.

The project has not yet:

- obtained a currently reachable TCP RAM shell on `10.0.0.3:4444`;
- captured the live hardware backup;
- run the live hardware audit;
- captured a complete IOMUXC dump;
- extracted proprietary firmware/NVRAM;
- validated framebuffer/touch or the full stock desktop from RAM;
- deployed or flashed p3/p5 images;
- created a mainline Linux DTS or Linux 6.x build.

As of this snapshot, the recovery shell is unavailable, TFTP is inactive, host Ethernet is up, and `/dev/ttyUSB0` remains available. This is a current-state condition, not evidence that the historical RAM boot failed or succeeded permanently.

## 2. Board and hardware identity

### 2.1 Device

| Item | Verified value |
|---|---|
| Product/board | CaptionCall 67TB / `CapCall Bonanza Board V1` |
| Hardware revision | `5` |
| SoC | NXP i.MX6 DualLite (`i.MX6DL/SOLO`) |
| CPU | 2x ARMv7 Cortex-A9 |
| RAM | 1 GiB DDR3; Linux reports approximately 896 MiB |
| Panel | 1024x600 LVDS, RGB666, 60 Hz |
| Touch | FocalTech FT5x06 |
| Audio | NXP SGTL5000 |
| Ethernet | FEC0 / Davicom DM9161A |
| Ethernet MAC | `48:65:EE:22:41:C2` |
| Bluetooth MAC | `48:65:EE:22:41:C3` |
| Wireless | Ampak/Broadcom BCM4330 |
| Storage | 3.68 GiB SanDisk SEM04G eMMC |
| Debug console | J5 UART, 115200 baud, 8N1 |
| Board recovery address | `10.0.0.3/24` |
| Host recovery address | `10.0.0.1/24` |
| HAB state in source dossier | Unfused/open |

### 2.2 Live stock boot output

The stock boot was verified to report:

- `Machine: CapCall Bonanza Board V1`
- `CPU identified as i.MX6DL/SOLO`
- `Linux 3.0.35-2213-g7e8c89c`
- two Cortex-A9 CPU cores
- CAAM crypto/RNG;
- FT5x06 touch;
- rotary encoder;
- keypad;
- ringer and GPIO keys;
- SGTL5000 audio;
- Bluetooth audio;
- SDIO/mmc0;
- eMMC/mmc1;
- LCD/LPD;
- USB EHCI controllers;
- VPU and VDOA;
- `pca953x` absent or not fully usable on revision 5.

The boot also enumerated eMMC, partitioned storage, LCD/touch/input/audio/USB/Bluetooth/CAAM hardware, and successfully configured the FEC network path.

### 2.3 Confirmed board interfaces and user controls

| Interface | Status/confidence | Details |
|---|---|---|
| J5 UART | **Verified on this board** | CP2102 on `/dev/ttyUSB0`; console at 115200, 8N1 |
| Ethernet/FEC | **Verified by live boot** | FEC0/Davicom DM9161A; board `10.0.0.3/24`; MAC `48:65:EE:22:41:C2` |
| FEC TFTP recovery | **Verified historically** | U-Boot loaded images from host `10.0.0.1` |
| TCP shell | **Prepared but currently not reachable** | BusyBox `nc` listener intended on TCP 4444 |
| Serial Linux shell | **Prepared; live reachability not confirmed** | `getty` on `ttymxc1` at 115200 |
| Telnet | **Attempted historically; not verified reachable** | RAM init variants attempted port 23 with `telnetd` |
| J5 bootloader console | **Verified historically** | U-Boot prompt was reached by repeated Space at reset |
| eMMC | **Enumerated; not written** | `/dev/mmcblk0`, p1-p6 and boot0/boot1 |
| USB EHCI | **Enumerated by stock kernel** | USB host hardware and root overlay support are not fully characterized |
| USB storage | **Community/report-based; not verified here** | A later userspace approach proposes a Debian chroot on USB storage |
| Bluetooth | **Enumerated by live boot** | MAC `48:65:EE:22:41:C3`; BCM4330; exact BT UART/firmware not audited |
| Wi-Fi | **Enumerated/reported; not fully audited** | Ampak/Broadcom BCM4330; SDIO reset/NVRAM exact mapping unknown |
| LVDS display | **Enumerated and configured in overlay** | 1024x600, RGB666, 60 Hz stock evidence; Xorg mode 1024x600 is staged |
| FT5x06 touch | **Enumerated** | `/dev/input/event2` is the staged Xorg mapping |
| Keypad/rotary/hookswitch/ringer | **Enumerated** | Stock kernel reported them; exact GPIO and evdev mappings remain incomplete |
| SGTL5000 audio | **Enumerated** | SSI/MCLK and codec GPIO/IOMUX mappings remain unverified |
| JTAG | **Unverified** | Public accounts mention JTAG-looking pads; no pin map or this-board trace state |
| ESP32-D prior route | **User-reported, partially documented** | J5 pin 1 ground and pins 4/5 communication; TX/RX direction and voltage not measured |
| LPC1788 UART2 route | **Proposed bench integration** | J15-7 RX, J15-8 TX, J15-1 ground; no phone capture is recorded |
| PSoC5LP logic UART | **Proposed bench integration** | P12[6] RX/P12[7] TX was reported for another bench crossbar; reuse only, do not run AUTO |
| RJ11 telephone line | **Product/report information** | FXO/DAA line interface; do not connect to logic GPIO or 3.3-V UART |
| RJ9 handset | **Product/report information** | Handset speaker/microphone; exact board interface is not reverse-engineered |
| External USB/JTAG/serial debug | **Not verified as a recovery path** | No hardware schematic or pinout exists for this board |

### 2.4 J5 physical-connection evidence

The strongest recorded J5 evidence is:

- J5 pin 1 was used as ground in the prior ESP32-D setup.
- J5 pins 4 and 5 were used as the phone communication pair.
- The prior setup communicated successfully enough to establish J5 as a practical debug interface.
- TX/RX direction is not recorded: it is unknown which of pins 4/5 is phone TX or RX.
- UART voltage, connector voltage tolerance, current limits, number of active pins, and baud history are not measured.
- The CP2102 setup now in use has no connection record claiming level conversion or VCC use.

Safe bench rules:

1. Start with ground plus logic TX/RX, leaving VCC disconnected.
2. Confirm voltage and idle line level with a meter or logic analyzer before attaching MCU GPIO.
3. Preserve the previously working ESP32 wiring and any signal conditioning.
4. Do not connect telephone-line conductors or handset audio to logic UART.
5. Do not run active or reset-style auto-probing against the J5 link.

### 2.5 Public-source versus live-source evidence

Public and prior-source documents describe the 67TB as one possible i.MX6 Quad implementation with 1 GiB RAM and 4 GiB flash. The live unit on this bench was directly identified as i.MX6DL, with two Cortex-A9 cores and 1 GiB DDR3. The live evidence for this phone supersedes public claims for this model. The 3.68 GiB reported SanDisk eMMC and the 32-MiB p3/p5 layout are also live/unit evidence.

The public J5/UART account and JTAG observations apply to a separate reported phone. They establish a plausible class of interfaces but do not prove connector numbering, voltage, or pinout on this unit.

## 3. Software and firmware inventory

### 3.1 Verified stock software

| Component | Verified/current information |
|---|---|
| Linux kernel | `Linux 3.0.35-2213-g7e8c89c` |
| BSP string | `Linux-BSP10.14-CC2.9.9.99` for the patched/booted uImage |
| Userspace | Proprietary embedded environment; source calls it Buildroot/Qt-like historically |
| Bootloader | U-Boot; boot environment and U-Boot prompt were reached |
| Framebuffer | `/dev/fb0` in the staged Xorg overlay |
| Touch | `/dev/input/event2` in the staged Xorg overlay |
| TCP shell | BusyBox 1.38.0 static ARMHF EABI5 |
| Xorg overlay | fbdev and evdev configuration for 1024x600 |
| SSH | `/etc/init.d/ssh` is staged in `rc.local`, but live service availability is unverified |

### 3.2 Staged overlay startup

`data/armroot_overlay/etc/rc.local`:

- exports `HOME=/root`;
- exports `DISPLAY=:0`;
- recreates `/tmp` with mode `1777`;
- starts `startx`;
- starts `/usr/local/bin/keypad2keyboard`;
- starts SSH through `/etc/init.d/ssh`;
- sleeps indefinitely.

`data/armroot_overlay/etc/X11/xorg.conf`:

- uses `fbdev` for `/dev/fb0`;
- uses `evdev` for `/dev/input/event2`;
- defines a 1024x600 monitor mode;
- defines CorePointer as `BonanzaTS`;
- disables automatic input device and server device discovery.

The keyboard helper script maps the keypad keys to EV_KEY numeric, star, and pound codes. It is source-code evidence of intended input behavior, not a successful live test result.

### 3.3 Tooling on the host

The project technical log records these host tools:

- Kali Linux;
- `picocom`;
- `expect`;
- `nc`;
- `tftp`;
- `in.tftpd`;
- `systemd`;
- `busybox`;
- `cpio`;
- `mkimage`;
- `dpkg-deb`;
- `qemu-arm`;
- `sha256sum`;
- `dmesg`;
- `fuser`;
- `ip`;
- Python 3.

TFTP was intended under `/srv/tftp` and `/var/lib/tftpboot`, with the active service process historically recorded as `in.tftpd --systemd --jail /var/lib/tftpboot`.

### 3.4 Credentials and security state

A project file at `dumping-ground-main/bonanza_hacks/login.txt` contains:

```text
root:y4u8it
```

This is recorded as historical early-firmware information from the source account. It must not be assumed valid or safe to test on this phone without physical authorization and a recovery plan. It is not evidence of a currently working login.

## 4. Communication and entry-point matrix

| Entry point | Protocol/device | Proven/historical status | Practical use |
|---|---|---|---|
| J5 serial | UART 115200 8N1 via CP2102 | Verified on this phone | Boot logs, U-Boot, Linux shell |
| U-Boot at J5 | Serial console | Verified historically | Interrupt boot, set network, load RAM images |
| TFTP | UDP 69 plus board FEC | Verified historically | Load `bonanza.combo` and `uRamdisk.uimage` into RAM |
| Host TCP shell | TCP 4444, board `10.0.0.3` | Implemented, not currently reachable | Backup and hardware audit |
| Linux getty | J5 `ttymxc1`, 115200 | Implemented, live reachability unconfirmed | Serial shell |
| Telnet | TCP 23 | Attempted, not verified | Alternative shell |
| Ethernet | FEC0 static/BOOTP-style IP | Verified historically | Bootloader and Linux network access |
| U-Boot ping | ICMP via FEC | Verified historically | Confirm host link |
| JTAG/SWD | ARM/JTAG-looking pads | Unverified | No safe pinout or trace state |
| ESP32-D UART | J5 4/5 plus pin 1 ground | User-reported | Prior communication reference only |
| LPC UART2 | J15-7 RX/J15-8 TX/J15-1 ground | Proposed, not tested here | Logic UART if voltage is confirmed |
| PSoC P12 UART | P12[6] RX/P12[7] TX | Proposed, not tested on this phone | Logic UART crossbar route |
| USB EHCI | Host/storage/device behavior | Enumerated, partially characterized | Future storage or alternate userspace |
| Wi-Fi/BT | SDIO/BCM4330 | Enumerated/reported | Device-specific firmware/audit needed |
| I2C | Sysfs audit and platform inventory | Planned, live values missing | Peripheral discovery |
| SDIO | mmc0/eMMC and Wi-Fi | Partially enumerated | eMMC and wireless discovery |
| GPIO/IOMUXC | IOMUXC register region | Not captured | Mainline DTS source of truth |

## 5. U-Boot entrance and boot methods

### 5.1 Enter U-Boot

At power-on or reset:

1. Open J5 at 115200 8N1.
2. Repeatedly press Space during reset.
3. Stop in `Bonanza U-Boot >`.

Useful read-only or recovery-oriented commands include:

```text
printenv
help
bdinfo
mmc info
mmc part
ping 10.0.0.1
```

No U-Boot write or eMMC write is implied by this list.

### 5.2 Configure U-Boot Ethernet

```text
setenv ipaddr 10.0.0.3
setenv serverip 10.0.0.1
setenv netmask 255.255.255.0
ping 10.0.0.1
```

Historically, U-Boot reported FEC link up and host `10.0.0.1` alive.

### 5.3 RAM boot from TFTP

```text
tftpboot 0x10900000 bonanza.combo
tftpboot 0x14000000 uRamdisk.uimage
setenv bootargs console=ttymxc1,115200 rdinit=/init init=/init ip=10.0.0.3::10.0.0.1:255.255.255.0:bonanza:eth0:off NoReset hardware_revision=5
bootm 0x10900000 0x14000000
```

This method does not write eMMC and is the preferred first test path.

## 6. Current host state

### 6.1 Network

- Host interface `eth0`: up at `10.0.0.1/24`.
- Board recovery address used: `10.0.0.3/24`.
- TCP port `10.0.0.3:4444`: unavailable as of the snapshot.
- TFTP service `tftpd-hpa`: inactive.

### 6.2 Serial

- Device: `/dev/ttyUSB0`
- Stable by-id name:
  `/dev/serial/by-id/usb-Silicon_Labs_CP2102_USB_to_UART_Bridge_Controller_0001-if00-port0`
- Device is present and owned by the `dialout` group.
- Serial settings for J5: 115200 baud, 8 data bits, no parity, 1 stop bit, no flow control.
- Normal console command:

```bash
sg dialout -c "picocom -b 115200 /dev/ttyUSB0"
```

At U-Boot reset, repeatedly press Space until `Bonanza U-Boot >` appears.

### 6.3 TFTP payload directories

The payload copies observed in `/srv/tftp` and `/var/lib/tftpboot` include:

| Payload | `/srv/tftp` | `/var/lib/tftpboot` |
|---|---:|---:|
| `bonanza.combo` | 18,820,036 bytes | 18,820,036 bytes |
| `uRamdisk.uimage` | 1,393,728 bytes | 1,393,728 bytes |
| `networking.uImage` | 2,106,368 bytes | 2,106,368 bytes |

The project’s latest payload and TFTP copy paths are the same two kernel/RAM-disk names used by the documented U-Boot procedure.

### 6.4 Documented experiments, attempts, and outcomes

| Experiment or access attempt | Result | Evidence/limit |
|---|---|---|
| Interrupt U-Boot through J5 | **Worked historically** | J5 at 115200 8N1; repeated Space produced `Bonanza U-Boot >` |
| Configure U-Boot FEC for `10.0.0.3/24` | **Worked historically** | Host `10.0.0.1/24`; FEC link-up and host ping succeeded |
| Load `bonanza.combo` with TFTP | **Worked historically** | 18,820,036 bytes observed in `/srv/tftp` and `/var/lib/tftpboot` |
| Load `uRamdisk.uimage` with TFTP | **Worked historically** | 1,393,728-byte U-Boot RAM-disk image observed |
| Boot stock/modified kernel and RAM disk | **Worked far enough to enumerate hardware** | Linux 3.0.35 boot reached i.MX6DL, CPUs, storage, LCD/touch/input/audio/USB/Bluetooth/CAAM |
| Start a BusyBox RAM root shell | **Created; listener not currently verified** | RAM init assigns `10.0.0.3`, starts getty, and loops on TCP 4444 |
| TCP shell on `10.0.0.3:4444` | **Not currently reachable** | Port check returned unavailable; no live backup/audit available yet |
| J5 getty on `ttymxc1` at 115200 | **Configured; live result unconfirmed** | RAM init starts `getty -n -l /bin/sh 115200 ttymxc1` |
| Telnet listener on TCP 23 | **Attempted; not verified** | Several variants were attempted in historical build work |
| Netcat listener variants on TCP 4444 | **Attempted; not verified** | Variants included `nc -l`, `nc -ll`, and `-e /bin/sh`; latest init uses a persistent loop |
| TFTP service now | **Inactive** | `tftpd-hpa` was inactive at the 2026-12-11 snapshot |
| Generate the stock package | **Worked** | `kernel1`, `kernel1.patched`, `kernel2`, and overlay package entries exist |
| Verify stock package manifest | **Worked** | All four package manifest entries passed SHA-256 verification |
| Generate ARM ramdisk | **Worked** | Raw CPIO and U-Boot RAM-disk files were produced |
| Patch embedded stock ramdisk | **Tool exists; no repeatable unattended validation** | `uImage_rdpatch.sh` is interactive and requires manual ramdisk edits |
| Rebuild Xorg root overlay | **Assets created; live test unconfirmed** | fbdev/evdev config and keypad helper exist |
| Back up MBR/p1/p2/p3/p5/boot0/boot1 | **Not completed** | No live shell, so `cc_project.py backup` cannot currently run |
| Capture live hardware audit | **Not completed** | No live shell; no IOMUXC, input/I2C/SDIO/USB audit file exists |
| Create exact IOMUXC dump | **Not completed** | Exact GPIO and peripheral mapping remains unknown |
| Extract proprietary firmware/NVRAM | **Not completed** | No verified extraction or decryption workflow exists |
| Test stock desktop from the RAM root | **Not completed** | Overlay assets are staged, not reported live-tested |
| Test framebuffer/touch from RAM | **Not completed** | Xorg config exists for `/dev/fb0` and `/dev/input/event2` |
| Test keypad/rotary/ringer/hookswitch | **Enumerated; exact live test incomplete** | Kernel reported them; per-line GPIO and behavior remain unverified |
| Test LEDs/backlight/PWM | **Not completed** | PWM GPIO/channel/polarity are unknown |
| Test SGTL5000 audio | **Enumerated; not fully validated** | Codec appeared at boot; exact pins and audio routes remain unverified |
| Test Wi-Fi/BT | **Enumerated/reported; not fully validated** | BCM4330 and Bluetooth MAC appeared; firmware/NVRAM/SDIO setup remains unknown |
| Test USB storage/USB host | **Enumerated; not fully characterized** | USB EHCI controllers appeared; external devices and storage behavior were not exhaustively captured |
| Write MBR or eMMC partitions | **Never performed** | This is a confirmed safety result, not only a policy |
| Flash p3 or p5 | **Not performed** | Direct flash guard intentionally refuses all writes |
| Stage an image to `/tmp` | **Tool implemented; live target unreachable** | Staging requires a working TCP shell |
| Run the direct flash guard | **Verified in source** | Current guard exits after hash/slot checks and refuses to write |
| Use JTAG/SWD | **Not attempted or not validated** | No board pinout or trace state is documented |
| Use ESP32-D through J5 | **Previously reported by the user** | J5 pin 1, pins 4/5; directions/voltage are not independently known |
| Use LPC1788 UART2 through J15 | **Proposed; no phone capture** | J15-7 RX/J15-8 TX and J15-1 ground |
| Use PSoC5LP P12 UART | **Proposed; no phone capture** | P12[6] RX/P12[7] TX; do not run active AUTO probing |
| Create a Linux 6.x mainline DTS | **Not completed** | Exact IOMUXC and peripheral register maps are missing |
| Build Linux 6.x kernel/modules/DTB/uImage | **Not completed** | No proven board DTS or verified boot yet |

## 7. eMMC and partition map

| Region | Device | Size / role |
|---|---|---|
| MBR | `/dev/mmcblk0` | First 1 MiB backup |
| U-Boot | `/dev/mmcblk0p1` | 2 MiB |
| Environment | `/dev/mmcblk0p2` | 256 KiB |
| Kernel 1 | `/dev/mmcblk0p3` | 32 MiB |
| Kernel 2 | `/dev/mmcblk0p5` | 32 MiB |
| Data | `/dev/mmcblk0p6` | 3.62 GiB |
| Hardware boot 0 | `/dev/mmcblk0boot0` | 2 MiB |
| Hardware boot 1 | `/dev/mmcblk0boot1` | 2 MiB |

No eMMC write was performed during project work. p3 should remain an original/factory fallback; p5 is the intended initial test slot.

## 8. Project file inventory

### 8.1 Project scripts and documentation

| Path | Role |
|---|---|
| `README_PROJECT.md` | Project usage, safety rules, hardware baseline, commands |
| `PROJECT_TECHNICAL_LOG.md` | Detailed technical log, recovery procedure, validation, and future plan |
| `cc_project.py` | Live shell check, backup, audit, package, RAM staging, and flash guard |
| `uImage_rdpatch.sh` | Interactive stock zImage/uImage ramdisk extraction and repacking utility |
| `uboot_hexdump_parser.py` | Reconstruct a binary U-Boot memory region from text hex dumps |
| `login.txt` | Recovered project credential/login information |
| `data/init.sh` | Data-overlay initialization script |
| `ramroot/init` | RAM root initialization and TCP/serial shell startup |

### 8.2 Stock image assets

| Asset | Exact size | SHA-256 |
|---|---:|---|
| `kernels/kernel1` | 33,554,432 bytes | `e7c45dea8b7842d6bdaabc943d5a94aea93365e3b9649f9c544cffe9d1142be7` |
| `kernels/kernel1.patched` | 18,820,036 bytes | `8458a11bf909474b3291f79328922bd32ff23398ace0c2ddeae4692b63f0f769` |
| `kernels/kernel2` | 33,554,432 bytes | `bf91b08f93d485194344578479b4238abc6df151e6ed3c6822cc70c59bde7df5` |
| `bonanza.combo` | 18,820,036 bytes | `8458a11bf909474b3291f79328922bd32ff23398ace0c2ddeae4692b63f0f769` |

The kernel1, kernel1-patched, and kernel2 files are legacy U-Boot ARM kernel images.

Image identification:

- `kernel1`: U-Boot legacy uImage, `Linux-BSP10.14-CC2.1.4.10`, ARM, load `0x10008000`
- `kernel1.patched`: U-Boot legacy uImage, `Linux-BSP10.14-CC2.9.9.99`, ARM, load `0x10008000`
- `kernel2`: U-Boot legacy uImage, `Linux-BSP10.14-CC2.1.0.23`, ARM, load `0x10008000`
- `bonanza.combo`: same patched kernel payload as `kernel1.patched`

### 8.3 RAM root assets

| Asset | Exact size | SHA-256 |
|---|---:|---|
| `uRamdisk` | 1,393,664 bytes | `2c74852027e624fcdb6ab215cf4d086d1e708921f22ee579d70be1c8c09fd41e` |
| `uRamdisk.cpio` | 1,393,664 bytes | `2c74852027e624fcdb6ab215cf4d086d1e708921f22ee579d70be1c8c09fd41e` |
| `uRamdisk.uimage` | 1,393,728 bytes | `2d2376483309e49b7dc450fe2c07118e22192d4392d0140ac1e29d1f36fbdf0a` |
| `ramroot/bin/busybox` | 1,381,776 bytes | `385f8776409b6f69c72f632847548ea171eefe3c57747b72c7edeffab5b39fd8` |

BusyBox is a static ARM 32-bit ELF, EABI5/Linux executable.

### 8.4 RAM root layout

```text
ramroot/
  bin/busybox
  init
  dev/
  proc/
  sys/
  tmp/
  mnt/
```

The BusyBox applet is provided directly as `/bin/busybox`. The init process:

1. mounts procfs;
2. mounts sysfs;
3. mounts devtmpfs or initializes mdev;
4. sets `/proc/sys/kernel/hotplug`;
5. runs mdev;
6. assigns `10.0.0.3/255.255.255.0` to `eth0`;
7. adds `10.0.0.1` as the default gateway;
8. starts `getty` on J5;
9. repeatedly starts `nc -l -p 4444 -e /bin/sh`.

Listener variants were attempted historically, including `nc -l`, `nc -ll`, `telnetd`, and `getty`. None is currently reachable at the snapshot.

### 8.5 Stock graphical root overlay

The existing `data/armroot_overlay` contains:

- `etc/rc.local`
- `etc/X11/xorg.conf`
- `usr/local/bin/keypad2keyboard`
- this overlay is packaged as `armroot_overlay.tar.gz`.

The root overlay package manifest:

| Package entry | SHA-256 |
|---|---|
| `armroot_overlay.tar.gz` | `e7f97f31642aae52b0e0817925d600ed72df3773042a0fbd0643dd3c796ed24e` |
| `kernel1` | `e7c45dea8b7842d6bdaabc943d5a94aea93365e3b9649f9c544cffe9d1142be7` |
| `kernel1.patched` | `8458a11bf909474b3291f79328922bd32ff23398ace0c2ddeae4692b63f0f769` |
| `kernel2` | `bf91b08f93d485194344578479b4238abc6df151e6ed3c6822cc70c59bde7df5` |

### 8.6 Repository and working-tree state

Main repository state:

- repository: `bobg92-stack/Ealpc1788`
- current branch: `main`
- current HEAD: `11f7409e612eedbef1cf1f6e08f09027a48147f9`
- no branch ahead/behind change is isolated to the CaptionCall project.

CaptionCall project working-tree state:

- `.gitignore` modified;
- `data/armroot_overlay/etc/X11/xorg.conf` modified;
- `PROJECT_TECHNICAL_LOG.md` untracked;
- `README_PROJECT.md` untracked;
- `bonanza.combo` untracked;
- `cc_project.py` untracked;
- `ramroot/` untracked;
- `ramroot_extract/` untracked;
- `uRamdisk` untracked;
- `uRamdisk.cpio` untracked;
- `uRamdisk.uimage` untracked;
- no backup or live-audit directory is currently present in the project.

The modified Xorg config contains a corrected input device spelling:

```diff
-InputDevice "BonanzaTS" "CorePoinrter"
+InputDevice "BonanzaTS" "CorePointer"
```

The `.gitignore` additions are:

```text
captioncall_backups/
captioncall_hw_audit/
captioncall_package/
```

The package, backup, and audit directories are intentionally excluded or not yet present. `captioncall_package/` exists locally now but is ignored.

## 9. Recovery tooling

### 9.1 `cc_project.py`

Implemented subcommands:

| Command | Current behavior |
|---|---|
| `check` | Requires TCP `10.0.0.3:4444`; runs UID, uname, CPU, and partition summary |
| `backup` | Streams MBR and selected partitions to the host and writes `SHA256SUMS` |
| `audit` | Runs a read-only BusyBox audit and writes `live_hw_audit.txt` |
| `package` | Copies kernels and overlays into `captioncall_package/` and creates `MANIFEST.SHA256` |
| `stage` | Uploads an image to `/tmp` over TCP and verifies remote size/SHA-256 |
| `flash-slot` | Checks `--apply`, slot, file, and expected SHA-256; direct flashing remains disabled |

Safety properties:

- backup uses read-only `dd if=...` reads;
- audit is read-only;
- staging writes only `/tmp` on the target;
- direct flash never writes eMMC;
- direct flash requires `--apply`, p3/p5 selection, and a matching image hash;
- even with valid arguments, the current implementation exits with an explicit refusal to flash.

### 9.2 Backup command design

The backup command streams these exact regions:

| Backup name | Device | Size |
|---|---|---:|
| `mbr.bin` | `/dev/mmcblk0` | 1 MiB |
| `mmcblk0p1.bin` | `/dev/mmcblk0p1` | 2 MiB |
| `mmcblk0p2.bin` | `/dev/mmcblk0p2` | 256 KiB |
| `mmcblk0p3.bin` | `/dev/mmcblk0p3` | 32 MiB |
| `mmcblk0p5.bin` | `/dev/mmcblk0p5` | 32 MiB |
| `mmcblk0boot0.bin` | `/dev/mmcblk0boot0` | 2 MiB |
| `mmcblk0boot1.bin` | `/dev/mmcblk0boot1` | 2 MiB |

The project’s backup is not complete until both a `SHA256SUMS` file exists and the host independently verifies every received file.

### 9.3 Audit command design

The live audit captures:

- uname, command line, CPU, memory, partitions;
- interrupts and I/O memory;
- input devices;
- I2C platform inventory;
- platform/SDIO/USB devices;
- LEDs, backlight, and thermal devices;
- stock config files and scripts;
- an IOMUXC register dump from `0x020E0000` through `0x020E0960`.

The RAM shell must be reachable before this command can produce useful output.

## 10. U-Boot recovery procedure

### 10.1 Board network setup

At U-Boot:

```text
setenv ipaddr 10.0.0.3
setenv serverip 10.0.0.1
setenv netmask 255.255.255.0
ping 10.0.0.1
```

The verified U-Boot environment also included:

```text
ipaddr=192.168.1.88
serverip=192.168.1.100
netmask=255.255.255.0
ethaddr=48:65:EE:22:41:C2
btaddr=48:65:EE:22:41:C3
```

Historical TFTP boot proof:

- U-Boot reported FEC link up;
- U-Boot reported host `10.0.0.1` was alive;
- the FEC successfully loaded or reached network boot images.

### 10.2 RAM boot

Stock image and RAM-disk records:

```text
bonanza.combo:
  18,820,036 bytes

uRamdisk.uimage:
  1,393,728 bytes
```

Load and boot commands:

```text
tftpboot 0x10900000 bonanza.combo
tftpboot 0x14000000 uRamdisk.uimage

setenv bootargs console=ttymxc1,115200 rdinit=/init init=/init ip=10.0.0.3::10.0.0.1:255.255.255.0:bonanza:eth0:off NoReset hardware_revision=5

bootm 0x10900000 0x14000000
```

Stock kernel details:

- Linux-BSP10.14-CC2.9.9.99;
- Linux 3.0.35;
- ARM uncompressed uImage;
- load address `0x10008000`;
- entry point `0x10008000`.

The stock kernel load and boot were recorded as successful through hardware enumeration and Ethernet configuration. The latest RAM TCP listener was not recorded as reachable.

## 11. RAM-disk patch utility

`uImage_rdpatch.sh`:

- extracts the zImage payload from a legacy uImage;
- tries to gunzip the zImage;
- uses `vmlinux-to-elf` and `objdump` to locate `__irf_start` and `__irf_end`;
- extracts the embedded XZ ramdisk;
- waits for manual edits;
- repacks the ramdisk with `cpio` and XZ CRC32;
- pads it to the original embedded size;
- writes two known touchscreen instruction byte patches;
- creates a new legacy ARM uImage.

The script requires manual interaction and should not be treated as a repeatable unattended build tool.

The embedded ramdisk build command historically used:

```bash
find ramroot -print0 |
  cpio --null -ov --format=newc --owner=root:root \
  > uRamdisk.cpio

cp uRamdisk.cpio uRamdisk

mkimage \
  -A arm \
  -O linux \
  -T ramdisk \
  -C none \
  -a 0 \
  -e 0 \
  -n "Bonanza UART+TCP RAM root" \
  -d uRamdisk uRamdisk.uimage
```

## 12. Mainline and hardware-reverse-engineering targets

No DTS or Linux 6.x port can be safely claimed until the following live values are captured:

- exact LVDS timing and RGB/panel data format;
- FT5x06 reset and interrupt GPIO;
- keypad row/column GPIO;
- rotary A/B GPIO;
- hook, ringer, and keypad GPIO;
- LED GPIOs and polarity;
- PWM backlight GPIO and channel;
- SGTL5000 MCLK/SSI pins;
- Ethernet PHY address and reset GPIO;
- USB VBUS GPIOs;
- Wi-Fi SDIO reset and enable GPIO;
- Bluetooth UART/RTS/CTS and reset GPIO;
- Wi-Fi/Bluetooth firmware and NVRAM paths;
- JTAG routing;
- RTC backup;
- regulator and PMIC mapping;
- all IOMUXC values.

These values must come from live register/IOMUXC work or board documentation. Guessing unverified pin assignments is unsafe.

## 13. Intended staged test plan

1. Reactivate TFTP and restore host Ethernet configuration.
2. Restore J5 serial access.
3. Boot `bonanza.combo` plus `uRamdisk.uimage` in RAM.
4. Verify Ethernet and the TCP shell or J5 shell.
5. Verify `/dev/mmcblk0*`.
6. Capture a full verified live backup.
7. Run `cc_project.py audit`.
8. Capture all IOMUXC values.
9. Test framebuffer and touch.
10. Test keypad, rotary, hook, ringer, LEDs, backlight, audio, USB, Wi-Fi, Bluetooth, and RTC.
11. Test the stock desktop root overlay or another temporary root filesystem.
12. Only after stable RAM operation and a complete backup: test p5.
13. Leave p3 and U-Boot environment untouched and keep J5 recovery available.

## 14. Intended p5 flash procedure

Keep p3 as the known factory/kernel-1 fallback and initially use p5 only.

The historical procedure is:

```text
mmc dev 3
mmc write <loadaddr> 11400 10000
```

Pre-flash requirements:

- complete verified eMMC backup;
- independent SHA-256 verification;
- image size verification;
- verified p5 image;
- p3 left untouched;
- U-Boot environment preserved;
- J5 connected;
- TFTP RAM recovery retained.

Post-flash verification must cover:

- p5 image header;
- kernel log;
- eMMC and data partition;
- display;
- touch;
- keypad;
- LEDs;
- Ethernet;
- USB;
- audio;
- Bluetooth;
- Wi-Fi;
- ability to return to p3/U-Boot recovery.

## 15. Current completion matrix

| Area | Status |
|---|---|
| J5/U-Boot access | Completed historically |
| CP2102 console detection | Present |
| Ethernet FEC link | Proven historically |
| TFTP configuration | Configured historically; service currently inactive |
| ARM BusyBox RAM root | Created |
| RAM root package | Created |
| Stock kernel TFTP load | Proven historically |
| uRamdisk TFTP load | Proven historically |
| Stock kernel hardware boot | Proven through enumeration |
| eMMC partition map | Enumerated |
| Stock package manifest | Created and package entries verified |
| eMMC writes | None |
| Live TCP shell | Not currently reachable |
| Live shell backup | Not completed |
| Live hardware audit | Not completed |
| Exact IOMUXC dump | Not completed |
| Proprietary firmware extraction | Not completed |
| Framebuffer/touch validation | Not completed from the latest RAM state |
| Stock desktop deployment | Not completed |
| p5/p3 flash testing | Not completed |
| Mainline DTS | Not created |
| Linux 6.x build | Not started/proven |

## 16. Safety position

The project should remain RAM-only until all of the following are true:

1. a live shell is reliable;
2. the complete eMMC backup arrives on the host;
3. every backup SHA-256 is independently verified;
4. RAM boot is stable;
5. the test image is verified;
6. p3 remains untouched;
7. U-Boot/J5 recovery remains available.

Do not write to eMMC based only on the package manifest or historical boot success. Do not guess peripheral pin assignments for a mainline DTS. Do not enable direct flashing without independent backup/hash validation.

## 17. Conversation context and chat-derived requirements

The source chat session is identified by this workspace URI:

`vscode://agents/agent-host-session/ahp-session/13c68890-5b3b-447a-8a3a-dab6df6c6f5e`

### 17.1 Visible request sequence

1. The initial request asked for a Markdown document containing “all information” about “this and our current state.”
2. The assistant initially gathered a repository-wide workspace snapshot and identified the workspace as a multi-project repository.
3. The user clarified: “just for captioncall project.”
4. The assistant narrowed the report to `dumping-ground-main/bonanza_hacks` and collected project files, hardware state, Git state, image hashes, live network/serial/TFTP state, and remaining work.
5. The user supplied this VS Code agent session URI and requested that the chat be read and added to the report.

### 17.2 Scope decision

The CaptionCall scope overrides the earlier repository-wide interpretation. The report intentionally excludes LPC1788/NuttX, PSoC/RingNet/Wi-Spy, the ESP32 PlatformIO project, and the web UI from the main content.

### 17.3 Confirmed chat conclusions

- The user requested a deliverable Markdown file, not only an on-screen summary.
- The deliverable was narrowed specifically to the CaptionCall 67TB project.
- Historical success must be distinguished from current reachability.
- The report must preserve the project’s no-eMMC-write safety position.
- The report must include the verified stock package, RAM boot records, tooling, working-tree state, live host state, and remaining work.

### 17.4 Captured chat URI

```text
vscode://agents/agent-host-session/ahp-session/13c68890-5b3b-447a-8a3a-dab6df6c6f5e
```

## 18. Evidence confidence and citation rules

### 18.1 Confidence definitions

- **Live-verified:** observed directly on this board or from a live command/output snapshot.
- **Historical-verified:** recorded from an earlier successful session or technical log.
- **Implemented/prepared:** source code or package assets exist, but the live target did not confirm the behavior.
- **Attempted:** explicitly tried or described as tried; the result was not positive or is not fully verified.
- **User-reported:** supplied by the user or an earlier chat record, but not independently measured.
- **Public-source-only:** reported for another unit or product family; not proof of this exact board.
- **Proposed:** a connection plan or future test, not established hardware fact.
- **Not completed:** no verified result exists.

### 18.2 Citation precedence

1. Live command/output and this-board measurements.
2. The technical log and project source files that directly describe this board.
3. The project's own public/artifact review for exact prior attempts.
4. User reports that may guide a setup but remain unmeasured.
5. Public teardown articles and manuals, used only as leads and not as exact board pinouts.

No public account or source dossier should override a direct live result.

## 19. Works cited

### 19.1 Project and workspace sources

1. `dumping-ground-main/bonanza_hacks/README_PROJECT.md` - project safety rules, hardware baseline, commands, and mainline track.
2. `dumping-ground-main/bonanza_hacks/PROJECT_TECHNICAL_LOG.md` - live boot findings, U-Boot networking, RAM root, package, backup, audit, and completion status.
3. `dumping-ground-main/bonanza_hacks/cc_project.py` - live shell, backup, audit, package, stage, and flash guard implementation.
4. `dumping-ground-main/bonanza_hacks/ramroot/init` - RAM root mounts, network setup, getty, and TCP listener implementation.
5. `dumping-ground-main/bonanza_hacks/uImage_rdpatch.sh` - embedded ramdisk extraction/repacking and legacy image patch workflow.
6. `dumping-ground-main/bonanza_hacks/uboot_hexdump_parser.py` - reconstructing U-Boot memory dumps from text output.
7. `dumping-ground-main/bonanza_hacks/data/armroot_overlay/etc/X11/xorg.conf` - framebuffer/touch Xorg configuration.
8. `dumping-ground-main/bonanza_hacks/data/armroot_overlay/etc/rc.local` - X, keypad, and SSH overlay startup.
9. `dumping-ground-main/bonanza_hacks/data/armroot_overlay/usr/local/bin/keypad2keyboard` - physical keypad-to-evdev mapping implementation.
10. `dumping-ground-main/bonanza_hacks/captioncall_package/MANIFEST.SHA256` - package SHA-256 manifest.
11. `dumping-ground-main/bonanza_hacks/login.txt` - historical login string record.
12. `CAPTIONCALL_67TB_SOURCE_REVIEW.md` - exact evidence limits, source review, J5 ESP32 history, and LPC/PSoC integration findings.
13. `CaptionCall 67TB Specs & Josh Max Hacking Guide.md` - compiled community/product report and reverse-engineering reference.

### 19.2 External or public sources identified by the project

1. Josh Max, “Running DOOM on a Hacked CaptionCall Landline,” 2021-08-11:  
   https://joshumax.github.io/general/2021/08/11/running-doom-on-captioncall.html
2. Josh Max, `dumping-ground`/`bonanza_hacks` repository:  
   https://github.com/joshumax/dumping-ground/tree/main/bonanza_hacks
3. Sorenson, CaptionCall product page:  
   https://sorenson.com/captioncall/
4. Sorenson, CaptionCall 67T phone guide:  
   https://sorenson.com/wp-content/uploads/2024/08/guide-captioncall-67t-phone.pdf
5. RehabMart, CaptionCall 67TB user manual:  
   https://www.rehabmart.com/pdfs/captioncall_67tb_amplified_captioned_phone_user_manual.pdf
6. Hackster.io, Josh Max de‑demonized/DOOM phone coverage, 2021:  
   https://www.hackster.io/news/josh-max-dials-up-a-demon-hacking-a-captioncall-landline-to-create-a-dedicated-doom-device-e4dd8225a1c1
7. Hackaday, “DOOM On A Desk Phone Is Just The Tip Of The Iceberg,” 2021-08-13:  
   https://hackaday.com/2021/08/13/doom-on-a-desk-phone-is-just-the-tip-of-the-iceburg/
8. Hackaday, “A CaptionCall Phone Succumbs To DOOM, Again,” 2025-03-02:  
   https://hackaday.com/2025/03/02/a-captioncall-phone-succumbs-to-doom-again/
9. Parker Reed, CaptionCall project video:  
   https://www.youtube.com/watch?v=t5-X1oKxfK0
10. Parker Reed, input-remapping code and Xorg configuration gist:  
    https://gist.github.com/parkerlreed/3503cd36ff0c1b381f3ea56a8498f5d2
11. CyberGibbons, “Recovering Firmware Through U-Boot”:  
    https://cybergibbons.com/hardware-hacking/recovering-firmware-through-u-boot/

### 19.3 Live-session observations for this snapshot

The 2026-12-11 snapshot observations came from direct workspace and host checks:

- `git status --short --branch` and scoped project status;
- `sha256sum`;
- `file` on kernel, RAM-disk, CPIO, and BusyBox assets;
- TCP reachability check for `10.0.0.3:4444`;
- `ip -brief address show eth0`;
- `/dev/ttyUSB0` and stable CP2102 by-id device listing;
- `systemctl is-active tftpd-hpa`;
- directory listings for `/srv/tftp` and `/var/lib/tftpboot`;
- package manifest verification.

## 20. Reusable software-engineering prompt

Copy and use the following as the opening prompt for a coding agent or engineering assistant working on this project:

```text
You are a senior embedded Linux and hardware-software engineer working in the
/home/bg9211014/lpc1788_workspace repository on the CaptionCall 67TB / CapCall
Bonanza Board V1 project.

Your job is to repurpose and maximize the practical capabilities of this exact
phone while preserving the original system, eMMC, U-Boot environment, boot
fallbacks, and the ability to recover from every failed change.

Do not begin by assuming that public teardown accounts describe this exact
board. Separate live-verified evidence, historical evidence, user reports,
public/community reports, attempted work, proposed work, and untested plans.
Treat direct boot logs, device files, IOMUXC/register reads, measured voltages,
and board photos as stronger evidence than articles or general guides.

SYSTEM/BOARD BASELINE:
- Live identity: CapCall Bonanza Board V1, hardware revision 5.
- SoC: NXP i.MX6 DualLite / i.MX6DL, 2x ARMv7 Cortex-A9, approximately 1 GiB
  DDR3.
- Live storage: 3.68 GiB SanDisk SEM04G eMMC.
- Live boot: Linux 3.0.35-2213-g7e8c89c.
- Live boot was historically proven to enumerate FT5x06 touch, rotary encoder,
  keypad, ringer/GPIO keys, SGTL5000 audio, Bluetooth audio, FEC Ethernet,
  LCD/LPD, USB EHCI, VPU/VDOA, CAAM, SDIO/mmc0, and eMMC/mmc1.
- Display: 1024x600 LVDS RGB666, 60 Hz.
- Network: FEC0/Davicom DM9161A.
- Ethernet MAC: 48:65:EE:22:41:C2.
- Bluetooth MAC: 48:65:EE:22:41:C3.
- Wi-Fi/BT: Ampak/Broadcom BCM4330.
- Debug serial: J5 / CP2102, /dev/ttyUSB0, 115200 8N1.
- Board recovery IP: 10.0.0.3/24.
- Host recovery IP: 10.0.0.1/24.
- U-Boot image: bonanza.combo / Linux-BSP10.14-CC2.9.9.99.
- RAM disk: uRamdisk/uRamdisk.uimage.
- Existing project: dumping-ground-main/bonanza_hacks.

PARTITION AND RECOVERY BASELINE:
- /dev/mmcblk0 = 3.68 GiB eMMC.
- p1 = U-Boot, p2 = U-Boot environment, p3 = 32 MiB kernel1,
  p5 = 32 MiB kernel2/test slot, p6 = approximately 3.62 GiB data.
- Hardware boot0/boot1 are 2 MiB regions.
- Preserve p3 as factory/kernel fallback unless the user explicitly approves a
  later change after complete backup verification.
- Keep J5/U-Boot recovery available.
- Make RAM/TFTP boot the only early test deployment path.

ABSOLUTE SAFETY RULES:
1. Never write to eMMC, U-Boot environment, boot0/boot1, p3, p5, or p6 unless
   the user explicitly authorizes a later flash step in a separate decision.
2. Never use destructive reset, erase, wipe, partition, format, or checkout
   commands as part of exploration.
3. Preserve every existing modification, kernel, package, backup, and script.
4. Do not discard, reset, stash, rebase, or overwrite untracked work.
5. Complete verified backup before any flash plan.
6. Verify image size and SHA-256 independently before staging or flashing.
7. Never guess pinmux, GPIO, regulator, codec, LVDS, touch, Wi-Fi, Bluetooth,
   Ethernet, keypad, rotary, hook, ringer, LED, or USB mappings.
8. Do not connect this phone's RJ11 line conductors or unknown voltages to
   logic UART, GPIO, JTAG, or an MCU.
9. Do not run active or reset-style auto-probing on J5.
10. J5 pin 1 was reported by the user as ground and pins 4/5 as communication
    lines. TX/RX direction and voltage are not known. Verify both with
    non-destructive passive measurements before bus attachment.
11. Proposed LPC UART2 is J15-7 RX, J15-8 TX, J15-1 GND. Proposed PSoC5LP
    UART is P12[6] RX and P12[7] TX. These are not confirmed phone wiring.
12. Do not claim public 67T/67TB, i.MX6 Quad, 4 GiB, JTAG, or pinout
    characteristics as facts about this exact i.MX6DL board.

DOCUMENTED COMMUNICATION METHODS:
- J5 CP2102 UART at 115200 8N1.
- U-Boot serial console through J5.
- U-Boot FEC/TFTP/ICMP network recovery.
- RAM boot through bonanza.combo and uRamdisk.uimage.
- TCP shell at 10.0.0.3:4444 implemented by BusyBox nc.
- BusyBox getty on ttymxc1 at 115200.
- Telnet port 23 was attempted but not verified.
- ESP32-D was previously reported on J5 pin 1 plus pins 4/5, but the exact
  direction and voltage are not recorded.
- USB EHCI may support storage or alternate userspace, but this is not fully
  characterized.
- Wi-Fi/Bluetooth are BCM4330/SDIO targets requiring live audit.
- JTAG-looking pads were mentioned publicly, but no validated pinout exists.
- I2C, platform devices, SDIO, USB sysfs, IOMUXC, GPIO, PWM, and regulator
  interfaces must be discovered live.

UBOOT ENTRY:
1. Open J5 with picocom or the installed serial terminal at 115200 8N1.
2. Power/reset the board while repeatedly pressing Space.
3. Stop in the Bonanza U-Boot prompt.
4. Before saving environment variables, run printenv, bdinfo, mmc info,
   mmc part, and inspect only; never write.
5. For recovery networking:
   setenv ipaddr 10.0.0.3
   setenv serverip 10.0.0.1
   setenv netmask 255.255.255.0
   ping 10.0.0.1
6. Preferred RAM test path:
   tftpboot 0x10900000 bonanza.combo
   tftpboot 0x14000000 uRamdisk.uimage
   setenv bootargs console=ttymxc1,115200 rdinit=/init init=/init
   ip=10.0.0.3::10.0.0.1:255.255.255.0:bonanza:eth0:off NoReset
   hardware_revision=5
   bootm 0x10900000 0x14000000

REPURPOSEMENT OBJECTIVES:
1. Restore and verify reliable J5/TCP RAM-shell communication.
2. Build a read-only/live backup workflow and capture MBR, p1, p2, p3, p5,
   boot0, boot1, and an independently verified SHA-256 manifest.
3. Capture a complete live hardware audit: uname, cmdline, CPU, memory,
   partitions, interrupts, iomem, input devices, I2C, platform/SDIO/USB,
   LEDs, backlight, thermal, stock config, and IOMUXC registers.
4. Identify exact LVDS timing, FT5x06 reset/IRQ, keypad rows/columns,
   rotary pins, hook/ringer pins, LEDs, PWM, SGTL5000 MCLK/SSI, Ethernet PHY
  /reset, USB VBUS, Wi-Fi SDIO reset/enable, Bluetooth UART/reset, NVRAM,
   RTC, watchdog, PMIC/regulators, and JTAG state.
5. Make framebuffer, touch, keypad, rotary, ringer, audio, Ethernet, USB,
   Wi-Fi, Bluetooth, and storage work first in RAM.
6. Preserve existing stock UI behavior until a safe replacement is proven.
7. Use the existing stock overlay, Xorg fbdev/evdev configuration, and
   keypad2keyboard utility as reference, not as proof of a live fix.
8. Build a board-specific mainline DTS and Linux 6.x port only after live
   IOMUXC/peripheral evidence is complete.
9. Test kernel/modules/DTB/uImage from TFTP RAM before touching p3 or p5.
10. Plan p5 as the first test slot and preserve p3. Add A/B confirmation,
    watchdog recovery, rollback environment, and recovery procedures.

WORKFLOW:
- Read enough code, logs, scripts, assets, and source review before editing.
- Inspect git status in each affected repository before any change.
- Use narrow, reversible changes and preserve existing local modifications.
- Build or syntax-check in the smallest relevant scope.
- Record exact image size, SHA-256, toolchain, build command, and result.
- Never claim success until output is measurable and reproducible.
- State "unverified," "historical," "attempted," or "failed" explicitly.
- If a live shell is unavailable, do not fabricate backup or audit results.
- If a required electrical or register detail is missing, stop and state what
  evidence is needed rather than guessing.
- Keep an ordered experiment log with date, hypothesis, command/action,
  observed result, and next test.

ACCEPTANCE CRITERIA:
- J5 shell and/or TCP 4444 shell are reproducibly reachable.
- Complete eMMC backup and independent SHA-256 verification exist.
- Live audit and IOMUXC evidence exist.
- RAM boot is stable across at least one clean reboot cycle.
- Each peripheral is tested and has evidence at a device/sysfs/input/audio/
  network level appropriate to that peripheral.
- Mainline or replacement kernel is proven through RAM/TFTP boot.
- No original partition is modified until every pre-flash gate passes.
- p3 rollback is preserved and p5 is the only initially allowed test slot.
- A final report lists worked, failed, attempted, not attempted, and not
  measured items with exact commands, hashes, and source citations.
```

## 21. Primary source files

- Project README: [README_PROJECT.md](dumping-ground-main/bonanza_hacks/README_PROJECT.md)
- Technical log: [PROJECT_TECHNICAL_LOG.md](dumping-ground-main/bonanza_hacks/PROJECT_TECHNICAL_LOG.md)
- Tooling: [cc_project.py](dumping-ground-main/bonanza_hacks/cc_project.py)
- RAM init: [ramroot/init](dumping-ground-main/bonanza_hacks/ramroot/init)
- Package manifest: [MANIFEST.SHA256](dumping-ground-main/bonanza_hacks/captioncall_package/MANIFEST.SHA256)
- Root overlay: [data/armroot_overlay](dumping-ground-main/bonanza_hacks/data/armroot_overlay)
- Hardware/source review: [CAPTIONCALL_67TB_SOURCE_REVIEW.md](CAPTIONCALL_67TB_SOURCE_REVIEW.md)
- Hardware/reverse-engineering reference: [CaptionCall 67TB Specs & Josh Max Hacking Guide.md](<CaptionCall 67TB Specs & Josh Max Hacking Guide.md>)
- Reusable engineering prompt: [CAPTIONCALL_67TB_SOFTWARE_ENGINEERING_PROMPT.md](CAPTIONCALL_67TB_SOFTWARE_ENGINEERING_PROMPT.md)
