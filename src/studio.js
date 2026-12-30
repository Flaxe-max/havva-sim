import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {scene,camera,renderer,render,canvas,group,part,V,clamp,mix,PI,isMobile} from './scene'
import {ground} from './film'
const $=s=>document.getElementById(s)
export const kit=[
 {title:'KUZGUN',type:'Tabanca • 9mm',count:12,delay:.22,kick:.9,dmg:4,rate:3,rng:3,shape:'M22 19h67l5 2v11H64l-5 10H44l-4 17H23l5-23-6-5z M46 33l-1 6h11l3-6z'},
 {title:'POYRAZ',type:'Karabina • 5.56mm',count:24,delay:.105,kick:.64,dmg:3,rate:5,rng:4,shape:'M3 24h22l7-4h10v-5h12v5h32v4h22v5H86v4H56l4 14-11 2-4-16h-5l-4 16H25l5-17-12-1-15 12z'},
 {title:'BOZKIR',type:'Taktik Tüfek • 7.62mm',count:6,delay:.66,kick:1.5,dmg:5,rate:2,rng:5,shape:'M3 33l22-6h13v-5H25v-7h28v-2h7v11h-7v-2H44v5h24v2h41v4H68v4H49v9H38v-9H28L4 51z'},
 {title:'EL BOMBASI',type:'M67 • Parça Tesirli',throwable:'grenade',count:5,delay:.75,kick:.55,dmg:5,rate:2,rng:3,shape:'M44 10h22v8h6v6h-8c10 7 14 23 11 36-3 11-11 16-20 16s-17-5-20-16c-3-13 1-29 11-36h-8v-6h6v-8z'},
 {title:'MOLOTOF',type:'Yangın Şişesi • Atılır',throwable:'molotov',count:5,delay:.8,kick:.55,dmg:4,rate:2,rng:3,shape:'M48 6l12-4 5 10-8 8v10l12 12v32c0 4-3 7-7 7H46c-4 0-7-3-7-7V42l12-12V20l-5-7 2-7z'},
 {title:'KALDIR',type:'Silahsız • Yumruk',dmg:1,rate:3,rng:1,shape:'M55 9L20 35h10v21h18V39h14v17h18V35h10z'}
]
const UNARMED_IDX=5
export function wheel(ammo=null){
 let markup=''
 const step=360/kit.length,hRad=(step*.465)*PI/180
 const rIn=114,rOut=238
 const arc=(r,a)=>[250+r*Math.sin(a),250-r*Math.cos(a)]
 kit.forEach((a,i)=>{
  const mid=i*step,a0=-hRad,a1=hRad
  const [x1,y1]=arc(rOut,a0),[x2,y2]=arc(rOut,a1),[x3,y3]=arc(rIn,a1),[x4,y4]=arc(rIn,a0)
  const d=`M${x1.toFixed(1)} ${y1.toFixed(1)} A${rOut} ${rOut} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L${x3.toFixed(1)} ${y3.toFixed(1)} A${rIn} ${rIn} 0 0 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`
  const ammoTxt=a.count?String(ammo?.[i]??a.count):''
  markup+='<g data-slot="'+i+'" transform="rotate('+mid+' 250 250)"><path class="sector" d="'+d+'"/><g transform="rotate('+(-mid)+' 250 74)"><path fill-rule="evenodd" transform="translate(208 26) scale(.74)" d="'+a.shape+'"/><text x="250" y="110" text-anchor="middle">'+(i+1)+'  '+a.title+'</text>'+(ammoTxt?'<text class="wAmmo" x="250" y="125" text-anchor="middle">'+ammoTxt+'</text>':'')+'</g></g>'
 })
 $('arms').innerHTML=markup
}
export function highlight(i,ammo=null){
 const g=kit[i]||kit[UNARMED_IDX]
 document.querySelectorAll('#arms g[data-slot]').forEach((el,j)=>{
  el.classList.toggle('chosen',i===j)
  const aEl=el.querySelector('.wAmmo')
  if(aEl&&ammo&&kit[j].count)aEl.textContent=String(ammo[j]??kit[j].count)
 })
 $('gearPreview').hidden=i===UNARMED_IDX||!g.thumb
 if(g.thumb)$('gearPreview').src=g.thumb
 $('gear').innerText=g.title
 $('gearType').innerText=g.type+(g.count&&ammo?' • '+(ammo[i]??g.count)+'/'+g.count:'')
 const bars=$('gearStats')
 if(bars){
  const row=(lbl,v)=>'<div class="gsRow"><span>'+lbl+'</span><i>'+Array.from({length:5},(_,k)=>'<b'+(k<(v||1)?' class="on"':'')+'></b>').join('')+'</i></div>'
  bars.innerHTML=row('HASAR',g.dmg)+row('HIZ',g.rate)+row('MENZİL',g.rng)
 }
}
const metal=(color,r=.41,m=.68)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r})
const steel=metal(0x465260),dark=metal(0x191e26,.58,.28),silver=metal(0x919599),gold=metal(0xba8851),wood=metal(0x824029,.46,.07)
const olive=metal(0x3b4d2b,.52,.22),amberGlass=new T.MeshPhysicalMaterial({color:0x6d4219,roughness:.18,metalness:.1,transparent:true,opacity:.86})
const fireMat=new T.MeshBasicMaterial({color:0xffa030}),ragMat=metal(0xe2d5be,.92,.02)

