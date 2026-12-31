import * as THREE from 'three';
import {
  CONT_H,
  CONT_L,
  CONT_W,
  CURVE_START_X,
  KINGPIN_TO_CONT,
  ROAD_X,
  SHIP_SLOT_LOCAL_Z,
  SHIP_SLOT_Y,
  TRAILER_DECK_Y,
  TURN_R,
  Z_QUAY_EDGE,
  Z_TRUCK_CONT_STOP,
} from '../engine/voyageTimeline';
import { createCloudMaterial } from './cloudShader';
import {
  createCargoJetTextures,
  createDeckStencilTexture,
  createGantryLatticeTexture,
  createGenericCorrugatedTexture,
  createHazardTexture,
  createHeroContainerTextures,
  createHeroStencilOverlays,
  createHighwayTileTexture,
  createJetWingDecalTexture,
  createJunctionChevronTexture,
  createQuayConcreteTexture,
  createWheelRimTexture,
} from './textures';

const tmpObj = new THREE.Object3D();

function packBoxes(
  specs: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }>,
  mat: THREE.Material,
  castShadow = false,
  receiveShadow = false,
): THREE.InstancedMesh {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const inst = new THREE.InstancedMesh(geo, mat, specs.length);
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  specs.forEach((b, i) => {
    tmpObj.position.set(b.x, b.y, b.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(b.sx, b.sy, b.sz);
    tmpObj.updateMatrix();
    inst.setMatrixAt(i, tmpObj.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

export interface HeroContainerRig {
  group: THREE.Group;
  applyGlb: (gltfScene: THREE.Group) => void;
}

export function buildHeroContainer(): HeroContainerRig {
  const group = new THREE.Group();
  const meshSlot = new THREE.Group();
  group.add(meshSlot);
  const tex = createHeroContainerTextures('TIAN-2026');

  const sideMat = new THREE.MeshStandardMaterial({
    map: tex.side,
    bumpMap: tex.bump,
    bumpScale: 0.08,
    roughnessMap: tex.roughness,
    roughness: 0.56,
    metalness: 0.34,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    map: tex.door,
    roughness: 0.48,
    metalness: 0.38,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.roof,
    bumpMap: tex.bump,
    bumpScale: 0.05,
    roughness: 0.56,
    metalness: 0.3,
  });
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x3b2116, roughness: 0.85 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(CONT_L, CONT_H, CONT_W), [
    doorMat,
    doorMat,
    roofMat,
    bottomMat,
    sideMat,
    sideMat,
  ]);
  box.castShadow = true;
  box.receiveShadow = true;
  meshSlot.add(box);

  const castMat = new THREE.MeshStandardMaterial({ color: 0x4b1d0d, metalness: 0.72, roughness: 0.3 });
  const specs: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        specs.push({
          x: sx * (CONT_L * 0.5 - 0.1),
          y: sy * (CONT_H * 0.5 - 0.1),
          z: sz * (CONT_W * 0.5 - 0.1),
          sx: 0.3,
          sy: 0.3,
          sz: 0.3,
        });
      }
    }
  }
  meshSlot.add(packBoxes(specs, castMat));

  // Crisp transparent ISO stencil overlays activated when GLB folded-steel shell replaces box textures
  const decalGroup = new THREE.Group();
  decalGroup.visible = false;
  const stencils = createHeroStencilOverlays('TIAN-2026');
  const sideDecalMat = new THREE.MeshBasicMaterial({
    map: stencils.side,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const roofDecalMat = new THREE.MeshBasicMaterial({
    map: stencils.roof,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const sideGeo = new THREE.PlaneGeometry(CONT_L * 0.96, CONT_H * 0.88);
  const frontDecal = new THREE.Mesh(sideGeo, sideDecalMat);
  frontDecal.position.z = CONT_W * 0.5 + 0.015;
  const backDecal = new THREE.Mesh(sideGeo, sideDecalMat);
  backDecal.position.z = -(CONT_W * 0.5 + 0.015);
  backDecal.rotation.y = Math.PI;
  const roofDecal = new THREE.Mesh(new THREE.PlaneGeometry(CONT_L * 0.96, CONT_W * 0.92), roofDecalMat);
  roofDecal.position.y = CONT_H * 0.5 + 0.015;
  roofDecal.rotation.x = -Math.PI * 0.5;
  decalGroup.add(frontDecal, backDecal, roofDecal);
  group.add(decalGroup);

  return {
    group,
    applyGlb(gltfScene: THREE.Group) {
      meshSlot.clear();
      meshSlot.add(gltfScene);
      decalGroup.visible = true;
    },
  };
}

export function buildYardStacks(): { group: THREE.Group; setOpacity: (o: number) => void } {
  const group = new THREE.Group();
  const palette = [0x132b4d, 0x1d5686, 0x16395f, 0xd95427, 0x1a6e7a, 0xe8eef5, 0x334e68, 0x8f2d3a];
  const cols = 4;
  const rows = 5;
  const depths = 2;
  const count = cols * rows * depths + 1;
  const corr = createGenericCorrugatedTexture();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: corr.map,
    bumpMap: corr.bump,
    bumpScale: 0.06,
    roughness: 0.52,
    metalness: 0.3,
    transparent: true,
    opacity: 1,
  });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CONT_W + 0.1, CONT_H, CONT_L * 0.65), mat, count);
  mesh.receiveShadow = true;

  const color = new THREE.Color();
  let i = 0;
  for (let c = 0; c < cols; c++) {
    const stackH = c === 0 ? 4 : c === 3 ? 5 : 3 + (c % 2);
    for (let r = 0; r < rows; r++) {
      for (let d = 0; d < depths; d++) {
        if (r >= stackH) {
          tmpObj.scale.set(0, 0, 0);
        } else {
          tmpObj.scale.set(1, 1, 1);
          tmpObj.position.set(
            5.8 + c * (CONT_W + 0.35),
            CONT_H * 0.5 + r * (CONT_H + 0.06),
            -2.2 - d * (CONT_L * 0.72),
          );
          tmpObj.rotation.set(0, 0, 0);
        }
        tmpObj.updateMatrix();
        mesh.setMatrixAt(i, tmpObj.matrix);
        color.setHex(palette[(c * 3 + r * 2 + d) % palette.length]);
        mesh.setColorAt(i, color);
        i++;
      }
    }
  }
  // Row-0 navy pedestal container seated directly beneath TIAN-2026 pickup slot
  tmpObj.position.set(2.6, CONT_H * 0.5, 0);
  tmpObj.rotation.set(0, 0, 0);
  tmpObj.scale.set(1, 1, 1);
  tmpObj.updateMatrix();
  mesh.setMatrixAt(i, tmpObj.matrix);
  color.setHex(0x16395f);
  mesh.setColorAt(i, color);

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  group.add(mesh);

  return {
    group,
    setOpacity(o: number) {
      mat.opacity = o;
      group.visible = o > 0.01;
    },
  };
}

export interface ReachStackerRig {
  root: THREE.Group;
  boomPivot: THREE.Group;
  spreaderGroup: THREE.Group;
  leftClamp: THREE.Mesh;
  rightClamp: THREE.Mesh;
  updatePose: (liftY: number, spreaderOpen: number) => void;
  setWheelSpin: (angle: number) => void;
  setOpacity: (o: number) => void;
  applyGlb: (gltfScene: THREE.Group) => void;
}

export function buildReachStacker(): ReachStackerRig {
  const root = new THREE.Group();
  const hazardTex = createHazardTexture();
  const rimTex = createWheelRimTexture();

  const mats: THREE.Material[] = [];
  const makeMat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ ...params, transparent: true, opacity: 1 });
    mats.push(m);
    return m;
  };

  const cobalt = makeMat({ color: 0x1682a3, roughness: 0.36, metalness: 0.42 });
  const darkSteel = makeMat({ color: 0x202938, roughness: 0.42, metalness: 0.62 });
  const tireMat = makeMat({ color: 0x141820, roughness: 0.9, metalness: 0.06 });
  const rimMat = makeMat({ map: rimTex, roughness: 0.28, metalness: 0.72 });
  const glassMat = makeMat({ color: 0x1f3652, roughness: 0.08, metalness: 0.85 });
  const hazardMat = makeMat({ map: hazardTex, roughness: 0.42, metalness: 0.22 });
  const chromeMat = makeMat({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.95 });
  const beaconMat = makeMat({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7 });

  const body = new THREE.Group();
  body.position.set(-7.6, 0, 0);
  root.add(body);

  // Sculpted sloped Reach-Stacker hull via ExtrudeGeometry (industrial wedge counterweight profile!)
  const hullProfile = new THREE.Shape();
  hullProfile.moveTo(-4.1, 1.05);
  hullProfile.lineTo(3.5, 1.05);
  hullProfile.lineTo(3.8, 2.0);
  hullProfile.lineTo(2.4, 2.55);
  hullProfile.lineTo(-1.1, 2.65);
  hullProfile.lineTo(-3.8, 3.25);
  hullProfile.lineTo(-4.5, 2.45);
  hullProfile.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullProfile, {
    depth: 3.1,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  hullGeo.translate(0, 0, -1.55);
  const hullMesh = new THREE.Mesh(hullGeo, cobalt);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  body.add(hullMesh);

  // Sloped industrial counterweight + panoramic operator cab
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 3.16), darkSteel);
  counter.position.set(-3.2, 1.9, 0);
  body.add(counter);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.95, 2.1), cobalt);
  cab.position.set(1.0, 3.35, 0);
  body.add(cab);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.56, 1.25, 1.88), glassMat);
  cabGlass.position.set(1.06, 3.55, 0);
  body.add(cabGlass);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.2, 3.36), makeMat({ color: 0xd95427, roughness: 0.42 }));
  stripe.position.set(0.15, 1.85, 0);
  body.add(stripe);

  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.24, 10), beaconMat);
  beacon.position.set(1.0, 4.46, 0);
  body.add(beacon);

  // Instanced planetary-hub industrial port tires & 10-lug rims (2 draw calls)
  const wheelGeo = new THREE.CylinderGeometry(1.18, 1.18, 0.72, 20);
  wheelGeo.rotateX(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.78, 18);
  rimGeo.rotateX(Math.PI * 0.5);
  const wheelCoords: [number, number][] = [
    [2.5, 1.55],
    [2.5, -1.55],
    [-2.4, 1.48],
    [-2.4, -1.48],
  ];
  const tiresInst = new THREE.InstancedMesh(wheelGeo, tireMat, 4);
  const rimsInst = new THREE.InstancedMesh(rimGeo, rimMat, 4);
  wheelCoords.forEach(([wx, wz], i) => {
    tmpObj.position.set(wx, 1.18, wz);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    tiresInst.setMatrixAt(i, tmpObj.matrix);
    rimsInst.setMatrixAt(i, tmpObj.matrix);
  });
  tiresInst.instanceMatrix.needsUpdate = true;
  rimsInst.instanceMatrix.needsUpdate = true;
  body.add(tiresInst, rimsInst);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(11.8, 5.4),
    makeMat({ color: 0x0b1628, opacity: 0.22, roughness: 1, depthWrite: false }),
  );
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.set(0, 0.02, 0);
  body.add(shadowPlane);

  const boomPivot = new THREE.Group();
  boomPivot.position.set(-10.1, 3.1, 0);
  root.add(boomPivot);

  boomPivot.add(
    packBoxes(
      [
        { x: 4.1, y: 0, z: 0, sx: 8.5, sy: 0.96, sz: 1.02 },
        { x: 7.2, y: 0, z: 0, sx: 6.8, sy: 0.7, sz: 0.76 },
      ],
      darkSteel,
      true,
      false,
    ),
  );

  // Twin chrome hydraulic lift cylinders
  [-0.58, 0.58].forEach((pz) => {
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 10), chromeMat);
    piston.position.set(3.2, -1.25, pz);
    piston.rotation.z = -0.78;
    boomPivot.add(piston);
  });

  const spreaderGroup = new THREE.Group();
  root.add(spreaderGroup);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.75, 1.7), darkSteel);
  head.position.set(0, 0.85, 0);
  spreaderGroup.add(head);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, CONT_L + 0.2), hazardMat);
  beam.position.set(0, 0.22, 0);
  spreaderGroup.add(beam);

  const clampGeo = new THREE.BoxGeometry(2.58, 0.65, 0.42);
  const leftClamp = new THREE.Mesh(clampGeo, darkSteel);
  leftClamp.position.set(0, -0.18, -(CONT_L * 0.5 - 0.12));
  spreaderGroup.add(leftClamp);
  const rightClamp = new THREE.Mesh(clampGeo, darkSteel);
  rightClamp.position.set(0, -0.18, CONT_L * 0.5 - 0.12);
  spreaderGroup.add(rightClamp);

  let glbMode = false;
  let glbBoom: THREE.Object3D | null = null;
  let glbSlide: THREE.Object3D | null = null;
  let glbHead: THREE.Object3D | null = null;
  let glbLeftClamp: THREE.Object3D | null = null;
  let glbRightClamp: THREE.Object3D | null = null;
  let glbHyds: Array<{ grp: THREE.Object3D; rod: THREE.Object3D | null; base: THREE.Vector3; side: number }> = [];
  let glbWheels: THREE.Object3D[] = [];
  let glbMatEntries: Array<{ mat: THREE.Material; baseOpacity: number; alwaysTransparent: boolean }> = [];
  const tmpEnd = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  return {
    root,
    boomPivot,
    spreaderGroup,
    leftClamp,
    rightClamp,
    updatePose(liftY: number, spreaderOpen: number) {
      const jawSpread = spreaderOpen * 0.72;
      if (glbMode && glbBoom && glbSlide && glbHead) {
        // Socket sits 1.27 m below the spreader-head origin in the source
        // model (spreader yaw -0.48 + socket -0.79); container top == socket
        // origin. The old 1.24 offset left the socket 4.76-4.97 cm below the
        // container roof and let the load clip the spreader.
        const headY = liftY + CONT_H * 0.5 + 1.27;
        const dx = 10.1;
        const dy = headY - 3.64;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const ext = Math.max(0, dist - 6.71);
        glbBoom.rotation.z = angle;
        glbSlide.position.x = 6.5 + ext;
        glbHead.rotation.z = -angle;
        if (glbLeftClamp) glbLeftClamp.position.z = -(6.08 + jawSpread);
        if (glbRightClamp) glbRightClamp.position.z = 6.08 + jawSpread;
        for (const h of glbHyds) {
          const lx = 4.25;
          const ly = -0.29;
          tmpEnd.set(
            -10.1 + Math.cos(angle) * lx - Math.sin(angle) * ly,
            3.64 + Math.sin(angle) * lx + Math.cos(angle) * ly,
            h.side * 0.67,
          );
          tmpDir.copy(tmpEnd).sub(h.base);
          const L = Math.max(0.5, tmpDir.length());
          h.grp.position.copy(h.base);
          h.grp.quaternion.setFromUnitVectors(upAxis, tmpDir.normalize());
          if (h.rod) {
            const prot = Math.max(0.12, L - 2.75);
            h.rod.scale.y = prot;
            h.rod.position.y = L - prot * 0.5;
          }
        }
        return;
      }

      const headY = liftY + CONT_H * 0.5;
      spreaderGroup.position.set(0, headY, 0);
      const dx = 10.1;
      const dy = headY + 0.85 - 3.1;
      boomPivot.rotation.z = Math.atan2(dy, dx);
      leftClamp.position.z = -(6.1 - 0.12 + jawSpread);
      rightClamp.position.z = 6.1 - 0.12 + jawSpread;
    },
    setOpacity(o: number) {
      root.visible = o > 0.01;
      if (glbMode) {
        const fading = o < 0.995;
        for (const e of glbMatEntries) {
          const m = e.mat as THREE.Material & { transparent: boolean; opacity: number; depthWrite: boolean };
          m.opacity = e.baseOpacity * o;
          m.transparent = e.alwaysTransparent || fading;
          m.depthWrite = !e.alwaysTransparent && !fading;
        }
        return;
      }
      for (const m of mats) m.opacity = o;
    },
    applyGlb(gltfScene: THREE.Group) {
      glbBoom = gltfScene.getObjectByName('rsBoomPivot') ?? null;
      glbSlide = gltfScene.getObjectByName('rsSlide') ?? null;
      glbHead = gltfScene.getObjectByName('rsSpreaderHead') ?? null;
      glbLeftClamp = gltfScene.getObjectByName('rsLeftClamp') ?? null;
      glbRightClamp = gltfScene.getObjectByName('rsRightClamp') ?? null;
      glbWheels = ['rsWheelFL', 'rsWheelFR', 'rsWheelRL', 'rsWheelRR']
        .map((n) => gltfScene.getObjectByName(n))
        .filter((x): x is THREE.Object3D => Boolean(x));
      const hl = gltfScene.getObjectByName('rsHydLeft');
      const hr = gltfScene.getObjectByName('rsHydRight');
      glbHyds = [];
      if (hl) glbHyds.push({ grp: hl, rod: hl.getObjectByName('rsHydLeft_rod') ?? null, base: hl.position.clone(), side: -1 });
      if (hr) glbHyds.push({ grp: hr, rod: hr.getObjectByName('rsHydRight_rod') ?? null, base: hr.position.clone(), side: 1 });
      if (!glbBoom || !glbSlide || !glbHead) throw new Error('Missing reach stacker rig');

      const matSet = new Set<THREE.Material>();
      gltfScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const ms = Array.isArray((obj as THREE.Mesh).material)
            ? ((obj as THREE.Mesh).material as THREE.Material[])
            : [(obj as THREE.Mesh).material as THREE.Material];
          ms.forEach((m) => matSet.add(m));
        }
      });
      glbMatEntries = Array.from(matSet).map((mat) => ({
        mat,
        baseOpacity: mat.opacity ?? 1,
        alwaysTransparent: Boolean(mat.transparent && (mat.opacity ?? 1) < 0.99),
      }));

      body.visible = false;
      boomPivot.visible = false;
      spreaderGroup.visible = false;
      root.add(gltfScene);
      glbMode = true;
    },
    setWheelSpin(angle: number) {
      if (glbMode) glbWheels.forEach((w) => { w.rotation.z = -angle; });
    },
  };
}

