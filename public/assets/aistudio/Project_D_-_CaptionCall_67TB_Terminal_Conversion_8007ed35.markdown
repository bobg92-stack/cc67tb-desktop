# Project D: CaptionCall Model 67TB Terminal Conversion

## 1. Project Overview & Target Architecture
* **Project Designation:** Project D — CaptionCall 67TB Portable Linux Unit
* **Base Hardware:** CaptionCall Model 67TB (Bluetooth-enabled variant of the Sorenson/CaptionCall 67T captioned telephone)
* **Primary Objective:** Repurpose the proprietary desk phone hardware into a portable, standalone Linux workstation, RF/wardriving terminal, and emergency communications unit.
* **Workbench / Station Role:** Also configured to serve as a standalone RF waterfall display, audio spectrum analyzer, or telemetry data logger receiving serial/Wi-Fi telemetry from an ESP32, leveraging its onboard 58 dB TIA-4953 audio amplifier, RJ9 handset port, and RJ11 FXO/DAA line isolation circuitry.

---

## 2. Core Hardware Specifications (Model 67TB)
* **SoC:** NXP / Freescale **i.MX6 Quad** (Quad-core ARM Cortex-A9 / ARMv7-A architecture)
* **Memory (RAM):** 1 GB DDR3
* **Internal Flash Storage:** 4 GB eMMC / NAND Flash (`/dev/mmcblk0`), partitioned into U-Boot bootloader, kernel partitions (`kernel1` / `/dev/mmcblk0p3`), and factory root filesystem
* **External Storage:** Configured to use a **32 GB SD card** (or USB storage) to host the full Linux root filesystem (`rootfs`)
* **Display:** 7-inch capacitive touchscreen LCD (`800x480`, Linux framebuffer `/dev/fb0`)
* **Physical Controls:**
  * Backlit numeric and function keypad
  * Rotary volume encoder knob with integrated multi-color LED ring
  * Tactile function buttons
  * Magnetic/mechanical handset switchhook
* **Connectivity & Audio:**
  * Integrated Bluetooth (`67TB` variant)
  * 10/100 Ethernet + Wi-Fi interface
  * USB host port
  * RJ9 handset port, 3.5 mm / 2.5 mm headset jacks, and RJ11 telephone line (FXO/DAA) port

---

## 3. PCB Interfaces, Pinouts & Hardware Notes

### Primary Debug Interface: `J5` UART Header
* **Logic Level:** Strict **3.3V TTL** (*Do not apply 5V or 12V RS-232*)
* **Pins:** `TX`, `RX`, `GND` (*Leave `VCC` disconnected*)
* **Serial Parameters:** `115200 baud, 8N1` (No flow control)
* **Bridge Hardware:** Flashed and accessed via an **Adafruit Metro Mini** (operating at `3.3V` logic)
* **Function:** Provides direct serial console access to the **U-Boot bootloader** and Linux kernel shell.

### ARM JTAG Pads
* Standard ARM JTAG pads are present on the mainboard, but factory traces connecting the pads to the i.MX6 SoC are **cut/unbridged** on production units. All low-level recovery and flashing should be performed via the **`J5` UART header**.

### Custom Expansion & Peripheral Integrations
* **16-Pin Thermostat Connector Port:** Wired as a multi-purpose expansion bus for 2.4/5 GHz Wi-Fi & BLE wardriving and emergency comms modules.
* **Ring Pathlight RF Module:** Integrated for low-power wireless and long-range mesh capabilities:
  * **BLE SoC:** Nordic `nRF52832`
  * **LoRa Transceiver:** Semtech `LLCC062` (915 MHz band)
* **Two-Way Radio Interface:** Integrated **Craftsman walkie-talkie** (`CM333` / `KEPC-1314-1`) for voice/data RF bridging.

---

