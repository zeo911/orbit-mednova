/**
 * Tools for clinic-case scenes: change parts of the real model (colour, see-through, move / rotate)
 * and add extra 3D objects (tumour, gas bubble, lens implant…) with labels. Everything is undone by revert().
 *
 * Coordinates are in the model's own space ("root-local"): +z = front, +y = up,
 * -x = lateral (towards the temple — it's a right eye), +x = medial (towards the nose).
 */
import * as THREE from 'three';
import type { AnatomyRig } from '../anatomy/rig';
import { matsOf } from '../anatomy/rig';
import { cutPlane } from '../viewer/cutPlane';

interface SavedMat { color: number | null; emissive: number; ei: number; opacity: number; transparent: boolean }
interface Saved { pos: THREE.Vector3; quat: THREE.Quaternion; scale: THREE.Vector3; base: THREE.Vector3; mats: SavedMat[] }

export const GLOBE = ['sclera', 'cornea', 'iris', 'lens', 'zonule', 'vitreous', 'retina', 'antchamber'];

export interface MatOpts {
  opacity?: number; emissive?: number; ei?: number; metal?: number; rough?: number; clearcoat?: number; double?: boolean;
  /** Draw over everything (an "X-ray" marker for something buried behind bone). */
  onTop?: boolean;
}

export class SceneKit {
  readonly group = new THREE.Group();
  /** Eye centre and radius (model units). */
  readonly P: THREE.Vector3;
  readonly R: number;
  private saved = new Map<THREE.Mesh, Saved>();
  private toRoot: THREE.Matrix4;
  private updaters: ((t: number) => void)[] = [];

  constructor(readonly rig: AnatomyRig) {
    rig.root.updateMatrixWorld(true);
    this.toRoot = rig.root.matrixWorld.clone().invert();
    this.group.name = 'clinic-case';
    rig.root.add(this.group);
    this.P = rig.pivot.clone();
    const s = this.box('sclera');
    this.R = s.isEmpty() ? 0.8 : Math.max(...s.getSize(new THREE.Vector3()).toArray()) / 2;
  }

  /* ---------- reading the model ---------- */

  meshes(keys: string | string[]): THREE.Mesh[] {
    return (Array.isArray(keys) ? keys : [keys]).flatMap((k) => this.rig.byKey.get(k) ?? []);
  }

