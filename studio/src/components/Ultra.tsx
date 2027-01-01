import {useEffect, useRef, useState} from 'react'
import {startTracking} from '../tracking/face'

type Props = {
 onGaze: (x: number, y: number) => void
 onFail: (message: string) => void
}

// Ultra mode: shows the webcam and steers the gaze toward the largest face. The camera stays on only while this is mounted.
export function Ultra({onGaze, onFail}: Props) {
 const video = useRef<HTMLVideoElement>(null), latest = useRef({onGaze, onFail})
 const [state, setState] = useState('Starting camera')
 latest.current = {onGaze, onFail}
 useEffect(() => {
  let dead = false, stop: (() => void) | undefined
  startTracking(video.current!, (x, y) => {if (!dead) latest.current.onGaze(x, y)}, t => {if (!dead) setState(t)})
   .then(t => {if (dead) t.stop(); else stop = t.stop})
   .catch(e => {
    if (dead) return
    const denied = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
    latest.current.onFail(denied ? 'Camera permission was denied.' : e instanceof DOMException && e.name === 'NotFoundError' ? 'No camera found.' : String(e?.message ?? e))
   })
  return () => {dead = true; stop?.()}
 }, [])
 return <div className="ultra">
  <video ref={video} muted playsInline aria-label="Camera preview"/>
  <small role="status">{state}</small>
 </div>
}
