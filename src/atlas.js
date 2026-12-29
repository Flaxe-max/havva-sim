import {spots} from './mall'
import {street,rivals} from './streets'
export const colors={bag:'#ffaf69',target:'#e99382',cart:'#7ae5b6',tree:'#94d697',school:'#96caff',cup:'#ffd198',gear:'#ed7f64',train:'#d6d9e6',film:'#bea8ff',bus:'#94bcda',flag:'#fff0af',club:'#ec7dff'}
const paths={
 school:'M2 9L12 3L22 9L12 15Z M5 11V17Q12 23 19 17V11 M22 9V17',
 bag:'M4 8H20L21 21H3Z M8 10V6A4 4 0 0 1 16 6V10',
 target:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12 M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12 M12 1V6 M12 18V23 M1 12H6 M18 12H23',
 cart:'M1 3H4L8 16H19L22 7H6 M9 20H10 M18 20H19',
 tree:'M12 2L4 12H8L3 18H21L16 12H20Z M12 18V23',
 train:'M5 5Q5 2 12 2Q19 2 19 5V16H5Z M5 10H19 M8 16L4 22 M16 16L20 22 M8 13H9 M15 13H16',
 cup:'M3 8H17V13Q17 19 10 19Q3 19 3 13Z M17 9H21V13H17 M7 2V5 M12 2V5 M2 22H19',
 gear:'M3 21V8L9 12V8L15 12V3H19L21 21Z M8 16V18 M12 16V18 M16 16V18',
 film:'M3 8H21V21H3Z M3 8L2 5L20 2L21 5Z M10 12L15 15L10 18Z',
 bus:'M4 4H20V18H4Z M4 12H20 M7 18V21 M17 18V21 M7 15H8 M16 15H17',
 flag:'M5 22V3H19L16 8L19 13H5',
 club:'M9 18V5L21 3V16 M9 18A3 3 0 1 1 3 18A3 3 0 1 1 9 18 M21 16A3 3 0 1 1 15 16A3 3 0 1 1 21 16'
}
export function badges(c,loc,full,p){
 const size=full?Math.min(24,c.canvas.width*.015):20
 for(const [name,x,z,icon] of spots){
 let [a,b]=loc(x,z)
 if(!full&&Math.hypot(a-230,b-230)>210)continue
 c.save();c.translate(a,b);c.fillStyle=colors[icon];c.strokeStyle='#101b29';c.lineWidth=3
 c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.fill();c.stroke()
 c.save();c.scale(size/17,size/17);c.translate(-12,-12);c.lineWidth=2.1;c.lineJoin=c.lineCap='round';c.stroke(new Path2D(paths[icon]));c.restore()
 if(full){
  const fs=Math.max(13,size*.93)
  c.font='bold '+fs+'px Segoe UI';c.lineWidth=5;c.fillStyle='#f1f5f8';c.textAlign='center'
  let y1=(icon==='cart'||icon==='cup'||icon==='tree'||icon==='gear'||icon==='bag')?size+fs+2:-size-6
  const text=icon==='school'?'Duatepe Lisesi':name
  c.strokeText(text,0,y1);c.fillText(text,0,y1)
 }
 c.restore()
 }
 const draw=(v,col,r)=>{let [a,b]=loc(v.x,v.z);c.fillStyle=col;c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill();c.strokeStyle='#221d28';c.lineWidth=2;c.stroke()}
 if(street.duoPos)draw(street.duoPos,'#57f5dd',full?7:10)
 if(street.heat)for(const u of street.support.units)if(u.live&&!u.agent.dead)draw(u.agent.root.position,'#579aff',10)
 if(street.heat&&!street.officer.dead)draw(street.foot?street.officer.root.position:street.cop.root.position,Date.now()%500<250?'#4d91ff':'#ff546a',13)
 for(let npc of rivals)if(!npc.down&&npc.root.position.distanceTo(p)<55)draw(npc.root.position,'#ff6855',full?5:9)
}
export function closest(point){return spots.findIndex(([,x,z])=>Math.hypot(point[0]-x,point[1]-z)<11)}
