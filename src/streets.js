import {homeZone} from './flat'
import {clubZone} from './club'
import {response} from './response'
import {officers} from './patrol'
import * as T from 'three'
import {V,PI,scene,camera,part,group,mix,clamp,canvas} from './scene'
import {people,walker} from './people'
import {hits,walls} from './city'
import {rides,traffic,vehicle,animateVehicle} from './vehicles'
import {path} from './nav'
import {kit,prop} from './studio'
import {prefs,ambience} from './weather'
import {inside} from './mall'
const $=id=>document.getElementById(id)
export const street={id:-1,shots:0,foot:false,aim:false,shoot:false,tap:false,zoom:0,kick:0,heat:0,stars:0,cop:null,fireTime:0,ammo:[12,24,6],delay:0,load:0,health:100,points:0,hidden:null,witness:null,wantedPlate:null,wantedModel:null,apbTime:0,wantedOutfit:'',flushDog:false}
export const safe=(x,z)=>homeZone(x,z)||clubZone(x,z)||(z<22&&z> -68&&Math.abs(x)<47)||(z<189&&z>143&&Math.abs(x-155)<25)||inside(x,z)
export const rivals=[]
export function crowd(p,t,dt,clock){
 const hour=clock/60,count=Math.ceil((prefs.density?28:14)*(hour<6||hour>=23?.48:hour>=7&&hour<10||hour>=16&&hour<20?1:.82))
 for(let [i,v] of traffic.entries()){
  const s=i%2===0?1:-1,q=v.root.position
  if(v.taken)continue
  if(i>=count){v.root.visible=false;continue}
  v.root.visible=q.distanceToSquared(camera.position)<124*124
  let route=v.route
  if(!route){
   const u=(i%5-2)*80,z=68*(Math.floor(i/5)%3),offset=3*s
   let points=[[u-80,z],[u+80,z],[u+80,z+136],[u-80,z+136]]
   if(s<0)points.reverse()
   route=v.route=points.map(([a,b],j)=>new V(a-.28*b+(j===0||j===3?3:-3),.032,b+(j<2?offset:-offset)))
   v.edge=i%4;v.at=.05+(i*13%34)/40
  }
  const a=route[v.edge],b=route[(v.edge+1)%4],len=a.distanceTo(b)
  let dir=b.clone().sub(a).normalize(),brake=false
  for(let o of [p,...rides.map(r=>r.root.position),...traffic.filter(r=>r!==v&&r.root.visible).map(v=>v.root.position)]){
   const dx=o.x-q.x,dz=o.z-q.z,along=dx*dir.x+dz*dir.z
   if(along>.3&&along<(o===p?3.2:5.8)&&Math.abs(dx*dir.z-dz*dir.x)<1.97)brake=true
  }
  v.cruise??=v.speed
  v.speed=mix(v.speed,brake?0:v.cruise,1-Math.exp(-dt*(brake?9:2)))
  v.at+=dt*v.speed/len
  if(v.at>=1){v.edge=(v.edge+1)%4;v.at=0}
  q.lerpVectors(a,b,v.at)
  const yaw=Math.atan2(dir.x,dir.z)
  v.yaw+=Math.atan2(Math.sin(yaw-v.yaw),Math.cos(yaw-v.yaw))*Math.min(1,dt*5)
  v.beams.visible=ambience.night>.35&&q.distanceToSquared(camera.position)<3600
  if(v.root.visible)animateVehicle(v,dt)
 }
}
export function setupStreets(person,sound,noise,toast,penalty){
 let state=street
 const models=[0,1,2].map(prop)
 const patrol=officers(state,sound,toast,safe),support=response(state,sound,toast,safe);state.support=support
 function cruiser(){
 const car=vehicle(false,0,0,0,0xe1e3e9,true);traffic.pop();car.root.visible=false;car.name='Polis aracı';car.police=true
 const blue=new T.MeshBasicMaterial({color:0x2b6cff}),red=new T.MeshBasicMaterial({color:0xff1d33})
 part(car.body,0,1.63,0,1.08,.06,.26,0x212834)
 for(let s of [-1,1]){
  part(car.body,s*.26,1.71,0,.49,.122,.226,s>0?blue:red)
  let label=canvas(384,96,c=>{c.fillStyle='#103f94';c.fillRect(0,0,384,96);c.fillStyle='white';c.font='bold 77px Segoe UI';c.fillText('POLİS',76,79)})
  let m=new T.Mesh(new T.PlaneGeometry(1.83,.31),new T.MeshBasicMaterial({map:label}));m.rotation.y=s*PI*.5;m.position.set(.992*s,.64,0);car.body.add(m)
 }
 const siren=new T.PointLight(0x235af4,0,8);car.body.add(siren);siren.position.y=1.86
 return {car,siren,red,blue}
 }
 const pool=[cruiser()]
 let {car,siren,red,blue}=pool[0];street.cop=car
 function claim(v,p){
  if(v===car){
   v.taken=true;traffic.push(v);siren.intensity=0;state.heat=23;caught=0
   state.wantedPlate=v.plate;state.wantedModel=v.name;state.apbTime=95
   toast('Polis aracı alındı.')
  }else{
   v.taken=true;v.beams.visible=false;v.driver.visible=false;patrol.flee(v)
   if(!safe(p.x,p.z)){alert(p,v);triggerWitness(p,'Araç hırsızlığı')}
   toast('Araç alındı   •   '+(state.heat?'Polis peşinde':'Sürücü uzaklaştı'))
  }
  v.speed=0
 }
 function reset(){
  clear();patrol.reset();state.shots=0;state.wantedPlate=state.wantedModel=null;state.apbTime=0;state.wantedOutfit=''
  if(state.hidden){state.hidden.dump.open=0;person.root.visible=true;state.hidden=null}
  clearWitness()
  for(let i=traffic.length-1;i>=0;i--){
   const v=traffic[i]
   if(!v.taken)continue
   v.taken=false;v.driver.visible=true;v.root.visible=false;v.speed=v.cruise||0
   if(v.police)traffic.splice(i,1)
  }
 }
 const witnessMark=group(scene)
 part(witnessMark,0,.35,0,.14,.44,.14,new T.MeshBasicMaterial({color:0xffa726}))
 part(witnessMark,0,0,0,.15,.15,.15,new T.MeshBasicMaterial({color:0xff3d2e}))
 witnessMark.visible=false
 function clearWitness(){
  if(state.witness){state.witness.npc.witnessing=false;state.witness=null}
  witnessMark.visible=false
 }
 function triggerWitness(p,reason='Şüpheli olay'){
  if(state.witness||safe(p.x,p.z))return false
  let best=null,bestD=32
  for(const npc of people){
   if(npc.manual||npc.down||npc.kind==='rival'||npc.kind==='patrol'||npc.kind==='club')continue
   if(!npc.root.visible&&npc.root.position.distanceTo(p)>20)continue
   const q=npc.root.position
   if(safe(q.x,q.z))continue
   const d=Math.hypot(q.x-p.x,q.z-p.z)
   if(d<bestD){bestD=d;best=npc}
  }
  if(!best)return false
  const bonus=state.witnessBonus?.()||0
  best.witnessing=true;best.root.visible=true
  state.witness={npc:best,timer:7+bonus,maxTime:7+bonus,reason}
  witnessMark.visible=true
  sound(880,.15,.055,'triangle',640)
  toast('Tanık polisi arıyor! ('+Math.ceil(state.witness.timer)+' sn) • Yaklaş ve E ile durdur')
  return true
 }
 function resolveWitness(mode){
  if(!state.witness)return false
  const npc=state.witness.npc
  npc.witnessing=false
  if(mode==='scare'){npc.fear=panic+12;toast('Tanık korktu ve telefonu kapattı.')}
  else toast('Tanık ikna edildi • İhbar iptal.')
  state.witness=null;witnessMark.visible=false
  sound(520,.14,.045,'sine',720)
  return true
 }
 function toggleHide(p,dump){
  if(state.hidden){
   const h=state.hidden
   h.dump.open=1;setTimeout(()=>{h.dump.open=0},360)
   person.root.visible=true
   p.set(h.x,0,h.z)
   state.hidden=null;state.flushDog=false
   sound(190,.15,.05,'triangle',130)
   toast('Saklandığın yerden çıktın.')
   return true
  }
  if(!dump)return false
  const stealth=!state.heat||!!state.search
  dump.open=1;setTimeout(()=>{dump.open=0},460)
  equip(-1)
  state.hidden={dump,stealth,x:p.x,z:p.z}
  person.root.visible=false;state.flushDog=false
  sound(155,.18,.06,'triangle',90)
  toast(stealth?'Konteynere saklandın • Polis yakından geçiyor.':'Polis saklandığını gördü!')
  return true
 }
 function disguise(newOutfit){
  if(!state.heat||!state.wantedOutfit||newOutfit===state.wantedOutfit)return false
  if(!state.search&&!safe(person.root.position.x,person.root.position.z)){
   toast('Polis seni görürken kıyafet işe yaramadı.')
   return false
  }
  state.heat=Math.max(0,state.heat-15)
  state.wantedOutfit=''
  if(state.heat<=0){clear();toast('Kıyafet değişti • Polis eşkâli kaybetti!')}
  else{state.stars=state.heat>25?3:state.heat>18?2:1;toast('Kıyafet değişti • Aranma seviyesi düştü!')}
  sound(680,.18,.055,'sine',920)
  return true
 }
 function clearPlate(oldPlate){
  if(state.wantedPlate&&(!oldPlate||state.wantedPlate===oldPlate)){
   state.wantedPlate=null;state.wantedModel=null;state.apbTime=0
   return true
  }
  return false
 }
 const flare=new T.PointLight(0xffaf68,0,4);scene.add(flare)
 const flash=part(scene,0,0,0,.063,.087,.082,new T.MeshBasicMaterial({color:0xffdea6}));flash.visible=false
 for(let [x,z] of [[-187,242],[-180,247],[-194,235],[-125,213],[104,264],[110,264]]){
  const root=walker(x,z,0,0,'rival')
  let npc=people.at(-1)
  const badge=part(root,0,2.06,0,.174,.174,.174,new T.MeshBasicMaterial({color:0xff5833}),new T.OctahedronGeometry(.7))
  npc.badge=badge;npc.hp=2;rivals.push(npc)
 }
 const line=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0xffdf92,transparent:true,opacity:.81}));line.visible=false;line.frustumCulled=false;scene.add(line)
 const headLamp=new T.SpotLight(0xffefc4,0,32,.55,.6,1.4)
 scene.add(headLamp,headLamp.target)
 let chase=0,route=[],caught=0,panic=0,hit=0,contact=0,apbPatrol=0
 function clear(){
  support.clear();patrol.clear();car.door.rotation.y=0;state.heat=state.stars=0;car.root.visible=!!car.taken;siren.intensity=0;chase=caught=0;route=[];state.wantedOutfit='';state.flushDog=false
 }
 function equip(i){
  $('world').style.cursor=i<0?'':'none';if(i<0&&document.pointerLockElement)document.exitPointerLock()
  models.forEach(o=>o.g.removeFromParent())
  state.id=i;state.aim=state.shoot=state.tap=false;state.load=state.zoom=state.kick=state.delay=0
  if(i>=0){
   person.root.add(models[i].g);sound(239,.17,.065,'triangle',113)
   if(!state.heat&&!safe(person.root.position.x,person.root.position.z))triggerWitness(person.root.position,'Silah gösterimi')
  }
 }
 function load(){
  if(state.id<0||state.load>0||state.ammo[state.id]===kit[state.id].count)return
  state.load=1.1;sound(241,.136,.059,'triangle',78)
 }
 function police(p,ride,t,dt){
  if(!state.heat)return
  let pos=car.root.position,dist=state.foot?state.officer.root.position.distanceTo(p):pos.distanceTo(p)
  const coolMult=(state.hidden?.stealth?3.4:dist>27?1.9:1)*(state.heatDecay?.()||1)
  state.heat=Math.max(0,state.heat-dt*coolMult)
  if(state.heat===0||safe(p.x,p.z)){clear();toast(state.hidden?'Polis uzaklaştı • E ile çıkabilirsin.':'Takip sona erdi.');return}
  state.stars=state.heat>25?3:state.heat>18?2:1
  support.tick(p,ride,t,dt)
  if(state.hidden){
   if(state.flushDog){toast('Polis köpeği saklandığın yeri buldu!');toggleHide(p)}
   else if(!state.hidden.stealth&&dist<5.5){toast('Polis saklandığın konteyneri açtı!');toggleHide(p)}
  }
  let seen=dist<42&&!state.officer.dead&&!state.hidden?.stealth
  let watcher=state.foot?state.officer.root.position:pos
  for(let i=1;seen&&i<dist;i+=1.25)if(hits(watcher.x+(p.x-watcher.x)*i/dist,watcher.z+(p.z-watcher.z)*i/dist,.08,1.4))seen=false
  if(seen){
   state.lastSeen=p.clone();state.blind=0
   if(ride&&!ride.passenger){state.wantedPlate=ride.plate;state.wantedModel=ride.name;state.apbTime=95}
   else if(state.outfitNow)state.wantedOutfit=state.outfitNow()
  }
  else{state.blind=(state.blind||0)+dt;state.heat=Math.max(.001,state.heat-dt*(state.hidden?.stealth?1.2:.4))}
  state.search=!seen
  car.root.visible=true
  let phase=Math.sin(t*15)>0
  blue.color.set(phase?0x224aff:0x102d58);red.color.set(phase?0x462226:0xff2a39)
  siren.color.set(phase?0x2466fe:0xff1629);siren.intensity=car.taken?0:15
  if(!state.foot&&(!ride||Math.abs(ride.speed)<2)&&dist<(state.id>=0?11:5.7))patrol.deploy(car)
  if(state.foot){
   dist=patrol.tick(car,p,ride,t,dt)
   if(state.health<=0){clear();equip(-1);state.health=100;penalty(10);toast('Takip sona erdi   •   10 ₺ ceza');return}
  }else{
  chase-=dt
  if(chase<=0){
   const to=state.lastSeen||p;chase=.66;route=path(pos.x,pos.z,[to.x,to.z]).reverse().map(([x,z])=>new V(x,.033,z))
  }
  while(route.length>1&&route[0].distanceTo(pos)<3.4)route.shift()
  const goal=route[0]||p
  let direction=goal.clone().sub(pos);direction.y=0;direction.normalize()
  let angle=Math.atan2(direction.x,direction.z)
  car.yaw+=Math.atan2(Math.sin(angle-car.yaw),Math.cos(angle-car.yaw))*Math.min(1,dt*6)
  car.speed=dist<3?0:ride?((prefs.easy?11:17)+(state.stars-1)*1.35):(prefs.easy?3.85:5.6)
  let q=pos.clone().addScaledVector(direction,dt*car.speed)
  if(!hits(q.x,q.z,.9)&&!safe(q.x,q.z))pos.copy(q)
  else if(route.length>1)route.shift()
  animateVehicle(car,dt)
  }
  caught=clamp(caught+(dist<2.72?dt:-dt*2),0,4)
  if(caught>(prefs.easy?3:1.9)){
   clear();equip(-1);penalty(10);toast('Takip bitti   •   10 ₺ ceza')
  }
 }
 function alert(p,ride){
  if(ride&&!ride.passenger){state.wantedPlate=ride.plate;state.wantedModel=ride.name;state.apbTime=95}
  else if(state.outfitNow)state.wantedOutfit=state.outfitNow()
  if(!state.heat){
   if(car.taken){
    let next=pool.find(o=>!o.car.taken)
    if(!next){next=cruiser();pool.push(next)}
    ;({car,siren,blue,red}=next);street.cop=car
   }
   car.driver.visible=true;state.shots=0;state.lastSeen=p.clone()
   let z=clamp(Math.round(p.z/68)*68,0,272),x=clamp(p.x+(p.x<0?32:-32),-235-.28*z,235-.28*z)
   if(safe(x,z))z=clamp(z+68,0,272)
   car.root.position.set(x,.033,z);chase=0;state.heat=prefs.easy?14:22
  }else state.heat=Math.min(30,state.heat+4)
  for(let npc of people)if(npc.len&&npc.root.position.distanceTo(p)<32)npc.fear=panic+6
 }
 function fire(p,t){
  let i=state.id,k=kit[i]
  if(state.load>0||state.delay>0||!k)return
  if(!state.ammo[i]){load();return}
  if(safe(p.x,p.z))return
  const dir=camera.getWorldDirection(new V()),start=camera.position
  let stop=58
  for(let r=.25;r<58;r+=.28){
   const x=start.x+r*dir.x,z=start.z+r*dir.z,y=start.y+r*dir.y
   if(safe(x,z)){if(r<12){toast('Güvenli bölge');return}stop=r;break}
   if(y<.09||hits(x,z,.05,y)){stop=r;break}
  }
  let target=null
  for(let npc of people){
   const q=npc.root.position
   if(npc.down||!npc.root.visible||safe(q.x,q.z))continue
   let delta=q.clone().add(new V(0,.96,0)).sub(start),r=delta.dot(dir)
   if(r<=0||r>stop)continue
   let error=delta.addScaledVector(dir,-r)
   if(Math.hypot(error.x,error.z)<(prefs.easy?.68:.38)&&Math.abs(error.y)<.97){target=npc;stop=r}
  }
  state.ammo[i]--;state.delay=k.delay;state.kick+=.051*k.kick;state.fireTime=.078;noise(i);sound(87,.21,.13,'triangle',40)
  models[i].tip.getWorldPosition(flare.position);flash.position.copy(flare.position)
  const ep=start.clone().addScaledVector(dir,stop)
  line.geometry.setFromPoints([flare.position,ep])
  if(target){
   target.hp??=2;target.hp-=i===2?2:1;hit=.26
   if(target.hp<=0&&target.kind==='patrol'){target.dead=true;target.down=t;state.heat=30;toast('Takviye çağrıldı.')}
   else if(target.kind!=='rival'&&target.kind!=='patrol'){
    if(target.hp<=0){target.down=t;target.hp=2}
    target.fear=t+8
   }
   else if(target.hp<=0){target.down=t;target.hp=2;state.points++;toast('Rakip etkisiz   •   '+state.points)}
   sound(1270,.15,.052,'sine',415)
  }
  alert(p)
 }
 function step(p,ride,t,dt,heading,pitch,speed){
  patrol.animate(t,dt);panic=t;hit-=dt;contact-=dt
  if((safe(p.x,p.z)||ride)&&state.id>=0){equip(-1);if(!ride)toast('Güvenli bölge   •   Silah kaldırıldı.')}
  for(let npc of rivals){
   let q=npc.root.position,d=q.distanceTo(p)
   npc.moving=!npc.down&&d>1.58&&d<18&&!safe(p.x,p.z);npc.badge.visible=!npc.down&&d<48;npc.badge.position.y=2.1+.058*Math.sin(t*2)
   if(npc.down||d>18||safe(p.x,p.z))continue
   let dir=p.clone().sub(q);dir.y=0;dir.normalize();npc.root.rotation.y=Math.atan2(dir.x,dir.z)
   let to=q.clone().addScaledVector(dir,dt*(prefs.easy?1.15:1.86))
   if(d>1.58&&!hits(to.x,to.z,.34)){npc.x=q.x=to.x;npc.z=q.z=to.z}
   if(d<1.85&&!ride&&contact<=0){contact=1.74;state.health-=prefs.easy?6:11;sound(117,.26,.1,'triangle',33)
    $('lens').animate([{boxShadow:'inset 0 0 140px #b21c0bbb'},{boxShadow:'inset 0 0 0 #b21c0b00'}],{duration:440})
    if(state.health<=0){clear();equip(-1);p.set(-54,0,98);state.health=100;toast('Garda kendine geldin.')}
   }
  }
  if(contact< -5&&!state.foot)state.health=Math.min(100,state.health+dt*2.4)
  if(state.witness){
   const w=state.witness,npc=w.npc,q=npc.root.position
   if(npc.down){clearWitness();toast('Tanık susturuldu.')}
   else{
    w.timer-=dt
    npc.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
    const rLimb=npc.limbs.find(l=>l.s===-1)
    if(rLimb){rLimb.arm.rotation.x=-1.65;rLimb.fore.rotation.x=-1.15}
    witnessMark.visible=true;witnessMark.position.set(q.x,2.24+.09*Math.sin(t*9),q.z);witnessMark.rotation.y=t*3.2
    if(w.timer<=0){
     clearWitness();alert(p,ride);state.heat=Math.min(30,state.heat+5)
     toast('Tanık 155’i aradı! Polis konumunu'+(ride?' ve plakanı':'')+' aldı.')
    }
   }
  }
  if(state.apbTime>0&&!state.heat){
   state.apbTime=Math.max(0,state.apbTime-dt)
   if(state.apbTime<=0){state.wantedPlate=state.wantedModel=null;car.root.visible=!!car.taken}
   else{
    // Patrol cruiser roves along central boulevard scanning plates/models
    apbPatrol+=dt*.14
    if(!car.taken){
     car.root.visible=true
     const cx=Math.sin(apbPatrol)*120,cz=136+Math.cos(apbPatrol*.7)*68
     const dx=cx-car.root.position.x,dz=cz-car.root.position.z
     if(Math.hypot(dx,dz)>.2)car.yaw=Math.atan2(dx,dz)
     car.root.position.lerp(new V(cx,.033,cz),Math.min(1,dt*1.8))
     car.speed=6;animateVehicle(car,dt)
     const phase=Math.sin(t*8)>0
     blue.color.set(phase?0x224aff:0x102d58);red.color.set(phase?0x462226:0xff2a39);siren.intensity=0
    }
    if(ride&&!ride.passenger&&!safe(p.x,p.z)){
     const info=state.plateInfo?.(ride)||{}
     const dCop=car.root.position.distanceTo(p)
     const nearUnit=dCop<26||traffic.some(v=>v!==ride&&v.root.visible&&v.root.position.distanceTo(p)<8&&Math.abs(p.z-Math.round(p.z/68)*68)<8)
     if(!info.hidden&&ride.plate===state.wantedPlate&&dCop<28){
      alert(p,ride);toast('Plaka tespit edildi ('+ride.plate+')! Polis takibe geçti.')
     }else if(ride.name===state.wantedModel&&dCop<12&&nearUnit){
      alert(p,ride);toast('Aranan araç modeli eşleşti ('+ride.name+')!')
     }
    }
   }
  }
  police(p,ride,t,dt)
  headLamp.intensity=ride?ambience.night*155:0
  if(ride){
   const dx=Math.sin(ride.yaw),dz=Math.cos(ride.yaw)
   headLamp.position.set(p.x+dx*2.2,1,p.z+dz*2.2);headLamp.target.position.set(p.x+dx*14,0,p.z+dz*14)
  }
  state.fireTime-=dt;state.delay-=dt;state.kick*=Math.exp(-dt*14)
  state.zoom=mix(state.zoom,Number(state.aim&&!state.load&&state.id>=0),1-Math.exp(-dt*14))
  if(state.load>0){state.load-=dt;if(state.load<=0){state.ammo[state.id]=kit[state.id].count;sound(411,.1,.05,'triangle')}}
  if(state.id>=0){
   const model=models[state.id],z=state.zoom,drop=state.load>0?Math.sin(state.load*PI/1.1):0
   let pivot=model.g
   pivot.position.set(-.132,1.16+.201*z-.16*drop,.271+.063*z-state.kick)
   pivot.rotation.set(pitch+.54*(1-z)+drop*.72-state.kick,-.018,drop*.28,'YXZ')
   pivot.updateMatrix()
   for(let s of [-1,1]){
    let side=s<0?'Right':'Left'
    person.reach(side,new V(s<0?-.022:.054,0,s<0?-.041:state.id?.061:0).applyMatrix4(pivot.matrix),1)
    person.aim(side+'Hand',side+'HandMiddle1',[-s*.42,.14,.87],1)
   }
   if(state.tap||state.shoot){fire(p,t);state.tap=false;if(state.id!==1)state.shoot=false}
  }
  flare.intensity=Math.max(0,state.fireTime*59);flash.visible=line.visible=state.fireTime>.016
  $('townSight').hidden=state.id<0;$('townAmmo').hidden=state.id<0
  if(state.id>=0){
   $('townSight').style.width=(25+(1-state.zoom)*24+state.kick*223+speed*1.38)+'px'
   $('townSight').classList.toggle('hit',hit>0)
   $('townAmmo').innerHTML=kit[state.id].title+' &nbsp; <b>'+(state.load>0?'···':state.ammo[state.id])+'</b> / '+kit[state.id].count
  }
  $('wanted').hidden=!state.heat&&!state.witness&&!(state.apbTime>0&&ride&&!ride.passenger)
  if(state.heat)$('wanted').textContent='★'.repeat(state.stars)+(state.hidden?.stealth?'   SAKLANILDI   ':state.search?'   ARANIYOR   ':state.foot?'   YAYA   ':'   ')+(caught>.1?'DURDURULUYORSUN':Math.ceil(state.heat)+' sn')+'   /   '+state.count+' POLİS'
  else if(state.witness)$('wanted').textContent='! TANIK İHBAR EDİYOR   •   '+Math.ceil(state.witness.timer)+' sn   (E: Durdur)'
  else if(state.apbTime>0&&ride&&!ride.passenger)$('wanted').textContent='APB ARAMA   •   '+(state.wantedPlate||state.wantedModel)+'   ('+Math.ceil(state.apbTime)+' sn)'
  if($('hp'))$('hp').style.width=state.health+'%'
 }
 return {equip,clear,load,step,claim,reset,triggerWitness,resolveWitness,toggleHide,disguise,clearPlate}
}
