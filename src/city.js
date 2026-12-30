// V7.0 High-Poly Authentic Real Polatlı 3D City Builder
// - 8 Radically Distinct Turkish Architectural Facades (Modern Anthracite Rezidans, Cedar Wood-Slat Site,
//   Red-Brick Masonry, Pastel Anatolian, Ochre 90s Apartman, Blue-Glass İş Merkezi, Classic Cream, Müstakil Ev)
// - Bespoke 1:1 Şehitlik Mah.: BMK Yaşam Sitesi (Twin 7-Story Towers w/ YUNUS MARKET + BİM + ECZANE + KAFE underneath!),
//   Polatlı Şifa Tıp Merkezi (ACİL bay), M Migros & Duatepe Ekmek!
// - Bespoke 1:1 Real Duatepe Anadolu Lisesi (Gazi Mah. Karamustafa Cd.) w/ Atatürk Büstü, Basketball Court & School Shops!
// - Sidewalk-Aligned Pedestrian Spawning (OSM_SIDEWALKS) — ZERO random road wandering!
import {shore,inLake} from './outskirts'
import {buildSafehouses,safehouseStep} from './safehouses'
import {nightclub,hideouts,clubStep} from './club'
import {populateCity,cityPropsStep} from './cityprops'
import {treeBase,bough} from './grove'
import {kartaltepe} from './mall'
import {walker,actors} from './people'
import {ground,fountain} from './film'
import * as T from 'three'
import {V,scene,PI,box,sphere,post,spire,label,batch,pick,rand,clamp,canvas,staticMesh,group,part,isMobile} from './scene'
import {WORLD,ROAD_WIDTH,LANDMARKS,DISTRICTS,STUNT_RAMPS,OSM_ROADS,OSM_RAILS,OSM_PARKS,OSM_SHOPS,OSM_BUILDINGS,OSM_COURTYARDS,OSM_SIDEWALKS,OSM_TREES,ROAD_NODES} from './polatli-data'

export const walls=[],footprints=[],trees=[],people=[],crossings=[],roads=[],flags=[],lamps=[]
export const places=Object.values(LANDMARKS).map(l=>[l.name,l.doorX,l.doorZ])

const CELL=24,grid=new Map()
const cellKey=(cx,cz)=>cx+','+cz
function addWallEntry(o){
 walls.push(o)
 const r=Math.hypot(o.a,o.b)
 for(let cx=Math.floor((o.x-r)/CELL);cx<=Math.floor((o.x+r)/CELL);cx++)
  for(let cz=Math.floor((o.z-r)/CELL);cz<=Math.floor((o.z+r)/CELL);cz++){
   const k=cellKey(cx,cz);let arr=grid.get(k);if(!arr){arr=[];grid.set(k,arr)};arr.push(o)
  }
}
function block(x,z,w,d,h=5,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw);addWallEntry({x,z,a:w/2,b:d/2,h,yaw,c,s})}
function building(x,z,w,d,h,yaw=0){block(x,z,w,d,h,yaw);footprints.push([x,z,w,d,yaw])}
function wall(x,y,z,w,h,d,color,yaw=0){box(x,y,z,w,h,d,color,yaw);block(x,z,w,d,y+h/2,yaw)}

export function hits(x,z,r,high=0){
 if(x<WORLD.minX+3||x>WORLD.maxX-3||z<WORLD.minZ+3||z>WORLD.maxZ-3)return true
 const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL)
 for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
  const arr=grid.get(cellKey(cx+ox,cz+oz))
  if(!arr)continue
  for(let i=0;i<arr.length;i++){
   const o=arr[i];if(o.h<=high)continue
   const dx=x-o.x,dz=z-o.z
   if(!o.yaw){if(Math.abs(dx)<o.a+r&&Math.abs(dz)<o.b+r)return true}
   else{const lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c;if(Math.abs(lx)<o.a+r&&Math.abs(lz)<o.b+r)return true}
  }
 }
 return false
}

// Guaranteed clear-ground spot finder — prevents ANY character or save from EVER getting stuck inside a building!
export function safeSpot(x,z,r=.55){
 if(!hits(x,z,r)&&!inLake(x,z))return [x,z]
 for(const rad of [1.5,3,5,7.5,11,15,21,28,36]){
  for(let k=0;k<16;k++){
   const a=k*PI/8,tx=x+Math.cos(a)*rad,tz=z+Math.sin(a)*rad
   if(!hits(tx,tz,r)&&!inLake(tx,tz))return [tx,tz]
  }
 }
 let best=ROAD_NODES[0]||[0,0],bd=Infinity
 for(const nd of ROAD_NODES){
  if(hits(nd[0],nd[1],r)||inLake(nd[0],nd[1]))continue
  const d=Math.hypot(nd[0]-x,nd[1]-z)
  if(d<bd){bd=d;best=nd}
 }
 return [best[0],best[1]]
}

export function roofHeightAt(x,z){
 let h=0
 const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL)
 for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
  const arr=grid.get(cellKey(cx+ox,cz+oz));if(!arr)continue
  for(const o of arr){
   if(o.h<4.5)continue
   const dx=x-o.x,dz=z-o.z
   const lx=o.yaw?(dx*o.c-dz*o.s):dx,lz=o.yaw?(dx*o.s+dz*o.c):dz
   if(Math.abs(lx)<o.a-.3&&Math.abs(lz)<o.b-.3)h=Math.max(h,o.h)
  }
 }
 const ph=LANDMARKS.home_penthouse
 if(Math.abs(x-ph.x)<12.5&&Math.abs(z-ph.z)<5.5)h=Math.max(h,11.35)
 return h
}

export function stuntRampAt(x,z){
 for(const rm of STUNT_RAMPS){
  const dx=x-rm.x,dz=z-rm.z,c=Math.cos(rm.yaw),s=Math.sin(rm.yaw)
  const lx=dx*c-dz*s,lz=dx*s+dz*c
  if(Math.abs(lx)<2.9&&lz>-4.8&&lz<4.8)return {ramp:rm,y:clamp((lz+4.8)/9.6,0,1)*2.45,frac:clamp((lz+4.8)/9.6,0,1)}
 }
 return null
}

export function streetAt(x,z){
 let bestName='Polatlı Merkez',bestScore=28
 for(let i=0;i<OSM_ROADS.length;i++){
  const [cls,name,pts]=OSM_ROADS[i]
  for(let j=1;j<pts.length;j++){
   const ax=pts[j-1][0],az=pts[j-1][1],bx=pts[j][0],bz=pts[j][1]
   const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;if(l2<1)continue
   const t=clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1)
   const d=Math.hypot(x-(ax+t*dx),z-(az+t*dz))
   const score=d-(cls>=1?3.8:0)
   if(d<28&&score<bestScore){bestScore=score;bestName=name}
  }
 }
 let distName='Polatlı',bestDist=Infinity
 for(const [dn,dx,dz] of DISTRICTS){const d=Math.hypot(x-dx,z-dz);if(d<bestDist){bestDist=d;distName=dn}}
 return {street:bestName,district:distName}
}

// High-Detail Realistic PBR Ground Surfaces (Rich Asphalt, Warm Turkish Kilit Taşı Sidewalks, Lush Grass, Plaza Stone, Steppe)
function surface(kind){
 const sz=isMobile?256:512,sc=sz/512
 let t=canvas(sz,sz,(c,w,h)=>{
  c.fillStyle=['#313640','#b2a898','#497536','#c4b7a3','#b29b6e'][kind];c.fillRect(0,0,w,h)
  if(kind===0){
   c.fillStyle='rgba(14,17,22,0.3)';c.fillRect(78*sc,0,104*sc,h);c.fillRect(330*sc,0,104*sc,h)
   for(let i=0;i<Math.round(3200*sc);i++){c.fillStyle=rand()>.5?'rgba(255,255,255,0.065)':'rgba(0,0,0,0.14)';c.fillRect(rand()*w,rand()*h,2,2)}
  }else if(kind===1||kind===3){
   let s=(kind===1?22:44)*sc
   for(let j=0;j<h;j+=s)for(let i=-s;i<w;i+=s*2){
    let x=i+(j/s%2)*s
    c.fillStyle=['rgba(66,56,48,0.11)','rgba(148,122,102,0.11)','rgba(40,36,33,0.07)'][Math.floor(rand()*3)]
    c.fillRect(x,j,2*s-1,s-1)
    c.strokeStyle='#39342f48';c.strokeRect(x,j,2*s,s)
    c.strokeStyle='#ffffff2b';c.strokeRect(x+1,j+1,2*s-2,s-2)
   }
  }else if(kind===2){
   for(let i=0;i<Math.round(2400*sc);i++){c.fillStyle=rand()>.5?'rgba(116,166,64,0.34)':'rgba(34,64,25,0.32)';c.fillRect(rand()*w,rand()*h,3,5)}
  }
  let pixels=c.getImageData(0,0,w,h)
  for(let i=0;i<pixels.data.length;i+=4){let v=(rand()-.5)*(kind===0?22:18);for(let j=0;j<3;j++)pixels.data[i+j]=clamp(pixels.data[i+j]+v,0,255)}
  c.putImageData(pixels,0,0)
 })
 t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
const textures=[0,1,2,3,4].map(surface)
const groundMats=textures.map((t,k)=>ground(t,k))
function floor(x,z,w,d,k,y=0,angle=0){
 // Reuse 5 shared ground materials and encode tiling via PlaneGeometry UVs — cuts ~2,100 redundant WebGL textures down to 7!
 const geo=new T.PlaneGeometry(w,d),uv=geo.attributes.uv
 const rx=Math.max(1,w/6),ry=Math.max(1,d/6)
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*rx,uv.getY(i)*ry)
 uv.needsUpdate=true
 let m=new T.Mesh(geo,groundMats[k]);m.position.set(x,y,z);m.rotation.order='YXZ';m.rotation.y=angle;m.rotation.x=-PI/2;m.receiveShadow=true;scene.add(m)
}

const white=0xf4ebcf,steel=0x33454a,trim=0xd75d42,glass=0x466678
const cubeGeo=new T.BoxGeometry()
const cylGeo=new T.CylinderGeometry(.5,.5,1,10)
const dishGeo=new T.ConeGeometry(.5,.32,12)
const roofGeo=new T.ConeGeometry(.72,1,4);roofGeo.rotateY(PI/4)
const glassMat=new T.MeshStandardMaterial({color:0x2b4960,roughness:.09,metalness:.52,envMapIntensity:1.55})
const balGlassMat=new T.MeshStandardMaterial({color:0x456f86,roughness:.12,metalness:.36,transparent:true,opacity:.74,envMapIntensity:1.3})
const shopGlowMat=new T.MeshStandardMaterial({color:0xffe4b8,emissive:0xffc272,emissiveIntensity:.45,roughness:.55})
const solarMat=new T.MeshStandardMaterial({color:0x1b3763,roughness:.16,metalness:.6,envMapIntensity:1.35})
const chromeMat=new T.MeshStandardMaterial({color:0xdce3ea,roughness:.18,metalness:.85,envMapIntensity:1.45})
const neonRedMat=new T.MeshBasicMaterial({color:0xff2e3b})
const awningMat=new T.MeshStandardMaterial({roughness:.7,metalness:.05})

