# LPC1788 NuttX Touchscreen Project — Comprehensive Progress & Changes Report
**Date:** December 7, 2026  
**Target Hardware:** Embedded Artists LPC1788 OEM Board (32 MiB SDRAM @ `0xA0000000`, 512 KiB Flash, 96 KiB SRAM) + OEM Base Board Rev C + 4.3" TFT LCD (480x272 RGB565 `/dev/fb0`, ADS7843E `/dev/input0`).  
**Software Target:** Apache NuttX (NuttX-13.1.1-RC0, `open1788:ea_gui`, `CONFIG_BUILD_FLAT=y`, `CONFIG_ETC_ROMFS=y` autostarting NxWM).  
**Workspace:** `/home/bg9211014/lpc1788_workspace` on Kali Linux host.

---

## 1. Baseline: State of the Project Prior to Today

Before today's session (as of the November 29 baseline):
1. **The Kernel Boot Hang:** A 478,624-byte kernel image failed to boot, freezing immediately after serial initialization. The system never reached NuttShell (NSH) or NxWM.
2. **SDRAM Application Execution:** While 24 relocatable ELF applications had been compiled into `/mnt/sdcard/bin/*.elf`, none were capable of running. Spawning any ELF resulted in a silent freeze, an immediate crash, or an infinite loop in the `Ready` task state.
3. **Touchscreen Driver:** The ADS7843E driver had been calibrated and tuned (7-sample filtering, 630 $\Omega$ X-plate resistance, 30 ms polling), but it was only functional within NxWM.
4. **Flashing Constraints:** The FTDI/12 MHz setup strictly required 57,600 baud (`lpc21isp -control -try100 -bin nuttx/nuttx.bin /dev/ttyUSB0 57600 12000`). Attempts to flash at 115,200 baud failed to synchronize.

---

## 2. All Code Changes Made Today (Since Last Working Build)

### Change 1: Fixed Boot Hang at `12` (`PLL1` USB Host Clock Bug)
- **File Modified:** `nuttx/boards/arm/lpc17xx_40xx/open1788/include/board.h`
- **Root Cause:** Line 109 executed `#undef CONFIG_LPC17_40_PLL1` without ever re-defining it. When `nsh_usbhostinitialize()` ran in `lpc17_40_bringup.c`, the chip clock register `USBCLKSEL` selected PLL1 as the 48 MHz USB clock source. Because PLL1 was left unconfigured and powered off, `lpc17_40_usbhost_initialize()` (`lpc17_40_usbhost.c:3775`) spun indefinitely waiting on `LPC17_40_USBOTG_CLKST`.
- **Change:** Added a conditional re-definition immediately following the `#undef`:
  ```c
  #undef CONFIG_LPC17_40_PLL1
  #if defined(CONFIG_LPC17_40_USBHOST) || defined(CONFIG_LPC17_40_USBDEV)
  #  define CONFIG_LPC17_40_PLL1 1
  #endif
  ```
- **Result:** Successfully eliminated the boot hang. Kernel boots cleanly to NSH and launches NxWM on the LCD.

---

### Change 2: Custom Relocation Linker Script for SDRAM ELFs (`nuttx_reloc.ld`)
- **File Created:** `apps_elf_ui/nuttx_reloc.ld`
- **Root Cause:** When compiled with GCC `-Os`, `main()` was placed into `.text.startup` at offset `0x0`, while functions like `fbui_rect` were placed in `.text` at offset `0x0`. The ELF header reported `e_entry = 0x1`. In NuttX's `binfmt/libelf/elf.c:161`, the execution entry point was computed as:
  $$\text{entrypt} = \text{loadinfo.textalloc} + \text{loadinfo.ehdr.e\_entry}$$
  This jumped directly into `fbui_rect` instead of `main()`, causing all 24 ELFs to spin in `Ready` state without allocating VRAM or executing.
- **Linker Script Implementation:**
  ```ld
  SECTIONS {
    .text 0 : {
      *(.text.startup)
      *(.text)
      *(.text.*)
    }
    .rodata 0 : {
      *(.rodata)
      *(.rodata.*)
    }
    .data 0 : {
      *(.data)
      *(.data.*)
    }
    .bss 0 : {
      *(.bss)
      *(.bss.*)
      *(COMMON)
    }
  }
  ```
