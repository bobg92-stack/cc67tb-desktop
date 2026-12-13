# LPC1788 NuttX Touchscreen & ELF UI Session Summary
**Date:** December 7, 2026  
**Target Hardware:** Embedded Artists LPC1788 OEM Board (32 MiB SDRAM @ `0xA0000000`, 512 KiB Flash, 96 KiB SRAM) + OEM Base Board Rev C + 4.3" TFT LCD (480x272 RGB565 `/dev/fb0`, ADS7843E `/dev/input0`).  
**Software Target:** Apache NuttX (NuttX-13.1.1-RC0, `open1788:ea_gui`, `CONFIG_BUILD_FLAT=y`, `CONFIG_ETC_ROMFS=y` autostarting NxWM).  
**Workspace:** `/home/bg9211014/lpc1788_workspace` on Kali Linux host.

---

## 1. Executive Summary & Goals

Today's session focused on solving critical boot, execution, and user interface issues on the LPC1788 board:
1. **Restore Bootability:** The kernel was hanging during boot with a 478,624-byte image. We isolated the root cause, patched the clock configuration, rebuilt the kernel, and successfully booted into NuttShell (NSH) and NxWM.
2. **Execute Relocatable ELFs in SDRAM:** All 24 standalone UI applications on the SD card (`/mnt/sdcard/bin/*.elf`) were crashing or hanging immediately upon launch. We analyzed the ELF headers, fixed the entry point relocation linker script, rebuilt all 24 ELFs, and confirmed successful execution of both `launcher.elf` and `sensors.elf`.
3. **Fix NSH Shell Crash:** Running ELFs corrupted the NSH console (`readline failed: 11 EAGAIN`). We eliminated non-blocking I/O manipulation on `STDIN_FILENO` across all ELFs.
4. **Establish Rapid Deployment Pipeline:** Set up an in-place HTTP server on Kali (`python3 -m http.server 8000`) and an automated fetch script on NuttX (`. /mnt/sdcard/get_apps.sh`) to download and update all 24 ELFs across Ethernet in under 6 seconds without swapping the physical SD card.
5. **Diagnose Touchscreen Contention & Input Issues:** Investigated why standalone ELFs lose touch input when run outside the launcher, why `sensors.elf` appeared unresponsive, and why `NEXT >` in `launcher.elf` exits unexpectedly.

---

## 2. Issues Diagnosed & Resolved Today

### Issue A: Boot Hang at `12` (`lpc17_40_usbhost.c:3775` PLL1 Clock Bug)
- **Symptom:** Kernel printed breadcrumb `12` and froze indefinitely before reaching NSH or NxWM.
- **Root Cause:** In `nuttx/boards/arm/lpc17xx_40xx/open1788/include/board.h`, line 109 contained `#undef CONFIG_LPC17_40_PLL1` but never re-defined it. When `nsh_usbhostinitialize()` ran, `USBCLKSEL` selected PLL1 as the 48 MHz USB clock source, but PLL1 was never initialized or locked. The driver spun forever waiting for `LPC17_40_USBOTG_CLKST` to report active clocks.
- **Fix:** Added conditional re-definition of `CONFIG_LPC17_40_PLL1 1` in `board.h` whenever `CONFIG_LPC17_40_USBHOST` or `CONFIG_LPC17_40_USBDEV` is enabled.
- **Verification:** Kernel booted completely (`123456789`), initialized Ethernet (`ifup eth0...OK`), brought up NxWM on the LCD, and established an active NSH console.

### Issue B: Relocatable ELF Entry Point Mismatch (`nuttx_reloc.ld`)
- **Symptom:** Running `launcher.elf` spawned Task 24, but it spun in `Ready` state consuming 0 bytes of framebuffer VRAM and never executed `main()`.
- **Root Cause:** GCC with `-Os` placed `main()` into section `.text.startup` at offset `0x0`, while helper functions (`fbui_rect`) were placed into `.text` at offset `0x0`. The ELF header had `e_entry = 0x1`. In NuttX's `binfmt/libelf/elf.c`, the execution address is computed as:
  $$\text{entrypt} = \text{loadinfo.textalloc} + \text{loadinfo.ehdr.e\_entry}$$
  This jumped directly into the start of `.text` (`fbui_rect`), completely bypassing `main()`.
