// ───────────────────────────────────────────────────────────
//  맵 8개. 맵을 추가하려면 MAPS에 하나 더 넣으면 됨
//  ground 바닥 [가운데 x, 너비], plats 발판 [x, y, 너비], col 색 [윗면, 테두리, 바위, 어두운 바위]
//  build 꾸미기, step 기믹, advise 컴퓨터가 기믹에 대처하는 법 (true면 이번 판단은 끝)
//  m은 그 판의 기믹 상태. 라운드마다 새로 만들어짐
// ───────────────────────────────────────────────────────────
const GIMMICK = {
  icicle: { every: 3.6, warn: 1, dmg: 7 },
  lava: { every: 11, warn: 2.4, on: 3.4, h: 1.1, dmg: 7 },
  mushroom: 25,                                  // 튕겨 오르는 힘
  belt: { speed: 4.2, every: 7 },
  meteor: { every: 2.6, warn: 1.1, dmg: 9 },
  gate: { every: 6, warn: 1.5, speed: 17, dmg: 9 },
};

const Gim = {
  // 기믹에 맞음
  hit(g, f, dmg, vx, vy, color) {
    if (!g.hittable(f)) return false;
    g.damage(f, dmg, 'big'); f.vx = vx; f.vy = vy; f.grounded = false; f.stun = Math.max(f.stun, 0.28); f.flash = 0.09; f.attack = null;
    g.fx.burst(f.x, f.y + 1, 18, [0xffffff, color], 11, { size: 0.15 }); g.fx.shake = Math.max(g.fx.shake, 0.4); Sfx.hit('hammer');
    return true;
  },
  // x 자리에서 가장 높은 발판의 높이
  floor: x => STAGE.platforms.reduce((y, p) => Math.abs(x - p.x) < p.w / 2 ? Math.max(y, p.y) : y, -20),
  // 하늘에서 떨어지는 것 (고드름, 운석)
  drop(m, g, dt, o, make, onHit) {
    m.falls = m.falls || [];
    if ((m.next = (m.next === undefined ? o.every * 0.7 : m.next) - dt) <= 0) {
      m.next = o.every * rand(0.75, 1.25);
      const f = g.fighters[Math.random() * 2 | 0], x = Math.random() < 0.6 ? clamp(f.x + rand(-1.5, 1.5), -10, 10) : rand(-10, 10);
      m.falls.push({ x, y: 17, t: 0, warn: o.warn, floor: Gim.floor(x) }); g.fx.warn(x, 1.1, o.warn);
    }
    m.falls = m.falls.filter(s => {
      if ((s.t += dt) < s.warn) return true;
      if (!s.mesh) { s.mesh = make(); STAGE.group.add(s.mesh); }
      s.y -= 27 * dt; s.mesh.position.set(s.x, s.y, 0); s.mesh.rotation.z = m.spin ? s.t * 5 : 0;
      const hit = g.fighters.find(f => g.hittable(f) && Math.abs(f.x - s.x) < 0.75 + f.hw && s.y < f.y + f.ht + 0.3 && s.y > f.y - 0.6);
      if (!hit && s.y > s.floor) return true;
      onHit(s, hit);
      STAGE.group.remove(s.mesh); s.mesh.traverse(q => { if (q.geometry) q.geometry.dispose(); });
      return false;
    });
  },
  dodgeDrop(me, m, bot) {
    for (const s of m.falls || []) {
      if (Math.abs(s.x - me.x) > 1.7 || s.t < s.warn * 0.4) continue;
      if (!bot.judged.has(s)) { bot.judged.add(s); s.seen = Math.random() < AI.map; }
      if (s.seen) { bot.dir = Math.abs(me.x) > 9 ? -Math.sign(me.x) : Math.sign(me.x - s.x) || 1; return true; }
    }
    return false;
  },
  // 움직이는 발판: 위에 있는 사람과 지뢰도 같이 움직임
  move(g, p, x, y) {
    const dx = x - p.x, dy = y - p.y;
    p.x = x; p.y = y; p.mesh.position.set(x, y, 0);
    for (const f of g.fighters) if (f.grounded && f.on === p) { f.x += dx; f.y += dy; }
    for (const s of g.shots) if (s.landed && s.on === p) { s.x += dx; s.y += dy; g.placeShot(s); }
  },
  cone(parent, r, h, mat, x, y, z, seg = 6) { return part(parent, new THREE.ConeGeometry(r, h, seg), mat, x, y, z); },
  box(parent, w, h, d, mat, x, y, z) { return part(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z); },
  ink(mesh, s = 1.06) { const o = new THREE.Mesh(mesh.geometry, INK); o.scale.setScalar(s); mesh.add(o); return mesh; },
};

