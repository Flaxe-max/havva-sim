const pw=require('playwright-core'),url=require('url'),assert=require('assert/strict')
;(async()=>{
const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1088,height:612},offline:true})
const fails=[]
p.on('pageerror',e=>{console.log(e);fails.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-480));fails.push(m.text())}})
await p.goto(url.pathToFileURL(require('path').resolve('qa/test.html')).href)
await p.waitForFunction(()=>window.test)
const press=k=>p.keyboard.press(k),click=app=>p.locator('[data-app="'+app+'"]').click({timeout:4200})
const snap=async name=>{await p.waitForTimeout(550);await p.screenshot({path:'qa/'+name+'.jpg',quality:92});console.log(name,await p.evaluate(()=>[test.status.mode,test.status.ride,test.status.x,test.status.z,test.call.phase,test.street.heat,test.street.shots]))}
const step=n=>p.evaluate(n=>test.step(.05,n),n)
const pickup=()=>p.evaluate(()=>{const q=test.call.curb;test.teleport(q.x,q.z+2)})
await p.click('#freeBtn')
await press('t');await snap('phone')
await click('uber');await click('to5');await snap('order');await click('book')
await step(129);assert.equal(await p.evaluate(()=>test.call.phase),'waiting')
await pickup();await snap('pickup');await press('f');await step(114);await snap('taxi')
assert.equal(await p.evaluate(()=>test.call.phase),'ride')
await step(1150);assert.deepEqual(await p.evaluate(()=>test.pin),[-54,97])
assert(await p.evaluate(()=>!test.status.ride&&test.wallet.balance===228&&test.call.phase==='off'&&Math.hypot(test.p.x+54,test.p.z-97)<40))
await press('t');await click('garage');await snap('garage');await click('car1');await step(139);await pickup();await press('f');await step(28)
assert.equal(await p.evaluate(()=>test.status.ride),'Motosiklet')
await press('f');await step(25)
await press('t');await click('garage');await click('car0');await step(139);await pickup();await press('f');await step(31);assert.equal(await p.evaluate(()=>test.status.ride),'Otomobil')
await press('f');await step(27)
await p.evaluate(()=>{
 let v=test.traffic.find(v=>v.root.visible&&Math.abs(v.root.position.x)>65&&v.speed>2) || test.traffic.find(v=>v.root.visible&&Math.abs(v.root.position.x)>65)
 if(!v)throw Error('No moving vehicle')
 const q=v.root.position;test.teleport(q.x,q.z+1.5)
 window.which=v
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}))
})
await step(28)
await snap('taken')
assert(await p.evaluate(()=>which.taken&&test.street.heat>0&&test.status.ride==='Otomobil'))
await press('f');await step(32)
await p.evaluate(()=>{
 let {street,p,ops}=test
 test.teleport(-187,252)
 street.cop.root.position.set(-187,.033,244);street.heat=19;ops.equip(0)
 for(let i=0;i<62;i++)ops.step(p,null,95+i*.05,.05,0,0,0)
})
await snap('patrol')
assert(await p.evaluate(()=>test.street.foot&&test.street.shots>0))
await p.evaluate(()=>{
 const {street}=test
 const q=street.cop.root.position; test.teleport(q.x+1,q.z+1)
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}))
})
await step(29)
assert(await p.evaluate(()=>test.street.cop.taken&&test.status.ride==='Polis aracı'))
await snap('cruiser')
assert.deepEqual(fails,[]);console.log('PASS transport')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
