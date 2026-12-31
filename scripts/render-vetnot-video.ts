import path from 'node:path';
import fs from 'node:fs';
import { INITIAL_VETNOT_PROJECTS } from '../src/engine/projectCatalog.ts';
import { renderVetNotProjectToMp4 } from '../src/server/mp4Pipeline.ts';

async function main() {
  const idArg = process.argv.find((a) => a.startsWith('--id='))?.slice(5) ?? 'catZoomies';
  const project = INITIAL_VETNOT_PROJECTS.find((p) => p.id === idArg) ?? INITIAL_VETNOT_PROJECTS[0];
  let narrationPath: string | null = null;
  if (project.voiceoverUrl) {
    const candidate = path.resolve(process.cwd(), 'public', project.voiceoverUrl.replace(/^\/+/, ''));
    if (fs.existsSync(candidate)) narrationPath = candidate;
  }
  console.log(`Rendering Vet Not project "${project.id}" (${project.durationSec}s)...`);
  const result = await renderVetNotProjectToMp4({ project, narrationPath });
  console.log('MP4:', result.mp4Path);
  console.log('Contact Sheet:', result.contactSheetPath);
  console.log('Frames:', result.frameCount, 'Loudness:', result.measuredLufs);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
