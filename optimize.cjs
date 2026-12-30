const fs=require('fs')
let sharp;try{sharp=require('sharp')}catch{}
async function makeResizer(){
 if(sharp)return {
  resize:(buf,size)=>sharp(buf).resize(size).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer(),
  close:async()=>{}
 }
 const pw=require('playwright-core')
 const browser=await pw.chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage()
 return {
  async resize(buf,size){
   const b64=buf.toString('base64')
   const out=await page.evaluate(async([b64,size])=>{
    const img=new Image()
    img.src='data:image/png;base64,'+b64
    await img.decode()
    const w=size,h=Math.round(img.height*size/img.width)
    const c=document.createElement('canvas');c.width=w;c.height=h
    const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,w,h)
    return c.toDataURL('image/jpeg',.91).split(',')[1]
   },[b64,size])
   return Buffer.from(out,'base64')
  },
  close:()=>browser.close()
 }
}
async function pack(src,dst,resizer,hi=2048,lo=1024){
 if(!fs.existsSync(src))return
 const data=fs.readFileSync(src)
 const end=20+data.readUInt32LE(12),json=JSON.parse(data.subarray(20,end)),bin=data.subarray(end+8)
 const pad=b=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)])
 let parts=[],size=0
 for(let [i,v] of json.bufferViews.entries()){
  let bytes=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)
  let image=json.images.find(im=>im.bufferView===i)
  if(image){
   bytes=await resizer.resize(bytes,i===json.images[0]?.bufferView?hi:lo)
   image.mimeType='image/jpeg'
  }
  v.byteOffset=size;v.byteLength=bytes.length;parts.push(pad(bytes));size+=parts.at(-1).length
 }
 json.buffers[0].byteLength=size
 let j=Buffer.from(JSON.stringify(json));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)])
 let head=Buffer.from(data.subarray(0,20)),bh=Buffer.from(data.subarray(end,end+8))
 head.writeUInt32LE(j.length,12);head.writeUInt32LE(28+j.length+size,8);bh.writeUInt32LE(size,0)
 fs.writeFileSync(dst,Buffer.concat([head,j,bh,...parts]))
 console.log(dst,size)
}
async function main(){
 const resizer=await makeResizer()
 try{
  if(!fs.existsSync('assets/havva.glb')||process.argv.includes('--all'))await pack('Meshy_AI_female_character_rigged_20261229_animate.glb','assets/havva.glb',resizer)
  if(!fs.existsSync('assets/ikbal.glb')||process.argv.includes('--all'))await pack('İkbal sanırım.glb','assets/ikbal.glb',resizer)
  if(!fs.existsSync('assets/mert.glb')||process.argv.includes('--all'))await pack('Halis Mert.glb','assets/mert.glb',resizer)
  await pack('npc/polis.glb','assets/npc-polis.glb',resizer,1024,512)
  await pack('npc/Street vendor.glb','assets/npc-vendor.glb',resizer,1024,512)
  await pack('npc/urban woman.glb','assets/npc-woman.glb',resizer,1024,512)
 }finally{await resizer.close()}
}
main()
