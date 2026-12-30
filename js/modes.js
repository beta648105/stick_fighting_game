// ───────────────────────────────────────────────────────────
//  게임 종류와 메뉴, 왕좌 뺏기 / 랜덤 무기전 규칙
//  "그 외"에 새 콘텐츠를 넣으려면 MODES에 한 줄 추가
// ───────────────────────────────────────────────────────────
const MODES = {
  raid:   { name: '보스 레이드', rule: '둘이 힘을 합쳐 보스 8마리를 차례로 잡기', solo: '컴퓨터와 협동', duo: '친구와 협동' },
  throne: { name: '왕좌 뺏기', rule: '꼭대기 왕좌를 혼자 차지한 시간이 먼저 30초가 되면 승리! 쓰러져도 2초 뒤에 부활', solo: '컴퓨터와 대결', duo: '친구와 대결' },
  brawl:  { name: '보스 난투', rule: '보스를 하나씩 골라서 치고받기! 공격과 필살기가 보스마다 다름. 3판 2선승', solo: '컴퓨터와 대결', duo: '친구와 대결' },
  rampage: { name: '보스 되기' },
  random: { name: '랜덤 무기전', rule: '7초마다 둘 다 무기가 랜덤으로 바뀜. 3판 2선승', solo: '컴퓨터와 대결', duo: '친구와 대결' },
  cup:    { name: '토너먼트' },
};
const THRONE = { goal: 30, half: 2.9, y: 6.4, height: 3.2, respawn: 2 };   // 이기는 데 필요한 초, 왕좌 구역 크기, 부활 시간
const RANDOM = { every: 7 };   // 무기가 바뀌는 간격(초)

// 메뉴 화면. go(game)는 골랐을 때 할 일
function menuPage(game, page) {
  if (page === 'main') return {
    title: '게임 고르기', back: null,
    items: [
      { name: '1인 격투', sub: '컴퓨터와 대결', go: () => game.startGame('duel', true) },
      { name: '2인 격투', sub: '친구와 대결', go: () => game.startGame('duel', false) },
      { name: '그 외', sub: '다른 게임들', go: () => game.openMenu('other') },
    ],
  };
  if (page === 'other') return {
    title: '그 외', back: 'main', cols: 3,
    items: Object.keys(MODES).map(k => ({ name: MODES[k].name, go: () => k === 'cup' ? game.cup.open() : game.openMenu(k) })),
  };
  if (page === 'rampage') return {
    title: '보스 되기', rule: `보스가 되어 ${RAMPAGE.time}초 동안 쪼꼬미를 몇 마리나 잡을까? 황금 쪼꼬미는 ${RAMPAGE.goldScore}마리!`, back: 'other', cols: 4,
    items: BOSSES.map((b, i) => ({ name: b.name, img: bossIcons(game)[i], sub: Records.get(i) ? `최고 ${Records.get(i)}마리` : '기록 없음', go: () => game.startGame('rampage', true, i) })),
  };
  const m = MODES[page];
  return {
    title: m.name, rule: m.rule, back: 'other',
    items: [
      { name: '혼자서', sub: m.solo, go: () => game.startGame(page, true) },
      { name: '둘이서', sub: m.duo, go: () => game.startGame(page, false) },
    ],
  };
}

// ── 왕좌 뺏기 ──
const Throne = {
  start(game) { game.crown = [0, 0]; game.holder = -1; game.fallen = [0, 0]; },
  inside: f => !f.dead && Math.abs(f.x) < THRONE.half && f.y > THRONE.y - 0.2 && f.y < THRONE.y + THRONE.height,
  step(game, dt) {
    game.fighters.forEach((f, i) => {
      if (f.hp <= 0 && !f.dead) {   // 쓰러짐
        const foe = game.fighters[1 - i];
        f.dead = true; f.attack = null; game.fallen[i] = THRONE.respawn;
        for (const k of ['burn', 'shock', 'slow', 'poison', 'confuse', 'bleed', 'vuln', 'float', 'bound', 'haste', 'small', 'slip', 'ice', 'power']) f[k] = 0;
        f.vx = (Math.sign(f.x - foe.x) || 1) * 7; f.vy = 11; f.grounded = false;
        game.fx.burst(f.x, f.y + 1, 34, [0xffffff, f.color.getHex()], 13, { size: 0.16, life: 0.9 });
        game.fx.shake = 0.5; Sfx.ko();
      } else if (f.dead && (game.fallen[i] -= dt) <= 0) {   // 자기 쪽 위에서 부활
        f.reset(i ? 8.5 : -8.5);
        f.y = 9; f.vy = 0; f.grounded = false; f.invuln = 1.5;
        game.fx.ring(f.x, f.y + 1, f.color.getHex(), 2.4, 0.4); Sfx.heal();
      }
    });
    const on = game.fighters.map(Throne.inside), was = game.holder;
    game.holder = on[0] === on[1] ? -1 : on[0] ? 0 : 1;
    game.contest = on[0] && on[1];
    if (game.holder !== was && game.holder >= 0) { const f = game.fighters[game.holder]; game.fx.ring(0, THRONE.y + 0.1, f.color.getHex(), 3.4, 0.4, true); Sfx.ok(); }
    if (game.holder < 0) return;
    const c = game.crown, before = c[game.holder];
    c[game.holder] = Math.min(THRONE.goal, before + dt);
    if (THRONE.goal - c[game.holder] < 5 && Math.floor(before) !== Math.floor(c[game.holder])) Sfx.tick();
    if (c[game.holder] >= THRONE.goal) {
      game.winner = game.holder; game.wins[game.winner] = WIN_ROUNDS;
      game.fx.shake = 0.6; Sfx.bell();
      game.setState('ko'); game.banner('왕좌 차지!', 'go2');
    }
  },
};

// ── 랜덤 무기전 ──
const RandomWeapons = {
  start(game) { game.swapT = RANDOM.every; RandomWeapons.swap(game, true); },
  swap(game, quiet) {
    const old = game.fighters.map(f => f.weapon), next = [];
    game.fighters.forEach((f, i) => {
      do next[i] = pickOne(WEAPONS); while (old.includes(next[i]) || next[i] === next[0] && i);
      f.setWeapon(next[i]); f.attack = null; f.reload = 0; f.combo = 0;
      $('wname' + (i + 1)).textContent = next[i].name;
      if (quiet) return;
      game.fx.ring(f.x, f.y + 1.1, next[i].color, 2, 0.35);
      game.fx.burst(f.x, f.y + 1.2, 18, [0xffffff, next[i].color], 8, { size: 0.14 });
      game.fx.number(next[i].name + '!', f.x, f.y + 2.9, 'swap', game.camera);
    });
    if (!quiet) { Sfx.homer(); }
  },
  step(game, dt) {
    const before = game.swapT;
    game.swapT -= dt;
    if (game.swapT <= 3 && Math.ceil(before) !== Math.ceil(game.swapT) && game.swapT > 0) Sfx.tick();
    if (game.swapT <= 0) { game.swapT += RANDOM.every; RandomWeapons.swap(game); }
  },
};
