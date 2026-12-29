import {setPin} from './nav'
import {spots} from './mall'

import {people} from './people'
export function episode({life,wallet,read,menu,finish,resume,toast,sound,dist,save}){
 const data=life.reel??={level:0,district:0}
 const running=()=>data.step!=null&&read().free
 function point(){return [9,8,8,data.exit,9][data.step]}
 function route(){
  setPin(spots[point()].slice(1,3));save();resume()
  toast(task())
 }
 function task(){return ['Yönetmenle buluş','Vitrine yaklaş','Çekimi tamamla','Buluşma noktasına git','Sonucu Ece’ye ver'][data.step]+'   /   '+spots[point()][0]}
 function alarm(){
  sound(770,.75,.09,'triangle',1190)
  data.alarm=true
  for(let actor of people)if(!actor.manual&&actor.len&&Math.hypot(actor.x-38,actor.z-155)<42)actor.fear=(actor.last||0)+12
  data.district++;data.timer=50;data.step=3;route()
 }
 function contact(){
  if(data.step===0)return menu('Gece çekimi','Kültür Merkezi • Film ekibi bir dükkân soygunu sahnesi çekiyor. İkinci planda hangi durak görünsün?',[
   ['Gar',()=>{data.exit=5;data.step=1;route()}],['Otogar',()=>{data.exit=10;data.step=1;route()}]])
  if(data.step===1)return menu('Çarşı seti','Kamera ışığı kırmızı. Ece kulaklıkta sahne sırasını bekliyor.',[
   ['Sessiz çekim',()=>{data.step=2;data.puzzle=Math.floor(Math.random()*3);route()}],
   ['Aksiyon çekimi',()=>{data.loud=true;alarm()}]])
  if(data.step===2){
   let seq=['Ay','Kuş','Yıldız']
   return menu('Kamera oyunu','Sanal kamera panelindeki eş simgeyi seç.   •   '+seq[data.puzzle],seq.map((n,i)=>[n,()=>{
    if(i!==data.puzzle)return alarm()
    data.timer=80;data.step=3;data.cameraOff=true;route()
   }]))
  }
  if(data.step===3)return menu('Tanık','Figüran repliğini unuttu. Sahneyi nasıl kapatacaksın?',[
   ['Sakinleştir',()=>{data.talk=true;life.trust+=2;data.step=4;route()}],
   ['Sert bir replik seç',()=>{life.trust=Math.max(0,life.trust-2);data.district++;data.step=4;route()}]])
  if(data.step===4){
   const pay=data.failed?10:data.alarm?40:70
   wallet.balance+=pay;data.level+=Number(!data.failed)
   life.history.unshift('Son Çekim • '+(data.failed?'Tekrar çekilecek':data.alarm?'Alarm çaldı':'Sessiz final'))
   data.report=45;data.step=null;setPin(null);finish('Çekim bitti   •   +'+pay+' ₺')
  }
 }
 function open(){
  if(!read().free)return finish('Serbest dolaşımda kullanılabilir.')
  if(running())return menu('Son Çekim',task(),[['İşareti yenile',route],['Çekimden ayrıl',()=>{data.step=null;setPin(null);finish('Çekim durdu.')} ]])
  menu('Son Çekim','Çarşı filmi    /    Tamamlanan çekim '+data.level+'   •   Bölge gerilimi '+data.district,[
   ['Sete git',()=>{Object.assign(data,{step:0,timer:0,alarm:false,loud:false,failed:false,cameraOff:false,talk:false});route()}]])
 }
 function tick(dt){
  if(!read().free)return
  if(running()&&data.step===3&&(data.timer-=dt)<=0){data.failed=true;data.step=4;life.rep=Math.max(0,life.rep-1);route()}
  if(data.report>0&&(data.report-=dt)<=0){
   life.history.unshift('Set tutanağı • '+(data.district?'Çarşıdaki ek sahne denetlenecek.':'Çekimler sorunsuz.'))
   save();toast('Yeni tutanak   /   Günlük')
  }
 }
 return {running,open,tick,near:()=>running()&&dist(point())<5?['Son Çekim',contact]:null,status:()=>task()+(data.step===3?'   •   '+Math.ceil(data.timer)+' sn':'')}
}
