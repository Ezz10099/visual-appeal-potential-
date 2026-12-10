import { readFile, writeFile } from 'node:fs/promises';

const art = await readFile('studio/observatory.webp');
const template = await readFile('studio/runtime.html', 'utf8');
await writeFile('web/runtime.html', template.replace('__ART__', 'data:image/webp;base64,' + art.toString('base64')));
