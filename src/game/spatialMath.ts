import type { AABB, RoadNode, RoadSegment, TimePreset, Vec2 } from './types';

// Charminar exact geographical center
export const CHARMINAR_LAT = 17.3616;
export const CHARMINAR_LON = 78.4747;
export const METERS_PER_DEG_LAT = 110672;
export const METERS_PER_DEG_LON = 106247; // 111320 * cos(17.3616 deg)

export const WORLD_HALF_SIZE = 500; // 1,000m x 1,000m playable area (-500..+500)

export function latLonToWorld(lat: number, lon: number): Vec2 {
  const x = (lon - CHARMINAR_LON) * METERS_PER_DEG_LON;
  const z = -(lat - CHARMINAR_LAT) * METERS_PER_DEG_LAT;
  return {
    x: x === 0 ? 0 : x,
    z: z === 0 ? 0 : z,
  };
}

export function worldToLatLon(x: number, z: number): { lat: number; lon: number } {
  return {
    lat: CHARMINAR_LAT - z / METERS_PER_DEG_LAT,
    lon: CHARMINAR_LON + x / METERS_PER_DEG_LON,
  };
}

export function clampToPlayableBounds(x: number, z: number, margin = 8): Vec2 {
  const limit = WORLD_HALF_SIZE - margin;
  return {
    x: Math.max(-limit, Math.min(limit, x)),
    z: Math.max(-limit, Math.min(limit, z)),
  };
}

export function distance2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(bx - ax, bz - az);
}

/**
 * Minimum distance from point (px, pz) to line segment (ax, az)-(bx, bz)
 */
export function pointToSegmentDistance(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): { dist: number; closestX: number; closestZ: number; t: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(px - ax, pz - az), closestX: ax, closestZ: az, t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const closestX = ax + t * dx;
  const closestZ = az + t * dz;
  return {
    dist: Math.hypot(px - closestX, pz - closestZ),
    closestX,
    closestZ,
    t,
  };
}

/**
 * Resolve circle vs AABB collision by pushing circle out along minimum penetration axis.
 */
export function resolveCircleAABB(
  cx: number,
  cz: number,
  radius: number,
  box: AABB,
): { x: number; z: number; collided: boolean } {
  const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x: cx, z: cz, collided: false };
  }

  // Circle center is inside the box
  if (distSq < 1e-8) {
    const leftPen = cx - box.minX;
    const rightPen = box.maxX - cx;
    const topPen = cz - box.minZ;
    const bottomPen = box.maxZ - cz;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === leftPen) return { x: box.minX - radius, z: cz, collided: true };
    if (minPen === rightPen) return { x: box.maxX + radius, z: cz, collided: true };
    if (minPen === topPen) return { x: cx, z: box.minZ - radius, collided: true };
    return { x: cx, z: box.maxZ + radius, collided: true };
  }

  const dist = Math.sqrt(distSq);
  const overlap = radius - dist;
  return {
    x: cx + (dx / dist) * overlap,
    z: cz + (dz / dist) * overlap,
    collided: true,
  };
}

/**
 * Resolve circle vs circle collision.
 */
export function resolveCircleCircle(
  cx: number,
  cz: number,
  radius: number,
  ox: number,
  oz: number,
  otherRadius: number,
): { x: number; z: number; collided: boolean } {
  const dx = cx - ox;
  const dz = cz - oz;
  const minDist = radius + otherRadius;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) {
    return { x: cx, z: cz, collided: false };
  }
  const dist = Math.sqrt(Math.max(distSq, 1e-6));
  const overlap = minDist - dist;
  return {
    x: cx + (dx / dist) * overlap,
    z: cz + (dz / dist) * overlap,
    collided: true,
  };
}

export function aabbIntersects(a: AABB, b: AABB, padding = 0): boolean {
  return (
    a.minX - padding < b.maxX &&
    a.maxX + padding > b.minX &&
    a.minZ - padding < b.maxZ &&
    a.maxZ + padding > b.minZ
  );
}

export function isPointNearAnyRoad(
  x: number,
  z: number,
  nodesById: Map<string, RoadNode>,
  segments: RoadSegment[],
  extraClearance = 0,
): boolean {
  for (const seg of segments) {
    const a = nodesById.get(seg.from);
    const b = nodesById.get(seg.to);
    if (!a || !b) continue;
    const { dist } = pointToSegmentDistance(x, z, a.x, a.z, b.x, b.z);
    if (dist < seg.width * 0.5 + extraClearance) {
      return true;
    }
  }
  return false;
}