- **Build Link Command:**
  ```sh
  arm-none-eabi-ld -r -T apps_elf_ui/nuttx_reloc.ld -e main "apps_elf_ui/${name}.o" -o "sdcard_pack/bin/${name}.elf"
  ```
- **Result:** Verified `00000000 T main` as the very first symbol in `.text` across all 24 ELFs. `launcher.elf` and `sensors.elf` now execute in 32 MiB SDRAM and render directly to `/dev/fb0`.

---

### Change 3: Removal of `STDIN_FILENO` `O_NONBLOCK` from UI Engine
- **File Modified:** `apps_elf_ui/fbui.h`
- **Root Cause:** `fbui_init()` previously set `O_NONBLOCK` on `STDIN_FILENO` (fd 0) to poll for serial keyboard aborts (`'q'` / `ESC`). Because file descriptors are shared across tasks in a flat build, this put NSH's serial input into non-blocking mode. As soon as an ELF started or exited, NSH crashed into a tight loop with:
  `nsh: nsh_session: readline failed: 11` (`EAGAIN`).
- **Change:** Removed all `fcntl(STDIN_FILENO, ...)` and `read(STDIN_FILENO, ...)` logic from `fbui.h`.
- **Result:** NSH console remains completely stable and responsive during and after ELF execution.

---

### Change 4: Touch Arming (Startup Debounce) & Hitbox Overhaul
- **Files Modified:** `apps_elf_ui/fbui.h`, `apps_elf_ui/launcher.c`, `apps_elf_ui/sensors.c`
- **Root Cause 1 (The Ghost EXIT Click):** In the NxWM file browser (`CSDCard`), the "Open" button is located in the upper right at coordinates $(443, 14)$. When the user tapped "Open", `launcher.elf` spawned in ~50ms. Because the user's finger was still on the glass at $(443, 14)$—the exact coordinate of `launcher.elf`'s own `EXIT` button ($X \ge 406, Y \le 36$)—the app interpreted the launch tap as an instant command to exit back to NxWM.
- **Root Cause 2 (Tight Button Hitboxes in `sensors.c`):** Serial logs showed that `sensors.elf` was receiving touch data (`[TS] raw=(3707,3551)->(460,249)` and `(3574,995)->(443,56)`). However, `BRT +` had a bounding box of $X \in [355, 450], Y \in [206, 244]$, and `EXIT` had $Y \in [4, 26]$. Finger taps landed at $X=460, Y=249$ and $Y=56$, falling outside the active boxes and being discarded.
- **Root Cause 3 (Page Switch Fall-Through in `launcher.c`):** Tapping `NEXT >` set `page = 1`, but `ui->tclick` was not cleared. In the same frame, the loop checked Page 2 tiles against the active click coordinate, or a finger release near the top right triggered `fbui_exit_hit()`.
- **Changes Applied:**
  1. **Touch Arming (`fbui.h`):** Added `bool armed` and `int poll_count` to `fbui_t`. Touch clicks are suppressed on startup until the finger has been confirmed released (`!ui->tdown`) for at least 3 frames.
  2. **Click Consuming:** Modified `launcher.c` and `sensors.c` so that as soon as `NEXT >`, `< PREV`, or any button is processed, `ui->tclick = false; ui->armed = false;` is set.
  3. **Visual Touch Feedback:** Added real-time cyan crosshair rendering at `(ui->tx, ui->ty)` in `fbui_present()` whenever the screen is touched.
  4. **Wide Hitboxes:**
     - `DIM -`: Expanded to $X \in [248, 353], Y \in [192, 240]$.
     - `BRT +`: Expanded to $X \in [360, 468], Y \in [192, 240]$.
     - `EXIT`: Protected with strict bounds $X \ge \text{width} - 74, Y \le 36$.
     - `fbui_hit()`: Added an 8-pixel margin around all buttons.

---

### Change 5: Ethernet Batch Deployment Workflow
- **Workflow Established:**
  - Kali serves compiled binaries: `python3 -m http.server 8000 -d sdcard_pack/bin`
  - NuttX fetches all 24 ELFs: `. /mnt/sdcard/get_apps.sh`
