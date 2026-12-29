import {badges} from './atlas'
import {mall,mallMap} from './mall'
import {walls,footprints,trees,places,roads} from './city'
import {call} from './dispatch'
import {rides,traffic} from './vehicles'
import {clamp,PI} from './scene'
const W=315,H=193,cell=(x,z)=>clamp(Math.round((x+330)/2),0,W-1)+W*clamp(Math.round((z+76)/2),0,H-1)
const xy=k=>[2*(k%W)-330,2*Math.floor(k/W)-76]
let cost=new Float32Array(W*H),last=0,progress=[]
export function initRoute(){
 cost.fill(3)
 for(let [x,z,a,b] of roads){
 let n=Math.hypot(a-x,b-z)
 for(let i=0;i<n;i+=1)for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){
 let k=cell(x+(a-x)*i/n,z+(b-z)*i/n)+v*W+u
 cost[k]=1
 }}
 for(let {x,z,a,b} of walls){
 for(let j=Math.floor((z-b+76)/2);j<=Math.ceil((z+b+76)/2);j++)
 for(let i=Math.floor((x-a+330)/2);i<=Math.ceil((x+a+330)/2);i++)
 if(Math.abs(2*i-330-x)<a+.93&&Math.abs(j*2-76-z)<b+.93)cost[j*W+i]=99
 }
}
export function path(x,z,goal){
 let start=cell(x,z),end=cell(...goal)
 const prev=new Int32Array(cost.length),dist=new Float32Array(cost.length).fill(Infinity),pending=[[start,0]]
 dist[start]=0
 while(pending.length){
 let top=0
 for(let i=1;i<pending.length;i++)if(pending[i][1]<pending[top][1])top=i
 let [p]=pending[top];pending[top]=pending.at(-1);pending.pop()
 if(p===end)break
 for(let k of [p+W,p-W,p-1,p+1]){
 let score=dist[p]+cost[k]
 if(score<dist[k]){
 prev[k]=p;dist[k]=score
 pending.push([k,score+Math.abs(k%W-end%W)+Math.abs(Math.floor(k/W)-Math.floor(end/W))])
 }}
 }
 let out=[goal]
 for(let k=end;k!==start&&out.length<1200;k=prev[k])out.push(xy(k))
 out.push([x,z]);return out
}
export let pin=null
export function setPin(p){pin=p;last=0}
export function resetRoute(){last=0}
export function mapDraw(c,p,yaw,goal,full=false){
 if(mall.active&&!full)return mallMap(c,p)
 let w=c.canvas.width,h=c.canvas.height,scale=full?Math.min(w/635,h/406):3.8,rot=full?0:yaw
 if(!last||performance.now()-last>420){
 last=performance.now();progress=[goal,pin].map(g=>g?path(p.x,p.z,g):[])
 }
 let cx=full?-21:p.x,cz=full?110:p.z
 const loc=(x,z)=>[w*.5+scale*((x-cx)*Math.cos(rot)-(z-cz)*Math.sin(rot)),h*.5+scale*((x-cx)*Math.sin(rot)+(z-cz)*Math.cos(rot))]
 c.fillStyle='#12222e';c.fillRect(0,0,w,h)
 function line(list,col,l){
 if(!list.length)return
 c.beginPath();c.strokeStyle=col;c.lineWidth=l;c.lineCap='round';c.lineJoin='round'
 for(let a of list)c.lineTo(...loc(...a))
 c.stroke()
 }
 function dot(x,z,r,col){
 c.fillStyle=col;c.beginPath();c.arc(...loc(x,z),r,0,PI*2);c.fill()
 }
 if(full){for(let i=0;i<w;i+=40){c.fillStyle='#243645';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}}
 c.save();c.translate(w/2,h/2);c.rotate(rot);c.scale(scale,scale);c.translate(-cx,-cz)
 c.fillStyle='#2e414a';c.fillRect(-321,-69,601,368)
 c.fillStyle='#233240'
 for(let [x,z,a,b] of footprints)c.fillRect(x-a/2,z-b/2,a,b)
 c.fillStyle='#366454'
 for(let [x,z] of trees)c.fillRect(x-2.5,z-2.5,5,5)
 for(let [x,z] of [[-129,34],[-149,102],[53,238]])c.fillRect(x-25,z-22,50,44)
 c.fillStyle='#556675';c.fillRect(-34,-57,68,48)
 c.fillStyle='#293546';c.fillRect(-28,-47,56,15)
 c.restore()
 for(let [x,z,a,b,n] of roads)line([[x,z],[a,b]],'#81909a',scale*n*.69)
 for(let [i,road] of progress.entries()){
 line(road,'#243241',full?11:15);line(road,i?'#32ebd5':'#ffcc39',full?6:9)
 }
 if(!full)for(const v of traffic){
  if(!v.root.visible||v.taken||v.root.position.distanceTo(p)>56)continue
  const [a,b]=loc(v.root.position.x,v.root.position.z)
  c.save();c.translate(a,b);c.rotate(rot-v.yaw);c.fillStyle='#394a58';c.fillRect(-4,-8,8,16);c.fillStyle='#dce7eb';c.fillRect(-3,3,6,4);c.restore()
 }
 for(let {root,bike} of [...rides,...traffic.filter(v=>v.taken)]){
 let {x,z}=root.position,[a,b]=loc(x,z)
 c.save();c.translate(a,b);c.fillStyle='#192736';c.beginPath();c.arc(0,0,full?12:16,0,PI*2);c.fill()
 c.fillStyle='#fff3c8';c.font='bold '+(full?16:22)+'px Segoe UI';c.textAlign='center';c.fillText(bike?'M':'A',0,full?5:7);c.restore()
 }
 if(goal){
 let [x,z]=goal,[a,b]=loc(x,z)
 c.save();c.translate(a,b);c.rotate(PI/4);c.fillStyle='#1c2331';c.fillRect(-13,-13,26,26);c.fillStyle='#ffcf35';c.fillRect(-10,-10,20,20);c.restore()
 }
 if(pin)dot(...pin,11,'#32ebd5')
 badges(c,loc,full,p)
 if(call.car){
  let pt=call.phase==='ride'?call.destination:call.curb
  if(call.phase==='ride')line(call.path.map(v=>[v.x,v.z]),'#5cffe5',full?5:8)
  if(call.phase==='coming')dot(call.car.root.position.x,call.car.root.position.z,10,'#ecfffe')
  dot(pt.x,pt.z,full?15:21,'#0e2032');dot(pt.x,pt.z,full?10:15,'#70ffd8')
 }
 if(!full){
 let a=w/2+Math.sin(yaw)*(w/2-28),b=h/2-Math.cos(yaw)*(h/2-28)
 c.fillStyle='#121b28';c.beginPath();c.arc(a,b,24,0,PI*2);c.fill();c.font='bold 28px Arial';c.textAlign='center';c.fillStyle='white';c.fillText('N',a,b+10)
 }
 c.save();c.translate(...loc(p.x,p.z));c.rotate(rot-yaw)
 c.beginPath();c.moveTo(0,-24);c.lineTo(16,18);c.lineTo(0,10);c.lineTo(-16,18);c.closePath()
 c.fillStyle='white';c.strokeStyle='#101825';c.lineWidth=6;c.stroke();c.fill();c.restore()
}
export function pointAt(canvas,e){
 let r=canvas.getBoundingClientRect(),s=Math.min(r.width/635,r.height/406)
 return [clamp((e.clientX-r.left-r.width/2)/s-21,-310,260),clamp((e.clientY-r.top-r.height/2)/s+110,-60,284)]
}
