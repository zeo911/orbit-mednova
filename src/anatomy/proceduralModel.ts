/**
 * Procedural Head & Neck model, ported from the original site.
 * It is the fallback used when no real GLB model is present in /public/models.
 * Units: 1 unit ≈ 9–10 cm. Origin at the sternal notch, face looks toward +Z.
 */
import * as THREE from 'three';
import { LAYERS, type LayerId } from './data';
import { makeSkinMaterial } from './skinMaterial';

type P = [number, number, number];
type Setup = ((m: THREE.Mesh) => void) | null;

interface MatOpts { r?: number; e?: number; ei?: number; side?: THREE.Side; wet?: boolean; sheen?: boolean }

/** Physically based material. "wet" tissue gets a clear-coat sheen, muscle a velvety fibre sheen. */
function pbr(color: number, o: MatOpts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: o.r ?? 0.55,
    metalness: 0,
    emissive: o.e ?? 0x000000,
    emissiveIntensity: o.ei ?? 1,
    side: o.side ?? THREE.FrontSide,
    clearcoat: o.wet ? 0.6 : 0,
    clearcoatRoughness: 0.35,
    sheen: o.sheen ? 0.6 : 0,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xffb3a8),
  });
}

export function buildProceduralModel(): { root: THREE.Group; pivot: THREE.Vector3 } {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group();
  root.name = 'OrbitHeadNeck';
  const groups = {} as Record<LayerId, THREE.Group>;
  for (const l of LAYERS) {
    const g = new THREE.Group();
    g.name = l.id;
    groups[l.id] = g;
    root.add(g);
  }

  const MAT = {
    bone: pbr(0xe9d8b4, { r: 0.55 }),
    boneD: pbr(0xe9d8b4, { r: 0.55, side: THREE.DoubleSide }),
    dark: pbr(0x2b1d17, { r: 0.9 }),
    tooth: pbr(0xfbf8f0, { r: 0.25, wet: true }),
    disc: pbr(0x8fc3d6, { r: 0.4, wet: true }),
    cart: pbr(0xa7d2df, { r: 0.35, side: THREE.DoubleSide, wet: true }),
    muscle: pbr(0xc94b44, { r: 0.5, e: 0x3a0a06, ei: 0.4, sheen: true, wet: true }),
    muscleD: pbr(0xc94b44, { r: 0.5, e: 0x3a0a06, ei: 0.4, side: THREE.DoubleSide, sheen: true, wet: true }),
    artery: pbr(0xe2483c, { r: 0.3, e: 0x7a1200, ei: 0.55, wet: true }),
    vein: pbr(0x3a8de0, { r: 0.3, e: 0x0a4a9a, ei: 0.55, wet: true }),
    nerve: pbr(0xffae3a, { r: 0.35, e: 0xff7a00, ei: 0.75 }),
    cord: pbr(0xffc777, { r: 0.4, e: 0x8a4a00, ei: 0.5, wet: true }),
    brain: pbr(0xeb8a80, { r: 0.45, e: 0x6a1c10, ei: 0.45, wet: true }),
    cereb: pbr(0xdf7470, { r: 0.5, e: 0x5a1410, ei: 0.4, wet: true }),
    eye: pbr(0xf7f4ee, { r: 0.2, wet: true }),
    iris: pbr(0x3b74a8, { r: 0.3 }),
    pupil: pbr(0x0b0b10, { r: 0.2 }),
    gland: pbr(0x9d3d5d, { r: 0.5, wet: true }),
    salivary: pbr(0xd9a15f, { r: 0.6, wet: true }),
    airway: pbr(0xd9a39b, { r: 0.5, wet: true }),
    esoph: pbr(0xcf7f72, { r: 0.55, wet: true }),
  };

  function add(geo: THREE.BufferGeometry, mat: THREE.Material, layer: LayerId, key: string, setup?: Setup, side = 0) {
    const m = new THREE.Mesh(geo, mat);
    if (setup) setup(m);
    m.userData.key = key;
    m.userData.layer = layer;
    m.userData.side = side;
    groups[layer].add(m);
    return m;
  }
  const ell = (rx: number, ry: number, rz: number, w = 40, h = 28) => new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz);
  const curve = (pts: P[]) => new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'catmullrom', 0.5);

  function taper(pts: P[], r: number, profile: ((t: number) => number) | null, segs = 64, radial = 14) {
    const c = curve(pts);
    const g = new THREE.TubeGeometry(c, segs, r, radial, false);
    if (profile) {
      const pos = g.attributes.position as THREE.BufferAttribute;
      const Pt = V(0, 0, 0), v = V(0, 0, 0);
      for (let i = 0; i <= segs; i++) {
        c.getPointAt(i / segs, Pt);
        const s = profile(i / segs);
        for (let j = 0; j <= radial; j++) {
          const idx = i * (radial + 1) + j;
          v.fromBufferAttribute(pos, idx).sub(Pt).multiplyScalar(s).add(Pt);
          pos.setXYZ(idx, v.x, v.y, v.z);
        }
      }
    }
    return g;
  }
  // Tube with rounded end caps (vessels and nerves).
  function cable(pts: P[], r: number, mat: THREE.Material, layer: LayerId, key: string, side: number) {
    add(taper(pts, r, null, 72, 12), mat, layer, key, null, side);
    for (const p of [pts[0], pts[pts.length - 1]]) {
      add(new THREE.SphereGeometry(r, 12, 8), mat, layer, key, (m) => m.position.set(...p), side);
    }
  }
  // Torus arc centred on +Z, lying in the horizontal plane.
  function arcTorus(R: number, r: number, L: number) {
    const g = new THREE.TorusGeometry(R, r, 10, 40, L);
    g.rotateX(Math.PI / 2);
    g.rotateY(L / 2 - Math.PI / 2);
    return g;
  }
  const mirAll = (pts: P[], s: number): P[] => pts.map((p) => [p[0] * s, p[1], p[2]]);
  const SIDES = [-1, 1];

  /* ---------------- BONES ---------------- */
  add(new THREE.SphereGeometry(1, 72, 48, 0, Math.PI * 2, 0, Math.PI * 0.7).scale(0.85, 0.95, 1.05),
    MAT.boneD, 'bones', 'cranium', (m) => m.position.set(0, 2.75, -0.15));
  add(ell(0.69, 0.13, 0.85), MAT.bone, 'bones', 'skullbase', (m) => m.position.set(0, 2.2, -0.15));
  add(ell(0.5, 0.36, 0.42), MAT.bone, 'bones', 'maxilla', (m) => m.position.set(0, 2.24, 0.42));
  add(ell(0.085, 0.14, 0.06), MAT.dark, 'bones', 'maxilla', (m) => m.position.set(0, 2.33, 0.85));
  add(ell(0.05, 0.12, 0.05), MAT.bone, 'bones', 'maxilla', (m) => { m.position.set(0, 2.5, 0.86); m.rotation.x = -0.3; });

  for (const s of SIDES) {
    add(new THREE.TorusGeometry(0.17, 0.035, 10, 36), MAT.bone, 'bones', 'orbit', (m) => { m.position.set(0.3 * s, 2.56, 0.8); m.scale.set(1, 0.9, 1); }, s);
    add(ell(0.16, 0.14, 0.06), MAT.dark, 'bones', 'orbit', (m) => m.position.set(0.3 * s, 2.56, 0.76), s);
    add(ell(0.15, 0.12, 0.1), MAT.bone, 'bones', 'zygomatic', (m) => m.position.set(0.5 * s, 2.36, 0.62), s);
    add(taper(mirAll([[0.55, 2.34, 0.6], [0.74, 2.3, 0.35], [0.81, 2.28, 0.05], [0.74, 2.27, -0.18]], s), 0.045, null, 40, 10),
      MAT.bone, 'bones', 'zygomatic', null, s);
    add(new THREE.ConeGeometry(0.075, 0.22, 16), MAT.bone, 'bones', 'mastoid', (m) => { m.position.set(0.62 * s, 2.06, -0.38); m.rotation.x = Math.PI; }, s);
    add(taper(mirAll([[0.1, 0.02, 0.42], [0.45, 0.06, 0.38], [0.8, 0.12, 0.1], [1.15, 0.18, -0.15]], s), 0.055, null, 40, 12),
      MAT.bone, 'bones', 'clavicle', null, s);
  }

  // Mandible: one continuous curve from left condyle to right condyle.
  {
    const half: P[] = [[0.62, 2.22, -0.2], [0.63, 1.97, -0.14], [0.6, 1.77, -0.04], [0.48, 1.72, 0.4], [0.25, 1.7, 0.75]];
    const pts: P[] = half.map((p) => [-p[0], p[1], p[2]]);
    pts.push([0, 1.68, 0.88]);
    for (let i = half.length - 1; i >= 0; i--) pts.push(half[i]);
    add(taper(pts, 0.085, null, 180, 14), MAT.bone, 'bones', 'mandible');
    add(ell(0.11, 0.075, 0.06), MAT.bone, 'bones', 'mandible', (m) => m.position.set(0, 1.65, 0.88));
    for (const s of SIDES) {
      add(ell(0.07, 0.05, 0.08), MAT.bone, 'bones', 'mandible', (m) => m.position.set(0.62 * s, 2.24, -0.2), s);
      add(new THREE.ConeGeometry(0.05, 0.2, 12), MAT.bone, 'bones', 'mandible', (m) => m.position.set(0.56 * s, 1.98, 0.2), s);
    }
  }

  // Teeth
  for (const [y, R, cz] of [[2.03, 0.42, 0.45], [1.9, 0.4, 0.43]]) {
    for (let i = 0; i < 14; i++) {
      const a = -1.3 + i * (2.6 / 13);
      const molar = Math.abs(a) > 0.75;
      add(new THREE.BoxGeometry(molar ? 0.09 : 0.065, 0.09, molar ? 0.08 : 0.05), MAT.tooth, 'bones', 'teeth', (m) => {
        m.position.set(R * Math.sin(a), y, cz + R * Math.cos(a));
        m.rotation.y = a;
      });
    }
  }

  // Cervical spine
  const levels: [string, number][] = [['atlas', 1.98], ['axis', 1.78], ['c3', 1.56], ['c4', 1.36], ['c5', 1.16], ['c6', 0.96], ['c7', 0.76]];
  levels.forEach(([key, y], i) => {
    if (key === 'atlas') {
      add(new THREE.TorusGeometry(0.2, 0.042, 10, 36), MAT.bone, 'bones', key, (m) => { m.position.set(0, y, -0.5); m.rotation.x = Math.PI / 2; });
      add(new THREE.BoxGeometry(0.8, 0.06, 0.11), MAT.bone, 'bones', key, (m) => m.position.set(0, y, -0.48));
      add(ell(0.05, 0.05, 0.05), MAT.bone, 'bones', key, (m) => m.position.set(0, y, -0.73));
      return;
    }
    const h = key === 'axis' ? 0.2 : 0.13;
    add(new THREE.CylinderGeometry(0.16, 0.17, h, 28), MAT.bone, 'bones', key, (m) => m.position.set(0, y, -0.3));
    if (key === 'axis') {
      add(new THREE.CylinderGeometry(0.05, 0.065, 0.22, 18), MAT.bone, 'bones', key, (m) => m.position.set(0, y + 0.19, -0.33));
    }
    add(new THREE.TorusGeometry(0.12, 0.035, 10, 30), MAT.bone, 'bones', key, (m) => { m.position.set(0, y, -0.58); m.rotation.x = Math.PI / 2; });
    const len = key === 'c7' ? 0.42 : 0.3;
    add(new THREE.BoxGeometry(0.06, 0.07, len), MAT.bone, 'bones', key, (m) => { m.position.set(0, y - 0.04, -0.68 - len / 2); m.rotation.x = -0.25; });
    add(new THREE.BoxGeometry(0.62, 0.06, 0.09), MAT.bone, 'bones', key, (m) => m.position.set(0, y, -0.45));
    if (i < levels.length - 1) {
      const ny = levels[i + 1][1];
      add(new THREE.CylinderGeometry(0.155, 0.155, 0.06, 28), MAT.disc, 'bones', 'disc', (m) => m.position.set(0, (y + ny) / 2 - (key === 'axis' ? 0.03 : 0), -0.3));
    }
  });

  add(arcTorus(0.22, 0.03, Math.PI * 1.2), MAT.bone, 'bones', 'hyoid', (m) => m.position.set(0, 1.58, 0.2));
  add(ell(0.045, 0.035, 0.04), MAT.bone, 'bones', 'hyoid', (m) => m.position.set(0, 1.58, 0.42));
  add(ell(0.27, 0.25, 0.07), MAT.bone, 'bones', 'manubrium', (m) => m.position.set(0, -0.22, 0.38));

  // Laryngeal cartilages
  add(new THREE.CylinderGeometry(0.2, 0.17, 0.26, 36, 1, true, -1.1, 2.2), MAT.cart, 'bones', 'thyroidcart', (m) => m.position.set(0, 1.32, 0.17));
  add(new THREE.TorusGeometry(0.14, 0.035, 10, 32), MAT.cart, 'bones', 'cricoid', (m) => { m.position.set(0, 1.1, 0.2); m.rotation.x = Math.PI / 2; });

  /* ---------------- ORGANS & AIRWAY ---------------- */
  for (let ty = 1.0; ty > -0.2; ty -= 0.075) {
    const yy = ty;
    add(arcTorus(0.12, 0.022, Math.PI * 1.65), MAT.cart, 'organs', 'trachea', (m) => m.position.set(0, yy, 0.2));
  }
  add(new THREE.CylinderGeometry(0.105, 0.105, 1.25, 28, 1, true), MAT.airway, 'organs', 'trachea', (m) => m.position.set(0, 0.42, 0.2));
  add(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 24), MAT.esoph, 'organs', 'esophagus', (m) => m.position.set(0, 0.45, -0.03));
  add(taper([[0, 1.12, -0.03], [0, 1.5, -0.03], [0, 2.0, -0.06]], 0.09, (t) => 1 + 0.35 * t, 30, 16), MAT.airway, 'organs', 'pharynx');

  for (const s of SIDES) {
    add(ell(0.08, 0.18, 0.09), MAT.gland, 'organs', 'thyroidgland', (m) => { m.position.set(0.18 * s, 0.84, 0.24); m.rotation.z = -0.15 * s; }, s);
    add(new THREE.SphereGeometry(0.12, 32, 24), MAT.eye, 'organs', 'eye', (m) => m.position.set(0.3 * s, 2.56, 0.74), s);
    add(new THREE.SphereGeometry(0.122, 24, 12, 0, Math.PI * 2, 0, 0.45).rotateX(Math.PI / 2), MAT.iris, 'organs', 'eye', (m) => m.position.set(0.3 * s, 2.56, 0.742), s);
    add(new THREE.SphereGeometry(0.124, 18, 8, 0, Math.PI * 2, 0, 0.2).rotateX(Math.PI / 2), MAT.pupil, 'organs', 'eye', (m) => m.position.set(0.3 * s, 2.56, 0.742), s);
    add(ell(0.1, 0.2, 0.14), MAT.salivary, 'organs', 'parotid', (m) => m.position.set(0.72 * s, 2.05, -0.05), s);
    add(ell(0.1, 0.07, 0.13), MAT.salivary, 'organs', 'submandibular', (m) => m.position.set(0.42 * s, 1.6, 0.32), s);
  }
  add(ell(0.12, 0.05, 0.05), MAT.gland, 'organs', 'thyroidgland', (m) => m.position.set(0, 0.74, 0.32));

  /* ---------------- NERVOUS SYSTEM ---------------- */
  {
    const g = new THREE.SphereGeometry(1, 160, 110);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const { x, y, z } = v;
      let d = 0.03 * Math.sin(13 * x + 3 * Math.sin(9 * y)) * Math.sin(12 * y + 2.5 * z) * Math.sin(14 * z + 4 * x)
        + 0.012 * Math.sin(31 * y + 7 * x) * Math.sin(29 * z);
      if (y > -0.1) d -= 0.09 * Math.exp(-(x * x) / 0.0016);
      v.multiplyScalar(1 + d);
      v.x *= 0.74; v.z *= 0.92; v.y *= v.y > 0 ? 0.72 : 0.52;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    add(g, MAT.brain, 'nerves', 'brain', (m) => m.position.set(0, 2.88, -0.12));

    const cg = new THREE.SphereGeometry(1, 80, 60);
    const cp = cg.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < cp.count; k++) {
      v.fromBufferAttribute(cp, k);
      v.multiplyScalar(1 + 0.025 * Math.sin(v.y * 55));
      v.x *= 0.42; v.y *= 0.22; v.z *= 0.3;
      cp.setXYZ(k, v.x, v.y, v.z);
    }
    cg.computeVertexNormals();
    add(cg, MAT.cereb, 'nerves', 'cerebellum', (m) => m.position.set(0, 2.42, -0.7));
  }
  add(taper([[0, 2.55, -0.32], [0, 2.2, -0.48], [0, 1.9, -0.57], [0, 1.0, -0.58], [0, -0.4, -0.58]], 0.07,
    (t) => (t < 0.15 ? 1.5 - t * 3.3 : 1), 60, 14), MAT.cord, 'nerves', 'spinalcord');

  for (const s of SIDES) {
    cable(mirAll([[0.37, 2.05, -0.25], [0.37, 1.4, 0.02], [0.36, 0.6, 0.06], [0.35, -0.15, 0.06]], s), 0.018, MAT.nerve, 'nerves', 'vagus', s);
    cable(mirAll([[0.45, 2.05, -0.3], [0.55, 1.6, -0.3], [0.68, 1.1, -0.42], [0.85, 0.55, -0.6]], s), 0.014, MAT.nerve, 'nerves', 'accessory', s);
    cable(mirAll([[0.36, 2.05, -0.2], [0.38, 1.75, -0.02], [0.36, 1.64, 0.2], [0.2, 1.64, 0.42]], s), 0.014, MAT.nerve, 'nerves', 'hypoglossal', s);
    cable(mirAll([[0.36, 1.15, -0.33], [0.41, 0.6, -0.18], [0.46, -0.1, -0.03]], s), 0.013, MAT.nerve, 'nerves', 'phrenic', s);
  }

  /* ---------------- VESSELS ---------------- */
  for (const s of SIDES) {
    cable(mirAll([[0.28, -0.2, 0.12], [0.3, 0.6, 0.12], [0.31, 1.32, 0.12]], s), 0.045, MAT.artery, 'vessels', 'cca', s);
    cable(mirAll([[0.31, 1.32, 0.12], [0.33, 1.6, 0.0], [0.3, 1.95, -0.12], [0.22, 2.2, -0.1]], s), 0.038, MAT.artery, 'vessels', 'ica', s);
    cable(mirAll([[0.31, 1.32, 0.12], [0.36, 1.55, 0.18], [0.5, 1.9, 0.0], [0.64, 2.25, -0.02]], s), 0.032, MAT.artery, 'vessels', 'eca', s);
    cable(mirAll([[0.64, 2.25, -0.02], [0.87, 2.5, -0.02], [0.95, 2.9, 0.05], [0.86, 3.25, 0.15]], s), 0.022, MAT.artery, 'vessels', 'sta', s);
    cable(mirAll([[0.35, 1.45, 0.2], [0.44, 1.6, 0.32], [0.58, 1.73, 0.44], [0.52, 2.0, 0.74], [0.4, 2.25, 0.88], [0.18, 2.45, 0.92]], s), 0.022, MAT.artery, 'vessels', 'facialart', s);
    cable(mirAll([[0.28, -0.1, -0.25], [0.27, 0.7, -0.43], [0.27, 1.8, -0.45], [0.32, 1.98, -0.5], [0.12, 2.15, -0.45]], s), 0.03, MAT.artery, 'vessels', 'vertebral', s);
    cable(mirAll([[0.42, -0.2, 0.1], [0.42, 0.6, 0.1], [0.43, 1.3, 0.05], [0.44, 1.8, -0.15], [0.42, 2.1, -0.3]], s), 0.06, MAT.vein, 'vessels', 'ijv', s);
    cable(mirAll([[0.7, 2.0, -0.05], [0.7, 1.4, -0.1], [0.56, 0.8, 0.0], [0.47, 0.05, 0.08]], s), 0.03, MAT.vein, 'vessels', 'ejv', s);
  }

  /* ---------------- MUSCLES ---------------- */
  for (const s of SIDES) {
    add(taper(mirAll([[0.62, 2.08, -0.36], [0.55, 1.6, -0.15], [0.38, 0.9, 0.15], [0.14, 0.15, 0.42], [0.1, -0.02, 0.44]], s), 0.085,
      (t) => 0.45 + 0.75 * Math.pow(Math.sin(Math.PI * Math.min(t * 1.1, 1)), 0.8), 70, 16), MAT.muscle, 'muscles', 'scm', null, s);
    add(taper(mirAll([[0.47, 1.0, 0.1], [0.42, 0.5, 0.2], [0.36, 0.06, 0.3]], s), 0.05,
      (t) => 0.6 + 0.5 * Math.sin(Math.PI * t), 30, 12), MAT.muscle, 'muscles', 'scm', null, s);
    add(taper(mirAll([[0.12, 2.15, -0.93], [0.25, 1.4, -0.68], [0.55, 0.6, -0.55], [1.1, 0.2, -0.25]], s), 0.12,
      (t) => 0.55 + 0.6 * Math.sin(Math.PI * t), 60, 16), MAT.muscle, 'muscles', 'trapezius', null, s);
    add(ell(0.07, 0.26, 0.16), MAT.muscle, 'muscles', 'masseter', (m) => { m.position.set(0.67 * s, 1.98, 0.18); m.rotation.x = 0.25; }, s);
    const phi0 = s > 0 ? Math.PI - 0.35 : -0.75;
    add(new THREE.SphereGeometry(1, 40, 24, phi0, 1.1, Math.PI * 0.34, Math.PI * 0.22).scale(0.85 * 1.06, 0.95 * 1.03, 1.05 * 1.03),
      MAT.muscleD, 'muscles', 'temporalis', (m) => m.position.set(0, 2.75, -0.15), s);
    add(taper(mirAll([[0.07, 1.55, 0.43], [0.09, 1.1, 0.41], [0.1, 0.6, 0.43], [0.08, -0.02, 0.46]], s), 0.03, null, 40, 10),
      MAT.muscle, 'muscles', 'strap', null, s);
    add(taper(mirAll([[0.33, 1.25, -0.42], [0.38, 0.7, -0.25], [0.45, -0.05, -0.05]], s), 0.05,
      (t) => 0.7 + 0.4 * Math.sin(Math.PI * t), 40, 12), MAT.muscle, 'muscles', 'scalene', null, s);
  }

  /* ---------------- SKIN (hologram shell) ---------------- */
  {
    const prof: [number, number][] = [[0.76, -0.45], [0.68, 0.0], [0.6, 0.5], [0.56, 1.0], [0.58, 1.4], [0.7, 1.75], [0.84, 2.1], [0.93, 2.5],
      [0.96, 2.85], [0.92, 3.2], [0.76, 3.52], [0.45, 3.79], [0.02, 3.89]];
    const spline = new THREE.SplineCurve(prof.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.LatheGeometry(spline.getPoints(90), 96);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      let z = p.getZ(i);
      const r = Math.hypot(x, z), nz = r > 1e-5 ? z / r : 0, f = Math.max(0, nz);
      let t = Math.min(1, Math.max(0, (y - 1.5) / 0.4));
      t = t * t * (3 - 2 * t);
      const zs = 1.3 + (1.12 - 1.3) * t, zo = -0.25 + 0.1 * t;
      z = z * zs + zo;
      z += 0.5 * f * f * Math.exp(-Math.pow((y - 1.78) / 0.28, 2));
      if (nz > 0) z += 0.2 * Math.exp(-(x * x / 0.012 + (y - 2.32) * (y - 2.32) / 0.025));
      z += 0.05 * f * f * f * Math.exp(-Math.pow((y - 2.72) / 0.12, 2));
      p.setZ(i, z);
    }
    g.computeVertexNormals();
    add(g, makeSkinMaterial(), 'skin', 'skin', (m) => { m.renderOrder = 10; });
  }

  return { root, pivot: V(0, 1.9, -0.2) };
}
