const pw=require('playwright-core'),url=require('url')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
 let p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log('error',e.message));p.on('console',m=>console.log(m.type(),m.text().slice(0,640)))
 await p.goto(url.pathToFileURL(require('path').resolve('qa/test.html')).href)
 await p.waitForFunction(()=>window.test,null,{timeout:15000})
 let snap=async name=>{await p.waitForTimeout(600);await p.screenshot({path:'qa/'+name+'.jpg',quality:90,timeout:20000});console.log(name,await p.evaluate(()=>test.status))}
 await snap('menu');await p.keyboard.press('Enter');await p.evaluate(()=>test.teleport(0,7.82));await snap('game')
 await p.keyboard.press('m');await snap('map');await p.keyboard.press('m')
 await p.evaluate(()=>test.teleport(2.6,6.6));await p.keyboard.press('f');await p.evaluate(()=>{test.step(.05,48)});await snap('bike')
 await p.keyboard.press('f');await p.evaluate(()=>{test.step(.05,24);test.teleport(-5,7)});await p.keyboard.press('f');await p.evaluate(()=>test.step(.05,52));await snap('car')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
