import * as T from 'three'
import {scene,group,part,rounded,box,post,label,PI,clamp,canvas} from './scene'
import {walker} from './people'
import {LANDMARKS} from './polatli-data'

const MX=LANDMARKS.avm.x,MZ=LANDMARKS.avm.z // Real Kartaltepe AVM center along D200 East!
const MKT_X=LANDMARKS.market.x,MKT_Z=LANDMARKS.market.z

export const mall={floor:0,lamps:[],doors:[],spinners:[],active:false,cx:MX,cz:MZ}
export const inside=(x,z)=>Math.abs(x-MX)<20.8&&z>MZ-17&&z<MZ+17

// Real Polatlı POIs synced directly from OpenStreetMap LANDMARKS!
export const spots=[
 ['Kartaltepe AVM',LANDMARKS.avm.doorX,LANDMARKS.avm.doorZ,'bag'],
 ['Polatlı Market',LANDMARKS.market.doorX,LANDMARKS.market.doorZ,'cart'],
 ['Plato 06 Poligon',LANDMARKS.poligon.doorX,LANDMARKS.poligon.doorZ,'target'],
 ['Duatepe Anadolu Lisesi',LANDMARKS.lise.doorX,LANDMARKS.lise.doorZ,'school'],
 ['Polatlı Sanayi',LANDMARKS.sanayi.doorX,LANDMARKS.sanayi.doorZ,'gear'],
 ['Polatlı Garı',LANDMARKS.gar.doorX,LANDMARKS.gar.doorZ,'train'],
 ['13 Eylül Parkı',LANDMARKS.park.doorX,LANDMARKS.park.doorZ,'tree'],
 ['Ayazım & İkbal Kafe',LANDMARKS.kafe.doorX,LANDMARKS.kafe.doorZ,'cup'],
 ['Polatlı Çarşı',LANDMARKS.carsi.doorX,LANDMARKS.carsi.doorZ,'bag'],
 ['Kültür Merkezi',LANDMARKS.kultur.doorX,LANDMARKS.kultur.doorZ,'film'],
 ['Polatlı Otogar',LANDMARKS.otogar.doorX,LANDMARKS.otogar.doorZ,'bus'],
 ['Cumhuriyet Meydanı',LANDMARKS.meydan.doorX,LANDMARKS.meydan.doorZ,'flag'],
 ['Son Durak • Opet',LANDMARKS.servis.doorX,LANDMARKS.servis.doorZ,'gear'],
 ['Zafer Dairesi (Evim)',LANDMARKS.home_zafer.doorX,LANDMARKS.home_zafer.doorZ,'home'],
 ['Polatlı Bank',LANDMARKS.banka.doorX,LANDMARKS.banka.doorZ,'cart'],
 ['Polatlı Can Hastanesi',LANDMARKS.spor.doorX,LANDMARKS.spor.doorZ,'target'],
 ['NEON 06 Kulüp',LANDMARKS.kulup.doorX,LANDMARKS.kulup.doorZ,'club'],
 ['Polatlı Helikopter Pisti',LANDMARKS.helipad.doorX,LANDMARKS.helipad.doorZ,'heli'],
 ['Cumhuriyet Loft',LANDMARKS.home_cumhuriyet.doorX,LANDMARKS.home_cumhuriyet.doorZ,'home'],
 ['Sanayi Sığınağı',LANDMARKS.home_sanayi.doorX,LANDMARKS.home_sanayi.doorZ,'home'],
 ['Kartaltepe Penthouse',LANDMARKS.home_penthouse.doorX,LANDMARKS.home_penthouse.doorZ,'home'],
 ['Şifa Tıp • Şehitlik Mah.',LANDMARKS.sifa.doorX,LANDMARKS.sifa.doorZ,'target'],
 ['BMK Yaşam • Yunus',LANDMARKS.bmk_yasam.doorX,LANDMARKS.bmk_yasam.doorZ,'cart'],
 ['BİM • Şehitlik',LANDMARKS.sehitlik_bim.doorX,LANDMARKS.sehitlik_bim.doorZ,'cart'],
 ['Migros • Şehitlik Mah.',LANDMARKS.migros.doorX,LANDMARKS.migros.doorZ,'cart'],
 ['Seray • Fatih Mah.',LANDMARKS.fatih_carsi.doorX,LANDMARKS.fatih_carsi.doorZ,'cup']
]

