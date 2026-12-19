/* ===== cat3d.js — 3D сцена и котик Барсик (Three.js) ===== */
'use strict';

const T = {
  scene: null, camera: null, renderer: null, clock: new THREE.Clock(),
  cat: {}, yarn: null, bowl: null, foodMesh: null,
  particles: [],
  anim: 'idle', animT: 0, expression: 'open',
  camTheta: 0.5, camPhi: 1.15, camR: 7.5,
  camTarget: new THREE.Vector3(0, 1.4, 0),
  raycaster: new THREE.Raycaster(),
  pointer: new THREE.Vector2(),
  onCatClick: null, onYarnClick: null,
  yarnVel: new THREE.Vector2(), yarnActive: false,
  dragging: false, lastX: 0, lastY: 0,
  walkTarget: null, nextWalk: 2,
  blinkT: 3, tailT: 0,
  moodHold: 0.4, bias: 'open', onIdleMood: null,
  busy: false, onArrive: null, arriveT: 0, tub: null, waterBowl: null,
  pounce: 0
};

function init3D(container) {
  T.scene = new THREE.Scene();
  T.scene.background = new THREE.Color(0xffc1d9);
  T.scene.fog = new THREE.Fog(0xffc1d9, 10, 22);

  T.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
  updateCamera();

  T.renderer = new THREE.WebGLRenderer({ antialias: true });
  T.renderer.setSize(container.clientWidth, container.clientHeight);
  T.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  T.renderer.shadowMap.enabled = true;
  T.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(T.renderer.domElement);

  const amb = new THREE.AmbientLight(0xfff0f5, 0.7);
  T.scene.add(amb);
  T.amb = amb;
  const sun = new THREE.DirectionalLight(0xffffff, 0.85);
  sun.position.set(5, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -8; sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
  T.scene.add(sun);
  T.sun = sun;

  buildCat();
  buildAccessories();
  buildProps();
  buildRoom('barbie');

  bindControls(container);
  window.addEventListener('resize', () => {
    T.camera.aspect = container.clientWidth / container.clientHeight;
    T.camera.updateProjectionMatrix();
    T.renderer.setSize(container.clientWidth, container.clientHeight);
  });

  T.clock.start();
  animate();
}

function updateCamera() {
  const s = Math.sin(T.camPhi), c = Math.cos(T.camPhi);
  T.camera.position.set(
    T.camTarget.x + T.camR * s * Math.sin(T.camTheta),
    T.camTarget.y + T.camR * c,
    T.camTarget.z + T.camR * s * Math.cos(T.camTheta)
  );
  T.camera.lookAt(T.camTarget);
}

function mat(color, opts) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.75, metalness: 0.05 }, opts || {}));
}

/* ===== Интерьеры: барби и рай ===== */
function marbleTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#fffdf8');
  g.addColorStop(0.5, '#fff7e6');
  g.addColorStop(1, '#fffdf8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(212,175,55,0.55)';
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.lineWidth = 0.5 + Math.random() * 2.5;
    let x = Math.random() * 256, y = Math.random() * 256;
    ctx.moveTo(x, y);
    for (let j = 0; j < 4; j++) {
      x += (Math.random() - 0.5) * 130; y += (Math.random() - 0.5) * 130;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeCloud(scale) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, emissive: 0xfff2d0, emissiveIntensity: 0.25 });
  const puffs = [
    [0, 0, 0, 0.6], [0.55, 0.1, 0.1, 0.45], [-0.55, 0.05, -0.05, 0.42],
    [0.25, 0.3, -0.1, 0.4], [-0.28, 0.28, 0.12, 0.38], [0.05, 0.42, 0, 0.34]
  ];
  puffs.forEach(function (p) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(p[3], 12, 12), m);
    s.position.set(p[0], p[1], p[2]);
    g.add(s);
  });
  g.scale.setScalar(scale || 1);
  return g;
}

