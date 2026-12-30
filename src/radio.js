// Multi-Station In-Car Radio System
// Plays BOTH user-added MP3/OGG/M4A/WAV tracks (auto-bundled from assets/radio/ OR loaded in-game)
// AND 4 built-in rich Web Audio procedural music stations (Lo-Fi, Synthwave, Street Trap, Sunset Pop)

export function createRadio({sfx,getPrefs,toast}){
 // Auto-bundled custom tracks injected by build.cjs if assets/radio/ contains audio files
 const niceName=n=>n==='Sifirbir - Gaza Getiren Muzigi'?'Sıfırbir — Gaza Getiren Müziği':n.replaceAll('_',' ')
 const bundled=(Array.isArray(window.__RADIO_TRACKS__)?window.__RADIO_TRACKS__:[]).map(t=>({name:niceName(t.name),url:t.url}))
 const customTracks=[...bundled]
 const stations=[
  {id:'off',name:'RADYO KAPALI',freq:'',genre:'',color:'#8093a8',bpm:0},
  ...(customTracks.length?[{id:'custom',name:'ÖZEL MÜZİK',freq:'MP3',genre:customTracks.length+' Parça',color:'#58e1ff',bpm:0,custom:true}]:[]),
  {id:'ova',name:'OVA FM',freq:'98.4',genre:'Anadolu Lo-Fi • Chill',color:'#6ef5d8',bpm:86,scale:[220,261.63,293.66,329.63,392,440],chords:[[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66],[164.81,196,246.94]]},
  {id:'neon',name:'NEON 06 FM',freq:'101.6',genre:'Gece Synthwave',color:'#f46cff',bpm:118,scale:[196,233.08,261.63,293.66,349.23,392],chords:[[196,233.08,293.66],[155.56,196,233.08],[174.61,220,261.63],[146.83,174.61,220]]},
  {id:'trap',name:'BOZKIR TRAP',freq:'104.2',genre:'Sokak Beat • Mert Özel',color:'#ff6b4a',bpm:136,scale:[146.83,174.61,196,207.65,220,261.63],chords:[[146.83,174.61,220],[116.54,146.83,174.61],[130.81,155.56,196],[110,130.81,164.81]]},
  {id:'pop',name:'POLATLI POP',freq:'91.8',genre:'Gün Batımı Pop',color:'#ffd64f',bpm:112,scale:[261.63,293.66,329.63,392,440,523.25],chords:[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]]}
 ]

 let idx=0,step=0,accum=0,trackIdx=0,audioEl=null,playing=false,djTimer=26,hudTimer=0,wasInRide=false

 function ensureCustomStation(){
  const existing=stations.find(s=>s.custom)
  if(!existing){
   stations.splice(1,0,{id:'custom',name:'ÖZEL MÜZİK',freq:'MP3',genre:customTracks.length+' Parça',color:'#58e1ff',bpm:0,custom:true})
   if(idx>=1)idx++
  }else{
   existing.genre=customTracks.length+' Parça'
  }
 }

 function toPlayableUrl(tr){
  if(tr._blobUrl)return tr._blobUrl
  if(typeof tr.url==='string'&&tr.url.startsWith('data:')){
   try{
    const comma=tr.url.indexOf(',')
    const mime=(tr.url.slice(5,comma).split(';')[0])||'audio/mpeg'
    const bin=atob(tr.url.slice(comma+1))
    const arr=new Uint8Array(bin.length)
    for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i)
    tr._blobUrl=URL.createObjectURL(new Blob([arr],{type:mime}))
    return tr._blobUrl
   }catch{}
  }
  return tr.url
 }

 function stopAudioEl(){
  if(audioEl){try{audioEl.pause()}catch{}}
 }

 function playCustomTrack(){
  if(!customTracks.length)return
  trackIdx=((trackIdx%customTracks.length)+customTracks.length)%customTracks.length
  const tr=customTracks[trackIdx]
  if(!audioEl){
   audioEl=new Audio()
   audioEl.setAttribute('playsinline','')
   audioEl.preload='auto'
   audioEl.onended=()=>{trackIdx=(trackIdx+1)%customTracks.length;if(playing&&current().custom)playCustomTrack()}
  }
  const src=toPlayableUrl(tr)
  if(audioEl.src!==src){audioEl.src=src;audioEl.currentTime=0}
  audioEl.volume=(getPrefs().volume??65)/100*.75
  audioEl.play().catch(()=>{})
  showBanner((trackIdx+1)+'/'+customTracks.length+' • '+tr.name)
 }

 function current(){return stations[idx]||stations[0]}

 function showBanner(subOverride=''){
  const st=current(),el=document.getElementById('radioHud')
  if(!el)return
  hudTimer=4.2
  el.hidden=false
  el.style.setProperty('--rc',st.color)
  document.getElementById('radFreq').textContent=st.freq||'OFF'
  document.getElementById('radName').textContent=st.name
  document.getElementById('radSub').textContent=subOverride||st.genre||'Sessiz'
 }

 function setStation(nextIdx,forceTrack){
  idx=(nextIdx+stations.length)%stations.length
  step=0;accum=0;djTimer=22
  stopAudioEl()
  const st=current()
  if(st.id==='off'){
   playing=false;showBanner('Radyo kapatıldı')
   sfx.ui('click')
   return
  }
  sfx.ensure()
  sfx.tone(540,.06,.035,'triangle',780)
  playing=true
  if(st.custom){
   if(typeof forceTrack==='number')trackIdx=forceTrack
   playCustomTrack()
  }else{
   showBanner()
  }
 }

 function playTrack(tIdx){
  if(!customTracks.length)return
  ensureCustomStation()
  const ci=stations.findIndex(s=>s.custom)
  setStation(ci,tIdx)
 }

 function nextTrack(){
  if(!customTracks.length)return
  playTrack((trackIdx+1)%customTracks.length)
 }

 function cycle(){
  const st=current()
  if(st.custom&&customTracks.length>1&&trackIdx+1<customTracks.length){
   trackIdx++
   sfx.ensure();sfx.tone(620,.05,.03,'triangle',840)
   playCustomTrack()
   return
  }
  if(st.custom)trackIdx=0
  setStation(idx+1,0)
 }

 function addFiles(fileList){
  let added=0
  for(const f of fileList){
   if(!f.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name))continue
   const url=URL.createObjectURL(f)
   customTracks.push({name:f.name.replace(/\.[^.]+$/,''),url})
   added++
  }
  if(added){
   ensureCustomStation()
   const ci=stations.findIndex(s=>s.custom)
   trackIdx=customTracks.length-added
   setStation(ci)
   toast('Radyoya '+added+' parça eklendi!')
  }
 }

 function synthStep(st){
  const s=step%16,bar=Math.floor(step/16)%st.chords.length
  const chord=st.chords[bar],root=chord[0]*.5
  const v=(getPrefs().volume??65)/100
  if(v<=0.01)return
  // Kick & Snare & Hat grooves tailored per genre
  if(st.id==='trap'){
   if(s===0||s===6||s===10)sfx.tone(92,.24,.15,'sine',32) // Deep 808 kick/sub
   if(s===8)sfx.tone(240,.11,.08,'triangle',90)
   if(s%2===0||(s===13||s===14||s===15))sfx.tone(4200+Math.random()*900,.025,.018,'square',2800) // Rolling trap hats
   if(s===0||s===3||s===6||s===10||s===12){
    const note=st.scale[(bar*2+s)%st.scale.length]
    sfx.tone(note*2,.22,.042,'sawtooth',note*1.99)
   }
  }else if(st.id==='neon'){
   if(s%4===0)sfx.tone(115,.16,.13,'sine',38) // 4-on-floor synthwave kick
   if(s===4||s===12)sfx.tone(280,.13,.075,'sawtooth',110)
   if(s%2===1)sfx.tone(3600,.03,.016,'square',2400)
   // Pulsing 8th-note synthwave bassline
   if(s%2===0)sfx.tone(root,.14,.075,'sawtooth',root*.99)
   // Shimmering arpeggio
   const arp=chord[s%chord.length]*2
   if(s%2===0)sfx.tone(arp,.18,.038,'triangle',arp)
  }else if(st.id==='ova'){
   if(s===0||s===10)sfx.tone(98,.18,.11,'sine',36)
   if(s===4||s===12)sfx.tone(210,.09,.055,'triangle',95)
   if(s%2===0)sfx.tone(2800,.025,.012,'triangle',2200)
   // Warm electric-piano chords on bar start & beat 3
   if(s===0||s===8)for(const f of chord)sfx.tone(f,.55,.028,'sine',f*.998)
   if(s===2||s===6||s===11||s===14){
    const mel=st.scale[(bar+s)%st.scale.length]*1.5
    sfx.tone(mel,.28,.032,'triangle',mel)
   }
  }else if(st.id==='pop'){
   if(s%4===0)sfx.tone(118,.14,.11,'sine',42)
   if(s===4||s===12)sfx.tone(250,.1,.065,'triangle',110)
   if(s%4===2)sfx.tone(3900,.03,.016,'square',2600)
   if(s===0||s===3||s===6||s===8||s===12)sfx.tone(root,.16,.065,'triangle',root)
   if(s===0||s===6||s===10){
    const n=st.scale[(bar*3+s)%st.scale.length]*2
    sfx.tone(n,.2,.038,'sine',n)
   }
  }
 }

 function tick(dt,inRide,paused){
  const el=document.getElementById('radioHud')
  if(hudTimer>0){hudTimer-=dt;if(hudTimer<=0&&el)el.hidden=true}
  const enteredRide=inRide&&!wasInRide
  wasInRide=Boolean(inRide)
  const st=current()
  if(!inRide||paused||st.id==='off'){
   if(audioEl&&!audioEl.paused)audioEl.pause()
   return
  }
  if(enteredRide&&playing){
   if(st.custom)playCustomTrack()
   else showBanner()
  }
  if(st.custom){
   if(audioEl){
    audioEl.volume=(getPrefs().volume??65)/100*.75
    if(audioEl.paused&&playing)audioEl.play().catch(()=>{})
   }
   return
  }
  if(!playing)return
  const stepSec=60/st.bpm/4
  accum+=dt
  if(accum>=stepSec){
   accum-=stepSec
   synthStep(st)
   step++
  }
  if((djTimer-=dt)<=0){
   djTimer=28
   const lines={
    ova:'Ova FM 98.4 • Polatlı’da trafik akıcı, iyi yolculuklar.',
    neon:'Neon 06 FM • Bu gece kulüpte DJ sahnesi açık!',
    trap:'Bozkır Trap 104.2 • Sanayi ve Çarşı geceleri hızlanıyor.',
    pop:'Polatlı Pop 91.8 • Son Durak’ta yıkama 4 ₺!'
   }
   showBanner(lines[st.id]||st.genre)
  }
 }

 return {
  stations,customTracks,cycle,setStation,playTrack,nextTrack,addFiles,tick,
  get current(){return current()},
  get index(){return idx},
  get trackIndex(){return trackIdx},
  get currentTrack(){return customTracks[trackIdx]||null},
  get label(){
   const st=current()
   if(st.id==='off')return 'Radyo'
   if(st.custom&&customTracks[trackIdx]){
    const n=customTracks[trackIdx].name
    return '♪ '+(n.length>24?n.slice(0,23)+'…':n)
   }
   return st.name+' '+st.freq
  }
 }
}
