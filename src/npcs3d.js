// Real 3D Rigged GLB NPC & Turkish Police Pool (assets/npc-polis.glb, npc-vendor.glb, npc-woman.glb)
// Uses Three.js SkeletonUtils.clone + exact 2-bone IK pistol grip for Police + clean native Mixamo fleeing animations!
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import {scene,clamp,mix,V,isMobile} from './scene'
import {prop} from './studio'
import polisGlb from '../assets/npc-polis.glb'
import vendorGlb from '../assets/npc-vendor.glb'
import womanGlb from '../assets/npc-woman.glb'

const templates={}
let ready=false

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
  const key=normBone(tr.name.slice(0,dot)),propName=tr.name.slice(dot+1)
  const bone=bones[key]
  if(!bone)continue
  if(propName==='quaternion')tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',tr.times.slice(),tr.values.slice()))
  else if(propName==='position'&&key==='Hips'){
   const vals=tr.values.slice()
   for(let i=0;i<vals.length;i+=3){vals[i]*=hipScale;vals[i+1]*=hipScale;vals[i+2]*=hipScale}
   tracks.push(new T.VectorKeyframeTrack(bone.name+'.position',tr.times.slice(),vals))
  }
 }
 return new T.AnimationClip('Idle_NPC',clip.duration,tracks)
}

function downscaleNpcTex(t,maxSz=384){
 const im=t?.image
 if(!im||!im.width||Math.max(im.width,im.height)<=maxSz)return
 const sc=maxSz/Math.max(im.width,im.height),w=Math.max(64,Math.round(im.width*sc)),h=Math.max(64,Math.round(im.height*sc))
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 cv.getContext('2d').drawImage(im,0,0,w,h)
 if(typeof im.close==='function')im.close()
 t.image=cv;t.needsUpdate=true
}
async function loadTemplate(key,b64,idleTemplate,havvaHipY){
 const bytes=Uint8Array.from(atob(b64),v=>v.charCodeAt(0))
 const {scene:model,animations}=await new GLTFLoader().parseAsync(bytes.buffer,'')
 const bones={}
 model.traverse(o=>{
  if(o.isMesh){
   // Disable expensive shadow-map skinning pass on background NPC clones (they have clean ground shadow blobs!)
   o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false
   o.material.side=T.FrontSide;o.material.roughness=.86;o.material.metalness=.06
   if(isMobile)for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(o.material[k])downscaleNpcTex(o.material[k],384)
  }
  if(o.isBone)bones[normBone(o.name)]=o
 })
 const find=n=>animations.find(a=>a.name.toLowerCase().includes(n))
 const runClip=find('run')||animations[0]
 const walkClip=find('walk')||animations[1]||animations[0]
 const hipY=bones.Hips?.position.y||havvaHipY
 const idleClip=find('idle')||(idleTemplate?retargetIdle(idleTemplate,bones,hipY/havvaHipY):walkClip)
 templates[key]={model,runClip,walkClip,idleClip}
}

export async function loadNpcModels(idleTemplate,havvaHipY=.97){
 await Promise.all([
  loadTemplate('polis',polisGlb,idleTemplate,havvaHipY),
  loadTemplate('vendor',vendorGlb,idleTemplate,havvaHipY),
  loadTemplate('woman',womanGlb,idleTemplate,havvaHipY)
 ])
 ready=true
}

export function isNpcReady(){return ready}

// Cache shared tinted materials so clones NEVER trigger duplicate WebGL shader state churn!
const tintedMatCache=new WeakMap()
function getSharedTintedMat(orig,tintHex){
 let byTint=tintedMatCache.get(orig)
 if(!byTint){byTint=new Map();tintedMatCache.set(orig,byTint)}
 if(!byTint.has(tintHex)){
  const m=orig.clone()
  m.color.multiply(new T.Color(tintHex))
  byTint.set(tintHex,m)
 }
 return byTint.get(tintHex)
}

