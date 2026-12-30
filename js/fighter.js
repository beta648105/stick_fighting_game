// ── 스틱맨 파이터: 모델, 물리, 공격, 상태이상 ──
const PHYS = { gravity: 42, run: 8.6, accel: 75, airAccel: 42, jump: 17.6, airJump: 15.6, maxFall: 23, fastFall: 31, hp: 100, height: 2.1, fallDmg: [5, 10] };   // fallDmg 떨어졌을 때 데미지 (랜덤)

// 관절 각도: 팔다리 음수 = 앞으로, 팔꿈치 음수 = 굽힘, 무릎 양수 = 굽힘
const IDLE = { hip: 0, lean: 0.06, head: 0, sR: -0.5, eR: -1.0, sL: -0.25, eL: -0.9, lR: -0.18, kR: 0.25, lL: 0.2, kL: 0.2, wrist: 1.9 };
const SWINGS = {
  sword:  [{ sR: -2.9, eR: -0.9, lean: -0.15, wrist: 1.4, sL: -0.9 }, { sR: -0.95, eR: -0.1, lean: 0.4, wrist: 2.5, sL: 0.7, lR: -0.6, lL: 0.6 }],
  hammer: [{ sR: -3.1, eR: -0.7, sL: -3.0, eL: -0.8, lean: -0.35, wrist: 1.4 }, { sR: -0.8, eR: -0.1, sL: -0.8, eL: -0.3, lean: 0.65, wrist: 2.6, lR: -0.8, kR: 0.7, lL: 0.6, hip: -0.15 }],
  dagger: [{ sR: 0.7, eR: -1.9, lean: 0, wrist: 2.6 }, { sR: -1.5, eR: 0, lean: 0.45, wrist: 3.1, sL: 0.8, lR: -0.8, kR: 0.5, lL: 0.7 }],
  bow:    [{ sR: -1.5, eR: 0, wrist: 1.5, sL: -1.5, eL: -2.0, lean: -0.05 }, { sR: -1.5, eR: 0, wrist: 1.5, sL: -0.7, eL: -2.2, lean: -0.12 }],
  bomb:   [{ sR: -3.3, eR: -0.8, lean: -0.3, sL: -1.3, wrist: 1.6 }, { sR: -1.0, eR: 0, lean: 0.4, sL: 0.6, wrist: 1.6, lR: -0.6, lL: 0.5 }],
  staff:  [{ sR: -0.6, eR: -1.9, lean: -0.15, wrist: 1.9 }, { sR: -1.6, eR: 0, lean: 0.25, wrist: 1.8, sL: 0.6, lR: -0.5, lL: 0.4 }],
};

SWINGS.spear = SWINGS.dagger;
SWINGS.axe = SWINGS.scythe = SWINGS.katana = SWINGS.pan = SWINGS.sword;
SWINGS.boomerang = SWINGS.mine = SWINGS.bomb;
SWINGS.bat = SWINGS.dual = SWINGS.sword;
SWINGS.great = SWINGS.flail = SWINGS.hammer;
SWINGS.shield = SWINGS.drill = SWINGS.trident = SWINGS.dagger;
SWINGS.vine = SWINGS.staff;
SWINGS.whip = [{ sR: -2.9, eR: -1.2, lean: -0.2, wrist: 1.6, sL: -0.9 }, { sR: -1.45, eR: 0, lean: 0.35, wrist: 3.1, sL: 0.7, lR: -0.6, lL: 0.6 }];
SWINGS.bo = [{ sR: -1.2, eR: -1.0, sL: -1.2, eL: -1.0, lean: 0 }, { sR: -1.45, eR: -0.3, sL: -1.2, eL: -0.6, lean: 0.12, lR: -0.4, kR: 0.4, lL: 0.4 }];
SWINGS.storm = [{ sR: -2.9, eR: -0.2, wrist: 3.0, lean: -0.15, sL: -0.8 }, { sR: -1.4, eR: 0, wrist: 2.0, lean: 0.35, sL: 0.6, lR: -0.5, lL: 0.4 }];
SWINGS.blowgun = [{ sR: -1.9, eR: -1.3, wrist: 3.0, lean: -0.1 }, { sR: -1.6, eR: -0.2, wrist: 1.6, lean: 0.12, sL: -1.3, eL: -0.8 }];
SWINGS.fist = [{ sR: 0.5, eR: -2.0, sL: -1.0, eL: -1.7, lean: 0, wrist: 3.1 }, { sR: -1.6, eR: 0, sL: -0.4, eL: -2.0, lean: 0.4, wrist: 3.1, lR: 0.5, lL: -0.6 }];
SWINGS.upper = [SWINGS.fist[0], { sR: -2.9, eR: -0.2, sL: 0.3, eL: -1.4, lean: -0.2, wrist: 3.1, hip: 0.15 }];
SWINGS.claw = SWINGS.fist;
SWINGS.hook = SWINGS.whip;
SWINGS.flame = SWINGS.shotgun = SWINGS.blowgun;
const BOTH_HANDS = ['fist', 'dual', 'claw'];
const mirror = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k.replace(/^([selk])([RL])$/, (_, a, b) => a + (b === 'R' ? 'L' : 'R')), v]));

class Fighter {
  constructor(scene, index) {
    this.index = index;
    this.hw = 0.35; this.ht = PHYS.height;   // 맞는 판정 크기 (반너비, 키)
    this.facing = index ? -1 : 1;
    this.color = new THREE.Color(index ? 0x8b3dff : 0xffcf1f);
    this.body = toon(this.color);
    this.pose = { ...IDLE };
    this.build(scene);
    this.weapon = null;
    this.input = { left: false, right: false, down: false };
    this.reset(0);
  }

