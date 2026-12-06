import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { WORLD_MAP } from '../../data/worlds';
import { createRadialShadowTexture } from '../materials/proceduralTextures';
import { PhysicsWorld, type PhysicsPlayerState } from '../physics/PhysicsWorld';
import { createExplorerRig, type ExplorerRigHandle } from '../player/ExplorerRig';
import { loadWorldBuilder } from '../../universe/WorldManager/loadWorldBuilder';
import type {
  BuiltWorldScene,
  InteractableRuntime,
  InteractiveEntitySpec,
  QualityTier,
  SceneId,
  Vec3Tuple,
} from '../../types/universe';

export interface UniverseStageCallbacks {
  onNearbyInteractableChange: (spec: InteractiveEntitySpec | null) => void;
  onSelectInteractable: (spec: InteractiveEntitySpec) => void;
  onSceneLoaded: (sceneId: SceneId) => void;
  onIntroStateChange: (playing: boolean) => void;
  onContextLost: (lost: boolean) => void;
  onLoadError: (message: string) => void;
  onPlayerMove?: (x: number, z: number) => void;
}

// Pre-allocated math helpers for zero-GC animation loop
const _camDesired = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _prevPlayerPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export class UniverseStage {
  private container: HTMLElement;
  private callbacks: UniverseStageCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private isSoftwareGl: boolean;
  private quality: QualityTier = 'balanced';
  private reducedMotion = false;

  private physics = new PhysicsWorld();
  private playerState: PhysicsPlayerState = {
    position: new THREE.Vector3(0, 0, 14),
    velocity: new THREE.Vector3(),
    grounded: true,
    yaw: 0,
    pitch: 0.24,
  };
  private explorerRig: ExplorerRigHandle;
  private shadowTex: THREE.CanvasTexture;

  private activeSceneId: SceneId = 'hub';
  private activeWorld: BuiltWorldScene | null = null;
  private interactables: InteractableRuntime[] = [];
  private nearbySpec: InteractiveEntitySpec | null = null;

  private keys: Record<string, boolean> = {};
  private joystickInput = { x: 0, y: 0 };
  private jumpQueued = false;
  private isDragging = false;
  private dragMoved = false;
  private pointerStart = { x: 0, y: 0 };
  private cameraDistance = 6.2;

  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private introTween: gsap.core.Tween | null = null;
  private introPlaying = false;
  private loadSequenceId = 0;

  constructor(
    container: HTMLElement,
    initialQuality: QualityTier,
    reducedMotion: boolean,
    callbacks: UniverseStageCallbacks,
  ) {
    this.container = container;
    this.quality = initialQuality;
    this.reducedMotion = reducedMotion;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialQuality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    this.applyPixelRatio();

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.15, 220);

    // Mandatory studio environment map via PMREMGenerator + RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Post-processing on capable GPUs in high quality mode
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.34, 0.55, 0.88);
      this.composer.addPass(this.bloomPass);
    }

    this.shadowTex = createRadialShadowTexture();
    this.explorerRig = createExplorerRig(this.shadowTex, '#d4a853');
    this.scene.add(this.explorerRig.group);

    this.bindEvents();
    this.startLoop();
  }

  private applyPixelRatio(): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const maxDpr = this.quality === 'high' ? 2 : this.quality === 'balanced' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  public setQuality(quality: QualityTier): void {
    this.quality = quality;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'low';
    this.applyPixelRatio();
    if (this.bloomPass) {
      this.bloomPass.enabled = quality === 'high';
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced && this.introPlaying) {
      this.skipIntro();
    }
  }

  public setVirtualJoystick(x: number, y: number): void {
    this.joystickInput.x = THREE.MathUtils.clamp(x, -1, 1);
    this.joystickInput.y = THREE.MathUtils.clamp(y, -1, 1);
  }

  public triggerJump(): void {
    this.jumpQueued = true;
  }

  public rotateCamera(deltaYaw: number, deltaPitch: number): void {
    this.playerState.yaw -= deltaYaw;
    this.playerState.pitch = THREE.MathUtils.clamp(this.playerState.pitch + deltaPitch, -0.25, 0.95);
  }

  public async loadScene(sceneId: SceneId, skipCinematicIntro = false): Promise<void> {
    const seq = ++this.loadSequenceId;
    this.skipIntro();

    try {
      const builder = await loadWorldBuilder(sceneId);
      if (this.disposed || seq !== this.loadSequenceId) return;

      // Dispose previous world cleanly
      if (this.activeWorld) {
        this.activeWorld.dispose();
        this.activeWorld = null;
      }

      this.interactables = [];
      this.nearbySpec = null;
      this.callbacks.onNearbyInteractableChange(null);
      this.physics.reset();
      this.activeSceneId = sceneId;

      const worldAccent = sceneId === 'hub' ? '#d4a853' : WORLD_MAP[sceneId].accentHex;
      this.scene.remove(this.explorerRig.group);
      this.explorerRig.dispose();
      this.explorerRig = createExplorerRig(this.shadowTex, worldAccent);
      this.scene.add(this.explorerRig.group);

      this.activeWorld = builder({
        scene: this.scene,
        renderer: this.renderer,
        camera: this.camera,
        quality: this.quality,
        isSoftwareGl: this.isSoftwareGl,
        onRegisterInteractable: (item) => this.interactables.push(item),
        onAddColliderBox: (b) => this.physics.addBox(b),
        onAddColliderCylinder: (c) => this.physics.addCylinder(c),
        onSetGroundSampler: (fn) => this.physics.setGroundSampler(fn),
        onSetBounds: (r) => this.physics.setBoundsRadius(r),
      });

      // Spawn player cleanly
      if (sceneId === 'hub') {
        this.playerState.position.set(0, this.physics.sampleGround(0, 14), 14);
        this.playerState.yaw = 0;
        this.playerState.pitch = 0.22;
      } else {
        const w = WORLD_MAP[sceneId];
        const sy = this.physics.sampleGround(w.spawnPosition.x, w.spawnPosition.z);
        this.playerState.position.set(w.spawnPosition.x, sy, w.spawnPosition.z);
        const dx = w.spawnLookAt.x - w.spawnPosition.x;
        const dz = w.spawnLookAt.z - w.spawnPosition.z;
        this.playerState.yaw = Math.atan2(-dx, -dz);
        this.playerState.pitch = 0.22;
      }
      this.playerState.velocity.set(0, 0, 0);
      this.playerState.grounded = true;
      this.explorerRig.group.position.copy(this.playerState.position);

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.callbacks.onSceneLoaded(sceneId);

      // Cinematic GSAP intro fly-in if enabled and not reduced motion
      if (sceneId !== 'hub' && !skipCinematicIntro && !this.reducedMotion) {
        this.playWorldIntro(WORLD_MAP[sceneId].introCameraStart, WORLD_MAP[sceneId].introCameraEnd);
      } else {
        this.snapCameraBehindPlayer();
      }
    } catch (err) {
      this.callbacks.onLoadError(
        err instanceof Error ? err.message : 'Unable to initialize 3D world environment.',
      );
    }
  }

  private playWorldIntro(start: Vec3Tuple, end: Vec3Tuple): void {
    this.introPlaying = true;
    this.callbacks.onIntroStateChange(true);
    const proxy = { x: start.x, y: start.y, z: start.z };
    this.camera.position.set(start.x, start.y, start.z);

    this.introTween = gsap.to(proxy, {
      x: end.x,
      y: end.y,
      z: end.z,
      duration: 2.6,
      ease: 'power2.out',
      onUpdate: () => {
        this.camera.position.set(proxy.x, proxy.y, proxy.z);
        this.camera.lookAt(
          this.playerState.position.x,
          this.playerState.position.y + 1.6,
          this.playerState.position.z - 4,
        );
      },
      onComplete: () => {
        this.introPlaying = false;
        this.callbacks.onIntroStateChange(false);
        this.introTween = null;
      },
    });
  }

  public skipIntro(): void {
    if (this.introTween) {
      this.introTween.kill();
      this.introTween = null;
    }
    if (this.introPlaying) {
      this.introPlaying = false;
      this.callbacks.onIntroStateChange(false);
      this.snapCameraBehindPlayer();
    }
  }

  public teleportTo(pos: Vec3Tuple, lookAt: Vec3Tuple): void {
    this.skipIntro();
    const gy = this.physics.sampleGround(pos.x, pos.z);
    this.playerState.position.set(pos.x, gy, pos.z);
    this.playerState.velocity.set(0, 0, 0);
    const dx = lookAt.x - pos.x;
    const dz = lookAt.z - pos.z;
    this.playerState.yaw = Math.atan2(-dx, -dz);
    this.snapCameraBehindPlayer();
  }

  public triggerWorldEvent(eventId: string): void {
    this.activeWorld?.triggerEvent(eventId);
  }

  public interactWithNearby(): boolean {
    if (!this.nearbySpec) return false;
    const match = this.interactables.find((item) => item.spec.id === this.nearbySpec?.id);
    if (match?.onActivate) match.onActivate();
    this.callbacks.onSelectInteractable(this.nearbySpec);
    return true;
  }

  private snapCameraBehindPlayer(): void {
    const dist = this.cameraDistance;
    const horiz = Math.cos(this.playerState.pitch) * dist;
    const vert = Math.sin(this.playerState.pitch) * dist + 1.85;
    _camDesired.set(
      this.playerState.position.x + Math.sin(this.playerState.yaw) * horiz,
      this.playerState.position.y + vert,
      this.playerState.position.z + Math.cos(this.playerState.yaw) * horiz,
    );
    const safePos = this.physics.resolveCameraPosition(this.playerState.position, _camDesired);
    this.camera.position.copy(safePos);
    this.camera.lookAt(
      this.playerState.position.x,
      this.playerState.position.y + 1.5,
      this.playerState.position.z,
    );
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.keys[e.code] = true;

    if (e.code === 'Space') {
      this.jumpQueued = true;
    }
    if (e.code === 'KeyE') {
      this.interactWithNearby();
    }
    if (
      this.introPlaying &&
      (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD')
    ) {
      this.skipIntro();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.dragMoved = false;
    this.pointerStart = { x: e.clientX, y: e.clientY };
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.pointerStart.x;
    const dy = e.clientY - this.pointerStart.y;
    if (Math.hypot(dx, dy) > 5) {
      this.dragMoved = true;
      if (this.introPlaying) this.skipIntro();
    }
    this.pointerStart = { x: e.clientX, y: e.clientY };
    this.rotateCamera(dx * 0.0055, dy * 0.0045);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.isDragging && !this.dragMoved) {
      this.tryRaycastInteractable(e.clientX, e.clientY);
    }
    this.isDragging = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    this.cameraDistance = THREE.MathUtils.clamp(this.cameraDistance + e.deltaY * 0.004, 3.2, 11.5);
  };

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
    this.bloomPass?.setSize(width, height);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  private tryRaycastInteractable(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_rayMouse, this.camera);
    const targets = this.interactables.map((item) => item.beaconMesh ?? item.mesh);
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return;

    const hitObj = hits[0].object;
    const found = this.interactables.find((item) => {
      const targetRoot = item.beaconMesh ?? item.mesh;
      let cur: THREE.Object3D | null = hitObj;
      while (cur) {
        if (cur === targetRoot || cur === item.mesh) return true;
        cur = cur.parent;
      }
      return false;
    });

    if (found) {
      found.onActivate?.();
      this.callbacks.onSelectInteractable(found.spec);
    }
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const delta = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      // Aggregate desktop + mobile virtual joystick inputs
      let moveX = this.joystickInput.x;
      let moveZ = this.joystickInput.y;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ -= 1;

      const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 1.45 : 1.0;

      _prevPlayerPos.copy(this.playerState.position);
      this.physics.stepPlayer(
        this.playerState,
        moveX,
        moveZ,
        this.jumpQueued,
        delta,
        sprint,
      );
      this.jumpQueued = false;

      const horizSpeed = Math.hypot(this.playerState.velocity.x, this.playerState.velocity.z);
      const facingYaw =
        horizSpeed > 0.25
          ? Math.atan2(-this.playerState.velocity.x, -this.playerState.velocity.z)
          : this.playerState.yaw;

      this.explorerRig.group.position.copy(this.playerState.position);
      this.explorerRig.updateAnimation(elapsed, horizSpeed, this.playerState.grounded, facingYaw);

      if (
        this.callbacks.onPlayerMove &&
        (_prevPlayerPos.distanceToSquared(this.playerState.position) > 0.01)
      ) {
        this.callbacks.onPlayerMove(this.playerState.position.x, this.playerState.position.z);
      }

      // Smooth camera follow unless intro sequence owns the camera
      if (!this.introPlaying) {
        const horiz = Math.cos(this.playerState.pitch) * this.cameraDistance;
        const vert = Math.sin(this.playerState.pitch) * this.cameraDistance + 1.85;
        _camDesired.set(
          this.playerState.position.x + Math.sin(this.playerState.yaw) * horiz,
          this.playerState.position.y + vert,
          this.playerState.position.z + Math.cos(this.playerState.yaw) * horiz,
        );
        const safeCam = this.physics.resolveCameraPosition(this.playerState.position, _camDesired);
        const dampLambda = this.reducedMotion ? 24 : 9;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, safeCam.x, dampLambda, delta);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, safeCam.y, dampLambda, delta);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, safeCam.z, dampLambda, delta);
        _camLookTarget.set(
          this.playerState.position.x,
          this.playerState.position.y + 1.5,
          this.playerState.position.z,
        );
        this.camera.lookAt(_camLookTarget);
      }

      // Animate interactable beacons & check nearest proximity
      let closestSpec: InteractiveEntitySpec | null = null;
      let closestDistSq = Infinity;
      for (let i = 0; i < this.interactables.length; i++) {
        const item = this.interactables[i];
        const beacon = item.beaconMesh;
        if (beacon) {
          const diamond = beacon.userData?.diamond as THREE.Object3D | undefined;
          if (diamond) {
            diamond.rotation.y = elapsed * 1.4;
            diamond.position.y = 2.6 + Math.sin(elapsed * 2.2 + i) * 0.14;
          }
        }
        const dx = this.playerState.position.x - item.spec.position.x;
        const dz = this.playerState.position.z - item.spec.position.z;
        const dSq = dx * dx + dz * dz;
        if (dSq <= item.spec.radius * item.spec.radius && dSq < closestDistSq) {
          closestDistSq = dSq;
          closestSpec = item.spec;
        }
      }

      if (closestSpec?.id !== this.nearbySpec?.id) {
        this.nearbySpec = closestSpec;
        this.callbacks.onNearbyInteractableChange(closestSpec);
      }

      this.activeWorld?.update(elapsed, delta, this.playerState.position);

      if (!this.isSoftwareGl && this.composer && this.quality === 'high') {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.skipIntro();

    const canvas = this.renderer.domElement;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.activeWorld?.dispose();
    this.explorerRig.dispose();
    this.shadowTex.dispose();
    this.envRT?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
