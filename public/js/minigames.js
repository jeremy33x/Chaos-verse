// Chaos Verse — Full-Screen 3D WebGL Party Mini-Game Engine (80 Distinct 3D Games · FFA, 2v2 Co-Op & 1v3 Boss!)
// Inspired by Mario Party, LEGO Party, Pummel Party & Jackbox Party Pack
// Zero 2D Flash boxes · Procedural 3D Stadiums, Textures, Drop Shadows, Jump Physics & Multi-Controller Support!

import * as THREE from 'three';
import { sfx } from './audio.js';
import { gamepad } from './gamepad.js';
import { cvIcon } from './icons.js';
import { getMedalForScore, recordArcadeHighScore } from './profile.js';
import { MINIGAME_ROSTER, BIOME_3D_MATS } from './minigameData.js';
import { getPBRTextures } from './minigameTextures.js';
import { GAMES_GROUP_A } from './minigameGamesA.js';
import { GAMES_GROUP_B } from './minigameGamesB.js';
import { GAMES_GROUP_C } from './minigameGamesC.js';
import { GAMES_GROUP_D } from './minigameGamesD.js';
import { GAMES_GROUP_E } from './minigameGamesE.js';
import { GAMES_GROUP_F } from './minigameGamesF.js';
import { GAMES_GROUP_G } from './minigameGamesG.js';
import { GAMES_GROUP_H } from './minigameGamesH.js';
import { GAMES_GROUP_I } from './minigameGamesI.js';
import { GAMES_GROUP_J } from './minigameGamesJ.js';
import { GAMES_GROUP_K } from './minigameGamesK.js';

export { MINIGAME_ROSTER };

// Fast-burst Knockout, Survival, Race, Reflex & Sports Mini-Games that play as Best-of-3 Escalating Rounds!
export const MULTI_ROUND_GAMES = new Set([
  'BUMPER_BRAWL',
  'HEX_COLLAPSE',
  'HAZARD_GAUNTLET',
  'HEXAGON_HEAT',
  'RED_LIGHT_DASH',
  'BOMB_TAG',
  'LASER_ROPE',
  'HOVER_RACE',
  'QUICK_DRAW',
  'SNOWBALL_SUMMIT',
  'SAFE_ZONE_SHUFFLE',
  'TANK_ARENA',
  'LIGHTNING_SNAKE',
  'BOULDER_RUN',
  'SHY_FLAG_COPY',
  'LAVA_CLIMB',
  'CYBER_HOCKEY',
  'TUG_MASH',
  'HAMMER_SWING',
  'ICE_CURLING',
  'DODGEBALL_BLITZ',
  'BALLOON_BURST',
  'BRIDGE_BALANCE',
  'MEGA_BOWLING',
  'BOXING_RING',
  'MINI_GOLF',
  'VOLCANO_JUMP',
  'SUMO_BLADE',
  'DISCO_FREEZE',
  'MINESWEEPER_DASH',
  'FERRIS_JUMP',
  'COOP_TANDEM_ROW',
  'COOP_BRIDGE_BUILD',
  'VOLLEY_SMASH',
  'MUSICAL_ORBIT',
  'NEON_SKEEBALL',
  'LASER_TAG_ARENA'
]);

// Flagship open-arena action/brawler/sports mini-games that receive Breakable 3D Power-Up Crates!
const CRATE_ELIGIBLE_GAMES = new Set([
  'BUMPER_BRAWL',
  'BOXING_RING',
  'SUMO_BLADE',
  'LASER_TAG_ARENA',
  'BOMB_TAG',
  'KING_OF_HILL',
  'SNOWBALL_SUMMIT',
  'TANK_ARENA',
  'DODGEBALL_BLITZ',
  'MECH_SOCCER',
  'CYBER_HOCKEY',
  'TREASURE_RUSH',
  'TURF_TRAIL',
  'HAZARD_GAUNTLET',
  'SAFE_ZONE_SHUFFLE',
  'GHOST_FLASHLIGHT',
  'HAMMER_SWING',
  'CRATE_SMASH',
  'MAGNET_HEIST',
  'UFO_ABDUCTION',
  'SHEEP_HERDER',
  'DISCO_FREEZE',
  'VOLCANO_JUMP',
  'BOSS_MECH_STOMP',
  'BOSS_UFO_BEAM',
  'BOSS_TURRET_BLITZ'
]);

const ALL_GAMES = {
  ...GAMES_GROUP_A,
  ...GAMES_GROUP_B,
  ...GAMES_GROUP_C,
  ...GAMES_GROUP_D,
  ...GAMES_GROUP_E,
  ...GAMES_GROUP_F,
  ...GAMES_GROUP_G,
  ...GAMES_GROUP_H,
  ...GAMES_GROUP_I,
  ...GAMES_GROUP_J,
  ...GAMES_GROUP_K
};

export class ArcadeMinigameController {
  constructor(dom, scene) {
    this.dom = dom;
    this.scene = scene;

    this.active = false;
    this.paused = false;
    this.practiceMode = false;
    this.biome = 'tropical';
    this.gameMeta = null;
    this.allPilots = [];
    this.localHumans = [];
    this.currentPilot = null;
    this.onSubmit = null;
    this.onPracticeExit = null;
    this.onPhoneMetaChange = null;
    this.phoneMeta = null;
    this._hudTick = 0;

    // Input state
    this.keys = new Set();
    this.pointerWorld = null;
    this.pointerDown = false;
    this.remoteInputs = [
      { dx: 0, dy: 0, actionHeld: false, dashPressed: false },
      { dx: 0, dy: 0, actionHeld: false, dashPressed: false },
      { dx: 0, dy: 0, actionHeld: false, dashPressed: false },
      { dx: 0, dy: 0, actionHeld: false, dashPressed: false }
    ];
    this.padAnswerHandler = null;
    this._texCache = new Map();
    this._popups = [];
    this._beams = [];
    this._dustPuffs = [];
    this._debris = [];
    this._crowdOrbs = [];
    this._floodlights = [];
    this._stadiumSparks = [];
    this._playerRings = new Map();
    this._playerTags = new Map();
    this._pilotPhysState = new Map();
    this._activeActors = new Map();
    this._arenaCrates = [];
    this._crateSpawnTimer = 2.8;
    this._slowMoTimer = 0;
    this._slowMoCooldown = 0;
    this._slowMoFocus = null;
    this._urgentMode = false;
    this._feverShown = false;
    this._lastUrgentSec = 99;
    this._hitStopTimer = 0;
    this.allPilots?.forEach((p) => {
      const pv = this.scene?.playerVisuals?.[p.id];
      if (pv?.chassis) pv.chassis.rotation.set(0, 0, 0);
    });
    this.multiRoundEnabled = false;
    this.totalRounds = 1;
    this.currentRound = 1;
    this._roundScoreTotals = new Map();
    this._roundWins = new Map();
    this._roundBreakTimer = null;
    this._hurryHostCalled = false;
    this._liveJumbo = null;
    this.onHostSpeak = null;

    this._bindInputs();
  }

  _mats() {
    return BIOME_3D_MATS[this.biome] || BIOME_3D_MATS.tropical;
  }

  _getEnvPreset(gameId) {
    const id = gameId || this.gameMeta?.id || '';
    if (['ICE_CURLING', 'SNOWBALL_SUMMIT', 'CYBER_HOCKEY'].includes(id)) return 'alpine_snow';
    if (['HEXAGON_HEAT', 'LAVA_CLIMB', 'VOLCANO_JUMP', 'HEX_COLLAPSE', 'MINESWEEPER_DASH', 'SAFE_ZONE_SHUFFLE'].includes(id)) return 'volcano_caldera';
    if (['BRIDGE_BALANCE', 'JETPACK_HOOPS', 'RING_DIVE', 'UFO_ABDUCTION'].includes(id)) return 'sky_clouds';
    if (['BOXING_RING', 'TRIVIA_BLITZ', 'RHYTHM_BEATS', 'DISCO_FREEZE', 'WHACK_A_BOT'].includes(id)) return 'boxing_arena';
    if (['GHOST_FLASHLIGHT', 'MAZE_ESCAPE'].includes(id)) return 'spooky_manor';
    if (['LASER_ROPE', 'LASER_MAZE', 'LIGHTNING_SNAKE', 'TANK_ARENA', 'HOVER_RACE', 'PINBALL_FLIPPER', 'PLINKO_DROP', 'MAGNET_HEIST', 'CONVEYOR_CHAOS', 'HAZARD_GAUNTLET', 'CANNON_BLITZ', 'MEMORY_FLOOR', 'QUICK_DRAW'].includes(id)) return 'arcade_neon';
    if (['MECH_SOCCER', 'HOOP_SHOOTOUT', 'DODGEBALL_BLITZ', 'MEGA_BOWLING', 'ARCHERY_RANGE', 'PIZZA_DELIVERY', 'TRAFFIC_FROGGER', 'SKATE_HALFPIPE', 'TRAIN_ROOFTOP', 'BRICK_TOWER', 'TURF_TRAIL', 'KING_OF_HILL', 'HAMMER_SWING', 'SUMO_BLADE', 'TUG_MASH', 'BOMB_TAG'].includes(id)) return 'sports_day';
    return 'sunny_island';
  }

  // ==================== PROCEDURAL PBR 3D TEXTURES & STADIUM HELPERS ====================
  _hexStr(hexInt) {
    return `#${(hexInt >>> 0).toString(16).padStart(6, '0')}`;
  }

  _makeFloorPBR(style, colA, colB, accent) {
    const env = this._getEnvPreset();
    if (style === 'pitch') return getPBRTextures('pitch');
    if (style === 'canvas') return getPBRTextures('canvas');
    if (style === 'court') return getPBRTextures('court', { accent: this._hexStr(accent) });
    if (style === 'track') return getPBRTextures('track');
    if (style === 'rings') {
      const stoneA = env === 'volcano_caldera' ? '#473632' : env === 'arcade_neon' ? '#334155' : '#eadbc2';
      const stoneB = env === 'volcano_caldera' ? '#362724' : env === 'arcade_neon' ? '#1e293b' : '#d8c3a0';
      return getPBRTextures('rings', { colA: stoneA, colB: stoneB, accent: this._hexStr(accent) });
    }
    if (env === 'alpine_snow') return getPBRTextures('ice');
    if (env === 'volcano_caldera') return getPBRTextures('volcano');
    if (env === 'boxing_arena') return getPBRTextures('canvas');
    if (env === 'sunny_island') return getPBRTextures('wood', { repeat: 2 });
    if (env === 'sports_day') return getPBRTextures('grass');
    const cA = env === 'arcade_neon' || env === 'spooky_manor' ? this._hexStr(colA) : '#f4f7fb';
    const cB = env === 'arcade_neon' || env === 'spooky_manor' ? this._hexStr(colB) : '#e2e8f0';
    return getPBRTextures('toybox', { colA: cA, colB: cB, accent: this._hexStr(accent) });
  }

  _makeFloorTexture(style, colA, colB, accent) {
    return this._makeFloorPBR(style, colA, colB, accent)?.map || null;
  }

