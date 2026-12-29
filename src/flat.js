import * as T from 'three'
import {scene,group,part,box,post,PI,label,rounded} from './scene'
export const homeZone=(x,z)=>Math.abs(x+40)<12.5&&z>286.85&&z<297
export const extras=group(scene)
export function apartment(wall,block){
 const cream=0xe8d8bc,walnut=0x693d32,oak=0xb78351,teal=0x1b4851
 wall(-40,2,287.2,25,4,.32,cream);wall(-40,2,296.84,25,4,.32,teal)
 for(let x of [-52.3,-27.7])wall(x,2,292,.3,4,10,cream)
 box(-40,5.5,292,25,3,10,0x33546b)
 for(let i=0;i<37;i++)box(-52+i*.67,.025,292,.66,.05,9.7,i%3?oak:0xc9986f)
 box(-40,1.35,287.4,1.6,2.7,.08,walnut)
 label('ÇIKIŞ',-40,2.95,287.47,1.3,.33,'#123336','#fff7ce',0,122)
 for(let i=0;i<3;i++){
  box(-42+i*2,1.98,296.6,1.61,2,.1,oak)
  box(-42+i*2,1.98,296.51,1.44,1.84,.1,0xe7e4ce)
  post(-42+i*2,2,296.43,.95,.05,.95,[0xcf7548,0x368690,0xe6b859][i],0,PI/2)
 }
 const bed=-48
 wall(bed,.27,294.2,3,.46,4.1,walnut)
 box(bed,.62,294.2,3,.32,4,0xf9ead4);box(bed,.81,293.7,3.03,.17,3,0x398287)
 for(let x of [-48.7,-47.3])rounded(scene,x,.93,295.65,1.34,.4,.76,cream)
 wall(-30,.99,295.9,3.5,1.98,1.18,walnut)
 for(let i=0;i<4;i++)box(-31.3+i*.86,1.03,295.28,.8,1.91,.07,oak)
 for(let x of [-49,-32]){
  wall(x,.46,288.42,3,.82,1.5,teal)
  box(x,.98,288.1,3,.63,.47,teal)
 }
 box(-40,.066,292,6,.02,4,0x892f31);box(-40,.081,292,5.74,.01,3.77,0xe2b579);box(-40,.094,292,5.44,.01,3.48,0xa74136)
 for(let y of [.4,1.1,1.8,2.5]){
  part(extras,-35,y,296.2,3,.1,.75,walnut)
  for(let j=0;j<13;j++)part(extras,-36.34+j*.217,y+.32,296.15,.19,.54,.38,[teal,0xb75436,cream,oak][(j+Math.floor(y*4))%4])
 }
 const light=new T.PointLight(0xffba61,24,12)
 light.position.set(-37,2.92,294);extras.add(light)
 rounded(extras,-37,3.28,294,1,.68,1,new T.MeshBasicMaterial({color:0xffdfa5}))
 extras.visible=false
}

