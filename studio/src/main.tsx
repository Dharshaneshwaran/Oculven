import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Assembly} from './Assembly'
import {native,ports,connect,stop,send,defaults,position} from './link'
import './style.css'

const names=['Horizontal','Right upper','Right lower','Left upper','Left lower','Vertical']
const neutral=[0,1,1,1,1,0]
function App(){
 const [ch,setCh]=useState(-1),[spread,expand]=useState(false),[mode,setMode]=useState('Manual')
 const [blinkId,triggerBlink]=useState(0)
 const [pose,setPose]=useState(neutral),[opening,openLids]=useState(80)
 const [list,setList]=useState<string[]>([]),[port,select]=useState(''),[status,setStatus]=useState('Simulator')
 const [note,say]=useState(''),[pulse,setPulse]=useState<number|null>(null),[armed,arm]=useState(false)
 const [table,setTable]=useState(defaults),[flip,reverse]=useState([false,false])
 const limits=useRef(defaults.map(r=>r.slice())),selected=useRef(-1),drag=useRef(false)
 const live=status==='Connected',busy=status==='Connecting',sim=status==='Simulator'
 const gaze=ch===0||ch===5
 function refresh(){ports().then(setList).catch(e=>say(String(e)))}
 useEffect(refresh,[])
 function pick(i:number){
 selected.current=i;setCh(i);setPulse(null);arm(false);say(live?'Selection does not stop motion. Use Closed to hold.':'');if(!live)setMode('Manual')
 }
 function receive(line:string){
 const fields=line.split(' '),nums=fields.slice(1).map(Number)
 if(line==='ONLINE'){setStatus('Connected');say('Driver readback · no physical sensors')}
 if(fields[0]==='R'&&nums.length===4&&nums[0]>=0&&nums[0]<6){
 limits.current[nums[0]]=nums.slice(1);setTable(limits.current.slice())
 }
 if(fields[1]==='ms'&&fields.length===9)setPose(fields.slice(3).map((v,i)=>position(i,+v*4.88,limits.current[i])))
 if(['Center','Probe'].includes(fields[2]))setMode('Closed')
 if(fields[2]==='Stick')setMode('Manual')
 if(line==='Auto')setMode('Auto')
 if(fields[0]==='P'&&nums[0]===selected.current){setPulse(nums[1]);arm(true)}
 if(line==='INVALID')say('Rejected by Uno. Check travel and direction.')
 if(line.startsWith('MARKED ')||line==='SAVED')say('Saved to Uno')
 if(line==='SET')say('Endpoint accepted. Save to Uno to persist.')
 }
 function reset(msg:string){
 setStatus('Simulator');setPose(neutral);setTable(defaults);limits.current=defaults.map(r=>r.slice());pick(-1);say(msg)
 }
 function toggle(){
 if(live){stop().then(()=>reset('Disconnected. Auto can continue on the Uno.'));return}
 if(!port){refresh();say('Select a USB port first.');return}
 if(!window.confirm('Opening '+port+' can reset the Uno and close both lids. Is servo power off and the other controller closed?'))return
 pick(-1);setStatus('Connecting');connect(port,receive,reset)
 }
 function steer(x:number,y:number){
 if(busy)return
 setMode('Manual')
 if(sim)setPose([x,1,1,1,1,y].map((v,i)=>i&&i<5?opening/80:v))
 send('J '+Math.round(90+50*x)+' '+Math.round(90+50*y))
 }
 function point(e:React.PointerEvent){
 const rect=e.currentTarget.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*2-1,y=1-(e.clientY-rect.top)/rect.height*2
 const r=Math.max(1,Math.hypot(x,y))
 steer(x/r*(flip[0]?-1:1),y/r*(flip[1]?-1:1))
 }
 useEffect(()=>{
 if(!sim||mode!=='Auto')return
 const timer=setInterval(()=>setPose([Math.random()*1.5-.75,1,1,1,1,Math.random()-.5]),950)
 return ()=>clearInterval(timer)
 },[sim,mode])
 function blink(){
 if(busy)return
 triggerBlink(id=>id+1)
 setMode('Manual');send('B')
 if(sim)setPose(p=>[p[0],0,0,0,0,p[5]])
 }
 function nudge(n:number){
 if(live){send('N '+ch+' '+n);return}
 preview(Math.max(1000,Math.min(2000,(pulse??1500)+n)))
 }
 function preview(n:number){
 if(sim){setPulse(n);setPose(p=>p.map((v,i)=>i===ch?position(i,n,table[ch]):v))}
 else if(ch!==5)send('D '+ch+' '+n)
 }
 function begin(){
 if(sim){arm(true);setPose(ch===0?neutral:[0,0,0,0,0,0]);preview(gaze?table[ch][1]:table[ch][0]);return}
 if(ch===0)send('FRONT')
 else {send('C');send('N '+ch+' 0')}
 say('Use small steps. Stop if the linkage binds.')
 }
 return <main>
 <header><div className="brand"><svg viewBox="0 0 40 30" width="36"><path d="M1 15Q20 -11 39 15Q20 41 1 15Z" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="20" cy="15" r="8"/><circle cx="23" cy="12" r="2" fill="white"/></svg>Oculven</div><span className="sub">Studio</span>
 <div className="connection"><i className={live?'on':''}/>{status}
 {native?<><select aria-label="USB port" disabled={live||busy} value={port} onFocus={refresh} onChange={e=>select(e.target.value)}><option value="">USB port</option>{list.map(s=><option key={s}>{s}</option>)}</select>
 <button className="dark" disabled={busy} onClick={()=>native?toggle():say('Use the Windows app for USB.')}>{live?'Disconnect':'Connect'}</button></>:<span className="usbHint">USB in desktop app</span>}</div></header>
 <section><aside>
 {ch<0?<><h1>Gaze <em>control</em></h1>
 <p>Drag the stick to look around. Release to center.</p>
 <div className="tabs">{['Manual','Auto','Closed'].map(m=><button key={m} className={mode===m?'active':''} onClick={()=>{if(m==='Manual')steer(0,0);else{setMode(m);send(m==='Auto'?'A':'C');if(sim&&m==='Closed')setPose([0,0,0,0,0,0])}}}>{m}</button>)}</div>
 <div className="stickrow"><div className="stick" title="Drag or hold arrow keys to steer" tabIndex={0} aria-label="Gaze joystick, use arrow keys" onKeyDown={e=>{if(e.key.startsWith("Arrow")){e.preventDefault();if(!e.repeat)steer((Number(e.key==="ArrowRight")-Number(e.key==="ArrowLeft"))*(flip[0]?-1:1),(Number(e.key==="ArrowUp")-Number(e.key==="ArrowDown"))*(flip[1]?-1:1))}}} onKeyUp={e=>{if(e.key.startsWith("Arrow"))steer(0,0)}} onPointerDown={e=>{drag.current=true;e.currentTarget.setPointerCapture(e.pointerId);point(e)}} onPointerMove={e=>{if(drag.current)point(e)}} onLostPointerCapture={()=>{drag.current=false;steer(0,0)}}><b style={{left:50+pose[0]*40+'%',top:50-pose[5]*40+'%'}}/></div>
 <div className="axes"><div className="coords">{[0,5].map((i,k)=><div key={i}><code>{k?"Y":"X"}</code><output>{Math.round(pose[i]*100)}%</output></div>)}</div>{['X','Y'].map((a,i)=><label key={a}><input type="checkbox" checked={flip[i]} onChange={()=>reverse(flip.map((v,k)=>k===i?!v:v))}/> Reverse {a}</label>)}</div></div>
 <label className="line">Lid opening <code>{opening}</code></label>
 <input aria-label="Opening" type="range" min="40" max="80" value={opening} onChange={e=>{const n=+e.target.value;openLids(n);send('L '+n);if(sim&&mode==='Manual')setPose(p=>p.map((v,i)=>i&&i<5?n/80:v))}}/>
 <button className="dark wide" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);blink()}} onLostPointerCapture={()=>steer(pose[0],pose[5])} onKeyDown={e=>{if(e.key===' '&&!e.repeat)blink()}} onKeyUp={e=>{if(e.key===' ')steer(pose[0],pose[5])}}>Hold to blink</button>
 </>:<>
 <button className="back" onClick={()=>pick(-1)}>← Gaze control</button>
 <h2>{names[ch]}</h2>
 <p>{sim?'Preview only. No changes are written.':ch===0?'Starting opens the lids and centers gaze.':'Starting centers gaze and closes both eyes.'}</p>
 {!armed?<button className="dark wide" onClick={begin} disabled={busy}>Start calibration</button>:<>
 <h3>{pulse} µs</h3>
 {ch!==5&&<input aria-label="Pulse" type="range" min="1000" max="2000" step="5" value={pulse??1500} onChange={e=>preview(+e.target.value)}/>}
 <div className="steps">{[-20,-5,5,20].map(n=><button key={n} onClick={()=>nudge(n)}>{n>0?'+':''}{n}</button>)}</div>
 {table[ch].map((v,i)=>v!==0&&<button className="line mark" key={i} disabled={!live||pulse===null} onClick={()=>send(ch===5?'E 5 '+i:'MARK '+ch+' '+i+' '+pulse)}>Mark {(gaze?['low','center','high']:['closed','','open'])[i]}<code>{v} µs</code></button>)}
 {ch===5&&<button className="dark wide" disabled={!live} onClick={()=>{send('C');send('SAVE');arm(false)}}>Hold closed &amp; save</button>}
 </>}</>}
 {note&&<small role="status">{note}</small>}</aside>
 <article><div className="line"><code><strong>EyeMech ε3.2</strong> &nbsp; / &nbsp; {ch<0?"Assembly":names[ch]}</code><button onClick={()=>expand(!spread)}>{spread?'− Assemble':'+ Explode'}</button></div>
 <Assembly blinkId={blinkId} pose={pose} selected={ch} explode={spread} pick={pick}/>
 <div className="line caption"><code>Drag to rotate · Scroll to zoom</code><button className="credit" onClick={()=>alert('EyeMech ε3.2 · MG90S A by Will Cogley / NM Robotics. Converted from 3MF, repositioned and animated for Oculven Studio. Servo bodies and motion are approximate. PCB clips omitted.\n\nCC BY-NC-SA 4.0\nhttps://creativecommons.org/licenses/by-nc-sa/4.0/')}>{sim?'MG90S A · 3MF':'PWM readback'} ⓘ</button></div>
 </article></section>
 <footer><div className="line"><b>Motor calibration</b><span>Select a channel to adjust travel</span></div><nav>{names.map((name,i)=><button className={ch===i?'chosen':''} key={i} onClick={()=>pick(i)} disabled={busy}><div className="channel"><code>CH 0{i}</code><span>↗</span></div><div>{name}</div><div className="travel"><div style={{width:((i===0||i===5)?(pose[i]+1)/2:pose[i])*100+'%'}}/></div></button>)}</nav></footer>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
