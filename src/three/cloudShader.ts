import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Multi-layered domain-warped volumetric cumulus cloud shader (3/5-octave mix).
 * Renders crisp sunlit cauliflower ridges, cool slate-blue underside valleys,
 * and turbulent organic edges parting inward from viewport borders (1 draw call).
 */
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uCoverage;
  uniform float uAspect;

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

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(7.3, 13.7);
      a *= 0.5;
    }
    return v;
  }

  float fbm5(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(7.3, 13.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Aspect-corrected coordinates so clouds never stretch horizontally
    vec2 centered = (vUv - 0.5) * vec2(max(uAspect, 1.0), 1.0);
    float distEdge = length(centered * vec2(0.85, 1.15));

    // Gentle parallax wind drift + domain warping for organic billowy veins
    vec2 drift = vec2(uTime * 0.018, uTime * 0.009);
    vec2 p = centered * 2.65 + drift;
    vec2 warp = vec2(fbm3(p * 1.15 + vec2(2.1, 5.4)), fbm3(p * 1.15 + vec2(9.2, 1.7)));
    float nBase = fbm5(p + warp * 0.68);
    float nDetail = fbm3(p * 2.4 - warp * 0.45 + vec2(uTime * 0.025, 0.0));
    float cloudShape = nBase * 0.72 + nDetail * 0.28;

    // Sample offset toward sun direction (upper-left warm sunlight) to fake real 3D billow shading!
    vec2 sunDir = normalize(vec2(-0.65, 0.76));
    float nSun = fbm3(p + warp * 0.68 + sunDir * 0.14);
    float lightRidge = clamp((cloudShape - nSun) * 4.8 + 0.48, 0.0, 1.0);

    // Lower deck offset for secondary depth layer
    float nUnder = fbm3(centered * 1.9 + vec2(-1.8, 3.1) + drift * 0.55);

    // Soft cloud banks push inward cleanly from viewport edges without detached mid-ocean islands
    float threshold = mix(1.08, -0.22, smoothstep(0.0, 1.0, uCoverage));
    float radialBias = smoothstep(0.18, 0.94, distEdge) * 0.44;
    float densityRaw = cloudShape + radialBias - threshold;
    float alpha = smoothstep(0.0, 0.42, densityRaw);
    float innerSolid = smoothstep(0.24, 0.72, densityRaw);

    // Sunlit cumulus ramp with deeper slate-indigo troughs so pearl-white 747-8F jet pops cleanly
    vec3 deepShadow = vec3(0.42, 0.53, 0.70);
    vec3 coolMist = vec3(0.66, 0.75, 0.87);
    vec3 cloudMid = vec3(0.86, 0.90, 0.96);
    vec3 sunCrown = vec3(0.99, 0.99, 1.0);

    float shade = smoothstep(0.14, 0.84, cloudShape * 0.62 + lightRidge * 0.58 - (1.0 - innerSolid) * 0.14);
    vec3 col = mix(deepShadow, coolMist, smoothstep(0.06, 0.40, shade));
    col = mix(col, cloudMid, smoothstep(0.32, 0.68, shade));
    col = mix(col, sunCrown, smoothstep(0.58, 0.95, shade));

    // Blend cool underside veins inside denser cloud body so billowing troughs read richly 3D
    float vein = smoothstep(0.34, 0.70, nUnder) * (1.0 - lightRidge * 0.55) * innerSolid;
    col = mix(col, deepShadow * 0.95, vein * 0.46);

    // Airy wispy halo at thin outer edges so transition over dark ocean reads as mist, not blue cutouts
    float rim = (1.0 - innerSolid);
    col = mix(col, vec3(0.94, 0.96, 0.99), rim * 0.72);

    float baseAlpha = clamp(pow(alpha, 1.15) * smoothstep(0.0, 0.10, uCoverage), 0.0, 1.0);
    float finalAlpha = mix(baseAlpha, 1.0, smoothstep(0.95, 1.0, uCoverage));
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

export function createCloudMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    uniforms: {
      uTime: { value: 0 },
      uCoverage: { value: 0 },
      uAspect: { value: 16 / 9 },
    },
  });
}
