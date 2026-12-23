import { inflate } from 'pako';

export type ArtworkProfile = { radii: Float32Array; outerReference: number };

function decodeBase64(source: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const result = new Uint8Array(Math.floor(source.length * 3 / 4));
  let bits = 0;
  let count = 0;
  let offset = 0;
  for (let i = 0; i < source.length; i += 1) {
    const value = alphabet.indexOf(source[i]);
    if (value < 0) continue;
    bits = (bits << 6) | value;
    count += 6;
    if (count >= 8) {
      count -= 8;
      result[offset++] = (bits >>> count) & 255;
    }
  }
  return result.subarray(0, offset);
}

function read32(data: Uint8Array, offset: number) {
  return (data[offset] * 0x1000000 + (data[offset + 1] << 16)
    + (data[offset + 2] << 8) + data[offset + 3]) >>> 0;
}

// Decode the saved PNG in JS so Android and iOS can use the same artwork
// silhouette as the browser Canvas path. Saved drawing previews are PNGs.
function decodePng(uri: string) {
  const marker = 'base64,';
  const base64Start = uri.indexOf(marker);
  if (base64Start < 0) return null;
  const bytes = decodeBase64(uri.slice(base64Start + marker.length));
  if (bytes.length < 33 || bytes[0] !== 137 || bytes[1] !== 80 || bytes[2] !== 78 || bytes[3] !== 71) return null;
  let width = 0;
  let height = 0;
  let type = 0;
  let depth = 0;
  let palette: Uint8Array | null = null;
  let transparency: Uint8Array | null = null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (let p = 8; p + 12 <= bytes.length;) {
    const length = read32(bytes, p);
    if (p + 12 + length > bytes.length) return null;
    const kind = String.fromCharCode(...bytes.subarray(p + 4, p + 8));
    const payload = bytes.subarray(p + 8, p + 8 + length);
    if (kind === 'IHDR') {
      width = read32(payload, 0);
      height = read32(payload, 4);
      depth = payload[8];
      type = payload[9];
      if (payload[12] !== 0) return null;
    } else if (kind === 'IDAT') {
      chunks.push(payload);
      total += length;
    } else if (kind === 'PLTE') palette = payload;
    else if (kind === 'tRNS') transparency = payload;
    else if (kind === 'IEND') break;
    p += length + 12;
  }
  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[type];
  if (!channels || depth !== 8 || !width || !height || width * height > 5000000) return null;
  const stride = width * channels;
  const compressed = new Uint8Array(total);
  let cursor = 0;
  for (const chunk of chunks) { compressed.set(chunk, cursor); cursor += chunk.length; }
  const raw = inflate(compressed);
  if (raw.length < (stride + 1) * height) return null;
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const source = y * (stride + 1);
    const dest = y * stride;
    const filter = raw[source];
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? pixels[dest + x - channels] : 0;
      const up = y > 0 ? pixels[dest + x - stride] : 0;
      const upperLeft = y > 0 && x >= channels ? pixels[dest + x - stride - channels] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upperLeft;
        const a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - upperLeft);
        predictor = a <= b && a <= c ? left : b <= c ? up : upperLeft;
      } else if (filter !== 0) return null;
      pixels[dest + x] = (raw[source + 1 + x] + predictor) & 255;
    }
  }
  const sample = (x: number, y: number) => {
    const index = (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))) * channels;
    if (type === 6) return [pixels[index], pixels[index + 1], pixels[index + 2], pixels[index + 3]];
    if (type === 2) return [pixels[index], pixels[index + 1], pixels[index + 2], 255];
    if (type === 4) return [pixels[index], pixels[index], pixels[index], pixels[index + 1]];
    if (type === 3) {
      const color = pixels[index];
      return [palette?.[color * 3] ?? 255, palette?.[color * 3 + 1] ?? 255,
        palette?.[color * 3 + 2] ?? 255, transparency?.[color] ?? 255];
    }
    return [pixels[index], pixels[index], pixels[index], 255];
  };
  return { width, height, sample };
}

