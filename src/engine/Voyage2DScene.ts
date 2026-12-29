import {
  CONT_H,
  CONT_L,
  CONT_W,
  CURVE_START_X,
  ROAD_X,
  SHIP_SLOT_LOCAL_Z,
  TRAILER_DECK_Y,
  TURN_R,
  Y_CONT_ON_TRAILER,
  Z_QUAY_EDGE,
  clamp,
  createEmptyVoyageState,
  evaluateVoyage,
  invLerp,
  lerp,
  sampleRoad,
  smoothstep,
  type VoyageState,
} from './voyageTimeline';
import type { VoyageStats } from '../types/portfolio';

const YARD_PALETTE = ['#0f5c8f', '#d86b7f', '#16395f', '#d95427', '#1d7a85', '#e2e8f0', '#2b6cb0'];
const SHIP_BAY_PALETTE = ['#1d4f7c', '#2b7a78', '#d95427', '#4a6b8a', '#cbd5e1', '#b45309', '#0f766e'];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a: string, b: string, t: number): string {
  const c = clamp(t);
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return `rgb(${Math.round(lerp(ar, br, c))}, ${Math.round(lerp(ag, bg, c))}, ${Math.round(lerp(ab, bb, c))})`;
}

/**
 * Full 6-phase HTML5 Canvas 2D fallback engine (T1-T6).
 * Driven by the exact same evaluateVoyage() timeline as WebGL Three.js so
 * users with disabled WebGL or mid-journey context loss keep every single handoff:
 * Reach-Stacker -> Semi-Truck -> Hydraulic Tracks -> 90deg Turn -> STS Gantry -> Ship -> Ocean -> Clouds + 747-8F Jet.
 */
export class Voyage2DScene {
  private ctx: CanvasRenderingContext2D;
  private isMobile: boolean;
  private width = 1440;
  private height = 900;
  private dpr = 1;
  private state: VoyageState = createEmptyVoyageState();
  private cloudSprite: HTMLCanvasElement;
  private jetSprite: HTMLCanvasElement;
  private wavePattern: CanvasPattern | null;

