import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { getCanvasDimensions } from '../engine/brandPalette.ts';
import { VetNotProject } from '../engine/projectCatalog.ts';
import { DEFAULT_SUBTITLE_SETTINGS, SubtitleSettings } from '../engine/subtitleEngine.ts';

export async function buildStandaloneHtmlString(
  project: VetNotProject,
  subtitleSettings: SubtitleSettings = DEFAULT_SUBTITLE_SETTINGS
): Promise<string> {
  const dims = getCanvasDimensions(project.aspectRatio);
  const isWide = project.aspectRatio === '16:9';
  const entryCode = `
    import { buildMasterTimeline, renderVetNotFrame } from '${path.resolve(process.cwd(), 'src/engine/sceneRenderer.ts').replace(/\\/g, '/')}';
    import { synthesizeVetNotBedStereo, encodeStereoWav } from '${path.resolve(process.cwd(), 'src/engine/audioSynthesis.ts').replace(/\\/g, '/')}';

    const PROJECT = ${JSON.stringify(project)};
    const SUBTITLE = ${JSON.stringify(subtitleSettings)};
    const timeline = buildMasterTimeline(PROJECT);

    const canvas = document.getElementById('stage');
    const ctx = canvas.getContext('2d');
    const playBtn = document.getElementById('playBtn');
    const seekEl = document.getElementById('seek');
    const timeLabel = document.getElementById('timeLabel');

    let playing = false;
    let currentTime = 0;
    let lastRaf = 0;
    let audioEl = null;

    function ensureAudio() {
      if (audioEl) return audioEl;
      const { left, right } = synthesizeVetNotBedStereo(timeline, PROJECT.mood, 44100, false);
      const wav = encodeStereoWav(left, right, 44100);
      const blob = new Blob([wav], { type: 'audio/wav' });
      audioEl = new Audio(URL.createObjectURL(blob));
      return audioEl;
    }

    function draw(t) {
      currentTime = Math.max(0, Math.min(timeline.durationSec, t));
      renderVetNotFrame(ctx, PROJECT, timeline, currentTime, SUBTITLE);
      seekEl.value = String((currentTime / timeline.durationSec) * 100);
      timeLabel.textContent = currentTime.toFixed(1) + 's / ' + timeline.durationSec.toFixed(1) + 's';
    }

    function tick(now) {
      if (!playing) return;
      const dt = lastRaf ? (now - lastRaf) / 1000 : 0;
      lastRaf = now;
      if (currentTime + dt >= timeline.durationSec) {
        playing = false;
        playBtn.textContent = 'Oynat';
        draw(0);
        return;
      }
      draw(currentTime + dt);
      requestAnimationFrame(tick);
    }

    playBtn.addEventListener('click', () => {
      const audio = ensureAudio();
      if (playing) {
        playing = false;
        audio.pause();
        playBtn.textContent = 'Oynat';
      } else {
        playing = true;
        audio.currentTime = currentTime;
        audio.play().catch(() => {});
        lastRaf = 0;
        playBtn.textContent = 'Duraklat';
        requestAnimationFrame(tick);
      }
    });

    seekEl.addEventListener('input', (e) => {
      const pct = Number(e.target.value) / 100;
      const nextT = pct * timeline.durationSec;
      if (audioEl) audioEl.currentTime = nextT;
      draw(nextT);
    });

    draw(0);
  `;

  const bundled = await esbuild.build({
    stdin: {
      contents: entryCode,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    target: ['es2020'],
  });

  const jsCode = bundled.outputFiles[0]?.text ?? '';

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Vet Not — ${project.title.replace(/</g, '&lt;')}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: #0B2F3A;
      color: #FFFDF7;
      font-family: "Noto Sans", "DejaVu Sans", system-ui, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      gap: 14px;
    }
    .frame {
      ${isWide ? 'width: min(92vw, 1120px); aspect-ratio: 16 / 9;' : 'height: min(80vh, 840px); aspect-ratio: 9 / 16;'}
      border-radius: 20px;
      overflow: hidden;
      border: 3px solid #159A8C;
      box-shadow: 0 20px 50px rgba(0,0,0,0.45);
      background: #FFF8E6;
    }
    canvas { width: 100%; height: 100%; display: block; }
    .controls {
      width: ${isWide ? 'min(92vw, 1120px)' : 'min(92vw, 470px)'};
      display: flex;
      align-items: center;
      gap: 12px;
      background: #143E4B;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid #159A8C;
    }
    button {
      background: #0F766E;
      color: #fff;
      border: none;
      padding: 8px 16px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
    }
    input[type="range"] { flex: 1; accent-color: #FACC15; }
    .time { font-variant-numeric: tabular-nums; font-size: 13px; color: #A7F3D0; min-width: 96px; text-align: right; }
  </style>
</head>
<body>
  <div class="frame">
    <canvas id="stage" width="${dims.width}" height="${dims.height}"></canvas>
  </div>
  <div class="controls">
    <button id="playBtn" type="button">Oynat</button>
    <input id="seek" type="range" min="0" max="100" step="0.1" value="0" />
    <span class="time" id="timeLabel">0.0s</span>
  </div>
  <script>${jsCode}</script>
</body>
</html>`;
}

export async function writeStandaloneBundle(
  project: VetNotProject,
  subtitleSettings: SubtitleSettings = DEFAULT_SUBTITLE_SETTINGS
): Promise<{ htmlPath: string; qcPath: string }> {
  const html = await buildStandaloneHtmlString(project, subtitleSettings);
  const distDir = path.resolve(process.cwd(), 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const htmlPath = path.join(distDir, `${project.id}-standalone.html`);
  const qcPath = path.join(distDir, `${project.id}-qc.json`);
  fs.writeFileSync(htmlPath, html, 'utf8');
  fs.writeFileSync(
    qcPath,
    JSON.stringify(
      {
        projectId: project.id,
        title: project.title,
        durationSec: project.durationSec,
        subtitleSettings,
        externalAssets: 0,
        offlineReady: true,
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );
  return { htmlPath, qcPath };
}
