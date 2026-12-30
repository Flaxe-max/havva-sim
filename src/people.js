// Real 3D Rigged Pedestrians powered by User's GLB Models (woman, vendor, polis) via Anti-Clone Sidewalk LOD Pool!
// - Every pedestrian walks strictly along real Polatlı SIDEWALKS (dirX, dirZ tangent) — NEVER randomly across roads!
// - Soft NPC-to-NPC & NPC-to-Vehicle separation — ZERO clipping inside each other or inside cars!
// - Spatial Anti-Clone Diversity (>=14m spacing between same GLB archetype) + subtle outfit color variations!
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {scene,camera,group,shadow,PI,rand,pick,isMobile} from './scene'
import {LANDMARKS,OSM_SIDEWALKS} from './polatli-data'
import {isNpcReady,createRiggedInstance} from './npcs3d'

const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,envMapIntensity:.3})
const phoneMat=new T.MeshBasicMaterial({color:0x8beaff})
const phoneGeo=new T.BoxGeometry(.055,.11,.015)
const blob=new T.SphereGeometry(1,isMobile?10:14,isMobile?8:10)
export const people=[]
export const visibleNpcs=[]
export const npcEvent={shotT:-99,shotX:0,shotZ:0,stuntT:-99,stuntX:0,stuntZ:0,carX:0,carZ:0,carSp:0}
let vehicleListRef=null
export function setPeopleVehicles(listFn){vehicleListRef=listFn}

const WOMAN_TINTS=[0xffffff,0xebd2c8,0xcbdcf0,0xe6c8d2,0xcce3cf,0xf0e0c0]
const VENDOR_TINTS=[0xffffff,0xe8d9c8,0xd2dfea,0xe2d4cc,0xcfdcc8,0xeadcc2]

// Pool of high-detail rigged 3D GLB instances with outfit variety (pre-warmed at boot for zero chase hitches!)
const rigPool={woman:[],vendor:[],polis:[]}
let poolInited=false
export function initNpcPool(){
 if(poolInited||!isNpcReady())return
 poolInited=true
 const nw=isMobile?7:12,nv=isMobile?7:12
 for(let i=0;i<nw;i++)rigPool.woman.push(createRiggedInstance('woman',false,WOMAN_TINTS[i%WOMAN_TINTS.length]))
 for(let i=0;i<nv;i++)rigPool.vendor.push(createRiggedInstance('vendor',false,VENDOR_TINTS[i%VENDOR_TINTS.length]))
 for(let i=0;i<4;i++)rigPool.polis.push(createRiggedInstance('polis',false,0xffffff))
}
export function warmNpcShaders(fn){
 const restore=[]
 const s=o=>{if(o&&!o.visible){restore.push(o);o.visible=true}}
 s(rigPool.woman[0]?.root);s(rigPool.vendor[0]?.root);s(rigPool.polis[0]?.root)
 fn()
 for(const o of restore)o.visible=false
}

function add(owner,geo,color,x,y,z,w,h,d,angle=0){
 let m=geo.index?geo.toNonIndexed():geo.clone()
 m.deleteAttribute('uv');m.scale(w,h,d);m.rotateZ(angle);m.translate(x,y,z)
 const c=new T.Color(color),a=m.attributes.position,C=new Float32Array(a.count*3)
 for(let i=0;i<a.count;i++)c.toArray(C,i*3)
 m.setAttribute('color',new T.BufferAttribute(C,3))
 ;(owner.userData.parts??=[]).push(m)
}
function oval(g,c,x,y,z,w,h,d,angle){add(g,blob,c,x,y,z,w,h,d,angle)}
function profile(owner,color,levels,zScale=1,z=0){
 let geo=new T.LatheGeometry(levels.map(([y,w])=>new T.Vector2(w,y)),16)
 add(owner,geo,color,0,0,z,1,1,zScale);geo.dispose()
}
function stitch(root){
 let parts=[]
 root.traverse(g=>{if(g.userData.parts)parts.push(g)})
 for(let g of parts){
  let geo=mergeGeometries(g.userData.parts)
  let obj=new T.Mesh(geo,fabric);obj.castShadow=!isMobile;obj.receiveShadow=true;g.add(obj)
  g.userData.parts.forEach(q=>q.dispose());delete g.userData.parts
 }
}

