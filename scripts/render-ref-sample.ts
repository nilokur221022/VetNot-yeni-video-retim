import { createCanvas } from '@napi-rs/canvas';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { encodeStereoWav, synthesizeVetNotBedStereo } from '../src/engine/audioSynthesis.ts';
import { CANVAS_FPS, CANVAS_HEIGHT, CANVAS_WIDTH } from '../src/engine/brandPalette.ts';
import { REF_SAMPLE_DURATION_SEC, renderRefSampleFrame } from '../src/demo/refSampleVideoRenderer.ts';

const execFileAsync = promisify(execFile);

async function run() {
  const publicDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  const outMp4 = path.join(publicDir, 'vet-not-karakter-uyarlama-test.mp4');
  const outSheet = path.join(publicDir, 'vet-not-karakter-uyarlama-test-contact-sheet.png');
  const tmpBedWav = path.join(publicDir, '.tmp-ref-sample-bed.wav');
  const tmpNormAudio = path.join(publicDir, '.tmp-ref-sample-audio.m4a');

  const bedTimeline = {
    durationSec: REF_SAMPLE_DURATION_SEC,
    sentences: [],
    allWords: [],
    scenes: [
      { start: 0, end: 3.5, scene: { foleyCue: 'chime' } },
      { start: 3.5, end: 7.0, scene: { foleyCue: 'purr' } },
      { start: 7.0, end: 10.5, scene: { foleyCue: 'chime' } },
      { start: 10.5, end: 14.0, scene: { foleyCue: 'chime' } },
    ],
  } as unknown as Parameters<typeof synthesizeVetNotBedStereo>[0];

  const bed = synthesizeVetNotBedStereo(bedTimeline, 'warm', 48000, false);
  fs.writeFileSync(tmpBedWav, encodeStereoWav(bed.left, bed.right, 48000));

  const { stderr: normProbeStderr } = await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    tmpBedWav,
    '-af',
    'loudnorm=I=-15.0:TP=-1.5:LRA=7:print_format=json',
    '-f',
    'null',
    '-',
  ]);
  const jsonMatch = normProbeStderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  let loudnormFilter = 'loudnorm=I=-15.0:TP=-1.5:LRA=7';
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    loudnormFilter = `loudnorm=I=-15.0:TP=-1.5:LRA=7:measured_I=${parsed.input_i}:measured_TP=${parsed.input_tp}:measured_LRA=${parsed.input_lra}:measured_thresh=${parsed.input_thresh}:offset=${parsed.target_offset}:linear=true`;
  }

  await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    tmpBedWav,
    '-af',
    loudnormFilter,
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    tmpNormAudio,
  ]);

  const totalFrames = Math.ceil(REF_SAMPLE_DURATION_SEC * CANVAS_FPS);
  const frameCanvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;

  const cellW = 270;
  const cellH = 480;
  const sheetCanvas = createCanvas(cellW * 4, cellH * 3);
  const sctx = sheetCanvas.getContext('2d');
  const sampleFrames = new Set<number>();
  for (let i = 0; i < 12; i++) {
    sampleFrames.add(Math.min(totalFrames - 1, Math.round((i / 11) * (totalFrames - 1))));
  }
  const sortedSamples = Array.from(sampleFrames).sort((a, b) => a - b);

  await new Promise<void>((resolve, reject) => {
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        '-s',
        `${CANVAS_WIDTH}x${CANVAS_HEIGHT}`,
        '-r',
        String(CANVAS_FPS),
        '-i',
        'pipe:0',
        '-i',
        tmpNormAudio,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        'libx264',
        '-profile:v',
        'main',
        '-level:v',
        '4.1',
        '-pix_fmt',
        'yuv420p',
        '-preset',
        'medium',
        '-b:v',
        '7200k',
        '-maxrate',
        '8800k',
        '-bufsize',
        '14400k',
        '-bf',
        '0',
        '-g',
        '30',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-shortest',
        '-movflags',
        '+faststart',
        outMp4,
      ],
      { stdio: ['pipe', 'ignore', 'pipe'] }
    );

    let errLog = '';
    ff.stderr?.on('data', (chunk) => {
      errLog += String(chunk);
    });
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${errLog.slice(-600)}`));
    });

    (async () => {
      for (let f = 0; f < totalFrames; f++) {
        const t = f / CANVAS_FPS;
        renderRefSampleFrame(fctx, t);
        const sIdx = sortedSamples.indexOf(f);
        if (sIdx >= 0) {
          const col = sIdx % 4;
          const row = Math.floor(sIdx / 4);
          sctx.drawImage(frameCanvas, col * cellW, row * cellH, cellW, cellH);
          sctx.fillStyle = 'rgba(11, 47, 58, 0.85)';
          sctx.fillRect(col * cellW + 8, row * cellH + 8, 76, 26);
          sctx.fillStyle = '#FACC15';
          sctx.font = 'bold 16px sans-serif';
          sctx.fillText(`${t.toFixed(1)}s`, col * cellW + 16, row * cellH + 27);
        }
        const raw = Buffer.from(
          fctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT).data.buffer
        );
        if (!ff.stdin.write(raw)) {
          await new Promise<void>((r) => ff.stdin.once('drain', r));
        }
      }
      ff.stdin.end();
    })().catch(reject);
  });

  fs.writeFileSync(outSheet, sheetCanvas.toBuffer('image/png'));
  for (const tmp of [tmpBedWav, tmpNormAudio]) {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
  console.log('Sample MP4 rendered:', outMp4);
  console.log('Contact sheet:', outSheet);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
