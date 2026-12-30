import * as T from 'three'
import {scene,group,part,box,post,PI,label,canvas} from './scene'
import {walker,people} from './people'
import {LANDMARKS} from './polatli-data'

const CX=LANDMARKS.kulup.x,CZ=LANDMARKS.kulup.z
export const clubZone=(x,z)=>Math.abs(x-CX)<11.8&&Math.abs(z-CZ)<4.8
export const dumpsters=[]
const clubGlow=[],clubTiles=[],dancers=[]

export function nightclub(wall,block,footprints){
 const cx=CX,cz=CZ,frontZ=cz+4.8,backZ=cz-4.8
 const dark=0x161928,wallCol=0x211e33,trim=0x2d2446,magenta=0xe84dff,cyan=0x3df5e6,gold=0xffcb47
 footprints.push([cx,cz,24,10])
 wall(cx,2,frontZ-.16,24,4,.32,dark);wall(cx,2,backZ+.16,24,4,.32,wallCol)
 for(let s of [-1,1])wall(cx+s*11.85,2,cz,.3,4,10,wallCol)
 box(cx,5.5,cz,24,3,10,dark)
 box(cx,4.95,frontZ+.2,24,.4,1,0x1d1633)
 label('NEON 06   /   GECE KULÜBÜ',cx,5.95,frontZ+.25,17,1.39,'#180d29','#ff7cf6',0,114)
 const neonMat=c=>new T.MeshBasicMaterial({color:c})
 for(let s of [-1,1]){
  part(scene,cx+s*11.6,3.5,frontZ+.3,.22,6.4,.22,neonMat(s>0?cyan:magenta))
  part(scene,cx+s*3.4,1.9,frontZ+.25,.14,3.4,.14,neonMat(magenta))
  post(cx+s*2.3,.52,frontZ+1.8,.12,1.04,.12,gold)
  post(cx+s*2.3,.52,frontZ+3.4,.12,1.04,.12,gold)
  box(cx+s*2.3,.78,frontZ+2.6,.07,.07,1.8,0xb82246)
 }
 part(scene,cx,3.62,frontZ+.25,7,.14,.14,neonMat(cyan))
 box(cx,1.45,frontZ-.35,2.4,2.9,.1,0x120f1e)
 label('ÇIKIŞ',cx,3.1,frontZ-.44,1.4,.34,'#180d29','#7efdf0',PI,118)
 box(cx,.025,cz,23.4,.05,9.5,0x12131f)
 for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++){
  const mat=new T.MeshBasicMaterial({color:(i+j)%2?0x2b1d4a:0x163847})
  const tile=part(scene,cx+i*1.22,.058,cz+j*1.22,1.12,.02,1.12,mat)
  tile.castShadow=false;clubTiles.push({mat,phase:i*.7+j*1.3})
 }
 wall(cx,.62,backZ+1.2,4.8,1.24,1.3,trim)
 part(scene,cx,1.28,backZ+1.4,.9,.08,.7,0x151924)
 for(let s of [-1,1])part(scene,cx+s*.85,1.32,backZ+1.4,.52,.06,.52,neonMat(s>0?cyan:magenta))
 part(scene,cx,2.6,backZ+.35,6.4,.16,.14,neonMat(magenta))
 label('NEON  06   •   DJ',cx,2.1,backZ+.4,4.2,.52,'#190d2d','#6cf9ee',0,104)
 wall(cx-8.4,.58,cz,1.2,1.16,5.8,0x271d3a)
 box(cx-8.4,1.2,cz,1.42,.12,6,0x49356e)
 part(scene,cx-10.9,1.8,cz,.22,2.2,5.4,0x1e1530)
 for(let k=-2;k<=2;k++)part(scene,cx-10.7,2.1,cz+k*.95,.14,.42,.14,neonMat(k%2?cyan:gold))
 label('BAR',cx-10.55,3.2,cz,2.2,.48,'#1b0e2e','#ffda68',PI/2,110)
 wall(cx+8.6,.48,backZ+2.2,3.4,.96,1.4,0x34214d)
 wall(cx+9.6,.68,cz+1.4,1.4,1.36,1.8,0x1b2436)
 part(scene,cx+8.85,1.52,cz+1.4,.08,.62,1.1,neonMat(cyan))
 label('AĞ MASASI',cx+8.82,2.2,cz+1.4,1.8,.38,'#0d1c2b','#79f7df',-PI/2,102)
 for(let s of [-1,1])part(scene,cx+s*5.5,3.85,cz,8,.08,.16,neonMat(s>0?cyan:magenta))
 part(scene,cx,3.85,cz,6,.08,.16,neonMat(gold))
 const neonFloorTex=canvas(96,96,c=>{const g=c.createRadialGradient(48,48,2,48,48,48);g.addColorStop(0,'rgba(255,255,255,0.65)');g.addColorStop(.5,'rgba(255,255,255,0.18)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,96,96)})
 for(let [x,c] of [[cx-5,magenta],[cx+5,cyan],[cx,gold]]){
  const mat=new T.MeshBasicMaterial({map:neonFloorTex,color:c,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending})
  const pool=new T.Mesh(new T.PlaneGeometry(11,8),mat);pool.rotation.x=-PI/2;pool.position.set(x,.065,cz);scene.add(pool);clubGlow.push(mat)
 }
 for(let [dx,dz,q] of [[-2.4,-.6,0],[2.2,.2,2.1],[0,-2.0,4.2]]){
  walker(cx+dx,cz+dz,0,0,'club')
  const a=people.at(-1);a.manual=true;a.q=q;dancers.push(a)
 }
}

export function hideouts(block){
 const locs=[
  ['Çarşı Arka Sokak',LANDMARKS.carsi.x+16,LANDMARKS.carsi.z+12,0],
  ['Gar Yanı',LANDMARKS.gar.x+20,LANDMARKS.gar.z+14,0],
  ['Sanayi Avlusu',LANDMARKS.sanayi.x+22,LANDMARKS.sanayi.z+18,PI/2],
  ['Kültür Merkezi Yanı',LANDMARKS.kultur.x+18,LANDMARKS.kultur.z+14,0],
  ['13 Eylül Park Kenarı',LANDMARKS.park.x+22,LANDMARKS.park.z+16,PI/2],
  ['NEON 06 Sokağı',CX-14,CZ+8,0]
 ]
 for(const [name,x,z,yaw] of locs){
  const root=group(scene,x,0,z);root.rotation.y=yaw
  part(root,0,.64,0,2.1,1.12,1.18,0x274c3b)
  part(root,0,.66,.6,1.9,.18,.04,0xd9a834)
  part(root,0,.66,-.6,1.9,.18,.04,0xd9a834)
  for(let sx of [-.85,.85])for(let sz of [-.42,.42])part(root,sx,.12,sz,.22,.22,.22,0x1a1e24)
  const hinge=group(root,0,1.2,-.58)
  part(hinge,0,.04,.58,2.18,.09,1.24,0x1b3328)
  block(x,z,yaw?1.25:2.2,yaw?2.2:1.25,1.4)
  dumpsters.push({name,x,z,yaw,root,hinge,open:0})
 }
}

export function nearHideout(p){
 for(const d of dumpsters)if(Math.hypot(p.x-d.x,p.z-d.z)<3.4)return d
 return null
}

export function clubStep(t,dt,p){
 const inClub=clubZone(p.x,p.z)
 const nearClub=Math.hypot(p.x-CX,p.z-CZ)<26
 for(let i=0;i<clubGlow.length;i++){
  clubGlow[i].opacity=inClub?.45+.2*Math.sin(t*(4.2+i*1.3)+i*2):nearClub?.18:0
 }
 if(inClub||nearClub){
  for(const tile of clubTiles){
   const pulse=.5+.5*Math.sin(t*4.8+tile.phase)
   tile.mat.color.setHSL((.78+.18*Math.sin(t*.7+tile.phase))%1,.75,.16+.28*pulse)
  }
  for(const a of dancers){
   a.root.visible=inClub
   if(!inClub)continue
   const beat=Math.sin(t*7.2+a.q)
   a.body.position.y=.05*Math.abs(beat)
   a.body.rotation.y=.22*Math.sin(t*3.6+a.q)
   a.head.rotation.x=.08*Math.sin(t*7.2+a.q)
   for(const l of a.limbs){
    l.arm.rotation.x=-.95+.35*beat*l.s
    l.fore.rotation.x=-.65+.25*Math.cos(t*7.2+a.q)
    l.leg.rotation.x=.12*beat*l.s
   }
  }
 }
 for(const d of dumpsters){
  d.hinge.rotation.x+=(-d.open*1.35-d.hinge.rotation.x)*Math.min(1,dt*10)
 }
}
