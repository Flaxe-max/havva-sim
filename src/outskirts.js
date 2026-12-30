import {scene,group,part,box,post,rounded,PI,label,clamp} from './scene'
import * as T from 'three'
import {LANDMARKS} from './polatli-data'

const LX=LANDMARKS.golet.x,LZ=LANDMARKS.golet.z
const DX=LANDMARKS.golet.doorX,DZ=LANDMARKS.golet.doorZ
const GX=LANDMARKS.gizli.x,GZ=LANDMARKS.gizli.z

export const rural={aboard:false,lakeX:LX,lakeZ:LZ,dockX:DX,dockZ:DZ}
export const inLake=(x,z)=>Math.abs(x-LX)<29&&Math.abs(z-LZ)<29

export function shore(block){
 const oak=0x985c35,cream=0xffdeae
 // Sakarya Parkı shoreline grass & scenic pond in NW Polatlı
 box(LX,.016,LZ,72,.05,68,0x678349)
 part(scene,LX,.092,LZ,56,.1,56,new T.MeshPhysicalMaterial({color:0x177285,metalness:.32,roughness:.13,clearcoat:.87}))
 // Wooden dock on East shore of the pond
 for(let i=0;i<14;i++)box(DX-2-i*.55,.22,DZ,.5,.2,3.2,oak)
 label('SAKARYA GÖLETİ  /  İSKELE',DX+1.2,2.3,DZ+2,5.5,.74,'#094357','#fff8d2',-PI/2,98)
 post(DX+1.2,1.1,DZ+2,.13,2.2,.13,oak)
 // Rideable Jet Ski
 const boat=rural.boat=group(scene,DX-11,.27,DZ)
 boat.rotation.y=-PI/2
 rounded(boat,0,.09,0,1.08,.49,2.38,0x1f2c3d)
 rounded(boat,0,.26,.12,.98,.42,2.06,0xff8d28)
 rounded(boat,0,.48,-.31,.66,.25,1.18,0x282732)
 part(boat,0,.71,.55,.114,.62,.15,0x374856)
 part(boat,0,1,.55,.94,.072,.11,0x171e2b)
 for(let i=0;i<3;i++){
  const m=group(scene,LX+Math.sin(i*2.1)*14,.27,LZ+Math.cos(i*2.1)*14)
  rounded(m,0,0,0,.69,.65,.69,0xf89337);part(m,0,.8,0,.095,1.6,.095,cream)
 }
 // East Secret Garage (Doğu Gizli Garajı) for illegal heist dropoff & plate swapping
 box(GX+6,2.3,GZ,13,4.6,13,0x49453e);block(GX+6,GZ,13,13,5)
 box(GX-.55,1.6,GZ,.26,3.2,6.9,0x24333d)
 for(let i=0;i<8;i++)box(GX-.7,.4+i*.32,GZ,.1,.05,6.7,0x6c7983)
 label('GİZLİ GARAJ',GX-.8,3.95,GZ,6.4,.74,'#221318','#ff7d57',-PI/2,102)
}

export function shoreAction(p){return rural.aboard||Math.hypot(p.x-DX,p.z-DZ)<4.5}

export function boatStep(p,t,dt,x,z){
 const boat=rural.boat
 if(!boat)return
 if(!rural.aboard){boat.position.y=.27+.046*Math.sin(t*2);return}
 boat.rotation.y+=x*dt*1.98
 boat.position.x=clamp(boat.position.x+Math.sin(boat.rotation.y)*z*dt*10,LX-24,LX+24)
 boat.position.z=clamp(boat.position.z+Math.cos(boat.rotation.y)*z*dt*10,LZ-24,LZ+24)
 boat.position.y=.27+.057*Math.sin(t*3)
 p.copy(boat.position)
}

export function dock(p){
 rural.aboard=false;rural.boat.position.set(DX-11,.27,DZ);p.set(DX,0,DZ)
}