  build(scene) {
    this.root = new THREE.Group();
    this.tilt = new THREE.Group();      // KO 때 눕히는 용도
    this.root.add(this.tilt);
    scene.add(this.root);
    const limb = (parent, len, r) => {
      const p = new THREE.Group();
      parent.add(p);
      part(p, new THREE.CapsuleGeometry(r, len, 4, 12), this.body, 0, -len / 2, 0);
      part(p, new THREE.CapsuleGeometry(r + 0.035, len, 4, 12), INK, 0, -len / 2, 0).castShadow = false;
      return p;
    };
    const J = this.J = {};
    J.hip = new THREE.Group(); this.tilt.add(J.hip);
    J.torso = new THREE.Group(); J.hip.add(J.torso);
    part(J.torso, new THREE.CapsuleGeometry(0.15, 0.5, 4, 14), this.body, 0, 0.3, 0);
    part(J.torso, new THREE.CapsuleGeometry(0.185, 0.5, 4, 14), INK, 0, 0.3, 0).castShadow = false;
    J.head = new THREE.Group(); J.head.position.y = 0.68; J.torso.add(J.head);
    part(J.head, new THREE.SphereGeometry(0.29, 24, 18), this.body, 0, 0.26, 0);
    part(J.head, new THREE.SphereGeometry(0.325, 24, 18), INK, 0, 0.26, 0).castShadow = false;
    for (const [s, x] of [['R', -0.25], ['L', 0.25]]) {
      J['s' + s] = limb(J.torso, 0.36, 0.08); J['s' + s].position.set(x, 0.55, 0);
      J['e' + s] = limb(J['s' + s], 0.36, 0.075); J['e' + s].position.y = -0.38;
      J['l' + s] = limb(J.hip, 0.42, 0.095); J['l' + s].position.set(x * 0.5, 0, 0);
      J['k' + s] = limb(J['l' + s], 0.4, 0.09); J['k' + s].position.y = -0.45;
    }
    J.hand = new THREE.Group(); J.hand.position.y = -0.42; J.eR.add(J.hand);
    J.handL = new THREE.Group(); J.handL.position.y = -0.42; J.handL.rotation.x = Math.PI; J.eL.add(J.handL);
  }

  setWeapon(w) {
    if (this.weapon === w) return;
    this.weapon = w;
    for (const h of [this.J.hand, this.J.handL]) {
      h.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      h.clear();
    }
    if (BOTH_HANDS.includes(w.id) || w.both) this.J.handL.add(buildWeapon(w.id));
    this.model = buildWeapon(w.id);
    this.J.hand.add(this.model);
    this.attack = null;
  }

  reset(x) {
    Object.assign(this, {
      x, y: 0, vx: 0, vy: 0, hp: PHYS.hp, facing: this.index ? -1 : 1, grounded: true, thin: false,
      airJumps: 1, coyote: 0, jumpBuf: 0, atkBuf: 0, drop: 0, attack: null, stun: 0, flash: 0, invuln: 0,
      burn: 0, burnTick: 0, slow: 0, shock: 0, shockImmune: 0, dead: false, cheer: false, run: 0, squash: 0, reload: 0,
      haste: 0, bleed: 0, bleedAcc: 0, vuln: 0, float: 0, bound: 0, boundImmune: 0, mined: 0,
      small: 0, slip: 0, ice: 0, frostN: 0, frostT: 0, power: 0, revive: 0,
      confuse: 0, poison: 0, poisonTick: 0, poisonN: 0, combo: 0, punches: 0, slam: false, buried: 0, buryImmune: 0,
      tired: 0, asleep: 0, seal: 0, sealImmune: 0, charm: 0, charmImmune: 0, charmBy: null, heavy: 0, marks: {}, bread: 0, flow: 0, flowT: 0, past: [], pole: false,
    });
    this.tilt.rotation.x = 0;
  }

  // 튕김 방패: 공격 동작 중에는 앞을 막음
  guards(fromX) {
    return this.weapon.effect === 'guard' && this.attack && this.attack.t < EFFECTS.guard.time && (Math.sign(fromX - this.x) || this.facing) === this.facing;
  }
  // 베리어가 펼쳐져 있으면 그 설정값, 아니면 null
  get bubble() { const b = this.weapon.barrier; return b && this.attack && !this.dead && this.attack.t < b.time ? b : null; }
  // 베리어를 쓴 직후의 짧은 순간: 근접 공격도 카운터
  get parry() { const b = this.bubble; return !!b && this.attack.t <= b.perfect; }
  get canAct() { return !this.dead && this.stun <= 0 && this.shock <= 0 && this.buried <= 0 && this.asleep <= 0; }
  // 지금 무기가 닿는 거리 (바게트는 짧아짐)
  get reach() { const w = this.weapon; return w.reachNow ? w.reachNow(this) : w.reach; }

