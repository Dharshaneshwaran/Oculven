# Oculven Studio

A React, TypeScript, Three.js and Tauri 2 controller for the [existing Uno firmware](../firmware/EyeGaze/EyeGaze.ino). It runs in Chrome or Edge, and also as a Windows desktop app. Both use the same code. The [classic WPF controller](../controller/EyeGaze.cs) remains independent. All three use the same [serial protocol](../docs/protocol.md).

![Studio simulator](../docs/studio.png)

## Start in the browser

Install Node.js with npm. From this directory run `npm ci`, then `npm run dev`, and open the address Vite prints, usually `http://localhost:5173`.

Drag the orange stick, rotate and zoom the rig, or choose Explode. Select a motor in the model or use the channel list. The printed parts come from Will Cogley's EyeMech MG90S A 3MF. The assembly uses original component offsets, with adjusted mounts and duplicate placements. Purchased servos, iris details and linkage motion are approximate. PCB holders are omitted. Use Perspective, Top, Rear or Front to inspect the rig. Simulator marks cannot write to the board.

## Ultra mode

Ultra makes the eyes follow a person seen by the computer's webcam. Choose Ultra in the Gaze control tabs and allow camera access when the browser asks. Studio finds the largest face in the image and steers both gaze axes toward it, in the simulator and, when connected, through the Uno. Lids keep the Lid opening setting. In Ultra the eyes also blink at random, about every 2.5 to 6 seconds, and sometimes twice in a row. Hold to blink still works. If the face leaves the image for about a second, the gaze returns to center. Dragging the stick, or choosing Manual, Auto or Closed, ends Ultra and turns the camera off. The video stays on the computer and is not recorded or sent anywhere.

If the eyes move the wrong way, tick Reverse X or Reverse Y. Face detection uses the MediaPipe Face Detector (Apache-2.0, BlazeFace short-range model). Its files are in `public/mediapipe/`, so it works offline. The camera needs `localhost` or HTTPS.

## Connect

USB works in desktop Chrome and Edge through the Web Serial API, which needs `localhost` or HTTPS. Browsers without Web Serial, such as Safari, show a notice instead of a Connect button. The desktop app uses its own serial port code and lists ports in the header.

1. Close other serial controllers, including the Arduino IDE and the WPF app. Only one program can open the port. Switch off the external servo supply and keep Uno USB connected. Opening serial may reset the board.
2. Choose Connect. In a browser, pick the Uno in the browser's port dialog. In the desktop app, select the port first. Studio waits for GAZE6 READY, six calibration rows and driver telemetry. Check the rig and clearance before applying servo power.
3. Keep the browser tab visible while connected. Browsers slow down timers in hidden tabs, so telemetry and commands can stall. The Uno then returns to center hold after about 1.5 seconds.
4. Manual starts centered. Auto runs on the Uno and can continue after disconnect. Choose Closed before disconnecting. Switching screens alone does not stop a moving rig.
5. Start calibration explicitly. The front channel opens lids and centers gaze. Other channels center gaze and close lids. Adjust slowly. Stop power immediately if anything binds.
6. Channels 0–4 write each accepted mark to EEPROM. Vertical gaze uses temporary marks, then Hold closed & save. Follow [calibration notes](../docs/calibration.md). Driver readings cannot prove physical position. Studio does not import WPF preferences.

## Code layout

| Path | Contents |
| --- | --- |
| `src/App.tsx` | State, connection flow and the handling of lines from the Uno |
| `src/components/` | Header, gaze panel, joystick, calibration panel, channel list and 3D viewer frame |
| `src/serial/` | `session.ts` runs the GAZE6 protocol. `webSerial.ts` and `tauri.ts` are the two ways to reach the port. |
| `src/tracking/` | `face.ts` opens the webcam and finds the face for Ultra mode |
| `src/scene/` | The Three.js assembly, its linkage geometry and the explode animation |
| `src/channels.ts` | Channel names, default limits and pulse-to-travel conversion |
| `src-tauri/` | The Rust desktop shell. It only opens the port and moves text. |
| `tests/` | Linkage, animation and interface checks |

## Desktop app

Install Node.js with npm, Rust MSVC, Visual Studio C++ build tools and WebView2. From this directory run `npm ci`, then `npm run tauri build -- --no-bundle`. The executable goes to src-tauri/target/release unless CARGO_TARGET_DIR is set. Use `npm run tauri dev` for desktop development. It starts the Vite server itself, so close any other `npm run dev` first.

## Test

Run `npm run build`, then `node tests/check.mjs` with Chrome and playwright-core installed locally (`npm install --no-save --package-lock=false playwright-core`). The test covers the simulator, the desktop port commands and the Web Serial path with fake ports, plus the notice in browsers without Web Serial. It does not access hardware. `node tests/joint.mjs` and `node tests/disassembly.mjs` check the linkage geometry and the explode timing.

Original Studio software uses the [project MIT license](../LICENSES/MIT.txt). See [credits](../THIRD_PARTY_NOTICES.md) for EyeMech and the separate firmware terms.

The [converted model](public/NOTICE.txt) retains CC BY-NC-SA 4.0. The [converter](tools/convert.py) takes the original MG90S A print file and requires Python and NumPy.