const crossPlaced=[]
function roadSegment(ax,az,bx,bz,cls){
 const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
 if(len<1)return
 const ang=Math.atan2(dx,dz),w=ROAD_WIDTH[cls]||6.4
 roads.push([ax,az,bx,bz,w,cls])
 floor((ax+bx)/2,(az+bz)/2,w,len+w*.34,0,.014+cls*.002,ang)
 const ca=Math.cos(ang),sa=Math.sin(ang)
 // Non-overlapping zebra crosswalks (deduplicated >=18m apart so stripes NEVER crisscross!)
 if(cls>=1&&len>26){
  for(const end of [6.5,len-6.5]){
   const cx=ax+dx*end/len,cz=az+dz*end/len
   if(crossPlaced.every(([px,pz])=>Math.hypot(px-cx,pz-cz)>18)){
    crossPlaced.push([cx,cz])
    for(let s=-w*.34;s<=w*.34;s+=1.15)box(cx+s*ca,.028,cz-s*sa,.48,.01,1.95,white,ang)
   }
  }
 }
 const step=cls>=2?6.5:8
 for(let i=6;i<len-6;i+=step){
  const x=ax+dx*i/len,z=az+dz*i/len
  if(cls===3){
   box(x,.11,z,.58,.18,4.6,0x8c877e,ang)
   if(Math.floor(i)%13===0)sphere(x,.45,z,.75,.55,1.2,0x3d6b34)
   for(const s of [-1,1])box(x+s*3.6*ca,.026,z-s*3.6*sa,.13,.01,2.6,white,ang)
  }else if(cls>=1){
   box(x,.026,z,.13,.01,2.5,cls===2?0xffd34e:white,ang)
  }
 }
 if(cls>=1&&len>22){
  const cnt=Math.max(1,Math.floor(len/32))
  for(let k=1;k<=cnt;k++){
   const f=k/(cnt+1),lx=ax+dx*f+(w/2+1.15)*ca,lz=az+dz*f-(w/2+1.15)*sa
   if(lamps.every(([px,pz])=>Math.hypot(px-lx,pz-lz)>24))lamp(lx,lz)
  }
 }
}

function buildRoadCurbs(){
 const ptSeg=(px,pz,ax,az,bx,bz)=>{
  const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;if(l2<1)return 999
  const t=clamp(((px-ax)*dx+(pz-az)*dz)/l2,0,1)
  return Math.hypot(px-(ax+t*dx),pz-(az+t*dz))
 }
 for(let idx=0;idx<roads.length;idx++){
  const [ax,az,bx,bz,w,cls]=roads[idx]
  if(cls<1)continue
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(len<10)continue
  const ang=Math.atan2(dx,dz),ca=Math.cos(ang),sa=Math.sin(ang)
  const ux=dx/len,uz=dz/len
  for(const side of [-1,1]){
   const ox=side*(w/2+.18)*ca,oz=-side*(w/2+.18)*sa
   for(let d=5;d<len-5;d+=6){
    const cx=ax+ux*d+ox,cz=az+uz*d+oz
    let blocked=false
    for(let j=0;j<roads.length;j++){
     if(j===idx)continue
     const [r1,r2,r3,r4,rw]=roads[j]
     if(ptSeg(cx,cz,r1,r2,r3,r4)<rw*.5+2.6){blocked=true;break}
    }
    if(!blocked)box(cx,.065,cz,.32,.13,5.8,0x9e978b,ang)
   }
  }
 }
}

function railSegment(ax,az,bx,bz){
 const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<2)return
 const ang=Math.atan2(dx,dz)
 floor((ax+bx)/2,(az+bz)/2,5.6,len+2,4,.024,ang)
 for(const s of [-1,1]){
  const ox=s*.82*Math.cos(ang),oz=-s*.82*Math.sin(ang)
  box((ax+bx)/2+ox,.11,(az+bz)/2+oz,.13,.13,len,0x49535c,ang)
 }
 for(let i=0;i<len;i+=2.5)box(ax+dx*i/len,.055,az+dz*i/len,2.5,.07,.24,0x7e5339,ang)
}

function lamp(x,z){
 lamps.push([x,z])
 post(x,3.55,z,.11,7.1,.11,steel);post(x,.44,z,.24,.88,.24,steel)
 box(x,7.08,z,.11,.1,1.8,steel);box(x,6.96,z,.35,.06,.75,white)
 block(x,z,.22,.22,7)
}

function tree(x,z,s=1,pine=false){
 trees.push([x,z]);block(x,z,.42*s,.42*s,5*s)
 post(x,1.65*s,z,.36*s,3.3*s,.36*s,0x664b34)
 treeBase(x,z,s,pine)
 if(!pine){
  const colors=pick([[0x5c7a32,0x7b9638,0x99ab46],[0xc8742a,0xdc9826,0xebb63a],[0x3f6b3e,0x5a8c42,0x82a341],[0x8e4e2a,0xba652c,0xdc7e34]])
  for(let i=0;i<7;i++){
   let a=i*2.4,r=i>4?.72:1.36,h=(3.3+i*.28+rand()*.45)*s,w=(2.25+rand()*.85)*s
   bough(x+Math.sin(a)*r*s,h,z+Math.cos(a)*r*s,w,colors[Math.floor(i*.4)],a,rand(),rand())
  }
 }
}

function bench(x,z){
 for(let a of [-1,1]){box(x+a*.85,.31,z,.1,.62,.58,steel);box(x+a*.85,.79,z-.23,.1,.64,.08,steel)}
 for(let i=0;i<3;i++){box(x,.54,z-.2+i*.21,2.15,.09,.19,0xb16a37);box(x,.71+i*.17,z-.27,2.15,.14,.09,0xb16a37)}
 block(x,z,2.1,.55,1)
}

function banner(x,y,z){
 post(x,y*.5,z,.085,y,.085,0xbcb7ac)
 let map=canvas(384,256,c=>{
  c.fillStyle='#de1826';c.fillRect(0,0,384,256)
  for(let [u,r,col] of [[125,66,'white'],[142,53,'#de1826']]){c.fillStyle=col;c.beginPath();c.arc(u,128,r,0,2*PI);c.fill()}
  c.fillStyle='#fff';c.beginPath()
  for(let i=0;i<10;i++){let a=i*PI/5+PI,r=i%2?13:33;c.lineTo(214+Math.cos(a)*r,128+Math.sin(a)*r)}c.fill()
 })
 const o=new T.Mesh(new T.PlaneGeometry(3.2,2.1,16,2).translate(1.6,-1.05,0),new T.MeshLambertMaterial({map,side:T.DoubleSide}))
 o.position.set(x,y,z);scene.add(o);flags.push(o)
}

function windowUnit(x,y,z,w,h){
 box(x,y,z,w+.19,h+.18,.18,0xfff9e8)
 staticMesh(cubeGeo,x,y,z+.1,w,h,.05,pick([0x3c5264,0x557180,0x334454,0x6d8994]),0,0,0,glassMat)
 box(x,y,z+.15,.085,h,.07,white);box(x,y+h*.19,z+.15,w,.07,.075,white)
 box(x,y-h*.5-.1,z+.11,w+.35,.11,.38,0xe8dcca)
}

function horizonTerrain(){
 const segs=96,rings=6,innerR=610,outerR=1080
 const pos=[],col=[],idx=[]
 const lowCol=new T.Color(0xa69870),midCol=new T.Color(0x888469),peakCol=new T.Color(0x8799ad)
 const tmp=new T.Color()
 for(let r=0;r<=rings;r++){
  const f=r/rings,rad=innerR+(outerR-innerR)*f
  for(let i=0;i<=segs;i++){
   const a=i/segs*PI*2,x=Math.cos(a)*rad,z=Math.sin(a)*rad
   const ridge=Math.sin(a*3+.4)*.45+Math.sin(a*7-1.1)*.3+Math.cos(a*13+.8)*.15+Math.sin(a*5+2.1)*.25
   const h=f===0?-.2:Math.pow(f,1.45)*(22+Math.max(0,ridge)*54)
   pos.push(x,h,z)
   tmp.copy(lowCol).lerp(midCol,clamp(f*1.4,0,1)).lerp(peakCol,clamp((h-20)/42,0,.78))
   col.push(tmp.r,tmp.g,tmp.b)
  }
 }
 for(let r=0;r<rings;r++)for(let i=0;i<segs;i++){const a=r*(segs+1)+i,b=a+1,c=a+segs+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0}))
 m.receiveShadow=false;scene.add(m)
}

