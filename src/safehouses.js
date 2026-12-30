// 4 Distinct Walk-In Enterable 3D Safehouses placed across Real Polatlı Neighborhoods
// 0: Zafer Dairesi (Owned at start — your own Safehouse!)
// 1: Cumhuriyet Loft (180 ₺ via Phone Emlak 06)
// 2: Sanayi Yeraltı Sığınağı (260 ₺ via Phone Emlak 06 — Mert's hideout + free plate swap)
// 3: Kartaltepe Penthouse (420 ₺ via Phone Emlak 06 — luxury lounge + rooftop Helipad!)
import * as T from 'three'
import {scene,group,part,box,post,PI,label,rounded} from './scene'
import {LANDMARKS} from './polatli-data'

export const SAFEHOUSES=[
 {
  id:'home_zafer',name:'Zafer Dairesi',district:'Zafer Mah.',price:0,income:0,
  desc:'Kendi başlangıç dairen. Yatak, gardırop, silah dolabı ve güvenli bölge.',
  perks:'Ücretsiz • Kayıt • Uyku • Kıyafet • Silah Dolabı',
  x:LANDMARKS.home_zafer.x,z:LANDMARKS.home_zafer.z,w:22,d:10,
  accent:0x2b6b74,extCol:0xd9c2a3,wallCol:0xe8dbc4,floorCol:0xb78351,lightCol:0xffba61
 },
 {
  id:'home_cumhuriyet',name:'Cumhuriyet Loft',district:'Cumhuriyet Mah.',price:180,income:10,
  desc:'Atatürk ve İnönü caddelerine bakan modern şehir loftu. +10 ₺ pasif kira.',
  perks:'+10 ₺ Pasif Gelir • Merkezi Hızlı Seyahat • Zırh Dolabı',
  x:LANDMARKS.home_cumhuriyet.x,z:LANDMARKS.home_cumhuriyet.z,w:22,d:10,
  accent:0x334e7c,extCol:0xcbd3dc,wallCol:0xdbe2ec,floorCol:0x766c63,lightCol:0xa8e0ff
 },
 {
  id:'home_sanayi',name:'Sanayi Yeraltı Sığınağı',district:'Sanayi Sitesi',price:260,income:15,
  desc:'Mert tarzı endüstriyel gizli garaj evi. Ücretsiz plaka değişimi, ağır silah rafı ve +15 ₺ gelir.',
  perks:'+15 ₺ Pasif Gelir • Ücretsiz Plaka • Tam Cephane & Zırh',
  x:LANDMARKS.home_sanayi.x,z:LANDMARKS.home_sanayi.z,w:24,d:10,
  accent:0xb83c2a,extCol:0x3c434d,wallCol:0x2b303a,floorCol:0x474a50,lightCol:0xff7b42
 },
 {
  id:'home_penthouse',name:'Kartaltepe Penthouse',district:'Kartaltepe',price:420,income:30,
  desc:'Tüm Polatlı manzaralı lüks villa-penthouse! Çatı helikopter pisti, bar ve +30 ₺ prestij geliri.',
  perks:'+30 ₺ Pasif Gelir • Çatı Helikopter Pisti • Tam Cephanelik',
  x:LANDMARKS.home_penthouse.x,z:LANDMARKS.home_penthouse.z,w:26,d:12,
  accent:0xd4a438,extCol:0x1f2836,wallCol:0x232d3d,floorCol:0xdfd8cb,lightCol:0xffe296,
  helipad:true
 }
]

const interiorGroups=[],sharedHomeLight=new T.PointLight(0xffcf88,0,16)
scene.add(sharedHomeLight)

export function houseZone(h,x,z){
 return Math.abs(x-h.x)<h.w/2-.4 && Math.abs(z-h.z)<h.d/2-.3
}

export function activeSafehouse(x,z){
 for(const h of SAFEHOUSES)if(houseZone(h,x,z))return h
 return null
}

export function inAnySafehouse(x,z){return !!activeSafehouse(x,z)}

export function nearSafehouse(p){
 const inside=activeSafehouse(p.x,p.z)
 if(inside)return {house:inside,inside:true}
 for(const h of SAFEHOUSES){
  const dx=p.x-h.x,dz=p.z-(h.z-h.d/2-2.2)
  if(Math.hypot(dx,dz)<4.8)return {house:h,inside:false}
 }
 return null
}

export function isOwned(life,id){
 if(id==='home_zafer')return true
 return !!(life?.homes&&life.homes[id])
}

export function ownHouse(life,id){
 life.homes??={home_zafer:true}
 life.homes[id]=true
}

export function safehouseIncome(life){
 let sum=0
 for(const h of SAFEHOUSES)if(isOwned(life,h.id))sum+=h.income
 return sum
}

