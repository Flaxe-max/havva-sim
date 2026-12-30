// Pooled AAA GPU Soft Volumetric Explosion, Smoke, Fire, Spark, Grenade & Molotov Physics Engine
// ZERO extra PointLights -> ZERO Three.js PBR shader recompiles/stalls during gunfire or blasts on mobile!
import * as T from 'three'
import {scene,canvas,group,PI,clamp} from './scene'
import {hits} from './city'

const puffs=[],sparks=[],blasts=[],throwables=[],fireZones=[]
const sparkGeo=new T.BoxGeometry(.08,.08,.34)
const ringGeo=new T.RingGeometry(.45,1.0,28)

const softTex=canvas(128,128,c=>{
 const g=c.createRadialGradient(64,64,4,64,64,64)
 g.addColorStop(0,'rgba(255,255,255,1)')
 g.addColorStop(.32,'rgba(255,255,255,0.86)')
 g.addColorStop(.68,'rgba(255,255,255,0.34)')
 g.addColorStop(1,'rgba(255,255,255,0)')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const scorchTex=canvas(128,128,c=>{
 const g=c.createRadialGradient(64,64,10,64,64,62)
 g.addColorStop(0,'rgba(12,12,14,0.88)')
 g.addColorStop(.55,'rgba(20,18,16,0.52)')
 g.addColorStop(1,'rgba(20,18,16,0)')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const fireRingTex=canvas(128,128,c=>{
 const g=c.createRadialGradient(64,64,4,64,64,62)
 g.addColorStop(0,'rgba(255,220,90,0.92)')
 g.addColorStop(.45,'rgba(255,95,20,0.72)')
 g.addColorStop(1,'rgba(160,30,10,0)')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const scorchGeo=new T.PlaneGeometry(1,1)

for(let i=0;i<64;i++){
 const additive=i%3===0
 const m=new T.Sprite(new T.SpriteMaterial({
  map:softTex,color:0xffffff,transparent:true,opacity:0,depthWrite:false,
  blending:additive?T.AdditiveBlending:T.NormalBlending
 }))
 m.visible=false;scene.add(m)
 puffs.push({m,life:0,max:1,vx:0,vy:0,vz:0,s0:.6,s1:3.5,op:.8})
}
for(let i=0;i<36;i++){
 const m=new T.Mesh(sparkGeo,new T.MeshBasicMaterial({color:0xffd86b,transparent:true,opacity:0,depthWrite:false}))
 m.visible=false;scene.add(m)
 sparks.push({m,life:0,max:.5,vx:0,vy:0,vz:0,grav:12})
}
for(let i=0;i<6;i++){
 const core=new T.Sprite(new T.SpriteMaterial({map:softTex,color:0xffdf80,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
 const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xffa43c,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 const scorch=new T.Mesh(scorchGeo,new T.MeshBasicMaterial({map:scorchTex,transparent:true,opacity:0,depthWrite:false}))
 const flashGlow=new T.Mesh(scorchGeo,new T.MeshBasicMaterial({map:fireRingTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
 ring.rotation.x=-PI/2;scorch.rotation.x=-PI/2;flashGlow.rotation.x=-PI/2
 core.visible=ring.visible=scorch.visible=flashGlow.visible=false
 scene.add(core,ring,scorch,flashGlow)
 blasts.push({core,ring,scorch,flashGlow,life:0,max:.8,scorchLife:0,scale:1})
}
for(let i=0;i<6;i++){
 const root=group(scene)
 const body=new T.Mesh(new T.SphereGeometry(.09,10,8),new T.MeshStandardMaterial({color:0x3e522d,roughness:.5}))
 const led=new T.Mesh(new T.SphereGeometry(.045,8,6),new T.MeshBasicMaterial({color:0xff3526}))
 led.position.y=.09;root.add(body,led);root.visible=false
 throwables.push({root,body,led,active:false,kind:'grenade',vx:0,vy:0,vz:0,fuse:0,age:0,onBoom:null,sfx:null})
}
for(let i=0;i<5;i++){
 const mat=new T.MeshBasicMaterial({map:fireRingTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
 const mesh=new T.Mesh(scorchGeo,mat);mesh.rotation.x=-PI/2;mesh.visible=false
 scene.add(mesh)
 fireZones.push({mesh,mat,x:0,z:0,life:0,max:8.5,rad:3.6,vfxCd:0,dmgCd:0,onTick:null})
}

export function warmVfxShaders(fn){
 const restore=[]
 const showOne=o=>{if(o&&!o.visible){restore.push(o);o.visible=true}}
 showOne(puffs[0]?.m);showOne(puffs[2]?.m);showOne(sparks[0]?.m)
 showOne(blasts[0]?.core);showOne(blasts[0]?.ring);showOne(blasts[0]?.scorch);showOne(blasts[0]?.flashGlow)
 showOne(throwables[0]?.root);showOne(fireZones[0]?.mesh)
 fn()
 for(const o of restore)o.visible=false
}

let pIdx=0,sIdx=0,bIdx=0,tIdx=0,fIdx=0
function emitPuff(x,y,z,vx,vy,vz,col,s0,s1,dur,op=.76){
 const p=puffs[pIdx++%puffs.length]
 p.life=p.max=dur;p.vx=vx;p.vy=vy;p.vz=vz;p.s0=s0;p.s1=s1;p.op=op
 p.m.position.set(x,y,z);p.m.scale.setScalar(s0);p.m.visible=true
 p.m.material.color.setHex(col);p.m.material.opacity=op
}

export function spawnSpark(x,y,z,col=0xffd268,count=5,speed=5.5){
 for(let i=0;i<count;i++){
  const s=sparks[sIdx++%sparks.length]
  s.life=s.max=.22+Math.random()*.26;s.grav=11
  s.vx=(Math.random()-.5)*speed;s.vy=1.5+Math.random()*speed*.7;s.vz=(Math.random()-.5)*speed
  s.m.position.set(x,y,z);s.m.lookAt(x+s.vx,y+s.vy,z+s.vz)
  s.m.material.color.setHex(col);s.m.material.opacity=.95;s.m.visible=true
 }
}

export function triggerExplosion(x,y,z,scale=1,sfx=null){
 const b=blasts[bIdx++%blasts.length]
 b.life=b.max=.78;b.scorchLife=14;b.scale=scale
 b.core.position.set(x,y+.8*scale,z);b.core.scale.setScalar(2.4*scale);b.core.visible=true;b.core.material.opacity=1
 b.ring.position.set(x,Math.max(.09,y-.2),z);b.ring.scale.setScalar(.7*scale);b.ring.visible=true;b.ring.material.opacity=.82
 b.scorch.position.set(x,.065,z);b.scorch.scale.setScalar(6.2*scale);b.scorch.visible=true;b.scorch.material.opacity=.85
 b.flashGlow.position.set(x,.09,z);b.flashGlow.scale.setScalar(9.5*scale);b.flashGlow.visible=true;b.flashGlow.material.opacity=.92

 const fireCols=[0xfff0aa,0xff962b,0xff4d18,0x24201e,0x36322f]
 for(let i=0;i<16;i++){
  const a=Math.random()*PI*2,r=(.3+Math.random()*1.5)*scale,fire=i<9
  emitPuff(
   x+Math.cos(a)*r,y+.35+Math.random()*1.1*scale,z+Math.sin(a)*r,
   Math.cos(a)*(1.4+Math.random()*3.0)*scale,(fire?2.6:3.8)+Math.random()*4.4*scale,Math.sin(a)*(1.4+Math.random()*3.0)*scale,
   fireCols[fire?i%3:3+(i%2)],1.4*scale,(fire?4.8:6.6)*scale,fire?.7+Math.random()*.45:1.5+Math.random()*.8,fire?.88:.72
  )
 }
 for(let i=0;i<12;i++){
  const s=sparks[sIdx++%sparks.length]
  const a=Math.random()*PI*2,sp=(4.8+Math.random()*9.5)*scale
  s.life=s.max=.55+Math.random()*.5;s.grav=14
  s.vx=Math.cos(a)*sp;s.vy=(4.8+Math.random()*7.8)*scale;s.vz=Math.sin(a)*sp
  s.m.position.set(x,y+.5,z);s.m.material.color.setHex(i%3?0xff9c38:0x363230);s.m.material.opacity=1;s.m.visible=true
 }
 sfx?.explosion(scale)
}

export function spawnFirePool(x,z,sfx=null,onTick=null){
 const f=fireZones[fIdx++%fireZones.length]
 f.x=x;f.z=z;f.life=f.max=8.5;f.vfxCd=0;f.dmgCd=0;f.onTick=onTick
 f.mesh.position.set(x,.075,z);f.mesh.scale.setScalar(f.rad*2.3);f.mesh.visible=true;f.mat.opacity=.92
 for(let i=0;i<10;i++){
  const a=Math.random()*PI*2,r=Math.random()*2.2
  emitPuff(x+Math.cos(a)*r,.45,z+Math.sin(a)*r,(Math.random()-.5)*1.8,2.2+Math.random()*2.8,(Math.random()-.5)*1.8,i%3?0xff7a1e:0xffcc55,.9,2.8,.85,.85)
 }
 sfx?.crash(.9)
}

export function spawnThrowable(kind,pos,vel,sfx=null,onBoom=null){
 const th=throwables[tIdx++%throwables.length]
 th.active=true;th.kind=kind;th.age=0;th.fuse=kind==='grenade'?1.35:3.5;th.sfx=sfx;th.onBoom=onBoom
 th.vx=vel.x;th.vy=vel.y;th.vz=vel.z
 th.root.position.copy(pos);th.root.rotation.set(0,0,0);th.root.visible=true
 th.body.material.color.setHex(kind==='molotov'?0x9c551a:0x3e522d)
 th.led.material.color.setHex(kind==='molotov'?0xffaa2b:0xff3526)
 th.body.scale.set(1,kind==='molotov'?1.55:1.15,1)
 return th
}

export function stepVfx(dt,vehicles,playerHeli,policeHeli){
 // 1. Physics Throwables (M67 Frag Grenades + Molotov Cocktails!)
 for(const th of throwables){
  if(!th.active)continue
  th.age+=dt;th.fuse-=dt
  th.vy-=16.5*dt
  const nx=th.root.position.x+th.vx*dt,ny=th.root.position.y+th.vy*dt,nz=th.root.position.z+th.vz*dt
  let impacted=false
  if(hits(nx,nz,.15,Math.max(.1,ny))){
   if(th.kind==='molotov')impacted=true
   else{th.vx*=-.42;th.vz*=-.42;th.sfx?.tone(320,.05,.04,'triangle',140)}
  }else{
   th.root.position.x=nx;th.root.position.z=nz
  }
  if(ny<=.09){
   th.root.position.y=.09
   if(th.kind==='molotov')impacted=true
   else if(Math.abs(th.vy)>2.2){th.vy=-th.vy*.34;th.vx*=.46;th.vz*=.46;th.sfx?.tone(240,.04,.04,'triangle',120)}
   else{th.vy=0;th.vx*=.72;th.vz*=.72}
  }else th.root.position.y=ny

  // Direct hit against a car!
  for(const v of vehicles){
   if(!v.root.visible||v.destroyed)continue
   const d=Math.hypot(th.root.position.x-v.root.position.x,th.root.position.z-v.root.position.z)
   if(d<1.85&&th.root.position.y<1.95){
    if(th.kind==='molotov'){impacted=true;break}
    th.vx*=-.18;th.vz*=-.18;th.fuse=Math.min(th.fuse,.32)
   }
  }

  th.root.rotation.x+=dt*9.5;th.root.rotation.z+=dt*6.2
  if(th.kind==='molotov'&&Math.random()<.55)emitPuff(th.root.position.x,th.root.position.y+.1,th.root.position.z,0,1.1,0,0xffa633,.18,.65,.32,.75)
  else if(th.kind==='grenade')th.led.visible=Math.sin(th.age*26)>0

  if((th.kind==='molotov'&&impacted)||th.fuse<=0){
   th.active=false;th.root.visible=false
   const p=th.root.position
   if(th.kind==='grenade'){
    triggerExplosion(p.x,p.y+.35,p.z,2.15,th.sfx)
    th.onBoom?.('grenade',p.x,p.y,p.z)
   }else{
    spawnFirePool(p.x,p.z,th.sfx,(fx,fz,fdt)=>th.onBoom?.('molotov',fx,0,fz,fdt))
    th.onBoom?.('molotov',p.x,0,p.z,.25)
   }
  }
 }

 // 2. Burning Molotov Fire Zones
 for(const f of fireZones){
  if(f.life<=0)continue
  f.life-=dt
  if(f.life<=0){f.mesh.visible=false;continue}
  const fade=clamp(f.life/1.8,0,1)
  f.mat.opacity=.72*fade*(.85+.15*Math.sin(f.life*18))
  f.vfxCd-=dt
  if(f.vfxCd<=0){
   f.vfxCd=.11
   const a=Math.random()*PI*2,r=Math.random()*2.3
   emitPuff(f.x+Math.cos(a)*r,.28,f.z+Math.sin(a)*r,(Math.random()-.5)*.9,1.8+Math.random()*1.6,(Math.random()-.5)*.9,Math.random()<.65?0xff6c1a:0x2b2724,.65,1.9,.62,.78*fade)
  }
  f.dmgCd-=dt
  if(f.dmgCd<=0){f.dmgCd=.22;f.onTick?.(f.x,f.z,.22)}
 }

 // 3. Blasts, Puffs & Sparks
 for(const b of blasts){
  if(b.scorchLife>0){
   b.scorchLife-=dt
   if(b.scorchLife<=0)b.scorch.visible=false
   else b.scorch.material.opacity=Math.min(.85,b.scorchLife*.15)
  }
  if(b.life<=0)continue
  b.life-=dt
  if(b.life<=0){b.core.visible=b.ring.visible=b.flashGlow.visible=false;continue}
  const f=1-b.life/b.max
  b.flashGlow.material.opacity=Math.max(0,(1-f)*(1-f)*.92)
  b.core.scale.setScalar((2.2+f*7.5)*b.scale);b.core.material.opacity=Math.max(0,(1-f*1.4))
  b.ring.scale.setScalar((.8+f*10.5)*b.scale);b.ring.material.opacity=Math.max(0,(1-f)*.72)
 }
 for(const p of puffs){
  if(p.life<=0)continue
  p.life-=dt
  if(p.life<=0){p.m.visible=false;continue}
  const f=1-p.life/p.max
  p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt
  p.vy*=.98;p.vx*=.97;p.vz*=.97
  p.m.scale.setScalar(p.s0+(p.s1-p.s0)*f)
  p.m.material.opacity=Math.max(0,(1-f)*p.op)
 }
 for(const s of sparks){
  if(s.life<=0)continue
  s.life-=dt
  if(s.life<=0){s.m.visible=false;continue}
  s.vy-=s.grav*dt
  s.m.position.x+=s.vx*dt;s.m.position.y+=s.vy*dt;s.m.position.z+=s.vz*dt
  if(s.m.position.y<.05){s.m.position.y=.05;s.vy*=-.35;s.vx*=.6;s.vz*=.6}
  s.m.lookAt(s.m.position.x+s.vx,s.m.position.y+s.vy,s.m.position.z+s.vz)
  s.m.material.opacity=clamp(s.life/s.max,0,1)
 }

 for(const v of vehicles){
  if(!v||!v.root.visible)continue
  const hp=v.hp??100,burn=v.burnT>0
  if(hp>62&&!burn)continue
  v.vfxCd=(v.vfxCd||0)-dt
  if(v.burnT>0)v.burnT-=dt
  if(v.vfxCd<=0){
   v.vfxCd=burn?.16:(hp<=30?.09:.17)
   const q=v.root.position,hx=q.x+Math.sin(v.yaw)*(v.bike?.1:1.35),hz=q.z+Math.cos(v.yaw)*(v.bike?.1:1.35)
   if(hp<=30&&!v.destroyed){
    emitPuff(hx,1.0,hz,(Math.random()-.5)*.9,1.8+Math.random()*1.4,(Math.random()-.5)*.9,Math.random()<.55?0xff6a1a:0x23201e,.95,2.4,.6,.85)
   }else{
    emitPuff(hx,1.05,hz,(Math.random()-.5)*.7,1.5+Math.random()*.9,(Math.random()-.5)*.7,burn?0x1f1e1c:0xa6adb5,.85,2.3,.92,burn?.65:.44)
   }
  }
 }

 const emitAirSmoke=(pos,hp,crashing,obj)=>{
  if(!pos||(hp>115&&!crashing))return
  obj._airVfxCd=(obj._airVfxCd||0)-dt
  if(obj._airVfxCd<=0){
   obj._airVfxCd=crashing?.05:.11
   const fire=crashing||hp<55
   emitPuff(pos.x,pos.y+.6,pos.z,(Math.random()-.5)*1.4,1.2+Math.random()*1.5,(Math.random()-.5)*1.4,fire&&Math.random()<.5?0xff6d1c:0x262422,1.3,3.8,.95,.84)
  }
 }
 if(playerHeli&&!playerHeli.destroyed)emitAirSmoke(playerHeli.root.position,playerHeli.hp??220,false,playerHeli)
 if(policeHeli&&policeHeli.heli.visible)emitAirSmoke(policeHeli.heli.position,policeHeli.hp??180,!!policeHeli.crashing,policeHeli)
}