export function prop(id){
 const g=new T.Group()
 if(id===3){
  // M67 Frag Grenade
  const body=new T.Mesh(new T.SphereGeometry(.056,14,12),olive);body.scale.set(1,1.18,1);body.castShadow=true;g.add(body)
  for(const dy of [-.022,.0,.022]){const r=new T.Mesh(new T.TorusGeometry(.054,.005,6,14),dark);r.rotation.x=PI/2;r.position.y=dy;g.add(r)}
  part(g,0,.074,0,.03,.032,.03,steel,new T.CylinderGeometry(.5,.5,1,10))
  part(g,.016,.065,.022,.016,.056,.012,gold).rotation.z=-.35
  const ring=new T.Mesh(new T.TorusGeometry(.016,.003,6,14),silver);ring.position.set(-.018,.082,0);g.add(ring)
  const tip=group(g,0,.08,0)
  return {g,tip,throwable:'grenade'}
 }
 if(id===4){
  // Molotov Cocktail Glass Bottle + Lit Cloth Fuse
  part(g,0,.045,0,.072,.14,.072,amberGlass,new T.CylinderGeometry(.48,.5,1,12))
  part(g,0,.135,0,.038,.05,.038,amberGlass,new T.CylinderGeometry(.35,.55,1,10))
  part(g,0,.025,0,.062,.085,.062,new T.MeshBasicMaterial({color:0xd86b24}),new T.CylinderGeometry(.46,.48,1,10))
  part(g,0,.175,.012,.018,.065,.018,ragMat).rotation.x=.42
  const flame=new T.Mesh(new T.IcosahedronGeometry(.026,1),fireMat);flame.position.set(0,.21,.028);g.add(flame)
  const tip=group(g,0,.21,.028)
  return {g,tip,throwable:'molotov',flame}
 }
 const long=id>0
 const panel=(z,y,d,h,w,color,x=0,angle=0)=>{
  let m=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,.18*Math.min(d,h,w)),color)
  m.position.set(x,y,z);m.rotation.x=angle;m.castShadow=m.receiveShadow=true;g.add(m);return m
 }
 const tube=(z,y,len,r,c)=>{let m=part(g,0,y,z,1,1,1,c,new T.CylinderGeometry(r,r,len,32));m.rotation.x=PI/2;return m}
 panel(-.008,.003,.062,.142,.046,long?dark:wood,0,.23)
 panel(.048,.084,long?.294:.244,.071,.052,steel)
 panel(.05,.051,.21,.026,.059,dark)
 panel(.057,-.002,.071,.009,.016,dark);panel(.09,.026,.009,.052,.016,dark)
 for(let s of [-1,1]){
  for(let j=0;j<8;j++)panel(-.054+j*.008,.083,.003,.047,.003,dark,.026*s,.15)
  panel(.086,.084,.09,.012,.003,long?gold:silver,.027*s)
  for(let j=0;j<6;j++)panel(-.013+j*.004,-.048+j*.012,.043,.003,.004,dark,.023*s,.21)
 }
 panel(-.051,.126,.032,.019,.046,dark);panel(.147,.129,.015,.024,.008,dark)
 let end=.189
 if(long){
  end=id===1?.584:.77
  tube((end+.14)*.5,.092,end-.14,.019,steel)
  panel(.275,.068,.219,.082,.067,id===1?dark:wood)
  panel(-.203,.066,.231,.066,.057,id===1?dark:wood)
  panel(-.312,.036,.07,.128,.061,id===1?steel:wood)
  panel(-.349,.03,.02,.139,.064,dark)
  panel(.137,-.018,.071,id===1?.179:.104,.043,dark,0,-.18)
  for(let j=0;j<13;j++)panel(.166+j*.016,.121,.008,.012,.06,steel)
  if(id===2){
   tube(.05,.173,.235,.026,dark);tube(.16,.173,.087,.039,steel);tube(-.071,.173,.05,.032,dark)
   panel(.03,.136,.086,.043,.023,silver)
  }else{
   for(let i=0;i<7;i++)panel(.211+.023*i,.071,.009,.039,.069,steel)
   panel(.055,.139,.066,.046,.036,dark)
  }
 }
 tube(end-.014,.09,.053,.024,dark);tube(end+.013,.09,.002,.014,metal(0x060606))
 const tip=group(g,0,.09,end+.024)
 return {g,tip}
}
function thumbnail(prop,id){
 const obj=prop.g,world=new T.Scene(),bounds=new T.Box3().setFromObject(obj),center=bounds.getCenter(new V())
 const sz=bounds.getSize(new V())
 const w=id>=3?Math.max(.34,sz.y*2.2):Math.max(.56,sz.z*1.08)
 const c=new T.OrthographicCamera(-w*.5,w*.5,w*.25,-w*.25,.01,6)
 c.position.copy(center).add(new V(id>=3?-1.2:-2,id>=3?.2:.32,-.56));c.lookAt(center)
 world.environment=scene.environment
 const key=new T.DirectionalLight(0xffe5b9,3.2);key.position.set(-2,4,1)
 const fill=new T.DirectionalLight(0xbed7ff,4.3);fill.position.set(1,1,-2)
 world.add(obj,key,fill,new T.AmbientLight(0xffffff,1.25))
 const tw=isMobile?256:480,th=isMobile?128:240
 const rt=new T.WebGLRenderTarget(tw,th,{samples:isMobile?0:2})
 rt.texture.colorSpace=T.SRGBColorSpace
 const alpha=renderer.getClearAlpha();renderer.setClearAlpha(0)
 renderer.setRenderTarget(rt);renderer.render(world,c);renderer.setRenderTarget(null)
 const buf=new Uint8Array(tw*th*4)
 renderer.readRenderTargetPixels(rt,0,0,tw,th,buf)
 renderer.setClearAlpha(alpha);rt.dispose();world.remove(obj)
 const out=document.createElement('canvas');out.width=tw;out.height=th
 const ctx=out.getContext('2d'),im=ctx.createImageData(tw,th)
 for(let y=0;y<th;y++)im.data.set(buf.subarray(y*tw*4,(y+1)*tw*4),(th-1-y)*tw*4)
 ctx.putImageData(im,0,0);kit[id].thumb=out.toDataURL()
}
function studioSet(){
 const stage=new T.Scene()
 stage.background=new T.Color(0xc4d3da);stage.fog=new T.FogExp2(0x909ba8,.012);stage.environment=scene.environment;stage.environmentIntensity=.53
 const sun=new T.DirectionalLight(0xffdcab,3.3);sun.position.set(-7,12,5);sun.castShadow=true
 sun.shadow.mapSize.set(isMobile?768:1536,isMobile?768:1536);Object.assign(sun.shadow.camera,{top:19,bottom:-19,left:-20,right:20,near:.2,far:54});sun.shadow.normalBias=.015;sun.shadow.bias=-.0003
 sun.target.position.z=-6;stage.add(sun,sun.target,new T.HemisphereLight(0xc5e6ff,0xb78862,1.2))
 const b=(x,y,z,w,h,d,c)=>part(stage,x,y,z,w,h,d,c)
 const cr=isMobile?256:512
 const concrete=canvas(cr,cr,c=>{c.fillStyle='#706d68';c.fillRect(0,0,cr,cr);for(let j=0;j<(isMobile?15000:60000);j++){c.fillStyle=Math.random()>.5?'#f9f5da16':'#0f172122';c.fillRect(Math.random()*cr,Math.random()*cr,2,2)}c.strokeStyle='#343739';c.lineWidth=4;c.strokeRect(0,0,cr,cr)})
 concrete.wrapS=concrete.wrapT=T.RepeatWrapping;concrete.repeat.set(8,10)
 const floor=new T.Mesh(new T.PlaneGeometry(36,46),ground(concrete))
 floor.rotation.x=-PI/2;floor.position.z=-5;floor.receiveShadow=true;stage.add(floor)
 const white=0xdcd6ba,orange=0xd45621,slate=0x273441
 function graphic(x,y,z,width,height,text,ink,bg){
  let tex=canvas(1024,256,c=>{c.fillStyle=bg;c.fillRect(0,0,1024,256);c.fillStyle=ink;c.font='194px BC';c.textBaseline='middle';c.textAlign='center';c.fillText(text,512,108,978)})
  const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:tex}));m.position.set(x,y,z);stage.add(m)
 }
 b(0,5,-19,32,10,.6,slate);b(0,1.19,-18.65,32,2.38,.14,0x785443)
 for(let i=-7;i<=7;i++)b(2*i,5,-18.48,.136,10,.24,0x161f28)
 graphic(0,5.7,-18.23,11.5,2.8,'PLATO   06','#f7e4b3','#a13f20')
 for(let s of [-1,1]){
  b(s*12,4,-6,.35,8,30,0x4f6067)
  b(s*11.75,1.21,-6,.31,2.42,30,orange)
  for(let i=0;i<6;i++){
   let z=5-i*4
   b(s*11.52,4.8,z,.42,9.6,.46,slate)
   b(s*10.5,1.21,z,1.9,2.42,3.7,0x364955)
   for(let k=0;k<5;k++)b(s*(9.55+.4*k),1.25,z+1.86,.055,2.4,.07,0x84979a)
  }
  for(let i=0;i<3;i++){
   b(s*(3+i*3),.012,-6,.064,.014,25,white)
   graphic(s*(4+i*2.56),3.46,-18.22,1.72,.92,'0'+(i+1),'#ffcf71','#1a2930')
  }
 }
 for(let i=0;i<7;i++){
  b(0,9,6-i*4,24,.4,.36,slate)
  b(0,8.75,6-i*4,6,.09,.18,new T.MeshBasicMaterial({color:0xfff3cf}))
 }
 for(let i=-15;i<16;i++)b(i*.59,.014,1,.32,.015,.38,i%2?orange:0x292931).rotation.y=.31
 const targets=[]
 const face=canvas(512,512,c=>{
 for(let [r,color] of [[256,'#253747'],[247,'#f6d89c'],[231,'#d14c17'],[161,'#fff7dc'],[154,'#172d3a'],[101,'#f6eee0'],[91,'#ff571b'],[42,'#ffe4a2']]){
 c.beginPath();c.arc(256,256,r,0,2*PI);c.fillStyle=color;c.fill()
 }})
 for(let [x,z,y] of [[0,-8,1.49],[-3.1,-10,1.95],[3.35,-11,1.12],[-6.47,-14,1.18],[6.42,-13,2.36],[-1.7,-16,2.69],[1.85,-15,2.83]]){
  let root=group(stage,x,.15,z)
  part(root,0,y/2,0,.09,y,.094,steel)
  part(root,0,y,0,1,1,1,dark,new T.CylinderGeometry(.72,.72,.14,48)).rotation.x=PI/2
  let disk=new T.Mesh(new T.CircleGeometry(.71,64),new T.MeshStandardMaterial({map:face,emissiveMap:face,emissive:0x555555}));root.add(disk);disk.position.set(0,y,.076)
  b(x,.096,z,1.72,.192,.84,slate);b(x,.156,z+.428,1.45,.042,.024,orange)
  targets.push({root,disk,x,down:0})
 }
 return {stage,targets}
}
export function studio(person,play,noise){
 const {stage,targets}=studioSet(),models=kit.slice(0,5).map((_,i)=>prop(i)),pos=new V(0,.023,5)
 models.forEach(thumbnail)
 const flash=isMobile?{intensity:0,position:new V()}:new T.PointLight(0xffad52,0,4),ray=new T.Raycaster()
 const flare=new T.Mesh(new T.IcosahedronGeometry(.078,1),new T.MeshBasicMaterial({color:new T.Color(5,2,.45)}))
 if(!isMobile)stage.add(flash)
 stage.add(flare)
 const glints=Array.from({length:24},()=>{
  let o=part(stage,0,0,0,.018,.018,.081,new T.MeshBasicMaterial({color:new T.Color(3,1.3,.23)}))
  o.visible=false;return {o,v:new V(),life:0}
 })
 const dust=canvas(64,64,c=>{
  let g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#efd9c1ac');g.addColorStop(1,'#9b968500')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const smoke=Array.from({length:9},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:dust,transparent:true,depthWrite:false}))
  o.visible=false;stage.add(o);return o})
 let counter=0
 const state={active:false,id:0,aim:false,shoot:false,score:0,hits:0,wave:1,spent:0,mag:kit.slice(0,3).map(k=>k.count),t:0}
 let yaw=0,elev=0,zoom=0,kick=0,reload=0,wait=0,lit=0,bloom=0,pause=0,impact=0,move=0
 function equip(i){
  const safeId=i>2?0:i
  if(!state.active){state.active=true;stage.add(person.root);yaw=.029;elev=0;pos.set(0,.023,5)}
  models.forEach(({g},j)=>{g.visible=safeId===j;if(!g.parent)person.root.add(g)})
  state.id=safeId;state.tap=state.aim=state.shoot=false;kick=zoom=wait=reload=0;lit=0;impact=0
  play(284,.12,.044,'triangle',89)
 }
 function exit(){
  state.active=state.tap=state.shoot=state.aim=false
  models.forEach(({g})=>g.removeFromParent())
  scene.add(person.root)
 }
 function load(){
  if(!reload&&state.mag[state.id]<kit[state.id].count){reload=1.13;play(193,.15,.078,'square',72)}
 }
 function spark(pt){
  for(let {o,v} of glints){
   o.visible=true;o.position.copy(pt);v.set(Math.random()-.5,Math.random()*.77,Math.random()*.51).multiplyScalar(6)
   o.lookAt(pt.clone().add(v))
  }
  impact=.33
 }
 function modelPuff(puff,id){
  models[id].tip.getWorldPosition(puff.position)
  puff.material.opacity=.6;puff.visible=true;puff.scale.setScalar(.09)
 }
 function fire(){
  let {id}=state,k=kit[id]
  if(wait>0||reload>0||pause>0)return
  if(!state.mag[id]){load();return}
  state.mag[id]--;state.spent++;wait=k.delay;kick+=.056*k.kick;bloom=Math.min(35,bloom+14*k.kick);lit=.079
  let puff=smoke[counter++%smoke.length];modelPuff(puff,id)
  noise(id);play(123-id*18,.24,.17,'triangle',31)
  ray.setFromCamera({x:(Math.random()-.5)*move*.019,y:(Math.random()-.5)*move*.019},camera)
  const hit=ray.intersectObjects(targets.filter(o=>!o.down).map(o=>o.disk),false)[0]
  if(hit){
   let target=targets.find(o=>o.disk===hit.object)
   target.down=.001;state.hits++
   let center=hit.uv.distanceTo(new T.Vector2(.5,.5))<.187
   state.score+=center?150:100;spark(hit.point);play(center?1540:1070,.24,.054,'sine',810)
   $('strike').animate([{opacity:1,transform:'scale(1.4)'},{opacity:1,transform:'scale(.85)'},{opacity:0,transform:'scale(.76)'}],{duration:290})
   $('points').textContent=center?'+150   •   TAM İSABET':'+100'
   $('points').animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -33px'}],{duration:710})
   if(targets.every(t=>t.down)){pause=2;play(630,.42,.049,'sine',1050)}
  }else{
   let hit=ray.ray.intersectPlane(new T.Plane(new V(0,0,1),18.2),new V())
   if(hit&&Math.abs(hit.x)<12&&hit.y>0&&hit.y<9)spark(hit)
  }
 }
 function look(dx,dy){yaw=clamp(yaw-dx*(.0032-.00158*zoom),-1.07,1.07);elev=clamp(elev-dy*(.0026-.00129*zoom),-.36,.43)}
 function frame(dt,keys){
  const {id}=state,k=kit[id],model=models[id];state.t+=dt
  const pressed=code=>Number(keys.has(code))
  let dx=pressed('KeyD')-pressed('KeyA'),dz=pressed('KeyS')-pressed('KeyW')
  move=mix(move,Math.min(1,Math.abs(dx)+Math.abs(dz)),1-Math.exp(-14*dt))
  let speed=state.aim?1.48:3.18
  pos.x=clamp(pos.x+dx*dt*speed,-6.8,6.8);pos.z=clamp(pos.z+dz*dt*speed,1.65,6.58)
  look((pressed('ArrowRight')-pressed('ArrowLeft'))*dt*320,(pressed('ArrowDown')-pressed('ArrowUp'))*dt*300)
  wait=Math.max(0,wait-dt);lit-=dt;impact-=dt
  if(reload>0){reload-=dt;if(reload<=0){state.mag[id]=k.count;play(370,.093,.057,'square',92)}}
  if(pause>0){pause-=dt;if(pause<=0){state.wave++;for(let a of targets)a.down=0}}
  zoom=mix(zoom,state.aim&&!reload?1:0,1-Math.exp(-dt*14));kick*=Math.exp(-13*dt);bloom*=Math.exp(-5*dt)
  person.root.position.copy(pos);person.root.rotation.set(0,PI+yaw,0);person.update(dt,move*speed,null,0,0)
  let drop=reload>0?Math.sin(PI*reload/1.13):0
  // The character's idle clip moves both shoulders. Place the prop relative to their midpoint.
  const shoulders=['LeftArm','RightArm'].map(key=>person.root.worldToLocal(person.bones[key].getWorldPosition(new V())))
  const mid=shoulders[0].clone().lerp(shoulders[1],.5)
  let pivot=model.g
  pivot.position.copy(mid).add(new V(-.097,-.111+.112*zoom-.15*drop,.291+.049*zoom-kick*.85))
  pivot.rotation.set(-elev-kick*1.5+.28*(1-zoom)+drop*.64,-.034,.4*drop,'YXZ')
  pivot.updateMatrix()
  for(let s of [-1,1]){
   let hand=new V(s<0?-.025:.062,s<0?.01:-.013,s<0?-.051:id===0?-.006:.076).applyMatrix4(pivot.matrix)
   let side=s<0?'Right':'Left';person.reach(side,hand,1)
   person.aim(side+'Hand',side+'HandMiddle1',[-s*.42,.14,.87],1)
  }
  const dir=new V(-Math.sin(yaw),0,-Math.cos(yaw)),right=new V(Math.cos(yaw),0,-Math.sin(yaw))
  camera.position.copy(pos).addScaledVector(dir,-(2.41-1.52*zoom)).addScaledVector(right,.52-.139*zoom)
  camera.position.y+=1.66-.085*zoom+Math.sin(state.t*9)*move*.018
  camera.rotation.set(elev+kick-.009*(1-zoom),yaw,Math.sin(state.t*80)*kick*.095,'YXZ')
  camera.fov=56-zoom*(id===2?27:17)+kick*14;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  for(let [i,o] of targets.entries()){
   if(o.down)o.down+=dt
   o.root.rotation.x=-PI/2*T.MathUtils.smoothstep(o.down,0,.28)
   o.root.position.x=o.x+(state.wave>1?Math.sin(state.t*(.6+i*.084)+i*2)*Math.min(1.35,.55*(state.wave-1)):0)
   o.root.updateMatrixWorld()
  }
  if(state.tap||state.shoot||keys.has('Space')){fire();state.tap=false;if(id!==1)state.shoot=false}
  for(let puff of smoke)if(puff.visible){puff.position.y+=dt*.3;puff.position.x+=dt*.14;puff.scale.addScalar(dt*.62);puff.material.opacity-=dt*.92;if(puff.material.opacity<0)puff.visible=false}
  model.tip.getWorldPosition(flash.position);flare.position.copy(flash.position);flare.visible=lit>0;flash.intensity=Math.max(0,lit*66)
  for(let {o,v} of glints){o.visible=impact>0;if(o.visible){o.position.addScaledVector(v,dt);v.y-=dt*10;o.scale.z=impact*.32}}
  $('sight').style.setProperty('--spread',(13+19*(1-zoom)+move*9+bloom)+'px')
  $('ammo').innerHTML=k.title+' &nbsp; <b>'+String(state.mag[id]).padStart(2,'0')+'</b> / '+k.count
  $('rangeStat').textContent=state.score+' PUAN   /   TUR '+state.wave+'   •   '+targets.filter(t=>t.down).length+' / 7'
 }
 return {equip,exit,load,frame,targets,stage,state}
}
