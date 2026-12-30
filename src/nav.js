// Real-Polatlı Road-Graph A* Navigation + GTA V Style Crisp Tactical Radar & Interactive Full-Bleed Polatlı Atlas
import {badges} from './atlas'
import {mall,mallMap} from './mall'
import {footprints} from './city'
import {call} from './dispatch'
import {rides,traffic} from './vehicles'
import {clamp,PI} from './scene'
import {WORLD,LANDMARKS,DISTRICTS,OSM_ROADS,OSM_RAILS,OSM_PARKS,OSM_BUILDINGS,OSM_COURTYARDS,ROAD_NODES,ROAD_EDGES,ROAD_WIDTH,toLatLon} from './polatli-data'

export const roadAdj=ROAD_NODES.map(()=>[])
export function initRoute(){
 for(let i=0;i<roadAdj.length;i++)roadAdj[i].length=0
 for(const [a,b] of ROAD_EDGES){
  const d=Math.hypot(ROAD_NODES[a][0]-ROAD_NODES[b][0],ROAD_NODES[a][1]-ROAD_NODES[b][1])
  roadAdj[a].push([b,d]);roadAdj[b].push([a,d])
 }
}
export function nearestNode(x,z){
 let best=0,bestD=Infinity
 for(let i=0;i<ROAD_NODES.length;i++){
  const d=Math.hypot(ROAD_NODES[i][0]-x,ROAD_NODES[i][1]-z)
  if(d<bestD){bestD=d;best=i}
 }
 return best
}

export function path(x,z,goal){
 const s=nearestNode(x,z),e=nearestNode(goal[0],goal[1])
 const n=ROAD_NODES.length
 const gScore=new Float32Array(n).fill(Infinity)
 const prev=new Int32Array(n).fill(-1)
 const open=[[s,0]]
 gScore[s]=0
 while(open.length){
  let best=0
  for(let i=1;i<open.length;i++)if(open[i][1]<open[best][1])best=i
  const [u]=open[best];open[best]=open.at(-1);open.pop()
  if(u===e)break
  for(const [v,w] of roadAdj[u]){
   const ng=gScore[u]+w
   if(ng<gScore[v]){
    gScore[v]=ng;prev[v]=u
    const h=Math.hypot(ROAD_NODES[v][0]-ROAD_NODES[e][0],ROAD_NODES[v][1]-ROAD_NODES[e][1])
    open.push([v,ng+h])
   }
  }
 }
 const out=[[goal[0],goal[1]]]
 if(prev[e]!==-1||s===e){
  for(let k=e;k!==-1&&out.length<300;k=prev[k]){
   out.push(ROAD_NODES[k])
   if(k===s)break
  }
 }
 out.push([x,z])
 return out
}

export let pin=null
export const mapView={zoom:1.18,panX:20,panZ:0,filter:'all',sat:false}
let last=0,progress=[],heliRef=null,policeRef=null
export function setHeliRef(h){heliRef=h}
export function setPoliceRef(st){policeRef=st}
export function setPin(p){pin=p;last=0}
export function resetRoute(){last=0}

const WORLD_W=WORLD.maxX-WORLD.minX,WORLD_H=WORLD.maxZ-WORLD.minZ

