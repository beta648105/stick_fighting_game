// ───────────────────────────────────────────────────────────
//  토너먼트: 2~16명. 인원과 이름 정하기 → 한 명씩 무기 고르기 → 랜덤 대진표 → 둘씩 대결
//  한 컴퓨터에서 차례대로 하고, 대진표 왼쪽 사람이 1P 키, 오른쪽 사람이 2P 키를 씀
// ───────────────────────────────────────────────────────────
const CUP = { min: 2, max: 16, wait: 1.5, auto: 0.9 };   // 대진표가 뜬 뒤 시작 키를 막는 시간(연타 방지), 컴퓨터끼리 경기가 정해지는 시간
const CUP_COLORS = [0xffcf1f, 0x8b3dff, 0xff3b3b, 0x2f7bff, 0x2fbf4a, 0xff8a1f, 0xff7ac0, 0x4fd8ff, 0xb6f03c, 0xa0602e, 0xffffff, 0x3a4450, 0x4fe0b0, 0xc2187a, 0xffc9a0, 0x9aa5ad];
const cssColor = c => '#' + c.toString(16).padStart(6, '0');
const inkOn = c => (c >> 16) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11 > 135 ? '#14202b' : '#ffffff';
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

class Cup {
  constructor(game) {
    this.game = game; this.n = 4; this.need = 2; this.turn = 0; this.rounds = []; this.t = 0;
    this.people = CUP_COLORS.map((color, i) => ({ name: '', color, cpu: false, w: i * 3 % WEAPONS.length }));
    try {   // 지난번에 적은 이름과 설정
      const s = JSON.parse(localStorage.getItem('stickfight.cup'));
      if (s) { this.n = clamp(s.n | 0, CUP.min, CUP.max); this.need = s.need === 1 ? 1 : 2; s.people.slice(0, CUP.max).forEach((p, i) => { this.people[i].name = String(p.name).slice(0, 6); this.people[i].cpu = !!p.cpu; }); }
    } catch (e) {}
    $('cupminus').onclick = () => this.resize(-1);
    $('cupplus').onclick = () => this.resize(1);
    $('cupneed').onclick = () => { this.need = 3 - this.need; Sfx.tick(); this.drawSetup(); };
    $('cupstart').onclick = () => { Sfx.unlock(); Sfx.ok(); this.save(); this.startPick(); };
    $('cupgo').onclick = () => this.play();
    $('cupback').onclick = () => game.press('Escape');
  }
  save() { try { localStorage.setItem('stickfight.cup', JSON.stringify({ n: this.n, need: this.need, people: this.people.map(p => ({ name: p.name, cpu: p.cpu })) })); } catch (e) {} }
  name(p) { return p.name.trim() || `${p.cpu ? '컴퓨터' : '선수'} ${this.people.indexOf(p) + 1}`; }
  get list() { return this.people.slice(0, this.n); }

  // ── 인원, 이름 정하기 ──
  open() {
    const g = this.game;
    g.startCupMode();
    $('quit').textContent = '토너먼트 그만두기'; $('changetext').textContent = '무기 다시 고르기';
    this.setSides(null, null);
    g.setState('cupsetup');
    this.drawSetup();
  }

  resize(d) { const n = clamp(this.n + d, CUP.min, CUP.max); if (n !== this.n) { this.n = n; Sfx.tick(); this.drawSetup(); } }
  drawSetup() {
    $('cupcount').textContent = `${this.n}명`;
    $('cupneedtext').textContent = this.need === 1 ? '단판' : '3판 2선승';
    $('cuppeople').replaceChildren(...this.list.map((p, i) => {
      const row = el('div', 'person'), sw = el('button', 'swatch', String(i + 1)), input = el('input'), who = el('button', 'who', p.cpu ? '컴퓨터' : '사람');
      sw.style.background = cssColor(p.color); sw.style.color = inkOn(p.color); sw.title = '눌러서 색 바꾸기';
      sw.onclick = () => { this.recolor(i); Sfx.tick(); this.drawSetup(); };
      input.maxLength = 6; input.value = p.name; input.placeholder = this.name({ ...p, name: '' }).replace(/\d+$/, i + 1);
      input.setAttribute('aria-label', `${i + 1}번 이름`);
      input.oninput = () => { p.name = input.value.slice(0, 6); };
      input.onkeydown = e => {
        if (e.isComposing) return;
        const all = [...$('cuppeople').querySelectorAll('input')];
        if (e.key === 'Enter') { e.preventDefault(); if (all[i + 1]) all[i + 1].focus(); else input.blur(); }
        if (e.key === 'Escape') input.blur();
      };
      who.classList.toggle('cpu', p.cpu);
      who.onclick = () => { p.cpu = !p.cpu; Sfx.tick(); this.drawSetup(); };
      row.append(sw, input, who);
      return row;
    }));
  }
  // 색은 항상 서로 다르게: 안 쓰는 색으로 바꾸고, 다 쓰는 중이면 다음 사람과 맞바꿈
  recolor(i) {
    const P = this.people, rest = P.slice(this.n);
    if (!rest.length) { const q = P[(i + 1) % this.n]; [P[i].color, q.color] = [q.color, P[i].color]; return; }
    const colors = [...rest.map(p => p.color), P[i].color];
    P[i].color = colors.shift(); rest.forEach((p, j) => { p.color = colors[j]; });
  }

