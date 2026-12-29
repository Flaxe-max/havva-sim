import {prefs,climates,persist} from './weather'
import {quality} from './scene'
const $=id=>document.getElementById(id)
export const native=location.hostname==='havva.local'&&window.chrome?.webview
export function fullscreen(){
 if(native)native.postMessage('fullscreen')
 else if(document.fullscreenElement)document.exitFullscreen()
 else document.documentElement.requestFullscreen()?.catch(()=>{})
}
export function optionMenu(show,exit,time,change){
 show('prefs')
 const grid=$('prefGrid')
 let groups=[
 ['OYUN VE SES',['volume','Ses düzeyi',0,100],['sensitivity','Kamera hassasiyeti',25,175],['weather','Hava',climates],['hour','Saat',['06.00','09.00','13.00','18.00','20.00','23.00']],['clockSpeed','Zaman akışı',['Dondur','Yavaş','Normal','Hızlı']],['easy','Polis takibi',['Standart','Kolay']]],
 ['GÖRÜNTÜ',['quality','Çözünürlük',['%70','%100','%125']],['density','Trafik',['Sakin','Canlı']],['fx','Sinema efektleri'],['blur','Hareket bulanıklığı'],['mirrors','Su yansımaları'],['help','Tuş ipuçları']]
 ]
 function fill(){
 grid.replaceChildren()
 for(let [title,...rows] of groups){
 let panel=document.createElement('div');panel.innerHTML='<h3>'+title+'</h3>';grid.append(panel)
 for(let [key,name,options=['Kapalı','Açık'],max] of rows){
 let row=document.createElement('div');row.className='pref';panel.append(row)
 if(max){
 let raw=key==='volume'?prefs.volume:prefs.sensitivity*100
 row.innerHTML='<span>'+name+' &nbsp; <b class="gold">'+Math.round(raw)+'%</b></span><input type="range" min="'+options+'" max="'+max+'" value="'+raw+'" aria-label="'+name+'">'
 row.querySelector('input').oninput=e=>{row.querySelector('b').textContent=e.target.value+'%';prefs[key]=+e.target.value/(key==='volume'?1:100);persist()}
 }else{
 let index=key==='hour'?[6,9,13,18,20,23].reduce((i,h,j)=>time>=60*h?j:i,-1):Number(prefs[key])
 row.innerHTML='<span>'+name+'</span><button>‹ &nbsp; '+(key==='hour'?String(Math.floor(time/60)).padStart(2,'0')+'.'+String(Math.floor(time%60)).padStart(2,'0'):options[index])+' &nbsp; ›</button>'
 const cycle=dir=>{
  index=(index+options.length+dir)%options.length
  if(key==='hour'){time=[6,9,13,18,20,23][index]*60;change(time)}
  else prefs[key]=typeof prefs[key]==='boolean'?!!index:index
  if(key==='quality')quality([.7,1,1.25][index])
  persist();row.lastElementChild.innerHTML='‹ &nbsp; '+options[index]+' &nbsp; ›'
 }
 row.lastElementChild.onclick=()=>cycle(1)
 row.lastElementChild.oncontextmenu=e=>{e.preventDefault();cycle(-1)}
 }
 }
 }
 }
 fill();$('prefsBack').onclick=exit;$('fullscreen').onclick=fullscreen
}
export function selectable(parent,play){
 const buttons=[...parent.querySelectorAll('button')].filter(b=>!b.hidden)
 let selected=0
 const focus=i=>{buttons.forEach((b,j)=>b.classList.toggle('sel',i===j));selected=i}
 focus(0)
 buttons.forEach((b,i)=>b.onpointerenter=()=>{if(selected!==i)play(268,.053,.037);focus(i)})
 return k=>{
 if(k==='Enter'){buttons[selected]?.click();return true}
 if(['ArrowDown','ArrowUp','KeyW','KeyS'].includes(k)){focus((selected+buttons.length+(['KeyW','ArrowUp'].includes(k)?-1:1))%buttons.length);buttons[selected].scrollIntoView({block:'nearest'});play(295,.06,.033);return true}
 return false
 }
}
