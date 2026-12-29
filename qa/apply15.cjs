const fs=require("fs")
function edit(f,fn){let path='src/'+f,s=fs.readFileSync(path,'utf8');fs.writeFileSync(path,fn(s))}
edit('patrol.js',s=>s.replace('a.hp=3;a.down=0;a.body.rotation.x=0','a.dead=false;a.hp=3;a.down=0;a.body.rotation.x=0;a.body.position.y=0').replace('if(exit>0){',`if(a.dead){
   car.door.rotation.y=0;prop.visible=muzzle.visible=trace.visible=false
   a.body.rotation.x=-Math.min(1.55,(t-a.down)*4)
   a.body.position.y=.14;a.root.visible=t-a.down<12
   return Infinity
  }
  if(exit>0){`).replace('run=4.5;','driver.down=0;driver.hp=2;driver.body.rotation.x=0;run=4.5;').replace('run-=dt;driver.root.visible=run>0;', 'run-=dt;driver.root.visible=run>0;if(driver.down){driver.body.rotation.x=-Math.min(1.54,(t-driver.down)*4);return}'))
edit('streets.js',s=>"import {response} from './response'\n"+s.replace("const patrol=officers(state,sound,toast,safe)", "const patrol=officers(state,sound,toast,safe),support=response(state,sound,toast,safe);state.support=support").replace("patrol.clear();car.door","support.clear();patrol.clear();car.door").replace("let seen=dist<42", "support.tick(p,ride,t,dt)\n  let seen=dist<42&&!state.officer.dead").replace("for(let npc of [...rivals,state.officer])", "for(let npc of people)").replace("if(npc.down||!npc.root.visible)continue","if(npc.down||!npc.root.visible||safe(q.x,q.z))continue").replace("target.hp-=", "target.hp??=2;target.hp-=").replace("if(target.hp<=0&&target===state.officer)patrol.stagger()",`if(target.hp<=0&&target.kind==='patrol'){target.dead=true;target.down=t;state.heat=30;toast('Takviye çağrıldı.')}
   else if(target.kind!=='rival'&&target.kind!=='patrol'){
    if(target.hp<=0){target.down=t;target.hp=2}
    target.fear=t+8
   }`).replace("+' sn')", "+' sn')+'   /   '+state.count+' POLİS'"))
edit('response.js',s=>s.replace('if(u.agent.dead)continue','if(u.agent.dead){u.ai.tick(u.fake,p,ride,t,dt);continue}'))
edit('people.js',s=>s.replace("if(d<35)", "if(d<35)"))
edit('atlas.js',s=>s.replace("if(street.heat)draw", "if(street.heat)for(const u of street.support.units)if(u.live&&!u.agent.dead)draw(u.agent.root.position,'#579aff',10)\n if(street.heat&&!street.officer.dead)draw"))
edit("index.html",s=>s.replace("V 1.4","V 1.5").replace("initial-scale=1","initial-scale=1,viewport-fit=cover"))
edit("../desktop/Host.cs",s=>s.replace("1.4.0.0","1.5.0.0"))
edit("../package.json",s=>s.replace("1.4.0","1.5.0"))

