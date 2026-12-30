// Authentic GTA V Style Animated Full-Screen Pause Menu with LIVE Main Settings Console inside AYARLAR tab!
import {SAFEHOUSES,isOwned} from './safehouses'
import {spots} from './mall'
import {colors} from './atlas'
import {mapDraw,mapView,pointAt,setPin,pin,gpsReadout} from './nav'
import {streetAt} from './city'
import {WORLD} from './polatli-data'
import {clamp,quality} from './scene'
import {prefs,climates,persist} from './weather'

const $=id=>document.getElementById(id)
const TABS=['map','jobs','homes','crew','radio','opts','game']
const HERO_INFO=[
 {name:'HAVVA',role:'Gazeteci • Ekip Lideri',perk:'+10 ₺ Ek Gelir • Z: Odaklanma (Slow-Mo)',stats:[['KONDİSYON',82],['ATIŞ',76],['SÜRÜŞ',84],['GİZLİLİK',78],['ÖZEL YETENEK',92]],img:()=>$('duoCard0')?.querySelector('img')?.src||''},
 {name:'İKBAL',role:'Fotoğrafçı • Sızma Uzmanı',perk:'+%35 Görev Süresi • Z: Gölge Modu (Gizlilik)',stats:[['KONDİSYON',88],['ATIŞ',72],['SÜRÜŞ',80],['GİZLİLİK',96],['ÖZEL YETENEK',88]],img:()=>$('duoCard1')?.querySelector('img')?.src||''},
 {name:'MERT',role:'Sanayi • İllegal Operatör',perk:'+%25 İllegal Gelir • Z: Sokak Öfkesi (2× Hasar)',stats:[['KONDİSYON',90],['ATIŞ',96],['SÜRÜŞ',94],['GİZLİLİK',74],['ÖZEL YETENEK',95]],img:()=>$('duoCard2')?.querySelector('img')?.src||''}
]

const OPT_CATS=[
 {id:'gfx',name:'Görüntü & Grafik',sub:'HD',desc:'Çözünürlük ölçeği, SSAO gölgelendirme, hareket bulanıklığı, su yansımaları ve trafik yoğunluğunu anında ayarla.'},
 {id:'cam',name:'Kamera & Oynanış',sub:'GÖRÜŞ',desc:'Karakter kamera mesafesi (Yakın / Normal / Geniş), fare hassasiyeti ve polis takip zorluğunu yönet.'},
 {id:'aud',name:'Ses & Ortam',sub:'SES',desc:'Ana ses düzeyi, efektler ve araç radyosu çıkışını düzenle.'},
 {id:'env',name:'Hava Durumu & Saat',sub:'POLATLI',desc:'Polatlı gökyüzünü (Açık, Bulutlu, Yağmur, Sis, Fırtına), günün saatini ve zaman akış hızını canlı değiştir.'},
 {id:'ctl',name:'Kontroller & Kısayollar',sub:'TUŞLAR',desc:'Tüm yaya, araç, motosiklet, helikopter, silah ve ekip kısayollarının tam listesi.'}
]

function statBars(list){
 return '<div class="gvStats">'+list.map(([label,val])=>{
  const segs=[0,1,2,3,4].map(i=>{
   const fill=clamp((val-i*20)/20,0,1)*100
   return '<i><b style="width:'+fill+'%"></b></i>'
  }).join('')
  return '<div class="gvStat"><span>'+label+'</span><div class="gvSegs">'+segs+'</div></div>'
 }).join('')+'</div>'
}

