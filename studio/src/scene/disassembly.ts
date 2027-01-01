// One reversible playhead keeps the part sequence identical in both directions.
export function sequence(){
 let phase=0,speed=0,previous=0
 const ease=(start:number,end:number)=>{
   const t=Math.max(0,Math.min(1,(phase-start)/(end-start)))
   return t*t*t*(10+t*(6*t-15))
 }
 return (now:number,open:boolean,reduced=false)=>{
   const dt=Math.min(80,Math.max(0,now-previous))
   previous=now
   const direction=open?1:-1
   // Ramp velocity over 120 ms on reversal, keeping position continuous.
   const ramp=Math.min(dt,Math.abs(direction-speed)*60)
   const next=speed+Math.sign(direction-speed)*ramp/60
   phase+=((speed+next)*ramp/2+direction*(dt-ramp))/1640
   speed=next
   if(reduced){phase=Number(open);speed=0}
   if(phase<=0||phase>=1){phase=Math.max(0,Math.min(1,phase));speed=0}
   return {frame:ease(0,.93),retainers:ease(.02,.51),rods:ease(.09,.64),
     lids:ease(.19,.76),eyes:ease(.32,.89),drives:ease(.42,1)}
 }
}
