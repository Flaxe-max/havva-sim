const fs=require('fs')
function edit(f,fn){let path='src/'+f,s=fs.readFileSync(path,'utf8');fs.writeFileSync(path,fn(s))}
edit('main.js',s=>s.replace("if(mode==='wheel')select()", "if(mode==='wheel'&&!mobile)select()").replace("if(k==='KeyC')daily.switchHero()", "if(k==='KeyC'&&!boarding&&!street.heat&&!ride)daily.switchHero()").replace("['Bagaj','B']", "['Karakter değiştir','C'],['Bagaj','B']").replace('if(mode===\'hud\'&&street.id>=0){if(e.button', "if(mobile)return;if(mode==='hud'&&street.id>=0){if(e.button"))
edit('touch.js',s=>s.replace("if(id!==-1)return","if(id!==-1)return").replace("if(k==='aim'||k==='shot')press(k,true)", "if(k==='aim'||k==='shot')press(k,true)").replace("else change(k,true)","else if(['KeyA','KeyD','KeyW','KeyS','Space'].includes(k))change(k,true);else{emit(k,true);emit(k,false)}").replace("window.addEventListener('blur',cancel)", "window.addEventListener('blur',cancel);board.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()})"))
edit("life.js",s=>s.replace("if(!read().free||active!==null", "if(!read().free||active!==null").replace("if(life.room)", "if(life.room)"))
edit("../qa/touch.cjs",s=>s.replace("await tap('Tab');", "console.log(await p.evaluate(()=>test.status));await tap('Tab');console.log(await p.evaluate(()=>test.status));").replace("waitForSelector('#wheel')","waitForSelector('#wheel',{timeout:4000})"))

