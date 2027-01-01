import {sequence} from './disassembly'
import {joint} from './joint'
import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'

type Props={blinkId:number,pose:number[],selected:number,explode:boolean,pick:(i:number)=>void}
export function Assembly(props:Props){
 const [view,setView]=useState('Perspective')
 const box=useRef<HTMLDivElement>(null),latest=useRef(props),preset=useRef((x:number,y:number,z:number)=>{})
 latest.current=props
 useEffect(()=>{
 const host=box.current!, scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,4,-4,.1,800)
 camera.position.set(120,120,300)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)));host.append(renderer.domElement)
 const orbit=new OrbitControls(camera,renderer.domElement)
 preset.current=(x,y,z)=>{camera.position.set(x,y,z);camera.zoom=z===.1?.76:z===0?1.23:1;camera.updateProjectionMatrix();orbit.update()}
 orbit.addEventListener("start",()=>setView(""))
 orbit.enablePan=false;orbit.minZoom=.7;orbit.maxZoom=2;orbit.maxPolarAngle=1.9
 const key=new T.DirectionalLight(0xfffaf2,2.05);key.position.set(-4,9,6)
 scene.add(key,new T.HemisphereLight(0xffffff,0xd6d9de,1.7))
 const rig=new T.Group();scene.add(rig)
 const shell=0xeeeae1,metal=0xa6a19a,dark=0x282822,orange=0xf15822
 function part(parent:T.Object3D,geo:T.BufferGeometry,color:number,x:number,y:number,z:number,edge=true){
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.61}))
 if(edge)mesh.add(new T.LineSegments(new T.EdgesGeometry(geo,35),new T.LineBasicMaterial({color:0x39372f,transparent:true,opacity:.29})))
 mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 function block(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c=shell){
 return part(p,new RoundedBoxGeometry(w,h,d,1,.036),c,x,y,z)
 }
 // Original EyeMech coordinates are millimetres, Z up, front toward -Y.
 const assembly=new T.Group();rig.add(assembly)
 assembly.rotation.x=-Math.PI/2;assembly.position.z=44
 const retainers:T.Group[]=[]
 const cradle=new T.Group();assembly.add(cradle)
 const eyes:T.Group[]=[],lids:T.Group[]=[],covers:T.MeshStandardMaterial[]=[]
 const mounts:T.Group[]=[],links:T.Group[]=[],horns:T.Group[]=[]
 const colors=[0x223456,0x263b60]
 const shaft=[[0,0,11],[57.3,45.3,4],[57.3,75.3,-4],[-57.3,45.3,4],[-57.3,75.3,-4],[-15.2,45.3,0]]
 // The print plates omit purchased electronics. Orient the spline at each printed horn.
 shaft.forEach(([x,y,z],i)=>{
 const group=new T.Group();(i===0?cradle:assembly).add(group);mounts.push(group);group.userData.motor=i
 group.position.set(x,y,z)
 if(i)group.rotation.y=Math.sign(x)*Math.PI/2
 if(i===1||i===3||i===5)group.rotateZ(-Math.sign(x)*Math.PI/2)
 const shift=i===2||i===4?-5.5:5.5
 covers.push(block(group,0,shift,-16,12,22.5,19,colors[i%2]).material)
 block(group,0,shift,-7.8,12.2,22.7,4,dark)
 block(group,0,shift,-10,12.1,32,1.6,0x202632)
 function bearing(r:number,h:number,at:number,color:number){
 const ring=part(group,new T.CylinderGeometry(r,r,h,40),color,0,0,at)
 ring.rotation.x=Math.PI/2
 }
 bearing(5.8,3,-4.5,dark);bearing(2.4,3,-1.5,0xb99858);bearing(1.55,1,2.1,metal)
 })
 const owner:Record<number,number>={23:2,24:2,25:2,27:1,28:1,29:1,31:4,32:4,33:4,35:3,36:3,37:3,48:0,49:0,43:5,42:5}
 const controller=new AbortController()
 fetch('/eyemech-a.bin',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Missing 3MF data');return r.arrayBuffer()}).then(data=>{
 if(controller.signal.aborted)return
 for(let cursor=0;cursor<data.byteLength;){
 const [id,n,count]=new Uint32Array(data,cursor,3);cursor+=12
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(data,cursor,n*3),3));cursor+=12*n
 geo.setIndex(new T.BufferAttribute(new Uint16Array(data,cursor,count),1));cursor=(cursor+count*2+3)&~3
 geo.computeVertexNormals()
 const g=new T.Group()
 const tilted=[1,3,41,45,46,48,49,50,51].includes(id)
 ;(tilted?cradle:assembly).add(g)
 if([19,21,39].includes(id))retainers.push(g)
 const ch=owner[id]
 if(ch!==undefined)g.userData.motor=ch
 const eye=id===1||id===3,lid=[25,29,33,37].includes(id)
 const horn=[23,27,31,35,43,48].includes(id)
 if(id===50||id===51){
 g.position.x=id===50?37.5:-37.5;geo.translate(-g.position.x,0,0);eyes.push(g)
 }else if(eye||lid){
 const x=eye?(id===1?-37.5:37.5):ch<3?37.5:-37.5
 g.position.x=x;geo.translate(-x,0,0)
 if(lid)lids[ch]=g
 else{
 eyes.push(g);g.userData.globe=true
 function iris(r:number,y:number,color:number){
 const m=part(g,new T.CylinderGeometry(r,r,.35,64),color,0,y,0,false)
 return m
 }
 iris(7.85,-14.39,0x24222b);iris(7.35,-14.61,0x726587);iris(4.05,-14.83,0x14141e)
 iris(1.2,-15.06,0xffffff).position.set(-2.8,-15.06,3.5)
 }
 }else if(horn){
 g.position.set(...shaft[ch] as [number,number,number]);geo.translate(-g.position.x,-g.position.y,-g.position.z);horns[ch]=g
 }else if(ch!==undefined){
 links[ch]=g
 if(ch>0&&ch<5){g.position.set(0,2.6,ch%2?17:-17);geo.translate(0,-g.position.y,-g.position.z)}
 }
 const color=eye?0xfffefa:lid?0xb4b2ac:horn?0xe4dfd3:[17,7,9,5,11].includes(id)?0x999994:0xd6d3ca
 const mesh=part(g,geo,color,0,0,0,!eye)
 mesh.material.side=T.DoubleSide
 }
 }).catch(err=>{if(!controller.signal.aborted){console.error(err);host.setAttribute('data-error','EyeMech geometry could not load')}})
 const ray=new T.Raycaster();let startX=0,startY=0
 renderer.domElement.onpointerdown=e=>{startX=e.clientX;startY=e.clientY}
 renderer.domElement.onpointerup=e=>{
 if(Math.hypot(e.clientX-startX,e.clientY-startY)>5)return
 const b=host.getBoundingClientRect()
 ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera)
 let obj:T.Object3D|null=ray.intersectObject(rig)[0]?.object
 while(obj){if(obj.userData.motor!=null){latest.current.pick(obj.userData.motor);break}obj=obj.parent}
 }
 const resize=new ResizeObserver(()=>{
 const w=host.clientWidth,h=host.clientHeight,r=Math.max(96,61*w/h)
 camera.left=-r;camera.right=r;camera.top=r*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix();renderer.setSize(w,h)
 });resize.observe(host)
 let frame=0
 const advance=sequence()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 // The 3MF lid rim is 20 degrees from the closed plane at neutral.
 const motion=latest.current.pose.map(value=>({value,from:value,to:value,start:0}))
 let blinkId=latest.current.blinkId,closedUntil=0
 function lidAngle(i:number){return motion[i].value*1.08-Math.PI/9}
 function render(){
 const {pose,selected,explode}=latest.current
 const now=performance.now()
 // A quick tap may press and release between two frames. Finish closing first.
 if(blinkId!==latest.current.blinkId){
   blinkId=latest.current.blinkId
   closedUntil=now+205
 }
 for(let i=1;i<=4;i++){
   const m=motion[i], target=now<closedUntil?0:pose[i]
   const t=Math.min(1,(now-m.start)/(m.to<m.from?145:235))
   m.value=m.from+(m.to-m.from)*t*t*(3-2*t)
   if(target!==m.to){m.from=m.value;m.to=target;m.start=now}
 }
 const stage=advance(now,explode,reduced.matches)
 rig.scale.setScalar(1-.27*stage.frame)
 rig.position.y=3*stage.frame
 retainers.forEach(g=>g.position.z=38*stage.retainers)
 mounts.forEach((m,i)=>{
 const [x,y,z]=shaft[i]
 const travel=stage.drives
 m.position.set(x+(i===5?0:Math.sign(x)*19*travel),y+(i===5?42:0)*travel,z+(i===0?-34:i===5?12:17)*travel)
 covers[i].color.setHex(selected===i?orange:colors[i%2])
 })
 const yaw=pose[0]*.46,pitch=-pose[5]*.38
 cradle.rotation.x=pitch
 eyes.forEach(g=>{g.rotation.z=yaw;g.position.y=g.userData.globe?-33*stage.eyes:0})
 if(horns[0]&&horns[5]){
   horns[0].rotation.z=yaw
   links[0].position.set(-15*Math.sin(yaw),15*(Math.cos(yaw)-1),0)
   horns[5].rotation.x=pitch
   links[5].position.set(0,-17*Math.sin(pitch),17*(Math.cos(pitch)-1))
 }
 lids.forEach((g,i)=>{
   const sign=i%2?1:-1,angle=lidAngle(i)
   const {horn,rod,travel,rise}=joint(i,angle)
   g.rotation.x=-sign*angle
   g.position.z=sign*27*stage.lids
   g.position.y=-22*stage.lids
   const side=i<3?1:-1
   horns[i].position.x=shaft[i][0]+side*34*stage.rods
   horns[i].rotation.x=horn
   links[i].position.set(side*34*stage.rods,2.6+travel,sign*17+rise)
   links[i].rotation.x=rod
 })
 orbit.update();renderer.render(scene,camera);frame=requestAnimationFrame(render)
 }
 render()
 return ()=>{controller.abort();cancelAnimationFrame(frame);resize.disconnect();orbit.dispose();scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments){o.geometry.dispose();o.material.dispose()}});renderer.dispose();renderer.domElement.remove()}
 },[])
 return <><div className="model" ref={box}/><div className="views">{Object.entries({Perspective:[120,120,300],Front:[0,0,300],Side:[300,28,0],Top:[0,300,.1],Rear:[-150,140,-300]}).map(([name,v])=><button key={name} aria-pressed={view===name} onClick={()=>{setView(name);preset.current(v[0],v[1],v[2])}}>{name}</button>)}</div></>
}
