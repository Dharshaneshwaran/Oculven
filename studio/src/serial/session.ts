import type {Transport} from './transport'

let link: Transport | undefined
let active = false, ready = false, queue: string[] = [], timer = 0

// Queues one command. Repeated D, J and L commands replace the previous one so only the latest position is sent.
export function send(line: string) {
 if (!ready) return
 const key = line.startsWith('D ') ? line.slice(0, 4) : line.slice(0, 2)
 if (['D ', 'J ', 'L '].includes(key.slice(0, 2)) && queue.at(-1)?.startsWith(key)) queue.pop()
 queue.push(line)
}

export async function stop() {
 active = false
 ready = false
 clearTimeout(timer)
 queue = []
 const closing = link
 link = undefined
 await closing?.close()
}

// Runs the GAZE6 handshake, reads the six calibration rows, then polls telemetry until stop() or an error.
export async function connect(transport: Transport, onLine: (s: string) => void, onError: (s: string) => void) {
 let pending = '', last = Date.now(), started = last, ping = 0, identified = false
 const channels = new Set<number>()
 async function cycle() {
  try {
   if (!active) return
   const now = Date.now()
   if (ready ? now - last > 2400 : now - started > 6500) throw Error('No response from GAZE6')
   if (now - ping > 400) {
    queue.push(identified ? 'K' : '?')
    ping = now
   }
   pending += await transport.exchange(queue.splice(0, 2))
   if (!active) return
   const rows = pending.split('\n')
   pending = rows.pop()!
   for (const text of rows) {
    const line = text.trim()
    if (line === 'GAZE6 READY' && ready) throw Error('Uno restarted. Reconnect to reload calibration.')
    if (line === 'GAZE6 READY' && !identified) {
     identified = true
     queue.push('R')
    }
    if (!identified) continue
    if (/^R [0-5] \d+ \d+ \d+$/.test(line)) channels.add(+line[2])
    if (/^\d+ ms \w+( \d+){6}$/.test(line)) {
     last = Date.now()
     if (channels.size === 6 && !ready) {
      ready = true
      onLine('ONLINE')
     }
    }
    onLine(line)
   }
   timer = window.setTimeout(cycle, 24)
  } catch (e) {
   await stop()
   onError(String(e))
  }
 }
 try {
  await transport.open()
  link = transport
  active = true
  cycle()
 } catch (e) {
  await transport.close()
  onError(String(e))
 }
}
