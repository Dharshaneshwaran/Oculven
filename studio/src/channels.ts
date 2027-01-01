export const names = ['Horizontal', 'Left upper', 'Left lower', 'Right upper', 'Right lower', 'Vertical']

// Pose with the eyes forward and the lids open. Gaze channels (0, 5) span -1 to 1. Lid channels span 0 to 1.
export const neutral = [0, 1, 1, 1, 1, 0]

// Pulse widths in microseconds. Must match the firmware defaults. Gaze rows are low, center, high. Lid rows are closed, 0, open.
export const defaults = [[1222, 1500, 1778], [1410, 0, 2000], [2000, 0, 1000], [2000, 0, 1159], [1000, 0, 1814], [1222, 1500, 1778]]

// Converts a pulse width to the 0 to 1 (lid) or -1 to 1 (gaze) travel shown in the model.
export function position(us: number, row: number[]) {
 const [lo, mid, hi] = row
 return mid ? Math.max(-1, Math.min(1, (us - mid) / (us < mid ? mid - lo : hi - mid))) : Math.max(0, Math.min(1, (us - lo) / (hi - lo)))
}
