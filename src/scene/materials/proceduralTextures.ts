import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function heightBufferToNormalCanvas(
  heights: Float32Array,
  size: number,
  strength: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;

      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStoneTextureSet(options: {
  baseHex: string;
  accentHex: string;
  veinHex: string;
  roughMin?: number;
  roughMax?: number;
  repeat?: number;
  seed?: number;
  normalStrength?: number;
  maxAnisotropy?: number;
  gridBlocks?: boolean;
}): ProceduralTextureSet {
  const size = 256;
  const rand = seededRandom(options.seed ?? 42);
  const repeat = options.repeat ?? 4;
  const aniso = options.maxAnisotropy ?? 4;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = options.baseHex;
  aCtx.fillRect(0, 0, size, size);

  const roughBase = Math.round((((options.roughMin ?? 0.55) + (options.roughMax ?? 0.9)) / 2) * 255);
  rCtx.fillStyle = `rgb(${roughBase},${roughBase},${roughBase})`;
  rCtx.fillRect(0, 0, size, size);

  const heights = new Float32Array(size * size);

  // Subtle multi-octave blotches
  for (let i = 0; i < 480; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 22;
    const isAccent = rand() > 0.45;
    aCtx.globalAlpha = 0.08 + rand() * 0.14;
    aCtx.fillStyle = isAccent ? options.accentHex : options.veinHex;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const rv = Math.round(
      THREE.MathUtils.lerp(options.roughMin ?? 0.55, options.roughMax ?? 0.92, rand()) * 255,
    );
    rCtx.globalAlpha = 0.25;
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }
  aCtx.globalAlpha = 1;
  rCtx.globalAlpha = 1;

  // Heightmap grain
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const wave =
        Math.sin((x / size) * Math.PI * 6) * Math.cos((y / size) * Math.PI * 6) * 0.25 +
        (rand() - 0.5) * 0.35;
      heights[y * size + x] = wave;
    }
  }

  // Optional ashlar stone / tile seams
  if (options.gridBlocks) {
    aCtx.strokeStyle = options.veinHex;
    aCtx.globalAlpha = 0.45;
    aCtx.lineWidth = 2;
    rCtx.strokeStyle = 'rgb(230,230,230)';
    rCtx.lineWidth = 2;
    const rows = 4;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.lineTo(size, y);
      aCtx.stroke();
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.lineTo(size, y);
      rCtx.stroke();

      const offset = (r % 2) * (size / 4);
      for (let c = 0; c < 2; c++) {
        const x = (c * (size / 2) + offset) % size;
        aCtx.beginPath();
        aCtx.moveTo(x, y);
        aCtx.lineTo(x, y + rowH);
        aCtx.stroke();
      }

      const yi = Math.floor(y) % size;
      for (let x = 0; x < size; x++) {
        heights[yi * size + x] -= 0.7;
      }
    }
    aCtx.globalAlpha = 1;
  }

  const normalCanvas = heightBufferToNormalCanvas(heights, size, options.normalStrength ?? 2.6);

  const map = configureTexture(new THREE.CanvasTexture(albedoCanvas), true, repeat, repeat, aniso);
  const normalMap = configureTexture(
    new THREE.CanvasTexture(normalCanvas),
    false,
    repeat,
    repeat,
    aniso,
  );
  const roughnessMap = configureTexture(
    new THREE.CanvasTexture(roughCanvas),
    false,
    repeat,
    repeat,
    aniso,
  );

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createWetAsphaltTextureSet(options?: {
  wetness?: number;
  repeat?: number;
  maxAnisotropy?: number;
}): ProceduralTextureSet {
  const size = 256;
  const rand = seededRandom(913);
  const repeat = options?.repeat ?? 8;
  const aniso = options?.maxAnisotropy ?? 8;
  const wetness = options?.wetness ?? 0.75;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = '#15181e';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(185,185,185)';
  rCtx.fillRect(0, 0, size, size);

  const heights = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    heights[i] = (rand() - 0.5) * 0.25;
  }

  // Asphalt aggregate speckles
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const shade = Math.floor(20 + rand() * 34);
    aCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    aCtx.fillRect(x, y, 2, 2);
  }

  // Wet reflective puddles (low roughness dark pools)
  const puddleCount = Math.round(14 * wetness);
  for (let i = 0; i < puddleCount; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 18 + rand() * 44;
    const ry = 12 + rand() * 34;

    const grad = rCtx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(18,18,18,0.95)');
    grad.addColorStop(0.65, 'rgba(42,42,42,0.7)');
    grad.addColorStop(1, 'rgba(180,180,180,0)');
    rCtx.fillStyle = grad;
    rCtx.beginPath();
    rCtx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    rCtx.fill();

    aCtx.fillStyle = 'rgba(8,10,14,0.35)';
    aCtx.beginPath();
    aCtx.ellipse(px, py, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2);
    aCtx.fill();
  }

  const normalCanvas = heightBufferToNormalCanvas(heights, size, 1.5);
  const map = configureTexture(new THREE.CanvasTexture(albedoCanvas), true, repeat, repeat, aniso);
  const normalMap = configureTexture(
    new THREE.CanvasTexture(normalCanvas),
    false,
    repeat,
    repeat,
    aniso,
  );
  const roughnessMap = configureTexture(
    new THREE.CanvasTexture(roughCanvas),
    false,
    repeat,
    repeat,
    aniso,
  );

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createMetalPanelTextureSet(options: {
  baseHex: string;
  seamHex: string;
  roughness?: number;
  repeat?: number;
  seed?: number;
  maxAnisotropy?: number;
}): ProceduralTextureSet {
  const size = 256;
  const rand = seededRandom(options.seed ?? 307);
  const repeat = options.repeat ?? 2;
  const aniso = options.maxAnisotropy ?? 4;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = options.baseHex;
  aCtx.fillRect(0, 0, size, size);

  const baseR = Math.round((options.roughness ?? 0.32) * 255);
  rCtx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
  rCtx.fillRect(0, 0, size, size);

  // Subtle brushed metal streaks
  for (let y = 0; y < size; y += 2) {
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    aCtx.fillRect(0, y, size, 1);
  }

  // Panel grid seams
  aCtx.strokeStyle = options.seamHex;
  aCtx.lineWidth = 2;
  rCtx.strokeStyle = 'rgb(210,210,210)';
  rCtx.lineWidth = 2;
  const step = 64;
  const heights = new Float32Array(size * size);

  for (let g = 0; g < size; g += step) {
    aCtx.beginPath();
    aCtx.moveTo(g, 0);
    aCtx.lineTo(g, size);
    aCtx.moveTo(0, g);
    aCtx.lineTo(size, g);
    aCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(g, 0);
    rCtx.lineTo(g, size);
    rCtx.moveTo(0, g);
    rCtx.lineTo(size, g);
    rCtx.stroke();

    for (let i = 0; i < size; i++) {
      heights[g * size + i] = -0.8;
      heights[i * size + g] = -0.8;
    }
  }

  // Corner rivets
  aCtx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let y = 8; y < size; y += step) {
    for (let x = 8; x < size; x += step) {
      aCtx.fillRect(x, y, 2, 2);
      aCtx.fillRect(x + step - 16, y, 2, 2);
    }
  }

  const normalCanvas = heightBufferToNormalCanvas(heights, size, 2.2);
  const map = configureTexture(new THREE.CanvasTexture(albedoCanvas), true, repeat, repeat, aniso);
  const normalMap = configureTexture(
    new THREE.CanvasTexture(normalCanvas),
    false,
    repeat,
    repeat,
    aniso,
  );
  const roughnessMap = configureTexture(
    new THREE.CanvasTexture(roughCanvas),
    false,
    repeat,
    repeat,
    aniso,
  );

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createBuildingFacadeTexture(options: {
  wallHex: string;
  warmHex: string;
  coolHex: string;
  seed?: number;
  maxAnisotropy?: number;
}): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture; dispose: () => void } {
  const w = 256;
  const h = 512;
  const rand = seededRandom(options.seed ?? 77);
  const aniso = options.maxAnisotropy ?? 4;

  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const aCtx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = w;
  emissive.height = h;
  const eCtx = emissive.getContext('2d')!;

  aCtx.fillStyle = options.wallHex;
  aCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 24;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    const floorLitBias = rand() * 0.55;
    for (let c = 0; c < cols; c++) {
      const x = c * cellW + 4;
      const y = r * cellH + 4;
      const ww = cellW - 8;
      const wh = cellH - 8;
      const lit = rand() < 0.34 + floorLitBias * 0.35;

      aCtx.fillStyle = lit ? '#283344' : '#0f131b';
      aCtx.fillRect(x, y, ww, wh);

      if (lit) {
        eCtx.fillStyle = rand() > 0.3 ? options.coolHex : options.warmHex;
        eCtx.globalAlpha = 0.5 + rand() * 0.5;
        eCtx.fillRect(x + 1, y + 1, ww - 2, wh - 2);
      }
    }
  }
  eCtx.globalAlpha = 1;

  const map = configureTexture(new THREE.CanvasTexture(albedo), true, 1, 1, aniso);
  const emissiveMap = configureTexture(new THREE.CanvasTexture(emissive), true, 1, 1, aniso);

  return {
    map,
    emissiveMap,
    dispose: () => {
      map.dispose();
      emissiveMap.dispose();
    },
  };
}

export function createSignageTexture(options: {
  title: string;
  subtitle: string;
  bgHex: string;
  accentHex: string;
  maxAnisotropy?: number;
}): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = options.bgHex;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = options.accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = options.accentHex;
  ctx.fillRect(28, 34, 8, 188);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 42px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(options.title, 54, 114);

  ctx.fillStyle = options.accentHex;
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(options.subtitle, 54, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(options.maxAnisotropy ?? 4, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
