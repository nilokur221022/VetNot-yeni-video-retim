/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCode2,
  Film,
  ImageDown,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CharacterStudioPanel } from './components/CharacterStudioPanel.tsx';
import { ContentManagementPanel } from './components/ContentManagementPanel.tsx';
import { ExportStudioPanel } from './components/ExportStudioPanel.tsx';
import { PublishPackagePanel } from './components/PublishPackagePanel.tsx';
import {
  VetNotAudioMixOptions,
  encodeStereoWav,
  synthesizeVetNotBedStereo,
} from './engine/audioSynthesis.ts';
import { CANVAS_FPS, getCanvasDimensions } from './engine/brandPalette.ts';
import { evaluateEditorialScript } from './engine/contentIntelligenceEngine.ts';
import { INITIAL_VETNOT_PROJECTS, VetNotProject } from './engine/projectCatalog.ts';
import { buildMasterTimeline, renderVetNotFrame } from './engine/sceneRenderer.ts';
import { renderVetNotThumbnail } from './engine/thumbnailRenderer.ts';
import {
  DEFAULT_SUBTITLE_SETTINGS,
  SubtitleAnimation,
  SubtitleAppearance,
  SubtitleCaseMode,
  SubtitleFontKind,
  SubtitlePosition,
  SubtitleSettings,
} from './engine/subtitleEngine.ts';
import { downloadMp4WithChunking } from './utils/chunkedDownload.ts';

type StudioTab = 'timeline' | 'audioVisual' | 'sources' | 'content' | 'characters';

