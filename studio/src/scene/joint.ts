// YZ circle intersection for a rigid rod and a horn. Dimensions in mm from the MG90S A mesh.
export function joint(channel:number,angle:number){
 const upper=channel%2===1, sign=upper?1:-1
 const y=upper?45.3:75.3, radius=13.05
 const length=Math.hypot(y-2.6,.05)
 const front=2.6*Math.cos(angle)+17*Math.sin(angle)
 const height=17*Math.cos(angle)-2.6*Math.sin(angle)
 const dy=front-y,dz=height-4,d=Math.hypot(dy,dz)
 const along=(radius*radius+d*d-length*length)/(2*d)
 const across=Math.sqrt(Math.max(0,radius*radius-along*along))
 const ry=(along*dy+across*dz)/d,rz=(along*dz-across*dy)/d
 return {
  horn:sign*Math.atan2(-ry,rz),
  rod:sign*(Math.atan2(4+rz-height,y+ry-front)-Math.atan2(.05,y-2.6)),
  travel:front-2.6,rise:sign*(height-17)
 }
}
