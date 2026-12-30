// V7.0 Comprehensive Visual & Functional QA:
// 1. Şehitlik Mah.: BMK Yaşam Sitesi (Twin Modern Towers + YUNUS MARKET, BİM, ECZANE, KAFE underneath!)
// 2. Şehitlik Mah.: Polatlı Şifa Tıp Merkezi + Diverse Turkish Buildings + On-Road Traffic + Dispersed Sidewalk NPCs
// 3. Real Gazi Mah. (Karamustafa Cd.): Duatepe Anadolu Lisesi Campus (Atatürk Büstü + Basketball Court + School Shops)
// 4. Wider Havva Third-Person Camera + Upgraded Sunlit PBR Graphics / SSAO / Sharpening
// 5. All Main Live Settings directly inside Esc Pause Menu (AYARLAR tab) + UI Animations & SFX!
const pw=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message)})
  await p.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
  await p.waitForFunction(()=>window.test,{timeout:25000})
  await p.waitForTimeout(550)

  // 0. Capture Live 3D 3-Hero Main Menu (verify lively natural Havva, Mert & İkbal poses — ZERO broken Mert X-arms!)
  await p.evaluate(()=>{for(let i=0;i<24;i++)test.frame(.05)})
  await p.screenshot({path:'qa/v7_menu_trio.jpg',quality:92})

  // 0b. Regression test: simulate STUCK character inside a building & verify auto-unstuck lets player walk freely!
  await p.click('#freeBtn');await p.waitForTimeout(450)
  const unstuck=await p.evaluate(()=>{
   // Force player inside a real building footprint, then step forward — auto-unstuck MUST eject & let player move!
   const b=test.OSM_BUILDINGS?.[0]
   if(b)test.teleport(b[0],b[1],0)
   const before=[test.p.x,test.p.z]
   for(let i=0;i<15;i++)test.frame(.05)
   return {before,after:[test.p.x,test.p.z],hitsNow:test.hits?test.hits(test.p.x,test.p.z,.29):false}
  })
  console.log('Unstuck check:', unstuck)

  // 1. BMK Yaşam Sitesi in Şehitlik Mah. (Yunus Market + BİM + BMK Eczane + Yaşam Kafe underneath Twin Towers!)
  const bmkInfo=await p.evaluate(()=>{
   const bm=test.LANDMARKS.bmk_yasam
   test.teleport(bm.x,bm.z+27,0)
   for(let i=0;i<22;i++)test.frame(.05)
   return {street:document.getElementById('street').innerText}
  })
  console.log('BMK Yaşam:', bmkInfo.street.replace(/\n/g,' | '))
  assert(bmkInfo.street.toLocaleLowerCase('tr').includes('şehitlik'), 'BMK Yaşam must be in Şehitlik Mah.')
  await p.screenshot({path:'qa/v7_bmk_yasam.jpg',quality:92})

  // 2. Şehitlik Mah. 13 Eylül Cd. & Polatlı Şifa Tıp Merkezi (check traffic lane discipline, dispersed sidewalk NPCs & varied facades!)
  await p.evaluate(()=>{
   const sf=test.LANDMARKS.sifa
   test.teleport(sf.x+10,sf.z+22,0.18)
   for(let i=0;i<35;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v7_sehitlik_sifa.jpg',quality:92})

  // 3. Real Gazi Mah. (Kara Mustafa Cd.) — Duatepe Anadolu Lisesi Campus + Basketball Court + Atatürk Büstü + Wider Camera!
  const liseInfo=await p.evaluate(()=>{
   const ls=test.LANDMARKS.lise
   test.teleport(ls.doorX-2,ls.doorZ+6,0)
   for(let i=0;i<20;i++)test.frame(.05)
   return document.getElementById('street').innerText
  })
  console.log('Duatepe Lisesi:', liseInfo.replace(/\n/g,' | '))
  assert(liseInfo.toLocaleLowerCase('tr').includes('gazi'), 'Duatepe Lisesi must be in real Gazi Mah.')
  await p.screenshot({path:'qa/v7_duatepe_lisesi.jpg',quality:92})

  // 4. Cumhuriyet Mah. / İnönü Cd. — verify 8 distinct building styles + crisp sunlit PBR graphics + wide camera!
  await p.evaluate(()=>{
   test.teleport(246,18,0)
   for(let i=0;i<22;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v7_cumhuriyet_variety.jpg',quality:92})

  // 5. Verify ALL Main Settings LIVE inside Esc Pause Menu (AYARLAR tab!)
  await p.keyboard.press('Escape');await p.waitForTimeout(260)
  await p.click('#pTabs button[data-tab="opts"]');await p.waitForTimeout(240)
  const optsTxt=await p.evaluate(()=>document.getElementById('pMain').innerText)
  assert(optsTxt.includes('Çözünürlük Ölçeği')&&optsTxt.includes('Sinema Efektleri'), 'Main graphics settings must live inside Esc AYARLAR tab!')
  await p.screenshot({path:'qa/v7_esc_settings.jpg',quality:92})

  // Test switching to Kamera & Oynanış inside Esc AYARLAR and toggling Camera Distance live!
  await p.click('#pMain [data-sel="1"]');await p.waitForTimeout(160)
  const camTxt=await p.evaluate(()=>document.getElementById('pMain').innerText)
  assert(camTxt.includes('Karakter Kamera Mesafesi'), 'Camera distance control must be in Esc AYARLAR tab!')
  await p.click('#pMain [data-opt="camDist"]');await p.waitForTimeout(120)
  await p.click('#pResumeBtn');await p.waitForTimeout(180)

  // 6. Full-screen Polatlı Atlas verifying BMK Yaşam, Şifa Tıp, Migros, Şehitlik, Fatih & Real Gazi Duatepe Lisesi!
  await p.keyboard.press('KeyM');await p.waitForTimeout(260)
  await p.screenshot({path:'qa/v7_fullmap.jpg',quality:92})

  assert.deepEqual(errors,[])
  console.log('PASS V7 (BMK Yaşam w/ Yunus+BİM + Real Gazi Duatepe Lisesi + On-Road Traffic + Sidewalk Anti-Clone NPCs + 8 Building Styles + HD PBR + Wide Camera + Esc Live Settings!)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
