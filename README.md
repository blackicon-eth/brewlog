<p align="center">
  <img src="docs/images/logo.png" alt="Brewlog logo: a dark coffee bean on a cream tile" width="128" height="128">
</p>

<h1 align="center">Brewlog</h1>

On-device pour-over coffee journal with an offline AI assistant (QVAC + Qwen3). Log
coffees and brews in a warm paper ledger; the assistant reasons over your own data to
chat about your brewing, autofill forms from plain English, diagnose a brew, and propose
the best recipe per bean. Everything runs locally — no cloud, no account.

<p align="center">
  <img src="docs/images/screens/home.png" alt="Home: the coffee collection, each bag with its photo, brew count and average rating" width="200">
  <img src="docs/images/screens/brews.png" alt="Brew ledger: brews grouped by day with dose, ratio, grind, temperature and time" width="200">
  <img src="docs/images/screens/chat.png" alt="Chat: while the on-device model thinks, the end of its reasoning shows under Thinking" width="200">
  <img src="docs/images/screens/tools.png" alt="Tools: brew ratio, brew timer, extraction yield and the 4:6 method" width="200">
</p>

## What's inside

- **Journal** — coffees (each with photos) and their brews across four methods (filter,
  French press, moka, espresso): dose, water, ratio, grind, temperature, time, rating,
  tasting notes, the pour-over's final swirl, and optional refractometer readings (TDS and
  extraction yield; espresso can derive EY from its yield). Keep a per-method **recipe**
  page per coffee. Deleting a coffee removes its brews, photos, and recipes.
- **Roasters** — every roaster in the ledger on its own tab, with its own picture, its bags
  (active and archived), brew count, average rating, location, website, and notes. Coffees
  file under a roaster as you type its name.
- **AI assistant** (opt-in, fully on-device) — freeform chat, "Autofill with AI" on the
  coffee/brew forms, per-brew **Diagnose**, and a **Best recipe** per bean. A model
  picker in Settings offers Qwen3 0.6B–4B and Llama 3.2 1B; models too big for the
  device's RAM are disabled.
- **Tools** — deterministic offline calculators: **Brew Ratio**, a guided **Brew
  Timer**, the **4:6 Method** planner, **Extraction Yield**, and the **Coffee
  Compass** taste-troubleshooting chart.
- **Your data** — export the whole ledger (roasters, coffees, brews, photos, and recipes) to
  a versioned JSON file and import it back (validated, all-or-nothing replace).
- **Two languages** — English and Italian, switchable live in Settings (first launch
  follows the device locale). The assistant itself always speaks English.

## Install on a phone (no laptop)

