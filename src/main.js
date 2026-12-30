import {rural,shoreAction,boatStep,dock,inLake} from './outskirts'
import {homeZone,extras} from './flat'
import {activeSafehouse,inAnySafehouse,SAFEHOUSES} from './safehouses'
import {clubZone,nearHideout} from './club'
import {mobile,touch,touchState} from './touch'
import {createAudio} from './sfx'
import {createDuo,HERO_HOMES} from './duo'
import {createRadio} from './radio'
import {createHeli} from './helicopter'
import {createPause} from './pause'
import {loadNpcModels} from './npcs3d'
import {initNpcPool,warmNpcShaders,npcEvent} from './people'
import {cityLife} from './life'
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
import {LANDMARKS,WORLD,ROAD_NODES} from './polatli-data'
import * as T from 'three'
import {V,PI,mix,clamp,scene,camera,renderer,draw,resize} from './scene'
import {city,updateCity,hits,safeSpot,streetAt,stuntRampAt,roofHeightAt} from './city'
import {garage,character,rides,traffic,parked,animateVehicle} from './vehicles'
import {stepVfx,triggerExplosion} from './fx'
import {mapDraw,mapView,pointAt,setPin,pin,initRoute,resetRoute,gpsReadout,setHeliRef,setPoliceRef} from './nav'

const $=id=>document.getElementById(id),keys=new Set(),held=k=>keys.has(k)
const ui=['phone','menu','hud','modal','mapLayer','load','wheel','range','cinema','focusGame','prefs','pauseScreen']
let pad=()=>{},daily,heliSys,heli,pauseUI
let mode='load',game=false,person,ride=null,boarding=null,seat=0,walkSpeed=0,heading=0,pitch=.235,zoom=5.55,face=PI,t=0,clock=540,vy=0,prevVy=0,jump=0
let simTime=0,driveLook=0,routeTick=0,toastTimer,stuntTimer,popupAction,cut=0,sfx,duo,radioCtrl,duoHold=null,duoTimer=null
let camMode=0,wheelieTime=0,carAirY=0,carAirVy=0,stuntAir=0,rampCool=0,driftSmokeT=0
const LISE=LANDMARKS.lise,GAR=LANDMARKS.gar,KAFE=LANDMARKS.kafe,PARK=LANDMARKS.park,CARSI=LANDMARKS.carsi,MYD=LANDMARKS.meydan
const p=new V(LISE.doorX,0,LISE.doorZ+1.2),velocity=new V(),focus=new V()
const storeKey='havva.polatli.v4'
let save={},photo=null
try{save=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
let stage=save.stage||0

const marker=new T.Mesh(new T.RingGeometry(1.22,1.33,56),new T.MeshBasicMaterial({color:0xffc32a,transparent:true,opacity:.79,side:T.DoubleSide,depthWrite:false}))
marker.rotation.x=-PI/2;marker.visible=false;scene.add(marker)

// Drift / burnout tire smoke particle pool!
const smokePool=[]
const smokeGeo=new T.SphereGeometry(.42,8,6)
for(let i=0;i<18;i++){
 const m=new T.Mesh(smokeGeo,new T.MeshBasicMaterial({color:0xd8e0e8,transparent:true,opacity:0,depthWrite:false}))
 m.visible=false;scene.add(m);smokePool.push({m,life:0,vx:0,vz:0})
}
function spawnSmoke(x,z,vx=0,vz=0){
 const s=smokePool.find(o=>o.life<=0)||smokePool[0]
 s.life=.65;s.vx=vx+(Math.random()-.5)*1.4;s.vz=vz+(Math.random()-.5)*1.4
 s.m.visible=true;s.m.position.set(x,.28,z);s.m.scale.setScalar(.55)
}
function stepSmoke(dt){
 for(const s of smokePool){
  if(s.life<=0)continue
  s.life-=dt
  if(s.life<=0){s.m.visible=false;continue}
  s.m.position.x+=s.vx*dt;s.m.position.y+=dt*1.2;s.m.position.z+=s.vz*dt
  const k=1-s.life/.65
  s.m.scale.setScalar(.55+k*1.9)
  s.m.material.opacity=(1-k)*.36
 }
}

// School Story tasks anchored directly to REAL Polatlı OSM Landmarks!
const tasks=[
 ['İlk zil','Okul bahçesine gir.',LISE.doorX,LISE.doorZ-4],
 ['İlk zil','11/A sınıfında öğretmeninle konuş.',LISE.x,LISE.z-10.5,'Öğretmeninle konuş','Edebiyat öğretmeni','Havva, okul gazetesi için “Polatlı’nın Hafızası” dosyasını hazırlıyoruz. Kafe’de seni eski bir fotoğraf bekliyor. Önce başlığı seçelim. Hangisi doğru yazılmış?',['Polatlının Hafızası','Polatlı’nın Hafızası','Polatlı’Nın Hafızası'],1,'Özel ada gelen ilgi ekini kesme işaretiyle ayır.'],
 ['Arka sıradaki zarf','Ayazım & İkbal Kafe’den zarfı al.',KAFE.doorX,KAFE.doorZ,'Zarfı al','Ayazım & İkbal Kafe','Zarfın arkasına bir not düşülmüş. “Eski istasyonun önünde buluşalım. Aynı kareyi yıllar sonra yeniden çek.” Polatlı Garı’ndaki sarı işarete git.'],
 ['Aynı kare','Polatlı Garı’nın fotoğrafını çek.',GAR.doorX,GAR.doorZ,'Fotoğraf çek','Polatlı Garı','Eski fotoğraftaki saat hâlâ aynı yerde. Şimdi 13 Eylül Parkı’ndaki İkbal’e uğra. Röportaj metnini o hazırladı.'],
 ['Son prova','13 Eylül Parkı’nda notları al.',PARK.doorX,PARK.doorZ,'Notları al','İkbal','Sunuma bir de grafik ekleyelim. 80 öğrenciden 20’si okula yürüyerek geliyormuş. Grafikte yürüyenlerin payını kaç yazalım?',['%20','%25','%40'],1,'20’yi 80’e bölüp sonucu 100 ile çarp.'],
 ['Son prova','Okuldaki kürsüye dön.',LISE.x,LISE.z-10.5,'Sunumu yap','11/A  •  Sunum','Eski garın iki fotoğrafı perdede yan yana. Sınıftan biri eski karede dedesini tanıyor. Dosyan okul gazetesinin kapağında! Teneffüste çarşıdaki buluşmaya yetiş.'],
 ['Ders çıkışı','Polatlı Çarşı’da arkadaşlarınla buluş.',CARSI.doorX,CARSI.doorZ,'Buluşmaya katıl','Ders çıkışı','Okul gazetesi basıldı. İlk kopya senin, Havva! Artık tüm gerçek Polatlı’yı keşfedebilirsin.']
]

let service,phone,movie,chapter,pupTimer=0,climate,ops,rangeRequest=false,free=false,focused=-1,navMenu,navBox,userTime=null,heroSwitch=null
let wallet={balance:320,top:'#ffffff',paint:null}
try{Object.assign(wallet,JSON.parse(localStorage.getItem('havva.wallet.v4')))}catch{}
const HERO_META=[['HAVVA','+10 ₺ Gelir • Z: Odaklanma (Slow-Mo)'],['İKBAL','+%35 Süre • Z: Gölge (Gizlilik)'],['MERT','İllegal +%25 • Z: Sokak Öfkesi (2×)']]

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
 const cur=daily?.life?.hero??0,busyIcon=street.heat?'🔥':ride?'🚗':duo?.active?'🤝':'',icons=['★','⚡','🔥']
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
 $('duoWheel').hidden=false;$('duoHint').hidden=true;sfx?.ui('open')
}

function startSwitch(from,to,heroIdx){
 closeDuoWheel();ops.equip(-1);service.reset();velocity.setScalar(0);jump=vy=0;setPin(null)
 const safeTo=safeSpot(to[0],to[1],.55)
 const prevIdx=person.heroIndex
 person.setHero(heroIdx)
 p.set(safeTo[0],0,safeTo[1]);heading=0;face=PI;pitch=.235;cut=0
 person.root.position.set(safeTo[0],.028,safeTo[1]);person.root.rotation.set(0,PI,0)
 if(duo?.active){
  if(duo.state.targetHero===heroIdx){duo.state.targetHero=prevIdx;duo.state.pos.set(from[0],0,from[1]);duo.state.yaw=PI}
  else if(duo.state.squad.includes(heroIdx)){duo.state.squad=duo.state.squad.map(x=>x===heroIdx?prevIdx:x);duo.state.pos2.set(from[0],0,from[1]);duo.state.yaw2=PI}
 }
 person.updateHero(prevIdx,.016,true,from,PI);updateWallet()
 const closeRange=Math.hypot(safeTo[0]-from[0],safeTo[1]-from[1])<18
 $('swName').textContent=HERO_META[heroIdx]?.[0]||'HAVVA'
 $('swSub').textContent=HERO_META[heroIdx]?.[1]||''
 $('switchBanner').hidden=false
 $('lens').animate([{background:'#ffffff38'},{background:'transparent'}],{duration:300})
 sfx?.switchBeat(0)
 heroSwitch={from:new V(from[0],0,from[1]),to:new V(safeTo[0],0,safeTo[1]),time:0,dur:closeRange?.95:2.35,closeRange,beat:0,startCam:camera.position.clone(),startLook:focus.clone(),startFov:camera.fov,heroIdx}
}

function updateWallet(){
 try{localStorage.setItem('havva.wallet.v4',JSON.stringify(wallet))}catch{}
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
function showStunt(txt){
 clearTimeout(stuntTimer);$('stuntBanner').textContent=txt;$('stuntBanner').hidden=false
 stuntTimer=setTimeout(()=>$('stuntBanner').hidden=true,2400)
}

function triggerAbility(){
 if(street.abilityTime>0){street.abilityTime=0;toast('Özel yetenek kapatıldı.');return}
 if(street.abilityCharge<28){toast('Özel yetenek doluyor (%'+Math.round(street.abilityCharge)+')');return}
 const h=daily.life.hero??0
 street.abilityMode=h
 street.abilityTime=h===0?8:10
 sfx?.ability(h)
 const names=['ODAKLANMA • AĞIR ÇEKİM','GÖLGE MODU • GİZLİLİK','SOKAK ÖFKESİ • 2× HASAR']
 showStunt('⚡ '+names[h])
}

function summonHeli(x,z,y=0){
 if(!heliSys)return
 heliSys.reset(x,z,y,0)
 toast('Polatlı Helikopter teslim edildi! F ile bin, Boşluk ile yüksel.')
 sfx?.ui('meetup')
}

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
   daily.remember();lost(price);sfx?.ui('cash');toast(item+'   •   '+(kind==='car'?'İlk otomobiline uygulandı':kind==='food'?'Can yenilendi':'Giyildi'))
  }],['GERİ',resume]])
  return true
 }
 if(atLift(p)){
  mall.floor=1-mall.floor;p.set(mall.cx,0,mall.cz-13.8);heading=PI;face=0;velocity.setScalar(0)
  $('lens').animate([{background:'#050b14'},{background:'transparent'}],{duration:690});sound(681,.44,.057);toast(mall.floor?'Kartaltepe   /   1. Kat':'Kartaltepe   /   Zemin Kat')
  return true
 }
 if(dist(LANDMARKS.poligon.doorX,LANDMARKS.poligon.doorZ)<4.2){if(street.heat){toast('Önce takibi bitir.');return true}ring(true);return true}
 return false
}

