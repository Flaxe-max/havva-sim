const pw=require('playwright-core'),url=require('url'),assert=require('assert/strict')
;(async()=>{
const browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 let errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const ready=()=>page.waitForFunction(()=>window.test,null,{timeout:20000})
 const press=k=>page.keyboard.press(k)
 const state=()=>page.evaluate(()=>test.status)
 const snap=async name=>{await page.waitForTimeout(300);await page.screenshot({path:'qa/'+name+'.jpg',quality:92});console.log(name,await state())}
 const warp=(x,z,yaw=0)=>page.evaluate(([x,z,yaw])=>test.teleport(x,z,yaw),[x,z,yaw])
 const walk=(n,...keys)=>page.evaluate(([n,keys])=>{keys.forEach(k=>test.keys.add(k));test.step(.04,n);test.keys.clear()},[n,keys])
 const choose=async i=>page.locator('#box button').nth(i).click()
 await page.goto(url.pathToFileURL(require('path').resolve('qa/test.html')).href)
 await ready();await press('Enter')
 await warp(0,7.82);await walk(245,'ShiftLeft','KeyW');await snap('class')
 assert.equal((await state()).stage,1)
 await press('e');await snap('quiz')
 await choose(0);assert((await page.locator('#hint').innerText()).length>8)
 await choose(1);assert.equal((await state()).stage,2)
 await page.reload();await ready();await press('Enter');assert.equal((await state()).stage,2)
 await walk(232,'ShiftLeft','KeyW');let pos=await state();console.log('exit',pos);assert(pos.z>-5)
 await press('m');await page.locator('#map').click({position:{x:140,y:200}});await snap('route');await press('m')
 for(const [i,x,z] of [[2,54,-10.8],[3,-54,97],[4,-140,107],[5,0,-44],[6,38,155]]){
 await warp(x,z);await press('e');assert.equal((await state()).mode,'modal')
 if(i===3)await snap('photo')
 await choose(i===4?1:0);assert.equal((await state()).stage,i+1)
 }
 console.log('7 objectives passed')
 for(let [n,x,z] of [['bike',4,7],['car',-5,7]]){
 await warp(x,z);await press('f');await walk(44);assert.equal((await state()).seat,1)
 await walk(42,'KeyW');let s=await state();console.log(n,s);assert(s.speed>9)
 await walk(8,'KeyW','KeyA');let turn=await state();assert(Math.abs(turn.face-s.face)>.05)
 await walk(36,'Space');assert.equal((await state()).speed,0)
 await press('r');await page.mouse.move(320,360);await page.mouse.down();await page.mouse.move(580,360,{steps:4});await page.mouse.up()
 await page.waitForTimeout(720);await snap(n+'side')
 await press('f');await walk(40);assert.equal((await state()).seat,0)
 }
 await press('p');await choose(5);await choose(1);assert.equal((await state()).stage,0)
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


