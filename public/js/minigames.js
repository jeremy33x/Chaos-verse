// Chaos Verse — Full-Screen 3D WebGL Party Mini-Game Engine (64 Distinct 3D Games)
// Inspired by Mario Party, LEGO Party, Pummel Party & Jackbox Party Pack
// Zero 2D Flash boxes · Procedural 3D Stadiums, Textures, Drop Shadows, Jump Physics & Multi-Controller Support!

import * as THREE from 'three';
import { sfx } from './audio.js';
import { gamepad } from './gamepad.js';
import { getMedalForScore, recordArcadeHighScore } from './profile.js';
import { MINIGAME_ROSTER, BIOME_3D_MATS } from './minigameData.js';
import { GAMES_GROUP_A } from './minigameGamesA.js';
import { GAMES_GROUP_B } from './minigameGamesB.js';
import { GAMES_GROUP_C } from './minigameGamesC.js';
import { GAMES_GROUP_D } from './minigameGamesD.js';
import { GAMES_GROUP_E } from './minigameGamesE.js';
import { GAMES_GROUP_F } from './minigameGamesF.js';
import { GAMES_GROUP_G } from './minigameGamesG.js';
import { GAMES_GROUP_H } from './minigameGamesH.js';

export { MINIGAME_ROSTER };

const ALL_GAMES = {
  ...GAMES_GROUP_A,
  ...GAMES_GROUP_B,
  ...GAMES_GROUP_C,
  ...GAMES_GROUP_D,
  ...GAMES_GROUP_E,
  ...GAMES_GROUP_F,
  ...GAMES_GROUP_G,
  ...GAMES_GROUP_H
};

export class ArcadeMinigameController {
  constructor(dom, scene) {
    this.dom = dom;
    this.scene = scene;

    this.active = false;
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
    this._urgentMode = false;
    this._feverShown = false;
    this._lastUrgentSec = 99;
    this._hitStopTimer = 0;

    this._bindInputs();
  }

  _mats() {
    return BIOME_3D_MATS[this.biome] || BIOME_3D_MATS.tropical;
  }

  // ==================== PROCEDURAL 3D TEXTURES & STADIUM HELPERS ====================
  _hexStr(hexInt) {
    return `#${(hexInt >>> 0).toString(16).padStart(6, '0')}`;
  }

