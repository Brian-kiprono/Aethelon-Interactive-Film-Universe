import * as THREE from 'three';

export interface ExplorerRigHandle {
  group: THREE.Group;
  updateAnimation: (elapsed: number, horizontalSpeed: number, grounded: boolean, yaw: number) => void;
  dispose: () => void;
}

/**
 * Builds a composite 7-part Explorer figure grounded at bottom-center (y = 0).
 */
export function createExplorerRig(shadowTexture: THREE.Texture, accentHex: string): ExplorerRigHandle {
  const root = new THREE.Group();
  root.name = 'ExplorerAvatar';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.68,
    metalness: 0.18,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x2d3545,
    roughness: 0.78,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3b2,
    roughness: 0.28,
    metalness: 0.85,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.2,
  });
  materials.push(suitMat, coatMat, trimMat, visorMat);

  // Contact shadow disc
  const shadowGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  geometries.push(shadowGeo);
  materials.push(shadowMat);
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Legs (left & right articulated pivots)
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.52, 6, 10);
  const bootGeo = new THREE.BoxGeometry(0.18, 0.14, 0.3);
  geometries.push(legGeo, bootGeo);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.16, 0.78, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, suitMat);
  leftLegMesh.position.y = -0.34;
  leftLegMesh.castShadow = true;
  const leftBoot = new THREE.Mesh(bootGeo, trimMat);
  leftBoot.position.set(0, -0.68, -0.04);
  leftLegPivot.add(leftLegMesh, leftBoot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.16, 0.78, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, suitMat);
  rightLegMesh.position.y = -0.34;
  rightLegMesh.castShadow = true;
  const rightBoot = new THREE.Mesh(bootGeo, trimMat);
  rightBoot.position.set(0, -0.68, -0.04);
  rightLegPivot.add(rightLegMesh, rightBoot);

  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Torso + Long Coat Mantle
  const torsoGeo = new THREE.CylinderGeometry(0.24, 0.21, 0.66, 12);
  const mantleGeo = new THREE.CylinderGeometry(0.27, 0.34, 0.52, 12, 1, true);
  geometries.push(torsoGeo, mantleGeo);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  const mantle = new THREE.Mesh(mantleGeo, coatMat);
  mantle.position.y = 0.85;
  mantle.material.side = THREE.DoubleSide;
  bodyPivot.add(torso, mantle);

  // Backpack & Signal Beacon
  const packGeo = new THREE.BoxGeometry(0.32, 0.42, 0.18);
  const coreGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.24, 10);
  geometries.push(packGeo, coreGeo);
  const backpack = new THREE.Mesh(packGeo, trimMat);
  backpack.position.set(0, 1.16, 0.24);
  backpack.castShadow = true;
  const beaconCore = new THREE.Mesh(coreGeo, visorMat);
  beaconCore.position.set(0, 1.18, 0.34);
  bodyPivot.add(backpack, beaconCore);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.44, 6, 10);
  geometries.push(armGeo);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.31, 1.36, 0);
  const leftArm = new THREE.Mesh(armGeo, suitMat);
  leftArm.position.y = -0.24;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.31, 1.36, 0);
  const rightArm = new THREE.Mesh(armGeo, suitMat);
  rightArm.position.y = -0.24;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // Helmet & Visor
  const headGeo = new THREE.SphereGeometry(0.18, 16, 14);
  const visorGeo = new THREE.BoxGeometry(0.24, 0.08, 0.12);
  geometries.push(headGeo, visorGeo);
  const head = new THREE.Mesh(headGeo, trimMat);
  head.position.set(0, 1.64, 0);
  head.castShadow = true;
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.65, -0.14);
  bodyPivot.add(head, visor);

  let currentFacing = 0;

  return {
    group: root,
    updateAnimation(elapsed: number, horizontalSpeed: number, grounded: boolean, targetYaw: number) {
      // Smoothly orient explorer body toward targetYaw
      let diff = targetYaw - currentFacing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      currentFacing += diff * 0.16;
      bodyPivot.rotation.y = currentFacing;

      const stride = Math.min(horizontalSpeed / 6, 1);
      const cycle = elapsed * 9.5;
      const swing = Math.sin(cycle) * 0.58 * stride;

      leftLegPivot.rotation.x = grounded ? swing : 0.25;
      rightLegPivot.rotation.x = grounded ? -swing : -0.25;
      leftArmPivot.rotation.x = grounded ? -swing * 0.75 : -0.35;
      rightArmPivot.rotation.x = grounded ? swing * 0.75 : -0.35;

      // Subtle breathing / stride bob
      bodyPivot.position.y = grounded
        ? Math.abs(Math.sin(cycle)) * 0.045 * stride + Math.sin(elapsed * 2) * 0.012
        : 0;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
