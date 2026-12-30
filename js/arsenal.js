// ───────────────────────────────────────────────────────────
//  추가 무기 49개 (51번째 ~ 100번째). 숫자 뜻은 weapons.js 맨 위와 같음
//  여기 무기들은 자기만의 동작을 함수로 가지고 있음
//    power(g, h, dmg)   데미지를 바꿈            onHit(g, h)       맞힌 뒤 효과
//    use(g, me, f, x, y) 공격이 나가는 순간      tick(g, me, foe, at, hits, dt)  공격하는 동안
//    onHurt(g, me, h)   근접 공격에 맞았을 때    passive(g, me, dt) 들고 있는 내내
//    model(k, g)        손에 든 모양            pose(me, time)    매 프레임 모양 바꾸기
//  things: 매미, 드론, 포탑처럼 혼자 움직이는 것 (game.addThing)
// ───────────────────────────────────────────────────────────
const KIT = {
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n),
  sph: (r, n = 16) => new THREE.SphereGeometry(r, n, 12),
  cone: (r, h, n = 14) => new THREE.ConeGeometry(r, h, n),
  tor: (r, t, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, 26, a),
  cap: (r, h) => new THREE.CapsuleGeometry(r, h, 4, 12),
};
const shape3d = fn => () => { const g = new THREE.Group(); fn(KIT, g); return g; };
const say = (g, t, x, y, cls = 'swap') => g.fx.number(t, x, y, cls, g.camera);
// 한 방에 강해지는 상태 이상. 보스는 느려지기만 함
function afflict(to, key, time, lock) {
  if (to.enemy) { to.slow = Math.max(to.slow, 1); return true; }
  if (lock && to[lock] > 0) return false;
  to[key] = time;
  if (lock) to[lock] = time + 1.6;
  return true;
}
// 맞은 횟수 세기: n번째마다 true
function mark(to, id, n) {
  to.marks = to.marks || {};
  to.marks[id] = (to.marks[id] || 0) + 1;
  if (to.marks[id] < n) return false;
  to.marks[id] = 0;
  return true;
}
const nearBy = (t, foe, r) => Math.hypot(Math.max(0, Math.abs(foe.x - t.x) - foe.hw), Math.max(0, Math.abs(foe.y + foe.ht / 2 - t.y) - foe.ht / 2)) < r;
const thingHit = (g, th, foe, dmg, o = {}) => g.lateHits.push({ from: th.owner, to: foe, w: th.w, dmg, dir: Math.sign(foe.x - th.x) || 1, x: foe.x, y: foe.y + foe.ht / 2, guardX: th.x, thing: true, ...o });
const floorBelow = (x, y) => STAGE.platforms.filter(p => Math.abs(x - p.x) < p.w / 2 && p.y <= y + 0.3).sort((a, b) => b.y - a.y)[0];
// 내 앞(또는 양쪽)에 있는 상대를 한 번 때림
function swingAt(g, me, foe, at, hits, reach, o = {}) {
  const dx = (foe.x - me.x) * me.facing;
  if (at.done || !g.hittable(foe) || !me.levelWith(foe, 2.2) || !(o.both ? Math.abs(dx) < reach + foe.hw : dx > -0.4 - foe.hw && dx < reach + foe.hw)) return false;
  at.done = true;
  hits.push({ from: me, to: foe, w: me.weapon, dir: o.both ? Math.sign(foe.x - me.x) || me.facing : me.facing, ...me.contact(foe) });
  return true;
}
const chirp = (vol = 0.13) => {   // 스 - 삐 - 용
  Sfx.noise(6500, 0.1, vol * 1.4, 'highpass');
  Sfx.tone('sawtooth', 2700, 4300, 0.13, vol, 0.09); Sfx.tone('sawtooth', 4300, 1700, 0.24, vol, 0.23); Sfx.tone('square', 4250, 1750, 0.24, vol * 0.5, 0.24);
};

// ── 혼자 움직이는 것들의 모양 (앞이 +X) ──
const cicadaMesh = shape3d((k, g) => {
  part(g, k.cap(0.2, 0.42), toon(0x5a4a2c)).rotation.z = Math.PI / 2;
  for (const x of [-0.25, -0.12, 0.01]) part(g, k.cyl(0.205, 0.205, 0.035), toon(0xb8a14e), x, 0, 0).rotation.z = Math.PI / 2;
  part(g, k.sph(0.2), toon(0x3e5a34), 0.32, 0.02, 0).scale.set(0.8, 1, 1.25);
  for (const z of [-0.22, 0.22]) part(g, k.sph(0.085, 10), glow(0xff4a2a), 0.38, 0.1, z);
  g.userData.wings = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(0.12, 0.17, s * 0.06); g.add(p);
    part(p, k.sph(0.3), glow(0xe6fbff, { transparent: true, opacity: 0.7 }), -0.34, 0.02, s * 0.1).scale.set(1.5, 0.08, 0.6);
    return p;
  });
});
const droneMesh = shape3d((k, g) => {
  part(g, k.box(0.5, 0.2, 0.4), toon(0x33414d)); part(g, k.sph(0.12), glow(0x55e6ff), 0.24, -0.04, 0);
  g.userData.rotors = [];
  for (const x of [-0.38, 0.38]) for (const z of [-0.3, 0.3]) { part(g, k.cyl(0.03, 0.03, 0.14), toon(0xdfe8ee), x, 0.12, z); g.userData.rotors.push(part(g, k.box(0.44, 0.02, 0.06), toon(0xffffff), x, 0.2, z)); }
});
const turretMesh = shape3d((k, g) => {
  for (const a of [0, 2.1, 4.2]) { const l = part(g, k.cyl(0.05, 0.05, 0.6), toon(0x33414d), Math.cos(a) * 0.22, -0.3, Math.sin(a) * 0.22); l.rotation.z = Math.cos(a) * 0.6; l.rotation.x = -Math.sin(a) * 0.6; }
  const head = g.userData.head = new THREE.Group(); head.position.y = 0.12; g.add(head);
  part(head, k.box(0.5, 0.36, 0.4), toon(0x5fbf6a)); part(head, k.cyl(0.08, 0.08, 0.5), toon(0x33414d), 0.42, 0.02, 0).rotation.z = Math.PI / 2; part(head, k.sph(0.08), glow(0xff4a3a), 0, 0.24, 0);
});
const roombaMesh = shape3d((k, g) => {
  part(g, k.cyl(0.48, 0.5, 0.2, 28), toon(0xf3f6f8)); part(g, k.cyl(0.3, 0.3, 0.06, 24), toon(0x33414d), 0, 0.12, 0); part(g, k.sph(0.07), glow(0x35e07a), 0.3, 0.13, 0);
  for (const z of [-0.2, 0.2]) part(g, k.cone(0.07, 0.3, 8), toon(0xdfe8ee), 0.56, 0, z).rotation.z = -Math.PI / 2;   // 앞에 달린 뿔
});
const cloudMesh = color => shape3d((k, g) => { for (const [x, y, r] of [[0, 0, 0.55], [-0.55, -0.08, 0.4], [0.55, -0.08, 0.42], [-0.2, 0.25, 0.4], [0.28, 0.22, 0.36]]) part(g, k.sph(r), toon(color, { transparent: true, opacity: 0.92 }), x, y, 0); });
const pillarMesh = shape3d((k, g) => { part(g, k.cyl(0.62, 0.8, 3.2, 7), toon(0xa58a63), 0, -1.6, 0); part(g, k.cyl(0.5, 0.62, 0.3, 7), toon(0xcdb488), 0, 0.1, 0); });
const flatZone = (color, w, op) => shape3d((k, g) => { const m = part(g, k.cyl(w, w, 0.06, 30), glow(color, { transparent: true, opacity: op })); m.scale.z = 0.5; m.castShadow = false; });

// ── 매미 ──
function flyCicada(g, me, w, f) {
  chirp(0.1);
  g.addThing({
    kind: 'cicada', owner: me, w, max: 2, life: 8.6, frail: true, x: me.x + f * 0.9, y: me.y + 1.6, vx: f * 9, vy: 5, mesh: cicadaMesh(), seed: rand(0, 6), cry: 0.35, down: false,
    step(g, foe, dt, th) {
      const wings = th.mesh.userData.wings;
      if (!th.down) {   // 상대 주위를 정신없이 날아다니며 울기
        const a = th.t * 5 + th.seed, tx = foe.x + Math.cos(a) * 2.1 + Math.sin(th.t * 13) * 0.7, ty = foe.y + foe.ht * 0.7 + Math.sin(a * 1.37) * 1.4 + 0.3;
        th.vx += ((tx - th.x) * 9 - th.vx * 2.4) * dt; th.vy += ((ty - th.y) * 9 - th.vy * 2.4) * dt;
        const sp = Math.hypot(th.vx, th.vy); if (sp > 13) { th.vx *= 13 / sp; th.vy *= 13 / sp; }
        th.x += th.vx * dt; th.y += th.vy * dt;
        th.mesh.rotation.set(0, th.vx < 0 ? Math.PI : 0, Math.sin(th.t * 17) * 0.4);
        wings.forEach((p, i) => { p.rotation.x = (i ? 1 : -1) * (0.35 + Math.sin(th.t * 90) * 0.7); });
        if ((th.cry -= dt) <= 0) {
          th.cry = 0.75; chirp(); say(g, pickOne(['스삐용~', '스삐용!', '스삐이용~']), th.x, th.y + 0.5, 'cicada');
          g.fx.ring(th.x, th.y, 0xd8ff7a, 1.8, 0.3); g.fx.ring(th.x, th.y, 0xffffff, 1.1, 0.22);
          if (g.hittable(foe) && nearBy(th, foe, 2)) thingHit(g, th, foe, 5, { ky: 3, kx: 4 });
        }
        if (th.t > 4.4) { th.down = true; th.vx *= 0.3; th.vy = 3; }
        return true;
      }
      // 힘이 다해 뒤집어짐. 죽은 줄 알고 다가가면...
      if (!th.rest) {
        const py = th.y; th.vy -= 30 * dt; th.x += th.vx * dt; th.y += th.vy * dt; th.mesh.rotation.z += dt * 14;
        const p = STAGE.platforms.find(p => Math.abs(th.x - p.x) < p.w / 2 && py - 0.2 >= p.y - 0.01 && th.y - 0.2 <= p.y);
        if (p) { th.rest = true; th.y = p.y + 0.2; th.mesh.rotation.z = Math.PI; g.fx.dust(th.x, p.y, 4); }
        return th.y > -14;
      }
      wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * 0.3; });
      if (Math.random() < 0.02) th.mesh.rotation.x = rand(-0.3, 0.3);
      if (g.hittable(foe) && nearBy(th, foe, 0.9)) {
        chirp(0.22); chirp(0.2); say(g, '맴!!!!!!', th.x, th.y + 1, 'big'); g.fx.burst(th.x, th.y, 26, [0xd8ff7a, 0xffffff, 0xb8a14e], 13, { size: 0.15 }); g.fx.ring(th.x, th.y + 0.6, 0xd8ff7a, 2.6, 0.4);
        thingHit(g, th, foe, 10, { ky: 13, kx: 6, stun: 0.35 });
        return false;
      }
      return true;
    },
    end(g, th) { g.fx.burst(th.x, th.y, 8, [0xb8a14e, 0xe6fbff], 5, { size: 0.1 }); },
  });
}

