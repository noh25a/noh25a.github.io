// Stylized 3D avatar (procedural, original): brunette short bob, glasses, big brown eyes, long lashes.
// Sits bottom-left, eyes and head follow the cursor, says a short line for each section, can be hidden.
import * as THREE from '../vendor/three/three.module.js';

const C = {
  skin: 0xefc4a2, skinDark: 0xe0a989, hair: 0x24130b, iris: 0x5a2e14, lash: 0x1e1210,
  frame: 0x5b2a5e, sweater: 0xb79cf0, sweater2: 0x9d7fe0, gold: 0xd9b45a, lip: 0xc2566e, blush: 0xff8fb0,
};

export function createAvatar({ canvas, reducedMotion = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.1, 7.4);
  camera.lookAt(0, -0.45, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a3e8, 1.7));
  const key = new THREE.DirectionalLight(0xfff1f6, 2.2); key.position.set(-3, 4, 6); scene.add(key);
  const rimL = new THREE.DirectionalLight(0x86e6ff, 1.1); rimL.position.set(4, 2, -3); scene.add(rimL);

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
  const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
  const mesh = (geo, m, pos = [0, 0, 0], scale) => {
    const x = new THREE.Mesh(geo, m); x.position.set(...pos); if (scale) x.scale.set(...scale); return x;
  };

  const root = new THREE.Group(); scene.add(root);
  const head = new THREE.Group(); root.add(head);

  /* Body */
  const body = new THREE.Group(); root.add(body);
  body.add(mesh(new THREE.CapsuleGeometry(0.62, 0.5, 8, 24), std(C.sweater), [0, -2.05, 0], [1.35, 1, 0.9]));
  const collar = mesh(new THREE.TorusGeometry(0.34, 0.07, 10, 32), std(C.sweater2), [0, -1.38, 0.02], [1.15, 1, 0.75]);
  collar.rotation.x = Math.PI / 2; body.add(collar);
  body.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 20), std(C.skin), [0, -1.12, 0]));
  const necklace = mesh(new THREE.TorusGeometry(0.27, 0.015, 8, 40, Math.PI), std(C.gold, { metalness: 0.7, roughness: 0.3 }), [0, -1.22, 0.06], [1, 1.25, 1]);
  necklace.rotation.set(0.35, 0, Math.PI); body.add(necklace);

  /* Head */
  head.add(mesh(new THREE.SphereGeometry(1, 48, 32), std(C.skin), [0, 0, 0], [0.95, 1, 0.92]));
  [-1, 1].forEach((s) => head.add(mesh(new THREE.SphereGeometry(0.17, 16, 12), std(C.skin), [s * 0.92, -0.08, 0], [0.55, 1, 0.8])));

  // Hair: short bob (back and sides to the jaw) + side-swept fringe
  const hairM = std(C.hair, { roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide });
  head.add(mesh(new THREE.SphereGeometry(1.08, 48, 32, Math.PI - 0.55, Math.PI + 1.1, 0, Math.PI * 0.7), hairM, [0, 0.03, -0.02], [1, 1, 0.98]));
  const cap = mesh(new THREE.SphereGeometry(1.1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.3), hairM, [0, 0.02, 0]);
  head.add(cap);
  const fringe = mesh(new THREE.SphereGeometry(1.09, 40, 20, Math.PI / 2 - 1.05, 2.1, 0, Math.PI * 0.37), hairM, [0, 0.02, 0.02]);
  fringe.rotation.z = -0.12; head.add(fringe);
  // tips of the bob, curling slightly in
  [-1, 1].forEach((s) => {
    const tip = mesh(new THREE.SphereGeometry(0.32, 20, 14), hairM, [s * 0.86, -0.62, -0.1], [0.7, 0.9, 1.2]);
    head.add(tip);
  });

  // Eyes
  const eyes = [], irises = [];
  [-1, 1].forEach((s) => {
    const eye = new THREE.Group(); eye.position.set(s * 0.35, -0.04, 0.8); head.add(eye);
    eye.add(mesh(new THREE.SphereGeometry(0.25, 32, 20), std(0xffffff, { roughness: 0.3 }), [0, 0, 0], [1, 1.12, 0.45]));
    const iris = new THREE.Group(); iris.position.z = 0.115; eye.add(iris);
    iris.add(mesh(new THREE.CircleGeometry(0.155, 32), basic(C.iris)));
    iris.add(mesh(new THREE.RingGeometry(0.13, 0.155, 32), basic(0x2e140a), [0, 0, 0.001]));
    iris.add(mesh(new THREE.CircleGeometry(0.075, 24), basic(0x0b0503), [0, 0, 0.002]));
    iris.add(mesh(new THREE.CircleGeometry(0.045, 16), basic(0xffffff), [0.055, 0.065, 0.003]));
    iris.add(mesh(new THREE.CircleGeometry(0.02, 12), basic(0xffffff), [-0.05, -0.05, 0.003]));
    // upper lash line + long lashes flicking outward
    const lashM = basic(C.lash);
    const line = mesh(new THREE.TorusGeometry(0.255, 0.024, 6, 28, Math.PI * 0.95), lashM, [0, 0.005, 0.06]);
    line.rotation.z = Math.PI * 0.025; line.scale.set(1, 1.1, 0.5); eye.add(line);
    [0.15, 0.4, 0.62].forEach((a, k) => {
      const ang = s > 0 ? a : Math.PI - a;
      const l = mesh(new THREE.BoxGeometry(0.15 + k * 0.03, 0.026, 0.02), lashM,
        [Math.cos(ang) * 0.27, Math.sin(ang) * 0.29 + 0.02, 0.07]);
      l.rotation.z = ang + (s > 0 ? 0.35 : -0.35); eye.add(l);
    });
    eyes.push(eye); irises.push(iris);
  });

  // Brows, nose, mouth, blush
  [-1, 1].forEach((s) => {
    const b = mesh(new THREE.CapsuleGeometry(0.026, 0.24, 4, 8), basic(C.hair), [s * 0.36, 0.33, 0.88]);
    b.rotation.z = Math.PI / 2 + s * 0.12; head.add(b);
    const blush = mesh(new THREE.CircleGeometry(0.12, 24), basic(C.blush, { transparent: true, opacity: 0.35, depthWrite: false }), [s * 0.56, -0.32, 0.79]);
    blush.rotation.y = s * 0.55; head.add(blush);
  });
  head.add(mesh(new THREE.SphereGeometry(0.07, 16, 12), std(C.skinDark), [0, -0.22, 0.9], [1, 0.9, 0.9]));
  const mouth = mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 20, Math.PI), std(C.lip), [0, -0.44, 0.85]);
  mouth.rotation.z = Math.PI; head.add(mouth);

  // Glasses (thin plum frames)
  const frameM = std(C.frame, { roughness: 0.35, metalness: 0.3 });
  const glasses = new THREE.Group(); head.add(glasses);
  [-1, 1].forEach((s) => {
    glasses.add(mesh(new THREE.TorusGeometry(0.31, 0.024, 8, 44), frameM, [s * 0.36, -0.03, 0.99], [1, 0.88, 1]));
    glasses.add(mesh(new THREE.CircleGeometry(0.3, 32), basic(0xcfe9ff, { transparent: true, opacity: 0.12, depthWrite: false }), [s * 0.36, -0.03, 0.985], [1, 0.88, 1]));
    const temple = mesh(new THREE.BoxGeometry(0.03, 0.03, 0.95), frameM, [s * 0.74, 0.0, 0.52]);
    temple.rotation.y = s * 0.2; glasses.add(temple);
  });
  const bridge = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), frameM, [0, 0.02, 1.0]);
  bridge.rotation.z = Math.PI / 2; glasses.add(bridge);

  /* Interaction */
  const target = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  let hasPointer = false;
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.35;
    target.x = THREE.MathUtils.clamp((e.clientX - cx) / (innerWidth * 0.45), -1, 1);
    target.y = THREE.MathUtils.clamp((e.clientY - cy) / (innerHeight * 0.6), -1, 1);
    hasPointer = true;
  };
  addEventListener('pointermove', onMove, { passive: true });

  let reactT = 10, blinkT = 2 + Math.random() * 3, t = 0, last = performance.now(), raf = 0, running = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
    if (!hasPointer && !reducedMotion) { target.x = Math.sin(t * 0.4) * 0.5; target.y = Math.sin(t * 0.27) * 0.25; }
    const k = 1 - Math.exp(-dt * 6);
    look.x += (target.x - look.x) * k; look.y += (target.y - look.y) * k;

    head.rotation.y = look.x * 0.45; head.rotation.x = look.y * 0.25;
    irises.forEach((ir) => { ir.position.x = look.x * 0.07; ir.position.y = -look.y * 0.06; });

    // blink
    blinkT -= dt;
    let lid = 1;
    if (blinkT < 0) { lid = Math.abs(Math.cos(Math.min(1, -blinkT / 0.16) * Math.PI)); if (blinkT < -0.16) blinkT = 2.5 + Math.random() * 3.5; }
    eyes.forEach((e) => { e.scale.y = Math.max(0.08, lid); });

    // section reaction: hop, tilt, talking mouth
    reactT += dt;
    const r = Math.max(0, 1 - reactT / 1.2);
    root.position.y = (reducedMotion ? 0 : Math.sin(t * 1.6) * 0.05) + (reducedMotion ? 0 : Math.sin(Math.min(1, reactT / 0.5) * Math.PI) * 0.18 * (reactT < 0.5));
    head.rotation.z = Math.sin(reactT * 6) * 0.08 * r;
    mouth.scale.y = 1 + Math.abs(Math.sin(reactT * 14)) * 1.4 * r;

    renderer.render(scene, camera);
  }
  const start = () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize(); start();

  return {
    react() { reactT = 0; },
    start, stop,
    destroy() {
      stop(); ro.disconnect();
      removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      renderer.dispose();
    },
  };
}
