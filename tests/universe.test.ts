import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/data/assetManifest';
import { WORLD_DEFINITIONS, WORLD_MAP } from '../src/data/worlds';
import { PhysicsWorld } from '../src/scene/physics/PhysicsWorld';
import {
  createEmptyProgressMap,
  mergeProgressMaps,
} from '../src/services/repositories/UniverseRepository';
import * as THREE from 'three';

describe('Interactive Film Universe Data & Integrity', () => {
  it('defines five distinct original cinematic worlds with portals, chapters, and destinations', () => {
    expect(WORLD_DEFINITIONS).toHaveLength(5);
    const ids = new Set(WORLD_DEFINITIONS.map((w) => w.id));
    expect(ids.size).toBe(5);

    for (const world of WORLD_DEFINITIONS) {
      expect(WORLD_MAP[world.id]).toBeDefined();
      expect(world.entities.length).toBeGreaterThanOrEqual(4);
      expect(world.chapters.length).toBeGreaterThanOrEqual(3);
      expect(world.destinations.length).toBeGreaterThanOrEqual(4);
      expect(world.events.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('verifies every asset manifest entry guarantees zero external 404 dependencies', () => {
    expect(ASSET_MANIFEST.length).toBeGreaterThan(0);
    for (const entry of ASSET_MANIFEST) {
      expect(entry.guaranteedZeroExternal404).toBe(true);
    }
  });
});

describe('PhysicsWorld Deterministic Collision & Bounds', () => {
  it('clamps player inside world bounds and resolves cylinder obstacles', () => {
    const physics = new PhysicsWorld();
    physics.setBoundsRadius(25);
    physics.setGroundSampler(() => 0);
    physics.addCylinder({ id: 'pillar', x: 0, z: 0, radius: 2, maxY: 6 });

    const state = {
      position: new THREE.Vector3(0, 0, 1.0),
      velocity: new THREE.Vector3(0, 0, 0),
      grounded: true,
      yaw: 0,
      pitch: 0.2,
    };

    physics.stepPlayer(state, 0, 0, false, 0.016);
    expect(Math.hypot(state.position.x, state.position.z)).toBeGreaterThanOrEqual(2.6);

    // Move way outside boundary and confirm clamping
    state.position.set(100, 0, 0);
    physics.stepPlayer(state, 0, 0, false, 0.016);
    expect(Math.hypot(state.position.x, state.position.z)).toBeLessThanOrEqual(25.001);
  });

  it('prevents infinite falling below terrain surface', () => {
    const physics = new PhysicsWorld();
    physics.setGroundSampler(() => 2.5);
    const state = {
      position: new THREE.Vector3(0, -25, 0),
      velocity: new THREE.Vector3(0, -10, 0),
      grounded: false,
      yaw: 0,
      pitch: 0.2,
    };
    physics.stepPlayer(state, 0, 0, false, 0.016);
    expect(state.position.y).toBeGreaterThanOrEqual(2.5);
    expect(state.grounded).toBe(true);
  });
});

describe('Progress Synchronization Merge Strategy', () => {
  it('merges local and remote discoveries without dropping newer discoveries', () => {
    const local = createEmptyProgressMap();
    const remote = createEmptyProgressMap();

    local['last-frontier'].visited = true;
    local['last-frontier'].discoveredIds = ['lf-terminal'];
    local['last-frontier'].updatedAt = 200;

    remote['last-frontier'].visited = true;
    remote['last-frontier'].discoveredIds = ['lf-drone'];
    remote['last-frontier'].completedChapterIds = ['lf-ch2'];
    remote['last-frontier'].updatedAt = 500;

    const merged = mergeProgressMaps(local, remote);
    expect(merged['last-frontier'].discoveredIds).toEqual(
      expect.arrayContaining(['lf-terminal', 'lf-drone']),
    );
    expect(merged['last-frontier'].completedChapterIds).toContain('lf-ch2');
    expect(merged['last-frontier'].updatedAt).toBe(500);
  });
});
