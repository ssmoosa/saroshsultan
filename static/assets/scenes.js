// Animated 3D objects, one per discipline — Three.js r170 (MIT, vendored).
// <div class="scene3d" data-scene="lit|tax|fin|ai"> → one canvas each.
// Auto-framed to the container, renders only while visible,
// a single still frame under prefers-reduced-motion.
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const UP = new THREE.Vector3(0, 1, 0);

// ---------- easing ----------
const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = x => (x = clamp01(x), x * x * (3 - 2 * x));
const outCubic = x => 1 - Math.pow(1 - clamp01(x), 3);
const outBack = x => { x = clamp01(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// ---------- generated textures ----------
const canvasTex = (w, h, draw, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
// coin face: raised rim, beaded ring and a symbol; drawn twice (colour + bump).
const faceCache = {};
const coinFace = (symbol, sub) => faceCache[symbol + sub] ||= (() => {
  const draw = (ctx, s, bumpMode) => {
    const c = s / 2;
    const lo = bumpMode ? '#4a4a4a' : '#a17c3d', hi = bumpMode ? '#ffffff' : '#f4d898', mid = bumpMode ? '#9a9a9a' : '#d0ab62';
    ctx.fillStyle = lo; ctx.fillRect(0, 0, s, s);
    if (!bumpMode) { const g = ctx.createRadialGradient(c * 0.8, c * 0.7, 0, c, c, c); g.addColorStop(0, '#caa159'); g.addColorStop(1, '#987537'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, c, 0, 7); ctx.fill(); }
    ctx.strokeStyle = hi; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(c, c, c * 0.92, 0, 7); ctx.stroke();
    ctx.fillStyle = mid;
    for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI * 2; ctx.beginPath(); ctx.arc(c + Math.cos(a) * c * 0.79, c + Math.sin(a) * c * 0.79, s * 0.0075, 0, 7); ctx.fill(); }
    ctx.fillStyle = hi; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 ${s * (symbol.length > 1 ? 0.33 : 0.42)}px "Instrument Serif", Georgia, "Times New Roman", serif`;
    ctx.fillText(symbol, c, c * (sub ? 0.95 : 1.02));
    if (sub) { ctx.font = `500 ${s * 0.05}px "JetBrains Mono", ui-monospace, monospace`; ctx.fillStyle = mid; ctx.fillText(sub, c, c * 1.43); }
  };
  const map = canvasTex(512, 512, (ctx, w) => draw(ctx, w, false)), bump = canvasTex(512, 512, (ctx, w) => draw(ctx, w, true), false);
  for (const t of [map, bump]) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
  return { map, bump };
})();
let reedTex;
const reeding = () => reedTex ||= (() => {
  const t = canvasTex(256, 8, (ctx, w, h) => { for (let x = 0; x < w; x += 4) { ctx.fillStyle = '#fff'; ctx.fillRect(x, 0, 2, h); ctx.fillStyle = '#444'; ctx.fillRect(x + 2, 0, 2, h); } }, false);
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(8, 1); return t;
})();
let shadowTex;
const contactShadow = (w, d, o = 0.55) => {
  shadowTex ||= canvasTex(256, 256, (ctx, s) => { const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: o, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m;
};

// ---------- materials & helpers ----------
const M = {
  brass: (r = 0.24) => new THREE.MeshPhysicalMaterial({ color: 0xd4ae63, metalness: 1, roughness: r, clearcoat: 0.35, clearcoatRoughness: 0.25 }),
  brushed: () => new THREE.MeshPhysicalMaterial({ color: 0xc29a52, metalness: 1, roughness: 0.38 }),
  dark: () => new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, metalness: 0.5, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
  paper: () => new THREE.MeshStandardMaterial({ color: 0xcfc5b0, roughness: 0.9, metalness: 0 }),
};
const rod = (a, b, r, mat, seg = 8) => {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return m;
};
const lathe = (pts, mat, seg = 96) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
const ringAt = (r, tube, y, mat) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 128), mat); m.rotation.x = Math.PI / 2; m.position.y = y; return m; };

// ============================================================
// Scenes: each returns { group, tick(t) }
// ============================================================
const BUILD = {
  // Scales of justice — level at rest; a periodic weighing that settles back to balance.
  lit() {
    const g = new THREE.Group(), brass = M.brass(0.2), brushed = M.brushed();
    g.add(lathe([[0, -1.7], [1.0, -1.7], [1.0, -1.62], [0.9, -1.58], [0.9, -1.5], [0.6, -1.46], [0.6, -1.38], [0.2, -1.32], [0.14, -1.2], [0, -1.2]], M.dark()));
    g.add(ringAt(0.9, 0.016, -1.54, brass));
    g.add(lathe([[0, -1.22], [0.13, -1.22], [0.085, -1.06], [0.065, 0.98], [0.1, 1.03], [0.1, 1.08], [0.045, 1.13], [0, 1.13]], brass));
    g.add(ringAt(0.08, 0.018, -0.96, brushed), ringAt(0.072, 0.016, 0.25, brushed));
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.095, 32, 24), brass); finial.position.y = 1.4; g.add(finial);

    const PIV = 1.22, ARM = 1.38, CH = 1.15, PAN_R = 0.46;
    const beam = new THREE.Group(); beam.position.y = PIV; g.add(beam);
    const bar = lathe([[0, -ARM], [0.03, -ARM + 0.03], [0.042, -0.25], [0.065, 0], [0.042, 0.25], [0.03, ARM - 0.03], [0, ARM]], brass, 40);
    bar.rotation.z = Math.PI / 2; beam.add(bar);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.13, 40), brushed); hub.rotation.x = Math.PI / 2; beam.add(hub);
    const pans = [];
    for (const s of [-1, 1]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), brass); knob.position.x = s * ARM; beam.add(knob);
      const hang = new THREE.Group(); hang.position.x = s * (ARM - 0.06); beam.add(hang);
      const eye = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 24), brass); eye.position.y = -0.04; hang.add(eye);
      const top = new THREE.Vector3(0, -0.07, 0);
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * Math.PI * 2 + Math.PI / 2;
        hang.add(rod(top, new THREE.Vector3(Math.cos(a) * PAN_R * 0.97, -CH, Math.sin(a) * PAN_R * 0.97), 0.0055, brushed, 6));
      }
      const panMat = brass.clone(); panMat.side = THREE.DoubleSide;
      hang.add(lathe([[0, -CH - 0.15], [0.2, -CH - 0.143], [0.35, -CH - 0.1], [0.43, -CH - 0.04], [PAN_R, -CH]], panMat));
      hang.add(ringAt(PAN_R, 0.013, -CH, brass));
      pans.push(hang);
    }
    const sh = contactShadow(2.8, 1.3, 0.75); sh.position.y = -1.705; g.add(sh);
    return { group: g, tick: t => {
      const tau = t % 7, a = 0.1 * Math.exp(-0.75 * tau) * Math.sin(2.2 * tau);
      beam.rotation.z = a;
      pans.forEach((p, i) => { p.rotation.z = -a * 1.08; p.rotation.x = Math.sin(t * 1.2 + i * 2) * 0.008; });
      g.rotation.y = Math.sin(t * 0.22) * 0.36;
    } };
  },

  // Tax & corporate — a minted Rs. coin turning above a neat stack of filed papers.
  tax() {
    const g = new THREE.Group();
    const stack = new THREE.Group(); stack.position.y = -1.2; g.add(stack);
    const paper = M.paper();
    const folder = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.035, 1.6), M.dark()); stack.add(folder);
    for (let i = 0; i < 16; i++) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.016, 1.46), paper);
      sh.position.set(Math.sin(i * 2.3) * 0.025, 0.03 + i * 0.022, Math.cos(i * 1.7) * 0.025); sh.rotation.y = Math.sin(i * 1.9) * 0.03; stack.add(sh);
    }
    const strap = M.brushed();
    for (const x of [-0.6, 0.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 1.5), strap); b.position.set(x, 0.18, 0); b.scale.set(1, 1, 1.01); stack.add(b); }
    const shadow = contactShadow(3.2, 2.3, 0.8); shadow.position.y = -1.22; g.add(shadow);

    const { map, bump } = coinFace('Rs.', 'PAKISTAN');
    const face = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, bumpMap: bump, bumpScale: 2.5, metalness: 1, roughness: 0.28, clearcoat: 0.3 });
    const side = new THREE.MeshPhysicalMaterial({ color: 0xd4ae63, metalness: 1, roughness: 0.3, bumpMap: reeding(), bumpScale: 1.6 });
    const coin = new THREE.Group(); g.add(coin);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 128), [side, face, face]);
    disc.rotation.x = Math.PI / 2; coin.add(disc);
    const coinShadow = contactShadow(1.7, 0.8, 0.4); coinShadow.position.y = -0.77; g.add(coinShadow);
    return { group: g, tick: t => {
      coin.position.y = 0.62 + Math.sin(t * 1.1) * 0.07;
      coin.rotation.y = Math.sin(t * 0.5) * 0.7;
      coin.rotation.z = Math.sin(t * 0.8) * 0.03;
      coinShadow.material.opacity = 0.3 - Math.sin(t * 1.1) * 0.06;
      stack.rotation.y = -0.4 + Math.sin(t * 0.2) * 0.18;
    } };
  },

  // Global finance — coins drop in stack by stack like a rising chart, hold, fade, repeat.
  fin() {
    const g = new THREE.Group();
    const H = 0.075, R = 0.3, CYCLE = 8.5;
    const geo = new THREE.CylinderGeometry(R, R, H * 0.94, 96);
    const { map, bump } = coinFace('$', '');
    const sideA = new THREE.MeshPhysicalMaterial({ color: 0xd4ae63, metalness: 1, roughness: 0.28, bumpMap: reeding(), bumpScale: 1.2, transparent: true });
    const sideB = new THREE.MeshPhysicalMaterial({ color: 0xbb944d, metalness: 1, roughness: 0.34, bumpMap: reeding(), bumpScale: 1.2, transparent: true });
    const face = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, bumpMap: bump, bumpScale: 1.5, metalness: 1, roughness: 0.3, transparent: true });
    const mats = [sideA, sideB, face];
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 1.1), new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.6, metalness: 0.4 })); base.position.y = -1.33; g.add(base);
    const sh = contactShadow(3.6, 1.8, 0.65); sh.position.y = -1.365; g.add(sh);
    const counts = [6, 10, 14, 19], coins = [];
    counts.forEach((n, i) => {
      for (let k = 0; k < n; k++) {
        const c = new THREE.Mesh(geo, [k % 2 ? sideA : sideB, face, face]);
        c.userData = { x: -1.05 + i * 0.7 + Math.sin(i * 7 + k * 3.1) * 0.01, z: Math.cos(i * 5 + k * 2.3) * 0.01, y: -1.3 + H / 2 + k * H, start: 0.2 + i * 0.5 + k * 0.05, spin: Math.sin(i * 3 + k) * 0.8 };
        g.add(c); coins.push(c);
      }
    });
    return { group: g, tick: t => {
      const tau = t % CYCLE, fade = 1 - smooth((tau - (CYCLE - 1.1)) / 0.9);
      mats.forEach(m => (m.opacity = fade));
      for (const c of coins) {
        const u = c.userData, p = (tau - u.start) / 0.4;
        c.visible = p > 0 && fade > 0.01;
        c.position.set(u.x, u.y + (1 - outBack(p)) * 0.9, u.z);
        c.rotation.y = u.spin + (1 - outCubic(p)) * 1.4;
      }
      g.rotation.y = -0.4 + Math.sin(t * 0.2) * 0.2;
    }, still: 6 };
  },

  // AI & systems — a faceted core in a lattice, with signals travelling along its edges.
  ai() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshPhysicalMaterial({ color: 0xd4ae63, metalness: 1, roughness: 0.14, clearcoat: 1, flatShading: true }));
    g.add(core);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.1, depthWrite: false }));
    g.add(glow);
    const edges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.3, 1));
    const net = new THREE.Group(); g.add(net);
    net.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xc9a45c, transparent: true, opacity: 0.5 })));
    const pos = edges.attributes.position, verts = [], index = new Map(), adj = [];
    const key = i => [pos.getX(i), pos.getY(i), pos.getZ(i)].map(n => n.toFixed(3)).join();
    for (let i = 0; i < pos.count; i++) { const k = key(i); if (!index.has(k)) { index.set(k, verts.length); verts.push(new THREE.Vector3().fromBufferAttribute(pos, i)); adj.push([]); } }
    for (let i = 0; i < pos.count; i += 2) { const a = index.get(key(i)), b = index.get(key(i + 1)); adj[a].push(b); adj[b].push(a); }
    const nodeGeo = new THREE.SphereGeometry(0.026, 12, 8), nodeMat = new THREE.MeshPhysicalMaterial({ color: 0xe2c27f, metalness: 1, roughness: 0.2 });
    verts.forEach(v => { const n = new THREE.Mesh(nodeGeo, nodeMat); n.position.copy(v); net.add(n); });
    const sigMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6 });
    const signals = Array.from({ length: 10 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), sigMat); net.add(m);
      const from = (i * 4) % verts.length; return { m, from, to: adj[from][i % adj[from].length], p: i / 10, speed: 0.8 + (i % 3) * 0.25 };
    });
    // spokes from core to a few vertices, pulsing
    const spokeMat = new THREE.LineBasicMaterial({ color: 0xe2c27f, transparent: true, opacity: 0.25 });
    const spokeGeo = new THREE.BufferGeometry().setFromPoints(verts.filter((_, i) => i % 3 === 0).flatMap(v => [new THREE.Vector3(), v]));
    net.add(new THREE.LineSegments(spokeGeo, spokeMat));
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.005, 8, 220), new THREE.MeshBasicMaterial({ color: 0xc9a45c, transparent: true, opacity: 0.55 }));
    orbit.rotation.x = Math.PI / 2.3; g.add(orbit);
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0xece7df, roughness: 0.25, clearcoat: 1 })); orbit.add(sat);
    let last = 0;
    return { group: g, tick: t => {
      const dt = Math.max(0, Math.min(0.05, t - last)); last = t;
      core.rotation.set(t * 0.25, t * 0.4, 0);
      const b = Math.sin(t * 2); core.scale.setScalar(1 + b * 0.025);
      glow.scale.setScalar(1 + b * 0.1); glow.material.opacity = 0.1 + b * 0.04; spokeMat.opacity = 0.18 + (b + 1) * 0.08;
      net.rotation.set(t * 0.05, -t * 0.11, 0);
      for (const s of signals) {
        s.p += dt * s.speed;
        if (s.p >= 1) { s.p -= 1; const nx = adj[s.to].filter(n => n !== s.from); s.from = s.to; s.to = nx[(Math.random() * nx.length) | 0]; }
        s.m.position.lerpVectors(verts[s.from], verts[s.to], smooth(s.p));
      }
      const a = t * 0.55; sat.position.set(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0);
    } };
  },
};

// ============================================================
// Runtime
// ============================================================
function mount(el) {
  const kind = el.dataset.scene; if (!BUILD[kind]) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch { el.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environmentIntensity = 0.9;
  const key = new THREE.DirectionalLight(0xfff0d8, 2.0); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xe2c27f, 1.6); rim.position.set(-4, 2.5, -4); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0x0b0b0c, 0.35));

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const built = BUILD[kind](); const { group, tick } = built; scene.add(group);
  tick(built.still ?? 3.2);

  // frame the object's bounding sphere for any container aspect ratio
  const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3());
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const base = new THREE.Vector3();
  let running = false;
  const fit = () => {
    const w = el.clientWidth, h = el.clientHeight || w; if (!w) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const v = THREE.MathUtils.degToRad(camera.fov) / 2, hz = Math.atan(Math.tan(v) * camera.aspect);
    const wide = Math.max(size.x, size.z) * 0.92;                 // object turns, so allow for its depth
    const d = Math.max((size.y / 2) / Math.tan(v), (wide / 2) / Math.tan(hz)) * 1.06 + Math.max(size.x, size.z) * 0.22;
    base.set(sphere.center.x, sphere.center.y + d * 0.16, sphere.center.z + d);
    camera.position.copy(base); camera.lookAt(sphere.center); camera.updateProjectionMatrix();
    if (!running) renderer.render(scene, camera);
  };

  let tx = 0, ty = 0, cx = 0, cy = 0;
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; });
  el.addEventListener('pointerleave', () => { tx = ty = 0; });

  let raf = 0, t = 0, prev = 0;
  const frame = now => {
    const dt = Math.min(0.05, prev ? (now - prev) / 1000 : 0); prev = now; t += dt;
    tick(t);
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    camera.position.set(base.x + cx * sphere.radius * 0.5, base.y - cy * sphere.radius * 0.3, base.z);
    camera.lookAt(sphere.center);
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  };
  new ResizeObserver(fit).observe(el); fit();
  if (reduce) return;
  new IntersectionObserver(([e]) => {
    running = e.isIntersecting; cancelAnimationFrame(raf);
    if (running) { prev = 0; raf = requestAnimationFrame(frame); }
  }, { rootMargin: '120px' }).observe(el);
}

const start = () => document.querySelectorAll('.scene3d').forEach(mount);
(document.fonts ? document.fonts.load('400 64px "Instrument Serif"').catch(() => {}).then(start) : start());
