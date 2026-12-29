const pw=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message)})
  await p.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
  await p.waitForFunction(()=>window.test)
  await p.waitForTimeout(350)
  // 1. Capture upgraded AAA Main Menu
  await p.screenshot({path:'qa/v2_menu.jpg',quality:92})

  const key=k=>p.keyboard.press(k),warp=(x,z)=>p.evaluate(([x,z])=>test.teleport(x,z),[x,z])
  const choose=async n=>p.evaluate(n=>{
   const btn=[...document.querySelectorAll('#box button')].find(b=>b.innerText.includes(n))
   if(!btn)throw Error('Button not found: '+n)
   btn.click()
  },n)

  // 2. Free roam + Lively city avenue view
  await p.click('#freeBtn')
  await warp(102,196)
  await p.evaluate(()=>{test.teleport(102,196,-Math.PI*.42);test.frame(.05)})
  await p.waitForTimeout(250)
  await p.screenshot({path:'qa/v2_city.jpg',quality:90})

  // 3. Hold C -> GTA 6 Character Switcher Overlay (#duoWheel)
  await p.keyboard.down('KeyC')
  await p.waitForTimeout(240)
  assert.equal(await p.evaluate(()=>document.getElementById('duoWheel').hidden),false)
  await p.screenshot({path:'qa/v2_switcher.jpg',quality:92})

  // 4. CHECK IN (Q while holding C)
  const bond0=await p.evaluate(()=>test.daily.life.bond)
  await p.keyboard.press('KeyQ')
  await p.keyboard.up('KeyC')
  assert.equal(await p.evaluate(()=>test.daily.life.bond),bond0+2)

  // 5. MEET UP (Hold C -> press E) -> Companion MUST arrive by car, NOT teleport!
  await warp(18,142)
  await p.keyboard.down('KeyC')
  await p.waitForTimeout(220)
  await p.keyboard.press('KeyE')
  await p.keyboard.up('KeyC')
  const driveInfo=await p.evaluate(()=>({mode:test.duo.state.mode,carVis:test.duo.car.root.visible,rem:test.duo.state.remaining}))
  assert.equal(driveInfo.mode,'driving')
  assert.equal(driveInfo.carVis,true)
  assert(driveInfo.rem>10,'Companion should drive in from a distance, not teleport')
  await p.evaluate(()=>{for(let i=0;i<10;i++)test.frame(.05)})
  await p.screenshot({path:'qa/v2_arriving.jpg',quality:90})

  // Advance frames until companion parks, exits car, and joins player
  await p.evaluate(()=>{for(let i=0;i<260&&test.duo.state.mode!=='together';i++)test.frame(.05)})
  assert.equal(await p.evaluate(()=>test.duo.state.mode),'together')
  await p.evaluate(()=>{for(let i=0;i<25;i++)test.frame(.05)})
  await p.screenshot({path:'qa/v2_together.jpg',quality:90})

  // 6. Eat together at Ayazım Kafe
  const bondBeforeEat=await p.evaluate(()=>test.daily.life.bond)
  await warp(54,-10.8);await p.evaluate(()=>test.frame(.05))
  await key('e');await choose('Sipariş ver')
  assert.equal(await p.evaluate(()=>test.daily.life.bond),bondBeforeEat+10)

  // 7. Ride in a car together!
  await warp(-5,7);await p.evaluate(()=>{test.frame(.05)})
  await key('f');await p.evaluate(()=>{for(let i=0;i<80;i++)test.frame(.05)})
  assert.equal(await p.evaluate(()=>test.duo.state.inCar===test.rides[0]&&test.duo.state.seat===1),true)
  await p.screenshot({path:'qa/v2_ride.jpg',quality:90})
  // Exit car -> companion exits too
  await key('f');await p.evaluate(()=>{for(let i=0;i<40;i++)test.frame(.05)})
  assert.equal(await p.evaluate(()=>test.duo.state.inCar),null)

  // 8. Go to Plato 06 shooting range together!
  await warp(-90,179);await key('e')
  await p.waitForSelector('#wheel')
  await p.click('#wheel')
  await p.waitForSelector('#range')
  assert.equal(await p.evaluate(()=>test.person.partner.parent===test.park.stage),true)
  const shotsBeforeRange=await p.evaluate(()=>test.duo.state.shots)
  await p.evaluate(()=>{for(let i=0;i<70;i++)test.frame(.05)})
  assert(await p.evaluate(s=>test.duo.state.shots>s,shotsBeforeRange),'Companion should shoot range targets')
  await key('Escape');await p.waitForSelector('#hud')
  assert.equal(await p.evaluate(()=>test.person.partner.parent!==test.park.stage),true)

  // 9. Street combat & shootout together in Sanayi!
  await warp(-187,252)
  await p.evaluate(()=>{
   test.ops.equip(0);test.street.heat=22;test.street.cop.root.position.set(-180,.033,246)
   for(let i=0;i<45;i++)test.frame(.05)
  })
  assert.equal(await p.evaluate(()=>test.duo.state.armed),true)
  assert(await p.evaluate(()=>test.duo.state.shots>1),'Companion should fight in street shootout')
  await p.evaluate(()=>test.ops.clear())

  // 10. End hangout (AYRIL) via switcher
  await p.keyboard.down('KeyC');await p.waitForTimeout(220)
  assert.equal(await p.evaluate(()=>document.getElementById('duoMeetText').innerText),'AYRIL')
  await p.keyboard.press('KeyE');await p.keyboard.up('KeyC')
  assert.equal(await p.evaluate(()=>test.duo.state.mode),'idle')

  assert.deepEqual(errors,[])
  console.log('PASS duo & V2 UI (Key Art + GTA6 Switcher + Check In + Car Meet Up + Ride + Eat + Range + Combat)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
