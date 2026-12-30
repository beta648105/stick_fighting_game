// ── 파티클, 충격파, 번개, 데미지 숫자, 효과음 ──
const rand = (a, b) => a + Math.random() * (b - a);

const Sfx = {
  ctx: null, muted: false,
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.35;
      this.out.connect(this.ctx.destination);
      const n = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, n, n);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  env(vol, dur, delay) {
    const g = this.ctx.createGain(), t = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    g.connect(this.out);
    return [g, t];
  },
  tone(type, f0, f1, dur, vol = 0.5, delay = 0) {
    if (!this.ctx || this.muted) return;
    const [g, t] = this.env(vol, dur, delay), o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(g); o.start(t); o.stop(t + dur);
  },
  noise(freq, dur, vol = 0.5, type = 'lowpass') {
    if (!this.ctx || this.muted) return;
    const [g, t] = this.env(vol, dur, 0), s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq;
    s.connect(f); f.connect(g); s.start(t, Math.random() * 0.3); s.stop(t + dur);
  },
  swing(id) {
    if (id === 'staff') this.tone('sine', 300, 900, 0.2, 0.35);
    else if (id === 'bow') { this.tone('triangle', 900, 250, 0.09, 0.4); this.noise(4000, 0.1, 0.2, 'highpass'); }
    else this.noise(id === 'hammer' ? 700 : 2200, 0.14, 0.35, 'bandpass');
  },
  // 고무 닭: 꼬꼬댁
  cluck() {
    const p = rand(0.9, 1.15);
    this.tone('sawtooth', 620 * p, 760 * p, 0.06, 0.4); this.tone('sawtooth', 640 * p, 780 * p, 0.06, 0.4, 0.09);
    this.tone('sawtooth', 700 * p, 1500 * p, 0.09, 0.5, 0.18); this.tone('sawtooth', 1500 * p, 620 * p, 0.24, 0.5, 0.27);
    this.tone('square', 1400 * p, 2900 * p, 0.09, 0.12, 0.18); this.tone('square', 2900 * p, 1200 * p, 0.2, 0.12, 0.27);
  },
  hit(id) {
    if (id === 'chicken') { this.cluck(); this.noise(1500, 0.08, 0.35); return; }
    if (id === 'toy') this.tone('square', 900, 1700, 0.09, 0.3);
    this.tone('square', 190, 55, 0.12, 0.4);
    this.noise(1500, 0.1, 0.6);
    if (id === 'sword') this.noise(900, 0.35, 0.4, 'bandpass');
    if (id === 'hammer') { this.tone('sawtooth', 1400, 60, 0.3, 0.35); this.noise(5000, 0.25, 0.35, 'highpass'); }
    if (id === 'dagger') this.tone('sine', 420, 840, 0.16, 0.3, 0.05);
    if (id === 'bow') this.tone('triangle', 2400, 1300, 0.22, 0.35);
    if (id === 'staff') this.tone('sine', 700, 90, 0.3, 0.5);
    if (id === 'spear') this.noise(3000, 0.35, 0.4, 'bandpass');
    if (id === 'upper') this.tone('square', 200, 900, 0.25, 0.35);
    if (id === 'axe') this.tone('sawtooth', 120, 40, 0.25, 0.5);
    if (id === 'scythe') this.tone('sine', 1100, 160, 0.28, 0.4);
    if (id === 'katana') this.tone('triangle', 3200, 2200, 0.25, 0.3);
    if (id === 'pan') { this.tone('triangle', 1150, 1120, 0.6, 0.55); this.tone('sine', 1730, 1700, 0.4, 0.3); }
    if (id === 'boomerang') this.tone('triangle', 500, 300, 0.12, 0.4);
    if (id === 'blowgun') this.tone('sine', 300, 180, 0.12, 0.3);
  },
  boom() { this.noise(500, 0.5, 1); this.tone('sine', 130, 30, 0.4, 0.8); },
  thunder() { this.noise(6000, 0.12, 0.7, 'highpass'); this.noise(380, 0.7, 1); this.tone('sawtooth', 900, 40, 0.35, 0.4); },
  crack() { this.noise(3500, 0.07, 0.9, 'highpass'); this.tone('square', 1800, 200, 0.06, 0.3); },
  roar(f = 90) { this.tone('sawtooth', f * 1.6, f * 0.5, 0.9, 0.6); this.noise(420, 0.9, 0.8); },
  alarm() { this.tone('square', 660, 640, 0.09, 0.14); this.tone('square', 660, 640, 0.09, 0.14, 0.14); },
  heal() { [523, 784, 1047].forEach((f, i) => this.tone('sine', f, f, 0.2, 0.3, i * 0.08)); },
  clang() { this.tone('triangle', 1900, 1850, 0.4, 0.5); this.tone('square', 2700, 2600, 0.08, 0.2); },
  homer() { this.tone('square', 1400, 1300, 0.06, 0.5); [784, 1047, 1319].forEach((f, i) => this.tone('square', f, f, 0.12, 0.2, 0.08 + i * 0.07)); },
  jump() { this.tone('sine', 280, 520, 0.1, 0.18); },
  tick() { this.tone('square', 520, 520, 0.05, 0.14); },
  ok() { this.tone('square', 520, 520, 0.07, 0.2); this.tone('square', 780, 780, 0.12, 0.2, 0.07); },
  bell() { this.tone('triangle', 880, 860, 0.7, 0.5); },
  ko() { this.tone('sawtooth', 500, 40, 0.8, 0.5); this.noise(700, 0.6, 0.8); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.22, 0.22, i * 0.13)); },
};

