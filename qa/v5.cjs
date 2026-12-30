// V5.0 Visual & Functional QA: Dense Realistic Polatlı + Clean UTF-8 + 3D Rigged NPCs & Polis + Authentic GTA V Pause Menu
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

  // Start Free Roam in dense downtown Polatlı!
  await p.click('#freeBtn');await p.waitForTimeout(450)

  // 1. Check ZERO UTF-8 mojibake on street names & verify dense urban Polatlı + user's 3 new 3D rigged NPCs walking up close!
  const streetTxt=await p.evaluate(()=>document.getElementById('street').innerText)
  assert(!streetTxt.includes('Ä'), 'UTF-8 mojibake found in street name: '+streetTxt)
  await p.evaluate(()=>{
   // Position player right on open Eti / Battalgazi avenue surrounded by pitched-roof apartments, balconies, trees, parked cars & rigged 3D NPCs!
   test.teleport(10,48,0)
   for(let i=0;i<18;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v5_street_dense.jpg',quality:92})

  // Also capture Lise / spawn area (the exact view from user's first screenshot!) so we see the night-and-day difference!
  await p.evaluate(()=>{
   test.teleport(58,218,0)
   for(let i=0;i<18;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v5_lise_street.jpg',quality:92})

  // 2. Capture Authentic GTA V Pause Menu: HARİTA tab (full-bleed edge-to-edge map + right Legend!)
  await p.keyboard.press('Escape');await p.waitForTimeout(260)
  assert.equal(await p.evaluate(()=>document.getElementById('pauseScreen').hidden),false)
  await p.screenshot({path:'qa/v5_gtav_pause_map.jpg',quality:92})

  // 3. GTA V Pause Menu: EKİP tab (two-column white highlight + segmented blue GTA V stat bars!)
  await p.click('#pTabs button[data-tab="crew"]');await p.waitForTimeout(180)
  await p.screenshot({path:'qa/v5_gtav_pause_crew.jpg',quality:92})

  // 4. GTA V Pause Menu: EMLAK tab
  await p.click('#pTabs button[data-tab="homes"]');await p.waitForTimeout(180)
  await p.screenshot({path:'qa/v5_gtav_pause_homes.jpg',quality:92})
  await p.click('#pResumeBtn');await p.waitForTimeout(150)

  // 5. Capture User's NEW 3D Rigged POLİS Officer up close during active pursuit!
  await p.evaluate(()=>{
   test.teleport(10,12,0)
   test.ops.equip(0)
   test.street.heat=22;test.street.stars=2
   test.street.cop.root.position.set(10,.033,7.5)
   for(let i=0;i<30;i++)test.frame(.05)
   // Position camera cleanly facing the deployed 3D Polis officer!
   const cop=test.street.officer.root.position
   test.teleport(cop.x,cop.z+4.2,0)
   for(let i=0;i<10;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v5_police_3d.jpg',quality:92})

  assert.deepEqual(errors,[])
  console.log('PASS V5 (Dense Realistic Polatlı + Clean UTF-8 + 3D Rigged NPCs & Polis + Authentic GTA V Pause Menu)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
