// ── 게임 진행: 타이틀 → 무기 선택 → 3판 2선승 → 결과 ──
const $ = id => document.getElementById(id);
const WIN_ROUNDS = 2;
const KEYS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space', 'KeyW'], attack: ['KeyC'], confirm: ['KeyC', 'Space'] },
  // 방향키 + 엔터. 숫자판 8 5 4 6과 숫자판 엔터, 0도 됨
  { left: ['Numpad4', 'ArrowLeft'], right: ['Numpad6', 'ArrowRight'], up: ['Numpad8', 'ArrowUp'], down: ['Numpad5', 'ArrowDown'], jump: ['Numpad8', 'ArrowUp'], attack: ['Enter', 'NumpadEnter', 'Numpad0', 'Digit0'], confirm: ['Enter', 'NumpadEnter', 'Numpad0', 'Digit0'] },
];

// 무기 칸의 랜덤. 둘 다 결정하는 순간 뽑고, 맵을 고르고 경기가 끝날 때까지 그대로 감
const RANDOM_WEAPON = WEAPONS.length;
const weaponName = i => i === RANDOM_WEAPON ? '랜덤' : WEAPONS[i].name;
const anyWeapon = () => WEAPONS[Math.floor(Math.random() * WEAPONS.length)];

// 무기 선택 칸: 종류별로 18개씩 (근거리 3줄, 중거리 1줄, 원거리 2줄)
const COLS = 18;
const PICK_ROWS = ['melee', 'mid', 'ranged'].flatMap(type => {
  const ids = WEAPONS.map((w, i) => i).filter(i => WEAPONS[i].type === type), rows = [];
  if (type === 'mid') ids.push(RANDOM_WEAPON);   // 중거리 줄 끝의 빈자리
  while (ids.length) rows.push(ids.splice(0, COLS));
  return rows;
});

// 1인용에서는 혼자서 양쪽 키를 다 쓸 수 있음
const SOLO_KEYS = Object.fromEntries(Object.keys(KEYS[0]).map(k => [k, [...KEYS[0][k], ...KEYS[1][k]]]));