function buildRoom(style) {
  T.roomStyle = style;
  if (T.room) {
    T.scene.remove(T.room);
    T.room.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
  }
  T.room = new THREE.Group();
  T.clouds = [];
  T.scene.add(T.room);
  const R = T.room;
  const paradise = (style === 'paradise');

  // Фон и туман
  if (paradise) {
    T.scene.background.setHex(0xfff6e0);
    T.scene.fog.color.setHex(0xfff2d8);
    T.scene.fog.near = 11; T.scene.fog.far = 26;
  } else {
    T.scene.background.setHex(0xffc1d9);
    T.scene.fog.color.setHex(0xffc1d9);
    T.scene.fog.near = 10; T.scene.fog.far = 22;
  }

  // Пол
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9, 56),
    paradise
      ? new THREE.MeshStandardMaterial({ map: marbleTexture(), roughness: 0.25, metalness: 0.15 })
      : new THREE.MeshStandardMaterial({ color: 0xffe5ec, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  R.add(floor);

  // Лампы-акценты
  const accent = new THREE.PointLight(paradise ? 0xffd98a : 0xff8fab, paradise ? 0.85 : 0.5, 18);
  accent.position.set(-4, 4, -4);
  R.add(accent);

  if (paradise) buildParadise(R); else buildBarbie(R);

  // Нимб виден только в раю
  if (T.cat && T.cat.halo) T.cat.halo.visible = paradise;
}

function buildBarbie(R) {
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 40),
    new THREE.MeshStandardMaterial({ color: 0xd65a7a, roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.01;
  rug.receiveShadow = true;
  R.add(rug);
}

function buildParadise(R) {
  const white = mat(0xfffdf7, { roughness: 0.5 });
  const gold = mat(0xffd966, { metalness: 0.85, roughness: 0.25 });
  const goldSoft = mat(0xf3d27a, { metalness: 0.6, roughness: 0.4 });

  // Пушистый белый ковёр под котиком (из пухлых бусинок)
  const rug = new THREE.Group();
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random()) * 2.4;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.28 + Math.random() * 0.16, 10, 10), white);
    b.position.set(Math.cos(a) * rr, 0.12, Math.sin(a) * rr);
    b.scale.y = 0.6;
    rug.add(b);
  }
  R.add(rug);

  // Облака — парят вокруг
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 4.2 + Math.random() * 2.6;
    const sc = 0.7 + Math.random() * 0.9;
    const cl = makeCloud(sc);
    cl.position.set(Math.cos(a) * dist, 0.6 + Math.random() * 4.2, Math.sin(a) * dist);
    cl.userData.baseY = cl.position.y;
    cl.userData.phase = Math.random() * Math.PI * 2;
    R.add(cl);
    T.clouds.push(cl);
  }
  // Пара облаков прямо у котика
  [2.3, 2.9].forEach(function (d, i) {
    const cl = makeCloud(0.55 + i * 0.12);
    cl.position.set(i === 0 ? -2.2 : 2.3, 0.5, d);
    cl.userData.baseY = 0.5;
    cl.userData.phase = i * 1.7;
    R.add(cl);
    T.clouds.push(cl);
  });

  // Золотые колонны по кругу
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const col = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 5.2, 16), white);
    shaft.position.y = 2.6;
    shaft.castShadow = true;
    col.add(shaft);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.35, 16), gold);
    base.position.y = 0.17;
    col.add(base);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.4, 16), gold);
    cap.position.y = 5.35;
    col.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20), goldSoft);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.2;
    col.add(ring);
    const ring2 = ring.clone(); ring2.position.y = 3.9; col.add(ring2);
    col.position.set(Math.cos(a) * 5.6, 0, Math.sin(a) * 5.6);
    R.add(col);
  }

  // Золотая арка над котиком
  const arch = new THREE.Group();
  const archRadius = 2.6;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(archRadius, 0.09, 10, 40, Math.PI), gold);
  arch.add(arc);
  // Колонны арки
  [-archRadius, archRadius].forEach(function (x) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.0, 12), goldSoft);
    leg.position.set(x, -1.5, 0);
    leg.castShadow = true;
    arch.add(leg);
  });
  // Ангельские крылышки на арке
  [-1, 1].forEach(function (side) {
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.22 - i * 0.03, 10, 10), white);
      f.scale.set(0.4, 1.3, 0.2);
      f.position.set(side * (0.55 + i * 0.2), 0.9 + i * 0.22, 0);
      f.rotation.z = side * (0.5 + i * 0.3);
      arch.add(f);
    }
  });
  arch.position.set(0, 3.0, -1.6);
  R.add(arch);

  // Пухлые подушки по краям
  [[-3.4, 2.6], [3.4, 2.6], [-3.9, -1.4], [3.9, -1.4]].forEach(function (p) {
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 16), white);
    cushion.scale.set(1, 0.45, 0.8);
    cushion.position.set(p[0], 0.34, p[1]);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    R.add(cushion);
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), goldSoft);
    tassel.position.set(p[0], 0.55, p[1]);
    R.add(tassel);
  });

  // Золотые звёздочки, парящие в воздухе
  for (let i = 0; i < 14; i++) {
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.08 + Math.random() * 0.06), gold);
    st.position.set((Math.random() - 0.5) * 9, 1 + Math.random() * 5, (Math.random() - 0.5) * 9);
    st.userData.baseY = st.position.y;
    st.userData.phase = Math.random() * Math.PI * 2;
    st.castShadow = false;
    R.add(st);
    T.clouds.push(st); // переиспользуем список для покачивания
  }
}

function bindControls(el) {
  let down = false, lx = 0, ly = 0;
  el.addEventListener('pointerdown', function (e) {
    down = true; lx = e.clientX; ly = e.clientY;
    pickAt(e);
  });
  el.addEventListener('pointermove', function (e) {
    if (!down) return;
    T.camTheta -= (e.clientX - lx) * 0.008;
    T.camPhi = THREE.MathUtils.clamp(T.camPhi - (e.clientY - ly) * 0.006, 0.35, 1.45);
    lx = e.clientX; ly = e.clientY;
    updateCamera();
  });
  window.addEventListener('pointerup', function () { down = false; });
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    T.camR = THREE.MathUtils.clamp(T.camR + e.deltaY * 0.004, 3.5, 14);
    updateCamera();
  }, { passive: false });
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
}

function pickAt(e) {
  const rect = T.renderer.domElement.getBoundingClientRect();
  T.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  T.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  T.raycaster.setFromCamera(T.pointer, T.camera);
  const targets = [T.cat.root];
  if (T.yarn) targets.push(T.yarn);
  const hits = T.raycaster.intersectObjects(targets, true);
  if (!hits.length) return;
  let obj = hits[0].object;
  while (obj) {
    if (obj === T.cat.root) { if (T.onCatClick) T.onCatClick(); return; }
    if (obj === T.yarn) { if (T.onYarnClick) T.onYarnClick(); return; }
    obj = obj.parent;
  }
}

