const pw=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:960,height:540},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message)})
  await p.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
  await p.waitForFunction(()=>window.test)
  const key=k=>p.keyboard.press(k),warp=(x,z)=>p.evaluate(([x,z])=>test.teleport(x,z),[x,z])
  const choose=async n=>p.evaluate(n=>{
   const btn=[...document.querySelectorAll('#box button')].find(b=>b.innerText.includes(n))
   if(!btn)throw Error('Button not found: '+n+' in:\n'+document.querySelector('#box').innerText)
   btn.click()
  },n)

  // 1. GTA-style smooth switch & İkbal dedicated 3D model
  await p.click('#freeBtn')
  await p.waitForTimeout(200)
  await key('c')
  const swStart=await p.evaluate(()=>({second:test.daily.life.second,isSecond:test.person.isSecond,active:!!test.heroSwitch,bones:Object.keys(test.person.bones).filter(k=>['Hips','Spine2','Neck','Head','LeftArm','RightHand'].includes(k))}))
  assert.equal(swStart.second,true)
  assert.equal(swStart.isSecond,true)
  assert.equal(swStart.active,true)
  assert.equal(swStart.bones.length,6)
  // Step to mid-flight sky swoop and capture screenshot
  await p.evaluate(()=>{for(let i=0;i<24;i++)test.frame(.05)})
  const midAlt=await p.evaluate(()=>test.heroSwitch&&document.getElementById('switchBanner').hidden===false)
  assert.equal(midAlt,true)
  await p.screenshot({path:'qa/switch_sky.jpg',quality:88})
  // Complete smooth landing onto İkbal
  await p.evaluate(()=>{for(let i=0;i<30;i++)test.frame(.05)})
  assert.equal(await p.evaluate(()=>test.heroSwitch),null)
  await p.waitForTimeout(200)
  await p.screenshot({path:'qa/ikbal.jpg',quality:90})
  // Switch back to Havva cleanly
  await key('c')
  await p.evaluate(()=>{for(let i=0;i<55;i++)test.frame(.05)})
  assert.equal(await p.evaluate(()=>test.person.isSecond),false)

  // 2. Gece Kulübü (NEON 06)
  await warp(88,281);await key('e');await choose('Kulübe gir')
  await p.waitForTimeout(300)
  assert(await p.evaluate(()=>test.p.z>287))
  await p.screenshot({path:'qa/club.jpg',quality:90})
  await key('e');await choose('Enerji');
  await key('e');await choose('Dışarı çık')
  assert(await p.evaluate(()=>test.p.z<286))

  // 3. Suç Ağı / Polatlı Ağı
  await key('l');await choose('Polatlı Ağı');await choose('Sanayi Atölyesi')
  assert.equal(await p.evaluate(()=>test.daily.life.net.nodes.sanayi),true)
  await key('l');await choose('Polatlı Ağı');await choose('Çarşı Bağlantısı')
  assert.equal(await p.evaluate(()=>test.daily.life.net.nodes.carsi),true)
  await p.evaluate(()=>{test.daily.life.net.timer=.02;test.daily.tick(.05)})
  assert(await p.evaluate(()=>test.daily.life.net.vault>=42))

  // 4. Plaka değiştirme, kapatma ve plaka APB araması
  await warp(-5,7);await key('f');await p.evaluate(()=>test.step(.05,30))
  const origPlate=await p.evaluate(()=>test.rides[0].plate)
  assert(/^06 PLT \d+$/.test(origPlate))
  await p.evaluate(()=>{test.street.wantedPlate=test.rides[0].plate;test.street.wantedModel=test.rides[0].name;test.street.apbTime=60})
  await warp(-140,281);await key('e');await choose('Plakayı kapat')
  assert.equal(await p.evaluate(()=>test.daily.life.gear[0].plateHidden),true)
  await key('e');await choose('Plaka değiştir')
  const newPlate=await p.evaluate(()=>({plate:test.rides[0].plate,apb:test.street.wantedPlate,hidden:test.daily.life.gear[0].plateHidden}))
  assert.notEqual(newPlate.plate,origPlate)
  assert.equal(newPlate.apb,null)
  assert.equal(newPlate.hidden,false)
  // Test APB spotting when plate matches near cruiser
  await warp(0,136)
  await p.evaluate(()=>{
   test.rides[0].speed=0;test.rides[0].root.position.set(0,.033,136)
   test.street.wantedPlate=test.rides[0].plate;test.street.wantedModel=test.rides[0].name;test.street.apbTime=60
   test.street.cop.root.position.set(5,.033,136);test.frame(.05)
  })
  assert(await p.evaluate(()=>test.street.heat>0))
  await p.evaluate(()=>{test.ops.clear();test.rides[0].speed=0;test.rides[0].root.position.set(0,.033,136)})
  // Exit vehicle
  await key('f');await p.evaluate(()=>test.step(.05,30))
  assert.equal(await p.evaluate(()=>test.status.ride),undefined)

  // 5. Çöp konteynerinde saklanma
  await warp(56,152.5)
  await p.evaluate(()=>{test.street.heat=16;test.street.search=true;test.street.cop.root.position.set(10,.033,152)})
  await key('e')
  assert(await p.evaluate(()=>test.street.hidden&&test.street.hidden.stealth&&!test.person.root.visible))
  const hBefore=await p.evaluate(()=>test.street.heat)
  await p.evaluate(()=>{for(let i=0;i<20;i++)test.frame(.05)})
  const hAfter=await p.evaluate(()=>test.street.heat)
  assert(hAfter<hBefore-3,'Heat should drain quickly while stealth hiding')
  await key('e')
  assert(await p.evaluate(()=>!test.street.hidden&&test.person.root.visible))

  // 6. Kıyafet değiştirerek aranma düşürme
  await p.evaluate(()=>{test.street.heat=12;test.street.search=true;test.street.wantedOutfit=test.daily.outfitSig()})
  await key('l');await choose('Çanta')
  assert.equal(await p.evaluate(()=>test.street.heat),0)

  // 7. Tanık ihbarı ve durdurma
  await warp(40,145)
  const triggered=await p.evaluate(()=>{
   const ok=test.ops.triggerWitness(test.p,'Test olayı')
   if(ok){const q=test.street.witness.npc.root.position;test.teleport(q.x,q.z+1.5)}
   return ok
  })
  assert.equal(triggered,true)
  const trustBefore=await p.evaluate(()=>test.daily.life.trust)
  await key('e');await choose('Sakinleştir')
  assert.equal(await p.evaluate(()=>test.street.witness),null)
  assert.equal(await p.evaluate(()=>test.daily.life.trust),trustBefore+1)
  // Let a second witness expire and call police
  await p.evaluate(()=>{
   const ok=test.ops.triggerWitness(test.p,'İkinci olay')
   if(!ok)throw Error('Second witness did not trigger')
   test.street.witness.timer=.03;test.frame(.05)
  })
  assert(await p.evaluate(()=>test.street.heat>0))

  assert.deepEqual(errors,[])
  console.log('PASS features (İkbal 3D + GTA switch + NEON 06 + Network + Plate APB/Swap + Hideout + Disguise + Witness)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
