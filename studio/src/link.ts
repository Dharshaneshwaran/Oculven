import {invoke} from '@tauri-apps/api/core'
export const native='__TAURI_INTERNALS__' in window
export const ports=()=>native?invoke<string[]>('ports'):Promise.resolve([])
export const defaults=[[1222,1500,1778],[1410,0,2000],[2000,0,1000],[2000,0,1159],[1000,0,1814],[1222,1500,1778]]
export function position(ch:number,us:number,row:number[]){
 const [lo,mid,hi]=row
 return mid?Math.max(-1,Math.min(1,(us-mid)/(us<mid?mid-lo:hi-mid))):Math.max(0,Math.min(1,(us-lo)/(hi-lo)))
}
let active=false,ready=false,queue:string[]=[],timer=0
export function send(line:string){
 if(!ready)return
 const key=line.startsWith('D ')?line.slice(0,4):line.slice(0,2)
 if(['D ','J ','L '].includes(key.slice(0,2))&&queue.at(-1)?.startsWith(key))queue.pop()
 queue.push(line)
}
export async function stop(){
 active=false;ready=false;clearTimeout(timer);queue=[]
 if(native)await invoke('close')
}
export async function connect(name:string,onLine:(s:string)=>void,onError:(s:string)=>void){
 let pending='',last=Date.now(),started=last,ping=0,identified=false
 const channels=new Set<number>()
 async function cycle(){
 try{
 if(!active)return
 const now=Date.now()
 if(ready?now-last>2400:now-started>6500)throw Error('No response from GAZE6')
 if(now-ping>400){queue.push(identified?'K':'?');ping=now}
 pending+=await invoke<string>('exchange',{lines:queue.splice(0,2)})
 if(!active)return
 const rows=pending.split('\n');pending=rows.pop()!
 for(const text of rows){
 const line=text.trim()
 if(line==='GAZE6 READY'&&ready)throw Error('Uno restarted. Reconnect to reload calibration.')
 if(line==='GAZE6 READY'&&!identified){identified=true;queue.push('R')}
 if(!identified)continue
 if(/^R [0-5] \d+ \d+ \d+$/.test(line))channels.add(+line[2])
 if(/^\d+ ms \w+( \d+){6}$/.test(line)){
 last=Date.now()
 if(channels.size===6&&!ready){ready=true;onLine('ONLINE')}
 }
 onLine(line)
 }
 timer=window.setTimeout(cycle,24)
 }catch(e){await stop();onError(String(e))}
 }
 try{await invoke('open',{name});active=true;cycle()}catch(e){onError(String(e))}
}
