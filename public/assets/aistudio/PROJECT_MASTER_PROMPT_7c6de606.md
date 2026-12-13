# LPC1788 NuttX Touchscreen, SD Card, Ethernet & NXWM Project — Master Continuation Prompt

Continue the existing LPC1788 touchscreen/NXWM/SD/Ethernet project in this workspace. Make changes only when requested, preserve all existing local work, and verify any firmware or software changes before claiming success.

---

## 1. Project & Hardware Specifications

- **Target Board:** Embedded Artists LPC1788 OEM Board (Rev D/E) on the EA OEM Base Board Rev C.
- **Display Board:** Embedded Artists 4.3" LCD Board Rev A (`480x272`, 16-bit RGB565, resistive ADS7843E / TSC2046 touchscreen).
- **Core MCU & Memory:**
  - NXP LPC1788 Cortex-M3 @ 120 MHz.
  - 512 KiB on-chip flash (`0x00000000 - 0x0007FFFF`).
  - 64 KiB on-chip SRAM (`0x10000000 - 0x1000FFFF`).
  - 32 MiB external SDRAM via 32-bit EMC bus (`0xA0000000 - 0xA1FFFFFF`, ~31.8 MiB available after framebuffer).
- **RTOS & Configuration:**
  - Apache NuttX (`NuttX-13.1.1-RC0`, `CONFIG_BUILD_FLAT=y`, `CONFIG_MM_REGIONS=3`).
  - Active NuttX tree: `/home/bg9211014/lpc1788_workspace/nuttx`
  - Apps tree: `/home/bg9211014/lpc1788_workspace/apps` (`CONFIG_APPS_DIR="../apps"`)
  - Active board config: `boards/arm/lpc17xx_40xx/open1788/configs/ea_gui`
- **Toolchain & Flashing Environment:**
  - Host: Kali Linux (`arm-none-eabi-*`).
  - NuttX toolchain expectation: `arm-nuttx-elf-*`. Build using `/tmp/lpc1788-toolshim` symlinks (`arm-nuttx-elf-* -> arm-none-eabi-*`) prepended to `PATH`.
  - Serial ISP Flasher: `lpc21isp` on `/dev/ttyUSB0` (FTDI chip on Base Board).
  - **ISP Settings (MANDATORY ESTABLISHED SYNTAX):** Always regenerate `nuttx.bin` (`arm-none-eabi-objcopy -O binary nuttx nuttx.bin`) after `make`, close `picocom`, and flash with `57600` baud and `12000` kHz oscillator: `lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000` per LPC177x/8x erratum ISP.1.
  - **NEVER use whole-chip erase (`-wipe`)**; always flash sectors selectively to protect boot configuration.
- **Repository Safety Rules:**
  - Both `nuttx` and `apps` contain extensive, irreplaceable custom modifications.
  - **NEVER** run `git reset --hard`, `git checkout .`, `git stash`, `git rebase`, or discard local changes.
  - Preserve all pre-change backups under `nuttx/build_backups/`.

---

## 2. Current Hardware & Firmware Status (Updated 2026-11-27)

### A. Verified Working Subsystems
1. **Boot & NSH Console:**
   - UART0 console at `115200` baud on `/dev/ttyUSB0` (`/dev/console`, `/dev/ttyS0`).
2. **4.3" TFT LCD Controller (`/dev/fb0`):**
   - `480x272` RGB565 raster engine using SDRAM framebuffer.
   - PCA9532 I2C LED/PWM controller powers LCD rails and backlight (`ea_lcd_backlight_init()`).
3. **Resistive Touchscreen (`/dev/input0`):**
   - TI ADS7843E on SSP0 (mode 0, 100 kHz).
   - 7-sample median/average filtering on X/Y/Z1/Z2 with corrected ADC bit-shift.
   - TI-style pressure/resistance formula with 630-ohm X-plate and `TOUCH_PRESSURE_VALID` reporting.
   - 4-point anisotropic calibration (`CONFIG_NXWM_CALIBRATION_ANISOTROPIC=y`, 25 px margin).
