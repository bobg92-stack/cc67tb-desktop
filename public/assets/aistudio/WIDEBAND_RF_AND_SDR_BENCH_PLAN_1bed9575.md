# Wideband RF, Multi-Radio SDR & Enclosure Integration Plan

**Target System:** Integrated Bench Workbench (`LPC1788 10.0.0.2` + `CY8CKIT-050B PSoC 5LP` + `RingNet C50 REV6-T` + Optional `ESP32-D` + `Host PC 10.0.0.1` + `CaptionCall 67TB 10.0.0.3`)  
**Goal:** Move beyond a single-purpose `906.875 MHz` RingNet C50 radio into a clean single-enclosure MCU/probe station paired with a full-spectrum **`500 kHz – 1.7 GHz` + `2.4 GHz`** software-defined radio (SDR) and telemetry bench controlled from the **CaptionCall 67TB touchscreen** and **Host PC**.

---

## 1. End-State System Architecture

```text
  +--------------------------------------------------------------------------+
  |               SINGLE BENCH ENCLOSURE (MCU + RF + PROBE BOX)              |
  |                                                                          |
  |  [ External 5V 3A Wall Supply ] ---> LPC1788 J24 / J23 (+5V split)       |
  |                                        |                                 |
  |    J22 USB-A (Free outside: Wi-Spy) <--+-- LPC1788 OEM (10.0.0.2)        |
  |                                        |     |                           |
  |    RingNet C50 REV6-T <== SWD (J15-1,6,11->CN1)                           |
  |     +- SX1262 (906.875 MHz LoRa) -> Security-Console 850-1950 MHz Ant    |
  |     +- nRF52832 (2.4 GHz BLE/Mesh)                                       |
  |                                        |                                 |
  |    CY8CKIT-050B PSoC 5LP <== Internal Port D (Pins 34,33,37->J15-9,10,1; |
  |     |  (J10/J11 = 3.3V!)       Pin 38/40 <- J23 +5V/GND)                 |
  |     +-- External Port E (P1) w/ 4x 470R on J23/J20/J17/J13 -> Outside!   |
  |     +-- J2 USB-B (Free outside -> Host PC 10.0.0.1 USB)                  |
  |                                                                          |
  |    Optional ESP32-D <== UART2 (J15-7/8) + Separate >=500mA 5V Rail       |
  |     +-- Phase 3 Smart RF Hub (HMC241 + PE4302 + AD8317) + Wi-Fi/BLE Scan |
  +-------------------------------+----------------------+-------------------+
                                  | Ethernet 10.0.0.x    | USB
                                  v                      v
  +--------------------------------------------------------------------------+
  |                     HOST LINUX PC (10.0.0.1 /24)                         |
  |  - RTL-SDR Blog V4 (500 kHz - 1.7 GHz) / V3 (or --demo synthetic IQ)     |
  |  - Optional MetaGeek Wi-Spy 2.4x (spectool_net :30569)                   |
  |  - rf_bench_hub.py (uses already-installed librtlsdr.so.0 + numpy/flask): |
  |      * HTTP Web Waterfall + REST JSON + Demod Audio: http://10.0.0.1:8090|
  |      * Standard rtl_tcp v0 IQ Stream Server:         tcp://10.0.0.1:1234 |
  |      * Optional PSoC USB-to-TCP Bridge:              tcp://10.0.0.1:5050 |
  +-------------------------------+------------------------------------------+
                                  | Ethernet 10.0.0.x
                                  v
  +--------------------------------------------------------------------------+
  |               CAPTIONCALL 67TB CONSOLE (10.0.0.3 /24)                    |
  |  - Debian 13 (Trixie armhf) + Kernel 6.12.121 + Mosquitto (:1883)        |
  |  - bonanza-bench-deck (Tab 3 RF Spectrum -> SDR Presets, Cairo Plot,     |
  |    Web Waterfall :8090, POCSAG/DTMF multimon-ng, APRS direwolf, gpredict,|
  |    linssid, wavemon, tshark, spectool_curses)                            |
  |  - bonanza-sdr-client CLI                                                |
  +--------------------------------------------------------------------------+
```

