// ───────────────────────────────────────────────────────────
//  보스 8마리. 스테이지 순서대로 적혀 있음
//  hp 체력 / power 데미지 배율 / hw 반너비 / ht 키 / tip 공략 힌트
//  brain은 행동 순서표: yield 숫자 = 그만큼(초) 기다림
// ───────────────────────────────────────────────────────────
const HALF = STAGE.half;
const SPH = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
const BOX = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const CYL = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const CONE = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const eyes = (p, x, y, z, r, c) => [-z, z].map(q => part(p, SPH(r, 10, 8), glow(c), x, y, q));
// 같은 패턴이 연달아 나오지 않게 고르기
const chooser = () => { let last = -1; return n => { let k; do k = Math.floor(Math.random() * n); while (k === last && n > 1); return last = k; }; };

// ── 졸병들 ──
const MINI_SLIME = {
  light: true, name: '꼬마 슬라임', hp: 32, hw: 0.55, ht: 0.95, color: 0x7be05a,
  build(b, r) { b.J.s = grp(r); solid(b.J.s, SPH(0.6), toon(0x7be05a, { transparent: true, opacity: 0.88 }), 0, 0.5, 0); eyes(b.J.s, 0.5, 0.65, 0.2, 0.1, 0x14202b); },
  animate(b) { const s = b.grounded ? 0.8 + 0.08 * Math.sin(b.t * 7) : 1.15; b.J.s.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); },
  *brain(b) {
    b.touch = { dmg: 5, effect: { slow: 0.6 }, kx: 6, ky: 6 };
    while (true) { const t = b.near(); b.face(t.x); b.vy = rand(10, 14); b.vx = b.facing * rand(3, 5.5); yield 0.1; while (!b.grounded) yield 0.05; b.vx = 0; yield rand(0.4, 0.8); }
  },
};
const SKELETON = {
  light: true, name: '해골 병사', hp: 26, hw: 0.4, ht: 1.8, color: 0xf1ecd8,
  build(b, r) {
    const m = toon(0xf1ecd8);
    solid(r, SPH(0.28), m, 0, 1.55, 0); eyes(r, 0.22, 1.58, 0.1, 0.07, 0x35ff8a);
    solid(r, CYL(0.05, 0.05, 0.7, 6), m, 0, 0.95, 0, 0.03);
    for (const y of [1.15, 0.98, 0.81]) solid(r, BOX(0.18, 0.06, 0.5), m, 0, y, 0, 0.03);
    b.J.l = [-0.13, 0.13].map(z => { const g = grp(r, 0, 0.62, z); solid(g, CYL(0.05, 0.05, 0.6, 6), m, 0, -0.3, 0, 0.03); return g; });
    b.J.a = grp(r, 0, 1.2, -0.3); solid(b.J.a, CYL(0.045, 0.045, 0.55, 6), m, 0, -0.27, 0, 0.03); solid(b.J.a, BOX(0.8, 0.1, 0.05), toon(0x9aa9b8), 0.4, -0.55, 0, 0.03);
  },
  animate(b, v, t) { const s = Math.abs(b.vx) > 0.5 ? Math.sin(b.t * 11) * 0.6 : 0; b.J.l[0].rotation.z = s; b.J.l[1].rotation.z = -s; b.J.a.rotation.z = v.a || 0; },
  *brain(b) {
    while (true) {
      const t = b.near(); b.face(t.x);
      if (Math.abs(t.x - b.x) > 1.5 || t.y > 2) { b.vx = b.facing * 3.4; yield 0.12; if (t.y > 2 && Math.abs(t.x - b.x) < 1) { b.vx = 0; yield 0.4; } continue; }
      b.vx = 0; b.pose({ a: 2.8 }, 14);
      b.zone({ x: b.x + b.facing * 1.1, y: 0, w: 1.9, h: 1.9, warn: 0.5, dmg: 7, from: b.x }); yield 0.5;
      b.pose({ a: 0.3 }, 34); yield 0.9;
    }
  },
};
const SOLDIER = {
  light: true, name: '하찮은 졸병', hp: 30, hw: 0.35, ht: 1.5, color: 0xd7dde2,
  build(b, r) {
    const m = toon(0xd7dde2);
    solid(r, SPH(0.26), m, 0, 1.28, 0); solid(r, new THREE.CapsuleGeometry(0.09, 0.45, 3, 8), m, 0, 0.8, 0, 0.03);
    b.J.l = [-0.1, 0.1].map(z => { const g = grp(r, 0, 0.52, z); solid(g, new THREE.CapsuleGeometry(0.06, 0.4, 3, 6), m, 0, -0.25, 0, 0.03); return g; });
    b.J.a = [-0.2, 0.2].map(z => { const g = grp(r, 0, 1.0, z); solid(g, new THREE.CapsuleGeometry(0.055, 0.4, 3, 6), m, 0, -0.22, 0, 0.03); return g; });
  },
  animate(b) { const s = Math.sin(b.t * 14) * (b.grounded ? 0.8 : 0.3); b.J.l[0].rotation.z = s; b.J.l[1].rotation.z = -s; b.J.a[0].rotation.z = 2.6 + s * 0.3; b.J.a[1].rotation.z = 2.6 - s * 0.3; },
  *brain(b) {
    b.touch = { dmg: 6, kx: 8, ky: 7 };
    while (true) { const t = b.near(); b.face(t.x); b.vx = b.facing * 5; if (b.grounded && (t.y > 1.5 || Math.random() < 0.15)) b.vy = 17; yield 0.25; }
  },
};
const CLONE = {
  light: true, name: '분신', hp: 1, hw: 0.45, ht: 2.2, color: 0x2a2f45, fly: true,
  build: (b, r) => ninjaBody(b, r), animate: (b, v, t) => ninjaPose(b, v, t),
  onDie(e, raid) { raid.game.fx.smoke(e.x, e.y); raid.game.fx.number('가짜!', e.x, e.y + 2.6, 'block', raid.game.camera); },
  *brain(b, raid) { while (true) { yield rand(0.9, 1.5); shuriken(b, raid, 1); } },
};

// ── 닌자 몸 (본체와 분신이 똑같이 생김) ──
function ninjaBody(b, r) {
  const m = toon(0x2a2f45), red = toon(0xe0263c);
  solid(r, SPH(0.32), m, 0, 1.95, 0); part(r, BOX(0.2, 0.13, 0.5), toon(0xf0d2b0), 0.2, 1.98, 0); eyes(r, 0.31, 1.98, 0.11, 0.05, 0xff2a3f);
  part(r, CYL(0.33, 0.33, 0.08), red, 0, 2.12, 0);
  b.J.scarf = grp(r, -0.25, 1.68, 0);
  for (let i = 0; i < 4; i++) part(b.J.scarf, BOX(0.36, 0.13, 0.05), red, -0.2 - i * 0.32, 0, 0);
  solid(r, new THREE.CapsuleGeometry(0.17, 0.55, 4, 10), m, 0, 1.3, 0);
  b.J.l = [-0.13, 0.13].map(z => { const g = grp(r, 0, 0.95, z); solid(g, new THREE.CapsuleGeometry(0.1, 0.7, 4, 8), m, 0, -0.45, 0, 0.035); return g; });
  b.J.a = [-0.28, 0.28].map(z => { const g = grp(r, 0, 1.62, z); solid(g, new THREE.CapsuleGeometry(0.08, 0.6, 4, 8), m, 0, -0.35, 0, 0.035); part(g, BOX(1.25, 0.09, 0.04), glow(0xdfe8ee), 0.55, -0.72, 0); return g; });
}
function ninjaPose(b, v, t) {
  const J = b.J;
  J.scarf.children.forEach((c, i) => { c.position.y = Math.sin(b.t * 9 - i * 0.9) * 0.07 * (i + 1); });
  J.a[0].rotation.z = v.a || 0; J.a[1].rotation.z = v.a2 ?? 0.4;
  J.l[0].rotation.z = v.l || 0; J.l[1].rotation.z = -(v.l || 0);
  b.body.rotation.z = v.lean || 0;
}
function shuriken(b, raid, n) {
  const t = b.near(); b.face(t.x); b.pose({ a: 1.6 }, 40);
  const a = Math.atan2(t.y + 1 - b.y - 1.3, t.x - b.x);
  for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * 0.24; raid.ball({ x: b.x + b.facing * 0.6, y: b.y + 1.4, vx: Math.cos(q) * 13, vy: Math.sin(q) * 13, r: 0.24, dmg: 7, color: 0xb8c4d2, shape: 'shuriken', spin: 25, life: 2 }); }
  Sfx.swing('dagger');
}