Prebuilt APKs are attached to [Releases](../../releases/latest) — download
`app-release.apk` and tap it to install. It is **arm64 only** and signed with the Android
debug keystore for sideloading, so you may need to allow "Install unknown apps" for your
browser or file manager first. Enabling the assistant downloads a ~1.1 GB model, so keep
the phone on Wi-Fi for that first step. To build it yourself, see [Quick start](#quick-start).

## Requirements

- A **physical** Android device (developed/tested on a Galaxy S23; its 8 GB RAM runs the
  default Qwen3 1.7B comfortably — lower-RAM devices are offered smaller models). QVAC
  uses llama.cpp and does **not** run on emulators/simulators.
- **JDK 17** (newer JDKs break the React Native Gradle build).
- Node ^22.21 or ≥ 24.9 (the QVAC bundler's floor), npm ≥ 10.9.
- The Android SDK (platform-tools/`adb`); the Gradle build auto-installs the NDK/CMake it
  needs. See [Android setup from scratch](#android-setup-from-scratch) if you don't have these.

## Quick start

If your machine already has JDK 17 + the Android SDK and a phone is connected (`adb devices`
shows it):

```bash
npm install
npm run prebuild       # = expo prebuild (QVAC's config plugin wires the native side)
npx expo run:android   # builds the native app, installs it, starts Metro
```

The assistant is opt-in: the first launch offers it (you can also enable it later in
Settings → The advisor), and enabling downloads the model — **~1.1 GB** for the default
Qwen3 1.7B — so keep the phone on Wi-Fi. The model is cached on-device after that.

> The debug build loads its JavaScript from the **Metro** dev server on this machine (over
> `adb reverse tcp:8081`). Keep Metro running while using the app. To launch **without** the
> laptop, build a release APK: `npx expo run:android --variant release` (bundles the JS).

## Tests (pure logic, no device)

```bash
npm test
```

Covers the tool math (ratio, extraction yield, 4:6, pour schedules, coffee compass),
brew formatting, the SQLite data layer including coffee photos and per-method recipes
(in-memory `better-sqlite3` behind the same `Db` interface), the ledger file
format/validation and the import transaction, the prompt builders, and the assistant's
model lifecycle. 357 tests across 27 suites; `npx tsc --noEmit` is clean.

## Android setup from scratch

One-time toolchain setup for a Linux machine with no Android tooling (commands shown for
Fedora; adapt the package step for your distro).

### 1. JDK 17

React Native needs JDK **17**. If your distro no longer ships it (e.g. Fedora 44 only has
25/26), install Eclipse Temurin 17 as a tarball in your home dir — no sudo:

```bash
curl -fsSL -o /tmp/temurin17.tar.gz \
  "https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse"
mkdir -p ~/jdks && tar -xzf /tmp/temurin17.tar.gz -C ~/jdks
~/jdks/jdk-17.0.19+10/bin/java -version    # expect 17.x (dir name varies by patch)
```

### 2. Android SDK (headless command-line tools — no Android Studio needed)

```bash
# Get the current cmdline-tools URL from https://developer.android.com/studio
curl -fsSL -o /tmp/cmdtools.zip \
  "https://dl.google.com/android/repository/commandlinetools-linux-14742923_latest.zip"
mkdir -p ~/Android/Sdk/cmdline-tools
rm -rf /tmp/cmdtools-extract && mkdir /tmp/cmdtools-extract
unzip -q /tmp/cmdtools.zip -d /tmp/cmdtools-extract
mv /tmp/cmdtools-extract/cmdline-tools ~/Android/Sdk/cmdline-tools/latest
```

### 3. Environment variables

Add to `~/.bashrc` (adjust the JDK dir name if your patch version differs), then
`source ~/.bashrc`:

```bash
export JAVA_HOME="$HOME/jdks/jdk-17.0.19+10"
export PATH="$JAVA_HOME/bin:$PATH"
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin"
```

Accept the SDK licenses and install platform-tools (`adb`):

```bash
yes | sdkmanager --licenses
sdkmanager "platform-tools"
java -version && adb --version    # sanity check
```

The first Gradle build auto-downloads the rest at the versions the project pins — **NDK
`29.0.14206865`** (QVAC's config plugin sets it; React Native's own NDK 27.1 lacks C++
runtime symbols QVAC's prebuilds need), CMake, build-tools, and the SDK platform. To front-load
them: `sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;29.0.14206865" "cmake;3.22.1"`.

### 4. Connect your phone

Enable **Developer options** (Settings → About phone → tap *Build number* 7×), then either:

**USB (most stable):** turn on **USB debugging**, plug in, set USB mode to *File transfer*,
accept the *Allow USB debugging?* prompt. `adb devices` should list it as `device`.

**Wireless** (same Wi-Fi): turn on **Wireless debugging** → *Pair device with pairing code*,
then:

```bash
adb pair    192.168.x.x:<pairingPort>   # enter the 6-digit code shown on the phone
adb connect 192.168.x.x:<connectPort>   # the main screen's port (differs from the pairing one)
adb devices                             # expect status "device"
```

The wireless connect port changes whenever you toggle Wireless debugging, and the link drops on
sleep — turn on *Stay awake* and keep the screen on during long builds. If two entries appear
for one phone (manual + mDNS `adb-XXXX…`), `adb disconnect` the manual `ip:port` one so tools
don't see "more than one device".

### 5. Build & run

```bash
cd <repo>
npm install
npm run prebuild
npx expo run:android   # first native build takes several minutes
```

### 6. First launch

The app opens on a one-time welcome carousel: a cover, a plate for each of the six tabs
(bundled device screenshots, English and Italian), and a closing offer to enable the
assistant (the download then continues in the background; the Chat tab shows progress).
Decline and Brewlog is a plain journal — enable the assistant any time in **Settings →
The advisor**. Once ready, chat, Diagnose, and Best recipe stream token-by-token.

## Manual on-device checklist

- [ ] A fresh install opens the welcome carousel exactly once; both closing choices land
      in the app, and later launches skip straight to it.
- [ ] App launches to the Home ledger; all six tabs (Home, Roasters, Brews, Chat, Tools, Settings)
      switch instantly with no flicker.
- [ ] Add / edit / delete a coffee.
- [ ] Attach, reorder, and remove photos on a coffee; tap a photo to open it full-screen.
- [ ] Log / edit / delete a brew; ratio preview updates live; brews sort newest-first.
- [ ] Open a coffee's recipe book, add/edit a per-method recipe, and see it on return.
- [ ] Deleting a coffee removes its brews, photos, and recipes.
- [ ] "Autofill with AI" prefills the coffee/brew form from a plain-English description;
      "Enter manually" skips it.
- [ ] The Home advisor badge fills with download progress, then reads ready; it shows a
      cross seal while the assistant is off.
- [ ] Chat streams replies; Diagnose streams reasoning + suggestion; Best recipe streams
      a justified recipe.
- [ ] Stop halts a stream; leaving the screen mid-stream doesn't crash.
- [ ] Backgrounding then foregrounding the app keeps the advisor working (suspend/resume).
- [ ] Settings: toggling the assistant off unloads the model (the file stays cached);
      switching model downloads the new one immediately.
- [ ] Tools: Brew Ratio solves the third value from any two; Brew Timer walks a pour
      schedule; 4:6 builds a plan from water alone; Extraction Yield turns a TDS reading
      into EY % and hands it to the Coffee Compass; tool inputs survive an app restart.
- [ ] Export ledger writes `brewlog-ledger-YYYY-MM-DD.json` into the folder you picked
      once (remembered afterwards).
- [ ] Import ledger validates the file, warns before replacing a non-empty ledger, and
      every tab shows the imported data without a reload.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Gradle "invalid source release" / JDK error | Wrong Java — confirm `java -version` is **17**. |
| `adb devices` shows `unauthorized` | Unlock phone, accept the USB-debugging prompt. |
| `Could not find device with name: ip:port` | Don't pass `--device ip:port`; with one phone connected just run `npx expo run:android`. |
| App self-closes to home a few seconds after "loading 100%" | Out-of-memory: the model is too big for free RAM. Pick a smaller model in Settings; the picker's RAM floors live in `src/lib/aiModels.ts` — don't loosen them without headroom. |
| Native load error mentioning `__cxa_init_primary_exception` | The build used NDK 27.1 instead of 29: re-run `npm run prebuild` so QVAC's plugin pins the NDK ([tetherto/qvac#5976](https://github.com/tetherto/qvac/issues/5976)). |
| White screen / crash when reopening during dev | Metro isn't running, or you resumed a stale activity. Start Metro (`npx expo start`) and **fully close + reopen** the app (cold start). |
| App stuck "Downloading…" | Phone needs Wi-Fi for the one-time model fetch; watch the terminal logs. |
| SDK location not found | Ensure `ANDROID_HOME` is set; `android/local.properties` should contain `sdk.dir`. |

## Architecture

A pure, Jest-tested core with a thin UI layer on top:

- `src/lib` — pure helpers: ratio and tool math, brew formatting, the ledger file
  format/validation, the cross-tab `ledgerEvents` pub-sub.
- `src/db` — SQLite schema + data layer behind a minimal async `Db` interface (tested via
  an in-memory `better-sqlite3` adapter). `roasters` hold `coffees`, which cascade to
  `brews`, `coffee_photos`, and per-method `recipes`; `migrate.ts` brings older ledgers
  forward on open; `importLedger.ts` replaces the ledger in one transaction.
- `src/media` — coffee photo files on device (`photoStore.ts`: write/read/delete),
  embedded as base64 in the ledger export and restored on import.
- `src/qvac` — all `@qvac/sdk` use: serialized model lifecycle (`service.ts`), React
  context + persisted AI settings (`QvacProvider.tsx`), pure prompt builders.
- `src/screens` — a native-stack root over `MainTabs`, a hand-rolled tab container that
  keeps all six tabs mounted (so tab switches never fire navigation focus — cross-tab
  refreshes go through `ledgerEvents`). Each tool under `src/screens/tools/` is its own
  module, assembled in `registry.ts`.
- `src/components/ui` + `src/design/tokens.ts` — hand-styled UI kit on shared design
  tokens (colors, spacing, type, motion).

Agent/contributor guide: `AGENTS.md`.

## Notes (QVAC & model memory)

- **Default model: `QWEN3_1_7B_INST_Q4`** (~1.1 GB). The model shelf and its RAM floors
  live in `src/lib/aiModels.ts` (SDK asset mapping in `src/qvac/modelConfig.ts`): the 4B
  pins ~2.5 GB on the GPU and gets OOM-killed on an 8 GB phone, so it requires 12 GB and
  is never auto-picked.
- **Why not the SDK's fit check.** `assessModelFit` / `modelFitPolicy: "refuse"` judge a load
  against roughly `MemAvailable`, which on Android leaves out the memory the system reclaims
  from cached background apps: on the Galaxy S23 it refused the 1.7B ("needs 1886 MiB of 1527
  MiB free") although that model loads and runs fine there. The app keeps the RAM floors and
  the SDK's default `"log"` policy.
- **No more workarounds.** Up to SDK 0.13 this repo pinned `react-native-bare-kit` 0.14.5
  (0.15.0's android binary linked the platform-private `libnativehelper.so`, fixed from 0.15.4)
  and patched the `bare-posix` prebuild verifier and addon manifest (fixed upstream in
  [tetherto/qvac#4478](https://github.com/tetherto/qvac/issues/4478)). On SDK 0.25 with
  bare-kit 0.17 none of that is needed.

`android/`, `ios/`, `qvac/`, and `node_modules/` are gitignored and regenerated by
`npm install` + `npm run prebuild`.
