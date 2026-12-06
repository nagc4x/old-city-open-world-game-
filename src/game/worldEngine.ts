import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HyderabadAudioEngine } from './audioEngine';
import { createAnimalRig, type AnimalKind, type AnimalRig } from './builders/animalBuilder';
import {
  animateCharacter,
  createCharacterRig,
  generateCharacterAppearance,
  type CharacterRig,
} from './builders/characterBuilder';
import { buildInteriorRoom, type BuiltInterior, type InteriorNPCSpec } from './builders/interiorBuilder';
import { buildBenchesAndStalls, buildLandmarks } from './builders/landmarksBuilder';
import { createVehicleMesh, type BuiltVehicle, type VehicleKind } from './builders/vehicleBuilder';
import { getInteriorLabel } from './buildingCatalog';
import { pickRandomDialogueEntry } from './dialogues';
import {
  BENCHES,
  generateOldCityLayout,
  getNeighborhoodAt,
  LANDMARKS,
  ROAD_NODES_BY_ID,
  ROAD_SEGMENTS,
  STALLS,
} from './geoData';
import {
  clampToPlayableBounds,
  distance2D,
  formatTimeHours,
  getLightingStateForTime,
  pointToSegmentDistance,
  resolveCircleAABB,
  resolveCircleCircle,
} from './spatialMath';
import { createProceduralTextures, type TextureBundle } from './textures';
import type {
  AABB,
  ActiveSpeechBubble,
  BuildingFootprint,
  BuildingStyle,
  CharacterDemographic,
  GamePhase,
  GameSettings,
  Gender,
  HudSnapshot,
  InteractionTarget,
  InteriorType,
  NPCLanguage,
  NPCRole,
  RoadNode,
  RoadSegment,
  ShopCategory,
} from './types';
import { HyderabadVoiceEngine } from './voiceEngine';

// Pre-allocated scratch math helpers outside the render loop (zero GC)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface NPCEntity {
  id: string;
  name: string;
  role: NPCRole;
  gender: Gender;
  language: NPCLanguage;
  demographic: CharacterDemographic;
  walkStyle: 'brisk' | 'casual' | 'stroll' | 'elder';
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  baseSpeed: number;
  gaitPhase: number;
  behavior: 'walker' | 'shopkeeper' | 'friend_talk' | 'tourist_photo' | 'sitter' | 'vendor';
  fromNodeId?: string;
  toNodeId?: string;
  laneSide: number;
  homeX: number;
  homeZ: number;
  speechText: string;
  speechTimer: number;
  speechCooldown: number;
  lastLine?: string;
}

interface VehicleEntity {
  id: string;
  built: BuiltVehicle;
  x: number;
  z: number;
  yaw: number;
  prevYaw: number;
  speed: number;
  prevSpeed: number;
  maxSpeed: number;
  fromNodeId: string;
  toNodeId: string;
  seg: RoadSegment;
  progress: number;
  segLen: number;
  bouncePhase: number;
}

interface AnimalEntity {
  rig: AnimalRig;
  kind: AnimalKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  speed: number;
  state: 'idle' | 'walk' | 'sleep' | 'fly';
  timer: number;
  flapPhase: number;
  soundCooldown: number;
}

interface TrafficSignalNode {
  x: number;
  z: number;
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  phaseOffset: number;
  isRed: boolean;
}

interface SteamParticle {
  anchorIdx: number;
  age: number;
  life: number;
  offsetX: number;
  offsetZ: number;
  driftX: number;
  driftZ: number;
}

interface EnterableDoorAnchor {
  id: string;
  title: string;
  subtitle: string;
  interiorType: InteriorType;
  doorX: number;
  doorZ: number;
  returnX: number;
  returnZ: number;
  returnYaw: number;
  seed: number;
}

function createRng(seed = 7847) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function rayAABBHitT(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  box: AABB,
  boxHeight = 12,
): number {
  let tmin = 0;
  let tmax = maxDist;
  const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
  const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
  const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;

  const tx1 = (box.minX - ox) * invX;
  const tx2 = (box.maxX - ox) * invX;
  tmin = Math.max(tmin, Math.min(tx1, tx2));
  tmax = Math.min(tmax, Math.max(tx1, tx2));

  const ty1 = (0 - oy) * invY;
  const ty2 = (boxHeight - oy) * invY;
  tmin = Math.max(tmin, Math.min(ty1, ty2));
  tmax = Math.min(tmax, Math.max(ty1, ty2));

  const tz1 = (box.minZ - oz) * invZ;
  const tz2 = (box.maxZ - oz) * invZ;
  tmin = Math.max(tmin, Math.min(tz1, tz2));
  tmax = Math.min(tmax, Math.max(tz1, tz2));

  if (tmax >= tmin && tmin > 0.05 && tmin < maxDist) {
    return tmin;
  }
  return maxDist;
}

function getShelfProductColors(cat?: ShopCategory): number[] {
  switch (cat) {
    case 'bangles':
      return [0xef4444, 0xf59e0b, 0x10b981, 0xec4899];
    case 'pearls':
      return [0xf8fafc, 0xfef08a, 0xe2e8f0];
    case 'clothing':
      return [0xb91c1c, 0x1d4ed8, 0x7e22ce, 0xf59e0b];
    case 'fruit':
      return [0xf59e0b, 0x84cc16, 0xdc2626];
    case 'vegetables':
      return [0x16a34a, 0xdc2626, 0x9333ea];
    case 'flowers':
      return [0xf97316, 0xfacc15, 0xfef9c3];
    case 'sweets':
    case 'bakery':
      return [0xf59e0b, 0xfef3c7, 0xd97706];
    case 'mobile':
    case 'electronics':
      return [0x38bdf8, 0x1e293b, 0xf8fafc];
    default:
      return [0xd97706, 0x0f766e, 0xfef3c7];
  }
}

