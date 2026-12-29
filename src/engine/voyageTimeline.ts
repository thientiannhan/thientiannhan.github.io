export const CONT_L = 12.2;
export const CONT_W = 2.44;
export const CONT_H = 2.89;

export const TRAILER_DECK_Y = 1.305;
export const Y_CONT_ON_TRAILER = TRAILER_DECK_Y + CONT_H * 0.5; // 2.75

export const KINGPIN_TO_CONT = 5.17;
export const WHEELBASE_TRAILER = 8.6;

export const CURVE_START_X = 28;
export const TURN_R = 24;
export const ROAD_X = CURVE_START_X + TURN_R; // 52
export const Z_QUAY_EDGE = 146;
export const Z_TRUCK_CONT_STOP = 135;
export const Z_KINGPIN_STOP = Z_TRUCK_CONT_STOP + KINGPIN_TO_CONT; // 139.5

export const PICKUP_X = 2.6;
export const PICKUP_Y = CONT_H * 0.5 + (CONT_H + 0.06); // 4.395, seated squarely on row-0 navy pedestal

export const SHIP_MOORED_Z = 200;
export const SHIP_SLOT_LOCAL_Z = -10.5;
export const SHIP_SLOT_Y = 7.4;

export function clamp(v: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function invLerp(a: number, b: number, v: number): number {
  if (a === b) return 0;
  return clamp((v - a) / (b - a));
}

export function smoothstep(t: number): number {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
}

export function easeOutCubic(t: number): number {
  const c = clamp(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = clamp(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Pure deterministic spline from horizontal road (z = 0, heading +X)
 * curving smoothly 90 deg right onto vertical road (x = ROAD_X, heading +Z).
 * Straight up to s = CURVE_START_X, quarter-circle arc to s = CURVE_START_X + ARC_LEN, then straight +Z.
 */
const ARC_LEN = (Math.PI * 0.5) * TURN_R;

export function sampleRoad(s: number, out: { x: number; z: number; yaw: number }): void {
  const local = s - CURVE_START_X;
  if (local <= 0) {
    out.x = s;
    out.z = 0;
    out.yaw = 0;
  } else if (local < ARC_LEN) {
    const a = local / TURN_R;
    out.x = CURVE_START_X + TURN_R * Math.sin(a);
    out.z = TURN_R * (1 - Math.cos(a));
    out.yaw = -a;
  } else {
    out.x = ROAD_X;
    out.z = TURN_R + (local - ARC_LEN);
    out.yaw = -Math.PI * 0.5;
  }
}

export const S_AT_QUAY_STOP = CURVE_START_X + ARC_LEN + (Z_KINGPIN_STOP - TURN_R);

export interface VoyageState {
  p: number;
  skyMix: number; // 0 daylight, 1 sunset, 2 white
  yardStacksX: number;
  yardStacksOpacity: number;
  heroOpacity: number;

  // Reach stacker
  stackerVisible: boolean;
  stackerRotY: number;
  stackerPosX: number;
  stackerPosZ: number;
  stackerLiftY: number;
  stackerSpreaderOpen: number;
  stackerWheelSpin: number;
  stackerOpacity: number;

  // Semi-truck
  truckVisible: boolean;
  kingpinX: number;
  kingpinZ: number;
  cabYaw: number;
  trailerYaw: number;
  wheelSpin: number;

  // Hero container world state
  containerHost: 'yard' | 'stacker' | 'trailer' | 'gantry' | 'ship';
  contX: number;
  contY: number;
  contZ: number;
  contYaw: number;

  // Dark horizontal Act 2 track
  craftStageProgress: number; // 0 hidden below, 1 pinned horizon, 2 exiting
  craftScrollX: number; // 0..1 across horizontal track
  craftWatermarkX: number;
  craftFloorOpacity: number;

  // Highway / quay visibility
  highwayOpacity: number;
  quayOpacity: number;

  // STS Gantry crane
  gantryTrolleyZ: number;
  gantrySpreaderY: number;
  gantryClampOpen: number;
  gantryVisible: boolean;

  // Ship
  shipZ: number;
  shipVisible: boolean;
  wakeStrength: number;

  // Ocean & clouds & jet
  oceanOpacity: number;
  cloudCoverage: number; // 0 far out, 1 covering viewport
  jetProgress: number; // -0.2 off left -> 1.2 off right
  jetBank: number; // degrees of roll around flight axis (T6, 8-14 deg)
  jetVisible: boolean;
  finaleWipe: number; // 0..1 clip-path reveal synced behind jet wings

  // Overlays
  roadOverlayProgress: number; // 0..1 scrolling right-column beats
  roadOverlayOpacity: number;
  seaOverlayProgress: number; // 0..1 ocean beats
  seaOverlayOpacity: number;

  // Camera
  camX: number;
  camY: number;
  camZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  upX: number;
  upY: number;
  upZ: number;
  camFov: number;
  horizonScreenY: number;
  cameraMode: 'side-yard' | 'side-track' | 'pitch-to-top' | 'top-turn' | 'top-road' | 'quay-load' | 'ocean-zoom' | 'clouds-jet';
  chrome: 'light' | 'dark';
}

const tmpFront = { x: 0, z: 0, yaw: 0 };
const tmpRear = { x: 0, z: 0, yaw: 0 };

/**
 * Pure deterministic evaluator: scrubbing forward or backward to any P in [0, 1]
 * always reproduces exact world positions, contact points, and handoff alignment.
 */
export function evaluateVoyage(rawP: number, out: VoyageState, isMobile = false): VoyageState {
  const p = clamp(rawP);
  out.p = p;

  // T1: Empty Reach-Stacker approaches & locks onto TIAN-2026 on yard pedestal -> lift -> rotate 90deg -> truck back-in -> lower -> release (0.00 - 0.21)
  const stackSlide = easeInOutCubic(invLerp(0.045, 0.105, p));
  out.yardStacksX = lerp(0, 32, stackSlide);
  out.yardStacksOpacity = 1 - smoothstep(invLerp(0.06, 0.11, p));

  out.heroOpacity = 1 - smoothstep(invLerp(0.0, 0.055, p));

  // Sky mood: 0..1 daylight->sunset (0.05..0.135), 1..2 sunset->pure white (0.135..0.205)
  const toSunset = smoothstep(invLerp(0.05, 0.135, p));
  const toWhite = smoothstep(invLerp(0.135, 0.205, p));
  out.skyMix = toSunset + toWhite;

  // Beat 1A (0.000-0.028): empty spreader approaches PICKUP_X and lowers onto TIAN-2026
  // Beat 1B (0.027-0.035): clamps lock shut onto TIAN-2026
  // Beat 1C (0.036-0.115): lift high, swing 90deg in 3D space (side -> 3/4 -> head-on facing viewer!)
  const approachT = easeInOutCubic(invLerp(0.0, 0.024, p));
  const lowerClampT = easeInOutCubic(invLerp(0.012, 0.028, p));
  const lockT = smoothstep(invLerp(0.027, 0.035, p));
  const liftOff = easeOutCubic(invLerp(0.035, 0.068, p));
  const backToCenter = easeInOutCubic(invLerp(0.048, 0.115, p));
  const rotT = easeInOutCubic(invLerp(0.036, 0.115, p));
  const stackerRetreat = easeInOutCubic(invLerp(0.175, 0.22, p));

  out.stackerRotY = lerp(0, -Math.PI * 0.5, rotT);
  const pickPosX = lerp(isMobile ? -2.2 : -1.6, PICKUP_X, approachT);
  out.stackerPosX = (p < 0.048 ? pickPosX : lerp(PICKUP_X, 0, backToCenter)) - stackerRetreat * 10;
  // Step smoothly forward toward the viewer during the 90deg turn so front cab + orange TIAN-2026 sweep into foreground
  const swivelForwardZ = Math.sin(rotT * Math.PI) * 1.85;
  out.stackerPosZ = swivelForwardZ - stackerRetreat * 18;
  out.stackerWheelSpin = approachT * 4.2 + rotT * 2.1 + stackerRetreat * 14;
  out.stackerVisible = p < 0.228;
  out.stackerOpacity = 1 - smoothstep(invLerp(0.195, 0.225, p));

  const dropOntoTruck = easeInOutCubic(invLerp(0.125, 0.168, p));
  const liftClear = smoothstep(invLerp(0.170, 0.208, p));
  const contHeldY = lerp(lerp(PICKUP_Y, 6.95, liftOff), Y_CONT_ON_TRAILER, dropOntoTruck);
  out.stackerLiftY = p < 0.035 ? lerp(6.95, PICKUP_Y, lowerClampT) : contHeldY + liftClear * 3.1;
  out.stackerSpreaderOpen = p < 0.036 ? 1 - lockT : smoothstep(invLerp(0.168, 0.182, p));

  // Semi-truck timing: backs in from right during T1, rolls smoothly during T2, turns T3, drives T4
  let truckS = 0;
  let wheelSpin = 0;

  if (p < 0.21) {
    // Back in from +26 to centered kingpin x=KINGPIN_TO_CONT (4.5)
    const backIn = easeOutCubic(invLerp(0.095, 0.145, p));
    truckS = lerp(KINGPIN_TO_CONT + 28, KINGPIN_TO_CONT, backIn);
    wheelSpin = truckS * 1.4;
    out.truckVisible = p >= 0.088;
  } else if (p < 0.38) {
    // T2: Truck stays centered in upper horizon, wheels spin continuously
    truckS = KINGPIN_TO_CONT;
    wheelSpin = (p - 0.21) * 175;
    out.truckVisible = true;
  } else if (p < 0.468) {
    // T3 Beat 3A: Continuous 3D camera orbit (side -> 3/4 -> top-down) BEFORE the 90-deg corner bend
    const t3a = easeInOutCubic(invLerp(0.38, 0.468, p));
    truckS = lerp(KINGPIN_TO_CONT, 23.0, t3a);
    wheelSpin = (0.38 - 0.21) * 175 + (truckS - KINGPIN_TO_CONT) * 1.4;
    out.truckVisible = true;
  } else if (p < 0.548) {
    // T3 Beat 3B: Straight entry + clearly articulated 90-deg right turn around curved junction
    const t3b = easeInOutCubic(invLerp(0.468, 0.548, p));
    truckS = lerp(23.0, CURVE_START_X + ARC_LEN + 20, t3b);
    wheelSpin = 29.75 + (23.0 - KINGPIN_TO_CONT) * 1.4 + (truckS - 23.0) * 1.4;
    out.truckVisible = true;
  } else if (p < 0.652) {
    // T4: Straight vertical highway down to port quay gantry stop
    const t4 = smoothstep(invLerp(0.548, 0.648, p));
    truckS = lerp(CURVE_START_X + ARC_LEN + 20, S_AT_QUAY_STOP, t4);
    wheelSpin = 29.75 + (23.0 - KINGPIN_TO_CONT) * 1.4 + (truckS - 23.0) * 1.4;
    out.truckVisible = true;
  } else {
    // Parked cleanly under STS gantry crane
    truckS = S_AT_QUAY_STOP;
    wheelSpin = 29.75 + (23.0 - KINGPIN_TO_CONT) * 1.4 + (S_AT_QUAY_STOP - 23.0) * 1.4;
    out.truckVisible = p < 0.80;
  }

  sampleRoad(truckS, tmpFront);
  sampleRoad(truckS - WHEELBASE_TRAILER, tmpRear);
  out.kingpinX = tmpFront.x;
  out.kingpinZ = tmpFront.z;
  out.cabYaw = tmpFront.yaw;
  // Exact 2-point kingpin articulation keeps trailer wheels on asphalt through the 90-deg curve
  out.trailerYaw = Math.atan2(-(tmpFront.z - tmpRear.z), tmpFront.x - tmpRear.x);
  out.wheelSpin = wheelSpin;

  // Ship motion (moored at quay until gantry finishes placement & release at 0.71)
  const shipSailT = invLerp(0.708, 0.925, p);
  const shipSailDist = Math.pow(shipSailT, 1.32) * 230;
  out.shipZ = SHIP_MOORED_Z + shipSailDist;
  out.shipVisible = p >= 0.57 && p <= 0.955;
  out.wakeStrength = smoothstep(invLerp(0.708, 0.755, p));

  // Gantry crane & 4-step container handoff (0.652 - 0.710)
  out.gantryVisible = p >= 0.57 && p <= 0.82;
  const gantryTargetShipZ = SHIP_MOORED_Z + SHIP_SLOT_LOCAL_Z; // 189.5

  if (p < 0.035) {
    out.containerHost = 'yard';
    out.contX = PICKUP_X;
    out.contY = PICKUP_Y;
    out.contZ = 0;
    out.contYaw = Math.PI * 0.5;
    out.gantryTrolleyZ = Z_TRUCK_CONT_STOP;
    out.gantrySpreaderY = 16;
    out.gantryClampOpen = 1;
  } else if (p < 0.168) {
    out.containerHost = 'stacker';
    out.contX = out.stackerPosX;
    out.contY = contHeldY;
    out.contZ = out.stackerPosZ;
    out.contYaw = out.stackerRotY + Math.PI * 0.5;
    out.gantryTrolleyZ = Z_TRUCK_CONT_STOP;
    out.gantrySpreaderY = 16;
    out.gantryClampOpen = 1;
  } else if (p < 0.668) {
    out.containerHost = 'trailer';
    const cosY = Math.cos(out.trailerYaw);
    const sinY = Math.sin(out.trailerYaw);
    out.contX = out.kingpinX - KINGPIN_TO_CONT * cosY;
    out.contY = Y_CONT_ON_TRAILER;
    out.contZ = out.kingpinZ + KINGPIN_TO_CONT * sinY;
    out.contYaw = out.trailerYaw;

    // Pre-position crane spreader descending to lock during 0.652..0.668
    const lowerToTruck = easeInOutCubic(invLerp(0.650, 0.664, p));
    out.gantryTrolleyZ = Z_TRUCK_CONT_STOP;
    out.gantrySpreaderY = lerp(16, Y_CONT_ON_TRAILER + CONT_H * 0.5 + 0.55, lowerToTruck);
    out.gantryClampOpen = 1 - smoothstep(invLerp(0.661, 0.668, p));
  } else if (p < 0.700) {
    // Container hoisted off empty trailer, gliding south along crane boom over bridge to Row 1 Dead Center
    out.containerHost = 'gantry';
    const liftT = easeOutCubic(invLerp(0.668, 0.677, p));
    const travelT = easeInOutCubic(invLerp(0.675, 0.692, p));
    const seatT = easeInOutCubic(invLerp(0.690, 0.700, p));

    out.contX = ROAD_X;
    out.contZ = lerp(Z_TRUCK_CONT_STOP, gantryTargetShipZ, travelT);
    // Cruise cleanly above lowered ship bridge roof (<= 11.4m) and under gantry rails (16.6m)
    const cruiseY = lerp(Y_CONT_ON_TRAILER, 14.8, liftT);
    out.contY = lerp(cruiseY, SHIP_SLOT_Y, seatT);
    out.contYaw = -Math.PI * 0.5;

    out.gantryTrolleyZ = out.contZ;
    out.gantrySpreaderY = out.contY + CONT_H * 0.5 + 0.55;
    out.gantryClampOpen = 0;
  } else {
    // Locked into Row 1 Dead Center on the Panamax container ship deck
    out.containerHost = 'ship';
    out.contX = ROAD_X;
    out.contZ = out.shipZ + SHIP_SLOT_LOCAL_Z;
    out.contY = SHIP_SLOT_Y;
    out.contYaw = -Math.PI * 0.5;

    const releaseOpen = smoothstep(invLerp(0.700, 0.706, p));
    const hoistClear = easeInOutCubic(invLerp(0.703, 0.715, p));
    out.gantryTrolleyZ = gantryTargetShipZ;
    out.gantrySpreaderY = lerp(SHIP_SLOT_Y + CONT_H * 0.5 + 0.55, 16.5, hoistClear);
    out.gantryClampOpen = releaseOpen;
  }

  // Act 2 Horizontal dark stage: enters gently with hydraulic rise (0.172 -> 0.238) and exits cleanly before 3D orbit (0.376 -> 0.405)
  const floorIn = smoothstep(invLerp(0.172, 0.205, p));
  const floorOut = smoothstep(invLerp(0.376, 0.405, p));
  out.craftFloorOpacity = floorIn * (1 - floorOut);
  out.craftStageProgress = floorIn < 1 ? floorIn : floorOut > 0 ? 1 + floorOut : 1;
  out.craftScrollX = easeInOutCubic(invLerp(0.245, 0.375, p));
  out.craftWatermarkX = invLerp(0.19, 0.405, p);

  // Highway / quay / ocean visibility
  out.highwayOpacity = smoothstep(invLerp(0.378, 0.408, p)) * (1 - smoothstep(invLerp(0.74, 0.79, p)));
  out.quayOpacity = smoothstep(invLerp(0.56, 0.60, p)) * (1 - smoothstep(invLerp(0.76, 0.81, p)));
  out.oceanOpacity = smoothstep(invLerp(0.57, 0.615, p));

  // Road editorial overlay starts cleanly AFTER the articulated 90-deg turn finishes (0.535 -> 0.650)
  const roadIn = smoothstep(invLerp(0.535, 0.558, p));
  const roadOut = smoothstep(invLerp(0.628, 0.650, p));
  out.roadOverlayOpacity = roadIn * (1 - roadOut);
  out.roadOverlayProgress = invLerp(0.545, 0.635, p);

  // Sea editorial overlay (0.72 -> 0.875)
  const seaIn = smoothstep(invLerp(0.72, 0.745, p));
  const seaOut = smoothstep(invLerp(0.855, 0.885, p));
  out.seaOverlayOpacity = seaIn * (1 - seaOut);
  out.seaOverlayProgress = invLerp(0.73, 0.865, p);

  // Clouds roll in from viewport borders (85.5% -> 93.0%) until blanketing the ocean
  out.cloudCoverage = easeInOutCubic(invLerp(0.855, 0.930, p));

  // Modern pearl-white wide-body jet sweeps cleanly left-to-right overhead, pulling pure white Finale veil
  out.jetVisible = p >= 0.922;
  out.jetProgress = invLerp(0.925, 0.978, p);
  out.jetBank = 0;
  // Clip-path trails cleanly right behind the swept main wings
  out.finaleWipe = clamp(invLerp(0.932, 0.974, p));

  // Camera Choreography (ONE continuous gimbal-free rig!)
  out.camFov = isMobile ? 48 : 38;

  if (p < 0.38) {
    // Clean level side-yard framing showcasing T1 90-deg 3D reach-stacker swivel, flowing smoothly into T2
    const settleT = smoothstep(invLerp(0.05, 0.172, p));
    const riseT = easeInOutCubic(invLerp(0.172, 0.238, p));
    const dYard = isMobile ? 42 : 28.5;
    const dTrack = isMobile ? 48 : 30;
    const txYard = isMobile ? 0.5 : lerp(1.2, 0.4, smoothstep(invLerp(0.04, 0.15, p)));
    const txTrack = isMobile ? KINGPIN_TO_CONT - 3.45 : 1.2;
    const tyYard = isMobile ? lerp(7.6, 3.0, settleT) : lerp(5.4, 2.8, settleT);
    const tyTrack = isMobile ? -3.8 : -2.1;

    out.cameraMode = p < 0.21 ? 'side-yard' : 'side-track';
    out.targetX = lerp(txYard, txTrack, riseT);
    out.targetY = lerp(tyYard, tyTrack, riseT);
    out.targetZ = 0;
    out.camX = out.targetX;
    out.camY = out.targetY + lerp(0.8, 0.6, riseT);
    out.camZ = lerp(dYard, dTrack, riseT);
    out.upX = 0;
    out.upY = 1;
    out.upZ = 0;
  } else if (p < 0.468) {
    // T3 Beat 3A: Continuous 3D spherical orbit from horizontal side profile -> dramatic 3/4 elevation -> bird's-eye top-down!
    out.cameraMode = 'pitch-to-top';
    const t = easeInOutCubic(invLerp(0.38, 0.468, p));
    const theta = lerp(0.02, Math.PI * 0.5, t);
    const midZoom = Math.sin(t * Math.PI);
    const phi = midZoom * (isMobile ? 0.44 : 0.62);
    const radius = isMobile
      ? lerp(48, 56, t) + midZoom * 4.0
      : lerp(30, 42, t) - midZoom * 3.2;
    const tx = out.kingpinX - lerp(isMobile ? 3.45 : 3.97, 2.8, t);
    const ty = lerp(isMobile ? -3.8 : -2.1, 0, t) + midZoom * 1.4;
    const tz = lerp(0, out.kingpinZ, t);
    out.targetX = tx;
    out.targetY = ty;
    out.targetZ = tz;
    out.camX = tx + radius * Math.cos(theta) * Math.sin(phi);
    out.camY = ty + radius * Math.sin(theta);
    out.camZ = tz + radius * Math.cos(theta) * Math.cos(phi);
    const upBlend = smoothstep(invLerp(0.72, 1.0, t));
    out.upX = 0;
    out.upY = Math.cos(upBlend * Math.PI * 0.5);
    out.upZ = -Math.sin(upBlend * Math.PI * 0.5);
  } else if (p < 0.548) {
    // T3 Beat 3B: Top-down tracking the articulated 90-deg corner turn cleanly
    out.cameraMode = 'top-turn';
    const focusT = smoothstep(invLerp(0.468, 0.548, p));
    const cx = lerp(out.kingpinX - 2.8, ROAD_X, smoothstep(invLerp(0.51, 0.548, p)));
    const cz = lerp(out.kingpinZ, out.kingpinZ - 3.2, focusT);
    const h = lerp(isMobile ? 54 : 42, isMobile ? 56 : 44, smoothstep(invLerp(0.468, 0.51, p)));
    out.targetX = cx;
    out.targetY = 0;
    out.targetZ = cz;
    out.camX = cx;
    out.camY = h;
    out.camZ = cz;
    out.upX = 0;
    out.upY = 0;
    out.upZ = -1;
  } else if (p < 0.625) {
    // T4 Road corridor: crisp vertical highway straight down center
    out.cameraMode = 'top-road';
    const h = lerp(isMobile ? 56 : 44, isMobile ? 54 : 42, smoothstep(invLerp(0.548, 0.57, p)));
    out.targetX = ROAD_X;
    out.targetY = 0;
    out.targetZ = out.kingpinZ - 3.0;
    out.camX = ROAD_X;
    out.camY = h;
    out.camZ = out.targetZ;
    out.upX = 0;
    out.upY = 0;
    out.upZ = -1;
  } else if (p < 0.722) {
    // T4 Quay gantry handoff: track TIAN-2026 directly so container NEVER leaves frame during lift & transit!
    out.cameraMode = 'quay-load';
    const enterT = easeInOutCubic(invLerp(0.625, 0.652, p));
    const settleT = easeInOutCubic(invLerp(0.694, 0.718, p));
    const followContZ = out.contZ + lerp(4.0, 12.0, settleT);
    const targetZ = lerp(out.kingpinZ - 3.0, followContZ, enterT);
    const h = lerp(isMobile ? 54 : 42, isMobile ? 78 : 66, easeInOutCubic(invLerp(0.625, 0.672, p)));
    out.targetX = ROAD_X;
    out.targetY = 0;
    out.targetZ = targetZ;
    out.camX = ROAD_X;
    out.camY = h;
    out.camZ = targetZ;
    out.upX = 0;
    out.upY = 0;
    out.upZ = -1;
  } else if (p < 0.90) {
    // T5 Pure vertical overhead satellite zoom-out over dark-navy ULCV & foaming sapphire ocean (zero white edges!)
    out.cameraMode = 'ocean-zoom';
    const zoomT = easeInOutCubic(invLerp(0.722, 0.898, p));
    const hStart = isMobile ? 74 : 58;
    const hEnd = isMobile ? 330 : 290;
    const h = hStart * Math.pow(hEnd / hStart, zoomT);
    out.targetX = ROAD_X;
    out.targetY = 0;
    out.targetZ = out.shipZ - lerp(4, 16, zoomT);
    out.camX = ROAD_X;
    out.camY = h;
    out.camZ = out.targetZ;
    out.upX = 0;
    out.upY = 0;
    out.upZ = -1;
  } else {
    // T6 Pure vertical overhead framing settling cleanly to show nose, both swept wings, all 4 engines & tail
    out.cameraMode = 'clouds-jet';
    const settleJet = easeInOutCubic(invLerp(0.90, 0.935, p));
    out.targetX = ROAD_X;
    out.targetY = 0;
    out.targetZ = out.shipZ - 16;
    out.camX = ROAD_X;
    out.camY = lerp(isMobile ? 330 : 290, isMobile ? 278 : 195, settleJet);
    out.camZ = out.targetZ;
    out.upX = 0;
    out.upY = 0;
    out.upZ = -1;
  }

  // Nav chrome tone adapts to current stage background (clean light chrome through T1 -> T3 white sky!)
  if (p < 0.615 || p >= 0.95) {
    out.chrome = 'light';
  } else {
    out.chrome = 'dark';
  }

  return out;
}

export function createEmptyVoyageState(): VoyageState {
  return {
    p: 0,
    skyMix: 0,
    yardStacksX: 0,
    yardStacksOpacity: 1,
    heroOpacity: 1,
    stackerVisible: true,
    stackerRotY: 0,
    stackerPosX: 0,
    stackerPosZ: 0,
    stackerLiftY: 5.2,
    stackerSpreaderOpen: 0,
    stackerWheelSpin: 0,
    stackerOpacity: 1,
    truckVisible: false,
    kingpinX: 0,
    kingpinZ: 0,
    cabYaw: 0,
    trailerYaw: 0,
    wheelSpin: 0,
    containerHost: 'yard',
    contX: PICKUP_X,
    contY: PICKUP_Y,
    contZ: 0,
    contYaw: Math.PI * 0.5,
    craftStageProgress: 0,
    craftScrollX: 0,
    craftWatermarkX: 0,
    craftFloorOpacity: 0,
    highwayOpacity: 0,
    quayOpacity: 0,
    gantryTrolleyZ: Z_TRUCK_CONT_STOP,
    gantrySpreaderY: 16,
    gantryClampOpen: 1,
    gantryVisible: false,
    shipZ: SHIP_MOORED_Z,
    shipVisible: false,
    wakeStrength: 0,
    oceanOpacity: 0,
    cloudCoverage: 0,
    jetProgress: -0.35,
    jetBank: 0,
    jetVisible: false,
    finaleWipe: 0,
    roadOverlayProgress: 0,
    roadOverlayOpacity: 0,
    seaOverlayProgress: 0,
    seaOverlayOpacity: 0,
    camX: 0,
    camY: 5,
    camZ: 28,
    targetX: 0,
    targetY: 4,
    targetZ: 0,
    upX: 0,
    upY: 1,
    upZ: 0,
    camFov: 38,
    horizonScreenY: 75,
    cameraMode: 'side-yard',
    chrome: 'light',
  };
}
