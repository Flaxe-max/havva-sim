import {shore} from './outskirts'
import {apartment as flat} from './flat'
import {nightclub,hideouts,clubStep} from './club'
import {populateCity,cityPropsStep} from './cityprops'
import {treeBase,bough} from './grove'
import {kartaltepe} from './mall'
import {walker,actors} from './people'
import {ground,fountain} from './film'
import * as T from 'three'
import {V,scene,PI,box,sphere,post,spire,label,batch,pick,rand,clamp,canvas,staticMesh,group,part,rounded,link,shadow} from './scene'
export const walls=[],footprints=[],trees=[],people=[],crossings=[],roads=[],flags=[]
export const places=[['Duatepe Anadolu Lisesi',0,-31],['Ayazım Kafe',54,-13],['Polatlı Garı',-54,89],['13 Eylül Parkı',-157,102],['Çarşı',38,152],['Otogar',-20,221],['Kartaltepe',155,173],['Sakarya Anıtı',-117,30],['Kültür Merkezi',79,180]]
export const shear=.28, X=(u,z)=>u-z*shear
function block(x,z,w,d,h=5){walls.push({x,z,a:w/2,b:d/2,h})}
function building(x,z,w,d,h){block(x,z,w,d,h);footprints.push([x,z,w,d])}
function wall(x,y,z,w,h,d,color){box(x,y,z,w,h,d,color);block(x,z,w,d,y+h/2)}
export function hits(x,z,r,high=0){
 for(let o of walls)if(o.h>high&&Math.abs(x-o.x)<o.a+r&&Math.abs(z-o.z)<o.b+r)return true
 return x< -321||x>280||z< -69||z>299
}
function surface(kind){
 let t=canvas(512,512,(c,w,h)=>{
 c.fillStyle=['#787577','#b9b3a9','#8da058','#c2b0a3','#ccb479'][kind];c.fillRect(0,0,w,h)
 if(kind===1||kind===3){
 let s=kind===1?32:64
 for(let j=0;j<h;j+=s)for(let i=-s;i<w;i+=s*2){
 let x=i+(j/s%2)*s
 c.fillStyle='rgba(53,45,51,'+rand()*.13+')';c.fillRect(x,j,2*s,s)
 c.strokeStyle='#41384750';c.strokeRect(x,j,2*s,s);c.strokeStyle='#ffffff40';c.strokeRect(x+1,j+1,2*s-2,s-2)
 }}
 let pixels=c.getImageData(0,0,w,h)
 for(let i=0;i<pixels.data.length;i+=4){let v=(rand()-.5)*(kind===0?38:25);for(let j=0;j<3;j++)pixels.data[i+j]+=v}
 c.putImageData(pixels,0,0)
 })
 t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
const textures=[0,1,2,3,4].map(surface)
function floor(x,z,w,d,k,y=0,angle=0){
 let t=textures[k].clone();t.repeat.set(w/7,d/7);t.needsUpdate=true
 let m=new T.Mesh(new T.PlaneGeometry(w,d),ground(t,k));m.position.set(x,y,z);m.rotation.order='YXZ';m.rotation.y=angle;m.rotation.x=-PI/2;m.receiveShadow=true;scene.add(m)
}
const white=0xf4ebcf, steel=0x33454a, trim=0xd75d42,glass=0x557582
function street(a,b,c,d,width){
 const dx=c-a,dz=d-b,len=Math.hypot(dx,dz),ang=Math.atan2(dx,dz)
 roads.push([a,b,c,d,width])
 floor((a+c)/2,(b+d)/2,width,len,0,dz?.009:.013,ang)
 for(let i=3;i<len;i+=5){
 const x=a+dx*i/len,z=b+dz*i/len
 if((dz?Math.abs(z-Math.round(z/68)*68):Math.abs(x+shear*z-Math.round((x+shear*z)/80)*80))<9)continue
 box(x,.021,z,.128,.01,2.6,white,ang)
 for(let side of [-1,1]){
 const off=side*(width/2-.22)
 box(x+off*Math.cos(ang),.023,z-off*Math.sin(ang),.12,.012,5,white,ang)
 box(x+(off+.36*side)*Math.cos(ang),.055,z-(off+.36*side)*Math.sin(ang),.28,.10,5,Math.floor(i/5)%2?0xd5cec0:0x7f7c74,ang)
 }}
}
export const lamps=[]
function lamp(x,z){
 lamps.push([x,z+2])
 post(x,3.55,z,.105,7.1,.105,steel);post(x,.44,z,.23,.88,.23,steel)
 box(x,7.08,z+1,.11,.1,2,steel);box(x,7.02,z+2,.38,.17,.88,steel);box(x,6.93,z+2,.33,.03,.76,white)
 block(x,z,.22,.22,7)
}
function tree(x,z,s=1,pine=false){
 trees.push([x,z]);block(x,z,.44*s,.44*s,5*s)
 post(x,1.7*s,z,.39*s,3.4*s,.39*s,0x6c5038)
 treeBase(x,z,s,pine)
 if(!pine){
 const colors=pick([[0x6b8034,0x92a538,0xb0b849],[0xd2762b,0xe39a25,0xf1b839],[0x467043,0x649544,0x95af41],[0x9a552c,0xc86c2d,0xe78536]])
 for(let i=0;i<10;i++){
 let a=i*2.4,r=i>6?.74:1.46,h=(3.45+i*.29+rand()*.55)*s,w=(2.45+rand())*s
 bough(x+Math.sin(a)*r*s,h,z+Math.cos(a)*r*s,w,colors[Math.floor(i*.299)],a,rand(),rand())
 if(i<4)post(x+Math.sin(a)*.58*s,2.98*s,z+Math.cos(a)*.58*s,.2*s,2.2*s,.2*s,0x6c5038,a,.68)
 }}
}
function bench(x,z){
 for(let a of [-1,1]){box(x+a*.85,.31,z,.1,.62,.58,steel);box(x+a*.85,.79,z-.23,.1,.64,.08,steel)}
 for(let i=0;i<3;i++){box(x,.54,z-.2+i*.21,2.15,.09,.19,0xb16a37);box(x,.71+i*.17,z-.27,2.15,.14,.09,0xb16a37)}
 block(x,z,2.1,.55,1)
}
function banner(x,y,z){
 post(x,y*.5,z,.085,y,.085,0xbcb7ac)
 let map=canvas(384,256,c=>{
 c.fillStyle='#de1826';c.fillRect(0,0,384,256)
 for(let [u,r,col] of [[125,66,'white'],[142,53,'#de1826']]){c.fillStyle=col;c.beginPath();c.arc(u,128,r,0,2*PI);c.fill()}
 c.fillStyle='#fff';c.beginPath()
 for(let i=0;i<10;i++){let a=i*PI/5+PI,r=i%2?13:33;c.lineTo(214+Math.cos(a)*r,128+Math.sin(a)*r)}c.fill()
 })
 const o=new T.Mesh(new T.PlaneGeometry(3,2,18,2).translate(1.5,-1,0),new T.MeshLambertMaterial({map,side:T.DoubleSide}))
 o.position.set(x,y,z);scene.add(o);flags.push(o)
}
function windowUnit(x,y,z,w,h){
 box(x,y,z,w+.19,h+.18,.18,0xfff9e8)
 box(x,y,z+.1,w,h,.05,pick([0x4c6371,0x69818b,0x435260,0x859ca1]))
 box(x,y,z+.15,.085,h,.07,white);box(x,y+h*.19,z+.15,w,.07,.075,white)
 box(x,y-h*.5-.1,z+.11,w+.35,.11,.38,0xe8dcca)
}
function school(){
 floor(0,-33,68,48,3,.025)
 const cream=0xf8ccae
 // A four-storey facade frames a walk-in central classroom.
 for(let side of [-1,1]){
 const x=side*14
 building(x,-40,20,16,14.6);box(x,7.3,-40,20,14.6,16,cream)
 box(x,1.72,-31.96,20,3.44,.12,0xe68d70)
 let l=side*26
 building(l,-41,5,19,14.3);box(l,7.15,-41,5,14.3,19,0xe78467)
 for(let i=0;i<3;i++)box(l+(i-1)*1.4,8,-31.42,.6,11,.14,glass)
 box(l,14.33,-41,5.6,.28,19.8,0x925e52)
 for(let j=0;j<4;j++)for(let i=0;i<5;i++)windowUnit(side*(5.97+i*4),2.1+j*3.57,-31.85,2.05,1.94)
 for(let i=0;i<=6;i++)box(side*(i*4),8.95,-31.71,.54,11.45,.59,trim)
 for(let i=0;i<3;i++)windowUnit(side*1.98,5.67+i*3.57,-31.85,2.05,1.94)
 }
 box(0,9.1,-40,8,11,16,cream)
 box(0,14.76,-40,49,.29,16.9,0x8d6259);box(0,14.5,-31.66,48.5,.23,.39,white)
 box(0,3.71,-30.57,17.7,.59,3.35,trim)
 box(0,3.37,-30.57,17.55,.14,3.29,white)
 for(let x of [-7.7,-3,3,7.7])wall(x,1.7,-29.48,.58,3.4,.6,trim)
 label('DUATEPE ANADOLU LİSESİ',0,3.97,-28.84,8.15,1.09,'#fff9eb','#24323c',0,73)
 for(let side of [-1,1]){
 wall(side*3,1.66,-31.97,2,3.3,.15,glass)
 box(side*2,1.65,-31.83,.13,3.3,.19,steel)
 for(let i=0;i<4;i++)box(side*(4.5+i*1.04),.35,-28.52,1,.7,.8,0x657c39)
 }
 wall(0,1.8,-47.83,8,3.6,.3,cream)
 floor(0,-39.84,8,16,1,.035)
 box(0,1.88,-47.62,6,2.45,.16,0xf2e1c2)
 const board=canvas(1152,394,(c,w,h)=>{
 c.fillStyle='#234943';c.fillRect(0,0,w,h)
 c.fillStyle='#fffde5';c.font='bold 42px Segoe Print';c.fillText('11 / A',49,69)
 c.fillStyle='#ffdb71';c.font='bold 54px Segoe Print';c.fillText('Polatlı’nın Hafızası',331,127)
 c.strokeStyle='#efbb63';c.lineWidth=3;c.beginPath();c.moveTo(327,144);c.lineTo(875,138);c.stroke()
 c.font='36px Segoe Print';c.fillStyle='#e3f1db';c.fillText('Okul gazetesi   /   Yerel tarih projesi',258,223)
 c.fillText('1. Fotoğraf      2. Röportaj      3. Sunum',196,299)
 c.fillStyle='#c4e1e8';c.font='26px Segoe Print';c.fillText('Duatepe Anadolu Lisesi',769,365)
 })
 const chalk=new T.Mesh(new T.PlaneGeometry(5.76,2.24),new T.MeshBasicMaterial({map:board}))
 chalk.position.set(0,1.88,-47.46);scene.add(chalk)
 box(0,.71,-47.39,5.97,.07,.22,0x9d7956)
 box(1.9,.8,-47.34,.28,.12,.12,0x40414c)
  for(let z of [-37,-39,-41,-43])for(let x of [-2.36,2.36]){
 wall(x,.79,z,2.3,.09,.8,0xc4935e)
 for(let d of [-.9,.9])box(x+d,.4,z,.06,.8,.62,steel)
 box(x,.5,z+.63,2,.12,.52,0xae754a);for(let k of [-.85,.85])box(x+k,.26,z+.65,.069,.52,.42,steel);box(x,.75,z+.9,2,.54,.09,0x91592c)
 box(x,.84,z,.46,.03,.37,white)
 }
 for(let x of [-3.89,3.89]){box(x,.59,-40,.1,1.18,15.84,0x648c8a);box(x,1.22,-40,.14,.073,15.84,white)}
 for(let z of [-35,-39,-43])box(0,3.52,z,2,.08,.4,white)
 for(let s of [-1,1]){
 let x=s*19.5
 wall(x,.34,-9,29,.68,.36,0xab9c89);box(x,.7,-9,29,.11,.48,0xd2c9b8)
 for(let i=0;i<115;i++)box(s*(5+i*.252),1.6,-9,.038,1.95,.045,steel)
 for(let h of [.82,1.91,2.38])box(x,h,-9,29,.055,.075,steel)
 for(let i=0;i<=9;i++)box(s*(5+3.2*i),1.42,-9,.12,2.84,.12,steel)
 wall(s*34,1,-33,.35,2,48,steel);wall(s*17,1,-57,34,2,.33,steel)
 for(let z of [-17,-27,-38,-49])tree(31*s,z,1.35,true)
 for(let i=0;i<3;i++){tree(s*(14+i*6),-13,1.1+rand()*.25,i!==1);bench(s*(10+i*6),-19)}
 for(let a of [-1,1])box(0,.046,-22+a*5,10,.015,.085,white)
 }
 banner(-9,10,-25)
 for(let s of [-1,1]){for(let j=0;j<2;j++)box(s*4.9,.12,-9+j*.16,.11,.225,.11,steel);box(s*9.75,.44,-8.79,9.5,.73,.09,steel);box(s*9.75,1.94,-8.79,9.5,.071,.1,steel);box(s*9.75,2.4,-8.79,9.5,.071,.1,steel)}
 wall(-7.75,1.55,-12.8,4.1,3.1,3.4,0xd97c5c);windowUnit(-7.75,1.83,-11.03,2.48,1.32)
 box(-7.75,3.16,-12.8,4.95,.22,4.1,0x8a4735)
 for(let k=0;k<7;k++)box(-7.75,3.3+k*.104,-12.8,4.8-k*.59,.14,4-k*.5,0xa6573d)
 for(let i=-3;i<=3;i++)box(i*.8,.034,0,.44,.018,12,white)
 for(let s of [-1,1]){
 for(let i=0;i<29;i++)box(s*(5.6+i),.032,-7.44,.984,.022,.43,0xdeae44)
 post(s*7.86,1.46,-6.82,.08,2.92,.08,steel)
 let sign=label('',s*7.86,2.64,-6.81,.8,.8,'#1662ac','white')
 let c=sign.material.map.image;c.width=c.height=200
 let g=c.getContext('2d');g.fillStyle='#1360ac';g.fillRect(0,0,200,200);g.fillStyle='white';g.beginPath();g.moveTo(100,10);g.lineTo(190,181);g.lineTo(10,181);g.fill();g.strokeStyle='#122340';g.lineWidth=10;g.beginPath();g.moveTo(68,146);g.lineTo(105,105);g.lineTo(125,146);g.moveTo(104,106);g.lineTo(98,70);g.lineTo(70,100);g.moveTo(98,70);g.lineTo(135,100);g.stroke();g.beginPath();g.arc(96,50,12,0,7);g.fillStyle='#122340';g.fill()
 }
}


function facade(){
 let map=canvas(384,384,(c,w,h)=>{
 c.fillStyle='#fdfaf6';c.fillRect(0,0,w,h)
 c.fillStyle='#cec9c4';c.fillRect(0,372,w,12)
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
 let x=i*192+39,y=j*192+32,g=c.createLinearGradient(0,y,0,y+107)
 g.addColorStop(0,'#445368');g.addColorStop(1,pick(['#8ea6b1','#c5cdd4','#748492']))
 c.fillStyle='#ada7a2';c.fillRect(x-10,y-7,143,128)
 c.fillStyle=g;c.fillRect(x,y,124,108)
 c.fillStyle='#eeeeeb';c.fillRect(x+54,y,6,111);c.fillRect(x,y+29,124,5);c.fillRect(x-10,y+107,148,10)
 c.fillStyle='#31324235';c.fillRect(x,y,123,12)
 if(rand()<.52){c.fillStyle='#ffffff88';c.fillRect(x+5,y+4,45,99)}
 }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 const lights=canvas(384,384,c=>{
  c.fillStyle='#000';c.fillRect(0,0,384,384)
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const x=i*192+39,y=j*192+32
   c.fillStyle=['#ecd7a5','#050505','#20150f','#ffaa6a'][(i+2*j+skins.size)%4]
   c.fillRect(x+2,y+2,120,103)
   c.fillStyle='#000';c.fillRect(x+54,y,6,111);c.fillRect(x,y+29,124,5)
   c.fillStyle='#0006';c.fillRect(x+4,y+2,13,105);c.fillRect(x+91,y+2,26,105)
  }
 })
 lights.wrapS=lights.wrapT=T.RepeatWrapping
 return new T.MeshLambertMaterial({map,emissiveMap:lights,emissive:0xffd5ad,emissiveIntensity:0,vertexColors:false})
}
const skins=new Map(),geo=new T.BoxGeometry()
function apartment(x,z,w,d,h,shop=false,front=1){
 let key=[Math.floor(w/7),Math.floor(h/6)].join()
 if(!skins.has(key)){let mat=facade();mat.map.repeat.set(Math.floor(w/7),Math.floor(h/6));mat.emissiveMap.repeat.copy(mat.map.repeat);skins.set(key,mat)}
 let col=pick([0xf0d5b4,0xeab796,0xc7d3c8,0xdfb8a3,0xf5e6d2,0xffdca3,0xd4c6be])
 building(x,z,w,d,h)
 staticMesh(geo,x,h/2,z,w,h,d,col,0,0,0,skins.get(key))
 box(x,h+.12,z,w+.68,.36,d+.84,pick([0x9b543b,0x645455,0xa45d43]))
 box(x+2,h+.62,z,2.5,1,2,0xb4a59c)
 let f=z+front*d*.5,accent=pick([0xb87054,0x798587,0xaf7b6a,0x728e8b,0x877161])
 for(let s of [-1,1])box(x+s*(w/2-.33),h*.5,f,.65,h,.48,accent)
 if(shop){
 if(z<90&&Math.abs(x)<142){
 const name=pick(["BİZİM MARKET","ÇİÇEKÇİ","KİTAP EVİ","TERZİ","PASTANE","POLATLI ECZANESİ","KIRTASİYE","KÖŞE LOKANTASI","SİMİT FIRINI","MAVİ OPTİK","KAHVE EVİ","BERBER"])
 const bg=pick(["#763933","#32485a","#88532a","#386459","#98312b"]);label(name,x,3.33,f+.35*front,w*.63,.82,bg,"#fff5df",front>0?0:PI,112)
 for(let i=-6;i<=6;i++)box(x+i*1.39,2.84,f+.708*front,1.39,.166,1.236,i%2?accent:white,0,.18*front)
 }
 box(x,1.58,f,w-.2,3.16,.33,0x425563)
 for(let i=-2;i<=2;i++){box(x+i*3.5,.8,f+.185*front,2.21,1.6,.026,pick([0x4b6470,0x566e7e,0x374e58]));box(x+i*3.5,2.44,f+.19*front,1.47,.055,.04,0xd6c9a1)}
 for(let i=1;i<w/2;i++)box(x-w*.5+i*2,1.48,f+.2*front,.09,2.97,.07,white)
 box(x,3.29,f,w,.76,.66,accent);box(x,2.81,f+.68*front,w,.14,1.2,accent,0,.18*front)
 }
 for(let i=shop?2:1;i<Math.floor(h/3);i++){
 for(let s of [-1,1]){
 let a=x+s*(w*.27)
 box(a,i*3+.18,f+.5*front,w*.29,.19,1.26,white)
 box(a,i*3+.68,f+front,w*.29,.94,.13,accent)
 box(a,i*3+1.18,f+front,w*.29,.068,.18,steel)
 if((Math.abs(Math.round(a))+i)%3===0){
  for(let k=-1;k<=1;k++){
   post(a+.63*k,i*3+1.29,f+front*.91,.42,.33,.41,0xac5d3e)
   sphere(a+.63*k,i*3+1.55,f+front*.91,.52,.63,.51,0x568151)
  }
 }
 }}
}
function landmark(x,z,w,h,name,col){
 building(x,z-8,w,16,h)
 box(x,h/2,z-8,w,h,16,col)
 box(x,h+.16,z-8,w+1,.36,17,0x814532)
 for(let i=0;i<Math.floor(w/3);i++)for(let j=0;j<h/3-1;j++)windowUnit(x-w/2+1.65+i*3,4.97+3*j,z,1.82,1.73)
 box(x,1.55,z,w-.5,3.1,.3,0x38505b)
 for(let i=1;i<w/2;i++)box(x-w*.5+i*2,1.54,z+.2,.12,3,.08,white)
 box(x,3.35,z+.76,w,1,1.8,0x234949)
 label(name,x,3.36,z+1.68,Math.min(10,w),.92,'#194141','#fff1cb',0,104)
 for(let s of [-1,1])post(x+s*(w/2-1),1.5,z+1.4,.24,3,.24,white)
}
function town(){
 floor(0,100,1250,1250,4,-.11)
 floor(-20,115,605,371,1,-.006)
 for(let z=0;z<=272;z+=68)street(X(-262,z),z,X(262,z),z,13)
 for(let u=-240;u<=240;u+=80)street(u,0,X(u,272),272,12)
 school()
 landmark(54,-15,23,6,'AYAZIM   KAFE',0xe7b973)
 for(let x of [46,51,57,62]){
 post(x,.46,-11,.11,.89,.11,steel);post(x,.93,-11,1.54,.11,1.54,0xb27042)
 post(x,1.47,-11,.05,2.9,.05,steel);spire(x,2.89,-11,3,.64,3,0xbe432c)
 }
 for(let s of [-1,1])for(let i=0;i<6;i++){
 let x=s*(89+29*i)
 apartment(x,-24,23,20,12+6*Math.floor(rand()*3),true)
 tree(x+5,-9,1);lamp(x-7,-7.42)
 }
 apartment(-55,-24,26,21,18,true)
 label('POLATLI MARKET',-55,3.29,-13.14,9,.74,'#924124','#ffedd1',0,106)
 for(let z=34;z<272;z+=68)for(let u=-200;u<=200;u+=80){
 let x=X(u,z)
 for(let s of [-1,1]){
 let f=z+24*s
 tree(X(u-24,f),f,.72+rand()*.44)
 tree(X(u+22,f),f,.82+rand()*.36)
 if(s>0)lamp(X(u,f),f+2.55)
 }
 if(u===-40&&z===102){
 landmark(-54,87,31,9,'POLATLI   GARI',0xe3bd80)
 const dial=canvas(256,256,c=>{
 c.fillStyle='#fff5d9';c.beginPath();c.arc(128,128,126,0,7);c.fill();c.strokeStyle='#31394a';c.lineWidth=12;c.stroke()
 c.translate(128,128);for(let j=0;j<12;j++){c.rotate(PI/6);c.fillStyle='#31394a';c.fillRect(-4,-111,8,18)}
 c.beginPath();c.moveTo(-57,25);c.lineTo(0,0);c.lineTo(34,-83);c.stroke()})
 const clock=new T.Mesh(new T.PlaneGeometry(2.72,2.72),new T.MeshBasicMaterial({map:dial,transparent:true}));clock.position.set(-54,8.83,87.53);scene.add(clock)
 for(let s of [-1,1]){bench(-54+s*10,91);tree(-54+s*17,93,1.16)}
 
 for(let i=-1;i<=1;i++)box(-68,.1,112+i*3.3,55,.15,.17,steel)
 for(let i=-9;i<=9;i++)box(-68+i*2.7,.053,112,.28,.09,9,0x956143)
 for(let i=0;i<3;i++){let a=-87+i*17;box(a,1.95,112,16,3.4,2.9,0xdddcd2);box(a,1.86,112,16,1.38,3,0xba472b);for(let j=-3;j<=3;j++)box(a+j*2,2.5,112,1.44,.94,3.06,glass)}
 block(-70,112,51,3,4)
 }else if((u===-120&&z<=102)||(u===120&&z===238)){
 floor(x,z,51,46,2,.003)
 for(let i=0;i<16;i++){let a=i*PI/8;tree(x+Math.sin(a)*21,z+Math.cos(a)*19,.84+rand()*.64,i%3===0)}
 for(let i of [-1,1])bench(x+9*i,z+4)
 if(z===34){
 for(let i=0;i<4;i++)box(x,1+i*.58,z,13-2*i,2,9-i,0xcabc9e)
 for(let s of [-1,1])box(x+s*2,9,z,2.3,12,2.8,0xe5d6b7,0,0,s*.145)
 banner(x,17,z);block(x,z,13,9,15)
 }else{
 fountain(scene,x,z);post(x,.45,z,12,.9,12,0xe4d6b9);post(x,.92,z,11,.14,11,0x55abba);post(x,1.67,z,2,2.2,2,white);post(x,2.72,z,4,.4,4,white);block(x,z,11,11,3)
 }
 }else if(u===40&&z===170)landmark(38,150,33,9,'POLATLI   ÇARŞI',0xd8814f)
 
 else if(u===120&&z===170)landmark(79,176,34,12,'KÜLTÜR MERKEZİ',0xd7a56c)
 else if(u===200&&z===170)kartaltepe(block,footprints)
 else if(u===40&&z===238)landmark(-20,219,30,6,'POLATLI   OTOGAR',0xceaa6c)
 else if(u===-120&&z===238){
 landmark(-186,229,44,7,'BOZKIR   /   SANAYİ',0x586670)
 for(let s of [-1,1])for(let i=0;i<3;i++){let a=-186+18*s;wall(a,1.56,236+6*i,3.32,3.12,5.8,i%2?0xcd7832:0x315668)}
 }else if(u===-40&&z===170){
 landmark(-90,175,24,6,'PLATO 06   /   POLİGON',0x34606b)
 }else if(u===-200&&z===170){
 box(x,4,z,26,8,24,0xefe1c5);sphere(x,8,z,24,19,22,0x71958f);building(x,z,26,24,16)
 for(let s of [-1,1]){post(x+s*14,12,z,2.1,24,2.1,0xf6e4bf);post(x+s*14,18,z,3.6,1,3.6,white);spire(x+s*14,27,z,2.2,7,2.2,steel)}
 }else{
 for(let s of [-1,1])for(let r of [-1,1]){
 let a=x+12*s-r*3,b=z+r*11
 apartment(a,b,19+rand()*3,17,6+6*Math.floor(rand()*3),true,r)
 }
 }
 }
 for(let [u,z,txt] of [[0,68,'←  GAR   •   ÇARŞI  →'],[80,136,'POLATLI   /   MERKEZ'],[0,204,'OTOGAR  →'],[-80,136,'13 EYLÜL PARKI  ←'],[160,204,'D200    ANKARA  →'],[-80,68,'DUATEPE   ↑']]){
 const x=X(u,z)+9
 post(x,1.78,z+8,.108,3.56,.108,steel);box(x,3.37,z+8,4.5,.86,.17,steel)
 for(let side of [-1,1])label(txt,x,3.37,z+8+.1*side,4.4,.768,'#235684','#fff9ec',side<0?PI:0,84)
 }
 for(let i=0;i<100;i++){
 let a=i*2.4,x=Math.cos(a)*405-25,z=Math.sin(a)*335+92
 sphere(x,-17,z,120+rand()*180,60+rand()*112,116+rand()*103,pick([0xb99a66,0x998c65,0xb1a267]),a)
 }
 for(let [x,title,color] of [[-140,'SON DURAK   /   SERVİS',0xb64628],[-40,'ÇATI KATI',0x31586c],[45,'POLATLI BANK',0x296253],[130,'SPOR 06',0x484c67]]){
 if(x===-40){flat(wall,block);footprints.push([x,292,25,10])}else{building(x,292,25,10,7);box(x,3.5,292,25,7,10,color)}
 box(x,4.95,286.8,25,.4,1,white)
 for(let k=-4;k<=4;k++)box(x+k*2.62,2.3,286.89,2.45,4.4,.3,glass)
 label(title,x,5.95,286.85,17,1.39,'#122636','#ffe6ae',PI,116)
 if(x===-140){
 box(x,4.8,282,21,.33,10,color)
 for(let d of [-1,1]){post(x+d*8,2.36,281,.42,4.72,.42,white);box(x+d*7,1,281,1.3,2,1,color);box(x+d*7,1.47,280.46,1,.48,.1,steel)}
 }
 }
 nightclub(wall,block,footprints);hideouts(block)
 for(let i=0;i<160;i++){let x=rand()*535-260,z=rand()<.5?-62:287,s=1+rand()*.8;if(z<0||[-140,-40,45,88,130].every(a=>Math.abs(x-a)>16))tree(x,z,s,true)}
}
export function city(){
 town();shore(block);populateCity();batch()
 walker(-55.25,95.4,0,0,'courier');walker(77.8,180,0,0,'director');walker(-21.4,222.8,0,0,'courier');walker(-1.93,-45.64,0,0);walker(-141,106,0,0);walker(39,154,0,0);walker(53,-12.35,0,0);walker(-6,-22,4,.87);walker(12,-23,6,.94);walker(19,-22,5,.77);walker(-17,-7.72,8,.84);walker(46,-8,11,1.08)
 for(let i=0;i<78;i++)walker(-205+rand()*390,68*(i%5)+(i%2?8.3:-8.3),14,1+rand()*.35)
 // Park strollers, Çarşı shoppers & Kartaltepe plaza life
 for(const [x,z,l] of [[-148,98,6],[-134,116,5],[-152,110,7],[28,158,6],[44,158,5],[146,188,6],[164,188,5],[76,186,6],[-46,96,6],[-18,228,6],[84,280,5],[42,279,4]]){
  walker(x,z,l,.85+rand()*.35)
 }
}
export function updateCity(t,focus,hour,dt=.016,inMenu=false){
 for(let flag of flags){let a=flag.geometry.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i);a.setZ(i,.13*x*Math.sin(4*x-5*t+a.getY(i)*.63))}a.needsUpdate=true}
 actors(t,focus,hour)
 clubStep(t,dt,focus)
 cityPropsStep(t,focus,inMenu)
}
