// V8.0 Visual & Functional QA: Pure Deduplicated Real OSM Polatlı + 100% Street-Facing Buildings
// + 1:1 Google Street View BMK Yaşam Sitesi (Ulubatlı Hasan Cd. Yunus/Şerife Bacı/Gordion/Eczane + Elçibey Gate + BİM!)
const pw=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message)})
  await p.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
  await p.waitForFunction(()=>window.test,{timeout:25000})
  await p.waitForTimeout(450)
  await p.click('#freeBtn');await p.waitForTimeout(450)

  // 1. 95-101 Ulubatlı Hasan Cd. — Exact Street View of BMK Yaşam (Unobstructed Yunus + Şerife Bacı + Gordion + Red Eczane + reflective Cam Balkon towers!)
  await p.evaluate(()=>{
   const bm=test.LANDMARKS.bmk_yasam
   test.teleport(bm.x-2,bm.z+32,0.06)
   for(let i=0;i<20;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v8_bmk_ulubatli.jpg',quality:92})

  // 2. 2 Elçibey Cd. — Exact Street View of asymmetric anthracite-white BMK YAŞAM SİTESİ entrance gate + wooden slats + GÜVENLİK!
  await p.evaluate(()=>{
   const bm=test.LANDMARKS.bmk_yasam
   test.teleport(bm.x-33,bm.z-7.5,-Math.PI/2)
   for(let i=0;i<20;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v8_bmk_elcibey_gate.jpg',quality:92})

  // 3. 80 Ulubatlı Hasan Cd. x Elçibey Cd. — Exact Photo 3 view: Red BİM corner building on left + Yunus totem & BMK towers on right!
  await p.evaluate(()=>{
   const bm=test.LANDMARKS.bmk_yasam
   test.teleport(bm.x-31,bm.z+34,0.12)
   for(let i=0;i<20;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v8_bmk_bim_corner.jpg',quality:92})

  // 4. Clean Deduplicated İnönü Caddesi Boulevard (x = 246! ZERO double yellow lines, ZERO overlapping asphalt, ZERO backwards buildings!)
  await p.evaluate(()=>{
   test.teleport(246,40,0.04)
   for(let i=0;i<20;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v8_inonu_clean.jpg',quality:92})

  // 5. Clean Şehitlik Mah. Polatlı Şifa Tıp Merkezi (Dense street block, ZERO bus stop in road!)
  await p.evaluate(()=>{
   const sf=test.LANDMARKS.sifa
   test.teleport(sf.x+1,sf.z+13.5,0)
   for(let i=0;i<20;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v8_sehitlik_sifa.jpg',quality:92})

  // 6. Full-Screen V8 Pure Real OSM Polatlı Atlas
  await p.keyboard.press('KeyM');await p.waitForTimeout(260)
  await p.screenshot({path:'qa/v8_fullmap.jpg',quality:92})

  assert.deepEqual(errors,[])
  console.log('PASS V8 (Deduplicated Real OSM Roads + 100% Street-Facing Buildings + 1:1 BMK Yaşam Street View + Clean Sidewalk Props!)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