export interface SemiTruckRig {
  cabPivot: THREE.Group;
  trailerPivot: THREE.Group;
  updateWheels: (spin: number) => void;
  setDetailVisible: (sideView: boolean) => void;
  applyCabGlb: (gltfScene: THREE.Group) => void;
  applyTrailerGlb: (gltfScene: THREE.Group) => void;
}

export function buildSemiTruck(): SemiTruckRig {
  const cabPivot = new THREE.Group();
  const trailerPivot = new THREE.Group();
  const rimTex = createWheelRimTexture();

  const cabMat = new THREE.MeshStandardMaterial({ color: 0x263143, roughness: 0.28, metalness: 0.62 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: 0x151b26, roughness: 0.62, metalness: 0.42 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe8edf5, roughness: 0.16, metalness: 0.94 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1d3452, roughness: 0.06, metalness: 0.88 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x12161f, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ map: rimTex, roughness: 0.25, metalness: 0.78 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.8,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xd95427, roughness: 0.38 });

  // Sculpted aerodynamic European cab profile (Scania/Volvo inspired sloped windshield + roof fairing!)
  const cabShape = new THREE.Shape();
  cabShape.moveTo(1.1, 1.05);
  cabShape.lineTo(3.82, 1.05);
  cabShape.lineTo(3.86, 2.35);
  cabShape.lineTo(3.66, 3.5); // raked windshield
  cabShape.quadraticCurveTo(3.35, 3.96, 2.35, 4.18); // aero roof deflector
  cabShape.lineTo(1.15, 4.02);
  cabShape.lineTo(1.08, 1.05);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 2.36,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  cabGeo.translate(0, 0, -1.18);
  const cabMesh = new THREE.Mesh(cabGeo, cabMat);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  cabPivot.add(cabMesh);

  // Dark frame + bumper + multi-slat grille + wheel arches + mirrors (1 InstancedMesh!)
  cabPivot.add(
    packBoxes(
      [
        { x: 1.2, y: 0.88, z: 0, sx: 5.35, sy: 0.36, sz: 1.38 },
        { x: 3.88, y: 1.15, z: 0, sx: 0.24, sy: 0.44, sz: 2.52 },
        { x: 3.88, y: 1.72, z: 0, sx: 0.14, sy: 0.82, sz: 1.76 },
        { x: 2.85, y: 1.04, z: 1.16, sx: 1.24, sy: 0.16, sz: 0.38 },
        { x: 2.85, y: 1.04, z: -1.16, sx: 1.24, sy: 0.16, sz: 0.38 },
        { x: 3.38, y: 2.9, z: 1.38, sx: 0.22, sy: 0.56, sz: 0.12 },
        { x: 3.38, y: 2.9, z: -1.38, sx: 0.22, sy: 0.56, sz: 0.12 },
      ],
      darkTrim,
    ),
  );

  // Chrome fuel tank + exhaust stack accents + door handles (1 InstancedMesh)
  const chromeDetails = packBoxes(
    [
      { x: 1.25, y: 0.82, z: 0.98, sx: 1.55, sy: 0.52, sz: 0.56 },
      { x: 1.25, y: 0.82, z: -0.98, sx: 1.55, sy: 0.52, sz: 0.56 },
      { x: 0.98, y: 2.55, z: 1.16, sx: 0.16, sy: 2.65, sz: 0.16 },
      { x: 0.98, y: 2.55, z: -1.16, sx: 0.16, sy: 2.65, sz: 0.16 },
    ],
    chromeMat,
  );
  cabPivot.add(chromeDetails);

  // Orange livery cheatline + visor strip
  cabPivot.add(
    packBoxes(
      [
        { x: 2.45, y: 2.04, z: 0, sx: 2.75, sy: 0.15, sz: 2.56 },
        { x: 3.74, y: 3.48, z: 0, sx: 0.22, sy: 0.18, sz: 2.38 },
      ],
      accentMat,
    ),
  );

  // Raked windshield + side cab windows
  cabPivot.add(
    packBoxes(
      [
        { x: 3.75, y: 2.96, z: 0, sx: 0.14, sy: 0.92, sz: 2.18 },
        { x: 2.8, y: 2.96, z: 0, sx: 1.38, sy: 0.82, sz: 2.55 },
      ],
      glassMat,
    ),
  );

  const headlights = packBoxes(
    [
      { x: 3.92, y: 1.24, z: -0.94, sx: 0.16, sy: 0.2, sz: 0.36 },
      { x: 3.92, y: 1.24, z: 0.94, sx: 0.16, sy: 0.2, sz: 0.36 },
    ],
    lightMat,
  );
  cabPivot.add(headlights);

  const fifthWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.18, 12), darkTrim);
  fifthWheel.position.set(0, 1.16, 0);
  cabPivot.add(fifthWheel);

  const cabTireGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 16);
  cabTireGeo.rotateX(Math.PI * 0.5);
  const cabHubGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.42, 16);
  cabHubGeo.rotateX(Math.PI * 0.5);
  const cabWheelPos: [number, number][] = [
    [2.85, 1.12],
    [2.85, -1.12],
    [-0.25, 1.12],
    [-0.25, -1.12],
  ];
  const cabTires = new THREE.InstancedMesh(cabTireGeo, tireMat, 4);
  const cabHubs = new THREE.InstancedMesh(cabHubGeo, rimMat, 4);
  cabPivot.add(cabTires, cabHubs);

  const bed = packBoxes(
    [
      { x: -KINGPIN_TO_CONT, y: TRAILER_DECK_Y - 0.16, z: 0, sx: CONT_L + 0.35, sy: 0.32, sz: CONT_W - 0.1 },
      { x: -KINGPIN_TO_CONT, y: TRAILER_DECK_Y - 0.04, z: -1.12, sx: CONT_L + 0.2, sy: 0.16, sz: 0.14 },
      { x: -KINGPIN_TO_CONT, y: TRAILER_DECK_Y - 0.04, z: 1.12, sx: CONT_L + 0.2, sy: 0.16, sz: 0.14 },
    ],
    darkTrim,
    true,
    true,
  );
  trailerPivot.add(bed);

  const lockSpecs: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      lockSpecs.push({
        x: -KINGPIN_TO_CONT + sx * (CONT_L * 0.46),
        y: TRAILER_DECK_Y + 0.02,
        z: sz * (CONT_W * 0.44),
        sx: 0.32,
        sy: 0.12,
        sz: 0.32,
      });
    }
  }
  trailerPivot.add(packBoxes(lockSpecs, accentMat));

  const trTireGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.36, 16);
  trTireGeo.rotateX(Math.PI * 0.5);
  const trHubGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.4, 16);
  trHubGeo.rotateX(Math.PI * 0.5);
  const trWheelPos: [number, number][] = [];
  [-7.5, -8.85, -10.2].forEach((x) => {
    trWheelPos.push([x, 1.12], [x, -1.12]);
  });
  const trTires = new THREE.InstancedMesh(trTireGeo, tireMat, 6);
  const trHubs = new THREE.InstancedMesh(trHubGeo, rimMat, 6);
  trailerPivot.add(trTires, trHubs);

  const cabSlot = new THREE.Group();
  const trailerSlot = new THREE.Group();
  cabPivot.add(cabSlot);
  trailerPivot.add(trailerSlot);

  const cabShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.0),
    new THREE.MeshBasicMaterial({ color: 0x0b1628, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  cabShadow.rotation.x = -Math.PI * 0.5;
  cabShadow.position.set(1.8, 0.03, 0);
  cabPivot.add(cabShadow);

  const trShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(CONT_L + 1.2, 3.0),
    new THREE.MeshBasicMaterial({ color: 0x0b1628, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  trShadow.rotation.x = -Math.PI * 0.5;
  trShadow.position.set(-KINGPIN_TO_CONT, 0.03, 0);
  trailerPivot.add(trShadow);

  // Move procedural cab & trailer children into swappable slots while keeping ground shadows persistent
  const cabChildren = cabPivot.children.filter((c) => c !== cabSlot && c !== cabShadow);
  cabChildren.forEach((c) => cabSlot.add(c));
  const trChildren = trailerPivot.children.filter((c) => c !== trailerSlot && c !== trShadow);
  trChildren.forEach((c) => trailerSlot.add(c));

  let cabGlbWheels: THREE.Object3D[] = [];
  let trGlbWheels: THREE.Object3D[] = [];
  let cabGlbLoaded = false;
  let trGlbLoaded = false;

  const updateWheels = (spin: number) => {
    if (cabGlbLoaded) {
      cabGlbWheels.forEach((w) => {
        w.rotation.z = -spin;
      });
    } else {
      tmpObj.rotation.set(0, 0, -spin);
      tmpObj.scale.set(1, 1, 1);
      for (let i = 0; i < cabWheelPos.length; i++) {
        const [x, z] = cabWheelPos[i];
        tmpObj.position.set(x, 0.52, z);
        tmpObj.updateMatrix();
        cabTires.setMatrixAt(i, tmpObj.matrix);
        cabHubs.setMatrixAt(i, tmpObj.matrix);
      }
      cabTires.instanceMatrix.needsUpdate = true;
      cabHubs.instanceMatrix.needsUpdate = true;
    }

    if (trGlbLoaded) {
      trGlbWheels.forEach((w) => {
        w.rotation.z = -spin;
      });
    } else {
      tmpObj.rotation.set(0, 0, -spin);
      tmpObj.scale.set(1, 1, 1);
      for (let i = 0; i < trWheelPos.length; i++) {
        const [x, z] = trWheelPos[i];
        tmpObj.position.set(x, 0.5, z);
        tmpObj.updateMatrix();
        trTires.setMatrixAt(i, tmpObj.matrix);
        trHubs.setMatrixAt(i, tmpObj.matrix);
      }
      trTires.instanceMatrix.needsUpdate = true;
      trHubs.instanceMatrix.needsUpdate = true;
    }
  };
  updateWheels(0);

  return {
    cabPivot,
    trailerPivot,
    updateWheels,
    setDetailVisible(sideView: boolean) {
      if (!cabGlbLoaded) {
        cabHubs.visible = sideView;
        fifthWheel.visible = sideView;
        chromeDetails.visible = sideView;
        headlights.visible = sideView;
      }
      if (!trGlbLoaded) {
        trHubs.visible = sideView;
      }
      cabShadow.visible = true;
      trShadow.visible = true;
    },
    applyCabGlb(gltfScene: THREE.Group) {
      const wf = gltfScene.getObjectByName('cabWheelFront');
      const wr = gltfScene.getObjectByName('cabWheelRear');
      cabGlbWheels = [wf, wr].filter((x): x is THREE.Object3D => Boolean(x));
      cabSlot.clear();
      cabSlot.add(gltfScene);
      cabGlbLoaded = true;
    },
    applyTrailerGlb(gltfScene: THREE.Group) {
      trGlbWheels = ['trWheel0', 'trWheel1', 'trWheel2']
        .map((n) => gltfScene.getObjectByName(n))
        .filter((x): x is THREE.Object3D => Boolean(x));
      trailerSlot.clear();
      trailerSlot.add(gltfScene);
      trGlbLoaded = true;
    },
  };
}

export function buildHighwayAndQuay(): {
  highwayGroup: THREE.Group;
  quayGroup: THREE.Group;
  setHighwayOpacity: (o: number, showApproachCurve: boolean) => void;
  setQuayOpacity: (o: number) => void;
} {
  const highwayGroup = new THREE.Group();
  const roadTex = createHighwayTileTexture();
  roadTex.repeat.set(1, 14);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.9,
    metalness: 0.05,
    transparent: true,
    opacity: 0,
  });

  const hTex = createHighwayTileTexture();
  hTex.repeat.set(1, 16);
  const hMat = new THREE.MeshStandardMaterial({
    map: hTex,
    roughness: 0.9,
    metalness: 0.05,
    transparent: true,
    opacity: 0,
  });
  const hRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 210), hMat);
  hRoad.rotation.x = -Math.PI * 0.5;
  hRoad.rotation.z = Math.PI * 0.5;
  hRoad.position.set(-15, -0.02, 0);
  hRoad.receiveShadow = true;
  highwayGroup.add(hRoad);

  const rInner = TURN_R - 5.8;
  const rOuter = TURN_R + 5.8;
  const arcGeo = new THREE.RingGeometry(rInner, rOuter, 32, 1, 0, Math.PI * 0.5);
  const arcMat = new THREE.MeshStandardMaterial({
    color: 0x161a22,
    roughness: 0.92,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const arcMesh = new THREE.Mesh(arcGeo, arcMat);
  arcMesh.rotation.x = -Math.PI * 0.5;
  arcMesh.position.set(CURVE_START_X, -0.01, TURN_R);
  highwayGroup.add(arcMesh);

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf4f6fa, transparent: true, opacity: 0 });
  const arcDashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.32, 2.5), dashMat, 8);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 0.5;
    tmpObj.position.set(CURVE_START_X + TURN_R * Math.sin(a), 0.015, TURN_R * (1 - Math.cos(a)));
    tmpObj.rotation.set(-Math.PI * 0.5, 0, -a - Math.PI * 0.5);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    arcDashes.setMatrixAt(i, tmpObj.matrix);
  }
  arcDashes.instanceMatrix.needsUpdate = true;
  highwayGroup.add(arcDashes);

  const chevTex = createJunctionChevronTexture();
  const chevMat = new THREE.MeshBasicMaterial({ map: chevTex, transparent: true, opacity: 0 });
  const chev = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), chevMat);
  chev.rotation.x = -Math.PI * 0.5;
  chev.position.set(CURVE_START_X + 20, -0.005, 8.5);
  highwayGroup.add(chev);

  const vLen = Z_QUAY_EDGE - TURN_R - 1.1;
  const vRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.6, vLen), roadMat);
  vRoad.rotation.x = -Math.PI * 0.5;
  vRoad.position.set(ROAD_X, -0.02, TURN_R + vLen * 0.5);
  vRoad.receiveShadow = true;
  highwayGroup.add(vRoad);

  const quayGroup = new THREE.Group();
  const concTex = createQuayConcreteTexture();
  const quayMat = new THREE.MeshStandardMaterial({
    map: concTex,
    roughness: 0.85,
    transparent: true,
    opacity: 0,
  });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(180, 32), quayMat);
  apron.rotation.x = -Math.PI * 0.5;
  apron.position.set(ROAD_X, -0.04, Z_QUAY_EDGE - 16);
  quayGroup.add(apron);

  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf3b43f, transparent: true, opacity: 0 });
  const edgeLine = new THREE.Mesh(new THREE.PlaneGeometry(180, 1.05), edgeMat);
  edgeLine.rotation.x = -Math.PI * 0.5;
  edgeLine.position.set(ROAD_X, 0.02, Z_QUAY_EDGE - 0.6);
  quayGroup.add(edgeLine);

  const corr = createGenericCorrugatedTexture();
  const sideStackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: corr.map,
    bumpMap: corr.bump,
    bumpScale: 0.05,
    roughness: 0.54,
    metalness: 0.25,
    transparent: true,
    opacity: 0,
  });
  const qStacks = new THREE.InstancedMesh(new THREE.BoxGeometry(11.8, 2.8, 2.6), sideStackMat, 12);
  const stackColors = [0x9f2b1f, 0x0a4595, 0x1f3a52, 0x4b5563, 0xd95427, 0x1d7a85];
  const col = new THREE.Color();
  const positions: [number, number][] = [
    [ROAD_X - 18, Z_QUAY_EDGE - 11],
    [ROAD_X - 18, Z_QUAY_EDGE - 14.3],
    [ROAD_X - 18, Z_QUAY_EDGE - 17.6],
    [ROAD_X - 31, Z_QUAY_EDGE - 11],
    [ROAD_X - 31, Z_QUAY_EDGE - 14.3],
    [ROAD_X - 31, Z_QUAY_EDGE - 17.6],
    [ROAD_X + 18, Z_QUAY_EDGE - 11],
    [ROAD_X + 18, Z_QUAY_EDGE - 14.3],
    [ROAD_X + 18, Z_QUAY_EDGE - 17.6],
    [ROAD_X + 31, Z_QUAY_EDGE - 11],
    [ROAD_X + 31, Z_QUAY_EDGE - 14.3],
    [ROAD_X + 31, Z_QUAY_EDGE - 17.6],
  ];
  positions.forEach(([px, pz], idx) => {
    tmpObj.position.set(px, 1.4, pz);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    qStacks.setMatrixAt(idx, tmpObj.matrix);
    col.setHex(stackColors[idx % stackColors.length]);
    qStacks.setColorAt(idx, col);
  });
  qStacks.instanceMatrix.needsUpdate = true;
  if (qStacks.instanceColor) qStacks.instanceColor.needsUpdate = true;
  quayGroup.add(qStacks);

  return {
    highwayGroup,
    quayGroup,
    setHighwayOpacity(o: number, showApproachCurve: boolean) {
      roadMat.opacity = o;
      hMat.opacity = o;
      arcMat.opacity = o;
      dashMat.opacity = o * 0.88;
      chevMat.opacity = o;
      highwayGroup.visible = o > 0.01;
      hRoad.visible = showApproachCurve;
      arcMesh.visible = showApproachCurve;
      arcDashes.visible = showApproachCurve;
      chev.visible = showApproachCurve;
    },
    setQuayOpacity(o: number) {
      quayMat.opacity = o;
      edgeMat.opacity = o;
      sideStackMat.opacity = o;
      quayGroup.visible = o > 0.01;
    },
  };
}

