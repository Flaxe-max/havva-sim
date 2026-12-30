// Living Real-Polatlı Street Furniture, Animated Traffic Signals, 58 Curbside Parked Cars, Sky Birds & Venue Beacons
import * as T from 'three'
import {scene,group,part,box,post,spire,rounded,PI,canvas,rand} from './scene'
import {coach} from './coach'
import {coated} from './film'
import {colors} from './atlas'
import {walker} from './people'
import {vehicle,traffic,parked} from './vehicles'
import {LANDMARKS,OSM_PARKED,OSM_BUS_STOPS,OSM_SIGNALS} from './polatli-data'

const wheelGeo=new T.CylinderGeometry(.352,.352,.24,18),rimGeo=new T.CylinderGeometry(.23,.23,.255,14)
export const signals=[]
const beacons=[],birds=[],fountainJets=[]

function trafficLight(x,z,yaw){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 const dark=0x232d37
 part(g,0,2.75,0,.15,5.5,.15,dark);part(g,0,.22,0,.36,.44,.36,dark)
 part(g,1.35,5.3,0,2.7,.13,.13,dark);part(g,2.25,4.95,0,.36,1.02,.28,0x161c24)
 const mk=(y,c)=>{const m=new T.MeshBasicMaterial({color:c});part(g,2.25,y,.15,.19,.19,.04,m);part(g,2.25,y,-.15,.19,.19,.04,m);return m}
 signals.push({x,z,r:mk(5.26,0xff2d2d),y:mk(4.95,0xffb82e),g:mk(4.64,0x27e87a),phase:(Math.abs(Math.round(x+z))%2)*Math.PI,red:false})
}

function busStop(x,z,yaw){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 const steel=0x273644,glass=new T.MeshPhysicalMaterial({color:0x8ab8cc,transparent:true,opacity:.42,roughness:.15,depthWrite:false})
 part(g,0,2.42,0,4.2,.12,1.55,steel);part(g,0,2.52,.72,4.2,.24,.1,0xf4ba33)
 for(const s of [-1.95,0,1.95])part(g,s,1.2,-.68,.1,2.4,.1,steel)
 part(g,0,1.2,-.7,3.9,2.1,.04,glass);part(g,-.4,.46,-.32,2.4,.08,.45,0xb87642)
 const txt=canvas(256,64,c=>{c.fillStyle='#142538';c.fillRect(0,0,256,64);c.fillStyle='#ffcf44';c.font='bold 34px Segoe UI';c.textAlign='center';c.fillText('EGO  •  DURAK',128,44)})
 const sign=new T.Mesh(new T.PlaneGeometry(2.1,.45),new T.MeshBasicMaterial({map:txt}));sign.position.set(0,2.78,.72);g.add(sign)
}

function kiosk(x,z,title,col){
 const g=group(scene,x,0,z)
 part(g,0,1.18,0,2.6,2.36,1.8,0xede3cf);part(g,0,.55,.92,2.55,1.1,.1,col);part(g,0,1.65,.91,2.2,.85,.06,0x2a3b48)
 for(let i=-3;i<=3;i++)part(g,i*.38,2.28,1.12,.38,.12,.85,i%2?0xffffff:col).rotation.x=.32
 part(g,0,2.48,0,2.9,.22,2.1,col)
 const t=canvas(256,64,c=>{c.fillStyle='#162436';c.fillRect(0,0,256,64);c.fillStyle='#ffe287';c.font='bold 38px Segoe UI';c.textAlign='center';c.fillText(title,128,45)})
 const m=new T.Mesh(new T.PlaneGeometry(2.4,.52),new T.MeshBasicMaterial({map:t}));m.position.set(0,2.76,.96);g.add(m)
}

function bazaarStall(x,z,yaw,title,col){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 for(const sx of [-1.45,1.45])for(const sz of [-.8,.8])part(g,sx,1.25,sz,.09,2.5,.09,0x523929)
 for(let i=-3;i<=3;i++)part(g,i*.44,2.52,0,.44,.12,2.1,i%2?0xfff6e5:col)
 part(g,0,.78,.2,2.9,.76,1.1,0x8c5a37)
 for(let j=-2;j<=2;j++)part(g,j*.52,1.26,.25,.42,.22,.62,[0xe8513c,0xf4be33,0x4da852,0xf08c3a,0xd84b82][(j+4)%5])
 const t=canvas(256,56,c=>{c.fillStyle='#182433';c.fillRect(0,0,256,56);c.fillStyle='#ffe394';c.font='bold 32px Segoe UI';c.textAlign='center';c.fillText(title,128,40)})
 const m=new T.Mesh(new T.PlaneGeometry(2.5,.44),new T.MeshBasicMaterial({map:t}));m.position.set(0,2.82,.95);g.add(m)
}

