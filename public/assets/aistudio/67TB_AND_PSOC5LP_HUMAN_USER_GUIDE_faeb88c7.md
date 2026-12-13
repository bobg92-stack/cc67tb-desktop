# CaptionCall 67TB & CY8CKIT-050B PSoC 5LP — Plain-English User Guide

Welcome to your upgraded **CaptionCall 67TB ("Bonanza")** desktop workbench and **CY8CKIT-050B PSoC 5LP** universal hardware lab.

Everything on this phone now runs a full **Debian 13 (`Trixie` `armhf`)** desktop on Linux kernel **`6.12.121`**, keeping your **original factory firmware slot (`mmcblk1p3`) untouched** for safety.

This guide is written in plain English for everyday bench work — how to use the screen, buttons, dial, installed software, safety lockouts, and every way to connect your **PSoC 5LP**, **LPC1788 (`10.0.0.2`)**, **Wi-Spy 2.4x**, **RingNet C50 LoRa / Meshtastic**, **ESP32-D**, and **SIP phone**.

---

## 1. At a Glance: What You Have & Safety First

| Device | Role on Your Bench | Network / Address | Key Hardware Notes |
|---|---|---|---|
| **CaptionCall 67TB** | Main Touchscreen Workstation, MQTT Hub, SIP Phone, RF & MCU Workbench | Wi-Fi (Internet) + Ethernet **`10.0.0.3/24`** | i.MX6 DualLite @ `792 MHz`, `1 GB DDR3` + `384 MiB` `zram0`, `1024x600` touch LCD, `2.2G` / `3.5G` eMMC used (`66%`, `1.2G` free). User/Pass: **`bonanza` / `bonanza`**. |
| **Host Linux PC** | Build Machine, SSHFS Storage, Optional USB-to-TCP PSoC Bridge | Ethernet **`10.0.0.1/24`** | Shares `~/lpc1788_workspace` over SSHFS to `/home/bonanza/host_bench` and can bridge PC USB PSoC on **`10.0.0.1:5050`**. |
| **LPC1788 Board** | Embedded NuttX `13.1.1` Bench Controller + 42 SD Apps + `J22` USB Host | Ethernet **`10.0.0.2/24`** | Web dashboard `:80`, Telnet NSH `:23`, GDB RSP `:3333`, `J15` expansion header, `J22` USB host for PSoC / Wi-Spy. |
| **CY8CKIT-050B PSoC 5LP** | `v2.2` DMM, Scope, AWG, 16-ch LA, ROM/IC Tester, 6-Wire Auto-Probe | USB `04b4:f232`, I2C **`0x58`**, or TCP `5050` | `CY8C5868AXI-LP035` @ `60 MHz`, breadboard resistor harness (`4x 470Ω` + `2x 220Ω` + `GND`), `SW2` recovery button (`P6[1]`). |
| **RingNet C50 REV6-T** | Dual-Radio Sub-GHz (`SX1262`) + 2.4 GHz (`nRF52832`) + Meshtastic | Controlled via LPC1788 `J15` or PSoC SIO | US915 Meshtastic presets (`906.875 MHz`), live Sub-GHz & `2.4 GHz` spectrum sweeps, BLE scanner, local MQTT logging. |
| **MetaGeek Wi-Spy 2.4x** | Hardware 2.4 GHz USB RF Spectrum Analyzer | On LPC1788 `J22` or Host PC USB | `wispy.elf` on LPC1788 or `spectool_curses` / `spectool_net` on 67TB. |

### Five Non-Negotiable Hardware Safety Rules

1. **Power the 67TB ONLY from its `12 V` DC wall adapter (`J7`).**
   Never feed `3.3 V` or `5 V` from any USB-UART adapter, LPC1788 `J15-2`, or PSoC 5LP into any 67TB header (`J5`, `J9`, `I2C2`, or `UART4`). Connect **Ground (`GND`) + signal lines only**.
2. **There are NO populated USB ports on the 67TB board.**
   `J22` (Micro-USB), `J12` (microSD), and `J9` (JTAG) on the 67TB PCB are unpopulated pads. (The shrouded black part beside `S1` is telecom fuse `F1` — not USB.) Move files and bridge devices over **Wi-Fi or Ethernet (`10.0.0.3`)**, not USB thumb drives.
3. **Respect the `121.5 dB SPL` audio amp safety system.**
   Because CaptionCall phones are built with high-output hearing-assistance amplifiers, the system **always boots safely muted** (`Ext Spk` OFF, `Headphone Jack` OFF, `-20 dB` safe gain, Handset Hook Router **OFF** by default). Only enable audio or `--unlock-gain` when you actually intend to listen, and hold the **`Speaker` button (`>= 0.65 s`)** anytime to emergency-mute everything immediately.
4. **Never exceed the `3.3 V` logic limit if directly wiring PSoC 5LP to the 67TB.**
   The i.MX6 SoC uses **`3.3 V` I/O**. Before connecting any CY8CKIT-050B pins directly to 67TB `I2C2` (`/dev/i2c-1`) or `UART4` (`/dev/ttymxc3`), check CY8CKIT-050B jumpers **`J10` / `J11`** (`VDDD` / `VDDIO`) and set them to **`3.3 V` (NEVER `5 V`)**. Never plug PSoC **`P7` DB9 (`±12 V` RS-232)** into the 67TB, LPC1788, or RingNet C50.
