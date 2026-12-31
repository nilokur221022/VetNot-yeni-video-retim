# VET NOT — TAŞINABİLİR VİDEO ÜRETİM SKILL & KURULUM DOSYASI (v3.9)

Bu dosya, **Vet Not** YouTube Shorts video üretim sistemini başka bir Google AI Studio hesabında veya yeni bir projede birebir aynı standartla kurmak ve çalıştırmak için hazırlanmıştır.

---

## 1. Kanal & Video Standardı (Değişmez Çekirdek)

- **Format**: YouTube Shorts `9:16` · `1080 × 1920` · `30 FPS` · Canvas 2D Flat Vector Cartoon
- **Stil & Renk Paleti**:
  - Koyu Çivit Kontur (`ink`): `#0B2F3A` (`4–5 px` tutarlı dış çizgi)
  - Turkuaz (`teal`): `#0F766E` / `#159A8C`
  - Açık Nane (`mint`): `#A7F3D0`
  - Krem Zemin (`cream`): `#FFF8E6`
  - Altın Sarısı Vurgu (`gold`): `#FBBF24` / `#FACC15`
  - Klinik Uyarı Kırmızısı (`red`): `#EF4444` / `#DC2626`
- **Logo & Sabit Oda Kuralı**:
  - Sol üstte dolgu turkuaz (`#0F766E`) pati + `#0B2F3A` `"VET NOT"` yazısı + yay formunda turkuaz alt çizgi yer alır.
  - Klinik dışı ev sahnelerinde sabit oda düzeni ve sağ tarafta büyük kemerli pencere (`x=700, y=595`, `windowSide: 'right'`) video boyunca aynı konumda kalır (`hasWindowMesh: true` ile kedi güvenlik filesi eklenebilir; `wallTint` ile üst duvara hafif pastel ton geçişi verilebilir).
  - Konuya göre sahneye `RoomPropType` küçük dekorları (`deskKeyboard`, `cardboardBox`, `scratchPost`, `ajarDoor`, `winterCatHouse`, `carrierBag`, `litterBox`, `foodWaterBowls`, `featherWand`, `adoptionPrepSet`) eklenebilir.
- **Sabit Ana Kutu & Hareketli İç Kart Kuralı**:
  - Üst ana bilgi/kanca kartının dış çerçevesi sabit kalır (kayma/solma animasyonu yapılmaz); içerideki alt kutular, `YANLIŞ`/`DOĞRU`/`GERÇEK`/`KALDIR` etiketleri, `VS`/`+`/`→` rozetleri ve kategori kapsülü canlandırılır.
- **Karakter & İkon Bütünlüğü**:
  - İnsana ait el/kol asla havada tek çizilmez; tam vücut rig (`drawAnimatedVetNotHuman`), bağlı IK kol (`nearArmIK`) ve olta oyuncağı için kedide `pawPlay` animasyonu kullanılır.
  - Emoji yerine daima kenarlıklı düz vektör ikonlar (`VetNotVectorIcon`) çizilir.

---

## 2. İçerik Kurgusu, Kart Formatları & Hızlı Altyazı Standardı (v3.9)

- **Tek Soru = Tek Net Mekanizma & Somut Sonuç Dili**:
  - Tek konulu videolarda her sahne tek net mekanizmaya (`singleMechanismFocus`) odaklanır (`20–35 sn`).
  - Kart alt başlıklarında soyut tanım yerine akılda kalan somut sonuç/risk cümleleri kullanılır (*"Korkup kaçabilir!"*, *"Suyu yemekten uzakta içer"*, *"Yoksa koltuğun gider!"*).
- **Liste & Rehber Videolarında İlerleme Slotları (`progressSlot`)**:
  - Üst kart ile pencere arasında (`x=64, y=612`) açılışta boş kesikli slotlar (`N ŞART`), her adımda sırayla tiklenen ilerleme kutuları (`k/N HAZIR`) gösterilir.
- **Resmi Diyagram Kart Formatları**:
  - `YANLIŞ / GERÇEK` kıyas kartı, `25–150 Hz` osiloskop, `Aşırı Uyarılma` eşik barı, `Sosyal Bakım` kartı
  - `ageTableCard` (**Yaş Hesaplama Tablosu**)
  - `pawTest3StepCard` (**3 Adımlı Pati Testi**)
  - `geneticsRatioCard` (**Genetik / Renk Dağılımı Yüzdelik Barı**)
  - `shelterMaterialCard` (**Kedi Evi Doğru / Yanlış Malzeme Kıyas Kartı**)
  - `tabbyForeheadM` (**Alındaki 'M' İşareti / Anatomik Odak Kartı**)
- **Kapanış Formatları**:
  - Sağlık/veteriner sahnelerinde klinik ortam + başlığı özelleştirilebilir kırmızı tıbbi artılı kart (`drawClinicalClosingBand`).
  - Video sonlarında doğrudan izleyiciyi seçime yönlendiren **1 / 2 Seçimli Yorum CTA Kartı** (`drawCtaCommentClosingBand` / `tabbyCommentEnding`).
