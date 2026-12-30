// Sleek Dark-Glass Smartphone UI with Polatlı Emlak 06 (4 Enterable Safehouses!), Uber, Garage + Helicopter, Radio, Contacts, Banka & Network!
import {spots} from './mall'
import {call,fare} from './dispatch'
import {rides} from './vehicles'
import {mapDraw,resetRoute,setPin} from './nav'
import {SAFEHOUSES,isOwned} from './safehouses'
import {LANDMARKS} from './polatli-data'

const $=s=>document.getElementById(s)
const icons={
 car:'M3 12l2.6-6h12.8l2.6 6m-18 0h18v6H3zM5 18v2m14-2v2M6 15h2m8 0h2',
 bike:'M8 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0M5 16l5-7h6l3 7m-4-7-1-4h-3',
 pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13m3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 garage:'M2 20V7L12 3l10 4v13M6 20v-9h12v9M6 14h12M6 17h12',
 home:'M3 10.5L12 3l9 7.5V21H15v-6H9v6H3Z',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
 heli:'M3 6h18M12 6v4M7 10h10l3 5H7l-3-2v-3zM6 19h12M9 15v4M15 15v4',
 radio:'M4 10h16v10H4zM7 10l8-5M8 15a2 2 0 1 0 0 .01M14 14h4M14 17h4',
 users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 .01M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
 bank:'M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 18h20M12 3l9 7H3z',
 net:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
 cam:'M4 8h4l2-3h4l2 3h4v12H4zM12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
 back:'M16 4l-8 8 8 8',close:'M5 5l14 14M19 5L5 19'
}
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="'+(icons[k]||icons.pin)+'"/></svg>'