const busy=()=>chapter.id===1&&chapter.step===2||chapter.id===0&&chapter.step===1
function requestCar(i,v){
 if(ride||boarding||jump>.03)return 'Önce araçtan in ve yerde dur.'
 if(street.heat)return 'Takip bitince tekrar dene.'
 if(daily.active&&!v)return 'İş sırasında şoför çağıramazsın.'
 if(busy())return 'Görevin bu aşamasında çağrı yapamazsın.'
 if(homeZone(p.x,p.z)||clubZone(p.x,p.z)||mall.active)return 'Önce caddeye çık.'
 if(!v&&wallet.balance<fare(i))return 'Yolculuk için bakiye yetersiz.'
 if(!v&&dist(...spots[i].slice(1,3))<10)return 'Zaten buradasın.'
 ops.equip(-1);resume();service.request(p,i,v)
}
function openPhone(){
 if(boarding||jump>.1||(ride&&!ride.isHeli&&Math.abs(ride.speed)>1))return toast('Telefon için dur.')
 if(street.heat)return toast('Önce takibi bitir.')
 show('phone');phone.open()
}
function preferences(){optionMenu(show,()=>game?pause('opts'):show('menu'),clock,value=>{clock=userTime=value})}

function freeRoam(){
 start();free=true;cancelSwitch();const hero=wallet.life?.hero??0;person.setHero(hero);updateWallet();setPin(null)
 const saved=wallet.life?.positions?.[hero];p.set(saved?saved[0]:MYD.doorX,0,saved?saved[1]:MYD.doorZ+4);heading=0;face=PI;cut=0
 clock=userTime??1020;sync();show('hud');toast('Gerçek Polatlı’ya hoş geldin! M: Uydu Haritası • T: Emlak 06')
}
function mainMenu(){
 closeDuoWheel();cancelSwitch();duo?.reset();if(rural.aboard)dock(p);daily.cancel();service.reset();ops.reset();ops.equip(-1);movie.place(-1,0);mall.floor=0;mall.active=false;ride=boarding=null;seat=0;game=free=false;person.setHero(0);person.partner.visible=person.partner2.visible=false;updateWallet();velocity.setScalar(0);jump=vy=0;carAirY=carAirVy=0
 rides.forEach(v=>{v.beams.visible=false;resetVehicle(v,v.home)});parked.forEach(v=>{v.taken=false;v.parked=true;v.beams.visible=false;resetVehicle(v,v.home)});heliSys?.reset()
 p.set(MYD.doorX,0,MYD.doorZ+6)
 $('startText').textContent=save.stage?'DEVAM ET':'OYUNA BAŞLA';show('menu')
}
function clearWorld(){
 closeDuoWheel();cancelSwitch();duo?.reset();street.health=100;if(rural.aboard)dock(p);daily.cancel();service.reset();ops.reset();ops.equip(-1);mall.active=false;mall.floor=0;free=false;person.setHero(0);person.partner.visible=person.partner2.visible=false
}

function buildPoiList(){
 const list=$('poiList');list.innerHTML=''
 spots.forEach(([name,x,z,icon],i)=>{
  if(mapView.filter==='homes'&&icon!=='home')return
  if(mapView.filter==='services'&&!['gear','cart','bag','club','heli','target'].includes(icon))return
  if(mapView.filter==='story'&&!['school','train','tree','cup','film','flag','bus'].includes(icon))return
  const b=document.createElement('button')
  b.textContent=(icon==='school'?'Duatepe Lisesi':name.replace(' (Evim)',''))
  b.style.setProperty('--tone',colors[icon]||'#ffd547')
  b.classList.toggle('active',i===focused)
  b.onclick=()=>{pickPoint(i);mapView.panX=x;mapView.panZ=z;drawMap()}
  list.append(b)
 })
}
function pickPoint(index){
 focused=index
 const spot=spots[index];if(spot)setPin(spot.slice(1,3))
 $('travel').hidden=rural.aboard||daily.active||!spot||ride||boarding||street.heat>0||busy()
 $('travel').textContent=spot?'HIZLI SEYAHAT   ›   '+spot[0]:''
 buildPoiList();drawMap()
}
function travel(){
 if(focused<0||ride||street.heat||$('travel').hidden)return
 service.reset();const [,x,z]=spots[focused];ops.equip(-1);mall.floor=0;mall.active=false
 p.set(x,0,z);jump=vy=0;velocity.setScalar(0);heading=0;face=PI;cut=0;setPin(null);resume()
 $('lens').animate([{background:'#03060c'},{background:'transparent'}],{duration:500});toast(spots[focused][0]);sound(451,.21,.058)
}

const cityMode=()=>chapter?.id>=0
const atPup=()=>dist(movie.pup.root.position.x,movie.pup.root.position.z)
function task(){if(free)return null;if(cityMode())return stories[chapter.id].steps[chapter.step];return tasks[stage]}
function storyChoice(){
 if(rural.aboard)return toast('Önce iskeleye dön.')
 if(street.heat)return toast('Önce takibi bitir.')
 if((ride||boarding||jump>.03)&&mode!=='modal')return toast('Hikâyeyi yaya olarak değiştirebilirsin.')
 modal('HAVVA SIMULATOR','Şehir hikâyeleri','<p>Her hikâyenin ilerlemesi ayrı kaydedilir.</p>',[
  ...stories.map((a,i)=>[a.name+'   /   '+a.sub,()=>launch(i)]),['Okul Yolu   /   Duatepe Anadolu Lisesi',()=>{movie.place(-1,0);start()}],['Hedef parkuru   /   Plato 06',()=>{if(!game)start();else resume();ring(true)}],['Geri',resume]
 ])
}
function showScene(kind,done){$('toast').hidden=true;show('cinema');marker.visible=false;velocity.setScalar(0);movie.cinematic(kind,()=>{show('hud');cut=0;done?.();sync()})}
function launch(id){
 if(!game)start()
 clearWorld()
 let data;try{data=JSON.parse(localStorage.getItem(storeKey+'.city'+id))}catch{}
 let progress=data?.step||0;if(progress>=3){progress=0;data=null}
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
 $('toast').hidden=true;chapter.step++;if(chapter.step===3){wallet.balance+=85;updateWallet()}sync();saveGame();sound(590,.23,.073,'sine',1080)
 if(chapter.step===3)showScene('end',()=>toast('Hikâye tamamlandı   •   +85 ₺'))
}
function sceneAction(){
 if(ride||boarding||!task())return
 if(chapter.id===0){
  if(dist(...goal())>3.8)return
  if(chapter.step===0)showScene('pickup',advanceScene)
  else if(chapter.step===1)toast('Makarayı buraya bir araçla getir.')
  else{chapter.fix=true;chapter.focus=.1;marker.visible=false;show('focusGame')}
 }else if(chapter.step===0){if(dist(...goal())<3.8){advanceScene();toast('Havuzun batısına bak. Tarçın’ın sesini takip et.')}}
 else if(chapter.step===1){if(atPup()<3.8)showScene('found',advanceScene);else toast('Tarçın yaklaşık '+Math.ceil(atPup())+' m uzakta.')}
 else if(chapter.step===2&&dist(...goal())<3.8){if(chapter.arrived)advanceScene();else toast('Tarçın’ın sana yetişmesini bekle.')}
}
function sceneFrame(dt){
 movie.update(dt,p)
 if(!cityMode())return
 if(chapter.id===0&&chapter.step===1){
  chapter.left-=dt;$('timed').textContent=Math.max(0,Math.ceil(chapter.left))+' sn'
  if(ride&&!boarding&&dist(...goal())<8.2){advanceScene();toast('Araçtan in ve Ece’nin yanına git.')}
  else if(chapter.left<=0){modal('SON MAKARA','Gösterim gecikti','<p>Garda tekrar yola çıkabilirsin.</p>',[['TEKRAR DENE',()=>{ride=boarding=null;seat=0;launch(0)}],['SÜRESİZ DEVAM',()=>{chapter.left=Infinity;$('timed').hidden=true;resume()}]]);chapter.left=90}
 }else if(chapter.id===1&&chapter.step===1){
  let d=atPup();pupTimer-=dt
  if(pupTimer<=0&&d<36){pupTimer=1.06+d*.054;sound(226,.151,.16/(1+d*.11),'triangle',91)}
  $('timed').textContent=d<3.8?'TARÇIN':d<9?'ÇOK YAKIN':d<18?'YAKIN':'UZAK'
 }
}
function leaveFocus(ok){chapter.fix=false;$('world').style.filter='';show('hud');if(ok)advanceScene()}

const goal=()=>task()?.slice(2,4)
const dist=(x,z)=>Math.hypot(x-p.x,z-p.z)
const distance=v=>dist(v.root.position.x,v.root.position.z)

function show(name){
 if(name!=='hud'){closeDuoWheel();touchState.reset()}
 if(mode==='hud'&&name!=='hud')street.tap=street.aim=street.shoot=false
 if(name!=='hud'&&window.speechSynthesis?.speaking)window.speechSynthesis.cancel()
 if(name!=='hud'){sfx?.updateAmbience(false,0,false,0,traffic,p,ambience,false,false,0);sfx?.updateEngine(null,0,false,0)}
 if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
 mode=name;$('world').style.cursor=(name==='range'||name==='hud'&&street.id>=0)?'none':''
 ui.forEach(id=>$(id).hidden=id!==name);keys.clear()
 if(name!=='hud'&&document.pointerLockElement)document.exitPointerLock()
 if(name!=='hud'){$('duoHint').hidden=true;$('duoBeacon').hidden=true;$('radioHud').hidden=true;$('stuntBanner').hidden=true}
}
function sound(hz,d=.11,vol=.052,type='sine',end=hz*.78){sfx?.tone(hz,d,vol,type,end)}
function initSound(){sfx?.ensure()}
let park,choice=0
function impactSound(id){sfx?.gunshot(id)}

