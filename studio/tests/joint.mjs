import {joint} from '../src/scene/joint.ts'
import assert from 'node:assert/strict'
let worst=0
for(let ch=1;ch<=4;ch++){
 const s=ch%2?1:-1, y=ch%2?45.3:75.3
 for(let k=0;k<=1000;k++){
  const a=k/1000*1.08-Math.PI/9
  const {rod,horn,travel,rise}=joint(ch,a)
  const front=[2.6+travel,s*17+rise]
  const rear=[front[0]+(y-2.6)*Math.cos(rod)-s*.05*Math.sin(rod),
              front[1]+(y-2.6)*Math.sin(rod)+s*.05*Math.cos(rod)]
  const pin=[y-s*13.05*Math.sin(horn),s*(4+13.05*Math.cos(horn))]
  worst=Math.max(worst,Math.hypot(rear[0]-pin[0],rear[1]-pin[1]))
  assert.ok(worst<1e-6)
 }
}
console.log('4004 lid positions passed. Max computed rod error (mm)',worst)