function buildCat() {
  const fur = mat(0xf8d7da);
  const cream = mat(0xfdeef0);
  const pinkIn = mat(0xffb6c1);
  const dark = mat(0x3a3a3a, { roughness: 0.4 });
  const noseM = mat(0xd65a7a, { roughness: 0.4 });
  const white = mat(0xffffff, { roughness: 0.3 });

  const root = new THREE.Group();
  T.scene.add(root);
  const C = T.cat;
  C.root = root;

  const bodyGeo = new THREE.SphereGeometry(0.85, 28, 28);
  bodyGeo.scale(1, 0.9, 1.15);
  C.body = new THREE.Mesh(bodyGeo, fur);
  C.body.position.y = 0.95;
  C.body.castShadow = true;
  root.add(C.body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 20), cream);
  belly.position.set(0, 0.85, 0.45);
  belly.scale.set(1, 0.85, 0.7);
  root.add(belly);

  function paw(x, z) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), fur);
    p.position.set(x, 0.22, z);
    p.scale.set(1, 0.8, 1.2);
    p.castShadow = true;
    root.add(p);
    return p;
  }
  C.pawFL = paw(-0.42, 0.75);
  C.pawFR = paw(0.42, 0.75);
  C.pawBL = paw(-0.45, -0.35);
  C.pawBR = paw(0.45, -0.35);

  C.tail = new THREE.Group();
  C.tail.position.set(0, 1.0, -0.95);
  const tailCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.5, 0.4, -0.5),
    new THREE.Vector3(0.2, 0.9, -0.7)
  );
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.13, 8, false), fur);
  tailMesh.castShadow = true;
  C.tail.add(tailMesh);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), cream);
  tip.position.copy(tailCurve.getPoint(1));
  C.tail.add(tip);
  root.add(C.tail);

  C.head = new THREE.Group();
  C.head.position.set(0, 2.05, 0.25);
  root.add(C.head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.78, 28, 28), fur);
  skull.scale.set(1.05, 0.95, 0.95);
  skull.castShadow = true;
  C.head.add(skull);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), cream);
  muzzle.position.set(0, -0.18, 0.55);
  muzzle.scale.set(1.2, 0.8, 0.8);
  C.head.add(muzzle);

  function ear(side) {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 4), fur);
    outer.rotation.y = Math.PI / 4;
    outer.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 4), pinkIn);
    inner.rotation.y = Math.PI / 4;
    inner.position.set(0, -0.05, 0.06);
    g.add(outer);
    g.add(inner);
    g.position.set(0.42 * side, 0.62, -0.05);
    g.rotation.z = -0.35 * side;
    C.head.add(g);
    return g;
  }
  C.earL = ear(-1);
  C.earR = ear(1);

  const dark2 = mat(0x3a3a3a, { roughness: 0.4 });
  const white2 = mat(0xffffff, { roughness: 0.3 });

  function makeEye(side) {
    const g = new THREE.Group();
    g.position.set(0.3 * side, 0.12, 0.62);
    const open = new THREE.Group();
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), white2);
    w.scale.set(1, 1.15, 0.6);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), dark2);
    p.position.z = 0.06;
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), white2);
    hl.position.set(0.03, 0.04, 0.1);
    open.add(w); open.add(p); open.add(hl);
    open.name = 'open';
    g.add(open);

    const happy = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 12, Math.PI), dark2);
    happy.position.z = 0.08;
    happy.visible = false;
    happy.name = 'happy';
    g.add(happy);

    const closed = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 12, Math.PI), dark2);
    closed.rotation.z = Math.PI;
    closed.position.z = 0.08;
    closed.visible = false;
    closed.name = 'closed';
    g.add(closed);

    const angry = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), dark2);
    angry.scale.set(1.2, 0.45, 0.5);
    angry.position.z = 0.08;
    angry.visible = false;
    angry.name = 'angry';
    g.add(angry);

    C.head.add(g);
    return g;
  }
  C.eyeL = makeEye(-1);
  C.eyeR = makeEye(1);

  C.browL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), mat(0xb06a74));
  C.browL.position.set(-0.3, 0.32, 0.66);
  C.browL.rotation.z = 0.4;
  C.browL.visible = false;
  C.head.add(C.browL);
  C.browR = C.browL.clone();
  C.browR.position.x = 0.3;
  C.browR.rotation.z = -0.4;
  C.head.add(C.browR);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.08, 4), mat(0xd65a7a, { roughness: 0.4 }));
  nose.rotation.x = Math.PI;
  nose.position.set(0, -0.08, 0.88);
  C.head.add(nose);

  const mouthN = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 12, Math.PI), mat(0xa05a6a));
  mouthN.rotation.z = Math.PI;
  mouthN.position.set(0, -0.18, 0.82);
  C.head.add(mouthN);
  C.mouthN = mouthN;

  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), mat(0x8a3a4a));
  mouthO.position.set(0, -0.24, 0.72);
  mouthO.scale.set(1, 1.2, 0.6);
  mouthO.visible = false;
  C.head.add(mouthO);
  C.mouthO = mouthO;

  const mouthS = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 12, Math.PI), mat(0xa05a6a));
  mouthS.position.set(0, -0.16, 0.8);
  mouthS.visible = false;
  C.head.add(mouthS);
  C.mouthS = mouthS;

  const wMat = new THREE.MeshBasicMaterial({ color: 0x999999 });
  function whisker(x, y, z, rz) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.35, 4), wMat);
    w.rotation.z = rz;
    w.position.set(x, y, z);
    C.head.add(w);
  }
  whisker(-0.55, -0.08, 0.55, Math.PI / 2 - 0.15);
  whisker(-0.55, -0.18, 0.55, Math.PI / 2 + 0.15);
  whisker(0.55, -0.08, 0.55, -Math.PI / 2 + 0.15);
  whisker(0.55, -0.18, 0.55, -Math.PI / 2 - 0.15);

  const blushM = new THREE.MeshBasicMaterial({ color: 0xffb6c1, transparent: true, opacity: 0.55 });
  const bl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), blushM);
  bl.position.set(-0.42, -0.1, 0.68);
  C.head.add(bl);
  const br = bl.clone();
  br.position.x = 0.42;
  C.head.add(br);

  root.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
}