export function extractNativeArtworkProfile(uri: string): ArtworkProfile | null {
  try {
    const image = decodePng(uri);
    if (!image) return null;
    const size = 480;
    const at = (x: number, y: number) => image.sample(
      Math.floor(x * image.width / size), Math.floor(y * image.height / size),
    );
    let border = 0, clear = 0, opaque = 0, red = 0, green = 0, blue = 0;
    for (let i = 0; i < size; i += 8) {
      for (const [x, y] of [[i, 0], [i, size - 1], [0, i], [size - 1, i]]) {
        const [r, g, b, a] = at(x, y);
        border++;
        if (a < 36) clear++;
        else { opaque++; red += r; green += g; blue += b; }
      }
    }
    const transparent = clear / border > 0.30;
    const bgR = red / Math.max(opaque, 1), bgG = green / Math.max(opaque, 1), bgB = blue / Math.max(opaque, 1);
    const bgLight = 0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB;
    // The saved preview can contain a pale circular paper/background inside
    // transparent corners. Alpha or a 16-point background difference would
    // classify that entire disk as a petal. Estimate the light paper tone and
    // trace the ink instead; the web geometry likewise ends at the artwork.
    const lightSamples: number[] = [];
    let opaqueProbe = 0;
    for (let y = 4; y < size; y += 8) for (let x = 4; x < size; x += 8) {
      const [r, g, b, a] = at(x, y);
      if (a < 80) continue;
      opaqueProbe++;
      const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (light > 180) lightSamples.push(light);
    }
    lightSamples.sort((a, b) => a - b);
    const paperLight = lightSamples[Math.floor(lightSamples.length * 0.75)] ?? bgLight ?? 255;
    const hasOpaquePaper = opaqueProbe > (size / 8) ** 2 * 0.35;
    const inkContrast = 58;
    const bins = 720;
    const raw = new Float32Array(bins);
    const half = size * 0.5;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [r, g, b, a] = at(x, y);
      if (a <= 20) continue;
      const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (hasOpaquePaper || !transparent) {
        const stronglyColored = Math.max(r, g, b) - Math.min(r, g, b) > 55 &&
          Math.hypot(r - bgR, g - bgG, b - bgB) > 65 && light < 220;
        if (light > paperLight - inkContrast && !stronglyColored) continue;
      }
      const nx = (x - (size - 1) * 0.5) / half;
      const ny = ((size - 1) * 0.5 - y) / half;
      const radius = Math.hypot(nx, ny);
      if (radius < 0.06 || radius > 1.36) continue;
      const angle = (Math.atan2(ny, nx) + Math.PI * 2) % (Math.PI * 2);
      const bin = Math.min(bins - 1, Math.floor(angle / (Math.PI * 2) * bins));
      raw[bin] = Math.max(raw[bin], radius);
    }
    const values = Array.from(raw);
    if (values.filter(value => value > 0.10).length < bins * 0.22) return null;
    for (let i = 0; i < bins; i++) {
      if (values[i] > 0.10) continue;
      let left = 0, right = 0;
      for (let d = 1; d < bins / 3; d++) { if (values[(i - d + bins) % bins] > 0.10) { left = values[(i - d + bins) % bins]; break; } }
      for (let d = 1; d < bins / 3; d++) { if (values[(i + d) % bins] > 0.10) { right = values[(i + d) % bins]; break; } }
      values[i] = left && right ? (left + right) / 2 : left || right || 0.88;
    }
    const radii = new Float32Array(bins);
    for (let i = 0; i < bins; i++) radii[i] = Math.min(1.02, Math.max(0.18,
      (values[(i - 1 + bins) % bins] + values[i] * 2 + values[(i + 1) % bins]) / 4 + 0.0025));
    const sorted = Array.from(radii).sort((a, b) => a - b);
    const outerReference = sorted[Math.floor(sorted.length * 0.995)];
    return Number.isFinite(outerReference) && outerReference > 0.2 ? { radii, outerReference } : null;
  } catch { return null; }
}
