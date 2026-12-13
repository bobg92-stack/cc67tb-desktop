# CaptionCall 67TB / Josh Max Source Review

**Reviewed:** 2026-12-09
**Purpose:** Collect the available product, hardware-hacking, and integration references without treating reports about another CaptionCall unit as a verified 67TB schematic or pinout.

## Bottom line

The strongest public hardware account is Josh Max's 2021 write-up about one CaptionCall phone. It reports an ARMv7/NXP i.MX6 Quad system running Linux, identifies a UART header by probing, and describes using the serial console and firmware analysis to run a different userspace and DOOM. Hackster and Hackaday provide secondary coverage of that work. A separate 2025 Hackaday article covers Parker Reed's later CaptionCall project.

These sources do **not** establish that either author's phone was the same 67TB model or board revision as the phone on this bench. None supplies a verified 67TB connector pinout, UART voltage, connector designation (J5/J23), or wiring diagram. The Sorenson manual is for the 67T; the third-party 67TB manual is a user manual, not a board-level service document.

## What the sources establish

| Topic | What is reported | Confidence and limits |
|---|---|---|
| Product purpose | Sorenson describes CaptionCall as a home phone service that captions calls in real time. | Manufacturer product page; establishes product purpose, not board design. |
| Josh Max's unit | His article reports an ARMv7 i.MX6 Quad, 1 GB DDR3, 4 GB flash, Buildroot-based Linux, and U-Boot. It also reports a Linux 3.0.35 kernel in the environment he used. | Firsthand report about his unit. The exact model, board revision, and component fit for this user's 67TB are not established. Storage terminology and size are the author's report, not independently verified here. |
| Serial access | Max reports finding a PCB header that provided a boot/system console after probing it. His firmware-dump work used 115200 baud. | Firsthand report. The article does not provide a verified connector name, complete pinout, signal voltage, or proof that the user's board uses the same UART settings. |
| Other board access | Max observed JTAG-looking pads whose traces to the SoC appeared cut on his board. | Observation of his unit only; not a 67TB board-layout specification. |
| Later project | Hackaday reports Parker Reed ran DOOM on another CaptionCall phone and remapped the phone controls for game input. | Secondary reporting from 2025. It does not identify a confirmed 67TB revision or provide a phone UART pinout. |
| Manuals | Sorenson hosts a CaptionCall 67T guide; RehabMart hosts a PDF named as a CaptionCall 67TB user manual. | The Sorenson guide is manufacturer-hosted but for 67T. The 67TB PDF is third-party-hosted. Neither is established here as a board-level schematic. Their full PDF text was not independently extracted in this review. |

## Josh Max method — high-level summary

Max's 2021 account describes this sequence on his own phone:

1. Open the enclosure and inspect the PCB.
2. Identify a likely serial header by probing and use it to observe the boot console.
3. Use the boot environment and firmware analysis to obtain and inspect a firmware image.
4. Modify the software environment so the vendor UI no longer owns the display, then run an alternate ARM Linux userspace.
5. Bring up display, touchscreen, keypad, audio, Bluetooth, and GPIO support sufficiently to run DOOM.

The article describes login recovery and firmware modification, but this summary intentionally omits credentials, bypass details, flash-write commands, and patching steps. Those are not needed to establish the reported hardware architecture or the safe first step for this LPC/5LP integration. Max's archived project files are useful historical artifacts, but they are tied to his unit and are not a verified 67TB recovery package or wiring reference.

## Relevant sources

### Primary and manufacturer sources

