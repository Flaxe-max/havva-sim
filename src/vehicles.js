import {canvas} from './scene'
import {coach,detailBike} from './coach'
import {coated} from './film'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {scene,group,part,link,rounded,shadow,V,PI,clamp,mix} from './scene'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import glb from '../assets/havva.glb'
import ikbalGlb from '../assets/ikbal.glb'
import mertGlb from '../assets/mert.glb'
const spillTexture=canvas(96,96,c=>{
 const g=c.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#fff9df');g.addColorStop(.48,'#fff9df69');g.addColorStop(1,'#fff9df00')
 c.fillStyle=g;c.fillRect(0,0,96,96)
})
const spill=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:spillTexture,blending:T.AdditiveBlending,opacity:.52})
const backGlow=new T.SpriteMaterial({color:0xff2b15,map:spillTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.35})
const patch=new T.PlaneGeometry(1,1)
const rubber=0x1c2028,metal=0xb4bdc1,red=0xc5382c
const chrome=new T.MeshStandardMaterial({color:0xdddee5,metalness:.46,roughness:.24})
const glass=new T.MeshStandardMaterial({color:0x44617c,transparent:true,opacity:.46,roughness:.2,side:T.DoubleSide,depthWrite:false})
const tire=new T.CylinderGeometry(.5,.5,1,32),torus=new T.TorusGeometry(.282,.067,10,32)
export const rides=[],traffic=[]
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
 for(let s of [-1,1]){
  const pool=new T.Mesh(patch,spill)
  pool.position.set(.92*s,.038,5.52)
  pool.scale.set(3.84,8.04,1);pool.rotation.x=-PI/2;beams.add(pool)
  const lamp=new T.Sprite(backGlow);lamp.scale.set(1.18,.45,1);lamp.position.set(.69*s,.697,-2.28);beams.add(lamp)
 }
 let plateNo='06 PLT '+(104+((rides.length+traffic.length)*37)%890)
 const plateTex=canvas(192,48,c=>{c.fillStyle='#f4f6fa';c.fillRect(0,0,192,48);c.fillStyle='#1348a8';c.fillRect(0,0,26,48);c.fillStyle='#fff';c.font='bold 18px Segoe UI';c.fillText('TR',3,34);c.fillStyle='#111622';c.font='bold 27px Segoe UI';c.fillText(plateNo,33,34)})
 const plateMesh=part(body,0,bike?.56:.54,bike?-.92:-2.28,bike?.28:.56,bike?.12:.14,.02,new T.MeshBasicMaterial({map:plateTex}))
 plateMesh.rotation.y=PI
 let car={beams,driver,bike,root,body,wheels,fronts,door,otherDoor,steer,speed:0,yaw,turn:0,home:[x,z,yaw],radius:bike?.55:1.12,name:bike?'Motosiklet':'Otomobil',plate:plateNo,plateMesh}
 ;(ai?traffic:rides).push(car)
 return car
}

