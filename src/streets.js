// Real-Polatlı Traffic AI (OSM Road Graph, Red Lights, Honking, Siren Yield, Gunshot Panic)
// + Drive-By Shooting (Cars/Bikes/Heli!), Police Pursuits, Witnesses, Disguise & Special Ability Hooks!
import {homeZone} from './flat'
import {clubZone} from './club'
import {response} from './response'
import {officers} from './patrol'
import * as T from 'three'
import {V,PI,scene,camera,part,group,mix,clamp,canvas,isMobile} from './scene'
import {people,walker,npcEvent,visibleNpcs} from './people'
import {hits} from './city'
import {signals} from './cityprops'
import {rides,traffic,parked,vehicle,animateVehicle} from './vehicles'
import {triggerExplosion,spawnSpark,spawnThrowable,warmVfxShaders} from './fx'
import {path,roadAdj} from './nav'
import {kit,prop} from './studio'
import {prefs,ambience} from './weather'
import {inside} from './mall'
import {LANDMARKS,ROAD_NODES,ROAD_NODE_CLS} from './polatli-data'

const $=id=>document.getElementById(id)
export const street={id:-1,shots:0,foot:false,aim:false,shoot:false,tap:false,zoom:0,kick:0,heat:0,stars:0,cop:null,fireTime:0,ammo:[12,24,6,5,5],delay:0,load:0,health:100,points:0,hidden:null,witness:null,wantedPlate:null,wantedModel:null,apbTime:0,wantedOutfit:'',flushDog:false,abilityMode:0,abilityTime:0,abilityCharge:100}

const _v1=new V(),_v2=new V(),_v3=new V(),_v4=new V()
const charMat=new T.MeshStandardMaterial({color:0x1b1e23,roughness:.95,metalness:.15})
const STAR_SVG='<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>'

const LISE=LANDMARKS.lise,AVM=LANDMARKS.avm
export const safe=(x,z)=>homeZone(x,z)||clubZone(x,z)||(Math.abs(x-LISE.x)<32&&z>LISE.z-21&&z<LISE.z+25)||inside(x,z)
export const rivals=[]

// Real Polatlı Streamed On-Asphalt Traffic AI (56 active cars recycled around player!)
// Brakes smoothly for red lights, sirens, other/parked cars & pedestrians — halts realistically if driver is shot!
export function crowd(p,t,dt,clock,sfx,playerSiren=false){
 const hour=clock/60,count=Math.ceil((prefs.density?56:28)*(hour<6||hour>=23?.52:hour>=7&&hour<10||hour>=16&&hour<20?1:.88))
 const gunPanic=t-npcEvent.shotT<2.4
 for(let [i,v] of traffic.entries()){
  const q=v.root.position
  if(v.taken)continue
  if(v.destroyed){
   v.speed=mix(v.speed,0,1-Math.exp(-dt*5.5))
   v.root.visible=(v.burnT>0||q.distanceToSquared(camera.position)<140*140)
   continue
  }
  if(i>=count&&v.driverAlive){v.root.visible=false;continue}
  // If player shot and killed the driver inside the car, vehicle coasts to a halt!
  if(!v.driverAlive){
   v.speed=mix(v.speed,0,1-Math.exp(-dt*2.4))
   v.braking=false;v.beams.visible=false
   const nx=q.x+Math.sin(v.yaw)*v.speed*dt,nz=q.z+Math.cos(v.yaw)*v.speed*dt
   if(!hits(nx,nz,.95)){q.x=nx;q.z=nz}else{v.speed=0}
   v.root.visible=q.distanceToSquared(camera.position)<162*162
   if(v.root.visible&&Math.abs(v.speed)>.05)animateVehicle(v,dt)
   continue
  }
  // Proximity Streaming: smoothly recycle distant ambient AI cars right onto busy Polatlı avenues around player!
  const dPlayerSq=Math.hypot(q.x-p.x,q.z-p.z)
  if(dPlayerSq>135&&v.panic<=0&&!v.taken){
   for(let attempt=0;attempt<28;attempt++){
    const ni=Math.floor(Math.random()*ROAD_NODES.length)
    if(attempt<20&&(ROAD_NODE_CLS?.[ni]||0)<1)continue
    const [rx,rz]=ROAD_NODES[ni]
    const rd=Math.hypot(rx-p.x,rz-p.z)
    if(rd>24&&rd<102&&!safe(rx,rz)){
     v.node=ni;v.prevNode=-1;v.nextNode=-1;break
    }
   }
  }
  v.root.visible=q.distanceToSquared(camera.position)<162*162
  if(v.node==null||v.node>=ROAD_NODES.length){v.node=i%ROAD_NODES.length;v.prevNode=-1;v.nextNode=-1}
  if(v.nextNode<0||!roadAdj[v.node]?.length){
   const nbrs=roadAdj[v.node]||[]
   if(!nbrs.length){v.node=(v.node+1)%ROAD_NODES.length;continue}
   const choices=nbrs.filter(([n])=>n!==v.prevNode)
   const pick=(choices.length?choices:nbrs)[Math.floor((i*7+Math.floor(t))%(choices.length||nbrs.length))]
   v.nextNode=pick[0]
   const a=ROAD_NODES[v.node],b=ROAD_NODES[v.nextNode]
   const ex=b[0]-a[0],ez=b[1]-a[1],el=Math.hypot(ex,ez)||1
   v.yaw=Math.atan2(ex,ez)
   q.set(a[0]-(ez/el)*1.45,.033,a[1]+(ex/el)*1.45)
  }
  const src=ROAD_NODES[v.node],dest=ROAD_NODES[v.nextNode]
  const ex=dest[0]-src[0],ez=dest[1]-src[1],eLen=Math.hypot(ex,ez)||1
  const laneX=dest[0]-(ez/eLen)*1.45,laneZ=dest[1]+(ex/eLen)*1.45
  const dx=laneX-q.x,dz=laneZ-q.z,distDest=Math.hypot(dx,dz)
  if(distDest<2.6){
   v.prevNode=v.node;v.node=v.nextNode
   const nbrs=roadAdj[v.node]||[]
   const fwdX=Math.sin(v.yaw),fwdZ=Math.cos(v.yaw)
   const cands=nbrs.filter(([n])=>n!==v.prevNode)
   if(cands.length){
    cands.sort((a,b)=>{
     const pa=ROAD_NODES[a[0]],pb=ROAD_NODES[b[0]]
     const da=((pa[0]-src[0])*fwdX+(pa[1]-src[1])*fwdZ)/(Math.hypot(pa[0]-src[0],pa[1]-src[1])||1)
     const db=((pb[0]-src[0])*fwdX+(pb[1]-src[1])*fwdZ)/(Math.hypot(pb[0]-src[0],pb[1]-src[1])||1)
     return db-da
    })
    v.nextNode=Math.random()<.82?cands[0][0]:cands[Math.floor(Math.random()*Math.min(2,cands.length))][0]
   }else v.nextNode=v.prevNode
   continue
  }
  const dirX=dx/distDest,dirZ=dz/distDest

  if(gunPanic&&Math.hypot(q.x-npcEvent.shotX,q.z-npcEvent.shotZ)<36)v.panic=Math.max(v.panic||0,5.5)
  if(v.panic>0)v.panic=Math.max(0,v.panic-dt)

  let brake=false,blockedByPlayer=false
  const dPlayer=Math.hypot(p.x-q.x,p.z-q.z)
  if(playerSiren&&dPlayer<24&&dPlayer>3.5)brake=true
  if(!v.panic){
   for(let si=0;si<signals.length;si++){
    const s=signals[si]
    if(!s.red)continue
    const sx=s.x-q.x,sz=s.z-q.z,along=sx*dirX+sz*dirZ
    if(along>2.5&&along<10.5&&Math.abs(sx*dirZ-sz*dirX)<6.5){brake=true;break}
   }
  }
  const oxp=p.x-q.x,ozp=p.z-q.z,alongP=oxp*dirX+ozp*dirZ
  if(alongP>.3&&alongP<6.2&&Math.abs(oxp*dirZ-ozp*dirX)<2.35){brake=true;blockedByPlayer=true}
  if(!brake){
   for(let ri=0;ri<rides.length;ri++){
    const r=rides[ri];if(!r.root.visible)continue
    const ox=r.root.position.x-q.x,oz=r.root.position.z-q.z,along=ox*dirX+oz*dirZ
    if(along>.3&&along<7.2&&Math.abs(ox*dirZ-oz*dirX)<2.35){brake=true;break}
   }
  }
  if(!brake){
   for(let ti=0;ti<traffic.length;ti++){
    const r=traffic[ti];if(r===v||!r.root.visible)continue
    const ox=r.root.position.x-q.x,oz=r.root.position.z-q.z,along=ox*dirX+oz*dirZ
    if(along>.3&&along<7.2&&Math.abs(ox*dirZ-oz*dirX)<2.35){brake=true;break}
   }
  }
  if(!brake){
   for(let ki=0;ki<parked.length;ki++){
    const pk=parked[ki];if(!pk.root.visible)continue
    const ox=pk.root.position.x-q.x,oz=pk.root.position.z-q.z
    if(ox*ox+oz*oz>144)continue
    const along=ox*dirX+oz*dirZ
    if(along>.3&&along<7.2&&Math.abs(ox*dirZ-oz*dirX)<2.35){brake=true;break}
   }
  }
  if(!brake&&!v.panic&&v.root.visible){
   for(let pi=0;pi<visibleNpcs.length;pi++){
    const np=visibleNpcs[pi]
    if(np.down)continue
    const ox=np.root.position.x-q.x,oz=np.root.position.z-q.z,along=ox*dirX+oz*dirZ
    if(along>.5&&along<5.8&&Math.abs(ox*dirZ-oz*dirX)<1.75){brake=true;break}
   }
  }

  v.honkCd=Math.max(0,(v.honkCd||0)-dt)
  if(blockedByPlayer&&v.honkCd<=0&&v.root.visible&&sfx){v.honkCd=3.2+Math.random()*2;sfx.horn(false)}

  v.cruise??=v.speed||6.8
  v.braking=brake&&v.speed>.8
  const targetSp=brake?0:(v.panic>0?v.cruise*1.85:v.cruise)
  v.speed=mix(v.speed,targetSp,1-Math.exp(-dt*(brake?10.5:2.4)))
  const nx=q.x+dirX*v.speed*dt,nz=q.z+dirZ*v.speed*dt
  if(!hits(nx,nz,.95)){q.x=nx;q.z=nz}else{v.speed=0}
  const yaw=Math.atan2(dirX,dirZ)
  v.yaw+=Math.atan2(Math.sin(yaw-v.yaw),Math.cos(yaw-v.yaw))*Math.min(1,dt*8)
  v.beams.visible=ambience.night>.35&&q.distanceToSquared(camera.position)<4400
  if(v.root.visible)animateVehicle(v,dt)
 }
}