1. **[Josh Max — “Running DOOM on a Hacked CaptionCall Landline” (2021-08-11)](https://joshumax.github.io/general/2021/08/11/running-doom-on-captioncall.html)** — Firsthand account and the main source for the reported CPU, memory, Linux environment, and UART discovery.

2. **[Josh Max — `bonanza_hacks` repository](https://github.com/joshumax/dumping-ground/tree/main/bonanza_hacks)** — Project artifacts associated with the write-up. The directory includes kernel/data folders and utilities; it is not a board schematic or a confirmed 67TB pinout.

3. **[Sorenson — CaptionCall product page](https://sorenson.com/captioncall/)** — Manufacturer overview of CaptionCall's call-captioning product and service.

4. **[Sorenson — CaptionCall 67T phone guide (PDF)](https://sorenson.com/wp-content/uploads/2024/08/guide-captioncall-67t-phone.pdf)** — Manufacturer-hosted 67T user guide. It should not be treated as proof that the 67TB has identical internals.

5. **[RehabMart — CaptionCall 67TB user manual (PDF)](https://www.rehabmart.com/pdfs/captioncall_67tb_amplified_captioned_phone_user_manual.pdf)** — Third-party-hosted document identified by its URL as a 67TB user manual. Verify its revision and contents against the phone's label and manufacturer documentation.

### Independent coverage and follow-up

6. **[Hackster.io — “Josh Max Dials Up a Demon…” (2021)](https://www.hackster.io/news/josh-max-dials-up-a-demon-hacking-a-captioncall-landline-to-create-a-dedicated-doom-device-e4dd8225a1c1)** — Secondary account summarizing Max's reported hardware and project.

7. **[Hackaday — “DOOM On A Desk Phone Is Just The Tip Of The Iceberg” (2021-08-13)](https://hackaday.com/2021/08/13/doom-on-a-desk-phone-is-just-the-tip-of-the-iceburg/)** — Secondary coverage linking to Max's write-up and project repository.

8. **[Hackaday — “A CaptionCall Phone Succumbs To DOOM, Again” (2025-03-02)](https://hackaday.com/2025/03/02/a-captioncall-phone-succumbs-to-doom-again/)** — Coverage of Parker Reed's later project. The article links to the video and input-remapping code below.

9. **[Parker Reed — project video](https://www.youtube.com/watch?v=t5-X1oKxfK0)** — Demonstration linked by the 2025 Hackaday article.

10. **[Parker Reed — input remapping code and Xorg configuration](https://gist.github.com/parkerlreed/3503cd36ff0c1b381f3ea56a8498f5d2)** — Public code related to control mapping and display/input setup; not an electrical pinout.

11. **[CyberGibbons — “Recovering Firmware Through U-Boot”](https://cybergibbons.com/hardware-hacking/recovering-firmware-through-u-boot/)** — General background linked from Max's article. It is not CaptionCall-specific hardware documentation.

## Claims that remain unverified for this 67TB

- Whether the phone is the same hardware generation or board revision as Max's or Reed's unit.
- Whether the board contains the reported i.MX6 Quad, memory size, storage type/capacity, bootloader, or kernel.
- Which physical header is the UART. Local notes mention J5 and J23; the Josh Max article does not name either connector, so they must not be assumed equivalent.
- UART ground, TX/RX direction, connector orientation, voltage, baud rate, and framing on this specific phone. The user's statement that the connected lines are 3.3 V is recorded as user-provided, not an independent measurement.
- Any JTAG pin mapping or the state of JTAG traces on this phone.
- Any firmware partition layout, firmware version, login behavior, or compatibility with Max's files.

The public sources reviewed here do not provide a verified board-level 67TB schematic or pinout. Product manuals and screenshots are not substitutes for tracing the exact board revision.

## LPC/5LP bench relevance and current evidence

- The PSoC LAB UI labels its software UART as **P12[6] = RX** and **P12[7] = TX**. The UI also explicitly describes these as logic-level pins, not RS-232; see [`apps_elf_ui/psoclab.c`](apps_elf_ui/psoclab.c) and [`psoc5lp_coproc/digital_lab.c`](psoc5lp_coproc/digital_lab.c).
- The current UART initialization configures P12[7] strong-high while P12[6] is high-impedance input. Consequently, a PSoC LAB RX poll should not be presumed electrically passive. Confirm the pin behavior before connecting two output-capable lines.
- The PROG Studio screenshots reviewed during the prior bench session showed UART/P3-MV activity on **P3**, with zero-filled reads. That is not evidence of a CaptionCall response on SIO P12.
- No CaptionCall UART bytes have been captured in the reported bench session. The exact phone connector and signal directions remain unconfirmed; no reset, transmit, or SIO probe was performed by the assistant.
- RingTool is for the separate Nordic/LRA board and is not part of this CaptionCall/PROG Studio work.
- This report is standalone. The authoritative LPC/5LP system documentation was not changed.

## Safe interpretation

Treat the sources as a guide to what one or more CaptionCall devices have supported—not as a wiring recipe for this handset. Before connecting or polling the phone, positively identify its ground and UART signal directions on the exact board, verify the electrical levels, and ensure the LPC/5LP side is not driving against the phone. Do not infer the pinout from J5/J23 labels in local notes or from the 67T user guide.