- **Fix:** Created a custom relocation linker script `apps_elf_ui/nuttx_reloc.ld`:
  ```ld
  SECTIONS {
    .text 0 : { *(.text.startup) *(.text .text.*) }
    .rodata 0 : { *(.rodata .rodata.*) }
    .data 0 : { *(.data .data.*) }
    .bss 0 : { *(.bss .bss.*) *(COMMON) }
  }
  ```
  Re-linked all 24 ELFs with `arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main`.
- **Verification:** Verified `00000000 T main` as the first instruction of the single unified `.text` section, entry point `0x1`, and confirmed `launcher.elf` and `sensors.elf` render GUI elements directly to the LCD framebuffer.

### Issue C: `STDIN_FILENO` Non-Blocking Mode Corrupting NSH
- **Symptom:** Exiting or running an ELF broke NSH with repeated error messages: `nsh: nsh_session: readline failed: 11` (`EAGAIN`).
- **Root Cause:** `apps_elf_ui/fbui.h` was setting `O_NONBLOCK` on `STDIN_FILENO` to poll for keyboard aborts (`'q'` or `ESC`). Because file descriptors are shared across flat-build tasks, this put the serial console into non-blocking mode, breaking NSH's blocking `readline()`.
- **Fix:** Removed all `fcntl(STDIN_FILENO, ...)` and `read(STDIN_FILENO, ...)` calls from `fbui.h`. Verified zero occurrences across the codebase.
- **Verification:** NSH shell remained responsive and stable during and after ELF execution.

### Issue D: Touch Coordinate Transformation & Fast-Tap Handling
- **Symptom:** Raw 12-bit ADC touch coordinates were not properly mapped to 480x272 screen space, and fast taps were discarded.
- **Fix:** 
  1. Updated `fbui_poll()` with linear calibration mapping:
     $$x = \frac{(\text{raw}_x - 240) \times 480}{3610}, \quad y = \frac{(\text{raw}_y - 240) \times 272}{3610}$$
  2. Added handling for `TOUCH_UP | TOUCH_POS_VALID` events so short taps that finish within one loop delay are recognized as valid clicks.
  3. Added serial telemetry `[TS] raw=(%d,%d)->(%d,%d)` using safe `snprintf` + `write(STDOUT_FILENO, ...)` staying within the 32 symbols exported by `apps/sdcard_syms.txt`.

---

## 3. Deep Dive: Touch Contention & Launcher/Sensors Issues

### Root Cause 1: NxWM vs Standalone ELF Touchscreen Contention
**Why standalone ELFs launched from NSH get zero touch input:**
1. In `NxWM`, a dedicated background thread named `CTouchScreen::listener` (TID 14) is created at priority **120** (`CONFIG_NXWM_TOUCHSCREEN_LISTENERPRIO`).
2. This thread opens `/dev/input0` (`This->m_touchFd = open(...)`) and blocks indefinitely inside `read()` waiting for touch samples.
3. In `nuttx/drivers/input/ads7843e.c`, the ADS7843E touchscreen driver maintains a **single shared sample structure** (`priv->sample`). When a touch interrupt occurs:
   - The driver populates `priv->sample` and signals waiters via `ads7843e_notify()`.
   - The NuttX scheduler wakes the highest-priority waiting thread first. Because `CTouchScreen::listener` runs at priority **120** and ELF applications run at standard task priority **100**, `CTouchScreen::listener` is always scheduled first.
   - `CTouchScreen::listener` reads the sample, resetting `priv->penchange = false`.
   - When the ELF application (priority 100) attempts to read from `/dev/input0` with `O_NONBLOCK`, no sample remains, returning `-EAGAIN`.
4. **Why `launcher.elf` works when launched from NxWM:**
   - In `apps/graphics/nxwm/src/csdcard.cxx`, line 291 explicitly calls `nxwm_pause_touch(true)` before spawning the ELF and `nxwm_pause_touch(false)` on line 301 after `waitpid()`. This puts the NxWM touch listener thread to sleep, allowing `launcher.elf` exclusive access to `/dev/input0`.
   - Standalone ELFs started from NSH do not go through `csdcard.cxx`, so NxWM's listener continues running and intercepting all touch events.