  // ── 한 명씩 무기 고르기 ──
  startPick() {
    this.order = this.list.filter(p => !p.cpu);
    this.list.forEach(p => { p.done = p.cpu; if (p.cpu) p.w = Math.floor(Math.random() * WEAPONS.length); });
    this.turn = 0;
    if (this.order.length) this.askPick(); else this.draw();
  }
  askPick() {
    const g = this.game, p = this.order[this.turn];
    this.setSides(p, null);
    g.pick[0] = p.w;
    g.setState('select');
    $('selecttitle').textContent = `${this.name(p)} 차례! 무기를 골라라 (${this.turn + 1}/${this.order.length})`;
    $('cuplist').replaceChildren(...this.list.map(q => {
      const row = el('div', q === p ? 'now' : ''), dot = el('i');
      dot.style.background = cssColor(q.color);
      row.append(dot, el('b', '', this.name(q)), el('span', '', q === p ? '고르는 중' : q.done ? WEAPONS[q.w].name : ''));
      return row;
    }));
  }
  pickKey(c) {
    const g = this.game;
    if (g.ready[0]) return;
    if (SOLO_KEYS.confirm.includes(c)) {
      const p = this.order[this.turn];
      p.w = g.pick[0]; p.done = true;
      g.ready[0] = true; g.fighters[0].atkBuf = 0.2; Sfx.ok(); g.updateSelect();
      this.t = 0.8;
    } else g.moveCursor(0, SOLO_KEYS, c);
  }
  back() {   // Esc: 앞사람으로, 첫 사람이면 인원 정하기로. 맵 고르기에서는 마지막 사람으로
    if (this.game.state === 'mappick') { this.turn = this.order.length - 1; this.order[this.turn].done = false; return this.askPick(); }
    if (this.game.state === 'select' && this.turn > 0) { this.turn--; this.order[this.turn].done = false; this.askPick(); } else this.open();
  }

  // ── 대진표 ──
  // 첫 라운드의 모든 경기에 한 명씩 넣고 남은 사람을 랜덤 경기에 넣음. 상대가 없으면 부전승
  draw() {
    const P = shuffle(this.list), size = 2 ** Math.ceil(Math.log2(this.n)), first = Array.from({ length: size / 2 }, () => ({ s: [P.pop(), null], win: null, score: null }));
    shuffle([...first]).forEach(m => { if (P.length) m.s[1] = P.pop(); });
    this.rounds = [first];
    for (let k = size / 4; k >= 1; k /= 2) this.rounds.push(Array.from({ length: k }, () => ({ s: [null, null], win: null, score: null })));
    first.forEach((m, i) => { if (!m.s[1]) this.advance(0, i, m.s[0]); });
    this.show();
  }
  advance(r, i, who, score = null) {
    const m = this.rounds[r][i];
    m.win = who; m.score = score;
    if (this.rounds[r + 1]) this.rounds[r + 1][i >> 1].s[i & 1] = who;
  }
  next() { for (let r = 0; r < this.rounds.length; r++) { const i = this.rounds[r].findIndex(m => !m.win); if (i >= 0) return { r, i, m: this.rounds[r][i] }; } return null; }
  roundName(r) { const k = this.rounds.length - r; return k === 1 ? '결승' : `${2 ** k}강`; }
  show() {
    const g = this.game;
    this.setSides(null, null);
    g.setState('bracket'); g.banner('');
    this.t = 0; this.cur = this.next(); this.cur.map = resolveMap(g.mapPick);
    this.drawBracket();
  }
  drawBracket() {
    const { r, m } = this.cur, [a, b] = this.seats(m), auto = a.cpu && b.cpu;
    $('bracketbox').style.setProperty('--rows', this.rounds[0].length);
    $('bracketbox').replaceChildren(...this.rounds.map((ms, k) => {
      const col = el('div', 'col');
      const body = el('div', 'matches');
      body.append(...ms.map(x => {
        const wrap = el('div', 'slot'), box = el('div', 'match' + (x === m ? ' now' : ''));
        x.s.forEach((p, j) => {
          const row = el('div', 'who'), dot = el('i');
          if (p) { dot.style.background = cssColor(p.color); row.append(dot, el('b', '', this.name(p)), el('span', '', x.score ? String(x.score[j]) : '')); }
          else row.append(dot, el('b', 'none', k ? '' : '부전승'));
          if (x.win && x.win !== p) row.classList.add('out');
          if (p && x.win === p) row.classList.add('won');
          box.append(row);
        });
        wrap.append(box); return wrap;
      }));
      col.append(el('h4', '', this.roundName(k)), body);
      return col;
    }));
    $('cupnow').textContent = `${this.roundName(r)} 경기`; $('cupmap').textContent = MAPS[this.cur.map].name;
    [a, b].forEach((p, j) => {
      const box = $('cupside' + (j + 1));
      box.style.background = cssColor(p.color); box.style.color = inkOn(p.color);
      box.querySelector('b').textContent = this.name(p);
      box.querySelector('span').textContent = WEAPONS[p.w].name;
      box.querySelector('small').textContent = p.cpu ? '컴퓨터' : a.cpu || b.cpu ? '아무 쪽 키나 사용' : j ? '방향키, Enter' : 'A D Space, C';
    });
    $('cupgo').hidden = auto; $('cupauto').hidden = !auto;
  }
  // 사람과 컴퓨터가 붙으면 사람이 왼쪽
  seats(m) { return m.s[0].cpu && !m.s[1].cpu ? [m.s[1], m.s[0]] : [...m.s]; }