// 8 RADICALLY DISTINCT HIGH-RES 512x512 PBR TURKISH POLATLI FACADE STYLES!
// 0: Classic Cream Stucco | 1: Modern Anthracite & White Rezidans | 2: Warm Terracotta Brick Masonry
// 3: Modern Cedar Wood-Slat & Grey Composite | 4: Pastel Sage-Green Anatolian | 5: Warm Ochre 90s Apartman
// 6: Blue-Teal Glass Curtain-Wall İş Merkezi | 7: Stone-Base & Whitewashed Müstakil Ev
function makeFacadeMat(style){
 const rs=isMobile?.5:1,fSz=Math.round(512*rs),mSz=Math.round(256*rs)
 const map=canvas(fSz,fSz,(c,w,h)=>{
  const bases=['#f5efe5','#eef1f4','#b8694e','#d9dee2','#d7e1d5','#ebd1a7','#253c4e','#f4ece0']
  c.save();c.scale(rs,rs);const fw=512,fh=512
  c.fillStyle=bases[style]||bases[0];c.fillRect(0,0,fw,fh)

  // Distinct surface texture per architectural style!
  if(style===2){
   // Authentic horizontal terracotta brick courses with mortar joints!
   c.strokeStyle='rgba(242,232,216,0.34)';c.lineWidth=2
   for(let y=0;y<fh;y+=16){
    c.beginPath();c.moveTo(0,y);c.lineTo(fw,y);c.stroke()
    const off=(y/16%2)*20
    for(let x=off;x<fw;x+=40){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+16);c.stroke()}
   }
  }else if(style===1){
   // Modern Anthracite & White horizontal geometric banding (contemporary Polatlı sites!)
   for(let row=0;row<2;row++){
    c.fillStyle='#2f3640';c.fillRect(0,row*256+202,fw,54)
    c.fillStyle='#454e5b';c.fillRect(0,row*256,fw,16)
   }
  }else if(style===3){
   // Modern Turkish Wood-Slat Composite cladding (ahşap kompozit dikey çıtalar!) between concrete piers!
   for(let col=0;col<2;col++){
    const sx=col*256+194
    c.fillStyle='#8c5733';c.fillRect(sx,0,62,fh)
    c.fillStyle='#633a1e'
    for(let lx=sx;lx<sx+62;lx+=8)c.fillRect(lx,0,2,fh)
   }
   for(let row=0;row<2;row++){c.fillStyle='#b8c0c8';c.fillRect(0,row*256+232,fw,24)}
  }else if(style===6){
   // Sleek Reflective Blue-Teal Commercial Office Curtain Wall!
   const gr=c.createLinearGradient(0,0,fw,fh)
   gr.addColorStop(0,'#1c384f');gr.addColorStop(.5,'#2d5c78');gr.addColorStop(1,'#4c839e')
   c.fillStyle=gr;c.fillRect(0,0,fw,fh)
   c.fillStyle='rgba(215,242,255,0.22)'
   c.beginPath();c.moveTo(40,0);c.lineTo(180,0);c.lineTo(60,fh);c.lineTo(0,fh);c.fill()
   c.beginPath();c.moveTo(310,0);c.lineTo(410,0);c.lineTo(290,fh);c.lineTo(210,fh);c.fill()
   c.fillStyle='#1b242e'
   for(let y=0;y<fh;y+=64)c.fillRect(0,y,fw,7)
   for(let x=0;x<fw;x+=64)c.fillRect(x,0,7,fh)
   c.fillStyle='#ced6de'
   for(let y=0;y<fh;y+=256)c.fillRect(0,y+236,fw,20)
  }else{
   for(let k=0;k<1800;k++){c.fillStyle=k%2?'rgba(255,255,255,0.07)':'rgba(35,28,22,0.05)';c.fillRect(rand()*fw,rand()*fh,3,3)}
   for(let row=0;row<2;row++){
    const y0=row*256
    c.fillStyle=style===4?'#bac8b7':style===5?'#c8a678':style===7?'#d5cab8':'#d9d2c5'
    c.fillRect(0,y0+234,fw,22)
    c.fillStyle='rgba(0,0,0,0.16)';c.fillRect(0,y0+230,fw,4)
    c.fillStyle='rgba(255,255,255,0.32)';c.fillRect(0,y0,16,256);c.fillRect(248,y0,16,256)
   }
  }

  // Style-specific window geometry & framing!
  const modern=style===1||style===3
  const frameCol=modern?'#232931':style===5?'#5c3d28':style===7?'#6b452a':'#f6f4ef'
  if(style!==6)for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const x=i*256+(modern?28:40),y=j*256+(modern?24:38)
   const ww=modern?(style===3?154:200):176,wh=modern?168:146
   if(!modern){c.fillStyle='#e8e1d5';c.fillRect(x-10,y-18,ww+20,16)}
   c.fillStyle='#5c5750';c.fillRect(x-7,y-6,ww+14,wh+12)
   const gr=c.createLinearGradient(x,y,x+ww,y+wh)
   gr.addColorStop(0,'#172638');gr.addColorStop(.5,modern?'#2a4a63':'#314c63');gr.addColorStop(1,'#6289a3')
   c.fillStyle=gr;c.fillRect(x,y,ww,wh)
   c.fillStyle='rgba(225,244,255,0.22)';c.beginPath();c.moveTo(x+14,y);c.lineTo(x+62,y);c.lineTo(x+20,y+wh);c.lineTo(x,y+wh);c.fill()
   if((i+j+style)%2===0){c.fillStyle='rgba(246,240,228,0.42)';c.fillRect(x+4,y+4,40,wh-8)}
   c.fillStyle=frameCol
   c.fillRect(x+ww/2-4,y,8,wh);if(!modern)c.fillRect(x,y+44,ww,7)
   c.strokeStyle=frameCol;c.lineWidth=6;c.strokeRect(x+2,y+2,ww-4,wh-4)
   // Wooden shutters on Müstakil Ev (style 7)!
   if(style===7){c.fillStyle='#784b2c';c.fillRect(x-22,y,18,wh);c.fillRect(x+ww+4,y,18,wh)}
   c.fillStyle=modern?'#464e58':'#ede7db';c.fillRect(x-12,y+wh+2,ww+24,12)
  }
  c.restore()
 })
 map.wrapS=map.wrapT=T.RepeatWrapping

 const rough=isMobile?null:canvas(256,256,c=>{
  c.fillStyle=style===6?'#1e1e1e':'#e4e4e4';c.fillRect(0,0,256,256)
  if(style!==6){c.fillStyle='#191919';for(let i=0;i<2;i++)for(let j=0;j<2;j++)c.fillRect(i*128+18,j*128+18,92,76)}
 })
 if(rough)rough.wrapS=rough.wrapT=T.RepeatWrapping

 const lights=canvas(mSz,mSz,c=>{
  c.save();c.scale(rs,rs)
  c.fillStyle='#000';c.fillRect(0,0,256,256)
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const x=i*128+19,y=j*128+19
   c.fillStyle=['#f5d292','#0a0a0c','#ffae5e','#c9def2'][(i+2*j+style)%4]
   c.fillRect(x,y,90,74)
   c.fillStyle='#000';c.fillRect(x+43,y,4,74);c.fillRect(x,y+21,90,3)
  }
  c.restore()
 })
 lights.wrapS=lights.wrapT=T.RepeatWrapping
 return new T.MeshStandardMaterial({map,...(rough?{roughnessMap:rough}:{}),roughness:style===6?.22:.9,metalness:style===6?.48:.14,envMapIntensity:style===6?1.35:.85,emissiveMap:lights,emissive:0xffce88,emissiveIntensity:0})
}

const skins=new Map()
const SHOP_FALLBACK=[
 ['YUNUS MARKET','#0d4c91','mkt'],['BİM','#c71f27','mkt'],['A101','#126f8c','mkt'],
 ['ŞOK MARKET','#d49212','mkt'],['MİGROS','#d15c19','mkt'],['POLATLI ECZANE','#b81d29','ecz'],
 ['ASPAVA 1973','#872320','food'],['SİMİT SARAYI','#96521b','food'],['SERAY PASTANE','#6b2a47','food'],
 ['ANADOLU ÇORBA','#8a3520','food'],['BERBER SALONU','#1f3e59','shop'],['YE-AN PİDE','#943a1f','food'],
 ['DUATEPE FIRINI','#8f5320','food'],['TEKEL BAYİİ','#244f42','shop'],['KIRTASİYE 06','#284a70','shop'],
 ['MANAV & KASAP','#2b663f','food'],['KUYUMCU 06','#3b3048','shop'],['MİDAS KAFE','#4e3524','food']
]
const CAT_BG={ecz:'#b81d29',mkt:'#104c8c',food:'#8c331e',shop:'#253c54'}
const AWNING_COLS=[0xb53226,0x1f5670,0x24664a,0x994c20,0x2d406b,0x7d293e,0x14528c]

function placeLocal(bx,bz,ca,sa,u,y,v,w,h,d,col,yaw,rx=0,rz=0,mat=null,sh=true){
 const wx=bx+u*ca+v*sa,wz=bz-u*sa+v*ca
 if(mat)staticMesh(cubeGeo,wx,y,wz,w,h,d,col,yaw,rx,rz,mat,sh)
 else box(wx,y,wz,w,h,d,col,yaw,rx,rz)
}

