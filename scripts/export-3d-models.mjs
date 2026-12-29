import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createAirplane,
  createContainer,
  createReachStacker,
  createShip,
  createTruck,
} from '../src/3d-item/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/assets/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Minimal Node FileReader shim required by Three.js GLTFExporter binary output
globalThis.FileReader = class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = `data:application/octet-stream;base64,${Buffer.from(buf).toString('base64')}`;
      this.onloadend?.();
    });
  }
};

function pbrBucket(mat) {
  const isTransparent = Boolean(mat.transparent && (mat.opacity ?? 1) < 0.99);
  if (isTransparent) {
    return {
      key: `glass_${(mat.opacity ?? 0.65).toFixed(2)}`,
      roughness: 0.16,
      metalness: 0.35,
      transparent: true,
      opacity: mat.opacity ?? 0.64,
      doubleSided: mat.side === THREE.DoubleSide,
      emissive: 0x000000,
    };
  }
  const hasEmissive = mat.emissive && mat.emissive.getHex() > 0x111111;
  if (hasEmissive) {
    return {
      key: `emissive_${mat.emissive.getHexString()}`,
      roughness: 0.3,
      metalness: 0.1,
      transparent: false,
      opacity: 1,
      doubleSided: false,
      emissive: mat.emissive.getHex(),
    };
  }
  const metal = Number(mat.metalness ?? 0);
  const rough = Number(mat.roughness ?? 0.55);
  const ds = mat.side === THREE.DoubleSide ? '_ds' : '';
  if (metal >= 0.55) {
    return {
      key: `metal${ds}`,
      roughness: 0.32,
      metalness: 0.72,
      transparent: false,
      opacity: 1,
      doubleSided: mat.side === THREE.DoubleSide,
      emissive: 0x000000,
    };
  }
  if (rough >= 0.75) {
    return {
      key: `matte${ds}`,
      roughness: 0.86,
      metalness: 0.04,
      transparent: false,
      opacity: 1,
      doubleSided: mat.side === THREE.DoubleSide,
      emissive: 0x000000,
    };
  }
  return {
    key: `satin${ds}`,
    roughness: 0.42,
    metalness: 0.28,
    transparent: false,
    opacity: 1,
    doubleSided: mat.side === THREE.DoubleSide,
    emissive: 0x000000,
  };
}

function normalizeGeoWithColor(rawGeo, matrix, baseColor, instanceColor) {
  const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal') {
      g.deleteAttribute(attr);
    }
  }
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  g.applyMatrix4(matrix);
  const count = g.attributes.position.count;
  const col = new Float32Array(count * 3);
  const finalCol = baseColor.clone();
  if (instanceColor) finalCol.multiply(instanceColor);
  for (let i = 0; i < count; i++) {
    col[i * 3] = finalCol.r;
    col[i * 3 + 1] = finalCol.g;
    col[i * 3 + 2] = finalCol.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * Merges meshes inside `src` (excluding `skipSet`) by PBR finish bucket using vertex colors
 * so exact material hues survive while collapsing draw calls dramatically for 60fps web rendering.
 */
function mergeSubtreeByPbr(src, namePrefix, { skipSet = new Set(), dropNames = [] } = {}) {
  src.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(src.matrixWorld).invert();
  const buckets = new Map();

  const shouldSkip = (obj) => {
    let cur = obj;
    while (cur && cur !== src) {
      if (skipSet.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };

  src.traverse((obj) => {
    if (!obj.isMesh) return;
    if (shouldSkip(obj)) return;
    if (dropNames.some((d) => obj.name && obj.name.includes(d))) return;

    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat) return;

    const spec = pbrBucket(mat);
    if (!buckets.has(spec.key)) {
      const mergedMat = new THREE.MeshStandardMaterial({
        name: `${namePrefix}_${spec.key}`,
        color: 0xffffff,
        vertexColors: true,
        roughness: spec.roughness,
        metalness: spec.metalness,
        transparent: spec.transparent,
        opacity: spec.opacity,
        depthWrite: !spec.transparent,
        side: spec.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        emissive: new THREE.Color(spec.emissive),
        emissiveIntensity: spec.emissive ? 0.65 : 0,
      });
      buckets.set(spec.key, { mat: mergedMat, spec, geos: [] });
    }
    const bucket = buckets.get(spec.key);
    const baseColor = mat.color ? mat.color.clone() : new THREE.Color(0xffffff);
    const rel = new THREE.Matrix4().multiplyMatrices(rootInv, obj.matrixWorld);

    if (obj.isInstancedMesh) {
      const im = new THREE.Matrix4();
      const ic = new THREE.Color();
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, im);
        const hasIc = Boolean(obj.instanceColor);
        if (hasIc) obj.getColorAt(i, ic);
        bucket.geos.push(
          normalizeGeoWithColor(obj.geometry, rel.clone().multiply(im), baseColor, hasIc ? ic : null),
        );
      }
    } else {
      bucket.geos.push(normalizeGeoWithColor(obj.geometry, rel, baseColor, null));
    }
  });

  const group = new THREE.Group();
  group.name = namePrefix;
  let idx = 0;
  for (const { mat, spec, geos } of buckets.values()) {
    if (!geos.length) continue;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) throw new Error(`mergeGeometries failed for ${namePrefix}`);
    const indexed = mergeVertices(merged, 1e-4);
    merged.dispose();
    indexed.computeBoundingBox();
    indexed.computeBoundingSphere();
    const mesh = new THREE.Mesh(indexed, mat);
    mesh.name = `${namePrefix}_${spec.key}_${idx++}`;
    mesh.castShadow = !spec.transparent;
    mesh.receiveShadow = !spec.transparent;
    group.add(mesh);
  }
  return group;
}

