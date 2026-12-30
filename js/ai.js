// ── 컴퓨터 상대 (1인용) ──
// 난이도는 여기 숫자로 조절
const AI = {
  react: 0.12,     // 판단 간격(초). 작을수록 반응이 빠름
  attack: 0.75,    // 사거리 안일 때 판단마다 공격할 확률
  shoot: 0.6,      // 원거리 무기로 쏠 확률
  dodge: 0.4,      // 날아오는 공격을 피할 확률
  map: 0.75,       // 맵 기믹(고드름, 용암, 장애물)을 피할 확률
  raidDodge: 0.8,  // 레이드에서 동료 컴퓨터가 보스 공격을 피할 확률
};

class Bot {
  constructor() { this.reset(); }
  reset() { this.t = 0.4; this.dir = 0; this.retreat = 0; this.judged = new WeakSet(); }

  // 무기별로 유지하려는 거리
  range(w) {
    if (w.dash) return 3.6;
    if (w.pref) return w.pref;
    if (w.multi) return w.reach * 0.92;
    if (w.type === 'mid') return w.reach * 0.88;
    if (w.reach) return (w.id === 'baguette' ? 1.6 : w.reach) * 0.85;
    return { bomb: 6, boomerang: 5, blowgun: 5.5, shotgun: 2.8, mine: 4 }[w.id] || 7.5;
  }

  step(dt, me, foe, game) {
    this.retreat -= dt;
    this.t -= dt;
    if (this.t <= 0) { this.t = AI.react * rand(0.7, 1.4); this.think(me, foe, game); if (game.kind === 'throne') this.throneThink(me, foe); }
    me.input.left = this.dir < 0;
    me.input.right = this.dir > 0;
    me.input.down = false;
  }

  // ── 왕좌 뺏기: 왕좌로 올라가고, 올라가면 안 내려오기 ──
  throneThink(me, foe) {
    if (Math.abs(me.x) > STAGE.half) return;
    me.drop = 0;
    if (me.y > THRONE.y - 0.3) {
      if (Math.abs(me.x) > 2 && this.dir === Math.sign(me.x)) this.dir = 0;
      if (Math.abs(me.x) > 2.5) this.dir = -Math.sign(me.x);
      return;
    }
    // 바로 옆에 상대가 있으면 가끔 싸우고, 아니면 올라가기
    if (!foe.dead && Math.abs(foe.x - me.x) < 2.5 && Math.abs(foe.y - me.y) < 2 && Math.random() < 0.6) return;
    if (me.y > 2.8) this.goTo(me, 0, THRONE.y);
    else this.goTo(me, (Math.sign(me.x) || 1) * 5, 3.2);
  }

  // ── 레이드 동료: 위험 구역 피하기, 쓰러진 동료 살리기 ──
  goTo(me, x, y) {
    this.dir = Math.abs(x - me.x) > 0.35 ? Math.sign(x - me.x) : 0;
    if (y > me.y + 0.6 && Math.abs(x - me.x) < 4.5 && (me.grounded || me.vy < 3)) me.jumpBuf = 0.13;
    else if (y < me.y - 0.6 && me.grounded && me.thin) me.drop = 0.2;
  }
  raidThink(me, foe, game) {
    const raid = game.raid;
    if (raid.safe) { this.goTo(me, raid.safe.x, raid.safe.y); return true; }
    const zones = raid.hazards.filter(h => {
      if (h.kind !== 'zone' || h.good || h.t > h.warn + h.on) return false;
      if (!this.judged.has(h)) { this.judged.add(h); h.seen = Math.random() < AI.raidDodge; }
      return h.seen;
    });
    const bad = (x, y) => zones.some(h => Math.abs(x - h.x) < h.w / 2 + 0.6 && y < h.y + h.h && y + 2 > h.y);
    if (bad(me.x, me.y)) {
      let best = null, cost = Infinity;
      const tryAt = (x, y) => { const c = Math.abs(x - me.x) + Math.abs(y - me.y) * 1.1; if (c < cost && !bad(x, y)) { cost = c; best = [x, y]; } };
      for (let x = -10; x <= 10; x++) tryAt(x, 0);
      for (const p of STAGE.platforms) if (p.thin) for (const d of [-2, 0, 2]) tryAt(p.x + d, p.y);
      if (best) { this.goTo(me, ...best); return true; }
    }
    for (const h of raid.hazards) if (h.kind === 'ball' && !this.judged.has(h)) {
      const t = (me.x - h.x) / (h.vx || 0.01);
      if (t > 0 && t < 0.28 && Math.abs(h.y - me.y - 1) < 1.8) { this.judged.add(h); if (Math.random() < AI.raidDodge) me.jumpBuf = 0.13; }
    }
    const ally = game.fighters[1 - me.index];
    if (ally.dead && ally.grounded && me.hp > 15) { this.goTo(me, ally.x, ally.y); return Math.abs(ally.x - me.x) > 1.2 || Math.abs(ally.y - me.y) > 1; }
    return false;
  }