export function handset(p,wallet,confirm,cancel,close,openMap,sound,life,summonHeli,radioCtrl,duo){
 let view='home',target=0,warning=''
 const screen=$('display')
 function go(page,i=0){view=page;target=i;warning='';screen.scrollTop=0;paint()}
 function row(key,icon,title,sub,tail='›'){
  return '<button data-app="'+key+'"><i>'+svg(icon)+'</i><span>'+title+'<small>'+sub+'</small></span><strong>'+tail+'</strong></button>'
 }
 function paint(){
  $('cellTime').textContent=$('hour').textContent
  const titles={home:'POLATLI OS',uber:'Uber • Nereye?',garage:'Garaj & Heli',emlak:'Polatlı Emlak 06',order:'Yolculuk',radio:'Radyo 06',contacts:'Kişiler & Buluş',bank:'Polatlı Bank'}
  const active=call.phase!=='off'
  const here=spots.map(([name,x,z],i)=>[i,Math.round(Math.hypot(x-p.x,z-p.z))]).sort((a,b)=>a[1]-b[1])
  let text='<header><button data-app="back">'+svg(view==='home'?'close':'back')+'</button><span>'+(titles[view]||'Polatlı')+'</span><b>'+wallet.balance+' ₺</b></header>'

  if(view==='home'){
   text+='<div class="gps"><canvas id="cellMap" width="600" height="280"></canvas><div>'+svg('pin')+spots[here[0][0]][0]+' civarı</div></div>'
   if(active)text+='<article>'+call.name+' &nbsp; • &nbsp; '+(call.phase==='waiting'?'Geldi':'Yolda')+'<button data-app="cancel">Çağrıyı iptal et</button></article>'
   text+='<div class="appGrid">'
   text+='<button data-app="emlak"><i style="background:linear-gradient(135deg,#18b89a,#0d7368)">'+svg('home')+'</i>Emlak 06</button>'
   text+='<button data-app="garage"><i style="background:linear-gradient(135deg,#ffcb3d,#e08e1b);color:#121a28">'+svg('garage')+'</i>Garajım</button>'
   text+='<button data-app="uber"><i style="background:linear-gradient(135deg,#1c2536,#0b1019)">Uber</i>Yolculuk</button>'
   text+='<button data-app="contacts"><i style="background:linear-gradient(135deg,#4f8cff,#2a54cc)">'+svg('users')+'</i>Kişiler</button>'
   text+='<button data-app="radio"><i style="background:linear-gradient(135deg,#e249ff,#8925c7)">'+svg('radio')+'</i>Radyo</button>'
   text+='<button data-app="map"><i style="background:linear-gradient(135deg,#2eb872,#19754d)">'+svg('map')+'</i>Uydu</button>'
   text+='<button data-app="bank"><i style="background:linear-gradient(135deg,#35a7ff,#1d64a8)">'+svg('bank')+'</i>Banka</button>'
   text+='<button data-app="net"><i style="background:linear-gradient(135deg,#ff6a47,#ba2e22)">'+svg('net')+'</i>Ağ 06</button>'
   text+='<button data-app="photo"><i style="background:linear-gradient(135deg,#66778c,#344254)">'+svg('cam')+'</i>Kamera</button>'
   text+='</div><button class="daily" data-app="life">Görev Panosu & Şehir Hayatı</button>'
  }

  // POLATLI EMLAK 06 — Buy & manage all 4 Enterable Real-Polatlı Safehouses right from the Phone!
  if(view==='emlak'){
   text+='<p>Gerçek Polatlı mahallelerinde içine girilebilir 4 farklı Safehouse! Ev sahibi ol, uyu, silah doldur, pasif gelir kazan.</p>'
   for(const h of SAFEHOUSES){
    const own=isOwned(life.life,h.id)
    const d=Math.round(Math.hypot(h.x-p.x,h.z-p.z))
    text+='<div class="propCard'+(own?' owned':'')+'">'
    text+='<div class="propTop"><strong>'+h.name+'</strong><span class="propBadge">'+(own?'SAHİPSİN':h.price+' ₺')+'</span></div>'
    text+='<div class="propSub">'+h.district+' • '+d+' m'+(h.income?' • +'+h.income+' ₺ gelir':'')+'</div>'
    text+='<div class="propDesc">'+h.desc+'</div>'
    text+='<div class="propBtns">'
    if(own){
     text+='<button class="pBtn go" data-app="gohome:'+h.id+'">Hızlı Git</button>'
     text+='<button class="pBtn" data-app="pinhome:'+h.id+'">GPS Rota</button>'
    }else{
     text+='<button class="pBtn buy" data-app="buyhome:'+h.id+'">Satın Al • '+h.price+' ₺</button>'
     text+='<button class="pBtn" data-app="pinhome:'+h.id+'">Konumu Gör</button>'
    }
    text+='</div></div>'
   }
  }

  if(view==='uber'){
   text+='<p>Yolculuk ücretini binerken ödersin.</p>'
   for(let [i,d] of here)text+=row('to'+i,'pin',spots[i][0],d+' m',fare(i)+' ₺')
  }

  if(view==='order'){
   text+='<div class="gps"><canvas id="cellMap" width="600" height="280"></canvas></div><h4>UBER &nbsp; / &nbsp; VARIŞ</h4><h3>'+spots[target][0]+'</h3><p>Şoför en yakın Polatlı caddesinde bekleyecek. F ile yolcu koltuğuna geç.</p><button class="book" data-app="book">Uber çağır &nbsp; • &nbsp; '+fare(target)+' ₺</button>'
  }

  if(view==='garage'){
   text+='<p>Araçlarını yakın caddeye çağır veya Polatlı Helikopterini piste/yakına getir!</p>'
   text+=row('callHeli','heli','Polatlı Helikopter','Heliport / Hızlı Teslimat • Uçabilir','ÇAĞIR')
   for(let [i,v] of rides.entries())text+=row('car'+i,v.bike?'bike':'car',v.name+' &nbsp; 0'+(i+1),Math.round(p.distanceTo(v.root.position))+' m  ·  '+(i>6?v.name:v.bike?'Motosiklet':'Otomobil'),'Çağır')
  }

  if(view==='radio'){
   text+='<p>Gömülü MP3 şarkılarını ve Polatlı FM kanallarını seç.</p>'
   if(radioCtrl?.customTracks?.length){
    radioCtrl.customTracks.forEach((tr,ti)=>{
     const act=radioCtrl.current.custom&&radioCtrl.trackIndex===ti
     text+=row('trk'+ti,'radio',(act?'▶ ':'♪ ')+tr.name,'Özel MP3 Parça',act?'ÇALIYOR':'ÇAL')
    })
   }
   radioCtrl?.stations.filter(s=>!s.custom).forEach(st=>{
    const si=radioCtrl.stations.indexOf(st)
    text+=row('stn'+si,'radio',(radioCtrl.index===si?'▶ ':'')+st.name,st.genre||'Radyo Kapalı',st.freq||'OFF')
   })
  }

  if(view==='contacts'){
   text+='<p>Ekibini arabayla yanına çağır (Buluş) veya illegal/ortak iş başlat!</p>'
   text+=row('meet:0','users','Havva • Buluş','Gelir bonusu & Odaklanma','BULUŞ')
   text+=row('meet:1','users','İkbal • Buluş','Süre bonusu & Gölge Modu','BULUŞ')
   text+=row('meet:2','users','Mert • Buluş','İllegal +%25 & Sokak Öfkesi','BULUŞ')
   text+=row('job:5','pin','Mert • Kaçak Sevkiyat','İllegal Teslimat • +140 ₺','BAŞLAT')
   text+=row('job:6','pin','Mert • Çarşı Kasa İşi','Soygun • +220 ₺','BAŞLAT')
   text+=row('job:8','pin','Polatlı Büyük Baskın','Üçlü Ekip Soygunu • +400 ₺','BAŞLAT')
  }

  if(view==='bank'){
   text+='<div class="propCard owned"><div class="propTop"><strong>Banka Hesabı</strong><span class="propBadge">'+life.life.bank+' ₺</span></div><div class="propSub">Cüzdan: '+wallet.balance+' ₺ • Ağ Kasası: '+(life.life.net?.vault||0)+' ₺</div></div>'
   text+=row('bankIn','bank','50 ₺ Bankaya Yatır','Güvenli hesap','+50 ₺')
   text+=row('bankOut','bank','50 ₺ Bankadan Çek','Cüzdana aktar','-50 ₺')
   if((life.life.net?.vault||0)>0)text+=row('bankVault','net','Emlak & Ağ Kasasını Çek','Biriken pasif gelir','+'+life.life.net.vault+' ₺')
  }

  screen.innerHTML=text
  $('cellWarning').textContent=warning
  if($('cellMap')){resetRoute();mapDraw($('cellMap').getContext('2d'),p,0,view==='order'?spots[target].slice(1,3):null,true);resetRoute()}
 }

 function back(){if(view==='home')close();else go(view==='order'?'uber':'home')}
 screen.onclick=e=>{
  const k=e.target.closest('[data-app]')?.dataset.app
  if(!k)return
  sound(590,.075,.026)
  if(k==='life'){close();life.hub()}
  else if(k==='net'){close();life.networkMenu()}
  else if(k==='photo'){close();life.photo()}
  else if(k==='back')back()
  else if(k==='map')openMap()
  else if(k==='cancel'){cancel();go('home')}
  else if(k==='callHeli'){
   if(summonHeli){close();summonHeli(p.x+8,p.z+6,0);setPin([p.x+8,p.z+6])}
  }else if(k.startsWith('buyhome:')){
   const id=k.slice(8)
   if(life.buySafehouse(id))paint()
   else{warning='Yetersiz bakiye!';$('cellWarning').textContent=warning}
  }else if(k.startsWith('gohome:')){
   close();life.travelSafehouse(k.slice(7))
  }else if(k.startsWith('pinhome:')){
   const h=SAFEHOUSES.find(x=>x.id===k.slice(8))
   if(h){setPin([h.x,h.z-h.d/2-2.2]);close()}
  }else if(k.startsWith('meet:')){
   close();duo?.meetup(p,life.life,Number(k.slice(5)))
  }else if(k.startsWith('job:')){
   close();life.startJob(Number(k.slice(4)))
  }else if(k.startsWith('trk')){
   radioCtrl?.playTrack(Number(k.slice(3)));paint()
  }else if(k.startsWith('stn')){
   radioCtrl?.setStation(Number(k.slice(3)));paint()
  }else if(k==='bankIn'){
   if(wallet.balance>=50){wallet.balance-=50;life.life.bank+=50;paint()}
  }else if(k==='bankOut'){
   if(life.life.bank>=50){life.life.bank-=50;wallet.balance+=50;paint()}
  }else if(k==='bankVault'){
   const v=life.life.net?.vault||0;if(v>0){life.life.net.vault=0;wallet.balance+=v;paint()}
  }else if(k.startsWith('to'))go('order',Number(k.slice(2)))
  else if(k==='book'||k.startsWith('car')){
   warning=confirm(k==='book'?target:null,k==='book'?null:rides[+k.slice(3)])||''
   if(warning)$('cellWarning').textContent=warning
  }else go(k)
 }
 $('phone').onclick=e=>{if(e.target===$('phone')||e.target.id==='homeBar')close()}
 return {open:()=>go('home'),openApp:a=>go(a),back}
}