const ARSENAL = [];
// 이름, 종류, 색, 설명, 속도, 나머지
function arm(id, name, type, color, desc, speedLabel, o) {
  ARSENAL.push({
    id, name, type, color, desc, speedLabel, windup: 0.1, active: 0.1, kx: 7, ky: 5, stun: 0.18, effect: id,
    anim: type === 'ranged' ? 'bomb' : 'sword', ...(type === 'ranged' || o.use || o.tick ? {} : { look: 'slash' }), ...o,
  });
}
const lob = (speed, up, o = {}) => ({ speed, up, gravity: 0, life: 1.2, radius: 0.35, ...o });

arm('cicada', '매미', 'ranged', 0xb8c95a, '스삐용 울며 상대 주위를 날아다님. 뒤집어진 매미를 건드리면 맴!', '느림', {
  dmg: 5, dmgLabel: '5씩 + 10', cool: 1.1, windup: 0.15, pref: 6, any: true, max: 2, use: (g, me, f) => flyCicada(g, me, me.weapon, f),
  model(k, g) { const m = cicadaMesh(); m.rotation.y = -Math.PI / 2; m.position.y = 0.25; m.scale.setScalar(1.15); g.add(m); },
});

// ── 근거리 ──
arm('leek', '대파', 'melee', 0x6fc74a, '매워서 눈물이 남. 2초 동안 공격이 느려짐', '빠름', {
  dmg: 10, cool: 0.44, reach: 2.5, onHit(g, h) { afflict(h.to, 'tired', 2); g.fx.burst(h.x, h.y + 0.6, 8, [0x8fdcff, 0xffffff], 4, { g: 16, size: 0.1 }); },
  model(k, g) { part(g, k.cyl(0.08, 0.09, 0.8), toon(0xf7faf0), 0, 0.2, 0); for (const [z, r] of [[-0.12, 0.25], [0, 0], [0.12, -0.25]]) part(g, k.cyl(0.05, 0.07, 0.9), toon(z ? 0x3f9a34 : 0x5fbf4a), 0, 1.0, z).rotation.x = -r; for (let i = 0; i < 4; i++) part(g, k.cyl(0.01, 0.01, 0.16, 5), toon(0xe8e0c0), (i - 1.5) * 0.03, -0.26, 0); },
});
arm('slap', '싸대기', 'melee', 0xffb0a0, '짝! 맞으면 고개가 돌아가서 뒤를 보게 됨', '빠름', {
  dmg: 9, cool: 0.36, windup: 0.06, reach: 1.8, kx: 5, ky: 3, anim: 'dagger',
  onHit(g, h) { if (!h.to.enemy) { h.to.facing = h.dir; h.to.confuse = Math.max(h.to.confuse, 0.35); } say(g, '짝!', h.x, h.y + 1.2); Sfx.crack(); },
  model(k, g) { part(g, k.box(0.16, 0.42, 0.42), toon(0xffd6b8), 0, 0.3, 0); for (let i = 0; i < 4; i++) part(g, k.cap(0.055, 0.26), toon(0xffd6b8), 0, 0.66, -0.16 + i * 0.107); part(g, k.cap(0.06, 0.18), toon(0xffd6b8), 0, 0.36, 0.3).rotation.x = 0.8; part(g, k.cyl(0.17, 0.19, 0.16), toon(0xe8413c), 0, 0.04, 0); },
});
arm('dict', '국어사전', 'melee', 0x9a4a3a, '3번 맞으면 지루해서 1.3초 동안 잠듦. 맞으면 깸', '조금 느림', {
  dmg: 13, cool: 0.7, windup: 0.18, reach: 1.9, kx: 6, look: 'slam',
  onHit(g, h) { say(g, pickOne(['ㄱ', 'ㄴ', 'ㄷ', 'ㅎ', 'ㅋ']), h.x, h.y + 1); if (mark(h.to, 'dict', 3) && h.to.shockImmune <= 0) { afflict(h.to, 'asleep', 1.3); h.to.shockImmune = 2.6; h.to.attack = null; say(g, '쿨쿨...', h.to.x, h.to.y + 2.8); } },
  model(k, g) { part(g, k.box(0.3, 0.95, 0.72), toon(0x9a4a3a), 0, 0.5, 0); part(g, k.box(0.22, 0.87, 0.7), toon(0xfbf6e4), 0, 0.5, 0.05); part(g, k.box(0.32, 0.12, 0.4), toon(0xffd76a), 0, 0.68, -0.02); },
});
arm('shovel', '삽', 'melee', 0xa9733f, '푹 퍼서 하늘 높이 던져 올림', '조금 느림', {
  dmg: 12, cool: 0.72, windup: 0.16, reach: 2.4, kx: 2, ky: 22, stun: 0.3,
  onHit(g, h) { g.fx.burst(h.to.x, h.to.y + 0.2, 20, [0x8a5a30, 0xb98a52, 0x5f3d20], 10, { g: 22, size: 0.16 }); },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 1.2), toon(0xa9733f), 0, 0.35, 0); part(g, k.box(0.08, 0.08, 0.36), toon(0x33414d), 0, -0.26, 0); part(g, k.box(0.07, 0.5, 0.44), toon(0xc9d3da), 0, 1.15, 0); const t = part(g, k.cone(0.31, 0.3, 4), toon(0xc9d3da), 0, 1.54, 0); t.scale.x = 0.2; t.rotation.y = 0; },
});
arm('golf', '골프채', 'melee', 0x4fd07a, '멈춰 서서 치면 나이스 샷! 더 아프고 멀리 날아감', '보통', {
  dmg: 9, dmgLabel: '9 / 샷 17', cool: 0.62, windup: 0.14, reach: 2.4, kx: 9, ky: 8, stun: 0.22,
  power(g, h, d) { h.nice = Math.abs(h.from.vx) < 0.8; return h.nice ? 17 : d; },
  onHit(g, h) { if (!h.nice) return; if (!h.to.enemy) { h.to.vx = h.dir * 22; h.to.vy = 14; } say(g, '나이스 샷!', h.x, h.y + 1.3); Sfx.homer(); g.fx.ring(h.x, h.y, 0xffffff, 2.6); },
  model(k, g) { part(g, k.cyl(0.03, 0.03, 1.3), toon(0xdfe8ee), 0, 0.5, 0); part(g, k.cyl(0.05, 0.05, 0.4), toon(0x22313c), 0, 0, 0); part(g, k.box(0.14, 0.2, 0.42), toon(0x4fd07a), 0, 1.16, 0.14); },
});
arm('stamp', '칭찬 도장', 'melee', 0xff5a5a, '도장 4개를 다 모으면 참 잘했어요! 대폭발', '보통', {
  dmg: 8, dmgLabel: '8 (4번째 22)', cool: 0.5, reach: 2, look: 'slam',
  power(g, h, d) { h.full = mark(h.to, 'stamp', 4); return h.full ? 22 : d; },
  onHit(g, h) { if (h.full) { say(g, '참 잘했어요!', h.to.x, h.to.y + 2.9); g.fx.explosion(h.x, h.y, 1.6); } else { say(g, '★'.repeat(h.to.marks.stamp), h.to.x, h.to.y + 2.8); g.fx.ring(h.x, h.y, 0xff5a5a, 1); } },
  model(k, g) { part(g, k.cyl(0.09, 0.12, 0.6), toon(0xa9733f), 0, 0.2, 0); part(g, k.sph(0.15), toon(0xa9733f), 0, -0.1, 0); part(g, k.cyl(0.32, 0.32, 0.24, 22), toon(0xe8413c), 0, 0.6, 0); part(g, k.cyl(0.27, 0.27, 0.06, 22), toon(0xffc9c9), 0, 0.74, 0); },
});
arm('nunchaku', '쌍절곤', 'melee', 0xffc94d, '연속으로 맞힐수록 점점 빨라짐. 아뵤!', '점점 빠름', {
  dmg: 7, cool: 0.46, windup: 0.06, reach: 2, kx: 3, ky: 2, stun: 0.13, anim: 'fist',
  speed: me => 1 + (me.flowT > game.time ? me.flow : 0) * 0.16,
  onHit(g, h) { const f = h.from; f.flow = f.flowT > g.time ? Math.min(5, f.flow + 1) : 1; f.flowT = g.time + 1.3; if (f.flow === 5) say(g, '아뵤!', f.x, f.y + 2.8); },
  model(k, g) { part(g, k.cyl(0.07, 0.07, 0.6), toon(0xe0a02e), 0, 0.15, 0); for (let i = 0; i < 4; i++) part(g, k.tor(0.05, 0.018), toon(0xdfe8ee), 0, 0.5 + i * 0.07, i * 0.05).rotation.y = i % 2 * 1.57; part(g, k.cyl(0.07, 0.07, 0.6), toon(0xe0a02e), 0, 0.92, 0.42).rotation.x = 0.8; },
});
arm('tuna', '냉동 참치', 'melee', 0x5a86b8, '꽁꽁 언 참치로 후려침. 느려지고 미끄러짐', '느림', {
  dmg: 17, cool: 1.0, windup: 0.28, reach: 2.7, kx: 12, ky: 8, stun: 0.28, look: 'slam', anim: 'hammer',
  onHit(g, h) { h.to.slow = Math.max(h.to.slow, 1.5); afflict(h.to, 'slip', 1.5); g.fx.burst(h.x, h.y, 20, [0xffffff, 0xbfeaff, 0x5a86b8], 9, { g: 14, size: 0.15 }); say(g, '철썩!', h.x, h.y + 1.2); },
  model(k, g) { const b = part(g, k.sph(0.36), toon(0x4a739f), 0, 0.85, 0); b.scale.set(0.6, 2.2, 1); const u = part(g, k.sph(0.33), toon(0xe6f0f6), 0, 0.85, 0.07); u.scale.set(0.62, 2.0, 0.85); for (const r of [-0.6, 0.6]) part(g, k.box(0.06, 0.5, 0.15), toon(0x3a5c82), 0, -0.02, r * 0.3).rotation.x = -r; part(g, k.box(0.05, 0.3, 0.3), toon(0x3a5c82), 0, 0.95, -0.4).rotation.x = 0.7; for (const x of [-0.17, 0.17]) part(g, k.sph(0.05), glow(0x14202b), x, 1.36, 0.08); },
});
arm('baguette', '바게트', 'melee', 0xe0a050, '때릴수록 짧아짐. 다섯 번 때리면 먹고 체력 10 회복', '보통', {
  dmg: 11, cool: 0.5, reach: 2.9, reachNow: me => 2.9 - (me.bread || 0) * 0.27,
  onHit(g, h) { const f = h.from; f.bread = (f.bread || 0) + 1; g.fx.burst(h.x, h.y, 14, [0xe0a050, 0xfff0c8], 7, { g: 16, size: 0.11 }); if (f.bread >= 5) { f.bread = 0; g.heal(f, 10); say(g, '냠냠', f.x, f.y + 2.8); } },
  pose(me) { me.model.scale.y = 1 - (me.bread || 0) * 0.15; },
  model(k, g) { part(g, k.cap(0.15, 1.35), toon(0xd8923c), 0, 0.65, 0); for (let i = 0; i < 5; i++) part(g, k.box(0.2, 0.05, 0.24), toon(0xffe6b0), 0.05, 0.15 + i * 0.26, 0).rotation.x = 0.5; },
});
arm('saber', '광선검', 'melee', 0x4dff7a, '휘두르는 동안 앞에서 날아오는 걸 되돌려보냄', '빠름', {
  dmg: 10, cool: 0.44, windup: 0.07, active: 0.14, reach: 2.6, deflect: true,
  use(g, me, f, x, y) { g.fx.slash(x, y + 1.1, f, 0x4dff7a, 2.7, 2.1, -0.8, 0.2); g.fx.slash(x, y + 1.1, f, 0xffffff, 2.4, 1.9, -0.6, 0.14); Sfx.tone('sawtooth', 140, 260, 0.16, 0.35); Sfx.tone('sine', 280, 160, 0.22, 0.3); },
  model(k, g) { part(g, k.cyl(0.07, 0.07, 0.36), toon(0xb9c4cd)); part(g, k.cyl(0.08, 0.08, 0.06), toon(0x22313c), 0, 0.17, 0); part(g, k.cap(0.06, 1.2), glow(0x4dff7a), 0, 0.85, 0); part(g, k.cap(0.03, 1.24), glow(0xf0fff4), 0.05, 0.85, 0); },
});
arm('dice', '주사위 망치', 'melee', 0xf6f2e4, '나온 눈만큼 아픔. 1이면 3, 6이면 21', '조금 느림', {
  dmg: 3, dmgLabel: '3~21', cool: 0.64, windup: 0.14, reach: 2.2, kx: 9, ky: 7, look: 'slam', anim: 'hammer',
  power(g, h) { h.roll = 1 + Math.floor(Math.random() * 6); return [0, 3, 6, 9, 12, 16, 21][h.roll]; },
  onHit(g, h) { say(g, '⚀⚁⚂⚃⚄⚅'[h.roll - 1] + ' ' + h.roll, h.x, h.y + 1.4); if (h.roll === 6) { Sfx.homer(); g.fx.ring(h.x, h.y, 0xffd76a, 2.8); } },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 1.0), toon(0xe8413c), 0, 0.3, 0); part(g, k.box(0.55, 0.55, 0.55), toon(0xffffff), 0, 1.0, 0); for (const [y, z] of [[0.15, 0.15], [-0.15, -0.15], [0, 0], [0.15, -0.15], [-0.15, 0.15]]) part(g, k.sph(0.055, 8), toon(0x14202b), 0.27, 1.0 + y, z); },
});
arm('tnt', '다이너마이트', 'melee', 0xe8413c, '때리면 폭발! 센 대신 나도 3 데미지', '조금 느림', {
  dmg: 17, cool: 0.78, windup: 0.16, reach: 2.1, kx: 13, ky: 11, stun: 0.28, look: 'slam',
  onHit(g, h) { g.fx.explosion(h.x, h.y, 1.7); if (h.from.hp > 3) g.damage(h.from, 3, 'hurt'); h.from.vx = -h.dir * 8; h.from.vy = Math.max(h.from.vy, 5); },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 0.6), toon(0x7a4a2b)); for (const [x, z] of [[0.1, 0.1], [-0.1, 0.1], [0, -0.1]]) part(g, k.cyl(0.11, 0.11, 0.7), toon(0xe8413c), x, 0.65, z); part(g, k.cyl(0.24, 0.24, 0.1), toon(0x22313c), 0, 0.65, 0); part(g, k.cyl(0.02, 0.02, 0.24), toon(0xf6f2e4), 0, 1.1, 0); part(g, k.sph(0.07), glow(0xffd76a), 0, 1.24, 0); },
});
arm('scissors', '왕가위', 'melee', 0xff8ab0, '상대 체력이 많을수록 아프게 싹둑', '보통', {
  dmg: 5, dmgLabel: '5~18', cool: 0.56, windup: 0.11, reach: 2.2, look: 'thrust', anim: 'dagger',
  power: (g, h) => h.to.enemy ? 11 : 5 + Math.round(h.to.hp * 0.13),
  onHit(g, h) { g.fx.slash(h.x - h.dir, h.y, h.dir, 0xffffff, 1.5, 1.2, -1.2, 0.16); g.fx.slash(h.x - h.dir, h.y, h.dir, 0xff8ab0, 1.5, -1.2, 1.2, 0.16); say(g, '싹둑', h.x, h.y + 1.2); },
  model(k, g) { for (const s of [-1, 1]) { const b = part(g, k.box(0.05, 0.95, 0.13), toon(0xdfe8ee), s * 0.03, 0.75, s * 0.12); b.rotation.x = s * 0.22; part(g, k.tor(0.15, 0.045), toon(0xff5d8f), 0, 0.1, -s * 0.17).rotation.y = Math.PI / 2; } part(g, k.sph(0.06), toon(0x22313c), 0, 0.36, 0); },
});
arm('exec', '처형 도끼', 'melee', 0x6a3fa0, '상대 체력이 30 이하면 데미지 2배', '조금 느림', {
  dmg: 12, dmgLabel: '12 / 처형 24', cool: 0.74, windup: 0.18, reach: 2.5, kx: 9, ky: 7, stun: 0.24,
  power(g, h, d) { h.kill = h.to.enemy ? h.to.hp / h.to.max <= 0.3 : h.to.hp <= 30; return h.kill ? d * 2 : d; },
  onHit(g, h) { if (h.kill) { say(g, '처형!', h.x, h.y + 1.4, 'big'); g.fx.slash(h.x - h.dir, h.y, h.dir, 0x6a3fa0, 2.6, 2.2, -1.2, 0.3); g.fx.shake = 0.5; } },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 1.7), toon(0x3a2a22), 0, 0.45, 0); for (const s of [-1, 1]) { const b = part(g, k.cyl(0.42, 0.42, 0.07, 20, 1), toon(0x8d9aa5), 0, 1.15, s * 0.2); b.rotation.z = Math.PI / 2; b.scale.x = 1; } part(g, k.cyl(0.13, 0.13, 0.2), toon(0x6a3fa0), 0, 1.15, 0).rotation.z = Math.PI / 2; part(g, k.cone(0.07, 0.25), toon(0x8d9aa5), 0, 1.45, 0); },
});
arm('thorn', '고슴도치', 'melee', 0x9a7a5a, '들고만 있어도 근접 공격을 맞으면 상대가 4 데미지', '빠름', {
  both: true, dmg: 9, cool: 0.45, windup: 0.07, reach: 1.8, anim: 'fist', look: 'thrust',
  onHurt(g, me, h) { if (h.from.enemy) return; g.damage(h.from, 4, 'hurt'); h.from.flash = 0.09; say(g, '따끔!', h.from.x, h.from.y + 2.9); g.fx.burst(h.from.x, h.from.y + 1.1, 10, [0x9a7a5a, 0xffffff], 7, { size: 0.09 }); },
  model(k, g) { part(g, k.sph(0.3), toon(0xf0d2a8), 0, 0.2, 0.05); for (let i = 0; i < 26; i++) { const a = i * 2.4, u = 0.25 + (i % 7) / 7 * 1.3, d = new THREE.Vector3(Math.sin(u) * Math.cos(a), Math.sin(u) * Math.sin(a), -Math.cos(u) + 0.2).normalize(), c = part(g, k.cone(0.045, 0.3, 5), toon(i % 2 ? 0x7a5a3c : 0xa98860), d.x * 0.38, 0.2 + d.y * 0.38, 0.05 + d.z * 0.38); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); } part(g, k.sph(0.05), toon(0x14202b), 0, 0.2, 0.37); },
});
arm('club', '도깨비방망이', 'melee', 0x5f9a4a, '금 나와라 뚝딱! 회복, 대박 데미지, 작아지기 중 랜덤', '조금 느림', {
  dmg: 11, dmgLabel: '11 / 21', cool: 0.66, windup: 0.15, reach: 2.3, kx: 9, ky: 7, look: 'slam',
  power(g, h, d) { h.luck = Math.floor(Math.random() * 4); return h.luck === 1 ? 21 : d; },
  onHit(g, h) {
    const f = h.from;
    if (h.luck === 0) { g.heal(f, 6); say(g, '금 나와라!', f.x, f.y + 2.9); g.fx.burst(f.x, f.y + 1.6, 18, [0xffd76a, 0xfff2b0], 7, { g: 18, size: 0.14 }); }
    if (h.luck === 1) { say(g, '뚝딱!!', h.x, h.y + 1.4, 'big'); g.fx.ring(h.x, h.y, 0xffd76a, 2.8); Sfx.homer(); }
    if (h.luck === 2) { h.to.small = 3; say(g, '작아져라!', h.x, h.y + 1.4); }
  },
  model(k, g) { part(g, k.cyl(0.21, 0.08, 1.2), toon(0x5f8a4a), 0, 0.65, 0); part(g, k.sph(0.21), toon(0x5f8a4a), 0, 1.25, 0); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.45 + i * 0.06, r = 0.12 + (y - 0.1) * 0.08; part(g, k.cone(0.05, 0.14, 6), toon(0xffe6a0), Math.cos(a) * r, y, Math.sin(a) * r).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); } },
});
arm('cat', '냥냥펀치', 'melee', 0xffc48a, '제일 빠른 연타. 5번째마다 야옹! 하고 세게', '아주 빠름', {
  both: true, dmg: 4, dmgLabel: '4 (5번째 10)', cool: 0.2, windup: 0.04, active: 0.06, reach: 1.7, kx: 2, ky: 1, stun: 0.07, anim: 'fist', look: 'thrust',
  power(g, h, d) { h.meow = mark(h.to, 'cat', 5); return h.meow ? 10 : d; },
  onHit(g, h) { if (!h.meow) return; say(g, '야옹!', h.x, h.y + 1.2); Sfx.tone('sawtooth', 700, 1100, 0.12, 0.25); Sfx.tone('sawtooth', 1100, 500, 0.25, 0.25, 0.12); if (!h.to.enemy) { h.to.vx = h.dir * 12; h.to.vy = 8; } for (const o of [-0.3, 0, 0.3]) g.fx.slash(h.x - 0.3 + o, h.y, 1, 0xffffff, 1.1, 1.9, -0.4, 0.2); },
  model(k, g) { part(g, k.sph(0.27), toon(0xffb870), 0, 0.22, 0).scale.set(0.9, 1, 1); part(g, k.sph(0.12), toon(0xff8aa0), 0.0, 0.36, 0.17); for (const z of [-0.16, 0, 0.16]) part(g, k.sph(0.1), toon(0xffe0c0), 0, 0.5, z); for (const z of [-0.16, 0, 0.16]) part(g, k.sph(0.05), toon(0xff8aa0), 0.07, 0.52, z); },
});
arm('swatter', '전기 파리채', 'melee', 0xf2e33a, '휘두르면 날아오는 게 다 사라짐. 맞으면 찌릿', '보통', {
  dmg: 9, cool: 0.47, windup: 0.08, active: 0.14, reach: 2.6, sweep: true,
  onHit(g, h) { if (h.to.shockImmune <= 0) { h.to.shock = 0.25; h.to.shockImmune = h.to.enemy ? 5 : 1.4; h.to.attack = h.to.enemy ? h.to.attack : null; } g.fx.bolt(h.x, h.y - 0.6, 3, 0.12); Sfx.noise(5000, 0.18, 0.4, 'highpass'); },
  model(k, g) { part(g, k.cyl(0.055, 0.06, 0.6), toon(0x22313c)); const r = part(g, k.tor(0.36, 0.045), toon(0xf2e33a), 0, 0.86, 0); r.rotation.y = Math.PI / 2; for (let i = -3; i < 4; i++) { const l = Math.sqrt(0.13 - (i * 0.1) ** 2) * 2; part(g, k.box(0.02, 0.02, l), toon(0xdfe8ee), 0, 0.86 + i * 0.1, 0); part(g, k.box(0.02, l, 0.02), toon(0xdfe8ee), 0, 0.86, i * 0.1); } part(g, k.box(0.06, 0.24, 0.1), toon(0xf2e33a), 0, 0.4, 0); },
});

