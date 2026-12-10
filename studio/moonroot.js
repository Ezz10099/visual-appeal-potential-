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

  const impactAt = 470;
  const releaseAt = 535;
  const finishAt = 1720;
  const contact = [154, 96];
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  const mix = (a, b, weight) => a + (b - a) * weight;
  // Hip x, shoulder lean, compression, wrist x/y, blade angle, scarf lag and head turn.
  const poses = [
    [0, 56, 0, 0, 63, 99, -36, 0, 0],
    [135, 53, -3, 3, 61, 98, -76, 3, -2],
    [250, 53, -6, 5, 51, 89, -124, 8, -3],
    [345, 66, -3, 5, 64, 77, -156, 7, -2],
    [389, 82, 4, 2, 93, 78, -89, 13, 1],
    [425, 101, 9, 3, 117, 85, -42, 20, 2],
    [impactAt, 111, 9, 7, 128, 96, 0, 25, 3],
    [releaseAt, 111, 9, 7, 128, 96, 0, 25, 3],
    [625, 116, 8, 10, 134, 111, 46, 15, 4],
    [730, 111, 4, 5, 128, 109, 37, 3, 2],
    [910, 100, -2, 2, 113, 102, 26, -5, 0],
    [1090, 85, -1, 2, 97, 101, 4, -5, 0],
    [1270, 71, -1, 1, 84, 99, -21, -4, 0],
    [1460, 58, 0, 2, 70, 101, -30, -4, 0],
    [finishAt, 56, 0, 0, 63, 99, -36, 0, 0]
  ];

  const dancerRear = [[369,457,48,96,9],[747,891,96,79,5],[1006,1145,79,62,5],[1265,1435,62,48,5]];
  const dancerFront = [[241,350,64,91,7],[386,464,91,126,8],[875,1014,126,103,5],
    [1130,1274,103,82,5],[1415,1580,82,64,5]];
  const guardianRear = [[553,667,187,203,6],[1080,1320,203,187,5]];
  const guardianFront = [[690,814,159,167,5],[1240,1510,167,159,5]];

  function sample(keys, t) {
    for (let i = 1; i < keys.length; i++) {
      if (t > keys[i][0]) continue;
      const left = keys[i-1], right = keys[i];
      const fraction = clamp((t-left[0])/(right[0]-left[0]));
      const weight = t >= 345 && t < impactAt ? fraction : ease(fraction);
      return left.map((value, index) => mix(value, right[index], weight));
    }
    return keys.at(-1);
  }

  function foot(steps, t) {
    let x = steps[0][2];
    for (const [start, end, from, to, lift] of steps) {
      if (t < start) break;
      if (t < end) {
        const fraction = (t-start)/(end-start);
        return [mix(from, to, ease(fraction)), ground - Math.sin(Math.PI*fraction)*lift];
      }
      x = to;
    }
    return [x, ground];
  }

  function leg(hip, boot, face, near) {
    const ankle = [boot[0], boot[1]-3];
    const span = Math.hypot(ankle[0]-hip[0], ankle[1]-hip[1]) || 1;
    const bend = Math.sqrt(Math.max(1, 12*12 - (span/2)**2)) * face;
    const knee = [(hip[0]+ankle[0])/2 + (ankle[1]-hip[1])*bend/span,
      (hip[1]+ankle[1])/2 - (ankle[0]-hip[0])*bend/span];
    limb(ctx, hip, knee, near ? 8 : 7, near ? '#2c354c' : '#202538');
    limb(ctx, knee, ankle, 6, near ? '#465d6d' : '#29334a');
    if (near) limb(ctx, knee, [mix(knee[0], ankle[0], .72), mix(knee[1], ankle[1], .72)], 2, '#7b9b9c');
    poly(ctx, [[boot[0]-4,boot[1]-5],[boot[0]+2,boot[1]-5],[boot[0]+7,boot[1]-2],
      [boot[0]+7,boot[1]],[boot[0]-4,boot[1]]], '#11192a');
    rect(ctx,boot[0]-3,boot[1]-4,5,1,near ? '#637a85' : '#373e54');
  }

  function sword(pose) {
    const [, , , , x, y, angle] = pose;
    const a = angle * Math.PI / 180;
    const dx = Math.cos(a), dy = Math.sin(a);
    return { hand: [x,y], dx, dy, tip: [x+26*dx,y+26*dy] };
  }

  function dancer(t, idle = 0) {
    const pose = sample(poses,t);
    const [, x, lean, crouch, , , , lag, turn] = pose;
    const y = ground - 31 + crouch + idle;
    const sx = x + lean;
    const hip = [x, y + 11];
    const arm = [sx + 3, y + 2];
    const { hand, tip, dx, dy } = sword(pose);
    const back = foot(dancerRear,t);
    const front = foot(dancerFront,t);
    disk(ctx, (back[0]+front[0])/2, ground, 18, '#313636', 3);
    leg([hip[0]-3,hip[1]],back,1,false);
    leg([hip[0]+3,hip[1]],front,1,true);

    const scarfTail = [sx-18-lag, y+3+lag*.28];
    poly(ctx, [[sx-5,y-5],[sx-13-lag*.55,y-4-lag*.13],scarfTail,
      [scarfTail[0]+6,scarfTail[1]+3],[sx-10-lag*.42,y+4],[sx-3,y+5]], '#762f52');
    poly(ctx, [[sx-5,y-5],[sx-13-lag*.55,y-4-lag*.13],scarfTail,
      [scarfTail[0]+5,scarfTail[1]-1],[sx-10-lag*.36,y+1],[sx,y+1]], '#da6a73');
    const offElbow = [sx-8-lean*.62,y+8];
    const offHand = [offElbow[0]-3-lean*.32,y+11+lean*.46];
    limb(ctx,[sx-5,y-1],offElbow,7,'#24334a');
    limb(ctx,offElbow,offHand,5,'#496573');
    disk(ctx,offHand[0],offHand[1],2,'#ba8275');
    poly(ctx, [[sx-7,y-4],[sx+6,y-5],[sx+9,y+5],[x+6,y+14],[x-7,y+13],[sx-9,y+5]], '#14192a');
    poly(ctx, [[sx-5,y-3],[sx+4,y-3],[sx+7,y+4],[x+4,y+10],[x-5,y+9]], '#4c7180');
    poly(ctx, [[sx-5,y-3],[sx,y-3],[x-3,y+8],[x-6,y+6]], '#80a7a3');
    rect(ctx, x-5, y+10, 10, 2, '#bc8e62');
    rect(ctx, x+2, y+10, 2, 2, '#ffe0a5');

    const head = sx + turn;
    const hair = [head-8-lag*.22,y-11+lag*.18];
    poly(ctx, [[head-5,y-18],[head-10,y-15],hair,[hair[0]+3,hair[1]+4],[head-4,y-8]], '#9d8b73');
    poly(ctx, [[sx-9,y-10],[sx-8,y-17],[sx-3,y-21],[sx+5,y-21],[sx+9,y-17],
      [sx+11,y-11],[sx+8,y-5],[sx-6,y-5]], '#171d2e');
    poly(ctx, [[sx-7,y-12],[sx-6,y-17],[sx-2,y-19],[sx+4,y-19],[sx+8,y-15],
      [sx+6,y-12],[sx+1,y-14],[sx-2,y-8],[sx-6,y-8]], '#d0bb98');
    poly(ctx, [[sx+1,y-14],[sx+7,y-15],[sx+10,y-11],[sx+7,y-7],[sx+1,y-7]], '#b36e65');
    rect(ctx, sx+6, y-13, 3, 1, '#171c28');
    rect(ctx, sx+8, y-13, 1, 1, '#fcf3bb');
    rect(ctx, sx-6, y-6, 13, 2, '#ee8f87');

    const elbow = [mix(arm[0],hand[0],.52)-3, mix(arm[1],hand[1],.52)+5];
    limb(ctx, arm, elbow, 8, '#192437');
    limb(ctx, arm, elbow, 5, '#5a7c82');
    limb(ctx, elbow, hand, 6, '#335864');
    limb(ctx, elbow, hand, 3, '#93b0a7');
    disk(ctx, hand[0], hand[1], 2, '#f0bc8d');
    const start = [hand[0] + dx * 4, hand[1] + dy * 4];
    limb(ctx, [hand[0]-dy*4,hand[1]+dx*4],[hand[0]+dy*4,hand[1]-dx*4], 2, '#ffc78e');
    limb(ctx, start, tip, 6, '#213749');
    limb(ctx, start, [tip[0]-dx,tip[1]-dy], 3, '#aef4d1');
    limb(ctx, [start[0]+dy,start[1]-dx], tip, 1, '#efffe8');
  }

  const reactions = [
    [0,0,0,0],[impactAt,0,0,0],[releaseAt,0,0,0],[590,10,6,.34],
    [674,16,7,.42],[795,13,4,.28],[950,7,7,.15],[1090,4,4,.09],[1370,1,2,.02],[finishAt,0,0,0]
  ];

  function guardian(t, flash, idle = 0) {
    const [, recoil, drop, tilt] = sample(reactions,t);
    const front = foot(guardianFront,t);
    const back = foot(guardianRear,t);
    const x = 172 + recoil;
    const y = ground - 30 + idle + drop;
    const point = (a,b) => [x+a-b*tilt,y+b+a*tilt*.55];
    const p = (shape, color) => poly(ctx, shape.map(([a,b]) => point(a,b)), color);
    disk(ctx, (front[0]+back[0])/2, ground, 24, '#2b3030', 4);
    function rootLeg(a, boot, color) {
      const hip = point(a,13);
      const knee = [mix(hip[0],boot[0],.45)-4,mix(hip[1],boot[1],.50)];
      limb(ctx,hip,knee,11,color);
      limb(ctx,knee,[boot[0],boot[1]-3],9,color);
      rect(ctx,boot[0]-6,boot[1]-4,13,4,'#1a222d');
      rect(ctx,boot[0]-5,boot[1]-4,7,1,'#566765');
    }
    rootLeg(8,back,'#303441');
    rootLeg(-9,front,'#414b52');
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
    p([[-8,-14],[-2,-14],[-2,-12],[-8,-12]],'#ffc17b');
    p([[-8,-14],[-6,-14],[-6,-13],[-8,-13]],'#fff9b0');
    const lamp = point(-3,5);
    disk(ctx, ...lamp, 7, '#4b4942');
    disk(ctx, ...lamp, 4, '#b8815e');
    disk(ctx, lamp[0]-1,lamp[1]-1,2,'#ffe8a4');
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
    if (t >= 391 && t < 610) {
      const at = Math.min(t,impactAt);
      const outer = [];
      const inner = [];
      for (let time = Math.max(365,at-66); time < at; time += 5) {
        const blade = sword(sample(poses,time));
        outer.push(blade.tip);
        inner.unshift([blade.tip[0]-blade.dx*5,blade.tip[1]-blade.dy*5]);
      }
      outer.push(sword(sample(poses,at)).tip);
      ctx.globalAlpha = t <= impactAt ? .86 : .86 * (1 - (t-impactAt)/140);
      poly(ctx,outer.concat(inner),'#8ce7c7');
      if (outer.length >= 2) limb(ctx,outer.at(-2),outer.at(-1),2,'#ebffdb');
      ctx.globalAlpha = 1;
    }
    if (t < impactAt || t > 890) return;
    const elapsed = (t - impactAt) / (890-impactAt);
    const [cx, cy] = contact;
    if (elapsed < .16) {
      const radius = Math.round(2 + elapsed * 67);
      poly(ctx, [[cx-radius,cy],[cx-2,cy-2],[cx+1,cy-radius],[cx+2,cy-2],
        [cx+radius,cy],[cx+2,cy+2],[cx,cy+radius],[cx-2,cy+2]], '#f8ffcf');
    }
    for (const [vx, vy, size] of sparks) {
      const x = cx + vx * elapsed;
      const y = cy + vy * elapsed + elapsed * elapsed * 17;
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
  const effectsToggle = document.querySelector('#effects');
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
  let effectsOn = true;

  function showPhase(next, label) {
    if (phase === next) return;
    phase = next;
    status.textContent = label;
    timeline.forEach(item => item.setAttribute('aria-current', String(item.dataset.phase === next)));
  }

  function draw(now, t) {
    const idle = reduceMotion.matches ? 0 : Math.round(Math.sin(now / 280));
    const hit = t !== null && t >= impactAt && t < releaseAt;
    const shake = effectsOn && !reduceMotion.matches && hit;
    ctx.drawImage(backdrop, 0, 0);
    ctx.save();
    if (shake) ctx.translate(t < 479 ? 2 : -1, t < 480 ? 0 : 1);
    if (!reduceMotion.matches) {
      for (let i = 0; i < 13; i++) {
        rect(ctx, 31 + (i * 43 % 192) + Math.round(Math.sin(now / 1300 + i) * 4),
          70 + (i * 17 % 55) + Math.round(Math.cos(now / 1000 + i) * 3), 1, 1, i % 3 ? '#809d8c' : '#cadca6');
      }
    }
    guardian(t ?? 0, effectsOn && hit, t === null ? idle : 0);
    dancer(t ?? 0, t === null ? -idle : 0);
    if (effectsOn && t !== null) effects(t);
    ctx.restore();
  }

  function tick(now) {
    frame = 0;
    if (pixel.hidden || document.hidden) { last = null; return; }
    if (elapsed !== null && last !== null) elapsed += Math.min(45, now - last) * rate;
    last = now;
    if (elapsed !== null && elapsed >= finishAt) {
      elapsed = null;
      play.textContent = 'Replay strike';
      showPhase('complete', 'Ready');
    } else if (elapsed !== null) {
      if (elapsed < 345) showPhase('windup', 'Wind-up');
      else if (elapsed < impactAt) showPhase('strike', 'Strike');
      else if (elapsed < releaseAt) showPhase('impact', 'Impact');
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
  effectsToggle.addEventListener('click', () => {
    effectsOn = !effectsOn;
    effectsToggle.setAttribute('aria-pressed', String(effectsOn));
    effectsToggle.textContent = effectsOn ? 'Effects on' : 'Effects off';
    schedule();
  });
  document.addEventListener('visibilitychange', () => { last = null; schedule(); });
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', schedule);
  showPhase('ready', 'Ready');
  draw(0, null);
  schedule();
  resolve();
});
