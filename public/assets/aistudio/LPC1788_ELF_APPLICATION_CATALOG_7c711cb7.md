# LPC1788 Dynamic ELF Application Catalog

**Target Platform:** Embedded Artists LPC1788 OEM Board + Base Board Rev C + 4.3" LCD  
**Hardware Resources:** 120 MHz Cortex-M3 | 32 MiB SDRAM (`0xA0000000`) | 480x272 RGB565 LCD | ADS7843E Touch | 100 Mbps RMII eth0 | 4-bit MCI SD Card | CAN1 | RS-232/485 | ADC0/DAC | LM75A / MMA7455 / Dual PCA9532  

Because relocatable ELFs load directly into the **31.75 MiB free SDRAM pool**, applications are not constrained by the 512 KB on-chip flash ceiling. Below is the complete catalog of systems and applications that can be built and run.

---

## 1. Interactive GUIs, Visualizations & Retro Gaming
*Using `/dev/fb0` (480x272 16bpp framebuffer) and `/dev/input0` (touchscreen).*

1. **Classic Doom (`doom.elf`):**  
   Port of Chocolate Doom / PrBoom running the original shareware `DOOM1.WAD` from `/mnt/sdcard/doom/`. The 32 MiB SDRAM holds the entire uncompressed game state, sound cache, and texture maps; the 120 MHz Cortex-M3 renders smoothly at 320x200 scaled to 480x272.
2. **Retro 8-Bit Emulators (`gnuboy.elf`, `nofrendo.elf`):**  
   Full-speed Game Boy / Game Boy Color and NES emulation with ROMs loaded from SD card, touchscreen directional controls, and sound piped through the LM386 audio amp.
3. **Touchscreen Drawing & Paint Studio (`paint.elf`):**  
   Full-color canvas supporting pen pressure from the ADS7843E, color palettes, brush sizes, undo/redo, and direct BMP/PNG saving to `/mnt/sdcard/drawings/`.
4. **Graphical File Manager (`fileman.elf`):**  
   Dual-pane touch file manager with directory tree, file preview, hex viewer, copy, move, delete, and SD card space visualization.
5. **Digital Photo Frame & Slideshow (`slideshow.elf`):**  
   Hardware-accelerated double-buffered JPEG/BMP image viewer with animated transitions, reading photos directly from the SD card.
6. **Classic Arcade Games:**  
   Native touch/joystick implementations of Tetris, Space Invaders, Asteroids, Snake, 2048, and Minesweeper.

---

## 2. High-Level Scripting & Dynamic Language Runtimes
*Run code on hardware without compiling or flashing.*

1. **Lua 5.4 Interactive Shell & Script Engine (`lua.elf`):**  
   Full Lua REPL and script runner. Write `.lua` scripts on your PC or edit them on the SD card to automate GPIO, read sensors, fetch URLs, and draw GUI widgets.
2. **MicroPython 1.2x (`micropython.elf`):**  
   Complete Python 3 environment with standard libraries (`math`, `os`, `sys`, `time`, `socket`). Control hardware directly via Python:
   ```python
   import i2c, adc
   temp = i2c.read(0x48, 2)
   pot = adc.read_voltage(2)
   ```
3. **eLisp / Scheme / Forth (`forth.elf`):**  
   Ultra-low latency interactive hardware inspection and live math evaluation.
4. **QuickJS / JerryScript:**  
   Lightweight JavaScript runtime executing ES6 scripts on hardware.

---

## 3. Industrial Automation, Field Diagnostics & Automotive
*Using CAN1 (`/dev/can0`), UART2 RS-232/485 (`/dev/ttyS1`), and I2C/SPI.*

1. **CAN Bus Sniffer & Packet Analyzer (`cansniff.elf`):**  
   Monitors CAN1 traffic at 125/250/500/1000 kbps, decodes standard and extended 29-bit IDs, displays live message rates, and logs CAN traces in standard `.log` format to SD card.
2. **OBD-II Automotive Diagnostic Scanner (`obd2.elf`):**  
   Connects to vehicle CAN bus via J16 to read real-time engine RPM, vehicle speed, coolant temperature, throttle position, and diagnostic trouble codes (DTCs) with clearing capability.
3. **Modbus RTU Master / Slave Station (`modbus.elf`):**  
   Industrial protocol controller communicating over the UART2 RS-485 interface to command factory PLCs, remote I/O modules, temperature controllers, and power meters.
