/**
 * A "Class of 2026" graduation cap (mortarboard) that sits on the head of the hero model.
 * Built from simple shapes, so it needs no extra model file.
 */
import * as THREE from 'three';

const NAVY = 0x15213d;
const GOLD = 0xe8b23a;

function textTexture(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const FONT = '"Plus Jakarta Sans", system-ui, sans-serif';

/** Board top: navy with a thin gold frame and a large gold "2026". */
function boardTexture() {
  return textTexture((g, w, h) => {
    g.fillStyle = '#15213d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8b23a'; g.lineWidth = 10; g.strokeRect(26, 26, w - 52, h - 52);
    g.fillStyle = '#e8b23a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 200px ${FONT}`; g.fillText('2026', w / 2, h / 2 + 50);
    g.font = `700 54px ${FONT}`; g.fillText('CLASS OF', w / 2, h / 2 - 110);
  }, 1024, 1024);
}

/** The small charm on the tassel cord. */
function charmTexture() {
  return textTexture((g, w, h) => {
    g.fillStyle = '#e8b23a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#15213d'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 120px ${FONT}`; g.fillText('2026', w / 2, h / 2 + 8);
  }, 320, 160);
}

export interface GradCap {
  group: THREE.Group;
  /** Call every frame: the tassel sways a little. */
  update: (t: number) => void;
}

/**
 * @param crown  top-centre of the head, in the model's own coordinates
 * @param width  head width (left–right) at the crown
 * @param depth  head depth (front–back) at the crown
 */
export function makeGradCap(crown: THREE.Vector3, width: number, depth: number): GradCap {
  const group = new THREE.Group();
  group.name = 'GradCap2026';
  const navy = new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.75 });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.35, metalness: 0.6 });

  // Skull cap: a short, slightly flared band that hugs the crown.
  const r = width * 0.5;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 1.04, 0.42, 48, 1, true), navy);
  band.material = navy.clone(); (band.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  band.scale.z = depth / width;
  band.position.y = -0.2;
  group.add(band);

  // Board: square, with "Class of 2026" on top. Box face order: +x, -x, +y, -y, +z, -z.
  const side = width * 1.3;
  const top = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.7 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(side, 0.05, side), [navy, navy, top, navy, navy, navy]);
  board.position.y = 0.0;
  group.add(board);

  // Button in the middle.
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 24), gold);
  button.position.y = 0.045;
  group.add(button);

  // Cord from the button to the front-right corner.
  const corner = new THREE.Vector3(side / 2 - 0.04, 0.03, side / 2 - 0.04);
  const from = new THREE.Vector3(0, 0.05, 0);
  const cordLen = from.distanceTo(corner);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, cordLen, 8), gold);
  cord.position.copy(from).lerp(corner, 0.5);
  cord.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), corner.clone().sub(from).normalize());
  group.add(cord);

  // Hanging part: pivots at the corner so it can sway.
  const hang = new THREE.Group();
  hang.position.copy(corner);
  group.add(hang);
  const drop = 0.55;
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, drop, 8), gold);
  string.position.y = -drop / 2;
  hang.add(string);

  // "2026" charm, readable from front and back.
  const charmMat = new THREE.MeshStandardMaterial({ map: charmTexture(), roughness: 0.4, metalness: 0.3 });
  const charm = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.02), [gold, gold, gold, gold, charmMat, charmMat]);
  charm.position.y = -drop * 0.45;
  hang.add(charm);

  // Tassel: a knot and a fringe.
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), gold);
  knot.position.y = -drop;
  hang.add(knot);
  const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.08, 0.32, 20), gold);
  fringe.position.y = -drop - 0.18;
  hang.add(fringe);

  // Sit on the crown, tipped a little forward so the "2026" on top faces the viewer.
  group.position.copy(crown);
  group.rotation.x = 0.22;

  return {
    group,
    update: (t) => {
      hang.rotation.z = Math.sin(t * 1.6) * 0.12;
      hang.rotation.x = Math.sin(t * 1.1 + 1) * 0.08;
    },
  };
}
