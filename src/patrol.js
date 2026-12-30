// Police Pursuit Officers — Powered 100% by User's 3D Rigged Polis GLB + Exact 2-Bone IK Service Pistol!
import * as T from 'three'
import {scene,PI,V} from './scene'
import {walker,people} from './people'
import {hits} from './city'
import {prefs} from './weather'
import {isNpcReady,createRiggedInstance} from './npcs3d'

function actor(kind){
 walker(0,0,0,0,kind)
 const a=people.at(-1)
 a.manual=true;a.root.visible=false
 return a
}

export function officers(state,sound,toast,safe){
 const a=actor('patrol'),driver=actor('driver'),pos=a.root.position
 state.officer=a
 let copRig=null,drvRig=null

 const trace=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0xffc67d,transparent:true,opacity:.72}))
 trace.frustumCulled=false;scene.add(trace)
 let wait=0,exit=0,stun=0,flash=0,run=0,angle=0,retiring=0,retireYaw=0

 function ensureRigs(){
  if(!copRig&&isNpcReady()){
   // withGun=true attaches a high-detail 3D pistol directly into the officer's IK hands!
   copRig=createRiggedInstance('polis',true)
   if(copRig){a.body.visible=false}
  }
  if(!drvRig&&isNpcReady()){
   drvRig=createRiggedInstance('vendor',false)
   if(drvRig){driver.body.visible=false}
  }
 }

 function clear(){
  state.foot=false;a.root.visible=trace.visible=false;wait=exit=stun=flash=retiring=0
  if(copRig){copRig.root.visible=false;copRig.setFlash(false)}
  a.dead=false;a.hp=3;a.down=0;a.body.rotation.x=0;a.body.position.y=0
 }
 clear()

 function retire(dirYaw){
  if(!a.root.visible||a.dead)return clear()
  state.foot=false;trace.visible=false;wait=exit=stun=flash=0
  retiring=8.5;retireYaw=dirYaw??(a.root.rotation.y+PI)
  if(copRig)copRig.setFlash(false)
 }

 function flee(v){
  ensureRigs()
  driver.down=0;driver.hp=2;driver.body.rotation.x=0;run=4.5;angle=v.yaw+PI/2
  driver.root.position.copy(v.root.position);driver.root.rotation.y=angle
  driver.root.visible=true
  if(drvRig){drvRig.root.visible=true;driver.body.visible=false}
 }

 function animate(t,dt,p){
  if(retiring>0){
   retiring-=dt
   const q=pos,nx=q.x+Math.sin(retireYaw)*dt*1.9,nz=q.z+Math.cos(retireYaw)*dt*1.9
   if(hits(nx,nz,.3))retireYaw+=PI*.45
   else q.set(nx,.033,nz)
   a.root.rotation.y=retireYaw
   const far=p?(q.distanceTo(p)>82):false
   a.root.visible=retiring>0&&!far
   syncCopRig(dt,1.9,false,0)
   if(retiring<=0||far)clear()
  }
  if(run<=0){if(drvRig)drvRig.root.visible=false;return}
  ensureRigs()
  run-=dt;driver.root.visible=run>0
  const q=driver.root.position
  if(driver.down){
   if(drvRig){drvRig.root.visible=run>0;drvRig.root.position.copy(q);drvRig.stepAnim(dt,0,false,false,t-driver.down)}
   else driver.body.rotation.x=-Math.min(1.54,(t-driver.down)*4)
   return
  }
  let x=q.x+Math.sin(angle)*dt*3.4,z=q.z+Math.cos(angle)*dt*3.4
  if(hits(x,z,.26)){angle+=PI*.5;driver.root.rotation.y=angle}
  else q.set(x,.035,z)
  if(drvRig){
   drvRig.root.visible=run>0
   drvRig.root.position.copy(q);drvRig.root.rotation.set(0,angle,0)
   drvRig.stepAnim(dt,3.4,false,true,0)
  }
 }

 function deploy(car){
  ensureRigs()
  clear();state.foot=true;car.speed=0;car.driver.visible=false
  a.root.visible=true;exit=.86;wait=1.45;pos.copy(car.root.position)
  toast('Polis araçtan indi.')
 }

 function syncCopRig(dt,sp,aim,downTime=0){
  ensureRigs()
  if(!copRig)return
  copRig.root.visible=a.root.visible
  if(!copRig.root.visible)return
  a.body.visible=false
  copRig.root.position.copy(pos)
  copRig.root.rotation.set(0,a.root.rotation.y,0)
  copRig.stepAnim(dt,sp,aim,false,downTime)
 }

 function tick(car,p,ride,t,dt){
  const d=pos.distanceTo(p)
  flash-=dt;trace.visible=flash>0
  if(copRig)copRig.setFlash(flash>0)
  if(a.dead){
   car.door.rotation.y=0;trace.visible=false
   a.root.visible=t-a.down<12
   syncCopRig(dt,0,false,t-a.down)
   return Infinity
  }
  if(exit>0){
   exit=Math.max(0,exit-dt)
   const k=1-exit/.86
   car.door.rotation.y=-Math.sin(k*PI)*1.22
   pos.copy(car.root.position).addScaledVector(new V(Math.cos(car.yaw),0,-Math.sin(car.yaw)),1.62*k)
   syncCopRig(dt,1.6,false,0)
   return Infinity
  }
  if(stun>0){
   stun-=dt
   syncCopRig(dt,0,false,1.2)
   if(stun<=0){a.down=0;a.hp=3;wait=1}
   return Infinity
  }
  if(ride&&d>15&&!car.taken){clear();car.driver.visible=true;return Infinity}
  const unit=p.clone().sub(pos);unit.y=0;unit.normalize()
  a.root.rotation.y=Math.atan2(unit.x,unit.z)
  let visible=d<22
  for(let i=.5;visible&&i<d;i+=.6){
   let x=pos.x+unit.x*i,z=pos.z+unit.z*i
   if(hits(x,z,.09,1)||safe(x,z))visible=false
  }
  const aim=visible&&state.id>=0
  const walk=d>(aim?6.6:1.6)
  const moveSp=aim?2.1:3.85
  if(walk){
   const across=aim?Math.cos(t*1.5)*.72:0
   const q=pos.clone().addScaledVector(unit,dt*moveSp).addScaledVector(new V(-unit.z,0,unit.x),across*dt)
   if(!hits(q.x,q.z,.28)&&!safe(q.x,q.z))pos.copy(q)
  }
  syncCopRig(dt,walk?moveSp:0,aim,0)
  wait-=dt
  if(aim&&wait<=0){
   const starBoost=Math.max(0,(state.stars||1)-1)*.1
   wait=Math.max(.48,(prefs.easy?1.25:.72)-starBoost);flash=.103;state.shots++
   if(copRig){copRig.triggerShot();copRig.setFlash(true)}
   const muzzlePos=copRig?copRig.getMuzzleWorld(new V()):pos.clone().add(new V(0,1.42,0))
   trace.geometry.setFromPoints([muzzlePos,p.clone().add(new V(0,1.05,0))])
   sound(138,.25,.104,'sawtooth',40);sound(69,.36,.088,'triangle',28)
   const dmgMult=(state.abilityTime>0&&state.abilityMode===2)?.5:1
   const dmg=(prefs.easy?14:22)*dmgMult
   if(state.damagePlayer)state.damagePlayer(dmg,'Polis ateşi')
   else{
    state.health=Math.max(0,state.health-dmg)
    document.getElementById('lens').animate([{boxShadow:'inset 0 0 112px #b62516cc'},{boxShadow:'inset 0 0 0 transparent'}],{duration:490})
   }
  }
  return aim||!visible||ride&&Math.abs(ride.speed)>2?Infinity:d
 }
 function stagger(){stun=4.2;a.down=1;toast('Polis geri çekildi.')}
 function warmVis(show){ensureRigs();show(trace);show(copRig?.root);show(drvRig?.root)}
 return {deploy,tick,clear,retire,stagger,flee,animate,prewarm:ensureRigs,warmVis,reset(){run=0;retiring=0;driver.root.visible=false;if(drvRig)drvRig.root.visible=false;clear()}}
}
