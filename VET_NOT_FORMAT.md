# VET NOT — RESMİ VİDEO ÜRETİM STANDARDI (v4.1)
## Referans Video Yapısında Çizgili Pastel Odalar, Üst 2 Kelimelik Karaoke Altyazı, 3D Rozetler & Nokta İlerleme Çubuğu

- **Aktif Sürüm**: `v4.1` (Kullanıcı Onaylı · Tüm `9:16` videolar için aktif ana üretim şablonu)
- **Kanal Kimliği**: Veterinerlik bilim iletişimi (birincil hedef kitle: genel evcil hayvan sahipleri; bilimsel doğruluk asla izlenme uğruna feda edilmez).
- **Format**: Varsayılan ve zorunlu format YouTube Shorts **`9:16` · `1080 × 1920` · `30 FPS`** · Canvas 2D Cel-Shaded Flat Vector Cartoon (kullanıcı açıkça başka bir oran istemedikçe her zaman `9:16` üretilir).
- **Süre Hedefi**: Tek soru = tek net mekanizma kurgusunda `20–35 sn` (kapsamlı liste/rehberlerde `35–45 sn`). Orijinal ElevenLabs ses hızı **ASLA** değiştirilmez (`playbackRate = 1.0`).
- **Dış Varlık Kuralı**: Dış görsel, dış font veya telif durumu belirsiz dış ses dosyası kullanılmaz. Tek dosya offline HTML çıktısı ve doğrudan indirilebilir `1080×1920` MP4 üretimi desteklenir.

---

## 1. Onaylı Görsel Kimlik & v4.0 Sahne Mimarisi (`referenceTemplateRenderer.ts`)

- **Marka Paleti (`brandPalette.ts`)**: `#0B2F3A` (ana kontur ve metin), `#0F766E` / `#159A8C` (turkuaz), `#A7F3D0` (açık nane), `#FFF8E6` (krem zemin), `#FBBF24` / `#FACC15` (altın sarısı vurgu), `#EF4444` (uyarı kırmızısı), `#93C5FD` (ikincil alan), `#64748B` (gölge).
- **Kompakt Marka Rozeti (`drawCompactBrandBadge`)**: Her `9:16` karede sol üstte temiz, sade turkuaz pati ikonu + `#0B2F3A` `"VET NOT"` rozeti.
- **Dönüşümlü Çizgili Pastel Odalar & Dikişli Oval Halı (`drawStripedReferenceRoom`)**:
  - Sahneler arasında yumuşak pastel dikey çizgili duvar paleti değişir (krem, açık nane, pudra mavi, şeftali, klinik nane).
  - Zeminde dikişli oval halı, arka planda kemerli pencere, koltuk, saksı bitkisi veya klinik dolabı konuya göre yerleşir.
  - Video başlangıcına ve sonuna `0.25 sn` kesintisiz döngü (loop) geçişi uygulanır.
- **Üst 2 Kelimelik Kalın Karaoke Altyazı (`drawTopReferenceSubtitles`)**:
  - Ekranın üst bandında **maksimum 2 kelimelik** bloklar halinde kalın dış konturlu (`#14181F`) beyaz metin; konuşulan kelime `#FACC15` altın sarısı ile **`1.08x`** büyür, kelimeler arası **`36 px`** boşluk ile çakışma önlenir.
- **Nokta-Sayı İlerleme Çubuğu (`drawDotStepper`)**:
  - Çok adımlı/maddeli videolarda aktif bölümü ve ilerlemeyi gösteren sade dairesel numara/nokta göstergesi.
- **3D Kabartmalı Kapsül Rozetler, Ok İşaretleri & Çıkartma Kartları**:
  - `draw3DPillBadge`: Gölgeli/ekstrüde 3D kapsül etiketler (`KOKU`, `SES TONU`, `DURUŞ`, `RUTİN`, uyarı ve kategori başlıkları).
  - `drawPointerCallout`: Doğrudan karakter veya obje üzerindeki doğru anatomik noktaya bağlanan ok/nokta çağrı çizgileri.
  - `drawStickerCard` & `drawOverviewGrid`: Kalın konturlu çıkartma bilgi kartları ve `2×2` özet ızgara kartları (ör. *köpek burun sensörü*, *L-şekilli kulak kanalı diyagramı*, *seçimli yorum CTA*).
  - `drawScentWaves` & `drawDoctorPhonePop`: Koku algılama dalgaları ve veteriner arama/uyarı telefon açılır balonu.
- **Karakter & Rig Bütünlüğü**: 1:5.2 doğal oranlı cel-shaded 5 parmaklı insan rigleri (**Emre**, **Elif**, veteriner hekim **Dr. Can** — gerektiğinde `vetGender: 'female'` kadın hekim opsiyonuyla) ile **Mırmır** ve **Pati**; sırnaşma (`rubStretch`), kıvrılıp uyuma (`curledSleep`), çene düşünme (`thinkingChin`), işaret anlatımı (`pointPanel`), pano tutma (`holdClipboard`), telefon/fotoğraf, başparmak (`thumbsUp`), el sallama (`waveHello`) ve bağlı IK okşama (`petting`) animasyonlarıyla kullanılır.