  // hits 배열에 맞은 판정을 쌓아두고 game이 한꺼번에 적용 (동시에 때리면 둘 다 맞게)
  step(dt, game, foe, control, hits) {
    for (const k of ['coyote', 'jumpBuf', 'atkBuf', 'drop', 'stun', 'flash', 'invuln', 'slow', 'shock', 'shockImmune', 'squash', 'reload', 'confuse', 'haste', 'bleed', 'vuln', 'float', 'bound', 'boundImmune', 'buryImmune', 'mined', 'small', 'slip', 'ice', 'frostT', 'power', 'tired', 'asleep', 'seal', 'sealImmune', 'charm', 'charmImmune', 'heavy'])
      this[k] = Math.max(0, this[k] - dt);
    if (this.weapon.passive && !this.dead) this.weapon.passive(game, this, dt);
    if (this.asleep > 0 && Math.random() < dt * 3) game.fx.number('Z', this.x, this.y + 2.3, 'block', game.camera);
    if (this.tired > 0 && Math.random() < 0.2) game.fx.particle({ x: this.x + this.facing * 0.2 + rand(-0.15, 0.15), y: this.y + 1.8, z: 0.4, vx: rand(-1, 1), g: 12, size: 0.08, life: 0.4, color: 0x8fdcff });
    if (this.seal > 0 && Math.random() < 0.2) { const a = this.seal * 8; game.fx.particle({ x: this.x + Math.cos(a) * 0.7, y: this.y + 1.2, z: Math.sin(a) * 0.7, size: 0.13, life: 0.35, color: Math.random() < 0.5 ? 0xd8261e : 0xffe14a }); }
    if (this.charm > 0 && Math.random() < 0.2) game.fx.particle({ x: this.x + rand(-0.6, 0.6), y: this.y + rand(1.2, 2.4), z: 0.4, vy: 2, size: 0.12, life: 0.45, color: 0xff8ac0 });
    if (this.heavy > 0 && Math.random() < 0.15) game.fx.particle({ x: this.x + rand(-0.4, 0.4), y: this.y + 0.5, z: 0.4, vy: -4, size: 0.12, life: 0.3, color: 0xd8463a });
    if (this.buried > 0) {   // 땅에 박힘: 맞거나 시간이 지나면 빠져나옴
      this.vx = 0;
      if (!this.grounded || this.dead) this.buried = 0;
      else if ((this.buried -= dt) <= 0) { this.buried = 0; this.vy = 8; this.grounded = false; game.fx.dust(this.x, this.y, 8); Sfx.jump(); }
    }
    if (this.combo === 2 && this.weapon.effect === 'combo' && !this.dead && Math.random() < 0.3)   // 어퍼컷 준비됨
      game.fx.particle({ x: this.x + this.facing * 0.55 + rand(-0.2, 0.2), y: this.y + 1.2 + rand(-0.2, 0.2), z: 0.45, vy: 3, size: rand(0.07, 0.13), life: 0.3, color: Math.random() < 0.5 ? 0xffd76a : 0xff5a36 });
    this.ht = this.small > 0 ? 1.35 : PHYS.height;
    if (this.frostT <= 0) this.frostN = 0;
    if (this.power > 0 && Math.random() < 0.2) game.fx.particle({ x: this.x + rand(-0.5, 0.5), y: this.y + rand(0, 1), z: 0.3, vy: 5, size: 0.08, life: 0.35, color: 0xff5c4a });
    if (this.slip > 0 && this.grounded && Math.random() < 0.3) game.fx.particle({ x: this.x + rand(-0.4, 0.4), y: this.y + 0.1, z: 0.4, vy: rand(1, 2.5), g: 9, size: rand(0.06, 0.12), life: 0.35, color: 0xbfe9fa });

    if (this.burn > 0 && !this.dead) {
      this.burn -= dt; this.burnTick -= dt;
      if (Math.random() < 0.6) game.fx.particle({ x: this.x + rand(-0.35, 0.35), y: this.y + rand(0.2, 1.7), z: 0.2, vy: rand(1, 4), size: rand(0.08, 0.17), life: 0.4, color: Math.random() < 0.5 ? 0xffb52e : 0xff5a14 });
      if (this.burnTick <= 0) { this.burnTick += EFFECTS.burn.tick; game.damage(this, EFFECTS.burn.dmg, 'burn'); }
    }
    if (this.poison > 0 && !this.dead) {
      this.poison -= dt; this.poisonTick -= dt;
      if (Math.random() < 0.12 * this.poisonN) game.fx.particle({ x: this.x + rand(-0.4, 0.4), y: this.y + rand(0.3, 1.9), z: 0.3, vy: 1.5, size: rand(0.07, 0.14), life: 0.5, color: 0x8fe02e });
      if (this.poisonTick <= 0) { this.poisonTick += EFFECTS.poison.tick; game.damage(this, this.poisonN, 'poison'); }
      if (this.poison <= 0) this.poisonN = 0;
    }
    if (this.bleed > 0 && !this.dead) {
      if (this.stun <= 0) this.bleedAcc += Math.abs(this.vx) * dt;
      if (this.bleedAcc >= EFFECTS.bleed.step) {
        this.bleedAcc = 0; game.damage(this, 1, 'bleed');
        for (let i = 0; i < 5; i++) game.fx.particle({ x: this.x, y: this.y + rand(0.6, 1.5), z: 0.3, vx: rand(-2, 2), vy: rand(0, 3), g: 14, size: rand(0.06, 0.12), life: 0.5, color: 0xc2183c });
      }
    }
    if (this.haste > 0 && Math.abs(this.vx) > 3 && Math.random() < 0.3) game.fx.particle({ x: this.x, y: this.y + rand(0.2, 1.8), z: 0, vx: -this.vx * 0.3, size: 0.08, life: 0.3, color: 0x9dffc8 });
    if (this.vuln > 0 && Math.random() < 0.15) game.fx.particle({ x: this.x + rand(-0.5, 0.5), y: this.y + rand(1.4, 2.2), z: 0.3, vy: -3, size: 0.1, life: 0.35, color: 0x7c6cff });
    if (this.float > 0 && Math.random() < 0.3) game.fx.particle({ x: this.x + rand(-0.8, 0.8), y: this.y + rand(0, 2.2), z: 0.4, vy: 2, size: rand(0.06, 0.14), life: 0.5, color: 0xbfe6ff });
    if (this.bound > 0 && Math.random() < 0.35) game.fx.particle({ x: this.x + rand(-0.5, 0.5), y: this.y + rand(0, 0.9), z: 0.4, vy: 0.6, size: rand(0.09, 0.16), life: 0.3, color: Math.random() < 0.5 ? 0x3fae3a : 0x8df06a });
    if (this.confuse > 0 && Math.random() < 0.35) {
      const a = this.confuse * 9;
      game.fx.particle({ x: this.x + Math.cos(a) * 0.55, y: this.y + 2.3, z: Math.sin(a) * 0.55, size: 0.11, life: 0.3, color: 0xffe14a });
    }
    if (this.shock > 0 && Math.random() < 0.5) game.fx.particle({ x: this.x + rand(-0.5, 0.5), y: this.y + rand(0.1, 2.1), z: 0.4, vx: rand(-4, 4), vy: rand(-4, 4), size: 0.09, life: 0.15, color: 0xfff27a });
    if (this.slow > 0 && Math.random() < 0.25) game.fx.particle({ x: this.x + rand(-0.4, 0.4), y: this.y + rand(0.3, 1.8), z: 0.4, vy: -1.2, size: 0.09, life: 0.4, color: 0xd8f7ff });

    // 이동
    const act = control && this.canAct, rate = (this.slow > 0 ? EFFECTS.slow.rate : 1) * (this.haste > 0 ? EFFECTS.haste.rate : 1) * (this.bound > 0 ? 0 : 1);
    const lured = this.charm > 0 && this.charmBy && !this.charmBy.dead ? this.charmBy.x - this.x : 0;   // 피리에 홀림: 분 사람에게 걸어감
    const dir = !act ? 0 : this.charm > 0 ? (Math.abs(lured) > 1 ? Math.sign(lured) : 0) : ((this.input.right ? 1 : 0) - (this.input.left ? 1 : 0)) * (this.confuse > 0 ? -1 : 1);
    this.run = dir;
    if (dir && !this.attack) this.facing = dir;
    if (this.stun <= 0 || this.dead) {
      const target = dir * PHYS.run * rate * (this.attack && this.grounded ? (this.weapon.multi ? 0.85 : 0.45) : 1);
      const a = (this.grounded ? PHYS.accel : PHYS.airAccel) * (this.dead ? 0.25 : 1) * (this.grounded ? (this.slip > 0 ? 0.13 : STAGE.ice || 1) : 1) * dt;
      this.vx += Math.max(-a, Math.min(a, target - this.vx));
    }
    if (act && this.jumpBuf > 0 && this.bound <= 0 && this.charm <= 0) {
      if (this.grounded || this.coyote > 0) {
        this.vy = PHYS.jump * (this.slow > 0 ? 0.9 : 1) * (this.heavy > 0 ? 0.62 : 1);
        this.jumpBuf = this.coyote = 0; this.grounded = false; this.squash = 0.12;
        game.fx.dust(this.x, this.y); Sfx.jump();
      } else if (this.airJumps > 0 && this.heavy <= 0) {
        this.vy = PHYS.airJump; this.airJumps--; this.jumpBuf = 0; this.squash = 0.12;
        game.fx.ring(this.x, this.y, 0xffffff, 0.8, 0.25, false); Sfx.jump();
      }
    }

    // 물리
    const prevY = this.y, wasGrounded = this.grounded;
    const floating = this.float > 0, glide = this.weapon.glide && !this.input.down && !this.dead && this.stun <= 0;
    this.vy = Math.max(this.vy - PHYS.gravity * STAGE.gravity * (floating ? 0.22 : 1) * dt, floating ? -3 : act && this.input.down && !this.grounded ? -PHYS.fastFall : glide ? -this.weapon.glide : -PHYS.maxFall);
    if (this.slam) this.vy = -EFFECTS.meteor.speed;
    this.x = Math.max(-20, Math.min(20, this.x + this.vx * dt));
    this.y += this.vy * dt;
    this.grounded = false;
    if (this.vy <= 0) for (const p of STAGE.platforms) {
      if (Math.abs(this.x - p.x) > p.w / 2 + 0.3 || prevY < p.y - 0.001 || this.y > p.y || (p.thin && this.drop > 0)) continue;
      if (!wasGrounded && this.vy < -8) { game.fx.dust(this.x, p.y, 8); this.squash = 0.12; }
      this.y = p.y; this.vy = 0; this.grounded = true; this.on = p; this.thin = p.thin; this.airJumps = this.weapon.jumps || 1; this.coyote = 0.08;
      if (this.slam) this.plant(game);
      break;
    }
    for (const p of STAGE.platforms) if (!p.thin && this.y < p.y - 0.01 && Math.abs(this.x - p.x) < p.w / 2 + 0.3) {   // 바닥 옆면 벽
      this.x = p.x + (Math.sign(this.x - p.x) || 1) * (p.w / 2 + 0.3); this.vx = 0;
    }
    if (this.y < STAGE.fallY && (!this.dead || game.raid)) {   // 추락: 체력이 조금 깎이고, 떨어진 쪽 위에서 다시 떨어짐
      this.x = STAGE.safeX(this.x);
      this.y = 8;   // 숫자가 화면 안에 보이게
      if (!this.dead) game.damage(this, Math.round(rand(...PHYS.fallDmg)), 'big');
      this.y = STAGE.respawnY; this.vx = 0; this.vy = -4; this.airJumps = 1; this.invuln = 1; this.attack = null; this.stun = 0; this.slam = false;
      game.fx.ring(this.x, this.y - 1, this.color, 2, 0.5);
    }

    // 공격
    if (act && this.atkBuf > 0 && !this.attack && this.seal <= 0 && this.charm <= 0) {
      const st = this.weapon.strike;
      this.attack = { t: 0, done: false, fx: false, slot: -1 };
      if (st) {   // 지금 상대가 있는 자리를 찍어두고, 잠시 뒤 그 자리에 떨어짐
        game.strikes.push({ from: this, to: foe, w: this.weapon, x: foe.x, t: st.delay });
        if (st.delay > 0) game.fx.warn(foe.x, st.width, st.delay);
      }
      if (this.weapon.pogo || this.weapon.dive) this.attack.air = !this.grounded;
      this.atkBuf = 0; this.punches++;
    }
    const at = this.attack, w = this.weapon;
    if (at) {
      at.t += dt * (w.speed ? w.speed(this) : 1) * (this.tired > 0 ? 0.65 : 1);
      if (at.t >= w.windup) {
        if (!at.fx) { at.fx = true; this.release(game, w); }
        if (w.tick) w.tick(game, this, foe, at, hits, dt);   // 추가 무기의 자기만의 동작
        else if (w.multi) {   // 회전 봉: 앞뒤 모두, 정해진 간격으로 여러 번
          const slot = Math.min(w.multi - 1, Math.floor((at.t - w.windup) / (w.active / w.multi)));
          const dx = foe.x - this.x;
          if (slot > at.slot && at.t < w.windup + w.active && game.hittable(foe) && Math.abs(dx) < w.reach + foe.hw && (!w.front || dx * this.facing > -0.25 - foe.hw) && this.levelWith(foe, w.tall || 2.3)) {
            at.slot = slot;
            at.n = (at.n || 0) + 1;
            hits.push({ from: this, to: foe, w, dir: Math.sign(dx) || this.facing, soft: slot < w.multi - 1, dmg: w.ramp ? w.dmg + (at.n - 1) * w.ramp : 0, ...this.contact(foe) });
          }
        } else if (w.barrier) {   // 베리어에 닿으면 1 데미지에 밀려남 (한 번 쓸 때 한 번)
          const b = this.bubble;
          if (b && !at.done && at.t > b.perfect && game.hittable(foe)
            && Math.hypot(Math.max(0, Math.abs(foe.x - this.x) - foe.hw), Math.max(0, Math.abs(foe.y + foe.ht / 2 - this.y - 1.05) - foe.ht / 2)) < b.radius) {
            at.done = true; game.barrierTouch(this, foe);
          }
        } else if (at.air) {   // 스카이콩콩: 밑을 찍고 튀어오름
          const over = this.vy <= 0 && Math.abs(foe.x - this.x) < foe.hw + 0.9 && this.y > foe.y - 0.5 && this.y < foe.y + foe.ht + 0.9;
          if (!at.done && at.t < w.windup + w.active + 0.25 && ((over && game.hittable(foe)) || this.grounded)) {
            at.done = true;
            if (over && game.hittable(foe)) hits.push({ from: this, to: foe, w, dir: Math.sign(foe.x - this.x) || this.facing, ...this.contact(foe) });
            this.vy = 17; this.y += 0.02; this.grounded = false; this.airJumps = 1;
            game.fx.ring(this.x, this.y, w.color, 1.3, 0.3); Sfx.jump();
          }
        } else if (w.reach && !at.done && at.t < w.windup + w.active && game.hittable(foe)) {
          const dx = (foe.x - this.x) * this.facing;
          if (dx > -0.25 - foe.hw && dx < this.reach + foe.hw && this.levelWith(foe, w.tall)) {
            at.done = true;
            hits.push({ from: this, to: foe, w, dir: this.facing, ...this.contact(foe) });
          }
        }
        if (w.burst) while ((at.n || 0) < w.burst && at.t >= w.windup + (at.n || 0) * 0.075) {   // 기관총
          at.n = (at.n || 0) + 1;
          game.shoot({ from: this, w, x: this.x + this.facing * 1.3, y: this.y + 1.35, vx: this.facing * w.shot.speed, vy: rand(-1.3, 1.3) });
          game.fx.burst(this.x + this.facing * 1.4, this.y + 1.35, 3, [0xffffff, 0xffcf5a], 5, { size: 0.1, life: 0.15 });
          Sfx.noise(1800, 0.06, 0.5);
        }
      }
      if (at.fx && at.t < w.windup + w.active) {
        const f = this.facing;
        if (w.carry) {   // 드릴: 앞으로 밀고 감
          this.vx = f * w.carry;
          if (Math.random() < 0.6) game.fx.particle({ x: this.x + f * 2, y: this.y + 1.1 + rand(-0.3, 0.3), z: 0.4, vx: -f * rand(3, 9), vy: rand(-3, 5), g: 12, size: rand(0.05, 0.11), life: 0.3, color: Math.random() < 0.5 ? 0xffd23a : 0xffffff });
        }
        if (w.look) this.streamLook(game, w);
        if (w.suck && game.hittable(foe) && (foe.x - this.x) * f > 1.2 && (foe.x - this.x) * f < w.reach + 1 && this.levelWith(foe, w.tall)) {
          if (foe.enemy && !foe.light) this.vx = f * 4; else foe.vx = -f * w.suck;
        }
        if (w.id === 'flame') for (let i = 0; i < 2; i++) game.fx.particle({
          x: this.x + f * 1.2, y: this.y + 1.2, z: 0.35, vx: f * rand(8, 13), vy: rand(-1.8, 2.4), g: -4, drag: 1.5, size: rand(0.16, 0.36), life: rand(0.25, 0.4), color: [0xffe27a, 0xff9a2a, 0xff5214][Math.random() * 3 | 0] });
      }
      if (at.t >= w.cool) this.attack = null;
    }
  }

