# Havva Simulator 3.0 • Polatlı

Windows 10/11 x64 için paketi tamamen çıkar ve HavvaSimulator.exe dosyasını aç. Uygulama WebView2 Runtime kullanır. DLL dosyaları ve game klasörü aynı dizinde kalmalı. F11 ile tam ekran ve pencere arasında geçiş yap. Kayıtlar bu bilgisayarda, kullanıcı profiline bağlıdır. EXE ve HTML sürümleri ayrı kayıt tutar.

Alternatif olarak HavvaSimulator.html dosyasını Chrome veya Edge ile aç. WebGL 2 ve donanım hızlandırması önerilir. Dosyada karakter, animasyonlar, grafik kodu ve yazı tipleri gömülü. Oyun çevrimdışı çalışır.

## 3.0 yenilikler ve kontrol rehberi

- **Üç ana karakter (Havva, İkbal, Mert)**: Her birinin kendine özgü 3B modeli, animasyonları, harita konumu ve özel yeteneği vardır. **Mert** Sanayi merkezli illegal uzman olarak kaçak işlerde +%25 ek gelir, hızlı polis soğuması ve ek tanık süresi kazandırır.
- **Canlı 3B sinematik ana menü**: Ana menüde Havva, İkbal ve Mert canlı 3B şehir sahnesinde araçlarının başında yer alır.
- **Birleştirilmiş Hikâye & Açık Dünya**: `OYUNA BAŞLA` ile hikâye görevleri ve tüm açık dünya mekanikleri tek akışta birleşir; karakter değiştirebilir, `BULUŞ (MEET UP)` ile ekibi çağırabilir, Mert'in illegal görevlerini (`Kaçak Sevkiyat`, `Çarşı Kasa İşi`, `Lüks Oto Çekimi`) ve üç karakterin birlikte girdiği **Polatlı Büyük Baskın** ortak görevini oynayabilirsin.
- **GTA 6 tarzı üçlü karakter seçici**: **C** (veya **Alt**) tuşuna basılı tutarak (dokunmatik ekranda **⇄**) Havva, İkbal ve Mert portrelerini aç; **BULUŞ [E]** ile seçili karakteri arabayla yanına çağır (üçüncü karakteri de çağırıp üçlü ekip kurabilirsin), **DURUM SOR [Q]** ile durumunu öğren.
- **Gerçek çok kanallı araç radyosu (`V`)**: Araçtayken **V** tuşuna (mobilde **RADYO** düğmesine) basarak gömülü **ÖZEL MÜZİK** parçaları (**Sıfırbir — Gaza Getiren Müziği** ve **The Weeknd ft. Daft Punk - Starboy**) ile 4 FM istasyonu (`OVA FM 98.4`, `NEON 06 FM`, `BOZKIR TRAP 104.2`, `POLATLI POP 91.8`) arasında geçiş yap. İstediğin ek `.mp3/.m4a/.ogg/.wav` dosyalarını `assets/radio/` klasörüne ekleyerek derlemeye gömebilir veya oyun içi `L → Radyo & Müzik` menüsünden anlık seçip ekleyebilirsin.
- **Mobil iOS Native iyileştirmeleri**: Uzun basmada kopyala/yapıştır metin seçim menüsü tamamen kapatıldı; analog dokunmatik kumanda doğrudan çoklu dokunma takibiyle sıfır takılma verecek şekilde yeniden yazıldı.

Çatı Katı'nı aldıktan sonra E ile Daireye gir seçeneğini kullan. Güney bulvarındaki NEON 06 Gece Kulübü gezilebilir; bar, dans pisti, gece DJ sahnesi ve arka oda Polatlı Ağı masası barındırır. L → Konumlar → Gölet ile iskeleyi işaretle. E ile deniz motosikletine bin, hareket tuşlarıyla sür ve yine E ile dön. L → İş panosu → Son Çekim ayrı bir film seti görevidir.

Polis takibi bir, üç ve beş görevliye kadar yükselir. Üç yıldızda helikopter ve barikatlar gelir. Suç işlenen araçlar plaka ve modelden aranır; Son Durak veya Gizli Garaj'da plaka değiştirebilir veya gizleyebilirsin. Görüş dışındayken çöp konteynerlerinde E ile saklanabilir veya L ile kıyafet değiştirerek aranma seviyesini düşürebilirsin. Güvenli bölgelerin dışındaki olaylarda yakındaki yayalar tanık olup 155'i arayabilir; süre bitmeden E ile ikna edebilir veya korkutabilirsin. Okul, AVM, kulüp ve ev güvenli bölgelerdir.

