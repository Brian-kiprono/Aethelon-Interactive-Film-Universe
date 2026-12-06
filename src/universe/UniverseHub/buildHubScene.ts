import * as THREE from 'three';
import { WORLD_DEFINITIONS } from '../../data/worlds';
import { createInteractionMarker, disposeObjectHierarchy } from '../../scene/core/WorldBuilderUtils';
import { createMetalPanelTextureSet, createStoneTextureSet } from '../../scene/materials/proceduralTextures';
import type { BuiltWorldScene, WorldSceneContext } from '../../types/universe';

export function buildHubScene(ctx: WorldSceneContext): BuiltWorldScene {
  const { scene, renderer, quality, isSoftwareGl } = ctx;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const root = new THREE.Group();
  root.name = 'AstralArchiveHub';
  scene.add(root);

  scene.background = new THREE.Color('#07090f');
  scene.fog = new THREE.FogExp2('#07090f', 0.014);
  ctx.onSetBounds(28);
  ctx.onSetGroundSampler(() => 0);

  // Lighting: cool starlight hemisphere + warm golden archive key + rim
  const hemi = new THREE.HemisphereLight('#7ea6e0', '#16141a', 0.85);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight('#ffe4b5', 1.9);
  keyLight.position.set(18, 28, 16);
  if (!isSoftwareGl && quality !== 'low') {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 80;
    const d = 30;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#60a5fa', 0.9);
  rimLight.position.set(-22, 16, -18);
  root.add(rimLight);

  // Procedural PBR materials
  const obsidianTex = createStoneTextureSet({
    baseHex: '#131722',
    accentHex: '#1f2636',
    veinHex: '#2b3347',
    roughMin: 0.22,
    roughMax: 0.55,
    repeat: 8,
    seed: 101,
    maxAnisotropy: maxAniso,
    gridBlocks: true,
  });

  const brassTex = createMetalPanelTextureSet({
    baseHex: '#b89242',
    seamHex: '#694f1c',
    roughness: 0.28,
    repeat: 2,
    seed: 202,
    maxAnisotropy: maxAniso,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    map: obsidianTex.map,
    normalMap: obsidianTex.normalMap,
    roughnessMap: obsidianTex.roughnessMap,
    roughness: 0.36,
    metalness: 0.25,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    map: brassTex.map,
    normalMap: brassTex.normalMap,
    roughnessMap: brassTex.roughnessMap,
    color: 0xd4a853,
    roughness: 0.25,
    metalness: 0.88,
    anisotropy: 0.65,
  });

  const monolithMat = new THREE.MeshStandardMaterial({
    color: 0x1a202e,
    normalMap: obsidianTex.normalMap,
    roughness: 0.52,
    metalness: 0.35,
  });

  // Grand Circular Concourse Platform
  const mainFloorGeo = new THREE.CylinderGeometry(31, 33, 1.2, 64);
  const mainFloor = new THREE.Mesh(mainFloorGeo, floorMat);
  mainFloor.position.y = -0.6;
  mainFloor.receiveShadow = true;
  root.add(mainFloor);

  // Concentric brass floor inlays (offset >= 0.02 to prevent Z-fighting)
  [7.2, 13.5, 19.8].forEach((r) => {
    const ringGeo = new THREE.RingGeometry(r - 0.14, r + 0.14, 72);
    const ring = new THREE.Mesh(ringGeo, brassMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.022;
    ring.receiveShadow = true;
    root.add(ring);
  });

  // Central Celestial Astrolabe Structure
  const astrolabe = new THREE.Group();
  astrolabe.position.set(0, 0, 0);
  root.add(astrolabe);

  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 0.45, 32), monolithMat);
  dais1.position.y = 0.225;
  dais1.receiveShadow = true;
  dais1.castShadow = true;
  const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.4, 32), brassMat);
  dais2.position.y = 0.62;
  dais2.receiveShadow = true;
  astrolabe.add(dais1, dais2);

  // 4 Outer Archive Columns around the Astrolabe
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const cx = Math.cos(angle) * 4.2;
    const cz = Math.sin(angle) * 4.2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 6.4, 12), monolithMat);
    col.position.set(cx, 3.2, cz);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.35, 12), brassMat);
    cap.position.set(cx, 6.45, cz);
    astrolabe.add(col, cap);
  }

  ctx.onAddColliderCylinder({ id: 'hub-astrolabe', x: 0, z: 0, radius: 4.5, maxY: 7 });

  // Rotating Gyroscopic Astrolabe Rings + Floating Core Prism
  const gyroRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.09, 14, 64), brassMat);
  gyroRing1.position.y = 4.2;
  const gyroRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.075, 14, 64), brassMat);
  gyroRing2.position.y = 4.2;
  const gyroRing3 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.06, 14, 48), brassMat);
  gyroRing3.position.y = 4.2;

  const coreMat = new THREE.MeshStandardMaterial({
    color: '#ffe3a3',
    emissive: '#d4a853',
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.2,
  });
  const corePrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), coreMat);
  corePrism.position.y = 4.2;

  const coreLight = new THREE.PointLight('#f5cb75', 3.5, 18, 1.5);
  coreLight.position.set(0, 4.2, 0);
  astrolabe.add(gyroRing1, gyroRing2, gyroRing3, corePrism, coreLight);

  // Outer Perimeter Colonnade Pillars (10 monumental archive arches)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
    const px = Math.cos(a) * 25.5;
    const pz = Math.sin(a) * 25.5;
    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(px, 0, pz);
    pillarGroup.rotation.y = -a + Math.PI / 2;

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 1.8), monolithMat);
    base.position.y = 0.35;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.5, 1.1), monolithMat);
    shaft.position.y = 5.6;
    shaft.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 1.3), brassMat);
    band.position.y = 9.2;
    pillarGroup.add(base, shaft, band);
    root.add(pillarGroup);
    ctx.onAddColliderCylinder({ id: `hub-pillar-${i}`, x: px, z: pz, radius: 1.1, maxY: 11 });
  }

  // Portal Shader Materials
  const portalShaders: THREE.ShaderMaterial[] = [];

  // Five World Portals
  WORLD_DEFINITIONS.forEach((world) => {
    const portalGroup = new THREE.Group();
    portalGroup.position.set(world.portalPosition.x, 0, world.portalPosition.z);
    portalGroup.rotation.y = world.portalRotationY;
    root.add(portalGroup);

    // Stepped stone threshold
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 3.2), monolithMat);
    step.position.y = 0.16;
    step.receiveShadow = true;
    portalGroup.add(step);

    // Sculpted Left & Right Pylons + Brass Trim + Arch Lintel
    const pylonGeo = new THREE.BoxGeometry(0.75, 5.4, 0.95);
    const leftPylon = new THREE.Mesh(pylonGeo, monolithMat);
    leftPylon.position.set(-2.15, 2.85, 0);
    leftPylon.castShadow = true;
    const rightPylon = new THREE.Mesh(pylonGeo, monolithMat);
    rightPylon.position.set(2.15, 2.85, 0);
    rightPylon.castShadow = true;

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.72, 1.1), monolithMat);
    lintel.position.set(0, 5.75, 0);
    lintel.castShadow = true;

    const accentTrimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.accentHex),
      emissive: new THREE.Color(world.accentHex),
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.6,
    });

    const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.6, 0.12), accentTrimMat);
    leftStrip.position.set(-1.75, 2.85, 0.46);
    const rightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.6, 0.12), accentTrimMat);
    rightStrip.position.set(1.75, 2.85, 0.46);

    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 12, 32), brassMat);
    crest.position.set(0, 6.55, 0);

    // Volumetric Portal Veil Shader
    const veilShader = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(world.accentHex) },
        uColorB: { value: new THREE.Color(world.secondaryHex) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv - 0.5;
          float dist = length(p);
          float angle = atan(p.y, p.x);
          float ripple = sin(dist * 18.0 - uTime * 2.4 + sin(angle * 3.0 + uTime)) * 0.5 + 0.5;
          float edgeFade = smoothstep(0.54, 0.12, abs(p.x)) * smoothstep(0.52, 0.1, abs(p.y));
          vec3 col = mix(uColorA, uColorB, ripple * 0.65);
          float alpha = (0.38 + 0.42 * ripple) * edgeFade;
          gl_FragColor = vec4(col * (1.1 + ripple * 0.4), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    portalShaders.push(veilShader);

    const veil = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.9), veilShader);
    veil.position.set(0, 2.8, 0);

    const portalPointLight = new THREE.PointLight(world.accentHex, 2.2, 11, 1.6);
    portalPointLight.position.set(0, 2.6, 1.4);

    // Walkway strip leading from central astrolabe toward portal
    const pathLen = 10.2;
    const pathStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, pathLen),
      new THREE.MeshStandardMaterial({
        color: '#1b2230',
        roughness: 0.4,
        metalness: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    pathStrip.rotation.x = -Math.PI / 2;
    pathStrip.position.set(0, 0.025, 6.8);

    // Interactive console pedestal in front of portal
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.1, 16), monolithMat);
    pedestal.position.set(2.3, 0.55, 2.1);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentTrimMat);
    orb.position.set(2.3, 1.38, 2.1);

    const marker = createInteractionMarker(world.accentHex);
    marker.position.set(0, 0.1, 2.3);

    portalGroup.add(
      leftPylon,
      rightPylon,
      lintel,
      leftStrip,
      rightStrip,
      crest,
      veil,
      portalPointLight,
      pathStrip,
      pedestal,
      orb,
      marker,
    );

    // Register portal as clickable/approachable interactable
    const worldPos = new THREE.Vector3(0, 0, 2.3).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      world.portalRotationY,
    );
    worldPos.x += world.portalPosition.x;
    worldPos.z += world.portalPosition.z;

    ctx.onRegisterInteractable({
      spec: {
        id: `portal-${world.id}`,
        worldId: 'hub',
        kind: 'portal',
        title: world.title,
        subtitle: world.genre,
        position: { x: worldPos.x, y: 0, z: worldPos.z },
        radius: 3.8,
        dialogueLines: [world.synopsis],
        archiveNote: world.directorNote,
        targetWorldId: world.id,
      },
      mesh: portalGroup,
      beaconMesh: marker,
    });
  });

  // Starfield dome
  const starCount = quality === 'low' ? 350 : 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.85 + 0.15);
    const r = 78 + Math.random() * 18;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#dce8ff',
    size: 0.42,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
  });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  return {
    update(elapsed: number) {
      gyroRing1.rotation.x = elapsed * 0.22;
      gyroRing1.rotation.y = elapsed * 0.15;
      gyroRing2.rotation.y = -elapsed * 0.31;
      gyroRing2.rotation.z = elapsed * 0.18;
      gyroRing3.rotation.x = -elapsed * 0.42;
      corePrism.rotation.y = elapsed * 0.55;
      corePrism.position.y = 4.2 + Math.sin(elapsed * 1.4) * 0.18;

      for (let i = 0; i < portalShaders.length; i++) {
        portalShaders[i].uniforms.uTime.value = elapsed;
      }
      stars.rotation.y = elapsed * 0.008;
    },
    triggerEvent() {},
    dispose() {
      scene.remove(root);
      obsidianTex.dispose();
      brassTex.dispose();
      disposeObjectHierarchy(root);
    },
  };
}
