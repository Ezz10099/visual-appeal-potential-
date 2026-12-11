window.moonrootReady = new Promise((resolve, reject) => {
  const canvas = document.querySelector('#arena');
  const view = canvas.getContext('2d', { alpha: false });
  const sprites = document.createElement('canvas');
  sprites.width = 240;
  sprites.height = 158;
  const ctx = sprites.getContext('2d');
  const backdrop = document.querySelector('#copperwood-art');
  const duelist = document.querySelector('#duelist-art');
  // Compose the original stage at 2x so fine mask, cloth and blade pixels survive.
  view.setTransform(2, 0, 0, 2, 0, 0);
  const sceneFootY = 208;
  view.imageSmoothingEnabled = false;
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

  function limb(c, a, b, width, color) {
    const length = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1;
    const x = (a[1]-b[1]) * width / (2 * length);
    const y = (b[0]-a[0]) * width / (2 * length);
    poly(c, [[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]], color);
  }

  const impactAt = 470;
  const releaseAt = 535;
  const finishAt = 1720;
  const contact = [147, 96];
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  const mix = (a, b, weight) => a + (b - a) * weight;
  // Hip x, shoulder lean, compression, wrist x/y, blade angle, scarf lag and head turn.
  const poses = [
    [0, 69, 0, 0, 77, 99, 36, 0, 0],
    [135, 63, -3, 3, 66, 98, -55, 3, -2],
    [250, 61, -6, 5, 59, 89, -124, 8, -3],
    [345, 71, -3, 5, 70, 77, -156, 7, -2],
    [389, 82, 4, 2, 93, 78, -89, 13, 1],
    [425, 101, 9, 3, 117, 85, -42, 20, 2],
    [impactAt, 111, 9, 7, 121, 96, 0, 18, 3],
    [releaseAt, 111, 9, 7, 121, 96, 0, 18, 3],
    [625, 109, 8, 10, 125, 111, 46, 13, 4],
    [730, 105, 4, 5, 121, 109, 37, 3, 2],
    [910, 100, -2, 2, 113, 102, 26, -5, 0],
    [1090, 85, -1, 2, 97, 101, 4, -5, 0],
    [1270, 71, -1, 1, 84, 99, -21, -4, 0],
    [1460, 68, 0, 2, 78, 101, 24, -4, 0],
    [finishAt, 69, 0, 0, 77, 99, 36, 0, 0]
  ];

  const dancerRear = [[369,457,60,91,9],[747,891,91,80,5],[1006,1145,80,67,5],[1265,1435,67,60,5]];
  const dancerFront = [[241,350,79,91,7],[386,464,91,119,8],[875,1014,119,103,5],
    [1130,1274,103,90,5],[1415,1580,90,79,5]];
  const guardianRear = [[553,667,180,197,6],[1080,1320,197,180,5]];
  const guardianFront = [[690,814,152,160,5],[1240,1510,160,152,5]];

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

  function runFeet(progress, facing, stride, power) {
    const angle = progress * Math.PI * 2;
    return [
      [-facing * Math.sin(angle) * stride * power, -Math.max(0, Math.cos(angle)) * 9 * power],
      [facing * Math.sin(angle) * stride * power, -Math.max(0, -Math.cos(angle)) * 9 * power]
    ];
  }

  function dancer(t, idle = 0, running = null, now = 0) {
    const pose = running
      ? [0,69,9*running.power,0,77+4*running.power,96,128,10*running.power,2]
      : sample(poses,t);

    const [, x, lean, crouch, , , , lag, turn] = pose;
    const y = ground - 31 + crouch + idle;
    const sx = x + lean;
    const hip = [x, y + 11];
    const arm = [sx + 3, y + 2];
    const { hand, tip, dx, dy } = sword(pose);
    const [rearOffset, frontOffset] = running ? runFeet(running.cycle,1,10,running.power) : [[0,0],[0,0]];
    const back = running ? [64+rearOffset[0],ground+rearOffset[1]] : foot(dancerRear,t);
    const front = running ? [76+frontOffset[0],ground+frontOffset[1]] : foot(dancerFront,t);

    disk(ctx, (back[0]+front[0])/2, ground, 18, '#313636', 3);
    leg([hip[0]-3,hip[1]],back,1,false);
    leg([hip[0]+3,hip[1]],front,1,true);

    const drift = reduceMotion.matches ? 0 : Math.sin(now / 220) * 2;
    const scarfTail = [sx-18-lag, y+3+lag*.28+drift];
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
    rect(ctx, sx-5, y-17, 3, 2, '#e7d3a1');
    rect(ctx, sx-6, y+3, 2, 4, '#a6d2c1');
    rect(ctx, sx+2, y+5, 4, 2, '#90b7a8');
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

  function guardian(t, flash, idle = 0, running = null, now = 0) {
    const [, recoil, drop, tilt] = sample(reactions,t);
    const [frontOffset, rearOffset] = running ? runFeet(running.cycle,-1,9,running.power) : [[0,0],[0,0]];
    const front = running ? [153+frontOffset[0],ground+frontOffset[1]] : foot(guardianFront,t);
    const back = running ? [179+rearOffset[0],ground+rearOffset[1]] : foot(guardianRear,t);
    const x = 165 + recoil - (running ? 4 * running.power : 0);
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
    disk(ctx, lamp[0]-1,lamp[1]-1,2,Math.sin(now / 180) > .4 ? '#fff4bd' : '#ffe8a4');
    p([[-14,4],[-10,3],[-11,6],[-14,7]],'#91a08b');
    p([[4,8],[9,6],[7,11],[3,13]],'#778a79');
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

  function effects(t, legacyTrail) {
    if (legacyTrail && t >= 391 && t < 610) {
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

  const newArt = createCopperwoodSprites({ctx,rect,poly,disk,limb,ground,foot,sample,sword,
    poses,reactions,dancerRear,dancerFront,guardianRear,guardianFront,contact,impactAt});
  const artSwitch = document.querySelector('#sprite-pass');
  const artNames = ['Fox duelist', 'Hand-drawn', 'Original'];
  let artIndex = 0;

  // The atlas uses a fixed foot-line. Frames 0–19 form one breathing cycle;
  // the remaining drawings are individually keyed to the encounter clock.
  const [stride, passing, raised, contactPose, swept, gather, drive, low, guard] =
    [20, 21, 22, 23, 24, 25, 26, 27, 28];
  const attackDrawings = [
    [0, 0], [65, gather], [180, raised], [374, drive], [432, contactPose],
    [565, swept], [640, low], [830, swept], [985, guard], [1300, 0]
  ];
  function drawDuelist(t, gait, travel, now, shakeX) {
    let cell;
    let x = 69 + (travel - 1) * 100;
    let lift = 0;
    let height = 81;
    if (gait) {
      const phase = gait.cycle % 1;
      cell = phase < .5 ? stride : passing;
      lift = Math.sin(phase * Math.PI * 2) ** 2 * 2.6 * gait.power;
      if (gait.power < .24 && travel > .95) cell = 0;
    } else if (t === null) {
      cell = reduceMotion.matches ? 0 : Math.floor(now / 110) % 20;
    } else {
      const pose = sample(poses, t);
      x = pose[1];
      cell = 0;
      for (const [time, drawing] of attackDrawings) {
        if (t < time) break;
        cell = drawing;
      }
      // Settle into the loaded and recovery drawings while keeping the soles down.
      if (cell === gather || cell === raised || cell === guard) height -= pose[3] * .3;
    }
    const scale = 1.14;
    const left = -32 + shakeX + (x - 48) * scale;
    const footY = sceneFootY - lift * scale;
    view.drawImage(duelist, cell % 5 * 192, Math.floor(cell / 5) * 162, 192, 162,
      Math.round(left * 2) / 2, Math.round((footY - height * 151 / 162 * scale) * 2) / 2,
      96 * scale, height * scale);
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
  const entranceDuration = 1800;
  let entrance = 0;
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

  function draw(now) {
    const t = elapsed;
    const idle = reduceMotion.matches ? 0 : Math.sin(now / 305);
    const hit = t !== null && t >= impactAt && t < releaseAt;
    const shake = effectsOn && !reduceMotion.matches && hit;
    view.drawImage(backdrop, 0, 0, 200, 265);
    ctx.clearRect(0, 0, sprites.width, sprites.height);
    const progress = entrance === null ? 1 : clamp(entrance / entranceDuration);
    const travel = Math.sin(progress * Math.PI / 2);
    const gait = progress === 1 ? null : {
      cycle: travel * 5,
      power: Math.min(1, progress * 7, (1 - progress) * 5)
    };
    ctx.save();
    ctx.translate(Math.round((1 - travel) * 107),0);
    const guardianBob = gait ? -Math.abs(Math.sin(gait.cycle * Math.PI * 2)) * 3 * gait.power : idle;
    if (artIndex !== 2) newArt.guardian(t ?? 0,guardianBob,gait,now);
    else guardian(t ?? 0,effectsOn && hit,guardianBob,gait,now);
    ctx.restore();
    ctx.save();
    ctx.translate(Math.round((travel - 1) * 100),0);
    const fighterBob = gait ? -Math.abs(Math.sin(gait.cycle * Math.PI * 2)) * 4 * gait.power : -idle;
    if (artIndex === 0) disk(ctx, gait ? 69 : sample(poses,t ?? 0)[1], ground, 16, '#313835', 2);
    else if (artIndex === 1) newArt.fighter(t ?? 0,fighterBob,gait,now);
    else dancer(t ?? 0,fighterBob,gait,now);
    ctx.restore();
    const shakeX = shake ? 2 : 0;
    const composite = () => view.drawImage(sprites, -32 + shakeX, Math.round(sceneFootY-ground*1.14),
      Math.round(sprites.width*1.14), Math.round(sprites.height*1.14));
    composite();
    if (artIndex === 0) drawDuelist(t, gait, travel, now, shakeX);
    if (effectsOn && t !== null) {
      ctx.clearRect(0, 0, sprites.width, sprites.height);
      effects(t, artIndex !== 0);
      composite();
    }
  }

  function tick(now) {
    frame = 0;
    if (pixel.hidden || document.hidden) { last = null; return; }
    const delta = last === null ? 0 : Math.min(45, now - last);
    last = now;
    if (entrance !== null) {
      entrance += delta * rate;
      if (entrance >= entranceDuration) {
        entrance = null;
        play.disabled = false;
        play.textContent = 'Tap to attack';
        showPhase('ready', 'Facing off');
      }
    }
    if (elapsed !== null) {
      elapsed += delta * rate;
      if (elapsed >= finishAt) {
        elapsed = null;
        play.disabled = false;
        play.textContent = 'Tap to attack';
        showPhase('ready', 'Facing off');
      } else if (elapsed < 345) showPhase('windup', 'Wind-up');
      else if (elapsed < impactAt) showPhase('strike', 'Strike');
      else if (elapsed < releaseAt) showPhase('impact', 'Impact');
      else showPhase('recover', 'Recovery');
    }
    draw(now);
    if (!reduceMotion.matches || elapsed !== null || entrance !== null) schedule();
  }

  function schedule() {
    if (!frame && !pixel.hidden && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function restart() {
    entrance = 0;
    last = null;
    elapsed = null;
    play.disabled = true;
    play.textContent = 'Approaching…';
    showPhase('entrance', 'Approaching');
    schedule();
  }

  function selectPixel(selected) {
    pixel.hidden = !selected;
    light.hidden = selected;
    pixelTab.setAttribute('aria-pressed', String(selected));
    lightTab.setAttribute('aria-pressed', String(!selected));
    if (selected) restart();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
    }
  }

  function attack() {
    if (entrance !== null || elapsed !== null) return;
    elapsed = 0;
    last = null;
    play.disabled = true;
    play.textContent = 'Attacking…';
    showPhase('windup', 'Wind-up');
    schedule();
  }

  pixelTab.addEventListener('click', () => { if (pixel.hidden) selectPixel(true); });
  lightTab.addEventListener('click', () => { if (light.hidden) selectPixel(false); });
  play.addEventListener('click', attack);
  canvas.addEventListener('click', attack);
  canvas.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    attack();
  });
  document.querySelector('#approach-again').addEventListener('click', restart);
  artSwitch.addEventListener('click', () => {
    artIndex = (artIndex + 1) % artNames.length;
    artSwitch.textContent = 'Art: ' + artNames[artIndex];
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
  Promise.all([backdrop.decode(), duelist.decode()]).then(() => {
    draw(0);
    restart();
    resolve();
  }, reject);
});
