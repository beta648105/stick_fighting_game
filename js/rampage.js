// ───────────────────────────────────────────────────────────
//  보스 되기: 직접 보스가 되어 60초 동안 쪼꼬미를 잡는 혼자 하는 게임
//  KITS는 bosses.js의 보스 순서와 같음
//  speed 이동 속도 / jump 점프 힘 / flaps 공중 점프 횟수 / cool 필살기 대기(초)
// ───────────────────────────────────────────────────────────
const RAMPAGE = { time: 60, start: 16, max: 30, spawn: 30, rest: 0.32, gold: 0.05, goldScore: 5 };   // 제한 시간, 처음/최대 쪼꼬미 수, 초당 등장 수, 공격 사이 쉬는 시간, 황금 확률과 점수

const KITS = [
  { // 골렘
    speed: 6, jump: 17, flaps: 0, cool: 6, atk: '땅 내려치기', sp: '초대형 점프 찍기',
    *attack(b, r) {
      b.lock = true; b.pose({ a: 2.9, a2: 2.9, lean: -0.25 }, 16); yield 0.24;
      b.pose({ a: 0.9, a2: 0.9, lean: 0.45 }, 45); const x = b.x + b.facing * 2.4;
      r.smash(x, b.y, 4.6, 3); r.quake(x, b.y, 3); if (b.grounded) for (const d of [-1, 1]) r.shot({ x: x + d, y: 0.5, vx: d * 11, r: 0.6, life: 0.55, shape: 'wave', color: 0x8b8f86, pierce: true });
      yield 0.22; b.pose({ a: 0, a2: 0, lean: 0 }, 12);
    },
    *special(b, r) {
      b.pose({ squat: 1 }, 14); yield 0.15; b.pose({ squat: 0, a: 2.6, a2: 2.6 }, 14); b.vy = 23; yield 0.15; while (!b.grounded) yield 0.02;
      b.lock = true; b.pose({ squat: 0.8, a: 0.3, a2: 0.3 }, 40); r.smash(b.x, 0, 11, 4.2); r.quake(b.x, 0, 7); for (const d of [-1, 1]) r.shot({ x: b.x + d * 3, y: 0.5, vx: d * 14, r: 0.8, tall: 1.6, life: 1.2, shape: 'wave', color: 0x8b8f86, pierce: true });
      yield 0.35; b.pose({ squat: 0, a: 0, a2: 0 }, 10);
    },
  },
  { // 왕슬라임: 잡을수록 커짐
    speed: 8, jump: 17, flaps: 0, cool: 6, atk: '깔아뭉개기', sp: '사방으로 튀기기', grow: 0.012,
    *attack(b, r) {
      b.pose({ sq: 1 }, 20); yield 0.1; b.pose({ sq: 0 }, 30); if (b.grounded) b.vy = 13; else b.vy = Math.min(b.vy, -16);
      b.dash = b.facing * 12; yield 0.12; while (!b.grounded) yield 0.02; b.dash = 0;
      r.smash(b.x, b.y, b.hw * 2 + 2, b.ht); r.quake(b.x, 0, b.hw + 1.2, 0x9df07a); b.pose({ sq: 1 }, 40); yield 0.1; b.pose({ sq: 0 }, 14);
    },
    *special(b, r) {
      b.lock = true; b.pose({ sq: 1.3 }, 14); yield 0.3; b.pose({ sq: -0.6 }, 40); r.smash(b.x, b.y, b.hw * 2 + 4, b.ht + 1.5); r.quake(b.x, 0, 5, 0x9df07a);
      for (let i = 0; i < 18; i++) { const a = 0.15 + i / 17 * 2.84; r.shot({ x: b.x, y: b.y + 1.5, vx: Math.cos(a) * rand(8, 13), vy: Math.sin(a) * rand(11, 17), g: 26, r: 0.42, life: 3, shape: 'drop', color: 0x7be05a, blast: 1.1 }); }
      yield 0.25; b.pose({ sq: 0 }, 8);
    },
  },
  { // 용가리: 날기
    speed: 9.5, jump: 11, flaps: 99, fall: 6, cool: 7, atk: '불 뿜기', sp: '화염 돌진',
    *attack(b, r) {
      b.pose({ neck: -0.2, jaw: 0.7 }, 30); Sfx.noise(700, 0.5, 0.7);
      for (let i = 0; i < 9; i++) {
        r.smash(b.x + b.facing * 4, b.y - 0.6, 5.4, 2.7, true);
        for (let k = 0; k < 5; k++) r.fx.particle({ x: b.x + b.facing * 2.2, y: b.y + 1.5, z: 0.4, vx: b.facing * rand(9, 20), vy: rand(-5, 2.5), drag: 1.5, size: rand(0.2, 0.5), life: rand(0.25, 0.42), color: pickOne([0xffe27a, 0xff9a2a, 0xff5214]) });
        yield 0.05;
      }
      b.pose({ neck: 0, jaw: 0 }, 12);
    },
    *special(b, r) {
      const s = b.facing; b.lock = true; b.free = true; b.pose({ lean: 0.15, jaw: 0.6 }, 20); Sfx.roar(170); yield 0.15;
      for (const pass of [s, -s]) {
        b.facing = pass; b.dash = pass * 34;
        while (pass > 0 ? b.x < 13 : b.x > -13) { r.smash(b.x, b.y - 1.2, 5, 4.6, true); for (let k = 0; k < 3; k++) r.fx.particle({ x: b.x + rand(-1, 1), y: b.y + rand(-0.8, 2.4), z: 0.4, vy: rand(0, 3), size: rand(0.3, 0.6), life: 0.6, color: pickOne([0xffe27a, 0xff9a2a, 0xff5214]) }); yield 0.02; }
        b.dash = 0; b.y = 0.2; yield 0.08;
      }
      b.facing = s; b.dash = s * 20; yield 0.25; b.dash = 0; b.free = false; b.pose({ lean: 0, jaw: 0 }, 10);
    },
  },
  { // 마법사
    speed: 7.5, jump: 13, flaps: 3, fall: 7, cool: 7, atk: '쫓아가는 해골', sp: '뼈 가시 폭풍',
    *attack(b, r) {
      b.pose({ a: 2.4 }, 30); yield 0.1; b.pose({ a: 1.2 }, 40); Sfx.swing('staff');
      for (let i = 0; i < 3; i++) r.shot({ x: b.x + b.facing * 0.8, y: b.y + 1.3 + i * 0.6, vx: b.facing * 13, vy: (i - 1) * 6, r: 0.42, life: 1.8, shape: 'skull', color: 0x35ff8a, homing: 9, blast: 1.1 });
      yield 0.24; b.pose({ a: 0.2 }, 12);
    },
    *special(b, r) {
      b.lock = true; b.pose({ a: 2.8, a2: 2.8 }, 20); Sfx.roar(70); yield 0.25;
      for (let i = 0; i < 10; i++) { for (const d of [-1, 1]) { const x = b.x + d * (1.2 + i * 2); if (Math.abs(x) < 11) { spike(r, x, 4.6, 0xf1ecd8, 0.5); r.smash(x, 0, 2.2, 4.4, true); } } Sfx.hit('bow'); yield 0.06; }
      b.pose({ a: 0.2, a2: 0.3 }, 10);
    },
  },
  { // 문어
    speed: 6, jump: 15, flaps: 0, cool: 7, atk: '촉수 솟구치기', sp: '빨아들여 꿀꺽',
    *attack(b, r) {
      b.pose({ puff: 1 }, 24); yield 0.12; b.pose({ puff: 0 }, 24);
      for (let i = 0; i < 4; i++) { const x = b.x + b.facing * (2 + i * 1.7); if (Math.abs(x) < 11) { spike(r, x, 5.6, 0xe85a80, 0.6); r.smash(x, 0, 2, 5.6, true); } Sfx.swing('hammer'); yield 0.055; }
      yield 0.14;
    },
    *special(b, r) {
      b.lock = true; b.pose({ mouth: 1.4, puff: 0.6 }, 12); Sfx.roar(60); r.pull = 0.75; yield 0.75; r.pull = 0;
      const x = b.x + b.facing * 1.6; b.pose({ mouth: 0, puff: 0 }, 40); r.smash(x, 0, 10, 7); r.quake(x, 1, 5, 0xffffff); yield 0.25;
    },
  },
  { // 로봇
    speed: 6, jump: 16, flaps: 0, cool: 6.5, atk: '맵 끝까지 레이저', sp: '미사일 12발',
    *attack(b, r) {
      b.pose({ a: 1.6, a2: 1.6, squint: 1 }, 24); Sfx.tone('square', 500, 1100, 0.2, 0.2); yield 0.26;
      r.fx.beam(b.x + b.facing * 1.5, b.y + 1.1, b.facing, 0xff3b6a, 0.85, 0.25); Sfx.tone('sawtooth', 1500, 150, 0.35, 0.4); r.fx.shake = 0.3;
      r.smash(b.x + b.facing * 12, b.y, 24, 2.1); yield 0.28; b.pose({ a: 0.3, a2: 0.3, squint: 0 }, 12);
    },
    *special(b, r) {
      b.pose({ a: 2.8, a2: 2.8 }, 20); yield 0.15;
      for (let i = 0; i < 12; i++) { r.shot({ x: b.x, y: b.y + 3.4, vx: rand(-9, 9), vy: 11, r: 0.4, life: 2.4, shape: 'missile', color: 0xff8b2b, homing: 7, delay: 0.18, blast: 1.7 }); Sfx.swing('bow'); yield 0.06; }
      b.pose({ a: 0.3, a2: 0.3 }, 10);
    },
  },
  { // 닌자
    speed: 12.5, jump: 18, flaps: 1, cool: 7, rest: 0.2, atk: '순간 베기', sp: '분신 난무',
    *attack(b, r) {
      const x0 = b.x; b.pose({ a: 2.8, lean: 0.2 }, 60); yield 0.04; b.pose({ a: 0.4, lean: -0.4 }, 60);
      b.x = clamp(b.x + b.facing * 4.6, -10.6, 10.6); b.vy = Math.max(b.vy, 0); r.cut(x0, b.x, b.y); yield 0.17; b.pose({ a: 0.2, lean: 0 }, 14);
    },
    *special(b, r) {
      b.lock = true; const y0 = b.y;
      for (let i = 0; i < 9; i++) {
        const m = pickOne(r.minions.filter(m => !m.dead)); if (!m) break;
        r.fx.smoke(b.x, b.y); const s = Math.random() < 0.5 ? -1 : 1, x0 = clamp(m.x - s * 2.6, -10.6, 10.6); b.facing = s; b.x = clamp(m.x + s * 2.6, -10.6, 10.6); b.y = Math.max(0, m.y); b.vy = 0; b.pose({ a: i % 2 ? 0.4 : 2.6, lean: -0.4 }, 60); r.cut(x0, b.x, b.y); yield 0.1;
      }
      b.pose({ a: 0.2, lean: 0 }, 14);
    },
  },
  { // 막대왕
    speed: 7, jump: 17, flaps: 0, cool: 8, atk: '거대 검 휘두르기', sp: '천둥 심판',
    *attack(b, r) {
      b.swing = !b.swing; const up = b.swing; b.pose(up ? { a: 3, ae: 0.2, lean: -0.25 } : { a: -0.6, ae: 0.2, lean: 0.2 }, 24); yield 0.16;
      r.fx.slash(b.x, b.y + 2.3, b.facing, 0xffd95e, 5.2, up ? 1.9 : -1.1, up ? -0.8 : 1.4, 0.24); r.fx.slash(b.x, b.y + 2.3, b.facing, 0xffffff, 4.7, up ? 1.7 : -0.9, up ? -0.6 : 1.2, 0.18); Sfx.swing('hammer');
      b.pose(up ? { a: 0.5, lean: 0.35 } : { a: 2.4, lean: 0 }, 45); r.smash(b.x + b.facing * 2.4, b.y - 0.3, 6.4, 5); yield 0.22; b.pose({ a: 0.3, lean: 0 }, 10);
    },
    *special(b, r) {
      b.lock = true; b.pose({ a: 3, a2: 3, ae: 0, lean: -0.1 }, 16); Sfx.roar(55); yield 0.35; r.fx.shake = 0.9;
      const xs = [-9.6, -7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2, 9.6].sort(() => Math.random() - 0.5);
      for (const x of xs.slice(0, 7)) { r.fx.thunder(x, 0.9); Sfx.thunder(); r.smash(x, 0, 2.4, 13, true); yield 0.06; }
      yield 0.15; b.pose({ a: 0.3, a2: 0.2, lean: 0 }, 10);
    },
  },
];

