import * as T from 'three'
import {scene,sun,sky,solar,V,camera,PI,part,mix,clamp,canvas,isMobile} from './scene'
import {lamps} from './city'
import {settings} from './film'
const defaults={volume:65,weather:1,sensitivity:1,clockSpeed:2,quality:1,fx:!isMobile,blur:!isMobile,mirrors:!isMobile,help:false,easy:true,density:1,camDist:1}
export const prefs={...defaults}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('havva.prefs3')))}catch{}
if(isMobile){prefs.fx=false;prefs.blur=false;prefs.mirrors=false}
export function persist(){
 for(let k of ['fx','blur','mirrors'])settings[k]=isMobile?false:prefs[k]
 try{localStorage.setItem('havva.prefs3',JSON.stringify(prefs))}catch{}
}
persist()
export const climates=['Otomatik','Açık','Bulutlu','Yağmur','Sis','Fırtına']
export const ambience={night:0,rain:0,kind:1,indoor:false,lightning:0}
const hemi=scene.children.find(o=>o.isHemisphereLight)
const warm=new T.Color(0xffaf68),sunny=new T.Color(0xffebd8),cold=new T.Color(0x98b8ff),fogDay=new T.Color(0xc9d8de),fogDark=new T.Color(0x222f4c)
export function weather(){
 const count=isMobile?900:2100,arr=new Float32Array(count*6),g=new T.BufferGeometry()
 for(let i=0;i<count;i++){
 let k=i*6;arr[k]=Math.random()*32-16;arr[k+1]=Math.random()*19-6;arr[k+2]=Math.random()*32-16
 }
 const attr=new T.BufferAttribute(arr,3);g.setAttribute('position',attr)
 const rain=new T.LineSegments(g,new T.LineBasicMaterial({color:0xe4f4ff,transparent:true,opacity:.46,depthWrite:false}));rain.frustumCulled=false;scene.add(rain)
 let roads=[],buildings=[],seenMat=new Set()
 scene.traverse(o=>{
 if(o.isMesh&&o.material&&!seenMat.has(o.material.id)){
  seenMat.add(o.material.id)
  if(o.material.map?.isCanvasTexture&&(o.material.normalMap||o.material.roughness<.82))roads.push(o.material)
  else if(o.isInstancedMesh&&o.material.emissiveMap)buildings.push(o.material)
 }
 })
 let bulbs=new T.MeshBasicMaterial({color:0xffe6a9})
 let soft=canvas(96,96,c=>{let gradient=c.createRadialGradient(48,48,1,48,48,48);gradient.addColorStop(0,'#ffffddeb');gradient.addColorStop(.2,'#fed58142');gradient.addColorStop(1,'#ffad4300');c.fillStyle=gradient;c.fillRect(0,0,96,96)})
 let mat=new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),glow=[]
 let poolGeo=new T.PlaneGeometry(13,13)
 let poolMat=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.49})
 for(let i=0;i<lamps.length;i++){
  if(isMobile&&i%2===1)continue
  const [x,z]=lamps[i]
  let sprite=new T.Sprite(mat);sprite.position.set(x,6.87,z);sprite.scale.setScalar(5.9);scene.add(sprite)
  let pool=isMobile?null:new T.Mesh(poolGeo,poolMat)
  if(pool){pool.rotation.x=-PI/2;pool.position.set(x,.072,z);scene.add(pool)}
  glow.push([sprite,pool])
 }
 let wetRoad=0,storm=0,nextFlash=0
 return (time,t,dt,inside)=>{
 const outage=time>=1300&&time<1325&&prefs.weather!==1
 const hour=(time/60)%24,angle=(hour-6)*PI/12
 let day=T.MathUtils.smoothstep(Math.sin(angle),-.15,.26)
 settings.night=1-day;settings.dusk=(1-T.MathUtils.smoothstep(Math.abs(Math.sin(angle)),.02,.49))*day
 const kind=prefs.weather||[1,1,1,2,1,3,1][Math.floor(t/95)%7]
 const wet=kind===3||kind===5
 const damp=1-Math.exp(-dt*.76)
 storm=mix(storm,[0,0,.44,.82,.42,.95][kind],damp)
 let night=1-day
 Object.assign(ambience,{kind,night,indoor:inside,rain:mix(ambience.rain,wet?1:0,damp)})
 if(kind===5&&t>nextFlash){nextFlash=t+7+Math.random()*9;ambience.lightning=.34}
 ambience.lightning=Math.max(0,ambience.lightning-dt)
 const bolt=ambience.lightning>0?(Math.sin(ambience.lightning*64)>.24?1:0):0
 const u=sky.material.uniforms;u.day.value=day;u.hours.value=hour;u.storm.value=storm;u.wind.value=t
 solar.set(-55*Math.cos(angle),14+Math.abs(Math.sin(angle))*58,29)
 sun.color.copy(cold).lerp(warm,day).lerp(sunny,T.MathUtils.smoothstep(Math.sin(angle),.08,.74))
 sun.intensity=mix(mix(.36,3.32,day)*(1-storm*.62),1.45,inside?.78:0)+bolt*2
 hemi.intensity=inside?2.1:mix(.44,1.02,day)-storm*.12+bolt*1.31
 hemi.color.set(inside?0xfff5dc:0xd9ecff).lerp(cold,inside?0:night*.84)
 scene.environmentIntensity=inside?.68:.18+.42*day
 scene.fog.color.copy(fogDark).lerp(new T.Color(0xc5ddf2),day).lerp(new T.Color(0x748599),storm*.42)
 scene.fog.density=mix(scene.fog.density,inside?.0024:kind===4?.012:.00074+.0026*storm,damp)
 wetRoad=Math.max(wetRoad-dt*.016,ambience.rain);for(let material of roads)material.roughness=.91-.64*wetRoad
 for(let material of buildings){material.emissive.set(0xffbd6e);material.emissiveIntensity=outage?0:night*(material.emissiveMap?1.51:.084)}
 for(let [sprite,pool] of glow){
  const v=!outage&&night>.06&&sprite.position.distanceToSquared(camera.position)<13000
  sprite.visible=v;if(pool)pool.visible=v
 }
 mat.opacity=night;poolMat.opacity=night*.49
 rain.visible=!inside&&ambience.rain>.03
 if(rain.visible){
 rain.position.copy(camera.position);rain.material.opacity=.51*ambience.rain
 for(let i=0;i<count;i++){
 let k=i*6;arr[k+1]-=(14+i%7)*dt;arr[k]+=dt*2.87
 if(arr[k+1]<-6){arr[k+1]+=19;arr[k]=Math.random()*32-16}
 arr[k+3]=arr[k]-.066;arr[k+4]=arr[k+1]+.39;arr[k+5]=arr[k+2]
 }attr.needsUpdate=true
 }
 }
}
export function atmosphere(audio,bus){
 function oscillator(hz,type){
 let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=hz;g.gain.value=0;o.connect(g).connect(bus);o.start();return [o,g.gain]
 }
 const [sir,sg]=oscillator(500,'sine'),[hum,hg]=oscillator(73,'triangle')
 const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 let a=buffer.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 gain.gain.value=0;noise.buffer=buffer;noise.loop=true;filter.type='lowpass';noise.connect(filter).connect(gain).connect(bus);noise.start()
 const [trafficTone,tg]=oscillator(122,'triangle')
 return (on,t,wanted,drive,cars,p)=>{
 let close=24,nearest
 if(on)for(let v of cars)if(v.root.visible){let distance=v.root.position.distanceTo(p);if(distance<close){nearest=v;close=distance}}
 let pass=nearest?(1-close/24)**2:0
 tg.setTargetAtTime((ambience.indoor?.008:.044)*pass,audio.currentTime,.11)
 if(nearest)trafficTone.frequency.setTargetAtTime(62+nearest.speed*5+pass*36,audio.currentTime,.08)
 let now=audio.currentTime
 sg.setTargetAtTime(wanted&&on?.041:0,now,.06)
 sir.frequency.setTargetAtTime(622+194*Math.sin(t*5.4),now,.04)
 hg.setTargetAtTime(on?.018:0,now,.32);hum.frequency.value=63+Math.sin(t*.7)*6
 filter.frequency.value=ambience.lightning>0?122:ambience.indoor?343:460+ambience.rain*2600
 gain.gain.setTargetAtTime(on?.012+ambience.rain*.091+Math.abs(drive)*.002+ambience.lightning*.95:0,now,.18)
 }
}
