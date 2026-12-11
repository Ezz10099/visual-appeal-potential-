import {writeFile} from 'node:fs/promises';

const {COPPERWOOD_ANDROID_SIGNER, ATMOSPHERE_APK_KEYSTORE, COPPERWOOD_KEYSTORE_PASSWORD_FILE} = process.env;
if (!COPPERWOOD_ANDROID_SIGNER) throw Error('Set the Copperwood Android repository secret before building.');
let bundle;
try { bundle = JSON.parse(COPPERWOOD_ANDROID_SIGNER); }
catch { throw Error('Invalid Copperwood Android signer bundle'); }
if (typeof bundle.keystore !== 'string' || !bundle.keystore || typeof bundle.password !== 'string' || !bundle.password)
  throw Error('Incomplete Copperwood Android signer bundle');
await writeFile(ATMOSPHERE_APK_KEYSTORE, Buffer.from(bundle.keystore, 'base64'), {mode:0o600, flag:'wx'});
await writeFile(COPPERWOOD_KEYSTORE_PASSWORD_FILE, bundle.password + '\n', {mode:0o600, flag:'wx'});
