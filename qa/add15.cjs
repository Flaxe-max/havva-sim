const fs=require('fs')
function edit(f,fn){let path='src/'+f,s=fs.readFileSync(path,'utf8');fs.writeFileSync(path,fn(s))}
edit('city.js',s=>"import {apartment as flat} from './flat'\n"+s.replace('building(x,292,25,10,7);box(x,3.5,292,25,7,10,color)',"if(x===-40){flat(wall,block);footprints.push([x,292,25,10])}else{building(x,292,25,10,7);box(x,3.5,292,25,7,10,color)}"))
edit('streets.js',s=>"import {homeZone} from './flat'\n"+s.replace("safe=(x,z)=>","safe=(x,z)=>homeZone(x,z)||"))
edit('main.js',s=>"import {homeZone,extras} from './flat'\n"+s.replace("if(mall.active||p.z<","if(homeZone(p.x,p.z)||mall.active||p.z<").replace("function toggleRide(){", "function toggleRide(){\n if(homeZone(p.x,p.z))return").replace("if((mall.active&&","if(homeZone(p.x,p.z)&&q.y>3.72||(mall.active&&").replace("climate(clock,t,dt,mall.active", "extras.visible=!!daily.life.decor;climate(clock,t,dt,homeZone(p.x,p.z)||mall.active")
.replace("time:m=>clock=(clock+m)%1440,person", "time:m=>clock=(clock+m)%1440,go:(x,z,yaw)=>{ops.equip(-1);service.reset();velocity.setScalar(0);jump=vy=0;heading=yaw;face=yaw+PI;p.set(x,0,z);pitch=.12;cut=0;setPin(null)},person")
.replace("o.material.userData.tint.value.set(wallet.top)", "o.material.userData.tint.value.set(free&&wallet.life?.second?'#268989':wallet.top)")
.replace("start();free=true;", "start();free=true;updateWallet();")
.replace("clearWorld()\n movie.place", "clearWorld();updateWallet()\n movie.place")
.replace("game=free=false;velocity", "game=free=false;updateWallet();velocity")
.replace("if(k==='KeyL'","if(k==='KeyC')daily.switchHero()\n if(k==='KeyL'")
.replace("if(!ride&&v.passenger", "if(!ride&&v.passenger")
.replace("show('hud');toast('M   /   Haritadan bir konum seç')","show('hud');toast(mobile?'Map   /   Bir konum seç':'M   /   Haritadan bir konum seç')")
.replace("if(name!=='hud')amb", "if(name!=='hud'&&window.speechSynthesis?.speaking)window.speechSynthesis.cancel()\n if(name!=='hud')amb"))
edit('life.js',s=>"import {homeZone} from './flat'\nimport {prefs} from './weather'\n"+s.replace('read,time,person,apply','read,time,person,go')
.replace("function home(){",`function switchHero(){
  if(!read().free||active!==null||read().ride||street.heat||homeZone(p.x,p.z))return finish('Karakteri serbest dolaşımda, işler arasında değiştir.')
  life.positions??=[[155,194],[-140,107]]
  life.positions[life.second?1:0]=[p.x,p.z]
  life.second=!life.second
  go(...life.positions[life.second?1:0],0)
  finish(life.second?'Defne   /   Daha uzun teslimat süresi':'Havva   /   Daha çok iş geliri')
 }
 function home(){`)
.replace("['Sekiz saat uyu'",`[homeZone(p.x,p.z)?'Dışarı çık':'Daireye gir',()=>{if(homeZone(p.x,p.z))go(-40,283,0);else go(-40,289,Math.PI);resume()}],
   ['Sekiz saat uyu'`)
.replace("if(dist(13)<5)", "if(homeZone(p.x,p.z)||dist(13)<5)")
.replace("if(radio&&(ad-=dt)<=0){ad=14;toast(radio===1?",`if(radio&&(ad-=dt)<=0){
   ad=14
   const speech=window.speechSynthesis,voice=speech?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith('tr'))
   if(voice&&prefs.volume>0){
    const line=new SpeechSynthesisUtterance(radio===1?'Ova FM trafik bülteni. Gar önünde trafik ağır.':'Sıfır altı Radyo. Son Durak oto yıkamada araç yıkama dört lira.')
    line.lang='tr-TR';line.voice=voice;line.volume=prefs.volume/100;speech.speak(line)
   }
   toast(radio===1?`)
.replace("const prize=ok?jobs[active][3]:0","const prize=ok?jobs[active][3]+(life.second?0:10):0")
.replace("left=jobs[active][4]","left=jobs[active][4]*(life.second?1.35:1)")
.replaceAll("finish(life.ending)", "life.endings??={};life.endings[life.second?'Defne':'Havva']=life.ending;finish(life.ending)")
.replace("if(life.done===31)", "if(life.done===31&&life.second)rows.push(['Defne’nin finali',()=>{life.ending=life.trust>=20?'Defne kendi fotoğraf atölyesini açtı.':'Defne ilk sergisini parkta açtı.';life.endings??={};life.endings.Defne=life.ending;finish(life.ending)}]);if(life.done===31)")
.replace("const rows=[['İş panosu',board]", "const rows=[['İş panosu',board],[life.second?'Havva’ya geç':'Defne’ye geç',switchHero]")
.replace("menu('Şehir hayatı',status", "menu(read().free&&life.second?'Defne':'Havva',status")
.replace("return {hub,trunk", "return {hub,switchHero,trunk")
.replace("radio(){radio=", "radio(){window.speechSynthesis?.cancel();radio=")
.replace("life.food=cap(life.food-dt", "life.food=cap(life.food-dt"))
edit('../qa/life.cjs',s=>s.replace('balance),305','balance),315'))