  think(me, foe, game) {
    const w = me.weapon, dx = foe.x - me.x, dist = Math.max(0, Math.abs(dx) - foe.hw + 0.35), to = Math.sign(dx) || 1;
    let dy = foe.y - me.y;
    if (foe.enemy) dy = dy < 0 ? Math.min(0, dy + foe.ht - 1.5) : dy;   // 큰 보스는 몸 어디든 때리면 됨
    const edge = STAGE.half - 0.9, home = -Math.sign(me.x) || 1;

    // 전장 밖이면 복귀부터
    if (Math.abs(me.x) > STAGE.half && !me.grounded) {
      this.dir = home;
      if (me.vy < 0 && me.y < 2.5) me.jumpBuf = 0.13;
      return;
    }

    if (game.raid && this.raidThink(me, foe, game)) return;

    if (STAGE.map.advise && STAGE.map.advise(me, STAGE.m, this)) return;

    // 날아오는 공격 피하기 (한 발에 한 번만 판단)
    for (const s of game.shots) {
      if (s.c.mine && s.landed && s.from !== me) {   // 지뢰는 보이면 가끔 뛰어넘기
        if (!this.judged.has(s) && Math.abs(s.x - me.x) < 2.6 && Math.abs(s.y - me.y) < 1) { this.judged.add(s); if (Math.random() < AI.dodge) me.jumpBuf = 0.13; }
        continue;
      }
      if (s.from === me || this.judged.has(s) || Math.abs(s.x - me.x) > 4.5 || Math.sign(me.x - s.x) !== Math.sign(s.vx)) continue;
      this.judged.add(s);
      if (Math.random() < AI.dodge) { me.jumpBuf = 0.13; }
    }
    for (const s of game.strikes) {
      if (s.from === me || Math.abs(s.x - me.x) > 1.6) continue;
      if (!this.judged.has(s)) { this.judged.add(s); s.dodge = Math.random() < AI.dodge + 0.2; }
      if (s.dodge) { this.dir = Math.abs(me.x) > edge - 2 ? home : Math.sign(me.x - s.x) || home; return; }
    }

    // 거리 맞추기
    const want = this.range(w), ranged = w.type === 'ranged';
    if (!foe.grounded && (Math.abs(foe.x) > STAGE.half + 0.3 || foe.y > 9)) this.dir = Math.abs(me.x) > 3 ? home : 0;      // 상대가 떨어지는 중이면 가운데로
    else if (this.retreat > 0) this.dir = -to;
    else if (dist > want) this.dir = to;
    else if (ranged && dist < want - (w.id === 'mine' ? 1.2 : 3)) this.dir = -to;   // 지뢰는 너무 붙으면 상대 너머로 떨어짐
    else if (w.type === 'mid' && dist < want - 1.8) this.dir = -to;
    else this.dir = 0;

    // 구석에 몰리면 상대를 뛰어넘어 빠져나오기
    if (Math.abs(me.x) > edge && this.dir === Math.sign(me.x) && (this.dir !== to || dist < 0.8)) {
      this.dir = home; this.retreat = 0;
      if (dist < 3) me.jumpBuf = 0.13;
    }

    // 앞을 막는 보스는 뒤로 돌아가기
    if (foe.enemy && foe.def.back && foe.weak <= 0 && !ranged && to !== foe.facing) this.dir = to;

    // 높이 맞추기
    const above = STAGE.platforms.some(p => p.thin && p.y > me.y + 0.5 && p.y < me.y + 4 && Math.abs(me.x - p.x) < p.w / 2 + 1);
    if (dy > 1.8 && !ranged) {
      if (me.grounded && (above || dist < 2.5)) me.jumpBuf = 0.13;
      else if (me.grounded && dist < 3) this.dir = to;
      else if (!me.grounded && me.vy < 2 && dy > 1 && Math.random() < 0.5) me.jumpBuf = 0.13;
    } else if (dy < -1.6 && me.grounded && me.thin && (!ranged || Math.random() < 0.3)) me.drop = 0.2;
    else if (me.grounded && Math.random() < 0.035) me.jumpBuf = 0.13;

    // 공격
    if (me.attack || !game.hittable(foe) || foe.immune || (foe.counter && Math.random() < 0.97)) return;
    let ok, chance = AI.attack;
    if (w.barrier) {   // 베리어: 공격이 올 때 맞춰서 펼침
      const fw = foe.weapon, at = foe.attack;
      const coming = game.shots.some(s => s.stuck === me || (s.from !== me && !s.landed && Math.hypot(s.x - me.x, s.y - me.y - 1) < 4))
        || game.strikes.some(s => s.from !== me && Math.abs(s.x - me.x) < 1.6)
        || (at && !at.fx && (fw.type === 'ranged' ? !!fw.beam : dist < (fw.reach || 2) + 0.6))
        || (game.raid && game.raid.hazards.some(h => (h.kind === 'ball' && Math.hypot(h.x - me.x, h.y - me.y - 1) < 3.5) || (h.kind === 'zone' && !h.good && h.t < h.warn && h.t > h.warn - 0.15 && Math.abs(h.x - me.x) < h.w / 2 + 0.3)));
      if (Math.random() < (coming ? 0.5 : dist < want + 0.3 && Math.abs(dy) < 1.6 ? 0.2 : 0)) me.atkBuf = 0.16;
      return;
    }
    // 공격이 나갈 때쯤 상대가 있을 거리와 높이를 예상
    const soon = Math.abs(dx + (foe.vx - me.vx * 0.5) * w.windup) - foe.hw + 0.35, rise = foe.grounded ? dy : dy + foe.vy * w.windup;
    if (w.strike || w.rain || w.any) ok = true;
    else if (w.close) ok = dist < w.pref + 0.7 && Math.abs(dy) < 1.8;
    else if (w.beam) ok = foe.enemy ? dy < 1.4 && me.y < foe.y + foe.ht - 1 : Math.abs(dy) < 1.2;
    else if (w.burst) ok = dist < 11 && Math.abs(dy) < 1.4;
    else if (w.shot && w.shot.turn) ok = dist < 13;
    else if (ranged) ok = dist < want + (w.id === 'boomerang' ? 1.5 : 4) && Math.abs(dy) < (w.shot.homing ? 4.5 : 2.2);
    else ok = soon < (w.dash ? want + 0.6 : me.reach + 0.2) && Math.abs(rise) < (w.tall || 2);
    if (ranged) chance = AI.shoot;
    if (!ok || Math.random() > chance) return;
    if (me.facing !== to && (!w.multi || w.front) && !w.strike && !w.any) { this.dir = to * (me.confuse > 0 ? -1 : 1); this.t = 0.03; return; }   // 먼저 돌아보기
    me.atkBuf = 0.16;
    if (!ranged && Math.random() < 0.2) this.retreat = rand(0.15, 0.35);
  }
}
