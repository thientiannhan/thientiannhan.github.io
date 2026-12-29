import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface ContainerTextureSet {
  side: THREE.CanvasTexture;
  roof: THREE.CanvasTexture;
  door: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
}

export function createHeroContainerTextures(code = 'TIAN-2026'): ContainerTextureSet {
  // Crisp 2K broadside 2048x512
  const [sc, sctx] = makeCanvas(2048, 512);
  sctx.fillStyle = '#D95427';
  sctx.fillRect(0, 0, 2048, 512);

  // Subtle vertical weathering gradient for studio realism
  const weather = sctx.createLinearGradient(0, 0, 0, 512);
  weather.addColorStop(0, 'rgba(255,220,196,0.12)');
  weather.addColorStop(0.5, 'rgba(0,0,0,0)');
  weather.addColorStop(1, 'rgba(30,10,4,0.22)');
  sctx.fillStyle = weather;
  sctx.fillRect(0, 0, 2048, 512);

  // Corrugated steel vertical ribs with dual highlight/shadow bevels
  for (let x = 44; x < 2004; x += 40) {
    sctx.fillStyle = 'rgba(0,0,0,0.2)';
    sctx.fillRect(x, 36, 12, 440);
    sctx.fillStyle = 'rgba(0,0,0,0.08)';
    sctx.fillRect(x + 12, 36, 4, 440);
    sctx.fillStyle = 'rgba(255,220,195,0.18)';
    sctx.fillRect(x + 16, 36, 10, 440);
  }
  // Top & bottom box-beam steel rails with rivets
  sctx.fillStyle = '#A03513';
  sctx.fillRect(0, 0, 2048, 38);
  sctx.fillRect(0, 474, 2048, 38);
  sctx.fillStyle = 'rgba(255,225,205,0.22)';
  sctx.fillRect(0, 38, 2048, 4);
  sctx.fillRect(0, 470, 2048, 4);

  // Cast steel ISO corner blocks with twistlock apertures
  sctx.fillStyle = '#4B1D0D';
  [[0, 0], [1992, 0], [0, 456], [1992, 456]].forEach(([x, y]) => {
    sctx.fillRect(x, y, 56, 56);
    sctx.fillStyle = '#1B0B06';
    sctx.fillRect(x + 16, y + 18, 24, 20);
    sctx.fillStyle = '#4B1D0D';
  });

  // Crisp industrial ISO stencils
  sctx.fillStyle = '#FFF9F5';
  sctx.font = '700 92px "JetBrains Mono", monospace';
  sctx.textBaseline = 'top';
  sctx.fillText(code, 108, 92);
  sctx.font = '600 42px "JetBrains Mono", monospace';
  sctx.fillStyle = 'rgba(255,247,242,0.92)';
  sctx.fillText('45G1 · AI × ERP', 108, 204);
  sctx.font = '500 34px "JetBrains Mono", monospace';
  sctx.fillStyle = 'rgba(255,247,242,0.86)';
  sctx.fillText('LOGISTICS SYSTEMS', 108, 388);
  sctx.fillText('MAX GROSS  32,500 KG', 1460, 106);
  sctx.fillText('TARE        3,780 KG', 1460, 158);
  sctx.fillText('PAYLOAD    28,720 KG', 1460, 210);

  // Corner hazard tape
  sctx.fillStyle = '#14171D';
  sctx.fillRect(1830, 372, 128, 34);
  sctx.fillStyle = '#F3B43F';
  for (let i = 0; i < 4; i++) {
    sctx.beginPath();
    sctx.moveTo(1836 + i * 30, 406);
    sctx.lineTo(1852 + i * 30, 406);
    sctx.lineTo(1866 + i * 30, 372);
    sctx.lineTo(1850 + i * 30, 372);
    sctx.closePath();
    sctx.fill();
  }

  // Roof 2048x512
  const [rc, rctx] = makeCanvas(2048, 512);
  rctx.fillStyle = '#DC5A2C';
  rctx.fillRect(0, 0, 2048, 512);
  for (let x = 40; x < 2008; x += 44) {
    rctx.fillStyle = 'rgba(0,0,0,0.16)';
    rctx.fillRect(x, 24, 14, 464);
    rctx.fillStyle = 'rgba(255,232,212,0.14)';
    rctx.fillRect(x + 14, 24, 12, 464);
  }
  rctx.strokeStyle = '#963212';
  rctx.lineWidth = 28;
  rctx.strokeRect(14, 14, 2020, 484);
  rctx.fillStyle = '#FFFFFF';
  rctx.font = '700 96px "JetBrains Mono", monospace';
  rctx.textAlign = 'center';
  rctx.textBaseline = 'middle';
  rctx.fillText(code, 1024, 256);
  rctx.font = '600 44px "JetBrains Mono", monospace';
  rctx.fillStyle = 'rgba(255,255,255,0.88)';
  rctx.fillText('45G1', 280, 256);
  rctx.fillText('40HC', 1768, 256);

  // Door end 512x512
  const [dc, dctx] = makeCanvas(512, 512);
  dctx.fillStyle = '#C9491F';
  dctx.fillRect(0, 0, 512, 512);
  dctx.strokeStyle = '#7E2A0E';
  dctx.lineWidth = 24;
  dctx.strokeRect(12, 12, 488, 488);
  // Rubber center door gasket
  dctx.fillStyle = '#1E1614';
  dctx.fillRect(248, 24, 16, 464);
  // 4 steel cam locking bars with handles
  [104, 184, 320, 400].forEach((x) => {
    dctx.fillStyle = '#94A3B8';
    dctx.fillRect(x, 34, 14, 444);
    dctx.fillStyle = '#E2E8F0';
    dctx.fillRect(x + 2, 34, 5, 444);
    dctx.fillStyle = '#334155';
    dctx.fillRect(x - 10, 316, 34, 18);
  });
  dctx.fillStyle = '#FFF7F2';
  dctx.font = '700 36px "JetBrains Mono", monospace';
  dctx.textAlign = 'center';
  dctx.fillText('TIAN', 140, 104);
  dctx.fillText('45G1', 372, 104);
  dctx.fillStyle = '#F3B43F';
  dctx.fillRect(36, 24, 440, 26);
  dctx.fillStyle = '#14171D';
  for (let i = 0; i < 8; i++) dctx.fillRect(44 + i * 54, 24, 24, 26);

  // Shared corrugation bump map (1024x256)
  const [bc, bctx] = makeCanvas(1024, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 1024, 256);
  for (let x = 20; x < 1004; x += 20) {
    bctx.fillStyle = '#E0E0E0';
    bctx.fillRect(x, 12, 8, 232);
    bctx.fillStyle = '#282828';
    bctx.fillRect(x + 8, 12, 6, 232);
  }

  // Painted steel roughness map (subtle worn highlights on ribs)
  const [rgc, rgctx] = makeCanvas(512, 128);
  rgctx.fillStyle = '#999999';
  rgctx.fillRect(0, 0, 512, 128);
  for (let x = 10; x < 502; x += 10) {
    rgctx.fillStyle = '#6E6E6E';
    rgctx.fillRect(x, 6, 4, 116);
  }

  return {
    side: finalizeTexture(sc, true),
    roof: finalizeTexture(rc, true),
    door: finalizeTexture(dc, true),
    bump: finalizeTexture(bc, false),
    roughness: finalizeTexture(rgc, false),
  };
}

