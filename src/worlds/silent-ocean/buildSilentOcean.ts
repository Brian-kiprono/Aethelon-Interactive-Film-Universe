import * as THREE from 'three';
import { WORLD_MAP } from '../../data/worlds';
import {
  buildTerrainMesh,
  createInteractionMarker,
  disposeObjectHierarchy,
} from '../../scene/core/WorldBuilderUtils';
import { createMetalPanelTextureSet, createStoneTextureSet } from '../../scene/materials/proceduralTextures';
import type { BuiltWorldScene, WorldSceneContext } from '../../types/universe';

function groundHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const sandRipples = Math.sin(x * 0.22 + z * 0.14) * 0.25 + Math.cos(z * 0.35) * 0.12;
  const templeDais = (1 - THREE.MathUtils.smoothstep(Math.hypot(x, z + 13), 4, 10)) * 0.75;
  const rim = THREE.MathUtils.smoothstep(r, 32, 58) * 11;
  return sandRipples + templeDais + rim;
}

export function buildSilentOceanScene(ctx: WorldSceneContext): BuiltWorldScene {
  const { scene, renderer, quality, isSoftwareGl } = ctx;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const worldDef = WORLD_MAP['silent-ocean'];

  const root = new THREE.Group();
  root.name = 'WorldSilentOcean';
  scene.add(root);

  scene.background = new THREE.Color('#041b29');
  scene.fog = new THREE.FogExp2('#041b29', 0.022);
  ctx.onSetGroundSampler(groundHeight);
  ctx.onSetBounds(34);

  // Pelagic underwater lighting
  const hemi = new THREE.HemisphereLight('#38bdf8', '#071c26', 0.88);
  root.add(hemi);

  const surfaceSun = new THREE.DirectionalLight('#67e8f9', 1.75);
  surfaceSun.position.set(12, 42, 10);
  if (!isSoftwareGl && quality !== 'low') {
    surfaceSun.castShadow = true;
    surfaceSun.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
    const d = 30;
    surfaceSun.shadow.camera.left = -d;
    surfaceSun.shadow.camera.right = d;
    surfaceSun.shadow.camera.top = d;
    surfaceSun.shadow.camera.bottom = -d;
    surfaceSun.shadow.bias = -0.0005;
    surfaceSun.shadow.normalBias = 0.02;
  }
  root.add(surfaceSun);

  const sandTex = createStoneTextureSet({
    baseHex: '#25424d',
    accentHex: '#335966',
    veinHex: '#182e38',
    roughMin: 0.78,
    roughMax: 0.96,
    repeat: 14,
    seed: 941,
    maxAnisotropy: maxAniso,
  });

  const marbleTex = createStoneTextureSet({
    baseHex: '#94a8b3',
    accentHex: '#637a87',
    veinHex: '#435863',
    roughMin: 0.48,
    roughMax: 0.82,
    repeat: 3,
    seed: 955,
    maxAnisotropy: maxAniso,
    gridBlocks: true,
  });

  const titaniumTex = createMetalPanelTextureSet({
    baseHex: '#7d8f9c',
    seamHex: '#3d4c57',
    roughness: 0.34,
    repeat: 2,
    seed: 966,
    maxAnisotropy: maxAniso,
  });

  // Seabed Terrain
  const seabed = buildTerrainMesh({
    size: 126,
    segments: quality === 'low' ? 64 : 96,
    heightFn: groundHeight,
    textureSet: sandTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  root.add(seabed);

  // Volumetric God-Ray Sunlight Shafts filtering from surface
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#67e8f9',
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const lightShafts: THREE.Mesh[] = [];
  [
    { x: -4, z: -10, r: 4.5 },
    { x: 6, z: -14, r: 3.8 },
    { x: -11, z: 4, r: 3.5 },
    { x: 10, z: 6, r: 4.2 },
  ].forEach((s, idx) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.45, s.r * 1.4, 38, 16, 1, true), rayMat);
    cone.position.set(s.x, 18, s.z);
    cone.rotation.z = 0.18 + idx * 0.03;
    root.add(cone);
    lightShafts.push(cone);
  });

  const marbleMat = new THREE.MeshStandardMaterial({
    map: marbleTex.map,
    normalMap: marbleTex.normalMap,
    roughnessMap: marbleTex.roughnessMap,
    roughness: 0.68,
    metalness: 0.08,
  });
  const podMat = new THREE.MeshStandardMaterial({
    map: titaniumTex.map,
    normalMap: titaniumTex.normalMap,
    roughnessMap: titaniumTex.roughnessMap,
    roughness: 0.35,
    metalness: 0.78,
  });
  const bioGlowMat = new THREE.MeshStandardMaterial({
    color: '#a5f3fc',
    emissive: '#22d3ee',
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  // 1. Sunken Sanctuary Colonnade & Altar
  const temple = new THREE.Group();
  const templeY = groundHeight(0, -13);
  temple.position.set(0, templeY, -13);
  root.add(temple);

  const stylobate = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.2, 0.7, 24), marbleMat);
  stylobate.position.y = 0.35;
  stylobate.receiveShadow = true;
  temple.add(stylobate);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(a) * 5.2;
    const cz = Math.sin(a) * 5.2;
    const colH = i === 1 ? 4.2 : 6.4; // One broken column for ancient realism
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, colH, 14), marbleMat);
    col.position.set(cx, 0.7 + colH / 2, cz);
    col.castShadow = true;
    temple.add(col);
    ctx.onAddColliderCylinder({ id: `so-col-${i}`, x: cx, z: -13 + cz, radius: 0.6, maxY: 8 });
  }

  const altarPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.4, 16), marbleMat);
  altarPedestal.position.y = 1.4;
  const pearlCore = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 16), bioGlowMat);
  pearlCore.position.y = 2.6;
  const altarLight = new THREE.PointLight('#22d3ee', 3.4, 22, 1.4);
  altarLight.position.set(0, 3.0, 0);
  temple.add(altarPedestal, pearlCore, altarLight);
  ctx.onAddColliderCylinder({ id: 'so-altar-col', x: 0, z: -13, radius: 1.3, maxY: 3.5 });

  // 2. Nautilus-IV Deep Research Habitat (Western Shelf)
  const habitat = new THREE.Group();
  const habY = groundHeight(-15, 0);
  habitat.position.set(-15, habY, 0);
  habitat.rotation.y = 0.52;
  root.add(habitat);

  const habHull = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 7.2, 20), podMat);
  habHull.rotation.z = Math.PI / 2;
  habHull.position.y = 2.8;
  habHull.castShadow = true;
  const viewportDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 18, 14),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.15,
      roughness: 0.18,
    }),
  );
  viewportDome.position.set(3.4, 2.8, 0);
  const habLegs = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 3.8), podMat);
  habLegs.position.y = 0.7;
  const habLight = new THREE.PointLight('#fbbf24', 2.8, 16, 1.5);
  habLight.position.set(4.8, 2.8, 0);
  habitat.add(habHull, viewportDome, habLegs, habLight);
  ctx.onAddColliderCylinder({ id: 'so-hab-col', x: -15, z: 0, radius: 4.2, maxY: 5.5 });

  // 3. Acoustic Beacon Lyra & Tidal Astrolabe
  const lyra = new THREE.Group();
  const lyraY = groundHeight(6, 11);
  lyra.position.set(6, lyraY + 1.4, 11);
  const lyraBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), podMat);
  const lyraRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.05, 10, 28), bioGlowMat);
  lyra.add(lyraBody, lyraRing);
  root.add(lyra);

  const astrolabeStone = new THREE.Group();
  astrolabeStone.position.set(12, groundHeight(12, 5), 5);
  const discBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.9, 14), marbleMat);
  discBase.position.y = 0.45;
  const relicDisc = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.14, 10, 24), bioGlowMat);
  relicDisc.position.y = 1.6;
  astrolabeStone.add(discBase, relicDisc);
  root.add(astrolabeStone);

  // 4. Schooling Bioluminescent Pelagic Fish (InstancedMesh)
  const fishCount = quality === 'low' ? 18 : 36;
  const fishGeo = new THREE.ConeGeometry(0.18, 0.75, 5);
  fishGeo.rotateX(Math.PI / 2);
  const fishMat = new THREE.MeshStandardMaterial({
    color: '#67e8f9',
    emissive: '#0891b2',
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const fishSchool = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
  fishSchool.frustumCulled = false;
  root.add(fishSchool);
  const fishDummy = new THREE.Object3D();

  // 5. Distant Deep-Water Leviathan Silhouette (for Bloom Event)
  const leviathan = new THREE.Group();
  leviathan.position.set(-70, 12, -32);
  const levMat = new THREE.MeshStandardMaterial({
    color: '#0b293b',
    emissive: '#0e7490',
    emissiveIntensity: 0.45,
    roughness: 0.6,
  });
  const levBody = new THREE.Mesh(new THREE.CapsuleGeometry(1.9, 14, 8, 14), levMat);
  levBody.rotation.z = Math.PI / 2;
  const levFinL = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.2, 6.2), levMat);
  levFinL.position.set(2, -0.3, 3.5);
  levFinL.rotation.y = 0.35;
  const levFinR = levFinL.clone();
  levFinR.position.z = -3.5;
  levFinR.rotation.y = -0.35;
  leviathan.add(levBody, levFinL, levFinR);
  leviathan.visible = false;
  root.add(leviathan);

  // Suspended Marine Snow & Bubbles
  const snowCount = quality === 'low' ? 160 : 360;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 58;
    snowPos[i * 3 + 1] = Math.random() * 18 + 0.4;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 58;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const marineSnow = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: '#a5f3fc', size: 0.13, transparent: true, opacity: 0.55 }),
  );
  root.add(marineSnow);

  const meshLookup: Record<string, THREE.Object3D> = {
    'so-habitat-log': habitat,
    'so-tablet': astrolabeStone,
    'so-lyra': lyra,
    'so-altar': temple,
  };

  let bloomTimer = -1;

  worldDef.entities.forEach((spec) => {
    const gy = groundHeight(spec.position.x, spec.position.z);
    const marker = createInteractionMarker(worldDef.accentHex);
    marker.position.set(spec.position.x, gy, spec.position.z);
    root.add(marker);

    ctx.onRegisterInteractable({
      spec: { ...spec, position: { x: spec.position.x, y: gy, z: spec.position.z } },
      mesh: meshLookup[spec.id] ?? marker,
      beaconMesh: marker,
      onActivate: spec.eventId ? () => triggerEvent(spec.eventId!) : undefined,
    });
  });

  function triggerEvent(eventId: string) {
    if (eventId === 'so-abyssal-bloom') {
      bloomTimer = 0;
      leviathan.visible = true;
      leviathan.position.set(-72, 13, -28);
    }
  }

  return {
    update(elapsed: number, delta: number, playerPos: THREE.Vector3) {
      pearlCore.position.y = 2.6 + Math.sin(elapsed * 1.6) * 0.16;
      lyra.position.y = lyraY + 1.4 + Math.sin(elapsed * 2.1) * 0.18;
      lyraRing.rotation.x = elapsed * 0.9;
      lyraRing.rotation.y = elapsed * 0.6;
      lyra.lookAt(playerPos.x, lyra.position.y, playerPos.z);

      relicDisc.rotation.y = elapsed * 0.45;
      marineSnow.rotation.y = elapsed * 0.015;

      // Update schooling fish orbiting the sanctuary
      for (let i = 0; i < fishCount; i++) {
        const orbitR = 9 + (i % 5) * 2.2;
        const speed = 0.28 + (i % 4) * 0.06;
        const angle = elapsed * speed + (i / fishCount) * Math.PI * 2;
        const fx = Math.cos(angle) * orbitR;
        const fz = -8 + Math.sin(angle) * orbitR;
        const fy = 3.2 + Math.sin(elapsed * 1.5 + i) * 1.1;
        fishDummy.position.set(fx, fy, fz);
        fishDummy.rotation.set(0, -angle, 0);
        fishDummy.scale.setScalar(0.85 + (i % 3) * 0.22);
        fishDummy.updateMatrix();
        fishSchool.setMatrixAt(i, fishDummy.matrix);
      }
      fishSchool.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < lightShafts.length; i++) {
        lightShafts[i].rotation.y = elapsed * 0.08 + i;
      }

      if (bloomTimer >= 0) {
        bloomTimer += delta;
        altarLight.intensity = 3.4 + Math.sin(bloomTimer * 3.5) * 2.4;
        bioGlowMat.emissiveIntensity = 1.6 + Math.sin(bloomTimer * 4) * 0.9;
        leviathan.position.x += delta * 11;
        leviathan.position.y = 13 + Math.sin(bloomTimer * 1.2) * 1.1;
        if (leviathan.position.x > 75) {
          leviathan.visible = false;
          bloomTimer = -1;
          altarLight.intensity = 3.4;
          bioGlowMat.emissiveIntensity = 1.5;
        }
      }
    },
    triggerEvent,
    dispose() {
      scene.remove(root);
      sandTex.dispose();
      marbleTex.dispose();
      titaniumTex.dispose();
      disposeObjectHierarchy(root);
    },
  };
}
