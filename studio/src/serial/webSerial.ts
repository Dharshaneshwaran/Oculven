import type {Transport} from './transport'

// Chrome and Edge on desktop. Needs localhost or HTTPS.
export const supported = 'serial' in navigator

// Same rule as the Rust shell: the Uno only understands these characters, 31 at most.
const command = /^[A-Z0-9 ?-]{0,31}$/

// Must run directly from a click. The browser shows its own port picker.
export const requestPort = () => navigator.serial.requestPort()

export function webTransport(port: SerialPort): Transport {
 const encoder = new TextEncoder(), decoder = new TextDecoder()
 let buffer = '', failure: unknown
 let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
 let writer: WritableStreamDefaultWriter<Uint8Array> | undefined
 let pump: Promise<void> | undefined
 return {
  async open() {
   await port.open({baudRate: 115200})
   await port.setSignals({dataTerminalReady: true})
   writer = port.writable!.getWriter()
   const source = reader = port.readable!.getReader()
   pump = (async () => {
    try {
     for (;;) {
      const {value, done} = await source.read()
      if (done) return
      buffer += decoder.decode(value, {stream: true})
     }
    } catch (e) {
     failure = e
    } finally {
     source.releaseLock()
    }
   })()
  },
  async exchange(lines) {
   if (failure) throw failure
   if (!lines.every(line => command.test(line))) throw Error('Invalid command')
   if (lines.length) await writer!.write(encoder.encode(lines.map(line => line + '\n').join('')))
   const data = buffer
   buffer = ''
   return data
  },
  async close() {
   // The cable may already be unplugged, so every step tolerates failure.
   await reader?.cancel().catch(() => {})
   await pump
   await writer?.close().catch(() => {})
   await port.close().catch(() => {})
  }
 }
}