let labelCount=0
// HIGH-POLY DIVERSE TURKISH POLATLI BUILDING GENERATOR (8 Distinct Architectural Facades!)
function osmBuilding(x,z,w,d,yaw,floors,kind,shopIdx,idx){
 const flH=3.1,h=floors*flH
 // Pick from 8 genuinely distinct Turkish architectural styles based on kind & deterministic hash!
 const hHash=Math.abs(Math.round(x*7+z*13+idx*3))
 const style=kind===2?1:kind===3?7:kind===4?6:(hHash%6) // styles 0..5 for apartments/shops, 6 glass office, 7 müstakil house!
 const modernFlat=style===1||style===3||style===6
 const rw=Math.min(isMobile?2:4,Math.max(1,Math.round(w/5.2))),rh=Math.min(isMobile?2:4,Math.max(1,Math.round(h/5.4)))
 const key=style+','+rw+','+rh
 if(!skins.has(key)){
  let mat=makeFacadeMat(style)
  mat.map.repeat.set(rw,rh);if(mat.roughnessMap)mat.roughnessMap.repeat.set(rw,rh);mat.emissiveMap.repeat.set(rw,rh)
  skins.set(key,mat)
 }
 // Tint slightly around white so rich style textures (brick, wood-slat, anthracite, sage, ochre, glass) shine true!
 const tintPalette=style===2?[0xffffff,0xf5e8e0,0xeadad0]
  :style===1||style===3?[0xffffff,0xf2f5f8,0xeaeef2]
  :style===6?[0xffffff,0xe2f0fa,0xd6e8f4]
  :[0xffffff,0xf7ebd8,0xf2e2cc,0xeaece4,0xf5e8dc,0xede2d4]
 const col=tintPalette[hHash%tintPalette.length]
 const ca=Math.cos(yaw),sa=Math.sin(yaw)

 building(x,z,w,d+(kind===1?1.15:0),h,yaw)
 staticMesh(cubeGeo,x,h/2,z,w,h,d,col,yaw,0,0,skins.get(key))

 // 1. Base Subasman Plinth + Vertical Corner Pilasters + Slab Cornice!
 const trimCol=modernFlat?0x333c47:[0xf2ece0,0xe6dac7,0xd8cebf,0xcbbba8][hHash%4]
 box(x,.38,z,w+.22,.76,d+.22,kind===2?0x49535c:modernFlat?0x2e3540:0x7c756c,yaw)
 for(const sx of [-1,1])for(const sz of [-1,1]){
  placeLocal(x,z,ca,sa,sx*(w/2+.02),h/2,sz*(d/2+.02),.36,h+.1,.36,trimCol,yaw)
 }
 box(x,flH+.04,z,w+.3,.2,d+.3,trimCol,yaw)

 // 2. Varied Turkish Rooftops: Modern Flat Parapet Terrace vs Classic Pitched Kiremit Roof + Solar Heater + Satellite Dish!
 if(kind===2){
  box(x,h+.18,z,w+.45,.36,d+.45,0x495661,yaw)
  box(x,h+.72,z,w*.55,.72,d*.65,0x677582,yaw)
 }else if(modernFlat){
  // Modern Polatlı Residence / Glass Office Flat Parapet + Recessed Rooftop Penthouse Cap!
  box(x,h+.32,z,w+.5,.64,d+.5,style===6?0x243444:0x323a45,yaw)
  box(x,h+.72,z,w+.58,.14,d+.58,0xe8ecf0,yaw)
  if(floors>=4)box(x,h+1.35,z,w*.48,1.25,d*.48,style===6?0x344a5e:0xdce2e8,yaw)
  // Rooftop Solar Heater on modern residential blocks
  if(style!==6&&idx%2===0){
   const su=-w*.2,sv=d*.14,sy=h+.95
   placeLocal(x,z,ca,sa,su,sy,sv,1.45,.12,1.65,0x1d3d6e,yaw,.46,0,solarMat,false)
   const tx=x+su*ca+(sv-.55)*sa,tz=z-su*sa+(sv-.55)*ca
   staticMesh(cylGeo,tx,sy+.58,tz,.46,1.38,.46,0xe2e8ee,yaw,0,PI/2,chromeMat,false)
  }
 }else{
  const roofCol=[0xa8472b,0x943b25,0xb85636,0x7a3929,0x6b4536][hHash%5]
  box(x,h+.16,z,w+.86,.32,d+.86,0xdcd4c6,yaw)
  box(x,h+.35,z,w+.96,.1,d+.96,0x733a28,yaw)
  const roofH=kind===3?2.15:2.35
  staticMesh(roofGeo,x,h+.38+roofH*.5,z,w+.7,roofH,d+.7,roofCol,yaw)
  if(idx%2===0){
   placeLocal(x,z,ca,sa,w*.22,h+1.55,-d*.14,.58,1.35,.58,0xc5b29c,yaw)
   placeLocal(x,z,ca,sa,w*.22,h+2.26,-d*.14,.74,.14,.74,0x823d2a,yaw)
  }
  if(idx%3!==2){
   const su=-w*.2,sv=d*.16,sy=h+1.35
   placeLocal(x,z,ca,sa,su,sy,sv,1.45,.12,1.65,0x1d3d6e,yaw,.46,0,solarMat,false)
   const tx=x+su*ca+(sv-.55)*sa,tz=z-su*sa+(sv-.55)*ca
   staticMesh(cylGeo,tx,sy+.58,tz,.46,1.38,.46,0xe2e8ee,yaw,0,PI/2,chromeMat,false)
  }
  if(idx%2===1){
   const dx=x+(w*.32)*ca+(d*.28)*sa,dz=z-(w*.32)*sa+(d*.28)*ca
   staticMesh(dishGeo,dx,h+.95,dz,.78,.78,.78,0xf2f4f7,yaw+.5,.72,0,chromeMat,false)
  }
 }

 // 3. Varied 3D Turkish Balconies (skip on curtain-wall glass offices!)
 if(kind!==2&&style!==6&&floors>=2){
  const bW=Math.min(w*(modernFlat?.42:.34),modernFlat?4.1:3.3)
  const railCol=modernFlat?0x222830:[0x3a434d,0x4d3c32,0x374c54,0x573b32][hHash%4]
  const balOff=d/2+.55
  const bays=w>9.5?[-1,1]:[0]
  for(let fl=1;fl<floors;fl++){
   const by=fl*flH
   for(const s of bays){
    const u=s*w*.26
    const deckY=by+(fl===1&&kind===1?.26:.09)
    placeLocal(x,z,ca,sa,u,deckY,balOff,bW,.18,1.12,modernFlat?0x353d47:0xeee7da,yaw)
    placeLocal(x,z,ca,sa,u,deckY+.46,balOff+.48,bW-.12,.72,.06,0x50768a,yaw,0,0,balGlassMat,false)
    placeLocal(x,z,ca,sa,u,deckY+.86,balOff+.48,bW+.04,.07,.1,railCol,yaw)
    for(const es of [-1,1])placeLocal(x,z,ca,sa,u+es*(bW/2-.04),deckY+.46,balOff,.08,.8,1.08,railCol,yaw)
    placeLocal(x,z,ca,sa,u,by+1.22,d/2+.02,bW*.58,2.1,.1,0x273f52,yaw,0,0,glassMat,false)
    if((fl+idx+(s>0?1:0))%3===0){
     placeLocal(x,z,ca,sa,u+bW*.34,by+1.78,d/2+.22,.72,.48,.28,0xeae6de,yaw)
     placeLocal(x,z,ca,sa,u+bW*.34,by+1.78,d/2+.37,.32,.32,.04,0x2a313a,yaw)
    }
    if((fl+idx)%2===0){
     placeLocal(x,z,ca,sa,u,deckY+.93,balOff+.48,.85,.18,.22,0xaa4d32,yaw)
     placeLocal(x,z,ca,sa,u,deckY+1.07,balOff+.48,.78,.2,.24,0x3f7a38,yaw)
    }
   }
  }
 }

 // 4. Ground-Floor Architectural Detail (Turkish Dükkân / Apartment Entryway / Sanayi / Müstakil Veranda)
 if(kind===1){
  const realShop=shopIdx>=0&&OSM_SHOPS[shopIdx]?OSM_SHOPS[shopIdx]:null
  const fb=SHOP_FALLBACK[hHash%SHOP_FALLBACK.length]
  const shopName=realShop?realShop[2]:fb[0]
  const shopCat=realShop?realShop[3]:fb[2]
  const signBg=realShop?(CAT_BG[shopCat]||'#1f4059'):fb[1]
  const accent=shopCat==='ecz'?0xc91e2b:shopName.includes('BİM')?0xc91f28:shopName.includes('YUNUS')?0x0d4f94:shopName.includes('MİGROS')?0xd15c19:AWNING_COLS[hHash%AWNING_COLS.length]

  placeLocal(x,z,ca,sa,0,1.48,d/2+.03,w-.75,2.68,.12,0xffe4b5,yaw,0,0,shopGlowMat,false)
  placeLocal(x,z,ca,sa,0,1.48,d/2+.11,w-.78,2.64,.06,0x2b4559,yaw,0,0,balGlassMat,false)
  const cols=Math.max(2,Math.round(w/2.6))
  for(let k=0;k<=cols;k++){
   const u=-w/2+.38+(w-.76)*(k/cols)
   placeLocal(x,z,ca,sa,u,1.48,d/2+.14,.1,2.78,.14,0x232b36,yaw)
  }
  placeLocal(x,z,ca,sa,0,.22,d/2+.22,w-.5,.44,.38,0x494e56,yaw)
  placeLocal(x,z,ca,sa,0,2.88,d/2+.22,w+.22,.64,.36,accent,yaw)
  placeLocal(x,z,ca,sa,0,2.34,d/2+.72,w-.5,.1,1.16,accent,yaw,.28,0,awningMat,false)
  for(const s of [-1,1])placeLocal(x,z,ca,sa,s*(w/2-.55),2.12,d/2+.5,.06,.06,.9,0x2a313a,yaw,.35)
  if(shopCat==='ecz')placeLocal(x,z,ca,sa,w/2-.2,2.95,d/2+.62,.14,.74,.74,0xff2836,yaw,0,0,neonRedMat,false)
  if(shopCat==='mkt'){
   placeLocal(x,z,ca,sa,-w*.32,.92,d/2+.58,.75,1.65,.62,0xda3228,yaw)
   placeLocal(x,z,ca,sa,-w*.32,1.02,d/2+.9,.62,1.05,.05,0xeef6ff,yaw,0,0,shopGlowMat,false)
  }else if(shopCat==='food'&&idx%2===0){
   for(const s of [-1,1]){
    placeLocal(x,z,ca,sa,s*w*.24,.42,d/2+1.25,.82,.08,.82,0x9e6338,yaw)
    placeLocal(x,z,ca,sa,s*w*.24,.21,d/2+1.25,.1,.42,.1,0x2a313a,yaw)
   }
  }
  if((realShop||idx%2===0)&&labelCount<(isMobile?72:360)){
   labelCount++
   const sx=x+sa*(d/2+.42),sz=z+ca*(d/2+.42)
   label(shopName,sx,2.88,sz,Math.min(7.6,w*.84),.58,signBg,'#fff8e6',yaw,102)
  }
 }else if(kind===2){
  placeLocal(x,z,ca,sa,0,1.65,d/2+.08,w*.68,3.1,.14,0x495561,yaw)
  for(let r=0;r<6;r++)placeLocal(x,z,ca,sa,0,.45+r*.46,d/2+.16,w*.66,.06,.05,0x273038,yaw)
  placeLocal(x,z,ca,sa,0,flH+.35,d/2+.2,w+.1,.65,.3,0xd47126,yaw)
 }else if(kind===3){
  placeLocal(x,z,ca,sa,0,.22,d/2+.85,w*.88,.44,1.75,0xc9bfb0,yaw)
  placeLocal(x,z,ca,sa,0,2.85,d/2+.85,w*.9,.14,1.8,0x854328,yaw,.14)
  for(const s of [-1,1])placeLocal(x,z,ca,sa,s*w*.38,1.52,d/2+1.58,.14,2.55,.14,0x6e472f,yaw)
  placeLocal(x,z,ca,sa,0,1.25,d/2+.05,1.25,2.25,.12,0x5e3824,yaw)
 }else if(kind===4){
  // Commercial plaza double-height glass lobby entrance
  placeLocal(x,z,ca,sa,0,2.0,d/2+.25,w*.5,3.8,.45,0x1d2833,yaw)
  placeLocal(x,z,ca,sa,0,1.8,d/2+.5,w*.42,3.4,.08,0x7aa4bc,yaw,0,0,glassMat,false)
 }else{
  placeLocal(x,z,ca,sa,0,2.78,d/2+.62,2.8,.16,1.25,trimCol,yaw)
  placeLocal(x,z,ca,sa,0,1.3,d/2+.06,1.65,2.45,.12,0x26323d,yaw)
  placeLocal(x,z,ca,sa,0,1.38,d/2+.13,1.2,1.95,.04,0x5a7e94,yaw,0,0,glassMat,false)
  placeLocal(x,z,ca,sa,0,.18,d/2+.55,2.4,.36,1.1,0xdad3c6,yaw)
 }
}

function courtyardGarden(cx,cz,w,d,i){
 box(cx,.03,cz,w,.06,d,0x4c7837)
 const wallCol=0xcfc6b6
 box(cx,.42,cz-d/2,w,.78,.22,wallCol);box(cx,.42,cz+d/2,w,.78,.22,wallCol)
 box(cx-w/2,.42,cz,.22,.78,d,wallCol);box(cx+w/2,.42,cz,.22,.78,d,wallCol)
 box(cx,.95,cz-d/2,w,.07,.07,0x28313a);box(cx,.95,cz+d/2,w,.07,.07,0x28313a)
 for(let s=-1;s<=1;s+=2){
  sphere(cx+s*(w*.28),.62,cz+d*.25,1.8,1.1,1.6,0x3c6b32)
  sphere(cx-s*(w*.28),.62,cz-d*.25,1.6,1.0,1.6,0x4b7d39)
 }
 if(i%2===0)tree(cx,cz,.82+rand()*.3,i%4===0)
 if(i%3===0)bench(cx,cz+d*.28)
}

// =================================================================================================
// 1:1 REAL GOOGLE STREET VIEW REPLICA — BMK YAŞAM SİTESİ (95-101 Ulubatlı Hasan Cd. x 2 Elçibey Cd., ŞEHİTLİK MAH.)
// Exact White + Peach-Orange + Cool-Grey + Bright Blue Cam Balkon 9-Story Towers,
// Dark-Charcoal Ground Plinth w/ GIANT YUNUS MARKET + ŞERİFE BACI + GORDİON KURUYEMİŞ + RED ECZANE,
// Iconic Corner Yunus Pylon Totem, Gordion/Şerife Bacı Pylons, Asymmetric Anthracite-White Elçibey Gate & BİM across Elçibey Cd.!
// =================================================================================================
// Reflective Bright Sky-Blue Turkish Cam Balkon texture with crisp white aluminum mullions (exact Google Street View!)
const bmkCamTex=canvas(256,128,(c,w,h)=>{
 const gr=c.createLinearGradient(0,0,0,h)
 gr.addColorStop(0,'#4f9be0');gr.addColorStop(.45,'#2e74bf');gr.addColorStop(1,'#1e4f8c')
 c.fillStyle=gr;c.fillRect(0,0,w,h)
 c.fillStyle='rgba(235,248,255,0.28)'
 c.beginPath();c.moveTo(16,0);c.lineTo(82,0);c.lineTo(36,h);c.lineTo(0,h);c.fill()
 c.beginPath();c.moveTo(154,0);c.lineTo(205,0);c.lineTo(162,h);c.lineTo(118,h);c.fill()
 c.fillStyle='#eef3f8'
 for(let x=0;x<=w;x+=42)c.fillRect(x,0,4,h)
 c.fillRect(0,0,w,5);c.fillRect(0,h-6,w,6);c.fillRect(0,Math.floor(h*.56),w,4)
})
const bmkGlassMat=new T.MeshStandardMaterial({map:bmkCamTex,roughness:.12,metalness:.32,envMapIntensity:1.35})