// Weapon wheel NOW works inside cars, motorcycles AND helicopters for Drive-By Shooting!
function ring(explicit=false){
 rangeRequest=explicit||park.state.active;if(rangeRequest)service.reset()
 $('discTop').textContent=rangeRequest?'PLATO 06   /   HEDEF PARKURU':safe(p.x,p.z)?'GÜVENLİ BÖLGE   /   KULLANIM KAPALI':ride?'ARAÇTA SİLAH SEÇİMİ (DRIVE-BY)':'POLATLI   /   EKİPMAN'
 kit[5].type=rangeRequest?'Şehre dön':'Silahsız'
 if(boarding||(!ride&&jump>.01)){toast('Ekipman çarkını yerde veya araçta açabilirsin.');return}
 $('discBottom').textContent=mobile?'DOKUNARAK SEÇ • KAPATMAK İÇİN DIŞARI DOKUN':'FARE İLE SEÇ  •  TAB’I BIRAK  /  ESC İPTAL'
 choice=park.state.active?park.state.id:Math.max(0,street.id)
 park.state.tap=park.state.shoot=park.state.aim=false;show('wheel');highlight(choice,street.ammo);sound(220)
}
function returnTown(){
 if(park.state.active){if(duo?.active&&park.state.hits>0)duo.activity('range',daily.life);duo?.exitRange();park.exit()}
 cut=0;show('hud');person.root.rotation.set(0,face,0);person.root.position.copy(p);resetRoute()
}
function select(){
 if(rangeRequest){if(choice===5)return returnTown();const gunIdx=Math.min(2,choice);ops.equip(-1);park.equip(gunIdx);duo?.enterRange(park.stage);show('range');return}
 resume()
 if(choice===5){ops.equip(-1);return}
 if(safe(p.x,p.z)){toast('Güvenli bölge   •   Caddeye çık');return}
 ops.equip(choice);if(!ride){pitch=.026;cut=0}
 const hint=kit[choice].throwable?' • Sol tıkla fırlat':(ride?' (Araçta Ateş • Sol Tık)':' • Sağ tık nişan • Sol tık ateş')
 toast(kit[choice].title+hint)
}
function toast(s){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2600)}

function saveGame(){
 if(free)return
 if(cityMode()){
  const point=ride?sidePos(ride,1):p
  const data={step:chapter.step,pos:[point.x,point.z],vehicles:rides.map(v=>[v.root.position.x,v.root.position.z,v.yaw])}
  try{localStorage.setItem(storeKey+'.city'+chapter.id,JSON.stringify(data))}catch{}
  return
 }
 let data={mapVer:9,stage,clock,photo,x:p.x,z:p.z,vehicles:rides.map(v=>[v.root.position.x,v.root.position.z,v.yaw])}
 save=data;try{localStorage.setItem(storeKey,JSON.stringify(data))}catch{}
}
function sync(){
 $('timed').hidden=!(cityMode()&&chapter.step===1);$('timed').textContent=''
 $('episode').textContent=task()?String(cityMode()?chapter.step+1:stage+1).padStart(2,'0')+'   /   '+task()[0].toLocaleUpperCase('tr'):'POLATLI'
 $('objective').textContent=task()?.[1]||'Gerçek Polatlı • Serbest dolaşım'
 $('mapJob').textContent=$('episode').textContent;$('mapText').textContent=$('objective').textContent
 resetRoute()
}
function next(){
 stage++;wallet.balance+=15;updateWallet();sync();saveGame();sound(580,.28,.08,'sine',1080)
 toast(stage===tasks.length?'OKUL YOLU TAMAMLANDI   •   +15 ₺':'✓   '+tasks[stage-1][0].toLocaleUpperCase('tr')+'   •   +15 ₺')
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
 let rows=[
  ['Hareket / Sürüş','W A S D'],
  ['Koş / Motorda Ön Kaldır / Heli Alçal','Shift'],
  ['Zıpla / El Freni Drift / Heli Yüksel','Boşluk'],
  ['Araç / Helikopter Bin & İn','F'],
  ['Araçta Nitro / Turbo','N'],
  ['Şoför Devret (Ekip Sürsün, Sen Ateş Et!) / Korna','G'],
  ['Silah Çarkı (Yaya & Araçta!) / Hızlı Silah','Tab / 1-3'],
  ['Nişan / Ateş / Doldur / Kaldır','Sağ / Sol / R / X'],
  ['Karakter Özel Yeteneği (Slow-Mo / Gölge / Öfke)','Z'],
  ['Karakter Değiştir / Buluş / Durum Sor','C (Basılı tut)'],
  ['Polis Aracı Siren Aç-Kapa','Q'],
  ['Kamera Açısı Değiştir (Takip / Kaput)','K'],
  ['Uydu Haritası (Kaydır & Yaklaş)','M'],
  ['Telefon / Polatlı Emlak 06 (Ev Satın Al)','T'],
  ['Şehir Hayatı / Radyo (MP3 + FM)','L / V'],
  ['Duraklatma Konsol Menüsü','Esc / P']
 ]
 modal('HAVVA SIMULATOR 4.0','Kontroller',rows.map(([a,b])=>'<div class="row">'+a+'<kbd>'+b+'</kbd></div>').join(''),[['GERİ DÖN',resume]])
}
function pause(tab='map'){show('pauseScreen');pauseUI.open(tab)}

function stationPhoto(){
 const pos=camera.position.clone(),orientation=camera.quaternion.clone(),fov=camera.fov
 const c=document.createElement('canvas');c.width=712;c.height=320
 person.root.visible=false;marker.visible=false
 camera.position.set(GAR.x+4,2.4,GAR.z+17);camera.fov=56;camera.updateProjectionMatrix();camera.lookAt(GAR.x,5.15,GAR.z);draw(p)
 let w=$('world').width,h=$('world').height,r=Math.min(w/c.width,h/c.height)
 c.getContext('2d').drawImage($('world'),(w-c.width*r)/2,(h-c.height*r)/2,c.width*r,c.height*r,0,0,c.width,c.height)
 person.root.visible=true;camera.position.copy(pos);camera.quaternion.copy(orientation);camera.fov=fov;camera.updateProjectionMatrix();draw(p)
 return c.toDataURL('image/jpeg',.87)
}

function interact(){
 if(heroSwitch||ride?.isHeli)return
 if(street.hidden){ops.toggleHide(p);return}
 if(!ride&&!street.heat&&shoreAction(p)){
  if(rural.aboard){dock(p);toast('İskeleye döndün.')}
  else{ops.equip(-1);rural.aboard=true;service.reset();velocity.setScalar(0);jump=vy=0;toast('Deniz motosikleti   /   E ile dön')}
  return
 }
 if(boarding||(ride&&Math.abs(ride.speed)>1.2))return
 if(!ride&&street.witness&&street.witness.npc.root.position.distanceTo(p)<4.5){daily.nearby()?.[1]?.();return}
 const dump=!ride?nearHideout(p):null
 if(dump&&(street.heat||!daily.nearby())){ops.toggleHide(p,dump);return}
 const action=daily.nearby();if(action&&(!street.heat||street.search)&&(free||daily.active||!goal()||dist(...goal())>3.8))return action[1]()
 if(dump){ops.toggleHide(p,dump);return}
 if(visit())return
 if(street.id>=0)ops.equip(-1)
 if(cityMode())return sceneAction()
 if(!task()||ride||boarding||dist(...goal())>3.8||stage===0)return
 let [,,,,,name,body,answers,right,hint]=task()
 if(stage===3){photo=stationPhoto();sound(110,.11,.14,'square',30);$('lens').animate([{background:'white'},{background:'transparent'}],{duration:430})}
 const finish=()=>{resume();next()}
 modal(task()[0].toLocaleUpperCase('tr'),name,'<p>'+body+'</p><p class="gold" id="hint"></p>',answers?answers.map((a,i)=>[a,()=>{if(i===right)finish();else{$('hint').textContent=hint;sound(150,.28)}}]):[['DEVAM ET   ↵',finish]])
 if((stage===3||stage===5)&&photo){let img=new Image();img.src=photo;img.className='print';$('box').querySelector('p').before(img)}
}

function resetVehicle(v,home){
 if(v.charBackup){for(const m of v.charBackup)if(m.userData.charOrig)m.material=m.userData.charOrig;v.charBackup=null}
 v.hp=100;v.destroyed=false;v.burnT=0
 let [x,z,yaw]=home;v.root.visible=true;v.root.position.set(x,.033,z);v.yaw=v.root.rotation.y=yaw;v.turn=v.speed=0;v.wheelie=0;v.boosting=false;v.body.rotation.set(0,0,0);v.body.position.y=0;if(v.beams)v.beams.visible=false;if(v.door){v.door.rotation.y=0;v.otherDoor.rotation.y=0}
}

function start(fresh=false){
 clearWorld();updateWallet();movie.place(-1,0);initSound();game=true;ride=null;boarding=null;seat=0;walkSpeed=vy=jump=0;carAirY=carAirVy=0;velocity.setScalar(0)
 if(fresh)save={}
 // Migrate stale pre-V7 saved coordinates (keeps stage/photo/money 100% intact, guarantees ZERO spawning inside buildings!)
  const staleMap=save.mapVer!==9
 photo=save.photo||null;setPin(null);stage=save.stage||0;clock=userTime??save.clock??540
 const rawX=staleMap?LISE.doorX:(save.x??LISE.doorX)
 const rawZ=staleMap?(LISE.doorZ+1.2):(save.z??(LISE.doorZ+1.2))
 const [sx,sz]=safeSpot(rawX,rawZ,.55)
 p.set(sx,0,sz)
 rides.forEach((v,i)=>{
  const h=(!staleMap&&save.vehicles?.[i])?save.vehicles[i]:v.home
  const [vx,vz]=safeSpot(h[0],h[1],1.2)
  resetVehicle(v,[vx,vz,h[2]])
 })
 heliSys?.reset()
 heading=0;face=PI;pitch=.235;cut=fresh||save.stage?0:1;person.root.rotation.set(0,face,0);person.root.position.copy(p)
 sync();show('hud');sound(385,.18);if(fresh||staleMap)saveGame();$('toast').hidden=true
}

function nearest(){
 if(call.phase==='waiting'&&distance(call.car)<4.8)return call.car
 if(heli&&heli.root.visible&&!heli.destroyed&&Math.hypot(heli.root.position.x-p.x,heli.root.position.z-p.z)<6.4&&Math.abs(heli.alt-p.y)<4.5)return heli
 const pool=[...rides,...traffic,...parked]
 if(street.foot&&!street.cop.taken&&!street.cop.destroyed&&Math.abs(street.cop.door.rotation.y)<.1)pool.push(street.cop)
 return pool.filter(v=>v.root.visible&&!v.destroyed&&v!==call.car&&distance(v)<((v.ai||v.parked)&&!v.taken?4.5:3.8)).sort((a,b)=>distance(a)-distance(b))[0]
}
function sidePos(v,s){
 let q=v.root.position.clone(),w=v.isHeli?2.2:v.bike?.86:1.51
 return q.add(new V(Math.cos(v.yaw)*s*w,0,-Math.sin(v.yaw)*s*w)).setY(v.isHeli?v.alt:0)
}

