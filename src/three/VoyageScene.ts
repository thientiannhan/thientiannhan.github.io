import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ROAD_X,
  SHIP_MOORED_Z,
  clamp,
  createEmptyVoyageState,
  evaluateVoyage,
  type VoyageState,
} from '../engine/voyageTimeline';
import type { VoyageStats } from '../types/portfolio';
import { loadStagedPortfolioModels, type PortfolioModelKey } from './glbOverrides';
import {
  buildCargoJet,
  buildCloudDeck,
  buildHeroContainer,
  buildHighwayAndQuay,
  buildPanamaxShip,
  buildReachStacker,
  buildSemiTruck,
  buildSTSGantryCrane,
  buildYardStacks,
  type CargoJetRig,
  type CloudDeckRig,
  type GantryRig,
  type HeroContainerRig,
  type PanamaxShipRig,
  type ReachStackerRig,
  type SemiTruckRig,
} from './models';
import { createOceanMaterial } from './oceanShader';

const SKY_DAY_TOP = new THREE.Color('#6bb4ea');
const SKY_DAY_BOT = new THREE.Color('#e9f4fc');
const SKY_SUNSET_TOP = new THREE.Color('#d9845a');
const SKY_SUNSET_BOT = new THREE.Color('#fde2b2');
const SKY_WHITE = new THREE.Color('#ffffff');
const OCEAN_HORIZON = new THREE.Color('#061830');

function createSafeWebGLRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const attempts: Array<() => THREE.WebGLRenderer> = [
    () => new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }),
    () =>
      new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      }),
    () =>
      new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      }),
    () => {
      const ctx = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        failIfMajorPerformanceCaveat: false,
      });
      if (!ctx) throw new Error('Explicit webgl2 context returned null');
      return new THREE.WebGLRenderer({ canvas, context: ctx });
    },
  ];
  let lastErr: unknown;
  for (const make of attempts) {
    try {
      const renderer = make();
      const gl = renderer.getContext();
      if (!gl || gl.isContextLost()) {
        renderer.dispose();
        throw new Error('WebGL context unavailable or lost');
      }
      return renderer;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr ?? 'WebGL unavailable'));
}

