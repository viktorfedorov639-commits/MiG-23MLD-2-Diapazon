import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const ORDER = ["-20", "16", "72"];
const host = document.getElementById("viewer");
const msg = document.getElementById("viewerMsg");
const seg = document.getElementById("viewSeg");
let started = false, renderer, scene, camera, controls, mesh, current = null, marks = null;
const cache = {};

ORDER.forEach(k => {
  const b = document.createElement("button");
  b.type = "button"; b.setAttribute("role", "radio"); b.dataset.k = k; b.textContent = "Крыло " + DATA.wings[k].name;
  b.onclick = () => show(k);
  seg.appendChild(b);
});

function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xdfe6ea, 0x2a2d30, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-6000, 9000, 7000); scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfd8e0, 0.8); fill.position.set(8000, 2000, -6000); scene.add(fill);
  camera = new THREE.PerspectiveCamera(30, 1, 100, 200000);
  camera.position.set(-12500, 6500, 14500);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 1.2;
  controls.addEventListener("start", () => { controls.autoRotate = false; });
  new ResizeObserver(resize).observe(host); resize();
  (function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
}
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
// Опознавательные знаки и бортовой номер: координаты в системе исходной модели, мм.
// Нос в сторону −X, вверх +Y, размах по Z. Центр крыльевой звезды зависит от стреловидности.
const WING_STAR = { "-20": { x: -650, z: 3863 }, "16": { x: 750, z: 3850 }, "72": { x: 1600, z: 2145 } };
const NOSE = { x: -6200, y: -450 }, FIN = { x: 5200, y: 1350 };

function starTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d"), cx = 256, cy = 262;
  const star = r => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.382 : r;
      g[i ? "lineTo" : "moveTo"](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    g.closePath(); g.fill();
  };
  g.fillStyle = "#12326e"; star(250);
  g.fillStyle = "#ffffff"; star(214);
  g.fillStyle = "#d62820"; star(176);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function numberTexture(text) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 384;
  const g = c.getContext("2d");
  g.font = "900 330px Arial Black, Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = 34; g.strokeStyle = "#ffffff"; g.strokeText(text, 512, 200);
  g.fillStyle = "#d62820"; g.fillText(text, 512, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rc = new THREE.Raycaster();
function decal(target, center, dir, up, w, h, tex) {
  rc.set(center.clone().addScaledVector(dir, -4000), dir);
  const hit = rc.intersectObject(target)[0];
  if (!hit) return null;
  const n = hit.face.normal.clone().transformDirection(target.matrixWorld);
  const m = new THREE.Matrix4().lookAt(n, new THREE.Vector3(), up);
  const e = new THREE.Euler().setFromRotationMatrix(m);
  const geo = new DecalGeometry(target, hit.point, e, new THREE.Vector3(w, h, 700));
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    metalness: 0.05, roughness: 0.55, flatShading: true
  });
  return new THREE.Mesh(geo, mat);
}
function addMarks(k, c) {
  const grp = new THREE.Group(), p = (x, y, z) => new THREE.Vector3(x - c.x, y - c.y, z - c.z);
  const star = starTexture(), num = numberTexture("100"), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(-1, 0, 0);
  const push = m => { if (m) grp.add(m); };
  for (const s of [1, -1]) {
    push(decal(mesh, p(NOSE.x, NOSE.y, 0), new THREE.Vector3(0, 0, -s), Y, 2800, 1050, num));
    push(decal(mesh, p(FIN.x, FIN.y, 0), new THREE.Vector3(0, 0, -s), Y, 900, 900, star));
    const w = WING_STAR[k];
    push(decal(mesh, p(w.x, 0, s * w.z), new THREE.Vector3(0, -1, 0), X, 1200, 1200, star));
    push(decal(mesh, p(w.x, 0, s * w.z), new THREE.Vector3(0, 1, 0), X, 1200, 1200, star));
  }
  return grp;
}
async function geometry(k) {
  if (!cache[k]) {
    const d = await (await fetch(DATA.wings[k].img.stl)).json();
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(d.v.length);
    for (let i = 0; i < p.length; i++) p[i] = d.v[i] * d.s;
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setIndex(d.i);
    cache[k] = g;
  }
  return cache[k];
}
async function show(k) {
  Array.from(seg.children).forEach(b => b.setAttribute("aria-checked", b.dataset.k === k ? "true" : "false"));
  msg.style.display = "flex"; msg.textContent = "Модель загружается…";
  try {
    const g = await geometry(k);
    if (!g.userData.done) {
      g.computeVertexNormals(); g.computeBoundingBox();
      const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z); g.userData.c = c; g.userData.done = true;
    }
    if (mesh) scene.remove(mesh);
    if (marks) { marks.traverse(o => o.geometry && o.geometry.dispose()); scene.remove(marks); marks = null; }
    mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xaab2b9, metalness: 1, roughness: 0.34, envMapIntensity: 0.8, flatShading: true }));
    mesh.updateMatrixWorld();
    scene.add(mesh);
    try { marks = addMarks(k, g.userData.c); scene.add(marks); } catch (e) { console.warn(e); } current = k; msg.style.display = "none";
  } catch (e) {
    msg.innerHTML = "Не удалось загрузить 3D. Рендеры самолёта смотрите в разделе «Три положения крыла».";
  }
}
function start() {
  if (started) return; started = true;
  try { init(); } catch (e) { msg.textContent = "Браузер не поддерживает 3D. Рендеры самолёта смотрите в разделе «Три положения крыла»."; return; }
  show("16");
}
if ("IntersectionObserver" in window) {
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); start(); } }, { rootMargin: "200px" }).observe(host);
} else start();
