# Oculven

*Eyes brought to life through motion.*

Control a six-servo animatronic eye mechanism from Windows using an Arduino Uno R3 and a PCA9685. Drag the joystick to steer both eyes, hold to blink, or switch to automatic gaze. Tune each eyelid from the desktop and save its travel limits directly to the Uno.

[Build and run](docs/build.md) · [Wire the hardware](docs/hardware.md) · [Calibrate](docs/calibration.md) · [Serial protocol](docs/protocol.md) · [Licensing](LICENSE.md)

![Oculven Studio showing the gaze joystick, mode switch, lid opening slider, the 3D EyeMech assembly and six motor calibration channels](docs/studio.png)

*Oculven Studio in simulator mode. USB control works in Chrome and Edge and in the Windows desktop app. The mechanism has no physical position sensors.*

## Why individual calibration matters

The first controller assumed that the same neutral command would close every lid. On the physical build, the preview showed a complete blink while the eyelids still had a gap. The right upper lid opened toward a larger pulse and the right lower lid opened toward a smaller one.

Oculven stores separate open and closed positions for each lid. The same blink command can now drive two servos in opposite directions. You can adjust a single lid without recompiling the sketch.

## What runs where

| Component | Responsibility |
| --- | --- |
| [Windows controller](controller/EyeGaze.cs) · C# / WPF | Renders the joystick and eyes, edits calibration values and displays the six driver readings |
| [Uno firmware](firmware/EyeGaze/EyeGaze.ino) · Arduino C++ | Maps gaze to servo pulses, coordinates blinks, validates marks and stores them in EEPROM |
| PCA9685 · I²C | Generates six PWM outputs at 50 Hz and exposes register values for readback |

```mermaid
flowchart LR
    PC["Windows · WPF"] <-->|USB serial · 115200| UNO["Uno R3"]
    UNO <-->|I²C · 0x40| PWM["PCA9685"]
    PWM --> G["0 and 5 · Gaze"]
    PWM --> L["1 through 4 · Eyelids"]
    UNO --- E["EEPROM · Limits"]
```

## Choose a controller

Use [Oculven Studio](studio/README.md) for the interactive Three.js assembly, or the classic WPF app below. Studio runs in Chrome or Edge, with an offline simulator, and also as a Windows desktop app. Close one controller before connecting another to USB.

To run Studio in a browser, install Node.js and run these commands.

```bat
cd studio
npm ci
npm run dev
```

Open the address Vite prints, usually `http://localhost:5173`. Choose Connect to pick the Uno in the browser's port dialog. See the [Studio guide](studio/README.md) for the desktop build and details.

## Start with the classic desktop app

![Classic WPF controller with a 3D joystick, two rendered eyes and motor calibration controls](docs/controller.png)

*Offline preview rendered by the classic Windows app with sample driver values.*

On Windows with the .NET Framework 4.x compiler and WPF installed, run these commands from the repository root in Command Prompt.

```bat
scripts\build.cmd
build\EyeGaze.exe
```

You can inspect the interface offline. For physical movement, follow the [firmware build](docs/build.md#arduino-uno-r3) and [first motion checklist](docs/hardware.md#first-motion). Connecting can reset the board and issue a closed-lid command. Keep the servo supply off until the wiring and linkage clearance are checked.

## Controls

| Control | Action |
| --- | --- |
| Manual | Drag to look around. Release to face forward. |
| Space or Hold to blink | Close the lids while held. Release to reopen in manual mode. |
| Auto | Choose random gaze and blink actions on the Uno. |
| Hold closed | Center both gaze axes and command the stored closed positions. |
| Front motor | Set left, center and right on channel 0. |
| Calibrate eyelids | Preview and save open and closed marks independently for channels 1–4. |

## Verification

The [offline checks](scripts/check.py) compare the serial handshake, baud rate, channel mapping and default endpoints across both programs. The Windows build also tests the lid preview and the guard against saving an unmarked adjustment.

The prototype was tested with an Uno R3, six MG90S servos and a PCA9685. [Engineering notes](docs/engineering.md) explain what the driver readback verified and what still requires a physical check.

## Origin and licensing

Oculven is built on **EyeMech ε3.2** by **Will Cogley** ([official EyeMech page](https://willcogley.notion.site/?p=1af24779b64d80b19edfdd795d4b90e5&pm=c), [NM Robotics](https://nmrobotics.com/)). He designed the mechanism and wrote the original MicroPython movement code. Oculven adds the Windows controller, Uno/PCA9685 port, serial interface and calibration workflow. This is an independent adaptation.

The independent desktop controller and project tooling are available under MIT. Oculven Studio loads a model derived from Will Cogley's printable parts, which stays under CC BY-NC-SA 4.0 and is not for commercial use. The adapted firmware retains **CC BY-NC-SA 4.0**, including its noncommercial restriction. Read the [license map](LICENSE.md) and [credits](THIRD_PARTY_NOTICES.md) before reuse.

See [Contributing](CONTRIBUTING.md) for test expectations and change guidelines.
