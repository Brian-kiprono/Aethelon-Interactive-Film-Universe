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
  const dunes = Math.sin(x * 0.08) * Math.cos(z * 0.09) * 0.55 + Math.sin(x * 0.21 + z * 0.16) * 0.18;
  // Keep central landing & outpost pad relatively level
  const flatMask = THREE.MathUtils.smoothstep(r, 7, 26);
  // Rise into basalt canyon cliffs around perimeter
  const rim = THREE.MathUtils.smoothstep(r, 34, 62) * 14;
  return dunes * flatMask + rim;
}

export function buildLastFrontierScene(ctx: WorldSceneContext): BuiltWorldScene {
  const { scene, renderer, quality, isSoftwareGl } = ctx;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const worldDef = WORLD_MAP['last-frontier'];

  const root = new THREE.Group();
  root.name = 'WorldLastFrontier';
  scene.add(root);

  scene.background = new THREE.Color('#0b1322');
  scene.fog = new THREE.FogExp2('#0e192b', 0.012);
  ctx.onSetGroundSampler(groundHeight);
  ctx.onSetBounds(36);

  // Lighting: cool starlight hemisphere + low amber exoplanet sun + cyan monolith rim
  const hemi = new THREE.HemisphereLight('#5c85b8', '#291f1a', 0.78);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#ffbe78', 2.1);
  sun.position.set(28, 22, -26);
  if (!isSoftwareGl && quality !== 'low') {
    sun.castShadow = true;
    sun.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
    const d = 34;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  root.add(sun);

  const backRim = new THREE.DirectionalLight('#38bdf8', 0.75);
  backRim.position.set(-24, 14, 24);
  root.add(backRim);

  // Procedural PBR Textures
  const basaltTex = createStoneTextureSet({
    baseHex: '#252932',
    accentHex: '#383d48',
    veinHex: '#171920',
    roughMin: 0.7,
    roughMax: 0.96,
    repeat: 14,
    seed: 511,
    maxAnisotropy: maxAniso,
  });

  const hullTex = createMetalPanelTextureSet({
    baseHex: '#cfd6e0',
    seamHex: '#6f7b8e',
    roughness: 0.34,
    repeat: 2,
    seed: 604,
    maxAnisotropy: maxAniso,
  });

  // Terrain Mesh
  const terrain = buildTerrainMesh({
    size: 130,
    segments: quality === 'low' ? 64 : 96,
    heightFn: groundHeight,
    textureSet: basaltTex,
    roughness: 0.88,
    metalness: 0.08,
    colorFn: (_x, y) => {
      const c = new THREE.Color('#8e95a3');
      if (y > 2.2) c.lerp(new THREE.Color('#5a504b'), 0.45);
      return c;
    },
  });
  root.add(terrain);

  // Distant Ringed Gas Giant in Sky
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-34, 42, -88);
  const planetBody = new THREE.Mesh(
    new THREE.SphereGeometry(16, 36, 24),
    new THREE.MeshStandardMaterial({
      color: '#4c7199',
      roughness: 0.82,
      metalness: 0.05,
      emissive: '#122238',
      emissiveIntensity: 0.45,
    }),
  );
  const planetRing = new THREE.Mesh(
    new THREE.RingGeometry(21, 31, 64),
    new THREE.MeshBasicMaterial({
      color: '#93c5fd',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
    }),
  );
  planetRing.rotation.set(Math.PI * 0.42, 0.2, 0.25);
  planetGroup.add(planetBody, planetRing);
  root.add(planetGroup);

  // Sky Stars
  const starCount = quality === 'low' ? 300 : 750;
  const starCoords = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(Math.random() * 0.8 + 0.2);
    const r = 95;
    starCoords[i * 3] = r * Math.sin(p) * Math.cos(t);
    starCoords[i * 3 + 1] = r * Math.cos(p);
    starCoords[i * 3 + 2] = r * Math.sin(p) * Math.sin(t);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starCoords, 3));
  root.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.35 })));

  // Materials for structures
  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTex.map,
    normalMap: hullTex.normalMap,
    roughnessMap: hullTex.roughnessMap,
    roughness: 0.38,
    metalness: 0.65,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#202631',
    roughness: 0.42,
    metalness: 0.82,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffedd5',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 1.6,
    roughness: 0.18,
  });

  // 1. Aethelgard Geodesic Survey Outpost (6-part composite structure)
  const outpost = new THREE.Group();
  const outpostY = groundHeight(-16, -2);
  outpost.position.set(-16, outpostY, -2);
  root.add(outpost);

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.4, 0.5, 16), darkMetalMat);
  pad.position.y = 0.25;
  pad.receiveShadow = true;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hullMat,
  );
  dome.position.y = 0.4;
  dome.castShadow = true;
  const domeCage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.48, 1),
    new THREE.MeshStandardMaterial({ color: '#334155', wireframe: true, roughness: 0.4, metalness: 0.8 }),
  );
  domeCage.position.y = 0.4;
  const airlock = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.6), hullMat);
  airlock.position.set(3.9, 1.35, 1.8);
  airlock.rotation.y = 0.45;
  airlock.castShadow = true;
  const airlockDoorGlow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.12), warmGlowMat);
  airlockDoorGlow.position.set(4.5, 1.35, 2.9);
  airlockDoorGlow.rotation.y = 0.45;

  const dishMast = new THREE.Group();
  dishMast.position.set(-1.5, 4.7, -1.2);
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.8, 10), darkMetalMat);
  const dishBowl = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.35),
    hullMat,
  );
  dishBowl.position.y = 1.0;
  dishBowl.rotation.x = Math.PI * 0.72;
  dishMast.add(mastPole, dishBowl);

  // Twin Solar Wing Arrays
  const solarPanelMat = new THREE.MeshStandardMaterial({
    color: '#172554',
    roughness: 0.18,
    metalness: 0.75,
  });
  const solarWing = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 1.9), solarPanelMat);
  solarWing.position.set(-5.8, 2.2, 1.6);
  solarWing.rotation.set(0.35, 0.2, -0.1);
  solarWing.castShadow = true;

  const outpostLight = new THREE.PointLight('#fbbf24', 2.4, 14, 1.6);
  outpostLight.position.set(4.8, 2.4, 3.2);
  outpost.add(pad, dome, domeCage, airlock, airlockDoorGlow, dishMast, solarWing, outpostLight);
  ctx.onAddColliderCylinder({ id: 'lf-outpost-dome', x: -16, z: -2, radius: 5.5, maxY: 6 });

  // 2. Ancient Resonance Monoliths & Central Pylon
  const monolithMat = new THREE.MeshStandardMaterial({
    color: '#111622',
    normalMap: basaltTex.normalMap,
    roughness: 0.32,
    metalness: 0.72,
  });

  const pylonGroup = new THREE.Group();
  const pylonBaseY = groundHeight(0, -14);
  pylonGroup.position.set(0, pylonBaseY, -14);
  root.add(pylonGroup);

  const pylonPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.9, 0.7, 8), darkMetalMat);
  pylonPlinth.position.y = 0.35;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.35, 11.5, 6), monolithMat);
  obelisk.position.y = 6.1;
  obelisk.castShadow = true;
  const ringHalo = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.1, 12, 48), cyanGlowMat);
  ringHalo.position.y = 5.4;
  const pylonLight = new THREE.PointLight('#38bdf8', 3.2, 22, 1.5);
  pylonLight.position.set(0, 5.4, 1.5);
  pylonGroup.add(pylonPlinth, obelisk, ringHalo, pylonLight);
  ctx.onAddColliderCylinder({ id: 'lf-pylon-col', x: 0, z: -14, radius: 2.8, maxY: 12 });

  // Flanking Precursor Monoliths
  [
    { x: -9.5, z: -18, h: 14, rot: 0.12 },
    { x: 9.5, z: -18, h: 15, rot: -0.14 },
    { x: -16, z: -23, h: 18, rot: 0.08 },
    { x: 16, z: -23, h: 17, rot: -0.09 },
  ].forEach((m, idx) => {
    const my = groundHeight(m.x, m.z);
    const spire = new THREE.Mesh(new THREE.BoxGeometry(2.4, m.h, 1.8), monolithMat);
    spire.position.set(m.x, my + m.h * 0.45, m.z);
    spire.rotation.z = m.rot;
    spire.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, m.h * 0.7, 1.9), cyanGlowMat);
    strip.position.set(m.x, my + m.h * 0.45, m.z);
    strip.rotation.z = m.rot;
    root.add(spire, strip);
    ctx.onAddColliderCylinder({ id: `lf-spire-${idx}`, x: m.x, z: m.z, radius: 1.6, maxY: 18 });
  });

  // 3. Stranded Expedition Rover MK-III (composite 8-part vehicle)
  const rover = new THREE.Group();
  const roverY = groundHeight(17, 2);
  rover.position.set(17, roverY, 2);
  rover.rotation.set(0.08, -0.7, -0.12);
  root.add(rover);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 3.6), hullMat);
  chassis.position.y = 0.85;
  chassis.castShadow = true;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 1.4), darkMetalMat);
  cab.position.set(0, 1.45, 0.7);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 8), darkMetalMat);
  mast.position.set(0.5, 2.1, 0.8);
  const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.25), warmGlowMat);
  camHead.position.set(0.5, 2.75, 0.8);
  rover.add(chassis, cab, mast, camHead);

  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  [-1.2, 1.2].forEach((wx) => {
    [-1.25, 0, 1.25].forEach((wz) => {
      const wheel = new THREE.Mesh(wheelGeo, darkMetalMat);
      wheel.position.set(wx, 0.44, wz);
      wheel.castShadow = true;
      rover.add(wheel);
    });
  });
  ctx.onAddColliderCylinder({ id: 'lf-rover-col', x: 17, z: 2, radius: 2.2, maxY: 3 });

  // 4. Unit Vesper-7 (Autonomous Hover Drone Character)
  const drone = new THREE.Group();
  const droneY = groundHeight(7, 10);
  drone.position.set(7, droneY + 1.5, 10);
  root.add(drone);

  const droneBody = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 14), hullMat);
  const droneEye = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), cyanGlowMat);
  droneEye.rotation.x = Math.PI / 2;
  droneEye.position.set(0, 0.05, 0.44);
  const turbineL = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20), darkMetalMat);
  turbineL.rotation.x = Math.PI / 2;
  turbineL.position.set(-0.68, 0.1, 0);
  const turbineR = turbineL.clone();
  turbineR.position.set(0.68, 0.1, 0);
  drone.add(droneBody, droneEye, turbineL, turbineR);

  // 5. Instanced Basalt Rock Formations
  const rockCount = quality === 'low' ? 32 : 64;
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#343a46',
    normalMap: basaltTex.normalMap,
    roughness: 0.9,
    metalness: 0.06,
  });
  const rockInstances = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.25;
    const dist = 20 + (i % 7) * 4.5;
    const rx = Math.cos(angle) * dist;
    const rz = Math.sin(angle) * dist;
    const ry = groundHeight(rx, rz);
    const sx = 0.8 + (i % 5) * 0.45;
    const sy = 1.0 + (i % 4) * 0.8;
    dummy.position.set(rx, ry + sy * 0.35, rz);
    dummy.rotation.set((i % 3) * 0.2, angle, (i % 2) * 0.15);
    dummy.scale.set(sx, sy, sx * 0.9);
    dummy.updateMatrix();
    rockInstances.setMatrixAt(i, dummy.matrix);
    colorTmp.setHSL(0.6, 0.08, 0.25 + (i % 4) * 0.06);
    rockInstances.setColorAt(i, colorTmp);
  }
  rockInstances.instanceMatrix.needsUpdate = true;
  if (rockInstances.instanceColor) rockInstances.instanceColor.needsUpdate = true;
  rockInstances.computeBoundingSphere();
  root.add(rockInstances);

  // 6. Orbital Cruiser for Resonance Flyby Event
  const cruiser = new THREE.Group();
  cruiser.position.set(-110, 34, -42);
  const cruiserHull = new THREE.Mesh(new THREE.ConeGeometry(1.8, 12, 6), hullMat);
  cruiserHull.rotation.z = -Math.PI / 2;
  const cruiserWing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 11), darkMetalMat);
  const cruiserEngine = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), cyanGlowMat);
  cruiserEngine.position.set(-5.8, 0, 0);
  cruiser.add(cruiserHull, cruiserWing, cruiserEngine);
  cruiser.visible = false;
  root.add(cruiser);

  // Suspended Atmospheric Dust Motes
  const moteCount = quality === 'low' ? 120 : 280;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 60;
    motePos[i * 3 + 1] = Math.random() * 14 + 0.5;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: '#93c5fd', size: 0.14, transparent: true, opacity: 0.55 }),
  );
  root.add(motes);

  // Register Interactables
  const meshLookup: Record<string, THREE.Object3D> = {
    'lf-terminal': airlock,
    'lf-drone': drone,
    'lf-rover': rover,
    'lf-pylon': pylonGroup,
  };

  let eventActiveTime = -1;

  worldDef.entities.forEach((spec) => {
    const marker = createInteractionMarker(worldDef.accentHex);
    const gy = groundHeight(spec.position.x, spec.position.z);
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
    if (eventId === 'lf-resonance-pulse') {
      eventActiveTime = 0;
      cruiser.visible = true;
      cruiser.position.set(-95, 32, -38);
    }
  }

  return {
    update(elapsed: number, delta: number, playerPos: THREE.Vector3) {
      dishMast.rotation.y = Math.sin(elapsed * 0.35) * 0.6;
      ringHalo.rotation.y = elapsed * 0.65;
      ringHalo.rotation.x = Math.sin(elapsed * 0.4) * 0.25;

      // Vesper-7 hovers and faces player softly
      drone.position.y = droneY + 1.5 + Math.sin(elapsed * 2.2) * 0.18;
      drone.lookAt(playerPos.x, drone.position.y, playerPos.z);

      motes.rotation.y = elapsed * 0.02;

      if (eventActiveTime >= 0) {
        eventActiveTime += delta;
        pylonLight.intensity = 3.2 + Math.sin(eventActiveTime * 6) * 2.5;
        cyanGlowMat.emissiveIntensity = 1.6 + Math.sin(eventActiveTime * 5) * 0.8;
        cruiser.position.x += delta * 26;
        cruiser.position.z += delta * 3.5;
        if (cruiser.position.x > 110) {
          cruiser.visible = false;
          eventActiveTime = -1;
          pylonLight.intensity = 3.2;
          cyanGlowMat.emissiveIntensity = 1.6;
        }
      }
    },
    triggerEvent,
    dispose() {
      scene.remove(root);
      basaltTex.dispose();
      hullTex.dispose();
      disposeObjectHierarchy(root);
    },
  };
}