// 최고 기록 (이 브라우저에 저장됨)
const Records = {
  key: 'stickfight.rampage',
  all() { try { return JSON.parse(localStorage.getItem(Records.key)) || {}; } catch (e) { return {}; } },
  get: i => Records.all()[i] || 0,
  set(i, n) { const a = Records.all(); a[i] = n; try { localStorage.setItem(Records.key, JSON.stringify(a)); } catch (e) { /* 저장이 막힌 브라우저 */ } },
};

// 메뉴에 쓸 보스 얼굴. 처음 열 때 한 번만 그림
function bossIcons(game) {
  if (game.bossPics) return game.bossPics;
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40), r = game.renderer;
  s.add(new THREE.HemisphereLight(0xffffff, 0x88a0aa, 2.2));
  const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(3, 5, 6); s.add(l);
  cam.position.set(0, 0, 20);
  r.setPixelRatio(1); r.setSize(220, 220, false);
  game.bossPics = BOSSES.map(def => {
    const e = { J: {}, t: 0.4, v: {}, vx: 0, vy: 0, grounded: true, weak: 0, hp: 1, max: 1, rage: 1, size: 1, body: new THREE.Group(), game }, holder = new THREE.Group();
    def.build(e, e.body); def.animate(e, {}, 0.4, 0.016);
    for (const k of ['shield', 'aura']) if (e.J[k]) e.J[k].visible = false;
    e.body.rotation.y = -0.6;
    const box = new THREE.Box3().setFromObject(e.body), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
    e.body.position.sub(c); holder.add(e.body); holder.scale.setScalar(1.85 / Math.max(z.x, z.y));
    s.add(holder); r.render(s, cam); s.remove(holder);
    const url = r.domElement.toDataURL();
    holder.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== INK) o.material.dispose(); } });
    return url;
  });
  game.resize();
  return game.bossPics;
}

