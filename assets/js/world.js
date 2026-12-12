// 3D space world behind the page: stars, planets and one floating island per section.
// The camera flies from island to island as the visitor scrolls. All shapes are procedural (no external assets).
import * as THREE from '../vendor/three/three.module.js';

const PALETTES = {
  dark: {
    fog: 0x0b0820, hemiSky: 0xbba6ff, hemiGround: 0x2a1552, sun: 0xffd9f0, rim: 0x86e6ff,
    star: 0xffffff, starOpacity: 0.95, top: 0xf3a6d6, top2: 0xc9a2ff, rock: 0x4a3a8c, rock2: 0x2e2366,
    glow: 0x86e6ff, glow2: 0xff8fcf, wood: 0xffe3f3, planetA: ['#ffe3f3', '#ff8fcf', '#c9a2ff', '#5a3fc0'],
    planetB: ['#c9f3ff', '#86e6ff', '#6a7cff', '#2c2a8c'], planetC: ['#fff1c9', '#ffc38f', '#ff8fa8', '#8c3f7a'],
  },
  light: {
    fog: 0xf3ecff, hemiSky: 0xffffff, hemiGround: 0xe2d2ff, sun: 0xfff2fa, rim: 0x9ad8ff,
    star: 0x8b6fd6, starOpacity: 0.55, top: 0xffc4e3, top2: 0xd9c2ff, rock: 0xb9a8ec, rock2: 0x9a86dc,
    glow: 0x3fb4e8, glow2: 0xe0559c, wood: 0xffffff, planetA: ['#fff4fa', '#ffb3dc', '#c7a8ff', '#8a6ee0'],
    planetB: ['#f2fcff', '#a8e6ff', '#9aa8ff', '#6f78d6'], planetC: ['#fffaf0', '#ffd8b0', '#ffb0c4', '#c47aa8'],
  },
};

const SECTION_IDS = ['home', 'education', 'experience', 'projects', 'skills', 'certifications', 'cv'];
const STEP_Z = 46;