4. **NxWM Tiny Window Manager & Home Screen:**
   - Multi-window desktop running in flat build with `CONFIG_NX_BLOCKING=y`.
   - **Home Screen icon launching works:** Clicking any icon (`CHexCalculator`, `CNxTerm`, etc.) launches the application cleanly.
   - Taskbar / Start Window switcher (green arrow) returns focus to Start Window when tapped.
5. **MicroSD Card Storage (`/dev/mmcsd0` -> `/mnt/sdcard`):**
   - **CONFIRMED WORKING:** 4-bit high-speed MCI bus with P1.5 power control and FAT16 filesystem successfully mounts and reads the 256 MB SDSC card.
   - Previous timeout `110` (`ETIMEDOUT`) below FAT layer resolved.

### B. Verified Ethernet Hardware & In-Flight Subsystems
1. **Ethernet EMAC & LAN8720 RMII PHY (`eth0`) — Hardware Carrier Verified:**
   - Active image build: **`492,236` / `524,288` bytes** (`93.88%` flash footprint, **`32,052` bytes free**).
   - `CONFIG_NETINIT_NOMAC=y` verified: Software MAC `00:e0:de:ad:be:ef` assigned without hardware EEPROM dependency.
   - **Host Link Confirmed:** Host PC NIC on Kali confirmed: `Speed: 100Mb/s, Duplex: Full, Link detected: yes`.
   - **MII Communication Confirmed:** Reading `MSR: 7809` confirms MDC/MDIO clocking (P1.16/P1.17), RMII pinmux, power, and LAN8720 PHY address `1` are working properly.
   - **Driver Timeout Discovery:** `MII_BIG_TIMEOUT` was previously reduced to `200` (`200 * 5ms = 1.0s`), which prematurely aborted during IEEE 802.3 auto-negotiation (standard takes 2.0–3.5s). Fixed by increasing to `1000` (5.0s) and adding an existing-link bypass in `lpc17_40_phyautoneg()`.
   - **Embedded Artists Hardware Erratum (Section 3.6.2):** Software warm resets (including `lpc21isp` serial resets) assert `RSTOUT` for only ~1.5 µs, which is too short for the LAN8720 to properly reset. **Must press physical SW1 (Reset)** or power-cycle after flashing to provide the required 200 ms reset pulse to the PHY.

---

## 3. Key Fixes & Architecture History (Do Not Regress!)

### Fix #1: Home Screen App Launch Freezing (`CWindowMessenger` vs `lpwork`)
- **Problem:** Tapping any `CImage` widget in NxWM caused `lpwork` to block on `sem_done` inside `nx_bitmap()`, hanging application launches while `NX_Server` sat idle.
- **Root Cause:** NuttX `libnx` uses `nxmq_send()`, which looks up mqueue descriptors in `this_task()->group->tg_filelist`. Stock `CWindowMessenger` ran work callbacks on `lpwork` (kernel `PID 0`), whereas the client mqueue connection (`conn->cwrmq`) was opened by `nxwm` (`PID 7`). `lpwork` failed to reach `PID 7`'s mqueue (`-EBADF` / invalid socket lookup).
- **Solution:** Replaced `work_queue(USRWORK, ...)` in `cwindowmessenger.cxx` and `cwindowmessenger.hxx` with a dedicated detached worker pthread (`CWindowMessenger`, prio `110`, stack `4096`) created inside `nxwm`'s own task group (`PID 7`), fed by a mutex-guarded FIFO with queued-item cleanup.

### Fix #2: Keep `CONFIG_NX_BLOCKING=y`
- When `CONFIG_NX_BLOCKING` is disabled, `nx_eventhandler()` returns `OK` on `-EAGAIN`, causing `CNxServer::listener` to spin `Ready` at priority `100` and starve lower-priority tasks. Keep `CONFIG_NX_BLOCKING=y` enabled.

### Fix #3: Enlarged Touch Hit Areas
- Window minimize and stop toolbar buttons use `40` px wide touch areas (`buttonGap=4`, `buttonRightInset=12`) with centered borderless icons to prevent miss-clicks on resistive hardware.

---

## 4. Board-Level Pin Mappings & Constraints (Schematic Verified)