function toggleRide(){
 if(heroSwitch||street.hidden||homeZone(p.x,p.z)||clubZone(p.x,p.z)||mall.active)return
 if(chapter.id===1&&chapter.step===2)return toast('Tarçın seni yürüyerek takip ediyor.')
 if(boarding||(!ride&&jump>.04))return
 const v=ride||nearest()
 if(!v)return toast('Bir araç, motosiklet veya helikoptere yaklaş.')
 if(ride&&v.isHeli&&v.alt-roofHeightAt(p.x,p.z)>2.4)return toast('Helikopterden inmek için önce alçal (Shift)!')
 if(ride&&v.passenger&&call.phase==='ride'){v.speed=0;call.drop=null;call.phase='arrived';toast('Yolculuk sonlandırıldı.')}
 if(ride&&!v.isHeli&&Math.abs(v.speed)>1.8)return toast('İnmek için önce yavaşla.')
 if(!ride&&v.passenger&&wallet.balance<fare(0))return toast('Yolculuk için bakiye yetersiz.')
 let side=v.passenger?-1:1,out=sidePos(v,side)
 if(!v.isHeli&&hits(out.x,out.z,.31)){side=-side;out=sidePos(v,side)}
 if(!v.isHeli&&hits(out.x,out.z,.31))return toast('Kapı kapalı alanda. Biraz ilerle.')
 if(!ride){
  if(!v.passenger)service.reset()
  if((v.ai||v.parked||v.police)&&!v.taken)ops.claim(v,p)
  if(v.passenger){lost(fare(0));call.phase='boarding'}
 }else{
  if(duo?.copilot)duo.state.copilot=false
  if(v.bike){v.wheelie=0;wheelieTime=0}
 }
 boarding={enter:!ride,time:0,start:p.clone(),out,side,face}
 ride=v;if(!v.isHeli)ride.speed=0;velocity.setScalar(0);walkSpeed=0;driveLook=0;sfx?.door(true)
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const turnTo=(a,b,t)=>a+wrap(b-a)*t

function transition(dt){
 let b=boarding,v=ride;b.time+=dt
 let f=clamp(b.time/(v.bike||v.isHeli?.68:1.05),0,1),k=b.enter?f:1-f
 let ease=T.MathUtils.smoothstep(k,.28,.94)
 seat=T.MathUtils.smoothstep(k,.38,.96)
 if(v.door)(b.side===1?v.door:v.otherDoor).rotation.y=-b.side*Math.sin(k*PI)*1.12
 p.copy(b.enter?b.start:b.out).lerp(b.out,T.MathUtils.smoothstep(k,0,.35)).lerp(v.root.position,ease)
 if(!v.isHeli)p.y=(v.bike?.22:.055)*Math.sin(ease*PI)
 face=turnTo(b.face,v.yaw,T.MathUtils.smoothstep(f,0,.62))
 if(f>=1){
  boarding=null
  if(!b.enter){if(v.passenger){if(call.drop)setPin(call.drop);service.reset()}ride=null;p.copy(b.out);seat=0;face=heading+PI}
  else{
   seat=1;face=v.yaw
   if(v.passenger)service.board()
   else if(v.isHeli)toast('Polatlı Helikopter • Boşluk: Yüksel • Shift: Alçal • WASD: Uç • Tab: Ateş')
   else if(v.bike)toast('Motosiklet • Shift: Ön Kaldır • N: Nitro • Tab: Araçta Ateş')
  }
  sfx?.door(false)
 }
}

function move(dx,dz,r,v){
 let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.22)),hitCar=null
 function blocked(x,z){
  hitCar=null
  if(inLake(x,z)||hits(x,z,r,carAirY>1.5?carAirY:0)||mallHit(x,z,r)||(v&&inside(x,z)))return true
  if(v){
   for(let s of [-1,1]){
    let h=s*(v.bike?.45:1.03)
    if(hits(x+Math.sin(v.yaw)*h,z+Math.cos(v.yaw)*h,r*.85,carAirY>1.5?carAirY:0))return true
   }
  }
  for(let car of [...rides,...traffic,...parked])if(car!==v&&car.root.visible){
   const a=car.root.position.x-x,b=car.root.position.z-z,c=Math.cos(car.yaw),s=Math.sin(car.yaw)
   if(Math.abs(a*c-b*s)<r+(car.bike?.24:.94)&&Math.abs(a*s+b*c)<r+(car.bike?.94:2.14)){hitCar=car;return true}
  }
  return false
 }
 // Runtime auto-unstuck guard: if player EVER ends up inside a building footprint, smoothly push to nearest clear spot!
 if(!v&&!inAnySafehouse(p.x,p.z)&&!clubZone(p.x,p.z)&&!mall.active&&hits(p.x,p.z,r)){
  const [ux,uz]=safeSpot(p.x,p.z,.55)
  p.x=ux;p.z=uz
 }
 for(let i=0;i<n;i++){
  let x=p.x+dx/n,z=p.z+dz/n
  if(!blocked(x,z)){p.x=x;p.z=z}
  else if(v){
   const imp=Math.abs(v.speed)
   daily.crash(v)
   if(imp>4)sfx?.crash(imp/10)
   if(imp>8.5){
    ops?.damageVehicle(v,(imp-7)*2.2,p,t)
    if(hitCar)ops?.damageVehicle(hitCar,(imp-6)*3.1,hitCar.root.position,t)
   }
   if(!v.isHeli&&imp>(v.bike?10:13.5)){
    ops?.damagePlayer(Math.round((imp-(v.bike?8:11.5))*4.2),v.bike?'Motosiklet kazası':'Şiddetli çarpışma')
   }
   v.speed*=-.13;break
  }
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
 boatStep(p,t,dt,-side,forward)
 if(rural.aboard){face=rural.boat.rotation.y;heading=turnTo(heading,face-PI,1-Math.exp(-dt*5));person.root.position.copy(p);person.root.position.y-=.21;person.root.rotation.set(0,face,0);person.update(dt,0,{bike:true,turn:0},1,0);return}
 service.tick(dt)
 street.copilot=!!(duo?.copilot&&ride)

 // Helicopter Flight Physics + Fatal Crash Explosion!
 if(heli?.destroyed&&heli.respawnT>0){
  heli.respawnT-=dt
  if(heli.respawnT<=0){heliSys?.reset();toast('Polatlı Helikopter piste indirildi.')}
 }
 const inHeli=!!(ride?.isHeli&&!boarding&&!heli?.destroyed)
 const heliUp=inHeli&&(held('Space')||held('KeyE')||touchState.heliUp)
 const heliDown=inHeli&&(held('ShiftLeft')||held('ShiftRight')||touchState.heliDown)
 const heliCopilotGoal=(inHeli&&duo?.copilot)?(pin||goal()||[MYD.x,MYD.z]):null
 if(!heli?.destroyed)heliSys?.step(dt,t,inHeli,forward,side,heliUp,heliDown,heliCopilotGoal,ambience.night)
 if(heli&&!heli.destroyed&&heli.hp<=0){
  heli.destroyed=true;heli.root.visible=false;heli.respawnT=14
  triggerExplosion(heli.root.position.x,heli.root.position.y+1.2,heli.root.position.z,2.3,sfx)
  if(ride===heli){
   ride=null;seat=0;boarding=null;ops?.clear();ops?.equip(-1);street.health=100;lost(10)
   p.set(LANDMARKS.sifa.doorX,0,LANDMARKS.sifa.doorZ);p.y=0;velocity.setScalar(0)
   toast('Helikopter düştü • Şifa Tıp’ta tedavi edildin (-10 ₺)')
  }
 }

 if(boarding)transition(dt)
 else if(inHeli){
  p.copy(heli.root.position);face=heli.yaw
 }else if(ride?.passenger){
  p.copy(ride.root.position);p.y=0;face=ride.yaw
  if(call.phase==='arrived')toggleRide()
 }else if(ride){
  let v=ride
  if(duo?.copilot){
   // Companion is driving the car along real Polatlı streets while player shoots out window!
   duo.driveCopilot(dt,v,p,goal())
   face=v.yaw
  }else{
   let s=v.speed,brake=held('Space')||touchState.brake,bike=v.bike
   const stats=daily.vehicle(v,dt);if(!stats.fuel)forward=0
   // Nitro / Turbo Boost (N key or mobile Nitro)
   const wantNitro=(held('KeyN')||touchState.nitro)&&forward>0&&v.nitro>5&&!brake
   if(wantNitro&&!v.boosting)sfx?.nitro()
   v.boosting=wantNitro
   v.nitro=clamp(v.nitro+(wantNitro?-dt*32:dt*(brake&&Math.abs(s)>6?18:7)),0,100)
   const nitroMult=wantNitro?1.38:1

   if(brake||!forward)s=Math.sign(s)*Math.max(0,Math.abs(s)-(brake?21+stats.brakes*4:3.3)*dt)
   else s+=forward*dt*(Math.sign(s)===-forward?15:(bike?10.5:8.1)*(1+stats.engine*.12)*nitroMult)
   const topSp=(bike?25:29)*(stats.flat?.48:1)*(1-stats.damage*.004+stats.engine*.08)*nitroMult
   v.speed=clamp(s,-7,topSp)
   v.braking=brake&&Math.abs(v.speed)>1.2
   v.turn=mix(v.turn,-side,1-Math.exp(-dt*8))
   v.yaw+=v.turn*(1+stats.tires*.08-ambience.rain*.14+(brake?.38:0))*clamp(v.speed/4,-1,1)*(bike?2.18:1.68)*dt/(1+Math.abs(v.speed)*.03)

   // Motorcycle Wheelie Physics (Hold Shift on motorcycle while moving forward!)
   if(bike){
    const wantWh=(held('ShiftLeft')||held('ShiftRight')||touchState.wheelie)&&v.speed>3.5&&!brake
    if(wantWh&&v.wheelie<.15)sfx?.wheeliePop()
    v.wheelie=mix(v.wheelie||0,wantWh?1:0,1-Math.exp(-dt*(wantWh?5.5:9.5)))
    if(v.wheelie>.45){
     wheelieTime+=dt
     npcEvent.stuntT=t;npcEvent.stuntX=p.x;npcEvent.stuntZ=p.z
    }else if(wheelieTime>1.1){
     const bonus=Math.min(65,Math.round(wheelieTime*14))
     wallet.balance+=bonus;daily.life.rep=Math.min(100,daily.life.rep+3);updateWallet();sfx?.stunt()
     showStunt('ÖN KALDIRMA '+wheelieTime.toFixed(1)+' sn  •  +'+bonus+' ₺')
     wheelieTime=0
    }else if(v.wheelie<.15)wheelieTime=0
   }

   // Drift tire smoke when handbraking or hard cornering at speed!
   driftSmokeT-=dt
   if((brake&&Math.abs(v.speed)>6)||(Math.abs(v.turn)>.65&&Math.abs(v.speed)>13)){
    if(driftSmokeT<=0){driftSmokeT=.06;spawnSmoke(p.x-Math.sin(v.yaw)*1.3,p.z-Math.cos(v.yaw)*1.3)}
   }

   let a=Math.sin(v.yaw),b=Math.cos(v.yaw)
   move(a*v.speed*dt,b*v.speed*dt,v.radius,v)

   // Urban Stunt Ramps & Air-Time Physics!
   rampCool=Math.max(0,rampCool-dt)
   const rm=stuntRampAt(p.x,p.z)
   if(rm&&carAirY<=rm.y+.25){
    carAirY=rm.y
    if(rm.frac>.78&&Math.abs(v.speed)>12&&rampCool<=0){
     carAirVy=clamp(Math.abs(v.speed)*.46,5.8,10.5);rampCool=2.2;stuntAir=0
     npcEvent.stuntT=t;npcEvent.stuntX=p.x;npcEvent.stuntZ=p.z
    }
   }else if(carAirY>0||carAirVy>0){
    carAirVy-=dt*14.5;carAirY=Math.max(0,carAirY+carAirVy*dt);stuntAir+=dt
    if(carAirY===0){
     carAirVy=0
     if(stuntAir>.85){
      const bonus=Math.round(25+stuntAir*18)
      wallet.balance+=bonus;daily.life.rep=Math.min(100,daily.life.rep+5);updateWallet();sfx?.stunt()
      showStunt('AKROBASİ ATLAMA • +'+bonus+' ₺')
     }
     stuntAir=0
    }
   }
   v.root.position.set(p.x,.033+carAirY,p.z);p.y=carAirY;face=v.yaw
   npcEvent.carX=p.x;npcEvent.carZ=p.z;npcEvent.carSp=Math.abs(v.speed)
  }
 }else{
  npcEvent.carSp=0;carAirY=0;carAirVy=0
  const stickMag=touchState.active?Math.hypot(touchState.x,touchState.y):0
  const sprinting=held('ShiftLeft')||held('ShiftRight')||stickMag>.68
  let maxSp=sprinting?(daily.tired?3:5.45):1.92
  let inputVec=new V(side,0,-forward),mag=Math.min(1,inputVec.length())
  let motion=mag>.001?inputVec.normalize().applyAxisAngle(new V(0,1,0),heading).multiplyScalar(maxSp*(touchState.active&&!kbFwd&&!kbSide?Math.max(.35,mag):1)):new V()
  velocity.lerp(motion,1-Math.exp(-dt*14))
  walkSpeed=velocity.length()
  if(walkSpeed>.12)face=turnTo(face,Math.atan2(velocity.x,velocity.z),1-Math.exp(-dt*15))
  move(velocity.x*dt,velocity.z*dt,.29)
  const baseFloor=p.y>6?roofHeightAt(p.x,p.z):0
  if(jump>0)prevVy=Math.min(prevVy,vy)
  vy-=dt*14;jump=Math.max(0,jump+vy*dt)
  if(!jump){
   if(prevVy<-10.5)ops?.damagePlayer(Math.round((-prevVy-9.2)*9.5),'Yüksekten düşme')
   vy=0;prevVy=0
  }
  if(baseFloor<1)p.y=0
  if(walkSpeed>1&&jump===0&&Math.floor(simTime*(maxSp>2?3.2:2))!==Math.floor((simTime-dt)*(maxSp>2?3.2:2)))sfx?.footstep(maxSp>2)
  if(!free&&!cityMode()&&stage===0&&dist(...goal())<4.8)next()
 }

 if(ride&&!duo?.copilot&&street.id<0&&driveLook<simTime)heading=turnTo(heading,ride.yaw-PI,1-Math.exp(-dt*4.2))
 if(ride&&!ride.passenger&&!ride.isHeli)animateVehicle(ride,dt)
 if(street.id>=0&&!ride)face=heading+PI
 person.root.position.set(p.x,p.y+jump+.028+mall.floor*5.12,p.z)
 person.root.rotation.set(ride?.isHeli?ride.body.rotation.x*seat:0,face,ride?ride.body.rotation.z*seat:0,'YXZ')
 // Player moves to passenger seat (passSlot=1) while companion drives in Copilot mode!
 person.update(dt,walkSpeed,ride,seat,Math.min(jump*3,1),duo?.copilot?1:0)
 sfx?.updateEngine(ride,seat,held('Space')||touchState.brake,dt)
 if(pin&&dist(...pin)<4.5){setPin(null);toast('İşaretlediğin yere geldin.')}
}