export function createWorld({ theme = 'dark', low = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'world';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !low, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1 : 1.5));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
  let pal = PALETTES[theme] ?? PALETTES.dark;
  scene.fog = new THREE.Fog(pal.fog, 40, 170);

  // Materials that change with the theme: [material, paletteKey, property]
  const themed = [];
  const mat = (key, opts = {}, prop = 'color') => {
    const m = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.85, metalness: 0.05, ...opts });
    m[prop].set(pal[key]);
    themed.push([m, key, prop]);
    return m;
  };
  const glowMat = (key) => {
    const m = mat(key, { roughness: 0.3, emissiveIntensity: 1.4 });
    m.emissive.set(pal[key]); themed.push([m, key, 'emissive']);
    return m;
  };

  /* ---------- Lights ---------- */
  const hemi = new THREE.HemisphereLight(pal.hemiSky, pal.hemiGround, 1.6);
  const sun = new THREE.DirectionalLight(pal.sun, 2.4);
  sun.position.set(12, 20, 14);
  const rim = new THREE.DirectionalLight(pal.rim, 1.2);
  rim.position.set(-14, 6, -20);
  scene.add(hemi, sun, rim);

  /* ---------- Stars ---------- */
  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })();
  const pathLen = STEP_Z * (SECTION_IDS.length - 1);
  function starLayer(count, size, spread) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.7;
      pos[i * 3 + 2] = 30 - Math.random() * (pathLen + 140);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size, map: dot, transparent: true, depthWrite: false, opacity: pal.starOpacity, fog: false, sizeAttenuation: true });
    m.color.set(pal.star);
    return new THREE.Points(g, m);
  }
  const stars = [starLayer(low ? 900 : 2200, 0.45, 220), starLayer(low ? 150 : 380, 0.9, 200)];
  stars.forEach((s) => scene.add(s));

  /* ---------- Planets ---------- */
  function bandTexture(colors) {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    colors.forEach((col, i) => gr.addColorStop(i / (colors.length - 1), col));
    g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
    g.globalAlpha = 0.18;
    for (let y = 0; y < 256; y += 9 + Math.random() * 14) { g.fillStyle = Math.random() > 0.5 ? '#fff' : '#000'; g.fillRect(0, y, 16, 2 + Math.random() * 5); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }
  const planetMats = [];
  function planet(key, radius, ring) {
    const m = new THREE.MeshStandardMaterial({ map: bandTexture(pal[key]), roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0.06 });
    planetMats.push([m, key]);
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(radius, low ? 32 : 64, low ? 24 : 48), m);
    body.rotation.z = 0.35;
    group.add(body);
    if (ring) {
      const rg = new THREE.RingGeometry(radius * 1.35, radius * 2.05, 96);
      const rm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
      rm.color.set(pal.glow); themed.push([rm, 'glow', 'color']);
      const r = new THREE.Mesh(rg, rm);
      r.rotation.x = Math.PI / 2 - 0.42; r.rotation.y = -0.32;
      group.add(r);
    }
    group.userData.body = body;
    return group;
  }
  const hero = planet('planetA', 1, true);
  scene.add(hero);
  const moons = [0, 1].map((i) => {
    const mo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + i * 0.06, 1), mat(i ? 'top2' : 'glow2'));
    hero.add(mo); return mo;
  });
  const farPlanets = [
    [planet('planetB', 7, false), new THREE.Vector3(-46, 14, -70)],
    [planet('planetC', 5, true), new THREE.Vector3(52, -12, -170)],
    [planet('planetB', 9, true), new THREE.Vector3(-60, 18, -250)],
    [planet('planetA', 6, false), new THREE.Vector3(40, 22, -330)],
  ];
  farPlanets.forEach(([p, v]) => { p.position.copy(v); scene.add(p); });

  /* ---------- Floating islands ---------- */
  const jitter = (geo, amt) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 0.3) { p.setX(i, p.getX(i) * (1 + (Math.random() - 0.5) * amt)); p.setZ(i, p.getZ(i) * (1 + (Math.random() - 0.5) * amt)); }
    }
    geo.computeVertexNormals(); return geo;
  };
  const spin = []; // objects with their own animation

  function baseIsland(scale = 1) {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(4, 3.6, 0.9, 10), mat('top'));
    const rock = new THREE.Mesh(jitter(new THREE.ConeGeometry(3.6, 6, 10, 3), 0.35), mat('rock'));
    rock.rotation.x = Math.PI; rock.position.y = -3.4;
    const rock2 = new THREE.Mesh(jitter(new THREE.ConeGeometry(1.4, 2.6, 7, 2), 0.4), mat('rock2'));
    rock2.rotation.x = Math.PI; rock2.position.set(2.6, -1.8, 1.2);
    g.add(top, rock, rock2);
    // little pastel trees
    for (let i = 0; i < 3; i++) {
      const tr = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 6), mat(i % 2 ? 'top2' : 'glow2'));
      const a = Math.random() * Math.PI * 2, r = 2.4 + Math.random() * 0.9;
      tr.position.set(Math.cos(a) * r, 1.1, Math.sin(a) * r);
      g.add(tr);
    }
    // floating pebbles
    for (let i = 0; i < 4; i++) {
      const pb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25 + Math.random() * 0.3, 0), mat('rock2'));
      pb.position.set((Math.random() - 0.5) * 9, -1 - Math.random() * 3, (Math.random() - 0.5) * 6);
      pb.userData.bob = Math.random() * 6; spin.push(pb); g.add(pb);
    }
    g.scale.setScalar(scale);
    return g;
  }

  const decorate = {
    education(g) { // academy tower
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 3.2, 8), mat('wood'));
      body.position.y = 2.05;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.6, 8), mat('top2'));
      roof.position.y = 4.45;
      const flag = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), glowMat('glow2'));
      flag.position.y = 5.6; flag.userData.spinY = 1.2; spin.push(flag);
      g.add(body, roof, flag);
    },
    experience(g) { // small city
      [[-1.4, 2.2], [0.2, 3.4], [1.6, 1.6]].forEach(([x, hgt], i) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, hgt, 1.1), mat(i === 1 ? 'top2' : 'wood'));
        b.position.set(x, 0.45 + hgt / 2, -0.4);
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 1.12), glowMat(i % 2 ? 'glow2' : 'glow'));
        w.position.set(x, 0.45 + hgt * 0.7, -0.4);
        g.add(b, w);
      });
    },
    projects(g) { // data crystals
      [[0, 2.6, 2.2], [-1.6, 1.8, 1.4], [1.5, 1.6, 1.2]].forEach(([x, y, s], i) => {
        const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.7 * s / 2, 0), glowMat(i ? 'glow2' : 'glow'));
        c.scale.y = 1.8; c.position.set(x, y, 0.3 * i);
        c.userData.spinY = 0.6 + i * 0.3; c.userData.bob = i * 2; spin.push(c);
        g.add(c);
      });
    },
    skills(g) { // pillar with orbiting cubes
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.6, 6), mat('wood'));
      p.position.y = 1.75;
      const orbit = new THREE.Group(); orbit.position.y = 2.4; orbit.userData.spinY = 0.7; spin.push(orbit);
      for (let i = 0; i < 6; i++) {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), i % 2 ? glowMat('glow') : mat('top2'));
        const a = (i / 6) * Math.PI * 2;
        cube.position.set(Math.cos(a) * 1.7, Math.sin(a * 2) * 0.3, Math.sin(a) * 1.7);
        orbit.add(cube);
      }
      g.add(p, orbit);
    },
    certifications(g) { // medal ring with a star
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.18, 10, 40), glowMat('glow'));
      ring.position.y = 2.9; ring.userData.spinY = 0.8; spin.push(ring);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), glowMat('glow2'));
      star.position.y = 2.9; star.userData.spinY = -1.4; spin.push(star);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.4, 6), mat('wood'));
      stand.position.y = 1.15;
      g.add(ring, star, stand);
    },
    cv(g) { // beacon
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 3.4, 8), mat('wood'));
      tower.position.y = 2.15;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.35, 8), mat('top2'));
      band.position.y = 2.6;
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), glowMat('glow2'));
      light.position.y = 4.2; light.userData.pulse = true; spin.push(light);
      g.add(tower, band, light);
    },
  };

  const islands = SECTION_IDS.slice(1).map((id, k) => {
    const i = k + 1;
    const g = baseIsland(i % 2 ? 1 : 0.92);
    decorate[id](g);
    g.userData = { i, side: i % 2 ? 1 : -1, phase: i * 1.7, baseScale: g.scale.x };
    g.rotation.y = (i % 2 ? -0.5 : 0.5);
    scene.add(g);
    return g;
  });

  /* ---------- Camera path ---------- */
  const waypoint = (i) => new THREE.Vector3(Math.sin(i * 1.3) * 1.5, 1.2 - i * 0.6, -i * STEP_Z + 18);
  const lookAt = (i) => new THREE.Vector3(Math.sin(i * 1.3) * 1.2, -0.6 - i * 0.6, -i * STEP_Z - 8);
  const camCurve = new THREE.CatmullRomCurve3(SECTION_IDS.map((_, i) => waypoint(i)));
  const lookCurve = new THREE.CatmullRomCurve3(SECTION_IDS.map((_, i) => lookAt(i)));

  let targets = [];
  function measure() {
    const vh = innerHeight;
    targets = SECTION_IDS.map((id) => {
      const el = document.getElementById(id);
      if (!el) return 0;
      const top = el.getBoundingClientRect().top + scrollY;
      return Math.max(0, top + Math.min(el.offsetHeight, vh) / 2 - vh / 2);
    });
    // Hidden sections (e.g. CV before a PDF is added) must not break the order: keep targets non-decreasing,
    // and let the last stop be reachable at the very bottom of the page.
    const maxScroll = document.documentElement.scrollHeight - vh;
    for (let i = 1; i < targets.length; i++) targets[i] = Math.max(targets[i], targets[i - 1] + 1);
    targets[targets.length - 1] = Math.min(targets[targets.length - 1], Math.max(maxScroll, targets[targets.length - 2] + 1));
  }
  function progress() {
    const y = scrollY;
    if (y <= targets[0]) return 0;
    for (let i = 0; i < targets.length - 1; i++) {
      if (y < targets[i + 1]) {
        const f = (y - targets[i]) / Math.max(1, targets[i + 1] - targets[i]);
        return (i + f) / (targets.length - 1);
      }
    }
    return 1;
  }

  function layout() {
    const w = innerWidth, hgt = innerHeight;
    renderer.setSize(w, hgt, false);
    camera.aspect = w / hgt; camera.updateProjectionMatrix();
    measure();
    // Islands to the side of the content; on narrow screens they sit further back.
    const halfW = 22 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const x = THREE.MathUtils.clamp(halfW * 0.78, 4.5, 15);
    islands.forEach((g) => g.position.set(g.userData.side * x, -1.2 - g.userData.i * 0.6, -g.userData.i * STEP_Z - 4));
    placeHeroPlanet();
  }

  // Put the hero planet exactly where the (hidden) CSS planet placeholder is, as seen from the start of the path.
  function placeHeroPlanet() {
    const el = document.querySelector('.hero .planet');
    const cam0 = camera.clone();
    cam0.position.copy(camCurve.getPointAt(0)); cam0.lookAt(lookCurve.getPointAt(0)); cam0.updateMatrixWorld();
    const D = 26;
    let cx = innerWidth * 0.72, cy = innerHeight * 0.45, size = Math.min(innerWidth, innerHeight) * 0.32;
    if (el) {
      const r = el.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + scrollY + r.height / 2; size = r.width;
    }
    const ndc = new THREE.Vector3((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1, 0.5).unproject(cam0);
    const dir = ndc.sub(cam0.position).normalize();
    hero.position.copy(cam0.position).addScaledVector(dir, D);
    const visH = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    hero.scale.setScalar(((size / 2) * visH) / innerHeight * 0.92);
  }

  /* ---------- Theme ---------- */
  function setTheme(name) {
    pal = PALETTES[name] ?? PALETTES.dark;
    scene.fog.color.set(pal.fog);
    hemi.color.set(pal.hemiSky); hemi.groundColor.set(pal.hemiGround);
    sun.color.set(pal.sun); rim.color.set(pal.rim);
    stars.forEach((s) => { s.material.color.set(pal.star); s.material.opacity = pal.starOpacity; });
    themed.forEach(([m, key, prop]) => m[prop].set(pal[key]));
    planetMats.forEach(([m, key]) => { m.map.dispose(); m.map = bandTexture(pal[key]); m.needsUpdate = true; });
  }

  /* ---------- Loop ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e) => { pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener('pointermove', onPointer, { passive: true });

  let raf = 0, last = performance.now(), smooth = progress(), running = false;
  const clock = { t: 0 };
  const frameTimes = [];
  let onSlow = null;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now; clock.t += dt;
    if (frameTimes.length < 150) frameTimes.push(dt);
    else if (frameTimes.length === 150) {
      frameTimes.push(0);
      const avg = frameTimes.slice(30, 150).reduce((a, b) => a + b, 0) / 120;
      if (avg > 1 / 24 && onSlow) onSlow(avg);
    }

    const target = THREE.MathUtils.clamp(progress() || 0, 0, 1);
    smooth += (target - smooth) * (1 - Math.exp(-dt * 5));
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 3));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 3));

    const p = camCurve.getPointAt(smooth), l = lookCurve.getPointAt(smooth);
    camera.position.set(p.x + pointer.x * 0.9, p.y - pointer.y * 0.5, p.z);
    camera.lookAt(l);

    const t = clock.t;
    hero.userData.body.rotation.y = t * 0.12;
    moons.forEach((m, i) => { const a = t * (0.5 + i * 0.3) + i * 2; m.position.set(Math.cos(a) * (2.6 + i * 0.6), Math.sin(a * 0.7) * 0.5, Math.sin(a) * (2.6 + i * 0.6)); });
    farPlanets.forEach(([pl], i) => { pl.userData.body.rotation.y = t * (0.03 + i * 0.01); });
    islands.forEach((g) => {
      g.position.y = -1.2 - g.userData.i * 0.6 + Math.sin(t * 0.6 + g.userData.phase) * 0.35;
      g.rotation.y += dt * 0.04 * g.userData.side;
      // An island emerges as the camera approaches it, so the next one never sits behind the current content.
      const dz = camera.position.z - g.position.z;
      const s = THREE.MathUtils.smoothstep(-dz, -60, -34) * (g.userData.baseScale ?? 1);
      g.scale.setScalar(Math.max(0.0001, s));
      g.visible = s > 0.001;
    });
    spin.forEach((o) => {
      if (o.userData.spinY) o.rotation.y += dt * o.userData.spinY;
      if (o.userData.bob !== undefined) o.position.y += Math.sin(t * 1.4 + o.userData.bob) * dt * 0.25;
      if (o.userData.pulse) o.scale.setScalar(1 + Math.sin(t * 2.2) * 0.12);
    });
    stars[0].rotation.z = t * 0.004; stars[1].rotation.z = -t * 0.003;

    renderer.render(scene, camera);
  }

  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  const onVis = () => (document.hidden ? stop() : start());
  let rt; const onResize = () => { clearTimeout(rt); rt = setTimeout(layout, 120); };
  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVis);
  // Content height changes (filters, language) move the sections: re-measure.
  const ro = new ResizeObserver(() => measure());
  ro.observe(document.body);

  layout();
  smooth = THREE.MathUtils.clamp(progress() || 0, 0, 1);
  start();
  requestAnimationFrame(() => canvas.classList.add('on'));

  return {
    setTheme,
    set onSlow(fn) { onSlow = fn; },
    destroy() {
      stop();
      removeEventListener('pointermove', onPointer);
      removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
      renderer.dispose();
      canvas.remove();
    },
  };
}