export interface LightingCurve {
  phaseLabel: string;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  sunIntensity: number;
  hemiIntensity: number;
  skyColorHex: number;
  fogColorHex: number;
  sunColorHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  nightFactor: number; // 0 = day, 1 = deep night
  exposure: number;
  envIntensity: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpColorHex(hexA: number, hexB: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const rA = (hexA >> 16) & 255;
  const gA = (hexA >> 8) & 255;
  const bA = hexA & 255;
  const rB = (hexB >> 16) & 255;
  const gB = (hexB >> 8) & 255;
  const bB = hexB & 255;
  const r = Math.round(lerp(rA, rB, clamped));
  const g = Math.round(lerp(gA, gB, clamped));
  const b = Math.round(lerp(bA, bB, clamped));
  return (r << 16) | (g << 8) | b;
}

export function getTimePresetHours(preset: TimePreset): number {
  switch (preset) {
    case 'morning':
      return 8.5;
    case 'afternoon':
      return 13.5;
    case 'evening':
      return 18.1;
    case 'night':
      return 21.25;
  }
}

export function formatTimeHours(hours: number): string {
  const norm = ((hours % 24) + 24) % 24;
  const h24 = Math.floor(norm);
  const mins = Math.floor((norm - h24) * 60);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

export function getLightingStateForTime(hours: number): LightingCurve {
  const h = ((hours % 24) + 24) % 24;

  let phaseLabel = 'Night';
  if (h >= 5.5 && h < 11.5) phaseLabel = 'Morning';
  else if (h >= 11.5 && h < 16.75) phaseLabel = 'Afternoon';
  else if (h >= 16.75 && h < 19.5) phaseLabel = 'Evening';

  // Sun angle across day (6:00 sunrise -> 12:30 zenith -> 18:30 sunset)
  const dayT = Math.max(0, Math.min(1, (h - 5.75) / 13.0));
  const sunElevationDeg = h >= 5.75 && h <= 18.75 ? Math.sin(dayT * Math.PI) * 68 + 4 : 18;
  const sunAzimuthDeg = lerp(-75, 105, dayT);

  // Night factor: smooth transitions at dawn (5.5..7.2) and dusk (17.5..19.2)
  let nightFactor = 0;
  if (h < 5.5 || h >= 19.4) {
    nightFactor = 1;
  } else if (h >= 5.5 && h < 7.2) {
    nightFactor = 1 - (h - 5.5) / 1.7;
  } else if (h >= 17.5 && h < 19.4) {
    nightFactor = (h - 17.5) / 1.9;
  }

  // Evening golden-hour factor peaks around 17.7..18.4
  let goldenFactor = 0;
  if (h >= 16.7 && h <= 18.9) {
    goldenFactor = Math.sin(((h - 16.7) / 2.2) * Math.PI);
  } else if (h >= 6.0 && h <= 8.2) {
    goldenFactor = Math.sin(((h - 6.0) / 2.2) * Math.PI) * 0.75;
  }

  const daySky = 0xb9d6ea;
  const goldenSky = 0xe89b6c;
  const nightSky = 0x070c18;

  let skyColorHex = lerpColorHex(daySky, goldenSky, goldenFactor * 0.85);
  skyColorHex = lerpColorHex(skyColorHex, nightSky, nightFactor);

  const dayFog = 0xd6cfc2;
  const goldenFog = 0xd99b72;
  const nightFog = 0x0b101d;
  let fogColorHex = lerpColorHex(dayFog, goldenFog, goldenFactor * 0.8);
  fogColorHex = lerpColorHex(fogColorHex, nightFog, nightFactor);

  const daySun = 0xfff3dc;
  const goldenSun = 0xff9a52;
  const moonLight = 0x6b88bd;
  let sunColorHex = lerpColorHex(daySun, goldenSun, goldenFactor);
  sunColorHex = lerpColorHex(sunColorHex, moonLight, nightFactor);

  const hemiSkyHex = lerpColorHex(
    lerpColorHex(0xcfe4f7, 0xf2b58b, goldenFactor * 0.6),
    0x1a2744,
    nightFactor,
  );
  const hemiGroundHex = lerpColorHex(0x8e7960, 0x100d0b, nightFactor);

  const sunIntensity = lerp(lerp(1.9, 1.35, goldenFactor * 0.5), 0.14, nightFactor);
  const hemiIntensity = lerp(0.85, 0.11, nightFactor);
  const exposure = lerp(1.06, 0.78, nightFactor);
  const envIntensity = lerp(0.55, 0.05, nightFactor);

  return {
    phaseLabel,
    sunElevationDeg,
    sunAzimuthDeg,
    sunIntensity,
    hemiIntensity,
    skyColorHex,
    fogColorHex,
    sunColorHex,
    hemiSkyHex,
    hemiGroundHex,
    nightFactor,
    exposure,
    envIntensity,
  };
}
