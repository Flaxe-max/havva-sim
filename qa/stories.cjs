const pw=require('playwright-core'),url=require('url'),assert=require('assert/strict')
;(async()=>{
const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1080,height:648},offline:true})
 const bad=[]
 p.on('pageerror',e=>{console.log(e);bad.push(e.message)});p.on('console',m=>{if(m.type()==='error'){console.log(m.text());bad.push(m.text())}})
 await p.goto(url.pathToFileURL(require('path').resolve('qa/test.html')).href);await p.waitForFunction(()=>window.test)
 const press=k=>p.keyboard.press(k),choose=i=>p.locator('#box button').nth(i).click()
 const state=()=>p.evaluate(()=>[test.status.mode,test.movie.state.id,test.movie.state.step,test.status.ride,test.movie.state.arrived])
 const snap=async name=>{await p.waitForTimeout(440);await p.screenshot({path:'qa/'+name+'.jpg',quality:93});console.log(name,await state())}
 const warp=(x,z)=>p.evaluate(([x,z])=>test.teleport(x,z),[x,z])
 const step=(n)=>p.evaluate(n=>test.step(.05,n),n)
 const skip=async()=>{assert.equal((await state())[0],'cinema');await press('Space')}
 await snap('title2')
 await p.click('#chaptersBtn');await choose(0);await snap('opening');await skip()
 await press('e');await skip()
 await warp(-48,95.7);await press('f');await step(30);assert.equal((await state())[3],'Otomobil')
 await warp(79,190);await p.waitForFunction(()=>test.movie.state.step===2)
 await press('f');await step(30);await warp(79,182.8);await press('e')
 assert.equal((await state())[0],'focusGame')
 await p.evaluate(()=>test.movie.state.focus=.68);await snap('projector');await press('e');await skip()
 assert.equal((await state())[2],3)
 await press('j');await choose(1);await snap('introDog');await skip()
 await press('e');await snap('search')
 await warp(-160.2,95.5);await press('e');await snap('found');await skip()
 await p.evaluate(()=>{for(let [x,z] of [[-161,94],[-153,93],[-140,93],[-140,107]]){test.teleport(x,z);for(let n=0;n<64;n++)test.movie.update(.05,test.p)}})
 await snap('back');assert((await state())[4]);await press('e');await skip()
 assert.equal((await state())[2],3)
 await press('j');await choose(2);assert.equal((await state())[1],-1)
 await press('p');await choose(2);await p.click('#prefsBack');await press('Escape')
 assert.deepEqual(bad,[]);console.log('PASS')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
