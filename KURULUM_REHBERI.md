# Vet Not Video Stüdyosu — Başka Kullanıcı / Hesap Kurulum Rehberi

Bu rehber, mevcut **Vet Not** video motorunu ve tüm üretim standartlarını **başka bir Google AI Studio hesabına** veya **yerel bilgisayarınıza** adım adım kurmanız için hazırlanmıştır.

---

## Yöntem 1: Mevcut Stüdyoyu Birebir Başka Google AI Studio Hesabına Taşıma (Önerilen)

1. **Mevcut Hesaptan Projeyi Dışa Aktarın**
   - Sağ üst menüden **GitHub'a Aktar (Push to GitHub)** veya **Download App (ZIP indir)** seçeneğini kullanın.
2. **Yeni Google AI Studio Hesabında Açın**
   - **Import from GitHub** ile aktardığınız repoyu seçin (veya indirdiğiniz ZIP içeriğini yükleyin).
3. **Yeni Hesapta Kurulum & Yetkiyi Tanıtın**
   - Yeni sohbette şu tek cümleyi yazmanız yeterlidir:
     > `VET_NOT_FORMAT.md ve VET_NOT_KURULUM_SKILL.md dosyalarını oku, kuralları aktif et.`
   - Ardından ilk video konusunu başlatın:
     > `yeni video konusu ...`

---

## Yöntem 2: Bilgisayarda veya Yeni Sunucuda Kurulum

1. **Gerekli Sistem Araçları**: Node.js 18+, `ffmpeg` ve `ffprobe`.
2. **Stüdyoyu Başlatın**: `npm run dev` → `http://localhost:3000`.
3. **Tek Dosya Offline HTML Çıktısı**: `npm run build:html -- --id=catZoomies`
4. **Başsız MP4 Üretimi**: `npx tsx scripts/render-vetnot-video.ts --id=catZoomies`

---

## Her Yeni Video İçin Günlük Kullanım Akışı (3 Adım)

1. **`yeni video konusu <Konu Başlığı>`** yazın → Kalite kontrolünden geçmiş son seslendirme metni + sahne planı + YouTube metadata gelir.
2. Metni ElevenLabs'te (**Zuhal - Turkish Narrator**) seslendirip MP3 dosyasını yükleyin ve **`üret`** yazın.
3. Sistem MP3'ü `1.0x` hızında koruyarak sahneleri senkronlar, kutusuz kalın konturlu altyazıyı işler, `-15.0 LUFS` mastering ile `public/*.mp4` dosyasını ve YouTube metadata bilgilerini teslim eder.
4. Video panelinin en altındaki **Yayın Paketi**'nden başlık, açıklama, etiket ve sabit yorumu kopyala.