function taxiStand(x,z){
 const g=group(scene,x,0,z)
 part(g,0,1.25,0,2.4,2.5,2.2,0xf4be2a);part(g,0,1.5,1.12,1.8,.95,.05,0x274052);part(g,0,2.6,0,2.7,.28,2.5,0x162230)
 const t=canvas(256,64,c=>{c.fillStyle='#162230';c.fillRect(0,0,256,64);c.fillStyle='#ffd646';c.font='bold 36px Segoe UI';c.textAlign='center';c.fillText('POLATLI TAKSİ',128,44)})
 const m=new T.Mesh(new T.PlaneGeometry(2.6,.56),new T.MeshBasicMaterial({map:t}));m.position.set(0,2.95,1.25);g.add(m)
}

function stringLights(x1,z1,x2,z2,y=5.0){
 for(let i=0;i<=8;i++){
  const f=i/8,x=x1+(x2-x1)*f,z=z1+(z2-z1)*f,sag=Math.sin(f*PI)*.5
  part(scene,x,y-sag,z,.14,.14,.14,new T.MeshBasicMaterial({color:i%2?0xffe08a:0xff8ae2})).castShadow=false
 }
}

function billboard(x,z,yaw,title,sub,bg,accent){
 const g=group(scene,x,0,z);g.rotation.y=yaw
 part(g,0,3.2,0,.38,6.4,.38,0x26313c);part(g,0,6.6,0,9.4,3.8,.32,0x141d29)
 const tex=canvas(512,210,c=>{
  const gr=c.createLinearGradient(0,0,512,210);gr.addColorStop(0,bg);gr.addColorStop(1,'#0d1626')
  c.fillStyle=gr;c.fillRect(0,0,512,210);c.strokeStyle=accent;c.lineWidth=10;c.strokeRect(10,10,492,190)
  c.fillStyle=accent;c.font='bold 56px Segoe UI';c.textAlign='center';c.fillText(title,256,105)
  c.fillStyle='#f4f6fa';c.font='600 28px Segoe UI';c.fillText(sub,256,158)
 })
 const faceMat=new T.MeshBasicMaterial({map:tex})
 for(const s of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(9,3.45),faceMat);m.position.set(0,6.6,.18*s);if(s<0)m.rotation.y=PI;g.add(m)}
}

function parkedCar(x,z,yaw,col){
 const v=vehicle(false,x,z,yaw,col,true)
 traffic.pop();parked.push(v)
 v.ai=false;v.parked=true;v.driverAlive=false;v.driver.visible=false
 v.speed=0;v.yaw=v.root.rotation.y=yaw;v.home=[x,z,yaw]
 v.name='Park Halindeki Araç'
 return v
}

function cafeTable(x,z,col){
 post(x,.42,z,.08,.84,.08,0x2c3640);post(x,.86,z,1.1,.07,1.1,0xbe8955)
 post(x,1.55,z,.04,2.2,.04,0x2c3640);spire(x,2.56,z,2.35,.55,2.35,col)
}

function venueBeacon(name,x,z,hex){
 const col=new T.Color(hex),g=group(scene,x,0,z)
 const ring=new T.Mesh(new T.RingGeometry(.68,.95,32),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}))
 ring.rotation.x=-PI/2;ring.position.y=.08;g.add(ring)
 const beam=new T.Mesh(new T.CylinderGeometry(.12,.68,6.2,20,1,true),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 beam.position.y=3.1;g.add(beam)
 const gem=new T.Mesh(new T.OctahedronGeometry(.42,0),new T.MeshBasicMaterial({color:col}));gem.position.y=2.85;g.add(gem)
 const badgeTex=canvas(340,78,c=>{
  c.fillStyle='rgba(8,14,24,0.92)';c.beginPath();c.roundRect(4,4,332,70,8);c.fill()
  c.strokeStyle=hex;c.lineWidth=4;c.stroke()
  c.fillStyle='#ffffff';c.font='bold 27px Segoe UI';c.textAlign='center';c.textBaseline='middle';c.fillText(name,170,39,308)
 })
 const tag=new T.Sprite(new T.SpriteMaterial({map:badgeTex,transparent:true,depthWrite:false}))
 tag.position.set(0,3.95,0);tag.scale.set(3.7,.85,1);g.add(tag)
 beacons.push({g,ring,beam,gem,tag,x,z})
}

