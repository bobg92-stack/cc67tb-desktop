# CaptionCall 67TB — Master Status, Discoveries & Roadmap
*Compiled from live bench sessions. Read this before touching anything.*

---

## 0. Prime directives (apply to every path below)

1. **RAM-only until the backup is verified.** No `saveenv`, no eMMC writes, no flashing. The eMMC backup must exist on the PC with matching SHA256SUMS before any modification of the phone.
2. **Never lock in one path.** Every experiment below is chosen to be cheap (minutes) and reversible. If a path demands more than an hour of blind grinding, stop and re-derive from base reasoning — the blocker so far has twice been a wrong assumption, not a hard problem (wrong MAC, wrong cpio layout).
3. **Never run PSoC AUTO/UniProbe against the phone.** Passive measurement only (SAR/DMM/scope).
4. **Verify before claiming.** Every "works" statement below has a log or artifact behind it.

---

## 1. The goal (final build)

A fully interactive CaptionCall 67TB where **all hardware is realized and usable to its fullest capability**:

- Reliable entry into the board (U-Boot or better) without depending on flaky serial behavior
- Root shell (RAM-first, then persistent if/when the user chooses)
- Verified full eMMC backup + independent hash check
- Live hardware audit (IOMUXC, I2C buses, peripherals)
- A decision point where the user picks the end-state OS: stock system restored, stock + services, or a replacement root (Debian/mainline) — **open choice, not pre-decided**

---

## 2. What exists and works today (verified)

| Component | Status | Evidence |
|---|---|---|
| PC↔U-Boot serial via ESP32 bridge | Working, with caveats | Full U-Boot sessions logged; ESP32 resets on port open (DTR); bridge proven alive even after kernel boot (reset banners received on reopen) |
| U-Boot prompt catch | Manual (Space, ~3s window) reliable; automated catch unreliable | User catches prompt in picocom, quits, then driver runs with `--at-prompt` |
| TFTP server | Working; serves `/var/lib/tftpboot` (needs sudo to write); `/srv/tftp` kept as user-writable mirror | 18.8 MB kernel combo transfers in seconds, byte count verified by driver |
| U-Boot `bootm` of `bonanza.combo` | Working | `Starting kernel` every attempt |
| Kernel boot to `IP-Config: Complete` | Working, deterministic | Every boot log reaches it; `host=bonanza`, `ip=10.0.0.3` prove our bootargs are live |
| Kernel networking | Working after that point | Phone answers ICMP <1 ms for **minutes** after console goes quiet |
| Custom RAM rootfs (v4–v6) | Builds correctly, kernel unpacks it | `Unpacking initramfs...` + `Freeing initrd memory: 1360K` (≈ our 1362 KB image); cpio verified entry-by-entry (init at root, busybox, TRAILER) |
| BusyBox 1.38 static ARM | Verified functional under qemu-arm; `nc -ll -e`, `telnetd`, `httpd` applets all present | Local qemu runs |
| Staged boot driver | Working | `bonanza_full_boot.py --at-prompt` stages env, verifies every TFTP byte count, boots, polls |
| Network probing toolkit | Working | `/tmp/netprobe.py` (1 Hz ping+TCP timeline), `/tmp/poke.py` (serial poke), `/tmp/udplistener.py` (netconsole listener) |

---

## 3. Solved mysteries (do not re-litigate)

1. **The "impostor" at 10.0.0.3 was the phone itself.**
   - `48:65:ee:22:41:c2` (pinned in ARP early on) is an **AMPAK OUI = the phone's WiFi/BT module MAC**, not eth0. Pinning ARP to it blackholed every PC→phone packet and made a live board look dead for a full session.
   - `1e:ed:19:27:1a:b3` is **locally-administered** — the signature of a kernel auto-generated eth0 MAC. That is the phone's real, current eth0 MAC.
   - Lesson encoded: **never trust a MAC sourced from WiFi settings for the FEC interface.**

2. **The ramdisk cpio layout bug** (historical): archive was built with `find ramroot` from the project dir → `/init` landed at `/ramroot/init`. Fixed: build from inside `ramroot/`. Verified in-image since v4.

3. **`/bin/sh` missing** (historical): getty/`nc -e` had no interpreter. Fixed (symlink present in all v4+ images).

4. **The "ESP32 bridge wedge" theory is DEAD.** Reopening the port after boot resets the ESP32, its banners arrive perfectly, and the phone still emits nothing. The serial silence originates at the **phone**, not the bridge.

5. **The watchdog-kills-at-60s theory is DEAD.** Ping stays alive far past 60s post-boot.

6. **netconsole is not in this kernel** (bootarg accepted, zero UDP output).

---

## 4. The current blocker (stated precisely)

Every boot, on every ramdisk variant (v4 script init, v5 httpd/telnetd/nc + HTTP progress log, v6 getty-first), produces:

```
... IP-Config: Complete: device=eth0, addr=10.0.0.3 ... 
<nothing ever again on serial>
```

while simultaneously:

- ICMP answers indefinitely (<1 ms)
- TCP: **every port refused** (kernel TCP alive, zero listeners) — scanned 22/23/80/443/4444/5050/5555/5060/8080/9001
- Serial: silent even to a freshly-reset bridge
- No panic text, no `Freeing unused kernel memory`, no `INIT:` markers — i.e. **init never runs (or dies in the same instant the console does)**

Key structural fact: everything before `IP-Config: Complete` is trustworthy console output. Everything after it is invisible. The failure lives in exactly that window: `free_initmem` → `/dev/console` open → `/init` access check → exec.

**What we know the failure is NOT:** bad cpio, missing interpreter, watchdog reset, ESP32 wedge, wrong bootargs, netconsole absence.

**Ranked hypotheses (cheapest to test first):**
- H1: silent hang or panic in a late initcall / post-IP-Config init path (console death and init death share one cause at that exact moment — e.g. ttymxc1 clock gated as "unused" late in boot, killing console; init then failing invisibly)
- H2: external-initrd interaction (ATAG/relocation) — the kernel unpacks it, but something about it derails the init path
- H3: exec of busybox (Debian 1.38, built for ≥3.2) on this 3.0-era kernel fails, init dies instantly, panic text lost when console dies
- H4: kernel expects different initrd format/state (uncompressed cpio edge case in this old kernel)

---

## 5. Decision tree — next experiments (in order; each cheap, each outcome mapped)

### A1. Kernel-only boot, `rdinit=/bin/sh` — **READY, driver already modified**
Boot `bonanza.combo` alone (no external initrd), embedded Android ramdisk supplies `/bin/sh`; Android init never runs, eMMC untouched.
- **Console continues past IP-Config** (shell prompt, or "Failed to execute" / "No init found" panic text) → console+exec are fine → the external initrd is the poison → go A2.
- **Silence at the same spot again** → initrd was never the issue → kernel/hardware-level → go B1 (instrument), and in parallel A3/A4.

### A2. Initrd variations (only if A1 indicts the initrd)
One at a time, each a rebuild + boot (~10 min):
1. gzipped cpio variant of the same image
2. different load address (0x12000000)
3. `bootm` with explicit `bootm 0x10900000 - 0x14000000` syntax (old U-Boot ramdisk arg handling quirk)
4. tiny initramfs (init = 5-line script) — minimal surface

### A3. Record the stock environment (do this regardless, next U-Boot session)
`printenv` from the stock U-Boot prompt, saved to a file. We have never saved the original bootargs — we should have the reference on paper before any further deviation. No `saveenv`.

### A4. Verbosity bootargs
Add `earlyprintk ignore_loglevel loglevel=8` (one boot). If the console dies at the same point even with earlyprintk, the death is physical (clock/UART), not printk-level.

### A5. Modern kernel path (parallel track, high ceiling)
`p5` already contains `Linux-6.6.164-Bonanza` — someone built a modern kernel for this exact board. U-Boot's version check rejected it; that check is a hexpatch away (same technique the project already used for the touchscreen fix in `uImage_rdpatch.sh`). A 6.6 kernel brings: devtmpfs, netconsole, working initramfs handling, modern device tree — and possibly sidesteps the entire blocker. **This may be the simple base-reasoning change that makes everything else easy — evaluate it early, don't grind the old kernel first.**

### B. Hardware instrumentation (parallel, ~1 hour, independent of software theories)
- **B1: Direct CP2102→J5.** Wire the USB-serial adapter's TX/RX around the ESP32 silicon (jumper on the dev board or a plain dongle) + GND. Removes DTR resets and the ESP32 from the data path permanently. This is the single best hardware reliability upgrade available and it's 15 minutes of work.
- **B2: PSoC5LP passive scope/DMM on J5** (P3[6]/P3[7] SAR, never AUTO): capture the exact instant and voltage behavior of the console lines dying after IP-Config. Distinguishes "UART clock gated" (line idle-high, dead) from "board reset" (line glitches/low).
- **B3: LPC logic analyzer (SUMP/logican.elf) on J5** — timestamped capture of the console death moment.
- **B4 (context, not urgent): router client list** — identify what else shares the 10.0.0.0/24 segment; the ARP saga proved ambient devices can masquerade as the phone.

### C. eMMC backup without a Linux shell (fallback track)
Old U-Boot 2009.08 has no TFTP-put, but it can `mmc read` into RAM and dump via serial — slow but adequate for the small critical items:
- MBR/GPT, boot0/boot1 partitions (KB-sized — minutes over serial)
- Full partition backups (GB-sized) wait for the Linux shell (A-track) — don't serial-dump those.
This guarantees the "backup exists and is verified" goal can partially proceed even if the shell resists longer.

---

## 6. End-state options (user's choice once shell + backup + audit are in hand)

