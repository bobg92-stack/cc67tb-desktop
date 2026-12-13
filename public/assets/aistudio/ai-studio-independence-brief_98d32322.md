# Standalone application: scope and implementation brief

Use this brief with Google AI Studio while the complete project source is available. The goal is to establish what is already implemented, what “independent application” means, and what work is needed to package and verify it.

## Instructions for Google AI Studio

Review the actual project files before answering. Do not modify the code. Do not infer that a feature works just because it appears in the UI, comments, generated installer, or documentation.

For every feature or capability, label it:

- **Implemented and verified** — point to the code and the test or other evidence.
- **Implemented, not verified** — point to the code and explain what remains untested.
- **Partially implemented** — explain what works and what is missing.
- **Not implemented** — explain what would be needed.
- **Unknown** — say what evidence is missing; do not guess.

When possible, cite the exact file path and function/component name. Separate what the code currently does from recommendations. Call out contradictory or stale docs, sample values, mocked/simulated behavior, missing assets, and claims that depend on physical hardware. If you cannot inspect a file or verify something, say so plainly.

Return a completed copy of the sections below in Markdown. Keep unresolved choices as explicit questions; do not silently choose product behavior.

## Initial project context to verify

The project appears to contain a React/Vite user interface, an Express server, a generated Python localhost hardware bridge, and Kali/Linux installer-generation code. It appears to support Gemini-backed AI features and local model/device integrations. Verify or correct each statement from the source.

## 1. Product outcome

1. In one or two sentences, what problem is this application intended to solve, and who is its primary user?
2. What does **independent application** mean for this project? Select all that apply and explain:
   - Runs without Google AI Studio.
   - Installs and launches like a desktop application.
   - Runs without internet access.
   - Runs without a Gemini API key or any paid/cloud service.
   - Works without a terminal or manual setup.
   - Other:
3. What is the preferred app name and versioning scheme?
4. Is this for personal use, a small trusted group, or public distribution?
5. What must not change in the current UI or behavior?

## 2. Target platforms and distribution

1. Which operating systems must be supported? Include release/version and CPU architecture where known (for example, Kali Linux on x86_64).
2. Which installer or distribution formats are required? (For example: `.deb`, AppImage, archive, Windows installer, macOS package.)
3. Must installation work offline? If so, how will installers and dependencies be supplied?
4. Should the app start as a normal desktop window, a browser page, a background service, or offer more than one mode?
5. Should it launch on login or run continuously in the background?
6. Are code signing, notarization, a software repository, or automatic updates required?
7. What are the expected install, upgrade, rollback, and uninstall behaviors? What user data must uninstall preserve or remove?
8. Are there size, startup-time, memory, or disk-space limits?

## 3. Complete feature inventory

Inspect the app and list every user-visible page, workflow, and action—not just the top-level navigation. For each, provide:

| Feature/workflow | What the user expects | Current implementation and evidence | External/device dependencies | Verified? | Required for first release? |
|---|---|---|---|---|---|
| | | | | | |

Include, if present, all of the following:

- Startup/host verification and diagnostics.
- Hardware IDE, project/file editing, and file operations.
- AI Engineer, chat, feature generation, and knowledge/skill retrieval.
- Hardware/device dashboards, device GUIs, wiring, telemetry, and manuals.
- CLI/command workflows and local bridge actions.
- Permission rules, approvals, audit log, presets, and safety restrictions.
- Memory, changelog, plugins, and runtime-generated content.
- Installer generation, source/package downloads, and export/import.
- Settings, connection tests, error handling, and empty/offline states.

For each action that can change files, run commands, flash/program hardware, change device state, or affect safety, describe the intended confirmation and permission behavior.

## 4. AI and offline behavior

1. Which AI features must be available in the first release?
2. Is Gemini required, optional, or unwanted? Which models and features depend on it?
3. Must every AI feature have a local-model alternative? Identify any that currently do not.
4. Which local inference servers/models are supported (for example, Ollama)? What endpoint, model, and version are expected?
5. Must the app remain useful when offline, and exactly which features should still work?
6. How should users configure credentials? Where may keys be stored, who can read them, and how can users remove/rotate them?
7. Should prompts, conversations, generated code, or diagnostics be saved? If so, where and for how long?
8. Does any AI workflow require web search or another external service? Is that acceptable?

## 5. Hardware and local integrations

List every supported device, board, adapter, and host tool:

