import {spots} from './mall'
import {call,fare} from './dispatch'
import {rides} from './vehicles'
import {mapDraw,resetRoute} from './nav'
const $=s=>document.getElementById(s)
const icons={
 car:'M3 12l2.6-6h12.8l2.6 6m-18 0h18v6H3zM5 18v2m14-2v2M6 15h2m8 0h2',
 bike:'M8 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0M5 16l5-7h6l3 7m-4-7-1-4h-3m-3 5L4 8h4l4 8H9',
 pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13m3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 garage:'M2 20V7L12 3l10 4v13M6 20v-9h12v9M6 14h12M6 17h12',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
 back:'M16 4l-8 8 8 8',close:'M5 5l14 14M19 5L5 19'
}
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+icons[k]+'"/></svg>'
export function handset(p,wallet,confirm,cancel,close,openMap,sound,life){
 let view='home',target=0,warning=''
 const screen=$('display')
 function go(page,i=0){
  view=page;target=i;warning=''
  screen.scrollTop=0
  paint()
 }
 function row(key,icon,title,sub,tail='›'){
  return '<button data-app="'+key+'"><i>'+svg(icon)+'</i><span>'+title+'<small>'+sub+'</small></span><strong>'+tail+'</strong></button>'
 }
 function paint(){
  $('cellTime').textContent=$('hour').textContent
  const title={home:'Polatlı',uber:'Nereye?',garage:'Garajım',order:'Yolculuk'}[view]
  const active=call.phase!=='off'
  const here=spots.map(([name,x,z],i)=>[i,Math.round(Math.hypot(x-p.x,z-p.z))]).sort((a,b)=>a[1]-b[1])
  let text='<header><button data-app="back">'+svg(view==='home'?'close':'back')+'</button>'+title+'<b>'+wallet.balance+' ₺</b></header>'
  if(view==='home'){
   text+='<div class="gps"><canvas id="cellMap" width="620" height="342"></canvas><div>'+svg('pin')+spots[here[0][0]][0]+' civarı</div></div>'
   if(active)text+='<article>'+call.name+' &nbsp; • &nbsp; '+(call.phase==='waiting'?'Geldi':'Yolda')+'<button data-app="cancel">Çağrıyı iptal et</button></article>'
   else text+='<h4>ULAŞIM</h4>'
   text+='<div class="apps"><button data-app="uber"><i>Uber</i>Yolculuk</button><button data-app="garage"><i>'+svg('garage')+'</i>Garajım</button><button data-app="map"><i>'+svg('map')+'</i>Harita</button></div><button class="daily" data-app="life">Şehir hayatı   /   İş panosu</button>'
  }
  if(view==='uber'){
   text+='<p>Yolculuk ücretini binerken ödersin.</p>'
   for(let [i,d] of here)text+=row('to'+i,'pin',spots[i][0],d+' m',fare(i)+' ₺')
  }
  if(view==='order'){
   text+='<div class="gps"><canvas id="cellMap" width="620" height="342"></canvas></div><h4>UBER &nbsp; / &nbsp; VARIŞ</h4><h3>'+spots[target][0]+'</h3><p>Şoför en yakın caddede bekleyecek. Araca yaklaş ve F ile yolcu koltuğuna geç.</p><button class="book" data-app="book">Uber çağır &nbsp; • &nbsp; '+fare(target)+' ₺</button>'
  }
  if(view==='garage'){
   text+='<p>Seçtiğin aracı yakındaki caddeye ücretsiz getir. F ile sürücü koltuğuna geç.</p>'
   for(let [i,v] of rides.entries())text+=row('car'+i,v.bike?'bike':'car',v.name+' &nbsp; 0'+(i+1),Math.round(p.distanceTo(v.root.position))+' m  ·  '+(i>6?v.name:v.bike?'Spor':'Sedan'),'Çağır')
  }
  screen.innerHTML=text
  $('cellWarning').textContent=warning
  if($('cellMap')){resetRoute();mapDraw($('cellMap').getContext('2d'),p,0,view==='order'?spots[target].slice(1,3):null,true);resetRoute()}
 }
 function back(){if(view==='home')close();else go(view==='order'?'uber':'home')}
 screen.onclick=e=>{
  const k=e.target.closest('[data-app]')?.dataset.app
  if(!k)return
  sound(590,.075,.026)
  if(k==='life')life.hub();else if(k==='back')back()
  else if(k==='map')openMap()
  else if(k==='cancel'){cancel();go('home')}
  else if(k.startsWith('to'))go('order',Number(k.slice(2)))
  else if(k==='book'||k.startsWith('car')){
   warning=confirm(k==='book'?target:null,k==='book'?null:rides[+k.slice(3)])||''
   if(warning)$('cellWarning').textContent=warning
  }else go(k)
 }
 $('phone').onclick=e=>{if(e.target===$('phone')||e.target.id==='homeBar')close()}
 return {open:()=>go('home'),back}
}