  // 뿅망치 메테오 스매시로 땅에 꽂힘
  plant(game) {
    this.slam = false; this.vx = 0; this.stun = Math.min(this.stun, 0.15);
    game.fx.ring(this.x, this.y + 0.06, 0xffe9a8, 2.6, 0.4, true); game.fx.dust(this.x, this.y, 16);
    game.fx.burst(this.x, this.y + 0.2, 22, [0xff5d8f, 0xffffff, 0xc98a4b], 11, { size: 0.16, g: 20 });
    game.fx.shake = Math.max(game.fx.shake, 0.5);
    Sfx.boom();
    if (this.buryImmune <= 0 && !this.dead) { this.buried = EFFECTS.meteor.time; this.buryImmune = EFFECTS.meteor.immune; }
  }

  // 위아래로 닿는 높이인지 (큰 보스도 계산)
  levelWith(foe, tall) {
    const dy = foe.y - this.y;
    return dy > -(tall || 2.1) - (foe.ht - 2.1) && dy < (tall || 2.2);
  }
  // 이펙트가 터질 위치
  contact(foe) {
    if (!foe.enemy) return { x: foe.x - Math.sign(foe.x - this.x) * 0.2, y: foe.y + 1.15 };
    return {
      x: Math.max(foe.x - foe.hw * 0.8, Math.min(foe.x + foe.hw * 0.8, this.x + this.facing * 1.5)),
      y: Math.max(foe.y + 0.3, Math.min(foe.y + foe.ht - 0.3, this.y + 1.2)),
    };
  }