---

## 2. Resmi Sahne Dekor Kütüphanesi (`RoomPropType`)

Çizgili oda düzeniyle uyumlu olarak konuya göre sahneye eklenebilir:
1. `deskKeyboard` — Klavyeli çalışma masası, ısı çizgili laptop ekranı ve kupa.
2. `cardboardBox` — Ön ve arka katmanlı karton kutu (kedi kutunun *içinde* oturur).
3. `scratchPost` — Sisal ipli tırmalama tahtası ve sallanan ponpon top.
4. `ajarDoor` — Sol duvarda koridor ışığı sızan aralık ahşap kapı.
5. `winterCatHouse` — Kalp amblemli, yalıtımlı kışlık kedi evi.
6. `carrierBag` — Kapaklı, ızgara kapılı ve hava kanallı kedi taşıma çantası.
7. `litterBox` — Tozutmayan kum dokulu yüksek kenarlı kum kabı ve küreği.
8. `foodWaterBowls` — Aralıklı konumlandırılmış mama kabı + damla ikonlu su kabı.
9. `featherWand` — Sallanan 3 tüylü olta oyuncağı.
10. `adoptionPrepSet` — Sol kum kabı + sağ taşıma çantası ikili başlangıç seti.

---

## 3. 1:1 Ses Senkronu & Evrensel MP4 Mastering Standardı (v4.0)

- **1:1 Seslendirme Senkronizasyonu**:
  - `ffprobe` ile tam MP3 süresi ölçülür; `ffmpeg silencedetect` ile cümle arası duraksama orta noktaları çıkarılır.
  - Cümle sayısı ile birebir eşleşen `silenceMidpoints` sınırları (`sentences.length - 1`) `alignSentencesToTimeline` içinde doğrudan 1-to-1 sahne ve kelime sınırı olarak uygulanır.
  - Proje nesnesinde tanımlı `voiceoverUrl` (veya Stüdyo'dan yüklenen MP3) hem tarayıcı önizlemesinde hem CLI/API MP4 üretiminde `1.0x` hızında otomatik mikslenir (`asplit=2` sidechain ducking + iki geçişli EBU R128 `-15.0 LUFS / -1.5 dBTP`).
- **Evrensel Oynatılabilir MP4 Kodlama Standardı**:
  - `1080×1920 @ 30fps`, `setsar=1:1`, `libx264` (`-profile:v main -level 4.1 -pix_fmt yuv420p -bf 0 -g 30 -b:v 5600k -maxrate 6500k -bufsize 13000k`), `aac 192k 48kHz stereo`, `+faststart`.
  - Tarayıcıdan doğrudan indirilebilir `Blob` doğrulamalı MP4 indirme akışı (`/api/download-mp4` + `fetch -> Blob`).

---

## 4. Kalıcı Üretim & Teslimat Kuralları (Kullanıcı Onaylı)

1. **Seslendirme Metni Kalite Kontrol Kuralı (Zorunlu)**:
   - Her yeni seslendirme metni yazıldıktan hemen sonra cümle cümle ve kelime kelime kontrol edilir; anlamsız kelimeler, çeviri kokan kalıplar, devrik/yapay cümleler ve tekrarlar düzeltilip kullanıcıya yalnızca doğal Türkçe **son hali** sunulur.
2. **Aktif Video Standardı**:
   - Tüm yeni `9:16` üretimler **v4.0 Referans Şablon** (`renderReferenceProductionFrame`) üzerinden yapılır (`1080×1920`, `30 FPS`, dokunulmamış `1.0x` ElevenLabs sesi, `-15.0 LUFS / -1.5 dBTP`, üst 2 kelimelik karaoke altyazı).
   - `16:9` yatay format yalnızca kullanıcı açıkça isterse `renderWidescreenVetNotFrame` ile üretilir.
3. **Görsel & İndirilebilir Çıktı Doğrulaması**:
   - Üretilen her MP4 sonrası 12 karelik contact sheet (`*-contact-sheet.png`) gözle kontrol edilir ve Stüdyo üzerinden doğrudan indirilebilir `1080×1920` MP4 çıktısı sunulur.
4. **YouTube Shorts Metadata Kuralı (Zorunlu)**:
   - Her video teslimatının sonunda kopyala-yapıştır hazır **YouTube Başlık (ve alternatifler), Açıklama, Hashtag'ler ve Sabit Yorum** mutlaka yazılır.
5. **Seslendirme Öncelikli Üretim Akışı (Zorunlu)**:
   - Yeni video başlığı geldiğinde önce **tam seslendirme metni (VO)** hazırlanıp kullanıcıya sunulur; kullanıcı seslendirme dosyasını iletmeden video üretimine (MP4 render) geçilmez.
6. **Sahne Karakter Tutarlılığı Kuralı (Zorunlu)**:
   - Video başlangıcında seçilen sahip karakteri (Emre veya Elif) tüm açılış ve orta sahnelerde aynı kalır; veteriner hekim (**Dr. Can**, veya proje özelinde `vetGender: 'female'` kadın hekim varyantı) yalnızca **son sahne/klinik kapanışında** yer alır.

---

## 5. Anlatım Biçimi v4.1

> **Gerekçe (Kanal Verisi):** Aralık 2026 verisinde izleyicilerin **%44,6**'sı kaydırıyor. **≤30 sn** videolarda ortalama izlenme **%56**, **31–40 sn** videolarda **%47**. Videolar ilk **3 günde** bitiyor. Yorum oranı **%0,011**.

### 5.1 Anlatım ve Kurgu Kuralları
- **a) Süre:** Yeni hedef **24–30 sn** (mevcut 20–35 sn aralığı geçerlidir; üstü yalnızca çok adımlı liste/rehber içindir). Süre tahmini için **2,2 kelime/sn** kullanılır (24–30 sn = yaklaşık **53–66 kelime**).
- **b) Hook:** İlk cümle **en fazla 8 kelime** ve **3 sn** sürer. Konuyu ve somut bir vaadi (sayı, "gerçek neden", "bunu yapmayın") içerir. Yasak ifadeler: `"çoğu kişi yanılıyor"`, `"şok edici"`, `"hayat kurtaran"`, `"kesinlikle"`, `"%100"`.
- **c) Gövde:** Tek soru = tek mekanizma. En fazla **3 numaralı bölüm**, her bölümde **1–2 kısa cümle** (en fazla **14 kelime**), doğal Türkçe. Bölümler **nokta-sayı ilerleme çubuğuyla** gösterilir. Her **4–6 sn**'de sahne, kamera, dekor veya kart değişir (mevcut odalar, dekorlar ve rozetlerle).
- **d) Veteriner Uyarısı:** Sağlık riski olan konularda 1 cümlelik `"ne zaman veterinere gidilir"` bloğu eklenir; mevcut klinik kapanış bandı veya telefon balonu kullanılır. Abartı yapılmaz.
- **e) Senkron:** Her cümle noktayla biter, **cümle sayısı = sahne sayısı** (`silenceMidpoints` senkronu bozulmaz).
- **f) Bilimsel Doğruluk:** Bilimsel doğruluk ve antropomorfizm yasağı aynen geçerlidir. Her yeni iddia **Bilimsel Kaynaklar** sekmesine `"doğrulanacak"` olarak girilir.

