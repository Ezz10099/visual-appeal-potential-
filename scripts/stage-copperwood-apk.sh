#!/usr/bin/env bash
set -euo pipefail
version="$1"
apk="$2"
[[ "$version" =~ ^[1-9][0-9]{0,8}$ ]]
tools="${ANDROID_SDK_ROOT:?}/build-tools/35.0.0"
signer="$("$tools/apksigner" verify --print-certs "$apk" | awk '/Signer #1 certificate SHA-256 digest:/ {print $NF}')"
[[ "$signer" == 9387b99e9c7593ee6f19e9db60f43e2d1aada0ea435f9ef5ad1b855f5ec36c09 ]]
badging="$("$tools/aapt2" dump badging "$apk")"
[[ "$badging" == *"package: name='studio.atmosphere.copperwoodtest' versionCode='$version'"* ]]
node --input-type=module - "$version" "$apk" <<'JS'
import {createHash} from 'node:crypto';
import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
const version = Number(process.argv[2]);
const apk = await readFile(process.argv[3]);
if (!apk.length || apk.length > 25*1024*1024) throw Error('APK exceeds update limit');
const sha256 = createHash('sha256').update(apk).digest('hex');
const dir = 'test-feed/android';
const path = dir + '/release.json';
await mkdir(dir, {recursive:true});
let prior;
try { prior = JSON.parse(await readFile(path, 'utf8')); }
catch (e) { if (e.code !== 'ENOENT') throw e; }
if (prior && (prior.version > version || (prior.version === version && prior.sha256 !== sha256)))
  throw Error('Use a higher Android build number');
await writeFile(dir+'/'+sha256+'.apk',apk);
await writeFile(path+'.tmp', JSON.stringify({version, size:apk.length, sha256},null,2)+'\n');
await rename(path+'.tmp',path);
JS