// ── 사람이나 컴퓨터가 조종하는 보스 (보스 되기, 보스 난투가 같이 씀) ──
// minions는 이 보스가 때릴 수 있는 대상 목록, smash는 네모 안의 대상을 때리는 함수
class BossPilot {
  constructor(game, index, x = 0) {
    Object.assign(this, { game, fx: game.fx, index, kit: KITS[index], minions: [], shots: [], pull: 0, cd: 0, atk: 0, jump: 0, flaps: 0, t: 0, cast: null });
    this.boss = new Enemy(this, { ...BOSSES[index], fly: true, brain: b => this.brain(b) }, x, 0);
    Object.assign(this.boss, { lock: false, dash: 0, grounded: true, wait: 0, facing: 1 });
  }
  dispose() { this.boss.dispose(); this.shots.forEach(s => this.drop(s)); this.shots = []; }
  begin() {}   // 공격이나 필살기를 시작할 때

  *brain(b) {
    while (true) {
      if (this.game.state === 'fight' && this.input('down') && this.cd <= 0) { this.cd = this.kit.cool; this.begin(true); yield* this.kit.special(b, this); }
      else if (this.game.state === 'fight' && (this.input('attack') || this.atk > 0)) { this.atk = 0; this.begin(false); yield* this.kit.attack(b, this); b.lock = false; b.dash = 0; yield this.kit.rest ?? RAMPAGE.rest; }
      b.lock = false; b.dash = 0;
      yield 0.01;
    }
  }

