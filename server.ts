import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { analyzeAudioWithFfmpeg, renderVetNotProjectToMp4, slugifyTurkish } from './src/server/mp4Pipeline.ts';
import { buildStandaloneHtmlString } from './src/server/standaloneBuilder.ts';
import { INITIAL_VETNOT_PROJECTS, VetNotProject } from './src/engine/projectCatalog.ts';
import { validateProjectSceneIntegrity } from './src/engine/semanticSceneResolver.ts';
import { DEFAULT_SUBTITLE_SETTINGS, SubtitleSettings } from './src/engine/subtitleEngine.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.static(path.resolve(process.cwd(), 'public')));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, studio: 'Vet Not v3.7' });
  });

  app.get('/api/ready-mp4', (req, res) => {
    const title = typeof req.query.title === 'string' ? req.query.title : '';
    if (!title.trim()) return res.json({ ready: false });
    const fileName = `vet-not-${slugifyTurkish(title)}.mp4`;
    const publicDir = path.resolve(process.cwd(), 'public');
    const filePath = path.join(publicDir, fileName);
    if (!fs.existsSync(filePath)) return res.json({ ready: false });
    const stat = fs.statSync(filePath);
    res.json({
      ready: true,
      fileName,
      sizeBytes: stat.size,
      sizeMb: Number((stat.size / (1024 * 1024)).toFixed(2)),
      mp4Url: `/${fileName}`,
      downloadUrl: `/api/download-mp4?file=${encodeURIComponent(fileName)}`,
    });
  });

  app.get('/api/download-mp4', (req, res) => {
    const rawFile = typeof req.query.file === 'string' ? req.query.file : '';
    const safeName = path.basename(rawFile).replace(/[^a-zA-Z0-9._-]/g, '');
    if (!safeName.endsWith('.mp4')) {
      return res.status(400).json({ error: 'Geçersiz MP4 dosya adı.' });
    }
    const publicDir = path.resolve(process.cwd(), 'public');
    const target = path.resolve(publicDir, safeName);
    if (!target.startsWith(publicDir + path.sep) || !fs.existsSync(target)) {
      return res.status(404).json({ error: 'MP4 dosyası bulunamadı.' });
    }

    const stat = fs.statSync(target);
    if (req.query.meta === '1') {
      return res.json({
        fileName: safeName,
        sizeBytes: stat.size,
      });
    }

    if (req.query.start !== undefined && req.query.end !== undefined) {
      const start = Number.parseInt(String(req.query.start), 10);
      const requestedEnd = Number.parseInt(String(req.query.end), 10);
      if (
        !Number.isFinite(start) ||
        !Number.isFinite(requestedEnd) ||
        start < 0 ||
        start >= stat.size ||
        requestedEnd < start
      ) {
        return res.status(400).json({ error: 'Geçersiz bayt aralığı.' });
      }
      const maxChunkBytes = 16 * 1024 * 1024;
      const end = Math.min(stat.size - 1, requestedEnd, start + maxChunkBytes - 1);
      const chunkLength = end - start + 1;

      res.status(200);
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', String(chunkLength));
      res.setHeader('X-Total-Size', String(stat.size));
      res.setHeader('Cache-Control', 'no-store');
      const stream = fs.createReadStream(target, { start, end });
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
        else res.destroy();
      });
      stream.pipe(res);
      return;
    }

    res.download(target, safeName);
  });

  app.post('/api/analyze-audio', async (req, res) => {
    try {
      const { fileName, base64 } = req.body as { fileName?: string; base64?: string };
      if (!fileName || !base64) {
        return res.status(400).json({ error: 'fileName ve base64 gereklidir.' });
      }
      const cleanName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
      const uploadDir = path.resolve(process.cwd(), 'public/uploads');
      fs.mkdirSync(uploadDir, { recursive: true });
      const targetPath = path.join(uploadDir, cleanName);
      const raw = base64.includes(',') ? base64.split(',')[1] : base64;
      fs.writeFileSync(targetPath, Buffer.from(raw, 'base64'));

      const analysis = await analyzeAudioWithFfmpeg(targetPath);
      res.json({
        ...analysis,
        audioUrl: `/uploads/${cleanName}`,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Ses analizi başarısız.' });
    }
  });

  app.post('/api/render-mp4', async (req, res) => {
    try {
      const { project, subtitleSettings, narrationPath, draft720p, audioMix } = req.body as {
        project?: VetNotProject;
        subtitleSettings?: SubtitleSettings;
        narrationPath?: string | null;
        draft720p?: boolean;
        audioMix?: {
          narrationVolume?: number;
          musicEnabled?: boolean;
          musicVolume?: number;
          foleyEnabled?: boolean;
          foleyVolume?: number;
        };
      };
      const resolvedProject = project ?? INITIAL_VETNOT_PROJECTS[0];
      if (
        !resolvedProject ||
        typeof resolvedProject !== 'object' ||
        typeof resolvedProject.script !== 'string' ||
        !Array.isArray(resolvedProject.scenes)
      ) {
        return res.status(400).json({ error: 'Geçersiz proje verisi.' });
      }

      const integrity = validateProjectSceneIntegrity(resolvedProject);
      const warnings = integrity.issues.filter((i) => i.severity === 'warning');
      const errors = integrity.issues.filter((i) => i.severity === 'error');

      if (warnings.length > 0) {
        console.warn(
          `[VetNot][Integrity] "${resolvedProject.id}" skor=${integrity.score}, ${warnings.length} uyarı:`,
          warnings.map((w) => `[${w.code}:${w.sceneId}] ${w.message}`)
        );
      }
      if (!integrity.isValid) {
        console.error(
          `[VetNot][Integrity] "${resolvedProject.id}" render engellendi (${errors.length} hata):`,
          errors.map((e) => `[${e.code}:${e.sceneId}] ${e.message}`)
        );
        return res.status(422).json({
          error: 'Anlatım–sahne bütünlük kontrolü başarısız oldu.',
          integrity,
          errors,
          warnings,
        });
      }

      const resolvedSubtitles = subtitleSettings ?? DEFAULT_SUBTITLE_SETTINGS;

      let safeNarrationPath: string | null = null;
      if (narrationPath && typeof narrationPath === 'string') {
        const publicRoot = path.resolve(process.cwd(), 'public');
        const uploadsRoot = path.resolve(publicRoot, 'uploads');
        const rel = narrationPath.replace(/^\/+/, '');
        const directPublicCandidate = path.resolve(publicRoot, rel);
        const uploadsCandidate = path.resolve(uploadsRoot, path.basename(narrationPath));
        if (directPublicCandidate.startsWith(publicRoot + path.sep) && fs.existsSync(directPublicCandidate)) {
          safeNarrationPath = directPublicCandidate;
        } else if (uploadsCandidate.startsWith(uploadsRoot + path.sep) && fs.existsSync(uploadsCandidate)) {
          safeNarrationPath = uploadsCandidate;
        }
      }

      const result = await renderVetNotProjectToMp4({
        project: resolvedProject,
        subtitleSettings: resolvedSubtitles,
        narrationPath: safeNarrationPath,
        draft720p: Boolean(draft720p),
        audioMix,
      });
      res.json({
        ...result,
        downloadUrl: `/api/download-mp4?file=${encodeURIComponent(path.basename(result.mp4Path))}`,
        integrity,
        warnings,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'MP4 üretimi başarısız.' });
    }
  });

  app.post('/api/export-html', async (req, res) => {
    try {
      const { project, subtitleSettings } = req.body as {
        project?: VetNotProject;
        subtitleSettings?: SubtitleSettings;
      };
      const resolvedProject = project ?? INITIAL_VETNOT_PROJECTS[0];
      const resolvedSubtitles = subtitleSettings ?? DEFAULT_SUBTITLE_SETTINGS;
      const html = await buildStandaloneHtmlString(resolvedProject, resolvedSubtitles);
      res.json({
        fileName: `${resolvedProject.id}-standalone.html`,
        html,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'HTML dışa aktarımı başarısız.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vet Not Stüdyosu hazır: http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
