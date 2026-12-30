// ───────────────────────────────────────────────────────────
//  보스 레이드 진행: 위험 구역, 보스 탄환, 살리기, 스테이지
//  보스 한 마리 한 마리의 패턴은 bosses.js에 있음
// ───────────────────────────────────────────────────────────
const RAID = {
  dmgPerStage: 0.05,   // 스테이지마다 보스 데미지가 늘어나는 비율
  reviveTime: 2.2,     // 쓰러진 동료 옆에 서 있어야 하는 시간(초)
  reviveHp: 40,        // 살아났을 때 체력
  hurtInvuln: 0.8,     // 보스에게 맞은 뒤 무적 시간(초)
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickOne = a => a[Math.floor(Math.random() * a.length)];

// 외곽선이 있는 덩어리
function solid(parent, geo, mat, x = 0, y = 0, z = 0, line = 0.05) {
  const m = part(parent, geo, mat, x, y, z);
  if (line) {
    geo.computeBoundingBox();
    const s = geo.boundingBox.getSize(new THREE.Vector3()), o = new THREE.Mesh(geo, INK);
    o.scale.set(1 + line * 2 / (s.x || 1), 1 + line * 2 / (s.y || 1), 1 + line * 2 / (s.z || 1));
    m.add(o);
  }
  return m;
}

// ── 보스와 졸병 ──
class Enemy {
  constructor(raid, def, x = 0, y = 0) {
    Object.assign(this, {
      raid, game: raid.game, def, enemy: true, light: !!def.light, x, y, vx: 0, vy: 0, hw: def.hw, ht: def.ht, hp: def.hp, max: def.hp,
      fly: !!def.fly, facing: -1, grounded: !def.fly, dead: false, deadT: 0, invuln: 0, flash: 0, t: 0, wait: def.light ? 0.6 : 0.3, speed: 1,
      weak: 0, immune: false, touch: null, push: 0, size: 1, hidden: false, weapon: {}, attack: null, stun: 0, color: new THREE.Color(def.color),
      burn: 0, burnTick: 0, slow: 0, bleed: 0, bleedTick: 1, vuln: 0, float: 0, bound: 0, boundImmune: 0, confuse: 0, poison: 0, poisonTick: 0, poisonN: 0,
      shock: 0, shockImmune: 0, small: 0, slip: 0, ice: 0, frostN: 0, frostT: 0, mined: 0, v: {}, to: {}, rate: 10, blockT: 0,
    });
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    this.J = {};
    def.build(this, this.body);
    this.mats = new Set();
    this.root.traverse(o => { if (o.isMesh && o.material !== INK) { this.mats.add(o.material); o.material.userData.base = o.material.emissive ? o.material.emissive.getHex() : 0; } });
    raid.game.scene.add(this.root);
    this.brain = def.brain(this, raid);
  }
  dispose() {
    this.game.scene.remove(this.root);
    this.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== INK) o.material.dispose(); } });
  }

  guards() { return false; }
  get rage() { return this.hp / this.max; }
  pose(o, rate = 10) { Object.assign(this.to, o); this.rate = rate; }
  near() { return this.raid.alive().sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0] || this.game.fighters[0]; }
  any() { return pickOne(this.raid.alive()) || this.game.fighters[0]; }
  face(x) { this.facing = Math.sign(x - this.x) || this.facing; }
  zone(o) { return this.raid.zone({ ...o, warn: (o.warn ?? 0.7) / this.speed }); }

  // 맞았을 때. 실제로 들어갈 데미지를 돌려줌 (0이면 막힘)
  takeHit(h, dmg) {
    if (this.def.onHit) dmg = this.def.onHit(this, h, dmg);
    if (this.immune || dmg <= 0) {
      if (this.blockT <= 0) { this.blockT = 0.35; this.game.fx.number('막힘', this.x, this.y + this.ht + 0.4, 'block', this.game.camera); Sfx.clang(); }
      this.game.fx.burst(h.x, h.y, 6, [0xffffff, 0xaebfcc], 7, { size: 0.09 });
      return 0;
    }
    return roundDmg(dmg * (this.weak > 0 ? 1.5 : 1), h.w);
  }

  *walkTo(x, speed, max = 2) {
    let t = 0;
    while (Math.abs(x - this.x) > 0.3 && t < max) { this.vx = Math.sign(x - this.x) * speed; this.face(x); t += 0.04; yield 0.04; }
    this.vx = 0;
  }
  *flyTo(x, y, time) {
    this.vx = (x - this.x) / time; this.vy = (y - this.y) / time;
    yield time * this.speed;
    this.vx = this.vy = 0; this.x = x; this.y = y;
  }

  step(dt) {
    const g = this.game;
    this.t += dt;
    for (const k of ['invuln', 'flash', 'slow', 'bleed', 'vuln', 'bound', 'boundImmune', 'confuse', 'shock', 'shockImmune', 'small', 'slip', 'float', 'ice', 'frostT', 'mined', 'weak', 'push', 'blockT']) this[k] = Math.max(0, this[k] - dt);
    if (this.frostT <= 0) this.frostN = 0;
    if (this.dead) { this.deadT += dt; return; }
    const cx = () => this.x + rand(-this.hw, this.hw), cy = () => this.y + rand(0, this.ht);
    if (this.burn > 0) {
      this.burn -= dt; this.burnTick -= dt;
      if (Math.random() < 0.6) g.fx.particle({ x: cx(), y: cy(), z: this.hw, vy: rand(1, 4), size: rand(0.12, 0.24), life: 0.4, color: Math.random() < 0.5 ? 0xffb52e : 0xff5a14 });
      if (this.burnTick <= 0) { this.burnTick += EFFECTS.burn.tick; g.damage(this, EFFECTS.burn.dmg, 'burn'); }
    }
    if (this.poison > 0) {
      this.poison -= dt; this.poisonTick -= dt;
      if (this.poisonTick <= 0) { this.poisonTick += EFFECTS.poison.tick; g.damage(this, this.poisonN, 'poison'); }
      if (this.poison <= 0) this.poisonN = 0;
    }
    if (this.bleed > 0 && (this.bleedTick -= dt) <= 0) { this.bleedTick = 0.7; g.damage(this, 1, 'bleed'); }
    if (this.weak > 0 && Math.random() < 0.3) { const a = this.t * 6; g.fx.particle({ x: this.x + Math.cos(a) * this.hw, y: this.y + this.ht + 0.3, z: Math.sin(a) * this.hw, size: 0.16, life: 0.35, color: 0xffe14a }); }

    const pace = !this.fly && !this.grounded ? 1 : this.shock > 0 ? 0 : (this.slow > 0 ? 0.75 : 1) * (this.bound > 0 ? 0.5 : 1);
    this.wait -= dt * pace * this.speed;
    let guard = 0;
    while (this.wait <= 0 && !this.dead && guard++ < 50) {
      const r = this.brain.next();
      this.wait += r.done ? 1 : Math.max(0.01, r.value || 0.05);
    }
    this.x += this.vx * dt * (this.push > 0 ? 1 : pace);
    if (this.fly) this.y += this.vy * dt * pace;
    else {
      this.vy -= 42 * dt; this.y += this.vy * dt; this.grounded = false;
      if (this.y <= 0) { this.y = 0; this.vy = Math.max(0, this.vy); this.grounded = true; }
    }
    if (!this.free) this.x = clamp(this.x, -STAGE.half + this.hw * 0.6, STAGE.half - this.hw * 0.6);
    if (this.touch) for (const f of this.raid.alive())
      if (Math.abs(f.x - this.x) < this.hw + 0.25 && f.y < this.y + this.ht && f.y + f.ht > this.y) this.raid.hurt(f, { kx: 10, ky: 9, dir: Math.sign(f.x - this.x) || 1, ...this.touch });
  }

  animate(dt, time) {
    const k = 1 - Math.exp(-this.rate * dt);
    for (const n in this.to) this.v[n] = (this.v[n] ?? 0) + (this.to[n] - (this.v[n] ?? 0)) * k;
    const yaw = this.facing > 0 ? -0.5 : Math.PI + 0.5;
    this.root.rotation.y += (yaw - this.root.rotation.y) * (1 - Math.exp(-14 * dt));
    this.root.position.set(this.x, this.y, this.light ? 0 : -this.hw - 0.4);   // 큰 보스는 뒤쪽에 서서 캐릭터를 안 가림
    this.root.scale.setScalar(this.size * (this.small > 0 ? 0.85 : 1));
    this.root.visible = !this.hidden;
    this.def.animate(this, this.v, time, dt);
    const hex = this.flash > 0 ? 0x999999 : this.ice > 0 ? 0x3f8fb0 : this.weak > 0 ? 0x5a4a00 : null;
    for (const m of this.mats) if (m.emissive) m.emissive.setHex(hex ?? m.userData.base);
    if (this.dead) {
      this.body.rotation.z += (this.light ? 6 : 0.25) * dt;
      this.root.scale.multiplyScalar(Math.max(0.01, 1 - (this.deadT / (this.light ? 0.35 : 1.6)) ** 3));
      this.root.visible = this.deadT < (this.light ? 0.35 : 1.6);
    }
  }
}