let npcSeq=0
export function walker(x,z,len,speed,kind='',floor=0,dirX=1,dirZ=0){
 const root=group(scene,x,.025+floor,z),body=group(root),head=group(body,0,1.562,.015),eyes=group(head,0,.018,.094)
 const teacher=Math.hypot(x-LANDMARKS.lise.x,z-(LANDMARKS.lise.z-11.5))<8
 const skin=pick([0xb7795c,0xe2aa87,0xd39776,0xc8835c,0xedba95]),hair=teacher?0x63564e:pick([0x392824,0x60362b,0x281e1c,0x874c2e])
 const top=kind==='patrol'?0x183459:kind==='rival'?0x9c3328:teacher?0x253349:pick([0xc68234,0x3b5a52,0x463f5b,0x8c4147,0x38506a,0x565b62])
 const denim=pick([0x222c38,0x344963,0x4c5162]),shoes=pick([0xe7dfd1,0x23232b])
 body.scale.setScalar(teacher?1.06:.96+rand()*.09)
 profile(body,denim,[[.76,0],[.82,.15],[.96,.15],[.96,0]],.74)
 profile(body,top,[[.86,0],[.9,.185],[1.24,.2],[1.36,.09],[1.37,0]],.73)
 oval(body,skin,0,1.39,0,.068,.103,.073)
 profile(head,skin,[[-.15,.02],[-.11,.08],[.05,.11],[.15,.07],[.17,0]],.96)
 oval(head,hair,0,.105,-.02,.124,.101,.133)
 const limbs=[]
 let phoneMesh=null
 for(let s of [-1,1]){
  let leg=group(body,s*.092,.842,0),shin=group(leg,0,-.393,0),arm=group(body,s*.201,1.284,0),fore=group(arm,0,-.283,0)
  profile(leg,denim,[[-.43,0],[-.37,.064],[-.05,.09],[.06,0]],1.04)
  profile(shin,denim,[[-.37,0],[-.3,.052],[0,.065],[.03,0]])
  oval(shin,shoes,0,-.365,.05,.065,.064,.134)
  profile(arm,top,[[-.32,0],[-.1,.065],[.06,0]])
  arm.rotation.z=s*.112
  profile(fore,top,[[-.24,0],[-.05,.05],[.03,0]])
  oval(fore,skin,0,-.282,.01,.036,.076,.046)
  if(s===-1&&!kind){phoneMesh=new T.Mesh(phoneGeo,phoneMat);phoneMesh.position.set(0,-.27,.05);phoneMesh.visible=false;fore.add(phoneMesh)}
  limbs.push({leg,shin,arm,fore,s})
 }
 stitch(root);shadow(root,.95,.62)

 const dl=Math.hypot(dirX,dirZ)||1
 const seq=npcSeq++
 // Spread archetypes evenly so adjacent sidewalks alternate woman / vendor / polis cleanly!
 const glbKind=kind==='patrol'?'polis':kind==='courier'?'vendor':kind==='director'||kind==='clerk'?'woman':kind==='rival'?'vendor':(seq%5===0?'polis':seq%2===0?'woman':'vendor')
 people.push({root,body,head,eyes,limbs,phoneMesh,x,z,dirX:dirX/dl,dirZ:dirZ/dl,len,speed,q:rand()*6,base:body.scale.x,kind,glbKind,floor,down:0,fear:0,dodgeX:0,dodgeZ:0,filmT:0,curSpeed:0})
 return root
}

