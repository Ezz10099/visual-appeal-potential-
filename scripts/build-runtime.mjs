import { readFile, writeFile } from 'node:fs/promises';

const art = await readFile('studio/observatory.webp');
const forest = await readFile('studio/copperwood.webp');
const duelist = await readFile('studio/fox-duelist.webp');
const template = await readFile('studio/runtime.html', 'utf8');
const spriteStudy = await readFile('studio/copperwood-sprites.js', 'utf8');
const pixelStudy = await readFile('studio/moonroot.js', 'utf8');
const runtime = template.replace('__ART__', 'data:image/webp;base64,' + art.toString('base64'))
  .replace('__DUELIST__', 'data:image/webp;base64,' + duelist.toString('base64'))
  .replace('__FOREST__', 'data:image/webp;base64,' + forest.toString('base64'))
  .replace('__COPPERWOOD_SPRITES__', () => spriteStudy)
  .replace('__PIXEL_STUDY__', () => pixelStudy);
await writeFile(process.argv[2] ?? 'web/runtime.html', runtime);