function follow(dt){
 cut=Math.max(0,cut-dt*1.2)
 const isHeli=!!ride?.isHeli
 const baseZoom=[4.25,5.55,7.0][prefs.camDist??1]||zoom
 const effZoom=Math.max(3.4,zoom+(baseZoom-5.55))
 const offset=isHeli?7.6:ride?(ride.bike?1.75:2.55):0
 let ads=street.zoom
 // Elevated cinematic GTA V over-the-shoulder / wide third-person vantage so street, shops & skyline are crystal clear!
 focus.set(p.x,p.y+(ride?1.32:1.54)+jump*.74+offset*.18+mall.floor*5.12,p.z)
 if(street.id>=0&&!ride){focus.x+=Math.cos(heading)*.5;focus.z-=Math.sin(heading)*.5;focus.y+=.12}

 // Camera view modes (K key): 0=Geniş Takip, 1=Yakın Aksiyon, 2=Kaput / Birinci Şahıs!
 let r=street.id>=0&&!ride?(3.45-2.0*ads):camMode===2?(ride?.6:.22):camMode===1?(effZoom*.72+offset*.7):(effZoom+offset+Math.abs(ride?.speed||0)*.055)
 let dir=new V(Math.sin(heading)*Math.cos(pitch),Math.sin(pitch),Math.cos(heading)*Math.cos(pitch))
 if(!isHeli){
  for(let i=.45;i<r;i+=.14){
   let q=focus.clone().addScaledVector(dir,i)
   if((inAnySafehouse(p.x,p.z)||clubZone(p.x,p.z))&&q.y>3.7||(mall.active&&(q.y>4.34+mall.floor*5.12||q.y<.3+mall.floor*5.12||mallHit(q.x,q.z,.08)))||hits(q.x,q.z,.15,q.y)||q.y<.24){r=Math.max(.39,i-.16);break}
  }
 }
 let pos=focus.clone().addScaledVector(dir,r)
 if(camMode===2&&ride&&!isHeli){
  pos.set(p.x+Math.sin(ride.yaw)*.45,p.y+(ride.bike?1.38:1.28),p.z+Math.cos(ride.yaw)*.45)
  focus.set(p.x+Math.sin(ride.yaw)*18,p.y+1.1,p.z+Math.cos(ride.yaw)*18)
 }

 if(heroSwitch){
  const sw=heroSwitch;sw.time+=dt
  const u=clamp(sw.time/sw.dur,0,1),ease=x=>x*x*x*(x*(x*6-15)+10),curLook=new V()
  if(sw.closeRange){
   const k=ease(u);camera.position.lerpVectors(sw.startCam,pos,k);camera.position.y+=6.5*Math.sin(k*PI)
   curLook.lerpVectors(sw.startLook,focus,k);camera.fov=57+5*Math.sin(k*PI)
   if(u>.5&&sw.beat<2){sw.beat=2;sfx?.switchBeat(2)}
  }else{
   const skyFrom=new V(sw.from.x,116,sw.from.z+24),skyTo=new V(sw.to.x,116,sw.to.z+24)
   const lookFrom=new V(sw.from.x,1.2,sw.from.z),lookTo=new V(sw.to.x,1.2,sw.to.z)
   if(u<.34){const k=ease(u/.34);camera.position.lerpVectors(sw.startCam,skyFrom,k);curLook.lerpVectors(sw.startLook,lookFrom,k);camera.fov=mix(sw.startFov,62,k)}
   else if(u<.66){if(sw.beat<1){sw.beat=1;sfx?.switchBeat(1);$('lens').animate([{background:'#ffffff24'},{background:'transparent'}],{duration:220})}const k=ease((u-.34)/.32);camera.position.lerpVectors(skyFrom,skyTo,k);camera.position.y+=20*Math.sin(k*PI);curLook.lerpVectors(lookFrom,lookTo,k);camera.fov=62+4*Math.sin(k*PI)}
   else{if(sw.beat<2){sw.beat=2;sfx?.switchBeat(2);$('lens').animate([{background:'#ffffff32'},{background:'transparent'}],{duration:280})}const k=ease((u-.66)/.34);camera.position.lerpVectors(skyTo,pos,k);curLook.lerpVectors(lookTo,focus,k);camera.fov=mix(62,57,k)}
  }
  camera.lookAt(curLook);camera.updateProjectionMatrix()
  if(u>=1){const idx=sw.heroIdx;cancelSwitch();toast((HERO_META[idx]?.[0]||'Havva')+'   /   '+(HERO_META[idx]?.[1]||''))}
  return
 }

 const drift=1-Math.exp(-dt*12)
 if(cut>0)camera.position.lerp(pos,drift*.48)
 else if(ride||boarding)camera.position.lerp(pos,drift)
 else camera.position.copy(pos)
 camera.lookAt(focus)
 if(street.id>=0)camera.rotation.set(-pitch+street.kick,heading,0,'YXZ')
 const boostFov=ride?.boosting?10:0
 const abFov=street.abilityTime>0&&street.abilityMode===0?-5:0
 camera.fov=mix(camera.fov,64-ads*(street.id===2?28:20)+Math.abs(ride?.speed||0)*.44+boostFov+abFov,drift);camera.updateProjectionMatrix()
}

// Live 3D 3-Hero Cinematic Main Menu in open sunlit Cumhuriyet Meydanı — lively breathing Havva, Mert & İkbal!
function intro(dt){
 marker.visible=false;person.setHero(0)
 const mx=MYD.x-2,mz=MYD.z+11.5
 const a=-.16+.09*Math.sin(t*.2)
 person.root.visible=true
 person.root.position.set(mx-1.15,.034,mz+.45);person.root.rotation.set(0,-.14,0)
 person.update(dt,0,null,0,0)
 person.updateHero(2,dt,true,[mx+.05,mz-.15],-.22,0,null,0,0,1)
 person.updateHero(1,dt,true,[mx+1.22,mz+.32],-.34,0,null,0,0,1)
 const heroCar=rides[0]
 if(heroCar){heroCar.root.position.set(mx+.35,.033,mz-2.75);heroCar.yaw=heroCar.root.rotation.y=-.76;heroCar.beams.visible=true}
 camera.position.set(mx-.65+Math.sin(a)*5.1,1.42+Math.sin(t*.38)*.04,mz+.65+Math.cos(a)*5.1)
 camera.fov=40;camera.updateProjectionMatrix();camera.lookAt(mx-.95,1.16,mz-.15)
}