  // 추가 무기들의 공통 공격 모양
  releaseLook(game, w, f, x, y) {
    const c = w.color, fx = game.fx;
    if (w.look === 'slash') { fx.slash(x, y + 1.1, f, c, this.reach + 0.1, 2.0, -0.7, 0.2); fx.slash(x, y + 1.1, f, 0xffffff, this.reach - 0.3, 1.8, -0.5, 0.15); }
    else if (w.look === 'thrust') { fx.slash(x, y + 1.15, f, c, w.reach + 0.2, 0.3, -0.3, 0.16); this.vx += f * 3; }
    else if (w.look === 'slam') {
      fx.slash(x, y + 1, f, c, w.reach + 0.2, 2.3, -0.8, 0.22);
      if (this.grounded) { fx.ring(x + f * w.reach * 0.8, y + 0.06, c, 1.3, 0.3, true); fx.dust(x + f * w.reach * 0.8, y, 6); }
    } else if (w.look === 'line') fx.whip(this, f, w.reach, 0xe8eef2, c);
    else if (w.look === 'around') { fx.spin(this, w.reach, 0.26); fx.ring(x, y + 1.1, c, w.reach, 0.25); }
    else if (w.look === 'grind') { Sfx.tone('sawtooth', 130, 95, 0.5, 0.35); Sfx.noise(2600, 0.5, 0.3, 'bandpass'); }
    else Sfx.noise(w.look === 'suck' ? 500 : 3000, 0.5, 0.35, 'bandpass');
  }