function bmkTower(cx,cz,w,d,floors=8,hasBase=false){
 const h=floors*3.05,baseY=4.4
 building(cx,cz,w,d,baseY+h)
 const crisp=0xf4f6f9,peach=0xe38a62,grey=0x737b86
 if(hasBase){
  box(cx,2.2,cz,w-.3,4.4,d-.3,0x3c434e)
  staticMesh(cubeGeo,cx-w/2+.12,1.65,cz,.12,3.1,4.2,0xfff2db,0,0,0,shopGlowMat,false)
  staticMesh(cubeGeo,cx-w/2+.06,1.65,cz,.06,3.05,4.1,0x27455c,0,0,0,balGlassMat,false)
 }
 // Main crisp white tower core + signature vertical Peach-Orange & Cool-Grey cladding piers (matching Street View!)
 box(cx,baseY+h/2,cz,w,h,d,crisp)
 for(const u of [-w*.44,w*.44])box(cx+u,baseY+h/2,cz,w*.12,h+.1,d+.22,peach)
 for(const u of [-w*.12,w*.12])box(cx+u,baseY+h/2,cz,w*.14,h+.1,d+.2,grey)
 // Continuous corner-wrapping bright reflective BLUE Cam Balkon panels with white mullions on EVERY floor!
 for(let fl=0;fl<floors;fl++){
  const fy=baseY+fl*3.05
  box(cx,fy+.1,cz,w+.42,.22,d+.42,crisp)
  for(const s of [-1,1]){
   staticMesh(cubeGeo,cx+s*w*.28,fy+1.52,cz+d/2+.16,w*.34,2.38,.12,0xffffff,0,0,0,bmkGlassMat,false)
   staticMesh(cubeGeo,cx+s*w*.28,fy+1.52,cz-d/2-.16,w*.34,2.38,.12,0xffffff,0,0,0,bmkGlassMat,false)
   staticMesh(cubeGeo,cx+s*w*.06,fy+1.52,cz+d/2+.12,w*.09,2.1,.08,0xffffff,0,0,0,bmkGlassMat,false)
   staticMesh(cubeGeo,cx+s*(w/2+.14),fy+1.52,cz,0.12,2.35,d*.58,0xffffff,0,0,0,bmkGlassMat,false)
  }
 }
 box(cx,baseY+h+.25,cz,w+.8,.5,d+.8,crisp)
 box(cx,baseY+h+.58,cz,w+.9,.18,d+.9,grey)
}

function buildBmkYasam(){
 const bx=LANDMARKS.bmk_yasam.x,bz=LANDMARKS.bmk_yasam.z
 // Wide tiled stone forecourt & parking apron along Ulubatlı Hasan Cd. (matching Street View Photos 1 & 2!)
 floor(bx,bz+3,56,48,3,.022)
 floor(bx+10,bz-10,24,18,2,.026)
 const anth=0x343a44,crisp=0xf3f5f8,wood=0x8e5936

 // 1. Continuous Dark-Charcoal Composite Ground-Floor Commercial Plinth along 95-101 Ulubatlı Hasan Cd.
 const pz=bz+9,pw=48,pd=14,fz=pz+pd/2
 building(bx,pz,pw,pd,4.4)
 box(bx,2.2,pz,pw,4.4,pd,anth)
 box(bx,4.45,pz,pw+.5,.2,pd+.5,0x49505c)
 // West side Yunus glass side-entrance facing Elçibey Cd. (exact Photo 3 right side!)
 staticMesh(cubeGeo,bx-pw/2-.08,1.55,pz+1.5,.12,2.9,6.8,0xfff2dc,0,0,0,shopGlowMat,false)
 staticMesh(cubeGeo,bx-pw/2-.15,1.55,pz+1.5,.06,2.85,6.7,0x27455c,0,0,0,balGlassMat,false)
 box(bx-pw/2-.22,3.15,pz+1.5,.35,.22,7.4,0x586270)

 // 1A. GIANT YUNUS MARKETLER ZİNCİRİ (West bay — Photo 2: 101 Ulubatlı Hasan Cd.!)
 const yx=bx-13.5
 const yunusTex=canvas(1024,256,c=>{
  c.fillStyle='#343b45';c.fillRect(0,0,1024,256)
  c.fillStyle='#2a6ed9';c.beginPath();c.ellipse(190,122,68,36,-.38,0,PI*2);c.fill()
  c.fillStyle='#ffffff';c.beginPath();c.ellipse(195,134,42,14,-.35,0,PI*2);c.fill()
  c.fillStyle='#f07433';c.font='900 162px Segoe UI';c.textBaseline='middle';c.fillText('yunus',278,108)
  c.fillStyle='#eef3f8';c.font='700 42px Segoe UI';c.fillText('m a r k e t l e r   z i n c i r i',294,196)
 })
 const ySign=new T.Mesh(new T.PlaneGeometry(17.5,2.2),new T.MeshBasicMaterial({map:yunusTex}))
 ySign.position.set(yx+1.2,3.15,fz+.14);scene.add(ySign)
 staticMesh(cubeGeo,yx-6.6,1.45,fz+.08,5.4,2.8,.12,0xfff0d4,0,0,0,shopGlowMat,false)
 staticMesh(cubeGeo,yx-6.6,1.45,fz+.16,5.4,2.8,.05,0x27455c,0,0,0,balGlassMat,false)
 label('ONLINE MARKETİN KAPINDA',yx+4.2,1.15,fz+.12,6.2,1.65,'#f4f6f8','#1d2733',0,66)
 label('en iyisi',yx-1.2,1.15,fz+.12,3.4,1.65,'#2e3540','#ffd266',0,96)

 // 1B. ŞERİFE BACI UNLU MAMULLER + GORDİON KURUYEMİŞ + BRIGHT RED ECZANE (East bay — Photo 1: 95 Ulubatlı Hasan Cd.!)
 const eastShops=[
  {x:bx+1.6, w:8.4, title:'ŞERİFE BACI UNLU MAMULLER', bg:'#29231d', fg:'#ffd257', bar:0xd99b26},
  {x:bx+9.6, w:6.8, title:'GORDİON KURUYEMİŞ',         bg:'#262c34', fg:'#ffffff', bar:0x3f4752},
  {x:bx+18.4,w:10.4,title:'E C Z A N E',               bg:'#e02424', fg:'#ffffff', bar:0xe02424, ecz:true}
 ]
 for(const s of eastShops){
  staticMesh(cubeGeo,s.x,1.5,fz+.04,s.w-.5,2.9,.12,0xfff2db,0,0,0,shopGlowMat,false)
  staticMesh(cubeGeo,s.x,1.5,fz+.13,s.w-.55,2.85,.06,0x2c4a60,0,0,0,balGlassMat,false)
  for(let k=-1;k<=1;k++)box(s.x+k*(s.w*.34),1.5,fz+.16,.11,2.95,.14,anth)
  box(s.x,3.55,fz+.2,s.w,.95,.34,s.bar)
  label(s.title,s.x,3.55,fz+.39,s.w-.35,.8,s.bg,s.fg,0,s.ecz?118:72)
  if(s.ecz){
   box(s.x+s.w/2-.35,1.8,fz+.26,.65,3.5,.28,0xe02424)
   staticMesh(cubeGeo,s.x+s.w/2+.12,3.55,fz+.75,.14,.8,.8,0xff2836,0,0,0,neonRedMat,false)
  }
 }

 // 2. ICONIC FREESTANDING PYLON TOTEMS ALONG ULUBATLI HASAN CD. (Exact Photos 1 & 2 — Yunus 100% unobstructed!)
 // Huge Black/Orange YUNUS corner totem at Ulubatlı Hasan x Elçibey corner (pillar cleanly UNDER sign box!)
 box(bx-24.2,2.38,fz+9.4,.95,4.76,.95,anth);block(bx-24.2,fz+9.4,1.1,1.1,6.4)
 box(bx-24.2,5.6,fz+9.4,6.4,1.8,.58,0x1c2128)
 label('yunus',bx-24.2,5.65,fz+9.72,6.0,1.55,'#1c2128','#f07433',0,128)
 label('yunus',bx-24.2,5.65,fz+9.08,6.0,1.55,'#1c2128','#f07433',PI,128)
 // Tan ŞERİFE BACI pylon & tall black GORDİON totem cleanly on the east-center curb!
 box(bx+1.4,1.75,fz+9.6,1.25,3.5,.32,0x8c6442);block(bx+1.4,fz+9.6,1.4,.5,3.5)
 label('ŞERİFE BACI',bx+1.4,2.55,fz+9.78,1.15,.85,'#6b472a','#ffe4a3',0,50)
 box(bx+5.4,2.55,fz+9.6,.56,5.1,.56,0x1d2128);block(bx+5.4,fz+9.6,.7,.7,5.1)
 label('GORDİON',bx+5.4,3.85,fz+9.9,.52,2.0,'#1d2128','#f4f6f8',0,44)

 // 3. FOUR MATCHING 8-STORY BMK YAŞAM TOWERS (2 front above Yunus/Eczane + 2 rear grounded w/ residential lobbies!)
 bmkTower(bx-11.5,pz-.5,20.5,12.8,8,false)
 bmkTower(bx+12.2,pz-.5,20.5,12.8,8,false)
 bmkTower(bx-9.5,bz-13.5,18.5,12.2,8,true)
 bmkTower(bx+13.5,bz-13.5,18.5,12.2,8,true)

 // 4. EXACT ASYMMETRIC ANTHRACITE-WHITE 'BMK YAŞAM SİTESİ' ENTRANCE GATE ON 2 ELÇİBEY CD. (Photo 4!)
 const gx=bx-25.8,gz=bz-7.5
 box(gx,2.2,gz-4.6,.7,4.4,.95,anth);box(gx,2.2,gz+4.6,.7,4.4,1.35,anth)
 box(gx-.06,2.0,gz+4.6,.8,3.6,.75,wood) // Iconic horizontal wooden slats on right gate pillar!
 box(gx,4.45,gz,.8,1.05,10.8,crisp)
 label('BMK YAŞAM SİTESİ',gx-.45,4.45,gz,9.2,.82,'#f4f6f9','#232933',-PI/2,92)
 // White GÜVENLİK security cabin right inside the gate + black iron site perimeter fence!
 box(gx+3.6,1.35,gz+3.2,2.4,2.7,2.4,crisp);box(gx+3.6,2.65,gz+3.2,2.8,.25,2.8,anth)
 label('GÜVENLİK',gx+2.36,2.35,gz+3.2,2.1,.4,'#232933','#ffffff',-PI/2,92)
 for(const dz of [-12,11])box(gx,.85,gz+dz,.22,1.7,7.5,0x252c35)
 // Site trees & lush green hedge wall on East side (matching Photo 1 right!)
 for(const tz of [-10,0,10])tree(bx+26,bz+tz,.95,tz===0)
}

// 1:1 REAL GOOGLE STREET VIEW REPLICA — 80 ULUBATLI HASAN CD. (3-Story Modern White/Beige Building w/ Corner RED BİM Sign across Elçibey Cd. — Photo 3!)
function buildSehitlikBim(){
 const x=LANDMARKS.sehitlik_bim.x,z=LANDMARKS.sehitlik_bim.z
 floor(x,z+1.5,22,17,3,.022)
 const w=19,d=11,h=10.2
 building(x,z-1.5,w,d,h)
 // Crisp 3-story white/cream exterior + terracotta-orange horizontal trim band + dark-grey/brick ground floor!
 box(x,h/2,z-1.5,w,h,d,0xf2ede3)
 box(x,1.7,z-1.5,w+.25,3.4,d+.25,0x55595e)
 box(x,1.45,z+4.15,w*.68,1.9,.18,0xb84a2e)
 box(x,3.55,z-1.5,w+.55,.32,d+.55,0xc96236)
 // Wide panoramic reflective blue-glass corner balconies on floors 2 & 3 (exact Photo 3!)
 for(const fy of [5.2,8.4]){
  staticMesh(cubeGeo,x+4.2,fy,z+4.1,8.8,2.3,.12,0xffffff,0,0,0,bmkGlassMat,false)
  staticMesh(cubeGeo,x-4.8,fy,z+4.1,6.8,2.3,.12,0xffffff,0,0,0,bmkGlassMat,false)
  box(x,fy-1.15,z+4.35,w+.2,.18,.6,0xece6da)
 }
 box(x,h+.22,z-1.5,w+.6,.44,d+.6,0xd8d2c6)
 // Iconic protruding RED BİM corner sign facing Ulubatlı Hasan & Elçibey junction!
 box(x+w/2+.6,3.4,z+4.1,2.8,1.45,.42,0xd91e26)
 label('B İ M',x+w/2+.6,3.4,z+4.34,2.5,1.2,'#d91e26','#ffffff',0,124)
 label('B İ M',x+w/2+2.02,3.4,z+4.1,1.2,1.2,'#d91e26','#ffffff',PI/2,96)
 tree(x-8.5,z+6.5,.85)
}

