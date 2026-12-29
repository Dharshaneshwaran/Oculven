# Contributing

Start with a small, reproducible behavior. For example, describe which channel changed, the command, the expected motion and the observed motion. Label whether evidence comes from software, driver readback or a physical observation.

## Before proposing a change

- Build the application and firmware using the [build guide](docs/build.md).
- Run the offline checks and describe any physical test separately. Never run motor commands on a shared CI runner.
- For protocol changes, update both implementations and [the command reference](docs/protocol.md). Keep the board handshake compatible or explicitly change it in both places.
- For calibration changes, exercise reversed eyelids, invalid endpoint order, cancellation and reconnect behavior.
- Leave personal settings, compiled programs, installers, logs and upstream CAD bundles out of version control.
- Check the [license map](LICENSE.md). Keep the upstream author and change notices with adapted files.

A useful pull request includes the problem, the smallest change that addresses it, the test results and any remaining hardware limitations.
