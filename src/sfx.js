// Procedural Web Audio AAA Sound Effects Engine (zero external audio files)
export function createAudio(getPrefs){
 let ctx=null,bus=null,muted=false
 let noiseBuf=null,motorA=null,motorB=null,motorGain=null,motorFilt=null,tireGain=null,tireFilt=null
 let sirA=null,sirB=null,sirGain=null,humOsc=null,humGain=null,ambNoise=null,ambFilt=null,ambGain=null,trafOsc=null,trafGain=null,clubTick=0

 function ensure(){
  if(!ctx){
   ctx=new AudioContext()
   const comp=ctx.createDynamicsCompressor()
   comp.threshold.value=-14;comp.knee.value=18;comp.ratio.value=6;comp.attack.value=.004;comp.release.value=.16
   bus=ctx.createGain();bus.gain.value=(getPrefs().volume??65)/100
   bus.connect(comp).connect(ctx.destination)
   noiseBuf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
   const d=noiseBuf.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
   // Multi-oscillator layered vehicle engine
   motorFilt=ctx.createBiquadFilter();motorFilt.type='lowpass';motorFilt.frequency.value=260;motorFilt.Q.value=2.4
   motorGain=ctx.createGain();motorGain.gain.value=0
   motorA=ctx.createOscillator();motorA.type='sawtooth';motorA.frequency.value=42
   motorB=ctx.createOscillator();motorB.type='triangle';motorB.frequency.value=84
   const subG=ctx.createGain();subG.gain.value=.55
   motorA.connect(motorFilt);motorB.connect(subG).connect(motorFilt)
   motorFilt.connect(motorGain).connect(bus)
   motorA.start();motorB.start()
   // Tire screech layer
   const tireSrc=ctx.createBufferSource();tireSrc.buffer=noiseBuf;tireSrc.loop=true
   tireFilt=ctx.createBiquadFilter();tireFilt.type='bandpass';tireFilt.frequency.value=1650;tireFilt.Q.value=9
   tireGain=ctx.createGain();tireGain.gain.value=0
   tireSrc.connect(tireFilt).connect(tireGain).connect(bus);tireSrc.start()
   // Dual-tone Turkish police siren
   sirGain=ctx.createGain();sirGain.gain.value=0
   const sirFilt=ctx.createBiquadFilter();sirFilt.type='bandpass';sirFilt.frequency.value=980;sirFilt.Q.value=1.5
   sirA=ctx.createOscillator();sirA.type='sawtooth';sirA.frequency.value=660
   sirB=ctx.createOscillator();sirB.type='triangle';sirB.frequency.value=880
   const sMix=ctx.createGain();sMix.gain.value=.45
   sirA.connect(sirFilt);sirB.connect(sMix).connect(sirFilt)
   sirFilt.connect(sirGain).connect(bus);sirA.start();sirB.start()
   // City ambient hum + wind/rain noise + passing traffic
   humOsc=ctx.createOscillator();humOsc.type='triangle';humOsc.frequency.value=64
   humGain=ctx.createGain();humGain.gain.value=0;humOsc.connect(humGain).connect(bus);humOsc.start()
   trafOsc=ctx.createOscillator();trafOsc.type='triangle';trafOsc.frequency.value=96
   trafGain=ctx.createGain();trafGain.gain.value=0;trafOsc.connect(trafGain).connect(bus);trafOsc.start()
   ambNoise=ctx.createBufferSource();ambNoise.buffer=noiseBuf;ambNoise.loop=true
   ambFilt=ctx.createBiquadFilter();ambFilt.type='lowpass';ambFilt.frequency.value=480
   ambGain=ctx.createGain();ambGain.gain.value=0
   ambNoise.connect(ambFilt).connect(ambGain).connect(bus);ambNoise.start()
  }
  if(ctx.state==='suspended')ctx.resume()
  return ctx
 }

 function tone(hz,dur=.11,vol=.055,type='sine',end=hz*.78,delay=0){
  if(!ctx||muted)return
  const t0=ctx.currentTime+delay
  const o=ctx.createOscillator(),g=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(Math.max(20,hz),t0)
  o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t0+dur)
  g.gain.setValueAtTime(.0001,t0)
  g.gain.linearRampToValueAtTime(vol,t0+Math.min(.012,dur*.25))
  g.gain.exponentialRampToValueAtTime(.0001,t0+dur)
  o.connect(g).connect(bus);o.start(t0);o.stop(t0+dur+.01)
 }

 function burst(dur,vol,freq,q=1,filterType='bandpass',delay=0){
  if(!ctx||muted||!noiseBuf)return
  const t0=ctx.currentTime+delay
  const s=ctx.createBufferSource();s.buffer=noiseBuf
  const f=ctx.createBiquadFilter();f.type=filterType;f.frequency.setValueAtTime(freq,t0);f.Q.value=q
  const g=ctx.createGain()
  g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur)
  s.connect(f).connect(g).connect(bus)
  s.start(t0,Math.random()*1.5,dur+.02)
 }

 // Rich multi-layered gunfire per weapon (0: pistol, 1: carbine, 2: rifle)
 function gunshot(id=0,scale=1){
  if(!ctx||muted)return
  const v=scale
  // Supersonic crack + mid-body punch + low thump + mechanical slide + tail
  burst(.045+id*.018,.26*v,id===2?1600:id===1?2100:2500,.7,'highpass')
  burst(.14+id*.06,.34*v,id===2?420:id===1?620:820,.9,'bandpass')
  burst(.26+id*.11,.13*v,id===2?290:480,.6,'lowpass',.04)
  tone(id===2?125:id===1?155:175,.14+id*.04,.22*v,'triangle',34)
  tone(id===2?68:88,.22+id*.05,.16*v,'sine',24)
  // Metallic bolt/casing clink
  tone(2900+Math.random()*500,.04,.025*v,'square',1900,.065)
 }

 function reload(){
  if(!ctx||muted)return
  // Mag out click, mag in thud, slide rack
  tone(420,.06,.055,'triangle',220,0)
  burst(.05,.07,1800,3,'bandpass',.02)
  tone(260,.08,.07,'square',140,.42)
  burst(.07,.09,1100,2,'bandpass',.44)
  tone(520,.07,.065,'sawtooth',860,.82)
  burst(.09,.08,2400,2.5,'bandpass',.83)
 }

 function footstep(run=false){
  if(!ctx||muted)return
  const base=run?145:115
  burst(run?.065:.055,run?.085:.048,run?540:380,1.2,'lowpass')
  tone(base+Math.random()*28,.055,run?.048:.028,'triangle',38)
 }

 function door(open=true){
  if(!ctx||muted)return
  if(open){
   tone(340,.06,.05,'triangle',520,0)
   burst(.08,.07,950,2,'bandpass',.03)
  }else{
   tone(110,.14,.14,'triangle',36,0)
   burst(.11,.13,340,1.1,'lowpass',.01)
   tone(640,.04,.035,'square',320,.02)
  }
 }

 function horn(bike=false){
  if(!ctx||muted)return
  if(bike){
   tone(495,.24,.095,'sawtooth',485,0)
   tone(620,.24,.065,'square',610,0)
  }else{
   tone(349,.32,.095,'sawtooth',346,0)
   tone(440,.32,.085,'sawtooth',437,0)
  }
 }

 function crash(power=1){
  if(!ctx||muted)return
  const p=Math.min(1.6,Math.max(.4,power))
  burst(.32,.26*p,420,.8,'lowpass')
  burst(.18,.16*p,2400,1.5,'highpass',.03)
  tone(95,.28,.19*p,'sawtooth',24)
  tone(1750,.11,.045*p,'triangle',920,.05)
 }

 // GTA 5/6 3-beat camera switch swoosh & sub-bass boom
 function switchBeat(stage=0){
  if(!ctx||muted)return
  if(stage===0){
   tone(94,.34,.18,'sine',36,0)
   burst(.38,.12,680,.9,'bandpass',.02)
   tone(210,.26,.06,'triangle',390,.02)
  }else if(stage===1){
   burst(.44,.14,920,1.4,'bandpass',0)
   tone(132,.3,.13,'sine',58,0)
   tone(360,.24,.05,'sine',540,.03)
  }else{
   tone(128,.38,.21,'sine',32,0)
   burst(.26,.15,440,.8,'lowpass',.02)
   tone(480,.18,.055,'triangle',240,0)
  }
 }

 function ui(kind='click'){
  if(!ctx||muted)return
  if(kind==='hover'){tone(760,.032,.022,'sine',890)}
  else if(kind==='open'){tone(420,.09,.055,'triangle',680);tone(680,.08,.04,'sine',920,.04)}
  else if(kind==='cash'){tone(880,.1,.065,'sine',1320,0);tone(1180,.16,.07,'sine',1760,.08)}
  else if(kind==='radio'){burst(.09,.09,2200,3.5,'bandpass',0);tone(1120,.06,.045,'square',1120,.03);burst(.06,.07,2100,3.5,'bandpass',.22)}
  else if(kind==='meetup'){tone(523,.12,.065,'sine',659,0);tone(659,.14,.065,'sine',784,.1);tone(784,.22,.075,'sine',1046,.21)}
  else if(kind==='checkin'){tone(620,.09,.05,'triangle',840,0);tone(840,.14,.05,'sine',980,.08)}
  else{tone(520,.065,.045,'triangle',390)}
 }

 function clubBeat(dt,inClub,nearClub){
  if(!ctx||muted||(!inClub&&!nearClub))return
  clubTick-=dt
  if(clubTick<=0){
   clubTick=.46
   const v=inClub?.12:.035
   tone(112,.16,v,'sine',38,0)
   if(inClub){
    burst(.045,.04,5800,1.2,'highpass',.23)
    const notes=[196,233,261,293,311,261]
    const n=notes[Math.floor(ctx.currentTime*2.17)%notes.length]
    tone(n,.18,.024,'sawtooth',n*.98,0)
   }
  }
 }

 function updateEngine(ride,seat,brake,dt){
  if(!ctx)return
  const now=ctx.currentTime
  if(bus)bus.gain.setTargetAtTime(muted?0:(getPrefs().volume??65)/100,now,.04)
  if(!ride||muted){
   motorGain.gain.setTargetAtTime(0,now,.07)
   tireGain.gain.setTargetAtTime(0,now,.06)
   return
  }
  const sp=Math.abs(ride.speed||0),bike=!!ride.bike
  const gear=Math.floor(sp/6.5),rpm=((sp%6.5)/6.5)*.65+Math.min(1,sp/26)*.45
  const baseHz=(bike?54:34)+(bike?92:54)*rpm+gear*(bike?11:6)
  motorA.frequency.setTargetAtTime(baseHz,now,.05)
  motorB.frequency.setTargetAtTime(baseHz*(bike?1.5:2),now,.05)
  motorFilt.frequency.setTargetAtTime((bike?460:240)+sp*34,now,.06)
  motorGain.gain.setTargetAtTime((.042+Math.min(.048,sp*.0022))*seat,now,.05)
  const drift=Math.abs(ride.turn||0)*sp
  const screech=(brake&&sp>5?1:0)+Math.max(0,(drift-9)/10)
  tireGain.gain.setTargetAtTime(Math.min(.075,screech*.042)*seat,now,.05)
  tireFilt.frequency.setTargetAtTime(1400+Math.min(700,sp*24),now,.06)
 }

 function updateAmbience(on,t,wanted,drive,cars,p,ambience,inClub,nearClub,dt=.016){
  if(!ctx)return
  const now=ctx.currentTime
  if(bus)bus.gain.setTargetAtTime(muted?0:(getPrefs().volume??65)/100,now,.05)
  let close=26,nearest
  if(on&&cars)for(let v of cars)if(v.root.visible){let d=v.root.position.distanceTo(p);if(d<close){nearest=v;close=d}}
  const pass=nearest?(1-close/26)**2:0
  trafGain.gain.setTargetAtTime(on?(ambience.indoor?.006:.04)*pass:0,now,.11)
  if(nearest)trafOsc.frequency.setTargetAtTime(58+nearest.speed*5+pass*34,now,.08)
  // Authentic Turkish hi-lo / wail police siren
  const hiLo=Math.floor(t*2.6)%2===0?660:880
  const wail=640+210*Math.sin(t*4.8)
  const sirenHz=(Math.floor(t/4)%2===0)?hiLo:wail
  sirGain.gain.setTargetAtTime(wanted&&on?.046:0,now,.06)
  sirA.frequency.setTargetAtTime(sirenHz,now,.035)
  sirB.frequency.setTargetAtTime(sirenHz*1.5,now,.035)
  humGain.gain.setTargetAtTime(on?.015:0,now,.3)
  humOsc.frequency.value=61+Math.sin(t*.65)*5
  ambFilt.frequency.value=ambience.lightning>0?140:ambience.indoor?320:460+ambience.rain*2600
  ambGain.gain.setTargetAtTime(on?.012+ambience.rain*.088+Math.abs(drive)*.002+ambience.lightning*.9:0,now,.16)
  if(on)clubBeat(dt,inClub,nearClub)
 }

 return {
  ensure,tone,gunshot,reload,footstep,door,horn,crash,switchBeat,ui,updateEngine,updateAmbience,
  setMuted(m){muted=!!m},
  get muted(){return muted}
 }
}