---

## 2. Ordered Hardware Steps

### Phase 1 — `$0` Today Using On-Hand Hardware

#### Step H1: Upgrade RingNet C50 `SX1262` with the Security-Console `850–1950 MHz` Cellular Antenna
Your `850–1950 MHz` cellular antenna covers the `902–928 MHz` US915 ISM/Meshtastic band cleanly (`~50 Ω` match, far lower loss and detuning than the small vertical copper coil).

1. **Power off & unplug RingNet C50 completely** (no `CN1` wires, no battery).
2. **Desolder/remove the stock vertical helical copper wire coil** cleanly from its feed pad on the RingNet C50 PCB (leave pad clean and tinned).
3. **Prepare the coax end:**
   - Strip outer jacket back `~8 mm`.
   - Gather and tin the outer braided shield into a short pigtail.
   - Strip dielectric `~2–3 mm` to expose the inner conductor and pre-tin it.
   - **Rule:** Keep unshielded inner-conductor and ground leads **`<= 2–3 mm`** (`< 5 mm` max) — long exposed leads at `915 MHz` add stray inductance and ruin SWR.
4. **Solder the coax:**
   - **Center conductor** -> original antenna coil **feed pad**.
   - **Outer braid** -> **bottom rim** of the `SX1262` metal RF shield can (use flux, a clean hot tip, and brief `1–2 s` dwell on the base rim where heat sinks safely into the ground plane — do NOT melt solder on the top dome over the die or create loose ground loops).
5. **Inspect & strain-relieve BEFORE powering on:**
   - Check with a multimeter/magnifier for zero tiny whiskers or solder bridges between the center conductor and the shield can.
   - Secure the coax jacket to the PCB/case with **hot glue, Kapton + silicone, or a zip-tie saddle** within `1–2 cm` of the solder joint so coax flexing never peels the feed pad.

#### Step H2: Wire the Single Enclosure (`LPC1788 + CY8CKIT-050B + RingNet C50 + Optional ESP32-D`)
All CY8CKIT-050B external probing routes through **`Port E (P1)`**, while internal LPC1788 communication and power stay cleanly tucked inside through **`Port D (P2)`**, keeping LPC1788 **`J22` USB-A** and PSoC **`J2` USB-B** exposed outside the case.

1. **MANDATORY FIRST CHECK — CY8CKIT-050B Logic Voltage (`3.3 V`):**
   - Set jumpers **`J10` (`VDDD`)** and **`J11` (`VDDIO`)** on pins **`1–2` (`3.3 V`)**. Never set `5 V` when wired to `LPC1788` (`3.3 V` GPIO).
   - Leave PSoC pins **`P0[2]`** and **`P0[4]`** unconnected (SAR ADC bypass capacitors).
2. **Internal PSoC 5LP <-> LPC1788 Link (`Port D / P2`):**
   - `Port D Pin 34 (P12[0] / I2C SCL)` -> `LPC1788 J15-9`
   - `Port D Pin 33 (P12[1] / I2C SDA)` -> `LPC1788 J15-10`
   - `Port D Pin 37` or `Pin 40 (GND)` -> `LPC1788 J15-1 (GND)`
3. **Internal Power Split (`J23 -> Port D Protected 5 V Input`):**
   - Run `+5 V` from LPC1788 OEM Base Board **`J23` pin 1 (`+5 V` before `D6`, parallel with `J24` barrel jack)** -> CY8CKIT-050B **`Port D Pin 38 (V5.0)`** (already protected on CY8CKIT-050B by on-board protection MOSFETs `Q1/Q3`, matching `J1`/`J2` `SS12` Schottky protection).
   - Run `GND` from **`J23` pin 2** -> **`Port D Pin 40 (GND)`**.
   - Use **22 AWG** or doubled DuPont leads so voltage drop stays low under `5 V 3 A` wall-wart supply.
