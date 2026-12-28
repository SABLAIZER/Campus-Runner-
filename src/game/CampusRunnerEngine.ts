import * as THREE from 'three';
import { soundEngine } from './audio';
import {
  AnimatedFlag,
  CharacterRig,
  createAkuafoHall,
  createCampusGate,
  createCampusZoneLandmark,
  createCoinCollectible,
  createCoinFeverArch,
  createCoinMagnetCollectible,
  createCounterOrbMesh,
  createEnergyDrinkCollectible,
  createFinishLineArch,
  createGhanaFlag,
  createHoverboardCollectible,
  createHoverboardMesh,
  createJumpPadMesh,
  createLectureHall,
  createLecturerProjectile,
  createLecturerRig,
  createLowBarrierObstacle,
  createOkadaObstacle,
  createPalmTree,
  createPastQuestionsCollectible,
  createPlayerRig,
  createPotholeObstacle,
  createPureWaterCollectible,
  createRoadsideShrub,
  createShieldCollectible,
  createSpectatorStudent,
  createStormGrate,
  createStreetLamp,
  createTimeFreezeCollectible,
  createGiftBoxCollectible,
  createTrotroObstacle,
  createWoodenBarrierObstacle,
} from './models';
import {
  getHoverboardStyle,
  getTrailStyle,
  HoverboardStyleId,
  loadCosmeticsState,
  PreRunBoostId,
  TrailStyleId,
} from './cosmetics';
import { getPowerUpDuration } from './progression';
import {
  CHARACTER_SKINS,
  CharacterId,
  getLoadoutGiftChance,
  getLoadoutScoreMultiplier,
  isCharacterId,
  isOutfitId,
  loadLoadoutState,
  loadSkinSaveState,
  OutfitId,
  saveLoadoutState,
  saveSkinSaveState,
  SkinId,
} from './skins';
import {
  createCampusGateTexture,
  createCampusTextures,
  createHallSignTexture,
  TextureBundle,
} from './textures';
import {
  createSeededRng,
  RacePowerUpKind,
  RemoteRunnerUpdate,
  RunnerTelemetryPayload,
} from './raceTypes';

export type GamePhase = 'start' | 'playing' | 'gameover';
export type WeatherKind = 'clear' | 'rain' | 'harmattan';

export type ObstacleKind = 'trotro' | 'okada' | 'wooden_barrier' | 'pothole' | 'low_barrier';
export type PowerUpKind = 'speed' | 'magnet' | 'freeze' | 'shield' | 'hoverboard';
export type RunEventKind = 'exam_rush' | 'night_mode' | 'boss_faceoff';
export type CollectibleKind =
  | 'coin'
  | 'past_questions'
  | 'pure_water'
  | 'energy_drink'
  | 'coin_magnet'
  | 'time_freeze'
  | 'shield'
  | 'hoverboard'
  | 'gift_box';

export interface ActiveEventHud {
  kind: RunEventKind;
  label: string;
  bonusLabel: string;
  remaining: number;
  duration: number;
  bossHp?: number;
  bossMaxHp?: number;
}

export interface RunFinishedSummary {
  bestScore: number;
  bankedCoins: number;
  score: number;
  runCoins: number;
  powerUpsUsed: number;
  elapsedSeconds: number;
  maxCombo: number;
  trotrosDodged: number;
  obstaclesDodged: number;
  giftsOpened: number;
  closeCalls: number;
  bossesDefeated: number;
  flawlessBossKos: number;
  campusReached: string | null;
  selectedSkin: SkinId;
}

export interface ActivePowerUpHud {
  kind: PowerUpKind;
  remaining: number;
  duration: number;
  charges?: number;
  maxCharges?: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  paused: boolean;
  score: number;
  coins: number;
  bankedCoins: number;
  selectedSkin: SkinId;
  characterId: CharacterId;
  outfitId: OutfitId;
  unlockedSkins: SkinId[];
  hearts: number;
  speedLevel: number;
  elapsedSeconds: number;
  bestScore: number;
  currentCampus: string | null;
  eventBanner: string | null;
  activeEvent: ActiveEventHud | null;
  bossFlash: { id: number; color: 'red' | 'gold' | 'cyan' } | null;
  raceTargetDistance: number | null;
  raceProgressMeters: number;
  closeCalls: number;
  spectateTargetName: string | null;
  canSpectate: boolean;
  pickupToast: { id: number; text: string; color: 'gold' | 'green' | 'blue' | 'red' } | null;
  heldPowerUps: PowerUpKind[];
  activePowerUps: ActivePowerUpHud[];
  coinCombo: number;
  maxCombo: number;
  timeOfDayLabel: string;
  weatherLabel: string;
  weatherKind: WeatherKind;
}

interface ActiveObstacle {
  kind: ObstacleKind;
  lane: number;
  z: number;
  mesh: THREE.Group;
  hit: boolean;
  moving: boolean;
  extraSpeed: number;
  honked: boolean;
  nearMissChecked?: boolean;
}

interface ActiveProjectile {
  lane: number;
  z: number;
  y: number;
  windup: number;
  mesh: THREE.Group;
  warnMesh: THREE.Mesh;
  hit: boolean;
}

interface ActiveCollectible {
  kind: CollectibleKind;
  lane: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
  phaseOffset: number;
}

interface ActiveJumpPad {
  lane: number;
  z: number;
  mesh: THREE.Group;
  used: boolean;
}

interface ActiveFeverArch {
  z: number;
  mesh: THREE.Group;
  announced: boolean;
}

interface GhostSample {
  t: number;
  x: number;
  y: number;
  s: 0 | 1; // sliding flag
}

interface CampusChunk {
  group: THREE.Group;
  z: number;
  flags: AnimatedFlag[];
  students: THREE.Group[];
  palmCrowns: THREE.Group[];
  leftSign: THREE.Mesh;
  rightSign: THREE.Mesh;
  landmark: THREE.Group | null;
  appliedZoneIndex: number | null;
}

interface ZoneSignSet {
  leftTex: THREE.CanvasTexture;
  leftMat: THREE.MeshStandardMaterial;
  rightTex: THREE.CanvasTexture;
  rightMat: THREE.MeshStandardMaterial;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  drag?: number;
  gravity?: number;
  spinX?: number;
  spinY?: number;
  followPlayer?: boolean;
  peakScale?: number;
  smoothBurst?: boolean;
}

interface ShockwaveWave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  delay: number;
  duration: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  yOffset: number;
  followPlayerY: boolean;
  riseSpeed: number;
  trackX: boolean;
}

interface RemoteRunnerEntity {
  id: string;
  name: string;
  skin: SkinId;
  rig: CharacterRig;
  labelSprite: THREE.Sprite;
  labelTex: THREE.CanvasTexture;
  targetX: number;
  targetY: number;
  targetZ: number;
  currentX: number;
  currentY: number;
  currentZ: number;
  sliding: boolean;
  distance: number;
  hearts: number;
  alive: boolean;
  powerUp: RacePowerUpKind;
  lastPowerUpSeq: number;
  lastHitSeq: number;
  runCycle: number;
  baseOpacityMaterials: { mat: THREE.Material; baseOpacity: number; baseTransparent: boolean }[];
  lastGhostFactor: number;
}

function createRunnerNameTag(name: string, accentHex = '#38bdf8'): {
  sprite: THREE.Sprite;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const label = name.trim().slice(0, 18) || 'Runner';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    const textW = Math.min(212, Math.max(88, ctx.measureText(label).width + 36));
    const x = (canvas.width - textW) / 2;
    const y = 10;
    const h = 44;
    const r = 12;

    // Rounded dark pill
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + textW - r, y);
    ctx.quadraticCurveTo(x + textW, y, x + textW, y + r);
    ctx.lineTo(x + textW, y + h - r);
    ctx.quadraticCurveTo(x + textW, y + h, x + textW - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, canvas.width / 2, y + h / 2 + 1, textW - 22);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.05, 0.52, 1);
  sprite.position.set(0, 2.38, 0);
  sprite.renderOrder = 10;
  return { sprite, texture };
}

const LANE_X = [-2.6, 0, 2.6] as const;
const CHUNK_LEN = 24;
const CHUNK_COUNT = 7;
const START_SPEED = 16.0;
const WARMUP_SECONDS = 2.0;
const RAMP_SECONDS = 5.0;
const BASE_SPEED = 20.5;
const SPEED_STEP = 3.8;
const MAX_SPEED = 45;
const TIME_FREEZE_FACTOR = 0.52;
const LEVEL_INTERVAL_SECONDS = 22;
const GRAVITY = -36;
const JUMP_VELOCITY = 10.6;
const SLIDE_DURATION = 0.68;
const BEST_SCORE_KEY = 'campus_runner_best_score_v1';
const SPEED_BOOST_EXTRA = 12.0;
const SPEED_BOOST_SLOWED_EXTRA = 4.2;
const SPEED_BOOST_MAX_CHARGES = 2;
const MAX_HELD_POWERUPS = 6;
const POWERUP_MIN_SECONDS = 14.0;
const POWERUP_MIN_WAVES = 9;
const GIFT_MIN_SECONDS = 24.0;
const GIFT_MIN_WAVES = 12;
const COIN_MAGNET_RANGE = 20.0;
const DOUBLE_TAP_MS = 340;
const TAP_MAX_MOVE = 18;
const DAY_CYCLE_DURATION = 96;
const WEATHER_CYCLE_DURATION = 94;
const COMBO_DECAY_SECONDS = 1.65;
const MAX_COIN_COMBO = 5;
const MOVING_TROTRO_EXTRA_SPEED = 12.5;
const OKADA_EXTRA_SPEED = 15.8;
const JUMP_PAD_VELOCITY = 13.0;
const PB_GHOST_KEY = 'campus_runner_pb_ghost_v1';
const GHOST_SAMPLE_INTERVAL = 0.15;
const GHOST_MAX_SAMPLES = 1800;

const CAMPUS_ZONES: {
  name: string;
  bg: string;
  accent: string;
  pillar: number;
  leftHall: string;
  leftSub: string;
  rightHall: string;
  rightSub: string;
}[] = [
  {
    name: 'Accra Technical University',
    bg: '#172554',
    accent: '#f59e0b',
    pillar: 0x172554,
    leftHall: 'ATU ENGINEERING',
    leftSub: 'TECHNICAL FACULTY',
    rightHall: 'ATU ADMINISTRATION',
    rightSub: 'ACCRA CAMPUS BLOCK',
  },
  {
    name: 'University of Ghana',
    bg: '#1e3a8a',
    accent: '#facc15',
    pillar: 0x1e3a8a,
    leftHall: 'AKUAFO HALL',
    leftSub: 'STUDENT RESIDENCE',
    rightHall: 'LECTURE HALL',
    rightSub: 'CENTRAL ACADEMIC BLOCK',
  },
  {
    name: 'KNUST Campus',
    bg: '#14532d',
    accent: '#facc15',
    pillar: 0x14532d,
    leftHall: 'UNITY HALL',
    leftSub: 'STUDENT RESIDENCE',
    rightHall: 'ENGINEERING BLOCK',
    rightSub: 'LECTURE COMPLEX',
  },
  {
    name: 'University of Cape Coast',
    bg: '#7c2d12',
    accent: '#fde047',
    pillar: 0x7c2d12,
    leftHall: 'CASFORD HALL',
    leftSub: 'STUDENT HOSTEL',
    rightHall: 'LECTURE THEATRE',
    rightSub: 'SCIENCE FACULTY',
  },
  {
    name: 'Ashesi University',
    bg: '#7f1d1d',
    accent: '#fde68a',
    pillar: 0x7f1d1d,
    leftHall: 'ASHESI HOSTEL',
    leftSub: 'CAMPUS RESIDENCE',
    rightHall: 'ACADEMIC HALL',
    rightSub: 'ENGINEERING & ARTS',
  },
  {
    name: 'UPSA Campus',
    bg: '#0f172a',
    accent: '#38bdf8',
    pillar: 0x0f172a,
    leftHall: 'UPSA HOSTEL',
    leftSub: 'STUDENT RESIDENCE',
    rightHall: 'LECTURE COMPLEX',
    rightSub: 'BUSINESS SCHOOL',
  },
];

// Pre-allocated math helpers (zero GC in render loop)
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();

function detectMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
}

function detectSoftwareWebGL(): boolean {
  if (detectMobileDevice()) return false;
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

function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry) geometries.add(obj.geometry);
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) {
          if (m) materials.add(m);
        }
      } else if (obj.material) {
        materials.add(obj.material);
      }
    }
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

