// ───────────────────────────────────────────────────────────
//  무기 데이터 — 밸런스는 여기 숫자만 고치면 됩니다
//  원칙: 같은 시간 동안 다 맞혔을 때 근거리 데미지 > 원거리 데미지
//  type: melee 근거리 / mid 중거리 / ranged 원거리
//
//  dmg      한 방 데미지 (체력은 100)
//  cool     공격 한 번에 걸리는 총 시간(초). 작을수록 빠름
//  windup   버튼을 누르고 실제로 공격이 나가기까지의 시간(초)
//  reach    근거리 사거리
//  kx, ky   맞은 상대가 밀려나는 힘 (가로, 세로)
//  stun     맞은 뒤 잠깐 못 움직이는 시간(초)
//  armor    true면 맞아도 공격이 끊기지 않음
// ───────────────────────────────────────────────────────────
const WEAPONS = [
  {
    id: 'sword', name: '불꽃 검', type: 'melee', color: 0xff6a1a,
    desc: '맞으면 2초 동안 불타서 추가 데미지', speedLabel: '보통',
    dmg: 13, cool: 0.5, windup: 0.09, active: 0.1, reach: 2.5, kx: 8, ky: 6, stun: 0.2,
    effect: 'burn',
  },
  {
    id: 'hammer', name: '번개 망치', type: 'melee', color: 0xffe14a,
    desc: '맞으면 감전돼서 잠깐 기절. 맞아도 안 끊김', speedLabel: '느림',
    dmg: 18, cool: 1.1, windup: 0.34, active: 0.1, reach: 2.6, kx: 13, ky: 9, stun: 0.3,
    effect: 'shock', armor: true,
  },
  {
    id: 'dagger', name: '흡혈 단검', type: 'melee', color: 0xff2f55,
    desc: '때릴 때마다 내 체력 3 회복', speedLabel: '빠름',
    dmg: 9, cool: 0.34, windup: 0.05, active: 0.09, reach: 1.9, kx: 5, ky: 3, stun: 0.14,
    effect: 'leech',
  },
  {
    id: 'spear', name: '폭풍 창', type: 'melee', color: 0x8ff0ff,
    desc: '사거리가 제일 길고, 바람으로 멀리 날려버림', speedLabel: '보통',
    dmg: 11, cool: 0.55, windup: 0.11, active: 0.09, reach: 3.6, kx: 18, ky: 7, stun: 0.24,
    effect: 'gust',
  },
  {
    id: 'fist', name: '로켓 주먹', type: 'melee', color: 0xff5a36,
    desc: '맞힌 횟수가 쌓여서 3번째는 무조건 어퍼컷. 쉬어도 안 사라짐', speedLabel: '아주 빠름',
    dmg: 6, cool: 0.27, windup: 0.04, active: 0.08, reach: 1.7, kx: 3, ky: 2, stun: 0.13,
    effect: 'combo',
  },
  {
    id: 'axe', name: '분노 도끼', type: 'melee', color: 0xd3221a,
    desc: '내 체력이 적을수록 데미지 증가 (최대 1.6배)', speedLabel: '조금 느림',
    dmg: 14, cool: 0.68, windup: 0.17, active: 0.1, reach: 2.4, kx: 10, ky: 7, stun: 0.24,
    effect: 'rage',
  },
  {
    id: 'scythe', name: '그림자 낫', type: 'melee', color: 0x3d4f9f,
    desc: '맞히면 상대 등 뒤로 순간이동', speedLabel: '보통',
    dmg: 9, cool: 0.58, windup: 0.12, active: 0.1, reach: 2.9, kx: 6, ky: 5, stun: 0.24,
    effect: 'warp',
  },
  {
    id: 'katana', name: '벚꽃 카타나', type: 'melee', color: 0xff9ccc,
    desc: '앞으로 빠르게 돌진하면서 베기', speedLabel: '보통',
    dmg: 12, cool: 0.6, windup: 0.1, active: 0.16, reach: 1.9, kx: 6, ky: 7, stun: 0.22,
    effect: 'dash', dash: 24,
  },
  {
    id: 'pan', name: '프라이팬', type: 'melee', color: 0xffe9a8,
    desc: '맞으면 어질어질. 1.2초 동안 좌우가 반대로', speedLabel: '보통',
    dmg: 11, cool: 0.52, windup: 0.1, active: 0.1, reach: 2.1, kx: 8, ky: 6, stun: 0.2,
    effect: 'confuse',
  },
  {
    id: 'bo', name: '회전 봉', type: 'melee', color: 0xffb43c,
    desc: '봉을 돌리며 앞뒤로 3번 연속 타격', speedLabel: '매우 느림', dmgLabel: '5 x 3',
    dmg: 5, cool: 1.5, windup: 0.08, active: 0.42, reach: 1.9, kx: 11, ky: 8, stun: 0.2,
    effect: 'spin', multi: 3,   // multi: 한 번 공격에 때리는 횟수 (마지막 타격만 멀리 날림)
  },
  {
    id: 'bat', name: '홈런 배트', type: 'melee', color: 0xffc261,
    desc: '4번에 1번꼴로 홈런. 데미지 2배로 날려버림', speedLabel: '보통',
    dmg: 11, cool: 0.6, windup: 0.13, active: 0.1, reach: 2.3, kx: 9, ky: 6, stun: 0.22,
    effect: 'homer',
  },
  {
    id: 'shield', name: '튕김 방패', type: 'melee', color: 0x6fd0c5,
    desc: '공격하는 동안 앞을 막고, 날아온 걸 되돌려보냄', speedLabel: '보통',
    dmg: 10, cool: 0.52, windup: 0.06, active: 0.12, reach: 1.8, kx: 11, ky: 5, stun: 0.2,
    effect: 'guard',
  },
  {
    id: 'great', name: '지진 대검', type: 'melee', color: 0xc98a4b,
    desc: '땅을 치면 앞으로 충격파가 나감 (데미지 6)', speedLabel: '느림',
    dmg: 17, cool: 0.95, windup: 0.26, active: 0.1, reach: 2.8, kx: 11, ky: 9, stun: 0.28,
    effect: 'quake', wave: { dmg: 6, speed: 15, life: 0.42, radius: 0.5, gravity: 0 },
  },
  {
    id: 'dual', name: '질풍 쌍검', type: 'melee', color: 0x5fe39a,
    desc: '두 번 베고, 맞히면 1.5초 동안 빨라짐', speedLabel: '빠름', dmgLabel: '6 x 2',
    dmg: 6, cool: 0.52, windup: 0.06, active: 0.24, reach: 2.1, kx: 6, ky: 5, stun: 0.18,
    effect: 'haste', multi: 2, front: true,
  },
  {
    id: 'claw', name: '맹수 발톱', type: 'melee', color: 0xc2183c,
    desc: '출혈. 맞은 상대는 움직일수록 피가 닳음', speedLabel: '빠름',
    dmg: 8, cool: 0.38, windup: 0.05, active: 0.09, reach: 1.8, kx: 5, ky: 3, stun: 0.14,
    effect: 'bleed',
  },
  {
    id: 'drill', name: '돌격 드릴', type: 'melee', color: 0xffd23a,
    desc: '앞으로 밀고 가면서 5번 연속으로 뚫음', speedLabel: '조금 느림', dmgLabel: '3 x 5',
    dmg: 3, cool: 0.8, windup: 0.12, active: 0.45, reach: 1.9, kx: 13, ky: 8, stun: 0.2,
    effect: 'drill', multi: 5, front: true, carry: 8,   // carry: 밀고 가는 속도
  },
  {
    id: 'hook', name: '갈고리 사슬', type: 'mid', color: 0x9aa9b8,
    desc: '사거리가 제일 길고, 맞은 상대를 코앞으로 끌고 옴', speedLabel: '조금 느림',
    dmg: 11, cool: 0.75, windup: 0.16, active: 0.08, reach: 6.2, tall: 1.4, kx: 0, ky: 5, stun: 0.26,
    effect: 'hook',
  },
  {
    id: 'flail', name: '사슬 철퇴', type: 'mid', color: 0x7c6cff,
    desc: '맞으면 3초 동안 받는 데미지 1.3배', speedLabel: '느림',
    dmg: 13, cool: 0.8, windup: 0.2, active: 0.1, reach: 4, kx: 8, ky: 7, stun: 0.24,
    effect: 'vuln',
  },
  {
    id: 'trident', name: '물 삼지창', type: 'mid', color: 0x2f9dff,
    desc: '맞으면 물방울에 갇혀 1초 동안 둥둥 뜸', speedLabel: '보통',
    dmg: 12, cool: 0.66, windup: 0.13, active: 0.09, reach: 4.2, tall: 1.8, kx: 4, ky: 9, stun: 0.24,
    effect: 'float',
  },
  {
    id: 'flame', name: '화염방사기', type: 'mid', color: 0xff7a1a,
    desc: '앞으로 불을 뿜어 4번 태움', speedLabel: '조금 느림', dmgLabel: '3 x 4',
    dmg: 3, cool: 0.76, windup: 0.1, active: 0.48, reach: 3.9, tall: 1.9, kx: 6, ky: 3, stun: 0.12,
    effect: 'flame', multi: 4, front: true,
  },
  {
    id: 'vine', name: '덩굴 지팡이', type: 'mid', color: 0x3fae3a,
    desc: '맞으면 덩굴에 묶여 1초 동안 이동, 점프 불가', speedLabel: '보통',
    dmg: 11, cool: 0.66, windup: 0.15, active: 0.08, reach: 4.8, tall: 1.5, kx: 0, ky: 2, stun: 0.16,
    effect: 'root',
  },
  {
    id: 'whip', name: '채찍', type: 'mid', color: 0xe0843a,
    desc: '일자로 길게 때림. 끝부분에 맞을수록 아픔', speedLabel: '보통', dmgLabel: '7~16',
    dmg: 7, farDmg: 16, cool: 0.64, windup: 0.14, active: 0.08, reach: 5.2, tall: 1.3, kx: 7, ky: 4, stun: 0.2,
    effect: 'whip',
  },
  {
    id: 'bow', name: '얼음 활', type: 'ranged', color: 0x7fe3ff,
    desc: '맞으면 1.5초 동안 느려짐', speedLabel: '보통',
    dmg: 8, cool: 0.54, windup: 0.11, active: 0.05, kx: 4, ky: 2, stun: 0.14,
    effect: 'slow', shot: { speed: 25, up: 1.5, gravity: 5, life: 1.0, radius: 0.35 },
  },
  {
    id: 'bomb', name: '폭탄', type: 'ranged', color: 0xff9a2e,
    desc: '포물선으로 던지고 주변까지 폭발', speedLabel: '조금 느림',
    dmg: 11, cool: 0.72, windup: 0.13, active: 0.05, kx: 11, ky: 10, stun: 0.25,
    effect: 'blast', shot: { speed: 13, up: 7, gravity: 30, life: 2.2, radius: 0.4, splash: 2.3 },
  },
  {
    id: 'staff', name: '중력 지팡이', type: 'ranged', color: 0x1fe0a4,
    desc: '느린 유도탄. 맞은 상대를 내 쪽으로 당김', speedLabel: '보통',
    dmg: 8, cool: 0.58, windup: 0.12, active: 0.05, kx: -11, ky: 5, stun: 0.25,
    effect: 'pull', shot: { speed: 12, up: 0, gravity: 0, life: 1.6, radius: 0.5, homing: 7 },
  },
  {
    id: 'boomerang', name: '부메랑', type: 'ranged', color: 0x3f8cff,
    desc: '갔다가 돌아오면서 한 번 더 때림', speedLabel: '느림',
    dmg: 7, cool: 0.85, windup: 0.12, active: 0.05, kx: 4, ky: 3, stun: 0.14,
    effect: 'return', shot: { speed: 23, up: 0, gravity: 0, life: 1.8, radius: 0.5, back: 40 },
  },
  {
    id: 'blowgun', name: '독침', type: 'ranged', color: 0x8fe02e,
    desc: '연사 가능. 3번까지 겹치는 독', speedLabel: '아주 빠름',
    dmg: 4, cool: 0.3, windup: 0.06, active: 0.04, kx: 2, ky: 1, stun: 0.08,
    effect: 'poison', shot: { speed: 27, up: 0.6, gravity: 4, life: 0.6, radius: 0.3 },
  },
  {
    id: 'shotgun', name: '샷건', type: 'ranged', color: 0xffb35c,
    desc: '5발이 퍼져 나감. 가까울수록 많이 맞음', speedLabel: '느림', dmgLabel: '4 x 5',
    dmg: 4, cool: 1.05, windup: 0.1, active: 0.05, kx: 6, ky: 3, stun: 0.14,
    effect: 'pellets', pellets: 5, spread: 5.2, shot: { speed: 25, up: 0, gravity: 0, life: 0.34, radius: 0.22 },
  },
  {
    id: 'mine', name: '지뢰', type: 'ranged', color: 0xe8413c,
    desc: '5개까지 설치. 밟으면 같은 층이 다 터지고, 직접 맞히면 붙어서 3초 뒤 폭발', speedLabel: '조금 느림', dmgLabel: '개당 12',
    dmg: 12, cool: 0.8, windup: 0.14, active: 0.05, kx: 9, ky: 13, stun: 0.28,
    effect: 'blast', shot: { speed: 6, up: 4, gravity: 30, life: 14, radius: 0.4, splash: 2.1, mine: 5, stick: 3 },   // mine: 최대 개수, stick: 상대에게 붙은 뒤 터지기까지의 시간(초)
  },
  {
    id: 'storm', name: '폭풍의 쇄도', type: 'ranged', color: 0x4db4ff,
    desc: '상대가 있던 자리에 0.35초 뒤 천둥. 위아래 다 뚫음', speedLabel: '느림',
    dmg: 20, cool: 1.1, windup: 0.35, active: 0.05, kx: 4, ky: 10, stun: 0.25,
    effect: 'thunder', strike: { delay: 0.35, width: 0.8 },   // delay: 버튼을 누르고 천둥이 떨어지기까지의 시간(초). 0이면 바로
  },
  // ── 추가 무기 20개. look: 휘두르는 모양(slash/thrust/line/slam), anim: 동작을 빌려올 무기 ──
  {
    id: 'saw', name: '전기톱', type: 'melee', color: 0xff8b2b, look: 'grind', anim: 'dagger',
    desc: '연속 톱질. 계속 맞을수록 데미지가 커짐', speedLabel: '보통', dmgLabel: '1+2+3+4+5',
    dmg: 1, ramp: 1, cool: 0.78, windup: 0.1, active: 0.5, reach: 2.1, kx: 8, ky: 6, stun: 0.16,
    effect: 'saw', multi: 5, front: true,
  },
  {
    id: 'toy', name: '뿅망치', type: 'melee', color: 0xff5d8f, look: 'slam', anim: 'sword',
    desc: '공중에서 맞히면 메테오 스매시! 땅에 박혀서 못 움직임', speedLabel: '보통',
    dmg: 10, cool: 0.52, windup: 0.1, active: 0.1, reach: 2.2, kx: 6, ky: 5, stun: 0.18,
    effect: 'meteor',
  },
  {
    id: 'mop', name: '젖은 대걸레', type: 'melee', color: 0x7fc8e8, look: 'slash', anim: 'sword',
    desc: '맞으면 2초 동안 바닥에서 미끄러짐', speedLabel: '보통',
    dmg: 11, cool: 0.55, windup: 0.11, active: 0.1, reach: 2.7, kx: 12, ky: 4, stun: 0.2,
    effect: 'slip',
  },
  {
    id: 'stiletto', name: '암살자 비수', type: 'melee', color: 0x5a5f7a, look: 'thrust', anim: 'dagger',
    desc: '등 뒤에서 찌르면 데미지 3배', speedLabel: '빠름', dmgLabel: '7 / 뒤 21',
    dmg: 7, cool: 0.36, windup: 0.05, active: 0.09, reach: 1.9, kx: 4, ky: 3, stun: 0.14,
    effect: 'backstab',
  },
  {
    id: 'echo', name: '메아리 검', type: 'melee', color: 0xb58cff, look: 'slash', anim: 'sword',
    desc: '0.7초 뒤에 같은 자리가 한 번 더 베임', speedLabel: '보통', dmgLabel: '8 + 6',
    dmg: 8, cool: 0.56, windup: 0.1, active: 0.1, reach: 2.4, kx: 7, ky: 5, stun: 0.2,
    effect: 'echo',
  },
  {
    id: 'mace', name: '치유 메이스', type: 'melee', color: 0xfff0a0, look: 'slam', anim: 'sword',
    desc: '때리면 우리 편 모두 체력 2 회복', speedLabel: '보통',
    dmg: 11, cool: 0.58, windup: 0.13, active: 0.1, reach: 2.2, kx: 8, ky: 6, stun: 0.2,
    effect: 'holy',
  },
  {
    id: 'icepick', name: '빙하 도끼', type: 'melee', color: 0x9beaff, look: 'slash', anim: 'sword',
    desc: '3번 맞히면 꽁꽁 얼어서 0.9초 못 움직임', speedLabel: '보통',
    dmg: 11, cool: 0.56, windup: 0.11, active: 0.1, reach: 2.3, kx: 6, ky: 4, stun: 0.18,
    effect: 'freeze',
  },
  {
    id: 'umbrella', name: '우산', type: 'melee', color: 0xe85a8a, look: 'thrust', anim: 'dagger',
    desc: '떨어질 때 둥실둥실. 아래 키를 누르면 빨리 내려감', speedLabel: '보통',
    dmg: 11, cool: 0.48, windup: 0.08, active: 0.1, reach: 2.6, kx: 9, ky: 8, stun: 0.2,
    effect: 'umbrella', glide: 4.5,
  },
  {
    id: 'pogo', name: '스카이콩콩', type: 'melee', color: 0x66d94f, look: 'slam', anim: 'hammer',
    desc: '공중에서 쓰면 밑을 찍고 다시 튀어오름', speedLabel: '보통',
    dmg: 13, cool: 0.55, windup: 0.08, active: 0.3, reach: 1.7, kx: 6, ky: 6, stun: 0.22,
    effect: 'pogo', pogo: true,
  },
  {
    id: 'chicken', name: '고무 닭', type: 'melee', color: 0xffe25a, look: 'slash', anim: 'sword',
    desc: '때릴 때마다 무슨 효과가 나올지 모름', speedLabel: '빠름',
    dmg: 9, cool: 0.42, windup: 0.07, active: 0.1, reach: 2.2, kx: 7, ky: 6, stun: 0.16,
    effect: 'random',
  },
  {
    id: 'yoyo', name: '요요', type: 'mid', color: 0xff4f6d, look: 'line', anim: 'whip',
    desc: '갈 때 한 번, 돌아올 때 한 번 때림', speedLabel: '빠름', dmgLabel: '6 x 2',
    dmg: 6, cool: 0.6, windup: 0.09, active: 0.3, reach: 4.8, tall: 1.4, kx: 4, ky: 4, stun: 0.16,
    effect: 'yoyo', multi: 2, front: true,
  },
  {
    id: 'vacuum', name: '진공청소기', type: 'mid', color: 0x6fa8ff, look: 'suck', anim: 'flame',
    desc: '앞에 있는 상대를 쭉쭉 빨아들임', speedLabel: '느림', dmgLabel: '3 x 4',
    dmg: 3, cool: 0.95, windup: 0.08, active: 0.5, reach: 5, tall: 2, kx: 9, ky: 6, stun: 0.12,
    effect: 'suck', multi: 4, front: true, suck: 7,
  },
  {
    id: 'flag', name: '응원 깃발', type: 'mid', color: 0xff5c4a, look: 'slash', anim: 'sword',
    desc: '맞히면 4초 동안 우리 편 모두 데미지 1.25배', speedLabel: '보통',
    dmg: 11, cool: 0.7, windup: 0.14, active: 0.1, reach: 3.8, kx: 8, ky: 5, stun: 0.2,
    effect: 'power',
  },
  {
    id: 'moon', name: '달빛 언월도', type: 'mid', color: 0xcfe0ff, look: 'around', anim: 'bo',
    desc: '앞뒤로 크게 한 바퀴 휘두름', speedLabel: '조금 느림',
    dmg: 14, cool: 0.78, windup: 0.16, active: 0.16, reach: 3.7, kx: 11, ky: 8, stun: 0.24,
    effect: 'moon', multi: 1,
  },
  {
    id: 'foam', name: '소화기', type: 'mid', color: 0xf2f6f8, look: 'foam', anim: 'flame',
    desc: '상대는 느려지고, 나한테 걸린 나쁜 효과는 사라짐', speedLabel: '조금 느림', dmgLabel: '3 x 4',
    dmg: 3, cool: 0.76, windup: 0.08, active: 0.46, reach: 4.2, tall: 2, kx: 7, ky: 4, stun: 0.12,
    effect: 'foam', multi: 4, front: true,
  },
  {
    id: 'gatling', name: '기관총', type: 'ranged', color: 0xffcf5a, anim: 'blowgun', pref: 6,
    desc: '한 번에 6발을 드르륵 갈김', speedLabel: '보통', dmgLabel: '2 x 6',
    dmg: 2, cool: 0.85, windup: 0.1, active: 0.05, kx: 2, ky: 1, stun: 0.06,
    effect: 'bullet', burst: 6, shot: { speed: 28, up: 0, gravity: 0, life: 0.5, radius: 0.22, shape: 'bullet' },
  },
  {
    id: 'rocket', name: '로켓 발사기', type: 'ranged', color: 0xd9584a, anim: 'blowgun', pref: 8,
    desc: '상대를 쫓아가서 터지는 로켓', speedLabel: '매우 느림',
    dmg: 13, cool: 1.5, windup: 0.18, active: 0.05, kx: 10, ky: 10, stun: 0.26,
    effect: 'blast', shot: { speed: 11, up: 3, gravity: 0, life: 2, radius: 0.4, splash: 1.9, turn: 2.6, shape: 'missile' },
  },
  {
    id: 'laser', name: '레이저 총', type: 'ranged', color: 0xff3d7f, anim: 'blowgun', pref: 8,
    desc: '잠깐 모았다가 맵 끝까지 닿는 빔', speedLabel: '느림',
    dmg: 20, cool: 1.05, windup: 0.38, active: 0.05, kx: 7, ky: 4, stun: 0.24,
    effect: 'laser', beam: true,
  },
  {
    id: 'meteor', name: '별똥별 지팡이', type: 'ranged', color: 0xffe066, anim: 'staff', pref: 8,
    desc: '상대 머리 위에서 별 4개가 떨어짐', speedLabel: '느림', dmgLabel: '6 x 4',
    dmg: 6, cool: 1.1, windup: 0.2, active: 0.05, kx: 4, ky: 6, stun: 0.16,
    effect: 'star', rain: 4, shot: { speed: 0, up: -19, gravity: 6, life: 1.6, radius: 0.4, shape: 'star' },
  },
  {
    id: 'bees', name: '벌집', type: 'ranged', color: 0xffb700, anim: 'bomb', pref: 7,
    desc: '벌 20마리가 떼로 쫓아가서 따끔따끔. 공격에 맞으면 벌이 죽음', speedLabel: '느림', dmgLabel: '0.1 x 20',
    dmg: 0.1, cool: 1.0, windup: 0.14, active: 0.05, kx: 3, ky: 2, stun: 0.1,
    effect: 'sting', swarm: 20, shot: { speed: 8.5, up: 4, gravity: 0, life: 2.6, radius: 0.3, turn: 6, shape: 'bee' },
  },
  {
    id: 'barrier', name: '베리어', type: 'mid', color: 0x6fd6ff, anim: 'staff',
    desc: '1초 동안 원거리 공격을 전부 반격. 근접은 맞기 직전에 딱 맞춰 쓰면 카운터', speedLabel: '느림', dmgLabel: '1 + 반격',
    dmg: 1, cool: 1.5, windup: 0.05, active: 0.95, reach: 1.7, kx: 9, ky: 4, stun: 0,
    effect: 'barrier', barrier: { time: 1, perfect: 0.2, radius: 1.7, rate: 1.5, min: 10 },
    // time: 펼치는 시간, perfect: 근접 카운터가 되는 시간(쓴 직후), rate: 카운터는 상대 데미지의 몇 배, min: 카운터 최소 데미지
  },
];