export function garage(){
 vehicle(false,-5.4,5.04,-PI*.5,0xb92922)
 vehicle(true,4.05,5.32,PI*.55,0x147681)
 vehicle(true,46,-6.9,PI*.46,0xce5623)
 vehicle(false,-48,94,-PI*.5,0x294a6c)
 vehicle(true,-32,142,PI*.5,0x943332)
 vehicle(false,144,194,PI*.5,0xe0a833)
 vehicle(true,-179,257,PI*.5,0xd84a26)
 for(let [idx,name,x,z] of [[0,'Minibüs',-28,228],[1,'Kamyonet',196,134]]){
   const v=vehicle(false,x,z,PI/2,idx?0x9f6938:0xe4dec4)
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
 for(let i=0;i<28;i++){
 let s=i%2===0?1:-1
 const isTaxi=i%7===1,isDolmus=i%9===4
 let v=vehicle(false,s*((42+41*i)%225),(i%5)*68+s*3,PI*.5*s,isTaxi?0xf4be2a:isDolmus?0xeae6d4:[0xdfceae,0xd4a933,0x355572,0xeae9de,0x464748,0x425b4e,0xd0d4dc,0x9b3732,0x2e5872][i%9],true)
 v.speed=5.8+(i%7)*.62
 if(isTaxi){
  const cap=part(v.body,0,1.69,0,.64,.16,.24,0x141a24)
  part(v.body,0,1.69,0,.56,.12,.26,new T.MeshBasicMaterial({color:0xffd84a}))
  v.name='Taksi'
 }else if(isDolmus){
  part(v.body,0,1.46,-.55,1.8,1.15,2.75,0xeae6d4)
  part(v.body,0,1.9,.86,1.64,.24,.08,0x2180b8)
  v.name='Dolmuş'
 }
 }
}
export function animateVehicle(car,dt){
 for(let o of car.wheels)o.rotation.x+=dt*car.speed/.35
 for(let o of car.fronts)o.rotation.y=car.turn*.39
 if(car.steer)car.steer.rotation.z=-car.turn*.68
 car.body.rotation.z=mix(car.body.rotation.z,(car.bike?-.33:.047)*car.turn*clamp(car.speed/9,-1,1),1-Math.exp(-dt*7))
 car.root.rotation.y=car.yaw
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
async function loadAvatar(b64,idleTemplate=null,havvaHipY=.97){
 let file=Uint8Array.from(atob(b64),v=>v.charCodeAt(0))
 let {scene:model,animations}=await new GLTFLoader().parseAsync(file.buffer,'')
 let bones={},mixer=new T.AnimationMixer(model)
 model.traverse(o=>{
  if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.material.side=T.FrontSide;o.material.roughness=1;o.material.metalness=0}
  if(o.isBone)bones[normBone(o.name)]=o
 })
 const findClip=n=>animations.find(a=>a.name.toLowerCase().includes(n))
 const runClip=findClip('run')||animations[0]
 const walkClip=findClip('walk')||animations[1]||animations[0]
 const hipY=bones.Hips?.position.y||havvaHipY
 const idleClip=findClip('idle')||(idleTemplate?retargetIdle(idleTemplate,bones,hipY/havvaHipY):walkClip)
 const actions=[runClip,walkClip,idleClip].map(c=>mixer.clipAction(c).play())
 actions[0].weight=actions[1].weight=0;actions[2].weight=1
 return {model,bones,mixer,actions,idleClip,hipY}
}
export async function character(){
 const havva=await loadAvatar(glb)
 const ikbal=await loadAvatar(ikbalGlb,havva.idleClip,havva.hipY)
 const mert=await loadAvatar(mertGlb,havva.idleClip,havva.hipY)
 const heroes=[havva,ikbal,mert]
 // Each hero has a dedicated container so ALL 3 can exist in-world simultaneously (live 3D menu + duo/trio hangouts!)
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
  active=idx
  syncContainers()
  return true
 }
 function slotOf(heroIdx){
  if(heroIdx===active)return 0
  return heroIdx===partnerIds[0]?1:2
 }
 function aimFor(h,container,from,to,vec,weight){
  let bones=h.bones,a=bones[from],b=bones[to]
  if(!a||!b)return
  let q=a.getWorldQuaternion(new T.Quaternion()).invert().multiply(container.getWorldQuaternion(new T.Quaternion()))
  let dest=new V(...vec).normalize().applyQuaternion(q)
  a.quaternion.multiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(b.position.clone().normalize(),dest),weight))
 }
 // Two-bone arm solve keeps the wrists on the grips while the steering wheel rotates.
 function reachFor(h,container,side,goal,blend){
  const bones=h.bones,s=side==='Left'?1:-1
  const shoulder=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand']
  if(!shoulder||!fore||!hand)return
  const upper=fore.position.length(),lower=hand.position.length()
  const a=container.worldToLocal(shoulder.getWorldPosition(new V()))
  const dir=goal.clone().sub(a),d=clamp(dir.length(),Math.abs(upper-lower)+.001,upper+lower-.001)
  dir.normalize()
  const elbow=new V(.31*s,-1,-.12)
  elbow.addScaledVector(dir,-elbow.dot(dir)).normalize()
  const along=(upper*upper-lower*lower+d*d)/(2*d)
  const joint=a.clone().addScaledVector(dir,along).addScaledVector(elbow,Math.sqrt(Math.max(0,upper*upper-along*along)))
  aimFor(h,container,side+'Arm',side+'ForeArm',joint.clone().sub(a).toArray(),blend)
  aimFor(h,container,side+'ForeArm',side+'Hand',goal.clone().sub(joint).toArray(),blend)
  aimFor(h,container,side+'Hand',side+'HandMiddle1',[0,-.095,.31],blend)
 }
 function aim(from,to,vec,weight){aimFor(cur(),root,from,to,vec,weight)}
 function reach(side,goal,blend){reachFor(cur(),root,side,goal,blend)}
 function heroAim(heroIdx,from,to,vec,weight){const sl=slotOf(heroIdx);aimFor(heroes[heroIdx],containers[sl],from,to,vec,weight)}
 function heroReach(heroIdx,side,goal,blend){const sl=slotOf(heroIdx);reachFor(heroes[heroIdx],containers[sl],side,goal,blend)}
 function partnerAim(from,to,vec,weight){heroAim(partnerIds[0],from,to,vec,weight)}
 function partnerReach(side,goal,blend){heroReach(partnerIds[0],side,goal,blend)}
 function pose(h,container,blobMesh,dt,v,ride,seat,jump,aimFn,reachFn,passSlot=0){
  const {bones,mixer,actions}=h
  const speed=Math.abs(v),walk=clamp(speed/1.65,0,1),run=clamp((speed-2)/2,0,1)
  let values=[run,walk-run,1-walk]
  actions.forEach((a,i)=>{a.weight=mix(a.weight,values[i],1-Math.exp(-dt*13))})
  mixer.update(dt)
  let hip=bones.Hips
  hip.position.x*=.19;hip.position.z*=.36
  blobMesh.visible=seat<.05
  if(jump>0&&seat===0){
   aimFn('LeftUpLeg','LeftLeg',[.08,-.65,.7],jump);aimFn('RightLeg','RightFoot',[0,-1,-.55],jump)
  }
  if(ride&&seat>0){
   let bike=ride.bike,pass=!!ride.passenger||passSlot>0
   const seatX=bike?0:passSlot===2?.42:pass?-.425:.425
   const seatZ=bike?(pass?-.56:-.217):(passSlot===2?-.78:-.074)
   hip.position.lerp(new V(seatX,bike?(pass?.96:.93):.712,seatZ),seat)
   hip.quaternion.slerp(new T.Quaternion().setFromAxisAngle(new V(1,0,0),bike?.16:-.12),seat)
   aimFn('Neck','Head',[0,1,.02],seat)
   for(let side of ['Left','Right']){
    let s=side==='Left'?1:-1
    const orient=(a,b,vec)=>aimFn(side+a,side+b,vec,seat)
    orient('UpLeg','Leg',[s*(bike?.174:.05),bike?-.18:.041,.41])
    orient('Leg','Foot',[0,-.42,bike?-.179:.34])
    orient('Foot','ToeBase',[0,-.18,1])
    let turn=-(ride.turn||0)*.68
    const target=pass?(bike?new V(s*.22,1.08,-.12):new V(seatX+s*.149,.891,seatZ+.35)):bike?new V(s*.33,1.147,.291):new V(.425+s*.149*Math.cos(turn),1.191+s*.149*Math.sin(turn),.373)
    reachFn(side,target,seat)
   }
  }
 }
 function update(dt,v,ride,seat,jump){
  pose(cur(),root,blob,dt,v,ride,seat,jump,aim,reach,0)
 }
 function updateHero(heroIdx,dt,visible,pos,yaw=0,v=0,ride=null,seat=0,yOff=0,passSlot=1){
  const sl=slotOf(heroIdx)
  const cont=containers[sl],bm=blobs[sl]
  cont.visible=!!visible
  if(!visible)return
  cont.position.set(pos[0],.028+yOff,pos[1])
  cont.rotation.set(0,yaw,ride?ride.body.rotation.z*seat:0,'YXZ')
  pose(heroes[heroIdx],cont,bm,dt,v,ride,seat,0,(a,b,vec,w)=>heroAim(heroIdx,a,b,vec,w),(s,g,b)=>heroReach(heroIdx,s,g,b),passSlot)
 }
 function updatePartner(dt,visible,pos,yaw=0,v=0,ride=null,seat=0,yOff=0){
  updateHero(partnerIds[0],dt,visible,pos,yaw,v,ride,seat,yOff,1)
 }
 function containerOf(heroIdx){return containers[slotOf(heroIdx)]}
 return {root,partner,partner2,havva,ikbal,mert,heroes,setHero,update,updatePartner,updateHero,containerOf,heroAim,heroReach,partnerAim,partnerReach,get bones(){return cur().bones},get partnerBones(){return heroes[partnerIds[0]].bones},get heroIndex(){return active},get isSecond(){return active===1},get isMert(){return active===2},reach,aim}
}

