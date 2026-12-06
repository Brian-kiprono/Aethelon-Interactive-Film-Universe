import * as THREE from 'three';
import type { ProceduralTextureSet } from '../materials/proceduralTextures';

export interface TerrainMeshOptions {
  size: number;
  segments: number;
  heightFn: (x: number, z: number) => number;
  colorFn?: (x: number, y: number, z: number) => THREE.Color;
  textureSet?: ProceduralTextureSet;
  roughness?: number;
  metalness?: number;
}

export function buildTerrainMesh(options: TerrainMeshOptions): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(
    options.size,
    options.size,
    options.segments,
    options.segments,
  );
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const count = pos.count;
  const colors = options.colorFn ? new Float32Array(count * 3) : null;

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = options.heightFn(x, z);
    pos.setY(i, y);

    if (colors && options.colorFn) {
      const col = options.colorFn(x, y, z);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
  }

  if (colors) {
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  geo.computeVertexNormals();
  geo.setAttribute('uv2', geo.attributes.uv);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: Boolean(colors),
    map: options.textureSet?.map ?? null,
    normalMap: options.textureSet?.normalMap ?? null,
    roughnessMap: options.textureSet?.roughnessMap ?? null,
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0.05,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a grounded architectural/storytelling beacon marker over an interactive entity.
 */
export function createInteractionMarker(accentHex: string): THREE.Group {
  const group = new THREE.Group();

  const ringGeo = new THREE.RingGeometry(0.45, 0.56, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(accentHex),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  const diamondGeo = new THREE.OctahedronGeometry(0.22, 0);
  const diamondMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.7,
    transparent: true,
    opacity: 0.9,
  });
  const diamond = new THREE.Mesh(diamondGeo, diamondMat);
  diamond.position.y = 2.65;

  group.add(ring, diamond);
  group.userData = { ring, diamond };
  return group;
}

export function disposeObjectHierarchy(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        std.aoMap?.dispose();
        m.dispose();
      }
    }
  });
}