/* ===== Аксессуары (магазин) ===== */
function buildAccessories() {
  const C = T.cat;
  C.acc = {};

  // 👑 Корона — нарядная, с зубцами и самоцветами
  const crown = new THREE.Group();
  const goldRich = mat(0xffc93c, { metalness: 0.95, roughness: 0.15, emissive: 0x2a1e00, emissiveIntensity: 0.35 });
  const goldBright = mat(0xffe07a, { metalness: 0.9, roughness: 0.2, emissive: 0x3a2a00, emissiveIntensity: 0.45 });
  const gemRed = mat(0xd6182c, { metalness: 0.25, roughness: 0.15, emissive: 0x4a0008, emissiveIntensity: 0.5 });
  const gemBlue = mat(0x2a6fd6, { metalness: 0.25, roughness: 0.15, emissive: 0x001a4a, emissiveIntensity: 0.5 });
  const pearl = mat(0xfff8e6, { metalness: 0.35, roughness: 0.25 });

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.335, 0.15, 28), goldRich);
  crown.add(band);
  const rimBot = new THREE.Mesh(new THREE.TorusGeometry(0.333, 0.022, 10, 32), goldBright);
  rimBot.rotation.x = Math.PI / 2;
  rimBot.position.y = -0.075;
  crown.add(rimBot);
  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.02, 10, 32), goldBright);
  rimTop.rotation.x = Math.PI / 2;
  rimTop.position.y = 0.075;
  crown.add(rimTop);

  // Зубцы: 8 штук, чередующаяся высота, с жемчужинками
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tall = (i % 2 === 0);
    const h = tall ? 0.34 : 0.2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(tall ? 0.078 : 0.06, h, 4), goldRich);
    spike.position.set(Math.cos(a) * 0.29, 0.075 + h / 2 - 0.02, Math.sin(a) * 0.29);
    spike.rotation.y = Math.PI / 4;
    crown.add(spike);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(tall ? 0.035 : 0.026, 10, 10), pearl);
    tip.position.set(Math.cos(a) * 0.29, 0.075 + h - 0.02, Math.sin(a) * 0.29);
    crown.add(tip);
  }

  // Самоцветы по ободу (чередование рубин/сапфир)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), (i % 2) ? gemBlue : gemRed);
    gem.position.set(Math.cos(a) * 0.318, -0.01, Math.sin(a) * 0.318);
    gem.scale.set(1, 1.35, 0.7);
    crown.add(gem);
  }

  // Большой центральный рубин спереди в золотой оправе
  const bigGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), gemRed);
  bigGem.position.set(0, -0.006, 0.33);
  bigGem.scale.set(1, 1.4, 0.6);
  crown.add(bigGem);
  const bigRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.017, 8, 22), goldBright);
  bigRing.position.set(0, -0.006, 0.322);
  bigRing.rotation.x = 0.1;
  crown.add(bigRing);

  crown.position.set(0, 0.8, -0.02);
  crown.rotation.x = -0.12;
  crown.visible = false;
  C.head.add(crown);
  C.acc.crown = crown;

  // 🎀 Бантик (на левом ухе)
  const bow = new THREE.Group();
  const bowMat = mat(0xff1493, { roughness: 0.5 });
  const k1 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 4), bowMat);
  k1.rotation.z = Math.PI / 2;
  k1.position.x = -0.12;
  const k2 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 4), bowMat);
  k2.rotation.z = -Math.PI / 2;
  k2.position.x = 0.12;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), mat(0xff69b4));
  bow.add(k1); bow.add(k2); bow.add(knot);
  bow.position.set(-0.42, 0.72, 0.15);
  bow.rotation.z = 0.3;
  bow.visible = false;
  C.head.add(bow);
  C.acc.bow = bow;

  // 🕶️ Очки
  const glasses = new THREE.Group();
  const frame = mat(0x222222, { roughness: 0.3, metalness: 0.4 });
  const lens = new THREE.MeshBasicMaterial({ color: 0x223344, transparent: true, opacity: 0.55 });
  [-0.3, 0.3].forEach(function (x) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), frame);
    ring.position.set(x, 0.12, 0.66);
    glasses.add(ring);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), lens);
    gl.position.set(x, 0.12, 0.68);
    glasses.add(gl);
  });
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6), frame);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.12, 0.66);
  glasses.add(bridge);
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), frame);
  arm1.rotation.x = Math.PI / 2;
  arm1.position.set(-0.62, 0.12, 0.4);
  glasses.add(arm1);
  const arm2 = arm1.clone();
  arm2.position.x = 0.62;
  glasses.add(arm2);
  glasses.visible = false;
  C.head.add(glasses);
  C.acc.glasses = glasses;

  // 🧣 Шарфик
  const scarf = new THREE.Group();
  const scMat = mat(0xd65a7a, { roughness: 0.7 });
  const scMat2 = mat(0xffe5ec, { roughness: 0.7 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 10, 24), scMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 1.62;
  scarf.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.1, 10, 24), scMat2);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 1.72;
  scarf.add(ring2);
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.06), scMat);
  tail1.position.set(0.25, 1.3, 0.55);
  tail1.rotation.x = 0.3;
  scarf.add(tail1);
  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.06), scMat2);
  tail2.position.set(0.42, 1.32, 0.5);
  tail2.rotation.x = 0.35;
  scarf.add(tail2);
  scarf.visible = false;
  C.root.add(scarf);
  C.acc.scarf = scarf;

  // 🎩 Цилиндр
  const top = new THREE.Group();
  const hatMat = mat(0x1a1a2a, { roughness: 0.4 });
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 20), hatMat);
  hatTop.position.y = 0.3;
  top.add(hatTop);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 24), hatMat);
  top.add(brim);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 20), mat(0xff1493));
  ribbon.position.y = 0.08;
  top.add(ribbon);
  top.position.set(0, 0.95, 0);
  top.scale.setScalar(0.85);
  top.visible = false;
  C.head.add(top);
  C.acc.tophat = top;

  // 🦄 Рог единорога — витой, радужный, на лбу
  function twistedHornGeometry(H, R, flutes, twist, segH, segA) {
    const pos = [], idx = [], col = [];
    const c = new THREE.Color();
    for (let i = 0; i <= segH; i++) {
      const u = i / segH;
      const y = u * H;
      const baseR = R * Math.pow(1 - u, 0.8);
      const rowTwist = u * twist;
      for (let j = 0; j <= segA; j++) {
        const a = (j / segA) * Math.PI * 2;
        const groove = 1 + 0.2 * Math.sin(a * flutes + rowTwist);
        const r = Math.max(0.0008, baseR * groove);
        pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
        const hue = ((j / segA) + u * 1.6) % 1;
        c.setHSL(hue, 0.85, 0.62);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < segH; i++) {
      for (let j = 0; j < segA; j++) {
        const a0 = i * (segA + 1) + j, a1 = a0 + 1;
        const b0 = a0 + segA + 1, b1 = b0 + 1;
        idx.push(a0, b0, a1, a1, b0, b1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  const horn = new THREE.Group();
  const rainbowMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.25 });
  const hornMesh = new THREE.Mesh(twistedHornGeometry(0.8, 0.14, 6, 9, 56, 28), rainbowMat);
  hornMesh.castShadow = true;
  horn.add(hornMesh);
  // Золотое кольцо у основания рога
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.03, 8, 24),
    mat(0xffd700, { metalness: 0.9, roughness: 0.2 })
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.04;
  horn.add(baseRing);
  // На лбу, наклон вперёд-вверх
  horn.position.set(0, 0.5, 0.54);
  horn.rotation.x = 0.22;
  horn.visible = false;
  C.head.add(horn);
  C.acc.horn = horn;

  // 👼 Крылья — пухлые, многослойные
  const wings = new THREE.Group();
  const wingMat = mat(0xffffff, { roughness: 0.45 });
  const wingMat2 = mat(0xfff6e0, { roughness: 0.5 });
  [-1, 1].forEach(function (side) {
    const wing = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.3 - i * 0.03, 12, 12), i % 2 ? wingMat2 : wingMat);
      f.scale.set(0.45, 1.5, 0.28);
      f.position.set(side * (0.3 + i * 0.2), 1.45 + i * 0.18, -0.8 - i * 0.06);
      f.rotation.z = side * (0.35 + i * 0.28);
      wing.add(f);
    }
    wings.add(wing);
  });
  wings.visible = false;
  C.root.add(wings);
  C.acc.wings = wings;

  // 😇 Нимб (только в райском интерьере)
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.045, 8, 32),
    mat(0xffe066, { metalness: 0.8, roughness: 0.2, emissive: 0x665500 })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 1.15, -0.05);
  halo.visible = false;
  C.head.add(halo);
  C.halo = halo;

  C.root.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
}