class Game {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.icons = this.renderIcons();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    this.camPos = new THREE.Vector3(0, 6, 26);
    this.camAim = new THREE.Vector3(0, 3, 0);
    this.updateStage = buildStage(this.scene);
    this.fx = new FX(this.scene);
    this.fighters = [new Fighter(this.scene, 0), new Fighter(this.scene, 1)];
    this.things = []; this.shots = []; this.strikes = []; this.lateHits = []; this.echoes = [];
    this.raid = null; this.stage = 0;
    this.time = 0; this.freeze = 0; this.acc = 0; this.paused = false;
    this.pick = [0, WEAPONS.findIndex(w => w.type === 'ranged')]; this.ready = [false, false];
    this.wins = [0, 0]; this.round = 1;
    this.lag = [100, 100];
    this.solo = false; this.menu = 0; this.page = 'main'; this.kind = 'duel'; this.bot = new Bot();
    this.bpicks = [0, 7]; this.brawl = null;
    this.crown = [0, 0]; this.holder = -1; this.swapT = 0;
    this.rolled = [null, null];   // 랜덤으로 뽑힌 무기
    this.map = this.mapPick = 0;   // 지금 맵, 고른 맵(RANDOM_MAP이면 랜덤)
    this.cup = new Cup(this); this.colors = new ColorPick(this);
    this.buildCards(); this.buildMapCards();
    this.bind();
    this.resize();
    this.setState('title');
    this.last = performance.now();
    requestAnimationFrame(t => this.frame(t));
  }

  renderIcons() {
    const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20), r = this.renderer;
    s.add(new THREE.HemisphereLight(0xffffff, 0x88a0aa, 2.4));
    const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(3, 4, 2); s.add(l);
    cam.position.set(10, 0, 0); cam.lookAt(0, 0, 0);
    r.setPixelRatio(1); r.setSize(140, 140, false);
    return WEAPONS.map(w => {
      const holder = new THREE.Group(), m = buildWeapon(w.id);
      const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      m.position.sub(c); holder.add(m);
      holder.rotation.x = w.id === 'bomb' ? 0.25 : 0.7;
      if (w.id === 'shield') holder.rotation.set(0.2, 0, -1.1);   // 앞면이 보이게
      holder.scale.setScalar(1.75 / Math.max(size.y, size.z));
      s.add(holder); r.render(s, cam); s.remove(holder);
      return r.domElement.toDataURL();
    });
  }

  buildCards() {
    this.cards = WEAPONS.map((w, i) => {
      const el = document.createElement('div');
      el.className = 'card ' + w.type;
      el.innerHTML = `<div class="own"><b class="p1">1P</b><b class="p2">2P</b></div><img src="${this.icons[i]}" alt="">
        <h3>${w.name}</h3>`;
      $(w.type).appendChild(el);
      return el;
    });
    const el = document.createElement('div');
    el.className = 'card any';
    el.innerHTML = '<div class="own"><b class="p1">1P</b><b class="p2">2P</b></div><i>?</i><h3>랜덤</h3>';
    $('mid').appendChild(el); this.cards.push(el);
  }

  bind() {
    this.down = new Set();
    addEventListener('keydown', e => {
      const c = e.code;
      if (e.target.tagName === 'INPUT') return;   // 이름 적는 중
      if (/^(Space|Arrow|Numpad|Tab|Enter)/.test(c)) e.preventDefault();
      if (e.repeat) return;
      this.down.add(c); Sfx.unlock(); this.press(c);
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); if (this.state === 'fight') this.pause(true); });
    addEventListener('resize', () => this.resize());
    $('start').onclick = () => { Sfx.unlock(); Sfx.ok(); this.openMenu('main'); };
    $('menuback').onclick = () => this.menuBack();
    $('selectback').onclick = $('mapback').onclick = $('bpickback').onclick = $('colorback').onclick = () => this.press('Escape');
    $('again').onclick = () => this.startMatch();
    $('change').onclick = () => this.reselect();
    $('resume').onclick = () => this.pause(false);
    $('quit').onclick = () => { this.pause(false); this.reselect(); };
    $('home').onclick = () => { this.pause(false); this.setState('title'); };
  }

  keys(i) {
    if (this.inCup) { const [a, b] = this.cup.sides; return this.cup.sides[i].cpu ? null : a.cpu || b.cpu ? SOLO_KEYS : KEYS[i]; }
    return this.solo ? (i ? null : SOLO_KEYS) : KEYS[i];
  }
  get inCup() { return this.kind === 'cup'; }
  get needWins() { return this.inCup ? this.cup.need : WIN_ROUNDS; }
  who(i) { return this.inCup ? this.cup.name(this.cup.sides[i]) : i && this.solo ? '컴퓨터' : `${i + 1}P`; }
  get raidMode() { return this.kind === 'raid'; }

  // ── 메뉴 ──
  openMenu(page) {
    this.page = page; this.menu = 0;
    const p = this.menuData = menuPage(this, page);
    $('menutitle').textContent = p.title;
    $('menurule').textContent = p.rule || ''; $('menurule').hidden = !p.rule;
    $('modes').replaceChildren(...p.items.map((it, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<kbd>${i + 1}</kbd>${it.img ? `<img src="${it.img}" alt="">` : ''}<span>${it.name}</span>${it.sub ? `<small>${it.sub}</small>` : ''}`;
      b.onclick = () => { Sfx.unlock(); Sfx.ok(); it.go(); };
      b.onmouseenter = () => { this.menu = i; this.updateMenu(); };
      return b;
    }));
    $('modes').classList.toggle('grid', p.cols === 4);
    $('modes').classList.toggle('three', p.cols === 3);
    this.setState('menu');
    if (page === 'rampage' && this.bossPick) this.menu = this.bossPick;
    this.updateMenu();
  }
  updateMenu() { [...$('modes').children].forEach((b, i) => b.classList.toggle('sel', this.menu === i)); }
  menuBack() { Sfx.tick(); if (this.menuData.back) this.openMenu(this.menuData.back); else this.setState('title'); }
  // 무기 다시 고르기. 랜덤 무기전은 고를 무기가 없어서 메뉴로
  reselect() { if (this.inCup) { if (this.state === 'end') this.cup.startPick(); else this.cup.open(); } else if (this.kind === 'random' || this.kind === 'rampage') this.openMenu(this.page); else this.setState(this.kind === 'brawl' ? 'bpick' : 'select'); }

  startCupMode() {
    this.kind = 'cup'; this.solo = false;
    document.body.classList.remove('raid', 'solo');
    document.body.dataset.kind = 'cup';
  }
  leaveCup() { document.body.classList.remove('single'); this.kind = document.body.dataset.kind = 'duel'; this.cup.setSides(null, null); this.fighters.forEach(f => { f.hidden = false; }); $('selecttitle').textContent = '무기를 골라라'; }

  // kind: duel, raid, throne, random, rampage(boss는 고른 보스 번호)
  startGame(kind, solo, boss = 0) {
    this.kind = kind; this.solo = solo; this.bossPick = boss;
    this.stage = 0; this.raidTime = 0;
    document.body.classList.toggle('raid', this.raidMode);
    document.body.dataset.kind = kind;
    $('changetext').textContent = $('quit').textContent = kind === 'rampage' || kind === 'brawl' ? '보스 다시 고르기' : kind === 'random' ? '게임 다시 고르기' : '무기 다시 고르기';
    document.body.classList.toggle('solo', this.solo);
    document.querySelectorAll('.name2, .own .p2').forEach(el => { el.textContent = this.solo ? 'CPU' : '2P'; });
    if (kind === 'brawl') { this.buildBossCards(); this.setState('bpick'); }
    else if (kind === 'rampage') this.startMatch(); else this.setState('colorpick');
  }

  // ── 맵 고르기: 무기를 고른 다음. 둘 중 아무나 고를 수 있고, 뒤에 그 맵이 바로 보임 ──
  buildMapCards() {
    this.mapCards = [...MAPS, { name: '랜덤', sky: ['#ffcf1f', '#f6f2e4', '#8b3dff'] }].map((m, i) => {
      const b = document.createElement('button'), pic = document.createElement('i'), name = document.createElement('span');
      pic.style.background = `linear-gradient(${m.sky})`; pic.textContent = i === RANDOM_MAP ? '?' : i + 1; name.textContent = m.name;
      b.append(pic, name);
      b.onclick = () => { b.blur(); if (this.mapPick === i) this.confirmMap(); else { this.mapPick = i; Sfx.tick(); this.previewMap(); } };
      $('mapcards').appendChild(b);
      return b;
    });
  }
  previewMap() {
    const i = this.mapPick, random = i === RANDOM_MAP;
    this.mapCards.forEach((b, j) => b.classList.toggle('sel', j === i));
    $('mapname').textContent = random ? '랜덤' : MAPS[i].name;
    $('mapdesc').textContent = random ? (this.inCup ? '경기마다 다른 맵이 랜덤으로 나옴' : '8개 중 아무 맵이나 나옴') : MAPS[i].desc;
    this.clearShots();
    STAGE.load(random ? (STAGE.index + 1) % MAPS.length : i);
    this.fighters.forEach((f, j) => f.reset(j ? 6 : -6));
    this.hop = 1.1;
  }
  mapKey(c) {
    const n = this.mapCards.length, d = SOLO_KEYS.left.includes(c) ? n - 1 : SOLO_KEYS.right.includes(c) ? 1 : 0;
    if (d) { this.mapPick = (this.mapPick + d) % n; Sfx.tick(); this.previewMap(); }
    else if (SOLO_KEYS.confirm.includes(c)) this.confirmMap();
  }
  confirmMap() {
    if (this.state !== 'mappick' || this.stateT < 0.4) return;   // 무기 고르던 키 연타 방지
    Sfx.ok();
    if (this.inCup) this.cup.draw(); else this.startMatch();
  }
  mapBack() {
    Sfx.tick();
    if (this.inCup) this.cup.back(); else this.setState(this.kind === 'random' ? 'colorpick' : 'select');
  }

  pause(on) { this.paused = on; $('pause').hidden = !on; }

  // ── 보스 난투: 보스 고르기 ──
  buildBossCards() {
    if (!this.bossCards) {
      const pics = bossIcons(this);
      this.bossCards = BOSSES.map((b, i) => {
        const el = document.createElement('div');
        el.className = 'card';
        el.innerHTML = `<div class="own"><b class="p1">1P</b><b class="p2">2P</b></div><img src="${pics[i]}" alt=""><h3>${b.name}</h3>`;
        $('bosses').appendChild(el);
        return el;
      });
    }
    this.bossCards.forEach(el => { el.querySelector('.p2').textContent = this.solo ? 'CPU' : '2P'; });
  }
  updateBossPick() {
    this.bossCards.forEach((el, i) => [0, 1].forEach(p => {
      el.classList.toggle('on' + (p + 1), this.bpicks[p] === i);
      el.classList.toggle('lock' + (p + 1), this.bpicks[p] === i && this.ready[p]);
    }));
    [0, 1].forEach(p => {
      const box = $('bready' + (p + 1)), k = KITS[this.bpicks[p]];
      box.querySelector('h3').textContent = BOSSES[this.bpicks[p]].name;
      box.querySelector('.atk').textContent = k.atk; box.querySelector('.sp').textContent = k.sp;
      box.querySelector('strong').textContent = this.ready[p] ? '준비 완료' : '고르는 중';
      box.classList.toggle('yes', this.ready[p]);
    });
  }
  bossKey(c) {
    [0, 1].forEach(i => {
      const k = this.keys(i);
      if (!k || this.ready[0] && this.ready[1]) return;
      if (k.confirm.includes(c)) {
        this.ready[i] = !this.ready[i];
        if (this.solo) this.ready[1] = true;
        if (this.ready[i]) Sfx.ok();
        if (this.ready[0] && this.ready[1]) this.timer = 1;
      } else if (!this.ready[i]) {
        const d = k.left.includes(c) ? 7 : k.right.includes(c) ? 1 : k.up.includes(c) || k.down.includes(c) ? 4 : 0;
        if (!d) return;
        this.bpicks[i] = (this.bpicks[i] + d) % 8; Sfx.tick();
      }
      this.updateBossPick();
    });
  }

  press(c) {
    if (c === 'KeyM') { Sfx.muted = !Sfx.muted; return; }
    if (c === 'Escape') {
      if (this.state === 'menu') this.menuBack();
      else if (this.state === 'mappick') this.mapBack();
      else if (this.state === 'cupsetup') { this.cup.save(); Sfx.tick(); this.openMenu('other'); }
      else if (this.inCup && this.state === 'select') { if (!this.ready[0]) { Sfx.tick(); this.cup.back(); } }
      else if (this.ready[0] && this.ready[1] && ['select', 'bpick', 'colorpick'].includes(this.state)) return;
      else if (this.state === 'select') { Sfx.tick(); this.setState('colorpick'); }
      else if (this.state === 'bpick' || this.state === 'colorpick') this.openMenu(this.page);
      else if (this.paused || ['count', 'fight', 'bracket'].includes(this.state)) this.pause(!this.paused);
      return;
    }
    if (this.paused) return;
    if (this.state === 'title') {
      if (['Space', 'Enter', 'NumpadEnter', 'KeyC', 'Numpad0', 'Digit0'].includes(c)) $('start').onclick();
    } else if (this.state === 'menu') {
      const items = this.menuData.items, n = items.length, d = /^(Digit|Numpad)([1-9])$/.exec(c);
      if (['KeyA', 'ArrowLeft', 'Numpad4', 'KeyD', 'ArrowRight', 'Numpad6'].includes(c)) {
        this.menu = (this.menu + (['KeyD', 'ArrowRight', 'Numpad6'].includes(c) ? 1 : n - 1)) % n; this.updateMenu(); Sfx.tick();
      } else if (this.menuData.cols && ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'Numpad8', 'Numpad5'].includes(c)) {
        this.menu = (this.menu + this.menuData.cols) % n; this.updateMenu(); Sfx.tick();   // 두 줄이라 위아래가 같음
      } else if (d && items[d[2] - 1]) { Sfx.ok(); items[d[2] - 1].go(); }
      else if (['Space', 'Enter', 'NumpadEnter', 'KeyC', 'Numpad0', 'Digit0'].includes(c)) { Sfx.ok(); items[this.menu].go(); }
    } else if (this.state === 'cupsetup') {
      if (SOLO_KEYS.left.includes(c)) this.cup.resize(-1);
      else if (SOLO_KEYS.right.includes(c)) this.cup.resize(1);
      else if (['Space', 'Enter', 'NumpadEnter', 'KeyC'].includes(c)) $('cupstart').onclick();
    } else if (this.state === 'colorpick') this.colors.key(c);
    else if (this.state === 'mappick') this.mapKey(c);
    else if (this.state === 'bracket') { if (['Space', 'Enter', 'NumpadEnter', 'KeyC'].includes(c)) this.cup.play(); }
    else if (this.state === 'select' && this.inCup) this.cup.pickKey(c);
    else if (this.state === 'select') this.selectKey(c);
    else if (this.state === 'bpick') this.bossKey(c);
    else if (this.brawl && this.state === 'fight') this.brawl.sides.forEach((s, i) => {
      const k = s.cpu ? null : this.keys(i);
      if (k && k.jump.includes(c)) s.jump = 0.13;
      if (k && k.attack.includes(c)) s.atk = 0.2;
    });
    else if (this.ramp) {
      if (this.state === 'fight') { if (SOLO_KEYS.jump.includes(c)) this.ramp.jump = 0.13; if (SOLO_KEYS.attack.includes(c)) this.ramp.atk = 0.2; }
      else if (this.state === 'end') { if (c === 'KeyR') this.startMatch(); if (c === 'KeyT') this.reselect(); }
    } else if (this.state === 'fight') {
      this.fighters.forEach((f, i) => {
        const k = this.keys(i);
        if (!k) return;
        if (k.jump.includes(c)) f.jumpBuf = 0.13;
        if (k.attack.includes(c)) f.atkBuf = 0.16;
        if (k.down.includes(c) && f.grounded && f.thin) f.drop = 0.2;
      });
    } else if (this.state === 'end') {
      if (c === 'KeyR') this.startMatch();
      if (c === 'KeyT') this.reselect();   // 엔터는 2P 공격키라서 제외
    }
  }

  selectKey(c) {
    [0, 1].forEach(i => {
      const k = this.keys(i);
      if (!k) return;
      if (k.confirm.includes(c)) {
        if (this.ready[0] && this.ready[1]) return;
        this.ready[i] = !this.ready[i];
        if (this.solo) { this.ready[1] = true; this.fighters[1].atkBuf = 0.2; }   // 컴퓨터는 지금 멈춘 무기로 결정
        if (this.ready[i]) { this.fighters[i].atkBuf = 0.2; Sfx.ok(); }
        if (this.ready[0] && this.ready[1]) { this.timer = 1.1; this.rolled = this.pick.map(p => p === RANDOM_WEAPON ? anyWeapon() : null); }
        this.updateSelect();
        return;
      }
      if (!this.ready[i]) this.moveCursor(i, k, c);
    });
  }
  moveCursor(i, k, c) {
    const R = PICK_ROWS.length;
    let row = PICK_ROWS.findIndex(r => r.includes(this.pick[i])), col = PICK_ROWS[row].indexOf(this.pick[i]);
    const n = PICK_ROWS[row].length;
    if (k.left.includes(c)) col = (col + n - 1) % n;
    else if (k.right.includes(c)) col = (col + 1) % n;
    else if (k.up.includes(c)) row = (row + R - 1) % R;
    else if (k.down.includes(c)) row = (row + 1) % R;
    else return;
    this.pick[i] = PICK_ROWS[row][Math.min(col, PICK_ROWS[row].length - 1)];
    Sfx.tick();
    this.updateSelect();
  }

  updateSelect() {
    this.cards.forEach((el, i) => [0, 1].forEach(p => {
      const on = this.pick[p] === i && !(p && this.inCup);   // 토너먼트는 한 명씩 고름
      el.classList.toggle('on' + (p + 1), on);
      el.classList.toggle('lock' + (p + 1), on && this.ready[p]);
    }));
    [0, 1].forEach(p => {
      const any = this.pick[p] === RANDOM_WEAPON, box = $('ready' + (p + 1));
      const w = !any ? WEAPONS[this.pick[p]] : this.rolled[p] || { name: '랜덤', desc: this.inCup ? '경기마다 새로 뽑음' : '둘 다 결정하면 뽑음!', dmg: '?', speedLabel: '?' };
      this.fighters[p].setWeapon(any ? this.rolled[p] || anyWeapon() : w);
      box.querySelector('h3').textContent = w.name;
      box.querySelector('p').textContent = w.desc;
      box.querySelector('.dmg').textContent = w.dmgLabel || w.dmg;
      box.querySelector('.spd').textContent = w.speedLabel;
      $('ready' + (p + 1)).classList.toggle('yes', this.ready[p]);
      $('ready' + (p + 1)).querySelector('strong').textContent = this.ready[p] ? '준비 완료' : '고르는 중';
    });
  }

  setState(s) {
    this.state = s;
    this.stateT = 0;
    document.body.dataset.state = s;
    if (this.inCup && (s === 'title' || s === 'menu')) this.leaveCup();
    if (['title', 'menu', 'bpick'].includes(s)) this.colors.reset();   // 고른 색은 그 게임 안에서만
    if (['title', 'select', 'menu', 'bpick', 'cupsetup', 'bracket', 'mappick', 'colorpick'].includes(s)) {
      if (s !== 'mappick' && STAGE.index) STAGE.load(0);
      this.hop = 0;
      this.ready = [false, false];
      if (s !== 'mappick') this.rolled = [null, null];
      this.clearShots(); this.endRaid();
      STAGE.showThrone(false);
      const x = s === 'select' || s === 'colorpick' ? 3 : 7.6;
      this.fighters.forEach((f, i) => f.reset(i ? x : -x));
      if (s !== 'mappick') this.updateSelect();
      if (s === 'bpick') this.updateBossPick();
      if (s === 'colorpick') this.colors.draw();
      if (s === 'mappick') { this.banner(''); this.previewMap(); }
    }
  }

  startMatch() { if (this.inCup && this.state === 'end') return this.cup.draw(); this.map = this.inCup ? this.cup.cur.map : usesMaps(this.kind) ? resolveMap(this.mapPick) : 0;
    this.fighters.forEach((f, i) => f.setWeapon(this.pick[i] === RANDOM_WEAPON ? this.rolled[i] || anyWeapon() : WEAPONS[this.pick[i]]));
    this.rolled = [null, null];   // "한 번 더"를 누르면 새로 뽑음
    this.wins = [0, 0]; this.round = 1; this.startRound(); }
  endRaid() {
    if (this.raid) { this.raid.dispose(); this.raid = null; }
    if (this.ramp) { this.ramp.dispose(); this.ramp = null; }
    if (this.brawl) { this.brawl.dispose(); this.brawl = null; }
  }

  // 보스 되기 시작
  startRampage() {
    this.clearShots(); this.endRaid();
    this.fighters.forEach(f => { f.reset(0); f.root.visible = false; });
    this.ramp = new Rampage(this, this.bossPick);
    $('tip').textContent = `C  ${this.ramp.kit.atk}   ·   S  ${this.ramp.kit.sp}   ·   Space  ${this.ramp.kit.flaps > 5 ? '날기' : '점프'}`;
    $('againtext').textContent = '한 번 더';
    this.setState('count'); this.banner(BOSSES[this.bossPick].name, 'boss'); Sfx.roar(80);
  }
  rampEnd() {
    const r = this.ramp;
    this.winner = -1;
    $('winner').textContent = `${r.count}마리!`; $('winner').className = 'p1';
    $('score').textContent = r.record ? (r.best ? `신기록! 예전 최고 ${r.best}마리` : '첫 기록!') : `최고 기록 ${r.best}마리`;
    if (r.record) Sfx.win();
    this.setState('end'); this.banner('');
  }

  // 레이드: 스테이지 시작. 매번 체력은 가득 참
  startStage() {
    this.clearShots(); this.endRaid();
    this.raid = new Raid(this, this.stage);
    this.fighters.forEach((f, i) => { f.reset(i ? -3.5 : -6.5); f.facing = 1; });
    this.lag = [100, 100];
    this.bot.reset();
    [0, 1].forEach(i => { $('wname' + (i + 1)).textContent = this.fighters[i].weapon.name; });
    $('tip').textContent = this.raid.boss.def.tip;
    this.setState('count');
    this.banner(this.raid.boss.def.name, 'boss'); Sfx.roar(80);
  }
  raidEnd(won) {
    const boss = this.raid.boss, t = Math.round(this.raidTime);
    this.winner = -1;
    $('winner').textContent = won ? '레이드 성공!' : '레이드 실패';
    $('winner').className = won ? 'p1' : 'lose';
    $('score').textContent = won ? `보스 ${BOSSES.length}마리 모두 처치 · ${Math.floor(t / 60)}분 ${t % 60}초` : `스테이지 ${this.stage + 1} ${boss.def.name} · 보스 체력 ${Math.ceil(boss.hp / boss.max * 100)}% 남음`;
    $('againtext').textContent = won ? '처음부터 다시' : '이 스테이지 다시 도전';
    if (won) { this.stage = 0; this.raidTime = 0; Sfx.win(); this.fighters.forEach(f => { f.cheer = !f.dead; }); }
    this.setState('end'); this.banner('');
  }

  startRound() {
    STAGE.load(this.map);
    $('tip').textContent = this.map ? `${MAPS[this.map].name}  ·  ${MAPS[this.map].desc}` : '';
    if (this.raidMode) return this.startStage();
    if (this.kind === 'rampage') return this.startRampage();
    $('againtext').textContent = '같은 무기로 한 번 더';
    this.clearShots();
    this.fighters.forEach((f, i) => f.reset(i ? 6 : -6));
    this.lag = [100, 100];
    this.bot.reset();
    STAGE.showThrone(this.kind === 'throne');
    if (this.kind === 'throne') Throne.start(this);
    if (this.kind === 'random') { RandomWeapons.start(this); $('againtext').textContent = '한 번 더'; }
    if (this.kind === 'brawl') { this.endRaid(); this.brawl = new Brawl(this, this.bpicks); $('againtext').textContent = '같은 보스로 한 번 더'; }
    [0, 1].forEach(i => { $('wname' + (i + 1)).textContent = this.brawl ? BOSSES[this.bpicks[i]].name : this.fighters[i].weapon.name; });
    this.setState('count');
    if (this.kind === 'throne') this.banner('왕좌를 뺏어라!');
    else if (this.inCup && this.round === 1) this.banner(this.cup.roundName(this.cup.cur.r));
    else this.banner(this.wins[0] && this.wins[1] ? '마지막 라운드' : `라운드 ${this.round}`);
  }
  banner(text, cls = '') {
    const b = $('banner');
    b.textContent = text; b.className = '';
    void b.offsetWidth;
    b.className = 'show ' + cls;
  }

  // ── 전투 ──
  hittable(f) { return this.state === 'fight' && !f.dead && f.invuln <= 0; }

  // f가 지금 상대할 적. 레이드에서는 가까운 적 (앞쪽 우선)
  targetOf(f, x = f.x, y = f.y) {
    if (!this.raid) return this.fighters[1 - f.index];
    let best = this.raid.boss, score = Infinity;
    for (const e of this.raid.enemies) {
      if (e.dead) continue;
      const dx = e.x - x, d = Math.max(0, Math.abs(dx) - e.hw) + Math.abs(e.y + e.ht / 2 - y - 1) * 0.6 + (dx * f.facing < -e.hw ? 2 : 0) + (e.immune ? 30 : 0);
      if (d < score) { score = d; best = e; }
    }
    return best;
  }

  damage(f, amount, cls = '') {
    if (this.state !== 'fight' || f.immune) return;
    f.hp = Math.max(0, Math.round((f.hp - amount) * 100) / 100);   // 벌처럼 1보다 작은 데미지도 있음
    this.fx.number(amount, f.x + (f.enemy ? rand(-f.hw, f.hw) * 0.7 : 0), f.y + f.ht + 0.4, cls, this.camera);
  }
  heal(f, amount) {
    const n = Math.min(amount, PHYS.hp - f.hp);
    if (n <= 0 || f.dead) return;
    f.hp += n; this.fx.number('+' + Math.round(n * 10) / 10, f.x, f.y + 2.5, 'heal', this.camera);
  }

  applyHit(h) {
    const { from, to, w } = h;
    let dmg = h.dmg || w.dmg, kx = h.kx ?? w.kx, ky = h.ky ?? w.ky, upper = false;
    const air = !to.grounded;   // 맞기 직전에 공중이었는지
    const whole = d => roundDmg(d, w);
    if (to.bubble && (w.type === 'ranged' || to.parry)) return this.counter(h);
    // 튕김 방패로 막음: 데미지만 조금 받고 효과는 없음
    if (to.guards(h.guardX !== undefined ? h.guardX : from.x)) {
      this.damage(to, whole(dmg * EFFECTS.guard.rate));
      to.vx = h.dir * 4;
      this.fx.ring(h.x, h.y, 0x9ff0e6, 1.3, 0.25); this.fx.burst(h.x, h.y, 12, [0xffffff, 0x9ff0e6], 9, { size: 0.1 });
      this.freeze = Math.max(this.freeze, 0.05);
      Sfx.clang();
      return;
    }
    if (w.power) dmg = w.power(this, h, dmg);
    const homer = w.effect === 'homer' && Math.random() < EFFECTS.homer.chance;
    if (homer) {
      dmg += EFFECTS.homer.dmg; kx = EFFECTS.homer.kx; ky = EFFECTS.homer.ky;
      this.fx.ring(h.x, h.y, 0xffffff, 3.2, 0.4); this.fx.burst(h.x, h.y, 30, [0xffffff, 0xffe14a, 0xff8a1f], 16, { size: 0.16 });
      Sfx.homer();
    }
    if (w.effect === 'backstab' && to.facing === h.dir) {
      dmg = Math.round(dmg * EFFECTS.backstab.rate);
      this.fx.slash(h.x, h.y, h.dir, 0xffffff, 1.6, 1.5, -1.2, 0.22); this.fx.ring(h.x, h.y, 0xb02a48, 1.8);
    }
    if (from.small > 0) dmg = whole(dmg * EFFECTS.shrink.rate);
    if (from.power > 0) dmg = whole(dmg * EFFECTS.power.rate);
    if (to.vuln > 0) dmg = whole(dmg * EFFECTS.vuln.rate);
    if (w.effect === 'rage') dmg = Math.round(dmg * (1 + EFFECTS.rage.bonus * (1 - from.hp / PHYS.hp)));
    if (w.effect === 'combo') {
      upper = from.combo === 2;
      from.combo = upper ? 0 : from.combo + 1;
      if (upper) { dmg += EFFECTS.combo.dmg; ky = EFFECTS.combo.ky; if (from.attack) from.attack.upper = true; }
    }
    if (h.soft) { kx = w.carry ? w.carry + 1 : 1; ky = 1; }
    if (w.effect === 'hook') kx = -Math.min(26, Math.max(0, Math.abs(to.x - from.x) - 1.3) / 0.24);   // 딱 코앞까지   // 연속 타격 중간은 거의 안 밀림
    if (w.farDmg) {   // 채찍: 멀리서 맞을수록 강함
      const near = 1, far = Math.max(0, Math.min(1, (Math.abs(to.x - from.x) - near) / (w.reach - near)));
      dmg = Math.round(dmg + (w.farDmg - dmg) * far);
    }
    if (to.enemy) {   // 보스의 방어, 약점 계산
      dmg = to.takeHit(h, dmg);
      if (dmg <= 0) return;
    }
    // 등 뒤로 순간이동 (상대가 전장 밖에 있으면 안 함)
    const behind = to.x + h.dir * (1.15 + to.hw);
    if (w.effect === 'warp' && !from.dead && to.y > -0.1 && Math.abs(behind) < STAGE.half) {
      this.fx.smoke(from.x, from.y);
      from.x = behind; from.y = to.y; from.vx = 0; from.vy = 0; from.facing = -h.dir;
      this.fx.smoke(from.x, from.y);
      kx = -kx;   // 새 위치에서 멀어지는 쪽으로 밀기
    }
    this.damage(to, dmg, dmg >= 13 ? 'big' : '');
    if (to.enemy) {   // 보스는 안 밀림. 졸병은 조금 밀림
      if (to.light) { to.vx = h.dir * kx * 0.6; to.push = 0.2; }
      if (w.effect === 'hook') from.vx = h.dir * Math.min(24, Math.abs(kx) + 8);   // 큰 적한테는 내가 끌려감
    } else { to.vx = h.dir * kx; to.vy = Math.max(ky, to.vy * 0.3); to.grounded = false; }
    if (to.enemy) { /* 경직 없음 */ } else if (!(to.attack && to.weapon.armor && to.attack.t < to.weapon.windup)) { to.stun = h.stun ?? w.stun; to.attack = null; }
    to.flash = 0.09;
    to.slam = false;
    const smash = w.effect === 'meteor' && (air || !from.grounded);
    const eff = w.effect === 'random' ? EFFECTS.random[Math.floor(Math.random() * EFFECTS.random.length)] : w.effect;
    if (eff === 'burn') { to.burn = EFFECTS.burn.time; to.burnTick = EFFECTS.burn.tick; }
    if (eff === 'slow' || eff === 'foam') to.slow = EFFECTS.slow.time;
    if (w.effect === 'haste') from.haste = EFFECTS.haste.time;
    if (eff === 'bleed') to.bleed = EFFECTS.bleed.time;
    if (eff === 'vuln') to.vuln = EFFECTS.vuln.time;
    if (eff === 'float') to.float = EFFECTS.float.time;
    if (eff === 'shrink') to.small = EFFECTS.shrink.time;
    if (eff === 'slip') to.slip = EFFECTS.slip.time;
    if (to.enemy && ['float', 'slip', 'confuse'].includes(eff)) to.slow = Math.max(to.slow, 1);   // 보스에게는 둔화로
    if (smash) {   // 메테오 스매시: 아래로 내리꽂음 (보스는 느려지기만)
      if (to.enemy) to.slow = Math.max(to.slow, 1);
      else { to.slam = true; to.vx = h.dir * 1.5; to.vy = -EFFECTS.meteor.speed; to.stun = 0.8; to.attack = null; }
      this.fx.ring(h.x, h.y, 0xffffff, 2.8, 0.35); this.fx.slash(h.x - h.dir * 0.8, h.y, h.dir, 0xff5d8f, 2, 1.7, -1.4, 0.25);
      Sfx.homer();
    }
    if (eff === 'echo') this.echoes.push({ t: EFFECTS.echo.delay, to, x: h.x - to.x, y: h.y - to.y, dir: h.dir, w });
    if (eff === 'holy' || eff === 'power') {
      for (const f of this.raid ? this.fighters : [from]) {
        if (f.dead) continue;
        if (eff === 'holy') this.heal(f, EFFECTS.holy.heal); else f.power = EFFECTS.power.time;
        this.fx.ring(f.x, f.y + 0.1, w.color, 1.2, 0.35, true);
      }
    }
    if (eff === 'freeze' && to.shockImmune <= 0) {
      to.frostN++; to.frostT = 3;
      if (to.frostN >= EFFECTS.freeze.stacks) {
        to.frostN = 0; to.shock = to.ice = EFFECTS.freeze.time; to.shockImmune = to.enemy ? 6 : 1.8; to.attack = null;
        this.fx.ball(to.x, to.y + to.ht / 2, 0xbff2ff, to.ht * 0.7, 0.5); this.fx.burst(to.x, to.y + 1, 30, [0xffffff, 0x9beaff], 9, { size: 0.18 });
        Sfx.tone('triangle', 2600, 1500, 0.4, 0.5);
      }
    }
    if (w.effect === 'flame') { if (to.burn <= 0) to.burnTick = EFFECTS.burn.tick; to.burn = Math.max(to.burn, EFFECTS.flame.time); }
    if (eff === 'root' && to.boundImmune <= 0) { to.bound = EFFECTS.root.time; to.boundImmune = EFFECTS.root.immune; }
    if (eff === 'confuse') to.confuse = EFFECTS.confuse.time;
    if (eff === 'poison') {
      if (to.poisonN === 0) to.poisonTick = EFFECTS.poison.tick;
      to.poison = EFFECTS.poison.time;
      to.poisonN = Math.min(EFFECTS.poison.max, to.poisonN + 1);
    }
    if (w.effect === 'shock' && to.shockImmune <= 0) { to.shock = EFFECTS.shock.time; to.shockImmune = EFFECTS.shock.immune * (to.enemy ? 3 : 1); to.attack = null; }
    if (w.effect === 'leech' && from.hp > 0) {
      const heal = Math.min(EFFECTS.leech.heal, PHYS.hp - from.hp);
      if (heal > 0) { from.hp += heal; this.fx.number('+' + Math.round(heal * 10) / 10, from.x, from.y + 2.5, 'heal', this.camera); }
    }
    if (!to.enemy) to.asleep = 0;   // 맞으면 깸
    if (w.onHit) w.onHit(this, h);
    if (w.type !== 'ranged' && !to.enemy && to.weapon.onHurt) to.weapon.onHurt(this, to, h);
    this.fx.impact(w, h.x, h.y, from);
    if (this.hitSound !== this.time) Sfx.hit(upper ? 'upper' : w.id);   // 같은 순간 여러 발이면 소리는 한 번
    this.hitSound = this.time;
    if (upper) this.fx.ring(h.x, h.y, 0xffd76a, 2.4);
    if (this.raid) { this.fx.shake = Math.max(this.fx.shake, 0.08); return; }   // 둘이 계속 때리므로 멈칫 효과는 뺌
    this.freeze = Math.max(this.freeze, w.id === 'hammer' || upper || homer || smash ? 0.11 : w.swarm ? 0 : h.soft ? 0.025 : w.type !== 'ranged' ? 0.055 : 0.03);
    this.fx.shake = Math.max(this.fx.shake, w.id === 'hammer' || homer ? 0.5 : w.type !== 'ranged' && !h.soft ? 0.22 : 0.12);
  }

  // 베리어가 받아친 공격: 때린 사람이 대신 맞음
  counter(h) {
    const { from, to, w } = h, far = w.type === 'ranged', b = to.bubble, dmg = h.dmg || w.dmg;
    this.fx.ring(to.x, to.y + 1.05, 0xffffff, b.radius * 1.2, 0.3);
    this.fx.burst(h.x, h.y, 16, [0xffffff, 0x6fd6ff], 11, { size: 0.14 });
    Sfx.clang();
    if (far && w.beam) this.fx.beam(to.x - h.dir * b.radius, to.y + 1.35, -h.dir, 0x6fd6ff);
    if (far && w.strike && !from.dead) { this.fx.thunder(from.x, w.strike.width); Sfx.thunder(); }
    if (!far) {   // 근접 카운터 성공
      this.fx.number('카운터!', to.x, to.y + to.ht + 0.7, 'block', this.camera);
      this.fx.slash(to.x, to.y + 1.1, -h.dir, 0x6fd6ff, 2.4, 1.9, -0.9, 0.25);
      Sfx.homer();
      if (!this.raid) { this.freeze = Math.max(this.freeze, 0.13); this.fx.shake = Math.max(this.fx.shake, 0.45); }
    }
    if (!this.hittable(from)) return;
    this.damage(from, far ? dmg : Math.max(b.min, Math.round(dmg * b.rate)), 'big');
    from.vx = -h.dir * (far ? 6 : 13); from.vy = far ? 5 : 9; from.grounded = false; from.slam = false;
    from.stun = far ? 0.2 : 0.4; from.attack = null; from.flash = 0.12;
  }
  // 펼쳐진 베리어가 상대 몸에 닿음. 공격을 끊지는 않고 밀어내기만 함
  barrierTouch(me, foe) {
    const w = me.weapon, dir = Math.sign(foe.x - me.x) || me.facing, x = me.x + dir * w.barrier.radius, y = me.y + 1.1;
    const dmg = foe.enemy ? foe.takeHit({ from: me, to: foe, w, dir, x, y }, w.dmg) : w.dmg;
    if (dmg <= 0) return;
    this.damage(foe, dmg);
    if (!foe.enemy) { foe.vx = dir * w.kx; foe.vy = Math.max(foe.vy, w.ky); foe.grounded = false; }
    else if (foe.light) { foe.vx = dir * w.kx * 0.6; foe.push = 0.2; }
    foe.flash = 0.09;
    this.fx.burst(x, y, 10, [0xffffff, w.color], 7, { size: 0.12 }); Sfx.tone('sine', 700, 300, 0.12, 0.35);
  }
  inBubble(s, f) {
    const b = f.bubble;
    return !!b && this.hittable(f) && Math.hypot(s.x - f.x, s.y - f.y - 1.05) < b.radius + 0.2;
  }
  // 날아온 것을 던진 사람 쪽으로 되돌려보냄
  bounce(s, f) {
    const to = s.from, c = s.c;
    this.fx.ring(s.x, s.y, 0x6fd6ff, 1.2, 0.25); this.fx.burst(s.x, s.y, 6, [0xffffff, 0x6fd6ff], 7, { size: 0.1 });
    if (this.bounceSound !== this.time) Sfx.clang();
    this.bounceSound = this.time;
    s.from = f; s.t = 0; s.x0 = s.x;
    if (c.back) { s.back = false; s.dir = Math.sign(to.x - f.x) || 1; s.vx = s.dir * c.speed; s.vy = 0; s.legs = [false, false]; return; }
    const dx = to.x - s.x, dy = to.y + to.ht / 2 - s.y, d = Math.hypot(dx, dy) || 1, sp = c.turn ? c.speed : Math.max(16, Math.hypot(s.vx, s.vy)), T = d / sp;
    s.vx = dx / T; s.vy = dy / T + 0.5 * c.gravity * T;
    s.c = { ...c, life: Math.max(c.life, 1.3) };
    if (c.mine) s.lamp.material.color.copy(f.color);
  }

  shoot(s) {
    s.c = s.c || s.w.shot;
    s.kind = s.kind || s.w.id;
    if (s.c.mine) {   // 지뢰는 최대 개수까지만
      const mine = this.shots.filter(o => o.c.mine && o.from === s.from && o.boom === undefined && !o.stuck);
      if (mine.length >= s.c.mine) mine[0].t = Infinity;
    }
    if (s.c.mesh) s.mesh = s.c.mesh();   // 추가 무기
    else if (s.kind === 'wave') {
      s.mesh = new THREE.Group();
      for (const [dx, h] of [[0, 0.95], [-0.35, 0.65], [-0.65, 0.4]]) part(s.mesh, new THREE.ConeGeometry(0.24, h, 5), toon(0xc98a4b), dx * Math.sign(s.vx), h / 2 - 0.45, 0);
    } else if (s.kind === 'shotgun') {
      s.mesh = new THREE.Group();
      part(s.mesh, new THREE.IcosahedronGeometry(0.11, 1), glow(0xffe0a0));
    } else if (s.kind === 'mine') {
      s.mesh = new THREE.Group();
      part(s.mesh, new THREE.CylinderGeometry(0.34, 0.42, 0.16, 18), toon(0x33414d));
      s.lamp = part(s.mesh, new THREE.SphereGeometry(0.12, 10, 8), glow(s.from.color.getHex()), 0, 0.12, 0);
    } else if (s.c.shape) {
      s.mesh = shotMesh(s.c.shape, s.w.color);
    } else if (s.w.id === 'staff') {
      s.mesh = new THREE.Group();
      part(s.mesh, new THREE.IcosahedronGeometry(0.3, 1), glow(0x1fe0a4));
      s.orbit = part(s.mesh, new THREE.TorusGeometry(0.5, 0.05, 6, 24), glow(0xc8fff0));
    } else if (s.w.id === 'bow') {
      s.mesh = new THREE.Group();
      part(s.mesh, new THREE.BoxGeometry(1.0, 0.06, 0.06), glow(0xe9fbff));
      part(s.mesh, new THREE.ConeGeometry(0.15, 0.42, 4), glow(0x53c5f0), 0.62, 0, 0).rotation.z = -Math.PI / 2;
    } else if (s.w.id === 'boomerang') {
      s.mesh = new THREE.Group();
      const m = buildWeapon('boomerang');
      m.rotation.y = Math.PI / 2; m.position.y = -0.3;
      s.mesh.add(m); s.mesh.scale.setScalar(1.25);
      s.dir = Math.sign(s.vx); s.legs = [false, false];
    } else if (s.w.id === 'blowgun') {
      s.mesh = new THREE.Group();
      part(s.mesh, new THREE.ConeGeometry(0.07, 0.55, 5), glow(0xd9ff9a)).rotation.z = -Math.PI / 2;
      part(s.mesh, new THREE.IcosahedronGeometry(0.12, 0), glow(0x8fe02e), -0.28, 0, 0);
    } else { s.mesh = buildWeapon('bomb'); }
    s.t = 0;
    this.scene.add(s.mesh);
    this.shots.push(s);
    this.placeShot(s);
  }
  placeShot(s) {
    s.mesh.position.set(s.x, s.y, 0.1);
    if (s.kind === 'wave' || s.kind === 'shotgun') return;
    if (s.c.mesh) {
      if (s.c.spin) s.mesh.rotation.z = -Math.sign(s.vx) * s.t * s.c.spin;
      else if (!s.c.level && !s.c.roll) s.mesh.rotation.z = Math.atan2(s.vy, s.vx);
      return;
    }
    if (s.c.shape) { s.mesh.rotation.z = s.c.shape === 'star' ? s.t * 7 : Math.atan2(s.vy, s.vx); return; }
    if (s.kind === 'mine') { s.lamp.scale.setScalar(s.landed ? 0.8 + 0.4 * Math.sin(s.t * 9) : 1); return; }
    if (s.w.id === 'boomerang') s.mesh.rotation.z = -s.dir * s.t * 22;
    else if (s.w.id === 'blowgun') s.mesh.rotation.z = Math.atan2(s.vy, s.vx);
    else if (s.w.id === 'bow') s.mesh.rotation.z = Math.atan2(s.vy, s.vx);
    else if (s.w.id === 'bomb') s.mesh.rotation.z = -Math.sign(s.vx) * s.t * 9;
    else s.orbit.rotation.set(s.t * 7, s.t * 5, 0);
  }
  removeShot(s) {
    this.scene.remove(s.mesh);
    s.mesh.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
  clearShots() { [...this.shots, ...this.things].forEach(s => this.removeShot(s)); this.shots = []; this.things = []; this.strikes = []; this.lateHits = []; this.echoes = []; }

  // ── 혼자 움직이는 것들: 매미, 드론, 포탑, 먹구름... (arsenal.js) ──
  addThing(t) {
    const same = this.things.filter(o => o.kind === t.kind && o.owner === t.owner);
    if (same.length >= t.max) same[0].t = Infinity;   // 최대 개수를 넘으면 제일 오래된 것부터 없앰
    t.t = 0;
    t.mesh.position.set(t.x, t.y, 0.1);
    this.scene.add(t.mesh); this.things.push(t);
  }
  stepThings(dt) {
    this.things = this.things.filter(th => {
      th.t += dt;
      const broken = th.frail && this.swatted({ x: th.x, y: th.y, from: th.owner, dead: th.dead });
      if (broken) { this.fx.burst(th.x, th.y, 8, [0xffffff, th.w.color], 8, { size: 0.12 }); Sfx.tone('square', 420, 110, 0.12, 0.35); }
      if (!broken && th.t < th.life && th.step(this, this.targetOf(th.owner, th.x, th.y - 1), dt, th)) { th.mesh.position.set(th.x, th.y, 0.1); return true; }
      if (th.end) th.end(this, th);
      this.removeShot(th);
      return false;
    });
  }

  // 지금 휘두른 무기로 그 자리를 치고 있는 사람 (owner 말고)
  swinger(s, owner) {
    if (this.raid || this.state !== 'fight') return null;
    return this.fighters.find(f => {
      const at = f.attack, w = f.weapon;
      if (f === owner || f.dead || !at || w.type === 'ranged' || !w.reach || w.barrier || at.t < w.windup || at.t > w.windup + w.active + 0.06) return false;
      const dx = (s.x - f.x) * f.facing, dy = s.y - f.y, reach = w.tick ? 1.4 : f.reach;
      return (w.multi && !w.front ? Math.abs(dx) : dx) > -0.5 && Math.abs(dx) < reach + 0.4 && dy > (at.air ? -1.2 : -0.4) && dy < 2.8;
    }) || null;
  }
  // 벌 잡기: 휘두른 무기나 날아가는 공격에 맞은 벌은 죽음
  swatted(s) {
    if (s.dead) return true;
    if (this.raid || this.state !== 'fight') return false;
    if (this.swinger(s, s.from)) return true;
    return this.shots.some(o => o.from !== s.from && o.c.shape !== 'bee' && !o.landed && !o.stuck && Math.hypot(o.x - s.x, o.y - s.y) < o.c.radius + 0.4);
  }
  // 빔, 폭발, 천둥처럼 넓은 공격에 휩쓸린 벌
  killBees(from, inside) { if (!this.raid) for (const s of this.shots) if (s.c.shape === 'bee' && s.from !== from && inside(s)) s.dead = true;
    if (!this.raid) for (const t of this.things) if (t.frail && t.owner !== from && inside(t)) t.dead = true; }

  stepShots(dt, hits) {
    this.shots = this.shots.filter(s => {
      const c = s.c, foe = this.targetOf(s.from, s.x, s.y - 1), prevY = s.y;
      s.t += dt;
      if (c.mine) return this.stepMine(s, c, foe, dt, hits);
      if (c.shape === 'bee' && this.swatted(s)) {
        this.fx.burst(s.x, s.y, 5, [0xffc42e, 0x22252b, 0xffffff], 6, { size: 0.09, g: 16 });
        if (this.swatSound !== this.time) Sfx.tone('square', 520, 140, 0.08, 0.25);
        this.swatSound = this.time;
        this.removeShot(s);
        return false;
      }
      const sw = !s.landed && this.swinger(s, s.from);
      if (sw && sw.weapon.sweep) {   // 전기 파리채: 지져서 없앰
        this.fx.burst(s.x, s.y, 10, [0xf2e33a, 0xffffff], 8, { size: 0.1 }); this.fx.spark('swatter', s.x, s.y, 1, 3); Sfx.noise(5000, 0.12, 0.4, 'highpass');
        this.removeShot(s);
        return false;
      }
      if (sw && sw.weapon.deflect) { this.bounce(s, sw); this.fx.spark('saber', s.x, s.y, 1, 4); return true; }
      if (c.step) c.step(s, this, foe, dt);
      s.vy -= c.gravity * dt;
      if (c.homing && this.state === 'fight' && !foe.dead) {
        const want = Math.max(-c.homing, Math.min(c.homing, (foe.y + foe.ht / 2 - s.y) * 3));
        s.vy += (want - s.vy) * Math.min(1, dt * 4);
      }
      if (c.turn && this.state === 'fight' && !foe.dead && s.t > 0.12) {   // 방향을 틀면서 쫓아감
        const a = Math.atan2(s.vy, s.vx);
        let d = Math.atan2(foe.y + foe.ht / 2 - s.y, foe.x - s.x) - a;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const n = a + Math.max(-c.turn * dt, Math.min(c.turn * dt, d));
        s.vx = Math.cos(n) * c.speed; s.vy = Math.sin(n) * c.speed;
      }
      if (c.back) {   // 부메랑: 감속했다가 던진 사람에게 돌아옴
        if (s.vx * s.dir <= 0) s.back = true;
        if (s.back) {
          const dx = s.from.x - s.x, dy = s.from.y + 1.2 - s.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(c.speed, Math.hypot(s.vx, s.vy) + c.back * dt);
          if (d < 0.8) { this.removeShot(s); return false; }
          s.vx = dx / d * sp; s.vy = dy / d * sp;
        } else s.vx -= s.dir * c.back * dt;
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const size = s.size || c.radius;
      if ((c.roll || c.bounces) && s.vy < 0) {   // 바닥과 발판 위를 구르거나 튕김
        const p = STAGE.platforms.find(p => Math.abs(s.x - p.x) < p.w / 2 + 0.2 && prevY - size >= p.y - 0.15 && s.y - size <= p.y);
        if (p) {
          s.y = p.y + size;
          if (c.roll) s.vy = 0;
          else { s.vy = 12.5; s.n = (s.n || 0) + 1; this.fx.ring(s.x, p.y + 0.1, s.w.color, 0.7, 0.2, true); Sfx.tone('sine', 260 + s.n * 70, 520 + s.n * 90, 0.08, 0.3); if (s.n > c.bounces) s.t = Infinity; }
        }
      }
      this.placeShot(s);
      const col = s.w.color;
      if (!s.w.swarm || Math.random() < 0.1) this.fx.particle({ x: s.x, y: s.y + (s.w.id === 'bomb' ? 0.4 : 0), vx: rand(-1, 1), vy: rand(-1, 1), size: 0.1, life: 0.3, color: col });

      if (this.inBubble(s, foe)) { this.bounce(s, foe); return true; }
      const hit = this.hittable(foe) && Math.abs(s.x - foe.x) < size + foe.hw && s.y > foe.y - size && s.y < foe.y + foe.ht + size;
      if (hit && foe.guards(s.x)) {   // 방패가 되돌려보냄
        s.from = foe; s.t = 0; s.vx = c.back ? -Math.sign(s.vx) * c.speed : -s.vx; s.vy = c.back ? 0 : -s.vy * 0.5;
        if (c.back) { s.back = false; s.dir = Math.sign(s.vx) || 1; s.legs = [false, false]; }
        this.fx.ring(s.x, s.y, 0x9ff0e6, 1.3, 0.25);
        Sfx.clang();
        return true;
      }
      if (c.back && hit) {   // 갈 때 한 번, 올 때 한 번
        const leg = s.back ? 1 : 0;
        if (!s.legs[leg]) { s.legs[leg] = true; hits.push({ from: s.from, to: foe, w: s.w, dir: Math.sign(s.vx) || 1, x: s.x, y: s.y }); }
      }
      if (c.back && s.t < c.life) return true;
      const wall = !c.ghost && STAGE.solid(s.x, s.y);
      const plat = (s.w.id === 'bomb' || c.plat) && s.vy < 0 && STAGE.platforms.some(p => p.thin && Math.abs(s.x - p.x) < p.w / 2 && prevY >= p.y && s.y < p.y);
      if (!hit && !wall && !plat && s.t < c.life) return true;

      if (c.splash) {
        if (c.boom) c.boom(this, s); else this.fx.explosion(s.x, s.y, c.splash);
        if (c.end) c.end(this, s);
        this.killBees(s.from, o => Math.hypot(o.x - s.x, o.y - s.y) < c.splash + 0.3);
        const dx = foe.x - s.x, dy = foe.y + foe.ht / 2 - s.y;
        if (this.hittable(foe) && (hit || Math.hypot(Math.max(0, Math.abs(dx) - foe.hw + 0.35), Math.max(0, Math.abs(dy) - foe.ht / 2 + 1)) < c.splash + 0.6))
          hits.push({ from: s.from, to: foe, w: s.w, dir: Math.abs(dx) < 0.3 ? Math.sign(s.vx) || 1 : Math.sign(dx), x: foe.x, y: foe.y + Math.min(foe.ht / 2, 1.6) });
      } else if (hit) hits.push({ from: s.from, to: foe, w: s.w, dmg: s.dmg, shot: s, guardX: s.x, dir: Math.sign(s.vx) || 1, x: s.x, y: s.y });
      else this.fx.burst(s.x, s.y, 8, [col, 0xffffff], 4, { size: 0.09 });
      this.removeShot(s);
      return false;
    });
  }

  // 지뢰: 바닥에 붙어 있다가 상대가 밟으면, 같은 층에 깔린 내 지뢰가 차례로 다 터짐. 멀리 있는 것도 맞음
  stepMine(s, c, foe, dt, hits) {
    if (s.boom !== undefined) {
      this.placeShot(s);
      if ((s.boom -= dt) > 0) return true;
      const to = s.prey;
      this.fx.explosion(s.x, s.y + 0.3, c.splash);
      if (Math.abs(to.x - s.x) > c.splash) {   // 멀면 바닥을 타고 불길이 번짐
        for (let i = 0; i <= 16; i++) this.fx.particle({ x: s.x + (to.x - s.x) * i / 16, y: s.y + 0.2, z: 0.4, vy: rand(2, 6), size: rand(0.14, 0.26), life: 0.4, color: i % 2 ? 0xffd76a : 0xff5a14 });
        this.fx.explosion(to.x, to.y + 0.6, 1.2);
      }
      if (this.hittable(to)) hits.push({ from: s.from, to, w: s.w, dir: Math.sign(to.x - s.x) || 1, x: to.x, y: to.y + 1, guardX: s.x });
      this.removeShot(s);
      return false;
    }
    if (s.stuck) {   // 상대 몸에 붙음: 따라다니다가 폭발. 끝날수록 빨리 깜빡이고 삑삑거림
      const to = s.stuck, last = s.fuse;
      if (to.bubble) { s.stuck = null; s.mesh.rotation.z = 0; s.y += 0.3; this.bounce(s, to); return true; }   // 베리어로 떼어내서 되돌려줌
      s.fuse -= dt;
      s.x = to.x + s.ox; s.y = to.y + Math.min(s.oy, to.ht * 0.8) - (to.sink || 0);
      s.mesh.position.set(s.x, s.y, 0.4);
      const gap = s.fuse < 1 ? 0.125 : 0.5;
      if (Math.floor(last / gap) !== Math.floor(s.fuse / gap)) { s.lamp.scale.setScalar(2.2); Sfx.tick(); }
      else s.lamp.scale.setScalar(Math.max(0.8, s.lamp.scale.x - dt * 9));
      if (s.fuse > 0 && !to.dead) return true;
      this.fx.explosion(s.x, s.y, c.splash);
      if (this.hittable(to)) hits.push({ from: s.from, to, w: s.w, dir: Math.sign(to.x - s.from.x) || 1, x: to.x, y: s.y, guardX: to.x - to.facing });   // 몸에 붙은 건 방패로 못 막음
      this.removeShot(s);
      return false;
    }
    if (!s.landed) {
      if (this.inBubble(s, foe)) { this.bounce(s, foe); return true; }
      if (this.hittable(foe) && Math.abs(s.x - foe.x) < c.radius + foe.hw && s.y > foe.y - c.radius && s.y < foe.y + foe.ht + c.radius) {
        if (foe.guards(s.x)) {   // 방패가 되돌려보냄
          s.from = foe; s.vx = -s.vx; s.vy = 4; s.lamp.material.color.copy(foe.color);
          this.fx.ring(s.x, s.y, 0x9ff0e6, 1.3, 0.25); Sfx.clang();
          return true;
        }
        s.stuck = foe; s.fuse = c.stick;
        s.ox = Math.max(-foe.hw, Math.min(foe.hw, s.x - foe.x)); s.oy = Math.max(foe.ht * 0.25, s.y - foe.y);
        s.mesh.rotation.z = s.ox < 0 ? Math.PI / 2 : -Math.PI / 2;
        this.fx.ring(s.x, s.y, s.w.color, 1.1, 0.25); Sfx.tone('square', 260, 180, 0.08, 0.3);
        return true;
      }
      const prev = s.y - 0.1;
      s.vy -= c.gravity * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      const p = s.vy < 0 && STAGE.platforms.find(p => Math.abs(s.x - p.x) < p.w / 2 && prev >= p.y - 0.001 && s.y - 0.1 <= p.y);
      if (p) { s.landed = true; s.on = p; s.armed = s.t + 0.3; s.y = p.y + 0.1; }
    }
    this.placeShot(s);
    const dx = foe.x - s.x, d = Math.hypot(Math.max(0, Math.abs(dx) - foe.hw + 0.35), foe.y - s.y);
    if (s.landed && s.t > s.armed && this.hittable(foe) && foe.mined <= 0 && d < 1.3) {
      foe.mined = 1;   // 다른 층 지뢰까지 겹쳐 터지지 않게
      const same = this.shots.filter(o => o.c.mine && o.landed && o.on === s.on && o.from === s.from && o.boom === undefined && o.t < Infinity);
      same.sort((p, q) => Math.abs(p.x - s.x) - Math.abs(q.x - s.x)).forEach((o, i) => { o.boom = i * 0.12; o.prey = foe; });
      return true;
    }
    if (s.t < c.life && s.y > -14) return true;
    this.fx.burst(s.x, s.y, 8, [0x55606b, 0xffffff], 3, { size: 0.1 });
    this.removeShot(s);
    return false;
  }

  step(dt) {
    if (this.ramp) return this.ramp.step(dt);
    if (this.brawl) return this.brawl.step(dt);
    const [a, b] = this.fighters, hits = [], control = this.state === 'fight';
    if (STAGE.map.step && this.state !== 'count') STAGE.map.step(dt, this, STAGE.m);
    if (control) this.fighters.forEach((f, i) => {
      const keys = this.keys(i);
      if (keys) for (const k of ['left', 'right', 'down']) f.input[k] = keys[k].some(c => this.down.has(c));
      else this.bot.step(dt, f, this.targetOf(f), this);
    });
    // 선택 화면에서는 이동 없이 무기 시연만 가능
    const demo = this.state === 'select';
    if (demo) this.fighters.forEach(f => { f.input.left = f.input.right = f.input.down = false; });
    a.step(dt, this, this.targetOf(a), control || demo, hits);
    b.step(dt, this, this.targetOf(b), control || demo, hits);
    this.stepShots(dt, hits);
    this.stepThings(dt);
    hits.push(...this.lateHits.splice(0));
    this.echoes = this.echoes.filter(e => {   // 메아리 검: 잠시 뒤 한 번 더
      if ((e.t -= dt) > 0) return true;
      const x = e.to.x + e.x, y = e.to.y + e.y;
      this.fx.slash(x, y, e.dir, 0xb58cff, 1.7, 1.8, -1.2, 0.25); this.fx.ring(x, y, 0xdcc8ff, 1.4);
      if (this.hittable(e.to)) { this.damage(e.to, EFFECTS.echo.dmg); e.to.flash = 0.09; Sfx.hit('katana'); }
      return false;
    });
    this.strikes = this.strikes.filter(s => {   // 천둥
      if ((s.t -= dt) > 0) return true;
      this.fx.thunder(s.x, s.w.strike.width);
      Sfx.thunder();
      this.killBees(s.from, o => Math.abs(o.x - s.x) < s.w.strike.width + 0.3);
      if (this.hittable(s.to) && Math.abs(s.to.x - s.x) < s.w.strike.width + s.to.hw)
        hits.push({ from: s.from, to: s.to, w: s.w, dir: Math.sign(s.to.x - s.from.x) || 1, x: s.to.x, y: s.to.y + s.to.ht / 2 });
      return false;
    });
    if (this.raid) {
      hits.forEach(h => this.applyHit(h));
      this.raid.step(dt);
      return;
    }
    hits.forEach(h => this.applyHit(h));
    // 서로 겹치지 않게 밀어내기
    if (!a.dead && !b.dead && Math.abs(a.y - b.y) < 1.7) {
      const dx = b.x - a.x, o = 0.7 - Math.abs(dx);
      if (o > 0) { const s = (Math.sign(dx) || 1) * Math.min(o / 2, 5 * dt); a.x -= s; b.x += s; }
    }
    if (control && this.kind === 'throne') Throne.step(this, dt);
    else if (control && (a.hp <= 0 || b.hp <= 0)) this.knockout();
    else if (control && this.kind === 'random') RandomWeapons.step(this, dt);
  }

  knockout() {
    const [a, b] = this.fighters;
    this.fighters.forEach((f, i) => {
      if (f.hp > 0) return;
      const foe = this.fighters[1 - i];
      f.dead = true; f.attack = null; f.burn = f.shock = f.slow = f.poison = f.confuse = f.bleed = f.vuln = f.float = f.bound = f.haste = f.tired = f.asleep = f.seal = f.charm = f.heavy = 0;
      f.vx = (Math.sign(f.x - foe.x) || 1) * 7; f.vy = 11; f.grounded = false;
      f.facing = -Math.sign(f.vx);
      this.fx.burst(f.x, f.y + 1, 40, [0xffffff, f.color.getHex()], 15, { size: 0.17, life: 0.9 });
      this.fx.ring(f.x, f.y + 1, 0xffffff, 4, 0.5);
    });
    this.fx.shake = 0.8; this.freeze = 0.16;
    Sfx.ko();
    this.winner = a.hp <= 0 && b.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0;
    if (this.winner >= 0) this.wins[this.winner]++;
    this.setState('ko');
    this.banner('K.O.', 'ko');
  }

  progress(dt) {
    const before = this.stateT;
    this.stateT += dt;
    if (this.inCup) this.cup.progress(dt);
    if (this.state === 'select' && (this.spin = (this.spin || 0) - dt) <= 0) {   // 랜덤이면 손에 든 무기가 계속 바뀜
      this.spin = 0.15;
      this.fighters.forEach((f, i) => { if (this.pick[i] === RANDOM_WEAPON && !this.rolled[i] && !f.attack) f.setWeapon(anyWeapon()); });
    }
    const at = t => before < t && this.stateT >= t;
    if (this.state === 'select' && this.solo && !this.ready[1] && (this.hop -= dt) <= 0) {
      // 컴퓨터가 무기를 고르는 중인 연출. 1P가 결정하는 순간 멈춤
      this.hop = 0.3;
      this.pick[1] = (this.pick[1] + 1 + Math.floor(Math.random() * (WEAPONS.length - 1))) % WEAPONS.length;
      this.updateSelect();
    }
    if (this.state === 'bpick' && this.solo && !this.ready[1] && (this.hop -= dt) <= 0) {
      this.hop = 0.3; this.bpicks[1] = (this.bpicks[1] + 1 + Math.floor(Math.random() * 7)) % 8; this.updateBossPick();
    }
    if ((this.state === 'select' || this.state === 'bpick') && this.ready[0] && this.ready[1]) {
      this.timer -= dt;
      if (this.timer <= 0) { if (usesMaps(this.kind)) this.setState('mappick'); else this.startMatch(); }
    } else if (this.state === 'colorpick') {
      if (this.ready[0] && this.ready[1] && (this.timer -= dt) <= 0) this.setState(this.kind === 'random' ? 'mappick' : 'select');
    } else if (this.state === 'mappick') {
      if (this.mapPick === RANDOM_MAP && (this.hop -= dt) <= 0) this.previewMap();   // 랜덤이면 맵을 하나씩 돌려가며 보여줌
    } else if (this.ramp) {
      if (this.state === 'count' && at(2.6)) { this.setState('fight'); this.banner('잡아라!', 'go'); Sfx.bell(); }
      if (this.state === 'ko' && at(1.8)) this.rampEnd();
    } else if (this.raidMode && this.state === 'count') {
      if (at(3)) { this.setState('fight'); this.banner('싸워라!', 'go'); Sfx.bell(); }
    } else if (this.raidMode && this.state === 'fight') this.raidTime += dt;
    else if (this.raidMode && this.state === 'ko') {
      const won = this.raid.won, last = this.stage === BOSSES.length - 1;
      if (at(1.8) && won) { this.fighters.forEach(f => { f.cheer = !f.dead; }); if (!last) this.banner(`스테이지 ${this.stage + 1} 클리어!`, 'p1'); }
      if (at(3.6)) { if (!won || last) this.raidEnd(won); else { this.stage++; this.startStage(); } }
    } else if (this.state === 'count' && at(1.5)) {
      this.setState('fight'); this.banner('싸워라!', 'go'); Sfx.bell();
    } else if (this.state === 'ko') {
      if (at(1.7)) {
        this.clearShots();
        if (this.winner < 0) this.banner('무승부! 다시 한 판');
        else {
          this.fighters[this.winner].cheer = true;
          if (this.wins[this.winner] >= this.needWins) {
            if (this.inCup) {
              if (this.cup.final) this.cup.won(this.winner); else { Sfx.win(); this.banner(`${this.who(this.winner)} 승리!`, 'p' + (this.winner + 1)); }
              return;
            }
            Sfx.win();
            $('winner').textContent = `${this.who(this.winner)} 승리!`;
            $('winner').className = 'p' + (this.winner + 1);
            $('score').textContent = this.kind === 'throne' ? `왕좌에 앉은 시간 ${Math.floor(this.crown[0])}초 : ${Math.floor(this.crown[1])}초` : `${this.wins[0]} : ${this.wins[1]}`;
            this.setState('end');
            this.banner('');
            return;
          }
          this.banner(`${this.who(this.winner)} 라운드 승리`, 'p' + (this.winner + 1));
        }
      }
      if (at(3.6)) {
        if (this.inCup && this.winner >= 0 && this.wins[this.winner] >= this.needWins) return this.cup.won(this.winner);
        if (this.winner >= 0) this.round++; this.startRound(); }
    }
  }

  // ── 화면 ──
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  moveCamera(dt) {
    const [a, b] = this.fighters, asp = Math.max(0.8, this.camera.aspect), half = Math.tan(this.camera.fov * Math.PI / 360);
    let x, y, dist;
    if (this.state === 'mappick') { x = Math.sin(this.time * 0.3) * 1.5; y = 1.9; dist = Math.max(25, 13 / (half * asp)); }
    else if (['title', 'menu', 'bpick', 'cupsetup', 'bracket'].includes(this.state)) { x = Math.sin(this.time * 0.15) * 4; y = 3.2; dist = 24; }
    else if (this.ramp) { x = this.ramp.boss.x * 0.12; y = 4; dist = Math.max(23, 13.4 / (half * asp)); }
    else if (this.raid) { x = (a.x + b.x) * 0.08; y = 4; dist = Math.max(23, 13.4 / (half * asp)); }   // 레이드는 전장이 항상 다 보이게
    else if (this.state === 'select' || this.state === 'colorpick') { x = 0; y = 3.5; dist = 9.6 / (half * asp); }
    else if (this.state === 'end' && this.winner >= 0) { const f = this.fighters[this.winner]; x = f.x; y = f.y + 2.3; dist = this.brawl ? 15 : 11.5; }
    else if (this.brawl) { x = (a.x + b.x) * 0.12; y = 3.8; dist = Math.max(22, 13 / (half * asp)); }
    else {
      const cy = f => Math.max(-5, Math.min(10, f.y)), ya = cy(a), yb = cy(b);
      x = (a.x + b.x) / 2 * 0.85; y = (ya + yb) / 2 + 1.7;
      const w = Math.abs(a.x - b.x) / 2 + 4.5, h = Math.abs(ya - yb) / 2 + 4.6;
      dist = Math.max(17, Math.min(34, Math.max(w / (half * asp), h / half)));
    }
    const k = 1 - Math.exp(-4.5 * dt);
    this.camAim.lerp(new THREE.Vector3(x, y, 0), k);
    this.camPos.lerp(new THREE.Vector3(x * 0.9, y + dist * 0.13, dist), k);
    const s = this.fx.shake ** 2 * 1.3;
    this.camera.position.set(this.camPos.x + rand(-s, s), this.camPos.y + rand(-s, s), this.camPos.z);
    this.camera.lookAt(this.camAim);
  }

  hud(dt) {
    const full = this.brawl ? BRAWL.hp : PHYS.hp;
    if (this.kind === 'throne') {
      [0, 1].forEach(i => {
        $('crownbar' + (i + 1)).style.transform = `scaleX(${this.crown[i] / THRONE.goal})`;
        $('crownsec' + (i + 1)).textContent = `왕좌 ${Math.floor(this.crown[i])} / ${THRONE.goal}초`;
      });
      STAGE.glowThrone(this.holder < 0 ? null : this.fighters[this.holder].color, this.time);
    } else if (this.brawl) this.brawl.sides.forEach((s, i) => {
      const n = i + 1, txt = s.cd > 0 ? `필살기 ${Math.ceil(s.cd)}초` : `필살기 준비! ${s.cpu ? '' : i ? '↓' : 'S'}`;
      $('crownbar' + n).style.transform = `scaleX(${1 - s.cd / s.kit.cool})`;
      if ($('crownsec' + n).textContent !== txt) $('crownsec' + n).textContent = txt;
    });
    else if (this.kind === 'random') {
      const s = String(Math.max(1, Math.ceil(this.swapT)));
      if ($('swapnum').textContent !== s) $('swapnum').textContent = s;
      $('swap').classList.toggle('soon', this.swapT <= 3);
    }
    this.fighters.forEach((f, i) => {
      const n = i + 1, el = $('hp' + n);
      if (this.lag[i] > f.hp) { if (f.flash <= 0 && f.stun <= 0) this.lag[i] = Math.max(f.hp, this.lag[i] - 45 * dt); } else this.lag[i] = f.hp;
      el.style.transform = `scaleX(${f.hp / full})`;
      $('lag' + n).style.transform = `scaleX(${this.lag[i] / full})`;
      $('hpn' + n).textContent = Math.ceil(f.hp);
      $('bar' + n).classList.toggle('low', f.hp <= full / 4);
      [...$('pips' + n).children].forEach((p, j) => p.classList.toggle('won', j < this.wins[i]));
      $('st' + n).textContent = [f.burn > 0 && '화상', f.shock > 0 && '기절', f.slow > 0 && '둔화', f.confuse > 0 && '혼란', f.poison > 0 && `독 x${f.poisonN}`, f.bleed > 0 && '출혈', f.vuln > 0 && '약화', f.float > 0 && '둥둥', f.bound > 0 && '묶임', f.haste > 0 && '가속', f.small > 0 && '작아짐', f.slip > 0 && '미끌', f.ice > 0 && '빙결', f.power > 0 && '강화', f.tired > 0 && '눈물', f.asleep > 0 && '쿨쿨', f.seal > 0 && '봉인', f.charm > 0 && '홀림', f.heavy > 0 && '무거움'].filter(Boolean).join(' ');
      const v = new THREE.Vector3(f.x, f.y + (this.raid && f.dead ? 1.3 : 2.55), 0).project(this.camera), tag = $('tag' + n);
      const label = this.kind === 'throne' && f.dead ? `부활 ${Math.max(1, Math.ceil(this.fallen[i]))}` : this.raid && f.dead ? (f.revive > 0 ? `살리는 중 ${Math.round(f.revive / RAID.reviveTime * 100)}%` : '옆에서 살려줘!') : this.inCup && this.cup.sides[i] ? this.who(i) : i && this.solo ? 'CPU' : `${n}P`;
      if (tag.textContent !== label) tag.textContent = label;
      tag.style.left = Math.max(2, Math.min(98, (v.x + 1) * 50)) + '%';
      tag.style.top = Math.max(15, Math.min(96, (1 - v.y) * 50)) + '%';
    });
  }

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    const real = Math.max(0, Math.min(0.05, (now - this.last) / 1000));   // 로딩 직후엔 음수가 나올 수 있음
    this.last = now;
    if (!this.paused) this.tick(real);
    this.renderer.render(this.scene, this.camera);
  }

  tick(real) {
    const slow = this.state === 'ko' && this.stateT < 1 ? 0.35 : 1, dt = real * slow;
    this.time += dt;
    this.progress(real);
    if (this.freeze > 0) this.freeze -= real;
    else {
      this.acc += dt;
      while (this.acc >= 1 / 120) { this.acc -= 1 / 120; this.step(1 / 120); if (this.freeze > 0) { this.acc = 0; break; } }
      if (this.ramp) this.ramp.tick(dt); else if (this.brawl) this.brawl.tick(dt); else this.fighters.forEach(f => f.animate(dt, this.time));
      if (this.raid) this.raid.tick(dt);
    }
    this.fx.update(dt);
    this.updateStage(dt);
    this.moveCamera(real);
    this.camera.updateMatrixWorld();
    this.hud(real);
  }
}

const game = new Game();
