import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const isMob=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
const N=256, heights=new Float32Array(N*N)
let rng=746
function random(){rng=(rng*16807)%2147483647;return rng/2147483647}
for(let k=4;k<=N;k*=2){
 const grid=Float32Array.from({length:k*k},random)
 const at=(i,j)=>grid[(i%k)+k*(j%k)]
 const smooth=x=>x*x*(3-2*x)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let i=Math.floor(x*k/N),j=Math.floor(y*k/N)
  let a=smooth(x*k/N-i),b=smooth(y*k/N-j)
  heights[y*N+x]+=((1-a)*((1-b)*at(i,j)+b*at(i,j+1))+a*((1-b)*at(i+1,j)+b*at(i+1,j+1)))*Math.pow(4/k,.43)*.29
 }
}
function data(fn){
 let buf=new Uint8ClampedArray(N*N*4)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)buf.set([...fn(x,y,heights[y*N+x]),255],4*(x+y*N))
 let m=new T.DataTexture(new Uint8Array(buf.buffer),N,N)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true
 return m
}
const height=(x,y)=>heights[(x&255)+(y&255)*N]
const grain=data((x,y,h)=>[h*255,92+h*197,255])
const bump=data((x,y,h)=>[128+920*(height(x-1,y)-height(x+1,y)),128+920*(height(x,y-1)-height(x,y+1)),248])
export function ground(map,kind=0){
 // Share global grain & bump textures directly instead of cloning 700+ duplicate WebGL textures!
 if(isMob)return new T.MeshStandardMaterial({map,roughness:kind===0?.78:.96,envMapIntensity:kind===0?.45:.3})
 return new T.MeshStandardMaterial({map,normalMap:bump,normalScale:new T.Vector2(.54,.54),roughnessMap:grain,roughness:kind===0?.78:.96,envMapIntensity:kind===0?.55:.36})
}
const coatedCache=new Map()
export function coated(color){
 const key=String(color)+(isMob?'_m':'')
 if(coatedCache.has(key))return coatedCache.get(key)
 const mat=isMob
  ?new T.MeshStandardMaterial({color,roughness:.24,metalness:.36,envMapIntensity:1.25})
  :new T.MeshPhysicalMaterial({color,roughness:.24,roughnessMap:grain,metalness:.36,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:1.55})
 coatedCache.set(key,mat)
 return mat
}
export const settings={fx:true,blur:true,mirrors:true}
const mirrors=[]
export function fountain(scene,x,z){
 if(isMob){
  // Mobile-friendly glistening animated water pool (avoids costly second full-scene Reflector pass!)
  const mat=new T.MeshStandardMaterial({color:0x4b99ab,roughness:.12,metalness:.55,envMapIntensity:1.4,emissive:0x103542,emissiveIntensity:.35})
  const m=new T.Mesh(new T.CircleGeometry(5.24,40),mat)
  m.rotation.x=-Math.PI/2;m.position.set(x,1.002,z);m.material.uniforms={time:{value:0}}
  scene.add(m);return
 }
 let m=new T.CircleGeometry(5.24,80)
 m=new Reflector(m,{color:0x72b2be,textureWidth:512,textureHeight:512,multisample:0,clipBias:.002})
 m.rotation.x=-Math.PI/2;m.position.set(x,1.002,z)
 m.material.fragmentShader=m.material.fragmentShader.replace('texture2DProj( tDiffuse, vUv )','texture2DProj(tDiffuse,vUv+vec4(.002*sin(gl_FragCoord.y*.53+time*2.0),.001*cos(gl_FragCoord.x*.36+time),0.,0.)*vUv.w)').replace('uniform vec3 color;','uniform vec3 color; uniform float time;')
 m.material.uniforms.time={value:0}
 scene.add(m);mirrors.push(m)
}
export function film(renderer,scene,camera){
 const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
 scene.environment=pmrem.fromScene(env,.035).texture;scene.environmentIntensity=.56;pmrem.dispose();env.dispose()
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
 if(isMob){
  // Direct forward render on mobile: skips HalfFloat 2x MSAA FBO & 33-tap SSAO pass that causes iOS WKWebView crashes!
  return function render(world=scene){
   renderer.render(world,camera)
  }
 }
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:0})
 const screen=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const matrix=new T.Matrix4(),prev=new T.Matrix4(),inv=new T.Matrix4(),size=new T.Vector2()
 const un={night:{value:0},dusk:{value:0},tex:{value:target.texture},depthTex:{value:target.depthTexture},noiseMap:{value:grain},inverseVP:{value:inv},lastVP:{value:prev},eyePos:{value:camera.position},res:{value:size},time:{value:0},blur:{value:0},dust:{value:0}}
 const pass=new T.ShaderMaterial({uniforms:un,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;
 uniform sampler2D tex,depthTex,noiseMap;
 uniform mat4 inverseVP,lastVP;
 uniform vec2 res;
 uniform float time,blur,dust,night,dusk;
 uniform vec3 eyePos;
 // Exact depth linearization matched to camera.near=0.08, camera.far=1350 for crisp contact SSAO!
 float depthAt(vec2 uv){return .08*1350./(1350.-texture2D(depthTex,uv).x*1349.92);}
 void main(){
 float d=texture2D(depthTex,v).x,z=depthAt(v);
 vec4 w=inverseVP*vec4(vec3(v,d)*2.-1.,1.);w/=w.w;
 vec4 old=lastVP*w;
 vec2 motion=v-(old.xy/old.w*.5+.5);
 motion*=blur*min(1.,.018/max(length(motion),.0001));
 vec3 rgb=texture2D(tex,v).rgb;
 if(length(motion*res)>.75){
  float sum=1.;
  for(int j=1;j<=4;j++){
   vec2 u=v-motion*float(j)*.22;
   float wt=step(abs(depthAt(u)-z),max(.28,z*.12));
   rgb+=texture2D(tex,u).rgb*wt;sum+=wt;
  }rgb/=sum;
 }
 // Crisp HD Micro-Contrast Unsharp Mask (makes bricks, windows, curbs & signs RAZOR SHARP!)
 vec2 px=1./res;
 vec3 avg=(texture2D(tex,v+vec2(px.x,0.)).rgb+texture2D(tex,v-vec2(px.x,0.)).rgb+texture2D(tex,v+vec2(0.,px.y)).rgb+texture2D(tex,v-vec2(0.,px.y)).rgb)*.25;
 rgb=max(vec3(0.),rgb+(rgb-avg)*.26);

 // Horizon-aware 8-tap Contact SSAO (deep realistic architectural grounding!)
 float rand=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(z<115.){
  float radius=clamp(res.y*.24/z,3.5,46.);
  vec2 cs=vec2(cos(rand*3.14),sin(rand*3.14));
  float ao=0.;
  for(int i=0;i<8;i++){
   vec2 delta=cs*radius*(.18+.13*float(i))/res;
   vec2 dz=z-vec2(depthAt(v+delta),depthAt(v-delta));
   vec2 occ=smoothstep(vec2(.015+.0022*z),vec2(.16+.0028*z),dz)*(1.-smoothstep(vec2(.28),vec2(1.45),dz));
   ao+=max(0.,occ.x+occ.y-.62*abs(occ.x-occ.y));
   cs=mat2(-.737,.676,-.676,-.737)*cs;
  }
  rgb*=1.-min(.50,ao*.082);
 }

 // Crisp sunlit atmospheric perspective (subtle golden distance scatter, ZERO muddy grey soup!)
 vec3 ray=w.xyz-eyePos;
 float len=min(240.,length(ray));ray=normalize(ray);
 float scatter=pow(max(dot(ray,normalize(vec3(-.85,.63,.52))),0.),7.);
 float haze=(1.-exp(-len*(.00024+dust*.0012)))*smoothstep(25.,240.,len);
 vec3 air=mix(vec3(.74,.84,.96),vec3(1.38,1.08,.72),scatter);
 air=mix(air,vec3(1.08,.62,.32),dusk*.55);
 rgb=mix(rgb,mix(air,vec3(.07,.105,.21),night),haze*.55);

 // Crisp warm cinematic sun/neon bloom
 vec3 glow=vec3(0.);
 for(int i=0;i<8;i++){
  float a=float(i)*2.39996;
  vec2 off=vec2(cos(a),sin(a))*float(i+1)*res.y*.0013/res;
  glow+=max(vec3(0.),texture2D(tex,v+off).rgb-.84);
 }
 rgb+=min(glow*.028,vec3(.13))*(.36+1.05*night+.52*dusk);
 // Subtle warm Anatolian daylight grading + crisp vibrance + gentle cinematic lens vignette
 rgb*=vec3(1.02+.09*dusk,1.0-.018*dusk,.985-.105*dusk);
 rgb=mix(vec3(dot(rgb,vec3(.2126,.7152,.0722))),rgb,1.15);
 rgb*=1.-.16*dot(v-.5,v-.5);
 gl_FragColor=vec4(max(rgb,0.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(rand-.5)*.008;
 }`})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),pass);quad.frustumCulled=false;screen.add(quad)
 let last=0,previousScene=null
 return function render(world=scene){
  let now=performance.now()
  for(let m of mirrors){m.visible=settings.mirrors&&camera.position.distanceToSquared(m.position)<55*55;m.material.uniforms.time.value=now*.001}
  if(!settings.fx){renderer.render(world,camera);last=0;return}
  renderer.getDrawingBufferSize(size)
  if(target.width!==size.x||target.height!==size.y){target.setSize(size.x,size.y);last=0}
  camera.updateMatrixWorld()
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);inv.copy(matrix).invert()
  un.night.value=world===scene?settings.night||0:0;un.dusk.value=world===scene?settings.dusk||0:0;un.time.value=now*.001;un.dust.value=world===scene?0:1
  un.blur.value=settings.blur&&now-last<160&&world===previousScene?Math.min(.52,8/Math.max(1,now-last)):0
  if(!un.blur.value)prev.copy(matrix)
  renderer.setRenderTarget(target);renderer.render(world,camera);renderer.setRenderTarget(null);renderer.render(screen,ortho)
  prev.copy(matrix);last=now;previousScene=world
 }
}
