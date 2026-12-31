import type * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assetUrl } from '../utils/assetUrl';

export type PortfolioModelKey =
  | 'heroContainer'
  | 'semiTruckCab'
  | 'semiTruckTrailer'
  | 'reachStacker'
  | 'containerShip'
  | 'cargoPlane';

export interface GlbManifest {
  version?: string;
  source?: string;
  models: Partial<Record<PortfolioModelKey, string>>;
}

export type ModelSwapHandlers = Partial<Record<PortfolioModelKey, (scene: THREE.Group) => void>>;

const DEFAULT_PATHS: Record<PortfolioModelKey, string> = {
  heroContainer: '/assets/models/hero-container.glb',
  semiTruckCab: '/assets/models/semi-truck-cab.glb',
  semiTruckTrailer: '/assets/models/semi-truck-trailer.glb',
  reachStacker: '/assets/models/reach-stacker.glb',
  containerShip: '/assets/models/container-ship.glb',
  cargoPlane: '/assets/models/cargo-jet.glb',
};

function resolveModelUrl(raw: string): string {
  if (/^https?:\/\//.test(raw)) return raw;
  const cleaned = raw.replace(/^\.\//, '/');
  return assetUrl(cleaned.startsWith('/') ? cleaned : `/${cleaned}`);
}

/**
 * Loads optimized procedural GLB assets exported from src/3d-item/models/*.js
 * asynchronously after first paint. Each model swaps independently inside try/catch
 * so any failure silently retains the built-in procedural 3D baseline.
 */
export async function loadStagedPortfolioModels(
  handlers: ModelSwapHandlers,
  isCancelled: () => boolean = () => false,
  onFailure?: (key: PortfolioModelKey) => void,
): Promise<PortfolioModelKey[]> {
  if (typeof window === 'undefined') return [];

  let paths: Partial<Record<PortfolioModelKey, string>> = DEFAULT_PATHS;
  try {
    const res = await fetch(assetUrl('/assets/models/manifest.json'), { cache: 'no-cache' });
    if (res.ok) {
      const manifest = (await res.json()) as GlbManifest;
      if (manifest && manifest.models) {
        paths = manifest.models;
      }
    }
  } catch {
    // Fall back to default staged model paths
  }

  const loader = new GLTFLoader();
  const loaded: PortfolioModelKey[] = [];

  await Promise.all(
    (Object.entries(handlers) as Array<[PortfolioModelKey, ((scene: THREE.Group) => void) | undefined]>).map(
      async ([key, apply]) => {
        const rawUrl = paths[key] ?? DEFAULT_PATHS[key];
        if (!apply || isCancelled()) return;
        try {
          if (!rawUrl) throw new Error('Missing model URL');
          const gltf = await loader.loadAsync(resolveModelUrl(rawUrl));
          if (isCancelled()) return;
          if (!gltf.scene.getObjectByProperty('isMesh', true)) throw new Error('Empty model');
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              const isGlass = mats.some((m) => m.transparent && (m.opacity ?? 1) < 0.99);
              // Keep real cast shadows focused on hero truck & container (cuts shadow-pass draw calls in half!)
              const castOnThisModel =
                key === 'heroContainer' || key === 'semiTruckCab' || key === 'semiTruckTrailer';
              mesh.castShadow = castOnThisModel && !isGlass;
              mesh.receiveShadow = !isGlass;
            }
          });
          apply(gltf.scene);
          loaded.push(key);
        } catch (err) {
          if (isCancelled()) return;
          onFailure?.(key);
          console.warn(`[models] Failed to load ${key}:`, err);
        }
      },
    ),
  );

  return loaded;
}