export class CampusRunnerEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onContextLostCallback?: () => void;
  private onContextRestoredCallback?: () => void;

  private isMobile: boolean;
  private isSoftwareGl: boolean;
  private contextLost = false;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TextureBundle;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private mobilePixelRatioCap = 1.0;
  private perfFrameSum = 0;
  private perfFrameCount = 0;
  private propFrameToggle = false;
  private particlePool: THREE.Mesh[] = [];
  private skyUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uZenith: { value: THREE.Color };
    uMidSky: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uGroundHaze: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uNightMix: { value: number };
  };
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private fogRef!: THREE.Fog;
  private bgColorRef!: THREE.Color;
  private streetLampBulbMats: THREE.MeshStandardMaterial[] = [];
  private dustPoints: THREE.Points;

  // Dynamic weather systems (Tropical Rain & Harmattan Dust Storm)
  private rainLines!: THREE.LineSegments;
  private rainLineMat!: THREE.LineBasicMaterial;
  private rainSpeeds = new Float32Array(0);
  private rainBaseX = new Float32Array(0);
  private rainBaseY = new Float32Array(0);
  private rainBaseZ = new Float32Array(0);
  private rainLengths = new Float32Array(0);
  private rainSplashes!: THREE.Points;
  private rainSplashMat!: THREE.PointsMaterial;
  private rainSplashVel = new Float32Array(0);
  private rainDropTex!: THREE.CanvasTexture;
  private harmattanPoints!: THREE.Points;
  private harmattanPointMat!: THREE.PointsMaterial;
  private harmattanVel = new Float32Array(0);
  private harmattanDustTex!: THREE.CanvasTexture;
  private harmattanStreaks!: THREE.LineSegments;
  private harmattanStreakMat!: THREE.LineBasicMaterial;
  private harmattanStreakSpeeds = new Float32Array(0);
  private harmattanStreakLen = new Float32Array(0);
  private weatherKind: WeatherKind = 'clear';
  private weatherTime = 0;
  private rainIntensity = 0;
  private harmattanIntensity = 0;
  private lightningTimer = 5.5;
  private lightningFlash = 0;

  private player: CharacterRig;
  private lecturer: CharacterRig;
  private chunks: CampusChunk[] = [];
  private obstacles: ActiveObstacle[] = [];
  private collectibles: ActiveCollectible[] = [];
  private jumpPads: ActiveJumpPad[] = [];
  private feverArches: ActiveFeverArch[] = [];
  private wavesSinceFever = 0;
  private wavesSinceJumpPad = 0;
  private ghostSamplesRecording: GhostSample[] = [];
  private ghostRecordTimer = 0;
  private pbGhostSamples: GhostSample[] = [];
  private pbGhostRig: CharacterRig | null = null;
  private pbGhostLabelSprite: THREE.Sprite | null = null;
  private pbGhostLabelTex: THREE.CanvasTexture | null = null;
  private campusGates: {
    mesh: THREE.Group;
    tex: THREE.CanvasTexture;
    z: number;
    campusName: string;
    zoneIndex: number;
    triggered: boolean;
  }[] = [];
  private zoneSignMaterials: Map<number, ZoneSignSet> = new Map();
  private defaultSignMaterials: THREE.Material[] = [];
  private particles: BurstParticle[] = [];
  private shockwaves: ShockwaveWave[] = [];
  private prevBurstPlayerX = 0;
  private prevBurstPlayerY = 0;

  private particleGeo = new THREE.OctahedronGeometry(0.11, 0);
  private shockwaveRingGeo = new THREE.RingGeometry(0.58, 0.92, 48);
  private shockwaveTorusGeo = new THREE.TorusGeometry(0.76, 0.055, 10, 48);
  private shockwaveDomeGeo = new THREE.SphereGeometry(0.85, 22, 14);
  private goldPartMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  private greenPartMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  private bluePartMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  private redPartMat = new THREE.MeshBasicMaterial({ color: 0xf87171 });
  private cyanSparkMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private limeSparkMat = new THREE.MeshBasicMaterial({
    color: 0xbef264,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private goldSparkMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private roseSparkMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private iceSparkMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private whiteSparkMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Game State
  private phase: GamePhase = 'start';
  private paused = false;
  private score = 0;
  private distanceScoreAcc = 0;
  private coins = 0;
  private bankedCoins = 0;
  private unlockedSkins: SkinId[] = ['default'];
  private selectedSkin: SkinId = 'default';
  private selectedCharacter: CharacterId = 'default';
  private selectedOutfit: OutfitId = 'none';
  private skinPreviewOpen = false;
  private previewYaw = 0;
  private previewPop = 0;
  private previewPad!: THREE.Mesh;
  private previewRing!: THREE.Mesh;
  private hearts = 3;
  private bestScore = 0;
  private elapsedSeconds = 0;
  private speedLevel = 1;
  private currentSpeed = START_SPEED;
  private currentCampus: string | null = null;
  private currentZoneIndex: number | null = null;
  private authLocked = true;
  private onRunFinishedCallback?: (data: RunFinishedSummary) => void;
  private onSkinChangedCallback?: (data: {
    bankedCoins: number;
    unlockedSkins: SkinId[];
    selectedSkin: SkinId;
  }) => void;

  // Player Physics
  private targetLane = 1;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private isGrounded = true;
  private slideTimer = 0;
  private invulnTimer = 0;
  private lecturerCloseTimer = 0;
  private shakeTimer = 0;
  private runCycle = 0;

  // Spawner
  private nextSpawnZ = -44;
  private lastTrotroCount = 0;
  private wavesSinceWater = 0;
  private wavesSincePowerUp = 0;
  private timeSincePowerUp = 0;
  private wavesSinceGift = 0;
  private timeSinceGift = 0;

  // Power-Ups, Combo, Juice & Day-Night Cycle
  private heldPowerUps: PowerUpKind[] = [];
  private activeSpeed: { remaining: number; duration: number; charges: number } | null = null;
  private activeMagnet: { remaining: number; duration: number } | null = null;
  private activeFreeze: { remaining: number; duration: number } | null = null;
  private activeShield: { remaining: number; duration: number } | null = null;
  private activeHoverboard: { remaining: number; duration: number } | null = null;
  private speedTrailTimer = 0;
  private speedAuraRing!: THREE.Mesh;
  private magnetAuraRing!: THREE.Mesh;
  private freezeAuraRing!: THREE.Mesh;
  private shieldAuraBubble!: THREE.Mesh;
  private hoverboardMesh!: THREE.Group;
  private activeEvent: ActiveEventHud | null = null;
  private nextEventAt = 34;
  private eventToggle = 0;
  private nightEventBlend = 0;
  private lecturerAttackTimer = 3.2;
  private projectiles: ActiveProjectile[] = [];
  private bossFaceOff = false;
  private bossFaceOffTimer = 0;
  private bossFaceOffDuration = 15;
  private bossRound = 0;
  private bossHp = 3;
  private bossMaxHp = 3;
  private bossKoTimer = 0;
  private bossKnockbackZ = 0;
  private bossBeatTimer = 0;
  private bossBeatHigh = false;
  private bossAttackCycle = 0;
  private bossHitsTakenThisFight = 0;
  private runBossesDefeated = 0;
  private runFlawlessBossKos = 0;
  private nextBossAt = 120;
  private bossDodgedCount = 0;
  private bossLane = 1;
  private bossLaneTimer = 1.4;
  private cameraFlipBlend = 0;
  private counterOrbTimer = 2.6;
  private counterPickups: { lane: number; z: number; mesh: THREE.Group }[] = [];
  private counterShots: { lane: number; z: number; mesh: THREE.Group }[] = [];
  private flashCounter = 0;
  private pendingFlash: HudSnapshot['bossFlash'] = null;
  private jumpBufferTimer = 0;
  private selectedBoard: HoverboardStyleId = 'classic_gold';
  private selectedTrail: TrailStyleId = 'none';
  private runTrailTimer = 0;
  private doubleScoreBoostTimer = 0;
  private closeCalls = 0;
  private spectateTargetId: string | null = null;
  private powerUpsUsed = 0;
  private runTrotrosDodged = 0;
  private runObstaclesDodged = 0;
  private runGiftsOpened = 0;
  private coinCombo = 0;
  private coinComboTimer = 0;
  private maxCombo = 0;
  private hitStopTimer = 0;
  private dayCycleTime = 0;
  private timeOfDayLabel = 'Golden Hour';

  // Multiplayer Race Mode
  private trackRng: () => number = Math.random;
  private raceActive = false;
  private raceGridPreview = false;
  private raceDistance = 0;
  private raceTargetDistance: number | null = null;
  private raceFinishTriggered = false;
  private finishArch: THREE.Group | null = null;
  private racePowerUpSeq = 0;
  private raceHitSeq = 0;
  private raceLastEmitTime = 0;
  private raceOnState?: (state: RunnerTelemetryPayload) => void;
  private raceOnEliminated?: (score: number, coins: number, distance: number) => void;
  private raceOnFinish?: (distance: number, score: number, coins: number) => void;
  private onBossKoCallback?: (totalDefeatedInRun: number, flawless: boolean) => void;
  private remoteRunners: Map<string, RemoteRunnerEntity> = new Map();

  // HUD throttling
  private bannerTimer = 0;
  private eventBanner: string | null = null;
  private toastCounter = 0;
  private lastHudPushTime = 0;
  private pendingToast: HudSnapshot['pickupToast'] = null;

  // Loop & Timing
  private frameId = 0;
  private lastTime = 0;
  private disposed = false;

  // Input tracking
  private swipeStartX = 0;
  private swipeStartY = 0;
  private swipeActive = false;
  private swipeMoved = false;
  private lastTapTime = 0;
  private lastTapX = 0;
  private lastTapY = 0;

  // Bound listeners
  private handleResizeBound: () => void;
  private handleOrientationChangeBound: () => void;
  private orientationTimer: number | null = null;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleTouchStartBound: (e: TouchEvent) => void;
  private handleTouchMoveBound: (e: TouchEvent) => void;
  private handleTouchEndBound: () => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;
  private handleVisibilityChangeBound: () => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextLost?: () => void,
    onContextRestored?: () => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextLostCallback = onContextLost;
    this.onContextRestoredCallback = onContextRestored;

    try {
      const saved = localStorage.getItem(BEST_SCORE_KEY);
      if (saved) this.bestScore = parseInt(saved, 10) || 0;
    } catch {
      this.bestScore = 0;
    }

    const skinSave = loadSkinSaveState();
    this.bankedCoins = skinSave.bankedCoins;
    this.unlockedSkins = skinSave.unlockedSkins;
    const loadout = loadLoadoutState(this.unlockedSkins, skinSave.selectedSkin);
    this.selectedCharacter = loadout.characterId;
    this.selectedOutfit = loadout.outfitId;
    this.selectedSkin = this.selectedCharacter;

    this.isMobile = detectMobileDevice();
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobile,
      powerPreference: this.isMobile ? 'default' : 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.isMobile ? 1.28 : 1.08;
    const maxPixelRatio = this.isSoftwareGl ? 1 : this.isMobile ? this.mobilePixelRatioCap : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.bgColorRef = new THREE.Color(0xf0caa0);
    this.scene.background = this.bgColorRef;
    this.fogRef = new THREE.Fog(0xf0caa0, this.isMobile ? 34 : 44, this.isMobile ? 104 : 134);
    this.scene.fog = this.fogRef;

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.1, this.isMobile ? 175 : 220);
    this.camera.position.set(0, 4.4, 7.6);

    // Dynamic Day-Sunset-Night Sky Dome with sun/moon scattering, stars & drifting clouds
    this.skyUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.36, -0.82).normalize() },
      uZenith: { value: new THREE.Color(0.18, 0.44, 0.78) },
      uMidSky: { value: new THREE.Color(0.46, 0.70, 0.88) },
      uHorizon: { value: new THREE.Color(0.95, 0.79, 0.62) },
      uGroundHaze: { value: new THREE.Color(0.76, 0.60, 0.46) },
      uSunColor: { value: new THREE.Color(1.0, 0.84, 0.56) },
      uNightMix: { value: 0.0 },
    };
    const skyGeo = new THREE.SphereGeometry(175, this.isMobile ? 20 : 32, this.isMobile ? 14 : 20);
    const skyOctaves = this.isMobile ? 2 : 4;
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uGroundHaze;
        uniform vec3 uSunColor;
        uniform float uNightMix;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < ${skyOctaves}; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          vec3 col = mix(uHorizon, uMidSky, pow(h, 0.45));
          col = mix(col, uZenith, pow(h, 1.15));
          if (dir.y < 0.0) {
            col = mix(uHorizon, uGroundHaze, clamp(-dir.y * 4.0, 0.0, 1.0));
          }

          // Twinkling stars at dusk & night
          if (uNightMix > 0.15 && dir.y > 0.06) {
            vec2 starGrid = floor((dir.xz / (dir.y + 0.35)) * 46.0);
            float s = hash(starGrid);
            if (s > 0.985) {
              float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + s * 6.0) + s * 40.0);
              float starAlpha = smoothstep(0.06, 0.32, dir.y) * smoothstep(0.15, 0.78, uNightMix);
              col += vec3(0.95, 0.97, 1.0) * twinkle * starAlpha * 0.95;
            }
          }

          // Sun or moon disc & atmospheric glow halo
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 12.0) * (0.48 - uNightMix * 0.22);
          col += mix(uSunColor, vec3(1.0, 0.98, 0.92), 0.55) * pow(sunDot, 180.0) * (1.15 - uNightMix * 0.35);

          // Layered drifting clouds above horizon
          if (dir.y > 0.02) {
            vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.45;
            cloudUv += vec2(uTime * 0.012, -uTime * 0.008);
            float c = fbm(cloudUv);
            float mask = smoothstep(0.48, 0.76, c) * smoothstep(0.02, 0.24, dir.y);
            vec3 dayCloud = mix(uHorizon * 1.08, vec3(1.0, 0.97, 0.91), pow(sunDot, 3.0) * 0.65 + 0.35);
            vec3 nightCloud = mix(vec3(0.08, 0.12, 0.22), vec3(0.22, 0.28, 0.44), pow(sunDot, 3.0) * 0.6 + 0.2);
            vec3 cloudCol = mix(dayCloud, nightCloud, uNightMix);
            col = mix(col, cloudCol, mask * (0.68 - uNightMix * 0.28));
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.frustumCulled = false;
    this.scene.add(skyDome);

    // Outdoor golden-hour environment map on desktop (skipped on mobile where a cheap AmbientLight keeps colors bright with zero cubemap lag)
    if (!this.isMobile && !this.isSoftwareGl) {
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x9bc4e2);
      const envSky = new THREE.Mesh(
        new THREE.SphereGeometry(20, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x7ab4e0, side: THREE.BackSide }),
      );
      envScene.add(envSky);
      const envSun = new THREE.Mesh(
        new THREE.SphereGeometry(2.5, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff0c2 }),
      );
      envSun.position.set(10, 9, -15);
      envScene.add(envSun);
      const envHorizon = new THREE.Mesh(
        new THREE.CylinderGeometry(18, 18, 6, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xf2c997, side: THREE.BackSide }),
      );
      envHorizon.position.y = -1;
      envScene.add(envHorizon);
      const envGround = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 40),
        new THREE.MeshBasicMaterial({ color: 0x6b533b }),
      );
      envGround.rotation.x = -Math.PI / 2;
      envGround.position.y = -3.5;
      envScene.add(envGround);

      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envRenderTarget = pmrem.fromScene(envScene, 0.05);
      this.scene.environment = this.envRenderTarget.texture;
      pmrem.dispose();
      envScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
    }

    // Subtle sunlit floating golden dust motes (skipped on mobile to save per-frame buffer uploads)
    const moteCount = this.isMobile ? 1 : 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 18;
      motePos[i * 3 + 1] = 0.6 + Math.random() * 6.5;
      motePos[i * 3 + 2] = -Math.random() * 44 + 8;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xffe8b0,
      size: 0.09,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(moteGeo, moteMat);
    this.dustPoints.visible = !this.isMobile;
    this.scene.add(this.dustPoints);

    // Dynamic tropical rain & Harmattan dust storm particle layers
    this.initWeatherSystems();

    // Dynamic sunlight rig paired with cool sky hemisphere fill (+ lightweight AmbientLight on mobile for bright, vibrant colors)
    if (this.isMobile) {
      const mobileAmbient = new THREE.AmbientLight(0xfffaf0, 0.88);
      this.scene.add(mobileAmbient);
    }

    this.hemiLight = new THREE.HemisphereLight(0xbbe0ff, 0x9c6e46, this.isMobile ? 1.62 : 1.18);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffebb8, this.isMobile ? 2.85 : 2.42);
    this.sunLight.position.set(18, 17, -14);
    this.sunLight.castShadow = !this.isSoftwareGl && !this.isMobile;
    const shadowSize = 2048;
    this.sunLight.shadow.mapSize.width = shadowSize;
    this.sunLight.shadow.mapSize.height = shadowSize;
    this.sunLight.shadow.radius = 3.2;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 92;
    this.sunLight.shadow.camera.left = -18;
    this.sunLight.shadow.camera.right = 18;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -28;
    this.sunLight.shadow.bias = -0.0003;
    this.sunLight.shadow.normalBias = 0.028;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xffcf86, this.isMobile ? 0.95 : 0.85);
    this.rimLight.position.set(-14, 10, -22);
    this.scene.add(this.rimLight);

    if (!this.isMobile) {
      const frontFill = new THREE.DirectionalLight(0xdbeafe, 0.58);
      frontFill.position.set(-6, 9, 14);
      this.scene.add(frontFill);
    }

    // Procedural Textures (cap anisotropy on mobile for faster fill rate)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createCampusTextures(this.isMobile ? Math.min(2, maxAniso) : maxAniso);

    // Characters
    this.player = createPlayerRig(this.textures, this.selectedCharacter, this.selectedOutfit);
    this.scene.add(this.player.root);

    this.lecturer = createLecturerRig(this.textures);
    this.lecturer.root.position.set(0, 0, 3.8);
    this.scene.add(this.lecturer.root);

    // Power-up aura rings (follow player smoothly independent of skin swaps)
    this.speedAuraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.055, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.78 }),
    );
    this.speedAuraRing.rotation.x = Math.PI / 2;
    this.speedAuraRing.visible = false;
    this.scene.add(this.speedAuraRing);

    this.magnetAuraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.05, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.72 }),
    );
    this.magnetAuraRing.rotation.x = Math.PI / 2;
    this.magnetAuraRing.visible = false;
    this.scene.add(this.magnetAuraRing);

    this.freezeAuraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.26, 0.05, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 }),
    );
    this.freezeAuraRing.rotation.x = Math.PI / 2;
    this.freezeAuraRing.visible = false;
    this.scene.add(this.freezeAuraRing);

    // Translucent Shield energy bubble
    this.shieldAuraBubble = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.18, 1),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.24,
        wireframe: false,
        depthWrite: false,
      }),
    );
    this.shieldAuraBubble.visible = false;
    this.scene.add(this.shieldAuraBubble);

    // Neon Campus Hoverboard under player's feet
    this.hoverboardMesh = createHoverboardMesh();
    this.hoverboardMesh.visible = false;
    this.scene.add(this.hoverboardMesh);
    const savedCos = loadCosmeticsState();
    this.setCosmetics(savedCos.selectedBoard, savedCos.selectedTrail);

    // Locker room turntable stage under the character's feet
    this.previewPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.98, 0.04, 36),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.35,
        metalness: 0.45,
        transparent: true,
        opacity: 0.85,
      }),
    );
    this.previewPad.position.set(0, 0.02, 0);
    this.previewPad.receiveShadow = true;
    this.previewPad.visible = false;
    this.scene.add(this.previewPad);

    this.previewRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.032, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9 }),
    );
    this.previewRing.rotation.x = Math.PI / 2;
    this.previewRing.position.set(0, 0.045, 0);
    this.previewRing.visible = false;
    this.scene.add(this.previewRing);

    // Build Campus Chunks
    this.initCampusChunks();

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.handleResizeBound = this.onResize.bind(this);
    this.handleOrientationChangeBound = () => {
      this.onResize();
      if (this.orientationTimer !== null) {
        window.clearTimeout(this.orientationTimer);
      }
      // iOS Safari updates innerWidth/innerHeight slightly after orientationchange fires
      this.orientationTimer = window.setTimeout(() => {
        this.orientationTimer = null;
        this.onResize();
      }, 180);
    };
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleTouchStartBound = this.onTouchStart.bind(this);
    this.handleTouchMoveBound = this.onTouchMove.bind(this);
    this.handleTouchEndBound = this.onTouchEnd.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      if (this.phase === 'playing' && !this.paused) {
        this.setPaused(true);
      }
      this.onContextLostCallback?.();
    };
    this.handleContextRestoredBound = () => {
      if (this.disposed) return;
      this.contextLost = false;
      this.lastTime = performance.now();
      this.onContextRestoredCallback?.();
      this.scheduleNextFrame();
    };
    this.handleVisibilityChangeBound = () => {
      if (document.hidden && this.phase === 'playing' && !this.paused) {
        this.setPaused(true);
      }
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('orientationchange', this.handleOrientationChangeBound);
    window.visualViewport?.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    document.addEventListener('visibilitychange', this.handleVisibilityChangeBound);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('touchstart', this.handleTouchStartBound, { passive: true });
    canvas.addEventListener('touchmove', this.handleTouchMoveBound, { passive: false });
    canvas.addEventListener('touchend', this.handleTouchEndBound, { passive: true });
    canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    canvas.addEventListener('pointerup', this.handlePointerUpBound);
    canvas.addEventListener('webglcontextlost', this.handleContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.pushHud(true);
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private initCampusChunks(): void {
    const roadGeo = new THREE.PlaneGeometry(9.0, CHUNK_LEN);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.road,
      bumpMap: this.textures.roadBump,
      bumpScale: 0.032,
      roughnessMap: this.textures.roadRoughness,
      roughness: 0.9,
      metalness: 0.06,
    });

    const sidewalkGeo = new THREE.BoxGeometry(3.2, 0.14, CHUNK_LEN);
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: this.textures.sidewalk,
      bumpMap: this.textures.sidewalkBump,
      bumpScale: 0.028,
      roughness: 0.9,
    });

    const curbGeo = new THREE.BoxGeometry(0.28, 0.2, CHUNK_LEN);
    const curbMat = new THREE.MeshStandardMaterial({
      map: this.textures.sidewalk,
      bumpMap: this.textures.sidewalkBump,
      bumpScale: 0.02,
      color: 0xd8d1c4,
      roughness: 0.86,
    });

    const lawnGeo = new THREE.PlaneGeometry(52, CHUNK_LEN);
    lawnGeo.rotateX(-Math.PI / 2);
    const lawnMat = new THREE.MeshStandardMaterial({
      map: this.textures.grass,
      bumpMap: this.textures.grassBump,
      bumpScale: 0.045,
      roughness: 0.96,
    });

    const studentPalette: [number, number][] = [
      [0xfacc15, 0x1e293b],
      [0xdc2626, 0x1e3a8a],
      [0x2563eb, 0x334155],
      [0xf8fafc, 0x166534],
      [0xea580c, 0x18181b],
    ];

    for (let i = 0; i < CHUNK_COUNT; i++) {
      const chunkGroup = new THREE.Group();
      const z = CHUNK_LEN - i * CHUNK_LEN;
      chunkGroup.position.z = z;

      const road = new THREE.Mesh(roadGeo, roadMat);
      road.position.y = 0;
      road.receiveShadow = true;
      chunkGroup.add(road);

      // Left & Right Curbs + Sidewalks + Lawns
      for (const side of [-1, 1] as const) {
        const curb = new THREE.Mesh(curbGeo, curbMat);
        curb.position.set(side * 4.64, 0.1, 0);
        curb.receiveShadow = true;
        chunkGroup.add(curb);

        const sw = new THREE.Mesh(sidewalkGeo, sidewalkMat);
        sw.position.set(side * 6.38, 0.07, 0);
        sw.receiveShadow = true;
        chunkGroup.add(sw);

        const lawn = new THREE.Mesh(lawnGeo, lawnMat);
        lawn.position.set(side * 33.8, -0.02, 0);
        lawn.receiveShadow = true;
        chunkGroup.add(lawn);
      }

      // Hostel / Hall on Left (x = -14.2) & Academic Block on Right (x = +14.2)
      const akuafo = createAkuafoHall(this.textures);
      akuafo.position.set(-14.2, 0, 0);
      chunkGroup.add(akuafo);
      const leftSign = akuafo.userData.signMesh as THREE.Mesh;
      leftSign.visible = false;
      if (leftSign.material instanceof THREE.Material) {
        this.defaultSignMaterials.push(leftSign.material);
      }

      const lecture = createLectureHall(this.textures);
      lecture.position.set(14.2, 0, 0);
      chunkGroup.add(lecture);
      const rightSign = lecture.userData.signMesh as THREE.Mesh;
      rightSign.visible = false;
      if (rightSign.material instanceof THREE.Material) {
        this.defaultSignMaterials.push(rightSign.material);
      }

      // Curved Organic Palm Trees lining both boulevards
      const palmCrowns: THREE.Group[] = [];
      for (const pz of [-8.5, 4.5]) {
        const palmL = createPalmTree(this.textures);
        palmL.position.set(-7.6, 0, pz);
        palmL.rotation.y = pz * 0.7;
        palmL.scale.setScalar(0.95 + (i % 2) * 0.14);
        chunkGroup.add(palmL);
        if (palmL.userData.crown) palmCrowns.push(palmL.userData.crown as THREE.Group);

        const palmR = createPalmTree(this.textures);
        palmR.position.set(7.6, 0, pz - 2.0);
        palmR.rotation.y = pz * -0.9;
        palmR.scale.setScalar(1.0 + ((i + 1) % 2) * 0.12);
        chunkGroup.add(palmR);
        if (palmR.userData.crown) palmCrowns.push(palmR.userData.crown as THREE.Group);
      }

      // Streetlamps, planter shrubs & cast-iron storm grates for grounded campus realism
      for (const side of [-1, 1] as const) {
        const lamp = createStreetLamp();
        lamp.position.set(side * 5.05, 0.14, -1.5 + side * 4.5);
        lamp.rotation.y = side === -1 ? 0 : Math.PI;
        if (lamp.userData.bulbMat instanceof THREE.MeshStandardMaterial) {
          this.streetLampBulbMats.push(lamp.userData.bulbMat);
        }
        chunkGroup.add(lamp);

        const shrub = createRoadsideShrub(this.textures);
        shrub.position.set(side * 8.65, 0, -1.2);
        chunkGroup.add(shrub);

        const grate = createStormGrate();
        grate.position.set(side * 4.24, 0.005, 5.5 * side);
        chunkGroup.add(grate);
      }

      const flags: AnimatedFlag[] = [];
      if (i % 2 === 0) {
        const flagL = createGhanaFlag(this.textures);
        flagL.group.position.set(-5.6, 0, -2.5);
        chunkGroup.add(flagL.group);
        flags.push(flagL);
      } else {
        const flagR = createGhanaFlag(this.textures);
        flagR.group.position.set(5.6, 0, -2.5);
        flagR.group.rotation.y = Math.PI;
        chunkGroup.add(flagR.group);
        flags.push(flagR);
      }

      // Students watching & cheering along sidewalks
      const students: THREE.Group[] = [];
      for (let s = 0; s < 3; s++) {
        const side = s % 2 === 0 ? -1 : 1;
        const [shirt, pants] = studentPalette[(i + s) % studentPalette.length];
        const student = createSpectatorStudent(shirt, pants, -side);
        student.position.set(side * (6.2 + (s % 2) * 0.5), 0.14, -8 + s * 7.5);
        student.userData.bouncePhase = i * 1.4 + s * 2.1;
        chunkGroup.add(student);
        students.push(student);
      }

      this.scene.add(chunkGroup);
      this.chunks.push({
        group: chunkGroup,
        z,
        flags,
        students,
        palmCrowns,
        leftSign,
        rightSign,
        landmark: null,
        appliedZoneIndex: null,
      });
    }
  }

  private getZoneSignMaterials(zoneIndex: number): ZoneSignSet {
    const cached = this.zoneSignMaterials.get(zoneIndex);
    if (cached) return cached;

    const zone = CAMPUS_ZONES[zoneIndex];
    const leftTex = createHallSignTexture(
      zone.leftHall,
      zone.leftSub,
      '#7c2020',
      zone.accent,
      '#f7d167',
    );
    const leftMat = new THREE.MeshStandardMaterial({ map: leftTex, roughness: 0.45 });

    const rightTex = createHallSignTexture(
      zone.rightHall,
      zone.rightSub,
      zone.bg,
      zone.accent,
      '#bae6fd',
    );
    const rightMat = new THREE.MeshStandardMaterial({ map: rightTex, roughness: 0.42 });

    const set: ZoneSignSet = { leftTex, leftMat, rightTex, rightMat };
    this.zoneSignMaterials.set(zoneIndex, set);
    return set;
  }

  // ---------- GAME FLOW & SKINS ----------

  public setAuthLocked(locked: boolean): void {
    this.authLocked = locked;
  }

  public setSyncCallbacks(callbacks: {
    onRunFinished?: (data: RunFinishedSummary) => void;
    onSkinChanged?: (data: {
      bankedCoins: number;
      unlockedSkins: SkinId[];
      selectedSkin: SkinId;
    }) => void;
    onBossKo?: (totalDefeatedInRun: number, flawless: boolean) => void;
  }): void {
    this.onRunFinishedCallback = callbacks.onRunFinished;
    this.onSkinChangedCallback = callbacks.onSkinChanged;
    this.onBossKoCallback = callbacks.onBossKo;
  }

  public unlockSkinFree(skinId: SkinId): boolean {
    if (this.unlockedSkins.includes(skinId)) return false;
    this.unlockedSkins = [...this.unlockedSkins, skinId];
    saveSkinSaveState({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    this.onSkinChangedCallback?.({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    this.pushHud(true);
    return true;
  }

  public setCosmetics(boardId: HoverboardStyleId, trailId: TrailStyleId): void {
    this.selectedBoard = boardId;
    this.selectedTrail = trailId;
    if (!this.hoverboardMesh) return;
    const def = getHoverboardStyle(boardId);
    const ud = this.hoverboardMesh.userData as {
      deckMat?: THREE.MeshStandardMaterial;
      stripeMat?: THREE.MeshStandardMaterial;
      glowMat?: THREE.MeshBasicMaterial;
      finMat?: THREE.MeshStandardMaterial;
    };
    ud.deckMat?.color.setHex(def.deckHex);
    ud.stripeMat?.color.setHex(def.stripeHex);
    ud.stripeMat?.emissive.setHex(def.stripeEmissiveHex);
    ud.glowMat?.color.setHex(def.glowHex);
    ud.finMat?.color.setHex(def.finHex);
    ud.finMat?.emissive.setHex(def.finHex);
  }

  public applyPreRunBoosts(boosts: PreRunBoostId[]): void {
    if (this.phase !== 'playing') return;
    if (boosts.includes('head_start')) {
      this.activeSpeed = { remaining: 5.2, duration: 5.2, charges: SPEED_BOOST_MAX_CHARGES };
      this.invulnTimer = Math.max(this.invulnTimer, 5.6);
      this.triggerToast('HEAD START LAUNCH!', 'gold');
    }
    if (boosts.includes('bonus_shield')) {
      this.activeShield = { remaining: 14, duration: 14 };
      this.shieldAuraBubble.visible = true;
    }
    if (boosts.includes('double_score')) {
      this.doubleScoreBoostTimer = 20;
    }
    if (boosts.length > 0) {
      soundEngine.playPowerUpPickup();
      this.pushHud(true);
    }
  }

  public addCoins(amount: number): void {
    const safe = Math.max(0, Math.floor(amount));
    if (safe <= 0) return;
    this.bankedCoins += safe;
    saveSkinSaveState({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    this.onSkinChangedCallback?.({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    soundEngine.unlock();
    soundEngine.playMissionClaim();
    this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 'gold', 14);
    this.pushHud(true);
  }

  /** Credits coins from the 7-day streak bonus without triggering a skin-spend cloud write. */
  public creditStreakCoins(amount: number): number {
    const safe = Math.max(0, Math.floor(amount));
    if (safe > 0) {
      this.bankedCoins += safe;
      saveSkinSaveState({
        bankedCoins: this.bankedCoins,
        unlockedSkins: this.unlockedSkins,
        selectedSkin: this.selectedSkin,
      });
      soundEngine.unlock();
      this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 'gold', 16);
      this.pushHud(true);
    }
    return this.bankedCoins;
  }

  /** Loads earned rare power-ups into held run slots (up to MAX_HELD_POWERUPS). */
  public grantHeldPowerUps(items: PowerUpKind[]): number {
    if (!items || items.length === 0) return 0;
    let added = 0;
    for (const kind of items) {
      if (this.heldPowerUps.length >= MAX_HELD_POWERUPS) break;
      this.heldPowerUps.push(kind);
      added++;
    }
    if (added > 0) {
      this.triggerToast(
        added > 1 ? `${added}× STREAK BOOSTS READY!` : 'STREAK BOOST READY!',
        'gold',
      );
      this.pushHud(true);
    }
    return added;
  }

  public spendCoins(amount: number): boolean {
    const safe = Math.max(0, Math.floor(amount));
    if (safe <= 0 || this.bankedCoins < safe) return false;
    this.bankedCoins -= safe;
    saveSkinSaveState({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    this.onSkinChangedCallback?.({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    soundEngine.unlock();
    soundEngine.playUnlock();
    this.pushHud(true);
    return true;
  }

  public hydrateProgress(progress: {
    bestScore: number;
    bankedCoins: number;
    unlockedSkins: SkinId[];
    selectedSkin: SkinId;
  }): void {
    this.bestScore = Math.max(0, Math.floor(progress.bestScore));
    this.bankedCoins = Math.max(0, Math.floor(progress.bankedCoins));
    this.unlockedSkins = progress.unlockedSkins.includes('default')
      ? [...progress.unlockedSkins]
      : ['default', ...progress.unlockedSkins];
    const loadout = loadLoadoutState(this.unlockedSkins, progress.selectedSkin);
    this.selectedCharacter = loadout.characterId;
    this.selectedOutfit = loadout.outfitId;
    this.selectedSkin = this.selectedCharacter;

    try {
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    } catch {
      // ignore storage errors
    }
    saveLoadoutState({
      characterId: this.selectedCharacter,
      outfitId: this.selectedOutfit,
    });
    saveSkinSaveState({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });

    this.swapPlayerLoadout(this.selectedCharacter, this.selectedOutfit);
    this.pushHud(true);
  }

  public setSkinPreviewOpen(open: boolean): void {
    this.skinPreviewOpen = open;
    this.previewYaw = 0;
    this.previewPop = open ? 0.55 : 0;
    if (this.previewPad) this.previewPad.visible = open;
    if (this.previewRing) this.previewRing.visible = open;
    if (this.lecturer) this.lecturer.root.visible = !open;
    if (!open) {
      this.player.root.rotation.y = 0;
      this.player.root.scale.setScalar(1);
    }
  }

  public rotatePreview(deltaRad: number): void {
    if (!this.skinPreviewOpen || !Number.isFinite(deltaRad)) return;
    this.previewYaw += deltaRad;
  }

  public resetPreviewRotation(): void {
    this.previewYaw = 0;
  }

  public selectDefaultOutfit(): void {
    if (this.authLocked) return;
    soundEngine.unlock();
    this.selectedOutfit = 'none';
    soundEngine.playEquip();
    saveLoadoutState({
      characterId: this.selectedCharacter,
      outfitId: this.selectedOutfit,
    });
    this.swapPlayerLoadout(this.selectedCharacter, this.selectedOutfit);
    this.pushHud(true);
  }

  public selectOutfit(skinId: SkinId): boolean {
    if (this.authLocked) return false;
    soundEngine.unlock();
    const skin = CHARACTER_SKINS.find((s) => s.id === skinId);
    if (!skin || !isOutfitId(skinId)) return false;

    const alreadyUnlocked = this.unlockedSkins.includes(skinId);
    if (alreadyUnlocked) {
      soundEngine.playEquip();
    } else {
      if (this.bankedCoins < skin.cost) return false;
      this.bankedCoins -= skin.cost;
      this.unlockedSkins = [...this.unlockedSkins, skinId];
      soundEngine.playUnlock();
      this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 'gold', 16);
    }

    this.selectedOutfit = skinId === this.selectedCharacter ? 'none' : skinId;

    saveLoadoutState({
      characterId: this.selectedCharacter,
      outfitId: this.selectedOutfit,
    });
    saveSkinSaveState({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    this.onSkinChangedCallback?.({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });

    this.swapPlayerLoadout(this.selectedCharacter, this.selectedOutfit);
    this.pushHud(true);
    return true;
  }

  public selectOrUnlockSkin(skinId: SkinId): boolean {
    if (this.authLocked) return false;
    soundEngine.unlock();
    const skin = CHARACTER_SKINS.find((s) => s.id === skinId);
    if (!skin) return false;

    const alreadyUnlocked = this.unlockedSkins.includes(skinId);
    if (alreadyUnlocked) {
      soundEngine.playEquip();
    } else {
      if (this.bankedCoins < skin.cost) return false;
      this.bankedCoins -= skin.cost;
      this.unlockedSkins = [...this.unlockedSkins, skinId];
      soundEngine.playUnlock();
      this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 'gold', 16);
    }

    if (isCharacterId(skinId)) {
      this.selectedCharacter = skinId;
    } else if (isOutfitId(skinId)) {
      this.selectedOutfit = skinId;
    }
    this.selectedSkin = this.selectedCharacter;

    saveLoadoutState({
      characterId: this.selectedCharacter,
      outfitId: this.selectedOutfit,
    });
    saveSkinSaveState({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });
    this.onSkinChangedCallback?.({
      bankedCoins: this.bankedCoins,
      unlockedSkins: this.unlockedSkins,
      selectedSkin: this.selectedSkin,
    });

    this.swapPlayerLoadout(this.selectedCharacter, this.selectedOutfit);
    this.pushHud(true);
    return true;
  }

  private swapPlayerLoadout(characterId: CharacterId, outfitId: OutfitId): void {
    const pos = this.player.root.position.clone();
    const rot = this.player.root.rotation.clone();
    this.scene.remove(this.player.root);
    disposeObject3D(this.player.root);

    this.player = createPlayerRig(this.textures, characterId, outfitId);
    this.player.root.position.copy(pos);
    this.player.root.rotation.copy(rot);
    this.scene.add(this.player.root);
    if (this.skinPreviewOpen) {
      this.previewPop = 1;
      this.spawnBurst(0, 1.05, 0, 'green', 12);
    }
  }

  public startGame(): void {
    if (this.authLocked) return;
    this.endRace();
    soundEngine.unlock();
    this.skinPreviewOpen = false;
    this.previewPop = 0;
    if (this.previewPad) this.previewPad.visible = false;
    if (this.previewRing) this.previewRing.visible = false;
    this.player.root.scale.setScalar(1);
    this.resetRunState();
    this.lecturerCloseTimer = 3.5;
    this.lecturer.root.visible = true;
    this.lecturer.root.position.set(0, 0, 3.0);
    this.paused = false;
    this.phase = 'playing';
    this.initPbGhostForRun();
    soundEngine.startMusic('play', true);
    this.triggerBanner('RUN! DODGE THE LECTURER!');
    this.pushHud(true);
  }

  public prepareRaceGrid(opponents: { id: string; name: string; skin: SkinId }[]): void {
    this.raceGridPreview = true;
    this.skinPreviewOpen = false;
    this.previewPop = 0;
    if (this.previewPad) this.previewPad.visible = false;
    if (this.previewRing) this.previewRing.visible = false;
    this.player.root.scale.setScalar(1);
    if (this.lecturer) this.lecturer.root.visible = true;
    this.syncRemoteRunnerList(opponents);
    let idx = 0;
    const offsets = [-1.95, 1.95, -3.1];
    for (const remote of this.remoteRunners.values()) {
      const slotX = offsets[idx % offsets.length];
      idx++;
      remote.targetX = slotX;
      remote.currentX = slotX;
      remote.targetY = 0;
      remote.currentY = 0;
      remote.targetZ = -0.35;
      remote.currentZ = -0.35;
      remote.alive = true;
      remote.hearts = 3;
      remote.distance = 0;
      remote.rig.root.visible = true;
      remote.rig.root.position.set(slotX, 0, -0.35);
    }
    this.lecturer.root.visible = true;
    this.lecturer.root.position.set(0, 0, 3.2);
  }

  public startRace(
    seed: number,
    opponents: { id: string; name: string; skin: SkinId }[],
    callbacks: {
      onState: (state: RunnerTelemetryPayload) => void;
      onEliminated: (score: number, coins: number, distance: number) => void;
      onFinish?: (distance: number, score: number, coins: number) => void;
    },
    targetDistance: number | null = null,
  ): void {
    if (this.authLocked) return;
    soundEngine.unlock();
    this.skinPreviewOpen = false;
    this.previewPop = 0;
    if (this.previewPad) this.previewPad.visible = false;
    if (this.previewRing) this.previewRing.visible = false;
    this.player.root.scale.setScalar(1);
    if (this.lecturer) this.lecturer.root.visible = true;
    this.raceGridPreview = false;
    this.raceActive = true;
    this.trackRng = createSeededRng(seed);
    this.raceDistance = 0;
    this.raceTargetDistance = targetDistance;
    this.raceFinishTriggered = false;
    this.racePowerUpSeq = 0;
    this.raceHitSeq = 0;
    this.raceLastEmitTime = 0;
    this.raceOnState = callbacks.onState;
    this.raceOnEliminated = callbacks.onEliminated;
    this.raceOnFinish = callbacks.onFinish;

    this.resetRunState();
    // Preserve sprint target across resetRunState
    this.raceTargetDistance = targetDistance;
    this.syncRemoteRunnerList(opponents);
    let idx = 0;
    const offsets = [-1.75, 1.75, -2.85];
    for (const remote of this.remoteRunners.values()) {
      const slotX = offsets[idx % offsets.length];
      idx++;
      remote.targetX = slotX;
      remote.currentX = slotX;
      remote.targetY = 0;
      remote.currentY = 0;
      remote.targetZ = 0;
      remote.currentZ = 0;
      remote.alive = true;
      remote.hearts = 3;
      remote.distance = 0;
      remote.lastPowerUpSeq = 0;
      remote.lastHitSeq = 0;
      remote.rig.root.visible = true;
      remote.rig.root.position.set(slotX, 0, 0);
    }

    this.lecturerCloseTimer = 4.2;
    this.lecturer.root.visible = true;
    this.lecturer.root.position.set(0, 0, 3.1);
    this.paused = false;
    this.phase = 'playing';
    soundEngine.startMusic('play', true);
    this.triggerBanner('RACE STARTED! OUTRUN EVERYONE!');
    this.pushHud(true);
  }

  public getCurrentSpeed(): number {
    return this.currentSpeed;
  }

  public updateRemoteRunner(update: RemoteRunnerUpdate): void {
    const remote = this.remoteRunners.get(update.id);
    if (!remote) return;
    remote.targetX = update.x;
    remote.targetY = update.y;
    remote.sliding = update.sliding;
    remote.distance = update.distance;
    remote.hearts = update.hearts;
    remote.alive = update.alive;
    remote.powerUp = update.powerUp;

    // Trigger remote activation shockwave burst when a rival uses a power-up!
    if (update.powerUpSeq > remote.lastPowerUpSeq) {
      remote.lastPowerUpSeq = update.powerUpSeq;
      if (update.powerUp) {
        this.spawnShockwaveAt(update.powerUp, remote.currentX, remote.currentY, remote.currentZ, 0.72);
      }
    }
    if (update.hitSeq > remote.lastHitSeq) {
      remote.lastHitSeq = update.hitSeq;
      this.spawnBurst(remote.currentX, remote.currentY + 0.9, remote.currentZ, 'red', 9);
      this.lecturerCloseTimer = Math.max(this.lecturerCloseTimer, 2.0);
    }
  }

  public removeRemoteRunner(id: string): void {
    const remote = this.remoteRunners.get(id);
    if (!remote) return;
    this.scene.remove(remote.rig.root);
    disposeObject3D(remote.rig.root);
    remote.labelTex.dispose();
    (remote.labelSprite.material as THREE.SpriteMaterial).dispose();
    this.remoteRunners.delete(id);
  }

  public endRace(): void {
    this.raceActive = false;
    this.raceGridPreview = false;
    this.spectateTargetId = null;
    this.trackRng = Math.random;
    this.raceOnState = undefined;
    this.raceOnEliminated = undefined;
    this.clearRemoteRunners();
  }

  public cycleSpectator(): void {
    if (!this.raceActive || this.phase !== 'gameover') return;
    const alive = Array.from(this.remoteRunners.values()).filter((r) => r.alive);
    if (alive.length === 0) {
      this.spectateTargetId = null;
      this.pushHud(true);
      return;
    }
    const idx = alive.findIndex((r) => r.id === this.spectateTargetId);
    this.spectateTargetId = alive[(idx + 1) % alive.length].id;
    this.pushHud(true);
  }

  private clearRemoteRunners(): void {
    for (const remote of this.remoteRunners.values()) {
      this.scene.remove(remote.rig.root);
      disposeObject3D(remote.rig.root);
      remote.labelTex.dispose();
      (remote.labelSprite.material as THREE.SpriteMaterial).dispose();
    }
    this.remoteRunners.clear();
  }

  private syncRemoteRunnerList(opponents: { id: string; name: string; skin: SkinId }[]): void {
    const wanted = new Set(opponents.map((o) => o.id));
    for (const existingId of Array.from(this.remoteRunners.keys())) {
      if (!wanted.has(existingId)) {
        this.removeRemoteRunner(existingId);
      }
    }
    const accentColors = ['#38bdf8', '#fbbf24', '#fb7185', '#a78bfa'];
    opponents.forEach((opp, idx) => {
      const existing = this.remoteRunners.get(opp.id);
      if (existing) {
        if (existing.name !== opp.name || existing.skin !== opp.skin) {
          this.removeRemoteRunner(opp.id);
        } else {
          return;
        }
      }
      const rig = createPlayerRig(this.textures, opp.skin);
      const { sprite, texture } = createRunnerNameTag(
        opp.name,
        accentColors[idx % accentColors.length],
      );
      rig.root.add(sprite);

      const baseOpacityMaterials: RemoteRunnerEntity['baseOpacityMaterials'] = [];
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            baseOpacityMaterials.push({
              mat: m,
              baseOpacity: m.opacity,
              baseTransparent: m.transparent,
            });
          }
        }
      });

      this.scene.add(rig.root);
      this.remoteRunners.set(opp.id, {
        id: opp.id,
        name: opp.name,
        skin: opp.skin,
        rig,
        labelSprite: sprite,
        labelTex: texture,
        targetX: 0,
        targetY: 0,
        targetZ: 0,
        currentX: 0,
        currentY: 0,
        currentZ: 0,
        sliding: false,
        distance: 0,
        hearts: 3,
        alive: true,
        powerUp: null,
        lastPowerUpSeq: 0,
        lastHitSeq: 0,
        runCycle: Math.random() * Math.PI * 2,
        baseOpacityMaterials,
        lastGhostFactor: -1,
      });
    });
  }

  public setPaused(paused: boolean): void {
    if (this.raceActive) {
      this.paused = false;
      return;
    }
    if (this.phase !== 'playing') {
      this.paused = false;
      return;
    }
    this.paused = paused;
    soundEngine.setMusicPaused(paused);
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.raceActive || this.phase !== 'playing') return;
    this.setPaused(!this.paused);
  }

  public goHome(): void {
    this.paused = false;
    this.endRace();
    soundEngine.setMusicPaused(false);
    soundEngine.startMusic('menu');
    this.resetRunState();
    this.phase = 'start';
    this.pushHud(true);
  }

  private resetRunState(): void {
    // Clear & dispose dynamic obstacles & collectibles to prevent GPU memory leaks
    for (const obs of this.obstacles) {
      this.scene.remove(obs.mesh);
      disposeObject3D(obs.mesh);
    }
    this.obstacles = [];
    for (const col of this.collectibles) {
      this.scene.remove(col.mesh);
      disposeObject3D(col.mesh);
    }
    this.collectibles = [];
    for (const pad of this.jumpPads) {
      this.scene.remove(pad.mesh);
      disposeObject3D(pad.mesh);
    }
    this.jumpPads = [];
    for (const arch of this.feverArches) {
      this.scene.remove(arch.mesh);
      disposeObject3D(arch.mesh);
    }
    this.feverArches = [];
    this.wavesSinceFever = 0;
    this.wavesSinceJumpPad = 0;
    this.clearPbGhost();
    this.ghostSamplesRecording = [];
    this.ghostRecordTimer = 0;
    for (const p of this.particles) {
      p.mesh.visible = false;
      this.particlePool.push(p.mesh);
    }
    this.particles = [];
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
      sw.mat.dispose();
    }
    this.shockwaves = [];
    this.prevBurstPlayerX = 0;
    this.prevBurstPlayerY = 0;
    for (const g of this.campusGates) {
      this.scene.remove(g.mesh);
      disposeObject3D(g.mesh);
      g.tex.dispose();
    }
    this.campusGates = [];

    for (const proj of this.projectiles) {
      this.scene.remove(proj.mesh);
      disposeObject3D(proj.mesh);
      this.scene.remove(proj.warnMesh);
      proj.warnMesh.geometry.dispose();
      (proj.warnMesh.material as THREE.Material).dispose();
    }
    this.projectiles = [];

    // Reset chunk positions & hide all hall/hostel signs and landmarks until entering an area
    for (let i = 0; i < this.chunks.length; i++) {
      const z = CHUNK_LEN - i * CHUNK_LEN;
      this.chunks[i].z = z;
      this.chunks[i].group.position.z = z;
      this.chunks[i].leftSign.visible = false;
      this.chunks[i].rightSign.visible = false;
      if (this.chunks[i].landmark) {
        this.chunks[i].group.remove(this.chunks[i].landmark!);
        disposeObject3D(this.chunks[i].landmark!);
        this.chunks[i].landmark = null;
      }
      this.chunks[i].appliedZoneIndex = null;
    }

    this.score = 0;
    this.distanceScoreAcc = 0;
    this.coins = 0;
    this.hearts = 3;
    this.elapsedSeconds = 0;
    this.speedLevel = 1;
    this.currentSpeed = START_SPEED;
    this.currentCampus = null;
    this.currentZoneIndex = null;

    this.targetLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.invulnTimer = 0;
    this.lecturerCloseTimer = 0;
    this.lecturerAttackTimer = 3.2;
    this.bossFaceOff = false;
    this.bossFaceOffTimer = 0;
    this.bossFaceOffDuration = 15;
    this.bossRound = 0;
    this.bossHp = 3;
    this.bossMaxHp = 3;
    this.bossKoTimer = 0;
    this.bossKnockbackZ = 0;
    this.bossBeatTimer = 0;
    this.bossBeatHigh = false;
    this.bossAttackCycle = 0;
    this.bossHitsTakenThisFight = 0;
    this.runBossesDefeated = 0;
    this.runFlawlessBossKos = 0;
    this.nextBossAt = 120;
    this.bossDodgedCount = 0;
    this.bossLane = 1;
    this.bossLaneTimer = 1.4;
    this.cameraFlipBlend = 0;
    this.counterOrbTimer = 2.6;
    for (const c of this.counterPickups) {
      this.scene.remove(c.mesh);
      disposeObject3D(c.mesh);
    }
    this.counterPickups = [];
    for (const s of this.counterShots) {
      this.scene.remove(s.mesh);
      disposeObject3D(s.mesh);
    }
    this.counterShots = [];
    if (this.finishArch) {
      this.scene.remove(this.finishArch);
      disposeObject3D(this.finishArch);
      this.finishArch = null;
    }
    this.raceFinishTriggered = false;
    this.jumpBufferTimer = 0;
    this.doubleScoreBoostTimer = 0;
    this.pendingFlash = null;
    this.shakeTimer = 0;
    this.nextSpawnZ = -44;
    this.wavesSinceWater = 0;
    this.wavesSincePowerUp = 0;
    this.timeSincePowerUp = 2.0;
    this.wavesSinceGift = 0;
    this.timeSinceGift = 4.0;
    this.heldPowerUps = [];
    this.activeSpeed = null;
    this.activeMagnet = null;
    this.activeFreeze = null;
    this.activeShield = null;
    this.activeHoverboard = null;
    this.activeEvent = null;
    this.nextEventAt = 34;
    this.eventToggle = 0;
    this.nightEventBlend = 0;
    this.closeCalls = 0;
    this.spectateTargetId = null;
    this.speedTrailTimer = 0;
    this.speedAuraRing.visible = false;
    this.magnetAuraRing.visible = false;
    this.freezeAuraRing.visible = false;
    this.shieldAuraBubble.visible = false;
    this.hoverboardMesh.visible = false;
    this.powerUpsUsed = 0;
    this.runTrotrosDodged = 0;
    this.runObstaclesDodged = 0;
    this.runGiftsOpened = 0;
    this.coinCombo = 0;
    this.coinComboTimer = 0;
    this.maxCombo = 0;
    this.hitStopTimer = 0;
    this.dayCycleTime = 0;
    this.weatherTime = 0;
    this.weatherKind = 'clear';
    this.rainIntensity = 0;
    this.harmattanIntensity = 0;
    this.lightningTimer = 5.5;
    this.lightningFlash = 0;
    this.applyWeatherVisibility();
    this.updateDayNightCycle(0);
    this.lastTapTime = 0;
    this.eventBanner = null;
    this.bannerTimer = 0;
    this.pendingToast = null;

    this.player.root.visible = true;
    this.player.root.position.set(0, 0, 0);
    this.player.root.rotation.set(0, 0, 0);
    this.lecturer.root.visible = true;
    this.lecturer.root.position.set(0, 0, 3.8);
    this.camera.position.set(0, 4.35, 7.6);
    this.camera.lookAt(0, 1.55, -10);
  }

  // ---------- CONTROLS ----------

  public moveLane(delta: -1 | 1): void {
    if (this.phase !== 'playing' || this.paused) return;
    // Camera faces +Z during Lecturer Boss Face-Off, so flip X delta to keep left/right screen-accurate
    const effectiveDelta = this.bossFaceOff ? -delta : delta;
    const next = Math.max(0, Math.min(2, this.targetLane + effectiveDelta));
    if (next !== this.targetLane) {
      this.targetLane = next;
      soundEngine.playLaneSwitch();
    }
  }

  public jump(): void {
    if (this.phase !== 'playing' || this.paused) return;
    if (this.isGrounded) {
      this.playerVy = JUMP_VELOCITY;
      this.isGrounded = false;
      this.slideTimer = 0;
      this.jumpBufferTimer = 0;
      soundEngine.playJump();
    } else {
      // Buffer jump slightly before landing so rapid taps feel super crisp
      this.jumpBufferTimer = 0.16;
    }
  }

  public slide(): void {
    if (this.phase !== 'playing' || this.paused) return;
    if (!this.isGrounded) {
      // Fast-fall straight into slide!
      this.playerVy = Math.min(this.playerVy, -26);
    }
    if (this.slideTimer <= 0.1) {
      soundEngine.playSlide();
    }
    this.slideTimer = SLIDE_DURATION;
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (this.authLocked) return;
    if (this.phase === 'playing' && (e.code === 'Escape' || e.code === 'KeyP')) {
      e.preventDefault();
      this.togglePause();
      return;
    }
    if (this.phase !== 'playing') {
      if ((e.code === 'Space' || e.code === 'Enter') && this.phase === 'start') {
        e.preventDefault();
        this.startGame();
      }
      return;
    }
    if (this.paused) return;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        this.moveLane(-1);
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        this.moveLane(1);
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        e.preventDefault();
        this.jump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        this.slide();
        break;
      case 'KeyE':
      case 'ShiftLeft':
      case 'ShiftRight':
        e.preventDefault();
        this.activateHeldPowerUp();
        break;
    }
  }

  public activateHeldPowerUpByKind(kind: PowerUpKind): boolean {
    const idx = this.heldPowerUps.indexOf(kind);
    if (idx < 0) return false;
    return this.activateHeldPowerUp(idx);
  }

  public activateHeldPowerUp(index?: number): boolean {
    if (this.authLocked || this.phase !== 'playing' || this.paused) return false;
    if (this.heldPowerUps.length === 0) return false;

    let pickIdx = index ?? -1;
    if (pickIdx < 0 || pickIdx >= this.heldPowerUps.length) {
      // Prefer activating a power-up type that isn't already running so players can combine Speed + Magnet + Freeze
      const inactiveIdx = this.heldPowerUps.findIndex((p) => {
        if (p === 'speed') return this.activeSpeed === null;
        if (p === 'magnet') return this.activeMagnet === null;
        if (p === 'shield') return this.activeShield === null;
        if (p === 'hoverboard') return this.activeHoverboard === null;
        return this.activeFreeze === null;
      });
      pickIdx = inactiveIdx >= 0 ? inactiveIdx : 0;
    }

    const [kind] = this.heldPowerUps.splice(pickIdx, 1);
    const baseDuration = getPowerUpDuration(kind);
    this.speedTrailTimer = 0;
    this.powerUpsUsed += 1;

    soundEngine.unlock();
    soundEngine.playPowerUpActivate(kind === 'shield' ? 'magnet' : kind === 'hoverboard' ? 'speed' : kind);

    if (kind === 'speed') {
      if (this.activeSpeed) {
        const nextRemaining = Math.min(baseDuration * 1.6, this.activeSpeed.remaining + baseDuration * 0.75);
        this.activeSpeed = {
          remaining: nextRemaining,
          duration: Math.max(this.activeSpeed.duration, nextRemaining),
          charges: SPEED_BOOST_MAX_CHARGES,
        };
        this.triggerToast('SPEED RECHARGED!', 'blue');
        this.triggerBanner('ENERGY FULL! 2-HIT SHIELD RESTORED!');
      } else {
        this.activeSpeed = {
          remaining: baseDuration,
          duration: baseDuration,
          charges: SPEED_BOOST_MAX_CHARGES,
        };
        this.triggerToast('SPEED BOOST!', 'blue');
        this.triggerBanner('TURBO BOOST! 2-HIT ENERGY SHIELD!');
      }
      this.shakeTimer = 0.22;
      this.lecturerCloseTimer = 0;
      this.racePowerUpSeq += 1;
      this.spawnPowerUpActivationEffect('speed');
    } else if (kind === 'magnet') {
      if (this.activeMagnet) {
        const nextRemaining = Math.min(baseDuration * 1.6, this.activeMagnet.remaining + baseDuration * 0.75);
        this.activeMagnet = {
          remaining: nextRemaining,
          duration: Math.max(this.activeMagnet.duration, nextRemaining),
        };
        this.triggerToast('MAGNET EXTENDED!', 'gold');
        this.triggerBanner('COIN MAGNET EXTENDED!');
      } else {
        this.activeMagnet = {
          remaining: baseDuration,
          duration: baseDuration,
        };
        this.triggerToast('COIN MAGNET!', 'gold');
        this.triggerBanner('COIN MAGNET ACTIVE!');
      }
      this.racePowerUpSeq += 1;
      this.spawnPowerUpActivationEffect('magnet');
    } else if (kind === 'shield') {
      if (this.activeShield) {
        const nextRemaining = Math.min(baseDuration * 1.5, this.activeShield.remaining + baseDuration * 0.7);
        this.activeShield = {
          remaining: nextRemaining,
          duration: Math.max(this.activeShield.duration, nextRemaining),
        };
        this.triggerToast('SHIELD EXTENDED!', 'green');
      } else {
        this.activeShield = {
          remaining: baseDuration,
          duration: baseDuration,
        };
        this.triggerToast('SHIELD BUBBLE!', 'green');
        this.triggerBanner('SHIELD ACTIVE! BLOCKS 1 FULL HIT!');
      }
      this.racePowerUpSeq += 1;
      this.spawnPowerUpActivationEffect('shield');
    } else if (kind === 'hoverboard') {
      if (this.activeHoverboard) {
        const nextRemaining = Math.min(baseDuration * 1.5, this.activeHoverboard.remaining + baseDuration * 0.7);
        this.activeHoverboard = {
          remaining: nextRemaining,
          duration: Math.max(this.activeHoverboard.duration, nextRemaining),
        };
        this.triggerToast('HOVERBOARD EXTENDED!', 'gold');
      } else {
        this.activeHoverboard = {
          remaining: baseDuration,
          duration: baseDuration,
        };
        this.triggerToast('HOVERBOARD!', 'gold');
        this.triggerBanner('GLIDE OVER POTHOLES · CRASH GUARD!');
      }
      this.shakeTimer = 0.16;
      this.racePowerUpSeq += 1;
      this.spawnPowerUpActivationEffect('hoverboard');
    } else {
      if (this.activeFreeze) {
        const nextRemaining = Math.min(baseDuration * 1.6, this.activeFreeze.remaining + baseDuration * 0.75);
        this.activeFreeze = {
          remaining: nextRemaining,
          duration: Math.max(this.activeFreeze.duration, nextRemaining),
        };
        this.triggerToast('FREEZE EXTENDED!', 'blue');
        this.triggerBanner('TIME FREEZE EXTENDED!');
      } else {
        this.activeFreeze = {
          remaining: baseDuration,
          duration: baseDuration,
        };
        this.triggerToast('TIME FREEZE!', 'blue');
        this.triggerBanner('TIME FREEZE! WORLD SLOWED!');
      }
      this.racePowerUpSeq += 1;
      this.spawnPowerUpActivationEffect('freeze');
    }

    this.pushHud(true);
    return true;
  }

  private registerTap(x: number, y: number): void {
    if (this.authLocked || this.phase !== 'playing' || this.paused) return;
    const now = performance.now();
    const dx = x - this.lastTapX;
    const dy = y - this.lastTapY;
    const withinDist = dx * dx + dy * dy < 95 * 95;
    if (now - this.lastTapTime <= DOUBLE_TAP_MS && withinDist) {
      this.lastTapTime = 0;
      this.activateHeldPowerUp();
    } else {
      this.lastTapTime = now;
      this.lastTapX = x;
      this.lastTapY = y;
    }
  }

  private onTouchStart(e: TouchEvent): void {
    if (e.touches.length === 0) return;
    this.swipeStartX = e.touches[0].clientX;
    this.swipeStartY = e.touches[0].clientY;
    this.swipeActive = true;
    this.swipeMoved = false;
  }

  private onTouchMove(e: TouchEvent): void {
    if (!this.swipeActive || e.touches.length === 0) return;
    if (this.phase === 'playing') {
      e.preventDefault();
    }
    const dx = e.touches[0].clientX - this.swipeStartX;
    const dy = e.touches[0].clientY - this.swipeStartY;
    if (Math.abs(dx) > TAP_MAX_MOVE || Math.abs(dy) > TAP_MAX_MOVE) {
      this.swipeMoved = true;
    }
    this.evaluateSwipe(dx, dy);
  }

  private onTouchEnd(): void {
    if (this.swipeActive && !this.swipeMoved) {
      this.registerTap(this.swipeStartX, this.swipeStartY);
    }
    this.swipeActive = false;
  }

  private onPointerDown(e: PointerEvent): void {
    if (e.pointerType === 'touch') return;
    this.swipeStartX = e.clientX;
    this.swipeStartY = e.clientY;
    this.swipeActive = true;
    this.swipeMoved = false;
  }

  private onPointerMove(e: PointerEvent): void {
    if (e.pointerType === 'touch' || !this.swipeActive) return;
    const dx = e.clientX - this.swipeStartX;
    const dy = e.clientY - this.swipeStartY;
    if (Math.abs(dx) > TAP_MAX_MOVE || Math.abs(dy) > TAP_MAX_MOVE) {
      this.swipeMoved = true;
    }
    this.evaluateSwipe(dx, dy);
  }

  private onPointerUp(): void {
    if (this.swipeActive && !this.swipeMoved) {
      this.registerTap(this.swipeStartX, this.swipeStartY);
    }
    this.swipeActive = false;
  }

  private evaluateSwipe(dx: number, dy: number): void {
    const threshold = 26;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
    this.swipeActive = false;
    this.swipeMoved = true;
    this.lastTapTime = 0;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.moveLane(dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) this.jump();
      else this.slide();
    }
  }

  // ---------- SPAWNING ----------

  private spawnWave(z: number): void {
    const rng = this.trackRng;
    const lanes = [0, 1, 2];
    // Shuffle lanes deterministically when racing
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    this.wavesSinceFever++;
    this.wavesSinceJumpPad++;

    // Periodic Bonus Coin Fever Alley: golden banner + dense multi-lane coin rows!
    if (this.elapsedSeconds >= 16 && this.wavesSinceFever >= 7 && rng() < 0.34) {
      this.wavesSinceFever = 0;
      const archMesh = createCoinFeverArch();
      archMesh.position.set(0, 0, z + 3);
      this.scene.add(archMesh);
      this.feverArches.push({ z: z + 3, mesh: archMesh, announced: false });
      for (let lane = 0; lane < 3; lane++) {
        this.spawnCoinLine(lane, z, 5, 2.15);
      }
      this.maybeSpawnSpecialCollectible(lanes[0], z - 12);
      return;
    }

    const patternRoll = rng();
    const types: ObstacleKind[] =
      this.elapsedSeconds >= 8
        ? ['trotro', 'okada', 'wooden_barrier', 'pothole', 'low_barrier']
        : ['trotro', 'wooden_barrier', 'pothole', 'low_barrier'];

    // Keep the opening warmup seconds friendly so players never lose on the spot
    if (this.elapsedSeconds < 9 || patternRoll < 0.26) {
      // Single obstacle in 1 lane + coin line in another lane
      const obsLane = lanes[0];
      const kind =
        this.elapsedSeconds < 6
          ? (['wooden_barrier', 'pothole', 'low_barrier'] as ObstacleKind[])[Math.floor(rng() * 3)]
          : types[Math.floor(rng() * types.length)];
      this.createObstacle(kind, obsLane, z);

      // Place a Boost Jump Pad in the open lane occasionally for big coin arcs!
      if (this.elapsedSeconds >= 10 && this.wavesSinceJumpPad >= 5 && rng() < 0.42) {
        this.wavesSinceJumpPad = 0;
        const padMesh = createJumpPadMesh();
        padMesh.position.set(LANE_X[lanes[1]], 0, z + 4.5);
        this.scene.add(padMesh);
        this.jumpPads.push({ lane: lanes[1], z: z + 4.5, mesh: padMesh, used: false });
        this.spawnCoinArc(lanes[1], z - 1.5);
      } else {
        this.spawnCoinLine(lanes[1], z + 2, 4, 2.2);
      }

      // Maybe Past Questions, Pure Water, Gift Box, or rare Power-Up in lane 2
      this.maybeSpawnSpecialCollectible(lanes[2], z);
    } else if (patternRoll < 0.68) {
      // Two obstacles leaving 1 guaranteed safe / contrasting lane
      const kind1 = types[Math.floor(rng() * types.length)];
      let kind2 = types[Math.floor(rng() * types.length)];
      const big1 = kind1 === 'trotro' || kind1 === 'okada';
      const big2 = kind2 === 'trotro' || kind2 === 'okada';
      // Never crowd consecutive waves with double big vehicles
      if (big1 && big2 && this.lastTrotroCount > 0) {
        kind2 = 'wooden_barrier';
      }
      this.lastTrotroCount = big1 || kind2 === 'trotro' || kind2 === 'okada' ? 1 : 0;

      this.createObstacle(kind1, lanes[0], z);
      this.createObstacle(kind2, lanes[1], z);

      // Rewarding collectibles in the clear lane (lanes[2]) or arched over jumpable obstacles!
      if (kind1 === 'wooden_barrier' || kind1 === 'pothole') {
        this.spawnCoinArc(lanes[0], z);
      } else if (kind1 === 'low_barrier') {
        this.spawnLowCoinLine(lanes[0], z);
      }
      if (this.elapsedSeconds >= 12 && this.wavesSinceJumpPad >= 5 && rng() < 0.35) {
        this.wavesSinceJumpPad = 0;
        const padMesh = createJumpPadMesh();
        padMesh.position.set(LANE_X[lanes[2]], 0, z + 4.0);
        this.scene.add(padMesh);
        this.jumpPads.push({ lane: lanes[2], z: z + 4.0, mesh: padMesh, used: false });
        this.spawnCoinArc(lanes[2], z - 2.0);
      } else {
        this.spawnCoinLine(lanes[2], z + 2, 3, 2.3);
      }
      this.maybeSpawnSpecialCollectible(lanes[2], z - 5);
    } else {
      // Three-lane hurdle challenge (no Trotro/Okada here so player can jump/slide any lane!)
      const hurdleKinds: ObstacleKind[] = ['wooden_barrier', 'pothole', 'low_barrier'];
      for (let i = 0; i < 3; i++) {
        const hk = hurdleKinds[Math.floor(rng() * hurdleKinds.length)];
        this.createObstacle(hk, i, z);
        if (hk === 'low_barrier') {
          this.spawnLowCoinLine(i, z);
        } else if (i === lanes[0]) {
          this.spawnCoinArc(i, z);
        }
      }
      this.maybeSpawnSpecialCollectible(lanes[1], z - 4.5);
    }
  }

  private createObstacle(kind: ObstacleKind, lane: number, z: number): void {
    let mesh: THREE.Group;
    let moving = false;
    let extraSpeed = 0;
    switch (kind) {
      case 'trotro': {
        mesh = createTrotroObstacle(this.textures);
        const alreadyMovingNearby = this.obstacles.some((o) => o.moving && o.z < -45);
        if (this.elapsedSeconds >= 10 && !alreadyMovingNearby && this.trackRng() < 0.55) {
          moving = true;
          extraSpeed = MOVING_TROTRO_EXTRA_SPEED;
          const headlightMat = mesh.userData.headlightMat as THREE.MeshStandardMaterial | undefined;
          if (headlightMat) headlightMat.emissiveIntensity = 2.4;
        }
        break;
      }
      case 'okada': {
        mesh = createOkadaObstacle(this.textures);
        moving = true;
        extraSpeed = OKADA_EXTRA_SPEED;
        break;
      }
      case 'wooden_barrier':
        mesh = createWoodenBarrierObstacle(this.textures);
        break;
      case 'pothole':
        mesh = createPotholeObstacle();
        break;
      case 'low_barrier':
        mesh = createLowBarrierObstacle(this.textures);
        break;
    }
    mesh.position.set(LANE_X[lane], 0, z);
    this.scene.add(mesh);
    this.obstacles.push({ kind, lane, z, mesh, hit: false, moving, extraSpeed, honked: false });
  }

  private spawnCoinLine(lane: number, startZ: number, count: number, spacing: number): void {
    for (let i = 0; i < count; i++) {
      this.addCollectible('coin', lane, 0.95, startZ - i * spacing);
    }
  }

  private spawnLowCoinLine(lane: number, centerZ: number): void {
    for (let i = -1; i <= 1; i++) {
      this.addCollectible('coin', lane, 0.52, centerZ + i * 1.8);
    }
  }

  private spawnCoinArc(lane: number, centerZ: number): void {
    const offsets = [
      [-2.2, 0.95],
      [-1.1, 1.42],
      [0, 1.68],
      [1.1, 1.42],
      [2.2, 0.95],
    ];
    for (const [dz, y] of offsets) {
      this.addCollectible('coin', lane, y, centerZ + dz);
    }
  }

  private maybeSpawnSpecialCollectible(lane: number, z: number): void {
    this.wavesSinceWater++;
    this.wavesSincePowerUp++;
    this.wavesSinceGift++;

    const giftLuck = getLoadoutGiftChance(this.selectedCharacter, this.selectedOutfit);
    const needHeart = this.hearts < 3;
    const waterChance = needHeart ? 0.22 : 0.07;

    const rng = this.trackRng;
    // 1. Rare Mystery Gift Box surprise (with bonus chance for Legendary characters/outfits)
    const giftDue = this.wavesSinceGift >= GIFT_MIN_WAVES && this.timeSinceGift >= GIFT_MIN_SECONDS;
    if (giftDue && rng() < 0.28 + giftLuck) {
      this.addCollectible('gift_box', lane, 1.15, z);
      this.wavesSinceGift = 0;
      this.timeSinceGift = 0;
      return;
    }

    // 2. Spaced-out power-ups (Speed, Magnet, Freeze, Shield, Hoverboard)
    const powerUpDue =
      this.wavesSincePowerUp >= POWERUP_MIN_WAVES && this.timeSincePowerUp >= POWERUP_MIN_SECONDS;
    if (powerUpDue && rng() < 0.30) {
      const r = rng();
      let kind: CollectibleKind;
      if (r < 0.22) kind = 'energy_drink';
      else if (r < 0.44) kind = 'coin_magnet';
      else if (r < 0.62) kind = 'time_freeze';
      else if (r < 0.82) kind = 'shield';
      else kind = 'hoverboard';
      this.addCollectible(kind, lane, 1.15, z);
      this.wavesSincePowerUp = 0;
      this.timeSincePowerUp = 0;
    } else if (this.wavesSinceWater >= 6 && rng() < waterChance) {
      this.addCollectible('pure_water', lane, 1.05, z);
      this.wavesSinceWater = 0;
    } else if (rng() < (this.activeEvent?.kind === 'exam_rush' ? 0.44 : 0.22)) {
      this.addCollectible('past_questions', lane, 1.1, z);
    }
  }

  private addCollectible(kind: CollectibleKind, lane: number, y: number, z: number): void {
    let mesh: THREE.Group;
    if (kind === 'coin') mesh = createCoinCollectible();
    else if (kind === 'past_questions') mesh = createPastQuestionsCollectible(this.textures);
    else if (kind === 'pure_water') mesh = createPureWaterCollectible(this.textures);
    else if (kind === 'energy_drink') mesh = createEnergyDrinkCollectible();
    else if (kind === 'coin_magnet') mesh = createCoinMagnetCollectible();
    else if (kind === 'time_freeze') mesh = createTimeFreezeCollectible();
    else if (kind === 'shield') mesh = createShieldCollectible();
    else if (kind === 'hoverboard') mesh = createHoverboardCollectible();
    else mesh = createGiftBoxCollectible();

    mesh.position.set(LANE_X[lane], y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      kind,
      lane,
      y,
      z,
      mesh,
      collected: false,
      phaseOffset: Math.random() * Math.PI * 2,
    });
  }

  // ---------- PARTICLES & FEEDBACK ----------

  private spawnBurst(x: number, y: number, z: number, color: 'gold' | 'green' | 'blue' | 'red', count = 10): void {
    const mat =
      color === 'gold'
        ? this.goldPartMat
        : color === 'green'
          ? this.greenPartMat
          : color === 'blue'
            ? this.bluePartMat
            : this.redPartMat;

    const maxParticles = this.isMobile ? 28 : 95;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= maxParticles) {
        const oldest = this.particles.shift();
        if (oldest) {
          oldest.mesh.visible = false;
          this.particlePool.push(oldest.mesh);
        }
      }
      let mesh = this.particlePool.pop();
      if (!mesh) {
        mesh = new THREE.Mesh(this.particleGeo, mat);
        this.scene.add(mesh);
      } else {
        mesh.material = mat;
        mesh.scale.setScalar(1);
        mesh.visible = true;
      }
      mesh.position.set(x, y, z);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 6.5,
        vy: 2.0 + Math.random() * 5.0,
        vz: (Math.random() - 0.5) * 6.5,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
      });
    }
  }

  private spawnPowerUpActivationEffect(kind: PowerUpKind): void {
    const primaryHex =
      kind === 'speed'
        ? 0x22d3ee
        : kind === 'magnet'
          ? 0xfbbf24
          : kind === 'shield'
            ? 0x34d399
            : kind === 'hoverboard'
              ? 0xfacc15
              : 0x38bdf8;
    const secondaryHex =
      kind === 'speed'
        ? 0xa3e635
        : kind === 'magnet'
          ? 0xfb7185
          : kind === 'shield'
            ? 0x6ee7b7
            : kind === 'hoverboard'
              ? 0x22d3ee
              : 0xe0f2fe;
    const primaryMat =
      kind === 'speed'
        ? this.cyanSparkMat
        : kind === 'magnet' || kind === 'hoverboard'
          ? this.goldSparkMat
          : kind === 'shield'
            ? this.greenPartMat
            : this.iceSparkMat;
    const accentMat =
      kind === 'speed' || kind === 'shield'
        ? this.limeSparkMat
        : kind === 'magnet'
          ? this.roseSparkMat
          : kind === 'hoverboard'
            ? this.cyanSparkMat
            : this.whiteSparkMat;

    // Anchor delta tracking to current runner position so bursts follow lane changes smoothly
    this.prevBurstPlayerX = this.playerX;
    this.prevBurstPlayerY = this.playerY;

    const addWave = (
      geo: THREE.BufferGeometry,
      color: number,
      opts: {
        rotX?: number;
        delay?: number;
        duration: number;
        startScale: number;
        endScale: number;
        startOpacity: number;
        yOffset: number;
        followPlayerY: boolean;
        riseSpeed?: number;
      },
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: opts.delay ? 0 : opts.startOpacity,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = opts.rotX ?? 0;
      mesh.position.set(
        this.playerX,
        (opts.followPlayerY ? this.playerY : this.playerY * 0.15) + opts.yOffset,
        0,
      );
      mesh.scale.setScalar(opts.startScale);
      mesh.visible = !opts.delay;
      this.scene.add(mesh);
      this.shockwaves.push({
        mesh,
        mat,
        age: 0,
        delay: opts.delay ?? 0,
        duration: opts.duration,
        startScale: opts.startScale,
        endScale: opts.endScale,
        startOpacity: opts.startOpacity,
        yOffset: opts.yOffset,
        followPlayerY: opts.followPlayerY,
        riseSpeed: opts.riseSpeed ?? 0,
        trackX: true,
      });
    };

    // Cap overlapping shockwaves cleanly
    while (this.shockwaves.length > 10) {
      const old = this.shockwaves.shift();
      if (old) {
        this.scene.remove(old.mesh);
        old.mat.dispose();
      }
    }

    // 1. Primary expanding ground radial shockwave
    addWave(this.shockwaveRingGeo, primaryHex, {
      rotX: -Math.PI / 2,
      duration: 0.62,
      startScale: 0.42,
      endScale: 5.4,
      startOpacity: 0.9,
      yOffset: 0.08,
      followPlayerY: false,
    });

    // 2. Slightly delayed secondary ground echo ripple
    addWave(this.shockwaveRingGeo, secondaryHex, {
      rotX: -Math.PI / 2,
      delay: 0.1,
      duration: 0.56,
      startScale: 0.36,
      endScale: 4.3,
      startOpacity: 0.72,
      yOffset: 0.11,
      followPlayerY: false,
    });

    // 3. Sleek 3D energy torus expanding & rising around the runner's torso
    addWave(this.shockwaveTorusGeo, primaryHex, {
      rotX: Math.PI / 2,
      duration: 0.54,
      startScale: 0.48,
      endScale: 3.35,
      startOpacity: 0.95,
      yOffset: 0.85,
      followPlayerY: true,
      riseSpeed: 1.45,
    });

    // 4. Translucent radial energy dome pulse
    addWave(this.shockwaveDomeGeo, primaryHex, {
      duration: 0.36,
      startScale: 0.45,
      endScale: 2.35,
      startOpacity: 0.28,
      yOffset: 0.95,
      followPlayerY: true,
    });

    // 5. Smooth radial 3D particle burst (equatorial ring + rising swirling crown sparks)
    const maxParticles = this.isMobile ? 32 : 112;
    const ringCount = this.isMobile ? 8 : 18;
    const crownCount = this.isMobile ? 5 : 14;
    const originY = this.playerY + 0.95;

    const pushSpark = (
      mat: THREE.MeshBasicMaterial,
      vx: number,
      vy: number,
      vz: number,
      life: number,
      peakScale: number,
      drag: number,
      gravity: number,
    ) => {
      if (this.particles.length >= maxParticles) {
        const oldest = this.particles.shift();
        if (oldest) {
          oldest.mesh.visible = false;
          this.particlePool.push(oldest.mesh);
        }
      }
      let mesh = this.particlePool.pop();
      if (!mesh) {
        mesh = new THREE.Mesh(this.particleGeo, mat);
        this.scene.add(mesh);
      } else {
        mesh.material = mat;
        mesh.visible = true;
      }
      mesh.position.set(this.playerX, originY, 0);
      mesh.scale.setScalar(0.35);
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );
      this.particles.push({
        mesh,
        vx,
        vy,
        vz,
        life,
        maxLife: life,
        drag,
        gravity,
        spinX: (Math.random() - 0.5) * 9,
        spinY: (Math.random() - 0.5) * 9,
        followPlayer: true,
        peakScale,
        smoothBurst: true,
      });
    };

    // Equatorial horizontal burst ring
    for (let i = 0; i < ringCount; i++) {
      const angle = (i / ringCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
      const speed = 7.4 + Math.random() * 2.8;
      const mat = i % 3 === 0 ? this.whiteSparkMat : i % 2 === 0 ? primaryMat : accentMat;
      pushSpark(
        mat,
        Math.cos(angle) * speed,
        0.5 + Math.random() * 1.9,
        Math.sin(angle) * speed,
        0.52 + Math.random() * 0.18,
        1.1 + Math.random() * 0.45,
        3.4,
        2.8,
      );
    }

    // Upper swirling crown burst
    for (let i = 0; i < crownCount; i++) {
      const angle = (i / crownCount) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 3.2 + Math.random() * 2.4;
      const mat = i % 2 === 0 ? accentMat : this.whiteSparkMat;
      pushSpark(
        mat,
        Math.cos(angle) * speed,
        3.8 + Math.random() * 3.4,
        Math.sin(angle) * speed,
        0.58 + Math.random() * 0.24,
        0.85 + Math.random() * 0.45,
        2.6,
        5.2,
      );
    }
  }

  private spawnShockwaveAt(
    kind: PowerUpKind,
    x: number,
    y: number,
    z: number,
    scaleMult = 1,
  ): void {
    const primaryHex =
      kind === 'speed'
        ? 0x22d3ee
        : kind === 'magnet'
          ? 0xfbbf24
          : kind === 'shield'
            ? 0x34d399
            : kind === 'hoverboard'
              ? 0xfacc15
              : 0x38bdf8;
    const mat = new THREE.MeshBasicMaterial({
      color: primaryHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.shockwaveRingGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y * 0.15 + 0.09, z);
    mesh.scale.setScalar(0.4 * scaleMult);
    this.scene.add(mesh);
    this.shockwaves.push({
      mesh,
      mat,
      age: 0,
      delay: 0,
      duration: 0.55,
      startScale: 0.4 * scaleMult,
      endScale: 4.1 * scaleMult,
      startOpacity: 0.78,
      yOffset: 0.09,
      followPlayerY: false,
      riseSpeed: 0,
      trackX: false,
    });
    const burstColor = kind === 'magnet' ? 'gold' : 'blue';
    this.spawnBurst(x, y + 0.9, z, burstColor, 10);
  }

  private triggerBanner(text: string): void {
    this.eventBanner = text;
    this.bannerTimer = 2.2;
  }

  private triggerToast(text: string, color: 'gold' | 'green' | 'blue' | 'red'): void {
    this.toastCounter++;
    this.pendingToast = { id: this.toastCounter, text, color };
    this.pushHud(true);
  }

  // ---------- UPDATE LOOP ----------

  private scheduleNextFrame(): void {
    if (this.disposed || this.contextLost) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed || this.contextLost) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick(): void {
    if (this.disposed || this.contextLost) return;
    const now = performance.now();
    const rawMs = now - this.lastTime;
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    this.lastTime = now;

    // Auto-quality safety net on budget Android phones: step pixel ratio down to 0.75 if FPS stays low
    if (this.isMobile && this.phase === 'playing' && !this.paused && this.mobilePixelRatioCap > 0.75) {
      if (rawMs > 5 && rawMs < 200) {
        this.perfFrameSum += rawMs;
        this.perfFrameCount++;
        if (this.perfFrameCount >= 50) {
          const avgMs = this.perfFrameSum / this.perfFrameCount;
          this.perfFrameSum = 0;
          this.perfFrameCount = 0;
          if (avgMs > 27.5) {
            this.mobilePixelRatioCap = 0.75;
            this.renderer.setPixelRatio(0.75);
          }
        }
      }
    }

    this.update(dt, now * 0.001);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private update(dt: number, timeSec: number): void {
    // Animate Ghana flags & cheering spectators regardless of phase
    this.animateCampusProps(timeSec);
    if (this.phase === 'start' && (this.rainIntensity > 0.002 || this.harmattanIntensity > 0.002)) {
      this.rainIntensity = THREE.MathUtils.damp(this.rainIntensity, 0, 3.0, dt);
      this.harmattanIntensity = THREE.MathUtils.damp(this.harmattanIntensity, 0, 3.0, dt);
      this.lightningFlash = 0;
      this.updateWeatherParticles(dt, 4, timeSec);
      this.updateDayNightCycle(this.dayCycleTime);
    }
    this.updateParticles(dt);

    if (this.phase === 'start') {
      if (this.raceGridPreview) {
        this.runCycle += dt * 4.5;
        this.animateRunner(this.player, this.runCycle, 0, false, false);
        this.animateRunner(this.lecturer, this.runCycle + 0.8, 0, false, true);
        this.lecturer.root.visible = true;
        this.previewPad.visible = false;
        this.previewRing.visible = false;
        this.player.root.scale.setScalar(1);
        for (const remote of this.remoteRunners.values()) {
          remote.runCycle += dt * 4.8;
          this.animateRunner(remote.rig, remote.runCycle, 0, false, false);
        }
        _camTarget.set(0, 3.6, 7.6);
        this.camera.position.lerp(_camTarget, 1 - Math.exp(-5 * dt));
        _lookTarget.set(0, 1.3, -4);
        this.camera.lookAt(_lookTarget);
        return;
      }

      if (this.skinPreviewOpen) {
        // Confident standing pose facing the camera on a glowing turntable stage
        this.animatePreviewStand(this.player, timeSec);
        this.lecturer.root.visible = false;
        this.previewPad.visible = true;
        this.previewRing.visible = true;

        const ringPulse = 1 + Math.sin(timeSec * 3.0) * 0.03;
        this.previewRing.scale.set(ringPulse, ringPulse, 1);

        if (this.previewPop > 0) {
          this.previewPop = Math.max(0, this.previewPop - dt * 3.2);
          const popScale = 1 + Math.sin(this.previewPop * Math.PI) * 0.075;
          this.player.root.scale.setScalar(popScale);
        } else {
          this.player.root.scale.setScalar(1);
        }

        this.player.root.rotation.y = THREE.MathUtils.damp(
          this.player.root.rotation.y,
          this.previewYaw,
          10,
          dt,
        );

        const isPortrait = this.camera.aspect < 0.85;
        if (isPortrait) {
          _camTarget.set(0, 1.28, -5.05);
          _lookTarget.set(0, 0.14, 0);
        } else {
          _camTarget.set(0, 1.32, -4.35);
          _lookTarget.set(0, 0.42, 0);
        }
        this.camera.position.lerp(_camTarget, 1 - Math.exp(-7 * dt));
        this.camera.lookAt(_lookTarget);
      } else {
        // Lively idle warm-up pose on campus road behind title logo
        this.runCycle += dt * 4.5;
        this.animateRunner(this.player, this.runCycle, 0, false, false);
        this.animateRunner(this.lecturer, this.runCycle + 0.8, 0, false, true);
        this.lecturer.root.visible = true;
        this.previewPad.visible = false;
        this.previewRing.visible = false;
        this.player.root.scale.setScalar(1);
        this.player.root.rotation.y = THREE.MathUtils.damp(this.player.root.rotation.y, 0, 8, dt);
        // Gentle cinematic idle camera sway behind player & lecturer
        const swayX = Math.sin(timeSec * 0.55) * 1.4;
        _camTarget.set(swayX, 3.8, 7.8);
        this.camera.position.lerp(_camTarget, 1 - Math.exp(-3 * dt));
        _lookTarget.set(0, 1.4, -8);
        this.camera.lookAt(_lookTarget);
      }
      return;
    }

    if (this.phase === 'gameover') {
      // Live Race Spectating when eliminated while rival runners are still racing!
      if (this.raceActive) {
        const aliveRivals = Array.from(this.remoteRunners.values()).filter((r) => r.alive);
        if (aliveRivals.length > 0) {
          let target = aliveRivals.find((r) => r.id === this.spectateTargetId);
          if (!target) {
            target = aliveRivals[0];
            this.spectateTargetId = target.id;
          }
          // Scroll campus smoothly to match the spectated rival's speed
          const specDelta = Math.max(0, target.distance - this.raceDistance);
          const specScroll = THREE.MathUtils.clamp(specDelta * 0.65, 0, 26 * dt + 1.2);
          this.raceDistance += specScroll;
          let minZ = Infinity;
          for (const chunk of this.chunks) {
            chunk.z += specScroll;
            if (chunk.z < minZ) minZ = chunk.z;
          }
          for (const chunk of this.chunks) {
            if (chunk.z > CHUNK_LEN * 1.45) {
              chunk.z = minZ - CHUNK_LEN;
              minZ = chunk.z;
            }
            chunk.group.position.z = chunk.z;
          }
          for (const remote of aliveRivals) {
            remote.rig.root.visible = true;
            remote.currentX = THREE.MathUtils.damp(remote.currentX, remote.targetX, 12, dt);
            remote.currentY = THREE.MathUtils.damp(remote.currentY, remote.targetY, 14, dt);
            const relZ = THREE.MathUtils.clamp(-(remote.distance - this.raceDistance), -38, 8);
            remote.currentZ = THREE.MathUtils.damp(remote.currentZ, relZ, 9, dt);
            remote.rig.root.position.set(remote.currentX, remote.currentY, remote.currentZ);
            remote.runCycle += dt * 13;
            this.animateRunner(remote.rig, remote.runCycle, remote.currentY, remote.sliding, false);
          }
          this.player.root.visible = false;
          this.lecturer.root.visible = false;
          _camTarget.set(target.currentX * 0.72, 4.15 + target.currentY * 0.35, target.currentZ + 7.2);
          this.camera.position.lerp(_camTarget, 1 - Math.exp(-6 * dt));
          _lookTarget.set(target.currentX * 0.55, 1.45 + target.currentY * 0.25, target.currentZ - 9);
          this.camera.lookAt(_lookTarget);
          this.pushHud(false);
          return;
        }
      }
      this.player.root.visible = true;
      // Lecturer catches up and looms angrily behind player
      this.lecturer.root.position.z = THREE.MathUtils.damp(this.lecturer.root.position.z, 1.15, 7, dt);
      this.lecturer.root.position.x = THREE.MathUtils.damp(this.lecturer.root.position.x, this.playerX, 7, dt);
      this.animateRunner(this.lecturer, timeSec * 10, 0, false, true);
      this.player.body.position.y = THREE.MathUtils.damp(this.player.body.position.y, 0.72, 6, dt);
      this.player.body.rotation.x = THREE.MathUtils.damp(this.player.body.rotation.x, -0.25, 6, dt);

      _camTarget.set(this.playerX + 1.9, 2.7, 5.4);
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-4 * dt));
      _lookTarget.set(this.playerX, 1.3, 0.3);
      this.camera.lookAt(_lookTarget);
      return;
    }

    // ---- PLAYING STATE ----
    if (this.paused) {
      return;
    }

    // Brief arcade hit-stop freeze for crisp collision/smash feel
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      if (this.shakeTimer > 0) {
        this.shakeTimer -= dt;
        const mag = this.shakeTimer * 0.9;
        _camTarget.set(
          this.playerX * 0.72 + (Math.random() - 0.5) * mag,
          4.35 + this.playerY * 0.45 + (Math.random() - 0.5) * mag,
          7.6,
        );
        this.camera.position.lerp(_camTarget, 0.6);
      }
      return;
    }

    this.elapsedSeconds += dt;
    this.timeSincePowerUp += dt;
    this.timeSinceGift += dt;
    this.dayCycleTime = (this.dayCycleTime + dt) % DAY_CYCLE_DURATION;
    const weatherSpeed = this.activeFreeze
      ? this.currentSpeed * TIME_FREEZE_FACTOR
      : this.currentSpeed;
    this.updateWeather(dt, weatherSpeed, timeSec);
    this.updateDayNightCycle(this.dayCycleTime);

    // Coin combo decay timer
    if (this.coinCombo > 0) {
      this.coinComboTimer -= dt;
      if (this.coinComboTimer <= 0) {
        this.coinCombo = 0;
        this.coinComboTimer = 0;
        this.pushHud(true);
      }
    }

    // Gentle slow start -> smooth ramp to base speed -> level-based acceleration
    if (this.elapsedSeconds <= WARMUP_SECONDS) {
      this.currentSpeed = START_SPEED;
    } else if (this.elapsedSeconds < WARMUP_SECONDS + RAMP_SECONDS) {
      const t = (this.elapsedSeconds - WARMUP_SECONDS) / RAMP_SECONDS;
      const eased = t * t * (3 - 2 * t);
      this.currentSpeed = THREE.MathUtils.lerp(START_SPEED, BASE_SPEED, eased);
    } else {
      this.currentSpeed = Math.min(MAX_SPEED, BASE_SPEED + (this.speedLevel - 1) * SPEED_STEP);
    }

    // Speed increases & enter new campus every 26 seconds!
    const newLevel = 1 + Math.floor(this.elapsedSeconds / LEVEL_INTERVAL_SECONDS);
    if (newLevel > this.speedLevel) {
      this.speedLevel = newLevel;
      soundEngine.playSpeedUp();

      const zoneIndex = (this.speedLevel - 2) % CAMPUS_ZONES.length;
      const zone = CAMPUS_ZONES[zoneIndex];
      const tex = createCampusGateTexture(zone.name, zone.bg, zone.accent);
      const gateMesh = createCampusGate(tex, zone.pillar);
      const spawnZ = -48;
      gateMesh.position.set(0, 0, spawnZ);
      this.scene.add(gateMesh);
      this.campusGates.push({
        mesh: gateMesh,
        tex,
        z: spawnZ,
        campusName: zone.name,
        zoneIndex,
        triggered: false,
      });

      this.triggerBanner(`SPEED UP! LEVEL ${this.speedLevel}`);
      this.pushHud(true);
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.eventBanner = null;
        this.pushHud(true);
      }
    }

    // Update active power-up timers (Speed Boost, Coin Magnet, and Time Freeze can run together!)
    if (this.activeSpeed) {
      this.activeSpeed.remaining -= dt;
      if (this.activeSpeed.remaining <= 0) {
        this.activeSpeed = null;
        this.speedAuraRing.visible = false;
        this.invulnTimer = Math.max(this.invulnTimer, 0.9);
        soundEngine.playPowerUpEnd();
        this.pushHud(true);
      }
    }
    if (this.activeMagnet) {
      this.activeMagnet.remaining -= dt;
      if (this.activeMagnet.remaining <= 0) {
        this.activeMagnet = null;
        this.magnetAuraRing.visible = false;
        soundEngine.playPowerUpEnd();
        this.pushHud(true);
      }
    }
    if (this.activeFreeze) {
      this.activeFreeze.remaining -= dt;
      if (this.activeFreeze.remaining <= 0) {
        this.activeFreeze = null;
        this.freezeAuraRing.visible = false;
        soundEngine.playPowerUpEnd();
        this.pushHud(true);
      }
    }
    if (this.activeShield) {
      this.activeShield.remaining -= dt;
      if (this.activeShield.remaining <= 0) {
        this.activeShield = null;
        this.shieldAuraBubble.visible = false;
        soundEngine.playPowerUpEnd();
        this.pushHud(true);
      }
    }
    if (this.activeHoverboard) {
      this.activeHoverboard.remaining -= dt;
      if (this.activeHoverboard.remaining <= 0) {
        this.activeHoverboard = null;
        this.hoverboardMesh.visible = false;
        soundEngine.playPowerUpEnd();
        this.pushHud(true);
      }
    }

    // Mid-run events: alternate Exam Rush (2x score) & Night Mode (+50% coins)
    if (this.activeEvent && this.activeEvent.kind !== 'boss_faceoff') {
      this.activeEvent.remaining -= dt;
      if (this.activeEvent.remaining <= 0) {
        const endedLabel = this.activeEvent.label;
        this.activeEvent = null;
        this.nextEventAt = this.elapsedSeconds + 36;
        this.triggerToast(`${endedLabel} ENDED`, 'blue');
        this.pushHud(true);
      }
    } else if (!this.bossFaceOff && this.elapsedSeconds >= this.nextEventAt) {
      const nextKind: RunEventKind = this.eventToggle % 2 === 0 ? 'exam_rush' : 'night_mode';
      this.eventToggle += 1;
      this.activeEvent =
        nextKind === 'exam_rush'
          ? {
              kind: 'exam_rush',
              label: 'EXAM RUSH',
              bonusLabel: '2× SCORE',
              remaining: 18,
              duration: 18,
            }
          : {
              kind: 'night_mode',
              label: 'NIGHT MODE',
              bonusLabel: '+50% COINS',
              remaining: 20,
              duration: 20,
            };
      soundEngine.playSpeedUp();
      this.triggerBanner(
        nextKind === 'exam_rush'
          ? 'EXAM RUSH · 2× SCORE & BONUS PAPERS!'
          : 'NIGHT MODE · +50% COIN BONUS!',
      );
      this.triggerToast(
        nextKind === 'exam_rush' ? 'EXAM RUSH! 2× PTS' : 'NIGHT MODE!',
        nextKind === 'exam_rush' ? 'gold' : 'blue',
      );
      this.pushHud(true);
    }

    // Smooth night event lighting blend
    const nightTarget = this.activeEvent?.kind === 'night_mode' ? 1 : 0;
    this.nightEventBlend = THREE.MathUtils.damp(this.nightEventBlend, nightTarget, 2.2, dt);

    const isSpeedBoost = this.activeSpeed !== null;
    const isSpeedSlowed = this.activeSpeed !== null && this.activeSpeed.charges <= 1;
    const isMagnet = this.activeMagnet !== null;
    const isFreeze = this.activeFreeze !== null;
    const isShield = this.activeShield !== null;
    const isHoverboard = this.activeHoverboard !== null;
    const speedExtra =
      (isSpeedBoost ? (isSpeedSlowed ? SPEED_BOOST_SLOWED_EXTRA : SPEED_BOOST_EXTRA) : 0) +
      (isHoverboard ? 3.2 : 0) +
      (this.activeEvent?.kind === 'exam_rush' ? 2.4 : 0);
    const rawSpeed = Math.min(54, this.currentSpeed + speedExtra);
    const effectiveSpeed = isFreeze ? rawSpeed * TIME_FREEZE_FACTOR : rawSpeed;

    if (this.doubleScoreBoostTimer > 0) {
      this.doubleScoreBoostTimer = Math.max(0, this.doubleScoreBoostTimer - dt);
    }

    // Passive distance score (boosted by skin multiplier, Speed Boost, Exam Rush, Kickoff Boost & Harmattan 1.25x!)
    const skinMult = getLoadoutScoreMultiplier(this.selectedCharacter, this.selectedOutfit);
    const weatherScoreMult = this.weatherKind === 'harmattan' ? 1.25 : 1.0;
    const eventScoreMult =
      (this.activeEvent?.kind === 'exam_rush' ? 2.0 : 1.0) *
      (this.doubleScoreBoostTimer > 0 ? 2.0 : 1.0) *
      weatherScoreMult;
    this.distanceScoreAcc += dt * (rawSpeed * (isSpeedBoost ? 1.5 : 0.75) * skinMult * eventScoreMult);
    if (this.distanceScoreAcc >= 1) {
      const pts = Math.floor(this.distanceScoreAcc);
      this.distanceScoreAcc -= pts;
      this.score += pts;
    }

    // Player horizontal lane damping + lean (rain makes lane drift feel slightly slicker!)
    const desiredX = LANE_X[this.targetLane];
    const prevX = this.playerX;
    const laneDamp = this.weatherKind === 'rain' ? 13.8 : 18;
    this.playerX = THREE.MathUtils.damp(this.playerX, desiredX, laneDamp, dt);
    const vx = (this.playerX - prevX) / dt;
    this.player.root.position.x = this.playerX;
    this.player.root.rotation.z = THREE.MathUtils.clamp(-vx * 0.035, -0.28, 0.28);

    // Jump & Gravity (+ crisp jump buffer on touchdown)
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (!this.isGrounded) {
      this.playerVy += GRAVITY * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.isGrounded = true;
        if (this.jumpBufferTimer > 0) {
          this.jumpBufferTimer = 0;
          this.playerVy = JUMP_VELOCITY;
          this.isGrounded = false;
          this.slideTimer = 0;
          soundEngine.playJump();
        }
      }
    }
    const hoverLift = isHoverboard ? 0.28 + Math.sin(timeSec * 7.5) * 0.06 : 0;
    this.player.root.position.y = this.playerY + hoverLift;

    // Animate Power-Up Aura Rings, Shield Bubble, Hoverboard & Speed Trail
    this.speedAuraRing.visible = isSpeedBoost;
    if (isSpeedBoost) {
      this.speedAuraRing.position.set(this.playerX, this.playerY + hoverLift + 0.85, 0);
      const auraMat = this.speedAuraRing.material as THREE.MeshBasicMaterial;
      auraMat.color.setHex(isSpeedSlowed ? 0xf59e0b : 0x22d3ee);
      const pulse = 1 + Math.sin(timeSec * (isSpeedSlowed ? 8 : 14)) * 0.1;
      this.speedAuraRing.scale.set(pulse, pulse, 1);
      this.speedTrailTimer -= dt;
      if (this.speedTrailTimer <= 0) {
        this.speedTrailTimer = isSpeedSlowed ? 0.13 : 0.065;
        this.spawnBurst(this.playerX, this.playerY + hoverLift + 0.65, 0.25, isSpeedSlowed ? 'gold' : 'blue', 2);
      }
    }
    this.magnetAuraRing.visible = isMagnet;
    if (isMagnet) {
      this.magnetAuraRing.position.set(this.playerX, this.playerY + hoverLift + 0.9, 0);
      const pulse = 1 + Math.sin(timeSec * 8) * 0.14;
      this.magnetAuraRing.scale.set(pulse, pulse, 1);
    }
    this.freezeAuraRing.visible = isFreeze;
    if (isFreeze) {
      this.freezeAuraRing.position.set(this.playerX, this.playerY + hoverLift + 0.78, 0);
      const pulse = 1 + Math.sin(timeSec * 5) * 0.08;
      this.freezeAuraRing.scale.set(pulse, pulse, 1);
    }
    this.shieldAuraBubble.visible = isShield;
    if (isShield) {
      this.shieldAuraBubble.position.set(this.playerX, this.playerY + hoverLift + 1.0, 0);
      this.shieldAuraBubble.rotation.y = timeSec * 1.4;
      const pulse = 1 + Math.sin(timeSec * 6.5) * 0.06;
      this.shieldAuraBubble.scale.setScalar(pulse);
    }
    this.hoverboardMesh.visible = isHoverboard;
    if (isHoverboard) {
      this.hoverboardMesh.position.set(this.playerX, this.playerY + hoverLift - 0.06, 0);
      this.hoverboardMesh.rotation.z = THREE.MathUtils.clamp(-vx * 0.045, -0.32, 0.32);
      this.hoverboardMesh.rotation.x = Math.sin(timeSec * 5) * 0.05;
    }

    // Cosmetic running trail sparks
    if (this.selectedTrail !== 'none') {
      this.runTrailTimer -= dt;
      if (this.runTrailTimer <= 0) {
        this.runTrailTimer = this.isMobile ? 0.22 : 0.11;
        const tDef = getTrailStyle(this.selectedTrail);
        this.spawnBurst(this.playerX, this.playerY + hoverLift + 0.3, 0.35, tDef.particleColor, 1);
      }
    }

    // Shadow shrinks slightly during jump
    const shadowScale = Math.max(0.45, 1 - this.playerY * 0.18);
    this.player.shadow.position.y = 0.025 - this.playerY;
    this.player.shadow.scale.setScalar(shadowScale);

    // Slide timer
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    // Invulnerability blink (skip blinking while radiant Speed Boost is active)
    if (this.invulnTimer > 0) {
      this.invulnTimer -= dt;
      if (isSpeedBoost) {
        this.player.root.visible = true;
      } else {
        this.player.root.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
      }
      if (this.invulnTimer <= 0) this.player.root.visible = true;
    } else if (isSpeedBoost) {
      this.player.root.visible = true;
    }

    // Animate Player & Angry Lecturer
    this.runCycle += dt * (effectiveSpeed * 0.78);
    const isSliding = this.slideTimer > 0 && this.isGrounded;
    this.animateRunner(this.player, this.runCycle, this.playerY, isSliding, false);

    // Record & replay Personal Best Ghost in solo runs
    if (!this.raceActive) {
      this.ghostRecordTimer += dt;
      if (
        this.ghostRecordTimer >= GHOST_SAMPLE_INTERVAL &&
        this.ghostSamplesRecording.length < GHOST_MAX_SAMPLES
      ) {
        this.ghostRecordTimer = 0;
        this.ghostSamplesRecording.push({
          t: Math.round(this.elapsedSeconds * 100) / 100,
          x: Math.round(this.playerX * 100) / 100,
          y: Math.round(this.playerY * 100) / 100,
          s: isSliding ? 1 : 0,
        });
      }
      this.updatePbGhostPlayback(timeSec);
    }

    if (this.lecturerCloseTimer > 0) this.lecturerCloseTimer -= dt;

    // Trigger Sonic-vs-Eggman style Lecturer Boss Face-Off (solo mode only, after a long run)
    if (!this.bossFaceOff && this.bossKoTimer <= 0 && !this.raceActive && this.elapsedSeconds >= this.nextBossAt) {
      this.bossFaceOff = true;
      this.bossRound += 1;
      this.bossMaxHp = Math.min(5, 2 + this.bossRound);
      this.bossHp = this.bossMaxHp;
      this.bossHitsTakenThisFight = 0;
      this.bossKnockbackZ = 0;
      this.bossAttackCycle = 0;
      this.bossBeatTimer = 0.25;
      this.counterOrbTimer = 2.4;
      this.bossFaceOffDuration = this.bossRound >= 2 ? 22 : 20;
      this.bossFaceOffTimer = this.bossFaceOffDuration;
      this.bossDodgedCount = 0;
      this.bossLane = this.targetLane;
      this.bossLaneTimer = 1.25;
      this.lecturerAttackTimer = 1.25; // Give camera time to whip around first
      this.activeEvent = {
        kind: 'boss_faceoff',
        label: this.bossRound > 1 ? `LECTURER BOSS #${this.bossRound}` : 'LECTURER BOSS',
        bonusLabel: 'GRAB ORBS TO KO',
        remaining: this.bossFaceOffDuration,
        duration: this.bossFaceOffDuration,
        bossHp: this.bossHp,
        bossMaxHp: this.bossMaxHp,
      };
      // Clear active obstacles so the 1v1 boss arena is crystal clear & fair
      for (const obs of this.obstacles) {
        if (obs.z > -20 && obs.z < 10) {
          this.spawnBurst(LANE_X[obs.lane], 0.9, obs.z, 'gold', 6);
        }
        this.scene.remove(obs.mesh);
        disposeObject3D(obs.mesh);
      }
      this.obstacles = [];
      this.lecturer.root.visible = true;
      this.lecturer.root.rotation.set(0, 0, 0);
      this.lecturer.root.position.z = Math.min(this.lecturer.root.position.z, 7.4);
      soundEngine.playBossAlarm();
      this.flashCounter += 1;
      this.pendingFlash = { id: this.flashCounter, color: 'red' };
      this.triggerBanner('BOSS FACE-OFF · GRAB CYAN ORBS TO KO!');
      this.triggerToast('BOSS ARRIVES! DODGE & COUNTER!', 'red');
      this.pushHud(true);
    }

    if (this.bossKoTimer > 0) {
      // Dramatic KO spin-out animation!
      this.bossKoTimer -= dt;
      this.lecturer.root.position.z += dt * 16;
      this.lecturer.root.position.y += dt * 5.2;
      this.lecturer.root.rotation.y += dt * 14;
      this.lecturer.root.rotation.x += dt * 8;
      if (Math.random() < 0.45) {
        this.spawnBurst(this.lecturer.root.position.x, this.lecturer.root.position.y + 1, this.lecturer.root.position.z, 'gold', 4);
      }
      if (this.bossKoTimer <= 0) {
        this.lecturer.root.rotation.set(0, 0, 0);
        this.lecturer.root.position.set(0, 0, 12);
        this.lecturer.root.visible = false;
      }
    } else if (this.bossFaceOff) {
      // Boss pulse beat audio
      this.bossBeatTimer -= dt;
      if (this.bossBeatTimer <= 0) {
        this.bossBeatTimer = 0.52;
        soundEngine.playBossPulseBeat(this.bossBeatHigh);
        this.bossBeatHigh = !this.bossBeatHigh;
      }

      this.bossFaceOffTimer -= dt;
      this.bossKnockbackZ = THREE.MathUtils.damp(this.bossKnockbackZ, 0, 4.2, dt);
      if (this.activeEvent?.kind === 'boss_faceoff') {
        this.activeEvent.remaining = Math.max(0, this.bossFaceOffTimer);
        this.activeEvent.bossHp = this.bossHp;
        this.activeEvent.bossMaxHp = this.bossMaxHp;
      }

      this.bossLaneTimer -= dt;
      if (this.bossLaneTimer <= 0) {
        this.bossLaneTimer = 1.25 + this.trackRng() * 1.1;
        this.bossLane = Math.floor(this.trackRng() * 3);
      }

      this.lecturer.root.position.z = THREE.MathUtils.damp(
        this.lecturer.root.position.z,
        4.6 + this.bossKnockbackZ,
        4.5,
        dt,
      );
      this.lecturer.root.position.x = THREE.MathUtils.damp(
        this.lecturer.root.position.x,
        LANE_X[this.bossLane],
        4.8,
        dt,
      );
      this.lecturer.root.rotation.set(0, 0, this.bossKnockbackZ > 0.25 ? Math.sin(timeSec * 40) * 0.28 : 0);
      this.lecturer.root.visible = true;
      this.animateRunner(this.lecturer, this.runCycle + 0.5, 0, false, true);

      // Spawn Counter-Attack Orbs so the player can knock back & KO the lecturer!
      this.counterOrbTimer -= dt;
      if (this.counterOrbTimer <= 0 && this.counterPickups.length < 1) {
        this.counterOrbTimer = 3.6 + this.trackRng() * 1.4;
        const orbLane = Math.floor(this.trackRng() * 3);
        const orbMesh = createCounterOrbMesh();
        orbMesh.position.set(LANE_X[orbLane], 1.05, 4.0);
        this.scene.add(orbMesh);
        this.counterPickups.push({ lane: orbLane, z: 4.0, mesh: orbMesh });
      }

      // Cycle Boss Attack Patterns: Exam Paper & Paper Storm (no laser)
      this.lecturerAttackTimer -= dt;
      if (this.lecturerAttackTimer <= 0) {
        this.bossAttackCycle += 1;
        const baseInterval = Math.max(1.55, 2.35 - (this.bossRound - 1) * 0.18 - (this.speedLevel - 1) * 0.04);
        this.lecturerAttackTimer = baseInterval + this.trackRng() * 0.45;
        const primaryLane = this.targetLane;
        this.bossLane = primaryLane;
        const attackLanes: number[] = [primaryLane];
        const isStorm = this.bossAttackCycle % 2 === 0 || this.bossRound >= 2 || this.bossFaceOffTimer < 7;
        if (isStorm) {
          const otherLanes = [0, 1, 2].filter((l) => l !== primaryLane);
          attackLanes.push(otherLanes[Math.floor(this.trackRng() * otherLanes.length)]);
        }

        for (const attackLane of attackLanes) {
          const projMesh = createLecturerProjectile();
          projMesh.position.set(LANE_X[attackLane], 1.15, 4.1);
          this.scene.add(projMesh);
          const warnMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(1.9, 8.6),
            new THREE.MeshBasicMaterial({
              color: 0xef4444,
              transparent: true,
              opacity: 0.36,
              depthWrite: false,
            }),
          );
          warnMesh.rotation.x = -Math.PI / 2;
          warnMesh.position.set(LANE_X[attackLane], 0.04, 0.2);
          this.scene.add(warnMesh);
          this.projectiles.push({
            lane: attackLane,
            z: 4.1,
            y: 1.15,
            windup: isStorm ? 0.72 : 0.78,
            mesh: projMesh,
            warnMesh,
            hit: false,
          });
        }
        soundEngine.playTrotroHorn();
        this.triggerToast(isStorm ? 'PAPER STORM! DODGE!' : 'EXAM PAPER! DODGE!', 'red');
      }

      // End Boss Face-Off when timer runs out (Lecturer retreats)
      if (this.bossFaceOffTimer <= 0) {
        this.finishBossFaceOff(false, skinMult);
      }
    } else {
      const lecturerTargetZ = isSpeedBoost ? 11.5 : this.lecturerCloseTimer > 0 ? 1.95 : 11.5;
      const lecturerDamp = lecturerTargetZ < this.lecturer.root.position.z ? 6.2 : 1.75;
      this.lecturer.root.position.z = THREE.MathUtils.damp(
        this.lecturer.root.position.z,
        lecturerTargetZ,
        lecturerDamp,
        dt,
      );
      this.lecturer.root.position.x = THREE.MathUtils.damp(
        this.lecturer.root.position.x,
        this.playerX * 0.85,
        6,
        dt,
      );
      this.lecturer.root.rotation.set(0, 0, 0);
      this.lecturer.root.visible = this.lecturer.root.position.z <= 8.9;
      this.animateRunner(this.lecturer, this.runCycle + 0.5, 0, false, true);
    }

    // Update Counter-Attack Orbs sliding toward the player during Face-Off
    for (let i = this.counterPickups.length - 1; i >= 0; i--) {
      const orb = this.counterPickups[i];
      orb.z -= dt * 7.2;
      orb.mesh.position.set(LANE_X[orb.lane], 1.05 + Math.sin(timeSec * 7 + i) * 0.18, orb.z);
      orb.mesh.rotation.y += dt * 3.8;
      orb.mesh.rotation.x += dt * 1.9;

      if (Math.abs(orb.z) < 0.95 && Math.abs(this.playerX - LANE_X[orb.lane]) < 1.05) {
        // Launch homing counter orb straight back into the lecturer!
        const shotMesh = createCounterOrbMesh();
        shotMesh.scale.setScalar(0.85);
        shotMesh.position.set(this.playerX, 1.15, 0.2);
        this.scene.add(shotMesh);
        this.counterShots.push({ lane: orb.lane, z: 0.2, mesh: shotMesh });
        soundEngine.playCounterLaunch();
        this.spawnBurst(this.playerX, 1.1, 0, 'blue', 12);
        this.triggerToast('COUNTER FIRED!', 'blue');
        this.scene.remove(orb.mesh);
        disposeObject3D(orb.mesh);
        this.counterPickups.splice(i, 1);
        continue;
      }

      if (orb.z < -7.5 || !this.bossFaceOff) {
        this.scene.remove(orb.mesh);
        disposeObject3D(orb.mesh);
        this.counterPickups.splice(i, 1);
      }
    }

    // Update Player Counter Shots flying toward +Z into the Lecturer
    for (let i = this.counterShots.length - 1; i >= 0; i--) {
      const shot = this.counterShots[i];
      shot.z += dt * 20;
      const sx = THREE.MathUtils.lerp(shot.mesh.position.x, this.lecturer.root.position.x, Math.min(1, dt * 8));
      shot.mesh.position.set(sx, 1.25, shot.z);
      shot.mesh.rotation.y += dt * 12;

      if (shot.z >= this.lecturer.root.position.z - 0.5) {
        this.scene.remove(shot.mesh);
        disposeObject3D(shot.mesh);
        this.counterShots.splice(i, 1);
        if (this.bossFaceOff) {
          this.bossHp = Math.max(0, this.bossHp - 1);
          this.bossKnockbackZ = 2.6;
          this.shakeTimer = 0.28;
          this.hitStopTimer = 0.045;
          this.score += Math.round(150 * skinMult);
          this.spawnBurst(this.lecturer.root.position.x, 1.25, this.lecturer.root.position.z, 'blue', 22);
          this.flashCounter += 1;
          this.pendingFlash = { id: this.flashCounter, color: 'cyan' };
          if (this.bossHp <= 0) {
            this.finishBossFaceOff(true, skinMult);
          } else {
            soundEngine.playBossHit();
            this.triggerToast(`DIRECT HIT! ${this.bossHp} HP LEFT`, 'gold');
            this.pushHud(true);
          }
        }
        continue;
      }
      if (shot.z > 14) {
        this.scene.remove(shot.mesh);
        disposeObject3D(shot.mesh);
        this.counterShots.splice(i, 1);
      }
    }

    // Update Lecturer projectiles (telegraph windup, then fly from behind player toward the front camera -Z)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (proj.windup > 0) {
        proj.windup = Math.max(0, proj.windup - dt);
        proj.mesh.position.set(
          LANE_X[proj.lane],
          proj.y + Math.sin(timeSec * 20) * 0.14,
          Math.max(2.0, this.lecturer.root.position.z - 0.55),
        );
        proj.mesh.rotation.y += dt * 7;
        const warnMat = proj.warnMesh.material as THREE.MeshBasicMaterial;
        warnMat.opacity = 0.24 + Math.abs(Math.sin(timeSec * 22)) * 0.36;
        continue;
      }
      proj.z -= dt * (isFreeze ? 8.5 : 13.8);
      proj.mesh.position.z = proj.z;
      proj.mesh.rotation.y += dt * 11;
      proj.mesh.rotation.z = Math.sin(timeSec * 16) * 0.28;
      const warnMat = proj.warnMesh.material as THREE.MeshBasicMaterial;
      warnMat.opacity = 0.18 + Math.abs(Math.sin(timeSec * 18)) * 0.26;

      if (!proj.hit && this.invulnTimer <= 0 && Math.abs(proj.z) < 0.72) {
        const dx = Math.abs(this.playerX - LANE_X[proj.lane]);
        if (dx < 0.92 && this.playerY < 1.3 && !(this.slideTimer > 0 && this.isGrounded)) {
          proj.hit = true;
          if (this.activeShield) {
            this.activeShield = null;
            this.shieldAuraBubble.visible = false;
            this.invulnTimer = 1.05;
            this.score += 60;
            soundEngine.playPowerUpEnd();
            this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 'green', 16);
            this.triggerToast('SHIELD BLOCKED! +60', 'green');
            this.pushHud(true);
          } else if (this.activeHoverboard) {
            this.activeHoverboard = null;
            this.hoverboardMesh.visible = false;
            this.invulnTimer = 1.1;
            this.score += 100;
            soundEngine.playPowerUpEnd();
            this.spawnBurst(this.playerX, this.playerY + 0.5, 0, 'gold', 18);
            this.triggerToast('BOARD SAVED YOU! +100', 'gold');
            this.pushHud(true);
          } else {
            this.handleObstacleHit();
          }
        }
      }

      if (proj.z < -8.5) {
        if (!proj.hit && this.bossFaceOff) {
          this.bossDodgedCount += 1;
          this.closeCalls += 1;
          const dodgePts = Math.round(75 * skinMult);
          this.score += dodgePts;
          soundEngine.playCoin();
          this.triggerToast(`DODGED! +${dodgePts}`, 'green');
          this.pushHud(true);
        }
        this.scene.remove(proj.mesh);
        disposeObject3D(proj.mesh);
        this.scene.remove(proj.warnMesh);
        proj.warnMesh.geometry.dispose();
        (proj.warnMesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Move Campus Chunks toward camera (+Z) and recycle
    const moveZ = effectiveSpeed * dt;
    if (this.raceActive) {
      this.raceDistance += moveZ;

      // Finish-Line Sprint Arch!
      if (this.raceTargetDistance !== null && !this.raceFinishTriggered) {
        const remaining = this.raceTargetDistance - this.raceDistance;
        if (remaining <= 115 && !this.finishArch) {
          this.finishArch = createFinishLineArch();
          this.finishArch.position.set(0, 0, -Math.max(10, remaining));
          this.scene.add(this.finishArch);
        }
        if (this.finishArch) {
          this.finishArch.position.z = -remaining;
        }
        if (remaining <= 0) {
          this.raceFinishTriggered = true;
          this.paused = false;
          this.phase = 'gameover';
          this.player.root.visible = true;
          soundEngine.stopMusic();
          soundEngine.playBossKo();
          this.spawnBurst(this.playerX, 1.5, 0, 'gold', 30);
          if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.savePbGhostRecording();
            try {
              localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
            } catch {
              // ignore quota errors
            }
          }
          this.raceOnFinish?.(this.raceDistance, this.score, this.coins);
          this.onRunFinishedCallback?.({
            bestScore: this.bestScore,
            bankedCoins: this.bankedCoins,
            score: this.score,
            runCoins: this.coins,
            powerUpsUsed: this.powerUpsUsed,
            elapsedSeconds: Math.floor(this.elapsedSeconds),
            maxCombo: this.maxCombo,
            trotrosDodged: this.runTrotrosDodged,
            obstaclesDodged: this.runObstaclesDodged,
            giftsOpened: this.runGiftsOpened,
            closeCalls: this.closeCalls,
            bossesDefeated: this.runBossesDefeated,
            flawlessBossKos: this.runFlawlessBossKos,
            campusReached: this.currentCampus,
            selectedSkin: this.selectedSkin,
          });
          this.pushHud(true);
          return;
        }
      }
      // Interpolate remote runners relative to our progress along the shared track!
      for (const remote of this.remoteRunners.values()) {
        remote.rig.root.visible = remote.alive;
        if (!remote.alive) continue;
        // Positive diff means rival is ahead (further down -Z road)
        const distDiff = remote.distance - this.raceDistance;
        remote.targetZ = THREE.MathUtils.clamp(-distDiff, -48, 12);
        remote.currentX = THREE.MathUtils.damp(remote.currentX, remote.targetX, 12, dt);
        remote.currentY = THREE.MathUtils.damp(remote.currentY, remote.targetY, 14, dt);
        remote.currentZ = THREE.MathUtils.damp(remote.currentZ, remote.targetZ, 9, dt);
        remote.rig.root.position.set(remote.currentX, remote.currentY, remote.currentZ);
        remote.rig.shadow.position.y = 0.025 - remote.currentY;
        remote.rig.shadow.scale.setScalar(Math.max(0.45, 1 - remote.currentY * 0.18));
        remote.runCycle += dt * (effectiveSpeed * 0.78);
        this.animateRunner(remote.rig, remote.runCycle, remote.currentY, remote.sliding, false);

        // Fade rivals slightly when close/overlapping so they never block your lane view!
        const dx = remote.currentX - this.playerX;
        const dz = remote.currentZ;
        const distSq = dx * dx + dz * dz;
        const ghostFactor = distSq < 2.2 * 2.2 ? 0.48 : 1.0;
        if (ghostFactor !== remote.lastGhostFactor) {
          remote.lastGhostFactor = ghostFactor;
          for (const item of remote.baseOpacityMaterials) {
            if (ghostFactor >= 1.0) {
              item.mat.transparent = item.baseTransparent;
              item.mat.opacity = item.baseOpacity;
            } else {
              item.mat.transparent = true;
              item.mat.opacity = item.baseOpacity * ghostFactor;
            }
          }
        }
      }

      // Emit local state to race room (~20Hz)
      const nowMs = performance.now();
      if (nowMs - this.raceLastEmitTime >= 50) {
        this.raceLastEmitTime = nowMs;
        const activePower: RacePowerUpKind = isSpeedBoost
          ? 'speed'
          : isShield
            ? 'shield'
            : isHoverboard
              ? 'hoverboard'
              : isFreeze
                ? 'freeze'
                : isMagnet
                  ? 'magnet'
                  : null;
        this.raceOnState?.({
          x: this.playerX,
          y: this.playerY,
          sliding: isSliding,
          distance: this.raceDistance,
          score: this.score,
          coins: this.coins,
          hearts: this.hearts,
          alive: true,
          powerUp: activePower,
          powerUpSeq: this.racePowerUpSeq,
          hitSeq: this.raceHitSeq,
        });
      }
    }

    let minZ = Infinity;
    for (const chunk of this.chunks) {
      chunk.z += moveZ;
      if (chunk.z < minZ) minZ = chunk.z;
    }
    for (const chunk of this.chunks) {
      if (chunk.z > CHUNK_LEN * 1.45) {
        chunk.z = minZ - CHUNK_LEN;
        minZ = chunk.z;
      }
      chunk.group.position.z = chunk.z;
      if (this.isMobile) {
        chunk.group.visible = chunk.z > -112 && chunk.z < 28;
      }
    }

    // Move Campus Gates & show campus + hall names once player enters the area
    for (let i = this.campusGates.length - 1; i >= 0; i--) {
      const gate = this.campusGates[i];
      gate.z += moveZ;
      gate.mesh.position.z = gate.z;

      if (!gate.triggered && gate.z >= -1.5) {
        gate.triggered = true;
        this.currentCampus = gate.campusName;
        this.currentZoneIndex = gate.zoneIndex;
        this.triggerBanner(`WELCOME TO ${gate.campusName.toUpperCase()}`);
        this.pushHud(true);
      }

      if (gate.z > 14) {
        this.scene.remove(gate.mesh);
        disposeObject3D(gate.mesh);
        gate.tex.dispose();
        this.campusGates.splice(i, 1);
      }
    }

    // Show hall & hostel signs only for buildings inside an area the player has entered
    const nextGate = this.campusGates.find((g) => !g.triggered);
    for (const chunk of this.chunks) {
      if (this.currentZoneIndex === null) {
        chunk.leftSign.visible = false;
        chunk.rightSign.visible = false;
        continue;
      }

      // Any building ahead of an uncrossed campus gate stays unnamed until player reaches that area
      if (nextGate && chunk.z < nextGate.z - 2) {
        chunk.leftSign.visible = false;
        chunk.rightSign.visible = false;
        continue;
      }

      if (chunk.appliedZoneIndex !== this.currentZoneIndex) {
        const signSet = this.getZoneSignMaterials(this.currentZoneIndex);
        chunk.leftSign.material = signSet.leftMat;
        chunk.rightSign.material = signSet.rightMat;
        if (chunk.landmark) {
          chunk.group.remove(chunk.landmark);
          disposeObject3D(chunk.landmark);
          chunk.landmark = null;
        }
        // Distinct 3D roadside campus landmark (alternates sides per chunk!)
        const lm = createCampusZoneLandmark(this.currentZoneIndex);
        const side = this.chunks.indexOf(chunk) % 2 === 0 ? -1 : 1;
        lm.position.set(side * 10.6, 0, -4.5);
        chunk.group.add(lm);
        chunk.landmark = lm;
        chunk.appliedZoneIndex = this.currentZoneIndex;
      }
      chunk.leftSign.visible = true;
      chunk.rightSign.visible = true;
    }

    // Spawn ahead (paused during Lecturer Boss Face-Off for a clean 1v1 dodge arena!)
    if (!this.bossFaceOff) {
      this.nextSpawnZ += moveZ;
      while (this.nextSpawnZ > -105) {
        this.spawnWave(this.nextSpawnZ);
        const waveSpacing = Math.max(15.2, 19.6 - (this.speedLevel - 1) * 0.55);
        this.nextSpawnZ -= waveSpacing + this.trackRng() * 3.8;
      }
    }

    // Update Boost Jump Pads (launch smoothly into coin-arc leap +40 bonus!)
    for (let i = this.jumpPads.length - 1; i >= 0; i--) {
      const pad = this.jumpPads[i];
      pad.z += moveZ;
      pad.mesh.position.z = pad.z;
      const stripMat = pad.mesh.userData.stripMat as THREE.MeshStandardMaterial | undefined;
      if (stripMat) {
        stripMat.emissiveIntensity = 1.4 + Math.sin(timeSec * 12) * 0.65;
      }
      if (!pad.used && Math.abs(pad.z) < 1.15 && Math.abs(this.playerX - LANE_X[pad.lane]) < 0.95 && this.playerY < 0.7) {
        pad.used = true;
        this.playerVy = JUMP_PAD_VELOCITY;
        this.isGrounded = false;
        this.slideTimer = 0;
        this.invulnTimer = Math.max(this.invulnTimer, 0.55);
        const padPts = Math.round(40 * skinMult);
        this.score += padPts;
        soundEngine.playJump();
        soundEngine.playPowerUpPickup();
        this.spawnBurst(LANE_X[pad.lane], 0.35, 0, 'blue', 12);
        this.triggerToast(`BOOST PAD! +${padPts}`, 'blue');
      }
      if (pad.z > 14) {
        this.scene.remove(pad.mesh);
        disposeObject3D(pad.mesh);
        this.jumpPads.splice(i, 1);
      }
    }

    // Update Coin Fever Alley banners
    for (let i = this.feverArches.length - 1; i >= 0; i--) {
      const arch = this.feverArches[i];
      arch.z += moveZ;
      arch.mesh.position.z = arch.z;
      if (!arch.announced && arch.z > -18 && arch.z < -2) {
        arch.announced = true;
        soundEngine.playComboPop(4);
        this.triggerBanner('COIN FEVER ALLEY!');
        this.triggerToast('COIN FEVER! WEAVE FOR GOLD', 'gold');
      }
      if (arch.z > 16) {
        this.scene.remove(arch.mesh);
        disposeObject3D(arch.mesh);
        this.feverArches.splice(i, 1);
      }
    }

    // Update & check Obstacles
    const playerMinY = this.playerY;
    const playerMaxY = this.playerY + (isSliding ? 0.92 : 1.75);

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      const movingExtra = isFreeze ? obs.extraSpeed * TIME_FREEZE_FACTOR : obs.extraSpeed;
      const obsMoveZ = obs.moving ? (effectiveSpeed + movingExtra) * dt : moveZ;
      obs.z += obsMoveZ;
      obs.mesh.position.z = obs.z;

      if (obs.moving && !obs.hit) {
        const wheels = obs.mesh.userData.wheels as THREE.Object3D[] | undefined;
        if (wheels) {
          for (const w of wheels) {
            w.rotation.x += obsMoveZ * 1.9;
          }
        }
        const blinkerMat = obs.mesh.userData.blinkerMat as THREE.MeshStandardMaterial | undefined;
        if (blinkerMat) {
          const blinkOn = Math.sin(timeSec * 14) > 0;
          blinkerMat.emissiveIntensity = blinkOn ? 2.6 : 0.15;
        }
        if (!obs.honked && obs.z >= -48 && obs.z < -10) {
          obs.honked = true;
          soundEngine.playTrotroHorn();
        }
      }

      if (!obs.hit && this.invulnTimer <= 0) {
        const halfDepth =
          obs.kind === 'trotro'
            ? 2.15
            : obs.kind === 'okada'
              ? 1.08
              : obs.kind === 'pothole'
                ? 0.62
                : 0.42;
        if (Math.abs(obs.z) < halfDepth) {
          const dx = Math.abs(this.playerX - LANE_X[obs.lane]);
          const hitWidth = obs.kind === 'okada' ? 0.78 : 0.92;
          if (dx < hitWidth) {
            let collided = false;
            if (obs.kind === 'trotro') {
              collided = playerMinY < 2.25;
            } else if (obs.kind === 'okada') {
              collided = playerMinY < 1.55;
            } else if (obs.kind === 'wooden_barrier') {
              collided = playerMinY < 0.98;
            } else if (obs.kind === 'pothole') {
              // Hoverboard floats cleanly over potholes!
              collided = !isHoverboard && playerMinY < 0.25;
            } else if (obs.kind === 'low_barrier') {
              // Overhead beam from y = 1.12 to 2.05 -> must slide under!
              collided = playerMaxY > 1.12;
            }

            if (collided) {
              obs.hit = true;
              if (this.activeSpeed) {
                // Energy Drink does NOT pass through obstacles:
                // 1st hit slows you down & leaves 1 energy charge; 2nd hit drains energy completely back to normal speed.
                this.coinCombo = 0;
                this.coinComboTimer = 0;
                if (this.activeSpeed.charges >= 2) {
                  this.activeSpeed.charges = 1;
                  this.invulnTimer = 0.95;
                  this.shakeTimer = 0.28;
                  this.hitStopTimer = 0.045;
                  this.lecturerCloseTimer = Math.max(this.lecturerCloseTimer, 2.2);
                  this.lecturer.root.visible = true;
                  if (this.lecturer.root.position.z > 7.8) {
                    this.lecturer.root.position.set(this.playerX * 0.85, 0, 7.8);
                  }
                  soundEngine.playHit();
                  this.spawnBurst(this.playerX, this.playerY + 0.9, 0, 'gold', 12);
                  this.triggerToast('ENERGY LOW! SLOWED', 'gold');
                  this.triggerBanner('1 MORE HIT DRAINS YOUR BOOST!');
                } else {
                  this.activeSpeed = null;
                  this.speedAuraRing.visible = false;
                  this.invulnTimer = 1.15;
                  this.shakeTimer = 0.34;
                  this.hitStopTimer = 0.055;
                  this.lecturerCloseTimer = Math.max(this.lecturerCloseTimer, 3.2);
                  this.lecturer.root.visible = true;
                  if (this.lecturer.root.position.z > 7.8) {
                    this.lecturer.root.position.set(this.playerX * 0.85, 0, 7.8);
                  }
                  soundEngine.playHit();
                  soundEngine.playPowerUpEnd();
                  this.spawnBurst(this.playerX, this.playerY + 0.9, 0, 'red', 14);
                  this.triggerToast('ENERGY DRAINED!', 'red');
                  this.triggerBanner('BACK TO NORMAL SPEED!');
                }
                this.pushHud(true);
              } else if (this.activeShield) {
                // Shield Bubble absorbs 1 full hit with zero heart loss!
                this.activeShield = null;
                this.shieldAuraBubble.visible = false;
                this.invulnTimer = 1.15;
                this.shakeTimer = 0.24;
                this.hitStopTimer = 0.04;
                const bonus = Math.round(50 * skinMult);
                this.score += bonus;
                soundEngine.playPowerUpEnd();
                this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 'green', 18);
                this.spawnShockwaveAt('shield', this.playerX, this.playerY, 0, 1.15);
                this.triggerToast(`SHIELD SAVED! +${bonus}`, 'green');
                this.pushHud(true);
              } else if (this.activeHoverboard) {
                // Hoverboard shatters dramatically to save you from a collision!
                this.activeHoverboard = null;
                this.hoverboardMesh.visible = false;
                this.invulnTimer = 1.25;
                this.shakeTimer = 0.3;
                this.hitStopTimer = 0.05;
                const bonus = Math.round(100 * skinMult);
                this.score += bonus;
                soundEngine.playPowerUpEnd();
                this.spawnBurst(this.playerX, this.playerY + 0.4, 0, 'gold', 22);
                this.spawnShockwaveAt('hoverboard', this.playerX, this.playerY, 0, 1.25);
                this.triggerToast(`BOARD SMASH! +${bonus}`, 'gold');
                this.pushHud(true);
              } else {
                this.handleObstacleHit();
              }
            }
          }
        }
      }

      // Close-Call Near-Miss Bonus when slipping tightly past an obstacle!
      if (!obs.hit && !obs.nearMissChecked && obs.z > 0.7 && obs.z < 2.2) {
        obs.nearMissChecked = true;
        const dx = Math.abs(this.playerX - LANE_X[obs.lane]);
        const tightSideDodge = (obs.kind === 'trotro' || obs.kind === 'okada') && dx >= 0.8 && dx <= 2.95;
        const tightClear =
          (obs.kind === 'wooden_barrier' && this.playerY >= 0.95 && dx < 0.95) ||
          (obs.kind === 'low_barrier' && isSliding && dx < 0.95);
        if (tightSideDodge || tightClear) {
          this.closeCalls += 1;
          const ccPts = Math.round(40 * skinMult * (this.activeEvent?.kind === 'exam_rush' ? 2 : 1));
          this.score += ccPts;
          soundEngine.playComboPop(Math.min(5, this.closeCalls));
          this.spawnBurst(this.playerX, this.playerY + 0.9, 0, 'blue', 8);
          this.triggerToast(`CLOSE CALL! +${ccPts}`, 'blue');
          this.pushHud(true);
        }
      }

      if (obs.z > 14) {
        if (!obs.hit) {
          this.runObstaclesDodged++;
          if (obs.kind === 'trotro' || obs.kind === 'okada') {
            this.runTrotrosDodged++;
          }
        }
        this.scene.remove(obs.mesh);
        disposeObject3D(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Update & check Collectibles (+ Coin Magnet pull!)
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i];
      col.z += moveZ;
      col.mesh.rotation.y += dt * (col.kind === 'coin' ? 3.6 : 2.35);

      const playerCenterY = this.playerY + (isSliding ? 0.45 : 0.9);
      let collectedNow = false;

      if (isMagnet && col.kind === 'coin' && !col.collected && col.z > -COIN_MAGNET_RANGE && col.z < 2.2) {
        // Pull coins smoothly from any lane straight into the runner
        const pull = 1 - Math.exp(-13 * dt);
        col.mesh.position.x = THREE.MathUtils.lerp(col.mesh.position.x, this.playerX, pull);
        col.mesh.position.y = THREE.MathUtils.lerp(col.mesh.position.y, playerCenterY, pull);
        col.z = THREE.MathUtils.lerp(col.z, 0, pull * 0.65);
        col.mesh.position.z = col.z;

        const distSq =
          Math.pow(col.mesh.position.x - this.playerX, 2) +
          Math.pow(col.mesh.position.y - playerCenterY, 2) +
          Math.pow(col.z, 2);
        if (distSq < 1.35 * 1.35) {
          collectedNow = true;
        }
      } else {
        col.mesh.position.z = col.z;
        col.mesh.position.y = col.y + Math.sin(timeSec * 4.2 + col.phaseOffset) * 0.12;
      }

      if (!col.collected && !collectedNow && Math.abs(col.z) < 0.95) {
        const dx = Math.abs(this.playerX - col.mesh.position.x);
        const dy = Math.abs(playerCenterY - col.mesh.position.y);
        if (dx < 1.1 && dy < 1.28) {
          collectedNow = true;
        }
      }

      if (collectedNow) {
        col.collected = true;
        this.handleCollectiblePickup(col);
        this.scene.remove(col.mesh);
        disposeObject3D(col.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      if (col.z > 12) {
        this.scene.remove(col.mesh);
        disposeObject3D(col.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Camera follow behind player with smooth damping, aspect-aware speed FOV, and hit shake
    const aspectBoost = this.camera.aspect < 1 ? THREE.MathUtils.clamp((1 - this.camera.aspect) * 18, 0, 12) : 0;
    const targetFov = 62 + aspectBoost + THREE.MathUtils.clamp((effectiveSpeed - BASE_SPEED) * 0.62, -2, 16);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
      this.camera.updateProjectionMatrix();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      const mag = this.shakeTimer * 0.75;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    // Smoothly swing camera between chase view (behind player) and Sonic-style Face-Off view (in front of player)
    this.cameraFlipBlend = THREE.MathUtils.damp(this.cameraFlipBlend, this.bossFaceOff ? 1 : 0, 3.2, dt);
    const fb = this.cameraFlipBlend;
    const arcX = Math.sin(fb * Math.PI) * 4.4;
    const camX = THREE.MathUtils.lerp(this.playerX * 0.72, this.playerX * 0.52, fb) + arcX + shakeX;
    const camY = THREE.MathUtils.lerp(4.35 + this.playerY * 0.45, 3.35 + this.playerY * 0.35, fb) + shakeY;
    const camZ = THREE.MathUtils.lerp(7.6, -7.2, fb);
    const lookX = THREE.MathUtils.lerp(this.playerX * 0.55, this.playerX * 0.38, fb);
    const lookY = THREE.MathUtils.lerp(1.55 + this.playerY * 0.35, 1.45 + this.playerY * 0.25, fb);
    const lookZ = THREE.MathUtils.lerp(-10, 5.2, fb);

    _camTarget.set(camX, camY, camZ);
    this.camera.position.lerp(_camTarget, 1 - Math.exp(-9 * dt));
    _lookTarget.set(lookX, lookY, lookZ);
    this.camera.lookAt(_lookTarget);

    this.pushHud(false);
  }

  private finishBossFaceOff(isKo: boolean, skinMult: number): void {
    this.bossFaceOff = false;
    this.bossFaceOffTimer = 0;
    this.nextBossAt = this.elapsedSeconds + 70;
    this.nextEventAt = Math.max(this.nextEventAt, this.elapsedSeconds + 24);
    this.activeEvent = null;
    this.nextSpawnZ = -48;
    this.lecturerCloseTimer = 0;
    for (const proj of this.projectiles) {
      this.scene.remove(proj.mesh);
      disposeObject3D(proj.mesh);
      this.scene.remove(proj.warnMesh);
      proj.warnMesh.geometry.dispose();
      (proj.warnMesh.material as THREE.Material).dispose();
    }
    this.projectiles = [];
    for (const c of this.counterPickups) {
      this.scene.remove(c.mesh);
      disposeObject3D(c.mesh);
    }
    this.counterPickups = [];
    for (const s of this.counterShots) {
      this.scene.remove(s.mesh);
      disposeObject3D(s.mesh);
    }
    this.counterShots = [];

    if (isKo) {
      const koBonus = Math.round(500 * skinMult);
      this.score += koBonus;
      this.bossKoTimer = 1.45;
      this.runBossesDefeated += 1;
      const flawless = this.bossHitsTakenThisFight === 0;
      if (flawless) this.runFlawlessBossKos += 1;
      this.shakeTimer = 0.52;
      this.hitStopTimer = 0.08;
      this.flashCounter += 1;
      this.pendingFlash = { id: this.flashCounter, color: 'gold' };
      soundEngine.playBossKo();
      this.spawnBurst(this.lecturer.root.position.x, 1.4, this.lecturer.root.position.z, 'gold', 34);
      this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 'blue', 18);
      this.triggerBanner(
        flawless ? `FLAWLESS BOSS KO! +${koBonus} PTS` : `BOSS KNOCKED OUT! +${koBonus} PTS`,
      );
      this.triggerToast(`DEAN SLAYER! +${koBonus}`, 'gold');
      this.onBossKoCallback?.(this.runBossesDefeated, flawless);
    } else {
      const survivedBonus = Math.round(300 * skinMult);
      this.score += survivedBonus;
      soundEngine.playNewLeaderFanfare();
      this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 'gold', 20);
      this.triggerBanner(`FACE-OFF SURVIVED! +${survivedBonus} PTS`);
      this.triggerToast(`LECTURER RETREATS! +${survivedBonus}`, 'gold');
    }
    this.pushHud(true);
  }

  private handleObstacleHit(): void {
    if (this.bossFaceOff) this.bossHitsTakenThisFight += 1;
    this.hearts = Math.max(0, this.hearts - 1);
    this.raceHitSeq += 1;
    this.shakeTimer = 0.38;
    this.hitStopTimer = 0.055;
    this.coinCombo = 0;
    this.coinComboTimer = 0;
    soundEngine.playHit();
    this.spawnBurst(this.playerX, this.playerY + 0.9, 0, 'red', 14);

    if (this.hearts <= 0) {
      this.paused = false;
      this.phase = 'gameover';
      this.player.root.visible = true;
      this.lecturer.root.visible = true;
      if (this.lecturer.root.position.z > 5.0) {
        this.lecturer.root.position.set(this.playerX * 0.85, 0, 4.6);
      }
      soundEngine.stopMusic();
      soundEngine.playGameOver();
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.savePbGhostRecording();
        try {
          localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
        } catch {
          // ignore storage quota errors
        }
      }
      if (this.raceActive) {
        this.raceOnEliminated?.(this.score, this.coins, this.raceDistance);
      }
      this.onRunFinishedCallback?.({
        bestScore: this.bestScore,
        bankedCoins: this.bankedCoins,
        score: this.score,
        runCoins: this.coins,
        powerUpsUsed: this.powerUpsUsed,
        elapsedSeconds: Math.floor(this.elapsedSeconds),
        maxCombo: this.maxCombo,
        trotrosDodged: this.runTrotrosDodged,
        obstaclesDodged: this.runObstaclesDodged,
        giftsOpened: this.runGiftsOpened,
        closeCalls: this.closeCalls,
        bossesDefeated: this.runBossesDefeated,
        flawlessBossKos: this.runFlawlessBossKos,
        campusReached: this.currentCampus,
        selectedSkin: this.selectedSkin,
      });
      this.pushHud(true);
    } else {
      this.invulnTimer = 1.3;
      this.lecturerCloseTimer = 4.5;
      this.lecturer.root.visible = true;
      if (this.lecturer.root.position.z > 7.8) {
        this.lecturer.root.position.set(this.playerX * 0.85, 0, 7.8);
      }
      this.triggerToast('-1 HEART!', 'red');
      this.triggerBanner('WATCH OUT! LECTURER IS CLOSING IN!');
      this.pushHud(true);
    }
  }

  private handleCollectiblePickup(col: ActiveCollectible): void {
    const skinMult = getLoadoutScoreMultiplier(this.selectedCharacter, this.selectedOutfit);
    if (col.kind === 'coin') {
      const coinGain = this.activeEvent?.kind === 'night_mode' && Math.random() < 0.5 ? 2 : 1;
      this.coins += coinGain;
      this.bankedCoins += coinGain;
      if (this.coinComboTimer > 0) {
        this.coinCombo = Math.min(MAX_COIN_COMBO, this.coinCombo + 1);
      } else {
        this.coinCombo = 1;
      }
      this.coinComboTimer = COMBO_DECAY_SECONDS;
      if (this.coinCombo > this.maxCombo) this.maxCombo = this.coinCombo;
      const weatherCoinMult = this.weatherKind === 'rain' ? 1.25 : 1.0;
      const eventScoreMult = this.activeEvent?.kind === 'exam_rush' ? 2.0 : 1.0;
      const coinPts = Math.round(10 * this.coinCombo * skinMult * eventScoreMult * weatherCoinMult);
      this.score += coinPts;
      saveSkinSaveState({
        bankedCoins: this.bankedCoins,
        unlockedSkins: this.unlockedSkins,
        selectedSkin: this.selectedSkin,
      });
      if (this.coinCombo >= 2) {
        soundEngine.playComboPop(this.coinCombo);
        this.triggerToast(`+${coinPts} · x${this.coinCombo}`, 'gold');
      } else {
        soundEngine.playCoin();
        this.triggerToast(`+${coinPts}`, 'gold');
      }
      this.spawnBurst(LANE_X[col.lane], col.y, col.z, 'gold', this.coinCombo >= 3 ? 12 : 8);
    } else if (col.kind === 'past_questions') {
      const pts = Math.round(50 * skinMult);
      this.score += pts;
      soundEngine.playPastQuestions();
      this.spawnBurst(LANE_X[col.lane], col.y, col.z, 'green', 14);
      this.triggerToast(`PAST QUESTIONS +${pts}`, 'green');
    } else if (col.kind === 'pure_water') {
      soundEngine.playPureWater();
      this.spawnBurst(LANE_X[col.lane], col.y, col.z, 'blue', 14);
      if (this.hearts < 3) {
        this.hearts += 1;
        this.triggerToast('PURE WATER +1 LIFE', 'blue');
      } else {
        this.score += 25;
        this.triggerToast('PURE WATER +25', 'blue');
      }
    } else if (col.kind === 'gift_box') {
      // Extraordinary mystery gift surprise — unwraps right away!
      this.runGiftsOpened++;
      soundEngine.playGiftOpen();
      this.spawnBurst(LANE_X[col.lane], col.y, col.z, 'gold', 18);
      this.spawnBurst(LANE_X[col.lane], col.y, col.z, 'green', 14);
      this.shakeTimer = 0.2;
      this.hitStopTimer = 0.04;

      const roll = Math.random();
      if (roll < 0.14) {
        this.coins += 250;
        this.bankedCoins += 250;
        this.triggerToast('JACKPOT! +250 COINS', 'gold');
        this.triggerBanner('GIFT UNLOCKED: +250 COINS JACKPOT!');
      } else if (roll < 0.4) {
        this.coins += 120;
        this.bankedCoins += 120;
        this.triggerToast('GIFT: +120 COINS!', 'gold');
        this.triggerBanner('SURPRISE GIFT: +120 COINS!');
      } else if (roll < 0.6) {
        if (this.hearts < 3) {
          this.hearts += 1;
          this.coins += 80;
          this.bankedCoins += 80;
          this.triggerToast('GIFT: +1 LIFE & +80 COINS!', 'green');
          this.triggerBanner('SURPRISE GIFT: EXTRA LIFE + 80 COINS!');
        } else {
          this.coins += 180;
          this.bankedCoins += 180;
          this.triggerToast('GIFT: +180 COINS!', 'gold');
          this.triggerBanner('SURPRISE GIFT: +180 COINS!');
        }
      } else if (roll < 0.84) {
        const gifts: PowerUpKind[] = ['speed', 'magnet', 'freeze', 'shield', 'hoverboard'];
        const picked = gifts[Math.floor(Math.random() * gifts.length)];
        const label =
          picked === 'speed'
            ? 'SPEED BOOST'
            : picked === 'magnet'
              ? 'COIN MAGNET'
              : picked === 'shield'
                ? 'SHIELD BUBBLE'
                : picked === 'hoverboard'
                  ? 'HOVERBOARD'
                  : 'TIME FREEZE';
        this.coins += 50;
        this.bankedCoins += 50;
        if (this.heldPowerUps.length < MAX_HELD_POWERUPS) {
          this.heldPowerUps.push(picked);
          this.triggerToast(`GIFT: ${label} + 50`, 'blue');
          this.triggerBanner(`SURPRISE GIFT: ${label} & +50 COINS!`);
        } else {
          this.coins += 100;
          this.bankedCoins += 100;
          this.triggerToast('GIFT: +150 COINS!', 'gold');
          this.triggerBanner('SURPRISE GIFT: +150 COINS!');
        }
      } else {
        const bonusPts = Math.round(450 * skinMult);
        this.score += bonusPts;
        this.coins += 60;
        this.bankedCoins += 60;
        this.triggerToast(`GIFT: +${bonusPts} PTS!`, 'green');
        this.triggerBanner(`SURPRISE GIFT: +${bonusPts} PTS & +60 COINS!`);
      }
      saveSkinSaveState({
        bankedCoins: this.bankedCoins,
        unlockedSkins: this.unlockedSkins,
        selectedSkin: this.selectedSkin,
      });
    } else if (
      col.kind === 'energy_drink' ||
      col.kind === 'coin_magnet' ||
      col.kind === 'time_freeze' ||
      col.kind === 'shield' ||
      col.kind === 'hoverboard'
    ) {
      const powerKind: PowerUpKind =
        col.kind === 'energy_drink'
          ? 'speed'
          : col.kind === 'coin_magnet'
            ? 'magnet'
            : col.kind === 'shield'
              ? 'shield'
              : col.kind === 'hoverboard'
                ? 'hoverboard'
                : 'freeze';
      const label =
        powerKind === 'speed'
          ? 'SPEED BOOST'
          : powerKind === 'magnet'
            ? 'COIN MAGNET'
            : powerKind === 'shield'
              ? 'SHIELD BUBBLE'
              : powerKind === 'hoverboard'
                ? 'HOVERBOARD'
                : 'TIME FREEZE';
      const burstColor =
        powerKind === 'magnet' || powerKind === 'hoverboard'
          ? 'gold'
          : powerKind === 'shield'
            ? 'green'
            : 'blue';
      soundEngine.playPowerUpPickup();
      this.spawnBurst(LANE_X[col.lane], col.y, col.z, burstColor, 14);
      if (this.heldPowerUps.length < MAX_HELD_POWERUPS) {
        this.heldPowerUps.push(powerKind);
        const sameCount = this.heldPowerUps.filter((k) => k === powerKind).length;
        this.triggerToast(
          sameCount > 1 ? `${label} ×${sameCount}!` : `${label} READY!`,
          burstColor,
        );
        this.triggerBanner('DOUBLE-TAP TO ACTIVATE!');
      } else {
        this.score += 40;
        this.triggerToast(`BAG FULL · ${label} +40!`, burstColor);
      }
    }
    this.pushHud(true);
  }

  private animatePreviewStand(rig: CharacterRig, timeSec: number): void {
    const breath = Math.sin(timeSec * 2.3) * 0.014;
    const sway = Math.sin(timeSec * 1.1) * 0.04;
    rig.body.position.y = 0.88 + breath;
    rig.body.rotation.x = 0;
    rig.body.rotation.y = sway;
    rig.head.rotation.x = -0.02 + Math.sin(timeSec * 1.7) * 0.02;
    rig.head.rotation.y = Math.sin(timeSec * 0.85) * 0.075;

    rig.leftLeg.rotation.x = 0.03;
    rig.rightLeg.rotation.x = -0.03;
    if (rig.leftKnee) rig.leftKnee.rotation.x = 0;
    if (rig.rightKnee) rig.rightKnee.rotation.x = 0;

    rig.leftArm.rotation.x = Math.sin(timeSec * 1.6) * 0.04;
    rig.rightArm.rotation.x = -Math.sin(timeSec * 1.6) * 0.04;
  }

  private animateRunner(
    rig: CharacterRig,
    cycle: number,
    heightY: number,
    isSliding: boolean,
    isLecturer: boolean,
  ): void {
    if (isSliding) {
      rig.body.position.y = 0.42;
      rig.body.rotation.x = 1.02; // lean back low
      rig.body.rotation.y = 0;
      rig.leftLeg.rotation.x = -1.15;
      rig.rightLeg.rotation.x = -0.9;
      if (rig.leftKnee) rig.leftKnee.rotation.x = 0.25;
      if (rig.rightKnee) rig.rightKnee.rotation.x = 0.35;
      rig.leftArm.rotation.x = 0.72;
      rig.rightArm.rotation.x = 0.72;
      rig.head.rotation.x = -0.52;
      rig.head.rotation.y = 0;
      return;
    }

    if (heightY > 0.15) {
      // Airborne jump pose
      rig.body.position.y = 0.9;
      rig.body.rotation.x = 0.14;
      rig.body.rotation.y = 0;
      rig.leftLeg.rotation.x = -0.55;
      rig.rightLeg.rotation.x = 0.52;
      if (rig.leftKnee) rig.leftKnee.rotation.x = -0.85;
      if (rig.rightKnee) rig.rightKnee.rotation.x = -0.35;
      rig.leftArm.rotation.x = 0.92;
      rig.rightArm.rotation.x = -0.7;
      rig.head.rotation.x = -0.05;
      rig.head.rotation.y = 0;
      return;
    }

    // Crisp Pixar running stride: body bob, hip/shoulder twist, knee kick & opposite arm swing
    const s = Math.sin(cycle);
    const c = Math.cos(cycle);
    const bounce = Math.abs(c) * 0.095;
    rig.body.position.y = (isLecturer ? 1.0 : 0.88) + bounce;
    rig.body.rotation.x = isLecturer ? 0.18 : 0.15;
    rig.body.rotation.y = c * 0.08;
    rig.head.rotation.x = -0.08;
    rig.head.rotation.y = -c * 0.06;

    rig.leftLeg.rotation.x = s * 0.94;
    rig.rightLeg.rotation.x = -s * 0.94;

    if (rig.leftKnee) {
      rig.leftKnee.rotation.x = -Math.max(0, Math.sin(cycle + 0.8)) * 0.92;
    }
    if (rig.rightKnee) {
      rig.rightKnee.rotation.x = -Math.max(0, Math.sin(cycle + Math.PI + 0.8)) * 0.92;
    }

    if (isLecturer) {
      // Both arms swing naturally opposite to legs while carrying brown bag & books
      rig.leftArm.rotation.x = -s * 0.72;
      rig.rightArm.rotation.x = 0.25 + s * 0.78;
    } else {
      rig.leftArm.rotation.x = -s * 0.92;
      rig.rightArm.rotation.x = s * 0.92;
    }
  }

  private animateCampusProps(timeSec: number): void {
    this.skyUniforms.uTime.value = timeSec;
    this.propFrameToggle = !this.propFrameToggle;

    // Gentle sunlit golden dust drift (desktop only)
    if (!this.isMobile) {
      const dustAttr = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustAttr.count; i++) {
        let y = dustAttr.getY(i) + Math.sin(timeSec * 0.7 + i) * 0.0025;
        let z = dustAttr.getZ(i) + 0.03;
        if (z > 10) z = -38;
        if (y > 7.2) y = 0.8;
        if (y < 0.5) y = 6.5;
        dustAttr.setY(i, y);
        dustAttr.setZ(i, z);
      }
      dustAttr.needsUpdate = true;
    }

    const animateFlagsThisFrame = !this.isMobile || this.propFrameToggle;
    for (let ci = 0; ci < this.chunks.length; ci++) {
      const chunk = this.chunks[ci];
      if (animateFlagsThisFrame && chunk.z > -68 && chunk.z < 12) {
        for (const flag of chunk.flags) {
          const pos = flag.cloth.geometry.attributes.position as THREE.BufferAttribute;
          const base = flag.basePositions;
          for (let i = 0; i < pos.count; i++) {
            const x = base[i * 3];
            const y = base[i * 3 + 1];
            const factor = Math.max(0, x / 2.6);
            const wave = Math.sin(timeSec * 6.5 - x * 2.4 + y * 0.8) * 0.16 * factor;
            pos.setZ(i, wave);
          }
          pos.needsUpdate = true;
        }
      }

      if (this.isMobile && (chunk.z < -68 || chunk.z > 14)) {
        continue;
      }

      for (let pi = 0; pi < chunk.palmCrowns.length; pi++) {
        const crown = chunk.palmCrowns[pi];
        crown.rotation.z = Math.sin(timeSec * 1.45 + ci * 0.9 + pi * 1.3) * 0.055;
        crown.rotation.x = Math.cos(timeSec * 1.1 + ci * 0.6 + pi * 0.8) * 0.035;
      }

      for (const student of chunk.students) {
        const phase = (student.userData.bouncePhase as number) || 0;
        student.position.y = 0.14 + Math.abs(Math.sin(timeSec * 4.2 + phase)) * 0.08;
        const arm = student.userData.cheerArm as THREE.Mesh | undefined;
        if (arm) {
          arm.rotation.z = -0.55 + Math.sin(timeSec * 7 + phase) * 0.28;
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    const dxPlayer = this.playerX - this.prevBurstPlayerX;
    const dyPlayer = this.playerY - this.prevBurstPlayerY;
    this.prevBurstPlayerX = this.playerX;
    this.prevBurstPlayerY = this.playerY;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        this.particlePool.push(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }

      if (p.followPlayer) {
        p.mesh.position.x += dxPlayer;
        p.mesh.position.y += dyPlayer;
      }

      const grav = p.gravity ?? 14;
      p.vy -= grav * dt;

      if (p.drag) {
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy *= p.smoothBurst ? Math.exp(-p.drag * 0.45 * dt) : damp;
        p.vz *= damp;
      }

      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      if (p.spinX) p.mesh.rotation.x += p.spinX * dt;
      if (p.spinY) p.mesh.rotation.y += p.spinY * dt;

      if (p.smoothBurst) {
        const t = 1 - p.life / p.maxLife; // 0 -> 1
        const peak = p.peakScale ?? 1.15;
        // Fast pop-in to peakScale, then smooth cubic taper to zero
        const scale =
          t < 0.18
            ? THREE.MathUtils.lerp(0.35, peak, t / 0.18)
            : Math.max(0.03, peak * Math.pow(1 - (t - 0.18) / 0.82, 1.6));
        p.mesh.scale.setScalar(scale);
      } else {
        const scale = Math.max(0.05, p.life / p.maxLife);
        p.mesh.scale.setScalar(scale);
      }
    }

    // Animate radial power-up shockwave rings & energy domes
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      if (sw.age < sw.delay) {
        sw.mesh.visible = false;
        if (sw.trackX) sw.mesh.position.x = this.playerX;
        continue;
      }

      const activeAge = sw.age - sw.delay;
      if (activeAge >= sw.duration) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }

      sw.mesh.visible = true;
      const t = activeAge / sw.duration;
      const easeOutCubic = 1 - Math.pow(1 - t, 3);
      const scale = THREE.MathUtils.lerp(sw.startScale, sw.endScale, easeOutCubic);
      sw.mesh.scale.setScalar(scale);
      sw.mat.opacity = sw.startOpacity * Math.pow(1 - t, 1.85);

      if (sw.trackX) sw.mesh.position.x = this.playerX;
      const baseY = sw.followPlayerY ? this.playerY : this.playerY * 0.15;
      sw.mesh.position.y = baseY + sw.yOffset + activeAge * sw.riseSpeed;
    }
  }

  private updateDayNightCycle(cycleSec: number): void {
    // 4 keyframes looping across DAY_CYCLE_DURATION (96s):
    // 0: Golden Hour -> 1: Sunset -> 2: Starlit Night -> 3: Crisp Morning
    const keyframes = [
      {
        label: 'Golden Hour',
        zenith: 0x3b82f6,
        mid: 0x8ed1fc,
        horizon: 0xfde2b8,
        ground: 0xd9ad82,
        sunColor: 0xffe09c,
        hemiSky: 0xc2e2ff,
        hemiGround: 0x9c6d48,
        hemiInt: 1.22,
        sunInt: 2.55,
        rimInt: 0.92,
        nightMix: 0.0,
        lampGlow: 0.35,
        sunPos: [18, 17, -14],
        exposure: 1.18,
      },
      {
        label: 'Sunset',
        zenith: 0x263870,
        mid: 0xa64e70,
        horizon: 0xffa066,
        ground: 0x7d453a,
        sunColor: 0xff9a57,
        hemiSky: 0xe6938c,
        hemiGround: 0x5c3c34,
        hemiInt: 0.96,
        sunInt: 2.05,
        rimInt: 1.12,
        nightMix: 0.28,
        lampGlow: 1.35,
        sunPos: [20, 6.5, -18],
        exposure: 1.1,
      },
      {
        label: 'Night',
        zenith: 0x0b1630,
        mid: 0x162952,
        horizon: 0x253b6e,
        ground: 0x131d36,
        sunColor: 0xdbeafe,
        hemiSky: 0x4c6fb8,
        hemiGround: 0x243047,
        hemiInt: 0.72,
        sunInt: 1.1,
        rimInt: 0.65,
        nightMix: 1.0,
        lampGlow: 2.6,
        sunPos: [-16, 15, -16],
        exposure: 1.02,
      },
      {
        label: 'Morning',
        zenith: 0x2563eb,
        mid: 0x7dd3fc,
        horizon: 0xf0f9ff,
        ground: 0xa8c0d4,
        sunColor: 0xfff8dc,
        hemiSky: 0xe0f2fe,
        hemiGround: 0x8d7f6c,
        hemiInt: 1.28,
        sunInt: 2.48,
        rimInt: 0.85,
        nightMix: 0.0,
        lampGlow: 0.25,
        sunPos: [-18, 16, -12],
        exposure: 1.18,
      },
    ];

    const u = ((cycleSec % DAY_CYCLE_DURATION) / DAY_CYCLE_DURATION) * keyframes.length;
    const i0 = Math.floor(u) % keyframes.length;
    const i1 = (i0 + 1) % keyframes.length;
    const t = u - Math.floor(u);
    const s = t * t * (3 - 2 * t);
    const a = keyframes[i0];
    const b = keyframes[i1];

    const lerpHex = (target: THREE.Color, c0: number, c1: number) => {
      _tmpColorA.setHex(c0);
      _tmpColorB.setHex(c1);
      target.copy(_tmpColorA).lerp(_tmpColorB, s);
    };

    lerpHex(this.skyUniforms.uZenith.value, a.zenith, b.zenith);
    lerpHex(this.skyUniforms.uMidSky.value, a.mid, b.mid);
    lerpHex(this.skyUniforms.uHorizon.value, a.horizon, b.horizon);
    lerpHex(this.skyUniforms.uGroundHaze.value, a.ground, b.ground);
    lerpHex(this.skyUniforms.uSunColor.value, a.sunColor, b.sunColor);

    this.bgColorRef.copy(this.skyUniforms.uHorizon.value);
    this.fogRef.color.copy(this.skyUniforms.uHorizon.value);

    lerpHex(this.hemiLight.color, a.hemiSky, b.hemiSky);
    lerpHex(this.hemiLight.groundColor, a.hemiGround, b.hemiGround);
    const mobileLightBoost = this.isMobile ? 1.44 : 1.05;
    this.hemiLight.intensity = THREE.MathUtils.lerp(a.hemiInt, b.hemiInt, s) * mobileLightBoost;

    lerpHex(this.sunLight.color, a.sunColor, b.sunColor);
    this.sunLight.intensity = THREE.MathUtils.lerp(a.sunInt, b.sunInt, s) * (this.isMobile ? 1.24 : 1.05);
    this.sunLight.position.set(
      THREE.MathUtils.lerp(a.sunPos[0], b.sunPos[0], s),
      THREE.MathUtils.lerp(a.sunPos[1], b.sunPos[1], s),
      THREE.MathUtils.lerp(a.sunPos[2], b.sunPos[2], s),
    );
    this.skyUniforms.uSunDir.value.copy(this.sunLight.position).normalize();

    this.rimLight.intensity = THREE.MathUtils.lerp(a.rimInt, b.rimInt, s);
    this.skyUniforms.uNightMix.value = THREE.MathUtils.lerp(a.nightMix, b.nightMix, s);
    this.renderer.toneMappingExposure =
      THREE.MathUtils.lerp(a.exposure, b.exposure, s) + (this.isMobile ? 0.24 : 0.08);

    // Override toward rich tropical twilight when Night Mode event is active
    const nm = this.nightEventBlend;
    if (nm > 0.005) {
      _tmpColorA.setHex(0x020617);
      this.skyUniforms.uZenith.value.lerp(_tmpColorA, nm * 0.88);
      _tmpColorA.setHex(0x0f172a);
      this.skyUniforms.uMidSky.value.lerp(_tmpColorA, nm * 0.85);
      _tmpColorA.setHex(0x1e293b);
      this.skyUniforms.uHorizon.value.lerp(_tmpColorA, nm * 0.82);
      _tmpColorA.setHex(0x0f172a);
      this.skyUniforms.uGroundHaze.value.lerp(_tmpColorA, nm * 0.8);
      this.skyUniforms.uNightMix.value = Math.max(this.skyUniforms.uNightMix.value, nm);
      this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, 0.72, nm * 0.85);
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 0.56, nm * 0.82);
    }

    const lampGlow = Math.max(THREE.MathUtils.lerp(a.lampGlow, b.lampGlow, s), nm * 3.1);
    for (let i = 0; i < this.streetLampBulbMats.length; i++) {
      this.streetLampBulbMats[i].emissiveIntensity = lampGlow;
    }

    // Blend sky, fog, and lighting smoothly with active Tropical Rain / Harmattan storm
    const rInt = this.rainIntensity;
    const hInt = this.harmattanIntensity;
    const flash = this.lightningFlash;

    if (rInt > 0.002) {
      _tmpColorA.setHex(0x1b2b3d);
      this.skyUniforms.uZenith.value.lerp(_tmpColorA, rInt * 0.78);
      _tmpColorA.setHex(0x364d63);
      this.skyUniforms.uMidSky.value.lerp(_tmpColorA, rInt * 0.76);
      _tmpColorA.setHex(0x6d8296);
      this.skyUniforms.uHorizon.value.lerp(_tmpColorA, rInt * 0.74);
      _tmpColorA.setHex(0x465361);
      this.skyUniforms.uGroundHaze.value.lerp(_tmpColorA, rInt * 0.72);
      _tmpColorA.setHex(0xa8c4de);
      this.sunLight.color.lerp(_tmpColorA, rInt * 0.65);
      _tmpColorA.setHex(0x8faac4);
      this.hemiLight.color.lerp(_tmpColorA, rInt * 0.6);
      this.sunLight.intensity *= 1 - rInt * 0.42;
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 0.86, rInt * 0.65);
      this.rimLight.intensity *= 1 - rInt * 0.35;
      this.renderer.toneMappingExposure -= rInt * 0.08;
    }

    if (hInt > 0.002) {
      _tmpColorA.setHex(0x8d6947);
      this.skyUniforms.uZenith.value.lerp(_tmpColorA, hInt * 0.8);
      _tmpColorA.setHex(0xb88b5a);
      this.skyUniforms.uMidSky.value.lerp(_tmpColorA, hInt * 0.82);
      _tmpColorA.setHex(0xd8a96f);
      this.skyUniforms.uHorizon.value.lerp(_tmpColorA, hInt * 0.85);
      _tmpColorA.setHex(0xb2814c);
      this.skyUniforms.uGroundHaze.value.lerp(_tmpColorA, hInt * 0.8);
      _tmpColorA.setHex(0xf2c58a);
      this.sunLight.color.lerp(_tmpColorA, hInt * 0.75);
      _tmpColorA.setHex(0xd9b382);
      this.hemiLight.color.lerp(_tmpColorA, hInt * 0.7);
      _tmpColorA.setHex(0x7c5732);
      this.hemiLight.groundColor.lerp(_tmpColorA, hInt * 0.7);
      this.sunLight.intensity *= 1 - hInt * 0.28;
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 0.96, hInt * 0.55);
      this.renderer.toneMappingExposure -= hInt * 0.04;
    }

    if (flash > 0.01) {
      _tmpColorA.setHex(0xe2eeff);
      this.skyUniforms.uZenith.value.lerp(_tmpColorA, flash * 0.55);
      this.skyUniforms.uMidSky.value.lerp(_tmpColorA, flash * 0.5);
      this.skyUniforms.uHorizon.value.lerp(_tmpColorA, flash * 0.42);
      this.hemiLight.intensity += flash * 1.1;
      this.renderer.toneMappingExposure += flash * 0.16;
    }

    this.bgColorRef.copy(this.skyUniforms.uHorizon.value);
    this.fogRef.color.copy(this.skyUniforms.uHorizon.value);
    const fogNear = 44 - rInt * 16 - hInt * 20;
    const fogFar = 134 - rInt * 36 - hInt * 46;
    this.fogRef.near = Math.max(22, fogNear);
    this.fogRef.far = Math.max(76, fogFar);

    const dustMat = this.dustPoints.material as THREE.PointsMaterial;
    dustMat.opacity = Math.max(0.06, 0.45 * (1 - rInt * 0.9 - hInt * 0.55));

    this.timeOfDayLabel = s < 0.5 ? a.label : b.label;
  }

  private initWeatherSystems(): void {
    // Procedural soft circular droplet texture for road splashes
    const dropCanvas = document.createElement('canvas');
    dropCanvas.width = 32;
    dropCanvas.height = 32;
    const dctx = dropCanvas.getContext('2d');
    if (dctx) {
      const grad = dctx.createRadialGradient(16, 16, 2, 16, 16, 15);
      grad.addColorStop(0, 'rgba(225, 244, 255, 1)');
      grad.addColorStop(0.45, 'rgba(186, 224, 255, 0.72)');
      grad.addColorStop(1, 'rgba(186, 224, 255, 0)');
      dctx.fillStyle = grad;
      dctx.fillRect(0, 0, 32, 32);
    }
    this.rainDropTex = new THREE.CanvasTexture(dropCanvas);
    this.rainDropTex.colorSpace = THREE.SRGBColorSpace;

    // Procedural wispy dust puff texture for Harmattan sand clouds
    const dustCanvas = document.createElement('canvas');
    dustCanvas.width = 64;
    dustCanvas.height = 64;
    const hctx = dustCanvas.getContext('2d');
    if (hctx) {
      const grad = hctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      grad.addColorStop(0, 'rgba(235, 192, 134, 0.92)');
      grad.addColorStop(0.5, 'rgba(216, 166, 104, 0.42)');
      grad.addColorStop(1, 'rgba(216, 166, 104, 0)');
      hctx.fillStyle = grad;
      hctx.fillRect(0, 0, 64, 64);
    }
    this.harmattanDustTex = new THREE.CanvasTexture(dustCanvas);
    this.harmattanDustTex.colorSpace = THREE.SRGBColorSpace;

    // 1. Tropical Rain angled falling streaks (single draw call)
    const rainCount = this.isMobile ? 160 : 460;
    const rainPositions = new Float32Array(rainCount * 2 * 3);
    this.rainBaseX = new Float32Array(rainCount);
    this.rainBaseY = new Float32Array(rainCount);
    this.rainBaseZ = new Float32Array(rainCount);
    this.rainSpeeds = new Float32Array(rainCount);
    this.rainLengths = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      this.rainBaseX[i] = (Math.random() - 0.5) * 28;
      this.rainBaseY[i] = Math.random() * 19 + 0.4;
      this.rainBaseZ[i] = -Math.random() * 44 + 8;
      this.rainSpeeds[i] = 32 + Math.random() * 14;
      this.rainLengths[i] = 1.05 + Math.random() * 0.95;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    this.rainLineMat = new THREE.LineBasicMaterial({
      color: 0xcbe8ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainLineMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // 2. Road-level Rain Splashes
    const splashCount = this.isMobile ? 40 : 110;
    const splashPositions = new Float32Array(splashCount * 3);
    this.rainSplashVel = new Float32Array(splashCount);
    for (let i = 0; i < splashCount; i++) {
      splashPositions[i * 3] = (Math.random() - 0.5) * 14;
      splashPositions[i * 3 + 1] = 0.05 + Math.random() * 0.42;
      splashPositions[i * 3 + 2] = -Math.random() * 32 + 5;
      this.rainSplashVel[i] = 1.2 + Math.random() * 1.4;
    }
    const splashGeo = new THREE.BufferGeometry();
    splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPositions, 3));
    this.rainSplashMat = new THREE.PointsMaterial({
      color: 0xdff2ff,
      map: this.rainDropTex,
      size: 0.24,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainSplashes = new THREE.Points(splashGeo, this.rainSplashMat);
    this.rainSplashes.frustumCulled = false;
    this.rainSplashes.visible = false;
    this.scene.add(this.rainSplashes);

    // 3. Harmattan Swirling Dust Clouds
    const harmattanCount = this.isMobile ? 100 : 300;
    const hPositions = new Float32Array(harmattanCount * 3);
    this.harmattanVel = new Float32Array(harmattanCount);
    for (let i = 0; i < harmattanCount; i++) {
      hPositions[i * 3] = (Math.random() - 0.5) * 28;
      hPositions[i * 3 + 1] = 0.35 + Math.random() * 7.8;
      hPositions[i * 3 + 2] = -Math.random() * 44 + 8;
      this.harmattanVel[i] = 10 + Math.random() * 9;
    }
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPositions, 3));
    this.harmattanPointMat = new THREE.PointsMaterial({
      color: 0xe6b475,
      map: this.harmattanDustTex,
      size: 0.62,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.harmattanPoints = new THREE.Points(hGeo, this.harmattanPointMat);
    this.harmattanPoints.frustumCulled = false;
    this.harmattanPoints.visible = false;
    this.scene.add(this.harmattanPoints);

    // 4. Harmattan Horizontal Cross-Wind Dust Streaks
    const streakCount = this.isMobile ? 45 : 110;
    const sPositions = new Float32Array(streakCount * 2 * 3);
    this.harmattanStreakSpeeds = new Float32Array(streakCount);
    this.harmattanStreakLen = new Float32Array(streakCount);
    for (let i = 0; i < streakCount; i++) {
      const x = (Math.random() - 0.5) * 28;
      const y = 0.4 + Math.random() * 6.4;
      const z = -Math.random() * 38 + 6;
      const len = 1.6 + Math.random() * 2.1;
      sPositions[i * 6] = x;
      sPositions[i * 6 + 1] = y;
      sPositions[i * 6 + 2] = z;
      sPositions[i * 6 + 3] = x - len;
      sPositions[i * 6 + 4] = y + 0.08;
      sPositions[i * 6 + 5] = z;
      this.harmattanStreakSpeeds[i] = 19 + Math.random() * 14;
      this.harmattanStreakLen[i] = len;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPositions, 3));
    this.harmattanStreakMat = new THREE.LineBasicMaterial({
      color: 0xf0c994,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.harmattanStreaks = new THREE.LineSegments(sGeo, this.harmattanStreakMat);
    this.harmattanStreaks.frustumCulled = false;
    this.harmattanStreaks.visible = false;
    this.scene.add(this.harmattanStreaks);
  }

  private updateWeather(dt: number, roadSpeed: number, timeSec: number): void {
    this.weatherTime = (this.weatherTime + dt) % WEATHER_CYCLE_DURATION;
    let nextWeather: WeatherKind = 'clear';
    if (this.weatherTime >= 18 && this.weatherTime < 46) {
      nextWeather = 'rain';
    } else if (this.weatherTime >= 64) {
      nextWeather = 'harmattan';
    }

    if (nextWeather !== this.weatherKind) {
      this.weatherKind = nextWeather;
      if (nextWeather === 'rain') {
        this.triggerBanner('TROPICAL RAIN ROLLING IN!');
        this.lightningTimer = 3.5 + Math.random() * 4.0;
      } else if (nextWeather === 'harmattan') {
        this.triggerBanner('HARMATTAN DUST STORM!');
      } else {
        this.triggerBanner('SKIES CLEARING UP!');
      }
      this.pushHud(true);
    }

    const rainTarget = this.weatherKind === 'rain' ? 1 : 0;
    const harmattanTarget = this.weatherKind === 'harmattan' ? 1 : 0;
    this.rainIntensity = THREE.MathUtils.damp(this.rainIntensity, rainTarget, 0.85, dt);
    this.harmattanIntensity = THREE.MathUtils.damp(this.harmattanIntensity, harmattanTarget, 0.75, dt);

    // Subtle distant lightning pulse during heavy tropical downpour
    if (this.lightningFlash > 0.001) {
      this.lightningFlash *= Math.exp(-8.5 * dt);
    } else {
      this.lightningFlash = 0;
    }
    if (this.rainIntensity > 0.65) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.78;
        this.lightningTimer = 5.5 + Math.random() * 6.0;
      }
    }

    this.updateWeatherParticles(dt, roadSpeed, timeSec);
  }

  private applyWeatherVisibility(): void {
    const showRain = this.rainIntensity > 0.01;
    const showHarmattan = this.harmattanIntensity > 0.01;
    this.rainLines.visible = showRain;
    this.rainSplashes.visible = showRain;
    this.harmattanPoints.visible = showHarmattan;
    this.harmattanStreaks.visible = showHarmattan;
    this.rainLineMat.opacity = 0.56 * this.rainIntensity;
    this.rainSplashMat.opacity = 0.64 * this.rainIntensity;
    this.harmattanPointMat.opacity = 0.44 * this.harmattanIntensity;
    this.harmattanStreakMat.opacity = 0.28 * this.harmattanIntensity;
  }

  private updateWeatherParticles(dt: number, roadSpeed: number, timeSec: number): void {
    this.applyWeatherVisibility();
    const px = this.playerX;

    if (this.rainIntensity > 0.01) {
      const rAttr = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      const rArr = rAttr.array as Float32Array;
      const count = this.rainBaseX.length;
      const windX = -5.4;
      const sweepZ = roadSpeed * 0.42;
      for (let i = 0; i < count; i++) {
        const vy = this.rainSpeeds[i];
        let x = this.rainBaseX[i] + windX * dt;
        let y = this.rainBaseY[i] - vy * dt;
        let z = this.rainBaseZ[i] + sweepZ * dt;

        if (y < 0) {
          y = 14 + Math.random() * 5.5;
          x = px + (Math.random() - 0.5) * 26;
          z = -Math.random() * 44 + 8;
        }
        if (x < px - 15) x += 30;
        if (z > 9) z = -38 - Math.random() * 8;

        this.rainBaseX[i] = x;
        this.rainBaseY[i] = y;
        this.rainBaseZ[i] = z;

        const len = this.rainLengths[i];
        const idx = i * 6;
        rArr[idx] = x;
        rArr[idx + 1] = y;
        rArr[idx + 2] = z;
        rArr[idx + 3] = x + windX * 0.025 * len;
        rArr[idx + 4] = y + len;
        rArr[idx + 5] = z - 0.16 * len;
      }
      rAttr.needsUpdate = true;

      const sAttr = this.rainSplashes.geometry.attributes.position as THREE.BufferAttribute;
      const sArr = sAttr.array as Float32Array;
      for (let i = 0; i < sAttr.count; i++) {
        const idx = i * 3;
        let x = sArr[idx];
        let y = sArr[idx + 1] + this.rainSplashVel[i] * dt;
        let z = sArr[idx + 2] + roadSpeed * 0.68 * dt;
        this.rainSplashVel[i] -= 7.8 * dt;
        if (y < 0.04 || z > 6) {
          x = px + (Math.random() - 0.5) * 14;
          y = 0.06;
          z = -Math.random() * 32 + 4;
          this.rainSplashVel[i] = 1.6 + Math.random() * 1.4;
        }
        sArr[idx] = x;
        sArr[idx + 1] = y;
        sArr[idx + 2] = z;
      }
      sAttr.needsUpdate = true;
    }

    if (this.harmattanIntensity > 0.01) {
      const hAttr = this.harmattanPoints.geometry.attributes.position as THREE.BufferAttribute;
      const hArr = hAttr.array as Float32Array;
      for (let i = 0; i < hAttr.count; i++) {
        const idx = i * 3;
        let x = hArr[idx] + this.harmattanVel[i] * dt;
        let y = hArr[idx + 1] + Math.sin(timeSec * 2.2 + i * 0.7) * 0.9 * dt;
        let z = hArr[idx + 2] + roadSpeed * 0.48 * dt;
        if (x > px + 16 || z > 9) {
          x = px - 15 - Math.random() * 4;
          y = 0.35 + Math.random() * 7.6;
          z = -Math.random() * 42 + 6;
        }
        if (y < 0.25) y = 0.35;
        if (y > 8.6) y = 7.8;
        hArr[idx] = x;
        hArr[idx + 1] = y;
        hArr[idx + 2] = z;
      }
      hAttr.needsUpdate = true;

      const wsAttr = this.harmattanStreaks.geometry.attributes.position as THREE.BufferAttribute;
      const wsArr = wsAttr.array as Float32Array;
      for (let i = 0; i < this.harmattanStreakSpeeds.length; i++) {
        const idx = i * 6;
        let x = wsArr[idx] + this.harmattanStreakSpeeds[i] * dt;
        let y = wsArr[idx + 1];
        let z = wsArr[idx + 2] + roadSpeed * 0.55 * dt;
        if (x > px + 18 || z > 8) {
          x = px - 16 - Math.random() * 6;
          y = 0.45 + Math.random() * 6.2;
          z = -Math.random() * 36 + 5;
        }
        const len = this.harmattanStreakLen[i];
        wsArr[idx] = x;
        wsArr[idx + 1] = y;
        wsArr[idx + 2] = z;
        wsArr[idx + 3] = x - len;
        wsArr[idx + 4] = y + 0.08;
        wsArr[idx + 5] = z - 0.1;
      }
      wsAttr.needsUpdate = true;
    }
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    const minHudMs = this.isMobile ? 140 : 85;
    if (!force && now - this.lastHudPushTime < minHudMs) return;
    this.lastHudPushTime = now;

    const toast = this.pendingToast;
    this.pendingToast = null;
    const bossFlash = this.pendingFlash;
    this.pendingFlash = null;

    this.onHudUpdate({
      phase: this.phase,
      paused: this.paused,
      score: this.score,
      coins: this.coins,
      bankedCoins: this.bankedCoins,
      selectedSkin: this.selectedSkin,
      characterId: this.selectedCharacter,
      outfitId: this.selectedOutfit,
      unlockedSkins: this.unlockedSkins,
      hearts: this.hearts,
      speedLevel: this.speedLevel,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      bestScore: Math.max(this.bestScore, this.score),
      currentCampus: this.currentCampus,
      eventBanner: this.eventBanner,
      activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
      bossFlash,
      raceTargetDistance: this.raceActive ? this.raceTargetDistance : null,
      raceProgressMeters: this.raceActive ? Math.floor(this.raceDistance) : 0,
      closeCalls: this.closeCalls,
      spectateTargetName:
        this.raceActive && this.phase === 'gameover' && this.spectateTargetId
          ? this.remoteRunners.get(this.spectateTargetId)?.name ?? null
          : null,
      canSpectate:
        this.raceActive &&
        this.phase === 'gameover' &&
        Array.from(this.remoteRunners.values()).some((r) => r.alive),
      pickupToast: toast,
      heldPowerUps: [...this.heldPowerUps],
      activePowerUps: [
        ...(this.activeSpeed
          ? [
              {
                kind: 'speed' as PowerUpKind,
                remaining: Math.max(0, this.activeSpeed.remaining),
                duration: this.activeSpeed.duration,
                charges: this.activeSpeed.charges,
                maxCharges: SPEED_BOOST_MAX_CHARGES,
              },
            ]
          : []),
        ...(this.activeMagnet
          ? [
              {
                kind: 'magnet' as PowerUpKind,
                remaining: Math.max(0, this.activeMagnet.remaining),
                duration: this.activeMagnet.duration,
              },
            ]
          : []),
        ...(this.activeFreeze
          ? [
              {
                kind: 'freeze' as PowerUpKind,
                remaining: Math.max(0, this.activeFreeze.remaining),
                duration: this.activeFreeze.duration,
              },
            ]
          : []),
        ...(this.activeShield
          ? [
              {
                kind: 'shield' as PowerUpKind,
                remaining: Math.max(0, this.activeShield.remaining),
                duration: this.activeShield.duration,
              },
            ]
          : []),
        ...(this.activeHoverboard
          ? [
              {
                kind: 'hoverboard' as PowerUpKind,
                remaining: Math.max(0, this.activeHoverboard.remaining),
                duration: this.activeHoverboard.duration,
              },
            ]
          : []),
      ],
      coinCombo: this.coinCombo,
      maxCombo: this.maxCombo,
      timeOfDayLabel: this.timeOfDayLabel,
      weatherLabel:
        this.weatherKind === 'rain'
          ? 'Tropical Rain'
          : this.weatherKind === 'harmattan'
            ? 'Harmattan'
            : 'Clear',
      weatherKind: this.weatherKind,
    });
  }

  private onResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    const maxPixelRatio = this.isSoftwareGl ? 1 : this.isMobile ? this.mobilePixelRatioCap : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
  }

  private initPbGhostForRun(): void {
    this.clearPbGhost();
    if (this.raceActive) return;
    try {
      const raw = localStorage.getItem(PB_GHOST_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed) || parsed.length < 4) return;
      const valid: GhostSample[] = [];
      for (const item of parsed) {
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as GhostSample).t === 'number' &&
          typeof (item as GhostSample).x === 'number' &&
          typeof (item as GhostSample).y === 'number'
        ) {
          valid.push({
            t: (item as GhostSample).t,
            x: (item as GhostSample).x,
            y: (item as GhostSample).y,
            s: (item as GhostSample).s === 1 ? 1 : 0,
          });
        }
      }
      if (valid.length < 4) return;
      this.pbGhostSamples = valid;
      const rig = createPlayerRig(this.textures, this.selectedCharacter, this.selectedOutfit);
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          const cloned = mats.map((m) => {
            const cm = m.clone() as THREE.MeshStandardMaterial;
            cm.transparent = true;
            cm.opacity = 0.42;
            cm.depthWrite = false;
            if ('color' in cm && cm.color) {
              cm.color.lerp(new THREE.Color(0x22d3ee), 0.55);
            }
            if ('emissive' in cm && cm.emissive) {
              cm.emissive.setHex(0x0891b2);
              cm.emissiveIntensity = 0.45;
            }
            return cm;
          });
          obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });
      // Floating "YOUR BEST" label sprite
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(8, 47, 73, 0.82)';
        ctx.beginPath();
        ctx.roundRect(14, 10, 228, 44, 14);
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.font = '800 24px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = '#a5f3fc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('YOUR BEST', 128, 33);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const spMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(spMat);
      sprite.position.set(0, 2.55, 0);
      sprite.scale.set(1.9, 0.48, 1);
      rig.root.add(sprite);
      rig.root.position.set(0, 0, -1.6);
      this.scene.add(rig.root);
      this.pbGhostRig = rig;
      this.pbGhostLabelSprite = sprite;
      this.pbGhostLabelTex = tex;
    } catch {
      // Ignore malformed saved ghost
    }
  }

  private savePbGhostRecording(): void {
    if (this.raceActive || this.ghostSamplesRecording.length < 4) return;
    try {
      localStorage.setItem(PB_GHOST_KEY, JSON.stringify(this.ghostSamplesRecording));
    } catch {
      // Ignore storage quota issues
    }
  }

  private updatePbGhostPlayback(timeSec: number): void {
    const rig = this.pbGhostRig;
    const samples = this.pbGhostSamples;
    if (!rig || samples.length < 2) return;
    const last = samples[samples.length - 1];
    if (this.bossFaceOff || this.elapsedSeconds > last.t) {
      rig.root.visible = false;
      return;
    }
    rig.root.visible = true;
    const t = this.elapsedSeconds;
    const approxIdx = Math.min(
      samples.length - 2,
      Math.max(0, Math.floor(t / GHOST_SAMPLE_INTERVAL)),
    );
    let idx = approxIdx;
    while (idx < samples.length - 2 && samples[idx + 1].t < t) idx++;
    while (idx > 0 && samples[idx].t > t) idx--;
    const a = samples[idx];
    const b = samples[Math.min(samples.length - 1, idx + 1)];
    const span = Math.max(0.001, b.t - a.t);
    const alpha = THREE.MathUtils.clamp((t - a.t) / span, 0, 1);
    const gx = THREE.MathUtils.lerp(a.x, b.x, alpha);
    const gy = THREE.MathUtils.lerp(a.y, b.y, alpha);
    const gz = -1.55 + Math.sin(timeSec * 2.2) * 0.14;
    rig.root.position.set(gx, gy, gz);
    this.animateRunner(rig, this.runCycle * 1.02, gy, a.s === 1, false);
  }

  private clearPbGhost(): void {
    if (this.pbGhostRig) {
      this.scene.remove(this.pbGhostRig.root);
      disposeObject3D(this.pbGhostRig.root);
      this.pbGhostRig = null;
    }
    if (this.pbGhostLabelTex) {
      this.pbGhostLabelTex.dispose();
      this.pbGhostLabelTex = null;
    }
    this.pbGhostLabelSprite = null;
    this.pbGhostSamples = [];
  }

  public dispose(): void {
    this.clearPbGhost();
    for (const pad of this.jumpPads) {
      this.scene.remove(pad.mesh);
      disposeObject3D(pad.mesh);
    }
    this.jumpPads = [];
    for (const arch of this.feverArches) {
      this.scene.remove(arch.mesh);
      disposeObject3D(arch.mesh);
    }
    this.feverArches = [];
    this.disposed = true;
    soundEngine.stopMusic();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    if (this.orientationTimer !== null) {
      window.clearTimeout(this.orientationTimer);
      this.orientationTimer = null;
    }
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('orientationchange', this.handleOrientationChangeBound);
    window.visualViewport?.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityChangeBound);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('touchstart', this.handleTouchStartBound);
    canvas.removeEventListener('touchmove', this.handleTouchMoveBound);
    canvas.removeEventListener('touchend', this.handleTouchEndBound);
    canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    canvas.removeEventListener('pointerup', this.handlePointerUpBound);
    canvas.removeEventListener('webglcontextlost', this.handleContextLostBound);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    for (const g of this.campusGates) {
      g.tex.dispose();
    }
    this.campusGates = [];
    for (const set of this.zoneSignMaterials.values()) {
      set.leftTex.dispose();
      set.leftMat.dispose();
      set.rightTex.dispose();
      set.rightMat.dispose();
    }
    this.zoneSignMaterials.clear();
    for (const mat of this.defaultSignMaterials) {
      mat.dispose();
    }
    this.defaultSignMaterials = [];
    this.clearRemoteRunners();
    for (const sw of this.shockwaves) {
      sw.mat.dispose();
    }
    this.shockwaves = [];
    this.particleGeo.dispose();
    this.shockwaveRingGeo.dispose();
    this.shockwaveTorusGeo.dispose();
    this.shockwaveDomeGeo.dispose();
    this.goldPartMat.dispose();
    this.greenPartMat.dispose();
    this.bluePartMat.dispose();
    this.redPartMat.dispose();
    this.cyanSparkMat.dispose();
    this.limeSparkMat.dispose();
    this.goldSparkMat.dispose();
    this.roseSparkMat.dispose();
    this.iceSparkMat.dispose();
    this.whiteSparkMat.dispose();
    this.dustPoints.geometry.dispose();
    (this.dustPoints.material as THREE.Material).dispose();
    this.rainLines.geometry.dispose();
    this.rainLineMat.dispose();
    this.rainSplashes.geometry.dispose();
    this.rainSplashMat.dispose();
    this.rainDropTex.dispose();
    this.harmattanPoints.geometry.dispose();
    this.harmattanPointMat.dispose();
    this.harmattanDustTex.dispose();
    this.harmattanStreaks.geometry.dispose();
    this.harmattanStreakMat.dispose();
    this.textures.dispose();
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
