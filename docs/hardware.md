# Wiring and first motion

## Hardware on the prototype

| Part | Role |
| --- | --- |
| Arduino Uno R3, ATmega328P | Runs the motion loop and stores calibration |
| PCA9685 breakout at 0x40 | Six outputs at 50 Hz, I²C at 400 kHz |
| Six MG90S servos | Two shared gaze axes and four independent eyelids |
| External regulated 5 V supply | Servo power. Size for simultaneous current under load. |
| Windows PC and a USB data cable | Joystick input, calibration and serial monitoring |

The prototype used a CH340 USB interface. Other Uno R3 interfaces can enumerate under different COM ports. A COM number alone cannot identify a board.

## Wiring

Disconnect power before wiring. Match the printed pin labels on your breakout. The [Adafruit hookup guide](https://learn.adafruit.com/16-channel-pwm-servo-driver/hooking-it-up) illustrates the two power inputs.

| From | To |
| --- | --- |
| Uno 5V | PCA9685 VCC logic |
| Uno GND | PCA9685 GND |
| Uno A4 | SDA |
| Uno A5 | SCL |
| External regulated +5 V | V+ servo terminal |
| External negative | GND, common with the Uno |
| Servo brown / red / orange | GND / V+ / PWM |

Keep the positive logic and servo rails separate. Do not power six servos from the Uno 5V pin. This build uses USB control and requires no external joystick switches.

## Channel map

| Output | Motor | Role |
| ---: | --- | --- |
| 0 | Front center | Shared horizontal gaze |
| 1 | Right upper lid | Closes toward smaller pulses |
| 2 | Right lower lid | Closes toward larger pulses |
| 3 | Left upper lid | Closes toward larger pulses |
| 4 | Left lower lid | Closes toward smaller pulses |
| 5 | Rear center | Shared vertical gaze |

Directions describe the measured prototype. Verify them on your assembly. The original Pico pin numbers and the PCA9685 channel numbers are different.

## First motion

1. Leave the linkages detached and external servo power off. Check every connector, ground and polarity.
2. Connect USB, load the [Uno sketch](../firmware/EyeGaze/EyeGaze.ino) and connect the controller. Expect **Hold closed**. Startup can command a saved endpoint immediately.
3. Keep hands clear. Enable the servo supply and check free movement. If a motor stalls, heats up or buzzes continuously, switch off servo power.
4. Switch off power before attaching horns. With the mechanism centered, the eyes should face forward and the lids should meet without being forced together.
5. Follow the [calibration guide](calibration.md). Test manual motion before Auto.

**Hold closed**, Esc and disconnect can all command movement. Use the physical servo power switch to cut power.
