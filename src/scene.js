import {film} from './film'
import * as T from 'three'
export const isMobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
export const V=T.Vector3, PI=Math.PI, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.08,1350)
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('#world'),antialias:!isMobile,powerPreference:'high-performance'})
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault()},false)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=isMobile?T.PCFShadowMap:T.PCFSoftShadowMap
let resolution=1
export function quality(r){resolution=r;resize()}
export function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();const dprCap=isMobile?Math.min(1.35,devicePixelRatio,1600/Math.max(1,innerWidth)):Math.min(1.65,devicePixelRatio,2048/Math.max(1,innerWidth));renderer.setPixelRatio(dprCap*resolution);renderer.setSize(innerWidth,innerHeight,false)}
resize()
// Crisp daylight visibility across Polatlı (no muddy grey pea-soup fog!)
scene.fog=new T.FogExp2(0xc5ddf2,.00074)
export const sun=new T.DirectionalLight(0xffe8cc,3.15)
sun.castShadow=true;sun.shadow.mapSize.set(isMobile?1024:2048,isMobile?1024:2048)
const sRng=isMobile?36:56
Object.assign(sun.shadow.camera,{left:-sRng,right:sRng,top:sRng,bottom:-sRng,near:1,far:isMobile?140:200})
sun.shadow.bias=-.0002;sun.shadow.normalBias=.026;sun.shadow.camera.updateProjectionMatrix()
scene.add(sun,sun.target,new T.HemisphereLight(0xd9ecff,0x8d755c,1.02))
export const sky=new T.Mesh(new T.SphereGeometry(1180,isMobile?24:40,isMobile?14:24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{day:{value:1},storm:{value:0},hours:{value:9},wind:{value:0}},
vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 p; uniform float day,storm,hours,wind;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*45781.377);}
float noise(vec2 p){vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
void main(){
vec3 d=normalize(p); float h=max(d.y,0.);
vec3 col=mix(vec3(.96,.85,.72),vec3(.14,.48,.84),pow(smoothstep(0.,.68,h),.45));
vec2 uv=d.xz/(h+.045)*2.1+vec2(wind*.009,0.);
float n=noise(uv)*.55+noise(uv*2.)*.27+noise(uv*5.)*.13+noise(uv*15.)*.05;
col=mix(col,vec3(1.,.98,.93),smoothstep(.46,.72,n)*smoothstep(.02,.2,h)*.86);
float arc=(hours-6.)*.2617994;
float k=max(dot(d,normalize(vec3(-55.*cos(arc),12.+abs(sin(arc))*56.,29.))),0.);
col+=vec3(1.,.72,.4)*pow(k,12.)*.36+vec3(1.)*pow(k,550.);
float edge=(1.-smoothstep(.05,.5,abs(sin(arc))))*day;
col=mix(col,vec3(1.,.52,.28),edge*pow(1.-h,3.)*.78)+vec3(1.,.77,.41)*pow(k,1700.)*8.;
vec3 night=mix(vec3(.2,.24,.38),vec3(.02,.04,.12),smoothstep(0.,.55,h));
night+=smoothstep(.9984,1.,hash(floor(d.xz/(h+.05)*322.)))*smoothstep(.12,.45,h);
float moon=max(0.,dot(d,normalize(vec3(-.66,.34,-.79))));
night+=vec3(.72,.81,1.)*(.17*pow(moon,84.)+.91*smoothstep(.99965,.99974,moon));
col=mix(night,col,day);
col=mix(col,vec3(.165,.198,.232)*(.54+2.7*day)+.088*n,storm*.89);
gl_FragColor=vec4(pow(col,vec3(2.2))*1.32,1.);}`}))
scene.add(sky)
export const render=film(renderer,scene,camera)
export const solar=new V(-47,62,34)
export function draw(p){
 sky.position.copy(camera.position)
 sun.target.position.set(Math.round(p.x),0,Math.round(p.z))
 sun.position.copy(sun.target.position).add(solar)
 render()
}
let seed=941
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const pick=a=>a[Math.floor(rand()*a.length)]
export function canvas(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h
 fn(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=isMobile?2:8
 return t
}
export function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.5,1),pole=new T.CylinderGeometry(.5,.5,1,10),cone=new T.CylinderGeometry(.015,.5,1,10)
for(const geo of [cube,ball,pole,cone]){
 let a=geo.attributes.position,c=[]
 for(let i=0;i<a.count;i++){let n=.86+.28*a.getY(i);c.push(n,n,n)}
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
}
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.06}),chunk=new Map(),dummy=new T.Object3D()
export function staticMesh(geo,x,y,z,w,h,d,color,ry=0,rx=0,rz=0,mat=paint,sh=true){
 const key=[geo.id,mat.id,sh,Math.floor(x/220),Math.floor(z/220)].join()
 if(!chunk.has(key))chunk.set(key,{geo,mat,sh,list:[]})
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
 chunk.get(key).list.push([dummy.matrix.clone(),new T.Color(color)])
}
export function batch(){
 for(const {geo,mat,sh,list} of chunk.values()){
  let o=new T.InstancedMesh(geo,mat,list.length)
  list.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
  o.castShadow=sh;o.receiveShadow=true;o.computeBoundingSphere();scene.add(o)
 }
 chunk.clear()
}
export const box=(...a)=>staticMesh(cube,...a),sphere=(...a)=>staticMesh(ball,...a),post=(...a)=>staticMesh(pole,...a),spire=(...a)=>staticMesh(cone,...a)
const labelMatCache=new Map()
export function label(title,x,y,z,w,h,bg,ink,angle=0,size=76){
 const key=title+'|'+bg+'|'+ink
 let mat=labelMatCache.get(key)
 if(!mat){
  const H=isMobile?64:96,W=Math.round(Math.min(isMobile?384:640,Math.max(64,H*w/h))),sc=H/160
  const texture=canvas(W,H,(c,cw,ch)=>{
   c.fillStyle=bg;c.fillRect(0,0,cw,ch);c.fillStyle=ink;c.font='900 '+Math.round(size*sc)+'px Segoe UI';c.textAlign='center';c.textBaseline='middle';c.fillText(title,cw/2,ch/2-2*sc,cw-20*sc)
  })
  mat=new T.MeshBasicMaterial({map:texture});labelMatCache.set(key,mat)
 }
 let m=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 m.position.set(x,y,z);m.rotation.y=angle;scene.add(m)
 return m
}
const mats=new Map()
export function part(parent,x,y,z,w,h,d,col,geo=cube){
 if(!mats.has(col))mats.set(col,col.isMaterial?col:new T.MeshStandardMaterial({color:col,roughness:.5,metalness:.14}))
 let o=new T.Mesh(geo,mats.get(col));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);o.castShadow=o.receiveShadow=true;return o
}
export const rounded=(...a)=>part(...a,ball)
export function link(parent,a,b,r,col){
 let A=new V(...a),B=new V(...b),v=B.clone().sub(A),o=part(parent,...A.lerp(B,.5).toArray(),r,v.length(),r,col,pole)
 o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o
}
export const shade=new T.MeshBasicMaterial({map:canvas(96,96,c=>{let g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#151225aa');g.addColorStop(.55,'#191d2c66');g.addColorStop(1,'#191d2c00');c.fillStyle=g;c.fillRect(0,0,96,96)}),transparent:true,depthWrite:false})
export function shadow(parent,w,d){let o=new T.Mesh(new T.PlaneGeometry(w,d),shade);o.rotation.x=-PI/2;o.position.y=.055;parent.add(o);return o}
