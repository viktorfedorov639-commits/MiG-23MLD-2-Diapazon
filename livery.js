import * as THREE from "three";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";

// Окраска: светло-серый планер, тёмно-серый радиопрозрачный обтекатель, красные звёзды, красный бортовой номер.
// Координаты в системе исходной модели, мм. Нос в сторону −X, вверх +Y, размах по Z.
const BODY = 0xa4a9ad, RADOME = 0x464b51, RED = "#d2262b";
const RADOME_X = -6900;
const NUMBER = { text: "100", x: -5750, y: -450, w: 2400, h: 900 };
const FIN = { x: 5200, y: 1350, d: 900 };
const WING_STAR = { "-20": { x: -650, z: 3863 }, "16": { x: 750, z: 3850 }, "72": { x: 1600, z: 2145 } };
const WING_D = 1200;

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
  g.fillStyle = "#f2f2ee"; star(250);
  g.fillStyle = RED; star(226);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function numberTexture(text) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 384;
  const g = c.getContext("2d");
  g.font = "700 340px Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = 16; g.strokeStyle = "#f2f2ee"; g.strokeText(text, 512, 200);
  g.fillStyle = RED; g.fillText(text, 512, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function part(g, c, pick) {
  const pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count, keep = [];
  for (let i = 0; i < n; i += 3) {
    const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, d = idx ? idx.getX(i + 2) : i + 2;
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(d)) / 3 + c.x;
    if (pick(cx)) keep.push(a, b, d);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", pos); out.setIndex(keep);
  return out;
}
const rc = new THREE.Raycaster();
function decal(ref, center, dir, up, w, h, tex) {
  rc.set(center.clone().addScaledVector(dir, -4000), dir);
  const hit = rc.intersectObject(ref)[0];
  if (!hit) return null;
  const n = hit.face.normal.clone().transformDirection(ref.matrixWorld);
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().lookAt(n, new THREE.Vector3(), up));
  const geo = new DecalGeometry(ref, hit.point, e, new THREE.Vector3(w, h, 700));
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    metalness: 0, roughness: 0.6, flatShading: true
  });
  return new THREE.Mesh(geo, mat);
}

// g: геометрия, уже сдвинутая в центр; c: на сколько её сдвинули (центр исходной модели);
// k: положение крыла "-20" | "16" | "72". Возвращает группу, которую нужно добавить в сцену.
export function buildAircraft(g, k, c, envIntensity) {
  const grp = new THREE.Group();
  const paint = (color, rough) => new THREE.MeshStandardMaterial({ color, metalness: 0.08, roughness: rough, envMapIntensity: envIntensity ?? 1, flatShading: true });
  grp.add(new THREE.Mesh(part(g, c, x => x >= RADOME_X), paint(BODY, 0.55)));
  grp.add(new THREE.Mesh(part(g, c, x => x < RADOME_X), paint(RADOME, 0.7)));
  const ref = new THREE.Mesh(g); ref.updateMatrixWorld();
  const p = (x, y, z) => new THREE.Vector3(x - c.x, y - c.y, z - c.z);
  const star = starTexture(), num = numberTexture(NUMBER.text);
  const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(-1, 0, 0);
  const w = WING_STAR[k], push = m => { if (m) grp.add(m); };
  for (const s of [1, -1]) {
    const side = new THREE.Vector3(0, 0, -s);
    push(decal(ref, p(NUMBER.x, NUMBER.y, 0), side, Y, NUMBER.w, NUMBER.h, num));
    push(decal(ref, p(FIN.x, FIN.y, 0), side, Y, FIN.d, FIN.d, star));
    push(decal(ref, p(w.x, 0, s * w.z), new THREE.Vector3(0, -1, 0), X, WING_D, WING_D, star));
    push(decal(ref, p(w.x, 0, s * w.z), new THREE.Vector3(0, 1, 0), X, WING_D, WING_D, star));
  }
  return grp;
}
export function disposeAircraft(grp) {
  grp.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.map) o.material.map.dispose();
    o.material.dispose(); o.geometry.dispose();
  });
}
