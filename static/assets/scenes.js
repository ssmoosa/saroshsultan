// Animated 3D objects, one per discipline. Three.js r170 (MIT), vendored.
// Each <div class="scene3d" data-scene="lit|tax|fin|ai"> gets its own small canvas.
// Renders only while on screen; a single still frame under prefers-reduced-motion.
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BRASS = 0xc9a45c, BRASS_2 = 0xe2c27f, INK = 0x16161a, BONE = 0xece7df;

const brass = (r = 0.28) => new THREE.MeshStandardMaterial({ color: BRASS, metalness: 1, roughness: r });
const ink = (r = 0.45) => new THREE.MeshStandardMaterial({ color: INK, metalness: 0.6, roughness: r });
const bone = (r = 0.6) => new THREE.MeshStandardMaterial({ color: BONE, metalness: 0, roughness: r });

// ---------- scene builders: return { group, tick(t) } ----------
const BUILD = {
  // Scales of justice: beam rocks gently, pans counter-swing.
  lit() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.18, 64), ink());
    base.position.y = -1.6; g.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 16, 96), brass(0.2));
    ring.rotation.x = Math.PI / 2; ring.position.y = -1.5; g.add(ring);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 2.9, 32), brass());
    pillar.position.y = -0.1; g.add(pillar);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 32), brass(0.15));
    knob.position.y = 1.45; g.add(knob);
    const beam = new THREE.Group(); beam.position.y = 1.25; g.add(beam);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3, 24), brass());
    bar.rotation.z = Math.PI / 2; beam.add(bar);
    const pans = [];
    for (const s of [-1, 1]) {
      const hang = new THREE.Group(); hang.position.x = s * 1.45; beam.add(hang);
      for (const a of [0, 2.09, 4.19]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.25, 6), brass(0.3));
        c.position.set(Math.cos(a) * 0.28, -0.62, Math.sin(a) * 0.28);
        c.rotation.z = -Math.cos(a) * 0.22; c.rotation.x = Math.sin(a) * 0.22; hang.add(c);
      }
      const pan = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 24, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), brass(0.2));
      pan.material.side = THREE.DoubleSide; pan.position.y = -0.85; hang.add(pan);
      pans.push(hang);
    }
    return { group: g, tick: t => {
      const a = Math.sin(t * 0.9) * 0.12;
      beam.rotation.z = a; pans.forEach(p => (p.rotation.z = -a));
      g.rotation.y = Math.sin(t * 0.25) * 0.5;
    } };
  },

  // Tax & corporate: a fanned stack of document sheets turning around a brass seal.
  tax() {
    const g = new THREE.Group();
    const sheets = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.025, 2.2), i % 3 === 0 ? bone(0.5) : ink(0.5));
      m.position.y = -0.9 + i * 0.07; g.add(m); sheets.push(m);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.006, 2.22), brass(0.25));
      edge.position.y = 0.016; m.add(edge);
    }
    const seal = new THREE.Group(); seal.position.y = 0.55; g.add(seal);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 64), brass(0.2));
    disc.rotation.x = Math.PI / 2; seal.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 16, 96), brass(0.12)); seal.add(rim);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 12, 72), new THREE.MeshStandardMaterial({ color: BRASS_2, metalness: 1, roughness: 0.1 }));
    inner.position.z = 0.09; seal.add(inner);
    return { group: g, tick: t => {
      sheets.forEach((s, i) => { s.rotation.y = Math.sin(t * 0.6 + i * 0.35) * 0.35 * (i / 8); s.position.y = -0.9 + i * (0.07 + (Math.sin(t * 0.8) + 1) * 0.02); });
      seal.rotation.y = t * 0.8; seal.position.y = 0.75 + Math.sin(t * 1.2) * 0.1;
      g.rotation.y = t * 0.15;
    } };
  },

  // Global finance: brass coin stacks that rise and settle like a growth chart.
  fin() {
    const g = new THREE.Group();
    const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 48);
    const mat = brass(0.22), matDark = new THREE.MeshStandardMaterial({ color: 0x9c7c3e, metalness: 1, roughness: 0.3 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.4), new THREE.MeshStandardMaterial({ color: 0x0e0e10, metalness: 0.2, roughness: 0.7 })); plate.position.y = -1.3; g.add(plate);
    const stacks = [];
    const heights = [5, 8, 11, 15, 20];
    heights.forEach((h, i) => {
      const st = new THREE.Group(); st.position.set(-1.3 + i * 0.65, -1.22, 0); g.add(st);
      const coins = [];
      for (let k = 0; k < h; k++) {
        const c = new THREE.Mesh(coinGeo, k % 2 ? mat : matDark);
        c.position.set((Math.random() - 0.5) * 0.03, 0.04 + k * 0.085, (Math.random() - 0.5) * 0.03);
        st.add(c); coins.push(c);
      }
      stacks.push(coins);
    });
    return { group: g, tick: t => {
      const cycle = (t * 0.35) % 1;                         // 0..1 build-up loop
      stacks.forEach((coins, i) => coins.forEach((c, k) => {
        const p = Math.min(1, Math.max(0, cycle * 1.6 - (i * 0.12 + k / coins.length * 0.45)));
        const e = 1 - Math.pow(1 - p, 3);
        c.visible = p > 0; c.position.y = 0.04 + k * 0.085 + (1 - e) * 1.2;
      }));
      g.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.35;
    } };
  },

  // AI & systems: a faceted core inside a rotating lattice, with orbiting nodes.
  ai() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), brass(0.18));
    core.material.flatShading = true; g.add(core);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1), new THREE.MeshStandardMaterial({ color: BRASS_2, metalness: 1, roughness: 0.3, wireframe: true, transparent: true, opacity: 0.55 }));
    g.add(shell);
    const orbits = [];
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Group(); o.rotation.set(i * 1.1, i * 0.7, i * 0.4); g.add(o);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.008, 8, 128), brass(0.3)); o.add(ring);
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 24), new THREE.MeshStandardMaterial({ color: BONE, emissive: BRASS, emissiveIntensity: 0.6, roughness: 0.3 }));
      node.position.x = 1.75; o.add(node); orbits.push(o);
    }
    return { group: g, tick: t => {
      core.rotation.set(t * 0.4, t * 0.6, 0);
      shell.rotation.set(-t * 0.15, t * 0.2, 0);
      orbits.forEach((o, i) => (o.rotation.z = i * 0.4 + t * (0.4 + i * 0.15)));
      const s = 1 + Math.sin(t * 1.6) * 0.04; core.scale.set(s, s, s);
    } };
  },
};

