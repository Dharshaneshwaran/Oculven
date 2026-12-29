# Oculven Studio

An alternative React, TypeScript, Three.js and Tauri 2 desktop controller for the [existing Uno firmware](../firmware/EyeGaze/EyeGaze.ino). The [classic WPF controller](../controller/EyeGaze.cs) remains independent. Both use the same [serial protocol](../docs/protocol.md).

![Studio simulator](../docs/studio.png)

## Start offline

Run Oculven Studio on Windows with WebView2. Drag the orange stick, rotate and zoom the rig, or choose Explode. Select a motor in the model or use the channel list. The printed parts come from Will Cogley's EyeMech MG90S A 3MF. The assembly uses original component offsets, with adjusted mounts and duplicate placements. Purchased servos, iris details and linkage motion are approximate. PCB holders are omitted. Use Perspective, Top, Rear or Front to inspect the rig. Simulator marks cannot write to the board.

## Connect

1. Close other serial controllers. Switch off the external servo supply and keep Uno USB connected. Opening serial may reset the board.
2. Select the USB port and connect. Studio waits for GAZE6 READY, six calibration rows and driver telemetry. Check the rig and clearance before applying servo power.
3. Manual starts centered. Auto runs on the Uno and can continue after disconnect. Choose Closed before disconnecting. Switching screens alone does not stop a moving rig.
4. Start calibration explicitly. The front channel opens lids and centers gaze. Other channels center gaze and close lids. Adjust slowly. Stop power immediately if anything binds.
5. Channels 0–4 write each accepted mark to EEPROM. Vertical gaze uses temporary marks, then Hold closed & save. Follow [calibration notes](../docs/calibration.md). Driver readings cannot prove physical position. Studio does not import WPF preferences.

## Build

Install Node.js with npm, Rust MSVC, Visual Studio C++ build tools and WebView2. From this directory run `npm ci`, then `npm run tauri build -- --no-bundle`. The executable goes to src-tauri/target/release unless CARGO_TARGET_DIR is set. Use `npm run dev` for browser simulation or `npm run tauri dev` for desktop development.

Run `npm run build`, then `node tests/check.mjs` with Chrome and playwright-core installed locally (`npm install --no-save --package-lock=false playwright-core`). The test uses a fake serial port and does not access hardware.

Original Studio software uses the [project MIT license](../LICENSES/MIT.txt). See [credits](../THIRD_PARTY_NOTICES.md) for EyeMech and the separate firmware terms.

The [converted model](public/NOTICE.txt) retains CC BY-NC-SA 4.0. The [converter](tools/convert.py) takes the original MG90S A print file and requires Python and NumPy.
