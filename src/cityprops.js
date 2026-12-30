import * as T from 'three'
import {scene,group,part,box,post,spire,label,rounded,PI,canvas,rand,pick,shadow} from './scene'
import {coach} from './coach'
import {coated} from './film'
import {spots} from './mall'
import {colors} from './atlas'
import {walker} from './people'
const wheelGeo=new T.CylinderGeometry(.352,.352,.24,20),rimGeo=new T.CylinderGeometry(.23,.23,.255,16)

const signals=[],beacons=[],birds=[],fountainJets=[]

function trafficLight(x,z,yaw){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 const dark=0x232d37
 part(g,0,2.75,0,.15,5.5,.15,dark)
 part(g,0,.22,0,.36,.44,.36,dark)
 part(g,1.35,5.3,0,2.7,.13,.13,dark)
 part(g,2.25,4.95,0,.36,1.02,.28,0x161c24)
 const mk=(y,c)=>{
  const m=new T.MeshBasicMaterial({color:c})
  part(g,2.25,y,.15,.19,.19,.04,m)
  part(g,2.25,y,-.15,.19,.19,.04,m)
  return m
 }
 signals.push({r:mk(5.26,0xff2d2d),y:mk(4.95,0xffb82e),g:mk(4.64,0x27e87a),phase:(Math.abs(Math.round(x+z))%2)*Math.PI})
}

function zebraCrosswalk(cx,cz){
 // Crisp painted pedestrian crosswalks on north/south & east/west arms of intersections
 const stripe=0xf2ece0
 for(let i=-2;i<=2;i++){
  box(cx+i*1.65,.026,cz+8.2,.72,.012,2.6,stripe)
  box(cx+i*1.65,.026,cz-8.2,.72,.012,2.6,stripe)
  box(cx+8.4,.026,cz+i*1.65,2.6,.012,.72,stripe)
  box(cx-8.4,.026,cz+i*1.65,2.6,.012,.72,stripe)
 }
}

function busStop(x,z,yaw){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 const steel=0x273644,glass=new T.MeshPhysicalMaterial({color:0x8ab8cc,transparent:true,opacity:.42,roughness:.15,depthWrite:false})
 part(g,0,2.42,0,4.2,.12,1.55,steel)
 part(g,0,2.52,.72,4.2,.24,.1,0xf4ba33)
 for(const s of [-1.95,0,1.95])part(g,s,1.2,-.68,.1,2.4,.1,steel)
 part(g,0,1.2,-.7,3.9,2.1,.04,glass)
 part(g,1.95,1.2,0,.04,2.1,1.3,glass)
 part(g,-.4,.46,-.32,2.4,.08,.45,0xb87642)
 for(const s of [-1.3,.5])part(g,s,.23,-.32,.08,.46,.38,steel)
 part(g,1.92,1.35,0,.08,1.25,.85,0x192a3d)
 part(g,1.87,1.35,0,.02,1.08,.7,new T.MeshBasicMaterial({color:0xddecf4}))
 const txt=canvas(256,64,c=>{c.fillStyle='#142538';c.fillRect(0,0,256,64);c.fillStyle='#ffcf44';c.font='bold 34px Segoe UI';c.textAlign='center';c.fillText('EGO  •  DURAK',128,44)})
 const sign=new T.Mesh(new T.PlaneGeometry(2.1,.45),new T.MeshBasicMaterial({map:txt}))
 sign.position.set(0,2.78,.72);g.add(sign)
}

