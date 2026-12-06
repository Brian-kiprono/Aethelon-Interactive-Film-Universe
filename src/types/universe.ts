import type * as THREE from 'three';

export type WorldId =
  | 'last-frontier'
  | 'forgotten-kingdom'
  | 'city-never-sleeps'
  | 'silent-ocean'
  | 'final-hour';

export type SceneId = 'hub' | WorldId;

export type QualityTier = 'low' | 'balanced' | 'high';

export type InteractiveKind = 'artifact' | 'terminal' | 'character' | 'mechanism' | 'portal';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface InteractiveEntitySpec {
  id: string;
  worldId: SceneId;
  kind: InteractiveKind;
  title: string;
  subtitle: string;
  position: Vec3Tuple;
  radius: number;
  storyChapterId?: string;
  eventId?: string;
  dialogueLines: string[];
  archiveNote: string;
  targetWorldId?: WorldId;
}

export interface StoryChapter {
  id: string;
  number: number;
  title: string;
  excerpt: string;
  unlockedByEntityId: string;
}

export interface WorldEventSpec {
  id: string;
  title: string;
  description: string;
  triggerLabel: string;
}

export interface DestinationPoint {
  id: string;
  label: string;
  position: Vec3Tuple;
  lookAt: Vec3Tuple;
}

export interface WorldDefinition {
  id: WorldId;
  index: number;
  title: string;
  subtitle: string;
  genre: string;
  durationEstimate: string;
  accentHex: string;
  secondaryHex: string;
  atmosphereSummary: string;
  synopsis: string;
  directorNote: string;
  portalPosition: Vec3Tuple;
  portalRotationY: number;
  spawnPosition: Vec3Tuple;
  spawnLookAt: Vec3Tuple;
  introCameraStart: Vec3Tuple;
  introCameraEnd: Vec3Tuple;
  features: string[];
  chapters: StoryChapter[];
  entities: InteractiveEntitySpec[];
  events: WorldEventSpec[];
  destinations: DestinationPoint[];
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  minY?: number;
}

export interface ColliderCylinder {
  id: string;
  x: number;
  z: number;
  radius: number;
  maxY: number;
  minY?: number;
}

export interface InteractableRuntime {
  spec: InteractiveEntitySpec;
  mesh: THREE.Object3D;
  beaconMesh?: THREE.Object3D;
  onActivate?: () => void;
}

export interface WorldSceneContext {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  quality: QualityTier;
  isSoftwareGl: boolean;
  onRegisterInteractable: (item: InteractableRuntime) => void;
  onAddColliderBox: (box: ColliderBox) => void;
  onAddColliderCylinder: (cyl: ColliderCylinder) => void;
  onSetGroundSampler: (fn: (x: number, z: number) => number) => void;
  onSetBounds: (radius: number) => void;
}

export interface BuiltWorldScene {
  update: (elapsed: number, delta: number, playerPos: THREE.Vector3) => void;
  triggerEvent: (eventId: string) => void;
  dispose: () => void;
}

export interface WorldProgressRecord {
  worldId: WorldId;
  discoveredIds: string[];
  activatedEventIds: string[];
  completedChapterIds: string[];
  visited: boolean;
  updatedAt: number;
}

export interface UserPreferences {
  quality: QualityTier;
  masterVolume: number;
  musicVolume: number;
  ambientVolume: number;
  effectsVolume: number;
  muted: boolean;
  reducedMotion: boolean;
  updatedAt: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string | null;
  emailVerified: boolean;
  favoriteWorldIds: WorldId[];
  updatedAt: number;
}
