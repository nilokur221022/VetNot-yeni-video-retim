import { createCanvas } from '@napi-rs/canvas';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  VetNotAudioMixOptions,
  encodeStereoWav,
  synthesizeVetNotBedStereo,
} from '../engine/audioSynthesis.ts';
import { CANVAS_FPS, VET_NOT_PALETTE, getCanvasDimensions, getCanvasFont } from '../engine/brandPalette.ts';
import { VetNotProject } from '../engine/projectCatalog.ts';
import { buildMasterTimeline, renderVetNotFrame } from '../engine/sceneRenderer.ts';
import { DEFAULT_SUBTITLE_SETTINGS, SubtitleSettings } from '../engine/subtitleEngine.ts';

const execFileAsync = promisify(execFile);

export interface AudioAnalysisResult {
  durationSec: number;
  silenceMidpoints: number[];
  savedPath: string;
}

export interface Mp4RenderResult {
  mp4Path: string;
  mp4Url: string;
  contactSheetPath: string;
  contactSheetUrl: string;
  durationSec: number;
  frameCount: number;
  measuredLufs: string;
}

export function slugifyTurkish(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function analyzeAudioWithFfmpeg(audioPath: string): Promise<AudioAnalysisResult> {
  const { stdout: probeOut } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    audioPath,
  ]);
  const durationSec = Math.max(1, Number(probeOut.trim()) || 1);

  const { stderr: silenceErr } = await execFileAsync('ffmpeg', [
    '-i',
    audioPath,
    '-af',
    'silencedetect=noise=-34dB:d=0.14',
    '-f',
    'null',
    '-',
  ]);

  const silenceMidpoints: number[] = [];
  let lastStart: number | null = null;
  for (const line of silenceErr.split('\n')) {
    const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
    if (startMatch) {
      lastStart = Number(startMatch[1]);
    }
    const endMatch = line.match(/silence_end:\s*([0-9.]+)/);
    if (endMatch && lastStart !== null) {
      const end = Number(endMatch[1]);
      silenceMidpoints.push(Number(((lastStart + end) / 2).toFixed(3)));
      lastStart = null;
    }
  }

  return {
    durationSec: Number(durationSec.toFixed(2)),
    silenceMidpoints,
    savedPath: audioPath,
  };
}

async function runFfmpegVideoPipe(
  project: VetNotProject,
  subtitleSettings: SubtitleSettings,
  outSilentVideoPath: string,
  draft720p = false
): Promise<{ frameCount: number; durationSec: number }> {
  const timeline = buildMasterTimeline(project);
  const frameCount = Math.max(1, Math.round(timeline.durationSec * CANVAS_FPS));
  const dims = getCanvasDimensions(project.aspectRatio);
  const isWide = project.aspectRatio === '16:9';
  const canvas = createCanvas(dims.width, dims.height);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;

  await new Promise<void>((resolve, reject) => {
    const scaleFilter = draft720p
      ? isWide
        ? 'scale=1280:720,setsar=1:1'
        : 'scale=720:1280,setsar=1:1'
      : 'setsar=1:1';
    const args = [
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${dims.width}x${dims.height}`,
      '-r',
      String(CANVAS_FPS),
      '-i',
      '-',
      '-vf',
      scaleFilter,
      '-c:v',
      'libx264',
      '-profile:v',
      'main',
      '-level',
      '4.1',
      '-pix_fmt',
      'yuv420p',
      '-bf',
      '0',
      '-g',
      String(CANVAS_FPS),
      '-b:v',
      draft720p ? '3200k' : isWide ? '7200k' : '5600k',
      '-maxrate',
      draft720p ? '4000k' : isWide ? '8800k' : '6500k',
      '-bufsize',
      draft720p ? '8000k' : isWide ? '17600k' : '13000k',
      '-preset',
      draft720p ? 'ultrafast' : 'medium',
      outSilentVideoPath,
    ];

    const ff = spawn('ffmpeg', args);

    let stderr = '';
    ff.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg video encode failed (${code}): ${stderr.slice(-500)}`));
    });

    (async () => {
      try {
        for (let f = 0; f < frameCount; f++) {
          const t = f / CANVAS_FPS;
          renderVetNotFrame(ctx, project, timeline, t, subtitleSettings);
          const raw = Buffer.from(ctx.getImageData(0, 0, dims.width, dims.height).data.buffer);
          const ok = ff.stdin.write(raw);
          if (!ok) {
            await new Promise<void>((r) => ff.stdin.once('drain', r));
          }
        }
        ff.stdin.end();
      } catch (err) {
        ff.kill('SIGKILL');
        reject(err);
      }
    })();
  });

  return { frameCount, durationSec: timeline.durationSec };
}