class Raid {
  constructor(game, stage) {
    this.game = game; this.stage = stage;
    this.hazards = []; this.enemies = []; this.pull = null; this.ink = 0; this.safe = null; this.t = 0; this.lag = 1;
    const def = BOSSES[stage];
    this.boss = new Enemy(this, def, def.x ?? 5, def.fly ? 3 : 0);
    this.enemies.push(this.boss);
    STAGE.setSky(def.sky);
    $('bossname').textContent = def.name; $('stagename').textContent = `스테이지 ${stage + 1}`;
    $('bosshp').style.background = '#' + this.boss.color.getHexString();
  }
  dispose() {
    this.hazards.forEach(h => this.game.scene.remove(h.mesh));
    this.enemies.forEach(e => e.dispose());
    this.hazards = []; this.enemies = [];
    document.body.classList.remove('ink');
    STAGE.setSky();
  }
  alive() { return this.game.fighters.filter(f => !f.dead); }
  spawn(def, x, y) { const e = new Enemy(this, def, x, y); this.enemies.push(e); this.game.fx.smoke(x, y); return e; }
  minions() { return this.enemies.filter(e => e !== this.boss && !e.dead); }

  // 보스의 공격이 플레이어에게 맞음
  hurt(f, o) {
    const g = this.game;
    if (!g.hittable(f)) return false;
    if (f.parry) {   // 베리어 타이밍 성공: 보스 공격도 받아침
      const b = this.boss;
      f.invuln = 0.35;
      g.fx.number('카운터!', f.x, f.y + f.ht + 0.7, 'block', g.camera); g.fx.ring(f.x, f.y + 1.05, 0xffffff, 2.2, 0.3); Sfx.clang(); Sfx.homer();
      if (!b.dead && !b.immune) { g.damage(b, 15, 'big'); b.flash = 0.12; }
      return false;
    }
    let dmg = o.dmg * (this.boss.def.power || 1) * (1 + this.stage * RAID.dmgPerStage) * (this.boss.small > 0 ? 0.8 : 1) * (f.vuln > 0 ? EFFECTS.vuln.rate : 1);
    const dir = o.dir || 1, blocked = f.guards(f.x - dir);
    if (blocked) dmg *= EFFECTS.guard.rate;
    g.damage(f, Math.max(1, Math.round(dmg)), dmg >= 18 ? 'big' : 'hurt');
    f.invuln = RAID.hurtInvuln; f.flash = 0.1;
    if (blocked) { g.fx.ring(f.x, f.y + 1.1, 0x9ff0e6, 1.4); Sfx.clang(); return true; }
    f.vx = dir * (o.kx ?? 7); f.vy = o.ky ?? 7; f.grounded = false;
    if (!(f.attack && f.weapon.armor)) { f.stun = o.stun ?? 0.22; f.attack = null; }
    for (const k in o.effect || {}) f[k] = Math.max(f[k], o.effect[k]);
    if (o.effect && o.effect.burn) f.burnTick = EFFECTS.burn.tick;
    if (o.effect && o.effect.poison) { f.poisonN = Math.min(3, f.poisonN + 1); f.poisonTick = 1; }
    g.fx.burst(f.x, f.y + 1.1, 14, [0xffffff, o.color || 0xff3b30], 9, { size: 0.13 });
    g.fx.shake = Math.max(g.fx.shake, 0.25);
    Sfx.hit('sword');
    return true;
  }

