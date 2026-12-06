import * as THREE from 'three';
import { WORLD_MAP } from '../../data/worlds';
import { createInteractionMarker, disposeObjectHierarchy } from '../../scene/core/WorldBuilderUtils';
import {
  createBuildingFacadeTexture,
  createMetalPanelTextureSet,
  createSignageTexture,
  createWetAsphaltTextureSet,
} from '../../scene/materials/proceduralTextures';
import type { BuiltWorldScene, WorldSceneContext } from '../../types/universe';

function groundHeight(x: number, _z: number): number {
  // Raised sidewalks on |x| > 8.5, wet roadbed in center
  return Math.abs(x) > 8.5 ? 0.22 : 0;
}

export function buildCityNeverSleepsScene(ctx: WorldSceneContext): BuiltWorldScene {
  const { scene, renderer, quality, isSoftwareGl } = ctx;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const worldDef = WORLD_MAP['city-never-sleeps'];

  const root = new THREE.Group();
  root.name = 'WorldCityNeverSleeps';
  scene.add(root);

  scene.background = new THREE.Color('#070b12');
  scene.fog = new THREE.FogExp2('#080d16', 0.016);
  ctx.onSetGroundSampler(groundHeight);
  ctx.onSetBounds(32);

  // Neo-noir atmospheric lighting
  const hemi = new THREE.HemisphereLight('#3b6285', '#101318', 0.65);
  root.add(hemi);

  const moonKey = new THREE.DirectionalLight('#9ec5eb', 1.35);
  moonKey.position.set(16, 36, 22);
  if (!isSoftwareGl && quality !== 'low') {
    moonKey.castShadow = true;
    moonKey.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
    const d = 30;
    moonKey.shadow.camera.left = -d;
    moonKey.shadow.camera.right = d;
    moonKey.shadow.camera.top = d;
    moonKey.shadow.camera.bottom = -d;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
  }
  root.add(moonKey);

  // Wet Asphalt Roadbed
  const asphaltTex = createWetAsphaltTextureSet({ wetness: 0.85, repeat: 10, maxAnisotropy: maxAniso });
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex.map,
    normalMap: asphaltTex.normalMap,
    roughnessMap: asphaltTex.roughnessMap,
    roughness: 0.22,
    metalness: 0.35,
  });
  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 92), roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Concrete Sidewalks
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: '#1e2430',
    normalMap: asphaltTex.normalMap,
    roughness: 0.72,
    metalness: 0.1,
  });
  [-16, 16].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(15, 0.24, 92), sidewalkMat);
    sw.position.set(sx, 0.1, 0);
    sw.receiveShadow = true;
    root.add(sw);
  });

  // Procedural Skyscraper Facade Textures
  const facadeTeal = createBuildingFacadeTexture({
    wallHex: '#121722',
    warmHex: '#fbbf24',
    coolHex: '#2dd4bf',
    seed: 811,
    maxAnisotropy: maxAniso,
  });
  const facadeAmber = createBuildingFacadeTexture({
    wallHex: '#151821',
    warmHex: '#fb923c',
    coolHex: '#60a5fa',
    seed: 823,
    maxAnisotropy: maxAniso,
  });

  const towerMatA = new THREE.MeshStandardMaterial({
    map: facadeTeal.map,
    emissiveMap: facadeTeal.emissiveMap,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.85,
    roughness: 0.45,
    metalness: 0.4,
  });
  const towerMatB = new THREE.MeshStandardMaterial({
    map: facadeAmber.map,
    emissiveMap: facadeAmber.emissiveMap,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.75,
    roughness: 0.5,
    metalness: 0.35,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#11161f',
    roughness: 0.55,
    metalness: 0.65,
  });

  // Flanking Brutalist-Futuristic Skyscrapers
  const buildings = [
    { x: -19, z: -20, w: 10, d: 11, h: 38, mat: towerMatA },
    { x: -19.5, z: -4, w: 10, d: 12, h: 46, mat: towerMatB },
    { x: -19, z: 14, w: 10, d: 12, h: 34, mat: towerMatA },
    { x: 19, z: -18, w: 10, d: 12, h: 44, mat: towerMatB },
    { x: 19.5, z: 0, w: 10, d: 12, h: 36, mat: towerMatA },
    { x: 19, z: 16, w: 10, d: 11, h: 40, mat: towerMatB },
    { x: -7, z: -32, w: 12, d: 10, h: 52, mat: towerMatA },
    { x: 7, z: -32, w: 12, d: 10, h: 48, mat: towerMatB },
  ];

  buildings.forEach((b, idx) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.mat);
    tower.position.set(b.x, b.h / 2, b.z);
    tower.castShadow = true;
    tower.receiveShadow = true;

    const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.75, 2.2, b.d * 0.75), darkTrimMat);
    crown.position.set(b.x, b.h + 1.1, b.z);
    root.add(tower, crown);

    ctx.onAddColliderBox({
      id: `cn-bldg-${idx}`,
      minX: b.x - b.w / 2,
      maxX: b.x + b.w / 2,
      minZ: b.z - b.d / 2,
      maxZ: b.z + b.d / 2,
      maxY: b.h,
    });
  });

  // Architectural Signage Billboards
  const signTex1 = createSignageTexture({
    title: 'VERIDIAN ARCHIVE',
    subtitle: 'SECTOR 09 // SUB-BASIN RELAY',
    bgHex: '#0b141c',
    accentHex: '#2dd4bf',
    maxAnisotropy: maxAniso,
  });
  const signTex2 = createSignageTexture({
    title: 'KAIYO NOODLE BAR',
    subtitle: 'OPEN 24H // TRACKSIDE',
    bgHex: '#180f14',
    accentHex: '#f43f5e',
    maxAnisotropy: maxAniso,
  });

  const signMat1 = new THREE.MeshStandardMaterial({
    map: signTex1,
    emissiveMap: signTex1,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const signMat2 = new THREE.MeshStandardMaterial({
    map: signTex2,
    emissiveMap: signTex2,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  const billboard1 = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.6), signMat1);
  billboard1.position.set(-13.8, 9.5, -4);
  billboard1.rotation.y = Math.PI / 2;

  const billboard2 = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.8), signMat2);
  billboard2.position.set(13.8, 7.2, 4);
  billboard2.rotation.y = -Math.PI / 2;
  root.add(billboard1, billboard2);

  // Elevated Monorail Skybridge + Moving Transit Train
  const bridgeGirder = new THREE.Mesh(new THREE.BoxGeometry(36, 1.1, 2.4), darkTrimMat);
  bridgeGirder.position.set(0, 12.4, -8);
  root.add(bridgeGirder);

  const monorailTrain = new THREE.Group();
  monorailTrain.position.set(-28, 13.5, -8);
  const carMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.75 });
  const winGlow = new THREE.MeshStandardMaterial({
    color: '#99f6e4',
    emissive: '#2dd4bf',
    emissiveIntensity: 1.4,
  });
  for (let c = 0; c < 3; c++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.4, 1.5), carMat);
    car.position.x = c * 6.0;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 1.56), winGlow);
    strip.position.set(c * 6.0, 0.12, 0);
    monorailTrain.add(car, strip);
  }
  root.add(monorailTrain);

  // 1. Encrypted Transit Kiosk (West Sidewalk)
  const kiosk = new THREE.Group();
  kiosk.position.set(-12, 0.22, 4);
  const kioskBody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 1.4), darkTrimMat);
  kioskBody.position.y = 1.3;
  const kioskScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), signMat1);
  kioskScreen.position.set(0.82, 1.55, 0);
  kioskScreen.rotation.y = Math.PI / 2;
  const kioskLight = new THREE.PointLight('#2dd4bf', 2.4, 10, 1.6);
  kioskLight.position.set(1.4, 2.0, 0);
  kiosk.add(kioskBody, kioskScreen, kioskLight);
  root.add(kiosk);

  // 2. Informant Kael (Trench-Coated Courier Character)
  const kael = new THREE.Group();
  kael.position.set(11.5, 0.22, -1);
  const coatMat = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.85 });
  const kaelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.45, 12), coatMat);
  kaelBody.position.y = 0.78;
  const kaelHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), coatMat);
  kaelHead.position.y = 1.64;
  const datapad = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.04, 0.3),
    new THREE.MeshStandardMaterial({ color: '#2dd4bf', emissive: '#2dd4bf', emissiveIntensity: 1.5 }),
  );
  datapad.position.set(-0.28, 1.05, 0.26);
  const kaelLight = new THREE.PointLight('#f43f5e', 1.8, 9, 1.6);
  kaelLight.position.set(-0.8, 2.0, 0.5);
  kael.add(kaelBody, kaelHead, datapad, kaelLight);
  root.add(kael);

  // 3. Parked Interceptor Spinner (Composite Hover Cruiser)
  const hullTex = createMetalPanelTextureSet({
    baseHex: '#252c38',
    seamHex: '#10141b',
    roughness: 0.28,
    repeat: 2,
    seed: 855,
    maxAnisotropy: maxAniso,
  });
  const spinnerMat = new THREE.MeshPhysicalMaterial({
    map: hullTex.map,
    normalMap: hullTex.normalMap,
    roughnessMap: hullTex.roughnessMap,
    roughness: 0.28,
    metalness: 0.85,
    clearcoat: 0.75,
  });

  const parkedSpinner = new THREE.Group();
  parkedSpinner.position.set(-6.2, 0.42, -11);
  parkedSpinner.rotation.y = 0.32;
  const sBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 4.4), spinnerMat);
  sBody.position.y = 0.5;
  sBody.castShadow = true;
  const sCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.52, 2.1), darkTrimMat);
  sCanopy.position.set(0, 1.0, -0.2);
  const sHeadlight = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.12, 0.1),
    new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.8 }),
  );
  sHeadlight.position.set(0, 0.55, 2.22);
  parkedSpinner.add(sBody, sCanopy, sHeadlight);
  root.add(parkedSpinner);
  ctx.onAddColliderCylinder({ id: 'cn-spinner-col', x: -6.2, z: -11, radius: 2.3, maxY: 2 });

  // 4. Veridian Spire Relay Console
  const relay = new THREE.Group();
  relay.position.set(0, 0, -15);
  const relayBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 1.1, 12), darkTrimMat);
  relayBase.position.y = 0.55;
  const relayMast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 5.2, 10), spinnerMat);
  relayMast.position.y = 3.1;
  const relayCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), winGlow);
  relayCore.position.y = 6.0;
  const relayLight = new THREE.PointLight('#2dd4bf', 3.0, 16, 1.5);
  relayLight.position.set(0, 4.5, 1.2);
  relay.add(relayBase, relayMast, relayCore, relayLight);
  root.add(relay);
  ctx.onAddColliderCylinder({ id: 'cn-relay-col', x: 0, z: -15, radius: 1.8, maxY: 6.5 });

  // Aerial Flying Spinners in Sky Lanes
  const flyers: { group: THREE.Group; speed: number; dir: number; baseZ: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const flyer = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 2.8), spinnerMat);
    const fGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.15, 0.15),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? '#2dd4bf' : '#f43f5e',
        emissive: i % 2 === 0 ? '#2dd4bf' : '#f43f5e',
        emissiveIntensity: 2.0,
      }),
    );
    fGlow.position.z = -1.42;
    flyer.add(fBody, fGlow);
    const dir = i % 2 === 0 ? 1 : -1;
    flyer.position.set((i - 1.5) * 4, 17 + i * 3.5, -24 + i * 12);
    if (dir < 0) flyer.rotation.y = Math.PI;
    root.add(flyer);
    flyers.push({ group: flyer, speed: 9 + i * 2.2, dir, baseZ: flyer.position.z });
  }

  // Atmospheric Rain Streaks (InstancedMesh)
  const rainCount = quality === 'low' ? 220 : 520;
  const rainGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.1, 4);
  const rainMat = new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.35 });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  const rainPositions: { x: number; y: number; z: number; speed: number }[] = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rainCount; i++) {
    const rp = {
      x: (Math.random() - 0.5) * 44,
      y: Math.random() * 24 + 1,
      z: (Math.random() - 0.5) * 56,
      speed: 22 + Math.random() * 8,
    };
    rainPositions.push(rp);
    dummy.position.set(rp.x, rp.y, rp.z);
    dummy.rotation.z = 0.08;
    dummy.updateMatrix();
    rainMesh.setMatrixAt(i, dummy.matrix);
  }
  rainMesh.instanceMatrix.needsUpdate = true;
  root.add(rainMesh);

  const meshLookup: Record<string, THREE.Object3D> = {
    'cn-kiosk': kiosk,
    'cn-kael': kael,
    'cn-drone-car': parkedSpinner,
    'cn-relay': relay,
  };

  let overrideActive = false;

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
    if (eventId === 'cn-grid-override') {
      overrideActive = true;
    }
  }

  return {
    update(elapsed: number, delta: number, playerPos: THREE.Vector3) {
      // Animate monorail across skybridge
      monorailTrain.position.x += delta * 12;
      if (monorailTrain.position.x > 34) monorailTrain.position.x = -46;

      // Animate flying traffic
      const boost = overrideActive ? 1.85 : 1.0;
      for (let i = 0; i < flyers.length; i++) {
        const f = flyers[i];
        f.group.position.z += f.speed * boost * f.dir * delta;
        if (f.dir > 0 && f.group.position.z > 42) f.group.position.z = -46;
        if (f.dir < 0 && f.group.position.z < -46) f.group.position.z = 42;
      }

      // Animate rain drops
      for (let i = 0; i < rainCount; i++) {
        const rp = rainPositions[i];
        rp.y -= rp.speed * delta;
        if (rp.y < 0.2) rp.y = 24;
        dummy.position.set(rp.x, rp.y, rp.z);
        dummy.rotation.z = 0.08;
        dummy.updateMatrix();
        rainMesh.setMatrixAt(i, dummy.matrix);
      }
      rainMesh.instanceMatrix.needsUpdate = true;

      kael.lookAt(playerPos.x, kael.position.y, playerPos.z);
      relayCore.rotation.y = elapsed * (overrideActive ? 2.4 : 0.7);
      if (overrideActive) {
        signMat1.emissiveIntensity = 1.2 + Math.sin(elapsed * 6) * 0.35;
        relayLight.intensity = 4.2 + Math.sin(elapsed * 5) * 1.2;
      }
    },
    triggerEvent,
    dispose() {
      scene.remove(root);
      asphaltTex.dispose();
      facadeTeal.dispose();
      facadeAmber.dispose();
      hullTex.dispose();
      signTex1.dispose();
      signTex2.dispose();
      disposeObjectHierarchy(root);
    },
  };
}