// Bespoke Polatlı Şifa Tıp Merkezi (Şehitlik Mah.) w/ ACİL Canopy & Medical Cross!
function buildSifaTip(){
 const sx=LANDMARKS.sifa.x,sz=LANDMARKS.sifa.z
 building(sx,sz-6,24,14,12.5)
 box(sx,6.25,sz-6,24,12.5,14,0xf0f4f8)
 box(sx,12.75,sz-6,24.8,.55,14.8,0x1d4f8a)
 for(const k of [-8,-4,0,4,8])for(let fl=1;fl<4;fl++)windowUnit(sx+k,1.8+fl*3.0,sz+1.02,2.4,1.75)
 staticMesh(cubeGeo,sx,1.65,sz+1.05,12,3.1,.12,0x85b8d4,0,0,0,glassMat,false)
 box(sx,3.55,sz+2.6,14,.55,3.4,0xc71e2b) // Red ACİL Ambulance Canopy!
 for(const p of [-6.2,6.2])post(sx+p,1.75,sz+4.0,.28,3.5,.28,0xf4f6f9)
 label('POLATLI ŞİFA TIP MERKEZİ',sx,11.1,sz+1.22,16.5,1.15,'#144a85','#ffffff',0,96)
 label('ACİL SERVİS  •  7/24',sx,3.56,sz+4.36,8.2,.68,'#c71e2b','#ffffff',0,104)
 // Glowing Red Medical Cross on roof!
 staticMesh(cubeGeo,sx+9.5,14.0,sz+1.1,1.6,.48,.22,0xff2836,0,0,0,neonRedMat,false)
 staticMesh(cubeGeo,sx+9.5,14.0,sz+1.1,.48,1.6,.22,0xff2836,0,0,0,neonRedMat,false)
}

// Bespoke M Migros Şehitlik Supermarket!
function buildMigrosSehitlik(){
 const mx=LANDMARKS.migros.x,mz=LANDMARKS.migros.z
 building(mx,mz-5,22,13,6.5)
 box(mx,3.25,mz-5,22,6.5,13,0xf6efe6)
 box(mx,5.8,mz-5,22.8,1.4,13.8,0xe66517) // Signature Bright Migros Orange Crown!
 staticMesh(cubeGeo,mx,1.7,mz+1.55,16,3.2,.12,0xfff0d4,0,0,0,shopGlowMat,false)
 staticMesh(cubeGeo,mx,1.7,mz+1.65,16,3.2,.06,0x2b485e,0,0,0,balGlassMat,false)
 label('M  M İ G R O S   •   ŞEHİTLİK',mx,5.8,mz+1.96,17.5,1.15,'#e66517','#ffffff',0,102)
 for(const s of [-7,7])tree(mx+s,mz+5.5,.9)
}

// =================================================================================================
// BESPOKE 1:1 REAL GOOGLE STREET VIEW — DUATEPE ANADOLU LİSESİ (1 Karamustafa Cd., Gazi Mah., Polatlı)
// Exact 4-Story U-Shaped Cream-Peach & Terracotta-Ribbed Campus + Glazed Forward Wing Corners + Steps/Canopy
// + Left Terracotta Security Booth w/ Kiremit Hip Roof + Open Black Iron Sliding Gate + Stone/Mesh Fence
// + Corner Red Corrugated Arched-Roof Sports Hall (Kapalı Spor Salonu) + Street Billboards & Dumpster!
// =================================================================================================
function school(){
 const ox=LANDMARKS.lise.x,cz=LANDMARKS.lise.z,fz=-224 // Front fence right along Karamustafa Cd.!
 const cream=0xf2d5be,terra=0xdc6b49,apricot=0xecaa88,roofTile=0xa54229,stone=0xc9c3b6,darkIron=0x1e242c
 // Warm pinkish-terracotta Tören Alanı brick courtyard + sidewalk apron!
 floor(ox,cz+2,44,44,3,.022)
 box(ox,.038,cz+11,36,.02,32,0xc58d81) // Signature rose-terracotta courtyard paving!

 // Helper: Build crisp 4-story cream-peach wing with vertical terracotta pilasters & white sash windows!
 function wingBlock(x,z,w,d,baysFront,baysSide,hollowCenter=false){
  const h=13.8,flH=3.35
  if(!hollowCenter){building(x,z,w,d,h);box(x,h/2,z,w,h,d,cream)}
  else{
   // Hollow center classroom bay for interactive 11/A enterable mission!
   const sw=(w-8)/2
   building(x-(4+sw/2),z,sw,d,h);box(x-(4+sw/2),h/2,z,sw,h,d,cream)
   building(x+(4+sw/2),z,sw,d,h);box(x+(4+sw/2),h/2,z,sw,h,d,cream)
   box(x,9.1,z,8.2,9.8,d,cream)
   box(x,h/2,z-d/2+.3,8.4,h,.6,cream)
  }
  // Horizontal floor bands + terracotta cornice
  for(let fl=0;fl<=4;fl++)box(x,fl===4?h-.22:(fl*flH+.2),z,w+.28,.24,d+.28,fl===4?terra:apricot)
  // Front vertical terracotta pilasters & windows across all 4 stories
  for(let i=0;i<=baysFront;i++){
   const px=x-w/2+i*(w/baysFront)
   box(px,h/2,z+d/2+.05,.46,h,.18,terra)
   box(px,h/2,z-d/2-.05,.46,h,.18,terra)
   if(i<baysFront){
    const wx=px+(w/baysFront)/2
    for(let fl=0;fl<4;fl++){
     if(hollowCenter&&fl===0&&Math.abs(wx-x)<4.2)continue
     windowUnit(wx,1.85+fl*flH,z+d/2+.02,1.65,1.72)
    }
   }
  }
  // Side pilasters & windows
  if(baysSide>0){
   for(let s of [-1,1])for(let j=0;j<=baysSide;j++){
    const pz=z-d/2+j*(d/baysSide)
    box(x+s*(w/2+.05),h/2,pz,.18,h,.46,terra)
   }
  }
  // Terracotta hipped roof + parapet cap
  box(x,h+.18,z,w+.7,.36,d+.7,stone)
  staticMesh(roofGeo,x,h+1.45,z,w+.4,2.2,d+.4,roofTile)
 }

 // 1. Main 4-Story Center Wing + Interactive 11/A Classroom Interior + Front Entrance Stairs & Canopy!
 wingBlock(ox,cz-12,24,11,7,2,true)
 // Twin thin lightning masts on rooftop (visible in Photo 5!)
 for(const lx of [-10,8])post(ox+lx,18.2,cz-12,.06,4.2,.06,0x8b95a0)

 // Grand Entrance Concrete Steps (7 wide steps), Triple Dark Doors & 'ANKARA POLATLI DUATEPE ANADOLU LİSESİ' Canopy!
 const entZ=cz-6.4
 for(let st=0;st<5;st++)box(ox,.18+st*.28,entZ+2.4-st*.45,10.5,.3,.55,stone)
 box(ox,1.55,entZ-.05,8.4,3.1,.22,darkIron)
 staticMesh(cubeGeo,ox,1.55,entZ+.05,7.4,2.8,.08,0x274054,0,0,0,glassMat,false)
 box(ox,3.42,entZ+1.35,10.6,.56,2.9,terra)
 box(ox,3.14,entZ+1.35,10.4,.12,2.85,cream)
 for(const sx of [-4.6,-2.1,2.1,4.6])wall(ox+sx,1.72,entZ+2.5,.38,3.4,.38,terra)
 label('ANKARA - POLATLI  •  DUATEPE ANADOLU LİSESİ',ox,3.48,entZ+2.85,8.2,.68,'#fff9f0','#1e2630',0,56)

 // Openable Walk-in 11/A Classroom (matching mission #2 exactly!)
 const clZ=cz-12
 wall(ox,1.8,clZ-5.3,8,3.6,.3,cream);floor(ox,clZ,8,10.6,1,.035);box(ox,1.88,clZ-5.05,6,2.45,.16,0xf2e1c2)
 const board=canvas(1152,394,(c,w,h)=>{
  c.fillStyle='#234943';c.fillRect(0,0,w,h);c.fillStyle='#fffde5';c.font='bold 42px Segoe Print';c.fillText('11 / A',49,69)
  c.fillStyle='#ffdb71';c.font='bold 54px Segoe Print';c.fillText('Polatlı’nın Hafızası',331,127)
  c.font='36px Segoe Print';c.fillStyle='#e3f1db';c.fillText('Okul gazetesi   /   Yerel tarih projesi',258,223);c.fillText('1. Fotoğraf      2. Röportaj      3. Sunum',196,299)
 })
 const chalk=new T.Mesh(new T.PlaneGeometry(5.76,2.24),new T.MeshBasicMaterial({map:board}));chalk.position.set(ox,1.88,clZ-4.9);scene.add(chalk)
 for(let dz of [-2.8,-.6,1.6])for(let dx of [-2.3,2.3]){wall(ox+dx,.79,clZ+dz,2.2,.09,.78,0xc4935e);box(ox+dx,.5,clZ+dz+.62,1.9,.12,.5,0xae754a)}

 // 2. Left & Right Inner Recessed Staircase Towers (narrow vertical terracotta ribs + slit windows!)
 for(const s of [-1,1]){
  const sx=ox+s*13.2,sz=cz-9.2
  building(sx,sz,4.2,8,14.1);box(sx,7.05,sz,4.2,14.1,8,cream)
  for(const k of [-1.4,0,1.4])box(sx+k,7.05,sz+4.06,.45,14.1,.18,terra)
  for(const fl of [0,1,2,3])for(const k of [-.7,.7])staticMesh(cubeGeo,sx+k,1.9+fl*3.35,sz+4.02,.52,2.2,.08,0x365266,0,0,0,glassMat,false)
 }

 // 3. Left & Right Projecting U-Wings with Iconic 3-Story Glazed Corner Sun-Bays (Photos 3 & 5!)
 for(const s of [-1,1]){
  const wx=ox+s*17.6,wz=cz-3.4
  wingBlock(wx,wz,7.2,13.5,2,4,false)
  // Signature 3-story white-framed multi-pane glass corner sunroom facing street & courtyard (floors 2, 3, 4)!
  const gz=wz+6.82
  for(const fl of [1,2,3]){
   const gy=1.85+fl*3.35
   staticMesh(cubeGeo,wx-s*.9,gy,gz,5.1,2.25,.14,0x355872,0,0,0,glassMat,false)
   for(const m of [-2.4,-1.2,0,1.2,2.4])box(wx-s*.9+m,gy,gz+.09,.08,2.25,.08,white)
   box(wx-s*.9,gy+.1,gz+.09,5.2,.08,.08,white)
  }
 }

 // 4. RED CORRUGATED BARREL-ROOF SPORTS HALL (KAPALI SPOR SALONU) AT SE CORNER (Photos 1 & 2 — cleanly inside campus!)
 const gx=ox+17.2,gz=cz+3.2
 building(gx,gz,10.4,12.5,6.8)
 box(gx,2.7,gz,10.4,5.4,12.5,0xbc2b28)
 for(let rz=-5.6;rz<=5.6;rz+=1.4)box(gx+5.28,2.7,gz+rz,.14,5.3,.14,0x931f1d)
 for(let rx=-4.5;rx<=4.5;rx+=1.25)box(gx+rx,2.7,gz+6.32,.14,5.3,.14,0x931f1d)
 const archGeo=new T.CylinderGeometry(5.35,5.35,12.7,20,1,false,0,PI)
 archGeo.rotateZ(PI/2);archGeo.rotateY(PI/2)
 const archMat=new T.MeshStandardMaterial({color:0xe0ddd3,roughness:.65,metalness:.18})
 const arch=new T.Mesh(archGeo,archMat);arch.scale.set(1,.42,1);arch.position.set(gx,5.35,gz);arch.castShadow=true;arch.receiveShadow=true;scene.add(arch)
 box(gx,5.35,gz+6.26,10.5,.35,.22,0x8d201e)

 // 5. FRONT SCHOOLYARD COURTYARD: Iconic Terracotta Güvenlik Kulübesi w/ Kiremit Hip Roof + Atatürk Büstü + 2 Flagpoles!
 // Güvenlik / Nöbetçi Kulübesi just inside the left gate (Photo 5!)
 const bx=ox-6.6,bz=fz-4.4
 building(bx,bz,3.3,3.3,3.6);box(bx,1.35,bz,3.3,2.7,3.3,terra);box(bx,.15,bz,3.5,.3,3.5,stone)
 box(bx,2.75,bz,3.9,.22,3.9,0xbfbdb6)
 staticMesh(roofGeo,bx,3.62,bz,3.9,1.55,3.9,roofTile)
 // Guard booth white-framed windows
 staticMesh(cubeGeo,bx,1.55,bz+1.68,1.55,1.05,.08,0x344c5e,0,0,0,glassMat,false)
 box(bx,1.55,bz+1.73,1.65,1.12,.06,white);staticMesh(cubeGeo,bx+1.68,1.55,bz,.08,1.05,1.55,0x344c5e,0,0,0,glassMat,false)

 // Atatürk Büstü + Two Tall Flagpoles (Türk Bayrağı + Okul Flaması) in front of Main Stairs!
 box(ox-4,.8,cz+6,1.5,1.6,1.5,stone);box(ox-4,1.75,cz+6,.95,.25,.95,0x59534c)
 sphere(ox-4,2.22,cz+6,.54,.68,.54,0x735b3a);block(ox-4,cz+6,1.6,1.6,2.5)
 banner(ox-2.2,11.2,cz+4.2) // Waving Red Türk Bayrağı!
 post(ox-6.2,5.6,cz+4.2,.08,11.2,.08,0xe8ecf0);box(ox-5.2,10.2,cz+4.2,2.0,1.25,.05,0x1f4b82) // School/MEB banner!

 // Courtyard Basketball Hoop & Green/White Court on West Wing Yard!
 const kx=ox-11.5,kz=cz+9
 box(kx,.045,kz,10.5,.02,8.5,0x496d5c)
 post(kx-4.8,1.65,kz,.14,3.3,.14,0x33454a);box(kx-4.35,3.1,kz,.1,1.05,1.55,white);box(kx-3.9,2.8,kz,.5,.06,.5,0xf26422)

 // 6. PERIMETER STONE RETAINING WALL + BLACK IRON RAILINGS + HIGH GREEN MESH FENCE + OPEN SLIDING GATE (z = fz = -224!)
 // Center sliding gate opening stays CLEANLY OPEN (x = ox - 3.2 .. ox + 3.2) so Havva/players/release test walk straight in!
 for(const [x1,x2] of [[ox-21,ox-3.6],[ox+3.6,ox+12.8]]){
  const cx=(x1+x2)/2,w=x2-x1
  wall(cx,.44,fz,w,.88,.34,stone) // Concrete/stone curb wall
  box(cx,1.3,fz,w,.08,.08,darkIron);box(cx,2.05,fz,w,.06,.06,0x1e4d2b)
  for(let px=x1;px<=x2;px+=1.4)box(px,1.45,fz,.06,1.2,.06,darkIron)
  for(let px=x1;px<=x2;px+=4.2)box(px,2.1,fz,.09,3.3,.09,0x1f522e)
 }
 // Diagonal SE Sports Hall corner fence hugging Karamustafa x İntepe junction cleanly!
 wall(ox+18.2,.44,fz-5.8,14.8,.88,.34,stone,-.65)
 box(ox+18.2,1.45,fz-5.8,14.8,1.1,.1,darkIron,-.65)
 // Side perimeter stone/iron fences (West & East edges)
 wall(ox-21,.44,cz+2,.34,.88,50,stone);wall(ox-21,1.45,cz+2,.12,1.2,50,darkIron)
 wall(ox+23.4,.44,cz-5,.34,.88,36,stone);wall(ox+23.4,1.45,cz-5,.12,1.2,36,darkIron)
 // Open sliding black wrought-iron picket gate leaf + angled concrete wing walls (1:1 Photo 5 transparent bars!)
 wall(ox-4.2,.52,fz-1.4,.35,1.04,2.8,stone);wall(ox+4.2,.52,fz-1.4,.35,1.04,2.8,stone)
 box(ox-6.6,.42,fz+.35,5.8,.1,.08,darkIron);box(ox-6.6,1.65,fz+.35,5.8,.08,.08,darkIron)
 for(let gx2=ox-9.4;gx2<=ox-3.8;gx2+=.42)box(gx2,1.04,fz+.35,.04,1.22,.04,darkIron)

 // 7. Sidewalk Municipal Info Billboards + Steel Dumpster outside Sports Hall Corner (Photo 1 foreground!)
 box(ox+15.2,1.45,fz-1.8,3.0,1.85,.16,0x27303a,-.58);label('POLATLI BELEDİYESİ',ox+15.15,1.45,fz-1.72,2.75,1.6,'#eae3d4','#263544',-.58,62)
 box(ox+18.5,1.45,fz-4.1,3.0,1.85,.16,0x27303a,-.58);label('GAZİ MAH. DUYURU',ox+18.45,1.45,fz-4.02,2.75,1.6,'#e2dac9','#263544',-.58,62)
 box(ox+16.6,.62,fz-.2,1.4,1.15,1.0,0x8c96a0,-.58)
 box(ox+16.6,1.22,fz-.2,1.45,.14,1.05,0x525b64,-.58)

 // 8. Dense Mature Schoolyard Pine/Conifer & Deciduous Trees + Courtyard Park Benches (Photos 2, 3, 4, 5!)
 for(const [tx,tz,pine] of [
  [ox-18,fz-4,true],[ox-14,fz-4.5,true],[ox-10,fz-4.2,true],[ox+8,fz-3.5,true],[ox+10.5,fz-5.5,false],
  [ox-19,cz-2,true],[ox-19,cz+6,false],[ox+21,cz-8,false]
 ])tree(tx,tz,1.05+rand()*.22,pine)
 for(const [bx2,bz2] of [[ox-15,fz-5.8],[ox-11.5,fz-5.8],[ox+6.5,fz-5.4],[ox+9.5,fz-6.8]])bench(bx2,bz2)
}

