// Original Copperwood sprites. Coordinates are drawn directly on the game's logical pixel grid.
function createCopperwoodSprites({ctx, rect, poly, disk, limb, ground, foot, sample, sword,
  poses, reactions, dancerRear, dancerFront, guardianRear, guardianFront, contact, impactAt}) {
  const ink = '#171a2c';
  const deep = '#242b44';
  const darkCloth = '#244953';
  const teal = '#3e7977';
  const mint = '#75b3a2';
  const pale = '#c3ddba';
  const rust = '#a04449';
  const red = '#df725c';
  const gold = '#f3bd73';
  const bone = '#e8c693';
  const iron = '#554155';
  const bronze = '#a55d48';
  const amber = '#d98c56';
  const blend = (a,b,t) => a + (b-a)*t;
  const limit = n => Math.max(0,Math.min(1,n));
  const soft = n => n*n*(3-2*n);
  const shape = (x,y,points,color) => poly(ctx,points.map(([a,b])=>[x+a,y+b]),color);
  const line = (a,b,w,color) => limb(ctx,a,b,w,color);
  const px = (x,y,w,h,color) => rect(ctx,x,y,w,h,color);
  const oval = (x,y,w,h,color) => disk(ctx,x,y,w,color,h);

  // The contact half of each stride cancels root motion. Only the lifted foot advances.
  function step(cycle, offset, facing, travel, power) {
    const phase = (cycle + offset) % 1;
    const contactRatio = .54;
    const support = phase < contactRatio;
    const swing = limit((phase-contactRatio)/(1-contactRatio));
    const x = support ? (.27-phase)*travel : blend(-.27,.27,soft(swing))*travel;
    return [facing*x*power, support ? 0 : -Math.sin(swing*Math.PI)*9*power];
  }

  function bootedLeg(hip, sole, face, front, armored) {
    const ankle = [sole[0],sole[1]-4];
    const span = Math.hypot(ankle[0]-hip[0],ankle[1]-hip[1]) || 1;
    const bend = Math.sqrt(Math.max(1,12.5**2-(span*.5)**2))*face;
    const knee = [(hip[0]+ankle[0])*.5+(ankle[1]-hip[1])*bend/span,
      (hip[1]+ankle[1])*.5-(ankle[0]-hip[0])*bend/span];
    line(hip,knee,armored?11:9,ink);
    line(knee,ankle,armored?9:7,ink);
    line(hip,knee,armored?8:6,armored?(front?iron:deep):(front?darkCloth:deep));
    line(knee,ankle,armored?6:5,armored?(front?bronze:iron):(front?teal:darkCloth));
    const cap = armored ? 5 : 4;
    shape(knee[0],knee[1],[[-cap,-2],[cap-1,-3],[cap,0],[1,3],[-cap+1,1]],front?(armored?amber:mint):deep);
    shape(sole[0],sole[1],[[-face*4,-6],[face*3,-5],[face*8,-2],[face*8,0],[-face*5,0],[-face*5,-3]],ink);
    shape(sole[0],sole[1],[[-face*3,-5],[face*2,-4],[face*6,-2],[-face*3,-2]], front?(armored?bronze:iron):deep);
    px(sole[0]-2,sole[1]-2,5,1,front?(armored?amber:mint):deep);
  }

  function blade(pose) {
    const {hand,tip,dx,dy}=sword(pose);
    const at = (length,width) => [hand[0]+dx*length-dy*width,hand[1]+dy*length+dx*width];
    poly(ctx,[at(-4,-1),at(3,-1),at(3,-4),at(18,-3),tip,at(24,2),at(8,4),at(3,3),at(3,1),at(-4,1)],ink);
    poly(ctx,[at(4,-3),at(17,-2),at(25,0),at(21,1),at(6,1)],pale);
    poly(ctx,[at(4,0),at(24,0),at(20,2),at(5,3)],teal);
    line(at(2,-5),at(2,5),2,gold);
    px(hand[0]-2,hand[1]-2,4,4,bone);
    px(hand[0]-2,hand[1]+1,3,1,bronze);
  }

  function scarf(x,y,lag,sway) {
    shape(x,y,[[-4,-6],[-11,-4],[-16-lag*.38,-8+sway],[-24-lag,-4+sway],
      [-20-lag,2+sway],[-12-lag*.4,0+sway],[-5,2],[2,-2]],ink);
    shape(x,y,[[-4,-5],[-12,-4],[-17-lag*.38,-7+sway],[-23-lag,-4+sway],
      [-20-lag,0+sway],[-12-lag*.4,-1+sway],[-5,1],[1,-2]],rust);
    shape(x,y,[[-4,-5],[-12,-4],[-17-lag*.38,-7+sway],[-22-lag,-4+sway],
      [-14-lag*.4,-4+sway],[-6,-1],[1,-3]],red);
  }

  function mask(x,y,faceDown) {
    shape(x,y,[[-9,-10],[-8,-16],[-3,-20],[5,-20],[9,-16],[10,-12],[12,-10],
      [10,-5],[4,-3],[-5,-5],[-10,-7]],ink);
    shape(x,y,[[-8,-10],[-7,-15],[-3,-18],[4,-18],[8,-15],[7,-12],
      [1,-11],[-1,-6],[-7,-7]],darkCloth);
    shape(x,y,[[-7,-13],[-4,-17],[4,-17],[6,-15],[0,-13],[-2,-10],[-6,-10]],mint);
    shape(x,y,[[0,-12],[7,-13],[10,-11],[9,-9],[10,-8],[7,-5],[1,-6],[-1,-9]],bronze);
    shape(x,y,[[1,-12],[7,-13],[9,-11],[8,-9],[5,-10],[3,-7],[0,-8]],bone);
    px(x+5,y-11+faceDown,4,2,ink);
    px(x+6,y-11+faceDown,1,1,pale);
    px(x+6,y-7,3,1,'#854c47');
    shape(x,y,[[-7,-6],[-2,-7],[2,-5],[6,-5],[4,-2],[-4,-2],[-8,-4]],red);
    px(x-5,y-10,2,2,gold);
  }

  // Reels for actions the shared encounter does not trigger. These use the same pixel renderer.
  const fighterHit = [[0,69,0,0,77,99,36,0,0],[70,64,-8,5,69,104,60,-8,-3],
    [185,63,-9,6,69,103,76,-10,-4],[380,68,-3,2,76,102,44,-3,-1],[600,69,0,0,77,99,36,0,0]];
  const guardianAttack = [[0,0,0,0],[180,4,4,.28],[390,-8,-2,-.30],
    [485,-13,3,-.40],[585,-12,6,-.30],[850,0,0,0]];
  const fall = [[0,0,0,0],[100,5,4,.21],[230,9,10,.55],[430,15,25,1.18],[690,17,38,1.48]];

  function actorState(state, t) {
    return state === 'defeat' ? sample(fall,t) : [0,0,0,0];
  }
  function rotation(x,y,r,draw) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(r);
    ctx.translate(-x,-y);
    draw();
    ctx.restore();
  }

  function fallenFighter() {
    oval(68,ground,26,3,'#343639');
    shape(65,ground,[[-23,-4],[-25,-8],[-22,-12],[-14,-10],[-5,-11],[3,-9],
      [10,-11],[17,-6],[25,-5],[28,-2],[22,0],[-20,0]],ink);
    shape(65,ground,[[-18,-8],[-9,-10],[-2,-8],[4,-5],[-3,-2],[-16,-2]],teal);
    shape(65,ground,[[-15,-9],[-8,-9],[-3,-7],[-8,-5],[-17,-6]],mint);
    shape(65,ground,[[4,-8],[9,-10],[16,-6],[20,-5],[23,-2],[13,-2],[6,-4]],darkCloth);
    line([56,ground-5],[69,ground-3],5,mint);
    line([69,ground-3],[76,ground-1],3,bone);
    shape(43,ground,[[-6,-3],[-5,-9],[1,-11],[7,-8],[9,-4],[5,-2],[-3,-2]],ink);
    shape(43,ground,[[-5,-4],[-4,-8],[1,-10],[5,-8],[4,-5],[-2,-4]],teal);
    shape(43,ground,[[3,-8],[6,-7],[8,-5],[5,-3],[1,-4]],bone);
    px(48,ground-6,3,1,ink);
    shape(51,ground,[[-5,-3],[0,-6],[5,-4],[2,-1],[-9,0],[-13,-1]],rust);
    blade([0,0,0,0,83,ground-3,-3,0,0]);
  }

  function slumpedGuardian() {
    oval(173,ground,29,4,'#343639');
    shape(174,ground,[[-25,-7],[-19,-14],[-11,-19],[4,-20],[15,-15],[20,-6],
      [23,-2],[18,0],[-21,0]],ink);
    shape(174,ground,[[-14,-12],[-9,-17],[4,-18],[13,-14],[17,-6],[9,-4],[-8,-5]],bronze);
    shape(174,ground,[[-12,-12],[-7,-16],[4,-16],[10,-13],[1,-10],[-8,-10]],amber);
    shape(174,ground,[[4,-10],[10,-12],[17,-6],[19,-2],[12,-1],[8,-3]],iron);
    line([173,ground-11],[158,ground-4],8,ink);
    line([173,ground-11],[158,ground-4],5,bronze);
    shape(151,ground,[[-8,-9],[-6,-17],[-2,-18],[-2,-13],[4,-15],[6,-21],[9,-20],
      [8,-13],[13,-10],[10,-4],[2,-2],[-9,-5]],ink);
    shape(151,ground,[[-7,-9],[-5,-16],[-3,-16],[-3,-12],[5,-14],[7,-19],[8,-19],
      [6,-12],[11,-10],[8,-5],[1,-3],[-8,-6]],bone);
    shape(151,ground,[[-7,-8],[-1,-10],[3,-9],[0,-7],[-6,-6]],iron);
    oval(170,ground-7,4,3,iron);
    oval(169,ground-7,2,1,'#8c5654');
  }

  function fighter(t,idle,gait,now,state) {
    if (state==='defeat'&&t>=430) { fallenFighter(); return; }
    const cycle = gait ? Math.cos(gait.cycle*Math.PI*2)*gait.power : 0;
    const pose = gait ? [0,69,8*gait.power,0,73+5*cycle,98-3*cycle,143+12*cycle,13*gait.power,2]
      : sample(state==='hit'?fighterHit:poses,t);
    const [,x,lean,compression,,,,lag,turn] = pose;
    const [,fallX,fallY,fallAngle] = actorState(state,t);
    const y = ground-32+compression+idle;
    const sx = x+lean;
    const back = gait ? step(gait.cycle,0,1,20,gait.power) : null;
    const front = gait ? step(gait.cycle,.5,1,20,gait.power) : null;
    const farFoot = back ? [63+back[0],ground+back[1]] : foot(dancerRear,state==='hit'?0:t);
    const nearFoot = front ? [78+front[0],ground+front[1]] : foot(dancerFront,state==='hit'?0:t);
    oval((farFoot[0]+nearFoot[0])/2+fallX/2,ground,18,3,'#35403b');
    ctx.save();
    ctx.translate(-fallX*.55,fallY*.17);
    rotation(x,ground-12,-fallAngle,()=>{
      bootedLeg([x-4,y+13],farFoot,1,false,false);
      scarf(sx,y,lag,Math.round(Math.sin(now/145)*2+cycle*1.5));
      bootedLeg([x+4,y+12],nearFoot,1,true,false);
      const freeElbow = [sx-7-cycle*4,y+5-cycle*3];
      const freeHand = [sx-9-cycle*7,y+10-cycle*5];
      line([sx-4,y-2],freeElbow,8,ink);
      line(freeElbow,freeHand,7,ink);
      line(freeElbow,freeHand,4,teal);
      px(freeHand[0]-2,freeHand[1]-2,3,4,bone);
      shape(sx,y,[[-8,-5],[-1,-8],[7,-5],[10,2],[9,7],[x-sx+7,13],
        [x-sx+7,18],[x-sx-8,16],[x-sx-10,10],[-10,4]],ink);
      shape(sx,y,[[-7,-4],[-1,-6],[6,-4],[8,0],[6,6],[x-sx+5,11],
        [x-sx-6,11],[-8,4]],darkCloth);
      shape(sx,y,[[-7,-4],[-1,-6],[6,-4],[7,-1],[1,1],[-3,5],[-7,3]],mint);
      shape(sx,y,[[0,0],[7,-2],[7,3],[3,7],[x-sx+4,10],[-2,8]],teal);
      line([sx+4,y-3],[x-5,y+10],2,deep);
      line([sx+4,y-3],[x-3,y+8],1,gold);
      px(x-7,y+11,14,3,iron);
      px(x+1,y+11,4,2,gold);
      px(x-6,y+15,10,2,teal);
      mask(sx+turn,y,compression>5?1:0);
      const {hand}=sword(pose);
      const shoulder=[sx+5,y-1];
      const elbow=[blend(shoulder[0],hand[0],.51)-2,blend(shoulder[1],hand[1],.51)+5];
      shape(shoulder[0],shoulder[1],[[-5,-3],[1,-5],[6,-2],[6,2],[2,5],[-5,3]],ink);
      shape(shoulder[0],shoulder[1],[[-4,-2],[1,-4],[5,-1],[2,2],[-4,1]],pale);
      line(shoulder,elbow,7,ink);
      line(elbow,hand,8,ink);
      line(shoulder,elbow,4,teal);
      line(elbow,hand,5,mint);
      line([elbow[0],elbow[1]-1],[hand[0],hand[1]-1],1,pale);
      blade(pose);
    });
    ctx.restore();
  }

  function guardian(t,idle,gait,now,state) {
    if (state==='defeat'&&t>=430) { slumpedGuardian(); return; }
    const [,dx,drop,tilt]=sample(state==='attack'?guardianAttack:reactions,t);
    const [,fallX,fallY,fallAngle]=actorState(state,t);
    const cycle=gait ? Math.sin(gait.cycle*Math.PI*2)*gait.power : 0;
    const front=gait ? step(gait.cycle,0,-1,21.4,gait.power) : null;
    const back=gait ? step(gait.cycle,.5,-1,21.4,gait.power) : null;
    const frontFoot=front?[152+front[0],ground+front[1]]:foot(guardianFront,t);
    const backFoot=back?[180+back[0],ground+back[1]]:foot(guardianRear,t);
    const x=165+dx-(gait?4*gait.power:0);
    const y=ground-30+drop+idle;
    const shoulderTilt=tilt+(gait?-.14*gait.power:0);
    const at=(a,b)=>[x+a-b*shoulderTilt,y+b+a*shoulderTilt*.6];
    const plate=(points,color)=>poly(ctx,points.map(([a,b])=>at(a,b)),color);
    oval((frontFoot[0]+backFoot[0])/2+fallX/2,ground,22,4,'#303735');
    ctx.save();
    ctx.translate(fallX*.6,fallY*.14);
    rotation(x,ground-10,fallAngle,()=>{
      bootedLeg(at(9,12),backFoot,-1,false,true);
      const backHand=at(19+cycle*7,15-cycle*6);
      line(at(11,-5),backHand,13,ink);
      line(at(10,-5),backHand,9,iron);
      bootedLeg(at(-6,11),frontFoot,-1,true,true);
      plate([[-19,-4],[-12,-13],[4,-16],[15,-12],[21,-4],[20,10],[13,18],
        [-10,17],[-18,11]],ink);
      plate([[-17,-4],[-11,-11],[3,-14],[13,-10],[18,-4],[18,9],[11,16],[-8,15],[-16,9]],iron);
      plate([[-16,-6],[-10,-12],[3,-13],[11,-9],[6,-4],[-6,2],[-14,1]],bronze);
      plate([[-15,-6],[-9,-11],[1,-11],[7,-8],[-4,-6],[-9,-2],[-14,-3]],amber);
      plate([[-4,2],[7,-3],[15,-2],[15,5],[7,9],[-2,8]],bronze);
      plate([[5,10],[14,7],[14,12],[9,15],[0,15]],bronze);
      const lamp=at(-4,7);
      oval(lamp[0],lamp[1],6,5,ink);
      oval(lamp[0],lamp[1],4,3,rust);
      const light=state==='defeat'&&t>250?'#613f46':Math.sin(now/180)>.35?'#fff1b6':gold;
      oval(lamp[0]-1,lamp[1]-1,2,2,light);
      // Shell boss: three chipped plate ridges and an articulated forearm.
      const reach=state==='attack' ? limit((t-240)/140)*(1-limit((t-470)/230)) : 0;
      const forearm=at(-15-cycle*6-14*reach,10+cycle*7-14*reach);
      const elbow=at(-20-cycle*4-4*reach,4+cycle*4-6*reach);
      line(at(-12,-7),elbow,12,ink);
      line(elbow,forearm,13,ink);
      line(elbow,forearm,9,bronze);
      line(elbow,forearm,3,amber);
      shape(forearm[0],forearm[1],[[-6,-4],[2,-5],[6,-2],[3,5],[-4,5],[-7,2]],ink);
      shape(forearm[0],forearm[1],[[-5,-3],[1,-4],[4,-1],[1,3],[-4,3]],bronze);
      px(forearm[0]-4,forearm[1]-2,4,1,gold);
      plate([[-10,-16],[-17,-25],[-17,-32],[-13,-31],[-11,-26],[-5,-25],
        [1,-31],[1,-35],[5,-34],[6,-29],[3,-23],[9,-20],[8,-12],
        [-2,-8],[-12,-11],[-17,-14]],ink);
      plate([[-10,-18],[-15,-25],[-15,-30],[-13,-29],[-11,-25],[-6,-24],
        [2,-30],[3,-33],[4,-30],[2,-24],[7,-20],[6,-13],[-2,-10],[-11,-12],[-15,-15]],bone);
      plate([[-10,-17],[-7,-16],[-4,-20],[2,-22],[6,-18],[4,-13],[-3,-11],[-12,-13]],bronze);
      plate([[-13,-16],[-6,-19],[-2,-17],[-5,-14],[-12,-14]],ink);
      plate([[-12,-17],[-8,-18],[-7,-16],[-12,-15]],light);
      plate([[-5,-24],[-2,-25],[-3,-22],[-6,-22]],amber);
      plate([[-1,-13],[4,-15],[4,-12],[0,-11]],amber);
    });
    ctx.restore();
  }

  return {fighter,guardian,contact};
}
