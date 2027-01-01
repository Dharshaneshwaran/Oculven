import {names} from '../channels'

type Props = {
 ch: number
 pose: number[]
 busy: boolean
 onPick: (i: number) => void
}

export function ChannelNav({ch, pose, busy, onPick}: Props) {
 return <footer>
  <div className="line"><b>Motor calibration</b><span>Select a channel to adjust travel</span></div>
  <nav>{names.map((name, i) => <button className={ch === i ? 'chosen' : ''} key={i} onClick={() => onPick(i)} disabled={busy}>
   <div className="channel"><code>CH 0{i}</code><span>↗</span></div>
   <div>{name}</div>
   <div className="travel"><div style={{width: ((i === 0 || i === 5) ? (pose[i] + 1) / 2 : pose[i]) * 100 + '%'}}/></div>
  </button>)}</nav>
 </footer>
}