let lastWeather='',lastSpeedHtml=''
function hud(){
 let g=mall.active?null:goal(),v=nearest()
 const wTxt=mall.active?'KARTALTEPE • '+(mall.floor?'1. KAT':'ZEMİN'):climates[ambience.kind].toLocaleUpperCase('tr')+(ambience.night>.5?'   •   GECE':'')
 if(wTxt!==lastWeather){lastWeather=wTxt;$('weatherText').textContent=wTxt}
 $('shortcuts').hidden=true
 $('clock').firstElementChild.style.display=ambience.night>.5?'none':''
 $('job').hidden=mall.active
 if(chapter.id===1&&chapter.step===1)g=atPup()<7?[movie.pup.root.position.x,movie.pup.root.position.z]:null
 marker.visible=!!g;if(g){marker.position.set(g[0],.082,g[1]);marker.material.opacity=.68+.23*Math.sin(t*3)}
 $('hour').textContent=String(Math.floor(clock/60)%24).padStart(2,'0')+':'+String(Math.floor(clock%60)).padStart(2,'0')

 const trip=call.car
 $('dispatch').hidden=!trip
 if(trip)$('dispatch').textContent=(trip.passenger?'UBER   /   '+call.name:call.name)+'   •   '+(call.phase==='ride'?Math.ceil(call.remaining)+' m':call.phase==='waiting'?'Geldi '+Math.ceil(p.distanceTo(call.curb))+' m':'Yolda')
 const beacon=$('pickup');beacon.hidden=!trip||!!ride||mall.active
 if(!beacon.hidden){
  let sc=call.curb.clone();sc.y=2.56;sc.project(camera);const back=sc.z>1||sc.z<-1
  beacon.style.left=clamp(back?(sc.x>0?0:100):50+50*sc.x,6,94)+'%'
  beacon.style.top=clamp(back?53:50-50*sc.y,24,68)+'%'
  beacon.textContent=(trip.passenger?'Uber':trip.name)+' · '+Math.round(p.distanceTo(call.curb))+' m'
 }

 let prompt=''
 const extra=daily.nearby(),dump=!ride?nearHideout(p):null
 if(street.hidden)prompt='<kbd>E</kbd> Saklanmadan çık'
 else if(!ride&&street.witness&&street.witness.npc.root.position.distanceTo(p)<4.5)prompt='<kbd>E</kbd> Tanığı durdur'
 else if(dump&&(street.heat||!extra))prompt='<kbd>E</kbd> Konteynere saklan'
 else if(!ride&&shoreAction(p))prompt='<kbd>E</kbd> '+(rural.aboard?'İskeleye dön':'Deniz motosikletine bin')
 else if(extra&&(!street.heat||street.search)&&(free||!goal()||dist(...goal())>3.8))prompt='<kbd>E</kbd> '+extra[0]
 else if(dump)prompt='<kbd>E</kbd> Konteynere saklan'
 else if(ride?.isHeli)prompt='<kbd>Boşluk</kbd> Yüksel &nbsp; <kbd>Shift</kbd> Alçal &nbsp; <kbd>Tab</kbd> Ateş'+(duo?.active?' &nbsp; <kbd>G</kbd> Pilot Devret':'')
 else if(ride?.passenger)prompt='<kbd>F</kbd> Yolculuğu bitir'
 else if(v&&v===trip&&!ride)prompt='<kbd>F</kbd> '+(v.passenger?'Uber’e bin':'Aracı teslim al')
 else if(!ride&&shopNear(p))prompt='<kbd>E</kbd> '+shopNear(p)[0]+' • Alışveriş'
 else if(!ride&&atLift(p))prompt='<kbd>E</kbd> Asansör / '+(mall.floor?'Zemin':'1. Kat')
 else if(!ride&&dist(LANDMARKS.poligon.doorX,LANDMARKS.poligon.doorZ)<4.2)prompt='<kbd>E</kbd> Poligona gir'
 else if(ride&&duo?.copilot)prompt='<kbd>G</kbd> Direksiyonu Al &nbsp; <kbd>Sol Tık</kbd> Camdan Ateş'
 else if(ride&&ride.bike&&Math.abs(ride.speed)>4)prompt='<kbd>Shift</kbd> Ön Kaldır &nbsp; <kbd>N</kbd> Nitro &nbsp; <kbd>Tab</kbd> Ateş'
 else if(ride&&Math.abs(ride.speed)<1.2)prompt='<kbd>F</kbd> İn &nbsp; <kbd>W</kbd> Gaz &nbsp; <kbd>V</kbd> Radyo'+(ride.police?' &nbsp; <kbd>Q</kbd> Siren':'')+(duo?.active?' &nbsp; <kbd>G</kbd> Şoför Devret':'')
 else if(chapter.id===1&&chapter.step===1&&atPup()<3.8)prompt='<kbd>E</kbd> Tarçın’ı çağır'
 else if(g&&(cityMode()||stage>0)&&dist(...g)<3.8&&!(cityMode()&&chapter.step===1))prompt='<kbd>E</kbd> '+task()[4]
 else if(v)prompt='<kbd>F</kbd> '+(v.isHeli?'Helikoptere bin (Uç!)':v.police?'Polis aracına bin':v.route&&!v.taken?'Aracı al':v.bike?'Motosiklete bin':'Otomobile bin')
 $('action').hidden=!prompt||!!boarding
 if($('action').innerHTML!==prompt)$('action').innerHTML=prompt

 // Dynamic AAA Speedometer / Wheelie Meter / Helicopter Altimeter / Nitro Gauge!
 $('speed').hidden=!ride
 if(ride){
  let spHtml=''
  if(ride.isHeli){
   const kts=Math.round(ride.speed*2.1),altM=Math.max(0,Math.round(ride.alt)),rpmPct=Math.round(ride.rpm*100)
   spHtml=kts+'<small>KTS</small><div id="bar"><i style="width:'+rpmPct+'%"></i></div><div class="spMeta"><span>ALT '+altM+'m</span><span>ROTOR '+rpmPct+'%</span></div>'+(duo?.copilot?'<div class="spMeta" style="color:#57f5dd">PİLOT: '+duo.partnerName().toUpperCase()+'</div>':'')
  }else{
   const kmh=Math.round(Math.abs(ride.speed)*3.6)
   const extraLine=ride.bike&&wheelieTime>.25?'<div class="spMeta" style="color:#ffd547">ÖN KALDIRMA • '+wheelieTime.toFixed(1)+' sn</div>':duo?.copilot?'<div class="spMeta" style="color:#57f5dd">ŞOFÖR: '+duo.partnerName().toUpperCase()+' • ATEŞ SERBEST</div>':ride.police?'<div class="spMeta" style="color:#62a8ff">SİREN [Q]: '+(ride.sirenOn?'AÇIK':'KAPALI')+'</div>':''
   spHtml=kmh+'<small>KM/H</small><div id="bar"><i style="width:'+Math.min(100,Math.abs(ride.speed)*3.6)+'%"></i></div><div class="spNitro"><i style="width:'+Math.round(ride.nitro??100)+'%"></i></div><div class="spMeta"><span>NITRO [N]</span><span>'+(ride.bike?'SHIFT: ÖN KALDIR':'V: RADYO')+'</span></div>'+extraLine
  }
  if(spHtml!==lastSpeedHtml){lastSpeedHtml=spHtml;$('speed').innerHTML=spHtml}
 }else lastSpeedHtml=''

 let target=$('target')
 target.hidden=!g||(dist(...g)<3.6&&(stage>0||cityMode())&&!ride)
 if(g&&!target.hidden){
  let [x,z]=g,obj=new V(x,1.32,z).project(camera),behind=obj.z>1||obj.z<-1
  target.style.left=clamp(behind?(obj.x>0?0:100):50+50*obj.x,4,96)+'%'
  target.style.top=clamp(behind?55:50-50*obj.y,22,81)+'%'
  target.lastElementChild.textContent=Math.ceil(dist(...g))+' m'
 }
 const duoB=$('duoBeacon');duoB.hidden=!duo?.arriving||mall.active
 if(!duoB.hidden){
  let sc=duo.car.root.position.clone();sc.y=2.45;sc.project(camera);const back=sc.z>1||sc.z<-1
  duoB.style.left=clamp(back?(sc.x>0?0:100):50+50*sc.x,8,92)+'%'
  duoB.style.top=clamp(back?46:50-50*sc.y,22,68)+'%'
  duoB.textContent=duo.partnerName()+' geliyor · '+Math.max(1,Math.round(p.distanceTo(duo.car.root.position)))+' m'
 }
 $('duoHint').hidden=mobile||cityMode()||!!ride||!!heroSwitch||!$('duoWheel').hidden||street.id>=0

 if(performance.now()>routeTick){
  routeTick=performance.now()+65
  mapDraw($('mini').getContext('2d'),p,heading,goal())
  const loc=streetAt(p.x,p.z),sh=activeSafehouse(p.x,p.z)
  const mainLabel=mall.active?'Kartaltepe AVM':clubZone(p.x,p.z)?'NEON 06 Kulüp':sh?sh.name:loc.street
  $('street').innerHTML=mainLabel+'<small>'+loc.district+' • Polatlı</small>'
  if($('hp'))$('hp').style.width=Math.round(street.health)+'%'
  if($('enBar'))$('enBar').style.width=Math.round(daily.life.energy)+'%'
  if($('abBar'))$('abBar').style.width=Math.round(street.abilityCharge)+'%'
 }
}

function drawMap(){
 let c=$('map');c.width=c.clientWidth*1.5;c.height=c.clientHeight*1.5
 mapDraw(c.getContext('2d'),p,heading,goal(),true)
 $('mapGps').textContent=gpsReadout(pin?pin[0]:p.x,pin?pin[1]:p.z)
}
function mapToggle(){
 if(mode==='hud'){initSound();sfx?.ui('open');mapView.panX=0;mapView.panZ=0;mapView.zoom=1.0;show('mapLayer');pickPoint(pin?closest(pin):-1)}
 else if(mode==='mapLayer'){sfx?.ui('back');resume()}
}

function recover(){
 if(ride?.passenger||boarding)return
 if(!ride){toast('Aracı yola almak için önce bin.');return}
 if(ride.isHeli){heliSys.reset(p.x,p.z,0,ride.yaw);p.y=0;toast('Helikopter yere alındı.');return}
 // Snap vehicle onto nearest real Polatlı OSM road node!
 let best=ROAD_NODES[0],bd=Infinity
 for(const nd of ROAD_NODES){const d=Math.hypot(nd[0]-p.x,nd[1]-p.z);if(d<bd){bd=d;best=nd}}
 resetVehicle(ride,[best[0],best[1],ride.yaw]);p.set(best[0],0,best[1]);toast('Araç en yakın Polatlı caddesine alındı.')
}

