import * as THREE from 'three';
import type { ArtworkProfile } from './nativeArtworkProfile';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smootherStep = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// Ease the radial fold into the rim. The previous power curve kept turning
// rapidly right up to the last ring, creating a sharp inward petal tip.
function roundedFoldRadius(q: number) {
  const shoulder = 0.72;
  if (q <= shoulder) return Math.pow(q, 1.18);
  const t = (q - shoulder) / (1 - shoulder);
  const start = Math.pow(shoulder, 1.18);
  const slope = 1.18 * Math.pow(shoulder, 0.18) * (1 - shoulder);
  return (2 * t * t * t - 3 * t * t + 1) * start
    + (t * t * t - 2 * t * t + t) * slope
    + (-2 * t * t * t + 3 * t * t);
}

// The mesh itself follows the source outline; its texture can remain opaque.
export function createContinuousMandalaGeometry(profile: ArtworkProfile | null = null) {
  const angleSegments = 288;
  const radialSegments = 34;
  const positions: number[] = [0, 0, 0];
  const uvs: number[] = [0.5, 0.5];
  const radii: number[] = [0];
  const angles: number[] = [0];
  const indices: number[] = [];
  for (let ring = 1; ring <= radialSegments; ring += 1) {
    const q = ring / radialSegments;
    for (let segment = 0; segment < angleSegments; segment += 1) {
      const angle = segment / angleSegments * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const location = segment / angleSegments * (profile?.radii.length ?? 1);
      const index = Math.floor(location);
      const blend = location - index;
      const sourceRadius = profile
        ? THREE.MathUtils.lerp(profile.radii[index % profile.radii.length],
          profile.radii[(index + 1) % profile.radii.length], blend)
        : 0.90;
      const worldRadius = 2.24 * sourceRadius / (profile?.outerReference ?? 0.90);
      positions.push(c * worldRadius * q, s * worldRadius * q, 0);
      uvs.push(0.5 + c * sourceRadius * 0.5 * q, 0.5 + s * sourceRadius * 0.5 * q);
      radii.push(q);
      angles.push(angle);
    }
  }
  for (let segment = 0; segment < angleSegments; segment += 1) {
    indices.push(0, 1 + segment, 1 + (segment + 1) % angleSegments);
  }
  for (let ring = 1; ring < radialSegments; ring += 1) {
    const a0 = 1 + (ring - 1) * angleSegments;
    const b0 = a0 + angleSegments;
    for (let segment = 0; segment < angleSegments; segment += 1) {
      const next = (segment + 1) % angleSegments;
      indices.push(a0 + segment, b0 + segment, a0 + next);
      indices.push(a0 + next, b0 + segment, b0 + next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.userData.basePositions = Float32Array.from(positions);
  geometry.userData.vertexRadius = Float32Array.from(radii);
  geometry.userData.vertexAngle = Float32Array.from(angles);
  geometry.computeVertexNormals();
  return geometry;
}

export function deformContinuousMandalaGeometry(
  geometry: THREE.BufferGeometry,
  open: number,
  variant: 'outer' | 'inner' = 'outer',
) {
  const progress = clamp01(open);
  const cacheKey = `v8-rounded-${variant}-${progress.toFixed(5)}`;
  if (geometry.userData.lastContinuousCacheKey === cacheKey) return;
  const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
  const positions = attribute.array as Float32Array;
  const base = geometry.userData.basePositions as Float32Array;
  const radii = geometry.userData.vertexRadius as Float32Array;
  const angles = geometry.userData.vertexAngle as Float32Array;
  if (!base || !radii || !angles) return;

  // v6.12: 保留完整连续轮廓和 UV；用有厚度感的杯形终态代替放平。
  const inner = variant === 'inner';
  const count = inner ? 7 : 8;
  const fold = inner ? 1.43 : 1.34;
  for (let i = 0; i < attribute.count; i += 1) {
    const q = radii[i];
    const angle = angles[i];
    const radius = Math.hypot(base[i * 3], base[i * 3 + 1]);
    // v6.22: 连续、不完全对称的瓣区，不切开 UV 或裁掉外缘。
    const petalPhase = angle * count + 0.10 * Math.sin(angle * 3);
    const core = 0.5 + 0.5 * Math.cos(petalPhase);
    // 仅在这里缓动一次；根部先舒展，外缘略晚，不突然翻平。
    const delay = (inner ? 0.08 : 0.13) * Math.pow(q, 1.4)
      + 0.045 * q * q * (0.5 + 0.5 * Math.sin(angle * 3 + 0.4))
      + 0.022 * q * q * (1 - core)
      // 内层各瓣区轻微错峰，根部相连，所有区域仍在同一结束时刻舒展完。
      + (inner ? 0.055 * q * q * (0.5 + 0.5 * Math.sin(angle * 3 + 0.8)) : 0);
    const local = smootherStep(clamp01((progress - delay) / (1 - delay)));
    const closed = 1 - local;
    const center = inner ? 0.035 : 0;
    // 外层边缘抬高约 0.7，内层稍深；瓣心与侧缘连续起伏。
    const restZ = (inner ? 0.20 : 0.14) * q * q
      + (inner ? 0.43 : 0.49) * Math.pow(q, 3.2)
      + (inner ? 0.12 : 0.075) * Math.pow(q, 2.5) * core
      // 两侧略内翘、瓣区高低错落；基底仍为已认可的杯形。
      + (inner ? 0.14 : 0.10) * Math.pow(q, 2.2) * (1 - core)
      + (inner ? 0.035 : 0.030) * Math.pow(q, 2.5)
        * Math.sin(angle * 3 + (inner ? 0.6 : 0));
    // v6.25: 整张内层曲面局部起伏，UV、索引和真实外边界全部保留。
    // 侧缘在半开时稍晚松开；局部卷曲在花苞和盛开两端均为零。
    const innerCurl = inner
      ? 0.045 * Math.sin(Math.PI * local) * Math.pow(q, 2.4) * (1 - core)
      : 0;
    const restBend = radius > 0.00001 ? Math.atan2(restZ, radius) : 0;
    const bend = THREE.MathUtils.lerp(
      fold * (0.08 + 0.92 * roundedFoldRadius(q)), restBend, local,
    ) + innerCurl;
    // 终态 XY 精确回到原轮廓：增加弧度不会裁掉外缘纹样。
    const length = THREE.MathUtils.lerp(radius, Math.hypot(radius, restZ), local);
    const shoulder = 1 + closed * (inner ? 0.022 : 0.032)
      * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 1.3) * (0.72 + 0.28 * core);
    const narrow = 1 - closed * (inner ? 0.075 : 0.050)
      * (1 - core) * Math.pow(q, 1.3);
    const warp = closed * 0.010 * Math.sin(angle * count) * Math.pow(q, 1.35);
    const r = length * Math.cos(bend) * shoulder * narrow;
    positions[i * 3] = Math.cos(angle + warp) * r;
    positions[i * 3 + 1] = Math.sin(angle + warp) * r;
    // 中段的轻微饱满度随舒展自然退去，避免两张花面同步翻平。
    const unfurlLift = (inner ? 0.065 : 0.085) * Math.sin(Math.PI * local)
      * Math.pow(Math.sin(Math.PI * q), 2) * core;
    positions[i * 3 + 2] = center + length * Math.sin(bend) + unfurlLift
      + closed * (inner ? 0.045 : 0.060)
        * Math.pow(Math.max(0, Math.sin(Math.PI * q)), 1.05) * (0.76 + 0.24 * core);
  }
  attribute.needsUpdate = true;
  geometry.userData.lastContinuousCacheKey = cacheKey;
}