export function createPause({p,wallet,daily,duo,radioCtrl,stories,launchStory,startSchool,openRange,openMap,openPrefs,openHelp,mainMenu,resume,sound,uiSfx,getHeading,getGoal,getClock,setClock,fullscreen}){
 let curTab='map',selIdx=0,selectedSpot=-1

 const playUI=k=>{if(uiSfx)uiSfx(k);else sound(520,.05,.03)}

 function drawPauseMap(){
  const c=$('gvMapCanvas')
  if(!c)return
  const dpr=Math.min(1.6,window.devicePixelRatio||1)
  const w=Math.max(300,Math.round(c.clientWidth*dpr)),h=Math.max(200,Math.round(c.clientHeight*dpr))
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  mapDraw(c.getContext('2d'),p,getHeading(),getGoal(),true)
  const gpsEl=$('gvMapGps')
  if(gpsEl)gpsEl.textContent=gpsReadout(pin?pin[0]:p.x,pin?pin[1]:p.z)
 }

 function bindMapEvents(){
  const c=$('gvMapCanvas')
  if(!c)return
  let drag=null
  c.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,px:mapView.panX,pz:mapView.panZ,moved:false};c.setPointerCapture(e.pointerId)}
  c.onpointermove=e=>{
   if(!drag)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(Math.hypot(dx,dy)>4)drag.moved=true
   if(drag.moved){
    const r=c.getBoundingClientRect(),s=Math.max(r.width/(WORLD.maxX-WORLD.minX+20),r.height/(WORLD.maxZ-WORLD.minZ+20))*mapView.zoom
    mapView.panX=clamp(drag.px-dx/s,WORLD.minX,WORLD.maxX)
    mapView.panZ=clamp(drag.pz-dy/s,WORLD.minZ,WORLD.maxZ)
    drawPauseMap()
   }
  }
  c.onpointerup=e=>{
   if(!drag)return
   const click=!drag.moved;drag=null
   if(click){setPin(pointAt(c,e));playUI('toggle');drawPauseMap()}
  }
  c.onwheel=e=>{e.preventDefault();mapView.zoom=clamp(mapView.zoom*(e.deltaY<0?1.18:.84),.95,3.5);drawPauseMap()}
 }

 function optRowToggle(key,label,valText){
  return `<div class="gvOptRow"><span>${label}</span><button class="gvCycle" data-opt="${key}">‹ &nbsp; ${valText} &nbsp; ›</button></div>`
 }
 function optRowSlider(key,label,min,max,val,suffix='%'){
  return `<div class="gvOptRow"><span>${label} <b id="optVal_${key}">${Math.round(val)}${suffix}</b></span><input class="gvSlider" type="range" min="${min}" max="${max}" value="${Math.round(val)}" data-slider="${key}"></div>`
 }

 function renderOptsDetail(cat){
  const curClock=getClock?getClock():540
  const hh=String(Math.floor(curClock/60)%24).padStart(2,'0'),mm=String(Math.floor(curClock%60)).padStart(2,'0')
  if(cat.id==='gfx'){
   return `
    ${optRowToggle('quality','Çözünürlük Ölçeği',['%70 (Performans)','%100 (Standart)','%125 (Ultra HD)'][prefs.quality??1])}
    ${optRowToggle('fx','Sinema Efektleri (SSAO + Keskinleştirme)',prefs.fx?'AÇIK':'KAPALI')}
    ${optRowToggle('blur','Hareket Bulanıklığı (Motion Blur)',prefs.blur?'AÇIK':'KAPALI')}
    ${optRowToggle('mirrors','Gerçek Zamanlı Su Yansımaları',prefs.mirrors?'AÇIK':'KAPALI')}
    ${optRowToggle('density','Şehir Trafik Yoğunluğu',prefs.density?'CANLI':'SAKİN')}
    <div class="gvOptRow"><span>Tam Ekran Modu</span><button class="gvCycle" data-act="fullscr">TAM EKRAN [F11]</button></div>`
  }
  if(cat.id==='cam'){
   return `
    ${optRowToggle('camDist','Karakter Kamera Mesafesi',['YAKIN','NORMAL (GENİŞ)','ULTRA GENİŞ'][prefs.camDist??1])}
    ${optRowSlider('sensitivity','Kamera Fare Hassasiyeti',25,180,(prefs.sensitivity??1)*100,'%')}
    ${optRowToggle('easy','Polis Takip Zorluğu',prefs.easy?'KOLAY':'STANDART')}`
  }
  if(cat.id==='aud'){
   return `
    ${optRowSlider('volume','Ana Ses & Efekt Düzeyi',0,100,prefs.volume??65,'%')}
    <div class="gvOptRow"><span>Araç Radyosu Durumu</span><button class="gvCycle" data-act="goRadio">${radioCtrl.current.name}</button></div>`
  }
  if(cat.id==='env'){
   return `
    ${optRowToggle('weather','Polatlı Hava Durumu',climates[prefs.weather??1])}
    ${optRowSlider('clock','Günün Saati (Canlı Önizleme)',0,1439,curClock,' dk ('+hh+':'+mm+')')}
    ${optRowToggle('clockSpeed','Zaman Akış Hızı',['DONDUR','YAVAŞ','NORMAL','HIZLI'][prefs.clockSpeed??2])}`
  }
  return `<p style="line-height:1.75">
   <b>W A S D</b> Hareket & Sürüş &nbsp;•&nbsp; <b>Shift</b> Koş / Motorda Ön Kaldır / Helikopter Alçal<br>
   <b>Boşluk</b> Zıpla / Drift / Helikopter Yüksel &nbsp;•&nbsp; <b>N</b> Nitro &nbsp;•&nbsp; <b>Fare Tekerleği / K</b> Kamera Uzaklığı<br>
   <b>F</b> Araç veya Helikopter Bin-İn &nbsp;•&nbsp; <b>G</b> Ekibe Şoför Devret (Sen Ateş Et!)<br>
   <b>Tab / 1-3</b> Silah (Yaya & Araçta!) &nbsp;•&nbsp; <b>Z</b> Karakter Özel Yeteneği<br>
   <b>C (Basılı tut)</b> Karakter Değiştir / Buluş &nbsp;•&nbsp; <b>T</b> Telefon & Emlak 06 &nbsp;•&nbsp; <b>M</b> Harita &nbsp;•&nbsp; <b>V</b> Radyo</p>`
 }

 function animateSwap(box){
  box.classList.remove('gvSwap')
  void box.offsetWidth
  box.classList.add('gvSwap')
 }

 function render(animate=false){
  const heroIdx=daily.life.hero??0,info=HERO_INFO[heroIdx]||HERO_INFO[0]
  const loc=streetAt(p.x,p.z)
  $('pLoc').textContent=loc.street+'  •  '+loc.district+'  •  '+$('hour').textContent
  $('pHero').textContent=info.name
  $('pCash').textContent='₺'+wallet.balance
  $('pBank').textContent='BANKA ₺'+daily.life.bank
  if($('pAvatar')&&info.img())$('pAvatar').src=info.img()
  ;[...$('pTabs').children].forEach(b=>b.classList.toggle('on',b.dataset.tab===curTab))

  const box=$('pMain')
  if(animate)animateSwap(box)

  if(curTab==='map'){
   const legendRows=spots.map(([name,x,z,icon],i)=>{
    const d=Math.round(Math.hypot(x-p.x,z-p.z))
    return `<button class="gvLegRow${selectedSpot===i?' on':''}" data-act="spot:${i}"><i style="background:${colors[icon]||'#fff'}"></i><span>${name}</span><b>${d} m</b></button>`
   }).join('')
   box.innerHTML=`
    <div class="gvMapLayout">
     <div class="gvMapStage">
      <canvas id="gvMapCanvas"></canvas>
      <div class="gvMapTopHud">
       <span id="gvMapGps">${gpsReadout(p.x,p.z)}</span>
       <div>
        <button data-act="mapSat">${mapView.sat?'UYDU':'VEKTÖR'}</button>
        <button data-act="mapIn">+</button>
        <button data-act="mapOut">−</button>
        <button data-act="mapCenter">KONUM</button>
        <button data-act="fullmap">TAM EKRAN [M]</button>
       </div>
      </div>
      <div class="gvMapBotHud">Sol Tık: GPS İşareti &nbsp;•&nbsp; Sürükle: Haritayı Kaydır &nbsp;•&nbsp; Tekerlek: Yakınlaştır</div>
     </div>
     <aside class="gvLegend">
      <div class="gvLegHead">POLATLI KONUMLARI (${spots.length})</div>
      <div class="gvLegList">${legendRows}</div>
      <div class="gvLegFoot">
       ${selectedSpot>=0?`<button class="gvPrimary" data-act="travelSpot:${selectedSpot}">HIZLI SEYAHAT → ${spots[selectedSpot][0]}</button>`:'<div class="gvHint">Bir konum seçerek GPS çiz veya hızlı seyahat et</div>'}
       ${pin?'<button data-act="clearPin">GPS İŞARETİNİ KALDIR</button>':''}
      </div>
     </aside>
    </div>`
   requestAnimationFrame(()=>{drawPauseMap();bindMapEvents()})
   return
  }

  if(curTab==='jobs'){
   const items=[
    {tag:'ANA HİKÂYE',title:'Okul Yolu • Duatepe Anadolu Lisesi',sub:'7 Aşama',desc:'Gazi Mah. Duatepe Anadolu Lisesi okul gazetesi projesi: Ayazım Kafe, Polatlı Garı fotoğraf çekimi, 13 Eylül Parkı röportajı ve 11/A sunumu.',act:'school',cta:'HİKÂYEYİ BAŞLAT / DEVAM ET'},
    {tag:'ŞEHİR HİKÂYESİ',title:stories[0].name,sub:'+85 ₺',desc:stories[0].sub+' — Cem’den eski Polatlı film makarasını alıp süre dolmadan Kültür Merkezi’ne yetiştir ve projektörü odakla.',act:'story:0',cta:'HİKÂYEYİ OYNA'},
    {tag:'ŞEHİR HİKÂYESİ',title:stories[1].name,sub:'+85 ₺',desc:stories[1].sub+' — 13 Eylül Parkı’nda İkbal’in kaybolan köpeği Tarçın’ı ses ipuçlarıyla bulup geri getir.',act:'story:1',cta:'HİKÂYEYİ OYNA'},
    {tag:'ÜÇLÜ SOYGUN',title:'Polatlı Büyük Baskın',sub:'+400 ₺',desc:'Havva, İkbal ve Mert birleşiyor! NEON 06’da ekibi topla, Polatlı Bank kasasına gir ve Doğu Gizli Garajına kaç. (Mert ile +500 ₺)',act:'job:8',cta:'BÜYÜK BASKINI BAŞLAT'},
    {tag:'MERT • İLLEGAL',title:'Kaçak Sevkiyat',sub:'+140 ₺',desc:'Doğu Gizli Garajından kaçak yükü al, polis devriyelerinden sıyrılarak Polatlı Sanayi deposuna indir.',act:'job:5',cta:'OPERASYONU BAŞLAT'},
    {tag:'MERT • İLLEGAL',title:'Çarşı Kasa İşi',sub:'+220 ₺',desc:'Polatlı Çarşı kasasını sessizce kır veya patlayıcı ile açıp ganimeti gizli garaja ulaştır.',act:'job:6',cta:'OPERASYONU BAŞLAT'},
    {tag:'MERT • İLLEGAL',title:'Lüks Oto Çekimi',sub:'+175 ₺',desc:'Kartaltepe AVM önünden hedef aracı alıp tanıklara yakalanmadan Sanayi parçalama noktasına getir.',act:'job:7',cta:'OPERASYONU BAŞLAT'},
    {tag:'POLİGON',title:'Plato 06 • Topçu Poligonu',sub:'Atış',desc:'Hedef parkuruna gir, silah reflekslerini geliştir. Ekibin yanındaysa birlikte atış yapabilirsin.',act:'range',cta:'POLİGONA GİT'}
   ]
   selIdx=clamp(selIdx,0,items.length-1)
   const cur=items[selIdx]
   box.innerHTML=`
    <div class="gvSplit">
     <div class="gvList">${items.map((it,i)=>`<button class="gvRow${i===selIdx?' on':''}" data-sel="${i}"><span>${it.title}</span><b>${it.sub}</b></button>`).join('')}</div>
     <div class="gvDetail">
      <div class="gvDetTag">${cur.tag}</div>
      <h3>${cur.title}</h3>
      <p>${cur.desc}</p>
      <div class="gvMetaGrid"><div><small>ÖDÜL / TÜR</small><b>${cur.sub}</b></div><div><small>İTİBAR</small><b>${daily.life.rep}</b></div><div><small>GÜVEN</small><b>${daily.life.trust}</b></div></div>
      <div class="gvDetBtns"><button class="gvPrimary" data-act="${cur.act}">${cur.cta}</button><button data-act="board">TÜM İŞ PANOSU</button></div>
     </div>
    </div>`
   return
  }

  if(curTab==='homes'){
   selIdx=clamp(selIdx,0,SAFEHOUSES.length-1)
   const h=SAFEHOUSES[selIdx],own=isOwned(daily.life,h.id)
   box.innerHTML=`
    <div class="gvSplit">
     <div class="gvList">${SAFEHOUSES.map((x,i)=>{
      const o=isOwned(daily.life,x.id)
      return `<button class="gvRow${i===selIdx?' on':''}" data-sel="${i}"><span>${x.name}</span><b>${o?'SAHİPSİN':'₺'+x.price}</b></button>`
     }).join('')}</div>
     <div class="gvDetail">
      <div class="gvDetTag">${h.district.toLocaleUpperCase('tr')} • ${own?'SAHİP OLUNAN SAFEHOUSE':'SATILIK MÜLK'}</div>
      <h3>${h.name}</h3>
      <p>${h.desc}</p>
      <div class="gvMetaGrid"><div><small>FİYAT</small><b>${h.price?('₺'+h.price):'ÜCRETSİZ'}</b></div><div><small>PASİF GELİR</small><b>+${h.income} ₺</b></div><div><small>HELİKOPTER PİSTİ</small><b>${h.helipad?'VAR (ÇATI)':'YOK'}</b></div></div>
      <p style="color:#8fc9ff;margin-top:8px"><b>İç Mekân Özellikleri:</b> ${h.perks}</p>
      <div class="gvDetBtns">
       ${own?`<button class="gvPrimary" data-act="gohome:${h.id}">EVE HIZLI GİT</button>`:`<button class="gvPrimary" data-act="buyhome:${h.id}">SATIN AL • ₺${h.price}</button>`}
      </div>
     </div>
    </div>`
   return
  }

  if(curTab==='crew'){
   selIdx=clamp(selIdx,0,HERO_INFO.length-1)
   const h=HERO_INFO[selIdx],isCur=(daily.life.hero??0)===selIdx
   box.innerHTML=`
    <div class="gvSplit">
     <div class="gvList">${HERO_INFO.map((x,i)=>`<button class="gvRow${i===selIdx?' on':''}" data-sel="${i}"><span>${x.name}</span><b>${(daily.life.hero??0)===i?'AKTİF':x.role.split('•')[0]}</b></button>`).join('')}</div>
     <div class="gvDetail">
      <div class="gvHeroTop"><img src="${h.img()}" alt="${h.name}"><div><div class="gvDetTag">${h.role.toLocaleUpperCase('tr')}</div><h3>${h.name}</h3><p>${h.perk}</p></div></div>
      ${statBars(h.stats)}
      <div class="gvDetBtns">
       ${isCur?'<button class="gvPrimary" data-act="resume">OYUNA DEVAM ET</button>':`<button class="gvPrimary" data-act="switch:${selIdx}">KARAKTERE GEÇ</button><button data-act="meet:${selIdx}">BULUŞ (ARABAYLA GEL)</button>`}
      </div>
     </div>
    </div>`
   return
  }

  if(curTab==='radio'){
   const list=[]
   radioCtrl.customTracks.forEach((tr,ti)=>list.push({title:'♪ '+tr.name,sub:'MP3',desc:'Gömülü özel MP3 radyo parçası. Araçtayken V tuşuyla geçiş yapabilirsin.',act:'trk:'+ti,on:radioCtrl.current.custom&&radioCtrl.trackIndex===ti}))
   radioCtrl.stations.filter(s=>!s.custom).forEach(st=>{
    const si=radioCtrl.stations.indexOf(st)
    list.push({title:st.name,sub:st.freq||'OFF',desc:st.genre||'Radyoyu kapatır.',act:'stn:'+si,on:radioCtrl.index===si})
   })
   selIdx=clamp(selIdx,0,list.length-1)
   const cur=list[selIdx]
   box.innerHTML=`
    <div class="gvSplit">
     <div class="gvList">${list.map((it,i)=>`<button class="gvRow${i===selIdx?' on':''}" data-sel="${i}"><span>${it.on?'▶ ':''}${it.title}</span><b>${it.sub}</b></button>`).join('')}</div>
     <div class="gvDetail">
      <div class="gvDetTag">POLATLI ARAÇ RADYOSU • ${cur.sub}</div>
      <h3>${cur.title}</h3>
      <p>${cur.desc}</p>
      <div class="gvDetBtns"><button class="gvPrimary" data-act="${cur.act}">BU KANALI / ŞARKIYI ÇAL</button></div>
     </div>
    </div>`
   return
  }

  if(curTab==='opts'){
   selIdx=clamp(selIdx,0,OPT_CATS.length-1)
   const cat=OPT_CATS[selIdx]
   box.innerHTML=`
    <div class="gvSplit">
     <div class="gvList">${OPT_CATS.map((c,i)=>`<button class="gvRow${i===selIdx?' on':''}" data-sel="${i}"><span>${c.name}</span><b>${c.sub}</b></button>`).join('')}</div>
     <div class="gvDetail">
      <div class="gvDetTag">CANLI AYARLAR • ANINDA UYGULANIR</div>
      <h3>${cat.name}</h3>
      <p>${cat.desc}</p>
      <div class="gvOptsList">${renderOptsDetail(cat)}</div>
     </div>
    </div>`
   // Bind live sliders directly inside Esc Pause Settings!
   box.querySelectorAll('[data-slider]').forEach(inp=>{
    inp.oninput=e=>{
     const k=inp.dataset.slider,v=+e.target.value
     if(k==='volume'){prefs.volume=v;persist();const el=$('optVal_volume');if(el)el.textContent=Math.round(v)+'%'}
     else if(k==='sensitivity'){prefs.sensitivity=v/100;persist();const el=$('optVal_sensitivity');if(el)el.textContent=Math.round(v)+'%'}
     else if(k==='clock'){
      setClock?.(v)
      const hh=String(Math.floor(v/60)%24).padStart(2,'0'),mm=String(Math.floor(v%60)).padStart(2,'0')
      const el=$('optVal_clock');if(el)el.textContent=hh+':'+mm
     }
    }
    inp.onchange=()=>playUI('toggle')
   })
   return
  }

  // 'game' tab
  box.innerHTML=`
   <div class="gvSplit">
    <div class="gvList">
     <button class="gvRow on" data-act="resume"><span>Oyuna Devam Et</span><b>ESC</b></button>
     <button class="gvRow" data-act="school"><span>Okul Yolu Hikâyesini Başlat</span><b>GÖREV</b></button>
     <button class="gvRow" data-act="menu"><span>Ana Menüye Dön</span><b>ÇIKIŞ</b></button>
    </div>
    <div class="gvDetail">
     <div class="gvDetTag">HAVVA SIMULATOR 7.0 • POLATLI</div>
     <h3>Oyun Oturumu</h3>
     <p>Bakiye, satın aldığın Polatlı Safehouse’ları, kıyafetler ve tüm Polatlı Ağı ilerlemen otomatik olarak tarayıcı hafızasına kaydedilir.</p>
     <div class="gvDetBtns"><button class="gvPrimary" data-act="resume">DEVAM ET</button><button data-act="menu">ANA MENÜ</button></div>
    </div>
   </div>`
 }

 $('pTabs').onclick=e=>{
  const t=e.target.closest('button')?.dataset.tab
  if(!t||t===curTab)return
  curTab=t;selIdx=0;playUI('tab');render(true)
 }

 $('pMain').onclick=e=>{
  const optKey=e.target.closest('[data-opt]')?.dataset.opt
  if(optKey){
   playUI('toggle')
   if(optKey==='quality'){prefs.quality=((prefs.quality??1)+1)%3;quality([.7,1,1.25][prefs.quality])}
   else if(optKey==='camDist'){prefs.camDist=((prefs.camDist??1)+1)%3}
   else if(optKey==='weather'){prefs.weather=((prefs.weather??1)+1)%climates.length}
   else if(optKey==='clockSpeed'){prefs.clockSpeed=((prefs.clockSpeed??2)+1)%4}
   else if(optKey==='density'){prefs.density=prefs.density?0:1}
   else if(['fx','blur','mirrors','easy'].includes(optKey)){prefs[optKey]=!prefs[optKey]}
   persist();render(false);return
  }
  const selEl=e.target.closest('[data-sel]')
  if(selEl){selIdx=Number(selEl.dataset.sel);playUI('click');render(false);return}
  const act=e.target.closest('[data-act]')?.dataset.act
  if(!act)return
  playUI(act==='resume'||act==='menu'?'back':'click')
  if(act==='fullmap'){resume();openMap()}
  else if(act==='goRadio'){curTab='radio';selIdx=0;render(true)}
  else if(act==='mapSat'){mapView.sat=!mapView.sat;render(false)}
  else if(act==='mapIn'){mapView.zoom=clamp(mapView.zoom*1.28,.95,3.5);drawPauseMap()}
  else if(act==='mapOut'){mapView.zoom=clamp(mapView.zoom/1.28,.95,3.5);drawPauseMap()}
  else if(act==='mapCenter'){mapView.panX=p.x;mapView.panZ=p.z;mapView.zoom=1.5;drawPauseMap()}
  else if(act==='clearPin'){setPin(null);selectedSpot=-1;render(false)}
  else if(act.startsWith('spot:')){
   selectedSpot=Number(act.slice(5))
   const sp=spots[selectedSpot]
   if(sp){setPin([sp[1],sp[2]]);mapView.panX=sp[1];mapView.panZ=sp[2];mapView.zoom=Math.max(1.5,mapView.zoom)}
   render(false)
  }else if(act.startsWith('travelSpot:')){
   const sp=spots[Number(act.slice(11))]
   if(sp){resume();p.set(sp[1],0,sp[2]);setPin(null)}
  }else if(act==='resume')resume()
  else if(act==='menu')mainMenu()
  else if(act==='fullscr')fullscreen?.()
  else if(act==='school'){resume();startSchool()}
  else if(act==='board'){resume();daily.board()}
  else if(act==='range'){resume();openRange()}
  else if(act==='prefs')openPrefs()
  else if(act==='help')openHelp()
  else if(act.startsWith('story:')){resume();launchStory(Number(act.slice(6)))}
  else if(act.startsWith('job:')){resume();daily.startJob(Number(act.slice(4)))}
  else if(act.startsWith('buyhome:')){daily.buySafehouse(act.slice(8));render(false)}
  else if(act.startsWith('gohome:')){resume();daily.travelSafehouse(act.slice(7))}
  else if(act.startsWith('switch:')){resume();daily.switchHero(Number(act.slice(7)))}
  else if(act.startsWith('meet:')){resume();duo.meetup(p,daily.life,Number(act.slice(5)))}
  else if(act.startsWith('trk:')){radioCtrl.playTrack(Number(act.slice(4)));render(false)}
  else if(act.startsWith('stn:')){radioCtrl.setStation(Number(act.slice(4)));render(false)}
 }

 return {
  open(tab='map'){
   curTab=tab;selIdx=0;selectedSpot=-1
   if(tab==='map'){mapView.panX=0;mapView.panZ=0;mapView.zoom=1.0}
   playUI('open')
   render(true)
  },
  stepTab(dir){
   const i=(TABS.indexOf(curTab)+dir+TABS.length)%TABS.length
   curTab=TABS[i];selIdx=0;playUI('tab');render(true)
  }
 }
}
