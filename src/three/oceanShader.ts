import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vWorldXZ;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldXZ = worldPos.xz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vWorldXZ;

  uniform float uTime;
  uniform vec2 uShipPos;
  uniform float uWakeStrength;
  uniform float uOpacity;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vWorldXZ * 0.055;
    float n1 = fbm(uv + vec2(uTime * 0.06, -uTime * 0.14));
    float n2 = fbm(uv * 2.1 - vec2(uTime * 0.09, uTime * 0.12));
    float wave = n1 * 0.65 + n2 * 0.35;

    // Deep midnight-sapphire maritime palette matching cinematic satellite ocean
    vec3 abyss = vec3(0.016, 0.056, 0.155);
    vec3 deep = vec3(0.026, 0.108, 0.265);
    vec3 swell = vec3(0.055, 0.20, 0.42);
    vec3 col = mix(abyss, deep, smoothstep(0.26, 0.62, wave));
    col = mix(col, swell, smoothstep(0.54, 0.86, wave));

    // Crisp smooth sunlit wave-crest glints (zero blocky pixel squares at satellite altitude)
    float crest = smoothstep(0.68, 0.90, n2 * n1 * 2.25);
    float fineWave = smoothstep(0.76, 0.94, fbm(uv * 5.6 + vec2(-uTime * 0.22, uTime * 0.16)));
    col += vec3(0.66, 0.83, 1.0) * (pow(crest, 1.65) * 0.48 + fineWave * 0.24);

    // Ship-anchored stern wake & Kelvin V-bow ripples (ship sails +Z)
    vec2 rel = vWorldXZ - uShipPos;
    float behind = -rel.y; // positive behind stern
    float absX = abs(rel.x);

    float wakeMask = 0.0;
    if (behind > 16.0 && behind < 280.0) {
      float t = (behind - 16.0) / 264.0;
      float halfWidth = 6.8 + t * 22.0;
      float centerNoise = fbm(vec2(rel.x * 0.24, behind * 0.10 - uTime * 1.1));
      float corePlume = (1.0 - smoothstep(halfWidth * 0.12, halfWidth * 0.58, absX)) * (1.0 - t * 0.58);
      float outerPlume = (1.0 - smoothstep(halfWidth * 0.25, halfWidth, absX)) * (1.0 - t * 0.82);
      float frothy = smoothstep(0.24, 0.68, centerNoise) * outerPlume + smoothstep(0.32, 0.66, centerNoise) * corePlume * 0.72;
      wakeMask = max(wakeMask, frothy * 0.95);
    }

    // Sharp V-arms radiating from bow (+Z side at rel.y ~ 42)
    float fromBow = 42.0 - rel.y;
    if (fromBow > 0.0 && fromBow < 290.0) {
      float armX = 5.6 + fromBow * 0.25;
      float distToArm = abs(absX - armX);
      float armFade = 1.0 - fromBow / 290.0;
      float vFoam = (1.0 - smoothstep(0.45, 2.8 + fromBow * 0.012, distToArm)) * armFade;
      float vNoise = fbm(vec2(absX * 0.44, fromBow * 0.2 - uTime * 0.75));
      wakeMask = max(wakeMask, vFoam * (0.45 + 0.55 * vNoise) * 0.78);
    }

    // Bow spray crest + churning foam along ULCV hull walls
    float bowSpray = (1.0 - smoothstep(2.0, 9.5, absX)) * (1.0 - smoothstep(0.0, 8.0, abs(rel.y - 43.0)));
    wakeMask = max(wakeMask, bowSpray * smoothstep(0.28, 0.68, n2) * 0.88);
    float hullFoam = (1.0 - smoothstep(9.5, 16.0, absX)) * (1.0 - smoothstep(34.0, 48.0, abs(rel.y)));
    wakeMask = max(wakeMask, hullFoam * smoothstep(0.38, 0.76, n2) * 0.68);

    col = mix(col, vec3(0.91, 0.96, 1.0), clamp(wakeMask * uWakeStrength, 0.0, 0.96));

    gl_FragColor = vec4(col, uOpacity);
  }
`;

export function createOceanMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uShipPos: { value: new THREE.Vector2(24, 200) },
      uWakeStrength: { value: 0 },
      uOpacity: { value: 0 },
    },
  });
}