  constructor(canvas: HTMLCanvasElement, isMobile: boolean) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.isMobile = isMobile;
    this.cloudSprite = this.buildCloudSprite();
    this.jetSprite = this.buildJetSprite();
    this.wavePattern = this.buildWavePattern();
    this.resize(window.innerWidth, window.innerHeight);
    this.update(0, 0);
  }

  private buildWavePattern(): CanvasPattern | null {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 152;
    const g = c.getContext('2d');
    if (!g) return null;
    g.strokeStyle = 'rgba(186, 230, 253, 0.14)';
    g.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) {
      const baseY = row * 38 + 18;
      g.beginPath();
      for (let x = 0; x <= 320; x += 16) {
        const y = baseY + Math.sin((x / 320) * Math.PI * 2 + row * 1.4) * 3.5;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    return this.ctx.createPattern(c, 'repeat');
  }

  private buildCloudSprite(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 540;
    const g = c.getContext('2d')!;
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Cool slate-blue base cumulus under-layer
    g.fillStyle = '#dce6f2';
    g.fillRect(0, 0, c.width, c.height);

    for (let i = 0; i < 64; i++) {
      const cx = rand() * c.width;
      const cy = rand() * c.height;
      const r = 65 + rand() * 140;
      const grad = g.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      grad.addColorStop(0, 'rgba(116, 141, 174, 0.36)');
      grad.addColorStop(0.65, 'rgba(150, 172, 200, 0.18)');
      grad.addColorStop(1, 'rgba(150, 172, 200, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    }

    // Warm sunlit cauliflower crowns
    for (let i = 0; i < 110; i++) {
      const cx = rand() * c.width;
      const cy = rand() * c.height;
      const r = 38 + rand() * 105;
      const grad = g.createRadialGradient(cx - r * 0.22, cy - r * 0.2, r * 0.08, cx, cy, r);
      grad.addColorStop(0, 'rgba(255, 253, 248, 0.72)');
      grad.addColorStop(0.55, 'rgba(232, 240, 249, 0.42)');
      grad.addColorStop(1, 'rgba(220, 232, 246, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  }

  private buildJetSprite(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 820;
    const g = c.getContext('2d')!;
    const cx = 480;
    const cy = 410;

    g.save();
    g.translate(cx, cy);

    // Subtle soft cloud shadow beneath aircraft
    g.save();
    g.translate(-16, 18);
    g.fillStyle = 'rgba(30, 58, 95, 0.14)';
    g.beginPath();
    g.ellipse(0, 0, 390, 42, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Swept main wings (nose pointing +X right)
    const wingGrad = g.createLinearGradient(-180, -340, 120, 340);
    wingGrad.addColorStop(0, '#cfd8e3');
    wingGrad.addColorStop(0.5, '#f1f5f9');
    wingGrad.addColorStop(1, '#dbe4ee');
    g.fillStyle = wingGrad;
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 2;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(118, side * 26);
      g.lineTo(-148, side * 356);
      g.lineTo(-210, side * 348);
      g.lineTo(-112, side * 32);
      g.closePath();
      g.fill();
      g.stroke();

      // Flap & panel lines
      g.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-25, side * 32);
      g.lineTo(-176, side * 350);
      g.stroke();

      // Winglet tip accent
      g.fillStyle = '#d95427';
      g.beginPath();
      g.moveTo(-148, side * 356);
      g.lineTo(-178, side * 372);
      g.lineTo(-210, side * 348);
      g.closePath();
      g.fill();

      // Twin turbofan engines per wing
      for (const [ex, ey, er] of [
        [24, side * 124, 21],
        [-58, side * 226, 19],
      ] as const) {
        g.fillStyle = '#475569';
        g.fillRect(ex - 26, ey - er * 0.68, 52, er * 1.36);
        g.fillStyle = '#e2e8f0';
        g.beginPath();
        g.roundRect(ex - 30, ey - er, 68, er * 2, 10);
        g.fill();
        g.strokeStyle = '#64748b';
        g.lineWidth = 1.8;
        g.stroke();
        g.fillStyle = '#0f172a';
        g.fillRect(ex + 29, ey - er * 0.72, 10, er * 1.44);
      }
      g.fillStyle = wingGrad;
      g.strokeStyle = '#94a3b8';
      g.lineWidth = 2;
    }

    // Horizontal stabilizers (tailplane)
    for (const side of [-1, 1]) {
      g.fillStyle = '#e2e8f0';
      g.beginPath();
      g.moveTo(-266, side * 18);
      g.lineTo(-378, side * 144);
      g.lineTo(-418, side * 136);
      g.lineTo(-348, side * 18);
      g.closePath();
      g.fill();
      g.stroke();
    }

    // Fuselage body
    const bodyGrad = g.createLinearGradient(0, -48, 0, 48);
    bodyGrad.addColorStop(0, '#cbd5e1');
    bodyGrad.addColorStop(0.32, '#ffffff');
    bodyGrad.addColorStop(0.68, '#f8fafc');
    bodyGrad.addColorStop(1, '#cbd5e1');
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.moveTo(416, 0);
    g.bezierCurveTo(400, -34, 330, -44, 240, -44);
    g.lineTo(-270, -42);
    g.bezierCurveTo(-360, -36, -408, -14, -422, 0);
    g.bezierCurveTo(-408, 14, -360, 36, -270, 42);
    g.lineTo(240, 44);
    g.bezierCurveTo(330, 44, 400, 34, 416, 0);
    g.closePath();
    g.fill();
    g.strokeStyle = '#64748b';
    g.lineWidth = 2;
    g.stroke();

    // Blue & orange livery stripes
    g.fillStyle = '#0A4595';
    g.fillRect(-310, 4, 590, 9);
    g.fillStyle = '#d95427';
    g.fillRect(-310, -11, 590, 8);

    // Freighter upper hump cockpit windshield
    g.fillStyle = '#0f172a';
    g.beginPath();
    g.moveTo(356, -15);
    g.quadraticCurveTo(378, 0, 356, 15);
    g.lineTo(338, 18);
    g.quadraticCurveTo(356, 0, 338, -18);
    g.closePath();
    g.fill();

    // Vertical tail fin spine
    g.fillStyle = '#0A4595';
    g.beginPath();
    g.roundRect(-416, -6, 108, 12, 5);
    g.fill();

    // Stencil mark on lower wing
    g.save();
    g.translate(-90, 178);
    g.rotate(0.55);
    g.fillStyle = '#0e1726';
    g.font = '700 26px "JetBrains Mono", monospace';
    g.fillText('TIAN-2026', -68, 8);
    g.restore();

    g.restore();
    return c;
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.isMobile = width <= 768;
    // Cap Canvas 2D DPR at 1.25 on both desktop and mobile to stay comfortably under 18ms p95
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const canvas = this.ctx.canvas;
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private drawAlloyWheel(x: number, y: number, r: number, spin: number): void {
    const g = this.ctx;
    g.save();
    g.translate(x, y);
    g.fillStyle = '#181c24';
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#334155';
    g.lineWidth = Math.max(1, r * 0.1);
    g.stroke();

    g.fillStyle = '#cbd5e1';
    g.beginPath();
    g.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    g.fill();

    g.rotate(spin);
    g.fillStyle = '#1e293b';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.beginPath();
      g.arc(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.085, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#b91c1c';
    g.beginPath();
    g.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  private drawHazardBar(x: number, y: number, w: number, h: number): void {
    const g = this.ctx;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = '#f3b43f';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#14171d';
    const step = Math.max(6, h * 1.4);
    for (let sx = x - h * 2; sx < x + w + h * 2; sx += step) {
      g.beginPath();
      g.moveTo(sx, y + h);
      g.lineTo(sx + step * 0.45, y + h);
      g.lineTo(sx + step * 0.45 + h * 0.85, y);
      g.lineTo(sx + h * 0.85, y);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  private drawSideHeroContainer(cx: number, cy: number, px: number, contYaw: number): void {
    const g = this.ctx;
    const facingBroadside = Math.abs(Math.cos(contYaw));
    const visL = Math.max(CONT_W, Math.hypot(CONT_L * Math.cos(contYaw), CONT_W * Math.sin(contYaw)));
    const w = visL * px;
    const h = CONT_H * px;
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;

    g.save();
    // Base corrugated orange box
    const grad = g.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#e26234');
    grad.addColorStop(0.5, '#d95427');
    grad.addColorStop(1, '#b63e18');
    g.fillStyle = grad;
    g.fillRect(x, y, w, h);

    // Corrugation ribs
    const ribStep = Math.max(4, px * 0.24);
    for (let rx = x + ribStep; rx < x + w - ribStep * 0.5; rx += ribStep) {
      g.fillStyle = 'rgba(0,0,0,0.16)';
      g.fillRect(rx, y + h * 0.08, ribStep * 0.34, h * 0.84);
      g.fillStyle = 'rgba(255,220,196,0.16)';
      g.fillRect(rx + ribStep * 0.34, y + h * 0.08, ribStep * 0.26, h * 0.84);
    }

    // Steel top/bottom rails & corner castings
    g.fillStyle = '#8e2f10';
    const railH = Math.max(3, h * 0.08);
    g.fillRect(x, y, w, railH);
    g.fillRect(x, y + h - railH, w, railH);
    g.fillStyle = '#4b1d0d';
    const cSz = Math.max(5, h * 0.11);
    g.fillRect(x, y, cSz, cSz);
    g.fillRect(x + w - cSz, y, cSz, cSz);
    g.fillRect(x, y + h - cSz, cSz, cSz);
    g.fillRect(x + w - cSz, y + h - cSz, cSz, cSz);

    if (facingBroadside < 0.45) {
      // End-on double doors with cam lock bars
      g.fillStyle = '#1e1614';
      g.fillRect(cx - 1.5, y + railH, 3, h - railH * 2);
      for (const f of [-0.3, -0.14, 0.14, 0.3]) {
        g.fillStyle = '#cbd5e1';
        g.fillRect(cx + w * f - 1.5, y + railH * 1.2, 3, h - railH * 2.4);
      }
      g.fillStyle = '#fff7f2';
      g.font = `700 ${Math.max(8, Math.round(px * 0.28))}px "JetBrains Mono", monospace`;
      g.textAlign = 'center';
      g.fillText('TIAN', cx, y + h * 0.36);
    } else {
      // Broadside ISO stencils
      g.save();
      g.globalAlpha = smoothstep(invLerp(0.45, 0.85, facingBroadside));
      g.fillStyle = '#fff9f5';
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.font = `700 ${Math.max(10, Math.round(px * 0.56))}px "JetBrains Mono", monospace`;
      g.fillText('TIAN-2026', x + w * 0.06, y + h * 0.17);
      g.font = `600 ${Math.max(7, Math.round(px * 0.25))}px "JetBrains Mono", monospace`;
      g.fillText('45G1 · AI × ERP', x + w * 0.06, y + h * 0.4);
      g.fillText('LOGISTICS SYSTEMS', x + w * 0.06, y + h * 0.74);

      g.textAlign = 'right';
      g.font = `500 ${Math.max(6, Math.round(px * 0.19))}px "JetBrains Mono", monospace`;
      g.fillText('MAX GROSS 32,500 KG', x + w * 0.94, y + h * 0.2);
      g.fillText('PAYLOAD   28,720 KG', x + w * 0.94, y + h * 0.34);
      this.drawHazardBar(x + w * 0.85, y + h * 0.73, w * 0.09, Math.max(4, h * 0.08));
      g.restore();
    }
    g.restore();
  }

  private renderSideScene(s: VoyageState, alpha: number): void {
    const g = this.ctx;
    const fovRad = (s.camFov * Math.PI) / 180;
    const dist = Math.max(10, Math.hypot(s.camY - s.targetY, s.camZ - s.targetZ));
    const px = this.height / (2 * dist * Math.tan(fovRad * 0.5));
    const sx = (wx: number) => this.width * 0.5 + (wx - s.targetX) * px;
    const sy = (wy: number) => this.height * 0.5 - (wy - s.targetY) * px;
    const groundY = sy(0);

    // Sync exact ground projection for the rising dark Tracks drawer!
    s.horizonScreenY = clamp((groundY / this.height) * 100, 32, 98);

    g.save();
    g.globalAlpha = alpha;

    // Sky gradient: daylight -> sunset -> pure white
    const topCol = s.skyMix <= 1 ? mixHex('#8ec5ee', '#d88765', s.skyMix) : mixHex('#d88765', '#ffffff', s.skyMix - 1);
    const botCol = s.skyMix <= 1 ? mixHex('#eef6fc', '#fce2b6', s.skyMix) : mixHex('#fce2b6', '#ffffff', s.skyMix - 1);
    const skyGrad = g.createLinearGradient(0, 0, 0, Math.max(10, groundY));
    skyGrad.addColorStop(0, topCol);
    skyGrad.addColorStop(1, botCol);
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, this.width, Math.max(this.height, groundY));

    // Soft sun halo while daylight/sunset
    if (s.skyMix < 1.85) {
      const sunAlpha = clamp(1 - Math.max(0, s.skyMix - 0.8), 0, 1);
      const sunX = this.width * 0.62;
      const sunY = Math.max(80, groundY * 0.34);
      const sg = g.createRadialGradient(sunX, sunY, 10, sunX, sunY, this.width * 0.24);
      sg.addColorStop(0, `rgba(255, 250, 232, ${0.82 * sunAlpha})`);
      sg.addColorStop(0.35, `rgba(255, 224, 152, ${0.32 * sunAlpha})`);
      sg.addColorStop(1, 'rgba(255, 224, 152, 0)');
      g.fillStyle = sg;
      g.fillRect(0, 0, this.width, Math.max(10, groundY));
    }

    // Dark yard ground & asphalt band below horizon
    const groundAlpha = s.p < 0.39 ? 1 : Math.max(0, 1 - (s.p - 0.39) / 0.04);
    g.fillStyle = `rgba(14, 17, 23, ${groundAlpha})`;
    g.fillRect(0, groundY, this.width, this.height - groundY);

    // Subtle moving lane stripes during T2 highway roll
    if (s.p >= 0.2 && s.p < 0.42) {
      g.fillStyle = `rgba(241, 245, 249, ${0.18 * groundAlpha})`;
      const offset = ((s.wheelSpin * 0.9) % 4) * px;
      for (let lx = -offset; lx < this.width + px * 4; lx += px * 4) {
        g.fillRect(lx, groundY + 4, px * 1.8, 3);
      }
    }

    // Yard 4x5 corrugated container stacks sliding right during T1
    if (s.yardStacksOpacity > 0.01) {
      g.save();
      g.globalAlpha = alpha * s.yardStacksOpacity;
      for (let c = 0; c < 4; c++) {
        const stackH = c === 0 ? 4 : c === 3 ? 5 : 3 + (c % 2);
        for (let r = 0; r < stackH; r++) {
          const wx = s.yardStacksX + 5.8 + c * (CONT_W + 0.35);
          const wy = CONT_H * 0.5 + r * (CONT_H + 0.06);
          const bx = sx(wx) - (CONT_W * px) * 0.5;
          const by = sy(wy) - (CONT_H * px) * 0.5;
          const bw = CONT_W * px;
          const bh = CONT_H * px;
          g.fillStyle = YARD_PALETTE[(c * 3 + r * 2) % YARD_PALETTE.length];
          g.fillRect(bx, by, bw, bh);
          g.fillStyle = 'rgba(0,0,0,0.14)';
          for (let rx = bx + 5; rx < bx + bw - 3; rx += Math.max(5, bw * 0.14)) {
            g.fillRect(rx, by + bh * 0.08, 2, bh * 0.84);
          }
          g.strokeStyle = 'rgba(15,23,42,0.28)';
          g.lineWidth = 1;
          g.strokeRect(bx, by, bw, bh);
        }
      }
      // Row-0 navy pedestal container seated directly under TIAN-2026 pickup slot (x = 2.6, y = CONT_H * 0.5)
      const pbx = sx(s.yardStacksX + 2.6) - (CONT_W * px) * 0.5;
      const pby = sy(CONT_H * 0.5) - (CONT_H * px) * 0.5;
      const pbw = CONT_W * px;
      const pbh = CONT_H * px;
      g.fillStyle = '#16395f';
      g.fillRect(pbx, pby, pbw, pbh);
      g.fillStyle = 'rgba(0,0,0,0.16)';
      for (let rx = pbx + 5; rx < pbx + pbw - 3; rx += Math.max(5, pbw * 0.14)) {
        g.fillRect(rx, pby + pbh * 0.08, 2, pbh * 0.84);
      }
      g.strokeStyle = 'rgba(15,23,42,0.34)';
      g.lineWidth = 1;
      g.strokeRect(pbx, pby, pbw, pbh);
      g.restore();
    }

    // Reach-Stacker lifting & placing TIAN-2026
    if (s.stackerVisible && s.stackerOpacity > 0.01) {
      g.save();
      g.globalAlpha = alpha * s.stackerOpacity;
      const bodyX = s.stackerPosX - 4.4;
      const spreaderY = s.stackerLiftY + CONT_H * 0.5 + 0.65;

      // Ground pad shadow
      g.fillStyle = 'rgba(148, 163, 184, 0.24)';
      g.fillRect(sx(bodyX - 4.8), groundY - 4, px * 9.5, 8);

      // Telescopic boom & hydraulic pistons
      const pX = sx(bodyX - 2.1);
      const pY = sy(3.15);
      const hX = sx(s.stackerPosX);
      const hY = sy(spreaderY);
      g.strokeStyle = '#1e293b';
      g.lineWidth = Math.max(6, px * 0.9);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(pX, pY);
      g.lineTo(hX, hY);
      g.stroke();
      g.strokeStyle = '#cbd5e1';
      g.lineWidth = Math.max(2, px * 0.26);
      g.beginPath();
      g.moveTo(sx(bodyX + 0.6), sy(2.2));
      g.lineTo(lerp(pX, hX, 0.45), lerp(pY, hY, 0.45));
      g.stroke();

      // Sculpted blue industrial chassis
      g.fillStyle = '#0A4595';
      g.beginPath();
      g.moveTo(sx(bodyX - 4.4), sy(1.0));
      g.lineTo(sx(bodyX - 4.1), sy(2.85));
      g.lineTo(sx(bodyX + 0.9), sy(2.85));
      g.lineTo(sx(bodyX + 2.4), sy(1.9));
      g.lineTo(sx(bodyX + 2.2), sy(1.0));
      g.closePath();
      g.fill();
      // Orange stripe
      g.fillStyle = '#d95427';
      g.fillRect(sx(bodyX - 4.05), sy(1.8), px * 5.8, Math.max(2, px * 0.2));
      // Operator cab
      g.fillStyle = '#1d4ed8';
      g.fillRect(sx(bodyX - 0.8), sy(4.25), px * 2.0, px * 1.45);
      g.fillStyle = '#bae6fd';
      g.fillRect(sx(bodyX + 0.45), sy(4.05), px * 0.65, px * 0.95);

      // Large planetary tires
      this.drawAlloyWheel(sx(bodyX + 1.15), sy(1.05), px * 1.05, s.stackerPosX * 0.6);
      this.drawAlloyWheel(sx(bodyX - 3.05), sy(0.95), px * 0.95, s.stackerPosX * 0.6);

      // Spreader hazard bar + animated clamps
      const spreadLen = Math.max(CONT_W + 0.5, Math.hypot(CONT_L * Math.cos(s.contYaw), CONT_W * Math.sin(s.contYaw)) + 0.4);
      const sw = spreadLen * px;
      const sh = Math.max(6, px * 0.52);
      this.drawHazardBar(hX - sw * 0.5, hY - sh * 0.3, sw, sh);
      const jawGap = s.stackerSpreaderOpen * px * 0.68;
      g.fillStyle = '#0f172a';
      g.fillRect(hX - sw * 0.5 - jawGap, hY + sh * 0.55, Math.max(4, px * 0.28), px * 0.72);
      g.fillRect(hX + sw * 0.5 + jawGap - Math.max(4, px * 0.28), hY + sh * 0.55, Math.max(4, px * 0.28), px * 0.72);
      g.restore();
    }

    // Semi-truck backing under container during T1 and rolling through T2 (aligned to KINGPIN_TO_CONT = 5.17)
    if (s.truckVisible) {
      const kx = s.kingpinX;
      // Skeletal 40ft trailer deck
      g.fillStyle = '#1e293b';
      g.fillRect(sx(kx - 11.27), sy(TRAILER_DECK_Y + 0.02), px * 12.0, Math.max(4, px * 0.42));
      g.fillStyle = '#475569';
      g.fillRect(sx(kx - 11.27), sy(TRAILER_DECK_Y - 0.18), px * 12.0, Math.max(2, px * 0.14));

      // Sculpted Euro semi-truck cab
      g.fillStyle = '#1e293b';
      g.beginPath();
      g.moveTo(sx(kx + 1.03), sy(0.86));
      g.lineTo(sx(kx + 1.03), sy(3.96));
      g.lineTo(sx(kx + 3.65), sy(3.96));
      g.lineTo(sx(kx + 4.30), sy(2.35));
      g.lineTo(sx(kx + 4.30), sy(0.86));
      g.closePath();
      g.fill();
      // Raked blue-tinted windshield
      g.fillStyle = '#bae6fd';
      g.beginPath();
      g.moveTo(sx(kx + 2.95), sy(3.56));
      g.lineTo(sx(kx + 3.62), sy(3.56));
      g.lineTo(sx(kx + 4.05), sy(2.42));
      g.lineTo(sx(kx + 2.95), sy(2.42));
      g.closePath();
      g.fill();
      // Orange livery stripe + chrome fuel tank & exhaust stack
      g.fillStyle = '#d95427';
      g.fillRect(sx(kx + 1.03), sy(1.92), px * 3.22, Math.max(3, px * 0.22));
      g.fillStyle = '#cbd5e1';
      g.fillRect(sx(kx + 0.84), sy(3.96), px * 0.22, px * 2.15);
      g.fillRect(sx(kx + 1.05), sy(1.25), px * 1.35, px * 0.55);

      // Spinning alloy wheels (rear tridem + drive + steer)
      for (const wx of [kx - 8.57, kx - 7.32, kx - 6.07, kx + 0.19, kx + 3.3]) {
        this.drawAlloyWheel(sx(wx), sy(0.62), px * 0.58, -s.wheelSpin);
      }
    }

    // Hero container TIAN-2026 carried cleanly from Stacker -> Trailer
    if (s.p < 0.945) {
      this.drawSideHeroContainer(sx(s.contX), sy(s.contY), px, s.contYaw);
    }

    g.restore();
  }

  private renderTopDownScene(s: VoyageState, alpha: number, timeSec: number): void {
    const g = this.ctx;
    const fovRad = (s.camFov * Math.PI) / 180;
    const px = this.height / (2 * Math.max(12, s.camY) * Math.tan(fovRad * 0.5));
    const tx = (wx: number) => this.width * 0.5 + (wx - s.targetX) * px;
    const ty = (wz: number) => this.height * 0.5 + (wz - s.targetZ) * px;

    g.save();
    g.globalAlpha = alpha;

    // Pure white editorial canvas behind road & quay
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, this.width, this.height);

    // Animated deep sapphire ocean below quay edge
    if (s.oceanOpacity > 0.01) {
      const seaTop = ty(Z_QUAY_EDGE);
      g.save();
      g.globalAlpha = alpha * s.oceanOpacity;
      const seaGrad = g.createLinearGradient(0, Math.max(0, seaTop), 0, this.height);
      seaGrad.addColorStop(0, '#072247');
      seaGrad.addColorStop(0.55, '#0b2f60');
      seaGrad.addColorStop(1, '#081e3f');
      g.fillStyle = seaGrad;
      g.fillRect(0, Math.max(0, seaTop), this.width, this.height - Math.max(0, seaTop));

      // Pre-rendered repeating ocean wave crests (zero per-frame sin() path loops)
      if (this.wavePattern) {
        const waveOffX = (timeSec * 14) % 320;
        const waveOffY = (timeSec * 6) % 152;
        g.save();
        g.translate(waveOffX - 320, waveOffY - 152);
        g.fillStyle = this.wavePattern;
        g.fillRect(0, Math.max(0, seaTop) + 152 - waveOffY, this.width + 640, this.height + 304);
        g.restore();
      }

      // Animated V-shaped bow wake & stern wash behind sailing ship
      if (s.wakeStrength > 0.02) {
        const shipCx = tx(ROAD_X);
        const sternY = ty(s.shipZ - 32);
        const bowY = ty(s.shipZ + 32);
        g.strokeStyle = `rgba(224, 242, 254, ${0.42 * s.wakeStrength})`;
        g.lineWidth = Math.max(2, px * 1.15);
        g.beginPath();
        g.moveTo(shipCx - px * 6, bowY - px * 8);
        g.lineTo(shipCx - px * 26, bowY - px * 110);
        g.moveTo(shipCx + px * 6, bowY - px * 8);
        g.lineTo(shipCx + px * 26, bowY - px * 110);
        g.stroke();

        const foamGrad = g.createLinearGradient(shipCx, sternY, shipCx, sternY - px * 64);
        foamGrad.addColorStop(0, `rgba(224, 242, 254, ${0.52 * s.wakeStrength})`);
        foamGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
        g.fillStyle = foamGrad;
        g.beginPath();
        g.moveTo(shipCx - px * 5.2, sternY);
        g.lineTo(shipCx + px * 5.2, sternY);
        g.lineTo(shipCx + px * 14, sternY - px * 64);
        g.lineTo(shipCx - px * 14, sternY - px * 64);
        g.closePath();
        g.fill();
      }
      g.restore();
    }

    // Concrete port quay apron + yellow safety edge + flanking container stacks
    if (s.quayOpacity > 0.01) {
      g.save();
      g.globalAlpha = alpha * s.quayOpacity;
      const qTop = ty(Z_QUAY_EDGE - 30);
      const qBot = ty(Z_QUAY_EDGE);
      g.fillStyle = '#e8edf3';
      g.fillRect(0, qTop, this.width, Math.max(0, qBot - qTop));
      g.strokeStyle = '#cbd5e1';
      g.lineWidth = 1;
      for (let gx = 0; gx < this.width; gx += px * 6) {
        g.beginPath();
        g.moveTo(gx, qTop);
        g.lineTo(gx, qBot);
        g.stroke();
      }
      // Yellow quay edge line
      g.fillStyle = '#eab308';
      g.fillRect(0, qBot - Math.max(3, px * 0.45), this.width, Math.max(4, px * 0.65));

      // Flanking quay container blocks (left & right of road corridor)
      for (const side of [-1, 1]) {
        for (let r = 0; r < 3; r++) {
          for (let col = 0; col < 2; col++) {
            const bx = tx(ROAD_X + side * (14 + col * 13));
            const bz = ty(Z_QUAY_EDGE - 8 - r * 4.2);
            const cw = 11.4 * px;
            const ch = 2.6 * px;
            g.fillStyle = YARD_PALETTE[(r * 2 + col + (side > 0 ? 1 : 3)) % YARD_PALETTE.length];
            g.fillRect(bx - cw * 0.5, bz - ch * 0.5, cw, ch);
            g.strokeStyle = 'rgba(15,23,42,0.22)';
            g.strokeRect(bx - cw * 0.5, bz - ch * 0.5, cw, ch);
          }
        }
      }
      g.restore();
    }

    // Highway spline (horizontal -> 90deg right curve -> vertical to quay edge)
    if (s.highwayOpacity > 0.01) {
      g.save();
      g.globalAlpha = alpha * s.highwayOpacity;
      const roadW = 10.5 * px;
      const shoulderW = 9.4 * px;

      const strokeRoadPath = () => {
        g.beginPath();
        g.moveTo(tx(-30), ty(0));
        g.lineTo(tx(CURVE_START_X), ty(0));
        g.arc(tx(CURVE_START_X), ty(TURN_R), TURN_R * px, -Math.PI * 0.5, 0, false);
        g.lineTo(tx(ROAD_X), ty(Z_QUAY_EDGE));
      };

      g.lineCap = 'butt';
      g.lineJoin = 'round';
      g.strokeStyle = '#334155';
      g.lineWidth = roadW;
      strokeRoadPath();
      g.stroke();

      g.strokeStyle = '#f8fafc';
      g.lineWidth = shoulderW;
      strokeRoadPath();
      g.stroke();

      g.strokeStyle = '#334155';
      g.lineWidth = shoulderW - Math.max(3, px * 0.42);
      strokeRoadPath();
      g.stroke();

      g.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      g.lineWidth = Math.max(1.5, px * 0.24);
      g.setLineDash([px * 3.0, px * 2.4]);
      strokeRoadPath();
      g.stroke();
      g.setLineDash([]);
      g.restore();
    }

    // Panamax Container Ship (3 deck bays; Row 1 Dead Center holds TIAN-2026)
    if (s.shipVisible) {
      const scx = tx(ROAD_X);
      const scy = ty(s.shipZ);
      const hullW = 17.6 * px;
      const hullL = 64 * px;

      g.save();
      g.translate(scx, scy);

      // Hull silhouette pointing +Z down
      g.fillStyle = '#253954';
      g.beginPath();
      g.moveTo(-hullW * 0.5, -hullL * 0.44);
      g.lineTo(hullW * 0.5, -hullL * 0.44);
      g.lineTo(hullW * 0.5, hullL * 0.28);
      g.quadraticCurveTo(hullW * 0.42, hullL * 0.46, 0, hullL * 0.54);
      g.quadraticCurveTo(-hullW * 0.42, hullL * 0.46, -hullW * 0.5, hullL * 0.28);
      g.closePath();
      g.fill();
      g.strokeStyle = '#0f172a';
      g.lineWidth = Math.max(1, px * 0.2);
      g.stroke();

      // White bridge superstructure aft (top)
      g.fillStyle = '#f8fafc';
      g.fillRect(-hullW * 0.45, -hullL * 0.39, hullW * 0.9, hullL * 0.08);
      g.fillStyle = '#0A4595';
      g.fillRect(-hullW * 0.12, -hullL * 0.42, hullW * 0.24, hullL * 0.06);

      // 3 deck bays x 5 slots (slot 2 of bay 0 at SHIP_SLOT_LOCAL_Z is reserved for hero TIAN-2026!)
      const bays = [SHIP_SLOT_LOCAL_Z, SHIP_SLOT_LOCAL_Z + 14.5, SHIP_SLOT_LOCAL_Z + 29];
      bays.forEach((bz, bi) => {
        for (let slot = -2; slot <= 2; slot++) {
          if (bi === 0 && slot === 0) continue; // reserved dead-center hero bay
          const sxSlot = slot * 2.95 * px;
          const sySlot = bz * px;
          const cw = 2.4 * px;
          const ch = 12.0 * px;
          g.fillStyle = SHIP_BAY_PALETTE[(bi * 3 + slot + 4) % SHIP_BAY_PALETTE.length];
          g.fillRect(sxSlot - cw * 0.5, sySlot - ch * 0.5, cw, ch);
          g.strokeStyle = 'rgba(15,23,42,0.32)';
          g.lineWidth = 0.8;
          g.strokeRect(sxSlot - cw * 0.5, sySlot - ch * 0.5, cw, ch);
        }
      });
      g.restore();
    }

    // Top-down semi-truck cab & trailer with exact 2-point kingpin articulation (-yaw)
    if (s.truckVisible && s.p < 0.78) {
      // Trailer chassis
      g.save();
      g.translate(tx(s.kingpinX), ty(s.kingpinZ));
      g.rotate(-s.trailerYaw);
      g.fillStyle = '#1e293b';
      g.fillRect(-11.27 * px, -1.25 * px, 11.9 * px, 2.5 * px);
      g.restore();

      // Tractor cab
      g.save();
      g.translate(tx(s.kingpinX), ty(s.kingpinZ));
      g.rotate(-s.cabYaw);
      g.fillStyle = '#1e293b';
      g.fillRect(0.2 * px, -1.3 * px, 4.15 * px, 2.6 * px);
      g.fillStyle = '#bae6fd';
      g.fillRect(2.7 * px, -1.05 * px, 0.88 * px, 2.1 * px);
      g.fillStyle = '#d95427';
      g.fillRect(0.95 * px, -1.3 * px, 0.45 * px, 2.6 * px);
      g.restore();
    }

    // Hero container TIAN-2026 top-down (scaled subtly during gantry lift!)
    if (s.p < 0.945) {
      const elevScale = s.containerHost === 'gantry' ? 1 + (s.contY - Y_CONT_ON_TRAILER) * 0.012 : 1;
      g.save();
      g.translate(tx(s.contX), ty(s.contZ));
      g.rotate(-s.contYaw);
      g.scale(elevScale, elevScale);

      const cl = CONT_L * px;
      const cw = CONT_W * px;
      if (s.containerHost === 'gantry') {
        g.fillStyle = 'rgba(15, 23, 42, 0.25)';
        g.fillRect(-cl * 0.5 + 4, -cw * 0.5 + 6, cl, cw);
      }
      g.fillStyle = '#d95427';
      g.fillRect(-cl * 0.5, -cw * 0.5, cl, cw);
      g.strokeStyle = '#8e2f10';
      g.lineWidth = Math.max(1, px * 0.14);
      g.strokeRect(-cl * 0.5, -cw * 0.5, cl, cw);

      // Corrugation ribs across roof
      g.fillStyle = 'rgba(0,0,0,0.12)';
      for (let rx = -cl * 0.45; rx < cl * 0.46; rx += Math.max(4, px * 0.45)) {
        g.fillRect(rx, -cw * 0.44, 1.5, cw * 0.88);
      }

      // Roof stencil TIAN-2026
      if (px > 1.2) {
        g.fillStyle = '#ffffff';
        g.font = `700 ${Math.max(7, Math.round(px * 0.72))}px "JetBrains Mono", monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('TIAN-2026', 0, 0);
      }
      g.restore();
    }

    // Blue lattice STS Gantry Crane spanning road -> moored ship
    if (s.gantryVisible && s.quayOpacity > 0.01) {
      g.save();
      g.globalAlpha = alpha * s.quayOpacity;
      const gTop = ty(Z_QUAY_EDGE - 24);
      const gBot = ty(Z_QUAY_EDGE + 56);
      const beamW = Math.max(8, 2.2 * px);
      const leftX = tx(ROAD_X - 8.2);
      const rightX = tx(ROAD_X + 8.2);

      // Twin steel boom girders
      g.fillStyle = '#0A4595';
      g.fillRect(leftX - beamW * 0.5, gTop, beamW, gBot - gTop);
      g.fillRect(rightX - beamW * 0.5, gTop, beamW, gBot - gTop);

      // Cross bridge beam at quay edge
      const crossY = ty(Z_QUAY_EDGE);
      g.fillStyle = '#2563eb';
      g.fillRect(leftX - beamW, crossY - beamW * 0.75, rightX - leftX + beamW * 2, beamW * 1.5);
      g.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      g.lineWidth = 1.2;
      for (let lx = leftX; lx < rightX; lx += Math.max(10, beamW * 1.2)) {
        g.beginPath();
        g.moveTo(lx, crossY - beamW * 0.7);
        g.lineTo(lx + beamW * 1.2, crossY + beamW * 0.7);
        g.moveTo(lx + beamW * 1.2, crossY - beamW * 0.7);
        g.lineTo(lx, crossY + beamW * 0.7);
        g.stroke();
      }

      // Moving open-frame overhead trolley bogies (never covers TIAN-2026 roof!)
      const trolY = ty(s.gantryTrolleyZ);
      const railH = Math.max(4, px * 0.42);
      g.fillStyle = '#1e293b';
      g.fillRect(leftX - beamW * 0.6, trolY - CONT_L * px * 0.56, beamW * 1.2, CONT_L * px * 1.12);
      g.fillRect(rightX - beamW * 0.6, trolY - CONT_L * px * 0.56, beamW * 1.2, CONT_L * px * 1.12);
      g.fillStyle = '#334155';
      g.fillRect(leftX, trolY - CONT_L * px * 0.52, rightX - leftX, railH);
      g.fillRect(leftX, trolY + CONT_L * px * 0.52 - railH, rightX - leftX, railH);
      const spW = CONT_W * px * 1.3;
      const spH = Math.max(6, px * 0.82);
      this.drawHazardBar(tx(ROAD_X) - spW * 0.5, trolY - CONT_L * px * 0.52, spW, spH);
      this.drawHazardBar(tx(ROAD_X) - spW * 0.5, trolY + CONT_L * px * 0.52 - spH, spW, spH);
      g.restore();
    }

    // T6 Multi-layered cumulus cloud deck creeping inward from viewport edges
    if (s.cloudCoverage > 0.01) {
      g.save();
      const cov = clamp(s.cloudCoverage);
      const driftAmp = 45;
      const driftX = Math.sin(timeSec * 0.28) * driftAmp;
      // Solid cloud under-fill as coverage approaches 100% guarantees 0px ocean bleed at viewport edges
      if (cov > 0.85) {
        g.globalAlpha = smoothstep(invLerp(0.85, 0.98, cov));
        g.fillStyle = '#dce6f2';
        g.fillRect(0, 0, this.width, this.height);
      }
      g.globalAlpha = clamp(cov * 1.18, 0, 1);
      const pad = lerp(1.32, 1.08, cov);
      const cw = Math.max(this.width * pad, this.width + driftAmp * 2 + 48);
      const ch = Math.max(this.height * pad, this.height + 48);
      g.drawImage(this.cloudSprite, (this.width - cw) * 0.5 + driftX, (this.height - ch) * 0.5, cw, ch);
      // Soft radial parting window near low coverage
      if (cov < 0.72) {
        g.globalAlpha = alpha * (1 - cov / 0.72) * 0.35;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 40;
        g.strokeRect(0, 0, this.width, this.height);
      }
      g.restore();
    }

    // T6 Top-down Boeing 747-8F cargo jet sweeping left-to-right pulling Finale veil
    if (s.jetVisible) {
      const jx = this.width * 0.5 + (s.jetProgress - 0.5) * this.width * 2.15;
      const jScale = (this.height * 1.08) / this.jetSprite.height;
      const jw = this.jetSprite.width * jScale;
      const jh = this.jetSprite.height * jScale;
      g.drawImage(this.jetSprite, jx - jw * 0.5, this.height * 0.5 - jh * 0.5, jw, jh);
    }

    g.restore();
  }

  /**
   * True 3D-to-2D perspective renderer for T2 -> T3 (p: 0.380 -> 0.548).
   * Projects highway geometry, articulated skeletal trailer, single corrugated TIAN-2026
   * container with affine-mapped stencils, and European tractor cab directly through
   * evaluateVoyage()'s camera basis so WebGL-disabled browsers see convincing 3D volume
   * across side -> 3/4 elevation -> top-down -> 90-deg corner turn.
   */
  private render3DProjectedRoadScene(s: VoyageState): void {
    const g = this.ctx;
    const W = this.width;
    const H = this.height;
    const fovRad = (s.camFov * Math.PI) / 180;
    const focal = (H * 0.5) / Math.tan(fovRad * 0.5);

    // Orthonormal right-handed camera basis matching Three.js lookAt()
    let fx = s.targetX - s.camX;
    let fy = s.targetY - s.camY;
    let fz = s.targetZ - s.camZ;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    fx /= fLen;
    fy /= fLen;
    fz /= fLen;

    // right = normalize(forward x up)
    let rx = fy * s.upZ - fz * s.upY;
    let ry = fz * s.upX - fx * s.upZ;
    let rz = fx * s.upY - fy * s.upX;
    const rLen = Math.hypot(rx, ry, rz) || 1;
    rx /= rLen;
    ry /= rLen;
    rz /= rLen;

    // camUp = right x forward
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;

    const project = (wx: number, wy: number, wz: number) => {
      const dx = wx - s.camX;
      const dy = wy - s.camY;
      const dz = wz - s.camZ;
      const depth = dx * fx + dy * fy + dz * fz;
      const zSafe = Math.max(0.5, depth);
      return {
        x: W * 0.5 + ((dx * rx + dy * ry + dz * rz) / zSafe) * focal,
        y: H * 0.5 - ((dx * ux + dy * uy + dz * uz) / zSafe) * focal,
        depth,
      };
    };

    // Keep .craft-drawer glued cleanly beneath projected tire line during early exit
    if (s.p < 0.41) {
      const pg = project(s.targetX, 0, 0);
      s.horizonScreenY = clamp((pg.y / H) * 100, 32, 98);
    }

    // Pure white editorial canvas
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);

    const fillPoly = (pts: Array<{ x: number; y: number }>, fill: string, stroke?: string, lw = 0.8) => {
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = lw;
        g.stroke();
      }
    };

    // 1. Perspective 3D asphalt road ribbon sampled along exact spline (straight -> 90-deg curve -> quay)
    const roadAlpha = clamp(s.highwayOpacity, 0, 1);
    if (roadAlpha > 0.01) {
      g.save();
      g.globalAlpha = roadAlpha;
      const samplePt = { x: 0, z: 0, yaw: 0 };
      const sMin = -28;
      const sMax = 148;
      const step = 4;
      const leftOuter: Array<{ x: number; y: number; depth: number }> = [];
      const rightOuter: Array<{ x: number; y: number; depth: number }> = [];
      const leftLine: Array<{ x: number; y: number; depth: number }> = [];
      const rightLine: Array<{ x: number; y: number; depth: number }> = [];
      const centerPts: Array<{ x: number; y: number; depth: number; s: number }> = [];

      for (let u = sMin; u <= sMax; u += step) {
        sampleRoad(u, samplePt);
        const nx = -Math.sin(samplePt.yaw);
        const nz = -Math.cos(samplePt.yaw);
        const lo = project(samplePt.x + nx * 5.8, -0.02, samplePt.z + nz * 5.8);
        const ro = project(samplePt.x - nx * 5.8, -0.02, samplePt.z - nz * 5.8);
        const ll = project(samplePt.x + nx * 4.85, 0.0, samplePt.z + nz * 4.85);
        const rl = project(samplePt.x - nx * 4.85, 0.0, samplePt.z - nz * 4.85);
        const cc = project(samplePt.x, 0.01, samplePt.z);
        if (lo.depth > 1 && ro.depth > 1) {
          leftOuter.push(lo);
          rightOuter.push(ro);
          leftLine.push(ll);
          rightLine.push(rl);
          centerPts.push({ ...cc, s: u });
        }
      }

      if (leftOuter.length >= 2) {
        // Asphalt polygon
        g.beginPath();
        g.moveTo(leftOuter[0].x, leftOuter[0].y);
        for (let i = 1; i < leftOuter.length; i++) g.lineTo(leftOuter[i].x, leftOuter[i].y);
        for (let i = rightOuter.length - 1; i >= 0; i--) g.lineTo(rightOuter[i].x, rightOuter[i].y);
        g.closePath();
        g.fillStyle = '#27303f';
        g.fill();

        // Crisp white edge shoulder markings
        g.strokeStyle = 'rgba(248, 250, 252, 0.85)';
        g.lineWidth = 2;
        for (const arr of [leftLine, rightLine]) {
          g.beginPath();
          g.moveTo(arr[0].x, arr[0].y);
          for (let i = 1; i < arr.length; i++) g.lineTo(arr[i].x, arr[i].y);
          g.stroke();
        }

        // Center dashed lane dividers
        g.strokeStyle = 'rgba(248, 250, 252, 0.88)';
        g.lineWidth = 2.4;
        for (let i = 0; i < centerPts.length - 1; i++) {
          if (Math.floor(centerPts[i].s / 8) % 2 === 0) {
            g.beginPath();
            g.moveTo(centerPts[i].x, centerPts[i].y);
            g.lineTo(centerPts[i + 1].x, centerPts[i + 1].y);
            g.stroke();
          }
        }
      }
      g.restore();
    }

    // Transform helper: local vehicle coords (+X forward, +Y up, +Z right) rotated by Y-yaw
    const makeXform = (ox: number, oy: number, oz: number, yaw: number) => {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      return (lx: number, ly: number, lz: number) =>
        project(ox + lx * cy + lz * sy, oy + ly, oz - lx * sy + lz * cy);
    };

    // Painter-sorted shaded 3D box builder with face culling
    type FaceDef = {
      pts: Array<{ x: number; y: number; depth: number }>;
      depth: number;
      fill: string;
      stroke?: string;
    };
    const drawBox = (
      xform: (lx: number, ly: number, lz: number) => { x: number; y: number; depth: number },
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      z0: number,
      z1: number,
      cols: { top: string; front: string; back: string; right: string; left: string; bottom?: string },
      stroke?: string,
      outFaces?: FaceDef[],
    ) => {
      const p000 = xform(x0, y0, z0);
      const p100 = xform(x1, y0, z0);
      const p101 = xform(x1, y0, z1);
      const p001 = xform(x0, y0, z1);
      const p010 = xform(x0, y1, z0);
      const p110 = xform(x1, y1, z0);
      const p111 = xform(x1, y1, z1);
      const p011 = xform(x0, y1, z1);

      const candidates: Array<{ pts: typeof p000[]; fill: string }> = [
        { pts: [p010, p110, p111, p011], fill: cols.top }, // +Y roof
        { pts: [p100, p101, p111, p110], fill: cols.front }, // +X front
        { pts: [p001, p000, p010, p011], fill: cols.back }, // -X rear
        { pts: [p001, p101, p111, p011], fill: cols.right }, // +Z sunlit side
        { pts: [p100, p000, p010, p110], fill: cols.left }, // -Z far side
      ];
      if (cols.bottom) candidates.push({ pts: [p000, p001, p101, p100], fill: cols.bottom });

      const list = outFaces ?? [];
      for (const f of candidates) {
        // Compute centroid depth & screen-space winding (accept front-facing faces only via signed area)
        const depth = (f.pts[0].depth + f.pts[1].depth + f.pts[2].depth + f.pts[3].depth) * 0.25;
        if (depth <= 1) continue;
        list.push({ pts: f.pts, depth, fill: f.fill, stroke });
      }
      if (!outFaces) {
        list.sort((a, b) => b.depth - a.depth);
        for (const f of list) fillPoly(f.pts, f.fill, f.stroke);
      }
    };

    // Draw affine-mapped stencil text onto a projected quad (origin p0, +U axis -> p1, +V axis -> p3)
    const drawQuadText = (
      p0: { x: number; y: number },
      p1: { x: number; y: number },
      p3: { x: number; y: number },
      text: string,
      color: string,
      fontPx: number,
      align: CanvasTextAlign = 'center',
    ) => {
      const uxVec = p1.x - p0.x;
      const uyVec = p1.y - p0.y;
      const vxVec = p3.x - p0.x;
      const vyVec = p3.y - p0.y;
      const uLen = Math.hypot(uxVec, uyVec);
      const vLen = Math.hypot(vxVec, vyVec);
      if (uLen < 24 || vLen < 8) return;
      g.save();
      g.transform(
        uxVec / uLen,
        uyVec / uLen,
        vxVec / vLen,
        vyVec / vLen,
        p0.x,
        p0.y,
      );
      g.fillStyle = color;
      g.font = `700 ${Math.round(fontPx)}px "JetBrains Mono", monospace`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      const txPos = align === 'left' ? uLen * 0.08 : uLen * 0.5;
      g.fillText(text, txPos, vLen * 0.52);
      g.restore();
    };

    const drawWheel3D = (
      xform: (lx: number, ly: number, lz: number) => { x: number; y: number; depth: number },
      wx: number,
      wy: number,
      wz: number,
      r: number,
    ) => {
      const c = xform(wx, wy, wz);
      const rightEdge = xform(wx + r, wy, wz);
      const topEdge = xform(wx, wy + r, wz);
      const rxPx = Math.max(2, Math.hypot(rightEdge.x - c.x, rightEdge.y - c.y));
      const ryPx = Math.max(2, Math.hypot(topEdge.x - c.x, topEdge.y - c.y));
      const ang = Math.atan2(rightEdge.y - c.y, rightEdge.x - c.x);
      g.save();
      g.translate(c.x, c.y);
      g.rotate(ang);
      g.fillStyle = '#12161f';
      g.beginPath();
      g.ellipse(0, 0, rxPx, ryPx, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#cbd5e1';
      g.beginPath();
      g.ellipse(0, 0, rxPx * 0.56, ryPx * 0.56, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1e293b';
      for (let i = 0; i < 6; i++) {
        const a = -s.wheelSpin + (i / 6) * Math.PI * 2;
        g.beginPath();
        g.arc(Math.cos(a) * rxPx * 0.34, Math.sin(a) * ryPx * 0.34, Math.max(0.8, rxPx * 0.08), 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#b91c1c';
      g.beginPath();
      g.ellipse(0, 0, rxPx * 0.16, ryPx * 0.16, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };

    const trXf = makeXform(s.kingpinX, 0, s.kingpinZ, s.trailerYaw);
    const cabXf = makeXform(s.kingpinX, 0, s.kingpinZ, s.cabYaw);
    const contXf = makeXform(s.contX, s.contY - CONT_H * 0.5, s.contZ, s.contYaw);

    // 2. Ground contact shadows (soft dark translucent quads offset slightly by key light)
    fillPoly(
      [trXf(-11.4, 0.03, -1.45), trXf(0.6, 0.03, -1.45), trXf(0.6, 0.03, 1.55), trXf(-11.4, 0.03, 1.55)],
      'rgba(15, 23, 42, 0.22)',
    );
    fillPoly(
      [cabXf(-0.4, 0.03, -1.5), cabXf(4.5, 0.03, -1.5), cabXf(4.5, 0.03, 1.55), cabXf(-0.4, 0.03, 1.55)],
      'rgba(15, 23, 42, 0.24)',
    );

    // 3. Sort far wheels before chassis/container, near wheels after
    const wheelsList: Array<{ xf: typeof trXf; wx: number; wy: number; wz: number; r: number; depth: number }> = [];
    for (const wx of [-8.57, -7.32, -6.07]) {
      for (const wz of [-1.12, 1.12]) wheelsList.push({ xf: trXf, wx, wy: 0.48, wz, r: 0.52, depth: trXf(wx, 0.48, wz).depth });
    }
    for (const wx of [0.19, 3.3]) {
      for (const wz of [-1.12, 1.12]) wheelsList.push({ xf: cabXf, wx, wy: 0.52, wz, r: 0.55, depth: cabXf(wx, 0.52, wz).depth });
    }
    const avgVehicleDepth = contXf(0, 1.2, 0).depth;
    wheelsList.sort((a, b) => b.depth - a.depth);
    for (const w of wheelsList) {
      if (w.depth >= avgVehicleDepth) drawWheel3D(w.xf, w.wx, w.wy, w.wz, w.r);
    }

    // 4. Skeletal 3D trailer deck & rails
    drawBox(trXf, -11.27, 0.72, 0.85, TRAILER_DECK_Y, -1.18, 1.18, {
      top: '#334155',
      front: '#1e293b',
      back: '#1e293b',
      right: '#1e293b',
      left: '#0f172a',
    }, '#0f172a');

    // 5. Sort container + tractor cab bodies by centroid depth so overlapping 3/4 view reads accurately
    const drawContainer = () => {
      const hl = CONT_L * 0.5;
      const hw = CONT_W * 0.5;
      const faces: FaceDef[] = [];
      drawBox(
        contXf,
        -hl,
        hl,
        0,
        CONT_H,
        -hw,
        hw,
        {
          top: '#e86f3f',
          front: '#b63e18',
          back: '#9c3111',
          right: '#d95427',
          left: '#c2461d',
        },
        '#8c2d10',
        faces,
      );
      faces.sort((a, b) => b.depth - a.depth);
      for (const f of faces) fillPoly(f.pts, f.fill, f.stroke, 1);

      // Corrugation ribs on roof (+Y) and sunlit side (+Z)
      const nRibs = 16;
      g.strokeStyle = 'rgba(0, 0, 0, 0.14)';
      g.lineWidth = 1.2;
      for (let i = 1; i < nRibs; i++) {
        const rxLocal = lerp(-hl + 0.35, hl - 0.35, i / nRibs);
        const r0 = contXf(rxLocal, CONT_H + 0.01, -hw + 0.08);
        const r1 = contXf(rxLocal, CONT_H + 0.01, hw - 0.08);
        g.beginPath();
        g.moveTo(r0.x, r0.y);
        g.lineTo(r1.x, r1.y);
        g.stroke();

        const s0 = contXf(rxLocal, 0.15, hw + 0.01);
        const s1 = contXf(rxLocal, CONT_H - 0.15, hw + 0.01);
        g.beginPath();
        g.moveTo(s0.x, s0.y);
        g.lineTo(s1.x, s1.y);
        g.stroke();
      }

      // Affine-mapped TIAN-2026 stencil on roof face (visible from 3/4 & top-down)
      const r0 = contXf(-hl * 0.9, CONT_H + 0.02, -hw * 0.85);
      const r1 = contXf(hl * 0.9, CONT_H + 0.02, -hw * 0.85);
      const r3 = contXf(-hl * 0.9, CONT_H + 0.02, hw * 0.85);
      drawQuadText(r0, r1, r3, 'TIAN-2026', '#ffffff', Math.max(8, Math.hypot(r3.x - r0.x, r3.y - r0.y) * 0.44), 'center');

      // Affine-mapped TIAN-2026 stencil on sunlit side face (visible from side & 3/4)
      const f0 = contXf(-hl * 0.92, CONT_H * 0.92, hw + 0.02);
      const f1 = contXf(hl * 0.92, CONT_H * 0.92, hw + 0.02);
      const f3 = contXf(-hl * 0.92, CONT_H * 0.08, hw + 0.02);
      drawQuadText(f0, f1, f3, 'TIAN-2026', '#fff9f5', Math.max(8, Math.hypot(f3.x - f0.x, f3.y - f0.y) * 0.34), 'left');
    };

    const drawCab = () => {
      // Lower chassis + fuel tank
      drawBox(cabXf, -0.35, 4.25, 0.72, 1.25, -1.05, 1.05, {
        top: '#1e293b',
        front: '#0f172a',
        back: '#0f172a',
        right: '#1e293b',
        left: '#0f172a',
      });
      // Main dark charcoal aerodynamic Euro cab
      drawBox(cabXf, 1.03, 4.26, 1.15, 3.65, -1.2, 1.2, {
        top: '#3b4759',
        front: '#1e2633',
        back: '#1a222e',
        right: '#283344',
        left: '#18202c',
      }, '#0f172a');
      // Roof aero deflector cap
      drawBox(cabXf, 1.15, 3.55, 3.65, 3.98, -1.12, 1.12, {
        top: '#475569',
        front: '#273244',
        back: '#1e293b',
        right: '#334155',
        left: '#1e293b',
      }, '#0f172a');

      // Sloped reflective front windshield (+X face)
      fillPoly(
        [cabXf(4.28, 2.48, -1.02), cabXf(4.28, 2.48, 1.02), cabXf(4.06, 3.36, 0.96), cabXf(4.06, 3.36, -0.96)],
        '#8cb4d6',
        '#0f172a',
        1,
      );
      // Dark radiator grille + amber accent lights (+X face)
      fillPoly(
        [cabXf(4.29, 1.38, -0.88), cabXf(4.29, 1.38, 0.88), cabXf(4.29, 2.28, 0.88), cabXf(4.29, 2.28, -0.88)],
        '#111827',
      );
      fillPoly(
        [cabXf(4.3, 1.36, 0.72), cabXf(4.3, 1.36, 1.12), cabXf(4.3, 1.62, 1.12), cabXf(4.3, 1.62, 0.72)],
        '#fef08a',
      );
      fillPoly(
        [cabXf(4.3, 1.36, -1.12), cabXf(4.3, 1.36, -0.72), cabXf(4.3, 1.62, -0.72), cabXf(4.3, 1.62, -1.12)],
        '#fef08a',
      );
      // Sunlit side window (+Z face) + orange livery stripe
      fillPoly(
        [cabXf(2.05, 2.52, 1.22), cabXf(3.68, 2.52, 1.22), cabXf(3.52, 3.24, 1.22), cabXf(2.05, 3.24, 1.22)],
        '#93c5fd',
        '#0f172a',
        0.9,
      );
      fillPoly(
        [cabXf(1.06, 1.88, 1.22), cabXf(4.22, 1.88, 1.22), cabXf(4.22, 2.08, 1.22), cabXf(1.06, 2.08, 1.22)],
        '#d95427',
      );
    };

    if (contXf(0, 1.4, 0).depth >= cabXf(2.6, 2.0, 0).depth) {
      drawContainer();
      drawCab();
    } else {
      drawCab();
      drawContainer();
    }

    // 6. Near-side wheels drawn cleanly over lower axles
    for (const w of wheelsList) {
      if (w.depth < avgVehicleDepth) drawWheel3D(w.xf, w.wx, w.wy, w.wz, w.r);
    }
  }

  update(progress: number, timeSec: number): VoyageState {
    const s = evaluateVoyage(progress, this.state, this.isMobile);
    this.ctx.clearRect(0, 0, this.width, this.height);

    if (s.p < 0.38) {
      this.renderSideScene(s, 1);
    } else if (s.p < 0.548) {
      this.render3DProjectedRoadScene(s);
    } else {
      this.renderTopDownScene(s, 1, timeSec);
    }
    return s;
  }

  getStats(): VoyageStats {
    return {
      progress: this.state.p,
      drawCalls: 1,
      triangles: 0,
      geometries: 0,
      textures: 2,
      pixelRatio: this.dpr,
      isMobile: this.isMobile,
      rendererName: 'HTML5 Canvas 2D Fallback',
      cameraMode: this.state.cameraMode,
      containerHost: this.state.containerHost,
      horizonScreenY: this.state.horizonScreenY,
    };
  }

  dispose(): void {
    // Nothing persistent to dispose for Canvas 2D
  }
}
