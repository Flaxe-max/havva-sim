const fs=require('fs')
function edit(f,fn){let path='src/'+f,s=fs.readFileSync(path,'utf8');fs.writeFileSync(path,fn(s))}
edit('../qa/jobs.cjs',s=>s.replace("balance),305","balance),315"))
edit("city.js",s=>"import {shore} from './outskirts'\n"+s.replace('town();batch()', 'town();shore(block);batch()'))
edit("main.js",s=>"import {rural,shoreAction,boatStep,dock} from './outskirts'\n"+s
.replaceAll('daily.cancel();service.reset()', 'if(rural.aboard)dock(p);daily.cancel();service.reset()')
.replace("function interact(){",`function interact(){
 if(!ride&&!street.heat&&shoreAction(p)){
  if(rural.aboard){dock(p);toast('İskeleye döndün.')}
  else{ops.equip(-1);rural.aboard=true;service.reset();velocity.setScalar(0);jump=vy=0;toast('Deniz motosikleti   /   E ile dön')}
  return
 }`)
.replace("service.tick(dt)","boatStep(p,t,dt,-side,forward);if(rural.aboard){face=rural.boat.rotation.y;heading=turnTo(heading,face-PI,1-Math.exp(-dt*5));person.root.position.copy(p);person.root.position.y-=.21;person.root.rotation.set(0,face,0);person.update(dt,0,{bike:true,turn:0},1,0);return}\n service.tick(dt)")
.replace("if(hits(x,z,r)||mallHit", "if((x>216&&x<274&&z>194&&z<254)||hits(x,z,r)||mallHit")
.replace("if(extra&&!street.heat", "if(!ride&&shoreAction(p))prompt='<kbd>E</kbd> '+(rural.aboard?'İskeleye dön':'Deniz motosikletine bin')\n else if(extra&&!street.heat")
.replace("if(k==='KeyJ'&&", "if(rural.aboard&&!['KeyW','KeyS','KeyA','KeyD','KeyE','Escape','KeyP'].includes(k))return\n if(k==='KeyJ'&&")
.replace("if(street.heat)return toast('Önce takibi bitir.')\n if((ride", "if(rural.aboard)return toast('Önce iskeleye dön.')\n if(street.heat)return toast('Önce takibi bitir.')\n if((ride")
.replace("hidden=daily.active||!spot","hidden=rural.aboard||daily.active||!spot")
.replace("window.test={daily", "window.test={rural,daily"))
edit('life.js',s=>s.replace("...life.history", "...life.history").replace("map(i=>[spots[i][0],()=>pin(i)]))", "map(i=>[spots[i][0],()=>pin(i)]).concat([['Gölet • İskele',()=>{setPin([215,224]);resume()}]]))")
.replace("if(dist(12)<9)",`if(Math.hypot(p.x-244,p.z-172)<5)return ['Gizli garaj',()=>{
   const v=read().ride
   if(v&&!v.passenger){life.garage={name:v.name,bike:v.bike,data:{...stats(v)}};finish('Araç kaydı saklandı.')}
   else if(life.garage){const car=rides.find(o=>o.bike===life.garage.bike);Object.assign(stats(car),life.garage.data);car.root.position.set(239,.033,172);car.speed=0;finish('Garaj kaydı teslim edildi.')}
   else finish('Garajı keşfettin. Bir araçla gel.')
  }]
  if(dist(12)<9)`))
edit('vehicles.js',s=>s.replace('for(let i=0;i<18;i++){',`for(let [idx,name,x,z] of [[0,'Minibüs',-28,228],[1,'Kamyonet',196,134]]){
   const v=vehicle(false,x,z,PI/2,idx?0x9f6938:0xe4dec4)
   v.name=name;v.body.scale.z=idx?1.1:1.22
   if(!idx){
    part(v.body,0,1.48,-.59,1.83,1.22,3,0xe4dec4)
    for(let s of [-1,1])for(let j=0;j<3;j++)part(v.body,s*.923,1.53,-1.61+j*.95,.04,.67,.81,0x264354)
    part(v.body,0,1.53,-2.106,1.61,.64,.04,0x253844)
    part(v.body,0,1.94,.92,1.72,.28,.08,0xe8b94f)
   }else{
    for(let s of [-1,1])part(v.body,.86*s,1.15,-1.59,.11,.56,1.36,0x9f6938)
    part(v.body,0,1.15,-2.16,1.8,.57,.11,0x9f6938)
    part(v.body,0,1.02,-1.67,1.64,.05,.94,0x28262b)
   }
 }
 for(let i=0;i<18;i++){`))
edit("phone.js",s=>s.replace("(v.bike?'Motosiklet':'Otomobil')","v.name").replace("(v.bike?'Spor':'Sedan')","(i>6?v.name:v.bike?'Spor':'Sedan')"))

