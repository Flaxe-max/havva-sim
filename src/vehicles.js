import {canvas} from './scene'
import {coach,detailBike} from './coach'
import {coated} from './film'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {scene,group,part,link,rounded,shadow,V,PI,clamp,mix,isMobile} from './scene'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {LANDMARKS,ROAD_NODES,ROAD_NODE_CLS,OSM_ROADS,ROAD_WIDTH as ROAD_W} from './polatli-data'
import {safeSpot} from './city'
import {setPeopleVehicles} from './people'
import glb from '../assets/havva.glb'
import ikbalGlb from '../assets/ikbal.glb'
import mertGlb from '../assets/mert.glb'

const spillTexture=canvas(96,96,c=>{
 const g=c.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#fff9df');g.addColorStop(.48,'#fff9df69');g.addColorStop(1,'#fff9df00')
 c.fillStyle=g;c.fillRect(0,0,96,96)
})
const spill=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:spillTexture,blending:T.AdditiveBlending,opacity:.52})
const backGlowOn=new T.SpriteMaterial({color:0xff2b15,map:spillTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.9})
const backGlowDim=new T.SpriteMaterial({color:0xff2b15,map:spillTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.35})
const nitroMat=new T.MeshBasicMaterial({color:0x5ce8ff,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false})
const patch=new T.PlaneGeometry(1,1)
const rubber=0x1c2028,metal=0xb4bdc1,red=0xc5382c
const chrome=new T.MeshStandardMaterial({color:0xdddee5,metalness:.46,roughness:.24})
const tire=new T.CylinderGeometry(.5,.5,1,isMobile?14:28),torus=new T.TorusGeometry(.282,.067,8,isMobile?14:28)
const flameGeo=new T.ConeGeometry(.16,1.15,10)
export const rides=[],traffic=[],parked=[]

