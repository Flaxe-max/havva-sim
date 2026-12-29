import * as T from 'three'
import {group,part,scene,PI} from './scene'
import {people,walker} from './people'
import {street} from './streets'
export function night(){
 const club=group(scene,79,0,192),dancers=[],tiles=[]
 for(let i=0;i<7;i++)for(let j=0;j<5;j++){
  const mat=new T.MeshBasicMaterial({color:0x562576})
  part(club,(i-3)*1.61,.065,(j-2)*1.61,1.55,.065,1.55,mat);tiles.push(mat)
 }
 for(let x of [-5,5]){
  part(club,x,1.36,-3.6,1.2,2.72,1,0x171727)
  part(club,x,2.86,-3.6,1.26,.22,1,new T.MeshBasicMaterial({color:0x4effdc}))
 }
 for(let i=0;i<8;i++){
  walker(79+(i%4-1.5)*2,192+(i<4?1.6:-1.6),0,0,'dance')
  const a=people.at(-1);a.manual=true;dancers.push(a)
 }
 return (t,h)=>{
  club.visible=h>=19||h<4
  for(const [i,a] of dancers.entries()){
   a.root.visible=club.visible
   if(!club.visible)continue
   if(a.down){a.body.rotation.x=-Math.min(1.55,(t-a.down)*4);a.root.visible=t-a.down<9;continue}
   a.root.rotation.y=Math.sin(t*2+i)*.52+(i<4?PI:0)
   a.body.position.y=.12*Math.abs(Math.sin(t*3.2+i))
   for(let l of a.limbs)l.arm.rotation.z=l.s*(1.34+Math.sin(t*3.2+i))
  }
  if(club.visible)tiles.forEach((m,i)=>m.color.setHSL((.056*t+i*.031)%1,.79,.29+.07*Math.sin(t*3+i)))
 }
}
export function witness(p){
 const w=people.find(n=>!n.manual&&n.len&&!n.down&&n.root.visible&&n.root.position.distanceTo(p)<19)
 if(w&&!street.reported){street.reported=true;street.heat=Math.min(30,street.heat+2);return true}
 return false
}