// ── 중거리, 움직이는 무기 ──
arm('magnet', '자석 봉', 'mid', 0xe8413c, 'N극은 끌어당기고 S극은 밀어냄. 번갈아 나옴', '보통', {
  dmg: 10, cool: 0.62, windup: 0.13, reach: 4.4, tall: 1.8, anim: 'staff',
  use(g, me, f, x, y) { me.pole = !me.pole; const c = me.pole ? 0xe8413c : 0x2f7bff; for (let i = 1; i < 5; i++) g.fx.ring(x + f * i, y + 1.2, c, 0.5 + i * 0.1, 0.22); Sfx.tone('triangle', me.pole ? 700 : 250, me.pole ? 250 : 700, 0.2, 0.35); },
  onHit(g, h) { const pull = h.from.pole; say(g, pull ? 'N' : 'S', h.x, h.y + 1.3); if (!h.to.enemy) { h.to.vx = h.dir * (pull ? -Math.min(20, Math.abs(h.to.x - h.from.x) * 5) : 19); h.to.vy = 6; } },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 1.0), toon(0x33414d), 0, 0.2, 0); part(g, k.tor(0.28, 0.1, Math.PI), toon(0xe8413c), 0, 0.98, 0).rotation.set(Math.PI, Math.PI / 2, 0); part(g, k.cyl(0.1, 0.1, 0.24), toon(0xe8413c), 0, 1.08, 0.28); part(g, k.cyl(0.1, 0.1, 0.24), toon(0x2f7bff), 0, 1.08, -0.28); for (const z of [-0.28, 0.28]) part(g, k.cyl(0.105, 0.105, 0.12), toon(0xf6f2e4), 0, 1.26, z); },
});
arm('rod', '낚싯대', 'mid', 0x4aa3c7, '월척이다! 상대를 낚아서 내 뒤로 휙 던짐', '조금 느림', {
  dmg: 10, cool: 0.8, windup: 0.17, reach: 5.8, tall: 1.6, look: 'line', anim: 'whip', stun: 0.42,
  onHit(g, h) { if (!h.to.enemy) { h.to.vx = -h.dir * Math.min(22, 9 + Math.abs(h.to.x - h.from.x) * 2.4); h.to.vy = 13; } say(g, '월척이다!', h.from.x, h.from.y + 2.9); },
  model(k, g) { const r = part(g, k.cyl(0.018, 0.045, 1.9), toon(0x4aa3c7), 0, 0.75, 0); part(g, k.cyl(0.06, 0.06, 0.4), toon(0x7a4a2b), 0, -0.1, 0); part(g, k.cyl(0.13, 0.13, 0.12), toon(0xdfe8ee), 0, 0.18, 0.13).rotation.z = Math.PI / 2; part(g, k.cyl(0.008, 0.008, 0.8, 5), glow(0xffffff), 0, 1.35, 0.2).rotation.x = -0.45; part(g, k.sph(0.09), toon(0xe8413c), 0, 0.98, 0.4); },
});
arm('spring', '용수철 펀치', 'mid', 0xff6b3a, '주먹이 쭉 튀어나감. 맞히면 나도 뒤로 튕겨 거리가 벌어짐', '조금 느림', {
  dmg: 13, cool: 0.72, windup: 0.13, reach: 4.3, tall: 1.6, kx: 15, ky: 7, stun: 0.24, anim: 'dagger',
  use(g, me, f) {
    const m = shape3d((k, q) => { for (let i = 0; i < 9; i++) part(q, k.tor(0.13, 0.03), toon(0xdfe8ee), i / 8, 0, 0).rotation.y = Math.PI / 2; })(), fist = part(m, KIT.sph(0.32), toon(0xe8413c), 1, 0, 0);
    g.fx.temp(m, 0.3, (k, o) => { const l = 0.3 + 3.8 * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * (k > 0.62 ? (1 - k) / 0.38 : 1); o.children.forEach(c => { if (c !== fist) c.scale.set(1, 1, 1 / Math.max(0.3, l)); }); fist.scale.set(1 / Math.max(0.3, l), 1, 1); o.scale.x = Math.max(0.05, l) * f; o.position.set(me.x + f * 0.5, me.y + 1.2, 0.3); });
    Sfx.tone('sine', 180, 720, 0.16, 0.45); Sfx.tone('sine', 720, 260, 0.2, 0.25, 0.14);
  },
  onHit(g, h) { h.from.vx = -h.dir * 11; h.from.vy = Math.max(h.from.vy, 4); say(g, '띠용~', h.x, h.y + 1.2); },
  model(k, g) { part(g, k.box(0.3, 0.3, 0.3), toon(0x33414d), 0, 0.05, 0); for (let i = 0; i < 5; i++) part(g, k.tor(0.13, 0.03), toon(0xdfe8ee), 0, 0.26 + i * 0.08, 0).rotation.x = Math.PI / 2; part(g, k.sph(0.27), toon(0xe8413c), 0, 0.85, 0); part(g, k.sph(0.12), toon(0xe8413c), 0, 0.78, 0.24); },
});
arm('mic', '마이크', 'mid', 0xc86bff, '고음 발사! 내 주위 앞뒤 모두 밀어냄', '조금 느림', {
  dmg: 11, cool: 0.78, windup: 0.16, active: 0.12, reach: 3.3, multi: 1, kx: 15, ky: 7, stun: 0.22, anim: 'staff',
  use(g, me, f, x, y) { for (const [r, l] of [[3.5, 0.4], [2.6, 0.32], [1.6, 0.25]]) g.fx.ring(x, y + 1.3, r > 3 ? 0xc86bff : 0xffc9ff, r, l); say(g, pickOne(['아아아~♪', '예에에~♪', '워우워~♪']), x, y + 2.9); Sfx.tone('sawtooth', 520, 880, 0.35, 0.3); Sfx.tone('sawtooth', 660, 1040, 0.35, 0.2); },
  model(k, g) { part(g, k.cyl(0.11, 0.07, 0.7), toon(0x22313c), 0, 0.25, 0); part(g, k.cyl(0.125, 0.125, 0.07), toon(0xffc94d), 0, 0.6, 0); part(g, k.sph(0.21), toon(0xb9c4cd), 0, 0.78, 0); part(g, k.tor(0.21, 0.02), toon(0x55606b), 0, 0.78, 0).rotation.x = Math.PI / 2; },
});
arm('broom', '빗자루', 'melee', 0x8b5fbf, '빗자루를 타고 앞으로 슝 날아가며 들이받음', '조금 느림', {
  dmg: 12, cool: 0.76, windup: 0.08, active: 0.42, reach: 3.6, kx: 11, ky: 8, stun: 0.24, anim: 'dagger',
  use(g, me, f, x, y) { me.y += 0.05; me.grounded = false; g.fx.burst(x, y + 0.6, 16, [0xc79bff, 0xffe14a, 0xffffff], 6, { size: 0.12 }); Sfx.tone('sine', 400, 1200, 0.35, 0.3); },
  tick(g, me, foe, at, hits) {
    if (at.t > 0.5 || at.stop) return;
    me.vx = me.facing * 15; me.vy = Math.max(me.vy, me.input.down ? -6 : 3.4);
    g.fx.particle({ x: me.x - me.facing, y: me.y + 0.8 + rand(-0.2, 0.2), z: 0.3, vx: -me.facing * 4, size: rand(0.07, 0.15), life: 0.5, color: Math.random() < 0.5 ? 0xffe14a : 0xc79bff });
    if (swingAt(g, me, foe, at, hits, 1.1)) { at.stop = true; me.vx = -me.facing * 3; }
  },
  model(k, g) { part(g, k.cyl(0.045, 0.045, 1.4), toon(0x7a4a2b), 0, 0.3, 0); part(g, k.cyl(0.24, 0.09, 0.55), toon(0xe0b45a), 0, 1.2, 0); part(g, k.cyl(0.115, 0.115, 0.09), toon(0x8b5fbf), 0, 0.98, 0); },
});
arm('top', '팽이', 'melee', 0x3fc1c9, '온몸으로 빙글빙글 돌면서 앞으로 밀고 감', '느림', {
  dmg: 4, dmgLabel: '4 x 4', cool: 1.1, windup: 0.12, active: 0.7, reach: 1.5, kx: 13, ky: 9, stun: 0.2, multi: 4, carry: 6.5,
  use(g, me) { g.fx.spin(me, 1.7, 0.7); Sfx.noise(1500, 0.7, 0.3, 'bandpass'); },
  pose(me, time) { const a = me.attack; if (a && a.t > me.weapon.windup && a.t < me.weapon.windup + me.weapon.active) me.root.rotation.y = time * 32 % 6.283; },
  model(k, g) { part(g, k.cone(0.4, 0.5, 22), toon(0x3fc1c9), 0, 0.15, 0).rotation.x = Math.PI; part(g, k.cyl(0.4, 0.4, 0.13, 22), toon(0xffd76a), 0, 0.46, 0); part(g, k.cyl(0.25, 0.4, 0.13, 22), toon(0xe8413c), 0, 0.59, 0); part(g, k.cyl(0.05, 0.05, 0.3), toon(0x33414d), 0, 0.78, 0); },
});
arm('boots', '로켓 신발', 'melee', 0xff5a7a, '공중에서 세 번 더 뛸 수 있고, 공중 공격은 내리꽂는 발차기', '보통', {
  dmg: 12, cool: 0.56, windup: 0.08, active: 0.5, reach: 2, kx: 10, ky: 8, stun: 0.22, jumps: 3, anim: 'dagger', dive: true,
  use(g, me, f, x, y) { if (!me.attack.air) { g.fx.slash(x, y + 0.7, f, 0xff5a7a, 2.1, 0.6, -0.8, 0.18); me.vx += f * 5; } Sfx.noise(900, 0.3, 0.5, 'bandpass'); },
  tick(g, me, foe, at, hits) {
    if (!at.air) { if (at.t < 0.2) swingAt(g, me, foe, at, hits, 2); return; }
    if (at.done) return;
    if (me.grounded) { at.done = true; g.fx.dust(me.x, me.y, 10); return; }
    me.vx = me.facing * 12; me.vy = -20;
    g.fx.particle({ x: me.x - me.facing * 0.3, y: me.y + 0.6, z: 0.3, vx: -me.facing * 5, vy: 8, size: rand(0.12, 0.24), life: 0.3, color: Math.random() < 0.5 ? 0xffd76a : 0xff5a36 });
    if (swingAt(g, me, foe, at, hits, 1, { both: true })) { me.vy = 14; me.vx = -me.facing * 4; me.airJumps = 3; }
  },
  model(k, g) { part(g, k.box(0.24, 0.42, 0.28), toon(0xff5a7a), 0, 0.3, -0.05); part(g, k.box(0.26, 0.2, 0.56), toon(0xff5a7a), 0, 0.06, 0.08); part(g, k.box(0.28, 0.07, 0.6), toon(0xffffff), 0, -0.07, 0.08); part(g, k.cone(0.11, 0.3), glow(0xffb52e), 0, 0.1, -0.36).rotation.x = -Math.PI / 2; part(g, k.box(0.05, 0.16, 0.3), toon(0xffd76a), 0.14, 0.36, -0.2); },
});
arm('cannon', '인간 대포', 'melee', 0x45525e, '나를 포탄으로 발사! 포물선으로 날아가 들이받음', '느림', {
  dmg: 17, cool: 1.2, windup: 0.3, active: 0.9, reach: 5, kx: 14, ky: 11, stun: 0.3, anim: 'bomb',
  use(g, me, f, x, y) { g.fx.explosion(x, y + 0.6, 1.2); me.y += 0.05; me.vy = 12; me.grounded = false; say(g, '발사!', x, y + 2.8); },
  tick(g, me, foe, at, hits) {
    if (at.stop) return;
    if (at.t > 0.45 && me.grounded) { at.stop = true; g.fx.dust(me.x, me.y, 14); return; }
    me.vx = me.facing * 17;
    g.fx.particle({ x: me.x, y: me.y + 1, z: 0.2, size: rand(0.15, 0.3), life: 0.4, color: Math.random() < 0.5 ? 0x77838e : 0xffb52e });
    if (swingAt(g, me, foe, at, hits, 0.9, { both: true })) { at.stop = true; me.vx = -me.facing * 5; me.vy = 8; }
  },
  model(k, g) { part(g, k.cyl(0.27, 0.34, 0.95, 20), toon(0x45525e), 0, 0.42, 0); part(g, k.cyl(0.32, 0.32, 0.12, 20), toon(0x2a343d), 0, 0.9, 0); part(g, k.cyl(0.2, 0.2, 0.03, 20), toon(0x0f1519), 0, 0.97, 0); for (const x of [-0.32, 0.32]) part(g, k.cyl(0.24, 0.24, 0.08, 16), toon(0x7a4a2b), x, 0.12, 0).rotation.z = Math.PI / 2; },
});