function kiosk(x,z,title,col){
 const g=group(scene,x,0,z)
 part(g,0,1.18,0,2.6,2.36,1.8,0xede3cf)
 part(g,0,.55,.92,2.55,1.1,.1,col)
 part(g,0,1.65,.91,2.2,.85,.06,0x2a3b48)
 for(let i=-3;i<=3;i++)part(g,i*.38,2.28,1.12,.38,.12,.85,i%2?0xffffff:col).rotation.x=.32
 part(g,0,2.48,0,2.9,.22,2.1,col)
 const t=canvas(256,64,c=>{c.fillStyle='#162436';c.fillRect(0,0,256,64);c.fillStyle='#ffe287';c.font='bold 38px Segoe UI';c.textAlign='center';c.fillText(title,128,45)})
 const m=new T.Mesh(new T.PlaneGeometry(2.4,.52),new T.MeshBasicMaterial({map:t}))
 m.position.set(0,2.76,.96);g.add(m)
}

function bazaarStall(x,z,yaw,title,col){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 for(const sx of [-1.45,1.45])for(const sz of [-.8,.8])part(g,sx,1.25,sz,.09,2.5,.09,0x523929)
 for(let i=-3;i<=3;i++)part(g,i*.44,2.52,0,.44,.12,2.1,i%2?0xfff6e5:col)
 part(g,0,.78,.2,2.9,.76,1.1,0x8c5a37)
 // Colorful fruit/goods crates
 for(let j=-2;j<=2;j++)part(g,j*.52,1.26,.25,.42,.22,.62,[0xe8513c,0xf4be33,0x4da852,0xf08c3a,0xd84b82][(j+4)%5])
 const t=canvas(256,56,c=>{c.fillStyle='#182433';c.fillRect(0,0,256,56);c.fillStyle='#ffe394';c.font='bold 32px Segoe UI';c.textAlign='center';c.fillText(title,128,40)})
 const m=new T.Mesh(new T.PlaneGeometry(2.5,.44),new T.MeshBasicMaterial({map:t}))
 m.position.set(0,2.82,.95);g.add(m)
}

function taxiStand(x,z){
 const g=group(scene,x,0,z)
 part(g,0,1.25,0,2.4,2.5,2.2,0xf4be2a)
 part(g,0,1.5,1.12,1.8,.95,.05,0x274052)
 part(g,0,2.6,0,2.7,.28,2.5,0x162230)
 const t=canvas(256,64,c=>{c.fillStyle='#162230';c.fillRect(0,0,256,64);c.fillStyle='#ffd646';c.font='bold 36px Segoe UI';c.textAlign='center';c.fillText('POLATLI TAKSİ',128,44)})
 const m=new T.Mesh(new T.PlaneGeometry(2.6,.56),new T.MeshBasicMaterial({map:t}))
 m.position.set(0,2.95,1.25);g.add(m)
}

function stringLights(x1,z1,x2,z2,y=4.9){
 const n=9
 for(let i=0;i<=n;i++){
  const f=i/n,x=x1+(x2-x1)*f,z=z1+(z2-z1)*f,sag=Math.sin(f*PI)*.55
  const bulb=part(scene,x,y-sag,z,.14,.14,.14,new T.MeshBasicMaterial({color:i%2?0xffe08a:0xff8ae2}))
  bulb.castShadow=false
 }
}

function billboard(x,z,yaw,title,sub,bg,accent){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 const steel=0x26313c
 part(g,0,3.2,0,.38,6.4,.38,steel)
 part(g,0,6.6,0,9.4,3.8,.32,0x141d29)
 const tex=canvas(512,210,c=>{
  const gr=c.createLinearGradient(0,0,512,210);gr.addColorStop(0,bg);gr.addColorStop(1,'#0d1626')
  c.fillStyle=gr;c.fillRect(0,0,512,210)
  c.strokeStyle=accent;c.lineWidth=10;c.strokeRect(10,10,492,190)
  c.fillStyle=accent;c.font='bold 58px Segoe UI';c.textAlign='center';c.fillText(title,256,105)
  c.fillStyle='#f4f6fa';c.font='600 28px Segoe UI';c.fillText(sub,256,158)
 })
 const faceMat=new T.MeshBasicMaterial({map:tex})
 for(const s of [-1,1]){
  const m=new T.Mesh(new T.PlaneGeometry(9,3.45),faceMat)
  m.position.set(0,6.6,.18*s);if(s<0)m.rotation.y=PI;g.add(m)
 }
}

