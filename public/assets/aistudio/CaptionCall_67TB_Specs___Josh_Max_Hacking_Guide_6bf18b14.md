# CaptionCall 67TB Hardware Specifications & Reverse-Engineering Reference

*Note: This document compiles hardware specifications, reverse-engineering teardowns, and custom Linux/rooting workflows (including Josh Max's documented methodology) for repurposing the CaptionCall 67T / 67TB terminal.*

---

## 1. Hardware Specifications (CaptionCall 67T / 67TB)

The **CaptionCall 67TB** (the Bluetooth-enabled variant of the Sorenson/CaptionCall 67T captioned telephone) is built on a surprisingly capable embedded Linux single-board architecture rather than basic microcontroller hardware.

### Core Compute & Memory
* **SoC (System on Chip):** NXP / Freescale **i.MX6 Quad** (Quad-core ARM Cortex-A9 / ARMv7 architecture)
* **RAM:** 1 GB DDR3
* **Internal Storage:** 4 GB eMMC / NAND Flash (`/dev/mmcblk0`)
* **Operating System:** Embedded Linux running a custom proprietary Qt/UI application atop a **Buildroot** userspace

### Display & User Interface
* **Screen:** 7-inch capacitive touchscreen LCD
* **Physical Controls:** 
  * Backlit physical numeric keypad
  * Rotary volume encoder knob with multi-color LED ring (Green / Amber / Red)
  * Dedicated tactile buttons (Captions, Speakerphone, Home, etc.)
  * Magnetic/mechanical handset switchhook

### Audio & Telephony Hardware
* **Amplification:** Up to 58 dB audio amplification (TIA-4953 compliant)
* **Audio I/O:** 
  * Standard RJ9 handset port (speaker + microphone)
  * Built-in speakerphone with directional microphone
  * 2.5mm neckloop / auxiliary audio jack
* **Telephony Interface:** Standard RJ11 analog PSTN landline port (FXO/DAA isolation circuitry)

### Connectivity & Power
* **Networking:** 10/100 Ethernet (RJ45) + Wi-Fi
* **Wireless (67TB Specific):** Integrated Bluetooth module (for pairing hearing aids/headsets)
* **Power Input:** External DC barrel jack (typically 12V DC wall adapter; internal step-down buck regulators supply 5V, 3.3V, and core rails)

---

## 2. Internal PCB & Debug Interfaces

When opening the outer clamshell housing (secured by screws hidden beneath rubber feet and labels), the mainboard exposes several critical hardware interfaces:

1. **UART Serial Header (Primary Entry Point):**
   * An unpopulated or shrouded multi-pin header on the PCB provides direct TTL serial console access (`3.3V` logic levels—**do not use 12V RS-232**).
   * Standard UART parameters: `115200 baud, 8N1` (`TX`, `RX`, `GND`).
   * Connects directly to the U-Boot bootloader and Linux kernel console.
2. **ARM JTAG Pads:**
   * A standard ARM JTAG footprint is present on the PCB, though on production units the traces leading from the pads to the i.MX6 SoC are often factory-cut or left unbridged.
3. **Storage Layout (`/dev/mmcblk0`):**
   * The internal flash is partitioned into bootloader (U-Boot), kernel partitions (`kernel1` / `mmcblk0p3`), and root filesystem partitions.

---

## 3. Summary of the Josh Max Teardown & Hacking Guide

In August 2021, security researcher and hardware hacker **Josh Max** published a teardown titled *"Running DOOM on a Hacked CaptionCall Landline"*, demonstrating how to gain full root shell access and run arbitrary ARMv7 Linux software (such as a Debian chroot and *DOOM*) on the 67T hardware.

### Step-by-Step Methodology

#### Phase 1: Physical Access & Serial Console
1. Pry apart the two halves of the outer plastic casing after removing the base screws.
2. Locate the populated plastic UART header on the mainboard.
3. Wire a `3.3V` USB-to-TTL UART adapter (`GND` to `GND`, `TX` to `RX`, `RX` to `TX`—leave `VCC` disconnected).
4. Open a serial terminal at `115200 8N1` and power on the unit to observe U-Boot and Linux boot logs.

#### Phase 2: Root Login (Early Firmware Revisions)
* On earlier firmware versions documented in Josh Max's guide, dropping to a serial login prompt allowed direct root access using the hardcoded factory credentials:
  * **Username:** `root`
  * **Password:** `y4u8it`
* *(Note on Later Firmware Revisions: Sorenson/CaptionCall subsequently patched the default root password and locked down serial login prompts. Later community researchers, such as Parker Reed in 2025, bypassed this by dumping the flash chip/partitions, cracking the updated password hash via Hashcat, or interrupting U-Boot to pass `init=/bin/sh`.)*

#### Phase 3: Kernel & Ramdisk Modification
1. **Dumping the Kernel:** Once shell access is obtained, dump the existing kernel/boot partition from the internal eMMC/NAND (`dd if=/dev/mmcblk0p3 of=/tmp/kernel1.img`).
2. **Unpacking & Patching:** Extract the initramfs / ramdisk from the dumped image to disable watchdog timers or startup scripts that automatically force-launch the proprietary CaptionCall UI or reboot the device if the phone app closes.
3. **Flashing Back:** Write the modified kernel image back to the flash partition:
   ```bash
   dd if=kernel1.patched of=/dev/mmcblk0p3
   ```

#### Phase 4: Running Custom Linux Userspace (Debian Chroot)
1. Because the stock Buildroot environment lacks a full package manager and standard libraries, prepare an `armhf` (ARMv7) **Debian chroot** environment on an external USB flash drive or spare internal storage space.
2. Mount `/proc`, `/sys`, `/dev`, and `/dev/pts` into the chroot directory.
3. Launch standard ARMv7 Linux binaries, X11/framebuffer applications, SDR/audio processing tools, or custom Python/C programs directly on the 7-inch touchscreen and quad-core i.MX6 processor.

---

## 4. Repurposing Potential for Your Station / Lab Bench

If you are integrating or repurposing a **CaptionCall 67TB** alongside your VLF/RF projects:
* **Dedicated Waterfall / DSP Display:** With a Quad-Core ARM Cortex-A9, 1GB RAM, and a 7" touchscreen running Debian `armhf`, it can act as a standalone waterfall display, audio spectrum analyzer, or data logger receiving serial/Wi-Fi data from your ESP32.
* **High-Gain Audio Stage:** The built-in 58 dB amplifier, handset/speakerphone audio codec, and RJ11 telephone line isolation circuitry can be tapped or studied for clean audio monitoring.
* **Input Mapping:** Community tools (like Parker Reed's C input daemon) allow mapping the physical front-panel keypad, rotary volume encoder, and hookswitch into standard Linux keyboard/evdev events.