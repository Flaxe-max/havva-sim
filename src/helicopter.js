// Flyable 3D Polatlı Helicopter (AS350 / Bell style)
// Full arcade-sim physics: collective climb/descend, pitch forward/back, yaw/roll banking,
// rooftop landings, controllable searchlight, companion door-gunner & copilot auto-flight!
import * as T from 'three'
import {scene,group,part,rounded,link,shadow,V,PI,clamp,mix,canvas} from './scene'
import {LANDMARKS,WORLD} from './polatli-data'
import {hits,roofHeightAt} from './city'

export function createHeli(){
 const hx=LANDMARKS.helipad.x,hz=LANDMARKS.helipad.z
 const root=group(scene,hx,0,hz)
 const body=group(root)
 const sh=shadow(root,4.4,6.8)

 const navy=0x172940,gold=0xffcb3d,white=0xeef2f7,dark=0x1a202c,metal=0x8d9aa8
 const glass=new T.MeshPhysicalMaterial({color:0x3e6c88,transparent:true,opacity:.52,roughness:.12,metalness:.2,side:T.DoubleSide})

 // Landing skids
 for(const s of [-1,1]){
  link(body,[s*1.05,.12,-1.6],[s*1.05,.12,1.9],.09,dark)
  link(body,[s*1.05,.12,1.9],[s*1.05,.38,2.25],.08,dark)
  link(body,[s*1.05,.12,-.55],[s*.72,.92,-.45],.08,metal)
  link(body,[s*1.05,.12,.95],[s*.72,.92,.85],.08,metal)
 }

 // Main sculpted cabin + nose
 rounded(body,0,1.42,.45,1.88,1.58,3.65,navy)
 rounded(body,0,1.15,.55,1.94,.52,3.4,white)
 part(body,0,1.22,.45,1.96,.18,3.1,gold)
 // Panoramic glass cockpit front & side doors
 rounded(body,0,1.62,1.55,1.62,1.02,1.65,glass)
 for(const s of [-1,1]){
  part(body,s*.94,1.62,.35,.06,.78,1.55,glass)
  // Openable / framed side step for door-gunner!
  part(body,s*1.02,.76,-.25,.28,.07,1.4,dark)
 }
 // Top turbine cowling
 rounded(body,0,2.28,-.2,1.12,.56,2.15,navy)
 part(body,0,2.32,-1.18,.48,.34,.55,dark) // Exhaust

 // Tail boom + vertical fin + horizontal stabilizers
 link(body,[0,1.68,-1.15],[0,1.76,-5.4],.28,navy)
 part(body,0,1.76,-3.8,1.9,.08,.48,gold)
 part(body,0,2.15,-5.35,.14,1.55,.88,navy)
 part(body,0,2.78,-5.35,.16,.24,.94,gold)

 // Tail marking: POLATLI 06
 const lbl=canvas(256,64,c=>{c.fillStyle='#172940';c.fillRect(0,0,256,64);c.fillStyle='#ffcb3d';c.font='bold 34px Segoe UI';c.textAlign='center';c.fillText('POLATLI  06',128,44)})
 for(const s of [-1,1]){
  const m=new T.Mesh(new T.PlaneGeometry(1.4,.34),new T.MeshBasicMaterial({map:lbl}))
  m.position.set(s*.18,1.76,-2.7);m.rotation.y=s*PI/2;body.add(m)
 }

 // Rotor mast & 4-blade Main Rotor
 part(body,0,2.72,.15,.16,.68,.16,metal)
 const mainRotor=group(body,0,3.04,.15)
 part(mainRotor,0,0,0,.38,.14,.38,dark)
 for(let i=0;i<4;i++){
  const blade=part(mainRotor,0,0,0,.22,.03,7.8,i%2?dark:0x2a3342)
  blade.rotation.y=i*PI/2
  const tip=part(mainRotor,Math.sin(i*PI/2)*3.75,0,Math.cos(i*PI/2)*3.75,.24,.035,.45,gold)
  tip.rotation.y=i*PI/2
 }
 // Spinning translucent rotor blur disc (visible at high RPM!)
 const discMat=new T.MeshBasicMaterial({color:0xc8d8e8,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
 const rotorDisc=new T.Mesh(new T.RingGeometry(.45,3.95,32),discMat)
 rotorDisc.rotation.x=-PI/2;rotorDisc.position.y=3.02;body.add(rotorDisc)

 // Tail Rotor
 const tailRotor=group(body,.22,2.22,-5.4)
 part(tailRotor,0,0,0,.06,1.25,.12,gold)
 part(tailRotor,0,0,0,.06,.12,1.25,dark)

 // Navigation strobe lights & controllable belly spotlight
 const navL=new T.MeshBasicMaterial({color:0xff2838}),navR=new T.MeshBasicMaterial({color:0x28ff6a})
 part(body,-.98,1.55,.2,.14,.14,.14,navL)
 part(body,.98,1.55,.2,.14,.14,.14,navR)
 const spot=new T.SpotLight(0xfff4d0,0,90,.42,.55,1.2)
 spot.position.set(0,.9,1.8)
 const spotTarget=new T.Object3D();spotTarget.position.set(0,-20,16)
 body.add(spot,spotTarget);spot.target=spotTarget

 const heli={
  isHeli:true,bike:false,passenger:false,
  name:'Polatlı Helikopter',plate:'TC-PLT',
  root,body,mainRotor,tailRotor,discMat,spot,shadow:sh,
  wheels:[],fronts:[],door:null,otherDoor:null,steer:null,beams:{visible:false},
  home:[hx,hz,0],radius:2.4,
  yaw:0,turn:0,speed:0,
  hp:220,maxHp:220,destroyed:false,respawnT:0,
  vel:new V(),alt:0,rpm:0,pitch:0,roll:0,spotOn:true
 }

 function reset(x=hx,z=hz,y=0,yaw=0){
  heli.root.visible=true;heli.destroyed=false;heli.hp=heli.maxHp;heli.respawnT=0
  heli.root.position.set(x,y,z)
  heli.alt=y;heli.yaw=heli.root.rotation.y=yaw
  heli.vel.set(0,0,0);heli.speed=0;heli.rpm=0;heli.pitch=0;heli.roll=0;heli.turn=0
  heli.body.rotation.set(0,0,0)
 }

 function step(dt,t,occupied,fwd,side,up,down,copilotGoal,night){
  // Spool rotor RPM up when occupied, spool down smoothly on ground when exited
  const targetRpm=occupied?1:(heli.alt>.3?.85:0)
  heli.rpm=mix(heli.rpm,targetRpm,1-Math.exp(-dt*(occupied?2.4:1.1)))
  mainRotor.rotation.y+=dt*(1.5+heli.rpm*28)
  tailRotor.rotation.x+=dt*(2+heli.rpm*34)
  discMat.opacity=clamp((heli.rpm-.45)*.38,0,.22)
  spot.intensity=(occupied&&heli.spotOn&&(night>.35||heli.alt>4))?160:0

  const pos=heli.root.position
  const groundY=roofHeightAt(pos.x,pos.z)

  if(occupied){
   let cFwd=fwd,cSide=side,cUp=up,cDown=down
   // Copilot AI auto-flight toward GPS / mission waypoint while player shoots from side door!
   if(copilotGoal){
    const dx=copilotGoal[0]-pos.x,dz=copilotGoal[1]-pos.z,d=Math.hypot(dx,dz)
    const wantAlt=Math.max(26,groundY+18)
    cUp=heli.alt<wantAlt-2?1:0
    cDown=heli.alt>wantAlt+4?1:0
    if(d>14){
     const wantYaw=Math.atan2(dx,dz)
     const diff=Math.atan2(Math.sin(wantYaw-heli.yaw),Math.cos(wantYaw-heli.yaw))
     cSide=clamp(-diff*1.6,-1,1)
     cFwd=clamp(d/30,.25,1)
    }else{
     // Orbit smoothly around target so player gets clean shots!
     cSide=.35;cFwd=.25
    }
   }

   // Yaw & bank control
   heli.turn=mix(heli.turn,-cSide,1-Math.exp(-dt*6))
   heli.yaw+=heli.turn*dt*1.55

   // Collective vertical thrust (once rotor is spooled past 55%)
   const canLift=heli.rpm>.52
   const vertInput=(cUp?1:0)-(cDown?1:0)
   if(canLift){
    const wantVy=vertInput*12.5
    heli.vel.y=mix(heli.vel.y,wantVy,1-Math.exp(-dt*4.5))
   }else{
    heli.vel.y=Math.min(0,heli.vel.y-dt*9)
   }

   // Horizontal thrust when airborne (or light hover taxi)
   const airborne=heli.alt>groundY+.25
   const maxSp=29
   const ax=Math.sin(heli.yaw),az=Math.cos(heli.yaw)
   const targetVx=airborne?ax*cFwd*maxSp:0
   const targetVz=airborne?az*cFwd*maxSp:0
   heli.vel.x=mix(heli.vel.x,targetVx,1-Math.exp(-dt*(airborne?2.2:5)))
   heli.vel.z=mix(heli.vel.z,targetVz,1-Math.exp(-dt*(airborne?2.2:5)))

   // Apply horizontal movement & building collision when low
   const nx=clamp(pos.x+heli.vel.x*dt,WORLD.minX+14,WORLD.maxX-14)
   const nz=clamp(pos.z+heli.vel.z*dt,WORLD.minZ+14,WORLD.maxZ-14)
   if(!hits(nx,nz,2.2,heli.alt+1.2)){pos.x=nx;pos.z=nz}
   else{
    const imp=Math.hypot(heli.vel.x,heli.vel.z)
    if(imp>10)heli.hp=Math.max(0,heli.hp-imp*1.8)
    heli.vel.x*=-.25;heli.vel.z*=-.25
   }

   const newGround=roofHeightAt(pos.x,pos.z)
   const prevVy=heli.vel.y
   heli.alt=clamp(heli.alt+heli.vel.y*dt,newGround,95)
   if(heli.alt<=newGround+.02){
    if(prevVy<-9.5)heli.hp=Math.max(0,heli.hp+prevVy*4.5)
    heli.alt=newGround;heli.vel.y=Math.max(0,heli.vel.y)
   }

   // Dynamic visual pitch & banking roll
   heli.pitch=mix(heli.pitch,airborne?cFwd*.24:0,1-Math.exp(-dt*5))
   heli.roll=mix(heli.roll,airborne?heli.turn*.32:0,1-Math.exp(-dt*5))
  }else{
   // Gentle auto-settle if exited just above ground
   if(heli.alt>groundY){
    heli.vel.y=Math.max(-9,heli.vel.y-dt*6)
    heli.alt=Math.max(groundY,heli.alt+heli.vel.y*dt)
   }else{heli.vel.set(0,0,0)}
   heli.pitch=mix(heli.pitch,0,1-Math.exp(-dt*4))
   heli.roll=mix(heli.roll,0,1-Math.exp(-dt*4))
  }

  // Slight hover bob when airborne
  const hoverBob=heli.alt>groundY+.4?Math.sin(t*3.2)*.09:0
  pos.y=heli.alt+hoverBob
  heli.root.rotation.y=heli.yaw
  heli.body.rotation.x=heli.pitch
  heli.body.rotation.z=heli.roll
  heli.speed=Math.hypot(heli.vel.x,heli.vel.z)
  // Scale ground shadow with altitude
  const hAbove=Math.max(0,heli.alt-groundY)
  sh.position.y=-hAbove+.04
  sh.scale.setScalar(clamp(1+hAbove*.03,1,2.2))
  sh.material.opacity=clamp(.42-hAbove*.006,.08,.42)
 }

 return {heli,reset,step}
}