  // 이동과 중력. dir은 -1, 0, 1
  move(dt, dir, flaps = this.kit.flaps, top = 8.5) {
    const b = this.boss, k = this.kit;
    this.cd = Math.max(0, this.cd - dt); this.pull = Math.max(0, this.pull - dt); this.atk = Math.max(0, this.atk - dt); this.jump = Math.max(0, this.jump - dt);
    if (!b.lock && dir) b.facing = dir;
    const want = b.dash || (b.lock ? 0 : dir * k.speed); b.vx += (want - b.vx) * Math.min(1, dt * (b.dash ? 40 : 14));
    if (this.jump > 0 && !b.lock && (b.grounded || this.flaps > 0)) { if (!b.grounded) this.flaps--; b.vy = k.jump; b.grounded = false; this.jump = 0; Sfx.jump(); }
    if (!b.free) b.vy = Math.max(-(k.fall && !b.lock ? k.fall : 26), b.vy - (k.fall ? 26 : 42) * dt); else b.vy = 0;
    const falling = b.vy < -8;
    b.step(dt);
    if (b.y <= 0) { if (falling) this.stomp(); b.y = 0; b.vy = 0; if (!b.grounded) this.fx.dust(b.x, 0, 8); b.grounded = true; this.flaps = flaps; } else b.grounded = false;
    b.y = Math.min(b.y, top);
    if (this.pull > 0) for (let i = 0; i < 2; i++) { const a = rand(0, 6.28), d = rand(3, 9); this.fx.particle({ x: b.x + b.facing * 1.6 + Math.cos(a) * d, y: 1.4 + Math.abs(Math.sin(a)) * d * 0.6, vx: -Math.cos(a) * d * 2.4, vy: -Math.abs(Math.sin(a)) * d * 1.3, size: 0.14, life: 0.4, color: 0x9fe4f0 }); }
  }
  stomp() {}