  // 위험 구역: 빨갛게 예고한 뒤 터짐. x는 가운데, y는 아래쪽
  zone(o) {
    const z = { kind: 'zone', t: 0, on: 0.22, dmg: 10, color: 0xff3b30, fired: false, ...o };
    z.mesh = new THREE.Group();
    const mk = op => { const m = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.h), glow(z.good ? 0x4dff88 : 0xff2a20, { transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide })); z.mesh.add(m); return m; };
    z.back = mk(0.16); z.fill = mk(0.26);
    z.mesh.position.set(z.x, z.y + z.h / 2, 1.42);
    this.game.scene.add(z.mesh);
    this.hazards.push(z);
    return z;
  }

  // 보스 탄환
  ball(o) {
    const b = { kind: 'ball', t: 0, g: 0, r: 0.4, dmg: 8, life: 5, color: 0xff7a2a, spin: 0, trail: true, ...o };
    b.mesh = bossShot(b);
    b.mesh.position.set(b.x, b.y, 0.2);
    this.game.scene.add(b.mesh);
    this.hazards.push(b);
    return b;
  }
  // (x,y)에서 (tx,ty)로 T초 뒤 떨어지는 포물선
  lob(x, y, tx, ty, T, o) { const g = o.g || 26; return this.ball({ ...o, g, x, y, vx: (tx - x) / T, vy: (ty - y + 0.5 * g * T * T) / T }); }
  // 바닥을 따라가는 충격파. 점프로 피함
  wave(x, dir, speed, o = {}) { return this.ball({ x, y: 0.5, vx: dir * speed, vy: 0, r: 0.5, shape: 'wave', hug: true, pierce: true, trail: false, life: 4, ...o }); }

  stepHazards(dt) {
    const g = this.game;
    this.hazards = this.hazards.filter(h => {
      h.t += dt;
      let live = true;
      if (h.kind === 'zone') {
        if (h.follow && h.t < h.warn * 0.75) { h.x = h.follow.x; h.mesh.position.x = h.x; }
        if (h.t < h.warn) {
          const k = h.t / h.warn;
          h.fill.scale.set(h.w >= h.h ? k : 1, h.w >= h.h ? 1 : k, 1);
          h.back.material.opacity = 0.14 + 0.1 * Math.sin(h.t * 22);
        } else {
          if (!h.fired) { h.fired = true; if (h.fx) h.fx(h); }
          const k = (h.t - h.warn) / h.on;
          h.back.visible = false;
          h.fill.scale.set(1, 1, 1);
          h.fill.material.color.setHex(h.good ? 0x4dff88 : h.color);
          h.fill.material.opacity = h.linger ? 0.3 : 0.55 * Math.max(0, 1 - k);
          if (h.each) h.each(h);
          if (!h.good) for (const f of this.alive())
            if (Math.abs(f.x - h.x) < h.w / 2 + 0.2 && f.y < h.y + h.h && f.y + f.ht > h.y && !(h.except && h.except(f)))
              this.hurt(f, { ...h, dir: h.dir || Math.sign(f.x - (h.from ?? h.x)) || 1 });
          live = k < 1;
        }
      } else {
        if (h.homing) {
          const t = this.alive().sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
          if (t && h.t < (h.homeTime || 3)) {
            const a = Math.atan2(h.vy, h.vx), sp = Math.hypot(h.vx, h.vy);
            let d = Math.atan2(t.y + 1.1 - h.y, t.x - h.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d));
            const n = a + clamp(d, -h.homing * dt, h.homing * dt);
            h.vx = Math.cos(n) * sp; h.vy = Math.sin(n) * sp;
          }
        }
        h.vy -= h.g * dt; h.x += h.vx * dt; h.y += h.vy * dt;
        h.mesh.position.set(h.x, h.y, 0.2);
        if (h.spin) h.mesh.rotation.z += h.spin * dt; else if (!h.hug) h.mesh.rotation.z = Math.atan2(h.vy, h.vx);
        if (h.trail && Math.random() < 0.5) g.fx.particle({ x: h.x, y: h.y, vx: rand(-1, 1), vy: rand(-1, 1), size: h.r * 0.35, life: 0.35, color: h.color });
        if (h.hug && Math.random() < 0.5) g.fx.dust(h.x, 0, 1);
        for (const f of this.alive()) {
          if (!live || Math.abs(f.x - h.x) > h.r + 0.3 || f.y > h.y + h.r || f.y + f.ht < h.y - h.r || !g.hittable(f)) continue;
          if (f.bubble || f.guards(h.x) && !h.hug) {   // 튕김 방패, 베리어: 보스에게 되돌려줌
            g.fx.ring(h.x, h.y, 0x9ff0e6, 1.4); Sfx.clang();
            if (!this.boss.dead && !this.boss.immune) { g.damage(this.boss, 8); this.boss.flash = 0.09; }
            live = false;
          } else { this.hurt(f, { ...h, dir: Math.sign(h.vx) || 1 }); if (!h.pierce) { live = false; if (h.end) h.end(h); } }
        }
        if (live && h.y < h.r && h.vy < 0 && Math.abs(h.x) < STAGE.half && !h.hug) {
          if (h.bounce > 0) { h.bounce--; h.y = h.r; h.vy = Math.abs(h.vy) * 0.8; g.fx.dust(h.x, 0, 4); }
          else { live = false; if (h.end) h.end(h); g.fx.burst(h.x, 0.2, 8, [h.color, 0xffffff], 6, { size: 0.12 }); }
        }
        if (h.hug && Math.abs(h.x) > STAGE.half) live = false;
        if (h.t > h.life || h.y < -14 || Math.abs(h.x) > 26) live = false;
      }
      if (!live) { g.scene.remove(h.mesh); h.mesh.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== INK) o.material.dispose(); } }); }
      return live;
    });
  }

  step(dt) {
    const g = this.game;
    this.t += dt;
    if (g.state === 'fight') this.enemies.forEach(e => e.step(dt));
    else this.enemies.forEach(e => { if (e.dead) e.step(dt); });
    if (g.state !== 'fight') { this.stepHazards(dt); return; }
    this.stepHazards(dt);
    this.ink = Math.max(0, this.ink - dt);
    if (this.pull) {   // 빨아들이기
      this.pull.t -= dt;
      for (const f of this.alive()) f.vx += Math.sign(this.pull.x - f.x) * this.pull.force * dt;
      for (let i = 0; i < 2; i++) { const a = rand(0, 6.28), d = rand(3, 9); g.fx.particle({ x: this.pull.x + Math.cos(a) * d, y: this.pull.y + Math.sin(a) * d * 0.5, vx: -Math.cos(a) * d * 2.4, vy: -Math.sin(a) * d * 1.2, size: 0.13, life: 0.4, color: this.pull.color }); }
      if (this.pull.t <= 0) this.pull = null;
    }

    // 졸병 정리
    for (const e of this.enemies) if (e.hp <= 0 && !e.dead) {
      e.dead = true; e.touch = null; e.immune = false;
      g.fx.burst(e.x, e.y + e.ht / 2, e.light ? 20 : 60, [0xffffff, e.def.color], e.light ? 9 : 18, { size: e.light ? 0.16 : 0.26, life: 0.8 });
      if (e.def.onDie) e.def.onDie(e, this);
    }
    this.enemies = this.enemies.filter(e => { if (e.light && e.dead && e.deadT > 0.4) { e.dispose(); return false; } return true; });

    // 쓰러짐과 살리기
    for (const f of g.fighters) {
      if (f.hp <= 0 && !f.dead) {
        f.dead = true; f.attack = null; f.revive = 0; f.vy = 9; f.grounded = false;
        for (const k of ['burn', 'shock', 'slow', 'poison', 'confuse', 'bleed', 'vuln', 'float', 'bound', 'haste', 'small', 'slip', 'ice', 'power']) f[k] = 0;
        g.fx.burst(f.x, f.y + 1, 34, [0xffffff, f.color.getHex()], 13, { size: 0.16, life: 0.9 });
        Sfx.ko();
      } else if (f.dead) {
        const ally = g.fighters[1 - f.index];
        if (!ally.dead && Math.abs(ally.x - f.x) < 1.5 && Math.abs(ally.y - f.y) < 1.2) {
          f.revive += dt;
          if (Math.random() < 0.3) g.fx.particle({ x: f.x + rand(-0.7, 0.7), y: f.y + rand(0, 0.5), z: 0.4, vy: 3, size: 0.1, life: 0.5, color: 0x7dff9a });
          if (f.revive >= RAID.reviveTime) {
            f.dead = false; f.hp = RAID.reviveHp; f.invuln = 2; f.stun = 0; f.revive = 0; f.vy = 8;
            g.fx.ring(f.x, f.y + 1, 0x7dff9a, 2.6, 0.5); Sfx.heal();
          }
        } else f.revive = Math.max(0, f.revive - dt * 0.5);
      }
    }

    if (this.boss.dead) this.finish(true);
    else if (g.fighters.every(f => f.dead)) this.finish(false);
  }

  finish(win) {
    const g = this.game;
    this.won = win;
    this.hazards.forEach(h => { h.t = 1e9; h.fired = true; h.each = null; });
    this.pull = null; this.ink = 0;
    for (const e of this.minions()) if (win) { e.hp = 0; e.dead = true; }
    if (win) { g.freeze = 0.2; g.fx.shake = 1; this.boom = 0; Sfx.ko(); }
    g.setState('ko');
    g.banner(win ? '처치!' : '전멸...', win ? 'go2' : 'ko');
  }

  // 쓰러진 보스가 펑펑 터지는 연출
  tick(dt) {
    this.enemies.forEach(e => e.animate(dt, this.t));
    document.body.classList.toggle('ink', this.ink > 0);
    const b = this.boss;
    if (b.dead && b.deadT < 1.5 && (this.boom -= dt) <= 0) {
      this.boom = 0.14;
      this.game.fx.explosion(b.x + rand(-b.hw, b.hw), b.y + rand(0, b.ht), rand(0.8, 1.7));
    }
    const r = b.hp / b.max;
    this.lag = r < this.lag ? Math.max(r, this.lag - dt * 0.35) : r;
    $('bosshp').style.transform = `scaleX(${r})`; $('bosslag').style.transform = `scaleX(${this.lag})`;
    $('bossst').textContent = [b.immune && '무적', b.weak > 0 && '약점 노출!', b.burn > 0 && '화상', b.poison > 0 && '독', b.bleed > 0 && '출혈', b.slow > 0 && '둔화', b.shock > 0 && (b.ice > 0 ? '빙결' : '기절'), b.vuln > 0 && '약화'].filter(Boolean).join(' ');
  }
}

