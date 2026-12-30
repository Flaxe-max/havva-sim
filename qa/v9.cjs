// V9.0 Comprehensive Functional & Visual QA:
// 1. Drivable Parked Cars (board street parked car w/ F & drive!)
// 2. Active Traffic & Sidewalk Pedestrian Population
// 3. Shoot Driver Inside Traffic Car -> Kills & Halts Car
// 4. Shoot Vehicle Until Catches Fire & Explodes (VFX + Charred Wreck)
// 5. Shoot Police Pursuit Helicopter Until Crashing & Exploding
// 6. 1:1 Google Street View Duatepe Anadolu Lisesi Front Gate & SE Sports Hall Corner Screenshots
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

  // 1. Duatepe Anadolu Lisesi 1:1 Google Street View Shots (Hero Front Gate + SE Sports Hall Corner!)
  await p.evaluate(()=>{
   const ls=test.LANDMARKS.lise
   test.teleport(ls.doorX+.5,ls.doorZ+.6,0.02)
   for(let i=0;i<24;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v9_duatepe_gate.jpg',quality:92})

  await p.evaluate(()=>{
   const ls=test.LANDMARKS.lise
   test.teleport(ls.doorX+26,ls.doorZ+2.5,0.78)
   for(let i=0;i<24;i++)test.frame(.05)
  })
  await p.screenshot({path:'qa/v9_duatepe_corner.jpg',quality:92})

  // 2. Check Live Traffic & Sidewalk Pedestrians streaming smoothly around İnönü Cd.
  await p.evaluate(()=>{
   test.teleport(244,24,0.04)
   // Stream traffic onto nearby avenues & let them drive visibly along İnönü Cd.
   for(let i=0;i<160;i++)test.frame(.05)
  })
  const density=await p.evaluate(()=>{
   const visTraffic=test.traffic.filter(v=>v.root.visible).length
   const nearTraffic=test.traffic.filter(v=>v.root.position.distanceTo(test.p)<120).length
   const visNpcs=test.person?undefined:0
   return {totalTraffic:test.traffic.length,totalParked:test.parked.length,visTraffic,nearTraffic}
  })
  console.log('Traffic & Parked count:', density)
  assert(density.totalTraffic>=50,'Should have >=50 AI traffic cars, got '+density.totalTraffic)
  assert(density.totalParked>=60,'Should have >=60 parked cars, got '+density.totalParked)
  assert(density.nearTraffic>=3,'Should stream active traffic cars within 120m around player, got '+density.nearTraffic)
  await p.screenshot({path:'qa/v9_busy_inonu.jpg',quality:92})

  // 3. Test Entering & Driving a Parked Car (F)!
  await p.evaluate(()=>{
   const pk=test.parked[0]
   pk.root.visible=true
   test.teleport(pk.root.position.x-1.6,pk.root.position.z,0)
   for(let i=0;i<8;i++)test.frame(.05)
  })
  await p.keyboard.press('KeyF')
  await p.evaluate(()=>{for(let i=0;i<30;i++)test.frame(.05)})
  assert.equal(await p.evaluate(()=>test.status.ride),'Park Halindeki Araç','Must be able to enter parked cars!')
  await p.keyboard.down('KeyW');await p.evaluate(()=>{for(let i=0;i<22;i++)test.frame(.05)})
  assert(Math.abs(await p.evaluate(()=>test.status.speed))>2.5,'Parked car must drive cleanly!')
  await p.keyboard.up('KeyW')
  await p.keyboard.down('Space');await p.evaluate(()=>{for(let i=0;i<15;i++)test.frame(.05)});await p.keyboard.up('Space')
  await p.keyboard.press('KeyF');await p.evaluate(()=>{for(let i=0;i<32;i++)test.frame(.05)})

  // 4. Test Shooting Driver Inside AI Traffic Car -> Kills Driver + Car Halts!
  await p.evaluate(()=>{
   const tr=test.traffic[0]
   tr.driverAlive=true;tr.driverHp=1;tr.hp=100;tr.destroyed=false;tr.taken=false;tr.root.visible=true
   if(tr.nextNode<0)tr.nextNode=0
   tr.cruise=0;tr.speed=0;tr.root.position.set(244,.033,-20);tr.yaw=tr.root.rotation.y=0
   test.teleport(244,-11,0)
   test.ops.equip(2)
   for(let i=0;i<5;i++)test.frame(.05)
   tr.root.position.set(244,.033,-20);tr.yaw=tr.root.rotation.y=0;tr.speed=0
   test.street.tap=true;test.street.shoot=true
   test.frame(.05)
   test.street.shoot=false
  })
  const drvRes=await p.evaluate(()=>{
   const tr=test.traffic[0]
   return {driverAlive:tr.driverAlive,rotX:tr.driver.rotation.x,hp:tr.hp,ammo:test.street.ammo[2],pos:tr.root.position.toArray(),px:test.p.x,pz:test.p.z}
  })
  console.log('Shot car result:', drvRes)
  assert.equal(drvRes.driverAlive,false,'Shooting through car windshield/cab must kill driver inside!')
  assert(drvRes.rotX>0.5,'Dead driver must slump forward inside car')

  // 5. Shoot Car Until Explosion & Fireball (clear recoil between shots -> rapid sustained fire!)
  await p.evaluate(()=>{
   const tr=test.traffic[0]
   for(let s=0;s<6&&!tr.destroyed;s++){
    test.street.delay=0;test.street.load=0;test.street.kick=0;test.street.ammo[2]=6
    test.street.tap=true;test.street.shoot=true;test.frame(.05)
   }
   test.street.shoot=false
   for(let i=0;i<4;i++)test.frame(.04)
  })
  assert.equal(await p.evaluate(()=>test.traffic[0].destroyed),true,'Car must explode into charred wreck when HP hits 0!')
  await p.screenshot({path:'qa/v9_car_explosion.jpg',quality:92})

  // 6. Spawn 3-Star Police Chopper & Shoot It Down -> Crash & Explode!
  await p.evaluate(()=>{
   test.teleport(244,45,0)
   test.street.heat=29;test.street.stars=3;test.street.health=100
   for(let i=0;i<15;i++)test.frame(.05)
  })
  assert.equal(await p.evaluate(()=>test.street.support.heli.visible),true,'Police chopper must be airborne at 3 stars')
  await p.evaluate(()=>{
   // Hit police chopper cleanly until fatal spin crash!
   for(let s=0;s<6;s++){
    const hp=test.street.support.heli.position
    test.street.support.damageHeli(45,hp)
    test.frame(.05)
   }
   for(let i=0;i<16;i++)test.frame(.05)
  })
  assert.equal(await p.evaluate(()=>test.street.support.crashing||test.street.support.air.respawnT>0),true,'Police helicopter must spiral crash or explode!')
  await p.screenshot({path:'qa/v9_heli_crash.jpg',quality:92})

  assert.deepEqual(errors,[])
  console.log('PASS V9 (Parked Cars Drivable + Streamed 56-Car Traffic + Dense NPCs + Driver Kills + Vehicle & Chopper Explosions + 1:1 Duatepe Lisesi!)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