// ── 던지고 쏘는 무기 ──
arm('web', '거미줄', 'ranged', 0xe8eef4, '맞히면 거미줄을 타고 상대한테 날아감', '조금 느림', {
  dmg: 8, cool: 0.7, anim: 'blowgun', pref: 6.5, kx: 1, ky: 4, stun: 0.3,
  shot: lob(24, 0, { life: 0.5, radius: 0.35, spin: 14, mesh: shape3d((k, g) => { for (let i = 0; i < 4; i++) part(g, k.box(0.7, 0.04, 0.04), glow(0xffffff)).rotation.z = i * Math.PI / 4; part(g, k.tor(0.22, 0.02), glow(0xffffff)); }) }),
  onHit(g, h) { h.to.slow = Math.max(h.to.slow, 0.8); if (h.thing || h.from.dead) return; g.fx.whip(h.from, h.dir, Math.abs(h.to.x - h.from.x), 0xffffff, 0xffffff); h.from.vx = h.dir * Math.min(26, 7 + Math.abs(h.to.x - h.from.x) * 3.2); h.from.vy = 5 + Math.max(0, h.to.y - h.from.y) * 3; h.from.grounded = false; },
  model(k, g) { part(g, k.box(0.26, 0.24, 0.5), toon(0xc22f3a), 0, 0.05, 0.05); part(g, k.cyl(0.07, 0.1, 0.24), toon(0x2a3f7a), 0, 0.07, 0.4).rotation.x = Math.PI / 2; part(g, k.sph(0.14), toon(0xf4f7fa), 0, 0.24, 0); part(g, k.box(0.3, 0.06, 0.2), toon(0x2a3f7a), 0, -0.1, 0); },
});
arm('bubble', '비눗방울', 'ranged', 0xa8ecff, '둥둥 떠다니는 방울 3개. 닿으면 갇혀서 떠오름', '느림', {
  dmg: 4, dmgLabel: '4 x 3', cool: 0.98, windup: 0.14, anim: 'staff', pref: 5, kx: 1, ky: 5, stun: 0.12,
  shot: lob(5, 0, { life: 3.4, radius: 0.55, level: true, step(s, g, foe, dt) { s.vx *= 1 - dt * 0.55; s.vy = Math.sin(s.t * 3 + s.seed) * 1.1 + 0.25; }, mesh: shape3d((k, g) => { part(g, k.sph(0.48), glow(0xa8ecff, { transparent: true, opacity: 0.38, depthWrite: false })); part(g, k.sph(0.1), glow(0xffffff), -0.17, 0.2, 0.36); part(g, k.tor(0.47, 0.018), glow(0xffc9f4)); }) }),
  use(g, me, f, x, y) { const w = me.weapon; for (let i = 0; i < 3; i++) g.shoot({ from: me, w, x: x + f * 1, y: y + 0.8 + i * 0.7, vx: f * (4 + i * 1.7), vy: 0, seed: i * 2 }); Sfx.tone('sine', 500, 1100, 0.18, 0.25); Sfx.tone('sine', 700, 1500, 0.16, 0.2, 0.1); },
  onHit(g, h) { h.to.enemy ? afflict(h.to, 'float', 1) : h.to.float = 0.8; g.fx.ball(h.to.x, h.to.y + 1, 0xa8ecff, 1.4, 0.4); Sfx.tone('sine', 1200, 1900, 0.07, 0.3); },
  model(k, g) { part(g, k.cyl(0.035, 0.035, 0.75), toon(0xff8ac0), 0, 0.2, 0); part(g, k.tor(0.24, 0.04), toon(0xff8ac0), 0, 0.8, 0).rotation.y = Math.PI / 2; part(g, k.sph(0.21), glow(0xa8ecff, { transparent: true, opacity: 0.6 }), 0, 0.8, 0).scale.x = 0.3; },
});
arm('waterbomb', '물풍선', 'ranged', 0x3f9dff, '터진 자리에 4초 동안 물웅덩이. 밟으면 미끌미끌', '조금 느림', {
  hide: true, dmg: 10, cool: 0.8, windup: 0.13, pref: 6, kx: 8, ky: 7, stun: 0.2,
  shot: lob(13, 7, { gravity: 30, life: 2.2, radius: 0.4, splash: 1.9, plat: true, mesh: shape3d((k, g) => { part(g, k.sph(0.32), toon(0x3f9dff)).scale.x = 1.15; part(g, k.cone(0.08, 0.14), toon(0x2a74c9), -0.38, 0, 0).rotation.z = -Math.PI / 2; part(g, k.sph(0.08), glow(0xd8f0ff), 0.08, 0.16, 0.24); }),
    boom(g, s) { g.fx.burst(s.x, s.y, 34, [0x3f9dff, 0xbfe6ff, 0xffffff], 11, { g: 22, size: 0.17 }); g.fx.ring(s.x, s.y, 0x9fd6ff, 2.4); Sfx.noise(1400, 0.35, 0.8); },
    end(g, s) { const p = floorBelow(s.x, s.y + 0.5); if (!p || s.y - p.y > 2.5) return; g.addThing({ kind: 'puddle', owner: s.from, w: s.w, max: 3, life: 4, x: s.x, y: p.y + 0.04, mesh: flatZone(0x4fb0ff, 1.7, 0.6)(), step(g, foe, dt, th) { if (!foe.dead && !foe.enemy && foe.grounded && Math.abs(foe.x - th.x) < 1.8 && Math.abs(foe.y - th.y) < 0.4) foe.slip = Math.max(foe.slip, 0.35); th.mesh.children[0].material.opacity = Math.min(0.6, (th.life - th.t) * 0.8); return true; } }); } }),
  model(k, g) { part(g, k.sph(0.3), toon(0x3f9dff), 0, 0.25, 0).scale.y = 1.2; part(g, k.cone(0.08, 0.14), toon(0x2a74c9), 0, 0.65, 0).rotation.x = Math.PI; part(g, k.sph(0.07), glow(0xd8f0ff), 0.18, 0.4, 0.12); },
});
arm('snowball', '눈덩이', 'ranged', 0xeaf6ff, '굴러갈수록 커지고 아파짐', '조금 느림', {
  hide: true, dmg: 7, dmgLabel: '7~19', cool: 0.92, windup: 0.16, pref: 8, kx: 9, ky: 7, stun: 0.22,
  shot: lob(10, 2, { gravity: 30, life: 1.7, radius: 0.35, roll: true, step(s, g) { const k = Math.min(1, s.t / 1.3); s.dmg = Math.round(7 + k * 12); s.mesh.scale.setScalar(0.7 + k * 1.5); s.mesh.rotation.z = -Math.sign(s.vx) * s.t * 9; s.size = 0.28 + k * 0.45; }, mesh: shape3d((k, g) => { part(g, k.sph(0.36), toon(0xf4fbff)); for (let i = 0; i < 5; i++) part(g, k.sph(0.09, 8), toon(0xcfe6f4), Math.cos(i * 1.26) * 0.31, Math.sin(i * 1.26) * 0.31, 0.12); }) }),
  onHit(g, h) { h.to.slow = Math.max(h.to.slow, 0.8); g.fx.burst(h.x, h.y, 26, [0xffffff, 0xcfe6f4], 10, { g: 18, size: 0.18 }); },
  model(k, g) { part(g, k.sph(0.33), toon(0xf4fbff), 0, 0.25, 0); part(g, k.sph(0.1), toon(0xcfe6f4), 0.2, 0.42, 0.15); part(g, k.sph(0.08), toon(0xcfe6f4), 0.22, 0.12, -0.15); },
});
arm('bowling', '볼링공', 'ranged', 0x5a2f8f, '바닥을 쭉 굴러감. 점프로 피해야 함. 스트라이크!', '느림', {
  hide: true, dmg: 15, cool: 1.15, windup: 0.24, pref: 8, kx: 10, ky: 13, stun: 0.32,
  shot: lob(15, 0, { gravity: 34, life: 1.6, radius: 0.4, roll: true, step(s) { s.mesh.rotation.z = -Math.sign(s.vx) * s.t * 16; }, mesh: shape3d((k, g) => { part(g, k.sph(0.4, 22), toon(0x5a2f8f)); for (const [x, y] of [[0.08, 0.1], [-0.08, 0.1], [0, -0.04]]) part(g, k.sph(0.06, 8), toon(0x14202b), x, y, 0.36); }) }),
  onHit(g, h) { say(g, '스트라이크!', h.x, h.y + 1.6); Sfx.clang(); },
  model(k, g) { part(g, k.sph(0.36, 22), toon(0x5a2f8f), 0, 0.25, 0); for (const [y, z] of [[0.1, 0.09], [0.1, -0.09], [-0.03, 0]]) part(g, k.sph(0.055, 8), toon(0x14202b), 0.33, 0.27 + y, z); },
});
arm('bouncy', '탱탱볼', 'ranged', 0xff5fc4, '통통 튀어 다님. 많이 튈수록 아파짐', '보통', {
  hide: true, dmg: 6, dmgLabel: '6~18', cool: 0.7, windup: 0.11, pref: 6,
  shot: lob(12, 5, { gravity: 34, life: 3.2, radius: 0.32, bounces: 5, step(s) { s.dmg = 6 + (s.n || 0) * 3; if (Math.abs(s.x) > 13) { s.x = Math.sign(s.x) * 13; s.vx *= -1; } }, spin: 12, mesh: shape3d((k, g) => { part(g, k.sph(0.3), toon(0xff5fc4)); part(g, k.tor(0.29, 0.05), toon(0xfff04a)); }) }),
  model(k, g) { part(g, k.sph(0.3), toon(0xff5fc4), 0, 0.22, 0); part(g, k.tor(0.29, 0.05), toon(0xfff04a), 0, 0.22, 0).rotation.y = Math.PI / 2; },
});
arm('talisman', '부적', 'ranged', 0xffe14a, '맞으면 1.2초 동안 공격을 못 함', '조금 느림', {
  dmg: 10, cool: 0.76, windup: 0.13, pref: 6.5, kx: 3, ky: 2,
  shot: lob(19, 0, { life: 0.75, radius: 0.35, step(s) { s.mesh.children.forEach(c => { c.rotation.x = Math.sin(s.t * 22) * 0.35; }); }, mesh: shape3d((k, g) => { part(g, k.box(0.62, 0.3, 0.03), glow(0xffe14a)); part(g, k.box(0.4, 0.06, 0.05), glow(0xd8261e)); part(g, k.box(0.06, 0.2, 0.05), glow(0xd8261e)); }) }),
  onHit(g, h) { if (afflict(h.to, 'seal', 1.2, 'sealImmune')) { h.to.attack = h.to.enemy ? h.to.attack : null; say(g, '봉인!', h.to.x, h.to.y + 2.8); g.fx.ring(h.to.x, h.to.y + 1.1, 0xd8261e, 1.6, 0.4); } },
  model(k, g) { for (const r of [-0.3, 0, 0.3]) { const q = new THREE.Group(); q.rotation.x = r; g.add(q); part(q, k.box(0.03, 0.75, 0.3), glow(r ? 0xf2cf30 : 0xffe14a), r * 0.1, 0.5, 0); part(q, k.box(0.05, 0.4, 0.05), glow(0xd8261e), r * 0.1, 0.5, 0); part(q, k.box(0.05, 0.05, 0.18), glow(0xd8261e), r * 0.1, 0.58, 0); } },
});
const SUITS = [['♥', 0xff4a5a], ['♠', 0x22313c], ['♦', 0xff8a3a], ['♣', 0x3a9a4a]];
arm('cards', '트럼프', 'ranged', 0xff4a5a, '3장씩 던짐. ♥회복 ♠강타 ♦느려짐 ♣독', '조금 느림', {
  dmg: 4, dmgLabel: '4 x 3 + 무늬', cool: 0.84, windup: 0.12, pref: 5, kx: 4, ky: 3, stun: 0.13, shot: lob(21, 0, { life: 0.6, radius: 0.32, spin: 18, mesh: shape3d((k, g) => { part(g, k.box(0.36, 0.5, 0.03), glow(0xffffff)); part(g, k.box(0.16, 0.16, 0.05), glow(0xff4a5a)).rotation.z = Math.PI / 4; }) }),
  use(g, me, f, x, y) { for (let i = 0; i < 3; i++) { const suit = Math.floor(Math.random() * 4), s = { from: me, w: me.weapon, suit, dmg: suit === 1 ? 7 : 4, x: x + f * 0.9, y: y + 1.3, vx: f * 21, vy: (i - 1) * 3.2 }; g.shoot(s); s.mesh.children[1].material.color.setHex(SUITS[suit][1]); } Sfx.noise(4500, 0.1, 0.4, 'highpass'); },
  onHit(g, h) { const s = h.shot ? h.shot.suit : 1; say(g, SUITS[s][0], h.x, h.y + 1); if (s === 0) g.heal(h.from, 3); if (s === 2) h.to.slow = Math.max(h.to.slow, 1.2); if (s === 3) { if (!h.to.poisonN) h.to.poisonTick = 1; h.to.poison = 3; h.to.poisonN = Math.min(3, h.to.poisonN + 1); } },
  model(k, g) { for (const [i, r] of [[0, -0.4], [1, 0], [2, 0.4]]) { const q = new THREE.Group(); q.rotation.x = r; q.position.x = i * 0.03; g.add(q); part(q, k.box(0.025, 0.62, 0.42), toon(0xffffff), 0, 0.45, 0); part(q, k.box(0.04, 0.15, 0.15), glow([0xff4a5a, 0x22313c, 0xff8a3a][i]), 0.01, 0.5, 0).rotation.x = Math.PI / 4; } },
});
arm('sniper', '저격총', 'ranged', 0x5a7a5a, '멀리서 맞힐수록 아픔. 조준하는 데 오래 걸림', '매우 느림', {
  dmg: 9, dmgLabel: '9~26', cool: 1.3, windup: 0.4, anim: 'blowgun', pref: 11, kx: 9, ky: 5, stun: 0.25,
  shot: lob(58, 0, { life: 0.45, radius: 0.3, step(s) { s.x0 = s.x0 ?? s.x; s.dmg = Math.round(Math.min(26, 9 + Math.abs(s.x - s.x0) * 1.6)); }, mesh: shape3d((k, g) => { part(g, k.box(1.6, 0.05, 0.05), glow(0xfff6c0)); part(g, k.sph(0.08), glow(0xffffff), 0.8, 0, 0); }) }),
  onHit(g, h) { if ((h.dmg || 0) >= 20) { say(g, '명중!', h.x, h.y + 1.4); Sfx.homer(); } },
  model(k, g) { part(g, k.cyl(0.04, 0.05, 1.3), toon(0x33414d), 0, 0.08, 0.6).rotation.x = Math.PI / 2; part(g, k.box(0.14, 0.2, 0.6), toon(0x5a7a5a), 0, 0.03, -0.1); part(g, k.box(0.12, 0.26, 0.3), toon(0x4a664a), 0, -0.06, -0.5); part(g, k.cyl(0.08, 0.08, 0.42), toon(0x22313c), 0, 0.26, 0.05).rotation.x = Math.PI / 2; part(g, k.cyl(0.065, 0.065, 0.02), glow(0x7fe3ff), 0, 0.26, 0.27).rotation.x = Math.PI / 2; },
});
arm('hole', '블랙홀', 'ranged', 0x6a3dff, '주변을 빨아들이다가 펑! 가운데로 끌려감', '매우 느림', {
  dmg: 12, cool: 1.45, windup: 0.22, anim: 'staff', pref: 6, kx: 12, ky: 11, stun: 0.3, any: true, max: 1,
  use(g, me, f, x, y) {
    Sfx.tone('sine', 200, 50, 0.6, 0.5);
    g.addThing({ kind: 'hole', owner: me, w: me.weapon, max: 1, life: 2.1, x: x + f * 1.2, y: y + 1.3, vx: f * 9, mesh: shape3d((k, q) => { part(q, k.sph(0.42), glow(0x0a0616)); part(q, k.tor(0.62, 0.07), glow(0x8b5fff)).rotation.x = 1.1; part(q, k.tor(0.85, 0.035), glow(0xd8c4ff)).rotation.x = 1.25; })(),
      step(g, foe, dt, th) {
        if (th.t < 0.55) th.x += th.vx * dt;
        th.mesh.rotation.z += dt * 9; th.mesh.scale.setScalar(0.6 + Math.min(1, th.t * 2) * 0.6 + Math.sin(th.t * 30) * 0.04);
        const a = rand(0, 6.28), d = rand(1.5, 3.8); g.fx.particle({ x: th.x + Math.cos(a) * d, y: th.y + Math.sin(a) * d, z: 0.2, vx: -Math.cos(a) * d * 3, vy: -Math.sin(a) * d * 3, size: rand(0.06, 0.14), life: 0.3, color: Math.random() < 0.5 ? 0x8b5fff : 0xffffff });
        if (g.hittable(foe) && !foe.bubble && nearBy(th, foe, 4.6)) { const dx = th.x - foe.x, dy = th.y - foe.y - 1; if (foe.enemy) { if (foe.light) foe.x += Math.sign(dx) * 3 * dt; } else { foe.vx += Math.sign(dx) * 70 * dt; foe.vy += Math.max(-10, Math.min(46, dy * 26)) * dt; } }
        return true;
      },
      end(g, th) { const foe = g.targetOf(th.owner, th.x, th.y - 1); g.fx.ball(th.x, th.y, 0x8b5fff, 2.4, 0.35); g.fx.ring(th.x, th.y, 0xd8c4ff, 3, 0.4); g.fx.burst(th.x, th.y, 30, [0x8b5fff, 0xffffff, 0x2a1a5a], 14, { size: 0.18 }); Sfx.boom(); if (g.hittable(foe) && nearBy(th, foe, 2)) thingHit(g, th, foe, 12); } });
  },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 1.0), toon(0x2a1a5a), 0, 0.2, 0); part(g, k.sph(0.24), glow(0x0a0616), 0, 0.98, 0); part(g, k.tor(0.35, 0.05), glow(0x8b5fff), 0, 0.98, 0).rotation.set(1.2, 0.4, 0); },
});
arm('swap', '바꿔치기봉', 'ranged', 0x3ad6b0, '맞히면 상대와 자리가 뿅! 하고 바뀜', '조금 느림', {
  dmg: 12, cool: 0.8, windup: 0.13, anim: 'staff', pref: 7, kx: 5, ky: 4, stun: 0.25,
  shot: lob(17, 0, { life: 0.95, radius: 0.4, spin: 9, mesh: shape3d((k, g) => { part(g, k.sph(0.2), glow(0x3ad6b0)); for (const s of [-1, 1]) part(g, k.cone(0.12, 0.25), glow(0xffffff), s * 0.38, 0, 0).rotation.z = -s * Math.PI / 2; }) }),
  onHit(g, h) { const a = h.from, b = h.to; if (b.enemy || a.dead || a.y < -1 || b.y < -1) return; for (const f of [a, b]) g.fx.burst(f.x, f.y + 1, 18, [0x3ad6b0, 0xffffff], 8, { size: 0.15 }); [a.x, b.x] = [b.x, a.x]; [a.y, b.y] = [b.y, a.y]; a.vy = Math.max(0, a.vy); a.facing = -a.facing; a.grounded = b.grounded = false; b.vx = -h.dir * 5; say(g, '뿅!', a.x, a.y + 2.8); Sfx.tone('sine', 500, 1600, 0.14, 0.4); Sfx.tone('sine', 1600, 500, 0.14, 0.4, 0.13); },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 1.0), toon(0x22313c), 0, 0.3, 0); part(g, k.cyl(0.055, 0.055, 0.2), toon(0xffffff), 0, 0.85, 0); part(g, k.sph(0.13), glow(0x3ad6b0), 0, 1.06, 0); for (const s of [-1, 1]) part(g, k.cone(0.08, 0.2), glow(0x3ad6b0), 0, 1.06, s * 0.27).rotation.x = s * Math.PI / 2; },
});
arm('ghost', '유령 등불', 'ranged', 0xc9b8ff, '벽도 발판도 통과하는 유령. 맞히면 체력 3 회복', '느림', {
  dmg: 8, cool: 1.0, windup: 0.18, anim: 'staff', pref: 8, kx: 4, ky: 4, stun: 0.22,
  shot: lob(6.5, 2, { life: 3.6, radius: 0.4, turn: 2.4, ghost: true, level: true, step(s) { s.mesh.children[0].rotation.y = s.vx < 0 ? Math.PI : 0; }, mesh: shape3d((k, g) => { const b = new THREE.Group(); g.add(b); part(b, k.sph(0.32), toon(0xeee6ff, { transparent: true, opacity: 0.85 })); part(b, k.cyl(0.32, 0.36, 0.34), toon(0xeee6ff, { transparent: true, opacity: 0.85 }), 0, -0.17, 0); for (const z of [0.12, -0.02]) part(b, k.sph(0.06), glow(0x2a1f4a), 0.24 - (z > 0 ? 0.04 : 0), 0.05, z + 0.14); }) }),
  onHit(g, h) { g.heal(h.from, 3); say(g, '히히히', h.x, h.y + 1.2); for (let i = 0; i < 12; i++) g.fx.particle({ x: h.x, y: h.y, z: 0.3, vx: rand(-6, 6), vy: rand(-2, 6), size: rand(0.08, 0.15), life: 0.7, color: 0xc9b8ff, seek: h.from }); },
  model(k, g) { part(g, k.cyl(0.03, 0.03, 0.5), toon(0x22313c), 0, 0.1, 0); part(g, k.cyl(0.2, 0.2, 0.42, 6), glow(0xc9b8ff, { transparent: true, opacity: 0.85 }), 0, 0.6, 0); for (const y of [0.37, 0.83]) part(g, k.cyl(0.24, 0.24, 0.06, 6), toon(0x22313c), 0, y, 0); part(g, k.cone(0.2, 0.2, 6), toon(0x22313c), 0, 0.95, 0); part(g, k.sph(0.1), glow(0xffffff), 0, 0.6, 0); },
});
arm('flute', '마법 피리', 'ranged', 0xd99a4a, '음표에 맞으면 홀려서 나한테 걸어옴', '조금 느림', {
  dmg: 7, cool: 0.82, windup: 0.14, anim: 'blowgun', pref: 5.5, kx: 0, ky: 2, stun: 0.1,
  shot: lob(13, 0, { life: 1.1, radius: 0.4, step(s) { s.vy = Math.cos(s.t * 11) * 6; }, level: true, mesh: shape3d((k, g) => { part(g, k.sph(0.17), glow(0xffb84a), 0, -0.14, 0).scale.x = 1.3; part(g, k.box(0.06, 0.55, 0.06), glow(0xffb84a), 0.17, 0.12, 0); part(g, k.box(0.28, 0.1, 0.06), glow(0xffb84a), 0.28, 0.36, 0); }) }),
  onHit(g, h) { if (afflict(h.to, 'charm', 1, 'charmImmune')) { h.to.charmBy = h.from; h.to.attack = h.to.enemy ? h.to.attack : null; say(g, '♪ 홀림 ♪', h.to.x, h.to.y + 2.8); } [659, 784, 988].forEach((f, i) => Sfx.tone('sine', f, f, 0.12, 0.25, i * 0.08)); },
  model(k, g) { const t = part(g, k.cyl(0.055, 0.07, 1.15), toon(0xd99a4a), 0, 0.1, 0.35); t.rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) part(t, k.cyl(0.02, 0.02, 0.16, 6), toon(0x3a2a22), 0, -0.3 + i * 0.16, -0.0).rotation.x = Math.PI / 2; part(t, k.cyl(0.08, 0.08, 0.05), toon(0xffd76a), 0, 0.5, 0); },
});
arm('molotov', '화염병', 'ranged', 0xff7a2a, '깨진 자리가 3초 동안 불바다', '느림', {
  hide: true, dmg: 7, dmgLabel: '7 + 불바다', cool: 1.0, windup: 0.14, pref: 6, kx: 6, ky: 7, stun: 0.2,
  shot: lob(13, 7, { gravity: 30, life: 2.2, radius: 0.38, splash: 1.5, plat: true, spin: 11, mesh: shape3d((k, g) => { part(g, k.cyl(0.13, 0.13, 0.4), toon(0x4f9a5a)); part(g, k.cyl(0.05, 0.08, 0.2), toon(0x4f9a5a), 0, 0.28, 0); part(g, k.sph(0.1), glow(0xffb52e), 0, 0.42, 0); }),
    end(g, s) {
      const p = floorBelow(s.x, s.y + 0.5); if (!p || s.y - p.y > 2.5) return;
      g.addThing({ kind: 'fire', owner: s.from, w: s.w, max: 2, life: 3, x: s.x, y: p.y + 0.05, next: 0.35, mesh: flatZone(0xff6a1a, 1.7, 0.5)(), step(g, foe, dt, th) {
        for (let i = 0; i < 2; i++) if (Math.random() < 0.5) g.fx.particle({ x: th.x + rand(-1.6, 1.6), y: th.y, z: rand(-0.3, 0.6), vy: rand(2, 5), size: rand(0.12, 0.28), life: 0.4, color: Math.random() < 0.5 ? 0xffb52e : 0xff5a14 });
        if ((th.next -= dt) <= 0 && g.hittable(foe) && !foe.bubble && Math.abs(foe.x - th.x) < 1.7 + foe.hw && foe.y - th.y < 0.7 && foe.y - th.y > -0.5) { th.next = 0.5; g.damage(foe, 2, 'burn'); if (foe.burn <= 0) foe.burnTick = 0.5; foe.burn = Math.max(foe.burn, 0.6); }
        return true;
      } });
    } }),
  model(k, g) { part(g, k.cyl(0.16, 0.16, 0.5), toon(0x4f9a5a), 0, 0.2, 0); part(g, k.cyl(0.06, 0.1, 0.24), toon(0x4f9a5a), 0, 0.56, 0); part(g, k.box(0.09, 0.2, 0.09), toon(0xf6f2e4), 0, 0.74, 0); part(g, k.cone(0.11, 0.26), glow(0xffb52e), 0, 0.94, 0); part(g, k.cyl(0.165, 0.165, 0.18), toon(0xf6e0a0), 0, 0.2, 0); },
});
arm('plunger', '뚫어뻥', 'ranged', 0xd8463a, '뽁! 달라붙어서 2.5초 동안 낮게 뛰고 2단 점프 불가', '보통', {
  hide: true, dmg: 9, cool: 0.68, windup: 0.11, anim: 'blowgun', pref: 6.5, kx: 6, ky: 2,
  shot: lob(20, 1, { gravity: 7, life: 0.9, radius: 0.35, mesh: shape3d((k, g) => { part(g, k.cyl(0.04, 0.04, 0.8), toon(0xe0b45a), -0.25, 0, 0).rotation.z = Math.PI / 2; part(g, k.cyl(0.12, 0.27, 0.3), toon(0xd8463a), 0.28, 0, 0).rotation.z = Math.PI / 2; }) }),
  onHit(g, h) { afflict(h.to, 'heavy', 2.5); say(g, '뽁!', h.x, h.y + 1.2); Sfx.tone('sine', 300, 900, 0.07, 0.5); },
  model(k, g) { part(g, k.cyl(0.045, 0.045, 0.95), toon(0xe0b45a), 0, 0.2, 0); part(g, k.cyl(0.27, 0.14, 0.3, 20), toon(0xd8463a), 0, 0.82, 0); part(g, k.cyl(0.14, 0.09, 0.12), toon(0xd8463a), 0, 0.62, 0); },
});

