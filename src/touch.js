export const mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
// Direct analog + hold state read directly every frame so movement NEVER desyncs or sticks on iOS/Android
export const touchState={
 x:0,y:0,active:false,
 gas:false,rev:false,brake:false,
 reset(){this.x=0;this.y=0;this.active=false;this.gas=false;this.rev=false;this.brake=false}
}

export function touch(read,look,press,choose){
 if(!mobile)return ()=>{}
 document.body.classList.add('mobile')
 // Suppress iOS/Android native long-press text selection, copy/paste callouts, and pinch zoom
 for(const ev of ['contextmenu','selectstart','dragstart','gesturestart','gesturechange']){
  window.addEventListener(ev,e=>{if(e.target?.tagName!=='INPUT')e.preventDefault()},{passive:false,capture:true})
 }
 const board=document.createElement('div')
 board.id='pad';document.body.append(board)
 const emit=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}))
 const stick=document.createElement('div');stick.id='joystick';stick.innerHTML='<i></i>';board.append(stick)
 const zone=document.createElement('div');zone.id='drag';board.append(zone)

 let stickTouch=null,dragTouch=null,lastX=0,lastY=0
 const heldBtns=new Map() // touchId -> releaseFn

 function updateStick(cx,cy){
  const b=stick.getBoundingClientRect()
  if(!b.width)return
  const rawX=(cx-b.x)/b.width*2-1,rawY=(cy-b.y)/b.height*2-1
  const mag=Math.hypot(rawX,rawY),clamped=Math.min(1,mag),m=Math.max(1,mag)
  const nx=rawX/m,ny=rawY/m
  stick.firstChild.style.transform='translate('+(nx*clamped*66)+'%,'+(ny*clamped*66)+'%)'
  const dead=.14
  if(clamped<dead){touchState.x=0;touchState.y=0;touchState.active=false}
  else{
   const s=(clamped-dead)/(1-dead)
   touchState.x=nx*s;touchState.y=ny*s;touchState.active=true
  }
 }
 function resetStick(){
  stickTouch=null
  stick.firstChild.style.transform=''
  touchState.x=0;touchState.y=0;touchState.active=false
 }

 // Native touch events for joystick (100% immune to iOS pointercancel/capture bugs)
 stick.addEventListener('touchstart',e=>{
  e.preventDefault()
  if(stickTouch!==null)return
  const t=e.changedTouches[0];if(!t)return
  stickTouch=t.identifier;updateStick(t.clientX,t.clientY)
 },{passive:false})
 stick.addEventListener('touchmove',e=>{
  e.preventDefault()
  for(const t of e.changedTouches)if(t.identifier===stickTouch){updateStick(t.clientX,t.clientY);break}
 },{passive:false})
 stick.addEventListener('touchend',e=>{
  e.preventDefault()
  for(const t of e.changedTouches)if(t.identifier===stickTouch){resetStick();break}
 },{passive:false})
 stick.addEventListener('touchcancel',()=>resetStick(),{passive:false})

 // Native touch events for camera look drag zone
 zone.addEventListener('touchstart',e=>{
  e.preventDefault()
  if(dragTouch!==null)return
  const t=e.changedTouches[0];if(!t)return
  dragTouch=t.identifier;lastX=t.clientX;lastY=t.clientY
 },{passive:false})
 zone.addEventListener('touchmove',e=>{
  e.preventDefault()
  for(const t of e.changedTouches)if(t.identifier===dragTouch){
   look(t.clientX-lastX,t.clientY-lastY);lastX=t.clientX;lastY=t.clientY;break
  }
 },{passive:false})
 zone.addEventListener('touchend',e=>{
  for(const t of e.changedTouches)if(t.identifier===dragTouch){dragTouch=null;break}
 },{passive:false})
 zone.addEventListener('touchcancel',()=>{dragTouch=null},{passive:false})

 // Global multi-touch watchdog: guarantees no stuck joystick, drag, or button EVER if iOS drops an event
 function sweepTouches(e){
  const live=new Set()
  for(const t of e.touches)live.add(t.identifier)
  if(stickTouch!==null&&!live.has(stickTouch))resetStick()
  if(dragTouch!==null&&!live.has(dragTouch))dragTouch=null
  for(const [id,rel] of [...heldBtns.entries()]){
   if(!live.has(id)){heldBtns.delete(id);rel()}
  }
 }
 window.addEventListener('touchend',sweepTouches,{passive:true,capture:true})
 window.addEventListener('touchcancel',sweepTouches,{passive:true,capture:true})

 const controls=[]
 function btn(label,k,x,y,states,cls=''){
  let el=document.createElement('button')
  el.textContent=label;el.className=cls;el.dataset.key=k;el.type='button'
  el.style.right='calc(var(--unit)*'+x+' + env(safe-area-inset-right))'
  if(y>=0)el.style.bottom='calc(var(--unit)*'+y+' + env(safe-area-inset-bottom))'
  else el.style.top='calc(var(--unit)*'+(-y)+')'
  board.append(el);controls.push([el,states])

  const down=()=>{
   el.classList.add('pressed')
   if(k==='aim'||k==='shot')press(k,true)
   else if(k==='KeyW')touchState.gas=true
   else if(k==='KeyS')touchState.rev=true
   else if(k==='Space'&&state==='ride')touchState.brake=true
   else if(k==='Tab')emit(k,true)
   else if(k==='KeyA'||k==='KeyD')emit(k,true)
   else{emit(k,true);emit(k,false)}
  }
  const up=()=>{
   el.classList.remove('pressed')
   if(k==='aim'||k==='shot')press(k,false)
   else if(k==='KeyW')touchState.gas=false
   else if(k==='KeyS')touchState.rev=false
   else if(k==='Space')touchState.brake=false
   else if(k==='KeyA'||k==='KeyD')emit(k,false)
  }

  let activeId=null
  el.addEventListener('touchstart',e=>{
   e.preventDefault();e.stopPropagation()
   const t=e.changedTouches[0];if(!t)return
   if(activeId!==null)return
   activeId=t.identifier;down()
   heldBtns.set(t.identifier,()=>{activeId=null;up()})
  },{passive:false})
  el.addEventListener('touchend',e=>{
   e.preventDefault();e.stopPropagation()
   for(const t of e.changedTouches)if(t.identifier===activeId){
    heldBtns.delete(activeId);activeId=null;up();break
   }
  },{passive:false})
  el.addEventListener('touchcancel',()=>{
   if(activeId!==null){heldBtns.delete(activeId);activeId=null;up()}
  },{passive:false})
  // Non-touch fallback (desktop pointer / Playwright fallback)
  el.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch')return
   e.preventDefault();down()
  })
  el.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')up()})
  el.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')up()})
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

 let state=''
 function cancel(){
  resetStick();dragTouch=null;touchState.reset()
  for(const [,rel] of [...heldBtns.entries()])rel()
  heldBtns.clear()
  press('aim',false);press('shot',false)
 }
 window.addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
 board.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()})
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
