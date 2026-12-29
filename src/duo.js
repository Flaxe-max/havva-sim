import * as T from 'three'
import {V,PI,scene,camera,part,clamp,mix} from './scene'
import {vehicle,traffic,animateVehicle} from './vehicles'
import {stop,journey} from './dispatch'
import {hits} from './city'
import {spots} from './mall'
import {street,safe,rivals} from './streets'
import {prop} from './studio'
import {ambience} from './weather'

export function createDuo({person,sfx,toast,read}){
 const state={
  mode:'idle', // 'idle' | 'driving' | 'exiting' | 'together'
  pos:new V(-140,0,107),
  yaw:PI,
  speed:0,
  seat:0,
  inCar:null,
  boardT:0,
  exiting:false,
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
 // Dedicated sleek companion car for Meet Up arrivals
 const car=vehicle(false,0,0,0,0x1f7e86,true)
 traffic.pop()
 car.root.visible=false;car.name='Buluşma Aracı';car.companionCar=true

 // Companion 3D weapon + tracer + muzzle flash
 const gun=prop(1)
 gun.g.visible=false
 const trace=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0x7ff5e3,transparent:true,opacity:.85}))
 trace.visible=false;trace.frustumCulled=false;scene.add(trace)
 const flash=part(scene,0,0,0,.07,.09,.09,new T.MeshBasicMaterial({color:0xffe4a0}))
 flash.visible=false

 const partnerName=()=>person.isSecond?'Havva':'İkbal'
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const turnTo=(a,b,t)=>a+wrap(b-a)*t
 const roadZ=z=>68*clamp(Math.round(z/68),0,4)
 const sidePos=(v,s)=>v.root.position.clone().add(new V(Math.cos(v.yaw)*s*(v.bike?.86:1.51),0,-Math.sin(v.yaw)*s*(v.bike?.86:1.51))).setY(0)

 function meetup(p,life){
  if(!read().free)return toast('Buluşma Serbest Dolaşımda kullanılabilir.')
  if(state.mode==='together'||state.mode==='driving'||state.mode==='exiting'){
   return dismiss(life)
  }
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
  state.mode='driving';state.inCar=null;state.seat=0;state.armed=false;gun.g.removeFromParent()
  sfx.ui('meetup')
  toast(partnerName()+'   •   Yoldayım, arabayla geliyorum!')
 }

 function dismiss(life){
  if(state.mode==='idle')return
  life.positions??=[[155,194],[-140,107]]
  life.positions[person.isSecond?0:1]=[state.pos.x,state.pos.z]
  state.mode='idle';state.inCar=null;state.seat=0;state.armed=false
  gun.g.removeFromParent();trace.visible=flash.visible=false
  car.root.visible=false;car.speed=0
  sfx.ui('click')
  toast(partnerName()+'   •   Görüşürüz, daha sonra yine buluşalım!')
 }

 function checkin(p,life){
  sfx.ui('checkin')
  life.bond=Math.min(100,(life.bond??30)+2)
  const who=partnerName()
  if(state.mode==='driving'){
   toast(who+'   •   Yoldayım, yaklaşık '+Math.ceil(state.remaining)+' metre kaldı!')
   return
  }
  if(state.mode==='together'){
   const lines=street.heat?[who+'   •   Sıkı tutun, polisler peşimizde!']:read().ride?[who+'   •   Sürüş harika, müziği açalım mı?']:[who+'   •   Yanındayım! Yemek, poligon ya da şehir turu yapalım.']
   toast(lines[0])
   return
  }
  const saved=life.positions?.[person.isSecond?0:1]||[-140,107]
  const near=spots.map(([n,x,z])=>[n,Math.hypot(x-saved[0],z-saved[1])]).sort((a,b)=>a[1]-b[1])[0]
  const place=near?near[0]:'Polatlı'
  const activities=['kahve içip etrafı izliyorum','fotoğraf çekiyorum','müzik dinliyorum','çarşıda turluyorum']
  const act=activities[Math.floor(Date.now()/12000)%activities.length]
  toast(who+'   •   '+place+' civarındayım, '+act+'. İstersen buluşalım!')
 }

 function activity(kind,life){
  if(state.mode!=='together')return
  life.bond=Math.min(100,(life.bond??30)+10)
  life.energy=Math.min(100,(life.energy??90)+15)
  const who=partnerName()
  const lines={
   food:who+'   •   Buranın yemekleri harika! (Bağ +10)',
   club:who+'   •   Müzik efsane, iyi ki NEON 06’ya geldik! (Bağ +10)',
   range:who+'   •   Poligonda süper ekip olduk! (Bağ +10)'
  }
  sfx.ui('meetup')
  toast(lines[kind]||who+'   •   Harika vakit geçiriyoruz! (Bağ +10)')
 }

 function nearestThreat(){
  let best=null,bestD=25
  const check=(npc,pos)=>{
   if(!npc||npc.dead||npc.down||!npc.root.visible)return
   if(safe(pos.x,pos.z))return
   const d=pos.distanceTo(state.pos)
   if(d<bestD){bestD=d;best=npc}
  }
  for(const r of rivals)check(r,r.root.position)
  if(street.heat){
   if(street.foot&&street.officer)check(street.officer,street.officer.root.position)
   if(street.support)for(const u of street.support.units)if(u.live)check(u.agent,u.agent.root.position)
  }
  return best
 }

 function moveFoot(dx,dz,dt){
  const nx=state.pos.x+dx*dt,nz=state.pos.z+dz*dt
  if(!hits(nx,nz,.28)){state.pos.x=nx;state.pos.z=nz}
  else if(!hits(nx,state.pos.z,.28))state.pos.x=nx
  else if(!hits(state.pos.x,nz,.28))state.pos.z=nz
 }

 function step(dt,t,p,ride,face,free,inMall,inHome,inClub,floor,life){
  state.flashT=Math.max(0,state.flashT-dt)
  state.banterCd=Math.max(0,state.banterCd-dt)
  flash.visible=trace.visible=state.flashT>.015
  if(!free){
   if(state.mode!=='idle')reset()
   return
  }
  // Keep parked companion car visible until player drives far away
  if(car.root.visible&&state.mode==='together'&&car.root.position.distanceTo(p)>95){
   car.root.visible=false
  }
  car.beams.visible=car.root.visible&&ambience.night>.35

  if(state.mode==='idle'){
   const saved=life.positions?.[person.isSecond?0:1]||[-140,107]
   state.pos.set(saved[0],0,saved[1])
   const show=!inMall&&!inHome&&!inClub&&Math.hypot(p.x-saved[0],p.z-saved[1])>1.4
   person.updatePartner(dt,show,saved,PI,0,null,0,0)
   return
  }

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
   person.updatePartner(dt,false,[q.x,q.z],car.yaw,0,null,0,0)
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
   person.updatePartner(dt,true,[state.pos.x,state.pos.z],state.yaw,k<.85?1.5:0,null,0,0)
   if(k>=1){
    car.door.rotation.y=0;sfx.door(false)
    state.mode='together';life.bond=Math.min(100,(life.bond??30)+4)
    toast(partnerName()+'   •   Selam! Geldim, nereye gidiyoruz?')
   }
   return
  }

  // state.mode === 'together'
  const activeRide=ride&&!ride.passenger?ride:null
  if(activeRide){
   // Board or ride in passenger seat!
   if(state.inCar!==activeRide){
    const doorPos=sidePos(activeRide,-1)
    const dDoor=state.pos.distanceTo(doorPos)
    if(dDoor>1.1&&dDoor<14&&state.boardT===0){
     const dir=doorPos.clone().sub(state.pos).setY(0).normalize()
     state.speed=5.2;moveFoot(dir.x*state.speed,dir.z*state.speed,dt)
     state.yaw=turnTo(state.yaw,Math.atan2(dir.x,dir.z),1-Math.exp(-dt*12))
     person.updatePartner(dt,true,[state.pos.x,state.pos.z],state.yaw,state.speed,null,0,0)
     return
    }
    state.boardT+=dt
    const k=clamp(state.boardT/(activeRide.bike?.65:.88),0,1)
    if(activeRide.otherDoor)activeRide.otherDoor.rotation.y=Math.sin(k*PI)*1.08
    if(state.boardT<=dt*1.5)sfx.door(true)
    state.seat=T.MathUtils.smoothstep(k,.25,.95)
    state.pos.lerpVectors(doorPos,activeRide.root.position,state.seat)
    state.yaw=turnTo(state.yaw,activeRide.yaw,Math.min(1,dt*10))
    person.updatePartner(dt,true,[state.pos.x,state.pos.z],state.yaw,0,activeRide,state.seat,0)
    if(k>=1){
     if(activeRide.otherDoor)activeRide.otherDoor.rotation.y=0
     state.inCar=activeRide;state.seat=1;state.boardT=0;sfx.door(false)
    }
    return
   }
   // Seated inside vehicle beside player
   gun.g.removeFromParent();state.armed=false
   state.pos.copy(activeRide.root.position);state.yaw=activeRide.yaw;state.speed=0
   person.updatePartner(dt,true,[state.pos.x,state.pos.z],state.yaw,0,activeRide,1,0)
   return
  }else if(state.inCar){
   // Player exited vehicle -> companion exits passenger door smoothly!
   const last=state.inCar
   const out=sidePos(last,-1)
   state.pos.copy(hits(out.x,out.z,.3)?p.clone().add(new V(1.4,0,0)):out)
   state.inCar=null;state.seat=0;state.boardT=0;sfx.door(false)
  }

  // On foot together! Snap smoothly if player fast-traveled or entered an interior
  const distToP=Math.hypot(p.x-state.pos.x,p.z-state.pos.z)
  if(distToP>28){
   state.pos.set(p.x+1.35,0,p.z+.65)
  }
  const rightX=Math.cos(face),rightZ=-Math.sin(face)
  const targetX=p.x+rightX*1.45-Math.sin(face)*.95
  const targetZ=p.z+rightZ*1.45-Math.cos(face)*.95
  const dx=targetX-state.pos.x,dz=targetZ-state.pos.z,d=Math.hypot(dx,dz)
  const threat=!safe(p.x,p.z)?nearestThreat():null
  const combat=!safe(p.x,p.z)&&(street.id>=0||street.heat>0||!!threat)

  if(d>1.25){
   const sp=d>4.8?5.35:d>2.4?3.2:1.9
   state.speed=mix(state.speed,sp,1-Math.exp(-dt*10))
   moveFoot((dx/d)*state.speed,(dz/d)*state.speed,dt)
   if(!combat)state.yaw=turnTo(state.yaw,Math.atan2(dx,dz),1-Math.exp(-dt*12))
  }else{
   state.speed=mix(state.speed,0,1-Math.exp(-dt*12))
   if(!combat)state.yaw=turnTo(state.yaw,Math.atan2(p.x-state.pos.x,p.z-state.pos.z),1-Math.exp(-dt*6))
  }

  // Combat facing & shooting
  if(combat&&threat){
   const tq=threat.root.position
   state.yaw=turnTo(state.yaw,Math.atan2(tq.x-state.pos.x,tq.z-state.pos.z),1-Math.exp(-dt*14))
  }
  const yOff=inMall?floor*5.12:0
  person.updatePartner(dt,true,[state.pos.x,state.pos.z],state.yaw,state.speed,null,0,yOff)

  if(combat){
   if(!state.armed){state.armed=true;gun.g.visible=true;person.partner.add(gun.g)}
   const pivot=gun.g
   pivot.position.set(-.13,1.26,.29)
   pivot.rotation.set(.05,-.02,0,'YXZ')
   pivot.updateMatrix()
   for(const s of [-1,1]){
    const side=s<0?'Right':'Left'
    person.partnerReach(side,new V(s<0?-.022:.054,0,s<0?-.041:.061).applyMatrix4(pivot.matrix),1)
    person.partnerAim(side+'Hand',side+'HandMiddle1',[-s*.42,.14,.87],1)
   }
   state.fireCd-=dt
   if(threat&&state.fireCd<=0){
    state.fireCd=.92+Math.random()*.45
    state.flashT=.09;state.shots++
    const tipPos=gun.tip.getWorldPosition(new V())
    const hitPos=threat.root.position.clone().add(new V(0,1.05,0))
    flash.position.copy(tipPos)
    trace.geometry.setFromPoints([tipPos,hitPos])
    sfx.gunshot(1,.68)
    threat.hp=(threat.hp??2)-1
    if(threat.hp<=0){
     if(threat.kind==='patrol'){threat.dead=true;threat.down=t;street.heat=Math.min(30,street.heat+3)}
     else{threat.down=t;threat.hp=2;street.points++}
     life.bond=Math.min(100,(life.bond??30)+2)
     if(state.banterCd<=0){state.banterCd=8;toast(partnerName()+'   •   Hedef etkisiz! Arkanı kolluyorum!')}
    }
   }
  }else if(state.armed){
   state.armed=false;gun.g.removeFromParent()
  }
 }

 // Plato 06 Range Support!
 function enterRange(stage){
  if(state.mode!=='together')return
  stage.add(person.partner)
  gun.g.visible=true;person.partner.add(gun.g)
  state.rangeCd=1.3
 }
 function exitRange(){
  if(person.partner.parent!==scene)scene.add(person.partner)
  if(!state.armed)gun.g.removeFromParent()
 }
 function rangeStep(dt,targets,rangeState,life){
  if(state.mode!=='together')return
  person.updatePartner(dt,true,[2.35,4.95],PI-.12,0,null,0,0)
  const pivot=gun.g
  pivot.position.set(-.13,1.28,.29);pivot.rotation.set(.02,-.05,0,'YXZ');pivot.updateMatrix()
  for(const s of [-1,1]){
   const side=s<0?'Right':'Left'
   person.partnerReach(side,new V(s<0?-.022:.054,0,s<0?-.041:.061).applyMatrix4(pivot.matrix),1)
   person.partnerAim(side+'Hand',side+'HandMiddle1',[-s*.42,.14,.87],1)
  }
  state.rangeCd-=dt
  const live=targets.filter(t=>!t.down)
  if(state.rangeCd<=0&&live.length){
   state.rangeCd=2.2+Math.random()*.9
   const pick=live[Math.floor(Math.random()*live.length)]
   pick.down=.001;rangeState.score+=50;rangeState.hits++;state.shots++
   life.bond=Math.min(100,(life.bond??30)+3)
   sfx.gunshot(0,.62)
  }
 }

 function reset(){
  state.mode='idle';state.inCar=null;state.seat=0;state.boardT=0;state.armed=false
  gun.g.removeFromParent();trace.visible=flash.visible=false
  car.root.visible=false;car.speed=0
 }

 return {state,car,meetup,dismiss,checkin,activity,step,enterRange,exitRange,rangeStep,reset,partnerName,get active(){return state.mode==='together'},get arriving(){return state.mode==='driving'||state.mode==='exiting'}}
}
