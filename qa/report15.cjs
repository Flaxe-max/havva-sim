const fs=require('fs')
const changes={
2:'Kısmi|Merkezin doğusunda tarlalar, köy evleri ve gölet var. Banliyö rutini sınırlı.',
8:'Kısmi|Yayaların görünürlüğü vardiya saatlerine bağlı. Ev ve iş arasındaki seyahatler modellenmedi.',
20:'Var|Doğuda keşfedilebilir gizli garaj.',
21:'Kısmi|Kazak rengi ve takıp çıkarılabilir sırt çantası.',
23:'Kısmi|Topuz aksesuarı var. Ayrı sakal ve berber sistemi yok.',
24:'Kısmi|Tek bir küçük el deseni açılıp kapatılabilir.',
27:'Var|Çatı Katı satın alınabilir ve gezilebilir.',
30:'Var|Odaya aydınlatma ve kitaplık eklenir.',
54:'Var|V ile iki radyo istasyonu arasında geçiş.',
55:'Kısmi|Yerel Türkçe sistem sesi varsa duyurular ve reklam seslendirilir. Diğer cihazlarda altyazı gösterilir.',
57:'Var|Sedan, motosiklet, minibüs ve kamyonet. Büyük araçlar sedan tabanlı.',
58:'Var|Doğu göletinde deniz motosikleti. İskelede E ile bin ve dön.',
59:'Kısmi|Gizli garaj bir aracın servis verilerini saklar. Aynı sınıftan bir garaj aracına uygular.',
63:'Kısmi|İkinci yıldızda iki, üçüncüde dört yaya takviyesi farklı yönlerden geliyor.',
65:'Kısmi|Ortak takip durumu ve merkez bildirimi. Sesli telsiz ağı yok.',
66:'Kısmi|Son Çekim setinde kamera kontrolü var. Şehir çapında izleme yok.',
70:'Kısmi|Takviye ekibiyle gelen köpek yakındaki karakterin konumunu bildirir.',
71:'Var|Üç yıldızda takip helikopteri ve hareketli projektör.',
72:'Kısmi|Üç yıldızda geçici barikatlar aracı yavaşlatır.',
74:'Kısmi|Film setinde figürana yönelik replik seçimi güven ve bölge gerilimini değiştirir.',
75:'Kısmi|Çekimden sonra günlüğe gecikmeli tutanak eklenir. Bağımsız soruşturma simülasyonu yok.',
76:'Kısmi|Film görevinin durak seçimi.',
77:'Kısmi|Çekim sırasında alarm ve süreli aşama.',
78:'Kısmi|Set içindeki kurgusal kamera için simge eşleme.',
80:'Kısmi|Çarşı gerilimi kaydedilir. Şehirde fiziksel değişim yok.',
82:'Kısmi|Son Çekim sessiz veya aksiyonlu oynanabilir. Çatışma simülasyonu görevden ayrı.',
84:'Kısmi|Havva ve Defne arasında C ile geçilir. Konumlar ayrıdır, model ve animasyonlar ortaktır.',
85:'Var|Havva işlerden ek 10 ₺ alır, Defne süreli işlere %35 süre ekler.',
86:'Var|Cem, Ece ve Defne için süreli ekip işleri.',
87:'Var|Güven beşe ulaşınca ekip yönetimi açılır. Tamamlanan işler güveni yükseltir.',
93:'Kısmi|Çarşıda kurmaca dükkân soygunu film çekimi. Normal mağazalarda soygun yok.',
98:'Kısmi|Defne ve Havva için güven ve yayın tercihlerine bağlı metin finalleri.'
}
let report=fs.readFileSync('Kapsam.md','utf8').replace('Simulator 1.4','Simulator 1.5').split(/\r?\n/).map(line=>{
let i=parseInt(line);if(!changes[i])return line
let [s,t]=changes[i].split('|');return i+'. **'+s+'** • '+t
}).join('\n')
fs.writeFileSync('Kapsam.md',report)
let readme=fs.readFileSync('README.md','utf8').replace('Simulator 1.4','Simulator 1.5').replace('yedi araçtan','dokuz araçtan').replace('Siviller kaçar ve hasar almaz.', 'Güvenli bölgelerin dışında yaya NPC’ler isabet alıp düşebilir. Polisler aynı takip içinde yeniden kalkmaz.').replace('## Şehir hayatı',`## 1.5 kontrol rehberi

Serbest Dolaşım sırasında C veya L menüsünden karakter değiştir. Havva ve Defne farklı konum ve avantajlara sahip, aynı karakter modelini kullanıyor. Ekip görevleri için 5 güven gerekir. Görünüm menüsünde aksesuarları açabilirsin.

Çatı Katı'nı aldıktan sonra E ile Daireye gir seçeneğini kullan. Çıkmak için E'ye tekrar bas. L → Konumlar → Gölet ile iskeleyi işaretle. E ile deniz motosikletine bin, hareket tuşlarıyla sür ve yine E ile dön. L → İş panosu → Son Çekim ayrı bir film seti görevidir.

Polis takibi bir, üç ve beş görevliye kadar yükselir. Üç yıldızda helikopter ve barikatlar gelir. Okul, AVM ve ev güvenli bölgelerdir.

Dokunmatik cihazlarda yatay ekran kullan. Sol çubuk hareket ve yön, sağdaki boş alan kamera içindir. Çark düğmesine, sonra istediğin dilime dokun. İş menüsü L, Harita M, Tel T işlevini görür. Sağ üstteki duraklatma düğmesi menülerden geri döner. Bu sürümde Android veya iOS uygulaması yoktur.

## Şehir hayatı`)
fs.writeFileSync('README.md',readme)

