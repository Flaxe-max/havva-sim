import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {scene,camera,group,shadow,PI,rand,pick,V} from './scene'
const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,envMapIntensity:.3})
const blob=new T.SphereGeometry(1,16,12)
export const people=[]
function add(owner,geo,color,x,y,z,w,h,d,angle=0){
 let m=geo.index?geo.toNonIndexed():geo.clone()
 m.deleteAttribute('uv');m.scale(w,h,d);m.rotateZ(angle);m.translate(x,y,z)
 const c=new T.Color(color),a=m.attributes.position,C=new Float32Array(a.count*3)
 for(let i=0;i<a.count;i++)c.toArray(C,i*3)
 m.setAttribute('color',new T.BufferAttribute(C,3))
 ;(owner.userData.parts??=[]).push(m)
}
function oval(g,c,x,y,z,w,h,d,angle){add(g,blob,c,x,y,z,w,h,d,angle)}
function profile(owner,color,levels,zScale=1,z=0){
 let geo=new T.LatheGeometry(levels.map(([y,w])=>new T.Vector2(w,y)),24)
 add(owner,geo,color,0,0,z,1,1,zScale)
 geo.dispose()
}
function stitch(root){
 let parts=[]
 root.traverse(g=>{if(g.userData.parts)parts.push(g)})
 for(let g of parts){
 let geo=mergeGeometries(g.userData.parts)
 let obj=new T.Mesh(geo,fabric);obj.castShadow=obj.receiveShadow=true;g.add(obj)
 g.userData.parts.forEach(q=>q.dispose());delete g.userData.parts
 }
}
export function walker(x,z,len,speed,kind='',floor=0){
 const root=group(scene,x,.025+floor,z),body=group(root),head=group(body,0,1.562,.015),eyes=group(head,0,.018,.094)
 const teacher=z< -40, long=kind!=='patrol'&&(kind==='director'||(!teacher&&rand()>.48))
 const skin=pick([0xb7795c,0xe2aa87,0xd39776,0xc8835c,0xedba95]),hair=teacher?0x63564e:pick([0x392824,0x60362b,0x281e1c,0x874c2e,0x35281f])
 const top=kind==='patrol'?0x183459:kind==='rival'?0x9c3328:teacher?0x253349:kind==='director'?0xaf4931:pick([0xc68234,0x3b5a52,0x463f5b,0x8c4147,0x38506a,0x565b62,0xd4b896])
 const denim=pick([0x222c38,0x344963,0x4c5162,0x392e2b]),shoes=pick([0xe7dfd1,0x23232b,0x412e27])
 const collar=teacher?0xf2ebdf:0xd2c6af
 body.scale.setScalar(teacher?1.065:.95+rand()*.11)
 profile(body,denim,[[.759,0],[.804,.146],[.87,.18],[.96,.155],[.96,0]],.74)
 profile(body,top,[[.858,0],[.856,.18],[.89,.187],[.936,.184],[1,.15],[1.16,.18],[1.248,.202],[1.308,.191],[1.368,.093],[1.369,0]],.729)
 oval(body,skin,0,1.392,0,.068,.103,.073)
 oval(body,collar,0,1.33,.092,.066,.044,.041)
 for(let s of [-1,1])oval(body,top,s*.059,1.226,.134,.049,.136,.018,-s*.24)
 for(let i=0;i<5;i++)oval(body,0x373337,0,1.245-i*.062,.146-i*.006,.007,.008,.008)
 if(teacher)oval(body,0x883b32,0,1.23,.15,.022,.118,.014)
 else if(len){oval(body,0x3e3940,0,1.125,-.155,.157,.243,.095);for(let s of [-1,1])oval(body,0x373542,s*.124,1.207,.094,.025,.148,.03,s*.12)}
 profile(head,skin,[[-.149,.018],[-.137,.051],[-.109,.078],[-.069,.092],[-.016,.108],[.054,.111],[.104,.104],[.153,.07],[.167,0]],.96)
 oval(head,skin,0,-.086,.056,.071,.057,.039)
 oval(head,skin,0,-.012,.102,.017,.037,.02)
 oval(head,0x874e43,0,-.063,.099,.029,.005,.006)
 oval(head,hair,0,.108,-.023,.124,.101,.133)
 oval(head,hair,-.047,.106,.071,.084,.039,.046,.32)
 for(let s of [-1,1]){
 oval(head,skin,s*.107,-.009,0,.019,.032,.017)
 oval(head,hair,s*.104,.065,-.022,.019,.077,.072)
 oval(head,hair,s*.044,.044,.098,.032,.007,.007,-s*.12)
 oval(eyes,0xfff7ec,s*.044,0,.004,.022,.009,.007)
 oval(eyes,0x291d1c,s*.044,0,.011,.009,.01,.006)
 if(teacher){
 oval(head,0x292c2e,s*.046,.018,.105,.044,.029,.005)
 oval(head,0xb2a394,s*.046,.018,.108,.039,.024,.004)
 oval(head,0x26252a,s*.046,.018,.112,.01,.009,.003)
 }
 if(long)for(let j=0;j<8;j++)oval(head,hair,s*(.067+.006*j),-.064,.045-.023*j,.024,.197+.005*j,.042,s*.115)
 }
 if(long)oval(head,hair,0,-.05,-.082,.122,.249,.073)
 else oval(head,hair,0,.052,-.068,.115,.113,.065)
 if(kind==='courier'){oval(head,0x994535,0,.137,0,.136,.086,.143);oval(head,0x994535,0,.096,.119,.121,.016,.096)}
 if(kind==='patrol'){
  oval(head,0x101c37,0,.148,0,.145,.098,.15)
  oval(head,0x162741,0,.106,.126,.134,.017,.096)
  oval(head,0xffcd6e,0,.16,.143,.021,.026,.009)
  oval(body,0x131e32,0,1.12,.019,.206,.232,.163)
  oval(body,0xf4d49d,.088,1.215,.16,.038,.042,.014)
  oval(body,0x10141c,0,.903,0,.211,.051,.163)
 }
 const limbs=[]
 for(let s of [-1,1]){
 let leg=group(body,s*.092,.842,0),shin=group(leg,0,-.393,0),arm=group(body,s*.201,1.284,0),fore=group(arm,0,-.283,0)
 profile(leg,denim,[[-.429,0],[-.416,.064],[-.37,.064],[-.173,.083],[-.054,.09],[.023,.084],[.066,0]],1.04)
 profile(shin,denim,[[-.367,0],[-.362,.056],[-.295,.051],[-.145,.067],[-.052,.059],[0,.065],[.034,0]])
 oval(shin,shoes,0,-.365,.05,.065,.064,.134)
 oval(shin,0x292830,0,-.407,.048,.068,.022,.134)
 profile(arm,top,[[-.323,0],[-.298,.052],[-.095,.065],[-.005,.067],[.05,.042],[.062,0]])
 arm.rotation.z=s*.112
 profile(fore,top,[[-.238,0],[-.229,.045],[-.18,.041],[-.055,.054],[0,.049],[.033,0]])
 oval(fore,skin,0,-.282,.01,.036,.076,.046)
 oval(fore,skin,-s*.019,-.269,.043,.017,.043,.018)
 limbs.push({leg,shin,arm,fore,s})
 }
 stitch(root);shadow(root,.95,.62)
 people.push({root,body,head,eyes,limbs,x,z,len,speed,q:rand()*6,base:body.scale.x,kind,down:0,fear:0})
 return root
}
export function actors(t,focus,hour=12){
 for(let npc of people){
 if(npc.manual||npc.witnessing)continue
 if(npc.len&&!npc.kind&&!npc.down){const shift=Math.floor(npc.q)%3;if(hour<6+shift||hour>20+shift){npc.root.visible=false;continue}}
 let {root,body,head,eyes,limbs,x,z,len,speed,q,base}=npc
 if(npc.down){
 let d=t-npc.down
 if(d<35){root.visible=d<13;body.rotation.x=-Math.min(1.51,d*3.85);body.position.y=.146*Math.min(1,d*2.4);continue}
 npc.down=0;body.rotation.x=0
 }
 const dt=Math.min(.085,t-(npc.last??t));npc.last=t
 if(npc.fear>t){speed*=2.15;body.rotation.x=.14}else body.rotation.x=0
 
 npc.progress=(npc.progress??(t*speed+q*len))+dt*speed
 let u=len?npc.progress%(4*len):0,sign=u<2*len?1:-1
 root.position.x=x+(len?-len+(sign>0?u:4*len-u):0)
 let dist=camera.position.distanceToSquared(root.position)
 root.visible=dist<78*78
 if(!root.visible)continue
 const dx=focus.x-root.position.x,dz=focus.z-z,near=dx*dx+dz*dz<24
 const phase=npc.moving?t*7+q:npc.progress*6.18+q,stride=len||npc.moving?Math.sin(phase):0
 root.rotation.y=len?sign*PI*.5*Math.min(1,Math.min(u% (2*len),2*len-u%(2*len))/.28):near?Math.atan2(dx,dz):Math.sin(t*.45+q)*.24
 body.position.y=len?.031*Math.abs(stride):.004*Math.sin(q+t*2)
 body.rotation.y=stride*.093
 head.rotation.y=near&&!len?Math.sin(t+q)*.073:Math.sin(q+t*.85)*.24
 head.rotation.x=.02+.067*Math.sin(q+t*1.74)
 eyes.scale.y=(t+q)%3.9<.11?.045:1
 for(let {leg,shin,arm,fore,s} of limbs){
 let b=s*stride,bend=len||npc.moving?Math.max(0,s*Math.cos(phase))*.69:0
 leg.rotation.x=b*.43-bend*.52;shin.rotation.x=.05+bend
 arm.rotation.x=-b*.349-.065
 fore.rotation.x=-.203-Math.max(0,-b)*.25
 if(!len&&near&&s===1&&npc.kind!=="rival"){fore.rotation.x=-1.05-.32*Math.sin(t*2.6);arm.rotation.x=-.22-.22*Math.sin(q+t*2.6)}
 }
 }
}
