import {FaceDetector, FilesetResolver} from '@mediapipe/tasks-vision'

// Follows the largest face seen by the webcam and reports where it is as gaze x, y in -1 to 1.
// x is positive when the person is on the right of the camera image (joystick right).
// y is positive when the person is high in the image.
export type Tracker = {video: HTMLVideoElement, stop: () => void}

const GAIN = 1.5      // Face offset from the image center is multiplied by this, so the eyes reach the edge before the face does.
const DEADZONE = .03
const SMOOTH = .35    // Share of the new reading that is taken each frame.
const LOST_MS = 1200  // Without a face for this long the gaze eases back to center.

let detector: Promise<FaceDetector> | undefined

function load() {
 detector ??= FilesetResolver.forVisionTasks('/mediapipe').then(async files => {
  const modelAssetPath = '/mediapipe/blaze_face_short_range.tflite'
  try {
   return await FaceDetector.createFromOptions(files, {baseOptions: {modelAssetPath, delegate: 'GPU'}, runningMode: 'VIDEO'})
  } catch {
   return FaceDetector.createFromOptions(files, {baseOptions: {modelAssetPath}, runningMode: 'VIDEO'})
  }
 })
 detector.catch(() => {detector = undefined})
 return detector
}

// Loads the detector ahead of time, while nothing is connected. Loading blocks the page for a moment, which would stall a live Uno link.
export function preload() {
 load().catch(() => {})
}

// Opens the camera and calls onGaze about every frame. onState reports what the user should be told.
export async function startTracking(
 video: HTMLVideoElement,
 onGaze: (x: number, y: number) => void,
 onState: (text: string) => void
): Promise<Tracker> {
 if (!navigator.mediaDevices?.getUserMedia) throw Error('This browser cannot open a camera here. Use localhost or HTTPS.')
 onState('Starting camera')
 const stream = await navigator.mediaDevices.getUserMedia({video: {width: 640, height: 480, facingMode: 'user'}, audio: false})
 let stopped = false, frame = 0, x = 0, y = 0, seen = performance.now(), lastTime = -1, shown = ''
 const release = () => {stopped = true; cancelAnimationFrame(frame); stream.getTracks().forEach(t => t.stop()); video.srcObject = null}
 try {
  video.srcObject = stream
  await video.play()
  onState('Loading face detector')
  const model = await load()
  if (stopped) return {video, stop: release}
  const say = (t: string) => {if (t !== shown) {shown = t; onState(t)}}
  const loop = () => {
   if (stopped) return
   frame = requestAnimationFrame(loop)
   if (video.readyState < 2 || video.currentTime === lastTime) return
   lastTime = video.currentTime
   const now = performance.now()
   const faces = model.detectForVideo(video, now).detections
   let best: {cx: number, cy: number, area: number} | undefined
   for (const f of faces) {
    const b = f.boundingBox
    if (!b) continue
    const area = b.width * b.height
    if (!best || area > best.area) best = {cx: b.originX + b.width / 2, cy: b.originY + b.height / 2, area}
   }
   let tx = 0, ty = 0
   if (best) {
    seen = now
    const nx = (best.cx / video.videoWidth - .5) * 2, ny = (best.cy / video.videoHeight - .5) * 2
    tx = Math.abs(nx) < DEADZONE ? 0 : nx * GAIN
    ty = Math.abs(ny) < DEADZONE ? 0 : -ny * GAIN
    say('Following a person')
   } else {
    say(now - seen > LOST_MS ? 'No person seen' : 'Following a person')
    if (now - seen <= LOST_MS) {tx = x; ty = y}
   }
   x += (Math.max(-1, Math.min(1, tx)) - x) * SMOOTH
   y += (Math.max(-1, Math.min(1, ty)) - y) * SMOOTH
   onGaze(x, y)
  }
  say('Looking for a person')
  loop()
 } catch (e) {
  release()
  throw e
 }
 return {video, stop: release}
}
