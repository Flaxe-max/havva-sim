// Real-Polatlı Road-Graph Uber & Garage Vehicle Delivery System
import * as T from 'three'
import {V,PI,clamp,part,group,canvas} from './scene'
import {rides,traffic,vehicle,animateVehicle} from './vehicles'
import {spots} from './mall'
import {ROAD_NODES} from './polatli-data'
import {nearestNode,path} from './nav'

export const call={phase:'off',car:null,destination:null,curb:null,remaining:0}
export const fare=i=>i==null?0:12
const point=(x,z)=>new V(x,.033,z)

// Finds nearest clean real Polatlı street node to any coordinate
export function stop(x,z,except){
 const ni=nearestNode(x,z)
 const [nx,nz]=ROAD_NODES[ni]
 return point(nx,nz)
}

// Smoothly joins two points along the REAL Polatlı OpenStreetMap road network!
export function journey(a,b){
 const raw=path(a.x,a.z,[b.x,b.z]).reverse()
 const pts=raw.map(([x,z])=>point(x,z))
 if(pts.length<2)return [a.clone(),b.clone()]
 // Smooth corners with subtle subdivision
 const out=[pts[0]]
 for(let i=1;i<pts.length-1;i++){
  const prev=pts[i-1],cur=pts[i],next=pts[i+1]
  const r=Math.min(5,cur.distanceTo(prev)*.38,cur.distanceTo(next)*.38)
  if(r<.5){out.push(cur);continue}
  const p1=cur.clone().lerp(prev,r/cur.distanceTo(prev))
  const p2=cur.clone().lerp(next,r/cur.distanceTo(next))
  const curve=new T.QuadraticBezierCurve3(p1,cur,p2)
  out.push(...curve.getPoints(6))
 }
 out.push(pts.at(-1))
 return out
}

function follow(car,dt){
 let list=call.path,q=car.root.position
 if(!list||list.length<2)return true
 let dest=list[1],delta=dest.clone().sub(q),d=delta.length()
 car.speed=Math.min(Math.sqrt(Math.max(0,call.remaining)*9),car.speed+dt*6.2,call.phase==='ride'?16.5:10.5)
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
 if(call.remaining>.15)return false
 q.copy(list.at(-1));car.speed=car.turn=0;call.remaining=0;return true
}

function route(car,list){
 call.path=list
 call.remaining=list.slice(1).reduce((n,p,i)=>n+p.distanceTo(list[i]),0)
 car.speed=0;car.root.position.copy(list[0])
 const dir=list[1]?list[1].clone().sub(list[0]):new V(0,0,1)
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
  const curb=stop(p.x,p.z,car)
  const dest=v?null:stop(spots[i][1],spots[i][2],car)
  // Spawn delivery car ~45m away along a real Polatlı road node!
  let spawnNode=ROAD_NODES[0],bestScore=Infinity
  for(const nd of ROAD_NODES){
   const d=Math.hypot(nd[0]-curb.x,nd[1]-curb.z)
   const sc=Math.abs(d-42)
   if(sc<bestScore){bestScore=sc;spawnNode=nd}
  }
  const start=point(spawnNode[0],spawnNode[1])
  car.root.visible=true
  Object.assign(call,{phase:'coming',car,curb,drop:v?null:spots[i].slice(1,3),destination:dest,name:v?v.name:spots[i][0]})
  route(car,journey(start,curb));sound(528,.17,.054,'sine',870)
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