export interface GantryRig {
  group: THREE.Group;
  trolley: THREE.Group;
  spreader: THREE.Group;
  setOpacity: (o: number) => void;
}

export function buildSTSGantryCrane(): GantryRig {
  const group = new THREE.Group();
  const hazardTex = createHazardTexture();
  const latticeTex = createGantryLatticeTexture();

  const mats: THREE.Material[] = [];
  const mk = (p: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ ...p, transparent: true, opacity: 1 });
    mats.push(m);
    return m;
  };
  const blueLattice = mk({ map: latticeTex, roughness: 0.4, metalness: 0.56 });
  const dark = mk({ color: 0x1e293b, roughness: 0.44, metalness: 0.62 });
  const railMat = mk({ color: 0x94a3b8, roughness: 0.34, metalness: 0.82 });
  const hazardMat = mk({ map: hazardTex, roughness: 0.45 });

  const beamLen = 78;
  const centerZ = 161;
  const beamY = 17.5;

  group.add(
    packBoxes(
      [
        { x: ROAD_X - 6.8, y: beamY, z: centerZ, sx: 1.75, sy: 1.5, sz: beamLen },
        { x: ROAD_X + 6.8, y: beamY, z: centerZ, sx: 1.75, sy: 1.5, sz: beamLen },
        { x: ROAD_X, y: beamY + 0.3, z: 126, sx: 17.2, sy: 1.9, sz: 1.8 },
        { x: ROAD_X, y: beamY + 0.3, z: 144.5, sx: 17.2, sy: 1.9, sz: 1.8 },
        { x: ROAD_X - 8.2, y: beamY * 0.5, z: 126, sx: 1.3, sy: beamY, sz: 1.4 },
        { x: ROAD_X + 8.2, y: beamY * 0.5, z: 126, sx: 1.3, sy: beamY, sz: 1.4 },
        { x: ROAD_X - 8.2, y: beamY * 0.5, z: 144.5, sx: 1.3, sy: beamY, sz: 1.4 },
        { x: ROAD_X + 8.2, y: beamY * 0.5, z: 144.5, sx: 1.3, sy: beamY, sz: 1.4 },
      ],
      blueLattice,
    ),
  );

  group.add(
    packBoxes(
      [
        { x: ROAD_X - 6.8, y: beamY - 0.9, z: centerZ, sx: 0.45, sy: 0.35, sz: beamLen - 2 },
        { x: ROAD_X + 6.8, y: beamY - 0.9, z: centerZ, sx: 0.45, sy: 0.35, sz: beamLen - 2 },
      ],
      railMat,
    ),
  );

  const trolley = new THREE.Group();
  trolley.position.set(ROAD_X, beamY - 1.1, Z_TRUCK_CONT_STOP);
  group.add(trolley);

  // Open-frame STS trolley bogies + end cross-ties keep TIAN-2026 roof 100% visible from overhead camera!
  trolley.add(
    packBoxes(
      [
        { x: -6.8, y: 0, z: 0, sx: 1.65, sy: 0.9, sz: CONT_L + 1.4 },
        { x: 6.8, y: 0, z: 0, sx: 1.65, sy: 0.9, sz: CONT_L + 1.4 },
        { x: 0, y: 0.15, z: -(CONT_L * 0.5 + 0.3), sx: 13.8, sy: 0.6, sz: 0.65 },
        { x: 0, y: 0.15, z: CONT_L * 0.5 + 0.3, sx: 13.8, sy: 0.6, sz: 0.65 },
      ],
      dark,
    ),
  );
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 2.2), mk({ color: 0xf1f5f9, roughness: 0.42 }));
  cab.position.set(-4.6, -0.9, 0);
  trolley.add(cab);

  const spreader = new THREE.Group();
  group.add(spreader);

  spreader.add(
    packBoxes(
      [
        { x: -0.95, y: 0, z: 0, sx: 0.28, sy: 0.48, sz: CONT_L + 0.3 },
        { x: 0.95, y: 0, z: 0, sx: 0.28, sy: 0.48, sz: CONT_L + 0.3 },
      ],
      dark,
    ),
  );
  spreader.add(
    packBoxes(
      [
        { x: 0, y: 0.02, z: -(CONT_L * 0.5 - 0.15), sx: 2.85, sy: 0.58, sz: 0.95 },
        { x: 0, y: 0.02, z: CONT_L * 0.5 - 0.15, sx: 2.85, sy: 0.58, sz: 0.95 },
      ],
      hazardMat,
    ),
  );

  return {
    group,
    trolley,
    spreader,
    setOpacity(o: number) {
      for (const m of mats) m.opacity = o;
      group.visible = o > 0.01;
    },
  };
}