  // 전기톱, 진공청소기, 소화기: 공격 내내 나오는 이펙트
  streamLook(game, w, foe) {
    const f = this.facing, x = this.x, y = this.y;
    if (w.look === 'grind' && Math.random() < 0.8) game.fx.particle({ x: x + f * rand(1.2, 2), y: y + 1.1, z: 0.4, vx: -f * rand(2, 10), vy: rand(1, 8), g: 18, size: rand(0.05, 0.1), life: 0.35, color: Math.random() < 0.5 ? 0xffe27a : 0xff8b2b });
    if (w.look === 'suck') {
      const d = rand(2.5, w.reach + 0.5);
      game.fx.particle({ x: x + f * d, y: y + 1.2 + rand(-1.1, 1.1) * d / 4, z: 0.3, vx: -f * d * 3.4, vy: 0, size: rand(0.05, 0.12), life: 0.27, color: Math.random() < 0.5 ? 0xffffff : 0x9cc4ff });
    }
    if (w.look === 'foam') for (let i = 0; i < 2; i++) game.fx.particle({ x: x + f * 1.1, y: y + 1.4, z: 0.4, vx: f * rand(7, 13), vy: rand(-2.4, 1.8), drag: 2.5, g: -1, size: rand(0.18, 0.4), life: rand(0.35, 0.6), color: i ? 0xffffff : 0xdfe8ee });
  }

