import assert from 'node:assert/strict'
import {sequence} from '../src/scene/disassembly.ts'
for(const rate of [30,60,120,144]){
 const next=sequence()
 let prev=next(0,false)
 for(let i=1;i<=rate*6;i++){
  const t=i/rate
  const state=next(t*1000,t<=2 || (t>=2.7 && t<3.4))
  for(const [k,x] of Object.entries(state)){
   assert(x>=-1e-8 && x<=1.000001)
   assert(Math.abs(x-prev[k])<3/rate)
   if(t===2)assert.equal(x,1)
   if(t===6)assert.equal(x,0)
  }
  prev=state
 }
}
console.log("Timing and reversals passed")