  // ── 경기 ──
  setSides(a, b) {
    this.sides = [a, b];
    [a, b].forEach((p, i) => {
      const color = p ? p.color : i ? 0x8b3dff : 0xffcf1f, st = document.body.style, k = '--p' + (i + 1);
      this.game.fighters[i].color.set(color); this.game.fighters[i].hidden = !p;
      if (p) { st.setProperty(k, cssColor(color)); st.setProperty(k + 'i', inkOn(color)); } else { st.removeProperty(k); st.removeProperty(k + 'i'); }
      const label = p ? this.name(p) : `${i + 1}P`;
      document.querySelectorAll(`#bar${i + 1} .line b, #ready${i + 1} .who b`).forEach(e => { e.textContent = label; });
    });
  }
  play() {
    const g = this.game;
    if (g.state !== 'bracket' || g.paused || this.t < CUP.wait) return;
    const s = this.seats(this.cur.m);
    if (s[0].cpu && s[1].cpu) return;
    Sfx.ok();
    document.body.classList.toggle('single', this.need === 1);
    this.setSides(...s);
    s.forEach((p, i) => { g.pick[i] = p.w; g.fighters[i].setWeapon(WEAPONS[p.w]); });
    g.startMatch();
  }
  get final() { return this.cur.r === this.rounds.length - 1; }
  // 경기가 끝남. i는 이긴 자리(0 왼쪽, 1 오른쪽)
  won(i) {
    const { r, i: at, m } = this.cur, w = this.sides[i], sc = this.game.wins;
    this.advance(r, at, w, m.s[0] === this.sides[0] ? [...sc] : [sc[1], sc[0]]);
    if (r === this.rounds.length - 1) this.finish(i); else this.show();
  }
  finish(i) {
    const g = this.game, last = this.rounds[this.rounds.length - 1][0], lose = last.s.find(p => p !== last.win);
    g.winner = i; g.fighters[i].cheer = true;
    $('winner').textContent = `${this.name(last.win)} 우승!`; $('winner').className = 'p' + (i + 1);
    $('score').textContent = `${this.n}명 토너먼트 · 준우승 ${this.name(lose)}`;
    $('againtext').textContent = '대진표 다시 짜기';
    Sfx.win(); g.setState('end'); g.banner('');
  }
  progress(dt) {
    const g = this.game;
    if (g.state === 'select' && g.ready[0]) {
      if ((this.t -= dt) <= 0) { if (++this.turn < this.order.length) this.askPick(); else g.setState('mappick'); }
    } else if (g.state === 'bracket') {
      this.t += dt;
      const { r, i, m } = this.cur;
      if (this.t < CUP.auto || !m.s[0].cpu || !m.s[1].cpu) return;
      // 컴퓨터끼리는 싸우지 않고 바로 결정
      const k = Math.random() < 0.5 ? 0 : 1, score = [0, 0];
      score[k] = this.need; score[1 - k] = Math.floor(Math.random() * this.need);
      this.advance(r, i, m.s[k], score); Sfx.tick();
      if (r < this.rounds.length - 1) return this.show();
      this.setSides(m.s[k], null);
      g.fighters[0].reset(0); g.fighters[0].setWeapon(WEAPONS[m.s[k].w]);
      this.finish(0);
    }
  }
}
