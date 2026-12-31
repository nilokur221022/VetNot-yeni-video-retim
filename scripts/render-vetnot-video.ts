import path from 'node:path';
import fs from 'node:fs';
import { INITIAL_VETNOT_PROJECTS } from '../src/engine/projectCatalog.ts';
import { validateProjectSceneIntegrity } from '../src/engine/semanticSceneResolver.ts';
import { renderVetNotProjectToMp4 } from '../src/server/mp4Pipeline.ts';

async function main() {
  const idArg = process.argv.find((a) => a.startsWith('--id='))?.slice(5) ?? 'catZoomies';
  const project = INITIAL_VETNOT_PROJECTS.find((p) => p.id === idArg) ?? INITIAL_VETNOT_PROJECTS[0];

  const integrity = validateProjectSceneIntegrity(project);
  const warnings = integrity.issues.filter((i) => i.severity === 'warning');
  const errors = integrity.issues.filter((i) => i.severity === 'error');

  if (warnings.length > 0) {
    console.warn(`[VetNot][Integrity] "${project.id}" skor=${integrity.score}, ${warnings.length} uyarı:`);
    for (const w of warnings) {
      console.warn(`  - [${w.code}:${w.sceneId}] ${w.message} (Öneri: ${w.suggestion})`);
    }
  }
  if (!integrity.isValid) {
    console.error(`[VetNot][Integrity] "${project.id}" render engellendi (${errors.length} hata):`);
    for (const e of errors) {
      console.error(`  - [${e.code}:${e.sceneId}] ${e.message} (Öneri: ${e.suggestion})`);
    }
    process.exit(1);
  }

  let narrationPath: string | null = null;
  if (project.voiceoverUrl) {
    const publicRoot = path.resolve(process.cwd(), 'public');
    const candidate = path.resolve(publicRoot, project.voiceoverUrl.replace(/^\/+/, ''));
    if (candidate.startsWith(publicRoot + path.sep) && fs.existsSync(candidate)) {
      narrationPath = candidate;
    }
  }
  console.log(`Rendering Vet Not project "${project.id}" (${project.durationSec}s, bütünlük skoru: ${integrity.score}/100)...`);
  const result = await renderVetNotProjectToMp4({ project, narrationPath });
  console.log('MP4:', result.mp4Path);
  console.log('Contact Sheet:', result.contactSheetPath);
  console.log('Frames:', result.frameCount, 'Loudness:', result.measuredLufs);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
