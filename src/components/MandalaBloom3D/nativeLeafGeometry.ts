import * as THREE from 'three';

// Matches the web leaf: a tapered tip, curved midrib and slightly rolled edges.
// Both native leaves share this surface and grow from their branch endpoints.
export function createNativeLeafGeometry() {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rows = 32;
  const columns = 12;
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const arch = Math.sin(Math.PI * t);
    const width = Math.max(0.0005, 0.31 * Math.pow(arch, 0.85) * (1 - 0.18 * t));
    for (let col = 0; col <= columns; col++) {
      const u = col / columns * 2 - 1;
      positions.push(
        width * u + 0.065 * t * t,
        1.534 * t,
        0.15 * arch - 0.07 * t * t * t
          - 0.085 * arch * Math.pow(Math.abs(u), 1.4)
          + 0.055 * u * arch * t,
      );
      const shade = 0.89 + 0.065 * (1 - u * u)
        + 0.045 * Math.exp(-u * u * 180) * arch;
      colors.push(shade, shade, shade);
      if (row < rows && col < columns) {
        const a = row * (columns + 1) + col;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
