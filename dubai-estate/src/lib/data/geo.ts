import type { LngLat } from "../types";

/** Haversine distance in km. */
export function distanceKm(a: LngLat, b: LngLat): number {
  const R = 6371;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Approximate community outline as a smoothed ellipse (km radii, rotation in degrees).
 * APPROXIMATE outlines for demonstration — replace with official Dubai Municipality /
 * DLD community GeoJSON via the admin data import.
 */
export function approxBoundary(center: LngLat, rxKm: number, ryKm: number, rotationDeg = 0, steps = 28): LngLat[] {
  const [lng, lat] = center;
  const kmPerDegLat = 110.574;
  const kmPerDegLng = 111.32 * Math.cos((lat * Math.PI) / 180);
  const rot = (rotationDeg * Math.PI) / 180;
  const ring: LngLat[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const wobble = 1 + 0.06 * Math.sin(3 * t + rxKm) + 0.04 * Math.cos(5 * t + ryKm);
    const x = rxKm * Math.cos(t) * wobble;
    const y = ryKm * Math.sin(t) * wobble;
    const xr = x * Math.cos(rot) - y * Math.sin(rot);
    const yr = x * Math.sin(rot) + y * Math.cos(rot);
    ring.push([+(lng + xr / kmPerDegLng).toFixed(6), +(lat + yr / kmPerDegLat).toFixed(6)]);
  }
  ring.push(ring[0]);
  return ring;
}

/** Offset a point by km east / north. */
export function offsetKm(center: LngLat, eastKm: number, northKm: number): LngLat {
  const kmPerDegLat = 110.574;
  const kmPerDegLng = 111.32 * Math.cos((center[1] * Math.PI) / 180);
  return [+(center[0] + eastKm / kmPerDegLng).toFixed(6), +(center[1] + northKm / kmPerDegLat).toFixed(6)];
}

export function pointInPolygon(p: LngLat, ring: LngLat[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Deterministic PRNG so demo data is identical on every build. */
export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
