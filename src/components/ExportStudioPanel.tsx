import React, { useState } from 'react';
import { Download, FileAudio, Film, Globe, Loader2 } from 'lucide-react';
import { VetNotAudioMixOptions } from '../engine/audioSynthesis.ts';
import { getCanvasDimensions } from '../engine/brandPalette.ts';
import { VetNotProject } from '../engine/projectCatalog.ts';
import { SubtitleSettings } from '../engine/subtitleEngine.ts';
import { downloadMp4WithChunking } from '../utils/chunkedDownload.ts';

interface ExportStudioPanelProps {
  project: VetNotProject;
  subtitleSettings: SubtitleSettings;
  narrationPath: string | null;
  narrationUrl: string | null;
  audioMix: VetNotAudioMixOptions;
  onAudioAnalyzed: (data: {
    durationSec: number;
    silenceMidpoints: number[];
    savedPath: string;
    audioUrl: string;
    fileName: string;
  }) => void;
}

interface RenderResponse {
  mp4Url: string;
  downloadUrl?: string;
  contactSheetUrl: string;
  durationSec: number;
  frameCount: number;
  measuredLufs: string;
}

export const ExportStudioPanel: React.FC<ExportStudioPanelProps> = ({
  project,
  subtitleSettings,
  narrationPath,
  narrationUrl,
  audioMix,
  onAudioAnalyzed,
}) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renderResult, setRenderResult] = useState<RenderResponse | null>(null);
  const dims = getCanvasDimensions(project.aspectRatio);
  const isWide = project.aspectRatio === '16:9';

  const handleUploadMp3 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setAnalyzing(true);
    try {
      const reader = new FileReader();
      const base64: string = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Dosya okunamadı.'));
        reader.readAsDataURL(file);
      });

      const resp = await fetch('/api/analyze-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, base64 }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Ses analizi başarısız.');

      onAudioAnalyzed({
        durationSec: json.durationSec,
        silenceMidpoints: json.silenceMidpoints ?? [],
        savedPath: json.savedPath,
        audioUrl: json.audioUrl,
        fileName: file.name,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ses dosyası yüklenemedi.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRenderMp4 = async () => {
    setError(null);
    setRendering(true);
    try {
      const resp = await fetch('/api/render-mp4', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project,
          subtitleSettings,
          narrationPath,
          audioMix,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'MP4 üretimi başarısız.');
      setRenderResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MP4 üretimi sırasında hata oluştu.');
    } finally {
      setRendering(false);
    }
  };

  const handleDownloadRenderedMp4 = async () => {
    if (!renderResult) return;
    setError(null);
    setDownloadPct(0);
    try {
      const dlUrl = renderResult.downloadUrl ?? renderResult.mp4Url;
      await downloadMp4WithChunking(dlUrl, `${project.id}.mp4`, (pct) => {
        setDownloadPct(pct);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MP4 indirilemedi.');
    } finally {
      setDownloadPct(null);
    }
  };

  const handleExportOfflineHtml = async () => {
    setError(null);
    setExportingHtml(true);
    try {
      const resp = await fetch('/api/export-html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project, subtitleSettings }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'HTML üretimi başarısız.');

      const blob = new Blob([json.html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = json.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'HTML dışa aktarılamadı.');
    } finally {
      setExportingHtml(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Step 1: ElevenLabs MP3 upload & silence detection */}
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                ElevenLabs Seslendirme Yükle & Senkronla
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Orijinal MP3 hızı (1.0x) korunur · ffprobe + silencedetect (-34dB) ile sahneler hizalanır
              </p>
            </div>
            <FileAudio className="w-5 h-5 text-emerald-400 shrink-0" />
          </div>

          <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-[#26354F] rounded-xl text-xs font-semibold text-slate-200 hover:border-sky-400 hover:bg-sky-500/5 cursor-pointer transition-colors">
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                ffprobe & Sessizlik Analizi Yapılıyor...
              </>
            ) : (
              <>
                <FileAudio className="w-4 h-4 text-emerald-400" />
                MP3 / WAV Seslendirme Dosyası Seç
              </>
            )}
            <input
              type="file"
              accept="audio/*"
              onChange={handleUploadMp3}
              className="hidden"
              disabled={analyzing}
            />
          </label>

          <div className="text-xs text-slate-400 space-y-1 tabular-nums">
            <div>
              Aktif süre: <span className="font-semibold text-slate-100">{project.durationSec.toFixed(2)} sn</span>
              {' · '}
              Cümle boşluğu:{' '}
              <span className="font-semibold text-slate-100">
                {project.silenceMidpoints?.length ?? 0} nokta
              </span>
            </div>
            {narrationUrl && (
              <audio controls src={narrationUrl} className="w-full mt-2 h-9" />
            )}
          </div>
        </section>

        {/* Step 2: Render MP4 + Standalone HTML */}
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-100">
              MP4 & Contact Sheet Üretimi
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {dims.width}×{dims.height} @ 30 FPS · H.264 + AAC 192k · İki geçişli EBU R128 (-15.0 LUFS / -1.5 dBTP)
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleRenderMp4}
              disabled={rendering}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-emerald-500 text-slate-950 rounded-xl hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {rendering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
              {rendering ? 'MP4 İşleniyor (Skia + ffmpeg)...' : 'MP4 & Contact Sheet Üret'}
            </button>

            <button
              type="button"
              onClick={handleExportOfflineHtml}
              disabled={exportingHtml}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-sky-700/60 bg-sky-950/50 text-sky-200 rounded-xl hover:bg-sky-900/50 disabled:opacity-60 transition-colors"
            >
              {exportingHtml ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
              Offline HTML İndir
            </button>
          </div>

          {error && (
            <div className="text-xs text-red-200 bg-red-950/50 border border-red-800/60 rounded-xl p-3">
              {error}
            </div>
          )}
        </section>
      </div>

      {/* Render Output */}
      {renderResult && (
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 tabular-nums">
            <span>
              {renderResult.frameCount} kare · {renderResult.durationSec.toFixed(2)} sn · Ses: {renderResult.measuredLufs}
            </span>
            <button
              type="button"
              disabled={downloadPct !== null}
              onClick={handleDownloadRenderedMp4}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 disabled:opacity-70 cursor-pointer"
            >
              {downloadPct !== null ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {downloadPct !== null ? `İndiriliyor... %${downloadPct}` : 'MP4 İndir'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <video
              controls
              src={renderResult.mp4Url}
              className={`w-full ${isWide ? 'aspect-video' : 'aspect-[9/16]'} rounded-xl border border-[#1E293B] bg-black`}
            />
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                12 Karelik Skia Contact Sheet
              </div>
              <a href={renderResult.contactSheetUrl} target="_blank" rel="noreferrer">
                <img
                  src={renderResult.contactSheetUrl}
                  alt="12 Karelik Vet Not Görsel Kontrol Sayfası"
                  className="w-full rounded-xl border border-[#1E293B]"
                />
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
