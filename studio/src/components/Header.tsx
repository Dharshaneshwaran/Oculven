import {native} from '../serial/tauri'
import {supported} from '../serial/webSerial'

type Props = {
 status: string
 live: boolean
 busy: boolean
 list: string[]
 port: string
 onPort: (name: string) => void
 onRefresh: () => void
 onToggle: () => void
}

export function Header({status, live, busy, list, port, onPort, onRefresh, onToggle}: Props) {
 return <header>
  <div className="brand">
   <svg viewBox="0 0 40 30" width="36"><path d="M1 15Q20 -11 39 15Q20 41 1 15Z" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="20" cy="15" r="8"/><circle cx="23" cy="12" r="2" fill="white"/></svg>
   Oculven
  </div>
  <span className="sub">Studio</span>
  <div className="connection">
   <i className={live ? 'on' : ''}/>{status}
   {native && <select aria-label="USB port" disabled={live || busy} value={port} onFocus={onRefresh} onChange={e => onPort(e.target.value)}>
    <option value="">USB port</option>
    {list.map(s => <option key={s}>{s}</option>)}
   </select>}
   {native || supported
    ? <button className="dark" disabled={busy} onClick={onToggle}>{live ? 'Disconnect' : 'Connect'}</button>
    : <span className="usbHint">USB needs Chrome or Edge</span>}
  </div>
 </header>
}