function measureGroup(group) {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  let meshes = 0;
  let tris = 0;
  const mats = new Set();
  group.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      mats.add(o.material);
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i++) {
        if (!Number.isFinite(p[i])) throw new Error(`Non-finite vertex in ${o.name}`);
      }
    }
  });
  return {
    meshes,
    uniqueMats: mats.size,
    tris: Math.round(tris),
    min: box.min.toArray().map((n) => +n.toFixed(3)),
    max: box.max.toArray().map((n) => +n.toFixed(3)),
    size: size.toArray().map((n) => +n.toFixed(3)),
    center: center.toArray().map((n) => +n.toFixed(3)),
  };
}

function exportGlb(filename, rootGroup) {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      rootGroup,
      (buffer) => {
        const outPath = path.join(OUT_DIR, filename);
        const bytes = Buffer.from(buffer);
        fs.writeFileSync(outPath, bytes);
        const stats = measureGroup(rootGroup);
        resolve({ file: filename, bytes: bytes.length, ...stats });
      },
      reject,
      { binary: true },
    );
  });
}

function buildNormalizedHeroContainer() {
  const src = createContainer({
    length: 12.2,
    width: 2.44,
    height: 2.89,
    color: 0xd95427,
    static: true,
  });
  const merged = mergeSubtreeByPbr(src, 'heroContainerBody', {
    dropNames: ['floor'],
  });
  merged.position.y = -2.89 * 0.5;
  const root = new THREE.Group();
  root.name = 'hero-container';
  root.add(merged);
  return root;
}

function buildNormalizedTruckCab() {
  const src = createTruck({ withContainer: false, color: 0x232830 });
  src.updateMatrixWorld(true);
  const tractor = src.getObjectByName('Tractor unit');
  if (!tractor) throw new Error('Tractor unit not found');

  const rearPivot = tractor.getObjectByName('Tractor rear axle pivot');
  const frontPivot = tractor.getObjectByName('Tractor front axle pivot');
  if (!rearPivot || !frontPivot) throw new Error('Tractor axle pivots missing');

  const root = new THREE.Group();
  root.name = 'semi-truck-cab';

  const body = mergeSubtreeByPbr(tractor, 'cabBody', {
    skipSet: new Set([rearPivot, frontPivot]),
  });
  body.position.set(-3.47, 0, 0);
  root.add(body);

  // Merge each wheel pivot into 1 vertex-colored mesh to cut draw calls & shadow-pass overhead
  for (const [name, pivot] of [
    ['cabWheelRear', rearPivot],
    ['cabWheelFront', frontPivot],
  ]) {
    const mergedWheel = mergePivotSingleMesh(pivot, name);
    mergedWheel.position.set(pivot.position.x - 3.47, pivot.position.y, pivot.position.z);
    root.add(mergedWheel);
  }
  return root;
}

