# Engineering notes

## Scope of the adaptation

Will Cogley’s EyeMech ε3.2 reference uses a Pico, six PWM pins, analog controls and switches. This build uses an Uno R3, a PCA9685 and a Windows application. The Uno handles automatic gaze locally. The desktop controller sends targets and displays register readback.

The logical axis order is horizontal, vertical, upper left, lower left, upper right, lower right. The physical channel array is **0, 5, 3, 4, 1, 2**. Keeping these separate lets the firmware preserve the original lid-following equations while matching the prototype wiring.

## Lid tracking

Vertical gaze ranges from 40 to 140 in logical units. Let `p = (vertical - 40) / 100`. The upper lids move from their open target toward closed by `0.8 × (1 − p)`. The lower lids move toward closed by `0.4 × p`. A blink commands each lid’s own closed endpoint without changing either gaze channel.

The automatic loop retains three choices from the original movement code. A blink waits 100 ms. A blink followed by a gaze waits another 300–1000 ms. A gaze without a blink waits 200–400 ms. Consecutive blink choices can keep the lids closed longer. Individual pulse widths depend on calibration.

## The calibration bug

The first desktop preview used the absolute distance from the closed mark. A pulse past the closed point could appear to open the virtual eye. The current renderer uses the signed fraction `(reading − closed) / (open − closed)`, clamped to 0–1. This works with increasing and decreasing pulse ranges.

On the prototype, a one-channel test then isolated the right upper lid. The two right-side slider tests revealed opposite directions from the earlier mapping. Each lid now has its own endpoints. A mark is applied only when the submitted pulse matches the current preview and passes the firmware constraints.

## What was measured

| Check | Evidence | Limit |
| --- | --- | --- |
| Isolated outputs | A six-channel diagnostic ran one servo at a time. The builder confirmed motion on all six. | Does not establish safe endpoints under load. |
| Driver update latency | An earlier comparison of 20 serial jumps per build averaged 19.3 ms before batching and 9.1 ms afterward. | Windows command-to-readback timing with servo power off. No shaft speed was measured. |
| EyeGaze mapping | The Uno reported channel 0 at 250, 307 and 364 ticks while channels 1–5 stayed constant during the three probes. | Confirms register changes only. |
| Stored values | The firmware returned all six rows after a reconnect. | Values are specific to the assembled prototype. |

## Known limits

There is no camera, encoder or force feedback loop. The PC cannot tell whether a horn slipped or a lid hit a mechanical stop. The app may show a valid target while a linkage remains misaligned. Serial timeout behavior and EEPROM commands are described in the [protocol reference](protocol.md).
