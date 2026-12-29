import * as T from 'three'
import {scene,PI,clamp,part,V,canvas,group} from './scene'
import {walker,people} from './people'
import {hits} from './city'
import {prefs} from './weather'

function actor(kind){
 walker(0,0,0,0,kind)
 const a=people.at(-1)
 a.manual=true;a.root.visible=false
 return a
}
function stride(a,t,walk,aim){
 const phase=Math.sin(t*10)*walk
 a.body.position.y=.04*Math.abs(phase)
 for(const l of a.limbs){
  l.leg.rotation.x=phase*l.s*.67
  l.shin.rotation.x=.12+Math.max(0,Math.cos(t*10)*l.s)*walk*.79
  l.arm.rotation.x=aim?-1.29:-phase*l.s*.53
  l.arm.rotation.z=aim?-l.s*.29:l.s*.1
  l.fore.rotation.x=aim?-.32:-.34
 }
}
export function officers(state,sound,toast,safe){
 const a=actor('patrol'),driver=actor('driver'),pos=a.root.position
 state.officer=a
 const tag=canvas(192,64,c=>{c.fillStyle='#122038';c.fillRect(0,0,192,64);c.font='bold 51px Segoe UI';c.fillStyle='white';c.fillText('POLİS',16,53)})
 const patch=part(a.body,-.067,1.187,.18,.158,.061,1,new T.MeshBasicMaterial({map:tag}),new T.PlaneGeometry())
 const prop=group(a.body,0,1.21,.61)
 part(prop,0,0,0,.061,.082,.215,0x1a202e)
 part(prop,0,-.072,-.055,.059,.119,.062,0x273341)
 const muzzle=part(prop,0,0,.139,.089,.093,.15,new T.MeshBasicMaterial({color:0xffc579}))
 const trace=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0xffbe7a,transparent:true,opacity:.62}))
 trace.frustumCulled=false;scene.add(trace)
 let wait=0,exit=0,stun=0,flash=0,run=0,angle=0
 function clear(){
  state.foot=false;a.root.visible=trace.visible=false;wait=exit=stun=flash=0
  a.dead=false;a.hp=3;a.down=0;a.body.rotation.x=0;a.body.position.y=0
 }
 clear()
 function flee(v){
  driver.down=0;driver.hp=2;driver.body.rotation.x=0;run=4.5;angle=v.yaw+PI/2
  driver.root.position.copy(v.root.position);driver.root.rotation.y=angle
  driver.root.visible=true
 }
 function animate(t,dt){
  if(run<=0)return
  run-=dt;driver.root.visible=run>0;if(driver.down){driver.body.rotation.x=-Math.min(1.54,(t-driver.down)*4);return}stride(driver,t,1,false)
  const q=driver.root.position
  let x=q.x+Math.sin(angle)*dt*3.2,z=q.z+Math.cos(angle)*dt*3.2
  if(hits(x,z,.26)){angle+=PI*.5;driver.root.rotation.y=angle}
  else q.set(x,.035,z)
 }
 function deploy(car){
  clear();state.foot=true;car.speed=0;car.driver.visible=false
  a.root.visible=true;exit=.86;wait=1.45;pos.copy(car.root.position)
  toast('Polis araçtan indi.')
 }
 function tick(car,p,ride,t,dt){
  const d=pos.distanceTo(p)
  flash-=dt;muzzle.visible=trace.visible=flash>0
  if(a.dead){
   car.door.rotation.y=0;prop.visible=muzzle.visible=trace.visible=false
   a.body.rotation.x=-Math.min(1.55,(t-a.down)*4)
   a.body.position.y=.14;a.root.visible=t-a.down<12
   return Infinity
  }
  if(exit>0){
   exit=Math.max(0,exit-dt)
   const k=1-exit/.86
   car.door.rotation.y=-Math.sin(k*PI)*1.22
   pos.copy(car.root.position).addScaledVector(new V(Math.cos(car.yaw),0,-Math.sin(car.yaw)),1.62*k)
   stride(a,t,.44,false);prop.visible=false
   return Infinity
  }
  if(stun>0){
   stun-=dt;a.body.rotation.x=-1.16*Math.min(1,stun*2);prop.visible=false
   if(stun<=0){a.body.rotation.x=0;a.down=0;a.hp=3;wait=1}
   return Infinity
  }
  if(ride&&d>14&&!car.taken){clear();car.driver.visible=true;return Infinity}
  const unit=p.clone().sub(pos);unit.y=0;unit.normalize()
  a.root.rotation.y=Math.atan2(unit.x,unit.z)
  let visible=d<19
  for(let i=.5;visible&&i<d;i+=.5){
   let x=pos.x+unit.x*i,z=pos.z+unit.z*i
   if(hits(x,z,.09,1)||safe(x,z))visible=false
  }
  const aim=visible&&!ride&&state.id>=0
  const walk=d>(aim?6.6:1.5)
  if(walk){
   const across=aim?Math.cos(t*1.5)*.72:0
   const q=pos.clone().addScaledVector(unit,dt*(aim?1.9:3.68)).addScaledVector(new V(-unit.z,0,unit.x),across*dt)
   if(!hits(q.x,q.z,.28)&&!safe(q.x,q.z))pos.copy(q)
  }
  stride(a,t,walk?1:0,aim);prop.visible=aim
  wait-=dt
  if(aim&&wait<=0){
   wait=prefs.easy?2.05:1.23;flash=.103;state.shots++
   trace.geometry.setFromPoints([muzzle.getWorldPosition(new V()),p.clone().add(new V(0,1,0))])
   sound(138,.25,.104,'sawtooth',40);sound(69,.36,.088,'triangle',28)
   if(!(prefs.easy&&state.shots%3===1)){
    state.health=Math.max(0,state.health-(prefs.easy?6:12))
    document.getElementById('lens').animate([{boxShadow:'inset 0 0 112px #b62516cc'},{boxShadow:'inset 0 0 0 transparent'}],{duration:490})
   }
  }
  return aim||!visible||ride&&Math.abs(ride.speed)>2?Infinity:d
 }
 function stagger(){stun=4.2;a.down=1;toast('Polis geri çekildi.')}
 return {deploy,tick,clear,stagger,flee,animate,reset(){run=0;driver.root.visible=false;clear()}}
}