  release(game, w) {
    const f = this.facing, x = this.x, y = this.y;
    Sfx.swing(w.id);
    if (w.effect === 'foam') Object.assign(this, { burn: 0, slow: 0, poison: 0, poisonN: 0, bleed: 0, vuln: 0, confuse: 0, small: 0, slip: 0, bound: 0, tired: 0, heavy: 0 });
    game.fx.spark(w.id, x + f * Math.min(1.7, w.reach || 1), y + 1.3, f, 2);
    if (w.use) w.use(game, this, f, x, y);
    else if (w.barrier) {
      game.fx.barrier(this); game.fx.ring(x, y + 1.05, 0xffffff, w.barrier.radius * 1.3, 0.3);
      Sfx.tone('sine', 420, 1100, 0.22, 0.4); Sfx.tone('triangle', 840, 1500, 0.3, 0.2, 0.05);
    } else if (w.look) this.releaseLook(game, w, f, x, y);
    else if (w.burst) this.vx -= f * 2;
    else if (w.beam) {
      const foe = game.targetOf(this), dx = (foe.x - x) * f, by = y + 1.35;
      game.fx.beam(x + f * 1.3, by, f, w.color); this.vx -= f * 5;
      game.killBees(this, s => (s.x - x) * f > 0 && Math.abs(s.y - by) < 0.6);
      Sfx.tone('sawtooth', 1800, 200, 0.3, 0.45); Sfx.noise(4000, 0.2, 0.4, 'highpass');
      if (dx > -foe.hw && game.hittable(foe) && by > foe.y - 0.35 && by < foe.y + foe.ht + 0.35) game.lateHits.push({ from: this, to: foe, w, dir: f, x: foe.x, y: Math.min(by, foe.y + foe.ht) });
    } else if (w.rain) {
      const foe = game.targetOf(this), s = w.shot;
      for (let i = 0; i < w.rain; i++) game.shoot({ from: this, w, x: foe.x + (i - (w.rain - 1) / 2) * 0.9 + rand(-0.3, 0.3), y: foe.y + 9 + i * 1.7, vx: 0, vy: s.up });
      game.fx.burst(x + f * 1.1, y + 1.9, 14, [0xffffff, w.color], 6, { size: 0.12, g: -4 });
    } else if (w.swarm) {
      for (let i = 0; i < w.swarm; i++) {   // 벌마다 빠르기와 도는 정도가 조금씩 달라서 떼로 흩어짐
        const c = { ...w.shot, speed: w.shot.speed * rand(0.75, 1.2), turn: w.shot.turn * rand(0.7, 1.15) };
        game.shoot({ from: this, w, c, x: x + f * rand(0.6, 1.3), y: y + rand(0.9, 2.2), vx: f * c.speed, vy: rand(-5, 9) });
      }
      Sfx.tone('sawtooth', 210, 260, 0.35, 0.2);
    } else if (w.id === 'sword') {
      game.fx.slash(x, y + 1.1, f, 0xff8a1f, 2.5, 2.0, -0.7);
      game.fx.slash(x, y + 1.1, f, 0xffe08a, 2.2, 1.8, -0.6);
      game.fx.burst(x + f * 1.7, y + 1.1, 8, [0xffd76a, 0xff6a1a], 4, { g: -5 });
    } else if (w.id === 'hammer') {
      game.fx.slash(x, y + 1.0, f, 0xffe14a, 2.7, 2.4, -0.8, 0.24);
      game.fx.burst(x + f * 1.9, y + 0.2, 12, [0xffffff, 0xffe14a], 9, { size: 0.1 });
      if (this.grounded) { game.fx.ring(x + f * 1.9, y + 0.06, 0xffe14a, 1.9, 0.3, true); game.fx.dust(x + f * 1.9, y, 8); }
      game.fx.shake = Math.max(game.fx.shake, 0.18);
    } else if (w.id === 'dagger') {
      game.fx.slash(x + f * 0.2, y + 1.2, f, 0xff2f55, 1.8, 0.7, -0.6, 0.14);
      this.vx += f * 3;
    } else if (w.id === 'spear') {
      game.fx.slash(x, y + 1.15, f, 0x8ff0ff, 3.7, 0.2, -0.2, 0.18);
      for (let i = 0; i < 14; i++) game.fx.particle({ x: x + f * rand(0.8, 2.5), y: y + 1.15 + rand(-0.35, 0.35), z: 0.4, vx: f * rand(8, 18), drag: 4, size: rand(0.06, 0.12), life: 0.3, color: i % 2 ? 0xffffff : 0x8ff0ff });
    } else if (w.id === 'fist') {
      const up = this.combo === 2;
      game.fx.slash(x, y + 1.1, f, up ? 0xffd76a : 0xff5a36, up ? 2.1 : 1.7, up ? -0.9 : 0.35, up ? 1.5 : -0.35, up ? 0.22 : 0.12);
      game.fx.burst(x + f * 0.3, y + 1.1, 5, [0xffd76a, 0xff5a36], 4, { size: 0.09 });
      this.vx += f * 3;
    } else if (w.id === 'axe') {
      const rage = 1 - this.hp / PHYS.hp;
      game.fx.slash(x, y + 1.05, f, 0xd3221a, 2.5 + rage * 0.5, 2.3, -0.8, 0.24);
      game.fx.burst(x + f * 1.6, y + 1, 4 + Math.round(rage * 22), [0xd3221a, 0xff7a5c, 0x33100c], 6, { g: -5, size: 0.14 });
    } else if (w.id === 'scythe') {
      game.fx.slash(x, y + 1.1, f, 0x2b3570, 3.0, 2.3, -0.8, 0.26);
      game.fx.slash(x, y + 1.1, f, 0x7f97ff, 2.6, 2.1, -0.7, 0.2);
    } else if (w.id === 'katana') {
      this.vx = f * w.dash;
      game.fx.slash(x + f * 1.5, y + 1.1, f, 0xffffff, 2.3, 1.0, -0.8, 0.2);
      for (let i = 0; i < 22; i++) game.fx.particle({ x: x + f * rand(0, 3.5), y: y + rand(0.3, 1.9), z: rand(-0.3, 0.5), vx: f * rand(1, 7), vy: rand(-1, 2), g: 3, drag: 2, size: rand(0.06, 0.14), life: rand(0.4, 0.8), color: i % 3 ? 0xff9ccc : 0xffffff });
      if (this.grounded) game.fx.dust(x, y, 8);
    } else if (w.id === 'bo') {
      game.fx.spin(this, w.reach + 0.2, w.active);
    } else if (w.id === 'whip') {
      game.fx.whip(this, f, w.reach);
    } else if (w.id === 'storm') {
      game.fx.burst(x + f * 1.1, y + 1.8, 10, [0xffffff, 0x4db4ff], 5, { size: 0.1 });
    } else if (w.id === 'bat') {
      game.fx.slash(x, y + 1.1, f, 0xffe0a0, 2.4, -0.9, 1.4, 0.2);
    } else if (w.id === 'shield') {
      this.vx += f * 5;
      game.fx.slash(x + f * 0.3, y + 1.15, f, 0x9ff0e6, 1.7, 1.0, -1.0, 0.36);
    } else if (w.id === 'great') {
      game.fx.slash(x, y + 1.0, f, 0xc98a4b, 3.0, 2.4, -0.8, 0.26);
      game.fx.shake = Math.max(game.fx.shake, 0.25);
      if (this.grounded) {
        game.shoot({ from: this, w, kind: 'wave', c: w.wave, dmg: w.wave.dmg, x: x + f * 2.6, y: y + 0.45, vx: f * w.wave.speed, vy: 0 });
        game.fx.ring(x + f * 2.2, y + 0.06, 0xffa54a, 1.8, 0.3, true); game.fx.dust(x + f * 2.2, y, 12);
      }
    } else if (w.id === 'dual') {
      game.fx.slash(x, y + 1.2, f, 0x5fe39a, 2.2, 1.9, -0.6, 0.18);
      game.fx.slash(x, y + 1.0, f, 0xd4ffe6, 2.2, -1.0, 1.3, 0.32);
    } else if (w.id === 'claw') {
      for (const o of [-0.25, 0, 0.25]) game.fx.slash(x + f * 0.1, y + 1.15 + o, f, o ? 0xff4a68 : 0xffb3c0, 1.85 - Math.abs(o), 0.8, -0.6, 0.15);
      this.vx += f * 3;
    } else if (w.id === 'drill') {
      if (this.grounded) game.fx.dust(x, y, 8);
    } else if (w.id === 'hook') {
      game.fx.whip(this, f, w.reach, 0x8796a5, 0xdfe8ee);
    } else if (w.id === 'flail') {
      game.fx.whip(this, f, w.reach, 0x8796a5, 0x7c6cff);
      game.fx.slash(x, y + 1.0, f, 0x7c6cff, 4.1, 1.5, -0.35, 0.22);
      if (this.grounded) game.fx.ring(x + f * 3.6, y + 0.06, 0x7c6cff, 1.4, 0.3, true);
    } else if (w.id === 'trident') {
      game.fx.slash(x, y + 1.15, f, 0x2f9dff, 4.3, 0.22, -0.22, 0.2);
      for (let i = 0; i < 16; i++) game.fx.particle({ x: x + f * rand(1.5, 4), y: y + 1.15 + rand(-0.4, 0.4), z: 0.4, vx: f * rand(2, 8), vy: rand(-1, 3), g: 9, size: rand(0.07, 0.15), life: 0.4, color: i % 2 ? 0x9fd6ff : 0x2f9dff });
    } else if (w.id === 'flame') {
      Sfx.noise(900, 0.5, 0.45, 'bandpass');
    } else if (w.id === 'vine') {
      game.fx.whip(this, f, w.reach, 0x3fae3a, 0x8df06a);
    } else if (w.id === 'shotgun') {
      const s = w.shot;
      for (let i = 0; i < w.pellets; i++) game.shoot({ from: this, w, x: x + f * 1.2, y: y + 1.35, vx: f * s.speed, vy: (i - (w.pellets - 1) / 2) * w.spread });
      this.vx -= f * 7;
      game.fx.burst(x + f * 1.5, y + 1.35, 16, [0xffffff, 0xffd76a, 0xff8a1f], 9, { size: 0.14, life: 0.25 });
      game.fx.ball(x + f * 1.5, y + 1.35, 0xffd76a, 0.6, 0.1);
      game.fx.shake = Math.max(game.fx.shake, 0.25);
      Sfx.noise(1200, 0.25, 0.9); Sfx.tone('sine', 160, 40, 0.18, 0.6);
    } else if (w.id === 'pan') {
      game.fx.slash(x, y + 1.1, f, 0xffe9a8, 2.1, 1.9, -0.7, 0.18);
    } else {
      const s = w.shot;
      game.shoot({ from: this, w, x: x + f * 0.9, y: y + 1.3, vx: f * s.speed, vy: s.up });
      this.reload = w.cool - w.windup - 0.08;
      game.fx.burst(x + f * 1.1, y + 1.3, 6, [w.color, 0xffffff], 4, { size: 0.09 });
    }
  }

