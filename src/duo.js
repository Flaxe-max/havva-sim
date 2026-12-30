import * as T from 'three'
import {V,PI,scene,part,clamp,mix} from './scene'
import {vehicle,traffic,animateVehicle} from './vehicles'
import {stop,journey} from './dispatch'
import {hits} from './city'
import {spots} from './mall'
import {street,safe,rivals} from './streets'
import {prop} from './studio'
import {ambience} from './weather'

const HERO_NAMES=['Havva','İkbal','Mert']
const HERO_CARS=[0xb92922,0x1f7e86,0x222632]
const HERO_HOMES=[[155,194],[-140,107],[-182,248]]

export function createDuo({person,sfx,toast,read}){
 // Supports calling & hanging out with EITHER or BOTH non-active heroes (Havva, İkbal, Mert)
 const state={
  mode:'idle', // primary companion state: 'idle' | 'driving' | 'exiting' | 'together'
  targetHero:1, // which hero index (0|1|2) is primary companion
  squad:[], // extra hero indices also hanging out together (for 3-character squad!)
  pos:new V(-140,0,107),
  pos2:new V(-182,0,248),
  yaw:PI,
  yaw2:PI,
  speed:0,
  speed2:0,
  seat:0,
  inCar:null,
  boardT:0,
  armed:false,
  fireCd:0,
  flashT:0,
  banterCd:0,
  path:[],
  remaining:0,
  curb:new V(),
  exitT:0,
  rangeCd:1.4,
  shots:0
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

 function defaultTarget(){
  if(state.targetHero!==person.heroIndex)return state.targetHero
  return person.heroIndex===1?0:1
 }
 const partnerName=(idx=defaultTarget())=>HERO_NAMES[idx]||'İkbal'
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const turnTo=(a,b,t)=>a+wrap(b-a)*t
 const roadZ=z=>68*clamp(Math.round(z/68),0,4)
 const sidePos=(v,s)=>v.root.position.clone().add(new V(Math.cos(v.yaw)*s*(v.bike?.86:1.51),0,-Math.sin(v.yaw)*s*(v.bike?.86:1.51))).setY(0)

 function paintCar(heroIdx){
  const col=HERO_CARS[heroIdx]||0x1f7e86
  car.body.traverse(o=>{if(o.material?.isMeshPhysicalMaterial&&!o.material.transparent)o.material.color.setHex(col)})
 }

 function meetup(p,life,whoIdx){
  const chosen=(typeof whoIdx==='number'&&whoIdx!==person.heroIndex)?whoIdx:defaultTarget()
  // If already hanging out with this hero -> dismiss
  if((state.mode==='together'||state.mode==='driving'||state.mode==='exiting')&&chosen===state.targetHero&&!state.squad.includes(chosen)){
   return dismiss(life)
  }
  // If already hanging out with someone else and calling the 3rd hero -> add 3rd hero to squad!
  if(state.mode==='together'&&chosen!==state.targetHero){
   if(state.squad.includes(chosen)){
    state.squad=state.squad.filter(i=>i!==chosen)
    sfx.ui('click');toast(partnerName(chosen)+'   •   Gruptan ayrıldı.')
    return
   }
   state.squad.push(chosen)
   state.pos2.set(p.x-1.6,0,p.z+1.4)
   sfx.ui('meetup')
   toast(partnerName(chosen)+'   •   Ekibe katıldı! Üçlü ekip hazır!')
   return
  }
  state.targetHero=chosen
  paintCar(chosen)
  const curb=stop(p.x,p.z,car),row=roadZ(curb.z)
  const dir=curb.x>0?-1:1
  let sx=clamp(curb.x+dir*48,-248-.28*row,248-.28*row)
  if(Math.abs(sx-curb.x)<22)sx=clamp(curb.x-dir*42,-248-.28*row,248-.28*row)
  const start=new V(sx,.033,row+(dir>0?-2.2:2.2))
  const list=journey(start,curb)
  state.path=list
  state.remaining=list.slice(1).reduce((n,q,i)=>n+q.distanceTo(list[i]),0)
  state.curb.copy(curb)
  car.root.position.copy(list[0]);car.speed=0;car.turn=0;car.door.rotation.y=0
  const d0=list[1].clone().sub(list[0])
  car.yaw=car.root.rotation.y=Math.atan2(d0.x,d0.z)
  car.root.visible=true;car.driver.visible=true
  state.mode='driving';state.inCar=null;state.seat=0;state.armed=false;gun.g.removeFromParent();gun2.g.removeFromParent()
  sfx.ui('meetup')
  toast(partnerName(chosen)+'   •   '+(chosen===2?'Geliyorum, arabayı çekip yanındayım!':'Yoldayım, arabayla geliyorum!'))
 }

 function assembleTrio(p){
  const others=[0,1,2].filter(i=>i!==person.heroIndex)
  state.targetHero=others[0]
  state.squad=[others[1]]
  state.mode='together'
  state.inCar=null;state.seat=0
  state.pos.set(p.x+1.5,0,p.z+1.1)
  state.pos2.set(p.x-1.5,0,p.z+1.2)
  car.root.visible=false
  sfx.ui('meetup')
  toast('Üçlü Ekip Toplandı   •   Havva, İkbal ve Mert hazır!')
 }

 function dismiss(life){
  if(state.mode==='idle')return
  life.positions??=[...HERO_HOMES.map(a=>[...a])]
  life.positions[state.targetHero]=[state.pos.x,state.pos.z]
  for(const s of state.squad)life.positions[s]=[state.pos2.x,state.pos2.z]
  const name=partnerName(state.targetHero)
  state.mode='idle';state.squad=[];state.inCar=null;state.seat=0;state.armed=false
  gun.g.removeFromParent();gun2.g.removeFromParent();trace.visible=flash.visible=false
  car.root.visible=false;car.speed=0
  sfx.ui('click')
  toast(name+'   •   Görüşürüz, daha sonra yine buluşalım!')
 }

 function checkin(p,life,whoIdx){
  const chosen=(typeof whoIdx==='number'&&whoIdx!==person.heroIndex)?whoIdx:defaultTarget()
  sfx.ui('checkin')
  life.bond=Math.min(100,(life.bond??30)+2)
  const who=partnerName(chosen)
  if(state.mode==='driving'&&chosen===state.targetHero){
   toast(who+'   •   Yoldayım, yaklaşık '+Math.ceil(state.remaining)+' metre kaldı!')
   return
  }
  if(state.mode==='together'&&(chosen===state.targetHero||state.squad.includes(chosen))){
   const lines=street.heat?[who+'   •   Sıkı tutun, polisler peşimizde!']:read().ride?[who+'   •   Sürüş harika, radyoyu açalım mı?']:[who+'   •   Yanındayım! Yemek, poligon, kulüp ya da iş yapalım.']
   toast(lines[0])
   return
  }
  const saved=life.positions?.[chosen]||HERO_HOMES[chosen]
  const near=spots.map(([n,x,z])=>[n,Math.hypot(x-saved[0],z-saved[1])]).sort((a,b)=>a[1]-b[1])[0]
  const place=near?near[0]:'Polatlı'
  const activities=chosen===2
   ?['sanayide plakaları ayarlıyorum','gizli garajda iş kovalıyorum','araba bakıyorum, kasa işi için hazırsan ara']
   :['kahve içip etrafı izliyorum','fotoğraf çekiyorum','müzik dinliyorum','çarşıda turluyorum']
  const act=activities[Math.floor(Date.now()/12000)%activities.length]
  toast(who+'   •   '+place+' civarındayım, '+act+'. İstersen buluşalım!')
 }

 function activity(kind,life){
  if(state.mode!=='together')return
  life.bond=Math.min(100,(life.bond??30)+10)
  life.energy=Math.min(100,(life.energy??90)+15)
  const who=partnerName(state.targetHero)
  const lines={
   food:who+'   •   Buranın yemekleri harika! (Bağ +10)',
   club:who+'   •   Müzik efsane, iyi ki NEON 06’ya geldik! (Bağ +10)',
   range:who+'   •   Poligonda süper ekip olduk! (Bağ +10)',
   heist:who+'   •   Temiz iş çıkardık ekip! (Bağ +10)'
  }
  sfx.ui('meetup')
  toast(lines[kind]||who+'   •   Harika vakit geçiriyoruz! (Bağ +10)')
 }

 function nearestThreat(fromPos){
  let best=null,bestD=26
  const check=(npc,pos)=>{
   if(!npc||npc.dead||npc.down||!npc.root.visible)return
   if(safe(pos.x,pos.z))return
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
  if(state.targetHero===person.heroIndex){
   state.targetHero=defaultTarget()
  }
  state.squad=state.squad.filter(i=>i!==person.heroIndex&&i!==state.targetHero)
  const others=[0,1,2].filter(i=>i!==person.heroIndex)
  const extraIdle=others.filter(i=>!(state.mode!=='idle'&&i===state.targetHero)&&!state.squad.includes(i))
  for(const i of extraIdle)stepIdleHero(i,dt,p,inMall,inHome,inClub,life)

  if(car.root.visible&&state.mode==='together'&&car.root.position.distanceTo(p)>95){
   car.root.visible=false
  }
  car.beams.visible=car.root.visible&&ambience.night>.35

  if(state.mode==='idle'){
   state.pos.set(...(life.positions?.[state.targetHero]||HERO_HOMES[state.targetHero]))
   return
  }

  const hIdx=state.targetHero
  if(state.mode==='driving'){
   const list=state.path,q=car.root.position
   if(list.length<2){state.mode='exiting';state.exitT=0;return}
   let dest=list[1],delta=dest.clone().sub(q),d=delta.length()
   car.speed=Math.min(Math.sqrt(Math.max(0,state.remaining)*10),car.speed+dt*6.8,14.5)
   let st=Math.min(state.remaining,dt*car.speed)
   state.remaining-=st
   while(st>=d&&list.length>2){st-=d;q.copy(dest);list.shift();dest=list[1];delta=dest.clone().sub(q);d=delta.length()}
   if(d>.001){
    q.addScaledVector(delta,Math.min(1,st/d))
    const yaw=Math.atan2(delta.x,delta.z),diff=wrap(yaw-car.yaw)
    car.turn=clamp(diff*2,-1,1);car.yaw+=diff*(1-Math.exp(-dt*9))
   }
   animateVehicle(car,dt)
   state.pos.copy(q);state.yaw=car.yaw
   person.updateHero(hIdx,dt,false,[q.x,q.z],car.yaw,0,null,0,0,1)
   if(state.remaining<=.2||q.distanceTo(p)<9.5){
    car.speed=0;car.turn=0;state.remaining=0;state.mode='exiting';state.exitT=0
    car.driver.visible=false;sfx.door(true)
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
    car.door.rotation.y=0;sfx.door(false)
    state.mode='together';life.bond=Math.min(100,(life.bond??30)+4)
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
    if(dDoor>1.1&&dDoor<14&&state.boardT===0){
     const dir=doorPos.clone().sub(state.pos).setY(0).normalize()
     state.speed=5.2;moveFoot(state.pos,dir.x*state.speed,dir.z*state.speed,dt)
     state.yaw=turnTo(state.yaw,Math.atan2(dir.x,dir.z),1-Math.exp(-dt*12))
     person.updateHero(hIdx,dt,true,[state.pos.x,state.pos.z],state.yaw,state.speed,null,0,0,1)
     if(squadHero!=null)person.updateHero(squadHero,dt,true,[state.pos2.x,state.pos2.z],state.yaw,state.speed,null,0,0,2)
     return
    }
    state.boardT+=dt
    const k=clamp(state.boardT/(activeRide.bike?.65:.88),0,1)
    if(activeRide.otherDoor)activeRide.otherDoor.rotation.y=Math.sin(k*PI)*1.08
    if(state.boardT<=dt*1.5)sfx.door(true)
    state.seat=T.MathUtils.smoothstep(k,.25,.95)
    state.pos.lerpVectors(doorPos,activeRide.root.position,state.seat)
    state.yaw=turnTo(state.yaw,activeRide.yaw,Math.min(1,dt*10))
    person.updateHero(hIdx,dt,true,[state.pos.x,state.pos.z],state.yaw,0,activeRide,state.seat,0,1)
    if(squadHero!=null)person.updateHero(squadHero,dt,!activeRide.bike,[state.pos.x,state.pos.z],state.yaw,0,activeRide,state.seat,0,2)
    if(k>=1){
     if(activeRide.otherDoor)activeRide.otherDoor.rotation.y=0
     state.inCar=activeRide;state.seat=1;state.boardT=0;sfx.door(false)
    }
    return
   }
   gun.g.removeFromParent();gun2.g.removeFromParent();state.armed=false
   state.pos.copy(activeRide.root.position);state.yaw=activeRide.yaw;state.speed=0
   person.updateHero(hIdx,dt,true,[state.pos.x,state.pos.z],state.yaw,0,activeRide,1,0,1)
   if(squadHero!=null){
    state.pos2.copy(activeRide.root.position);state.yaw2=activeRide.yaw
    person.updateHero(squadHero,dt,!activeRide.bike,[state.pos2.x,state.pos2.z],state.yaw2,0,activeRide,1,0,2)
   }
   return
  }else if(state.inCar){
   const last=state.inCar,out=sidePos(last,-1)
   state.pos.copy(hits(out.x,out.z,.3)?p.clone().add(new V(1.4,0,0)):out)
   state.pos2.copy(state.pos).add(new V(-1.4,0,.9))
   state.inCar=null;state.seat=0;state.boardT=0;sfx.door(false)
  }

  // Foot following for primary companion (+ optional 3rd squad member!)
  const yOff=inMall?floor*5.12:0
  const threat=!safe(p.x,p.z)?nearestThreat(state.pos):null
  const combat=!safe(p.x,p.z)&&(street.id>=0||street.heat>0||!!threat)

  const followUnit=(heroIdx,pos,yawKey,spdKey,sideOff,gunObj)=>{
   if(Math.hypot(p.x-pos.x,p.z-pos.z)>28)pos.set(p.x+sideOff,0,p.z+.85)
   const rightX=Math.cos(face),rightZ=-Math.sin(face)
   const tx=p.x+rightX*sideOff-Math.sin(face)*.95
   const tz=p.z+rightZ*sideOff-Math.cos(face)*.95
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
   if(combat&&threat){
    const tq=threat.root.position
    state[yawKey]=turnTo(state[yawKey],Math.atan2(tq.x-pos.x,tq.z-pos.z),1-Math.exp(-dt*14))
   }
   person.updateHero(heroIdx,dt,true,[pos.x,pos.z],state[yawKey],state[spdKey],null,0,yOff,1)
   const cont=person.containerOf(heroIdx)
   if(combat){
    gunObj.g.visible=true;if(gunObj.g.parent!==cont)cont.add(gunObj.g)
    const pivot=gunObj.g
    pivot.position.set(-.13,1.26,.29);pivot.rotation.set(.05,-.02,0,'YXZ');pivot.updateMatrix()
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

  if(combat){
   state.fireCd-=dt
   if(threat&&state.fireCd<=0){
    state.fireCd=(hIdx===2?.72:.92)+Math.random()*.4
    state.flashT=.09;state.shots++
    const tipPos=gun.tip.getWorldPosition(new V())
    const hitPos=threat.root.position.clone().add(new V(0,1.05,0))
    flash.position.copy(tipPos)
    trace.geometry.setFromPoints([tipPos,hitPos])
    sfx.gunshot(1,.68)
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
  const cont=person.containerOf(state.targetHero)
  stage.add(cont);gun.g.visible=true;cont.add(gun.g)
  if(state.squad[0]!=null){const c2=person.containerOf(state.squad[0]);stage.add(c2);gun2.g.visible=true;c2.add(gun2.g)}
  state.rangeCd=1.3
 }
 function exitRange(){
  for(const i of [0,1,2]){
   if(i===person.heroIndex)continue
   const cont=person.containerOf(i)
   if(cont.parent!==scene)scene.add(cont)
  }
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
  if(state.squad[0]!=null){
   person.updateHero(state.squad[0],dt,true,[-2.35,4.95],PI+.12,0,null,0,0,1)
  }
  state.rangeCd-=dt
  const live=targets.filter(t=>!t.down)
  if(state.rangeCd<=0&&live.length){
   state.rangeCd=2.1+Math.random()*.8
   const pick=live[Math.floor(Math.random()*live.length)]
   pick.down=.001;rangeState.score+=50;rangeState.hits++;state.shots++
   life.bond=Math.min(100,(life.bond??30)+3)
   sfx.gunshot(0,.62)
  }
 }

 function reset(){
  state.mode='idle';state.squad=[];state.inCar=null;state.seat=0;state.boardT=0;state.armed=false
  gun.g.removeFromParent();gun2.g.removeFromParent();trace.visible=flash.visible=false
  car.root.visible=false;car.speed=0
 }

 return {state,car,meetup,assembleTrio,dismiss,checkin,activity,step,enterRange,exitRange,rangeStep,reset,partnerName,get active(){return state.mode==='together'},get arriving(){return state.mode==='driving'||state.mode==='exiting'}}
}