async function render12FrameContactSheet(
  project: VetNotProject,
  subtitleSettings: SubtitleSettings,
  outPngPath: string
): Promise<void> {
  const timeline = buildMasterTimeline(project);
  const dims = getCanvasDimensions(project.aspectRatio);
  const isWide = project.aspectRatio === '16:9';
  const cols = isWide ? 3 : 4;
  const rows = isWide ? 4 : 3;
  const cellW = isWide ? 480 : 270;
  const cellH = isWide ? 270 : 480;
  const pad = 16;

  const sheet = createCanvas(cols * cellW + (cols + 1) * pad, rows * cellH + (rows + 1) * pad);
  const sCtx = sheet.getContext('2d') as unknown as CanvasRenderingContext2D;
  sCtx.fillStyle = '#0B2F3A';
  sCtx.fillRect(0, 0, sheet.width, sheet.height);

  const frameCanvas = createCanvas(dims.width, dims.height);
  const fCtx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;

  for (let i = 0; i < 12; i++) {
    const t = (i / 11) * Math.max(0.2, timeline.durationSec - 0.1);
    renderVetNotFrame(fCtx, project, timeline, t, subtitleSettings);

    const col = i % cols;
    const row = Math.floor(i / cols);
    const dx = pad + col * (cellW + pad);
    const dy = pad + row * (cellH + pad);
    sCtx.drawImage(frameCanvas as unknown as CanvasImageSource, dx, dy, cellW, cellH);

    // Timestamp pill on corner of contact sheet only for QA readability
    sCtx.fillStyle = 'rgba(11, 47, 58, 0.85)';
    sCtx.fillRect(dx + 8, dy + 8, 76, 26);
    sCtx.fillStyle = VET_NOT_PALETTE.goldBright;
    sCtx.font = getCanvasFont(700, 16, 'sans');
    sCtx.textAlign = 'left';
    sCtx.textBaseline = 'middle';
    sCtx.fillText(`${t.toFixed(1)}s`, dx + 14, dy + 21);
  }

  fs.writeFileSync(outPngPath, sheet.toBuffer('image/png'));
}

