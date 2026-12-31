import { INITIAL_VETNOT_PROJECTS } from '../src/engine/projectCatalog.ts';
import { writeStandaloneBundle } from '../src/server/standaloneBuilder.ts';

async function main() {
  const idArg = process.argv.find((a) => a.startsWith('--id='))?.slice(5) ?? 'catZoomies';
  const project = INITIAL_VETNOT_PROJECTS.find((p) => p.id === idArg) ?? INITIAL_VETNOT_PROJECTS[0];
  const { htmlPath, qcPath } = await writeStandaloneBundle(project);
  console.log(`Built standalone offline HTML: ${htmlPath}`);
  console.log(`QC report: ${qcPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
