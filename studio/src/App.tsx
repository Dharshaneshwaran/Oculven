import {useEffect, useRef, useState} from 'react'
import {defaults, neutral, position} from './channels'
import {CalibrationPanel} from './components/CalibrationPanel'
import {ChannelNav} from './components/ChannelNav'
import {GazePanel} from './components/GazePanel'
import {Header} from './components/Header'
import {Viewer} from './components/Viewer'
import {connect, send, stop} from './serial/session'
import {native, ports, tauriTransport} from './serial/tauri'
import {preload} from './tracking/face'
import type {Transport} from './serial/transport'
import {requestPort, webTransport} from './serial/webSerial'

export function App() {
 const [ch, setCh] = useState(-1), [spread, expand] = useState(false), [mode, setMode] = useState('Manual')
 const [blinkId, triggerBlink] = useState(0)
 const [pose, setPose] = useState(neutral), [opening, openLids] = useState(80)
 const [list, setList] = useState<string[]>([]), [port, select] = useState(''), [status, setStatus] = useState('Simulator')
 const [note, say] = useState(''), [pulse, setPulse] = useState<number | null>(null), [armed, arm] = useState(false)
 const [table, setTable] = useState(defaults), [flip, reverse] = useState([false, false])
 const limits = useRef(defaults.map(r => r.slice())), selected = useRef(-1), ultra = useRef(false), seen = useRef(0), blinkUntil = useRef(0), blinkNow = useRef(() => {})
 ultra.current = mode === 'Ultra'
 const live = status === 'Connected', busy = status === 'Connecting', sim = status === 'Simulator'

 function refresh() {
  if (native) ports().then(setList).catch(e => say(String(e)))
 }
 useEffect(refresh, [])
 useEffect(() => {
  const timer = setTimeout(preload, 1500)
  return () => clearTimeout(timer)
 }, [])

 function pick(i: number) {
  selected.current = i
  setCh(i)
  setPulse(null)
  arm(false)
  say(live ? 'Selection does not stop motion. Use Closed to hold.' : '')
  if (!live) setMode('Manual')
  else if (ultra.current) setMode('Manual')
 }

 // Applies one line from the Uno: calibration rows, telemetry, mode changes and replies to marks.
 function receive(line: string) {
  const fields = line.split(' '), nums = fields.slice(1).map(Number)
  if (line === 'ONLINE') {
   setStatus('Connected')
   say('Driver readback · no physical sensors')
  }
  if (fields[0] === 'R' && nums.length === 4 && nums[0] >= 0 && nums[0] < 6) {
   limits.current[nums[0]] = nums.slice(1)
   setTable(limits.current.slice())
  }
  if (fields[1] === 'ms' && fields.length === 9) setPose(fields.slice(3).map((v, i) => position(+v * 4.88, limits.current[i])))
  if (['Center', 'Probe'].includes(fields[2])) setMode('Closed')
  if (fields[2] === 'Stick' && !ultra.current) setMode('Manual')
  if (line === 'Auto') setMode('Auto')
  if (fields[0] === 'P' && nums[0] === selected.current) {
   setPulse(nums[1])
   arm(true)
  }
  if (line === 'INVALID') say('Rejected by Uno. Check travel and direction.')
  if (line.startsWith('MARKED ') || line === 'SAVED') say('Saved to Uno')
  if (line === 'SET') say('Endpoint accepted. Save to Uno to persist.')
 }

 function reset(msg: string) {
  setStatus('Simulator')
  setPose(neutral)
  setTable(defaults)
  limits.current = defaults.map(r => r.slice())
  pick(-1)
  say(msg)
 }

 // The desktop shell lists ports in the header. A browser asks for one here, which must happen straight from the click.
 async function toggle() {
  if (live) {
   await stop()
   reset('Disconnected. Auto can continue on the Uno.')
   return
  }
  let link: Transport, label: string
  if (native) {
   if (!port) {
    refresh()
    say('Select a USB port first.')
    return
   }
   link = tauriTransport(port)
   label = port
  } else {
   try {
    link = webTransport(await requestPort())
   } catch (e) {
    say(e instanceof DOMException && e.name === 'NotFoundError' ? 'No port selected.' : String(e))
    return
   }
   label = 'the selected port'
  }
  if (!window.confirm('Opening ' + label + ' can reset the Uno and close both lids. Is servo power off and the other controller closed?')) return
  pick(-1)
  setStatus('Connecting')
  connect(link, receive, reset)
 }

 function steer(x: number, y: number) {
  if (busy) return
  setMode('Manual')
  if (sim) setPose([x, 1, 1, 1, 1, y].map((v, i) => i && i < 5 ? opening / 80 : v))
  send('J ' + Math.round(90 + 50 * x) + ' ' + Math.round(90 + 50 * y))
 }

 // Ultra mode. Steers from the camera without leaving Ultra. The Uno stops following after about 1.5 s without J commands, so this is called every frame.
 function follow(x: number, y: number) {
  if (busy) return
  seen.current = performance.now()
  // A J command would reopen the lids, so hold gaze commands while a blink is in progress.
  if (seen.current < blinkUntil.current) return
  const sx = flip[0] ? -x : x, sy = flip[1] ? -y : y
  if (sim) setPose([sx, 1, 1, 1, 1, sy].map((v, i) => i && i < 5 ? opening / 80 : v))
  send('J ' + Math.round(90 + 50 * sx) + ' ' + Math.round(90 + 50 * sy))
 }

 // Ultra blinks at random like a person: about every 2.5 to 6 s, and one time in six twice in a row. Waits for the camera to be tracking first.
 useEffect(() => {
  if (mode !== 'Ultra') return
  let timer = 0
  const wait = (ms: number, next: () => void) => {timer = window.setTimeout(next, ms)}
  const schedule = () => wait(2500 + Math.random() * 3500, () => {
   if (performance.now() - seen.current > 500) return schedule()
   blinkNow.current()
   if (Math.random() < 1 / 6) wait(320, () => {blinkNow.current(); schedule()})
   else schedule()
  })
  schedule()
  return () => clearTimeout(timer)
 }, [mode])

 function cameraFailed(msg: string) {
  setMode('Manual')
  say(msg)
 }

 useEffect(() => {
  if (!sim || mode !== 'Auto') return
  const timer = setInterval(() => setPose([Math.random() * 1.5 - .75, 1, 1, 1, 1, Math.random() - .5]), 950)
  return () => clearInterval(timer)
 }, [sim, mode])

 function chooseMode(m: string) {
  if (m === 'Manual') return steer(0, 0)
  setMode(m)
  if (m === 'Ultra') return
  send(m === 'Auto' ? 'A' : 'C')
  if (sim && m === 'Closed') setPose([0, 0, 0, 0, 0, 0])
 }

 function setOpening(n: number) {
  openLids(n)
  send('L ' + n)
  if (sim && mode === 'Manual') setPose(p => p.map((v, i) => i && i < 5 ? n / 80 : v))
 }

 function blink() {
  if (busy) return
  if (ultra.current) blinkUntil.current = performance.now() + 180
  triggerBlink(id => id + 1)
  if (!ultra.current) setMode('Manual')
  send('B')
  if (sim) setPose(p => [p[0], 0, 0, 0, 0, p[5]])
 }
 blinkNow.current = blink

 function preview(n: number) {
  if (sim) {
   setPulse(n)
   setPose(p => p.map((v, i) => i === ch ? position(n, table[ch]) : v))
  } else if (ch !== 5) send('D ' + ch + ' ' + n)
 }

 function nudge(n: number) {
  if (live) send('N ' + ch + ' ' + n)
  else preview(Math.max(1000, Math.min(2000, (pulse ?? 1500) + n)))
 }

 function begin() {
  if (sim) {
   arm(true)
   setPose(ch === 0 ? neutral : [0, 0, 0, 0, 0, 0])
   preview(ch === 0 || ch === 5 ? table[ch][1] : table[ch][0])
   return
  }
  if (ch === 0) send('FRONT')
  else {
   send('C')
   send('N ' + ch + ' 0')
  }
  say('Use small steps. Stop if the linkage binds.')
 }

 return <main>
  <Header status={status} live={live} busy={busy} list={list} port={port} onPort={select} onRefresh={refresh} onToggle={toggle}/>
  <section>
   <aside>
    {ch < 0
     ? <GazePanel mode={mode} pose={pose} flip={flip} opening={opening} onMode={chooseMode} onSteer={steer}
       onFlip={i => reverse(flip.map((v, k) => k === i ? !v : v))} onOpening={setOpening} onBlink={blink} onBlinkEnd={() => {if (!ultra.current) steer(pose[0], pose[5])}} onFollow={follow} onCameraFail={cameraFailed}/>
     : <CalibrationPanel ch={ch} sim={sim} live={live} busy={busy} armed={armed} pulse={pulse} row={table[ch]}
       onBack={() => pick(-1)} onBegin={begin} onPreview={preview} onNudge={nudge}
       onMark={slot => send(ch === 5 ? 'E 5 ' + slot : 'MARK ' + ch + ' ' + slot + ' ' + pulse)}
       onSave={() => {send('C'); send('SAVE'); arm(false)}}/>}
    {note && <small role="status">{note}</small>}
   </aside>
   <Viewer ch={ch} sim={sim} spread={spread} blinkId={blinkId} pose={pose} onExplode={() => expand(!spread)} onPick={pick}/>
  </section>
  <ChannelNav ch={ch} pose={pose} busy={busy} onPick={pick}/>
 </main>
}
