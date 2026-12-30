// 3-Hero Meet Up Companion + Trio Squad + Copilot Auto-Driver & Covering Drive-By Fire!
import * as T from 'three'
import {V,PI,scene,part,clamp,mix} from './scene'
import {vehicle,traffic,animateVehicle} from './vehicles'
import {stop,journey} from './dispatch'
import {hits} from './city'
import {spots} from './mall'
import {street,safe,rivals} from './streets'
import {prop} from './studio'
import {ambience} from './weather'
import {LANDMARKS,ROAD_NODES} from './polatli-data'
import {path,pin} from './nav'

const HERO_NAMES=['Havva','İkbal','Mert']
const HERO_CARS=[0xb92922,0x1f7e86,0x222632]
export const HERO_HOMES=[
 [LANDMARKS.meydan.doorX,LANDMARKS.meydan.doorZ],
 [LANDMARKS.park.doorX,LANDMARKS.park.doorZ],
 [LANDMARKS.sanayi.doorX,LANDMARKS.sanayi.doorZ]
]

export function createDuo({person,sfx,toast,read}){
 const state={
  mode:'idle', // 'idle' | 'driving' | 'exiting' | 'together'
  targetHero:1,
  squad:[],
  pos:new V(HERO_HOMES[1][0],0,HERO_HOMES[1][1]),
  pos2:new V(HERO_HOMES[2][0],0,HERO_HOMES[2][1]),
  yaw:PI,yaw2:PI,speed:0,speed2:0,seat:0,inCar:null,boardT:0,
  armed:false,fireCd:0,flashT:0,banterCd:0,
  path:[],remaining:0,curb:new V(),exitT:0,rangeCd:1.4,shots:0,
  // Copilot mode: companion drives the car/helicopter while player leans out & shoots!
  copilot:false,copilotRoute:[],copilotGoal:null,copilotReplan:0
 }
 const car=vehicle(false,0,0,0,0x1f7e86,true)
 traffic.pop()
 car.root.visible=false;car.name='Buluşma Aracı';car.companionCar=true

 const gun=prop(1),gun2=prop(0)
 gun.g.visible=false;gun2.g.visible=false
 const trace=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0x7ff5e3,transparent:true,opacity:.85}))
 trace.visible=false;trace.frustumCulled=false;scene.add(trace)
 const flash=part(scene,0,0,0,.07,.09,.09,new T.MeshBasicMaterial({color:0xffe4a0}))
 flash.visible=false

 function defaultTarget(){return state.targetHero!==person.heroIndex?state.targetHero:(person.heroIndex===1?0:1)}
 const partnerName=(idx=defaultTarget())=>HERO_NAMES[idx]||'İkbal'
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const turnTo=(a,b,t)=>a+wrap(b-a)*t
 const sidePos=(v,s)=>v.root.position.clone().add(new V(Math.cos(v.yaw)*s*(v.bike?.86:v.isHeli?2.2:1.51),0,-Math.sin(v.yaw)*s*(v.bike?.86:v.isHeli?2.2:1.51))).setY(0)

 function paintCar(heroIdx){
  const col=HERO_CARS[heroIdx]||0x1f7e86
  car.body.traverse(o=>{if(o.material?.isMeshPhysicalMaterial&&!o.material.transparent)o.material.color.setHex(col)})
 }

 function meetup(p,life,whoIdx){
  const chosen=(typeof whoIdx==='number'&&whoIdx!==person.heroIndex)?whoIdx:defaultTarget()
  if((state.mode==='together'||state.mode==='driving'||state.mode==='exiting')&&chosen===state.targetHero&&!state.squad.includes(chosen)){
   return dismiss(life)
  }
  if(state.mode==='together'&&chosen!==state.targetHero){
   if(state.squad.includes(chosen)){
    state.squad=state.squad.filter(i=>i!==chosen);sfx.ui('click');toast(partnerName(chosen)+'   •   Gruptan ayrıldı.');return
   }
   state.squad.push(chosen);state.pos2.set(p.x-1.6,0,p.z+1.4)
   sfx.ui('meetup');toast(partnerName(chosen)+'   •   Ekibe katıldı! Üçlü ekip hazır!')
   return
  }
  state.targetHero=chosen;paintCar(chosen)
  const curb=stop(p.x,p.z,car)
  // Spawn companion car ~55m away on a real Polatlı street node!
  let spawn=ROAD_NODES[0],bestSc=Infinity
  for(const nd of ROAD_NODES){
   const sc=Math.abs(Math.hypot(nd[0]-curb.x,nd[1]-curb.z)-54)
   if(sc<bestSc){bestSc=sc;spawn=nd}
  }
  const start=new V(spawn[0],.033,spawn[1])
  const list=journey(start,curb)
  state.path=list
  state.remaining=list.slice(1).reduce((n,q,i)=>n+q.distanceTo(list[i]),0)
  state.curb.copy(curb)
  car.root.position.copy(list[0]);car.speed=0;car.turn=0;car.door.rotation.y=0
  const d0=list[1]?list[1].clone().sub(list[0]):new V(0,0,1)
  car.yaw=car.root.rotation.y=Math.atan2(d0.x,d0.z)
  car.root.visible=true;car.driver.visible=true
  state.mode='driving';state.inCar=null;state.seat=0;state.armed=false;state.copilot=false
  gun.g.removeFromParent();gun2.g.removeFromParent()
  sfx.ui('meetup')
  toast(partnerName(chosen)+'   •   '+(chosen===2?'Geliyorum, arabayı çekip yanındayım!':'Yoldayım, arabayla geliyorum!'))
 }

 function assembleTrio(p){
  const others=[0,1,2].filter(i=>i!==person.heroIndex)
  state.targetHero=others[0];state.squad=[others[1]];state.mode='together'
  state.inCar=null;state.seat=0;state.copilot=false
  state.pos.set(p.x+1.5,0,p.z+1.1);state.pos2.set(p.x-1.5,0,p.z+1.2)
  car.root.visible=false;sfx.ui('meetup')
  toast('Üçlü Ekip Toplandı   •   Havva, İkbal ve Mert hazır!')
 }

 function dismiss(life){
  if(state.mode==='idle')return
  life.positions??=HERO_HOMES.map(a=>[...a])
  life.positions[state.targetHero]=[state.pos.x,state.pos.z]
  for(const s of state.squad)life.positions[s]=[state.pos2.x,state.pos2.z]
  const name=partnerName(state.targetHero)
  state.mode='idle';state.squad=[];state.inCar=null;state.seat=0;state.armed=false;state.copilot=false
  gun.g.removeFromParent();gun2.g.removeFromParent();trace.visible=flash.visible=false
  car.root.visible=false;car.speed=0;sfx.ui('click')
  toast(name+'   •   Görüşürüz, daha sonra yine buluşalım!')
 }

 // Toggle Copilot Auto-Driver: Companion drives car/heli while YOU shoot out the window!
 function toggleCopilot(ride,goalPt){
  if(state.mode!=='together'||!ride||ride.passenger||state.inCar!==ride){
   toast('Şoför devretmek için ekibinden biri araçta yanında olmalı (C → Buluş).')
   return false
  }
  state.copilot=!state.copilot
  state.copilotRoute=[];state.copilotReplan=0
  sfx.ui('open')
  if(state.copilot){
   const tgt=pin||goalPt
   toast(partnerName(state.targetHero)+' direksiyona geçti! '+(tgt?'Rotaya sürülüyor':'Şehirde turlanıyor')+' • Ateş serbest!')
  }else{
   toast('Direksiyon tekrar sende!')
  }
  return state.copilot
 }

 // Step Companion Auto-Driver along real Polatlı streets when copilot is active!
 function driveCopilot(dt,ride,p,goalPt){
  if(!state.copilot||!ride||ride.isHeli)return false
  state.copilotReplan-=dt
  const tgt=pin||goalPt
  if(state.copilotReplan<=0||state.copilotRoute.length<2){
   state.copilotReplan=2.2
   let dest=tgt
   if(!dest||Math.hypot(dest[0]-p.x,dest[1]-p.z)<14){
    // Cruise / evade along a real Polatlı road node ~110m away!
    const pick=ROAD_NODES[Math.floor(Math.random()*ROAD_NODES.length)]
    dest=pick
   }
   state.copilotGoal=dest
   state.copilotRoute=path(p.x,p.z,dest).reverse().map(([x,z])=>new V(x,.033,z))
  }
  const list=state.copilotRoute
  while(list.length>1&&list[0].distanceTo(p)<6)list.shift()
  const next=list[0]||p
  const dx=next.x-p.x,dz=next.z-p.z,d=Math.hypot(dx,dz)
  if(d<.5){ride.speed=mix(ride.speed,0,1-Math.exp(-dt*5));return true}
  const wantYaw=Math.atan2(dx,dz),diff=wrap(wantYaw-ride.yaw)
  ride.turn=clamp(diff*2.2,-1,1)
  ride.yaw+=diff*(1-Math.exp(-dt*5.5))
  const wantSp=(street.heat?22:15)*(1-Math.min(.55,Math.abs(diff)*.5))
  ride.speed=mix(ride.speed,wantSp,1-Math.exp(-dt*3.5))
  const nx=p.x+Math.sin(ride.yaw)*ride.speed*dt,nz=p.z+Math.cos(ride.yaw)*ride.speed*dt
  if(!hits(nx,nz,ride.radius)){p.x=nx;p.z=nz}
  else{ride.speed*=-.2;state.copilotReplan=0}
  ride.root.position.set(p.x,.033,p.z)
  animateVehicle(ride,dt)
  return true
 }

 function checkin(p,life,whoIdx){
  const chosen=(typeof whoIdx==='number'&&whoIdx!==person.heroIndex)?whoIdx:defaultTarget()
  sfx.ui('checkin');life.bond=Math.min(100,(life.bond??30)+2)
  const who=partnerName(chosen)
  if(state.mode==='driving'&&chosen===state.targetHero){toast(who+'   •   Yoldayım, yaklaşık '+Math.ceil(state.remaining)+' m kaldı!');return}
  if(state.mode==='together'&&(chosen===state.targetHero||state.squad.includes(chosen))){
   toast(who+'   •   '+(state.copilot?'Direksiyon bende, sen ateş et!':street.heat?'Sıkı tutun, polisler peşimizde!':read().ride?'Sürüş harika, G ile direksiyonu bana verebilirsin!':'Yanındayım! Yemek, poligon, helikopter ya da iş yapalım.'))
   return
  }
  const saved=life.positions?.[chosen]||HERO_HOMES[chosen]
  const near=spots.map(([n,x,z])=>[n,Math.hypot(x-saved[0],z-saved[1])]).sort((a,b)=>a[1]-b[1])[0]
  toast(who+'   •   '+(near?near[0]:'Polatlı')+' civarındayım. İstersen buluşalım!')
 }

 function activity(kind,life){
  if(state.mode!=='together')return
  life.bond=Math.min(100,(life.bond??30)+10);life.energy=Math.min(100,(life.energy??90)+15)
  const who=partnerName(state.targetHero)
  const lines={food:who+'   •   Buranın yemekleri harika! (Bağ +10)',club:who+'   •   NEON 06 efsane! (Bağ +10)',range:who+'   •   Poligonda süper ekip olduk! (Bağ +10)',heist:who+'   •   Temiz iş çıkardık ekip! (Bağ +10)'}
  sfx.ui('meetup');toast(lines[kind]||who+'   •   Harika vakit geçiriyoruz! (Bağ +10)')
 }

 function nearestThreat(fromPos){
  let best=null,bestD=34
  const check=(npc,pos)=>{
   if(!npc||npc.dead||npc.down||!npc.root.visible||safe(pos.x,pos.z))return
   const d=pos.distanceTo(fromPos)
   if(d<bestD){bestD=d;best=npc}
  }
  for(const r of rivals)check(r,r.root.position)
  if(street.heat){
   if(street.foot&&street.officer)check(street.officer,street.officer.root.position)
   if(street.support)for(const u of street.support.units)if(u.live)check(u.agent,u.agent.root.position)
  }
  return best
 }

 function moveFoot(pos,dx,dz,dt){
  const nx=pos.x+dx*dt,nz=pos.z+dz*dt
  if(!hits(nx,nz,.28)){pos.x=nx;pos.z=nz}
  else if(!hits(nx,pos.z,.28))pos.x=nx
  else if(!hits(pos.x,nz,.28))pos.z=nz
 }

 function stepIdleHero(heroIdx,dt,p,inMall,inHome,inClub,life){
  const saved=life.positions?.[heroIdx]||HERO_HOMES[heroIdx]
  const show=!inMall&&!inHome&&!inClub&&Math.hypot(p.x-saved[0],p.z-saved[1])>1.4
  person.updateHero(heroIdx,dt,show,saved,PI,0,null,0,0,1)
 }

 function step(dt,t,p,ride,face,openWorld,inMall,inHome,inClub,floor,life){
  state.flashT=Math.max(0,state.flashT-dt)
  state.banterCd=Math.max(0,state.banterCd-dt)
  flash.visible=trace.visible=state.flashT>.015
  if(!openWorld){
   if(state.mode!=='idle')reset()
   for(const i of [0,1,2])if(i!==person.heroIndex)person.updateHero(i,dt,false,[0,0],0)
   return
  }
  if(state.targetHero===person.heroIndex)state.targetHero=defaultTarget()
  state.squad=state.squad.filter(i=>i!==person.heroIndex&&i!==state.targetHero)
  const others=[0,1,2].filter(i=>i!==person.heroIndex)
  const extraIdle=others.filter(i=>!(state.mode!=='idle'&&i===state.targetHero)&&!state.squad.includes(i))
  for(const i of extraIdle)stepIdleHero(i,dt,p,inMall,inHome,inClub,life)
  if(car.root.visible&&state.mode==='together'&&car.root.position.distanceTo(p)>95)car.root.visible=false
  car.beams.visible=car.root.visible&&ambience.night>.35

  if(state.mode==='idle'){
   state.copilot=false
   state.pos.set(...(life.positions?.[state.targetHero]||HERO_HOMES[state.targetHero]))
   return
  }

  const hIdx=state.targetHero
  if(state.mode==='driving'){
   const list=state.path,q=car.root.position
   if(list.length<2){state.mode='exiting';state.exitT=0;return}
   let dest=list[1],delta=dest.clone().sub(q),d=delta.length()
   car.speed=Math.min(Math.sqrt(Math.max(0,state.remaining)*10),car.speed+dt*6.8,15.5)
   let st=Math.min(state.remaining,dt*car.speed)
   state.remaining-=st
   while(st>=d&&list.length>2){st-=d;q.copy(dest);list.shift();dest=list[1];delta=dest.clone().sub(q);d=delta.length()}
   if(d>.001){
    q.addScaledVector(delta,Math.min(1,st/d))
    const yaw=Math.atan2(delta.x,delta.z),diff=wrap(yaw-car.yaw)
    car.turn=clamp(diff*2,-1,1);car.yaw+=diff*(1-Math.exp(-dt*9))
   }
   animateVehicle(car,dt);state.pos.copy(q);state.yaw=car.yaw
   person.updateHero(hIdx,dt,false,[q.x,q.z],car.yaw,0,null,0,0,1)
   if(state.remaining<=.25||q.distanceTo(p)<10){
    car.speed=0;car.turn=0;state.remaining=0;state.mode='exiting';state.exitT=0;car.driver.visible=false;sfx.door(true)
    state.pos.copy(q);state.yaw=car.yaw
   }
   return
  }

  if(state.mode==='exiting'){
   state.exitT+=dt
   const k=clamp(state.exitT/.95,0,1)
   car.door.rotation.y=-Math.sin(k*PI)*1.12
   const out=sidePos(car,1)
   state.pos.lerpVectors(car.root.position,out,T.MathUtils.smoothstep(k,.15,1))
   state.yaw=turnTo(state.yaw,Math.atan2(p.x-state.pos.x,p.z-state.pos.z),Math.min(1,dt*8))
   person.updateHero(hIdx,dt,true,[state.pos.x,state.pos.z],state.yaw,k<.85?1.5:0,null,0,0,1)
   if(k>=1){
    car.door.rotation.y=0;sfx.door(false);state.mode='together';life.bond=Math.min(100,(life.bond??30)+4)
    toast(partnerName(hIdx)+'   •   '+(hIdx===2?'Geldim kanka, hangi işe giriyoruz?':'Selam! Geldim, nereye gidiyoruz?'))
   }
   return
  }

  // state.mode === 'together'
  const activeRide=ride&&!ride.passenger?ride:null
  const squadHero=state.squad[0]
  if(activeRide){
   if(state.inCar!==activeRide){
    const doorPos=sidePos(activeRide,-1)
    const dDoor=state.pos.distanceTo(doorPos)
    if(dDoor>1.2&&dDoor<16&&state.boardT===0&&!activeRide.isHeli){
     const dir=doorPos.clone().sub(state.pos).setY(0).normalize()
     state.speed=5.4;moveFoot(state.pos,dir.x*state.speed,dir.z*state.speed,dt)
     state.yaw=turnTo(state.yaw,Math.atan2(dir.x,dir.z),1-Math.exp(-dt*12))
     person.updateHero(hIdx,dt,true,[state.pos.x,state.pos.z],state.yaw,state.speed,null,0,0,1)
     if(squadHero!=null)person.updateHero(squadHero,dt,true,[state.pos2.x,state.pos2.z],state.yaw,state.speed,null,0,0,2)
     return
    }
    state.boardT+=dt
    const k=clamp(state.boardT/(activeRide.bike||activeRide.isHeli?.55:.82),0,1)
    if(activeRide.otherDoor)activeRide.otherDoor.rotation.y=Math.sin(k*PI)*1.08
    if(state.boardT<=dt*1.5)sfx.door(true)
    state.seat=T.MathUtils.smoothstep(k,.25,.95)
    state.pos.lerpVectors(doorPos,activeRide.root.position,state.seat)
    state.yaw=turnTo(state.yaw,activeRide.yaw,Math.min(1,dt*10))
    const hy=activeRide.isHeli?activeRide.root.position.y:0
    person.updateHero(hIdx,dt,true,[state.pos.x,state.pos.z],state.yaw,0,activeRide,state.seat,hy,1)
    if(squadHero!=null)person.updateHero(squadHero,dt,!activeRide.bike,[state.pos.x,state.pos.z],state.yaw,0,activeRide,state.seat,hy,2)
    if(k>=1){if(activeRide.otherDoor)activeRide.otherDoor.rotation.y=0;state.inCar=activeRide;state.seat=1;state.boardT=0;sfx.door(false)}
    return
   }
   // Inside vehicle (Car, Bike OR Helicopter!) — swap seats when copilot mode is active!
   const hy=activeRide.isHeli?activeRide.root.position.y:0
   state.pos.copy(activeRide.root.position);state.yaw=activeRide.yaw;state.speed=0
   const mainSlot=state.copilot?0:1 // Companion takes driver seat (0) in copilot mode!
   person.updateHero(hIdx,dt,true,[state.pos.x,state.pos.z],state.yaw,0,activeRide,1,hy,mainSlot)
   if(squadHero!=null){
    state.pos2.copy(activeRide.root.position);state.yaw2=activeRide.yaw
    person.updateHero(squadHero,dt,!activeRide.bike,[state.pos2.x,state.pos2.z],state.yaw2,0,activeRide,1,hy,2)
   }
   // Companion automatic covering fire from car/helicopter during police chases or gunfights!
   const threat=!safe(p.x,p.z)?nearestThreat(p):null
   const gunnerHero=(!state.copilot)?hIdx:(squadHero!=null?squadHero:-1)
   if(threat&&gunnerHero>=0){
    state.fireCd-=dt
    if(state.fireCd<=0){
     state.fireCd=(gunnerHero===2?.72:.95)+Math.random()*.35
     state.flashT=.09;state.shots++
     const fromPos=p.clone().add(new V(0,hy+1.35,0))
     const hitPos=threat.root.position.clone().add(new V(0,1.05,0))
     flash.position.copy(fromPos);trace.geometry.setFromPoints([fromPos,hitPos])
     sfx.gunshot(1,.65)
     threat.hp=(threat.hp??2)-(gunnerHero===2?2:1)
     if(threat.hp<=0){
      if(threat.kind==='patrol'){threat.dead=true;threat.down=t;street.heat=Math.min(30,street.heat+3)}
      else{threat.down=t;threat.hp=2;street.points++}
      if(state.banterCd<=0){state.banterCd=7;toast(partnerName(gunnerHero)+'   •   Araçtan ateşle indirdim!')}
     }
    }
   }
   return
  }else if(state.inCar){
   const last=state.inCar,out=sidePos(last,-1)
   state.pos.copy(hits(out.x,out.z,.3)?p.clone().add(new V(1.4,0,0)):out)
   state.pos2.copy(state.pos).add(new V(-1.4,0,.9))
   state.inCar=null;state.seat=0;state.boardT=0;state.copilot=false;sfx.door(false)
  }

  // Foot following + Combat AI
  const yOff=inMall?floor*5.12:0
  const threat=!safe(p.x,p.z)?nearestThreat(state.pos):null
  const combat=!safe(p.x,p.z)&&(street.id>=0||street.heat>0||!!threat)

  const followUnit=(heroIdx,pos,yawKey,spdKey,sideOff,gunObj)=>{
   if(Math.hypot(p.x-pos.x,p.z-pos.z)>28)pos.set(p.x+sideOff,0,p.z+.85)
   const rightX=Math.cos(face),rightZ=-Math.sin(face)
   const tx=p.x+rightX*sideOff-Math.sin(face)*.95,tz=p.z+rightZ*sideOff-Math.cos(face)*.95
   const dx=tx-pos.x,dz=tz-pos.z,d=Math.hypot(dx,dz)
   if(d>1.25){
    const sp=d>4.8?5.35:d>2.4?3.2:1.9
    state[spdKey]=mix(state[spdKey],sp,1-Math.exp(-dt*10))
    moveFoot(pos,(dx/d)*state[spdKey],(dz/d)*state[spdKey],dt)
    if(!combat)state[yawKey]=turnTo(state[yawKey],Math.atan2(dx,dz),1-Math.exp(-dt*12))
   }else{
    state[spdKey]=mix(state[spdKey],0,1-Math.exp(-dt*12))
    if(!combat)state[yawKey]=turnTo(state[yawKey],Math.atan2(p.x-pos.x,p.z-pos.z),1-Math.exp(-dt*6))
   }
   if(combat&&threat){const tq=threat.root.position;state[yawKey]=turnTo(state[yawKey],Math.atan2(tq.x-pos.x,tq.z-pos.z),1-Math.exp(-dt*14))}
   person.updateHero(heroIdx,dt,true,[pos.x,pos.z],state[yawKey],state[spdKey],null,0,yOff,1)
   const cont=person.containerOf(heroIdx)
   if(combat){
    gunObj.g.visible=true;if(gunObj.g.parent!==cont)cont.add(gunObj.g)
    const pivot=gunObj.g;pivot.position.set(-.13,1.26,.29);pivot.rotation.set(.05,-.02,0,'YXZ');pivot.updateMatrix()
    for(const s of [-1,1]){
     const side=s<0?'Right':'Left'
     person.heroReach(heroIdx,side,new V(s<0?-.022:.054,0,s<0?-.041:.061).applyMatrix4(pivot.matrix),1)
     person.heroAim(heroIdx,side+'Hand',side+'HandMiddle1',[-s*.42,.14,.87],1)
    }
   }else if(gunObj.g.parent)gunObj.g.removeFromParent()
  }

  followUnit(hIdx,state.pos,'yaw','speed',1.45,gun)
  if(squadHero!=null)followUnit(squadHero,state.pos2,'yaw2','speed2',-1.45,gun2)
  state.armed=combat

  if(combat&&threat){
   state.fireCd-=dt
   if(state.fireCd<=0){
    state.fireCd=(hIdx===2?.72:.92)+Math.random()*.4
    state.flashT=.09;state.shots++
    const tipPos=gun.tip.getWorldPosition(new V()),hitPos=threat.root.position.clone().add(new V(0,1.05,0))
    flash.position.copy(tipPos);trace.geometry.setFromPoints([tipPos,hitPos]);sfx.gunshot(1,.68)
    threat.hp=(threat.hp??2)-(hIdx===2?2:1)
    if(threat.hp<=0){
     if(threat.kind==='patrol'){threat.dead=true;threat.down=t;street.heat=Math.min(30,street.heat+3)}
     else{threat.down=t;threat.hp=2;street.points++}
     life.bond=Math.min(100,(life.bond??30)+2)
     if(state.banterCd<=0){state.banterCd=8;toast(partnerName(hIdx)+'   •   Hedef etkisiz! Arkanı kolluyorum!')}
    }
   }
  }
 }

 function enterRange(stage){
  if(state.mode!=='together')return
  const cont=person.containerOf(state.targetHero);stage.add(cont);gun.g.visible=true;cont.add(gun.g)
  if(state.squad[0]!=null){const c2=person.containerOf(state.squad[0]);stage.add(c2);gun2.g.visible=true;c2.add(gun2.g)}
  state.rangeCd=1.3
 }
 function exitRange(){
  for(const i of [0,1,2]){if(i===person.heroIndex)continue;const cont=person.containerOf(i);if(cont.parent!==scene)scene.add(cont)}
  if(!state.armed){gun.g.removeFromParent();gun2.g.removeFromParent()}
 }
 function rangeStep(dt,targets,rangeState,life){
  if(state.mode!=='together')return
  person.updateHero(state.targetHero,dt,true,[2.35,4.95],PI-.12,0,null,0,0,1)
  const pivot=gun.g;pivot.position.set(-.13,1.28,.29);pivot.rotation.set(.02,-.05,0,'YXZ');pivot.updateMatrix()
  for(const s of [-1,1]){
   const side=s<0?'Right':'Left'
   person.heroReach(state.targetHero,side,new V(s<0?-.022:.054,0,s<0?-.041:.061).applyMatrix4(pivot.matrix),1)
   person.heroAim(state.targetHero,side+'Hand',side+'HandMiddle1',[-s*.42,.14,.87],1)
  }
  if(state.squad[0]!=null)person.updateHero(state.squad[0],dt,true,[-2.35,4.95],PI+.12,0,null,0,0,1)
  state.rangeCd-=dt
  const live=targets.filter(t=>!t.down)
  if(state.rangeCd<=0&&live.length){
   state.rangeCd=2.1+Math.random()*.8
   const pick=live[Math.floor(Math.random()*live.length)]
   pick.down=.001;rangeState.score+=50;rangeState.hits++;state.shots++
   life.bond=Math.min(100,(life.bond??30)+3);sfx.gunshot(0,.62)
  }
 }

 function reset(){
  state.mode='idle';state.squad=[];state.inCar=null;state.seat=0;state.boardT=0;state.armed=false;state.copilot=false
  gun.g.removeFromParent();gun2.g.removeFromParent();trace.visible=flash.visible=false
  car.root.visible=false;car.speed=0
 }

 return {state,car,meetup,assembleTrio,dismiss,toggleCopilot,driveCopilot,checkin,activity,step,enterRange,exitRange,rangeStep,reset,partnerName,get active(){return state.mode==='together'},get arriving(){return state.mode==='driving'||state.mode==='exiting'},get copilot(){return state.copilot}}
}