class FX {
  constructor(scene) {
    this.scene = scene;
    this.max = 900;
    this.parts = [];
    this.temps = [];
    this.shake = 0;
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), this.max);
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.dummy = new THREE.Object3D();
    this.numbers = document.getElementById('numbers');
  }

  particle(o) {
    if (this.parts.length >= this.max) this.parts.shift();
    this.parts.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, size: 0.12, life: 0.5, t: 0, spin: rand(0, 6), ...o, color: new THREE.Color(o.color) });
  }
  burst(x, y, n, colors, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), s = rand(0.3, 1) * speed;
      this.particle({
        x, y, z: rand(-0.2, 0.5), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(-0.3, 0.3) * speed,
        g: 12, drag: 2, life: rand(0.25, 0.6), color: colors[i % colors.length], ...o, size: rand(0.6, 1.2) * (o.size || 0.13),
      });
    }
  }
  dust(x, y, n = 6) {
    for (let i = 0; i < n; i++)
      this.particle({ x: x + rand(-0.3, 0.3), y: y + 0.1, z: rand(-0.3, 0.4), vx: rand(-3, 3), vy: rand(0.3, 1.6), drag: 4, size: rand(0.08, 0.18), life: rand(0.25, 0.45), color: 0xf2eee0 });
  }

  // 잠깐 나타났다 사라지는 메쉬. update(진행도 0~1, 메쉬)
  temp(mesh, life, update) {
    this.scene.add(mesh);
    update(0, mesh);
    this.temps.push({ mesh, life, t: 0, update });
  }
  ring(x, y, color, size, life = 0.35, flat = false) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40), glow(color, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(x, y, flat ? 0 : 0.6);
    if (flat) m.rotation.x = -Math.PI / 2;
    this.temp(m, life, (k, o) => { o.scale.setScalar(size * (0.15 + 0.85 * (1 - (1 - k) ** 3))); o.material.opacity = 1 - k; });
  }
  ball(x, y, color, size, life) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), glow(color, { transparent: true, depthWrite: false }));
    m.position.set(x, y, 0.2);
    this.temp(m, life, (k, o) => { o.scale.setScalar(size * (0.3 + 0.7 * Math.sqrt(k))); o.material.opacity = 1 - k * k; });
  }
  // 베리어: 주인을 따라다니는 하늘색 구. 처음 짧은 순간(카운터 타이밍)은 하얗게 빛남
  barrier(owner) {
    const b = owner.weapon.barrier, atk = owner.attack, g = new THREE.SphereGeometry(1, 28, 20);
    for (const [size, op, side] of [[1, 0.3, THREE.FrontSide], [1.05, 0.55, THREE.BackSide]]) {
      const m = new THREE.Mesh(side === THREE.FrontSide ? g : g.clone(), glow(0x6fd6ff, { transparent: true, side, depthWrite: false }));
      this.temp(m, b.time, (k, o) => {
        const t = k * b.time;
        o.visible = owner.attack === atk && !!owner.bubble && !owner.hidden;
        o.position.set(owner.x, owner.y + 1.05, 0);
        o.scale.setScalar(b.radius * size * (Math.min(1, 0.25 + t * 7) + Math.sin(t * 26) * 0.015));
        o.material.color.setHex(t < b.perfect ? 0xe8faff : 0x6fd6ff);
        o.material.opacity = op * (k > 0.85 ? (1 - k) / 0.15 : 1);
      });
    }
  }
  slash(x, y, facing, color, radius, from, to, life = 0.2) {
    const n = 26, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const a = from + (to - from) * i / n, w = 0.5 * Math.sin(Math.PI * Math.min(1, i / n * 0.92 + 0.04));
      const r = radius * (1 - w);
      pos.push(Math.cos(a) * radius, Math.sin(a) * radius, 0, Math.cos(a) * r, Math.sin(a) * r, 0);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, glow(color, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(x, y, 0.55);
    m.scale.x = facing;
    this.temp(m, life, (k, o) => {
      const start = Math.floor(Math.max(0, k * 1.6 - 0.6) * n), end = Math.ceil(Math.min(1, k * 3 + 0.2) * n);
      geo.setDrawRange(start * 6, Math.max(0, end - start) * 6);
      o.material.opacity = 0.75 * (1 - k * k);
    });
  }
  bolt(x, y, h = 10, w = 0.2) {
    const pos = [], idx = [], n = 9;
    for (let i = 0; i <= n; i++) {
      const ox = i === 0 ? 0 : rand(-0.6, 0.6) * Math.min(1, h / 5), ww = w * (0.6 + i / n * 0.6);
      pos.push(ox - ww, h * i / n, 0, ox + ww, h * i / n, 0);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, glow(0xfff6a8, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(x, y, 0.5);
    this.temp(m, 0.22, (k, o) => { o.material.opacity = k < 0.3 || k > 0.45 ? 1 - k : 0.2; });
  }
  number(text, x, y, cls, camera) {
    if (this.numbers.childElementCount > 40) return;
    const v = new THREE.Vector3(x + rand(-0.3, 0.3), y, 0).project(camera);
    const el = document.createElement('div');
    el.className = 'num ' + cls;
    el.textContent = text;
    el.style.left = (v.x + 1) * 50 + '%';
    el.style.top = (1 - v.y) * 50 + '%';
    this.numbers.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  // 무기별 타격 이펙트
  impact(w, x, y, attacker) {
    this.spark(w.id, x, y, Math.sign(x - attacker.x) || 1);   // 무기별 고유 모양 (sparks.js)
    if (w.id === 'sword') {
      this.burst(x, y, 26, [0xffd76a, 0xff8a1f, 0xff4a12], 9, { g: -6, size: 0.17 });
      this.ring(x, y, 0xff8a1f, 1.6);
    } else if (w.id === 'hammer') {
      this.bolt(x, y - 1, 11, 0.22); this.bolt(x + 0.4, y - 1, 8, 0.1); this.bolt(x - 0.5, y - 1, 9, 0.08);
      this.burst(x, y, 30, [0xffffff, 0xffe14a, 0xbfe9ff], 14, { size: 0.12, g: 4 });
      this.ring(x, y, 0xffe14a, 2.6);
    } else if (w.id === 'dagger') {
      for (let i = 0; i < 14; i++)
        this.particle({ x, y, z: 0.3, vx: rand(-7, 7), vy: rand(-3, 7), size: rand(0.07, 0.14), life: 0.75, color: i % 3 ? 0xff2f55 : 0xff9fb0, seek: attacker });
      this.ring(x, y, 0xff2f55, 1.1, 0.22);
    } else if (w.id === 'bow') {
      this.burst(x, y, 24, [0xffffff, 0x9fecff, 0x53c5f0], 8, { size: 0.16, g: 18 });
      this.ring(x, y, 0xbff2ff, 1.5);
    } else if (w.id === 'staff') {
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * Math.PI * 2;
        this.particle({ x: x + Math.cos(a) * 2, y: y + Math.sin(a) * 2, z: 0.3, vx: -Math.cos(a) * 7, vy: -Math.sin(a) * 7, size: 0.13, life: 0.3, color: i % 2 ? 0x1fe0a4 : 0xc8fff0 });
      }
      this.ball(x, y, 0x1fe0a4, 0.9, 0.25);
    } else if (w.id === 'bo') {
      this.burst(x, y, 11, [0xffb43c, 0xffffff], 8, { size: 0.12 });
      this.ring(x, y, 0xffb43c, 1.1, 0.18);
    } else if (w.id === 'whip') {
      const far = Math.min(1, Math.abs(x - attacker.x) / w.reach);
      this.burst(x, y, 8 + Math.round(far * 18), [0xffffff, 0xffc27a, 0xe0843a], 5 + far * 8, { size: 0.12 });
      this.ring(x, y, 0xffc27a, 0.8 + far * 1.4);
    } else if (w.id === 'storm') {
      this.burst(x, y, 28, [0xffffff, 0x9fd8ff, 0x4db4ff], 13, { size: 0.13, g: 3 });
      this.ring(x, y, 0x4db4ff, 2.2);
    } else if (w.id === 'spear') {
      const f = Math.sign(x - attacker.x) || 1;
      for (let i = 0; i < 26; i++) this.particle({ x, y: y + rand(-0.8, 0.8), z: 0.4, vx: f * rand(8, 24), vy: rand(-2, 3), drag: 3, size: rand(0.07, 0.15), life: 0.45, color: i % 2 ? 0xffffff : 0x8ff0ff });
      this.ring(x, y, 0x8ff0ff, 2);
    } else if (w.id === 'fist') {
      this.burst(x, y, 12, [0xffffff, 0xffd76a, 0xff5a36], 8, { size: 0.11 });
      this.ring(x, y, 0xffd76a, 0.9, 0.18);
    } else if (w.id === 'axe') {
      this.burst(x, y, 24, [0xd3221a, 0xff7a5c, 0x5a120c], 11, { size: 0.17 });
      this.ring(x, y, 0xd3221a, 1.9);
    } else if (w.id === 'scythe') {
      this.burst(x, y, 22, [0x1c2348, 0x3d4f9f, 0x7f97ff], 7, { size: 0.19, g: -3 });
    } else if (w.id === 'katana') {
      this.burst(x, y, 30, [0xff9ccc, 0xffc7e2, 0xffffff], 8, { size: 0.13, g: 4, life: 0.8 });
      this.slash(x - 0.2, y, 1, 0xffffff, 1.5, 2.4, -0.5, 0.16);
    } else if (w.id === 'pan') {
      this.burst(x, y + 0.6, 14, [0xffe14a, 0xffffff], 9, { size: 0.15 });
      this.ring(x, y + 0.5, 0xffe9a8, 1.8); this.ring(x, y + 0.5, 0xffffff, 1.1, 0.25);
    } else if (w.id === 'boomerang') {
      this.burst(x, y, 14, [0x3f8cff, 0xffffff], 8, { size: 0.12 });
      this.ring(x, y, 0x3f8cff, 1.2, 0.25);
    } else if (w.id === 'blowgun') {
      this.burst(x, y, 12, [0x8fe02e, 0x4f9a14], 4, { size: 0.13, g: -2 });
    } else if (w.id === 'claw') {
      for (const o of [-0.35, 0, 0.35]) this.slash(x - 0.3 + o, y, 1, 0xff4a68, 1.1, 1.9, -0.4, 0.22);
      this.burst(x, y, 14, [0xc2183c, 0xff4a68], 7, { size: 0.12 });
    } else if (w.id === 'trident') {
      this.burst(x, y, 24, [0xffffff, 0x9fd6ff, 0x2f9dff], 8, { size: 0.15, g: 14 });
      this.ball(x, y, 0x7cc8ff, 1.5, 0.4);
    } else if (w.id === 'vine') {
      for (let i = 0; i < 24; i++) this.particle({ x: x + rand(-0.6, 0.6), y: y - 1.1, z: rand(-0.2, 0.5), vx: rand(-1, 1), vy: rand(2, 7), g: 6, size: rand(0.1, 0.2), life: 0.6, color: i % 3 ? 0x3fae3a : 0x8df06a });
    } else if (w.id === 'drill' || w.id === 'flame' || w.id === 'shotgun') {
      this.burst(x, y, 8, [w.color, 0xffffff], 7, { size: 0.12 });
      this.ring(x, y, w.color, 0.8, 0.16);
    } else if (w.effect !== 'blast') {   // 나머지는 무기 색으로
      this.burst(x, y, 20, [w.color, 0xffffff], 10, { size: 0.14 });
      this.ring(x, y, w.color, 1.8);
    }
  }
  // 폭풍의 쇄도: 떨어질 자리 예고
  warn(x, width, life) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width * 2, 34), glow(0x9fd8ff, { transparent: true, depthWrite: false }));
    m.position.set(x, 6, 0.45);
    this.temp(m, life, (k, o) => { o.scale.x = 1 - k * 0.75; o.material.opacity = 0.1 + k * 0.25; });
  }
  // 위에서 아래까지 한 줄기 천둥. 발판에 가리지 않게 항상 위에 그림
  thunder(x, width) {
    const bottom = Math.abs(x) < STAGE.half ? 0 : -14, h = 26 - bottom, n = Math.round(h / 1.3);
    const xs = Array.from({ length: n + 1 }, (_, i) => i ? rand(-0.45, 0.45) : 0);
    for (const [w, color, life] of [[0.42, 0x4db4ff, 0.34], [0.17, 0xffffff, 0.26]]) {
      const pos = [], idx = [];
      xs.forEach((ox, i) => {
        pos.push(ox - w, bottom + h * i / n, 0, ox + w, bottom + h * i / n, 0);
        if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, glow(color, { transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false }));
      m.position.set(x, 0, 0.5);
      m.renderOrder = color === 0xffffff ? 6 : 5;
      this.temp(m, life, (k, o) => { o.material.opacity = 1 - k * k; o.scale.x = 1 - k * 0.4; });
    }
    if (bottom === 0) { this.ring(x, 0.06, 0x9fd8ff, 2.4, 0.4, true); this.dust(x, 0, 10); this.burst(x, 0.3, 18, [0xffffff, 0x4db4ff], 10, { size: 0.12 }); }
    for (const p of STAGE.platforms) if (p.thin && Math.abs(x - p.x) < p.w / 2) this.burst(x, p.y, 10, [0xffffff, 0x4db4ff], 7, { size: 0.11 });
    this.shake = Math.max(this.shake, 0.4);
  }
  // 채찍: 손에서 일자로 뻗었다가 돌아오는 줄
  whip(owner, f, reach, color = 0x8a4522, tip = 0xffc27a) {
    const n = 26, pos = new Float32Array((n + 1) * 6), idx = [];
    for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, glow(color, { side: THREE.DoubleSide }));
    m.frustumCulled = false;
    this.temp(m, 0.28, (k, o) => {
      const len = (reach - 0.6) * (k < 0.15 ? 0.55 + k * 3 : k < 0.5 ? 1 : 1 - (k - 0.5) * 1.8), wave = 0.05 + Math.max(0, k - 0.4) * 0.9;
      for (let i = 0; i <= n; i++) {
        const t = i / n, y = Math.sin(t * 9 - k * 14) * wave * t, w = 0.075 * (1 - t * 0.65), xx = f * (0.6 + len * t);
        pos.set([xx, y + w, 0, xx, y - w, 0], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
      o.position.set(owner.x, owner.y + 1.35, 0.35);
    });
    const tx = owner.x + f * reach, ty = owner.y + 1.35;
    this.ring(tx, ty, tip, 0.8, 0.2);
    this.burst(tx, ty, 9, [0xffffff, tip], 7, { size: 0.1 });
    Sfx.crack();
  }
  // 회전 봉: 캐릭터를 따라다니는 회전 자국
  spin(owner, r, life) {
    for (const [off, color] of [[0, 0xffb43c], [Math.PI, 0xffe9b0]]) {
      const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 30, 1, 0, 2.3), glow(color, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      const f = owner.facing;
      this.temp(m, life, (k, o) => {
        o.position.set(owner.x, owner.y + 1.15, 0.5);
        o.rotation.z = off - f * k * 19;
        o.material.opacity = 0.7 * (1 - k ** 4);
      });
    }
  }
  // 맵 끝까지 가는 빔
  beam(x, y, f, color, w = 0.32, life = 0.24) {
    for (const [h, c] of [[w, color], [w * 0.4, 0xffffff]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(46, h * 2), glow(c, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.position.set(x + f * 23, y, c === 0xffffff ? 0.62 : 0.6);
      this.temp(m, life, (k, o) => { o.scale.y = 1 - k; o.material.opacity = 1 - k * k; });
    }
    this.burst(x, y, 12, [0xffffff, color], 8, { size: 0.12 });
  }
  // 그림자 낫 순간이동 자국
  smoke(x, y) {
    this.burst(x, y + 1, 20, [0x1c2348, 0x3d4f9f, 0x7f97ff], 5, { size: 0.24, g: -4, life: 0.5 });
  }
  explosion(x, y, r) {
    this.ball(x, y, 0xffffff, r * 0.6, 0.1);
    this.ball(x, y, 0xff8a1f, r, 0.28);
    this.ring(x, y, 0xffd76a, r * 1.5, 0.4);
    this.burst(x, y, 22, [0xffd76a, 0xff8a1f, 0xff4a12], 13, { size: 0.2 });
    this.burst(x, y, 14, [0x55606b, 0x77838e], 5, { g: -4, size: 0.34, life: 0.8 });
    this.shake = Math.max(this.shake, 0.45);
    Sfx.boom();
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const d = this.dummy;
    let n = 0;
    this.parts = this.parts.filter(p => (p.t += dt) < p.life);
    for (const p of this.parts) {
      if (p.seek) {
        const k = p.t / p.life;
        p.x += (p.seek.x - p.x) * k * dt * 14;
        p.y += (p.seek.y + 1.1 - p.y) * k * dt * 14;
      }
      const f = Math.exp(-p.drag * dt);
      p.vx *= f; p.vy = p.vy * f - p.g * dt; p.vz *= f;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.spin + p.t * 6, p.spin, 0);
      d.scale.setScalar(p.size * (1 - (p.t / p.life) ** 2));
      d.updateMatrix();
      this.mesh.setMatrixAt(n, d.matrix);
      this.mesh.setColorAt(n++, p.color);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;

    this.temps = this.temps.filter(e => {
      e.t += dt;
      if (e.t >= e.life) {
        this.scene.remove(e.mesh);
        e.mesh.traverse(o => { if (o.isMesh) o.geometry.dispose(); if (o.material) o.material.dispose(); });   // 모양 조각(Sprite)은 geometry를 같이 씀
        return false;
      }
      e.update(e.t / e.life, e.mesh);
      return true;
    });
  }
}