  // ── 애니메이션 ──
  animate(dt, time) {
    const speed = Math.abs(this.vx), p = { ...IDLE };
    let rate = 16;
    if (this.dead) {
      Object.assign(p, { sR: -2.6, eR: -0.3, sL: -2.4, eL: -0.4, lR: -0.3, kR: 0.4, lL: 0.1, kL: 0.2, lean: -0.1 });
    } else if (this.cheer) {
      const b = Math.sin(time * 9);
      Object.assign(p, { sR: -2.9, eR: -0.2 + b * 0.2, sL: -2.9, eL: -0.3 - b * 0.2, hip: Math.abs(b) * 0.12, wrist: 3.0, head: -0.2 });
    } else if (!this.grounded) {
      if (this.vy > 0) Object.assign(p, { lR: -1.1, kR: 1.5, lL: 0.3, kL: 0.7, sL: -2.2, eL: -0.4, lean: 0.12 });
      else Object.assign(p, { lR: -0.5, kR: 0.6, lL: 0.4, kL: 0.5, sL: -2.5, eL: -0.3, sR: -1.1, lean: 0.05 });
    } else if (speed > 1 && this.run) {
      this.phase = (this.phase || 0) + dt * speed * 1.75;
      const s = Math.sin(this.phase), c = Math.cos(this.phase);
      Object.assign(p, {
        lR: s * 0.95 - 0.15, kR: 0.35 + Math.max(0, c) * 1.3, lL: -s * 0.95 - 0.15, kL: 0.35 + Math.max(0, -c) * 1.3,
        sL: s * 0.9, eL: -1.4, sR: -0.5 - s * 0.35, eR: -1.2, lean: 0.3, hip: Math.abs(c) * 0.07,
      });
      rate = 30;
    } else {
      const b = Math.sin(time * 3.4 + this.index * 2);
      p.hip = b * 0.018 - 0.02; p.sR += b * 0.05; p.sL -= b * 0.05;
    }
    if (this.canAct === false && !this.dead) Object.assign(p, { lean: -0.45, head: -0.35, sR: 0.3, sL: -1.7, eL: -0.3, lR: -0.6 });
    if (this.shock > 0) p.lean += Math.sin(time * 70) * 0.12;
    if (this.attack && this.weapon) {
      const t = this.attack.t, w = this.weapon;
      let [wind, strike] = SWINGS[w.id] || SWINGS[w.anim];
      if (w.id === 'fist') {
        if (this.combo === 2 || this.attack.upper) [wind, strike] = SWINGS.upper;
      }
      if ((w.id === 'fist' || w.id === 'claw' || w.both) && this.punches % 2 || w.id === 'dual' && t > w.windup + w.active / 2) { wind = mirror(wind); strike = mirror(strike); }
      if (t < w.windup) { Object.assign(p, wind); rate = 1.6 / w.windup + 12; }
      else if (t < w.windup + w.active + 0.12) { Object.assign(p, strike); rate = 42; }
    }
    const k = 1 - Math.exp(-rate * dt), P = this.pose, J = this.J;
    for (const key in p) P[key] += (p[key] - P[key]) * k;
    J.hip.position.y = 0.96 + P.hip;
    J.torso.rotation.x = P.lean;
    J.head.rotation.x = P.head - P.lean * 0.5;
    for (const key of ['sR', 'eR', 'sL', 'eL', 'lR', 'kR', 'lL', 'kL']) J[key].rotation.x = P[key];
    J.hand.rotation.x = P.wrist;
    if (this.attack && (this.weapon.id === 'bo' || this.weapon.id === 'moon') && this.attack.t < this.weapon.windup + this.weapon.active) J.hand.rotation.x += this.attack.t * 34;
    // 채찍은 휘두르는 동안 감긴 줄을 숨김
    if (this.weapon && this.weapon.id === 'whip') this.model.children.forEach((c, i) => { if (i > 1) c.visible = !(this.attack && this.attack.fx && this.attack.t < this.weapon.windup + 0.28); });
    if (this.model) this.model.visible = !((this.weapon.id === 'bomb' || this.weapon.id === 'boomerang' || this.weapon.id === 'mine' || this.weapon.hide) && this.reload > 0);
    if (this.model && this.weapon.id === 'drill') this.model.rotation.y = this.attack ? time * 40 : 0;

    // 카메라 쪽으로 살짝 튼 옆모습
    const yaw = this.facing * (Math.PI / 2 - 0.45);
    this.root.rotation.y += (yaw - this.root.rotation.y) * (1 - Math.exp(-20 * dt));
    this.sink = (this.sink || 0) + ((this.buried > 0 ? 0.95 : 0) - (this.sink || 0)) * (1 - Math.exp(-30 * dt));   // 박히면 허리까지 땅속
    this.root.position.set(this.x, this.y - this.sink, 0);
    const sq = this.squash / 0.12 * 0.16;
    this.size = (this.size || 1) + ((this.small > 0 ? 0.6 : 1) - (this.size || 1)) * Math.min(1, dt * 12);
    this.root.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6).multiplyScalar(this.size);
    const lie = this.dead ? -Math.PI / 2 : 0;
    this.tilt.rotation.x += (lie - this.tilt.rotation.x) * (1 - Math.exp(-7 * dt));
    this.tilt.position.y = -this.tilt.rotation.x / (Math.PI / 2) * 0.16;
    if (this.weapon && this.weapon.pose) this.weapon.pose(this, time);
    this.root.visible = !this.hidden && !(this.invuln > 0 && Math.floor(time * 16) % 2);

    const m = this.body;
    m.color.copy(this.color);
    if (this.ice > 0) m.color.lerp(new THREE.Color(0xe2fbff), 0.85);
    else if (this.slow > 0) m.color.lerp(new THREE.Color(0x8fe6ff), 0.6);
    if (this.dead) m.color.multiplyScalar(0.7);
    m.emissive.setHex(this.flash > 0 ? 0xffffff : this.burn > 0 ? 0x7a1c00 : this.shock > 0 ? 0x6b5c00 : this.poison > 0 ? 0x1f4a00 : this.float > 0 ? 0x003a6b : this.vuln > 0 ? 0x2a1f70 : 0);
  }
}
