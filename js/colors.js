// ───────────────────────────────────────────────────────────
//  캐릭터 색 고르기: 인원을 정한 다음, 무기를 고르기 전에 나오는 화면
//  먼저 결정한 사람의 색은 상대가 못 고름. 색을 바꾸거나 늘리려면 COLORS만 고치면 됨 (한 줄에 6개)
// ───────────────────────────────────────────────────────────
const COLORS = [
  ['빨강', 0xf23a3a], ['파랑', 0x2f6bff], ['초록', 0x1f9e44], ['분홍', 0xff7ac8], ['주황', 0xff8a1f], ['노랑', 0xffcf1f],
  ['검정', 0x3a4450], ['하양', 0xffffff], ['보라', 0x8b3dff], ['갈색', 0x99602f], ['하늘', 0x43dcff], ['연두', 0xa6f03c],
].map(([name, hex]) => ({ name, hex }));
const BASE_TINT = [0xffcf1f, 0x8b3dff];   // 색을 안 고르는 화면에서의 1P, 2P 색
const COLOR_KINDS = ['duel', 'raid', 'throne', 'random'];   // 색 고르기가 나오는 게임 (보스로 하는 게임과 토너먼트는 빼고)

// 캐릭터, 체력바, 이름표를 한꺼번에 칠함. hex가 null이면 기본색
function paintSide(game, i, hex) {
  const st = document.body.style, k = '--p' + (i + 1);
  game.fighters[i].color.set(hex ?? BASE_TINT[i]);
  if (hex === null) { for (const s of ['', 'i', 't']) st.removeProperty(k + s); return; }
  st.setProperty(k, cssColor(hex));
  st.setProperty(k + 'i', inkOn(hex));   // 그 색 위에 쓰는 글자색
  if (hex === 0x3a4450) st.setProperty(k + 't', '#a9b6c2'); else st.removeProperty(k + 't');   // 검정은 체력바와 이름표만 밝은 회색으로 (안 그러면 안 보임)
}

class ColorPick {
  constructor(game) {
    this.game = game; this.at = [5, 8];   // 고른 색 번호 [1P, 2P]
    try {
      const s = JSON.parse(localStorage.getItem('stickfight.color'));
      if (Array.isArray(s) && COLORS[s[0]] && COLORS[s[1]] && s[0] !== s[1]) this.at = [s[0], s[1]];
    } catch (e) {}
    this.cells = COLORS.map((c, i) => {
      const b = document.createElement('button');
      b.className = 'card tintcell';
      b.innerHTML = `<div class="own"><b class="p1">1P</b><b class="p2 name2">2P</b></div><i style="background:${cssColor(c.hex)}"></i><span>${c.name}</span>`;
      b.onclick = () => { b.blur(); this.click(i); };
      $('tints').appendChild(b);
      return b;
    });
  }
  apply() { this.at.forEach((c, i) => paintSide(this.game, i, COLORS[c].hex)); }
  reset() { [0, 1].forEach(i => paintSide(this.game, i, null)); }
  taken(i, c) { return this.game.ready[1 - i] && !this.game.solo && this.at[1 - i] === c; }   // 상대가 이미 결정한 색
  // 겹치면 i가 비켜남
  bump(i) { const free = COLORS.map((c, j) => j).filter(j => j !== this.at[1 - i]); this.at[i] = free[Math.floor(Math.random() * free.length)]; }

  draw() {
    const g = this.game;
    this.apply();
    this.cells.forEach((el, c) => {
      [0, 1].forEach(i => {
        el.classList.toggle('on' + (i + 1), this.at[i] === c);
        el.classList.toggle('done' + (i + 1), this.at[i] === c && g.ready[i]);
      });
      el.classList.toggle('taken', [0, 1].some(i => g.ready[i] && this.at[i] === c));
    });
    [0, 1].forEach(i => {
      const box = $('tint' + (i + 1));
      box.classList.toggle('yes', g.ready[i]);
      box.querySelector('strong').textContent = g.ready[i] ? '준비 완료' : i && g.solo ? '남은 색' : '고르는 중';
      box.querySelector('h3').textContent = COLORS[this.at[i]].name;
    });
  }
  move(i, d) {
    const n = COLORS.length;
    let c = this.at[i];
    do c = (c + d + n) % n; while (this.taken(i, c));
    this.at[i] = c; Sfx.tick();
    if (this.game.solo && this.at[1] === c) this.bump(1);   // 컴퓨터가 비켜줌
    this.draw();
  }
  confirm(i) {
    const g = this.game;
    if (g.stateT < 0.25 || g.ready[0] && g.ready[1]) return;   // 메뉴에서 누르던 키 연타 방지
    if (!g.ready[i] && this.taken(i, this.at[i])) return;
    g.ready[i] = !g.ready[i];
    if (g.ready[i]) {
      Sfx.ok();
      if (this.at[0] === this.at[1]) this.bump(1 - i);   // 같은 색을 보고 있던 상대는 다른 색으로
      if (g.solo) g.ready[1] = true;
      g.fighters[i].cheer = true;
    } else g.fighters[i].cheer = false;
    if (g.ready[0] && g.ready[1]) {
      g.timer = 0.8;
      try { localStorage.setItem('stickfight.color', JSON.stringify(this.at)); } catch (e) {}
    }
    this.draw();
  }
  key(c) {
    const g = this.game;
    [0, 1].forEach(i => {
      const k = g.keys(i);
      if (!k) return;
      if (k.confirm.includes(c)) return this.confirm(i);
      if (g.ready[i]) return;
      const d = k.left.includes(c) ? -1 : k.right.includes(c) ? 1 : k.up.includes(c) ? -6 : k.down.includes(c) ? 6 : 0;
      if (d) this.move(i, d);
    });
  }
  // 마우스: 아직 안 고른 사람 차례. 한 번 누르면 고르고, 한 번 더 누르면 결정
  click(c) {
    const g = this.game, i = g.ready[0] ? 1 : 0;
    if (g.ready[i] || this.taken(i, c)) return;
    if (this.at[i] === c) this.confirm(i); else this.move(i, c - this.at[i]);
  }
}
