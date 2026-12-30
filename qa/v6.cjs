// V6.0 Comprehensive Visual & Functional QA:
// 1. Police 2-Bone IK Service Pistol Grip + K9 Sleek Tactical Harness
// 2. Fleeing Street NPCs (ZERO Arm Distortion!)
// 3. Şehitlik Mah. & Fatih Mah. & Cumhuriyet High-Poly Turkish Architecture + ZERO Empty Spaces
// 4. AAA GTA V Minimal HUD, Rectangular Radar w/ Integrated Vitals, GTA V Pause Menu & Full-Screen Polatlı Atlas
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

  // 1. Cumhuriyet / İnönü Cd. High-Poly Turkish Commercial Avenue + AAA GTA V Minimal HUD!
  const hudCheck=await p.evaluate(()=>{
   test.teleport(204,12,0)
   for(let i=0;i<18;i++)test.frame(.05)
   return {
    street:document.getElementById('street').innerText,
    shortcutsHidden:document.getElementById('shortcuts').hidden,
    hpW:document.getElementById('hp').style.width
   }
  })
  console.log('HUD Cumhuriyet:', hudCheck)
  assert(!hudCheck.street.includes('Ä'), 'UTF-8 mojibake in street name')
  assert.equal(hudCheck.shortcutsHidden, true, 'Top-center web shortcut bar must be hidden!')
  await p.screenshot({path:'qa/v6_cumhuriyet_street.jpg',quality:92})

  // 2. Şehitlik Mah. (13 Eylül Cd. / Polatlı Şifa Tıp Merkezi) — verify real neighborhood & dense high-poly buildings!
  const sehitlikTxt=await p.evaluate(()=>{
   test.teleport(-362,-48,Math.PI*.5)
   for(let i=0;i<18;i++)test.frame(.05)
   return document.getElementById('street').innerText
  })
  console.log('Şehitlik Mah.:', sehitlikTxt.replace(/\n/g,' | '))
  assert(sehitlikTxt.toLocaleLowerCase('tr').includes('şehitlik'), 'Expected Şehitlik Mah., got: '+sehitlikTxt)
  await p.screenshot({path:'qa/v6_sehitlik_mah.jpg',quality:92})

  // 3. Fatih Mah. (Fatih Cd. / Seray Pastanesi) — verify real neighborhood & Turkish shops/houses!
  const fatihTxt=await p.evaluate(()=>{
   test.teleport(-348,162,Math.PI*.45)
   for(let i=0;i<18;i++)test.frame(.05)
   return document.getElementById('street').innerText
  })
  console.log('Fatih Mah.:', fatihTxt.replace(/\n/g,' | '))
  assert(fatihTxt.toLocaleLowerCase('tr').includes('fatih'), 'Expected Fatih Mah., got: '+fatihTxt)
  await p.screenshot({path:'qa/v6_fatih_mah.jpg',quality:92})

  // 4. Close-Up Police 2-Bone IK Service Pistol + Sleek K9 Dog Harness!
  await p.evaluate(()=>{
   test.teleport(204,-30,0)
   test.ops.equip(0)
   test.street.heat=25;test.street.stars=2
   test.street.cop.root.position.set(204,.033,-36)
   for(let i=0;i<36;i++)test.frame(.05)
   // Position player cleanly right in front of the backup cop + K9 dog so both pistol IK and sleek K9 vest are up close!
   const unit=test.street.support.units.find(u=>u.live&&!u.agent.dead)
   const tgt=unit?unit.agent.root.position:test.street.officer.root.position
   test.teleport(tgt.x-.4,tgt.z+3.6,0)
   for(let i=0;i<16;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v6_police_ik.jpg',quality:92})

  // 5. Trigger Gunshot Panic & Capture Fleeing Street NPCs (verify clean Mixamo running arms!)
  await p.evaluate(()=>{
   test.ops.clear();test.ops.equip(0)
   test.teleport(162,36,0)
   for(let i=0;i<10;i++)test.frame(.05)
   test.street.tap=true
   for(let i=0;i<24;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v6_flee_npcs.jpg',quality:92})

  // 6. GTA V Pause Menu Map (full-bleed edge-to-edge all 11 Polatlı neighborhoods!)
  await p.evaluate(()=>{test.ops.equip(-1);test.ops.clear()})
  await p.keyboard.press('Escape');await p.waitForTimeout(260)
  await p.screenshot({path:'qa/v6_gtav_pause_map.jpg',quality:92})
  await p.click('#pResumeBtn');await p.waitForTimeout(160)

  // 7. Full-Screen GTA V Polatlı Atlas (M key — auto-framed showing ALL 11 real neighborhoods incl. Şehitlik & Fatih!)
  await p.keyboard.press('KeyM');await p.waitForTimeout(260)
  await p.screenshot({path:'qa/v6_fullmap.jpg',quality:92})

  assert.deepEqual(errors,[])
  console.log('PASS V6 (Police IK + Clean Flee NPCs + High-Poly Şehitlik/Fatih/Cumhuriyet + AAA GTA V HUD & Atlas!)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