const aiPlatePool=Array.from({length:isMobile?4:10},(_,idx)=>{
 const p='06 PLT '+(104+(idx*37)%890)
 return new T.MeshBasicMaterial({map:canvas(192,48,c=>{c.fillStyle='#f4f6fa';c.fillRect(0,0,192,48);c.fillStyle='#1348a8';c.fillRect(0,0,26,48);c.fillStyle='#fff';c.font='bold 18px Segoe UI';c.fillText('TR',3,34);c.fillStyle='#111622';c.font='bold 27px Segoe UI';c.fillText(p,33,34)})})
})
export function vehicle(bike,x,z,yaw,color,ai=false){
 color=coated(color);let root=group(scene,x,.033,z);root.rotation.y=yaw
 let body=group(root),wheels=[],fronts=[],door=null,otherDoor=null,steer=null
 shadow(root,bike?1.24:2.83,bike?2.8:5.8)
 function wheel(parent,x,z,s){
  let hub=group(parent,x,.355,z),spindle=group(hub)
  if(bike){
   part(spindle,0,0,0,1,1,1,rubber,torus).rotation.y=PI/2
   for(let i=0;i<8;i++)part(spindle,0,0,0,.045,.54,.024,chrome).rotation.x=i*PI/8
  }else{
   part(spindle,0,0,0,.704,.25,.704,rubber,tire).rotation.z=PI/2
   part(spindle,.129*s,0,0,.49,.021,.49,chrome,tire).rotation.z=PI/2
   part(spindle,.145*s,0,0,.425,.018,.425,0x33383f,tire).rotation.z=PI/2
   if(!ai)for(let i=0;i<10;i++)part(spindle,.158*s,0,0,.018,.45,i%2?.016:.029,chrome).rotation.x=PI*i/10
  }
  part(spindle,.16*s,0,0,.14,.034,.14,metal,tire).rotation.z=PI/2
  wheels.push(spindle);if(z>0)fronts.push(hub)
 }
 if(!bike){
  for(let s of [-1,1])for(let t of [-1,1])wheel(body,s*.877,t*1.427,s)
  ;({door,otherDoor,steer}=coach(body,color,ai))
 }else{
  detailBike(body,color)
  wheel(body,0,-.754,0);wheel(body,0,.756,0)
  part(body,0,.388,-.012,.33,.283,.54,rubber)
  for(let i=0;i<5;i++)part(body,0,.407+i*.049,.061,.379,.028,.372,metal)
  for(let s of [-1,1]){
   let a=s*.105
   link(body,[a,.355,-.754],[a,.39,0],.073,0x384453)
   link(body,[a,.355,-.754],[a,.78,-.468],.063,chrome)
   link(body,[a,.35,.756],[a,1.035,.44],.063,chrome)
   link(body,[a,.356,.192],[a,.904,.385],.089,color)
   link(body,[a,.412,-.19],[a,.775,-.55],.056,color)
   link(body,[a,.798,-.668],[a,.789,.303],.071,rubber)
   link(body,[a,1.03,.433],[s*.38,1.127,.348],.048,chrome)
   link(body,[s*.247,1.1,.37],[s*.449,1.136,.34],.065,rubber)
   link(body,[s*.317,1.128,.39],[s*.44,1.327,.442],.022,metal)
   rounded(body,s*.44,1.345,.457,.148,.112,.068,0x384453)
   link(body,[a,.291,.054],[s*.314,.291,.054],.046,metal)
  }
  rounded(body,0,.805,.197,.479,.419,.661,color)
  rounded(body,0,.777,-.358,.397,.163,.817,0x302729)
  rounded(body,0,.716,-.691,.303,.216,.467,color)
  rounded(body,0,.723,-.89,.207,.102,.06,red)
  rounded(body,0,.938,.576,.353,.345,.271,chrome)
  rounded(body,0,.941,.671,.298,.307,.132,0xffebbb)
  rounded(body,0,.701,.756,.207,.113,.537,color)
  link(body,[-.212,.349,.099],[-.223,.45,-.904],.138,chrome)
 }
 if(!ai)body.traverse(o=>{if(o.isMesh&&o.material===color&&o.geometry.type==='BoxGeometry'){const {x,y,z}=o.scale;o.geometry=new RoundedBoxGeometry(x,y,z,3,Math.min(x,y,z,.18)*.32);o.scale.setScalar(1)}})
 let driver
 if(ai){
  driver=group(body,.425,0,-.066)
  rounded(driver,0,1.015,0,.455,.51,.29,0x1c354f)
  rounded(driver,0,1.313,.016,.221,.279,.228,0xb88264)
  rounded(driver,0,1.39,-.024,.239,.179,.25,0x281e20)
  for(let s of [-1,1])link(driver,[s*.174,1.141,0],[s*.14,1.14,.45],.079,0x24394e)
 }
 const beams=group(root)
 beams.visible=false
 const brakeSprites=[]
 for(let s of [-1,1]){
  const pool=new T.Mesh(patch,spill)
  pool.position.set(.92*s,.038,5.52);pool.scale.set(3.84,8.04,1);pool.rotation.x=-PI/2;beams.add(pool)
  const lamp=new T.Sprite(backGlowDim);lamp.scale.set(1.18,.45,1);lamp.position.set(.69*s,.697,-2.28);body.add(lamp);brakeSprites.push(lamp)
 }
 // Nitro exhaust flame cone (hidden unless boosting!)
 const flame=new T.Mesh(flameGeo,nitroMat)
 flame.rotation.x=-PI/2;flame.position.set(bike?-.22:-.52,bike?.42:.36,bike?-1.42:-2.75);flame.visible=false;body.add(flame)

 let plateNo='06 PLT '+(104+((rides.length+traffic.length)*37)%890)
 const plateMat=ai?aiPlatePool[(traffic.length+parked.length)%aiPlatePool.length]:new T.MeshBasicMaterial({map:canvas(192,48,c=>{c.fillStyle='#f4f6fa';c.fillRect(0,0,192,48);c.fillStyle='#1348a8';c.fillRect(0,0,26,48);c.fillStyle='#fff';c.font='bold 18px Segoe UI';c.fillText('TR',3,34);c.fillStyle='#111622';c.font='bold 27px Segoe UI';c.fillText(plateNo,33,34)})})
 const plateMesh=part(body,0,bike?.56:.54,bike?-.92:-2.28,bike?.28:.56,bike?.12:.14,.02,plateMat)
 plateMesh.rotation.y=PI
 if(ai&&isMobile)body.traverse(o=>{if(o.isMesh)o.castShadow=false})
 let car={beams,brakeSprites,flame,driver,bike,ai:!!ai,parked:false,driverAlive:!!ai,driverHp:1,hp:100,maxHp:100,destroyed:false,burnT:0,vfxCd:0,root,body,wheels,fronts,door,otherDoor,steer,speed:0,yaw,turn:0,wheelie:0,nitro:100,boosting:false,braking:false,sirenOn:false,home:[x,z,yaw],radius:bike?.55:1.12,name:bike?'Motosiklet':'Otomobil',plate:plateNo,plateMesh}
 ;(ai?traffic:rides).push(car)
 return car
}

