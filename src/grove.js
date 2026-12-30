import * as T from 'three'
import {canvas,staticMesh,PI,shade,post,isMobile} from './scene'
let seed=451
function rng(){seed=seed*16807%2147483647;return seed/2147483647}
const plane=new T.PlaneGeometry()
const fScale=isMobile?.667:1,fSz=Math.round(384*fScale)
const leafMap=canvas(fSz,fSz,c=>{
 c.save();c.scale(fScale,fScale)
 for(let j=0;j<81;j++){
  const theta=j*2.4,r=Math.sqrt(rng())*135,cx=192+Math.cos(theta)*r,cy=192+Math.sin(theta)*r
  c.strokeStyle='#604d2b';c.lineWidth=2;c.beginPath();c.moveTo(188,216);c.quadraticCurveTo(cx,cy+30,cx,cy);c.stroke()
  for(let i=0;i<164;i++){
   let a=rng()*PI*2,rad=51*Math.sqrt(rng()),x=cx+rad*Math.cos(a),y=cy+rad*Math.sin(a)
   let v=Math.floor(Math.min(255,77+(1-y/400)*76+rng()*117))
   c.fillStyle='rgb('+v+','+v+','+Math.floor(.88*v)+')'
   c.beginPath();c.ellipse(x,y,3+rng()*5,2+rng()*2,a,0,PI*2);c.fill()
  }
 }
 c.restore()
})
const pH=Math.round(512*fScale)
const pineMap=canvas(fSz,pH,c=>{
 c.save();c.scale(fScale,fScale)
 for(let i=0;i<210;i++){
  const cy=498-i*2.2,w=(.52+rng()*.45)*(cy/500)*179,sgn=i%2?1:-1
  for(let j=0;j<155;j++){
   const dist=j/155,dx=dist*w,dy=(dist-.5)*32+Math.sin(dist*PI)*16
   const v=Math.round(70+rng()*175)
   c.strokeStyle='rgb('+v+','+v+','+v+')'
   c.lineWidth=2.1;c.beginPath();c.moveTo(192+sgn*dx,cy+dy)
   c.lineTo(192+sgn*(dx+8+rng()*6),cy+dy-rng()*37);c.stroke()
  }
 }
 c.restore()
})
function foliage(map){
 return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.42,emissive:0x100e04,forceSinglePass:true})
}
const crown=foliage(leafMap),evergreen=foliage(pineMap)
const litter=canvas(256,256,c=>{
 for(let i=0;i<120;i++){
  const r=rng()*120,a=PI*2*rng()
  c.fillStyle=['#a77339','#e8993c','#bfa054','#754826'][i%4]
  c.beginPath();c.ellipse(128+r*Math.sin(a),128+r*Math.cos(a),2.8,1.4,a,0,PI*2);c.fill()
 }
})
const base=new T.MeshLambertMaterial({map:litter,alphaTest:.3})
export function treeBase(x,z,s,pine){
 staticMesh(plane,x,.053,z,5*s,4.5*s,1,0xffffff,rng(),-PI/2,0,shade,false)
 if(pine){
  for(let i=0;i<4;i++)staticMesh(plane,x,4.27*s,z,5.7*s,8*s,1,i%2?0x438061:0x46775b,i*.785+.17,0,0,evergreen)
 }else{
  staticMesh(plane,x,.056,z,6*s,5*s,1,0xffffff,rng(),-PI/2,0,base,false)
  post(x,4.19*s,z,.19*s,2.71*s,.19*s,0x624534)
 }
}
export function bough(x,y,z,w,col,a,b,c){
 for(let i=0;i<3;i++)staticMesh(plane,x,y,z,w*1.26,w*1.21,1,col,a+i*PI/3,(b-.5)*.87,c*.34,crown)
}