- **CAN2 is PERMANENTLY DISABLED:** Transceiver U14 is unmounted on Base Board Rev C; default pins `P0.4/P0.5` overlap LCD `VD0/VD1`, and alternate `P2.7/P2.8` overlap `VD5/VD6`.
- **USB1 OTG is DISABLED:** Collides with LCD signals on `P1.27 - P1.29`.
- **UART1 is DISABLED:** Port 3 pin mapping collides with the 32-bit EMC/SDRAM memory bus.
- **UART2 RS-232 / RS-485:** Uses `P0.10` (TXD2) and `P0.11` (RXD2). Jumper **`JP6`** must be installed for the DB9 connector. Output is **RS-232 voltage levels**, not 3.3V TTL!
- **Ethernet (LAN8720):** RMII mode uses `P1.0, P1.1, P1.4, P1.8, P1.9, P1.10, P1.14, P1.15`; MDC is on `P1.16`, MDIO is on `P1.17`. PHY address is `1`.
- **MicroSD (MCI):** 4-bit bus on `P1.2` (CLK), `P1.3` (CMD), `P1.6` (DAT0), `P1.7` (DAT1), `P1.11` (DAT2), `P1.12` (DAT3), and `P1.5` (PWR).
- **Touchscreen (ADS7843E):** SSP0 SPI bus on `P0.15` (SCK0), `P0.17` (MISO0), `P0.18` (MOSI0); CS on `P0.20`; PENIRQ on `P2.15`.
- **ESP Integration:** Remains deferred; no ESP hardware is wired.

---

## 5. Next Immediate Tasks (Resume Here)

1. **Verify Ethernet in NSH:**
   - Check `dmesg`, `ifconfig eth0`, and link LED status on the RJ45 jack.
   - Run `ifup eth0` (or verify auto-negotiation to 100 Mbps full duplex).
   - Test ICMP ping: `ping -c 3 192.168.1.1` (or local gateway).
2. **Fix 2nd-Run Calibration Freeze (Keep Scales Icon!):**
   - User explicitly specified: **"dont remove"** the Calibration icon.
   - When Calibration is launched a second time from Start Window (`CCalibrationFactory::create()`), fix the state reset in `CCalibration::finishCalibration()` / `startCalibration()` so the thread terminates cleanly on first run and safely re-enters on subsequent runs without freezing the desktop.
3. **Add Requested Start Window Applications & Shortcuts:**
   - **Board & System Status Dashboard:** GUI window showing RAM (`free`), CPU load (`ps`), `/dev/rtc0`, `/dev/adc0`, `/dev/i2c0`, `eth0`, and `/dev/mmcsd0` status.
   - **SD Card File Browser & Launcher:** GUI file list of `/mnt/sdcard` with launch triggers for `.lua`, `.sh`, `.elf` binaries or viewer in `vi`/`hexed`.
   - **One-Tap NxTerm Tool Shortcuts:** Lightweight `CNxTerm` instances launching specific commands (`vi`, `hexed`, `lua`, `i2c`, SD scripts) costing ~1–2 KiB flash.
   - **UART2 RS-232 Terminal / Loopback:** GUI/terminal utility on `/dev/ttyS1` for RS-232 testing.
   - **`i2ctool` Integration:** Expose the existing `i2c` builtin via one-tap NxTerm launcher.
4. **Hybrid Setup — Standalone SD Card ELFs:**
   - Verify `CONFIG_ELF=y` and `CONFIG_NSH_FILE_APPS=y` with exported symbol table (`CONFIG_SYMTAB_*` / `CONFIG_EXECFUNCS_HAVE_SYMTAB`) so large external utilities live on `/mnt/sdcard/bin/` and execute in 32 MiB external SDRAM without exhausting internal 512 KiB flash.
5. **Flash Space Management:**
   - Current image has `32,052` bytes free in 512 KiB flash.
   - If adding GUI tools nears the 512 KiB limit, reclaim flash by disabling temporary debug options (`CONFIG_DEBUG_GRAPHICS*`, `CONFIG_DEBUG_ASSERTIONS*`, `CONFIG_DEBUG_WARN`, `CONFIG_DEBUG_NET_ERROR`) or test examples, which will immediately recover 20–30+ KiB.