export function garage(){
 setPeopleVehicles(()=>[...rides,...traffic,...parked])
 // Spawn all player vehicles cleanly at the curb of the nearest real street, aligned with traffic direction (ZERO building overlaps!)
 const spawnVeh=(bike,x,z,yaw,col)=>{
  let best=null,bd=40
  for(const [cls,,pts] of OSM_ROADS)for(let i=1;i<pts.length;i++){
   const ax=pts[i-1][0],az=pts[i-1][1],bx=pts[i][0],bz=pts[i][1],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz
   if(l2<400)continue
   const t=clamp(((x-ax)*dx+(z-az)*dz)/l2,.2,.8),cx=ax+t*dx,cz=az+t*dz,d=Math.hypot(x-cx,z-cz)
   if(d<bd){bd=d;best={cx,cz,dx,dz,l:Math.sqrt(l2),hw:(ROAD_W[cls]||6.4)/2}}
  }
  if(best){
   const ux=best.dx/best.l,uz=best.dz/best.l,nx=-uz,nz=ux,side=((x-best.cx)*nx+(z-best.cz)*nz)>=0?1:-1
   const off=best.hw-(bike?1.1:1.55)
   x=best.cx+nx*side*off;z=best.cz+nz*side*off;yaw=Math.atan2(ux,uz)
   // Keep parked rides spaced along the curb (never stacked bumper-to-bumper on the same spot!)
   for(let k=0;k<6&&rides.some(r=>Math.hypot(r.root.position.x-x,r.root.position.z-z)<7.5);k++){x+=ux*7.5;z+=uz*7.5}
  }
  const [sx,sz]=safeSpot(x,z,bike?1.2:2.0)
  return vehicle(bike,sx,sz,yaw,col)
 }
 const myd=LANDMARKS.meydan,avm=LANDMARKS.avm,gar=LANDMARKS.gar,sn=LANDMARKS.sanayi,ls=LANDMARKS.lise,ot=LANDMARKS.otogar,kl=LANDMARKS.kultur,zf=LANDMARKS.home_zafer,bm=LANDMARKS.bmk_yasam
 spawnVeh(false,ls.doorX-10,ls.doorZ+2.5,-PI*.5,0xb92922)        // Crimson Coupe near Duatepe Lisesi / Start
 spawnVeh(true,ls.doorX+13,ls.doorZ+2.5,PI*.5,0x147681)          // Sport Bike 1 (ready for wheelies!)
 spawnVeh(true,myd.doorX+9,myd.doorZ+4,PI*.46,0xce5623)          // Superbike at Cumhuriyet Meydanı
 spawnVeh(false,gar.doorX+8,gar.doorZ+6,-PI*.5,0x294a6c)         // Sedan at Polatlı Garı
 spawnVeh(true,zf.doorX+7,zf.doorZ-5,PI*.5,0x943332)             // Cruiser Bike at Zafer Safehouse!
 spawnVeh(false,avm.doorX-9,avm.doorZ+8,PI*.5,0xe0a833)          // Yellow Coupe at Kartaltepe AVM
 spawnVeh(true,sn.doorX+9,sn.doorZ+6,PI*.5,0xd84a26)             // Mert's Street Bike at Sanayi
 spawnVeh(false,bm.doorX-6,bm.doorZ+3,PI*.5,0x25486e)            // Şehitlik Sedan outside BMK Yaşam / Yunus!
 for(let [idx,name,x,z] of [[0,'Minibüs',ot.doorX-9,ot.doorZ-4],[1,'Kamyonet',kl.doorX+10,kl.doorZ+6]]){
  const v=spawnVeh(false,x,z,PI/2,idx?0x9f6938:0xe4dec4)
  v.name=name;v.body.scale.z=idx?1.1:1.22
  if(!idx){
   part(v.body,0,1.48,-.59,1.83,1.22,3,0xe4dec4)
   for(let s of [-1,1])for(let j=0;j<3;j++)part(v.body,s*.923,1.53,-1.61+j*.95,.04,.67,.81,0x264354)
   part(v.body,0,1.53,-2.106,1.61,.64,.04,0x253844)
   part(v.body,0,1.94,.92,1.72,.28,.08,0xe8b94f)
  }else{
   for(let s of [-1,1])part(v.body,.86*s,1.15,-1.59,.11,.56,1.36,0x9f6938)
   part(v.body,0,1.15,-2.16,1.8,.57,.11,0x9f6938)
   part(v.body,0,1.02,-1.67,1.64,.05,.94,0x28262b)
  }
 }
 // Streamed AI Traffic Vehicles — lightweight 30-car pool on mobile (full 56 on desktop), zero city congestion!
 const trafficCount=isMobile?30:56
 const mainNodes=ROAD_NODES.map((_,i)=>i).filter(i=>(ROAD_NODE_CLS?.[i]||0)>=1)
 const poolNodes=mainNodes.length>=32?mainNodes:ROAD_NODES.map((_,i)=>i)
 for(let i=0;i<trafficCount;i++){
  const ni=(i<44?poolNodes[(i*Math.max(1,Math.floor(poolNodes.length/44)))%poolNodes.length]:(i*13)%ROAD_NODES.length)
  const [nx,nz]=ROAD_NODES[ni]
  const isTaxi=i%5===1,isDolmus=i%7===4,isPickup=i%9===7
  let v=vehicle(false,nx,nz,0,isTaxi?0xf4be2a:isDolmus?0xeae6d4:isPickup?0x8a5b36:[0xdfceae,0xd4a933,0x355572,0xeae9de,0x464748,0x425b4e,0xd0d4dc,0x9b3732,0x2e5872][i%9],true)
  v.speed=6.4+(i%7)*.7;v.cruise=v.speed;v.node=ni;v.prevNode=-1;v.nextNode=-1;v.panic=0;v.honkCd=0
  if(isTaxi){
   part(v.body,0,1.69,0,.64,.16,.24,0x141a24)
   part(v.body,0,1.69,0,.56,.12,.26,new T.MeshBasicMaterial({color:0xffd84a}))
   v.name='Taksi'
  }else if(isDolmus){
   part(v.body,0,1.46,-.55,1.8,1.15,2.75,0xeae6d4)
   part(v.body,0,1.52,-1.94,1.38,.58,.04,0x264354)
   for(const s of [-1,1])part(v.body,s*.91,1.52,-.72,.04,.58,2.15,0x264354)
   part(v.body,0,1.9,.86,1.64,.24,.08,0x2180b8)
   v.name='Dolmuş'
  }else if(isPickup){
   for(const s of [-1,1])part(v.body,.86*s,1.14,-1.55,.1,.52,1.28,0x8a5b36)
   part(v.body,0,1.14,-2.12,1.76,.52,.1,0x8a5b36)
   v.name='Kamyonet'
  }
 }
}