4. **RingNet C50 Internal Dock (`LPC1788 J15 -> RingNet CN1`):**
   - `LPC1788 J15-1 (GND)` -> `RingNet CN1 GND`
   - `LPC1788 J15-2 (+3.3 V, <= 250 mA max!)` -> `RingNet CN1 VCC` *(keep SX1262 TX `<= +14 dBm` when powered from `J15-2`, never leave battery attached simultaneously)*
   - `LPC1788 J15-6 (SWCLK)` -> `RingNet CN1 SWCLK`
   - `LPC1788 J15-11 (SWDIO)` -> `RingNet CN1 SWDIO`
   - *(Note: Disconnect any temporary `J15 -> PSoC J3` wires before docking RingNet C50.)*
5. **External Front-Panel Port (`Port E / P1` + Inline Current-Limiting Protection):**
   - Mount `Port E (P1)` flush on the accessible case wall so you can clip onto external chips/boards without opening the enclosure.
   - Install **`4× 470 Ω` inline resistors** directly across the **`NO LOAD` (`RSVD`)** resistor pads **`J23`, `J20`, `J17`, `J13`** on the CY8CKIT-050B PCB (routing cleanly to **`Port E Pins 10, 20, 30, 36`**), or bridge them neatly on a small panel breakout for `UniProbe` safe external probing (`W0..W3` on SIO `P12[4..7]`, plus `W4/W5` with `220 Ω` on `P12[2..3]`).
6. **Optional Internal `ESP32-D` (Wi-Fi/BLE Telemetry & Future Phase 3 RF Hub):**
   - Give the `ESP32-D` its own **`5 V >= 500 mA` supply** (from **`J23` `+5 V`**, **NOT** from `LPC1788 J15-2` `3.3 V`, because Wi-Fi TX calibration spikes reach `350–500 mA`).
   - Share common `GND`, and wire `ESP32-D` `UART2` (`GPIO16/17` or chosen UART pins at `3.3 V`) to `LPC1788 J15-7 (RXD2) / J15-8 (TXD2)` (with Base Board `JP6` `1-2`, `3-4`, `5-6` installed).
7. **CaptionCall 67TB (`10.0.0.3`) Closing Back Cover:**
   - Keep **`J5`** (`GND`, `TX`, `RX`) routed out (recall `J19` is unpopulated/`NC` and `TP6/J21` tiny `0.65 mm` Micro-USB pads are skipped).
   - *(Optional future mod)* Note the **`WIFI` U.FL jack** directly below the Ampak `BCM4330` module shield if you ever add an external `2.4 GHz` Wi-Fi/BT pigtail.

---

### Phase 2 — `~$40` True Wideband `500 kHz – 1.7 GHz` SDR Addition

No DIY microcontroller hack matches a real quadrature downconverter + 8-bit ADC SDR for cost or clarity:

1. **Acquire an `RTL-SDR Blog V4` USB dongle (`~$35–$40` with dipole kit):**
   - Plugs straight into **Host Linux PC (`10.0.0.1`) USB** (never touch your wireless mouse dongle `04b4:5682`!).
   - Native **`R828D`** tuner + internal upconverter gives continuous **`500 kHz – 1.766 GHz`** coverage with zero external upconverter box needed. *(Older `R820T/V3` dongles automatically switch to Q-branch direct sampling below `24 MHz` in our software.)*
2. **Match Antennas to Bands (Manual SMA A/B Switch or Direct Swap):**
   - **Port A — VHF / UHF / L-Band (`118 MHz – 1.7 GHz`):** Use a **DIY Mini Discone (`400 MHz – 3.5 GHz`)**, your **`850–1950 MHz` cellular antenna** (for LoRa `915` / LTE / ADS-B `1090`), or a **telescopic V-dipole** cut to target wavelength (`~51 cm/leg` for `144 MHz`, `~16.5 cm/leg` for `433 MHz`, `~6.8 cm/leg` for `1090 MHz`).
   - **Port B — HF / Shortwave / AM / VLF RX-ONLY (`500 kHz – 30 MHz`):** Connect your **powered JFET telescopic whip antenna** strictly to the **RX-only RTL-SDR HF path** (great high-Z active probe for shortwave, AM broadcast, utility, and NOAA weatherfax).