## 4. Target Operating System & Software Stack
* **Root Filesystem (`rootfs`):** **Josh Max’s Debian ARM (`armhf`)** or custom Kali ARM build hosted on external 32 GB SD/USB storage.
* **Window Manager / UI:** `i3wm` or `IceWM` running atop `Xorg` (`fbdev` video driver, `mesa` software rendering, and `evdev` input handling).
* **Custom Input Mapping:** Front-panel keypad, rotary volume knob, and switchhook mapped to standard Linux `evdev` keyboard/media events (based on Parker Reed's C input daemon).

---

## 5. Rooting, Bootloader Bypass & Kernel Patching Workflow

### Step 1: Serial Access & Root Login
1. Connect the 3.3V USB-to-TTL serial bridge (Adafruit Metro Mini) to `J5` (`TX` $\rightarrow$ `RX`, `RX` $\rightarrow$ `TX`, `GND` $\rightarrow$ `GND`).
2. Open a terminal at `115200 8N1` and power on the 67TB.
3. **Legacy Firmware:** Log in at the serial prompt using default credentials:
   * **User:** `root`
   * **Password:** `y4u8it`
4. **Patched Firmware:** Interrupt U-Boot during the boot countdown over `J5` UART and append `init=/bin/sh` to `bootargs` to drop directly into a root shell (or dump flash partitions to extract updated `/etc/shadow` hashes).

### Step 2: Backup & Patch the Kernel (`kernel1`)
The factory firmware runs a watchdog and auto-relaunch loop for the proprietary Qt CaptionCall application. To run a custom userspace cleanly:
1. Dump the active kernel partition from internal flash:
   ```bash
   dd if=/dev/mmcblk0p3 of=/tmp/kernel1.img
   ```
2. Unpack the `uImage` and embedded `initramfs` / `cpio` archive on a Linux host.
3. Disable or comment out the CaptionCall application launch scripts and watchdog service in `/etc/init.d/` (or `rcS`).
4. Repack the `initramfs` and `uImage` into `kernel1.patched`, then flash it back to `/dev/mmcblk0p3`:
   ```bash
   dd if=/tmp/kernel1.patched of=/dev/mmcblk0p3
   sync
   ```

### Step 3: Mount & Chroot into External Debian `rootfs`
1. Format the external 32 GB SD card / USB drive as `ext4` and extract the Debian `armhf` rootfs onto it.
2. Mount virtual filesystems and enter the Debian environment:
   ```bash
   mount /dev/sda1 /mnt/debian
   mount -t proc /proc /mnt/debian/proc
   mount -t sysfs /sys /mnt/debian/sys
   mount -o bind /dev /mnt/debian/dev
   mount -o bind /dev/pts /mnt/debian/dev/pts
   chroot /mnt/debian /bin/bash
   ```
3. Start `Xorg` (`startx`) configured to output to `/dev/fb0` with `evdev` touchscreen and keypad bindings.

---

## 6. Reference Documentation & External Sources
* **Josh Max — *Running DOOM on a Hacked CaptionCall Landline* (2021):**  
  [https://joshumax.github.io/general/2021/08/11/running-doom-on-captioncall.html](https://joshumax.github.io/general/2021/08/11/running-doom-on-captioncall.html)  
  *Covers PCB disassembly, cut JTAG traces, `J5` UART discovery, `kernel1` patching, `debootstrap` ARM Debian setup, and `Xorg` configuration.*
* **Hackster.io Feature — *Josh Max Dials Up a Demon, Hacking a CaptionCall Landline*:**  
  [https://www.hackster.io/news/josh-max-dials-up-a-demon-hacking-a-captioncall-landline-to-create-a-dedicated-doom-device-e4dd8225a1c1](https://www.hackster.io/news/josh-max-dials-up-a-demon-hacking-a-captioncall-landline-to-create-a-dedicated-doom-device-e4dd8225a1c1)
* **CaptionCall Model 67TB Official User Manual (Hardware & External Ports):**  
  [https://www.rehabmart.com/pdfs/captioncall_67tb_amplified_captioned_phone_user_manual.pdf](https://www.rehabmart.com/pdfs/captioncall_67tb_amplified_captioned_phone_user_manual.pdf)
* **Parker Reed (2025 Community Write-Up):**  
  *Documents flash-dump password recovery on newer firmware revisions and provides a C daemon for mapping front-panel keys, rotary encoder, and switchhook events to Linux `evdev`.*
* **Google Drive Archive Files:**
  * `CaptionCall 67TB Specs & Josh Max Hacking Guide.md`
  * `Please give me a master file across all of our con...`