5. **Never run PSoC `UniProbe AUTO` on the live 67TB, never touch PSoC `P0[2]`/`P0[4]`, and never power an ESP32-D from LPC1788 `J15-2`.**
   - `UniProbe AUTO` actively drives pull-ups/downs and clock/reset scans — use `SENSE`/`AUTO` on microcontrollers/targets only.
   - `P0[2]` and `P0[4]` on the CY8CKIT-050B hold the SAR ADC bypass capacitors — leave them open.
   - LPC1788 `J15-2` (`+3.3 V`) is limited to **`250 mA`**, while ESP32-D Wi-Fi calibration spikes draw **`350–500 mA`** — give an ESP32-D its own USB or `>= 500 mA` power supply sharing `GND`.

---

## 2. Using the CaptionCall 67TB Day-to-Day

### Touchscreen & On-Screen Keyboard
- **Single tap** acts as a left-click across all buttons, tabs, menus, and Desktop icons.
- **Tap any text box** and the **Onboard** on-screen keyboard pops up automatically (powered by AT-SPI focus tracking).
- Want to bring up or hide the keyboard manually? Tap **`Speaker`** once (short press), or tap the keyboard icon in the panel.

### Physical Keypad, Buttons & Rotary Dial Shortcuts
Every physical button and the side rotary knob work smoothly across the desktop:

| Control | Action | What It Does |
|---|---|---|
| **Turn Rotary Dial** | Turn left / right | System Volume Down / Up |
| **Hold `Caption` + Turn Dial** | Hold `Caption`, turn knob | Adjust LCD Screen Backlight (`0..13/19`, safely capped at `160/255` under factory `169/255` thermal ceiling) |
| **Hold `#` + Turn Dial** | Hold `#`, turn knob | Mouse Scroll Wheel (scroll web pages, PDFs, terminals, long logs) |
| **`Caption` Button** | **Short tap** | Open Applications Menu (**Whisker Menu**) |
| **`Caption` Button** | **Long press** (`>= 0.65 s`) | Open **Bonanza Hardware Control Center** |
| **`Speaker` Button** | **Short tap** | Show / Hide **On-Screen Keyboard (Onboard)** |
| **`Speaker` Button** | **Long press** (`>= 0.65 s`) | **Emergency Safe Audio Mute** (powers down Speaker & Headphone amps immediately) |
| **`0` – `9` Keypad** | Press | Types digits `0` – `9` |
| **`*` Key** | **Short tap** | `Enter` key |
| **`*` Key** | **Long press** (`>= 0.65 s`) | `Tab` key |
| **`#` Key** | **Short tap** | `Backspace` key |
| **USB Keyboard** *(not built-in)* | `Ctrl+Alt+T` / `PrtSc` | Open Terminal / Full-screen screenshot |

### Dual-Homed Networking (Wi-Fi for Internet + Ethernet for Bench)
- **Wi-Fi (`wlan0`):** Click the Network icon on the panel to join your home/lab Wi-Fi network. Wi-Fi handles **all Internet traffic** (web browsing, package updates, `yt-dlp`, `gpredict` TLE downloads, SIP VoIP).
- **Ethernet (`end0` — `bonanza-eth0`, `10.0.0.3/24`):** Configured with `never-default=true`, so plugging your Ethernet cable into the host PC / bench switch gives you instant gigabit-fast access to `10.0.0.1` (PC) and `10.0.0.2` (LPC1788) **without breaking Wi-Fi Internet routing**.
- **Remote Viewing / Typing from Your PC:**
  - Open **Bonanza Control Center -> System & Perf -> Enable VNC + noVNC** (off by default to save RAM), then open **`http://10.0.0.3:6080/vnc.html`** in a browser on your PC (`10.0.0.1`) — or connect any VNC viewer to `10.0.0.3:5900`.
  - SSH anytime from your PC: `ssh bonanza@10.0.0.3` (password: `bonanza`).

---

## 3. Your Built-In Control Dashboards

You have **three Desktop icons** ready on the main screen (and in the Applications Menu):

### A. Bonanza Bench Deck (`PSoC / RF / LoRa`) — 5 Tabs
Launch from Desktop icon **`Bonanza Bench Deck (PSoC / RF / LoRa)`** or Control Center (`PSTN & Bench` tab -> green **`Open Bench Deck`** button).

1. **Tab 1 — `PSoC 5LP Lab`:**
   - **Transport Selector:** Pick how the PSoC 5LP is currently attached (`Auto Probe`, `I2C2 (0x58)`, `UART4 (/dev/ttymxc3)`, `USB (/dev/ttyACM0)`, `TCP (Host 10.0.0.1:5050)`, or `Via LPC1788 (10.0.0.2)`).
   - **Quick Controls:** `Ping`, `SysInfo`, `Caps`, write custom 2-line messages onto the CY8CKIT-050B `16x2` LCD, and toggle onboard `LED3`/`LED4`.
   - **Universal Auto-Probe & Bench Instruments:** One-tap buttons for `UniProbe SENSE`, `UniProbe AUTO`, `UniProbe MAP`, `UniProbe RESET`, SIO voltage modes (`SIO 5V-Tol`, `SIO 1.8V`, `SIO LVTTL`, `P3 VDDD`), `DMM P0.6 (V)`, `DMM Ohm`, `I2C Scan`, `1-Wire Scan`, `Component ID`, `DIP IC Auto`, `JTAGulator SWD`, and `LCR Bode Sweep`.
   - **USB Personality Switcher:** Switch PSoC USB between `RPC`, `SERPROG`, `BITBANG`, `SUMP` (PulseView 16-ch Logic Analyzer), and `BUSPIRATE` — includes a confirmation popup reminding you to hold **`SW2`** for 1 s to return to `RPC`.