export class HyderabadWorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TextureBundle;
  private audio = new HyderabadAudioEngine();
  private voice = new HyderabadVoiceEngine();
  private isSoftwareGl: boolean;

  private phase: GamePhase = 'title';
  private settings: GameSettings;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onInteractTrigger: (target: InteractionTarget) => void;
  private onPauseTrigger: () => void;

  // Shared shader time uniform
  private shaderTimeUniform = { value: 0 };

  // Lighting rig
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private nightLights: THREE.PointLight[] = [];
  private nightEmissives: THREE.MeshStandardMaterial[] = [];
  private lampBulbMat!: THREE.MeshStandardMaterial;
  private vehicleHeadlightMats: THREE.MeshStandardMaterial[] = [];
  private fountainMeshes: THREE.Mesh[] = [];
  private fanPivots: THREE.Object3D[] = [];
  private trafficSignals: TrafficSignalNode[] = [];
  private steamAnchors: THREE.Vector3[] = [];
  private steamParticles: SteamParticle[] = [];
  private steamInst: THREE.InstancedMesh | null = null;

  // Colliders & spatial entities
  private colliders: AABB[] = [];
  private buildingHeights: number[] = [];
  private buildings: BuildingFootprint[] = [];
  private enterableDoors: EnterableDoorAnchor[] = [];
  private npcs: NPCEntity[] = [];
  private vehicles: VehicleEntity[] = [];
  private animals: AnimalEntity[] = [];
  private roadAdj = new Map<string, { node: RoadNode; seg: RoadSegment }[]>();

  // Enterable Interior state
  private activeInterior: BuiltInterior | null = null;
  private activeInteriorName: string | null = null;
  private exteriorReturnPos: { x: number; z: number; yaw: number; camYaw: number } | null = null;
  private interiorNpcSpeechState = new Map<string, { text: string; timer: number }>();

  // Player state
  private playerRig!: CharacterRig;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 72; // Open Charminar South Approach framing full Charminar minarets & finials
  private playerVy = 0;
  private playerYaw = Math.PI; // Facing North (-Z) toward Charminar
  private playerSpeed = 0;
  private playerGait = 0;
  private isSitting = false;
  private sitBenchPos: { x: number; z: number; rot: number } | null = null;
  private squashY = 1;
  private squashXZ = 1;

  // Camera state
  private camYaw = 0; // Looking North (-Z)
  private camPitch = 0.01;
  private camDistance = 8.4;
  private isoZoom = 26;
  private camCurPos = new THREE.Vector3(0, 2.3, 80.4);
  private camLookTarget = new THREE.Vector3(0, 4.4, 66);
  private titleOrbitAngle = 0.62;

  // Input state
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop timing
  private frameId = 0;
  private lastTimeMs = performance.now();
  private hudThrottleTimer = 0;
  private elapsedSec = 0;
  private frameCount = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: {
      onHudUpdate: (snapshot: HudSnapshot) => void;
      onInteractTrigger: (target: InteractionTarget) => void;
      onPauseTrigger: () => void;
    },
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onInteractTrigger = callbacks.onInteractTrigger;
    this.onPauseTrigger = callbacks.onPauseTrigger;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xb9d6ea);
    this.scene.fog = new THREE.FogExp2(0xd6cfc2, 0.0024);

    // Studio PMREM Environment (hardware GPU only; SwiftShader CPU rasterizer skips cubemap convolution for smooth FPS)
    if (!this.isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.55;
      pmrem.dispose();
    }

    this.camera = new THREE.PerspectiveCamera(
      60,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.25,
      this.isSoftwareGl ? 360 : 900,
    );
    this.camera.position.set(
      Math.sin(this.titleOrbitAngle) * 68,
      26,
      Math.cos(this.titleOrbitAngle) * 68,
    );
    this.camera.lookAt(-9, 17, 0);

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createProceduralTextures(maxAniso);

    // 3-Point Warm/Cool Outdoor Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xcfe4f7, 0x8e7960, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff3dc, 1.85);
    this.sunLight.position.set(55, 85, 45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 220;
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.buildRoadAdjacency();
    this.buildEnvironmentAndCity();
    this.buildSteamParticles();
    this.buildPlayer();
    this.populateNPCs();
    this.populateVehicles();
    this.populateAnimals();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.audio.setSettings({
      soundEnabled: initialSettings.soundEnabled,
      soundVolume: initialSettings.soundVolume,
      ambienceVolume: initialSettings.ambienceVolume,
      dialogueVolume: initialSettings.dialogueVolume,
      effectsVolume: initialSettings.effectsVolume,
    });
    this.voice.setSettings(
      initialSettings.soundEnabled,
      initialSettings.soundVolume,
      initialSettings.dialogueVolume,
    );

    this.applyDayNightLighting(this.settings.timeOfDay);
    this.bindEvents();
    this.pushHudSnapshot();

    this.lastTimeMs = performance.now();
    this.tick();
  }

  private applyWindSwayShader(mat: THREE.MeshStandardMaterial, amplitude = 0.12, speed = 1.6) {
    const timeUniform = this.shaderTimeUniform;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float sway = sin(uTime * ${speed.toFixed(2)} + position.x * 0.7 + position.z * 0.9) * ${amplitude.toFixed(3)};
          transformed.x += sway * max(0.0, transformed.y * 0.4 + 0.5);`,
        );
    };
  }

  private applyWaterRippleShader(mat: THREE.MeshStandardMaterial) {
    const timeUniform = this.shaderTimeUniform;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          transformed.y += sin(uTime * 2.8 + position.x * 1.4 + position.z * 1.4) * 0.025;`,
        );
    };
  }

  private buildRoadAdjacency() {
    for (const seg of ROAD_SEGMENTS) {
      const a = ROAD_NODES_BY_ID.get(seg.from);
      const b = ROAD_NODES_BY_ID.get(seg.to);
      if (!a || !b) continue;
      if (!this.roadAdj.has(seg.from)) this.roadAdj.set(seg.from, []);
      if (!this.roadAdj.has(seg.to)) this.roadAdj.set(seg.to, []);
      this.roadAdj.get(seg.from)!.push({ node: b, seg });
      this.roadAdj.get(seg.to)!.push({ node: a, seg });
    }
  }

  private buildEnvironmentAndCity() {
    // 1. Extended Ground Terrain (2200m x 2200m)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xb7a78e,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200), groundMat);
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.y = 0;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. Granite Cobblestone Plazas (Charminar, Gulzar Houz, Madina Circle)
    const plazaMat = new THREE.MeshStandardMaterial({
      map: this.textures.cobbleMap,
      normalMap: this.textures.cobbleNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0xffffff,
      roughness: 0.88,
    });
    const cmPlaza = new THREE.Mesh(new THREE.CircleGeometry(37, 32), plazaMat);
    cmPlaza.rotation.x = -Math.PI * 0.5;
    cmPlaza.position.y = 0.03;
    cmPlaza.receiveShadow = true;
    this.scene.add(cmPlaza);

    const ghPlaza = new THREE.Mesh(new THREE.CircleGeometry(24, 24), plazaMat);
    ghPlaza.rotation.x = -Math.PI * 0.5;
    ghPlaza.position.set(0, 0.03, -165);
    ghPlaza.receiveShadow = true;
    this.scene.add(ghPlaza);

    const madinaPlaza = new THREE.Mesh(new THREE.CircleGeometry(24, 24), plazaMat);
    madinaPlaza.rotation.x = -Math.PI * 0.5;
    madinaPlaza.position.set(55, 0.03, -385);
    madinaPlaza.receiveShadow = true;
    this.scene.add(madinaPlaza);

    // 3. Road Network Ribbons with PBR Normal + Roughness
    const bazaarWalkMat = new THREE.MeshStandardMaterial({
      map: this.textures.cobbleMap,
      normalMap: this.textures.cobbleNormalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      color: 0xeadfce,
      roughness: 0.85,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x9b8f7e,
      normalMap: this.textures.plasterNormalMap,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughness: 0.92,
    });

    for (const seg of ROAD_SEGMENTS) {
      const a = ROAD_NODES_BY_ID.get(seg.from);
      const b = ROAD_NODES_BY_ID.get(seg.to);
      if (!a || !b) continue;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const midX = (a.x + b.x) * 0.5;
      const midZ = (a.z + b.z) * 0.5;
      const angle = Math.atan2(dx, dz);

      const sidewalkMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(seg.width + 4.2, len + 4),
        sidewalkMat,
      );
      sidewalkMesh.rotation.x = -Math.PI * 0.5;
      sidewalkMesh.rotation.z = -angle;
      sidewalkMesh.position.set(midX, 0.014, midZ);
      sidewalkMesh.receiveShadow = true;
      this.scene.add(sidewalkMesh);

      if (seg.pedestrianOnly) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(seg.width, len + 2), bazaarWalkMat);
        mesh.rotation.x = -Math.PI * 0.5;
        mesh.rotation.z = -angle;
        mesh.position.set(midX, 0.028, midZ);
        mesh.receiveShadow = true;
        this.scene.add(mesh);
      } else {
        const repY = Math.max(1, Math.round(len / 18));
        const segTex = this.textures.asphaltMap.clone();
        segTex.needsUpdate = true;
        segTex.repeat.set(1, repY);
        const segNorm = this.textures.asphaltNormalMap.clone();
        segNorm.needsUpdate = true;
        segNorm.repeat.set(1, repY);
        const segRough = this.textures.asphaltRoughnessMap.clone();
        segRough.needsUpdate = true;
        segRough.repeat.set(1, repY);

        const roadMat = new THREE.MeshStandardMaterial({
          map: segTex,
          normalMap: segNorm,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughnessMap: segRough,
          color: 0xffffff,
          roughness: 0.88,
        });
        const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(seg.width, len + 3), roadMat);
        roadMesh.rotation.x = -Math.PI * 0.5;
        roadMesh.rotation.z = -angle;
        roadMesh.position.set(midX, 0.024, midZ);
        roadMesh.receiveShadow = true;
        this.scene.add(roadMesh);
      }
    }

    // 4. Historic Landmarks + Water Ripples + Ceiling Fans + Steam Anchors
    const lmBuild = buildLandmarks(this.textures);
    this.scene.add(lmBuild.group);
    this.colliders.push(...lmBuild.colliders);
    for (let i = 0; i < lmBuild.colliders.length; i++) this.buildingHeights.push(18);
    this.nightEmissives.push(...lmBuild.nightEmissiveMaterials);
    this.fountainMeshes.push(...lmBuild.fountainWaterMeshes);
    this.steamAnchors.push(...lmBuild.steamAnchors);
    this.fanPivots.push(...lmBuild.fanPivots);

    for (const fm of this.fountainMeshes) {
      if (fm.material instanceof THREE.MeshStandardMaterial) {
        this.applyWaterRippleShader(fm.material);
      }
    }

    // Make Nimrah Cafe landmark enterable right on its south porch
    this.enterableDoors.push({
      id: 'nimrah_cafe_door',
      title: 'Nimrah Cafe & Bakery',
      subtitle: 'Iconic Irani Chai Cafe',
      interiorType: 'irani_cafe',
      doorX: -70,
      doorZ: 42.6,
      returnX: -70,
      returnZ: 44.5,
      returnYaw: 0,
      seed: 1993,
    });

    // 5. Benches & Street Vendor Stalls
    const propsBuild = buildBenchesAndStalls(BENCHES, STALLS, this.textures);
    this.scene.add(propsBuild.group);
    this.colliders.push(...propsBuild.colliders);
    for (let i = 0; i < propsBuild.colliders.length; i++) this.buildingHeights.push(2.5);
    this.steamAnchors.push(...propsBuild.steamAnchors);

    // 6. Generate 1km x 1km Dense City Blocks with 6 Distinct Architectural Styles
    const layout = generateOldCityLayout();
    this.buildings = layout.buildings;
    const bCount = layout.buildings.length;

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

    const styleMatMap: Record<BuildingStyle, THREE.MeshStandardMaterial> = {
      historic_deccan: new THREE.MeshStandardMaterial({
        map: this.textures.weatheredWallMap,
        normalMap: this.textures.plasterNormalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0xffffff,
        roughness: 0.84,
      }),
      old_city_house: new THREE.MeshStandardMaterial({
        map: this.textures.brickWallMap,
        normalMap: this.textures.brickNormalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        color: 0xffffff,
        roughness: 0.88,
      }),
      commercial_arcade: new THREE.MeshStandardMaterial({
        map: this.textures.facadeArcadeMap,
        normalMap: this.textures.plasterNormalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xffffff,
        roughness: 0.78,
      }),
      modern_concrete: new THREE.MeshStandardMaterial({
        map: this.textures.facadeModernMap,
        normalMap: this.textures.plasterNormalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        color: 0xffffff,
        roughness: 0.75,
        metalness: 0.08,
      }),
      corner_shop: new THREE.MeshStandardMaterial({
        map: this.textures.facadeWindowsMap,
        normalMap: this.textures.plasterNormalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        color: 0xffffff,
        roughness: 0.8,
      }),
      stone_heritage: new THREE.MeshStandardMaterial({
        map: this.textures.stoneWallMap,
        normalMap: this.textures.stoneNormalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        color: 0xffffff,
        roughness: 0.86,
      }),
    };

    const styleBuckets = new Map<BuildingStyle, BuildingFootprint[]>();
    (Object.keys(styleMatMap) as BuildingStyle[]).forEach((st) => styleBuckets.set(st, []));
    for (const b of layout.buildings) {
      const bucket = styleBuckets.get(b.buildingStyle) ?? styleBuckets.get('corner_shop')!;
      bucket.push(b);
    }

    styleBuckets.forEach((list, styleKey) => {
      if (list.length === 0) return;
      const inst = new THREE.InstancedMesh(unitBox, styleMatMap[styleKey], list.length);
      inst.castShadow = true;
      inst.receiveShadow = true;
      list.forEach((b, idx) => {
        _dummy.position.set(b.x, b.height * 0.5, b.z);
        _dummy.rotation.set(0, b.rotation, 0);
        _dummy.scale.set(b.width, b.height, b.depth);
        _dummy.updateMatrix();
        inst.setMatrixAt(idx, _dummy.matrix);
        _color.setHex(b.wallColor);
        if (b.isWeathered) _color.multiplyScalar(0.88);
        inst.setColorAt(idx, _color);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      this.scene.add(inst);
    });

    const parapetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
    const parapetInst = new THREE.InstancedMesh(unitBox, parapetMat, bCount);

    const shopBuildings = layout.buildings.filter((b) => b.hasShop);
    const openShops = shopBuildings.filter((b) => b.shutterOpen);
    const closedShops = shopBuildings.filter((b) => !b.shutterOpen);
    const balconyBuildings = layout.buildings.filter((b) => b.hasBalcony);
    const acBuildings = layout.buildings.filter((b) => b.hasAC);
    const tankBuildings = layout.buildings.filter((b) => b.hasRoofTank);

    const awningMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
    const awningInst = new THREE.InstancedMesh(unitBox, awningMat, Math.max(1, shopBuildings.length));

    const shutterMat = new THREE.MeshStandardMaterial({
      map: this.textures.shutterMap,
      normalMap: this.textures.shutterNormalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      color: 0xcbd5e1,
      roughness: 0.55,
      metalness: 0.45,
    });
    const openShutterInst = new THREE.InstancedMesh(unitBox, shutterMat, Math.max(1, openShops.length));
    const closedShutterInst = new THREE.InstancedMesh(unitBox, shutterMat, Math.max(1, closedShops.length));

    const shopGlowMat = new THREE.MeshStandardMaterial({
      color: 0x3b2616,
      emissive: new THREE.Color(0xff9b3d),
      emissiveIntensity: 0.14,
      roughness: 0.45,
    });
    this.nightEmissives.push(shopGlowMat);
    const shopGlowInst = new THREE.InstancedMesh(unitBox, shopGlowMat, Math.max(1, openShops.length));

    const shelfMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const shelfInst = new THREE.InstancedMesh(unitBox, shelfMat, Math.max(1, openShops.length * 2));

    const curtainBuildings = openShops.filter((_, idx) => idx % 3 === 0);
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    this.applyWindSwayShader(curtainMat, 0.08, 2.2);
    const curtainInst = new THREE.InstancedMesh(unitBox, curtainMat, Math.max(1, curtainBuildings.length));

    const resBuildings = layout.buildings.filter((b) => !b.hasShop);
    const doorMat = new THREE.MeshStandardMaterial({
      map: this.textures.woodDoorMap,
      color: 0xffffff,
      roughness: 0.72,
    });
    const doorInst = new THREE.InstancedMesh(unitBox, doorMat, Math.max(1, resBuildings.length));

    const balconyMat = new THREE.MeshStandardMaterial({ color: 0x5c4433, roughness: 0.72 });
    const balconyInst = new THREE.InstancedMesh(unitBox, balconyMat, Math.max(1, balconyBuildings.length));
    const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
    const railInst = new THREE.InstancedMesh(unitBox, railMat, Math.max(1, balconyBuildings.length));

    const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25 });
    const acInst = new THREE.InstancedMesh(unitBox, acMat, Math.max(1, acBuildings.length));
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });
    const pipeInst = new THREE.InstancedMesh(unitCyl, pipeMat, Math.max(1, Math.ceil(bCount / 2)));
    const meterInst = new THREE.InstancedMesh(unitBox, railMat, Math.max(1, Math.ceil(bCount / 2)));

    const tankMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const tankInst = new THREE.InstancedMesh(unitCyl, tankMat, Math.max(1, tankBuildings.length));

    // Enterable doorway warm threshold markers
    const enterThresholdMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    const enterFrameMat = new THREE.MeshStandardMaterial({ color: 0x5c3822, roughness: 0.6 });

    // Multilingual shop signboards keyed strictly to buildingCatalog
    const signGeo = new THREE.PlaneGeometry(5.8, 1.5);
    const signMats = new Map<string, THREE.MeshStandardMaterial>();
    this.textures.shopSignTextures.forEach((tex, key) => {
      const m = new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        emissive: new THREE.Color(0xfff1d0),
        emissiveMap: tex,
        emissiveIntensity: 0.14,
        roughness: 0.45,
      });
      signMats.set(key, m);
      this.nightEmissives.push(m);
    });

    let awIdx = 0;
    let openIdx = 0;
    let closedIdx = 0;
    let shelfIdx = 0;
    let curtIdx = 0;
    let doorIdx = 0;
    let balIdx = 0;
    let acIdx = 0;
    let tankIdx = 0;
    let pipeIdx = 0;

    layout.buildings.forEach((b, i) => {
      // Roof cornice / parapet
      _dummy.position.set(b.x, b.height + 0.35, b.z);
      _dummy.rotation.set(0, b.rotation, 0);
      _dummy.scale.set(b.width + 0.35, 0.7, b.depth + 0.35);
      _dummy.updateMatrix();
      parapetInst.setMatrixAt(i, _dummy.matrix);
      _color.setHex(b.trimColor);
      parapetInst.setColorAt(i, _color);

      const fwdX = Math.sin(b.rotation);
      const fwdZ = Math.cos(b.rotation);
      const rightX = Math.cos(b.rotation);
      const rightZ = -Math.sin(b.rotation);

      if (i % 2 === 0 && pipeIdx < pipeInst.count) {
        _dummy.position.set(
          b.x + fwdX * (b.depth * 0.5 + 0.1) + rightX * (b.width * 0.44),
          b.height * 0.48,
          b.z + fwdZ * (b.depth * 0.5 + 0.1) + rightZ * (b.width * 0.44),
        );
        _dummy.rotation.set(0, b.rotation, 0);
        _dummy.scale.set(0.14, b.height * 0.96, 0.14);
        _dummy.updateMatrix();
        pipeInst.setMatrixAt(pipeIdx, _dummy.matrix);

        _dummy.position.set(
          b.x + fwdX * (b.depth * 0.5 + 0.14) - rightX * (b.width * 0.4),
          1.45,
          b.z + fwdZ * (b.depth * 0.5 + 0.14) - rightZ * (b.width * 0.4),
        );
        _dummy.scale.set(0.36, 0.46, 0.16);
        _dummy.updateMatrix();
        meterInst.setMatrixAt(pipeIdx, _dummy.matrix);
        pipeIdx++;
      }

      if (b.hasShop) {
        _dummy.position.set(b.x + fwdX * (b.depth * 0.5 + 1.1), 3.12, b.z + fwdZ * (b.depth * 0.5 + 1.1));
        _dummy.rotation.set(0.22, b.rotation, 0, 'YXZ');
        _dummy.scale.set(b.width * 0.86, 0.14, 2.25);
        _dummy.updateMatrix();
        _dummy.rotation.order = 'XYZ';
        awningInst.setMatrixAt(awIdx, _dummy.matrix);
        _color.setHex(b.awningColor ?? 0xb91c1c);
        awningInst.setColorAt(awIdx, _color);
        awIdx++;

        if (b.shutterOpen) {
          _dummy.position.set(b.x + fwdX * (b.depth * 0.5 + 0.14), 2.86, b.z + fwdZ * (b.depth * 0.5 + 0.14));
          _dummy.rotation.set(0, b.rotation, 0);
          _dummy.scale.set(b.width * 0.76, 0.42, 0.24);
          _dummy.updateMatrix();
          openShutterInst.setMatrixAt(openIdx, _dummy.matrix);

          _dummy.position.set(b.x + fwdX * (b.depth * 0.5 + 0.06), 1.48, b.z + fwdZ * (b.depth * 0.5 + 0.06));
          _dummy.scale.set(b.width * 0.72, 2.4, 0.14);
          _dummy.updateMatrix();
          shopGlowInst.setMatrixAt(openIdx, _dummy.matrix);

          const pColors = getShelfProductColors(b.shopCategory);
          for (let s = 0; s < 2; s++) {
            _dummy.position.set(
              b.x + fwdX * (b.depth * 0.5 + 0.14),
              0.82 + s * 0.82,
              b.z + fwdZ * (b.depth * 0.5 + 0.14),
            );
            _dummy.scale.set(b.width * 0.62, 0.2, 0.22);
            _dummy.updateMatrix();
            shelfInst.setMatrixAt(shelfIdx, _dummy.matrix);
            _color.setHex(pColors[(i + s) % pColors.length]);
            shelfInst.setColorAt(shelfIdx, _color);
            shelfIdx++;
          }

          if (openIdx % 3 === 0 && curtIdx < curtainInst.count) {
            _dummy.position.set(
              b.x + fwdX * (b.depth * 0.5 + 0.34) - rightX * (b.width * 0.26),
              1.95,
              b.z + fwdZ * (b.depth * 0.5 + 0.34) - rightZ * (b.width * 0.26),
            );
            _dummy.scale.set(0.9, 1.85, 0.06);
            _dummy.updateMatrix();
            curtainInst.setMatrixAt(curtIdx, _dummy.matrix);
            _color.setHex(b.awningColor ?? 0xd97706);
            curtainInst.setColorAt(curtIdx, _color);
            curtIdx++;
          }

          if (Math.hypot(b.x, b.z) < 220 && openIdx % 4 === 0 && this.fanPivots.length < 24) {
            const fanGroup = new THREE.Group();
            fanGroup.position.set(
              b.x + fwdX * (b.depth * 0.5 + 0.85),
              2.82,
              b.z + fwdZ * (b.depth * 0.5 + 0.85),
            );
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 6), railMat);
            fanGroup.add(hub);
            for (let bl = 0; bl < 3; bl++) {
              const blade = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.12), acMat);
              const ang = (bl / 3) * Math.PI * 2;
              blade.rotation.y = ang;
              blade.position.set(Math.cos(ang) * 0.3, 0, -Math.sin(ang) * 0.3);
              fanGroup.add(blade);
            }
            this.scene.add(fanGroup);
            this.fanPivots.push(fanGroup);
          }

          openIdx++;
        } else {
          _dummy.position.set(b.x + fwdX * (b.depth * 0.5 + 0.12), 1.45, b.z + fwdZ * (b.depth * 0.5 + 0.12));
          _dummy.rotation.set(0, b.rotation, 0);
          _dummy.scale.set(b.width * 0.74, 2.7, 0.16);
          _dummy.updateMatrix();
          closedShutterInst.setMatrixAt(closedIdx++, _dummy.matrix);
        }

        // Category-matched unique shop signboard within 330m radius
        if (b.signKey && Math.hypot(b.x, b.z) < 330) {
          const smat = signMats.get(b.signKey);
          if (smat) {
            const signMesh = new THREE.Mesh(signGeo, smat);
            signMesh.position.set(
              b.x + fwdX * (b.depth * 0.5 + 0.22),
              4.0,
              b.z + fwdZ * (b.depth * 0.5 + 0.22),
            );
            signMesh.rotation.y = b.rotation;
            this.scene.add(signMesh);
          }
        }
      } else if (doorIdx < doorInst.count) {
        _dummy.position.set(b.x + fwdX * (b.depth * 0.5 + 0.08), 1.2, b.z + fwdZ * (b.depth * 0.5 + 0.08));
        _dummy.rotation.set(0, b.rotation, 0);
        _dummy.scale.set(1.35, 2.4, 0.12);
        _dummy.updateMatrix();
        doorInst.setMatrixAt(doorIdx++, _dummy.matrix);
      }

      // Enterable building doorway highlight & interaction anchor
      if (b.enterable && b.interiorType) {
        const doorX = b.x + fwdX * (b.depth * 0.5 + 0.95);
        const doorZ = b.z + fwdZ * (b.depth * 0.5 + 0.95);
        const stepPad = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 1.3), enterThresholdMat);
        stepPad.position.set(doorX, 0.04, doorZ);
        stepPad.rotation.y = b.rotation;
        this.scene.add(stepPad);

        const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.75, 0.24), enterFrameMat);
        portalFrame.position.set(
          b.x + fwdX * (b.depth * 0.5 + 0.16),
          1.38,
          b.z + fwdZ * (b.depth * 0.5 + 0.16),
        );
        portalFrame.rotation.y = b.rotation;
        this.scene.add(portalFrame);

        this.enterableDoors.push({
          id: b.id,
          title: b.shopName ?? getInteriorLabel(b.interiorType),
          subtitle: getInteriorLabel(b.interiorType),
          interiorType: b.interiorType,
          doorX,
          doorZ,
          returnX: b.x + fwdX * (b.depth * 0.5 + 2.5),
          returnZ: b.z + fwdZ * (b.depth * 0.5 + 2.5),
          returnYaw: b.rotation,
          seed: i + 300,
        });
      }

      if (b.hasBalcony && balIdx < balconyInst.count) {
        _dummy.position.set(b.x + fwdX * (b.depth * 0.5 + 0.52), 5.3, b.z + fwdZ * (b.depth * 0.5 + 0.52));
        _dummy.rotation.set(0, b.rotation, 0);
        _dummy.scale.set(b.width * 0.54, 0.22, 1.1);
        _dummy.updateMatrix();
        balconyInst.setMatrixAt(balIdx, _dummy.matrix);

        _dummy.position.set(b.x + fwdX * (b.depth * 0.5 + 1.02), 5.68, b.z + fwdZ * (b.depth * 0.5 + 1.02));
        _dummy.scale.set(b.width * 0.54, 0.52, 0.08);
        _dummy.updateMatrix();
        railInst.setMatrixAt(balIdx, _dummy.matrix);
        balIdx++;
      }

      if (b.hasAC && acIdx < acInst.count) {
        _dummy.position.set(
          b.x + fwdX * (b.depth * 0.5 + 0.28) + rightX * (b.width * 0.25),
          4.8,
          b.z + fwdZ * (b.depth * 0.5 + 0.28) + rightZ * (b.width * 0.25),
        );
        _dummy.rotation.set(0, b.rotation, 0);
        _dummy.scale.set(0.85, 0.58, 0.42);
        _dummy.updateMatrix();
        acInst.setMatrixAt(acIdx++, _dummy.matrix);
      }

      if (b.hasRoofTank && tankIdx < tankInst.count) {
        _dummy.position.set(
          b.x + rightX * (b.width * 0.22),
          b.height + 1.35,
          b.z + rightZ * (b.width * 0.22),
        );
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1.25, 1.35, 1.25);
        _dummy.updateMatrix();
        tankInst.setMatrixAt(tankIdx, _dummy.matrix);
        _color.setHex(tankIdx % 2 === 0 ? 0x18181b : 0x0284c7);
        tankInst.setColorAt(tankIdx, _color);
        tankIdx++;
      }
    });

    const finalizeInst = (inst: THREE.InstancedMesh, count: number) => {
      inst.count = Math.max(0, count);
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      if (inst.count > 0) this.scene.add(inst);
    };

    finalizeInst(parapetInst, bCount);
    finalizeInst(awningInst, awIdx);
    finalizeInst(openShutterInst, openIdx);
    finalizeInst(closedShutterInst, closedIdx);
    finalizeInst(shopGlowInst, openIdx);
    finalizeInst(shelfInst, shelfIdx);
    finalizeInst(curtainInst, curtIdx);
    finalizeInst(doorInst, doorIdx);
    finalizeInst(balconyInst, balIdx);
    finalizeInst(railInst, balIdx);
    finalizeInst(acInst, acIdx);
    finalizeInst(pipeInst, pipeIdx);
    finalizeInst(meterInst, pipeIdx);
    finalizeInst(tankInst, tankIdx);

    this.colliders.push(...layout.buildingAABBs);
    for (const b of layout.buildings) this.buildingHeights.push(b.height);

    // 7. Instanced Neem & Banyan Shade Trees
    if (layout.trees.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 3.2, 7);
      const canopyGeo = new THREE.DodecahedronGeometry(2.3, 1);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.92 });
      const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
      this.applyWindSwayShader(canopyMat, 0.14, 1.3);

      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, layout.trees.length);
      const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, layout.trees.length);
      canopyInst.castShadow = true;

      layout.trees.forEach((tr, idx) => {
        _dummy.position.set(tr.x, 1.6 * tr.scale, tr.z);
        _dummy.rotation.set(0, idx * 1.1, 0);
        _dummy.scale.setScalar(tr.scale);
        _dummy.updateMatrix();
        trunkInst.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(tr.x, 4.1 * tr.scale, tr.z);
        _dummy.scale.set(tr.scale * 1.1, tr.scale * 0.9, tr.scale * 1.1);
        _dummy.updateMatrix();
        canopyInst.setMatrixAt(idx, _dummy.matrix);
        _color.setHex(idx % 2 === 0 ? 0x3b6e35 : 0x4b7d3b);
        canopyInst.setColorAt(idx, _color);

        this.colliders.push({
          minX: tr.x - 0.5,
          maxX: tr.x + 0.5,
          minZ: tr.z - 0.5,
          maxZ: tr.z + 0.5,
        });
        this.buildingHeights.push(4.5);
      });
      trunkInst.computeBoundingSphere();
      canopyInst.computeBoundingSphere();
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
      this.scene.add(trunkInst, canopyInst);
    }

    // 8. Instanced Streetlights + Overhead Utility Wires
    if (layout.streetLights.length > 0) {
      const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6.2, 6);
      const armGeo = new THREE.BoxGeometry(0.1, 0.1, 1.3);
      const bulbGeo = new THREE.SphereGeometry(0.24, 8, 8);

      const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.6 });
      this.lampBulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: new THREE.Color(0xffbe55),
        emissiveIntensity: 0.15,
        roughness: 0.2,
      });
      this.nightEmissives.push(this.lampBulbMat);

      const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, layout.streetLights.length);
      const armInst = new THREE.InstancedMesh(armGeo, poleMat, layout.streetLights.length);
      const bulbInst = new THREE.InstancedMesh(bulbGeo, this.lampBulbMat, layout.streetLights.length);

      layout.streetLights.forEach((sl, idx) => {
        const fwdX = Math.sin(sl.yaw);
        const fwdZ = Math.cos(sl.yaw);
        _dummy.position.set(sl.x, 3.1, sl.z);
        _dummy.rotation.set(0, sl.yaw, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        poleInst.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(sl.x + fwdX * 0.55, 6.1, sl.z + fwdZ * 0.55);
        _dummy.updateMatrix();
        armInst.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(sl.x + fwdX * 1.1, 5.95, sl.z + fwdZ * 1.1);
        _dummy.updateMatrix();
        bulbInst.setMatrixAt(idx, _dummy.matrix);
      });
      poleInst.computeBoundingSphere();
      armInst.computeBoundingSphere();
      bulbInst.computeBoundingSphere();
      this.scene.add(poleInst, armInst, bulbInst);

      const wirePairs: { mx: number; mz: number; len: number; yaw: number }[] = [];
      for (let i = 0; i < layout.streetLights.length && wirePairs.length < 180; i++) {
        const a = layout.streetLights[i];
        for (let j = i + 1; j < layout.streetLights.length; j++) {
          const b = layout.streetLights[j];
          const rotDiff = Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)));
          if (rotDiff > 0.45) continue;
          const mx = (a.x + b.x) * 0.5;
          const mz = (a.z + b.z) * 0.5;
          if (Math.hypot(mx, mz) < 54) continue;
          const d = distance2D(a.x, a.z, b.x, b.z);
          if (d > 14 && d < 36) {
            wirePairs.push({ mx, mz, len: d, yaw: Math.atan2(b.x - a.x, b.z - a.z) });
            break;
          }
        }
      }
      if (wirePairs.length > 0) {
        const wireMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
        const wireInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.018, 1), wireMat, wirePairs.length);
        wirePairs.forEach((wp, idx) => {
          _dummy.position.set(wp.mx, 6.02, wp.mz);
          _dummy.rotation.set(0, wp.yaw, 0);
          _dummy.scale.set(1, 1, wp.len);
          _dummy.updateMatrix();
          wireInst.setMatrixAt(idx, _dummy.matrix);
        });
        wireInst.computeBoundingSphere();
        this.scene.add(wireInst);
      }
    }

    // 9. Animated Traffic Signals at Gulzar Houz & Madina Circle
    const signalSpots: [number, number, number][] = [
      [11, -152, 0],
      [-11, -178, Math.PI],
      [42, -372, 0.4],
      [68, -398, -2.7],
    ];
    const sigPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    signalSpots.forEach(([sx, sz, rot], idx) => {
      const sigGroup = new THREE.Group();
      sigGroup.position.set(sx, 0, sz);
      sigGroup.rotation.y = rot;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.6, 8), sigPoleMat);
      pole.position.y = 2.3;
      sigGroup.add(pole);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.36), sigPoleMat);
      housing.position.y = 4.2;
      sigGroup.add(housing);

      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
      const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.1 });

      [
        [4.55, redMat],
        [4.2, amberMat],
        [3.85, greenMat],
      ].forEach(([ly, lmat]) => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lmat as THREE.MeshStandardMaterial);
        bulb.position.set(0, ly as number, 0.19);
        sigGroup.add(bulb);
      });

      this.scene.add(sigGroup);
      this.trafficSignals.push({
        x: sx,
        z: sz,
        redMat,
        amberMat,
        greenMat,
        phaseOffset: idx * 3.5,
        isRed: false,
      });
    });

    // 10. Parked Motorbikes, Scooters & Auto-Rickshaws along curbs
    if (layout.parkedBikes.length > 0) {
      const bikeGeo = new THREE.BoxGeometry(0.45, 0.72, 1.55);
      const bikeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
      const bikeInst = new THREE.InstancedMesh(bikeGeo, bikeMat, layout.parkedBikes.length);
      layout.parkedBikes.forEach((pb, idx) => {
        _dummy.position.set(pb.x, 0.48, pb.z);
        _dummy.rotation.set(0, pb.yaw, 0.12);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        bikeInst.setMatrixAt(idx, _dummy.matrix);
        _color.setHex(pb.color);
        bikeInst.setColorAt(idx, _color);
      });
      bikeInst.computeBoundingSphere();
      if (bikeInst.instanceColor) bikeInst.instanceColor.needsUpdate = true;
      this.scene.add(bikeInst);
    }

    const parkedAutoSpots: [number, number, number][] = [
      [28, 34, -0.5],
      [30, 38, -0.4],
      [32, 42, -0.45],
      [-32, -32, 2.2],
      [-35, -36, 2.3],
      [16, -158, 0.3],
      [18, -163, 0.25],
      [44, -365, -0.6],
      [47, -370, -0.55],
      [-64, 52, 0.7],
      [-67, 56, 0.65],
      [12, 130, 0.1],
      [-12, 140, 3.0],
      [20, -240, 0.2],
    ];
    parkedAutoSpots.forEach(([ax, az, ayaw], idx) => {
      const kind: VehicleKind = idx % 3 === 0 ? 'auto_share' : idx % 2 === 0 ? 'auto_classic' : 'auto_weathered';
      const auto = createVehicleMesh(kind, this.textures.contactShadowMap, idx);
      auto.group.position.set(ax, 0, az);
      auto.group.rotation.y = ayaw;
      this.scene.add(auto.group);
      this.vehicleHeadlightMats.push(auto.headlightMat);
    });

    // 11. Warm Evening/Night Hero PointLights (capped at 4)
    const nightAnchorSpots: [number, number, number, number][] = [
      [0, 14, 0, 0xffaa44],
      [-70, 5, 36, 0xffb74d],
      [-135, 5, -18, 0xff9f43],
      [0, 6, -165, 0xffc069],
    ];
    for (const [lx, ly, lz, hex] of nightAnchorSpots) {
      const pl = new THREE.PointLight(hex, 0, 72, 1.5);
      pl.position.set(lx, ly, lz);
      this.scene.add(pl);
      this.nightLights.push(pl);
    }
  }

  private buildSteamParticles() {
    if (this.steamAnchors.length === 0) return;
    const count = this.steamAnchors.length * 6;
    const steamGeo = new THREE.SphereGeometry(0.16, 6, 6);
    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const inst = new THREE.InstancedMesh(steamGeo, steamMat, count);
    this.steamInst = inst;
    this.scene.add(inst);

    const rng = createRng(5501);
    for (let i = 0; i < count; i++) {
      const life = 1.6 + rng() * 1.0;
      this.steamParticles.push({
        anchorIdx: i % this.steamAnchors.length,
        age: rng() * life,
        life,
        offsetX: (rng() - 0.5) * 0.22,
        offsetZ: (rng() - 0.5) * 0.22,
        driftX: (rng() - 0.5) * 0.25,
        driftZ: (rng() - 0.5) * 0.25,
      });
    }
  }

  private updateSteamParticles(dt: number) {
    if (!this.steamInst) return;
    for (let i = 0; i < this.steamParticles.length; i++) {
      const p = this.steamParticles[i];
      p.age += dt;
      if (p.age >= p.life) p.age -= p.life;
      const t = p.age / p.life;
      const anchor = this.steamAnchors[p.anchorIdx];
      const px = anchor.x + p.offsetX + p.driftX * t;
      const py = anchor.y + t * 1.45;
      const pz = anchor.z + p.offsetZ + p.driftZ * t;
      const s = (0.45 + t * 1.1) * (1 - t * 0.4);

      _dummy.position.set(px, py, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(Math.max(0.05, s));
      _dummy.updateMatrix();
      this.steamInst.setMatrixAt(i, _dummy.matrix);
    }
    this.steamInst.instanceMatrix.needsUpdate = true;
  }

  private buildPlayer() {
    this.playerRig = createCharacterRig({
      gender: 'male',
      language: 'hi-IN',
      demographic: 'male_young',
      outfit: 'kurta_pyjama',
      heightScale: 1.04,
      buildScale: 1.0,
      skinColor: 0xa56f49,
      topColor: 0xe67e22,
      bottomColor: 0x1e293b,
      accentColor: 0xf59e0b,
      footwearColor: 0x3f2e21,
      hairColor: 0x18181b,
      hairStyle: 'side_swept',
      facialHair: 'trimmed_beard',
      fabricKind: 'khadi',
      hasWatch: true,
      walkStyle: 'casual',
      isPlayer: true,
      fabricPatterns: this.textures.fabricPatterns,
      shadowMap: this.textures.contactShadowMap,
    });
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);
  }

  private populateNPCs() {
    const rng = createRng(2026);
    const maleNames = [
      'Salman', 'Rizwan', 'Farhan', 'Imran', 'Mahesh', 'Tariq', 'Irfan', 'Arjun',
      'Azhar', 'Kiran', 'Sohail', 'Venkat', 'Yusuf', 'Karthik', 'Nadeem', 'Ravi',
      'Sadiq', 'Prakash', 'Wasim', 'Srinivas',
    ];
    const femaleNames = [
      'Ayesha', 'Zainab', 'Sana', 'Amina', 'Lakshmi', 'Fathima', 'Nadia', 'Priya',
      'Heena', 'Kavitha', 'Shabnam', 'Ananya', 'Mehreen', 'Deepika', 'Ruqaiya', 'Divya',
      'Padma', 'Zoya', 'Swathi', 'Sameena',
    ];
    const childNames = ['Ayaan', 'Zoya', 'Rohan', 'Sara', 'Bilal', 'Anvi'];

    const addNPC = (
      x: number,
      z: number,
      role: NPCRole,
      behavior: NPCEntity['behavior'],
      yaw = 0,
      fromNodeId?: string,
      toNodeId?: string,
      forcedGender?: Gender,
    ) => {
      const idx = this.npcs.length;
      const app = generateCharacterAppearance(role, rng, idx, forcedGender);
      if (behavior === 'tourist_photo') app.hasCamera = true;
      const rig = createCharacterRig({
        ...app,
        fabricPatterns: this.textures.fabricPatterns,
        shadowMap: this.textures.contactShadowMap,
      });
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = yaw;
      this.scene.add(rig.root);

      const isChild = app.demographic.startsWith('child');
      const name = isChild
        ? childNames[idx % childNames.length]
        : app.gender === 'female'
          ? femaleNames[idx % femaleNames.length]
          : maleNames[idx % maleNames.length];

      const baseSpeed =
        app.walkStyle === 'elder'
          ? 1.12
          : isChild
            ? 1.65
            : app.walkStyle === 'brisk'
              ? 1.85
              : 1.38 + rng() * 0.45;

      this.npcs.push({
        id: `npc_${idx}`,
        name,
        role,
        gender: app.gender,
        language: app.language,
        demographic: app.demographic,
        walkStyle: app.walkStyle,
        rig,
        x,
        z,
        yaw,
        speed: behavior === 'walker' ? baseSpeed : 0,
        baseSpeed,
        gaitPhase: rng() * Math.PI * 2,
        behavior,
        fromNodeId,
        toNodeId,
        laneSide: rng() < 0.5 ? -1 : 1,
        homeX: x,
        homeZ: z,
        speechText: '',
        speechTimer: 0,
        speechCooldown: 2 + rng() * 14,
      });
    };

    // 1. High-density Walkers across all road segments (200+ total Old City population)
    const walkerRoles: NPCRole[] = [
      'pedestrian', 'student', 'family', 'elder', 'tourist', 'office', 'pedestrian', 'family', 'child',
    ];
    for (const seg of ROAD_SEGMENTS) {
      const a = ROAD_NODES_BY_ID.get(seg.from);
      const b = ROAD_NODES_BY_ID.get(seg.to);
      if (!a || !b) continue;

      const midDist = Math.hypot((a.x + b.x) * 0.5, (a.z + b.z) * 0.5);
      let count = seg.type === 'bazaar' ? 8 : seg.type === 'arterial' ? 6 : 4;
      if (midDist < 190) count += 3;
      if (seg.id.startsWith('r_laad') || seg.id === 'r_cm_s1') count = 11;

      for (let i = 0; i < count; i++) {
        const t = 0.08 + rng() * 0.84;
        const side = rng() < 0.5 ? -1 : 1;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len;
        const nz = dx / len;
        const offset = seg.pedestrianOnly
          ? (rng() - 0.5) * (seg.width * 0.78)
          : side * (seg.width * 0.48 + 0.5 + rng() * 0.9);

        const px = a.x + dx * t + nx * offset;
        const pz = a.z + dz * t + nz * offset;
        const role = walkerRoles[Math.floor(rng() * walkerRoles.length)];
        const goForward = rng() < 0.5;
        addNPC(
          px,
          pz,
          role,
          'walker',
          Math.atan2(goForward ? dx : -dx, goForward ? dz : -dz),
          goForward ? seg.from : seg.to,
          goForward ? seg.to : seg.from,
        );
      }
    }

    // 2. Bustling Charminar Plaza Tourists, Families, Students & Children
    for (let i = 0; i < 30; i++) {
      const ang = (i / 30) * Math.PI * 2 + rng() * 0.22;
      const rad = 16 + rng() * 16;
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const faceCharminar = Math.atan2(-px, -pz);
      const role: NPCRole =
        i % 6 === 0 ? 'child' : i % 3 === 0 ? 'tourist' : i % 2 === 0 ? 'family' : 'friend';
      addNPC(
        px,
        pz,
        role,
        i % 3 === 0 ? 'tourist_photo' : 'friend_talk',
        faceCharminar,
      );
    }

    // Auto drivers standing by auto stands
    addNPC(26.5, 35, 'autodriver', 'friend_talk', -1.2, undefined, undefined, 'male');
    addNPC(-30.5, -31, 'autodriver', 'friend_talk', 1.5, undefined, undefined, 'male');
    addNPC(42.5, -365, 'autodriver', 'friend_talk', 0.8, undefined, undefined, 'male');
    addNPC(-62.5, 53, 'autodriver', 'friend_talk', 0.5, undefined, undefined, 'male');

    // 3. Shopkeepers & Shoppers in Laad Bazaar & Pathergatti
    for (let lx = -46; lx >= -255; lx -= 14) {
      const zMid = -4 + (lx + 36) * 0.115;
      addNPC(lx, zMid - 5.2, 'shopkeeper', 'shopkeeper', 0);
      addNPC(lx + 6, zMid + 5.2, 'shopkeeper', 'shopkeeper', Math.PI);
      addNPC(
        lx - 2,
        zMid + (rng() - 0.5) * 3,
        rng() < 0.5 ? 'family' : 'friend',
        'friend_talk',
        rng() * Math.PI * 2,
      );
    }

    // 4. Street Stall Vendors
    for (const st of STALLS) {
      addNPC(st.x + 1.4, st.z + 0.4, 'vendor', 'vendor', st.rotation);
    }

    // 5. Seated NPCs on alternating benches
    BENCHES.forEach((b, idx) => {
      if (idx % 2 === 1) {
        addNPC(b.x, b.z, 'elder', 'sitter', b.rotation);
      }
    });

    // 6. Lively foreground locals near South Approach spawn (balanced male & female voices)
    addNPC(-4.4, 49, 'pedestrian', 'friend_talk', 1.2, undefined, undefined, 'male');
    addNPC(-2.9, 48.5, 'family', 'friend_talk', -1.8, undefined, undefined, 'female');
    addNPC(5.4, 44, 'tourist', 'tourist_photo', Math.PI - 0.15, undefined, undefined, 'female');
    addNPC(6.8, 45.2, 'student', 'friend_talk', Math.PI + 0.3, undefined, undefined, 'male');
    addNPC(-5.2, 62, 'office', 'walker', 3.05, 'n_cm_s1', 'n_cm_s');
    addNPC(4.9, 59, 'shopkeeper', 'friend_talk', -1.4, undefined, undefined, 'male');
    addNPC(-6.5, 55, 'family', 'friend_talk', 1.5, undefined, undefined, 'female');
    addNPC(6.2, 66, 'pedestrian', 'friend_talk', -1.6, undefined, undefined, 'female');
  }

  private populateVehicles() {
    const rng = createRng(1991);
    const drivableSegments = ROAD_SEGMENTS.filter((s) => !s.pedestrianOnly);

    const spawnCount = 138;
    for (let i = 0; i < spawnCount; i++) {
      const seg =
        i < 4
          ? (drivableSegments.find((s) => s.id === 'r_cm_s1') ?? drivableSegments[0])
          : drivableSegments[i % drivableSegments.length];
      const a = ROAD_NODES_BY_ID.get(seg.from);
      const b = ROAD_NODES_BY_ID.get(seg.to);
      if (!a || !b) continue;

      let kind: VehicleKind = 'auto_classic';
      const r = rng();
      if (seg.type === 'arterial' && seg.width >= 14 && r < 0.09) {
        kind = 'bus';
      } else if (r < 0.22) {
        kind = 'auto_classic';
      } else if (r < 0.32) {
        kind = 'auto_passenger';
      } else if (r < 0.38) {
        kind = 'auto_weathered';
      } else if (r < 0.44) {
        kind = 'auto_share';
      } else if (r < 0.54) {
        kind = 'bike_commuter';
      } else if (r < 0.61) {
        kind = 'bike_sport';
      } else if (r < 0.67) {
        kind = 'bike_cruiser';
      } else if (r < 0.76) {
        kind = 'scooter';
      } else if (r < 0.82) {
        kind = 'delivery_moped';
      } else if (r < 0.86) {
        kind = 'bicycle';
      } else if (r < 0.90) {
        kind = 'car_hatchback';
      } else if (r < 0.93) {
        kind = 'car_sedan';
      } else if (r < 0.96) {
        kind = 'car_suv';
      } else if (r < 0.975) {
        kind = 'car_classic';
      } else if (seg.type !== 'lane') {
        kind = 'goods_carrier';
      } else {
        kind = 'pushcart';
      }

      const built = createVehicleMesh(kind, this.textures.contactShadowMap, i);
      this.vehicleHeadlightMats.push(built.headlightMat);

      const forward = i % 2 === 0;
      const fromId = forward ? seg.from : seg.to;
      const toId = forward ? seg.to : seg.from;
      const fromNode = ROAD_NODES_BY_ID.get(fromId)!;
      const toNode = ROAD_NODES_BY_ID.get(toId)!;

      const dx = toNode.x - fromNode.x;
      const dz = toNode.z - fromNode.z;
      const segLen = Math.hypot(dx, dz) || 1;
      const progress = 0.08 + ((i * 0.19 + rng() * 0.14) % 0.84);

      const ux = dx / segLen;
      const uz = dz / segLen;
      const leftX = uz;
      const leftZ = -ux;
      const laneOffset = seg.width * 0.24;

      const vx = fromNode.x + dx * progress + leftX * laneOffset;
      const vz = fromNode.z + dz * progress + leftZ * laneOffset;
      const yaw = Math.atan2(dx, dz);

      built.group.position.set(vx, 0, vz);
      built.group.rotation.y = yaw;
      this.scene.add(built.group);

      const maxSpeed =
        kind === 'pushcart' ? 2.1
        : kind === 'bicycle' ? 3.8
        : kind === 'bus' ? 6.2
        : kind === 'goods_carrier' ? 6.8
        : kind.startsWith('auto_') ? 8.0
        : kind.startsWith('bike_') || kind === 'scooter' || kind === 'delivery_moped' ? 10.0
        : 8.8;

      this.vehicles.push({
        id: `veh_${i}`,
        built,
        x: vx,
        z: vz,
        yaw,
        prevYaw: yaw,
        speed: maxSpeed * 0.65,
        prevSpeed: maxSpeed * 0.65,
        maxSpeed,
        fromNodeId: fromId,
        toNodeId: toId,
        seg,
        progress,
        segLen,
        bouncePhase: rng() * 6,
      });
    }
  }

  private populateAnimals() {
    const rng = createRng(9944);

    // 1. Pigeon flocks at Charminar Plaza & Mecca Masjid Courtyard
    for (let i = 0; i < 26; i++) {
      const atMecca = i >= 16;
      const cx = atMecca ? -115 : i % 2 === 0 ? 18 : -18;
      const cz = atMecca ? 132 : -15;
      const x = cx + (rng() - 0.5) * 16;
      const z = cz + (rng() - 0.5) * 16;
      const rig = createAnimalRig('pigeon', this.textures.contactShadowMap, i);
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = rng() * Math.PI * 2;
      this.scene.add(rig.group);
      this.animals.push({
        rig,
        kind: 'pigeon',
        x,
        y: 0,
        z,
        yaw: rig.group.rotation.y,
        homeX: cx,
        homeZ: cz,
        targetX: x,
        targetZ: z,
        speed: 0.7,
        state: 'idle',
        timer: 1 + rng() * 3,
        flapPhase: rng() * 6,
        soundCooldown: 4 + rng() * 8,
      });
    }

    // 2. Street Sparrows near tea stalls, Gulzar Houz & South Approach
    const sparrowCenters: [number, number][] = [
      [-68, 42],
      [6, 54],
      [4, -152],
      [-92, -12],
    ];
    for (let i = 0; i < 12; i++) {
      const [cx, cz] = sparrowCenters[i % sparrowCenters.length];
      const x = cx + (rng() - 0.5) * 8;
      const z = cz + (rng() - 0.5) * 8;
      const rig = createAnimalRig('sparrow', this.textures.contactShadowMap, i);
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = rng() * Math.PI * 2;
      this.scene.add(rig.group);
      this.animals.push({
        rig,
        kind: 'sparrow',
        x,
        y: 0,
        z,
        yaw: rig.group.rotation.y,
        homeX: cx,
        homeZ: cz,
        targetX: x,
        targetZ: z,
        speed: 1.1,
        state: 'idle',
        timer: 1 + rng() * 2,
        flapPhase: rng() * 6,
        soundCooldown: 5 + rng() * 10,
      });
    }

    // 3. Street Dogs & Puppies
    const dogSpots: [number, number, boolean, boolean][] = [
      [-48, 22, true, false],
      [42, -24, false, false],
      [-110, -24, true, false],
      [18, -148, false, false],
      [-160, 75, true, false],
      [140, 28, false, false],
      [-230, 180, true, false],
      [150, -170, false, false],
      [-65, -172, true, false],
      [25, 220, false, false],
      [10, 62, false, false],
      [-12, 46, false, true],
      [-95, -14, false, true],
      [22, -150, false, true],
      [-72, 48, false, true],
      [145, 26, false, true],
    ];
    dogSpots.forEach(([x, z, sleeping, isPuppy], idx) => {
      const kind: AnimalKind = isPuppy ? 'puppy' : 'dog';
      const rig = createAnimalRig(kind, this.textures.contactShadowMap, idx);
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = rng() * Math.PI * 2;
      if (sleeping) rig.bodyGroup.scale.y = 0.45;
      this.scene.add(rig.group);
      this.animals.push({
        rig,
        kind,
        x,
        y: 0,
        z,
        yaw: rig.group.rotation.y,
        homeX: x,
        homeZ: z,
        targetX: x,
        targetZ: z,
        speed: isPuppy ? 2.0 : 1.6,
        state: sleeping ? 'sleep' : 'walk',
        timer: 2 + rng() * 5,
        flapPhase: 0,
        soundCooldown: 8 + rng() * 14,
      });
    });

    // 4. Cats sitting near shops
    const catSpots: [number, number][] = [
      [-80, 48],
      [-125, -10],
      [50, 18],
      [-20, -100],
      [190, 165],
      [-210, -25],
      [14, 70],
      [-45, -12],
    ];
    catSpots.forEach(([x, z], idx) => {
      const rig = createAnimalRig('cat', this.textures.contactShadowMap, idx);
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = rng() * Math.PI * 2;
      this.scene.add(rig.group);
      this.animals.push({
        rig,
        kind: 'cat',
        x,
        y: 0,
        z,
        yaw: rig.group.rotation.y,
        homeX: x,
        homeZ: z,
        targetX: x,
        targetZ: z,
        speed: 1.1,
        state: 'idle',
        timer: 3 + rng() * 5,
        flapPhase: 0,
        soundCooldown: 10 + rng() * 14,
      });
    });

    // 5. Crows flying between rooftops & poles
    for (let i = 0; i < 8; i++) {
      const x = (rng() - 0.5) * 260;
      const z = (rng() - 0.5) * 260;
      const rig = createAnimalRig('crow', this.textures.contactShadowMap, i);
      rig.group.position.set(x, 8.5, z);
      this.scene.add(rig.group);
      this.animals.push({
        rig,
        kind: 'crow',
        x,
        y: 8.5,
        z,
        yaw: rng() * Math.PI * 2,
        homeX: x,
        homeZ: z,
        targetX: x + 24,
        targetZ: z - 18,
        speed: 5.2,
        state: 'fly',
        timer: 4 + rng() * 4,
        flapPhase: rng() * 6,
        soundCooldown: 9 + rng() * 12,
      });
    }

    // 6. Calm Desi Cows in Old City lanes & bazaars
    const cowSpots: [number, number][] = [
      [185, 178],
      [-248, -220],
      [-185, 290],
      [255, -220],
      [-145, 92],
      [62, -74],
    ];
    cowSpots.forEach(([x, z], idx) => {
      const rig = createAnimalRig('cow', this.textures.contactShadowMap, idx);
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = rng() * Math.PI * 2;
      this.scene.add(rig.group);
      this.animals.push({
        rig,
        kind: 'cow',
        x,
        y: 0,
        z,
        yaw: rig.group.rotation.y,
        homeX: x,
        homeZ: z,
        targetX: x,
        targetZ: z,
        speed: 0.75,
        state: 'idle',
        timer: 3 + rng() * 4,
        flapPhase: 0,
        soundCooldown: 12 + rng() * 16,
      });
    });
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleWindowBlur = () => {
    this.keys.clear();
    this.isDragging = false;
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.keys.clear();
      this.isDragging = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.onPauseTrigger();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    this.unlockAudio();

    if (code === 'KeyE' && !e.repeat) {
      this.triggerInteractInternal();
      return;
    }

    if (code === 'Space' && !e.repeat) {
      if (this.isSitting) {
        this.standUpFromBench();
      } else if (this.playerY <= 0.02) {
        this.playerVy = 6.8;
        this.squashXZ = 0.86;
        this.squashY = 1.18;
      }
    }

    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    this.unlockAudio();
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging || this.phase !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.camYaw -= dx * 0.0055;
    this.camPitch = Math.max(-0.08, Math.min(0.95, this.camPitch + dy * 0.0045));
  };

  private handlePointerUp = () => {
    this.isDragging = false;
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    if (this.settings.cameraMode === 'isometric') {
      this.isoZoom = Math.max(14, Math.min(48, this.isoZoom + e.deltaY * 0.02));
    } else {
      this.camDistance = Math.max(4.5, Math.min(18, this.camDistance + e.deltaY * 0.008));
    }
  };

  public unlockAudio() {
    this.audio.unlockAndStart();
    const { ctx, dialogueBus } = this.audio.getAudioNodes();
    this.voice.attachAudioBus(ctx, dialogueBus);
  }

  public setPhase(phase: GamePhase) {
    const prevPhase = this.phase;
    this.phase = phase;
    if (phase === 'playing') {
      this.keys.clear();
      if (prevPhase === 'title') {
        const horizDist = Math.cos(this.camPitch) * this.camDistance;
        const vertDist = Math.sin(this.camPitch) * this.camDistance + 2.1;
        this.camCurPos.set(
          this.playerX + Math.sin(this.camYaw) * horizDist,
          this.playerY + vertDist,
          this.playerZ + Math.cos(this.camYaw) * horizDist,
        );
        this.camLookTarget.set(
          this.playerX - Math.sin(this.camYaw) * 6,
          this.playerY + 4.45,
          this.playerZ - Math.cos(this.camYaw) * 6,
        );
        this.camera.position.copy(this.camCurPos);
        this.camera.lookAt(this.camLookTarget);
      }
    } else {
      this.keys.clear();
      this.isDragging = false;
    }
  }

  public updateSettings(next: GameSettings) {
    const timeChangedManually = Math.abs(next.timeOfDay - this.settings.timeOfDay) > 0.05;
    this.settings = { ...next };
    this.audio.setSettings({
      soundEnabled: next.soundEnabled,
      soundVolume: next.soundVolume,
      ambienceVolume: next.ambienceVolume,
      dialogueVolume: next.dialogueVolume,
      effectsVolume: next.effectsVolume,
    });
    this.voice.setSettings(next.soundEnabled, next.soundVolume, next.dialogueVolume);
    if (timeChangedManually && !this.activeInterior) {
      this.applyDayNightLighting(this.settings.timeOfDay);
    }
  }

  public setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public triggerJump() {
    if (this.phase !== 'playing') return;
    this.unlockAudio();
    if (this.isSitting) {
      this.standUpFromBench();
    } else if (this.playerY <= 0.02) {
      this.playerVy = 6.8;
      this.squashXZ = 0.86;
      this.squashY = 1.18;
    }
  }

  public triggerInteract() {
    if (this.phase !== 'playing') return;
    this.unlockAudio();
    this.triggerInteractInternal();
  }

  private computeStereoPan(tx: number, tz: number): number {
    const rx = Math.cos(this.camYaw);
    const rz = -Math.sin(this.camYaw);
    const dx = tx - this.playerX;
    const dz = tz - this.playerZ;
    const dist = Math.hypot(dx, dz) || 1;
    return Math.max(-1, Math.min(1, (dx * rx + dz * rz) / dist));
  }

  private enterInterior(door: EnterableDoorAnchor) {
    if (this.activeInterior) return;
    this.isSitting = false;
    this.sitBenchPos = null;
    this.exteriorReturnPos = {
      x: door.returnX,
      z: door.returnZ,
      yaw: door.returnYaw,
      camYaw: this.camYaw,
    };

    const built = buildInteriorRoom(door.interiorType, door.title, this.textures, door.seed);
    this.activeInterior = built;
    this.activeInteriorName = door.title;
    this.interiorNpcSpeechState.clear();
    this.scene.add(built.group);

    this.playerX = built.spawnPos.x;
    this.playerZ = built.spawnPos.z;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerYaw = built.spawnPos.yaw;
    this.playerSpeed = 0;
    this.camYaw = 0;
    this.camPitch = 0.1;
    this.camDistance = 5.2;

    this.camCurPos.set(this.playerX, 2.2, this.playerZ + 4.4);
    this.camLookTarget.set(this.playerX, 1.6, this.playerZ - 3.5);
    this.camera.position.copy(this.camCurPos);
    this.camera.lookAt(this.camLookTarget);

    (this.scene.fog as THREE.FogExp2).density = 0.0004;
    this.sunLight.intensity = 0.35;
    this.hemiLight.intensity = 1.05;

    this.audio.playDoorTransition();
    this.pushHudSnapshot();
  }

  private exitInterior() {
    if (!this.activeInterior) return;
    this.isSitting = false;
    this.sitBenchPos = null;
    this.scene.remove(this.activeInterior.group);
    this.activeInterior.dispose();
    this.activeInterior = null;
    this.activeInteriorName = null;
    this.interiorNpcSpeechState.clear();

    if (this.exteriorReturnPos) {
      this.playerX = this.exteriorReturnPos.x;
      this.playerZ = this.exteriorReturnPos.z;
      this.playerYaw = this.exteriorReturnPos.yaw;
      this.camYaw = this.exteriorReturnPos.camYaw;
      this.exteriorReturnPos = null;
    }

    this.camDistance = 8.4;
    this.camPitch = 0.01;
    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance + 2.1;
    this.camCurPos.set(
      this.playerX + Math.sin(this.camYaw) * horizDist,
      this.playerY + vertDist,
      this.playerZ + Math.cos(this.camYaw) * horizDist,
    );
    this.camLookTarget.set(
      this.playerX - Math.sin(this.camYaw) * 6,
      this.playerY + 4.45,
      this.playerZ - Math.cos(this.camYaw) * 6,
    );
    (this.scene.fog as THREE.FogExp2).density = 0.0024;
    this.applyDayNightLighting(this.settings.timeOfDay);

    this.audio.playDoorTransition();
    this.pushHudSnapshot();
  }

  private triggerInteractInternal() {
    const target = this.findNearestInteraction();
    if (target) {
      if (target.kind === 'enter_building' && target.buildingId) {
        const door = this.enterableDoors.find((d) => d.id === target.buildingId);
        if (door) this.enterInterior(door);
        return;
      }
      if (target.kind === 'exit_building') {
        this.exitInterior();
        return;
      }
      if (target.kind === 'bench') {
        this.toggleSitOnBench(target);
      } else {
        this.audio.playInteractChime();
        if (target.kind === 'npc' && target.dialogue) {
          if (this.activeInterior) {
            const inNpc = this.activeInterior.npcs.find((n, idx) => `in_npc_${idx}` === target.id);
            if (inNpc) {
              const entry = pickRandomDialogueEntry(inNpc.role, 'interact', inNpc.gender, inNpc.language, inNpc.lastLine);
              target.dialogue = entry.text;
              inNpc.lastLine = entry.text;
              this.voice.speakLine({
                npcId: target.id,
                text: entry.text,
                lang: entry.lang,
                gender: inNpc.gender,
                demographic: inNpc.gender === 'female' ? 'female_middle' : 'male_middle',
                role: inNpc.role,
                distance: distance2D(this.playerX, this.playerZ, inNpc.x, inNpc.z),
                pan: this.computeStereoPan(inNpc.x, inNpc.z),
                priority: 'interact',
              });
            }
          } else {
            const npc = this.npcs.find((n) => n.id === target.id);
            if (npc) {
              const entry = pickRandomDialogueEntry(npc.role, 'interact', npc.gender, npc.language, npc.lastLine);
              target.dialogue = entry.text;
              npc.lastLine = entry.text;
              this.voice.speakLine({
                npcId: npc.id,
                text: entry.text,
                lang: entry.lang,
                gender: npc.gender,
                demographic: npc.demographic,
                role: npc.role,
                distance: distance2D(this.playerX, this.playerZ, npc.x, npc.z),
                pan: this.computeStereoPan(npc.x, npc.z),
                priority: 'interact',
              });
            }
          }
        } else if (target.kind === 'stall' && target.dialogue) {
          this.voice.speakLine({
            npcId: target.id,
            text: target.dialogue,
            lang: 'hi-IN',
            gender: 'male',
            demographic: 'male_middle',
            role: 'vendor',
            distance: 2,
            pan: this.computeStereoPan(target.x, target.z),
            priority: 'interact',
          });
        }
        this.onInteractTrigger(target);
      }
    } else if (this.isSitting) {
      this.standUpFromBench();
    }
  }

  public rotateCameraBy(deltaYaw: number) {
    this.camYaw += deltaYaw;
  }

  private toggleSitOnBench(target: InteractionTarget) {
    if (this.isSitting) {
      this.standUpFromBench();
      return;
    }
    this.isSitting = true;
    this.sitBenchPos = { x: target.x, z: target.z, rot: target.rotation ?? 0 };
    this.playerX = target.x;
    this.playerZ = target.z;
    this.playerYaw = target.rotation ?? 0;
    this.playerSpeed = 0;
  }

  private standUpFromBench() {
    if (!this.isSitting) return;
    if (this.sitBenchPos) {
      this.playerX += Math.sin(this.sitBenchPos.rot) * 1.1;
      this.playerZ += Math.cos(this.sitBenchPos.rot) * 1.1;
    }
    this.isSitting = false;
    this.sitBenchPos = null;
  }

  private findNearestInteraction(): InteractionTarget | null {
    if (this.activeInterior) {
      const exitD = distance2D(
        this.playerX,
        this.playerZ,
        this.activeInterior.exitZone.x,
        this.activeInterior.exitZone.z,
      );
      if (exitD < 2.5) {
        return {
          id: 'exit_door',
          kind: 'exit_building',
          title: this.activeInteriorName ?? 'Street Exit',
          prompt: `Press E to exit ${this.activeInteriorName ?? 'building'} to street`,
          x: this.activeInterior.exitZone.x,
          z: this.activeInterior.exitZone.z,
        };
      }

      let bestIn: InteractionTarget | null = null;
      let bestD = Infinity;

      for (let i = 0; i < this.activeInterior.seats.length; i++) {
        const s = this.activeInterior.seats[i];
        const d = distance2D(this.playerX, this.playerZ, s.x, s.z);
        if (d < 2.2 && d < bestD) {
          bestD = d;
          bestIn = {
            id: `in_seat_${i}`,
            kind: 'bench',
            title: s.label,
            prompt: this.isSitting ? 'Press E to stand up' : `Press E to sit at ${s.label}`,
            x: s.x,
            z: s.z,
            rotation: s.rotation,
          };
        }
      }

      this.activeInterior.npcs.forEach((npc, idx) => {
        const d = distance2D(this.playerX, this.playerZ, npc.x, npc.z);
        if (d < 3.0 && d < bestD) {
          bestD = d;
          const roleLabel = npc.role.charAt(0).toUpperCase() + npc.role.slice(1);
          const entry = pickRandomDialogueEntry(npc.role, 'interact', npc.gender, npc.language, npc.lastLine);
          bestIn = {
            id: `in_npc_${idx}`,
            kind: 'npc',
            title: `${npc.speakerName} (${roleLabel})`,
            prompt: `Press E to talk to ${npc.speakerName}`,
            dialogue: entry.text,
            speaker: npc.speakerName,
            x: npc.x,
            z: npc.z,
          };
        }
      });

      return bestIn;
    }

    let best: InteractionTarget | null = null;
    let bestDist = Infinity;

    for (const door of this.enterableDoors) {
      const d = distance2D(this.playerX, this.playerZ, door.doorX, door.doorZ);
      const priorityScore = d - 1.8;
      if (d < 3.8 && priorityScore < bestDist) {
        bestDist = priorityScore;
        best = {
          id: door.id,
          kind: 'enter_building',
          title: door.title,
          subtitle: door.subtitle,
          prompt: `Press E to enter ${door.title}`,
          buildingId: door.id,
          interiorType: door.interiorType,
          x: door.doorX,
          z: door.doorZ,
        };
      }
    }

    for (const b of BENCHES) {
      const d = distance2D(this.playerX, this.playerZ, b.x, b.z);
      if (d < 2.6 && d < bestDist) {
        bestDist = d;
        best = {
          id: b.id,
          kind: 'bench',
          title: b.label,
          prompt: this.isSitting ? 'Press E to stand up' : 'Press E to sit on bench',
          x: b.x,
          z: b.z,
          rotation: b.rotation,
        };
      }
    }

    for (const st of STALLS) {
      const d = distance2D(this.playerX, this.playerZ, st.x, st.z);
      if (d < 4.0 && d < bestDist) {
        bestDist = d;
        best = {
          id: st.id,
          kind: 'stall',
          title: st.name,
          subtitle: 'Old City Street Stall',
          prompt: `Press E to visit ${st.name}`,
          dialogue: st.greeting,
          speaker: st.name,
          x: st.x,
          z: st.z,
        };
      }
    }

    for (const npc of this.npcs) {
      if (npc.behavior === 'sitter') continue;
      const d = distance2D(this.playerX, this.playerZ, npc.x, npc.z);
      if (d < 3.4 && d < bestDist) {
        bestDist = d;
        const roleLabel = npc.role.charAt(0).toUpperCase() + npc.role.slice(1);
        const entry = pickRandomDialogueEntry(npc.role, 'interact', npc.gender, npc.language, npc.lastLine);
        best = {
          id: npc.id,
          kind: 'npc',
          title: `${npc.name} (${roleLabel})`,
          prompt: `Press E to talk to ${npc.name}`,
          dialogue: entry.text,
          speaker: npc.name,
          x: npc.x,
          z: npc.z,
        };
      }
    }

    for (const lm of LANDMARKS) {
      const d = distance2D(this.playerX, this.playerZ, lm.x, lm.z);
      if (d < lm.interactRadius && d < bestDist + 2) {
        if (!best || bestDist > 3.0) {
          best = {
            id: lm.id,
            kind: 'landmark',
            title: lm.name,
            subtitle: lm.localName,
            era: lm.era,
            description: `${lm.summary} ${lm.details}`,
            prompt: `Press E to inspect ${lm.name}`,
            x: lm.x,
            z: lm.z,
          };
          break;
        }
      }
    }

    return best;
  }

  private applyDayNightLighting(hours: number) {
    if (this.activeInterior) return;
    const light = getLightingStateForTime(hours);

    (this.scene.background as THREE.Color).setHex(light.skyColorHex);
    (this.scene.fog as THREE.FogExp2).color.setHex(light.fogColorHex);

    const elevRad = THREE.MathUtils.degToRad(light.sunElevationDeg);
    const azimRad = THREE.MathUtils.degToRad(light.sunAzimuthDeg);
    const sunDist = 90;
    this.sunLight.userData.offsetX = Math.cos(elevRad) * Math.sin(azimRad) * sunDist;
    this.sunLight.userData.offsetY = Math.sin(elevRad) * sunDist;
    this.sunLight.userData.offsetZ = Math.cos(elevRad) * Math.cos(azimRad) * sunDist;

    this.sunLight.color.setHex(light.sunColorHex);
    this.sunLight.intensity = light.sunIntensity;
    this.hemiLight.color.setHex(light.hemiSkyHex);
    this.hemiLight.groundColor.setHex(light.hemiGroundHex);
    this.hemiLight.intensity = light.hemiIntensity;
    this.scene.environmentIntensity = light.envIntensity;
    this.renderer.toneMappingExposure = light.exposure;

    const glowStrength = light.nightFactor;
    for (const pl of this.nightLights) {
      pl.intensity = glowStrength * 34;
    }
    for (const mat of this.nightEmissives) {
      mat.emissiveIntensity = 0.1 + glowStrength * 1.45;
    }
    for (const hl of this.vehicleHeadlightMats) {
      hl.emissiveIntensity = 0.08 + glowStrength * 1.75;
    }
  }

  private updatePlayer(dt: number) {
    if (this.isSitting) {
      animateCharacter(this.playerRig, 0, 0, { isSitting: true, dt });
      this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
      this.playerRig.root.rotation.y = this.playerYaw;
      return;
    }

    let inX = this.touchMove.x;
    let inY = this.touchMove.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inY -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;

    const len = Math.hypot(inX, inY);
    if (len > 1) {
      inX /= len;
      inY /= len;
    }

    const isRunning = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxWalk = this.activeInterior ? 3.2 : 4.2;
    const maxRun = this.activeInterior ? 5.2 : 8.4;
    const targetSpeed = len > 0.05 ? (isRunning ? maxRun : maxWalk) * Math.min(1, len) : 0;
    this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, targetSpeed, 12, dt);

    if (len > 0.05) {
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const moveX = -sinY * inY + cosY * inX;
      const moveZ = -cosY * inY - sinY * inX;
      const moveLen = Math.hypot(moveX, moveZ) || 1;
      const dirX = moveX / moveLen;
      const dirZ = moveZ / moveLen;

      this.playerX += dirX * this.playerSpeed * dt;
      this.playerZ += dirZ * this.playerSpeed * dt;

      const targetYaw = Math.atan2(dirX, dirZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 12);
    }

    if (this.playerY > 0 || this.playerVy > 0) {
      this.playerY += this.playerVy * dt;
      this.playerVy -= 20 * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.squashXZ = 1.2;
        this.squashY = 0.8;
      }
    }

    this.squashXZ = THREE.MathUtils.damp(this.squashXZ, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    if (this.activeInterior) {
      const b = this.activeInterior.bounds;
      this.playerX = Math.max(b.minX, Math.min(b.maxX, this.playerX));
      this.playerZ = Math.max(b.minZ, Math.min(b.maxZ, this.playerZ));
      for (const box of this.activeInterior.colliders) {
        const res = resolveCircleAABB(this.playerX, this.playerZ, 0.42, box);
        if (res.collided) {
          this.playerX = res.x;
          this.playerZ = res.z;
        }
      }
    } else {
      const clamped = clampToPlayableBounds(this.playerX, this.playerZ, 8);
      this.playerX = clamped.x;
      this.playerZ = clamped.z;

      for (let i = 0; i < this.colliders.length; i++) {
        const box = this.colliders[i];
        if (
          this.playerX < box.minX - 2 ||
          this.playerX > box.maxX + 2 ||
          this.playerZ < box.minZ - 2 ||
          this.playerZ > box.maxZ + 2
        ) {
          continue;
        }
        const res = resolveCircleAABB(this.playerX, this.playerZ, 0.48, box);
        if (res.collided) {
          this.playerX = res.x;
          this.playerZ = res.z;
        }
      }

      for (const v of this.vehicles) {
        if (Math.abs(v.x - this.playerX) > 6 || Math.abs(v.z - this.playerZ) > 6) continue;
        const res = resolveCircleCircle(this.playerX, this.playerZ, 0.5, v.x, v.z, v.built.width * 0.65);
        if (res.collided) {
          this.playerX = res.x;
          this.playerZ = res.z;
        }
      }
    }

    this.playerGait += this.playerSpeed * dt * 2.4;
    animateCharacter(this.playerRig, this.playerGait, this.playerSpeed, {
      airborne: this.playerY > 0.12,
      dt,
      walkStyle: isRunning ? 'brisk' : 'casual',
    });

    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    const s = this.playerRig.baseScale;
    this.playerRig.bodyGroup.scale.set(s * this.squashXZ, s * this.squashY, s * this.squashXZ);

    if (!this.activeInterior) {
      const ox = (this.sunLight.userData.offsetX as number) ?? 45;
      const oy = (this.sunLight.userData.offsetY as number) ?? 80;
      const oz = (this.sunLight.userData.offsetZ as number) ?? 45;
      this.sunLight.position.set(this.playerX + ox, oy, this.playerZ + oz);
      this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
      this.sunLight.target.updateMatrixWorld();
    }
  }

  private updateCamera(dt: number) {
    if (this.phase === 'title') {
      this.titleOrbitAngle += dt * 0.09;
      const rad = 68;
      _v3A.set(
        Math.sin(this.titleOrbitAngle) * rad,
        25 + Math.sin(this.titleOrbitAngle * 0.7) * 3,
        Math.cos(this.titleOrbitAngle) * rad,
      );
      this.camera.position.lerp(_v3A, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(-9, 17, 0);
      return;
    }

    if (this.activeInterior) {
      const horizDist = Math.cos(this.camPitch) * this.camDistance;
      const vertDist = Math.sin(this.camPitch) * this.camDistance + 1.85;
      const b = this.activeInterior.bounds;
      const cx = Math.max(b.minX + 0.3, Math.min(b.maxX - 0.3, this.playerX + Math.sin(this.camYaw) * horizDist));
      const cz = Math.max(b.minZ + 0.3, Math.min(b.maxZ - 0.3, this.playerZ + Math.cos(this.camYaw) * horizDist));
      _v3A.set(cx, Math.min(3.5, Math.max(1.1, this.playerY + vertDist)), cz);
      _v3B.set(
        this.playerX - Math.sin(this.camYaw) * 3.5,
        this.playerY + 1.55,
        this.playerZ - Math.cos(this.camYaw) * 3.5,
      );
      const k = 1 - Math.exp(-12 * dt);
      this.camCurPos.lerp(_v3A, k);
      this.camLookTarget.lerp(_v3B, k);
      this.camera.position.copy(this.camCurPos);
      this.camera.lookAt(this.camLookTarget);
      return;
    }

    if (this.settings.cameraMode === 'isometric') {
      const isoOffsetDist = this.isoZoom;
      const yaw = this.camYaw + Math.PI * 0.25;
      _v3A.set(
        this.playerX + Math.sin(yaw) * isoOffsetDist,
        this.playerY + isoOffsetDist * 1.08,
        this.playerZ + Math.cos(yaw) * isoOffsetDist,
      );
      _v3B.set(this.playerX, this.playerY + 1.2, this.playerZ);
      this.camCurPos.lerp(_v3A, 1 - Math.exp(-8 * dt));
      this.camLookTarget.lerp(_v3B, 1 - Math.exp(-10 * dt));
      this.camera.position.copy(this.camCurPos);
      this.camera.lookAt(this.camLookTarget);
      return;
    }

    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance + 2.1;
    const headX = this.playerX;
    const headY = this.playerY + 1.5;
    const headZ = this.playerZ;

    const desiredX = headX + Math.sin(this.camYaw) * horizDist;
    const desiredY = headY + vertDist - 1.5;
    const desiredZ = headZ + Math.cos(this.camYaw) * horizDist;

    const rdx = desiredX - headX;
    const rdy = desiredY - headY;
    const rdz = desiredZ - headZ;
    const fullDist = Math.hypot(rdx, rdy, rdz) || 1;
    const ndx = rdx / fullDist;
    const ndy = rdy / fullDist;
    const ndz = rdz / fullDist;

    let hitDist = fullDist;
    for (let i = 0; i < this.colliders.length; i++) {
      const box = this.colliders[i];
      if (
        Math.abs((box.minX + box.maxX) * 0.5 - headX) > 36 ||
        Math.abs((box.minZ + box.maxZ) * 0.5 - headZ) > 36
      ) {
        continue;
      }
      const h = rayAABBHitT(headX, headY, headZ, ndx, ndy, ndz, hitDist, box, this.buildingHeights[i] ?? 12);
      if (h < hitDist) hitDist = h;
    }
    const safeDist = Math.max(1.8, hitDist - 0.45);
    _v3A.set(headX + ndx * safeDist, Math.max(0.85, headY + ndy * safeDist), headZ + ndz * safeDist);
    _v3B.set(
      headX - Math.sin(this.camYaw) * 6,
      headY + 2.95,
      headZ - Math.cos(this.camYaw) * 6,
    );

    const k = 1 - Math.exp(-12 * dt);
    this.camCurPos.lerp(_v3A, k);
    this.camLookTarget.lerp(_v3B, k);
    this.camera.position.copy(this.camCurPos);
    this.camera.lookAt(this.camLookTarget);
  }

  private updateInterior(dt: number) {
    if (!this.activeInterior) return;
    for (const fan of this.activeInterior.fanPivots) {
      fan.rotation.y += dt * 7.5;
    }
    this.activeInterior.npcs.forEach((npc: InteriorNPCSpec, idx: number) => {
      animateCharacter(npc.rig, this.elapsedSec * 2.1 + idx, 0, {
        isSitting: npc.isSitting,
        isTalking: !npc.isSitting,
        dt,
      });
      const id = `in_npc_${idx}`;
      const st = this.interiorNpcSpeechState.get(id);
      if (st && st.timer > 0) {
        st.timer -= dt;
        if (st.timer <= 0) this.interiorNpcSpeechState.delete(id);
      } else {
        npc.talkTimer -= dt;
        if (npc.talkTimer <= 0) {
          npc.talkTimer = 7 + Math.random() * 8;
          const entry = pickRandomDialogueEntry(npc.role, 'ambient', npc.gender, npc.language, npc.lastLine);
          npc.lastLine = entry.text;
          this.interiorNpcSpeechState.set(id, { text: entry.text, timer: 3.6 });
          this.voice.speakLine({
            npcId: id,
            text: entry.text,
            lang: entry.lang,
            gender: npc.gender,
            demographic: npc.gender === 'female' ? 'female_middle' : 'male_middle',
            role: npc.role,
            distance: distance2D(this.playerX, this.playerZ, npc.x, npc.z),
            pan: this.computeStereoPan(npc.x, npc.z),
            priority: 'ambient',
          });
        }
      }
    });
  }

  private updateNPCs(dt: number) {
    if (this.activeInterior) return;
    const focusX = this.phase === 'title' ? 0 : this.playerX;
    const focusZ = this.phase === 'title' ? 0 : this.playerZ;

    const npcMaxDist = this.isSoftwareGl ? 62 : 130;
    const npcNearDist = this.isSoftwareGl ? 32 : 50;

    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const dist = distance2D(npc.x, npc.z, focusX, focusZ);
      const isActive = dist < npcMaxDist;
      npc.rig.root.visible = isActive;
      if (!isActive) continue;

      const isNear = dist < npcNearDist;

      if (npc.speechTimer > 0) {
        npc.speechTimer -= dt;
        if (npc.speechTimer <= 0) npc.speechText = '';
      } else if (dist < 26) {
        npc.speechCooldown -= dt;
        if (npc.speechCooldown <= 0) {
          npc.speechCooldown = 7 + Math.random() * 12;
          const entry = pickRandomDialogueEntry(npc.role, 'ambient', npc.gender, npc.language, npc.lastLine);
          npc.speechText = entry.text;
          npc.lastLine = entry.text;
          npc.speechTimer = 3.8;

          if (this.phase === 'playing' && dist < 18) {
            this.voice.speakLine({
              npcId: npc.id,
              text: entry.text,
              lang: entry.lang,
              gender: npc.gender,
              demographic: npc.demographic,
              role: npc.role,
              distance: dist,
              pan: this.computeStereoPan(npc.x, npc.z),
              priority: 'ambient',
            });
          }
        }
      }

      if (npc.behavior === 'walker' && npc.fromNodeId && npc.toNodeId) {
        const toNode = ROAD_NODES_BY_ID.get(npc.toNodeId);
        const fromNode = ROAD_NODES_BY_ID.get(npc.fromNodeId);
        if (toNode && fromNode) {
          const dx = toNode.x - fromNode.x;
          const dz = toNode.z - fromNode.z;
          const len = Math.hypot(dx, dz) || 1;
          const nx = -dz / len;
          const nz = dx / len;
          const tx = toNode.x + nx * npc.laneSide * 3.8;
          const tz = toNode.z + nz * npc.laneSide * 3.8;

          const vx = tx - npc.x;
          const vz = tz - npc.z;
          const rem = Math.hypot(vx, vz);

          if (rem < 2.2) {
            const neighbors = this.roadAdj.get(npc.toNodeId) ?? [];
            const candidates = neighbors.filter((n) => n.node.id !== npc.fromNodeId);
            const pick =
              candidates.length > 0
                ? candidates[Math.floor(Math.random() * candidates.length)]
                : neighbors[0];
            if (pick) {
              npc.fromNodeId = npc.toNodeId;
              npc.toNodeId = pick.node.id;
            }
          } else {
            let targetSpd = npc.baseSpeed;
            if (isNear) {
              for (const v of this.vehicles) {
                if (Math.abs(v.x - npc.x) < 4.2 && Math.abs(v.z - npc.z) < 4.2) {
                  targetSpd = 0.2;
                  break;
                }
              }
            }
            npc.speed = THREE.MathUtils.damp(npc.speed, targetSpd, 6, dt);
            const dirX = vx / rem;
            const dirZ = vz / rem;
            npc.x += dirX * npc.speed * dt;
            npc.z += dirZ * npc.speed * dt;
            npc.yaw = Math.atan2(dirX, dirZ);
          }
        }
        npc.gaitPhase += npc.speed * dt * 2.5;
        if (isNear || (i + this.frameCount) % 2 === 0) {
          animateCharacter(npc.rig, npc.gaitPhase, npc.speed, {
            dt: isNear ? dt : dt * 2,
            walkStyle: npc.walkStyle,
          });
        }
      } else {
        npc.gaitPhase += dt * 2.2;
        if (isNear || (i + this.frameCount) % 3 === 0) {
          animateCharacter(npc.rig, npc.gaitPhase, 0, {
            isSitting: npc.behavior === 'sitter',
            isPhotoPose: npc.behavior === 'tourist_photo',
            isTalking:
              npc.behavior === 'friend_talk' ||
              npc.behavior === 'shopkeeper' ||
              npc.behavior === 'vendor',
            dt: isNear ? dt : dt * 3,
            walkStyle: npc.walkStyle,
          });
        }
      }

      npc.rig.root.position.set(npc.x, 0, npc.z);
      npc.rig.root.rotation.y = npc.yaw;
    }
  }

  private updateVehicles(dt: number) {
    if (this.activeInterior) return;
    const focusX = this.phase === 'title' ? 0 : this.playerX;
    const focusZ = this.phase === 'title' ? 0 : this.playerZ;

    const vehMaxDist = this.isSoftwareGl ? 105 : 240;

    for (const v of this.vehicles) {
      const dist = distance2D(v.x, v.z, focusX, focusZ);
      v.built.group.visible = dist < vehMaxDist;

      const fromNode = ROAD_NODES_BY_ID.get(v.fromNodeId);
      const toNode = ROAD_NODES_BY_ID.get(v.toNodeId);
      if (!fromNode || !toNode) continue;

      const dx = toNode.x - fromNode.x;
      const dz = toNode.z - fromNode.z;
      const segLen = Math.hypot(dx, dz) || 1;
      const ux = dx / segLen;
      const uz = dz / segLen;

      let targetSpd = v.maxSpeed;
      const lookX = v.x + ux * 4.5;
      const lookZ = v.z + uz * 4.5;

      // 1. Yield to Player
      if (this.phase === 'playing' && distance2D(lookX, lookZ, this.playerX, this.playerZ) < 2.8) {
        targetSpd = 0;
      }

      // 2. Stop smoothly at red traffic signals
      if (targetSpd > 0) {
        for (const sig of this.trafficSignals) {
          if (!sig.isRed) continue;
          const sd = distance2D(v.x, v.z, sig.x, sig.z);
          if (sd > 5 && sd < 16) {
            const dot = (sig.x - v.x) * ux + (sig.z - v.z) * uz;
            if (dot > 3.5) {
              targetSpd = 0;
              break;
            }
          }
        }
      }

      // 3. Same-lane headway queuing behind slower/stopped vehicles ahead
      if (targetSpd > 0) {
        for (const other of this.vehicles) {
          if (other === v) continue;
          const ox = other.x - v.x;
          const oz = other.z - v.z;
          if (Math.abs(ox) > 6.5 || Math.abs(oz) > 6.5) continue;
          const forwardDist = ox * ux + oz * uz;
          if (forwardDist > 0.4 && forwardDist < 5.2) {
            const lateralDist = Math.abs(-ox * uz + oz * ux);
            if (lateralDist < 1.65) {
              targetSpd = Math.min(targetSpd, other.speed < 0.8 ? 0 : other.speed * 0.9);
              if (forwardDist < 3.4) targetSpd = 0;
              break;
            }
          }
        }
      }

      // 4. Slow down near crossing pedestrians
      if (targetSpd > 0 && v.built.group.visible) {
        for (const npc of this.npcs) {
          if (!npc.rig.root.visible) continue;
          if (Math.abs(npc.x - lookX) < 1.9 && Math.abs(npc.z - lookZ) < 1.9) {
            targetSpd = 1.4;
            break;
          }
        }
      }

      v.prevSpeed = v.speed;
      v.speed = THREE.MathUtils.damp(v.speed, targetSpd, 4.5, dt);
      v.progress += (v.speed * dt) / segLen;

      let turnDelta = 0;
      if (v.progress >= 1) {
        const neighbors = (this.roadAdj.get(v.toNodeId) ?? []).filter((n) => !n.seg.pedestrianOnly);
        const nonBacktrack = neighbors.filter((n) => n.node.id !== v.fromNodeId);
        const pool =
          v.built.kind === 'bus'
            ? nonBacktrack.filter((n) => n.seg.type === 'arterial')
            : nonBacktrack;
        const pick =
          pool.length > 0
            ? pool[Math.floor(Math.random() * pool.length)]
            : neighbors[0];
        if (pick) {
          v.fromNodeId = v.toNodeId;
          v.toNodeId = pick.node.id;
          v.seg = pick.seg;
          v.progress = 0;
        } else {
          const tmp = v.fromNodeId;
          v.fromNodeId = v.toNodeId;
          v.toNodeId = tmp;
          v.progress = 0;
        }
      } else {
        const leftX = uz;
        const leftZ = -ux;
        const laneOffset = v.seg.width * 0.24;
        v.x = fromNode.x + dx * v.progress + leftX * laneOffset;
        v.z = fromNode.z + dz * v.progress + leftZ * laneOffset;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        turnDelta = diff;
        v.yaw += diff * Math.min(1, dt * 8);
      }

      v.built.group.position.set(v.x, 0, v.z);
      v.built.group.rotation.y = v.yaw;

      if (v.built.group.visible) {
        const spin = (v.speed * dt) / Math.max(0.15, v.built.wheelRadius);
        for (const w of v.built.wheels) {
          w.rotation.x += spin;
        }

        const steerAngle = THREE.MathUtils.clamp(turnDelta * 0.6, -0.35, 0.35);
        for (const sp of v.built.steerPivots) {
          sp.rotation.y = steerAngle;
        }

        const isBraking = v.speed < 0.8 || v.speed < v.prevSpeed - 0.04;
        v.built.brakeLightMat.emissiveIntensity = isBraking ? 1.45 : 0.16;

        v.bouncePhase += dt * (4 + v.speed * 1.1);
        const roadBump = v.speed > 0.5 ? Math.sin(v.bouncePhase) * 0.018 : 0;
        v.built.bodyPivot.position.y = roadBump;
        v.built.bodyPivot.rotation.x = THREE.MathUtils.damp(
          v.built.bodyPivot.rotation.x,
          isBraking ? 0.025 : -0.008,
          6,
          dt,
        );
      }
    }
  }

  private updateAnimals(dt: number) {
    if (this.activeInterior) return;
    const focusX = this.phase === 'title' ? 0 : this.playerX;
    const focusZ = this.phase === 'title' ? 0 : this.playerZ;

    const animalMaxDist = this.isSoftwareGl ? 46 : 95;

    for (const a of this.animals) {
      const d = distance2D(a.x, a.z, focusX, focusZ);
      a.rig.group.visible = d < animalMaxDist;
      if (!a.rig.group.visible) continue;

      if (this.phase === 'playing' && d < 16) {
        a.soundCooldown -= dt;
        if (a.soundCooldown <= 0) {
          a.soundCooldown = 12 + Math.random() * 14;
          if (a.kind !== 'pigeon') {
            this.audio.playAnimalSound(a.kind);
          }
        }
      }

      if (a.kind === 'pigeon' || a.kind === 'sparrow') {
        const playerDist = distance2D(a.x, a.z, this.playerX, this.playerZ);
        if (this.phase === 'playing' && playerDist < 4.5 && a.state !== 'fly') {
          a.state = 'fly';
          a.timer = 2.0;
          if (a.kind === 'pigeon') this.audio.playPigeonWingFlap();
          const awayAngle =
            Math.atan2(a.x - this.playerX, a.z - this.playerZ) + (Math.random() - 0.5) * 0.9;
          a.targetX = a.homeX + Math.sin(awayAngle) * 9;
          a.targetZ = a.homeZ + Math.cos(awayAngle) * 9;
        }

        if (a.state === 'fly') {
          a.timer -= dt;
          a.flapPhase += dt * 26;
          const arcT = Math.max(0, Math.min(1, 1 - a.timer / 2.0));
          a.y = Math.sin(arcT * Math.PI) * 3.6;
          const dx = a.targetX - a.x;
          const dz = a.targetZ - a.z;
          const rem = Math.hypot(dx, dz) || 1;
          a.x += (dx / rem) * 5.2 * dt;
          a.z += (dz / rem) * 5.2 * dt;
          a.yaw = Math.atan2(dx, dz);
          if (a.rig.leftWing && a.rig.rightWing) {
            a.rig.leftWing.rotation.z = Math.sin(a.flapPhase) * 0.8;
            a.rig.rightWing.rotation.z = -Math.sin(a.flapPhase) * 0.8;
          }
          if (a.timer <= 0) {
            a.state = 'idle';
            a.y = 0;
            a.timer = 2 + Math.random() * 3;
            if (a.rig.leftWing && a.rig.rightWing) {
              a.rig.leftWing.rotation.z = 0;
              a.rig.rightWing.rotation.z = 0;
            }
          }
        } else {
          a.timer -= dt;
          if (a.timer <= 0) {
            a.timer = 1.5 + Math.random() * 2.5;
            a.yaw += (Math.random() - 0.5) * 2.0;
          }
          a.x += Math.sin(a.yaw) * 0.25 * dt;
          a.z += Math.cos(a.yaw) * 0.25 * dt;
        }
      } else if (a.kind === 'crow') {
        a.flapPhase += dt * 16;
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        const rem = Math.hypot(dx, dz);
        if (rem < 2 || a.timer <= 0) {
          a.targetX = a.homeX + (Math.random() - 0.5) * 45;
          a.targetZ = a.homeZ + (Math.random() - 0.5) * 45;
          a.timer = 5 + Math.random() * 4;
        } else {
          a.timer -= dt;
          a.x += (dx / rem) * a.speed * dt;
          a.z += (dz / rem) * a.speed * dt;
          a.yaw = Math.atan2(dx, dz);
        }
        a.y = 8.5 + Math.sin(a.flapPhase * 0.15) * 1.4;
        if (a.rig.leftWing && a.rig.rightWing) {
          a.rig.leftWing.rotation.z = Math.sin(a.flapPhase) * 0.55;
          a.rig.rightWing.rotation.z = -Math.sin(a.flapPhase) * 0.55;
        }
      } else if (a.kind === 'dog' || a.kind === 'puppy' || a.kind === 'cat' || a.kind === 'cow') {
        if (a.state !== 'sleep') {
          if (a.rig.tail && (a.kind === 'dog' || a.kind === 'puppy')) {
            a.rig.tail.rotation.z = Math.sin(this.elapsedSec * (a.kind === 'puppy' ? 12 : 7)) * 0.4;
          }
          a.timer -= dt;
          if (a.timer <= 0) {
            a.state = a.state === 'walk' ? 'idle' : 'walk';
            a.timer = 2.5 + Math.random() * 4.5;
            if (a.state === 'walk') {
              a.targetX = a.homeX + (Math.random() - 0.5) * (a.kind === 'cat' ? 7 : 14);
              a.targetZ = a.homeZ + (Math.random() - 0.5) * (a.kind === 'cat' ? 7 : 14);
            }
          }
          if (a.state === 'walk') {
            const dx = a.targetX - a.x;
            const dz = a.targetZ - a.z;
            const rem = Math.hypot(dx, dz);
            if (rem > 0.4) {
              a.x += (dx / rem) * a.speed * dt;
              a.z += (dz / rem) * a.speed * dt;
              a.yaw = Math.atan2(dx, dz);
              a.flapPhase += dt * (a.kind === 'puppy' ? 11 : 7);
              if (a.rig.legs) {
                a.rig.legs.forEach((leg, li) => {
                  leg.rotation.x = Math.sin(a.flapPhase + (li % 2 === 0 ? 0 : Math.PI)) * 0.38;
                });
              }
            }
          }
        }
      }

      a.rig.group.position.set(a.x, a.y, a.z);
      a.rig.group.rotation.y = a.yaw;
    }
  }

  private updateEnvironmentAnimations(dt: number) {
    this.elapsedSec += dt;
    this.shaderTimeUniform.value = this.elapsedSec;

    for (const fan of this.fanPivots) {
      fan.rotation.y += dt * 7.5;
    }

    for (const sig of this.trafficSignals) {
      const cycle = (this.elapsedSec + sig.phaseOffset) % 14;
      const isGreen = cycle < 6;
      const isAmber = cycle >= 6 && cycle < 8;
      const isRed = cycle >= 8;
      sig.isRed = isRed;
      sig.greenMat.emissiveIntensity = isGreen ? 1.8 : 0.08;
      sig.amberMat.emissiveIntensity = isAmber ? 1.8 : 0.08;
      sig.redMat.emissiveIntensity = isRed ? 1.8 : 0.08;
    }

    if (!this.activeInterior) {
      this.updateSteamParticles(dt);
    }
  }

  private pushHudSnapshot() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const light = getLightingStateForTime(this.settings.timeOfDay);

    const bubbles: ActiveSpeechBubble[] = [];
    if (this.phase === 'playing') {
      if (this.activeInterior) {
        this.activeInterior.npcs.forEach((npc, idx) => {
          const id = `in_npc_${idx}`;
          const st = this.interiorNpcSpeechState.get(id);
          if (!st || st.timer <= 0) return;
          _projVec.set(npc.x, 1.95, npc.z);
          _projVec.project(this.camera);
          if (_projVec.z < -1 || _projVec.z > 1) return;
          const sx = (_projVec.x * 0.5 + 0.5) * w;
          const sy = (-_projVec.y * 0.5 + 0.5) * h;
          if (sx < 40 || sx > w - 40 || sy < 40 || sy > h - 60) return;
          bubbles.push({
            id,
            speaker: npc.speakerName,
            role: npc.role,
            text: st.text,
            screenX: sx,
            screenY: sy,
            opacity: Math.min(1, st.timer * 1.4),
          });
        });
      } else {
        for (const npc of this.npcs) {
          if (!npc.speechText || npc.speechTimer <= 0 || !npc.rig.root.visible) continue;
          const d = distance2D(this.playerX, this.playerZ, npc.x, npc.z);
          if (d > 24) continue;

          _projVec.set(npc.x, 1.95, npc.z);
          _projVec.project(this.camera);
          if (_projVec.z < -1 || _projVec.z > 1) continue;

          const sx = (_projVec.x * 0.5 + 0.5) * w;
          const sy = (-_projVec.y * 0.5 + 0.5) * h;
          if (sx < 40 || sx > w - 40 || sy < 40 || sy > h - 60) continue;

          bubbles.push({
            id: npc.id,
            speaker: npc.name,
            role: npc.role,
            text: npc.speechText,
            screenX: sx,
            screenY: sy,
            opacity: Math.min(1, npc.speechTimer * 1.4),
          });
          if (bubbles.length >= 4) break;
        }
      }
    }

    const nearby = this.phase === 'playing' ? this.findNearestInteraction() : null;

    this.onHudUpdate({
      locationName: this.activeInteriorName
        ? this.activeInteriorName
        : getNeighborhoodAt(this.playerX, this.playerZ),
      timeHours: this.settings.timeOfDay,
      timePhaseLabel: light.phaseLabel,
      formattedTime: formatTimeHours(this.settings.timeOfDay),
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      isSitting: this.isSitting,
      currentInteriorName: this.activeInteriorName,
      nearbyInteraction: nearby,
      speechBubbles: bubbles,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 20);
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
        this.frameId = window.setTimeout(poll, 4);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 20);
      }
    };
    this.frameId = window.setTimeout(poll, 4);
  }

  private tick = () => {
    if (this.disposed) return;
    this.frameCount++;

    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastTimeMs) / 1000;
    this.lastTimeMs = nowMs;
    const totalDt = this.isSoftwareGl
      ? Math.min(Math.max(rawDt, 0.001), 0.16)
      : Math.min(Math.max(rawDt, 0.001), 0.05);
    const steps = this.isSoftwareGl && totalDt > 0.055 ? Math.ceil(totalDt / 0.05) : 1;
    const dt = totalDt / steps;

    if (this.phase !== 'paused') {
      if (this.settings.dayCycleSpeed > 0 && this.phase === 'playing' && !this.activeInterior) {
        this.settings.timeOfDay =
          (this.settings.timeOfDay + totalDt * 0.033 * this.settings.dayCycleSpeed) % 24;
        this.applyDayNightLighting(this.settings.timeOfDay);
      }

      for (let s = 0; s < steps; s++) {
        if (this.phase === 'playing') {
          this.updatePlayer(dt);
        }
        if (this.activeInterior) {
          this.updateInterior(dt);
        } else {
          this.updateNPCs(dt);
          this.updateVehicles(dt);
          this.updateAnimals(dt);
        }
        this.updateEnvironmentAnimations(dt);
      }
    }

    this.updateCamera(totalDt);

    if (this.phase === 'playing') {
      if (this.activeInterior) {
        this.audio.update(dt, this.playerSpeed, 0.45, 0.15, {
          isPaused: false,
          isIndoors: true,
          isNearCafeOrFood: this.activeInteriorName?.toLowerCase().includes('cafe') ||
            this.activeInteriorName?.toLowerCase().includes('chai') ||
            this.activeInteriorName?.toLowerCase().includes('biryani'),
        });
      } else {
        const nearRoad = ROAD_SEGMENTS.find((s) => {
          const a = ROAD_NODES_BY_ID.get(s.from);
          const b = ROAD_NODES_BY_ID.get(s.to);
          if (!a || !b) return false;
          return pointToSegmentDistance(this.playerX, this.playerZ, a.x, a.z, b.x, b.z).dist < 25;
        });
        const distCenter = Math.hypot(this.playerX, this.playerZ);
        const isInBanglesMarket =
          this.playerX < -30 && this.playerX > -270 && Math.abs(this.playerZ + 18) < 42;
        const isNearCafeOrFood =
          distance2D(this.playerX, this.playerZ, -72, 40) < 28 ||
          distance2D(this.playerX, this.playerZ, 14, 185) < 22 ||
          distance2D(this.playerX, this.playerZ, -76, 78) < 22;
        const waterDist = Math.min(
          distance2D(this.playerX, this.playerZ, 0, -165),
          distance2D(this.playerX, this.playerZ, -115, 132),
        );
        const waterProximity = waterDist < 25 ? 1 - waterDist / 25 : 0;

        const crowdDensity = isInBanglesMarket || distCenter < 55 ? 0.95 : distCenter < 200 ? 0.65 : 0.35;
        const trafficDensity = nearRoad && !nearRoad.pedestrianOnly ? 0.85 : 0.35;

        this.audio.update(dt, this.playerSpeed, crowdDensity, trafficDensity, {
          isPaused: false,
          isNearCafeOrFood,
          isInBanglesMarket,
          isIndoors: false,
          waterProximity,
        });
      }
    } else {
      this.audio.update(dt, 0, 0, 0, { isPaused: true });
    }

    this.renderer.render(this.scene, this.camera);

    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.09) {
      this.hudThrottleTimer = 0;
      this.pushHudSnapshot();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('wheel', this.handleWheel);

    if (this.activeInterior) {
      this.activeInterior.dispose();
      this.activeInterior = null;
    }

    this.voice.dispose();
    this.audio.dispose();
    this.textures.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