Dokunmatik cihazlarda yatay ekran kullan. Sol çubuk hareket ve yön, sağdaki boş alan kamera içindir. Çark düğmesine, sonra istediğin dilime dokun. İş menüsü L, Harita M, Tel T işlevini görür. Sağ üstteki duraklatma düğmesi menülerden geri döner. Yerel iOS IPA derlemesi `ios/` projesi, `codemagic.yaml` ve GitHub Actions iş akışıyla hazırlanır.

## Şehir hayatı

Serbest Dolaşım'a gir. L ile Şehir Hayatı menüsünü aç. İş panosundan bir iş seç. Turkuaz rotayı takip et ve duraklarda E kullan. Araçla yapılan işlerde önce tamamen dur. Son Minibüs ve Gece Turu için aracı kendin getir. Beş işi bitirince panoda şehir finali açılır. Sonuçlar kaydedilir, devam eden yan iş oturuma bağlıdır.

Haritanın güneyinde Son Durak servisi, Çatı Katı, Banka ve Spor var. E ile kullan. Servise araçla gir. Düşük yakıtta durarak L ile yedek yakıt alabilirsin. B otomobil bagajını, V metin radyosunu kontrol eder. T ile telefonu durduğun araçta da açabilirsin. L ile gelen yardım çağrılarına cevap verebilir, albüme fotoğraf ekleyebilir ve kişilere ulaşabilirsin.

Kapsam.md 100 özelliği ve mevcut sınırlamaları gösterir.

## Telefon ve araçlar

Yaya durumdayken T ile telefonu aç veya kapat. Esc bir önceki ekrana döner. Harita simgesi tam ekran haritayı açar.

- **Uber** ile 16 noktadan birini seçip çağrıyı onayla. Bu, oyun içinde çalışan kurgusal bir hizmettir. Dışarıya gerçek istek veya ödeme gönderilmez. Buluşma noktasına yürü ve F ile yolcu olarak bin. Bindiğinde oyun bakiyenden 12 ₺ düşer. Şoför otomatik sürer, caddeye geldiğinde inersin. Kalan yolu turkuaz rotadan izle. F ile yolculuğu erken bitirebilirsin.
- **Garajım** içinden dokuz araçtan birini seç. Ücretsiz teslimatı bekle ve F ile sürücü olarak bin. Aynı anda bir çağrı açık kalabilir. Telefonun ana ekranında çağrıyı iptal edebilirsin.
- Takip sırasında, AVM ile okulun içinde ve belirli görev aşamalarında araç çağıramazsın.
- Trafik aracına yaklaşınca F ile kontrolü alabilirsin. Sürücü uzaklaşır. Güvenli bölge dışında bu hareket takip başlatır. Trafikten aldığın araçlar oturumluk kullanılır.
- Polis yakına geldiğinde araçtan iner ve yaya takibe geçer. Silahlı karşılaşmalarda can azalır. Silahı X ile kaldırabilirsin. Polis indikten sonra devriye aracını da sürmek mümkün.

## Serbest dolaşım

Kartaltepe önünden başlarsın. M ile haritada 12 konumdan birini seç, rotayı izle veya Hızlı Seyahat düğmesine bas. Hızlı seyahat için araçtan in. Takip sırasında ve bazı hikâye aşamalarında bu seçenek kapanır.

- Kartaltepe'nin iki katında sekiz dükkân var. Orta koridorun sonundaki asansörde E ile kat değiştir. Ürünü almak için mağazanın içinde E'ye bas. İlk otomobilini boyatabilir, kazak rengini değiştirebilir veya can yenileyebilirsin. Sokaktaki market de alışverişe açık.
- Başlangıç bakiyesi 240 ₺. Okul görevleri aşama başına 15 ₺, iki şehir hikâyesi de bitirdiğinde ayrı ayrı 85 ₺ kazandırır. Bakiye ve renkler otomatik kaydedilir. Serbest dolaşım konumu kaydedilmez.
- Ayarlar menüsünde hava ve saat, zaman akışı, ses, kamera, takip zorluğu, trafik ve görüntü seçeneklerini değiştir. Otomatik hava döngüsünde açık, bulutlu, yağmurlu, sisli ve fırtınalı dönemler var. Gece yol aydınlatması ve farlar devreye girer.

## Hikâyeler

Ana menüdeki Şehir Hikâyeleri düğmesiyle veya yürürken J tuşuyla bir hikâye seç. Her birinin görev aşamaları aynı tarayıcıda ayrı kaydedilir. Bitirdiğin bir şehir hikâyesini tekrar seçtiğinde baştan oynarsın.

