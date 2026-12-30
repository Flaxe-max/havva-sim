import {rural,shoreAction,boatStep,dock} from './outskirts'
import {homeZone,extras} from './flat'
import {clubZone,nearHideout} from './club'
import {mobile,touch,touchState} from './touch'
import {createAudio} from './sfx'
import {createDuo} from './duo'
import {createRadio} from './radio'
let pad=()=>{}
import {cityLife} from './life'
let daily
import {call,transport,fare} from './dispatch'
import {handset} from './phone'
import {mall,mallStep,inside,mallHit,atLift,shopNear,spots} from './mall'
import {closest,colors} from './atlas'
import {weather,atmosphere,prefs,ambience,climates} from './weather'
import {safe,street,crowd,setupStreets} from './streets'
import {quality} from './scene'
import {native,selectable,fullscreen,optionMenu} from './front'
import {director,stories} from './stories'
import {kit,wheel,highlight,studio} from './studio'
import {settings} from './film'
import * as T from 'three'
import {V,PI,mix,clamp,scene,camera,draw,resize} from './scene'
import {city,updateCity,hits,places} from './city'
import {garage,character,rides,traffic,animateVehicle} from './vehicles'
import {mapDraw,pointAt,setPin,pin,initRoute,resetRoute} from './nav'
const $=id=>document.getElementById(id),keys=new Set(),held=k=>keys.has(k)
const ui=['phone','menu','hud','modal','mapLayer','load','wheel','range','cinema','focusGame','prefs']
let mode='load',game=false,person,ride=null,boarding=null,seat=0,walkSpeed=0,heading=0,pitch=.215,zoom=4.1,face=PI,t=0,clock=489,vy=0,jump=0
let simTime=0,driveLook=0,routeTick=0,toastTimer,popupAction,cut=0,sfx,duo,radioCtrl,duoHold=null,duoTimer=null
const p=new V(0,0,7.82),velocity=new V(),focus=new V(),eye=new V()
const storeKey='havva.polatli.v1'
let save={},photo=null
try{save=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
let stage=save.stage||0
const marker=new T.Mesh(new T.RingGeometry(1.22,1.33,56),new T.MeshBasicMaterial({color:0xffc32a,transparent:true,opacity:.79,side:T.DoubleSide,depthWrite:false}))
 marker.rotation.x=-PI/2;marker.visible=false;scene.add(marker)
 const tasks=[
 ['İlk zil','Okul bahçesine gir.',0,-16],
 ['İlk zil','11/A sınıfında öğretmeninle konuş.',0,-44.5,'Öğretmeninle konuş','Edebiyat öğretmeni','Havva, okul gazetesi için “Polatlı’nın Hafızası” dosyasını hazırlıyoruz. Ayazım’da seni eski bir fotoğraf bekliyor. Önce başlığı seçelim. Hangisi doğru yazılmış?',['Polatlının Hafızası','Polatlı’nın Hafızası','Polatlı’Nın Hafızası'],1,'Özel ada gelen ilgi ekini kesme işaretiyle ayır.'],
 ['Arka sıradaki zarf','Ayazım Kafe’den zarfı al.',54,-10.8,'Zarfı al','Ayazım Kafe','Zarfın arkasına bir not düşülmüş. “Eski istasyonun önünde buluşalım. Aynı kareyi yıllar sonra yeniden çek.” Garın önündeki sarı işarete git.'],
 ['Aynı kare','Polatlı Garı’nın fotoğrafını çek.',-54,97,'Fotoğraf çek','Polatlı Garı','Eski fotoğraftaki saat hâlâ aynı yerde. Şimdi 13 Eylül Parkı’ndaki arkadaşına uğra. Röportaj metnini o hazırladı.'],
 ['Son prova','13 Eylül Parkı’nda notları al.',-140,107,'Notları al','İkbal','Sunuma bir de grafik ekleyelim. 80 öğrenciden 20’si okula yürüyerek geliyormuş. Grafikte yürüyenlerin payını kaç yazalım?',['%20','%25','%40'],1,'20’yi 80’e bölüp sonucu 100 ile çarp.'],
 ['Son prova','Okuldaki kürsüye dön.',0,-44.5,'Sunumu yap','11/A  •  Sunum','Eski garın iki fotoğrafı perdede yan yana. Sınıftan biri eski karede dedesini tanıyor. Dosyan okul gazetesinin kapağında! Teneffüste çarşıdaki buluşmaya da yetişebilirsin.'],
 ['Ders çıkışı','Çarşıda arkadaşlarınla buluş.',38,155,'Buluşmaya katıl','Ders çıkışı','Okul gazetesi basıldı. İlk kopya senin, Havva! Şimdi Polatlı’yı gezebilir ya da menüden hikâyeyi yeniden başlatabilirsin.']
]

let service,phone,movie,chapter,pupTimer=0,climate,mixBus,amb,ops,rangeRequest=false,free=false,focused=-1,navMenu,navBox,userTime=null,heroSwitch=null
let wallet={balance:240,top:'#ffffff',paint:null}
try{Object.assign(wallet,JSON.parse(localStorage.getItem('havva.wallet')))}catch{}
const HERO_META=[['HAVVA','İşlerden +10 ₺ ek gelir'],['İKBAL','+%35 daha uzun teslimat süresi'],['MERT','İllegal +%25 gelir • Hızlı soğuma']]
function cancelSwitch(){heroSwitch=null;if($('switchBanner'))$('switchBanner').hidden=true}
function closeDuoWheel(){clearTimeout(duoTimer);duoTimer=null;duoHold=null;if($('duoWheel'))$('duoWheel').hidden=true}
function setDuoPick(idx){
 if(!duoHold)return
 idx=(idx+3)%3
 if(duoHold.pick!==idx){duoHold.pick=idx;sfx?.ui('hover')}
 for(let i=0;i<3;i++)$('duoCard'+i)?.classList.toggle('sel',idx===i)
 refreshDuoUI()
}
function refreshDuoUI(){
 const bond=Math.round(daily?.life?.bond??30)
 const pick=duoHold?duoHold.pick:(daily?.life?.hero===1?0:1)
 const isTargetActive=(duo?.active||duo?.arriving)&&(duo.state.targetHero===pick||duo.state.squad.includes(pick))
 $('duoMeetText').textContent=isTargetActive?'AYRIL':'BULUŞ'
 $('duoBondPct').textContent=bond+'%'
 $('bondStop')?.setAttribute('offset',clamp(bond,12,96)+'%')
 const cur=daily?.life?.hero??0
 const busyIcon=street.heat?'🔥':ride?'🚗':duo?.active?'🤝':''
 const icons=['★','⚡','🔥']
 for(let i=0;i<3;i++){
  const el=$('duoBadge'+i);if(!el)continue
  const inDuo=duo?.active&&(duo.state.targetHero===i||duo.state.squad.includes(i))
  const arriving=duo?.arriving&&duo.state.targetHero===i
  el.textContent=cur===i?(busyIcon||icons[i]):arriving?'🚗':inDuo?'🤝':icons[i]
 }
}
function openDuoWheel(sticky=false){
 const cur=daily?.life?.hero??0
 if(!duoHold)duoHold={pick:cur===0?1:0,acted:false,opened:false,sticky}
 duoHold.opened=true;duoHold.sticky=sticky
 for(let i=0;i<3;i++)$('duoCard'+i)?.classList.toggle('sel',duoHold.pick===i)
 refreshDuoUI()
 $('duoWheel').hidden=false;$('duoHint').hidden=true
 sfx?.ui('open')
}
function startSwitch(from,to,heroIdx){
 closeDuoWheel()
 ops.equip(-1);service.reset();velocity.setScalar(0);jump=vy=0;setPin(null)
 const prevIdx=person.heroIndex
 person.setHero(heroIdx)
 p.set(to[0],0,to[1]);heading=0;face=PI;pitch=.215;cut=0
 person.root.position.set(to[0],.028,to[1]);person.root.rotation.set(0,PI,0)
 if(duo?.active){
  if(duo.state.targetHero===heroIdx){duo.state.targetHero=prevIdx;duo.state.pos.set(from[0],0,from[1]);duo.state.yaw=PI}
  else if(duo.state.squad.includes(heroIdx)){duo.state.squad=duo.state.squad.map(x=>x===heroIdx?prevIdx:x);duo.state.pos2.set(from[0],0,from[1]);duo.state.yaw2=PI}
 }
 person.updateHero(prevIdx,.016,true,from,PI)
 updateWallet()
 const closeRange=Math.hypot(to[0]-from[0],to[1]-from[1])<16
 $('swName').textContent=HERO_META[heroIdx]?.[0]||'HAVVA'
 $('swSub').textContent=HERO_META[heroIdx]?.[1]||''
 $('switchBanner').hidden=false
 $('lens').animate([{background:'#ffffff38'},{background:'transparent'}],{duration:300})
 sfx?.switchBeat(0)
 heroSwitch={from:new V(from[0],0,from[1]),to:new V(to[0],0,to[1]),time:0,dur:closeRange?.95:2.35,closeRange,beat:0,startCam:camera.position.clone(),startLook:focus.clone(),startFov:camera.fov,heroIdx}
}
function updateWallet(){
 try{localStorage.setItem('havva.wallet',JSON.stringify(wallet))}catch{}
 $('balance').textContent=wallet.balance+' ₺'
 person?.havva?.model.traverse(o=>{if(o.isSkinnedMesh){
 if(!o.material.userData.tint){
 const tint={value:new T.Color()};o.material.userData.tint=tint
 o.material.onBeforeCompile=shader=>{
  shader.uniforms.topTint=tint
  shader.vertexShader='varying float chest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n chest=smoothstep(.88,1.,position.y)*(1.-smoothstep(1.30,1.41,position.y));')
  shader.fragmentShader='uniform vec3 topTint; varying float chest;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=mix(vec3(1.),topTint,chest);')
 };o.material.needsUpdate=true
 }
 o.material.userData.tint.value.set(wallet.top)
 }})
 if(wallet.paint)rides[0].body.traverse(o=>{if(o.material?.isMeshPhysicalMaterial&&!o.material.transparent)o.material.color.set(wallet.paint)})
}
function lost(n){wallet.balance=Math.max(0,wallet.balance-n);updateWallet()}
function visit(){
 if(ride||boarding)return false
 const shop=shopNear(p)
 if(shop){
  const [name,,,,item,price,kind,col]=shop
  modal((name==='POLATLI MARKET'?'MARKET':'KARTALTEPE')+'   /   '+wallet.balance+' ₺',name,'<p>'+item+' &nbsp; • &nbsp; '+price+' ₺</p>',[['SATIN AL',()=>{
    resume()
    if(wallet.balance<price)return toast('Bakiye yetersiz.')
    if(kind==='top'){wallet.top=col;ops?.disguise(daily.outfitSig())}
    if(kind==='car')wallet.paint=col
    if(kind==='food'){street.health=100;daily.eat();duo?.activity('food',daily.life)}
    daily.remember()
    lost(price);sfx?.ui('cash');toast(item+'   •   '+(kind==='car'?'İlk otomobiline uygulandı':kind==='food'?'Can yenilendi':'Giyildi'))
  }],['GERİ',resume]])
  return true
 }
 if(atLift(p)){
  mall.floor=1-mall.floor;p.set(155,0,151.23);heading=PI;face=0;velocity.setScalar(0)
  $('lens').animate([{background:'#050b14'},{background:'transparent'}],{duration:690});sound(681,.44,.057);toast(mall.floor?'Kartaltepe   /   1. Kat':'Kartaltepe   /   Zemin Kat')
  return true
 }
 if(dist(-90,179)<3.9){if(street.heat){toast('Önce takibi bitir.');return true}ring(true);return true}
 return false
}
function busy(){return chapter.id===1&&chapter.step===2||chapter.id===0&&chapter.step===1}
function requestCar(i,v){
 if(ride||boarding||jump>.03)return 'Önce araçtan in ve yerde dur.'
 if(street.heat)return 'Takip bitince tekrar dene.'
 if(daily.active&&!v)return 'İş sırasında şoför çağıramazsın.'
 if(busy())return 'Görevin bu aşamasında çağrı yapamazsın.'
 if(homeZone(p.x,p.z)||clubZone(p.x,p.z)||mall.active||p.z< -8&&Math.abs(p.x)<35)return 'Önce caddeye çık.'
 if(!v&&wallet.balance<fare(i))return 'Yolculuk için bakiye yetersiz.'
 if(!v&&dist(...spots[i].slice(1,3))<9)return 'Zaten buradasın.'
 ops.equip(-1);resume();service.request(p,i,v)
}
function openPhone(){
 if(boarding||jump>.1||ride&&Math.abs(ride.speed)>1)return toast('Telefon için dur.')
 if(street.heat)return toast('Önce takibi bitir.')
 show('phone');phone.open()
}
function preferences(){optionMenu(show,()=>game?pause():show('menu'),clock,value=>{clock=userTime=value})}
function freeRoam(){
 start();free=true;cancelSwitch();const hero=wallet.life?.hero??(wallet.life?.second?1:0);person.setHero(hero);updateWallet();setPin(null)
 const saved=wallet.life?.positions?.[hero];p.set(saved?saved[0]:155,0,saved?saved[1]:194);heading=0;face=PI;cut=0
 clock=userTime??1040;sync();show('hud');toast(mobile?'Harita   /   Bir konum seç':'M   /   Haritadan bir konum seç')
}
function mainMenu(){
 closeDuoWheel();cancelSwitch();duo?.reset();if(rural.aboard)dock(p);daily.cancel();service.reset();ops.reset();ops.equip(-1);movie.place(-1,0);mall.floor=0;mall.active=false;ride=boarding=null;seat=0;game=free=false;person.setHero(0);person.partner.visible=person.partner2.visible=false;updateWallet();velocity.setScalar(0);jump=vy=0
 rides.forEach(v=>{v.beams.visible=false;resetVehicle(v,v.home)});p.set(155,0,194)
 $('startText').textContent=save.stage?'DEVAM ET':'OYUNA BAŞLA';show('menu')
}
function clearWorld(){
 closeDuoWheel();cancelSwitch();duo?.reset();street.health=100;if(rural.aboard)dock(p);daily.cancel();service.reset();ops.reset();ops.equip(-1);mall.active=false;mall.floor=0;free=false;person.setHero(0);person.partner.visible=person.partner2.visible=false
}
function pickPoint(index){
 focused=index
 const spot=spots[index];if(spot)setPin(spot.slice(1,3))
 $('travel').hidden=rural.aboard||daily.active||!spot||ride||boarding||street.heat>0||chapter.id===1&&chapter.step===2||chapter.id===0&&chapter.step===1
 $('travel').textContent=spot?'HIZLI SEYAHAT   ›   '+spot[0]:''
 ;[...$('poiList').children].forEach((b,i)=>b.classList.toggle('active',i===index))
 drawMap()
}
function travel(){
 if(focused<0||ride||street.heat||$('travel').hidden)return
 service.reset();const [,x,z]=spots[focused];ops.equip(-1);mall.floor=0;mall.active=false
 p.set(x,0,z);jump=vy=0;velocity.setScalar(0);heading=0;face=PI;cut=0;setPin(null);resume()
 $('lens').animate([{background:'#03060c'},{background:'transparent'}],{duration:550});toast(spots[focused][0]);sound(451,.21,.058)
}
const cityMode=()=>chapter?.id>=0
const atPup=()=>dist(movie.pup.root.position.x,movie.pup.root.position.z)
function task(){
 if(free)return null
 if(cityMode())return stories[chapter.id].steps[chapter.step]
 return tasks[stage]
}
function storyChoice(){
 if(rural.aboard)return toast('Önce iskeleye dön.')
 if(street.heat)return toast('Önce takibi bitir.')
 if((ride||boarding||jump>.03)&&mode!=='modal')return toast('Hikâyeyi yaya olarak ve yerdeyken değiştirebilirsin.')
 modal('HAVVA SIMULATOR','Şehir hikâyeleri','<p>Her hikâyenin ilerlemesi ayrı kaydedilir.</p>',[
 ...stories.map((a,i)=>[a.name+'   /   '+a.sub,()=>launch(i)]),['Okul Yolu   /   Duatepe Anadolu Lisesi',()=>{movie.place(-1,0);start()}],['Hedef parkuru   /   Plato 06',()=>{if(!game)start();else resume();ring(true);$('discBottom').textContent='SEÇMEK İÇİN TIKLA   /   ESC İPTAL'}],['Geri',resume]])
}
function showScene(kind,done){
 $('toast').hidden=true;show('cinema');marker.visible=false;velocity.setScalar(0)
 movie.cinematic(kind,()=>{show('hud');cut=0;done?.();sync()})
}
function launch(id){
 if(!game)start()
 clearWorld()
 let data
 try{data=JSON.parse(localStorage.getItem(storeKey+'.city'+id))}catch{}
 let progress=data?.step||0
 if(progress>=3){progress=0;data=null}
 movie.place(id,progress)
 const [x,z]=data?.pos||stories[id].start
 p.set(x,0,z);heading=0;face=PI;pitch=.135;cut=0;vy=jump=walkSpeed=0;velocity.setScalar(0);setPin(null)
 rides.forEach((v,i)=>resetVehicle(v,data?.vehicles?.[i]||v.home))
 person.root.position.copy(p);person.root.rotation.set(0,face,0)
 if(id===1&&progress===2)movie.pup.root.position.set(x-.91,.023,z+.72)
 $('toast').hidden=true;show('hud');sync()
 if(!progress)showScene('intro')
}
function advanceScene(){
 $('toast').hidden=true;
 chapter.step++;if(chapter.step===3){wallet.balance+=85;updateWallet()}sync();saveGame();sound(590,.23,.073,'sine',1080)
 if(chapter.step===3)showScene('end',()=>toast('Hikâye tamamlandı   •   +85 ₺   /   J   Hikâyeler'))
}
function sceneAction(){
 if(ride||boarding||!task())return
 if(chapter.id===0){
  if(dist(...goal())>3.26)return
  if(chapter.step===0)showScene('pickup',advanceScene)
  else if(chapter.step===1)toast('Makarayı buraya bir araçla getir.')
  else {chapter.fix=true;chapter.focus=.1;marker.visible=false;show('focusGame')}
 }else if(chapter.step===0){
  if(dist(...goal())<3.26){advanceScene();toast('Havuzun batısına bak. Tarçın’ın sesini takip et.')}
 }else if(chapter.step===1){
  if(atPup()<3.4)showScene('found',advanceScene)
  else toast('Havlamayı takip et. Tarçın yaklaşık '+Math.ceil(atPup())+' metre uzakta.')
 }else if(chapter.step===2&&dist(...goal())<3.26){
  if(chapter.arrived)advanceScene()
  else toast('Tarçın’ın sana yetişmesini bekle.')
 }
}
function sceneFrame(dt){
 movie.update(dt,p)
 if(!cityMode())return
 if(chapter.id===0&&chapter.step===1){
  chapter.left-=dt
  $('timed').textContent=Math.max(0,Math.ceil(chapter.left))+' sn'
  if(ride&&!boarding&&dist(...goal())<7.8){
   advanceScene();toast('Araçtan in ve Ece’nin yanına git.')
  }else if(chapter.left<=0){
   modal('SON MAKARA','Gösterim gecikti','<p>Ece seyircileri biraz daha bekletebilir. Garda tekrar yola çıkabilirsin.</p>',[['GARDAN TEKRAR DENE',()=>{ride=boarding=null;seat=0;launch(0)}],['SÜRESİZ DEVAM ET',()=>{chapter.left=Infinity;$('timed').hidden=true;resume()}]])
   chapter.left=90
  }
 }else if(chapter.id===1&&chapter.step===1){
  let d=atPup();pupTimer-=dt
  if(pupTimer<=0&&d<36){
   pupTimer=1.06+d*.054
   sound(226,.151,.16/(1+d*.11),'triangle',91);sound(315,.12,.066/(1+d*.11),'sawtooth',159)
  }
  $('timed').textContent=d<3.4?'TARÇIN':d<8?'ÇOK YAKIN':d<15?'YAKIN':'UZAK'
 }
}
function leaveFocus(ok){
 chapter.fix=false;$('world').style.filter='';show('hud')
 if(ok)advanceScene()
}