| Option | Description | Effort | Risk |
|---|---|---|---|
| **Stock + access** | Keep the stock system; add persistent access (telnetd/ssh drop-in, autostart script in a ramdisk patch) | Low | Low — device keeps all functions |
| **Stock + services** | Stock base + user's own services added to the rootfs after backup | Medium | Medium — depends on stock init structure |
| **Replacement root (NFS)** | Boot kernel with NFS-root from the PC — **zero eMMC writes**, full Debian userland, unlimited iteration | Medium | Low while NFS; eMMC only touched when user says so |
| **Replacement root (eMMC)** | Write a Debian/mainline rootfs to a spare partition or p5 | High | Higher — only after verified backup |
| **Modern kernel first (A5)** | Hexpatch U-Boot's version check, boot the 6.6 kernel with NFS-root | Medium | Possibly solves the blocker outright |

The roadmap deliberately does **not** pick one. A5 + NFS-root is the highest-leverage combination to *evaluate first* because it touches eMMC zero times and may dissolve the current blocker.

---

## 7. Hardware capability inventory (to be "realized" in the final build)

From boot logs and the bench documentation — each needs an audit entry once a shell exists:

- **SoC**: i.MX6 DualLite, FEC Ethernet (Davicom DM9161A PHY, 100/Full — working)
- **Display/touch**: ft5x06 touch active; egalax probe fails (harmless); backlight/touch = interactive GUI prerequisite
- **Audio**: sgtl5000 codec (probe OK, VDDD supply warning — check in audit)
- **WiFi/BT**: Broadcom (AMPAK module — source of the MAC confusion); `wlc_down` spam in stock logs; firmware/dead-beef state to audit
- **I2C GPIO expanders**: pca953x at 0x20/0x21/0x22 **failing to probe** — these likely drive the board's control signals (relays/LEDs/phone-line hooks?) — high-value audit target
- **eMMC**: p1 kernel (Linux-BSP10.15-CC2.1.12.9, built 2025-07-02), p5 (6.6.164-Bonanza, version-check rejected) — contents differ from project snapshot doc; record after backup
- **Watchdog**: imx2-wdt, nowayout behavior — audit
- **Bench instruments**: LPC1788 (UART2 J15-7/8 with 470Ω protection, logic analyzer, telnet console), PSoC5LP (DMM/scope on P3[6]/P3[7], UART P12[6]/P12[7] — not transparent to PC, use for measurement only)
- **ESP32 bridge**: passthrough serial; resets on port open (useful as a self-recovery mechanism, annoying otherwise)

---

## 8. Artifacts map

| Path | What |
|---|---|
| `bonanza_full_boot.py` | Staged boot driver (currently in kernel-only/`rdinit=/bin/sh` test config — restore ramdisk lines + `bootm 0x10900000 0x14000000` + `rdinit=/init` for ramdisk boots) |
| `dumping-ground-main/bonanza_hacks/ramroot/init` | v6 init (getty-first + httpd 8080 progress log + telnetd 23 + nc 4444 + watchdog pinger) |
| `dumping-ground-main/bonanza_hacks/uRamdisk.uimage` | v6, 1,394,752 B, sha256 in driver byte-check; deploy to **both** `/srv/tftp` (user-writable) and `/var/lib/tftpboot` (sudo) |
| `dumping-ground-main/bonanza_hacks/uImage_rdpatch.sh` | Stock kernel ramdisk patcher (extract/repack embedded initramfs, touchscreen hexpatch) |
| `dumping-ground-main/bonanza_hacks/cc_project.py` | `check` / `backup` / `audit` / `package` / `stage` / `flash-slot` (refuses to flash) |
| `dumping-ground-main/bonanza_hacks/PROJECT_TECHNICAL_LOG.md` | Historical project log |
| `/tmp/bonanza_full*.log`, `/tmp/netprobe.log`, `/tmp/netconsole.log` | Session logs |
| `/tmp/netprobe.py`, `/tmp/poke.py`, `/tmp/udplistener.py` | Probes |

**Standard operating procedure for a boot cycle:**
1. Driver config check (bootargs/CMDS lines 30–42)
2. `sudo cp .../uRamdisk.uimage /var/lib/tftpboot/` (when ramdisk changed)
3. Power-cycle → picocom → Space → `Bonanza U-Boot >` → quit picocom
4. `python3 bonanza_full_boot.py --at-prompt` (via `setsid nohup … &` — plain backgrounding dies with the shell)
5. Probe: netprobe/curl/nc; serial poke only after killing the driver (frees the port)
6. Everything logged under `/tmp`

---

## 9. Session-learned gotchas (each one cost real time)

- Backgrounded jobs die with the bash call — always `setsid nohup … < /dev/null &`
- `pkill -f` matches its own shell — use `pkill -f "name_[b]racket"` trick
- `sudo -n` fails here (password required) — sudo steps go to the user
- The TFTP dir U-Boot reads is `/var/lib/tftpboot`, not `/srv/tftp` — deploy to both
- ARP: phone eth0 MAC is locally-administered and can change per boot — re-check with `ip neigh` after each flash-kernel boot before trusting TCP readings
- `cc_project.py check` takes no host argument
- Serial probes must wait out the ESP32's 3s reset-on-open before drawing conclusions
