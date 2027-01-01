import {useRef} from 'react'

type Props = {
 x: number
 y: number
 flip: boolean[]
 onSteer: (x: number, y: number) => void
}

// Drag, or hold the arrow keys, to steer. Releasing returns to center.
export function Joystick({x, y, flip, onSteer}: Props) {
 const drag = useRef(false)
 const sign = [flip[0] ? -1 : 1, flip[1] ? -1 : 1]
 function point(e: React.PointerEvent) {
  const rect = e.currentTarget.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width * 2 - 1, py = 1 - (e.clientY - rect.top) / rect.height * 2
  const r = Math.max(1, Math.hypot(px, py))
  onSteer(px / r * sign[0], py / r * sign[1])
 }
 return <div className="stick" title="Drag or hold arrow keys to steer" tabIndex={0} aria-label="Gaze joystick, use arrow keys"
  onKeyDown={e => {
   if (!e.key.startsWith('Arrow')) return
   e.preventDefault()
   if (!e.repeat) onSteer((Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')) * sign[0], (Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')) * sign[1])
  }}
  onKeyUp={e => {if (e.key.startsWith('Arrow')) onSteer(0, 0)}}
  onPointerDown={e => {drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); point(e)}}
  onPointerMove={e => {if (drag.current) point(e)}}
  onLostPointerCapture={() => {drag.current = false; onSteer(0, 0)}}>
  <b style={{left: 50 + x * 40 + '%', top: 50 - y * 40 + '%'}}/>
 </div>
}
