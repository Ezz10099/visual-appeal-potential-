window.moonrootReady = new Promise(resolve => {
  const canvas = document.querySelector('#arena');
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdrop = document.createElement('canvas');
  backdrop.width = canvas.width;
  backdrop.height = canvas.height;
  const bg = backdrop.getContext('2d', { alpha: false });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const ground = 127;

  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }

  // Fill each row on the logical pixel grid so sprite edges stay crisp at any display size.
  function poly(c, points, color) {
    const top = Math.floor(Math.min(...points.map(p => p[1])));
    const bottom = Math.ceil(Math.max(...points.map(p => p[1])));
    c.fillStyle = color;
    for (let y = top; y < bottom; y++) {
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 <= y + .5 && y2 > y + .5) || (y2 <= y + .5 && y1 > y + .5)) {
          cuts.push(x1 + (y + .5 - y1) * (x2 - x1) / (y2 - y1));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const left = Math.ceil(cuts[i] - .5);
        const right = Math.ceil(cuts[i + 1] - .5);
        c.fillRect(left, y, right - left, 1);
      }
    }
  }

  function disk(c, x, y, radius, color, ry = radius) {
    for (let dy = -ry; dy <= ry; dy++) {
      const dx = Math.floor(radius * Math.sqrt(1 - (dy / ry) ** 2));
      rect(c, x - dx, y + dy, 2 * dx + 1, 1, color);
    }
  }

  let seed = 137;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function tree(x, y, height, color) {
    rect(bg, x - 1, y - height + 8, 3, height - 4, color);
    for (let i = 0; i < 4; i++) {
      const tip = y - height + i * height / 7;
      const width = 3 + height / 8 + i * height / 19;
      poly(bg, [[x, tip], [x - width, tip + height * .39], [x - width / 3, tip + height * .37],
        [x, tip + height * .43], [x + width, tip + height * .40]], color);
    }
  }

  function landscape() {
    ['#151b35', '#18213c', '#1f2b48', '#263853', '#2b455b', '#355368'].forEach((c, i) => rect(bg, 0, i * 16, 240, 16, c));
    for (let i = 0; i < 51; i++) {
      rect(bg, random() * 240, 8 + random() * 62, 1, 1, i % 6 ? '#63758b' : '#a3a6a1');
    }
    disk(bg, 158, 42, 28, '#273b55');
    disk(bg, 158, 42, 23, '#425774');
    disk(bg, 158, 42, 19, '#9cb0b5');
    disk(bg, 160, 41, 17, '#c6cfbd');
    rect(bg, 143, 48, 28, 2, '#aebeb8');
    rect(bg, 151, 53, 21, 1, '#9eb1b2');
    poly(bg, [[0,83],[25,60],[45,71],[66,53],[79,69],[89,64],[113,87],[140,67],
      [161,76],[190,56],[211,74],[229,65],[240,77],[240,112],[0,112]], '#30455c');
    poly(bg, [[0,90],[24,77],[38,83],[52,70],[82,89],[105,76],[126,93],
      [153,82],[176,95],[200,72],[224,86],[240,76],[240,113],[0,113]], '#283c52');
    for (let x = 0; x < 250; x += 9) tree(x, 110 + random() * 8, 21 + random() * 35, '#22384c');
    poly(bg, [[0,113],[31,106],[80,109],[115,104],[159,112],[200,102],[240,106],[240,132],[0,132]], '#38565b');
    for (let i = 0; i < 43; i++) {
      const x = random() * 240;
      const y = 109 + random() * 16;
      rect(bg, x, y, 2 + Math.floor(random() * 10), 1, i % 4 ? '#426568' : '#627f75');
    }
    for (const [x, y, h] of [[-4,122,81], [14,115,58], [32,109,37], [229,121,77], [248,125,87], [212,111,47]]) {
      tree(x, y, h, '#172e3d');
    }
    poly(bg, [[0,122],[39,120],[69,125],[114,123],[153,121],[195,123],[240,119],[240,158],[0,158]], '#202b36');
    poly(bg, [[0,129],[36,125],[71,128],[106,125],[154,124],[190,126],[240,123],
      [240,139],[174,139],[134,143],[71,142],[19,146],[0,141]], '#384240');
    poly(bg, [[0,134],[45,130],[98,129],[151,127],[188,130],[240,127],[240,134],[195,137],
      [137,138],[66,139],[21,142],[0,140]], '#535344');
    for (let i = 0; i < 230; i++) {
      const x = random() * 240;
      const y = 128 + random() * 29;
      rect(bg, x, y, 1 + Math.floor(random() * 5), 1, ['#66634d','#424238','#2b3639','#26303a','#444942'][i % 5]);
    }
    for (let x = 3; x < 238; x += 5 + Math.floor(random() * 12)) {
      const y = 145 + random() * 12;
      poly(bg, [[x-5,y],[x-5,y-4],[x-1,y-1],[x,y-9],[x+2,y-3],[x+5,y-6],[x+5,y+1]], '#1a2932');
      if (x % 3 === 0) rect(bg,x,y-9,1,2,'#798477');
    }
  }
  landscape();

  function limb(c, a, b, width, color) {
    const length = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1;
    const x = (a[1]-b[1]) * width / (2 * length);
    const y = (b[0]-a[0]) * width / (2 * length);
    poly(c, [[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]], color);
  }

  // x, shoulder lean, compression, blade angle, arm reach, rear foot, front foot, scarf lag
  const poses = [
    [0, 56, 0, 0, -36, 7, -8, 8, 0],
    [130, 52, -2, 3, -82, 4, -6, 10, 3],
    [285, 50, -5, 5, -137, 1, -5, 12, 7],
    [350, 63, 3, 5, -110, 7, -12, 15, 12],
    [409, 89, 8, 8, -32, 14, -16, 14, 20],
    [452, 110, 10, 9, 18, 15, -17, 15, 22],
    [512, 110, 10, 9, 18, 15, -17, 15, 22],
    [620, 116, 5, 6, 44, 11, -13, 13, 16],
    [800, 114, 1, 2, 12, 9, -8, 9, 7],
    [960, 94, -2, 1, -23, 6, -5, 12, -5],
    [1120, 72, -2, 2, -39, 7, -10, 9, -2],
    [1280, 56, 0, 0, -36, 7, -8, 8, 0]
  ];

  function dancer(pose, idle = 0) {
    const [, x, lean, crouch, angle, reach, rear, front, lag] = pose;
    const y = ground - 31 + crouch + idle;
    const sx = x + lean;
    const hip = [x, y + 12];
    const arm = [sx + 4, y + 3];
    const hand = [sx + reach, y + 3 + (angle > 0 ? 8 : 0)];
    const backKnee = [x + rear / 2 - 3, ground - 11];
    const frontKnee = [x + front / 2 + 3, ground - 9];

    disk(ctx, x, ground, 17, '#313636', 3);
    limb(ctx, hip, backKnee, 8, '#161b2d');
    limb(ctx, backKnee, [x + rear, ground - 2], 6, '#24263d');
    rect(ctx, x + rear - 3, ground - 3, 9, 3, '#141b2b');
    limb(ctx, [hip[0]+2,hip[1]], frontKnee, 9, '#171d2f');
    limb(ctx, frontKnee, [x + front, ground - 2], 7, '#252b42');
    limb(ctx, frontKnee, [x + front + 1, ground - 4], 3, '#708387');
    rect(ctx, x + front - 4, ground - 3, 11, 3, '#121827');

    poly(ctx, [[sx-5,y-4],[sx-13-lag,y-1+idle],[sx-16-lag,y+6],[sx-8-lag,y+4],
      [sx-3,y+5]], '#762f52');
    poly(ctx, [[sx-5,y-4],[sx-14-lag,y-2+idle],[sx-17-lag,y+1],[sx-7-lag,y+1],
      [sx,y+2]], '#da6a73');
    poly(ctx, [[sx-7,y-4],[sx+6,y-5],[sx+9,y+5],[x+6,y+14],[x-7,y+13],[sx-9,y+5]], '#14192a');
    poly(ctx, [[sx-5,y-3],[sx+4,y-3],[sx+7,y+4],[x+4,y+10],[x-5,y+9]], '#4c7180');
    poly(ctx, [[sx-5,y-3],[sx,y-3],[x-3,y+8],[x-6,y+6]], '#80a7a3');
    rect(ctx, x-5, y+10, 10, 2, '#bc8e62');
    rect(ctx, x+2, y+10, 2, 2, '#ffe0a5');

    poly(ctx, [[sx-9,y-10],[sx-8,y-17],[sx-3,y-21],[sx+5,y-21],[sx+9,y-17],
      [sx+11,y-11],[sx+8,y-5],[sx-6,y-5]], '#171d2e');
    poly(ctx, [[sx-7,y-12],[sx-6,y-17],[sx-2,y-19],[sx+4,y-19],[sx+8,y-15],
      [sx+6,y-12],[sx+1,y-14],[sx-2,y-8],[sx-6,y-8]], '#d0bb98');
    poly(ctx, [[sx+1,y-14],[sx+7,y-15],[sx+10,y-11],[sx+7,y-7],[sx+1,y-7]], '#b36e65');
    rect(ctx, sx+6, y-13, 3, 1, '#171c28');
    rect(ctx, sx+8, y-13, 1, 1, '#fcf3bb');
    rect(ctx, sx-6, y-6, 13, 2, '#ee8f87');

    limb(ctx, arm, hand, 8, '#192437');
    limb(ctx, arm, hand, 4, '#6b8a8d');
    disk(ctx, hand[0], hand[1], 2, '#f0bc8d');
    const radians = angle * Math.PI / 180;
    const dx = Math.cos(radians), dy = Math.sin(radians);
    const tip = [hand[0] + dx * 26, hand[1] + dy * 26];
    const start = [hand[0] + dx * 4, hand[1] + dy * 4];
    limb(ctx, [hand[0]-dy*4,hand[1]+dx*4],[hand[0]+dy*4,hand[1]-dx*4], 2, '#ffc78e');
    limb(ctx, start, tip, 6, '#213749');
    limb(ctx, start, [tip[0]-dx,tip[1]-dy], 3, '#aef4d1');
    limb(ctx, [start[0]+dy,start[1]-dx], tip, 1, '#efffe8');
  }

  function guardian(recoil, flash, idle = 0) {
    const x = 172 + Math.round(recoil);
    const y = ground - 30 + idle + Math.round(recoil * .14);
    const p = (shape, color) => poly(ctx, shape.map(([a,b]) => [a+x,b+y]), color);
    disk(ctx, x, ground, 24, '#2b3030', 4);
    limb(ctx, [x-9, y+11], [x-13, ground-3], 11, '#222333');
    limb(ctx, [x+8, y+13], [x+15, ground-3], 12, '#282735');
    rect(ctx, x-19, ground-4, 13, 4, '#1a222d');
    rect(ctx, x+10, ground-4, 13, 4, '#1a222d');
    p([[-19,1],[-10,-12],[5,-15],[16,-9],[21,7],[15,17],[-14,17]], '#202638');
    p([[-18,2],[-8,-11],[4,-11],[13,-7],[9,0],[-2,7],[-13,11]], '#647271');
    p([[-13,5],[-3,-4],[9,-6],[17,1],[15,13],[4,16],[-10,14]], '#465455');
    p([[8,-5],[19,-3],[26,7],[22,15],[15,18],[10,10]], '#303942');
    p([[16,-1],[22,4],[23,8],[16,8],[12,3]], '#707d76');
    p([[-10,-10],[-9,-24],[-15,-30],[-15,-34],[-10,-30],[-4,-28],[-1,-22],
      [4,-22],[9,-27],[10,-31],[15,-32],[13,-25],[7,-19],[10,-9]], '#242c3d');
    p([[-9,-24],[-6,-19],[-3,-18],[-2,-22],[-7,-29],[-12,-30]], '#778077');
    p([[5,-21],[11,-27],[13,-29],[13,-26],[8,-20]], '#798779');
    p([[-12,-13],[-9,-20],[0,-23],[7,-18],[9,-9],[2,-5],[-8,-6]], '#526360');
    p([[-11,-13],[-8,-18],[-1,-20],[2,-14],[-3,-7],[-9,-8]], '#8a9280');
    rect(ctx, x-8, y-14, 6, 2, '#ffc17b');
    rect(ctx, x-8, y-14, 2, 1, '#fff9b0');
    disk(ctx, x-3, y+5, 7, '#4b4942');
    disk(ctx, x-3, y+5, 4, '#b8815e');
    disk(ctx, x-4, y+4, 2, '#ffe8a4');
    if (flash) {
      p([[-12,-13],[-9,-20],[-3,-17],[3,-14],[-3,-9]], '#fff5d9');
      p([[-18,1],[-8,-10],[4,-10],[-1,-3],[-10,6]], '#c5ddc6');
    }
  }

  const sparks = Array.from({ length: 27 }, (_, i) => {
    const angle = random() * Math.PI * 2;
    const speed = 18 + random() * 48;
    return [Math.cos(angle) * speed, Math.sin(angle) * speed, 1 + i % 3];
  });

  function effects(t) {
    if (t >= 390 && t < 535) {
      const fraction = Math.min(1, (t - 390) / 62);
      const alpha = Math.max(0, 1 - (t - 452) / 83);
      const center = [117, 103];
      const start = -2.15;
      const end = start + fraction * 2.37;
      const outer = [], inner = [];
      for (let a = start; a < end + .04; a += .09) {
        const width = 1 + 6 * (a - start) / 2.37;
        outer.push([center[0] + Math.cos(a) * 42, center[1] + Math.sin(a) * 33]);
        inner.unshift([center[0] + Math.cos(a) * (42-width), center[1] + Math.sin(a) * (33-width)]);
      }
      ctx.globalAlpha = Math.min(1, alpha);
      poly(ctx, outer.concat(inner), '#7cd8bb');
      if (outer.length > 3) {
        const tip = outer.at(-1);
        limb(ctx, outer.at(-3), tip, 3, '#f3ffe2');
      }
      ctx.globalAlpha = 1;
    }
    if (t < 452 || t > 860) return;
    const elapsed = (t - 452) / 408;
    if (elapsed < .15) {
      const radius = Math.round(4 + elapsed * 50);
      poly(ctx, [[152-radius,102],[149,99],[151,102-radius],[154,99],[152+radius,102],
        [155,104],[152,102+radius],[149,104]], '#f8ffcf');
    }
    for (const [vx, vy, size] of sparks) {
      const x = 152 + vx * elapsed;
      const y = 102 + vy * elapsed + elapsed * elapsed * 17;
      const amount = Math.ceil(size * (1 - elapsed));
      if (amount) rect(ctx, x, y, amount, amount, elapsed < .38 ? '#ffe7a4' : '#a5d8aa');
    }
    const dust = Math.round(elapsed * 23);
    for (const direction of [-1,1]) {
      for (let i = 0; i < 5; i++) {
        rect(ctx, 129 + direction * (dust + i * 3), 127 - Math.round(Math.sin(elapsed * Math.PI) * (i + 2)),
          3, 1, elapsed < .4 ? '#b9ab81' : '#827d61');
      }
    }
  }

  const play = document.querySelector('#strike');
  const speed = document.querySelector('#speed');
  const status = document.querySelector('#combat-status');
  const timeline = [...document.querySelectorAll('[data-phase]')];
  const pixel = document.querySelector('#pixel-study');
  const light = document.querySelector('#light-study');
  const pixelTab = document.querySelector('#pixel-tab');
  const lightTab = document.querySelector('#light-tab');
  let elapsed = null;
  let last = null;
  let frame = 0;
  let phase = '';
  let rate = 1;

  function showPhase(next, label) {
    if (phase === next) return;
    phase = next;
    status.textContent = label;
    timeline.forEach(item => item.setAttribute('aria-current', String(item.dataset.phase === next)));
  }

  function draw(now, t) {
    const idle = reduceMotion.matches ? 0 : Math.round(Math.sin(now / 280));
    const shake = !reduceMotion.matches && t !== null && t >= 452 && t < 512;
    ctx.drawImage(backdrop, 0, 0);
    ctx.save();
    if (shake) ctx.translate(t < 479 ? 2 : -1, t < 480 ? 0 : 1);
    if (!reduceMotion.matches) {
      for (let i = 0; i < 13; i++) {
        rect(ctx, 31 + (i * 43 % 192) + Math.round(Math.sin(now / 1300 + i) * 4),
          70 + (i * 17 % 55) + Math.round(Math.cos(now / 1000 + i) * 3), 1, 1, i % 3 ? '#809d8c' : '#cadca6');
      }
    }
    const recoil = t === null || t < 452 ? 0 : Math.max(0, 16 * (1 - (t - 452) / 480));
    guardian(recoil, shake, t === null ? idle : 0);
    let pose = poses[0];
    if (t !== null) for (const key of poses) {
      if (key[0] > t) break;
      pose = key;
    }
    dancer(pose, t === null ? idle : 0);
    if (t !== null) effects(t);
    ctx.restore();
  }

  function tick(now) {
    frame = 0;
    if (pixel.hidden || document.hidden) { last = null; return; }
    if (elapsed !== null && last !== null) elapsed += Math.min(45, now - last) * rate;
    last = now;
    if (elapsed !== null && elapsed >= 1280) {
      elapsed = null;
      play.textContent = 'Replay strike';
      showPhase('complete', 'Ready');
    } else if (elapsed !== null) {
      if (elapsed < 350) showPhase('windup', 'Wind-up');
      else if (elapsed < 452) showPhase('strike', 'Strike');
      else if (elapsed < 512) showPhase('impact', 'Impact');
      else showPhase('recover', 'Recovery');
    }
    draw(now, elapsed);
    if (!reduceMotion.matches || elapsed !== null) schedule();
  }

  function schedule() {
    if (!frame && !pixel.hidden && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function selectPixel(selected) {
    pixel.hidden = !selected;
    light.hidden = selected;
    pixelTab.setAttribute('aria-pressed', String(selected));
    lightTab.setAttribute('aria-pressed', String(!selected));
    if (!selected) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      elapsed = null;
      play.textContent = 'Play strike';
      showPhase('ready', 'Ready');
    }
    schedule();
  }

  pixelTab.addEventListener('click', () => selectPixel(true));
  lightTab.addEventListener('click', () => selectPixel(false));
  play.addEventListener('click', () => {
    elapsed = 0;
    last = null;
    play.textContent = 'Restart strike';
    showPhase('windup', 'Wind-up');
    schedule();
  });
  speed.addEventListener('click', () => {
    rate = rate === 1 ? .5 : 1;
    speed.setAttribute('aria-pressed', String(rate === .5));
  });
  document.addEventListener('visibilitychange', () => { last = null; schedule(); });
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', schedule);
  showPhase('ready', 'Ready');
  draw(0, null);
  schedule();
  resolve();
});