/** Transparent-background ISO stencil decals applied cleanly over hero-container.glb corrugated steel. */
export function createHeroStencilOverlays(code = 'TIAN-2026'): {
  side: THREE.CanvasTexture;
  roof: THREE.CanvasTexture;
} {
  const [sc, sctx] = makeCanvas(2048, 512);
  sctx.clearRect(0, 0, 2048, 512);
  sctx.fillStyle = '#FFF9F5';
  sctx.font = '700 96px "JetBrains Mono", monospace';
  sctx.textBaseline = 'top';
  sctx.fillText(code, 96, 86);
  sctx.font = '600 42px "JetBrains Mono", monospace';
  sctx.fillStyle = 'rgba(255,247,242,0.92)';
  sctx.fillText('45G1 · AI × ERP', 96, 200);
  sctx.font = '500 34px "JetBrains Mono", monospace';
  sctx.fillStyle = 'rgba(255,247,242,0.88)';
  sctx.fillText('LOGISTICS SYSTEMS', 96, 384);
  sctx.fillText('MAX GROSS  32,500 KG', 1450, 96);
  sctx.fillText('TARE        3,780 KG', 1450, 148);
  sctx.fillText('PAYLOAD    28,720 KG', 1450, 200);
  // Corner hazard tape
  sctx.fillStyle = '#14171D';
  sctx.fillRect(1826, 368, 132, 34);
  sctx.fillStyle = '#F3B43F';
  for (let i = 0; i < 4; i++) {
    sctx.beginPath();
    sctx.moveTo(1832 + i * 31, 402);
    sctx.lineTo(1848 + i * 31, 402);
    sctx.lineTo(1862 + i * 31, 368);
    sctx.lineTo(1846 + i * 31, 368);
    sctx.closePath();
    sctx.fill();
  }

  const [rc, rctx] = makeCanvas(2048, 512);
  rctx.clearRect(0, 0, 2048, 512);
  rctx.fillStyle = '#FFFFFF';
  rctx.font = '700 112px "JetBrains Mono", monospace';
  rctx.textAlign = 'center';
  rctx.textBaseline = 'middle';
  rctx.fillText(code, 1024, 256);
  rctx.font = '600 46px "JetBrains Mono", monospace';
  rctx.fillStyle = 'rgba(255,255,255,0.9)';
  rctx.fillText('45G1', 260, 256);
  rctx.fillText('40HC', 1788, 256);

  return {
    side: finalizeTexture(sc, true),
    roof: finalizeTexture(rc, true),
  };
}

