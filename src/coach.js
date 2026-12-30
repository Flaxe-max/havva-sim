import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {group,part,rounded,link,canvas,PI,isMobile} from './scene'
const trim=new T.MeshStandardMaterial({color:0x121823,roughness:.39,metalness:.42})
const alu=new T.MeshStandardMaterial({color:0xa4b2be,roughness:.22,metalness:.79})
const windowMat=isMobile
 ?new T.MeshStandardMaterial({color:0x264658,metalness:.45,roughness:.18,transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide})
 :new T.MeshPhysicalMaterial({color:0x264658,metalness:.45,roughness:.17,transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide})
const red=new T.MeshBasicMaterial({color:0xff3037}),ice=new T.MeshBasicMaterial({color:0xfff5ce})
const shapes=new Map(),shellGeos=new Map()
const wheelArchGeo=new T.TorusGeometry(.389,.034,8,isMobile?14:28,PI)
function panel(g,x,y,z,w,h,d,color){
 const key=[w,h,d].join()
 if(!shapes.has(key))shapes.set(key,new RoundedBoxGeometry(w,h,d,isMobile?1:2,Math.min(.085,w*.37,h*.37,d*.37)))
 return part(g,x,y,z,1,1,1,color,shapes.get(key))
}
function shell(parent,rows,mat){
 const key=rows.map(r=>r.join(',')).join(';')
 let geo=shellGeos.get(key)
 if(!geo){
  let a=[],idx=[]
  const segs=isMobile?18:32
  rows.forEach(([z,b,y,w,t],i)=>{
  let mid=(y+b)*.5,r=(y-b)*.5
  for(let j=0;j<segs;j++){
   const ang=j*PI*2/segs,c=Math.cos(ang),s=Math.sin(ang)
   a.push(Math.sign(c)*Math.pow(Math.abs(c),.48)*(s>0?w+(t-w)*s:w),mid+r*Math.sign(s)*Math.pow(Math.abs(s),.46),z)
   let p=i*segs+j,q=i*segs+(j+1)%segs
   if(i)idx.push(p-segs,q-segs,p,p,q-segs,q)
  }
  })
  for(let i=1;i<segs-1;i++){let n=(rows.length-1)*segs;idx.push(0,i+1,i,n,n+i,n+i+1)}
  geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(idx);geo.computeVertexNormals()
  shellGeos.set(key,geo)
 }
 let obj=new T.Mesh(geo,mat);obj.castShadow=!isMobile||parent.parent?.userData?.hero;obj.receiveShadow=true;parent.add(obj)
}
const heroPlateTex=canvas(384,87,c=>{c.fillStyle='#fffef7';c.fillRect(0,0,384,87);c.fillStyle='#295688';c.fillRect(0,0,32,87);c.fillStyle='#171f28';c.font='bold 60px Arial';c.fillText('06 HVV 06',47,67)})
const heroPlateMat=new T.MeshBasicMaterial({map:heroPlateTex})
const heroSteerGeo=new T.TorusGeometry(.161,.019,10,24)
export function coach(body,color,ai){
 const fast=ai&&body.parent.position.x%3>1
 const h=fast?1.71:1.54
 shell(body,[[-2.24,.41,.81,.77,.74],[-2.14,.32,.943,.927,.84],[-1.87,.31,1,.96,.87],[-1.4,.32,1.045,.96,.85],[-1.1,.32,1.027,.942,.85],[-.38,.31,1,.914,.854],[.74,.31,1,.916,.84],[1.31,.32,.985,.961,.865],[1.78,.33,.93,.965,.855],[2.11,.35,.84,.903,.78],[2.24,.409,.733,.74,.696]],color)
 shell(body,[[-1.728,.961,1,.85,.824],[-1.32,.949,1.33,.85,.768],[-.97,.953,h-.058,.85,.741],[-.62,.95,h,.848,.739],[.38,.95,h-.015,.848,.73],[.58,.95,h-.07,.848,.736],[1.28,.956,.986,.836,.797]],windowMat)
 shell(body,[[-1.117,h-.16,h-.13,.688,.681],[-.94,h-.107,h+.004,.734,.722],[-.59,h-.046,h+.062,.759,.702],[.29,h-.064,h+.052,.748,.712],[.616,h-.105,h-.045,.692,.682]],color)
 panel(body,0,.514,2.194,1.516,.268,.103,trim)
 panel(body,0,.673,-2.199,1.67,.229,.083,trim)
 if(!ai||!isMobile){
  panel(body,0,.759,-2.257,1.57,.026,.036,red)
  panel(body,0,.329,-2.18,1.62,.137,.094,trim)
  panel(body,0,.897,-2.15,1.73,.043,.126,color)
  panel(body,0,.952,.766,1.65,.154,.53,trim)
  for(let i=0;i<4;i++)panel(body,0,.415+.056*i,2.254,1.048,.018,.018,alu)
 }
 let door=null,otherDoor=null,steer=null
 for(let s of [-1,1]){
  if(!ai||!isMobile){
   for(let z of [-1.427,1.427]){
    let arch=part(body,s*.925,.359,z,1,1,1,trim,wheelArchGeo)
    arch.rotation.y=PI*.5
   }
   link(body,[s*.705,h-.055,.54],[s*.842,.966,1.266],.068,color)
   link(body,[s*.735,h-.023,-.876],[s*.85,.97,-1.59],.147,color)
   link(body,[s*.74,h-.051,-.235],[s*.861,.958,-.245],.084,trim)
   panel(body,s*.881,.969,-.124,.029,.034,2.688,alu)
   panel(body,s*.935,.338,.014,.096,.121,2.145,trim)
   panel(body,s*.938,.811,-.995,.035,.043,.193,alu)
  }
  const pivot=group(body,s*.92,0,.888)
  if(s===1)door=pivot;else otherDoor=pivot
  panel(pivot,0,.691,-.549,.063,.519,1.115,color)
  if(!ai||!isMobile){
   panel(pivot,s*.044,.812,-.974,.043,.048,.205,alu)
   panel(pivot,s*.11,1.043,-.123,.251,.111,.166,color)
   panel(pivot,s*.12,1.041,-.202,.194,.075,.016,windowMat)
  }
  panel(body,s*.671,.712,2.157,.42,.131,.141,trim).rotation.y=s*.213
  panel(body,s*.666,.749,2.221,.364,.036,.043,ice).rotation.y=s*.201
  if(!ai||!isMobile)panel(body,s*.688,.689,2.219,.224,.025,.039,ice).rotation.y=s*.203
  panel(body,s*.692,.713,-2.235,.325,.129,.051,red)
  if(!ai||!isMobile){
   panel(body,s*.693,.689,-2.263,.216,.031,.018,trim)
   panel(body,s*.541,.353,-2.237,.226,.081,.072,alu)
   panel(body,s*.541,.353,-2.279,.183,.054,.027,trim)
  }
  if(!ai){
   panel(body,s*.413,1.031,-1.06,.65,.264,.193,trim)
   panel(body,s*.423,1.193,-1.092,.337,.15,.149,trim)
   panel(body,s*.427,.921,-.256,.57,.696,.169,trim).rotation.x=-.17
   panel(body,s*.427,1.259,-.309,.318,.23,.167,trim)
  }
 }
 if(!ai){
  for(let s of [-1,1]){
   let m=new T.Mesh(new T.PlaneGeometry(.532,.12),heroPlateMat);body.add(m);m.position.set(0,s===1?.56:.58,s*2.277);m.rotation.y=s===1?0:PI
  }
  steer=part(body,.425,1.187,.423,1,1,1,trim,heroSteerGeo);steer.rotation.x=.3
 }
 return {door,otherDoor,steer}
}
export function detailBike(body,color){
 for(let z of [-.754,.756]){
  let arch=part(body,0,.355,z,1,1,1,color,new T.TorusGeometry(.399,.038,10,42,1.81));arch.rotation.set(0,PI/2,.61);arch.scale.z=2.46
  for(let s of [-1,1]){
   part(body,s*.052,.355,z,1,1,1,alu,new T.CylinderGeometry(.143,.143,.021,36)).rotation.z=PI/2
   part(body,s*.078,.355,z,1,1,1,trim,new T.CylinderGeometry(.062,.062,.033,20)).rotation.z=PI/2
   if(z<0)for(let j=0;j<9;j++)part(body,.127*s,.397+.038*j,z+.057+.026*j,1,1,1,alu,new T.TorusGeometry(.046,.008,6,14)).rotation.x=PI*.69
  }
 }
 for(let s of [-1,1]){
  part(body,.191*s,.456,-.069,1,1,1,alu,new T.CylinderGeometry(.117,.117,.046,26)).rotation.z=PI/2
  part(body,.217*s,.456,-.069,1,1,1,trim,new T.CylinderGeometry(.084,.084,.017,26)).rotation.z=PI/2
  panel(body,.223*s,.815,.161,.018,.041,.23,alu)
  panel(body,.176*s,.915,.546,.079,.038,.072,new T.MeshBasicMaterial({color:0xff9827}))
 }
 panel(body,0,.629,-.933,.244,.133,.023,ice).rotation.x=-.29
 part(body,0,.955,.721,1,1,1,ice,new T.TorusGeometry(.126,.016,10,36))
}