function mergePivotSingleMesh(src, name, { skipSet = new Set() } = {}) {
  src.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(src.matrixWorld).invert();
  const geos = [];
  src.traverse((obj) => {
    if (!obj.isMesh) return;
    let cur = obj;
    while (cur && cur !== src) {
      if (skipSet.has(cur)) return;
      cur = cur.parent;
    }
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const baseColor = mat?.color ? mat.color.clone() : new THREE.Color(0x222222);
    const hasVc = Boolean(mat?.vertexColors && obj.geometry.attributes.color);
    const rel = new THREE.Matrix4().multiplyMatrices(rootInv, obj.matrixWorld);
    if (obj.isInstancedMesh) {
      const im = new THREE.Matrix4();
      const ic = new THREE.Color();
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, im);
        if (obj.instanceColor) obj.getColorAt(i, ic);
        geos.push(normalizeGeoWithColor(obj.geometry, rel.clone().multiply(im), baseColor, obj.instanceColor ? ic : null));
      }
    } else if (hasVc) {
      // Preserve pre-baked COLOR_0 vertex colors (e.g., reach-stacker hazard stripes & graphite spreader)
      const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && attr !== 'color') g.deleteAttribute(attr);
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(rel);
      geos.push(g);
    } else {
      geos.push(normalizeGeoWithColor(obj.geometry, rel, baseColor, null));
    }
  });
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const indexed = mergeVertices(merged, 1e-4);
  merged.dispose();
  indexed.computeBoundingBox();
  indexed.computeBoundingSphere();
  const mesh = new THREE.Mesh(
    indexed,
    new THREE.MeshStandardMaterial({
      name: `${name}_mat`,
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.58,
      metalness: 0.35,
    }),
  );
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.name = name;
  g.add(mesh);
  return g;
}

function buildNormalizedTruckTrailer() {
  const src = createTruck({ withContainer: false, color: 0x232830 });
  src.updateMatrixWorld(true);
  const trailer = src.getObjectByName('Skeletal trailer (hitch pivot)');
  if (!trailer) throw new Error('Skeletal trailer not found');

  const pivots = [
    ['trWheel0', trailer.getObjectByName('Trailer 1 axle pivot')],
    ['trWheel1', trailer.getObjectByName('Trailer 2 axle pivot')],
    ['trWheel2', trailer.getObjectByName('Trailer 3 axle pivot')],
  ];
  if (pivots.some(([, p]) => !p)) throw new Error('Trailer wheel pivots missing');

  const root = new THREE.Group();
  root.name = 'semi-truck-trailer';

  const body = mergePivotSingleMesh(trailer, 'trailerBody', {
    skipSet: new Set(pivots.map(([, p]) => p)),
  });
  root.add(body);

  for (const [name, pivot] of pivots) {
    const mergedWheel = mergePivotSingleMesh(pivot, name);
    mergedWheel.position.copy(pivot.position);
    root.add(mergedWheel);
  }
  return root;
}