function landmark(x,z,w,h,name,col,accent=0x163240){
 building(x,z-6,w,14,h)
 box(x,h/2,z-6,w,h,14,col)
 box(x,.45,z-6,w+.35,.9,14.35,0x736c63)
 box(x,h+.18,z-6,w+.9,.38,14.9,0xdfd7c8)
 staticMesh(roofGeo,x,h+1.5,z-6,w+.6,2.5,14.6,0x943f2a)
 for(const sx of [-1,1])box(x+sx*(w/2+.02),h/2,z+1,.45,h+.2,.45,0xf2eadc)
 for(let i=0;i<Math.floor(w/3);i++)for(let j=0;j<Math.floor(h/3)-1;j++)windowUnit(x-w/2+1.65+i*3,4.9+3*j,z+1,1.72,1.62)
 staticMesh(cubeGeo,x,1.55,z+1.02,w-.8,3.0,.18,0xffe4b8,0,0,0,shopGlowMat,false)
 staticMesh(cubeGeo,x,1.55,z+1.14,w-.8,3.0,.06,0x274154,0,0,0,balGlassMat,false)
 box(x,3.35,z+1.7,w+.2,1,1.65,accent)
 label(name,x,3.36,z+2.58,Math.min(11.5,w),.94,'#102936','#fff1cb',0,104)
 for(let s of [-1,1])post(x+s*(w/2-1),1.5,z+2.25,.26,3,.26,white)
}

function buildHelipad(){
 const hx=LANDMARKS.helipad.x,hz=LANDMARKS.helipad.z
 floor(hx,hz,32,32,1,.02)
 box(hx,.14,hz,18,.24,18,0x2b3340);box(hx,.27,hz,16.4,.04,16.4,0x3a4352)
 for(const s of [-1,1])box(hx+s*3.2,.3,hz,1.15,.04,8.6,0xffd23f)
 box(hx,.3,hz,6.4,.04,1.15,0xffd23f)
 for(const sx of [-7.8,7.8])for(const sz of [-7.8,7.8])part(scene,hx+sx,.45,hz+sz,.42,.42,.42,new T.MeshBasicMaterial({color:0x4df5d0}))
 building(hx+13,hz-10,7,6,4.5);box(hx+13,2.25,hz-10,7,4.5,6,0x1f3042)
 label('POLATLI HELİPORT  •  06',hx+13,3.9,hz-6.8,6.6,.72,'#122030','#ffda55',0,100)
 post(hx-12,3.5,hz-11,.14,7,.14,steel);box(hx-10.7,6.5,hz-11,2.4,.55,.55,0xff592b)
}

function buildStuntRamps(){
 for(const rm of STUNT_RAMPS){
  const g=group(scene,rm.x,0,rm.z);g.rotation.y=rm.yaw
  const slope=new T.Mesh(new T.BoxGeometry(5.6,.32,10.2),new T.MeshStandardMaterial({color:0x2d3744,roughness:.7}))
  slope.position.set(0,1.22,0);slope.rotation.x=-.252;g.add(slope)
  for(const s of [-1,1])part(g,s*2.65,.7,1.4,.28,1.4,6.4,0xffc830).rotation.x=-.252
  for(let k=-2;k<=2;k++)part(g,k*1.0,2.38,4.6,.72,.14,.55,k%2?0x111824:0xffd236)
  for(const s of [-2.3,2.3])part(g,s,1.15,4.2,.38,2.3,.38,steel)
 }
}