  // ── 보스 탄환 ──
  shot(o) {
    const s = { t: 0, vy: 0, g: 0, life: 2, delay: 0, cast: this.cast, ...o };
    s.mesh = bossShot(s); s.mesh.position.set(s.x, s.y, 0.3); this.game.scene.add(s.mesh); this.shots.push(s);
  }
  drop(s) { this.game.scene.remove(s.mesh); s.mesh.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== INK) o.material.dispose(); } }); }
  stepShot(s, dt) {
    s.t += dt; this.cast = s.cast;
    if (s.homing && s.t > s.delay) {
      if (!s.goal || s.goal.dead) { // 아직 아무도 안 노리는 가까운 쪼꼬미
        const taken = new Set(this.shots.map(o => o.goal)); let best = Infinity; s.goal = null;
        for (const m of this.minions) if (!m.dead) { const d = Math.hypot(m.x - s.x, m.y - s.y) + (taken.has(m) ? 8 : 0); if (d < best) { best = d; s.goal = m; } }
      }
      if (s.goal) {
        const sp = Math.max(13, Math.hypot(s.vx, s.vy)), a = Math.atan2(s.vy, s.vx); let d = Math.atan2(s.goal.y + (s.goal.ht || 1.2) / 2 - s.y, s.goal.x - s.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d));
        const n = a + clamp(d, -s.homing * dt, s.homing * dt); s.vx = Math.cos(n) * sp; s.vy = Math.sin(n) * sp;
      }
    }
    s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    s.mesh.position.set(s.x, s.y, 0.3);
    if (s.shape !== 'wave') { s.mesh.rotation.z = Math.atan2(s.vy, s.vx); if (Math.random() < 0.3) this.fx.particle({ x: s.x, y: s.y, size: 0.13, life: 0.3, color: s.color }); }
    const hit = this.minions.some(m => !m.dead && Math.abs(m.x - s.x) < s.r + (m.hw || 0.25) && m.y < s.y + s.r && m.y + (m.ht || 1.1) > s.y - s.r), floor = !s.pierce && s.y < 0.1 && s.vy < 0;
    if (s.pierce) { if (hit) this.smash(s.x, s.y - s.r, s.r * 2, s.r * 2 * (s.tall || 1), true); }
    else if (hit || floor) {
      if (s.shape === 'missile') this.fx.explosion(s.x, s.y, 1.1); else this.fx.burst(s.x, s.y, 10, [s.color, 0xffffff], 7, { size: 0.13 });
      this.smash(s.x, s.y - s.blast, s.blast * 2, s.blast * 2, true); this.drop(s); return false;
    }
    if (s.t > s.life || Math.abs(s.x) > 13 && !s.homing || s.pierce && Math.abs(s.x) > 11) { this.drop(s); return false; }
    return true;
  }

  // 공통 이펙트
  quake(x, y, r, color = 0xffe0a0) { this.fx.shake = Math.max(this.fx.shake, 0.4); this.fx.ring(x, y + 0.1, color, r, 0.4, true); this.fx.dust(x, y, 16); Sfx.boom(); }
  cut(x0, x1, y) {   // 닌자 베기
    const mid = (x0 + x1) / 2, w = Math.abs(x1 - x0) + 2;
    for (const [h, c] of [[0.22, 0xff2a3f], [0.09, 0xffffff]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h * 2), glow(c, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(mid, y + 1, c === 0xffffff ? 0.75 : 0.7); this.fx.temp(m, 0.22, (k, o) => { o.scale.y = 1 - k; o.material.opacity = 1 - k; }); }
    Sfx.swing('sword'); this.smash(mid, y - 0.3, w, 2.8, true);
  }
}