// 보스 탄환 모양
function bossShot(b) {
  const g = new THREE.Group(), r = b.r, c = b.color;
  if (b.shape === 'rock') solid(g, new THREE.DodecahedronGeometry(r, 0), toon(c));
  else if (b.shape === 'wave') for (const [dx, h] of [[0, 1.1], [-0.4, 0.75], [-0.75, 0.45]]) solid(g, new THREE.ConeGeometry(0.28, h * (b.tall || 1), 5), toon(c), dx * Math.sign(b.vx), h * (b.tall || 1) / 2 - 0.5, 0, 0.03);
  else if (b.shape === 'shuriken') for (const a of [0, Math.PI / 4]) solid(g, new THREE.BoxGeometry(r * 2.6, r * 0.6, 0.08), toon(c), 0, 0, 0, 0.03).rotation.z = a * 2;
  else if (b.shape === 'missile') { g.add(shotMesh('missile', c)); g.scale.setScalar(1.3); }
  else if (b.shape === 'skull') {
    solid(g, new THREE.SphereGeometry(r, 14, 10), toon(0xf1ecd8));
    for (const z of [-r * 0.4, r * 0.4]) part(g, new THREE.SphereGeometry(r * 0.26, 8, 6), glow(c), r * 0.75, r * 0.1, z);
    part(g, new THREE.BoxGeometry(r * 0.8, r * 0.4, r * 0.9), toon(0xf1ecd8), r * 0.3, -r * 0.85, 0);
  } else if (b.shape === 'sword') {
    part(g, new THREE.BoxGeometry(1.9, 0.26, 0.09), glow(c), 0.3); part(g, new THREE.BoxGeometry(0.14, 0.8, 0.16), toon(0xffc94d), -0.65);
    part(g, new THREE.BoxGeometry(0.5, 0.12, 0.12), toon(0x4a3520), -0.95);
  } else if (b.shape === 'drop') solid(g, new THREE.SphereGeometry(r, 12, 9), toon(c, { transparent: true, opacity: 0.85 }), 0, 0, 0, 0.04);
  else { part(g, new THREE.IcosahedronGeometry(r, 1), glow(c)); part(g, new THREE.IcosahedronGeometry(r * 0.55, 1), glow(0xffffff), 0, 0, r * 0.6); }
  return g;
}