/** Shared corrugated container texture applied to yard & ship InstancedMesh stacks (huge realism lift!). */
export function createGenericCorrugatedTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 12; x < 500; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, 14, 5, 228);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x + 5, 14, 4, 228);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 246);

  const [b, bctx] = makeCanvas(512, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 256);
  for (let x = 12; x < 500; x += 16) {
    bctx.fillStyle = '#D8D8D8';
    bctx.fillRect(x, 14, 5, 228);
    bctx.fillStyle = '#383838';
    bctx.fillRect(x + 5, 14, 5, 228);
  }
  return { map: finalizeTexture(c, true), bump: finalizeTexture(b, false) };
}

/** Detailed 10-lug alloy wheel hub face texture */
export function createWheelRimTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#181E27';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  // Metallic alloy outer lip
  const g = ctx.createRadialGradient(cx - 18, cy - 18, 12, cx, cy, 122);
  g.addColorStop(0, '#F8FAFC');
  g.addColorStop(0.55, '#CBD5E1');
  g.addColorStop(0.88, '#64748B');
  g.addColorStop(1, '#334155');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  // Inner brake drum shadow recess
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.fill();

  // Center brushed dish
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();

  // 10 chrome lug nuts + 5 radial vent slots
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 5, 0, Math.PI * 2);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
      ctx.rotate(a);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-6, -12, 12, 24);
      ctx.restore();
    }
  }
  // Center hubcap
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D95427';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, true);
}

/** Steel cross-braced truss lattice texture for STS blue gantry crane girders */
export function createGantryLatticeTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#0C4A8E';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#1E6FD0';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.strokeStyle = '#062D5A';
  ctx.lineWidth = 10;
  for (let x = 0; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 8);
    ctx.lineTo(x + 64, 120);
    ctx.moveTo(x + 64, 8);
    ctx.lineTo(x, 120);
    ctx.stroke();
  }
  const tex = finalizeTexture(c, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

export function createHazardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 64);
  ctx.fillStyle = '#F3B43F';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#181B22';
  for (let x = -64; x < 192; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 64);
    ctx.lineTo(x + 36, 0);
    ctx.lineTo(x + 22, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = finalizeTexture(c, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  return tex;
}

export function createHighwayTileTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#161A22';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 18 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(244,246,250,0.75)';
  ctx.fillRect(22, 0, 7, 512);
  ctx.fillRect(483, 0, 7, 512);
  ctx.fillStyle = 'rgba(244,246,250,0.88)';
  [40, 224, 408].forEach((y) => ctx.fillRect(251, y, 10, 74));

  const tex = finalizeTexture(c, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createJunctionChevronTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(244,246,250,0.72)';
  ctx.lineWidth = 10;
  for (let i = 0; i < 6; i++) {
    const off = i * 44;
    ctx.beginPath();
    ctx.moveTo(40 + off, 56);
    ctx.lineTo(136 + off, 152);
    ctx.stroke();
  }
  return finalizeTexture(c, true);
}

/** Light neutral yard concrete for the T1 port apron (matches bright sky). */
export function createYardConcreteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#B8C4D0';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 178 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Expansion joints (khe mạch) every 128 px.
  ctx.strokeStyle = 'rgba(31,41,55,0.28)';
  ctx.lineWidth = 3;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  const tex = finalizeTexture(c, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 6);
  return tex;
}

