import * as THREE from 'three';
import type { ColliderBox, ColliderCylinder } from '../../types/universe';

export interface PhysicsPlayerState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  grounded: boolean;
  yaw: number;
  pitch: number;
}

const _camProbe = new THREE.Vector3();

export class PhysicsWorld {
  private boxes: ColliderBox[] = [];
  private cylinders: ColliderCylinder[] = [];
  private groundSampler: (x: number, z: number) => number = () => 0;
  private boundsRadius = 42;
  private gravity = -24;
  private playerRadius = 0.65;
  private playerHeight = 1.9;

  public reset(): void {
    this.boxes = [];
    this.cylinders = [];
    this.groundSampler = () => 0;
    this.boundsRadius = 42;
  }

  public addBox(box: ColliderBox): void {
    this.boxes.push(box);
  }

  public addCylinder(cyl: ColliderCylinder): void {
    this.cylinders.push(cyl);
  }

  public setGroundSampler(sampler: (x: number, z: number) => number): void {
    this.groundSampler = sampler;
  }

  public setBoundsRadius(radius: number): void {
    this.boundsRadius = radius;
  }

  public sampleGround(x: number, z: number): number {
    return this.groundSampler(x, z);
  }

  public stepPlayer(
    state: PhysicsPlayerState,
    moveInputX: number,
    moveInputZ: number,
    jumpPressed: boolean,
    delta: number,
    speedMultiplier = 1,
  ): void {
    const dt = Math.min(delta, 0.05);
    const moveSpeed = 7.8 * speedMultiplier;

    // Derive horizontal forward & right vectors from camera/player yaw
    const sinY = Math.sin(state.yaw);
    const cosY = Math.cos(state.yaw);

    const wishX = -sinY * moveInputZ + cosY * moveInputX;
    const wishZ = -cosY * moveInputZ - sinY * moveInputX;

    const wishLen = Math.hypot(wishX, wishZ);
    const normX = wishLen > 0.001 ? wishX / wishLen : 0;
    const normZ = wishLen > 0.001 ? wishZ / wishLen : 0;
    const targetSpeed = Math.min(wishLen, 1) * moveSpeed;

    const accel = state.grounded ? 14 : 6;
    state.velocity.x = THREE.MathUtils.damp(state.velocity.x, normX * targetSpeed, accel, dt);
    state.velocity.z = THREE.MathUtils.damp(state.velocity.z, normZ * targetSpeed, accel, dt);

    if (jumpPressed && state.grounded) {
      state.velocity.y = 8.8;
      state.grounded = false;
    }

    state.velocity.y += this.gravity * dt;

    // Integrate tentative position
    state.position.x += state.velocity.x * dt;
    state.position.z += state.velocity.z * dt;
    state.position.y += state.velocity.y * dt;

    // Resolve horizontal collisions against cylinders
    for (let i = 0; i < this.cylinders.length; i++) {
      const c = this.cylinders[i];
      const minY = c.minY ?? -10;
      if (state.position.y >= c.maxY - 0.1 || state.position.y + this.playerHeight <= minY) {
        continue;
      }
      const dx = state.position.x - c.x;
      const dz = state.position.z - c.z;
      const distSq = dx * dx + dz * dz;
      const minDist = c.radius + this.playerRadius;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = minDist - dist;
        state.position.x += (dx / dist) * push;
        state.position.z += (dz / dist) * push;
      }
    }

    // Resolve horizontal collisions against AABB boxes
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      const minY = b.minY ?? -10;
      if (state.position.y >= b.maxY - 0.1 || state.position.y + this.playerHeight <= minY) {
        continue;
      }
      const closestX = THREE.MathUtils.clamp(state.position.x, b.minX, b.maxX);
      const closestZ = THREE.MathUtils.clamp(state.position.z, b.minZ, b.maxZ);
      const dx = state.position.x - closestX;
      const dz = state.position.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < this.playerRadius * this.playerRadius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = this.playerRadius - dist;
          state.position.x += (dx / dist) * push;
          state.position.z += (dz / dist) * push;
        } else {
          // Inside box fallback: push along shortest exit axis
          const penLeft = Math.abs(state.position.x - b.minX);
          const penRight = Math.abs(b.maxX - state.position.x);
          const penFront = Math.abs(state.position.z - b.minZ);
          const penBack = Math.abs(b.maxZ - state.position.z);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) state.position.x = b.minX - this.playerRadius;
          else if (minPen === penRight) state.position.x = b.maxX + this.playerRadius;
          else if (minPen === penFront) state.position.z = b.minZ - this.playerRadius;
          else state.position.z = b.maxZ + this.playerRadius;
        }
      }
    }

    // Clamp to navigable arena perimeter
    const radialDist = Math.hypot(state.position.x, state.position.z);
    if (radialDist > this.boundsRadius) {
      const scale = this.boundsRadius / radialDist;
      state.position.x *= scale;
      state.position.z *= scale;
      state.velocity.x *= 0.2;
      state.velocity.z *= 0.2;
    }

    // Ground & walkable surface clamping (prevent indefinite falling)
    let supportY = this.groundSampler(state.position.x, state.position.z);
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (
        state.position.x >= b.minX - this.playerRadius * 0.4 &&
        state.position.x <= b.maxX + this.playerRadius * 0.4 &&
        state.position.z >= b.minZ - this.playerRadius * 0.4 &&
        state.position.z <= b.maxZ + this.playerRadius * 0.4 &&
        state.position.y >= b.maxY - 0.35
      ) {
        supportY = Math.max(supportY, b.maxY);
      }
    }

    if (state.position.y <= supportY) {
      state.position.y = supportY;
      state.velocity.y = 0;
      state.grounded = true;
    } else if (state.position.y - supportY < 0.08 && state.velocity.y <= 0) {
      state.position.y = supportY;
      state.velocity.y = 0;
      state.grounded = true;
    } else {
      state.grounded = false;
    }

    // Hard safety floor recovery
    if (state.position.y < -15) {
      state.position.set(0, this.groundSampler(0, 0) + 1, 0);
      state.velocity.set(0, 0, 0);
      state.grounded = true;
    }
  }

  /**
   * Adjusts the desired camera position so it never clips beneath terrain or inside major colliders.
   */
  public resolveCameraPosition(target: THREE.Vector3, desiredCamPos: THREE.Vector3): THREE.Vector3 {
    _camProbe.copy(desiredCamPos);

    // Keep camera comfortably above terrain surface
    const terrainY = this.groundSampler(_camProbe.x, _camProbe.z);
    if (_camProbe.y < terrainY + 0.65) {
      _camProbe.y = terrainY + 0.65;
    }

    // Simple pullback if camera enters tall box colliders
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (
        _camProbe.x > b.minX &&
        _camProbe.x < b.maxX &&
        _camProbe.z > b.minZ &&
        _camProbe.z < b.maxZ &&
        _camProbe.y < b.maxY &&
        _camProbe.y > (b.minY ?? -10)
      ) {
        _camProbe.lerp(target, 0.45);
        _camProbe.y = Math.max(_camProbe.y, terrainY + 0.8);
      }
    }

    return _camProbe;
  }
}