export interface PanamaxShipRig {
  group: THREE.Group;
  applyGlb: (gltfScene: THREE.Group) => void;
}

export function buildPanamaxShip(): PanamaxShipRig {
  const ship = new THREE.Group();
  const hullSlot = new THREE.Group();
  ship.add(hullSlot);
  const corr = createGenericCorrugatedTexture();

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0b2547, roughness: 0.42, metalness: 0.48 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x163252, roughness: 0.68, metalness: 0.22 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.18 });
  const darkWin = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.85 });
  const lifeboatMat = new THREE.MeshStandardMaterial({ color: 0xe65322, roughness: 0.38 });

  const hullShape = new THREE.Shape();
  hullShape.moveTo(-10.5, -42);
  hullShape.lineTo(10.5, -42);
  hullShape.lineTo(12.2, -32);
  hullShape.lineTo(12.2, 22);
  hullShape.quadraticCurveTo(11.6, 36, 0, 44);
  hullShape.quadraticCurveTo(-11.6, 36, -12.2, 22);
  hullShape.lineTo(-12.2, -32);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 5.8,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.25,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI * 0.5);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.set(0, 5.8, 0);
  hullSlot.add(hull);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.25, 68), deckMat);
  deck.position.set(0, 5.95, -4);
  hullSlot.add(deck);

  hullSlot.add(
    packBoxes(
      [
        { x: 0, y: 8.1, z: -28, sx: 21.6, sy: 4.2, sz: 10.5 },
        { x: 0, y: 11.4, z: -27.2, sx: 24.4, sy: 2.8, sz: 4.8 },
        { x: 0, y: 15.2, z: -26.8, sx: 0.6, sy: 6.2, sz: 0.6 },
      ],
      whiteMat,
    ),
  );

  const brWin = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.9, 5.0), darkWin);
  brWin.position.set(0, 11.6, -26.8);
  hullSlot.add(brWin);

  const funnel = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 4.5, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x0a4595, roughness: 0.4, metalness: 0.25 }),
  );
  funnel.position.set(0, 12.2, -31.8);
  hullSlot.add(funnel);

  hullSlot.add(
    packBoxes(
      [
        { x: -11.2, y: 8.8, z: -28.5, sx: 1.6, sy: 1.3, sz: 4.2 },
        { x: 11.2, y: 8.8, z: -28.5, sx: 1.6, sy: 1.3, sz: 4.2 },
      ],
      lifeboatMat,
    ),
  );

  // Corrugated steel InstancedMesh deck bays in disciplined modern maritime colors (Row 1 Dead Center open for TIAN-2026!)
  const bayCols = [-9.2, -6.15, -3.08, 0, 3.08, 6.15, 9.2];
  const bayZs = [SHIP_SLOT_LOCAL_Z, 3.2, 16.9, 30.4];
  const colors = [0x0f2a4d, 0x184e77, 0xe8edf2, 0x1a6b6b, 0x354b60, 0x8b2635, 0xb85d19, 0x24303c];
  const totalSlots = bayCols.length * bayZs.length - 1;

  const inst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(CONT_W + 0.1, CONT_H, CONT_L),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: corr.map,
      bumpMap: corr.bump,
      bumpScale: 0.06,
      roughness: 0.5,
      metalness: 0.3,
    }),
    totalSlots,
  );
  const cColor = new THREE.Color();
  let idx = 0;
  bayZs.forEach((bz, rz) => {
    bayCols.forEach((bx, cx) => {
      if (rz === 0 && bx === 0) return;
      tmpObj.position.set(bx, SHIP_SLOT_Y, bz);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      inst.setMatrixAt(idx, tmpObj.matrix);
      cColor.setHex(colors[(cx * 3 + rz * 5) % colors.length]);
      inst.setColorAt(idx, cColor);
      idx++;
    });
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  ship.add(inst);

  const bayGuide = new THREE.Mesh(
    new THREE.PlaneGeometry(CONT_W + 0.6, CONT_L + 0.6),
    new THREE.MeshBasicMaterial({ color: 0xf3b43f, transparent: true, opacity: 0.48 }),
  );
  bayGuide.rotation.x = -Math.PI * 0.5;
  bayGuide.position.set(0, 6.08, SHIP_SLOT_LOCAL_Z);
  ship.add(bayGuide);

  const deckStencil = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 2.5),
    new THREE.MeshBasicMaterial({
      map: createDeckStencilTexture('TIANLINE'),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  deckStencil.rotation.x = -Math.PI * 0.5;
  deckStencil.position.set(0, 6.18, -19.8);
  ship.add(deckStencil);

  return {
    group: ship,
    applyGlb(gltfScene: THREE.Group) {
      hullSlot.clear();
      hullSlot.add(gltfScene);
    },
  };
}

export interface CloudDeckRig {
  group: THREE.Group;
  update: (coverage: number, camX: number, camZ: number, time: number, aspect: number, viewWidth: number) => void;
}

export function buildCloudDeck(): CloudDeckRig {
  const group = new THREE.Group();
  const mat = createCloudMaterial();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.renderOrder = 20;
  group.add(mesh);

  return {
    group,
    update(coverage: number, camX: number, camZ: number, time: number, aspect: number, viewWidth: number) {
      group.visible = coverage > 0.01;
      if (!group.visible) return;
      const height = Math.max(220, viewWidth / Math.max(aspect, 0.5));
      mesh.position.set(camX, 34, camZ);
      mesh.scale.set(Math.max(380, viewWidth * 1.15), height * 1.15, 1);
      mat.uniforms.uTime.value = time;
      mat.uniforms.uCoverage.value = coverage;
      mat.uniforms.uAspect.value = aspect;
    },
  };
}

export interface CargoJetRig {
  group: THREE.Group;
  planeSlot: THREE.Group;
  bankPivot: THREE.Group;
  shadow: THREE.Mesh;
  applyGlb: (gltfScene: THREE.Group) => void;
  updateFans: (timeSec: number) => void;
}

export function buildCargoJet(): CargoJetRig {
  const group = new THREE.Group();
  const planeSlot = new THREE.Group();
  // Bank pivot at the plane's flight height: rotating it rolls the GLB
  // around the flight axis without swinging the model on a 65 m lever arm.
  const bankPivot = new THREE.Group();
  bankPivot.position.y = 65;
  planeSlot.add(bankPivot);
  const { body, shadow } = createCargoJetTextures();

  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(165, 165),
    new THREE.MeshBasicMaterial({ map: body, transparent: true, depthWrite: false }),
  );
  plane.rotation.x = -Math.PI * 0.5;
  plane.position.y = 65;
  plane.renderOrder = 30;
  planeSlot.add(plane);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(102, 102),
    new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
  );
  shadowMesh.rotation.x = -Math.PI * 0.5;
  shadowMesh.position.set(8, 48, 10);
  shadowMesh.renderOrder = 25;

  const wingDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshBasicMaterial({
      map: createJetWingDecalTexture('TIAN-26'),
      transparent: true,
      depthWrite: false,
    }),
  );
  wingDecal.rotation.x = -Math.PI * 0.5;
  wingDecal.position.set(0, 2.6, 0);
  wingDecal.renderOrder = 31;

  group.add(shadowMesh);
  group.add(planeSlot);

  let fans: THREE.Object3D[] = [];

  return {
    group,
    planeSlot,
    bankPivot,
    shadow: shadowMesh,
    applyGlb(gltfScene: THREE.Group) {
      fans = ['fanPivot1', 'fanPivot2', 'fanPivot3', 'fanPivot4']
        .map((n) => gltfScene.getObjectByName(n))
        .filter((x): x is THREE.Object3D => Boolean(x));
      // 1.05 frames nose + both full swept wings + all 4 engines + tail cleanly across desktop & mobile
      gltfScene.scale.setScalar(1.05);
      gltfScene.position.set(0, 0, 0);
      gltfScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          // scene.fog is null; keeping default fog=true reuses compiled GLB shader programs with zero GetProgramiv stall
          obj.renderOrder = 30;
        }
      });
      planeSlot.clear();
      bankPivot.position.y = 65;
      bankPivot.clear();
      bankPivot.add(gltfScene);
      bankPivot.add(wingDecal);
      planeSlot.add(bankPivot);
    },
    updateFans(timeSec: number) {
      for (const f of fans) {
        f.rotation.x = timeSec * 14;
      }
    },
  };
}