function buildNormalizedReachStacker() {
  // Default metallic teal-blue industrial livery (#1682a3 / #2f9db7) from reachstacker.js
  const src = createReachStacker({ withContainer: false, angle: 0, extension: 0 });
  src.updateMatrixWorld(true);

  const boomHinge = src.getObjectByName('Elevation boom hinge');
  const innerSlide = src.getObjectByName('Telescopic inner boom');
  const spreaderHead = src.getObjectByName('Self-levelling spreader head');
  const actuators = src.children.filter((c) => c.name === 'Lift hydraulic actuator');
  // v2.5: keep the 4 source wheel pivots as separate nodes (they were merged
  // into the chassis in v2.4.1, losing wheel spin).
  const wheels = src.children.filter((c) => c.name.startsWith('Wheel '));
  if (!boomHinge || !innerSlide || !spreaderHead || actuators.length < 2 || wheels.length < 4) {
    throw new Error('Reach-stacker hierarchy incomplete');
  }

  const CHASSIS_SHIFT_X = -6.65;
  const root = new THREE.Group();
  root.name = 'reach-stacker';

  const chassis = mergeSubtreeByPbr(src, 'rsChassis', {
    skipSet: new Set([boomHinge, ...actuators, ...wheels]),
  });
  chassis.position.set(CHASSIS_SHIFT_X, 0, 0);
  root.add(chassis);

  const wheelNames = ['rsWheelFL', 'rsWheelFR', 'rsWheelRL', 'rsWheelRR'];
  wheels.forEach((w, i) => {
    const wheel = mergeSubtreeByPbr(w, wheelNames[i]);
    wheel.position.set(w.position.x + CHASSIS_SHIFT_X, w.position.y, w.position.z);
    root.add(wheel);
  });

  const boomPivot = new THREE.Group();
  boomPivot.name = 'rsBoomPivot';
  boomPivot.position.set(boomHinge.position.x + CHASSIS_SHIFT_X, boomHinge.position.y, 0);
  boomPivot.add(mergeSubtreeByPbr(boomHinge, 'rsOuterBoom', { skipSet: new Set([innerSlide]) }));
  root.add(boomPivot);

  const slideNode = new THREE.Group();
  slideNode.name = 'rsSlide';
  slideNode.position.set(6.5, 0, 0);
  slideNode.add(mergeSubtreeByPbr(innerSlide, 'rsInnerBoom', { skipSet: new Set([spreaderHead]) }));
  boomPivot.add(slideNode);

  const headNode = new THREE.Group();
  headNode.name = 'rsSpreaderHead';
  headNode.position.set(0.21, -0.02, 0);

  // Merge swivel head core + scaled 40ft hazard beam into ONE mesh (drastic draw-call reduction!)
  const spreaderYaw = spreaderHead.getObjectByName('Spreader yaw pivot');
  const headTemp = new THREE.Group();
  headTemp.add(
    mergeSubtreeByPbr(spreaderHead, 'rsHeadCore', {
      skipSet: spreaderYaw ? new Set([spreaderYaw]) : new Set(),
    }),
  );
  if (spreaderYaw) {
    const beamMerged = mergeSubtreeByPbr(spreaderYaw, 'rsSpreaderBeam');
    beamMerged.scale.set(1.0, 1.0, 12.4 / 6.12);
    beamMerged.position.set(0, spreaderYaw.position.y, 0);
    headTemp.add(beamMerged);
  }
  headNode.add(mergePivotSingleMesh(headTemp, 'rsSpreaderUnified'));

  const jawMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.45, metalness: 0.58 });
  const jawGeo = new THREE.BoxGeometry(2.58, 0.72, 0.42);
  const leftClamp = new THREE.Mesh(jawGeo, jawMat);
  leftClamp.name = 'rsLeftClamp';
  leftClamp.position.set(0, -1.32, -6.08);
  leftClamp.castShadow = true;
  leftClamp.receiveShadow = true;
  const rightClamp = new THREE.Mesh(jawGeo, jawMat);
  rightClamp.name = 'rsRightClamp';
  rightClamp.position.set(0, -1.32, 6.08);
  rightClamp.castShadow = true;
  rightClamp.receiveShadow = true;
  headNode.add(leftClamp, rightClamp);
  slideNode.add(headNode);

  const darkHyd = new THREE.MeshStandardMaterial({ color: 0x25313d, roughness: 0.48, metalness: 0.52 });
  const chromeHyd = new THREE.MeshStandardMaterial({ color: 0xc6d1d8, roughness: 0.18, metalness: 0.85 });
  const barrelGeo = new THREE.CylinderGeometry(0.24, 0.24, 3.0, 14);
  const rodGeo = new THREE.CylinderGeometry(0.13, 0.13, 1.0, 14);

  for (const [name, z] of [
    ['rsHydLeft', -0.67],
    ['rsHydRight', 0.67],
  ]) {
    const hyd = new THREE.Group();
    hyd.name = name;
    hyd.position.set(2.73 + CHASSIS_SHIFT_X, 1.82, z);
    const barrel = new THREE.Mesh(barrelGeo, darkHyd);
    barrel.position.set(0, 1.5, 0);
    barrel.castShadow = true;
    const rod = new THREE.Mesh(rodGeo, chromeHyd);
    rod.name = `${name}_rod`;
    rod.position.set(0, 3.0, 0);
    hyd.add(barrel, rod);
    root.add(hyd);
  }

  return root;
}

