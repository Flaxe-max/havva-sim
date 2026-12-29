const pw=require('playwright-core'),url=require('url'),assert=require('assert/strict')
;(async()=>{
const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:960,height:540},offline:true})
const fails=[]
p.on('pageerror',e=>{console.log(e);fails.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-480));fails.push(m.text())}})
await p.goto(url.pathToFileURL(require('path').resolve('qa/test.html')).href)
await p.waitForFunction(()=>window.test)
const press=k=>p.keyboard.press(k), click=s=>p.locator(s).evaluate(e=>e.click())
const snap=async name=>{await p.waitForTimeout(840);await p.screenshot({path:'qa/'+name+'.jpg',quality:91});console.log(name,await p.evaluate(()=>[test.status.mode,test.status.x,test.status.z,test.mall.floor,test.wallet.balance,test.street.id,test.street.heat,test.street.points]))}
const travel=async i=>{await press('m');await p.locator('#poiList button').nth(i).evaluate(e=>e.click());assert(await p.isVisible('#travel'));await click('#travel')}
await click('#setupBtn');await snap('setup')
await p.evaluate(()=>{let b=document.querySelectorAll('#prefGrid button');b[0].click();b[0].click();b[0].click();b[1].click();b[1].click();b[1].click();b[1].click()})
await click('#prefsBack');await click('#freeBtn');await snap('night')
assert.equal(await p.evaluate(()=>test.ambience.kind),3)
await p.evaluate(()=>{test.prefs.weather=1})
await travel(0)
await p.evaluate(()=>{test.keys.add('ShiftLeft');test.keys.add('KeyW');test.step(.04,68);test.keys.clear()});await snap('mall')
await p.evaluate(()=>{test.keys.add('ShiftLeft');test.keys.add('KeyW');for(let n=0;n<240&&test.p.z>152.7;n++)test.step(.04,1);test.keys.clear()})
await snap('lift');await press('e')
assert.equal(await p.evaluate(()=>test.mall.floor),1)
await p.evaluate(()=>test.teleport(141,157));await press('e');await click('#box button:first-of-type')
assert.equal(await p.evaluate(()=>test.wallet.balance),195)
await snap('bought');await travel(1);await press('e');await click('#box button:first-of-type')
assert.equal(await p.evaluate(()=>test.wallet.balance),187)
await travel(3);await press('Tab');assert.equal(await p.evaluate(()=>test.street.id),-1)
await travel(4);await press('Tab');await snap('sanayi')
assert.equal(await p.evaluate(()=>test.street.id),0)
await p.mouse.down({button:'right'})
for(let i=0;i<3;i++){
 await p.mouse.down();await p.mouse.up()
 await p.evaluate(()=>{for(let n=0;n<6;n++)test.frame(.055)})
}
await p.mouse.up({button:'right'});await snap('chase')
assert(await p.evaluate(()=>test.street.heat>0))
assert(await p.evaluate(()=>test.street.points>0))
await press('m');await p.locator('#poiList button').first().evaluate(e=>e.click());assert(!await p.isVisible('#travel'));await press('m')
await press('x')
const tracking=await p.evaluate(()=>{
 let {street,ops,p}=test,at=street.cop.root.position.distanceTo(p),best=at
 for(let k=0;k<360&&street.heat;k++){
  ops.step(p,null,60+k*.065,.065,0,0,0)
  best=Math.min(best,street.cop.root.position.distanceTo(p))
 }
 return {at,best,heat:street.heat}
})
console.log('chase',tracking)
assert(tracking.best<tracking.at-6 && tracking.heat===0)
await press('Escape');await snap('paused')
assert.equal(await p.evaluate(()=>test.status.mode),'modal')
await p.reload();await p.waitForFunction(()=>window.test);assert.equal(await p.evaluate(()=>test.wallet.balance),177);assert.equal(await p.evaluate(()=>test.wallet.top),'#304565');assert.equal(await p.evaluate(()=>test.prefs.weather),3);assert.deepEqual(fails,[]);console.log("PASS city")
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
