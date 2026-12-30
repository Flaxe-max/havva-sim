import * as T from 'three'
import {scene,camera,PI,group,rounded,part,shadow,canvas,V,clamp,mix,draw} from './scene'
import {LANDMARKS} from './polatli-data'

const $=id=>document.getElementById(id)
const GAR=LANDMARKS.gar,KUL=LANDMARKS.kultur,PK=LANDMARKS.park

export const stories=[
 {name:'Son Makara',sub:'Polatlı Garı   /   Kültür Merkezi',start:[GAR.doorX,GAR.doorZ+2],steps:[
  ['Son Makara','Garda Cem’den film kutusunu al.',GAR.doorX,GAR.doorZ,'Film kutusunu al'],
  ['Son Makara','Bir araçla Kültür Merkezi’ne git.',KUL.doorX,KUL.doorZ+7,'Teslimat'],
  ['Son Makara','İn ve projektörün başına geç.',KUL.doorX,KUL.doorZ,'Projektörü ayarla']
 ]},
 {name:'Tarçın',sub:'13 Eylül Parkı',start:[PK.doorX,PK.doorZ],steps:[
  ['Tarçın','Parkta İkbal’le konuş.',PK.doorX-.3,PK.doorZ-2,'İkbal’le konuş'],
  ['Tarçın','Havuzun batısını ara. Havlamayı dinle.',PK.x-10,PK.z,'Tarçın’ı çağır'],
  ['Tarçın','Tarçın’ı yürüyerek İkbal’e götür.',PK.doorX-.3,PK.doorZ-2,'İkbal’e seslen']
 ]}
]

export function dog(){
 let root=group(scene),body=group(root),head=group(body,0,.49,.26),legs=[]
 const fur=0xb96e34,cream=0xffdda1,black=0x251e1e
 rounded(body,0,.36,0,.32,.37,.69,fur)
 rounded(head,0,.066,0,.31,.324,.315,fur)
 rounded(head,0,.013,.127,.2,.146,.165,cream)
 rounded(head,0,.031,.208,.082,.061,.062,black)
 rounded(body,0,.41,.245,.303,.103,.218,0x117c8b)
 for(let s of [-1,1]){
  rounded(head,s*.072,.092,.135,.041,.053,.038,black)
  rounded(head,s*.15,.05,-.007,.085,.237,.153,0x7a4020).rotation.z=s*.22
  for(let j of [-1,1]){
   let g=group(body,s*.091,.327,j*.19)
   rounded(g,0,-.128,0,.112,.304,.122,fur);rounded(g,0,-.272,.014,.116,.091,.155,cream);legs.push({g,s:s*j})
  }
 }
 let tail=group(body,0,.396,-.247);rounded(tail,0,.097,-.123,.082,.081,.374,fur).rotation.x=.65
 shadow(root,1,1.3);root.visible=false
 return {root,body,head,legs,tail}
}

function booth(){
 let rig=group(scene,KUL.doorX,.04,KUL.doorZ)
 const lamp=new T.PointLight(0xffba6d,0,4)
 rig.add(lamp);lamp.position.set(0,1.35,-.48)
 part(rig,0,.77,0,1.82,.09,1,0x82533a)
 for(let s of [-1,1])part(rig,s*.74,.372,0,.09,.743,.79,0x242837)
 part(rig,0,1.081,0,.65,.541,.72,0x3b4953)
 const reels=[]
 for(let s of [-1,1]){
  let g=group(rig,0,1.506,s*.245)
  part(g,0,0,0,1,1,1,0xcbc4b2,new T.CylinderGeometry(.225,.225,.084,48)).rotation.z=PI/2
  reels.push(g)
 }
 part(rig,0,1.151,-.428,1,1,1,0x212733,new T.CylinderGeometry(.129,.129,.19,32)).rotation.x=PI/2
 const tex=canvas(1024,480,c=>{
  let grad=c.createLinearGradient(0,0,0,460);grad.addColorStop(0,'#22354b');grad.addColorStop(1,'#ffa54e');c.fillStyle=grad;c.fillRect(0,0,1024,480)
  c.fillStyle='#ffdc8a';c.beginPath();c.arc(714,242,131,0,7);c.fill()
  c.fillStyle='#fff6dc';c.textAlign='center';c.font='106px BC';c.fillText('SON MAKARA',512,180)
  c.font='600 23px Segoe UI';c.fillText('B İ R   P O L A T L I   H İ K Â Y E S İ',512,396)
 })
 let screen=new T.Mesh(new T.PlaneGeometry(8.2,3.85),new T.MeshBasicMaterial({map:tex}))
 rig.add(screen);screen.position.set(0,4.5,-3.94)
 const light=new T.Mesh(new T.ConeGeometry(1.86,4.75,60,1,true),new T.MeshBasicMaterial({color:0xffdc8e,transparent:true,opacity:.064,depthWrite:false,blending:T.AdditiveBlending}))
 light.position.set(0,2.83,-2.18);light.rotation.x=2.337;rig.add(light)
 const item=group(scene)
 part(item,0,0,0,1,1,1,0xb29a71,new T.CylinderGeometry(.247,.247,.068,48)).rotation.x=PI*.5
 part(item,0,0,0,.269,.093,.075,0x8c3d25)
 rig.visible=item.visible=false
 return {rig,lamp,reels,screen,item,light}
}