// ---------- runtime ----------
function mount(el) {
  const kind = el.dataset.scene; if (!BUILD[kind]) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch { el.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xfff1d6, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc9a45c, 1.4); rim.position.set(-4, 2, -3); scene.add(rim);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.6, 8.2); camera.lookAt(0, 0, 0);
  const { group, tick } = BUILD[kind](); scene.add(group);

  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight || w;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = w / h < 0.9 ? 9.6 : 7.6; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(el); resize();

  // pointer parallax
  let px = 0, py = 0;
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - 0.5; py = (e.clientY - r.top) / r.height - 0.5; });
  el.addEventListener('pointerleave', () => { px = py = 0; });

  let visible = false, raf = 0, t = 2, last = 0;
  const frame = now => {
    t += Math.min(0.05, (now - (last || now)) / 1000); last = now;
    tick(t);
    group.rotation.x += ((py * 0.35) - group.rotation.x) * 0.05;
    camera.position.x += ((px * 1.2) - camera.position.x) * 0.05; camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  };
  if (reduce) { tick(4); renderer.render(scene, camera); return; }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting; cancelAnimationFrame(raf);
    if (visible) { last = 0; raf = requestAnimationFrame(frame); }
  }, { rootMargin: '100px' }).observe(el);
}

document.querySelectorAll('.scene3d').forEach(mount);