const VET_NOT_PALETTE_SWATCHES = [
  { hex: '#0B2F3A', role: 'Ana Metin & Çizgiler' },
  { hex: '#0F766E', role: 'Ana Renk (Objeler, Kıyafet)' },
  { hex: '#A7F3D0', role: 'Vurgu Alanları' },
  { hex: '#FFF8E6', role: 'Arka Plan' },
  { hex: '#FBBF24', role: 'Önemli Bilgi Vurgusu' },
  { hex: '#EF4444', role: 'Uyarı (Tehlike)' },
  { hex: '#93C5FD', role: 'İkincil Alan (Kum Kabı, Detay)' },
  { hex: '#64748B', role: 'Gölge ve Denge' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('audioVisual');
  const [projects, setProjects] = useState<VetNotProject[]>(INITIAL_VETNOT_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>('catMilkLactose');
  const [subtitleSettings, setSubtitleSettings] = useState<SubtitleSettings>(
    DEFAULT_SUBTITLE_SETTINGS
  );

  // Audio mix & viewport guide controls matching screenshot
  const [narrationVolumePct, setNarrationVolumePct] = useState<number>(100);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [musicVolumePct, setMusicVolumePct] = useState<number>(75);
  const [foleyEnabled, setFoleyEnabled] = useState<boolean>(true);
  const [foleyVolumePct, setFoleyVolumePct] = useState<number>(85);
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  // Header action states
  const [busyAction, setBusyAction] = useState<
    null | 'audio' | 'draft720' | 'mp4' | 'html'
  >(null);
  const [actionBanner, setActionBanner] = useState<{
    type: 'info' | 'error';
    text: string;
    downloadUrl?: string;
    downloadName?: string;
    warnings?: string[];
    integrityScore?: number;
  } | null>(null);

  // Uploaded ElevenLabs narration per project
  const [audioMap, setAudioMap] = useState<
    Record<string, { savedPath: string; audioUrl: string; fileName: string }>
  >({});
  const [readyMp4, setReadyMp4] = useState<{
    fileName: string;
    sizeMb: number;
    downloadUrl: string;
  } | null>(null);
  const [downloadingReadyPct, setDownloadingReadyPct] = useState<number | null>(null);
  const [showRefSampleModal, setShowRefSampleModal] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bedAudioRef = useRef<HTMLAudioElement | null>(null);
  const narrationAudioRef = useRef<HTMLAudioElement | null>(null);
  const headerAudioInputRef = useRef<HTMLInputElement | null>(null);
  const currentTimeRef = useRef(0);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const canvasDims = useMemo(
    () => getCanvasDimensions(activeProject.aspectRatio),
    [activeProject.aspectRatio]
  );
  const isWidescreen = activeProject.aspectRatio === '16:9';

  const timeline = useMemo(
    () => buildMasterTimeline(activeProject),
    [activeProject]
  );

  const activeAudioInfo =
    audioMap[activeProject.id] ??
    (activeProject.voiceoverUrl
      ? {
          savedPath: activeProject.voiceoverUrl,
          audioUrl: activeProject.voiceoverUrl,
          fileName: activeProject.voiceoverFileName ?? 'narration.mp3',
        }
      : null);

  const audioMix: VetNotAudioMixOptions = useMemo(
    () => ({
      narrationVolume: narrationVolumePct / 100,
      musicEnabled,
      musicVolume: musicVolumePct / 100,
      foleyEnabled,
      foleyVolume: foleyVolumePct / 100,
    }),
    [narrationVolumePct, musicEnabled, musicVolumePct, foleyEnabled, foleyVolumePct]
  );

  const activeSceneIndex = useMemo(() => {
    const idx = timeline.scenes.findIndex(
      (s) => currentTime >= s.start && currentTime <= s.end
    );
    return idx >= 0 ? idx : Math.max(0, timeline.scenes.length - 1);
  }, [timeline.scenes, currentTime]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/ready-mp4?title=${encodeURIComponent(activeProject.title || activeProject.id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.ready && data.downloadUrl) {
          setReadyMp4({
            fileName: data.fileName,
            sizeMb: data.sizeMb,
            downloadUrl: data.downloadUrl,
          });
        } else {
          setReadyMp4(null);
        }
      })
      .catch(() => {
        if (!cancelled) setReadyMp4(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeProject.id, activeProject.title]);

  const activeSceneSegment = timeline.scenes[activeSceneIndex];

  // Rebuild procedural stereo music + Foley bed when project, mood, or mix changes
  useEffect(() => {
    const { left, right } = synthesizeVetNotBedStereo(
      timeline,
      activeProject.mood,
      44100,
      Boolean(activeAudioInfo),
      audioMix
    );
    const wavBytes = encodeStereoWav(left, right, 44100);
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);

    const el = new Audio(url);
    el.muted = isMuted;
    el.currentTime = currentTimeRef.current;
    bedAudioRef.current = el;

    return () => {
      el.pause();
      URL.revokeObjectURL(url);
      if (bedAudioRef.current === el) bedAudioRef.current = null;
    };
  }, [timeline, activeProject.mood, activeAudioInfo, audioMix]);

  // Sync mute & narration volume
  useEffect(() => {
    if (bedAudioRef.current) bedAudioRef.current.muted = isMuted;
    if (narrationAudioRef.current) {
      narrationAudioRef.current.muted = isMuted;
      narrationAudioRef.current.volume = Math.max(0, Math.min(1, narrationVolumePct / 100));
    }
  }, [isMuted, narrationVolumePct]);

  // Attach uploaded narration audio at exact 1.0x speed
  useEffect(() => {
    if (!activeAudioInfo?.audioUrl) {
      narrationAudioRef.current = null;
      return;
    }
    const el = new Audio(activeAudioInfo.audioUrl);
    el.playbackRate = 1.0;
    el.muted = isMuted;
    el.volume = Math.max(0, Math.min(1, narrationVolumePct / 100));
    narrationAudioRef.current = el;
    return () => {
      el.pause();
      if (narrationAudioRef.current === el) narrationAudioRef.current = null;
    };
  }, [activeAudioInfo?.audioUrl]);

  // Render live canvas frame whenever scrubbed, settings change, or safe-zone toggled
  useEffect(() => {
    currentTimeRef.current = currentTime;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderVetNotFrame(ctx, activeProject, timeline, currentTime, subtitleSettings, {
      showSafeZone,
    });
  }, [activeProject, timeline, currentTime, subtitleSettings, showSafeZone, activeTab]);

  // Re-render once custom Google Fonts finish loading
  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (!active) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          renderVetNotFrame(ctx, activeProject, timeline, currentTimeRef.current, subtitleSettings, {
            showSafeZone,
          });
        }
      });
    }
    return () => {
      active = false;
    };
  }, [activeProject, timeline, subtitleSettings, showSafeZone]);

  // Playback RAF loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = 0;

    const tick = (now: number) => {
      const dt = lastTs ? (now - lastTs) / 1000 : 0;
      lastTs = now;
      const next = currentTimeRef.current + dt;
      if (next >= timeline.durationSec) {
        setIsPlaying(false);
        setCurrentTime(0);
        currentTimeRef.current = 0;
        bedAudioRef.current?.pause();
        narrationAudioRef.current?.pause();
        return;
      }
      currentTimeRef.current = next;
      setCurrentTime(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, timeline.durationSec]);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      bedAudioRef.current?.pause();
      narrationAudioRef.current?.pause();
    } else {
      if (bedAudioRef.current) {
        bedAudioRef.current.currentTime = currentTime;
        bedAudioRef.current.play().catch(() => {});
      }
      if (narrationAudioRef.current) {
        narrationAudioRef.current.currentTime = currentTime;
        narrationAudioRef.current.playbackRate = 1.0;
        narrationAudioRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
    }
  };

  const handleSeek = (t: number) => {
    const clamped = Math.max(0, Math.min(timeline.durationSec, t));
    setCurrentTime(clamped);
    currentTimeRef.current = clamped;
    if (bedAudioRef.current) bedAudioRef.current.currentTime = clamped;
    if (narrationAudioRef.current) narrationAudioRef.current.currentTime = clamped;
  };

  const handleProjectUpdate = (updated: VetNotProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleCreateNewProject = () => {
    const id = `custom-${Date.now().toString(36)}`;
    const newProj: VetNotProject = {
      ...INITIAL_VETNOT_PROJECTS[0],
      id,
      aspectRatio: '9:16',
      title: 'Yeni Kedi / Köpek Sağlığı Konusu',
      voiceoverStatus: 'AWAITING_VOICEOVER',
      voiceoverFileName: undefined,
      hasVerifiedSource: false,
      scientificSource: 'Kaynak doğrulanmayı bekliyor',
      durationSec: 36,
      silenceMidpoints: undefined,
      script:
        'Evcil dostunuzun günlük davranışları sağlığı hakkında önemli ipuçları verir. Bu davranışı dikkatle gözlemlemek erken farkındalık sağlar. Belirtiler sürerse veteriner hekiminize danışın.',
    };
    setProjects((prev) => [...prev, newProj]);
    setActiveProjectId(id);
    setIsPlaying(false);
    handleSeek(0);
    setActiveTab('content');
  };

  const handleAudioAnalyzed = (data: {
    durationSec: number;
    silenceMidpoints: number[];
    savedPath: string;
    audioUrl: string;
    fileName: string;
  }) => {
    setAudioMap((prev) => ({
      ...prev,
      [activeProject.id]: {
        savedPath: data.savedPath,
        audioUrl: data.audioUrl,
        fileName: data.fileName,
      },
    }));
    handleProjectUpdate({
      ...activeProject,
      durationSec: data.durationSec,
      silenceMidpoints: data.silenceMidpoints,
      voiceoverStatus: 'READY_LOCAL_MP3',
      voiceoverFileName: data.fileName,
    });
  };

  // Header action: Upload MP3/WAV
  const handleHeaderAudioChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAction('audio');
    setActionBanner(null);
    try {
      const reader = new FileReader();
      const base64: string = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Ses dosyası okunamadı.'));
        reader.readAsDataURL(file);
      });
      const resp = await fetch('/api/analyze-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, base64 }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Ses analizi başarısız.');
      handleAudioAnalyzed({
        durationSec: json.durationSec,
        silenceMidpoints: json.silenceMidpoints ?? [],
        savedPath: json.savedPath,
        audioUrl: json.audioUrl,
        fileName: file.name,
      });
      setActionBanner({
        type: 'info',
        text: `Ses yüklendi ve senkronlandı: ${file.name} (${Number(json.durationSec).toFixed(2)} sn)`,
      });
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ses dosyası yüklenemedi.',
      });
    } finally {
      setBusyAction(null);
      e.target.value = '';
    }
  };

  const downloadMp4Blob = async (url: string, fileName: string) => {
    setActionBanner(null);
    setDownloadingReadyPct(0);
    try {
      await downloadMp4WithChunking(url, fileName, (pct) => {
        setDownloadingReadyPct(pct);
      });
    } finally {
      setDownloadingReadyPct(null);
    }
  };

  // Header action: Render MP4 (1080 or 720p Taslak)
  const triggerMp4Export = async (draft720p: boolean) => {
    setBusyAction(draft720p ? 'draft720' : 'mp4');
    setActionBanner(null);
    try {
      const resp = await fetch('/api/render-mp4', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: activeProject,
          subtitleSettings,
          narrationPath: activeAudioInfo?.savedPath ?? null,
          draft720p,
          audioMix,
        }),
      });
      const json = await resp.json().catch(() => ({} as Record<string, unknown>));
      const formatIssueList = (raw: unknown): string[] => {
        if (!Array.isArray(raw)) return [];
        return raw
          .map((item) => {
            if (typeof item === 'string') return item.trim();
            if (item && typeof item === 'object') {
              const obj = item as { code?: string; sceneId?: string; message?: string };
              const msg = typeof obj.message === 'string' ? obj.message.trim() : '';
              if (!msg) return '';
              const prefix =
                obj.code || obj.sceneId
                  ? `[${[obj.code, obj.sceneId].filter(Boolean).join(':')}] `
                  : '';
              return `${prefix}${msg}`;
            }
            return '';
          })
          .filter(Boolean);
      };

      const rawScore = (json as { integrity?: { score?: unknown } })?.integrity?.score;
      const integrityScore = typeof rawScore === 'number' && Number.isFinite(rawScore) ? rawScore : undefined;
      const parsedWarnings = formatIssueList((json as { warnings?: unknown })?.warnings);
      const parsedErrors = formatIssueList((json as { errors?: unknown })?.errors);
      const scoreSuffix = integrityScore !== undefined ? ` · Bütünlük ${integrityScore}/100` : '';

      if (!resp.ok) {
        const errMsg =
          typeof (json as { error?: unknown })?.error === 'string' &&
          (json as { error: string }).error.trim()
            ? (json as { error: string }).error.trim()
            : 'MP4 üretimi başarısız.';
        const combinedIssues = [...parsedErrors, ...parsedWarnings];
        setActionBanner({
          type: 'error',
          text: `${errMsg}${scoreSuffix}`,
          warnings: combinedIssues.length > 0 ? combinedIssues : undefined,
          integrityScore,
        });
        return;
      }

      const dlUrl = (json as { downloadUrl?: string; mp4Url?: string }).downloadUrl ?? (json as { mp4Url?: string }).mp4Url;
      const dlName = `${activeProject.id}${draft720p ? '-720p-taslak' : ''}.mp4`;
      await downloadMp4Blob(dlUrl!, dlName);

      if (!draft720p) {
        setReadyMp4({
          fileName: dlName,
          sizeMb: 0,
          downloadUrl: dlUrl!,
        });
      }

      const okJson = json as { frameCount?: number; measuredLufs?: string };
      setActionBanner({
        type: 'info',
        text: `${draft720p ? '720p Taslak' : '1080p MP4'} hazır (${okJson.frameCount} kare · ${okJson.measuredLufs})${scoreSuffix}.`,
        downloadUrl: dlUrl,
        downloadName: dlName,
        warnings: parsedWarnings.length > 0 ? parsedWarnings : undefined,
        integrityScore,
      });
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'MP4 üretimi başarısız.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  // Header action: Export Standalone Offline HTML
  const triggerHtmlExport = async () => {
    setBusyAction('html');
    setActionBanner(null);
    try {
      const resp = await fetch('/api/export-html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: activeProject, subtitleSettings }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'HTML dışa aktarımı başarısız.');

      const blob = new Blob([json.html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = json.fileName;
      a.click();
      URL.revokeObjectURL(url);

      setActionBanner({
        type: 'info',
        text: `Offline HTML indirildi: ${json.fileName}`,
      });
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'HTML dışa aktarımı başarısız.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  // Header action: Export current PNG frame (1920x1080 or 1080x1920)
  const triggerPngFrameExport = () => {
    const offscreen = document.createElement('canvas');
    offscreen.width = canvasDims.width;
    offscreen.height = canvasDims.height;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    renderVetNotThumbnail(ctx, activeProject, {
      fontFamily: subtitleSettings.fontFamily,
    });
    const url = offscreen.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.id}-thumbnail.png`;
    a.click();
    setActionBanner({
      type: 'info',
      text: `Video kapağı / thumbnail (${canvasDims.width}×${canvasDims.height}) dışa aktarıldı.`,
    });
  };

  const navItems: Array<{ id: StudioTab; label: string }> = [
    { id: 'timeline', label: 'Zaman Çizelgesi' },
    { id: 'audioVisual', label: 'Ses ve Görüntü' },
    { id: 'sources', label: 'Bilimsel Kaynaklar' },
    { id: 'content', label: 'İçerik Yönetimi' },
    { id: 'characters', label: 'Karakterler' },
  ];

  const totalFrames = Math.round(timeline.durationSec * CANVAS_FPS);
  const showLeftPlayer =
    activeTab === 'audioVisual' || activeTab === 'timeline' || activeTab === 'sources';

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100 flex flex-col">
      <input
        ref={headerAudioInputRef}
        type="file"
        accept="audio/*"
        onChange={handleHeaderAudioChange}
        className="hidden"
      />

      {/* Top Studio Header Bar (matches screenshot) */}
      <header className="bg-[#0B1324] border-b border-[#1E293B] px-4 lg:px-6 py-3 sticky top-0 z-30">
        <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('audioVisual')}
            className="text-lg font-extrabold tracking-tight text-[#F59E0B] whitespace-nowrap shrink-0"
          >
            Vet Not Stüdyo
          </button>

          <nav className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`text-xs sm:text-sm font-semibold pb-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-sky-400 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right 5 Export / Audio Buttons */}
          <div className="flex items-center gap-2 overflow-x-auto shrink-0">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => headerAudioInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#111C33] border border-[#26354F] text-slate-200 rounded-lg hover:bg-[#192847] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {busyAction === 'audio' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              Ses Değiştir
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => triggerMp4Export(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#111C33] border border-[#26354F] text-slate-200 rounded-lg hover:bg-[#192847] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {busyAction === 'draft720' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Film className="w-3.5 h-3.5" />
              )}
              720p Taslak
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => triggerMp4Export(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-[#10B981] text-slate-950 rounded-lg hover:bg-[#34D399] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {busyAction === 'mp4' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              MP4 indir
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={triggerHtmlExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0C2D48] border border-sky-700/70 text-sky-200 rounded-lg hover:bg-[#113D61] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {busyAction === 'html' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileCode2 className="w-3.5 h-3.5" />
              )}
              HTML indir
            </button>

            <button
              type="button"
              onClick={triggerPngFrameExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#2A1D0B] border border-amber-700/70 text-amber-300 rounded-lg hover:bg-[#3B290F] transition-colors whitespace-nowrap shrink-0"
            >
              <ImageDown className="w-3.5 h-3.5" />
              PNG Kare
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                bedAudioRef.current?.pause();
                narrationAudioRef.current?.pause();
                setShowRefSampleModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#1B1734] border border-violet-500/60 text-violet-200 rounded-lg hover:bg-[#26204A] transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-300" />
              Karakter Testi (14 sn)
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-[1520px] w-full mx-auto px-4 lg:px-6 py-5 space-y-4">
        {showLeftPlayer ? (
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            {/* Left Sticky Preview Column */}
            <aside
              className={`w-full ${
                isWidescreen ? 'lg:w-[560px]' : 'lg:w-[368px]'
              } shrink-0 lg:sticky lg:top-[76px] bg-[#0D1526] border border-[#1E293B] rounded-2xl p-4 space-y-3`}
            >
              {/* Compact Video Selector Pills (V1, V2, ...) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {projects.map((p, idx) => {
                  const active = p.id === activeProject.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      title={p.title}
                      onClick={() => {
                        setIsPlaying(false);
                        bedAudioRef.current?.pause();
                        narrationAudioRef.current?.pause();
                        setActiveProjectId(p.id);
                        setCurrentTime(0);
                      }}
                      className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        active
                          ? 'bg-teal-400 border-teal-300 text-slate-950 font-bold'
                          : 'bg-[#152036] border-[#24324B] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      V{idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Video Title + Spec Row */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200 truncate">
                  {activeProject.title}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                  {activeProject.aspectRatio ?? '9:16'} · {canvasDims.width}×{canvasDims.height} · 30 fps
                </span>
              </div>

              {/* 16:9 or 9:16 Live Canvas */}
              <div
                className={`w-full ${
                  isWidescreen ? 'aspect-video' : 'aspect-[9/16]'
                } bg-[#FFF8E6] rounded-xl overflow-hidden border border-[#24324B]`}
              >
                <canvas
                  ref={canvasRef}
                  width={canvasDims.width}
                  height={canvasDims.height}
                  className="w-full h-full block"
                />
              </div>

              {/* Timeline Scrubber */}
              <input
                type="range"
                min={0}
                max={timeline.durationSec}
                step={0.03}
                value={currentTime}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="w-full accent-sky-400"
              />

              {/* Transport Controls */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#10B981] text-slate-950 rounded-lg hover:bg-[#34D399] transition-colors whitespace-nowrap"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        Duraklat
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Oynat
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      bedAudioRef.current?.pause();
                      narrationAudioRef.current?.pause();
                      handleSeek(0);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#152036] border border-[#24324B] text-slate-200 rounded-lg hover:bg-[#1D2B46] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Başa Dön
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#152036] border border-[#24324B] text-slate-200 rounded-lg hover:bg-[#1D2B46] transition-colors whitespace-nowrap"
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 text-red-400" />
                        Sessizde
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        Sessiz
                      </>
                    )}
                  </button>
                </div>

                <span className="text-xs text-slate-300 tabular-nums font-mono whitespace-nowrap">
                  {currentTime.toFixed(2).padStart(5, '0')} / {timeline.durationSec.toFixed(2)} sn
                </span>
              </div>
            </aside>

            {/* Right Workspace Column */}
            <div className="flex-1 min-w-0 space-y-5">
              {/* Top Audio / Frame / Scene Summary Card */}
              <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl px-5 py-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-white tabular-nums">
                    {activeProject.voiceoverStatus === 'READY_LOCAL_MP3'
                      ? 'Ses hazır'
                      : 'Taslak önizleme'}{' '}
                    · {timeline.durationSec.toFixed(2)} sn · {totalFrames} kare (30 fps)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {readyMp4 && (
                      <button
                        type="button"
                        disabled={downloadingReadyPct !== null}
                        onClick={() => {
                          downloadMp4Blob(readyMp4.downloadUrl, readyMp4.fileName).catch((err) => {
                            setActionBanner({
                              type: 'error',
                              text: err instanceof Error ? err.message : 'MP4 indirilemedi.',
                            });
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 rounded-lg hover:bg-emerald-500/30 disabled:opacity-70 transition-colors cursor-pointer"
                      >
                        {downloadingReadyPct !== null ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        {downloadingReadyPct !== null
                          ? `İndiriliyor... %${downloadingReadyPct}`
                          : `Hazır MP4 İndir${readyMp4.sizeMb ? ` (${readyMp4.sizeMb} MB)` : ''}`}
                      </button>
                    )}
                    {actionBanner && (
                      <div className="flex flex-col gap-1.5 items-end max-w-xl">
                        <div
                          className={`text-xs px-2.5 py-1 rounded-lg border flex items-center gap-2 ${
                            actionBanner.type === 'error'
                              ? 'bg-red-950/60 border-red-700/60 text-red-200'
                              : 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                          }`}
                        >
                          <span>{actionBanner.text}</span>
                          {actionBanner.downloadUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                downloadMp4Blob(
                                  actionBanner.downloadUrl!,
                                  actionBanner.downloadName ?? 'vet-not.mp4'
                                ).catch((err) => {
                                  setActionBanner({
                                    type: 'error',
                                    text: err instanceof Error ? err.message : 'MP4 indirilemedi.',
                                  });
                                });
                              }}
                              className="underline font-bold text-white cursor-pointer"
                            >
                              İndir
                            </button>
                          )}
                        </div>
                        {actionBanner.warnings && actionBanner.warnings.length > 0 && (
                          <div className="w-full text-xs px-3 py-2 rounded-lg border bg-amber-950/70 border-amber-600/60 text-amber-100">
                            <div className="font-semibold text-amber-300 mb-1">
                              Sahne Bütünlük Uyarıları ({actionBanner.warnings.length})
                            </div>
                            <ul className="list-disc list-inside space-y-0.5 text-amber-100/95">
                              {actionBanner.warnings.slice(0, 4).map((w, idx) => (
                                <li key={`${idx}-${w.slice(0, 16)}`}>{w}</li>
                              ))}
                            </ul>
                            {actionBanner.warnings.length > 4 && (
                              <div className="mt-1 text-[11px] text-amber-300/90">
                                +{actionBanner.warnings.length - 4} daha fazla uyarı
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-xs text-slate-400">
                  Aktif ses:{' '}
                  {activeAudioInfo?.fileName ??
                    activeProject.voiceoverFileName ??
                    'ElevenLabs_Turkce_Sentez.mp3'}{' '}
                  · Sahne {activeSceneIndex + 1}/{timeline.scenes.length} (
                  {activeSceneSegment?.scene.label ?? 'SAHNE'})
                </div>
              </section>

              {/* TAB: Ses ve Görüntü (Default, matches screenshots) */}
              {activeTab === 'audioVisual' && (
                <>
                  {/* Card 1: Ses Tasarımı ve Kadraj Seçenekleri */}
                  <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
                    <div>
                      <h2 className="text-sm font-bold text-white">
                        Ses Tasarımı ve Kadraj Seçenekleri
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Anlatım sesinin önüne geçmemesi için fon müziği yaklaşık 18 dB daha düşük seviyede mikslenir.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {/* Narration Volume */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200">
                            Anlatım Sesi (Orijinal)
                          </span>
                          <span className="tabular-nums font-bold text-emerald-400">
                            {narrationVolumePct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={narrationVolumePct}
                          onChange={(e) => setNarrationVolumePct(Number(e.target.value))}
                          className="w-full accent-emerald-400"
                        />
                      </div>

                      {/* Music Volume */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <label className="inline-flex items-center gap-2 font-semibold text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={musicEnabled}
                              onChange={(e) => setMusicEnabled(e.target.checked)}
                              className="w-4 h-4 accent-sky-400 rounded"
                            />
                            Sakin Fon Müziği
                          </label>
                          <span className="tabular-nums font-bold text-sky-400">
                            {musicVolumePct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={musicVolumePct}
                          disabled={!musicEnabled}
                          onChange={(e) => setMusicVolumePct(Number(e.target.value))}
                          className="w-full accent-sky-400 disabled:opacity-40"
                        />
                      </div>

                      {/* Foley Volume */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <label className="inline-flex items-center gap-2 font-semibold text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={foleyEnabled}
                              onChange={(e) => setFoleyEnabled(e.target.checked)}
                              className="w-4 h-4 accent-amber-400 rounded"
                            />
                            Sahneye Senkron Foley Efektleri
                          </label>
                          <span className="tabular-nums font-bold text-amber-400">
                            {foleyVolumePct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={foleyVolumePct}
                          disabled={!foleyEnabled}
                          onChange={(e) => setFoleyVolumePct(Number(e.target.value))}
                          className="w-full accent-amber-400 disabled:opacity-40"
                        />
                      </div>

                      {/* Subtitles & Safe Zone Toggles */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-4 flex flex-col justify-center gap-2.5">
                        <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={subtitleSettings.showSubtitles}
                            onChange={(e) =>
                              setSubtitleSettings((s) => ({
                                ...s,
                                showSubtitles: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 accent-sky-400 rounded"
                          />
                          Hareketli Altyazıyı Göster
                        </label>

                        <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showSafeZone}
                            onChange={(e) => setShowSafeZone(e.target.checked)}
                            className="w-4 h-4 accent-sky-400 rounded"
                          />
                          Shorts Güvenli Alan Çizgisini Göster
                        </label>
                      </div>
                    </div>
                  </section>

                  {/* Card 2: Video Yazı Formatı & Altyazı Biçimi */}
                  <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-white">
                          Video Yazı Formatı & Altyazı Ayarları
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Başlıklar, sahne etiketleri ve altyazı biçimi, boyutu ve yazı karakteri canlı olarak güncellenir.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubtitleSettings(DEFAULT_SUBTITLE_SETTINGS)}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#152036] border border-[#24324B] text-slate-200 rounded-lg hover:bg-[#1D2B46] transition-colors shrink-0"
                      >
                        Sıfırla
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {/* Genel Yazı Tipi (5 Font) */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2.5">
                        <div className="text-xs font-semibold text-slate-300">
                          Genel Yazı Karakteri (Kartlar & Etiketler)
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 bg-[#0D1526] p-1 rounded-lg border border-[#1E293B]">
                          {(
                            [
                              { id: 'rounded', label: 'Yumuşak' },
                              { id: 'sans', label: 'Modern' },
                              { id: 'editorial', label: 'Editoryal' },
                              { id: 'condensed', label: 'Dar Kalın' },
                              { id: 'mono', label: 'Mono' },
                            ] as Array<{ id: SubtitleFontKind; label: string }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setSubtitleSettings((s) => ({ ...s, fontFamily: opt.id }))
                              }
                              className={`py-1.5 px-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                                subtitleSettings.fontFamily === opt.id
                                  ? 'bg-sky-500 text-slate-950 font-bold'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Etiket Arka Planı */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2.5">
                        <div className="text-xs font-semibold text-slate-300">
                          Etiket Arka Planı
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 bg-[#0D1526] p-1 rounded-lg border border-[#1E293B]">
                          {(
                            [
                              { id: 'paper', label: 'Kâğıt Kart' },
                              { id: 'soft', label: 'Yumuşak' },
                              { id: 'outlined', label: 'Konturlu' },
                            ] as Array<{
                              id: 'paper' | 'soft' | 'outlined';
                              label: string;
                            }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setSubtitleSettings((s) => ({
                                  ...s,
                                  cardBackground: opt.id,
                                }))
                              }
                              className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                                subtitleSettings.cardBackground === opt.id
                                  ? 'bg-sky-500 text-slate-950 font-bold'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Kart Harf Biçimi */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2.5">
                        <div className="text-xs font-semibold text-slate-300">
                          Genel Harf Biçimi
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-[#0D1526] p-1 rounded-lg border border-[#1E293B]">
                          {(
                            [
                              { id: 'natural', label: 'Doğal' },
                              { id: 'upper', label: 'BÜYÜK' },
                              { id: 'title', label: 'Baş Harf' },
                              { id: 'lower', label: 'küçük' },
                            ] as Array<{ id: SubtitleCaseMode; label: string }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setSubtitleSettings((s) => ({ ...s, caseMode: opt.id }))
                              }
                              className={`py-1.5 px-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                                subtitleSettings.caseMode === opt.id
                                  ? 'bg-sky-500 text-slate-950 font-bold'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Genel Yazı Ölçeği (%) */}
                      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 flex flex-col justify-between space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-300">
                            Genel Yazı Ölçeği
                          </span>
                          <span className="tabular-nums font-bold text-sky-400">
                            {subtitleSettings.fontScalePct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={80}
                          max={130}
                          step={2}
                          value={subtitleSettings.fontScalePct}
                          onChange={(e) =>
                            setSubtitleSettings((s) => ({
                              ...s,
                              fontScalePct: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-sky-400"
                        />
                      </div>
                    </div>

                    {/* Altyazı Biçimi, Boyutu ve Yazı Karakteri */}
                    <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-4 space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-200">
                            Altyazı Görünümü (Biçimi)
                          </span>
                          <span className="text-[11px] font-medium text-amber-400">
                            Örnek Video Stili: Kutusuz · Beyaz + Aktif Sarı · Kalın Kontur
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 bg-[#0D1526] p-1 rounded-lg border border-[#1E293B]">
                          {(
                            [
                              {
                                id: 'outlined',
                                label: 'Kalın Kontur (Kutusuz)',
                              },
                              { id: 'capsule', label: 'Vet Not Kapsül' },
                              { id: 'band', label: 'Yumuşak Bant' },
                            ] as Array<{ id: SubtitleAppearance; label: string }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setSubtitleSettings((s) => ({
                                  ...s,
                                  appearance: opt.id,
                                }))
                              }
                              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                                subtitleSettings.appearance === opt.id
                                  ? 'bg-[#F59E0B] text-slate-950 font-bold'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Altyazı Yazı Karakteri & Altyazı Harf Biçimi */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-slate-300">
                            Altyazı Yazı Karakteri
                          </span>
                          <select
                            value={subtitleSettings.subtitleFontFamily ?? 'inherit'}
                            onChange={(e) =>
                              setSubtitleSettings((s) => ({
                                ...s,
                                subtitleFontFamily: e.target.value as 'inherit' | SubtitleFontKind,
                              }))
                            }
                            className="w-full px-3 py-2 text-xs font-semibold border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100"
                          >
                            <option value="inherit">Genel Yazı Tipiyle Aynı</option>
                            <option value="rounded">Yumuşak (Nunito / Rounded)</option>
                            <option value="sans">Modern (Plus Jakarta / Noto Sans)</option>
                            <option value="editorial">Editoryal (Playfair / Serif)</option>
                            <option value="condensed">Dar Kalın (Oswald / Shorts)</option>
                            <option value="mono">Klinik Mono (JetBrains Mono)</option>
                          </select>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-slate-300">
                            Altyazı Harf Biçimi
                          </span>
                          <select
                            value={subtitleSettings.subtitleCaseMode ?? 'inherit'}
                            onChange={(e) =>
                              setSubtitleSettings((s) => ({
                                ...s,
                                subtitleCaseMode: e.target.value as 'inherit' | SubtitleCaseMode,
                              }))
                            }
                            className="w-full px-3 py-2 text-xs font-semibold border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100"
                          >
                            <option value="inherit">Genel Harf Biçimiyle Aynı</option>
                            <option value="natural">Doğal Yazım</option>
                            <option value="upper">TÜMÜ BÜYÜK</option>
                            <option value="title">Baş Harfler Büyük</option>
                            <option value="lower">tümü küçük harf</option>
                          </select>
                        </div>
                      </div>

                      {/* Altyazı Boyutu (px) & Siyah Kontur Kalınlığı (px) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-300">
                              Altyazı Boyutu
                            </span>
                            <span className="tabular-nums font-bold text-amber-400">
                              {subtitleSettings.fontSize} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={36}
                            max={84}
                            step={2}
                            value={subtitleSettings.fontSize}
                            onChange={(e) =>
                              setSubtitleSettings((s) => ({
                                ...s,
                                fontSize: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-amber-400"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-300">
                              Siyah Kontur Kalınlığı
                            </span>
                            <span className="tabular-nums font-bold text-amber-400">
                              {subtitleSettings.outlineWidth} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={26}
                            step={1}
                            value={subtitleSettings.outlineWidth}
                            disabled={subtitleSettings.appearance !== 'outlined'}
                            onChange={(e) =>
                              setSubtitleSettings((s) => ({
                                ...s,
                                outlineWidth: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-amber-400 disabled:opacity-40"
                          />
                        </div>
                      </div>

                      {/* Altyazı Konumu, Kelime Sayısı & Aktif Kelime Rengi */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
                        <div className="space-y-1.5">
                          <span className="text-xs font-semibold text-slate-300">
                            Altyazı Konumu
                          </span>
                          <div className="grid grid-cols-3 gap-1 bg-[#0D1526] p-1 rounded-lg border border-[#1E293B]">
                            {(
                              [
                                { id: 'bottom', label: 'Alt' },
                                { id: 'midLow', label: 'Orta' },
                                { id: 'top', label: 'Üst' },
                              ] as Array<{ id: SubtitlePosition; label: string }>
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setSubtitleSettings((s) => ({
                                    ...s,
                                    subtitlePosition: opt.id,
                                  }))
                                }
                                className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors ${
                                  (subtitleSettings.subtitlePosition ?? 'bottom') === opt.id
                                    ? 'bg-[#F59E0B] text-slate-950 font-bold'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-xs font-semibold text-slate-300">
                            Kelime Bloğu
                          </span>
                          <div className="grid grid-cols-4 gap-1 bg-[#0D1526] p-1 rounded-lg border border-[#1E293B]">
                            {[2, 3, 5, 6].map((count) => (
                              <button
                                key={count}
                                type="button"
                                onClick={() =>
                                  setSubtitleSettings((s) => ({
                                    ...s,
                                    maxWordsPerPage: count,
                                  }))
                                }
                                className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors tabular-nums ${
                                  (subtitleSettings.maxWordsPerPage ?? 2) === count
                                    ? 'bg-[#F59E0B] text-slate-950 font-bold'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                {count} kelime
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-xs font-semibold text-slate-300">
                            Aktif Vurgu Rengi
                          </span>
                          <div className="flex items-center gap-2 bg-[#0D1526] px-2.5 py-1.5 rounded-lg border border-[#1E293B]">
                            {[
                              { hex: '#FACC15', name: 'Sarı' },
                              { hex: '#A7F3D0', name: 'Nane' },
                              { hex: '#38BDF8', name: 'Gökyüzü' },
                              { hex: '#FB7185', name: 'Mercan' },
                              { hex: '#FFFFFF', name: 'Beyaz' },
                            ].map((c) => {
                              const active =
                                (subtitleSettings.highlightColor ?? '#FACC15') === c.hex;
                              return (
                                <button
                                  key={c.hex}
                                  type="button"
                                  title={c.name}
                                  onClick={() =>
                                    setSubtitleSettings((s) => ({
                                      ...s,
                                      highlightColor: c.hex,
                                    }))
                                  }
                                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                                    active
                                      ? 'border-white scale-110'
                                      : 'border-slate-700 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Altyazı Animasyonu */}
                    <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-4 space-y-2.5">
                      <div className="text-xs font-semibold text-slate-200">
                        Altyazı Animasyonu
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#0D1526] p-1 rounded-lg border border-[#1E293B]">
                        {(
                          [
                            { id: 'karaoke', label: 'Karaoke (Sarı Kelime)' },
                            { id: 'semanticKinetic', label: 'Anlamsal Kinetik' },
                            { id: 'reveal', label: 'Akış' },
                            { id: 'static', label: 'Sabit' },
                          ] as Array<{ id: SubtitleAnimation; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSubtitleSettings((s) => ({ ...s, anim: opt.id }))
                            }
                            className={`py-2 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                              subtitleSettings.anim === opt.id
                                ? 'bg-[#F59E0B] text-slate-950 font-bold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Card 3: Vet Not Renk Paleti (4x2 Swatch Grid) */}
                  <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
                    <div>
                      <h2 className="text-sm font-bold text-white">Vet Not Renk Paleti</h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Bu video ve sonraki tüm Vet Not videoları için sabitlenmiş resmi renk paleti ve şablon formatı.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {VET_NOT_PALETTE_SWATCHES.map((swatch) => (
                        <div
                          key={swatch.hex}
                          className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3 space-y-2.5"
                        >
                          <div
                            className="h-8 w-full rounded-lg border border-white/10"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <div>
                            <div className="text-xs font-bold text-white font-mono">
                              {swatch.hex}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {swatch.role}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {/* TAB: Zaman Çizelgesi */}
              {activeTab === 'timeline' && (
                <div className="space-y-5">
                  <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-bold text-white">
                          Sahne Zaman Çizelgesi ({timeline.scenes.length} Sahne)
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Cümle boşlukları ve 1.0x anlatım akışına göre otomatik hizalanmış sahne geçişleri
                        </p>
                      </div>
                      <span className="text-xs text-slate-400 tabular-nums">
                        {activeProject.silenceMidpoints?.length ?? 0} sessizlik noktası
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {timeline.scenes.map((seg, i) => {
                        const active = currentTime >= seg.start && currentTime <= seg.end;
                        return (
                          <button
                            key={seg.scene.id}
                            type="button"
                            onClick={() => handleSeek(seg.start + 0.05)}
                            className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                              active
                                ? 'bg-sky-500/15 border-sky-400 text-white'
                                : 'bg-[#09101E] border-[#1E293B] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold truncate">
                                {i + 1}. {seg.scene.label}
                              </span>
                              <span className="tabular-nums text-[11px] text-sky-400 shrink-0">
                                {seg.start.toFixed(1)}s – {seg.end.toFixed(1)}s
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1 truncate">
                              {seg.scene.cardTitle} · {seg.scene.primaryCharacter}
                              {seg.scene.secondaryCharacter
                                ? ` + ${seg.scene.secondaryCharacter}`
                                : ''}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
                    <h2 className="text-sm font-bold text-white">
                      Cümle & Karaoke Zamanlaması ({timeline.sentences.length} Cümle)
                    </h2>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {timeline.sentences.map((sent, idx) => {
                        const active = currentTime >= sent.start && currentTime <= sent.end;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSeek(sent.start + 0.02)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                              active
                                ? 'bg-amber-500/15 border-amber-400 text-white'
                                : 'bg-[#09101E] border-[#1E293B] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums mb-1">
                              <span>Cümle {idx + 1}</span>
                              <span>
                                {sent.start.toFixed(2)}s → {sent.end.toFixed(2)}s
                              </span>
                            </div>
                            <div className="leading-relaxed">{sent.text}</div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <ExportStudioPanel
                    project={activeProject}
                    subtitleSettings={subtitleSettings}
                    narrationPath={activeAudioInfo?.savedPath ?? null}
                    narrationUrl={activeAudioInfo?.audioUrl ?? null}
                    audioMix={audioMix}
                    onAudioAnalyzed={handleAudioAnalyzed}
                  />

                  <PublishPackagePanel project={activeProject} />
                </div>
              )}

              {/* TAB: Bilimsel Kaynaklar */}
              {activeTab === 'sources' && (
                <div className="space-y-5">
                  {(() => {
                    const qc = evaluateEditorialScript({
                      script: activeProject.script,
                      sceneCount: activeProject.scenes.length,
                      hasHookTitle: Boolean(activeProject.youtube.firstFrameText.trim()),
                      hasVoiceover: activeProject.voiceoverStatus === 'READY_LOCAL_MP3',
                      hasVerifiedSource: activeProject.hasVerifiedSource,
                    });
                    return (
                      <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="text-sm font-bold text-white">
                              Aktif Proje Klinik Kaynak & Güvenlik Kapısı
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Veteriner hekimliği doğrulaması ve abartılı iddia filtresi
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <div className="text-lg font-extrabold text-emerald-400">
                              {qc.checklistScore}/100
                            </div>
                            <div className="text-[11px] text-slate-400">Editoryal Puan</div>
                          </div>
                        </div>

                        <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-300">
                              Referans Kaynak
                            </span>
                            {qc.publishReady ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                <ShieldCheck className="w-4 h-4" />
                                Yayın Hazır
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                                <ShieldAlert className="w-4 h-4" />
                                Doğrulama Bekliyor
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            value={activeProject.scientificSource}
                            onChange={(e) =>
                              handleProjectUpdate({
                                ...activeProject,
                                scientificSource: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-xs border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100"
                          />
                          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer pt-1">
                            <input
                              type="checkbox"
                              checked={activeProject.hasVerifiedSource}
                              onChange={(e) =>
                                handleProjectUpdate({
                                  ...activeProject,
                                  hasVerifiedSource: e.target.checked,
                                })
                              }
                              className="w-4 h-4 accent-emerald-400"
                            />
                            Bu konu için bilimsel kaynak doğrulandı
                          </label>

                          {activeProject.scientificClaims &&
                            activeProject.scientificClaims.length > 0 && (
                              <div className="pt-3 mt-2 border-t border-[#1E293B] space-y-2">
                                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                                  Doğrulanacak Bilimsel İddialar ({activeProject.scientificClaims.length})
                                </div>
                                {activeProject.scientificClaims.map((claim, ci) => (
                                  <div
                                    key={ci}
                                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#0D1526] border border-[#1E293B] text-xs"
                                  >
                                    <label className="flex items-center gap-2 text-slate-200 flex-1 min-w-[200px] cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={claim.verified}
                                        onChange={(e) => {
                                          const nextClaims = activeProject.scientificClaims!.map(
                                            (c, i) =>
                                              i === ci ? { ...c, verified: e.target.checked } : c
                                          );
                                          handleProjectUpdate({
                                            ...activeProject,
                                            scientificClaims: nextClaims,
                                            hasVerifiedSource: nextClaims.every((c) => c.verified),
                                          });
                                        }}
                                        className="w-3.5 h-3.5 accent-emerald-400"
                                      />
                                      <span>
                                        {ci + 1}. {claim.text}
                                      </span>
                                    </label>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                                        claim.verified
                                          ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                                          : 'bg-amber-950/50 border-amber-700/60 text-amber-300'
                                      }`}
                                    >
                                      {claim.verified ? 'Doğrulandı' : 'Doğrulanmadı'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                        </div>

                        {qc.issues.length > 0 ? (
                          <ul className="space-y-2 text-xs">
                            {qc.issues.map((issue, idx) => (
                              <li
                                key={idx}
                                className={`p-3 rounded-xl border ${
                                  issue.severity === 'error'
                                    ? 'bg-red-950/50 border-red-800/60 text-red-200'
                                    : 'bg-amber-950/40 border-amber-800/60 text-amber-200'
                                }`}
                              >
                                <div className="font-bold">{issue.rule}</div>
                                <div className="mt-0.5 opacity-90">{issue.detail}</div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="flex items-center gap-2 text-xs text-emerald-200 bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-3">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>
                              Tüm cümleler genel bilgilendirme tonunda ve bilimsel kaynakla uyumlu.
                            </span>
                          </div>
                        )}
                      </section>
                    );
                  })()}

                  <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
                    <h2 className="text-sm font-bold text-white">
                      Katalogdaki Tüm Videoların Kaynak Durumu
                    </h2>
                    <div className="divide-y divide-[#1E293B]">
                      {projects.map((p, idx) => (
                        <div
                          key={p.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <div className="font-bold text-slate-100 truncate">
                              V{idx + 1} · {p.title}
                            </div>
                            <div className="text-slate-400 truncate">{p.scientificSource}</div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${
                              p.hasVerifiedSource
                                ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-300'
                                : 'bg-amber-950/40 border-amber-700/60 text-amber-300'
                            }`}
                          >
                            {p.hasVerifiedSource ? 'Doğrulandı' : 'Beklemede'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'content' ? (
          <ContentManagementPanel
            project={activeProject}
            onChangeProject={handleProjectUpdate}
            onCreateNewProject={handleCreateNewProject}
          />
        ) : (
          <CharacterStudioPanel />
        )}
      </main>

      {showRefSampleModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowRefSampleModal(false)}
        >
          <div
            className="w-full max-w-xl bg-[#0D1526] border border-[#24324B] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#1E293B]">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 text-violet-300 shrink-0" />
                <h2 className="text-sm font-bold text-white truncate">
                  Yeni Karakter Uyarlaması — 9:16 Test Videosu (14 sn)
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-950/60 border border-amber-700/60 text-amber-200 rounded-md">
                  Üretim şablonu korunuyor (onay bekleniyor)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowRefSampleModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#192847] transition-colors"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex justify-center bg-[#070D19] rounded-xl p-2 border border-[#24324B]">
                <video
                  controls
                  autoPlay
                  playsInline
                  src="/vet-not-karakter-uyarlama-test.mp4"
                  className="aspect-[9/16] max-h-[68vh] w-auto rounded-lg bg-black"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                <p>
                  Emre, Elif, Dr. Can ve Mırmır referans çizim biçimiyle izole olarak üretildi.
                  Onay vermeniz halinde mevcut üretim şablonuna uyarlanacaktır.
                </p>
                <button
                  type="button"
                  disabled={downloadingReadyPct !== null}
                  onClick={() => {
                    downloadMp4Blob(
                      '/api/download-mp4?file=vet-not-karakter-uyarlama-test.mp4',
                      'vet-not-karakter-uyarlama-test.mp4'
                    ).catch((err) => {
                      setActionBanner({
                        type: 'error',
                        text: err instanceof Error ? err.message : 'Test MP4 indirilemedi.',
                      });
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#10B981] text-slate-950 rounded-lg hover:bg-[#34D399] disabled:opacity-60 transition-colors shrink-0"
                >
                  {downloadingReadyPct !== null ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  {downloadingReadyPct !== null
                    ? `İndiriliyor... %${downloadingReadyPct}`
                    : 'Test MP4 İndir'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
