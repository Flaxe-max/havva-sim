const fs=require('fs')
let s=fs.readFileSync('src/main.js','utf8')
s="import {mobile,touch} from './touch'\nlet pad=()=>{}\n"+s.replace("function frame(dt){","function frame(dt){\n pad()").replace("quality([.7,1,1.25][prefs.quality])","quality(mobile?.68:[.7,1,1.25][prefs.quality])").replace("function loop(now){",`pad=touch(()=>mode==='hud'?(ride?'ride':street.id>=0?'armed':'walk'):mode,
 (x,y)=>{if(mode==='range')park.look(x,y);else{heading-=x*.006*prefs.sensitivity;pitch=clamp(pitch+y*.004*prefs.sensitivity,-.53,.95);driveLook=simTime+1.4}},
 (k,down)=>{let o=mode==='range'?park.state:street;if(k==='aim')o.aim=down;else{o.shoot=down;if(down)o.tap=true}},
 i=>{choice=i;highlight(choice);select()})
 function loop(now){`).replace("if(mode==='hud'&&street.id<0", "if(mode==='hud'&&street.id<0").replace("else if(!cityMode()&&simTime<12","else if(!mobile&&!cityMode()&&simTime<12")
fs.writeFileSync('src/main.js',s)
fs.appendFileSync('src/interface.html',fs.readFileSync('src/mobile.html','utf8'))