function createBirds(){
 const wingMat=new T.MeshBasicMaterial({color:0x222936,side:T.DoubleSide})
 for(let i=0;i<18;i++){
  const g=group(scene)
  const lw=new T.Mesh(new T.PlaneGeometry(.46,.16),wingMat);lw.position.x=-.23;lw.rotation.x=-PI/2;g.add(lw)
  const rw=new T.Mesh(new T.PlaneGeometry(.46,.16),wingMat);rw.position.x=.23;rw.rotation.x=-PI/2;g.add(rw)
  birds.push({g,lw,rw,cx:(i%4-1.5)*130,cz:-120+Math.floor(i/4)*95,r:28+rand()*38,h:21+rand()*20,sp:.17+rand()*.16,ph:rand()*6.28})
 }
}

function createFountainJets(){
 const fx=LANDMARKS.park.x,fz=LANDMARKS.park.z
 const mat=new T.MeshBasicMaterial({color:0xaeeeff,transparent:true,opacity:.68})
 for(let i=0;i<8;i++){
  const a=i*PI/4,jet=new T.Mesh(new T.CylinderGeometry(.06,.14,1.9,8),mat)
  jet.position.set(fx+Math.cos(a)*1.35,2.2,fz+Math.sin(a)*1.35);scene.add(jet);fountainJets.push({jet,phase:i*.8})
 }
}

