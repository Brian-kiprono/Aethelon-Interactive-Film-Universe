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
  const highwayFlat = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 6.5, 13);
  const earthRolls = Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.65;
  const rim = THREE.MathUtils.smoothstep(r, 34, 60) * 11;
  return earthRolls * (1 - highwayFlat * 0.85) + rim;
}

export function buildFinalHourScene(ctx: WorldSceneContext): BuiltWorldScene {
  const { scene, renderer, quality, isSoftwareGl } = ctx;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const worldDef = WORLD_MAP['final-hour'];

  const root = new THREE.Group();
  root.name = 'WorldFinalHour';
  scene.add(root);

  const fogColor = new THREE.Color('#271f18');
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2('#271f18', 0.013);
  ctx.onSetGroundSampler(groundHeight);
  ctx.onSetBounds(35);

  // Golden-hour survival lighting
  const hemi = new THREE.HemisphereLight('#f2c088', '#2a241d', 0.85);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#ffb86c', 2.25);
  sun.position.set(-28, 20, -24);
  if (!isSoftwareGl && quality !== 'low') {
    sun.castShadow = true;
    sun.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
    const d = 34;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  root.add(sun);

  const concreteTex = createStoneTextureSet({
    baseHex: '#4b4946',
    accentHex: '#5d5952',
    veinHex: '#2f2d2a',
    roughMin: 0.78,
    roughMax: 0.96,
    repeat: 12,
    seed: 1122,
    maxAnisotropy: maxAniso,
  });

  const rustTex = createMetalPanelTextureSet({
    baseHex: '#7c4832',
    seamHex: '#3f2217',
    roughness: 0.72,
    repeat: 2,
    seed: 1150,
    maxAnisotropy: maxAniso,
  });

  // Terrain
  const terrain = buildTerrainMesh({
    size: 130,
    segments: quality === 'low' ? 64 : 96,
    heightFn: groundHeight,
    textureSet: concreteTex,
    roughness: 0.92,
    metalness: 0.04,
    colorFn: (x) => {
      const col = new THREE.Color('#8c8273');
      if (Math.abs(x) > 8.5) col.lerp(new THREE.Color('#66754f'), 0.6);
      return col;
    },
  });
  root.add(terrain);

  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map,
    normalMap: concreteTex.normalMap,
    roughnessMap: concreteTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.05,
  });
  const rustSteelMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    roughnessMap: rustTex.roughnessMap,
    roughness: 0.68,
    metalness: 0.58,
  });
  const strobeMat = new THREE.MeshStandardMaterial({
    color: '#fed7aa',
    emissive: '#fb923c',
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });

  // 1. Cracked Interstate Causeway & Collapsed Overpass
  const roadStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 84),
    new THREE.MeshStandardMaterial({
      color: '#2c2c2e',
      normalMap: concreteTex.normalMap,
      roughness: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  roadStrip.rotation.x = -Math.PI / 2;
  roadStrip.position.y = 0.025;
  roadStrip.receiveShadow = true;
  root.add(roadStrip);

  // Collapsed Overpass Span (tilted concrete deck + piers)
  const overpass = new THREE.Group();
  overpass.position.set(0, 0, -24);
  [-7.5, 7.5].forEach((px, idx) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.8, 9.5, 2.2), concreteMat);
    pier.position.set(px, 4.75, 0);
    pier.castShadow = true;
    overpass.add(pier);
    ctx.onAddColliderBox({
      id: `fh-pier-${idx}`,
      minX: px - 1.0,
      maxX: px + 1.0,
      minZ: -25.2,
      maxZ: -22.8,
      maxY: 10,
    });
  });

  const brokenDeck = new THREE.Mesh(new THREE.BoxGeometry(22, 1.3, 6.2), concreteMat);
  brokenDeck.position.set(-1.5, 7.2, 0);
  brokenDeck.rotation.z = -0.18;
  brokenDeck.castShadow = true;
  overpass.add(brokenDeck);
  root.add(overpass);

  // Twin Rusted Suspension Towers on the Northern Horizon
  [-11, 11].forEach((sx) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 26, 1.5), rustSteelMat);
    tower.position.set(sx, 13, -34);
    tower.castShadow = true;
    root.add(tower);
  });
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(23.5, 1.2, 1.2), rustSteelMat);
  crossbar.position.set(0, 22, -34);
  root.add(crossbar);

  // 2. Weathered Transit Coach (Composite 6-part Abandoned Bus)
  const bus = new THREE.Group();
  bus.position.set(-11.5, groundHeight(-11.5, 2), 2);
  bus.rotation.set(0.03, 0.38, -0.05);
  root.add(bus);

  const busBodyMat = new THREE.MeshStandardMaterial({ color: '#9a7b4f', roughness: 0.78, metalness: 0.25 });
  const busHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 7.6), busBodyMat);
  busHull.position.y = 1.65;
  busHull.castShadow = true;
  const busRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 7.2), rustSteelMat);
  busRoof.position.y = 3.0;
  const busWindshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.0, 0.15),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25, metalness: 0.7 }),
  );
  busWindshield.position.set(0, 1.95, 3.82);
  bus.add(busHull, busRoof, busWindshield);

  const busWheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.35, 14);
  busWheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.92 });
  [-1.3, 1.3].forEach((wx) => {
    [-2.4, 2.4].forEach((wz) => {
      const w = new THREE.Mesh(busWheelGeo, tireMat);
      w.position.set(wx, 0.48, wz);
      bus.add(w);
    });
  });
  ctx.onAddColliderCylinder({ id: 'fh-bus-col', x: -11.5, z: 2, radius: 3.4, maxY: 3.5 });

  // 3. Signal Automaton "Ember" & Solar Shelter Camp
  const camp = new THREE.Group();
  const campY = groundHeight(13.5, 1);
  camp.position.set(13.5, campY, 1);
  root.add(camp);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.1, 3.2),
    new THREE.MeshStandardMaterial({ color: '#6b5e4b', roughness: 0.95 }),
  );
  canopy.position.set(2.2, 2.3, -1.2);
  canopy.rotation.z = -0.15;
  const emberPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.7, 10), rustSteelMat);
  emberPost.position.y = 0.85;
  const emberHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.38), strobeMat);
  emberHead.position.y = 1.85;
  const campLight = new THREE.PointLight('#fb923c', 2.2, 12, 1.6);
  campLight.position.set(0, 2.1, 0.4);
  camp.add(canopy, emberPost, emberHead, campLight);

  // 4. Bridge Dedication Plaque & Time Capsule
  const plaque = new THREE.Group();
  plaque.position.set(7, groundHeight(7, 12), 12);
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.7), concreteMat);
  pBase.position.y = 0.6;
  const pPlate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.1), rustSteelMat);
  pPlate.position.set(0, 1.25, 0.18);
  pPlate.rotation.x = -0.35;
  plaque.add(pBase, pPlate);
  root.add(plaque);

  // 5. Emergency Broadcast Array Tower
  const relayTower = new THREE.Group();
  relayTower.position.set(0, groundHeight(0, -13), -13);
  root.add(relayTower);

  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 2.4), concreteMat);
  towerBase.position.y = 0.45;
  const lattice = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.85, 8.5, 4), rustSteelMat);
  lattice.position.y = 5.1;
  lattice.castShadow = true;
  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), strobeMat);
  beaconOrb.position.y = 9.6;
  const towerLight = new THREE.PointLight('#fb923c', 1.6, 20, 1.5);
  towerLight.position.y = 9.8;
  const solarPanel = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.08, 1.4),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25, metalness: 0.8 }),
  );
  solarPanel.position.set(1.8, 2.2, 0.6);
  solarPanel.rotation.x = 0.55;
  relayTower.add(towerBase, lattice, beaconOrb, towerLight, solarPanel);
  ctx.onAddColliderCylinder({ id: 'fh-tower-col', x: 0, z: -13, radius: 1.6, maxY: 10 });

  // 6. Overgrown Wild Grass & Silver Birch Reclamation (InstancedMesh)
  const grassCount = quality === 'low' ? 90 : 190;
  const grassGeo = new THREE.ConeGeometry(0.18, 1.15, 4);
  const grassMat = new THREE.MeshStandardMaterial({ color: '#788446', roughness: 0.9 });
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  for (let i = 0; i < grassCount; i++) {
    const gx = (Math.random() - 0.5) * 56;
    const gz = (Math.random() - 0.5) * 56;
    if (Math.abs(gx) < 3.5 && gz > 14) continue;
    const gy = groundHeight(gx, gz);
    const s = 0.7 + Math.random() * 0.9;
    dummy.position.set(gx, gy + 0.45 * s, gz);
    dummy.rotation.set((Math.random() - 0.5) * 0.2, Math.random() * Math.PI, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHSL(0.2 + (i % 5) * 0.015, 0.32, 0.34 + (i % 4) * 0.05);
    grassInst.setColorAt(i, cTmp);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  root.add(grassInst);

  // Floating Golden Dust Embers
  const dustCount = quality === 'low' ? 120 : 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 58;
    dustPos[i * 3 + 1] = Math.random() * 12 + 0.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 58;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: '#fdba74', size: 0.14, transparent: true, opacity: 0.5 }),
  );
  root.add(dustPoints);

  const meshLookup: Record<string, THREE.Object3D> = {
    'fh-bus': bus,
    'fh-radio-keeper': camp,
    'fh-capsule': plaque,
    'fh-relay-tower': relayTower,
  };

  let beaconRestored = false;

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
    if (eventId === 'fh-beacon-restore') {
      beaconRestored = true;
    }
  }

  return {
    update(elapsed: number, delta: number) {
      dustPoints.rotation.y = elapsed * 0.025;
      if (beaconRestored) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        strobeMat.emissiveIntensity = 1.1 + pulse * 1.6;
        towerLight.intensity = 2.6 + pulse * 3.4;
        sun.intensity = THREE.MathUtils.damp(sun.intensity, 2.85, 1.2, delta);
      }
    },
    triggerEvent,
    dispose() {
      scene.remove(root);
      concreteTex.dispose();
      rustTex.dispose();
      disposeObjectHierarchy(root);
    },
  };
}