function buildNormalizedShipHull() {
  // Modern deep dark-navy ULCV hull + crisp white multi-tier bridge/mast/radomes
  const src = createShip({ detail: 'low', cargo: false, hullColor: 0x0f1f38, deckColor: 0x223349 });
  src.scale.setScalar(1);

  const matUpperHull = new THREE.MeshStandardMaterial({ color: 0x0f1f38, roughness: 0.44, metalness: 0.34 });
  const matLowerHull = new THREE.MeshStandardMaterial({ color: 0x18273c, roughness: 0.62, metalness: 0.22 });
  const matWaterline = new THREE.MeshStandardMaterial({ color: 0x6e1b24, roughness: 0.55, metalness: 0.14 });
  const matDeck = new THREE.MeshStandardMaterial({ color: 0x223349, roughness: 0.78, metalness: 0.12 });
  const matDeckGray = new THREE.MeshStandardMaterial({ color: 0x5e6e80, roughness: 0.58, metalness: 0.28 });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.42, metalness: 0.12 });
  const matRoofSlate = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.12 });
  const matFunnel = new THREE.MeshStandardMaterial({ color: 0x0a4595, roughness: 0.4, metalness: 0.28 });
  const matDarkCap = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.38 });
  const matLifeboat = new THREE.MeshStandardMaterial({ color: 0xe55a2b, roughness: 0.38, metalness: 0.12 });

  src.traverse((obj) => {
    if (!obj.isMesh) return;
    const n = obj.name || '';
    if (n.includes('Red painted upper shell') || n.includes('Curved red bow bulwark')) {
      obj.material = matUpperHull;
    } else if (n.includes('Grey underwater shell') || n.includes('Keel closure') || n.includes('Rounded bulbous bow')) {
      obj.material = matLowerHull;
    } else if (n.includes('Dark boot-top waterline band')) {
      obj.material = matWaterline;
    } else if (n.includes('Continuous weather deck')) {
      obj.material = matDeck;
    } else if (n.includes('Foredeck steel breakwater') || n.includes('Anchor winch base')) {
      obj.material = matDeckGray;
    } else if (
      n.includes('Lower machinery deck') ||
      n.includes('Deck house main block') ||
      n.includes('Bridge deck and wings') ||
      n.includes('Navigating bridge cabin') ||
      n.includes('Wing console') ||
      n.includes('Roof white perimeter') ||
      n.includes('Navigation radome') ||
      n.includes('White tubular mast') ||
      n.includes('Mast crossbar') ||
      n.includes('Radar horizontal antenna') ||
      n.includes('Bow mast') ||
      n.includes('Bow signal bar')
    ) {
      obj.material = matWhite;
    } else if (n.includes('Bridge flat roof') || n.includes('Radar platform')) {
      obj.material = matRoofSlate;
    } else if (n.includes('Uptake / funnel trunk')) {
      obj.material = matFunnel;
    } else if (n.includes('Funnel cap')) {
      obj.material = matDarkCap;
    } else if (n.includes('Lifeboat moulded enclosure')) {
      obj.material = matLifeboat;
    }
  });

  const house = src.getObjectByName('Aft-midship superstructure');
  const skipSet = new Set();
  if (house) {
    // Shift aft & keep bridge roof + mast strictly below hoisted TIAN-2026 bottom (13.355m) at 68.4%
    house.position.x = -54.0;
    house.scale.set(0.76, 0.42, 0.88);
    const mast = house.getObjectByName('Navigation mast');
    if (mast) {
      mast.scale.y = 0.58;
      skipSet.add(mast);
    }
    src.updateMatrixWorld(true);
    const hb = new THREE.Box3().setFromObject(house);
    const scaledMaxY = hb.max.y * 0.98;
    console.log(
      'Ship superstructure scaled Z span:',
      +(hb.min.x * 0.56).toFixed(2),
      '..',
      +(hb.max.x * 0.56).toFixed(2),
      'maxY:',
      +scaledMaxY.toFixed(2),
    );
    if (scaledMaxY > 12.9) {
      throw new Error(`Ship maxY ${scaledMaxY.toFixed(2)}m exceeds 12.9m gantry clearance`);
    }
  }
  src.updateMatrixWorld(true);

  const merged = mergeSubtreeByPbr(src, 'shipHull', {
    skipSet,
  });
  // Keep navigation mast + radar mounted cleanly under `merged` matching house scale (<= 12.9m)
  if (house) {
    const mast = house.getObjectByName('Navigation mast');
    if (mast) {
      const mastOrigin = new THREE.Vector3();
      mast.getWorldPosition(mastOrigin);
      const mastMerged = mergeSubtreeByPbr(mast, 'shipMast');
      mastMerged.scale.set(0.76, 0.35, 0.88);
      mastMerged.position.copy(mastOrigin);
      merged.add(mastMerged);
    }
  }
  const root = new THREE.Group();
  root.name = 'container-ship';
  merged.scale.set(0.56, 0.98, 0.85);
  merged.rotation.y = -Math.PI * 0.5;
  root.add(merged);
  return root;
}

