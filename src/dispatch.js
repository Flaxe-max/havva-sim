import * as T from 'three'
import {V,PI,clamp,mix,part,group,canvas} from './scene'
import {rides,traffic,vehicle,animateVehicle} from './vehicles'
import {hits} from './city'
import {spots} from './mall'

export const call={phase:'off',car:null,destination:null,curb:null,remaining:0}
export const fare=i=>i==null?0:12
const roadZ=z=>68*clamp(Math.round(z/68),0,4)
const point=(x,z)=>new V(x,.033,z)
const side=(x,z)=>Math.abs(x+.28*z-Math.round((x+.28*z)/80)*80)
export function stop(x,z,except){
 const row=roadZ(z),lane=z>=row?4.25:-4.25
 for(let j=0;j<52;j++){
  const a=clamp(x+Math.ceil(j/2)*2.6*(j%2?1:-1),-246-.28*row,246-.28*row)
  const q=point(a,row+lane)
  if(side(a,row)<9||hits(a,row+lane,1.3))continue
  if([...rides,...traffic].some(v=>v!==except&&v.root.visible&&v.root.position.distanceTo(q)<5.3))continue
  return q
 }
 return point(clamp(x,-212,156),row+lane)
}
// Join the east-west carriageways at the nearest cross street. Ease turns on a short quadratic arc.
export function journey(a,b){
 const row=roadZ(a.z),end=roadZ(b.z)
 let corners=[a.clone()]
 if(row!==end){
  const north=a.x+.28*row,south=b.x+.28*end
  const u=80*clamp(Math.round((north+south)/160),-3,3)
  const x=u-.28*row,X=u-.28*end
  const dz=Math.sign(end-row)
  corners.push(point(x+dz*2.1,row+Math.sign(x-a.x)*2.25),point(X+dz*2.1,end+Math.sign(b.x-X)*2.25))
 }
 corners.push(b.clone())
 const line=[a.clone()]
 for(let i=1;i<corners.length-1;i++){
  const c=corners[i],before=corners[i-1],after=corners[i+1]
  const r=Math.min(6,c.distanceTo(before)*.43,c.distanceTo(after)*.43)
  if(!r)continue
  let arc=new T.QuadraticBezierCurve3(c.clone().lerp(before,r/c.distanceTo(before)),c,c.clone().lerp(after,r/c.distanceTo(after)))
  line.push(...arc.getPoints(12))
 }
 line.push(b.clone())
 return line
}
function follow(car,dt){
 let list=call.path,q=car.root.position
 let dest=list[1],delta=dest.clone().sub(q),d=delta.length()
 car.speed=Math.min(Math.sqrt(Math.max(0,call.remaining)*9),car.speed+dt*5.8,call.phase==='ride'?15.2:9.3)
 let step=Math.min(call.remaining,dt*car.speed)
 call.remaining-=step
 while(step>=d&&list.length>2){
  step-=d;q.copy(dest);list.shift();dest=list[1];delta=dest.clone().sub(q);d=delta.length()
 }
 if(d>.001){
  q.addScaledVector(delta,Math.min(1,step/d))
  const yaw=Math.atan2(delta.x,delta.z),diff=Math.atan2(Math.sin(yaw-car.yaw),Math.cos(yaw-car.yaw))
  car.turn=clamp(diff*2,-1,1);car.yaw+=diff*(1-Math.exp(-dt*9))
 }
 animateVehicle(car,dt)
 if(call.remaining>.06)return false
 q.copy(list.at(-1));car.speed=car.turn=0;call.remaining=0;return true
}
function route(car,list){
 call.path=list
 call.remaining=list.slice(1).reduce((n,p,i)=>n+p.distanceTo(list[i]),0)
 car.speed=0;car.root.position.copy(list[0])
 const dir=list[1].clone().sub(list[0])
 car.yaw=car.root.rotation.y=Math.atan2(dir.x,dir.z)
}
export function transport(toast,sound){
 const cab=vehicle(false,0,0,0,0x172534,true);traffic.pop()
 cab.root.visible=false;cab.name='Uber';cab.passenger=true
 const roof=group(cab.body,0,1.683,0)
 part(roof,0,0,0,.79,.184,.26,0x101922)
 const sign=canvas(320,76,c=>{c.fillStyle='#0a1119';c.fillRect(0,0,320,76);c.fillStyle='#ffffff';c.textAlign='center';c.font='bold 56px Segoe UI';c.fillText('Uber',160,57)})
 for(const s of [-1,1]){
  const face=part(roof,0,0,.132*s,.76,.183,1,new T.MeshBasicMaterial({map:sign}),new T.PlaneGeometry())
  face.rotation.y=s===1?0:PI
 }
 function reset(){
  if(call.car){call.car.speed=0;call.car.turn=0}
  cab.root.visible=false
  Object.assign(call,{phase:'off',drop:null,destination:null,curb:null,car:null,path:[],remaining:0})
 }
 function request(p,i,v){
  reset()
  const car=v??cab
  const curb=stop(p.x,p.z,car),row=roadZ(curb.z)
  const dest=v?null:stop(spots[i][1],spots[i][2],car)
  const dir=dest?Math.sign(dest.x-curb.x)||1:curb.x>0?-1:1
  let start=point(curb.x-dir*29,row+dir*2.15)
  if(start.x< -314||start.x>271)start.x=curb.x+dir*26
  car.root.visible=true
  Object.assign(call,{phase:'coming',car,curb,drop:v?null:spots[i].slice(1,3),destination:dest,name:v?v.name:spots[i][0]})
  route(car,[start,curb]);sound(528,.17,.054,'sine',870)
  toast(v?'Araç yola çıktı.':'Uber yolda   •   Buluşma noktası işaretlendi.')
 }
 function board(){
  call.phase='ride'
  route(cab,journey(cab.root.position,call.destination))
  toast('Uber   /   '+call.name+'   •   12 ₺')
 }
 function tick(dt){
  if(!['coming','ride'].includes(call.phase))return
  if(!follow(call.car,dt))return
  if(call.phase==='coming'){
   call.phase='waiting';sound(330,.32,.06,'triangle',445)
   toast(call.car===cab?'Uber geldi. F ile bin.':'Aracın teslim edildi.')
  }else{
   call.phase='arrived';toast(call.name+'   •   Kalan yolu haritada takip et.');sound(772,.24,.065)
  }
 }
 return {request,board,tick,reset,cab}
}