class Rampage extends BossPilot {
  constructor(game, index) {
    super(game, index);
    Object.assign(this, { count: 0, time: RAMPAGE.time, spawnT: 0, best: Records.get(index) });
    const def = this.boss.def;
    STAGE.setSky(def.sky);
    // 쪼꼬미는 수가 많아서 한꺼번에 그림
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; game.scene.add(m); return m; };
    const N = RAMPAGE.max + 40;
    this.head = inst(new THREE.SphereGeometry(0.21, 12, 9), toon(0xffffff), N); this.headInk = inst(new THREE.SphereGeometry(0.25, 12, 9), INK, N);
    this.limb = inst(new THREE.CapsuleGeometry(0.065, 0.3, 3, 7), toon(0xffffff), N * 5); this.limbInk = inst(new THREE.CapsuleGeometry(0.1, 0.3, 3, 7), INK, N * 5);
    this.O = new THREE.Object3D(); this.P = new THREE.Object3D(); this.M = new THREE.Matrix4(); this.C = new THREE.Color();
    for (let i = 0; i < RAMPAGE.start; i++) this.spawn(true);
    $('rampname').textContent = def.name; $('rampbest').textContent = this.best || '-';
  }
  dispose() {
    super.dispose();
    for (const m of [this.head, this.headInk, this.limb, this.limbInk]) { this.game.scene.remove(m); m.geometry.dispose(); if (m.material !== INK) m.material.dispose(); m.dispose(); }
    STAGE.setSky();
  }

  stomp() { const b = this.boss; this.smash(b.x, 0, b.hw * 1.6, 1, true); }   // 착지하면서 밟기
  input(k) { return SOLO_KEYS[k].some(c => this.game.down.has(c)); }

  // ── 쪼꼬미 ──
  spawn(ground) {
    let x; do x = rand(-10.4, 10.4); while (Math.abs(x - this.boss.x) < 3.5);
    const gold = !ground && Math.random() < RAMPAGE.gold;
    this.minions.push({ x, y: ground ? 0 : rand(11, 14), vx: 0, vy: 0, z: rand(-0.3, 0.8), grounded: ground, dir: Math.random() < 0.5 ? -1 : 1, think: rand(0, 0.5), t: rand(0, 9), dead: 0, spin: 0, rot: 0, gold, panic: 0, speed: gold ? 8.5 : rand(3.6, 5.6), color: gold ? 0xffc400 : pickOne([0xf4f1e6, 0xff8f8f, 0x8fd0ff, 0xa8e88a, 0xffc78a, 0xe0a8ff]) });
  }
  // 네모 안의 쪼꼬미를 전부 날림. more면 이어지는 공격이라 소리를 줄임
  smash(x, y, w, h, more) {
    let n = 0;
    for (const m of this.minions) if (!m.dead && Math.abs(m.x - x) < w / 2 + 0.2 && m.y < y + h && m.y + 1.1 > y) { this.kill(m, Math.sign(m.x - this.boss.x) || 1); n++; }
    if (n) { Sfx.hit(more ? 'boomerang' : 'sword'); this.fx.shake = Math.max(this.fx.shake, Math.min(0.5, 0.1 + n * 0.04)); }
    if (n >= 4) this.fx.number(`${n}마리!`, x, Math.min(9, y + 3.4), 'big', this.game.camera);
    return n;
  }
  kill(m, dir) {
    if (this.game.state !== 'fight') return;
    m.dead = 0.001; m.vx = dir * rand(5, 15); m.vy = rand(9, 19); m.spin = -dir * rand(9, 22);
    this.count += m.gold ? RAMPAGE.goldScore : 1;
    this.fx.burst(m.x, m.y + 0.6, m.gold ? 22 : 6, [0xffffff, m.color], m.gold ? 11 : 7, { size: 0.12 });
    if (m.gold) { this.fx.number(`+${RAMPAGE.goldScore}`, m.x, m.y + 1.8, 'swap', this.game.camera); Sfx.homer(); }
    if (this.kit.grow) this.boss.hp = Math.min(this.boss.max * 1.9, this.boss.hp + this.boss.max * this.kit.grow);
  }
  stepMinion(m, dt) {
    m.t += dt;
    if (m.dead) { m.dead += dt; m.vy -= 38 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.spin * dt; return m.dead < 1.3; }
    const b = this.boss, dx = m.x - b.x, near = Math.abs(dx) < b.hw + 3.6 && Math.abs(m.y - b.y) < 4;
    if ((m.think -= dt) <= 0) {
      m.think = rand(0.25, 0.8);
      if (near) { m.dir = Math.sign(dx) || 1; m.panic = 0.8; if (Math.abs(m.x) > 9 && m.dir === Math.sign(m.x)) m.dir = -m.dir; }   // 도망. 구석이면 되돌아 뛰기
      else if (Math.random() < 0.4) m.dir = -m.dir;
      if (m.grounded && Math.random() < (near ? 0.45 : 0.2)) { m.vy = near ? 14 : rand(11, 18); m.grounded = false; }
    }
    m.panic = Math.max(0, m.panic - dt);
    m.vx = m.dir * m.speed * (m.panic > 0 ? 1.35 : 1);
    if (this.pull > 0) { m.vx = Math.sign(b.x + b.facing * 1.6 - m.x) * 17; m.vy += 20 * dt; }
    if (Math.abs(m.x + m.vx * dt) > 10.7) { m.dir = -Math.sign(m.x); m.vx = m.dir * m.speed; }
    m.vy -= 42 * dt;
    const py = m.y; m.x += m.vx * dt; m.y += m.vy * dt; m.grounded = false;
    if (m.vy <= 0) for (const p of STAGE.platforms) if (Math.abs(m.x - p.x) < p.w / 2 && py >= p.y - 0.01 && m.y <= p.y) { m.y = p.y; m.vy = 0; m.grounded = true; }
    if (m.y < 0) { m.y = 0; m.vy = 0; m.grounded = true; }
    return true;
  }

  step(dt) {
    const g = this.game, play = g.state === 'fight';
    this.t += dt;
    if (play) {
      const before = this.time; this.time = Math.max(0, this.time - dt);
      if (this.time < 10 && Math.ceil(before) !== Math.ceil(this.time)) Sfx.tick();
      this.move(dt, (this.input('right') ? 1 : 0) - (this.input('left') ? 1 : 0));
      // 쪼꼬미 채우기
      const goal = RAMPAGE.start + (RAMPAGE.max - RAMPAGE.start) * Math.min(1, this.t / 30);
      if ((this.spawnT -= dt) <= 0 && this.minions.reduce((n, m) => n + (m.dead ? 0 : 1), 0) < goal) { this.spawnT = 1 / RAMPAGE.spawn; if (this.minions.length < RAMPAGE.max + 38) this.spawn(); }
    }
    this.minions = this.minions.filter(m => this.stepMinion(m, dt));
    this.shots = this.shots.filter(s => this.stepShot(s, dt));
    if (play && this.time <= 0) this.finish();
  }
  finish() {
    const g = this.game;
    this.record = this.count > this.best;
    if (this.record) Records.set(this.index, this.count);
    this.boss.vx = 0; this.pull = 0;
    g.setState('ko'); g.banner('시간 끝!', 'go2'); Sfx.bell();
  }

  draw() {
    const { O, P, M, C } = this; let h = 0, l = 0;
    const put = (m, ink, i, c) => { M.multiplyMatrices(O.matrix, P.matrix); m.setMatrixAt(i, M); ink.setMatrixAt(i, M); m.setColorAt(i, c); };
    for (const m of this.minions) {
      const run = Math.abs(m.vx) > 0.5 && m.grounded ? Math.sin(m.t * 15) : 0.5, up = m.panic > 0 || m.dead || !m.grounded, s = m.gold ? 1.15 : 1;
      O.position.set(m.x, m.y + (m.dead ? 0.5 : 0), m.z); O.rotation.set(0, 0, m.rot - (m.dead ? 0 : Math.sign(m.vx) * 0.12)); O.scale.setScalar(s * (m.dead ? Math.max(0.01, 1 - (m.dead / 1.3) ** 4) : 1)); O.updateMatrix();
      C.setHex(m.color);
      const base = m.dead ? -0.5 : 0, limb = (x, y, z, a) => { P.position.set(x + Math.sin(a) * 0.2, base + y - Math.cos(a) * 0.2, z); P.rotation.set(0, 0, a); P.updateMatrix(); put(this.limb, this.limbInk, l++, C); };
      P.position.set(0, base + 1.03, 0); P.rotation.set(0, 0, 0); P.updateMatrix(); put(this.head, this.headInk, h++, C);
      limb(0, 0.82, 0, 0); limb(0, 0.42, -0.08, run * 0.8); limb(0, 0.42, 0.08, -run * 0.8);
      const wave = Math.sin(m.t * 22) * 0.35;
      limb(0, 0.76, -0.12, up ? 2.7 + wave : -run * 0.8); limb(0, 0.76, 0.12, up ? -2.7 + wave : run * 0.8);
    }
    for (const [m, n] of [[this.head, h], [this.headInk, h], [this.limb, l], [this.limbInk, l]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  tick(dt) {
    this.boss.animate(dt, this.t); this.draw();
    const set = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
    set('rampcount', String(this.count)); set('ramptime', String(Math.ceil(this.time)));
    $('ramptimer').classList.toggle('soon', this.time <= 10);
    $('rampgauge').style.transform = `scaleX(${1 - this.cd / this.kit.cool})`;
    set('rampsp', this.cd > 0 ? `필살기 ${Math.ceil(this.cd)}초` : `S  ${this.kit.sp} 준비 완료!`);
    $('rampskill').classList.toggle('full', this.cd <= 0);
  }
}