function setAccessory(id, on) {
  const C = T.cat;
  if (!C.accWanted) C.accWanted = {};
  C.accWanted[id] = !!on;
  refreshAccessories();
}

function applyAccessories(list) {
  const C = T.cat;
  C.accWanted = {};
  Object.keys(C.acc || {}).forEach(function (k) {
    C.accWanted[k] = !!(list && list.indexOf(k) >= 0);
  });
  refreshAccessories();
}

function refreshAccessories() {
  const C = T.cat;
  Object.keys(C.acc || {}).forEach(function (k) {
    C.acc[k].visible = !!C.accWanted[k];
  });
  // цилиндр полностью перекрывает корону
  if (C.acc.tophat && C.acc.tophat.visible && C.acc.crown) C.acc.crown.visible = false;
}

function buildProps() {
  // 🍖 Миска с едой
  T.bowl = new THREE.Group();
  const bowlMat = mat(0x6a9fb5, { roughness: 0.5 });
  const bowlOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.22, 20), bowlMat);
  T.bowl.add(bowlOuter);
  const bowlIn = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.18, 20), mat(0x4a6a8a));
  bowlIn.position.y = 0.04;
  T.bowl.add(bowlIn);
  T.bowl.position.set(1.4, 0.11, 0.8);
  T.bowl.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  T.scene.add(T.bowl);

  // Еда в миске (появляется во время кормления)
  T.foodMesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), mat(0xff8c42, { roughness: 0.6 }));
  T.foodMesh.scale.set(1.4, 0.6, 1);
  T.foodMesh.position.set(1.4, 0.22, 0.8);
  T.foodMesh.visible = false;
  T.scene.add(T.foodMesh);

  // 💧 Поилка с водой
  T.waterBowl = new THREE.Group();
  const wbMat = mat(0x5aa9d6, { roughness: 0.4 });
  const wbOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.2, 20), wbMat);
  T.waterBowl.add(wbOuter);
  const wbWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20),
    new THREE.MeshStandardMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.8, roughness: 0.1, metalness: 0.2 })
  );
  wbWater.position.y = 0.06;
  T.waterBowl.add(wbWater);
  T.waterBowl.position.set(2.05, 0.1, 0.8);
  T.waterBowl.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  T.scene.add(T.waterBowl);

  // 🛁 Ванна
  T.tub = new THREE.Group();
  const tubMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ff, roughness: 0.35, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.85, 0.75, 28, 1, true), tubMat);
  shell.position.y = 0.375;
  shell.castShadow = true;
  T.tub.add(shell);
  const tubBottom = new THREE.Mesh(new THREE.CircleGeometry(0.86, 28), mat(0xe4dcff, { roughness: 0.4 }));
  tubBottom.rotation.x = -Math.PI / 2;
  tubBottom.position.y = 0.03;
  T.tub.add(tubBottom);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.06, 10, 32), mat(0xded0ff, { roughness: 0.3 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.75;
  T.tub.add(rim);
  T.tubWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 28),
    new THREE.MeshStandardMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.72, roughness: 0.1, metalness: 0.2 })
  );
  T.tubWater.rotation.x = -Math.PI / 2;
  T.tubWater.position.y = 0.6;
  T.tub.add(T.tubWater);
  T.tub.position.set(-2.6, 0, -0.6);
  T.tub.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  T.scene.add(T.tub);

  // 🧶 Клубок
  T.yarn = new THREE.Group();
  const yarnBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 16),
    mat(0xff6b9d, { roughness: 0.85 })
  );
  T.yarn.add(yarnBall);
  const yarnLine = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.03, 6, 20),
    mat(0xff8fab, { roughness: 0.85 })
  );
  yarnLine.rotation.x = 0.7;
  T.yarn.add(yarnLine);
  T.yarn.position.set(-1.8, 0.28, 1.2);
  T.yarn.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  T.yarn.visible = false;
  T.scene.add(T.yarn);
}