| Device/tool | Exact model/version | Connection/protocol | App actions supported | Hardware available for testing? |
|---|---|---|---|---|
| | | | | |

Also answer:

1. Which devices are real and available now, and which are planned, simulated, or represented by sample data?
2. What operating-system packages, drivers, permissions, network access, and workspace files are required?
3. What are the expected paths and ownership of user workspaces and device files?
4. Which bridge endpoints/actions are required? For each, document inputs, outputs, side effects, timeouts, and failure modes.
5. Which actions are read-only, which modify files, and which can change or damage hardware?
6. What safeguards are mandatory (confirmation, allowlists, permission checks, backups, interlocks, safe-state behavior)?
7. Should the local bridge accept requests only from the packaged app? How should it authenticate callers and handle browser origins?
8. What should the UI report when a device is absent or the bridge is not running?

## 6. User data and configuration

1. List all data the app stores now, including browser storage, files, logs, and settings. Cite the storage code.
2. Which data must persist across app upgrades and reinstalls? Which data is temporary?
3. Is a local database needed, or is file/browser storage sufficient?
4. What import/export formats are required? Should imports be validated, versioned, and recoverable?
5. Is multi-user support needed? If yes, how should data be isolated?
6. What should be included or excluded from backups, diagnostics, and logs?
7. Are there privacy, retention, encryption, or data-deletion requirements?

## 7. Security, permissions, and privacy

1. Is the server intended to be reachable only on the local machine, a trusted LAN, or the internet?
2. Which routes or services need authentication, authorization, rate limits, or request-size limits?
3. What is the security model for browser-to-localhost communication and the Python bridge?
4. How should permission rules be enforced: only in the UI, in the bridge/server too, or both?
5. Which operations must always be denied, even if a generated AI response suggests them?
6. What security testing or review is required before distribution?
7. What data, if any, may leave the machine? List recipients and purposes.

## 8. Build, install, and runtime requirements

1. Which runtime components must be bundled, and which may be installed as system dependencies (Node.js, Python, browser/webview, device tools, Ollama)?
2. Does the existing installer generator meet the target distribution requirements? Identify what it currently installs/downloads and any missing pieces.
3. What should happen on first launch, including dependency checks, configuration, permissions, and device discovery?
4. How should the UI, Express API, and local bridge start, stop, restart, and report health?
5. Where should logs go, how are they rotated, and how can a user collect them for support?
6. What happens if a port is already in use, an update fails, or a component crashes?
7. What build commands and environment variables are required? Identify secrets and ensure none are embedded in distributable client assets.

## 9. Verification and acceptance criteria

For each required feature, define a test a person can perform and the expected result. Distinguish automated tests, software-only manual tests, and tests requiring physical hardware.

| Acceptance test | Expected result | Automated/manual/hardware | Required device/setup |
|---|---|---|---|
| Clean install and first launch | | | |
| Upgrade while preserving user data | | | |
| Offline operation | | | |
| Gemini configuration/use (if required) | | | |
| Local-model configuration/use (if required) | | | |
| Each device workflow | | | |
| Permission denial and approval | | | |
| Backup, export, and restore | | | |
| Uninstall and data handling | | | |

Also report:

1. Existing test files and exact commands to run them.
2. Current build/type-check/lint results, if you can run them.
3. Known failing, flaky, or untested areas.
4. Required hardware and test access not currently available.
5. The minimum evidence needed to call each workflow verified.

## 10. Scope, constraints, and release plan

1. What is the smallest useful first release? What can safely wait?
2. Are there deadlines, budget, licensing, dependency, or maintenance constraints?
3. Who will supply API keys, test hardware, operating systems, and device workspace files?
4. Who will perform final acceptance testing?
5. Which features may be omitted only if the user explicitly approves?
6. Identify the top risks, unknowns, and decisions that could change the schedule.
7. Give two estimates, with assumptions and dependencies:
   - **Basic standalone build:** launches and includes the agreed core features on the primary OS.
   - **Release-ready build:** installer, data preservation, security controls, documented setup, regression testing, and hardware verification.

Use ranges in working days, not a single precise date. Separate implementation time from time waiting on hardware, credentials, or user decisions.

## Final summary requested

End with:

1. A corrected description of the current application architecture.
2. A table of feature status and evidence.
3. A list of open decisions that require the owner’s answer.
4. A prioritized implementation sequence.
5. Separate basic-build and release-ready estimates with stated assumptions.
6. A short list of claims that could not be verified from the repository.
