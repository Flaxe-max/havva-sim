const pw=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR:',e.message)})
  await p.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
  await p.waitForFunction(()=>window.test,{timeout:20000})
  await p.click('#freeBtn')
  await p.waitForFunction(()=>test.status.mode==='hud')

  // 1. Verify 6-slot GTA V Weapon Wheel with Bombs & Stats
  await p.evaluate(()=>test.teleport(0,100))
  await p.keyboard.down('Tab')
  await p.waitForSelector('#wheel:not([hidden])')
  const wheelInfo=await p.evaluate(()=>{
   const slots=[...document.querySelectorAll('#arms g[data-slot]')].map(g=>g.textContent.trim())
   return {count:slots.length,slots,stats:document.getElementById('gearStats')?.innerText||'',gear:document.getElementById('gear')?.innerText||''}
  })
  assert.equal(wheelInfo.count,6,'Expected 6 slots in weapon wheel')
  assert(wheelInfo.slots.some(c=>c.includes('EL BOMBASI')),'Missing Grenade slot')
  assert(wheelInfo.slots.some(c=>c.includes('MOLOTOF')),'Missing Molotov slot')
  assert(wheelInfo.stats.includes('HASAR')&&wheelInfo.stats.includes('MENZİL'),'Missing weapon stats')
  await p.waitForTimeout(220)
  await p.screenshot({path:'qa/v10_wheel.jpg'})
  await p.keyboard.up('Tab')
  await p.waitForFunction(()=>test.status.mode==='hud')

  // 2. Throw M67 Grenade & Molotov at target car on open street and verify destruction + burning fire
  await p.evaluate(()=>{
   test.teleport(40,120,0)
   const v=test.traffic[0]
   v.destroyed=false;v.hp=100;v.root.visible=true;v.taken=false;v.driverAlive=false
   v.root.position.set(40,.033,109.5);v.yaw=Math.PI/2;v.cruise=0;v.speed=0
   test.ops.equip(3)
   test.street.tap=true
   test.frame(.05)
  })
  // Step 1.8s for grenade fuse detonation
  await p.evaluate(()=>{for(let i=0;i<36;i++)test.frame(.05)})
  const grenadeRes=await p.evaluate(()=>({
   destroyed:test.traffic[0].destroyed,
   hp:test.traffic[0].hp,
   ammo3:test.street.ammo[3],
   heat:test.street.heat
  }))
  assert.equal(grenadeRes.ammo3,4,'Grenade ammo should decrement')
  assert(grenadeRes.destroyed||grenadeRes.hp<35,'Grenade should heavily damage/destroy target car, hp='+grenadeRes.hp)

  // Throw Molotov onto street and capture fire + blast screenshot
  await p.evaluate(()=>{
   test.ops.equip(4)
   test.street.tap=true
   test.frame(.05)
   for(let i=0;i<18;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v10_bombs.jpg'})
  assert.equal(await p.evaluate(()=>test.street.ammo[4]),4,'Molotov ammo should decrement')

  // 3. GTA V Wanted Stars (White Active vs Grey Blinking Search) + Distant Cruiser Spawns
  await p.evaluate(()=>{
   test.ops.clear()
   test.teleport(40,120,0)
   test.street.heat=29
   test.street.cop.driverDead=false
   test.street.cop.root.position.set(40,.033,104)
   for(let i=0;i<4;i++)test.frame(.05)
  })
  const chaseState=await p.evaluate(()=>{
   const dists=test.street.support.cruisers.map(c=>c.root.visible?Math.hypot(c.root.position.x-test.p.x,c.root.position.z-test.p.z):999)
   const starEl=document.querySelector('#wantedStars .star.lit svg')
   return {
    stars:document.getElementById('wanted').dataset.stars,
    search:document.getElementById('wanted').dataset.search,
    starCount:document.querySelectorAll('#wantedStars .star.lit').length,
    count:test.street.count,
    heli:test.street.support.heli.visible,
    minBackupDist:Math.min(...dists),
    fill:starEl?getComputedStyle(starEl).fill:''
   }
  })
  assert.equal(chaseState.stars,'3')
  assert.equal(chaseState.starCount,3)
  assert.equal(chaseState.search,'0')
  assert.equal(chaseState.count,5)
  assert(chaseState.heli,'3-star heli must be visible')
  assert(chaseState.minBackupDist>35,'Backup cruisers must spawn >35m away on real streets, got '+chaseState.minBackupDist)
  assert.equal(chaseState.fill,'rgb(255, 255, 255)','Active pursuit stars must be solid white')
  await p.screenshot({path:'qa/v10_wanted_active.jpg'})

  // Move inside Kartaltepe block shadow / stealth dumpster so cops lose sight -> blinking grey stars!
  await p.evaluate(()=>{
   test.street.officer.root.position.set(-220,.033,-220)
   test.street.cop.root.position.set(-220,.033,-220)
   for(const u of test.street.support.units){
    u.car.root.position.set(-220,.033,-220)
    u.agent.root.position.set(-220,.033,-220)
   }
   test.frame(.05)
  })
  const searchState=await p.evaluate(()=>{
   const w=document.getElementById('wanted')
   const starEl=document.querySelector('#wantedStars .star.lit svg')
   return {search:w.dataset.search,hasClass:w.classList.contains('searching'),fill:starEl?getComputedStyle(starEl).fill:''}
  })
  assert.equal(searchState.search,'1','Out-of-sight chase must switch to searching mode')
  assert(searchState.hasClass,'#wanted must have .searching class')
  assert.equal(searchState.fill,'rgb(143, 152, 168)','Searching stars must turn grey & blink')
  await p.screenshot({path:'qa/v10_wanted_search.jpg'})

  // Verify natural cooldown -> cruisers/officers retire calmly (NOT instantaneous clear)
  const retiringCount=await p.evaluate(()=>{
   test.street.heat=28
   test.frame(.05)
   test.street.cop.root.position.set(40,.033,85)
   test.street.support.units[0].car.root.position.set(40,.033,70)
   test.street.heat=.02
   test.frame(.06)
   return test.street.support.units.filter(u=>u.mode==='retiring').length
  })
  assert(retiringCount>=1,'Visible police cruiser should enter retiring drive-off state on heat expiry')

  // 4. Verify Lethal Player Damage, 50 HP Cover Regen Cap & Hospital Respawn
  await p.evaluate(()=>{
   test.ops.clear()
   test.teleport(40,120,0)
   test.street.health=30
   for(let i=0;i<60;i++)test.frame(.1) // 6s out of combat -> cap at 50 HP (not 100!)
  })
  const cappedHp=await p.evaluate(()=>test.street.health)
  assert(cappedHp<=50.5,'Out-of-combat cover regen must cap at 50 HP, got '+cappedHp)

  const wastedRes=await p.evaluate(()=>{
   const beforeBal=test.wallet.balance
   test.ops.damagePlayer(200,'Test çatışması')
   test.frame(.05)
   return {
    balDrop:beforeBal-test.wallet.balance,
    hpAfter:test.street.health,
    nearHosp:Math.hypot(test.p.x-test.LANDMARKS.sifa.doorX,test.p.z-test.LANDMARKS.sifa.doorZ)<8
   }
  })
  assert.equal(wastedRes.balDrop,25,'Hospital respawn must charge 25 TL')
  assert.equal(wastedRes.hpAfter,100,'Health must reset to 100 after hospital respawn')
  assert(wastedRes.nearHosp,'Player must respawn at Sifa Tip hospital')

  // 5. Frame-Time Benchmark during 3-Star Chase + Rapid SMG Fire
  const perf=await p.evaluate(()=>{
   test.teleport(40,120,0)
   test.street.heat=30
   test.ops.equip(1)
   const times=[]
   for(let i=0;i<40;i++){
    if(i%4===0)test.street.tap=true
    const t0=performance.now()
    test.frame(.033)
    times.push(performance.now()-t0)
   }
   const avg=times.reduce((a,b)=>a+b,0)/times.length
   const max=Math.max(...times)
   return {avg:Math.round(avg*10)/10,max:Math.round(max*10)/10}
  })
  console.log('V10 PERF (swiftshader 3-star + shooting): avg='+perf.avg+'ms max='+perf.max+'ms')
  assert.deepEqual(errors,[])
  console.log('PASS v10 desktop')
 }finally{await b.close()}

 // 6. Mobile WebGL Stability, Sustained Gameplay & Explosion/Gunfire Frame-Time Test
 const b2=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const mp=await b2.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2,offline:true})
  const mErrors=[]
  mp.on('pageerror',e=>{mErrors.push(e.message);console.error('MOBILE PAGEERROR:',e.message)})
  mp.on('console',m=>{if(m.type()==='error'){mErrors.push(m.text());console.error('MOBILE CONSOLE ERR:',m.text())}})
  await mp.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
  await mp.waitForFunction(()=>window.test,{timeout:20000})
  await mp.tap('#freeBtn')
  await mp.waitForSelector('#joystick')
  // Simulate real mobile walking + camera drag + gunfire + grenade explosion for 5+ seconds!
  await mp.evaluate(()=>{
   test.teleport(40,120,0)
   test.touchState.active=true;test.touchState.y=-1;test.touchState.x=0
  })
  await mp.waitForTimeout(1200)
  const walkedDist=await mp.evaluate(()=>{const d=Math.hypot(test.p.x-40,test.p.z-120);test.touchState.reset();test.ops.equip(1);return d})
  assert(walkedDist>1.2,'Mobile analog stick should walk forward, moved '+walkedDist)
  const mPerf=await mp.evaluate(()=>{
   const ts=[]
   for(let i=0;i<24;i++){
    if(i===0||i===4||i===8)test.street.tap=true
    const t0=performance.now()
    test.frame(.04)
    ts.push(performance.now()-t0)
   }
   test.ops.equip(3);test.street.tap=true;test.frame(.04)
   for(let i=0;i<32;i++){
    const t0=performance.now()
    test.frame(.045)
    ts.push(performance.now()-t0)
   }
   const canvasEl=document.getElementById('world')
   const gl=canvasEl.getContext('webgl2')||canvasEl.getContext('webgl')
   const avg=ts.reduce((a,b)=>a+b,0)/ts.length
   const max=Math.max(...ts)
   return {lost:gl?gl.isContextLost():true,w:canvasEl.width,h:canvasEl.height,avg:Math.round(avg*10)/10,max:Math.round(max*10)/10}
  })
  await mp.waitForTimeout(4200)
  const aliveAfter6s=await mp.evaluate(()=>{
   const gl=document.getElementById('world').getContext('webgl2')
   return {mode:test.status.mode,lost:gl?gl.isContextLost():true,hp:test.street.health}
  })
  console.log('V10 MOBILE PERF (direct forward render + no 25 PointLights): avg='+mPerf.avg+'ms max='+mPerf.max+'ms buf='+mPerf.w+'x'+mPerf.h)
  assert.equal(mPerf.lost,false,'Mobile WebGL context must not be lost during gunfire/explosion')
  assert.equal(aliveAfter6s.lost,false,'Mobile WebGL context must stay alive after 6+ seconds')
  assert.equal(aliveAfter6s.mode,'hud')
  assert.deepEqual(mErrors,[])
  console.log('PASS v10')
 }finally{await b2.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