// 데미지는 정수로 (최소 1). 원래 1보다 작은 무기는 소수 그대로
const roundDmg = (d, w) => w && w.dmg < 1 ? Math.round(d * 100) / 100 : Math.max(1, Math.round(d));

const EFFECTS = {
  shrink: { time: 3, rate: 0.75 },          // 작아진 동안 주는 데미지 비율
  slip:  { time: 2 },
  backstab: { rate: 3 },
  meteor: { time: 0.9, speed: 34, immune: 2.6 },   // 땅에 박혀 있는 시간, 내리꽂는 속도, 다시 박히기까지의 시간
  echo:  { delay: 0.7, dmg: 6 },
  holy:  { heal: 2 },
  freeze: { stacks: 3, time: 0.9 },
  power: { time: 4, rate: 1.25 },
  random: ['burn', 'slow', 'confuse', 'poison', 'bleed', 'vuln', 'float', 'shrink', 'slip', 'root'],
  burn:  { time: 2, tick: 0.5, dmg: 1 },
  shock: { time: 0.5, immune: 1.8 },   // immune: 연속 기절 방지 시간
  leech: { heal: 3 },
  slow:  { time: 1.5, rate: 0.5 },
  combo: { dmg: 8, ky: 16 },   // 3번째 주먹 추가 데미지와 띄우는 힘
  homer: { chance: 0.25, dmg: 11, kx: 27, ky: 13 },
  guard: { time: 0.42, rate: 0.3 },         // 막는 시간, 막았을 때 받는 데미지 비율
  haste: { time: 1.5, rate: 1.4 },
  bleed: { time: 2.5, step: 2.4 },          // step: 이만큼 움직일 때마다 1 데미지
  vuln:  { time: 3, rate: 1.3 },
  float: { time: 1 },
  flame: { time: 1 },
  root:  { time: 1, immune: 2.4 },
  rage:  { bonus: 0.6 },
  confuse: { time: 1.2 },
  poison: { time: 3, tick: 1, max: 3 },     // 1초마다 겹친 수만큼 데미지
};