const BOSSES = [
  // ── 1. 골렘: 느리지만 묵직함. 큰 공격 뒤에 지쳐서 약점이 드러남 ──
  {
    name: '돌머리 골렘', power: 0.9, tip: '점프 찍기 뒤에 어지러워할 때가 기회!', hp: 560, hw: 1.3, ht: 3.4, color: 0x8b9a6d, sky: ['#5a7f5c', '#a3c08a', '#e6e8c0'],
    build(b, r) {
      const st = toon(0x8b8f86), dk = toon(0x62675f), moss = toon(0x6fa04a), J = b.J;
      J.torso = grp(r, 0, 1.5, 0);
      solid(J.torso, new THREE.DodecahedronGeometry(1.15, 0), st, 0, 0.55, 0); part(J.torso, SPH(0.75, 10, 6), moss, -0.25, 1.35, 0).scale.y = 0.4;
      J.core = part(J.torso, new THREE.OctahedronGeometry(0.34, 0), glow(0xffb02e), 0.98, 0.5, 0);
      J.head = grp(J.torso, 0.35, 1.55, 0); solid(J.head, BOX(0.95, 0.75, 1.05), st, 0, 0.2, 0); part(J.head, BOX(1.0, 0.2, 1.1), moss, 0, 0.62, 0);
      eyes(J.head, 0.5, 0.25, 0.24, 0.11, 0xffd23a); part(J.head, BOX(0.1, 0.1, 0.6), dk, 0.48, -0.05, 0);
      J.a = [-1.15, 1.15].map(z => { const g = grp(J.torso, 0.1, 1.1, z); solid(g, BOX(0.5, 1.1, 0.5), dk, 0, -0.5, 0); solid(g, new THREE.DodecahedronGeometry(0.58, 0), st, 0, -1.3, 0); return g; });
      J.l = [-0.55, 0.55].map(z => solid(r, BOX(0.7, 0.95, 0.65), dk, 0, 0.47, z));
    },
    animate(b, v, t) {
      const J = b.J, w = Math.abs(b.vx) > 0.3 && b.grounded ? Math.sin(b.t * 6) : 0;
      J.torso.position.y = 1.5 - (v.squat || 0) * 0.5 + Math.sin(t * 2) * 0.04; J.torso.rotation.z = -(v.lean || 0) + w * 0.06;
      J.a[0].rotation.z = (v.a || 0) + w * 0.4; J.a[1].rotation.z = (v.a2 || 0) - w * 0.4;
      J.l[0].position.x = w * 0.35; J.l[1].position.x = -w * 0.35;
      J.head.rotation.z = b.weak > 0 ? Math.sin(t * 8) * 0.3 : 0;
      J.core.rotation.x = t * 2; J.core.scale.setScalar(b.weak > 0 ? 1.7 : b.rage < 0.5 ? 1.3 : 1);
    },
    *brain(b, raid) {
      const pick = chooser(), fx = raid.game.fx;
      while (true) {
        b.speed = b.rage < 0.5 ? 1.3 : 1;
        const k = pick(3), t = b.near();
        if (k === 0) {   // 내려치기 + 양쪽 충격파
          yield* b.walkTo(t.x - Math.sign(t.x - b.x) * 2.3, 4.2, 1.6); b.face(t.x);
          b.pose({ a: 2.9, a2: 2.9, lean: -0.25 }, 7);
          const x = b.x + b.facing * 2.4;
          b.zone({ x, y: 0, w: 3.8, h: 2.8, warn: 0.75, dmg: 14, ky: 11, from: b.x, fx() { fx.shake = 0.6; fx.dust(x, 0, 24); fx.ring(x, 0.1, 0xd8c79a, 3, 0.4, true); Sfx.boom(); for (const d of [-1, 1]) raid.wave(x + d, d, 8.5, { dmg: 8, color: 0x8b8f86 }); } });
          yield 0.75; b.pose({ a: 0.9, a2: 0.9, lean: 0.45 }, 40); yield 0.8;
        } else if (k === 1) {   // 점프 찍기 → 어지러움
          b.pose({ squat: 1, a: -0.6, a2: -0.6 }, 8); yield 0.5;
          const tx = clamp(b.any().x, -9, 9), T = 1.0;
          b.pose({ squat: 0, a: 2.6, a2: 2.6 }, 14); b.vy = 21; b.vx = (tx - b.x) / T; b.face(tx);
          raid.zone({ x: tx, y: 0, w: 4.4, h: 2.4, warn: T, dmg: 17, ky: 13, fx() { fx.shake = 0.8; fx.dust(tx, 0, 34); fx.ring(tx, 0.1, 0xffe0a0, 4, 0.5, true); Sfx.boom(); for (const d of [-1, 1]) { raid.wave(tx + d * 2, d, 10, { dmg: 8, color: 0x8b8f86 }); if (b.rage < 0.5) raid.wave(tx + d, d, 6, { dmg: 8, color: 0x8b8f86 }); } } });
          yield T * b.speed; b.vx = 0; b.pose({ squat: 0.8, a: 0.3, a2: 0.3 }, 30); b.weak = 1.8; yield 1.8 * b.speed; b.pose({ squat: 0 }, 8);
        } else {   // 바위 던지기
          for (let i = 0; i < (b.rage < 0.5 ? 4 : 3); i++) {
            const p = b.any(); b.face(p.x); b.pose({ a: 3.0 }, 14); yield 0.4;
            b.pose({ a: 1.0, lean: 0.25 }, 40); raid.lob(b.x + b.facing * 0.8, 3.6, p.x, p.y + 0.6, 0.85, { r: 0.6, dmg: 10, color: 0x8b8f86, shape: 'rock', spin: 6 }); Sfx.swing('hammer'); yield 0.35;
          }
        }
        b.pose({ a: 0, a2: 0, lean: 0, squat: 0 }, 8); yield 0.8;
      }
    },
  },

  // ── 2. 왕슬라임: 맞을수록 작아지고 빨라짐. 새끼를 떨어뜨림 ──
  {
    name: '왕슬라임', power: 0.8, tip: '맞을수록 작아지고 빨라진다. 초록 웅덩이는 밟지 마!', hp: 620, hw: 1.7, ht: 2.7, color: 0x57c93b, sky: ['#2c7f78', '#7fd0a0', '#eef7c2'],
    build(b, r) {
      const J = b.J; J.s = grp(r);
      solid(J.s, SPH(1.75, 26, 18), toon(0x57c93b, { transparent: true, opacity: 0.86 }), 0, 1.35, 0, 0.07).scale.y = 0.82;
      part(J.s, SPH(0.6), toon(0x2f8f2a), -0.2, 1.1, 0);
      eyes(J.s, 1.42, 1.75, 0.5, 0.3, 0xffffff); eyes(J.s, 1.66, 1.75, 0.46, 0.15, 0x14202b); part(J.s, BOX(0.12, 0.16, 0.9), glow(0x1c4a18), 1.66, 1.1, 0);
      const c = grp(J.s, 0, 2.75, 0); solid(c, CYL(0.62, 0.55, 0.35, 8), toon(0xffc94d), 0, 0, 0);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; part(c, CONE(0.14, 0.4, 5), toon(0xffc94d), Math.cos(a) * 0.52, 0.32, Math.sin(a) * 0.52); }
      part(c, new THREE.OctahedronGeometry(0.16, 0), glow(0xff3b5c), 0.6, 0.02, 0); J.crown = c;
    },
    animate(b, v, t) {
      const q = 1 + (b.grounded ? -(v.sq || 0) * 0.4 + Math.sin(t * 5) * 0.04 : clamp(Math.abs(b.vy) * 0.018, 0, 0.35));
      b.J.s.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); b.J.crown.rotation.y = t * 0.6;
      b.size += (0.5 + 0.5 * b.rage - b.size) * 0.05; b.hw = 1.7 * b.size; b.ht = 2.7 * b.size;
    },
    *brain(b, raid) {
      const pick = chooser(), fx = raid.game.fx; let spawned = 0;
      const land = () => { fx.shake = Math.max(fx.shake, 0.4); fx.burst(b.x, 0.3, 22, [0x57c93b, 0xb6f59a], 11, { size: 0.22, g: 18 }); fx.ring(b.x, 0.08, 0x9df07a, 3 * b.size + 0.6, 0.35, true); Sfx.boom(); };
      while (true) {
        b.speed = 1.6 - 0.6 * b.rage;
        if (spawned < 3 && b.rage < 0.8 - spawned * 0.27) {   // 새끼 떨어뜨리기
          spawned++; b.pose({ sq: 1 }, 10); yield 0.5; Sfx.roar(180);
          for (const d of [-1, 1]) { const e = raid.spawn(MINI_SLIME, clamp(b.x + d * 1.5, -10, 10), 1.4); e.vy = 13; e.vx = d * 4; }
          b.pose({ sq: 0 }, 20); yield 0.6;
        }
        const k = pick(3);
        if (k === 0) {   // 통통 3연속 점프
          for (let i = 0; i < 3; i++) {
            const tx = clamp(b.near().x, -9.4, 9.4), T = 0.86; b.pose({ sq: 1 }, 14); yield 0.32; b.pose({ sq: 0 }, 30); b.face(tx); b.vy = 18; b.vx = (tx - b.x) / T;
            raid.zone({ x: tx, y: 0, w: 3.6 * b.size + 0.5, h: 1.6, warn: T, dmg: 12, ky: 12, color: 0x57c93b, fx: land });
            yield T * b.speed; b.vx = 0; yield 0.22;
          }
        } else if (k === 1) {   // 끈적 웅덩이 뱉기
          b.pose({ sq: 0.7 }, 10); yield 0.45; b.pose({ sq: -0.3 }, 30); Sfx.swing('staff');
          for (let i = 0; i < 4; i++) {
            const tx = clamp(i < 2 ? raid.game.fighters[i].x : rand(-9, 9), -9.5, 9.5);
            raid.lob(b.x, b.ht, tx, 0.2, rand(0.8, 1.1), { r: 0.42, dmg: 6, color: 0x7be05a, shape: 'drop', effect: { slow: 1 }, end: h => raid.zone({ x: h.x, y: 0, w: 2.6, h: 0.5, warn: 0.01, on: 4, linger: true, dmg: 4, ky: 5, kx: 3, color: 0x57c93b, effect: { slow: 1.2 }, stun: 0.05 }) });
          }
          yield 0.9;
        } else {   // 납작 엎드렸다가 사방으로 튀기기
          b.pose({ sq: 1.3 }, 7); b.zone({ x: b.x, y: 0, w: b.hw * 2 + 3.4, h: b.ht + 1, warn: 0.85, dmg: 13, ky: 12, color: 0x57c93b, fx() { land(); for (let i = 0; i < 8; i++) { const a = 0.35 + i / 7 * 2.44; raid.ball({ x: b.x, y: 1.4, vx: Math.cos(a) * 9, vy: Math.sin(a) * 14, g: 24, r: 0.32, dmg: 6, color: 0x7be05a, shape: 'drop' }); } } });
          yield 0.85; b.pose({ sq: -0.6 }, 40); yield 0.4; b.pose({ sq: 0 }, 8); b.weak = 1.1; yield 1.1;
        }
        yield 0.45;
      }
    },
  },

  // ── 3. 드래곤: 하늘을 날고, 바닥 전체에 불을 뿜음. 발판으로 피하기 ──
  {
    name: '용가리', power: 0.68, tip: '바닥에 불을 뿜으면 발판 위로! 땅에 내려앉았을 때 때려!', hp: 620, hw: 1.7, ht: 2.2, color: 0xe0452c, fly: true, x: 6, sky: ['#4a1420', '#b8452c', '#ffcf7a'],
    build(b, r) {
      const red = toon(0xd63d28), bel = toon(0xffcf7a), dk = toon(0x7d1c1a), J = b.J;
      J.body = grp(r, 0, 1.1, 0);
      solid(J.body, SPH(0.95), red, 0, 0, 0).scale.set(1.35, 0.9, 0.9); part(J.body, SPH(0.8), bel, 0.18, -0.2, 0).scale.set(1.3, 0.8, 0.8);
      J.neck = grp(J.body, 1.0, 0.4, 0); solid(J.neck, CYL(0.3, 0.46, 0.9), red, 0.25, 0.3, 0).rotation.z = -0.6;
      J.head = grp(J.neck, 0.7, 0.78, 0); solid(J.head, BOX(0.7, 0.55, 0.62), red, 0, 0, 0); solid(J.head, BOX(0.62, 0.28, 0.48), red, 0.55, 0, 0);
      J.jaw = grp(J.head, 0.2, -0.22, 0); solid(J.jaw, BOX(0.72, 0.14, 0.44), dk, 0.35, 0, 0);
      eyes(J.head, 0.28, 0.2, 0.3, 0.1, 0xffe84a); for (const z of [-0.2, 0.2]) solid(J.head, CONE(0.11, 0.55, 6), bel, -0.3, 0.45, z, 0.03).rotation.z = 0.6;
      const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(-0.5, 2.3); shape.lineTo(-0.9, 1.4); shape.lineTo(-1.4, 1.9); shape.lineTo(-1.45, 1.0); shape.lineTo(-1.9, 0.9); shape.lineTo(-1.1, -0.1);
      J.w = [-0.5, 0.5].map(z => { const g = grp(J.body, 0.35, 0.5, z), m = new THREE.Mesh(new THREE.ShapeGeometry(shape), toon(0xa32a20, { side: THREE.DoubleSide })); m.castShadow = true; m.scale.setScalar(1.15); g.add(m); return g; });
      J.tail = []; let p = J.body; for (let i = 0; i < 5; i++) { p = grp(p, i ? -0.5 : -1.05, i ? 0 : -0.05, 0); solid(p, SPH(0.42 - i * 0.065, 10, 8), red, -0.2, 0, 0, 0.04); J.tail.push(p); } part(p, CONE(0.25, 0.5, 4), dk, -0.6, 0, 0).rotation.z = Math.PI / 2;
      for (const x of [-0.35, 0.35]) for (const z of [-0.45, 0.45]) solid(J.body, CYL(0.14, 0.18, 0.5, 8), dk, x, -0.85, z, 0.03);
      for (let i = 0; i < 4; i++) part(J.body, CONE(0.13, 0.4, 5), bel, 0.6 - i * 0.45, 0.95 - i * 0.05, 0);
    },
    animate(b, v, t) {
      const J = b.J, sp = v.tired > 0.5 ? 3 : 9;
      J.w[0].rotation.x = -0.5 - Math.sin(t * sp) * (v.tired > 0.5 ? 0.15 : 0.75); J.w[1].rotation.x = 0.5 + Math.sin(t * sp) * (v.tired > 0.5 ? 0.15 : 0.75);
      J.body.position.y = 1.1 + (v.tired > 0.5 ? Math.sin(t * 7) * 0.05 : Math.sin(t * sp + 1) * 0.12); J.body.rotation.z = v.lean || 0;
      J.jaw.rotation.z = -(v.jaw || 0); J.neck.rotation.z = v.neck || 0;
      J.tail.forEach((g, i) => { g.rotation.z = Math.sin(t * 3 - i * 0.7) * 0.16; g.rotation.y = Math.sin(t * 2.3 - i * 0.6) * 0.2; });
    },
    *brain(b, raid) {
      const pick = chooser(), fx = raid.game.fx; let n = 0;
      const rest = function* () { b.pose({ tired: 1, jaw: 0.35, neck: -0.4, lean: 0 }, 6); yield* b.flyTo(clamp(b.near().x * 0.5, -5, 5), 0, 0.7); b.weak = 2.4; yield 2.4; b.pose({ tired: 0, jaw: 0, neck: 0 }, 6); };
      while (true) {
        b.speed = b.rage < 0.5 ? 1.25 : 1;
        const k = pick(3);
        if (k === 0) {   // 바닥 전체 화염 브레스
          const s = Math.random() < 0.5 ? -1 : 1; yield* b.flyTo(s * 9, 0.6, 0.8); b.facing = -s;
          b.pose({ neck: 0.6, jaw: 0.1 }, 8); Sfx.roar(110);
          b.zone({ x: 0, y: 0, w: HALF * 2, h: 2.5, warn: 1.25, on: 1.3, dmg: 16, ky: 12, dir: -s, color: 0xff7a1a, linger: true, effect: { burn: 1.5 }, fx() { b.pose({ neck: -0.3, jaw: 0.7 }, 24); Sfx.noise(700, 1.4, 1); },
            each() { for (let i = 0; i < 5; i++) fx.particle({ x: s * rand(6, 8), y: rand(0.8, 2.2), z: 0.5, vx: -s * rand(10, 27), vy: rand(-2, 2), size: rand(0.25, 0.6), life: rand(0.4, 0.8), color: pickOne([0xffe27a, 0xff9a2a, 0xff5214]) }); } });
          yield 1.25 + 1.4; b.pose({ neck: 0, jaw: 0 }, 8);
        } else if (k === 1) {   // 가로지르는 돌진
          for (let i = 0; i < (b.rage < 0.5 ? 3 : 2); i++) {
            const s = Math.sign(b.x) || 1, ty = pickOne([0.1, 3.3, clamp(b.any().y, 0.1, 7)]); b.free = true;
            yield* b.flyTo(s * 12, ty, 0.55); b.facing = -s; b.pose({ lean: 0.15 }, 12);
            raid.zone({ x: 0, y: ty, w: 24, h: 2.1, warn: 0.6, on: 0.05, dmg: 0, except: () => true }); yield 0.6 * b.speed; Sfx.roar(170);
            b.touch = { dmg: 15, ky: 12, kx: 13, dir: -s }; yield* b.flyTo(-s * 12, ty, 0.75); b.touch = null;
          }
          b.free = false; b.pose({ lean: 0 }, 8);
        } else {   // 불덩이 비
          yield* b.flyTo(rand(-3, 3), 8.2, 0.8); b.pose({ jaw: 0.7, neck: 0.5 }, 14); Sfx.roar(130);
          for (let i = 0; i < (b.rage < 0.5 ? 9 : 6); i++) {
            const tx = clamp(i % 3 === 0 ? b.any().x : rand(-10, 10), -10, 10);
            raid.zone({ x: tx, y: 0, w: 1.7, h: 9, warn: 0.8, on: 0.05, dmg: 0, except: () => true });
            raid.ball({ x: tx, y: 9 + 0.8 * 15, vx: 0, vy: -15, r: 0.55, dmg: 12, color: 0xff7a1a, effect: { burn: 1 }, end: h => { fx.explosion(h.x, 0.4, 1.1); raid.zone({ x: h.x, y: 0, w: 1.8, h: 0.8, warn: 0.01, on: 1.6, linger: true, dmg: 5, color: 0xff7a1a, effect: { burn: 0.8 }, each: z => { if (Math.random() < 0.4) fx.particle({ x: z.x + rand(-0.8, 0.8), y: 0.2, z: 0.4, vy: rand(1, 4), size: 0.2, life: 0.4, color: 0xff9a2a }); } }); } });
            yield 0.24;
          }
          yield 0.8; b.pose({ jaw: 0, neck: 0 }, 8);
        }
        if (++n % 2 === 0) yield* rest(); else { yield* b.flyTo(rand(-5, 5), 1.6, 0.7); yield 0.9; }
      }
    },
  },

  // ── 4. 네크로맨서: 부하가 살아 있으면 무적. 순간이동 ──
  {
    name: '뼈다귀 마법사', power: 0.65, tip: '해골 병사가 살아 있으면 무적! 부하부터 처리해!', hp: 480, hw: 0.75, ht: 2.7, color: 0x35c98a, fly: true, x: 0, sky: ['#14182e', '#2c4a5c', '#7fb09a'],
    build(b, r) {
      const robe = toon(0x23384a), bone = toon(0xf1ecd8), J = b.J;
      solid(r, CONE(0.85, 1.9, 12), robe, 0, 1.0, 0); part(r, new THREE.TorusGeometry(0.62, 0.07, 6, 20), toon(0x35c98a), 0, 0.55, 0).rotation.x = Math.PI / 2;
      J.head = grp(r, 0, 2.15, 0); solid(J.head, SPH(0.42), bone, 0.05, 0, 0); solid(J.head, BOX(0.36, 0.2, 0.42), bone, 0.18, -0.36, 0); eyes(J.head, 0.38, 0.03, 0.16, 0.12, 0x35ff8a);
      solid(J.head, CONE(0.52, 0.95, 10), robe, -0.12, 0.5, 0).rotation.z = 0.25;
      J.a = [-0.6, 0.6].map(z => { const g = grp(r, 0, 1.65, z); solid(g, CYL(0.1, 0.2, 0.75, 8), robe, 0, -0.35, 0); part(g, SPH(0.12), bone, 0, -0.8, 0); return g; });
      solid(J.a[0], CYL(0.05, 0.05, 2.1, 6), toon(0x5a4632), 0.1, -0.6, 0, 0.03); J.orb = part(J.a[0], new THREE.IcosahedronGeometry(0.24, 1), glow(0x35ff8a), 0.1, 0.6, 0);
      J.shield = part(r, SPH(1.75, 20, 14), glow(0x35ff8a, { transparent: true, opacity: 0.25, depthWrite: false }), 0, 1.3, 0); J.shield.castShadow = false;
    },
    animate(b, v, t) {
      const J = b.J; b.body.position.y = Math.sin(t * 2.4) * 0.14; J.a[0].rotation.z = v.a || 0.2; J.a[1].rotation.z = v.a2 || 0.3;
      J.orb.scale.setScalar(1 + Math.sin(t * 8) * 0.15 + (v.a || 0) * 0.2); J.shield.visible = b.immune; J.shield.scale.setScalar(1 + Math.sin(t * 6) * 0.03); J.head.rotation.z = b.weak > 0 ? -0.5 : 0;
    },
    *brain(b, raid) {
      const pick = chooser(), fx = raid.game.fx, spots = [[-6.2, 3.3], [6.2, 3.3], [0, 6.5], [-8, 0.2], [8, 0.2], [0, 0.2]]; let turn = 0;
      const blink = function* () { fx.smoke(b.x, b.y); b.hidden = true; b.invuln = 0.35; Sfx.swing('staff'); yield 0.3; const s = pickOne(spots.filter(s => Math.abs(s[0] - b.x) > 2)); [b.x, b.y] = s; b.hidden = false; fx.smoke(b.x, b.y); b.face(b.near().x); yield 0.25; };
      while (true) {
        b.speed = b.rage < 0.5 ? 1.25 : 1;
        if (turn++ % 4 === 0) {   // 부하 소환 → 전부 잡을 때까지 무적
          yield* blink(); b.pose({ a: 2.7, a2: 2.7 }, 9); Sfx.roar(70); yield 0.6;
          for (let i = 0; i < (b.rage < 0.5 ? 4 : 3); i++) { raid.spawn(SKELETON, clamp((i - 1) * 5 + rand(-1, 1), -9, 9), 0); yield 0.15; }
          b.immune = true; b.pose({ a: 0.4, a2: 0.4 }, 8);
        }
        const k = pick(3);
        if (k === 0) {   // 쫓아오는 해골
          b.pose({ a: 2.4 }, 14); yield 0.4;
          for (let i = 0; i < (b.immune ? 2 : 3); i++) { b.pose({ a: 1.2 }, 30); b.face(b.near().x); raid.ball({ x: b.x + b.facing * 0.8, y: b.y + 2.2, vx: b.facing * 6.2, vy: 2 + i, r: 0.4, dmg: 9, color: 0x35ff8a, shape: 'skull', homing: 1.9, homeTime: 2.6, life: 4 }); yield 0.45; b.pose({ a: 2.2 }, 20); }
        } else if (k === 1) {   // 뼈 가시가 줄줄이
          const s = Math.random() < 0.5 ? -1 : 1; b.pose({ a: 2.6, a2: 2.6 }, 12); yield 0.3;
          for (let i = 0; i < 9; i++) {
            const x = s * (-9.6 + i * 2.4);
            b.zone({ x, y: 0, w: 1.7, h: 2.7, warn: 0.75, dmg: 12, ky: 14, color: 0xf1ecd8, fx() { spike(raid, x, 2.8, 0xf1ecd8, 0.34); Sfx.hit('bow'); } }); yield 0.13;
          }
          yield 0.7;
        } else {   // 혼란의 저주
          b.pose({ a: 2.9 }, 12); for (const f of raid.alive()) b.zone({ x: f.x, y: Math.max(0, f.y - 0.2), w: 2.8, h: 3, warn: 0.95, dmg: 7, color: 0x35ff8a, follow: f, effect: { confuse: 2.4 }, fx(z) { fx.ring(z.x, z.y + 1.4, 0x35ff8a, 2.2); } });
          yield 1.2;
        }
        b.pose({ a: 0.2, a2: 0.3 }, 8);
        if (b.immune && !raid.minions().length) { b.immune = false; b.weak = 3.2; [b.x, b.y] = [clamp(b.x, -8, 8), 0.2]; fx.explosion(b.x, 1.4, 1.6); yield 3.2; }
        yield 0.35; if (!b.immune || Math.random() < 0.6) yield* blink();
        yield b.immune ? 0.7 : 0.35;
      }
    },
  },

  // ── 5. 크라켄: 자리를 옮겨 다니며 촉수, 먹물, 소용돌이 ──
  {
    name: '바다괴물 문어대왕', power: 0.82, tip: '빨아들이면 반대로 도망쳐! 입 앞이 제일 위험하다!', hp: 760, hw: 1.9, ht: 3.3, color: 0xff6f91, x: 7.6, sky: ['#0b2b4f', '#1f6f96', '#8fd8d8'],
    build(b, r) {
      const p = toon(0xe85a80), lt = toon(0xffc2d0), J = b.J;
      J.b = grp(r); solid(J.b, SPH(1.55, 22, 16), p, 0, 2.0, 0, 0.07).scale.set(1.05, 1.15, 1.05);
      for (const [x, y, z] of [[-0.4, 3.2, 0.7], [-0.9, 2.6, -0.8], [0.2, 3.5, -0.3]]) part(J.b, SPH(0.24, 8, 6), toon(0xc23f66), x, y, z);
      eyes(J.b, 1.3, 2.3, 0.62, 0.38, 0xfff6c9); J.pup = eyes(J.b, 1.62, 2.3, 0.6, 0.17, 0x14202b);
      J.mouth = part(J.b, CYL(0.42, 0.5, 0.25, 14), toon(0x5a1430), 1.4, 1.35, 0); J.mouth.rotation.z = Math.PI / 2;
      J.t = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3, g = grp(J.b, Math.cos(a) * 1.0, 0.8, Math.sin(a) * 1.0); g.rotation.y = -a; const seg = []; let q = g; for (let k = 0; k < 4; k++) { q = grp(q, k ? 0.42 : 0, 0, 0); solid(q, SPH(0.36 - k * 0.07, 10, 8), p, 0.2, 0, 0, 0.04); part(q, SPH(0.13 - k * 0.02, 6, 5), lt, 0.25, -0.24, 0); seg.push(q); } J.t.push(seg); }
    },
    animate(b, v, t) {
      const J = b.J; J.b.position.y = -(v.sink || 0) * 4.4 + Math.sin(t * 2) * 0.08; J.b.scale.setScalar(1 + (v.puff || 0) * 0.16);
      J.mouth.scale.set(1 + (v.mouth || 0) * 1.3, 1, 1 + (v.mouth || 0) * 1.3); J.pup.forEach(e => e.scale.setScalar(b.weak > 0 ? 0.5 : 1));
      J.t.forEach((s, i) => s.forEach((g, k) => { g.rotation.z = (k ? 0.24 : -0.35) + Math.sin(t * 3 + i - k * 0.8) * 0.2; }));
    },
    *brain(b, raid) {
      const pick = chooser(), fx = raid.game.fx; let n = 0;
      b.face(0);
      while (true) {
        b.speed = b.rage < 0.5 ? 1.25 : 1; const k = pick(4);
        if (k === 0) {   // 바닥에서 솟는 촉수
          b.pose({ puff: 1 }, 7); yield 0.4;
          for (let w = 0; w < (b.rage < 0.5 ? 3 : 2); w++) {
            const xs = raid.alive().map(f => f.x); while (xs.length < 5) xs.push(rand(-10, 10));
            for (const x of xs) b.zone({ x: clamp(x, -10, 10), y: 0, w: 1.9, h: 6, warn: 0.85, dmg: 13, ky: 17, kx: 4, color: 0xe85a80, fx: z => { spike(raid, z.x, 6, 0xe85a80, 0.55); Sfx.swing('hammer'); } });
            yield 1.15;
          }
          b.pose({ puff: 0 }, 7);
        } else if (k === 1) {   // 휩쓸기: 점프로 넘기
          for (let i = 0; i < (b.rage < 0.5 ? 3 : 2); i++) { b.pose({ puff: 1 }, 14); yield 0.45; b.pose({ puff: 0 }, 24); fx.shake = 0.3; Sfx.boom(); raid.wave(b.x + b.facing * 1.8, b.facing, 10 + i * 1.5, { dmg: 12, r: 0.7, tall: 1.35, color: 0x3fa9d8, ky: 12 }); yield 0.55; }
          yield 0.5;
        } else if (k === 2) {   // 먹물: 화면이 가려짐
          b.pose({ mouth: 1, puff: 1 }, 10); yield 0.55; b.pose({ puff: -0.5 }, 30); raid.ink = 3.6; Sfx.noise(400, 0.6, 0.9);
          for (let i = 0; i < 7; i++) { raid.lob(b.x + b.facing * 1.6, 1.8, clamp(i < 2 ? raid.game.fighters[i].x : rand(-10, 10), -10, 10), 0.3, rand(0.7, 1.2), { r: 0.36, dmg: 7, color: 0x2a2040, shape: 'drop', effect: { slow: 1.2 } }); yield 0.09; }
          b.pose({ mouth: 0, puff: 0 }, 7); yield 0.8;
        } else {   // 빨아들여서 꿀꺽
          b.pose({ mouth: 1.4, puff: 0.6 }, 6); Sfx.roar(60); const x = b.x + b.facing * 2.4;
          raid.pull = { x: b.x, y: 1.5, t: 1.9, force: 46, color: 0x9fe4f0 };
          raid.zone({ x, y: 0, w: 4.2, h: 3.6, warn: 1.9, dmg: 24, ky: 14, kx: 15, dir: b.facing, fx() { Sfx.boom(); fx.shake = 0.7; fx.ring(x, 1.6, 0xffffff, 3); } });
          yield 1.95 * b.speed; b.pose({ mouth: 0, puff: 0 }, 30); b.weak = 1.8; yield 1.8;
        }
        yield 0.55;
        if (++n % 3 === 0) {   // 반대편으로 잠수
          b.invuln = 1.5; b.pose({ sink: 1 }, 6); fx.burst(b.x, 0.3, 26, [0x9fe4f0, 0xffffff], 10, { g: 18, size: 0.2 }); yield 0.75;
          b.x = -b.x; b.face(0); b.zone({ x: b.x, y: 0, w: 4.6, h: 3.6, warn: 0.6, dmg: 12, ky: 14 }); yield 0.6; b.pose({ sink: 0 }, 14); fx.burst(b.x, 0.3, 30, [0x9fe4f0, 0xffffff], 14, { g: 18, size: 0.22 }); yield 0.7;
        }
      }
    },
  },

  // ── 6. 로봇: 앞에서는 거의 안 아픔. 한 명이 시선을 끌고 한 명이 뒤를 치기 ──
  {
    name: '강철 로봇 K-9000', power: 0.9, back: true, tip: '앞은 방패로 막는다! 한 명이 유인하고 한 명은 뒤를 노려!', hp: 840, hw: 1.3, ht: 3.3, color: 0x6fb7d8, x: 5, sky: ['#23303f', '#5d7f96', '#d8e2dc'],
    build(b, r) {
      const st = toon(0xb8c6d2), dk = toon(0x46586a), or = toon(0xff8b2b), J = b.J;
      J.t = grp(r, 0, 1.25, 0); solid(J.t, BOX(1.5, 1.4, 1.7), st, 0, 0.55, 0); part(J.t, BOX(1.54, 0.2, 1.74), or, 0, 0.1, 0);
      J.core = part(J.t, SPH(0.4), glow(0xff3b30), -0.72, 0.6, 0); part(J.t, new THREE.TorusGeometry(0.45, 0.09, 6, 18), dk, -0.76, 0.6, 0).rotation.y = Math.PI / 2;
      J.head = grp(J.t, 0.1, 1.45, 0); solid(J.head, BOX(0.8, 0.6, 0.9), dk, 0, 0.15, 0); J.eye = part(J.head, BOX(0.1, 0.18, 0.7), glow(0xff3b30), 0.4, 0.18, 0);
      solid(J.head, CYL(0.03, 0.03, 0.5, 6), st, -0.1, 0.65, 0.25, 0.02); part(J.head, SPH(0.09), glow(0xffe14a), -0.1, 0.92, 0.25);
      J.shield = grp(J.t, 1.35, 0.3, 0); solid(J.shield, BOX(0.16, 2.6, 1.9), toon(0x6fb7d8), 0, 0, 0); part(J.shield, BOX(0.2, 0.3, 1.3), or, 0, 0.3, 0); part(J.shield, BOX(0.2, 1.3, 0.3), or, 0, 0.1, 0);
      J.a = [-1.1, 1.1].map(z => { const g = grp(J.t, 0, 0.9, z); solid(g, BOX(0.4, 1.2, 0.4), dk, 0, -0.45, 0); part(g, CYL(0.2, 0.24, 0.4), or, 0, -1.15, 0); return g; });
      J.l = [-0.5, 0.5].map(z => solid(r, BOX(0.65, 0.95, 0.55), dk, 0, 0.47, z)); 
    },
    animate(b, v, t) {
      const J = b.J, w = Math.abs(b.vx) > 0.3 ? Math.sin(b.t * (Math.abs(b.vx) > 8 ? 20 : 8)) : 0;
      J.l[0].position.x = w * 0.35; J.l[1].position.x = -w * 0.35; J.t.position.y = 1.25 + Math.abs(w) * 0.07; J.t.rotation.z = -(v.lean || 0);
      J.a[0].rotation.z = v.a || 0.3; J.a[1].rotation.z = v.a2 || 0.3; J.shield.position.y = 0.3 - (b.weak > 0 ? 1.1 : 0); J.shield.rotation.z = b.weak > 0 ? 0.9 : 0;
      J.core.scale.setScalar(1 + Math.sin(t * 7) * 0.12); J.eye.scale.z = 1 - (v.squint || 0) * 0.6; J.head.rotation.z = b.weak > 0 ? Math.sin(t * 20) * 0.1 : 0;
    },
    onHit(b, h, dmg) {   // 앞에서 때리면 25%만
      const front = (Math.sign(h.from.x - b.x) || 1) === b.facing;
      if (!front) { b.game.fx.ring(h.x, h.y, 0xff3b30, 1.5, 0.2); return dmg * 1.25; }
      if (b.weak > 0) return dmg;
      b.game.fx.burst(h.x, h.y, 5, [0xffffff, 0x6fb7d8], 8, { size: 0.09 });
      return Math.max(Math.min(1, dmg), dmg * 0.25);
    },
    *brain(b, raid) {
      const pick = chooser(), fx = raid.game.fx, tiers = [0, 3.2, 6.4]; let prey = 0;
      while (true) {
        b.speed = b.rage < 0.5 ? 1.25 : 1; const k = pick(4), t = raid.alive()[prey++ % Math.max(1, raid.alive().length)] || b.near();
        b.face(t.x); yield 0.35;
        if (k === 0) {   // 층별 레이저: 셋 중 한 층만 안전
          for (let i = 0; i < (b.rage < 0.5 ? 3 : 2); i++) {
            const safe = pickOne(b.rage < 0.5 ? [0, 1, 2] : [0, 1]); Sfx.alarm(); b.pose({ a: 1.6, a2: 1.6, squint: 1 }, 14);
            tiers.forEach((y, n) => { if (n !== safe) b.zone({ x: 0, y: y + 0.15, w: HALF * 2 + 3, h: 1.9, warn: 1.25, on: 0.35, dmg: 14, color: 0xff3b6a, kx: 5, ky: 8, fx() { fx.beam(-23, y + 1.1, 1, 0xff3b6a, 0.7, 0.35); Sfx.tone('sawtooth', 1500, 150, 0.4, 0.35); } }); });
            yield 1.7;
          }
          b.pose({ a: 0.3, a2: 0.3, squint: 0 }, 8);
        } else if (k === 1) {   // 유도 미사일
          b.pose({ a: 2.8, a2: 2.8 }, 12); yield 0.4;
          for (let i = 0; i < (b.rage < 0.5 ? 6 : 4); i++) { raid.ball({ x: b.x - b.facing * 0.4, y: 3.4, vx: rand(-3, 3), vy: 8.5, r: 0.36, dmg: 9, color: 0xff8b2b, shape: 'missile', homing: 2.5, homeTime: 2, life: 4, end: h => fx.explosion(h.x, h.y, 0.9) }); Sfx.swing('bow'); yield 0.2; }
          b.pose({ a: 0.3, a2: 0.3 }, 8); yield 1.1;
        } else if (k === 2) {   // 돌진 → 벽에 박으면 방패가 내려감
          b.pose({ lean: 0.3 }, 10); Sfx.alarm();
          const s = b.facing; raid.zone({ x: (b.x + s * HALF) / 2, y: 0, w: Math.abs(s * HALF - b.x), h: 3.2, warn: 0.8, on: 0.05, dmg: 0, except: () => true }); yield 0.8 * b.speed;
          b.touch = { dmg: 17, kx: 15, ky: 13, dir: s }; b.vx = s * 19; while (Math.abs(b.x) < HALF - b.hw * 0.6 - 0.05 || Math.sign(b.x) !== s) yield 0.03;
          b.vx = 0; b.touch = null; fx.shake = 0.8; fx.explosion(b.x + s, 1.5, 1.2); b.weak = 2.6; b.pose({ lean: -0.2 }, 20); yield 2.6; b.pose({ lean: 0 }, 8);
        } else {   // 세로 레이저 쓸기
          const s = Math.random() < 0.5 ? -1 : 1; b.pose({ a: 3.0 }, 12); Sfx.alarm();
          for (let i = 0; i < 8; i++) { const x = s * (-9.6 + i * 2.75); b.zone({ x, y: 0, w: 1.5, h: 13, warn: 0.8, on: 0.2, dmg: 12, color: 0xff3b6a, fx() { fx.thunder(x, 0.6); Sfx.hit('hammer'); } }); yield 0.24; }
          b.pose({ a: 0.3 }, 8); yield 0.9;
        }
        b.face(t.x); yield* b.walkTo(clamp(t.x - b.facing * 3, -8, 8), 2.4, 0.9); b.face(t.x); yield 0.4;
      }
    },
  },

  // ── 7. 닌자: 분신, 뒤잡기, 그리고 '때리면 안 되는' 반격 자세 ──
  {
    name: '그림자 닌자', power: 0.42, tip: '빨갛게 빛나는 반격 자세일 땐 절대 때리지 마!', hp: 560, hw: 0.45, ht: 2.2, color: 0xe0263c, fly: true, x: 4, sky: ['#1c0f22', '#5c2340', '#e07a5a'],
    build(b, r) { ninjaBody(b, r); b.J.aura = part(r, SPH(1.35, 18, 12), glow(0xff2a3f, { transparent: true, opacity: 0.35, depthWrite: false }), 0, 1.2, 0); b.J.aura.castShadow = false; },
    animate(b, v, t) { ninjaPose(b, v, t); b.J.aura.visible = !!b.counter; b.J.aura.scale.setScalar(1 + Math.sin(t * 16) * 0.07); },
    onHit(b, h, dmg) {
      if (!b.counter) return dmg;
      b.counter = false; b.countered = h.from;   // 반격 발동
      return 0;
    },
    *brain(b, raid) {
      const pick = chooser(), fx = raid.game.fx;
      const vanish = function* (x, y, w = 0.25) { fx.smoke(b.x, b.y); b.hidden = true; b.invuln = w + 0.1; yield w; b.x = clamp(x, -10, 10); b.y = y; b.hidden = false; fx.smoke(b.x, b.y); };
      const cut = o => b.zone({ color: 0xff2a3f, ...o, fx(z) { fx.slash(b.x, b.y + 1.2, b.facing, 0xff2a3f, 3.1, 1.9, -0.9, 0.22); fx.slash(b.x, b.y + 1.2, b.facing, 0xffffff, 2.8, 1.7, -0.7, 0.16); Sfx.swing('sword'); } });
      while (true) {
        b.speed = b.rage < 0.5 ? 1.35 : 1.05; const k = pick(5);
        if (k === 0) {   // 뒤잡고 베기
          for (let i = 0; i < (b.rage < 0.5 ? 4 : 3); i++) {
            const t = b.any(); yield* vanish(t.x - t.facing * 1.6, Math.max(0, t.y)); b.face(t.x); b.pose({ a: 2.8, lean: 0.2 }, 24);
            cut({ x: b.x + b.facing * 1.5, y: b.y, w: 3.4, h: 2.4, warn: 0.42, dmg: 13, from: b.x }); yield 0.42; b.pose({ a: 0.4, lean: -0.3 }, 50); yield 0.32;
          }
        } else if (k === 1) {   // 화면을 가르는 일섬
          for (let i = 0; i < (b.rage < 0.5 ? 4 : 2); i++) {
            const t = b.any(), s = Math.random() < 0.5 ? -1 : 1, y = clamp(t.y, 0, 7); yield* vanish(s * 10, y, 0.2); b.facing = -s; b.pose({ a: -0.8, lean: -0.5 }, 24);
            b.zone({ x: 0, y: y + 0.2, w: 21, h: 1.7, warn: 0.6, dmg: 15, color: 0xffffff, dir: -s, fx() { fx.beam(s * 10, y + 1.1, -s, 0xff2a3f, 0.3, 0.3); fx.smoke(b.x, b.y); b.x = -s * 10; b.pose({ a: 1.6, lean: -0.4 }, 60); Sfx.hit('katana'); } }); yield 0.95;
          }
        } else if (k === 2) {   // 분신술: 진짜는 하나
          raid.minions().forEach(e => { e.hp = 0; });
          const spots = [[-7, 3.3], [7, 3.3], [0, 6.5], [-3, 0], [3, 0]].sort(() => Math.random() - 0.5); yield* vanish(spots[0][0], spots[0][1], 0.4);
          for (let i = 1; i < (b.rage < 0.5 ? 5 : 4); i++) raid.spawn(CLONE, ...spots[i]).face(0);
          for (let i = 0; i < 3; i++) { yield 0.7; shuriken(b, raid, 1); } yield 0.7;
        } else if (k === 3) {   // 표창 부채
          for (let i = 0; i < 2; i++) { const t = b.any(); yield* vanish(clamp(t.x + pickOne([-6, 6]), -9, 9), pickOne([0, 3.3])); b.face(t.x); b.pose({ a: 3 }, 20); yield 0.4; shuriken(b, raid, 5); yield 0.5; }
        } else {   // 반격 자세: 때리면 되레 맞음
          yield* vanish(clamp(b.near().x + pickOne([-2.5, 2.5]), -9, 9), 0); b.face(b.near().x); b.pose({ a: 1.5, a2: 1.5, lean: -0.1 }, 20); b.counter = true; Sfx.alarm();
          for (let i = 0; i < 34 && b.counter; i++) yield 0.05;
          if (b.countered) { const f = b.countered; b.countered = null; fx.number('반격!', b.x, b.y + 2.9, 'burn', raid.game.camera); yield* vanish(f.x - f.facing * 1.4, Math.max(0, f.y), 0.1); b.face(f.x); b.pose({ a: 0.4 }, 60); fx.slash(b.x, b.y + 1.2, b.facing, 0xff2a3f, 3, 2, -1, 0.25); raid.hurt(f, { dmg: 18, dir: b.facing, kx: 12, ky: 10 }); yield 0.5; }
          else { b.counter = false; b.pose({ a: 0.3, a2: 0.3 }, 8); b.weak = 1.8; yield 1.8; }
        }
        b.pose({ a: 0.2, a2: 0.4, lean: 0 }, 9);
        if (b.y > 0.5 && Math.random() < 0.6) yield* vanish(rand(-7, 7), 0, 0.15);
        yield 0.95;
      }
    },
  },

  // ── 8. 막대왕: 3단계 최종 보스 ──
  {
    name: '막대왕', power: 0.4, tip: '최후의 일격이 오면 초록색 안전 구역으로 모여!', hp: 950, hw: 1.0, ht: 4.4, color: 0xffd95e, x: 5, sky: ['#2b1650', '#7a3f8f', '#ffd9a0'],
    build(b, r) {
      const m = toon(0xf4efe2), gold = toon(0xffc93a), cape = toon(0xb3203a, { side: THREE.DoubleSide }), J = b.J;
      J.hip = grp(r, 0, 1.95, 0); J.t = grp(J.hip);
      solid(J.t, new THREE.CapsuleGeometry(0.3, 1.05, 5, 16), m, 0, 0.65, 0, 0.06);
      J.head = grp(J.t, 0, 1.5, 0); solid(J.head, SPH(0.58, 24, 18), m, 0, 0.5, 0, 0.06); J.eyes = eyes(J.head, 0.5, 0.55, 0.2, 0.09, 0x14202b);
      const c = grp(J.head, 0, 1.05, 0); solid(c, CYL(0.5, 0.45, 0.3, 10), gold, 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; solid(c, CONE(0.12, 0.42, 5), gold, Math.cos(a) * 0.42, 0.33, Math.sin(a) * 0.42, 0.025); } part(c, new THREE.OctahedronGeometry(0.15, 0), glow(0xff3b5c), 0.48, 0, 0);
      J.cape = grp(J.t, -0.3, 1.15, 0); part(J.cape, BOX(0.06, 2.4, 1.3), cape, -0.1, -1.15, 0);
      J.a = [-0.5, 0.5].map(z => { const g = grp(J.t, 0, 1.1, z); solid(g, new THREE.CapsuleGeometry(0.16, 0.75, 4, 10), m, 0, -0.45, 0, 0.05); const e = grp(g, 0, -0.9, 0); solid(e, new THREE.CapsuleGeometry(0.15, 0.7, 4, 10), m, 0, -0.42, 0, 0.05); return { g, e }; });
      const s = grp(J.a[0].e, 0, -0.9, 0); solid(s, CYL(0.09, 0.09, 0.7, 8), toon(0x4a3520), 0, 0, 0, 0.03).rotation.z = Math.PI / 2; solid(s, BOX(0.2, 0.9, 0.24), gold, 0.4, 0, 0, 0.03); J.blade = part(s, BOX(2.9, 0.42, 0.12), glow(0xfff0b0), 1.9, 0, 0); part(s, CONE(0.21, 0.5, 4), glow(0xfff0b0), 3.55, 0, 0).rotation.z = -Math.PI / 2;
      J.l = [-0.24, 0.24].map(z => { const g = grp(J.hip, 0, 0, z); solid(g, new THREE.CapsuleGeometry(0.18, 0.75, 4, 10), m, 0, -0.45, 0, 0.05); const e = grp(g, 0, -0.95, 0); solid(e, new THREE.CapsuleGeometry(0.17, 0.7, 4, 10), m, 0, -0.42, 0, 0.05); return { g, e }; });
    },
    animate(b, v, t) {
      const J = b.J, w = Math.abs(b.vx) > 0.3 && b.grounded ? Math.sin(b.t * 7) : 0;
      J.hip.position.y = 1.95 - (v.squat || 0) * 0.45 + Math.sin(t * 2) * 0.03; J.t.rotation.z = -(v.lean || 0);
      J.a[0].g.rotation.z = (v.a ?? 0.3) + w * 0.2; J.a[0].e.rotation.z = v.ae ?? 0.5; J.a[1].g.rotation.z = (v.a2 ?? 0.2) - w * 0.4; J.a[1].e.rotation.z = 0.35;
      J.l[0].g.rotation.z = w * 0.6 + (v.squat || 0) * 0.7; J.l[1].g.rotation.z = -w * 0.6 + (v.squat || 0) * 0.5; J.l.forEach(l => { l.e.rotation.z = -Math.max(0, w) * 0.6 - (v.squat || 0) * 1.1; });
      J.cape.rotation.z = -0.12 - Math.sin(t * 2.6) * 0.07 - Math.abs(b.vx) * 0.04; J.eyes.forEach(e => e.material.color.setHex(b.phase === 3 ? 0xff2a3f : 0x14202b));
      if (b.phase === 3 && Math.random() < 0.3) b.game.fx.particle({ x: b.x + rand(-1, 1), y: b.y + rand(0, 4), z: -0.4, vy: 4, size: 0.18, life: 0.5, color: pickOne([0xff3b5c, 0xffd95e]) });
    },
    *brain(b, raid) {
      const pick = chooser(), g = raid.game, fx = g.fx; b.phase = 1; let ult = 0;
      const ultimate = function* () {   // 안전 구역 하나 빼고 전부 터짐
        yield* b.walkTo(0, 9, 1.5); b.pose({ a: 3.0, a2: 3.0, ae: 0, lean: -0.1 }, 6); Sfx.roar(55); g.banner('최후의 일격!', 'ko2'); b.immune = true;
        const s = pickOne([[-6.2, 3.2], [6.2, 3.2], [0, 6.4], [-8.5, 0], [8.5, 0]]), warn = 3.0;
        raid.safe = { x: s[0], y: s[1], w: 3.4 };
        raid.zone({ x: s[0], y: s[1], w: 3.4, h: 3, warn, on: 0.5, good: true });
        const inside = f => Math.abs(f.x - s[0]) < 1.9 && f.y > s[1] - 0.6 && f.y < s[1] + 3;
        raid.zone({ x: 0, y: -1, w: 26, h: 14, warn, on: 0.4, dmg: 42, ky: 16, color: 0xffd95e, except: inside, fx() { fx.shake = 1; Sfx.boom(); Sfx.thunder(); fx.ball(0, 3, 0xffffff, 14, 0.5); fx.ring(0, 3, 0xffd95e, 16, 0.7); } });
        for (let i = 0; i < 28; i++) { fx.particle({ x: b.x + rand(-6, 6), y: rand(0, 9), z: 0.3, vx: 0, vy: 0, size: 0.2, life: 0.8, color: 0xffd95e, seek: { x: b.x, y: b.y + 4 } }); yield 0.1 * b.speed; }
        yield 0.25 * b.speed; raid.safe = null; b.immune = false; b.pose({ a: 0.4, a2: 0.2, lean: 0.4, squat: 0.8 }, 20); b.weak = 3.4; yield 3.4 * b.speed; b.pose({ squat: 0, lean: 0 }, 8);
      };
      while (true) {
        const ph = b.rage < 0.33 ? 3 : b.rage < 0.66 ? 2 : 1;
        if (ph !== b.phase) { b.phase = ph; b.speed = [0, 1, 1.15, 1.35][ph]; Sfx.roar(50); fx.shake = 0.8; fx.ring(b.x, 2.5, 0xffd95e, 7, 0.6); g.banner(ph === 2 ? '졸병들아, 나와라!' : '진심을 보여주마', 'ko2'); yield 0.8; if (ph === 2) for (const x of [-7, 7]) raid.spawn(SOLDIER, x, 5); yield* ultimate(); continue; }
        if (ph > 1 && ++ult % 6 === 0) { yield* ultimate(); continue; }
        const k = pick(ph === 1 ? 3 : 5), t = b.near();
        if (k === 0) {   // 거대 검 2연격
          yield* b.walkTo(t.x - Math.sign(t.x - b.x) * 3.2, 6.5, 1.2); b.face(t.x);
          for (let i = 0; i < (ph === 3 ? 3 : 2); i++) {
            b.pose({ a: i % 2 ? -0.6 : 3.0, ae: 0.2, lean: i % 2 ? 0.2 : -0.25 }, 12); const x = b.x + b.facing * 2.9;
            b.zone({ x, y: 0, w: 6, h: 3.8, warn: i ? 0.5 : 0.7, dmg: 16, ky: 12, kx: 11, from: b.x, color: 0xffd95e, fx() { fx.slash(b.x, 2.4, b.facing, 0xffd95e, 5.2, i % 2 ? -1.1 : 1.9, i % 2 ? 1.4 : -0.8, 0.26); fx.slash(b.x, 2.4, b.facing, 0xffffff, 4.7, i % 2 ? -0.9 : 1.7, i % 2 ? 1.2 : -0.6, 0.2); Sfx.swing('hammer'); if (ph > 1) raid.wave(x, b.facing, 11, { dmg: 9, color: 0xffd95e }); } });
            yield i ? 0.5 : 0.7; b.pose({ a: i % 2 ? 2.4 : 0.5, lean: 0.35 }, 45); yield 0.25;
          }
          yield 0.35;
        } else if (k === 1) {   // 천둥 줄세우기
          b.pose({ a2: 3.0 }, 12); const s = Math.random() < 0.5 ? -1 : 1, hole = Math.floor(rand(1, 8));
          for (let i = 0; i < 9; i++) { if (i === hole) continue; const x = s * (-10 + i * 2.5); b.zone({ x, y: 0, w: 2.1, h: 13, warn: 0.95, on: 0.18, dmg: 13, color: 0x9fd8ff, fx() { fx.thunder(x, 0.8); Sfx.thunder(); } }); yield ph === 3 ? 0.04 : 0.12; }
          yield 1.1; b.pose({ a2: 0.2 }, 8);
        } else if (k === 2) {   // 검 비
          b.pose({ a2: 2.9, a: 2.9 }, 12); yield 0.3;
          for (let i = 0; i < 7 + ph * 2; i++) { const x = clamp(i % 3 ? rand(-10, 10) : b.any().x, -10, 10); raid.zone({ x, y: 0, w: 1.1, h: 11, warn: 0.75, on: 0.04, dmg: 0, except: () => true }); raid.ball({ x, y: 1 + 0.75 * 24 + 1, vx: 0, vy: -24, r: 0.5, dmg: 12, color: 0xfff0b0, shape: 'sword', trail: false }); yield 0.16; }
          yield 0.6; b.pose({ a: 0.3, a2: 0.2 }, 8);
        } else if (k === 3) {   // 블랙홀 + 탄막
          yield* b.walkTo(pickOne([-7, 7]), 9, 1.2); b.face(0); b.pose({ a2: 1.7, lean: -0.15 }, 10); const x = 0, y = 3.4; Sfx.roar(45);
          raid.pull = { x, y, t: 2.6, force: 34, color: 0xb58cff }; fx.ball(x, y, 0x2b1650, 1.5, 2.6);
          for (let w = 0; w < 5; w++) { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + w * 0.35; raid.ball({ x, y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, r: 0.27, dmg: 8, color: 0xb58cff, life: 3, trail: false }); } yield 0.5 * b.speed; }
          b.pose({ a2: 0.2, lean: 0 }, 8); yield 0.4;
        } else {   // 도약 찍기
          b.pose({ squat: 1.2 }, 10); yield 0.4; const tx = clamp(b.any().x, -9, 9), T = 0.95; b.pose({ squat: 0, a: 3.0, ae: 0 }, 20); b.vy = 20; b.vx = (tx - b.x) / T; b.face(tx);
          raid.zone({ x: tx, y: 0, w: 5, h: 2.6, warn: T, dmg: 18, ky: 14, color: 0xffd95e, fx() { fx.shake = 0.8; Sfx.boom(); fx.ring(tx, 0.1, 0xffd95e, 5, 0.5, true); for (const d of [-1, 1]) for (const v of [7, 11]) raid.wave(tx + d, d, v, { dmg: 9, color: 0xffd95e }); } });
          yield T * b.speed; b.vx = 0; b.pose({ squat: 0.9, a: 0.6 }, 40); b.weak = 1.2; yield 1.2; b.pose({ squat: 0 }, 8);
        }
        if (ph === 2 && !raid.minions().length && Math.random() < 0.2) raid.spawn(SOLDIER, pickOne([-8, 8]), 5);
        yield 0.6;
      }
    },
  },
];

// 바닥에서 솟았다 들어가는 가시, 촉수
function spike(raid, x, h, color, r) {
  const m = new THREE.Mesh(CONE(r, h, 9), toon(color, { transparent: true }));
  m.castShadow = true;
  raid.game.fx.temp(m, 0.55, (k, o) => { const s = k < 0.18 ? k / 0.18 : k < 0.55 ? 1 : Math.max(0.01, 1 - (k - 0.55) / 0.45); o.scale.y = s; o.position.set(x, h * s / 2, 0); });
  raid.game.fx.dust(x, 0, 6);
}
