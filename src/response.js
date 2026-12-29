import {dog} from './stories'
import * as T from 'three'
import {scene,part,rounded,group,PI,V,clamp} from './scene'
import {officers} from './patrol'
import {hits} from './city'
import {people} from './people'
export function response(state,sound,toast,safe){
 const units=[],canine=dog()
 part(canine.body,0,.406,0,.35,.31,.38,0x192849)
 state.dog=canine.root
 const heli=group(scene),rotor=group(heli,0,1,0),tail=group(heli,.14,.72,-4.3)
 const dark=0x1f3453,white=0xe7e3d9
 rounded(heli,0,0,0,2.16,1.75,3.85,white)
 rounded(heli,0,.15,.7,2.18,1.53,2.67,dark)
 part(heli,0,.23,-2.65,.3,.3,3.4,dark).rotation.x=.15
 part(heli,0,.81,-4.25,.18,1.27,.62,white)
 part(rotor,0,0,0,9.42,.06,.21,dark);part(rotor,0,.04,0,.21,.06,9.42,dark)
 part(tail,0,0,0,.065,.12,1.45,dark)
 for(let s of [-1,1]){
  part(heli,s*.84,-1,0,.08,.08,3.34,dark)
  for(let z of [-.76,.76])part(heli,s*.69,-.74,z,.09,.68,.12,dark).rotation.z=.42*s
 }
 const light=new T.SpotLight(0xf4f4ff,0,56,.29,.65,1.42)
 light.position.set(0,-1,.74);heli.add(light);scene.add(light.target)
 heli.visible=false
 const blocks=[]
 for(let i=0;i<2;i++){
  let root=group(scene)
  for(let s of [-1,1])part(root,1.63*s,.54,0,.16,1.08,.65,dark)
  for(let j=0;j<10;j++)part(root,(j-4.5)*.45,.84,0,.45,.47,.17,j%2?0xff5521:white)
  root.visible=false;blocks.push(root)
 }
 function spawn(p,n){
  const u=units[n],a=u.agent
  let x,z
  for(let k=0;k<32;k++){
   let angle=n*2.4+k*.21
   x=p.x+Math.sin(angle)*(13+n*2);z=p.z+Math.cos(angle)*(13+n*2)
   if(!safe(x,z)&&!hits(x,z,.6))break
   if(k===31)return
  }
  u.fake.root.position.set(x,.03,z);u.ai.deploy(u.fake)
  a.root.position.copy(u.fake.root.position);u.live=true
 }
 for(let i=0;i<4;i++){
  const child=Object.create(state),ai=officers(child,sound,()=>{},safe)
  const agent=child.officer
  units.push({child,ai,agent,live:false,fake:{taken:true,driver:{},yaw:0,door:{rotation:{}},root:{position:new V()}}})
 }
 function clear(){
  for(let u of units){u.ai.clear();u.live=false;u.agent.dead=false}
  heli.visible=false;light.intensity=0;blocks.forEach(b=>b.visible=false)
  state.count=0;canine.root.visible=false
 }
 function tick(p,ride,t,dt){
  let n=[0,0,2,4][state.stars]
  state.count=state.officer.dead?0:1
  for(let [i,u] of units.entries()){
   if(i>=n){if(u.live){u.ai.clear();u.live=false}continue}
   if(u.agent.dead){u.ai.tick(u.fake,p,ride,t,dt);continue}
   if(!u.live||u.agent.root.position.distanceTo(p)>52)spawn(p,i)
   if(!u.live)continue
   state.count++
   u.child.health=state.health
   u.ai.tick(u.fake,p,ride,t,dt)
   if(i===0||i===2)state.health=u.child.health
  }
  const high=state.stars===3
  const mate=units.find(u=>u.live&&!u.agent.dead)
  canine.root.visible=!!mate&&!ride
  if(canine.root.visible){
    const q=mate.agent.root.position
    canine.root.position.set(q.x+.87,.03,q.z+.34)
    canine.root.rotation.y=mate.agent.root.rotation.y
    canine.legs.forEach(l=>l.g.rotation.x=l.s*Math.sin(t*11)*.55)
    canine.tail.rotation.y=.47*Math.sin(t*9)
    if(canine.root.position.distanceTo(p)<5){state.lastSeen=p.clone();if(state.hidden)state.flushDog=true}
  }
  if(high&&!heli.visible){
   toast('Merkez   /   Hava desteği ve ikinci ekip bölgede.')
   blocks.forEach((b,i)=>{
    const z=clamp(Math.round(p.z/68)*68,0,272)+3,x=p.x+(i?23:-23)
    b.position.set(x,0,z);b.visible=!hits(x,z,2)&&!safe(x,z)
   })
  }
  heli.visible=high;light.intensity=high?520:0
  if(high){
   heli.position.set(p.x+Math.sin(t*.36)*16,12+Math.sin(t),p.z+Math.cos(t*.36)*16)
   heli.rotation.y=t*.36+PI;rotor.rotation.y+=dt*35;tail.rotation.x+=dt*46
   light.target.position.copy(state.lastSeen||p)
   for(const b of blocks)if(b.visible&&ride&&b.position.distanceTo(p)<2.8){ride.speed*=.36;b.visible=false;sound(93,.3,.09)}
  }else blocks.forEach(b=>b.visible=false)
 }
 return {tick,clear,units,heli}
}