// Renders BOTH the crisp GTA V Rectangular Radar Minimap AND the Full-Bleed Polatlı Atlas (Pause & Fullscreen Map)!
export function mapDraw(c,p,yaw,goal,full=false){
 if(mall.active&&!full)return mallMap(c,p)
 const w=c.canvas.width,h=c.canvas.height
 const baseScale=Math.max(w/(WORLD_W+20),h/(WORLD_H+20))
 const scale=full?baseScale*mapView.zoom:3.25
 const rot=full?0:yaw
 if(!last||performance.now()-last>420){
  last=performance.now();progress=[goal,pin].map(g=>g?path(p.x,p.z,g):[])
 }
 const cx=full?mapView.panX:p.x,cz=full?mapView.panZ:p.z
 const loc=(x,z)=>[w*.5+scale*((x-cx)*Math.cos(rot)-(z-cz)*Math.sin(rot)),h*.5+scale*((x-cx)*Math.sin(rot)+(z-cz)*Math.cos(rot))]

 // 1. Authentic GTA V Slate-Charcoal / Satellite Base (ZERO empty black gutters!)
 c.fillStyle=mapView.sat?'#232c24':'#313840';c.fillRect(0,0,w,h)

 function polyLine(list,col,lw,dash=null){
  if(list.length<2)return
  c.save();c.beginPath();c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round'
  if(dash)c.setLineDash(dash)
  c.moveTo(...loc(list[0][0],list[0][1]))
  for(let i=1;i<list.length;i++)c.lineTo(...loc(list[i][0],list[i][1]))
  c.stroke();c.restore()
 }
 function dot(x,z,r,col){c.fillStyle=col;c.beginPath();c.arc(...loc(x,z),r,0,PI*2);c.fill()}

 // 2. World-space Polatlı Landmass, Parks, Courtyards, Lake & 2,050 Oriented Buildings!
 c.save();c.translate(w/2,h/2);c.rotate(rot);c.scale(scale,scale);c.translate(-cx,-cz)
 // Polatlı urban block base
 c.fillStyle=mapView.sat?'#2b352c':'#414a54'
 c.fillRect(WORLD.minX-120,WORLD.minZ-120,WORLD_W+240,WORLD_H+240)
 c.fillStyle=mapView.sat?'#323c33':'#4d5762'
 c.fillRect(WORLD.minX,WORLD.minZ,WORLD_W,WORLD_H)

 // Real OSM Parks + Green Apartment Courtyards + 13 Eylül Parkı
 c.fillStyle=mapView.sat?'#345c3c':'#3c694c'
 for(const [,pts] of OSM_PARKS){
  c.beginPath();pts.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath();c.fill()
 }
 for(const [gx,gz,gw,gd] of OSM_COURTYARDS)c.fillRect(gx-gw/2,gz-gd/2,gw,gd)
 const pk=LANDMARKS.park;c.fillRect(pk.x-22,pk.z-20,44,40)
 // Sakarya Göleti water basin
 const gl=LANDMARKS.golet
 c.fillStyle='#2a7496';c.fillRect(gl.x-28,gl.z-28,56,56)
 // Cumhuriyet Meydanı plaza
 const my=LANDMARKS.meydan
 c.fillStyle=mapView.sat?'#474e52':'#616c78';c.fillRect(my.x-17,my.z-15,34,30)

 // Crisp GTA V Architectural Building Footprints!
 for(const [x,z,bw,bd,yaw,,kind] of OSM_BUILDINGS){
  c.save();c.translate(x,z);c.rotate(-yaw)
  c.fillStyle=kind===2?'#444c54':kind===1?(mapView.sat?'#615246':'#6f7b87'):(mapView.sat?'#524840':'#616d79')
  c.fillRect(-bw/2,-bd/2,bw,bd)
  c.strokeStyle='rgba(15,20,26,0.45)';c.lineWidth=.5;c.strokeRect(-bw/2,-bd/2,bw,bd)
  c.restore()
 }
 c.fillStyle='#788592'
 for(const [x,z,bw,bd,yaw] of footprints){if(!yaw)c.fillRect(x-bw/2,z-bd/2,bw,bd)}
 const hp=LANDMARKS.helipad
 c.fillStyle='#232a34';c.fillRect(hp.x-9,hp.z-9,18,18)
 c.strokeStyle='#ffd547';c.lineWidth=1.4;c.strokeRect(hp.x-8,hp.z-8,16,16)
 c.restore()

 // 3. GTA V Crisp Road Hierarchy (Dark Outline + Clean Asphalt/White/Highway Gold Centerline!)
 const roadCol=mapView.sat?['#56626e','#808f9e','#bcc8d4','#e6aa42']:['#21272e','#181d23','#12161c','#f0b443']
 const roadBorder=mapView.sat?['#1a222b','#151c24','#151c24','#3d290c']:['#8d99a6','#a6b3bf','#d7e1eb','#4a3310']
 for(let pass=0;pass<2;pass++){
  for(const [cls,,pts] of OSM_ROADS){
   const lw=Math.max(1.4,scale*(ROAD_WIDTH[cls]*(full?.52:.62)))
   polyLine(pts,pass===0?roadBorder[cls]:roadCol[cls],pass===0?lw+2.2:lw)
  }
 }

 // 4. Real TCDD Polatlı Railway Line
 for(const pts of OSM_RAILS){
  polyLine(pts,'#11161d',Math.max(2.6,scale*2.6))
  polyLine(pts,'#dbe4ee',Math.max(1.5,scale*1.35),[7,7])
 }

 // 5. All 11 Real Polatlı Neighborhood Labels (Şehitlik, Fatih, Kurtuluş, Zafer, Cumhuriyet, Gazi, Yeni, İstiklal, Kartaltepe...)
 if(full){
  c.save();c.textAlign='center'
  const dfs=Math.max(11,Math.min(18,scale*12.5))
  c.font='800 '+dfs+'px Segoe UI'
  for(const [dn,dx,dz] of DISTRICTS){
   const [ax,ay]=loc(dx,dz)
   c.fillStyle='rgba(255,255,255,0.68)';c.strokeStyle='rgba(8,11,16,0.88)';c.lineWidth=3.5
   c.strokeText(dn.toLocaleUpperCase('tr'),ax,ay);c.fillText(dn.toLocaleUpperCase('tr'),ax,ay)
  }
  c.restore()
 }

 // 6. GTA V GPS Navigation Routes (Purple/Cyan Waypoint, Gold Mission!)
 for(const [i,road] of progress.entries()){
  polyLine(road,'#070c14',full?8:12)
  polyLine(road,i?'#b44dff':'#ffcc39',full?4.6:7.5)
 }

 // 7. Live Nearby Traffic, Owned Vehicles & Helicopter
 if(!full)for(const v of traffic){
  if(!v.root.visible||v.taken||v.root.position.distanceTo(p)>68)continue
  const [a,b]=loc(v.root.position.x,v.root.position.z)
  c.save();c.translate(a,b);c.rotate(rot-v.yaw);c.fillStyle='#96a5b5';c.fillRect(-3,-6.5,6,13);c.restore()
 }
 for(const v of [...rides,...traffic.filter(o=>o.taken)]){
  const [a,b]=loc(v.root.position.x,v.root.position.z)
  c.save();c.translate(a,b);c.fillStyle='#0e141c';c.beginPath();c.arc(0,0,full?8:12,0,PI*2);c.fill()
  c.strokeStyle='#ffffff';c.lineWidth=1.5;c.stroke()
  c.fillStyle='#ffffff';c.font='bold '+(full?10:15)+'px Segoe UI';c.textAlign='center';c.fillText(v.bike?'M':'A',0,full?3.5:5);c.restore()
 }
 if(heliRef){
  const [a,b]=loc(heliRef.root.position.x,heliRef.root.position.z)
  c.save();c.translate(a,b);c.fillStyle='#ffd547';c.beginPath();c.arc(0,0,full?10:13,0,PI*2);c.fill()
  c.fillStyle='#0c1522';c.font='bold '+(full?12:16)+'px Segoe UI';c.textAlign='center';c.fillText('H',0,full?4:5.5);c.restore()
 }

 // 8. Mission Goal Diamond, Waypoint Pin & POI Badges
 if(goal){
  const [a,b]=loc(goal[0],goal[1])
  c.save();c.translate(a,b);c.rotate(PI/4);c.fillStyle='#0a0e14';c.fillRect(-10,-10,20,20);c.fillStyle='#ffcf35';c.fillRect(-7.5,-7.5,15,15);c.restore()
 }
 if(pin){dot(...pin,10,'#0b111a');dot(...pin,7,'#c466ff')}
 badges(c,loc,full,p,full?mapView.filter:'all')

 // Uber Dispatch Live Marker
 if(call.car){
  let pt=call.phase==='ride'?call.destination:call.curb
  if(call.phase==='ride')polyLine(call.path.map(v=>[v.x,v.z]),'#5cffe5',full?4:7)
  if(call.phase==='coming')dot(call.car.root.position.x,call.car.root.position.z,9,'#ecfffe')
  dot(pt.x,pt.z,full?11:16,'#0e2032');dot(pt.x,pt.z,full?7.5:11,'#70ffd8')
 }

 // GTA V Minimap North Indicator tucked cleanly on perimeter
 if(!full){
  let a=clamp(w/2+Math.sin(yaw)*(w/2-22),20,w-20),b=clamp(h/2-Math.cos(yaw)*(h/2-22),20,h-20)
  c.fillStyle='#090d14';c.beginPath();c.arc(a,b,15,0,PI*2);c.fill();c.strokeStyle='#ffffffcc';c.lineWidth=2;c.stroke()
  c.font='bold 17px Segoe UI';c.textAlign='center';c.fillStyle='#ffffff';c.fillText('K',a,b+6)
 }

 // Police Cruisers & Officers Blips + Search Cones during Active Chase (GTA V Red/Blue Flash!)
 if(policeRef?.heat){
  const ph=Math.floor(performance.now()/240)%2
  const copCol=ph?'#2e7dff':'#ff2942'
  const drawCop=(vx,vz,vyaw,hasCone)=>{
   const [ax,ay]=loc(vx,vz)
   if(hasCone){
    c.save();c.translate(ax,ay);c.rotate(rot-vyaw)
    c.fillStyle='rgba(75,155,255,0.22)';c.beginPath();c.moveTo(0,0);c.arc(0,0,scale*36,PI*.25,PI*.75);c.closePath();c.fill()
    c.restore()
   }
   c.fillStyle='#090d14';c.beginPath();c.arc(ax,ay,full?5.5:7.5,0,PI*2);c.fill()
   c.fillStyle=copCol;c.beginPath();c.arc(ax,ay,full?3.8:5.2,0,PI*2);c.fill()
  }
  const mc=policeRef.cop
  if(mc?.root.visible&&!mc.taken)drawCop(mc.root.position.x,mc.root.position.z,mc.yaw||0,true)
  if(policeRef.support?.units){
   for(const u of policeRef.support.units){
    if(!u.live||u.agent.dead)continue
    const vp=u.mode==='foot'?u.agent.root.position:u.car?.root.position
    const vy=u.mode==='foot'?u.agent.root.rotation.y:(u.car?.yaw||0)
    if(vp)drawCop(vp.x,vp.z,vy,u.mode==='foot'||!policeRef.search)
   }
  }
  if(policeRef.support?.heli?.visible){
   const hp2=policeRef.support.heli.position,[hx,hy]=loc(hp2.x,hp2.z)
   c.fillStyle=copCol;c.beginPath();c.arc(hx,hy,full?6.5:8.5,0,PI*2);c.fill()
   c.strokeStyle='#ffffff';c.lineWidth=1.5;c.stroke()
  }
 }

 // Crisp GTA V Player Directional Arrow
 c.save();c.translate(...loc(p.x,p.z));c.rotate(rot-yaw)
 c.beginPath();c.moveTo(0,-19);c.lineTo(13,14);c.lineTo(0,7);c.lineTo(-13,14);c.closePath()
 c.fillStyle='#ffffff';c.strokeStyle='#070a0f';c.lineWidth=4.5;c.stroke();c.fill();c.restore()
}

export function pointAt(canvas,e){
 const r=canvas.getBoundingClientRect()
 const baseScale=Math.max(r.width/(WORLD_W+20),r.height/(WORLD_H+20))
 const s=baseScale*mapView.zoom
 const wx=clamp((e.clientX-r.left-r.width/2)/s+mapView.panX,WORLD.minX+8,WORLD.maxX-8)
 const wz=clamp((e.clientY-r.top-r.height/2)/s+mapView.panZ,WORLD.minZ+8,WORLD.maxZ-8)
 return [wx,wz]
}
export function gpsReadout(x,z){
 const [lat,lon]=toLatLon(x,z)
 return lat.toFixed(4)+'°N  •  '+lon.toFixed(4)+'°E'
}
