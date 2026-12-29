# Credits and dependencies

## EyeMech ε3.2

**Will Cogley** ([NM Robotics](https://nmrobotics.com/), [official EyeMech page](https://willcogley.notion.site/?p=1af24779b64d80b19edfdd795d4b90e5&pm=c)) created the original EyeMech design and MicroPython program, `EyeMechEpsilon3.py`. The [supplied license](LICENSES/EyeMech-original.txt) specifies [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

Oculven contributors ported the movement logic from Pico MicroPython to Arduino C++, replaced direct PWM with a PCA9685, remapped six outputs and added USB serial control, driver readback and EEPROM calibration. The adapted sketch retains the original terms. Oculven Studio also uses a 3D model converted from his "EyeMech ε3.2 MG90s - A.3mf" print file. Changes: the parts were converted to a binary format, reassembled with adjusted mounts, and PCB holders were omitted. No endorsement by Will Cogley is implied.

The original board documentation credits [@suzan_works](https://oshwlab.com/suzan_works/rp2040_pico-compatible_maigifu_2). This Uno build uses different electronics. The source package excludes the original CAD, PCB files and Python distribution.

## Build dependencies

- [Adafruit PWM Servo Driver Library](https://github.com/adafruit/Adafruit-PWM-Servo-Driver-Library) · [BSD notice](LICENSES/Adafruit-PWM.txt)
- [Adafruit BusIO](https://github.com/adafruit/Adafruit_BusIO) · [MIT notice](LICENSES/Adafruit-BusIO.txt)
- [Arduino AVR Boards](https://github.com/arduino/ArduinoCore-avr), [Arduino CLI](https://github.com/arduino/arduino-cli) and Microsoft .NET Framework are installed separately. Their source and binaries are excluded from this package.
