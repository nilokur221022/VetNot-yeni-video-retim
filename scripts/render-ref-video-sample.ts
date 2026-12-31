import { createCanvas } from '@napi-rs/canvas';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { encodeStereoWav, synthesizeVetNotBedStereo } from '../src/engine/audioSynthesis.ts';
import { CANVAS_FPS, CANVAS_HEIGHT, CANVAS_WIDTH } from '../src/engine/brandPalette.ts';
import { INITIAL_VETNOT_PROJECTS } from '../src/engine/projectCatalog.ts';
import { buildMasterTimeline } from '../src/engine/sceneRenderer.ts';
import {
  REF_TEMPLATE_DURATION_SEC,
  REF_TEMPLATE_PROJECT_ID,
  renderRefVideoTemplateFrame,
} from '../src/demo/refVideoTemplateRenderer.ts';

const execFileAsync = promisify(execFile);

async function main() {
  const publicDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  const project = INITIAL_VETNOT_PROJECTS.find((p) => p.id === REF_TEMPLATE_PROJECT_ID)!;
  const narrationPath = path.resolve(
    publicDir,
    (project.voiceoverUrl ?? '').replace(/^\/+/, '')
  );
  if (!fs.existsSync(narrationPath)) {
    throw new Error(`Narration MP3 missing: ${narrationPath}`);
  }

  const outMp4 = path.join(publicDir, 'vet-not-referans-sablon-ornek.mp4');
  const outSheet = path.join(publicDir, 'vet-not-referans-sablon-ornek-contact-sheet.png');
  const tmpBedWav = path.join(publicDir, '.tmp-ref-tpl-bed.wav');
  const tmpMixedWav = path.join(publicDir, '.tmp-ref-tpl-mixed.wav');
  const tmpMasterAudio = path.join(publicDir, '.tmp-ref-tpl-master.m4a');

  const timeline = buildMasterTimeline(project);
  const bed = synthesizeVetNotBedStereo(timeline, project.mood, 48000, true);
  fs.writeFileSync(tmpBedWav, encodeStereoWav(bed.left, bed.right, 48000));

  // Sidechain-ducked bed + exact 1.0x Zuhal voiceover
  await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    narrationPath,
    '-i',
    tmpBedWav,
    '-filter_complex',
    '[0:a]volume=1.0,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=2[voice1][voice2];[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[bed];[bed][voice1]sidechaincompress=threshold=0.03:ratio=4:attack=35:release=260[ducked];[voice2][ducked]amix=inputs=2:duration=first:dropout_transition=0[mix]',
    '-map',
    '[mix]',
    '-ar',
    '48000',
    '-ac',
    '2',
    tmpMixedWav,
  ]);

  // Two-pass EBU R128 loudness mastering (-15.0 LUFS / -1.5 dBTP)
  const { stderr: pass1Err } = await execFileAsync('ffmpeg', [
    '-i',
    tmpMixedWav,
    '-af',
    'loudnorm=I=-15.0:TP=-1.5:LRA=11:print_format=json',
    '-f',
    'null',
    '-',
  ]);
  const jsonMatch = pass1Err.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  let loudFilter = 'loudnorm=I=-15.0:TP=-1.5:LRA=11';
  if (jsonMatch) {
    const st = JSON.parse(jsonMatch[0]);
    loudFilter = `loudnorm=I=-15.0:TP=-1.5:LRA=11:measured_I=${st.input_i}:measured_TP=${st.input_tp}:measured_LRA=${st.input_lra}:measured_thresh=${st.input_thresh}:offset=${st.target_offset}:linear=true`;
  }

  await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    tmpMixedWav,
    '-af',
    loudFilter,
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    tmpMasterAudio,
  ]);

  const totalFrames = Math.round(REF_TEMPLATE_DURATION_SEC * CANVAS_FPS);
  const frameCanvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;

  const cellW = 270;
  const cellH = 480;
  const sheetCanvas = createCanvas(cellW * 4, cellH * 3);
  const sctx = sheetCanvas.getContext('2d');
  // Capture 12 representative moments matching every single sentence beat!
  const keyTimes = [
    1.8,   // Beat 0: Hook (Emre + Pati)
    5.3,   // Beat 1: Myth bust
    7.0,   // Beat 2: 2x2 Overview Grid
    8.5,   // Beat 3: 1. Neden: Koku
    11.4,  // Beat 4: 300M sticker + pointer
    16.2,  // Beat 5: Volatile molecules
    21.8,  // Beat 6: Trained dogs research
    25.1,  // Beat 7: 2. Neden: Gözlem
    28.9,  // Beat 8: Voice / Posture / Routine pointers
    33.0,  // Beat 9: Polaroid summary + IK petting
    36.1,  // Beat 10: Final clinic scene (Dr. Can)
    38.1,  // Beat 11: Clinic CTA + phone pop
  ];
  const sampleFrames = keyTimes.map((sec) =>
    Math.min(totalFrames - 1, Math.max(0, Math.round(sec * CANVAS_FPS)))
  );

  console.log(`Rendering isolated reference-style sample (${totalFrames} frames)...`);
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
        tmpMasterAudio,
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
        '5600k',
        '-maxrate',
        '6500k',
        '-bufsize',
        '13000k',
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
        renderRefVideoTemplateFrame(fctx, t);
        const sIdx = sampleFrames.indexOf(f);
        if (sIdx >= 0) {
          const col = sIdx % 4;
          const row = Math.floor(sIdx / 4);
          sctx.drawImage(frameCanvas, col * cellW, row * cellH, cellW, cellH);
          sctx.fillStyle = 'rgba(11, 47, 58, 0.88)';
          sctx.fillRect(col * cellW + 8, row * cellH + cellH - 34, 86, 26);
          sctx.fillStyle = '#FACC15';
          sctx.font = 'bold 16px sans-serif';
          sctx.fillText(`${t.toFixed(1)}s`, col * cellW + 16, row * cellH + cellH - 15);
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
  for (const tmp of [tmpBedWav, tmpMixedWav, tmpMasterAudio]) {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
  console.log('Done MP4:', outMp4);
  console.log('Done Contact Sheet:', outSheet);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
