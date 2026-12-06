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
  // Shallow stream channel passing through x ~ -10.. -6
  const streamDist = Math.abs(x + 8.5 - Math.sin(z * 0.1) * 2.2);
  const streamDip = (1 - THREE.MathUtils.smoothstep(streamDist, 0.5, 4.5)) * -0.75;
  // Raised northern citadel courtyard & western waterfall cliff
  const courtyard = THREE.MathUtils.smoothstep(-z, 4, 16) * 0.9;
  const westernCliff = THREE.MathUtils.smoothstep(-x, 20, 34) * 14;
  const rim = THREE.MathUtils.smoothstep(r, 34, 62) * 12;
  const rolling = Math.sin(x * 0.09) * Math.cos(z * 0.08) * 0.5;
  const flatSpawn = THREE.MathUtils.smoothstep(Math.hypot(x, z - 22), 3, 10);
  return (rolling + streamDip) * flatSpawn + courtyard + westernCliff + rim;
}

export function buildForgottenKingdomScene(ctx: WorldSceneContext): BuiltWorldScene {
  const { scene, renderer, quality, isSoftwareGl } = ctx;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const worldDef = WORLD_MAP['forgotten-kingdom'];

  const root = new THREE.Group();
  root.name = 'WorldForgottenKingdom';
  scene.add(root);

  const fogColor = new THREE.Color('#19252b');
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2('#19252b', 0.015);
  ctx.onSetGroundSampler(groundHeight);
  ctx.onSetBounds(35);

  // Lighting: cool highland mist + directional valley sun
  const hemi = new THREE.HemisphereLight('#8fb8c9', '#253322', 0.9);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fde6b8', 2.0);
  sun.position.set(26, 30, 18);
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

  const stoneTex = createStoneTextureSet({
    baseHex: '#596068',
    accentHex: '#434b42',
    veinHex: '#2f3439',
    roughMin: 0.72,
    roughMax: 0.96,
    repeat: 4,
    seed: 702,
    maxAnisotropy: maxAniso,
    gridBlocks: true,
  });

  const mossGroundTex = createStoneTextureSet({
    baseHex: '#2f4530',
    accentHex: '#42593a',
    veinHex: '#243025',
    roughMin: 0.85,
    roughMax: 0.98,
    repeat: 16,
    seed: 719,
    maxAnisotropy: maxAniso,
  });

  const brassTex = createMetalPanelTextureSet({
    baseHex: '#c49b46',
    seamHex: '#6c511d',
    roughness: 0.25,
    repeat: 1,
    seed: 733,
    maxAnisotropy: maxAniso,
  });

  // Valley Terrain
  const terrain = buildTerrainMesh({
    size: 130,
    segments: quality === 'low' ? 64 : 96,
    heightFn: groundHeight,
    textureSet: mossGroundTex,
    roughness: 0.92,
    metalness: 0.02,
    colorFn: (x, y) => {
      const col = new THREE.Color('#97ad88');
      if (y > 4.5 || Math.abs(x + 8.5) < 3) col.lerp(new THREE.Color('#6b727a'), 0.65);
      return col;
    },
  });
  root.add(terrain);

  // Shallow Valley Stream Water Ribbon
  const streamMat = new THREE.MeshPhysicalMaterial({
    color: '#1e5b68',
    roughness: 0.12,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.45,
    transparent: true,
    opacity: 0.84,
    ior: 1.33,
  });
  const streamMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 90), streamMat);
  streamMesh.rotation.x = -Math.PI / 2;
  streamMesh.position.set(-8.5, -0.35, 0);
  root.add(streamMesh);

  // Stone Materials
  const ashlarMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    normalMap: stoneTex.normalMap,
    roughnessMap: stoneTex.roughnessMap,
    roughness: 0.85,
    metalness: 0.05,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: '#2c3645',
    roughness: 0.68,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    map: brassTex.map,
    roughness: 0.24,
    metalness: 0.88,
    color: '#e0b35c',
  });

  // 1. Stone Causeway Bridge over Stream
  const bridge = new THREE.Group();
  bridge.position.set(-8.5, 0.2, 8);
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.55, 3.8), ashlarMat);
  bridgeDeck.position.y = 0.55;
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  const parapetN = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.75, 0.4), ashlarMat);
  parapetN.position.set(0, 1.15, -1.7);
  const parapetS = parapetN.clone();
  parapetS.position.z = 1.7;
  bridge.add(bridgeDeck, parapetN, parapetS);
  root.add(bridge);

  // 2. Ruined Citadel & Twin Watchtowers (Northern Courtyard)
  const citadel = new THREE.Group();
  const citY = groundHeight(0, -18);
  citadel.position.set(0, citY, -18);
  root.add(citadel);

  // Curtain Wall & Arched Gatehouse
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(7.5, 6.2, 1.8), ashlarMat);
  wallL.position.set(-6.5, 3.1, 0);
  wallL.castShadow = true;
  const wallR = wallL.clone();
  wallR.position.x = 6.5;
  const gateLint = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.2, 2.0), ashlarMat);
  gateLint.position.set(0, 5.4, 0);
  gateLint.castShadow = true;

  // Twin Watchtowers with Conical Slate Roofs
  [-9.5, 9.5].forEach((tx, idx) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 11.5, 16), ashlarMat);
    tower.position.set(tx, 5.75, 0.5);
    tower.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 4.2, 16), slateMat);
    roof.position.set(tx, 13.4, 0.5);
    roof.castShadow = true;
    citadel.add(tower, roof);
    ctx.onAddColliderCylinder({ id: `fk-tower-${idx}`, x: tx, z: -17.5, radius: 2.7, maxY: 16 });
  });

  // Citadel Brazier Lights
  const brazierMat = new THREE.MeshStandardMaterial({
    color: '#ffedd5',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const brazierL = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), brazierMat);
  brazierL.position.set(-3.2, 2.6, 2.2);
  const brazierR = brazierL.clone();
  brazierR.position.x = 3.2;
  const brazierLight = new THREE.PointLight('#fb923c', 3.0, 18, 1.5);
  brazierLight.position.set(0, 3.2, 3.0);

  citadel.add(wallL, wallR, gateLint, brazierL, brazierR, brazierLight);
  ctx.onAddColliderBox({ id: 'fk-wall-l', minX: -10.5, maxX: -2.8, minZ: -19, maxZ: -17, maxY: 7 });
  ctx.onAddColliderBox({ id: 'fk-wall-r', minX: 2.8, maxX: 10.5, minZ: -19, maxZ: -17, maxY: 7 });

  // 3. Cascading Highland Waterfall (Western Cliff)
  const waterfallShader = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float flow = fract(vUv.y * 4.0 + uTime * 1.15);
        float streaks = sin(vUv.x * 28.0) * 0.5 + 0.5;
        float foam = smoothstep(0.55, 0.95, flow * 0.6 + streaks * 0.45);
        vec3 waterCol = mix(vec3(0.18, 0.52, 0.62), vec3(0.84, 0.96, 1.0), foam);
        float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        gl_FragColor = vec4(waterCol, (0.68 + foam * 0.25) * edge);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const waterfallMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 16), waterfallShader);
  waterfallMesh.position.set(-22, 6.2, -10);
  waterfallMesh.rotation.y = Math.PI * 0.36;
  root.add(waterfallMesh);

  // 4. Instanced Conifer Forest (90 composite pine trees via 2 InstancedMeshes)
  const treeCount = quality === 'low' ? 45 : 90;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 2.4, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#453224', roughness: 0.92 });
  const crownGeo = new THREE.ConeGeometry(1.6, 5.2, 9);
  const crownMat = new THREE.MeshStandardMaterial({ color: '#274931', roughness: 0.88 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + (i % 5) * 0.18;
    const rad = 19 + (i % 9) * 2.2;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    // Keep southern spawn path clear
    if (Math.abs(tx) < 6 && tz > 12) continue;
    const ty = groundHeight(tx, tz);
    const scale = 0.85 + (i % 4) * 0.18;

    dummy.position.set(tx, ty + 1.1 * scale, tz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 4.0 * scale, tz);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    cTmp.setHSL(0.36, 0.32, 0.2 + (i % 5) * 0.03);
    crowns.setColorAt(i, cTmp);
  }
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  root.add(trunks, crowns);

  // 5. Archivist Seraphina (Astral Keeper Character)
  const seraphina = new THREE.Group();
  const seraY = groundHeight(2.5, -3);
  seraphina.position.set(2.5, seraY, -3);
  root.add(seraphina);

  const spiritMat = new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#d4a853',
    emissiveIntensity: 1.1,
    roughness: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.65, 16), spiritMat);
  robe.position.y = 0.88;
  const seraHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), spiritMat);
  seraHead.position.y = 1.88;
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.2, 8), goldMat);
  staff.position.set(0.42, 1.1, 0.15);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), brazierMat);
  lantern.position.set(0.42, 2.25, 0.15);
  seraphina.add(robe, seraHead, staff, lantern);

  // 6. Sunstone Orrery Mechanism (Eastern Ridge)
  const orrery = new THREE.Group();
  const orreryY = groundHeight(16, 1);
  orrery.position.set(16, orreryY, 1);
  root.add(orrery);

  const orreryBase = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 0.6, 16), ashlarMat);
  orreryBase.position.y = 0.3;
  const orreryRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.07, 10, 40), goldMat);
  orreryRing1.position.y = 2.1;
  const orreryRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 10, 36), goldMat);
  orreryRing2.position.y = 2.1;
  const sunstone = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), brazierMat);
  sunstone.position.y = 2.1;
  orrery.add(orreryBase, orreryRing1, orreryRing2, sunstone);
  ctx.onAddColliderCylinder({ id: 'fk-orrery-col', x: 16, z: 1, radius: 1.9, maxY: 3.5 });

  // Boundary Stele & Reliquary Plinth
  const stele = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 0.55), ashlarMat);
  stele.position.set(-7, groundHeight(-7, 11) + 1.4, 11);
  stele.castShadow = true;
  root.add(stele);

  const reliquary = new THREE.Group();
  reliquary.position.set(-12, groundHeight(-12, -7), -7);
  const altar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), ashlarMat);
  altar.position.y = 0.45;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 0.22), goldMat);
  blade.position.y = 1.45;
  reliquary.add(altar, blade);
  root.add(reliquary);

  const meshLookup: Record<string, THREE.Object3D> = {
    'fk-rune-stone': stele,
    'fk-seraphina': seraphina,
    'fk-sword': reliquary,
    'fk-orrery': orrery,
  };

  let solsticeActivated = false;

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
    if (eventId === 'fk-solstice-dawn') {
      solsticeActivated = true;
    }
  }

  return {
    update(elapsed: number, delta: number, playerPos: THREE.Vector3) {
      waterfallShader.uniforms.uTime.value = elapsed;

      const spinRate = solsticeActivated ? 1.8 : 0.35;
      orreryRing1.rotation.y += delta * spinRate;
      orreryRing1.rotation.x = Math.sin(elapsed * 0.5) * 0.4;
      orreryRing2.rotation.z -= delta * spinRate * 1.4;
      sunstone.rotation.y = elapsed * 0.8;

      seraphina.position.y = seraY + Math.sin(elapsed * 1.8) * 0.14;
      seraphina.lookAt(playerPos.x, seraphina.position.y, playerPos.z);

      if (solsticeActivated) {
        sun.color.lerp(new THREE.Color('#ffbe5c'), delta * 0.9);
        sun.intensity = THREE.MathUtils.damp(sun.intensity, 2.9, 1.5, delta);
        fogColor.lerp(new THREE.Color('#2c241d'), delta * 0.7);
        brazierLight.intensity = 4.6 + Math.sin(elapsed * 5) * 0.4;
      }
    },
    triggerEvent,
    dispose() {
      scene.remove(root);
      stoneTex.dispose();
      mossGroundTex.dispose();
      brassTex.dispose();
      disposeObjectHierarchy(root);
    },
  };
}