2. **Tab 2 — `LPC1788 Console`:**
   - Live **`10.0.0.2` Online Status** indicator (with optional switch to mirror online status to the phone's front **`green_caption_led`**).
   - Quick buttons to open **LPC1788 Web Dashboard (`http://10.0.0.2`)**, grab a live LCD screenshot (**`/screen.bmp`** -> opens in `feh`), launch interactive **NSH Telnet (`10.0.0.2:23`)**, or view the **`gdb-multiarch` `:3333`** attach command.
   - Safe **NSH Command Runner** (checks NuttX's 78-character line limit for you) with 1-tap `ps`, `free`, `ringtool.elf caps`, `ringtool.elf radio info`, and `ringtool.elf j15reset` (`SYS_INFO` / unhalt PSoC USB).

3. **Tab 3 — `RF Spectrum`:**
   - Live dark-themed **Cairo RF Spectrum Chart with Yellow Peak-Hold Curve** polling RingNet C50 over `10.0.0.2`:
     - **`Sweep 902–928 MHz (SX1262)`** (`ringtool.elf radio spec`)
     - **`Sweep 2.4 GHz (nRF52)`** (`ringtool.elf radio 24g`)
     - Optional **Auto-Refresh (2.5 s)** toggle.
   - Quick launchers for **`spectool_curses`** (MetaGeek Wi-Spy), **`linssid`** (Wi-Fi channel map), **`wavemon`** (Wi-Fi monitor), **`gpredict`** (satellite tracking), and **`tshark`** (live packet capture).

4. **Tab 4 — `LoRa & MQTT`:**
   - **Meshtastic / RingNet C50 Controls:** Switch US915 presets (**`LongFast`**, **`MedFast`**, **`ShortFast`**), turn **`Repeater ON/OFF`**, **`Fetch Mesh Log`**, run active **`BLE Scan`**.
   - **Built-in Mosquitto MQTT Broker (`10.0.0.3:1883`):** Subscribes to **`bonanza/mesh/#`**, saves every message into **`~/bench_mesh.db` (SQLite3)**, and briefly flashes the phone's front **`blue_caption_led`** whenever an MQTT message arrives!
   - **ESP32-D Helpers:** Launch `gtkterm` serial monitor or run `esptool chip_id`.

5. **Tab 5 — `Phone & Apps`:**
   - **Handset Hook Router Toggle (`OFF` by default):** Safely turn on/off `bonanza-hook-watch` so picking up the physical handset activates safe `-20 dB` handset audio and hanging up mutes it.
   - **Telephony & Audio DSP Launchers:** `baresip` SIP Phone, **DTMF / POCSAG / AFSK1200 Decoder** (`arecord | multimon-ng`), **`direwolf`** APRS TNC, **`cava`** live audio spectrum visualizer, **`audacious`** music player.
   - **Host PC Workspace Mount (`sshfs`):** 1-tap mount/unmount of Host PC `/home/bg9211014/lpc1788_workspace` right onto **`/home/bonanza/host_bench`**.
   - **Workbench Tools Grid:** `remmina`, `gtkterm`, `pulseview`, `xournalpp`, `geany`, `zathura`, Control Center, and this User Guide.

### B. Bonanza Hardware Control Center — 4 Tabs
Press **`Caption` long press (`>= 0.65 s`)** anywhere to open it!
- **`System & Perf`:** Live i.MX6 SoC temperature, CPU clock/governor (`ondemand`/`performance`/`powersave`), VNC + noVNC server switch (`6080`), quick restart/reboot.
- **`Display & LEDs`:** LCD brightness slider (locked safely at `<= 13/19` unless thermal warnings are accepted), individual controls for all **8 board LEDs** (`keypad_backlight_led`, `blue/green/red_caption_led`, `warning_led`, `speaker_blue/red/green`), and auxiliary PWM channels `1..3`.
- **`Audio & Safety`:** Explicit safe routing (`Safe Mute`, `Handset`, `Speakerphone`, `Neckloop T-Coil`, `PSTN DAA`, `BT SCO`) with an explicit safety switch before unlocking full gain (`121.5 dB SPL` capable).
- **`PSTN & Bench`:** Live DAA line sensors (`hook_switch`, `line_in_use`, `dead_line`, `ring_detect`, `polarity`), timed `30 s` PSTN line seize + instant `Release ON-HOOK`, **`Open Bench Deck`**, **`Open User Guide`**, plus Terminal, Serial, Wi-Fi, Bluetooth, and System Monitor buttons.

---

## 4. Directory of Every Installed Application (Tiers 1–5)

All 5 tiers fit comfortably in **`2.2 GB` (`66%` disk used, `1.2 GB` free)** with zero bloat:

### Bench, Touch Notes, Docs & File Tools (Tier 1)
- **`zathura` + `zathura-pdf-poppler`:** Fast keyboard/touch PDF viewer for datasheets and schematics.
- **`xournalpp`:** Touch handwriting notepad & PDF annotator — great for sketching circuit hookups on screen.
- **`geany`:** Fast lightweight IDE/editor for C, Python, and shell scripts.
- **`mc` (Midnight Commander) & `ncdu`:** Dual-pane file manager (`mc`) and visual disk-space finder (`ncdu`).
- **`git`, `sqlite3`, `jq`, `rsync`, `mousepad`, `feh`, `ristretto`, `galculator`, `engrampa`:** Version control, database browser, JSON processor, fast file sync, text editor, image viewer (`feh` used by LPC screen capture), calculator, archive manager.

### Remote Desktop, Serial & Host Link (Tier 1 + Utilities)
- **`sshfs` (`bonanza-host-mount`):** Mount Host PC's `lpc1788_workspace` directly as a local folder (`/home/bonanza/host_bench`).
- **`remmina` & `tigervnc-viewer` (`vncviewer`):** Connect from the 67TB screen to your PC or Raspberry Pi desktops (VNC / RDP / SSH).
- **`gtkterm`, `picocom`, `minicom`, `screen`, `socat`, `telnet`, `nc` (`netcat-openbsd`):** Graphical (`gtkterm`) and terminal serial monitors, socket bridges, Telnet (for `10.0.0.2:23`), and netcat.

### Network & Wi-Fi Diagnostics (Tier 1)
- **`linssid`:** Graphical Wi-Fi 2.4 GHz & 5 GHz channel congestion plotter.
- **`wavemon`:** Live signal/noise/bitrate terminal monitor for `wlan0`.
- **`nmap`, `arp-scan`, `iperf3`, `mtr-tiny`, `tcpdump`, `tshark`:** Device discovery, network speed tests, packet capture/inspection.

### Microcontroller Flashers, Logic Analyzers & Debuggers (Tiers 2–3)
- **`esptool`:** Flash and inspect **ESP32 / ESP32-D / ESP8266** firmware (`esptool chip_id`).
- **`openocd` & `gdb-multiarch`:** Full ARM Cortex-M / JTAG / SWD debugging (`gdb-multiarch` connects cleanly to LPC1788 `gdbstub.elf` on `10.0.0.2:3333`!).
- **`avrdude` & `stm32flash`:** Program AVR (ATmega/ATtiny) and STM32 (`UART` bootloader) chips.
- **`pulseview` & `sigrok-cli`:** Full graphical **sigrok logic analyzer & protocol decoder** (`I2C`, `SPI`, `UART`, `1-Wire`, `SWD`, etc.) — pairs with PSoC 5LP **`SUMP`** mode (`16` channels on `P4[0..7]` & `P5[0..7]`) or external USB logic analyzers!

### RF, Spectrum, LoRa & MQTT Telemetry (Tier 4)
- **`mosquitto` & `mosquitto-clients` & `python3-paho-mqtt`:** Always-on local MQTT broker listening on **`0.0.0.0:1883`** (accessible at `10.0.0.3:1883` over bench Ethernet and Wi-Fi!).
- **`spectools` (`spectool_curses`, `spectool_net`, `spectool_raw`):** MetaGeek **Wi-Spy** spectrum tools (including network spectrum streaming over `spectool_net`).
- **`rtl-sdr` (`rtl_sdr`), `aircrack-ng`, `gpredict`:** SDR capture tools, wireless auditing suite, and real-time orbital satellite tracker.

### SIP Telephony, Packet Radio & Media (Tier 5)
- **`baresip` (+ `baresip-gtk` plugin `/usr/lib/baresip/modules/gtk.so`):** Lightweight SIP VoIP phone tailored for the 67TB handset/speaker hardware.
- **`multimon-ng`:** Real-time audio decoder for **DTMF touch-tones**, **POCSAG pagers**, and **AFSK1200** packet signals straight from the phone mic / handset / line-in (`arecord`).
- **`direwolf`:** Full software **APRS** / AX.25 packet radio TNC & digipeater/iGate.
- **`audacious`, `cava`, `mpv`, `yt-dlp`, `ffmpeg`, `sox`:** Audio player, real-time terminal spectrum bar visualizer (`cava`), hardware-friendly media playback, and audio processing.

---

## 5. Complete CY8CKIT-050B PSoC 5LP `v2.2` Guide

Your **CY8CKIT-050B** (`CY8C5868AXI-LP035`, `60 MHz`) runs firmware **`psoc5lp_coproc v2.2`**, combining a test bench and the **6-Wire Universal Auto-Connecting Probe**.

### A. Building the Universal Probe Resistor Harness (Center Breadboard)
Using inline current-limiting resistors across the CY8CKIT-050B's built-in center breadboard (`RP1`–`RP7` header area) protects both your PSoC and whatever unknown board you clip onto:

- **Parts Required:**
  - **`4× 470 Ω`** resistors — color bands: **Yellow – Violet – Brown – Gold**
  - **`2× 220 Ω`** resistors — color bands: **Red – Red – Brown – Gold**
  - **`1×` Direct Ground (`GND`) jumper** — solid wire straight from **`VSSD`** to your target `GND` (**no resistor** on ground!).

- **How to Wire It on the Center Breadboard:**
  1. Push 6 jumpers from your chosen PSoC Port pins (either **Primary SIO** or **Alternate P3** below) into 6 separate rows on one side of the center breadboard gap.
  2. Bridge each row across the center gap using your **`4× 470 Ω`** and **`2× 220 Ω`** resistors (`W0..W3` get `470 Ω`, `W4..W5` get `220 Ω` — `220 Ω` gives slightly stiffer drive for lines like `nRST` or `UART`, while all 6 remain auto-swappable by `UniProbe`!).
  3. Plug your 6 flying female/clip target leads **`W0..W5`** into the far side of those 6 resistors.
  4. Plug your dedicated black **`GND`** lead straight from `P9 VSSD` / `P6 VSSD` to the target's `GND`.

### B. Choosing the Port: Primary SIO vs Alternate ADC (`P3`)

| Port Choice | CLI / GUI Setting | Physical PSoC Pins (`W0..W5`) | Key Capability & When to Use |
|---|---|---|---|
| **Primary SIO Port** *(Recommended)* | `--bus sio` *(Default)* | `W0 = P12[4]`<br>`W1 = P12[5]`<br>`W2 = P12[6]`<br>`W3 = P12[7]`<br>`W4 = P12[2]`<br>`W5 = P12[3]` | Supports programmable **SIO logic levels** (`1.8 V`, `LVTTL 3.3 V`, `5.5 V`-tolerant hot-plugging) AND **leaves `P12[0..1]` free for I2C `0x58`**. Best for almost all `1.8 V–5.5 V` ARM/ESP/nRF targets. |
| **Alternate ADC Port** | `--bus p3` | `W0..W5 = P3[0..5]` | Uses direct SAR1 ADC channels on every wire for **exact millivolt pull-up/down readings** (`SENSE`), or `5 V` `VDDD` logic (`AVR` / legacy `5 V` parts when CY8CKIT-050B runs at `5 V`). |

### C. Running `UniProbe SENSE` vs `UniProbe AUTO`
1. **Always connect `GND` first**, then attach `W0..W5` to the target debug/serial pins (`SWDIO`, `SWCLK`, `TX`, `RX`, `SDA`, `SCL`, `VTREF`, `nRST` — any wire to any pin!).
2. Run **`UniProbe SENSE`** first (`psoc-cli uniprobe-sense`). This is **passive** — it prints what voltage/pull-up/pull-down state it sees on each wire `W0..W5`.
3. On a **disconnected microcontroller/radio target** (NEVER on the live 67TB!), run **`UniProbe AUTO`** (`psoc-cli uniprobe-auto`).
   - It locks any detected `GND` / `VTREF` wires safely in High-Z (`g_pbus_prot_mask`) so it never shorts power rails.
   - It searches permutations across **9 protocols** (**ARM SWD**, **SWDv2 / RP2040**, **JTAG**, **I²C**, **SiLabs C2**, **STM8 SWIM**, **AVR UPDI**, and **UART**), sets the dynamic internal crossbar (`g_pbus_map[6]`), and displays the discovered pins right in Bench Deck AND on the CY8CKIT-050B **`16×2` character LCD**!

### D. Other CY8CKIT-050B Pins & Quick Reference
- **Keep-Out Warning:** **NEVER connect anything to `P0[2]` or `P0[4]`** (external SAR ADC bypass capacitors on the CY8CKIT-050B).
- **20-bit DelSig DMM:** `P0[6]` (`+`), `P0[7]` (`-`), `P6[5]` (onboard potentiometer).
- **Dual-SAR Oscilloscope (`781.5 kS/s`, `4096` samples):** `P3[6]` (CH1), `P3[7]` (CH2).
- **50 kHz Signal Generator (AWG) & IDAC:** `P0[1]` (AWG1), `P0[0]` (AWG2), `P0[5]` (IDAC0).
- **3-Pin Component Identifier (Transistors / MOSFETs / Diodes / LEDs / R / C):** `TP1 = P3[6]`, `TP2 = P3[7]`, `TP3 = P0[6]`.
- **16-Channel SUMP Logic Analyzer (PulseView) & Parallel ROM/IC Tester:** `P4[0..7]` (`D0..7` / `LA0..7`), `P5[0..7]` (`A0..7` / `LA8..15`), plus `P3[0..7]`, `P1[4..5]`, `P6[0,6]` for ROM addresses `A8..A19`.
- **RS-232 DB9 `P7` Warning:** `P7` outputs **`±12 V` RS-232 levels** — keep it away from `3.3 V` boards (67TB, LPC1788, RingNet C50, ESP32-D).
- **Onboard Controls:** `SW2` (`P6[1]`, hold 1 s -> return USB to `RPC`), `SW3` (`P15[5]`), `LED3` (`P6[2]`), `LED4` (`P6[3]`).

### E. USB Personality Switching & The "SW2 1-Second Rescue"
Because the CY8CKIT-050B **`J2`** Micro-USB port can become a **Serprog flasher**, **OpenOCD JTAG/SWD bitbang adapter**, **SUMP Logic Analyzer (for PulseView)**, or **Bus Pirate**, switching away from default **`RPC`** mode makes `psoc-cli` and LPC1788 `/dev/ttyACM0` disappear temporarily until you switch back.

**To bring `RPC` back anytime:**
Hold down physical button **`SW2`** on the CY8CKIT-050B for **1 full second** (or send `'Q'` in `bitbang` mode). It snaps cleanly back into **`RPC`** mode!

---

## 6. All 4 Ways to Link PSoC 5LP <-> CaptionCall 67TB (Safest First)

Pick the connection method that matches your desk setup right now:

### Method A (Easiest & Safest Daily Setup): Host PC USB -> Ethernet TCP (`10.0.0.1:5050`)
Zero extra wires near the 67TB motherboard and full RPC speed (`psoc-cli` handles `auto`, `lcd`, `dmm`, `awg`, `uniprobe`, `ic-auto`, `lcr`, everything!).
1. Plug CY8CKIT-050B **`J2`** Micro-USB into your Host PC (`/dev/ttyACM0`).
2. On your Host PC, run:
   ```bash
   /home/bg9211014/lpc1788_workspace/psoc5lp_coproc/share_psoc_to_67tb.sh
   ```
   *(Leave that terminal open — it bridges `/dev/ttyACM0` to `tcp://10.0.0.1:5050` for the 67TB.)*
3. On the 67TB, open **Bonanza Bench Deck -> PSoC 5LP Lab**, choose **`TCP (Host 10.0.0.1:5050)`** (or **`Auto Probe`**), and tap **`Ping`** or **`SysInfo`**.

### Method B (RF & RingNet Bench Setup): LPC1788 `J22` USB Host -> Bench Ethernet (`10.0.0.2`)
Use this when your CY8CKIT-050B is plugged into LPC1788 **`J22`** alongside your Wi-Spy 2.4x.
1. Keep CY8CKIT-050B `J2` plugged into LPC1788 `J22` (`/dev/ttyACM0` on NuttX, ensure temporary `J15 -> J3` SWD wires are removed!).
2. On LPC1788 (`10.0.0.2`), make sure **`httpd.elf -d`** (WEB DASH) is running (`launcher.elf` shows **`WEB`** badge).
3. On the 67TB **Bench Deck -> PSoC 5LP Lab**, select **`Via LPC1788 (10.0.0.2)`** (`Ping`/`Caps` & `UniProbe SENSE`/`AUTO` run right through LPC1788 `ringtool.elf`), OR open **RF Spectrum / LoRa & MQTT** tabs to control RingNet C50 and Wi-Spy directly!

### Method C (Standalone Direct Wire — Check `3.3 V` First!): 67TB `I2C2` (`/dev/i2c-1`) <-> PSoC `P12[0..1]` (`0x58`)
For running the 67TB + PSoC 5LP **without a PC or LPC1788**:
1. **MANDATORY VOLTAGE CHECK:** Verify CY8CKIT-050B **`J10` / `J11`** jumpers select **`3.3 V`** (`VDDD` = `3.3 V`). Never connect at `5 V`!
2. Power the CY8CKIT-050B separately via USB power or a `3.3 V`/barrel supply — do NOT bridge VCC power rails to the 67TB.
3. Wire ONLY these 3 lines (`P12[0]`/`P12[1]` are dedicated fixed I2C slave `0x58` and remain free even while Primary SIO UniProbe uses `P12[2..7]`!):
   - `PSoC VSSD` <-> `67TB GND`
   - `PSoC P12[0]` (`SCL`) <-> `67TB I2C2 SCL` (`MX6QDL_PAD_KEY_COL3__I2C2_SCL`)
   - `PSoC P12[1]` (`SDA`) <-> `67TB I2C2 SDA` (`MX6QDL_PAD_KEY_ROW3__I2C2_SDA`)
   *(Important: **Do NOT** use `/dev/i2c-0` — that bus drives the 67TB audio codec `0x0a` and touchscreen `0x38`. Always use **`/dev/i2c-1`** / `I2C2`!)*
4. In **Bench Deck -> PSoC 5LP Lab**, choose **`I2C2 (0x58)`** (or CLI: `psoc-cli -t i2c -p 1 ping`).

### Method D (Standalone Direct UART4 — Check `3.3 V` First!): 67TB `UART4` (`/dev/ttymxc3`)
Like Method C, verify **`VDDD = 3.3 V`** first, wire `GND` + `3.3 V` UART `TX`/`RX` to `/dev/ttymxc3` (`&uart4` on `CSI0_DAT12/13`), keep `/dev/ttymxc1` (`J5`) reserved for the Linux boot/U-Boot console, and choose **`UART4 (/dev/ttymxc3)`** in Bench Deck (`psoc-cli -t serial -p /dev/ttymxc3`). *(Note: `psoc5lp_coproc` binary RPC listens primarily on USB CDC `J2` and I2C0 `0x58`; use **Method A, B, or C** whenever you want full binary RPC!)*

---

## 7. Quick Recipes for Your Integrated Bench

### Recipe 1: Run a Live RF Sweep & Send Meshtastic <-> MQTT
1. Make sure your LPC1788 (`10.0.0.2`) has `httpd.elf -d` running and your RingNet C50 is docked on `J15` (no battery in RingNet, `TX <= +14 dBm` if powered from `J15-2`) or bridged via PSoC SIO.
2. Open **Bonanza Bench Deck** on 67TB:
   - Go to **`RF Spectrum`** -> tap **`Sweep 902–928 MHz (SX1262)`** or **`Sweep 2.4 GHz (nRF52)`**, flip **`Auto (2.5s)`** ON to watch live noise floor + yellow Peak Hold!
   - Go to **`LoRa & MQTT`** -> notice **`MQTT: connected (10.0.0.3:1883)`**. Type a message, tap **`Send Meshtastic`** (transmits OTA via `ringtool.elf` AND publishes to `bonanza/mesh/tx`, logging into `~/bench_mesh.db` and blinking `blue_caption_led`), or tap **`Preset: LongFast`** / **`Repeater ON`**.

### Recipe 2: Capture a 16-Channel Logic Trace on PSoC 5LP with PulseView
1. Connect your target board's `GND` to PSoC `VSSD` and up to 16 signal probes to **`P4[0..7]`** (`LA0..7`) and **`P5[0..7]`** (`LA8..15`) (at `3.3 V` logic when `VDDD = 3.3 V`).
2. In **Bench Deck -> PSoC 5LP Lab**, tap **`SUMP`** -> confirm the dialog -> PSoC switches USB into SUMP 16-channel mode.
3. Open **PulseView** (from `Phone & Apps -> Logic Analyzer` or Menu) on the device attached to USB (or `sigrok-cli -d ols:conn=...` on the attached host) to capture & decode I2C/SPI/UART waveforms.
4. When done, **hold `SW2` (`P6[1]`) on the CY8CKIT-050B for 1 second** to return PSoC USB to normal `RPC` mode.

### Recipe 3: Use the 67TB Physical Handset for VoIP Calls (Safely!)
1. Connect 67TB Wi-Fi, and open **`/home/bonanza/.baresip/`** (`geany` or terminal) to add your SIP account URI (`<sip:user@server>;auth_pass=...`).
2. In **Bench Deck -> Phone & Apps**, tap **`Enable Handset Hook Router`** (`bonanza-hook-watch start`).
   - Lifting the handset now switches audio cleanly to the handset at safe `-20 dB` volume.
   - Setting the handset back down immediately mutes both amps again!
3. Tap **`SIP Phone (baresip)`** to place or answer VoIP calls.
4. Want to disable the hook router before putting the phone away? Tap **`Enable Handset Hook Router`** again so status reads **`stopped (safe mute default)`**.

### Recipe 4: Access Host PC Build Files Directly From 67TB
1. In **Bench Deck -> Phone & Apps**, tap **`Mount Host PC (sshfs)`** (or run `/usr/local/bin/bonanza-host-mount mount`).
2. Enter your Host PC login password if prompted the first time (no root needed on host!).
3. Open **Thunar**, **`mc`**, **`geany`**, or **`zathura`** and browse **`/home/bonanza/host_bench`** — that is your PC's live `/home/bg9211014/lpc1788_workspace`!

---

## 8. Plain-English Command-Line Cheat Sheet

Open Terminal anytime (`Caption -> Accessories -> Terminal Emulator`, or tap **`Terminal (XFCE)`** in Control Center):

### 67TB Hardware Safety & Control (`bonanza-hw`)
```bash
bonanza-hw status                    # Temps, CPU speed, network MACs, LEDs, PSTN sensors, audio, zram
sudo bonanza-hw audio mute           # Immediately mute Speaker & Handset/Headphone amps
sudo bonanza-hw audio handset        # Route audio to handset at safe -20 dB default
sudo bonanza-hw audio speaker        # Route audio to speakerphone (keep ears clear!)
sudo bonanza-hw led blue_caption_led 1   # Turn front blue Caption LED ON (0 = OFF)
sudo bonanza-hw backlight 13 --index     # Set safe max LCD brightness (160/255)
sudo bonanza-hw pstn status          # Read PSTN DAA sensors (ring, polarity, line-in-use)
sudo bonanza-hw pstn seize --timeout 10  # Safely seize PSTN line for 10s, then auto-release
sudo bonanza-hw pstn release         # Force PSTN line ON-HOOK immediately
bonanza-hw bench                     # Ping 10.0.0.1 (Host PC) and 10.0.0.2 (LPC1788)
```

### PSoC 5LP Multi-Transport CLI (`psoc-cli`)
```bash
psoc-cli --selftest                  # Verify CRC-16, frame parser, SWD & scaling math locally
psoc-cli ping                        # Auto-detect (I2C2 -> USB ACM -> TCP 10.0.0.1:5050 -> UART4)
psoc-cli -t tcp -p 10.0.0.1:5050 info    # Talk to PC-attached PSoC via share_psoc_to_67tb.sh
psoc-cli -t i2c -p 1 info            # Talk over direct 3.3 V I2C2 (/dev/i2c-1, addr 0x58)
psoc-cli lcd "HELLO 67TB" "READY"    # Print 2 lines onto PSoC 16x2 LCD
psoc-cli led 3                       # Turn on both PSoC LED3 & LED4 (0 = off)
psoc-cli dmm p06                     # Read 20-bit DelSig voltmeter on P0[6]
psoc-cli dmm ohm                     # Measure resistance
psoc-cli awg sin 1000 500            # Output 1 kHz, 500 mV sine wave on P0[1] (AWG1)
psoc-cli awg off                     # Stop AWG output
psoc-cli uniprobe-sense --bus sio    # Passive 6-wire pull-up/down & voltage classification
psoc-cli uniprobe-auto --bus sio     # Auto-discover SWD/JTAG/I2C/C2/SWIM/UPDI/UART on target!
psoc-cli uniprobe-map                # Print active 6-wire crossbar mapping
psoc-cli bus-io sio5v                # Set SIO port for 5.5 V-tolerant / 3.3 V targets (or sio1v8 / siolvttl)
psoc-cli jtagulator swd              # Run JTAGulator SWD scan
psoc-cli usb-mode sump               # Switch PSoC USB to PulseView SUMP (Hold SW2 1s to revert!)
```

### MQTT, Host Mount & Handset Router
```bash
bonanza-host-mount mount             # Mount Host PC workspace on /home/bonanza/host_bench
bonanza-host-mount unmount           # Unmount cleanly
bonanza-hook-watch start|stop|status # Opt-in handset hook-switch audio router (default: stopped)
mosquitto_sub -h 10.0.0.3 -t 'bonanza/#' -v        # Watch all local MQTT telemetry messages
mosquitto_pub -h 10.0.0.3 -t 'bonanza/mesh/test' -m 'hi'   # Publish test message & blink blue LED
```

### Host PC Bridge Script (Run on Host PC `10.0.0.1`)
```bash
/home/bg9211014/lpc1788_workspace/psoc5lp_coproc/share_psoc_to_67tb.sh
# Bridges PC /dev/ttyACM0 (115200 8N1) <-> tcp://10.0.0.1:5050 so 67TB controls the PSoC wirelessly/over LAN!
```

---

## 9. Quick Troubleshooting & Factory Fallback

- **"PSoC USB / `/dev/ttyACM0` vanished after switching to SUMP / Bitbang / Serprog!"**
  Hold button **`SW2`** (`P6[1]`) on the CY8CKIT-050B for **1 full second**. Firmware returns USB immediately to `RPC` mode (`/dev/ttyACM0`). If it was halted by an external SWD tool on LPC1788 `J15`, run `ringtool.elf j15reset`.
- **"Plugging the Ethernet cable broke Wi-Fi Internet!"**
  Verify `ip route` does **not** list `default via 10.0.0.1`. `bonanza-eth0` has `never-default=true`; if manually edited earlier, run `sudo nmcli con mod bonanza-eth0 ipv4.never-default yes -ipv4.gateway "" && sudo nmcli con up bonanza-eth0`.
- **"No audio comes out of speaker or handset!"**
  This is intentional boot safety! Use **Control Center -> Audio & Safety** or `sudo bonanza-hw audio handset` / `speaker`. Remember to mute again (`Speaker` long-press or `sudo bonanza-hw audio mute`) when finished.
- **"On-screen keyboard isn't popping up in an app!"**
  Tap **`Speaker`** once (short tap) to force Onboard open/closed anytime — works in every app, including `xterm`/`gtkterm`.
- **"`10.0.0.2` (LPC1788) says offline / timeout in Bench Deck!"**
  Check Ethernet link LED on the LPC1788 OEM Base Board, ensure `httpd.elf -d` is launched on the LPC1788 touchscreen (`WEB` badge shown in `launcher.elf`), and run `bonanza-hw bench`.
- **Reverting to Factory Phone OS (Guaranteed Safe):**
  Original factory U-Boot (`mmcblk1p1`), U-Boot env (`mmcblk1p2`), and factory Slot 1 (`mmcblk1p3`, `Linux-BSP10.15-CC2.1.12.9`) were **never erased or modified**, and full SHA-256-verified dumps (`mmcblk0boot0.bin`, `mmcblk0boot1.bin`, `mmcblk0p1..p6`) are safely stored on the Host PC at `/home/bg9211014/captioncall_backups/`.

---

## 10. Wideband SDR & Multi-Radio RF Bench Hub (`500 kHz – 1.7 GHz` + `2.4 GHz`)

Beyond the RingNet C50 (`906.875 MHz` / `2.4 GHz`), your Host PC (`10.0.0.1`) runs the **Bonanza Wideband RF & SDR Hub**, streaming spectrum, waterfall displays, `rtl_tcp` IQ data, and demodulated audio directly to the CaptionCall 67TB (`10.0.0.3`). See **`WIDEBAND_RF_AND_SDR_BENCH_PLAN.md`** for full enclosure wiring, antenna upgrade steps, and Phase 2/3 hardware expansion.

### Starting the SDR Hub on Host PC (`10.0.0.1`)
```bash
/home/bg9211014/lpc1788_workspace/rf_bench/start_rf_bench.sh
# Automatically uses a plugged-in RTL-SDR (V4 HF down to 500 kHz / V3 direct sampling)
# or falls back gracefully to synthetic multi-band IQ (--demo) when no dongle is connected.
# Optional flags: --with-psoc (also starts :5050 bridge)  --with-spectool
```

### Viewing & Decoding from the CaptionCall 67TB (`10.0.0.3`)
1. **Graphical Bench Deck (`RF Spectrum` Tab):**
   - Pick any preset (`LoRa 906.875 MHz`, `HF / SWL 7.20 MHz`, `FM 98.1 MHz`, `Airband 121.5 MHz`, `APRS 144.39 MHz`, `POCSAG 152.48 MHz`, `NOAA WX 162.55 MHz`, `ISM 433.92 MHz`, `ADS-B 1090 MHz`) and tap **`Sweep Wideband SDR`** (or set **`Auto: Wideband SDR`**).
   - Tap **`Web Waterfall (:8090)`** to open the real-time Canvas waterfall UI (`http://10.0.0.1:8090/`) in the browser.
   - Tap **`SDR->POCSAG/DTMF`** or **`SDR->APRS`** to feed live demodulated SDR audio directly into `multimon-ng` or `direwolf`.
2. **Command-Line Client (`bonanza-sdr-client`):**
```bash
bonanza-sdr-client status                    # Show SDR hub state, freq & rtl_tcp port
bonanza-sdr-client presets                   # List all 9 wideband presets
bonanza-sdr-client tune noaa_wx              # Tune hub to 162.55 MHz NBFM (or pass MHz)
bonanza-sdr-client sweep --preset lora_915   # Print peak MHz/dBm + ASCII spectrum bar
bonanza-sdr-client rtl-tcp-check             # Verify 10.0.0.1:1234 RTL0 IQ stream
bonanza-sdr-client decode-pocsag             # Decode POCSAG / FLEX / DTMF / AFSK1200
bonanza-sdr-client decode-aprs               # Decode 144.39 MHz APRS via direwolf
bonanza-sdr-client listen --preset fm_bcast --audio   # Play audio ONLY after unmuting safely!
```

### RF Hardware Safety Reminders
- **Powered JFET Telescopic Whip = Strictly RX-Only (`500 kHz – 30 MHz` HF):** Never transmit (`SX1262`, Wi-Fi, or ESP32) into the powered JFET whip.
- **RingNet C50 `850–1950 MHz` Security-Console Antenna Mod:** Keep stripped coax leads `<= 2–3 mm`, solder center conductor to coil feed pad and coax braid cleanly to the bottom rim of the `SX1262` shield can, and strain-relieve before moving the coax.