// ── 3D 무기 모델 (손 기준, +Y가 날 방향) ──
const TOON_STEPS = (() => {
  const t = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
const toon = (color, extra) => new THREE.MeshToonMaterial({ color, gradientMap: TOON_STEPS, ...extra });
const glow = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });
const INK = new THREE.MeshBasicMaterial({ color: 0x14202b, side: THREE.BackSide });

function part(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function buildWeapon(id) {
  const g = new THREE.Group();
  const wood = toon(0x7a4a2b), steel = toon(0xdfe8ee), dark = toon(0x33414d);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  const own = WEAPONS.find(w => w.id === id);
  if (own && own.model) { own.model(KIT, g); return g; }   // 추가 무기 (arsenal.js)
  if (id === 'sword') {
    part(g, cyl(0.05, 0.05, 0.34), wood);
    part(g, box(0.12, 0.09, 0.46), dark, 0, 0.2, 0);
    part(g, box(0.07, 1.15, 0.2), glow(0xff6a1a), 0, 0.82, 0);
    part(g, box(0.09, 1.0, 0.08), glow(0xffd76a), 0, 0.77, 0);
    const tip = part(g, new THREE.ConeGeometry(0.14, 0.3, 4), glow(0xff6a1a), 0, 1.54, 0);
    tip.scale.x = 0.45;
  } else if (id === 'hammer') {
    part(g, cyl(0.06, 0.06, 1.5), wood, 0, 0.5, 0);
    part(g, box(0.5, 0.5, 0.86), dark, 0, 1.25, 0);
    part(g, box(0.56, 0.56, 0.14), glow(0xffe14a), 0, 1.25, 0.36);
    part(g, box(0.56, 0.56, 0.14), glow(0xffe14a), 0, 1.25, -0.36);
  } else if (id === 'dagger') {
    part(g, cyl(0.05, 0.05, 0.26), dark);
    part(g, box(0.1, 0.07, 0.3), toon(0xffc94d), 0, 0.15, 0);
    const blade = part(g, new THREE.ConeGeometry(0.15, 0.75, 4), glow(0xff2f55), 0, 0.54, 0);
    blade.scale.x = 0.45;
  } else if (id === 'bow') {
    const arc = part(g, new THREE.TorusGeometry(0.75, 0.05, 6, 20, 2.3), toon(0x5fc4ea));
    arc.rotation.set(0, -Math.PI / 2, 0);
    arc.geometry.rotateZ(-1.15);
    arc.position.z = -0.7;
    part(g, cyl(0.012, 0.012, 1.38, 4), glow(0xffffff), 0, 0, -0.4);
    part(g, box(0.03, 0.03, 0.8), glow(0xbff2ff), 0, 0, -0.02);
  } else if (id === 'bomb') {
    part(g, new THREE.SphereGeometry(0.27, 16, 12), dark, 0, 0.2, 0);
    part(g, cyl(0.08, 0.08, 0.1), steel, 0, 0.48, 0);
    part(g, cyl(0.025, 0.025, 0.16, 6), wood, 0, 0.58, 0);
    part(g, new THREE.IcosahedronGeometry(0.08, 0), glow(0xffb02e), 0, 0.68, 0);
  } else if (id === 'staff') {
    part(g, cyl(0.05, 0.05, 1.7), wood, 0, 0.25, 0);
    const ring = part(g, new THREE.TorusGeometry(0.24, 0.045, 6, 16), toon(0xffc94d), 0, 1.3, 0);
    ring.rotation.y = Math.PI / 2;
    part(g, new THREE.IcosahedronGeometry(0.17, 1), glow(0x1fe0a4), 0, 1.3, 0);
  } else if (id === 'saw') {
    part(g, box(0.3, 0.42, 0.34), toon(0xff8b2b), 0, 0, 0);
    part(g, box(0.1, 0.12, 0.5), dark, 0, -0.1, -0.3);
    part(g, box(0.09, 1.15, 0.26), steel, 0, 0.75, 0);
    for (let i = 0; i < 6; i++) for (const z of [-0.16, 0.16]) part(g, box(0.06, 0.08, 0.08), dark, 0, 0.3 + i * 0.18, z);
  } else if (id === 'toy') {
    part(g, cyl(0.05, 0.05, 1.05), toon(0xffd94a), 0, 0.35, 0);
    for (const [z, c] of [[-0.27, 0xff5d8f], [0, 0xffd1df], [0.27, 0xff5d8f]]) part(g, cyl(0.27, 0.27, 0.26, 18), toon(c), 0, 0.95, z).rotation.x = Math.PI / 2;
  } else if (id === 'mop') {
    part(g, cyl(0.045, 0.045, 1.7), toon(0x4a90c2), 0, 0.35, 0);
    part(g, box(0.16, 0.1, 0.5), dark, 0, 1.22, 0);
    for (let i = 0; i < 6; i++) part(g, new THREE.CapsuleGeometry(0.05, 0.36, 3, 6), toon(i % 2 ? 0xdff3fb : 0x9ed6ec), 0, 1.45, -0.22 + i * 0.088);
  } else if (id === 'stiletto') {
    part(g, cyl(0.04, 0.05, 0.3), toon(0x2a2c3c));
    part(g, new THREE.SphereGeometry(0.07, 10, 8), toon(0xb02a48), 0, -0.18, 0);
    part(g, box(0.08, 0.05, 0.34), toon(0x7a7f9c), 0, 0.17, 0);
    part(g, new THREE.ConeGeometry(0.07, 0.95, 4), steel, 0, 0.66, 0);
  } else if (id === 'echo') {
    part(g, cyl(0.05, 0.05, 0.34), dark);
    part(g, box(0.1, 0.08, 0.46), toon(0xffc94d), 0, 0.2, 0);
    part(g, box(0.06, 1.15, 0.17), glow(0xb58cff), 0, 0.82, 0);
    for (const z of [0.2, 0.36]) part(g, box(0.02, 0.85 - z, 0.06), glow(0xdcc8ff), 0, 0.85, z);
  } else if (id === 'mace') {
    part(g, cyl(0.05, 0.05, 0.95), wood, 0, 0.25, 0);
    part(g, new THREE.IcosahedronGeometry(0.27, 1), toon(0xffd95e), 0, 0.92, 0);
    part(g, box(0.62, 0.09, 0.09), glow(0xfffbe0), 0, 0.92, 0);
    part(g, box(0.09, 0.09, 0.7), glow(0xfffbe0), 0, 0.92, 0);
    part(g, box(0.09, 0.7, 0.09), glow(0xfffbe0), 0, 0.95, 0);
  } else if (id === 'icepick') {
    part(g, cyl(0.05, 0.05, 1.3), toon(0x3d6b8c), 0, 0.4, 0);
    for (const [z, h, a] of [[0.3, 0.75, 1.75], [-0.22, 0.45, -1.5]]) part(g, new THREE.ConeGeometry(0.17, h, 5), glow(0x9beaff), 0, 0.98, z).rotation.x = a;
    part(g, new THREE.OctahedronGeometry(0.18, 0), glow(0xe6fbff), 0, 1.02, 0);
  } else if (id === 'umbrella') {
    part(g, cyl(0.03, 0.03, 1.7), dark, 0, 0.5, 0);
    part(g, new THREE.TorusGeometry(0.1, 0.03, 6, 12, Math.PI), wood, 0, -0.36, 0.1).rotation.set(Math.PI, Math.PI / 2, 0);
    part(g, new THREE.ConeGeometry(0.24, 1.1, 8), toon(0xe85a8a), 0, 0.85, 0);
    part(g, new THREE.ConeGeometry(0.25, 0.35, 8, 1, true), toon(0xffd1df), 0, 0.5, 0);
  } else if (id === 'pogo') {
    part(g, cyl(0.05, 0.05, 1.5), toon(0x66d94f), 0, 0.3, 0);
    part(g, box(0.09, 0.09, 0.7), dark, 0, -0.3, 0);
    for (let i = 0; i < 5; i++) part(g, new THREE.TorusGeometry(0.12, 0.028, 5, 14), steel, 0, 0.8 + i * 0.09, 0).rotation.x = Math.PI / 2;
    part(g, new THREE.SphereGeometry(0.13, 12, 8), toon(0xe8413c), 0, 1.3, 0);
  } else if (id === 'chicken') {
    const y = toon(0xffe25a);
    part(g, new THREE.SphereGeometry(0.26, 14, 10), y, 0, 0.42, 0).scale.y = 1.5;
    part(g, cyl(0.07, 0.11, 0.45), y, 0, 0.92, 0);
    part(g, new THREE.SphereGeometry(0.14, 12, 8), y, 0, 1.2, 0);
    part(g, new THREE.ConeGeometry(0.06, 0.2, 6), toon(0xff8b2b), 0, 1.2, 0.2).rotation.x = Math.PI / 2;
    for (const z of [-0.06, 0.03]) part(g, new THREE.SphereGeometry(0.06, 8, 6), toon(0xe0332c), 0, 1.35, z);
    for (const z of [-0.09, 0.09]) part(g, cyl(0.03, 0.03, 0.35), toon(0xff8b2b), 0, -0.08, z);
  } else if (id === 'yoyo') {
    part(g, cyl(0.012, 0.012, 0.35, 4), glow(0xffffff), 0, 0.15, 0);
    for (const x of [-0.07, 0.07]) part(g, cyl(0.25, 0.25, 0.09, 20), toon(0xff4f6d), x, 0.5, 0).rotation.z = Math.PI / 2;
    part(g, cyl(0.09, 0.09, 0.26, 12), toon(0xffe9b0), 0, 0.5, 0).rotation.z = Math.PI / 2;
  } else if (id === 'vacuum') {
    part(g, new THREE.SphereGeometry(0.27, 14, 10), toon(0x3f72c9), 0, 0, -0.2);
    part(g, cyl(0.08, 0.08, 0.8), dark, 0, 0.02, 0.35).rotation.x = Math.PI / 2;
    part(g, cyl(0.09, 0.27, 0.3, 14), toon(0x6fa8ff), 0, 0.02, 0.86).rotation.x = -Math.PI / 2;
  } else if (id === 'flag') {
    part(g, cyl(0.04, 0.04, 2.3), wood, 0, 0.6, 0);
    part(g, box(0.03, 0.62, 0.95), toon(0xff5c4a), 0, 1.4, 0.5);
    part(g, new THREE.OctahedronGeometry(0.17, 0), glow(0xffe26a), 0, 1.4, 0.5);
    part(g, new THREE.SphereGeometry(0.08, 10, 8), toon(0xffc94d), 0, 1.78, 0);
  } else if (id === 'moon') {
    part(g, cyl(0.05, 0.05, 2.2), toon(0x33406b), 0, 0.2, 0);
    const s = new THREE.Shape();
    s.moveTo(0, -0.1); s.quadraticCurveTo(0.5, 0.25, 0.28, 0.95); s.quadraticCurveTo(0.12, 0.45, -0.08, 0.35);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false });
    geo.translate(0, 0, -0.03); geo.rotateY(-Math.PI / 2);
    part(g, geo, glow(0xcfe0ff), 0, 1.25, 0);
    part(g, new THREE.SphereGeometry(0.11, 10, 8), toon(0xffc94d), 0, 1.22, 0);
  } else if (id === 'foam') {
    part(g, cyl(0.17, 0.17, 0.7, 16), toon(0xd8261e), 0, -0.05, -0.05);
    part(g, new THREE.SphereGeometry(0.17, 14, 8), toon(0xd8261e), 0, 0.3, -0.05);
    part(g, box(0.1, 0.1, 0.26), dark, 0, 0.5, 0);
    part(g, cyl(0.05, 0.05, 0.6), dark, 0, 0.42, 0.35).rotation.x = Math.PI / 2;
    part(g, cyl(0.13, 0.06, 0.2), dark, 0, 0.42, 0.7).rotation.x = Math.PI / 2;
  } else if (id === 'barrier') {
    part(g, cyl(0.05, 0.06, 0.7), toon(0xeef6fb), 0, 0, 0);
    part(g, new THREE.SphereGeometry(0.2, 16, 12), glow(0x6fd6ff), 0, 0.58, 0);
    for (const r of [0, Math.PI / 2]) part(g, new THREE.TorusGeometry(0.33, 0.04, 8, 28), toon(r ? 0xffffff : 0x3aa9e0), 0, 0.58, 0).rotation.y = r;
  } else if (id === 'gatling') {
    part(g, box(0.26, 0.3, 0.5), dark, 0, 0, -0.1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; part(g, cyl(0.035, 0.035, 0.95, 6), steel, Math.cos(a) * 0.1, 0.04 + Math.sin(a) * 0.1, 0.6).rotation.x = Math.PI / 2; }
    part(g, cyl(0.17, 0.17, 0.08, 14), toon(0xffcf5a), 0, 0.04, 0.95).rotation.x = Math.PI / 2;
  } else if (id === 'rocket') {
    part(g, cyl(0.16, 0.16, 1.5, 14), toon(0x4f6b45), 0, 0.12, 0.2).rotation.x = Math.PI / 2;
    part(g, new THREE.ConeGeometry(0.15, 0.36, 12), toon(0xd9584a), 0, 0.12, 1.1).rotation.x = Math.PI / 2;
    part(g, box(0.08, 0.26, 0.12), dark, 0, -0.1, 0.1);
  } else if (id === 'laser') {
    part(g, box(0.2, 0.26, 0.75), toon(0xeef2f6), 0, 0.04, 0.05);
    part(g, cyl(0.07, 0.07, 0.6), dark, 0, 0.06, 0.65).rotation.x = Math.PI / 2;
    for (const z of [0.5, 0.68, 0.86]) part(g, new THREE.TorusGeometry(0.12, 0.03, 6, 14), glow(0xff3d7f), 0, 0.06, z);
    part(g, box(0.1, 0.28, 0.13), dark, 0, -0.2, -0.1);
  } else if (id === 'meteor') {
    part(g, cyl(0.045, 0.045, 1.7), toon(0x3a3570), 0, 0.25, 0);
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.15 : 0.36; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
    geo.translate(0, 0, -0.05); geo.rotateY(Math.PI / 2);
    part(g, geo, glow(0xffe066), 0, 1.35, 0);
  } else if (id === 'bees') {
    for (const [y, r] of [[-0.12, 0.17], [0.03, 0.25], [0.19, 0.27], [0.35, 0.21], [0.48, 0.12]]) part(g, new THREE.SphereGeometry(r, 14, 8), toon(y > 0.1 && y < 0.3 ? 0xffc93a : 0xe8a01f), 0, y, 0).scale.y = 0.5;
    part(g, new THREE.SphereGeometry(0.07, 8, 6), dark, 0, 0.1, 0.24);
  } else if (id === 'bat') {
    part(g, cyl(0.12, 0.05, 1.25, 14), toon(0xe0a254), 0, 0.55, 0);
    part(g, new THREE.SphereGeometry(0.12, 12, 8), toon(0xe0a254), 0, 1.18, 0);
    part(g, cyl(0.058, 0.055, 0.36), toon(0xd3352a), 0, 0.08, 0);
    part(g, cyl(0.09, 0.09, 0.06), dark, 0, -0.12, 0);
  } else if (id === 'shield') {
    const face = part(g, cyl(0.62, 0.62, 0.1, 26), toon(0x3f9f97), 0, 0.12, 0); face.rotation.x = 0;
    part(g, cyl(0.68, 0.68, 0.06, 26), toon(0xffc94d));
    g.children[1].position.y = 0.08;
    part(g, new THREE.ConeGeometry(0.17, 0.32, 8), steel, 0, 0.32, 0);
  } else if (id === 'great') {
    part(g, cyl(0.06, 0.06, 0.5), wood);
    part(g, box(0.16, 0.12, 0.72), toon(0xffc94d), 0, 0.3, 0);
    part(g, box(0.12, 1.45, 0.46), toon(0x8d765c), 0, 1.08, 0);
    part(g, box(0.13, 1.3, 0.1), glow(0xffa54a), 0, 1.05, 0);
    part(g, new THREE.ConeGeometry(0.33, 0.34, 4), toon(0x8d765c), 0, 1.97, 0).scale.x = 0.3;
  } else if (id === 'dual') {
    part(g, cyl(0.045, 0.045, 0.3), dark);
    part(g, box(0.1, 0.06, 0.28), toon(0xffc94d), 0, 0.17, 0);
    part(g, box(0.05, 0.85, 0.13), glow(0x5fe39a), 0, 0.62, 0);
    part(g, new THREE.ConeGeometry(0.09, 0.22, 4), glow(0xd4ffe6), 0, 1.15, 0).scale.x = 0.45;
  } else if (id === 'claw') {
    part(g, box(0.24, 0.16, 0.34), dark, 0, 0.02, 0);
    for (const z of [-0.12, 0, 0.12]) part(g, new THREE.ConeGeometry(0.05, 0.62, 5), glow(0xff4a68), 0, 0.4, z);
  } else if (id === 'drill') {
    part(g, cyl(0.2, 0.2, 0.42, 14), toon(0xffd23a), 0, 0.05, 0);
    part(g, cyl(0.24, 0.24, 0.1, 14), dark, 0, 0.3, 0);
    part(g, new THREE.ConeGeometry(0.22, 0.95, 10), steel, 0, 0.82, 0);
    for (const [y, r] of [[0.48, 0.19], [0.7, 0.14], [0.92, 0.09]]) { const t = part(g, new THREE.TorusGeometry(r, 0.03, 5, 16), dark, 0, y, 0); t.rotation.x = Math.PI / 2 + 0.3; }
  } else if (id === 'hook') {
    part(g, cyl(0.05, 0.05, 0.4), dark, 0, 0.05, 0);
    for (let i = 0; i < 4; i++) { const t = part(g, new THREE.TorusGeometry(0.075, 0.025, 5, 10), steel, 0, 0.32 + i * 0.12, 0); t.rotation.y = i % 2 ? Math.PI / 2 : 0; }
    const h = part(g, new THREE.TorusGeometry(0.2, 0.05, 6, 18, 4.2), steel, 0, 0.98, 0); h.rotation.set(0, Math.PI / 2, 0);
  } else if (id === 'flail') {
    part(g, cyl(0.05, 0.05, 0.75), wood, 0, 0.15, 0);
    for (let i = 0; i < 4; i++) { const t = part(g, new THREE.TorusGeometry(0.07, 0.024, 5, 10), steel, 0, 0.58 + i * 0.11, 0); t.rotation.y = i % 2 ? Math.PI / 2 : 0; }
    part(g, new THREE.IcosahedronGeometry(0.25, 1), toon(0x5446b8), 0, 1.2, 0);
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) {
      const s = part(g, new THREE.ConeGeometry(0.07, 0.2, 5), steel, x * 0.3, 1.2 + y * 0.3, z * 0.3);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z));
    }
  } else if (id === 'trident') {
    part(g, cyl(0.045, 0.045, 2.1), toon(0x1f5f9c), 0, 0.4, 0);
    part(g, box(0.08, 0.08, 0.6), toon(0xffc94d), 0, 1.45, 0);
    for (const z of [-0.26, 0, 0.26]) part(g, new THREE.ConeGeometry(0.075, z ? 0.5 : 0.7, 5), glow(0x6cc4ff), 0, z ? 1.72 : 1.82, z);
  } else if (id === 'flame') {
    part(g, cyl(0.17, 0.17, 0.62, 14), toon(0xc93a24), 0, 0, -0.18).rotation.x = Math.PI / 2;
    part(g, cyl(0.08, 0.08, 0.8), dark, 0, 0.02, 0.42).rotation.x = Math.PI / 2;
    part(g, cyl(0.14, 0.09, 0.18), steel, 0, 0.02, 0.86).rotation.x = Math.PI / 2;
    part(g, new THREE.IcosahedronGeometry(0.08, 0), glow(0xffb02e), 0, 0.02, 0.98);
  } else if (id === 'vine') {
    part(g, cyl(0.05, 0.065, 1.7), wood, 0, 0.25, 0);
    for (let i = 0; i < 5; i++) { const t = part(g, new THREE.TorusGeometry(0.085, 0.028, 5, 12), toon(0x3fae3a), 0, -0.3 + i * 0.3, 0); t.rotation.x = Math.PI / 2 + 0.5; }
    part(g, new THREE.OctahedronGeometry(0.2, 0), glow(0x8df06a), 0, 1.25, 0);
    for (const d of [1, -1]) { const l = part(g, new THREE.ConeGeometry(0.1, 0.4, 4), toon(0x3fae3a), 0, 1.15, 0.24 * d); l.rotation.x = 0.9 * d; }
  } else if (id === 'shotgun') {
    for (const x of [-0.06, 0.06]) part(g, cyl(0.055, 0.055, 1.0), dark, x, 0.1, 0.4).rotation.x = Math.PI / 2;
    part(g, box(0.16, 0.14, 0.36), wood, 0, 0.0, 0.25);
    part(g, box(0.12, 0.2, 0.5), wood, 0, -0.04, -0.3).rotation.x = -0.25;
  } else if (id === 'mine') {
    part(g, cyl(0.3, 0.36, 0.16, 18), dark, 0, 0.1, 0);
    part(g, cyl(0.2, 0.2, 0.06, 16), toon(0x5b6b78), 0, 0.2, 0);
    part(g, new THREE.SphereGeometry(0.09, 10, 8), glow(0xff3b36), 0, 0.26, 0);
  } else if (id === 'bo') {
    part(g, cyl(0.055, 0.055, 2.3), wood);
    for (const y of [-1.1, 1.1]) part(g, cyl(0.085, 0.085, 0.3), toon(0xffc94d), 0, y, 0);
    part(g, new THREE.OctahedronGeometry(0.17, 0), glow(0xffb43c), 0, 1.35, 0);
  } else if (id === 'whip') {
    const leather = toon(0x8a4522);
    part(g, cyl(0.06, 0.05, 0.42), dark, 0, 0.05, 0);
    part(g, cyl(0.075, 0.075, 0.07), toon(0xffc94d), 0, 0.28, 0);
    for (const [r, y] of [[0.3, 0.5], [0.23, 0.48]]) part(g, new THREE.TorusGeometry(r, 0.04, 6, 22), leather, 0, y, 0.12).rotation.y = Math.PI / 2;
  } else if (id === 'storm') {
    const metal = toon(0x2c3a6b);
    part(g, cyl(0.055, 0.045, 1.6), metal, 0, 0.1, 0);
    part(g, cyl(0.09, 0.06, 0.2, 6), toon(0xffc94d), 0, 0.92, 0);
    for (const d of [1, -1]) {   // 구슬을 감싸는 갈고리
      const c = new THREE.CatmullRomCurve3([[0, 0.95, 0], [0, 1.1, 0.3 * d], [0, 1.4, 0.36 * d], [0, 1.72, 0.12 * d]].map(p => new THREE.Vector3(...p)));
      part(g, new THREE.TubeGeometry(c, 14, 0.05, 6), metal);
    }
    part(g, new THREE.IcosahedronGeometry(0.2, 1), glow(0x4db4ff), 0, 1.36, 0);
    part(g, new THREE.OctahedronGeometry(0.12, 0), glow(0xffffff), 0.1, 1.36, 0);
  } else if (id === 'spear') {
    part(g, cyl(0.045, 0.045, 2.3), wood, 0, 0.45, 0);
    part(g, cyl(0.09, 0.09, 0.12), toon(0xffc94d), 0, 1.6, 0);
    part(g, new THREE.ConeGeometry(0.16, 0.6, 4), glow(0x8ff0ff), 0, 1.95, 0).scale.x = 0.45;
  } else if (id === 'fist') {
    part(g, new THREE.SphereGeometry(0.25, 14, 10), toon(0xff5a36), 0, 0.08, 0);
    part(g, cyl(0.17, 0.17, 0.16), toon(0xffffff), 0, -0.16, 0);
    part(g, new THREE.SphereGeometry(0.1, 10, 8), toon(0xff5a36), 0, 0.02, 0.22);
  } else if (id === 'axe') {
    part(g, cyl(0.055, 0.055, 1.45), wood, 0, 0.45, 0);
    const s = new THREE.Shape();
    s.moveTo(0, -0.14); s.lineTo(0.5, -0.42); s.quadraticCurveTo(0.72, 0, 0.5, 0.42); s.lineTo(0, 0.14);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
    geo.translate(0, 0, -0.05); geo.rotateY(-Math.PI / 2);
    part(g, geo, toon(0xd3221a), 0, 0.98, 0.03);
    part(g, box(0.16, 0.34, 0.2), dark, 0, 0.98, 0);
  } else if (id === 'scythe') {
    part(g, cyl(0.045, 0.045, 1.9), dark, 0, 0.45, 0);
    const s = new THREE.Shape();
    s.moveTo(-0.08, 0.1); s.quadraticCurveTo(0.7, 0.22, 1.1, -0.5); s.quadraticCurveTo(0.6, -0.08, -0.08, -0.14);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
    geo.translate(0, 0, -0.035); geo.rotateY(-Math.PI / 2);
    part(g, geo, glow(0x5f7dff), 0, 1.38, 0);
  } else if (id === 'katana') {
    part(g, cyl(0.045, 0.045, 0.42), dark);
    part(g, cyl(0.13, 0.13, 0.05, 14), toon(0xffc94d), 0, 0.23, 0);
    part(g, box(0.05, 1.35, 0.11), steel, 0, 0.92, 0);
    part(g, box(0.055, 1.35, 0.035), glow(0xff9ccc), 0, 0.92, 0.06);
    part(g, new THREE.ConeGeometry(0.08, 0.2, 4), steel, 0, 1.68, 0).scale.x = 0.45;
  } else if (id === 'pan') {
    part(g, cyl(0.05, 0.05, 0.7), wood, 0, 0.15, 0);
    part(g, cyl(0.42, 0.36, 0.13, 22), dark, 0, 0.88, 0).rotation.x = Math.PI / 2;
    part(g, cyl(0.33, 0.33, 0.14, 22), toon(0x5b6b78), 0, 0.88, 0.02).rotation.x = Math.PI / 2;
    g.children.forEach(m => { if (m.position.y > 0.8) { m.rotation.set(0, 0, Math.PI / 2); m.position.x = m.position.z ? 0.02 : 0; m.position.z = 0; } });
  } else if (id === 'boomerang') {
    for (const r of [0.75, -0.75]) {
      const arm = part(g, box(0.09, 0.72, 0.2), toon(0x3f8cff), 0, 0.3 + Math.cos(r) * 0.28 - 0.2, Math.sin(r) * 0.3);
      arm.rotation.x = r;
      part(arm, box(0.1, 0.14, 0.21), glow(0xffffff), 0, 0.27, 0);
    }
  } else if (id === 'blowgun') {
    const tube = part(g, cyl(0.07, 0.07, 1.25), toon(0x4f7d2a), 0, 0.1, 0.25);
    tube.rotation.x = Math.PI / 2;
    for (const y of [-0.45, 0, 0.45]) part(tube, cyl(0.09, 0.09, 0.07), glow(0x8fe02e), 0, y, 0);
  }
  return g;
}