### Root Cause 2: Unresponsiveness in `sensors.elf` (Hitbox Misalignment)
- When `sensors.elf` was launched via `launcher.elf`, `nxwm_pause_touch(true)` was active, and `sensors.elf` **did receive touch samples**. This was confirmed by serial logs:
  ```
  [TS] raw=(3707,3551)->(460,249)
  [TS] raw=(3747,3483)->(466,244)
  [TS] raw=(3709,3566)->(461,250)
  [TS] raw=(3574,995)->(443,56)
  ```
- However, the buttons on `sensors.elf` had very tight bounding boxes:
  - `BRT +`: $X \in [355, 450]$, $Y \in [206, 244]$
  - `DIM -`: $X \in [250, 345]$, $Y \in [206, 244]$
  - `EXIT`: $X \in [422, 474]$, $Y \in [4, 26]$
- The user's taps landed at:
  - $(460, 249)$ and $(466, 244)$: $X=460$ is outside $X \le 450$, and $Y=249$ is below $Y \le 244$.
  - $(443, 56)$: $Y=56$ is well below $Y \le 26$.
- Because every touch fell just outside the active hitboxes, `fbui_hit()` evaluated to `false`, giving the visual appearance that touch input was dead.

### Root Cause 3: `launcher.elf` "Crash" on `NEXT >`
- In `apps_elf_ui/launcher.c`, the main loop processes buttons sequentially:
  ```c
  if ((fbui_hit(&ui, &bn) || k == 'n') && page + 1 < pages) page++;
  ```
- When the user tapped `NEXT >` at $(460, 249)$:
  1. `page++` incremented `page` from 0 to 1.
  2. In the very same loop pass, the loop immediately iterated through the tiles for page 1 (`st = page * 12 = 12`).
  3. `ui->tclick` was still set to `true` with coordinates $(460, 249)$.
  4. In addition, when exiting or launching a child app, residual touch samples in the FIFO or touching near the top right $(428, 19)$ immediately matched `fbui_exit_hit(&ui)` (`EXIT` button: $X \in [422, 474], Y \in [4, 26]$), causing `launcher.elf` to break out of the loop and terminate back to NxWM.

---

## 4. Corrective Architecture & Implementation Plan

### Step 1: Universal Touch Arbitration (Resolving NxWM vs ELF Conflict)
To enable touch for **all** ELFs (whether launched from NxWM CSDCard, from `launcher.elf`, or directly from NSH):
1. **In `launcher.c`:** Call `nxwm_pause_touch(true)` or ensure `ui->tsfd` is closed before spawning child ELFs, and clear the event state when returning from a child.
2. **For Standalone NSH Launch:** Provide a lightweight NSH helper command or signal (e.g., `touchpause on` / `touchpause off`) or integrate an automatic touch check in `CTouchScreen::listener` where it yields if an external process has `/dev/input0` open.

### Step 2: Hitbox Expansion & Touch Margin in `fbui.h`
1. Expand the `EXIT` hitbox to a generous touch area:
   ```c
   static inline bool fbui_exit_hit(const fbui_t *ui) {
     return ui->tclick && (ui->tx >= ui->w - 84) && (ui->ty <= 42);
   }
   ```
2. Add a $\pm 10$ px padding margin to `fbui_hit()` so edge touches on buttons like `BRT +`, `DIM -`, `NEXT >`, and `< PREV` register reliably.
3. Reset `ui->tclick = false` immediately after a button action is consumed, preventing a single click from propagating across page switches or tile evaluations.

### Step 3: Kernel Cleanup & Final Production Build
1. Remove the temporary breadcrumbs (`up_putc('1'..'9')`) from:
   - `nuttx/boards/arm/lpc17xx_40xx/open1788/src/lpc17_40_bringup.c`
   - `apps/nshlib/nsh_init.c`
2. Build final clean `nuttx.bin` (ensuring size stays under 524,288 bytes).
3. Flash with verification at 57,600 baud:
   ```sh
   lpc21isp -control -try100 -verify -bin nuttx/nuttx.bin /dev/ttyUSB0 57600 12000
   ```
4. Verify full system operation: clean boot, NxWM desktop, SD card browser, launcher paging, sensor monitoring, and clean exit.