function planter(x,z){
 box(x,.28,z,1.3,.56,1.3,0xb4a490)
 box(x,.54,z,1.08,.08,1.08,0x493829)
 rounded(scene,x,.86,z,.92,.72,.92,0x477d49)
 for(const [dx,dz,c] of [[-.22,.18,0xe6514b],[.22,-.16,0xf7c948],[.05,.24,0xec6db4],[-.18,-.2,0xff8c42]]){
  part(scene,x+dx,1.18,z+dz,.14,.14,.14,c)
 }
}

function trashBin(x,z){
 post(x,.45,z,.46,.82,.46,0x27404f)
 post(x,.88,z,.52,.1,.52,0x1d2d38)
}

function parkedCar(x,z,yaw,col){
 const root=group(scene,x,.033,z);root.rotation.y=yaw
 const body=group(root)
 shadow(root,2.7,5.4)
 coach(body,coated(col),true)
 for(const sx of [-.877,.877])for(const sz of [-1.427,1.427]){
  part(body,sx,.355,sz,1,1,1,0x1c2028,wheelGeo).rotation.z=PI/2
  part(body,sx,.355,sz,1,1,1,0xc6ccd2,rimGeo).rotation.z=PI/2
 }
}

function cafeTable(x,z,col){
 post(x,.42,z,.08,.84,.08,0x2c3640)
 post(x,.86,z,1.1,.07,1.1,0xbe8955)
 post(x,1.55,z,.04,2.2,.04,0x2c3640)
 spire(x,2.56,z,2.35,.55,2.35,col)
}

function venueBeacon(name,x,z,hex){
 const col=new T.Color(hex)
 const g=group(scene,x,0,z)
 const ring=new T.Mesh(new T.RingGeometry(.65,.92,32),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}))
 ring.rotation.x=-PI/2;ring.position.y=.075;g.add(ring)
 const beam=new T.Mesh(new T.CylinderGeometry(.12,.68,6.2,20,1,true),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 beam.position.y=3.1;g.add(beam)
 const gem=new T.Mesh(new T.OctahedronGeometry(.42,0),new T.MeshBasicMaterial({color:col}))
 gem.position.y=2.85;g.add(gem)
 const badgeTex=canvas(340,78,c=>{
  c.fillStyle='rgba(10,18,30,0.9)';c.beginPath();c.roundRect(4,4,332,70,12);c.fill()
  c.strokeStyle=hex;c.lineWidth=4;c.stroke()
  c.fillStyle='#ffffff';c.font='bold 29px Segoe UI';c.textAlign='center';c.textBaseline='middle';c.fillText(name,170,39,306)
 })
 const tag=new T.Sprite(new T.SpriteMaterial({map:badgeTex,transparent:true,depthWrite:false}))
 tag.position.set(0,3.92,0);tag.scale.set(3.6,.84,1);g.add(tag)
 beacons.push({g,ring,beam,gem,tag,x,z})
}

function createBirds(){
 const wingMat=new T.MeshBasicMaterial({color:0x222936,side:T.DoubleSide})
 for(let i=0;i<14;i++){
  const g=group(scene)
  const lw=new T.Mesh(new T.PlaneGeometry(.45,.16),wingMat);lw.position.x=-.22;lw.rotation.x=-PI/2;g.add(lw)
  const rw=new T.Mesh(new T.PlaneGeometry(.45,.16),wingMat);rw.position.x=.22;rw.rotation.x=-PI/2;g.add(rw)
  birds.push({g,lw,rw,cx:(i%3-1)*95-20,cz:70+Math.floor(i/3)*48,r:24+rand()*34,h:17+rand()*16,sp:.18+rand()*.16,ph:rand()*6.28})
 }
}