// 날아가는 것들의 모양 (앞쪽이 +X)
function shotMesh(shape, color) {
  const g = new THREE.Group();
  if (shape === 'bullet') part(g, new THREE.CapsuleGeometry(0.07, 0.35, 3, 8), glow(color)).rotation.z = Math.PI / 2;
  else if (shape === 'missile') {
    part(g, new THREE.CylinderGeometry(0.15, 0.15, 0.7, 12), toon(0xeef2f6)).rotation.z = Math.PI / 2;
    part(g, new THREE.ConeGeometry(0.15, 0.3, 12), toon(color), 0.5, 0, 0).rotation.z = -Math.PI / 2;
    for (const z of [-0.2, 0.2]) part(g, new THREE.BoxGeometry(0.22, 0.05, 0.2), toon(color), -0.3, 0, z);
  } else if (shape === 'star') {
    for (const r of [0, Math.PI / 4]) part(g, new THREE.BoxGeometry(0.5, 0.5, 0.16), glow(r ? 0xffffff : color)).rotation.z = r;
  } else if (shape === 'bee') {
    const b = part(g, new THREE.SphereGeometry(0.17, 12, 8), toon(0xffc42e)); b.scale.x = 1.5;
    for (const x of [-0.08, 0.08]) part(g, new THREE.CylinderGeometry(0.165, 0.165, 0.07, 12), toon(0x22252b), x, 0, 0).rotation.z = Math.PI / 2;
    for (const z of [-0.12, 0.12]) part(g, new THREE.SphereGeometry(0.13, 8, 6), glow(0xf2fbff), 0, 0.18, z).scale.y = 0.5;
  } else part(g, new THREE.IcosahedronGeometry(0.3, 1), glow(color));
  return g;
}
