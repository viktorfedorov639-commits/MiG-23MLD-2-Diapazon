import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildAircraft, disposeAircraft } from "./livery.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const ORDER = ["-20", "16", "72"];
const host = document.getElementById("viewer");
const msg = document.getElementById("viewerMsg");
const seg = document.getElementById("viewSeg");
let started = false, renderer, scene, camera, controls, plane, current = null;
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
  scene.environmentIntensity = 0.45; // для three новее 0.163; в 0.160 действует envMapIntensity материала
  scene.add(new THREE.HemisphereLight(0xdfe6ea, 0x2a2d30, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(-6000, 9000, 7000); scene.add(key);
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
    if (plane) { scene.remove(plane); disposeAircraft(plane); plane = null; }
    plane = buildAircraft(g, k, g.userData.c, 0.45);
    scene.add(plane); current = k; msg.style.display = "none";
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
