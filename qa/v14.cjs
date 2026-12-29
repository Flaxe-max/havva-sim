const fs=require('fs')
function edit(f,fn){let path='src/'+f,s=fs.readFileSync(path,'utf8');fs.writeFileSync(path,fn(s))}
edit('mall.js',s=>s.replace("30,'flag']","30,'flag'],['Son Durak',-140,281,'gear'],['Çatı Katı',-40,281,'bag'],['Banka',45,281,'cart'],['Spor',130,281,'target']"))
edit('city.js',s=>s.replace(' for(let i=0;i<160;i++)tree',` for(let [x,title,color] of [[-140,'SON DURAK   /   SERVİS',0xb64628],[-40,'ÇATI KATI',0x31586c],[45,'POLATLI BANK',0x296253],[130,'SPOR 06',0x484c67]]){
 building(x,292,25,10,7);box(x,3.5,292,25,7,10,color)
 box(x,4.95,286.8,25,.4,1,white)
 for(let k=-4;k<=4;k++)box(x+k*2.62,2.3,286.89,2.45,4.4,.3,glass)
 label(title,x,5.95,286.85,17,1.39,'#122636','#ffe6ae',PI,116)
 if(x===-140){
 box(x,4.8,282,21,.33,10,color)
 for(let d of [-1,1]){post(x+d*8,2.36,281,.42,4.72,.42,white);box(x+d*7,1,281,1.3,2,1,color);box(x+d*7,1.47,280.46,1,.48,.1,steel)}
 }
 }
 for(let i=0;i<160;i++)tree`).replace("tree(rand()*535-260,rand()<.5?-62:287,1+rand()*.8,true)","{let x=rand()*535-260,z=rand()<.5?-62:287,s=1+rand()*.8;if(z<0||[-140,-40,45,130].every(a=>Math.abs(x-a)>16))tree(x,z,s,true)}"))
edit('index.html',s=>s.replace('V 1.3','V 1.4').replace('<div id="pickup"','<div id="life"></div><div id="pickup"'))
edit('interface.html',s=>s+`<style>#life{position:absolute;top:11%;left:50%;transform:translateX(-50%);font:16px BC;letter-spacing:.45px;background:#101d2fce;padding:5px 12px;border-bottom:2px solid #74d5bb;white-space:nowrap}.shelf{height:65px;background:radial-gradient(ellipse at top,#ffdb7d85,transparent),repeating-linear-gradient(90deg,#6b3e25 0 10px,#a43f3b 11px 27px,#416378 28px 46px,#edcf97 47px 58px);border:6px solid #714e3c}#display .daily{background:#152830;color:white;padding:12px;justify-content:center;margin-top:14px}#display .daily:hover{background:#326152}</style>`)
edit('phone.js',s=>s.replace("openMap,sound)","openMap,sound,life)").replace("Harita</button></div>","Harita</button></div><button class=\"daily\" data-app=\"life\">Şehir hayatı   /   İş panosu</button>").replace("if(k==='back')back()","if(k==='life')life.hub();else if(k==='back')back()"))
edit('main.js',s=>"import {cityLife} from './life'\nlet daily\n"+s
.replace("service=transport(toast,sound)","daily=cityLife({wallet,p,modal,resume,toast,save:updateWallet,sound,read:()=>({ride,free}),time:m=>clock=(clock+m)%1440,person});service=transport(toast,sound)")
.replace("resume();mapToggle()},sound)","resume();mapToggle()},sound,daily)")
.replaceAll("service.reset();ops.reset()", "daily.cancel();service.reset();ops.reset()")
.replace("if(kind==='food')street.health=100","if(kind==='food'){street.health=100;daily.eat()}\n    daily.remember()")
.replace("if(ride||boarding||jump>.1)return toast('Telefonu yaya olarak kullanabilirsin.')","if(boarding||jump>.1||ride&&Math.abs(ride.speed)>1)return toast('Telefon için dur.')")
.replace("$('travel').hidden=!spot", "$('travel').hidden=daily.active||!spot")
.replace("function interact(){","function interact(){\n if(boarding||ride&&Math.abs(ride.speed)>1)return\n const action=daily.nearby();if(action&&!street.heat&&(free||!goal()||dist(...goal())>3.3))return action[1]()")
.replace("if(Math.abs(v.speed)>4)sound","daily.crash(v);if(Math.abs(v.speed)>4)sound")
.replace("if(brake||!forward)s=", "const stats=daily.vehicle(v,dt);if(!stats.fuel)forward=0\n if(brake||!forward)s=")
.replace("brake?21:3.3","brake?21+stats.brakes*4:3.3").replace("bike?10:7.7","(bike?10:7.7)*(1+stats.engine*.12)").replace("v.speed=clamp(s,-6,bike?23:28)","v.speed=clamp(s,-6,(bike?23:28)*(stats.flat?.48:1)*(1-stats.damage*.004+stats.engine*.08))")
.replace("v.yaw+=v.turn*clamp","v.yaw+=v.turn*(1+stats.tires*.08-ambience.rain*.14)*clamp")
.replace("?5.36:1.89","?(daily.tired?3:5.36):1.89")
.replace("if(ride?.passenger)prompt=", "const extra=daily.nearby()\n if(extra&&!street.heat&&(free||!goal()||dist(...goal())>3.3))prompt='<kbd>E</kbd> '+extra[0]\n else if(ride?.passenger)prompt=")
.replace("if(k==='KeyT')openPhone()", "if(k==='KeyL'&&!boarding&&!street.heat&&(!ride||Math.abs(ride.speed)<1))daily.hub()\n if(k==='KeyV'&&ride)daily.radio()\n if(k==='KeyT')openPhone()")
.replace("crowd(p,t,dt)","crowd(p,t,dt,clock)").replace("updatePlayer(dt);mallStep","daily.tick(dt);updatePlayer(dt);mallStep")
.replace("window.test={get pin", "window.test={daily,get pin")
.replace("['Şehir hikâyeleri','J']", "['Şehir hayatı / Radyo','L / V'],['Şehir hikâyeleri','J']"))
edit("streets.js",s=>s.replace("crowd(p,t,dt){","crowd(p,t,dt,clock){").replace('const count=prefs.density?18:9','const hour=clock/60,count=Math.ceil((prefs.density?18:9)*(hour<6||hour>=23?.44:hour>=7&&hour<10||hour>=16&&hour<20?1:.78))'))
edit("weather.js",s=>s.replace("const hour=(time/60)%24", "const outage=time>=1300&&time<1325&&prefs.weather!==1\n const hour=(time/60)%24").replace("material.emissiveIntensity=night*","material.emissiveIntensity=outage?0:night*").replace("pool.visible=night>.06","pool.visible=!outage&&night>.06").replace("let storm=0","let wetRoad=0,storm=0").replace("for(let material of roads)material.roughness=.91-.64*ambience.rain","wetRoad=Math.max(wetRoad-dt*.016,ambience.rain);for(let material of roads)material.roughness=.91-.64*wetRoad"))
edit("../desktop/Host.cs",s=>s.replace("1.3.0.0","1.4.0.0"))
edit("../package.json",s=>s.replace("1.3.0","1.4.0").replace("node qa/light.cjs","node qa/light.cjs && node qa/life.cjs"))