export function createQuayConcreteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#E5E9F0';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 210 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(17,24,39,0.12)';
  ctx.lineWidth = 3;
  for (let p = 0; p < 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  const tex = finalizeTexture(c, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

/** High-resolution 2K top-down Boeing 747-8F cargo freighter (flying LEFT -> RIGHT) */
export function createCargoJetTextures(): { body: THREE.CanvasTexture; shadow: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(2048, 2048);
  ctx.clearRect(0, 0, 2048, 2048);

  // Swept main wings with subtle aluminum shading & flap tracks
  const wingGradU = ctx.createLinearGradient(500, 120, 1200, 920);
  wingGradU.addColorStop(0, '#E2E8F0');
  wingGradU.addColorStop(0.55, '#F8FAFC');
  wingGradU.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = wingGradU;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 5;

  // Upper wing
  ctx.beginPath();
  ctx.moveTo(1290, 912);
  ctx.lineTo(620, 96);
  ctx.lineTo(456, 120);
  ctx.lineTo(860, 912);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower wing
  const wingGradL = ctx.createLinearGradient(500, 1920, 1200, 1120);
  wingGradL.addColorStop(0, '#CBD5E1');
  wingGradL.addColorStop(0.55, '#F1F5F9');
  wingGradL.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = wingGradL;
  ctx.beginPath();
  ctx.moveTo(1290, 1136);
  ctx.lineTo(620, 1952);
  ctx.lineTo(456, 1928);
  ctx.lineTo(860, 1136);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Panel seams & trailing control flaps
  ctx.strokeStyle = 'rgba(100,116,139,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const f = 0.25 + i * 0.12;
    ctx.beginPath();
    ctx.moveTo(860 - f * 390, 912 - f * 790);
    ctx.lineTo(1290 - f * 660, 912 - f * 812);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(860 - f * 390, 1136 + f * 790);
    ctx.lineTo(1290 - f * 660, 1136 + f * 812);
    ctx.stroke();
  }
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.moveTo(940, 912);
  ctx.lineTo(520, 204);
  ctx.lineTo(464, 216);
  ctx.lineTo(852, 912);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(940, 1136);
  ctx.lineTo(520, 1844);
  ctx.lineTo(464, 1832);
  ctx.lineTo(852, 1136);
  ctx.closePath();
  ctx.fill();

  // Wingtip navy accents + nav lights (red port / green starboard)
  ctx.fillStyle = '#0A4595';
  ctx.fillRect(456, 96, 172, 36);
  ctx.fillRect(456, 1916, 172, 36);
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(466, 112, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(466, 1936, 14, 0, Math.PI * 2);
  ctx.fill();

  // Crisp wing registration TIAN-2026
  ctx.save();
  ctx.translate(820, 444);
  ctx.rotate(0.86);
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 62px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TIAN-2026', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(820, 1604);
  ctx.rotate(-0.86);
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 62px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TIAN-2026', 0, 0);
  ctx.restore();

  // 4 detailed GEnx turbofan nacelles with chrome intake rings
  const drawEngine = (ex: number, ey: number) => {
    const eg = ctx.createLinearGradient(ex, ey - 36, ex, ey + 36);
    eg.addColorStop(0, '#94A3B8');
    eg.addColorStop(0.38, '#F8FAFC');
    eg.addColorStop(0.75, '#CBD5E1');
    eg.addColorStop(1, '#475569');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.roundRect(ex - 86, ey - 36, 184, 72, 28);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Chrome intake lip
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.ellipse(ex + 86, ey, 18, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(ex + 88, ey, 10, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Exhaust cone
    ctx.fillStyle = '#334155';
    ctx.fillRect(ex - 96, ey - 20, 20, 40);
    ctx.fillStyle = '#475569';
    ctx.fillRect(ex - 54, ey - 28, 36, 56);
  };
  drawEngine(1096, 612);
  drawEngine(876, 356);
  drawEngine(1096, 1436);
  drawEngine(876, 1692);

  // Horizontal tail stabilizers
  ctx.fillStyle = '#F1F5F9';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(424, 960);
  ctx.lineTo(148, 688);
  ctx.lineTo(88, 712);
  ctx.lineTo(260, 976);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(424, 1088);
  ctx.lineTo(148, 1360);
  ctx.lineTo(88, 1336);
  ctx.lineTo(260, 1072);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wide-body cylindrical fuselage with studio curved lighting
  const fuseGrad = ctx.createLinearGradient(0, 888, 0, 1160);
  fuseGrad.addColorStop(0, '#94A3B8');
  fuseGrad.addColorStop(0.22, '#F1F5F9');
  fuseGrad.addColorStop(0.45, '#FFFFFF');
  fuseGrad.addColorStop(0.78, '#CBD5E1');
  fuseGrad.addColorStop(1, '#64748B');
  ctx.fillStyle = fuseGrad;
  ctx.beginPath();
  ctx.moveTo(152, 1024);
  ctx.quadraticCurveTo(192, 932, 448, 904);
  ctx.lineTo(1580, 904);
  ctx.quadraticCurveTo(1840, 916, 1924, 1024);
  ctx.quadraticCurveTo(1840, 1132, 1580, 1144);
  ctx.lineTo(448, 1144);
  ctx.quadraticCurveTo(192, 1116, 152, 1024);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Subtle upper-deck freighter hump seam & cargo door outlines
  ctx.strokeStyle = 'rgba(100,116,139,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(660, 948, 112, 152);
  ctx.strokeRect(1280, 948, 96, 152);

  // Terracotta + Cobalt cheatlines
  ctx.fillStyle = '#D95427';
  ctx.fillRect(420, 1006, 1240, 9);
  ctx.fillStyle = '#0A4595';
  ctx.fillRect(420, 1024, 1240, 11);

  // Raked cockpit windshield glare strip
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(1744, 1024, 68, -0.95, 0.95);
  ctx.arc(1732, 1024, 50, 0.85, -0.85, true);
  ctx.closePath();
  ctx.fill();

  // Vertical tail fin spine
  ctx.fillStyle = '#0A4595';
  ctx.fillRect(132, 1010, 316, 28);
  ctx.fillStyle = '#D95427';
  ctx.fillRect(204, 1012, 76, 24);

  // Matching soft blurred altitude shadow
  const [sc, sctx] = makeCanvas(512, 512);
  sctx.filter = 'blur(16px)';
  sctx.globalAlpha = 0.44;
  sctx.drawImage(c, 0, 0, 512, 512);
  sctx.globalCompositeOperation = 'source-in';
  sctx.filter = 'none';
  sctx.fillStyle = '#0B1628';
  sctx.fillRect(0, 0, 512, 512);

  return {
    body: finalizeTexture(c, true),
    shadow: finalizeTexture(sc, true),
  };
}

/** Crisp white ship bridge deck stencil (e.g., TIANLINE) visible from overhead satellite view */
export function createDeckStencilTexture(label: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 160);
  ctx.clearRect(0, 0, 1024, 160);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  ctx.font = '800 92px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '18px';
  ctx.fillText(label, 512, 82);
  return finalizeTexture(c, true);
}

/** Crisp overhead registration stencil positioned directly on swept cargo-jet upper wings */
export function createJetWingDecalTexture(label: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 1024);
  ctx.clearRect(0, 0, 1024, 1024);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Upper wing (-Z -> screen top)
  ctx.save();
  ctx.translate(450, 265);
  ctx.rotate(0.56);
  ctx.fillText(label, 0, 0);
  ctx.restore();
  // Lower wing (+Z -> screen bottom)
  ctx.save();
  ctx.translate(450, 759);
  ctx.rotate(-0.56);
  ctx.fillText(label, 0, 0);
  ctx.restore();
  return finalizeTexture(c, true);
}
