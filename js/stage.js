// ── 전장: 하늘, 배경, 왕좌, 맵 불러오기. 맵 내용은 maps.js ──
const STAGE = {
  half: 11,        // 바닥 절반 너비
  fallY: -11,      // 이 아래로 떨어지면 위에서 다시 등장
  respawnY: 13.5,
  platforms: [],   // 지금 맵의 바닥(thin: false)과 발판(thin: true)
  gravity: 1, ice: 0, index: -1,
  // 바닥 속인지
  solid: (x, y) => STAGE.platforms.some(p => !p.thin && y < p.y && Math.abs(x - p.x) < p.w / 2),
  // 다시 나올 자리: 밑에 바닥이 있는 가장 가까운 곳
  safeX(x) {
    let best = 0, d = Infinity;
    for (const p of STAGE.platforms) if (!p.thin) { const e = p.w / 2 - 1, c = Math.max(p.x - e, Math.min(p.x + e, x)); if (Math.abs(c - x) < d) { d = Math.abs(c - x); best = c; } }
    return best;
  },
};

function buildStage(scene) {
  // 하늘
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#1d6f9c'); grad.addColorStop(0.55, '#56b3c9'); grad.addColorStop(1, '#bfe8df');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const sky = new THREE.CanvasTexture(c);
  // 보스마다 하늘색이 다름. 비우면 원래 하늘
  STAGE.setSky = (cols = STAGE.map.sky) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    cols.forEach((col, i) => gr.addColorStop([0, 0.55, 1][i], col));
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256); sky.needsUpdate = true;
    if (scene.fog) scene.fog.color.set(cols[1]);
  };
  sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;
  scene.fog = new THREE.Fog(0x7cc6d2, 40, 110);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x5a8a93, 1.7));
  const sun = new THREE.DirectionalLight(0xfff3d6, 2.4);
  sun.position.set(-7, 20, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -14, near: 1, far: 50 });
  sun.shadow.normalBias = 0.05;
  scene.add(sun);

  // ── 맵 불러오기. 전에 있던 맵은 지우고 새로 만듦 ──
  STAGE.load = index => {
    if (STAGE.group) {
      scene.remove(STAGE.group);
      STAGE.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== INK) o.material.dispose(); });
    }
    const map = MAPS[index], G = new THREE.Group();
    Object.assign(STAGE, { index, map, group: G, m: {}, gravity: map.gravity || 1, ice: map.ice || 0 });
    STAGE.platforms = [...map.ground.map(([x, w]) => ({ x, y: 0, w, thin: false })), ...map.plats.map(([x, y, w]) => ({ x, y, w, thin: true }))];
    scene.add(G);
    terrain(G, map);
    if (map.build) map.build(G, STAGE.m);
    STAGE.setSky();
    for (const o of scenery) o.visible = !map.calm && !(map.fast && o.userData.isle);
  };
  const terrain = (G, map) => {
  const [top, trim, rock, rockDark] = map.col.map(c => toon(c));
  const add = (geo, mat, x, y, z, parent = G) => {
    const m = part(parent, geo, mat, x, y, z);
    m.receiveShadow = true;
    return m;
  };

  // 바닥
  const H = STAGE.half;
  if (map.car) for (const [x, w] of map.ground) {   // 기차 칸
    add(new THREE.BoxGeometry(w, 0.5, 6), top, x, -0.25, 0);
    add(new THREE.BoxGeometry(w + 0.25, 0.22, 6.3), trim, x, -0.55, 0);
    add(new THREE.BoxGeometry(w - 0.2, 2.1, 5.9), rock, x, -1.7, 0);
    add(new THREE.BoxGeometry(w - 0.6, 0.5, 5), rockDark, x, -3, 0);
  } else {
  add(new THREE.BoxGeometry(H * 2, 0.5, 6), top, 0, -0.25, 0);
  add(new THREE.BoxGeometry(H * 2 + 0.3, 0.22, 6.3), trim, 0, -0.55, 0);
  const s = new THREE.Shape();
  [[-H, 0], [H, 0], [H - 1, -1.5], [H - 3.6, -2.4], [5, -4.4], [2.4, -5], [0.4, -7.2], [-2, -5.2], [-4.6, -4.6], [-7, -2.8], [-H + 1.2, -1.8]]
    .forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  add(new THREE.ExtrudeGeometry(s, { depth: 4.6, bevelEnabled: false }), rock, 0, -0.66, -2.3);
  const s2 = new THREE.Shape();
  [[-8, 0], [8, 0], [5, -2], [1.4, -3.4], [-0.4, -5], [-3, -3], [-6, -1.8]].forEach(([x, y], i) => i ? s2.lineTo(x, y) : s2.moveTo(x, y));
  add(new THREE.ExtrudeGeometry(s2, { depth: 5.4, bevelEnabled: false }), rockDark, 0, -0.66, -2.7);
  }
  // 바닥 무늬
  if (!map.build) {
    const mark = glow(0x6fb6bd, { transparent: true, opacity: 0.55 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.15, 48), mark);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; G.add(ring);
    for (const x of [-7, 7]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 5), mark);
      l.rotation.x = -Math.PI / 2; l.position.set(x, 0.012, 0); G.add(l);
    }
  }

  // 발판 (움직일 수 있게 하나씩 묶음)
  for (const p of STAGE.platforms.filter(p => p.thin)) {
    p.mesh = new THREE.Group(); p.mesh.position.set(p.x, p.y, 0); G.add(p.mesh);
    add(new THREE.BoxGeometry(p.w, 0.2, 2.6), trim, 0, -0.1, 0, p.mesh);
    add(new THREE.BoxGeometry(p.w - 0.5, 0.2, 2.1), rock, 0, -0.3, 0, p.mesh);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glow(map.gem));
    gem.position.y = -0.65; p.mesh.add(gem);
  }
  };

  // 왕좌 (왕좌 뺏기에서만 보임)
  const seat = new THREE.Group(), gold = toon(0xffc93a), velvet = toon(0xc22a45);
  const put = (geo, mat, x, y, z) => { const m = part(seat, geo, mat, x, y, z), o = new THREE.Mesh(geo, INK); o.scale.setScalar(1.07); m.add(o); return m; };
  put(new THREE.BoxGeometry(1.9, 0.5, 0.9), gold, 0, 0.35, 0); part(seat, new THREE.BoxGeometry(1.5, 0.16, 0.8), velvet, 0, 0.66, 0.1);
  put(new THREE.BoxGeometry(1.7, 2.2, 0.25), gold, 0, 1.5, -0.35); part(seat, new THREE.BoxGeometry(1.25, 1.6, 0.1), velvet, 0, 1.5, -0.2);
  for (const x of [-0.9, 0.9]) { put(new THREE.BoxGeometry(0.28, 0.75, 0.9), gold, x, 0.95, 0.05); put(new THREE.SphereGeometry(0.2, 12, 8), gold, x * 0.95, 2.75, -0.35); }
  put(new THREE.ConeGeometry(0.32, 0.6, 5), gold, 0, 2.9, -0.35); part(seat, new THREE.OctahedronGeometry(0.17, 0), glow(0xff3b5c), 0, 2.5, -0.15);
  seat.position.set(0, 6.4, -1.0);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.4), glow(0xffffff, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  light.position.set(0, 8.1, -1.7);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.6), glow(0xffffff, { transparent: true, opacity: 0.6, depthWrite: false }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 6.415, 0);
  const throne = new THREE.Group(); throne.add(seat, light, pad); throne.visible = false; scene.add(throne);
  STAGE.showThrone = on => { throne.visible = on; };
  STAGE.glowThrone = (color, time) => {
    for (const m of [light, pad]) { if (color) m.material.color.copy(color); else m.material.color.set(0xffffff); }
    light.material.opacity = color ? 0.4 + Math.sin(time * 6) * 0.1 : 0.1; pad.material.opacity = color ? 0.75 : 0.25;
  };

  // 배경: 구름과 떠 있는 섬
  const scenery = [], rockDark = toon(0x465b68), trim = toon(0xf3efe0);
  const clouds = [], white = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x88a7b0, emissiveIntensity: 0.5 });
  for (let i = 0; i < 14; i++) {
    const cl = new THREE.Group();
    for (let j = 0; j < 5; j++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(1.4, 2.8), 2), white);
      b.position.set(j * 2 - 4 + rand(-0.5, 0.5), rand(-0.4, 0.7), rand(-1, 1)); b.scale.y = 0.62; cl.add(b);
    }
    cl.position.set(rand(-60, 60), rand(-24, 20), rand(-60, -26));
    cl.userData.v = rand(0.3, 0.9);
    scene.add(cl); clouds.push(cl); scenery.push(cl);
  }
  for (const [x, y, z, r] of [[-27, 5, -32, 4], [25, -3, -28, 3.4], [34, 13, -48, 5], [-42, -9, -46, 6]]) {
    const isle = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 7), rockDark);
    isle.rotation.x = Math.PI; isle.position.set(x, y, z); scene.add(isle);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 7), trim);
    cap.position.set(x, y + r * 0.8 + 0.2, z); scene.add(cap);
    for (const o of [isle, cap]) { o.userData.isle = true; scenery.push(o); }
  }
  STAGE.load(0);
  return dt => {
    for (const cl of clouds) {
      cl.position.x += (STAGE.map.fast ? -6 : 1) * cl.userData.v * dt;
      if (cl.position.x > 66) cl.position.x = -66; else if (cl.position.x < -66) cl.position.x = 66;
    }
  };
}