export function buildSafehouses(wall,block,footprints){
 const walnut=0x5e372c,steel=0x26313c,cream=0xf5ead6
 for(const h of SAFEHOUSES){
  const {x,z,w,d,accent,extCol,wallCol,floorCol,lightCol}=h
  const hw=w/2,hd=d/2,frontZ=z-hd,backZ=z+hd
  footprints.push([x,z,w,d])

  // Outer shell + hollow walk-in interior room
  wall(x,2,frontZ+.16,w,4,.32,extCol)
  wall(x,2,backZ-.16,w,4,.32,accent)
  wall(x-hw+.16,2,z,.32,4,d,wallCol)
  wall(x+hw-.16,2,z,.32,4,d,wallCol)

  // Upper facade stories (penthouse & loft look taller and prestigious!)
  const upperH=h.helipad?7:h.id==='home_cumhuriyet'?5:3
  box(x,4+upperH/2,z,w,upperH,d,extCol)
  box(x,4.6,frontZ-.28,w+.6,.36,.9,accent)
  for(let k=-Math.floor(w/4);k<=Math.floor(w/4);k++){
   box(x+k*2.6,2.15,frontZ-.15,2.1,3.6,.12,0x496578)
   if(upperH>=5)box(x+k*2.6,6.4,frontZ-.15,2.1,2.2,.12,0x648599)
  }
  // Rooftop Helipad on Kartaltepe Penthouse!
  if(h.helipad){
   const roofY=4+upperH+.08
   box(x,roofY,z,w+.4,.25,d+.4,0x27303c)
   box(x,roofY+.15,z,9.4,.04,9.4,0x333c48)
   for(const s of [-1,1])box(x+s*2.1,roofY+.19,z,.75,.04,5.4,0xffd242)
   box(x,roofY+.19,z,4.2,.04,.75,0xffd242)
   for(const sx of [-4.6,4.6])for(const sz of [-4.6,4.6]){
    part(scene,x+sx,roofY+.35,z+sz,.3,.3,.3,new T.MeshBasicMaterial({color:0x4ff5d0}))
   }
  }

  // Front entrance signage + exit door inside
  label(h.name.toLocaleUpperCase('tr'),x,5.25,frontZ-.32,Math.min(16,w-3),1.18,'#0f1c2b','#ffe69a',PI,112)
  box(x,1.38,frontZ+.35,1.8,2.76,.1,walnut)
  label('ÇIKIŞ',x,2.98,frontZ+.44,1.3,.32,'#102430','#fff6cc',0,118)

  // Floorboards / Marble
  box(x,.03,z,w-.5,.06,d-.5,floorCol)
  // Cozy patterned rug
  box(x,.075,z,6.2,.02,4.1,accent)
  box(x,.088,z,5.6,.015,3.5,cream)

  // Bed on left side (sleep / heal / save!)
  const bx=x-hw+3.4,bz=backZ-2.5
  wall(bx,.27,bz,3,.48,4.0,walnut)
  box(bx,.62,bz,2.95,.32,3.9,cream)
  box(bx,.81,bz-.45,3.0,.17,2.9,accent)
  rounded(scene,bx-.65,.93,bz+1.35,1.1,.36,.7,0xffffff)
  rounded(scene,bx+.65,.93,bz+1.35,1.1,.36,.7,0xffffff)

  // Wardrobe (outfit change + wanted clear!)
  wall(x+hw-2.4,1.05,backZ-.95,3.2,2.1,1.1,walnut)
  for(let i=0;i<3;i++)box(x+hw-3.3+i*.9,1.05,backZ-1.52,.82,1.95,.07,0xb78351)

  // Weapon rack / tactical desk along back wall
  wall(x,.52,backZ-1.0,4.2,1.04,1.0,steel)
  part(scene,x,1.55,backZ-.42,3.6,1.2,.08,0x18212e)
  for(let k=-1;k<=1;k++)part(scene,x+k*1.05,1.55,backZ-.5,.75,.16,.12,0x95a4b2)
  label('SİLAH & KASA',x,2.38,backZ-.46,2.8,.36,'#111c2c','#ffd547',0,110)

  // Lounge sofa + TV/Console near front corner
  wall(x-hw+3.8,.46,frontZ+1.6,3.2,.82,1.4,accent)
  box(x-hw+3.8,.96,frontZ+1.25,3.2,.58,.42,accent)
  if(h.id==='home_sanayi'){
   // Extra workbench & neon strip for Mert's underground hideout
   part(scene,x,3.7,z,14,.08,.14,new T.MeshBasicMaterial({color:0xff6b42}))
   wall(x+hw-3.5,.52,frontZ+1.6,3.4,1.04,1.2,0x2a2f38)
  }else if(h.helipad){
   // Cocktail bar + gold ceiling glow for Kartaltepe Penthouse
   wall(x+hw-4.0,.55,frontZ+1.9,4.2,1.1,1.0,0x1b2434)
   part(scene,x,3.72,z,16,.08,.16,new T.MeshBasicMaterial({color:0xffd864}))
  }

  // Warm interior decorative bulb (uses 1 shared PointLight instead of 4 extra PBR shaders!)
  const g=group(scene)
  rounded(g,x,3.5,z,.9,.45,.9,new T.MeshBasicMaterial({color:lightCol}))
  interiorGroups.push({h,g,lightCol,x,z})
 }
}

export function safehouseStep(p){
 let active=null
 for(const o of interiorGroups)if(houseZone(o.h,p.x,p.z)){active=o;break}
 if(active){sharedHomeLight.position.set(active.x,3.15,active.z);sharedHomeLight.color.setHex(active.lightCol);sharedHomeLight.intensity=24}
 else sharedHomeLight.intensity=0
}