3. **2.4 GHz Coverage:**
   - Already covered on-hand by **MetaGeek Wi-Spy 2.4x** (`spectool_curses` / `spectool_net`) and **RingNet C50 `nRF52832`** (`ringtool.elf radio 24g`).

---

### Phase 3 — Optional `~$25` Smart MQTT RF Switch & Power Telemetry Hub (ESP32-D)

Once you want software on the 67TB/PC to select antennas automatically:
1. Add an **`HMC241`** SP4T RF switch module (pins `CTL_A = GPIO16`, `CTL_B = GPIO17` — Port 0 = `50 Ω` dummy load/parked, Port 1 = UHF/Discone, Port 2 = HF JFET Whip **RX-only**, Port 3 = Aux/2.4 GHz).
2. Add an optional **`PE4302`** `0–31.5 dB` digital step attenuator (`LE = GPIO18`, `CLK = GPIO19`, `DATA = GPIO21`) to prevent overload near transmitters (`RingNet TX`, local FM/pagers).
3. Add an optional **`AD8317`** RF log power detector (`VOUT -> GPIO34 ADC1_CH6`) to report live dBm levels.
4. Flash **`rf_bench/esp32_rf_hub_sketch/esp32_rf_hub.ino`** onto the ESP32-D so it joins your bench Wi-Fi + MQTT broker (`10.0.0.3:1883`) on **`bonanza/rfhub/#`**.

---

### Critical RF & Hardware Safety Rules

1. **NEVER connect any transmitter (`SX1262`, Wi-Fi, ESP32, RingNet) to the powered JFET telescopic whip.** TX RF voltage will destroy the JFET input transistor immediately.
2. **NEVER passively Y-split a transmitter and an SDR receiver** or two transmitters together. Always use physical disconnect or a switch with verified port-to-port isolation (`> 30 dB`).
3. **NEVER transmit on `SX1262` without an antenna or `50 Ω` load soldered/attached** — high reflected VSWR stresses the PA.
4. **Keep CaptionCall 67TB audio safely muted** unless you explicitly enable speaker/handset audio; `bonanza-sdr-client` requires explicit `--audio` to play sound.
5. **NEVER run `sudo` blindly on the Host PC for day-to-day RF bench tools** and **NEVER touch USB `04b4:5682`** (CySmart mouse dongle).

---

## 3. Ordered Software Steps (Executed Immediately After This Plan)

### Step S1 — Optional Host PC APT Packages (User-Run, Optional)
Our Python Wideband SDR Hub **already works immediately with zero `sudo`** using the Host PC's pre-installed `/usr/lib/x86_64-linux-gnu/librtlsdr.so.0` + `numpy` + `python3-flask` + `python3-paho-mqtt`.  
If you also want native C CLI utilities (`rtl_tcp`, `rtl_power`, `rtl_433`, `spectool_net`, `esptool`) on the Host PC, you may run once manually in a Host terminal:
```bash
sudo apt update && sudo apt install -y rtl-sdr spectools rtl-433 esptool
```

