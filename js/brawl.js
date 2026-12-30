// ───────────────────────────────────────────────────────────
//  보스 난투: 보스끼리 치고받는 1대1. 3판 2선승
//  공격 모양은 rampage.js의 KITS를 같이 쓰고, 여기서는 데미지만 정함
//  a 공격, s 필살기: [한 번 맞을 때 데미지, 최대 몇 번, 다음에 맞기까지 간격(초)]
//  near / far 컴퓨터가 공격, 필살기를 쓰는 거리
// ───────────────────────────────────────────────────────────
const VERSUS = [
  { a: [8, 2, 0.1], s: [24, 1, 0], near: 4.4, far: 5.5 },      // 골렘
  { a: [14, 1, 0], s: [7, 5, 0.03], near: 4, far: 4.5 },        // 왕슬라임
  { a: [1, 8, 0.04], s: [11, 2, 0.4], near: 6, far: 99 },      // 용가리
  { a: [3, 3, 0], s: [10, 1, 0], near: 11, far: 10 },          // 마법사
  { a: [9, 1, 0], s: [19, 1, 0], near: 7.5, far: 7 },          // 문어
  { a: [10, 1, 0], s: [4, 7, 0], near: 15, far: 99 },           // 로봇
  { a: [4, 1, 0], s: [3, 6, 0.05], near: 5, far: 99 },         // 닌자
  { a: [9, 1, 0], s: [17, 1, 0], near: 5.2, far: 99 },         // 막대왕
];
const BRAWL = { hp: 200, flaps: 5, top: 5, react: 0.14, attack: 0.55, dodge: 0.45 };   // 체력, 공중 날갯짓 횟수, 최고 높이 / 컴퓨터 반응 간격, 공격 확률, 필살기 피할 확률

class Brawler extends BossPilot {
  constructor(brawl, i, index) {
    super(brawl.game, index, i ? 6 : -6);
    this.brawl = brawl; this.i = i; this.vs = VERSUS[index]; this.boss.facing = i ? -1 : 1;
    Object.assign(this.boss, { hp: BRAWL.hp, max: BRAWL.hp, kb: 0 });
    this.cd = this.kit.cool * 0.6;   // 시작하자마자 필살기는 못 씀
    this.cpu = i === 1 && brawl.game.solo; this.ai = { t: 0.5, dir: 0, hit: false, sp: false };
    this.stunT = 0;
    // 누구인지 알 수 있게 발밑에 색 고리
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), glow(i ? 0x8b3dff : 0xffcf1f, { transparent: true, opacity: 0.9, depthWrite: false }));
    this.mark.rotation.x = -Math.PI / 2; this.game.scene.add(this.mark);
  }
  dispose() { super.dispose(); this.game.scene.remove(this.mark); this.mark.geometry.dispose(); this.mark.material.dispose(); }

  input(k) {
    if (this.stunT > 0) return false;
    if (this.cpu) return k === 'attack' ? this.ai.hit : k === 'down' ? this.ai.sp : k === 'left' ? this.ai.dir < 0 : this.ai.dir > 0;
    const keys = this.game.keys(this.i);
    return !!keys && keys[k].some(c => this.game.down.has(c));
  }
  begin(special) { const [dmg, left, gap] = special ? this.vs.s : this.vs.a; this.cast = { dmg, left, gap, next: 0, special }; if (special) this.fx.ring(this.boss.x, this.boss.y + this.boss.ht / 2, 0xffd95e, this.boss.ht * 0.9, 0.35); }

  smash(x, y, w, h) {
    const foe = this.foe, f = foe.boss, c = this.cast;
    if (!c || c.left <= 0 || this.t < c.next || f.dead || f.invuln > 0 || this.game.state !== 'fight') return 0;
    if (Math.abs(f.x - x) > w / 2 + f.hw * 0.8 || f.y > y + h || f.y + f.ht < y) return 0;
    c.left--; c.next = this.t + c.gap;
    foe.hurt(c.dmg, Math.sign(f.x - this.boss.x) || this.boss.facing, c);
    return 1;
  }
  hurt(dmg, dir, c) {
    const b = this.boss, big = dmg >= 10;
    this.game.damage(b, dmg, big ? 'big' : '');
    b.flash = 0.09; b.kb = dir * (dmg <= 1 ? 2 : big ? 17 : 5 + dmg * 0.6);
    this.fx.burst(b.x - dir * b.hw * 0.7, b.y + b.ht * 0.5, big ? 30 : dmg <= 1 ? 3 : 12, [0xffffff, 0xffd95e], big ? 15 : 9, { size: big ? 0.2 : 0.14 });
    if (dmg > 1) { this.fx.ring(b.x - dir * b.hw * 0.5, b.y + b.ht * 0.5, 0xffffff, big ? 3 : 1.6, 0.25); this.game.freeze = Math.max(this.game.freeze, big ? 0.09 : 0.03); }
    this.fx.shake = Math.max(this.fx.shake, big ? 0.7 : 0.15); Sfx.hit(big ? 'hammer' : 'sword');
    if (big && !b.free) this.interrupt(0.4);   // 큰 필살기에 맞으면 하던 동작이 끊김
  }
  interrupt(t) {
    const b = this.boss;
    this.stunT = t; this.pull = 0; b.lock = false; b.dash = 0; b.free = false;
    for (const k in b.to) b.to[k] = 0;
    b.wait = 0; b.brain = this.brain(b);
  }

  // 컴퓨터
  think(dt) {
    const a = this.ai, b = this.boss, f = this.foe.boss;
    if ((a.t -= dt) > 0) return;
    a.t = BRAWL.react * rand(0.7, 1.5); a.hit = a.sp = false;
    const dx = f.x - b.x, d = Math.max(0, Math.abs(dx) - f.hw), to = Math.sign(dx) || 1, level = f.y < b.y + b.ht && f.y + f.ht > b.y;
    if (f.lock && this.foe.cast && this.foe.cast.special && Math.random() < BRAWL.dodge) { a.dir = Math.abs(b.x) > 8.5 ? -Math.sign(b.x) : -to; this.jump = 0.13; a.t = 0.3; return; }
    const want = this.vs.near * 0.75;
    a.dir = d > want ? to : d < want * 0.35 && want > 5 && Math.abs(b.x) < 8.5 ? -to : 0;
    if (b.facing !== to && d < this.vs.near) a.dir = to;
    if (f.y > b.y + b.ht * 0.7 && Math.random() < 0.35 || Math.random() < 0.05) this.jump = 0.13;
    if (this.kit.flaps > 5 && !b.grounded && b.y < f.y + 0.5 && Math.random() < 0.3) this.jump = 0.13;
    if (this.cd <= 0 && d < this.vs.far && Math.random() < 0.3) a.sp = true;
    else if (d < this.vs.near && level && b.facing === to && Math.random() < BRAWL.attack) a.hit = true;
  }

  step(dt) {
    const b = this.boss, f = this.foe.boss, play = this.game.state === 'fight';
    this.t += dt; this.stunT = Math.max(0, this.stunT - dt);
    if (b.dead) { b.step(dt); return; }
    if (!play) { b.vx = 0; if (b.y > 0) b.y = Math.max(0, b.y - 9 * dt); return; }
    if (this.cpu) this.think(dt);
    this.move(dt, (this.input('right') ? 1 : 0) - (this.input('left') ? 1 : 0), Math.min(this.kit.flaps, BRAWL.flaps), BRAWL.top);
    b.kb *= Math.exp(-6 * dt); if (!b.free) b.x = clamp(b.x + b.kb * dt, -10.6, 10.6);
    if (this.pull > 0 && !f.free) f.x += Math.sign(b.x + b.facing * 1.6 - f.x) * 6.5 * dt;
  }
  tick(dt) {
    const b = this.boss;
    b.animate(dt, this.t);
    this.mark.position.set(b.x, 0.03, -0.4); this.mark.scale.setScalar(b.hw + 0.7); this.mark.visible = !b.dead;
    if (b.dead && b.deadT < 1.5 && (this.boom = (this.boom || 0) - dt) <= 0) { this.boom = 0.14; this.fx.explosion(b.x + rand(-b.hw, b.hw), b.y + rand(0, b.ht), rand(0.8, 1.7)); }
  }
}