export function director(){
 const pup=dog(),film=booth(),trail=[]
 const state={id:-1,step:0,left:90,clock:0,scenes:null,focus:0,fix:false,arrived:false}
 const pupStart=[PK.x-14,PK.z-6]
 function place(id,step){
  state.id=id;state.step=step;state.arrived=false;state.fix=false;state.scenes=null;state.left=90
  pup.root.visible=id===1;pup.root.position.set(pupStart[0],.023,pupStart[1]);pup.root.rotation.y=.9
  film.rig.visible=id===0;film.item.visible=id===0&&step===0;film.item.position.set(GAR.doorX-.9,1.06,GAR.doorZ-1.4);film.screen.visible=false
  film.lamp.intensity=0;trail.length=0
  $('focusGame').hidden=true;$('timed').hidden=true
 }
 function update(dt,p){
  let s=state;s.clock+=dt
  if(s.id===0){
   film.item.visible=s.step===0
   film.screen.visible=s.fix||s.step>=3
   film.light.visible=film.screen.visible;film.light.material.opacity=.053+.012*Math.sin(s.clock*34);film.lamp.intensity=film.screen.visible?3:0
   for(let reel of film.reels)reel.rotation.x+=film.screen.visible?dt*4:0
  }else if(s.id===1){
   let {root,body,head,tail,legs}=pup,q=root.position,moving=false
   if(s.step===2){
    if(!trail.length||trail.at(-1).distanceTo(p)>.47)trail.push(p.clone().setY(.023))
    if(trail.length>1&&q.distanceTo(trail[0])<.22)trail.shift()
    if(q.distanceTo(p)>1.14&&trail.length){
     let direction=trail[0].clone().sub(q)
     root.rotation.y=Math.atan2(direction.x,direction.z);moving=true
     q.addScaledVector(direction.normalize(),Math.min(dt*5.95,q.distanceTo(trail[0])))
    }
    s.arrived=Math.hypot(q.x-(PK.doorX-1),q.z-(PK.doorZ-2))<5.2
   }
   if(!moving)root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
   if(s.step>=3)root.rotation.y=Math.atan2(PK.doorX-1-q.x,PK.doorZ-2-q.z)
   tail.rotation.y=.86*Math.sin(s.clock*13);head.rotation.z=.17*Math.sin(s.clock*2.2)
   body.position.y=moving?.041*Math.abs(Math.cos(s.clock*13)):.013*Math.sin(s.clock*3)
   for(let a of legs)a.g.rotation.x=moving?a.s*Math.sin(s.clock*13)*.72:0
  }
 }
 function cinematic(which,done){
  if(state.id===1&&which==='end')pup.root.position.set(PK.doorX-1.8,.023,PK.doorZ-1.4)
  const intro=which==='intro',outro=which==='end'
  let scenes
  if(state.id===0){
   scenes=intro?[
    [[GAR.doorX-13,5.3,GAR.doorZ+8],[GAR.doorX-5,3.4,GAR.doorZ+6],[GAR.doorX,3.1,GAR.z],'Bu akşam açık hava sinemasında eski bir Polatlı filmi gösterilecek.'],
    [[GAR.doorX+1.4,1.65,GAR.doorZ+1.2],[GAR.doorX+.7,1.53,GAR.doorZ+1.1],[GAR.doorX-1.1,1.28,GAR.doorZ-1.4],'Cem  •  Son kutu Ankara’dan yeni geldi. Bunu bekliyorlar, Havva.']
   ]:outro?[
    [[KUL.doorX+2.4,1.6,KUL.doorZ+1.2],[KUL.doorX+1,1.37,KUL.doorZ+1],[KUL.doorX,1.29,KUL.doorZ],'Ece  •  İşte bu! Bak, jenerikte dedemin adı geçiyor.'],
    [[KUL.doorX-1,3.6,KUL.doorZ+5],[KUL.doorX,4.1,KUL.doorZ+3.3],[KUL.doorX,4.5,KUL.doorZ-4],'Işıklar sönüyor. Balkonlardan bile filmi izleyenler var.']
   ]:[
    [[GAR.doorX-2.4,1.7,GAR.doorZ+1.4],[GAR.doorX-1.8,1.6,GAR.doorZ+1.8],[GAR.doorX,1.46,GAR.doorZ+2.3],'Havva  •  Ben götürürüm. Sen Ece’ye haber ver.'],
    [[KUL.doorX+9,5.3,KUL.doorZ+15],[KUL.doorX+5,4.28,KUL.doorZ+12],[KUL.doorX,2.42,KUL.doorZ-4],'Ece  •  Kültür Merkezi’nin önündeyim. Gösterime doksan saniye kaldı.']
   ]
  }else{
   scenes=intro?[
    [[PK.x-8,4.5,PK.z+8],[PK.x-5,3.0,PK.z+7],[PK.x,1.57,PK.z],'Parkta bir tasma, bir de üzerinde telefon numarası yazan küçük bir künye.'],
    [[PK.doorX+1.4,1.7,PK.doorZ],[PK.doorX+.9,1.59,PK.doorZ-.2],[PK.doorX-1,1.39,PK.doorZ-2],'İkbal  •  Bir ses duyup koştu. Havuzun öteki tarafına gitti galiba.']
   ]:outro?[
    [[PK.doorX-2.5,1.32,PK.doorZ+.8],[PK.doorX-2,1.03,PK.doorZ+.2],[PK.doorX-.9,1.01,PK.doorZ-1.4],'İkbal  •  Tarçın! Bir daha beni böyle korkutma, olur mu?'],
    [[PK.doorX-4,2.6,PK.doorZ+4],[PK.doorX-6,3.35,PK.doorZ+5],[PK.doorX-1,.92,PK.doorZ-2],'İkbal  •  Sağ ol Havva. Bir dahaki park turu hep beraber.']
   ]:[
    [[pupStart[0]+2,.64,pupStart[1]+1.2],[pupStart[0]+1.1,.56,pupStart[1]+1],[pupStart[0],.51,pupStart[1]],'Havva  •  Hey, merhaba. Seni arıyorduk. Hadi, İkbal’e dönelim.']
   ]
  }
  state.scenes={list:scenes,i:0,time:0,done}
  $('filmTag').textContent=intro?'POLATLI  /  ŞEHİR HİKÂYELERİ':outro?'HİKÂYE TAMAMLANDI':'POLATLI'
  $('filmTitle').textContent=stories[state.id].name.toLocaleUpperCase('tr')
 }
 function finish(){let f=state.scenes?.done;state.scenes=null;f?.()}
 function shot(dt){
  let c=state.scenes;if(!c)return
  c.time+=dt;if(c.time>3.72){c.i++;c.time=0}
  if(c.i>=c.list.length)return finish()
  const [a,b,look,text]=c.list[c.i]
  $('caption').textContent=text
  camera.position.fromArray(a).lerp(new V(...b),c.time/3.72)
  camera.fov=mix(48,42,c.time/3.72);camera.updateProjectionMatrix();camera.lookAt(...look)
  draw(camera.position)
 }
 function focus(dt,keys){
  state.focus=clamp(state.focus+dt*.46*(Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))),0,1)
  let diff=Math.abs(state.focus-.684)
  $('slider').style.left=state.focus*100+'%';$('focusGame').classList.toggle('aligned',diff<.05)
  $('focusCaption').innerText=diff<.05?'GÖRÜNTÜ NET   /   E İLE BAŞLAT':'A  /  D   •   NETLİĞİ AYARLA'
  $('world').style.filter='blur('+Math.max(0,(diff-.032)*17)+'px)'
  camera.position.set(KUL.doorX,3.3,KUL.doorZ+5.2);camera.fov=41;camera.updateProjectionMatrix();camera.lookAt(KUL.doorX,4.5,KUL.doorZ-4)
  draw(camera.position)
 }
 return {state,pup,place,update,cinematic,finish,shot,focus}
}
