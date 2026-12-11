// Run from the repository root. Publish the manifest and its object in one commit.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [versionArg, runtime] = process.argv.slice(2);
const version = Number(versionArg);
if (!runtime || !Number.isSafeInteger(version) || version < 7)
  throw Error('Usage: node scripts/build-test-feed.mjs VERSION RUNTIME_HTML');
const bytes = await readFile(runtime);
if (!bytes.length || bytes.length > 750000) throw Error('Runtime exceeds the shell download limit');
const sha256 = createHash('sha256').update(bytes).digest('hex');
const path = 'test-feed/release.json';
let prior;
try { prior = JSON.parse(await readFile(path, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
if (prior && (version < prior.version || (version === prior.version && sha256 !== prior.sha256)))
  throw Error('Use a new version for a changed runtime');
await mkdir('test-feed/objects', { recursive: true });
await writeFile('test-feed/objects/' + sha256 + '.html', bytes);
await writeFile(path, JSON.stringify({ engine: 1, version, size: bytes.length, sha256 }, null, 2) + '\n');