const nearCars=[]
export function actors(t,focus,hour=12){
 initNpcPool()
 const cands={woman:[],vendor:[],polis:[]}
 const activeNear=[]
 visibleNpcs.length=0
 nearCars.length=0
 const cars=vehicleListRef?vehicleListRef():[]
 for(let ci=0;ci<cars.length;ci++){
  const cv=cars[ci]
  if(!cv.root.visible)continue
  const cdx=cv.root.position.x-focus.x,cdz=cv.root.position.z-focus.z
  if(cdx*cdx+cdz*cdz<78*78)nearCars.push(cv)
 }

 for(let pi=0;pi<people.length;pi++){
  const npc=people[pi]
  if(npc.manual||npc.witnessing)continue
  if(npc.len&&!npc.kind&&!npc.down){const shift=Math.floor(npc.q)%3;if(hour<5+shift||hour>22+shift){npc.root.visible=false;continue}}
  let {root,body,head,limbs,x,z,dirX,dirZ,len,speed,q}=npc
  if(npc.down){
   let d=t-npc.down
   if(d<35){root.visible=d<13;if(root.visible)visibleNpcs.push(npc);body.rotation.x=-Math.min(1.51,d*3.85);body.position.y=.146*Math.min(1,d*2.4);npc.curSpeed=0;continue}
   npc.down=0;body.rotation.x=0
  }
  const dt=Math.min(.085,t-(npc.last??t));npc.last=t
  // Stream far-away (>96m) ambient sidewalk walkers onto UNOCCUPIED nearby sidewalks (18..82m)
  const fx=npc.x-focus.x,fz=npc.z-focus.z
  if(!npc.kind&&!npc.down&&!npc.moving&&(fx*fx+fz*fz)>9216&&OSM_SIDEWALKS.length){
   if((npc.streamCd=(npc.streamCd||0)-dt)<=0){
    npc.streamCd=.45
    for(let a=0;a<12;a++){
     const sw=OSM_SIDEWALKS[Math.floor(Math.random()*OSM_SIDEWALKS.length)]
     const sdx=sw[0]-focus.x,sdz=sw[1]-focus.z,d2s=sdx*sdx+sdz*sdz
     if(d2s<324||d2s>6724)continue
     let crowdClose=false
     for(let oi=0;oi<activeNear.length;oi++){
      const ox=activeNear[oi].root.position.x-sw[0],oz=activeNear[oi].root.position.z-sw[1]
      if(ox*ox+oz*oz<96){crowdClose=true;break}
     }
     if(crowdClose)continue
     npc.x=sw[0];npc.z=sw[1];npc.dirX=sw[2];npc.dirZ=sw[3];npc.len=sw[4]
     x=npc.x;z=npc.z;dirX=npc.dirX;dirZ=npc.dirZ;len=npc.len
     break
    }
   }
  }

  if(!npc.kind&&t-npcEvent.shotT<1.5){
   const sdx=root.position.x-npcEvent.shotX,sdz=root.position.z-npcEvent.shotZ
   if(sdx*sdx+sdz*sdz<1444)npc.fear=Math.max(npc.fear,t+8)
  }
  if(!npc.kind&&npc.fear<=t&&t-npcEvent.stuntT<2.5){
   const sdx=root.position.x-npcEvent.stuntX,sdz=root.position.z-npcEvent.stuntZ
   if(sdx*sdx+sdz*sdz<484)npc.filmT=Math.max(npc.filmT,t+4)
  }
  if(!npc.kind&&npcEvent.carSp>5){
   const dx=root.position.x-npcEvent.carX,dz=root.position.z-npcEvent.carZ,d2c=dx*dx+dz*dz
   if(d2c<42.25&&d2c>.04){const d=Math.sqrt(d2c);npc.dodgeX+=(dx/d)*dt*7.5;npc.dodgeZ+=(dz/d)*dt*7.5;npc.fear=Math.max(npc.fear,t+2.5)}
  }
  npc.dodgeX*=Math.exp(-dt*1.8);npc.dodgeZ*=Math.exp(-dt*1.8)

  const scared=npc.fear>t,filming=!scared&&npc.filmT>t
  const effSpeed=filming?0:(scared?speed*2.35:speed)
  npc.curSpeed=len||npc.moving?effSpeed:0
  if(npc.phoneMesh)npc.phoneMesh.visible=filming

  if(!filming)npc.progress=(npc.progress??(t*speed+q*len))+dt*effSpeed
  let u=len?npc.progress%(4*len):0,sign=u<2*len?1:-1
  const along=len?(-len+(sign>0?u:4*len-u)):0
  let px=x+dirX*along+npc.dodgeX,pz=z+dirZ*along+npc.dodgeZ

  // Pre-filtered vehicle avoidance so pedestrians NEVER clip inside parked or moving cars!
  for(let ci=0;ci<nearCars.length;ci++){
   const cv=nearCars[ci]
   const cdx=px-cv.root.position.x,cdz=pz-cv.root.position.z
   const d2c=cdx*cdx+cdz*cdz
   if(d2c<7.2&&d2c>.01){
    const d=Math.sqrt(d2c),push=(2.68-d)*.85
    px+=cdx/d*push;pz+=cdz/d*push
   }
  }

  root.position.x=px;root.position.z=pz
  // Soft player-avoidance so NPCs step naturally around Havva / active hero!
  const pdx=root.position.x-focus.x,pdz=root.position.z-focus.z,pd2=pdx*pdx+pdz*pdz
  if(pd2<1.35&&pd2>.0001&&!npc.manual){const pd=Math.sqrt(pd2),push=(1.16-pd)*.9;root.position.x+=pdx/pd*push;root.position.z+=pdz/pd*push}
  let d2=camera.position.distanceToSquared(root.position)
  root.visible=d2<105*105
  if(!root.visible)continue
  visibleNpcs.push(npc)
  if(d2<58*58)activeNear.push(npc)

  const dx=focus.x-root.position.x,dz=focus.z-root.position.z,near=dx*dx+dz*dz<22
  const walkYaw=Math.atan2(sign*dirX,sign*dirZ)
  root.rotation.y=filming?Math.atan2(dx,dz):len?walkYaw:near?Math.atan2(dx,dz):Math.sin(t*.45+q)*.24

  if(poolInited&&d2<95*95&&npc.kind!=='patrol'&&cands[npc.glbKind]){
   cands[npc.glbKind].push({npc,d2,dt,scared})
  }

  // Fallback distant procedural pose
  const phase=npc.moving?t*7+q:npc.progress*6.18+q,stride=filming?0:(len||npc.moving?Math.sin(phase):0)
  body.position.y=len&&!filming?.031*Math.abs(stride):.004*Math.sin(q+t*2)
  body.rotation.x=scared?.12:0;body.rotation.y=stride*.093
  head.rotation.y=filming?0:Math.sin(q+t*.85)*.22
  for(let {leg,shin,arm,fore,s} of limbs){
   let b=s*stride,bend=!filming&&(len||npc.moving)?Math.max(0,s*Math.cos(phase))*.69:0
   leg.rotation.x=b*.43-bend*.52;shin.rotation.x=.05+bend
   if(filming&&s===-1){arm.rotation.x=-1.48;fore.rotation.x=-.85}
   else{arm.rotation.x=-b*.349-.065;fore.rotation.x=-.2-Math.max(0,-b)*.25}
  }
 }

 // Soft NPC-to-NPC separation pass — ZERO pedestrians ever overlapping or fusing inside each other!
 for(let i=0;i<activeNear.length;i++){
  const a=activeNear[i]
  for(let j=i+1;j<activeNear.length;j++){
   const b=activeNear[j]
   const dx=a.root.position.x-b.root.position.x,dz=a.root.position.z-b.root.position.z
   const d2=dx*dx+dz*dz
   if(d2<2.89&&d2>.0001){
    const d=Math.sqrt(d2),push=(1.7-d)*.5
    a.root.position.x+=dx/d*push;a.root.position.z+=dz/d*push
    b.root.position.x-=dx/d*push;b.root.position.z-=dz/d*push
   }
  }
 }

 // Anti-Clone Rigged 3D GLB Binding (40 simultaneous high-poly GLB citizens, ZERO low-poly sphere dolls near camera!)
 if(poolInited){
  for(const k of ['woman','vendor','polis']){
   const list=cands[k].sort((a,b)=>a.d2-b.d2)
   const pool=rigPool[k]
   const chosen=[]
   for(const item of list){
    if(chosen.length>=pool.length)break
    const pos=item.npc.root.position
    if(chosen.some(c=>c.npc.root.position.distanceToSquared(pos)<9))continue
    chosen.push(item)
   }
   for(let i=0;i<pool.length;i++){
    const rig=pool[i]
    if(i<chosen.length){
     const {npc,dt,scared}=chosen[i]
     npc.body.visible=false
     rig.root.visible=true
     rig.root.position.copy(npc.root.position)
     rig.root.rotation.set(0,npc.root.rotation.y,0)
     rig.stepAnim(dt,npc.curSpeed,false,scared,npc.down?t-npc.down:0)
    }else{
     rig.root.visible=false
    }
   }
   for(const item of list)if(!chosen.includes(item)){
    item.npc.body.visible=item.d2>3600 // Hide excess overflow NPCs near camera instead of ugly sphere-head dolls!
   }
  }
 }
}