export const goods=[
 ['MİRA',MX-14,MZ-8,0,'Mercan kazak',45,'top','#da6047'],['PİKSEL',MX+14,MZ-8,0,'Okyanus mavisi araç boyası',55,'car','#2483ba'],
 ['FIRIN 06',MX-14,MZ+8,0,'Sıcak simit',6,'food','#d9a454'],['KÖK',MX+14,MZ+8,0,'Fıstık yeşili kazak',45,'top','#739556'],
 ['ATLAS',MX-14,MZ-8,1,'Gece mavisi kazak',45,'top','#304565'],['DEVRİM',MX+14,MZ-8,1,'Gün batımı araç boyası',55,'car','#ed763e'],
 ['MOLA',MX-14,MZ+8,1,'Limonata',9,'food','#bcb535'],['KARE',MX+14,MZ+8,1,'Orijinal kazak',0,'top','#ffffff'],
 ['POLATLI MARKET',MKT_X,MKT_Z+12,0,'Sandviç',8,'food','#ca4738']
]

export const shopNear=p=>goods.find(g=>g[3]===mall.floor&&Math.hypot(g[1]-p.x,g[2]-p.z)<3.6)
export const atLift=p=>Math.hypot(p.x-MX,p.z-(MZ-13))<3.2

export function kartaltepe(block,footprints){
 const white=0xeee8d9,trim=0x8b653f,black=0x1d2c36,bronze=0xb59867,teal=0x155268
 const light=new T.MeshBasicMaterial({color:0xfff7da})
 const lit=(x,y,z,w,h,d)=>part(scene,x,y,z,w,h,d,light).castShadow=false
 const floorTex=canvas(512,512,c=>{
  c.fillStyle='#eadcca';c.fillRect(0,0,512,512)
  for(let a=0;a<512;a+=128)for(let b=0;b<512;b+=128){c.fillStyle=(a+b)%256?'#e6dbce':'#d8cbbc';c.fillRect(a,b,127,127)}
 })
 floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(7,6)
 const marble=new T.MeshStandardMaterial({map:floorTex,roughness:.27,envMapIntensity:.65})
 function wall(x,z,w,d,color){box(x,5.33,z,w,10.66,d,color);block(x,z,w,d,11)}
 function slab(x,z,w,d){box(x,4.92,z,w,.4,d,white);box(x,4.67,z,w,.14,d,bronze)}
 footprints.push([MX,MZ,42,34])
 wall(MX,MZ-17,42,.42,white)
 for(let s of [-1,1]){
  wall(MX+s*21,MZ,.4,34,white);wall(MX+s*12,MZ+17,18,.42,black)
  slab(MX+s*13.5,MZ,15,34)
  for(let j=0;j<7;j++)box(MX+s*(4.29+j*2.48),5.9,MZ+17.26,2.34,8.74,.15,j%2?0x446272:0x324957)
  for(let i=0;i<18;i++)box(MX+s*(13.1+i*.445),5.6,MZ+17.59,.195,10.5,.47,bronze)
  for(let j=0;j<3;j++)box(MX+s*(4.51+j*3.1),2.01,MZ+17.44,2.9,3.74,.12,0x648b94)
  const door=part(scene,MX+1.5*s,2.14,MZ+17,2.99,4.28,.09,new T.MeshPhysicalMaterial({color:0x94bdd2,transparent:true,opacity:.48,roughness:.18,depthWrite:false}))
  mall.doors.push([door,s])
  for(let z of [MZ-14,MZ,MZ+14]){post(MX+9*s,5,z,.76,10,.76,white);for(let y of [.24,4.42,5.28,9.38])post(MX+9*s,y,z,.84,.21,.84,bronze)}
  for(let z of [MZ-8,MZ,MZ+8]){box(MX+s*6,5.72,z,.095,1.2,7.99,0x55778a);box(MX+s*6,6.37,z,.16,.12,7.99,bronze)}
  for(let z of [MZ-12,MZ+12]){box(MX,5.72,z,12,1.2,.09,0x54778a);box(MX,6.37,z,12,.12,.17,bronze)}
  for(let z of [MZ-11.3,MZ+11.3]){
   post(MX+5*s,.46,z,1.25,.9,1.25,teal)
   for(let j=0;j<8;j++)sphereLeaf(MX+5*s,1.12,z,j)
  }
 }
 function sphereLeaf(x,y,z,i){let m=rounded(scene,x+.39*Math.cos(i*.8),y+.29,z+.39*Math.sin(i*.8),.39,1.36,.39,i%2?0x47865a:0x2b583d);m.rotation.set(.68*Math.sin(i*.8),0,-.68*Math.cos(i*.8))}
 slab(MX,MZ-14.5,12,5);slab(MX,MZ+14.5,12,5)
 for(let x of [MX-13.5,MX+13.5])box(x,10.33,MZ,15,.38,34,white)
 for(let z=MZ-17;z<=MZ+17;z+=2)box(MX,10.43,z,12,.19,.11,black)
 box(MX,10.25,MZ+16.92,43,.7,1.72,black)
 box(MX,7.38,MZ+17.36,21,4.86,.52,teal)
 label('K A R T A L T E P E',MX,7.87,MZ+17.67,17,1.76,'#104358','#f9e1b1',0,101)
 label('A L I Ş V E R İ Ş    M E R K E Z İ',MX,6.45,MZ+17.67,12,.64,'#104358','#fff6db',0,93)
 box(MX,4.42,MZ+18.39,26,.32,3.3,bronze);lit(MX,4.24,MZ+19.91,25,.04,.08)
 const floor=part(scene,MX,.038,MZ,41.8,.06,33.8,marble);floor.castShadow=false
 for(let x of [MX-7,MX+7])for(let z of [MZ-11,MZ-4,MZ+4,MZ+11]){lit(x,4.59,z,1.31,.05,4.2);lit(x,10.11,z,1.31,.05,4.2)}
 for(let a of [0,1]){
  const y=5.12*a
  box(MX,y+2.14,MZ-16.45,8.5,4.23,.65,black)
  for(let s of [-1,1])box(MX+s*1.02,y+1.66,MZ-16.04,1.982,3.28,.24,0x8b999f)
  label('ASANSÖR    /    '+(a?'01':'Z'),MX,y+3.82,MZ-16,5,.71,'#132b32','#f9df9f',0,106)
  for(let x of [MX-14,MX+14]){
   box(x,y+1.97,MZ,13.7,3.95,.24,white)
   for(let z of [MZ-8,MZ+8]){let s=x<MX?-1:1
    const g=goods.find(g=>g[1]===x&&g[2]===z&&g[3]===a)
    const c=new T.Color(g[7])
    box(x-s*5.72,y+3.91,z,.28,1.15,13.68,c)
    label(g[0],x-s*5.96,y+3.91,z,9,1.08,g[7],g[4]==='Orijinal kazak'?'#1c2c37':'#fffae9',-s*PI/2,115)
    for(let k of [-1,1]){
     box(x-s*5.72,y+1.73,z+k*5.76,.29,3.42,2.1,black)
     box(x+s*4.55,y+1.44,z+k*3.2,.85,2.92,5.67,trim)
     for(let r=0;r<3;r++){
      box(x+s*4.29,y+.56+r*.83,z+k*3.2,1.01,.079,5.39,white)
      for(let j=-2;j<=2;j++)box(x+s*3.96,y+.924+r*.83,z+k*3.2+j*.92,.39,.56,.696,[teal,0xbb7853,0xdfc896,c][(r+j+4)%4])
     }
    }
    box(x,y+.56,z-1.8,4.2,1,1.02,trim);box(x,y+1.13,z-1.8,4.45,.16,1.14,white)
    part(scene,x+.57,y+1.43,z-1.94,.71,.49,.11,black)
    label(g[0],x,y+.61,z-1.269,3,.63,g[7],'#202337',0,95)
    for(let k of [-1,1]){post(x,y+.54,z+k*4.38,2,.98,2,bronze);post(x,y+1.06,z+k*4.38,2.17,.09,2.17,white)}
    walker(x,y?z-2.58:z-2.57,0,0,'clerk',y)
    walker(x-s*4.4,z+2.55,2.84,.6,'shopper',y)
   }
  }
 }
 const logo=group(scene,MX,7.2,MZ);mall.spinners.push(logo)
 for(let i=0;i<3;i++){let ring=part(logo,0,-i*.8,0,1,1,1,light,new T.TorusGeometry(3-.58*i,.062,12,64));ring.rotation.x=PI/2+.23*i}
 for(let x of [MX-5,MX+5]){
  const l=new T.PointLight(0xfff2df,62,22,1.56)
  l.position.set(x,4,MZ);scene.add(l);mall.lamps.push(l)
  for(let z of [MZ-5.5,MZ+5.5]){
   for(let k of [-1,1])box(x,.26,z+k*1.24,1.05,.46,.2,black)
   for(let k=-3;k<=3;k++)box(x+.147*k,.525,z,.12,.115,2.98,trim)
   box(x,.46,z,1.1,.05,2.96,bronze)
   for(let k of [-1,1]){
    post(x,.412,z+k*1.95,.96,.72,.96,white)
    for(let j=0;j<5;j++)sphereLeaf(x,.62,z+1.95*k,j)
   }
  }
 }
 for(let k of [-1,1]){
  const x=MX+k*3.69
  box(x,1.55,MZ,1.57,3,.31,black);box(x,.15,MZ,1.92,.26,.8,trim)
  label(k<0?'M İ R A':'P İ K S E L',x,2.38,MZ+.162,1.36,.91,k<0?'#cb5a42':'#154564','#ffeed2',0,88)
  label(k<0?'←   01':'02   →',x,1.13,MZ+.162,1.36,1.35,'#eee9db','#172b32',0,115)
  for(let level of [0,5.12]){lit(MX+k*7,4.51+level,MZ,.1,.08,30);lit(MX+k*10.8,4.51+level,MZ,.18,.08,30)}
 }
}