export function animateVehicle(car,dt){
 if(car.isHeli)return
 for(let o of car.wheels)o.rotation.x+=dt*car.speed/.35
 for(let o of car.fronts)o.rotation.y=car.turn*.39
 if(car.steer)car.steer.rotation.z=-car.turn*.68
 // Motorcycle Wheelie pitch-up around rear axle!
 const wh=car.bike?(car.wheelie||0):0
 car.body.rotation.x=mix(car.body.rotation.x,-wh*.78,1-Math.exp(-dt*11))
 car.body.position.y=mix(car.body.position.y,wh*.44,1-Math.exp(-dt*11))
 car.body.rotation.z=mix(car.body.rotation.z,(car.bike?-.33:.047)*car.turn*clamp(car.speed/9,-1,1),1-Math.exp(-dt*7))
 car.root.rotation.y=car.yaw
 if(car.flame){
  car.flame.visible=!!car.boosting
  if(car.boosting){car.flame.scale.set(.9+Math.random()*.35,.85+Math.random()*.6,.9+Math.random()*.35)}
 }
 if(car.brakeSprites){
  const vis=car.braking||!!car.beams?.visible
  const targetMat=car.braking?backGlowOn:backGlowDim
  for(const s of car.brakeSprites){s.visible=vis;if(vis&&s.material!==targetMat)s.material=targetMat}
 }
}