function buildNormalizedCargoJet() {
  // Sleek modern pearl-white wide-body freighter (747-8F / 777F editorial aesthetic)
  const src = createAirplane({ color: 0xeef2f6 });
  src.updateMatrixWorld(true);

  const matFuselage = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.34, metalness: 0.24 });
  const matWing = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.3 });
  const matTail = new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.38, metalness: 0.28 });
  const matNacelle = new THREE.MeshStandardMaterial({ color: 0xe4eaf1, roughness: 0.34, metalness: 0.32 });
  const matIntake = new THREE.MeshStandardMaterial({ color: 0xa8b5c4, roughness: 0.24, metalness: 0.78 });
  const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.14, metalness: 0.62 });
  const matFan = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.68, side: THREE.DoubleSide });
  const matPinstripeOrange = new THREE.MeshStandardMaterial({ color: 0xe55a2b, roughness: 0.36, metalness: 0.18 });
  const matPinstripeNavy = new THREE.MeshStandardMaterial({ color: 0x173a6e, roughness: 0.38, metalness: 0.25 });
  const matSeam = new THREE.MeshStandardMaterial({ color: 0x7c8ca1, roughness: 0.45, metalness: 0.42 });
  const matTipAccent = new THREE.MeshStandardMaterial({ color: 0x3b76b8, roughness: 0.36, metalness: 0.25 });

  src.traverse((obj) => {
    if (!obj.isMesh) return;
    const n = obj.name || '';
    if (n.includes('Fuselage')) obj.material = matFuselage;
    else if (n.includes('Main swept wing')) obj.material = matWing;
    else if (n.includes('Horizontal stabilizer') || n.includes('Vertical stabilizer')) obj.material = matTail;
    else if (n.includes('Painted nacelle') || n.includes('Pylon skin')) obj.material = matNacelle;
    else if (n.includes('Metal intake') || n.includes('Rear jet exhaust')) obj.material = matIntake;
    else if (
      n.includes('Intake throat') ||
      n.includes('Rear exhaust centre cone') ||
      n.includes('Shadowed fan bulkhead') ||
      n.includes('Spinner nose')
    ) obj.material = matDarkMetal;
    else if (n.includes('Forward windscreen') || n.includes('Cockpit side glazing')) obj.material = matGlass;
    else if (n.includes('Turbofan blade')) obj.material = matFan;
  });

  // Match fuselage elliptical loft stations from airplane.js for conformed pinstripes & seams
  const fStations = [
    [-35, 0.025, 0.025, 0.12], [-34.3, 0.18, 0.26, 0.22], [-33, 0.5, 0.66, 0.3], [-31, 0.95, 1.13, 0.3],
    [-28.3, 1.55, 1.72, 0.23], [-25, 2.35, 2.46, 0.1], [-21.3, 2.97, 3.12, 0],
    [-16, 3.22, 3.25, 0], [-9, 3.24, 3.25, 0], [4, 3.24, 3.25, 0], [16, 3.25, 3.25, 0],
    [22, 3.22, 3.22, 0.01], [25, 3.13, 3.05, 0.05], [27.2, 2.92, 2.75, 0.08],
    [29.3, 2.65, 2.36, 0.08], [31.2, 2.3, 1.83, 0.04],
  ];
  function fuseSection(x) {
    let i = fStations.length - 2;
    for (let j = 0; j < fStations.length - 1; j++) if (x <= fStations[j + 1][0]) { i = j; break; }
    const a = fStations[i];
    const b = fStations[i + 1];
    const t = THREE.MathUtils.clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
    return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t);
  }
  function addConformedRibbon(name, xStart, xEnd, steps, theta, halfWidthRad, offset, mat) {
    const verts = [];
    const indices = [];
    for (let i = 0; i <= steps; i++) {
      const x = xStart + ((xEnd - xStart) * i) / steps;
      const [ry, rz, yOff] = fuseSection(x);
      for (const dt of [-halfWidthRad, halfWidthRad]) {
        const th = theta + dt;
        verts.push(x, yOff + (ry + offset) * Math.cos(th), (rz + offset) * Math.sin(th));
      }
      if (i < steps) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    src.add(m);
  }

  // Razor-thin dorsal hairline seam + dual orange/navy cheatline pinstripes along curved pearl fuselage
  addConformedRibbon('Dorsal hairline seam', -26, 26, 40, 0, 0.025, 0.04, matSeam);
  for (const s of [-1, 1]) {
    addConformedRibbon(`Pinstripe orange ${s}`, -24, 26.5, 44, s * 0.56, 0.045, 0.05, matPinstripeOrange);
    addConformedRibbon(`Pinstripe navy ${s}`, -24, 26.5, 44, s * 0.67, 0.036, 0.05, matPinstripeNavy);
  }

  // Match airfoil wing stations from airplane.js for conformed leading-edge strip, flap hinge line & flap canoes
  const wStations = [
    [2.5, 9, -13, -0.5, 0.135, 0.025],
    [7, 6, -12.6, -0.8, 0.125, 0.025],
    [15, 1.8, -13.5, -0.45, 0.105, 0.023],
    [24, -4.2, -14.6, 0.3, 0.086, 0.018],
    [31.8, -10.5, -16.2, 1.15, 0.07, 0.013],
    [32.5, -12.3, -16.8, 1.45, 0.06, 0.012],
  ];
  function interpWing(z) {
    for (let i = 0; i < wStations.length - 1; i++) {
      if (z <= wStations[i + 1][0]) {
        const a = wStations[i];
        const b = wStations[i + 1];
        const t = (z - a[0]) / (b[0] - a[0]);
        return a.map((v, k) => v + (b[k] - v) * t);
      }
    }
    return wStations.at(-1);
  }
  function wingTop(st, f, sgn = 1) {
    const [z, lead, trail, y, thick, camber] = st;
    const c = lead - trail;
    const yt = 5 * thick * c * (0.2969 * Math.sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f ** 3 - 0.1036 * f ** 4);
    return [lead - c * f, y + camber * c * 4 * f * (1 - f) + sgn * yt, z];
  }
  function addWingBand(name, z0, z1, f0, f1, side, offset, mat) {
    const steps = 20;
    const verts = [];
    const indices = [];
    for (let i = 0; i <= steps; i++) {
      const z = z0 + ((z1 - z0) * i) / steps;
      const st = interpWing(z);
      const p0 = wingTop(st, f0, 1);
      const p1 = wingTop(st, f1, 1);
      verts.push(p0[0], p0[1] + offset, p0[2] * side, p1[0], p1[1] + offset, p1[2] * side);
      if (i < steps) {
        const a = i * 2;
        if (side > 0) indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        else indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    src.add(m);
  }

  for (const s of [-1, 1]) {
    // Subtle dark leading-edge contrast + trailing flap-hinge panel line + thin cobalt tip accent
    addWingBand(`Wing leading strip ${s}`, 3.5, 31.8, 0.0, 0.055, s, 0.06, matSeam);
    addWingBand(`Wing flap seam ${s}`, 3.5, 31.2, 0.72, 0.735, s, 0.05, matSeam);
    addWingBand(`Wing tip accent ${s}`, 31.2, 32.5, 0.0, 1.0, s, 0.05, matTipAccent);

    // 4 sleek flap-track canoe fairings positioned cleanly along wing trailing edge
    for (const fz of [8.2, 14.5, 20.4, 26.2]) {
      const st = interpWing(fz);
      const p = wingTop(st, 0.92, -1);
      const canoe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.56), matSeam);
      canoe.position.set(p[0] - 0.5, p[1] - 0.16, p[2] * s);
      src.add(canoe);
    }

    // Sleek horizontal tailplane tip accent
    const tCap = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 0.95), matTipAccent);
    tCap.position.set(-32.5, 1.85, s * 10.1);
    src.add(tCap);
  }

  // Razor-thin vertical tailfin cobalt & orange trailing edge accents
  const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.65, 12.2, 0.52), matTipAccent);
  finEdge.rotation.z = -0.34;
  finEdge.position.set(-33.4, 8.2, 0);
  src.add(finEdge);
  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.72, 0.56), matPinstripeOrange);
  finStripe.position.set(-32.5, 13.85, 0);
  src.add(finStripe);

  src.updateMatrixWorld(true);

  const fanPivots = [];
  for (let i = 1; i <= 4; i++) {
    const f = src.getObjectByName(`Fan spinning pivot ${i}`);
    if (f) fanPivots.push(f);
  }

  const root = new THREE.Group();
  root.name = 'cargo-jet';

  const body = mergeSubtreeByPbr(src, 'jetBody', {
    skipSet: new Set(fanPivots),
  });
  root.add(body);

  fanPivots.forEach((fp, idx) => {
    const pos = new THREE.Vector3();
    fp.getWorldPosition(pos);
    const mergedFan = mergeSubtreeByPbr(fp, `fanPivot${idx + 1}`);
    mergedFan.position.copy(pos);
    root.add(mergedFan);
  });

  return root;
}

