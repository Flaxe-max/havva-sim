const pw=require('playwright-core'),url=require('url'),assert=require('assert/strict')
;(async()=>{
const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1152,height:648},offline:true})
 const bad=[]
 p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>{if(m.type()==='error')bad.push(m.text())})
 await p.goto(url.pathToFileURL(require('path').resolve('qa/test.html')).href)
 await p.waitForFunction(()=>window.test)
 await p.click('#freeBtn')
 await p.evaluate(()=>{test.teleport(95,202,Math.PI*.5);test.prefs.clockSpeed=0;test.prefs.weather=1})
 for(const name of ['dusk','late']){
  if(name==='late'){
   await p.keyboard.press('p')
   await p.locator('#box button').nth(2).evaluate(e=>e.click())
   await p.evaluate(()=>{let btn=document.querySelectorAll('#prefGrid button')[1];btn.click();btn.click();btn.click()})
   await p.keyboard.press('Escape');await p.keyboard.press('Escape')
  }
  await p.waitForTimeout(1450)
  await p.screenshot({path:'qa/'+name+'.jpg',quality:92});console.log(name,await p.evaluate(()=>[document.querySelector('#hour').innerText,test.status.mode]))
 }
 const routes=await p.evaluate(()=>{
   let {service,call,p}=test,failures=[]
   for(let i=0;i<12;i++){
    service.request(p,i,null)
    for(let k=0;k<180&&call.phase==='coming';k++)service.tick(.05)
    if(call.phase!=='waiting')failures.push(i)
    service.board()
    for(let k=0;k<1500&&call.phase==='ride';k++)service.tick(.05)
    if(call.phase!=='arrived'||call.car.root.position.distanceTo(call.destination)>.1)failures.push(i)
    service.reset()
   }
   return failures
 })
 assert.deepEqual(routes,[]);assert.deepEqual(bad,[]);console.log('PASS 12 routes, lighting')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