  /** Bounding box of structures, in model space. */
  box(keys: string | string[]): THREE.Box3 {
    const out = new THREE.Box3();
    const m4 = new THREE.Matrix4();
    for (const m of this.meshes(keys)) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      out.union(m.geometry.boundingBox!.clone().applyMatrix4(m4.multiplyMatrices(this.toRoot, m.matrixWorld)));
    }
    return out;
  }

  center(keys: string | string[]) { return this.box(keys).getCenter(new THREE.Vector3()); }

  /** A point relative to the eye centre, in eye radii: v(0, 0, 1) is the front of the cornea. */
  v(x: number, y: number, z: number) { return this.P.clone().add(new THREE.Vector3(x, y, z).multiplyScalar(this.R)); }

  /* ---------- changing the model ---------- */

  private save(m: THREE.Mesh) {
    if (this.saved.has(m)) return;
    this.saved.set(m, {
      pos: m.position.clone(), quat: m.quaternion.clone(), scale: m.scale.clone(), base: (m.userData.base as THREE.Vector3).clone(),
      mats: matsOf(m).map((mt, i) => {
        const o0 = m.userData.mats0[i];
        const c = (mt as THREE.MeshStandardMaterial).color;
        return { color: c ? c.getHex() : null, emissive: o0.emissive, ei: o0.emissiveIntensity, opacity: o0.opacity, transparent: o0.transparent };
      }),
    });
  }

  /** Recolour / fade / make glow. Takes effect after apply() (opacity) — colour and glow are immediate. */
  tint(keys: string | string[], o: { color?: number; opacity?: number; emissive?: number; ei?: number }) {
    for (const m of this.meshes(keys)) {
      this.save(m);
      matsOf(m).forEach((mt, i) => {
        const o0 = m.userData.mats0[i];
        const std = mt as THREE.MeshStandardMaterial;
        if (o.color !== undefined && std.color) std.color.setHex(o.color);
        if (o.opacity !== undefined) { o0.opacity = o.opacity; o0.transparent = o.opacity < 1; }
        if (o.emissive !== undefined && std.emissive) {
          o0.emissive = o.emissive; o0.emissiveIntensity = o.ei ?? 0.5;
          std.emissive.setHex(o.emissive); std.emissiveIntensity = o0.emissiveIntensity;
        }
      });
    }
  }

  /** Move structures by a matrix given in model space (e.g. rotate the eyeball about its centre). */
  transform(keys: string | string[], M: THREE.Matrix4) {
    const L = new THREE.Matrix4();
    const PL = new THREE.Matrix4();
    for (const m of this.meshes(keys)) {
      this.save(m);
      m.updateMatrixWorld(true);
      L.multiplyMatrices(this.toRoot, m.matrixWorld).premultiply(M);
      PL.multiplyMatrices(this.toRoot, m.parent!.matrixWorld).invert();
      L.premultiply(PL).decompose(m.position, m.quaternion, m.scale);
      m.userData.base = m.position.clone();
    }
  }

  /** Rotation (degrees, about model x then y) around a point — default the eye centre. */
  rotation(xDeg: number, yDeg: number, about = this.P) {
    const r = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(xDeg), THREE.MathUtils.degToRad(yDeg), 0, 'YXZ'));
    return new THREE.Matrix4().makeTranslation(about.x, about.y, about.z).multiply(r).multiply(new THREE.Matrix4().makeTranslation(-about.x, -about.y, -about.z));
  }

  translation(x: number, y: number, z: number) { return new THREE.Matrix4().makeTranslation(x * this.R, y * this.R, z * this.R); }

  /** Scale around a point (per axis). */
  scaling(sx: number, sy: number, sz: number, about: THREE.Vector3) {
    return new THREE.Matrix4().makeTranslation(about.x, about.y, about.z)
      .multiply(new THREE.Matrix4().makeScale(sx, sy, sz))
      .multiply(new THREE.Matrix4().makeTranslation(-about.x, -about.y, -about.z));
  }

  /* ---------- extra objects ---------- */

  mat(color: number, o: MatOpts = {}) {
    const op = o.opacity ?? 1;
    const m = new THREE.MeshPhysicalMaterial({
      color, roughness: o.rough ?? 0.45, metalness: o.metal ?? 0, clearcoat: o.clearcoat ?? 0.4, clearcoatRoughness: 0.3,
      // Double-sided, so a part sliced by the cut-away still shows its far half from inside.
      transparent: op < 1, opacity: op, depthWrite: op > 0.6, side: o.double === false ? THREE.FrontSide : THREE.DoubleSide,
      emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 0.4,
    });
    m.clippingPlanes = [cutPlane];
    if (o.onTop) { m.depthTest = false; m.transparent = true; m.userData.onTop = true; }
    return m;
  }

  add<T extends THREE.Object3D>(o: T): T {
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) m.renderOrder = (m.material as THREE.Material).userData?.onTop ? 900 : 3;
    });
    this.group.add(o);
    return o;
  }

  mesh(geo: THREE.BufferGeometry, color: number, o: MatOpts = {}) { return this.add(new THREE.Mesh(geo, this.mat(color, o))); }

  sphere(pos: THREE.Vector3, r: number, color: number, o: MatOpts = {}) {
    const s = this.mesh(new THREE.SphereGeometry(r, 40, 28), color, o);
    s.position.copy(pos);
    return s;
  }

  /** A rod between two points. */
  rod(a: THREE.Vector3, b: THREE.Vector3, r: number, color: number, o: MatOpts = {}) {
    const len = a.distanceTo(b);
    const c = this.mesh(new THREE.CylinderGeometry(r, r, len, 16), color, o);
    c.position.copy(a).add(b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    return c;
  }

  /** A text label with a thin leader line to the point it names. */
  label(text: string, at: THREE.Vector3, offset: THREE.Vector3, tone: 'dark' | 'red' | 'blue' | 'green' = 'dark') {
    const colors = { dark: '#16202e', red: '#b3261e', blue: '#1f5fc4', green: '#1d7a3d' };
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;
    const font = '600 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 44;
    c.width = w; c.height = 76;
    ctx.font = font;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.roundRect(2, 2, w - 4, 72, 22); ctx.fill();
    ctx.strokeStyle = colors[tone]; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = colors[tone]; ctx.textBaseline = 'middle'; ctx.fillText(text, 22, 40);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    const h = 0.17 * this.R * 1.6;
    sp.scale.set((h * w) / 76, h, 1);
    const pos = at.clone().add(offset.clone().multiplyScalar(this.R));
    sp.position.copy(pos);
    sp.renderOrder = 1000;
    this.group.add(sp);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([at, pos]),
      new THREE.LineBasicMaterial({ color: colors[tone], depthTest: false, transparent: true, opacity: 0.8 }),
    );
    line.renderOrder = 999;
    this.group.add(line);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025 * this.R, 10, 8), new THREE.MeshBasicMaterial({ color: colors[tone], depthTest: false }));
    dot.position.copy(at); dot.renderOrder = 999;
    this.group.add(dot);
    return sp;
  }

  /** Run something every frame (t = seconds since the scene started). */
  animate(fn: (t: number) => void) { this.updaters.push(fn); }

  update(t: number) { for (const f of this.updaters) f(t); }

  /* ---------- undo ---------- */

  revert() {
    for (const [m, s] of this.saved) {
      m.position.copy(s.pos); m.quaternion.copy(s.quat); m.scale.copy(s.scale); m.userData.base = s.base;
      matsOf(m).forEach((mt, i) => {
        const o0 = m.userData.mats0[i];
        const st = s.mats[i];
        const std = mt as THREE.MeshStandardMaterial;
        if (st.color !== null && std.color) std.color.setHex(st.color);
        o0.emissive = st.emissive; o0.emissiveIntensity = st.ei; o0.opacity = st.opacity; o0.transparent = st.transparent;
        if (std.emissive) { std.emissive.setHex(st.emissive); std.emissiveIntensity = st.ei; }
      });
    }
    this.saved.clear();
    this.group.removeFromParent();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as THREE.Material[];
      mats.forEach((x) => { (x as THREE.SpriteMaterial).map?.dispose(); x.dispose(); });
    });
    this.updaters = [];
  }
}

/** Gentle 0→1→0 pulse. */
export const pulse = (t: number, speed = 2) => 0.5 + 0.5 * Math.sin(t * speed);