function town(){
 floor(0,0,2250,2250,4,-.12)
 floor(0,0,1060,660,1,-.008)
 horizonTerrain()

 for(const [cls,,pts] of OSM_ROADS)for(let i=1;i<pts.length;i++)roadSegment(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],cls)
 buildRoadCurbs()
 for(const pts of OSM_RAILS)for(let i=1;i<pts.length;i++)railSegment(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1])
 for(const [,pts] of OSM_PARKS){
  const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cz=pts.reduce((s,p)=>s+p[1],0)/pts.length
  const w=Math.max(14,Math.min(46,Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))))
  const d=Math.max(14,Math.min(46,Math.max(...pts.map(p=>p[1]))-Math.min(...pts.map(p=>p[1]))))
  floor(cx,cz,w,d,2,.008)
  for(let i=0;i<5;i++){const a=i*PI*2/5;tree(cx+Math.cos(a)*(w*.35),cz+Math.sin(a)*(d*.35),.9+rand()*.35,i%2===0)}
 }

 OSM_BUILDINGS.forEach(([x,z,w,d,yaw,floors,kind,si],idx)=>osmBuilding(x,z,w,d,yaw,floors,kind,si,idx))
 OSM_COURTYARDS.forEach(([cx,cz,w,d],i)=>courtyardGarden(cx,cz,w,d,i))
 for(const [tx,tz,pine] of OSM_TREES)tree(tx,tz,.88+rand()*.3,!!pine)

 // Bespoke 1:1 Hero Polatlı Landmarks: Real Duatepe Anadolu Lisesi + BMK Yaşam (Ulubatlı Hasan & Elçibey Cd.) + BİM + Şifa Tıp + Migros!
 school()
 buildBmkYasam()
 buildSehitlikBim()
 buildSifaTip()
 buildMigrosSehitlik()

 const gar=LANDMARKS.gar
 landmark(gar.x,gar.z,30,9,'POLATLI   GARI',0xe3bd80,0x6e3124)
 const dial=canvas(256,256,c=>{
  c.fillStyle='#fff5d9';c.beginPath();c.arc(128,128,126,0,7);c.fill();c.strokeStyle='#31394a';c.lineWidth=12;c.stroke()
  c.translate(128,128);for(let j=0;j<12;j++){c.rotate(PI/6);c.fillStyle='#31394a';c.fillRect(-4,-111,8,18)}
  c.beginPath();c.moveTo(-57,25);c.lineTo(0,0);c.lineTo(34,-83);c.stroke()
 })
 const clk=new T.Mesh(new T.PlaneGeometry(2.7,2.7),new T.MeshBasicMaterial({map:dial,transparent:true}))
 clk.position.set(gar.x,8.7,gar.z+1.25);scene.add(clk)
 for(let s of [-1,1]){bench(gar.x+s*10,gar.z+5);tree(gar.x+s*16,gar.z+6,1.1)}
 for(let i=0;i<3;i++){
  const tx=gar.x-15+i*16,tz=gar.z-16
  box(tx,1.95,tz,15,3.4,2.9,0xe2e4e8);box(tx,1.86,tz,15,1.38,3,0xba3728)
  for(let j=-3;j<=3;j++)staticMesh(cubeGeo,tx+j*2,2.5,tz,1.44,.94,3.06,glass,0,0,0,glassMat)
  block(tx,tz,15,3.2,4)
 }

 const myd=LANDMARKS.meydan
 floor(myd.x,myd.z,34,30,3,.02)
 for(let i=0;i<4;i++)box(myd.x,1+i*.56,myd.z,12-2*i,2,8-i,0xcabc9e)
 for(let s of [-1,1])box(myd.x+s*2,9.2,myd.z,2.3,12.5,2.8,0xe8dab8,0,0,s*.145)
 banner(myd.x,18,myd.z);block(myd.x,myd.z,12,8,15)
 for(let i=0;i<8;i++){const a=i*PI/4;tree(myd.x+Math.cos(a)*15,myd.z+Math.sin(a)*13,.9+rand()*.28,i%3===0)}
 bench(myd.x-7,myd.z+11);bench(myd.x+7,myd.z+11)

 const pk=LANDMARKS.park
 floor(pk.x,pk.z,44,40,2,.018);fountain(scene,pk.x,pk.z)
 post(pk.x,.45,pk.z,10,.9,10,0xe4d6b9);post(pk.x,.92,pk.z,9.2,.14,9.2,0x4da9bb);post(pk.x,1.67,pk.z,2,2.2,2,white);post(pk.x,2.72,pk.z,4,.4,4,white);block(pk.x,pk.z,10,10,3)
 for(let i=0;i<12;i++){const a=i*PI/6;tree(pk.x+Math.sin(a)*18,pk.z+Math.cos(a)*16,.88+rand()*.45,i%3===0)}
 for(let s of [-1,1])bench(pk.x+s*9,pk.z+8)

 const kf=LANDMARKS.kafe
 landmark(kf.x,kf.z,20,6.5,'AYAZIM   KAFE',0xe7b973,0x6e3a20)
 for(let dx of [-6,-2,2,6]){post(kf.x+dx,.46,kf.z+5.5,.11,.89,.11,steel);post(kf.x+dx,.93,kf.z+5.5,1.4,.11,1.4,0xb27042);post(kf.x+dx,1.47,kf.z+5.5,.05,2.9,.05,steel);spire(kf.x+dx,2.89,kf.z+5.5,2.8,.62,2.8,0xbe432c)}

 landmark(LANDMARKS.market.x,LANDMARKS.market.z,20,9,'POLATLI MARKET',0xd9a882,0x1d5266)
 landmark(LANDMARKS.carsi.x,LANDMARKS.carsi.z,30,10,'POLATLI ÇARŞI AVM',0xd8814f,0x1f4860)
 landmark(LANDMARKS.kultur.x,LANDMARKS.kultur.z,30,12,'KÜLTÜR MERKEZİ',0xd7a56c,0x333c59)
 landmark(LANDMARKS.otogar.x,LANDMARKS.otogar.z,28,6.5,'POLATLI   OTOGAR',0xceaa6c,0x25475c)
 landmark(LANDMARKS.poligon.x,LANDMARKS.poligon.z,22,6.5,'TOPÇU • POLİGON 06',0x34606b,0x1b303a)
 landmark(LANDMARKS.banka.x,LANDMARKS.banka.z,20,9,'POLATLI   BANK',0x265d50,0x133830)
 landmark(LANDMARKS.spor.x,LANDMARKS.spor.z,22,10,'POLATLI CAN HASTANESİ',0xe8edf2,0xb5242d)
 landmark(LANDMARKS.fatih_carsi.x,LANDMARKS.fatih_carsi.z,22,9,'SERAY PASTANESİ • FATİH',0xedd2b2,0x7d2d45)

 const sn=LANDMARKS.sanayi
 landmark(sn.x,sn.z,36,7.5,'BOZKIR   /   SANAYİ',0x556470,0x9e4c1d)
 for(let s of [-1,1])for(let i=0;i<3;i++)wall(sn.x+14*s,1.56,sn.z+7+5.5*i,3.1,3.1,5.2,i%2?0xcd7832:0x315668)

 const sv=LANDMARKS.servis
 landmark(sv.x,sv.z,22,7,'SON DURAK  •  OPET',0xb64628,0x143c7a)
 box(sv.x,4.8,sv.z+8,18,.34,8.5,0xe6a825)
 for(let d of [-1,1]){post(sv.x+d*7,2.36,sv.z+8,.42,4.72,.42,white);box(sv.x+d*6,1,sv.z+8,1.2,2,1,0x1a488c);box(sv.x+d*6,1.47,sv.z+7.45,1,.48,.1,steel)}

 kartaltepe(block,footprints)
 nightclub(wall,block,footprints)
 buildSafehouses(wall,block,footprints)
 buildHelipad()
 buildStuntRamps()
 hideouts(block)
 shore(block)

 // Polatlı Çarşı Camii (İnönü Cd. East corridor)
 const mx=262,mz=-124
 box(mx,4,mz,18,8,16,0xefe1c5);sphere(mx,8,mz,16,14,15,0x678a84);building(mx,mz,18,16,15)
 for(let s of [-1,1]){post(mx+s*10,11,mz,1.8,22,1.8,0xf6e4bf);post(mx+s*10,16.5,mz,3.0,.9,3.0,white);spire(mx+s*10,24.5,mz,1.9,6.5,1.9,steel)}

 for(const [x,z,txt,yaw] of [
  [282,168,'←  POLATLI MERKEZ  •  D200 ANKARA  →',-.52],
  [206,-14,'←  GAR  •  BATTALGAZİ CD.  •  İNÖNÜ CD.  →',0],
  [-352,-42,'←  BMK YAŞAM • YUNUS • BİM  •  ŞİFA TIP  →',0],
  [112,-182,'←  DUATEPE ANADOLU LİSESİ  •  GAZİ MAH.  →',0],
  [-310,174,'←  FATİH MAH.  •  FATİH CD.  •  SERAY PASTANE  →',.12],
  [432,-88,'HELİKOPTER PİSTİ  ↑  •  KARTALTEPE AVM',-.18]
 ]){
  post(x,2.2,z,.12,4.4,.12,steel);box(x,3.9,z,6.6,.95,.18,steel,yaw)
  label(txt,x,3.9,z+.12,6.4,.84,'#185284','#fff9ec',yaw,74)
 }
}

export function city(){
 town();populateCity();batch()
 // Story & mission contacts (standing cleanly at venue doors)
 walker(LANDMARKS.gar.doorX-1.2,LANDMARKS.gar.doorZ-1.5,0,0,'courier')
 walker(LANDMARKS.kultur.doorX-1.2,LANDMARKS.kultur.doorZ-2.5,0,0,'director')
 walker(LANDMARKS.otogar.doorX-1.5,LANDMARKS.otogar.doorZ-1,0,0,'courier')
 walker(LANDMARKS.lise.x-1.9,LANDMARKS.lise.z-10.5,0,0)
 walker(LANDMARKS.park.doorX-1,LANDMARKS.park.doorZ-2,0,0)
 walker(LANDMARKS.carsi.doorX+1,LANDMARKS.carsi.doorZ-1,0,0)
 walker(LANDMARKS.kafe.doorX-1,LANDMARKS.kafe.doorZ-1,0,0)
 // Bustling courtyard & plaza walkers (Duatepe Anadolu Lisesi yard, BMK Yunus forecourt & Cumhuriyet Meydanı)
 walker(LANDMARKS.lise.x-8,LANDMARKS.lise.doorZ-12,7,.95,'',0,1,0)
 walker(LANDMARKS.lise.x+8,LANDMARKS.lise.doorZ-10,6,.9,'',0,0,1)
 walker(LANDMARKS.lise.x+4,LANDMARKS.lise.doorZ+1.5,9,.95,'',0,1,0)
 walker(LANDMARKS.bmk_yasam.x-6,LANDMARKS.bmk_yasam.z+19,12,1.0,'',0,1,0)
 walker(LANDMARKS.bmk_yasam.x+10,LANDMARKS.bmk_yasam.z+19,10,.95,'',0,1,0)
 walker(LANDMARKS.meydan.doorX-4,LANDMARKS.meydan.doorZ+2,11,.95,'',0,1,0)

 // Spawn up to 78 streamed sidewalk pedestrians evenly distributed across real OSM_SIDEWALKS!
 // Eliminates 550 hidden Group hierarchies from scene graph -> locks 60 FPS even during heavy shootouts!
 const validSw=OSM_SIDEWALKS.filter(([sx,sz])=>!inLake(sx,sz)&&!hits(sx,sz,.4))
 const swStep=Math.max(1,validSw.length/78)
 for(let i=0;i<Math.min(78,validSw.length);i++){
  const [sx,sz,ux,uz,walkHalf]=validSw[Math.floor(i*swStep)]
  walker(sx,sz,walkHalf,.88+rand()*.32,'',0,ux,uz)
 }
}

export function updateCity(t,focus,hour,dt=.016,inMenu=false){
 for(let flag of flags){let a=flag.geometry.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i);a.setZ(i,.13*x*Math.sin(4*x-5*t+a.getY(i)*.63))}a.needsUpdate=true}
 actors(t,focus,hour)
 clubStep(t,dt,focus)
 safehouseStep(focus)
 cityPropsStep(t,focus,inMenu)
}