async function masterAudioTwoPassEbuR128(
  bedWavPath: string,
  narrationPath: string | null,
  outAudioPath: string,
  narrationVolume = 1.0
): Promise<string> {
  const tempMixed = outAudioPath.replace(/\.m4a$/, '.mixed.wav');

  if (narrationPath && fs.existsSync(narrationPath)) {
    const vol = Math.max(0, Math.min(1.5, narrationVolume)).toFixed(2);
    // Mix original 1.0x narration + music/Foley bed (auto-ducked bed)
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      narrationPath,
      '-i',
      bedWavPath,
      '-filter_complex',
      `[0:a]volume=${vol},aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=2[voice1][voice2];[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[bed];[bed][voice1]sidechaincompress=threshold=0.03:ratio=4:attack=35:release=260[ducked];[voice2][ducked]amix=inputs=2:duration=first:dropout_transition=0[mix]`,
      '-map',
      '[mix]',
      '-ar',
      '48000',
      '-ac',
      '2',
      tempMixed,
    ]);
  } else {
    fs.copyFileSync(bedWavPath, tempMixed);
  }

  // Pass 1: measure loudness
  const { stderr: pass1Err } = await execFileAsync('ffmpeg', [
    '-i',
    tempMixed,
    '-af',
    'loudnorm=I=-15.0:TP=-1.5:LRA=11:print_format=json',
    '-f',
    'null',
    '-',
  ]);

  const jsonMatch = pass1Err.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  let measuredI = '-15.0';
  let filterApply = 'loudnorm=I=-15.0:TP=-1.5:LRA=11';

  if (jsonMatch) {
    try {
      const stats = JSON.parse(jsonMatch[0]);
      measuredI = `${stats.input_i} -> -15.0 LUFS`;
      filterApply = `loudnorm=I=-15.0:TP=-1.5:LRA=11:measured_I=${stats.input_i}:measured_TP=${stats.input_tp}:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}:linear=true`;
    } catch {
      // Fallback single-pass loudnorm
    }
  }

  // Pass 2: apply exact two-pass EBU R128 mastering
  await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    tempMixed,
    '-af',
    filterApply,
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    outAudioPath,
  ]);

  if (fs.existsSync(tempMixed)) fs.unlinkSync(tempMixed);
  return measuredI;
}

export async function renderVetNotProjectToMp4(params: {
  project: VetNotProject;
  subtitleSettings?: SubtitleSettings;
  narrationPath?: string | null;
  outputDir?: string;
  draft720p?: boolean;
  audioMix?: VetNotAudioMixOptions;
}): Promise<Mp4RenderResult> {
  const publicDir = params.outputDir ?? path.resolve(process.cwd(), 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  const subtitleSettings = params.subtitleSettings ?? DEFAULT_SUBTITLE_SETTINGS;
  const suffix = params.draft720p ? '-720p-taslak' : '';
  const slug = `vet-not-${slugifyTurkish(params.project.title || params.project.id)}${suffix}`;
  const tmpDir = path.join(publicDir, '.tmp-render');
  fs.mkdirSync(tmpDir, { recursive: true });

  const silentVideo = path.join(tmpDir, `${slug}-silent.mp4`);
  const bedWav = path.join(tmpDir, `${slug}-bed.wav`);
  const masteredAudio = path.join(tmpDir, `${slug}-master.m4a`);
  const finalMp4 = path.join(publicDir, `${slug}.mp4`);
  const contactSheet = path.join(publicDir, `${slug}-contact-sheet.png`);

  const timeline = buildMasterTimeline(params.project);
  const { frameCount, durationSec } = await runFfmpegVideoPipe(
    params.project,
    subtitleSettings,
    silentVideo,
    Boolean(params.draft720p)
  );

  const { left, right } = synthesizeVetNotBedStereo(
    timeline,
    params.project.mood,
    48000,
    Boolean(params.narrationPath),
    params.audioMix
  );
  fs.writeFileSync(bedWav, encodeStereoWav(left, right, 48000));

  const measuredLufs = await masterAudioTwoPassEbuR128(
    bedWav,
    params.narrationPath ?? null,
    masteredAudio,
    params.audioMix?.narrationVolume ?? 1.0
  );

  await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    silentVideo,
    '-i',
    masteredAudio,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-c:a',
    'copy',
    '-shortest',
    '-movflags',
    '+faststart',
    finalMp4,
  ]);

  await render12FrameContactSheet(params.project, subtitleSettings, contactSheet);

  for (const tmp of [silentVideo, bedWav, masteredAudio]) {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }

  return {
    mp4Path: finalMp4,
    mp4Url: `/${path.basename(finalMp4)}`,
    contactSheetPath: contactSheet,
    contactSheetUrl: `/${path.basename(contactSheet)}`,
    durationSec,
    frameCount,
    measuredLufs,
  };
}