export function mallStep(p,t,dt){
 for(let [door,s] of mall.doors)door.position.x+=((MX+s*(Math.hypot(p.x-MX,p.z-(MZ+17))<5?4.4:1.5))-door.position.x)*Math.min(1,dt*7)
 for(let o of mall.spinners)o.rotation.y=t*.46
 mall.active=inside(p.x,p.z)
 for(let l of mall.lamps){l.position.y=3.91+mall.floor*5.12;l.position.z=clamp(p.z,MZ-10,MZ+10)}
}

export function mallHit(x,z,r){
 if(!inside(x,z))return false
 if(mall.floor&&((Math.abs(x-MX)<6.14+r&&Math.abs(z-MZ)<12.15+r)||z>MZ+16-r))return true
 if(z<MZ-15.84+r)return true
 const offset=Math.abs(x-MX)
 if(!mall.floor&&((Math.abs(offset-5)<.59+r&&Math.abs(Math.abs(z-MZ)-5.5)<2.4+r)||(Math.abs(offset-3.69)<.91+r&&Math.abs(z-MZ)<.32+r)))return true
 if(Math.abs(offset-10)<.41+r&&Math.abs(Math.abs(z-MZ)-8)<.14+r)return true
 for(let sx of [MX-14,MX+14]){
  if(Math.abs(x-sx)<7+r&&Math.abs(z-MZ)<.18+r)return true
  for(let sz of [MZ-8,MZ+8]){
   if(Math.abs(x-sx)<2.18+r&&Math.abs(z-sz+1.8)<.59+r)return true
   if(Math.abs(x-sx)<1+r&&Math.abs(Math.abs(z-sz)-4.38)<1+r)return true
   if(Math.abs(x-(sx<MX?MX-8.28:MX+8.28))<.19+r&&Math.abs(Math.abs(z-sz)-5.76)<1.09+r)return true
   if(Math.abs(x-sx)>3.38-r&&Math.abs(x-MX)>16.9-r)return true
  }
 }
 return false
}