export function populateCity(){
 // 1. Programmatically Verified Sidewalk-Corner Traffic Signals (ZERO poles in middle of asphalt!)
 for(const [x,z,yaw] of OSM_SIGNALS)trafficLight(x,z,yaw)
 // 2. Programmatically Verified Sidewalk-Only EGO Bus Stops (facing street cleanly, ZERO road overlaps!)
 for(const [x,z,yaw] of OSM_BUS_STOPS){
  busStop(x,z,yaw)
  walker(x+Math.sin(yaw)*.85,z+Math.cos(yaw)*.85,0,0)
 }
 // 3. Street kiosks, Çarşı bazaar stalls & Polatlı Taxi stands
 kiosk(LANDMARKS.carsi.x-14,LANDMARKS.carsi.z+12,'SİMİTÇİ',0xc9422e)
 kiosk(LANDMARKS.gar.x+16,LANDMARKS.gar.z+12,'GAZETE',0x2a6a7d)
 kiosk(LANDMARKS.avm.x-24,LANDMARKS.avm.z+18,'BÜFE 06',0xc77e28)
 kiosk(LANDMARKS.park.x+18,LANDMARKS.park.z+14,'KAHVE',0x4c6b42)
 kiosk(LANDMARKS.lise.doorX-16,LANDMARKS.lise.doorZ+2,'KANTİN 06',0x2d6678)
 bazaarStall(LANDMARKS.carsi.x-8,LANDMARKS.carsi.z+14,0,'MANAV',0x3d8b4d)
 bazaarStall(LANDMARKS.carsi.x+14,LANDMARKS.carsi.z+14,PI,'BAHARAT',0xc96c2b)
 bazaarStall(LANDMARKS.meydan.x-14,LANDMARKS.meydan.z+14,0,'ÇİÇEKÇİ',0xc94476)
 taxiStand(LANDMARKS.gar.x-18,LANDMARKS.gar.z+12)
 taxiStand(LANDMARKS.avm.x-24,LANDMARKS.avm.z+24)
 // 4. Evening string lights across plazas
 stringLights(LANDMARKS.carsi.x-14,LANDMARKS.carsi.z+15,LANDMARKS.carsi.x+14,LANDMARKS.carsi.z+15,5.1)
 stringLights(LANDMARKS.kultur.x-14,LANDMARKS.kultur.z+14,LANDMARKS.kultur.x+14,LANDMARKS.kultur.z+14,5.2)
 stringLights(LANDMARKS.kulup.x-11,LANDMARKS.kulup.z+7,LANDMARKS.kulup.x+11,LANDMARKS.kulup.z+7,4.9)
 // 5. Polatlı Billboards
 billboard(LANDMARKS.kulup.x-22,LANDMARKS.kulup.z+16,PI*.15,'NEON 06','GECE KULÜBÜ • CUMHURİYET','#2c1147','#ff6df2')
 billboard(LANDMARKS.avm.x-28,LANDMARKS.avm.z+12,-PI*.12,'KARTALTEPE AVM','MODA • KAFE • SİNEMA','#11394a','#ffcf44')
 billboard(LANDMARKS.meydan.x+24,LANDMARKS.meydan.z+14,PI*.08,'EMLAK 06','TELEFONDAN EV AL • 4 SAFEHOUSE','#132d2b','#5ff2d6')
 billboard(LANDMARKS.sanayi.x+24,LANDMARKS.sanayi.z+16,PI*.2,'SANAYİ 06','MERT’İN YERALTI HATTI','#2c1016','#ff6647')
 billboard(LANDMARKS.helipad.x-22,LANDMARKS.helipad.z+18,-PI*.18,'POLATLI HELİPORT','HELİKOPTER KULLAN • F İLE BİN','#152238','#ffd547')
 // 6. Outdoor café umbrellas
 for(const [x,z,c] of [[LANDMARKS.carsi.x-6,LANDMARKS.carsi.z+11,0xc94b36],[LANDMARKS.carsi.x+6,LANDMARKS.carsi.z+11,0x2c6b78],[LANDMARKS.kultur.x-8,LANDMARKS.kultur.z+11,0x2b6e61],[LANDMARKS.kultur.x+8,LANDMARKS.kultur.z+11,0xc94b36]])cafeTable(x,z,c)

 // 7. ALL Parked Sedans in Polatlı are now REAL 100% DRIVABLE & DESTRUCTIBLE vehicles!
 const carCols=[0x3d5b76,0xba4337,0xd8ccba,0x4c6252,0xd6a638,0x364a63,0x8d3a3a,0x4e555e,0xf4be2a,0x2b323e,0xe5e5e0]
 const parkedStep=OSM_PARKED.length>36&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches)?2:1
 for(let i=0;i<OSM_PARKED.length;i+=parkedStep){const [x,z,yaw]=OSM_PARKED[i];parkedCar(x,z,yaw,carCols[i%carCols.length])}
 const bmk=LANDMARKS.bmk_yasam
 parkedCar(bmk.x-15,bmk.z+21.2,.18,0xd9dce0)
 parkedCar(bmk.x-10,bmk.z+21.2,.05,0xb82e2b)
 parkedCar(bmk.x+8.5,bmk.z+21.2,.22,0xe8ecef)
 parkedCar(bmk.x+17.5,bmk.z+21.2,-.1,0x3a5275)
 parkedCar(bmk.x-26.2,bmk.z+12.2,PI/2,0x2b3648)
 // Curbside parked cars outside Duatepe Anadolu Lisesi (Karamustafa Cd.)!
 const ls=LANDMARKS.lise
 parkedCar(ls.doorX-14,ls.doorZ+7.5,PI*.46,0xb23029)
 parkedCar(ls.doorX+24,ls.doorZ+8.5,-PI*.52,0x38506b)

 createBirds();createFountainJets()

 const landmarkBeacons=[
  ['KARTALTEPE AVM',LANDMARKS.avm.doorX,LANDMARKS.avm.doorZ,colors.bag],
  ['NEON 06 KULÜP',LANDMARKS.kulup.doorX,LANDMARKS.kulup.doorZ,colors.club],
  ['SON DURAK • OPET',LANDMARKS.servis.doorX,LANDMARKS.servis.doorZ,colors.gear],
  ['POLATLI HELİKOPTER',LANDMARKS.helipad.doorX,LANDMARKS.helipad.doorZ,'#ffd547'],
  ['ZAFER EVİM (SAFEHOUSE)',LANDMARKS.home_zafer.doorX,LANDMARKS.home_zafer.doorZ,'#57f5dd'],
  ['CUMHURİYET LOFT',LANDMARKS.home_cumhuriyet.doorX,LANDMARKS.home_cumhuriyet.doorZ,'#57f5dd'],
  ['SANAYİ SIĞINAĞI',LANDMARKS.home_sanayi.doorX,LANDMARKS.home_sanayi.doorZ,'#ff7a52'],
  ['KARTALTEPE PENTHOUSE',LANDMARKS.home_penthouse.doorX,LANDMARKS.home_penthouse.doorZ,'#ffd547'],
  ['POLATLI BANK',LANDMARKS.banka.doorX,LANDMARKS.banka.doorZ,colors.cart],
  ['POLATLI CAN HASTANESİ',LANDMARKS.spor.doorX,LANDMARKS.spor.doorZ,colors.target],
  ['TOPÇU POLİGON',LANDMARKS.poligon.doorX,LANDMARKS.poligon.doorZ,colors.target],
  ['AYAZIM KAFE',LANDMARKS.kafe.doorX,LANDMARKS.kafe.doorZ,colors.cup],
  ['GİZLİ GARAJ • İLLEGAL',LANDMARKS.gizli.doorX,LANDMARKS.gizli.doorZ,'#ff6647'],
  ['SANAYİ • MERT İŞLERİ',LANDMARKS.sanayi.doorX,LANDMARKS.sanayi.doorZ,'#ff6b4a'],
  ['ŞİFA TIP • ŞEHİTLİK MAH.',LANDMARKS.sifa.doorX,LANDMARKS.sifa.doorZ,'#ff5e66'],
  ['BMK YAŞAM • YUNUS & ECZANE',LANDMARKS.bmk_yasam.doorX,LANDMARKS.bmk_yasam.doorZ,'#f07433'],
  ['BİM • ULUBATLI HASAN CD.',LANDMARKS.sehitlik_bim.doorX,LANDMARKS.sehitlik_bim.doorZ,'#e02424'],
  ['M MİGROS • ŞEHİTLİK',LANDMARKS.migros.doorX,LANDMARKS.migros.doorZ,'#ff7d33'],
  ['SERAY • FATİH MAH.',LANDMARKS.fatih_carsi.doorX,LANDMARKS.fatih_carsi.doorZ,'#ffd198'],
  ['SAKARYA GÖLETİ İSKELE',LANDMARKS.golet.doorX,LANDMARKS.golet.doorZ,'#4fe6f5']
 ]
 for(const [n,x,z,c] of landmarkBeacons)venueBeacon(n,x,z,c)
}