  _makeFloorTexture(style, colA, colB, accent) {
    const key = `${style}:${colA}:${colB}:${accent}`;
    if (this._texCache.has(key)) return this._texCache.get(key);
    if (typeof document === 'undefined') return null;

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const cA = this._hexStr(colA);
    const cB = this._hexStr(colB);
    const cAcc = this._hexStr(accent);

    if (style === 'checker') {
      const cells = 8;
      const step = 512 / cells;
      for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? cA : cB;
          ctx.fillRect(x * step, y * step, step, step);
          // Crisp LEGO/Mario glossy tile inner bevel highlight
          ctx.strokeStyle = 'rgba(255,255,255,0.09)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x * step + 3, y * step + 3, step - 6, step - 6);
        }
      }
      ctx.strokeStyle = cAcc;
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 500, 500);
      // Subtle center stadium star emblem
      ctx.beginPath();
      ctx.arc(256, 256, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (style === 'court') {
      const planks = 12;
      const pw = 512 / planks;
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 === 0 ? cA : cB;
        ctx.fillRect(i * pw, 0, pw, 512);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = 7;
      ctx.strokeRect(18, 18, 476, 476);
      ctx.beginPath();
      ctx.moveTo(18, 256);
      ctx.lineTo(494, 256);
      ctx.stroke();
      ctx.strokeStyle = cAcc;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(256, 256, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 256, 18, 0, Math.PI * 2);
      ctx.fillStyle = cAcc;
      ctx.globalAlpha = 0.5;
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (style === 'rings') {
      ctx.fillStyle = cA;
      ctx.fillRect(0, 0, 512, 512);
      for (let r = 240; r >= 40; r -= 50) {
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.fillStyle = (r / 50) % 2 === 0 ? cB : cA;
        ctx.fill();
        ctx.strokeStyle = cAcc;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Radial championship spokes
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(256, 256);
        ctx.lineTo(256 + Math.cos(a) * 245, 256 + Math.sin(a) * 245);
        ctx.stroke();
      }
    } else if (style === 'track') {
      ctx.fillStyle = cB;
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = cA;
      ctx.fillRect(24, 0, 464, 512);
      ctx.strokeStyle = cAcc;
      ctx.lineWidth = 8;
      ctx.setLineDash([28, 22]);
      [128, 256, 384].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 512);
        ctx.stroke();
      });
      ctx.setLineDash([]);
    } else if (style === 'pitch') {
      const stripes = 8;
      const sw = 512 / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? cA : cB;
        ctx.fillRect(i * sw, 0, sw, 512);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, 484, 484);
      ctx.beginPath();
      ctx.moveTo(256, 14);
      ctx.lineTo(256, 498);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 256, 76, 0, Math.PI * 2);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    this._texCache.set(key, tex);
    return tex;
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
    const tex = this._makeFloorTexture(style, pal.deck, pal.deckAlt || pal.deck, pal.rim);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.9, d),
      new THREE.MeshStandardMaterial({
        map: tex || null,
        color: tex ? 0xffffff : pal.deck,
        roughness: 0.42,
        metalness: 0.14
      })
    );
    deck.position.y = -0.45;
    deck.receiveShadow = true;
    g.add(deck);

    // Sculptural dark-metallic beveled Arena Pedestal Under-Skirt & glowing under-rim!
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.65, 1.35, d + 0.65),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.65 })
    );
    skirt.position.y = -1.55;
    const underTrim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.78, 0.16, d + 0.78),
      new THREE.MeshBasicMaterial({ color: pal.rim, transparent: true, opacity: 0.65 })
    );
    underTrim.position.y = -1.05;
    g.add(skirt, underTrim);

    // Glowing perimeter bumper rails
    const railMat = new THREE.MeshStandardMaterial({ color: pal.rim, emissive: pal.rim, emissiveIntensity: 0.95, roughness: 0.3 });
    const fb = new THREE.BoxGeometry(w + 0.5, 0.42, 0.34);
    const lr = new THREE.BoxGeometry(0.34, 0.42, d + 0.5);
    const top = new THREE.Mesh(fb, railMat); top.position.set(0, 0.14, -d / 2);
    const bot = new THREE.Mesh(fb, railMat); bot.position.set(0, 0.14, d / 2);
    const left = new THREE.Mesh(lr, railMat); left.position.set(-w / 2, 0.14, 0);
    const right = new THREE.Mesh(lr, railMat); right.position.set(w / 2, 0.14, 0);
    g.add(top, bot, left, right);

    // 4 Corner Stadium Totem Beacons (metallic post + glowing orb + neon halo ring)
    const postMat = new THREE.MeshStandardMaterial({ color: pal.pillar, emissive: pal.pillar, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.45 });
    const orbMat = new THREE.MeshStandardMaterial({ color: pal.accent || pal.rim, emissive: pal.accent || pal.rim, emissiveIntensity: 1.5, roughness: 0.2 });
    const ringMat = new THREE.MeshBasicMaterial({ color: pal.rim });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cx = (sx * w) / 2;
      const cz = (sz * d) / 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.5, 10), postMat);
      p.position.set(cx, 1.25, cz);
      p.castShadow = true;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), orbMat);
      orb.position.set(cx, 2.75, cz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 18), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, 2.45, cz);
      g.add(p, orb, ring);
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
    this.scene.minigameGroup.traverse((obj) => {
      if (!obj.isMesh) return;
      const mat = obj.material;
      if (mat && !mat.transparent) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        // Prevent excessive neon self-illumination from flattening real 3D directional shading & shadows!
        if (mat.isMeshStandardMaterial && typeof mat.emissiveIntensity === 'number' && mat.emissiveIntensity > 0.72) {
          mat.emissiveIntensity = 0.52 + (mat.emissiveIntensity - 0.72) * 0.25;
        }
      }
    });
  }

  _makeJumbotronTexture(title, accentHex) {
    if (typeof document === 'undefined') return null;
    const key = `jumbo:${title}:${accentHex}`;
    if (this._texCache.has(key)) return this._texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 160;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 768, 160);
    grad.addColorStop(0, '#070b1a');
    grad.addColorStop(0.5, '#131d3b');
    grad.addColorStop(1, '#070b1a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 160);
    // Subtle LED scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < 160; y += 6) ctx.fillRect(0, y, 768, 2);
    // Neon outer bezel
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 756, 148);
    // Side neon equalizer accents
    ctx.fillStyle = accentHex;
    for (let b = 0; b < 5; b++) {
      const h = 24 + ((b * 19) % 52);
      ctx.fillRect(26 + b * 14, 128 - h, 8, h);
      ctx.fillRect(734 - b * 14, 128 - h, 8, h);
    }
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(title, 384, 68);
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = accentHex;
    ctx.fillText('★ CHAOS VERSE CHAMPIONSHIP STADIUM ★', 384, 120);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._texCache.set(key, tex);
    return tex;
  }

  _buildStadiumBackdrop(radius, pal) {
    const group = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.55 });
    const lampMat = new THREE.MeshStandardMaterial({ color: pal.accent || pal.rim, emissive: pal.accent || pal.rim, emissiveIntensity: 1.7 });

    // Open-Front Amphitheater Stadium Backdrop:
    // ALL pylons, floodlight cones, pennants, bleachers & crowd orbs sit strictly along the BACK & SIDES (z <= 0)
    // so NOTHING can EVER clip in front of low or angled mini-game cameras on the +Z side!
    const beamMat = new THREE.MeshBasicMaterial({
      color: pal.accent || pal.rim,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // 6 Illuminated Stadium Light Pylons + Animated Sweeping Floodlight Cones along the back/side arc (z <= 0)
    const pylonCount = 6;
    for (let i = 0; i < pylonCount; i++) {
      const ang = -Math.PI * 0.94 + (i / (pylonCount - 1)) * (Math.PI * 0.88);
      const x = Math.cos(ang) * radius;
      const z = Math.sin(ang) * radius; // strictly <= 0 (back & side rim only)
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.5, 9.2, 8), towerMat);
      tower.position.set(x, 2.4, z);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), lampMat);
      lamp.position.set(x, 7.2, z);
      group.add(tower, lamp);

      if (i === 1 || i === 4) {
        // Volumetric halogen floodlight cone angling inward from the back corners toward arena center
        const cone = new THREE.Mesh(new THREE.ConeGeometry(3.1, 11.0, 14, 1, true), beamMat);
        cone.position.set(x * 0.78, 3.8, z * 0.78);
        cone.lookAt(0, 0, 0);
        cone.rotateX(-Math.PI / 2);
        group.add(cone);
        this._floodlights.push({ cone, baseRotZ: cone.rotation.z, phase: i * 1.6 });
      }
    }

    // Gleaming 3D Overhead Stadium Jumbotron Arch + Live Illuminated LED Screen spanning the back edge!
    const archMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.78 });
    const archTrimMat = new THREE.MeshBasicMaterial({ color: pal.rim });
    const archSpan = Math.min(20, radius * 1.15);
    const archZ = -radius * 0.88;
    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 10.5, 0.65), archMat);
    archL.position.set(-archSpan / 2, 3.4, archZ);
    const archR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 10.5, 0.65), archMat);
    archR.position.set(archSpan / 2, 3.4, archZ);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 1.2, 2.2, 0.85), archMat);
    archTop.position.set(0, 9.0, archZ);
    const archStrip = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 0.6, 0.24, 0.96), archTrimMat);
    archStrip.position.set(0, 7.82, archZ);
    group.add(archL, archR, archTop, archStrip);

    // Live LED Jumbotron Screen mounted directly on the front face of the back arch!
    const jumboTitle = this.gameMeta ? `${this.gameMeta.icon} ${this.gameMeta.shortName.toUpperCase()}` : 'CHAOS VERSE';
    const jumboTex = this._makeJumbotronTexture(jumboTitle, this.gameMeta?.color || '#00e5ff');
    if (jumboTex) {
      const ledScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(archSpan * 0.88, 1.82),
        new THREE.MeshBasicMaterial({ map: jumboTex })
      );
      ledScreen.position.set(0, 9.0, archZ + 0.45);
      group.add(ledScreen);
    }

    // Drifting Glowing Ambient Stadium Sparkles strictly along the back/side upper rim!
    const sparkCols = [0xffe600, 0x00e5ff, pal.accent || pal.rim];
    const sparkGeo = new THREE.OctahedronGeometry(0.16, 0);
    for (let s = 0; s < 18; s++) {
      const sa = -Math.PI * 0.94 + (s / 17) * (Math.PI * 0.88);
      const sr = radius * (0.85 + (s % 3) * 0.12);
      const sy = 2.6 + (s % 5) * 1.1;
      const sm = new THREE.Mesh(
        sparkGeo,
        new THREE.MeshBasicMaterial({ color: sparkCols[s % sparkCols.length], transparent: true, opacity: 0.72 })
      );
      sm.position.set(Math.cos(sa) * sr, sy, Math.sin(sa) * sr);
      group.add(sm);
      this._stadiumSparks.push({ mesh: sm, baseY: sy, speed: 1.4 + (s % 4) * 0.45, phase: s * 0.8 });
    }

    // Festive Colored Pennant Flags strictly along the BACK amphitheater skyline (never on the +Z camera side!)
    const flagCols = [0xffe600, 0x00e5ff, 0xff2a54, 0x00ff9d, 0xbd00ff];
    const flagCount = 11;
    for (let f = 0; f < flagCount; f++) {
      const fa = -Math.PI * 0.92 + (f / (flagCount - 1)) * (Math.PI * 0.84);
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 1.05, 3),
        new THREE.MeshBasicMaterial({ color: flagCols[f % flagCols.length] })
      );
      flag.rotation.x = Math.PI;
      flag.position.set(Math.cos(fa) * (radius + 0.55), 6.6, Math.sin(fa) * (radius + 0.55));
      group.add(flag);
    }

    // REAL 3-TIERED MARIO PARTY / LEGO STADIUM GRANDSTANDS (open-front back semicircle — 0% camera occlusion!)
    const standStepMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });
    const standTrimMat = new THREE.MeshStandardMaterial({ color: pal.rim, emissive: pal.rim, emissiveIntensity: 0.35, roughness: 0.3 });
    for (let tier = 0; tier < 3; tier++) {
      const tr = radius + 1.3 + tier * 1.35;
      const ty = -1.6 + tier * 0.95;
      const bench = new THREE.Mesh(new THREE.TorusGeometry(tr, 0.58, 8, 36, Math.PI), standStepMat);
      bench.rotation.x = -Math.PI / 2;
      bench.position.y = ty;
      const rail = new THREE.Mesh(new THREE.TorusGeometry(tr - 0.36, 0.08, 6, 36, Math.PI), standTrimMat);
      rail.rotation.x = -Math.PI / 2;
      rail.position.y = ty + 0.52;
      group.add(bench, rail);
    }

    // 30 Sculpted 2-Part Toy Spectators (glossy body + cute bobbing head!) cheering across the 3 grandstand tiers!
    const crowdColors = [0x00e5ff, 0xffe600, 0xff2a54, 0x00ff9d, 0xbd00ff, 0xf97316];
    const bodyGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.56, 8);
    const headGeo = new THREE.SphereGeometry(0.24, 10, 8);
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.35 });
    for (let tier = 0; tier < 2; tier++) {
      const count = 15;
      const tr = radius + 1.3 + tier * 1.35;
      const baseY = -1.0 + tier * 0.95;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.95 + (i / (count - 1)) * (Math.PI * 0.9);
        const col = crowdColors[(i + tier * 3) % crowdColors.length];
        const fan = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.32 }));
        body.position.y = 0.28;
        const head = new THREE.Mesh(headGeo, skinMat);
        head.position.y = 0.72;
        fan.add(body, head);
        fan.position.set(Math.cos(ang) * tr, baseY, Math.sin(ang) * tr);
        group.add(fan);
        this._crowdOrbs.push({ mesh: fan, baseY, speed: 3.4 + ((i + tier) % 5) * 0.65, phase: i * 0.55 + tier });
      }
    }

    // LUSH GROUNDED 3D BIOME HORIZON WORLD (eliminates floating-in-empty-void Flash look!)
    const biomeHorizon = {
      tropical: { sea: 0x0284c7, land: 0x22c55e, rock: 0xd97706, prop: 'palm' },
      frost: { sea: 0x1d4ed8, land: 0xe0f2fe, rock: 0x64748b, prop: 'pine' },
      volcano: { sea: 0xb91c1c, land: 0x292524, rock: 0x44403c, prop: 'spire' },
      sky: { sea: 0x38bdf8, land: 0xfef3c7, rock: 0xf59e0b, prop: 'pillar' },
      haunted: { sea: 0x1e1b4b, land: 0x3b0764, rock: 0x4c1d95, prop: 'spire' },
      candy: { sea: 0xf472b6, land: 0xfbcfe8, rock: 0xec4899, prop: 'candy' },
      cyber: { sea: 0x090d1f, land: 0x1e293b, rock: 0x0f172a, prop: 'tower' },
      classic_v1: { sea: 0x0c1428, land: 0x1e293b, rock: 0x334155, prop: 'tower' }
    }[this.biome] || { sea: 0x0284c7, land: 0x22c55e, rock: 0x64748b, prop: 'palm' };

    // Wide grounded ocean / magma / cloud floor plane far below the arena!
    const horizonFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(78, 78, 0.8, 36),
      new THREE.MeshStandardMaterial({
        color: biomeHorizon.sea,
        emissive: this.biome === 'volcano' ? 0xdc2626 : biomeHorizon.sea,
        emissiveIntensity: this.biome === 'volcano' ? 0.45 : 0.14,
        roughness: 0.22,
        metalness: 0.28
      })
    );
    horizonFloor.position.y = -4.8;
    horizonFloor.receiveShadow = true;
    group.add(horizonFloor);

    // 7 Sculpted Surrounding Biome Islands/Cliffs + Stylized 3D Biome Trees/Props along the back/side horizon!
    const landMat = new THREE.MeshStandardMaterial({ color: biomeHorizon.land, roughness: 0.65 });
    const rockMat = new THREE.MeshStandardMaterial({ color: biomeHorizon.rock, roughness: 0.72 });
    const leafMat = new THREE.MeshStandardMaterial({ color: this.biome === 'frost' ? 0x0f766e : 0x16a34a, roughness: 0.55 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

    for (let k = 0; k < 7; k++) {
      const ka = -Math.PI * 0.98 + (k / 6) * (Math.PI * 0.96);
      const dist = radius + 11.5 + (k % 2) * 5.0;
      const ix = Math.cos(ka) * dist;
      const iz = Math.sin(ka) * dist;
      const isle = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 4.2, 9), rockMat);
      base.position.y = -2.4;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.85, 9), landMat);
      cap.position.y = -0.1;
      isle.add(base, cap);

      // Stylized biome landmark prop on each surrounding island!
      if (biomeHorizon.prop === 'palm') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 4.2, 7), trunkMat);
        trunk.position.y = 2.1;
        trunk.rotation.z = k % 2 === 0 ? 0.14 : -0.14;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.3, 7), leafMat);
        crown.position.set(k % 2 === 0 ? -0.35 : 0.35, 4.3, 0);
        isle.add(trunk, crown);
      } else if (biomeHorizon.prop === 'pine') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.6, 7), trunkMat);
        trunk.position.y = 0.9;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.0, 7), leafMat);
        c1.position.y = 2.5;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.5, 7), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
        c2.position.y = 4.1;
        isle.add(trunk, c1, c2);
      } else if (biomeHorizon.prop === 'candy') {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.6, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
        stick.position.y = 1.9;
        const swirl = new THREE.Mesh(
          new THREE.CylinderGeometry(1.4, 1.4, 0.45, 16),
          new THREE.MeshStandardMaterial({ color: k % 2 === 0 ? 0xec4899 : 0x2dd4bf, roughness: 0.2 })
        );
        swirl.rotation.x = Math.PI / 2;
        swirl.position.y = 4.0;
        isle.add(stick, swirl);
      } else if (biomeHorizon.prop === 'pillar') {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 5.2, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 }));
        col.position.y = 2.7;
        isle.add(col);
      } else {
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(1.8, 5.8, 6),
          new THREE.MeshStandardMaterial({ color: biomeHorizon.rock, emissive: pal.rim, emissiveIntensity: 0.25, roughness: 0.45 })
        );
        spire.position.y = 3.0;
        isle.add(spire);
      }
      isle.position.set(ix, -0.5, iz);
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
      if (e.target.closest('button')) return;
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

  // ==================== LAUNCH & PRACTICE ====================
  start(gameId, allPlayers, localHumans, onSubmit, biome = 'tropical') {
    this.practiceMode = false;
    this.onPracticeExit = null;
    this.biome = biome || 'tropical';
    this._launch3DShowdown(gameId, allPlayers, localHumans, onSubmit);
  }

  startPractice(gameId, pilotOrRoster, onExit, biome = 'tropical') {
    this.practiceMode = true;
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
    this.active = true;
    this.practiceEnded = false;
    this.gameMeta = MINIGAME_ROSTER.find((g) => g.id === gameId) || MINIGAME_ROSTER[0];
    this.allPilots = (allPlayers || []).map((p) => ({ ...p }));
    this.localHumans = (localHumans || []).map((p) => ({ ...p }));
    this.currentPilot = this.localHumans[0] || this.allPilots[0] || null;
    this.onSubmit = onSubmit;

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
    this._urgentMode = false;
    this._feverShown = false;
    this._lastUrgentSec = 99;
    this._hitStopTimer = 0;
    this.remoteInputs.forEach((r) => {
      r.dx = 0; r.dy = 0; r.actionHeld = false; r.dashPressed = false;
    });

    this.dom.modal.classList.remove('hidden');
    this.dom.resultsArea.classList.add('hidden');
    this.dom.playArea.classList.remove('hidden');
    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.signalBanner?.classList.add('hidden');

    this.dom.badge.textContent = this.practiceMode
      ? `3D QUICK-PLAY · ${this.gameMeta.badge}`
      : `LIVE 3D SHOWDOWN · ${this.gameMeta.badge}`;
    this.dom.title.textContent = `${this.gameMeta.icon} ${this.gameMeta.title}`;
    this.dom.title.style.color = this.gameMeta.color;
    this.dom.subtitle.textContent = this.gameMeta.subtitle;
    this.dom.feedback.textContent = '';
    this.dom.practiceControls?.classList.toggle('hidden', !this.practiceMode);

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
      trivia: null,
      signal: null,
      signalLabel: null
    };
    this.onPhoneMetaChange?.(this.phoneMeta);

    if (this.localHumans.length === 0) {
      this.dom.activePilot.textContent = 'Live 4-Bot 3D Arena Battle!';
    } else if (this.localHumans.length === 1) {
      this.dom.activePilot.textContent = `${this.localHumans[0].name}: Xbox Stick / Phone Controller / WASD · ${this.gameMeta.actionLabel}`;
    } else {
      const hints = ['Xbox #1 / Phone #1 / WASD', 'Xbox #2 / Phone #2', 'Xbox #3 / Phone #3', 'Xbox #4 / Phone #4'];
      this.dom.activePilot.textContent = this.localHumans.map((p, i) => `${p.name} (${hints[i] || 'Pad'})`).join('  ·  ');
    }

    const runner = ALL_GAMES[this.gameMeta.id] || ALL_GAMES.BUMPER_BRAWL;
    runner(this);
    // Auto-equip signature 3D held gear for iconic melee/vehicle games!
    const gid = this.gameMeta.id;
    if (gid === 'WHACK_A_BOT' || gid === 'CRATE_SMASH') {
      this.allPilots.forEach((p) => this._equipHeroGear(p.id, 'mallet'));
    } else if (gid === 'BOXING_RING') {
      this.allPilots.forEach((p) => this._equipHeroGear(p.id, 'gloves'));
    } else if (gid === 'SUMO_BLADE') {
      this.allPilots.forEach((p) => this._equipHeroGear(p.id, 'sword'));
    } else if (gid === 'HOVER_RACE') {
      this.allPilots.forEach((p) => this._equipHeroGear(p.id, 'kart'));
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
    let cd = 2.4;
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

    this.scene.onMinigameTick = (dt, elapsed) => {
      if (!this.active) return;
      if (this._hitStopTimer > 0) {
        this._hitStopTimer = Math.max(0, this._hitStopTimer - dt);
        return;
      }
      this._tickJuice(dt, elapsed);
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
        const step = cd > 1.6 ? 3 : cd > 0.85 ? 2 : cd > 0.15 ? 1 : 0;
        if (step !== lastShown) {
          lastShown = step;
          if (this.dom.signalBanner) {
            this.dom.signalBanner.classList.remove('hidden');
            this.dom.signalBanner.style.color = step === 0 ? '#00ff9d' : '#ffe600';
            this.dom.signalBanner.style.borderColor = step === 0 ? '#00ff9d' : '#ffe600';
            this.dom.signalBanner.textContent = step === 0 ? '⚡ GO!' : `⏱️ ${step}  ·  ${ctrlHint}`;
          }
          if (step === 0) sfx.quickDrawGo();
          else sfx.diceTick();
        }
        if (cd <= 0) {
          if (targetCamPos && this.scene.minigameCamera) this.scene.minigameCamera.pos.copy(targetCamPos);
          this.dom.signalBanner?.classList.add('hidden');
          this.remoteInputs.forEach((r) => { r.dashPressed = false; });
        }
        return;
      }
      tickFn(dt, elapsed);

      // Subtle Dynamic Mario Party Action Camera (gentle centroid tracking on non-scrolling arenas!)
      const isChaseCam = ['HOVER_RACE', 'BOULDER_RUN', 'BRIDGE_BALANCE', 'LAVA_CLIMB'].includes(this.gameMeta?.id);
      if (!isChaseCam && targetCamPos && this.scene.minigameCamera && this.allPilots.length > 0) {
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
          this.scene.minigameCamera.pos.z = THREE.MathUtils.lerp(this.scene.minigameCamera.pos.z, targetCamPos.z + cz, Math.min(1, dt * 3.2));
        }
      }
    };
  }

  _syncMech3D(r, dt, yBase = 0.2, opts = null) {
    const pv = this.scene.playerVisuals[r.pilot.id];
    if (!pv) return;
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

    // Color-coded Mario Party / LEGO Party 3D Player Ground Ring under every pilot's feet!
    if (this.scene?.minigameGroup) {
      let ring = this._playerRings.get(r.pilot.id);
      if (!ring) {
        ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.92, 0.08, 8, 24),
          new THREE.MeshBasicMaterial({ color: r.pilot.color, transparent: true, opacity: 0.82 })
        );
        ring.rotation.x = Math.PI / 2;
        this.scene.minigameGroup.add(ring);
        this._playerRings.set(r.pilot.id, ring);
      }
      ring.visible = pv.group.visible && (r.alive !== false);
      const ringY = r.airborne ? Math.max(0.07, (r.groundY ?? 0.2) - 0.13) : Math.max(0.07, yBase - 0.13);
      ring.position.set(r.x, ringY, r.z);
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

  _updateLiveHUD(timeLeft, entries) {
    // Mid-Match Nintendo/LEGO "🔥 FEVER TIME!" Escalation Flash at final 8 seconds!
    if (!this._feverShown && timeLeft > 5.5 && timeLeft <= 8.2) {
      this._feverShown = true;
      if (this.dom.signalBanner && this.gameMeta?.id !== 'RED_LIGHT_DASH' && this.gameMeta?.id !== 'HEXAGON_HEAT' && this.gameMeta?.id !== 'PIZZA_DELIVERY') {
        this.dom.signalBanner.classList.remove('hidden');
        this.dom.signalBanner.style.color = '#ffe600';
        this.dom.signalBanner.style.borderColor = '#ff2a54';
        this.dom.signalBanner.textContent = '🔥 FINAL FRENZY — SPEED UP!';
        sfx.bonus();
        setTimeout(() => {
          if (this.active && this.dom.signalBanner?.textContent?.includes('FINAL FRENZY')) {
            this.dom.signalBanner.classList.add('hidden');
          }
        }, 1450);
      }
    }

    // Dramatic Final-5-Seconds Heartbeat Tick + Stadium Hype Mode!
    const isUrgent = timeLeft > 0 && timeLeft <= 5.0;
    this._urgentMode = isUrgent;
    if (isUrgent) {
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

      this.dom.liveScores.innerHTML = entries
        .map(
          (e, idx) => {
            const isLeader = hasLeader && nums[idx] === maxNum;
            return `
          <div class="mg-score-chip ${e.out ? 'out' : ''} ${isLeader ? 'leading' : ''}" style="--chip-col:${e.hex}">
            <span class="mg-chip-name" style="color:${e.hex}">${isLeader ? '👑 ' : ''}${e.name}</span>
            <span class="mg-chip-val">${e.val}</span>
          </div>`;
          }
        )
        .join('');
    }
  }

  _finishPartyMatch(scoreMap, headline) {
    this.scene.onMinigameTick = null;
    this.padAnswerHandler = null;
    this._urgentMode = false;
    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.timer?.classList?.remove('urgent');
    if (this.dom.signalBanner) {
      this.dom.signalBanner.classList.remove('hidden');
      this.dom.signalBanner.style.color = '#ffe600';
      this.dom.signalBanner.style.borderColor = '#ffe600';
      this.dom.signalBanner.textContent = '🏁 FINISH!';
    }
    sfx.bonus();

    // 3D Victory Celebration Spotlight, Spinning Golden Crown, Cheering Pose & Live Confetti above the #1 Winner!
    const sortedPilots = [...this.allPilots].sort((a, b) => (scoreMap.get(b.id) ?? 0) - (scoreMap.get(a.id) ?? 0));
    const topWinner = sortedPilots[0];
    const winnerPv = topWinner ? this.scene?.playerVisuals?.[topWinner.id] : null;
    if (topWinner && winnerPv) {
      const wp = winnerPv.group.position;
      const baseY = wp.y;
      winnerPv.poseMode = 'celebrate';
      this.scene.spawn3DBurst({ x: wp.x, y: Math.max(1.2, baseY + 1.5), z: wp.z }, 0xffe600, 44);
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

  showResults(ranking) {
    this.dom.playArea.classList.add('hidden');
    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.signalBanner?.classList.add('hidden');
    this.dom.resultsArea.classList.remove('hidden');
    const medals = ['🥇', '🥈', '🥉', '4️⃣'];
    this.dom.resultsList.innerHTML = ranking
      .map(
        (r, i) => `
      <div class="podium-row ${i === 0 ? 'first' : ''}">
        <span>${medals[i]} <span style="color:${r.player.hex}">${r.player.name}</span></span>
        <span>${r.score} pts · <span style="color:#00ff9d">+${r.bonus} ⚡</span></span>
      </div>`
      )
      .join('');
  }

  hide(restorePlayers = null) {
    this.active = false;
    this.practiceMode = false;
    this.currentPilot = null;
    this.padAnswerHandler = null;
    this.phoneMeta = null;
    this.onPhoneMetaChange?.(null);
    this.dom.triviaDeck?.classList.add('hidden');
    this.dom.signalBanner?.classList.add('hidden');
    this.dom.timer?.classList?.remove('urgent');
    this.dom.modal.classList.add('hidden');
    this.allPilots.forEach((p) => {
      const pv = this.scene?.playerVisuals?.[p.id];
      if (pv) {
        pv.group.scale.set(1, 1, 1);
        pv.group.visible = true;
      }
    });
    if (this.scene?.minigameActive) {
      this.scene.exitMinigameStage(restorePlayers);
    }
  }
}
