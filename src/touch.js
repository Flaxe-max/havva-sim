export const mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
export function touch(read,look,press,choose){
 if(!mobile)return ()=>{}
 document.body.classList.add('mobile')
 const board=document.createElement('div')
 board.id='pad';document.body.append(board)
 const emit=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}))
 const held=new Set()
 function change(k,state){
  if(held.has(k)===state)return
  state?held.add(k):held.delete(k);emit(k,state)
 }
 const stick=document.createElement('div');stick.id='joystick';stick.innerHTML='<i></i>';board.append(stick)
 const zone=document.createElement('div');zone.id='drag';board.append(zone)
 function pad(el,begin,move,end){
  let id=-1
  el.onpointerdown=e=>{
   if(id!==-1)return
   e.preventDefault();id=e.pointerId;el.setPointerCapture(id);begin(e)
  }
  el.onpointermove=e=>{if(id===e.pointerId)move?.(e)}
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(id===e.pointerId){id=-1;end?.()}}
 }
 const controls=[]
 function btn(label,k,x,y,states,cls=''){
  let el=document.createElement('button')
  el.textContent=label;el.className=cls;el.dataset.key=k
  el.style.right='calc(var(--unit)*'+x+' + env(safe-area-inset-right))'
  if(y>=0)el.style.bottom='calc(var(--unit)*'+y+' + env(safe-area-inset-bottom))'
  else el.style.top='calc(var(--unit)*'+(-y)+')'
  board.append(el);controls.push([el,states])
  pad(el,()=>{
   if(k==='aim'||k==='shot')press(k,true)
   else if(k==='Tab')emit(k,true)
   else if(['KeyA','KeyD','KeyW','KeyS','Space'].includes(k))change(k,true);else{emit(k,true);emit(k,false)}
  },null,()=>{
   if(k==='aim'||k==='shot')press(k,false)
   else if(k!=='Tab')change(k,false)
  })
 }
 const world=['walk','armed','ride'],combat=['armed','range']
 btn('Ⅱ','Escape',.25,-.16,[...world,'wheel','range','focusGame','cinema','modal','mapLayer','prefs','phone'])
 btn('Tel','KeyT',1.37,-.16,world)
 btn('İş','KeyL',2.49,-.16,world)
 btn('Harita','KeyM',3.61,-.16,world)
 btn('Hikâye','KeyJ',4.73,-.16,world)
 btn('Geç','Space',.25,.33,['cinema'])
 btn('Seç','KeyE',.25,.33,['focusGame'])
 btn('←','KeyA',2.5,.33,['focusGame']);btn('→','KeyD',1.38,.33,['focusGame'])
 btn('Bin','KeyF',1.46,.27,['walk','armed'])
 btn('İn','KeyF',2.7,.27,['ride'])
 btn('E','KeyE',.26,1.51,world,'accent')
 btn('⇄','KeyC',1.46,1.51,['walk','armed','ride'])
 btn('Atla','Space',.26,.27,['walk'])
 btn('Çark','Tab',2.66,.27,['walk','armed','range'])
 btn('Ateş','shot',.26,.27,combat,'accent')
 btn('Nişan','aim',1.46,1.51,combat)
 btn('Doldur','KeyR',2.66,1.51,combat)
 btn('Kaldır','KeyX',3.86,.27,['armed'])
 btn('Gaz','KeyW',.26,.27,['ride'],'accent')
 btn('Geri','KeyS',1.48,.27,['ride'])
 btn('Fren','Space',1.48,1.51,['ride'])
 btn('Radyo','KeyV',2.7,1.51,['ride'])
 btn('Korna','KeyG',3.92,.27,['ride'])
 btn('Kurtar','KeyR',3.92,1.51,['ride'])
 btn('Bagaj','KeyB',3.86,.27,['walk'])
 let lastX,lastY,state=''
 pad(zone,e=>{lastX=e.clientX;lastY=e.clientY},e=>{look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY})
 const axis=e=>{
  const b=stick.getBoundingClientRect(),x=(e.clientX-b.x)/b.width*2-1,y=(e.clientY-b.y)/b.height*2-1
  const m=Math.max(1,Math.hypot(x,y))
  stick.firstChild.style.transform='translate('+x/m*70+'%,'+y/m*70+'%)'
  change('KeyA',x<-.26);change('KeyD',x>.26)
  if(state!=='ride'){change('KeyW',y<-.26);change('KeyS',y>.26);change('ShiftLeft',m>1||Math.hypot(x,y)>.78)}
 }
 function release(){
  stick.firstChild.style.transform=''
  for(const k of ['KeyA','KeyD','KeyW','KeyS','ShiftLeft'])if(state!=='ride'||!['KeyW','KeyS'].includes(k))change(k,false)
 }
 pad(stick,axis,axis,release)
 function cancel(){for(let k of [...held])change(k,false);release();press('aim',false);press('shot',false)}
 window.addEventListener('blur',cancel);board.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()})
 document.getElementById('wheel').addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse')return
  e.preventDefault();const dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2
  if(Math.hypot(dx,dy)>28)choose((Math.round(Math.atan2(dx,-dy)*2/Math.PI)+4)%4)
 })
 return ()=>{
  let next=read();if(next===state)return
  cancel();state=next;board.dataset.state=state
  for(let [el,list] of controls)el.hidden=!list.includes(state)
  stick.hidden=!world.includes(state);zone.hidden=stick.hidden&&state!=='range'
 }
}