### Step S2 — Host PC Wideband SDR & Multi-Radio Hub (`rf_bench/`)
Build `/home/bg9211014/lpc1788_workspace/rf_bench/`:
1. **`rf_bench_hub.py`:**
   - Direct `ctypes` bindings for **`librtlsdr.so.0`** (auto-detects `RTL-SDR Blog V4` `R828D` native HF vs `R820T` direct sampling), with automatic **`--demo` synthetic multi-band IQ generator** when no SDR dongle is attached.
   - **9 tuned presets:** `hf_am_swl` (`7.20 MHz AM`), `fm_bcast` (`98.10 MHz WBFM`), `airband_am` (`121.50 MHz AM`), `aprs_144` (`144.39 MHz NBFM`), `pocsag_152` (`152.48 MHz NBFM`), `noaa_wx` (`162.55 MHz NBFM`), `ism_433` (`433.92 MHz OOK/AM`), `lora_915` (`906.875 MHz LoRa`), `adsb_1090` (`1090.00 MHz`).
   - **Fast NumPy DSP:** `256`-bin Hanning-windowed spectrum (`dBm` + peak hold) + real-time quadrature FM / envelope AM demodulator streaming `22050 Hz s16le` mono PCM at **`/api/audio.raw`**.
   - **Real `rtl_tcp` v0 binary server (`:1234`)** for `GQRX`, `SDR++`, `multimon-ng`, `rtl_433`, etc.
   - **Touchscreen-friendly dark-themed Live Spectrum + Scrolling Waterfall Web UI** at **`http://10.0.0.1:8090`** + JSON REST API (`/api/status`, `/api/presets`, `/api/tune`, `/api/spectrum`, `/api/rfhub`, `/api/ringnet`).
   - **Non-blocking MQTT bridge** (`bonanza/rf/sdr/status`, `bonanza/rfhub/select` -> `10.0.0.3:1883`).
   - Built-in `--selftest`.
2. **`start_rf_bench.sh`:** Safe no-`sudo` Host PC launcher detecting connected USB instruments (ignoring `04b4:5682`), optionally launching PSoC bridge `:5050` / `spectool_net`, and printing ready URLs for the 67TB.

### Step S3 — CaptionCall 67TB Client & `bonanza-bench-deck` Integration
1. Create **`/home/bg9211014/captioncall_os/rootfs_builder/files/usr/local/bin/bonanza-sdr-client`** (`status`, `presets`, `tune`, `sweep`, `rtl-tcp-check`, `decode-pocsag`, `decode-aprs`, `listen --audio`, `--selftest`).
2. Upgrade **`bonanza-bench-deck` Tab 3 (`RF Spectrum`)** with a **Wideband SDR Hub (`10.0.0.1:8090`)** bar: 9-band preset selector, **`Sweep Wideband SDR`** (renders live 256-bin dBm trace + yellow Peak Hold + MHz axis labels right in Cairo `da_spec`, also integrated into `Auto 2.5s`), **`Web Waterfall (:8090)`**, **`SDR->POCSAG/DTMF`**, and **`SDR->APRS`**.

### Step S4 — ESP32-D Smart RF Switch & Scanner Firmware Blueprint
Create **`/home/bg9211014/lpc1788_workspace/rf_bench/esp32_rf_hub_sketch/esp32_rf_hub.ino`** implementing MQTT antenna switching (`HMC241`), digital step attenuation (`PE4302`), RF log power readback (`AD8317`), and passive Wi-Fi scanning.

### Step S5 — Rootfs Sync, 1-Click 67TB Deployer & Human Guide Update
1. Add `bonanza-sdr-client` to `/home/bg9211014/captioncall_os/rootfs_builder/build_trixie_rootfs.sh`.
2. Create **`/home/bg9211014/lpc1788_workspace/rf_bench/deploy_rf_suite_to_67tb.sh`** to push staged updates onto `bonanza@10.0.0.3` whenever the 67TB is plugged in.
3. Update `67TB_AND_PSOC5LP_HUMAN_USER_GUIDE.md` (plus Desktop `.md` and `/usr/local/share/bonanza/user_guide.html`).

### Step S6 — Verification Checklist
1. `bash -n` across all shell scripts (`start_rf_bench.sh`, `deploy_rf_suite_to_67tb.sh`, `build_trixie_rootfs.sh`).
2. `python3 -m py_compile` across `rf_bench_hub.py`, `bonanza-sdr-client`, `bonanza-bench-deck`.
3. `rf_bench_hub.py --selftest` + `bonanza-sdr-client --selftest`.
4. Full localhost loopback test (`rf_bench_hub.py --demo` + `bonanza-sdr-client` + `curl` Waterfall + PCM audio stream + `rtl_tcp` binary stream check).
5. Automatic check for `10.0.0.3` reachability -> deploy immediately if online, or confirm 1-command deploy readiness if 67TB is currently unplugged.