function createFountainJets(){
 // Sparkling water jets in 13 Eylül Parkı fountain (u=-120, z=102 => x = -120 - 102*0.28 = -148.56)
 const fx=-148.56,fz=102
 const mat=new T.MeshBasicMaterial({color:0xaeeeff,transparent:true,opacity:.68})
 for(let i=0;i<8;i++){
  const a=i*PI/4
  const jet=new T.Mesh(new T.CylinderGeometry(.06,.14,1.9,8),mat)
  jet.position.set(fx+Math.cos(a)*1.35,2.2,fz+Math.sin(a)*1.35)
  scene.add(jet);fountainJets.push({jet,phase:i*.8})
 }
}

export function populateCity(){
 // 1. Animated traffic lights + Zebra crosswalks at central intersections
 for(const z of [68,136,204]){
  for(const u of [-80,0,80]){
   const x=u-.28*z
   trafficLight(x+9.2,z+9.2,PI)
   trafficLight(x-9.2,z-9.2,0)
   zebraCrosswalk(x,z)
  }
 }
 // 2. EGO / Polatlı Bus Stops along main boulevards + waiting NPCs
 const stops=[
  [18,59.5,0],[-96,59.5,0],[112,127.5,0],[-12,127.5,0],
  [92,195.5,0],[-68,195.5,0],[15,263.5,0],[-105,263.5,0]
 ]
 for(const [x,z,yaw] of stops){
  busStop(x,z,yaw)
  walker(x-.6,z+.65,0,0)
 }
 // 3. Street kiosks, Çarşı bazaar stalls & Taxi stands
 kiosk(24,151,'SİMİTÇİ',0xc9422e)
 kiosk(-32,90,'GAZETE',0x2a6a7d)
 kiosk(129,185,'BÜFE 06',0xc77e28)
 kiosk(-126,112,'KAHVE',0x4c6b42)
 bazaarStall(18,156,0,'MANAV',0x3d8b4d)
 bazaarStall(56,151,PI,'BAHARAT',0xc96c2b)
 bazaarStall(-66,94,0,'ÇİÇEKÇİ',0xc94476)
 taxiStand(-38,94)
 taxiStand(126,192)
 // 4. Warm evening café string lights across Çarşı & Kültür Merkezi
 stringLights(22,155,54,155,5.1)
 stringLights(64,183,94,183,5.2)
 stringLights(77,284,99,284,4.8)
 // 5. City Billboards overlooking avenues
 billboard(98,58,PI*.15,'NEON 06','GECE KULÜBÜ • GÜNEY BULVARI','#2c1147','#ff6df2')
 billboard(-94,126,-PI*.12,'KARTALTEPE AVM','MODA • KAFE • SİNEMA','#11394a','#ffcf44')
 billboard(12,194,PI*.08,'OVA FM 98.4','POLATLI’NIN SESİ • V İLE DİNLE','#172844','#5ff2d6')
 billboard(-114,262,0,'SON DURAK SERVİS','YAKIT • BOYA • PLAKA • MODİFİYE','#421c18','#ffb147')
 billboard(-164,225,PI*.2,'SANAYİ 06','MERT’İN YERALTI HATTI','#2c1016','#ff6647')
 // 6. Sidewalk planters, trash bins & café umbrellas
 for(const z of [59.8,76.2,127.8,144.2,195.8,212.2]){
  for(const u of [-130,-48,34,114]){
   const x=u-.28*z
   if(Math.abs(x-155)<24&&z>140&&z<192)continue
   planter(x,z)
   trashBin(x+2.4,z)
  }
 }
 for(const [x,z,c] of [[25,157,0xc94b36],[31,157,0x2c6b78],[47,157,0xd89c36],[66,184,0x2b6e61],[72,184,0xc94b36],[90,184,0x375580],[44,-9,0x2e6f78],[64,-9,0xd89a38]]){
  cafeTable(x,z,c)
 }
 // 7. Curbside parked realistic sedans (away from active lanes & QA spawn zones)
 const parked=[
  [124,179,PI*.5,0x3d5b76],[124,172,PI*.5,0xba4337],[124,165,PI*.5,0xd8ccba],
  [-74,89,0,0x4c6252],[-80,89,0,0xd6a638],
  [58,280,PI*.5,0x364a63],[112,280,PI*.5,0x8d3a3a],[-76,280,PI*.5,0x4e555e],
  [76,58,PI*.5,0x2d4a5e],[-34,144,PI*.5,0xb86637],[12,213,PI*.5,0x486452],
  [-116,94,PI*.5,0xf4be2a],[14,146,0,0x325870],[-158,242,PI*.5,0x242834]
 ]
 for(const [x,z,yaw,col] of parked)parkedCar(x,z,yaw,col)

 // 8. Living sky birds + 13 Eylül Parkı animated fountain jets
 createBirds();createFountainJets()

 // 9. Crisp Floating 3D World Icons / Beacons for Polatlı venues & Mission hubs
 const landmarkBeacons=[
  ['KARTALTEPE AVM',155,186,colors.bag],
  ['NEON 06 KULÜP',88,281,colors.club],
  ['SON DURAK SERVİS',-140,281,colors.gear],
  ['ÇATI KATI',-40,281,'#6ee8d8'],
  ['POLATLI BANK',45,281,colors.cart],
  ['SPOR 06',130,281,colors.target],
  ['PLATO 06 POLİGON',-90,179,colors.target],
  ['AYAZIM KAFE',54,-10.8,colors.cup],
  ['GİZLİ GARAJ • İLLEGAL',244,172,'#ff6647'],
  ['SANAYİ • MERT İŞLERİ',-187,252,'#ff6b4a'],
  ['GÖLET İSKELE',215,224,'#4fe6f5']
 ]
 for(const [n,x,z,c] of landmarkBeacons)venueBeacon(n,x,z,c)
}

