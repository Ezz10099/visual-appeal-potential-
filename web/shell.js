const publicKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAExupyGTYM3Xn2kLZlSR6BhmcyTFzaGhukxF1W/Wm6SFqTCgsp7ogNJGEE511K6Dqn3uxFdzR219px97UJrms43w==';
const copperwoodTest = location.hostname === 'copperwood.test.local';
const repository = 'https://raw.githubusercontent.com/Ezz10099/visual-appeal-potential-/atmosphere-studio/';
const feed = repository + (copperwoodTest ? 'test-feed/' : 'feed/');
const engine = 1;
const bundled = copperwoodTest ? Number(document.documentElement.dataset.runtimeVersion) : 1;
const maxBytes = 750_000;
const stateKey = 'atmosphere.state.v1';
const frame = document.querySelector('#studio');
const panel = document.querySelector('#updates');
const status = document.querySelector('#status');
const recovery = document.querySelector('#recovery');
const check = document.querySelector('#check');
const install = document.querySelector('#install');
const previous = document.querySelector('#previous');
const objectKey = digest => 'atmosphere.object.' + digest;
let offer;
let ready = false;
let state;
const baseline = () => ({ active: null, previous: null, trial: null, look: 'ember' });
try { state = JSON.parse(localStorage.getItem(stateKey)) ?? baseline(); }
catch { state = baseline(); }

function save(next) {
  localStorage.setItem(stateKey, JSON.stringify(next));
  state = next;
}
function report(message) {
  status.textContent = message;
  const nativeBuild = document.documentElement.dataset.androidBuild;
  const suffix = nativeBuild ? ' · Android build ' + nativeBuild : '';
  document.querySelector('#version').textContent = 'Installed runtime v' + (state.active?.version ?? bundled) + suffix;
  previous.hidden = !state.previous;
}
function rollback() {
  if (!state.trial) return;
  save({ ...state, active: state.previous, previous: null, trial: null, look: state.trial.look });
}
function show() {
  if (!panel.open) panel.showModal();
}
function detachOffer() {
  offer = null;
  install.hidden = true;
}
async function boot() {
  if (state.trial?.started) {
    rollback();
    report('The trial could not start. Restored the previous runtime.');
    show();
  } else {
    report('The studio is available offline.');
  }
  if (state.trial) save({ ...state, trial: { ...state.trial, started: true } });
  let page;
  if (state.active) {
    page = localStorage.getItem(objectKey(state.active.sha256));
    if (!page || page.length > maxBytes ||
        await hash(new TextEncoder().encode(page)) !== state.active.sha256) {
      const fallback = state.previous;
      rollback();
      save({ ...state, active: fallback, previous: null, trial: null });
      report('The cached runtime could not be verified. Restored the previous runtime.');
      if (fallback) { location.reload(); return; }
      show();
    }
  }
  if (!state.active) {
    const response = await fetch('./runtime.html');
    if (!response.ok) throw Error('Bundled runtime unavailable');
    page = await response.text();
  }
  frame.srcdoc = page;
  setTimeout(() => {
    if (ready) return;
    recovery.hidden = false;
    if (state.trial) {
      rollback();
      location.reload();
    }
  }, 9000);
}
function decodeBase64(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}
async function hash(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, value => value.toString(16).padStart(2, '0')).join('');
}
async function download(path, limit) {
  const response = await fetch(new URL(path, feed), {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000)
  });
  if (!response.ok || !response.body) throw Error('Could not reach the release feed');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw Error('Release exceeds its download limit');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const output = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}
async function signedManifest(envelope) {
  const manifestBytes = decodeBase64(envelope.manifest);
  const key = await crypto.subtle.importKey('spki', decodeBase64(publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, decodeBase64(envelope.signature), manifestBytes);
  if (!valid) throw Error('Release signature was rejected');
  return JSON.parse(new TextDecoder().decode(manifestBytes));
}
async function release() {
  const metadata = JSON.parse(new TextDecoder().decode(await download('release.json', 8192)));
  // The separate test APK trusts this repository's HTTPS channel; the original APK verifies ECDSA.
  const data = copperwoodTest ? metadata : await signedManifest(metadata);
  if (data.engine !== engine || !Number.isSafeInteger(data.version) ||
      !Number.isSafeInteger(data.size) || data.size <= 0 || data.size > maxBytes ||
      typeof data.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(data.sha256)) {
    throw Error('This release is incompatible with the studio');
  }
  return data;
}
check.onclick = async () => {
  check.disabled = true;
  detachOffer();
  report(copperwoodTest ? 'Checking Copperwood Test on GitHub…' : 'Checking the signed release feed…');
  try {
    const candidate = await release();
    // A restore may leave the active runtime below an already verified release.
    if (candidate.version <= (state.active?.version ?? bundled) ||
        candidate.version < (state.highest ?? bundled)) {
      report('No newer runtime is available.');
      return;
    }
    offer = candidate;
    install.hidden = false;
    report('Runtime v' + candidate.version + ' is available · ' + Math.ceil(candidate.size / 1024) + ' KB');
  } catch (error) { report(error.message + '. The offline studio is ready.'); }
  finally { check.disabled = false; }
};
install.onclick = async () => {
  if (!offer || state.trial) return;
  install.disabled = check.disabled = previous.disabled = document.querySelector('#restore').disabled = true;
  const candidate = offer;
  try {
    report('Downloading and verifying…');
    const bytes = await download('objects/' + candidate.sha256 + '.html', candidate.size);
    if (bytes.length !== candidate.size || await hash(bytes) !== candidate.sha256) throw Error('Runtime integrity check failed');
    const page = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    localStorage.setItem(objectKey(candidate.sha256), page);
    save({ ...state, active: candidate, previous: state.active, trial: { look: state.look, started: false } });
    location.reload();
  } catch (error) {
    report(error.message + '. The installed runtime is still available.');
    install.disabled = check.disabled = previous.disabled = document.querySelector('#restore').disabled = false;
  }
};
recovery.onclick = show;
document.querySelector('#restore').onclick = () => {
  save({ ...state, active: null, previous: null, look: state.trial?.look ?? state.look, trial: null });
  location.reload();
};
previous.onclick = () => {
  save({ ...state, active: state.previous, previous: null, look: state.trial?.look ?? state.look, trial: null });
  location.reload();
};
frame.addEventListener('load', () => frame.contentWindow.postMessage({ type: 'studio-initialize', look: state.look }, '*'));
addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.origin !== 'null') return;
  switch (event.data?.type) {
    case 'studio-updates': show(); break;
    case 'studio-look':
      if (['ember', 'moon', 'ash'].includes(event.data.look)) save({ ...state, look: event.data.look });
      break;
    case 'studio-healthy':
      ready = true;
      if (state.trial) {
        save({ ...state, highest: state.active.version, trial: null });
        report('Update verified. The studio is ready offline.');
      }
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('atmosphere.object.') && ![state.active, state.previous].some(item => item && objectKey(item.sha256) === key)) localStorage.removeItem(key);
      }
      break;
  }
});
boot().catch(() => {
  recovery.hidden = false;
  report('Could not load the studio. Try restoring the bundled runtime.');
  show();
});
if (!copperwoodTest && 'serviceWorker' in navigator && location.hostname !== 'studio.atmosphere.local') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

if (location.hostname === 'studio.atmosphere.local' || copperwoodTest) document.querySelector('#android-updates').hidden = false;