export function setPlate(car,text,hidden=false){
 car.plate=text
 if(!car.plateMesh)return
 const tex=canvas(192,48,c=>{
  if(hidden){c.fillStyle='#1a1e26';c.fillRect(0,0,192,48);c.fillStyle='#4f5664';c.font='bold 20px Segoe UI';c.fillText('GİZLİ',64,31);return}
  c.fillStyle='#f4f6fa';c.fillRect(0,0,192,48);c.fillStyle='#1348a8';c.fillRect(0,0,26,48);c.fillStyle='#fff';c.font='bold 18px Segoe UI';c.fillText('TR',3,34);c.fillStyle='#111622';c.font='bold 27px Segoe UI';c.fillText(text,33,34)
 })
 car.plateMesh.material.map?.dispose()
 car.plateMesh.material.map=tex
 car.plateMesh.material.needsUpdate=true
}

function normBone(name){
 let k=name.replace(/^mixamorig:?/,'')
 if(k==='neck')return 'Neck'
 if(k==='Spine01')return 'Spine1'
 if(k==='Spine02')return 'Spine2'
 return k
}

function retargetIdle(clip,bones,hipScale){
 const tracks=[]
 for(const tr of clip.tracks){
  const dot=tr.name.lastIndexOf('.')
  if(dot<0)continue
  const key=normBone(tr.name.slice(0,dot)),prop=tr.name.slice(dot+1)
  const bone=bones[key]
  if(!bone)continue
  if(prop==='quaternion'){
   tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',tr.times.slice(),tr.values.slice()))
  }else if(prop==='position'&&key==='Hips'){
   const vals=tr.values.slice()
   for(let i=0;i<vals.length;i+=3){vals[i]*=hipScale;vals[i+1]*=hipScale;vals[i+2]*=hipScale}
   tracks.push(new T.VectorKeyframeTrack(bone.name+'.position',tr.times.slice(),vals))
  }
 }
 return new T.AnimationClip('Idle_Retarget',clip.duration,tracks)
}

function downscaleTex(t,maxSz=512){
 const im=t?.image
 if(!im||!im.width||Math.max(im.width,im.height)<=maxSz)return
 const sc=maxSz/Math.max(im.width,im.height),w=Math.max(64,Math.round(im.width*sc)),h=Math.max(64,Math.round(im.height*sc))
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 cv.getContext('2d').drawImage(im,0,0,w,h)
 if(typeof im.close==='function')im.close()
 t.image=cv;t.needsUpdate=true
}
async function loadAvatar(b64,idleTemplate=null,havvaHipY=.97){
 let file=Uint8Array.from(atob(b64),v=>v.charCodeAt(0))
 let {scene:model,animations}=await new GLTFLoader().parseAsync(file.buffer,'')
 let bones={},mixer=new T.AnimationMixer(model)
 model.traverse(o=>{
  if(o.isMesh){
   o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.material.side=T.FrontSide;o.material.roughness=1;o.material.metalness=0
   if(isMobile)for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(o.material[k])downscaleTex(o.material[k],512)
  }
  if(o.isBone)bones[normBone(o.name)]=o
 })
 const findClip=n=>animations.find(a=>a.name.toLowerCase().includes(n))
 const runClip=findClip('run')||animations[0]
 const walkClip=findClip('walk')||animations[1]||animations[0]
 const hipY=bones.Hips?.position.y||havvaHipY
 const idleClip=findClip('idle')||(idleTemplate?retargetIdle(idleTemplate,bones,hipY/havvaHipY):walkClip)
 const actions=[runClip,walkClip,idleClip].map(c=>mixer.clipAction(c).play())
 actions[0].weight=actions[1].weight=0;actions[2].weight=1
 return {model,bones,mixer,actions,idleClip,hipY,idleClock:Math.random()*6}
}