function onVehicleBlast(v,q,pos){
 if(v===ride){
  boarding=null;seat=0;ride=null;if(duo?.copilot)duo.state.copilot=false
  street.health=Math.max(0,street.health-65)
  const sp=sidePos(v,1);p.set(sp.x,0,sp.z)
 }else if(Math.hypot(pos.x-p.x,pos.z-p.z)<8.5){
  const d=Math.hypot(q.x-p.x,q.z-p.z)
  street.health=Math.max(0,street.health-Math.round((1-d/8.5)*58))
 }
 $('lens').animate([{boxShadow:'inset 0 0 140px #ff5a16cc'},{boxShadow:'inset 0 0 0 transparent'}],{duration:520})
 if(street.health<=0){
  ops?.clear();ops?.equip(-1);street.health=100;lost(10)
  p.set(LANDMARKS.sifa.doorX,0,LANDMARKS.sifa.doorZ);p.y=0;velocity.setScalar(0)
  toast('Patlamada yaralandın • Şifa Tıp (-10 ₺)')
 }
}

function controls(){
 daily=cityLife({wallet,p,modal,resume,toast,save:updateWallet,sound,read:()=>({ride,free,inMall:mall.active,clock}),time:m=>clock=(clock+m)%1440,go:(x,z,yaw)=>{ops.equip(-1);service.reset();velocity.setScalar(0);jump=vy=0;heading=yaw;face=yaw+PI;p.set(x,0,z);pitch=.12;cut=0;setPin(null)},person,ops,onSwitch:startSwitch,duo,radioCtrl,summonHeli})
 service=transport(toast,sound)
 phone=handset(p,wallet,requestCar,()=>{service.reset();sound(267)},resume,()=>{resume();mapToggle()},sound,daily,summonHeli,radioCtrl,duo)
 pauseUI=createPause({p,wallet,daily,duo,radioCtrl,stories,launchStory:launch,startSchool:()=>{movie.place(-1,0);start()},openRange:()=>ring(true),openMap:mapToggle,openPrefs:preferences,openHelp:help,mainMenu,resume,sound,uiSfx:k=>{initSound();sfx?.ui(k)},getHeading:()=>heading,getGoal:goal,getClock:()=>clock,setClock:m=>{userTime=clock=m},fullscreen})
 $('pResumeBtn').onclick=()=>{sfx?.ui('back');resume()}

 // Global AAA Console UI Button Hover & Click Sound Effects across ALL menus & overlays!
 let lastHoverBtn=null
 document.addEventListener('pointerover',e=>{
  const btn=e.target.closest('button')
  if(!btn||btn===lastHoverBtn||btn.disabled)return
  lastHoverBtn=btn
  if(mode!=='hud')sfx?.ui('hover')
 })
 document.addEventListener('pointerdown',e=>{
  initSound()
  const btn=e.target.closest('button')
  if(btn&&mode!=='hud'&&!btn.closest('#pMain')&&!btn.closest('#pTabs'))sfx?.ui('click')
 })

 for(let i=0;i<3;i++){
  $('duoCard'+i).onmouseenter=()=>setDuoPick(i)
  $('duoCard'+i).onclick=()=>{closeDuoWheel();if(daily.life.hero!==i)daily.switchHero(i)}
 }
 $('duoMeetBtn').onclick=()=>{const tgt=duoHold?.pick;if(duoHold)duoHold.acted=true;closeDuoWheel();duo.meetup(p,daily.life,tgt)}
 $('duoCheckBtn').onclick=()=>{const tgt=duoHold?.pick;if(duoHold)duoHold.acted=true;closeDuoWheel();duo.checkin(p,daily.life,tgt)}
 $('quitBtn').hidden=!native;$('quitBtn').onclick=()=>native?.postMessage('quit')
 navMenu=selectable($('startNav'),sound)
 $('freeBtn').onclick=freeRoam;$('setupBtn').onclick=preferences;$('travel').onclick=travel
 $('chaptersBtn').onclick=storyChoice;$('wheel').onclick=()=>{if(mode==='wheel'&&!mobile)select()}
 $('start').onclick=()=>start();$('helpBtn').onclick=help
 $('closeMap').onclick=mapToggle;$('unpin').onclick=()=>{setPin(null);pickPoint(-1)}

 // Interactive Satellite Map Pan, Zoom, View Mode & Category Filters!
 $('mapSatBtn').onclick=()=>{mapView.sat=!mapView.sat;$('mapSatBtn').classList.toggle('on',mapView.sat);$('mapSatBtn').textContent=mapView.sat?'UYDU':'VEKTÖR';drawMap()}
 $('mapZoomIn').onclick=()=>{mapView.zoom=clamp(mapView.zoom*1.28,.8,3.4);drawMap()}
 $('mapZoomOut').onclick=()=>{mapView.zoom=clamp(mapView.zoom/1.28,.8,3.4);drawMap()}
 $('mapCenterBtn').onclick=()=>{mapView.panX=p.x;mapView.panZ=p.z;mapView.zoom=1.35;drawMap()}
 $('mapFilters').onclick=e=>{
  const f=e.target.closest('button')?.dataset.f;if(!f)return
  mapView.filter=f;[...$('mapFilters').children].forEach(b=>b.classList.toggle('on',b.dataset.f===f))
  buildPoiList();drawMap()
 }
 let mapDrag=null
 $('map').onpointerdown=e=>{mapDrag={x:e.clientX,y:e.clientY,px:mapView.panX,pz:mapView.panZ,moved:false};$('map').setPointerCapture(e.pointerId)}
 $('map').onpointermove=e=>{
  if(!mapDrag)return
  const dx=e.clientX-mapDrag.x,dy=e.clientY-mapDrag.y
  if(Math.hypot(dx,dy)>5)mapDrag.moved=true
  if(mapDrag.moved){
   const r=$('map').getBoundingClientRect(),s=Math.max(r.width/(WORLD.maxX-WORLD.minX+20),r.height/(WORLD.maxZ-WORLD.minZ+20))*mapView.zoom
   mapView.panX=clamp(mapDrag.px-dx/s,WORLD.minX,WORLD.maxX)
   mapView.panZ=clamp(mapDrag.pz-dy/s,WORLD.minZ,WORLD.maxZ)
   drawMap()
  }
 }
 $('map').onpointerup=e=>{
  if(!mapDrag)return
  const wasClick=!mapDrag.moved;mapDrag=null
  if(wasClick){setPin(pointAt($('map'),e));pickPoint(closest(pin))}
 }
 $('map').onwheel=e=>{e.preventDefault();mapView.zoom=clamp(mapView.zoom*(e.deltaY<0?1.18:.84),.8,3.4);drawMap()}

 addEventListener('resize',()=>{resize();if(mode==='mapLayer')drawMap()})
 addEventListener('blur',()=>{keys.clear();if(mode==='wheel'||mode==='range')returnTown();if(mode==='hud')pause()})

 addEventListener('keydown',e=>{
  const k=e.code
  if(k==='Tab'&&['range','wheel','hud'].includes(mode))e.preventDefault()
  if(k==='F11'){e.preventDefault();if(!e.repeat)fullscreen();return}
  if(e.repeat)return
  if(mode==='pauseScreen'){
   if(k==='Escape'||k==='KeyP')resume()
   else if(k==='KeyQ')pauseUI.stepTab(-1)
   else if(k==='KeyE')pauseUI.stepTab(1)
   else if(k==='KeyM'){resume();mapToggle()}
   return
  }
  if(mode==='phone'){if(k==='Escape')phone.back();if(k==='KeyT')resume();return}
  if(mode==='prefs'){if(k==='Escape')$('prefsBack').click();return}
  if(mode==='menu'&&navMenu(k)){e.preventDefault();return}
  if(mode==='modal'&&navBox(k)){e.preventDefault();return}
  if(mode==='cinema'){if(k==='Space'||k==='Escape')movie.finish();return}
  if(mode==='focusGame'){keys.add(k);if(k==='Escape')leaveFocus(false);if(k==='KeyE'&&Math.abs(chapter.focus-.684)<.05)leaveFocus(true);return}
  if(rural.aboard&&!['KeyW','KeyS','KeyA','KeyD','KeyE','Escape','KeyP'].includes(k))return
  if(k==='KeyJ'&&(mode==='menu'||mode==='hud')){storyChoice();return}
  if(k==='Tab'&&(mode==='range'||mode==='hud')){ring();return}
  if(mode==='wheel'){if(k==='Escape')show(park.state.active?'range':'hud');const i=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'].indexOf(k);if(i>=0){choice=i;highlight(i,street.ammo)}return}
  if(mode==='range'){keys.add(k);if(k==='KeyR')park.load();if(k==='Escape')returnTown();return}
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
  // Quick weapon hotkeys 1-5 (including Bombs!) work BOTH on foot AND inside vehicles (Drive-By!)
  const wIdx=['Digit1','Digit2','Digit3','Digit4','Digit5'].indexOf(k)
  if(wIdx>=0&&!safe(p.x,p.z)){ops.equip(wIdx);toast(kit[wIdx].title+(ride?' (Araçta Ateş)':''));return}
  if(k==='Digit0'||k==='Digit6'||k==='KeyX'){ops.equip(-1);return}
  if(k==='KeyZ'){triggerAbility();return}
  if(k==='KeyK'){camMode=(camMode+1)%3;toast(['Takip Kamerası','Yakın Aksiyon Kamerası','Kaput / Birinci Şahıs'][camMode]);return}
  if(k==='KeyQ'&&ride?.police){ride.sirenOn=!ride.sirenOn;toast(ride.sirenOn?'Polis Sireni AÇIK • Trafik yol veriyor!':'Polis Sireni KAPALI');return}
  if(k==='KeyL'&&!boarding&&(!ride||(!ride.isHeli&&Math.abs(ride.speed)<1.2))){if(!street.heat)daily.hub();else if(street.search)daily.disguiseHub();else toast('Polis görüşündeyken kıyafet değiştiremezsin.')}
  if(k==='KeyB'&&!boarding&&!street.heat)daily.trunk(ride||nearest())
  if(k==='KeyV'&&ride)daily.radio()
  if(k==='KeyT')openPhone()
  if(k==='KeyF')toggleRide()
  if(k==='KeyE'&&!ride?.isHeli)interact()
  if(k==='KeyM')mapToggle()
  if(k==='KeyR'){if(street.id>=0){ops.load();sfx?.reload()}else recover()}
  // G inside a vehicle: If companion is onboard -> Toggle Copilot Auto-Driver (companion drives while YOU shoot!); else honk horn!
  if(k==='KeyG'&&ride){
   if(duo?.active&&duo.state.inCar===ride){
    const on=duo.toggleCopilot(ride,goal())
    if(on&&street.id<0&&!safe(p.x,p.z))ops.equip(1) // Auto-ready Uzi/SMG for thrilling passenger drive-by!
   }else sfx?.horn(ride.bike)
  }
  if(k==='KeyH')help()
  if(k==='Escape'||k==='KeyP')pause()
  if(k==='Space'&&!ride&&!jump){vy=5.4;sound(160,.12,.028)}
 })

 addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(e.code==='Tab'&&mode==='wheel')select()
  if((e.code==='KeyC'||e.code==='AltLeft')&&duoHold&&!duoHold.sticky){
   const {pick,acted}=duoHold;closeDuoWheel()
   if(!acted&&pick!==(daily.life.hero??0)&&!boarding&&!street.heat&&!ride&&!mall.active&&!inAnySafehouse(p.x,p.z)&&!clubZone(p.x,p.z))daily.switchHero(pick)
  }
 })

 addEventListener('mousedown',e=>{
  if(mobile)return
  if(mode==='hud'){
   // Left click inside vehicle auto-draws sidearm if unarmed & outside safe zone for instant drive-by!
   if(e.button===0&&ride&&street.id<0&&!safe(p.x,p.z)&&!boarding){ops.equip(0)}
   if(street.id>=0){
    if(e.button===2&&!document.pointerLockElement&&native)$('world').requestPointerLock?.()?.catch(()=>{})
    if(e.button===2)street.aim=true
    if(e.button===0)street.tap=street.shoot=true
   }
  }
  if(mode==='range'){if(e.button===2)park.state.aim=true;if(e.button===0)park.state.tap=park.state.shoot=true}
 })
 addEventListener('mouseup',e=>{if(e.button===2)street.aim=false;if(e.button===0)street.shoot=false;if(e.button===2)park.state.aim=false;if(e.button===0)park.state.shoot=false})
 $('world').onpointerdown=e=>{if(mode==='hud')$('world').setPointerCapture(e.pointerId)}
 addEventListener('mousemove',e=>{
  if(mode==='wheel'){
   let dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2
   if(Math.hypot(dx,dy)>36){let i=(Math.round(Math.atan2(dx,-dy)*3/PI)+6)%6;if(i!==choice){choice=i;highlight(i,street.ammo);sound(306,.052,.035)}}
  }
  if(mode==='range')park.look(e.movementX,e.movementY)
  if(mode==='hud'&&street.id>=0){let f=(street.aim?.002:.0046)*prefs.sensitivity;heading-=e.movementX*f;pitch=clamp(pitch+e.movementY*f,-.65,.61);driveLook=simTime+1.4}
  else if(mode==='hud'&&e.buttons){heading-=e.movementX*.006*prefs.sensitivity;pitch=clamp(pitch+e.movementY*.004*prefs.sensitivity,-.18,1.04);driveLook=simTime+1.5}
 })
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('wheel',e=>{if(mode==='hud')zoom=clamp(zoom+Math.sign(e.deltaY)*.5,2.4,9.5)})
}