const goal=()=>task()?.slice(2,4)
const dist=(x,z)=>Math.hypot(x-p.x,z-p.z)
const distance=v=>dist(v.root.position.x,v.root.position.z)
function show(name){
 if(name!=='hud'){closeDuoWheel();touchState.reset()}
 if(mode==='hud'&&name!=='hud'){street.tap=street.aim=street.shoot=false}
 if(name!=='hud'&&window.speechSynthesis?.speaking)window.speechSynthesis.cancel()
 if(name!=='hud'){sfx?.updateAmbience(false,0,false,0,traffic,p,ambience,false,false,0);sfx?.updateEngine(null,0,false,0)}
 if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
 
 mode=name;$('world').style.cursor=(name==='range'||name==='hud'&&street.id>=0)?'none':'';ui.forEach(id=>$(id).hidden=id!==name);keys.clear()
 if(name!=='hud'&&document.pointerLockElement)document.exitPointerLock()
 if(name!=='hud'){$('duoHint').hidden=true;$('duoBeacon').hidden=true;$('radioHud').hidden=true}
}
function sound(hz,d=.11,vol=.052,type='sine',end=hz*.78){sfx?.tone(hz,d,vol,type,end)}
function initSound(){sfx?.ensure()}
let park,choice=0
function impactSound(id){sfx?.gunshot(id)}
function ring(explicit=false){
 rangeRequest=explicit||park.state.active;if(rangeRequest)service.reset()
 $('discTop').textContent=rangeRequest?'PLATO 06   /   HEDEF PARKURU':safe(p.x,p.z)?'GÜVENLİ BÖLGE   /   KULLANIM KAPALI':'POLATLI   /   EKİPMAN'
 kit[3].type=rangeRequest?'Şehre dön':'Silahsız'
 
 if(ride||boarding||jump>.01){toast('Ekipman çarkını yaya olarak yerde açabilirsin.');return}
 $('discBottom').textContent='FARE İLE SEÇ  •  TAB’I BIRAK  /  ESC İPTAL'
 choice=park.state.active?park.state.id:Math.max(0,street.id)
 park.state.tap=park.state.shoot=park.state.aim=false;show('wheel');highlight(choice);sound(220)
}
function returnTown(){
 if(park.state.active){
  if(duo?.active&&park.state.hits>0)duo.activity('range',daily.life)
  duo?.exitRange();park.exit()
 }
 cut=0;show('hud');person.root.rotation.set(0,face,0);person.root.position.copy(p);resetRoute()
}
function select(){
 if(rangeRequest){
  if(choice===3)return returnTown()
  ops.equip(-1);park.equip(choice);duo?.enterRange(park.stage);show('range');return
 }
 resume()
 if(choice===3){ops.equip(-1);return}
 if(safe(p.x,p.z)){toast('Güvenli bölge   •   M ile Sanayi’ye git');return}
 ops.equip(choice);pitch=.026;cut=0;toast(kit[choice].title+'   /   Sağ tık nişan   •   Sol tık ateş')
}
function toast(s){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2600)}
function saveGame(){
 if(free)return
 if(cityMode()){
  const point=ride?sidePos(ride,1):p;const data={step:chapter.step,pos:[point.x,point.z],vehicles:rides.map(v=>[v.root.position.x,v.root.position.z,v.yaw])}
  try{localStorage.setItem(storeKey+'.city'+chapter.id,JSON.stringify(data))}catch{}
  return
 }
 let data={stage,clock,photo,x:p.x,z:p.z,vehicles:rides.map(v=>[v.root.position.x,v.root.position.z,v.yaw])}
 save=data;try{localStorage.setItem(storeKey,JSON.stringify(data))}catch{}
}
function sync(){
 $('timed').hidden=!(cityMode()&&chapter.step===1)
 $('timed').textContent=''
 $('episode').textContent=task()?String(cityMode()?chapter.step+1:stage+1).padStart(2,'0')+'   /   '+task()[0].toLocaleUpperCase('tr'):'POLATLI'
 $('objective').textContent=task()?.[1]||'Serbest dolaşım'
 $('mapJob').textContent=$('episode').textContent;$('mapText').textContent=$('objective').textContent
 resetRoute()
}
function next(){
 stage++;wallet.balance+=15;updateWallet();sync();saveGame();sound(580,.28,.08,'sine',1080)
 toast(stage===tasks.length?'OKUL YOLU  /  TAMAMLANDI   •   +15 ₺':'✓   '+tasks[stage-1][0].toLocaleUpperCase('tr')+'   •   +15 ₺')
}
function modal(label,title,body,options){
 show('modal')
 $('box').innerHTML='<div class="tag">'+label+'</div><h2>'+title+'</h2>'+body
 for(let [i,[txt,fn]] of options.entries()){
 let b=document.createElement('button');b.textContent=txt;if(i===0)b.className='play'
 b.onclick=()=>{sound(350);fn()};$('box').append(b)
 }
 navBox=selectable($('box'),sound);popupAction=options.length===1?options[0][1]:null
}
function resume(){show(game?'hud':'menu')}
function help(){
 let rows=[['Hareket / Sürüş','W A S D'],['Koş','Shift'],['Zıpla / El freni','Boşluk'],['Bin / İn','F'],['Etkileşim / Saklan','E'],['Kamera','Fareyi sürükle'],['Yakınlaştır','Tekerlek'],['Harita / Rota','M'],['Aracı yola al / Korna','R / G'],['Silah çarkı / Kaldır','Tab / X'],['Nişan / Ateş / Doldur','Sağ / Sol / R'],['Telefon / Araç çağır','T'],['Karakter / Buluş / Durum','C (Basılı tut)'],['Bagaj','B'],['Şehir hayatı / Radyo','L / V'],['Şehir hikâyeleri','J'],['Duraklat','Esc / P']]
 modal('HAVVA SIMULATOR','Kontroller',rows.map(([a,b])=>'<div class="row">'+a+'<kbd>'+b+'</kbd></div>').join(''),[['GERİ DÖN',resume]])
}
function pause(){
 const actions=[['DEVAM ET',resume],['HARİTA',()=>{resume();mapToggle()}],['AYARLAR',preferences],['KONTROLLER',help],['ŞEHİR HİKÂYELERİ',()=>{resume();storyChoice()}],['ANA MENÜ',mainMenu]]
 if(!cityMode()&&!free)actions.splice(5,0,['HİKÂYEYİ YENİDEN BAŞLAT',()=>modal('OKUL YOLU','Baştan başla?','<p>Okul görevlerinin kaydını sıfırlarsın.</p>',[['VAZGEÇ',pause],['BAŞTAN BAŞLA',()=>start(true)]])])
 if(native)actions.push(['OYUNDAN ÇIK',()=>native.postMessage('quit')])
 modal('POLATLI   /   '+$('hour').textContent,'DURAKLATILDI','',actions)
}
function stationPhoto(){
 const pos=camera.position.clone(),orientation=camera.quaternion.clone(),fov=camera.fov
 const c=document.createElement('canvas');c.width=712;c.height=320
 person.root.visible=false;marker.visible=false
 camera.position.set(-50,2,104);camera.fov=56;camera.updateProjectionMatrix();camera.lookAt(-54,5.15,87);draw(p)
 let w=$('world').width,h=$('world').height,r=Math.min(w/c.width,h/c.height)
 c.getContext('2d').drawImage($('world'),(w-c.width*r)/2,(h-c.height*r)/2,c.width*r,c.height*r,0,0,c.width,c.height)
 person.root.visible=true;camera.position.copy(pos);camera.quaternion.copy(orientation);camera.fov=fov;camera.updateProjectionMatrix();draw(p)
 return c.toDataURL('image/jpeg',.87)
}
function interact(){
 if(heroSwitch)return
 if(street.hidden){ops.toggleHide(p);return}
 if(!ride&&!street.heat&&shoreAction(p)){
  if(rural.aboard){dock(p);toast('İskeleye döndün.')}
  else{ops.equip(-1);rural.aboard=true;service.reset();velocity.setScalar(0);jump=vy=0;toast('Deniz motosikleti   /   E ile dön')}
  return
 }
 if(boarding||ride&&Math.abs(ride.speed)>1)return
 if(!ride&&street.witness&&street.witness.npc.root.position.distanceTo(p)<4.5){daily.nearby()?.[1]?.();return}
 const dump=!ride?nearHideout(p):null
 if(dump&&(street.heat||!daily.nearby())){ops.toggleHide(p,dump);return}
 const action=daily.nearby();if(action&&(!street.heat||street.search)&&(free||daily.active||!goal()||dist(...goal())>3.3))return action[1]()
 if(dump){ops.toggleHide(p,dump);return}
 if(visit())return
 if(street.id>=0)ops.equip(-1)
 if(cityMode())return sceneAction()
 if(!task()||ride||boarding||dist(...goal())>3.25||stage===0)return
 let [,,,,,name,body,answers,right,hint]=task()
 if(stage===3){photo=stationPhoto();sound(110,.11,.14,'square',30);$('lens').animate([{background:'white'},{background:'transparent'}],{duration:430})}
 const finish=()=>{resume();next()}
 modal(task()[0].toLocaleUpperCase('tr'),name,'<p>'+body+'</p><p class="gold" id="hint"></p>',answers?answers.map((a,i)=>[a,()=>{if(i===right)finish();else{$('hint').textContent=hint;sound(150,.28)}}]):[['DEVAM ET   ↵',finish]])
 if((stage===3||stage===5)&&photo){let img=new Image();img.src=photo;img.className='print';img.alt='Polatlı Garı';$('box').querySelector('p').before(img)}
}
function resetVehicle(v,home){
 let [x,z,yaw]=home;v.root.position.set(x,.033,z);v.yaw=v.root.rotation.y=yaw;v.turn=v.speed=0;v.body.rotation.z=0;if(v.beams)v.beams.visible=false;if(v.door){v.door.rotation.y=0;v.otherDoor.rotation.y=0}
}
function start(fresh=false){
 clearWorld();updateWallet()
 movie.place(-1,0)
 initSound();game=true;ride=null;boarding=null;seat=0;walkSpeed=vy=jump=0;velocity.setScalar(0)
 if(fresh)save={}
 photo=save.photo||null;setPin(null);stage=save.stage||0;clock=userTime??save.clock??489;p.set(save.x??0,0,save.z??7.82)
 rides.forEach((v,i)=>resetVehicle(v,save.vehicles?.[i]||v.home))
 heading=save.z< -33&&stage!==1&&stage!==5?PI:0;face=heading+PI;pitch=.19;cut=fresh||save.stage?0:1;person.root.rotation.set(0,face,0);person.root.position.copy(p)
 sync();show('hud');sound(385,.18)
 if(fresh)saveGame();$('toast').hidden=true
}
function nearest(){
 if(call.phase==='waiting'&&distance(call.car)<4.6)return call.car
 const pool=[...rides,...traffic]
 if(street.foot&&!street.cop.taken&&Math.abs(street.cop.door.rotation.y)<.1)pool.push(street.cop)
 return pool.filter(v=>v.root.visible&&v!==call.car&&distance(v)<(v.route&&!v.taken?4.4:3.62)).sort((a,b)=>distance(a)-distance(b))[0]
}
function sidePos(v,s){
 let q=v.root.position.clone(),w=v.bike?.86:1.51
 return q.add(new V(Math.cos(v.yaw)*s*w,0,-Math.sin(v.yaw)*s*w)).setY(0)
}
function toggleRide(){
 if(heroSwitch||street.hidden||homeZone(p.x,p.z)||clubZone(p.x,p.z))return
 if(mall.active)return
 ops.equip(-1)
 if(chapter.id===1&&chapter.step===2)return toast('Tarçın seni yürüyerek takip ediyor.')
 if(boarding||jump>.04)return
 const v=ride||nearest()
 if(!v)return toast('Bir otomobile veya motosiklete yaklaş.')
 if(ride&&v.passenger&&call.phase==='ride'){v.speed=0;call.drop=null;call.phase='arrived';toast('Yolculuk sonlandırıldı.')}
 if(ride&&Math.abs(v.speed)>1)return toast('İnmek için önce dur.')
 if(!ride&&v.passenger&&wallet.balance<fare(0))return toast('Yolculuk için bakiye yetersiz.')
 let side=v.passenger?-1:1,out=sidePos(v,side)
 if(hits(out.x,out.z,.31)){side=-side;out=sidePos(v,side)}
 if(hits(out.x,out.z,.31))return toast('Kapı kapalı alanda. Biraz ilerle.')
 if(!ride){
  if(!v.passenger)service.reset()
  if((v.route||v.police)&&!v.taken)ops.claim(v,p)
  if(v.passenger){lost(fare(0));call.phase='boarding'}
 }
 boarding={enter:!ride,time:0,start:p.clone(),out,side,face}
 ride=v;ride.speed=0;velocity.setScalar(0);walkSpeed=0;driveLook=0;sfx?.door(true)
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const turnTo=(a,b,t)=>a+wrap(b-a)*t
function transition(dt){
 let b=boarding,v=ride;b.time+=dt
 let f=clamp(b.time/(v.bike?.79:1.12),0,1),k=b.enter?f:1-f
 let ease=T.MathUtils.smoothstep(k,.29,.94)
 seat=T.MathUtils.smoothstep(k,.4,.96)
 if(v.door)(b.side===1?v.door:v.otherDoor).rotation.y=-b.side*Math.sin(k*PI)*1.12
 p.copy(b.enter?b.start:b.out).lerp(b.out,T.MathUtils.smoothstep(k,0,.36)).lerp(v.root.position,ease)
 p.y=(v.bike?.22:.055)*Math.sin(ease*PI)
 face=turnTo(b.face,v.yaw,T.MathUtils.smoothstep(f,0,.62))
 if(f>=1){
 boarding=null
 if(!b.enter){if(v.passenger){if(call.drop)setPin(call.drop);service.reset()}ride=null;p.copy(b.out);seat=0;face=heading+PI}
 else{seat=1;face=v.yaw;if(v.passenger)service.board()}
 sfx?.door(false)
 }
}
function move(dx,dz,r,v){
 let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.22))
 function blocked(x,z){
 if((x>216&&x<274&&z>194&&z<254)||hits(x,z,r)||mallHit(x,z,r)||(v&&inside(x,z)))return true
 if(v){
 for(let s of [-1,1]){
 let h=s*(v.bike?.45:1.03)
 if(hits(x+Math.sin(v.yaw)*h,z+Math.cos(v.yaw)*h,r*.85))return true
 }
 if(z< -8.2&&Math.abs(x)<34&&z> -58)return true
 }
 for(let car of [...rides,...traffic])if(car!==v&&car.root.visible){
 const a=car.root.position.x-x,b=car.root.position.z-z,c=Math.cos(car.yaw),s=Math.sin(car.yaw)
 if(car.route&&Math.hypot(a,b)<Math.hypot(car.root.position.x-p.x,car.root.position.z-p.z)-.0001||!car.route){
 if(Math.abs(a*c-b*s)<r+(car.bike?.24:.94)&&Math.abs(a*s+b*c)<r+(car.bike?.94:2.14))return true
 }
 }
 return false
 }
 for(let i=0;i<n;i++){
 let x=p.x+dx/n,z=p.z+dz/n
 if(!blocked(x,z)){p.x=x;p.z=z}
 else if(v){daily.crash(v);if(Math.abs(v.speed)>4)sfx?.crash(Math.abs(v.speed)/10);v.speed*=-.13;break}
 else if(!blocked(x,p.z))p.x=x
 else if(!blocked(p.x,z))p.z=z
 }
}
function updatePlayer(dt){
 if(heroSwitch){person.update(dt,0,null,0,0);return}
 if(street.hidden){velocity.setScalar(0);walkSpeed=0;person.update(dt,0,null,0,0);return}
 let kbFwd=Number(held('KeyW')||held('ArrowUp'))-Number(held('KeyS')||held('ArrowDown'))
 let kbSide=Number(held('KeyD')||held('ArrowRight'))-Number(held('KeyA')||held('ArrowLeft'))
 let forward=clamp(kbFwd+(ride?(Number(touchState.gas)-Number(touchState.rev)):(touchState.active?-touchState.y:0)),-1,1)
 let side=clamp(kbSide+(touchState.active?touchState.x:0),-1,1)
 boatStep(p,t,dt,-side,forward);if(rural.aboard){face=rural.boat.rotation.y;heading=turnTo(heading,face-PI,1-Math.exp(-dt*5));person.root.position.copy(p);person.root.position.y-=.21;person.root.rotation.set(0,face,0);person.update(dt,0,{bike:true,turn:0},1,0);return}
 service.tick(dt)
 if(boarding)transition(dt)
 else if(ride?.passenger){
  p.copy(ride.root.position);p.y=0;face=ride.yaw
  if(call.phase==='arrived')toggleRide()
 }
 else if(ride){
 let v=ride,s=v.speed,brake=held('Space')||touchState.brake,bike=v.bike
 const stats=daily.vehicle(v,dt);if(!stats.fuel)forward=0
 if(brake||!forward)s=Math.sign(s)*Math.max(0,Math.abs(s)-(brake?21+stats.brakes*4:3.3)*dt)
 else s+=forward*dt*(Math.sign(s)===-forward?15:(bike?10:7.7)*(1+stats.engine*.12))
 v.speed=clamp(s,-6,(bike?23:28)*(stats.flat?.48:1)*(1-stats.damage*.004+stats.engine*.08))
 v.turn=mix(v.turn,-side,1-Math.exp(-dt*8))
 v.yaw+=v.turn*(1+stats.tires*.08-ambience.rain*.14)*clamp(v.speed/4,-1,1)*(bike?2.14:1.64)*dt/(1+Math.abs(v.speed)*.03)
 let a=Math.sin(v.yaw),b=Math.cos(v.yaw)
 move(a*v.speed*dt,b*v.speed*dt,v.radius,v)
 v.root.position.set(p.x,.033,p.z);face=v.yaw
 }else{
 const stickMag=touchState.active?Math.hypot(touchState.x,touchState.y):0
 const sprinting=held('ShiftLeft')||held('ShiftRight')||stickMag>.68
 let maxSp=sprinting?(daily.tired?3:5.36):1.89
 let inputVec=new V(side,0,-forward)
 let mag=Math.min(1,inputVec.length())
 let motion=mag>.001?inputVec.normalize().applyAxisAngle(new V(0,1,0),heading).multiplyScalar(maxSp*(touchState.active&&!kbFwd&&!kbSide?Math.max(.35,mag):1)):new V()
 velocity.lerp(motion,1-Math.exp(-dt*14))
 walkSpeed=velocity.length()
 if(walkSpeed>.12)face=turnTo(face,Math.atan2(velocity.x,velocity.z),1-Math.exp(-dt*15))
 move(velocity.x*dt,velocity.z*dt,.29)
 vy-=dt*14;jump=Math.max(0,jump+vy*dt);if(!jump)vy=0
 if(walkSpeed>1&&jump===0&&Math.floor(simTime*(maxSp>2?3.2:2))!==Math.floor((simTime-dt)*(maxSp>2?3.2:2)))sfx?.footstep(maxSp>2)
 if(!free&&!cityMode()&&stage===0&&dist(...goal())<4.35)next()
 }
 if(ride&&driveLook<simTime)heading=turnTo(heading,ride.yaw-PI,1-Math.exp(-dt*4.45))
 if(ride&&!ride.passenger)animateVehicle(ride,dt)
 if(street.id>=0)face=heading+PI
 person.root.position.set(p.x,p.y+jump+.028+mall.floor*5.12,p.z)
 person.root.rotation.set(0,face,ride?ride.body.rotation.z*seat:0,'YXZ')
 person.update(dt,walkSpeed,ride,seat,Math.min(jump*3,1))
 sfx?.updateEngine(ride,seat,held('Space'),dt)
 if(pin&&dist(...pin)<3){setPin(null);toast('İşaretlediğin yere geldin.')}
}