async function main() {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
  const manifestPath = path.join(OUT_DIR, 'manifest.json');
  let results = [];

  if (onlyArg === 'stacker') {
    const rsRes = await exportGlb('reach-stacker.glb', buildNormalizedReachStacker());
    if (fs.existsSync(manifestPath)) {
      const existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      existing.version = '2.6.0';
      existing.metrics = (existing.metrics || []).map((m) => (m.file === 'reach-stacker.glb' ? rsRes : m));
      fs.writeFileSync(manifestPath, JSON.stringify(existing, null, 2));
      results = existing.metrics;
    } else {
      results = [rsRes];
    }
  } else if (onlyArg === 'v26') {
    const updated = [
      await exportGlb('reach-stacker.glb', buildNormalizedReachStacker()),
      await exportGlb('container-ship.glb', buildNormalizedShipHull()),
      await exportGlb('cargo-jet.glb', buildNormalizedCargoJet()),
    ];
    if (fs.existsSync(manifestPath)) {
      const existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      existing.version = '2.6.0';
      const byFile = new Map((existing.metrics || []).map((m) => [m.file, m]));
      for (const r of updated) byFile.set(r.file, r);
      const order = [
        'hero-container.glb',
        'semi-truck-cab.glb',
        'semi-truck-trailer.glb',
        'reach-stacker.glb',
        'container-ship.glb',
        'cargo-jet.glb',
      ];
      existing.metrics = order.map((f) => byFile.get(f)).filter(Boolean);
      fs.writeFileSync(manifestPath, JSON.stringify(existing, null, 2));
      results = existing.metrics;
    } else {
      results = updated;
    }
  } else if (onlyArg === 'jet') {
    const jetRes = await exportGlb('cargo-jet.glb', buildNormalizedCargoJet());
    if (fs.existsSync(manifestPath)) {
      const existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      existing.version = '2.5.0';
      existing.metrics = (existing.metrics || []).map((m) => (m.file === 'cargo-jet.glb' ? jetRes : m));
      if (!existing.metrics.some((m) => m.file === 'cargo-jet.glb')) existing.metrics.push(jetRes);
      fs.writeFileSync(manifestPath, JSON.stringify(existing, null, 2));
      results = existing.metrics;
    } else {
      results = [jetRes];
    }
  } else {
    results.push(await exportGlb('hero-container.glb', buildNormalizedHeroContainer()));
    results.push(await exportGlb('semi-truck-cab.glb', buildNormalizedTruckCab()));
    results.push(await exportGlb('semi-truck-trailer.glb', buildNormalizedTruckTrailer()));
    results.push(await exportGlb('reach-stacker.glb', buildNormalizedReachStacker()));
    results.push(await exportGlb('container-ship.glb', buildNormalizedShipHull()));
    results.push(await exportGlb('cargo-jet.glb', buildNormalizedCargoJet()));

    const manifest = {
      version: '2.5.0',
      source: 'src/3d-item/models/*.js (ISC license, original procedural Three.js geometry)',
      models: {
        heroContainer: './assets/models/hero-container.glb',
        semiTruckCab: './assets/models/semi-truck-cab.glb',
        semiTruckTrailer: './assets/models/semi-truck-trailer.glb',
        reachStacker: './assets/models/reach-stacker.glb',
        containerShip: './assets/models/container-ship.glb',
        cargoPlane: './assets/models/cargo-jet.glb',
      },
      metrics: results,
    };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }
  console.table(
    results.map((r) => ({
      file: r.file,
      kb: +(r.bytes / 1024).toFixed(1),
      meshes: r.meshes,
      tris: r.tris,
      size: r.size.join('x'),
      minY: r.min[1],
      maxY: r.max[1],
    })),
  );
  console.log('Total GLB payload KB:', +(results.reduce((a, b) => a + b.bytes, 0) / 1024).toFixed(1));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
