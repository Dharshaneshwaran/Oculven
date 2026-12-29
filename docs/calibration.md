# Calibrating the six motors

The saved endpoints describe a physical assembly. Replacing a horn or changing the linkage can invalidate them. Check the [channel map](hardware.md) before adjusting anything.

## Eyelids

1. Open **Calibrate eyelids**. Each slider controls one lid. Moving a slider previews the command on the mechanism.
2. Move one lid in small steps. Use **−5** or **+5** for fine adjustment. Watch the lid itself.
3. At a comfortable opening, choose **Mark open**. When the lid meets its partner without pressing against it, choose **Mark closed**. Wait for the Uno confirmation after each mark.
4. Repeat for all four lids. Use **Test open** and **Test closed** to compare both eyes. **Back to joystick** returns to hold. Unmarked adjustments are discarded.

The panel spans 1000–2000 µs. The firmware requires at least 30 µs between each lid’s open and closed marks and checks the direction for that channel. The allowed slider range is not a guarantee of safe mechanical travel. If the lid moves the wrong way, stop and check the channel and horn alignment.

## Front motor · channel 0

Open **Front motor**. The lids open for visibility. Mark the forward gaze with **Mark center**, then mark comfortable **left** and **right** positions. Use **Reverse X** if the directions are reversed. Test each mark individually. The panel saves marks on the Uno and keeps direction preferences on the PC.

## Rear motor · channel 5

Open **Gaze limits** in the main window. Choose **Hold closed** and select the vertical gaze motor. Nudge the position, assign **Low**, **Center** or **High**, then choose **Save gaze**. Mark each position before switching channels. The numeric center must be 1200–1800 µs and have at least 30 µs of travel on either side.

## Where the settings live

| Location | Contents |
| --- | --- |
| Uno EEPROM | Six endpoint rows, checked on startup |
| EyeDesk.settings beside the app | Opening and direction preferences |
| Firmware defaults | Fallback values when stored data is missing or invalid |

The controller reads the active values from the board. The firmware can save all six rows together, so finish one calibration before starting another. Do not copy another build’s endpoints blindly.

## Diagnosing an incomplete blink

Hold **Space** in Manual. If the gap remains, compare **Hold closed** with the physical mechanism. A gap while held points away from blink duration as the sole cause. Check the actual horn, connector orientation, linkage clearance and saved marks. If holding closes both lids completely but Auto does not, compare the movement time with the 100 ms automatic close interval. The preview cannot sense physical contact.

![Gaze limits view with endpoint controls](limits.png)