- **Okul Yolu** yedi aşamalı okul gazetesi projesini başlatır. 11/A sınıfına gir, garın fotoğrafını çek ve sunumu tamamla.
- **Son Makara** Polatlı Garı'nda başlar. Kutuyu Cem'den alıp bir araçla 90 saniye içinde Kültür Merkezi önüne götür. Süre biterse tekrar deneyebilir veya süresiz devam edebilirsin. Projektörü A ve D ile ayarla ve sarı aralıkta E'ye bas.
- **Tarçın** 13 Eylül Parkı'nda başlar. İkbal'le konuş, ses ve yakınlık ipuçlarını izle, Tarçın'ı bulup çağır ve İkbal'e yürüyerek dön.
- Ara sahneleri Boşluk veya Esc ile geçebilirsin.

## Kontroller

- WASD veya ok tuşları hareket ve sürüşü yönetir. Shift ile koş.
- Kamerayı fareyi sürükleyerek döndür, tekerlekle yakınlaş.
- Boşluk ile zıpla veya el frenini çek.
- F ile yakındaki otomobile veya motosiklete bin. Durduktan sonra aynı tuşla in.
- G korna çalar. R sıkışan aracı yakındaki yola taşır.
- Sarı görev halkasına yaklaş ve E ile etkileşime geç.
- M haritayı açar. Haritaya tıklamak turkuaz bir rota çizer. Görev rotası sarı kalır.
- H kontrolleri gösterir. Esc veya P oyunu duraklatır. Grafik ayarlarında sinema efektlerini, hareket bulanıklığını ve su yansımalarını değiştirebilirsin.

## Şehir ve Plato 06

Yaya durumdayken Tab tuşuna basılı tut. Fareyi istediğin dilime götür veya 1–4 tuşlarını kullan. Tab'ı bıraktığında seçim uygulanır. Esc seçimi iptal eder. Ana menüde Şehir Hikâyeleri içinden parkuru seçtiğinde çarka tıkla.

Şehirde üç kurgusal model kullanabilirsin. X ile kaldır. Sanayi'de turuncu işaretli rakipler isabet alınca düşer, bir süre sonra tekrar belirir. Güvenli bölgelerin dışında yaya NPC’ler isabet alıp düşebilir. Polisler aynı takip içinde yeniden kalkmaz. Okul ve AVM çevresi güvenli bölgedir. Şehirde ateş etmek polis takibi başlatır. Yıldızların yanındaki süre dolunca takip biter. Yakalanırsan 10 ₺ ceza ödersin. Varsayılan takip zorluğu Kolay.

Ayrı hedef parkuruna girmek için haritada Poligon'u seç ve girişte E'ye bas. Parkur sırasında şehirdeki görev durur. Sağ fare ile nişan al, sol fare ile ateş et. Ok tuşları da kamerayı yönlendirir. R ile doldur. Her turda yedi metal hedef vardır. Merkez 150, diğer isabetler 100 puandır. İkinci turdan itibaren hedefler hareket eder. Esc veya çarkın Polatlı seçeneğiyle şehre dön.

## Teknik notlar

Polatlı, Kartaltepe ve okul çevresi görsellere göre kısaltılmış, stilize edilmiş bir oyun haritasıdır. Sınıf düzeni, karakterler ve olaylar kurgudur. Mağazalar ve iç mekânlar oyun için tasarlandı.

Yüzeylerde prosedürel gürültü, normal ve pürüzlülük dokuları, araçlarda vernik katmanı, park havuzlarında düzlemsel yansıma ve güneş için PCF yumuşak gölge bulunur. Sinema geçişinde derinliğe dayalı ortam gölgeleme, hacimsel sis ve kamera hareketine bağlı bulanıklık hesaplanır. Çıkış ACES Filmic ile tonlanır. Geometri ayrıntısı nesneye göre değişir.

- Kaynaklar src içinde, optimize edilmiş karakter ve lisanslar assets içinde. Özgün GLB korundu.
- npm run build tek HTML dosyasını üretir.
- npm run windows Windows paketini üretir. Yerel .NET Framework derleyicisi ve Microsoft.Web.WebView2 1.0.3537.50 NuGet paketi kullanılır.
- npm test görev, araç, telefon, Uber, alışveriş, takip, aydınlatma ve parkur kontrollerini yerel Chrome'da çalıştırır. Testlerde uzun rotalar konum değiştirilerek kısaltılır.
- npm run test:release oyunu derleyip çevrimdışı açılışı, haritayı, yardım ekranını ve okul girişini denetler.
- npm run optimize özgün GLB dokularını yeniden sıkıştırır. Bu isteğe bağlı işlem sharp gerektirir.

Three.js ve Barlow Condensed lisansları HTML içinde de bulunur.

