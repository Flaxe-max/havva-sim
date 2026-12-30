// Comprehensive V4.0 End-to-End Functional & Visual QA Suite
const pw=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message)})
  await p.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
  await p.waitForFunction(()=>window.test,{timeout:20000})
  await p.waitForTimeout(550)

  // 1. Live 3D 3-Hero Cinematic Main Menu in Real Polatlı + Unique Skeletal Idles!
  const idleCheck=await p.evaluate(()=>{
   const h0=test.person.havva.bones.LeftForeArm.quaternion.toArray()
   const h1=test.person.ikbal.bones.LeftForeArm.quaternion.toArray()
   const h2=test.person.mert.bones.LeftForeArm.quaternion.toArray()
   const diff1=Math.hypot(...h0.map((v,i)=>v-h1[i]))
   const diff2=Math.hypot(...h0.map((v,i)=>v-h2[i]))
   const diff12=Math.hypot(...h1.map((v,i)=>v-h2[i]))
   return {vis:[test.person.root.visible,test.person.partner.visible,test.person.partner2.visible],diff1,diff2,diff12}
  })
  assert.deepEqual(idleCheck.vis,[true,true,true])
  assert(idleCheck.diff1>0.12,'İkbal must have a distinct skeletal idle pose from Havva')
  assert(idleCheck.diff2>0.12,'Mert must have a distinct skeletal idle pose from Havva')
  assert(idleCheck.diff12>0.12,'Mert and İkbal must have distinct skeletal idle poses from each other')
  await p.screenshot({path:'qa/v4_menu.jpg',quality:92})

  // Start Free Roam in Real Polatlı
  await p.click('#freeBtn');await p.waitForTimeout(350)
  const locText=await p.evaluate(()=>document.getElementById('street').innerText)
  assert(locText.toLocaleLowerCase('tr').includes('polatlı'),'HUD should show real Polatlı street & district')

  // 2. Interactive Satellite Polatlı Map (M)
  await p.keyboard.press('KeyM');await p.waitForTimeout(250)
  const gps=await p.evaluate(()=>document.getElementById('mapGps').textContent)
  assert(gps.includes('39.58')&&gps.includes('32.14'),'Satellite map must show real Polatlı GPS coordinates')
  await p.screenshot({path:'qa/v4_map.jpg',quality:92})
  await p.keyboard.press('KeyM');await p.waitForTimeout(150)

  // 3. AAA Multi-Tab Console Pause Menu (Esc)
  await p.keyboard.press('Escape');await p.waitForTimeout(200)
  assert.equal(await p.evaluate(()=>document.getElementById('pauseScreen').hidden),false)
  await p.screenshot({path:'qa/v4_pause.jpg',quality:92})
  // Switch to EMLAK & EVLER tab inside pause menu
  await p.click('#pTabs button[data-tab="homes"]');await p.waitForTimeout(150)
  assert(await p.evaluate(()=>document.getElementById('pMain').innerText.includes('Kartaltepe Penthouse')))
  await p.click('#pResumeBtn');await p.waitForTimeout(150)

  // 4. Phone -> Polatlı Emlak 06 -> Buy Cumhuriyet Loft (180 ₺) right from the phone!
  await p.keyboard.press('KeyT');await p.waitForTimeout(200)
  await p.click('#display [data-app="emlak"]');await p.waitForTimeout(200)
  await p.screenshot({path:'qa/v4_phone_emlak.jpg',quality:92})
  const balBefore=await p.evaluate(()=>test.wallet.balance)
  await p.click('#display [data-app="buyhome:home_cumhuriyet"]');await p.waitForTimeout(200)
  const ownCheck=await p.evaluate(()=>({bal:test.wallet.balance,owned:!!test.daily.life.homes.home_cumhuriyet,starterOwned:!!test.daily.life.homes.home_zafer}))
  assert.equal(ownCheck.starterOwned,true,'Player owns Zafer starter safehouse from start')
  assert.equal(ownCheck.owned,true,'Cumhuriyet Loft purchased via Phone Emlak 06')
  assert.equal(ownCheck.bal,balBefore-180)
  // Fast travel to newly bought Cumhuriyet Loft & step INSIDE the 3D interior!
  await p.click('#display [data-app="gohome:home_cumhuriyet"]');await p.waitForTimeout(200)
  await p.evaluate(()=>{
   const h=test.SAFEHOUSES[1]
   test.teleport(h.x,h.z-1.2,0)
   for(let i=0;i<12;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v4_safehouse.jpg',quality:92})

  // 5. Motorcycle Wheelie + Nitro on real Polatlı avenue!
  await p.evaluate(()=>{
   const bike=test.rides[1]
   test.teleport(bike.root.position.x+1.5,bike.root.position.z,0)
   for(let i=0;i<8;i++)test.frame(.05)
  })
  await p.keyboard.press('KeyF')
  await p.evaluate(()=>{for(let i=0;i<30;i++)test.frame(.05)})
  await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft')
  await p.evaluate(()=>{for(let i=0;i<35;i++)test.frame(.05)})
  const whCheck=await p.evaluate(()=>({bike:test.rides[1].bike,wheelie:test.rides[1].wheelie,speed:test.rides[1].speed}))
  assert(whCheck.wheelie>0.55,'Motorcycle wheelie pitch should lift cleanly: '+whCheck.wheelie)
  await p.screenshot({path:'qa/v4_wheelie.jpg',quality:92})
  await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyW')

  // 6. Companion Copilot Auto-Driver (G) + Player Drive-By Shooting from Car!
  await p.evaluate(()=>{
   const car=test.rides[0]
   test.rides[1].speed=0
  })
  await p.keyboard.press('KeyF');await p.evaluate(()=>{for(let i=0;i<30;i++)test.frame(.05)})
  await p.evaluate(()=>{
   // Teleport to open Atatürk/Cumhuriyet avenue beside crimson coupe & assemble Mert as companion!
   const car=test.rides[0],myd=test.LANDMARKS.meydan
   car.root.position.set(myd.doorX,.033,myd.doorZ+2);car.yaw=car.root.rotation.y=0;car.speed=0
   test.teleport(myd.doorX+2,myd.doorZ+2,0)
   test.duo.state.mode='together';test.duo.state.targetHero=2;test.duo.state.pos.set(myd.doorX-2,0,myd.doorZ+2)
   for(let i=0;i<8;i++)test.frame(.05)
  })
  await p.keyboard.press('KeyF');await p.evaluate(()=>{for(let i=0;i<35;i++)test.frame(.05)})
  // Hand wheel to Mert (G) -> automatically equips SMG for passenger drive-by!
  await p.keyboard.press('KeyG')
  await p.evaluate(()=>{for(let i=0;i<22;i++)test.frame(.05)})
  const copilotState=await p.evaluate(()=>({copilot:test.duo.copilot,gun:test.street.id,carSpeed:test.rides[0].speed}))
  assert.equal(copilotState.copilot,true,'G should activate Companion Copilot Auto-Driver')
  assert(copilotState.gun>=0,'Drive-by weapon should be equipped inside car')
  // Fire drive-by burst while Mert drives!
  const ammoBefore=await p.evaluate(()=>test.street.ammo[test.street.id])
  await p.evaluate(()=>{test.street.tap=true;test.street.shoot=true;for(let i=0;i<8;i++)test.frame(.05);test.street.shoot=false})
  const ammoAfter=await p.evaluate(()=>test.street.ammo[test.street.id])
  assert(ammoAfter<ammoBefore,'Player should be able to fire weapon inside vehicle while companion drives')
  await p.screenshot({path:'qa/v4_driveby_copilot.jpg',quality:92})

  // 7. Special Ability (Z) check
  await p.keyboard.press('KeyZ');await p.evaluate(()=>{test.frame(.05)})
  assert(await p.evaluate(()=>test.street.abilityTime>0),'Z should trigger character special ability')
  await p.keyboard.press('KeyZ');await p.evaluate(()=>{test.frame(.05)}) // turn off slow-mo for normal-time boarding

  // 8. Flyable Polatlı Helicopter! Take off from Helipad & fly over REAL Polatlı!
  await p.evaluate(()=>{
   test.duo.state.copilot=false;test.rides[0].speed=0
  })
  await p.keyboard.press('KeyF');await p.evaluate(()=>{for(let i=0;i<36;i++)test.frame(.05)})
  await p.evaluate(()=>{
   test.ops.clear()
   const hp=test.LANDMARKS.helipad
   test.heliSys.reset(hp.x,hp.z,0,-1.1)
   test.teleport(hp.x-3.5,hp.z,0)
   for(let i=0;i<6;i++)test.frame(.05)
  })
  await p.keyboard.press('KeyF');await p.evaluate(()=>{for(let i=0;i<30;i++)test.frame(.05)})
  await p.keyboard.down('Space');await p.keyboard.down('KeyW')
  await p.evaluate(()=>{for(let i=0;i<90;i++)test.frame(.05)})
  await p.keyboard.up('KeyW');await p.keyboard.up('Space')
  const heliCheck=await p.evaluate(()=>({alt:test.heli.alt,rpm:test.heli.rpm,speed:test.heli.speed,inHeli:test.status.ride}))
  assert.equal(heliCheck.inHeli,'Polatlı Helikopter')
  assert(heliCheck.alt>18,'Helicopter must climb cleanly above Polatlı! alt='+heliCheck.alt)
  await p.screenshot({path:'qa/v4_heli.jpg',quality:92})

  // 9. Verify bundled custom MP3 tracks still work!
  assert(await p.evaluate(()=>test.radioCtrl.customTracks.length>=2),'Both user MP3 tracks must be bundled')

  assert.deepEqual(errors,[])
  console.log('PASS V4 (Real OSM Polatlı + Unique Idles + AAA Pause/Satellite Map/Phone Emlak + 4 Safehouses + Wheelie + Drive-By/Copilot + Flyable Helicopter)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