export function mallMap(c,p){
 const w=c.canvas.width,h=c.canvas.height,s=Math.min(w/50,h/42),x=a=>w/2+(a-MX)*s,y=b=>h/2+(b-MZ)*s
 c.fillStyle='#172831';c.fillRect(0,0,w,h)
 c.fillStyle='#4f656d';c.fillRect(x(MX-21),y(MZ-17),42*s,34*s)
 if(mall.floor){c.fillStyle='#182732';c.fillRect(x(MX-6),y(MZ-12),12*s,24*s)}
 c.textAlign='center';c.font='bold '+s*1.72+'px Segoe UI'
 for(let g of goods.slice(0,8))if(g[3]===mall.floor){
  c.fillStyle='#273541';c.fillRect(x(g[1]-5.8),y(g[2]-6),11.6*s,12*s)
  c.fillStyle='#ffdc84';c.fillText(g[0],x(g[1]),y(g[2]))
 }
 c.fillStyle='white';c.fillText('ASANSÖR',x(MX),y(MZ-14));c.fillText(mall.floor?'KAT 1':'ÇIKIŞ',x(MX),y(MZ+16))
 c.beginPath();c.arc(x(p.x),y(p.z),s*.95,0,PI*2);c.fillStyle='#4effdc';c.fill()
}
