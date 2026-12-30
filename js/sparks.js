// ───────────────────────────────────────────────────────────
//  무기별 고유 이펙트: 맞을 때 튀는 모양 (휘두를 때도 조금 나옴)
//  id: [모양들, 색들, 퍼지는 방식, 개수, 크기]
//  방식: pop 사방으로 / rise 위로 둥실 / fall 위에서 쏟아짐 / spin 빙글빙글 / line 때린 방향으로 / suck 안으로 모임
// ───────────────────────────────────────────────────────────
const SPARKS = {
  // 처음부터 있던 무기
  hook:     ['⚓', [0xdfe8ee, 0x9aa9b8], 'suck', 7, 0.55],
  flail:    ['✹●', [0x7c6cff, 0xffffff], 'pop', 9, 0.6],
  bat:      ['⚾', [0xffffff, 0xffc261], 'line', 7, 0.55],
  shield:   ['◈', [0x6fd0c5, 0xffffff], 'pop', 8, 0.55],
  great:    ['▲◆', [0xc98a4b, 0x7a5a36], 'pop', 11, 0.55],
  dual:     ['✕', [0x5fe39a, 0xd4ffe6], 'pop', 6, 0.8],
  drill:    ['⚙', [0xffd23a, 0xffffff], 'spin', 4, 0.5],
  flame:    ['♨', [0xff7a1a, 0xffd76a], 'rise', 3, 0.6],
  shotgun:  ['✸', [0xffb35c, 0xffffff], 'line', 3, 0.5],
  saw:      ['⚙', [0xff8b2b, 0xdfe8ee], 'pop', 4, 0.5],
  toy:      ['♥★', [0xff5d8f, 0xffd94a], 'pop', 12, 0.6],
  mop:      ['●○', [0x9ed6ec, 0xffffff], 'fall', 11, 0.4],
  stiletto: ['☠', [0xb02a48, 0xffffff], 'rise', 3, 0.8],
  echo:     ['◎', [0xb58cff, 0xe6d9ff], 'spin', 5, 0.7],
  mace:     ['✚', [0xfff0a0, 0x7dff9a], 'rise', 9, 0.55],
  icepick:  ['❄', [0x9beaff, 0xffffff], 'pop', 10, 0.6],
  umbrella: ['☂', [0xe85a8a, 0xffffff], 'fall', 6, 0.65],
  pogo:     ['▲', [0x66d94f, 0xd6ffc9], 'rise', 9, 0.5],
  chicken:  ['✿', [0xffe25a, 0xff8a1f, 0xffffff], 'pop', 12, 0.5],
  yoyo:     ['◉', [0xff4f6d, 0xffffff], 'spin', 5, 0.6],
  vacuum:   ['●', [0x6fa8ff, 0xffffff, 0x8a939b], 'suck', 7, 0.35],
  flag:     ['⚑', [0xff5c4a, 0xffd76a], 'rise', 6, 0.7],
  moon:     ['☾', [0xcfe0ff, 0xffe9a8], 'spin', 7, 0.75],
  foam:     ['○', [0xffffff, 0xdfe8ee], 'rise', 5, 0.55],
  gatling:  ['✦', [0xffcf5a, 0xffffff], 'line', 2, 0.45],
  laser:    ['✧◇', [0xff3d7f, 0xffffff], 'line', 14, 0.55],
  meteor:   ['★', [0xffe066, 0xffffff], 'pop', 6, 0.7],
  bees:     ['✶', [0xffb700], 'pop', 1, 0.4],
  barrier:  ['◯', [0x6fd6ff, 0xffffff], 'pop', 6, 0.6],
  rocket:   ['✺', [0xd9584a, 0xffd76a], 'pop', 9, 0.7],
  bomb:     ['✹', [0xff9a2e, 0xffe14a], 'pop', 8, 0.7],
  mine:     ['✖', [0xe8413c, 0xffe14a], 'rise', 7, 0.65],
  // 추가 무기
  cicada:   ['♬', [0xb8c95a, 0xffffff], 'pop', 7, 0.65],
  leek:     ['❧', [0x6fc74a, 0xe9ffd8], 'pop', 9, 0.65],
  slap:     ['✋', [0xffb0a0, 0xffffff], 'line', 3, 0.95],
  dict:     ['가나다라', [0x9a4a3a, 0x14202b], 'pop', 9, 0.6],
  shovel:   ['■', [0x8a5a30, 0xb98a52], 'fall', 13, 0.3],
  golf:     ['⛳●', [0xffffff, 0x4fd07a], 'line', 7, 0.55],
  stamp:    ['✪', [0xff5a5a, 0xffc9c9], 'spin', 5, 0.7],
  nunchaku: ['✴', [0xffc94d, 0xffffff], 'spin', 4, 0.6],
  tuna:     ['❅◆', [0xbfeaff, 0x5a86b8], 'fall', 12, 0.55],
  baguette: ['◗', [0xe0a050, 0xfff0c8], 'fall', 8, 0.4],
  saber:    ['╱╲', [0x4dff7a, 0xffffff], 'pop', 8, 0.8],
  dice:     ['⚀⚁⚂⚃⚄⚅', [0xffffff, 0xe8413c], 'pop', 6, 0.7],
  tnt:      ['✸✹', [0xe8413c, 0xffd76a], 'pop', 14, 0.75],
  scissors: ['✂', [0xff8ab0, 0xffffff], 'pop', 5, 0.75],
  exec:     ['♰', [0x6a3fa0, 0xd8c4ff], 'rise', 7, 0.75],
  thorn:    ['▴', [0x9a7a5a, 0xf0d2a8], 'pop', 14, 0.35],
  club:     ['₩◆', [0xffd76a, 0x7fd05a], 'fall', 11, 0.55],
  cat:      ['ㅅω', [0xffc48a, 0xff8aa0], 'rise', 2, 0.55],
  swatter:  ['⚡#', [0xf2e33a, 0xffffff], 'pop', 8, 0.65],
  magnet:   ['∩', [0xe8413c, 0x2f7bff], 'suck', 9, 0.6],
  rod:      ['➰〰', [0x4aa3c7, 0xffffff], 'rise', 7, 0.6],
  spring:   ['➿', [0xff6b3a, 0xdfe8ee], 'line', 7, 0.7],
  mic:      ['♪♫', [0xc86bff, 0xffc9ff, 0xffffff], 'rise', 10, 0.7],
  broom:    ['✦☾', [0xc79bff, 0xffe14a], 'fall', 11, 0.5],
  top:      ['➳', [0x3fc1c9, 0xffd76a], 'spin', 5, 0.55],
  boots:    ['»', [0xff5a7a, 0xffd76a], 'line', 9, 0.75],
  cannon:   ['✺●', [0x45525e, 0xffb52e], 'pop', 14, 0.6],
  web:      ['✳', [0xffffff, 0xc9d3da], 'pop', 8, 0.8],
  bubble:   ['○', [0xa8ecff, 0xffc9f4], 'rise', 8, 0.5],
  waterbomb: ['●', [0x3f9dff, 0xbfe6ff], 'fall', 14, 0.35],
  snowball: ['❆', [0xffffff, 0xbfe0f4], 'fall', 13, 0.55],
  bowling:  ['♟', [0xffffff, 0xff5a5a], 'pop', 10, 0.75],
  bouncy:   ['●', [0xff5fc4, 0xfff04a], 'pop', 10, 0.4],
  talisman: ['封', [0xffe14a, 0xd8261e], 'spin', 5, 0.75],
  cards:    ['♥♠♦♣', [0xff4a5a, 0xffffff], 'pop', 4, 0.6],
  sniper:   ['⊕', [0xfff6c0, 0xff4a3a], 'line', 6, 0.8],
  hole:     ['✧', [0x8b5fff, 0xd8c4ff], 'suck', 14, 0.55],
  swap:     ['⇄', [0x3ad6b0, 0xffffff], 'spin', 6, 0.8],
  ghost:    ['ᗣ', [0xc9b8ff, 0xffffff], 'rise', 6, 0.75],
  flute:    ['♩♪♥', [0xffb84a, 0xff8ac0], 'spin', 8, 0.65],
  molotov:  ['♨✹', [0xff7a2a, 0xffd76a], 'rise', 9, 0.65],
  plunger:  ['◓', [0xd8463a, 0xffd0c8], 'pop', 6, 0.6],
  fart:     ['☁', [0xa9c23a, 0xd6e07a], 'rise', 2, 0.7],
  drone:    ['⌖', [0x55e6ff], 'pop', 2, 0.6],
  turret:   ['✦', [0xb6ff7a, 0x5fbf6a], 'pop', 4, 0.5],
  pillar:   ['▲', [0xb59a6a, 0x7a6240], 'rise', 12, 0.5],
  clock:    ['⏱⌛', [0xffd76a, 0xffffff], 'spin', 7, 0.7],
  roomba:   ['✱', [0x35e07a, 0xe9eef2], 'line', 6, 0.55],
  raincloud: ['⚡', [0xffe14a, 0x8fdcff], 'fall', 6, 0.7],
};

