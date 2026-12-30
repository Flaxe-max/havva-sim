export const mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
// Direct analog + hold state read directly every frame so movement NEVER desyncs or sticks on iOS/Android
export const touchState={
 x:0,y:0,active:false,
 gas:false,rev:false,brake:false,wheelie:false,nitro:false,heliUp:false,heliDown:false,
 reset(){this.x=0;this.y=0;this.active=false;this.gas=false;this.rev=false;this.brake=false;this.wheelie=false;this.nitro=false;this.heliUp=false;this.heliDown=false}
}

export function touch(read,look,press,choose){
 if(!mobile)return ()=>{}
 document.body.classList.add('mobile')
 for(const ev of ['contextmenu','selectstart','dragstart','gesturestart','gesturechange','gestureend','dblclick']){
  window.addEventListener(ev,e=>{if(e.target?.tagName!=='INPUT')e.preventDefault()},{passive:false,capture:true})
 }
 let lastTapEnd=0
 window.addEventListener('touchend',e=>{
  const now=performance.now()
  if(now-lastTapEnd<310&&e.touches.length===0&&!e.target?.closest('#pad button,#wheel,.duoCard'))e.preventDefault()
  lastTapEnd=now
 },{passive:false,capture:true})
 const board=document.createElement('div')
 board.id='pad';document.body.append(board)
 const emit=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}))
 const stick=document.createElement('div');stick.id='joystick';stick.innerHTML='<i></i>';board.append(stick)
 const zone=document.createElement('div');zone.id='drag';board.append(zone)

 let stickTouch=null,dragTouch=null,lastX=0,lastY=0
 const heldBtns=new Map()
 const hasTouch=(list,id)=>{for(let i=0;i<list.length;i++)if(list[i].identifier===id)return true;return false}

 function updateStick(cx,cy){
  const b=stick.getBoundingClientRect()
  if(!b.width)return
  const rawX=(cx-b.x)/b.width*2-1,rawY=(cy-b.y)/b.height*2-1
  const mag=Math.hypot(rawX,rawY),clamped=Math.min(1,mag),m=Math.max(1,mag)
  const nx=rawX/m,ny=rawY/m
  stick.firstChild.style.transform='translate('+(nx*clamped*66)+'%,'+(ny*clamped*66)+'%)'
  const dead=.14
  if(clamped<dead){touchState.x=0;touchState.y=0;touchState.active=false}
  else{const s=(clamped-dead)/(1-dead);touchState.x=nx*s;touchState.y=ny*s;touchState.active=true}
 }
 function resetStick(){stickTouch=null;stick.firstChild.style.transform='';touchState.x=0;touchState.y=0;touchState.active=false}

 stick.addEventListener('touchstart',e=>{e.preventDefault();if(stickTouch!==null&&hasTouch(e.touches,stickTouch))return;const t=e.changedTouches[0];if(!t)return;stickTouch=t.identifier;updateStick(t.clientX,t.clientY)},{passive:false})
 stick.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===stickTouch){updateStick(t.clientX,t.clientY);break}},{passive:false})
 stick.addEventListener('touchend',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===stickTouch){resetStick();break}},{passive:false})
 stick.addEventListener('touchcancel',()=>resetStick(),{passive:false})

 zone.addEventListener('touchstart',e=>{e.preventDefault();if(dragTouch!==null&&hasTouch(e.touches,dragTouch))return;const t=e.changedTouches[0];if(!t)return;dragTouch=t.identifier;lastX=t.clientX;lastY=t.clientY},{passive:false})
 zone.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===dragTouch){look(t.clientX-lastX,t.clientY-lastY);lastX=t.clientX;lastY=t.clientY;break}},{passive:false})
 zone.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===dragTouch){dragTouch=null;break}},{passive:false})
 zone.addEventListener('touchcancel',()=>{dragTouch=null},{passive:false})

 function sweepTouches(e){
  if(stickTouch!==null&&!hasTouch(e.touches,stickTouch))resetStick()
  if(dragTouch!==null&&!hasTouch(e.touches,dragTouch))dragTouch=null
  for(const [id,rel] of [...heldBtns.entries()])if(!hasTouch(e.touches,id)){heldBtns.delete(id);rel()}
 }
 window.addEventListener('touchend',sweepTouches,{passive:true,capture:true})
 window.addEventListener('touchcancel',sweepTouches,{passive:true,capture:true})

 const ICONS={
  pause:'<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/>',
  work:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  ability:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  skip:'<path d="M5 4l10 8-10 8zM19 5v14"/>',
  pick:'<path d="M20 6L9 17l-5-5"/>',
  left:'<path d="M15 6l-6 6 6 6"/>',
  right:'<path d="M9 6l6 6-6 6"/>',
  enterCar:'<path d="M5 13l2-5h10l2 5v5h-2v-2H7v2H5z"/><circle cx="7.5" cy="14.5" r="1.2"/><circle cx="16.5" cy="14.5" r="1.2"/>',
  exitCar:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  hand:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/>',
  swap:'<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  jump:'<path d="M12 19V6M6 12l6-6 6 6"/>',
  wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
  shot:'<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  aim:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  reload:'<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  holster:'<path d="M18 6L6 18M6 6l12 12"/>',
  gas:'<path d="M12 5v14M7 10l5-5 5 5"/><path d="M6 19h12"/>',
  reverse:'<path d="M12 19V5M7 14l5 5 5-5"/><path d="M6 5h12"/>',
  brake:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  wheelie:'<circle cx="6" cy="17" r="2.5"/><circle cx="17" cy="9" r="2.5"/><path d="M6 17l5-7 6-1"/>',
  nitro:'<path d="M12 2c2 4 6 6 6 11a6 6 0 1 1-12 0c0-2.5 1.2-5 3-7 0 2 1.2 3 2.5 3.5C11.5 6.5 11.5 4 12 2z"/>',
  radio:'<path d="M4 9l14-4v14H4z"/><circle cx="9" cy="14" r="2.2"/><path d="M14 12h2M14 15h2"/>',
  driver:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 14.5V21M4.2 8.5l5.6 2.5M19.8 8.5l-5.6 2.5"/>',
  heliUp:'<path d="M3 7h18M12 7v4M6 15l6-5 6 5"/>',
  heliDown:'<path d="M3 17h18M6 9l6 5 6-5"/>',
  trunk:'<path d="M4 11h16v8H4z"/><path d="M7 11l2-5h6l2 5"/><path d="M10 15h4"/>'
 }

 const controls=[]
 function btn(label,k,x,y,states,cls='',icoKey='hand'){
  let el=document.createElement('button')
  const svg=ICONS[icoKey]||ICONS.hand
  el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+svg+'</svg><span>'+label+'</span>'
  el.className=cls;el.dataset.key=k;el.type='button';el.setAttribute('aria-label',label)
  el.style.right='calc(var(--unit)*'+x+' + env(safe-area-inset-right))'
  if(y>=0)el.style.bottom='calc(var(--unit)*'+y+' + env(safe-area-inset-bottom))'
  else el.style.top='calc(var(--unit)*'+(-y)+')'
  board.append(el);controls.push([el,states])

  const down=()=>{
   el.classList.add('pressed')
   if(k==='aim'||k==='shot')press(k,true)
   else if(k==='KeyW')touchState.gas=true
   else if(k==='KeyS')touchState.rev=true
   else if(k==='Space'&&(state==='ride'||state==='bike'))touchState.brake=true
   else if(k==='wheelie')touchState.wheelie=true
   else if(k==='nitro')touchState.nitro=true
   else if(k==='heliUp')touchState.heliUp=true
   else if(k==='heliDown')touchState.heliDown=true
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
   else if(k==='wheelie')touchState.wheelie=false
   else if(k==='nitro')touchState.nitro=false
   else if(k==='heliUp')touchState.heliUp=false
   else if(k==='heliDown')touchState.heliDown=false
   else if(k==='KeyA'||k==='KeyD')emit(k,false)
  }

  let activeId=null
  el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();const t=e.changedTouches[0];if(!t)return;if(activeId!==null&&hasTouch(e.touches,activeId))return;activeId=t.identifier;down();heldBtns.set(t.identifier,()=>{activeId=null;up()})},{passive:false})
  el.addEventListener('touchend',e=>{e.preventDefault();e.stopPropagation();for(const t of e.changedTouches)if(t.identifier===activeId){heldBtns.delete(activeId);activeId=null;up();break}},{passive:false})
  el.addEventListener('touchcancel',()=>{if(activeId!==null){heldBtns.delete(activeId);activeId=null;up()}},{passive:false})
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;e.preventDefault();down()})
  el.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')up()})
  el.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')up()})
 }

 const world=['walk','armed','ride','bike','heli'],veh=['ride','bike'],combat=['armed','range']
 btn('Menü','Escape',.25,-.16,[...world,'wheel','range','focusGame','cinema','modal','mapLayer','prefs','phone','pauseScreen'],'','pause')
 btn('Tel','KeyT',1.37,-.16,world,'','phone')
 btn('İş','KeyL',2.49,-.16,world,'','work')
 btn('Harita','KeyM',3.61,-.16,world,'','map')
 btn('Özel','KeyZ',4.73,-.16,world,'','ability')
 btn('Geç','Space',.25,.33,['cinema'],'','skip')
 btn('Seç','KeyE',.25,.33,['focusGame'],'','pick')
 btn('Sol','KeyA',2.5,.33,['focusGame'],'','left');btn('Sağ','KeyD',1.38,.33,['focusGame'],'','right')
 btn('Bin','KeyF',1.46,.27,['walk','armed'],'','enterCar')
 btn('İn','KeyF',2.7,.27,['ride','bike','heli'],'','exitCar')
 btn('Etkile','KeyE',.26,1.51,['walk','armed','ride','bike'],'accent','hand')
 btn('Ekip','KeyC',1.46,1.51,['walk','armed'],'','swap')
 btn('Atla','Space',.26,.27,['walk'],'','jump')
 btn('Silah','Tab',2.66,.27,['walk','armed','range','ride','bike','heli'],'','wheel')
 btn('Ateş','shot',.26,.27,[...combat],'accent','shot')
 btn('Ateş','shot',.26,2.68,['ride','bike','heli'],'accent','shot')
 btn('Nişan','aim',1.46,1.51,combat,'','aim')
 btn('Doldur','KeyR',2.66,1.51,combat,'','reload')
 btn('Kaldır','KeyX',3.86,.27,['armed'],'','holster')
 // Ground vehicles + Motorcycle Wheelie + Nitro + Copilot Driver Swap!
 btn('Gaz','KeyW',.26,.27,veh,'accent','gas')
 btn('Geri','KeyS',1.48,.27,veh,'','reverse')
 btn('Fren','Space',1.48,1.51,['ride'],'','brake')
 btn('Ön▲','wheelie',1.48,1.51,['bike'],'accent','wheelie')
 btn('Nitro','nitro',3.92,1.51,veh,'','nitro')
 btn('Radyo','KeyV',2.7,1.51,['ride','bike','heli'],'','radio')
 btn('Şoför','KeyG',3.92,.27,['ride','bike','heli'],'','driver')
 // Helicopter Climb & Descend!
 btn('Yüksel','heliUp',.26,.27,['heli'],'accent','heliUp')
 btn('Alçal','heliDown',1.48,.27,['heli'],'','heliDown')
 btn('Bagaj','KeyB',3.86,.27,['walk'],'','trunk')

 let state=''
 function cancel(){resetStick();dragTouch=null;touchState.reset();for(const [,rel] of [...heldBtns.entries()])rel();heldBtns.clear();press('aim',false);press('shot',false);emit('KeyA',false);emit('KeyD',false)}
 window.addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
 board.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()})
 document.getElementById('wheel').addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse')return
  e.preventDefault();const dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2
  if(Math.hypot(dx,dy)>28)choose((Math.round(Math.atan2(dx,-dy)*3/Math.PI)+6)%6)
 })
 return ()=>{
  let next=read();if(next===state)return
  cancel();state=next;board.dataset.state=state
  for(let [el,list] of controls)el.hidden=!list.includes(state)
  stick.hidden=!world.includes(state);zone.hidden=stick.hidden&&state!=='range'
 }
}