- **Varsayılan Hızlı Altyazı (`outlined` + 2 Kelime Bloğu)**:
  - `#FFFFFF` metin, konuşulan kelimede `#FACC15` altın sarısı (`1.08x`) karaoke vurgusu, `#14181F` `18 px` yuvarlak dış kontur (`10–26 px` ayarlanabilir), kelimeler arası **`36 px`** boşluk; varsayılan kelime bloğu **`maxWordsPerPage = 2`** (tek kısa satırda maksimum 2 kelimelik hızlı akış).

---

## 3. Ses, Senkron & Evrensel İndirilebilir MP4 Standardı

- **Ses Hızı**: Yüklenen ElevenLabs MP3 dosyası **KESİNLİKLE `1.0x` orijinal hızında** korunur.
- **1:1 Zamanlama Ölçümü**: `ffprobe` ile tam süre, `ffmpeg silencedetect` ile cümle arası boşluklar ölçülür; `silenceMidpoints.length === sentences.length - 1` olduğunda her sahne ve cümle sesle birebir eşleşir.
- **Miks, Mastering & Evrensel İndirme**:
  - `asplit=2` sidechain ducking ile fon müziği + Foley seslendirme altına yerleştirilir; iki geçişli EBU R128 ile **`-15.0 LUFS` / `≤ -1.5 dBTP`** seviyesine sabitlenir.
  - MP4 kodlama: `1080×1920 @ 30fps`, `setsar=1:1`, `libx264` (`-profile:v main -level 4.1 -pix_fmt yuv420p -bf 0 -g 30 -b:v 5600k -maxrate 6500k -bufsize 13000k`), `aac 192k 48kHz stereo`, `+faststart`.
  - Üretilen MP4 dosyaları Stüdyo içinden doğrulanmış `Blob` akışıyla doğrudan indirilir (`Hazır MP4'ü İndir` / `MP4 İndir`).

---

## 4. Zorunlu Üretim & Kalite Kontrol Kuralları

1. **Seslendirme Metni Kalite Kontrolü**: Metin cümle cümle ve kelime kelime okunup doğal Türkçe ve bilimsel doğruluk açısından temizlendikten sonra paylaşılır.
2. **Bilimsel Doğruluk & Antropomorfizm Yasağı**: Abartılı kesinlik (`%100`, `kesinlikle`) veya gerçek dışı insani niyet yüklemeleri (`intikam`, `inat`, `özür diliyor`) kullanılmaz.
3. **Görsel Doğrulama Zorunluluğu**: Her MP4 üretiminden sonra 12 karelik contact sheet (`*-contact-sheet.png`) gözle kontrol edilir.
4. **Zorunlu YouTube Shorts Metadata**: Her video teslimatının sonunda kopyala-yapıştır hazır **Ana Başlık, Alternatif Başlıklar, Açıklama, Hashtag'ler ve Sabit Yorum** yazılır.

---

## 5. Anlatım Biçimi v4.1 (Kısa Özet)

- **Gerekçe (Aralık 2026):** %44,6 kaydırma, ≤30 sn videolar %56 ort. izlenme (31–40 sn %47), ilk 3 gün ömrü, %0,011 yorum oranı.
- **Süre:** Hedef **24–30 sn** (~53–66 kelime, **2,2 kelime/sn**). İlk cümle (hook) **≤8 kelime / ≤3 sn**; somut vaat içerir. Yasak: `"çoğu kişi yanılıyor"`, `"şok edici"`, `"hayat kurtaran"`, `"kesinlikle"`, `"%100"`.
- **Gövde:** Tek soru = tek mekanizma, en fazla **3 numaralı bölüm** (1–2 kısa cümle, ≤14 kelime), 4–6 sn'de sahne/dekor/kart değişimi, her cümle noktayla biter (`cümle sayısı = sahne sayısı`), riskli konularda 1 cümle veteriner uyarısı.
- **Kapanış & Defter:** Her videoya özgü 1–2 cümle (≤4 sn) kapanış çağrısı; konudan bağımsız tek başına `"Abone ol / Beğen / Yorumlara yaz"` yasak. Defter kontrolü: (1) birebir tekrar yok, (2) aynı kalıp ve fiil son 5 videoda yok, (3) tür bir öncekiyle aynı değil. Emoji yok, vektör ikon. Sabit yorum kapanış çağrısını tekrar etmez.
- **Yeni Video Akışı:** `"yeni video konusu <başlık>"` → (1) Numaralı seslendirme + kelime/süre, (2) Kapanış + defter kontrolü, (3) Sahne planı, (4) Doğrulanacak iddialar, (5) Yayın Paketi otomatik dolumu. MP3 gelmeden render yapılmaz.
