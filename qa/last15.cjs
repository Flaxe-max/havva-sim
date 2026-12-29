const fs=require('fs')
function edit(f,fn){let path='src/'+f,s=fs.readFileSync(path,'utf8');fs.writeFileSync(path,fn(s))}
edit("stories.js",s=>s.replace("function dog(){","export function dog(){"))
edit("response.js",s=>"import {dog} from './stories'\n"+s.replace(' const units=[]',` const units=[],canine=dog()
 part(canine.body,0,.406,0,.35,.31,.38,0x192849)
 state.dog=canine.root`).replace('state.count=0','state.count=0;canine.root.visible=false').replace('const high=state.stars===3',`const high=state.stars===3
  const mate=units.find(u=>u.live&&!u.agent.dead)
  canine.root.visible=!!mate&&!ride
  if(canine.root.visible){
    const q=mate.agent.root.position
    canine.root.position.set(q.x+.87,.03,q.z+.34)
    canine.root.rotation.y=mate.agent.root.rotation.y
    canine.legs.forEach(l=>l.g.rotation.x=l.s*Math.sin(t*11)*.55)
    canine.tail.rotation.y=.47*Math.sin(t*9)
    if(canine.root.position.distanceTo(p)<5)state.lastSeen=p.clone()
  }`))
edit("people.js",s=>s.replace("export function actors(t,focus){","export function actors(t,focus,hour=12){").replace("if(npc.manual)continue", "if(npc.manual)continue\n if(npc.len&&!npc.kind&&!npc.down){const shift=Math.floor(npc.q)%3;if(hour<6+shift||hour>20+shift){npc.root.visible=false;continue}}"))
edit("city.js",s=>s.replace("function updateCity(t,focus)","function updateCity(t,focus,hour)").replace("actors(t,focus)","actors(t,focus,hour)"))
edit("main.js",s=>s.replaceAll("updateCity(t,p)","updateCity(t,p,clock/60)").replace("if(k==='KeyC'&&!boarding&&!street.heat&&!ride)","if(k==='KeyC'&&!boarding&&!street.heat&&!ride&&!mall.active)").replace("read:()=>({ride,free})","read:()=>({ride,free,inMall:mall.active})"))
edit("life.js",s=>s.replace("import {clamp,draw,scene,camera}", "import {clamp,draw,scene,camera,part,rounded,group}")
.replace(" const $=id=>",` const kit=group(person.bones.Spine2||person.root)
 part(kit,0,.02,-.179,.33,.37,.133,0x26364c)
 part(kit,0,-.041,-.25,.275,.166,.052,0xc17a39)
 for(let dir of [-1,1])part(kit,.14*dir,.083,0,.037,.045,.365,0x374455)
 const hair=group(person.bones.Head||person.root)
 rounded(hair,0,.176,-.154,.27,.223,.25,0x482927)
 const ink=part(person.bones.RightHand||person.root,0,.054,-.032,.035,.039,.016,0x131f2a)
 function look(){
  kit.visible=!!life.bag||!!(life.second&&read().free)
  hair.visible=!!life.bun||!!(life.second&&read().free)
  ink.visible=!!life.ink
 }
 look()
 function crew(){
  const send=(person,seconds,pay)=>{
   if(life.pending)return finish('Önce ekip arkadaşının dönmesini bekle.')
   if(life.trust<5)return finish('Önce bir iş bitir ve güven kazan.')
   life.pending={person,seconds,pay};finish(person+' işe başladı.')
  }
  menu('Ekip',life.pending?life.pending.person+'   /   '+Math.ceil(life.pending.seconds)+' sn':'Güven '+life.trust+'   •   Tamamlanan ekip işi '+(life.crewJobs||0),[
   ['Cem • Paket teslimi',()=>send('Cem',44,24)],
   ['Ece • Röportaj',()=>send('Ece',65,36)],
   ['Defne • Baskı',()=>send('Defne',32,15)]
  ])
 }
 const $=id=>`)
.replace("if(!read().free||active", "if(read().inMall||!read().free||active")
.replace("const rows=[['İş panosu',board]", "const rows=[['İş panosu',board],['Ekibi yönet',crew],['Görünüm',()=>menu('Görünüm','Aksesuarlar',[['Çanta tak / çıkar',()=>{life.bag=!life.bag;finish('Çanta değişti.')}],['Topuz ekle / kaldır',()=>{life.bun=!life.bun;finish('Saç değişti.')}],['El dövmesi',()=>{life.ink=!life.ink;finish('Desen değişti.')} ]])]")
.replace("elapsed+=dt",`look()
  if(life.pending&&(life.pending.seconds-=dt)<=0){
   const {person,pay}=life.pending;life.pending=null;life.crewJobs=(life.crewJobs||0)+1;life.trust=cap(life.trust+1);wallet.balance+=pay;save();toast(person+' döndü   •   +'+pay+' ₺')
  }
  elapsed+=dt`))
edit('../package.json',s=>s.replace("node qa/jobs.cjs","node qa/jobs.cjs && node qa/touch.cjs"))