// ── 설치하고 부리는 무기 ──
arm('fart', '독방귀', 'ranged', 0xa9c23a, '뿌웅! 내 자리에 독구름을 남기고 앞으로 튀어나감', '조금 느림', {
  dmg: 2, dmgLabel: '2씩', cool: 0.9, windup: 0.12, pref: 1.6, close: true, kx: 1, ky: 1, stun: 0.05, anim: 'dagger', max: 2,
  use(g, me, f, x, y) {
    say(g, pickOne(['뿌웅~', '뿡!', '뿌우욱']), x - f, y + 1.6); me.vx = f * 15; me.vy = Math.max(me.vy, 5); me.grounded = false; Sfx.tone('sawtooth', 130, 70, 0.4, 0.5); Sfx.tone('square', 95, 60, 0.35, 0.3);
    g.addThing({ kind: 'fart', owner: me, w: me.weapon, max: 2, life: 2.8, x, y: y + 0.9, next: 0.15, mesh: new THREE.Group(), step(g, foe, dt, th) {
      if (Math.random() < 0.5) g.fx.particle({ x: th.x + rand(-1.4, 1.4), y: th.y + rand(-0.8, 1), z: rand(-0.2, 0.6), vx: rand(-0.6, 0.6), vy: rand(0, 1), size: rand(0.25, 0.5), life: 0.7, color: Math.random() < 0.5 ? 0xa9c23a : 0xd6e07a });
      if ((th.next -= dt) <= 0 && g.hittable(foe) && nearBy(th, foe, 1.6)) { th.next = 0.32; thingHit(g, th, foe, 2); }
      return true;
    } });
  },
  model(k, g) { for (const [y, z, r] of [[0.2, 0, 0.28], [0.36, 0.22, 0.2], [0.34, -0.2, 0.2], [0.55, 0.04, 0.17]]) part(g, k.sph(r), toon(0xb9cf4a), 0, y, z); for (const z of [-0.08, 0.1]) part(g, k.sph(0.04), toon(0x14202b), 0.26, 0.27, z); },
});
arm('drone', '드론', 'ranged', 0x55e6ff, '7초 동안 내 위에서 따라다니며 대신 쏴줌. 2대까지', '조금 느림', {
  dmg: 3, dmgLabel: '3씩', cool: 0.9, windup: 0.15, pref: 7, kx: 3, ky: 2, stun: 0.08, any: true, max: 2, slot: 0,
  use(g, me) {
    const side = (me.droneSide = -(me.droneSide || 1)); Sfx.tone('square', 300, 900, 0.25, 0.2);
    g.addThing({ kind: 'drone', owner: me, w: me.weapon, max: 2, life: 7, frail: true, x: me.x, y: me.y + 2.2, next: 0.5, mesh: droneMesh(), step(g, foe, dt, th) {
      const o = th.owner; if (o.dead) return false;
      th.x += (o.x + side * 0.95 - th.x) * dt * 5; th.y += (o.y + 3.2 + Math.sin(th.t * 4 + side) * 0.2 - th.y) * dt * 5;
      const dx = foe.x - th.x, dy = foe.y + foe.ht / 2 - th.y, d = Math.hypot(dx, dy) || 1;
      th.mesh.userData.rotors.forEach(r => { r.rotation.y += dt * 40; }); th.mesh.rotation.set(0, dx < 0 ? Math.PI : 0, -0.15);
      if ((th.next -= dt) <= 0 && g.hittable(foe) && d < 11) { th.next = 0.75; g.shoot({ from: o, w: th.w, kind: 'pellet', c: { gravity: 0, life: 0.9, radius: 0.22, mesh: shape3d((k, q) => { part(q, k.cap(0.07, 0.3), glow(0x55e6ff)).rotation.z = Math.PI / 2; }) }, dmg: 3, x: th.x, y: th.y - 0.1, vx: dx / d * 17, vy: dy / d * 17 }); Sfx.tone('square', 1300, 600, 0.06, 0.16); }
      return true;
    }, end(g, th) { g.fx.burst(th.x, th.y, 12, [0x55e6ff, 0x33414d], 7, { size: 0.12, g: 12 }); } });
  },
  model(k, g) { const m = droneMesh(), t = new THREE.Group(); m.rotation.y = -Math.PI / 2; t.rotation.z = -0.8; t.position.y = 0.3; t.add(m); g.add(t); },
});
arm('turret', '포탑', 'ranged', 0x5fbf6a, '바닥에 설치하면 9초 동안 알아서 쏨. 맞으면 부서짐', '느림', {
  dmg: 5, dmgLabel: '5씩', cool: 1.05, windup: 0.18, pref: 7, kx: 4, ky: 2, stun: 0.1, any: true, max: 2,
  use(g, me, f, x, y) {
    Sfx.clang();
    g.addThing({ kind: 'turret', owner: me, w: me.weapon, max: 2, life: 9, frail: true, x: x + f * 0.9, y: y + 0.9, vy: 0, next: 0.6, mesh: turretMesh(), step(g, foe, dt, th) {
      if (!th.on) { const py = th.y; th.vy -= 34 * dt; th.y += th.vy * dt; const p = STAGE.platforms.find(p => Math.abs(th.x - p.x) < p.w / 2 && py - 0.6 >= p.y - 0.02 && th.y - 0.6 <= p.y); if (p) { th.on = p; th.off = th.x - p.x; g.fx.dust(th.x, p.y, 6); } else return th.y > -14; }
      th.x = th.on.x + th.off; th.y = th.on.y + 0.6;
      const dx = foe.x - th.x, dy = foe.y + foe.ht / 2 - th.y - 0.12, d = Math.hypot(dx, dy) || 1, h = th.mesh.userData.head; h.rotation.set(0, dx < 0 ? Math.PI : 0, Math.atan2(dy, Math.abs(dx)));
      if ((th.next -= dt) <= 0 && g.hittable(foe) && d < 12) { th.next = 0.85; g.shoot({ from: th.owner, w: th.w, kind: 'pellet', c: { gravity: 0, life: 1, radius: 0.25, mesh: shape3d((k, q) => { part(q, k.sph(0.15), glow(0xb6ff7a)); }) }, dmg: 5, x: th.x + dx / d * 0.7, y: th.y + 0.12 + dy / d * 0.7, vx: dx / d * 16, vy: dy / d * 16 }); g.fx.burst(th.x + dx / d * 0.7, th.y + 0.12, 4, [0xffffff, 0xb6ff7a], 4, { size: 0.09 }); Sfx.noise(1600, 0.07, 0.4); }
      return true;
    }, end(g, th) { g.fx.burst(th.x, th.y, 16, [0x5fbf6a, 0x33414d, 0xffb52e], 8, { size: 0.15, g: 14 }); } });
  },
  model(k, g) { const m = turretMesh(); m.rotation.y = -Math.PI / 2; m.position.y = 0.4; m.scale.setScalar(0.85); g.add(m); },
});
arm('pillar', '돌기둥', 'ranged', 0xb59a6a, '상대 발밑에서 0.45초 뒤 돌기둥이 솟아 하늘로 날림', '느림', {
  dmg: 14, cool: 1.1, windup: 0.18, anim: 'staff', pref: 7, kx: 3, ky: 20, stun: 0.3, any: true,
  use(g, me) {
    const foe = g.targetOf(me), p = floorBelow(foe.x, foe.y); if (!p) return;
    const x = foe.x, base = p.y; g.fx.ring(x, base + 0.08, 0xffc46a, 1.2, 0.45, true); g.fx.dust(x, base, 8); Sfx.noise(200, 0.45, 0.6);
    g.addThing({ kind: 'pillar', owner: me, w: me.weapon, max: 2, life: 1.25, x, y: base - 1, mesh: pillarMesh(), step(g, foe, dt, th) {
      const t = th.t - 0.45;
      th.mesh.visible = t > 0;
      if (t <= 0) { if (Math.random() < 0.4) g.fx.dust(x + rand(-0.6, 0.6), base, 1); return true; }
      if (!th.up) { th.up = true; g.fx.burst(x, base + 0.3, 20, [0xb59a6a, 0x7a6240], 11, { g: 24, size: 0.18 }); g.fx.shake = Math.max(g.fx.shake, 0.25); Sfx.boom(); }
      const h = t < 0.12 ? t / 0.12 : t > 0.5 ? Math.max(0, 1 - (t - 0.5) / 0.3) : 1; th.y = base + h * 2.7; th.mesh.scale.y = Math.max(0.05, h);
      if (!th.did && t < 0.3 && g.hittable(foe) && Math.abs(foe.x - x) < 0.75 + foe.hw && foe.y < base + 2.9 && foe.y > base - 0.6) { th.did = true; thingHit(g, th, foe, 14); }
      return true;
    } });
  },
  model(k, g) { part(g, k.cyl(0.05, 0.05, 1.2), toon(0x7a4a2b), 0, 0.25, 0); part(g, k.cyl(0.13, 0.26, 0.5, 6), toon(0xb59a6a), 0, 1.0, 0); part(g, k.cone(0.13, 0.22, 6), toon(0xd6c096), 0, 1.35, 0); for (const z of [-0.22, 0.22]) part(g, k.cone(0.08, 0.3, 6), toon(0x9a8055), 0, 0.95, z); },
});
arm('clock', '시간 시계', 'ranged', 0xffd76a, '2초 전 자리로 돌아가며 폭발. 잃은 체력도 6까지 되찾음', '매우 느림', {
  dmg: 11, cool: 1.5, windup: 0.12, anim: 'staff', pref: 1.4, close: true, kx: 10, ky: 8, stun: 0.24,
  passive(g, me, dt) { me.past = me.past || []; if ((me.pastT = (me.pastT || 0) - dt) <= 0) { me.pastT = 0.1; me.past.push({ x: me.x, y: me.y, hp: me.hp }); if (me.past.length > 20) me.past.shift(); } },
  use(g, me, f, x, y) {
    const old = me.past && me.past[0], foe = g.targetOf(me), spots = [[x, y]];
    if (old && g.state === 'fight') { me.x = old.y < -0.1 ? STAGE.safeX(old.x) : old.x; me.y = Math.max(0.05, old.y); me.vx = 0; me.vy = 0; me.grounded = false; spots.push([me.x, me.y]); const back = Math.min(6, old.hp - me.hp); if (back > 0) g.heal(me, back); me.past = []; }
    for (const [a, b] of spots) { g.fx.ring(a, b + 1.1, 0xffd76a, 2.8, 0.4); g.fx.ring(a, b + 1.1, 0xffffff, 1.7, 0.3); g.fx.burst(a, b + 1.1, 16, [0xffd76a, 0xffffff], 9, { size: 0.13 }); }
    [900, 700, 500].forEach((q, i) => Sfx.tone('triangle', q, q * 0.9, 0.09, 0.35, i * 0.07));
    if (g.hittable(foe) && spots.some(([a, b]) => nearBy({ x: a, y: b + 1.1 }, foe, 2.5))) g.lateHits.push({ from: me, to: foe, w: me.weapon, thing: true, dir: Math.sign(foe.x - me.x) || f, x: foe.x, y: foe.y + 1.1 });
  },
  model(k, g) { const c = new THREE.Group(); c.position.y = 0.45; g.add(c); part(c, k.cyl(0.4, 0.4, 0.14, 26), toon(0xffc94d)).rotation.z = Math.PI / 2; part(c, k.cyl(0.33, 0.33, 0.16, 26), toon(0xffffff)).rotation.z = Math.PI / 2; part(c, k.box(0.19, 0.26, 0.04), toon(0x14202b), 0, 0.1, 0); part(c, k.box(0.19, 0.04, 0.2), toon(0xe8413c), 0, 0, 0.08); part(c, k.cyl(0.05, 0.05, 0.14), toon(0xffc94d), 0, 0.46, 0); part(g, k.cyl(0.05, 0.05, 0.3), toon(0x7a4a2b), 0, -0.05, 0); },
});
arm('roomba', '로봇청소기', 'ranged', 0xe9eef2, '바닥을 왔다 갔다 하며 들이받는 뿔 달린 청소기. 2대까지', '느림', {
  dmg: 8, dmgLabel: '8씩', cool: 1.0, windup: 0.16, pref: 5, kx: 7, ky: 9, stun: 0.18, any: true, max: 2,
  use(g, me, f, x, y) {
    Sfx.tone('sine', 660, 880, 0.12, 0.3); Sfx.tone('sine', 880, 1100, 0.14, 0.3, 0.12);
    g.addThing({ kind: 'roomba', owner: me, w: me.weapon, max: 2, life: 7, frail: true, x: x + f * 0.8, y: y + 0.6, vy: 0, dir: f, next: 0, mesh: roombaMesh(), step(g, foe, dt, th) {
      th.next -= dt;
      const p0 = th.on;
      if (p0) { th.x += th.dir * 6 * dt; if (Math.abs(th.x - p0.x) > p0.w / 2 - 0.4) { th.x = p0.x + Math.sign(th.x - p0.x) * (p0.w / 2 - 0.4); th.dir = Math.sign(p0.x - th.x) || 1; } th.y = p0.y + 0.13; if (Math.random() < 0.2) g.fx.dust(th.x - th.dir * 0.5, p0.y, 1); }
      else { const py = th.y; th.vy -= 34 * dt; th.y += th.vy * dt; const p = STAGE.platforms.find(p => Math.abs(th.x - p.x) < p.w / 2 && py - 0.13 >= p.y - 0.02 && th.y - 0.13 <= p.y); if (p) th.on = p; else return th.y > -14; }
      th.mesh.rotation.y = th.dir < 0 ? Math.PI : 0;
      if (th.next <= 0 && g.hittable(foe) && nearBy(th, foe, 0.55)) { th.next = 0.8; thingHit(g, th, foe, 8, { dir: th.dir }); }
      return true;
    }, end(g, th) { g.fx.burst(th.x, th.y, 14, [0xe9eef2, 0x35e07a, 0x33414d], 7, { size: 0.13, g: 14 }); } });
  },
  model(k, g) { const m = roombaMesh(), t = new THREE.Group(); m.rotation.y = -Math.PI / 2; t.rotation.z = -1.1; t.position.y = 0.4; t.add(m); g.add(t); },
});
arm('raincloud', '먹구름', 'ranged', 0x6b7a88, '상대 머리 위를 따라다니며 번개를 떨어뜨림. 까매지면 피하기', '느림', {
  dmg: 8, dmgLabel: '8씩', cool: 1.15, windup: 0.18, anim: 'staff', pref: 8, kx: 2, ky: 5, stun: 0.16, any: true, max: 1,
  use(g, me) {
    const foe = g.targetOf(me); Sfx.noise(260, 0.6, 0.6);
    g.addThing({ kind: 'cloud', owner: me, w: me.weapon, max: 1, life: 4.4, x: me.x, y: me.y + 3.4, next: 1, mesh: cloudMesh(0x6b7a88)(), step(g, foe, dt, th) {
      const lock = th.next < 0.16;   // 떨어지기 직전엔 멈추고 까매짐
      if (!lock) { const dx = foe.x - th.x; th.x += Math.sign(dx) * Math.min(Math.abs(dx), 8.4 * dt); th.y += (foe.y + foe.ht + 2.1 - th.y) * dt * 4; }
      th.mesh.children.forEach(c => c.material.color.setHex(lock ? 0x2a343d : 0x6b7a88));
      if (Math.random() < 0.4) g.fx.particle({ x: th.x + rand(-0.8, 0.8), y: th.y - 0.4, z: 0.3, vy: -11, size: 0.06, life: 0.3, color: 0x8fdcff });
      if ((th.next -= dt) <= 0) { th.next = 0.85; g.fx.bolt(th.x, th.y - 3.9, 3.8, 0.14); g.fx.ring(th.x, th.y - 3.4, 0xffe14a, 1, 0.25); Sfx.noise(5000, 0.12, 0.5, 'highpass'); if (g.hittable(foe) && Math.abs(foe.x - th.x) < 0.85 + foe.hw && foe.y < th.y) thingHit(g, th, foe, 8); }
      return true;
    } });
  },
  model(k, g) { const m = cloudMesh(0x6b7a88)(); m.rotation.y = -Math.PI / 2; m.scale.setScalar(0.6); m.position.y = 0.5; g.add(m); part(g, k.box(0.05, 0.26, 0.1), glow(0xffe14a), 0, 0.12, 0.05).rotation.x = 0.4; part(g, k.box(0.05, 0.24, 0.1), glow(0xffe14a), 0, -0.06, 0.02).rotation.x = -0.3; },
});

WEAPONS.push(...ARSENAL);