/* Подойти к точке и выполнить действие */
function moveTo(x, z, cb) {
  T.walkTarget = { x: x, z: z };
  T.onArrive = cb;
  T.busy = true;
  T.arriveT = 0;
}

function emojiSprite(emoji, size) {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.font = '48px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 32, 34);
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(size || 0.4, size || 0.4, 1);
  return sp;
}

function spawnParticle(emoji, pos, opts) {
  opts = opts || {};
  const sp = emojiSprite(emoji, opts.size || 0.4);
  sp.position.copy(pos);
  T.scene.add(sp);
  T.particles.push({
    sprite: sp,
    vel: opts.vel || new THREE.Vector3(0, 1.2, 0),
    life: opts.life || 1.4,
    age: 0,
    spin: opts.spin || 0
  });
}

function updateParticles(dt) {
  for (let i = T.particles.length - 1; i >= 0; i--) {
    const p = T.particles[i];
    p.age += dt;
    p.sprite.position.addScaledVector(p.vel, dt);
    p.vel.y -= (p.gravity || 0) * dt;
    if (p.spin) p.sprite.material.rotation += p.spin * dt;
    p.sprite.material.opacity = 1 - p.age / p.life;
    if (p.age >= p.life) {
      T.scene.remove(p.sprite);
      p.sprite.material.map.dispose();
      p.sprite.material.dispose();
      T.particles.splice(i, 1);
    }
  }
}

function setExpression(name) {
  T.expression = name;
  const C = T.cat;
  const eyeMap = { open: 'open', happy: 'happy', closed: 'closed', angry: 'angry', sad: 'open', meow: 'open', hiss: 'angry', eat: 'open', drink: 'open' };
  const vis = eyeMap[name] || 'open';
  ['open', 'happy', 'closed', 'angry'].forEach(function (k) {
    C.eyeL.getObjectByName(k).visible = (k === vis);
    C.eyeR.getObjectByName(k).visible = (k === vis);
  });
  C.browL.visible = C.browR.visible = (name === 'angry' || name === 'sad' || name === 'hiss');
  C.browL.rotation.z = (name === 'sad') ? -0.35 : 0.4;
  C.browR.rotation.z = (name === 'sad') ? 0.35 : -0.4;
  C.mouthN.visible = (vis === 'open' || vis === 'closed') && name !== 'meow' && name !== 'hiss' && name !== 'eat' && name !== 'drink';
  C.mouthO.visible = (name === 'meow' || name === 'hiss' || name === 'eat' || name === 'drink');
  C.mouthO.scale.set(1, 1.2, 0.6);
  C.mouthS.visible = (name === 'happy' || name === 'purr');
  if (name === 'angry' || name === 'hiss') {
    C.earL.rotation.z = 0.5;
    C.earR.rotation.z = -0.5;
  } else if (name === 'sad') {
    C.earL.rotation.z = -0.7;
    C.earR.rotation.z = 0.7;
  } else {
    C.earL.rotation.z = -0.35;
    C.earR.rotation.z = 0.35;
  }
}

function setAnim(name) {
  T.anim = name;
  T.animT = 0;
}

/* Живая мимика: котик сам меняет выражение мордочки в покое */
function pickIdleExpression() {
  const r = Math.random();
  if (T.bias === 'sad' && r < 0.5) return 'sad';
  if (T.bias === 'happy' && r < 0.45) return 'happy';
  if (r < 0.28) return 'open';
  if (r < 0.55) return 'happy';
  if (r < 0.72) return 'closed';
  if (r < 0.88) return 'meow';
  if (r < 0.95) return 'sad';
  return 'angry';
}