4. **Automated I2C/SPI Bus Inspector (`i2cdetect.elf`):**  
   Scans buses, identifies chip models, dumps EEPROM data to files, and interactively edits register banks.

---

## 4. Digital Instrumentation, DSP & Audio
*Using ADC0 (`/dev/adc0`), DAC (`/dev/dac0`), LM386 amp, and WM8731 codec.*

1. **Digital Storage Oscilloscope (DSO) (`scope.elf`):**  
   Samples analog inputs (such as the R94 potentiometer or external signals on P0.23..P0.25) up to 200 kSPS using GPDMA. Renders live voltage vs time waveforms, gridlines, trigger indicators, and Vpp/Vrms calculations on the 480x272 TFT LCD.
2. **Real-Time FFT Audio Spectrum Analyzer (`spectrum.elf`):**  
   Computes 256/512-point Fast Fourier Transforms in real-time, displaying a 60 FPS multi-colored bar graph equalizer on the LCD.
3. **WAV / FLAC Digital Audio Player (`playwav.elf`):**  
   Streams 16-bit / 44.1 kHz stereo audio files from the SD card through the WM8731 codec or onboard LM386 power amplifier with touchscreen play/pause/track controls.
4. **Polyphonic Touch Synthesizer (`synth.elf`):**  
   Multi-octave onscreen piano keyboard generating sine, square, sawtooth, and PWM sound synthesis in real-time with ADSR envelope control.

---

## 5. IoT, Networking & Web Edge Services
*Using SMSC LAN8720 Fast Ethernet (`eth0` @ 100 Mbps Full Duplex).*

1. **Self-Hosted Web Server with REST API (`webserver.elf`):**  
   Serves responsive HTML5/JavaScript dashboard from `/mnt/sdcard/www/`. Allows remote browsers to toggle base-board LEDs, inspect live temperature charts, and adjust LCD backlight brightness over HTTP.
2. **MQTT Telemetry Publisher (`mqtt_pub.elf`):**  
   Publishes live sensor metrics (LM75 temperature, MMA7455 tilt, ADC voltage) to cloud brokers (AWS IoT, Mosquitto, Home Assistant) at 10 Hz intervals.
3. **Ethernet Network Packet Capture (`tcpdump.elf`):**  
   Puts the RMII controller into promiscuous mode, captures network packets, and writes standard `.pcap` files to the SD card for analysis in Wireshark.
4. **Network Time Protocol (NTP) Timekeeper (`ntpclient.elf`):**  
   Synchronizes onboard RTC to atomic clocks worldwide and acts as a local LAN time server.
5. **FTP Server Daemon (`ftpd.elf`):**  
   Background daemon allowing instantaneous remote file management on the SD card over FileZilla or curl.

---

## 6. Motion, Robotics & Sensor Fusion
*Using MMA7455 Accelerometer (`0x1D`) and LM75A (`0x48`).*

1. **Digital Spirit Level & Inclinometer (`level.elf`):**  
   Uses the 3-axis accelerometer to render a fluid 2D bubble level with crosshairs and exact pitch/roll degrees on the 4.3" screen.
2. **Artificial Horizon / AHRS Flight Display (`horizon.elf`):**  
   Aircraft-style attitude indicator displaying roll and pitch with sky/ground artificial horizon graphics.
3. **Continuous Vibration & Shock Logger (`shocklog.elf`):**  
   Industrial monitoring tool logging high-G impacts, machine vibration, and drops with timestamps to CSV on the SD card.
4. **Environmental Trend Monitor (`templog.elf`):**  
   Logs LM75 temperature over hours/days with min/max statistics and a scrolling history graph on the LCD.

---

## 7. Developer Utilities, Security & Benchmarking

1. **CoreMark & Dhrystone Benchmark (`coremark.elf`):**  
   Executes standard embedded performance benchmarks to measure CPU throughput and SDRAM memory latency at 120 MHz.
2. **SDRAM Stress & Margin Tester (`memtest.elf`):**  
   Comprehensive walking-ones, address inversion, and random pattern testing across all 31.75 MB of external SDRAM to verify EMC clock margins.
3. **Cryptographic Suite (`crypto.elf`):**  
   Hardware/software implementations of AES-128/256, SHA-256, HMAC, RSA, and ChaCha20 benchmarks.
4. **Disassembler & Binary Inspector (`objdump.elf`):**  
   ARM Cortex-M3 Thumb-2 disassembler that analyzes binary code directly on the board.
