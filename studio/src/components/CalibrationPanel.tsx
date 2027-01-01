import {names} from '../channels'

type Props = {
 ch: number
 sim: boolean
 live: boolean
 busy: boolean
 armed: boolean
 pulse: number | null
 row: number[]
 onBack: () => void
 onBegin: () => void
 onPreview: (us: number) => void
 onNudge: (step: number) => void
 onMark: (slot: number) => void
 onSave: () => void
}

export function CalibrationPanel({ch, sim, live, busy, armed, pulse, row, onBack, onBegin, onPreview, onNudge, onMark, onSave}: Props) {
 const gaze = ch === 0 || ch === 5
 return <>
  <button className="back" onClick={onBack}>← Gaze control</button>
  <h2>{names[ch]}</h2>
  <p>{sim ? 'Preview only. No changes are written.' : ch === 0 ? 'Starting opens the lids and centers gaze.' : 'Starting centers gaze and closes both eyes.'}</p>
  {!armed ? <button className="dark wide" onClick={onBegin} disabled={busy}>Start calibration</button> : <>
   <h3>{pulse} µs</h3>
   {ch !== 5 && <input aria-label="Pulse" type="range" min="1000" max="2000" step="5" value={pulse ?? 1500} onChange={e => onPreview(+e.target.value)}/>}
   <div className="steps">{[-20, -5, 5, 20].map(n => <button key={n} onClick={() => onNudge(n)}>{n > 0 ? '+' : ''}{n}</button>)}</div>
   {row.map((v, i) => v !== 0 && <button className="line mark" key={i} disabled={!live || pulse === null} onClick={() => onMark(i)}>Mark {(gaze ? ['low', 'center', 'high'] : ['closed', '', 'open'])[i]}<code>{v} µs</code></button>)}
   {ch === 5 && <button className="dark wide" disabled={!live} onClick={onSave}>Hold closed &amp; save</button>}
  </>}
 </>
}