const GLYPHS = {};
function glyphTexture(ch, color) {
  const key = ch + color;
  if (GLYPHS[key]) return GLYPHS[key];
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = 64;
  x.font = '900 44px "Segoe UI Symbol", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = color === 0x14202b ? '#ffffff' : '#14202b'; x.strokeText(ch + '\uFE0E', 32, 35);
  x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.fillText(ch + '\uFE0E', 32, 35);
  const t = GLYPHS[key] = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 모양 조각을 뿌림. n을 주면 개수를 바꿈
FX.prototype.spark = function (id, x, y, dir = 1, n) {
  const s = SPARKS[id];
  if (!s || this.temps.length > 150) return;
  const [chars, colors, way, count, size] = s, list = [...chars], total = n || count;
  for (let i = 0; i < total; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture(list[i % list.length], colors[i % colors.length]), transparent: true, depthWrite: false, depthTest: false }));
    m.renderOrder = 8;
    const a = i / total * 6.283 + rand(-0.3, 0.3), r = rand(0.8, 1.25), turn = rand(-5, 5), z = size * r * 1.25;
    let at;
    if (way === 'rise') { const ox = rand(-0.8, 0.8), v = rand(1.6, 3.2); at = t => [ox + Math.sin(t * 7 + i) * 0.2, -0.3 + v * t]; }
    else if (way === 'fall') { const vx = rand(-3.4, 3.4), vy = rand(4, 8); at = t => [vx * t, 0.3 + vy * t - 11 * t * t]; }
    else if (way === 'spin') at = t => { const q = a + t * 9, d = 0.5 + t * 2.1; return [Math.cos(q) * d, Math.sin(q) * d]; };
    else if (way === 'line') { const v = rand(4, 9), vy = rand(-1.6, 2.2); at = t => [dir * v * t * (1 - t * 0.5), vy * t]; }
    else if (way === 'suck') at = t => { const d = 2.3 * Math.max(0, 1 - t * 1.9); return [Math.cos(a) * d, Math.sin(a) * d]; };
    else { const v = rand(3, 5.5); at = t => { const d = v * t * (1 - t * 0.6); return [Math.cos(a) * d, Math.sin(a) * d + 0.1]; }; }
    this.temp(m, rand(0.45, 0.7), (k, o) => { const [dx, dy] = at(k * 0.62); o.position.set(x + dx, y + dy, 0.7); o.scale.setScalar(z * (k < 0.15 ? 0.5 + k * 3.4 : 1)); o.material.opacity = k > 0.6 ? (1 - k) / 0.4 : 1; o.material.rotation = way === 'rise' ? Math.sin(k * 9 + i) * 0.3 : turn * k * (way === 'line' ? 0.3 : 1); });
  }
};