export class VoyageScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private isMobile: boolean;
  private width = 1440;
  private height = 900;

  private envTarget: THREE.WebGLRenderTarget | null = null;
  private disposed = false;
  private skyMesh: THREE.Mesh;
  private skyIsShader = false;
  private skyTopColor = new THREE.Color();
  private skyBotColor = new THREE.Color();
  private skyUniforms: { uTop: { value: THREE.Color }; uBot: { value: THREE.Color }; uSun: { value: number } };

  private yardStacks: ReturnType<typeof buildYardStacks>;
  private reachStacker: ReachStackerRig;
  private heroContainer: HeroContainerRig;
  private semiTruck: SemiTruckRig;
  private highwayAndQuay: ReturnType<typeof buildHighwayAndQuay>;
  private gantry: GantryRig;
  private ship: PanamaxShipRig;
  private oceanMat: THREE.Material;
  private oceanIsShader = false;
  private oceanMesh: THREE.Mesh;
  private clouds: CloudDeckRig;
  private jet: CargoJetRig;
  private groundPlane: THREE.Mesh;

  private state: VoyageState = createEmptyVoyageState();
  private projGround = new THREE.Vector3();
  private rendererName = 'unknown';
  private compileFrame = 0;
  private envReady = false;
  private modelsReady = false;
  private warmupStarted = false;
  private warmupHandles: Array<{ kind: 'idle' | 'timeout'; id: number }> = [];
  private loadedModels: PortfolioModelKey[] = [];
  private lastProgress = 0;
  private lastTimeSec = 0;

  constructor(
    canvas: HTMLCanvasElement,
    isMobile: boolean,
    onYardRendered: () => void,
    onFailure: (reason: string) => void,
  ) {
    this.isMobile = isMobile;
    this.renderer = createSafeWebGLRenderer(canvas);

    const maxDpr = isMobile ? 1.25 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    try {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
    } catch {
      // Optional color management guard
    }

    try {
      this.renderer.shadowMap.enabled = !isMobile;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
    } catch {
      this.renderer.shadowMap.enabled = false;
    }

    try {
      const gl = this.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      this.rendererName = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
    } catch {
      this.rendererName = 'WebGL';
    }

    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.renderer.setClearColor(0x000000, 0);

    this.camera = new THREE.PerspectiveCamera(isMobile ? 48 : 38, 16 / 9, 0.5, 900);

    const hemi = new THREE.HemisphereLight(0xf6f9ff, 0x566882, 1.35);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff5e4, 2.25);
    this.keyLight.position.set(28, 52, 46);
    if (!isMobile && this.renderer.shadowMap.enabled) {
      try {
        this.keyLight.castShadow = true;
        this.keyLight.shadow.mapSize.set(1024, 1024);
        this.keyLight.shadow.camera.left = -36;
        this.keyLight.shadow.camera.right = 36;
        this.keyLight.shadow.camera.top = 36;
        this.keyLight.shadow.camera.bottom = -36;
        this.keyLight.shadow.camera.near = 5;
        this.keyLight.shadow.camera.far = 140;
        this.keyLight.shadow.bias = -0.0005;
      } catch {
        this.keyLight.castShadow = false;
      }
    }
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rim = new THREE.DirectionalLight(0xaacdf7, 0.9);
    rim.position.set(-34, 26, -32);
    this.scene.add(rim);

    this.skyUniforms = {
      uTop: { value: SKY_DAY_TOP.clone() },
      uBot: { value: SKY_DAY_BOT.clone() },
      uSun: { value: 1 },
    };
    let skyMat: THREE.Material;
    try {
      skyMat = new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform vec3 uTop;
          uniform vec3 uBot;
          uniform float uSun;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }
          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
            return v;
          }

          void main() {
            vec3 col = mix(uBot, uTop, smoothstep(0.08, 0.92, vUv.y));
            float c1 = fbm(vec2(vUv.x * 4.8, vUv.y * 2.6) + vec2(1.4, 0.25));
            float cloudBand = smoothstep(0.24, 0.56, vUv.y) * (1.0 - smoothstep(0.74, 0.97, vUv.y));
            float cloud = smoothstep(0.49, 0.77, c1) * cloudBand * 0.78 * uSun;
            col = mix(col, vec3(1.0, 0.99, 0.97), cloud);
            vec2 sunPos = vec2(0.60, 0.62);
            float d = distance(vUv, sunPos);
            col += vec3(1.0, 0.86, 0.50) * smoothstep(0.28, 0.0, d) * 0.52 * uSun;
            col += vec3(1.0, 0.96, 0.84) * smoothstep(0.11, 0.06, d) * 0.92 * uSun;
            float alpha = clamp(uSun * 1.45, 0.0, 1.0);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
      this.skyIsShader = true;
    } catch {
      skyMat = new THREE.MeshBasicMaterial({ color: 0xdbeeff, transparent: true, opacity: 1, depthWrite: false });
      this.skyIsShader = false;
    }
    this.skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), skyMat);
    this.skyMesh.position.set(2, 22, -45);
    this.scene.add(this.skyMesh);

    // Crisp charcoal terminal asphalt apron matching editorial yard silhouette
    this.groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 140),
      new THREE.MeshStandardMaterial({
        color: 0x131920,
        roughness: 0.92,
        metalness: 0.04,
        transparent: true,
        opacity: 1,
      }),
    );
    this.groundPlane.rotation.x = -Math.PI * 0.5;
    this.groundPlane.position.set(0, -0.05, 0);
    this.groundPlane.receiveShadow = true;
    this.scene.add(this.groundPlane);

    this.yardStacks = buildYardStacks();
    this.scene.add(this.yardStacks.group);

    this.reachStacker = buildReachStacker();
    this.scene.add(this.reachStacker.root);

    this.heroContainer = buildHeroContainer();
    this.scene.add(this.heroContainer.group);

    this.semiTruck = buildSemiTruck();
    this.scene.add(this.semiTruck.cabPivot);
    this.scene.add(this.semiTruck.trailerPivot);

    this.highwayAndQuay = buildHighwayAndQuay();
    this.scene.add(this.highwayAndQuay.highwayGroup);
    this.scene.add(this.highwayAndQuay.quayGroup);

    this.gantry = buildSTSGantryCrane();
    this.scene.add(this.gantry.group);

    this.ship = buildPanamaxShip();
    this.ship.group.position.set(ROAD_X, 0, SHIP_MOORED_Z);
    this.scene.add(this.ship.group);

    try {
      this.oceanMat = createOceanMaterial();
      this.oceanIsShader = true;
    } catch {
      this.oceanMat = new THREE.MeshStandardMaterial({
        color: 0x0a2b56,
        roughness: 0.45,
        metalness: 0.2,
        transparent: true,
        opacity: 1,
      });
      this.oceanIsShader = false;
    }
    this.oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), this.oceanMat);
    this.oceanMesh.rotation.x = -Math.PI * 0.5;
    // Align north edge cleanly at Z_QUAY_EDGE (146) extending 3200m wide x 3200m south
    this.oceanMesh.position.set(ROAD_X, -0.1, 146 + 1600);
    this.scene.add(this.oceanMesh);

    this.clouds = buildCloudDeck();
    this.scene.add(this.clouds.group);

    this.jet = buildCargoJet();
    this.scene.add(this.jet.group);

    this.resize(window.innerWidth, window.innerHeight);
    this.update(0, 0);

    // Reveal only after both Yard swaps and environment setup. Other chapters load independently.
    const pending = new Set<PortfolioModelKey>(['heroContainer', 'reachStacker']);
    const yardApplied = (key: PortfolioModelKey) => {
      pending.delete(key);
      if (!pending.size && this.envReady) renderYard();
    };
    const renderYard = () => {
      try {
        this.update(this.lastProgress, this.lastTimeSec);
        onYardRendered();
      } catch {
        onFailure('Unable to render Yard.');
      }
    };
    void loadStagedPortfolioModels(
      {
        heroContainer: (gltf) => {
          this.heroContainer.applyGlb(gltf);
          yardApplied('heroContainer');
        },
        reachStacker: (gltf) => {
          this.reachStacker.applyGlb(gltf);
          yardApplied('reachStacker');
        },
        semiTruckCab: (gltf) => this.semiTruck.applyCabGlb(gltf),
        semiTruckTrailer: (gltf) => this.semiTruck.applyTrailerGlb(gltf),
        containerShip: (gltf) => this.ship.applyGlb(gltf),
        cargoPlane: (gltf) => this.jet.applyGlb(gltf),
      },
      () => this.disposed,
      (key) => {
        if (pending.has(key)) onFailure('Unable to load ' + key);
      },
    ).then((loaded) => {
      if (this.disposed) return;
      this.loadedModels = loaded;
      this.modelsReady = true;
      this.update(this.lastProgress, this.lastTimeSec);
      this.scheduleGlbWarmup();
    });

    // Defer HDRI PMREM generation and shader warm-up so frame 0 paints immediately on cold loads
    this.compileFrame = window.requestAnimationFrame(() => {
      if (this.disposed) return;
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        const roomEnv = new RoomEnvironment();
        this.envTarget = pmrem.fromScene(roomEnv, 0.04);
        this.scene.environment = this.envTarget.texture;
        this.scene.environmentIntensity = 0.72;
        roomEnv.dispose();
        pmrem.dispose();
      } catch {
        // Keep Hemisphere + Key + Rim lighting if PMREM fails on restricted GPUs
      }

      const saved: boolean[] = [
        this.oceanMesh.visible,
        this.clouds.group.visible,
        this.gantry.group.visible,
        this.ship.group.visible,
        this.jet.group.visible,
      ];
      try {
        this.oceanMesh.visible = true;
        this.clouds.group.visible = true;
        this.gantry.group.visible = true;
        this.ship.group.visible = true;
        this.jet.group.visible = true;
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Shader warm-up is strictly optional
      } finally {
        [
          this.oceanMesh.visible,
          this.clouds.group.visible,
          this.gantry.group.visible,
          this.ship.group.visible,
          this.jet.group.visible,
        ] = saved;
      }
      this.envReady = true;
      if (!this.disposed) {
        if (!pending.size) renderYard();
        this.scheduleGlbWarmup();
      }
    });
  }

  private scheduleGlbWarmup(): void {
    if (this.disposed || this.warmupStarted || !this.envReady || !this.modelsReady) return;
    this.warmupStarted = true;
    const targets: THREE.Object3D[] = [this.jet.planeSlot, this.ship.group];
    const schedule = (fn: () => void) => {
      if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(fn, { timeout: 600 });
        this.warmupHandles.push({ kind: 'idle', id });
      } else {
        const id = window.setTimeout(fn, 60);
        this.warmupHandles.push({ kind: 'timeout', id });
      }
    };
    const runNext = (idx: number) => {
      if (this.disposed || idx >= targets.length) return;
      const target = targets[idx];
      const prevVis = target.visible;
      try {
        target.visible = true;
        this.renderer.compile(target, this.camera, this.scene);
      } catch {
        // Optional idle shader pre-compile
      } finally {
        target.visible = prevVis;
      }
      if (idx + 1 < targets.length) {
        schedule(() => runNext(idx + 1));
      }
    };
    schedule(() => runNext(0));
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.isMobile = width <= 768;
    const maxDpr = this.isMobile ? 1.25 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  update(progress: number, timeSec: number): VoyageState {
    this.lastProgress = progress;
    this.lastTimeSec = timeSec;
    const s = evaluateVoyage(progress, this.state, this.isMobile);

    // Ocean-zoom horizon: deep midnight-sapphire background so zero white void corners ever show
    this.scene.background = s.p >= 0.70 && s.p <= 0.935 ? OCEAN_HORIZON : null;

    this.skyMesh.visible = s.p < 0.25;
    if (this.skyMesh.visible) {
      if (s.skyMix <= 1) {
        this.skyTopColor.copy(SKY_DAY_TOP).lerp(SKY_SUNSET_TOP, s.skyMix);
        this.skyBotColor.copy(SKY_DAY_BOT).lerp(SKY_SUNSET_BOT, s.skyMix);
        this.skyUniforms.uSun.value = 1 - s.skyMix * 0.2;
      } else {
        const w = s.skyMix - 1;
        this.skyTopColor.copy(SKY_SUNSET_TOP).lerp(SKY_WHITE, w);
        this.skyBotColor.copy(SKY_SUNSET_BOT).lerp(SKY_WHITE, w);
        this.skyUniforms.uSun.value = Math.max(0, (1 - w) * 0.8);
      }
      if (this.skyIsShader) {
        this.skyUniforms.uTop.value.copy(this.skyTopColor);
        this.skyUniforms.uBot.value.copy(this.skyBotColor);
      } else {
        const bm = this.skyMesh.material as THREE.MeshBasicMaterial;
        bm.color.copy(this.skyTopColor);
        bm.opacity = Math.min(1, this.skyUniforms.uSun.value * 1.45);
      }
    }

    this.groundPlane.visible = s.p < 0.406;
    const gMat = this.groundPlane.material as THREE.MeshStandardMaterial;
    gMat.opacity = s.p < 0.376 ? 1 : Math.max(0, 1 - (s.p - 0.376) / 0.03);

    this.yardStacks.group.position.x = s.yardStacksX;
    this.yardStacks.setOpacity(s.yardStacksOpacity);

    this.reachStacker.setOpacity(s.stackerOpacity);
    if (s.stackerVisible) {
      this.reachStacker.root.position.set(s.stackerPosX, 0, s.stackerPosZ);
      this.reachStacker.root.rotation.y = s.stackerRotY;
      this.reachStacker.updatePose(s.stackerLiftY, s.stackerSpreaderOpen);
      this.reachStacker.setWheelSpin(s.stackerWheelSpin);
    }
    // T1 warm daylight transitioning to golden sunset; crisp neutral daylight elsewhere
    if (s.p < 0.21) {
      const sunsetWarm = Math.min(1, s.skyMix);
      this.keyLight.color.setHex(0xffe4bc).lerp(new THREE.Color(0xffcb88), sunsetWarm);
      this.keyLight.intensity = 2.45;
    } else {
      this.keyLight.color.setHex(0xfff6e8);
      this.keyLight.intensity = 2.35;
    }

    const showTruck = s.truckVisible && s.p < 0.72;
    this.semiTruck.cabPivot.visible = showTruck;
    this.semiTruck.trailerPivot.visible = showTruck;
    if (showTruck) {
      this.semiTruck.cabPivot.position.set(s.kingpinX, 0, s.kingpinZ);
      this.semiTruck.cabPivot.rotation.y = s.cabYaw;
      this.semiTruck.trailerPivot.position.set(s.kingpinX, 0, s.kingpinZ);
      this.semiTruck.trailerPivot.rotation.y = s.trailerYaw;
      this.semiTruck.updateWheels(s.wheelSpin);
      this.semiTruck.setDetailVisible(s.p < 0.475);
    }

    // Track directional key light & shadow frustum along active vehicle (and upper-left on pearl-white T6 jet!)
    if (s.p < 0.72) {
      const fx = showTruck ? s.contX : s.targetX;
      const fz = showTruck ? s.contZ : s.targetZ;
      this.keyLight.target.position.set(fx, 0, fz);
      this.keyLight.position.set(fx + 26, 48, fz + 36);
      this.keyLight.target.updateMatrixWorld();
    } else if (s.p >= 0.90) {
      this.keyLight.target.position.set(s.camX, 65, s.camZ);
      this.keyLight.position.set(s.camX - 55, 165, s.camZ - 48);
      this.keyLight.target.updateMatrixWorld();
    }

    const cloudsOpaque = s.cloudCoverage >= 0.995;

    this.heroContainer.group.position.set(s.contX, s.contY, s.contZ);
    this.heroContainer.group.rotation.set(0, s.contYaw, 0);
    this.heroContainer.group.visible = s.p < 0.945 && !cloudsOpaque;

    this.highwayAndQuay.setHighwayOpacity(s.highwayOpacity, s.p < 0.60);
    this.highwayAndQuay.setQuayOpacity(s.quayOpacity);

    this.gantry.setOpacity(s.gantryVisible ? s.quayOpacity : 0);
    if (s.gantryVisible) {
      this.gantry.trolley.position.z = s.gantryTrolleyZ;
      this.gantry.spreader.position.set(ROAD_X, s.gantrySpreaderY, s.gantryTrolleyZ);
    }

    this.ship.group.visible = s.shipVisible && !cloudsOpaque;
    if (this.ship.group.visible) this.ship.group.position.set(ROAD_X, 0, s.shipZ);

    this.oceanMesh.visible = s.oceanOpacity > 0.01 && !cloudsOpaque;
    if (this.oceanMesh.visible) {
      if (this.oceanIsShader) {
        const sm = this.oceanMat as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = timeSec;
        sm.uniforms.uShipPos.value.set(ROAD_X, s.shipZ);
        sm.uniforms.uWakeStrength.value = s.wakeStrength;
        sm.uniforms.uOpacity.value = s.oceanOpacity;
      } else {
        (this.oceanMat as THREE.MeshStandardMaterial).opacity = s.oceanOpacity;
      }
    }

    if (Math.abs(this.camera.fov - s.camFov) > 0.05) {
      this.camera.fov = s.camFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(s.camX, s.camY, s.camZ);
    this.camera.up.set(s.upX, s.upY, s.upZ);
    this.camera.lookAt(s.targetX, s.targetY, s.targetZ);
    this.camera.updateMatrixWorld();

    // Project exact world ground y=0 into viewport % so the rising Tracks shelf stays locked below truck tires!
    if (s.p < 0.41) {
      this.projGround.set(s.targetX, 0, 0).project(this.camera);
      s.horizonScreenY = clamp((1 - this.projGround.y) * 50, 32, 98);
    }

    // Ridged volumetric cumulus cloud shader sized dynamically to viewport frustum
    const cloudHeightAtPlane = 2 * Math.max(10, s.camY - 34) * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const cloudWidthAtPlane = cloudHeightAtPlane * this.camera.aspect;
    this.clouds.update(s.cloudCoverage, s.camX, s.camZ, timeSec, this.camera.aspect, cloudWidthAtPlane);

    this.jet.group.visible = s.jetVisible;
    if (s.jetVisible) {
      // Exact frustum-synchronized left-to-right overhead sweep; Finale veil trails cleanly behind wing root/tail!
      const jetVisH = 2 * Math.max(20, s.camY - 65) * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
      const jetVisW = jetVisH * this.camera.aspect;
      const span = jetVisW + 92;
      const jx = s.camX + (s.jetProgress - 0.5) * span;
      this.jet.group.position.set(jx, 0, s.camZ);
      this.jet.bankPivot.rotation.x = 0;
      this.jet.updateFans(timeSec);

      const jetCenterFrac = 0.5 + (jx - s.camX) / jetVisW;
      const trailOffsetFrac = 18 / jetVisW; // keep curtain cleanly behind wing trailing edge so both wings & 4 engines show!
      s.finaleWipe = clamp(jetCenterFrac - trailOffsetFrac, 0, 1);
      if (s.p >= 0.978) s.finaleWipe = 1;
    } else if (s.p < 0.922) {
      s.finaleWipe = 0;
    }

    this.renderer.render(this.scene, this.camera);
    return s;
  }

  getStats(): VoyageStats {
    return {
      progress: this.state.p,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      pixelRatio: this.renderer.getPixelRatio(),
      isMobile: this.isMobile,
      rendererName: this.rendererName,
      cameraMode: this.state.cameraMode,
      containerHost: this.state.containerHost,
      horizonScreenY: this.state.horizonScreenY,
      loadedModels: [...this.loadedModels],
    };
  }

  dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.compileFrame);
    for (const h of this.warmupHandles) {
      if (h.kind === 'idle' && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(h.id);
      } else {
        window.clearTimeout(h.id);
      }
    }
    this.warmupHandles = [];
    this.envTarget?.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial) {
            m.map?.dispose();
          }
          m.dispose();
        });
      }
    });
    this.renderer.dispose();
  }
}
