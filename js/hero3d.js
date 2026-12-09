// Medan kiub 3D interaktif untuk bahagian hero
import * as THREE from "./three.module.min.js";

const hero = document.querySelector(".hero");
const canvas = document.getElementById("hero3d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSmall = window.innerWidth < 760;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  // Tiada WebGL: sorok kanvas, laman masih berfungsi seperti biasa
  console.warn("WebGL tidak tersedia, kesan 3D dimatikan", e);
  canvas.remove();
}

if (renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const bg = new THREE.Color("#f4f4f4");
  scene.fog = new THREE.Fog(bg, 11, 31);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  const camBase = new THREE.Vector3(0, 7.5, 15);
  const lookAt = new THREE.Vector3(0, 0, -5);
  camera.position.copy(camBase);

  // Pencahayaan lembut + satu lampu arah untuk bayang pada sisi kiub
  scene.add(new THREE.HemisphereLight("#ffffff", "#b4c4cc", 1.9));
  const sun = new THREE.DirectionalLight("#ffffff", 1.4);
  sun.position.set(6, 12, 8);
  scene.add(sun);

  // Grid kiub menggunakan InstancedMesh (satu draw call)
  const COLS = isSmall ? 35 : 73; // ganjil: satu lajur tepat di tengah
  const ROWS = isSmall ? 30 : 40;
  const GAP = 1;
  const geo = new THREE.BoxGeometry(0.88, 0.88, 0.88);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 });
  const mesh = new THREE.InstancedMesh(geo, mat, COLS * ROWS);
  scene.add(mesh);

  // Lantai rata di bawah kiub supaya celah antara kiub tidak tembus
  const base = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: "#b9c7cf", roughness: 1 })
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.5;
  scene.add(base);

  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      cells.push({
        x: (c - (COLS - 1) / 2) * GAP,
        z: -r * GAP + 7,
        seed: Math.random() * Math.PI * 2,
        y: 0,
      });
    }
  }

  const cLow = new THREE.Color("#dbe3e7");
  const cMid = new THREE.Color("#4f9aa4");
  const cTop = new THREE.Color("#2c3e54");
  const tmpC = new THREE.Color();
  const dummy = new THREE.Object3D();

  // Penuding: unjuran tetikus ke atas lantai (satah y = 0)
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(0, 0);
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3(999, 0, 999);
  const target = new THREE.Vector3(999, 0, 999);
  let pointerActive = false;

  const ripples = []; // { x, z, t0 }
  const clock = new THREE.Clock();
  let last = 0;

  function setPointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    pointerActive = !!raycaster.ray.intersectPlane(floor, target);
  }

  window.addEventListener("pointermove", (e) => setPointer(e.clientX, e.clientY), { passive: true });
  hero.addEventListener("pointerleave", () => (pointerActive = false));

  // Klik pada lantai (bukan pada butang/pautan) mencetuskan riak
  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    setPointer(e.clientX, e.clientY);
    if (pointerActive) {
      ripples.push({ x: target.x, z: target.z, t0: clock.getElapsedTime() });
      if (ripples.length > 6) ripples.shift();
      hero.classList.add("hero--played");
    }
  });

  function resize() {
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  // Hanya render bila hero kelihatan (jimat bateri)
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);

  function frame() {
    const t = clock.getElapsedTime();
    const dt = Math.min(t - last, 0.1);
    last = t;
    // Faktor pelicinan bebas kadar bingkai (sama licin pada 30 atau 144 fps)
    const ease = (k) => 1 - Math.pow(1 - k, dt * 60);

    // Bonjolan ikut kursor; lompat terus jika terlalu jauh (sentuhan pertama)
    if (pointerActive) {
      if (hit.distanceTo(target) > 25) hit.copy(target);
      else hit.lerp(target, ease(0.14));
    } else {
      hit.z += (60 - hit.z) * ease(0.02);
    }

    // Paralaks kamera + condong sedikit ketika skrol
    const scrollK = Math.min(window.scrollY / window.innerHeight, 1);
    camera.position.x += (ndc.x * 1.6 - camera.position.x) * ease(0.04);
    camera.position.y += (camBase.y + ndc.y * 0.8 + scrollK * 4 - camera.position.y) * ease(0.04);
    camera.lookAt(lookAt);

    for (let i = 0; i < cells.length; i++) {
      const p = cells[i];
      // Ombak latar perlahan
      let y = Math.sin(p.x * 0.32 + t * 0.9) * Math.cos(p.z * 0.28 + t * 0.7) * 0.35;
      y += Math.sin(t * 1.3 + p.seed) * 0.06;

      // Bonjolan di bawah kursor
      const dx = p.x - hit.x;
      const dz = p.z - hit.z;
      const d2 = dx * dx + dz * dz;
      y += 2.0 * Math.exp(-d2 / 6);

      // Gelombang riak dari klik
      for (const rp of ripples) {
        const age = t - rp.t0;
        const dist = Math.hypot(p.x - rp.x, p.z - rp.z);
        const front = age * 11;
        y += 1.8 * Math.exp(-((dist - front) ** 2) / 2.2) * Math.exp(-age * 0.7);
      }

      p.y += (y - p.y) * ease(0.25);
      dummy.position.set(p.x, p.y, p.z);
      const s = 1 + Math.max(p.y, 0) * 0.08;
      dummy.scale.set(s, s, s);
      dummy.rotation.y = Math.max(p.y - 0.4, 0) * 0.35;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Warna ikut ketinggian: kelabu → teal → biru gelap
      const k = THREE.MathUtils.clamp((p.y + 0.2) / 2.4, 0, 1);
      if (k < 0.5) tmpC.copy(cLow).lerp(cMid, k * 2);
      else tmpC.copy(cMid).lerp(cTop, (k - 0.5) * 2);
      mesh.setColorAt(i, tmpC);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;

    // Buang riak yang sudah pudar
    while (ripples.length && t - ripples[0].t0 > 6) ripples.shift();

    renderer.render(scene, camera);
  }

  if (reduceMotion) {
    frame(); // satu bingkai statik sahaja
  } else {
    renderer.setAnimationLoop(() => { if (visible) frame(); });
  }
  hero.classList.add("hero--3d");
}
