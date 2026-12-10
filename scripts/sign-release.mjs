import { createHash, sign } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [versionArg, path, keyPath] = process.argv.slice(2);
const version = Number(versionArg);
if (!Number.isSafeInteger(version) || version <= 1 || !path || !keyPath) {
  throw new Error('Usage: node scripts/sign-release.mjs VERSION RUNTIME_HTML PRIVATE_KEY_PATH');
}
const bytes = await readFile(path);
if (!bytes.length || bytes.length > 750_000) throw new Error('Runtime exceeds the shell size limit');
const sha256 = createHash('sha256').update(bytes).digest('hex');
const manifest = Buffer.from(JSON.stringify({ engine: 1, version, size: bytes.length, sha256 }));
const signature = sign('sha256', manifest, { key: await readFile(keyPath), dsaEncoding: 'ieee-p1363' });
await mkdir('feed/objects', { recursive: true });
await writeFile('feed/objects/' + sha256 + '.html', bytes);
await writeFile('feed/release.json', JSON.stringify({
  manifest: manifest.toString('base64'), signature: signature.toString('base64')
}, null, 2) + '\n');
