# USB protocol

The Windows client and Uno use newline-terminated ASCII at 115200 baud. The Uno accepts up to 31 characters before the terminator. Opening a serial port can reset the Uno. Close the desktop controller before connecting another serial client.

## Read-only inspection

| Request | Response |
| --- | --- |
| `?` | GAZE6 READY |
| R | Six rows of R, channel number and three pulse values |
| K | Timestamp, Live and six PWM tick values. Also refreshes the heartbeat. |

A lid row contains closed, zero and open. A gaze row contains low, center and high. Pulse values use microseconds. Telemetry reports PCA9685 ticks in physical channel order 0–5. The firmware reads the output registers back after a write. It has no position sensor.

## Commands that can move the mechanism

| Command | Effect |
| --- | --- |
| C | Hold gaze at center with lids closed |
| J h v | Manual gaze. Both logical coordinates range from 40 to 140. |
| B / O | Close lids / reopen at the current gaze |
| A | Begin random gaze and blinking |
| FRONT | Enter horizontal calibration with the lids open |
| L n | Set manual opening from 40 to 80 |
| D ch us | Preview a pulse on channels 0–4 while held or calibrating |
| N ch step | Nudge by 0, ±5 or ±20 µs |
| MARK ch slot us | Validate the last preview, write EEPROM and echo the confirmed position |
| E ch slot | Set a candidate endpoint in memory |
| SAVE | Persist the endpoint table while held |

For MARK, channel 0 accepts slots 0, 1 and 2. Lids use 0 for closed and 2 for open. The current pulse must equal the submitted mark. Watch for MARKED or INVALID. Vertical calibration uses N, E and SAVE.

## Timing and failure behavior

In manual or probe mode, about 1.5 seconds without a qualifying command returns the mechanism to center hold. Auto can continue independently of the PC. A driver communication error turns on the Uno LED and halts the program. The PCA9685 may keep its last output. Cut servo power before inspecting the hardware.
