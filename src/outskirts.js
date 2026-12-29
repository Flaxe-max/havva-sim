import {scene,group,part,box,post,rounded,PI,label,clamp} from './scene'
import * as T from 'three'
export const rural={aboard:false}
export function shore(block){
 const blue=0x21657b,oak=0x985c35,cream=0xffdeae
 box(234,.016,170,76,.067,200,0x888e46)
 for(let j=0;j<13;j++)box(237+j*2.54,.17,114,.94,.34,69,0xbc9a4c)
 for(let i=0;i<3;i++){
  let z=102+51*i
  box(221,2.1,z,11,4.2,8,cream);block(221,z,11,8,5)
  for(let s of [-1,1])box(221+s*2.9,5,z,6.58,.35,9,0x944738,0,0,-s*.34)
  box(215.42,1.47,z, .21,2.94,2.1,oak)
  for(let s of [-1,1])box(215.42,2,z+2.84,.23,1.63,1.75,blue)
 }
 const lake=part(scene,245,.092,224,57,.1,60,new T.MeshPhysicalMaterial({color:0x197883,metalness:.32,roughness:.13,clearcoat:.87}))
 for(let i=0;i<18;i++)box(218+i*.43,.22,224,.404,.21,3.2,oak)
 label('GÖLET   /   İSKELE',214,2.3,226,5,.74,'#094357','#fff8d2',PI/2,103)
 post(214,1.1,226,.13,2.2,.13,oak)
 const boat=rural.boat=group(scene,227,.27,224)
 rounded(boat,0,.09,0,1.08,.49,2.38,0x1f2c3d)
 rounded(boat,0,.26,.12,.98,.42,2.06,0xff8d28)
 rounded(boat,0,.48,-.31,.66,.25,1.18,0x282732)
 part(boat,0,.71,.55,.114,.62,.15,0x374856)
 part(boat,0,1,.55,.94,.072,.11,0x171e2b)
 for(let i=0;i<3;i++){const marker=group(scene,245+Math.sin(i*2.1)*16,.27,223+Math.cos(i*2.1)*18);rounded(marker,0,0,0,.69,.65,.69,0xf89337);part(marker,0,.8,0,.095,1.6,.095,cream)}
 box(254,2.3,172,13,4.6,13,0x544e40);block(254,172,13,13,5)
 box(247.41,1.6,172,.26,3.2,6.9,0x273a43)
 for(let i=0;i<8;i++)box(247.24,.4+i*.32,172,.1,.05,6.7,0x6c7983)
}
export function shoreAction(p){return rural.aboard||Math.hypot(p.x-215,p.z-224)<4}
export function boatStep(p,t,dt,x,z){
 const boat=rural.boat
 if(!boat)return
 if(!rural.aboard){boat.position.y=.27+.046*Math.sin(t*2);return}
 boat.rotation.y+=x*dt*1.98
 boat.position.x=clamp(boat.position.x+Math.sin(boat.rotation.y)*z*dt*10,227,271)
 boat.position.z=clamp(boat.position.z+Math.cos(boat.rotation.y)*z*dt*10,196,252)
 boat.position.y=.27+.057*Math.sin(t*3)
 p.copy(boat.position)
}
export function dock(p){
 rural.aboard=false;rural.boat.position.set(227,.27,224);p.set(215,0,224)
}