const MAPS = [
  {
    name: '기본맵', desc: '기믹 없이 실력으로만 승부',
    sky: ['#1d6f9c', '#56b3c9', '#bfe8df'], col: [0xdcd6c2, 0xf3efe0, 0x5d7482, 0x465b68], gem: 0xaef7ea,
    ground: [[0, 22]], plats: [[-6.2, 3.2, 5.4], [6.2, 3.2, 5.4], [0, 6.4, 5.4]],
  },
  {
    name: '얼음 호수', desc: '바닥이 미끄럽고 고드름이 떨어짐. 맞으면 느려짐',
    sky: ['#4a7fc4', '#a4d4f2', '#f2fbff'], col: [0xbfe8fa, 0xffffff, 0x6f9fc4, 0x5583ab], gem: 0xffffff, ice: 0.16,
    ground: [[0, 22]], plats: [[0, 3.3, 7], [-7.8, 5.6, 4.6], [7.8, 5.6, 4.6]],
    build(G) {
      const ice = toon(0x9fe0ff, { transparent: true, opacity: 0.85 }), snow = toon(0xffffff);
      for (const [x, h, z, r] of [[-10, 3.4, -4.2, 0.8], [-8.6, 2.2, -4, 0.6], [9.4, 4.2, -4.4, 0.9], [8, 2.4, -4, 0.6], [-3, 1.6, -4, 0.5], [3.6, 2, -4.2, 0.5]]) Gim.cone(G, r, h, ice, x, h / 2, z).rotation.z = rand(-0.2, 0.2);
      for (const p of STAGE.platforms.filter(q => q.thin)) for (let i = 0; i < 5; i++) { const h = rand(0.4, 1.1); Gim.cone(p.mesh, 0.13, h, ice, (i / 4 - 0.5) * (p.w - 0.8), -0.4 - h / 2, 0.9).rotation.x = Math.PI; }
      for (const [x, s] of [[-24, 9], [-10, 6], [14, 8], [30, 11]]) { Gim.cone(G, s, s * 1.8, toon(0x7fa9cc), x, -6 + s * 0.4, -34, 5); Gim.cone(G, s * 0.42, s * 0.75, snow, x, -6 + s * 0.93, -33.8, 5); }
    },
    step(dt, g, m) {
      Gim.drop(m, g, dt, GIMMICK.icicle, () => { const o = new THREE.Group(), c = Gim.ink(Gim.cone(o, 0.42, 2, toon(0xa8e6ff), 0, 1, 0), 1.12); c.rotation.x = Math.PI; return o; }, (s, f) => {
        g.fx.burst(s.x, s.y, 20, [0xffffff, 0x9fe0ff], 9, { size: 0.14 }); Sfx.noise(4200, 0.18, 0.5, 'highpass');
        if (f && Gim.hit(g, f, GIMMICK.icicle.dmg, Math.sign(f.x - s.x) * 5, 6, 0x9fe0ff)) f.slow = Math.max(f.slow, 1.2);
      });
      if (Math.random() < 0.25) g.fx.particle({ x: rand(-13, 13), y: 12, z: rand(-3, 3), vx: -1, vy: -4, size: rand(0.05, 0.1), life: 3, color: 0xffffff });
    },
    advise: Gim.dodgeDrop,
  },
  {
    name: '화산', desc: '가끔 용암이 바닥을 덮침! 땅이 빨개지면 발판으로 올라가기',
    sky: ['#2a0f1c', '#8e2f2a', '#ff9a4a'], col: [0x6a5550, 0x8a6f66, 0x3f3034, 0x2c2126], gem: 0xff7a2a, calm: true,
    ground: [[0, 22]], plats: [[-7, 3.1, 5], [7, 3.1, 5], [0, 5.6, 6]],
    build(G, m) {
      const rock = toon(0x4a2c30), hot = glow(0xff6a1f);
      const v = part(G, new THREE.CylinderGeometry(3.4, 17, 20, 9), rock, 0, -5, -38); v.castShadow = false;
      part(G, new THREE.CylinderGeometry(3.1, 3.4, 0.6, 9), hot, 0, 5.2, -38).castShadow = false;
      for (const [x, r] of [[-1.5, 0.12], [1.8, -0.18]]) { const s = Gim.box(G, 0.9, 13, 0.4, hot, x * 2, -0.5, -28.6); s.rotation.set(-0.6, 0, r); }
      m.lava = new THREE.Mesh(new THREE.BoxGeometry(22.2, 2, 6.2), glow(0xff5a14, { transparent: true, opacity: 0.93 })); m.lava.visible = false; G.add(m.lava);
      m.warm = new THREE.Mesh(new THREE.PlaneGeometry(22, 6), glow(0xff3010, { transparent: true, opacity: 0, depthWrite: false })); m.warm.rotation.x = -Math.PI / 2; m.warm.position.y = 0.02; G.add(m.warm);
      m.t = 4; m.ev = {}; m.burnt = new Map();
    },
    step(dt, g, m) {
      const L = GIMMICK.lava, was = m.t; m.t += dt;
      const w = m.t - L.every;   // 0부터 경고, warn부터 용암
      if (was < L.every && w >= 0) { m.ev = {}; Sfx.alarm(); }
      m.hot = w >= 0;
      m.warm.material.opacity = w >= 0 ? 0.35 + Math.sin(w * 14) * 0.3 : 0;
      if (was - L.every < L.warn && w >= L.warn) { Sfx.boom(); g.fx.shake = Math.max(g.fx.shake, 0.5); }
      const on = w >= L.warn ? w - L.warn : -1, h = on < 0 ? 0 : L.h * Math.min(1, on / 0.25, Math.max(0, (L.on - on) / 0.5));
      m.lava.visible = h > 0; m.lava.position.y = h - 1 + Math.sin(m.t * 9) * 0.05;
      if (h > 0) for (let i = 0; i < 2; i++) g.fx.particle({ x: rand(-11, 11), y: h, z: rand(0, 3), vx: rand(-1, 1), vy: rand(3, 9), g: 16, size: rand(0.1, 0.24), life: 0.7, color: Math.random() < 0.5 ? 0xffc23a : 0xff6a1f });
      if (h > 0.4) for (const f of g.fighters) {
        if (f.y > h - 0.2 || Math.abs(f.x) > STAGE.half + 0.3 || m.t < (m.burnt.get(f) || 0)) continue;
        if (Gim.hit(g, f, L.dmg, f.vx * 0.4, 17, 0xff6a1f)) { m.burnt.set(f, m.t + 0.5); f.airJumps = 1; f.stun = 0.12; }
      }
      if (on > L.on) m.t = 0;
      if (Math.random() < 0.12) g.fx.particle({ x: rand(-13, 13), y: rand(-1, 9), z: -3, vx: rand(-1, 1), vy: 1.5, size: rand(0.05, 0.1), life: 1.4, color: 0xff9a3a });
    },
    advise(me, m, bot) {
      if (!m.hot) return false;
      if (!bot.judged.has(m.ev)) { bot.judged.add(m.ev); m.ev.seen = Math.random() < AI.map; }
      if (!m.ev.seen) return false;
      if (me.y > 2.5) { if (me.grounded && Math.random() < 0.6) { bot.dir = 0; me.drop = 0; const p = me.on; if (p && Math.abs(me.x - p.x) > p.w / 2 - 0.7) bot.dir = Math.sign(p.x - me.x); } return !me.grounded; }
      bot.goTo(me, (Math.sign(me.x) || 1) * 7, 3.1);
      return true;
    },
  },
  {
    name: '버섯 숲', desc: '통통 버섯을 밟으면 하늘 높이 튀어 오름',
    sky: ['#2f6b52', '#8ccf8a', '#f6f3b8'], col: [0x8fcf5f, 0xb9e67c, 0x7a5a42, 0x5f4433], gem: 0xffe27a, calm: true,
    ground: [[0, 22]], plats: [[-3.6, 3.4, 4], [3.6, 3.4, 4], [-8.6, 6.9, 4], [8.6, 6.9, 4]],
    shrooms: [[-8.4, 0xff5a5a], [0, 0xffb02e], [8.4, 0xff5a5a]],
    build(G, m) {
      const stem = toon(0xfff2dc), dot = toon(0xffffff);
      const shroom = (x, y, z, s, color) => {
        const o = new THREE.Group(); o.position.set(x, y, z); o.scale.setScalar(s); G.add(o);
        part(o, new THREE.CylinderGeometry(0.35, 0.45, 0.6, 12), stem, 0, 0.3, 0);
        const cap = Gim.ink(part(o, new THREE.SphereGeometry(1.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(color), 0, 0.45, 0), 1.05);
        cap.scale.y = 0.6;
        for (const [a, b] of [[0, 0.3], [2, 0.75], [4, 0.75], [1.1, 0.8]]) part(cap, new THREE.SphereGeometry(0.17, 8, 6), dot, Math.sin(a) * b, Math.sqrt(1 - b * b) * 1.03, Math.cos(a) * b);
        return o;
      };
      m.shrooms = this.shrooms.map(([x, c]) => ({ x, t: 9, mesh: shroom(x, 0, 0, 1, c) }));
      for (const [x, y, z, s, c] of [[-19, -9, -22, 9, 0xc95fd0], [17, -11, -24, 11, 0x5f8fe0], [-6, -14, -34, 14, 0xff8a5a], [31, -8, -38, 10, 0xffc93a], [-34, -8, -36, 11, 0x4fc0a0]]) shroom(x, y, z, s, c);
    },
    step(dt, g, m) {
      for (const s of m.shrooms) {
        s.t += dt;
        const k = Math.exp(-s.t * 5) * Math.cos(s.t * 26); s.mesh.scale.set(1 + k * 0.25, 1 - k * 0.45, 1 + k * 0.25);
        for (const f of g.fighters) if (!f.dead && f.vy <= 0 && Math.abs(f.x - s.x) < 1 && f.y < 0.95 && f.y > -0.1 && f.bound <= 0) {
          f.vy = GIMMICK.mushroom; f.y = Math.max(f.y, 0.3); f.grounded = false; f.coyote = 0; f.airJumps = 1; f.squash = 0.12; s.t = 0;
          g.fx.ring(s.x, 1, 0xffffff, 1.6, 0.3); Sfx.tone('sine', 180, 720, 0.22, 0.4);
        }
      }
      if (Math.random() < 0.08) g.fx.particle({ x: rand(-12, 12), y: rand(0, 8), z: rand(-3, 2), vx: rand(-0.6, 0.6), vy: 0.7, size: 0.07, life: 1.8, color: 0xfff6a0 });
    },
  },
  {
    name: '태엽 공장', desc: '컨베이어 벨트가 몸을 밀고 발판이 움직임. 벨트 방향은 가끔 바뀜',
    sky: ['#3a3440', '#a0705a', '#f0c48a'], col: [0x8d99a3, 0xffc23a, 0x59606b, 0x444a54], gem: 0xffc23a, calm: true,
    ground: [[0, 22]], plats: [[-7.4, 3.6, 4], [7.4, 3.6, 4], [0, 6.2, 4.6]],
    build(G, m) {
      const brass = toon(0xd9a441), iron = toon(0x6f7780), belt = toon(0x39414b), arrow = glow(0xffd23a);
      m.gears = [[-15, 3, -14, 5, 0.5], [-7.5, 9, -15, 3.4, -0.75], [13, 6, -15, 6, -0.4], [21, -2, -16, 4, 0.6], [2, -8, -13, 4.5, 0.55]].map(([x, y, z, r, v], i) => {
        const o = new THREE.Group(), mat = i % 2 ? iron : brass; o.position.set(x, y, z); G.add(o);
        part(o, new THREE.TorusGeometry(r * 0.72, r * 0.16, 6, 28), mat, 0, 0, 0);
        for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; Gim.box(o, r * 0.24, r * 0.26, r * 0.3, mat, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, 0).rotation.z = a; }
        for (let j = 0; j < 3; j++) Gim.box(o, r * 1.4, r * 0.14, r * 0.2, mat, 0, 0, 0).rotation.z = j * Math.PI / 3;
        return { o, v };
      });
      m.arrows = [];
      for (const s of [-1, 1]) {
        Gim.box(G, 7.6, 0.06, 4.6, belt, s * 7, 0.01, 0).receiveShadow = true;
        for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.CircleGeometry(0.5, 3), arrow); a.rotation.x = -Math.PI / 2; a.scale.set(1.3, 2.6, 1); G.add(a); m.arrows.push({ a, s, u: i / 5 }); }
      }
      m.dir = -1; m.t = 0; m.time = 0; [m.l, m.r, m.c] = STAGE.platforms.filter(p => p.thin);
    },
    step(dt, g, m) {
      const B = GIMMICK.belt; m.t += dt; m.time += dt;
      if (m.t > B.every) { m.t = 0; m.dir *= -1; Sfx.clang(); }   // dir -1 안쪽으로, 1 바깥쪽으로
      const v = B.speed * m.dir * Math.min(1, m.t / 0.5);
      for (const f of g.fighters) if (f.grounded && f.y < 0.05 && Math.abs(f.x) > 3.2 && !f.dead && g.state !== 'end') f.x += Math.sign(f.x) * v * dt;
      for (const q of m.arrows) { q.u = (q.u + v * dt / 7.6 + 1) % 1; q.a.position.set(q.s * (3.2 + q.u * 7.6), 0.05, 0); q.a.rotation.z = q.s * m.dir > 0 ? 0 : Math.PI; }
      for (const q of m.gears) q.o.rotation.z += q.v * dt;
      Gim.move(g, m.l, m.l.x, 3.4 + Math.sin(m.time * 0.9) * 1.7); Gim.move(g, m.r, m.r.x, 3.4 - Math.sin(m.time * 0.9) * 1.7); Gim.move(g, m.c, Math.sin(m.time * 0.7) * 4, m.c.y);
    },
  },
  {
    name: '포탈 신전', desc: '같은 색 포탈끼리 이어짐. 화살이나 총알도 통과함',
    sky: ['#1a1440', '#5a3fa0', '#e79ad0'], col: [0xb9a9d6, 0xe6dcf7, 0x5b4a86, 0x443668], gem: 0xd9a0ff, calm: true,
    ground: [[0, 22]], plats: [[0, 3.3, 6], [-8.6, 5.4, 4.6], [8.6, 5.4, 4.6]],
    build(G, m) {
      const stone = toon(0x9a86c4), A = 0x38c8ff, B = 0xff9a2e;
      for (const [x, h] of [[-9.5, 7], [-4.5, 9], [4.5, 9], [9.5, 7]]) { part(G, new THREE.CylinderGeometry(0.5, 0.6, h, 10), stone, x, h / 2, -5); Gim.box(G, 1.7, 0.4, 1.5, stone, x, h, -5); Gim.box(G, 1.7, 0.4, 1.5, stone, x, 0.2, -5); }
      const make = (x, y, color) => {
        const o = new THREE.Group(); o.position.set(x, y + 1.25, 0); o.rotation.y = -Math.sign(x) * 0.75; G.add(o);
        const ring = part(o, new THREE.TorusGeometry(1, 0.13, 8, 32), glow(color), 0, 0, 0); ring.scale.y = 1.25; ring.castShadow = false;
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 6), glow(color, { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); disc.scale.y = 1.25; o.add(disc);
        return { x, y, color, disc, side: -Math.sign(x) };
      };
      const p = [make(-10.2, 0, A), make(10.2, 5.4, A), make(10.2, 0, B), make(-10.2, 5.4, B)];
      p.forEach((q, i) => { q.to = p[i ^ 1]; }); m.portals = p; m.cool = new Map(); m.t = 0;
    },
    step(dt, g, m) {
      m.t += dt;
      for (const p of m.portals) {
        p.disc.rotation.z += dt * 2;
        if (Math.random() < 0.12) g.fx.particle({ x: p.x + rand(-0.5, 0.5), y: p.y + rand(0.2, 2.4), z: 0.5, vx: p.side * 1.5, size: 0.08, life: 0.5, color: p.color });
        const near = (x, y, h) => Math.abs(x - p.x) < 0.5 && y > p.y - h && y < p.y + 2.3;
        const flash = () => { for (const q of [p, p.to]) g.fx.ring(q.x, q.y + 1.2, q.color, 1.7, 0.3); Sfx.tone('sine', 900, 300, 0.18, 0.3); };
        for (const f of g.fighters) if (!f.dead && near(f.x, f.y, 0.6) && m.t > (m.cool.get(f) || 0) && f.bound <= 0) {
          f.x = p.to.x + p.to.side * 0.8; f.y = p.to.y + Math.max(0.02, f.y - p.y); f.grounded = false; f.vx = p.to.side * Math.max(6, Math.abs(f.vx)); f.facing = p.to.side;
          m.cool.set(f, m.t + 0.7); flash();
        }
        for (const s of g.shots) if (!s.c.mine && !s.c.back && near(s.x, s.y, 0) && m.t > (m.cool.get(s) || 0)) {
          s.x = p.to.x + p.to.side * 0.6; s.y += p.to.y - p.y; s.vx = Math.abs(s.vx) * p.to.side; g.placeShot(s); m.cool.set(s, m.t + 0.5); flash();
        }
      }
    },
  },
  {
    name: '우주 정거장', desc: '중력이 약해서 높이 뛰고 천천히 떨어짐. 운석 조심',
    sky: ['#05060f', '#14183a', '#3a2c6a'], col: [0xb4bfd0, 0x5fd0ff, 0x4a5468, 0x363e50], gem: 0x5fd0ff, calm: true, gravity: 0.45,
    ground: [[0, 22]], plats: [[-7, 4.4, 4.6], [7, 4.4, 4.6], [0, 8.2, 5]],
    build(G, m) {
      m.spin = true;
      const pos = []; for (let i = 0; i < 400; i++) pos.push(rand(-75, 75), rand(-40, 45), rand(-70, -45));
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      G.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, fog: false })));
      const planet = part(G, new THREE.SphereGeometry(9, 32, 20), toon(0xe08a5a, { fog: false }), 24, 14, -48); planet.castShadow = false;
      const ring = part(G, new THREE.TorusGeometry(13.5, 0.9, 2, 60), toon(0xf0d9a0, { fog: false }), 24, 14, -48); ring.rotation.set(1.25, 0.3, 0); ring.castShadow = false;
      part(G, new THREE.SphereGeometry(3, 24, 16), toon(0x8aa0d0, { fog: false }), -27, 12, -40).castShadow = false;
      for (const s of [-1, 1]) { Gim.box(G, 0.4, 5, 0.4, toon(0x8a94a6), s * 9.8, 2.5, -4); const d = Gim.box(G, 3.6, 2, 0.15, toon(0x3a6fd0), s * 9.8, 5.6, -4); d.rotation.x = -0.4; }
    },
    step(dt, g, m) {
      Gim.drop(m, g, dt, GIMMICK.meteor, () => { const o = new THREE.Group(); Gim.ink(part(o, new THREE.IcosahedronGeometry(0.75, 0), toon(0x9a6a52), 0, 0, 0), 1.1); return o; }, (s, f) => {
        g.fx.explosion(s.x, Math.max(s.y, s.floor + 0.3), 1.5); Sfx.boom();
        for (const q of g.fighters) if (q === f || Math.abs(q.x - s.x) < 1.7 && Math.abs(q.y + 1 - s.y) < 1.8) Gim.hit(g, q, GIMMICK.meteor.dmg, (Math.sign(q.x - s.x) || 1) * 9, 8, 0xff8a3a);
      });
      for (const s of m.falls) if (s.mesh) g.fx.particle({ x: s.x + rand(-0.3, 0.3), y: s.y + 0.8, z: 0, vy: 6, size: rand(0.15, 0.32), life: 0.3, color: Math.random() < 0.5 ? 0xffc23a : 0xff6a1f });
    },
    advise: Gim.dodgeDrop,
  },
  {
    name: '달리는 기차', desc: '칸 사이가 뚫려 있고 장애물이 날아옴. 낮으면 점프, 높으면 내려가기',
    sky: ['#2f6fb0', '#ffc48a', '#ffe9bf'], col: [0xc9593f, 0xf3e2b8, 0x7c3a2e, 0x4a2a28], gem: 0xf3e2b8, fast: 26, car: true,
    ground: [[-6.2, 9.6], [6.2, 9.6]], plats: [[-6.6, 3.1, 5], [6.6, 3.1, 5]],
    build(G, m) {
      const wheel = toon(0x2f363d), hub = toon(0xd9a441), iron = toon(0x555d66), win = glow(0xffe9a0), sand = toon(0xd9a066);
      m.wheels = [];
      for (const c of [-6.2, 6.2]) {
        for (const x of [-3.4, -1.8, 1.8, 3.4]) { const w = part(G, new THREE.CylinderGeometry(0.72, 0.72, 0.4, 16), wheel, c + x, -3.6, 2.4); w.rotation.x = Math.PI / 2; Gim.box(w, 1.1, 0.44, 0.16, hub, 0, 0, 0); m.wheels.push(w); }
        for (let i = -2; i <= 2; i++) Gim.box(G, 1.1, 0.9, 0.1, win, c + i * 1.75, -1.5, 3.02).castShadow = false;
      }
      Gim.box(G, 3, 0.25, 0.8, iron, 0, -3, 0);
      const land = Gim.box(G, 170, 1, 70, sand, 0, -4.95, -25); land.castShadow = false; land.receiveShadow = true;
      Gim.box(G, 170, 0.14, 0.2, iron, 0, -4.35, 2.4);
      m.posts = [];
      for (let i = 0; i < 9; i++) { const o = new THREE.Group(); o.position.set(i * 15 - 60, -4.4, i % 2 ? -11 : -17); G.add(o); const c = toon(0x4f9a5a); Gim.box(o, 0.9, 5, 0.9, c, 0, 2.5, 0); Gim.box(o, 2.6, 0.7, 0.7, c, 0, 2.6, 0); Gim.box(o, 0.7, 1.7, 0.7, c, 1.2, 3.3, 0); Gim.box(o, 0.7, 1.3, 0.7, c, -1.2, 3, 0); m.posts.push(o); }
      m.ties = []; for (let i = 0; i < 24; i++) m.ties.push(Gim.box(G, 0.5, 0.12, 5, toon(0x6a4a38), i * 3 - 36, -4.42, 1));
      const red = toon(0xf04a3a), white = toon(0xffffff);
      const gate = (h, w) => { const o = new THREE.Group(); for (let i = 0; i < h; i++) Gim.box(o, w, 0.7, 3.4, i % 2 ? white : red, 0, i * 0.7 + 0.35, 0); Gim.ink(new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.7, 3.4)), 1); const k = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h * 0.7 + 0.16, 3.5), INK); k.position.y = h * 0.35; o.add(k); o.visible = false; G.add(o); return o; };
      m.low = gate(2, 0.9); m.high = gate(9, 0.7);
      m.band = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow(0xff3020, { transparent: true, opacity: 0, depthWrite: false })); m.band.position.z = 0.6; G.add(m.band);
      m.t = 2; m.gate = null;
    },
    step(dt, g, m) {
      const C = GIMMICK.gate; m.t += dt;
      for (const o of m.posts) { o.position.x -= this.fast * dt; if (o.position.x < -68) o.position.x += 135; }
      for (const o of m.ties) { o.position.x -= this.fast * dt; if (o.position.x < -36) o.position.x += 72; }
      for (const w of m.wheels) w.rotation.y -= 14 * dt;
      if (!m.gate && m.t > C.every) { m.t = 0; const low = Math.random() < 0.6; m.gate = { low, x: 21, t: 0, hit: new Set(), y0: low ? 0 : 2.55, y1: low ? 1.4 : 8.9, mesh: low ? m.low : m.high }; Sfx.alarm(); }
      const q = m.gate; m.band.material.opacity = 0;
      if (!q) return;
      q.t += dt;
      if (q.t < C.warn) { m.band.scale.set(26, q.y1 - q.y0, 1); m.band.position.y = (q.y0 + q.y1) / 2; m.band.material.opacity = 0.16 + Math.sin(q.t * 16) * 0.12; return; }
      q.x -= C.speed * dt; q.mesh.visible = true; q.mesh.position.set(q.x, q.y0, 0);
      for (const f of g.fighters) if (!q.hit.has(f) && Math.abs(f.x - q.x) < 0.45 + f.hw && f.y < q.y1 - 0.1 && f.y + f.ht > q.y0 && Gim.hit(g, f, C.dmg, -13, 9, 0xf04a3a)) q.hit.add(f);
      if (q.x < -21) { q.mesh.visible = false; m.gate = null; m.t = 0; }
    },
    advise(me, m, bot) {
      const q = m.gate;
      if (q) {
        if (!bot.judged.has(q)) { bot.judged.add(q); q.seen = Math.random() < AI.map; }
        if (q.seen && q.low && q.t > GIMMICK.gate.warn && q.x - me.x > 0 && q.x - me.x < 4.2 && me.grounded && me.y < 1.4) { me.jumpBuf = 0.13; return true; }
        if (q.seen && !q.low && q.x > me.x - 1) { if (me.thin && me.grounded) me.drop = 0.2; if (me.grounded && Math.abs(me.x + bot.dir) < 2.4) bot.dir = Math.sign(me.x); if (me.y < 1) me.jumpBuf = 0; return me.y > 1; }
      }
      // 칸 사이 뛰어넘기
      if (me.grounded && me.y < 1 && Math.abs(me.x) < 3 && bot.dir === -Math.sign(me.x)) me.jumpBuf = 0.13;
      if (!me.grounded && Math.abs(me.x) < 1.8 && me.vy < 0 && me.y < 1.2) { me.jumpBuf = 0.13; bot.dir = bot.dir || Math.sign(me.x) || 1; return true; }
      return false;
    },
  },
];
const RANDOM_MAP = MAPS.length;   // 맵 고르기의 마지막 칸
const usesMaps = kind => ['duel', 'random', 'cup'].includes(kind);   // 나머지는 기본맵에서만
const resolveMap = pick => pick === RANDOM_MAP ? Math.floor(Math.random() * MAPS.length) : pick;