function follow(dt){
 cut=Math.max(0,cut-dt*1.2)
 const offset=ride?(ride.bike?1.55:2.26):0
 let ads=street.zoom
 focus.set(p.x,1.22+jump*.74+offset*.165+mall.floor*5.12,p.z)
 if(street.id>=0){focus.x+=Math.cos(heading)*.45;focus.z-=Math.sin(heading)*.45;focus.y+=.27}
 let r=street.id>=0?3.02-1.96*ads:zoom+offset+Math.abs(ride?.speed||0)*.051
 let dir=new V(Math.sin(heading)*Math.cos(pitch),Math.sin(pitch),Math.cos(heading)*Math.cos(pitch))
 for(let i=.45;i<r;i+=.13){
 let q=focus.clone().addScaledVector(dir,i)
 if((homeZone(p.x,p.z)||clubZone(p.x,p.z))&&q.y>3.72||(mall.active&&(q.y>4.34+mall.floor*5.12||q.y<.3+mall.floor*5.12||q.z>181.7&&(mall.floor||Math.abs(q.x-155)>2.88)||mallHit(q.x,q.z,.08)))||hits(q.x,q.z,.145,q.y)||q.y<.24||Math.abs(q.x)<4&&q.z< -32&&q.z> -48&&q.y>3.27){r=Math.max(.39,i-.15);break}
 }
 let pos=focus.clone().addScaledVector(dir,r)
 if(heroSwitch){
  const sw=heroSwitch;sw.time+=dt
  const u=clamp(sw.time/sw.dur,0,1)
  const ease=x=>x*x*x*(x*(x*6-15)+10)
  const curLook=new V()
  if(sw.closeRange){
   // Close-range GTA V/VI shoulder-to-shoulder swoop when hanging out together!
   const k=ease(u)
   camera.position.lerpVectors(sw.startCam,pos,k)
   camera.position.y+=6.5*Math.sin(k*PI)
   curLook.lerpVectors(sw.startLook,focus,k)
   camera.fov=57+5*Math.sin(k*PI)
   if(u>.5&&sw.beat<2){sw.beat=2;sfx?.switchBeat(2)}
  }else{
   const skyFrom=new V(sw.from.x,106,sw.from.z+24)
   const skyTo=new V(sw.to.x,106,sw.to.z+24)
   const lookFrom=new V(sw.from.x,1.2,sw.from.z)
   const lookTo=new V(sw.to.x,1.2,sw.to.z)
   if(u<.34){
    const k=ease(u/.34)
    camera.position.lerpVectors(sw.startCam,skyFrom,k)
    curLook.lerpVectors(sw.startLook,lookFrom,k)
    camera.fov=mix(sw.startFov,62,k)
   }else if(u<.66){
    if(sw.beat<1){sw.beat=1;sfx?.switchBeat(1);$('lens').animate([{background:'#ffffff24'},{background:'transparent'}],{duration:220})}
    const k=ease((u-.34)/.32)
    camera.position.lerpVectors(skyFrom,skyTo,k)
    camera.position.y+=18*Math.sin(k*PI)
    curLook.lerpVectors(lookFrom,lookTo,k)
    camera.fov=62+4*Math.sin(k*PI)
   }else{
    if(sw.beat<2){sw.beat=2;sfx?.switchBeat(2);$('lens').animate([{background:'#ffffff32'},{background:'transparent'}],{duration:280})}
    const k=ease((u-.66)/.34)
    camera.position.lerpVectors(skyTo,pos,k)
    curLook.lerpVectors(lookTo,focus,k)
    camera.fov=mix(62,57,k)
   }
  }
  camera.lookAt(curLook);camera.updateProjectionMatrix()
  if(u>=1){
   const idx=sw.heroIdx
   cancelSwitch()
   toast((HERO_META[idx]?.[0]||'Havva')+'   /   '+(HERO_META[idx]?.[1]||''))
  }
  return
 }
 const drift=1-Math.exp(-dt*12)
 if(cut>0)camera.position.lerp(pos,drift*.48)
 else if(ride||boarding)camera.position.lerp(pos,drift)
 else camera.position.copy(pos)
 camera.lookAt(focus)
 if(street.id>=0)camera.rotation.set(-pitch+street.kick,heading,0,'YXZ')
 camera.fov=mix(camera.fov,57-ads*(street.id===2?26:18)+Math.abs(ride?.speed||0)*.42,drift);camera.updateProjectionMatrix()
}
function intro(dt){
 // Live 3D Cinematic Main Menu featuring ALL THREE characters (Havva, Mert, İkbal) + crimson coupe at twilight!
 marker.visible=false
 person.setHero(0)
 const a=-.22+.11*Math.sin(t*.18)
 person.root.visible=true
 person.root.position.set(151.05,.034,191.55);person.root.rotation.set(0,-.28,0)
 person.update(dt,0,null,0,0)
 person.updateHero(2,dt,true,[152.12,190.85],-.44,0,null,0,0,1)
 person.updateHero(1,dt,true,[153.22,191.38],-.62,0,null,0,0,1)
 const heroCar=rides[0]
 if(heroCar){
  heroCar.root.position.set(152.45,.033,188.65)
  heroCar.yaw=heroCar.root.rotation.y=-.78
  heroCar.beams.visible=true
 }
 camera.position.set(151.35+Math.sin(a)*4.65,1.38+Math.sin(t*.34)*.055,191.5+Math.cos(a)*4.65)
 camera.fov=39;camera.updateProjectionMatrix();camera.lookAt(150.78,1.16,190.85)
}
function hud(){
 let g=mall.active?null:goal(),v=nearest()
 $('weatherText').textContent=mall.active?'KARTALTEPE • '+(mall.floor?'1. KAT':'ZEMİN'):climates[ambience.kind].toLocaleUpperCase('tr')+(ambience.night>.5?'   /   GECE':'')
 $('shortcuts').hidden=!prefs.help
 $('clock').firstElementChild.style.display=ambience.night>.5?'none':''
 $('job').hidden=mall.active
 
 if(chapter.id===1&&chapter.step===1)g=atPup()<7?[movie.pup.root.position.x,movie.pup.root.position.z]:null
 marker.visible=!!g;if(g){marker.position.set(g[0],.082,g[1]);marker.material.opacity=.68+.23*Math.sin(t*3)}
 $('hour').textContent=String(Math.floor(clock/60)%24).padStart(2,'0')+':'+String(Math.floor(clock%60)).padStart(2,'0')
 let prompt=''
 const trip=call.car
 $('dispatch').hidden=!trip
 if(trip){
  const waiting=call.phase==='waiting'
  $('dispatch').textContent=(trip.passenger?'UBER   /   '+call.name:call.name)+'   •   '+(call.phase==='ride'?Math.ceil(call.remaining)+' m kaldı':waiting?'Buluşma noktası   '+Math.ceil(p.distanceTo(call.curb))+' m':call.phase==='coming'?'Geliyor   '+Math.ceil(call.remaining)+' m':'Durakta')
 }
 const beacon=$('pickup')
 beacon.hidden=!trip||!!ride||mall.active
 if(!beacon.hidden){
  let screen=call.curb.clone();screen.y=2.56;screen.project(camera)
  const back=screen.z>1||screen.z< -1
  beacon.style.left=clamp(back?(screen.x>0?0:100):50+50*screen.x,6,94)+'%'
  beacon.style.top=clamp(back?53:50-50*screen.y,24,68)+'%'
  beacon.textContent=(back?(screen.x>0?'‹  ':'›  '):'')+(trip.passenger?'Uber':trip.name)+'  ·  '+Math.round(p.distanceTo(call.curb))+' m'
 }
 const extra=daily.nearby(),dump=!ride?nearHideout(p):null
 if(street.hidden)prompt='<kbd>E</kbd> Saklanmadan çık'
 else if(!ride&&street.witness&&street.witness.npc.root.position.distanceTo(p)<4.5)prompt='<kbd>E</kbd> Tanığı durdur'
 else if(dump&&(street.heat||!extra))prompt='<kbd>E</kbd> Konteynere saklan'
 else if(!ride&&shoreAction(p))prompt='<kbd>E</kbd> '+(rural.aboard?'İskeleye dön':'Deniz motosikletine bin')
 else if(extra&&(!street.heat||street.search)&&(free||!goal()||dist(...goal())>3.3))prompt='<kbd>E</kbd> '+extra[0]
 else if(dump)prompt='<kbd>E</kbd> Konteynere saklan'
 else if(ride?.passenger)prompt='<kbd>F</kbd> Yolculuğu bitir'
 else if(v&&v===trip&&!ride)prompt='<kbd>F</kbd> '+(v.passenger?'Uber’e bin':'Aracı teslim al')
 else if(!ride&&shopNear(p))prompt='<kbd>E</kbd> '+shopNear(p)[0]+'   •   Alışveriş'
 else if(!ride&&atLift(p))prompt='<kbd>E</kbd> Asansör   /   '+(mall.floor?'Zemin':'1. Kat')
 else if(!ride&&dist(-90,179)<3.9)prompt='<kbd>E</kbd> Poligona gir'
 else if(ride)prompt=Math.abs(ride.speed)<1?'<kbd>F</kbd> İn &nbsp; <kbd>W</kbd> Gaz':''
 else if(chapter.id===1&&chapter.step===1&&atPup()<3.4)prompt='<kbd>E</kbd> Tarçın’ı çağır'
 else if(g&&(cityMode()||stage>0)&&dist(...g)<3.25&&!(cityMode()&&chapter.step===1))prompt='<kbd>E</kbd> '+task()[4]
 else if(v)prompt='<kbd>F</kbd> '+(v.police?'Polis aracına bin':v.route&&!v.taken?'Aracı al':v.bike?'Motosiklete bin':'Otomobile bin')
 else if(!mobile&&!cityMode()&&simTime<12&&prefs.help&&street.id<0&&!mall.active)prompt='<kbd>WASD</kbd> Yürü &nbsp; <kbd>Shift</kbd> Koş &nbsp; <kbd>H</kbd> Kontroller'
 $('action').hidden=!prompt||!!boarding
 if($('action').innerHTML!==prompt)$('action').innerHTML=prompt
 $('speed').hidden=!ride
 if(ride)$('speed').innerHTML=Math.round(Math.abs(ride.speed)*3.6)+'<small>KM/H</small><div id="bar"><i style="width:'+Math.min(100,Math.abs(ride.speed)*4)+'%"></i></div>'
 let target=$('target')
 target.hidden=!g||(dist(...g)<3&&(stage>0||cityMode())&&!ride)
 if(g&&!target.hidden){
 let [x,z]=g
 if(!cityMode()&&(stage===1||stage===5)){
 if(p.z> -9){x=0;z=-10}
 else if(p.z> -31){x=0;z=-31}
 }
 if(!cityMode()&&(stage===2||stage===6)&&p.z< -9&&Math.abs(p.x)<34){x=0;z=p.z< -32?-31:-8}
 let obj=new V(x,1.32,z).project(camera)
 const behind=obj.z>1 || obj.z< -1
 target.style.left=clamp(behind?(obj.x>0?0:100):50+50*obj.x,4,96)+'%'
 target.style.top=clamp(behind?55:50-50*obj.y,22,81)+'%'
 target.lastElementChild.textContent=Math.ceil(dist(...g))+' m'
 }
 const duoB=$('duoBeacon')
 duoB.hidden=!duo?.arriving||mall.active
 if(!duoB.hidden){
  let sc=duo.car.root.position.clone();sc.y=2.45;sc.project(camera)
  const back=sc.z>1||sc.z< -1
  duoB.style.left=clamp(back?(sc.x>0?0:100):50+50*sc.x,8,92)+'%'
  duoB.style.top=clamp(back?46:50-50*sc.y,22,68)+'%'
  duoB.textContent=(back?(sc.x>0?'‹  ':'›  '):'')+duo.partnerName()+' geliyor  ·  '+Math.max(1,Math.round(p.distanceTo(duo.car.root.position)))+' m'
 }
 $('duoHint').hidden=mobile||cityMode()||!!ride||!!heroSwitch||!$('duoWheel').hidden||street.id>=0
 if(performance.now()>routeTick){
 routeTick=performance.now()+65
 mapDraw($('mini').getContext('2d'),p,heading,goal())
 let near=places.map(([s,x,z])=>[s,dist(x,z)]).sort((a,b)=>a[1]-b[1])[0]
 let streetName=near[1]<40?near[0]:p.z<35?'Özel Sokak':p.z<98?'Fevzi Çakmak Cd.':p.z<176?'Atatürk Cd.':p.z<244?'13 Eylül Cd.':'Ankara Yolu'
 $('street').innerHTML=(mall.active?'Kartaltepe AVM':clubZone(p.x,p.z)?'NEON 06 Kulüp':streetName)+'<small>Polatlı, Ankara</small><div id="hpWrap"><div id="hp" style="width:'+Math.round(street.health)+'%"></div></div><div id="vitalsRow"><i><b id="enBar" style="width:'+Math.round(daily.life.energy)+'%"></b></i><i><b id="fdBar" style="width:'+Math.round(daily.life.food)+'%"></b></i></div>'
 }
}
function drawMap(){
 let c=$('map');c.width=c.clientWidth*1.55;c.height=c.clientHeight*1.55
 mapDraw(c.getContext('2d'),p,heading,goal(),true)
}
function mapToggle(){if(mode==='hud'){show('mapLayer');pickPoint(pin?closest(pin):-1)}else if(mode==='mapLayer')resume()}
function recover(){
 if(ride?.passenger)return
 if(boarding)return
 if(!ride){toast('Aracı yola almak için önce bin.');return}
 let z=clamp(Math.round(p.z/68)*68,0,272)
 let x=clamp(p.x,-235-z*.28,235-z*.28)
 for(let i=0;i<16;i++){
 let u=x+i*4
 if(rides.every(v=>v===ride||Math.hypot(v.root.position.x-u,v.root.position.z-z)>4)){
 resetVehicle(ride,[u,z,PI/2]);p.set(u,0,z);heading=-PI/2;toast('Araç yola alındı.');break
 }}
}
function controls(){
 daily=cityLife({wallet,p,modal,resume,toast,save:updateWallet,sound,read:()=>({ride,free,inMall:mall.active,clock}),time:m=>clock=(clock+m)%1440,go:(x,z,yaw)=>{ops.equip(-1);service.reset();velocity.setScalar(0);jump=vy=0;heading=yaw;face=yaw+PI;p.set(x,0,z);pitch=.12;cut=0;setPin(null)},person,ops,onSwitch:startSwitch,duo,radioCtrl});service=transport(toast,sound)
 phone=handset(p,wallet,requestCar,()=>{service.reset();sound(267)},resume,()=>{resume();mapToggle()},sound,daily)
 for(let i=0;i<3;i++){
  $('duoCard'+i).onmouseenter=()=>setDuoPick(i)
  $('duoCard'+i).onclick=()=>{closeDuoWheel();if(daily.life.hero!==i)daily.switchHero(i)}
 }
 $('duoMeetBtn').onclick=()=>{const target=duoHold?.pick;if(duoHold)duoHold.acted=true;closeDuoWheel();duo.meetup(p,daily.life,target)}
 $('duoCheckBtn').onclick=()=>{const target=duoHold?.pick;if(duoHold)duoHold.acted=true;closeDuoWheel();duo.checkin(p,daily.life,target)}
 $('quitBtn').hidden=!native;$('quitBtn').onclick=()=>native?.postMessage('quit')
 navMenu=selectable($('startNav'),sound)
 $('freeBtn').onclick=freeRoam;$('setupBtn').onclick=preferences
 $('travel').onclick=travel
 spots.forEach(([name,,,icon],i)=>{let b=document.createElement('button');b.textContent=i===3?'Lise':name;b.style.setProperty('--tone',colors[icon]);b.onclick=()=>pickPoint(i);$('poiList').append(b)})
 
 $('chaptersBtn').onclick=storyChoice
 $('wheel').onclick=()=>{if(mode==='wheel'&&!mobile)select()}
 $('start').onclick=()=>start();$('helpBtn').onclick=help
 $('closeMap').onclick=mapToggle;$('unpin').onclick=()=>{setPin(null);pickPoint(-1)}
 $('map').onclick=e=>{setPin(pointAt($('map'),e));pickPoint(closest(pin))}
 addEventListener('resize',()=>{resize();if(mode==='mapLayer')drawMap()})
 addEventListener('blur',()=>{keys.clear();if(mode==='wheel'||mode==='range')returnTown();if(mode==='hud')pause()})
 addEventListener('keydown',e=>{
 const k=e.code
 if(k==='Tab'&&['range','wheel','hud'].includes(mode))e.preventDefault()
 if(k==='F11'){e.preventDefault();if(!e.repeat)fullscreen();return}
 if(e.repeat)return
 if(mode==='phone'){if(k==='Escape')phone.back();if(k==='KeyT')resume();return}
 if(mode==='prefs'){if(k==='Escape')$('prefsBack').click();return}
 if(mode==='menu'&&navMenu(k)){e.preventDefault();return}
 if(mode==='modal'&&navBox(k)){e.preventDefault();return}
 
 if(mode==='cinema'){if(k==='Space'||k==='Escape')movie.finish();return}
 if(mode==='focusGame'){
  keys.add(k)
  if(k==='Escape')leaveFocus(false)
  if(k==='KeyE'&&Math.abs(chapter.focus-.684)<.05)leaveFocus(true)
  return
 }
 if(rural.aboard&&!['KeyW','KeyS','KeyA','KeyD','KeyE','Escape','KeyP'].includes(k))return
 if(k==='KeyJ'&&(mode==='menu'||mode==='hud')){storyChoice();return}
 if(k==='Tab'&&(mode==='range'||mode==='hud')){ring();return}
 if(mode==='wheel'){
  if(k==='Escape')show(park.state.active?'range':'hud')
  const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(k)
  if(i>=0){choice=i;highlight(i)}
  return
 }
 if(mode==='range'){
  keys.add(k)
  if(k==='KeyR')park.load()
  if(k==='Escape')returnTown()
  return
 }
 if(k==='Enter'&&e.target.tagName==='BUTTON')return
 if(mode==='menu'){if(k==='Enter')start();if(k==='KeyH')help();return}
 if(mode==='modal'){if(k==='Escape'||k==='KeyP')resume();else if(k==='Enter'&&popupAction)popupAction();return}
 if(mode==='mapLayer'){if(k==='Escape'||k==='KeyM')mapToggle();return}
 if(mode!=='hud')return
 if(duoHold?.opened){
  if(k==='KeyA'||k==='ArrowLeft'){setDuoPick(duoHold.pick+2);return}
  if(k==='KeyD'||k==='ArrowRight'){setDuoPick(duoHold.pick+1);return}
  if(k==='KeyE'||k==='Digit1'){const tgt=duoHold.pick;duoHold.acted=true;closeDuoWheel();duo.meetup(p,daily.life,tgt);return}
  if(k==='KeyQ'||k==='Digit2'){const tgt=duoHold.pick;duoHold.acted=true;closeDuoWheel();duo.checkin(p,daily.life,tgt);return}
  if(k==='Escape'||(k==='KeyC'&&duoHold.sticky)){closeDuoWheel();return}
  return
 }
 if((k==='KeyC'||k==='AltLeft')&&!cityMode()&&!boarding&&!street.hidden){
  if(k==='AltLeft')e.preventDefault()
  const cur=daily.life.hero??0
  if(mobile){openDuoWheel(true);return}
  duoHold={pick:cur===0?1:0,acted:false,opened:false,sticky:false}
  if(k==='AltLeft')openDuoWheel(false)
  else duoTimer=setTimeout(()=>{if(duoHold&&!duoHold.acted)openDuoWheel(false)},135)
  return
 }
 keys.add(k)
 if(heroSwitch)return
 if(street.hidden){if(k==='KeyE'||k==='Space')ops.toggleHide(p);if(k==='Escape'||k==='KeyP')pause();return}
 if(k==='KeyL'&&!boarding&&(!ride||Math.abs(ride.speed)<1)){if(!street.heat)daily.hub();else if(street.search)daily.disguiseHub();else toast('Polis görüşündeyken kıyafet değiştiremezsin.')}
 if(k==='KeyB'&&!boarding&&!street.heat)daily.trunk(ride||nearest())
 if(k==='KeyV'&&ride)daily.radio()
 if(k==='KeyT')openPhone()
 if(k==='KeyF')toggleRide()
 if(k==='KeyE')interact()
 if(k==='KeyM')mapToggle()
 if(k==='KeyR'){if(street.id>=0){ops.load();sfx?.reload()}else recover()}
 if(k==='KeyX')ops.equip(-1)
 if(k==='KeyG'&&ride){sfx?.horn(ride.bike)}
 if(k==='KeyH')help()
 if(k==='Escape'||k==='KeyP')pause()
 if(k==='Space'&&!ride&&!jump){vy=5.4;sound(160,.12,.028)}
 })
 addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(e.code==='Tab'&&mode==='wheel')select()
  if((e.code==='KeyC'||e.code==='AltLeft')&&duoHold&&!duoHold.sticky){
   const {pick,acted}=duoHold
   closeDuoWheel()
   if(!acted&&pick!==(daily.life.hero??0)&&!boarding&&!street.heat&&!ride&&!mall.active&&!homeZone(p.x,p.z)&&!clubZone(p.x,p.z))daily.switchHero(pick)
  }
 })
 addEventListener('mousedown',e=>{if(mobile)return;if(mode==='hud'&&street.id>=0){if(e.button===2&&!document.pointerLockElement&&native)$('world').requestPointerLock?.()?.catch(()=>{});if(e.button===2)street.aim=true;if(e.button===0)street.tap=street.shoot=true}
 if(mode==='range'){if(e.button===2)park.state.aim=true;if(e.button===0)park.state.tap=park.state.shoot=true}})
 addEventListener('mouseup',e=>{if(e.button===2)street.aim=false;if(e.button===0)street.shoot=false;if(e.button===2)park.state.aim=false;if(e.button===0)park.state.shoot=false})
 $('world').onpointerdown=e=>{if(mode==='hud')$('world').setPointerCapture(e.pointerId)}
 addEventListener('mousemove',e=>{
 if(mode==='wheel'){
 let dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2
 if(Math.hypot(dx,dy)>36){let i=(Math.round(Math.atan2(dx,-dy)/(PI*.5))+4)%4;if(i!==choice){choice=i;highlight(i);sound(306,.052,.035)}}
 }
 if(mode==='range')park.look(e.movementX,e.movementY)
 if(mode==='hud'&&street.id>=0){let f=(street.aim?.002:.0046)*prefs.sensitivity;heading-=e.movementX*f;pitch=clamp(pitch+e.movementY*f,-.65,.61)}else if(mode==='hud'&&e.buttons){
 heading-=e.movementX*.006*prefs.sensitivity;pitch=clamp(pitch+e.movementY*.004*prefs.sensitivity,-.18,1.04);driveLook=simTime+1.5
 }})
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('wheel',e=>{if(mode==='hud')zoom=clamp(zoom+Math.sign(e.deltaY)*.5,2.4,8.5)})
}
function frame(dt){
 pad()
 const inClub=clubZone(p.x,p.z),nearClub=Math.hypot(p.x-88,p.z-290)<24
 if(mode==='hud')sfx?.updateAmbience(true,t,street.heat>0,ride?.speed||0,traffic,p,ambience,inClub,nearClub,dt)
 
 if(mode==='cinema'||mode==='focusGame'){
  t+=dt;updateCity(t,p,clock/60,dt);movie.update(dt,p);person.update(dt,0,null,0,0)
  if(mode==='cinema')movie.shot(dt);else movie.focus(dt,keys)
  return
 }
 if(mode==='range'){duo?.rangeStep(dt,park.targets,park.state,daily.life);park.frame(dt,keys);return}
 if(mode==='hud'||mode==='menu'){
 const simDt=duoHold?.opened&&mode==='hud'?dt*.22:dt
 t+=simDt;updateCity(t,p,clock/60,simDt,mode==='menu')
 crowd(p,t,simDt,clock)
 if(mode==='menu'){intro(simDt);climate(userTime??1070,t,simDt,false)}
 else{
 simTime+=simDt;clock=(clock+simDt*[0,.65,2.15,9.8][prefs.clockSpeed])%1440
 daily.tick(simDt);updatePlayer(simDt);mallStep(p,t,simDt);sceneFrame(simDt);follow(dt);camera.updateMatrixWorld()
 radioCtrl?.tick(simDt,!!ride&&!ride.passenger,mode!=='hud')
 duo?.step(simDt,t,p,ride,face,!cityMode(),mall.active,homeZone(p.x,p.z),inClub,mall.floor,daily.life)
 street.duoPos=!cityMode()&&(duo?.active||duo?.arriving)?duo.state.pos:null
 ops.step(p,ride,t,simDt,heading,pitch,walkSpeed)
 extras.visible=!!daily.life.decor;climate(clock,t,simDt,homeZone(p.x,p.z)||inClub||mall.active||Math.abs(p.x)<4&&p.z< -31&&p.z> -48)
 }
 draw(p)
 if(mode==='hud'){if(street.heat&&call.car&&!ride)service.reset();hud()}
 }
}
function playSplash(){
 return new Promise(resolve=>{
  const el=$('splash')
  if(!el)return resolve()
  $('load').hidden=true
  el.hidden=false;el.classList.remove('in','out')
  let done=false,t1,t2
  const finish=()=>{
   if(done)return;done=true
   clearTimeout(t1);clearTimeout(t2)
   el.onclick=null;removeEventListener('keydown',skip)
   el.hidden=true;el.classList.remove('in','out')
   resolve()
  }
  const skip=e=>{if(['Space','Enter','Escape'].includes(e.code))finish()}
  el.onclick=finish;addEventListener('keydown',skip)
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('in')))
  const holdMs=DEBUG?140:1850,fadeMs=DEBUG?120:720
  t1=setTimeout(()=>{el.classList.remove('in');el.classList.add('out');t2=setTimeout(finish,fadeMs)},holdMs)
 })
}
async function boot(){
 await document.fonts.ready
 sfx=createAudio(()=>prefs)
 radioCtrl=createRadio({sfx,getPrefs:()=>prefs,toast})
 city();garage();initRoute();quality(mobile?.68:[.7,1,1.25][prefs.quality])
 person=await character();movie=director();chapter=movie.state;movie.place(-1,0);wheel();park=studio(person,sound,impactSound);ops=setupStreets(person,sound,impactSound,toast,lost);duo=createDuo({person,sfx,toast,read:()=>({free,ride})});climate=weather();updateWallet();controls();p.set(155,0,194)
 $('startText').textContent=save.stage?'DEVAM ET':'OYUNA BAŞLA'
 await playSplash()
 show('menu')
 let last=performance.now()
 pad=touch(()=>mode==='hud'?(ride?'ride':street.id>=0?'armed':'walk'):mode,
 (x,y)=>{if(mode==='range')park.look(x,y);else{heading-=x*.006*prefs.sensitivity;pitch=clamp(pitch+y*.004*prefs.sensitivity,-.53,.95);driveLook=simTime+1.4}},
 (k,down)=>{let o=mode==='range'?park.state:street;if(k==='aim')o.aim=down;else{o.shoot=down;if(down)o.tap=true}},
 i=>{choice=i;highlight(choice);select()})
 function loop(now){let dt=clamp((now-last)/1000,.0001,.065);last=now;frame(dt);requestAnimationFrame(loop)}
 if(DEBUG)window.test={rural,daily,duo,sfx,radioCtrl,touchState,get pin(){return pin},get heroSwitch(){return heroSwitch},openDuoWheel,closeDuoWheel,traffic,service,call,street,ops,mall,wallet,prefs,ambience,movie,park,p,rides,person,keys,step(dt,n){for(let i=0;i<n;i++)updatePlayer(dt)},frame,teleport(x,z,yaw=0){cancelSwitch();p.set(x,0,z);heading=yaw;velocity.setScalar(0);cut=0},get status(){return {mode,stage,ride:ride?.name,seat,x:p.x,z:p.z,heading,face,speed:ride?.speed}},setStage(n){stage=n;sync()}}
 requestAnimationFrame(loop)
}
boot().catch(e=>{$('load').textContent='Yükleme hatası • '+e.message;console.error(e)})