export function cityPropsStep(t,p,hideBeacons=false){
 // Cycle traffic lights cleanly
 for(const s of signals){
  const cyc=(t+s.phase)%13.5
  s.g.color.setHex(cyc<6?0x27f282:0x0c2416)
  s.y.color.setHex(cyc>=6&&cyc<7.5?0xffc436:0x2b200c)
  s.r.color.setHex(cyc>=7.5?0xff3232:0x2b0e0e)
 }
 // Animate gliding bird flock overhead
 for(const b of birds){
  const a=t*b.sp+b.ph
  b.g.position.set(b.cx+Math.cos(a)*b.r,b.h+Math.sin(t*1.2+b.ph)*1.8,b.cz+Math.sin(a)*b.r)
  b.g.rotation.y=-a
  const flap=Math.sin(t*9+b.ph*3)*.45
  b.lw.rotation.z=flap;b.rw.rotation.z=-flap
 }
 // Animate fountain water jets
 for(const f of fountainJets){
  const s=.75+.42*Math.sin(t*4.5+f.phase)
  f.jet.scale.set(1,s,1)
  f.jet.position.y=1.65+s*.55
 }
 // Animate venue beacons smoothly based on distance to player
 for(const b of beacons){
  const d=Math.hypot(p.x-b.x,p.z-b.z)
  const vis=!hideBeacons&&d<82&&d>2.4
  b.g.visible=vis
  if(!vis)continue
  b.gem.rotation.y=t*2.1
  b.gem.position.y=2.85+.22*Math.sin(t*2.8+b.x)
  b.ring.scale.setScalar(.92+.12*Math.sin(t*3.2))
  const fade=Math.min(1,Math.max(0,(d-2.4)/5))*Math.min(1,Math.max(0,(82-d)/18))
  b.beam.material.opacity=.15*fade
  b.tag.material.opacity=.94*fade
 }
}
