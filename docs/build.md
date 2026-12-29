# Build and run

Use a Windows PC for the WPF app. The Uno sketch can also be compiled separately on a machine running Arduino CLI. The repository does not require an account or a cloud agent to build.

## Windows controller

The build script uses the classic .NET Framework C# compiler and WPF assemblies. The local build used the 64-bit v4.0.30319 framework directory on Windows. It does not use the modern dotnet CLI.

In Command Prompt, from the repository root, run

```bat
scripts\build.cmd
build\EyeGaze.exe
```

The script builds a Windows executable and runs its offline self-test. Exit code 0 indicates success. The executable needs write access beside itself to save EyeDesk.settings. Do not share that file as a substitute for calibration.

To create a static sample preview without a board, run

```bat
build\EyeGaze.exe --preview build\preview.png
```

## Arduino Uno R3

Install [Arduino CLI](https://github.com/arduino/arduino-cli/releases/tag/v1.6.1). The following versions match the local build.

```sh
arduino-cli core update-index
arduino-cli core install arduino:avr@1.8.8
arduino-cli lib install "Adafruit BusIO@1.17.4" "Adafruit PWM Servo Driver Library@3.0.3"
arduino-cli compile --fqbn arduino:avr:uno firmware/EyeGaze
arduino-cli board list
```

The compile command does not flash the board. Close serial monitors and other controllers. With external servo power off, identify the actual Uno port before uploading. The following Windows example uses COM4. Replace it if your device uses another port. Uploading replaces the current sketch.

```bat
arduino-cli upload --fqbn arduino:avr:uno --port COM4 --verify firmware\EyeGaze
```

Alternatively, open [EyeGaze.ino](../firmware/EyeGaze/EyeGaze.ino) in the Arduino IDE, install the same libraries, and choose Arduino Uno and the detected port.

## Connect

1. Check the [wiring](hardware.md) with power disconnected.
2. Launch the Windows client, select the serial port and choose **Connect**. Do not open a second serial client.
3. Confirm the controller connects and enters hold. The expected firmware greeting is **GAZE6 READY**.
4. Follow the [calibration sequence](calibration.md) before testing automatic motion.

## Offline verification

Run `python scripts/check.py` from the repository root with Python 3. No third-party Python packages are required. The [CI workflow](../.github/workflows/checks.yml) separates Windows software tests from firmware compilation. Neither job requires a physical board.

| Symptom | Check |
| --- | --- |
| No serial ports | Verify the USB data cable, Windows Device Manager and driver for the USB bridge. |
| Access denied | Close the application that already owns the port. |
| No firmware reply | Verify the sketch version, port and 115200 baud. |
| PCA9685 error | Disconnect servo power. Check address 0x40, logic power, common ground and A4/A5. |
| Preview moves but hardware does not | Check servo power, orientation, linkage and individual channels. A PWM register value cannot confirm physical motion. |