### 5.2 Kapanış Çağrısı Kuralları
- Her video başlığı için o başlığa özgü, ayrı bir kapanış çağrısı yazılır (**1–2 cümle**, en fazla **4 sn**). Çağrı videonun asıl konusuna atıf yapar. `"Abone ol"`, `"Beğen"`, `"Yorumlara yaz"` gibi konudan bağımsız genel çağrılar tek başına kullanılmaz.
- **Kapanış Çağrısı Defteri** tutulur (`src/engine/publishPackage.ts` ve **İçerik Yönetimi** sekmesi). İlk çalıştırmada mevcut tüm videoların kapanış cümleleri deftere işlenir. Yeni çağrı:
  1. Defterdeki hiçbir cümleyle birebir aynı olmayacak,
  2. Aynı cümle kalıbı ve aynı eylem fiili **son 5 videoda** kullanılmayacak,
  3. Türü bir önceki videoyla aynı olmayacak.
  Kontrol geçmezse yeniden yazılır.
- **Dönüşümlü Türler:**
  - `seçimli yorum` (mevcut 1/2 kartı, kart başlığı o videoya özgü),
  - `gözlem sorusu` (tek kelimeyle cevaplanabilir),
  - `deneyim paylaşımı`,
  - `seri devamı` (yalnızca gerçekten planlı bir sonraki konu varsa, konuyu adıyla ver),
  - `kişiye özel paylaşım` (`"... olan birine gönder"`).
- Ekran kartı ile seslendirme çağrısı birebir uyumludur. **Emoji yok**, vektör ikon kullanılır.
- Son cümle ilk sahneye döngüyle bağlanır (mevcut `0.25 sn` geçiş korunur).
- **Sabit yorum** kapanış çağrısını **tekrar etmez**; onu tamamlayan, benzersiz ve ayrı bir cümledir.

### 5.3 Yeni Video Akışı (`"yeni video konusu <başlık>"` — MP3 Gelmeden Render Yok)
Sırayla sunulur:
1. **Seslendirme metni:** Numaralı cümleler, kelime sayısı, tahmini süre, kalite kontrolden geçmiş son hali.
2. **Kapanış çağrısı:** Türü, metni, defter kontrol sonucu.
3. **Sahne planı:** Saniye aralığı, sahne, karakter, dekor, ekrandaki kart.
4. **Bilimsel Kaynaklar** sekmesine eklenecek doğrulanacak iddialar.
5. **Yayın Paketi** paneli otomatik dolar.
Ardından MP3 ve `"üret"` komutu beklenir.
