import {dog} from './stories'
import * as T from 'three'
import {scene,part,rounded,group,PI,V,clamp,mix,isMobile} from './scene'
import {officers} from './patrol'
import {hits} from './city'
import {ROAD_NODES} from './polatli-data'
import {path} from './nav'
import {animateVehicle} from './vehicles'
import {triggerExplosion,spawnSpark} from './fx'
export function response(state,sound,toast,safe,sfx,makeCruiser){
 const units=[],canine=dog()
 // Sleek contoured K9 tactical vest saddle & reflective gold badge (NO ugly blocky cube!)
 rounded(canine.body,0,.385,-.01,.34,.29,.34,0x17263f)
 rounded(canine.body,0,.49,-.01,.28,.09,.30,0x1d3557)
 for(const s of [-1,1])part(canine.body,s*.168,.41,-.01,.015,.065,.18,0xffcf44)
 part(canine.body,0,.53,.05,.045,.045,.12,0x0f1724)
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
 const light=isMobile?{intensity:0,target:{position:new V()}}:new T.SpotLight(0xf4f4ff,0,56,.29,.65,1.42)
 const beamCone=new T.Mesh(new T.CylinderGeometry(.25,3.2,13.5,14,1,true),new T.MeshBasicMaterial({color:0xd8ecff,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 beamCone.position.set(0,-7.5,.74);heli.add(beamCone)
 if(!isMobile){light.position.set(0,-1,.74);heli.add(light);scene.add(light.target)}
 heli.visible=false
 const air={heli,hp:160,maxHp:160,crashing:false,crashT:0,velY:0,respawnT:0,entry:0,retiring:0}

 const blocks=[]
 for(let i=0;i<2;i++){
  let root=group(scene)
  for(let s of [-1,1])part(root,1.63*s,.54,0,.16,1.08,.65,dark)
  for(let j=0;j<10;j++)part(root,(j-4.5)*.45,.84,0,.45,.47,.17,j%2?0xff5521:white)
  root.visible=false;blocks.push(root)
 }

 function pickRoadSpawn(p,n){
  let best=null,bestSc=Infinity
  const targetD=64+n*6
  for(let k=0;k<ROAD_NODES.length;k++){
   const nd=ROAD_NODES[k]
   if(safe(nd[0],nd[1])||hits(nd[0],nd[1],1.0))continue
   const d=Math.hypot(nd[0]-p.x,nd[1]-p.z)
   if(d<52||d>98)continue
   // Keep cruisers from overlapping each other on initial spawn
   let crowdCar=false
   for(let j=0;j<units.length;j++){
    const o=units[j]
    if(o.live&&o.car.root.visible&&Math.hypot(o.car.root.position.x-nd[0],o.car.root.position.z-nd[1])<8){crowdCar=true;break}
   }
   if(crowdCar)continue
   const sc=Math.abs(d-targetD)
   if(sc<bestSc){bestSc=sc;best=nd}
  }
  if(!best){
   for(let k=0;k<16;k++){
    const ang=n*1.57+k*.4,rx=p.x+Math.sin(ang)*62,rz=p.z+Math.cos(ang)*62
    if(!safe(rx,rz)&&!hits(rx,rz,1.0)){best=[rx,rz];break}
   }
  }
  return best||[p.x+60,p.z+60]
 }

 function spawn(p,n){
  const u=units[n],a=u.agent,car=u.car
  const [rx,rz]=pickRoadSpawn(p,n)
  u.ai.reset()
  car.root.position.set(rx,.033,rz)
  const dx=(state.lastSeen||p).x-rx,dz=(state.lastSeen||p).z-rz
  car.yaw=Math.atan2(dx,dz);car.root.rotation.y=car.yaw
  car.root.visible=true;car.speed=12;car.taken=false;car.door.rotation.y=0
  car.driver.visible=true;car.driver.rotation.x=0;car.driverAlive=true;car.driverHp=1;car.driverDead=false
  car.hp=100;car.destroyed=false;car.burnT=0
  u.mode='driving';u.route=[];u.chase=n*.16;u.retireT=0
  a.root.position.set(rx,.033,rz);a.root.visible=false;a.dead=false
  u.live=true
 }

 for(let i=0;i<4;i++){
  const child=Object.create(state),ai=officers(child,sound,()=>{},safe)
  const agent=child.officer
  const cr=makeCruiser?makeCruiser():{car:{taken:true,driver:{rotation:{}},yaw:0,door:{rotation:{}},root:{position:new V(),rotation:{y:0},visible:false}},siren:{color:{set(){}},intensity:0},red:{color:{set(){}}},blue:{color:{set(){}}}}
  units.push({child,ai,agent,car:cr.car,lb:cr,live:false,mode:'off',route:[],chase:0,retireT:0})
 }

 function clear(){
  for(let u of units){
   u.ai.reset();u.live=false;u.mode='off';u.route=[];u.retireT=0
   if(u.car&&!u.car.taken){u.car.root.visible=false;u.lb.siren.intensity=0}
  }
  heli.visible=false;light.intensity=0;blocks.forEach(b=>b.visible=false)
  air.hp=air.maxHp;air.crashing=false;air.crashT=0;air.velY=0;air.respawnT=0;air.entry=0;air.retiring=0
  state.count=0;canine.root.visible=false
 }

 function retireUnit(u){
  u.live=false
  if(u.mode==='foot'){
   u.ai.retire()
   u.mode='retiring';u.retireT=9
   if(u.car)u.lb.siren.intensity=0
  }else if(u.mode==='driving'&&u.car?.root.visible){
   u.mode='retiring';u.retireT=9.5;u.lb.siren.intensity=0
   u.car.yaw+=PI*.75
  }else{
   u.ai.clear();u.mode='off'
   if(u.car&&!u.car.taken){u.car.root.visible=false;u.lb.siren.intensity=0}
  }
 }

 function retire(){
  // Evaded! Visible cruisers turn sirens off & drive away; foot cops walk off peacefully (NO instant pop-out!)
  for(const u of units)if(u.live)retireUnit(u)
  canine.root.visible=false
  blocks.forEach(b=>b.visible=false)
  if(heli.visible&&!air.crashing){air.retiring=5.5}
  state.count=0
 }
 function damageHeli(dmg,hitPt){
  if(!heli.visible||air.crashing)return false
  air.hp=Math.max(0,air.hp-dmg)
  if(hitPt)spawnSpark(hitPt.x,hitPt.y,hitPt.z,0xffd870,7,8)
  if(air.hp<=0){
   air.crashing=true;air.crashT=0;air.velY=-2.5
   toast('Polis helikopteri vuruldu • İrtifa kaybediyor!')
   sound(110,.4,.15,'sawtooth',32)
  }
  return true
 }
 function tickRetire(p,t,dt){
  for(const u of units){
   if(u.mode!=='retiring')continue
   u.retireT-=dt
   u.ai.animate(t,dt,p)
   const c=u.car
   if(c&&c.root.visible&&!c.taken&&!c.destroyed&&!c.driverDead&&u.agent.root.visible===false){
    const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),nx=c.root.position.x+fx*8.5*dt,nz=c.root.position.z+fz*8.5*dt
    if(hits(nx,nz,.95))c.yaw+=dt*2.4
    else c.root.position.set(nx,.033,nz)
    c.speed=8.5;animateVehicle(c,dt)
   }
   const far=c?c.root.position.distanceTo(p)>94:true
   if(u.retireT<=0||far){
    u.mode='off';u.ai.clear()
    if(c&&!c.taken){c.root.visible=false;u.lb.siren.intensity=0}
   }
  }
  if(air.retiring>0){
   air.retiring-=dt;heli.visible=true;light.intensity=0
   heli.position.y+=dt*8.5;heli.position.x+=dt*11;rotor.rotation.y+=dt*35;tail.rotation.x+=dt*46
   if(air.retiring<=0||heli.position.y>56){heli.visible=false;air.retiring=0}
  }
 }

 function tick(p,ride,t,dt){
  tickRetire(p,t,dt)
  let n=[0,0,2,4][state.stars]
  state.count=state.officer.dead?0:1
  const phase=Math.sin(t*15)>0
  for(let [i,u] of units.entries()){
   if(i>=n){
    if(u.live)retireUnit(u)
    continue
   }
   if(u.agent.dead){
    u.ai.tick(u.car,p,ride,t,dt)
    if(u.car&&u.car.root.visible)u.lb.siren.intensity=0
    continue
   }
   if(!u.live)spawn(p,i)
   if(!u.live)continue
   const c=u.car,pos=c.root.position,goalPos=state.lastSeen||p
   if(u.mode==='driving'){
    if(c.destroyed||c.driverDead){
     c.speed=mix(c.speed,0,1-Math.exp(-dt*4));u.lb.siren.intensity=0
     if(c.destroyed){u.live=false;u.mode='off';continue}
     animateVehicle(c,dt);state.count++;continue
    }
    const dCar=pos.distanceTo(p)
    if(dCar>108){spawn(p,i);state.count++;continue}
    u.lb.blue.color.set(phase?0x224aff:0x102d58);u.lb.red.color.set(phase?0x462226:0xff2a39)
    u.lb.siren.color.set(phase?0x2466fe:0xff1629);u.lb.siren.intensity=c.taken?0:11
    u.chase-=dt
    if(u.chase<=0){
     u.chase=.68+i*.09
     u.route=path(pos.x,pos.z,[goalPos.x,goalPos.z]).reverse().map(([x,z])=>new V(x,.033,z))
    }
    while(u.route.length>1&&u.route[0].distanceTo(pos)<3.8)u.route.shift()
    const target=u.route[0]||goalPos
    const dx=target.x-pos.x,dz=target.z-pos.z,dl=Math.hypot(dx,dz)||1
    const targetYaw=Math.atan2(dx,dz)
    c.yaw+=Math.atan2(Math.sin(targetYaw-c.yaw),Math.cos(targetYaw-c.yaw))*Math.min(1,dt*6)
    const driveSp=dCar<12?0:(ride?(17.5+state.stars*.9):14.5)
    c.speed=mix(c.speed,driveSp,1-Math.exp(-dt*4.5))
    const nx=pos.x+(dx/dl)*c.speed*dt,nz=pos.z+(dz/dl)*c.speed*dt
    if(!hits(nx,nz,.95)&&!safe(nx,nz))pos.set(nx,.033,nz)
    else if(u.route.length>1)u.route.shift()
    else c.yaw+=dt*2
    animateVehicle(c,dt)
    u.agent.root.position.copy(pos)
    // Deploy officer when cruiser pulls up cleanly near suspect
    const dGoal=pos.distanceTo(goalPos)
    if(dGoal<15.5+i*1.5&&!safe(pos.x,pos.z)&&(!ride||(!ride.isHeli&&Math.abs(ride.speed)<3.8))){
     u.mode='foot';u.ai.deploy(c)
    }
    state.count++
    continue
   }

   // On-foot officer AI (after cruiser pulls up!)
   if(u.agent.root.position.distanceTo(p)>86){spawn(p,i);state.count++;continue}
   state.count++
   u.child.stars=state.stars
   u.child.health=state.health
   u.child.damagePlayer=state.damagePlayer
   u.child.abilityTime=state.abilityTime
   u.child.abilityMode=state.abilityMode
   u.ai.tick(c,p,ride,t,dt)
   if(u.child.health<state.health)state.health=u.child.health
   if(c&&c.root.visible&&!c.destroyed){
    u.lb.blue.color.set(phase?0x224aff:0x102d58);u.lb.red.color.set(phase?0x462226:0xff2a39)
    u.lb.siren.color.set(phase?0x2466fe:0xff1629);u.lb.siren.intensity=9
   }
  }
  const high=state.stars===3
  const mate=units.find(u=>u.live&&!u.agent.dead&&u.mode==='foot')
  canine.root.visible=!!mate&&!ride
  if(canine.root.visible){
    const q=mate.agent.root.position
    canine.root.position.set(q.x+.87,.03,q.z+.34)
    canine.root.rotation.y=mate.agent.root.rotation.y
    canine.legs.forEach(l=>l.g.rotation.x=l.s*Math.sin(t*11)*.55)
    canine.tail.rotation.y=.47*Math.sin(t*9)
    if(canine.root.position.distanceTo(p)<5){state.lastSeen=p.clone();if(state.hidden)state.flushDog=true}
  }
  if(air.respawnT>0){
   air.respawnT-=dt
   if(air.respawnT<=0&&high){air.hp=air.maxHp;air.crashing=false;heli.rotation.set(0,0,0)}
  }
  if(high&&!heli.visible&&air.respawnT<=0&&!air.crashing){
   toast('Merkez   /   Hava desteği ve ikinci ekip bölgede.')
   heli.position.set(p.x+64,22,p.z-48)
   air.entry=1;air.retiring=0
   blocks.forEach((b,i)=>{
    const z=clamp(Math.round(p.z/68)*68,0,272)+3,x=p.x+(i?23:-23)
    b.position.set(x,0,z);b.visible=!hits(x,z,2)&&!safe(x,z)
   })
  }
  if(air.crashing){
   heli.visible=true;light.intensity=Math.sin(t*24)>0?280:0
   air.crashT+=dt;air.velY-=dt*8.5
   heli.position.y+=air.velY*dt;heli.position.x+=Math.sin(t*3)*dt*5.5;heli.position.z+=Math.cos(t*3)*dt*5.5
   heli.rotation.y+=dt*8.5;heli.rotation.z=.45;heli.rotation.x=-.28
   rotor.rotation.y+=dt*22;tail.rotation.x+=dt*14
   if(heli.position.y<=1.15||air.crashT>2.4){
    triggerExplosion(heli.position.x,1.2,heli.position.z,2.35,sfx)
    heli.visible=false;light.intensity=0;air.crashing=false;air.respawnT=24
    heli.rotation.set(0,0,0);state.points=(state.points||0)+5;state.heat=Math.min(30,state.heat+6)
    toast('Polis helikopteri imha edildi! (+5 puan)')
   }
   return
  }
  const activeAir=high&&air.respawnT<=0
  if(air.retiring<=0){
   heli.visible=activeAir;light.intensity=activeAir?520:0
  }
  if(activeAir){
   const wobble=air.hp<75?Math.sin(t*13)*.12:0
   const tgt=state.lastSeen||p
   const tx=tgt.x+Math.sin(t*.36)*17,ty=12.5+Math.sin(t),tz=tgt.z+Math.cos(t*.36)*17
   if(air.entry>0){
    air.entry=Math.max(0,air.entry-dt*.35)
    heli.position.lerp(new V(tx,ty,tz),Math.min(1,dt*1.9))
   }else{
    heli.position.set(tx,ty,tz)
   }
   heli.rotation.set(wobble,t*.36+PI,wobble*1.4)
   rotor.rotation.y+=dt*35;tail.rotation.x+=dt*46
   light.target.position.copy(tgt)
   for(const b of blocks)if(b.visible&&ride&&b.position.distanceTo(p)<2.8){ride.speed*=.36;b.visible=false;sound(93,.3,.09)}
  }else if(air.retiring<=0)blocks.forEach(b=>b.visible=false)
 }
  const prewarm=()=>{
   for(const u of units)u.ai.prewarm()
  }
  const warmUp=fn=>{
   const restore=[]
   const showOne=o=>{if(o&&!o.visible){restore.push(o);o.visible=true}}
   showOne(heli);showOne(canine.root);showOne(blocks[0])
   if(units[0]){showOne(units[0].car.root);units[0].ai.warmVis?.(showOne)}
   fn()
   for(const o of restore)o.visible=false
  }
  return {tick,tickRetire,clear,retire,units,get cruisers(){return units.map(u=>u.car).filter(Boolean)},heli,air,damageHeli,prewarm,warmUp,get hp(){return air.hp},get crashing(){return air.crashing}}
}