export function cityPropsStep(t,p,hideBeacons=false){
 for(const pk of parked){
  pk.root.visible=pk.taken||pk.root.position.distanceToSquared(p)<165*165
 }
 for(const s of signals){
  const cyc=(t+s.phase)%14;s.red=cyc>=7.5
  s.g.color.setHex(cyc<6?0x27f282:0x0c2416);s.y.color.setHex(cyc>=6&&cyc<7.5?0xffc436:0x2b200c);s.r.color.setHex(s.red?0xff3232:0x2b0e0e)
 }
 for(const b of birds){
  const a=t*b.sp+b.ph
  b.g.position.set(b.cx+Math.cos(a)*b.r,b.h+Math.sin(t*1.2+b.ph)*1.8,b.cz+Math.sin(a)*b.r);b.g.rotation.y=-a
  const flap=Math.sin(t*9+b.ph*3)*.45;b.lw.rotation.z=flap;b.rw.rotation.z=-flap
 }
 for(const f of fountainJets){const s=.75+.42*Math.sin(t*4.5+f.phase);f.jet.scale.set(1,s,1);f.jet.position.y=1.65+s*.55}
 for(const b of beacons){
  const d=Math.hypot(p.x-b.x,p.z-b.z),vis=!hideBeacons&&d<86&&d>2.4
  b.g.visible=vis;if(!vis)continue
  b.gem.rotation.y=t*2.1;b.gem.position.y=2.85+.22*Math.sin(t*2.8+b.x);b.ring.scale.setScalar(.92+.12*Math.sin(t*3.2))
  const fade=Math.min(1,Math.max(0,(d-2.4)/5))*Math.min(1,Math.max(0,(86-d)/18))
  b.beam.material.opacity=.14*fade;b.tag.material.opacity=.94*fade
 }
}
