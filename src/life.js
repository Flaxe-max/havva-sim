import {episode} from './set'
import {clubZone} from './club'
import {SAFEHOUSES,activeSafehouse,nearSafehouse,isOwned,ownHouse,safehouseIncome} from './safehouses'
import {spots} from './mall'
import {rides,setPlate} from './vehicles'
import {street} from './streets'
import {setPin} from './nav'
import {ambience} from './weather'
import {clamp,draw,camera,part,rounded,group} from './scene'
import {LANDMARKS} from './polatli-data'
import {HERO_HOMES} from './duo'
import {safeSpot} from './city'
import * as T from 'three'

const HERO_NAMES=['Havva','İkbal','Mert']
const HERO_PERKS=['İşlerden +10 ₺ • Z: Odaklanma (Slow-Mo)','+%35 süre • Z: Gölge (Gizlilik)','İllegal +%25 • Z: Sokak Öfkesi (2× Hasar)']
const GIZLI=LANDMARKS.gizli,KULUP=LANDMARKS.kulup

export function cityLife({wallet,p,modal,resume,toast,save,sound,read,time,person,go,ops,onSwitch,duo,radioCtrl,summonHeli}){
 const life=wallet.life??={food:90,energy:100,bank:0,rep:0,trust:0,bond:30,hero:0,second:false,room:true,homes:{home_zafer:true},gear:{},history:[],closet:['#ffffff'],album:[],fit:0}
 life.bond??=30
 life.hero??=(life.second?1:0)
 life.second=life.hero===1
 life.homes??={home_zafer:true}
 life.homes.home_zafer=true // Player ALWAYS owns their starter Zafer Safehouse!
 life.net??={nodes:{sanayi:false,carsi:false,otogar:false,garaj:false},vault:0,timer:45}
 // Migrate any older map-version saved hero positions so ZERO characters ever spawn inside new Polatlı V7 buildings!
 if(life.mapVer!==9||!Array.isArray(life.positions)||life.positions.length<3){
  life.mapVer=9
  life.positions=HERO_HOMES.map(a=>safeSpot(a[0],a[1],.65))
 }else{
  life.positions=life.positions.map((pos,i)=>safeSpot(pos?.[0]??HERO_HOMES[i][0],pos?.[1]??HERO_HOMES[i][1],.65))
 }

 const kit=group(person.bones.Spine2||person.root)
 part(kit,0,.02,-.179,.33,.37,.133,0x26364c)
 part(kit,0,-.041,-.25,.275,.166,.052,0xc17a39)
 for(let dir of [-1,1])part(kit,.14*dir,.083,0,.037,.045,.365,0x374455)
 const hair=group(person.bones.Head||person.root)
 rounded(hair,0,.176,-.154,.27,.223,.25,0x482927)
 const ink=part(person.bones.RightHand||person.root,0,.054,-.032,.035,.039,.016,0x131f2a)
 let attachedTo=person.heroIndex
 function syncAttach(){
  if(attachedTo===person.heroIndex)return
  attachedTo=person.heroIndex
  ;(person.bones.Spine2||person.root).add(kit)
  ;(person.bones.Head||person.root).add(hair)
  ;(person.bones.RightHand||person.root).add(ink)
 }
 function look(){
  syncAttach()
  kit.visible=!!life.bag
  hair.visible=!!life.bun&&person.heroIndex!==2
  ink.visible=!!life.ink
 }
 look()
 const outfitSig=()=>wallet.top+'|'+Number(!!life.bag)+'|'+Number(!!life.bun)+'|'+life.hero

 const netNodes=[
  ['sanayi','Sanayi Atölyesi',4,60,18,'Tamir/yakıt %50 indirim'],
  ['carsi','Çarşı Bağlantısı',8,80,24,'Tanık süresi +3 sn'],
  ['otogar','Otogar Sevkiyatı',10,100,30,'Ekip işleri %25 hızlı'],
  ['garaj','Doğu Gizli Garajı',-1,120,36,'Ücretsiz plaka + hızlı soğuma']
 ]
 const netCount=()=>netNodes.filter(([k])=>life.net.nodes[k]).length
 const netLevel=()=>1+netCount()
 const netIncome=()=>netNodes.reduce((s,[k,,,,inc])=>s+(life.net.nodes[k]?inc:0),0)+safehouseIncome(life)

 function crew(){
  const mult=life.net.nodes.otogar?.75:1
  const send=(member,seconds,pay)=>{
   if(life.pending)return finish('Önce ekip arkadaşının dönmesini bekle.')
   if(life.trust<5&&life.hero!==2)return finish('Önce bir iş bitir ve güven kazan.')
   life.pending={person:member,seconds:Math.round(seconds*mult),pay};finish(member+' işe başladı.')
  }
  menu('Ekip',life.pending?life.pending.person+'   /   '+Math.ceil(life.pending.seconds)+' sn':'Güven '+life.trust+'   •   Tamamlanan ekip işi '+(life.crewJobs||0),[
   ['Cem • Paket teslimi',()=>send('Cem',44,24)],
   ['Ece • Röportaj',()=>send('Ece',65,36)],
   ['İkbal • Baskı',()=>send('İkbal',32,15)],
   ['Mert • Yeraltı Sevkiyatı [İLLEGAL]',()=>send('Mert',48,45)]
  ])
 }

 const $=id=>document.getElementById(id)
 let elapsed=0,countdown=80,ring=0,event=null,active=null,stage=0,left=0,car=null,snap=null
 const cap=x=>clamp(x,0,100)
 const dist=i=>i===-1?Math.hypot(p.x-GIZLI.doorX,p.z-GIZLI.doorZ):Math.hypot(p.x-spots[i][1],p.z-spots[i][2])
 const spotCoord=i=>i===-1?[GIZLI.doorX,GIZLI.doorZ]:spots[i].slice(1,3)
 const spotName=i=>i===-1?'Doğu Gizli Garajı':spots[i][0]

 function stats(v){
  const id=rides.indexOf(v)
  const a=(id<0?v:life.gear)[id<0?'service':id]??={fuel:100,dirt:0,damage:0,engine:0,brakes:0,tires:0,suspension:0}
  if(a.plate&&v.plate!==a.plate&&!v.isHeli)setPlate(v,a.plate,!!a.plateHidden)
  return a
 }
 street.outfitNow=outfitSig
 street.plateInfo=v=>({hidden:!!stats(v).plateHidden})
 street.witnessBonus=()=>(life.net.nodes.carsi?3:0)+(life.hero===2?3:0)
 street.heatDecay=()=>(life.net.nodes.garaj?1.35:1)*(life.hero===2?1.35:1)

 function finish(msg){save();resume();toast(msg);sound(660,.14,.045)}
 function buy(price,fn,msg){
  if(wallet.balance<price)return finish('Bakiye yetersiz.')
  wallet.balance-=price;fn();finish(msg)
 }
 const close=['Geri dön',resume]
 function menu(title,body,rows){modal('POLATLI   /   '+wallet.balance+' ₺',title,'<p>'+body+'</p>',[...rows,close])}
 function pin(i){setPin(spotCoord(i));resume();toast('Rota   /   '+spotName(i))}
 const reel=episode({life,wallet,read,menu,finish,resume,toast,sound,dist,save})
 function eat(){life.food=100;life.energy=cap(life.energy+15);street.health=Math.min(100,street.health+25)}
 function remember(){if(!life.closet.includes(wallet.top))life.closet.push(wallet.top)}

 function clothes(c){
  wallet.top=c;remember();look()
  const dropped=ops?.disguise(outfitSig())
  finish(dropped?'Kıyafet değişti • Aranma düştü!':'Kıyafet değişti.')
 }
 function disguiseHub(){
  menu('Hızlı Kılık Değiştirme','Polis görüşü dışındayken kıyafet veya aksesuar değiştirerek aranmayı düşür.',[
   ...life.closet.map(c=>[({'#ffffff':'Pudra kazak','#da6047':'Mercan kazak','#304565':'Gece mavisi kazak','#739556':'Fıstık yeşili kazak'})[c]||c,()=>clothes(c)]),
   ['Çanta tak / çıkar',()=>{life.bag=!life.bag;look();ops?.disguise(outfitSig());finish('Görünüm değişti.')}],
   ['Topuz ekle / kaldır',()=>{life.bun=!life.bun;look();ops?.disguise(outfitSig());finish('Saç değişti.')}]
  ])
 }

 function switchHero(target){
  if(reel.running()||read().inMall||active!==null||read().ride||street.heat||activeSafehouse(p.x,p.z)||clubZone(p.x,p.z))return finish('Karakteri yaya olarak ve takip dışındayken değiştir.')
  if(!Array.isArray(life.positions)||life.positions.length<3)life.positions=HERO_HOMES.map(a=>[...a])
  const nextIdx=typeof target==='number'?clamp(Math.round(target),0,2):typeof target==='boolean'?(target?1:0):((life.hero+1)%3)
  if(nextIdx===life.hero)return
  const from=[p.x,p.z]
  life.positions[life.hero]=from
  if(duo?.active&&duo.state.targetHero===nextIdx)life.positions[nextIdx]=[duo.state.pos.x,duo.state.pos.z]
  else if(duo?.active&&duo.state.squad.includes(nextIdx))life.positions[nextIdx]=[duo.state.pos2.x,duo.state.pos2.z]
  life.hero=nextIdx;life.second=life.hero===1
  const to=life.positions[life.hero]||HERO_HOMES[life.hero]
  if(onSwitch){save();resume();onSwitch(from,to,life.hero)}
  else{go(...to,0);finish(HERO_NAMES[life.hero]+'   /   '+HERO_PERKS[life.hero])}
 }

 // Buy or Travel to any of the 4 Enterable Polatlı Safehouses (callable from Phone Emlak 06 OR Pause Menu!)
 function buySafehouse(id){
  const h=SAFEHOUSES.find(x=>x.id===id)
  if(!h)return false
  if(isOwned(life,id))return true
  if(wallet.balance<h.price){toast('Yetersiz bakiye! Gereken: '+h.price+' ₺');return false}
  wallet.balance-=h.price
  ownHouse(life,id)
  life.rep=cap(life.rep+8)
  life.history.unshift('Emlak 06 • '+h.name+' satın alındı')
  save();sound(780,.22,.07,'sine',1160)
  toast('Tebrikler! '+h.name+' ('+h.district+') artık senin!')
  return true
 }

 function travelSafehouse(id){
  const h=SAFEHOUSES.find(x=>x.id===id)
  if(!h||!isOwned(life,id))return false
  if(read().ride||street.heat){setPin([h.x,h.z-h.d/2-2.2]);resume();toast('GPS Rotası: '+h.name);return true}
  go(h.x,h.z-h.d/2-2.4,Math.PI)
  resume();toast(h.name+' • '+h.district)
  return true
 }

 function safehouseMenu(info){
  const {house:h,inside}=info
  if(read().ride)return toast('Önce araçtan in.')
  if(!isOwned(life,h.id)){
   return menu(h.name+' • '+h.district,h.desc+'<br><small style="color:#6ef5d8">'+h.perks+'</small>',[
    ['Evi Satın Al   •   '+h.price+' ₺',()=>{if(buySafehouse(h.id))resume()}],
    ['Telefondan Emlak 06’yı aç (T)',resume]
   ])
  }
  const rows=[
   [inside?'Dışarı çık ('+h.district+')':'Eve gir (İç Mekân)',()=>{
    if(inside)go(h.x,h.z-h.d/2-2.6,0)
    else go(h.x,h.z-h.d/2+2.0,Math.PI)
    resume();sound(320,.16,.05,'triangle',460)
   }],
   ['8 Saat Uyu • Tam Can & Kayıt',()=>{time(480);life.energy=100;street.health=100;life.food=cap(life.food-10);finish('Dinlendin • Can & Enerji %100')}],
   ['Silah & Cephane Dolabı (Tam Doldur)',()=>{street.ammo=[12,24,6];street.health=100;finish('Tüm silah cephaneleri ve can yenilendi!')}],
   ['Gardırop & Kıyafet Değiştir',()=>menu('Gardırop','Satın aldığın renkler',life.closet.map(c=>[({'#ffffff':'Pudra','#da6047':'Mercan','#304565':'Gece mavisi','#739556':'Fıstık yeşili'})[c]||c,()=>clothes(c)]))]
  ]
  if(h.id==='home_sanayi'){
   rows.push(['Sanayi • Mert İllegal İşler',()=>start(5)])
  }
  if(h.helipad&&summonHeli){
   rows.push(['Çatı Helikopter Pistine Çık (Helikopter)',()=>{
    summonHeli(h.x,h.z,11.35)
    go(h.x-5.5,h.z-3,0)
    p.y=11.35
    resume();toast('Penthouse Çatı Pisti • Helikopter hazır!')
   }])
  }
  const otherOwned=SAFEHOUSES.filter(o=>o.id!==h.id&&isOwned(life,o.id))
  for(const o of otherOwned){
   rows.push(['Hızlı Geçiş → '+o.name,()=>travelSafehouse(o.id)])
  }
  menu(h.name+' • SAFEHOUSE',h.district+'   •   '+h.perks,rows)
 }

 function swapPlate(v){
  if(!v||v.passenger||v.isHeli)return finish('Önce bir kara aracıyla gel.')
  const a=stats(v),old=v.plate,cost=(life.net.nodes.garaj||life.hero===2||isOwned(life,'home_sanayi'))?0:12
  buy(cost,()=>{
   const next='06 PLT '+String(100+Math.floor(Math.random()*899))
   a.plate=next;a.plateHidden=false;setPlate(v,next,false);ops?.clearPlate(old)
  },'Yeni plaka: '+(a.plate||v.plate)+' • Arama kaydı temizlendi')
 }
 function togglePlate(v){
  if(!v||v.passenger||v.isHeli)return finish('Önce bir kara aracıyla gel.')
  const a=stats(v);a.plateHidden=!a.plateHidden;setPlate(v,a.plate||v.plate,a.plateHidden)
  finish(a.plateHidden?'Plaka kapatıldı • Uzaktan tarama engellendi.':'Plaka yeniden açıldı.')
 }

 function networkMenu(){
  const lvl=netLevel(),inc=netIncome(),rows=[]
  if(life.net.vault>0)rows.push(['Biriken geliri topla   •   +'+life.net.vault+' ₺',()=>{const v=life.net.vault;life.net.vault=0;wallet.balance+=v;life.rep=cap(life.rep+2);finish('Ağ & Emlak geliri alındı   •   +'+v+' ₺')}])
  for(const [key,title,spotIdx,cost,cut,perk] of netNodes){
   if(life.net.nodes[key])rows.push(['✓ '+title+'  •  +'+cut+' ₺  ('+perk+')',()=>pin(spotIdx)])
   else rows.push(['Ağı genişlet: '+title+'  •  '+cost+' ₺  ('+perk+')',()=>buy(cost,()=>{
    life.net.nodes[key]=true;life.rep=cap(life.rep+6);life.trust=cap(life.trust+3);life.history.unshift('Polatlı Ağı • '+title+' kuruldu')
   },title+' ağa eklendi! • Seviye '+netLevel())])
  }
  menu('Polatlı Ağı   •   Sv. '+lvl,'Bölge '+netCount()+'/4   •   Emlak + Ağ geliri +'+inc+' ₺   •   Kasa '+life.net.vault+' ₺',rows)
 }

 function clubMenu(){
  if(read().ride)return toast('Önce araçtan in.')
  const hour=read().clock?read().clock/60:12,nightTime=hour>=20||hour<5
  menu('NEON 06   /   Gece Kulübü',clubZone(p.x,p.z)?(nightTime?'Gece sahnesi açık • Canlı DJ ve bar':'Gündüz lounge • Bar ve ağ masası açık'):'Polatlı’nın neon ışıklı gece kulübü ve arka oda ağı.',[
   [clubZone(p.x,p.z)?'Dışarı çık':'Kulübe gir',()=>{if(clubZone(p.x,p.z))go(KULUP.doorX,KULUP.doorZ,0);else go(KULUP.x,KULUP.z+2.2,Math.PI);resume();sound(320,.2,.06,'triangle',480)}],
   ['Bar • Enerji içeceği   /   10 ₺',()=>{const ok=wallet.balance>=10;buy(10,()=>{life.energy=cap(life.energy+35);life.food=cap(life.food+10)},'Enerji tazelendi.');if(ok)duo?.activity('club',life)}],
   ['Bar • Özel kokteyl   /   14 ₺',()=>{const ok=wallet.balance>=14;buy(14,()=>{life.energy=cap(life.energy+25);life.rep=cap(life.rep+2);life.trust=cap(life.trust+2)},'Keyifli mola • İtibar +2');if(ok)duo?.activity('club',life)}],
   [nightTime?'DJ sahnesine katıl   •   +25 ₺':'Müzik ve dans (30 dk)',()=>{
    time(30);life.rep=cap(life.rep+3);life.trust=cap(life.trust+2);life.energy=cap(life.energy-8)
    if(nightTime)wallet.balance+=25
    sound(440,.18,.06,'sawtooth',660);finish(nightTime?'Harika gece seti! • +25 ₺':'Müzikle kafa dağıttın • İtibar +3');duo?.activity('club',life)
   }],
   ['Arka Oda • Polatlı Ağı (Sv. '+netLevel()+')',networkMenu]
  ])
 }

 function witnessMenu(){
  if(!street.witness)return resume()
  menu('Tanık İhbarı','Tanık 155’i aramak üzere ('+Math.ceil(street.witness.timer)+' sn). Ne yapacaksın?',[
   ['Sakinleştir ve ikna et   •   Güven +1',()=>{ops?.resolveWitness('calm');life.trust=cap(life.trust+1);save();resume()}],
   ['Korkut ve sustur   •   İtibar +2 / Güven -1',()=>{ops?.resolveWitness('scare');life.rep=cap(life.rep+2);life.trust=cap(life.trust-1);save();resume()}]
  ])
 }

 function service(v){
  if(!v||v.passenger||v.isHeli)return menu('Son Durak • Opet','Kara aracınla servis alanına gir ve dur.',[['Garajdan araç çağırmak için T',resume]])
  const a=stats(v),disc=life.net.nodes.sanayi?.5:1,plateFee=(life.net.nodes.garaj||life.hero===2||isOwned(life,'home_sanayi'))?0:12
  menu('Son Durak • Opet','Plaka: '+(a.plateHidden?'GİZLİ':v.plate)+'   •   Depo %'+Math.ceil(a.fuel)+'   •   Hasar %'+Math.floor(a.damage),[
   ['Depoyu doldur   /   '+Math.round(15*disc)+' ₺',()=>buy(Math.round(15*disc),()=>a.fuel=100,'Depo dolu.')],
   ['Onarım ve lastik   /   '+Math.round(20*disc)+' ₺',()=>buy(Math.round(20*disc),()=>{a.damage=0;a.flat=false},'Araç onarıldı.')],
   ['Yıkama   /   4 ₺',()=>buy(4,()=>a.dirt=0,'Araç yıkandı.')],
   ['Plaka değiştir   /   '+(plateFee?plateFee+' ₺':'Ücretsiz'),()=>swapPlate(v)],
   [a.plateHidden?'Plakayı aç':'Plakayı kapat / gizle',()=>togglePlate(v)],
   ['Performans',()=>menu('Atölye','Her parçanın üç yükseltme seviyesi var.',Object.entries({engine:'Motor',brakes:'Fren',tires:'Lastik',suspension:'Süspansiyon'}).map(([k,n])=>[n+'   '+a[k]+'/3   •   30 ₺',()=>a[k]>=3?finish('En üst seviyede.'):buy(30,()=>a[k]++,n+' yükseltildi.')]))],
   ['Jant ve cam',()=>menu('Görünüm','Parça başına 10 ₺',[
    ['Bronz jant',()=>buy(10,()=>a.rim='#d79a52','Bronz jant takıldı.')],['Gümüş jant',()=>buy(10,()=>a.rim='#c5cbd0','Gümüş jant takıldı.')],
    ...v.bike?[]:[['Koyu cam',()=>buy(10,()=>a.shade=.95,'Film uygulandı.')],['Açık cam',()=>buy(10,()=>a.shade=.37,'Film söküldü.')]]
   ])],
   ['Gövde rengi',()=>menu('Boya','15 ₺',Object.entries({'#28485c':'Petrol mavisi','#a12b2d':'Vişne','#ecba51':'Bal sarısı','#242735':'Gece'}).map(([c,n])=>[n,()=>buy(15,()=>{a.color=c;if(v===rides[0])wallet.paint=c},'Yeni boya uygulandı.')]))]
  ])
 }

 function vehicle(v,dt){
  if(v.isHeli)return {fuel:100,dirt:0,damage:0,engine:2,brakes:2,tires:2,suspension:2}
  const a=stats(v),d=Math.abs(v.speed)*dt
  a.fuel=cap(a.fuel-d*.031);a.dirt=cap(a.dirt+d*(.022+ambience.rain*.04))
  if(!v.finish){v.finish=[];v.body.traverse(o=>{if(o.material?.isMeshPhysicalMaterial&&!o.material.transparent&&!v.finish.some(f=>f[0]===o.material))v.finish.push([o.material,o.material.color.clone()])})}
  const dirty=Math.floor(a.dirt/5)
  if(v.dirty!==dirty||v.tint!==a.color){
   for(const [m,base] of v.finish){m.color.copy(base);if(a.color)m.color.set(a.color);m.color.lerp(new T.Color(0x71614d),dirty*.032);m.roughness=.32+dirty*.022}
   v.dirty=dirty;v.tint=a.color
  }
  style(v,a)
  if(v.wheels[0])v.wheels[0].parent.scale.y=a.flat?.65:1
  if(a.flat)v.body.rotation.z+=.005
  return a
 }
 function crash(v){
  if(v.isHeli||Math.abs(v.speed)<5)return
  const a=stats(v);a.damage=cap(a.damage+Math.abs(v.speed)*.89/(1+.3*a.suspension))
  if(a.damage>=60&&!a.flat){a.flat=true;toast('Lastik hasarlı   •   Son Durak’a uğra.')}
 }

 const jobs=[
  ['Sabah baskısı','İkbal',[[1,'Gazeteleri al'],[5,'Gara teslim et'],[8,'Baskı ücretini al']],65,0,'legal'],
  ['Son minibüs','Cem',[[10,'Aracı teslim al'],[6,'Parkın yanından geç'],[0,'Aracı teslim et']],95,125,'legal'],
  ['Bir kare Polatlı','İkbal',[[11,'Anıtı fotoğrafla'],[5,'Garı fotoğrafla'],[9,'Fotoğrafları göster']],80,0,'legal'],
  ['Gece turu','Ece',[[12,'Başlangıç çizgisi'],[10,'Otogar'],[0,'Kartaltepe'],[12,'Finiş']],115,100,'legal'],
  ['Kayıp kayıt','Ece',[[7,'Tanıkla konuş'],[5,'Kayıtları incele'],[9,'Haberi yayımla']],90,0,'legal'],
  ['Kaçak Sevkiyat','Mert • İllegal',[[-1,'Kargoyu gizli garajdan al'],[4,'Sanayi deposuna indir']],140,110,'illegal'],
  ['Çarşı Kasa İşi','Mert • İllegal',[[8,'Çarşı kasasını patlat'],[-1,'Polisten kaçıp ganimeti bırak']],220,0,'illegal'],
  ['Lüks Oto Çekimi','Mert • İllegal',[[0,'Hedef aracı al'],[4,'Sanayi parçalama noktasına getir']],175,120,'illegal'],
  ['Polatlı Büyük Baskın','Havva + İkbal + Mert',[[16,'NEON 06’da üçlü ekibi topla'],[14,'Polatlı Banka kasasına gir'],[-1,'Üçlü kaçış: Gizli garaja ulaş']],400,0,'trio']
 ]
 function route(){let [i]=jobs[active][2][stage];setPin(spotCoord(i));resume();toast('Sıradaki durak   /   '+spotName(i))}
 function end(ok){
  const [title,who,,base,,kind]=jobs[active]
  const bonus=kind==='illegal'||kind==='trio'?(life.hero===2?Math.round(base*.25):0):(life.hero===0?10:0)
  const prize=ok?base+bonus:0
  wallet.balance+=prize;life.rep=cap(life.rep+(ok?(kind==='trio'?18:10):-2));life.trust=cap(life.trust+(ok?5:-2))
  life.history.unshift(title+' • '+(ok?'Tamamlandı':'Yarım kaldı'));life.history.length=Math.min(life.history.length,10)
  if(ok)life.done=(life.done||0)|(1<<active)
  if(ok&&kind==='trio'){duo?.activity('heist',life);life.ending='Havva, İkbal ve Mert Polatlı’nın en büyük işini bitirdi!'}
  active=null;car=null;left=0;setPin(null)
  finish(ok?who+'   /   +'+prize+' ₺   •   İtibar arttı':'Süre doldu. Güven azaldı.')
 }
 function start(i){
  if(reel.running())return finish('Önce çekimi tamamla.')
  if(read().ride?.passenger)return finish('Yolculuğu tamamla.')
  if(active!==null)return finish('Önce mevcut işi tamamla veya bırak.')
  active=i;stage=0;left=0;car=null;route()
 }
 function board(){
  if(reel.running())return reel.open()
  if(active!==null)return menu(jobs[active][0],jobs[active][2][stage][1],[['Rotayı yenile',route],['İşi bırak',()=>end(false)]])
  const rows=jobs.map(([title,who,,,seconds,kind],i)=>{
   const badge=kind==='illegal'?'[İLLEGAL] ':kind==='trio'?'[ÜÇLÜ] ':''
   return [(life.done&(1<<i)?'✓ ':'')+badge+title+'   /   '+who+(seconds?' • '+seconds+' sn':''),()=>start(i)]
  })
  rows.push(['Son Çekim   /   Film seti',reel.open])
  menu('Görev & İş Panosu','Havva, İkbal, Mert (İllegal) ve Üçlü Ortak Görevler • Durakta E kullan.',rows)
 }
 function photo(done){
  const old=person.root.visible;person.root.visible=false;draw(p)
  const c=document.createElement('canvas');c.width=720;c.height=405;c.getContext('2d').drawImage($('world'),0,0,720,405)
  person.root.visible=old;snap=c.toDataURL('image/jpeg',.77)
  menu('Vizör','<img class="print" src="'+snap+'">',[['Albümüme ekle',()=>{life.album.unshift(snap);life.album.length=Math.min(3,life.album.length);save();if(done)done();else finish('Albüm güncellendi.')}]])
 }
 function task(){
  const v=read().ride
  const next=()=>{if(++stage===jobs[active][2].length)end(true);else route()}
  if(active===3&&!stage&&v&&stats(v).fuel<30)return toast('Start için en az %30 yakıt gerekli.')
  if(active===1||active===3){if(!v||v.passenger||car&&car!==v)return toast('Tüm duraklara aynı araçla git.');if(!stage){car=v;left=jobs[active][4]*(life.hero===1?1.35:1)}}
  if(active===2&&stage<2)return photo(next)
  if(active===4&&stage===2)return menu('Son karar','Ece’nin kaynağını açıklayacak mısın?',[['İsmi gizle',()=>{life.published=false;life.trust+=5;next()}],['İzinli röportajı yayımla',()=>{life.published=true;life.rep+=5;next()}]])
  if(active===5&&stage===0){left=jobs[5][4]*(life.hero===1?1.35:1);street.heat=Math.max(street.heat,16);street.wantedModel=v?.name||'Otomobil';street.apbTime=90;toast('Kargo yüklendi! Polis peşinde — Sanayi’ye kaç!')}
  if(active===6&&stage===0){return menu('Çarşı Kasası','Alarm devrede! Kasayı nasıl açacaksın?',[['Sessiz kilit kır (Mert tarzı)',()=>{street.heat=Math.max(street.heat,18);sound(720,.2,.07,'triangle',940);next()}],['Patlayıcı ile aç (+40 ₺ ganimet, 3 yıldız)',()=>{wallet.balance+=40;street.heat=27;sound(90,.35,.15,'sawtooth',28);next()}]])}
  if(active===7&&stage===0){if(!v||v.passenger)return toast('Hedef aracı almak için bir araca binip gel.');left=jobs[7][4]*(life.hero===1?1.35:1);ops?.triggerWitness(p,'Oto hırsızlığı');street.heat=Math.max(street.heat,19)}
  if(active===8&&stage===0){duo?.assembleTrio(p);return menu('Polatlı Büyük Baskın','Havva, İkbal ve Mert toplandı! Yaklaşımını seç:',[['Sessiz Plan (Havva oyalar, Mert kasayı açar)',()=>{life.trust=cap(life.trust+4);next()}],['Aksiyon Baskını (Üçlü çatışma & hızlı kaçış)',()=>{street.heat=22;life.rep=cap(life.rep+5);next()}]])}
  if(active===8&&stage===1){street.heat=Math.max(street.heat,26);toast('Kasa açıldı! Üçlü ekip kaçışa geçiyor — Doğu Gizli Garajına sür!')}
  next()
 }

 function secretGarage(){
  const v=read().ride,rows=[]
  if(v&&!v.passenger&&!v.isHeli){
   rows.push(['Aracı gizli garaja kaydet',()=>{life.garage={name:v.name,bike:v.bike,data:{...stats(v)}};finish('Araç kaydı saklandı.')}])
   rows.push(['Plaka değiştir   /   '+((life.net.nodes.garaj||life.hero===2||isOwned(life,'home_sanayi'))?'Ücretsiz':'12 ₺'),()=>swapPlate(v)])
   rows.push([stats(v).plateHidden?'Plakayı aç':'Plakayı kapat / gizle',()=>togglePlate(v)])
  }else if(life.garage){
   rows.push(['Kayıtlı aracı çıkar ('+life.garage.name+')',()=>{const c=rides.find(o=>o.bike===life.garage.bike);Object.assign(stats(c),life.garage.data);c.root.position.set(GIZLI.doorX-4,.033,GIZLI.doorZ);c.speed=0;finish('Garaj kaydı teslim edildi.')}])
  }
  rows.push(['Mert • İllegal İşler',()=>start(5)])
  rows.push(['Polatlı Ağı (Sv. '+netLevel()+')',networkMenu])
  menu('Gizli Garaj',v?'Plaka: '+(stats(v).plateHidden?'GİZLİ':v.plate):'Doğu Kartaltepe gizli garajı ve yeraltı merkezi.',rows)
 }

 function nearby(){
  if(street.witness&&street.witness.npc.root.position.distanceTo(p)<4.5)return ['Tanığı durdur',witnessMenu]
  const setAction=reel.near();if(setAction)return setAction
  if(active!==null&&dist(jobs[active][2][stage][0])<8.5)return [jobs[active][2][stage][1],task]
  if(event!==null&&dist(event)<5)return ['Yardım et',()=>{event=null;life.rep+=3;wallet.balance+=18;finish('Yardım ulaştı   •   +18 ₺')}]
  const sh=nearSafehouse(p)
  if(sh)return [sh.inside?(sh.house.name+' • Ev Menüsü'):(sh.house.name+(isOwned(life,sh.house.id)?' • Eve Gir':' • Satın Al')),()=>safehouseMenu(sh)]
  if(Math.hypot(p.x-GIZLI.doorX,p.z-GIZLI.doorZ)<6)return ['Gizli garaj',secretGarage]
  if(dist(12)<9)return ['Son Durak • Opet',()=>service(read().ride)]
  if(clubZone(p.x,p.z)||dist(16)<5.5)return ['NEON 06 • Gece Kulübü',clubMenu]
  if(dist(14)<5.5)return ['Polatlı Bank & ATM',()=>menu('Banka','Hesap   •   '+life.bank+' ₺',[['50 ₺ yatır',()=>buy(50,()=>life.bank+=50,'Yatırıldı.')],['50 ₺ çek',()=>life.bank<50?finish('Hesapta para yok.'):buy(-50,()=>life.bank-=50,'Çekildi.')]])]
  if(dist(15)<5.5)return ['Spor 06',()=>buy(10,()=>{life.fit=Math.min(5,life.fit+1);life.energy=cap(life.energy-15);time(45)},'Antrenman bitti. Kondisyon '+Math.min(5,life.fit+1)+'/5')]
  if(dist(7)<5)return ['Ayazım & İkbal Kafe',()=>menu('Ayazım & İkbal','Sıcak sandviç ve ayran',[['Sipariş ver   •   12 ₺',()=>{const ok=wallet.balance>=12;buy(12,eat,'Afiyet olsun.');if(ok)duo?.activity('food',life)}]])]
  if(dist(5)<5||dist(10)<5)return ['Bilet gişesi',()=>menu('Ulaşım','Yolculuk 25 dakika sürer.',[...[5,10,0,8].filter(i=>dist(i)>5).map(i=>[(i===5?'Tren':'Otobüs')+'  /  '+spots[i][0]+'  •  6 ₺',()=>read().ride||street.heat||active!==null?finish('Şu anda binemezsin.'):buy(6,()=>{p.set(spots[i][1],0,spots[i][2]);time(25)},'Vardın.')])])]
 }

 function contacts(){
  menu('Mesajlar',life.reply||'Mert • Sanayi’de yeni bir kasa işi var. İkbal ve Havva hazırsa haber ver.',[
   ['İkbal’le Buluş (Arabayla gelir)',()=>{resume();duo?.meetup(p,life,1)}],
   ['Mert’le Buluş (Arabayla gelir)',()=>{resume();duo?.meetup(p,life,2)}],
   ['Havva’yla Buluş (Arabayla gelir)',()=>{resume();duo?.meetup(p,life,0)}],
   ['Mert • Kaçak Sevkiyat [İLLEGAL]',()=>start(5)],
   ['Mert • Çarşı Kasa İşi [İLLEGAL]',()=>start(6)],
   ['Üçlü Ekip • Polatlı Büyük Baskın',()=>start(8)],
   ['Cem • Teslimat',()=>start(1)],['Ece • Araştırma',()=>start(4)]
  ])
 }

 function radioMenu(){
  const rows=[]
  if(radioCtrl.customTracks.length){
   radioCtrl.customTracks.forEach((tr,ti)=>{
    const act=radioCtrl.current.custom&&radioCtrl.trackIndex===ti
    rows.push([(act?'▶ ':'♪ ')+tr.name+'   •   MP3',()=>{radioCtrl.playTrack(ti);resume()}])
   })
  }
  radioCtrl.stations.filter(s=>!s.custom).forEach(st=>{
   const si=radioCtrl.stations.indexOf(st)
   rows.push([(radioCtrl.index===si?'▶ ':'')+st.name+(st.freq?' • '+st.freq:''),()=>{radioCtrl.setStation(si);resume()}])
  })
  rows.push(['+ Kendi MP3 / Müzik Dosyanı Ekle',()=>{
   const inp=document.createElement('input');inp.type='file';inp.accept='audio/*';inp.multiple=true
   inp.onchange=()=>{if(inp.files?.length)radioCtrl.addFiles(inp.files);resume()}
   inp.click()
  }])
  menu('Araç Radyosu','Parça veya istasyon seç (Araçta V ile şarkılar ve kanallar arası geçiş yap).',rows)
 }

 function trunk(v){
  if(!v||v.passenger||v.bike||v.isHeli)return toast('Bir otomobilin yanında dur.')
  if(Math.abs(v.speed)>1)return toast('Önce dur.')
  const a=stats(v)
  menu('Bagaj',a.cargo?'Bagajda bir erzak kutusu var.':'Boş • Bir kutu alır.',[
   [a.cargo?'Kutuyu çıkar ve erzağı kullan':'Erzak kutusu yükle  /  6 ₺',()=>buy(a.cargo?0:6,()=>{if(a.cargo)eat();a.cargo=!a.cargo},a.cargo?'Erzak alındı.':'Kutu yüklendi.')]
  ])
 }
 function style(v,a){
  if(a.styled===String(a.rim)+a.shade)return
  a.styled=String(a.rim)+a.shade
  if(a.rim)for(const hub of v.wheels)hub.traverse(o=>{if(o.isMesh&&o.material.metalness>.35){if(!o.userData.rim){o.material=o.material.clone();o.userData.rim=true}o.material.color.set(a.rim)}})
  if(a.shade)v.body.traverse(o=>{if(o.material?.transparent&&o.material.isMeshPhysicalMaterial){if(!o.userData.glass){o.material=o.material.clone();o.userData.glass=true}o.material.opacity=a.shade}})
 }
 function hub(){
  const ownedCount=SAFEHOUSES.filter(h=>isOwned(life,h.id)).length
  const status='Evler '+ownedCount+'/4   •   İtibar '+life.rep+'   •   Güven '+life.trust+'   •   Ağ Sv.'+netLevel()
  const rows=[
   ['İş panosu (İllegal + Üçlü + Yan İşler)',board],
   ['Emlak 06 • Evlerim ('+ownedCount+'/4)',()=>menu('Polatlı Emlak 06','4 farklı içine girilebilir Polatlı evi. Telefondan da satın alabilirsin.',SAFEHOUSES.map(h=>[
    (isOwned(life,h.id)?'✓ SAHİP: ':'SATIN AL ('+h.price+' ₺): ')+h.name+' • '+h.district,
    ()=>{if(isOwned(life,h.id))travelSafehouse(h.id);else{if(buySafehouse(h.id))resume()}}
   ]))],
   ['Polatlı Ağı   •   Sv. '+netLevel()+(life.net.vault?'  (+'+life.net.vault+' ₺)':''),networkMenu],
   ['Ekibi yönet',crew],
   ['Radyo & Müzik ('+radioCtrl.label+')',radioMenu],
   ['Görünüm & Kılık',()=>menu('Görünüm','Aksesuarlar',[['Çanta tak / çıkar',()=>{life.bag=!life.bag;look();ops?.disguise(outfitSig());finish('Çanta değişti.')}],['Topuz ekle / kaldır',()=>{life.bun=!life.bun;look();ops?.disguise(outfitSig());finish('Saç değişti.')}],['El dövmesi',()=>{life.ink=!life.ink;look();finish('Desen değişti.')}]])],
   ['Kişiler ve mesajlar',contacts],
   ['Fotoğraf çek',()=>photo()],
   ['Konumlar (GPS Rota)',()=>menu('Hizmetler','Rota seç.',[17,16,12,13,18,19,20,14,15,7,5,4].map(i=>[spots[i][0],()=>pin(i)]).concat([['Sakarya Göleti İskele',()=>{setPin([LANDMARKS.golet.doorX,LANDMARKS.golet.doorZ]);resume()}],['Doğu Gizli Garajı',()=>{setPin([GIZLI.doorX,GIZLI.doorZ]);resume()}]]))]
  ]
  const v=read().ride
  if(v&&!v.passenger&&!v.isHeli&&stats(v).fuel<10)rows.unshift(['Yol yardımı   /   15% yedek yakıt',()=>buy(0,()=>stats(v).fuel=15,'Servise ulaşmak için yedek yakıt verildi.')])
  if(ring>0)rows.unshift(['Aramayı reddet',()=>{ring=0;event=null;resume()}],['Aramayı yanıtla',()=>{ring=0;pin(event)}])
  else if(event!==null)rows.unshift(['Yardım çağrısını göster',()=>pin(event)])
  menu(HERO_NAMES[life.hero]||'Havva',status,rows)
 }

 function tick(dt){
  reel.tick(dt)
  const {ride}=read()
  look()
  if(netIncome()>0&&(life.net.timer-=dt)<=0){
   life.net.timer=45
   const add=netIncome()
   life.net.vault=Math.min(1200,(life.net.vault||0)+add)
   toast('Emlak & Polatlı Ağı   •   +'+add+' ₺ kasa geliri birikti')
  }
  if(life.pending&&(life.pending.seconds-=dt)<=0){
   wallet.balance+=life.pending.pay;life.trust=cap(life.trust+3);life.crewJobs=(life.crewJobs||0)+1
   toast(life.pending.person+' işini bitirdi   •   +'+life.pending.pay+' ₺');life.pending=null;save()
  }
  const cold=(ambience.rain>.2||ambience.kind===4)&&wallet.top==='#ffffff'
  life.food=cap(life.food-dt*(cold?.065:.035))
  life.energy=cap(life.energy-dt*(life.food<15?.08:.035)*(1-life.fit*.08))
  if(active!==null&&left>0&&(left-=dt)<=0)end(false)
  if(ring>0&&(ring-=dt)<=0)event=null
  if(active===null&&event===null&&(countdown-=dt)<=0){
   countdown=135;event=[5,6,8,9,10][Math.floor(Math.random()*5)];ring=24
   toast('Gelen çağrı   /   L ile yanıtla');sound(520,.2,.05)
  }
  if((elapsed+=dt)>4){elapsed=0;save()}
  const duoText=duo?.active?('   •   '+(duo.copilot?'ŞOFÖR: '+duo.partnerName():'Ekip: '+duo.partnerName()+(duo.state.squad.length?' & '+duo.partnerName(duo.state.squad[0]):''))):duo?.arriving?('   •   '+duo.partnerName()+' geliyor'):''
  const activeText=active!==null?(jobs[active][0]+'   •   '+jobs[active][2][stage][1]+(left>0?' ('+Math.ceil(left)+' sn)':'')):(reel.running()?reel.status():'')
  const bar=activeText||(ring>0?'Gelen çağrı   •   L ile yanıtla':duoText?duoText.slice(5):'')
  $('life').hidden=!bar
  if(bar)$('life').textContent=bar
 }

 return {
  life,jobs,hub,disguiseHub,networkMenu,clubMenu,witnessMenu,radioMenu,board,contacts,crew,photo,
  nearby,vehicle,crash,trunk,eat,remember,tick,switchHero,outfitSig,buySafehouse,travelSafehouse,
  radio(){radioCtrl.cycle()},
  cancel(){active=null;left=0;car=null;event=null;ring=0},
  get active(){return active!==null||reel.running()},
  get tired(){return life.energy<15||life.food<15},
  startJob:start
 }
}