export async function character(){
 const havva=await loadAvatar(glb)
 const ikbal=await loadAvatar(ikbalGlb,havva.idleClip,havva.hipY)
 const mert=await loadAvatar(mertGlb,havva.idleClip,havva.hipY)
 const heroes=[havva,ikbal,mert]
 let root=group(scene),partner=group(scene),partner2=group(scene),active=0
 let blob=shadow(root,1.23,.92),partnerBlob=shadow(partner,1.23,.92),partner2Blob=shadow(partner2,1.23,.92)
 let partnerIds=[1,2]
 const containers=[root,partner,partner2]
 const blobs=[blob,partnerBlob,partner2Blob]

 function syncContainers(){
  const others=[0,1,2].filter(i=>i!==active)
  partnerIds=others
  root.add(heroes[active].model)
  partner.add(heroes[others[0]].model)
  partner2.add(heroes[others[1]].model)
  for(const h of heroes){h.model.position.set(0,0,0);h.model.rotation.set(0,0,0)}
 }
 syncContainers()
 partner.visible=partner2.visible=false
 function cur(){return heroes[active]}
 function setHero(target){
  const idx=typeof target==='number'?clamp(Math.round(target),0,2):(target?1:0)
  if(idx===active)return false
  active=idx;syncContainers();return true
 }
 function slotOf(heroIdx){return heroIdx===active?0:heroIdx===partnerIds[0]?1:2}

 function aimFor(h,container,from,to,vec,weight){
  let bones=h.bones,a=bones[from],b=bones[to]
  if(!a||!b||weight<=.001)return
  container.updateMatrixWorld(true)
  let q=a.getWorldQuaternion(new T.Quaternion()).invert().multiply(container.getWorldQuaternion(new T.Quaternion()))
  let dest=new V(...vec).normalize().applyQuaternion(q)
  a.quaternion.multiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(b.position.clone().normalize(),dest),weight))
  a.updateMatrixWorld(true)
 }
 function reachFor(h,container,side,goal,blend,elbowBias=null,handDir=[0,-.095,.31]){
  const bones=h.bones,s=side==='Left'?1:-1
  const shoulder=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand']
  if(!shoulder||!fore||!hand||blend<=.001)return
  container.updateMatrixWorld(true)
  const a=container.worldToLocal(shoulder.getWorldPosition(new V()))
  const fPos=container.worldToLocal(fore.getWorldPosition(new V()))
  const hPos=container.worldToLocal(hand.getWorldPosition(new V()))
  const upper=Math.max(.06,a.distanceTo(fPos)),lower=Math.max(.06,fPos.distanceTo(hPos))
  const dir=goal.clone().sub(a),d=clamp(dir.length(),Math.abs(upper-lower)+.004,upper+lower-.004)
  dir.normalize()
  const elbow=(elbowBias?elbowBias.clone():new V(.31*s,-1,-.12))
  elbow.addScaledVector(dir,-elbow.dot(dir)).normalize()
  const along=(upper*upper-lower*lower+d*d)/(2*d)
  const joint=a.clone().addScaledVector(dir,along).addScaledVector(elbow,Math.sqrt(Math.max(0,upper*upper-along*along)))
  aimFor(h,container,side+'Arm',side+'ForeArm',joint.clone().sub(a).toArray(),blend)
  aimFor(h,container,side+'ForeArm',side+'Hand',goal.clone().sub(joint).toArray(),blend)
  if(handDir)aimFor(h,container,side+'Hand',side+'HandMiddle1',handDir,blend)
 }

 // Lively, Anatomically Natural Per-Character Breathing & Idle Animations!
 // ZERO stiff/frozen poses, ZERO twisted arms, ZERO awkward forward-pointing palms!
 function applyCustomIdle(heroIdx,h,container,dt,w,aimFn,reachFn){
  h.idleClock=(h.idleClock||0)+dt
  if(w<.02)return
  const tt=h.idleClock
  const breath=Math.sin(tt*2.25),sway=Math.sin(tt*.92),glance=Math.sin(tt*.58+heroIdx*2.1)
  const {bones}=h
  if(heroIdx===0){
   // HAVVA: Lively, warm relaxed stance — organic hip weight-shift, deep chest breath, natural loose arm sway & curious look-around!
   if(bones.Hips)bones.Hips.position.x+=.028*w*sway
   aimFn('Spine1','Spine2',[.055*sway,1,.035+.032*breath],w*.55)
   aimFn('Neck','Head',[.26*glance,.95,.14+.05*Math.sin(tt*1.3)],w*.72)
   // Soft natural arms hanging loosely with gentle breathing elbow motion (hands turned inward naturally!)
   aimFn('LeftArm','LeftForeArm',[.18+.03*breath,-.96,.06+.04*sway],w*.48)
   aimFn('LeftForeArm','LeftHand',[.08,-.94,.26+.06*breath],w*.52)
   aimFn('RightArm','RightForeArm',[-.18-.03*breath,-.96,.08-.04*sway],w*.48)
   aimFn('RightForeArm','RightHand',[-.06,-.94,.28-.05*sway],w*.52)
  }else if(heroIdx===1){
   // İKBAL: Energetic athletic contrapposto — left hand naturally resting on hip (palm inward!), right arm relaxed & swaying!
   if(bones.Hips)bones.Hips.position.x+=.036*w*Math.sin(tt*.95+.5)
   aimFn('Spine1','Spine2',[.07*Math.sin(tt*.95),1,.04+.035*breath],w*.62)
   aimFn('Neck','Head',[.32*Math.sin(tt*.68+.8),.94,.16+.06*Math.cos(tt*1.2)],w*.78)
   aimFn('RightUpLeg','RightLeg',[-.15,-.96,.12],w*.58)
   aimFn('LeftUpLeg','LeftLeg',[.06,-.99,-.03],w*.42)
   // Left hand on hip cleanly (wrist angled INWARD toward waist, NEVER pointing at camera!)
   reachFn('Left',new V(.18,1.01+.016*breath,.02),w*.86,new V(1,-.28,-.18),[-.85,-.45,.15])
   // Right arm hanging relaxed & natural at side with gentle athletic sway!
   aimFn('RightArm','RightForeArm',[-.22-.03*breath,-.95,.1+.05*sway],w*.68)
   aimFn('RightForeArm','RightHand',[-.12,-.94,.28+.06*Math.sin(tt*1.4)],w*.72)
   aimFn('RightHand','RightHandMiddle1',[.12,-.96,.18],w*.65)
  }else if(heroIdx===2){
   // MERT: Cool grounded street-leader stance — broad shoulders, subtle confident sway, left hand casually by pocket, right arm relaxed (ZERO twisted X-arms!)
   if(bones.Hips)bones.Hips.position.x+=.024*w*Math.sin(tt*.82+1.4)
   aimFn('Spine1','Spine2',[.06*Math.sin(tt*.82),1,-.02+.038*breath],w*.65)
   aimFn('Neck','Head',[.34*Math.sin(tt*.54+1.6),.96,.08+.05*Math.sin(tt*1.15)],w*.8)
   aimFn('LeftUpLeg','LeftLeg',[.16,-.97,.07],w*.7)
   aimFn('RightUpLeg','RightLeg',[-.16,-.97,-.04],w*.7)
   // Left hand casually resting on hip/pocket line (elbows back & natural, palm turned INWARD!)
   reachFn('Left',new V(.21,1.03+.018*breath,.06),w*.84,new V(.95,-.42,-.38),[-.72,-.68,.1])
   // Right arm relaxed & confident at side with slight athletic bend (natural downward hand!)
   aimFn('RightArm','RightForeArm',[-.24-.03*breath,-.94,.12+.05*sway],w*.75)
   aimFn('RightForeArm','RightHand',[.08,-.91,.34+.06*breath],w*.78)
   aimFn('RightHand','RightHandMiddle1',[.24,-.92,.14],w*.72)
  }
 }

 function aim(from,to,vec,weight){aimFor(cur(),root,from,to,vec,weight)}
 function reach(side,goal,blend,elbow,handDir){reachFor(cur(),root,side,goal,blend,elbow,handDir)}
 function heroAim(heroIdx,from,to,vec,weight){const sl=slotOf(heroIdx);aimFor(heroes[heroIdx],containers[sl],from,to,vec,weight)}
 function heroReach(heroIdx,side,goal,blend,elbow,handDir){const sl=slotOf(heroIdx);reachFor(heroes[heroIdx],containers[sl],side,goal,blend,elbow,handDir)}
 function partnerAim(from,to,vec,weight){heroAim(partnerIds[0],from,to,vec,weight)}
 function partnerReach(side,goal,blend){heroReach(partnerIds[0],side,goal,blend)}

 function pose(heroIdx,h,container,blobMesh,dt,v,ride,seat,jump,aimFn,reachFn,passSlot=0){
  const {bones,mixer,actions}=h
  const speed=Math.abs(v),walk=clamp(speed/1.65,0,1),run=clamp((speed-2)/2,0,1)
  let values=[run,walk-run,1-walk]
  actions.forEach((a,i)=>{a.weight=mix(a.weight,values[i],1-Math.exp(-dt*13))})
  mixer.update(dt)
  let hip=bones.Hips
  hip.position.x*=.19;hip.position.z*=.36
  blobMesh.visible=seat<.05

  // Apply unique per-character skeletal idle when standing still on foot!
  const idleW=clamp(1-speed/.7,0,1)*(1-seat)*(1-jump)
  if(idleW>.01)applyCustomIdle(heroIdx,h,container,dt,idleW,aimFn,reachFn)

  if(jump>0&&seat===0){
   aimFn('LeftUpLeg','LeftLeg',[.08,-.65,.7],jump);aimFn('RightLeg','RightFoot',[0,-1,-.55],jump)
  }
  if(ride&&seat>0){
   if(ride.isHeli){
    const pass=passSlot>0
    const seatX=passSlot===2?-.58:pass?-.42:.42
    const seatZ=passSlot===2?.15:1.15
    hip.position.lerp(new V(seatX,1.12,seatZ),seat)
    hip.quaternion.slerp(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-.1),seat)
    aimFn('Neck','Head',[0,1,.05],seat)
    for(const side of ['Left','Right']){
     const s=side==='Left'?1:-1
     aimFn(side+'UpLeg',side+'Leg',[s*.06,.04,.42],seat)
     aimFn(side+'Leg',side+'Foot',[0,-.42,.34],seat)
     const tgt=pass?new V(seatX+s*.16,1.32,seatZ+.38):new V(seatX+s*.15,1.28,seatZ+.38)
     reachFn(side,tgt,seat)
    }
    return
   }
   let bike=ride.bike,pass=!!ride.passenger||passSlot>0
   const wh=bike?(ride.wheelie||0):0
   const seatX=bike?0:passSlot===2?.42:pass?-.425:.425
   const seatZ=bike?(pass?-.56:-.217-wh*.12):(passSlot===2?-.78:-.074)
   const seatY=bike?(pass?.96:.93+wh*.22):.712
   hip.position.lerp(new V(seatX,seatY,seatZ),seat)
   // Rider leans back thrillingly when pulling a wheelie!
   hip.quaternion.slerp(new T.Quaternion().setFromAxisAngle(new V(1,0,0),bike?(.16-wh*.42):-.12),seat)
   aimFn('Neck','Head',[0,1,.02],seat)
   for(let side of ['Left','Right']){
    let s=side==='Left'?1:-1
    const orient=(a,b,vec)=>aimFn(side+a,side+b,vec,seat)
    orient('UpLeg','Leg',[s*(bike?.174:.05),bike?-.18:.041,.41])
    orient('Leg','Foot',[0,-.42,bike?-.179:.34])
    orient('Foot','ToeBase',[0,-.18,1])
    let turn=-(ride.turn||0)*.68
    const target=pass?(bike?new V(s*.22,1.08,-.12):new V(seatX+s*.149,.891,seatZ+.35)):bike?new V(s*.33,1.147+wh*.36,.291-wh*.18):new V(.425+s*.149*Math.cos(turn),1.191+s*.149*Math.sin(turn),.373)
    reachFn(side,target,seat)
   }
  }
 }

 function update(dt,v,ride,seat,jump,passSlot=0){
  pose(active,cur(),root,blob,dt,v,ride,seat,jump,aim,reach,passSlot)
 }
 function updateHero(heroIdx,dt,visible,pos,yaw=0,v=0,ride=null,seat=0,yOff=0,passSlot=1){
  const sl=slotOf(heroIdx)
  const cont=containers[sl],bm=blobs[sl]
  cont.visible=!!visible
  if(!visible)return
  cont.position.set(pos[0],.028+yOff,pos[1])
  cont.rotation.set(ride?.isHeli?ride.body.rotation.x*seat:0,yaw,ride?ride.body.rotation.z*seat:0,'YXZ')
  pose(heroIdx,heroes[heroIdx],cont,bm,dt,v,ride,seat,0,(a,b,vec,w)=>heroAim(heroIdx,a,b,vec,w),(s,g,b,el,hd)=>heroReach(heroIdx,s,g,b,el,hd),passSlot)
 }
 function updatePartner(dt,visible,pos,yaw=0,v=0,ride=null,seat=0,yOff=0){
  updateHero(partnerIds[0],dt,visible,pos,yaw,v,ride,seat,yOff,1)
 }
 function containerOf(heroIdx){return containers[slotOf(heroIdx)]}
 return {root,partner,partner2,havva,ikbal,mert,heroes,setHero,update,updatePartner,updateHero,containerOf,heroAim,heroReach,partnerAim,partnerReach,get bones(){return cur().bones},get partnerBones(){return heroes[partnerIds[0]].bones},get heroIndex(){return active},get isSecond(){return active===1},get isMert(){return active===2},reach,aim}
}