- **Result:** All 24 ELFs update over Ethernet in under 6 seconds, removing the need to power down or extract the physical SD card during development.

---

## 3. Deep-Dive: The NxWM vs. Standalone ELF Touch Contention

### Why Standalone ELFs from NSH Get Zero Touch
1. During NuttX startup, NxWM creates `CTouchScreen::listener` (TID 14) at priority **120** (`CONFIG_NXWM_TOUCHSCREEN_LISTENERPRIO`).
2. This thread opens `/dev/input0` and blocks inside `read()`.
3. In `nuttx/drivers/input/ads7843e.c`, the ADS7843E driver uses a **single sample buffer** (`priv->sample`). When a touch interrupt occurs:
   - The driver wakes waiting threads.
   - The kernel scheduler gives priority to `CTouchScreen::listener` (priority 120) over any standalone ELF task (priority 100).
   - `CTouchScreen::listener` reads the sample and clears `priv->penchange = false`.
   - When the ELF calls `read()` with `O_NONBLOCK`, no sample remains, returning `-EAGAIN`.

### Why ELFs Launched from NxWM Work
In `apps/graphics/nxwm/src/csdcard.cxx`:
```cpp
nxwm_pause_touch(true);
if (posix_spawn(&pid, full, NULL, NULL, argv, NULL) == 0 && pid > 0)
  {
    waitpid(pid, &status, 0);
  }
nxwm_pause_touch(false);
```
NxWM's file browser explicitly pauses `CTouchScreen::listener` before running an ELF and resumes it after the ELF exits. This is why ELFs launched from NxWM receive touch events, while those launched from NSH do not.

---

## 4. Current Status & Verification Checklist

| Component / Feature | Status | Verification Detail |
| :--- | :--- | :--- |
| **LPC1788 Boot & Clock** | **PASSED** | PLL1 USB clock defined; clean boot through `bringup` and `nsh_init` |
| **Ethernet (`eth0`)** | **PASSED** | `ifup eth0` succeeds; 100 Mbps link active; HTTP fetch working |
| **NxWM Desktop & Window Manager** | **PASSED** | Taskbar, icons, and SD Card browser fully functional |
| **SD Card FAT Mount** | **PASSED** | `/mnt/sdcard` mounts VFAT cleanly; scripts and binaries executable |
| **ELF Relocation in SDRAM** | **PASSED** | Unified `.text 0` linker script fixes `main` entry point |
| **NSH Stability** | **PASSED** | No `O_NONBLOCK` on fd 0; NSH prompt stable throughout |
| **Touch Calibration & Scaling** | **PASSED** | 12-bit ADC raw coordinates correctly mapped to 480x272 screen |
| **Sensors Reading (`sensors.elf`)** | **PASSED** | Real-time I2C LM75 temp, MMA7455 XYZ, ADC0 pot voltage verified |
| **Touch Arming / Startup Debounce** | **PENDING VERIF** | Prevents ghost clicks on startup and page transitions |
| **Kernel Cleanup (Breadcrumbs)** | **PENDING** | Remove temporary `1..9` debug chars before final production flash |

---

## 5. Next Steps to Complete the Milestone

1. **Verify Arming on Hardware:** Ensure that `sdcard_pack/bin/launcher.elf` on Kali was built with the new `fbui.h`, fetched via `. /mnt/sdcard/get_apps.sh`, and that tapping `launcher.elf` in NxWM stays open and allows seamless paging (`PAGE 1/2` $\leftrightarrow$ `PAGE 2/2`).
2. **Remove Kernel Breadcrumbs:**
   - Remove `up_putc('1'..'9')` from `nuttx/boards/arm/lpc17xx_40xx/open1788/src/lpc17_40_bringup.c`
   - Remove `up_putc` from `apps/nshlib/nsh_init.c`
3. **Final Production Flash:**
   - Compile final `nuttx` image (`make -j4`)
   - Generate `nuttx.bin`: `arm-none-eabi-objcopy -O binary nuttx/nuttx nuttx/nuttx.bin`
   - Flash at 57,600 baud with full verification:
     ```sh
     lpc21isp -control -try100 -verify -bin nuttx/nuttx.bin /dev/ttyUSB0 57600 12000
     ```
   - Press **SW1** and verify silent, pristine boot into NxWM.
