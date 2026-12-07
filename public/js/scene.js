import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getBoard, TILE_TYPES } from './boardData.js';
import { gamepad } from './gamepad.js';
import { sfx } from './audio.js';
import { getPBRTextures } from './minigameTextures.js';
import { createGem3D, createCoin3D, createHeroHat3D } from './minigameModels.js';

// ==================== PROCEDURAL TEXTURES ====================
function createTileLabelTexture(text, hexColor, bgHex = '#0d1226') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hexColor;
  ctx.lineWidth = 14;
  ctx.shadowColor = hexColor;
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = hexColor;
  ctx.font = '900 84px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = 24;
  ctx.fillText(text, 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDiceFaceTexture(value, accentHex = '#00e5ff', skin = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const bgHex = skin?.bg || '#0d142c';
  const borderHex = skin?.border || accentHex;
  const pipHex = skin?.pip || '#ffffff';

  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 165);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#050814');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 16;
  ctx.shadowColor = borderHex;
  ctx.shadowBlur = 20;
  ctx.strokeRect(14, 14, 228, 228);

  // Subtle metallic corner accents
  ctx.fillStyle = borderHex;
  for (const [cx, cy] of [[28, 28], [228, 28], [28, 228], [228, 228]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const pipMap = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]]
  };

  ctx.fillStyle = pipHex;
  ctx.shadowColor = borderHex;
  ctx.shadowBlur = 22;
  (pipMap[value] || pipMap[1]).forEach(([px, py]) => {
    ctx.beginPath();
    ctx.arc(px * 256, py * 256, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloatingLabelTexture(text, hexColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 140);

  ctx.font = '900 62px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(6, 10, 22, 0.92)';
  ctx.strokeText(text, 256, 72);

  ctx.fillStyle = hexColor;
  ctx.shadowColor = hexColor;
  ctx.shadowBlur = 24;
  ctx.fillText(text, 256, 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNameplateTexture(name, hexColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 72);

  // Rounded pill backdrop
  const r = 24;
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 52, r);
  ctx.fillStyle = 'rgba(8, 12, 26, 0.86)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = hexColor || '#00e5ff';
  ctx.stroke();

  ctx.font = '900 29px "Russo One", "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(name || 'PILOT').slice(0, 10).toUpperCase(), 128, 37);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getSlotOffset(slotIndex, totalOnTile) {
  if (totalOnTile <= 1) return { x: 0, z: 0 };
  const radius = totalOnTile === 2 ? 0.65 : 0.76;
  const angle = (slotIndex / totalOnTile) * Math.PI * 2 + Math.PI / 4;
  return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius };
}

const DICE_FACE_EULER = {
  1: new THREE.Euler(-0.35, -Math.PI / 2, 0),
  2: new THREE.Euler(-0.35, Math.PI / 2, 0),
  3: new THREE.Euler(Math.PI / 2 - 0.35, 0, 0),
  4: new THREE.Euler(-Math.PI / 2 - 0.35, 0, 0),
  5: new THREE.Euler(-0.35, 0, 0),
  6: new THREE.Euler(-0.35, Math.PI, 0)
};

// ==================== CUSTOM GLSL SHADERS ====================
const CYBER_FLOOR_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CYBER_FLOOR_FRAG = `
  uniform float uTime;
  uniform float uOverdrive;
  uniform float uFloorMode;
  uniform float uFadeMax;
  uniform vec3 uBaseColor;
  uniform vec3 uWaveColor;
  varying vec3 vWorldPos;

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
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float dist = length(vWorldPos.xz);
    float fade = smoothstep(uFadeMax, 12.0, dist);
    vec2 p = vWorldPos.xz;

    if (uFloorMode < 0.5) {
      // 0: AAA TROPICAL TURQUOISE OCEAN — Caustics, Reef Shallows, Foam & Sun Glint!
      float t = uTime;
      vec2 uv1 = p * 0.12 + vec2(t * 0.28, -t * 0.19);
      vec2 uv2 = p * 0.23 - vec2(t * 0.21, t * 0.27);
      float swell = fbm(uv1);
      float caustics = pow(1.0 - abs(sin(p.x * 0.42 + swell * 4.2 + t * 1.5) * cos(p.y * 0.38 - swell * 3.8 - t * 1.2)), 4.0);
      float foam = smoothstep(0.62, 0.90, fbm(uv2 + swell * 0.8));
      float reefZone = smoothstep(44.0, 12.0, dist);
      vec3 deepSea = uBaseColor * vec3(0.45, 0.68, 1.05);
      vec3 shallowReef = mix(uBaseColor, uWaveColor, 0.55);
      vec3 col = mix(deepSea, shallowReef, reefZone);
      col += uWaveColor * caustics * (0.28 + reefZone * 0.24);
      col = mix(col, vec3(0.96, 0.99, 1.0), foam * 0.52);
      // Sparkling golden tropical sun reflection path
      float glint = pow(max(0.0, sin(p.x * 0.7 + t * 2.4) * cos(p.y * 0.65 - t * 1.9) * swell), 6.0);
      col += vec3(1.0, 0.96, 0.78) * glint * 1.15;
      gl_FragColor = vec4(col, 0.96 * fade);
      return;
    }

    if (uFloorMode < 1.5) {
      // 1: AAA FROST ALPINE GLACIER — Wind Drifts, Ice Facets & Diamond Sparkles
      float drift = fbm(p * 0.09 + vec2(uTime * 0.08, -uTime * 0.04));
      float facet = noise(p * 0.34);
      float glint = pow(noise(p * 0.95 + vec2(uTime * 0.22, -uTime * 0.18)), 7.0);
      vec3 col = mix(uBaseColor, uWaveColor, smoothstep(0.32, 0.78, drift) * 0.58);
      col = mix(col, vec3(0.75, 0.92, 1.0), smoothstep(0.65, 0.9, facet) * 0.28);
      col += vec3(0.85, 0.95, 1.0) * glint * 1.6;
      gl_FragColor = vec4(col, 0.96 * fade);
      return;
    }

    if (uFloorMode < 2.5) {
      // 2: AAA VOLCANO CALDERA — Domain-Warped Molten Magma Rivers & Cooled Basalt Crust
      vec2 warp = vec2(fbm(p * 0.10 + uTime * 0.14), fbm(p * 0.10 - uTime * 0.11 + vec2(5.2, 1.3)));
      float flow = fbm(p * 0.14 + warp * 2.1 + vec2(uTime * 0.18, -uTime * 0.12));
      float crack = smoothstep(0.42, 0.76, flow);
      float whiteHot = smoothstep(0.70, 0.90, flow);
      vec3 basalt = vec3(0.09, 0.03, 0.025);
      vec3 lavaMid = mix(uBaseColor, uWaveColor, crack);
      vec3 col = mix(basalt, lavaMid, crack);
      col += vec3(1.0, 0.94, 0.55) * whiteHot * (0.9 + 0.25 * sin(uTime * 3.8 + flow * 6.0));
      gl_FragColor = vec4(col, 0.98 * fade);
      return;
    }

    if (uFloorMode < 3.5) {
      // 3: AAA SKY TEMPLE — Volumetric Golden-Hour Cumulus Cloud Sea
      float c1 = fbm(p * 0.055 + vec2(uTime * 0.09, uTime * 0.05));
      float c2 = fbm(p * 0.13 - vec2(uTime * 0.06, -uTime * 0.04));
      float cloud = smoothstep(0.28, 0.80, c1 * 0.65 + c2 * 0.35);
      float rim = smoothstep(0.55, 0.85, c1) * (1.0 - smoothstep(0.75, 0.95, c2));
      vec3 col = mix(uWaveColor, uBaseColor, cloud);
      col += vec3(1.0, 0.95, 0.74) * rim * 0.42;
      gl_FragColor = vec4(col, (0.52 + cloud * 0.46) * fade);
      return;
    }

    if (uFloorMode < 4.5) {
      // 4: AAA HAUNTED MANOR — Swirling Bioluminescent Swamp Mist & Phantom Wisps
      vec2 w = vec2(fbm(p * 0.09 + uTime * 0.12), fbm(p * 0.09 - uTime * 0.1));
      float swirl = fbm(p * 0.12 + w * 1.6);
      float wisp = smoothstep(0.62, 0.88, swirl);
      vec3 col = mix(uBaseColor, uWaveColor, smoothstep(0.32, 0.78, swirl) * 0.68);
      col += vec3(0.32, 0.95, 0.72) * wisp * 0.25;
      gl_FragColor = vec4(col, 0.92 * fade);
      return;
    }

    if (uFloorMode > 5.5) {
      // 6: AAA SUGAR RUSH KINGDOM — Glossy Swirled Candy Glaze & Sugar Sparkles
      float a = atan(p.y, p.x);
      float spiral = sin(a * 6.0 + dist * 0.24 - uTime * 1.1) * 0.5 + 0.5;
      float stripe = smoothstep(0.36, 0.64, spiral);
      float sugar = pow(noise(p * 0.85 + uTime * 0.15), 6.0);
      vec3 col = mix(uBaseColor, uWaveColor, stripe * 0.78);
      col += vec3(1.0, 0.95, 1.0) * sugar * 0.95;
      gl_FragColor = vec4(col, 0.96 * fade);
      return;
    }

    // 5: AAA CYBER METRO — Dual-Scale Anti-Aliased Synthwave Grid & Wet Neon Reflections
    vec2 coord = p * 0.36;
    vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
    float line = 1.0 - min(min(grid.x, grid.y), 1.0);
    vec2 majorCoord = p * 0.09;
    vec2 majorGrid = abs(fract(majorCoord - 0.5) - 0.5) / fwidth(majorCoord);
    float majorLine = 1.0 - min(min(majorGrid.x, majorGrid.y), 1.0);
    float pulse = 0.5 + 0.5 * sin(dist * 0.42 - uTime * (2.6 + uOverdrive * 2.2));
    pulse = pow(pulse, 4.0);
    float sheen = fbm(p * 0.08 + vec2(uTime * 0.1, 0.0)) * 0.18;
    vec3 baseCol = mix(uBaseColor, vec3(1.0, 0.14, 0.45), uOverdrive);
    vec3 waveCol = mix(uWaveColor, vec3(1.0, 0.88, 0.0), uOverdrive);
    vec3 col = mix(baseCol, waveCol, clamp(pulse * 0.8 + majorLine * 0.45, 0.0, 1.0));
    col += waveCol * sheen;
    float alpha = (line * 0.42 + majorLine * 0.48 + pulse * line * 0.5 + sheen * 0.5) * fade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

const PORTAL_VORTEX_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_VORTEX_FRAG = `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float swirl = sin(a * 5.0 + r * 12.0 - uTime * 5.5) * 0.5 + 0.5;
    float core = smoothstep(0.95, 0.1, r);
    vec3 col = mix(vec3(1.0, 0.0, 0.78), vec3(0.0, 0.92, 1.0), swirl);
    col += vec3(0.45) * smoothstep(0.35, 0.0, r);
    float alpha = (0.35 + swirl * 0.55) * core;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Atmospheric Gradient Sky Dome Shader (gives every biome a rich AAA horizon-to-zenith sky!)
const SKY_DOME_VERT = `
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_DOME_FRAG = `
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  uniform float uTime;
  uniform float uSkyMode;
  varying vec3 vLocalPos;

  float skyHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float skyNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x),
      mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float skyFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * skyNoise(p);
      p = p * 2.05 + vec2(9.2, 13.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vLocalPos);
    float h = dir.y;
    vec3 col = h >= 0.0
      ? mix(uHorizonColor, uZenithColor, pow(clamp(h, 0.0, 1.0), 0.52))
      : mix(uHorizonColor, uGroundColor, pow(clamp(-h, 0.0, 1.0), 0.7));

    // Atmospheric horizon Rayleigh glow band
    float horizonBand = exp(-abs(h) * 7.5);
    col += uHorizonColor * horizonBand * 0.16;

    // Volumetric drifting cloud strata on daylight worlds (Tropical, Sky, Candy, Frost)
    if (h > 0.03 && (uSkyMode < 1.5 || (uSkyMode > 2.5 && uSkyMode < 3.5) || uSkyMode > 5.5)) {
      vec2 cloudUv = dir.xz / (h + 0.24) * 1.45 + vec2(uTime * 0.018, uTime * 0.009);
      float c = skyFbm(cloudUv);
      float cloudMask = smoothstep(0.48, 0.80, c) * smoothstep(0.03, 0.22, h) * smoothstep(0.95, 0.32, h);
      vec3 cloudCol = mix(vec3(1.0, 0.99, 0.96), uHorizonColor * 1.15, 0.22);
      col = mix(col, cloudCol, cloudMask * 0.52);
    }

    // Animated Aurora Borealis curtains on Frost Peak (1) & Haunted Manor (4)
    if (h > 0.08 && (abs(uSkyMode - 1.0) < 0.4 || abs(uSkyMode - 4.0) < 0.4)) {
      float wave = sin(dir.x * 5.5 + uTime * 0.45 + skyNoise(dir.xz * 3.0) * 2.4);
      float ribbon = exp(-abs(h - 0.34 - wave * 0.08) * 14.0);
      float shimmer = 0.6 + 0.4 * sin(dir.z * 9.0 - uTime * 1.3);
      vec3 aurCol = abs(uSkyMode - 1.0) < 0.4
        ? mix(vec3(0.0, 1.0, 0.72), vec3(0.25, 0.65, 1.0), 0.5 + 0.5 * wave)
        : mix(vec3(0.68, 0.22, 1.0), vec3(0.0, 0.95, 0.65), 0.5 + 0.5 * wave);
      col += aurCol * ribbon * shimmer * 0.46;
    }

    // Radiant Solar Corona Glow in upper-left sky
    vec3 sunDir = normalize(vec3(-0.55, 0.42, -0.72));
    float sunDot = max(0.0, dot(dir, sunDir));
    float halo = pow(sunDot, 10.0) * 0.34 + pow(sunDot, 96.0) * 0.75;
    vec3 sunTint = (abs(uSkyMode - 2.0) < 0.4) ? vec3(1.0, 0.38, 0.12)
      : (abs(uSkyMode - 5.0) < 0.4) ? vec3(0.95, 0.18, 0.78)
      : vec3(1.0, 0.95, 0.78);
    col += sunTint * halo;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class ChaosScene {
  constructor(container) {
    this.container = container;
    this.clock = new THREE.Clock();
    this.board = getBoard('TROPICAL_LAGOON');
    this.cameraMode = 'menu';
    this.activePlayerIdx = 0;
    this.starTileId = null;
    this.overdriveTarget = 0;
    this.overdriveLevel = 0;

    this.userYaw = 0;
    this.userPitch = 0.52;
    this.userZoom = 1;
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.cinematicFocus = null;

    this.tileMeshes = [];
    this.highlightedTileIds = new Set();
    this.branchArrows = [];
    this.ambientProps = [];
    this.bankJackpotSprite = null;
    this.playerVisuals = [];
    this.activeAnimations = [];
    this.particles = [];
    this.floatingSprites = [];
    this.portalRings = [];
    this.portalUniforms = [];
    this.nexusRings = [];
    this.towerCrowns = [];
    this.mineMeshes = new Map();
    this.fluxCacheMeshes = new Map();
    this.tollGateMeshes = new Map();
    this._duelRingGroup = null;
    this._duelRingTileId = null;
    this._garageShowcase = null;
    this._garageStageGroup = null;
    this.shockwaves = [];
    this.diceMeshes = [];
    this.diceMaterials = null;
    this._confettiGeo = new THREE.PlaneGeometry(0.34, 0.14);
    this.tilePickTargets = [];
    this.raycaster = new THREE.Raycaster();
    this.ndcPointer = new THREE.Vector2();
    this.onTileInspect = null;
    this._lastInspectedTileId = null;

    // Blender .glb asset loader & skeletal animation mixers
    this.gltfLoader = new GLTFLoader();
    this.glbCache = new Map();
    this.glbMixers = [];

    this._initRenderer();
    this._initPostProcessing();
    this._initLighting();
    this._initEnvironment();
    this._initStarBeacon();
    this._initBossDrone();
    this._initHostPip();
    this._initDiceMaterials();
    this._initPointerControls();

    this.boardGroup = new THREE.Group();
    this.scene.add(this.boardGroup);
    this.landmarkGroup = new THREE.Group();
    this.scene.add(this.landmarkGroup);
    this.sceneryGroup = new THREE.Group();
    this.scene.add(this.sceneryGroup);
    this.minigameGroup = new THREE.Group();
    this.scene.add(this.minigameGroup);
    this.minigameActive = false;
    this.minigameCamera = null;
    this.onMinigameTick = null;
    this._mgGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.loadBoard('TROPICAL_LAGOON');

    this.currentLookAt = new THREE.Vector3(0, 0.5, 0);
    this.currentCamPos = new THREE.Vector3(0, 22, 34);

    window.addEventListener('resize', () => this._onResize());
    this._animate();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060814);
    this.scene.fog = new THREE.FogExp2(0x060814, 0.0112);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 450);
    this.camera.position.set(0, 22, 34);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    const isMobile = window.innerWidth < 860 || /Android|iPhone|iPad/i.test(navigator.userAgent);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.shadowMap.enabled = !isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    // Real Studio PBR Reflections (LEGO Party / Mario Party glossy toybox lighting!)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.92;
      pmrem.dispose();
    } catch (_) {}
  }

  _initPostProcessing() {
    this.useBloom = false;
    try {
      const isMobile = window.innerWidth < 860 || /Android|iPhone|iPad/i.test(navigator.userAgent);
      const pr = this.renderer.getPixelRatio();
      const rt = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(window.innerWidth * pr)),
        Math.max(1, Math.floor(window.innerHeight * pr)),
        {
          type: THREE.HalfFloatType,
          samples: isMobile ? 0 : 4
        }
      );
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(window.innerWidth, window.innerHeight);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      const scale = isMobile ? 0.5 : 0.75;
      // High HDR threshold (> 1.1) ensures ONLY genuinely glowing stars/neon/lava bloom — zero milky fog over terrain or sky!
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(window.innerWidth * scale), Math.floor(window.innerHeight * scale)),
        0.16,
        0.24,
        1.35
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.useBloom = true;
    } catch (err) {
      console.warn('Bloom postprocessing unavailable, using standard renderer:', err);
      this.useBloom = false;
    }
  }

  _initLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x8cd4ff, 0x16122c, 0.9);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    this.dirLight.position.set(16, 38, 20);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.bias = -0.00045;
    this.dirLight.shadow.normalBias = 0.03;
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 95;
    this.dirLight.shadow.camera.left = -28;
    this.dirLight.shadow.camera.right = 28;
    this.dirLight.shadow.camera.top = 28;
    this.dirLight.shadow.camera.bottom = -28;
    this.scene.add(this.dirLight);

    // Crisp Studio Back-Rim Light (gives Mario Party / LEGO Party toy silhouettes bright rim highlights!)
    this.rimLight = new THREE.DirectionalLight(0xdbeafe, 1.05);
    this.rimLight.position.set(-16, 18, -22);
    this.scene.add(this.rimLight);

    this.westLight = new THREE.PointLight(0x00e5ff, 3.6, 62, 1.35);
    this.westLight.position.set(-15, 7, 0);
    this.scene.add(this.westLight);

    this.eastLight = new THREE.PointLight(0xff00c8, 3.6, 62, 1.35);
    this.eastLight.position.set(15, 7, 0);
    this.scene.add(this.eastLight);

    this.nexusLight = new THREE.PointLight(0xffe600, 2.8, 38, 1.4);
    this.nexusLight.position.set(0, 6, 0);
    this.scene.add(this.nexusLight);
  }

  _initEnvironment() {
    // Atmospheric Gradient Sky Dome (horizon-to-zenith lighting + volumetric clouds + aurora per biome)
    this.skyUniforms = {
      uZenithColor: { value: new THREE.Color(0x0284c7) },
      uHorizonColor: { value: new THREE.Color(0xbae6fd) },
      uGroundColor: { value: new THREE.Color(0x0369a1) },
      uTime: { value: 0 },
      uSkyMode: { value: 0 }
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(220, 32, 20),
      new THREE.ShaderMaterial({
        vertexShader: SKY_DOME_VERT,
        fragmentShader: SKY_DOME_FRAG,
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false
      })
    );
    this.scene.add(skyDome);

    // Multi-Biome Procedural Floor Plane (Ocean / Snow / Lava / Clouds / Mist / Cyber Grid)
    this.floorUniforms = {
      uTime: { value: 0 },
      uOverdrive: { value: 0 },
      uFloorMode: { value: 0 },
      uFadeMax: { value: 140.0 },
      uBaseColor: { value: new THREE.Vector3(0.02, 0.56, 0.72) },
      uWaveColor: { value: new THREE.Vector3(0.35, 0.92, 0.96) }
    };
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.ShaderMaterial({
        vertexShader: CYBER_FLOOR_VERT,
        fragmentShader: CYBER_FLOOR_FRAG,
        uniforms: this.floorUniforms,
        transparent: true,
        depthWrite: false
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.2;
    this.floorMesh = floor;
    this.targetFloorY = -4.2;
    this.scene.add(floor);

    // Orbital Holoring (only shown on Cyber Metro!)
    this.orbitalRing = new THREE.Mesh(
      new THREE.TorusGeometry(34, 0.14, 10, 96),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.24 })
    );
    this.orbitalRing.rotation.x = Math.PI / 2.25;
    this.orbitalRing.position.y = 3;
    this.scene.add(this.orbitalRing);

    // 1,000 Deep Space / Night Sky Stars (shown on night/volcano/cyber biomes)
    const starCount = 1000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const starCols = [
      new THREE.Color(0x00e5ff),
      new THREE.Color(0xff2a54),
      new THREE.Color(0xffe600),
      new THREE.Color(0xbd00ff),
      new THREE.Color(0xffffff)
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 52 + Math.random() * 145;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI * 0.75;
      positions[i * 3] = r * Math.cos(theta) * Math.cos(phi);
      positions[i * 3 + 1] = Math.sin(phi) * r + 15;
      positions[i * 3 + 2] = r * Math.sin(theta) * Math.cos(phi);
      const c = starCols[Math.floor(Math.random() * starCols.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ size: 0.45, vertexColors: true, transparent: true, opacity: 0.9 })
    );
    this.scene.add(this.starField);

    // Living 3D Biome Weather / Atmospheric Particles (Snow / Embers / Fireflies / Sun Motes / Cyber Rain)
    const wCount = 240;
    const wPos = new Float32Array(wCount * 3);
    for (let i = 0; i < wCount; i++) {
      wPos[i * 3] = (Math.random() - 0.5) * 66;
      wPos[i * 3 + 1] = -2 + Math.random() * 20;
      wPos[i * 3 + 2] = (Math.random() - 0.5) * 66;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
    this.weatherMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.36,
      transparent: true,
      opacity: 0.78
    });
    this.weatherSystem = new THREE.Points(wGeo, this.weatherMat);
    this.weatherConfig = { vy: -1.5, vx: 0.5, bob: false };
    this.scene.add(this.weatherSystem);
  }

  _buildBiomeScenery(biome) {
    while (this.sceneryGroup.children.length > 0) this.sceneryGroup.remove(this.sceneryGroup.children[0]);

    if (biome === 'tropical') {
      // Bright Golden Tropical Sun
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(5.5, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfff08a })
      );
      sun.position.set(-48, 36, -62);
      this.sceneryGroup.add(sun);

      // 22 Sunlit Sandy Islets & Swaying Palm Trees
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xf4d58d, roughness: 0.85 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
      const coconutMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });

      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + (i % 2) * 0.11;
        const r = 32 + (i % 3) * 6.5;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const islet = new THREE.Group();
        islet.position.set(x, -4.1, z);

        const island = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.2, 1.3, 9), sandMat);
        island.position.y = 0.4;
        islet.add(island);

        // Palm Tree
        const h = 5.5 + (i % 3) * 1.4;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, h, 7), trunkMat);
        trunk.position.y = 0.9 + h / 2;
        trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
        islet.add(trunk);

        const crownY = 0.9 + h;
        const crownX = (i % 2 === 0 ? -1 : 1) * h * 0.08;
        for (let f = 0; f < 5; f++) {
          const fa = (f / 5) * Math.PI * 2 + i;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.2, 5), leafMat);
          frond.position.set(crownX + Math.cos(fa) * 1.3, crownY - 0.15, Math.sin(fa) * 1.3);
          frond.rotation.z = Math.cos(fa) * -1.1;
          frond.rotation.x = Math.sin(fa) * 1.1;
          islet.add(frond);
        }
        const coco = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), coconutMat);
        coco.position.set(crownX, crownY - 0.35, 0.2);
        islet.add(coco);

        this.sceneryGroup.add(islet);
      }
    } else if (biome === 'frost') {
      // Crisp Winter Sun
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(4.5, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xf0f9ff })
      );
      sun.position.set(42, 34, -58);
      this.sceneryGroup.add(sun);

      // 26 Snow-Capped Alpine Pine Trees & Jagged Iceberg Crystal Spires
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.75 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
      const iceMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.82 });

      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const r = 30 + (i % 4) * 5.4;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const g = new THREE.Group();
        g.position.set(x, -4.1, z);

        if (i % 2 === 0) {
          // Layered snow-dusted Alpine Pine
          const h = 4.5 + (i % 3) * 1.6;
          const b1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, h * 0.55, 7), pineMat);
          b1.position.y = h * 0.32;
          const b2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, h * 0.45, 7), pineMat);
          b2.position.y = h * 0.65;
          const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, h * 0.35, 7), snowMat);
          cap.position.y = h * 0.92;
          g.add(b1, b2, cap);
        } else {
          // Translucent Iceberg Spire
          const spireH = 6.5 + (i % 3) * 3.0;
          const spire = new THREE.Mesh(new THREE.ConeGeometry(2.1, spireH, 5), iceMat);
          spire.position.y = spireH / 2;
          spire.rotation.y = i;
          g.add(spire);
        }
        this.sceneryGroup.add(g);
      }
    } else if (biome === 'volcano') {
      // 24 Jagged Obsidian Crags with glowing Molten Lava Veins
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x261614, roughness: 0.9 });
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = 33 + (i % 3) * 5.8;
        const h = 7 + (i % 4) * 3.2;
        const g = new THREE.Group();
        g.position.set(Math.cos(a) * r, -4.2, Math.sin(a) * r);
        const crag = new THREE.Mesh(new THREE.ConeGeometry(3.2, h, 5), rockMat);
        crag.position.y = h / 2;
        crag.rotation.y = i * 0.7;
        g.add(crag);
        const vein = new THREE.Mesh(new THREE.BoxGeometry(0.28, h * 0.7, 0.28), lavaMat);
        vein.position.set(0, h * 0.42, 0.9);
        g.add(vein);
        this.sceneryGroup.add(g);
      }
    } else if (biome === 'sky') {
      // Golden Sun + 22 Floating White Marble Pillars & Fluffy 3D Cloud Banks!
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(6.0, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      sun.position.set(0, 34, -72);
      this.sceneryGroup.add(sun);

      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.1 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2 });
      const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });

      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const r = 31 + (i % 3) * 6.0;
        const g = new THREE.Group();
        g.position.set(Math.cos(a) * r, -3.2 + (i % 3) * 1.8, Math.sin(a) * r);

        // Fluffy 3-puff cloud base
        for (let c = 0; c < 3; c++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 - c * 0.25, 12, 12), cloudMat);
          puff.position.set((c - 1) * 1.6, 0, (c % 2) * 0.8);
          g.add(puff);
        }

        if (i % 2 === 0) {
          // Classical Marble Column + Gold Capital
          const h = 7.5 + (i % 3) * 2.0;
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, h, 12), marbleMat);
          col.position.y = h / 2 + 1.0;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 1.9), goldMat);
          cap.position.y = h + 1.1;
          g.add(col, cap);
        }
        this.sceneryGroup.add(g);
      }
    } else if (biome === 'haunted') {
      // Giant Glowing Harvest Full Moon
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(6.5, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
      );
      moon.position.set(-36, 32, -66);
      this.sceneryGroup.add(moon);

      // 24 Twisted Spooky Trees & Glowing Jack-o'-Lantern Pumpkins!
      const deadWood = new THREE.MeshStandardMaterial({ color: 0x291c33, roughness: 0.95 });
      const pumpkinMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.65, roughness: 0.5 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });

      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = 32 + (i % 3) * 5.6;
        const g = new THREE.Group();
        g.position.set(Math.cos(a) * r, -4.1, Math.sin(a) * r);

        if (i % 2 === 0) {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.65, 6.8, 6), deadWood);
          trunk.position.y = 3.4;
          trunk.rotation.z = 0.16;
          const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 3.4, 5), deadWood);
          branch.position.set(1.1, 5.8, 0);
          branch.rotation.z = -0.78;
          g.add(trunk, branch);
        } else {
          const pump = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 10), pumpkinMat);
          pump.scale.set(1.15, 0.85, 1.15);
          pump.position.y = 1.2;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.6, 6), stemMat);
          stem.position.y = 2.45;
          g.add(pump, stem);
        }
        this.sceneryGroup.add(g);
      }
    } else if (biome === 'candy') {
      // Warm Cotton-Candy Pastel Sun
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(5.5, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfff1f2 })
      );
      sun.position.set(34, 34, -64);
      this.sceneryGroup.add(sun);

      // 24 Giant Lollipops, Gumdrop Hills & Candy Pillars around Sugar Rush Kingdom!
      const stickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
      const candyColors = [0xff4da6, 0x2dd4bf, 0xfbbf24, 0xc084fc, 0x38bdf8, 0xfb7185];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = 31 + (i % 3) * 5.2;
        const col = candyColors[i % candyColors.length];
        const g = new THREE.Group();
        g.position.set(Math.cos(a) * r, -4.1, Math.sin(a) * r);

        if (i % 2 === 0) {
          // Towering Swirl Lollipop
          const h = 6.2 + (i % 3) * 2.2;
          const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, h, 8), stickMat);
          stick.position.y = h / 2;
          const disc = new THREE.Mesh(
            new THREE.CylinderGeometry(2.1, 2.1, 0.55, 20),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.1 })
          );
          disc.rotation.x = Math.PI / 2;
          disc.rotation.z = a;
          disc.position.y = h + 1.4;
          const swirlRing = new THREE.Mesh(
            new THREE.TorusGeometry(1.15, 0.16, 8, 24),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          swirlRing.rotation.y = a;
          swirlRing.position.y = h + 1.4;
          g.add(stick, disc, swirlRing);
        } else {
          // Giant Frosted Gumdrop Hill
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(2.7 + (i % 2) * 0.9, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
          );
          dome.scale.y = 1.25;
          const icing = new THREE.Mesh(
            new THREE.TorusGeometry(2.3, 0.28, 8, 18),
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
          );
          icing.rotation.x = Math.PI / 2;
          icing.position.y = 0.25;
          g.add(dome, icing);
        }
        this.sceneryGroup.add(g);
      }
    } else if (biome === 'classic_v1') {
      // Throwback v1.0 Floating Glowing Retro Cubes around the horizon!
      const cubeCols = [0x00e5ff, 0xff2a54, 0xffe600, 0xbd00ff];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const r = 34 + (i % 3) * 5.2;
        const size = 1.6 + (i % 3) * 0.6;
        const col = cubeCols[i % cubeCols.length];
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(size, size, size),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.7 })
        );
        box.position.set(Math.cos(a) * r, -1.5 + (i % 4) * 2.2, Math.sin(a) * r);
        box.rotation.set(i * 0.5, i * 0.7, 0);
        this.sceneryGroup.add(box);
      }
    } else {
      // CYBER METRO: 28 Futuristic Neon Skyscrapers
      const towerMatDark = new THREE.MeshStandardMaterial({ color: 0x0c1124, roughness: 0.4, metalness: 0.85 });
      const neonCols = [0x00e5ff, 0xff00c8, 0xffe600, 0x3b82f6];
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2 + (i % 2) * 0.08;
        const dist = 37 + (i % 4) * 5.8;
        const w = 1.6 + (i % 3) * 0.9;
        const h = 8 + ((i * 7) % 15);
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerMatDark);
        tower.position.set(x, -7.2 + h / 2, z);
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(w * 1.06, 0.26, w * 1.06),
          new THREE.MeshBasicMaterial({ color: neonCols[i % neonCols.length] })
        );
        crown.position.set(x, -7.2 + h - 0.4, z);
        this.sceneryGroup.add(tower, crown);
      }
    }

    // High-Altitude Drifting 3D Sky Clouds (Daylight) or Celestial Planet/Eclipse (Night/Neon)!
    const isDaylight = ['tropical', 'frost', 'sky', 'candy'].includes(biome);
    if (isDaylight) {
      const cloudMat = new THREE.MeshStandardMaterial({
        color: biome === 'candy' ? 0xfff1f2 : 0xffffff,
        roughness: 0.85,
        metalness: 0.02
      });
      for (let c = 0; c < 8; c++) {
        const ang = (c / 8) * Math.PI * 2 + 0.3;
        const r = 52 + (c % 3) * 8;
        const cy = 20 + (c % 3) * 3.8;
        const cl = new THREE.Group();
        const p1 = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), cloudMat);
        const p2 = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8), cloudMat); p2.position.set(-2.5, -0.4, 0.3);
        const p3 = new THREE.Mesh(new THREE.SphereGeometry(2.5, 10, 8), cloudMat); p3.position.set(2.4, -0.3, -0.2);
        cl.add(p1, p2, p3);
        cl.scale.set(1.3, 0.58, 1.0);
        cl.position.set(Math.cos(ang) * r, cy, Math.sin(ang) * r);
        this.sceneryGroup.add(cl);
        this.ambientProps.push({ mesh: cl, kind: 'float', baseY: cy, amp: 0.75, speed: 0.75, phase: c * 1.1 });
      }
    } else {
      // Dramatic Celestial Body (Volcanic Blood Eclipse / Haunted Full Moon / Ringed Cyber Planet)
      const celGrp = new THREE.Group();
      celGrp.position.set(46, 30, -56);
      const bodyCol = biome === 'volcano' ? 0xff4500 : biome === 'haunted' ? 0xe9d5ff : 0x00e5ff;
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(5.6, 20, 16),
        new THREE.MeshBasicMaterial({ color: bodyCol })
      );
      const ringCol = biome === 'volcano' ? 0xffe600 : biome === 'haunted' ? 0x4ade80 : 0xff00c8;
      const cRing = new THREE.Mesh(
        new THREE.TorusGeometry(8.8, 0.34, 8, 40),
        new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.72 })
      );
      cRing.rotation.x = Math.PI / 2.6;
      cRing.rotation.y = 0.4;
      celGrp.add(body, cRing);
      this.sceneryGroup.add(celGrp);
      this.ambientProps.push({ mesh: cRing, kind: 'spin', speed: 0.35, phase: 0 });
    }

    // Living AAA World Ambience: Soaring Flapping Birds, Neon Sky-Traffic & Orbiting Lanterns/Wisps!
    if (biome === 'tropical' || biome === 'sky' || biome === 'frost' || biome === 'candy') {
      const birdCol = biome === 'candy' ? 0xfda4af : biome === 'sky' ? 0xfef08a : 0xffffff;
      const wingMat = new THREE.MeshStandardMaterial({ color: birdCol, roughness: 0.45, metalness: 0.1 });
      const wingGeo = new THREE.BoxGeometry(0.92, 0.06, 0.34);
      const bodyGeo = new THREE.ConeGeometry(0.16, 0.72, 6);
      bodyGeo.rotateX(Math.PI / 2);
      for (let b = 0; b < 10; b++) {
        const bird = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, wingMat);
        const wL = new THREE.Mesh(wingGeo, wingMat);
        wL.position.set(-0.46, 0, 0);
        const wR = new THREE.Mesh(wingGeo, wingMat);
        wR.position.set(0.46, 0, 0);
        bird.add(body, wL, wR);
        const radius = 19 + (b % 4) * 5.2;
        const baseY = 9.5 + (b % 3) * 3.4;
        const phase = (b / 10) * Math.PI * 2;
        bird.position.set(Math.cos(phase) * radius, baseY, Math.sin(phase) * radius);
        this.sceneryGroup.add(bird);
        this.ambientProps.push({
          mesh: bird,
          wingL: wL,
          wingR: wR,
          kind: 'orbitFlap',
          radius,
          baseY,
          amp: 0.9 + (b % 3) * 0.45,
          speed: (b % 2 === 0 ? 1 : -1) * (0.22 + (b % 3) * 0.06),
          phase
        });
      }
    } else if (biome === 'cyber' || biome === 'classic_v1') {
      const carGeo = new THREE.BoxGeometry(0.45, 0.24, 1.55);
      const trailGeo = new THREE.BoxGeometry(0.18, 0.12, 3.2);
      for (let c = 0; c < 12; c++) {
        const col = c % 2 === 0 ? 0x00e5ff : 0xff00c8;
        const carGrp = new THREE.Group();
        const hull = new THREE.Mesh(carGeo, new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.2 }));
        const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72 }));
        trail.position.z = -2.1;
        carGrp.add(hull, trail);
        const radius = 24 + (c % 3) * 6.5;
        const baseY = 5.0 + (c % 4) * 3.2;
        const phase = (c / 12) * Math.PI * 2;
        this.sceneryGroup.add(carGrp);
        this.ambientProps.push({
          mesh: carGrp,
          kind: 'orbitCruise',
          radius,
          baseY,
          amp: 0.35,
          speed: (c % 2 === 0 ? 1 : -1) * (0.36 + (c % 3) * 0.11),
          phase
        });
      }
    } else {
      // Volcano / Haunted: Orbiting Glowing Magma Sprites / Phantom Wisps
      const wispGeo = new THREE.OctahedronGeometry(0.32, 0);
      for (let w = 0; w < 10; w++) {
        const col = biome === 'volcano' ? (w % 2 === 0 ? 0xff7b00 : 0xffe600) : (w % 2 === 0 ? 0x4ade80 : 0xc084fc);
        const orb = new THREE.Mesh(wispGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 }));
        const radius = 16 + (w % 4) * 5.0;
        const baseY = 4.2 + (w % 3) * 2.8;
        const phase = (w / 10) * Math.PI * 2;
        this.sceneryGroup.add(orb);
        this.ambientProps.push({
          mesh: orb,
          kind: 'orbitCruise',
          radius,
          baseY,
          amp: 1.4,
          speed: (w % 2 === 0 ? 1 : -1) * (0.28 + (w % 3) * 0.08),
          phase
        });
      }
    }
  }

  // ==================== SCULPTED 3D BIOME LANDMASSES & BRIDGE SUPPORTS ====================
  // Grounds every board in unmistakable LEGO Party / Mario Party 3D terrain islands, mesas, peaks & rooftops!
  _buildBiomeLandmasses(biome) {
    const landmasses = this.board?.landmasses || [];
    if (!landmasses.length) return;
    const floorY = -4.2;

    // Pre-fetch cached PBR Diffuse + Bump textures so every island, mountain, cliff & deck has rich surface detail!
    const sandTex = biome === 'tropical' ? getPBRTextures('sand', { repeat: 2 }) : null;
    const grassTex = biome === 'tropical' ? getPBRTextures('grass', { repeat: 2 }) : null;
    const iceTex = biome === 'frost' ? getPBRTextures('ice', { repeat: 2 }) : null;
    const volcTex = biome === 'volcano' ? getPBRTextures('volcano', { repeat: 2 }) : null;
    const marbleTex = biome === 'sky' ? getPBRTextures('marble', { repeat: 2 }) : null;
    const cobbleTex = biome === 'haunted' ? getPBRTextures('cobble', { repeat: 2 }) : null;
    const candyTex = biome === 'candy' ? getPBRTextures('candy_glaze', { repeat: 2 }) : null;
    const cyberTex = (biome === 'cyber' || biome === 'classic_v1') ? getPBRTextures('cyber_panel', { repeat: 2 }) : null;

    landmasses.forEach((lm, idx) => {
      const g = new THREE.Group();
      const topY = lm.y - 0.36;
      const height = Math.max(1.8, topY - floorY);
      const r = lm.r || 6.8;

      if (lm.kind === 'island') {
        // 🌴 Layered Tropical Beach Island (PBR Rippled Sand Bank + Sunlit Grass Turf Plateau + Foam Ring)
        const sand = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.96, r * 1.24, height, 16),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: sandTex?.map || null,
            bumpMap: sandTex?.bumpMap || null,
            bumpScale: 0.14,
            roughness: 0.78,
            metalness: 0.04
          })
        );
        sand.position.set(lm.x, floorY + height / 2, lm.z);
        sand.receiveShadow = true;

        const grass = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.82, r * 0.92, 0.55, 16),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: grassTex?.map || null,
            bumpMap: grassTex?.bumpMap || null,
            bumpScale: 0.12,
            roughness: 0.56,
            metalness: 0.04
          })
        );
        grass.position.set(lm.x, topY - 0.08, lm.z);
        grass.receiveShadow = true;

        const foam = new THREE.Mesh(
          new THREE.TorusGeometry(r * 1.24, 0.22, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 })
        );
        foam.rotation.x = Math.PI / 2;
        foam.position.set(lm.x, floorY + 0.14, lm.z);
        g.add(sand, grass, foam);

        // Signature Tropical Set-Piece: Cozy Beach Lighthouse / Spinning Windmill on outer edge!
        const outA = Math.atan2(lm.z, lm.x);
        const sx = lm.x + Math.cos(outA) * (r * 0.58);
        const sz = lm.z + Math.sin(outA) * (r * 0.58);
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 1.05, 4.2, 10),
          new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.45 })
        );
        tower.position.set(sx, topY + 2.1, sz);
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(1.15, 1.4, 10),
          new THREE.MeshStandardMaterial({ color: 0xff2a54, roughness: 0.4 })
        );
        roof.position.set(sx, topY + 4.85, sz);
        const blades = new THREE.Group();
        blades.position.set(sx, topY + 3.4, sz);
        const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 });
        for (let b = 0; b < 4; b++) {
          const bl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 0.1), bladeMat);
          bl.rotation.z = (b * Math.PI) / 2;
          bl.position.set(Math.cos((b * Math.PI) / 2 + Math.PI / 2) * 1.1, Math.sin((b * Math.PI) / 2 + Math.PI / 2) * 1.1, 0.72);
          blades.add(bl);
        }
        blades.rotation.y = outA;
        g.add(tower, roof, blades);
        this.ambientProps.push({ mesh: blades, kind: 'spin', speed: 1.6, phase: idx });
      } else if (lm.kind === 'mountain') {
        // ❄️ Faceted 3D Snow-Capped Glacier Mountain Terrace + Translucent Ice Band!
        const rockBase = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.86, r * 1.38, height, 7),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.15, flatShading: true })
        );
        rockBase.position.set(lm.x, floorY + height / 2, lm.z);
        rockBase.receiveShadow = true;

        const snowCap = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.89, r * 0.96, 0.95, 8),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: iceTex?.map || null,
            bumpMap: iceTex?.bumpMap || null,
            bumpScale: 0.1,
            roughness: 0.28,
            metalness: 0.1
          })
        );
        snowCap.position.set(lm.x, topY - 0.32, lm.z);
        snowCap.receiveShadow = true;

        const iceCollar = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.95, 0.28, 6, 14),
          new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.3 })
        );
        iceCollar.rotation.x = Math.PI / 2;
        iceCollar.position.set(lm.x, topY - 0.9, lm.z);
        g.add(rockBase, snowCap, iceCollar);

        // Signature Frost Set-Piece: Cozy A-Frame Alpine Ski Cabin with Warm Glowing Windows!
        const outA = Math.atan2(lm.z, lm.x);
        const sx = lm.x + Math.cos(outA) * (r * 0.56);
        const sz = lm.z + Math.sin(outA) * (r * 0.56);
        const cabin = new THREE.Group();
        cabin.position.set(sx, topY + 0.15, sz);
        cabin.rotation.y = -outA;
        const walls = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.7, 2.0),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
        );
        walls.position.y = 0.85;
        const snowRoof = new THREE.Mesh(
          new THREE.ConeGeometry(1.95, 1.65, 4),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
        );
        snowRoof.rotation.y = Math.PI / 4;
        snowRoof.position.y = 2.45;
        const winGlow = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.65, 2.08),
          new THREE.MeshBasicMaterial({ color: 0xfde047 })
        );
        winGlow.position.y = 0.95;
        cabin.add(walls, snowRoof, winGlow);
        g.add(cabin);
      } else if (lm.kind === 'mesa') {
        // 🌋 Jagged Volcanic Basalt Fortress Mesa + Glowing Molten Lava Base Collar!
        const basalt = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.88, r * 1.28, height, 8),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: volcTex?.map || null,
            bumpMap: volcTex?.bumpMap || null,
            bumpScale: 0.18,
            roughness: 0.84,
            metalness: 0.22
          })
        );
        basalt.position.set(lm.x, floorY + height / 2, lm.z);
        basalt.receiveShadow = true;

        const magmaRing = new THREE.Mesh(
          new THREE.TorusGeometry(r * 1.24, 0.34, 8, 18),
          new THREE.MeshBasicMaterial({ color: 0xff5500 })
        );
        magmaRing.rotation.x = Math.PI / 2;
        magmaRing.position.set(lm.x, floorY + 0.22, lm.z);

        const capTrim = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.88, 0.14, 6, 12),
          new THREE.MeshBasicMaterial({ color: 0xffaa00 })
        );
        capTrim.rotation.x = Math.PI / 2;
        capTrim.position.set(lm.x, topY - 0.06, lm.z);
        g.add(basalt, magmaRing, capTrim);

        // Signature Volcano Set-Piece: Obsidian Fortress Watchtower & Flickering Fire Brazier!
        const outA = Math.atan2(lm.z, lm.x);
        const sx = lm.x + Math.cos(outA) * (r * 0.58);
        const sz = lm.z + Math.sin(outA) * (r * 0.58);
        const turret = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 1.15, 3.6, 6),
          new THREE.MeshStandardMaterial({ color: 0x1c0f0d, roughness: 0.85, flatShading: true })
        );
        turret.position.set(sx, topY + 1.8, sz);
        const flame = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.72, 0),
          new THREE.MeshBasicMaterial({ color: 0xff6b00 })
        );
        flame.position.set(sx, topY + 4.15, sz);
        g.add(turret, flame);
        this.ambientProps.push({ mesh: flame, kind: 'spinFloat', baseY: topY + 4.15, amp: 0.28, speed: 5.5, phase: idx });
      } else if (lm.kind === 'cloud') {
        // ☁️ Fluffy Multi-Puff 3D Floating Cloud Island + Golden Marble Courtyard Disc!
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 });
        const slab = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.82, r * 0.76, 0.55, 22),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: marbleTex?.map || null,
            bumpMap: marbleTex?.bumpMap || null,
            bumpScale: 0.08,
            roughness: 0.24,
            metalness: 0.18
          })
        );
        slab.position.set(lm.x, topY - 0.12, lm.z);
        slab.receiveShadow = true;
        g.add(slab);

        const goldRim = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.82, 0.14, 8, 28),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.2 })
        );
        goldRim.rotation.x = Math.PI / 2;
        goldRim.position.set(lm.x, topY + 0.02, lm.z);
        g.add(goldRim);

        for (let p = 0; p < 7; p++) {
          const pa = (p / 7) * Math.PI * 2;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 12, 10), cloudMat);
          puff.scale.set(1.15, 0.62, 1.15);
          puff.position.set(lm.x + Math.cos(pa) * r * 0.62, topY - 1.05 - (p % 2) * 0.35, lm.z + Math.sin(pa) * r * 0.62);
          g.add(puff);
        }
        const corePuff = new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 12, 10), cloudMat);
        corePuff.scale.set(1.1, 0.55, 1.1);
        corePuff.position.set(lm.x, topY - 1.35, lm.z);
        g.add(corePuff);
      } else if (lm.kind === 'manor') {
        // 🎃 Gothic Cobblestone Manor Wing Plinth + Eerie Emerald Trim!
        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.9, r * 1.08, height, 4),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: cobbleTex?.map || null,
            bumpMap: cobbleTex?.bumpMap || null,
            bumpScale: 0.16,
            roughness: 0.8,
            metalness: 0.16
          })
        );
        plinth.rotation.y = Math.PI / 4;
        plinth.position.set(lm.x, floorY + height / 2, lm.z);
        plinth.receiveShadow = true;

        const ghostTrim = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.92, 0.14, 6, 4),
          new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x4ade80 : 0xf97316 })
        );
        ghostTrim.rotation.x = Math.PI / 2;
        ghostTrim.rotation.z = Math.PI / 4;
        ghostTrim.position.set(lm.x, topY - 0.05, lm.z);
        g.add(plinth, ghostTrim);
      } else if (lm.kind === 'cake') {
        // 🍭 Layered Pastel Frosted Cake Island + Chunky White Icing Rim!
        const cakeCols = [0xff85c0, 0xfde047, 0x5eead4];
        const sponge = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.92, r * 0.98, Math.min(height, 4.4), 22),
          new THREE.MeshStandardMaterial({
            color: cakeCols[idx % cakeCols.length],
            map: candyTex?.map || null,
            bumpMap: candyTex?.bumpMap || null,
            bumpScale: 0.09,
            roughness: 0.34,
            metalness: 0.06
          })
        );
        const cakeH = Math.min(height, 4.4);
        sponge.position.set(lm.x, topY - cakeH / 2, lm.z);
        sponge.receiveShadow = true;

        const icing = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.91, 0.36, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.08 })
        );
        icing.rotation.x = Math.PI / 2;
        icing.position.set(lm.x, topY - 0.08, lm.z);
        g.add(sponge, icing);

        // Signature Candy Set-Piece: Frosted Giant Candy Archway!
        const outA = Math.atan2(lm.z, lm.x);
        const sx = lm.x + Math.cos(outA) * (r * 0.56);
        const sz = lm.z + Math.sin(outA) * (r * 0.56);
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(1.5, 0.26, 10, 20, Math.PI),
          new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xff4da6 : 0x2dd4bf, roughness: 0.22 })
        );
        arch.position.set(sx, topY + 0.1, sz);
        arch.rotation.y = outA + Math.PI / 2;
        g.add(arch);
      } else if (lm.kind === 'rooftop') {
        // 🌃 Sleek Dark Metallic Skyscraper Rooftop Deck + Glowing Neon Edge Strip!
        const roofW = r * 1.72;
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(roofW, height, roofW),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: cyberTex?.map || null,
            bumpMap: cyberTex?.bumpMap || null,
            bumpScale: 0.12,
            roughness: 0.32,
            metalness: 0.72
          })
        );
        bldg.position.set(lm.x, floorY + height / 2, lm.z);
        bldg.receiveShadow = true;

        const neonEdge = new THREE.Mesh(
          new THREE.BoxGeometry(roofW + 0.16, 0.22, roofW + 0.16),
          new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x00e5ff : 0xff00c8 })
        );
        neonEdge.position.set(lm.x, topY - 0.14, lm.z);
        g.add(bldg, neonEdge);
      } else {
        // 💠 Classic v1.0 Floating Retro Holographic Prism Pedestal!
        const prism = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.85, r * 0.45, Math.min(height, 3.8), 6),
          new THREE.MeshStandardMaterial({ color: 0x161f38, roughness: 0.25, metalness: 0.82 })
        );
        const pH = Math.min(height, 3.8);
        prism.position.set(lm.x, topY - pH / 2, lm.z);

        const holo = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.88, 0.12, 6, 6),
          new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x00e5ff : 0xff2a54 })
        );
        holo.rotation.x = Math.PI / 2;
        holo.position.set(lm.x, topY - 0.06, lm.z);
        g.add(prism, holo);
      }

      this.boardGroup.add(g);
    });

    // Build Signature Animated Hero Diorama Landmark & Championship Start Archway!
    this._buildBiomeHeroDiorama(biome);
    this._buildStartArchway(biome);
  }

  _buildStartArchway(biome) {
    const startTile = this.board?.tiles?.[0];
    if (!startTile) return;
    const arch = new THREE.Group();
    arch.position.set(startTile.x, startTile.y + 0.15, startTile.z - 1.55);

    const postColByBiome = {
      tropical: 0x92400e,
      frost: 0x7dd3fc,
      volcano: 0x291512,
      sky: 0xfef9c3,
      haunted: 0x3b1d66,
      candy: 0xff4da6,
      cyber: 0x0f172a,
      classic_v1: 0x1e293b
    };
    const accentByBiome = {
      tropical: 0xffe600,
      frost: 0x38bdf8,
      volcano: 0xff6b00,
      sky: 0xfacc15,
      haunted: 0x4ade80,
      candy: 0x5eead4,
      cyber: 0x00e5ff,
      classic_v1: 0xff2a54
    };
    const postMat = new THREE.MeshStandardMaterial({
      color: postColByBiome[biome] || 0x1e293b,
      roughness: 0.35,
      metalness: biome === 'cyber' ? 0.8 : 0.25
    });
    const accMat = new THREE.MeshStandardMaterial({
      color: accentByBiome[biome] || 0x00e5ff,
      emissive: accentByBiome[biome] || 0x00e5ff,
      emissiveIntensity: 0.75,
      roughness: 0.2
    });

    // High-clearance twin championship pillars + arched top span
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.1, 10), postMat);
      col.position.set(s * 2.15, 2.05, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), accMat);
      cap.position.set(s * 2.15, 4.2, 0);
      arch.add(col, cap);
    }
    const span = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.13, 10, 28, Math.PI), accMat);
    span.position.set(0, 3.85, 0);
    arch.add(span);

    // Festive Mario-Party Triangular Bunting Pennant Flags draped along the archway!
    const flagCols = [0xff2a54, 0xffe600, 0x00e5ff, 0x00ff9d, 0xbd00ff];
    const flagGeo = new THREE.ConeGeometry(0.22, 0.48, 3);
    flagGeo.rotateX(Math.PI);
    for (let f = 0; f < 7; f++) {
      const u = (f + 0.5) / 7;
      const a = Math.PI * (1 - u);
      const flag = new THREE.Mesh(
        flagGeo,
        new THREE.MeshStandardMaterial({ color: flagCols[f % flagCols.length], roughness: 0.35 })
      );
      flag.position.set(Math.cos(a) * 2.02, 3.68 + Math.sin(a) * 1.98, 0);
      arch.add(flag);
    }
    this.boardGroup.add(arch);
  }

  _buildBiomeHeroDiorama(biome) {
    const wScale = this.board?.worldScale || 1.0;
    const dist = 25.5 * (0.72 + wScale * 0.28);
    const floorY = -4.2;

    if (biome === 'tropical') {
      // 🏴‍☠️ BOBBING 3D PIRATE GALLEON SHIP + CASCADING LAGOON WATERFALL CLIFF!
      const ship = new THREE.Group();
      const woodDark = new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.72 });
      const goldTrim = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 });
      const sailRed = new THREE.MeshStandardMaterial({ color: 0xff2a54, roughness: 0.55, side: THREE.DoubleSide });
      const sailCream = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.55, side: THREE.DoubleSide });

      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.1, 7.6), woodDark);
      hull.position.y = 1.0;
      const bow = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.8, 4), woodDark);
      bow.rotation.x = Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(0, 1.1, 5.0);
      const stern = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.5, 2.2), woodDark);
      stern.position.set(0, 2.5, -2.6);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.28, 7.8), goldTrim);
      rail.position.y = 2.05;
      ship.add(hull, bow, stern, rail);

      // Twin masts with billowing curved sails + fluttering pirate pennant!
      for (const [mz, mh, sw] of [[0.6, 8.2, 4.4], [-1.9, 6.2, 3.2]]) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, mh, 10), woodDark);
        mast.position.set(0, 1.8 + mh / 2, mz);
        const sailA = new THREE.Mesh(new THREE.BoxGeometry(sw, mh * 0.34, 0.16), sailCream);
        sailA.position.set(0, 2.2 + mh * 0.62, mz + 0.32);
        const sailB = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.88, mh * 0.24, 0.16), sailRed);
        sailB.position.set(0, 2.2 + mh * 0.32, mz + 0.38);
        ship.add(mast, sailA, sailB);
      }
      ship.position.set(-dist * 0.72, floorY + 0.2, -dist * 0.68);
      ship.rotation.y = 0.68;
      this.boardGroup.add(ship);
      this.ambientProps.push({ mesh: ship, kind: 'float', baseY: floorY + 0.2, amp: 0.42, speed: 1.4, phase: 0.4 });
      this.ambientProps.push({ mesh: ship, kind: 'sway', amp: 0.055, speed: 1.1, phase: 1.2 });

      // 💧 Shimmering Cascading Tropical Waterfall Bluff on opposite side!
      const wf = new THREE.Group();
      const cliff = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 6.2, 11.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88, flatShading: true })
      );
      cliff.position.y = 5.75;
      const capGrass = new THREE.Mesh(
        new THREE.CylinderGeometry(4.4, 4.5, 1.1, 10),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 })
      );
      capGrass.position.y = 11.5;
      const stream = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 11.2, 0.55),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.84 })
      );
      stream.position.set(0, 5.6, 4.35);
      const splash = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.42, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.82 })
      );
      splash.rotation.x = Math.PI / 2;
      splash.position.set(0, 0.35, 4.6);
      wf.add(cliff, capGrass, stream, splash);
      wf.position.set(dist * 0.78, floorY, -dist * 0.64);
      wf.rotation.y = -0.72;
      this.boardGroup.add(wf);
      this.ambientProps.push({ mesh: splash, kind: 'float', baseY: 0.35, amp: 0.25, speed: 5.5, phase: 0 });
    } else if (biome === 'frost') {
      // 🏰 GLACIAL ICE-PALACE CITADEL with Translucent Crystal Spires & Rotating Aurora Star!
      const pal = new THREE.Group();
      const iceCrystal = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        emissive: 0x0284c7,
        emissiveIntensity: 0.38,
        roughness: 0.12,
        metalness: 0.2,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.9
      });
      const winGold = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const keep = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.1, 9.5, 8), iceCrystal);
      keep.position.y = 4.75;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6.2, 8), iceCrystal);
      spire.position.y = 12.6;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.2, 6.6), winGold);
      win.position.y = 5.2;
      pal.add(keep, spire, win);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 7.6, 6), iceCrystal);
        tw.position.set(Math.cos(a) * 3.8, 3.8, Math.sin(a) * 3.8);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.2, 6), iceCrystal);
        roof.position.set(Math.cos(a) * 3.8, 9.2, Math.sin(a) * 3.8);
        pal.add(tw, roof);
      }
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), winGold);
      beacon.position.y = 16.4;
      pal.add(beacon);
      pal.position.set(0, floorY, -dist * 0.96);
      this.boardGroup.add(pal);
      this.ambientProps.push({ mesh: beacon, kind: 'spinFloat', baseY: 16.4, amp: 0.45, speed: 2.2, phase: 0 });
    } else if (biome === 'volcano') {
      // 🌋 COLOSSAL ERUPTING MAGMA-CASCADE VOLCANO PEAK!
      const peak = new THREE.Group();
      const obsMat = new THREE.MeshStandardMaterial({ color: 0x1c0d0b, roughness: 0.92, flatShading: true });
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
      const mt = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 9.8, 16.5, 9), obsMat);
      mt.position.y = 8.25;
      const craterGlow = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
      craterGlow.position.y = 15.8;
      peak.add(mt, craterGlow);
      for (let r = 0; r < 3; r++) {
        const a = -0.55 + r * 0.55;
        const river = new THREE.Mesh(new THREE.BoxGeometry(1.25, 16.8, 0.5), lavaMat);
        river.position.set(Math.sin(a) * 6.5, 8.2, Math.cos(a) * 6.5);
        river.rotation.y = a;
        river.rotation.x = -0.34;
        peak.add(river);
      }
      peak.position.set(0, floorY, -dist * 1.02);
      this.boardGroup.add(peak);
      this.ambientProps.push({ mesh: craterGlow, kind: 'float', baseY: 15.8, amp: 0.55, speed: 3.2, phase: 0 });
    } else if (biome === 'sky') {
      // 🏛️ FLOATING GOLDEN PARTHENON SANCTUARY + CELESTIAL ASTROLABE!
      const tem = new THREE.Group();
      const marb = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.12 });
      const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.82, roughness: 0.18 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.2, 7.2), marb);
      base.position.y = 0.6;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3.2, 4), gold);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.25, 1, 0.85);
      roof.position.y = 8.4;
      tem.add(base, roof);
      for (let i = 0; i < 8; i++) {
        const x = -4.2 + (i % 4) * 2.8;
        const z = i < 4 ? 2.6 : -2.6;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 5.8, 12), marb);
        col.position.set(x, 4.1, z);
        tem.add(col);
      }
      const astro = new THREE.Group();
      astro.position.set(0, 12.2, 0);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 8, 32), gold);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.12, 8, 28), gold);
      r2.rotation.x = Math.PI / 2;
      astro.add(r1, r2);
      tem.add(astro);
      tem.position.set(0, 2.5, -dist * 0.96);
      this.boardGroup.add(tem);
      this.ambientProps.push({ mesh: astro, kind: 'spin', speed: 0.9, phase: 0 });
      this.ambientProps.push({ mesh: tem, kind: 'float', baseY: 2.5, amp: 0.65, speed: 0.85, phase: 0 });
    } else if (biome === 'haunted') {
      // 🕰️ TOWERING GOTHIC HAUNTED CLOCKTOWER MANOR!
      const manor = new THREE.Group();
      const stone = new THREE.MeshStandardMaterial({ color: 0x1e132e, roughness: 0.85 });
      const glowAmber = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const glowGreen = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 14.5, 5.6), stone);
      tower.position.y = 7.25;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 7.2, 4), stone);
      spire.rotation.y = Math.PI / 4;
      spire.position.y = 18.1;
      const clockDisc = new THREE.Mesh(new THREE.CircleGeometry(1.9, 20), glowAmber);
      clockDisc.position.set(0, 11.2, 2.86);
      const clockHand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 0.14), stone);
      clockHand.position.set(0, 11.2, 2.94);
      manor.add(tower, spire, clockDisc, clockHand);
      for (const sx of [-4.4, 4.4]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.8, 4.4), stone);
        wing.position.set(sx, 3.9, 0);
        const wWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 4.55), glowGreen);
        wWin.position.set(sx, 4.4, 0);
        manor.add(wing, wWin);
      }
      manor.position.set(0, floorY, -dist * 0.98);
      this.boardGroup.add(manor);
      this.ambientProps.push({ mesh: clockHand, kind: 'spin', speed: 0.6, phase: 0 });
    } else if (biome === 'candy') {
      // 🎡 GIANT SPINNING CARNIVAL FERRIS-WHEEL CANDY MILL!
      const ferris = new THREE.Group();
      const standMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0xff4da6, emissive: 0xff4da6, emissiveIntensity: 0.55, roughness: 0.2 });
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 11.5, 10), standMat);
        leg.position.set(s * 3.4, 5.2, 0);
        leg.rotation.z = s * 0.28;
        ferris.add(leg);
      }
      const wheel = new THREE.Group();
      wheel.position.set(0, 10.2, 0);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.28, 10, 36), rimMat);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.18, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffe600 }));
      wheel.add(outer, inner);
      const carCols = [0x00e5ff, 0xffe600, 0x5eead4, 0xff4da6];
      for (let g = 0; g < 8; g++) {
        const a = (g / 8) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 12.2, 0.16), standMat);
        spoke.rotation.z = a;
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 10), new THREE.MeshStandardMaterial({ color: carCols[g % carCols.length], roughness: 0.22 }));
        pod.position.set(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0);
        wheel.add(spoke, pod);
      }
      ferris.add(wheel);
      ferris.position.set(0, floorY, -dist * 0.96);
      this.boardGroup.add(ferris);
      this.ambientProps.push({ mesh: wheel, kind: 'spinZ', speed: 0.45, phase: 0 });
    } else {
      // 🌃 CYBER METRO / CLASSIC V1: TOWERING HOLOGRAPHIC SKYSCRAPER BILLBOARDS + SEARCHLIGHTS!
      const makeBillTex = (line1, line2, accent) => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#070b1a';
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 14;
        ctx.strokeRect(10, 10, 492, 236);
        ctx.font = '900 56px "Russo One", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.fillText(line1, 256, 112);
        ctx.font = '700 34px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(line2, 256, 182);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };
      const specs = [
        { x: -dist * 0.65, z: -dist * 0.78, rot: 0.48, l1: 'CHAOS VERSE', l2: 'LIVE 3D ARENA', acc: '#00e5ff' },
        { x: dist * 0.65, z: -dist * 0.78, rot: -0.48, l1: 'STAR HUNT', l2: '2X OVERDRIVE', acc: '#ff00c8' }
      ];
      specs.forEach((sp, i) => {
        const grp = new THREE.Group();
        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 18.0, 5.2),
          new THREE.MeshStandardMaterial({ color: 0x090f24, metalness: 0.85, roughness: 0.25 })
        );
        tower.position.y = 9.0;
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(8.8, 4.4),
          new THREE.MeshBasicMaterial({ map: makeBillTex(sp.l1, sp.l2, sp.acc) })
        );
        screen.position.set(0, 13.5, 2.72);
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(2.8, 18, 16, 1, true),
          new THREE.MeshBasicMaterial({
            color: sp.acc,
            transparent: true,
            opacity: 0.11,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        beam.position.set(0, 24.5, 0);
        beam.rotation.x = Math.PI;
        grp.add(tower, screen, beam);
        grp.position.set(sp.x, floorY, sp.z);
        grp.rotation.y = sp.rot;
        this.boardGroup.add(grp);
        this.ambientProps.push({ mesh: beam, kind: 'sway', amp: 0.28, speed: 0.9, phase: i * 1.7 });
      });
    }
  }

  // Drops biome-styled bridge stilts / marble columns / lava struts / neon pylons under elevated roads!
  _buildBridgeSupports(biome) {
    const tiles = this.board?.tiles || [];
    const landmasses = this.board?.landmasses || [];
    const floorY = -4.2;

    const pillarCol =
      biome === 'tropical'
        ? 0x7c4a1d
        : biome === 'frost'
        ? 0x93c5fd
        : biome === 'volcano'
        ? 0x2a1814
        : biome === 'sky'
        ? 0xf5f5f4
        : biome === 'haunted'
        ? 0x322548
        : biome === 'candy'
        ? 0xffffff
        : 0x1e293b;

    const pillarMat = new THREE.MeshStandardMaterial({
      color: pillarCol,
      roughness: biome === 'cyber' || biome === 'classic_v1' ? 0.3 : 0.65,
      metalness: biome === 'cyber' || biome === 'classic_v1' ? 0.78 : 0.15
    });

    tiles.forEach((t, idx) => {
      // Place support stilts on every 2nd bridge tile not already resting on a landmass!
      if (idx % 2 !== 0 && t.type !== 'NEXUS') return;
      if (biome === 'sky' && t.y > 4.0) return; // Upper cloud bridges float magically!
      const insideLand = landmasses.some((lm) => Math.hypot(t.x - lm.x, t.z - lm.z) < lm.r * 0.88);
      if (insideLand) return;
      const h = t.y - 0.25 - floorY;
      if (h < 1.0) return;
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, h, 8), pillarMat);
      stilt.position.set(t.x, floorY + h / 2, t.z);
      this.boardGroup.add(stilt);
    });
  }

  // ==================== ORGANIC INTERIOR BOARD DIORAMA PROPS ====================
  // Scatters Mario/Pummel/LEGO-style 3D props into open pockets INSIDE the board roads (never overlapping tiles!)
  _buildInteriorDioramaProps(biome, wScale = 1.0) {
    if (!this.board?.tiles?.length) return;
    const tiles = this.board.tiles;
    const maxR = 22 * wScale;
    const step = 5.4 * Math.min(1.5, wScale);
    const placed = [];

    // Deterministic organic candidate grid
    let seed = (this.board.boardSeed || 1337) >>> 0;
    const nextRand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const candidates = [];
    for (let gx = -maxR; gx <= maxR; gx += step) {
      for (let gz = -maxR; gz <= maxR; gz += step) {
        const px = gx + (nextRand() - 0.5) * 2.2;
        const pz = gz + (nextRand() - 0.5) * 2.2;
        if (Math.hypot(px, pz) < 4.5) continue; // Keep central landmark clear
        const tooCloseTile = tiles.some((t) => Math.hypot(t.x - px, t.z - pz) < 5.0);
        if (!tooCloseTile) candidates.push({ x: px, z: pz });
      }
    }

    // Shuffle and pick up to 14 well-spaced interior scenic props!
    candidates.sort(() => nextRand() - 0.5);
    const chosen = [];
    for (const c of candidates) {
      if (chosen.length >= 14) break;
      if (chosen.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < 7.2)) continue;
      chosen.push(c);
    }

    chosen.forEach((pt, idx) => {
      const g = new THREE.Group();
      g.position.set(pt.x, -3.6, pt.z);
      g.rotation.y = nextRand() * Math.PI * 2;

      if (biome === 'tropical') {
        const sand = new THREE.Mesh(
          new THREE.CylinderGeometry(1.7, 2.5, 1.4, 8),
          new THREE.MeshStandardMaterial({ color: 0xf4d58d, roughness: 0.85 })
        );
        sand.position.y = 0.7;
        g.add(sand);
        if (idx % 2 === 0) {
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.28, 3.8, 6),
            new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.9 })
          );
          trunk.position.y = 3.1;
          trunk.rotation.z = 0.12;
          g.add(trunk);
          const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
          for (let f = 0; f < 4; f++) {
            const fa = (f / 4) * Math.PI * 2;
            const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.1, 5), leafMat);
            frond.position.set(Math.cos(fa) * 0.9, 4.9, Math.sin(fa) * 0.9);
            frond.rotation.z = Math.cos(fa) * -1.05;
            frond.rotation.x = Math.sin(fa) * 1.05;
            g.add(frond);
          }
        } else {
          // Glowing Tiki Torch!
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x78350f }));
          pole.position.y = 2.6;
          const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
          flame.position.y = 4.4;
          g.add(pole, flame);
          this.ambientProps.push({ mesh: flame, kind: 'float', baseY: 4.4, amp: 0.16, speed: 6.5, phase: idx });
        }
        if (idx % 2 === 0) {
          this.ambientProps.push({ mesh: g, kind: 'sway', amp: 0.055, speed: 1.7, phase: idx * 0.9 });
        }
      } else if (biome === 'frost') {
        const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
        if (idx % 2 === 0) {
          // Cute 3D Snowman!
          const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), snowMat); b1.position.y = 1.6;
          const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), snowMat); b2.position.y = 2.9;
          const nose = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 6), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
          nose.rotation.x = Math.PI / 2;
          nose.position.set(0, 2.95, 0.78);
          g.add(b1, b2, nose);
        } else {
          const pine = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.2, 7), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.75 }));
          pine.position.y = 2.8;
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 7), snowMat);
          cap.position.y = 4.3;
          g.add(pine, cap);
        }
      } else if (biome === 'volcano') {
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(1.5, 4.8, 5),
          new THREE.MeshStandardMaterial({ color: 0x291512, roughness: 0.9 })
        );
        spire.position.y = 2.4;
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.65, 0),
          new THREE.MeshStandardMaterial({ color: 0xff5500, emissive: 0xff3b00, emissiveIntensity: 1.5 })
        );
        crystal.position.y = 4.9;
        g.add(spire, crystal);
        this.ambientProps.push({ mesh: crystal, kind: 'spinFloat', baseY: 4.9, amp: 0.28, speed: 2.8, phase: idx });
      } else if (biome === 'sky') {
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
        for (let c = 0; c < 3; c++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), cloudMat);
          puff.position.set((c - 1) * 0.9, 1.6, 0);
          g.add(puff);
        }
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.38, 3.4, 10),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
        );
        pillar.position.y = 3.4;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        orb.position.y = 5.4;
        g.add(pillar, orb);
        this.ambientProps.push({ mesh: orb, kind: 'spinFloat', baseY: 5.4, amp: 0.3, speed: 2.6, phase: idx });
        this.ambientProps.push({ mesh: g, kind: 'float', baseY: -3.6, amp: 0.25, speed: 1.4, phase: idx * 0.8 });
      } else if (biome === 'haunted') {
        if (idx % 2 === 0) {
          const pump = new THREE.Mesh(
            new THREE.SphereGeometry(1.05, 10, 8),
            new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.8 })
          );
          pump.scale.set(1.15, 0.85, 1.15);
          pump.position.y = 1.6;
          g.add(pump);
        } else {
          const stone = new THREE.Mesh(
            new THREE.BoxGeometry(1.4, 2.6, 0.45),
            new THREE.MeshStandardMaterial({ color: 0x3f3754, roughness: 0.9 })
          );
          stone.position.y = 2.1;
          stone.rotation.z = 0.08;
          const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
          wisp.position.set(0, 3.8, 0);
          g.add(stone, wisp);
          this.ambientProps.push({ mesh: wisp, kind: 'float', baseY: 3.8, amp: 0.42, speed: 3.0, phase: idx * 1.1 });
        }
      } else if (biome === 'candy') {
        const cols = [0xff4da6, 0x2dd4bf, 0xfbbf24, 0xc084fc];
        const col = cols[idx % cols.length];
        if (idx % 2 === 0) {
          const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
          stick.position.y = 2.5;
          const head = new THREE.Mesh(
            new THREE.CylinderGeometry(1.2, 1.2, 0.36, 16),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 })
          );
          head.rotation.x = Math.PI / 2;
          head.position.y = 4.6;
          g.add(stick, head);
          this.ambientProps.push({ mesh: head, kind: 'spin', speed: 1.5, phase: idx });
        } else {
          const gum = new THREE.Mesh(
            new THREE.SphereGeometry(1.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
          );
          gum.position.y = 1.0;
          gum.scale.y = 1.3;
          g.add(gum);
        }
      } else {
        const col = idx % 2 === 0 ? 0x00e5ff : 0xff00c8;
        const spire = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 4.6, 1.2),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 })
        );
        spire.position.y = 2.4;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 8, 20), new THREE.MeshBasicMaterial({ color: col }));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 4.5;
        g.add(spire, ring);
        this.ambientProps.push({ mesh: ring, kind: 'spinFloat', baseY: 4.5, amp: 0.24, speed: 2.4, phase: idx });
      }

      this.sceneryGroup.add(g);
      placed.push(pt);
    });
  }

  // ==================== DYNAMIC MULTI-BOARD BUILDER ====================
  loadBoard(boardId, boardSize = 'standard', seed = null) {
    this.board = getBoard(boardId, boardSize, seed);
    const theme = this.board.theme;
    const wScale = this.board.worldScale || 1.0;

    // Clear previous board & landmark meshes
    while (this.boardGroup.children.length > 0) this.boardGroup.remove(this.boardGroup.children[0]);
    while (this.landmarkGroup.children.length > 0) this.landmarkGroup.remove(this.landmarkGroup.children[0]);
    this.tileMeshes = [];
    this.tilePickTargets = [];
    this.portalRings = [];
    this.portalUniforms = [];
    this.nexusRings = [];
    this.ambientProps = [];
    this.highlightedTileIds.clear();
    this._clearBranchArrows();
    this.syncTileMines(new Map());
    this.syncFluxCaches(new Set());
    this.clearDuelStage3D?.();
    this.showBossDrone(false);

    // Apply Biome Sky Dome Gradient, Fog, Lighting, Bloom & Floor Shader Mode!
    this.scene.background.setHex(theme.bg);
    this.scene.fog.color.setHex(theme.fog);
    this.scene.fog.density = theme.daylight ? Math.min(theme.fogDensity ?? 0.004, 0.0042) : (theme.fogDensity ?? 0.0085);
    if (this.skyUniforms) {
      const skyMap = {
        tropical: [0x0284c7, 0x93e2ff, 0x0e7490],
        frost: [0x3b82f6, 0xe0f2fe, 0x93c5fd],
        volcano: [0x120302, 0x5c1808, 0x260904],
        sky: [0x2563eb, 0xfef08a, 0xfde68a],
        haunted: [0x0c061c, 0x3b1d66, 0x160d2b],
        candy: [0xf472b6, 0xfff1f2, 0xfbcfe8],
        cyber: [0x030510, 0x131b3d, 0x060814],
        classic_v1: [0x060612, 0x1b243b, 0x0f0f1a]
      };
      const [zen, hor, gnd] = skyMap[this.board.biome] || skyMap.cyber;
      this.baseSkyColors = [zen, hor, gnd];
      this.skyUniforms.uZenithColor.value.setHex(zen);
      this.skyUniforms.uHorizonColor.value.setHex(hor);
      this.skyUniforms.uGroundColor.value.setHex(gnd);
      this.skyUniforms.uSkyMode.value = theme.floorMode ?? 5;
    }
    this.baseFog = {
      color: theme.fog,
      density: theme.daylight ? Math.min(theme.fogDensity ?? 0.004, 0.0042) : (theme.fogDensity ?? 0.0085)
    };
    this.baseLighting = {
      hemiInt: theme.hemiInt ?? 1.0,
      dirInt: theme.dirInt ?? 1.2,
      hemiSky: theme.hemiSky ?? 0xffffff,
      westLight: theme.westLight,
      eastLight: theme.eastLight
    };
    this.targetFloorY = -4.2;
    if (this.floorMesh) this.floorMesh.position.y = -4.2;
    this.baseFloorWave = [...(theme.floorWave || [0.35, 0.92, 0.96])];
    this.hemiLight.color.setHex(theme.hemiSky ?? 0xffffff);
    this.hemiLight.groundColor.setHex(theme.hemiGround ?? 0x16122c);
    this.hemiLight.intensity = theme.hemiInt ?? 1.0;
    if (this.dirLight) this.dirLight.intensity = theme.dirInt ?? 1.2;
    this.westLight.color.setHex(theme.westLight);
    this.eastLight.color.setHex(theme.eastLight);
    this.orbitalRing.visible = this.board.biome === 'cyber' || this.board.biome === 'classic_v1';
    this.orbitalRing.material.color.setHex(theme.coreColor);
    this.orbitalRing.scale.setScalar(wScale);
    if (this.starField) this.starField.visible = !theme.daylight;
    if (this.bloomPass) {
      // HDR-selective bloom (>1.12 dark / >1.45 daylight) prevents hazy white/dim fog veil while keeping stars & neon crisp!
      this.bloomPass.threshold = theme.daylight ? 1.45 : 1.12;
      this.bloomPass.strength = theme.daylight ? 0.14 : Math.min(0.26, (theme.bloomStrength ?? 0.34) * 0.65);
      this.bloomPass.radius = theme.daylight ? 0.22 : 0.26;
    }
    this.renderer.toneMappingExposure = theme.daylight ? 1.04 : 1.12;

    this.floorUniforms.uFloorMode.value = theme.floorMode ?? 5;
    this.floorUniforms.uFadeMax.value = 92.0 * wScale;
    this.floorUniforms.uBaseColor.value.set(...theme.floorBase);
    this.floorUniforms.uWaveColor.value.set(...theme.floorWave);

    this._buildBiomeScenery(this.board.biome);
    // Push outer biome scenery ring outward cleanly on Standard / Grand maps without stretching props!
    if (wScale > 1.01) {
      this.sceneryGroup.children.forEach((child) => {
        child.position.x *= wScale;
        child.position.z *= wScale;
      });
    }
    this._buildBiomeLandmasses(this.board.biome);
    this._buildBridgeSupports(this.board.biome);
    this._buildInteriorDioramaProps(this.board.biome, wScale);

    // Configure Live Biome Weather Particles
    if (this.weatherMat) {
      const b = this.board.biome;
      if (b === 'frost') {
        this.weatherMat.color.setHex(0xffffff);
        this.weatherMat.size = 0.42;
        this.weatherConfig = { vy: -2.2, vx: 0.9, bob: false };
      } else if (b === 'volcano') {
        this.weatherMat.color.setHex(0xff7b00);
        this.weatherMat.size = 0.38;
        this.weatherConfig = { vy: 2.8, vx: 0.4, bob: false };
      } else if (b === 'haunted') {
        this.weatherMat.color.setHex(0x4ade80);
        this.weatherMat.size = 0.44;
        this.weatherConfig = { vy: 0.35, vx: 0.25, bob: true };
      } else if (b === 'candy') {
        this.weatherMat.color.setHex(0xff66b2);
        this.weatherMat.size = 0.4;
        this.weatherConfig = { vy: -1.4, vx: 0.7, bob: true };
      } else if (b === 'tropical' || b === 'sky') {
        this.weatherMat.color.setHex(0xfef08a);
        this.weatherMat.size = 0.32;
        this.weatherConfig = { vy: 0.55, vx: 0.65, bob: true };
      } else {
        this.weatherMat.color.setHex(0x00e5ff);
        this.weatherMat.size = 0.34;
        this.weatherConfig = { vy: -4.2, vx: 0, bob: false };
      }
      this.baseWeatherConfig = { ...this.weatherConfig, color: this.weatherMat.color.getHex(), size: this.weatherMat.size };
    }

    // Build Biome-Specific Central Landmark
    if (this.board.biome === 'tropical') {
      // Sunlit Tiki Shrine Pedestal beneath Lagoon Hub
      const rock = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 3.8, 4.4, 10),
        new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.85 })
      );
      rock.position.set(0, -2.3, 0);
      this.landmarkGroup.add(rock);
      const tikiRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.9, 0.14, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      tikiRing.rotation.x = Math.PI / 2;
      tikiRing.position.y = -0.8;
      this.landmarkGroup.add(tikiRing);
      this.nexusRings.push(tikiRing);
    } else if (this.board.biome === 'frost') {
      // Giant Spinning Frozen Aurora Ice Crystal in the center of Glacier Peak!
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.8, 0),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.75,
          roughness: 0.1,
          metalness: 0.25,
          transparent: true,
          opacity: 0.88
        })
      );
      crystal.scale.set(0.85, 1.6, 0.85);
      crystal.position.set(0, 1.8, 0);
      this.landmarkGroup.add(crystal);
      this.nexusRings.push(crystal);

      const aurora = new THREE.Mesh(
        new THREE.TorusGeometry(4.2, 0.08, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })
      );
      aurora.position.set(0, 1.8, 0);
      aurora.rotation.x = Math.PI / 2.2;
      this.landmarkGroup.add(aurora);
      this.nexusRings.push(aurora);
    } else if (this.board.biome === 'volcano') {
      // Erupting Central Obsidian Volcano Cone & Magma Rings
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 3.8, 4.8, 12),
        new THREE.MeshStandardMaterial({ color: 0x291512, roughness: 0.9 })
      );
      cone.position.set(0, -2.3, 0);
      this.landmarkGroup.add(cone);

      const lavaCore = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.12, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0xff5500 })
      );
      lavaCore.rotation.x = Math.PI / 2;
      lavaCore.position.y = -0.9;
      this.landmarkGroup.add(lavaCore);
      this.nexusRings.push(lavaCore);
    } else if (this.board.biome === 'sky') {
      // Soaring Golden Marble Sun-Spire Column climbing through the Twin Helix!
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.6, 15, 16),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.15 })
      );
      pillar.position.set(0, 3.2, 0);
      this.landmarkGroup.add(pillar);

      for (let i = 0; i < 5; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(3.8 - i * 0.4, 0.08, 8, 36),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = i * 1.7;
        this.landmarkGroup.add(ring);
        this.nexusRings.push(ring);
      }
    } else if (this.board.biome === 'haunted') {
      // Eerie Haunted Clocktower Spire & Floating Spectral Green Rings
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 2.3, 5.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x261a38, roughness: 0.85 })
      );
      tower.position.set(0, -2.5, 0);
      this.landmarkGroup.add(tower);

      const ghostRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.3, 0.11, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.8 })
      );
      ghostRing.rotation.x = Math.PI / 2.2;
      ghostRing.position.set(0, -1.5, 0);
      this.landmarkGroup.add(ghostRing);
      this.nexusRings.push(ghostRing);
    } else if (this.board.biome === 'candy') {
      // Giant Spinning Frosted Sprinkle Donut Pedestal beneath the Sugar Hub!
      const cakeBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 3.4, 3.8, 16),
        new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.4 })
      );
      cakeBase.position.set(0, -2.2, 0);
      this.landmarkGroup.add(cakeBase);

      const donut = new THREE.Mesh(
        new THREE.TorusGeometry(3.5, 0.78, 16, 36),
        new THREE.MeshStandardMaterial({ color: 0xff4da6, roughness: 0.25, metalness: 0.1 })
      );
      donut.rotation.x = Math.PI / 2;
      donut.position.y = -1.2;
      this.landmarkGroup.add(donut);
      this.nexusRings.push(donut);

      const sprinkleRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.5, 0.14, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      sprinkleRing.rotation.x = Math.PI / 2;
      sprinkleRing.position.y = -0.5;
      this.landmarkGroup.add(sprinkleRing);
      this.nexusRings.push(sprinkleRing);
    } else if (this.board.biome === 'classic_v1') {
      // Classic v1.0 Glowing Torus Ring Tribute floating under Nexus!
      const v1Torus = new THREE.Mesh(
        new THREE.TorusGeometry(4.2, 0.45, 14, 48),
        new THREE.MeshStandardMaterial({ color: 0x1b243b, roughness: 0.25, metalness: 0.85 })
      );
      v1Torus.rotation.x = Math.PI / 2;
      v1Torus.position.y = -1.6;
      const v1Strip = new THREE.Mesh(
        new THREE.TorusGeometry(4.2, 0.1, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x00e5ff })
      );
      v1Strip.rotation.x = Math.PI / 2;
      v1Strip.position.y = -1.15;
      this.landmarkGroup.add(v1Torus, v1Strip);
      this.nexusRings.push(v1Torus, v1Strip);
    } else {
      // Cyber Metro Central Monolith Core (sits cleanly beneath the elevated Sky Monorail!)
      const monolith = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 6.4, 2.8),
        new THREE.MeshStandardMaterial({ color: 0x0b152a, metalness: 0.9, roughness: 0.2 })
      );
      monolith.position.set(0, -1.6, 0);
      this.landmarkGroup.add(monolith);

      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.6 + i * 0.45, 0.06, 8, 4),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00ffea : 0xffe600, transparent: true, opacity: 0.72 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -2.4 + i * 1.65;
        this.landmarkGroup.add(ring);
        this.nexusRings.push(ring);
      }
    }

    // Build 8 Distinct Sculpted Per-Biome 3D Track Architectures (Boardwalk / Ice Chute / Basalt Lava / Marble Viaduct / Gothic Cobble / Candy Coaster / Mag-Lev Girder / Retro Highway!)
    this._buildBiomeTracks(theme);

    // Biome-Specific Sculpted Tile Pad Shapes (Hexagons / Flagstones / Cookies / Marble Medallions / Cyber Squares!)
    const padShapeByBiome = {
      tropical: { sides: 16, rimSides: 24, rot: 0 },
      frost: { sides: 6, rimSides: 6, rot: Math.PI / 6 },
      volcano: { sides: 5, rimSides: 5, rot: 0 },
      sky: { sides: 20, rimSides: 28, rot: 0 },
      haunted: { sides: 4, rimSides: 4, rot: Math.PI / 4 },
      candy: { sides: 12, rimSides: 24, rot: 0 },
      cyber: { sides: 4, rimSides: 4, rot: Math.PI / 4 },
      classic_v1: { sides: 4, rimSides: 4, rot: Math.PI / 4 }
    };
    const padShape = padShapeByBiome[this.board.biome] || { sides: 8, rimSides: 24, rot: 0 };

    // Build Biome-Styled Tile Pads
    this.board.tiles.forEach((tile) => {
      const meta = TILE_TYPES[tile.type];
      const isNexus = tile.type === 'NEXUS';
      const padRadius = isNexus ? 1.72 : 1.18;

      const tileGroup = new THREE.Group();
      tileGroup.position.set(tile.x, tile.y, tile.z);

      const baseMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(padRadius, padRadius * 1.12, 0.46, padShape.sides),
        new THREE.MeshStandardMaterial({
          color: theme.padBase ?? 0x141d38,
          roughness: theme.daylight ? 0.42 : 0.26,
          metalness: theme.daylight ? 0.18 : 0.82
        })
      );
      baseMesh.rotation.y = padShape.rot;
      baseMesh.receiveShadow = true;
      baseMesh.castShadow = true;
      baseMesh.position.y = -0.02;
      baseMesh.userData.tileId = tile.id;
      tileGroup.add(baseMesh);
      this.tilePickTargets.push(baseMesh);

      const topDisc = new THREE.Mesh(
        new THREE.CircleGeometry(padRadius * 0.84, 24),
        new THREE.MeshBasicMaterial({ map: createTileLabelTexture(meta.short, meta.hex, theme.padTopBg || '#0d1226') })
      );
      topDisc.rotation.x = -Math.PI / 2;
      topDisc.position.y = 0.22;
      tileGroup.add(topDisc);

      const rimMat = new THREE.MeshStandardMaterial({
        color: meta.color,
        emissive: meta.color,
        emissiveIntensity: isNexus ? 1.9 : 1.3
      });
      const rim = new THREE.Mesh(new THREE.TorusGeometry(padRadius * 0.98, isNexus ? 0.11 : 0.08, 10, padShape.rimSides), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.z = padShape.rot;
      rim.position.y = 0.17;
      tileGroup.add(rim);

      if (tile.type === 'PORTAL') {
        const portalRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.2, 0.08, 12, 32),
          new THREE.MeshBasicMaterial({ color: 0xff00c8 })
        );
        portalRing.position.y = 1.65;
        tileGroup.add(portalRing);
        this.portalRings.push(portalRing);

        const pUni = { uTime: { value: 0 } };
        this.portalUniforms.push(pUni);
        const vortex = new THREE.Mesh(
          new THREE.CircleGeometry(1.1, 32),
          new THREE.ShaderMaterial({
            vertexShader: PORTAL_VORTEX_VERT,
            fragmentShader: PORTAL_VORTEX_FRAG,
            uniforms: pUni,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        vortex.position.y = 0;
        portalRing.add(vortex);
      }

      if (tile.type === 'SHOP') {
        // Sculpted Mario Party 3D Item Shop Merchant Kiosk (wooden booth + striped awning + faceted emerald gem!)
        const kiosk = new THREE.Group();
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
        const counter = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 0.78), woodMat);
        counter.position.y = 0.36;
        kiosk.add(counter);
        for (const sx of [-0.68, 0.68]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.55, 8), woodMat);
          post.position.set(sx, 0.8, -0.22);
          kiosk.add(post);
        }
        const awGreen = new THREE.MeshPhysicalMaterial({ color: 0x00ffea, roughness: 0.25, clearcoat: 0.7 });
        const awWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.7 });
        for (let s = 0; s < 5; s++) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 1.15), s % 2 === 0 ? awGreen : awWhite);
          st.position.set(-0.68 + s * 0.34, 1.62, 0.05);
          st.rotation.x = 0.25;
          kiosk.add(st);
        }
        const shopGem = createGem3D(0x00ffea, 0.68);
        shopGem.position.set(0, 2.32, 0);
        kiosk.add(shopGem);
        kiosk.position.set(0, 0.1, -1.62);
        tileGroup.add(kiosk);
        this.portalRings.push(shopGem);
      } else if (tile.type === 'BONUS') {
        // Spinning Embossed 3D Golden Treasure Coin!
        const coin = createCoin3D(0.75);
        coin.position.y = 1.45;
        tileGroup.add(coin);
        this.portalRings.push(coin);
      } else if (tile.type === 'CHAOS') {
        // Floating 3D Ultraviolet Chaos Orb + Tilted Halo!
        const orbGrp = new THREE.Group();
        orbGrp.position.y = 1.5;
        const orb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.32, 0),
          new THREE.MeshStandardMaterial({ color: 0xbd00ff, emissive: 0xbd00ff, emissiveIntensity: 1.35, metalness: 0.4, roughness: 0.2 })
        );
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 20), new THREE.MeshBasicMaterial({ color: 0xe0aaff }));
        halo.rotation.x = Math.PI / 3;
        orbGrp.add(orb, halo);
        tileGroup.add(orbGrp);
        this.portalRings.push(orbGrp);
      } else if (tile.type === 'TRAP') {
        // 4 Sculpted Crimson Hazard Spikes around the pad rim!
        const spikeMat = new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff0033, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.5 });
        for (let s = 0; s < 4; s++) {
          const sa = (s / 4) * Math.PI * 2 + Math.PI / 4;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 6), spikeMat);
          sp.position.set(Math.cos(sa) * 0.95, 0.44, Math.sin(sa) * 0.95);
          tileGroup.add(sp);
        }
      } else if (tile.type === 'BOOST') {
        // Glowing 3D Forward Boost Chevron hovering over the pad!
        const chev = new THREE.Mesh(
          new THREE.ConeGeometry(0.36, 0.72, 4),
          new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 1.4, metalness: 0.3, roughness: 0.2 })
        );
        chev.rotation.z = -Math.PI / 2;
        chev.position.y = 1.25;
        tileGroup.add(chev);
        this.portalRings.push(chev);
      } else if (tile.type === 'BANK') {
        // Sculpted Mario Party 3D Golden Vault Bank Safe + Live Floating Jackpot Counter!
        const vault = new THREE.Group();
        const steelMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.24, clearcoat: 0.85 });
        const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.4, metalness: 0.85, roughness: 0.16, clearcoat: 1.0 });
        const safeBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.38, 1.15), steelMat);
        safeBox.position.y = 0.7;
        const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.46, 0.92), goldMat);
        goldFrame.position.y = 0.7;
        const dial = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), goldMat);
        dial.position.set(0, 0.72, 0.6);
        const topCoin = createCoin3D(0.72);
        topCoin.position.set(0, 1.88, 0);
        vault.add(safeBox, goldFrame, dial, topCoin);
        vault.position.set(0, 0.08, -1.68);
        tileGroup.add(vault);
        this.portalRings.push(topCoin);

        if (typeof document !== 'undefined') {
          const mat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
          const spr = new THREE.Sprite(mat);
          spr.scale.set(2.35, 0.92, 1);
          spr.position.set(0, 2.95, -1.68);
          spr.renderOrder = 22;
          tileGroup.add(spr);
          this.bankJackpotSprite = spr;
          this.updateBankJackpot(6);
        }
      } else if (tile.type === 'LUCKY') {
        // Spinning 3D Emerald Four-Leaf Clover + Golden Halo!
        const clover = new THREE.Group();
        const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.65, roughness: 0.18, clearcoat: 0.95 });
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), leafMat);
          leaf.scale.set(1.1, 0.45, 1.1);
          leaf.position.set(Math.cos(a) * 0.26, 0.08, Math.sin(a) * 0.26);
          clover.add(leaf);
        }
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 22), new THREE.MeshBasicMaterial({ color: 0xffe600 }));
        halo.rotation.x = Math.PI / 2;
        clover.add(halo);
        clover.position.y = 1.48;
        tileGroup.add(clover);
        this.portalRings.push(clover);
      } else if (tile.type === 'SHRINE') {
        // Sculpted 3D Phantom Heist Shrine (Mario Party "Boo House" Spectral Obelisk!)
        const shrine = new THREE.Group();
        const obMat = new THREE.MeshPhysicalMaterial({ color: 0x1e1b4b, emissive: 0x581c87, emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.22, clearcoat: 0.9 });
        const trimMat = new THREE.MeshPhysicalMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.9, roughness: 0.18 });
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.35, 6), obMat);
        ped.position.y = 0.68;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 22), trimMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 1.38;

        // Floating Glossy 3D Spectral Phantom Mascot above shrine!
        const ghost = new THREE.Group();
        const ghostMat = new THREE.MeshPhysicalMaterial({ color: 0xf5f3ff, emissive: 0xa855f7, emissiveIntensity: 0.55, roughness: 0.14, clearcoat: 1.0, transparent: true, opacity: 0.92 });
        const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), ghostMat);
        const gSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 12), ghostMat);
        gSkirt.position.y = -0.28;
        gSkirt.rotation.x = Math.PI;
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
        const eL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
        eL.position.set(-0.14, 0.06, 0.36);
        const eR = eL.clone();
        eR.position.x = 0.14;
        ghost.add(gHead, gSkirt, eL, eR);
        ghost.position.y = 2.08;

        shrine.add(ped, ring, ghost);
        shrine.position.set(0, 0.06, -1.65);
        tileGroup.add(shrine);
        this.portalRings.push(ghost);
      }

      const zoneColor = this.board.zones[tile.zone]?.color || '#00e5ff';
      const hlMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(zoneColor),
        transparent: true,
        opacity: 0
      });
      const hlRing = new THREE.Mesh(new THREE.TorusGeometry(padRadius * 1.28, 0.095, 10, 28), hlMat);
      hlRing.rotation.x = Math.PI / 2;
      hlRing.position.y = 0.55;
      tileGroup.add(hlRing);

      this.boardGroup.add(tileGroup);
      this.tileMeshes[tile.id] = {
        group: tileGroup,
        rim,
        rimMat,
        hlRing,
        hlMat,
        baseIntensity: isNexus ? 1.9 : 1.3
      };
    });

    this._buildTollGates();
  }

  // ==================== INTERACTIVE 3D SHORTCUT TOLL GATES ====================
  _buildTollGates() {
    this.tollGateMeshes?.clear();
    const gates = this.board?.tollGates || [];
    gates.forEach((gate) => {
      const fromTile = this.board.tiles[gate.fromId];
      const toTile = this.board.tiles[gate.toId];
      if (!fromTile || !toTile) return;

      const pA = new THREE.Vector3(fromTile.x, fromTile.y, fromTile.z);
      const pB = new THREE.Vector3(toTile.x, toTile.y, toTile.z);
      const mid = pA.clone().lerp(pB, 0.46);

      const arch = new THREE.Group();
      arch.position.set(mid.x, mid.y + 0.15, mid.z);
      arch.lookAt(pB.x, mid.y + 0.15, pB.z);

      const pillarMat = new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        metalness: 0.72,
        roughness: 0.22,
        clearcoat: 0.85
      });
      const goldMat = new THREE.MeshPhysicalMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        metalness: 0.85,
        roughness: 0.18
      });
      const barrierMat = new THREE.MeshStandardMaterial({
        color: 0xff2a54,
        emissive: 0xff2a54,
        emissiveIntensity: 1.45,
        transparent: true,
        opacity: 0.82
      });

      const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.7, 10), pillarMat);
      leftPillar.position.set(-1.32, 1.35, 0);
      const rightPillar = leftPillar.clone();
      rightPillar.position.x = 1.32;

      const capL = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
      capL.position.set(-1.32, 2.86, 0);
      const capR = capL.clone();
      capR.position.x = 1.32;

      const header = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.28, 0.34), goldMat);
      header.position.set(0, 2.65, 0);

      // Animated Twin Laser Barrier Bars (retract upward & flash emerald when Toll is paid!)
      const barGroup = new THREE.Group();
      const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.48, 8), barrierMat);
      bar1.rotation.z = Math.PI / 2;
      bar1.position.y = 0.85;
      const bar2 = bar1.clone();
      bar2.position.y = 1.55;
      barGroup.add(bar1, bar2);

      arch.add(leftPillar, rightPillar, capL, capR, header, barGroup);

      // Floating crisp "🌉 5⚡ TOLL" Sign Sprite above arch!
      if (typeof document !== 'undefined') {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 96;
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'rgba(10, 14, 30, 0.9)';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(8, 8, 240, 80, 22);
        ctx.fill();
        ctx.stroke();
        ctx.font = '900 34px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = '#ffe600';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🌉 ${gate.cost}⚡ TOLL`, 128, 49);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
        spr.scale.set(2.3, 0.86, 1);
        spr.position.set(0, 3.55, 0);
        spr.renderOrder = 22;
        arch.add(spr);
      }

      this.boardGroup.add(arch);
      this.tollGateMeshes.set(`${gate.fromId}->${gate.toId}`, { arch, barGroup, barrierMat, worldPos: mid.clone() });
    });
  }

  openTollGate3D(fromId, toId) {
    const entry = this.tollGateMeshes?.get(`${fromId}->${toId}`);
    if (!entry) return;
    const { barGroup, barrierMat, worldPos } = entry;
    barrierMat.color.setHex(0x00ff9d);
    barrierMat.emissive.setHex(0x00ff9d);
    this._spawnBurstAt(worldPos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x00ff9d, 28);
    this.spawn3DShockwave(worldPos, '#00ff9d');

    this.activeAnimations.push({
      startTime: performance.now(),
      duration: 1800,
      update: (t) => {
        if (t < 0.2) {
          const p = t / 0.2;
          barGroup.position.y = p * 1.35;
          barrierMat.opacity = 0.82 * (1 - p * 0.85);
        } else if (t < 0.78) {
          barGroup.position.y = 1.35;
          barrierMat.opacity = 0.12;
        } else {
          const p = (t - 0.78) / 0.22;
          barGroup.position.y = 1.35 * (1 - p);
          barrierMat.opacity = 0.12 + p * 0.7;
        }
      },
      done: () => {
        barGroup.position.y = 0;
        barrierMat.opacity = 0.82;
        barrierMat.color.setHex(0xff2a54);
        barrierMat.emissive.setHex(0xff2a54);
      }
    });
  }

  // ==================== 8-WORLD SCULPTED 3D TRACK ARCHITECTURES ====================
  _buildBiomeTracks(theme) {
    const biome = this.board.biome;
    const isCityGrid = this.board.layoutStyle === 'city_grid';
    const worldUp = new THREE.Vector3(0, 1, 0);
    const tmpRight = new THREE.Vector3();
    const tmpUp = new THREE.Vector3();
    const tmpMat = new THREE.Matrix4();
    const tmpRot = new THREE.Matrix4();
    const tmpScale = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    const getFrame = (curve, u) => {
      const clampedU = Math.max(0.0001, Math.min(0.9999, u));
      const pos = curve.getPointAt(clampedU);
      const tan = curve.getTangentAt(clampedU).normalize();
      tmpRight.crossVectors(tan, worldUp);
      if (tmpRight.lengthSq() < 0.0001) tmpRight.set(1, 0, 0);
      else tmpRight.normalize();
      tmpUp.crossVectors(tmpRight, tan).normalize();
      return { pos, tan, right: tmpRight.clone(), up: tmpUp.clone() };
    };

    const buildOffsetRail = (curve, sideOffset, yOffset, samples, closed, radius, mat) => {
      const rPts = [];
      for (let i = 0; i <= samples; i++) {
        const u = closed ? i / samples : i / samples;
        if (closed && i === samples) break;
        const f = getFrame(curve, u);
        rPts.push(
          f.pos
            .clone()
            .addScaledVector(f.right, sideOffset)
            .addScaledVector(f.up, yOffset)
        );
      }
      if (rPts.length < 2) return;
      const rCurve = new THREE.CatmullRomCurve3(rPts, closed, 'catmullrom', isCityGrid ? 0.06 : 0.35);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(rCurve, Math.max(36, samples * 2), radius, 7, closed), mat);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      this.boardGroup.add(mesh);
    };

    const isNearTile = (pt, minDist = 1.28) => {
      const d2 = minDist * minDist;
      for (let i = 0; i < this.board.tiles.length; i++) {
        const t = this.board.tiles[i];
        const dx = pt.x - t.x;
        const dz = pt.z - t.z;
        if (dx * dx + dz * dz < d2 && Math.abs(pt.y - t.y) < 1.8) return true;
      }
      return false;
    };

    // Collect instanced deck pieces & decorative posts across all track curves in one pass!
    const deckMatrices = [];
    const deckColors = [];
    const postMatrices = [];
    const lanternMatrices = [];
    const lanternColors = [];

    this.board.tracks.forEach((tr, trIdx) => {
      const pts = tr.ids.map((id) => {
        const t = this.board.tiles[id];
        return new THREE.Vector3(t.x, t.y - 0.2, t.z);
      });
      if (pts.length < 2) return;
      const curve = new THREE.CatmullRomCurve3(pts, tr.closed, 'catmullrom', isCityGrid ? 0.06 : 0.42);
      const len = Math.max(2, curve.getLength());
      const railSamples = Math.max(18, Math.min(72, Math.round(len * 1.1)));

      if (biome === 'tropical') {
        // 🌴 SUNBURST ATOLL: Twin Cedar Stringers + Wooden Boardwalk Cross-Planks + Hemp Rope Rails!
        const beamMat = new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.85, metalness: 0.05 });
        const ropeMat = new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.9, metalness: 0.02 });
        buildOffsetRail(curve, -0.62, -0.06, railSamples, tr.closed, 0.14, beamMat);
        buildOffsetRail(curve, 0.62, -0.06, railSamples, tr.closed, 0.14, beamMat);
        buildOffsetRail(curve, -0.84, 0.44, railSamples, tr.closed, 0.055, ropeMat);
        buildOffsetRail(curve, 0.84, 0.44, railSamples, tr.closed, 0.055, ropeMat);

        const plankCount = Math.max(8, Math.round(len / 0.62));
        const woodTones = [0xb0723b, 0x9b5f2b, 0xc38348, 0x8c5324];
        for (let i = 0; i < plankCount; i++) {
          const u = (i + 0.5) / plankCount;
          const f = getFrame(curve, u);
          const wobble = Math.sin(i * 1.7 + trIdx) * 0.035;
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpRot.makeRotationZ(wobble);
          tmpMat.multiply(tmpRot);
          tmpMat.setPosition(f.pos.x, f.pos.y + 0.05, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(woodTones[(i + trIdx) % woodTones.length]);

          if (i % 4 === 0 && !isNearTile(f.pos, 1.45)) {
            for (const side of [-0.84, 0.84]) {
              const pp = f.pos.clone().addScaledVector(f.right, side);
              const pm = new THREE.Matrix4().makeTranslation(pp.x, pp.y + 0.28, pp.z);
              postMatrices.push(pm);
            }
          }
        }
      } else if (biome === 'frost') {
        // ❄️ GLACIER PEAK: Glossy Translucent Crystal Ice-Chute + Twin Snow-Berm Bumpers + Ice Chevrons!
        const chuteMat = new THREE.MeshStandardMaterial({
          color: 0xa5d8ff,
          roughness: 0.12,
          metalness: 0.18,
          emissive: 0x1d4ed8,
          emissiveIntensity: 0.16
        });
        const chuteMesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, tr.closed ? 110 : 60, 0.64, 6, tr.closed),
          chuteMat
        );
        chuteMesh.scale.y = 1;
        this.boardGroup.add(chuteMesh);

        const snowRailMat = new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          roughness: 0.25,
          metalness: 0.1,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.35
        });
        buildOffsetRail(curve, -0.78, 0.24, railSamples, tr.closed, 0.16, snowRailMat);
        buildOffsetRail(curve, 0.78, 0.24, railSamples, tr.closed, 0.16, snowRailMat);

        const slabCount = Math.max(8, Math.round(len / 1.15));
        for (let i = 0; i < slabCount; i++) {
          const f = getFrame(curve, (i + 0.5) / slabCount);
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpMat.setPosition(f.pos.x, f.pos.y + 0.32, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(i % 2 === 0 ? 0xe0f2fe : 0x7dd3fc);
        }
      } else if (biome === 'volcano') {
        // 🌋 MAGMA CITADEL: Glowing Molten Magma Core + Heavy Jagged Basalt Stepping Slabs + Iron Spikes!
        const magmaCoreMat = new THREE.MeshStandardMaterial({
          color: 0xff6600,
          emissive: 0xff3b00,
          emissiveIntensity: 1.55,
          roughness: 0.3
        });
        const coreTube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, tr.closed ? 100 : 56, 0.34, 8, tr.closed),
          magmaCoreMat
        );
        coreTube.position.y = -0.14;
        this.boardGroup.add(coreTube);

        const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c1412, roughness: 0.65, metalness: 0.72 });
        buildOffsetRail(curve, -0.84, 0.04, railSamples, tr.closed, 0.11, ironMat);
        buildOffsetRail(curve, 0.84, 0.04, railSamples, tr.closed, 0.11, ironMat);

        const slabCount = Math.max(8, Math.round(len / 0.96));
        const basaltCols = [0x2c1b18, 0x3b231e, 0x221513];
        for (let i = 0; i < slabCount; i++) {
          const f = getFrame(curve, (i + 0.5) / slabCount);
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpRot.makeRotationY(Math.sin(i * 2.1 + trIdx) * 0.06);
          tmpMat.multiply(tmpRot);
          tmpMat.setPosition(f.pos.x, f.pos.y + 0.02, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(basaltCols[(i + trIdx) % basaltCols.length]);

          if (i % 3 === 0 && !isNearTile(f.pos, 1.45)) {
            for (const side of [-0.9, 0.9]) {
              const pp = f.pos.clone().addScaledVector(f.right, side);
              postMatrices.push(new THREE.Matrix4().makeTranslation(pp.x, pp.y + 0.32, pp.z));
            }
          }
        }
      } else if (biome === 'sky') {
        // ☁️ CLOUDTOP SANCTUARY: Ivory Marble Viaduct + Twin Gilded Gold Balustrades + Celestial Rings!
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.12 });
        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xd97706,
          emissiveIntensity: 0.25,
          roughness: 0.22,
          metalness: 0.78
        });
        buildOffsetRail(curve, -0.78, 0.36, railSamples, tr.closed, 0.085, goldMat);
        buildOffsetRail(curve, 0.78, 0.36, railSamples, tr.closed, 0.085, goldMat);
        buildOffsetRail(curve, 0, -0.1, railSamples, tr.closed, 0.42, marbleMat);

        const slabCount = Math.max(8, Math.round(len / 0.88));
        for (let i = 0; i < slabCount; i++) {
          const f = getFrame(curve, (i + 0.5) / slabCount);
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpMat.setPosition(f.pos.x, f.pos.y + 0.04, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(i % 2 === 0 ? 0xffffff : 0xfef3c7);

          if (i % 3 === 0 && !isNearTile(f.pos, 1.45)) {
            for (const side of [-0.78, 0.78]) {
              const pp = f.pos.clone().addScaledVector(f.right, side);
              postMatrices.push(new THREE.Matrix4().makeTranslation(pp.x, pp.y + 0.18, pp.z));
            }
          }
        }
      } else if (biome === 'haunted') {
        // 🎃 PHANTOM CARNIVAL: Gothic Cobblestone Corridor + Wrought-Iron Fences + Flickering Spirit Lanterns!
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e1930, roughness: 0.5, metalness: 0.75 });
        buildOffsetRail(curve, -0.86, 0.4, railSamples, tr.closed, 0.06, ironMat);
        buildOffsetRail(curve, 0.86, 0.4, railSamples, tr.closed, 0.06, ironMat);
        buildOffsetRail(curve, 0, -0.14, railSamples, tr.closed, 0.38, ironMat);

        const slabCount = Math.max(8, Math.round(len / 0.86));
        const cobbleCols = [0x3b2f4d, 0x2e2340, 0x47385c];
        for (let i = 0; i < slabCount; i++) {
          const f = getFrame(curve, (i + 0.5) / slabCount);
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpRot.makeRotationZ(Math.sin(i * 1.9 + trIdx) * 0.04);
          tmpMat.multiply(tmpRot);
          tmpMat.setPosition(f.pos.x, f.pos.y + 0.04, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(cobbleCols[(i + trIdx) % cobbleCols.length]);

          if (i % 4 === 1 && !isNearTile(f.pos, 1.48)) {
            const side = i % 8 === 1 ? -0.9 : 0.9;
            const pp = f.pos.clone().addScaledVector(f.right, side);
            postMatrices.push(new THREE.Matrix4().makeTranslation(pp.x, pp.y + 0.45, pp.z));
            lanternMatrices.push(new THREE.Matrix4().makeTranslation(pp.x, pp.y + 0.98, pp.z));
            lanternColors.push((i + trIdx) % 2 === 0 ? 0x4ade80 : 0xf97316);
          }
        }
      } else if (biome === 'candy') {
        // 🍭 SUGAR RUSH KINGDOM: Dual Pastel Coaster Rails (Pink & Mint) + Colorful Wafer-Cookie Cross-Ties!
        const pinkRailMat = new THREE.MeshStandardMaterial({ color: 0xff4da6, roughness: 0.2, metalness: 0.15 });
        const mintRailMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.2, metalness: 0.15 });
        buildOffsetRail(curve, -0.66, 0.12, railSamples, tr.closed, 0.14, pinkRailMat);
        buildOffsetRail(curve, 0.66, 0.12, railSamples, tr.closed, 0.14, mintRailMat);

        const tieCount = Math.max(10, Math.round(len / 0.64));
        const waferCols = [0xfff1f2, 0xfef08a, 0xa7f3d0, 0xfbcfe8, 0xe9d5ff];
        for (let i = 0; i < tieCount; i++) {
          const f = getFrame(curve, (i + 0.5) / tieCount);
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpMat.setPosition(f.pos.x, f.pos.y + 0.04, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(waferCols[(i + trIdx) % waferCols.length]);
        }
      } else if (biome === 'cyber') {
        // 🌃 CYBER METRO MATRIX: Elevated Industrial Steel Monorail Box-Girder + Dual Glowing Mag-Lev Strips!
        const stripMat = new THREE.MeshBasicMaterial({ color: tr.color });
        const centerConduitMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
        buildOffsetRail(curve, -0.78, 0.16, railSamples, tr.closed, 0.085, stripMat);
        buildOffsetRail(curve, 0.78, 0.16, railSamples, tr.closed, 0.085, stripMat);
        buildOffsetRail(curve, 0, 0.15, railSamples, tr.closed, 0.05, centerConduitMat);

        const plateCount = Math.max(8, Math.round(len / 0.96));
        for (let i = 0; i < plateCount; i++) {
          const f = getFrame(curve, (i + 0.5) / plateCount);
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpMat.setPosition(f.pos.x, f.pos.y - 0.02, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(i % 2 === 0 ? 0x0f172a : 0x1e293b);
        }
      } else {
        // 💠 CLASSIC v1.0 MAYHEM: Retro Synthwave Neon Light-Highway with Dual Cyan/Crimson Borders!
        const leftNeon = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
        const rightNeon = new THREE.MeshBasicMaterial({ color: 0xff2a54 });
        const deckMat = new THREE.MeshStandardMaterial({ color: 0x141a30, roughness: 0.3, metalness: 0.8 });
        buildOffsetRail(curve, 0, -0.1, railSamples, tr.closed, 0.52, deckMat);
        buildOffsetRail(curve, -0.76, 0.16, railSamples, tr.closed, 0.09, leftNeon);
        buildOffsetRail(curve, 0.76, 0.16, railSamples, tr.closed, 0.09, rightNeon);

        const barCount = Math.max(8, Math.round(len / 1.1));
        for (let i = 0; i < barCount; i++) {
          const f = getFrame(curve, (i + 0.5) / barCount);
          tmpMat.makeBasis(f.right, f.up, f.tan);
          tmpMat.setPosition(f.pos.x, f.pos.y + 0.16, f.pos.z);
          deckMatrices.push(tmpMat.clone());
          deckColors.push(i % 2 === 0 ? 0x00e5ff : 0xff2a54);
        }
      }
    });

    // Emit Instanced Deck Slabs / Planks / Cookies / Plates (single GPU draw call with real PBR bump grain!)
    if (deckMatrices.length > 0) {
      let deckGeo;
      let deckMat;
      const woodPbr = biome === 'tropical' ? getPBRTextures('wood') : null;
      const stonePbr = biome === 'sky' || biome === 'haunted' ? getPBRTextures('stone') : null;
      const volcPbr = biome === 'volcano' ? getPBRTextures('volcano') : null;
      if (biome === 'tropical') {
        deckGeo = new THREE.BoxGeometry(1.78, 0.14, 0.44);
        deckMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          bumpMap: woodPbr?.bumpMap || null,
          bumpScale: 0.06,
          roughness: 0.78,
          metalness: 0.04
        });
      } else if (biome === 'frost') {
        deckGeo = new THREE.BoxGeometry(1.18, 0.08, 0.36);
        deckMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.35,
          roughness: 0.1,
          clearcoat: 0.95
        });
      } else if (biome === 'volcano') {
        deckGeo = new THREE.BoxGeometry(1.86, 0.24, 0.76);
        deckMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          bumpMap: volcPbr?.bumpMap || null,
          bumpScale: 0.08,
          roughness: 0.85,
          metalness: 0.18
        });
      } else if (biome === 'sky') {
        deckGeo = new THREE.BoxGeometry(1.64, 0.18, 0.72);
        deckMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          bumpMap: stonePbr?.bumpMap || null,
          bumpScale: 0.04,
          roughness: 0.24,
          metalness: 0.12,
          clearcoat: 0.65
        });
      } else if (biome === 'haunted') {
        deckGeo = new THREE.BoxGeometry(1.78, 0.2, 0.72);
        deckMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          bumpMap: stonePbr?.bumpMap || null,
          bumpScale: 0.07,
          roughness: 0.82,
          metalness: 0.15
        });
      } else if (biome === 'candy') {
        deckGeo = new THREE.BoxGeometry(1.66, 0.16, 0.46);
        deckMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.2,
          metalness: 0.05,
          clearcoat: 0.9
        });
      } else if (biome === 'cyber') {
        deckGeo = new THREE.BoxGeometry(1.76, 0.26, 0.84);
        deckMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.86 });
      } else {
        deckGeo = new THREE.BoxGeometry(1.36, 0.07, 0.18);
        deckMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      }

      const inst = new THREE.InstancedMesh(deckGeo, deckMat, deckMatrices.length);
      inst.receiveShadow = true;
      inst.castShadow = biome !== 'classic_v1' && biome !== 'frost';
      for (let i = 0; i < deckMatrices.length; i++) {
        inst.setMatrixAt(i, deckMatrices[i]);
        inst.setColorAt(i, tmpColor.setHex(deckColors[i]));
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.boardGroup.add(inst);
    }

    // Emit Instanced Side Posts / Balusters / Volcano Spikes / Gothic Posts
    if (postMatrices.length > 0) {
      let postGeo;
      let postMat;
      if (biome === 'tropical') {
        postGeo = new THREE.CylinderGeometry(0.085, 0.105, 0.78, 6);
        postMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1b, roughness: 0.88 });
      } else if (biome === 'volcano') {
        postGeo = new THREE.ConeGeometry(0.14, 0.62, 5);
        postMat = new THREE.MeshStandardMaterial({ color: 0x261715, emissive: 0xff3b00, emissiveIntensity: 0.35, roughness: 0.6 });
      } else if (biome === 'sky') {
        postGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.54, 8);
        postMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3, metalness: 0.2 });
      } else {
        postGeo = new THREE.CylinderGeometry(0.065, 0.085, 0.92, 6);
        postMat = new THREE.MeshStandardMaterial({ color: 0x1e1930, roughness: 0.5, metalness: 0.8 });
      }
      const pInst = new THREE.InstancedMesh(postGeo, postMat, postMatrices.length);
      for (let i = 0; i < postMatrices.length; i++) pInst.setMatrixAt(i, postMatrices[i]);
      pInst.instanceMatrix.needsUpdate = true;
      this.boardGroup.add(pInst);
    }

    // Emit Haunted Manor Glowing Spirit Lantern Orbs!
    if (lanternMatrices.length > 0) {
      const lGeo = new THREE.OctahedronGeometry(0.18, 0);
      const lMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const lInst = new THREE.InstancedMesh(lGeo, lMat, lanternMatrices.length);
      for (let i = 0; i < lanternMatrices.length; i++) {
        lInst.setMatrixAt(i, lanternMatrices[i]);
        lInst.setColorAt(i, tmpColor.setHex(lanternColors[i]));
      }
      lInst.instanceMatrix.needsUpdate = true;
      if (lInst.instanceColor) lInst.instanceColor.needsUpdate = true;
      this.boardGroup.add(lInst);
    }
  }

  // ==================== LIVE 3D WORLD STATE VISUAL TRANSFORMATIONS ====================
  applyWorldEventVisual(biome, worldState = {}, triggerBurst = false) {
    if (!this.board) return;
    const baseSky = this.baseSkyColors || [0x030510, 0x131b3d, 0x060814];
    const baseFog = this.baseFog || { color: 0x131b3d, density: 0.008 };
    const baseLit = this.baseLighting || { hemiInt: 1.0, dirInt: 1.2, hemiSky: 0xffffff, westLight: 0x00e5ff, eastLight: 0xff00c8 };

    if (biome === 'tropical') {
      // High Tide literally raises the ocean water level around the boardwalks & islands!
      const isHigh = worldState.tide === 'HIGH';
      this.targetFloorY = isHigh ? -2.35 : -4.35;
      if (this.floorUniforms && this.baseFloorWave) {
        if (isHigh) this.floorUniforms.uWaveColor.value.set(0.55, 0.97, 1.0);
        else this.floorUniforms.uWaveColor.value.set(...this.baseFloorWave);
      }
      if (triggerBurst) {
        this.spawnShockwave(0, isHigh ? '#38bdf8' : '#fde047');
      }
    } else if (biome === 'haunted') {
      // Mario Party Horror Land Day/Night Shift: Dusk <-> Blood-Moon Midnight!
      const isNight = worldState.hauntedTime === 'MIDNIGHT';
      if (this.skyUniforms) {
        if (isNight) {
          this.skyUniforms.uZenithColor.value.setHex(0x06010e);
          this.skyUniforms.uHorizonColor.value.setHex(0x580a36);
          this.skyUniforms.uGroundColor.value.setHex(0x16041c);
        } else {
          this.skyUniforms.uZenithColor.value.setHex(baseSky[0]);
          this.skyUniforms.uHorizonColor.value.setHex(baseSky[1]);
          this.skyUniforms.uGroundColor.value.setHex(baseSky[2]);
        }
      }
      this.scene.fog.color.setHex(isNight ? 0x260824 : baseFog.color);
      this.scene.fog.density = isNight ? baseFog.density * 1.35 : baseFog.density;
      this.hemiLight.intensity = isNight ? baseLit.hemiInt * 0.72 : baseLit.hemiInt;
      if (this.dirLight) this.dirLight.intensity = isNight ? baseLit.dirInt * 0.62 : baseLit.dirInt;
      this.westLight.color.setHex(isNight ? 0xff2a54 : baseLit.westLight);
      this.eastLight.color.setHex(isNight ? 0xa855f7 : baseLit.eastLight);
      if (triggerBurst) {
        this.spawnShockwave(0, isNight ? '#ff2a54' : '#c084fc');
        this.triggerShake(0.32, 0.35);
      }
    } else if (biome === 'volcano') {
      // Volcano Pressure rises -> molten lava floor swells & glows brighter; Eruption shakes the entire arena!
      const p = worldState.volcanoPressure || 0;
      this.targetFloorY = -4.2 + p * 0.55;
      if (this.floorUniforms && this.baseFloorWave) {
        this.floorUniforms.uWaveColor.value.set(
          Math.min(1, this.baseFloorWave[0] + p * 0.1),
          Math.min(1, this.baseFloorWave[1] + p * 0.12),
          Math.min(1, this.baseFloorWave[2] + p * 0.08)
        );
      }
      if (triggerBurst) {
        this.triggerShake(0.75, 0.65);
        this.spawnShockwave(0, '#ff5500');
        const total = this.board.tiles.length;
        for (let k = 0; k < 4; k++) {
          const tid = Math.floor((k / 4) * total);
          this.spawnBurst(tid, k % 2 === 0 ? 0xff4500 : 0xffcc00, 30);
        }
      }
    } else if (biome === 'frost') {
      const isBlizzard = Boolean(worldState.blizzard);
      this.scene.fog.density = isBlizzard ? baseFog.density * 1.95 : baseFog.density;
      if (this.weatherConfig && this.baseWeatherConfig) {
        this.weatherConfig.vy = isBlizzard ? -5.8 : this.baseWeatherConfig.vy;
        this.weatherConfig.vx = isBlizzard ? 3.8 : this.baseWeatherConfig.vx;
      }
      if (triggerBurst) {
        this.spawnShockwave(0, isBlizzard ? '#7dd3fc' : '#ffffff');
      }
    } else if (biome === 'sky') {
      const isWind = Boolean(worldState.tailwind);
      if (this.weatherConfig && this.baseWeatherConfig) {
        this.weatherConfig.vx = isWind ? 4.4 : this.baseWeatherConfig.vx;
        this.weatherConfig.vy = isWind ? 1.2 : this.baseWeatherConfig.vy;
      }
      if (this.skyUniforms) {
        this.skyUniforms.uHorizonColor.value.setHex(isWind ? 0xfde047 : baseSky[1]);
      }
      if (triggerBurst) {
        this.spawnShockwave(0, isWind ? '#facc15' : '#bae6fd');
      }
    } else if (biome === 'candy') {
      if (triggerBurst) {
        const col =
          worldState.candyMarket === 'DONUT_SALE'
            ? '#ffe600'
            : worldState.candyMarket === 'SUGAR_RUSH'
            ? '#2dd4bf'
            : '#ff66b2';
        this.spawnShockwave(0, col);
        this.spawnBurst(0, new THREE.Color(col).getHex(), 28);
      }
    } else if (biome === 'cyber') {
      if (triggerBurst) {
        this.triggerShake(0.45, 0.4);
        this.spawnShockwave(0, '#00ffea');
        this.spawnBurst(0, 0xffe600, 32);
      }
    } else if (biome === 'classic_v1') {
      if (triggerBurst) {
        this.spawnShockwave(0, '#ff2a54');
        this.spawnBurst(0, 0x00e5ff, 30);
      }
    }
  }

  _initStarBeacon() {
    this.starGroup = new THREE.Group();
    this.starGroup.visible = false;
    if (this.starGroup2) this.starGroup2.visible = false;

    // Iconic 5-Pointed Beveled Mario Party 3D Golden Star with Cute Glossy Eyes on Both Faces!
    const starShape = new THREE.Shape();
    const pts = 5;
    const outerR = 0.98;
    const innerR = 0.46;
    for (let i = 0; i < pts * 2; i++) {
      const a = (i / (pts * 2)) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.12,
      bevelSegments: 4
    });
    starGeo.center();

    const starMat = new THREE.MeshPhysicalMaterial({
      color: 0xffe600,
      emissive: 0xffaa00,
      emissiveIntensity: 0.72,
      metalness: 0.52,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });

    this.starCore = new THREE.Group();
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.castShadow = true;
    this.starCore.add(starMesh);

    // Classic Mario Star cute glossy vertical eyes on front & back!
    const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, clearcoat: 1.0 });
    const eyeGeo = new THREE.CapsuleGeometry(0.065, 0.17, 6, 10);
    for (const zSide of [-1, 1]) {
      for (const xSide of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(xSide * 0.18, 0.06, zSide * 0.28);
        this.starCore.add(eye);
      }
    }
    this.starCore.position.y = 2.6;
    this.starGroup.add(this.starCore);

    const ringGeo = new THREE.TorusGeometry(1.22, 0.065, 10, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
    this.starRingA = new THREE.Mesh(ringGeo, ringMat);
    this.starRingA.position.y = 2.6;
    this.starGroup.add(this.starRingA);

    this.starRingB = new THREE.Mesh(ringGeo, ringMat);
    this.starRingB.position.y = 2.6;
    this.starRingB.rotation.x = Math.PI / 2;
    this.starGroup.add(this.starRingB);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.9, 19, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffe600,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    beam.position.y = 9.5;
    this.starGroup.add(beam);

    const starLight = new THREE.PointLight(0xffe600, 3.8, 18);
    starLight.position.y = 3.2;
    this.starGroup.add(starLight);

    this.scene.add(this.starGroup);

    // 2nd Golden Star Beacon for Double-Star Final Overdrive Climax!
    this.starGroup2 = this.starGroup.clone(true);
    this.starGroup2.visible = false;
    this.secondStarTileId = null;
    this.scene.add(this.starGroup2);
  }

  _initBossDrone() {
    this.bossGroup = new THREE.Group();
    this.bossGroup.position.set(0, 11.5, 0);
    this.bossGroup.visible = false;

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.2, 0),
      new THREE.MeshStandardMaterial({
        color: 0x16050d,
        emissive: 0xff0033,
        emissiveIntensity: 1.5,
        metalness: 0.85,
        roughness: 0.2
      })
    );
    this.bossGroup.add(core);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff2a54 })
    );
    eye.position.set(0, -0.4, 1.5);
    this.bossGroup.add(eye);

    this.bossRingA = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.14, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xff2a54 })
    );
    this.bossGroup.add(this.bossRingA);

    this.bossRingB = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.1, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xffe600 })
    );
    this.bossRingB.rotation.x = Math.PI / 2;
    this.bossGroup.add(this.bossRingB);

    const scanCone = new THREE.Mesh(
      new THREE.ConeGeometry(5.5, 11.5, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xff0044,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    scanCone.position.y = -6.0;
    this.bossGroup.add(scanCone);

    const bossLight = new THREE.PointLight(0xff0044, 5.5, 38);
    this.bossGroup.add(bossLight);
    this.scene.add(this.bossGroup);
  }

  showBossDrone(visible) {
    if (!this.bossGroup) return;
    this.bossGroup.visible = visible;
    if (visible) {
      this._spawnBurstAt(new THREE.Vector3(0, 10.5, 0), 0xff2a54, 42);
      this.triggerShake(0.65, 0.55);
      this.cinematicFocus = {
        pos: new THREE.Vector3(0, 8.8, 0),
        startTime: performance.now(),
        endTime: performance.now() + 2100,
        startYaw: this.userYaw
      };
    }
  }

  // ==================== 3D ANIMATED SHOW HOST MASCOT ("HOST PIP") ====================
  _initHostPip() {
    this.hostPipGroup = new THREE.Group();
    this.hostPipGroup.visible = false;
    this.hostPipTargetPos = new THREE.Vector3(0, 3.2, 0);
    this.hostPipMood = 'hype';
    this.hostPipTalking = false;

    const whiteGloss = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd700,
      emissive: 0xff9900,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.16,
      clearcoat: 0.9
    });
    const darkVisor = new THREE.MeshPhysicalMaterial({
      color: 0x0b1224,
      metalness: 0.45,
      roughness: 0.08,
      clearcoat: 1.0
    });
    const bowtieMat = new THREE.MeshPhysicalMaterial({
      color: 0xff2a54,
      emissive: 0xaa0022,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      clearcoat: 0.85
    });

    // Chunky floating capsule body + rounded broadcast TV head
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.36, 8, 16), whiteGloss);
    torso.position.y = 0.2;
    this.hostPipGroup.add(torso);

    const goldBelt = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 22), goldMat);
    goldBelt.rotation.x = Math.PI / 2;
    goldBelt.position.y = 0.08;
    this.hostPipGroup.add(goldBelt);

    // Classic Game-Show Red Bow-Tie
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), bowtieMat);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.14, 0.56, 0.4);
    const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), bowtieMat);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.14, 0.56, 0.4);
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), goldMat);
    bowKnot.position.set(0, 0.56, 0.43);
    this.hostPipGroup.add(bowL, bowR, bowKnot);

    // Expressive Head Shell + Visor Screen
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.72, 0.72), whiteGloss);
    head.position.y = 1.02;
    this.hostPipGroup.add(head);

    const headTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 0.58), goldMat);
    headTrim.position.set(0, 1.02, -0.06);
    this.hostPipGroup.add(headTrim);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.54, 0.08), darkVisor);
    screen.position.set(0, 1.02, 0.35);
    this.hostPipGroup.add(screen);

    this.hostPipEyeMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    this.hostPipEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), this.hostPipEyeMat);
    this.hostPipEyeL.position.set(-0.2, 1.1, 0.4);
    this.hostPipEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), this.hostPipEyeMat);
    this.hostPipEyeR.position.set(0.2, 1.1, 0.4);
    this.hostPipMouth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.04), this.hostPipEyeMat);
    this.hostPipMouth.position.set(0, 0.89, 0.4);
    this.hostPipGroup.add(this.hostPipEyeL, this.hostPipEyeR, this.hostPipMouth);

    // Spinning Golden Broadcast Halo + Antenna Topper
    const antStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.32, 8), goldMat);
    antStem.position.y = 1.54;
    const antOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe600 }));
    antOrb.position.y = 1.74;
    this.hostPipHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe600 })
    );
    this.hostPipHalo.rotation.x = Math.PI / 2;
    this.hostPipHalo.position.y = 1.66;
    this.hostPipGroup.add(antStem, antOrb, this.hostPipHalo);

    // Waving Right Arm holding 3D Golden Broadcast Microphone
    this.hostPipMicArm = new THREE.Group();
    this.hostPipMicArm.position.set(0.56, 0.36, 0.08);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 6, 10), whiteGloss);
    armR.rotation.z = -0.5;
    armR.position.set(0.12, 0.06, 0.08);
    const micHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.035, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
    );
    micHandle.position.set(0.26, 0.24, 0.22);
    micHandle.rotation.z = 0.22;
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), goldMat);
    micHead.position.set(0.22, 0.44, 0.22);
    this.hostPipMicArm.add(armR, micHandle, micHead);
    this.hostPipGroup.add(this.hostPipMicArm);

    // Expressive Left Arm
    this.hostPipLeftArm = new THREE.Group();
    this.hostPipLeftArm.position.set(-0.56, 0.36, 0.06);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 6, 10), whiteGloss);
    armL.rotation.z = 0.55;
    armL.position.set(-0.12, 0.04, 0.06);
    this.hostPipLeftArm.add(armL);
    this.hostPipGroup.add(this.hostPipLeftArm);

    // Glowing Hover Thruster Ring + Spotlight Glow
    this.hostPipThruster = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    this.hostPipThruster.rotation.x = Math.PI / 2;
    this.hostPipThruster.position.y = -0.34;
    const pipLight = new THREE.PointLight(0xffe600, 2.4, 12);
    pipLight.position.set(0, 1.2, 0.8);
    this.hostPipGroup.add(this.hostPipThruster, pipLight);

    this.hostPipGroup.scale.setScalar(1.35);
    this.scene.add(this.hostPipGroup);
  }

  showHostPipAt(pos, mood = 'hype', instant = false) {
    if (!this.hostPipGroup) return;
    this.hostPipMood = mood;
    this.hostPipTalking = true;
    this.hostPipTargetPos.set(pos.x, pos.y, pos.z);
    if (this.hostPipEyeMat) {
      const col = mood === 'drama' ? 0xff2a54 : mood === 'win' ? 0xffe600 : 0x00e5ff;
      this.hostPipEyeMat.color.setHex(col);
    }
    if (!this.hostPipGroup.visible || instant) {
      this.hostPipGroup.position.set(pos.x, pos.y + 4.5, pos.z);
      this.hostPipGroup.scale.setScalar(0.1);
      this.hostPipGroup.visible = true;
    }
  }

  hideHostPip() {
    if (!this.hostPipGroup) return;
    this.hostPipGroup.visible = false;
    this.hostPipTalking = false;
  }

  syncFluxCaches(tileIdSet) {
    for (const [tileId, mesh] of this.fluxCacheMeshes.entries()) {
      if (!tileIdSet.has(tileId)) {
        this.scene.remove(mesh);
        this.fluxCacheMeshes.delete(tileId);
      }
    }
    for (const tileId of tileIdSet) {
      if (this.fluxCacheMeshes.has(tileId)) continue;
      const tile = this.board.tiles[tileId];
      if (!tile) continue;
      const g = new THREE.Group();
      const gem = createGem3D(0xffe600, 0.88);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.05, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x00ff9d })
      );
      ring.rotation.x = Math.PI / 2;
      g.add(gem, ring);
      g.position.set(tile.x, tile.y + 1.05, tile.z);
      this.scene.add(g);
      this.fluxCacheMeshes.set(tileId, g);
    }
  }

  spawnShockwave(tileId, hexColor = '#00e5ff') {
    const t = this.board.tiles[tileId] || this.board.tiles[0];
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hexColor),
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.05, 36), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(t.x, t.y + 0.45, t.z);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, mat, life: 0, maxLife: 0.72 });
  }

  // Spinning 3D Golden Coin Fountain burst for Treasure Vaults, Caches & Jackpots!
  spawnFluxOrbs(tileId, count = 8) {
    const tile = this.board.tiles[tileId] || this.board.tiles[0];
    const origin = new THREE.Vector3(tile.x, tile.y + 0.7, tile.z);
    const geo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffe600,
        emissive: 0xffaa00,
        emissiveIntensity: 1.5,
        metalness: 0.75,
        roughness: 0.15,
        transparent: true,
        opacity: 1
      });
      const coin = new THREE.Mesh(geo, mat);
      coin.rotation.x = Math.PI / 2;
      coin.position.copy(origin);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.0 + Math.random() * 2.8;
      this.scene.add(coin);
      this.particles.push({
        mesh: coin,
        mat,
        vx: Math.cos(a) * spd,
        vy: 5.2 + Math.random() * 2.6,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.25
      });
    }
  }

  _initDiceMaterials() {
    this._diceSkin = null;
    this.diceEdgeColor = 0xffe600;
    this.diceMaterials = [1, 2, 3, 4, 5, 6].map(
      (n) => new THREE.MeshBasicMaterial({ map: createDiceFaceTexture(n, '#00e5ff') })
    );
    // Mario Party / LEGO Party Floating Ready-to-Punch 3D Dice Block(s) above the active player!
    const makeReadyCube = () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 1.08), this.diceMaterials);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.14, 1.14, 1.14)),
        new THREE.LineBasicMaterial({ color: this.diceEdgeColor })
      );
      wire.name = 'diceWire';
      m.add(wire);
      return m;
    };
    this.readyDiceGroup = new THREE.Group();
    this.readyDiceA = makeReadyCube();
    this.readyDiceB = makeReadyCube();
    this.readyDiceB.visible = false;
    this.readyDiceGroup.add(this.readyDiceA, this.readyDiceB);
    this.readyDiceGroup.visible = false;
    this.readyDiceMesh = this.readyDiceGroup; // Backwards-compatible alias
    this.readyDicePlayerIdx = null;
    this.readyDiceDual = false;
    this.scene.add(this.readyDiceGroup);

    // Mario Party Floating 3D Remaining-Steps Number Badge above moving hero!
    this.stepBadgeSprite = null;
    this.stepBadgePlayerIdx = null;
    this.stepBadgeLastVal = null;
  }

  setDiceSkin(skinSpec) {
    if (!skinSpec || !this.diceMaterials) return;
    this._diceSkin = skinSpec;
    this.diceEdgeColor = skinSpec.edge || 0xffe600;
    const oldMats = this.diceMaterials;
    this.diceMaterials = [1, 2, 3, 4, 5, 6].map(
      (n) => new THREE.MeshBasicMaterial({ map: createDiceFaceTexture(n, skinSpec.border || '#00e5ff', skinSpec) })
    );
    [this.readyDiceA, this.readyDiceB].forEach((m) => {
      if (!m) return;
      m.material = this.diceMaterials;
      const wire = m.getObjectByName('diceWire');
      if (wire?.material) wire.material.color.setHex(this.diceEdgeColor);
    });
    oldMats.forEach((m) => {
      m.map?.dispose?.();
      m.dispose?.();
    });
  }

  setWaitingDice(playerIdx, show = true, isDual = false) {
    if (!this.readyDiceGroup) return;
    this.readyDicePlayerIdx = show ? playerIdx : null;
    this.readyDiceDual = Boolean(isDual);
    this.readyDiceGroup.visible = Boolean(show && !this.minigameActive);
    if (this.readyDiceA && this.readyDiceB) {
      if (this.readyDiceDual) {
        this.readyDiceA.position.set(-0.78, 0, 0);
        this.readyDiceB.position.set(0.78, 0, 0);
        this.readyDiceB.visible = true;
      } else {
        this.readyDiceA.position.set(0, 0, 0);
        this.readyDiceB.visible = false;
      }
    }
  }

  setStepBadge(playerIdx, stepsLeft = 0) {
    if (playerIdx == null || stepsLeft <= 0 || this.minigameActive) {
      if (this.stepBadgeSprite) {
        this.scene.remove(this.stepBadgeSprite);
        this.stepBadgeSprite.material.map?.dispose();
        this.stepBadgeSprite.material.dispose();
        this.stepBadgeSprite = null;
      }
      this.stepBadgePlayerIdx = null;
      this.stepBadgeLastVal = null;
      return;
    }
    this.stepBadgePlayerIdx = playerIdx;
    if (this.stepBadgeLastVal === stepsLeft && this.stepBadgeSprite) return;
    this.stepBadgeLastVal = stepsLeft;

    if (this.stepBadgeSprite) {
      this.scene.remove(this.stepBadgeSprite);
      this.stepBadgeSprite.material.map?.dispose();
      this.stepBadgeSprite.material.dispose();
    }
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.beginPath();
    ctx.arc(96, 96, 76, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8, 14, 34, 0.9)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffe600';
    ctx.stroke();
    ctx.font = '900 94px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe600';
    ctx.fillText(String(stepsLeft), 96, 102);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(1.55, 1.55, 1);
    spr.renderOrder = 30;
    const pv = this.playerVisuals[playerIdx];
    if (pv) spr.position.set(pv.group.position.x, pv.group.position.y + 3.1, pv.group.position.z);
    this.scene.add(spr);
    this.stepBadgeSprite = spr;
  }

  // ==================== PHYSICAL 3D PUNCH-UP TUMBLING DICE ====================
  async rollDice3D(values, playerIdx, durationMs = 720) {
    this.setWaitingDice(null, false);
    this._clearDice3D();
    const pv = this.playerVisuals[playerIdx];
    const anchor = pv ? pv.group.position.clone() : new THREE.Vector3(0, 1, 0);

    // Mario Party / LEGO Party Mech Punch-Up Hop to strike the floating 3D Dice Block!
    if (pv) {
      const startY = pv.group.position.y;
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: 280,
        update: (t) => {
          const arc = Math.sin(t * Math.PI);
          pv.group.position.y = startY + arc * 1.45;
          pv.chassis.scale.set(1 - arc * 0.12, 1 + arc * 0.24, 1 - arc * 0.12);
        },
        done: () => {
          pv.group.position.y = startY;
          pv.chassis.scale.setScalar(1);
        }
      });
      this._spawnBurstAt(new THREE.Vector3(anchor.x, anchor.y + 2.6, anchor.z), 0xffe600, 14);
    }

    const count = values.length;
    const cubes = values.map((val, idx) => {
      const offsetX = count === 3 ? (idx - 1) * 1.45 : count === 2 ? (idx === 0 ? -0.95 : 0.95) : 0;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 1.25), this.diceMaterials);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.29, 1.29, 1.29)),
        new THREE.LineBasicMaterial({ color: this._diceSkin && this._diceSkin.id !== 'CLASSIC' ? this.diceEdgeColor : count >= 3 ? 0x00ffea : count === 2 ? 0xffe600 : 0x00e5ff })
      );
      cube.add(wire);
      cube.position.set(anchor.x + offsetX, anchor.y + 3.2, anchor.z);
      this.scene.add(cube);
      this.diceMeshes.push(cube);
      return { cube, val, offsetX };
    });

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: durationMs,
        update: (t) => {
          const spinSpeed = (1 - t * 0.72) * 0.45;
          cubes.forEach(({ cube, val, offsetX }, i) => {
            const target = DICE_FACE_EULER[val] || DICE_FACE_EULER[1];
            if (t < 0.78) {
              cube.rotation.x += spinSpeed * (1.2 + i * 0.25);
              cube.rotation.y += spinSpeed * (1.45 - i * 0.2);
              cube.rotation.z += spinSpeed * 0.8;
              cube.position.y = anchor.y + 3.1 + Math.sin(t * Math.PI * 3) * 0.5;
            } else {
              const snap = (t - 0.78) / 0.22;
              cube.rotation.x = THREE.MathUtils.lerp(cube.rotation.x, target.x, snap);
              cube.rotation.y = THREE.MathUtils.lerp(cube.rotation.y, target.y, snap);
              cube.rotation.z = THREE.MathUtils.lerp(cube.rotation.z, target.z, snap);
              cube.scale.setScalar(1 + Math.sin(snap * Math.PI) * 0.28);
              cube.position.y = anchor.y + 3.35;
            }
            cube.position.x = anchor.x + offsetX;
            cube.position.z = anchor.z;
          });
        },
        done: () => {
          const totalVal = values.reduce((a, b) => a + b, 0);
          cubes.forEach(({ cube, val }) => {
            cube.rotation.copy(DICE_FACE_EULER[val] || DICE_FACE_EULER[1]);
            cube.scale.setScalar(1.08);
            this._spawnBurstAt(cube.position, 0xffe600, 14);
          });
          if (totalVal >= 10 || (values.length === 1 && totalVal === 6)) {
            this.spawnConfetti3D(new THREE.Vector3(anchor.x, anchor.y + 3.4, anchor.z), 36);
          }
          resolve();
        }
      });
    });

    setTimeout(() => this._clearDice3D(), 880);
  }

  // Tumbling Multi-Color Metallic 3D Ribbon Confetti (Mario Party / Fall Guys celebration feel!)
  spawnConfetti3D(posOrTileId, count = 48) {
    let origin = null;
    if (typeof posOrTileId === 'number') {
      const tile = this.board?.tiles?.[posOrTileId];
      if (tile) origin = new THREE.Vector3(tile.x, (tile.y || 0) + 1.8, tile.z);
    } else if (posOrTileId && typeof posOrTileId.x === 'number') {
      origin = new THREE.Vector3(posOrTileId.x, posOrTileId.y, posOrTileId.z);
    }
    if (!origin) return;

    const palette = [0xffe600, 0x00e5ff, 0xff2a54, 0x00ff9d, 0xc084fc, 0xff8c00, 0xffffff];
    const safeCount = Math.min(80, Math.max(8, count));
    for (let i = 0; i < safeCount; i++) {
      const col = palette[i % palette.length];
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(this._confettiGeo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.9,
        origin.y + Math.random() * 0.6,
        origin.z + (Math.random() - 0.5) * 0.9
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 5.2;
      this.particles.push({
        mesh,
        mat,
        isConfetti: true,
        vx: Math.cos(ang) * spd,
        vy: 5.5 + Math.random() * 5.8,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 12,
        swayPhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 1.55 + Math.random() * 0.85
      });
    }
  }

  _clearDice3D() {
    this.diceMeshes.forEach((m) => this.scene.remove(m));
    this.diceMeshes = [];
  }

  // ==================== EXPRESSIVE 3D TOY-HERO AVATARS (LEGO / MARIO PARTY FIDELITY) ====================
  _createAvatarMesh(player) {
    const group = new THREE.Group();

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: player.color,
      emissive: player.color,
      emissiveIntensity: 0.22,
      metalness: 0.14,
      roughness: 0.22,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14
    });
    const glossWhiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.06,
      roughness: 0.18,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12
    });
    const armorMat = new THREE.MeshPhysicalMaterial({
      color: 0x263554,
      metalness: 0.28,
      roughness: 0.26,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18
    });
    const visorBgMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1224,
      metalness: 0.45,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowRingMat = new THREE.MeshBasicMaterial({ color: player.color });

    // Soft Studio Contact Shadow Grounding Disc (anchors every hero cleanly to tiles & arena floors!)
    if (!this._contactShadowTex) {
      const sc = document.createElement('canvas');
      sc.width = 128;
      sc.height = 128;
      const sctx = sc.getContext('2d');
      const g = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      g.addColorStop(0, 'rgba(3, 7, 18, 0.56)');
      g.addColorStop(0.55, 'rgba(3, 7, 18, 0.28)');
      g.addColorStop(1, 'rgba(3, 7, 18, 0)');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 128, 128);
      this._contactShadowTex = new THREE.CanvasTexture(sc);
    }
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      new THREE.MeshBasicMaterial({ map: this._contactShadowTex, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.03;
    group.add(contactShadow);

    // Glowing Hover Base + Animated Jetpack Thruster Flame (shown on Board, hidden on Mini-Game ground!)
    const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 10, 24), glowRingMat);
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.y = 0.24;
    group.add(hoverRing);

    const jetFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.65, 10),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.78 })
    );
    jetFlame.rotation.x = Math.PI;
    jetFlame.position.y = 0.06;
    group.add(jetFlame);

    const chassis = new THREE.Group();
    chassis.position.y = 0.88;
    group.add(chassis);
    const wingGroup = new THREE.Group();
    const eyeGroup = new THREE.Group();
    const leftArm = new THREE.Group();
    const rightArm = new THREE.Group();
    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();
    const handPropSlot = new THREE.Group();
    handPropSlot.position.set(0.05, -0.38, 0.12);
    rightArm.add(handPropSlot);
    const leftPropSlot = new THREE.Group();
    leftPropSlot.position.set(-0.05, -0.38, 0.12);
    leftArm.add(leftPropSlot);
    const ridePropSlot = new THREE.Group();
    group.add(ridePropSlot);

    if (player.shape === 'classic_cube') {
      // Glossy Retro Cyber-Cube Toy Hero with Expressive Blinking Eyes & Articulated Float-Hands!
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), accentMat);
      cube.position.y = 0.14;
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.86, 0.86, 0.86)),
        new THREE.LineBasicMaterial({ color: 0xffffff })
      );
      cube.add(wire);
      chassis.add(cube);

      // Expressive glowing toy eyes on front face
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), eyeMat);
      eL.scale.set(1, 1.3, 0.6);
      eL.position.set(-0.17, 0.22, 0.42);
      const eR = eL.clone();
      eR.position.x = 0.17;
      eyeGroup.add(eL, eR);
      chassis.add(eyeGroup);

      // Articulated floating toy hands
      const handGeo = new THREE.BoxGeometry(0.22, 0.24, 0.22);
      const hL = new THREE.Mesh(handGeo, glossWhiteMat);
      hL.position.set(0, -0.14, 0.08);
      leftArm.position.set(-0.62, 0.16, 0);
      leftArm.add(hL);
      const hR = new THREE.Mesh(handGeo, glossWhiteMat);
      hR.position.set(0, -0.14, 0.08);
      rightArm.position.set(0.62, 0.16, 0);
      rightArm.add(hR);
      chassis.add(leftArm, rightArm, wingGroup);
    } else {
      // Sculpted Two-Tone Toy-Hero Torso + Chest Core
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.62, 14), armorMat);
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 20), accentMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = -0.22;
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.22), glossWhiteMat);
      chestPlate.position.set(0, 0.06, 0.22);
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
      chestCore.position.set(0, 0.06, 0.35);
      chassis.add(torso, belt, chestPlate, chestCore);

      // Glossy Rounded Toy-Hero Helmet + Dark Visor + Blinking Glowing Eyes!
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), glossWhiteMat);
      head.scale.set(1.06, 0.96, 1.0);
      head.position.y = 0.56;
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.3, Math.PI * 0.38), visorBgMat);
      visor.rotation.y = Math.PI / 2;
      visor.position.set(0, 0.56, 0.09);

      const eGeo = new THREE.SphereGeometry(0.065, 10, 8);
      const eL = new THREE.Mesh(eGeo, eyeMat);
      eL.scale.set(0.9, 1.35, 0.55);
      eL.position.set(-0.11, 0.57, 0.31);
      const eR = eL.clone();
      eR.position.x = 0.11;
      eyeGroup.add(eL, eR);
      chassis.add(head, visor, eyeGroup);

      // Articulated Left & Right Arms (Shoulder Pauldron + Arm + Glossy Fist!)
      const buildArm = (side, armGroup) => {
        armGroup.position.set(side * 0.48, 0.22, 0);
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), accentMat);
        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 6, 10), armorMat);
        forearm.position.set(side * 0.04, -0.22, 0.06);
        const fist = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glossWhiteMat);
        fist.position.set(side * 0.05, -0.38, 0.1);
        armGroup.add(pauldron, forearm, fist);
      };
      buildArm(-1, leftArm);
      buildArm(1, rightArm);
      chassis.add(leftArm, rightArm);

      // Articulated Left & Right Running Legs + Glossy Mario/LEGO Boots!
      const buildLeg = (side, legGroup) => {
        legGroup.position.set(side * 0.2, -0.28, 0);
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.2, 6, 10), armorMat);
        thigh.position.set(0, -0.16, 0);
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.34), glossWhiteMat);
        boot.position.set(0, -0.34, 0.06);
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.36), accentMat);
        sole.position.set(0, -0.43, 0.06);
        legGroup.add(thigh, boot, sole);
      };
      buildLeg(-1, leftLeg);
      buildLeg(1, rightLeg);
      chassis.add(leftLeg, rightLeg);

      // Distinct Silhouette Wings & Head Crest per Chassis!
      if (player.shape === 'valkyrie') {
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), accentMat);
        crest.position.set(0, 0.9, 0.04);
        chassis.add(crest);
        const wingGeo = new THREE.BoxGeometry(0.72, 0.14, 0.22);
        const leftW = new THREE.Mesh(wingGeo, accentMat);
        leftW.position.set(-0.62, 0.18, -0.18);
        leftW.rotation.z = 0.42;
        const rightW = new THREE.Mesh(wingGeo, accentMat);
        rightW.position.set(0.62, 0.18, -0.18);
        rightW.rotation.z = -0.42;
        wingGroup.add(leftW, rightW);
      } else if (player.shape === 'sentinel') {
        const domeRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), accentMat);
        domeRing.rotation.x = Math.PI / 2;
        domeRing.position.y = 0.78;
        chassis.add(domeRing);
        const shieldGeo = new THREE.BoxGeometry(0.18, 0.48, 0.34);
        const pL = new THREE.Mesh(shieldGeo, accentMat);
        pL.position.set(-0.66, 0.16, 0);
        const pR = new THREE.Mesh(shieldGeo, accentMat);
        pR.position.set(0.66, 0.16, 0);
        wingGroup.add(pL, pR);
      } else if (player.shape === 'striker') {
        const finGeo = new THREE.ConeGeometry(0.16, 0.78, 4);
        const fL = new THREE.Mesh(finGeo, accentMat);
        fL.position.set(-0.52, 0.28, -0.16);
        fL.rotation.z = 0.48;
        const fR = new THREE.Mesh(finGeo, accentMat);
        fR.position.set(0.52, 0.28, -0.16);
        fR.rotation.z = -0.48;
        const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.42), accentMat);
        mohawk.position.set(0, 0.86, -0.02);
        chassis.add(mohawk);
        wingGroup.add(fL, fR);
      } else if (player.shape === 'titan') {
        // 🛡️ TITAN-GOLEM: Heavy Armored Twin Shoulder Pauldron Cannons + Reactor Crest!
        const crestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
        crestCore.position.set(0, 0.88, 0.04);
        chassis.add(crestCore);
        const pauldronGeo = new THREE.BoxGeometry(0.32, 0.36, 0.44);
        const barrelGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.46, 10);
        for (const s of [-1, 1]) {
          const pld = new THREE.Mesh(pauldronGeo, accentMat);
          pld.position.set(s * 0.64, 0.32, 0);
          const brl = new THREE.Mesh(barrelGeo, trimMat);
          brl.rotation.x = Math.PI / 2;
          brl.position.set(s * 0.64, 0.46, 0.22);
          wingGroup.add(pld, brl);
        }
      } else if (player.shape === 'astro') {
        // 🦊 ASTRO-DASH: Twin Fox-Ear Telemetry Antennae + Angled Plasma Jet Thrusters!
        const earGeo = new THREE.ConeGeometry(0.12, 0.36, 4);
        for (const s of [-1, 1]) {
          const ear = new THREE.Mesh(earGeo, accentMat);
          ear.position.set(s * 0.22, 0.88, 0.02);
          ear.rotation.z = -s * 0.26;
          chassis.add(ear);

          const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.56, 10), trimMat);
          jet.position.set(s * 0.42, 0.16, -0.34);
          jet.rotation.x = 0.32;
          jet.rotation.z = -s * 0.18;
          const glowTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), accentMat);
          glowTip.position.set(s * 0.44, -0.1, -0.44);
          wingGroup.add(jet, glowTip);
        }
      } else if (player.shape === 'jester') {
        // 🃏 CHAOS-JESTER: Twin Curved Neon Jester Horns with Golden Bells + 4 Orbiting Collar Gems!
        const bellMat = new THREE.MeshStandardMaterial({
          color: 0xffe600,
          emissive: 0xffaa00,
          emissiveIntensity: 0.85,
          metalness: 0.72,
          roughness: 0.18
        });
        const hornGeo = new THREE.ConeGeometry(0.14, 0.56, 5);
        const bellGeo = new THREE.SphereGeometry(0.11, 10, 8);
        for (const s of [-1, 1]) {
          const horn = new THREE.Mesh(hornGeo, accentMat);
          horn.position.set(s * 0.28, 0.94, 0.02);
          horn.rotation.z = -s * 0.58;
          horn.rotation.x = 0.14;
          chassis.add(horn);

          const bell = new THREE.Mesh(bellGeo, bellMat);
          bell.position.set(s * 0.44, 1.16, 0.06);
          chassis.add(bell);
        }
        const gemGeo = new THREE.OctahedronGeometry(0.12, 0);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          const gem = new THREE.Mesh(gemGeo, k % 2 === 0 ? accentMat : bellMat);
          gem.scale.set(0.85, 1.35, 0.85);
          gem.position.set(Math.cos(a) * 0.58, 0.16, Math.sin(a) * 0.58);
          wingGroup.add(gem);
        }
      } else {
        const bladeGeo = new THREE.OctahedronGeometry(0.22, 0);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          const b = new THREE.Mesh(bladeGeo, accentMat);
          b.scale.set(0.55, 1.55, 0.55);
          b.position.set(Math.cos(a) * 0.66, 0.2, Math.sin(a) * 0.66);
          wingGroup.add(b);
        }
      }
      chassis.add(wingGroup);
    }

    // Cosmetic Career Aura Attachments!
    let auraGroup = null;
    const auraId = player.auraId || 'DEFAULT';
    if (auraId !== 'DEFAULT') {
      auraGroup = new THREE.Group();
      auraGroup.position.y = 0.95;
      const auraColor =
        auraId === 'SOLAR_HALO'
          ? 0xffe600
          : auraId === 'CHAMPION_CROWN'
          ? 0xff2a54
          : auraId === 'VAULT_GOLD'
          ? 0xfacc15
          : auraId === 'FROST_CRYSTAL'
          ? 0x7dd3fc
          : auraId === 'VOID_PRISM'
          ? 0xbd00ff
          : 0x00ff9d;

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.86, 0.045, 8, 32),
        new THREE.MeshBasicMaterial({ color: auraColor })
      );
      outerRing.rotation.x = Math.PI / 2;
      auraGroup.add(outerRing);

      if (auraId === 'CHAMPION_CROWN' || auraId === 'LEGEND_AURA') {
        const crownHalo = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.045, 8, 20),
          new THREE.MeshBasicMaterial({ color: 0xffe600 })
        );
        crownHalo.rotation.x = Math.PI / 2;
        crownHalo.position.y = 0.88;
        auraGroup.add(crownHalo);
      }
      if (auraId === 'VAULT_GOLD') {
        const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.045, 12);
        const coinMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.18 });
        for (let c = 0; c < 4; c++) {
          const ang = (c / 4) * Math.PI * 2;
          const coin = new THREE.Mesh(coinGeo, coinMat);
          coin.rotation.x = Math.PI / 2;
          coin.position.set(Math.cos(ang) * 0.9, 0.12, Math.sin(ang) * 0.9);
          auraGroup.add(coin);
        }
      }
      if (auraId === 'FROST_CRYSTAL') {
        const shardGeo = new THREE.OctahedronGeometry(0.14, 0);
        const shardMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.75, metalness: 0.25, roughness: 0.1 });
        for (let c = 0; c < 4; c++) {
          const ang = (c / 4) * Math.PI * 2 + Math.PI / 4;
          const shard = new THREE.Mesh(shardGeo, shardMat);
          shard.position.set(Math.cos(ang) * 0.88, 0.22, Math.sin(ang) * 0.88);
          auraGroup.add(shard);
        }
      }
      if (auraId === 'VOID_PRISM' || auraId === 'LEGEND_AURA') {
        const tiltRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.92, 0.035, 8, 32),
          new THREE.MeshBasicMaterial({ color: auraColor })
        );
        tiltRing.rotation.set(Math.PI / 3, Math.PI / 4, 0);
        auraGroup.add(tiltRing);
      }
      group.add(auraGroup);
    }

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.04, 8, 28), glowRingMat);
    halo.rotation.x = Math.PI / 2.3;
    halo.position.y = 0.9;
    group.add(halo);

    const turnBeacon = new THREE.Group();
    const tRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.065, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    tRing.rotation.x = Math.PI / 2;
    tRing.position.y = 0.14;
    turnBeacon.add(tRing);

    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.5, 4),
      new THREE.MeshBasicMaterial({ color: player.color })
    );
    arrow.rotation.x = Math.PI;
    arrow.position.y = 2.25;
    turnBeacon.add(arrow);
    turnBeacon.visible = false;
    group.add(turnBeacon);

    const shield = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.95, 1),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true, transparent: true, opacity: 0.48 })
    );
    shield.position.y = 0.95;
    shield.visible = false;
    group.add(shield);

    // Persistent 3D Crystalline Ice Prism Cage (visible while hero is Cryo-Shackled!)
    const iceCage = new THREE.Group();
    const icePrism = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.96, 2.05, 6),
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.44,
        roughness: 0.08,
        clearcoat: 1.0
      })
    );
    const iceWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.86, 0.98, 2.08, 6)),
      new THREE.LineBasicMaterial({ color: 0xe0f2fe })
    );
    iceCage.add(icePrism, iceWire);
    iceCage.position.y = 1.04;
    iceCage.visible = false;
    group.add(iceCage);

    // Floating 3D Golden Leader Crown (visible on 1st-place player!)
    const leaderCrown = new THREE.Group();
    const crownGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffe600,
      emissive: 0xffaa00,
      emissiveIntensity: 0.85,
      metalness: 0.85,
      roughness: 0.15
    });
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), crownGoldMat);
    crownBand.rotation.x = Math.PI / 2;
    leaderCrown.add(crownBand);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), crownGoldMat);
      spike.position.set(Math.cos(a) * 0.26, 0.14, Math.sin(a) * 0.26);
      leaderCrown.add(spike);
    }
    leaderCrown.position.y = 1.9;
    leaderCrown.visible = false;
    group.add(leaderCrown);

    // Floating 3D Callsign Nameplate (visible during 3D Mini-Games & 3D Victory Podium!)
    const nameTex = createNameplateTexture(player.name, player.hex);
    const nameMat = new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false });
    const nameSprite = new THREE.Sprite(nameMat);
    nameSprite.position.set(0, 2.55, 0);
    nameSprite.scale.set(2.8, 0.78, 1);
    nameSprite.visible = false;
    group.add(nameSprite);

    // Selectable 3D Hero Hat / Head Accessory Slot + Back Prop Slot (snug to actual head skull!)
    const hatId = player.hat || 'NONE';
    const isShades = hatId === 'SHADES';
    const hatSlot = new THREE.Group();
    hatSlot.position.set(0, isShades ? 0.62 : 0.94, 0);
    hatSlot.scale.setScalar(isShades ? 0.76 : 0.68);
    const initialHat = createHeroHat3D(hatId);
    if (initialHat) hatSlot.add(initialHat);
    chassis.add(hatSlot);

    const backPropSlot = new THREE.Group();
    backPropSlot.position.set(0, 0.08, -0.34);
    chassis.add(backPropSlot);

    return {
      group,
      chassis,
      hatSlot,
      backPropSlot,
      hatId,
      wingGroup,
      eyeGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      handPropSlot,
      leftPropSlot,
      ridePropSlot,
      hoverRing,
      jetFlame,
      auraGroup,
      halo,
      turnBeacon,
      arrow,
      shield,
      iceCage,
      leaderCrown,
      nameSprite,
      poseMode: 'idle',
      runSpeed: 0,
      runPhase: 0,
      airborne: false,
      actionAnim: null,
      actionSide: 1,
      color: player.color,
      baseY: 0
    };
  }

  // Articulated Sculpted .glb Hero Model Auto-Loader (re-binds limb pivots, upgrades to glossy vinyl clearcoat & applies custom TeamAccent paint!)
  _tryAttachBlenderModel(filename, vis, player, targetHeight = 1.48) {
    const url = `/models/${filename}`;
    if (this.glbCache.get(url) === false) return;
    const targetGroup = vis.chassis;
    const teamColor = new THREE.Color(player?.color ?? 0x00e5ff);

    const mountGLB = (gltf) => {
      const root = gltf.scene.clone(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = targetHeight / maxDim;
      root.scale.setScalar(scale);

      // Upgrade glTF PBR materials to glossy Mario/LEGO vinyl-toy Clearcoat + apply player paint to TeamAccent!
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const src = obj.material;
        if (src && src.isMeshStandardMaterial) {
          const isAccent = src.name === 'TeamAccent';
          const isVisor = src.name === 'VisorGlass';
          const isWhite = src.name === 'GlossWhite';
          const isEye = src.name === 'EyeGlow';
          const phys = new THREE.MeshPhysicalMaterial({
            name: src.name,
            color: isAccent ? teamColor : src.color.clone(),
            emissive: isAccent ? teamColor : src.emissive ? src.emissive.clone() : new THREE.Color(0x000000),
            emissiveIntensity: isAccent ? 0.16 : isEye ? 0.95 : (src.emissiveIntensity || 0),
            roughness: isVisor ? 0.06 : isWhite ? 0.16 : src.roughness,
            metalness: isAccent ? 0.16 : src.metalness,
            clearcoat: isEye ? 0.2 : isVisor ? 1.0 : 0.88,
            clearcoatRoughness: isVisor ? 0.05 : 0.14
          });
          obj.material = phys;
        }
      });

      // Hide fallback procedural children & mount sculpted .glb
      targetGroup.children.forEach((c) => (c.visible = false));
      targetGroup.add(root);
      if (vis.backPropSlot) {
        vis.backPropSlot.visible = true;
      }
      if (vis.hatSlot) {
        const nHead = root.getObjectByName('Head');
        const isShades = vis.hatId === 'SHADES';
        vis.hatSlot.visible = true;
        if (nHead) {
          // Reparent hat directly onto the .glb hero's local Head node so it sits snugly on the helmet skull!
          nHead.add(vis.hatSlot);
          vis.hatSlot.position.set(0, isShades ? 0.02 : 0.31, isShades ? 0.04 : 0);
          vis.hatSlot.scale.setScalar(isShades ? 0.82 : 0.72);
        } else {
          // Classic Cube chassis: sit snugly right on the cube top face (local y = 0.56)
          root.add(vis.hatSlot);
          vis.hatSlot.position.set(0, isShades ? 0.24 : 0.55, isShades ? 0.08 : 0);
          vis.hatSlot.scale.setScalar(isShades ? 0.88 : 0.78);
        }
      }

      // Re-bind live procedural animation pivots (run legs, arm swings, punches, eye blinks, held mallets/gloves/swords!)
      const findNode = (n) => root.getObjectByName(n) || null;
      const nLeftArm = findNode('LeftArm');
      const nRightArm = findNode('RightArm');
      const nLeftLeg = findNode('LeftLeg');
      const nRightLeg = findNode('RightLeg');
      const nEyes = findNode('Eyes');
      const nWings = findNode('Wings');
      const nHand = findNode('HandPropAnchor');
      const nLeftHand = findNode('LeftPropAnchor');

      if (nLeftArm) vis.leftArm = nLeftArm;
      if (nRightArm) vis.rightArm = nRightArm;
      if (nLeftLeg) vis.leftLeg = nLeftLeg;
      if (nRightLeg) vis.rightLeg = nRightLeg;
      if (nEyes) vis.eyeGroup = nEyes;
      if (nWings) vis.wingGroup = nWings;
      if (nHand) {
        while (vis.handPropSlot?.children?.length > 0) nHand.add(vis.handPropSlot.children[0]);
        vis.handPropSlot = nHand;
      }
      if (nLeftHand) {
        while (vis.leftPropSlot?.children?.length > 0) nLeftHand.add(vis.leftPropSlot.children[0]);
        vis.leftPropSlot = nLeftHand;
      }

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(root);
        mixer.clipAction(gltf.animations[0]).play();
        this.glbMixers.push(mixer);
      }
    };

    const cached = this.glbCache.get(url);
    if (cached && cached.scene) {
      mountGLB(cached);
      return;
    }

    fetch(url, { method: 'HEAD' })
      .then((res) => {
        if (!res.ok) {
          this.glbCache.set(url, false);
          return;
        }
        this.gltfLoader.load(
          url,
          (gltf) => {
            this.glbCache.set(url, gltf);
            mountGLB(gltf);
          },
          undefined,
          () => this.glbCache.set(url, false)
        );
      })
      .catch(() => this.glbCache.set(url, false));
  }

  initPlayers(players) {
    this.playerVisuals.forEach((pv) => this.scene.remove(pv.group));
    this.playerVisuals = [];
    this.glbMixers = [];
    this.syncTileMines(new Map());
    this._clearDice3D();

    players.forEach((p, idx) => {
      const vis = this._createAvatarMesh(p);
      vis.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this._tryAttachBlenderModel(`${p.shape || 'valkyrie'}.glb`, vis, p, 1.48);
      this.scene.add(vis.group);
      this.playerVisuals[idx] = vis;
    });

    this.syncAllPositions(players);
    this.updateShields(players);
    this.setActivePlayer(0);
  }

  syncAllPositions(players) {
    const byTile = new Map();
    players.forEach((p, idx) => {
      const list = byTile.get(p.tileId) || [];
      list.push(idx);
      byTile.set(p.tileId, list);
    });

    byTile.forEach((indices, tileId) => {
      const tile = this.board.tiles[tileId] || this.board.tiles[0];
      indices.forEach((pIdx, slot) => {
        const pv = this.playerVisuals[pIdx];
        if (!pv) return;
        const off = getSlotOffset(slot, indices.length);
        pv.group.position.set(tile.x + off.x, tile.y + 0.22, tile.z + off.z);
        pv.baseY = tile.y + 0.22;
      });
    });
  }

  updateShields(players) {
    players.forEach((p, idx) => {
      const pv = this.playerVisuals[idx];
      if (pv) {
        pv.shield.visible = Boolean(p.hasShield);
        if (pv.iceCage) pv.iceCage.visible = Boolean(!this.minigameActive && (p.frozenTurns || 0) > 0);
      }
    });
    this.updateLeaderCrown(players);
  }

  updateLeaderCrown(players) {
    if (!Array.isArray(players) || players.length === 0) return;
    let best = null;
    players.forEach((p) => {
      if (!best || p.stars > best.stars || (p.stars === best.stars && p.flux > best.flux)) {
        best = p;
      }
    });
    const showCrown = best && (best.stars > 0 || best.flux > 12);
    players.forEach((p, idx) => {
      const pv = this.playerVisuals[idx];
      if (pv?.leaderCrown) {
        pv.leaderCrown.visible = Boolean(showCrown && best.id === p.id);
      }
    });
  }

  syncTileMines(minesMap) {
    for (const [tileId, mesh] of this.mineMeshes.entries()) {
      if (!minesMap.has(tileId)) {
        this.scene.remove(mesh);
        this.mineMeshes.delete(tileId);
      }
    }
    for (const [tileId] of minesMap.entries()) {
      if (this.mineMeshes.has(tileId)) continue;
      const tile = this.board.tiles[tileId];
      if (!tile) continue;

      // Chunky Sculpted 3D Cartoon EMP Landmine (gunmetal disc + glowing red dome + 4 prongs + hazard ring!)
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.24, clearcoat: 0.85 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.26, 16), bodyMat);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshPhysicalMaterial({ color: 0xff2a54, emissive: 0xff0033, emissiveIntensity: 1.9, clearcoat: 1.0 })
      );
      dome.position.y = 0.12;
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * Math.PI * 2;
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8 }));
        prong.position.set(Math.cos(a) * 0.44, 0.1, Math.sin(a) * 0.44);
        prong.rotation.z = -Math.cos(a) * 0.7;
        prong.rotation.x = Math.sin(a) * 0.7;
        g.add(prong);
      }
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.055, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xff2a54 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.1;
      g.add(disc, dome, ring);
      g.position.set(tile.x, tile.y + 0.46, tile.z);
      this.scene.add(g);
      this.mineMeshes.set(tileId, g);
    }
  }

  spawnFloatingText(tileId, text, hexColor = '#ffe600', playerIdx = null) {
    let origin;
    if (playerIdx != null && this.playerVisuals[playerIdx]) {
      origin = this.playerVisuals[playerIdx].group.position.clone().add(new THREE.Vector3(0, 2.3, 0));
    } else {
      const t = this.board.tiles[tileId] || this.board.tiles[0];
      origin = new THREE.Vector3(t.x, t.y + 2.4, t.z);
    }

    const tex = createFloatingLabelTexture(text, hexColor);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(origin);
    sprite.scale.set(4.4, 1.2, 1);
    this.scene.add(sprite);

    this.floatingSprites.push({ sprite, mat, tex, life: 0, maxLife: 1.35 });
  }

  triggerShake(intensity = 0.45, duration = 0.35) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    gamepad.rumble(Math.round(duration * 1000), Math.min(1, intensity * 1.1), Math.min(1, intensity * 0.8));
  }

  playCinematicFocus(tileId, durationMs = 1300) {
    const t = this.board.tiles[tileId] || this.board.tiles[0];
    this.cinematicFocus = {
      pos: new THREE.Vector3(t.x, t.y + 1.4, t.z),
      startTime: performance.now(),
      endTime: performance.now() + durationMs,
      startYaw: this.userYaw
    };
  }

  playMatchIntro(starTileId, durationMs = 2900) {
    const t = this.board.tiles[starTileId] || this.board.tiles[0];
    const hub = this.board.tiles[0] || { x: 0, y: 0, z: 0 };
    const wScale = this.board?.worldScale || 1.0;
    const startDist = 42 * (0.62 + wScale * 0.38);
    this.currentCamPos.set(-startDist * 0.58, 16 * (0.75 + wScale * 0.25), startDist * 1.05);

    const act1Dur = Math.round(durationMs * 0.52);
    const act2Dur = Math.max(700, durationMs - act1Dur);

    // Act 1: Sweeping AAA Cinema Drone Flyover into Crossroads Hub while all 4 heroes cheer!
    this.showHostPipAt(new THREE.Vector3(hub.x, hub.y + 3.4, hub.z), 'hype', true);
    this.playerVisuals.forEach((pv) => {
      if (pv) pv.poseMode = 'celebrate';
    });
    this.cinematicFocus = {
      pos: new THREE.Vector3(hub.x, hub.y + 2.2, hub.z),
      startTime: performance.now(),
      endTime: performance.now() + act1Dur,
      startYaw: -1.15,
      dist: 15.5,
      height: 7.2,
      orbitRange: 1.45
    };

    // Act 2: Host Pip zips over to the First Golden Star descending from the sky!
    const starOriginY = t.y;
    if (this.starGroup) {
      this.starGroup.position.set(t.x, starOriginY + 14, t.z);
      this.starGroup.scale.setScalar(0.5);
    }

    this.activeAnimations.push({
      startTime: performance.now(),
      duration: act1Dur,
      update: () => {},
      done: () => {
        this.playerVisuals.forEach((pv) => {
          if (pv) pv.poseMode = 'idle';
        });
        if (this.minigameActive) {
          this.hideHostPip();
          return;
        }
        this.showHostPipAt(new THREE.Vector3(t.x + 2.2, t.y + 3.2, t.z + 1.4), 'win');
        this.cinematicFocus = {
          pos: new THREE.Vector3(t.x, t.y + 2.0, t.z),
          startTime: performance.now(),
          endTime: performance.now() + act2Dur,
          startYaw: this.userYaw + 0.35,
          dist: 11.5,
          height: 5.2,
          orbitRange: 1.05
        };
        this.activeAnimations.push({
          startTime: performance.now(),
          duration: act2Dur,
          update: (p) => {
            if (!this.starGroup) return;
            const ease = 1 - Math.pow(1 - p, 3);
            this.starGroup.position.set(t.x, starOriginY + (1 - ease) * 14, t.z);
            this.starGroup.scale.setScalar(0.5 + 0.5 * ease);
          },
          done: () => {
            if (this.starGroup) {
              this.starGroup.position.set(t.x, starOriginY, t.z);
              this.starGroup.scale.setScalar(1);
            }
            this.spawnBurst(starTileId, 0xffe600, 34);
            this.spawnShockwave(starTileId, '#ffe600');
            setTimeout(() => this.hideHostPip(), 380);
          }
        });
      }
    });
  }

  setOverdrive(enabled) {
    this.overdriveTarget = enabled ? 1 : 0;
    const theme = this.board.theme;
    if (enabled) {
      this.triggerShake(0.55, 0.5);
      this.westLight.color.setHex(0xff2a54);
      this.eastLight.color.setHex(0xffe600);
      this.orbitalRing.material.color.setHex(0xff2a54);
    } else {
      this.westLight.color.setHex(theme.westLight);
      this.eastLight.color.setHex(theme.eastLight);
      this.orbitalRing.material.color.setHex(theme.coreColor);
    }
  }

  setStarTile(tileId, withBurst = false) {
    this.starTileId = tileId;
    const t = this.board.tiles[tileId];
    if (!t) return;
    this.starGroup.visible = true;
    if (this.starGroup2) this.starGroup2.visible = this.secondStarTileId != null;
    this.starGroup.position.set(t.x, t.y, t.z);
    if (withBurst) this.spawnBurst(tileId, 0xffe600, 30);
  }

  setSecondStarTile(tileId, withBurst = false) {
    this.secondStarTileId = tileId ?? null;
    if (!this.starGroup2) return;
    if (tileId == null) {
      this.starGroup2.visible = false;
      return;
    }
    const t = this.board.tiles[tileId];
    if (!t) return;
    this.starGroup2.visible = true;
    this.starGroup2.position.set(t.x, t.y, t.z);
    if (withBurst) {
      this.spawnBurst(tileId, 0xffe600, 36);
      this.spawnShockwave(tileId, '#ffe600');
    }
  }

  setQualityMode(mode = 'ultra') {
    const perf = mode === 'perf';
    const isMobile = window.innerWidth < 860 || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const pr = perf ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    if (this.renderer) {
      this.renderer.setPixelRatio(pr);
    }
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = !perf;
    }
    // Performance mode bypasses EffectComposer completely for direct hardware-MSAA speed; Ultra uses HDR 4x MSAA selective bloom!
    this.useBloom = !perf && Boolean(this.composer);
  }

  updateBankJackpot(amount = 6) {
    if (!this.bankJackpotSprite || typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 100;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 7;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(8, 8, 240, 84, 24);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(8, 8, 240, 84);
      ctx.strokeRect(8, 8, 240, 84);
    }
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`🏦 ${amount}⚡`, 128, 53);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.bankJackpotSprite.material.map?.dispose();
    this.bankJackpotSprite.material.map = tex;
    this.bankJackpotSprite.material.needsUpdate = true;
  }

  setActivePlayer(idx) {
    this.activePlayerIdx = idx;
    this.playerVisuals.forEach((pv, i) => {
      pv.turnBeacon.visible = i === idx;
    });
  }

  _clearBranchArrows() {
    if (!Array.isArray(this.branchArrows)) {
      this.branchArrows = [];
      return;
    }
    this.branchArrows.forEach((a) => {
      this.scene.remove(a.group);
    });
    this.branchArrows = [];
  }

  highlightBranches(tileIds = [], fromTileId = null) {
    this.highlightedTileIds = new Set(tileIds);
    this._clearBranchArrows();
    this.tileMeshes.forEach((tm, id) => {
      if (!tm) return;
      if (!this.highlightedTileIds.has(id)) {
        tm.hlMat.opacity = 0;
        tm.rimMat.emissiveIntensity = tm.baseIntensity;
      }
    });

    // Spawn Iconic Mario Party Floating 3D Glowing Directional Route Arrows at Crossroads!
    const origin = fromTileId != null ? this.board?.tiles?.[fromTileId] : null;
    tileIds.forEach((id, idx) => {
      const tile = this.board?.tiles?.[id];
      if (!tile) return;
      const zoneCol = new THREE.Color(this.board.zones[tile.zone]?.color || '#00e5ff');
      const arrowGrp = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: zoneCol,
        emissive: zoneCol,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.35
      });
      // Sculpted 3D chevron arrow pointing downward/forward over the branch exit
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.1, 4), mat);
      cone.rotation.x = Math.PI;
      cone.position.y = 0;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.65, 8), mat);
      stem.position.y = 0.72;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.07, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xffe600 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.25;
      arrowGrp.add(cone, stem, halo);
      const baseY = tile.y + 2.55;
      arrowGrp.position.set(tile.x, baseY, tile.z);
      if (origin) {
        arrowGrp.rotation.y = Math.atan2(tile.x - origin.x, tile.z - origin.z);
      }
      this.scene.add(arrowGrp);
      this.branchArrows.push({ group: arrowGrp, baseY, phase: idx * 1.4 });
    });
  }

  _spawnFootstepDust(pos) {
    if (!this.fxGroup || !pos) return;
    if (!this._dustGeo) this._dustGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const count = 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf1f5f9,
        transparent: true,
        opacity: 0.62,
        depthWrite: false
      });
      const puff = new THREE.Mesh(this._dustGeo, mat);
      puff.position.set(pos.x + Math.cos(a) * 0.22, pos.y + 0.08, pos.z + Math.sin(a) * 0.22);
      this.fxGroup.add(puff);
      const vx = Math.cos(a) * (1.35 + Math.random() * 0.6);
      const vz = Math.sin(a) * (1.35 + Math.random() * 0.6);
      const vy = 0.45 + Math.random() * 0.35;
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: 340,
        update: (t) => {
          puff.position.set(
            pos.x + Math.cos(a) * 0.22 + vx * t * 0.55,
            pos.y + 0.08 + vy * t * 0.5,
            pos.z + Math.sin(a) * 0.22 + vz * t * 0.55
          );
          const sc = 0.7 + t * 1.5;
          puff.scale.setScalar(sc);
          mat.opacity = 0.62 * (1 - t);
        },
        done: () => {
          this.fxGroup.remove(puff);
          mat.dispose();
        }
      });
    }
  }

  animatePlayerStep(playerIdx, fromTileId, toTileId, durationMs = 275) {
    const pv = this.playerVisuals[playerIdx];
    const dest = this.board.tiles[toTileId];
    if (!pv || !dest) return Promise.resolve();

    const startPos = pv.group.position.clone();
    const endPos = new THREE.Vector3(dest.x, dest.y + 0.22, dest.z);
    const dx = endPos.x - startPos.x;
    const dz = endPos.z - startPos.z;
    if (Math.hypot(dx, dz) > 0.05) {
      pv.group.rotation.y = Math.atan2(dx, dz);
    }

    let trailSpawned = false;
    return new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: durationMs,
        update: (t) => {
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          pv.group.position.lerpVectors(startPos, endPos, ease);
          pv.group.position.y += Math.sin(t * Math.PI) * 1.55;
          const stretch = 1 + Math.sin(t * Math.PI) * 0.16;
          pv.chassis.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
          if (!trailSpawned && t > 0.35) {
            trailSpawned = true;
            this._spawnBurstAt(pv.group.position, pv.color, 5);
          }
          pv.baseY = endPos.y;
        },
        done: () => {
          pv.group.position.copy(endPos);
          pv.baseY = endPos.y;
          this.spawnBurst(toTileId, TILE_TYPES[dest.type].color, 9);
          // Mario Party / Astro Bot 3D Footstep Dust Puff Ring + Elastic Squash-and-Rebound Landing!
          this._spawnFootstepDust(endPos);
          this.activeAnimations.push({
            startTime: performance.now(),
            duration: 185,
            update: (p) => {
              const sq = Math.sin(p * Math.PI) * (1 - p * 0.35);
              const sy = 1 - sq * 0.24;
              const sxz = 1 + sq * 0.19;
              pv.chassis.scale.set(sxz, sy, sxz);
            },
            done: () => {
              pv.chassis.scale.setScalar(1);
            }
          });
          // Tactile LEGO Party Tile Stomp-Bounce & Rim Flash!
          const tm = this.tileMeshes[toTileId];
          if (tm) {
            const tileBaseY = dest.y;
            this.activeAnimations.push({
              startTime: performance.now(),
              duration: 240,
              update: (p) => {
                const dip = Math.sin(p * Math.PI);
                tm.group.position.y = tileBaseY - dip * 0.24;
                tm.rimMat.emissiveIntensity = tm.baseIntensity + dip * 2.2;
              },
              done: () => {
                tm.group.position.y = tileBaseY;
                tm.rimMat.emissiveIntensity = tm.baseIntensity;
              }
            });
          }
          resolve();
        }
      });
    });
  }

  // ==================== FULL-SCREEN 3D MINIGAME STADIUM MODE ====================
  clearMinigameGroup() {
    while (this.minigameGroup.children.length > 0) {
      this.minigameGroup.remove(this.minigameGroup.children[0]);
    }
  }

  clearHeroGear() {
    this.playerVisuals.forEach((pv) => {
      [pv.handPropSlot, pv.leftPropSlot, pv.ridePropSlot, pv.backPropSlot].forEach((slot) => {
        if (!slot) return;
        while (slot.children.length > 0) slot.remove(slot.children[0]);
      });
      if (pv.chassis) {
        pv.chassis.position.set(0, 0.9, 0);
        pv.chassis.rotation.set(0, 0, 0);
      }
      pv.runSpeed = 0;
      pv.airborne = false;
      pv.actionAnim = null;
    });
    if (this.camera && this.camera.fov !== 46) {
      this.camera.fov = 46;
      this.camera.updateProjectionMatrix();
    }
  }

  enterMinigameStage(camPos, camLook, players = null) {
    if (!this.minigameActive) {
      this._savedFogDensity = this.scene.fog.density;
      this._savedFogColor = this.scene.fog.color.getHex();
      this._savedBgColor = this.scene.background.getHex();
      this._savedBloomStrength = this.bloomPass ? this.bloomPass.strength : 0.2;
      this._savedBloomThreshold = this.bloomPass ? this.bloomPass.threshold : 0.85;
      this._savedExposure = this.renderer.toneMappingExposure;
      this._savedDirIntensity = this.dirLight?.intensity ?? 1.2;
      this._savedDirColor = this.dirLight?.color?.getHex() ?? 0xffffff;
      this._savedHemiIntensity = this.hemiLight?.intensity ?? 1.0;
      this._savedHemiSky = this.hemiLight?.color?.getHex() ?? 0xffffff;
      this._savedHemiGround = this.hemiLight?.groundColor?.getHex() ?? 0x16122c;
      this._savedRimIntensity = this.rimLight?.intensity ?? 1.05;
      this._savedStarVis = this.starField ? this.starField.visible : false;
      this._savedOrbitalVis = this.orbitalRing ? this.orbitalRing.visible : false;
      this._savedFloorMode = this.floorUniforms?.uFloorMode?.value ?? 0;
      this._savedFloorBase = this.floorUniforms?.uBaseColor?.value?.clone();
      this._savedFloorWave = this.floorUniforms?.uWaveColor?.value?.clone();
      this._savedTargetFloorY = this.targetFloorY ?? -4.2;
      if (this.skyUniforms) {
        this._savedSky = [
          this.skyUniforms.uZenithColor.value.getHex(),
          this.skyUniforms.uHorizonColor.value.getHex(),
          this.skyUniforms.uGroundColor.value.getHex()
        ];
      }
    }
    this.minigameActive = true;
    this.setWaitingDice(null, false);
    this.setStepBadge(null, 0);
    this._clearBranchArrows();
    this.clearMinigameGroup();
    this.clearHeroGear();
    this.boardGroup.visible = false;
    this.landmarkGroup.visible = false;
    this.sceneryGroup.visible = false;
    this.starGroup.visible = false;
    if (this.starGroup2) this.starGroup2.visible = false;
    if (this.orbitalRing) this.orbitalRing.visible = false;
    if (this.bossGroup) this.bossGroup.visible = false;
    if (this.weatherSystem) this.weatherSystem.visible = false;
    if (this.westLight) this.westLight.visible = false;
    if (this.eastLight) this.eastLight.visible = false;
    if (this.nexusLight) this.nexusLight.visible = false;
    this.mineMeshes.forEach((m) => (m.visible = false));
    this.fluxCacheMeshes.forEach((m) => (m.visible = false));

    // ZERO white fog haze + balanced crisp Nintendo Switch 3-point sunlight & razor-sharp cast shadows!
    this.scene.fog.density = 0;
    this.scene.environmentIntensity = 0.52;
    if (this.dirLight) {
      this.dirLight.color.setHex(0xfff5e0);
      this.dirLight.intensity = 1.62;
      this.dirLight.position.set(14, 30, 16);
      this.dirLight.shadow.camera.left = -26;
      this.dirLight.shadow.camera.right = 26;
      this.dirLight.shadow.camera.top = 26;
      this.dirLight.shadow.camera.bottom = -26;
      this.dirLight.shadow.camera.updateProjectionMatrix();
    }
    if (this.rimLight) this.rimLight.intensity = 0.58;
    if (this.hemiLight) {
      this.hemiLight.color.setHex(0xdbeafe);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = 0.72;
    }
    if (this.bloomPass) {
      this.bloomPass.threshold = 1.4;
      this.bloomPass.strength = 0;
    }
    this.renderer.toneMappingExposure = 0.94;

    if (players && players.length > 0 && this.playerVisuals.length !== players.length) {
      this.initPlayers(players);
    }
    this.playerVisuals.forEach((pv) => {
      pv.group.visible = true;
      pv.group.rotation.set(0, 0, 0);
      pv.group.scale.setScalar(1.28);
      pv.turnBeacon.visible = false;
      pv.shield.visible = false;
      if (pv.iceCage) pv.iceCage.visible = false;
      // Hide sci-fi hover rings/flames during mini-games so heroes stand on articulated boots like Mario/LEGO toys!
      if (pv.hoverRing) pv.hoverRing.visible = false;
      if (pv.jetFlame) pv.jetFlame.visible = false;
      if (pv.halo) pv.halo.visible = false;
      if (pv.leaderCrown) pv.leaderCrown.visible = false;
      if (pv.nameSprite) pv.nameSprite.visible = false;
    });

    this.minigameCamera = {
      pos: new THREE.Vector3(camPos.x, camPos.y, camPos.z),
      look: new THREE.Vector3(camLook.x, camLook.y, camLook.z)
    };
  }

  // Configures crisp, fog-free Mario Party / LEGO Party 3D Sky + Animated Shader Sea/Lava/Snow/Clouds for each mini-game!
  setMinigameEnvironment(preset = 'sunny_island') {
    const presets = {
      sunny_island: {
        sky: [0x0369a1, 0x38bdf8, 0x0284c7],
        fog: 0x0284c7,
        bloom: 0,
        floorMode: 0,
        floorBase: [0.02, 0.48, 0.72],
        floorWave: [0.35, 0.86, 0.96],
        floorY: -3.6,
        hemiSky: 0xfff8e7,
        hemiGround: 0x166534,
        hemiInt: 0.72,
        dirColor: 0xfff4d6,
        dirInt: 1.65,
        stars: false
      },
      sports_day: {
        sky: [0x1d4ed8, 0x60a5fa, 0x0284c7],
        fog: 0x2563eb,
        bloom: 0,
        floorMode: 0,
        floorBase: [0.12, 0.5, 0.24],
        floorWave: [0.22, 0.66, 0.32],
        floorY: -4.2,
        hemiSky: 0xf0f9ff,
        hemiGround: 0x15803d,
        hemiInt: 0.74,
        dirColor: 0xfff7e2,
        dirInt: 1.62,
        stars: false
      },
      alpine_snow: {
        sky: [0x1d4ed8, 0x7dd3fc, 0x3b82f6],
        fog: 0x3b82f6,
        bloom: 0,
        floorMode: 1,
        floorBase: [0.76, 0.88, 0.98],
        floorWave: [0.32, 0.74, 0.98],
        floorY: -3.8,
        hemiSky: 0xe0f2fe,
        hemiGround: 0x3b82f6,
        hemiInt: 0.72,
        dirColor: 0xf8fafc,
        dirInt: 1.55,
        stars: false
      },
      volcano_caldera: {
        sky: [0x1a0603, 0x7c220a, 0x380808],
        fog: 0x380808,
        bloom: 0.08,
        floorMode: 2,
        floorBase: [0.68, 0.12, 0.02],
        floorWave: [1.0, 0.68, 0.05],
        floorY: -3.6,
        hemiSky: 0xffa860,
        hemiGround: 0x7f1d1d,
        hemiInt: 0.72,
        dirColor: 0xffcfa0,
        dirInt: 1.6,
        stars: false
      },
      sky_clouds: {
        sky: [0x1d4ed8, 0x93c5fd, 0x38bdf8],
        fog: 0x38bdf8,
        bloom: 0,
        floorMode: 3,
        floorBase: [0.92, 0.94, 0.98],
        floorWave: [0.98, 0.88, 0.56],
        floorY: -4.5,
        hemiSky: 0xfffbeb,
        hemiGround: 0xd97706,
        hemiInt: 0.74,
        dirColor: 0xfff6d6,
        dirInt: 1.6,
        stars: false
      },
      boxing_arena: {
        sky: [0x090d1a, 0x1e1b4b, 0x0f172a],
        fog: 0x0f172a,
        bloom: 0.06,
        floorMode: 5,
        floorBase: [0.12, 0.16, 0.32],
        floorWave: [0.92, 0.22, 0.38],
        floorY: -4.4,
        hemiSky: 0xffe4e6,
        hemiGround: 0x1e293b,
        hemiInt: 0.72,
        dirColor: 0xfff6e5,
        dirInt: 1.75,
        stars: false
      },
      spooky_manor: {
        sky: [0x0f061f, 0x3b0764, 0x160a2b],
        fog: 0x1e0b3b,
        bloom: 0.08,
        floorMode: 4,
        floorBase: [0.16, 0.08, 0.28],
        floorWave: [0.2, 0.78, 0.38],
        floorY: -4.0,
        hemiSky: 0xd8b4fe,
        hemiGround: 0x14532d,
        hemiInt: 0.7,
        dirColor: 0xe0e7ff,
        dirInt: 1.48,
        stars: true
      },
      arcade_neon: {
        sky: [0x060918, 0x162044, 0x0a1024],
        fog: 0x0a1024,
        bloom: 0.09,
        floorMode: 5,
        floorBase: [0.04, 0.58, 0.86],
        floorWave: [0.9, 0.16, 0.68],
        floorY: -4.4,
        hemiSky: 0xbae6fd,
        hemiGround: 0x1e1b4b,
        hemiInt: 0.72,
        dirColor: 0xf8fafc,
        dirInt: 1.55,
        stars: true
      }
    };
    const p = presets[preset] || presets.sunny_island;
    this.scene.background.setHex(p.fog);
    this.scene.fog.color.setHex(p.fog);
    this.scene.fog.density = 0; // Zero exponential fog washout over mini-games!
    if (this.bloomPass) {
      this.bloomPass.strength = p.bloom;
      this.bloomPass.threshold = p.bloom > 0 ? 1.25 : 1.5;
    }
    if (this.skyUniforms) {
      this.skyUniforms.uZenithColor.value.setHex(p.sky[0]);
      this.skyUniforms.uHorizonColor.value.setHex(p.sky[1]);
      this.skyUniforms.uGroundColor.value.setHex(p.sky[2]);
      if (this.skyUniforms.uSkyMode) this.skyUniforms.uSkyMode.value = p.floorMode;
    }
    if (this.floorUniforms) {
      this.floorUniforms.uFloorMode.value = p.floorMode;
      this.floorUniforms.uBaseColor.value.set(...p.floorBase);
      this.floorUniforms.uWaveColor.value.set(...p.floorWave);
    }
    this.targetFloorY = p.floorY;
    if (this.floorMesh) this.floorMesh.position.y = p.floorY;
    if (this.hemiLight) {
      this.hemiLight.color.setHex(p.hemiSky);
      this.hemiLight.groundColor.setHex(p.hemiGround);
      this.hemiLight.intensity = p.hemiInt;
    }
    if (this.dirLight) {
      this.dirLight.color.setHex(p.dirColor);
      this.dirLight.intensity = p.dirInt;
    }
    if (this.starField) this.starField.visible = p.stars;
  }

  enterVictoryPodium(standings) {
    if (!Array.isArray(standings) || standings.length === 0) return;
    this.enterMinigameStage({ x: 0, y: 6.4, z: 14.5 }, { x: 0, y: 2.2, z: 0 }, standings);

    // Build gleaming 3D Championship Podium Stage (1st Center Gold, 2nd Left Silver, 3rd Right Bronze, 4th Far Right)
    const stageBase = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 12.2, 0.8, 40),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 })
    );
    stageBase.position.y = -0.4;
    stageBase.receiveShadow = true;
    this.minigameGroup.add(stageBase);

    const slots = [
      { x: 0, z: -0.5, h: 3.1, col: 0xffe600 },     // 1st Gold
      { x: -3.6, z: 0.4, h: 2.1, col: 0xcbd5e1 },   // 2nd Silver
      { x: 3.6, z: 0.4, h: 1.5, col: 0xd97706 },    // 3rd Bronze
      { x: 6.8, z: 1.2, h: 0.8, col: 0x475569 }     // 4th Slate
    ];

    const podiumTargets = [];
    standings.forEach((p, rankIdx) => {
      const s = slots[rankIdx] || slots[3];
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.65, s.h, 20),
        new THREE.MeshStandardMaterial({ color: s.col, emissive: s.col, emissiveIntensity: rankIdx === 0 ? 0.55 : 0.25, metalness: 0.7, roughness: 0.2 })
      );
      ped.position.set(s.x, s.h / 2, s.z);
      ped.castShadow = true;
      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(1.5, 0.09, 8, 28),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      trim.rotation.x = Math.PI / 2;
      trim.position.set(s.x, s.h + 0.04, s.z);
      this.minigameGroup.add(ped, trim);

      const pv = this.playerVisuals[p.id];
      if (pv) {
        pv.group.position.set(s.x, s.h + 0.15, s.z);
        pv.group.rotation.set(0, 0, 0);
        pv.poseMode = rankIdx === 0 ? 'celebrate' : 'idle';
        if (pv.leaderCrown) pv.leaderCrown.visible = rankIdx === 0;
        podiumTargets.push({ pv, baseX: s.x, baseY: s.h + 0.15, baseZ: s.z, rankIdx, color: p.color });
      }
    });

    // Sculpted Giant 3D Golden Championship Trophy Chalice rotating behind 1st Place!
    const trophyGrp = new THREE.Group();
    const cupPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(1.15, 0),
      new THREE.Vector2(1.05, 0.35),
      new THREE.Vector2(0.32, 0.72),
      new THREE.Vector2(0.28, 1.45),
      new THREE.Vector2(0.92, 2.05),
      new THREE.Vector2(1.38, 3.1),
      new THREE.Vector2(1.48, 3.45),
      new THREE.Vector2(1.22, 3.45),
      new THREE.Vector2(0.82, 2.18),
      new THREE.Vector2(0.01, 2.05)
    ];
    const trophyGold = new THREE.MeshPhysicalMaterial({
      color: 0xffe600,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      metalness: 0.85,
      roughness: 0.14,
      clearcoat: 1.0
    });
    const chalice = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 24), trophyGold);
    trophyGrp.add(chalice);
    for (const s of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 8, 18, Math.PI * 1.2), trophyGold);
      handle.position.set(s * 1.32, 2.75, 0);
      handle.rotation.z = s > 0 ? -Math.PI * 0.55 : Math.PI * 0.55;
      trophyGrp.add(handle);
    }
    trophyGrp.position.set(0, 1.2, -5.2);
    this.minigameGroup.add(trophyGrp);

    // 3D Host Pip swoops onto the Championship Podium stage cheering alongside the Champion!
    this.showHostPipAt(new THREE.Vector3(-2.1, 4.5, -2.0), 'win', true);

    // Twin Sweeping Stadium Spotlight Cones framing the Championship Podium!
    const spotCones = [];
    const champColor = standings[0]?.color || 0xffe600;
    const spotGeo = new THREE.ConeGeometry(3.4, 13.5, 20, 1, true);
    spotGeo.translate(0, -6.75, 0);
    for (const s of [-1, 1]) {
      const coneMat = new THREE.MeshBasicMaterial({
        color: s < 0 ? champColor : 0x00e5ff,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const cone = new THREE.Mesh(spotGeo, coneMat);
      cone.position.set(s * 7.8, 11.8, -3.4);
      this.minigameGroup.add(cone);
      spotCones.push({ mesh: cone, side: s });
    }

    // Immediate Opening Confetti Cannon Burst over the Champion!
    this.spawnConfetti3D({ x: 0, y: 6.4, z: -0.4 }, 64);

    let fwTimer = 0.28;
    let confettiTimer = 1.15;
    const activeRockets = [];
    const rocketGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const fwColors = [0xffe600, 0x00e5ff, 0xff2a54, 0x00ff9d, 0xbd00ff, 0xff9f1c];
    this.onMinigameTick = (dt, elapsed) => {
      trophyGrp.rotation.y = elapsed * 0.9;
      trophyGrp.position.y = 1.4 + Math.sin(elapsed * 2.2) * 0.25;
      // Gentle celebratory camera sway + Champion victory jumps + Rising 3D Fireworks + Confetti Rain!
      this.minigameCamera.pos.x = Math.sin(elapsed * 0.45) * 3.8;
      this.minigameCamera.pos.y = 6.2 + Math.sin(elapsed * 0.7) * 0.45;

      // Sweeping spotlight beams across the stage
      spotCones.forEach((sc, idx) => {
        sc.mesh.rotation.z = sc.side * (0.46 + Math.sin(elapsed * 1.15 + idx * 1.4) * 0.22);
        sc.mesh.rotation.x = 0.22 + Math.cos(elapsed * 0.9 + idx) * 0.1;
      });

      podiumTargets.forEach((t) => {
        if (t.rankIdx === 0) {
          const hop = Math.abs(Math.sin(elapsed * 4.2)) * 1.1;
          t.pv.group.position.set(t.baseX, t.baseY + hop, t.baseZ);
          t.pv.group.rotation.y = elapsed * 2.2;
        } else {
          t.pv.group.rotation.y = Math.sin(elapsed * 1.6 + t.rankIdx) * 0.35;
        }
      });

      // Launch rising 3D Firework Mortar Rockets from behind the stage!
      fwTimer -= dt;
      if (fwTimer <= 0) {
        fwTimer = 0.62 + Math.random() * 0.45;
        const col = fwColors[Math.floor(Math.random() * fwColors.length)];
        const sx = (Math.random() - 0.5) * 14.5;
        const sz = -4.2 - Math.random() * 4.8;
        const rocket = new THREE.Mesh(rocketGeo, new THREE.MeshBasicMaterial({ color: col }));
        rocket.position.set(sx, 0.3, sz);
        this.minigameGroup.add(rocket);
        activeRockets.push({
          mesh: rocket,
          vx: (Math.random() - 0.5) * 1.6,
          vy: 11.5 + Math.random() * 4.0,
          targetY: 6.4 + Math.random() * 4.2,
          color: col,
          trailTimer: 0
        });
      }

      // Advance rising firework rockets & detonate dual-ring starbursts at apex!
      for (let i = activeRockets.length - 1; i >= 0; i--) {
        const r = activeRockets[i];
        r.mesh.position.x += r.vx * dt;
        r.mesh.position.y += r.vy * dt;
        r.vy = Math.max(4.0, r.vy - 4.2 * dt);
        r.trailTimer -= dt;
        if (r.trailTimer <= 0) {
          r.trailTimer = 0.055;
          this.spawn3DBurst(
            { x: r.mesh.position.x, y: r.mesh.position.y - 0.25, z: r.mesh.position.z },
            0xffe600,
            4
          );
        }
        if (r.mesh.position.y >= r.targetY) {
          const bx = r.mesh.position.x;
          const by = r.mesh.position.y;
          const bz = r.mesh.position.z;
          this.spawn3DBurst({ x: bx, y: by, z: bz }, r.color, 34);
          const secondCol = fwColors[(fwColors.indexOf(r.color) + 2) % fwColors.length];
          this.spawn3DBurst({ x: bx, y: by, z: bz }, secondCol, 18);
          this.spawn3DShockwave({ x: bx, y: by, z: bz }, `#${r.color.toString(16).padStart(6, '0')}`);
          sfx.fireworkBurst?.();
          this.minigameGroup.remove(r.mesh);
          r.mesh.material?.dispose?.();
          activeRockets.splice(i, 1);
        }
      }

      // Continuous tumbling 3D foil ribbon confetti rain over the podium!
      confettiTimer -= dt;
      if (confettiTimer <= 0) {
        confettiTimer = 1.45;
        this.spawnConfetti3D({ x: (Math.random() - 0.5) * 6.5, y: 7.8, z: (Math.random() - 0.5) * 2.4 }, 28);
      }
    };
  }

  spotlightPodiumPlayer(playerIdx, hexColor = '#ffe600') {
    const pv = this.playerVisuals[playerIdx];
    if (!pv) return;
    const pos = pv.group.position.clone();
    pv.poseMode = 'celebrate';
    this.showHostPipAt(new THREE.Vector3(pos.x + (pos.x >= 0 ? -1.85 : 1.85), pos.y + 1.85, pos.z - 0.6), 'win');
    this.spawn3DBurst({ x: pos.x, y: pos.y + 2.2, z: pos.z }, 0xffe600, 36);
    this.spawn3DShockwave({ x: pos.x, y: pos.y + 0.1, z: pos.z }, hexColor);
    this.triggerShake(0.28, 0.22);
  }

  exitMinigameStage(restorePlayers = null) {
    this.minigameActive = false;
    this.onMinigameTick = null;
    this.minigameCamera = null;
    if (this._savedFogDensity != null) this.scene.fog.density = this._savedFogDensity;
    if (this._savedFogColor != null) this.scene.fog.color.setHex(this._savedFogColor);
    if (this._savedBgColor != null) this.scene.background.setHex(this._savedBgColor);
    if (this._savedSky && this.skyUniforms) {
      this.skyUniforms.uZenithColor.value.setHex(this._savedSky[0]);
      this.skyUniforms.uHorizonColor.value.setHex(this._savedSky[1]);
      this.skyUniforms.uGroundColor.value.setHex(this._savedSky[2]);
    }
    if (this.floorUniforms && this._savedFloorBase) {
      this.floorUniforms.uFloorMode.value = this._savedFloorMode ?? 0;
      this.floorUniforms.uBaseColor.value.copy(this._savedFloorBase);
      if (this._savedFloorWave) this.floorUniforms.uWaveColor.value.copy(this._savedFloorWave);
    }
    if (this._savedTargetFloorY != null) {
      this.targetFloorY = this._savedTargetFloorY;
      if (this.floorMesh) this.floorMesh.position.y = this._savedTargetFloorY;
    }
    if (this.starField && this._savedStarVis != null) this.starField.visible = this._savedStarVis;
    if (this.orbitalRing && this._savedOrbitalVis != null) this.orbitalRing.visible = this._savedOrbitalVis;
    if (this.bloomPass && this._savedBloomStrength != null) {
      this.bloomPass.strength = this._savedBloomStrength;
      this.bloomPass.threshold = this._savedBloomThreshold;
    }
    if (this._savedExposure != null) this.renderer.toneMappingExposure = this._savedExposure;
    if (this.dirLight && this._savedDirIntensity != null) {
      this.dirLight.intensity = this._savedDirIntensity;
      this.dirLight.color.setHex(this._savedDirColor ?? 0xffffff);
      this.dirLight.position.set(16, 38, 20);
      this.dirLight.shadow.camera.left = -28;
      this.dirLight.shadow.camera.right = 28;
      this.dirLight.shadow.camera.top = 28;
      this.dirLight.shadow.camera.bottom = -28;
      this.dirLight.shadow.camera.updateProjectionMatrix();
    }
    if (this.rimLight && this._savedRimIntensity != null) this.rimLight.intensity = this._savedRimIntensity;
    if (this.hemiLight && this._savedHemiIntensity != null) {
      this.hemiLight.intensity = this._savedHemiIntensity;
      if (this._savedHemiSky != null) this.hemiLight.color.setHex(this._savedHemiSky);
      if (this._savedHemiGround != null) this.hemiLight.groundColor.setHex(this._savedHemiGround);
    }
    this.clearMinigameGroup();
    this.clearHeroGear();
    this.hideHostPip();
    this.cinematicFocus = null;
    this.boardGroup.visible = true;
    this.landmarkGroup.visible = true;
    this.sceneryGroup.visible = true;
    this.starGroup.visible = true;
    if (this.starGroup2) this.starGroup2.visible = this.secondStarTileId != null;
    if (this.weatherSystem) this.weatherSystem.visible = true;
    if (this.westLight) this.westLight.visible = true;
    if (this.eastLight) this.eastLight.visible = true;
    if (this.nexusLight) this.nexusLight.visible = true;
    this.scene.environmentIntensity = 0.85;
    this.mineMeshes.forEach((m) => (m.visible = true));
    this.fluxCacheMeshes.forEach((m) => (m.visible = true));

    this.playerVisuals.forEach((pv) => {
      if (pv.hoverRing) pv.hoverRing.visible = true;
      if (pv.jetFlame) pv.jetFlame.visible = true;
      if (pv.halo) pv.halo.visible = true;
      pv.group.visible = true;
      pv.group.rotation.set(0, 0, 0);
      pv.group.scale.setScalar(1);
      pv.poseMode = 'idle';
      if (pv.nameSprite) pv.nameSprite.visible = false;
    });
    if (restorePlayers && restorePlayers.length > 0) {
      this.syncAllPositions(restorePlayers);
      this.updateShields(restorePlayers);
      this.setActivePlayer(this.activePlayerIdx);
    }
  }

  projectPointerToArena(clientX, clientY, planeY = 0) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndcPointer, this.camera);
    this._mgGroundPlane.constant = -planeY;
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this._mgGroundPlane, hit) ? hit : null;
  }

  spawn3DBurst(pos, hexColor = 0xffe600, count = 20) {
    this._spawnBurstAt(new THREE.Vector3(pos.x, pos.y, pos.z), hexColor, count);
  }

  spawn3DShockwave(pos, hexColor = '#ff2a54') {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hexColor),
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.15, 36), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, pos.y + 0.25, pos.z);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, mat, life: 0, maxLife: 0.65 });
  }

  // ==================== LEGO / MARIO PARTY ANIMATED 3D CUTSCENES ====================
  async playStarCelebrationCutscene(playerIdx, oldStarTileId, nextStarTileId, pace = 1.0) {
    const pv = this.playerVisuals[playerIdx];
    const starTile = this.board.tiles[oldStarTileId] || this.board.tiles[0];
    const nextTile = this.board.tiles[nextStarTileId] || this.board.tiles[0];
    const dur1 = Math.max(420, Math.round(1350 / pace));
    const dur2 = Math.max(380, Math.round(1150 / pace));

    // Act 1: Golden Victory Spotlight Pillar + 3D Host Pip + 720° Barrel-Spin Celebration Jump + Fireworks!
    this.showHostPipAt(new THREE.Vector3(starTile.x + 2.1, starTile.y + 2.7, starTile.z + 1.3), 'win', true);
    const spotMat = new THREE.MeshBasicMaterial({
      color: 0xffe600,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const spotBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 22, 20, 1, true), spotMat);
    spotBeam.position.set(starTile.x, starTile.y + 11, starTile.z);
    this.scene.add(spotBeam);

    this.cinematicFocus = {
      pos: new THREE.Vector3(starTile.x, starTile.y + 1.8, starTile.z),
      startTime: performance.now(),
      endTime: performance.now() + dur1,
      startYaw: this.userYaw
    };

    const fwColors = [0xffe600, 0x00e5ff, 0xff2a54, 0x00ff9d];
    let burstWave = 0;
    const baseY = pv ? pv.group.position.y : starTile.y + 0.22;
    if (pv) pv.poseMode = 'celebrate';

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur1,
        update: (t) => {
          if (pv) {
            pv.group.position.y = baseY + Math.sin(t * Math.PI) * 3.1;
            pv.group.rotation.y = t * Math.PI * 4; // Joyous 720° celebration spin!
            const sc = 1 + Math.sin(t * Math.PI) * 0.22;
            pv.chassis.scale.setScalar(sc);
          }
          spotMat.opacity = 0.28 * (1 - t * 0.65);
          const wave = Math.floor(t * 3);
          if (wave > burstWave) {
            burstWave = wave;
            const col = fwColors[wave % fwColors.length];
            this._spawnBurstAt(new THREE.Vector3(starTile.x + (Math.random() - 0.5) * 3, starTile.y + 3.8, starTile.z + (Math.random() - 0.5) * 3), col, 22);
          }
        },
        done: () => {
          if (pv) {
            pv.group.position.y = baseY;
            pv.chassis.scale.setScalar(1);
            pv.poseMode = 'idle';
          }
          this.scene.remove(spotBeam);
          spotBeam.geometry.dispose();
          spotMat.dispose();
          resolve();
        }
      });
    });

    // Act 2: Cinematic Pan to New Chaos Star Descending from the Sky!
    this.setStarTile(nextStarTileId, false);
    this.showHostPipAt(new THREE.Vector3(nextTile.x + 2.2, nextTile.y + 3.0, nextTile.z + 1.2), 'hype');
    this.cinematicFocus = {
      pos: new THREE.Vector3(nextTile.x, nextTile.y + 1.6, nextTile.z),
      startTime: performance.now(),
      endTime: performance.now() + dur2,
      startYaw: this.userYaw + 0.4
    };

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur2,
        update: (t) => {
          const ease = 1 - Math.pow(1 - t, 3);
          this.starGroup.position.set(nextTile.x, nextTile.y + (1 - ease) * 14.0, nextTile.z);
          this.starGroup.scale.setScalar(0.5 + 0.5 * ease);
        },
        done: () => {
          this.starGroup.position.set(nextTile.x, nextTile.y, nextTile.z);
          this.starGroup.scale.setScalar(1);
          this.spawnBurst(nextStarTileId, 0xffe600, 36);
          this.spawnShockwave(nextStarTileId, '#ffe600');
          this.triggerShake(0.32, 0.22);
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== 3D CUTSCENE: BOARD -> MINI-GAME WARP BEAM ====================
  async playBoardToMinigameCutscene(hexColor = '#ffe600', pace = 1.0) {
    const dur = Math.max(520, Math.round(1650 / pace));
    const accent = new THREE.Color(hexColor);
    const hub = this.board.tiles[0] || { x: 0, y: 0, z: 0 };

    // 3D Host Pip swoops above the board & activates a giant sky Showdown Warp Portal!
    this.showHostPipAt(new THREE.Vector3(hub.x, hub.y + 4.2, hub.z), 'hype', true);

    const portalGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.28, 12, 40),
      new THREE.MeshBasicMaterial({ color: accent })
    );
    outerRing.rotation.x = Math.PI / 2;
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.16, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    innerRing.rotation.x = Math.PI / 2;
    portalGroup.add(outerRing, innerRing);
    portalGroup.position.set(hub.x, hub.y + 13.5, hub.z);
    portalGroup.scale.setScalar(0.1);
    this.scene.add(portalGroup);

    // Individual vertical neon tractor beams on every hero!
    const beams = [];
    const savedPos = [];
    this.playerVisuals.forEach((pv) => {
      if (!pv) return;
      savedPos.push({ pv, y: pv.group.position.y, rotY: pv.group.rotation.y });
      pv.poseMode = 'celebrate';
      const bMat = new THREE.MeshBasicMaterial({
        color: pv.color || accent,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 22, 16, 1, true), bMat);
      beam.position.set(pv.group.position.x, pv.group.position.y + 11, pv.group.position.z);
      this.scene.add(beam);
      beams.push({ beam, mat: bMat });
      this._spawnBurstAt(pv.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), pv.color || 0xffe600, 14);
    });

    this.cinematicFocus = {
      pos: new THREE.Vector3(hub.x, hub.y + 4.8, hub.z),
      startTime: performance.now(),
      endTime: performance.now() + dur,
      startYaw: this.userYaw,
      dist: 17.5,
      height: 7.5,
      orbitRange: 1.35
    };

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const portalEase = Math.min(1, t * 2.2);
          portalGroup.scale.setScalar(0.1 + 0.9 * (1 - Math.pow(1 - portalEase, 3)));
          outerRing.rotation.z = t * 8;
          innerRing.rotation.z = -t * 12;

          // At t > 0.35, all 4 heroes spin & rocket straight up into the Showdown Warp Portal!
          const lift = t > 0.35 ? Math.pow((t - 0.35) / 0.65, 2.1) : 0;
          savedPos.forEach(({ pv, y }) => {
            pv.group.position.y = y + Math.sin(Math.min(1, t * 2.8) * Math.PI) * 1.1 + lift * 18;
            pv.group.rotation.y += 0.22 + lift * 0.45;
            const sc = Math.max(0.25, 1 - lift * 0.65);
            pv.chassis.scale.set(sc, 1 + lift * 0.85, sc);
          });
          beams.forEach(({ mat }) => {
            mat.opacity = 0.36 * (1 - t * 0.55);
          });
        },
        done: () => {
          this.scene.remove(portalGroup);
          beams.forEach(({ beam, mat }) => {
            this.scene.remove(beam);
            beam.geometry.dispose();
            mat.dispose();
          });
          savedPos.forEach(({ pv, y, rotY }) => {
            pv.group.position.y = y;
            pv.group.rotation.y = rotY;
            pv.chassis.scale.setScalar(1);
            pv.poseMode = 'idle';
          });
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== 3D CUTSCENE: MINI-GAME WINNER SPOTLIGHT STAGE ====================
  async playMinigameWinnerCutscene(winnerIdx = 0, hexColor = '#ffe600', pace = 1.0) {
    const pv = this.playerVisuals[winnerIdx];
    if (!pv) return;
    const dur = Math.max(700, Math.round(2350 / pace));
    const accent = new THREE.Color(hexColor);

    // Freeze hero movement & clear combat tools so the winner shines cleanly on stage!
    this.clearHeroGear();
    this.playerVisuals.forEach((v, i) => {
      if (!v) return;
      v.runSpeed = 0;
      v.airborne = false;
      v.actionAnim = null;
      v.poseMode = i === winnerIdx ? 'celebrate' : 'idle';
    });

    const stagePos = pv.group.position.clone();
    const baseY = stagePos.y;

    // Sculpted 3D Golden Winner Pedestal + Spotlight Pillar + Floating Spinning Trophy Cup!
    const stageGrp = new THREE.Group();
    stageGrp.position.set(stagePos.x, baseY, stagePos.z);

    const pedMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd700,
      emissive: 0xff8800,
      emissiveIntensity: 0.3,
      metalness: 0.82,
      roughness: 0.16,
      clearcoat: 0.9
    });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 0.9, 24), pedMat);
    ped.position.y = 0.45;
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.08, 10, 32),
      new THREE.MeshBasicMaterial({ color: accent })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.92;

    const spotMat = new THREE.MeshBasicMaterial({
      color: 0xffe600,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 18, 22, 1, true), spotMat);
    beam.position.y = 9;

    // Miniature Spinning 3D Golden Trophy above the Winner
    const cup = new THREE.Group();
    const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.55, 16), pedMat);
    const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.28, 12), pedMat);
    cupStem.position.y = -0.36;
    const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.12, 14), pedMat);
    cupBase.position.y = -0.52;
    cup.add(cupBowl, cupStem, cupBase);
    cup.position.set(0, 3.65, 0);

    stageGrp.add(ped, pedRing, beam, cup);
    this.scene.add(stageGrp);

    // 3D Host Pip swoops right beside the Champion cheering with the golden mic!
    this.showHostPipAt(new THREE.Vector3(stagePos.x + 2.35, baseY + 2.0, stagePos.z + 0.9), 'win', true);

    this.cinematicFocus = {
      pos: new THREE.Vector3(stagePos.x + 0.55, baseY + 1.9, stagePos.z),
      startTime: performance.now(),
      endTime: performance.now() + dur,
      startYaw: -0.35,
      dist: 8.8,
      height: 3.4,
      orbitRange: 1.25
    };

    const fwColors = [0xffe600, 0x00e5ff, 0xff2a54, 0x00ff9d, 0xbd00ff];
    let lastWave = -1;

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const rise = Math.min(1, t * 4);
          stageGrp.scale.set(1, 0.05 + 0.95 * rise, 1);
          const hop = Math.abs(Math.sin(t * Math.PI * 3.0)) * 1.15;
          pv.group.position.y = baseY + 0.92 * rise + hop;
          pv.group.rotation.y = t * Math.PI * 4;
          cup.rotation.y = t * Math.PI * 6;
          cup.position.y = 3.5 + Math.sin(t * Math.PI * 4) * 0.25;
          spotMat.opacity = 0.25 * (1 - t * 0.35);

          const wave = Math.floor(t * 4);
          if (wave > lastWave) {
            lastWave = wave;
            this._spawnBurstAt(
              new THREE.Vector3(
                stagePos.x + (Math.random() - 0.5) * 4.2,
                baseY + 3.2 + Math.random() * 1.6,
                stagePos.z + (Math.random() - 0.5) * 4.2
              ),
              fwColors[wave % fwColors.length],
              24
            );
          }
        },
        done: () => {
          this.scene.remove(stageGrp);
          pv.group.position.y = baseY;
          pv.poseMode = 'idle';
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== 3D CUTSCENE: WORLD EVENT / VOLCANO / OVERDRIVE ====================
  async playWorldEventCutscene({ focusTileId = 0, hexColor = '#00e5ff', mood = 'hype', pace = 1.0, secondStarTileId = null } = {}) {
    const dur = Math.max(550, Math.round(1750 / pace));
    const targetTile = this.board.tiles[secondStarTileId ?? focusTileId] || this.board.tiles[0] || { x: 0, y: 0, z: 0 };
    const colHex = new THREE.Color(hexColor).getHex();

    this.showHostPipAt(new THREE.Vector3(targetTile.x + 2.4, targetTile.y + 3.6, targetTile.z + 1.4), mood, true);
    this.spawn3DShockwave({ x: targetTile.x, y: targetTile.y + 0.3, z: targetTile.z }, hexColor);
    this._spawnBurstAt(new THREE.Vector3(targetTile.x, targetTile.y + 2.6, targetTile.z), colHex, 34);
    if (mood === 'drama') this.triggerShake(0.5, 0.4);

    if (secondStarTileId != null && this.starGroup2) {
      this.setSecondStarTile(secondStarTileId, false);
      this.starGroup2.position.set(targetTile.x, targetTile.y + 15, targetTile.z);
    }

    this.cinematicFocus = {
      pos: new THREE.Vector3(targetTile.x, targetTile.y + 2.2, targetTile.z),
      startTime: performance.now(),
      endTime: performance.now() + dur,
      startYaw: this.userYaw - 0.45,
      dist: 15.5,
      height: 7.2,
      orbitRange: 1.2
    };

    let burst2Done = false;
    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          if (secondStarTileId != null && this.starGroup2) {
            const ease = 1 - Math.pow(1 - t, 3);
            this.starGroup2.position.set(targetTile.x, targetTile.y + (1 - ease) * 15, targetTile.z);
          }
          if (!burst2Done && t > 0.55) {
            burst2Done = true;
            this.spawn3DShockwave({ x: targetTile.x, y: targetTile.y + 0.4, z: targetTile.z }, hexColor);
            this._spawnBurstAt(new THREE.Vector3(targetTile.x, targetTile.y + 3.0, targetTile.z), colHex, 28);
          }
        },
        done: () => {
          if (secondStarTileId != null && this.starGroup2) {
            this.starGroup2.position.set(targetTile.x, targetTile.y, targetTile.z);
          }
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== 3D CUTSCENE: OMNIBYTE BOSS DESCENT ====================
  async playBossIntroCutscene(hexColor = '#ff2a54', pace = 1.0) {
    const dur = Math.max(600, Math.round(1850 / pace));
    if (this.bossGroup) {
      this.bossGroup.visible = true;
      this.bossGroup.position.set(0, 26, 0);
    }
    this.showHostPipAt(new THREE.Vector3(4.2, 8.2, 4.2), 'drama', true);
    this.triggerShake(0.7, 0.55);
    this.spawn3DShockwave({ x: 0, y: 0.6, z: 0 }, hexColor);

    this.cinematicFocus = {
      pos: new THREE.Vector3(0, 9.5, 0),
      startTime: performance.now(),
      endTime: performance.now() + dur,
      startYaw: this.userYaw,
      dist: 16.5,
      height: 4.5,
      orbitRange: 1.35
    };

    let slamDone = false;
    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          if (this.bossGroup) {
            const ease = 1 - Math.pow(1 - Math.min(1, t * 1.4), 3);
            this.bossGroup.position.y = 26 - ease * 15.4;
          }
          if (!slamDone && t > 0.65) {
            slamDone = true;
            this._spawnBurstAt(new THREE.Vector3(0, 10.6, 0), 0xff2a54, 44);
            this.spawn3DShockwave({ x: 0, y: 1.2, z: 0 }, '#ff2a54');
            this.triggerShake(0.6, 0.35);
          }
        },
        done: () => {
          if (this.bossGroup) this.bossGroup.position.y = 10.6;
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== 3D CUTSCENE: CHANCE TIME SPOTLIGHT ====================
  async playChanceTimeIntroCutscene(pace = 1.0) {
    const dur = Math.max(500, Math.round(1350 / pace));
    const hub = this.board.tiles[0] || { x: 0, y: 0, z: 0 };
    this.showHostPipAt(new THREE.Vector3(hub.x, hub.y + 3.4, hub.z), 'drama', true);
    this.spawn3DShockwave({ x: hub.x, y: hub.y + 0.4, z: hub.z }, '#ffe600');
    this._spawnBurstAt(new THREE.Vector3(hub.x, hub.y + 3.0, hub.z), 0xffe600, 36);
    this._spawnBurstAt(new THREE.Vector3(hub.x, hub.y + 3.4, hub.z), 0xff00c8, 28);

    this.cinematicFocus = {
      pos: new THREE.Vector3(hub.x, hub.y + 2.6, hub.z),
      startTime: performance.now(),
      endTime: performance.now() + dur,
      startYaw: this.userYaw,
      dist: 10.5,
      height: 4.0,
      orbitRange: 1.4
    };

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: () => {},
        done: () => {
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  spawnHeroEmoteBubble(playerIdx, emoji = '🔥', hexColor = '#00e5ff') {
    const pv = this.playerVisuals[playerIdx];
    if (!pv || typeof document === 'undefined') return;
    // Cancel any in-flight emote on this hero so rapid tapping never stacks sprites or drifts Y mid-jump!
    if (typeof pv._activeEmoteCleanup === 'function') {
      pv._activeEmoteCleanup();
    }
    const clean = String(emoji || '🔥').slice(0, 4);
    const STICKER_CAPTIONS = {
      '🔥': "LET'S GO!",
      '👑': 'TOO EASY!',
      '😱': 'NO WAY!',
      '💀': 'R.I.P.!',
      '😂': 'HAHAHA!',
      '👏': 'NICE!',
      '🤝': 'GG!',
      '⚡': 'ZOOM!',
      '🎯': 'SNIPED!',
      '😈': 'UH OH!',
      '🎉': 'WOOHOO!'
    };
    const caption = STICKER_CAPTIONS[clean] || 'CHAOS!';

    // Crisp Mario Party Comic Sticker Speech Bubble CanvasTexture!
    const c = document.createElement('canvas');
    c.width = 280;
    c.height = 160;
    const ctx = c.getContext('2d');
    const r = 34;
    const bx = 16, by = 14, bw = 248, bh = 104;

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.roundRect(bx + 4, by + 6, bw, bh, r);
    ctx.fill();

    // Comic Speech Bubble Body + Pointer Tail
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, r);
    ctx.fill();
    ctx.stroke();

    // Speech pointer triangle
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(122, by + bh - 4);
    ctx.lineTo(140, by + bh + 28);
    ctx.lineTo(158, by + bh - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(122, by + bh - 1);
    ctx.lineTo(140, by + bh + 28);
    ctx.lineTo(158, by + bh - 1);
    ctx.stroke();

    // Glossy inner highlight strip
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(bx + 12, by + 8, bw - 24, 24, 12);
    ctx.fill();

    // Big Emoji + Bold Comic Caption!
    ctx.font = '56px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(clean, 66, by + bh * 0.54);

    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(caption, 108, by + bh * 0.54);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 32;
    const basePos = pv.group.position.clone();
    sprite.position.set(basePos.x, basePos.y + 3.05, basePos.z);
    sprite.scale.set(0.1, 0.1, 1);
    this.scene.add(sprite);

    // Expressive Per-Emoji 3D Hero Body Animation (Backflip / Victory Spin / Shocked Recoil / Laugh Bounce)!
    const startY = pv.group.position.y;
    const startRotY = pv.group.rotation.y;
    const prevPose = pv.poseMode;
    const emoteAnim =
      ['🔥', '🎉', '⚡'].includes(clean)
        ? 'backflip'
        : ['👑', '🎯'].includes(clean)
        ? 'spin'
        : ['😱', '💀'].includes(clean)
        ? 'shock'
        : ['😂', '😈'].includes(clean)
        ? 'laugh'
        : ['👏', '🤝'].includes(clean)
        ? 'clap'
        : 'hop';

    if (!this.minigameActive) {
      pv.poseMode = emoteAnim === 'shock' ? 'hit' : 'celebrate';
      if (emoteAnim === 'backflip' || emoteAnim === 'spin' || emoteAnim === 'clap') {
        this._spawnBurstAt(basePos.clone().add(new THREE.Vector3(0, 1.0, 0)), new THREE.Color(hexColor).getHex(), 18);
      }
    }

    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      if (pv._activeEmoteCleanup === cleanup) pv._activeEmoteCleanup = null;
      this.scene.remove(sprite);
      tex.dispose();
      mat.dispose();
      if (!this.minigameActive) {
        pv.group.position.y = startY;
        pv.group.rotation.y = startRotY;
        pv.group.rotation.z = 0;
        pv.group.scale.setScalar(1);
        if (pv.chassis) pv.chassis.rotation.x = 0;
        pv.poseMode = prevPose === 'hit' ? 'idle' : prevPose || 'idle';
      }
    };
    pv._activeEmoteCleanup = cleanup;

    const animEntry = {
      startTime: performance.now(),
      duration: 2200,
      update: (t) => {
        if (cleanedUp) return;
        const curP = pv.group.position;
        const pop = t < 0.14 ? (t / 0.14) * 1.22 : t < 0.24 ? 1.22 - ((t - 0.14) / 0.1) * 0.22 : 1.0;
        sprite.scale.set(2.85 * pop, 1.62 * pop, 1);
        sprite.position.set(curP.x + Math.sin(t * 8) * 0.12, curP.y + 3.05 + t * 1.05, curP.z);
        mat.opacity = t > 0.74 ? Math.max(0, 1 - (t - 0.74) / 0.26) : 1;

        if (!this.minigameActive && t < 0.42) {
          const p = t / 0.42;
          if (emoteAnim === 'backflip') {
            pv.group.position.y = startY + Math.sin(p * Math.PI) * 1.35;
            if (pv.chassis) pv.chassis.rotation.x = -p * Math.PI * 2;
          } else if (emoteAnim === 'spin') {
            pv.group.position.y = startY + Math.sin(p * Math.PI) * 0.9;
            pv.group.rotation.y = startRotY + p * Math.PI * 2;
          } else if (emoteAnim === 'shock') {
            pv.group.position.y = startY + Math.sin(p * Math.PI) * 0.65;
            pv.group.rotation.z = Math.sin(p * Math.PI * 6) * 0.28 * (1 - p);
          } else if (emoteAnim === 'laugh') {
            pv.group.position.y = startY + Math.abs(Math.sin(p * Math.PI * 3)) * 0.55;
            pv.group.rotation.z = Math.sin(p * Math.PI * 4) * 0.18;
            pv.group.scale.set(1 + Math.sin(p * Math.PI * 6) * 0.08, 1 - Math.sin(p * Math.PI * 6) * 0.08, 1 + Math.sin(p * Math.PI * 6) * 0.08);
          } else if (emoteAnim === 'clap') {
            pv.group.position.y = startY + Math.abs(Math.sin(p * Math.PI * 2)) * 0.72;
            pv.group.scale.set(1 + Math.sin(p * Math.PI * 4) * 0.06, 1 - Math.sin(p * Math.PI * 4) * 0.05, 1 + Math.sin(p * Math.PI * 4) * 0.06);
          } else {
            pv.group.position.y = startY + Math.sin(p * Math.PI) * 0.65;
          }
        } else if (!this.minigameActive && t >= 0.42 && t < 0.48) {
          pv.group.position.y = startY;
          pv.group.rotation.z = 0;
          pv.group.scale.setScalar(1);
          if (pv.chassis) pv.chassis.rotation.x = 0;
        }
      },
      done: () => cleanup()
    };
    this.activeAnimations.push(animEntry);
  }

  playHiddenBlockCutscene(playerIdx, tileId, rewardText = '+10⚡', pace = 1.0) {
    const pv = this.playerVisuals[playerIdx];
    const tile = this.board.tiles[tileId];
    if (!pv || !tile) return Promise.resolve();

    // Gleaming Mario Party Golden "?" Hidden Block!
    let blockTex = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 112, 112);
      ctx.font = '900 84px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#78350f';
      ctx.fillText('?', 66, 70);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('?', 62, 66);
      blockTex = new THREE.CanvasTexture(c);
      blockTex.colorSpace = THREE.SRGBColorSpace;
    }

    const blockMat = new THREE.MeshStandardMaterial({
      map: blockTex,
      color: blockTex ? 0xffffff : 0xffe600,
      emissive: 0xffaa00,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.35
    });
    const blockGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);
    const block = new THREE.Mesh(blockGeo, blockMat);
    const basePos = pv.group.position.clone();
    block.position.set(basePos.x, basePos.y + 2.6, basePos.z);
    block.scale.setScalar(0.05);
    this.scene.add(block);

    const dur = Math.max(460, Math.round(1050 / pace));
    const startY = pv.group.position.y;
    let smashed = false;

    return new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          if (t < 0.38) {
            const p = t / 0.38;
            block.scale.setScalar(0.05 + p * 0.95);
            block.rotation.y = p * Math.PI * 2;
          } else if (t < 0.68) {
            const p = (t - 0.38) / 0.3;
            pv.group.position.y = startY + Math.sin(p * Math.PI) * 1.55;
            pv.poseMode = 'celebrate';
            if (p > 0.45 && !smashed) {
              smashed = true;
              block.visible = false;
              this._spawnBurstAt(new THREE.Vector3(basePos.x, basePos.y + 2.6, basePos.z), 0xffe600, 34);
              this.spawnShockwave(tileId, '#ffe600');
              this.triggerShake(0.32, 0.2);
              this.spawnFloatingText(tileId, `✨ HIDDEN BLOCK! ${rewardText}`, '#ffe600', playerIdx);
            }
          } else {
            pv.group.position.y = startY;
          }
        },
        done: () => {
          this.scene.remove(block);
          blockGeo.dispose();
          blockMat.dispose();
          if (blockTex) blockTex.dispose();
          pv.group.position.y = startY;
          pv.poseMode = 'idle';
          resolve();
        }
      });
    });
  }

  playHazardHitCutscene(playerIdx, pace = 1.0) {
    const pv = this.playerVisuals[playerIdx];
    if (!pv) return Promise.resolve();
    const baseY = pv.group.position.y;
    const dur = Math.max(260, Math.round(620 / pace));

    // Scatter flying golden Flux coins out of the hit player!
    this._spawnBurstAt(pv.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffe600, 16);
    this._spawnBurstAt(pv.group.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xff2a54, 18);
    pv.poseMode = 'hit';

    return new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const hop = Math.sin(t * Math.PI) * 2.1;
          pv.group.position.y = baseY + hop;
          pv.group.rotation.z = Math.sin(t * Math.PI * 4) * 0.65 * (1 - t);
          pv.group.rotation.x = Math.sin(t * Math.PI * 3) * 0.45 * (1 - t);
        },
        done: () => {
          pv.group.position.y = baseY;
          pv.group.rotation.z = 0;
          pv.group.rotation.x = 0;
          pv.poseMode = 'idle';
          resolve();
        }
      });
    });
  }

  playUltimateCutscene(playerIdx, hexColor = '#00e5ff', pace = 1.0) {
    const pv = this.playerVisuals[playerIdx];
    if (!pv) return Promise.resolve();

    const col = new THREE.Color(hexColor);
    const dur = Math.max(360, Math.round(1050 / pace));
    const origin = pv.group.position.clone();
    const baseY = origin.y;

    const pillarMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.35, 20, 20, 1, true), pillarMat);
    pillar.position.set(origin.x, origin.y + 10, origin.z);
    this.scene.add(pillar);

    this.cinematicFocus = {
      pos: new THREE.Vector3(origin.x, origin.y + 1.8, origin.z),
      startTime: performance.now(),
      endTime: performance.now() + dur + 220,
      startYaw: this.userYaw
    };

    pv.poseMode = 'celebrate';
    this.spawn3DShockwave(origin, hexColor);
    this._spawnBurstAt(origin.clone().add(new THREE.Vector3(0, 1.5, 0)), col.getHex(), 34);
    this.triggerShake(0.45, 0.34);

    let midWaveFired = false;
    return new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const lift = Math.sin(t * Math.PI) * 2.55;
          pv.group.position.y = baseY + lift;
          pv.group.rotation.y = t * Math.PI * 2;
          const sc = 1 + Math.sin(t * Math.PI) * 0.28;
          pv.chassis.scale.setScalar(sc);
          pillar.scale.set(1 + t * 0.55, 1, 1 + t * 0.55);
          pillarMat.opacity = 0.36 * (1 - t);
          if (!midWaveFired && t > 0.45) {
            midWaveFired = true;
            this.spawn3DShockwave(origin, '#ffe600');
          }
        },
        done: () => {
          pv.group.position.y = baseY;
          pv.chassis.scale.setScalar(1);
          pv.poseMode = 'idle';
          this.scene.remove(pillar);
          pillar.geometry.dispose();
          pillarMat.dispose();
          resolve();
        }
      });
    });
  }

  focusShopTile(tileId, durationMs = 2600) {
    const tile = this.board.tiles[tileId];
    if (!tile) return;
    this.cinematicFocus = {
      pos: new THREE.Vector3(tile.x, tile.y + 1.5, tile.z),
      startTime: performance.now(),
      endTime: performance.now() + durationMs,
      startYaw: this.userYaw
    };
    this.spawnShockwave(tileId, '#00ffea');
  }

  scoutTile3D(tileId, hexColor = '#ffe600', durationMs = 2400) {
    const tile = this.board?.tiles?.[tileId];
    if (!tile) return;
    this.cinematicFocus = {
      pos: new THREE.Vector3(tile.x, tile.y + 1.65, tile.z),
      startTime: performance.now(),
      endTime: performance.now() + durationMs,
      startYaw: this.userYaw
    };
    const colHex = new THREE.Color(hexColor).getHex();
    this.spawnShockwave(tileId, hexColor);
    this.spawnBurst(tileId, colHex, 20);
  }

  previewLandingTile3D(tileId, hexColor = '#00e5ff') {
    const tile = this.board?.tiles?.[tileId];
    if (!tile) return;
    this.highlightedTileIds.add(tileId);
    const tm = this.tileMeshes?.[tileId];
    if (tm?.hlMat) {
      tm.hlMat.color?.set(hexColor);
      tm.hlMat.opacity = 0.72;
    }
    this.scoutTile3D(tileId, hexColor, 1400);
  }

  clearPreviewLanding3D(keepIds = []) {
    const keep = new Set(keepIds);
    this.highlightedTileIds.forEach((id) => {
      if (!keep.has(id)) {
        this.highlightedTileIds.delete(id);
        const tm = this.tileMeshes?.[id];
        if (tm?.hlMat) tm.hlMat.opacity = 0;
        if (tm?.rimMat) tm.rimMat.emissiveIntensity = tm.baseIntensity;
      }
    });
  }

  resetBoardCamera() {
    this.cameraMode = 'follow';
    this.userYaw = 0;
    this.userPitch = 0.52;
    this.userZoom = 1;
    this.cinematicFocus = null;
    this.clearHeroTurntable3D();
    this.exitHeroSelectStage3D();
  }

  exitHeroSelectStage3D() {
    if (this._heroSelectStageGroup) {
      this._heroSelectStageGroup.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.scene.remove(this._heroSelectStageGroup);
      this._heroSelectStageGroup = null;
    }
    this._heroSelectStage = null;
    this.playerVisuals?.forEach((pv) => {
      if (pv?.group) pv.group.scale.setScalar(1);
    });
  }

  // 🌟 FULL-SCREEN 4-PEDESTAL SMASH / MARIO-PARTY 3D HERO SELECT STAGE!
  enterHeroSelectStage3D(players, focusIdx = 0) {
    this.clearHeroTurntable3D();
    this.exitHeroSelectStage3D();
    this.cameraMode = 'menu';

    const stageY = 12.5;
    const slots = [
      { x: -4.25, z: 0.35 },
      { x: -1.42, z: -0.18 },
      { x: 1.42, z: -0.18 },
      { x: 4.25, z: 0.35 }
    ];

    const stageGrp = new THREE.Group();
    // Sleek Floating Stadium Showcase Deck
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.8, 0.55, 48),
      new THREE.MeshStandardMaterial({ color: 0x0b1228, metalness: 0.78, roughness: 0.24 })
    );
    deck.position.set(0, stageY - 0.28, 0);
    const deckRim = new THREE.Mesh(
      new THREE.TorusGeometry(7.35, 0.08, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.65 })
    );
    deckRim.rotation.x = Math.PI / 2;
    deckRim.position.set(0, stageY + 0.02, 0);
    stageGrp.add(deck, deckRim);

    const pedestals = [];
    slots.forEach((s, idx) => {
      const p = players?.[idx];
      const accentInt = new THREE.Color(p?.hex || '#00e5ff').getHex();
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.02, 1.18, 0.44, 28),
        new THREE.MeshStandardMaterial({ color: 0x162040, metalness: 0.85, roughness: 0.18 })
      );
      ped.position.set(s.x, stageY + 0.22, s.z);

      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(1.06, 0.065, 10, 36),
        new THREE.MeshBasicMaterial({ color: accentInt })
      );
      trim.rotation.x = Math.PI / 2;
      trim.position.set(s.x, stageY + 0.45, s.z);

      const holo = new THREE.Mesh(
        new THREE.TorusGeometry(1.28, 0.032, 8, 36, Math.PI * 1.45),
        new THREE.MeshBasicMaterial({ color: accentInt, transparent: true, opacity: 0.72 })
      );
      holo.rotation.x = Math.PI / 2;
      holo.position.set(s.x, stageY + 0.48, s.z);

      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.65, 7.6, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: accentInt,
          transparent: true,
          opacity: idx === focusIdx ? 0.16 : 0.075,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      beam.position.set(s.x, stageY + 4.1, s.z);

      stageGrp.add(ped, trim, holo, beam);
      pedestals.push({ x: s.x, y: stageY + 0.56, z: s.z, trim, holo, beam });
    });

    this.scene.add(stageGrp);
    this._heroSelectStageGroup = stageGrp;
    this._heroSelectStage = {
      stageY,
      pedestals,
      focusIdx,
      startTime: performance.now(),
      hopTimers: [0, 0, 0, 0]
    };

    // Place all 4 sculpted heroes proudly onto the 4 pedestals!
    if (Array.isArray(players)) this.initPlayers(players);
    this._placeHeroesOnSelectStage(focusIdx);
  }

  _placeHeroesOnSelectStage(focusIdx = 0) {
    if (!this._heroSelectStage) return;
    this._heroSelectStage.focusIdx = focusIdx;
    this._heroSelectStage.pedestals.forEach((ped, idx) => {
      const pv = this.playerVisuals?.[idx];
      if (!pv) return;
      pv.group.position.set(ped.x, ped.y, ped.z);
      pv.group.rotation.set(0, (idx - 1.5) * -0.14, 0);
      pv.group.scale.setScalar(1.16);
      pv.baseY = ped.y;
      pv.poseMode = idx === focusIdx ? 'celebrate' : 'idle';
      if (pv.nameSprite) pv.nameSprite.visible = false;
      if (pv.turnBeacon) pv.turnBeacon.visible = false;
      if (ped.beam?.material) ped.beam.material.opacity = idx === focusIdx ? 0.18 : 0.075;
    });
  }

  updateHeroSelectStage3D(players, pulseSlotIdx = -1, focusIdx = 0) {
    if (!this._heroSelectStage) {
      this.enterHeroSelectStage3D(players, focusIdx);
      return;
    }
    if (Array.isArray(players)) {
      this.initPlayers(players);
      players.forEach((p, idx) => {
        const ped = this._heroSelectStage.pedestals[idx];
        if (!ped || !p?.hex) return;
        const cInt = new THREE.Color(p.hex).getHex();
        ped.trim?.material?.color?.setHex(cInt);
        ped.holo?.material?.color?.setHex(cInt);
        ped.beam?.material?.color?.setHex(cInt);
      });
    }
    this._placeHeroesOnSelectStage(focusIdx);

    if (pulseSlotIdx >= 0 && pulseSlotIdx < this._heroSelectStage.pedestals.length) {
      const ped = this._heroSelectStage.pedestals[pulseSlotIdx];
      const pv = this.playerVisuals?.[pulseSlotIdx];
      const hex = players?.[pulseSlotIdx]?.hex || '#00e5ff';
      const cInt = new THREE.Color(hex).getHex();
      if (pv) {
        pv.poseMode = 'celebrate';
        const baseY = ped.y;
        const baseRotY = (pulseSlotIdx - 1.5) * -0.14;
        this.spawn3DShockwave({ x: ped.x, y: baseY + 0.08, z: ped.z }, hex);
        this.spawn3DBurst({ x: ped.x, y: baseY + 1.35, z: ped.z }, cInt, 24);
        this.activeAnimations.push({
          startTime: performance.now(),
          duration: 560,
          update: (t) => {
            if (!this._heroSelectStage || !pv?.group) return;
            const hop = Math.sin(t * Math.PI) * 1.15;
            pv.group.position.y = baseY + hop;
            pv.group.rotation.y = baseRotY + t * Math.PI * 2;
            const stretch = 1 + Math.sin(t * Math.PI) * 0.14;
            pv.chassis.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
          },
          done: () => {
            if (!pv?.group) return;
            pv.group.position.y = baseY;
            pv.group.rotation.y = baseRotY;
            pv.chassis.scale.setScalar(1);
          }
        });
      }
    }
  }

  clearHeroTurntable3D() {
    if (this._garageStageGroup) {
      this._garageStageGroup.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.scene.remove(this._garageStageGroup);
      this._garageStageGroup = null;
    }
    this._garageShowcase = null;
  }

  // 🎨 Live 3D Hero Garage Turntable (close-up spotlighted showcase on Chassis, Paint, Hat & Aura changes!)
  showcaseHeroTurntable3D(playerIdx = 0, hexColor = '#00e5ff', durationMs = 5400) {
    if (this.minigameActive || this.cameraMode !== 'menu') return;
    const pv = this.playerVisuals?.[playerIdx];
    if (!pv) return;

    this.clearHeroTurntable3D();
    const accentInt = new THREE.Color(hexColor || '#00e5ff').getHex();
    const basePos = pv.group.position.clone();

    // Sculpted Chrome Garage Pedestal + Counter-Rotating Neon Rings + Vertical Spotlight Beam
    const stage = new THREE.Group();
    stage.position.set(basePos.x, basePos.y - 0.14, basePos.z);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.72, 0.22, 32),
      new THREE.MeshPhysicalMaterial({ color: 0x111936, metalness: 0.72, roughness: 0.22, clearcoat: 0.9 })
    );
    const ringOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.065, 10, 40),
      new THREE.MeshBasicMaterial({ color: accentInt, transparent: true, opacity: 0.95 })
    );
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = 0.13;

    const ringInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.045, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 })
    );
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.y = 0.15;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.75, 7.5, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: accentInt,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    beam.position.y = 3.8;

    stage.add(disc, ringOuter, ringInner, beam);
    stage.userData = { ringOuter, ringInner, beam };
    this.scene.add(stage);
    this._garageStageGroup = stage;

    // Celebratory 360° Hero Spin + Joy Hop + Color Burst!
    const startY = pv.group.position.y;
    const startRotY = pv.group.rotation.y;
    pv.poseMode = 'celebrate';
    this._spawnBurstAt(basePos.clone().add(new THREE.Vector3(0, 1.1, 0)), accentInt, 24);
    this.spawn3DShockwave(basePos, hexColor || '#00e5ff');

    this.activeAnimations.push({
      startTime: performance.now(),
      duration: 620,
      update: (t) => {
        const arc = Math.sin(t * Math.PI);
        pv.group.position.y = startY + arc * 0.95;
        pv.group.rotation.y = startRotY + t * Math.PI * 2;
      },
      done: () => {
        pv.group.position.y = startY;
        pv.group.rotation.y = startRotY;
        pv.poseMode = 'idle';
      }
    });

    const now = performance.now();
    this._garageShowcase = {
      playerIdx,
      pos: basePos.clone(),
      startTime: now,
      endTime: now + durationMs,
      startYaw: Math.atan2(this.currentCamPos.x - basePos.x, this.currentCamPos.z - basePos.z)
    };
  }

  focusChaosTile(tileId, durationMs = 2400) {
    const tile = this.board.tiles[tileId];
    if (!tile) return;
    this.cinematicFocus = {
      pos: new THREE.Vector3(tile.x, tile.y + 1.6, tile.z),
      startTime: performance.now(),
      endTime: performance.now() + durationMs,
      startYaw: this.userYaw
    };
    this.spawnShockwave(tileId, '#bd00ff');
    this.spawnBurst(tileId, 0xbd00ff, 28);
  }

  clearDuelStage3D() {
    if (this._duelRingGroup) {
      this.scene.remove(this._duelRingGroup);
      this._duelRingGroup.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
        else obj.material?.dispose?.();
      });
      this._duelRingGroup = null;
    }
    this._duelRingTileId = null;
  }

  triggerDuelClash3D(tileId = null) {
    const tid = tileId != null ? tileId : this._duelRingTileId;
    const tile = tid != null ? this.board?.tiles?.[tid] : null;
    if (!tile) return;
    const center = new THREE.Vector3(tile.x, tile.y + 1.25, tile.z);
    this._spawnBurstAt(center, 0xffe600, 34);
    this.spawn3DShockwave(new THREE.Vector3(tile.x, tile.y + 0.16, tile.z), '#ffe600');
    this.triggerShake(0.42, 0.24);
  }

  playDuelIntroCutscene(pAIdx, pBIdx, tileId, isOverdrive = false) {
    const tile = this.board.tiles[tileId];
    const pvA = this.playerVisuals[pAIdx];
    const pvB = this.playerVisuals[pBIdx];
    if (!tile) return;
    this.clearDuelStage3D();
    this._duelRingTileId = tileId;

    const ringCol = isOverdrive ? 0xffe600 : 0xff2a54;
    const ringHex = isOverdrive ? '#ffe600' : '#ff2a54';

    // Sculpted 3D Neon Duel Face-Off Arena Ring + Twin Spotlights + Clash Tether!
    const grp = new THREE.Group();
    grp.position.set(tile.x, tile.y + 0.18, tile.z);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.11, 10, 32),
      new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.92 })
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.name = 'duelOuterRing';

    const innerDisc = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 2.22, 28),
      new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
    );
    innerDisc.rotation.x = -Math.PI / 2;
    innerDisc.position.y = 0.02;
    innerDisc.name = 'duelInnerDisc';

    // Twin vertical spotlight cones illuminating both rival mechs!
    const spotMat = new THREE.MeshBasicMaterial({
      color: ringCol,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const spotA = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.05, 5.2, 16, 1, true), spotMat);
    spotA.position.set(-1.15, 2.6, 0);
    const spotB = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.05, 5.2, 16, 1, true), spotMat);
    spotB.position.set(1.15, 2.6, 0);

    // Crackling standoff energy tether connecting both duelists!
    const tether = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.78 })
    );
    tether.rotation.z = Math.PI / 2;
    tether.position.set(0, 1.15, 0);
    tether.name = 'duelTether';

    grp.add(outerRing, innerDisc, spotA, spotB, tether);
    this.scene.add(grp);
    this._duelRingGroup = grp;

    this.cinematicFocus = {
      pos: new THREE.Vector3(tile.x, tile.y + 1.5, tile.z),
      startTime: performance.now(),
      endTime: performance.now() + 8500,
      startYaw: this.userYaw
    };
    if (pvA && pvB) {
      pvA.group.position.set(tile.x - 1.15, tile.y + 0.22, tile.z);
      pvB.group.position.set(tile.x + 1.15, tile.y + 0.22, tile.z);
      pvA.group.rotation.y = Math.PI / 2;
      pvB.group.rotation.y = -Math.PI / 2;
    }
    this.spawnShockwave(tileId, ringHex);
    this.spawnBurst(tileId, ringCol, 32);
    this.triggerShake(0.38, 0.28);
  }

  async playDuelOutcomeCutscene(winnerIdx, loserIdx, stolenFlux = 5, isOverdrive = false, pace = 1.0) {
    const pvW = this.playerVisuals[winnerIdx];
    const pvL = this.playerVisuals[loserIdx];
    const dur = Math.max(420, Math.round((isOverdrive ? 1080 : 880) / pace));

    // Fire 3D Energy Clash Beam + Orbiting Stolen Golden Flux Orbs from Loser -> Winner!
    const tempGroup = new THREE.Group();
    const disposables = [];
    const track = (m) => {
      if (m.geometry) disposables.push(m.geometry);
      if (m.material) disposables.push(m.material);
      return m;
    };
    const orbs = [];
    let beamMat = null;
    let wPos = null;
    let lPos = null;

    if (pvW && pvL) {
      wPos = pvW.group.position.clone().add(new THREE.Vector3(0, 1.25, 0));
      lPos = pvL.group.position.clone().add(new THREE.Vector3(0, 1.25, 0));
      const dir = new THREE.Vector3().subVectors(lPos, wPos);
      const len = Math.max(0.2, dir.length());
      beamMat = new THREE.MeshBasicMaterial({ color: isOverdrive ? 0xffe600 : 0x00e5ff, transparent: true, opacity: 0.95 });
      const beam = track(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 10), beamMat));
      beam.position.copy(wPos).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      tempGroup.add(beam);

      const orbCount = Math.max(3, Math.min(6, Math.ceil((stolenFlux || 4) / 2)));
      const orbGeo = new THREE.OctahedronGeometry(0.26, 0);
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xffe600,
        emissive: 0xffaa00,
        emissiveIntensity: 1.8,
        metalness: 0.4,
        roughness: 0.15
      });
      disposables.push(orbGeo, orbMat);
      for (let i = 0; i < orbCount; i++) {
        const orb = new THREE.Mesh(orbGeo, orbMat);
        orb.position.copy(lPos);
        tempGroup.add(orb);
        orbs.push({ mesh: orb, delay: i * 0.08, arcH: 2.1 + (i % 3) * 0.65, side: (i % 2 === 0 ? 1 : -1) * (0.4 + i * 0.15) });
      }
      this.scene.add(tempGroup);
      this._spawnBurstAt(lPos, isOverdrive ? 0xffe600 : 0xff2a54, 34);
      this.spawn3DShockwave(pvL.group.position, isOverdrive ? '#ffe600' : '#ff2a54');
      this.triggerShake(0.45, 0.25);
    }

    const tasks = [];
    if (pvW) {
      const baseY = pvW.group.position.y;
      const baseRotX = pvW.group.rotation.x;
      pvW.poseMode = 'celebrate';
      this._spawnBurstAt(pvW.group.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xffe600, 32);
      tasks.push(
        new Promise((resolve) => {
          this.activeAnimations.push({
            startTime: performance.now(),
            duration: dur,
            update: (t) => {
              // 360° celebratory victory backflip!
              pvW.group.position.y = baseY + Math.sin(t * Math.PI) * 2.25;
              pvW.group.rotation.x = baseRotX - t * Math.PI * 2;
              if (beamMat) beamMat.opacity = Math.max(0, 0.95 * (1 - t * 2.2));
              if (lPos && wPos) {
                orbs.forEach((o) => {
                  const p = Math.max(0, Math.min(1, (t - o.delay) / Math.max(0.25, 1 - o.delay)));
                  const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
                  o.mesh.position.lerpVectors(lPos, wPos, ease);
                  o.mesh.position.y += Math.sin(p * Math.PI) * o.arcH;
                  o.mesh.position.z += Math.sin(p * Math.PI) * o.side;
                  o.mesh.rotation.y = t * Math.PI * 8;
                });
              }
            },
            done: () => {
              pvW.group.position.y = baseY;
              pvW.group.rotation.x = baseRotX;
              pvW.poseMode = 'idle';
              this.scene.remove(tempGroup);
              new Set(disposables).forEach((d) => d.dispose?.());
              this.clearDuelStage3D();
              this.cinematicFocus = null;
              if (wPos) {
                this._spawnBurstAt(wPos, 0xffe600, isOverdrive ? 40 : 24);
                this.spawn3DShockwave(pvW.group.position, '#ffe600');
              }
              resolve();
            }
          });
        })
      );
    }
    if (loserIdx != null) {
      tasks.push(this.playHazardHitCutscene(loserIdx, pace));
    }
    await Promise.all(tasks);
  }

  async playHighFiveCutscene(pAIdx, pBIdx, tileId, pace = 1.0) {
    const tile = this.board.tiles[tileId];
    const pvA = this.playerVisuals[pAIdx];
    const pvB = this.playerVisuals[pBIdx];
    if (!tile || !pvA || !pvB) return;

    const dur = Math.max(300, Math.round(720 / pace));
    pvA.group.position.set(tile.x - 0.8, tile.y + 0.22, tile.z);
    pvB.group.position.set(tile.x + 0.8, tile.y + 0.22, tile.z);
    pvA.group.rotation.y = Math.PI / 2;
    pvB.group.rotation.y = -Math.PI / 2;
    pvA.poseMode = 'celebrate';
    pvB.poseMode = 'celebrate';
    const baseY = tile.y + 0.22;

    this.cinematicFocus = {
      pos: new THREE.Vector3(tile.x, tile.y + 1.6, tile.z),
      startTime: performance.now(),
      endTime: performance.now() + dur + 300,
      startYaw: this.userYaw
    };
    this.spawnShockwave(tileId, '#00ff9d');
    this.spawnBurst(tileId, 0x00ff9d, 28);

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const hop = Math.sin(t * Math.PI) * 1.85;
          pvA.group.position.y = baseY + hop;
          pvB.group.position.y = baseY + hop;
        },
        done: () => {
          pvA.group.position.y = baseY;
          pvB.group.position.y = baseY;
          pvA.poseMode = 'idle';
          pvB.poseMode = 'idle';
          resolve();
        }
      });
    });
  }

  async playSiphonBeamCutscene(fromPlayerIdx, toPlayerIdx, hexColor = '#00ff9d', isStarHeist = false, pace = 1.0) {
    const pvFrom = this.playerVisuals[fromPlayerIdx];
    const pvTo = this.playerVisuals[toPlayerIdx];
    if (!pvFrom || !pvTo) return;

    const a = pvFrom.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
    const b = pvTo.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = Math.max(0.2, dir.length());
    const col = new THREE.Color(hexColor);
    const dur = Math.max(360, Math.round((isStarHeist ? 1050 : 780) / pace));

    // Glowing 3D Energy Tether Beam connecting Victim -> Attacker!
    const beamMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(isStarHeist ? 0.22 : 0.14, isStarHeist ? 0.22 : 0.14, len, 10), beamMat);
    beam.position.copy(a).addScaledVector(dir, 0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    this.scene.add(beam);

    // Arcing 3D Stolen Star (for Star Siphon) or Golden Flux Orb Cluster!
    const payload = new THREE.Mesh(
      new THREE.OctahedronGeometry(isStarHeist ? 0.72 : 0.44, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.9, metalness: 0.5, roughness: 0.15 })
    );
    payload.position.copy(a);
    this.scene.add(payload);

    pvFrom.poseMode = 'hit';
    pvTo.poseMode = 'celebrate';
    this.spawn3DShockwave(pvFrom.group.position, hexColor);
    this._spawnBurstAt(a, col.getHex(), 22);

    const mid = new THREE.Vector3().lerpVectors(a, b, 0.5);
    this.cinematicFocus = {
      pos: mid.clone(),
      startTime: performance.now(),
      endTime: performance.now() + dur + 180,
      startYaw: this.userYaw
    };

    const toBaseY = pvTo.group.position.y;
    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          payload.position.lerpVectors(a, b, ease);
          payload.position.y += Math.sin(t * Math.PI) * (isStarHeist ? 5.2 : 3.4);
          payload.rotation.y = t * Math.PI * 6;
          beamMat.opacity = 0.85 * (1 - t * 0.75);
          pvFrom.group.rotation.z = Math.sin(t * Math.PI * 6) * 0.35 * (1 - t);
          if (t > 0.65) {
            const p = (t - 0.65) / 0.35;
            pvTo.group.position.y = toBaseY + Math.sin(p * Math.PI) * 1.65;
          }
        },
        done: () => {
          this.scene.remove(beam, payload);
          beam.geometry.dispose();
          beamMat.dispose();
          payload.geometry.dispose();
          payload.material.dispose();
          pvFrom.group.rotation.z = 0;
          pvTo.group.position.y = toBaseY;
          pvFrom.poseMode = 'idle';
          pvTo.poseMode = 'idle';
          this._spawnBurstAt(b, 0xffe600, isStarHeist ? 38 : 22);
          this.spawn3DShockwave(pvTo.group.position, '#ffe600');
          resolve();
        }
      });
    });
  }

  // ==================== 👻 3D SPECTRAL PHANTOM SHRINE FLY-BY HEIST CUTSCENE ====================
  async playPhantomHeistCutscene(shrineTileId, victimPlayerIdx, thiefPlayerIdx, isStarHeist = false, blocked = false, pace = 1.0) {
    const pvVictim = this.playerVisuals[victimPlayerIdx];
    const pvThief = this.playerVisuals[thiefPlayerIdx];
    if (!pvVictim || !pvThief) return;

    const shrineTile = this.board?.tiles?.[shrineTileId];
    const startPos = shrineTile
      ? new THREE.Vector3(shrineTile.x, shrineTile.y + 2.2, shrineTile.z)
      : pvThief.group.position.clone().add(new THREE.Vector3(0, 2.2, 0));
    const victimPos = pvVictim.group.position.clone().add(new THREE.Vector3(0, 1.5, 0));
    const thiefPos = pvThief.group.position.clone().add(new THREE.Vector3(0, 1.6, 0));
    const dur = Math.max(460, Math.round((blocked ? 980 : isStarHeist ? 1480 : 1220) / pace));

    // Build glossy 3D Spectral Phantom messenger!
    const phantom = new THREE.Group();
    const disposables = [];
    const track = (mesh) => {
      if (mesh.geometry) disposables.push(mesh.geometry);
      if (mesh.material) disposables.push(mesh.material);
      return mesh;
    };

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: isStarHeist ? 0xd8b4fe : 0xc084fc,
      emissive: isStarHeist ? 0xa855f7 : 0x7e22ce,
      emissiveIntensity: 1.35,
      roughness: 0.15,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.92
    });
    const head = track(new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 14), bodyMat));
    head.position.y = 0.25;
    phantom.add(head);

    const tail = track(new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.15, 14), bodyMat));
    tail.rotation.x = Math.PI;
    tail.position.y = -0.45;
    phantom.add(tail);

    const eyeMat = new THREE.MeshBasicMaterial({ color: isStarHeist ? 0xffe600 : 0x00e5ff });
    [-0.2, 0.2].forEach((ex) => {
      const eye = track(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), eyeMat));
      eye.position.set(ex, 0.32, 0.48);
      phantom.add(eye);
    });

    const auraRingMat = new THREE.MeshBasicMaterial({
      color: isStarHeist ? 0xffe600 : 0xa855f7,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    const auraRing = track(new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.06, 8, 24), auraRingMat));
    auraRing.rotation.x = Math.PI / 2;
    phantom.add(auraRing);

    // Loot payload carried on the return leg (Star or Flux Gem)
    const lootMat = new THREE.MeshStandardMaterial({
      color: isStarHeist ? 0xffe600 : 0x00e5ff,
      emissive: isStarHeist ? 0xffaa00 : 0x00aaff,
      emissiveIntensity: 1.85,
      metalness: 0.5,
      roughness: 0.15
    });
    const loot = track(new THREE.Mesh(new THREE.OctahedronGeometry(isStarHeist ? 0.52 : 0.36, 0), lootMat));
    loot.position.set(0, 0.15, 0.85);
    loot.visible = false;
    phantom.add(loot);

    // Optional deflecting Aegis Shield Dome on victim
    let shieldDome = null;
    let shieldMat = null;
    if (blocked) {
      shieldMat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.0,
        wireframe: true
      });
      shieldDome = track(new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), shieldMat));
      shieldDome.position.copy(victimPos);
      this.scene.add(shieldDome);
    }

    phantom.position.copy(startPos);
    this.scene.add(phantom);
    this._spawnBurstAt(startPos, 0xa855f7, 22);
    this.spawn3DShockwave(startPos, '#a855f7');

    const midFocus = new THREE.Vector3().lerpVectors(startPos, victimPos, 0.55);
    this.cinematicFocus = {
      pos: midFocus.clone(),
      startTime: performance.now(),
      endTime: performance.now() + dur + 200,
      startYaw: this.userYaw
    };

    const thiefBaseY = pvThief.group.position.y;
    let impacted = false;

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const split = 0.48;
          auraRing.rotation.z = t * Math.PI * 10;
          if (t < split) {
            const p = t / split;
            const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            phantom.position.lerpVectors(startPos, victimPos, ease);
            phantom.position.y += Math.sin(p * Math.PI) * 4.6;
            phantom.lookAt(victimPos);
          } else {
            if (!impacted) {
              impacted = true;
              if (blocked) {
                this._spawnBurstAt(victimPos, 0x00e5ff, 30);
                this.spawn3DShockwave(pvVictim.group.position, '#00e5ff');
              } else {
                loot.visible = true;
                pvVictim.poseMode = 'hit';
                pvThief.poseMode = 'celebrate';
                this._spawnBurstAt(victimPos, isStarHeist ? 0xffe600 : 0xa855f7, 30);
                this.spawn3DShockwave(pvVictim.group.position, isStarHeist ? '#ffe600' : '#a855f7');
                if (this.cinematicFocus) {
                  this.cinematicFocus.pos.lerpVectors(victimPos, thiefPos, 0.55);
                }
              }
            }
            const p = (t - split) / (1 - split);
            const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            if (blocked) {
              // Recoil upward and vanish against the expanding cyan shield!
              phantom.position.lerpVectors(victimPos, startPos, ease * 0.45);
              phantom.position.y += p * 3.8;
              phantom.scale.setScalar(Math.max(0.05, 1 - p));
              bodyMat.opacity = 0.92 * (1 - p);
              auraRingMat.opacity = 0.72 * (1 - p);
              if (shieldDome && shieldMat) {
                shieldDome.scale.setScalar(1 + p * 0.8);
                shieldDome.rotation.y = p * Math.PI * 3;
                shieldMat.opacity = Math.sin(p * Math.PI) * 0.85;
              }
            } else {
              phantom.position.lerpVectors(victimPos, thiefPos, ease);
              phantom.position.y += Math.sin(p * Math.PI) * (isStarHeist ? 5.0 : 3.6);
              phantom.lookAt(thiefPos);
              loot.rotation.y = p * Math.PI * 8;
              pvVictim.group.rotation.z = Math.sin(p * Math.PI * 5) * 0.35 * (1 - p);
              if (p > 0.65) {
                const hop = (p - 0.65) / 0.35;
                pvThief.group.position.y = thiefBaseY + Math.sin(hop * Math.PI) * 1.75;
              }
            }
          }
        },
        done: () => {
          this.scene.remove(phantom);
          if (shieldDome) this.scene.remove(shieldDome);
          new Set(disposables).forEach((d) => d.dispose?.());
          pvVictim.group.rotation.z = 0;
          pvThief.group.position.y = thiefBaseY;
          pvVictim.poseMode = 'idle';
          pvThief.poseMode = 'idle';
          if (!blocked) {
            this._spawnBurstAt(thiefPos, isStarHeist ? 0xffe600 : 0xa855f7, isStarHeist ? 42 : 26);
            this.spawn3DShockwave(pvThief.group.position, isStarHeist ? '#ffe600' : '#a855f7');
          }
          resolve();
        }
      });
    });
  }

  // ==================== 3D BALLISTIC PLASMA MISSILE KNOCKBACK CUTSCENE ====================
  async playPlasmaMissileCutscene(fromPlayerIdx, toPlayerIdx, knockbackTileId, pace = 1.0) {
    const pvFrom = this.playerVisuals[fromPlayerIdx];
    const pvTo = this.playerVisuals[toPlayerIdx];
    const destTile = this.board.tiles[knockbackTileId];
    if (!pvFrom || !pvTo) return;
    const dur = Math.max(480, Math.round(1150 / pace));

    const startPos = pvFrom.group.position.clone().add(new THREE.Vector3(0, 1.4, 0));
    const impactPos = pvTo.group.position.clone().add(new THREE.Vector3(0, 1.1, 0));
    const endPos = destTile ? new THREE.Vector3(destTile.x, destTile.y + 0.22, destTile.z) : pvTo.group.position.clone();

    // Sculpted 3D Glowing Plasma Warhead Missile!
    const missile = new THREE.Group();
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.95, 12),
      new THREE.MeshPhysicalMaterial({ color: 0xff5e00, emissive: 0xff2200, emissiveIntensity: 1.5, clearcoat: 0.9 })
    );
    nose.rotation.x = Math.PI / 2;
    const tail = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe600 })
    );
    tail.position.z = -0.5;
    missile.add(nose, tail);
    missile.position.copy(startPos);
    this.scene.add(missile);

    this.cinematicFocus = {
      pos: impactPos.clone(),
      startTime: performance.now(),
      endTime: performance.now() + dur,
      startYaw: this.userYaw,
      dist: 12.0,
      height: 5.2,
      orbitRange: 0.9
    };

    let detonated = false;
    const victimStart = pvTo.group.position.clone();
    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          if (t < 0.58) {
            const p = t / 0.58;
            const prev = missile.position.clone();
            missile.position.lerpVectors(startPos, impactPos, p);
            missile.position.y += Math.sin(p * Math.PI) * 5.2;
            missile.lookAt(missile.position.clone().add(missile.position.clone().sub(prev)));
          } else {
            if (!detonated) {
              detonated = true;
              missile.visible = false;
              pvTo.poseMode = 'hit';
              this.triggerShake(0.65, 0.35);
              this._spawnBurstAt(impactPos, 0xff5e00, 38);
              this.spawn3DShockwave(victimStart, '#ff5e00');
            }
            const kp = (t - 0.58) / 0.42;
            pvTo.group.position.lerpVectors(victimStart, endPos, kp);
            pvTo.group.position.y += Math.sin(kp * Math.PI) * 2.2;
            pvTo.group.rotation.z = Math.sin(kp * Math.PI) * 1.4;
          }
        },
        done: () => {
          this.scene.remove(missile);
          pvTo.group.position.copy(endPos);
          pvTo.group.rotation.z = 0;
          pvTo.poseMode = 'idle';
          resolve();
        }
      });
    });
  }

  // ==================== 3D VAULT BANK JACKPOT CELEBRATION CUTSCENE ====================
  async playVaultJackpotCutscene(playerIdx, tileId, payout = 12, pace = 1.0) {
    const pv = this.playerVisuals[playerIdx];
    const tile = this.board?.tiles?.[tileId];
    if (!pv || !tile) return;

    const dur = Math.max(700, Math.round(1750 / pace));
    const origin = new THREE.Vector3(tile.x, tile.y + 0.25, tile.z);
    const prevPos = pv.group.position.clone();
    const prevRotY = pv.group.rotation.y;

    this.cinematicFocus = {
      pos: origin.clone().add(new THREE.Vector3(0, 1.35, 0)),
      startTime: performance.now(),
      endTime: performance.now() + dur + 180,
      startYaw: this.userYaw,
      dist: 10.6,
      height: 4.5,
      orbitRange: 1.05
    };

    // Pop 3D Host Pip right beside the Vault Bank in celebration mode!
    this.showHostPipAt(origin.clone().add(new THREE.Vector3(2.15, 2.25, -0.65)), 'win', origin);

    // Fountain of 18 spinning 3D golden coins erupting out of the safe!
    const coinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.07, 14);
    const coinMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
      metalness: 0.85,
      roughness: 0.15
    });
    const coins = [];
    for (let i = 0; i < 18; i++) {
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.copy(origin).add(new THREE.Vector3(0, 1.2, 0));
      const ang = (i / 18) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 1.8 + Math.random() * 2.4;
      const peak = 3.2 + Math.random() * 2.6;
      const delay = (i % 6) * 0.055;
      this.scene.add(mesh);
      coins.push({ mesh, ang, spd, peak, delay, spin: 7 + Math.random() * 6 });
    }

    pv.poseMode = 'celebrate';
    this.triggerShake(0.45, 0.34);
    this._spawnBurstAt(origin.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffe600, 44);
    this.spawn3DShockwave(origin, '#facc15');
    this.spawnFloatingText(tileId, `🏦 JACKPOT +${payout}⚡!`, '#facc15', playerIdx);

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          // Winner joyful jump + victory spin
          pv.group.position.set(prevPos.x, prevPos.y + Math.abs(Math.sin(t * Math.PI * 4)) * 1.15, prevPos.z);
          pv.group.rotation.y = prevRotY + t * Math.PI * 4;

          // Parabolic golden coin fountain
          coins.forEach((c) => {
            const ct = Math.max(0, Math.min(1, (t - c.delay) / Math.max(0.25, 1 - c.delay)));
            c.mesh.visible = t >= c.delay;
            c.mesh.position.set(
              origin.x + Math.cos(c.ang) * c.spd * ct,
              origin.y + 1.1 + Math.sin(ct * Math.PI) * c.peak - ct * ct * 0.85,
              origin.z + Math.sin(c.ang) * c.spd * ct
            );
            c.mesh.rotation.z = ct * c.spin;
            c.mesh.rotation.y = ct * c.spin * 0.7;
          });
        },
        done: () => {
          coins.forEach((c) => this.scene.remove(c.mesh));
          coinGeo.dispose();
          coinMat.dispose();
          pv.group.position.copy(prevPos);
          pv.group.rotation.y = prevRotY;
          pv.poseMode = 'idle';
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== 3D LUCKY SPACE ROULETTE WHEEL CUTSCENE ====================
  async playLuckySpinCutscene(playerIdx, tileId, prizeIndex = 0, labelText = '🍀 LUCKY PRIZE!', pace = 1.0, onTick = null) {
    const pv = this.playerVisuals[playerIdx];
    const tile = this.board?.tiles?.[tileId];
    if (!pv || !tile) return;

    const dur = Math.max(620, Math.round(1450 / pace));
    const origin = new THREE.Vector3(tile.x, tile.y + 0.25, tile.z);
    const prevPos = pv.group.position.clone();
    const prevRotY = pv.group.rotation.y;

    this.cinematicFocus = {
      pos: origin.clone().add(new THREE.Vector3(0, 1.7, 0)),
      startTime: performance.now(),
      endTime: performance.now() + dur + 160,
      startYaw: this.userYaw,
      dist: 10.2,
      height: 4.4,
      orbitRange: 0.72
    };

    // Summon 3D Host Pip beside the Lucky Space!
    this.showHostPipAt(origin.clone().add(new THREE.Vector3(-2.1, 2.2, -0.55)), 'hype', origin);

    // Sculpt 3D 4-Quadrant Lucky Clover Wheel floating above the hero!
    const wheelRoot = new THREE.Group();
    wheelRoot.position.set(origin.x, origin.y + 3.05, origin.z);
    const spinner = new THREE.Group();
    const wedgeColors = [0xfacc15, 0x22c55e, 0x00e5ff, 0xe879f9];
    const disposables = [];

    const rimGeo = new THREE.TorusGeometry(1.18, 0.1, 10, 32);
    const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.65, metalness: 0.85, roughness: 0.18 });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    disposables.push(rimGeo, rimMat);
    wheelRoot.add(rim);

    const hubGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16);
    const hubMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0x22c55e, emissiveIntensity: 0.7, metalness: 0.5, roughness: 0.2 });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.rotation.x = Math.PI / 2;
    disposables.push(hubGeo, hubMat);
    wheelRoot.add(hub);

    // Top golden pointer arrow
    const ptrGeo = new THREE.ConeGeometry(0.22, 0.48, 8);
    const ptrMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
    const ptr = new THREE.Mesh(ptrGeo, ptrMat);
    ptr.position.set(0, 1.48, 0.08);
    ptr.rotation.z = Math.PI;
    disposables.push(ptrGeo, ptrMat);
    wheelRoot.add(ptr);

    for (let q = 0; q < 4; q++) {
      const segGeo = new THREE.CircleGeometry(1.12, 16, q * (Math.PI / 2), Math.PI / 2);
      const segMat = new THREE.MeshBasicMaterial({ color: wedgeColors[q], side: THREE.DoubleSide });
      const seg = new THREE.Mesh(segGeo, segMat);
      disposables.push(segGeo, segMat);
      spinner.add(seg);
    }
    wheelRoot.add(spinner);
    this.scene.add(wheelRoot);

    const targetAngle = Math.PI * 10 + (prizeIndex % 4) * (Math.PI / 2) + Math.PI / 4;
    let lastQuarter = -1;
    let burstDone = false;

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          // Face camera cleanly
          wheelRoot.lookAt(this.camera.position.x, wheelRoot.position.y, this.camera.position.z);

          if (t < 0.74) {
            const p = t / 0.74;
            const eased = 1 - Math.pow(1 - p, 3);
            const ang = targetAngle * eased;
            spinner.rotation.z = -ang;
            const quarter = Math.floor(ang / (Math.PI / 2));
            if (quarter !== lastQuarter) {
              lastQuarter = quarter;
              onTick?.();
            }
            wheelRoot.scale.setScalar(0.35 + Math.min(1, p * 3.5) * 0.65);
          } else {
            spinner.rotation.z = -targetAngle;
            if (!burstDone) {
              burstDone = true;
              pv.poseMode = 'celebrate';
              this._spawnBurstAt(origin.clone().add(new THREE.Vector3(0, 1.6, 0)), 0x22c55e, 34);
              this._spawnBurstAt(origin.clone().add(new THREE.Vector3(0, 2.8, 0)), 0xfacc15, 22);
              this.spawn3DShockwave(origin, '#22c55e');
              this.spawnFloatingText(tileId, `🍀 ${labelText}`, '#22c55e', playerIdx);
            }
            const cp = (t - 0.74) / 0.26;
            wheelRoot.scale.setScalar(1 + Math.sin(cp * Math.PI) * 0.22);
            pv.group.position.set(prevPos.x, prevPos.y + Math.sin(cp * Math.PI) * 1.15, prevPos.z);
            pv.group.rotation.y = prevRotY + cp * Math.PI * 2;
          }
        },
        done: () => {
          this.scene.remove(wheelRoot);
          disposables.forEach((d) => d.dispose?.());
          pv.group.position.copy(prevPos);
          pv.group.rotation.y = prevRotY;
          pv.poseMode = 'idle';
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== LIVE 3D LUCKY TILE CONVERSION (HOMESTRETCH FEVER) ====================
  addLuckyTiles3D(tileIds = []) {
    if (!Array.isArray(tileIds) || !this.tileMeshes) return;
    tileIds.forEach((tid) => {
      const tm = this.tileMeshes[tid];
      if (!tm || tm._hasLuckyClover) return;
      tm._hasLuckyClover = true;
      if (tm.rimMat) {
        tm.rimMat.color.setHex(0x22c55e);
        tm.rimMat.emissive.setHex(0x16a34a);
      }
      const clover = new THREE.Group();
      const leafMat = new THREE.MeshPhysicalMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.72,
        roughness: 0.18,
        clearcoat: 0.95
      });
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), leafMat);
        leaf.scale.set(1.1, 0.45, 1.1);
        leaf.position.set(Math.cos(a) * 0.26, 0.08, Math.sin(a) * 0.26);
        clover.add(leaf);
      }
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.045, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0xffe600 })
      );
      halo.rotation.x = Math.PI / 2;
      clover.add(halo);
      clover.position.y = 1.48;
      tm.group.add(clover);
      this.portalRings.push(clover);
      this.spawnBurst(tid, 0x22c55e, 26);
      this.spawnShockwave(tid, '#22c55e');
      this.spawnFloatingText(tid, '🍀 LUCKY FEVER!', '#22c55e');
    });
  }

  // ==================== 3D FINAL STRETCH COMEBACK TWIST WHEEL CUTSCENE ====================
  async playHomestretchWheelCutscene(underdogIdx = 0, twistIndex = 0, twistLabel = '🔥 OVERDRIVE TWIST!', twistColor = '#ff2a54', pace = 1.0, onTick = null) {
    const pv = this.playerVisuals[underdogIdx] || this.playerVisuals[0];
    if (!pv) return;

    const dur = Math.max(760, Math.round(1950 / pace));
    const origin = pv.group.position.clone();
    const prevRotY = pv.group.rotation.y;

    this.cinematicFocus = {
      pos: origin.clone().add(new THREE.Vector3(0, 1.85, 0)),
      startTime: performance.now(),
      endTime: performance.now() + dur + 200,
      startYaw: this.userYaw,
      dist: 11.4,
      height: 4.8,
      orbitRange: 0.95
    };

    // Host Pip arrives beside the 4th-place Underdog in dramatic showtime mode!
    this.showHostPipAt(origin.clone().add(new THREE.Vector3(2.25, 2.35, -0.6)), 'drama', origin);

    // Sculpt 5-Wedge Giant Neon-Gold Homestretch Twist Wheel!
    const wheelRoot = new THREE.Group();
    wheelRoot.position.set(origin.x, origin.y + 3.45, origin.z);
    const spinner = new THREE.Group();
    const wedgeColors = [0xffe600, 0xfacc15, 0x00e5ff, 0x22c55e, 0xff2a54];
    const disposables = [];

    const rimGeo = new THREE.TorusGeometry(1.48, 0.13, 12, 36);
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0xff2a54,
      emissive: 0xff2a54,
      emissiveIntensity: 0.75,
      metalness: 0.75,
      roughness: 0.2
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    disposables.push(rimGeo, rimMat);
    wheelRoot.add(rim);

    const hubGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.18, 18);
    const hubMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xffe600,
      emissiveIntensity: 0.85,
      metalness: 0.6,
      roughness: 0.18
    });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.rotation.x = Math.PI / 2;
    disposables.push(hubGeo, hubMat);
    wheelRoot.add(hub);

    const ptrGeo = new THREE.ConeGeometry(0.28, 0.56, 8);
    const ptrMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
    const ptr = new THREE.Mesh(ptrGeo, ptrMat);
    ptr.position.set(0, 1.82, 0.1);
    ptr.rotation.z = Math.PI;
    disposables.push(ptrGeo, ptrMat);
    wheelRoot.add(ptr);

    const slice = (Math.PI * 2) / 5;
    for (let q = 0; q < 5; q++) {
      const segGeo = new THREE.CircleGeometry(1.38, 14, q * slice, slice);
      const segMat = new THREE.MeshBasicMaterial({ color: wedgeColors[q], side: THREE.DoubleSide });
      const seg = new THREE.Mesh(segGeo, segMat);
      disposables.push(segGeo, segMat);
      spinner.add(seg);
    }
    wheelRoot.add(spinner);
    this.scene.add(wheelRoot);

    const targetAngle = Math.PI * 12 + (twistIndex % 5) * slice + slice * 0.5;
    let lastSlice = -1;
    let locked = false;

    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          wheelRoot.lookAt(this.camera.position.x, wheelRoot.position.y, this.camera.position.z);
          if (t < 0.72) {
            const p = t / 0.72;
            const eased = 1 - Math.pow(1 - p, 3.2);
            const ang = targetAngle * eased;
            spinner.rotation.z = -ang;
            const curSlice = Math.floor(ang / slice);
            if (curSlice !== lastSlice) {
              lastSlice = curSlice;
              onTick?.();
            }
            wheelRoot.scale.setScalar(0.3 + Math.min(1, p * 3.8) * 0.7);
          } else {
            spinner.rotation.z = -targetAngle;
            if (!locked) {
              locked = true;
              pv.poseMode = 'celebrate';
              this.triggerShake(0.5, 0.35);
              this._spawnBurstAt(origin.clone().add(new THREE.Vector3(0, 1.8, 0)), new THREE.Color(twistColor).getHex(), 46);
              this.spawn3DShockwave(origin, twistColor);
              this.spawnFloatingText(pv.tileId ?? 0, twistLabel, twistColor, underdogIdx);
            }
            const cp = (t - 0.72) / 0.28;
            wheelRoot.scale.setScalar(1 + Math.sin(cp * Math.PI) * 0.24);
            pv.group.position.set(origin.x, origin.y + Math.abs(Math.sin(cp * Math.PI * 2)) * 1.15, origin.z);
            pv.group.rotation.y = prevRotY + cp * Math.PI * 2;
          }
        },
        done: () => {
          this.scene.remove(wheelRoot);
          disposables.forEach((d) => d.dispose?.());
          pv.group.position.copy(origin);
          pv.group.rotation.y = prevRotY;
          pv.poseMode = 'idle';
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  // ==================== 3D OPENING TURN-ORDER ROLL-OFF CEREMONY (MARIO PARTY START!) ====================
  async playTurnOrderRollOffCutscene(rolls = [9, 7, 4, 2], orderIds = [0, 1, 2, 3], pace = 1.0, onTick = null, onLock = null) {
    const hub = this.board?.tiles?.[0];
    if (!hub || !this.playerVisuals?.length) return;

    const dur = Math.max(850, Math.round(2200 / pace));
    const hubPos = new THREE.Vector3(hub.x, hub.y + 0.25, hub.z);

    this.cinematicFocus = {
      pos: hubPos.clone().add(new THREE.Vector3(0, 1.8, 0)),
      startTime: performance.now(),
      endTime: performance.now() + dur + 180,
      startYaw: this.userYaw,
      dist: 11.2,
      height: 4.8,
      orbitRange: 0.78
    };

    this.showHostPipAt(hubPos.clone().add(new THREE.Vector3(0, 3.3, -2.1)), 'hype', hubPos);

    const diceGeo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
    const diceMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      metalness: 0.55,
      roughness: 0.18,
      clearcoat: 1.0
    });
    const dieEntries = [];
    this.playerVisuals.forEach((pv, pid) => {
      if (!pv) return;
      const mesh = new THREE.Mesh(diceGeo, diceMat);
      mesh.position.set(pv.group.position.x, pv.group.position.y + 2.6, pv.group.position.z);
      this.scene.add(mesh);
      const rank = Math.max(1, orderIds.indexOf(pid) + 1);
      dieEntries.push({
        pid,
        pv,
        mesh,
        baseY: pv.group.position.y,
        rollVal: rolls[pid] ?? (10 - pid),
        rank,
        locked: false,
        lockAt: 0.28 + (4 - rank) * 0.14 // Reveals 4th -> 3rd -> 2nd -> 1st!
      });
    });

    let lastTickStep = -1;
    await new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: dur,
        update: (t) => {
          const tickStep = Math.floor(t * 14);
          if (tickStep !== lastTickStep && t < 0.72) {
            lastTickStep = tickStep;
            onTick?.();
          }

          dieEntries.forEach((d) => {
            if (!d.locked && t >= d.lockAt) {
              d.locked = true;
              onLock?.(d.pid, d.rollVal, d.rank);
              const badge = d.rank === 1 ? `👑 1ST! (${d.rollVal})` : `#${d.rank} (${d.rollVal})`;
              const col = d.rank === 1 ? '#ffe600' : d.rank === 2 ? '#00e5ff' : '#e2e8f0';
              this.spawnFloatingText(0, badge, col, d.pid);
              this._spawnBurstAt(d.mesh.position.clone(), d.rank === 1 ? 0xffe600 : 0x00e5ff, d.rank === 1 ? 30 : 14);
              if (d.rank === 1) {
                d.pv.poseMode = 'celebrate';
                this.spawn3DShockwave(d.pv.group.position, '#ffe600');
              }
            }

            if (!d.locked) {
              d.mesh.rotation.x = t * 18 + d.pid;
              d.mesh.rotation.y = t * 22 + d.pid * 1.4;
              d.mesh.position.y = d.baseY + 2.55 + Math.sin(t * 16 + d.pid) * 0.22;
            } else {
              d.mesh.rotation.x *= 0.82;
              d.mesh.rotation.y += 0.03;
              const lp = Math.min(1, (t - d.lockAt) / 0.18);
              const pop = 1 + Math.sin(lp * Math.PI) * 0.32;
              d.mesh.scale.setScalar(d.rank === 1 ? pop * 1.15 : pop);
              if (d.rank === 1) {
                d.pv.group.position.y = d.baseY + Math.abs(Math.sin((t - d.lockAt) * Math.PI * 6)) * 0.85;
              }
            }
          });
        },
        done: () => {
          dieEntries.forEach((d) => {
            this.scene.remove(d.mesh);
            d.pv.group.position.y = d.baseY;
            d.pv.poseMode = 'idle';
          });
          diceGeo.dispose();
          diceMat.dispose();
          this.hideHostPip();
          resolve();
        }
      });
    });
  }

  teleportPlayer(playerIdx, toTileId) {
    const pv = this.playerVisuals[playerIdx];
    const dest = this.board.tiles[toTileId];
    if (!pv || !dest) return Promise.resolve();

    const startPos = pv.group.position.clone();
    const endPos = new THREE.Vector3(dest.x, dest.y + 0.22, dest.z);
    this._spawnBurstAt(startPos, 0xff00c8, 28);
    this.spawn3DShockwave(startPos, '#ff00c8');

    let warped = false;
    return new Promise((resolve) => {
      this.activeAnimations.push({
        startTime: performance.now(),
        duration: 680,
        update: (t) => {
          if (t < 0.48) {
            // Spiral lift-off into magenta warp vortex!
            const p = t / 0.48;
            pv.group.position.set(startPos.x, startPos.y + p * 3.4, startPos.z);
            pv.group.rotation.y += 0.55;
            pv.group.scale.setScalar(Math.max(0.08, 1 - p * 0.92));
          } else {
            if (!warped) {
              warped = true;
              pv.group.position.set(endPos.x, endPos.y + 3.4, endPos.z);
              pv.baseY = endPos.y;
              this._spawnBurstAt(endPos, 0x00e5ff, 32);
              this.spawn3DShockwave(endPos, '#00e5ff');
            }
            const p = (t - 0.48) / 0.52;
            const ease = 1 - Math.pow(1 - p, 2);
            pv.group.position.set(endPos.x, endPos.y + (1 - ease) * 3.4, endPos.z);
            pv.group.rotation.y += 0.35 * (1 - p);
            pv.group.scale.setScalar(0.1 + 0.9 * ease);
          }
        },
        done: () => {
          pv.group.position.copy(endPos);
          pv.group.scale.setScalar(1);
          pv.baseY = endPos.y;
          resolve();
        }
      });
    });
  }

  spawnBurst(tileId, hexColor, count = 20) {
    const tile = this.board.tiles[tileId];
    if (!tile) return;
    this._spawnBurstAt(new THREE.Vector3(tile.x, tile.y + 0.55, tile.z), hexColor, count);
  }

  _spawnBurstAt(origin, hexColor, count = 20) {
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.4 + Math.random() * 5.2;
      const vy = 2.6 + Math.random() * 5.2;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vx: Math.cos(angle) * speed,
        vy,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.4
      });
    }
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    if (mode === 'overview') {
      this.userYaw = 0;
      this.userPitch = 0.78;
      this.userZoom = 1;
    } else if (mode === 'follow') {
      this.userYaw = 0;
      this.userPitch = 0.52;
      this.userZoom = 1;
    }
  }

  _initPointerControls() {
    const el = this.renderer.domElement;
    const activePointers = new Map();
    let prevPinchDist = null;

    el.addEventListener('pointerdown', (e) => {
      if (this.cameraMode === 'menu' || this.minigameActive) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        this.isDragging = true;
        this.lastPointer = { x: e.clientX, y: e.clientY };
      } else if (activePointers.size === 2) {
        this.isDragging = false;
        const pts = [...activePointers.values()];
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      // Two-finger pinch-to-zoom for Android & iOS touchscreens
      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDist != null && dist > 10) {
          const delta = (prevPinchDist - dist) * 0.004;
          this.userZoom = Math.max(0.62, Math.min(1.7, this.userZoom + delta));
        }
        prevPinchDist = dist;
        return;
      }
      if (!this.isDragging) {
        // Raycast 3D tile pads for Tactical Tile Inspector HUD
        if (!this.minigameActive && this.cameraMode !== 'menu' && this.onTileInspect && this.tilePickTargets.length > 0) {
          this.ndcPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
          this.ndcPointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
          this.raycaster.setFromCamera(this.ndcPointer, this.camera);
          const hits = this.raycaster.intersectObjects(this.tilePickTargets, false);
          const hitId = hits.length > 0 ? hits[0].object.userData.tileId : null;
          if (hitId !== this._lastInspectedTileId) {
            this._lastInspectedTileId = hitId;
            this.onTileInspect(hitId);
          }
        }
        return;
      }
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.userYaw -= dx * 0.0065;
      this.userPitch = Math.max(0.22, Math.min(1.28, this.userPitch + dy * 0.0055));
    });

    const endPtr = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) prevPinchDist = null;
      if (activePointers.size === 0) this.isDragging = false;
    };
    window.addEventListener('pointerup', endPtr);
    window.addEventListener('pointercancel', endPtr);

    el.addEventListener(
      'wheel',
      (e) => {
        if (this.cameraMode === 'menu') return;
        this.userZoom = Math.max(0.62, Math.min(1.7, this.userZoom + e.deltaY * 0.0008));
      },
      { passive: true }
    );
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.composer) this.composer.setSize(window.innerWidth, window.innerHeight);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;
    const now = performance.now();

    // Xbox / Gamepad Right-Stick camera orbit & LT/RT zoom during gameplay
    if (this.cameraMode !== 'menu' && gamepad.connected) {
      const gs = gamepad.state;
      if (Math.abs(gs.rx) > 0) this.userYaw -= gs.rx * dt * 2.1;
      if (Math.abs(gs.ry) > 0) {
        this.userPitch = Math.max(0.22, Math.min(1.28, this.userPitch + gs.ry * dt * 1.4));
      }
      if (gs.lt > 0.1) this.userZoom = Math.min(1.7, this.userZoom + gs.lt * dt * 0.85);
      if (gs.rt > 0.1) this.userZoom = Math.max(0.62, this.userZoom - gs.rt * dt * 0.85);
    }

    this.overdriveLevel = THREE.MathUtils.lerp(this.overdriveLevel, this.overdriveTarget, dt * 2.5);
    this.floorUniforms.uTime.value = elapsed;
    this.floorUniforms.uOverdrive.value = this.overdriveLevel;
    if (this.skyUniforms?.uTime) this.skyUniforms.uTime.value = elapsed;
    this.portalUniforms.forEach((u) => (u.uTime.value = elapsed));
    this.glbMixers.forEach((m) => m.update(dt));

    this.nexusRings.forEach((r, i) => {
      r.rotation.z = elapsed * (i % 2 === 0 ? 0.9 : -1.25);
      if (this.board.biome === 'frost') r.rotation.y = elapsed * (0.65 + i * 0.2);
    });
    if (this.orbitalRing) this.orbitalRing.rotation.z = elapsed * 0.08;
    if (this._duelRingGroup) {
      this._duelRingGroup.rotation.y = elapsed * 1.45;
      const tether = this._duelRingGroup.getObjectByName('duelTether');
      if (tether) {
        const pulse = 0.75 + Math.sin(elapsed * 22) * 0.45;
        tether.scale.set(pulse, 1, pulse);
      }
      const disc = this._duelRingGroup.getObjectByName('duelInnerDisc');
      if (disc && disc.material) {
        disc.material.opacity = 0.2 + Math.sin(elapsed * 8) * 0.1;
      }
    }

    for (let i = this.activeAnimations.length - 1; i >= 0; i--) {
      const anim = this.activeAnimations[i];
      const t = Math.min(1, (now - anim.startTime) / anim.duration);
      anim.update(t);
      if (t >= 1) {
        this.activeAnimations.splice(i, 1);
        anim.done();
      }
    }

    this.playerVisuals.forEach((pv, idx) => {
      pv.halo.rotation.z = elapsed * (idx % 2 === 0 ? 1.8 : -1.8);
      if (pv.auraGroup) pv.auraGroup.rotation.y = elapsed * 1.4;
      pv.wingGroup.rotation.y = Math.sin(elapsed * 2.2 + idx) * 0.14;
      pv.chassis.position.y = 0.88 + Math.sin(elapsed * 3.2 + idx * 1.3) * 0.09;

      // Expressive Mood-Reactive Blinking Eyes (Idle Blink, Sprint Focus, Hit Shock, Victory Joy!)
      if (pv.eyeGroup) {
        const spdNow = pv.runSpeed || 0;
        if (pv.poseMode === 'hit') {
          pv.eyeGroup.scale.set(1.22, 1.32, 1.0);
        } else if (pv.poseMode === 'celebrate') {
          const happySquint = 0.64 + Math.abs(Math.sin(elapsed * 9 + idx)) * 0.24;
          pv.eyeGroup.scale.set(1.14, happySquint, 1.0);
        } else if (spdNow > 8.5) {
          pv.eyeGroup.scale.set(1.12, 0.72, 1.0);
        } else {
          const blinkCycle = (elapsed + idx * 1.15) % 3.6;
          const blinking = blinkCycle > 3.46;
          pv.eyeGroup.scale.set(1.0, blinking ? 0.12 : 1.0, 1.0);
        }
      }

      // Animated Jetpack Flame Flicker!
      if (pv.jetFlame) {
        pv.jetFlame.scale.y = 0.78 + Math.sin(elapsed * 24 + idx * 2) * 0.28;
        pv.jetFlame.scale.x = 0.88 + Math.cos(elapsed * 18 + idx) * 0.14;
      }

      // Full Articulated Mario/LEGO Running Stride, Jump Kick & Physical Attack Animations!
      if (pv.leftArm && pv.rightArm) {
        const spd = pv.runSpeed || 0;
        if (spd > 0.45 && !pv.airborne) {
          pv.runPhase = (pv.runPhase || 0) + dt * Math.min(20, 8 + spd * 1.15);
        }

        // Advance any active physical attack animation (punch / mallet swing / shove / whirlwind spin)
        let act = pv.actionAnim;
        if (act) {
          act.t += dt;
          if (act.t >= act.dur) {
            pv.actionAnim = null;
            act = null;
          }
        }

        if (act) {
          const p = Math.min(1, act.t / act.dur);
          if (act.type === 'swing') {
            // Two-stage cartoon mallet wind-up -> VIOLENT DOWNWARD SLAM!
            const ang = p < 0.32 ? -2.7 * (p / 0.32) : -2.7 + ((p - 0.32) / 0.68) * 3.55;
            pv.rightArm.rotation.set(ang, 0, 0.15);
            pv.leftArm.rotation.set(-0.6, 0, -0.45);
          } else if (act.type === 'punch') {
            // Alternating Power Jab with torso twist!
            const thrust = Math.sin(p * Math.PI);
            const isRight = (act.side ?? 1) > 0;
            pv.rightArm.rotation.set(isRight ? -1.75 * thrust : -0.35, 0, isRight ? -0.15 : 0.35);
            pv.leftArm.rotation.set(!isRight ? -1.75 * thrust : -0.35, 0, !isRight ? 0.15 : -0.35);
          } else if (act.type === 'shove') {
            const thrust = Math.sin(p * Math.PI);
            pv.leftArm.rotation.set(-1.55 * thrust, 0, -0.25);
            pv.rightArm.rotation.set(-1.55 * thrust, 0, 0.25);
          } else if (act.type === 'spin') {
            pv.leftArm.rotation.set(-0.2, 0, -1.45);
            pv.rightArm.rotation.set(-0.2, 0, 1.45);
          }
        } else if (pv.poseMode === 'celebrate') {
          pv.leftArm.rotation.set(0, 0, -2.55 + Math.sin(elapsed * 14) * 0.28);
          pv.rightArm.rotation.set(0, 0, 2.55 - Math.sin(elapsed * 14) * 0.28);
        } else if (pv.poseMode === 'hit') {
          pv.leftArm.rotation.set(-0.5, 0, -1.65 + Math.sin(elapsed * 26) * 0.55);
          pv.rightArm.rotation.set(-0.5, 0, 1.65 + Math.cos(elapsed * 26) * 0.55);
        } else if (pv.airborne) {
          pv.leftArm.rotation.set(-0.7, 0, -1.15);
          pv.rightArm.rotation.set(-0.7, 0, 1.15);
        } else if (spd > 0.6) {
          const stride = Math.sin(pv.runPhase) * 1.05;
          pv.leftArm.rotation.set(stride, 0, -0.18);
          pv.rightArm.rotation.set(-stride, 0, 0.18);
        } else {
          const swing = Math.sin(elapsed * 3.6 + idx * 1.4) * 0.24;
          pv.leftArm.rotation.set(swing, 0, Math.sin(elapsed * 2.2 + idx) * 0.08);
          pv.rightArm.rotation.set(-swing, 0, -Math.sin(elapsed * 2.2 + idx) * 0.08);
        }

        // Articulated Running Legs + Airborne Jump Kick!
        if (pv.leftLeg && pv.rightLeg) {
          if (pv.airborne) {
            pv.leftLeg.rotation.x = -0.65 + Math.sin(elapsed * 18) * 0.25;
            pv.rightLeg.rotation.x = 0.65 - Math.sin(elapsed * 18) * 0.25;
          } else if (spd > 0.6) {
            const stride = Math.sin(pv.runPhase) * 1.12;
            pv.leftLeg.rotation.x = -stride;
            pv.rightLeg.rotation.x = stride;
          } else if (pv.poseMode === 'celebrate') {
            pv.leftLeg.rotation.x = Math.sin(elapsed * 14) * 0.35;
            pv.rightLeg.rotation.x = -Math.sin(elapsed * 14) * 0.35;
          } else {
            pv.leftLeg.rotation.x = THREE.MathUtils.lerp(pv.leftLeg.rotation.x, 0, Math.min(1, dt * 12));
            pv.rightLeg.rotation.x = THREE.MathUtils.lerp(pv.rightLeg.rotation.x, 0, Math.min(1, dt * 12));
          }
        }
      }

      if (pv.turnBeacon.visible) {
        pv.arrow.position.y = 2.25 + Math.sin(elapsed * 6.5) * 0.2;
        pv.arrow.rotation.y = elapsed * 2.8;
      }
      if (pv.shield.visible) {
        pv.shield.rotation.y = -elapsed * 1.4;
        pv.shield.rotation.x = elapsed * 0.8;
      }
      if (pv.leaderCrown && pv.leaderCrown.visible) {
        pv.leaderCrown.rotation.y = elapsed * 2.2;
        pv.leaderCrown.position.y = 2.0 + Math.sin(elapsed * 4.5 + idx) * 0.1;
      }
    });

    this.mineMeshes.forEach((g) => {
      g.rotation.y = elapsed * 2.8;
      g.position.y += Math.sin(elapsed * 6) * 0.003;
    });

    this.fluxCacheMeshes.forEach((g, id) => {
      g.rotation.y = elapsed * 2.4 + id;
      g.position.y = (this.board.tiles[id]?.y || 0) + 1.05 + Math.sin(elapsed * 4 + id) * 0.18;
    });

    if (this.bossGroup && this.bossGroup.visible) {
      if (this.bossGroup.position.y < 12.5) {
        this.bossGroup.position.y = 10.6 + Math.sin(elapsed * 2.6) * 0.55;
      }
      this.bossGroup.rotation.y = elapsed * 0.75;
      this.bossRingA.rotation.x = elapsed * 2.1;
      this.bossRingB.rotation.z = -elapsed * 1.8;
    }

    // Animate 3D Floating Show Host ("Host Pip") during live 3D Cutscenes!
    if (this.hostPipGroup && this.hostPipGroup.visible) {
      const bobY = Math.sin(elapsed * 4.8) * 0.24;
      const tgt = this.hostPipTargetPos;
      this.hostPipGroup.position.x = THREE.MathUtils.lerp(this.hostPipGroup.position.x, tgt.x, Math.min(1, dt * 6.5));
      this.hostPipGroup.position.y = THREE.MathUtils.lerp(this.hostPipGroup.position.y, tgt.y + bobY, Math.min(1, dt * 6.5));
      this.hostPipGroup.position.z = THREE.MathUtils.lerp(this.hostPipGroup.position.z, tgt.z, Math.min(1, dt * 6.5));
      const sc = THREE.MathUtils.lerp(this.hostPipGroup.scale.x, 1.35, Math.min(1, dt * 9.0));
      this.hostPipGroup.scale.setScalar(sc);

      // Face camera warmly so Pip is always presenting directly to the TV audience!
      const dx = this.camera.position.x - this.hostPipGroup.position.x;
      const dz = this.camera.position.z - this.hostPipGroup.position.z;
      this.hostPipGroup.rotation.y = Math.atan2(dx, dz);
      this.hostPipGroup.rotation.z = Math.sin(elapsed * 3.6) * 0.08;

      if (this.hostPipHalo) this.hostPipHalo.rotation.z = elapsed * 2.8;
      if (this.hostPipThruster) {
        const pulse = 0.92 + Math.sin(elapsed * 16) * 0.12;
        this.hostPipThruster.scale.setScalar(pulse);
      }
      if (this.hostPipMicArm) {
        this.hostPipMicArm.rotation.z = Math.sin(elapsed * (this.hostPipMood === 'win' ? 12 : 8.5)) * 0.38;
        this.hostPipMicArm.rotation.x = -0.25 + Math.cos(elapsed * 7.5) * 0.2;
      }
      if (this.hostPipLeftArm) {
        this.hostPipLeftArm.rotation.z = -Math.sin(elapsed * 7.2) * 0.34;
      }
      if (this.hostPipMouth) {
        const talkH = this.hostPipTalking ? 0.65 + Math.abs(Math.sin(elapsed * 18)) * 1.7 : 0.7;
        this.hostPipMouth.scale.set(this.hostPipMood === 'drama' ? 0.62 : 1.05, talkH, 1);
      }
      if (this.hostPipEyeL && this.hostPipEyeR) {
        const blink = (elapsed % 3.4) > 3.28 ? 0.15 : (this.hostPipMood === 'drama' ? 1.32 : 1.0);
        this.hostPipEyeL.scale.y = blink;
        this.hostPipEyeR.scale.y = blink;
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1 + p * 8.5);
      sw.mat.opacity = 1 - p;
    }

    if (this.floorMesh && typeof this.targetFloorY === 'number') {
      this.floorMesh.position.y += (this.targetFloorY - this.floorMesh.position.y) * Math.min(1, dt * 2.2);
    }

    if (this.starGroup.visible) {
      this.starCore.rotation.y = elapsed * 2.4;
      this.starCore.position.y = 2.55 + Math.sin(elapsed * 3.5) * 0.28;
      this.starRingA.rotation.x = elapsed * 2.0;
      this.starRingA.rotation.y = elapsed * 1.2;
      this.starRingA.position.y = this.starCore.position.y;
      this.starRingB.rotation.y = -elapsed * 2.2;
      this.starRingB.rotation.z = elapsed * 1.5;
      this.starRingB.position.y = this.starCore.position.y;
    }
    if (this.starGroup2?.visible) {
      this.starGroup2.rotation.y = -elapsed * 1.9;
      if (this.starGroup2.children[0]) {
        this.starGroup2.children[0].position.y = 2.55 + Math.cos(elapsed * 3.5) * 0.28;
      }
    }

    this.portalRings.forEach((ring, i) => {
      ring.rotation.y = elapsed * (i % 2 === 0 ? 1.6 : -1.6);
    });

    // Living Biome Ambient Motion (Swaying Palms, Spinning Lollipops, Floating Wisps & Magma Crystals!)
    if (this.ambientProps && this.ambientProps.length > 0 && !this.minigameActive) {
      for (let i = 0; i < this.ambientProps.length; i++) {
        const ap = this.ambientProps[i];
        if (ap.kind === 'sway') {
          ap.mesh.rotation.z = Math.sin(elapsed * ap.speed + ap.phase) * ap.amp;
        } else if (ap.kind === 'float') {
          ap.mesh.position.y = ap.baseY + Math.sin(elapsed * ap.speed + ap.phase) * ap.amp;
        } else if (ap.kind === 'spin') {
          ap.mesh.rotation.y = elapsed * ap.speed + ap.phase;
        } else if (ap.kind === 'spinZ') {
          ap.mesh.rotation.z = elapsed * ap.speed + ap.phase;
        } else if (ap.kind === 'spinFloat') {
          ap.mesh.rotation.y = elapsed * ap.speed + ap.phase;
          ap.mesh.position.y = ap.baseY + Math.sin(elapsed * ap.speed + ap.phase) * ap.amp;
        } else if (ap.kind === 'orbitFlap' || ap.kind === 'orbitCruise') {
          const ang = elapsed * ap.speed + ap.phase;
          ap.mesh.position.set(
            Math.cos(ang) * ap.radius,
            ap.baseY + Math.sin(elapsed * 1.9 + ap.phase) * ap.amp,
            Math.sin(ang) * ap.radius
          );
          ap.mesh.rotation.y = -ang + (ap.speed > 0 ? 0 : Math.PI);
          if (ap.wingL && ap.wingR) {
            const flap = Math.sin(elapsed * 7.5 + ap.phase * 3) * 0.55;
            ap.wingL.rotation.z = flap;
            ap.wingR.rotation.z = -flap;
          }
        }
      }
    }

    // Bob & gently spin the Mario-Party Ready-to-Punch 3D Dice Block(s) above the active player!
    if (this.readyDiceGroup && this.readyDiceGroup.visible && !this.minigameActive && this.readyDicePlayerIdx != null) {
      const rpv = this.playerVisuals[this.readyDicePlayerIdx];
      if (rpv) {
        this.readyDiceGroup.position.set(
          rpv.group.position.x,
          rpv.group.position.y + 3.08 + Math.sin(elapsed * 4.2) * 0.28,
          rpv.group.position.z
        );
        if (this.readyDiceA) {
          this.readyDiceA.rotation.y = elapsed * 1.6;
          this.readyDiceA.rotation.x = Math.sin(elapsed * 2.1) * 0.28;
        }
        if (this.readyDiceB && this.readyDiceB.visible) {
          this.readyDiceB.rotation.y = -elapsed * 1.75;
          this.readyDiceB.rotation.x = Math.cos(elapsed * 2.1) * 0.28;
        }
      }
    }

    // Float Remaining-Steps Medallion directly over the moving hero!
    if (this.stepBadgeSprite && !this.minigameActive && this.stepBadgePlayerIdx != null) {
      const spv = this.playerVisuals[this.stepBadgePlayerIdx];
      if (spv) {
        this.stepBadgeSprite.position.set(
          spv.group.position.x,
          spv.group.position.y + 3.25 + Math.sin(elapsed * 7) * 0.14,
          spv.group.position.z
        );
      }
    }

    this.highlightedTileIds.forEach((id) => {
      const tm = this.tileMeshes[id];
      if (!tm) return;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 7.5);
      tm.hlMat.opacity = 0.5 + pulse * 0.5;
      tm.hlRing.position.y = 0.42 + pulse * 0.6;
      tm.hlRing.scale.setScalar(0.95 + pulse * 0.24);
      tm.rimMat.emissiveIntensity = 1.7 + pulse * 1.6;
    });

    if (this.branchArrows && this.branchArrows.length > 0) {
      this.branchArrows.forEach((a) => {
        a.group.position.y = a.baseY + Math.sin(elapsed * 5.2 + a.phase) * 0.42;
        a.group.rotation.y += dt * 1.8;
      });
    }

    if (this.starField) this.starField.rotation.y = elapsed * 0.012;

    // Animate Live Biome Weather Particles (Snow / Embers / Fireflies / Motes / Neon Rain)
    if (this.weatherSystem) {
      const posAttr = this.weatherSystem.geometry.attributes.position;
      const arr = posAttr.array;
      const { vy, vx, bob } = this.weatherConfig;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += vx * dt + (bob ? Math.sin(elapsed * 1.8 + i) * 0.6 * dt : 0);
        arr[i + 1] += vy * dt + (bob ? Math.cos(elapsed * 2.1 + i) * 0.4 * dt : 0);
        if (arr[i + 1] < -2.5) arr[i + 1] = 18;
        if (arr[i + 1] > 18.5) arr[i + 1] = -2;
        if (arr[i] > 33) arr[i] = -33;
        if (arr[i] < -33) arr[i] = 33;
      }
      posAttr.needsUpdate = true;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      if (p.isConfetti) {
        p.vy -= 5.2 * dt;
        p.vx *= Math.pow(0.45, dt);
        p.vz *= Math.pow(0.45, dt);
        p.mesh.position.x += (p.vx + Math.sin(elapsed * 6.5 + p.swayPhase) * 1.45) * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += (p.vz + Math.cos(elapsed * 5.8 + p.swayPhase) * 1.45) * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;
        p.mat.opacity = p.life > p.maxLife * 0.65 ? Math.max(0, 1 - (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35)) : 1;
      } else {
        p.vy -= 9.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 5 * dt;
        p.mat.opacity = 1 - p.life / p.maxLife;
      }
    }

    for (let i = this.floatingSprites.length - 1; i >= 0; i--) {
      const fs = this.floatingSprites[i];
      fs.life += dt;
      if (fs.life >= fs.maxLife) {
        this.scene.remove(fs.sprite);
        fs.mat.dispose();
        fs.tex.dispose();
        this.floatingSprites.splice(i, 1);
        continue;
      }
      fs.sprite.position.y += dt * 2.1;
      const fade = fs.life > fs.maxLife * 0.65 ? 1 - (fs.life - fs.maxLife * 0.65) / (fs.maxLife * 0.35) : 1;
      fs.mat.opacity = Math.max(0, fade);
    }

    if (this.onMinigameTick) {
      this.onMinigameTick(dt, elapsed);
    }

    let targetLook = new THREE.Vector3(0, 0.5, 0);
    let desiredCam = new THREE.Vector3(0, 22, 34);

    if (this.cinematicFocus && now < this.cinematicFocus.endTime) {
      const span = Math.max(1, this.cinematicFocus.endTime - this.cinematicFocus.startTime);
      const progress = Math.max(0, Math.min(1, (now - this.cinematicFocus.startTime) / span));
      const orbitYaw = this.cinematicFocus.startYaw + progress * (this.cinematicFocus.orbitRange ?? 1.15);
      const cDist = this.cinematicFocus.dist ?? 11.5;
      const cHeight = this.cinematicFocus.height ?? 5.8;
      targetLook.copy(this.cinematicFocus.pos);
      desiredCam.set(
        targetLook.x + Math.sin(orbitYaw) * cDist,
        targetLook.y + cHeight,
        targetLook.z + Math.cos(orbitYaw) * cDist
      );
    } else if (this.minigameActive && this.minigameCamera) {
      this.cinematicFocus = null;
      desiredCam.copy(this.minigameCamera.pos);
      targetLook.copy(this.minigameCamera.look);
    } else {
      this.cinematicFocus = null;
      const camScale = this.board?.worldScale || 1.0;
      if (this.cameraMode === 'menu') {
        if (this._heroSelectStage) {
          const hs = this._heroSelectStage;
          const tSec = (now - hs.startTime) * 0.001;
          hs.pedestals.forEach((ped, idx) => {
            if (ped.holo) ped.holo.rotation.z = tSec * (idx % 2 === 0 ? 1.5 : -1.7);
            if (ped.beam?.material) {
              const baseOp = idx === hs.focusIdx ? 0.17 : 0.07;
              ped.beam.material.opacity = baseOp + Math.sin(tSec * 4 + idx) * 0.03;
            }
          });
          // Heroic low-angle Smash / Mario-Party 4-Pedestal framing (upper 65% of screen clear above fighter tray!)
          const swayX = Math.sin(tSec * 0.35) * 0.55;
          const aspect = typeof window !== 'undefined' ? window.innerWidth / Math.max(1, window.innerHeight) : 1.77;
          const camZ = aspect < 1.35 ? 14.5 : 11.4;
          targetLook.set(0, hs.stageY + 0.55, 0);
          desiredCam.set(swayX, hs.stageY + 2.45, camZ);
        } else if (this._garageShowcase && now < this._garageShowcase.endTime) {
          const gs = this._garageShowcase;
          const pv = this.playerVisuals?.[gs.playerIdx];
          const heroPos = pv ? pv.group.position : gs.pos;
          const tSec = (now - gs.startTime) * 0.001;
          const orbitYaw = gs.startYaw + tSec * 0.72;
          const cDist = 6.2;
          const cHeight = 2.35;
          // Gently rotate the glowing turntable rings & pulse spotlight beam!
          if (this._garageStageGroup?.userData) {
            const { ringOuter, ringInner, beam } = this._garageStageGroup.userData;
            if (ringOuter) ringOuter.rotation.z = tSec * 1.4;
            if (ringInner) ringInner.rotation.z = -tSec * 2.1;
            if (beam?.material) beam.material.opacity = 0.11 + Math.sin(tSec * 5) * 0.04;
          }
          // Shift camera look target slightly left in camera-right space on wide screens so the Hero sits cleanly in the open right viewport!
          const isWide = typeof window !== 'undefined' && window.innerWidth > 900;
          const rightX = Math.cos(orbitYaw);
          const rightZ = -Math.sin(orbitYaw);
          const sideShift = isWide ? -1.45 : 0;
          targetLook.set(heroPos.x + rightX * sideShift, heroPos.y + 1.05, heroPos.z + rightZ * sideShift);
          desiredCam.set(
            targetLook.x + Math.sin(orbitYaw) * cDist,
            heroPos.y + cHeight,
            targetLook.z + Math.cos(orbitYaw) * cDist
          );
        } else {
          if (this._garageShowcase) this.clearHeroTurntable3D();
          const angle = elapsed * 0.16;
          const rCam = 35 * (0.55 + camScale * 0.45);
          desiredCam.set(Math.sin(angle) * rCam, 20.5 * (0.65 + camScale * 0.35) + Math.sin(elapsed * 0.4) * 2.5, Math.cos(angle) * rCam);
          targetLook.set(0, 0.3, 0);
        }
      } else if (this.cameraMode === 'overview') {
        const dist = 39 * (0.45 + camScale * 0.55) * this.userZoom;
        desiredCam.set(
          Math.sin(this.userYaw) * Math.cos(this.userPitch) * dist,
          Math.sin(this.userPitch) * dist + 4.5 * camScale,
          Math.cos(this.userYaw) * Math.cos(this.userPitch) * dist
        );
        targetLook.set(0, 0.3, 0);
      } else {
        const pv = this.playerVisuals[this.activePlayerIdx];
        if (pv) {
          const trackFollow = camScale > 1.2 ? 0.9 : 0.72;
          targetLook.set(pv.group.position.x * trackFollow, pv.group.position.y + 0.6, pv.group.position.z * trackFollow);
        }
        const dist = 21.5 * this.userZoom;
        desiredCam.set(
          targetLook.x + Math.sin(this.userYaw) * Math.cos(this.userPitch) * dist,
          targetLook.y + Math.sin(this.userPitch) * dist + 2.6,
          targetLook.z + Math.cos(this.userYaw) * Math.cos(this.userPitch) * dist
        );
      }
    }

    const lerpSpeed = Math.min(1, dt * 4.5);
    this.currentCamPos.lerp(desiredCam, lerpSpeed);
    this.currentLookAt.lerp(targetLook, lerpSpeed);
    this.camera.position.copy(this.currentCamPos);

    if (this.shakeDuration > 0) {
      this.shakeDuration = Math.max(0, this.shakeDuration - dt);
      const mag = this.shakeIntensity * (this.shakeDuration > 0 ? 1 : 0);
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      if (this.shakeDuration === 0) this.shakeIntensity = 0;
    }

    this.camera.lookAt(this.currentLookAt);

    if (this.useBloom && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