function idleMoodTick(dt) {
  if (T.anim !== 'idle') return;
  T.moodHold -= dt;
  if (T.moodHold > 0) return;
  const e = pickIdleExpression();
  setExpression(e);
  T.moodHold = 1.4 + Math.random() * 2.6;
  if ((e === 'happy' || e === 'meow') && Math.random() < 0.5) {
    spawnParticle(e === 'meow' ? '♪' : '💛', new THREE.Vector3(
      (Math.random() - 0.5) * 0.8, 2.55, 0.5
    ), { vel: new THREE.Vector3(0, 0.6, 0), life: 1.2, size: 0.3 });
  }
  if (T.onIdleMood) T.onIdleMood(e);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(T.clock.getDelta(), 0.05);
  const t = T.clock.elapsedTime;
  const C = T.cat;
  T.animT += dt;

  if (T.expression === 'open' && T.anim === 'idle') {
    T.blinkT -= dt;
    if (T.blinkT <= 0) {
      T.blinkT = 1.5 + Math.random() * 2.2;
      setExpression('closed');
      setTimeout(function () {
        if (T.expression === 'closed') setExpression('open');
      }, 130);
    }
  }

  // Котик сам меняет мимику, когда отдыхает
  idleMoodTick(dt);

  T.tailT += dt;
  C.tail.rotation.y = Math.sin(T.tailT * 2.2) * 0.35;
  C.tail.rotation.x = Math.sin(T.tailT * 1.4) * 0.12;

  // Парение облаков и звёздочек + вращение нимба
  if (T.clouds) {
    for (let i = 0; i < T.clouds.length; i++) {
      const c = T.clouds[i];
      const u = c.userData;
      if (u.baseY !== undefined) c.position.y = u.baseY + Math.sin(t * 0.6 + u.phase) * 0.18;
      if (u.phase !== undefined) c.rotation.y += dt * 0.15;
      if (u.phase !== undefined) c.rotation.x += dt * 0.06;
    }
  }
  if (C.halo && C.halo.visible) C.halo.rotation.z += dt * 0.6;

  const breathe = 1 + Math.sin(t * 2.2) * 0.015;
  C.body.scale.set(breathe, 0.9 * (2 - breathe), 1.15 * breathe);

  switch (T.anim) {
    case 'sleep': {
      C.head.rotation.x = 0.35;
      C.head.position.y = 1.75;
      C.body.position.y = 0.8;
      C.root.position.y = 0;
      if (Math.random() < dt * 0.8) {
        spawnParticle('💤', new THREE.Vector3(0.6, 2.2, 0.4), {
          vel: new THREE.Vector3(0.3, 0.6, 0), life: 2, size: 0.35
        });
      }
      break;
    }
    case 'purr': {
      C.head.rotation.x = -0.08;
      C.head.rotation.z = Math.sin(t * 22) * 0.04;
      C.head.position.y = 2.05;
      C.body.position.y = 0.95 + Math.sin(t * 18) * 0.012;
      if (Math.random() < dt * 2) {
        spawnParticle('💗', new THREE.Vector3(C.head.position.x + (Math.random() - 0.5), 2.6, 0.5), {
          vel: new THREE.Vector3(0, 0.8, 0), life: 1.2, size: 0.3
        });
      }
      break;
    }
    case 'meow': {
      C.head.rotation.x = -0.2 + Math.sin(T.animT * 8) * 0.08;
      C.head.position.y = 2.05 + Math.abs(Math.sin(T.animT * 5)) * 0.08;
      if (T.animT > 1.6) setIdleFromGame();
      break;
    }
    case 'hiss': {
      C.head.rotation.x = 0.05;
      C.head.rotation.z = Math.sin(t * 22) * 0.06;
      if (Math.random() < dt * 3) {
        spawnParticle('💢', new THREE.Vector3((Math.random() - 0.5) * 0.8, 2.3, 0.6), {
          vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.5, 0.3), life: 0.7, size: 0.3
        });
      }
      if (T.animT > 1.4) setIdleFromGame();
      break;
    }
    case 'eat': {
      // Опустить голову к миске и жевать
      const chomp = Math.sin(T.animT * 11);
      C.head.position.y = 1.5 + Math.abs(chomp) * 0.07;
      C.head.position.z = 0.85;
      C.head.rotation.x = 1.0 + chomp * 0.1;
      if (C.mouthO) C.mouthO.scale.set(1, 1.2 + Math.abs(chomp) * 0.9, 0.6);
      if (T.foodMesh) T.foodMesh.visible = (T.animT < 2.2);
      if (Math.random() < dt * 4) {
        spawnParticle('✨', new THREE.Vector3(C.root.position.x, 0.55, C.root.position.z + 0.9), {
          vel: new THREE.Vector3(0, 0.6, 0), life: 0.7, size: 0.22
        });
      }
      if (T.animT > 2.6) { if (T.foodMesh) T.foodMesh.visible = false; setIdleFromGame(); }
      break;
    }
    case 'drink': {
      // Лакать воду из поилки
      const lap = Math.sin(T.animT * 8);
      C.head.position.y = 1.55 + Math.abs(lap) * 0.06;
      C.head.position.z = 0.78;
      C.head.rotation.x = 0.95 + lap * 0.06;
      if (Math.random() < dt * 5) {
        spawnParticle('💧', new THREE.Vector3(C.root.position.x + (Math.random() - 0.5) * 0.4, 0.6, C.root.position.z + 0.9), {
          vel: new THREE.Vector3(0, 0.7, 0), life: 0.9, size: 0.25
        });
      }
      if (T.animT > 2.0) setIdleFromGame();
      break;
    }
    case 'wash': {
      // Купание в ванне
      C.head.rotation.z = Math.sin(T.animT * 10) * 0.15;
      C.head.rotation.x = -0.1;
      C.head.position.y = 2.05;
      C.head.position.z = 0.25;
      C.body.position.y = 0.95 + Math.abs(Math.sin(T.animT * 6)) * 0.06;
      if (Math.random() < dt * 10) {
        const r = 0.45 + Math.random() * 0.55;
        const a = Math.random() * Math.PI * 2;
        spawnParticle('🫧', new THREE.Vector3(
          C.root.position.x + Math.cos(a) * r,
          0.5 + Math.random() * 1.3,
          C.root.position.z + Math.sin(a) * r
        ), { vel: new THREE.Vector3(0, 0.9, 0), life: 1.3, size: 0.32 });
      }
      if (T.animT > 3.2) setIdleFromGame();
      break;
    }
    case 'play': {
      // Барсик гоняется за клубком и ловит его
      if (T.yarn && T.yarn.visible) {
        const dx = T.yarn.position.x - C.root.position.x;
        const dz = T.yarn.position.z - C.root.position.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        C.root.rotation.y = Math.atan2(dx, dz);
        const gap = 0.72;
        if (dist > gap) {
          const run = (T.pounce > 0 ? 3.6 : 2.2) * dt;
          C.root.position.x += (dx / dist) * run;
          C.root.position.z += (dz / dist) * run;
        }
        const near = dist < 1.2;
        C.head.rotation.x = -0.12 + (near ? -0.12 : -0.02);
        C.head.rotation.y = Math.sin(T.animT * 6) * 0.06;
        const bob = near ? 9 : 7;
        C.root.position.y = Math.abs(Math.sin(T.animT * bob)) * (near ? 0.26 : 0.14);
        // Тянется лапками к клубку
        const swipe = near ? Math.max(0, Math.sin(T.animT * 12)) : 0;
        if (C.pawFL) {
          C.pawFL.position.y = 0.22 + swipe * 0.55;
          C.pawFL.position.z = 0.75 + swipe * 0.35;
        }
        if (C.pawFR) {
          C.pawFR.position.y = 0.22 + Math.max(0, Math.sin(T.animT * 12 + 1.6)) * 0.3;
        }
      }
      if (T.pounce > 0) T.pounce -= dt;
      break;
    }
    case 'sad': {
      C.head.rotation.x = 0.4;
      C.head.position.y = 1.85;
      C.body.position.y = 0.88;
      if (T.animT > 3) setIdleFromGame();
      break;
    }
    default: {
      C.head.rotation.x = Math.sin(t * 0.8) * 0.06;
      C.head.rotation.y = Math.sin(t * 0.55) * 0.12;
      C.head.rotation.z = Math.sin(t * 0.5) * 0.04;
      C.head.position.y = 2.05 + Math.sin(t * 2.2) * 0.02;
      C.body.position.y = 0.95;
      C.root.position.y = 0;
      // Шевеление ушками
      if (T.expression !== 'sad' && T.expression !== 'angry' && T.expression !== 'hiss') {
        const tw = Math.sin(t * 9) * 0.05 * (0.5 + 0.5 * Math.sin(t * 0.7));
        C.earL.rotation.z = -0.35 + tw;
        C.earR.rotation.z = 0.35 - tw;
      }
      C.head.position.z = 0.25;
      if (T.walkTarget) {
        const dx = T.walkTarget.x - C.root.position.x;
        const dz = T.walkTarget.z - C.root.position.z;
        const dist = Math.hypot(dx, dz);
        T.arriveT += dt;
        if (dist > 0.15 && T.arriveT < 6) {
          const speed = 1.5;
          C.root.position.x += (dx / dist) * speed * dt;
          C.root.position.z += (dz / dist) * speed * dt;
          C.root.rotation.y = Math.atan2(dx, dz);
          C.root.position.y = Math.abs(Math.sin(t * 8)) * 0.06;
        } else {
          T.walkTarget = null;
          C.root.position.y = 0;
          if (T.onArrive) { const cb = T.onArrive; T.onArrive = null; cb(); }
        }
      } else if (!T.busy) {
        T.nextWalk -= dt;
        if (T.nextWalk <= 0) {
          T.nextWalk = 4 + Math.random() * 5;
          const a = Math.random() * Math.PI * 2;
          const r = 0.8 + Math.random() * 1.4;
          T.walkTarget = { x: Math.cos(a) * r, z: Math.sin(a) * r };
        }
      }
      break;
    }
  }

  // 🧶 Клубок катается по полу
  if (T.yarnActive && T.yarn && T.yarn.visible) {
    const yv = T.yarnVel;
    T.yarn.position.x += yv.x * dt;
    T.yarn.position.z += yv.y * dt;
    T.yarn.rotation.z -= yv.x * dt * 3;
    T.yarn.rotation.x += yv.y * dt * 3;
    const d = Math.hypot(T.yarn.position.x, T.yarn.position.z);
    if (d > 3.2) {
      const nx = T.yarn.position.x / d, nz = T.yarn.position.z / d;
      yv.x = -nx * Math.abs(yv.x) * 1.1 + (Math.random() - 0.5) * 0.8;
      yv.y = -nz * Math.abs(yv.y) * 1.1 + (Math.random() - 0.5) * 0.8;
      T.yarn.position.x = nx * 3.1;
      T.yarn.position.z = nz * 3.1;
    }
    if (Math.random() < 0.5) {
      yv.x += (Math.random() - 0.5) * dt * 3;
      yv.y += (Math.random() - 0.5) * dt * 3;
      const sp = Math.hypot(yv.x, yv.y);
      if (sp > 2.6) { yv.x *= 2.6 / sp; yv.y *= 2.6 / sp; }
      if (sp < 0.8 && sp > 0.01) { yv.x *= 1.6; yv.y *= 1.6; }
    }
  }

  updateParticles(dt);
  T.renderer.render(T.scene, T.camera);
}

function setIdleFromGame() {
  T.anim = 'idle';
  T.animT = 0;
  T.cat.head.rotation.set(0, 0, 0);
  T.cat.head.position.set(0, 2.05, 0.25);
  T.cat.root.position.y = 0;
  if (T.cat.mouthO) T.cat.mouthO.scale.set(1, 1.2, 0.6);
  if (T.cat.pawFL) T.cat.pawFL.position.set(-0.42, 0.22, 0.75);
  if (T.cat.pawFR) T.cat.pawFR.position.set(0.42, 0.22, 0.75);
}

if (typeof window !== 'undefined') {
  window.T = T;
  window.init3D = init3D;
  window.setExpression = setExpression;
  window.setAnim = setAnim;
  window.spawnParticle = spawnParticle;
  window.setIdleFromGame = setIdleFromGame;
  window.setAccessory = setAccessory;
  window.applyAccessories = applyAccessories;
  window.buildRoom = buildRoom;
  window.moveTo = moveTo;
}