export function setupStreets(person,sound,noise,toast,penalty,sfx=null,onVehicleBlast=null,onWasted=null){
 let state=street
 const models=[0,1,2,3,4].map(prop)

 const cruiserLabel=canvas(384,96,c=>{c.fillStyle='#103f94';c.fillRect(0,0,384,96);c.fillStyle='white';c.font='bold 77px Segoe UI';c.fillText('POLİS',76,79)})
 const cruiserLabelMat=new T.MeshBasicMaterial({map:cruiserLabel})
 const sirenGlowTex=canvas(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.45,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)})
 function cruiser(){
  const car=vehicle(false,0,0,0,0xe1e3e9,true);traffic.pop();car.root.visible=false;car.name='Polis aracı';car.police=true
  const blue=new T.MeshBasicMaterial({color:0x2b6cff}),red=new T.MeshBasicMaterial({color:0xff1d33})
  const bHaloMat=new T.SpriteMaterial({map:sirenGlowTex,color:0x2b6cff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
  const rHaloMat=new T.SpriteMaterial({map:sirenGlowTex,color:0xff1d33,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
  part(car.body,0,1.63,0,1.08,.06,.26,0x212834)
  for(let s of [-1,1]){
   part(car.body,s*.26,1.71,0,.49,.122,.226,s>0?blue:red)
   const sp=new T.Sprite(s>0?bHaloMat:rHaloMat);sp.scale.set(1.5,1.5,1);sp.position.set(s*.28,1.76,0);car.body.add(sp)
   let m=new T.Mesh(new T.PlaneGeometry(1.83,.31),cruiserLabelMat);m.rotation.y=s*PI*.5;m.position.set(.992*s,.64,0);car.body.add(m)
  }
  // Additive roof strobe halo instead of per-cruiser PointLight (eliminates 5 extra dynamic lights from all PBR shaders!)
  const siren={_i:0,color:{set(){}},get intensity(){return this._i},set intensity(v){this._i=v;const p=v>1;bHaloMat.opacity=p?(blue.color.b>.6?.75:.1):0;rHaloMat.opacity=p?(red.color.r>.6?.75:.1):0}}
  car.lightbar={siren,red,blue}
  return {car,siren,red,blue}
 }
 const patrol=officers(state,sound,toast,safe),support=response(state,sound,toast,safe,sfx,cruiser);state.support=support
 const pool=[cruiser()]
 let {car,siren,red,blue}=pool[0];street.cop=car

 function charVehicle(v){
  if(!v.charBackup)v.charBackup=[]
  v.body.traverse(o=>{
   if(!o.isMesh||!o.material||o===v.plateMesh)return
   if(!o.userData.charOrig){o.userData.charOrig=o.material}
   o.material=charMat;v.charBackup.push(o)
  })
  v.body.rotation.x=-.045;v.body.rotation.z=.05
 }

 function explodeVehicle(v,p,t){
  if(!v||v.destroyed)return
  v.hp=0;v.destroyed=true;v.burnT=14;v.speed=0;v.boosting=false;v.braking=false
  if(v.beams)v.beams.visible=false
  if(v.flame)v.flame.visible=false
  if(v.driverAlive){v.driverAlive=false;if(v.driver)v.driver.rotation.x=.78}
  charVehicle(v)
  const q=v.root.position
  triggerExplosion(q.x,1.0,q.z,v.police?1.8:1.55,sfx)
  toast((v.name||'Araç')+' patladı!')
  // Blast shockwave: injure/knock down nearby NPCs, cops & chain-damage neighboring vehicles!
  for(const npc of people){
   if(npc.down||!npc.root.visible)continue
   const d=npc.root.position.distanceTo(q)
   if(d<8.5){
    npc.hp=0;npc.down=t
    if(npc.kind==='patrol'){npc.dead=true;state.heat=30}
    else if(npc.kind==='rival'){state.points++}
   }else if(d<22)npc.fear=t+8
  }
  for(const u of support.units){
   if(u.live&&!u.agent.dead&&u.agent.root.position.distanceTo(q)<8.5){u.agent.dead=true;u.agent.down=t}
  }
  const all=[...rides,...traffic,...parked,...pool.map(o=>o.car),...support.cruisers]
  for(const o of all){
   if(o===v||o.destroyed||!o.root.visible)continue
   const d=o.root.position.distanceTo(q)
   if(d<7.5)damageVehicle(o,Math.round((1-d/7.5)*95),null,p,t)
  }
  const dPly=p.distanceTo(q)
  if(dPly<9.5&&!safe(p.x,p.z))damagePlayer(Math.round((1-dPly/9.5)*85),'Araç patlaması')
  if(onVehicleBlast)onVehicleBlast(v,q,p)
  if(!safe(p.x,p.z))alert(p,null)
 }

 function damageVehicle(v,dmg,hitPt,p,t){
  if(!v||v.destroyed||dmg<=0)return false
  v.hp=Math.max(0,(v.hp??100)-dmg)
  if(hitPt)spawnSpark(hitPt.x,hitPt.y,hitPt.z,0xffcf64,6,6.5)
  if(v.hp<=28&&v.ai&&v.driverAlive)v.panic=Math.max(v.panic||0,5)
  if(v.hp<=0){
   explodeVehicle(v,p,t)
   return true
  }
  return false
 }

 function claim(v,p){
  if(v===car){
   v.taken=true;v.sirenOn=false;traffic.push(v);siren.intensity=0;state.heat=23;caught=0
   state.wantedPlate=v.plate;state.wantedModel=v.name;state.apbTime=95
   toast('Polis aracı alındı • Q ile siren aç/kapa!')
  }else if(v.parked){
   v.taken=true;v.parked=false;v.beams.visible=false
   if(!safe(p.x,p.z))triggerWitness(p,'Park halindeki araç hırsızlığı')
   toast('Park halindeki araca bindin')
  }else{
   const hadDriver=!!v.driverAlive
   v.taken=true;v.beams.visible=false;v.driver.visible=false;v.driverAlive=false
   if(hadDriver)patrol.flee(v)
   if(!safe(p.x,p.z)){alert(p,v);triggerWitness(p,'Araç hırsızlığı')}
   toast(hadDriver?'Araç alındı • Sürücü uzaklaştı':'Araç alındı')
  }
  v.speed=0
 }
 function reset(){
  clear();patrol.reset();state.shots=0;state.wantedPlate=state.wantedModel=null;state.apbTime=0;state.wantedOutfit=''
  state.abilityTime=0;state.abilityCharge=100
  if(state.hidden){state.hidden.dump.open=0;person.root.visible=true;state.hidden=null}
  clearWitness()
  const restoreChar=v=>{
   if(v.charBackup){for(const m of v.charBackup)if(m.userData.charOrig)m.material=m.userData.charOrig;v.charBackup=null}
   v.hp=100;v.destroyed=false;v.burnT=0;v.body.rotation.set(0,0,0);v.body.position.y=0
  }
  for(const r of rides)restoreChar(r)
  for(const pk of parked){
   restoreChar(pk);pk.taken=false;pk.parked=true;pk.driverAlive=false;pk.driver.visible=false
   pk.root.position.set(pk.home[0],.033,pk.home[1]);pk.yaw=pk.root.rotation.y=pk.home[2]
  }
  for(let i=traffic.length-1;i>=0;i--){
   const v=traffic[i]
   restoreChar(v);if(v.driver){v.driver.rotation.x=0;v.driver.visible=true}
   v.driverAlive=!v.police;v.driverHp=1
   if(!v.taken)continue
   v.taken=false;v.driver.visible=true;v.driverAlive=true;v.root.visible=false;v.speed=v.cruise||0;v.sirenOn=false
   if(v.police)traffic.splice(i,1)
  }
 }

 const witnessMark=group(scene)
 part(witnessMark,0,.35,0,.14,.44,.14,new T.MeshBasicMaterial({color:0xffa726}))
 part(witnessMark,0,0,0,.15,.15,.15,new T.MeshBasicMaterial({color:0xff3d2e}))
 witnessMark.visible=false
 function clearWitness(){if(state.witness){state.witness.npc.witnessing=false;state.witness=null}witnessMark.visible=false}
 function triggerWitness(p,reason='Şüpheli olay'){
  if(state.witness||safe(p.x,p.z))return false
  // İkbal's Stealth Special Ability reduces witness detection radius by 60%!
  const stealth=state.abilityTime>0&&state.abilityMode===1
  let best=null,bestD=stealth?13:32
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
  const npc=state.witness.npc;npc.witnessing=false
  if(mode==='scare'){npc.fear=panic+12;toast('Tanık korktu ve telefonu kapattı.')}
  else toast('Tanık ikna edildi • İhbar iptal.')
  state.witness=null;witnessMark.visible=false;sound(520,.14,.045,'sine',720);return true
 }
 function toggleHide(p,dump){
  if(state.hidden){
   const h=state.hidden;h.dump.open=1;setTimeout(()=>{h.dump.open=0},360)
   person.root.visible=true;p.set(h.x,0,h.z);state.hidden=null;state.flushDog=false
   sound(190,.15,.05,'triangle',130);toast('Saklandığın yerden çıktın.');return true
  }
  if(!dump)return false
  const stealth=!state.heat||!!state.search
  dump.open=1;setTimeout(()=>{dump.open=0},460)
  equip(-1);state.hidden={dump,stealth,x:p.x,z:p.z};person.root.visible=false;state.flushDog=false
  sound(155,.18,.06,'triangle',90);toast(stealth?'Konteynere saklandın • Polis yakından geçiyor.':'Polis saklandığını gördü!')
  return true
 }
 function disguise(newOutfit){
  if(!state.heat||!state.wantedOutfit||newOutfit===state.wantedOutfit)return false
  if(!state.search&&!safe(person.root.position.x,person.root.position.z)){toast('Polis seni görürken kıyafet işe yaramadı.');return false}
  state.heat=Math.max(0,state.heat-15);state.wantedOutfit=''
  if(state.heat<=0){clear();toast('Kıyafet değişti • Polis eşkâli kaybetti!')}
  else{state.stars=state.heat>25?3:state.heat>18?2:1;toast('Kıyafet değişti • Aranma seviyesi düştü!')}
  sound(680,.18,.055,'sine',920);return true
 }
 function clearPlate(oldPlate){
  if(state.wantedPlate&&(!oldPlate||state.wantedPlate===oldPlate)){state.wantedPlate=null;state.wantedModel=null;state.apbTime=0;return true}
  return false
 }

 const flare=isMobile?{intensity:0,position:new V()}:new T.PointLight(0xffaf68,0,4)
 if(!isMobile)scene.add(flare)
 const flash=part(scene,0,0,0,.09,.12,.11,new T.MeshBasicMaterial({color:0xffdea6}));flash.visible=false
 // Rivals placed around real Polatlı Sanayi & industrial backstreets
 const SN=LANDMARKS.sanayi,KL=LANDMARKS.kulup
 for(let [x,z] of [[SN.x-10,SN.z+12],[SN.x+10,SN.z+16],[SN.x-18,SN.z+22],[SN.x+24,SN.z+4],[KL.x-18,KL.z-12],[KL.x+18,KL.z-12]]){
  const root=walker(x,z,0,0,'rival')
  let npc=people.at(-1)
  const badge=part(root,0,2.06,0,.174,.174,.174,new T.MeshBasicMaterial({color:0xff5833}),new T.OctahedronGeometry(.7))
  npc.badge=badge;npc.hp=2;rivals.push(npc)
 }
 const line=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0xffdf92,transparent:true,opacity:.85}));line.visible=false;line.frustumCulled=false;scene.add(line)
 const headLamp=isMobile?{intensity:0,position:new V(),target:{position:new V()}}:new T.SpotLight(0xffefc4,0,34,.55,.6,1.4)
 if(!isMobile)scene.add(headLamp,headLamp.target)
 let chase=0,route=[],caught=0,panic=0,hit=0,contact=0,apbPatrol=0,retireMain=0,lastStepT=0
 let lastWantedKey='',lastSightText='',lastAmmoHtml='',lastHpW=-1

 function playerWasted(reason='Ağır yaralandın'){
  clear();equip(-1);state.health=100;penalty(25)
  if(onWasted)onWasted(reason)
  else{
   person.root.position.set(LANDMARKS.sifa.doorX,.028,LANDMARKS.sifa.doorZ)
   toast('HASTANELİK OLDUN • Polatlı Can Hastanesi (-25 ₺)')
  }
 }
 function damagePlayer(dmg,reason=''){
  if(dmg<=0||state.health<=0||safe(person.root.position.x,person.root.position.z))return false
  state.health=Math.max(0,state.health-dmg)
  $('lens')?.animate([{boxShadow:'inset 0 0 135px #b21c0bcc'},{boxShadow:'inset 0 0 0 transparent'}],{duration:440})
  if(state.health<=0){playerWasted(reason);return true}
  return false
 }
 state.damagePlayer=damagePlayer

 function prewarm(compileFn){
  patrol.prewarm();support.prewarm()
  if(compileFn){
   const restore=[]
   const show=o=>{if(o&&!o.visible){restore.push(o);o.visible=true}}
   show(flash);show(line);show(car.root);show(witnessMark)
   for(const m of models)show(m.g)
   patrol.warmVis?.(show)
   support.warmUp(()=>warmVfxShaders(compileFn))
   for(const o of restore)o.visible=false
  }
 }

 function retire(){
  retireMain=(car.root.visible&&!car.taken&&!car.destroyed&&!car.driverDead)?8.5:0
  patrol.retire(car.yaw+PI);support.retire()
  car.door.rotation.y=0;state.heat=state.stars=state.search=0;siren.intensity=0;chase=caught=0;route=[];state.wantedOutfit='';state.flushDog=false
 }

 function clear(){
  retireMain=0
  support.clear();patrol.reset();car.door.rotation.y=0;state.heat=state.stars=state.search=0;car.root.visible=!!car.taken;siren.intensity=0;chase=caught=0;route=[];state.wantedOutfit='';state.flushDog=false
 }
 function equip(i){
  if(i===5)i=-1
  const wasUnarmed=state.id<0
  $('world').style.cursor=i<0?'':'none';if(i<0&&document.pointerLockElement)document.exitPointerLock()
  models.forEach(o=>o.g.removeFromParent())
  state.id=i;state.aim=state.shoot=state.tap=false;state.load=state.zoom=state.kick=state.delay=0
  if(i>=0){
   person.root.add(models[i].g);sound(239,.17,.065,'triangle',113)
   if(wasUnarmed)state.onEquip?.()
   if(!state.heat&&!safe(person.root.position.x,person.root.position.z))triggerWitness(person.root.position,'Silah gösterimi')
  }
 }
 function load(){
  if(state.id<0||state.load>0||state.ammo[state.id]===kit[state.id].count)return
  const fast=state.abilityTime>0&&state.abilityMode===2?.5:1
  state.load=(kit[state.id].throwable?.6:1.1)*fast;sound(241,.136,.059,'triangle',78)
 }

 function police(p,ride,t,dt){
  if(!state.heat){
   if(retireMain>0){
    retireMain-=dt
    if(!car.taken&&!car.destroyed&&!car.driverDead){
     const q=car.root.position,fx=Math.sin(car.yaw),fz=Math.cos(car.yaw),nx=q.x+fx*8.5*dt,nz=q.z+fz*8.5*dt
     if(hits(nx,nz,.95))car.yaw+=dt*2.2
     else q.set(nx,.033,nz)
     car.speed=8.5;animateVehicle(car,dt)
     if(retireMain<=0||q.distanceTo(p)>92){retireMain=0;car.root.visible=false}
    }else retireMain=0
   }
   support.tickRetire?.(p,t,dt)
   return
  }
  let pos=car.root.position,dist=state.foot?state.officer.root.position.distanceTo(p):pos.distanceTo(p)
  const coolMult=(state.hidden?.stealth?3.4:dist>38?1.65:1)*(state.heatDecay?.()||1)
  state.heat=Math.max(0,state.heat-dt*coolMult)
  if(state.heat===0||safe(p.x,p.z)){
   if(state.heat===0&&!safe(p.x,p.z))retire()
   else clear()
   toast(state.hidden?'Polis uzaklaştı • E ile çıkabilirsin.':'Takip sona erdi.');return
  }
  state.stars=state.heat>25?3:state.heat>18?2:1
  support.tick(p,ride,t,dt)
  if(state.health<=0)return
  if(state.hidden){
   if(state.flushDog){toast('Polis köpeği saklandığın yeri buldu!');toggleHide(p)}
   else if(!state.hidden.stealth&&dist<5.5){toast('Polis saklandığın konteyneri açtı!');toggleHide(p)}
  }
  const stealth=state.abilityTime>0&&state.abilityMode===1
  const visionDist=stealth?17:44
  let seen=dist<visionDist&&!state.officer.dead&&!state.hidden?.stealth&&(ride?.isHeli?(ride.alt<45):true)
  let watcher=state.foot?state.officer.root.position:pos
  for(let i=1;seen&&i<dist;i+=1.5)if(hits(watcher.x+(p.x-watcher.x)*i/dist,watcher.z+(p.z-watcher.z)*i/dist,.08,1.4))seen=false
  if(!seen&&support.units){
   for(const u of support.units){
    if(!u.live||u.agent.dead)continue
    const wp=u.mode==='foot'?u.agent.root.position:u.car.root.position
    const du=wp.distanceTo(p)
    if(du<visionDist&&!state.hidden?.stealth){
     let uVis=true
     for(let i=1;uVis&&i<du;i+=1.8)if(hits(wp.x+(p.x-wp.x)*i/du,wp.z+(p.z-wp.z)*i/du,.08,1.4))uVis=false
     if(uVis){seen=true;break}
    }
   }
  }
  if(seen){
   state.lastSeen=p.clone();state.blind=0
   if(ride&&!ride.passenger){state.wantedPlate=ride.plate;state.wantedModel=ride.name;state.apbTime=95}
   else if(state.outfitNow)state.wantedOutfit=state.outfitNow()
  }else{state.blind=(state.blind||0)+dt;state.heat=Math.max(.001,state.heat-dt*(state.hidden?.stealth?1.2:.4))}
  state.search=!seen
  // Dead-driver police cruiser halts realistically instead of chasing!
  if(car.driverDead)car.speed=0
  car.root.visible=true
  let phase=Math.sin(t*15)>0
  blue.color.set(phase?0x224aff:0x102d58);red.color.set(phase?0x462226:0xff2a39)
  siren.color.set(phase?0x2466fe:0xff1629);siren.intensity=car.taken?0:15
  if(!state.foot&&!car.driverDead&&(!ride||(!ride.isHeli&&Math.abs(ride.speed)<2))&&dist<(state.id>=0?11:5.7))patrol.deploy(car)
  if(state.foot){
   dist=patrol.tick(car,p,ride,t,dt)
   if(state.health<=0)return
  }else if(!car.driverDead){
   chase-=dt
   if(chase<=0){
    const to=state.lastSeen||p;chase=.66;route=path(pos.x,pos.z,[to.x,to.z]).reverse().map(([x,z])=>new V(x,.033,z))
   }
   while(route.length>1&&route[0].distanceTo(pos)<3.6)route.shift()
   const goal=route[0]||p
   let direction=goal.clone().sub(pos);direction.y=0
   if(direction.lengthSq()>.001)direction.normalize()
   let angle=Math.atan2(direction.x,direction.z)
   car.yaw+=Math.atan2(Math.sin(angle-car.yaw),Math.cos(angle-car.yaw))*Math.min(1,dt*6)
   car.speed=dist<3?0:ride?((prefs.easy?11.5:17.5)+(state.stars-1)*1.4):(prefs.easy?4:5.8)
   let q=pos.clone().addScaledVector(direction,dt*car.speed)
   if(!hits(q.x,q.z,.9)&&!safe(q.x,q.z))pos.copy(q)
   else if(route.length>1)route.shift()
   animateVehicle(car,dt)
  }
  caught=clamp(caught+(dist<2.75&&!ride?.isHeli?dt:-dt*2),0,4)
  if(caught>(prefs.easy?3:1.9)){clear();equip(-1);penalty(10);toast('Takip bitti   •   10 ₺ ceza')}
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
   car.driver.visible=true;car.driverAlive=true;car.driverHp=1;car.driverDead=false;car.driver.rotation.x=0;car.hp=100;car.destroyed=false;car.burnT=0
   state.shots=0;state.lastSeen=p.clone()
   // Spawn police cruiser on a real Polatlı road node ~50m away!
   let best=ROAD_NODES[0],bestSc=Infinity
   for(const nd of ROAD_NODES){
    if(safe(nd[0],nd[1]))continue
    const d=Math.hypot(nd[0]-p.x,nd[1]-p.z)
    const sc=Math.abs(d-50)
    if(sc<bestSc){bestSc=sc;best=nd}
   }
   car.root.position.set(best[0],.033,best[1]);chase=0;state.heat=prefs.easy?14:22
  }else state.heat=Math.min(30,state.heat+4)
  for(let npc of people)if(npc.len&&npc.root.position.distanceTo(p)<34)npc.fear=panic+6
 }

 function rayHitCar(start,dir,v,maxR){
  const q=v.root.position,dx=q.x-start.x,dy=(q.y||0)+.9-start.y,dz=q.z-start.z
  const tAlong=dx*dir.x+dy*dir.y+dz*dir.z
  if(tAlong<-2||tAlong>maxR+3)return null
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
  const hw=v.bike?.45:1.08,hl=v.bike?1.15:2.28
  let best=null,hitCab=false
  for(let r=Math.max(.35,tAlong-2.6);r<=Math.min(maxR,tAlong+2.6);r+=.22){
   const wx=start.x+r*dir.x,wy=start.y+r*dir.y,wz=start.z+r*dir.z
   const rx=wx-q.x,rz=wz-q.z,ly=wy-(q.y||0)
   if(ly<.08||ly>(v.bike?1.25:1.78))continue
   const lx=rx*c-rz*s,lz=rx*s+rz*c
   if(Math.abs(lx)<hw&&Math.abs(lz)<hl){
    if(!best)best={r,pt:new V(wx,wy,wz),lx,ly,lz}
    // Bullet pierces windshield / side glass / cab directly into driver seat!
    if(ly>.86&&ly<1.74&&lz>-.95&&lz<1.55){hitCab=true;best.cabPt=new V(wx,wy,wz);break}
   }
  }
  if(best)best.hitCab=hitCab
  return best
 }

 function fire(p,t,ride){
  let i=state.id,k=kit[i]
  if(state.load>0||state.delay>0||!k)return
  if(!state.ammo[i]){load();return}
  if(safe(p.x,p.z))return
  const rage=state.abilityTime>0&&state.abilityMode===2
  const dmgMult=rage?2:1
  const dir=camera.getWorldDirection(_v1),start=camera.position

  // Throwables (Slot 3: M67 Grenade, Slot 4: Molotov Cocktail)
  if(k.throwable){
   state.ammo[i]--;state.delay=k.delay*(rage?.7:1);state.kick+=.06*k.kick;state.fireTime=.05
   sound(260,.14,.055,'triangle',140)
   const startPos=_v2.set(p.x,p.y+(ride?1.52:1.58),p.z).addScaledVector(dir,.72)
   const vel=_v3.copy(dir).multiplyScalar(ride?17.5:12.8);vel.y+=4.5
   spawnThrowable(i===3?'grenade':'molotov',startPos,vel,sfx,(kind,bx,by,bz,bdt)=>{
    const bt=lastStepT||t
    const cands=[...rides,...traffic,...parked,...pool.map(o=>o.car),...support.cruisers]
    if(kind==='grenade'){
     npcEvent.shotT=bt;npcEvent.shotX=bx;npcEvent.shotZ=bz
     const r2=11*11
     for(const npc of people){
      if(npc.down||!npc.root.visible)continue
      const dx=npc.root.position.x-bx,dz=npc.root.position.z-bz
      if(dx*dx+dz*dz<r2){
       npc.hp=0;npc.down=bt
       if(npc.kind==='patrol'){npc.dead=true;state.heat=30}
       else if(npc.kind==='rival'){state.points++}
      }else if(dx*dx+dz*dz<529)npc.fear=bt+9
     }
     for(const u of support.units){
      if(!u.live||u.agent.dead)continue
      const dx=u.agent.root.position.x-bx,dz=u.agent.root.position.z-bz
      if(dx*dx+dz*dz<r2){u.agent.dead=true;u.agent.down=bt}
     }
     for(const v of cands){
      if(!v||v.destroyed||!v.root.visible)continue
      const d=Math.hypot(v.root.position.x-bx,v.root.position.z-bz)
      if(d<10.5)damageVehicle(v,Math.round((1-d/10.5)*185),v.root.position,p,bt)
     }
     if(support.heli.visible&&Math.hypot(support.heli.position.x-bx,support.heli.position.z-bz)<12)support.damageHeli(165)
     const dp=Math.hypot(p.x-bx,p.z-bz)
     if(dp<8.8)damagePlayer(Math.round((1-dp/8.8)*76),'El bombası patlaması')
     if(!safe(p.x,p.z))alert(p,ride)
    }else{
     const fdt=bdt||.22,burnD2=4.2*4.2
     for(const npc of people){
      if(npc.down||!npc.root.visible)continue
      const dx=npc.root.position.x-bx,dz=npc.root.position.z-bz
      if(dx*dx+dz*dz<burnD2){
       npc.hp=0;npc.down=bt
       if(npc.kind==='patrol'){npc.dead=true;state.heat=30}
       else if(npc.kind==='rival'){state.points++}
      }else if(dx*dx+dz*dz<256)npc.fear=bt+7
     }
     for(const u of support.units){
      if(!u.live||u.agent.dead)continue
      const dx=u.agent.root.position.x-bx,dz=u.agent.root.position.z-bz
      if(dx*dx+dz*dz<burnD2){u.agent.dead=true;u.agent.down=bt}
     }
     for(const v of cands){
      if(!v||v.destroyed||!v.root.visible)continue
      const d=Math.hypot(v.root.position.x-bx,v.root.position.z-bz)
      if(d<4.4)damageVehicle(v,36*fdt,null,p,bt)
     }
     if(Math.hypot(p.x-bx,p.z-bz)<3.5&&(!ride||!ride.isHeli))damagePlayer(24*fdt,'Yanıcı şişe ateşi')
     if(!safe(p.x,p.z))alert(p,ride)
    }
   })
   alert(p,ride)
   return
  }

  let stop=125
  for(let r=.45;r<125;r+=.88){
   const x=start.x+r*dir.x,z=start.z+r*dir.z,y=start.y+r*dir.y
   if(safe(x,z)){if(r<12){toast('Güvenli bölge');return}stop=r;break}
   if(y<.09||hits(x,z,.05,y)){
    stop=r
    for(let rr=Math.max(.35,r-.72);rr<r;rr+=.22){
     const rx=start.x+rr*dir.x,rz=start.z+rr*dir.z,ry=start.y+rr*dir.y
     if(ry<.09||hits(rx,rz,.05,ry)){stop=rr;break}
    }
    break
   }
  }

  // 1. Check Police Pursuit Helicopter & Flyable Player Helicopter!
  let airHit=null
  const checkSphere=(center,rad,kind)=>{
   const rel=_v2.copy(center).sub(start),proj=rel.dot(dir)
   if(proj<=0||proj>stop)return
   const perpSq=rel.lengthSq()-proj*proj
   if(perpSq<rad*rad){stop=proj;airHit={kind,pt:start.clone().addScaledVector(dir,proj)}}
  }
  if(support.heli.visible&&!support.crashing)checkSphere(_v3.copy(support.heli.position).add(_v4.set(0,.1,0)),2.85,'copHeli')
  if(state.heliRef&&state.heliRef.root.visible&&!state.heliRef.destroyed&&ride!==state.heliRef)checkSphere(_v3.copy(state.heliRef.root.position).add(_v4.set(0,1.45,0)),2.65,'plyHeli')

  // 2. Check Vehicles & Drivers inside (with fast sphere reject!)
  let carHit=null
  const checkCarList=list=>{
   for(let vi=0;vi<list.length;vi++){
    const v=list[vi];if(!v||!v.root.visible||v===ride)continue
    const vp=v.root.position
    const relX=vp.x-start.x,relY=(vp.y||0)+.9-start.y,relZ=vp.z-start.z
    const proj=relX*dir.x+relY*dir.y+relZ*dir.z
    if(proj<-3||proj>stop+3)continue
    if(relX*relX+relY*relY+relZ*relZ-proj*proj>9.2)continue
    const h=rayHitCar(start,dir,v,stop)
    if(h){stop=h.r;carHit={v,...h};airHit=null}
   }
  }
  checkCarList(rides);checkCarList(traffic);checkCarList(parked);checkCarList(support.cruisers)
  for(let pi=0;pi<pool.length;pi++){const v=pool[pi].car;if(v.root.visible&&v!==ride){const h=rayHitCar(start,dir,v,stop);if(h){stop=h.r;carHit={v,...h};airHit=null}}}

  // 3. Check Visible Pedestrians & Patrol Officers (unless vehicle or helicopter is closer!)
  let target=null
  const aimRad=prefs.easy||ride?.75:.42
  for(let pi=0;pi<people.length;pi++){
   const npc=people[pi],q=npc.root.position
   if(npc.down||!npc.root.visible||safe(q.x,q.z))continue
   _v2.set(q.x-start.x,q.y+.96-start.y,q.z-start.z)
   const r=_v2.dot(dir)
   if(r<=0||r>stop)continue
   _v2.addScaledVector(dir,-r)
   if(_v2.x*_v2.x+_v2.z*_v2.z<aimRad*aimRad&&Math.abs(_v2.y)<1.02){target=npc;stop=r;carHit=null;airHit=null}
  }
  state.ammo[i]--;state.delay=k.delay*(rage?.65:1);state.kick+=.048*k.kick;state.fireTime=.078;noise(i);sound(87,.21,.13,'triangle',40)
  npcEvent.shotT=t;npcEvent.shotX=p.x;npcEvent.shotZ=p.z
  models[i].tip.getWorldPosition(flare.position);flash.position.copy(flare.position)
  const ep=_v2.copy(start).addScaledVector(dir,stop)
  line.geometry.setFromPoints([flare.position,ep])
  const gunDmg=([20,14,42][i]||20)*dmgMult
  if(airHit){
   hit=.26;sound(1270,.15,.052,'sine',415)
   if(airHit.kind==='copHeli')support.damageHeli(gunDmg*1.25,airHit.pt)
   else if(state.heliRef){
    const h=state.heliRef;h.hp=Math.max(0,h.hp-gunDmg*1.25)
    spawnSpark(airHit.pt.x,airHit.pt.y,airHit.pt.z,0xffd870,6,7)
    if(h.hp<=0&&!h.destroyed){
     h.destroyed=true;h.root.visible=false;h.respawnT=14
     triggerExplosion(h.root.position.x,h.root.position.y+1.2,h.root.position.z,2.1,sfx)
     toast('Helikopter patladı! (14 sn sonra pistte yenilenecek)')
    }
   }
  }else if(carHit){
   const {v,pt,cabPt,hitCab}=carHit
   hit=.24
   // Check Windshield / Driver Seat Headshot inside vehicle (bullet pierces glass)!
   const drvActive=(v.driverAlive||(v===car&&v.driver.visible&&!v.taken&&!v.driverDead))&&!v.destroyed
   if(drvActive&&hitCab){
    const sp=cabPt||pt
    v.driverHp=(v.driverHp??1)-(i===2?2:1)*dmgMult
    spawnSpark(sp.x,sp.y,sp.z,0xc91e2b,6,4.5)
    spawnSpark(sp.x,sp.y,sp.z,0xbbeeff,4,5)
    sound(1320,.14,.055,'sine',520)
    if(v.driverHp<=0){
     v.driverAlive=false;v.cruise=0
     if(v.driver)v.driver.rotation.x=.78 // Driver slumps onto steering wheel!
     if(v===car){car.driverDead=true;state.heat=30;toast('Polis sürücüsü vuruldu • Takviye yolda!')}
     else{v.yaw+=(Math.random()-.5)*.2;toast('Araçtaki sürücü öldürüldü!')}
     if(!v.destroyed)damageVehicle(v,gunDmg*.4,null,p,t)
    }
   }else{
    sound(960,.11,.045,'triangle',360)
    damageVehicle(v,gunDmg,pt,p,t)
   }
  }else if(target){
   target.hp??=2;target.hp-=(i===2?2:1)*dmgMult;hit=.26
   if(target.hp<=0&&target.kind==='patrol'){target.dead=true;target.down=t;state.heat=30;toast('Takviye çağrıldı.')}
   else if(target.kind!=='rival'&&target.kind!=='patrol'){if(target.hp<=0){target.down=t;target.hp=2};target.fear=t+9}
   else if(target.hp<=0){target.down=t;target.hp=2;state.points++;toast('Rakip etkisiz   •   '+state.points)}
   sound(1270,.15,.052,'sine',415)
  }else if(stop<124){
   spawnSpark(ep.x,ep.y,ep.z,0xffe4a0,3,4)
  }
  alert(p,ride)
 }

 function step(p,ride,t,dt,heading,pitch,speed){
  lastStepT=t;patrol.animate(t,dt,p);panic=t;hit-=dt;contact-=dt
  // Drive-by shooting NOW ALLOWED in cars, motorcycles AND helicopters! Only unequip inside safe zones!
  if(safe(p.x,p.z)&&state.id>=0){equip(-1);toast('Güvenli bölge   •   Silah kaldırıldı.')}

  // Player stolen police cruiser siren lightbar strobe!
  if(ride?.police&&ride.lightbar){
   const on=!!ride.sirenOn,ph=Math.sin(t*16)>0
   ride.lightbar.blue.color.set(on?(ph?0x2466ff:0x102d58):0x1d345e)
   ride.lightbar.red.color.set(on?(ph?0x462226:0xff2233):0x5e1d24)
   ride.lightbar.siren.intensity=on?16:0
   ride.lightbar.siren.color.set(ph?0x2466fe:0xff1629)
  }

  // Special ability timer / recharge
  if(state.abilityTime>0){
   state.abilityTime=Math.max(0,state.abilityTime-dt)
   state.abilityCharge=Math.max(0,state.abilityCharge-dt*10)
   if(state.abilityCharge<=0)state.abilityTime=0
  }else{
   state.abilityCharge=Math.min(100,state.abilityCharge+dt*5.5)
  }

  for(let npc of rivals){
   let q=npc.root.position,d=q.distanceTo(p)
   npc.moving=!npc.down&&d>1.58&&d<20&&!safe(p.x,p.z);npc.badge.visible=!npc.down&&d<48;npc.badge.position.y=2.1+.058*Math.sin(t*2)
   if(npc.down||d>20||safe(p.x,p.z))continue
   let dir=p.clone().sub(q);dir.y=0;dir.normalize();npc.root.rotation.y=Math.atan2(dir.x,dir.z)
   let to=q.clone().addScaledVector(dir,dt*(prefs.easy?1.45:2.25))
   if(d>1.58&&!hits(to.x,to.z,.34)){npc.x=q.x=to.x;npc.z=q.z=to.z}
   if(d<1.95&&(!ride||ride.bike)&&contact<=0){
    const dmg=(prefs.easy?15:24)*(state.abilityTime>0&&state.abilityMode===2?.5:1)
    contact=.96;sound(117,.26,.1,'triangle',33)
    if(damagePlayer(dmg,'Sokak çatışması'))return
   }
  }
  if(contact<-5&&!state.foot&&!state.heat&&state.health<50)state.health=Math.min(50,state.health+dt*2.0)

  if(state.witness){
   const w=state.witness,npc=w.npc,q=npc.root.position
   if(npc.down){clearWitness();toast('Tanık susturuldu.')}
   else{
    w.timer-=dt
    npc.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
    const rLimb=npc.limbs.find(l=>l.s===-1)
    if(rLimb){rLimb.arm.rotation.x=-1.65;rLimb.fore.rotation.x=-1.15}
    witnessMark.visible=true;witnessMark.position.set(q.x,2.24+.09*Math.sin(t*9),q.z);witnessMark.rotation.y=t*3.2
    if(w.timer<=0){clearWitness();alert(p,ride);state.heat=Math.min(30,state.heat+5);toast('Tanık 155’i aradı! Polis konumunu aldı.')}
   }
  }

  if(state.apbTime>0&&!state.heat){
   state.apbTime=Math.max(0,state.apbTime-dt)
   if(state.apbTime<=0){state.wantedPlate=state.wantedModel=null;car.root.visible=!!car.taken}
   else{
    apbPatrol+=dt*.14
    if(!car.taken){
     car.root.visible=true
     const cx=Math.sin(apbPatrol)*130,cz=Math.cos(apbPatrol*.7)*110
     const dx=cx-car.root.position.x,dz=cz-car.root.position.z
     if(Math.hypot(dx,dz)>.2)car.yaw=Math.atan2(dx,dz)
     car.root.position.lerp(new V(cx,.033,cz),Math.min(1,dt*1.8))
     car.speed=6;animateVehicle(car,dt)
     const phase=Math.sin(t*8)>0
     blue.color.set(phase?0x224aff:0x102d58);red.color.set(phase?0x462226:0xff2a39);siren.intensity=0
    }
    if(ride&&!ride.passenger&&!ride.isHeli&&!safe(p.x,p.z)){
     const info=state.plateInfo?.(ride)||{}
     const dCop=car.root.position.distanceTo(p)
     if(!info.hidden&&ride.plate===state.wantedPlate&&dCop<28){alert(p,ride);toast('Plaka tespit edildi ('+ride.plate+')!')}
     else if(ride.name===state.wantedModel&&dCop<13){alert(p,ride);toast('Aranan araç modeli eşleşti!')}
    }
   }
  }

  police(p,ride,t,dt)
  headLamp.intensity=(ride&&!ride.isHeli)?ambience.night*155:0
  if(ride&&!ride.isHeli){
   const dx=Math.sin(ride.yaw),dz=Math.cos(ride.yaw)
   headLamp.position.set(p.x+dx*2.2,1,p.z+dz*2.2);headLamp.target.position.set(p.x+dx*14,0,p.z+dz*14)
  }

  state.fireTime-=dt;state.delay-=dt;state.kick*=Math.exp(-dt*14)
  state.zoom=mix(state.zoom,Number(state.aim&&!state.load&&state.id>=0),1-Math.exp(-dt*14))
  if(state.load>0){state.load-=dt;if(state.load<=0){state.ammo[state.id]=kit[state.id].count;sound(411,.1,.05,'triangle')}}
  if(state.id>=0){
   const model=models[state.id],z=state.zoom,drop=state.load>0?Math.sin(state.load*PI/1.1):0
   let pivot=model.g
   if(ride){
    // Drive-by aiming out window / motorcycle / helicopter side door!
    const aimYaw=Math.atan2(Math.sin(heading+PI-person.root.rotation.y),Math.cos(heading+PI-person.root.rotation.y))
    pivot.position.set(ride.isHeli?-.52:(ride.bike?-.22:((street.copilot?-.78:.74))),ride.isHeli?1.35:(ride.bike?1.24:1.14),.35)
    pivot.rotation.set(pitch-state.kick,aimYaw,0,'YXZ')
    pivot.updateMatrix()
    person.reach('Right',new V(-.02,0,-.04).applyMatrix4(pivot.matrix),1)
    person.aim('RightHand','RightHandMiddle1',[.42,.14,.87],1)
   }else{
    pivot.position.set(-.132,1.16+.201*z-.16*drop,.271+.063*z-state.kick)
    pivot.rotation.set(pitch+.54*(1-z)+drop*.72-state.kick,-.018,drop*.28,'YXZ')
    pivot.updateMatrix()
    for(let s of [-1,1]){
     let side=s<0?'Right':'Left'
     person.reach(side,new V(s<0?-.022:.054,0,s<0?-.041:state.id?.061:0).applyMatrix4(pivot.matrix),1)
     person.aim(side+'Hand',side+'HandMiddle1',[-s*.42,.14,.87],1)
    }
   }
   if(state.tap||state.shoot){fire(p,t,ride);state.tap=false;if(state.id!==1)state.shoot=false}
  }

  flare.intensity=Math.max(0,state.fireTime*59);flash.visible=line.visible=state.fireTime>.016
  $('townSight').hidden=state.id<0;$('townAmmo').hidden=state.id<0
  if(state.id>=0){
   const curK=kit[state.id]
   if(curK.throwable){
    $('townSight').style.width='26px'
   }else{
    $('townSight').style.width=(25+(1-state.zoom)*24+state.kick*223+speed*1.38)+'px'
   }
   $('townSight').classList.toggle('hit',hit>0)
   const ammoHtml=curK.title+(ride?' <small style="color:#5ff0d2">ARAÇTA</small>':'')+' &nbsp; <b>'+(state.load>0?'···':state.ammo[state.id])+'</b> / '+curK.count
   if(ammoHtml!==lastAmmoHtml){lastAmmoHtml=ammoHtml;$('townAmmo').innerHTML=ammoHtml}
  }else lastAmmoHtml=''

  const wVisible=!!(state.heat||state.witness||(state.apbTime>0&&ride&&!ride.passenger))
  const wEl=$('wanted')
  wEl.hidden=!wVisible
  const radarEl=$('radarWrap')
  if(radarEl)radarEl.classList.toggle('chasing',state.heat>0&&!state.search)
  if(wVisible){
   const modeKey=state.heat?('H:'+state.stars+':'+(state.search?1:0)+':'+state.count+':'+(state.hidden?.stealth?1:0)+':'+(caught>.1?1:0)):state.witness?('W:'+Math.ceil(state.witness.timer)):'A:'+Math.ceil(state.apbTime)
   if(modeKey!==lastWantedKey){
    lastWantedKey=modeKey
    wEl.classList.toggle('searching',!!state.heat&&!!state.search)
    wEl.classList.toggle('active',!!state.heat&&!state.search)
    wEl.dataset.stars=String(state.heat?state.stars:0)
    wEl.dataset.search=state.heat&&state.search?'1':'0'
    const starsEl=$('wantedStars'),subEl=$('wantedSub')
    if(starsEl&&subEl){
     if(state.heat){
      let html=''
      for(let s=0;s<5;s++)html+='<i class="star '+(s<state.stars?'lit':'off')+'">'+STAR_SVG+'</i>'
      starsEl.innerHTML=html;starsEl.hidden=false
      subEl.textContent=(state.hidden?.stealth?'SAKLANILDI':state.search?'ARANIYOR • İZ KAYBEDİLİYOR':caught>.1?'DURDURULUYORSUN!':'TAKİPTE')+' • '+state.count+' POLİS'
     }else if(state.witness){
      starsEl.hidden=true;subEl.textContent='! TANIK İHBAR EDİYOR • '+Math.ceil(state.witness.timer)+' sn (E: Durdur)'
     }else{
      starsEl.hidden=true;subEl.textContent='APB ARAMA • '+(state.wantedPlate||state.wantedModel)+' ('+Math.ceil(state.apbTime)+' sn)'
     }
    }else if(state.heat){
     wEl.textContent='★'.repeat(state.stars)+(state.hidden?.stealth?' SAKLANILDI ':state.search?' ARANIYOR ':' ')+state.count+' POLİS'
    }
   }
  }else if(lastWantedKey){
   lastWantedKey='';wEl.dataset.stars='0';wEl.dataset.search='0'
   wEl.classList.remove('searching','active')
  }
  const hpPct=Math.max(0,Math.min(100,Math.round(state.health*10)/10))
  if(hpPct!==lastHpW&&$('hp')){lastHpW=hpPct;$('hp').style.width=hpPct+'%'}
 }
  return {equip,clear,retire,prewarm,damagePlayer,playerWasted,load,step,claim,reset,triggerWitness,resolveWitness,toggleHide,disguise,clearPlate,damageVehicle,explodeVehicle}
}
