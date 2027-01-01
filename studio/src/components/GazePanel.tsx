import {Joystick} from './Joystick'
import {Ultra} from './Ultra'

type Props = {
 mode: string
 pose: number[]
 flip: boolean[]
 opening: number
 onMode: (mode: string) => void
 onSteer: (x: number, y: number) => void
 onFlip: (axis: number) => void
 onOpening: (n: number) => void
 onBlink: () => void
 onBlinkEnd: () => void
 onFollow: (x: number, y: number) => void
 onCameraFail: (message: string) => void
}

export function GazePanel({mode, pose, flip, opening, onMode, onSteer, onFlip, onOpening, onBlink, onBlinkEnd, onFollow, onCameraFail}: Props) {
 return <>
  <h1>Gaze <em>control</em></h1>
  <p>Drag the stick to look around. Release to center.</p>
  <div className="tabs">{['Manual', 'Auto', 'Closed', 'Ultra'].map(m => <button key={m} className={mode === m ? 'active' : ''} onClick={() => onMode(m)}>{m}</button>)}</div>
  {mode === 'Ultra' && <Ultra onGaze={onFollow} onFail={onCameraFail}/>}
  <div className="stickrow">
   <Joystick x={pose[0]} y={pose[5]} flip={flip} onSteer={onSteer}/>
   <div className="axes">
    <div className="coords">{[0, 5].map((i, k) => <div key={i}><code>{k ? 'Y' : 'X'}</code><output>{Math.round(pose[i] * 100)}%</output></div>)}</div>
    {['X', 'Y'].map((axis, i) => <label key={axis}><input type="checkbox" checked={flip[i]} onChange={() => onFlip(i)}/> Reverse {axis}</label>)}
   </div>
  </div>
  <label className="line">Lid opening <code>{opening}</code></label>
  <input aria-label="Opening" type="range" min="40" max="80" value={opening} onChange={e => onOpening(+e.target.value)}/>
  <button className="dark wide"
   onPointerDown={e => {e.currentTarget.setPointerCapture(e.pointerId); onBlink()}}
   onLostPointerCapture={onBlinkEnd}
   onKeyDown={e => {if (e.key === ' ' && !e.repeat) onBlink()}}
   onKeyUp={e => {if (e.key === ' ') onBlinkEnd()}}>Hold to blink</button>
 </>
}
