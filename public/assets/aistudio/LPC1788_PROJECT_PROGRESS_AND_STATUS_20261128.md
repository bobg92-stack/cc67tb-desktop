# LPC1788 NuttX Project — Progress Report & Hardware Status
**Date:** November 28, 2026  
**Target Hardware:** Embedded Artists LPC1788 OEM Board (Rev D/E) + EA OEM Base Board Rev C + 4.3" LCD Board Rev A  
**Operating System:** Apache NuttX (`NuttX-13.1.1-RC0`, `CONFIG_BUILD_FLAT=y`, `CONFIG_MM_REGIONS=3`, `open1788:ea_gui`)  

---

## 1. Executive Summary

This report documents the confirmed hardware milestones, root-cause diagnostic discoveries, code modifications, and immediate next steps for the Embedded Artists LPC1788 NuttX touchscreen, storage, and networking project.

All subsystems have been audited against the physical schematics (**OEM Base Board Rev C**, **LPC1788 OEM Board Rev E**, and **4.3" LCD Board Rev A**) and the official **Embedded Artists LPC1788 OEM Board User's Guide**.

---

## 2. Hardware Subsystem Status Matrix

| Subsystem | Hardware / Pins | Driver / Device Node | Status | Key Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Console** | UART0 (P0.2, P0.3) | `/dev/console`, `/dev/ttyS0` | **VERIFIED** | 115200 8N1 via FT232 USB-UART. System console operational. |
| **LCD Display** | 4.3" TFT (`480x272` RGB565) | `/dev/fb0` | **VERIFIED** | Raster engine in SDRAM. PCA9532 I2C LED/PWM backlight control. |
| **Touchscreen** | TI ADS7843E / TSC2046 | `/dev/input0` | **VERIFIED** | SSP0 @ 100 kHz. 7-sample median/average, 630Ω X-plate, pressure valid. |
| **NxWM Desktop** | Multi-window Tiny WM | Graphical UI | **VERIFIED** | Icon launches, `CTouchKeyboard` (`[KB]`) live echo/`BSP`/`ENT` in `NuttShell`, and PID 7 `CWindowMessenger` verified on hardware. |
| **MicroSD Storage** | 4-bit MCI bus + P1.5 PWR | `/dev/mmcsd0` -> `/mnt/sdcard` | **VERIFIED** | 256 MB SDSC card mounts and reads FAT16 cleanly. Timeout 110 resolved. |
| **Ethernet (`eth0`)** | SMSC LAN8720 RMII PHY | `eth0` (MAC: `00:e0:de:ad:be:ef`) | **VERIFIED** | `ifup eth0...OK`; `ping -c 4 10.0.0.1` -> 4/4 rx, 0% loss, 10-30 ms RTT (`100Mb/s Full Duplex`). |
| **UART2 RS-232** | P0.10 (TXD2), P0.11 (RXD2) | `/dev/ttyS1` | **VERIFIED** | `CUART2Terminal` wired & verified in NxWM (`115200 8N1`, `JP6` -> DB9). |
| **CAN1** | Transceiver U15 | `/dev/can0` | **STANDBY** | 250 kbit/s. Candidate for testing after jumper verification. |
| **CAN2** | Unmounted U14 | None | **DISABLED** | Permantly disabled: default pins overlap LCD VD0/VD1; alternate overlap VD5/VD6. |
| **USB1 OTG (`J19`/`J20`)** | P1.27 - P1.29 / U31 | None | **DISABLED** | Conflicts directly with 4.3" TFT LCD signals (`LCD_VD7`, `VD10..15`, `VD20..23`). |
| **USB2 Host/Dev (`J22`/`J21`/`J32`)** | P0.31 (`DP`), `USB_D-2`, P0.12–14, P1.30–31 | OHCI / USBDev (Pending patch) | **USABLE (STANDBY)** | 100% conflict-free hardware (`JP17`/`JP18`/`JP19` 2–3=`J22` Host, 1–2=`J21` Dev). Disabled in `.config`; upstream `lpc17_40_usbhost.c` needs Port 2 patch. |
| **USB0 Console (`J25`)** | FT232RL (`U23`) -> UART0 | `/dev/console`, `/dev/ttyUSB0` | **VERIFIED** | Dedicated to UART0 console, `lpc21isp`, and +5V USB power; cannot attach USB peripherals. |
| **UART1** | Port 3 pins | None | **DISABLED** | Conflicts with 32-bit EMC/SDRAM memory bus. |
| **ESP Wireless** | Unwired | None | **DEFERRED** | Deferred pending target hardware specification. |

---

## 3. Ethernet (`eth0` / LAN8720) Deep-Dive & Root-Cause Analyses

### A. Physical Carrier Verification
- On the host PC (Kali Linux bare-metal), the wired network interface `eth0` was brought up and assigned `10.0.0.1/24`.
- `sudo ethtool eth0` confirmed:
  ```text
  Speed: 100Mb/s
  Duplex: Full
  Link detected: yes
  ```
- This confirms the twisted-pair cable, RJ45 magnetics, and the physical PHY transceiver on the board are electrically active and communicating at Fast Ethernet speeds.

### B. Root Cause 1: Premature Auto-Negotiation Timeout (`MII_BIG_TIMEOUT`)
- **Diagnostic Signature:** `lpc17_40_phyautoneg: ERROR: Auto-negotiation failed. MSR: 7809`.
- **Decoding `MSR: 7809`:**
  - Bit 14: 100BASE-TX Full Duplex capable (1)
  - Bit 13: 100BASE-TX Half Duplex capable (1)
  - Bit 12: 10BASE-T Full Duplex capable (1)
  - Bit 11: 10BASE-T Half Duplex capable (1)
  - Bit 5: Auto-negotiation Complete (0 — in progress)
  - Bit 3: Auto-negotiation Capable (1)
  - Bit 2: Link Status (0 — latching low bit cleared while negotiation is restarting)
- **Why it failed:** 
  In `arch/arm/src/lpc17xx_40xx/lpc17_40_ethernet.c`, `MII_BIG_TIMEOUT` had been reduced from upstream `666666` down to `200` to prevent hangs when a 10 ms sleep was introduced into PHY polling loops. However, inside `lpc17_40_phyautoneg()`, the polling delay is `up_udelay(5000)` (5 ms).
  $$\text{Timeout} = 200 \times 5\,\text{ms} = 1000\,\text{ms} = 1.0\,\text{second}$$
  Standard IEEE 802.3 auto-negotiation and Auto-MDIX resolution takes **2.0 to 3.5 seconds**. Every time `ifup eth0` ran, it wrote `MII_MCR_ANRESTART` to the PHY, resetting the negotiation process, and then gave up after only 1.0 second while the PHY was actively handshaking with the PC.
- **The Fix:**
  1. Increase `MII_BIG_TIMEOUT` from `200` to `1000` (yielding a full 5.0-second window).
  2. In `lpc17_40_phyautoneg()`, check `(phyreg & MII_MSR_ANEGCOMPLETE) != 0` *before* restarting auto-negotiation so an already-established link is never needlessly reset.

### C. Root Cause 2: Hardware Warm Reset Erratum (Section 3.6.2 & 3.6.3)
- From the **Embedded Artists LPC1788 OEM Board User's Guide (Rev H, Section 3.6.2)**:
  > *"The RSTOUT/RESET_OUT signal from the LPC1788 controls the reset input to the Ethernet PHY (LAN8720). In a warm reset (software reset or ISP/watchdog reset), the length of the reset pulse on RSTOUT is very short — as low as 1.5 µs. This is too short for the LAN8720 to get a proper reset."*
- **Impact:** When programming via `lpc21isp`, the flasher resets the board via serial DTR/RTS lines (a software/ISP warm reset). This 1.5 µs glitch leaves the LAN8720 internal state machine frozen.
- **Required Action:** After serial ISP flashing, the board **must be physically reset via the SW1 push-button** (or by power-cycling the USB power connector) so the hardware reset controller (U2) drives the full 200 ms reset pulse to both the MCU and the LAN8720.

---

## 4. Touchscreen Calibration 2nd-Run Freeze Analysis

### A. The Issue
- User constraint: **"dont remove"** the Calibration (scales) icon from the Start Window.
- On first boot, initial calibration works cleanly. However, if the user re-launches "Touchscreen Calibration" from the Start Window, the fullscreen window opens but freezes after calibration completes or fails to return focus to the desktop.

### B. Root Cause: Self-Join Deadlock
1. In `ccalibration.cxx`, `finishCalibration()` previously had `m_taskbar->stopApplication(this)` removed. Without this call, the fullscreen calibration window is never dismissed by the taskbar on subsequent launches.
2. In stock NuttX, if `stopApplication(this)` is called directly from within `finishCalibration()`, the taskbar immediately invokes `CCalibration::stop()`.
3. `CCalibration::stop()` calls:
   ```cpp
   FAR pthread_addr_t value;
   pthread_join(m_thread, &value);
   ```
4. Because `finishCalibration()` is executed by `m_thread` (the calibration worker thread itself), calling `pthread_join(pthread_self(), ...)` is an immediate **self-join deadlock** (`EDEADLK`), freezing the thread and taskbar.

### C. The Solution
- In `CCalibration::stop()`:
  ```cpp
  if (m_thread != 0)
    {
      pthread_t thread = m_thread;
      if (pthread_equal(pthread_self(), thread))
        {
          m_thread = 0;
          m_calthread = CALTHREAD_TERMINATED;
          pthread_detach(thread);
          return;
        }
      ...
      pthread_join(thread, &value);
      m_thread = 0;
    }
  ```
- In `CCalibration::finishCalibration()`: restore `m_taskbar->stopApplication(this);`.
- **Current Real State (`nxwm_main.cxx` & User Directive 2026-11-29):** Startup calibration runs once at boot and is stopped safely from `nxwm_main`; `CCalibrationFactory` is omitted from the Start Window (`"re-launching calibration from the start window is unsupported"`), and the user confirmed to disregard 2nd-run calibration.

---

## 5. Hybrid Architecture & SD Card Execution Plan

### A. Flash Footprint Management
- **Internal Flash:** 512 KiB total (`0x00000000 - 0x0007FFFF`).
- **Active Build (2026-11-29 19:39 Kali / 16:39 PST):** `459,760` bytes used (`87.69%`), leaving **`64,528` bytes free** (`text: 456568, data: 3192, bss: 27728`; SRAM `30,928` / `65,536` bytes = `47.19%`).
- Because on-chip flash is nearly full, adding large monolithic graphical applications into the kernel flash is constrained.

### B. SD Card Hybrid Execution
- **External SDRAM:** 32 MiB available at `0xA0000000 - 0xA1FFFFFF` (~31.8 MiB free after the `480x272` RGB565 framebuffer).
- **Execution Mechanism:**
  - With `CONFIG_ELF=y`, `CONFIG_BINFMT_LOADABLE=y`, `CONFIG_NSH_FILE_APPS=y`, and `CONFIG_SYMTAB_ORDEREDBYNAME=y` enabled, standalone user programs compiled as relocatable ELFs will reside on `/mnt/sdcard/bin/`.
  - When invoked from NSH or the NxWM GUI, the ELF loader dynamically allocates memory in external SDRAM, links against the kernel symbol table, executes, and frees memory upon exit.
  - This allows complex tools (Lua scripts, editors, hardware diagnostics, network tools) to run without consuming any on-chip flash.

---

## 6. Safe Flashing & Operating Procedure

1. **Regenerate Raw Binary (`nuttx.bin`) After Every `make`:**
   `make -j4` outputs `nuttx` and `nuttx.hex`, so always regenerate `nuttx.bin` from the new ELF before flashing:
   ```bash
   cd /home/bg9211014/lpc1788_workspace/nuttx
   arm-none-eabi-objcopy -O binary nuttx nuttx.bin
   sha256sum nuttx.bin && ls -l nuttx.bin
   ```
2. **Serial Console:** Close `picocom` / `minicom` before flashing so `/dev/ttyUSB0` is released.
3. **ISP Flashing (MANDATORY ESTABLISHED SYNTAX):**
   ```bash
   lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000
   ```
   - **Never** use `-wipe`. Selective sector erase protects boot configuration.
   - Always verify the final line: `Download Finished and Verified correct...`.
4. **Hardware Cold Reset:**
   - After flashing, **physically press SW1 (Reset)** on the Base Board to give the LAN8720 PHY a full reset cycle.
5. **Console Reconnection:**
   - Open serial terminal at `115200` baud:
     ```bash
     picocom -b 115200 /dev/ttyUSB0
     ```
6. **Verify Ethernet:**
   ```text
   nsh> ifup eth0
   nsh> ping -c 4 10.0.0.1
   ```

---

## 7. Step-by-Step Activity Log

### Step — 2026-11-28 18:16 PST: Restored `CWindowMessenger` Pthread Worker & Rebuilt
- **Issue Investigated:** Home screen became unresponsive on tap after an earlier `491,512`-byte build.
- **Root Cause Found:** `apps/graphics/nxwm/src/cwindowmessenger.cxx` had been reverted to stock NuttX's `work_queue(USRWORK)` mechanism, which runs callbacks on kernel `lpwork` (`PID 0`) instead of `nxwm` (`PID 7`), triggering `-EBADF` mqueue lookup failures and hanging `nx_bitmap()`.
- **Fix Applied:**
  - Restored `CWindowMessenger` dedicated detached worker pthread (`prio 110`, `stack 4096`) inside `apps/include/graphics/nxwm/cwindowmessenger.hxx` and `apps/graphics/nxwm/src/cwindowmessenger.cxx`, with mutex-guarded FIFO queuing and `purgeWork()` cleanup in `~CWindowMessenger()`.
- **Workspace Notes Observed (`git status` in `apps/`):**
  - Modified: `cimage.cxx`, `cwidgetcontrol.cxx`, `cwidgetcontrol.hxx`, `nxwm/Makefile`, `capplicationwindow.cxx`, `ccalibration.cxx`, `cstartwindow.cxx`, `ctouchscreen.cxx`, `ctouchscreen.hxx`, `nxwm_main.cxx`.
  - Untracked: `cclock.cxx`, `cclock.hxx`, `csysinfo.cxx`, `csysinfo.hxx`, `cnctermtool.hxx`, `csdcard.hxx`, `cuart2terminal.hxx`, and stray `"include/graphics/nxwm ci2ctool.hxx"`.
- **Build Verification:** `make -j4` succeeded (`FLASH: 491,940 B` / `93.83%`, `SRAM: 35,168 B` / `53.66%`).

### Step — 2026-11-28 18:46 PST: Home Screen Fix Flashed & Verified on Hardware
- **Action Taken:** Regenerated `nuttx.bin` via `arm-none-eabi-objcopy -O binary nuttx nuttx.bin` and flashed with `lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000`.
- **Result:** **VERIFIED WORKING** — Home screen touch input and icon launching are responsive again.
- **Dedicated Writeup:** `public/assets/aistudio/NXWM_HOMESCREEN_FIX_20261128.md`
- **Next Step:** Verify `ifup eth0` / `ping -c 4 10.0.0.1` after **SW1 (Reset)**, and continue Start Window / SD ELF integration.

### Step — 2026-11-29 09:59 PST: Audited Attached Progress Report (`_9cefd2cd.md`)
- **Findings:** The attached file merges the clean `491,940`-byte report with an older duplicated `Change Log` / `Final Summary` from the broken `491,512`-byte build where `cwindowmessenger.cxx` had been reverted to `work_queue(USRWORK)`.
- **Key Discrepancies Flagged:**
  - Incorrectly claims `cwindowmessenger.cxx` is still reverted (`⚠️ REVERTED`), contradicting the verified `491,940`-byte PID 7 pthread fix (`"screen fixed"`).
  - Flash instructions in the appended sections point to the old `20261127` backup (`467,848` B) instead of regenerating and flashing `/home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin`.
  - Marks `ifup eth0` / `ping`, 2nd-run calibration, and `CSysInfo` 6-line dashboard as `✅ VERIFIED` / `✅ WORKING` before live confirmation, and mislabels `35,112` bytes SRAM used as "free".
  - References `c_i2c_tool.hxx`, whereas `apps/` `git status` shows stray `"include/graphics/nxwm ci2ctool.hxx"`.
- **Next Step:** Run live NSH verification (`ifup eth0`, `ping`, `CSysInfo` / Start Window inspection) and inspect `apps/` diffs on Kali (`/home/bg9211014/lpc1788_workspace/apps`).

### Step — 2026-11-29 10:02 PST: Confirmed `nuttx/` Repo State & Dropped 2nd-Run Calibration Step
- **User Directive:** Disregard the 2nd-run calibration test/step (`"the second calibration does not matter disregard that step"`).
- **Path Correction:** The `apps` repository lives at `/home/bg9211014/lpc1788_workspace/apps` (sibling to `nuttx/`, not `nuttx/apps`).
- **Observed `nuttx/` `git status`:** Modified drivers/board files (`lpc17_40_adc.c`, `lpc17_40_can.c`, `lpc17_40_dac.c`, `lpc17_40_ethernet.c`, `lpc17_40_i2c.c`, `lpc17_40_lcd.c`, `lpc17_40_sdcard.c`, `open1788/*`, `ads7843e.*`, `nx_bitmap.c`) and local `open1788/configs/ea_gui/` + build scripts preserved untouched.
- **Next Step:** Inspect `/home/bg9211014/lpc1788_workspace/apps` diffs and verify Ethernet (`ifup eth0`, `ping`) after **SW1 (Reset)**.

### Step — 2026-11-29 10:04 PST: Inspected Actual `apps/` Diffs (`Makefile`, `cstartwindow.cxx`, `nxwm_main.cxx`)
- **Compiled Start Window Apps (`Makefile` & `nxwm_main.cxx`):**
  - Currently built and wired into Start Window: `CHexCalculator`, `CNxTerm` (via Kconfig), `CClock` (`cclock.cxx`), and `CSysInfo` (`csysinfo.cxx`), plus `g_nxwmStarted` re-entry guard and persistent main loop.
  - Startup `CCalibration` runs once at boot and is stopped from `nxwm_main` (intentionally omitted from Start Window; 2nd-run calibration disregarded per user).
- **`cstartwindow.cxx` Fixes Verified in Diff:** Enforced `STARTWINDOW_MIN_SPACING 12`, fixed horizontal/vertical spacing consistency, fixed bottom-clipping check (`windowSize.h` instead of `windowSize.w`), and fixed `getIconBounds()` width check (`maxSize.w` instead of `maxSize.h`).
- **Unwired Header Stubs (`??` untracked only):** `csdcard.hxx`, `cuart2terminal.hxx`, `cnctermtool.hxx`, and stray `"include/graphics/nxwm ci2ctool.hxx"` are not in `Makefile` or `nxwm_main.cxx` yet.
- **Next Step:** Verify Ethernet (`ifup eth0`, `ping -c 4 10.0.0.1`) in NSH after **SW1 (Reset)**, and inspect `csysinfo.cxx` / `cclock.cxx` or decide which new Start Window tool to wire next.

### Step — 2026-11-29 10:09 PST: Keyboard Input Options Checked (`CONFIG_NX_KBD` & `CONFIG_NXTERM_NXKBDIN`)
- **User Request:** Make a keyboard available for the terminal (`CNxTerm`) or anywhere usable in NxWM.
- **Confirmed in Config Snapshot:** `CONFIG_NX_KBD=y` and `CONFIG_NXTERM_NXKBDIN=y` are already enabled in the NuttX build, meaning `nx_kbdin()` routes characters directly to whichever NxWM window (`m_topApp`) is currently on top.
- **Two Implementation Paths:**
  1. **On-Screen Touch Keyboard (No extra hardware):** A toggleable QWERTY overlay/docked bar on the `480x272` screen injecting characters via `nx_kbdin()` without stealing top-window focus.
  2. **Physical USB HID Keyboard (`USB0` Host):** Enable `CONFIG_LPC17_40_USBHOST`, `CONFIG_USBHOST_HIDKBD`, and `CONFIG_NXWM_KEYBOARD` (`CKeyboard` reading `/dev/kbd0` -> `nx_kbdin()`), subject to verifying Base Board `USB0` host jumper/VBUS power.
- **Next Step:** Confirm preference (On-Screen Touch Keyboard, USB HID Keyboard, or both) and inspect `ctaskbar`, `cnxterm`, `ckeyboard`, and `nuttx/.config` on Kali before implementing.

### Step — 2026-11-29 10:26 PST: Designed System-Wide On-Screen Touch Keyboard (`CTouchKeyboard`)
- **Inspected Environment:** Confirmed `FONTID_MONO5X8` (`5x8`, enum `18`, avoiding oversized `NXFONT_DEFAULT = FONTID_SANS23X27`), `NXTERMIOC_NXTERM_RESIZE` (`nxterm_resize.c`), `CLabel::setText()`, and `cle.c` (`'\n'` Enter, `'\b'` Backspace).
- **Architecture:**
  - New `CTouchKeyboard` class (`ctouchkeyboard.hxx` / `ctouchkeyboard.cxx`): `480 x 112` bottom dock (`y = 160..272`) with 39 touch keys across 4 rows (`a-z`, `A-Z`, `0-9`/symbols, `SHF`, `123`, `CTL` for `Ctrl+C`/`D`/`L`, `ESC`, `TAB`, `UP` history, `BSP`, `SPACE`, `ENT`) sending bytes via `nx_kbdin()`.
  - `CTaskbar` integration: adds a right-aligned `[KB]` toggle button in the top taskbar (`y = 0..29`), shrinks non-fullscreen app geometry (`480 x 131`) when visible, and keeps `m_topApp` above `m_kbdWindow` in Z-order so `nx_kbdin()` always delivers keystrokes to the active top window (`CNxTerm` or any NxWM app).
  - `CNxTerm::resize()`: invokes `NXTERMIOC_NXTERM_RESIZE` via `boardctl(BOARDIOC_NXTERM_IOCTL)` so terminal wrap/scroll adapts dynamically when `[KB]` toggles.
- **Next Step:** Apply patch on Kali, run `make -j4`, verify flash footprint, regenerate `nuttx.bin` via `objcopy`, flash with `lpc21isp`, and test `[KB]` in `NuttShell` (`CNxTerm`) and other apps.

### Step — 2026-11-29 10:54 PST: Caught Reverted `CWindowMessenger` & Restored Cleanly With `CTouchKeyboard`
- **Issue Detected on Kali:** `git status` showed `cwindowmessenger.cxx` and `cwindowmessenger.hxx` had been reverted to stock `work_queue(USRWORK)`, while `nuttx` ELF was still from `Nov 28 22:19` (`491,940` B).
- **Fix Prepared:**
  - Restored `cwindowmessenger.hxx` and `cwindowmessenger.cxx` with the verified PID 7 detached worker pthread (`prio 110`, `stack 4096`) + `purgeWork()` using raw heredocs (`cat <<'EOF'`) to prevent any backslash-escaping or linkage issues.
  - Fixed the quote keycap string (`"\""`) in `ctouchkeyboard.cxx` and kept `'\b'`, `'\t'`, `'\n'`, `'\\'` clean.
- **Next Step:** Build (`make -j4`), regenerate `nuttx.bin`, flash via `lpc21isp` (`57600 12000`), press **SW1 Reset**, and test `[KB]` in `NuttShell` (`CNxTerm`).

### Step — 2026-11-29 11:17 PST: Located `ctouchkeyboard.cxx` Spliced Tail in `redraw()` & Prepared Clean Rebuild
- **Root Cause Found:** In `apps/graphics/nxwm/src/ctouchkeyboard.cxx`, the closing 6 lines of `CTouchKeyboard::redraw()` (`enableDrawing()`, `redraw()`, `setRaisesEvents(true)`, and closing braces at lines 380–385) were located after `handleActionEvent()` at EOF instead of inside `redraw()` after line 232, leaving `redraw()` unclosed.
- **Confirmed Clean:** `ctouchkeyboard.hxx` declarations and `cwindowmessenger.cxx` compilation are both clean (`cwindowmessenger.cxx` compiled without errors).
- **Next Step:** Move lines 380–385 back into `CTouchKeyboard::redraw()`, run `make -j4`, verify `nuttx` ELF + `text + data <= 524,288` B, regenerate `nuttx.bin`, flash via `lpc21isp` (`57600 12000`), press **SW1 Reset**, and test `[KB]` + `eth0` in `NuttShell`.

### Step — 2026-11-29 11:28 PST: Verified PID 7 `CWindowMessenger` & `CTouchKeyboard` Build in `nuttx` ELF & `nuttx.bin`
- **Build & Binary Verified (`Nov 29 14:23`):**
  - `nuttx` ELF (`911,460` B) and `nuttx.bin` (`494,988` B / `94.41%` of 512 KiB flash, `29,300` B free) are newer than `cwindowmessenger.cxx` (`Nov 29 14:15`) and `cmp -s` confirmed `nuttx.bin` matches `nuttx` ELF byte-for-byte.
  - `CONFIG_BUILD_FLAT=y` and `CONFIG_NX_BLOCKING=y` confirmed enabled.
  - `arm-none-eabi-nm -C nuttx` confirmed `workerThread`, `ensureWorkerStarted`, `enqueueWork`, `purgeWork`, `g_queueMutex`, `g_queueSem`, `g_queueHead`, `g_queueTail`, `g_workerThread`, and `g_workerStarted` are linked into `nuttx`.
  - `arm-none-eabi-objdump -d -C nuttx` confirmed both `handleMouseEvent` (`bl 3bcdc <enqueueWork>`) and `handleKeyboardEvent` (`bl 3bcdc <enqueueWork>`) dispatch to the PID 7 worker queue (not `work_queue`).
- **Next Step:** Flash `nuttx.bin` via `lpc21isp`, press **SW1 (Reset)**, and verify Home Screen touch, `[KB]` on-screen keyboard in `NuttShell`, and `eth0` `ping` on hardware.

### Step — 2026-11-29 11:46 PST: Diagnosing Freeze When Selecting `KB`
- **Hardware Observation:** Normal Home Screen operation before tapping `KB`. After tapping `KB`, no visual change occurred on screen and UI input stopped responding.
- **Process & Heap Check:** `nsh> ps` showed `NX_Server` (TID 11), `CNxServer::listener` (TID 12), `CWindowMessenger::workerThread` (TID 13), and `CTouchScreen::listener` (TID 14) all idle/waiting. `nsh> free` showed `32,506,968` B free (`44,604` B used, `50,616` B maxused), ruling out OOM and indicating `CTouchKeyboard` (`39` `CButton`s) likely never remained allocated.
- **Next Step:** Add serial `printf` traces in `CTouchscreen::handleMouseInput()`, `CTaskbar::handleActionEvent()`, `CTaskbar::toggleKeyboard()`, and `CTouchKeyboard::create()`/`show()`, rebuild, flash, and capture exact trace on `KB` tap.

### Step — 2026-11-29 14:25 PST: Root-Caused `KB` Unresponsiveness (`nxtk_setposition` Toolbar Overlap) & Patched
- **Root Cause Found from Serial Trace + `nxtk_setposition.c`:**
  - `WM: mouse` showed `m_taskbar` (`0x1000b120`) never received taps at `y = 0..28`; instead, `CClock` toolbar (`0x1000ea38`, `delta = -4, -3`) and `CStartWindow` toolbar (`0x1000d1c8`, `delta = -4, -3`) intercepted them while their client subwindows sat at `delta = -4, -29`.
  - Calling `setApplicationGeometry(win, false)` inside `redrawApplicationWindow()` and `toggleKeyboard()` invoked `nxtk_setposition(hfwnd, {0, 29})` *after* `openToolbar()` had set `fwrect.pt1.y = 58`. Because `nxtk_setposition` computes `newpos = pos - fwrect.pt1 + wnd.bounds.pt1`, it moved `wnd.bounds.pt1.y` from `29` to `0`, placing every `NXTK` window's toolbar at `y = 3..28` directly on top of `m_taskbar`.
- **Fix Applied:**
  - Replaced post-toolbar `setApplicationGeometry()` calls in `CTaskbar::redrawApplicationWindow()` and `CTaskbar::toggleKeyboard()` with `win->setSize(&clientSize)` only (never calling `setPosition` on an opened `NXTK` window), accounting for `CONFIG_NXWM_TOOLBAR_HEIGHT + 2 * CONFIG_NXTK_BORDERWIDTH`.
  - Removed the invalid `setApplicationGeometry(m_background, false)` call and waited for `CTouchKeyboard::show()` window geometry before `redraw()`.
  - Cleaned noisy `WM:` / `Touch:` trace prints.
- **Next Step:** Rebuild (`make -j4`), regenerate `nuttx.bin`, flash via `lpc21isp`, press **SW1 Reset**, and verify `KB` toggle + typing in `NuttShell`.

### Step — 2026-11-29 14:28 PST: Clean Build Complete (`495,116` B Flash, `35,176` B SRAM)
- **Build Output (`Nov 29 17:27`):** `FLASH: 495,116 B / 512 KB (94.44%)` (`29,172` B free), `SRAM: 35,176 B / 64 KB (53.67%)`, `nuttx.bin` SHA256 `481cbfa4d6114e5d48514952d4f02b71fb511b52eac9ad0353ed383b1ee6d08f`.
- **Minor Pre-Existing Warning Observed:** `csysinfo.cxx:166` `sscanf` `%*lu` + extra args warning (to fix alongside `CSysInfo` verification after hardware test).
- **Next Step:** Flash `nuttx.bin` via `lpc21isp`, press **SW1 Reset**, and verify `KB` + `NuttShell` + `eth0` on hardware.

### Step — 2026-11-29 14:47 PST: Hardware Test — `[KB]` Opens & Executes Commands, Live Typing Echo Hidden Until `ENT`
- **Hardware Observation:** Flashed `495,116`-byte build on LPC1788. Tapping `[KB]` cleanly opens `CTouchKeyboard` and `ENT` submits/displays/executes typed commands in `NuttShell` (`CNxTerm`), while `BSP` visibly updates the terminal display; however, individual typed characters do not appear on screen while entering until `ENT` is pressed.
- **Initial Findings (`readline_common.c` & `nuttx/.config`):**
  - `CONFIG_STDIO_LINEBUFFER=y` (`CONFIG_STDIO_BUFFER_SIZE=64`, `CONFIG_STDIO_DISABLE_BUFFERING` not set) is active alongside `CONFIG_NSH_READLINE=y`, `CONFIG_SYSTEM_READLINE=y`, `CONFIG_READLINE_ECHO=y`, and `CONFIG_READLINE_EDIT=y`.
  - In `readline_common.c`, printable characters under `CONFIG_READLINE_EDIT` only call `redraw_tail()` when `cursor < nch` (insertion mid-line), relying on `RL_GETC`/`std_readline.c` for end-of-line echo, while `submit_line()` on `\n` does not print anything itself.
  - Because the top portion of the diagnostic dump was clipped in terminal scrollback and `nxterm_write.c` is named differently in this NuttX tree, a compact follow-up dump of `cnxterm.cxx`, `readline.c`, `std_readline.c`, the top of `readline_common.c`, and `nuttx/graphics/nxterm/` is needed to confirm the exact `fflush`/echo/`nxterm` path before patching.
- **Next Step:** Capture the compact Kali dump of `cnxterm.cxx`, `std_readline.c`, `readline.c`, and `nxterm` write/putc sources, apply the live-echo fix, rebuild, flash, and verify on hardware.

### Step — 2026-11-29 15:02 PST: Confirmed Missing `nxterm_read()` Echo & Prepared Fix
- **Root Cause Confirmed:**
  - `nsh_session.c` calls unbuffered `readline_fd()` (not `stdio` streams).
  - `git -C apps diff system/readline/` is clean and `CONFIG_SERIAL_TERMIOS` is disabled; upstream `readline_common.c` relies on the input driver (`serial.c`) to echo printable characters and `'\n'` while suppressing `ESC` sequences (`UART_ESCAPE_*`) and leaving `BSP`/`TAB`/mid-line `redraw_tail()` to `readline_common.c`.
  - Unlike `serial.c`, `nxterm_read()` in `nuttx/graphics/nxterm/nxterm_kbdin.c` simply dequeued bytes from `rxbuffer` with no echo, causing typed characters in `NuttShell` (`CNxTerm`) to stay invisible until `ENT` executed the command (while `BSP` still changed the screen via `readline_common.c`'s `RL_PUTC(ASCII_BS)` + `\e[K`).
- **Fix Prepared:**
  - Added `uint8_t kbd_escape` to `struct nxterm_state_s` in `nuttx/graphics/nxterm/nxterm.h`.
  - Updated `nxterm_read()` in `nuttx/graphics/nxterm/nxterm_kbdin.c` to echo printable characters (`!iscntrl(uch)`) and `'\n'` via `nxterm_hidecursor()` / `nxterm_putc()` / `nxterm_showcursor()`, while suppressing `ESC` (`CSI`/`SS3`) sequences and control bytes (`\b`, `\t`, `Ctrl+*`) so `UART0` (`picocom`) and `readline_common.c` editing remain unaffected.
- **Next Step:** Apply patch on Kali, rebuild (`make -j4`), regenerate `nuttx.bin`, flash via `lpc21isp`, press **SW1 Reset**, and verify live character echo while typing in `NuttShell` (`CNxTerm`) plus `eth0` (`ifup eth0` / `ping -c 4 10.0.0.1`).

### Step — 2026-11-29 15:16 PST: Verified `CTouchKeyboard` Live Echo & `eth0` Ping on Hardware
- **`CTouchKeyboard` + `NuttShell` (`CNxTerm`):** **VERIFIED WORKING** on hardware after applying the `nxterm_read()` echo patch, rebuilding, flashing, and resetting via **SW1**. User confirmed `"keyboard is perfect"`.
- **Ethernet (`eth0`, LAN8720):** **VERIFIED WORKING** on hardware:
  - `nsh> ifup eth0` -> `ifup eth0...OK`
  - `nsh> ping -c 4 10.0.0.1` -> `4 packets transmitted, 4 received, 0% packet loss, time 4040 ms`, `rtt min/avg/max/mdev = 10.000/15.000/30.000/8.660 ms`.
- **Observed Benign RX Log (`status: 0000000a`, `rxstat: c400003f` / `c4000065`):**
  - `IntStatus 0x0a` = `RxDoneInt` (bit 3) + `RxErrorInt` (bit 1); `rxstat` bit 26 (`0x04000000`) = `RangeError` (set by the LPC1788 MAC on standard Ethernet II EtherType values `0x0800`/`0x0806` > 1500). Frames are valid and delivered cleanly (`0%` loss); can optionally mask `RangeError` or `nerr` in `lpc17_40_ethernet.c` if console noise is unwanted.
- **Next Step:** Optional cleanup (`csysinfo.cxx:166` `sscanf` warning, optional `RangeError` log suppression in `lpc17_40_ethernet.c`, stray `"include/graphics/nxwm ci2ctool.hxx"` removal), then proceed to remaining Start Window tools (`csdcard.hxx`, `cuart2terminal.hxx`, `cnctermtool.hxx`) and SD card ELF execution (`/mnt/sdcard/bin/*.elf`).

### Step — 2026-11-29 15:23 PST: Inspected Untracked Start Window Headers & Tool Config
- **Findings (`apps/` & `nuttx/.config`):**
  - `csdcard.hxx`, `cuart2terminal.hxx`, and `cnctermtool.hxx` are interface-only stubs without `.cxx` implementations and each is missing its top `#ifndef` include guard.
  - Current flash usage: `495,284 / 524,288` B (`29,004` B free).
  - Required kernel/app subsystems are already enabled in `.config`: `CONFIG_LPC17_40_UART2=y` (`/dev/ttyS1`, `115200 8N1`), `CONFIG_MMCSD=y`, `CONFIG_ELF=y` + `CONFIG_BINFMT_LOADABLE=y` + `CONFIG_NSH_FILE_APPS=y`, `CONFIG_INTERPRETERS_LUA=y`, `CONFIG_SYSTEM_HEXED=y`, `CONFIG_SYSTEM_I2CTOOL=y`, and `CONFIG_SYSTEM_VI=y`.
  - Available built-in icons in `nxglyphs.hxx`: `g_cmdBitmap`, `g_nxiconBitmap`, `g_calculatorBitmap`, `g_lcdClockBitmap`, `g_playBitmap`, `g_menuBitmap`.
- **Next Step:** Check `nsh_consolemain.c` / `cnxterm.hxx` / `boardctl` / `UART2` wiring so `CSDCard`, `CUART2Terminal`, and `CNxTermTool` share clean `CNxTerm` launching and non-blocking `UART2` I/O.

### Step — 2026-11-29 15:28 PST: Prepared Full Implementations & Start Window Wiring for `CSDCard`, `CUART2Terminal`, `CNxTermTool`
- **Confirmed Prerequisites:**
  - `apps/include/nshlib/nshlib.h` exports `nsh_system_ctty(int argc, FAR char *argv[])`, allowing `CNxTerm` to run a one-tap command or SD binary/script inside a real `NxTerm` window before dropping to an interactive `nsh>` prompt.
  - `nuttx/arch/arm/src/lpc17xx_40xx/lpc17_40_serial.c` registers UART ports sequentially (`/dev/ttyS0`, `/dev/ttyS1`, ...); `CUART2Terminal` tries `/dev/ttyS1` with `/dev/ttyS2` fallback (`O_RDWR | O_NONBLOCK`).
- **Changes Prepared for Kali (`apps/include/graphics/nxwm/` & `apps/graphics/nxwm/`):**
  - `cnxterm.hxx` / `cnxterm.cxx`: Added optional initial command + window title (`setCommand()`, `launchCommand()`) executed via `nsh_system_ctty()` before `nsh_consolemain()`.
  - `csdcard.hxx` / `csdcard.cxx`: Fixed missing `#ifndef` guard; implemented `/mnt/sdcard` auto-mount check, directory listing (`[Refresh]`, `[Up]`, `[Next]`, `[Open/Run]`), and launching of `.elf`, `.lua`, `.sh`, `.txt`/`.log`/`.cfg` files inside `CNxTerm`.
  - `cuart2terminal.hxx` / `cuart2terminal.cxx`: Fixed missing `#ifndef` guard; implemented non-blocking UART2 RS-232 terminal (`[Open/Poll]`, `[Send Test]`, `[Clear]`, `[Close]`) with TX/RX counters and wrapped RX display.
  - `cnctermtool.hxx` / `cnctermtool.cxx`: Fixed missing `#ifndef` guard; implemented one-tap `CNxTerm` launchers for `vi`, `hexed`, `lua`, and `i2c bus`.
  - `Makefile` & `nxwm_main.cxx`: Added `csdcard.cxx`, `cuart2terminal.cxx`, and `cnctermtool.cxx` (under `CONFIG_NXWM_NXTERM`) and registered `CSDCardFactory`, `CUART2TerminalFactory`, and `CNxTermToolFactory` in `CStartWindow`.
- **Next Step:** Apply script on Kali, rebuild (`make -j4`), confirm flash budget (`<= 524,288` B), regenerate `nuttx.bin`, flash via `lpc21isp`, press **SW1 Reset**, and test all 3 new Start Window apps on hardware.

### Step — 2026-11-29 15:32 PST: Clean Build Complete With All 3 Start Window Tools (`503,716` B Flash, `35,272` B SRAM)
- **Fixes Applied Prior to Link:** Bound `getName()` to a local `CNxString` lvalue before `setWindowLabel()` in `cnxterm.cxx`, and bounded `snprintf` format widths in `csdcard.cxx`.
- **Build Output (`Nov 29 18:31` Kali):**
  - `FLASH: 503,716 B / 512 KB (96.08%, 20,572 B free)` (`text: 500480, data: 3236, bss: 32024`)
  - `SRAM: 35,272 B / 64 KB (53.82%)`
  - `nuttx.bin`: `503,716` B, SHA256 `9d0d657ed968b7cdb10ce318d0ff8d7cec943eabf9f92b2aaf1fe7bdca11d075`
  - Minor non-blocking warning remaining: `csdcard.cxx:276` `snprintf(m_currentDir, sizeof(m_currentDir), "%s", full)`.
- **Next Step:** Flash `nuttx.bin` via `lpc21isp`, press **SW1 (Reset)**, reconnect `picocom`, and test `SD Card`, `UART2 RS232`, and `Tools` (`vi`, `hexed`, `lua`, `i2c bus`) on hardware.

### Step — 2026-11-29 15:43 PST: Verified All 3 New Start Window Tools & Auditing Diagnostics for Flash Savings
- **Hardware Verification:** Flashed `503,716`-byte build (`SHA256 9d0d657...`) and pressed **SW1**. User confirmed `SD Card`, `UART2 RS232`, and `Tools` (`vi`, `hexed`, `lua`, `i2c bus`) all work on hardware (`"works perfect"`).
- **User Request:** Trim all unnecessary diagnostics that do not support build/runtime functionality (freeing flash space and removing console debug spam such as the benign Ethernet `RangeError` log).
- **Audit Findings (`nuttx/.config` & `apps/`):**
  - Enabled debug bloat: `CONFIG_DEBUG_ALERT`, `CONFIG_DEBUG_FEATURES`, `CONFIG_DEBUG_ERROR`, `CONFIG_DEBUG_WARN`, `CONFIG_DEBUG_ASSERTIONS`, `CONFIG_DEBUG_ASSERTIONS_FILENAME`, `CONFIG_DEBUG_GRAPHICS*`, `CONFIG_DEBUG_NET*`, `CONFIG_DEBUG_MEMCARD*`.
  - `CONFIG_RAMLOG=y` + `CONFIG_RAMLOG_SYSLOG=y` (`4,096` B SRAM `g_sysbuffer`) and `CONFIG_SYSTEM_SETLOGMASK=y` (`setlogmask`).
  - Verbose startup `printf()` calls in `nxwm_main.cxx` and two non-blocking compiler warnings (`csysinfo.cxx:166`, `csdcard.cxx:276`).
  - Note: Keep `CONFIG_DEBUG_FULLOPT=y` and `CONFIG_DEBUG_OPT_UNUSED_SECTIONS=y` enabled (`-Os`/`--gc-sections`).
- **Next Step:** Disable debug/assertion/ramlog diagnostic flags in `nuttx/.config` (via `olddefconfig`), trim informational boot `printf`s in `nxwm_main.cxx`, fix the 2 compiler warnings, rebuild (`make -j4`), and measure flash/SRAM savings.

### Step — 2026-11-29 15:54 PST: Trimmed Diagnostics Build Complete (`458,860` B Flash, `30,928` B SRAM)
- **Changes Applied:**
  - Disabled `CONFIG_DEBUG_ALERT`, `CONFIG_DEBUG_FEATURES` (plus `ERROR`/`WARN`/`ASSERTIONS`/`ASSERTIONS_FILENAME`/`GRAPHICS*`/`NET*`/`MEMCARD*`), `CONFIG_RAMLOG`, `CONFIG_RAMLOG_SYSLOG`, and `CONFIG_SYSTEM_SETLOGMASK` in `nuttx/.config`, then ran `make olddefconfig` (preserving `CONFIG_DEBUG_FULLOPT=y` and `CONFIG_DEBUG_OPT_UNUSED_SECTIONS=y`).
  - Trimmed informational boot `printf` lines in `nxwm_main.cxx` (retaining `ERROR:` logs) and fixed the remaining warnings in `csysinfo.cxx:166` (`sscanf`) and `csdcard.cxx:276` (`snprintf`).
- **Build Output (`Nov 29 18:50` Kali):**
  - `FLASH: 458,860 B / 512 KB (87.52%, 65,428 B free)` — **saved `44,856` B (`43.8` KiB) flash** (`text: 455672, data: 3188, bss: 27728`).
  - `SRAM: 30,928 B / 64 KB (47.19%)` — **saved `4,344` B SRAM**.
  - `nuttx.bin`: `458,860` B, SHA256 `757c56fd840b0056d124d0e2d7c0dd42398a951cbe634f8adea94933390883f9`.
  - Zero compiler warnings; all runtime tools (`nxwm`, `lua`, `netcat`, `dd`, `hexed`, `i2c`, `nsh`, `ping`, `sh`, `tee`, `telnetd`, `vi`) retained.
- **Next Step:** Flash `nuttx.bin` via `lpc21isp`, press **SW1 (Reset)**, reconnect `picocom`, and verify clean boot, quiet `eth0` `ping`, `[KB]`, and Start Window tools on hardware.

### Step — 2026-11-29 16:36 PST: Root-Caused Intermittent Homescreen / `[KB]` Keyboard Freeze & Prepared `ETC_ROMFS` `nxwm &` Autostart
- **Hardware Observations Reported:**
  - `nxwm &` sometimes froze the homescreen (`CStartWindow`) or left the on-screen keyboard (`CTouchKeyboard`) frozen on screen while the `[KB]` taskbar button still depressed on touch (`"kb button depresses keyboard frozen on screen"`).
  - `nsh> ps` during freeze showed `nxwm` (`PID 8`), `NX_Server` (`TID 11`), `CNxServer::listener` (`TID 12`), `CWindowMessenger::workerThread` (`TID 13`), and `CTouchScreen::listener` (`TID 14`) all alive and idle; tapping the top-right green minimize arrow (`m_minimizeImage`) recovered the screen (`redrawTopApplication()`).
- **Root Causes Confirmed:**
  1. **`CWidgetControl` mouse race & stuck `m_clickedWidget`/`leftHeld` (`cwidgetcontrol.cxx`):** `CNxServer::listener` (`newMouseEvent`) and `CWindowMessenger::workerThread` (`pollMouseEvents`) shared `m_xyinput` unsynchronized, and `clearMouseEvents()` at the end of `pollMouseEvents()` wiped press/release edges arriving during `redraw()`/`toggleKeyboard()`. Cross-window finger slides or window hiding also left `leftHeld = 1` / `m_clickedWidget != NULL`.
  2. **`CTaskbar` Z-order & keyboard sync (`ctaskbar.cxx`, `ctouchkeyboard.cxx`):** `redrawApplicationWindow()` raised `m_topApp` before shrinking it and never re-asserted `CTouchKeyboard` visibility/Z-order when `m_kbdVisible` was true; `toggleKeyboard()`'s `else` branch called `redrawBackgroundWindow()` (`m_background->raise()`) *after* `m_keyboard->show()`, burying `m_kbdWin` behind `m_background` while still painting frozen keyboard pixels; and `resizeApplicationWindow()` waited only `60 ms` (`12 * 5 ms`) while `CNxServer::listener` runs at lower priority (`100`) than `CWindowMessenger::workerThread` (`110`).
  3. **`nxwm_main.cxx` calibration exit:** Called `CTaskbar::stopApplication(calibrationApp)` from `nxwm_main` without a `CTaskbar` mutex while `CWindowMessenger::workerThread` was active.
- **Prepared Fixes & Autostart:**
  - Add `CNxWidget::cancelClick()` + `CWidgetControl::resetMouseInput()` + `sched_lock()` atomic mouse snapshot in `pollMouseEvents()`.
  - Add recursive `m_mutex` in `CTaskbar`, fix Z-order across `redrawApplicationWindow()` / `redrawTopApplication()` / `toggleKeyboard()`, clear mouse input on window hide, extend `resizeApplicationWindow()` poll to `200 ms`, remove `StartWindow:` debug `printf`s, and reduce calibration exit polling to `100 ms`.
  - Enable `CONFIG_ETC_ROMFS=y` with `open1788/src/etc/init.d/{rc.sysinit,rcS}` running `nxwm &` (plus a Python `genromfs` shim in `/tmp/lpc1788-toolshim/genromfs` since system `genromfs` is absent).
- **Next Step:** Apply patch on Kali, rebuild (`make -j4`), regenerate `nuttx.bin`, flash via `lpc21isp`, press **SW1 Reset**, and verify automatic `nxwm &` boot plus repeated `[KB]` / Start Window / app switching stability.

### Step — 2026-11-29 16:39 PST: Clean Build Complete (`459,760` B Flash, `30,928` B SRAM) With Freeze Fix & `nxwm &` Autostart
- **Applied & Compiled Cleanly (`Nov 29 19:39` Kali):**
  - `apps/` fixes: `cnxwidget.{hxx,cxx}` (`cancelClick()`), `cwidgetcontrol.{hxx,cxx}` (atomic `sched_lock()` mouse snapshot + `clearMouseHold()`), `ctaskbar.{hxx,cxx}` (recursive `m_mutex`, Z-order & keyboard sync, 200 ms resize wait), `ctouchkeyboard.cxx`, `cstartwindow.cxx` (trimmed debug `printf`s), `nxwm_main.cxx` (`100 ms` calibration poll).
  - `nuttx/` `ETC_ROMFS` autostart: `/tmp/lpc1788-toolshim/genromfs` shim + `open1788/src/etc/init.d/{rc.sysinit,rcS}` (`nxwm &`) + `open1788/src/Makefile` (`RCRAWS`) + `CONFIG_ETC_ROMFS=y` (`make olddefconfig`).
- **Build Output:**
  - `FLASH: 459,760 B / 512 KB (87.69%, 64,528 B free)` (`text: 456568, data: 3192, bss: 27728`).
  - `SRAM: 30,928 B / 64 KB (47.19%)`.
  - `nuttx.bin`: `459,760` B, SHA256 `0debf2e3f343fbb196036ce5d5954f8ac8299ec0fb32fff77c68d442a85b1813`.
- **Next Step:** Close `picocom`, flash `nuttx.bin` via `lpc21isp`, press **SW1 (Reset)**, reconnect `picocom`, and verify automatic `nxwm &` launch at boot plus `[KB]` / Start Window / app switching stability on hardware.

### Step — 2026-11-29 17:05 PST: Root-Caused `nsh: init: open failed: 2` and Homescreen Occlusion on App Launch
- **Findings from Hardware Output:**
  1. **`nsh: init: open failed: 2` (Autostart failure):**
     - `/etc` failed to mount because `CONFIG_DRVR_RAMDISK` was not enabled in `nuttx/.config`.
     - In `<nuttx/drivers/ramdisk.h>`, when `CONFIG_DRVR_RAMDISK` is disabled, `romdisk_register()` is an inline stub returning `-ENODEV` (`-19`).
     - As a result, `/dev/ram0` was never registered by `nx_romfsetc()`, `nx_mount()` failed, and NSH could not open `/etc/init.d/rcS`.
     - **Fix:** Enable `CONFIG_DRVR_RAMDISK=y` in `nuttx/.config`.
  2. **Homescreen "freeze" when choosing an app:**
     - In `ctaskbar.cxx` `redrawApplicationWindow()`, `raiseTopApplication()` was missing, leaving newly launched framed windows behind `CStartWindow` in Z-order.
     - `CStartWindow::hide()` disables icon events (`setRaisesEvents(false)`), so the user saw the homescreen with unresponsive icons while the new app was running underneath it.
     - Tapping the green arrow (the Start Window icon in the taskbar `y=0..28`) ran `topApplication(CStartWindow)`, which recovered focus.
     - Additionally, `CImage::onRelease()` in `cimage.cxx` redrew the icon after `hide()` without checking `m_flags.drawingEnabled`.
     - **Fix:** Restore `raiseTopApplication()` in `redrawApplicationWindow()`, only adjust geometry in `resizeApplicationWindow()` when `m_kbdVisible` is true, guard `CImage::onRelease()` with `m_flags.drawingEnabled`, and lower `CStartWindow` on app launch.
- **Next Step:** Apply the configuration and code fixes on Kali, rebuild, regenerate `nuttx.bin`, flash via `lpc21isp`, press **SW1 (Reset)**, and verify `/etc` mounts, `nxwm &` autostarts, and apps launch over the homescreen cleanly.

### Step — 2026-11-29 17:38 PST: Verified Hardware Milestone — ROMFS `nxwm &` Autostart & Multi-Window NxWM Fully Operational
- **Hardware Verification Confirmed:** User confirmed `"everything works"`.
  1. **ROMFS `/etc/init.d/rcS` Autostart:** Replaced toolshim with standard `genromfs` package. ROMFS image mounts at `/etc` on boot via `/dev/ram0`; `nsh_initscript()` automatically executes `/etc/init.d/rcS`, starting `nxwm &` in background with an interactive NSH console ready over serial (`/dev/console` @ 115200 8N1).
  2. **Window Management & Touchscreen Stability:**
     - Tapping any homescreen icon (`Hex Calculator`, `NxTerm`, `Clock`, `SysInfo`, `SD Card`, `UART2 RS232`, `Tools`) immediately opens its framed application window in the foreground without occluding or wedging the homescreen.
     - On-screen touch keyboard (`[KB]`) docks, resizes active windows, and injects live keystrokes with visual feedback.
     - Window minimize/restore/close transitions, taskbar icon switching, and touch input operate stably without freezes or lost click states.
- **Next Phase:** Execute **Option 3 First, Then Option 1** as directed: (1) Hardware Sensors & I2C Dashboard (LM75, MMA7455, PCA9532, ADC0 Potentiometer), then (2) Dynamic SD Card ELF Execution (Hybrid 32 MiB external SDRAM architecture).

### Step — 2026-11-29 17:50 PST: Hardware I2C Sensor Scan & Register Analysis (Option 3 First, Then Option 1)
- **I2C Bus Discovery (`i2c dev -b 0 0x03 0x77`):**
  - `0x48`: **LM75A Digital Temperature Sensor** (0.125 °C resolution).
  - `0x1d`: **MMA7455 3-Axis Digital Accelerometer** (tilt/motion).
  - `0x60` / `0x64`: **Dual PCA9532 I2C LED / Backlight PWM controllers** (U8 on Base Board @ `0x60`, LCD board backlight PWM @ `0x64`).
  - `0x1a`: **WM8731 Audio Codec**.
  - `0x50`, `0x55`, `0x56`, `0x57`: **I2C Configuration EEPROMs**.
- **Live Register Verification & Diagnostic Findings:**
  1. **LM75 (`0x48`) Temperature Verified (`i2c get -a 48 -r 00 -s 2`):**
     - Returned `Subaddr: 00 Value: 17` (0x17 = 23 decimal), corresponding to **23.0 °C / 73.4 °F** ambient room temperature.
     - Printed twice because repetition count was 2 and auto-increment (`-i`) defaults to off (`-j`), querying register `0x00` twice.
     - High-resolution 16-bit temperature (integer + 0.125 °C fractional bits):
       `i2c get -a 48 -r 00 -s -w 16`
  2. **MMA7455 (`0x1d`) Accelerometer Standby Root Cause (`i2c get -a 1d -r 06 -s 3`):**
     - Returned `00 00 00` because the MMA7455 powers up in **Standby Mode** (`MCTL` register `0x16` defaults to `0x00`), leaving the measurement engine unpowered.
     - Furthermore, without `-i`, `i2c get` polled subaddr `0x06` (XOUT8) three times instead of stepping through X (`0x06`), Y (`0x07`), and Z (`0x08`).
     - **Wake-up sequence:**
       1. Set Mode Control register `0x16` to `0x05` (2g Measurement Mode):
          `i2c set -a 1d -r 16 05`
       2. Read X, Y, Z with auto-increment enabled:
          `i2c get -a 1d -r 06 -s -i 3`
       - Resting flat: X ≈ 00, Y ≈ 00, Z ≈ 40 (+1.0g gravity in 2g mode, 64 LSB/g).
  3. **PCA9532 Backlight Control (`0x64`):**
     - PWM0 duty cycle on register `0x03` adjusts LCD backlight intensity (`0x00` = off, `0x80` = 50%, `0xFF` = 100%).
- **Implementation Strategy ("3 first then one"):**
  - **Option 3:** Hardware Sensors & I2C Dashboard (LM75 temperature, MMA7455 tilt/gravity, PCA9532 backlight dimmer, ADC potentiometer `/dev/adc0`).
  - **Option 1:** Dynamic SD Card ELF Execution (Hybrid 32 MiB external SDRAM architecture from `/mnt/sdcard/bin/*.elf`).

### Step — 2026-11-29 18:55 PST: Complete 1-Shot SD Card Asset Generator & Downloader (`setup_lpc1788_sdcard.sh`)
- Created an automated script for Kali (`/home/bg9211014/lpc1788_workspace/sdcard_pack`) generating:
  - `bin/`: Executable directory ready for standalone `.elf` binaries.
  - `doom/doom1.wad`: Downloads official shareware WAD (~4.2 MB) with automated mirror failover and valid header verification.
  - `audio/`: 16-bit 22.05 kHz stereo PCM chime (`chime.wav`) and alert beep (`alert.wav`) synthesized via pure Python.
  - `slides/`: 480x272 24-bit BMP SMPTE color bars (`testcard_480x272.bmp`) and RGB gradient (`gradient_480x272.bmp`).
  - `www/`: Responsive dark-mode HTML5 device dashboard (`index.html`) with live sensor dials.
  - `scripts/`: Lua (`sensors.lua`) and MicroPython sample scripts.
  - `can/`: Sample OBD-II / CANbus trace log (`sample_can.log`).
  - `etc/init.d/rcS`: Automatic network bringup and `PATH=/mnt/sdcard/bin:$PATH` configuration.

### Step — 2026-12-03 15:30 PST: Base Board Rev C USB Connector & Pin Audit (`J25`, `J19`/`J20`, `J22`/`J21`/`J32`)
- **Verified All 6 Physical USB Connectors Against Schematics (`OEM_Base_Board_rev_C_954e1d3b.pdf` Sheets 11–13, `LPC1788_OEM_Board_revE_9206cdfc.pdf`):**
  1. **`J25` (USB Mini-B, right edge near `J24`):** Wired to FT232RL (`U23`) -> `UART0` + ISP reset/bootloader + +5V input. Dedicated to console/`lpc21isp`/power only.
  2. **`J19` (Mini-AB OTG) & `J20` (USB-A Host) — USB-1:** Unusable with the 4.3" TFT LCD because `P1.19..P1.29` and `P2.9` collide with `LCD_VD7`/`VD10..15`/`VD20..23` (and `U31` is unpopulated on Rev E).
  3. **`J22` (USB-A Host), `J21` (USB-B Device), & `J32` (Mini-AB OTG) — USB-2:** **100% conflict-free and usable!** Pins `P0.31` (`USB2-DP`), `USB_D-2` (dedicated pin), `P0.12` (`USB2-PWREN` via `U20`), `P0.13` (`LED33` `USB2-UPLED`), `P0.14` (`USB2-CONN`), `P1.30` (`USB2-VBUS`), and `P1.31` (`USB2-OVRCR`) have zero overlap with LCD, Touch, Ethernet, SDIO, CAN1, I2C0, UART0/2, ADC0, or DAC0.
- **Jumper & Power Notes:** `JP17`, `JP18`, `JP19` set to **2–3** route USB-2 to `J22` (USB-A Host) / `J32`; **1–2** routes to `J21` (USB-B Device). Use an external 5V barrel supply on `J24` if powering bus-powered USB devices alongside the LCD.
- **Firmware Gap:** Currently disabled in `nuttx/.config`; enabling `J22` requires setting `CONFIG_LPC17_40_USBHOST=y`, patching `lpc17_40_usbhost.c` from hardcoded Port 1 (`USBOTG_STCTRL = 1`, `GPIO_USB_DP`, `P1.19..P1.27`) to Port 2, and keeping AHB SRAM Bank 1 (`0x20004000`) dedicated to OHCI DMA rather than heap.











