const fs=require('fs')
function edit(f,fn){let path='src/'+f,s=fs.readFileSync(path,'utf8');fs.writeFileSync(path,fn(s))}
edit("life.js",s=>s.replace("function hub(){",`function trunk(v){
  if(!v||v.passenger||v.bike)return toast('Bir otomobilin yanında dur.')
  if(Math.abs(v.speed)>1)return toast('Önce dur.')
  const a=stats(v)
  menu('Bagaj',a.cargo?'Bagajda bir erzak kutusu var.':'Boş • Bir kutu alır.',[
   [a.cargo?'Kutuyu çıkar ve erzağı kullan':'Erzak kutusu yükle  /  6 ₺',()=>buy(a.cargo?0:6,()=>{if(a.cargo)eat();a.cargo=!a.cargo},a.cargo?'Erzak alındı.':'Kutu yüklendi.')]])
 }
 function style(v,a){
  if(a.styled===String(a.rim)+a.shade)return
  a.styled=String(a.rim)+a.shade
  if(a.rim)for(const hub of v.wheels)hub.traverse(o=>{
    if(o.isMesh&&o.material.metalness>.35){if(!o.userData.rim){o.material=o.material.clone();o.userData.rim=true}o.material.color.set(a.rim)}
  })
  if(a.shade)v.body.traverse(o=>{if(o.material?.transparent&&o.material.isMeshPhysicalMaterial){if(!o.userData.glass){o.material=o.material.clone();o.userData.glass=true}o.material.opacity=a.shade}})
 }
 function hub(){`).replace("if(ring>0)rows.unshift",`const v=read().ride
  if(v&&!v.passenger&&stats(v).fuel<10)rows.unshift(['Yol yardımı   /   15% yedek yakıt',()=>buy(0,()=>stats(v).fuel=15,'Servise ulaşmak için yedek yakıt verildi.')])
  if(ring>0)rows.unshift`).replace("if(a.flat)v.body.rotation.z+=.012",`style(v,a)
  if(v.wheels[0])v.wheels[0].parent.scale.y=a.flat?.65:1
  if(a.flat)v.body.rotation.z+=.005`).replace("['Gövde rengi'",`['Jant ve cam',()=>menu('Görünüm','Parça başına 10 ₺',[
    ['Bronz jant',()=>buy(10,()=>a.rim='#d79a52','Bronz jant takıldı.')],['Gümüş jant',()=>buy(10,()=>a.rim='#c5cbd0','Gümüş jant takıldı.')],
    ...v.bike?[]:[['Koyu cam',()=>buy(10,()=>a.shade=.95,'Film uygulandı.')],['Açık cam',()=>buy(10,()=>a.shade=.37,'Film söküldü.')]]
   ])],
   ['Gövde rengi'`).replace('return {hub,tick','return {hub,trunk,tick')
.replace("if(active===1||active===3){",`if(active===3&&!stage&&v&&stats(v).fuel<30)return toast('Start için en az %30 yakıt gerekli.')
  if(active===1||active===3){`)
.replace("if(elapsed>12){save();elapsed=0}", "if(elapsed>12){save();elapsed=0}")
.replace("if(nearby", "if(nearby")
.replace("function start(i){","function start(i){\n  if(read().ride?.passenger)return finish('Yolculuğu tamamla.')")
.replace("if(!life.room)return", "if(read().ride)return toast('Önce araçtan in.')\n  if(!life.room)return")
.replace("if(active===2&&stage<2)", "if(active===2&&stage<2)")
.replace("if(snap)", "if(snap)")
.replace("if(event!==null&&dist(event)<5)", "if(event!==null&&dist(event)<5)")
.replace("const [title,who,,,]", "const [title,who]")
.replace("if(!stage){car=v;", "if(!stage){car=v;")
.replace("if(active===4&&stage===2)", "if(active===4&&stage===2)"))
edit("main.js",s=>s.replace("if(k==='KeyV'&&ride)", "if(k==='KeyB'&&!boarding&&!street.heat)daily.trunk(ride||nearest())\n if(k==='KeyV'&&ride)").replace("['Şehir hayatı / Radyo'", "['Bagaj','B'],['Şehir hayatı / Radyo'").replace("if(busy())return", "if(daily.active&&!v)return 'İş sırasında şoför çağıramazsın.'\n if(busy())return").replace("if(ride?.passenger)prompt=", "if(ride?.passenger)prompt=").replace("if(k==='KeyL'", "if(k==='KeyL'").replace("if(k==='KeyT')openPhone()", "if(k==='KeyT')openPhone()"))
edit('streets.js',s=>s.replace("state.stars=state.heat>18?2:1",`state.stars=state.heat>25?3:state.heat>18?2:1
  let seen=dist<42
  let watcher=state.foot?state.officer.root.position:pos
  for(let i=1;seen&&i<dist;i+=1.25)if(hits(watcher.x+(p.x-watcher.x)*i/dist,watcher.z+(p.z-watcher.z)*i/dist,.08,1.4))seen=false
  if(seen){state.lastSeen=p.clone();state.blind=0}
  else{state.blind=(state.blind||0)+dt;state.heat=Math.max(.001,state.heat-dt*.4)}
  state.search=!seen`).replace("chase=.66;route=path(pos.x,pos.z,[p.x,p.z])", "const to=state.lastSeen||p;chase=.66;route=path(pos.x,pos.z,[to.x,to.z])").replace("car.driver.visible=true;state.shots=0", "car.driver.visible=true;state.shots=0;state.lastSeen=p.clone()").replace("prefs.easy?11:17","(prefs.easy?11:17)+(state.stars-1)*1.35").replace("state.foot?'   YAYA   ':'   '","state.search?'   ARANIYOR   ':state.foot?'   YAYA   ':'   '"))