  _makeSymbolTexture(icon, bgHex, fgHex) {
    const key = `sym:${icon}:${bgHex}:${fgHex}`;
    if (this._texCache.has(key)) return this._texCache.get(key);
    if (typeof document === 'undefined') return null;

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 232, 232);
    ctx.font = 'bold 124px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fgHex;
    ctx.fillText(icon, 128, 136);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._texCache.set(key, tex);
    return tex;
  }

  _buildArenaFloor(w, d, pal, style = 'checker') {
    const g = new THREE.Group();
    const env = this._getEnvPreset();
    const isDay = ['sunny_island', 'sports_day', 'alpine_snow', 'sky_clouds'].includes(env);
    const pbr = this._makeFloorPBR(style, pal.deck, pal.deckAlt || pal.deck, pal.rim);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.95, d),
      new THREE.MeshStandardMaterial({
        map: pbr?.map || null,
        bumpMap: pbr?.bumpMap || null,
        bumpScale: 0.09,
        color: pbr?.map ? 0xffffff : pal.deck,
        roughness: env === 'alpine_snow' ? 0.16 : 0.48,
        metalness: env === 'arcade_neon' ? 0.22 : 0.06
      })
    );
    deck.position.y = -0.475;
    deck.receiveShadow = true;
    g.add(deck);

    // Sculpted Architectural Stage Plinth (Warm Sandstone / Timber / Snowy Rock / Championship Slate!)
    const stonePbr = getPBRTextures(env === 'sunny_island' ? 'wood' : 'stone', { repeat: 2 });
    const skirtCol =
      env === 'sunny_island'
        ? 0x9a6537
        : env === 'sports_day'
        ? 0xf1f5f9
        : env === 'alpine_snow'
        ? 0xcbd5e1
        : env === 'volcano_caldera'
        ? 0x2c1b18
        : 0x1e293b;
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.85, 2.2, d + 0.85),
      new THREE.MeshStandardMaterial({
        map: stonePbr?.map || null,
        bumpMap: stonePbr?.bumpMap || null,
        bumpScale: 0.08,
        color: skirtCol,
        roughness: 0.62,
        metalness: isDay ? 0.08 : 0.42
      })
    );
    skirt.position.y = -1.95;
    skirt.receiveShadow = true;
    g.add(skirt);

    // Tactile Glossy Cushioned Bumper Curbs (Molded Mario/LEGO Party Vinyl — zero harsh Flash neon bars!)
    const curbCol =
      env === 'sunny_island'
        ? 0xb8763e
        : env === 'sports_day'
        ? 0xffffff
        : env === 'alpine_snow'
        ? 0xe0f2fe
        : env === 'volcano_caldera'
        ? 0x451a14
        : pal.rim;
    const railMat = new THREE.MeshPhysicalMaterial({
      color: curbCol,
      emissive: isDay ? 0x000000 : pal.rim,
      emissiveIntensity: isDay ? 0 : 0.35,
      roughness: 0.26,
      metalness: isDay ? 0.08 : 0.35,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18
    });
    const fb = new THREE.BoxGeometry(w + 0.62, 0.46, 0.42);
    const lr = new THREE.BoxGeometry(0.42, 0.46, d + 0.62);
    const top = new THREE.Mesh(fb, railMat); top.position.set(0, 0.18, -d / 2 - 0.06);
    const bot = new THREE.Mesh(fb, railMat); bot.position.set(0, 0.18, d / 2 + 0.06);
    const left = new THREE.Mesh(lr, railMat); left.position.set(-w / 2 - 0.06, 0.18, 0);
    const right = new THREE.Mesh(lr, railMat); right.position.set(w / 2 + 0.06, 0.18, 0);
    [top, bot, left, right].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    g.add(top, bot, left, right);

    // 4 Sculpted Architectural Corner Bollards (Timber/Gold/White/Steel — grounded & shaded!)
    const postMat = new THREE.MeshPhysicalMaterial({
      color: env === 'sunny_island' ? 0x7c4a21 : isDay ? 0xf8fafc : 0x334155,
      roughness: 0.34,
      metalness: isDay ? 0.12 : 0.55,
      clearcoat: 0.5
    });
    const capCol = env === 'sports_day' ? 0xef4444 : env === 'sunny_island' ? 0xf59e0b : (pal.accent || pal.rim);
    const orbMat = new THREE.MeshPhysicalMaterial({
      color: capCol,
      emissive: capCol,
      emissiveIntensity: isDay ? 0.18 : 0.7,
      roughness: 0.2,
      clearcoat: 0.9
    });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cx = (sx * (w + 0.2)) / 2;
      const cz = (sz * (d + 0.2)) / 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 1.35, 12), postMat);
      p.position.set(cx, 0.65, cz);
      p.castShadow = true;
      p.receiveShadow = true;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), orbMat);
      orb.position.set(cx, 1.48, cz);
      orb.castShadow = true;
      g.add(p, orb);
    });

    this.scene.minigameGroup.add(g);
    return g;
  }

  _makeBullseyeTexture() {
    const key = 'util:bullseye';
    if (this._texCache.has(key)) return this._texCache.get(key);
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const rings = [
      { r: 124, col: '#ff2a54' },
      { r: 96, col: '#ffffff' },
      { r: 68, col: '#ff2a54' },
      { r: 40, col: '#ffffff' },
      { r: 20, col: '#ffe600' }
    ];
    rings.forEach(({ r, col }) => {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._texCache.set(key, tex);
    return tex;
  }

  _makeChevronTexture(colorHex = '#00ff9d') {
    const key = `util:chevron:${colorHex}`;
    if (this._texCache.has(key)) return this._texCache.get(key);
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#09111f';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [70, 145, 220].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(46, y);
      ctx.lineTo(128, y - 54);
      ctx.lineTo(210, y);
      ctx.stroke();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._texCache.set(key, tex);
    return tex;
  }

  _spawnPopup(x, y, z, text, hexColor = '#ffe600') {
    if (typeof document === 'undefined' || !this.scene?.minigameGroup) return;
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(8, 12, 26, 0.86)';
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 14, 292, 68, 34);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 38px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = hexColor;
    ctx.fillText(text, 160, 50);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(3.2, 0.96, 1);
    sprite.renderOrder = 25;
    this.scene.minigameGroup.add(sprite);
    this._popups.push({ sprite, tex, mat, life: 0.92, maxLife: 0.92, vy: 2.8 });
  }

  _spawnBeam(from, to, hexInt = 0x00e5ff, duration = 0.24, radius = 0.14) {
    if (!this.scene?.minigameGroup) return;
    const a = new THREE.Vector3(from.x, from.y, from.z);
    const b = new THREE.Vector3(to.x, to.y, to.z);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = Math.max(0.1, dir.length());
    const mat = new THREE.MeshBasicMaterial({ color: hexInt, transparent: true, opacity: 0.95 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.scene.minigameGroup.add(mesh);
    this._beams.push({ mesh, mat, life: duration, maxLife: duration });
  }

  _tickJuice(dt, elapsed) {
    // Animate floating 3D score/event popups
    for (let i = this._popups.length - 1; i >= 0; i--) {
      const p = this._popups[i];
      p.life -= dt;
      p.sprite.position.y += p.vy * dt;
      p.vy *= Math.pow(0.25, dt);
      const t = 1 - p.life / p.maxLife;
      const popScale = t < 0.18 ? 0.55 + (t / 0.18) * 0.6 : 1.15 - t * 0.15;
      p.sprite.scale.set(3.2 * popScale, 0.96 * popScale, 1);
      p.mat.opacity = p.life < 0.28 ? Math.max(0, p.life / 0.28) : 1;
      if (p.life <= 0) {
        this.scene.minigameGroup.remove(p.sprite);
        p.tex.dispose();
        p.mat.dispose();
        this._popups.splice(i, 1);
      }
    }

    // Fade 3D laser beams
    for (let i = this._beams.length - 1; i >= 0; i--) {
      const b = this._beams[i];
      b.life -= dt;
      b.mat.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        this.scene.minigameGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this._beams.splice(i, 1);
      }
    }

    // Bounce cheering 3D stadium crowd orbs (hyped faster during final 5 seconds!)
    const hypeMult = this._urgentMode ? 1.85 : 1.0;
    for (let i = 0; i < this._crowdOrbs.length; i++) {
      const orb = this._crowdOrbs[i];
      orb.mesh.position.y = orb.baseY + Math.abs(Math.sin(elapsed * orb.speed * hypeMult + orb.phase)) * (this._urgentMode ? 0.85 : 0.55);
    }

    // Gently sweep volumetric stadium floodlight cones across the arena!
    for (let i = 0; i < this._floodlights.length; i++) {
      const fl = this._floodlights[i];
      const sweep = Math.sin(elapsed * (this._urgentMode ? 1.9 : 0.85) + fl.phase) * 0.28;
      fl.cone.rotation.z = fl.baseRotZ + sweep;
    }

    // Drift glowing ambient stadium sparkles along the upper back skyline
    for (let i = 0; i < this._stadiumSparks.length; i++) {
      const sp = this._stadiumSparks[i];
      sp.mesh.position.y = sp.baseY + Math.sin(elapsed * sp.speed + sp.phase) * 0.75;
      sp.mesh.rotation.y += dt * 1.8;
    }

    // Expand & fade cartoon running footstep dust puffs!
    for (let i = this._dustPuffs.length - 1; i >= 0; i--) {
      const d = this._dustPuffs[i];
      d.life -= dt;
      d.mesh.position.y += d.vy * dt;
      const p = 1 - Math.max(0, d.life / d.maxLife);
      d.mesh.scale.setScalar(0.35 + p * 0.95);
      d.mat.opacity = Math.max(0, (1 - p) * 0.58);
      if (d.life <= 0) {
        this.scene.minigameGroup?.remove(d.mesh);
        d.mat.dispose();
        this._dustPuffs.splice(i, 1);
      }
    }

    // Real bouncing 3D physical debris chunks (wooden crate planks, gold shards, rock splinters!)
    for (let i = this._debris.length - 1; i >= 0; i--) {
      const db = this._debris[i];
      db.life -= dt;
      db.vy -= 26 * dt;
      db.mesh.position.x += db.vx * dt;
      db.mesh.position.y += db.vy * dt;
      db.mesh.position.z += db.vz * dt;
      db.mesh.rotation.x += db.rx * dt;
      db.mesh.rotation.y += db.ry * dt;
      if (db.mesh.position.y < 0.14) {
        db.mesh.position.y = 0.14;
        db.vy = Math.abs(db.vy) * 0.44;
        db.vx *= 0.78;
        db.vz *= 0.78;
      }
      if (db.life < 0.3) db.mesh.scale.setScalar(Math.max(0.01, db.life / 0.3));
      if (db.life <= 0) {
        this.scene.minigameGroup?.remove(db.mesh);
        this._debris.splice(i, 1);
      }
    }
  }

  _spawnDebris(x, y, z, colorInt = 0xb45309, count = 8) {
    if (!this.scene?.minigameGroup) return;
    if (!this._debrisGeo) this._debrisGeo = new THREE.BoxGeometry(0.46, 0.12, 0.24);
    const mat = new THREE.MeshStandardMaterial({ color: colorInt, roughness: 0.55 });
    for (let i = 0; i < count; i++) {
      if (this._debris.length > 48) break;
      const m = new THREE.Mesh(this._debrisGeo, mat);
      m.castShadow = true;
      m.position.set(x, y, z);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 4.2 + Math.random() * 5.2;
      this.scene.minigameGroup.add(m);
      this._debris.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 5.5 + Math.random() * 5.5,
        vz: Math.sin(a) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0.95 + Math.random() * 0.45
      });
    }
  }

  _triggerHeroAction(pilotId, type = 'shove') {
    const pv = this.scene?.playerVisuals?.[pilotId];
    if (!pv) return;
    pv.actionSide = -(pv.actionSide || 1);
    pv.actionAnim = {
      type,
      t: 0,
      dur: type === 'swing' ? 0.38 : type === 'spin' ? 0.42 : 0.32,
      side: pv.actionSide
    };
  }

  _equipHeroGear(pilotId, kind) {
    const pv = this.scene?.playerVisuals?.[pilotId];
    if (!pv || !pv.handPropSlot) return;
    const pCol = pv.color || 0xff2a54;

    if (kind === 'mallet') {
      const grp = new THREE.Group();
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 1.05, 8),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
      );
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.45;
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.72, 12),
        new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.25, metalness: 0.25 })
      );
      head.rotation.z = Math.PI / 2;
      head.position.z = 0.95;
      const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 }));
      capL.rotation.z = Math.PI / 2;
      capL.position.set(-0.35, 0, 0.95);
      const capR = capL.clone();
      capR.position.x = 0.35;
      grp.add(handle, head, capL, capR);
      pv.handPropSlot.add(grp);
    } else if (kind === 'gloves') {
      const gMat = new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.22, metalness: 0.15 });
      const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const makeGlove = () => {
        const gg = new THREE.Group();
        const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), gMat);
        mitt.scale.set(1.0, 0.92, 1.25);
        mitt.position.z = 0.12;
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.16, 10), cuffMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.z = -0.1;
        gg.add(mitt, cuff);
        return gg;
      };
      pv.handPropSlot.add(makeGlove());
      pv.leftPropSlot?.add(makeGlove());
    } else if (kind === 'sword') {
      const grp = new THREE.Group();
      const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.12), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75 }));
      hilt.position.z = 0.18;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.06, 1.45),
        new THREE.MeshStandardMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 0.85, roughness: 0.15 })
      );
      blade.position.z = 0.92;
      grp.add(hilt, blade);
      pv.handPropSlot.add(grp);
    } else if (kind === 'bumper_ball' && pv.ridePropSlot) {
      const ball = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.86, 18, 16),
        new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.18, metalness: 0.22 })
      );
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.86, 0.09, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      const stripe2 = stripe.clone();
      stripe2.rotation.y = Math.PI / 2;
      ball.add(sphere, stripe, stripe2);
      ball.position.y = 0.86;
      ball.userData.isRollingBall = true;
      pv.ridePropSlot.add(ball);
      if (pv.chassis) pv.chassis.position.y = 2.02;
      return ball;
    } else if (kind === 'kart' && pv.ridePropSlot) {
      const kart = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.22, metalness: 0.35 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.85), bodyMat);
      nose.position.set(0, 0.38, 0.15);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.32), bodyMat);
      wing.position.set(0, 0.88, -0.78);
      const jetL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.38, 8), darkMat);
      jetL.rotation.x = Math.PI / 2;
      jetL.position.set(-0.34, 0.42, -0.82);
      const jetR = jetL.clone();
      jetR.position.x = 0.34;
      kart.add(nose, wing, jetL, jetR);
      pv.ridePropSlot.add(kart);
      if (pv.chassis) pv.chassis.position.y = 1.15;
      return kart;
    } else if (kind === 'skateboard' && pv.ridePropSlot) {
      const board = new THREE.Group();
      const deckMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.3, clearcoat: 0.85 });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
      const stripeMat = new THREE.MeshPhysicalMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 0.35, clearcoat: 0.9 });
      const wheelMat = new THREE.MeshPhysicalMaterial({ color: 0x00e5ff, roughness: 0.2, clearcoat: 0.9 });
      const truckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });

      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 1.85), deckMat);
      deck.position.y = 0.24;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.03, 1.72), gripMat);
      grip.position.y = 0.305;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 1.65), stripeMat);
      stripe.position.y = 0.312;
      // Upturned nose & tail kicks!
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.38), deckMat);
      nose.position.set(0, 0.31, 1.04);
      nose.rotation.x = -0.34;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.38), deckMat);
      tail.position.set(0, 0.31, -1.04);
      tail.rotation.x = 0.34;
      board.add(deck, grip, stripe, nose, tail);
      const wGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10);
      wGeo.rotateZ(Math.PI / 2);
      for (const sz of [-0.58, 0.58]) {
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), truckMat);
        axle.rotation.z = Math.PI / 2;
        axle.position.set(0, 0.12, sz);
        const wL = new THREE.Mesh(wGeo, wheelMat); wL.position.set(-0.32, 0.12, sz);
        const wR = new THREE.Mesh(wGeo, wheelMat); wR.position.set(0.32, 0.12, sz);
        board.add(axle, wL, wR);
      }
      pv.ridePropSlot.add(board);
      if (pv.chassis) pv.chassis.position.y = 1.2;
      return board;
    } else if (kind === 'surfboard' && pv.ridePropSlot) {
      const surf = new THREE.Group();
      const surfMat = new THREE.MeshPhysicalMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 0.22, roughness: 0.12, clearcoat: 1.0 });
      const stripeMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1.0 });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.35, 16), surfMat);
      hull.rotation.x = Math.PI / 2;
      hull.scale.set(1.0, 1.0, 0.22);
      hull.position.y = 0.16;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 2.15), stripeMat);
      stripe.position.y = 0.22;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 4), stripeMat);
      fin.rotation.x = Math.PI;
      fin.position.set(0, 0.02, -0.82);
      surf.add(hull, stripe, fin);
      pv.ridePropSlot.add(surf);
      if (pv.chassis) pv.chassis.position.y = 1.12;
      return surf;
    } else if (kind === 'raft' && pv.ridePropSlot) {
      const raft = new THREE.Group();
      const tubeMat = new THREE.MeshPhysicalMaterial({ color: pCol, roughness: 0.28, clearcoat: 0.72 });
      const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.28, 12, 22), tubeMat);
      tube.rotation.x = Math.PI / 2;
      tube.scale.set(0.88, 1.22, 1.0);
      tube.position.y = 0.3;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 16), floorMat);
      deck.scale.set(0.88, 1, 1.2);
      deck.position.y = 0.16;
      raft.add(tube, deck);
      pv.ridePropSlot.add(raft);
      if (pv.chassis) pv.chassis.position.y = 1.08;
      // Also equip a double-bladed kayak paddle in right hand!
      const paddle = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.75, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 }));
      shaft.rotation.z = Math.PI / 2;
      const bl1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.22), new THREE.MeshPhysicalMaterial({ color: 0xfacc15, clearcoat: 0.85 }));
      bl1.position.x = 0.92;
      const bl2 = bl1.clone(); bl2.position.x = -0.92;
      paddle.add(shaft, bl1, bl2);
      paddle.position.set(0, 0.05, 0.25);
      pv.handPropSlot.add(paddle);
      return raft;
    } else if (kind === 'jetpack' && pv.backPropSlot) {
      const jp = new THREE.Group();
      const metal = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18, clearcoat: 0.9 });
      const accent = new THREE.MeshPhysicalMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 0.35, clearcoat: 0.9 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.9 });
      for (const sx of [-0.22, 0.22]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.68, 12), metal);
        tank.position.set(sx, 0.08, -0.08);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), accent);
        cap.position.set(sx, 0.42, -0.08);
        const noz = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 10), flameMat);
        noz.rotation.x = Math.PI;
        noz.position.set(sx, -0.44, -0.08);
        jp.add(tank, cap, noz);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.16), accent);
      bridge.position.set(0, 0.12, -0.04);
      jp.add(bridge);
      pv.backPropSlot.add(jp);
      return jp;
    } else if (kind === 'lightcycle' && pv.ridePropSlot) {
      const bike = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.16, clearcoat: 1.0 });
      const neonMat = new THREE.MeshStandardMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 1.25 });
      const chassisBox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 2.0), bodyMat);
      chassisBox.position.y = 0.44;
      const cowling = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 1.9), neonMat);
      cowling.position.y = 0.56;
      const wGeo = new THREE.TorusGeometry(0.36, 0.1, 8, 18);
      wGeo.rotateY(Math.PI / 2);
      const wF = new THREE.Mesh(wGeo, neonMat); wF.position.set(0, 0.36, 0.88);
      const wB = new THREE.Mesh(wGeo, neonMat); wB.position.set(0, 0.36, -0.88);
      bike.add(chassisBox, cowling, wF, wB);
      pv.ridePropSlot.add(bike);
      if (pv.chassis) pv.chassis.position.y = 1.22;
      return bike;
    } else if (kind === 'tank' && pv.ridePropSlot) {
      const tank = new THREE.Group();
      const hullMat = new THREE.MeshPhysicalMaterial({ color: pCol, roughness: 0.32, metalness: 0.45, clearcoat: 0.65 });
      const treadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, 1.55), hullMat);
      hull.position.y = 0.42;
      for (const sx of [-0.66, 0.66]) {
        const tread = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 1.72), treadMat);
        tread.position.set(sx, 0.24, 0);
        tank.add(tread);
      }
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 10), treadMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.64, 1.15);
      tank.add(hull, barrel);
      pv.ridePropSlot.add(tank);
      if (pv.chassis) pv.chassis.position.y = 1.22;
      return tank;
    } else if (kind === 'fishing_rod') {
      const rod = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, 2.0, 8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 }));
      pole.rotation.x = Math.PI / 2 - 0.35;
      pole.position.set(0, 0.36, 0.92);
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8 }));
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0.08, 0.08, 0.22);
      rod.add(pole, reel);
      pv.handPropSlot.add(rod);
      return rod;
    } else if (kind === 'bow' && pv.leftPropSlot) {
      const bow = new THREE.Group();
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.045, 8, 18, Math.PI),
        new THREE.MeshPhysicalMaterial({ color: 0x92400e, roughness: 0.4, clearcoat: 0.6 })
      );
      arc.rotation.z = -Math.PI / 2;
      arc.rotation.y = Math.PI / 2;
      arc.position.z = 0.22;
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 6), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      str.position.z = 0.22;
      const arr = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.5 }));
      arr.rotation.x = Math.PI / 2;
      arr.position.z = 0.55;
      bow.add(arc, str, arr);
      pv.leftPropSlot.add(bow);
      return bow;
    } else if (kind === 'golf_club') {
      const club = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 }));
      shaft.rotation.x = 0.42;
      shaft.position.set(0, -0.32, 0.28);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }));
      head.position.set(0.1, -0.84, 0.52);
      club.add(shaft, head);
      pv.handPropSlot.add(club);
      return club;
    } else if (kind === 'flashlight') {
      const fl = new THREE.Group();
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.58, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 }));
      tube.rotation.x = Math.PI / 2;
      tube.position.z = 0.22;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      lens.rotation.x = Math.PI / 2;
      lens.position.z = 0.54;
      fl.add(tube, lens);
      pv.handPropSlot.add(fl);
      return fl;
    } else if (kind === 'hockey_stick') {
      const stk = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.38, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
      shaft.rotation.x = 0.52;
      shaft.position.set(0, -0.32, 0.34);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.09), new THREE.MeshPhysicalMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 0.45, clearcoat: 0.9 }));
      blade.position.set(0.18, -0.86, 0.72);
      stk.add(shaft, blade);
      pv.handPropSlot.add(stk);
      return stk;
    }
    return null;
  }

  _spawnDustPuff(x, y, z) {
    if (!this.scene?.minigameGroup || this._dustPuffs.length > 26) return;
    if (!this._dustGeo) this._dustGeo = new THREE.SphereGeometry(0.28, 7, 6);
    const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55, depthWrite: false });
    const mesh = new THREE.Mesh(this._dustGeo, mat);
    mesh.position.set(x + (Math.random() - 0.5) * 0.35, y + 0.16, z + (Math.random() - 0.5) * 0.35);
    this.scene.minigameGroup.add(mesh);
    this._dustPuffs.push({ mesh, mat, life: 0.34, maxLife: 0.34, vy: 1.25 });
  }

  _enhanceStageShadows() {
    if (!this.scene?.minigameGroup) return;
    const env = this._getEnvPreset();
    const isDay = ['sunny_island', 'sports_day', 'alpine_snow', 'sky_clouds'].includes(env);
    const fallbackPbr =
      env === 'alpine_snow'
        ? getPBRTextures('ice')
        : env === 'volcano_caldera'
        ? getPBRTextures('volcano')
        : env === 'boxing_arena'
        ? getPBRTextures('canvas')
        : env === 'sunny_island'
        ? getPBRTextures('wood', { repeat: 2 })
        : getPBRTextures('stone', { repeat: 2 });

    this.scene.minigameGroup.traverse((obj) => {
      if (!obj.isMesh) return;
      const mat = obj.material;
      if (!mat || mat.transparent) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (mat.isMeshStandardMaterial) {
        // Tone down harsh self-glowing emissive surfaces on daylight stages so real sun/shadows sculpt them!
        if (typeof mat.emissiveIntensity === 'number' && mat.emissiveIntensity > 0.45) {
          mat.emissiveIntensity = isDay
            ? Math.min(0.35, mat.emissiveIntensity * 0.32)
            : 0.48 + (mat.emissiveIntensity - 0.45) * 0.28;
        }
        // Auto-apply subtle PBR bump grain onto large untextured arena floors/platforms/rinks!
        if (!mat.bumpMap && fallbackPbr?.bumpMap && obj.geometry?.parameters) {
          const gp = obj.geometry.parameters;
          const isLargeFloor =
            (gp.width >= 6 && gp.depth >= 6) ||
            (gp.radiusTop >= 4 && gp.height <= 2.5);
          if (isLargeFloor) {
            mat.bumpMap = fallbackPbr.bumpMap;
            mat.bumpScale = 0.065;
            if (!mat.map && fallbackPbr.map && (env === 'alpine_snow' || env === 'boxing_arena' || env === 'volcano_caldera')) {
              mat.map = fallbackPbr.map;
            }
            mat.needsUpdate = true;
          }
        }
      }
    });
  }

  _disposeLiveJumbotron() {
    if (this._liveJumbo?.tex) {
      try { this._liveJumbo.tex.dispose(); } catch (_) {}
    }
    this._liveJumbo = null;
  }

  _createLiveJumbotron(title, accentHex) {
    if (typeof document === 'undefined') return null;
    this._disposeLiveJumbotron();
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 176;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._liveJumbo = {
      canvas: c,
      ctx,
      tex,
      title: String(title || 'CHAOS VERSE'),
      accentHex: accentHex || '#00e5ff',
      frame: 0
    };
    this._redrawLiveJumbotron(null, null, false);
    return tex;
  }

  _redrawLiveJumbotron(timeLeft = null, leader = null, isUrgent = false) {
    const j = this._liveJumbo;
    if (!j || !j.ctx) return;
    j.frame = (j.frame + 1) % 60;
    const { ctx, title, accentHex } = j;
    const W = 768;
    const H = 176;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, isUrgent ? '#220612' : '#070c20');
    grad.addColorStop(0.5, isUrgent ? '#3b0b1e' : '#131f42');
    grad.addColorStop(1, isUrgent ? '#220612' : '#070c20');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Crisp LED dot/scanline matrix
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);

    // Bezel frame
    const bezelCol = isUrgent ? '#ff2a54' : accentHex;
    ctx.strokeStyle = bezelCol;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, W - 12, H - 12);

    // Animated side equalizer bars
    ctx.fillStyle = bezelCol;
    for (let b = 0; b < 5; b++) {
      const h = 22 + Math.abs(Math.sin(j.frame * 0.45 + b * 1.15)) * 74;
      ctx.fillRect(24 + b * 14, H - 24 - h, 8, h);
      ctx.fillRect(W - 32 - b * 14, H - 24 - h, 8, h);
    }

    // Top row: Game Title + Round Pill
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 38px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    const roundBadge =
      this.totalRounds > 1
        ? this.currentRound >= this.totalRounds
          ? `  ·  FINAL ROUND (1.5×)`
          : `  ·  R${this.currentRound}/${this.totalRounds}`
        : '';
    ctx.fillText(`${title}${roundBadge}`.slice(0, 34), W / 2, 56);

    // Bottom Broadcast Ticker: Live Leader + Live Countdown Clock
    if (leader || typeof timeLeft === 'number') {
      ctx.font = '900 26px system-ui, -apple-system, sans-serif';
      const leadText = leader ? `👑 ${String(leader.name || '').toUpperCase()} (${leader.val})` : '★ LIVE CHAMPIONSHIP ★';
      const clockText = typeof timeLeft === 'number' ? `  ·  ⏱ ${Math.max(0, timeLeft).toFixed(1)}s` : '';
      ctx.fillStyle = isUrgent ? '#ff6b8b' : (leader?.hex || '#ffe600');
      ctx.fillText(`${leadText}${clockText}`, W / 2, 124);
    } else {
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = accentHex;
      ctx.fillText('★ CHAOS VERSE LIVE CHAMPIONSHIP STADIUM ★', W / 2, 124);
    }

    j.tex.needsUpdate = true;
  }

  _makeJumbotronTexture(title, accentHex) {
    return this._createLiveJumbotron(title, accentHex);
  }

  _buildStadiumBackdrop(radius, pal) {
    const group = new THREE.Group();
    const env = this._getEnvPreset();
    const isDay = ['sunny_island', 'sports_day', 'alpine_snow', 'sky_clouds'].includes(env);
    const isOutdoorNatural = ['sunny_island', 'alpine_snow', 'volcano_caldera', 'sky_clouds'].includes(env);

    // Open-Front Amphitheater / Natural Horizon Diorama:
    // ALL structures, clouds, islands, grandstands & spectators sit strictly along the BACK & SIDES (z <= 0)
    // so NOTHING can EVER clip in front of low or angled mini-game cameras on the +Z side!

    // 1. Bright Festival Grandstands OR Championship Arena Arch (styled by game environment — zero generic dark-box look!)
    const standStepMat = new THREE.MeshStandardMaterial({
      color: isDay ? 0xf8fafc : env === 'volcano_caldera' ? 0x2c1b18 : 0x1e293b,
      roughness: 0.48,
      metalness: isDay ? 0.06 : 0.35
    });
    const standTrimCol =
      env === 'sunny_island'
        ? 0xf59e0b
        : env === 'sports_day'
        ? 0xef4444
        : env === 'alpine_snow'
        ? 0x38bdf8
        : env === 'volcano_caldera'
        ? 0xff5500
        : pal.rim;
    const standTrimMat = new THREE.MeshPhysicalMaterial({
      color: standTrimCol,
      emissive: isDay ? 0x000000 : standTrimCol,
      emissiveIntensity: isDay ? 0 : 0.4,
      roughness: 0.25,
      clearcoat: 0.7
    });

    if (!isOutdoorNatural || env === 'sports_day' || env === 'sunny_island') {
      // Sculpted Mario Party 3-Tiered Amphitheater Grandstands + Glossy Cheering Toy Crowd!
      const tierCount = env === 'sunny_island' ? 2 : 3;
      for (let tier = 0; tier < tierCount; tier++) {
        const tr = radius + 1.8 + tier * 1.4;
        const ty = -1.6 + tier * 0.95;
        const bench = new THREE.Mesh(new THREE.TorusGeometry(tr, 0.56, 8, 36, Math.PI), standStepMat);
        bench.rotation.x = -Math.PI / 2;
        bench.position.y = ty;
        bench.receiveShadow = true;
        const rail = new THREE.Mesh(new THREE.TorusGeometry(tr - 0.36, 0.09, 8, 36, Math.PI), standTrimMat);
        rail.rotation.x = -Math.PI / 2;
        rail.position.y = ty + 0.52;
        group.add(bench, rail);
      }

      // 30 Glossy Molded Toy Spectators (body + head + cute cap!) cheering across the grandstands!
      const crowdColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7, 0xf97316];
      const bodyGeo = new THREE.CylinderGeometry(0.24, 0.3, 0.56, 10);
      const headGeo = new THREE.SphereGeometry(0.25, 12, 10);
      const capGeo = new THREE.SphereGeometry(0.26, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xfde68a, roughness: 0.32, clearcoat: 0.45 });
      for (let tier = 0; tier < 2; tier++) {
        const count = 15;
        const tr = radius + 1.8 + tier * 1.4;
        const baseY = -1.0 + tier * 0.95;
        for (let i = 0; i < count; i++) {
          const ang = -Math.PI * 0.94 + (i / (count - 1)) * (Math.PI * 0.88);
          const col = crowdColors[(i + tier * 3) % crowdColors.length];
          const fanMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 0.72 });
          const fan = new THREE.Group();
          const body = new THREE.Mesh(bodyGeo, fanMat);
          body.position.y = 0.28;
          const head = new THREE.Mesh(headGeo, skinMat);
          head.position.y = 0.72;
          const cap = new THREE.Mesh(capGeo, fanMat);
          cap.position.y = 0.76;
          fan.add(body, head, cap);
          fan.position.set(Math.cos(ang) * tr, baseY, Math.sin(ang) * tr);
          group.add(fan);
          this._crowdOrbs.push({ mesh: fan, baseY, speed: 3.4 + ((i + tier) % 5) * 0.65, phase: i * 0.55 + tier });
        }
      }
    }

    // 2. Overhead Jumbotron Scoreboard Arch on Sports / Boxing / Arcade Arenas (clean open sky on Island/Volcano/Sky!)
    if (['sports_day', 'boxing_arena', 'arcade_neon'].includes(env)) {
      const archMat = new THREE.MeshPhysicalMaterial({
        color: isDay ? 0xe2e8f0 : 0x1e293b,
        roughness: 0.3,
        metalness: isDay ? 0.22 : 0.72,
        clearcoat: 0.5
      });
      const archSpan = Math.min(20, radius * 1.15);
      const archZ = -radius * 0.95;
      const archL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10.6, 0.7), archMat);
      archL.position.set(-archSpan / 2, 3.4, archZ);
      const archR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10.6, 0.7), archMat);
      archR.position.set(archSpan / 2, 3.4, archZ);
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 1.3, 2.3, 0.9), archMat);
      archTop.position.set(0, 9.1, archZ);
      const archStrip = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 0.7, 0.26, 1.0), standTrimMat);
      archStrip.position.set(0, 7.85, archZ);
      group.add(archL, archR, archTop, archStrip);

      const jumboTitle = this.gameMeta ? `${this.gameMeta.icon} ${this.gameMeta.shortName.toUpperCase()}` : 'CHAOS VERSE';
      const jumboTex = this._makeJumbotronTexture(jumboTitle, this.gameMeta?.color || '#00e5ff');
      if (jumboTex) {
        const ledScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(archSpan * 0.88, 1.92),
          new THREE.MeshBasicMaterial({ map: jumboTex })
        );
        ledScreen.position.set(0, 9.1, archZ + 0.48);
        group.add(ledScreen);
      }
    } else {
      // Sleek Floating Sky-Broadcast Jumbotron strictly behind outdoor arenas (zero camera occlusion!)
      const archSpan = Math.min(18, radius * 1.05);
      const archZ = -radius * 0.98;
      const jumboTitle = this.gameMeta ? `${this.gameMeta.icon} ${this.gameMeta.shortName.toUpperCase()}` : 'CHAOS VERSE';
      const jumboTex = this._makeJumbotronTexture(jumboTitle, this.gameMeta?.color || '#00e5ff');
      if (jumboTex) {
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(archSpan * 0.92, 2.2, 0.48),
          new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.65, clearcoat: 0.6 })
        );
        frame.position.set(0, 9.6, archZ);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(archSpan * 0.94, 0.22, 0.56), standTrimMat);
        trim.position.set(0, 8.45, archZ);
        const ledScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(archSpan * 0.86, 1.88),
          new THREE.MeshBasicMaterial({ map: jumboTex })
        );
        ledScreen.position.set(0, 9.6, archZ + 0.27);
        group.add(frame, trim, ledScreen);
      }
    }

    // 3. Soft Volumetric Spotlights on Indoor/Night Arenas ONLY (kept subtle & classy!)
    if (!isDay) {
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.55 });
      const lampMat = new THREE.MeshStandardMaterial({ color: pal.accent || pal.rim, emissive: pal.accent || pal.rim, emissiveIntensity: 1.4 });
      const beamMat = new THREE.MeshBasicMaterial({
        color: pal.accent || pal.rim,
        transparent: true,
        opacity: 0.065,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      for (let i = 0; i < 4; i++) {
        const ang = -Math.PI * 0.88 + (i / 3) * (Math.PI * 0.76);
        const x = Math.cos(ang) * (radius + 1.2);
        const z = Math.sin(ang) * (radius + 1.2);
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 8.8, 8), towerMat);
        tower.position.set(x, 2.2, z);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), lampMat);
        lamp.position.set(x, 6.8, z);
        group.add(tower, lamp);
        if (i === 1 || i === 2) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(3.0, 10.5, 14, 1, true), beamMat);
          cone.position.set(x * 0.78, 3.8, z * 0.78);
          cone.lookAt(0, 0, 0);
          cone.rotateX(-Math.PI / 2);
          group.add(cone);
          this._floodlights.push({ cone, baseRotZ: cone.rotation.z, phase: i * 1.6 });
        }
      }
    }

    // 4. Sculpted Fluffy 3D Nintendo Clouds Drifting Across Bright Daylight Skies (strictly z < -10!)
    if (isDay) {
      const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 });
      for (let c = 0; c < 7; c++) {
        const ca = -Math.PI * 0.92 + (c / 6) * (Math.PI * 0.84);
        const cr = radius + 16 + (c % 2) * 8;
        const cy = 9.5 + (c % 3) * 3.2;
        const cloud = new THREE.Group();
        const puffs = [
          [0, 0, 0, 2.1],
          [-1.7, -0.35, 0.2, 1.5],
          [1.8, -0.25, -0.1, 1.6],
          [0.5, 0.75, 0.3, 1.35]
        ];
        puffs.forEach(([px, py, pz, pr]) => {
          const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
          m.scale.set(1.2, 0.82, 0.95);
          m.position.set(px, py, pz);
          cloud.add(m);
        });
        cloud.position.set(Math.cos(ca) * cr, cy, Math.sin(ca) * cr);
        group.add(cloud);
        this._stadiumSparks.push({ mesh: cloud, baseY: cy, speed: 0.55 + (c % 3) * 0.2, phase: c * 1.1 });
      }
    }

    // 5. Festive Shaded Bunting Pennant Flags strictly along the back horizon (z <= 0)
    if (env === 'sunny_island' || env === 'sports_day') {
      const flagCols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xf97316];
      for (let f = 0; f < 11; f++) {
        const fa = -Math.PI * 0.9 + (f / 10) * (Math.PI * 0.8);
        const flag = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 0.95, 3),
          new THREE.MeshStandardMaterial({ color: flagCols[f % flagCols.length], roughness: 0.45 })
        );
        flag.rotation.x = Math.PI;
        flag.position.set(Math.cos(fa) * (radius + 2.4), 5.6, Math.sin(fa) * (radius + 2.4));
        group.add(flag);
      }
    }

    // 6. Sculpted Grounded Surrounding 3D Diorama Islands / Mountains / Landmarks rising out of the animated shader floor!
    const rockPbr = getPBRTextures(env === 'volcano_caldera' ? 'volcano' : 'stone', { repeat: 2 });
    const envLand = {
      sunny_island: { land: 0x34b54a, rock: 0xd9a066, prop: 'palm' },
      sports_day: { land: 0x22c55e, rock: 0x94a3b8, prop: 'pine' },
      alpine_snow: { land: 0xf8fafc, rock: 0x64748b, prop: 'pine' },
      volcano_caldera: { land: 0x292524, rock: 0x44403c, prop: 'volcano' },
      sky_clouds: { land: 0xfef3c7, rock: 0xf59e0b, prop: 'pillar' },
      boxing_arena: { land: 0x334155, rock: 0x1e293b, prop: 'tower' },
      spooky_manor: { land: 0x3b0764, rock: 0x4c1d95, prop: 'spooky' },
      arcade_neon: { land: 0x1e293b, rock: 0x0f172a, prop: 'tower' }
    }[env] || { land: 0x34b54a, rock: 0xd9a066, prop: 'palm' };

    const landMat = new THREE.MeshStandardMaterial({ color: envLand.land, roughness: 0.62 });
    const rockMat = new THREE.MeshStandardMaterial({
      map: rockPbr?.map || null,
      bumpMap: rockPbr?.bumpMap || null,
      bumpScale: 0.08,
      color: envLand.rock,
      roughness: 0.78
    });
    const leafMat = new THREE.MeshStandardMaterial({ color: env === 'alpine_snow' ? 0x0f766e : 0x22c55e, roughness: 0.52 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.85 });

    for (let k = 0; k < 7; k++) {
      const ka = -Math.PI * 0.96 + (k / 6) * (Math.PI * 0.92);
      const dist = radius + 12.5 + (k % 2) * 5.2;
      const ix = Math.cos(ka) * dist;
      const iz = Math.sin(ka) * dist;
      const isle = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 6.8, 4.8, 10), rockMat);
      base.position.y = -2.6;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.0, 0.95, 10), landMat);
      cap.position.y = -0.1;
      isle.add(base, cap);

      if (envLand.prop === 'palm') {
        // Real Sculpted Multi-Frond Tropical Palm Tree!
        const lean = k % 2 === 0 ? 0.16 : -0.16;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 4.6, 8), trunkMat);
        trunk.position.y = 2.2;
        trunk.rotation.z = lean;
        isle.add(trunk);
        const topX = -Math.sin(lean) * 4.4;
        const topY = 4.4;
        for (let fr = 0; fr < 6; fr++) {
          const fa = (fr / 6) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.8, 5), leafMat);
          frond.scale.set(0.6, 1, 0.22);
          frond.position.set(topX + Math.cos(fa) * 1.15, topY - 0.1, Math.sin(fa) * 1.15);
          frond.rotation.z = -Math.cos(fa) * 1.15;
          frond.rotation.x = Math.sin(fa) * 1.15;
          isle.add(frond);
        }
      } else if (envLand.prop === 'pine') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.8, 8), trunkMat);
        trunk.position.y = 0.9;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.8, 8), leafMat);
        c1.position.y = 2.4;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.4, 8), leafMat);
        c2.position.y = 3.8;
        const c3 = new THREE.Mesh(
          new THREE.ConeGeometry(1.15, 1.9, 8),
          new THREE.MeshStandardMaterial({ color: env === 'alpine_snow' ? 0xffffff : 0x16a34a, roughness: 0.4 })
        );
        c3.position.y = 4.9;
        isle.add(trunk, c1, c2, c3);
      } else if (envLand.prop === 'volcano') {
        const crag = new THREE.Mesh(new THREE.ConeGeometry(2.8, 7.2, 7), rockMat);
        crag.position.y = 3.4;
        const glow = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 1.1, 0.4, 8),
          new THREE.MeshBasicMaterial({ color: 0xff5500 })
        );
        glow.position.y = 6.9;
        isle.add(crag, glow);
      } else if (envLand.prop === 'pillar') {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.85, 5.6, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 }));
        col.position.y = 2.8;
        const capital = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 1.9), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.5 }));
        capital.position.y = 5.75;
        isle.add(col, capital);
      } else {
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(1.9, 5.8, 6),
          new THREE.MeshStandardMaterial({ color: envLand.rock, emissive: pal.rim, emissiveIntensity: 0.22, roughness: 0.45 })
        );
        spire.position.y = 3.0;
        isle.add(spire);
      }
      isle.position.set(ix, -0.4, iz);
      group.add(isle);
    }

    this.scene.minigameGroup.add(group);
    return group;
  }

  _createDropShadow(radius = 0.95) {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 18),
      new THREE.MeshBasicMaterial({ color: 0x050814, transparent: true, opacity: 0.46, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.04;
    this.scene.minigameGroup.add(mesh);
    return mesh;
  }

  _syncDropShadow(shadow, x, z, jumpH = 0, floorY = 0.05) {
    if (!shadow) return;
    shadow.position.set(x, floorY, z);
    const scale = Math.max(0.4, 1 - jumpH * 0.14);
    shadow.scale.setScalar(scale);
    shadow.material.opacity = Math.max(0.14, 0.46 - jumpH * 0.08);
  }

  // ==================== INPUT ROUTING ====================
  setRemoteInput({ dx, dy, actionHeld, slot }) {
    const s = Number.isInteger(slot) ? slot : this.currentPilot?.id ?? 0;
    if (this.remoteInputs[s]) {
      if (typeof dx === 'number') this.remoteInputs[s].dx = dx;
      if (typeof dy === 'number') this.remoteInputs[s].dy = dy;
      if (typeof actionHeld === 'boolean') this.remoteInputs[s].actionHeld = actionHeld;
    }
  }

  triggerRemoteAction(slot = null) {
    if (!this.active) return;
    const s = Number.isInteger(slot) ? slot : this.currentPilot?.id ?? 0;
    if (this.remoteInputs[s]) this.remoteInputs[s].dashPressed = true;
  }

  triggerRemotePad(keyStr, slot = null) {
    if (!this.active) return;
    const s = Number.isInteger(slot) ? slot : this.currentPilot?.id ?? 0;
    if (this.padAnswerHandler) this.padAnswerHandler(s, Number(keyStr) - 1);
  }

  _bindInputs() {
    if (typeof window === 'undefined') return;

    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        this.keys.add(e.code);
        const p0 = this.localHumans[0]?.id ?? 0;
        if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'KeyE') {
          if (this.remoteInputs[p0]) this.remoteInputs[p0].dashPressed = true;
        }
        if (['1', '2', '3', '4'].includes(e.key) && this.padAnswerHandler) {
          this.padAnswerHandler(p0, Number(e.key) - 1);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Pointer raycast onto y = 0 3D arena floor for mouse steer/aim/action
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPt = new THREE.Vector3();

    const updatePointer = (e) => {
      if (!this.active || !this.scene?.camera || !this.scene?.renderer) return;
      if (e.target?.closest?.('#touch-mg-pad')) return;
      const rect = this.scene.renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, this.scene.camera);
      if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
        this.pointerWorld = { x: hitPt.x, z: hitPt.z };
      }
    };

    window.addEventListener('pointermove', updatePointer);
    window.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      if (e.target.closest('button, #touch-mg-pad')) return;
      this.pointerDown = true;
      updatePointer(e);
      const p0 = this.localHumans[0]?.id ?? 0;
      if (this.remoteInputs[p0]) this.remoteInputs[p0].dashPressed = true;
    });
    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
    });

    // 4-Controller Xbox / Standard Gamepad support inside all 16 3D Mini-Games!
    gamepad.onEvent((evt) => {
      if (!this.active || evt.type !== 'press') return;
      const padSlot = evt.padIndex ?? 0;
      const pilot = this.localHumans[padSlot] || this.localHumans[0];
      if (!pilot) return;
      if (this.padAnswerHandler) {
        const triviaMap = { X: 0, Y: 1, A: 2, B: 3 };
        if (triviaMap[evt.button] != null) this.padAnswerHandler(pilot.id, triviaMap[evt.button]);
      } else if (evt.button === 'A' || evt.button === 'RT' || evt.button === 'X') {
        if (this.remoteInputs[pilot.id]) this.remoteInputs[pilot.id].dashPressed = true;
      }
    });
  }

  areTeammates(a, b) {
    if (!this.teamMode) return false;
    const ia = typeof a === 'number' ? a : (a?.idx ?? a?.id);
    const ib = typeof b === 'number' ? b : (b?.idx ?? b?.id);
    if (ia == null || ib == null || ia === ib) return false;
    const pa = this.allPilots?.[ia];
    const pb = this.allPilots?.[ib];
    const ta = pa?.teamId ?? (ia < 2 ? 0 : 1);
    const tb = pb?.teamId ?? (ib < 2 ? 0 : 1);
    return ta === tb;
  }

  // ==================== LAUNCH & PRACTICE ====================
  start(gameId, allPlayers, localHumans, onSubmit, biome = 'tropical', teamMode = false) {
    this.practiceMode = false;
    this.teamMode = Boolean(teamMode);
    this.onPracticeExit = null;
    this.biome = biome || 'tropical';
    this._launch3DShowdown(gameId, allPlayers, localHumans, onSubmit);
  }

  startPractice(gameId, pilotOrRoster, onExit, biome = 'tropical') {
    this.practiceMode = true;
    this.teamMode = false;
    this.practiceEnded = false;
    this.onPracticeExit = onExit;
    this.biome = biome || 'tropical';

    let practiceRoster;
    let humans;
    if (Array.isArray(pilotOrRoster) && pilotOrRoster.length > 0) {
      practiceRoster = pilotOrRoster.map((p, idx) => ({
        ...p,
        id: idx,
        shape: p.shape || 'valkyrie',
        color: p.color || 0xff2a54,
        hex: p.hex || '#ff2a54',
        isBot: Boolean(p.isBot)
      }));
      humans = practiceRoster.filter((p) => !p.isBot);
      if (humans.length === 0) {
        practiceRoster[0].isBot = false;
        humans = [practiceRoster[0]];
      }
    } else {
      const pilot = pilotOrRoster || { name: 'NOVA', shape: 'valkyrie', color: 0xff2a54, hex: '#ff2a54' };
      practiceRoster = [
        { ...pilot, id: 0, shape: pilot.shape || 'valkyrie', color: pilot.color || 0xff2a54, hex: pilot.hex || '#ff2a54', isBot: false },
        { id: 1, name: 'CYBER-X', shape: 'sentinel', color: 0x00e5ff, hex: '#00e5ff', isBot: true },
        { id: 2, name: 'VOLT', shape: 'striker', color: 0xffe600, hex: '#ffe600', isBot: true },
        { id: 3, name: 'VEX', shape: 'phantom', color: 0xbd00ff, hex: '#bd00ff', isBot: true }
      ];
      humans = [practiceRoster[0]];
    }
    this._lastPracticeRoster = practiceRoster;
    this._launch3DShowdown(gameId, practiceRoster, humans, null);
  }

  _launch3DShowdown(gameId, allPlayers, localHumans, onSubmit) {
    if (this._roundBreakTimer) {
      clearTimeout(this._roundBreakTimer);
      this._roundBreakTimer = null;
    }
    this.active = true;
    this.practiceEnded = false;
    this.gameMeta = MINIGAME_ROSTER.find((g) => g.id === gameId) || MINIGAME_ROSTER[0];
    this.allPilots = (allPlayers || []).map((p) => ({ ...p }));
    this.localHumans = (localHumans || []).map((p) => ({ ...p }));
    this.currentPilot = this.localHumans[0] || this.allPilots[0] || null;
    this.onSubmit = onSubmit;

    // Best-of-3 Multi-Round Escalating Heats for fast-burst knockout/race/sports games!
    this.totalRounds = this.multiRoundEnabled && MULTI_ROUND_GAMES.has(this.gameMeta.id) ? 3 : 1;
    this.currentRound = 1;
    this._roundScoreTotals = new Map(this.allPilots.map((p) => [p.id, 0]));
    this._roundWins = new Map(this.allPilots.map((p) => [p.id, 0]));
    this._hurryHostCalled = false;

    this.dom.modal.classList.remove('hidden');
    this.dom.resultsArea.classList.add('hidden');
    this.dom.playArea.classList.remove('hidden');
    this.dom.title.textContent = `${this.gameMeta.icon} ${this.gameMeta.title}`;
    this.dom.title.style.color = this.gameMeta.color;
    this.dom.subtitle.textContent = this.gameMeta.subtitle;
    this.dom.feedback.textContent = '';
    this.dom.practiceControls?.classList.toggle('hidden', !this.practiceMode);

    if (this.localHumans.length === 0) {
      this.dom.activePilot.textContent = 'Live 4-Bot 3D Arena Battle!';
    } else if (this.localHumans.length === 1) {
      this.dom.activePilot.textContent = `${this.localHumans[0].name}: Xbox Stick / Phone Controller / WASD · ${this.gameMeta.actionLabel}`;
    } else {
      const hints = ['Xbox #1 / Phone #1 / WASD', 'Xbox #2 / Phone #2', 'Xbox #3 / Phone #3', 'Xbox #4 / Phone #4'];
      this.dom.activePilot.textContent = this.localHumans.map((p, i) => `${p.name} (${hints[i] || 'Pad'})`).join('  ·  ');
    }

    this._initRoundRunner();

    // Host PIP Live Broadcast Intro (now speaks in Arcade Quick-Play, Party Cups, AND Board Showdowns!)
    if (this.onHostSpeak) {
      const roundIntro = this.totalRounds > 1 ? ` Best of ${this.totalRounds} escalating rounds!` : '';
      const shortSub = String(this.gameMeta.subtitle || '').split('—')[0].trim();
      this.onHostSpeak(
        `SHOWTIME! Welcome to ${this.gameMeta.title}! ${shortSub}.${roundIntro}`,
        'hype',
        3800
      );
    }
  }

  _initRoundRunner() {
    this._disposeLiveJumbotron();
    this.keys.clear();
    this.pointerWorld = null;
    this.pointerDown = false;
    this.padAnswerHandler = null;
    this._popups = [];
    this._beams = [];
    this._dustPuffs = [];
    this._debris = [];
    this._crowdOrbs = [];
    this._floodlights = [];
    this._stadiumSparks = [];
    this._playerRings = new Map();
    this._playerTags = new Map();
    this._pilotPhysState = new Map();
    this._activeActors = new Map();
    this._arenaCrates = [];
    this._crateSpawnTimer = 2.8;
    this._slowMoTimer = 0;
    this._slowMoCooldown = 0;
    this._slowMoFocus = null;
    this._urgentMode = false;
    this._feverShown = false;
    this._lastUrgentSec = 99;
    this._hitStopTimer = 0;
    this.allPilots?.forEach((p) => {
      const pv = this.scene?.playerVisuals?.[p.id];
      if (pv?.chassis) pv.chassis.rotation.set(0, 0, 0);
    });
    this.remoteInputs.forEach((r) => {
      r.dx = 0; r.dy = 0; r.actionHeld = false; r.dashPressed = false;
    });

    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.triviaDeck?.classList.remove('rhythm-bar');
    this.dom.signalBanner?.classList.add('hidden');
    this.dom.timer?.classList?.remove('urgent');

    const roundPrefix =
      this.totalRounds > 1
        ? this.currentRound === this.totalRounds
          ? `🔥 FINAL ROUND ${this.currentRound}/${this.totalRounds} (1.5×) · `
          : `🔁 ROUND ${this.currentRound}/${this.totalRounds} · `
        : '';
    this.dom.badge.textContent = `${roundPrefix}${
      this.practiceMode ? `3D QUICK-PLAY · ${this.gameMeta.badge}` : `LIVE 3D SHOWDOWN · ${this.gameMeta.badge}`
    }`;

    this.phoneMeta = {
      id: this.gameMeta.id,
      title: this.gameMeta.title,
      shortName: this.gameMeta.shortName,
      icon: this.gameMeta.icon,
      color: this.gameMeta.color,
      controlMode: this.gameMeta.controlMode || 'STICK',
      actionLabel: this.gameMeta.actionLabel || '⚡ ACTION',
      practiceMode: this.practiceMode,
      practiceEnded: false,
      practiceSummary: '',
      round: this.currentRound,
      totalRounds: this.totalRounds,
      trivia: null,
      signal: null,
      signalLabel: null
    };
    this.onPhoneMetaChange?.(this.phoneMeta);

    const runner = ALL_GAMES[this.gameMeta.id] || ALL_GAMES.BUMPER_BRAWL;
    runner(this);
    // Apply authentic Mario Party / LEGO Party 3D Sky + Animated Shader Environment tailored to THIS mini-game!
    this.scene.setMinigameEnvironment?.(this._getEnvPreset(this.gameMeta.id));
    if (this.currentRound === 1) {
      this.dom.title?.closest?.('.mg-3d-title-card')?.classList?.remove('compact');
    }
    // Auto-equip signature 3D held gear, boards & vehicles across all themed mini-games!
    const gid = this.gameMeta.id;
    const GEAR_BY_GAME = {
      WHACK_A_BOT: 'mallet',
      CRATE_SMASH: 'mallet',
      HAMMER_SWING: 'mallet',
      BOXING_RING: 'gloves',
      SUMO_BLADE: 'sword',
      HOVER_RACE: 'kart',
      SKATE_HALFPIPE: 'skateboard',
      TIDAL_SURF: 'surfboard',
      RIVER_RAFTING: 'raft',
      JETPACK_HOOPS: 'jetpack',
      RING_DIVE: 'jetpack',
      LIGHTNING_SNAKE: 'lightcycle',
      TANK_ARENA: 'tank',
      TREASURE_FISHING: 'fishing_rod',
      ARCHERY_RANGE: 'bow',
      MINI_GOLF: 'golf_club',
      GHOST_FLASHLIGHT: 'flashlight',
      CYBER_HOCKEY: 'hockey_stick'
    };
    if (GEAR_BY_GAME[gid]) {
      this.allPilots.forEach((p) => this._equipHeroGear(p.id, GEAR_BY_GAME[gid]));
    }
    this._enhanceStageShadows();
  }

  _humanSeatOf(pilotId) {
    return this.localHumans.findIndex((h) => h.id === pilotId);
  }

  _readHumanVector3D(pilotId, seatIdx, ent) {
    let dx = 0;
    let dz = 0;

    if (seatIdx === 0) {
      if (this.keys.has('KeyA') || (this.localHumans.length === 1 && this.keys.has('ArrowLeft'))) dx -= 1;
      if (this.keys.has('KeyD') || (this.localHumans.length === 1 && this.keys.has('ArrowRight'))) dx += 1;
      if (this.keys.has('KeyW') || (this.localHumans.length === 1 && this.keys.has('ArrowUp'))) dz -= 1;
      if (this.keys.has('KeyS') || (this.localHumans.length === 1 && this.keys.has('ArrowDown'))) dz += 1;
    } else if (seatIdx === 1) {
      if (this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('ArrowRight')) dx += 1;
      if (this.keys.has('ArrowUp')) dz -= 1;
      if (this.keys.has('ArrowDown')) dz += 1;
    } else if (seatIdx === 2) {
      if (this.keys.has('KeyJ')) dx -= 1;
      if (this.keys.has('KeyL')) dx += 1;
      if (this.keys.has('KeyI')) dz -= 1;
      if (this.keys.has('KeyK')) dz += 1;
    }

    // Xbox Gamepad left stick + D-pad
    const gp = gamepad.getPadState(seatIdx);
    if (gp) {
      if (Math.abs(gp.lx) > 0.14) dx += gp.lx;
      if (Math.abs(gp.ly) > 0.14) dz += gp.ly;
      if (gp.dpadX) dx += gp.dpadX;
      if (gp.dpadY) dz += gp.dpadY;
    }

    // Phone Controller virtual analog joystick
    const rem = this.remoteInputs[pilotId];
    if (rem && (Math.abs(rem.dx) > 0.08 || Math.abs(rem.dy) > 0.08)) {
      dx += rem.dx;
      dz += rem.dy;
    }

    // Mouse steering fallback for single-player PC testing
    if (seatIdx === 0 && dx === 0 && dz === 0 && this.pointerDown && this.pointerWorld && ent) {
      const mx = this.pointerWorld.x - ent.x;
      const mz = this.pointerWorld.z - ent.z;
      const dist = Math.hypot(mx, mz);
      if (dist > 0.45) {
        dx = mx / dist;
        dz = mz / dist;
      }
    }

    const len = Math.hypot(dx, dz);
    if (len > 1) {
      dx /= len;
      dz /= len;
    }
    return { dx, dz };
  }

  _isActionHeld(pilotId, seatIdx) {
    const rem = this.remoteInputs[pilotId];
    if (rem?.actionHeld) return true;
    const gp = gamepad.getPadState(seatIdx);
    if (gp?.aHeld) return true;
    if (seatIdx === 0) return this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.pointerDown;
    if (seatIdx === 1) return this.keys.has('ArrowUp') || this.keys.has('Enter');
    if (seatIdx === 2) return this.keys.has('KeyI');
    return false;
  }

  _consumeDash(pilotId) {
    const rem = this.remoteInputs[pilotId];
    if (rem?.dashPressed) {
      rem.dashPressed = false;
      const gid = this.gameMeta?.id;
      const actType =
        gid === 'WHACK_A_BOT' || gid === 'CRATE_SMASH'
          ? 'swing'
          : gid === 'BOXING_RING'
          ? 'punch'
          : gid === 'SUMO_BLADE'
          ? 'spin'
          : 'shove';
      this._triggerHeroAction(pilotId, actType);
      return true;
    }
    return false;
  }

  _makePlayerTagTexture(slotIdx, name, hexColor) {
    if (typeof document === 'undefined') return null;
    const key = `ptag:${slotIdx}:${name}:${hexColor}`;
    if (this._texCache.has(key)) return this._texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(8, 12, 28, 0.86)';
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 8, 228, 54, 27);
    ctx.fill();
    ctx.stroke();
    // Crisp Smash/Mario Party downward pointer triangle
    ctx.fillStyle = hexColor;
    ctx.beginPath();
    ctx.moveTo(114, 66);
    ctx.lineTo(142, 66);
    ctx.lineTo(128, 86);
    ctx.closePath();
    ctx.fill();
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`P${slotIdx + 1} ${String(name || '').slice(0, 7)}`, 128, 36);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._texCache.set(key, tex);
    return tex;
  }

  _startWith3DCountdown(tickFn, syncStartFn = null) {
    const isFollowupRound = this.totalRounds > 1 && this.currentRound > 1;
    let cd = isFollowupRound ? 1.65 : 2.4;
    let lastShown = 4;
    if (syncStartFn) syncStartFn();
    // Pull distant top-down Flash cameras 20% closer & lower for bold, intimate Mario/LEGO Party framing!
    if (this.scene.minigameCamera?.pos) {
      const cp = this.scene.minigameCamera.pos;
      if (cp.y >= 16.5 && cp.z >= 16.5) {
        cp.y *= 0.8;
        cp.z *= 0.85;
      }
    }
    const targetCamPos = this.scene.minigameCamera?.pos?.clone() || null;

    // Wrap scene.triggerShake temporarily so heavy knockouts trigger a punchy 42ms Triple-A Hit-Stop!
    if (this.scene && !this._origTriggerShake && typeof this.scene.triggerShake === 'function') {
      this._origTriggerShake = this.scene.triggerShake.bind(this.scene);
      this.scene.triggerShake = (intensity, duration) => {
        this._origTriggerShake(intensity, duration);
        if (this.active && intensity >= 0.4) {
          this._hitStopTimer = Math.max(this._hitStopTimer, 0.042);
        }
        if (this.active && intensity >= 0.22) {
          const dur = Math.min(200, Math.round(65 + intensity * 110));
          const str = Math.min(0.9, intensity * 0.78);
          const wk = Math.min(0.75, intensity * 0.58);
          for (let s = 0; s < Math.max(1, gamepad.connectedCount || 1); s++) {
            gamepad.rumble(dur, str, wk, s);
          }
        }
      };
    }

    const mode = this.gameMeta?.controlMode || 'STICK';
    const actLbl = this.gameMeta?.actionLabel || 'ACTION';
    const ctrlHint =
      mode === 'TRIVIA'
        ? `🎮 4-PAD / X·Y·A·B / 1–4`
        : mode === 'JUMP'
        ? `⚡ TAP [A] / SPACE / PHONE PAD: ${actLbl}`
        : mode === 'SPRINT'
        ? `🟢 HOLD [A] / PHONE PAD ON GREEN`
        : mode === 'DRAW'
        ? `🤠 WAIT FOR DRAW — THEN TAP [A]!`
        : `🕹️ MOVE + [A] ${actLbl}`;

    // Nintendo-Style Pre-Minigame Briefing & Ready-Up Phase (Round 1 only; skipped automatically in headless tests or Fast-Start mode!)
    let briefingActive = Boolean(
      this.currentRound === 1 && this.dom.briefingCard && this.localHumans.length > 0 && !this.skipBriefing
    );
    let briefingTimer = 6.5;
    let briefingClock = 0;
    const readySet = new Set();
    const renderBriefingPlayers = () => {
      if (!this.dom.briefingPlayers) return;
      this.dom.briefingPlayers.innerHTML = this.allPilots
        .map((p) => {
          const isReady = p.isBot || readySet.has(p.id);
          return `
            <div class="mg-ready-chip ${isReady ? 'is-ready' : ''}">
              <div class="mg-ready-name" style="color:${p.hex}">${p.name}</div>
              <div class="mg-ready-state">${p.isBot ? '🤖 READY' : isReady ? '✅ READY!' : '⏳ TAP A'}</div>
            </div>`;
        })
        .join('');
    };

    const endBriefing = () => {
      if (!briefingActive) return;
      briefingActive = false;
      this.dom.briefingCard?.classList.add('hidden');
      this.remoteInputs.forEach((r) => { r.dashPressed = false; });
      if (this.phoneMeta) {
        this.phoneMeta = { ...this.phoneMeta, briefing: false };
        this.onPhoneMetaChange?.(this.phoneMeta);
      }
      sfx.click();
    };

    if (briefingActive) {
      if (this.dom.briefingIcon) this.dom.briefingIcon.textContent = this.gameMeta?.icon || '🎮';
      if (this.dom.briefingKicker) this.dom.briefingKicker.textContent = `${this.gameMeta?.badge || '3D SHOWDOWN'} · RULES & CONTROLS`;
      if (this.dom.briefingTitle) {
        this.dom.briefingTitle.textContent = this.gameMeta?.title || '3D SHOWDOWN';
        this.dom.briefingTitle.style.color = this.gameMeta?.color || '#ffe600';
      }
      if (this.dom.briefingDesc) this.dom.briefingDesc.textContent = this.gameMeta?.subtitle || '';
      if (this.dom.briefingCtrls) {
        const pills =
          mode === 'TRIVIA'
            ? [`<span class="mg-briefing-ctrl-pill act">🎮 4-Color Pad · Xbox X/Y/A/B · Keys 1–4</span>`]
            : mode === 'JUMP'
            ? [`<span class="mg-briefing-ctrl-pill act">⚡ Tap Xbox A · Space · Phone Pad: ${actLbl}</span>`]
            : mode === 'SPRINT'
            ? [`<span class="mg-briefing-ctrl-pill act">🟢 Hold Xbox A · Space · Phone Pad on GREEN!</span>`]
            : mode === 'DRAW'
            ? [`<span class="mg-briefing-ctrl-pill act">🤠 Wait for DRAW! then Tap Xbox A · Space · Phone</span>`]
            : [
                `<span class="mg-briefing-ctrl-pill">🕹️ Move: Left Stick · Phone Stick · WASD</span>`,
                `<span class="mg-briefing-ctrl-pill act">⚡ ${actLbl}: Xbox A · Space · Phone A</span>`
              ];
        this.dom.briefingCtrls.innerHTML = pills.join('');
      }
      renderBriefingPlayers();
      this.dom.briefingCard.classList.remove('hidden');
      this.dom.signalBanner?.classList.add('hidden');
      if (this.dom.btnReady) {
        this.dom.btnReady.onclick = () => {
          this.localHumans.forEach((h) => readySet.add(h.id));
          renderBriefingPlayers();
          sfx.coin();
          endBriefing();
        };
      }
      if (this.phoneMeta) {
        this.phoneMeta = { ...this.phoneMeta, briefing: true };
        this.onPhoneMetaChange?.(this.phoneMeta);
      }
    }

    this.scene.onMinigameTick = (rawDt, elapsed) => {
      if (!this.active || this.paused) return;
      const dt = Math.min(0.05, Math.max(0.001, Number.isFinite(rawDt) ? rawDt : 0.016));
      if (this._hitStopTimer > 0) {
        this._hitStopTimer = Math.max(0, this._hitStopTimer - dt);
        return;
      }
      this._tickJuice(dt, elapsed);

      if (briefingActive) {
        briefingClock += dt;
        briefingTimer -= dt;
        // Smooth scenic preview orbit over the live 3D arena while reading controls!
        if (targetCamPos && this.scene.minigameCamera) {
          this.scene.minigameCamera.pos.set(
            targetCamPos.x + Math.sin(briefingClock * 0.55) * 4.2,
            targetCamPos.y + 3.2,
            targetCamPos.z + 3.8
          );
        }
        if (this.dom.briefingAuto) {
          this.dom.briefingAuto.textContent = `Auto-starting in ${Math.max(1, Math.ceil(briefingTimer))}s...`;
        }
        // Check keyboard Space/Enter, Xbox A, or Phone Ready tap (ignore first 0.25s to avoid carryover press)
        if (briefingClock > 0.25) {
          let changed = false;
          if (this.keys.has('Space') || this.keys.has('Enter')) {
            this.localHumans.forEach((h) => {
              if (!readySet.has(h.id)) { readySet.add(h.id); changed = true; }
            });
          }
          this.localHumans.forEach((h, seat) => {
            if (readySet.has(h.id)) return;
            const padA = gamepad.getPadState(seat)?.aHeld;
            const phoneTap = this.remoteInputs[h.id]?.dashPressed;
            if (padA || phoneTap) {
              if (this.remoteInputs[h.id]) this.remoteInputs[h.id].dashPressed = false;
              readySet.add(h.id);
              changed = true;
              gamepad.rumble(65, 0.25, 0.35, seat);
            }
          });
          if (changed) {
            sfx.coin();
            renderBriefingPlayers();
          }
        }
        const allReady = this.localHumans.every((h) => readySet.has(h.id));
        if (allReady || briefingTimer <= 0) {
          endBriefing();
        }
        return;
      }
      if (cd > 0) {
        cd -= dt;
        // Dramatic Mario-Party intro camera glide-in!
        if (targetCamPos && this.scene.minigameCamera) {
          const frac = Math.min(1, cd / 2.4);
          this.scene.minigameCamera.pos.set(
            targetCamPos.x + Math.sin(frac * 1.4) * 3.2,
            targetCamPos.y + frac * 3.8,
            targetCamPos.z + frac * 4.5
          );
        }
        const cdSpan = isFollowupRound ? 1.65 : 2.4;
        const step = isFollowupRound
          ? (cd > 1.1 ? 3 : cd > 0.58 ? 2 : cd > 0.14 ? 1 : 0)
          : (cd > 1.6 ? 3 : cd > 0.85 ? 2 : cd > 0.15 ? 1 : 0);
        if (step !== lastShown) {
          lastShown = step;
          if (this.dom.signalBanner) {
            const sigCol = step === 0 ? '#00ff9d' : isFollowupRound && this.currentRound === this.totalRounds ? '#ff2a54' : '#ffe600';
            const roundTag =
              this.totalRounds > 1
                ? this.currentRound === this.totalRounds
                  ? `🔥 FINAL ROUND (1.5×) · `
                  : this.currentRound > 1
                  ? `⚡ ROUND ${this.currentRound}/${this.totalRounds} (FASTER!) · `
                  : `ROUND 1/${this.totalRounds} · `
                : '';
            this._flashSignalBanner(
              step === 0 ? `${roundTag}⚡ GO!` : `${roundTag}⏱️ ${step}  ·  ${ctrlHint}`,
              sigCol,
              sigCol
            );
          }
          if (step === 0) {
            sfx.quickDrawGo();
            sfx.playHostClip?.('go', { duck: false, volume: 1.6 });
          } else {
            sfx.diceTick();
            const cdClip = step === 3 ? 'three' : step === 2 ? 'two' : 'one';
            sfx.playHostClip?.(cdClip, { duck: false, volume: 1.5 });
          }
        }
        if (cd <= 0) {
          if (targetCamPos && this.scene.minigameCamera) this.scene.minigameCamera.pos.copy(targetCamPos);
          this.dom.signalBanner?.classList.add('hidden');
          // Collapse the intro title card into a sleek Nintendo-style corner pill so 95% of the screen is pure 3D gameplay!
          this.dom.title?.closest?.('.mg-3d-title-card')?.classList?.add('compact');
          this.remoteInputs.forEach((r) => { r.dashPressed = false; });
        }
        return;
      }
      const roundSpeedMult = this.totalRounds > 1 ? (this.currentRound >= 3 ? 1.22 : this.currentRound === 2 ? 1.12 : 1.0) : 1.0;
      if (this._slowMoCooldown > 0) this._slowMoCooldown = Math.max(0, this._slowMoCooldown - dt);
      let timeScale = 1.0;
      if (this._slowMoTimer > 0) {
        this._slowMoTimer = Math.max(0, this._slowMoTimer - dt);
        timeScale = 0.28;
      }
      const simDt = Math.min(0.05, dt * roundSpeedMult * timeScale);
      tickFn(simDt, elapsed);

      // Breakable 3D Arena Power-Up Crates (spawn & animate in flagship open-arena games!)
      if (CRATE_ELIGIBLE_GAMES.has(this.gameMeta?.id) && this.scene?.minigameGroup) {
        this._tickArenaCrates(simDt, elapsed);
      }

      // Dynamic Action Camera + Dramatic Slow-Motion KO Impact Zoom!
      const isChaseCam = ['HOVER_RACE', 'BOULDER_RUN', 'BRIDGE_BALANCE', 'LAVA_CLIMB', 'BRICK_TOWER'].includes(this.gameMeta?.id);
      if (!isChaseCam && targetCamPos && this.scene.minigameCamera && this.allPilots.length > 0) {
        if (this._slowMoTimer > 0 && this._slowMoFocus) {
          // Pull 26% closer toward the KO blast point during slow-motion!
          const zx = THREE.MathUtils.lerp(targetCamPos.x, this._slowMoFocus.x, 0.26);
          const zy = targetCamPos.y * 0.84;
          const zz = THREE.MathUtils.lerp(targetCamPos.z, this._slowMoFocus.z + 4.5, 0.26);
          this.scene.minigameCamera.pos.x = THREE.MathUtils.lerp(this.scene.minigameCamera.pos.x, zx, Math.min(1, dt * 8.5));
          this.scene.minigameCamera.pos.y = THREE.MathUtils.lerp(this.scene.minigameCamera.pos.y, zy, Math.min(1, dt * 8.5));
          this.scene.minigameCamera.pos.z = THREE.MathUtils.lerp(this.scene.minigameCamera.pos.z, zz, Math.min(1, dt * 8.5));
        } else {
          let sumX = 0;
          let sumZ = 0;
          let cnt = 0;
          for (const p of this.allPilots) {
            const pv = this.scene.playerVisuals?.[p.id];
            if (pv && pv.group.visible && pv.group.position.y > -2) {
              sumX += pv.group.position.x;
              sumZ += pv.group.position.z;
              cnt++;
            }
          }
          if (cnt > 0) {
            const cx = THREE.MathUtils.clamp((sumX / cnt) * 0.22, -1.8, 1.8);
            const cz = THREE.MathUtils.clamp((sumZ / cnt) * 0.14, -1.2, 1.2);
            this.scene.minigameCamera.pos.x = THREE.MathUtils.lerp(this.scene.minigameCamera.pos.x, targetCamPos.x + cx, Math.min(1, dt * 3.2));
            this.scene.minigameCamera.pos.y = THREE.MathUtils.lerp(this.scene.minigameCamera.pos.y, targetCamPos.y, Math.min(1, dt * 4.0));
            this.scene.minigameCamera.pos.z = THREE.MathUtils.lerp(this.scene.minigameCamera.pos.z, targetCamPos.z + cz, Math.min(1, dt * 3.2));
          }
        }
      }
    };
  }

  _triggerSlowMoKO(x, y, z) {
    if (this._slowMoCooldown > 0) return;
    this._slowMoTimer = 0.36;
    this._slowMoCooldown = 1.85;
    this._slowMoFocus = { x, y, z };
    this._hitStopTimer = Math.max(this._hitStopTimer, 0.055);
    this.scene?.spawn3DShockwave?.({ x, y: Math.max(0.2, y), z }, '#ffe600');
  }

  _spawnArenaCrate() {
    if (!this.scene?.minigameGroup) return;
    const kinds = [
      { id: 'blast', color: 0xff2a54, hex: '#ff2a54', label: '💣 SHOCKWAVE BLAST!' },
      { id: 'speed', color: 0x00e5ff, hex: '#00e5ff', label: '⚡ TURBO OVERDRIVE!' },
      { id: 'bonus', color: 0xffe600, hex: '#ffe600', label: '⭐ +10 CRATE JACKPOT!' },
      { id: 'shield', color: 0x00ff9d, hex: '#00ff9d', label: '🛡️ TITAN FORCEFIELD!' }
    ];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const angle = Math.random() * Math.PI * 2;
    const rad = 2.6 + Math.random() * 4.2;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;

    const grp = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.18, 1.18),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.48, metalness: 0.25 })
    );
    box.position.y = 0.62;
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.22, 1.26),
      new THREE.MeshStandardMaterial({ color: kind.color, emissive: kind.color, emissiveIntensity: 0.85, roughness: 0.2 })
    );
    trim.position.y = 0.62;
    const beacon = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.065, 8, 24),
      new THREE.MeshBasicMaterial({ color: kind.color, transparent: true, opacity: 0.78 })
    );
    beacon.rotation.x = Math.PI / 2;
    beacon.position.y = 0.08;
    grp.add(box, trim, beacon);
    grp.position.set(x, 7.5, z);
    this.scene.minigameGroup.add(grp);
    this._arenaCrates.push({ grp, box, trim, beacon, x, z, y: 7.5, landed: false, kind, age: 0 });
  }

  _tickArenaCrates(dt, elapsed) {
    this._crateSpawnTimer -= dt;
    if (this._crateSpawnTimer <= 0 && this._arenaCrates.length < 2) {
      this._crateSpawnTimer = 4.6 + Math.random() * 2.2;
      this._spawnArenaCrate();
    }
    for (let i = this._arenaCrates.length - 1; i >= 0; i--) {
      const c = this._arenaCrates[i];
      c.age += dt;
      if (!c.landed) {
        c.y = Math.max(0.15, c.y - dt * 16.5);
        c.grp.position.y = c.y;
        if (c.y <= 0.16) {
          c.landed = true;
          this._spawnDustPuff(c.x, 0.18, c.z);
          sfx.diceTick?.();
        }
      } else {
        c.box.rotation.y = elapsed * 1.4;
        c.trim.rotation.y = elapsed * 1.4;
        c.grp.position.y = 0.15 + Math.sin(elapsed * 4.2 + i) * 0.12;
        c.beacon.scale.setScalar(1 + Math.sin(elapsed * 5.5) * 0.1);
      }

      // Check hero smash collisions against all active tracked actors!
      let smashedBy = null;
      if (c.landed) {
        for (const [, actor] of this._activeActors) {
          if (actor.alive === false) continue;
          const d = Math.hypot((actor.x || 0) - c.x, (actor.z || 0) - c.z);
          if (d < 1.55) {
            smashedBy = actor;
            break;
          }
        }
      }

      if (smashedBy || c.age > 11.5) {
        this.scene?.minigameGroup?.remove(c.grp);
        c.grp.traverse((o) => {
          o.geometry?.dispose?.();
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose?.());
            else o.material.dispose?.();
          }
        });
        this._arenaCrates.splice(i, 1);

        if (smashedBy) {
          this._spawnImpactDebris(c.x, 0.75, c.z, 0xd97706, 8);
          this._spawnImpactDebris(c.x, 0.75, c.z, c.kind.color, 6);
          this.scene?.spawn3DBurst?.({ x: c.x, y: 0.9, z: c.z }, c.kind.color, 26);
          this.scene?.spawn3DShockwave?.({ x: c.x, y: 0.25, z: c.z }, c.kind.hex);
          this._hitStopTimer = Math.max(this._hitStopTimer, 0.036);
          this.scene?.triggerShake?.(0.32, 0.22);
          sfx.diceLand?.(6);
          sfx.boost?.();
          this._spawnPopup(c.x, 2.2, c.z, c.kind.label, c.kind.hex);

          const pState = this._pilotPhysState.get(smashedBy.pilot.id);
          if (c.kind.id === 'speed') {
            if (pState) pState.speedBuff = 4.5;
          } else if (c.kind.id === 'shield') {
            if (pState) pState.shieldBuff = 5.0;
          } else if (c.kind.id === 'bonus') {
            if (typeof smashedBy.score === 'number') smashedBy.score += 10;
            sfx.coin?.();
          } else if (c.kind.id === 'blast') {
            // Massive radial shockwave blasting all nearby rivals outward with Fall Guys tumble!
            for (const [otherId, other] of this._activeActors) {
              if (otherId === smashedBy.pilot.id || other.alive === false) continue;
              const dx = (other.x || 0) - c.x;
              const dz = (other.z || 0) - c.z;
              const dist = Math.max(0.4, Math.hypot(dx, dz));
              if (dist < 7.5) {
                const force = (1 - dist / 8.0) * 18.5;
                if (typeof other.vx === 'number') other.vx += (dx / dist) * force;
                if (typeof other.vz === 'number') other.vz += (dz / dist) * force;
                const os = this._pilotPhysState.get(otherId);
                if (os) {
                  os.tumbleX = 11.5;
                  os.tumbleZ = (Math.random() - 0.5) * 12;
                }
              }
            }
          }
        }
      }
    }
  }

  _syncMech3D(r, dt, yBase = 0.2, opts = null) {
    const pv = this.scene.playerVisuals[r.pilot.id];
    if (!pv) return;
    this._activeActors.set(r.pilot.id, r);

    // Track per-pilot physics state for Fall Guys knockback tumbles, KO explosions & Crate Power-Ups!
    let ps = this._pilotPhysState.get(r.pilot.id);
    if (!ps) {
      ps = { prevVx: 0, prevVz: 0, wasAlive: r.alive !== false, tumbleX: 0, tumbleZ: 0, speedBuff: 0, shieldBuff: 0 };
      this._pilotPhysState.set(r.pilot.id, ps);
    }

    // Apply active Crate Power-Up buffs!
    if (ps.speedBuff > 0) {
      ps.speedBuff = Math.max(0, ps.speedBuff - dt);
      if (typeof r.vx === 'number' && typeof r.vz === 'number') {
        const sNow = Math.hypot(r.vx, r.vz);
        if (sNow > 0.5 && sNow < 17) {
          r.vx *= 1 + Math.min(0.28, dt * 3.8);
          r.vz *= 1 + Math.min(0.28, dt * 3.8);
        }
      }
      if (Math.random() < 0.35) this.scene?.spawn3DBurst?.({ x: r.x, y: yBase + 0.5, z: r.z }, 0x00e5ff, 2);
    }
    if (ps.shieldBuff > 0) {
      ps.shieldBuff = Math.max(0, ps.shieldBuff - dt);
      if (pv.shield) pv.shield.visible = true;
    } else if (pv.shield && this.scene?.minigameActive) {
      pv.shield.visible = false;
    }

    // Detect sharp knockback impulse or hit -> trigger real 3D Fall Guys tumble spin & impact sparks!
    const dv = Math.hypot((r.vx || 0) - ps.prevVx, (r.vz || 0) - ps.prevVz);
    const isHitNow = Boolean(opts?.hit || (r.stun && r.stun > 0));
    if ((dv > 10.5 || isHitNow) && ps.shieldBuff <= 0 && r.alive !== false) {
      if (Math.abs(ps.tumbleX) < 3.5) {
        ps.tumbleX = (r.vz >= 0 ? 1 : -1) * Math.min(13.5, 6.5 + dv * 0.45);
        ps.tumbleZ = -(r.vx >= 0 ? 1 : -1) * Math.min(11.0, 5.0 + dv * 0.35);
        this._spawnImpactDebris(r.x, yBase + 0.7, r.z, r.pilot.color, 5);
      }
    }

    // Detect Dramatic Elimination / KO -> Starburst + Flying Shards + Crowd Gasp + Slow-Mo Zoom Camera!
    if (ps.wasAlive && r.alive === false) {
      ps.wasAlive = false;
      this.scene?.spawn3DBurst?.({ x: r.x, y: Math.max(0.6, yBase + 0.8), z: r.z }, r.pilot.color, 34);
      this._spawnImpactDebris(r.x, Math.max(0.6, yBase + 0.8), r.z, 0xffe600, 10);
      this._spawnPopup(r.x, Math.max(1.8, yBase + 2.1), r.z, `💥 ${r.pilot.name} K.O.!`, '#ff2a54');
      sfx.crowdGasp?.(0.95);
      this._triggerSlowMoKO(r.x, Math.max(0.5, yBase), r.z);
    } else if (r.alive !== false) {
      ps.wasAlive = true;
    }
    ps.prevVx = r.vx || 0;
    ps.prevVz = r.vz || 0;

    // Integrate & elastically damp 3D knockback tumble on hero chassis!
    if (pv.chassis) {
      if (Math.abs(ps.tumbleX) > 0.15 || Math.abs(ps.tumbleZ) > 0.15) {
        pv.chassis.rotation.x += ps.tumbleX * dt;
        pv.chassis.rotation.z += ps.tumbleZ * dt;
        const damp = Math.exp(-dt * 5.2);
        ps.tumbleX *= damp;
        ps.tumbleZ *= damp;
      } else {
        pv.chassis.rotation.x = THREE.MathUtils.lerp(pv.chassis.rotation.x, 0, Math.min(1, dt * 12));
        pv.chassis.rotation.z = THREE.MathUtils.lerp(pv.chassis.rotation.z, 0, Math.min(1, dt * 12));
      }
    }
    // Invulnerability flicker blink
    const invuln = opts?.invuln ?? r.invuln ?? 0;
    pv.group.visible = invuln > 0 ? Math.floor(invuln * 16) % 2 === 0 : true;
    pv.group.position.set(r.x, yBase, r.z);

    // Chunky 1.24x Mario/LEGO Party Hero Scale with jump stretch & landing squash!
    const BASE_S = 1.24;
    const jumpH = r.jumpH || Math.max(0, yBase - 0.25);
    const wasAir = Boolean(pv._mgWasAir);
    if (jumpH > 0.18) {
      pv.group.scale.set(BASE_S * 0.9, BASE_S * 1.15, BASE_S * 0.9);
      pv._mgWasAir = true;
    } else if (wasAir) {
      pv.group.scale.set(BASE_S * 1.18, BASE_S * 0.8, BASE_S * 1.18);
      pv._mgWasAir = false;
      this._spawnDustPuff(r.x, yBase, r.z);
    } else {
      pv.group.scale.lerp(new THREE.Vector3(BASE_S, BASE_S, BASE_S), Math.min(1, dt * 14));
    }

    // Color-coded Mario Party / LEGO Party 3D Player Ground Ring + Directional Aim Chevron!
    if (this.scene?.minigameGroup) {
      let ring = this._playerRings.get(r.pilot.id);
      if (!ring) {
        ring = new THREE.Group();
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(0.92, 0.08, 8, 24),
          new THREE.MeshBasicMaterial({ color: r.pilot.color, transparent: true, opacity: 0.86 })
        );
        torus.rotation.x = Math.PI / 2;
        ring.add(torus);
        // Forward-pointing crisp neon heading chevron so facing/aim is instant in 4-player chaos!
        const arrow = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.52, 4),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
        );
        arrow.rotation.x = Math.PI / 2;
        arrow.position.set(0, 0.02, 1.24);
        ring.add(arrow);
        this.scene.minigameGroup.add(ring);
        this._playerRings.set(r.pilot.id, ring);
      }
      ring.visible = pv.group.visible && (r.alive !== false);
      const ringY = r.airborne ? Math.max(0.07, (r.groundY ?? 0.2) - 0.13) : Math.max(0.07, yBase - 0.13);
      ring.position.set(r.x, ringY, r.z);
      ring.rotation.y = pv.group.rotation.y;
      const spdNow = Math.hypot(r.vx || 0, r.vz || 0);
      const ringScale = spdNow > 12 ? 1.14 : 1.0;
      ring.scale.setScalar(ringScale);

      // Floating Mario Party / Smash-style 3D Overhead P1–P4 Player Nameplate Tag!
      let tag = this._playerTags.get(r.pilot.id);
      if (!tag) {
        const tagTex = this._makePlayerTagTexture(r.pilot.id, r.pilot.name, r.pilot.hex || '#00e5ff');
        if (tagTex) {
          tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false }));
          tag.scale.set(2.05, 0.76, 1);
          tag.renderOrder = 22;
          this.scene.minigameGroup.add(tag);
          this._playerTags.set(r.pilot.id, tag);
        }
      }
      if (tag) {
        tag.visible = pv.group.visible && (r.alive !== false);
        tag.position.set(r.x, yBase + 2.45, r.z);
      }
    }

    // Expressive hit/stun arm-flail reaction during knockbacks or invuln frames
    const isHit = Boolean(opts?.hit || (r.stun && r.stun > 0) || invuln > 0.15);
    if (pv.poseMode !== 'celebrate') {
      pv.poseMode = isHit ? 'hit' : 'idle';
    }

    const spd = Math.hypot(r.vx || 0, r.vz || 0);
    pv.runSpeed = spd;
    pv.airborne = Boolean(r.airborne || jumpH > 0.25);

    // Physically roll mounted Bumper Ball under the hero if equipped!
    if (pv.ridePropSlot?.children?.[0]?.userData?.isRollingBall) {
      const ball = pv.ridePropSlot.children[0];
      ball.rotation.x += (r.vz || 0) * dt * 1.15;
      ball.rotation.z -= (r.vx || 0) * dt * 1.15;
    }
    if (spd > 0.35) {
      const targetYaw = Math.atan2(r.vx, r.vz);
      const curY = pv.group.rotation.y;
      let diff = targetYaw - curY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      pv.group.rotation.y = curY + diff * Math.min(1, dt * 14);
      pv.group.rotation.z = THREE.MathUtils.lerp(pv.group.rotation.z, Math.max(-0.28, Math.min(0.28, -(r.vx || 0) * 0.024)), dt * 10);
      // Dynamic forward sprint lean!
      const forwardLean = Math.min(0.28, spd * 0.018);
      pv.group.rotation.x = THREE.MathUtils.lerp(pv.group.rotation.x, forwardLean, dt * 10);
      // Cartoon running footstep dust puffs + high-speed dash spark trail!
      if (spd > 5.8 && !r.airborne && Math.random() < 0.22) {
        this._spawnDustPuff(r.x, yBase, r.z);
      }
      if (spd > 13.5 && Math.random() < 0.35 && this.scene?.spawn3DBurst) {
        this.scene.spawn3DBurst({ x: r.x, y: yBase + 0.55, z: r.z }, r.pilot.color, 2);
      }
    } else {
      pv.group.rotation.z = THREE.MathUtils.lerp(pv.group.rotation.z, 0, dt * 10);
      pv.group.rotation.x = THREE.MathUtils.lerp(pv.group.rotation.x, 0, dt * 10);
    }
  }

  _flashSignalBanner(text, color = '#ffe600', borderColor = null) {
    const el = this.dom.signalBanner;
    if (!el) return;
    el.classList.remove('hidden');
    el.style.color = color;
    el.style.borderColor = borderColor || color;
    el.textContent = text;
    // Re-trigger kinetic console slam animation cleanly on every beat (3, 2, 1, GO!, FINISH!)
    el.style.animation = 'none';
    if (typeof el.offsetWidth === 'number') void el.offsetWidth;
    el.style.animation = '';
  }

  _updateLiveHUD(timeLeft, entries) {
    // Mid-Match Nintendo/LEGO "🔥 FEVER TIME!" Escalation Flash at final 8 seconds!
    if (!this._feverShown && timeLeft > 5.5 && timeLeft <= 8.2) {
      this._feverShown = true;
      if (this.dom.signalBanner && this.gameMeta?.id !== 'RED_LIGHT_DASH' && this.gameMeta?.id !== 'HEXAGON_HEAT' && this.gameMeta?.id !== 'PIZZA_DELIVERY') {
        this._flashSignalBanner('🔥 FINAL FRENZY — SPEED UP!', '#ffe600', '#ff2a54');
        sfx.bonus();
        sfx.playHostClip?.('final_frenzy', { duck: false, volume: 1.55 });
        setTimeout(() => {
          if (this.active && this.dom.signalBanner?.textContent?.includes('FINAL FRENZY')) {
            this.dom.signalBanner.classList.add('hidden');
          }
        }, 1450);
      }
    }

    // Dramatic Final-5-Seconds Heartbeat Tick + Music Speedup + Stadium Hype Mode!
    const isUrgent = timeLeft > 0 && timeLeft <= 5.0;
    this._urgentMode = isUrgent;
    sfx.setUrgent?.(isUrgent);
    if (isUrgent) {
      if (!this._hurryHostCalled && this.currentRound === this.totalRounds) {
        this._hurryHostCalled = true;
        this.onHostSpeak?.(
          this.totalRounds > 1
            ? 'FIVE SECONDS LEFT IN THE FINAL ROUND! GIVE IT EVERYTHING!'
            : 'FIVE SECONDS ON THE CLOCK! SPRINT TO THE FINISH!',
          'drama',
          2600
        );
      }
      const sec = Math.ceil(timeLeft);
      if (sec < this._lastUrgentSec && sec >= 1 && sec <= 5) {
        this._lastUrgentSec = sec;
        sfx.diceTick();
      }
    }

    this._hudTick += 1;
    if (this._hudTick % 4 !== 0 && timeLeft > 0) return;
    if (this.dom.timer) {
      this.dom.timer.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
      this.dom.timer.classList?.toggle('urgent', isUrgent);
    }
    if (this.dom.liveScores) {
      // Detect the current numeric leader so we crown them live on the TV scoreboard!
      const nums = entries.map((e) => {
        if (e.out) return -Infinity;
        const m = String(e.val || '').match(/-?\d+(\.\d+)?/);
        return m ? parseFloat(m[0]) : -Infinity;
      });
      const maxNum = Math.max(...nums);
      const hasLeader = Number.isFinite(maxNum) && maxNum > 0 && nums.filter((v) => v === maxNum).length < entries.length;
      const leaderIdx = hasLeader ? nums.indexOf(maxNum) : -1;
      if (this._hudTick % 12 === 0 || timeLeft <= 0) {
        this._redrawLiveJumbotron(timeLeft, leaderIdx >= 0 ? entries[leaderIdx] : null, isUrgent);
      }

      const teamBar = this.teamMode && entries.length >= 4
        ? (() => {
            const aSum = (Number.isFinite(nums[0]) ? nums[0] : 0) + (Number.isFinite(nums[1]) ? nums[1] : 0);
            const oSum = (Number.isFinite(nums[2]) ? nums[2] : 0) + (Number.isFinite(nums[3]) ? nums[3] : 0);
            return `<div class="mg-score-chip leading" style="--chip-col:#ffe600; background:rgba(15,23,42,0.88);"><span style="color:#00e5ff; font-weight:900;">🔵 ALPHA ${Math.round(aSum)}</span><span style="color:#94a3b8; margin:0 5px;">vs</span><span style="color:#ff2a54; font-weight:900;">🔴 OMEGA ${Math.round(oSum)}</span></div>`;
          })()
        : '';

      this.dom.liveScores.innerHTML =
        teamBar +
        entries
          .map((e, idx) => {
            const isLeader = hasLeader && nums[idx] === maxNum;
            const tTag = this.teamMode ? (idx < 2 ? '🔵' : '🔴') : '';
            const pilotObj = this.allPilots[idx];
            const rw = this.totalRounds > 1 && pilotObj ? (this._roundWins.get(pilotObj.id) || 0) : 0;
            const rwBadge = rw > 0 ? ` <span>${cvIcon('trophy', 12).repeat(rw)}</span>` : '';
            return `
          <div class="mg-score-chip ${e.out ? 'out' : ''} ${isLeader ? 'leading' : ''}" style="--chip-col:${e.hex}">
            <span class="mg-chip-name" style="color:${e.hex}">${tTag}${isLeader ? `${cvIcon('crown', 13)} ` : ''}${e.name}${rwBadge}</span>
            <span class="mg-chip-val">${e.val}</span>
          </div>`;
          })
          .join('');
    }
  }

  _finishPartyMatch(scoreMap, headline) {
    this.scene.onMinigameTick = null;
    this.padAnswerHandler = null;
    this._urgentMode = false;
    sfx.setUrgent?.(false);
    this.dom.briefingCard?.classList.add('hidden');
    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.triviaDeck?.classList.remove('rhythm-bar');
    this.dom.timer?.classList?.remove('urgent');

    // Multi-Round Best-of-3 Accumulation & Escalating Round Transitions!
    if (this.totalRounds > 1) {
      const roundWeight = this.currentRound >= this.totalRounds ? 1.5 : 1.0;
      const roundSorted = [...this.allPilots].sort((a, b) => (scoreMap.get(b.id) ?? 0) - (scoreMap.get(a.id) ?? 0));
      const roundWinner = roundSorted[0];
      if (roundWinner) {
        this._roundWins.set(roundWinner.id, (this._roundWins.get(roundWinner.id) || 0) + 1);
      }
      this.allPilots.forEach((p) => {
        const prev = this._roundScoreTotals.get(p.id) || 0;
        const pts = Math.max(0, Math.min(100, Number(scoreMap.get(p.id) ?? 0)));
        this._roundScoreTotals.set(p.id, prev + pts * roundWeight);
      });

      if (this.currentRound < this.totalRounds) {
        const finishedRound = this.currentRound;
        const nextRound = finishedRound + 1;
        const isFinalNext = nextRound === this.totalRounds;
        sfx.bonus();

        const winPv = roundWinner ? this.scene?.playerVisuals?.[roundWinner.id] : null;
        if (roundWinner && winPv) {
          const wp = winPv.group.position;
          winPv.poseMode = 'celebrate';
          sfx.crowdCheer?.(0.85);
          this.scene.spawn3DBurst({ x: wp.x, y: Math.max(1.2, wp.y + 1.4), z: wp.z }, 0xffe600, 32);
          this.scene.spawnConfetti3D?.({ x: wp.x, y: Math.max(1.8, wp.y + 1.8), z: wp.z }, 32);
          this.scene.spawn3DShockwave({ x: wp.x, y: Math.max(0.2, wp.y), z: wp.z }, roundWinner.hex);
          this._spawnPopup(wp.x, Math.max(2.6, wp.y + 2.6), wp.z, `🏆 R${finishedRound}: ${roundWinner.name}!`, '#ffe600');
        }

        if (this.dom.signalBanner) {
          this._flashSignalBanner(
            isFinalNext
              ? `🏆 R${finishedRound}: ${roundWinner?.name || 'WINNER'}!  ·  🔥 FINAL ROUND NEXT (1.5× PTS!)`
              : `🏆 R${finishedRound}: ${roundWinner?.name || 'WINNER'}!  ·  ⚡ ROUND ${nextRound}/${this.totalRounds} FASTER!`,
            isFinalNext ? '#ff2a54' : '#ffe600',
            isFinalNext ? '#ff2a54' : '#ffe600'
          );
        }

        const seriesSorted = [...this.allPilots].sort(
          (a, b) => (this._roundScoreTotals.get(b.id) ?? 0) - (this._roundScoreTotals.get(a.id) ?? 0)
        );
        const seriesLeader = seriesSorted[0];
        this.dom.feedback.textContent = `Series Score: ${seriesSorted
          .map((p) => `${p.name} ${Math.round(this._roundScoreTotals.get(p.id) || 0)}`)
          .join(' · ')}`;
        this.dom.feedback.style.color = '#00e5ff';

        this.onHostSpeak?.(
          isFinalNext
            ? `ROUND ${finishedRound} GOES TO ${roundWinner?.name || 'THE LEADER'}! FINAL ROUND UP NEXT — 1.5× POINTS ON THE LINE, ANYBODY CAN STILL STEAL IT!`
            : `ROUND ${finishedRound} GOES TO ${roundWinner?.name || 'THE LEADER'}! ${seriesLeader?.name || ''} leads the series — speeding up for Round ${nextRound}!`,
          isFinalNext ? 'drama' : 'hype',
          3200
        );

        this.scene.onMinigameTick = (dt, elapsed) => {
          this._tickJuice(Math.min(0.05, dt), elapsed);
        };

        this._roundBreakTimer = setTimeout(() => {
          this._roundBreakTimer = null;
          if (!this.active) return;
          this.currentRound = nextRound;
          this.dom.feedback.textContent = '';
          this._initRoundRunner();
        }, this.skipBriefing ? 40 : 2150);
        return;
      }

      // Final round finished — normalize cumulative weighted scores (1 + 1 + 1.5 = 3.5) back to 0..100!
      const totalWeight = 3.5;
      const normalizedMap = new Map();
      this.allPilots.forEach((p) => {
        const norm = Math.max(5, Math.min(100, Math.round((this._roundScoreTotals.get(p.id) || 0) / totalWeight)));
        normalizedMap.set(p.id, norm);
      });
      scoreMap = normalizedMap;
      const seriesChamp = [...this.allPilots].sort((a, b) => (scoreMap.get(b.id) ?? 0) - (scoreMap.get(a.id) ?? 0))[0];
      if (seriesChamp) {
        const wins = this._roundWins.get(seriesChamp.id) || 0;
        headline = `🏆 3-ROUND CHAMP: ${seriesChamp.name}${wins >= 2 ? ` (${wins}/3 Wins)` : ''}!`;
      }
    }

    if (this.dom.signalBanner) {
      this._flashSignalBanner('🏁 FINISH!', '#ffe600', '#ffe600');
    }
    sfx.bonus();

    // 3D Victory Celebration Spotlight, Spinning Golden Crown, Cheering Pose & Live Confetti above the #1 Winner!
    const sortedPilots = [...this.allPilots].sort((a, b) => (scoreMap.get(b.id) ?? 0) - (scoreMap.get(a.id) ?? 0));
    const topWinner = sortedPilots[0];
    const runnerUp = sortedPilots[1];
    if (topWinner && this.onHostSpeak) {
      const gap = (scoreMap.get(topWinner.id) ?? 0) - (scoreMap.get(runnerUp?.id) ?? 0);
      const callout =
        gap <= 6 && runnerUp
          ? `PHOTO FINISH!! ${topWinner.name} barely edges out ${runnerUp.name} to win ${this.gameMeta.title}!`
          : this.totalRounds > 1
          ? `CHAMPION CROWNED!! ${topWinner.name} takes the 3-round series in ${this.gameMeta.title}!`
          : `FINISH!! ${topWinner.name} takes the crown in ${this.gameMeta.title}!`;
      this.onHostSpeak(callout, 'win', 4000);
    }
    const winnerPv = topWinner ? this.scene?.playerVisuals?.[topWinner.id] : null;
    if (topWinner && winnerPv) {
      const wp = winnerPv.group.position;
      const baseY = wp.y;
      winnerPv.poseMode = 'celebrate';
      sfx.crowdCheer?.(1.1);
      sfx.crowdApplause?.(1.25);
      this.scene.spawn3DBurst({ x: wp.x, y: Math.max(1.2, baseY + 1.5), z: wp.z }, 0xffe600, 44);
      this.scene.spawnConfetti3D?.({ x: wp.x, y: Math.max(2.0, baseY + 2.0), z: wp.z }, 54);
      this.scene.spawn3DShockwave({ x: wp.x, y: Math.max(0.2, baseY), z: wp.z }, topWinner.hex);
      this._spawnPopup(wp.x, Math.max(2.8, baseY + 2.8), wp.z, `🏆 ${topWinner.name} WINS!`, '#ffe600');

      const spotBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 2.1, 16, 18, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
      );
      spotBeam.position.set(wp.x, baseY + 8, wp.z);
      this.scene.minigameGroup?.add(spotBeam);

      // Gleaming Spinning 3D Golden Trophy Crown hovering over the #1 Winner!
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.14, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.2, metalness: 0.75, roughness: 0.18 })
      );
      crown.rotation.x = Math.PI / 2;
      crown.position.set(wp.x, baseY + 2.9, wp.z);
      this.scene.minigameGroup?.add(crown);

      let celebTimer = 0.55;
      const celebCols = [0xffe600, 0x00e5ff, 0xff2a54, 0x00ff9d];
      this.scene.onMinigameTick = (dt, elapsed) => {
        this._tickJuice(dt, elapsed);
        const hop = Math.abs(Math.sin(elapsed * 5.2)) * 1.15;
        winnerPv.group.position.y = baseY + hop;
        winnerPv.group.rotation.y += dt * 3.4;
        crown.position.set(wp.x, baseY + 2.75 + hop, wp.z);
        crown.rotation.z += dt * 3.2;
        celebTimer -= dt;
        if (celebTimer <= 0) {
          celebTimer = 0.72;
          const col = celebCols[Math.floor(Math.random() * celebCols.length)];
          this.scene.spawn3DBurst(
            { x: wp.x + (Math.random() - 0.5) * 3.2, y: baseY + 2.8, z: wp.z + (Math.random() - 0.5) * 3.2 },
            col,
            18
          );
        }
      };
    }

    const p0 = this.localHumans[0] || this.allPilots[0];
    const p0Score = Math.max(0, Math.min(100, Math.round(scoreMap.get(p0.id) ?? 50)));
    const rec = recordArcadeHighScore(this.gameMeta.id, p0Score);
    const medal = getMedalForScore(p0Score);
    if (typeof window !== 'undefined' && (rec.newAchievements?.length > 0 || rec.newlyUnlocked?.length > 0 || rec.newlyUnlockedHeroes?.length > 0)) {
      window.dispatchEvent(new CustomEvent('cv:achievements', {
        detail: { achievements: rec.newAchievements || [], auras: rec.newlyUnlocked || [], heroes: rec.newlyUnlockedHeroes || [] }
      }));
    }

    if (this.practiceMode) {
      this.practiceEnded = true;
      const medalTag = medal ? ` ${medal.icon}` : '';
      const recTag = rec.isNewRecord ? ' 🏆 NEW BEST!' : '';
      const summary = `${headline} — ${p0.name}: ${p0Score}/100${medalTag}${recTag}`;
      this.dom.feedback.textContent = summary;
      this.dom.feedback.style.color = p0Score >= 75 ? '#ffe600' : p0Score >= 45 ? '#00ff9d' : '#ff2a54';
      if (this.phoneMeta) {
        this.phoneMeta = { ...this.phoneMeta, practiceEnded: true, practiceSummary: summary };
        this.onPhoneMetaChange?.(this.phoneMeta);
      }
      return;
    }

    this.allPilots.forEach((p) => {
      const isLocalHuman = this._humanSeatOf(p.id) !== -1;
      if (isLocalHuman || p.isBot) {
        const s = Math.max(5, Math.min(100, Math.round(scoreMap.get(p.id) ?? 50)));
        if (this.onSubmit) this.onSubmit(p.id, s);
      }
    });

    this.dom.feedback.textContent = headline;
    this.dom.feedback.style.color = '#ffe600';
    this.currentPilot = null;
  }

  replayPractice() {
    if (!this.practiceMode || !this.gameMeta) return;
    sfx.click();
    this.startPractice(this.gameMeta.id, this._lastPracticeRoster || this.allPilots, this.onPracticeExit, this.biome);
  }

  nextRandomPractice() {
    if (!this.practiceMode) return;
    sfx.diceLand(6);
    const others = MINIGAME_ROSTER.filter((g) => g.id !== this.gameMeta?.id);
    const pick = others[Math.floor(Math.random() * others.length)] || MINIGAME_ROSTER[0];
    this.startPractice(pick.id, this._lastPracticeRoster || this.allPilots, this.onPracticeExit, this.biome);
  }

  exitPractice() {
    sfx.click();
    const cb = this.onPracticeExit;
    this.hide();
    if (cb) cb();
  }

  showResults(ranking, teamSummary = null) {
    this.dom.playArea.classList.add('hidden');
    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.triviaDeck?.classList.remove('rhythm-bar');
    this.dom.signalBanner?.classList.add('hidden');
    this.dom.resultsArea.classList.remove('hidden');
    const medals = [cvIcon('crown', 16), '🥈', '🥉', '4️⃣'];
    const teamHeader = teamSummary
      ? `<div style="padding:8px 10px; border-radius:10px; margin-bottom:8px; background:${teamSummary.winHex}22; border:1.5px solid ${teamSummary.winHex}; color:#fff; font-weight:900; font-size:12.5px; text-align:center;">🤝 ${teamSummary.winName} WINS 2v2! (${teamSummary.alphaSum} vs ${teamSummary.omegaSum}) · +${teamSummary.synBonus}${cvIcon('flux', 13)} SYNERGY</div>`
      : '';
    this.dom.resultsList.innerHTML =
      teamHeader +
      ranking
        .map(
          (r, i) => `
      <div class="podium-row ${i === 0 ? 'first' : ''}">
        <span>${medals[i]} <span style="color:${r.player.hex}">${r.player.name}</span></span>
        <span>${r.score} pts · <span style="color:#00ff9d">+${r.bonus} ${cvIcon('flux', 13)}</span></span>
      </div>`
        )
        .join('');
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
  }

  hide(restorePlayers = null) {
    if (this._roundBreakTimer) {
      clearTimeout(this._roundBreakTimer);
      this._roundBreakTimer = null;
    }
    this._disposeLiveJumbotron();
    this.active = false;
    this.paused = false;
    this.practiceMode = false;
    this.totalRounds = 1;
    this.currentRound = 1;
    this.currentPilot = null;
    this.padAnswerHandler = null;
    this.phoneMeta = null;
    this.onPhoneMetaChange?.(null);
    sfx.setUrgent?.(false);
    this.dom.briefingCard?.classList.add('hidden');
    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.triviaDeck?.classList.remove('rhythm-bar');
    this.dom.signalBanner?.classList.add('hidden');
    this.dom.timer?.classList?.remove('urgent');
    this.dom.modal.classList.add('hidden');
    this.allPilots.forEach((p) => {
      const pv = this.scene?.playerVisuals?.[p.id];
      if (pv) {
        pv.group.scale.set(1, 1, 1);
        pv.group.visible = true;
        if (pv.chassis) pv.chassis.rotation.set(0, 0, 0);
        if (pv.shield) pv.shield.visible = false;
      }
    });
    this._arenaCrates = [];
    this._slowMoTimer = 0;
    this._slowMoFocus = null;
    this._pilotPhysState?.clear?.();
    this._activeActors?.clear?.();
    if (this.scene?.minigameActive) {
      this.scene.exitMinigameStage(restorePlayers);
    }
  }
}
