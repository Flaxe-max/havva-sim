const pw=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1000,height:600},offline:true})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
await p.goto(require('url').pathToFileURL(require('path').resolve('qa/test.html')).href)
await p.waitForFunction(()=>window.test)
const key=k=>p.keyboard.press(k),warp=(x,z)=>p.evaluate(([x,z])=>test.teleport(x,z),[x,z])
const choose=async n=>p.evaluate(n=>{const btn=[...document.querySelectorAll('#box button')].find(b=>b.innerText.includes(n));if(!btn)throw Error(document.querySelector('#box').innerText);btn.click()},n)
await p.click('#freeBtn');await key('t');await p.click('[data-app=life]')
await choose('İş panosu');await choose('Sabah')
for(const q of [[-55,-10],[-54,97],[38,155]]){await warp(...q);await key('e')}
assert.equal(await p.evaluate(()=>test.wallet.balance),315)
for(const [job,points] of [['Son minibüs',[[-20,223],[-140,109],[155,186]]],['Gece turu',[[-140,281],[-20,223],[155,186],[-140,281]]],['Bir kare',[[-117,30],[-54,97],[79,182.7]]],['Kayıp kayıt',[[54,-10.8],[-54,97],[79,182.7]]]]){
 if(job==='Son minibüs'){await warp(-5,7);await key('f');await p.evaluate(()=>test.step(.05,30))}
 if(job==='Bir kare'){await key('f');await p.evaluate(()=>test.step(.05,30))}
 await key('l');await choose('İş panosu');await choose(job)
 for(const [i,q] of points.entries()){await warp(...q);await key('e');if(job==='Bir kare'&&i<2)await choose('ekle');if(job==='Kayıp kayıt'&&i===2)await choose('gizle')}
 console.log(job,await p.evaluate(()=>test.daily.life.done))
}
await key('l');await choose('İş panosu');await choose('Şehir finali');await choose('Gazeteyi bas')
assert(await p.evaluate(()=>test.daily.life.ending));assert.deepEqual(errors,[]);console.log('PASS jobs')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