class Brawl {
  constructor(game, picks) {
    this.game = game;
    this.sides = picks.map((p, i) => new Brawler(this, i, p));
    this.sides.forEach((s, i) => { s.foe = this.sides[1 - i]; s.minions = [s.foe.boss]; });
    STAGE.setSky(['#2b1650', '#8f3f5f', '#ffc98a']);
    this.mirror();
  }
  dispose() { this.sides.forEach(s => s.dispose()); STAGE.setSky(); }
  // 체력바와 이름표는 원래 캐릭터 것을 그대로 쓰므로 값만 옮겨줌
  mirror() { this.sides.forEach((s, i) => { const f = this.game.fighters[i], b = s.boss; f.x = b.x; f.y = b.y + b.ht * b.size - 2.1; f.hp = b.hp; f.flash = b.flash; f.root.visible = false; }); }

  step(dt) {
    const [p, q] = this.sides, a = p.boss, b = q.boss;
    p.step(dt); q.step(dt);
    for (const s of this.sides) s.shots = s.shots.filter(o => { const keep = s.cast, ok = s.stepShot(o, dt); s.cast = keep; return ok; });
    // 몸이 겹치면 살짝 밀어냄
    const dx = b.x - a.x, o = (a.hw + b.hw) * 0.75 - Math.abs(dx);
    if (o > 0 && !a.free && !b.free && Math.abs(a.y - b.y) < 2) { const m = (Math.sign(dx) || 1) * Math.min(o / 2, 5 * dt); a.x -= m; b.x += m; }
    this.mirror();
    if (this.game.state === 'fight' && (a.hp <= 0 || b.hp <= 0)) this.finish(a, b);
  }
  finish(a, b) {
    const g = this.game;
    for (const e of [a, b]) if (e.hp <= 0) { e.dead = true; e.free = false; e.hidden = false; this.game.fx.burst(e.x, e.y + e.ht / 2, 60, [0xffffff, e.def.color], 18, { size: 0.26, life: 0.8 }); }
    this.sides.forEach(s => { s.pull = 0; s.shots.forEach(o => s.drop(o)); s.shots = []; });
    g.winner = a.hp <= 0 && b.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0;
    if (g.winner >= 0) g.wins[g.winner]++;
    g.freeze = 0.18; g.fx.shake = 1; Sfx.ko();
    g.setState('ko'); g.banner('K.O.', 'ko');
  }
  tick(dt) { this.sides.forEach(s => s.tick(dt)); this.mirror(); }
}