function frame(dt){
 pad()
 const inClub=clubZone(p.x,p.z),nearClub=Math.hypot(p.x-LANDMARKS.kulup.x,p.z-LANDMARKS.kulup.z)<26
 const playerSiren=!!(ride?.police&&ride.sirenOn)
 if(mode==='hud')sfx?.updateAmbience(true,t,street.heat>0||playerSiren,ride?.speed||0,traffic,p,ambience,inClub,nearClub,dt)

 if(mode==='cinema'||mode==='focusGame'){
  t+=dt;updateCity(t,p,clock/60,dt);movie.update(dt,p);person.update(dt,0,null,0,0)
  if(mode==='cinema')movie.shot(dt);else movie.focus(dt,keys)
  return
 }
 if(mode==='range'){duo?.rangeStep(dt,park.targets,park.state,daily.life);park.frame(dt,keys);return}
 if(mode==='hud'||mode==='menu'){
  const slowMo=mode==='hud'&&(duoHold?.opened?.22:(street.abilityTime>0&&street.abilityMode===0)?.45:(stuntAir>.15?.68:1))
  const simDt=dt*slowMo
  t+=simDt;updateCity(t,p,clock/60,simDt,mode==='menu')
  crowd(p,t,simDt,clock,sfx,playerSiren)
  stepSmoke(simDt)
  stepVfx(simDt,[...rides,...traffic,...parked,...(street.cop?[street.cop]:[]),...(street.support?.cruisers||[])],heli,street.support)
  if(mode==='menu'){intro(simDt);climate(userTime??960,t,simDt,false)}
  else{
   simTime+=simDt;clock=(clock+simDt*[0,.65,2.15,9.8][prefs.clockSpeed])%1440
   daily.tick(simDt);updatePlayer(simDt);mallStep(p,t,simDt);sceneFrame(simDt);follow(dt);camera.updateMatrixWorld()
   radioCtrl?.tick(simDt,!!ride&&!ride.passenger,mode!=='hud')
   duo?.step(simDt,t,p,ride,face,!cityMode(),mall.active,inAnySafehouse(p.x,p.z),inClub,mall.floor,daily.life)
   street.duoPos=!cityMode()&&(duo?.active||duo?.arriving)?duo.state.pos:null
   ops.step(p,ride,t,simDt,heading,pitch,walkSpeed)
   extras.visible=!!daily.life.decor
   climate(clock,t,simDt,inAnySafehouse(p.x,p.z)||inClub||mall.active)
  }
  draw(p)
  if(mode==='hud'){if(street.heat&&call.car&&!ride)service.reset();hud()}
 }
}

function finishSplash(startTs){
 return new Promise(resolve=>{
  const el=$('splash')
  if(!el||el.hidden)return resolve()
  const elapsed=performance.now()-startTs
  const remain=Math.max(DEBUG?80:350,(DEBUG?160:1750)-elapsed)
  let done=false,t1,t2
  const finish=()=>{if(done)return;done=true;clearTimeout(t1);clearTimeout(t2);el.onclick=null;removeEventListener('keydown',skip);el.hidden=true;el.classList.remove('in','out');resolve()}
  const skip=e=>{if(['Space','Enter','Escape'].includes(e.code))finish()}
  el.onclick=finish;addEventListener('keydown',skip)
  t1=setTimeout(()=>{el.classList.remove('in');el.classList.add('out');t2=setTimeout(finish,DEBUG?100:680)},remain)
 })
}

function wastedPlayer(reason){
 if(ride){ride=null;seat=0;boarding=null;carAirY=carAirVy=0;sfx?.updateEngine(null,0,false,.016)}
 const hosp=LANDMARKS.sifa
 p.set(hosp.doorX,0,hosp.doorZ);p.y=0;velocity.setScalar(0);jump=vy=prevVy=0;heading=0;face=PI;cut=0
 person.root.position.set(p.x,.028,p.z);person.root.rotation.set(0,face,0)
 $('lens')?.animate([{background:'#b80f0acc',boxShadow:'inset 0 0 180px #ff1a0e'},{background:'transparent',boxShadow:'inset 0 0 0 transparent'}],{duration:1450})
 sound(76,.48,.14,'sawtooth',34)
 showStunt('💀 HASTANELİK OLDUN • '+(reason||'Acil servis (-25 ₺)'))
 toast('HASTANELİK OLDUN • Şifa Tıp Acil (-25 ₺)')
}

async function boot(){
 // Skip duplicate HTML splash on native iOS wrapper since LaunchScreen.storyboard already displays FEWARE STUDIOS!
 const isNativeApp=location.protocol==='havva:'||!!window.webkit?.messageHandlers
 const splashStart=performance.now()
 const sp=$('splash')
 if(sp){
  if(isNativeApp){sp.hidden=true}
  else{sp.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>sp.classList.add('in')))}
 }
 if($('load'))$('load').hidden=true
 await document.fonts.ready
 sfx=createAudio(()=>prefs)
 radioCtrl=createRadio({sfx,getPrefs:()=>prefs,toast})
 city();garage();heliSys=createHeli();heli=heliSys.heli;setHeliRef(heli);initRoute();quality(mobile?.72:[.7,1,1.25][prefs.quality])
 person=await character()
 await loadNpcModels(person.havva.idleClip,person.havva.hipY)
 initNpcPool()
 movie=director();chapter=movie.state;movie.place(-1,0);wheel();park=studio(person,sound,impactSound);ops=setupStreets(person,sound,impactSound,toast,lost,sfx,onVehicleBlast,wastedPlayer);setPoliceRef(street);street.sfx=sfx;street.heliRef=heli;street.onEquip=()=>{if(!ride){pitch=.026;cut=0}};duo=createDuo({person,sfx,toast,read:()=>({free,ride})});climate=weather();updateWallet();controls();p.set(MYD.x-2,0,MYD.z+11.5)
 $('startText').textContent=save.stage?'DEVAM ET':'OYUNA BAŞLA'
 // Pre-compile ALL gunfire, explosion, fire, police cruiser & NPC WebGL shaders before gameplay starts!
 ops.prewarm(()=>warmNpcShaders(()=>renderer.compile(scene,camera)))
 // Pre-render first Live 3D Main Menu frame behind fading FEWARE STUDIOS splash (ZERO black flash!)
 intro(.016);climate(userTime??960,0,.016,false);draw(p)
 await finishSplash(splashStart)
 show('menu')
 let last=performance.now()
 pad=touch(()=>mode==='hud'?(ride?(ride.isHeli?'heli':ride.bike?'bike':'ride'):street.id>=0?'armed':'walk'):mode,
  (x,y)=>{if(mode==='range')park.look(x,y);else{heading-=x*.006*prefs.sensitivity;pitch=clamp(pitch+y*.004*prefs.sensitivity,-.53,.95);driveLook=simTime+1.4}},
  (k,down)=>{let o=mode==='range'?park.state:street;if(k==='aim')o.aim=down;else{if(down&&mode==='hud'&&ride&&o.id<0&&!safe(p.x,p.z))ops.equip(0);o.shoot=down;if(down)o.tap=true}},
  i=>{choice=i;highlight(choice,street.ammo);select()})
 function loop(now){let dt=clamp((now-last)/1000,.0001,.065);last=now;frame(dt);requestAnimationFrame(loop)}
 if(DEBUG)window.test={rural,daily,duo,sfx,radioCtrl,touchState,heli,heliSys,SAFEHOUSES,LANDMARKS,get pin(){return pin},get heroSwitch(){return heroSwitch},openDuoWheel,closeDuoWheel,traffic,parked,service,call,street,ops,mall,wallet,prefs,ambience,movie,park,p,rides,person,keys,step(dt,n){for(let i=0;i<n;i++)updatePlayer(dt)},frame,teleport(x,z,yaw=0){cancelSwitch();p.set(x,0,z);heading=yaw;velocity.setScalar(0);cut=0},get status(){return {mode,stage,ride:ride?.name,seat,x:p.x,z:p.z,y:p.y,heading,face,speed:ride?.speed,hp:street.health}},setStage(n){stage=n;sync()}}
 requestAnimationFrame(loop)
}
boot().catch(e=>{$('load').textContent='Yükleme hatası • '+e.message;console.error(e)})
