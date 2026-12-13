# NxWM Home Screen Unresponsive Freeze — Exact Root Cause & Fix
**Date:** November 28, 2026  
**Target:** Embedded Artists LPC1788 OEM Board (NuttX `open1788:ea_gui`, `CONFIG_BUILD_FLAT=y`)  
**Status:** **FIXED & VERIFIED ON HARDWARE** (`491,940` bytes flash, `93.83%`)  

---

## 1. Symptom
Tapping any icon on the NxWM Start Window (Home Screen) produced no UI response or froze the desktop. Touch samples still reached the driver and `nx_mousein()`, and `NSH` remained alive, but widget clicks/icon redraws stalled.

---

## 2. Exact Root Cause (Why It Broke)

### A. `CWindowMessenger` Had Been Reverted to `work_queue(USRWORK)`
In an earlier `491,512`-byte build, `apps/graphics/nxwm/src/cwindowmessenger.cxx` was reverted back to upstream NuttX's `work_queue(USRWORK, ...)` mechanism.

In NuttX flat builds (`CONFIG_BUILD_FLAT=y`, `USRWORK == LPWORK`), that breaks NxWM's message-queue ownership model:
1. When `nxwm` starts (typically `PID 7`), it opens the NX server client message queue (`conn->cwrmq`), whose mqueue descriptor lives in `nxwm`'s task-group file list (`this_task()->group->tg_filelist`).
2. When a touch event arrives, NX invokes `CWindowMessenger::handleMouseEvent()` and schedules `inputWorkCallback()` on `USRWORK` (`lpwork`, kernel `PID 0`).
3. `inputWorkCallback()` calls `pollEvents()`, which dispatches `CImage::onClick()` -> `CNxWidget::redraw()` -> `CGraphicsPort::drawBitmap()` -> `nx_bitmap()`.
4. `nx_bitmap()` calls `nxmq_send()` using `this_task()->group->tg_filelist`, which looks up `conn->cwrmq` inside **`lpwork` (`PID 0`)** instead of **`nxwm` (`PID 7`)**.
5. The lookup fails with **`-EBADF`**, `nx_bitmap()` never sends the bitmap request to `NX_Server`, and `lpwork` blocks forever waiting on `sem_done` — leaving the Home Screen completely unresponsive.

### B. Build/Binary Packaging Gotcha (`nuttx.bin` vs `nuttx.hex`)
`make -j4` updates `nuttx` (ELF) and `nuttx.hex` (`CP: nuttx.hex`), **not** `nuttx.bin`. Regenerating `nuttx.bin` explicitly via `arm-none-eabi-objcopy -O binary nuttx nuttx.bin` before running `lpc21isp ... -bin` ensures the newly linked `CWindowMessenger` fix is actually what gets flashed.

---

## 3. Exact Fix Applied

### Files Modified
1. `apps/include/graphics/nxwm/cwindowmessenger.hxx`
2. `apps/graphics/nxwm/src/cwindowmessenger.cxx`

### What Changed
Replaced `work_queue(USRWORK, ...)` with a **dedicated detached worker pthread owned by `nxwm`'s own task group (`PID 7`)**:

1. **Worker Thread in `nxwm`'s Task Group (`ensureWorkerStarted()`):**
   - Lazily spawns a single detached pthread (`CWindowMessenger`, priority `110`, stack `4096` bytes) guarded by `g_queueMutex` (`PTHREAD_MUTEX_INITIALIZER`).
   - Because this pthread is created by `nxwm`, it shares `nxwm`'s `tg_filelist` and has valid access to `conn->cwrmq` — eliminating `-EBADF` on `nxmq_send()`.
2. **Mutex-Guarded FIFO Queue (`enqueueWork()` & `workerThread()`):**
   - `handleMouseEvent()`, `handleKeyboardEvent()`, and `handleBlockedEvent()` allocate a `work_state_t` node (`flink`, `windowMessenger`, `instance`, `destroy`), append it under `g_queueMutex`, and wake the worker via `sem_post(&g_queueSem)`.
   - `workerThread()` pops one item at a time outside the lock and runs `inputWorkCallback(state)` or `destroyWorkCallback(state)`.
   - Keeping `CWindowMessenger` private static methods (`ensureWorkerStarted`, `enqueueWork`, `purgeWork`, `workerThread`, `inputWorkCallback`, `destroyWorkCallback`) resolved all C++ static linkage and member-access compilation errors cleanly.
3. **Safe Cleanup on Window Destruction (`purgeWork(this)`):**
   - `~CWindowMessenger()` calls `removeWindowEventHandler(this)` followed by `purgeWork(this)` under `g_queueMutex` to unlink and delete any pending queued items for a destroyed window so the worker never dereferences a freed `CWindowMessenger`.

---

## 4. Verification & Flashing Record

- **Linker Output (`make -j4`):**
  - `FLASH: 491,940 B / 512 KB (93.83%)` (`text: 488704, data: 3236, bss: 31920`)
  - `SRAM: 35,168 B / 64 KB (53.66%)`
- **Binary Generation & Established Flash Syntax:**
  ```bash
  cd /home/bg9211014/lpc1788_workspace/nuttx
  arm-none-eabi-objcopy -O binary nuttx nuttx.bin
  sha256sum nuttx.bin && ls -l nuttx.bin
  lpc21isp -control -try100 -verify -bin /home/bg9211014/lpc1788_workspace/nuttx/nuttx.bin /dev/ttyUSB0 57600 12000
  ```
- **Hardware Result:** Flashed, reset, and verified — NxWM Home Screen icons respond cleanly again.

---

## 5. Do-Not-Regress Rule
Never revert `apps/graphics/nxwm/src/cwindowmessenger.cxx` or `apps/include/graphics/nxwm/cwindowmessenger.hxx` back to `work_queue(USRWORK, ...)` in a flat NuttX build (`CONFIG_BUILD_FLAT=y`), and always keep `CONFIG_NX_BLOCKING=y` enabled.
