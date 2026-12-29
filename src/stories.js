import * as T from 'three'
import {scene,camera,PI,group,rounded,part,shadow,canvas,V,clamp,mix,draw} from './scene'
const $=id=>document.getElementById(id)
export const stories=[
 {name:'Son Makara',sub:'Polatlı Garı   /   Kültür Merkezi',start:[-54,98.6],steps:[
 ['Son Makara','Garda Cem’den film kutusunu al.',-54,96,'Film kutusunu al'],
 ['Son Makara','Bir araçla Kültür Merkezi’ne git.',79,190,'Teslimat'],
 ['Son Makara','İn ve projektörün başına geç.',79,182.7,'Projektörü ayarla']
 ]},
 {name:'Tarçın',sub:'13 Eylül Parkı',start:[-140,109],steps:[
 ['Tarçın','Parkta İkbal’le konuş.',-140.3,107,'İkbal’le konuş'],
 ['Tarçın','Havuzun batısını ara. Havlamayı dinle.',-149,102,'Tarçın’ı çağır'],
 ['Tarçın','Tarçın’ı yürüyerek İkbal’e götür.',-140.4,107,'İkbal’e seslen']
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
 }}
 let tail=group(body,0,.396,-.247);rounded(tail,0,.097,-.123,.082,.081,.374,fur).rotation.x=.65
 shadow(root,1,1.3);root.visible=false
 return {root,body,head,legs,tail}
}
function booth(){
 let rig=group(scene,79,.04,182)
 const lamp=new T.PointLight(0xffba6d,0,4)
 rig.add(lamp);lamp.position.set(0,1.35,-.48)
 part(rig,0,.77,0,1.82,.09,1,0x82533a)
 for(let s of [-1,1])part(rig,s*.74,.372,0,.09,.743,.79,0x242837)
 part(rig,0,1.081,0,.65,.541,.72,0x3b4953)
 const reels=[]
 for(let s of [-1,1]){
 let g=group(rig,0,1.506,s*.245)
 part(g,0,0,0,1,1,1,0xcbc4b2,new T.CylinderGeometry(.225,.225,.084,48)).rotation.z=PI/2
 for(let j=0;j<5;j++)part(g,0,Math.sin(1.257*j)*.13,Math.cos(1.257*j)*.13,1,1,1,0x283340,new T.CylinderGeometry(.059,.059,.089,20)).rotation.z=PI/2
 reels.push(g)
 }
 part(rig,0,1.151,-.428,1,1,1,0x212733,new T.CylinderGeometry(.129,.129,.19,32)).rotation.x=PI/2
 const tex=canvas(1024,480,c=>{
 let grad=c.createLinearGradient(0,0,0,460);grad.addColorStop(0,'#22354b');grad.addColorStop(1,'#ffa54e');c.fillStyle=grad;c.fillRect(0,0,1024,480)
 c.fillStyle='#ffdc8a';c.beginPath();c.arc(714,242,131,0,7);c.fill()
 for(let i=0;i<33;i++){let x=i*32,y=271+Math.sin(i*7.214)*37;c.fillStyle='#223347';c.fillRect(x,y,33,221);c.fillStyle='#fbc278';for(let j=0;j<3;j++)c.fillRect(x+6,y+11+j*24,7,10)}
 c.fillStyle='#fff6dc';c.textAlign='center';c.font='106px BC';c.shadowBlur=12;c.shadowColor='#0c1f3088';c.fillText('SON MAKARA',512,180);c.shadowBlur=0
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
 function place(id,step){
  state.id=id;state.step=step;state.arrived=false;state.fix=false;state.scenes=null;state.left=90
  pup.root.visible=id===1;pup.root.position.set(-161.5,.023,94.3);pup.root.rotation.y=.9
  film.rig.visible=id===0;film.item.visible=id===0&&step===0;film.item.position.set(-54.97,1.06,95.56);film.screen.visible=false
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
   let {root,body,head,tail,legs}=pup,q=root.position
   let moving=false
   if(s.step===2){
    if(!trail.length||trail.at(-1).distanceTo(p)>.47)trail.push(p.clone().setY(.023))
    if(trail.length>1&&q.distanceTo(trail[0])<.22)trail.shift()
    if(q.distanceTo(p)>1.14&&trail.length){
     let direction=trail[0].clone().sub(q)
     root.rotation.y=Math.atan2(direction.x,direction.z);moving=true
     q.addScaledVector(direction.normalize(),Math.min(dt*5.95,q.distanceTo(trail[0])))
    }
    s.arrived=Math.hypot(q.x+141,q.z-106)<4.62
   }
   if(!moving)root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
   if(s.step>=3)root.rotation.y=Math.atan2(-141-q.x,106-q.z)
   tail.rotation.y=.86*Math.sin(s.clock*13);head.rotation.z=.17*Math.sin(s.clock*2.2)
   body.position.y=moving?.041*Math.abs(Math.cos(s.clock*13)):.013*Math.sin(s.clock*3)
   for(let a of legs)a.g.rotation.x=moving?a.s*Math.sin(s.clock*13)*.72:0
  }
 }
 function cinematic(which,done){
  if(state.id===1&&which==='end')pup.root.position.set(-141.96,.023,106.88)
  const intro=which==='intro',outro=which==='end'
  let scenes
  if(state.id===0){
   scenes=intro?[
    [[-67,5.35,104],[-59,3.4,102],[-54,3.15,88],'Bu akşam açık hava sinemasında eski bir Polatlı filmi gösterilecek.'],
    [[-52.6,1.67,97.2],[-53.26,1.53,97.14],[-55.17,1.28,95.5],'Cem  •  Son kutu Ankara’dan yeni geldi. Bunu bekliyorlar, Havva.']
   ]:outro?[
    [[81.46,1.6,183.22],[80.08,1.37,183.04],[79,1.29,182],'Ece  •  İşte bu! Bak, jenerikte dedemin adı geçiyor.'],
    [[78,3.63,187],[79,4.1,185.31],[79,4.5,178],'Işıklar sönüyor. Balkonlardan bile filmi izleyenler var.']
   ]:[
    [[-56.44,1.73,97.4],[-55.8,1.6,97.81],[-54,1.46,98.3],'Havva  •  Ben götürürüm. Sen Ece’ye haber ver.'],
    [[88,5.3,198],[84,4.28,195],[79,2.42,178],'Ece  •  Kültür Merkezi’nin önündeyim. Gösterime doksan saniye kaldı.']
   ]
  }else{
   scenes=intro?[
    [[-156,4.56,110],[-153,3.03,109],[-148,1.57,102],'Parkta bir tasma, bir de üzerinde telefon numarası yazan küçük bir künye.'],
    [[-139.21,1.72,107.65],[-139.68,1.59,107.5],[-141,1.39,106],'İkbal  •  Bir ses duyup koştu. Havuzun öteki tarafına gitti galiba.']
   ]:outro?[
    [[-143,1.32,108.7],[-142.52,1.03,108.15],[-140.89,1.01,106.62],'İkbal  •  Tarçın! Bir daha beni böyle korkutma, olur mu?'],
    [[-145,2.6,112],[-147,3.35,113],[-141,.92,106],'İkbal  •  Sağ ol Havva. Bir dahaki park turu hep beraber.']
   ]:[
    [[-159.61,.64,95.45],[-160.47,.56,95.28],[-161.5,.51,94.3],'Havva  •  Hey, merhaba. Seni arıyorduk. Hadi, İkbal’e dönelim.']
   ]
  }
  state.scenes={list:scenes,i:0,time:0,done}
  $('filmTag').textContent=intro?'POLATLI  /  ŞEHİR HİKÂYELERİ':outro?'HİKÂYE TAMAMLANDI':'POLATLI'
  $('filmTitle').textContent=stories[state.id].name.toLocaleUpperCase('tr')
 }
 function finish(){
  let f=state.scenes?.done;state.scenes=null;f?.()
 }
 function shot(dt){
  let c=state.scenes
  if(!c)return
  c.time+=dt
  if(c.time>3.72){c.i++;c.time=0}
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
  camera.position.set(79,3.3,187.2);camera.fov=41;camera.updateProjectionMatrix();camera.lookAt(79,4.5,178)
  draw(camera.position)
 }
 return {state,pup,place,update,cinematic,finish,shot,focus}
}
