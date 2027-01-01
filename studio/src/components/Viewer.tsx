import {names} from '../channels'
import {Assembly} from '../scene/Assembly'

const credit = 'EyeMech ε3.2 · MG90S A by Will Cogley / NM Robotics. Converted from 3MF, repositioned and animated for Oculven Studio. Servo bodies and motion are approximate. PCB clips omitted.\n\nCC BY-NC-SA 4.0\nhttps://creativecommons.org/licenses/by-nc-sa/4.0/'

type Props = {
 ch: number
 sim: boolean
 spread: boolean
 blinkId: number
 pose: number[]
 onExplode: () => void
 onPick: (i: number) => void
}

export function Viewer({ch, sim, spread, blinkId, pose, onExplode, onPick}: Props) {
 return <article>
  <div className="line">
   <code><strong>EyeMech ε3.2</strong> &nbsp; / &nbsp; {ch < 0 ? 'Assembly' : names[ch]}</code>
   <button onClick={onExplode}>{spread ? '− Assemble' : '+ Explode'}</button>
  </div>
  <Assembly blinkId={blinkId} pose={pose} selected={ch} explode={spread} pick={onPick}/>
  <div className="line caption">
   <code>Drag to rotate · Scroll to zoom</code>
   <button className="credit" onClick={() => alert(credit)}>{sim ? 'MG90S A · 3MF' : 'PWM readback'} ⓘ</button>
  </div>
 </article>
}