// Spawn a live rigged clone of 'polis' | 'vendor' | 'woman' with independent AnimationMixer & shared outfit tint!
export function createRiggedInstance(kind='woman',withGun=false,tintHex=0xffffff){
 const tpl=templates[kind]||templates.woman
 if(!tpl)return null
 const clone=SkeletonUtils.clone(tpl.model)
 const root=new T.Group()
 root.add(clone)
 scene.add(root)
 const bones={}
 clone.traverse(o=>{
  if(o.isMesh){
   o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false
   if(tintHex!==0xffffff&&o.material)o.material=getSharedTintedMat(o.material,tintHex)
  }
  if(o.isBone)bones[normBone(o.name)]=o
 })
 const mixer=new T.AnimationMixer(clone)
 const actions=[tpl.runClip,tpl.walkClip,tpl.idleClip].map(c=>mixer.clipAction(c).play())
 actions[0].weight=actions[1].weight=0;actions[2].weight=1
 mixer.update(Math.random()*2.5)
 root.visible=false

 // Real high-detail service pistol mounted inside the officer's own root, gripped cleanly via exact 2-bone IK!
 let gun=null,muzzle=null
 if(withGun){
  gun=prop(0)
  gun.g.scale.setScalar(1.06)
  gun.g.visible=false
  root.add(gun.g)
  muzzle=new T.Mesh(new T.IcosahedronGeometry(.065,1),new T.MeshBasicMaterial({color:0xffcc6b}))
  muzzle.position.copy(gun.tip.position)
  muzzle.visible=false
  gun.g.add(muzzle)
 }

 const tmpQ=new T.Quaternion(),tmpQ2=new T.Quaternion(),tmpV=new V()
 function aimBone(fromKey,toKey,vec,weight=1){
  const a=bones[fromKey],b=bones[toKey]
  if(!a||!b||weight<=.001)return
  root.updateMatrixWorld(true)
  a.getWorldQuaternion(tmpQ).invert().multiply(root.getWorldQuaternion(tmpQ2))
  const dest=tmpV.set(vec[0],vec[1],vec[2]).normalize().applyQuaternion(tmpQ)
  const localAxis=b.position.clone().normalize()
  const rot=new T.Quaternion().setFromUnitVectors(localAxis,dest)
  a.quaternion.multiply(new T.Quaternion().slerp(rot,weight))
  a.updateMatrixWorld(true)
 }

 // Exact 2-bone analytical IK solver in root-local coordinates (100% scale-safe, zero arm twist!)
 function reachFor(side,goal,blend=1,elbowBias=null){
  const s=side==='Left'?1:-1
  const shoulder=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand']
  if(!shoulder||!fore||!hand||blend<=.001)return
  root.updateMatrixWorld(true)
  const a=root.worldToLocal(shoulder.getWorldPosition(new V()))
  const fPos=root.worldToLocal(fore.getWorldPosition(new V()))
  const hPos=root.worldToLocal(hand.getWorldPosition(new V()))
  const upper=Math.max(.05,a.distanceTo(fPos))
  const lower=Math.max(.05,fPos.distanceTo(hPos))
  const dir=goal.clone().sub(a)
  const d=clamp(dir.length(),Math.abs(upper-lower)+.005,upper+lower-.005)
  dir.normalize()
  const elbow=(elbowBias?elbowBias.clone():new V(.42*s,-1,-.18))
  elbow.addScaledVector(dir,-elbow.dot(dir)).normalize()
  const along=(upper*upper-lower*lower+d*d)/(2*d)
  const joint=a.clone().addScaledVector(dir,along).addScaledVector(elbow,Math.sqrt(Math.max(0,upper*upper-along*along)))
  aimBone(side+'Arm',side+'ForeArm',joint.clone().sub(a).toArray(),blend)
  aimBone(side+'ForeArm',side+'Hand',goal.clone().sub(joint).toArray(),blend)
  if(bones[side+'HandMiddle1']){
   aimBone(side+'Hand',side+'HandMiddle1',[-s*.32,.06,.94],blend)
  }
 }

 let recoil=0,panicClock=Math.random()*6
 function triggerShot(){recoil=.095}
 function setFlash(on){if(muzzle)muzzle.visible=on}
 function getMuzzleWorld(out=new V()){
  if(gun){root.updateMatrixWorld(true);return gun.tip.getWorldPosition(out)}
  return out.copy(root.position).add(new V(0,1.42,0))
 }

 function stepAnim(dt,speed,aim=false,scared=false,down=0){
  recoil=Math.max(0,recoil-dt*.65)
  if(down>0){
   if(gun)gun.g.visible=false
   if(muzzle)muzzle.visible=false
   clone.rotation.x=-Math.min(1.52,down*3.8)
   clone.position.y=.14*Math.min(1,down*2.4)
   return
  }
  clone.rotation.x=scared?.065:0
  clone.position.y=0
  const sp=Math.abs(speed)
  // Panicked fleeing NPCs run smoothly using the native Mixamo Running clip — ZERO deformed/twisted arms!
  const walk=scared?1:clamp(sp/1.45,0,1)
  const run=scared?1:clamp((sp-2.0)/1.7,0,1)
  const vals=[run,Math.max(0,walk-run),Math.max(0,1-walk)]
  actions.forEach((a,i)=>{a.weight=mix(a.weight,vals[i],1-Math.exp(-dt*12))})
  mixer.update(dt*(scared?1.24:1))
  if(bones.Hips){bones.Hips.position.x*=.2;bones.Hips.position.z*=.35}

  if(scared){
   // Natural nervous head glance while sprinting away — hands & arms stay 100% clean native Mixamo sprint!
   panicClock+=dt
   if(bones.Head)bones.Head.rotation.y+=Math.sin(panicClock*3.8)*.26
  }

  // Exact Police 2-Handed Combat Pistol Stance (Adapts dynamically to officer's true shoulder midpoint!)
  if(gun)gun.g.visible=aim
  if(aim&&bones.LeftArm&&bones.RightArm){
   root.updateMatrixWorld(true)
   const lSh=root.worldToLocal(bones.LeftArm.getWorldPosition(new V()))
   const rSh=root.worldToLocal(bones.RightArm.getWorldPosition(new V()))
   const mid=lSh.clone().lerp(rSh,.5)
   // Place service pistol cleanly in front of upper chest/right shoulder line!
   const gx=mid.x-.055,gy=mid.y-.075,gz=mid.z+.385-recoil*.75
   if(gun){
    gun.g.position.set(gx,gy,gz)
    gun.g.rotation.set(-recoil*1.85,-.03,0,'YXZ')
    gun.g.updateMatrix()
    // Right hand firmly wraps the pistol grip; Left hand cups & supports right hand cleanly!
    const rGoal=new V(-.018,-.008,-.036).applyMatrix4(gun.g.matrix)
    const lGoal=new V(.044,-.022,-.012).applyMatrix4(gun.g.matrix)
    reachFor('Right',rGoal,1,new V(-.42,-1,-.15))
    reachFor('Left',lGoal,1,new V(.45,-1,-.12))
   }else{
    reachFor('Right',new V(gx-.018,gy-.008,gz-.036),1,new V(-.42,-1,-.15))
    reachFor('Left',new V(gx+.044,gy-.022,gz-.012),1,new V(.45,-1,-.12))
   }
  }
 }

 return {root,clone,bones,mixer,actions,kind,stepAnim,triggerShot,setFlash,getMuzzleWorld}
}
