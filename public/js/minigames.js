// Chaos Verse — Full-Screen 3D WebGL Party Mini-Game Suite (Three.js)
// Inspired by Mario Party, Pummel Party & Jackbox Party Pack
// Zero 2D Flash boxes · Real 3D Hover-Mechs, 3D Arenas, 3D Physics, Shadows & HDR Bloom!

import * as THREE from 'three';
import { sfx } from './audio.js';
import { gamepad } from './gamepad.js';
import { getMedalForScore, recordArcadeHighScore } from './profile.js';

export const MINIGAME_ROSTER = [
  {
    id: 'BUMPER_BRAWL',
    title: 'BUMPER BALLS KNOCKOUT',
    shortName: 'Bumper Balls',
    icon: '🏐',
    subtitle: 'Move + SPACE / Click / Xbox A / Phone Action to ram rivals off the shrinking 3D island!',
    badge: '3D · MARIO × PUMMEL',
    color: '#ff5e00'
  },
  {
    id: 'HEX_COLLAPSE',
    title: 'CRUMBLE FLOOR SURVIVAL',
    shortName: 'Crumble Floor',
    icon: '🧱',
    subtitle: 'Scramble across floating 3D slabs as warning tiles shake & plummet into the abyss!',
    badge: '3D · MARIO PARTY',
    color: '#00e5ff'
  },
  {
    id: 'HAZARD_GAUNTLET',
    title: 'HAZARD GAUNTLET',
    shortName: 'Hazard Gauntlet',
    icon: '☄️',
    subtitle: 'Dodge 3D plasma beams & falling flaming meteors while scooping floating Gold Stars!',
    badge: '3D · PUMMEL PARTY',
    color: '#ff2a54'
  },
  {
    id: 'TREASURE_RUSH',
    title: 'TREASURE RUSH BRAWL',
    shortName: 'Treasure Rush',
    icon: '💰',
    subtitle: 'Grab 3D Gold Coins & Treasure Chests, bump rivals back, and dodge Spiked Bombs!',
    badge: '3D · MARIO × PUMMEL',
    color: '#ffe600'
  },
  {
    id: 'TURF_TRAIL',
    title: 'TURF WAR TRAIL',
    shortName: 'Turf Trail',
    icon: '🎨',
    subtitle: 'Zoom across the 3D arena raising glowing light-walls — trap rivals without crashing!',
    badge: '3D · PUMMEL PARTY',
    color: '#38bdf8'
  },
  {
    id: 'RED_LIGHT_DASH',
    title: 'RED LIGHT, CHAOS LIGHT',
    shortName: 'Red Light Dash',
    icon: '🚦',
    subtitle: 'HOLD SPACE / Click / Xbox A / Phone Action on 🟢 GREEN — FREEZE on 🔴 RED!',
    badge: '3D · MARIO PARTY',
    color: '#00ff9d'
  },
  {
    id: 'BOMB_TAG',
    title: 'HOT POTATO BOMB PASS',
    shortName: 'Hot Potato',
    icon: '💣',
    subtitle: 'Flee the ticking 3D Chaos Bomb — or ram a rival to pass it before detonation!',
    badge: '3D · PUMMEL PARTY',
    color: '#ff00c8'
  },
  {
    id: 'TRIVIA_BLITZ',
    title: 'CHAOS TRIVIA BLITZ',
    shortName: 'Trivia Blitz',
    icon: '🧠',
    subtitle: '3D Game-Show Stage! Pick A/B/C/D fast (Click, Keys 1–4, Xbox X/Y/A/B, or Phone)!',
    badge: '3D · JACKBOX',
    color: '#bd00ff'
  }
];

const BIOME_3D_MATS = {
  tropical: { deck: 0xb6864c, rim: 0x0284c7, tile: 0xc9965b, pillar: 0xd97706 },
  frost: { deck: 0x3b6e9c, rim: 0x38bdf8, tile: 0x4f86b8, pillar: 0x0284c7 },
  volcano: { deck: 0x2b120e, rim: 0xff5500, tile: 0x3f1914, pillar: 0xff4500 },
  sky: { deck: 0x475569, rim: 0xfacc15, tile: 0x64748b, pillar: 0xf59e0b },
  haunted: { deck: 0x26153d, rim: 0x4ade80, tile: 0x361f54, pillar: 0x9333ea },
  candy: { deck: 0x9d174d, rim: 0xfef08a, tile: 0xbe185d, pillar: 0x2dd4bf },
  classic_v1: { deck: 0x162038, rim: 0x00e5ff, tile: 0x1e293b, pillar: 0xff2a54 },
  cyber: { deck: 0x0f172e, rim: 0x00ffea, tile: 0x16203c, pillar: 0x00e5ff }
};

const TRIVIA_BANK = [
  { q: 'Which planet in our solar system has the most moons?', opts: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], ans: 1 },
  { q: 'In Mario Kart, which shell specifically targets the racer in 1st place?', opts: ['Red Shell', 'Green Shell', 'Blue Spiny Shell', 'Gold Shell'], ans: 2 },
  { q: 'What is the fastest land animal on Earth?', opts: ['Cheetah', 'Pronghorn', 'Greyhound', 'Ostrich'], ans: 0 },
  { q: 'Which gas makes up about 78% of Earth’s atmosphere?', opts: ['Oxygen', 'Carbon Dioxide', 'Argon', 'Nitrogen'], ans: 3 },
  { q: 'In Minecraft, what tool tier is required to mine Obsidian?', opts: ['Iron Pickaxe', 'Gold Pickaxe', 'Diamond Pickaxe', 'Stone Pickaxe'], ans: 2 },
  { q: 'How many hearts does an octopus have?', opts: ['One', 'Two', 'Three', 'Four'], ans: 2 },
  { q: 'Which console launched the 4-player couch party board game genre in 1998?', opts: ['PlayStation 1', 'Nintendo 64', 'Sega Saturn', 'Dreamcast'], ans: 1 },
  { q: 'What is the hardest naturally occurring substance on Earth?', opts: ['Titanium', 'Quartz', 'Obsidian', 'Diamond'], ans: 3 },
  { q: 'Which country is home to the Great Barrier Reef?', opts: ['Brazil', 'Australia', 'Indonesia', 'Mexico'], ans: 1 },
  { q: 'In Chess, which piece can ONLY move diagonally?', opts: ['Rook', 'Knight', 'Bishop', 'Queen'], ans: 2 },
  { q: 'What color is a giraffe’s tongue?', opts: ['Pink', 'Purple-Black', 'Yellow', 'Bright Red'], ans: 1 },
  { q: 'Which iconic hero is famous for collecting Gold Rings?', opts: ['Crash Bandicoot', 'Sonic', 'Pac-Man', 'Mega Man'], ans: 1 },
  { q: 'Which metal is liquid at standard room temperature?', opts: ['Mercury', 'Lead', 'Aluminum', 'Zinc'], ans: 0 },
  { q: 'What is the tallest mountain above sea level on Earth?', opts: ['K2', 'Kilimanjaro', 'Mount Everest', 'Denali'], ans: 2 },
  { q: 'Which of these fruits is botanically classified as a berry?', opts: ['Strawberry', 'Banana', 'Raspberry', 'Cherry'], ans: 1 },
  { q: 'In Pokémon, which type is super effective against Water?', opts: ['Fire', 'Ground', 'Electric', 'Ice'], ans: 2 },
  { q: 'Which ocean is the largest and deepest on Earth?', opts: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], ans: 3 },
  { q: 'How many strings does a standard acoustic guitar have?', opts: ['4', '5', '6', '8'], ans: 2 },
  { q: 'In bowling, what are three consecutive strikes called?', opts: ['Eagle', 'Hat Trick', 'Turkey', 'Jackpot'], ans: 2 },
  { q: 'Which Chaos Verse tactical item steals a Chaos Star from a rival?', opts: ['Dual Dice', 'EMP Mine', 'Star Siphon', 'Precision Rig'], ans: 2 }
];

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

    this._bindInputs();
  }

  _mats() {
    return BIOME_3D_MATS[this.biome] || BIOME_3D_MATS.tropical;
  }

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
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyI', 'KeyJ', 'KeyK', 'KeyL', 'Space', 'Enter'].includes(
          e.code
        )
      ) {
        this.keys.add(e.code);
        if (e.code === 'Space') {
          e.preventDefault();
          const p0 = this.localHumans[0]?.id ?? 0;
          if (this.remoteInputs[p0]) this.remoteInputs[p0].dashPressed = true;
        }
        if (e.code === 'Enter' && this.localHumans[1]) {
          const p1 = this.localHumans[1].id;
          if (this.remoteInputs[p1]) this.remoteInputs[p1].dashPressed = true;
        }
        if (e.code !== 'Space' && e.code !== 'Enter') this.pointerWorld = null;
      }
      if (['1', '2', '3', '4'].includes(e.key) && this.padAnswerHandler) {
        const p0 = this.localHumans[0]?.id ?? 0;
        this.padAnswerHandler(p0, Number(e.key) - 1);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Full-screen 3D WebGL pointer raycast onto the live 3D arena floor!
    window.addEventListener('pointermove', (e) => {
      if (!this.active || !this.scene) return;
      this.pointerWorld = this.scene.projectPointerToArena(e.clientX, e.clientY, 0.2);
    });

    window.addEventListener('pointerdown', (e) => {
      if (!this.active || !this.scene) return;
      if (e.target.closest?.('button')) return;
      this.pointerDown = true;
      this.pointerWorld = this.scene.projectPointerToArena(e.clientX, e.clientY, 0.2);
      const p0 = this.localHumans[0]?.id ?? 0;
      if (this.remoteInputs[p0]) this.remoteInputs[p0].dashPressed = true;
    });

    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
    });
    window.addEventListener('pointercancel', () => {
      this.pointerDown = false;
    });

    // Multi-Xbox Gamepad discrete buttons (Dash + Trivia A/B/C/D)
    gamepad.onEvent((evt) => {
      if (!this.active || evt.type !== 'press') return;
      const seatIdx = evt.padIndex || 0;
      const pilot = this.localHumans[seatIdx] || this.localHumans[0];
      if (!pilot) return;
      if (this.padAnswerHandler) {
        const map = { X: 0, LEFT: 0, Y: 1, UP: 1, A: 2, DOWN: 2, B: 3, RIGHT: 3 };
        if (map[evt.button] !== undefined) this.padAnswerHandler(pilot.id, map[evt.button]);
      } else if (evt.button === 'A' || evt.button === 'RT') {
        if (this.remoteInputs[pilot.id]) this.remoteInputs[pilot.id].dashPressed = true;
      }
    });
  }

  start(gameId, allPlayers, localHumans, onSubmit, biome = 'tropical') {
    this.practiceMode = false;
    this.onPracticeExit = null;
    this.biome = biome || 'tropical';
    this._launch3DShowdown(gameId, allPlayers, localHumans, onSubmit);
  }

  startPractice(gameId, pilot, onExit, biome = 'tropical') {
    this.practiceMode = true;
    this.onPracticeExit = onExit;
    this.biome = biome || 'tropical';
    const practiceRoster = [
      { ...pilot, id: 0, shape: pilot.shape || 'valkyrie', color: pilot.color || 0xff2a54, hex: pilot.hex || '#ff2a54', isBot: false },
      { id: 1, name: 'CYBER-X', shape: 'sentinel', color: 0x00e5ff, hex: '#00e5ff', isBot: true },
      { id: 2, name: 'VOLT', shape: 'striker', color: 0xffe600, hex: '#ffe600', isBot: true },
      { id: 3, name: 'VEX', shape: 'phantom', color: 0xbd00ff, hex: '#bd00ff', isBot: true }
    ];
    this._launch3DShowdown(gameId, practiceRoster, [practiceRoster[0]], null);
  }

  _launch3DShowdown(gameId, allPlayers, localHumans, onSubmit) {
    this.active = true;
    this.gameMeta = MINIGAME_ROSTER.find((g) => g.id === gameId) || MINIGAME_ROSTER[0];
    this.allPilots = (allPlayers || []).map((p) => ({ ...p }));
    this.localHumans = (localHumans || []).map((p) => ({ ...p }));
    this.currentPilot = this.localHumans[0] || this.allPilots[0] || null;
    this.onSubmit = onSubmit;

    this.keys.clear();
    this.pointerWorld = null;
    this.pointerDown = false;
    this.padAnswerHandler = null;
    this.remoteInputs.forEach((r) => {
      r.dx = 0; r.dy = 0; r.actionHeld = false; r.dashPressed = false;
    });

    // Show non-blocking full-screen 3D HUD & hide lobby/board HUD chrome during the 3D arena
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
      trivia: null
    };
    this.onPhoneMetaChange?.(this.phoneMeta);

    if (this.localHumans.length === 0) {
      this.dom.activePilot.textContent = 'Live 4-Bot 3D Arena Battle!';
    } else if (this.localHumans.length === 1) {
      this.dom.activePilot.textContent = `${this.localHumans[0].name}: WASD / Mouse / Xbox Stick / Phone Controller`;
    } else {
      const hints = ['WASD', 'Arrows', 'IJKL', 'Mouse'];
      this.dom.activePilot.textContent = this.localHumans.map((p, i) => `${p.name} (${hints[i] || 'Pad'})`).join('  ·  ');
    }

    switch (this.gameMeta.id) {
      case 'BUMPER_BRAWL': return this._run3DBumperBrawl();
      case 'HEX_COLLAPSE': return this._run3DHexCollapse();
      case 'HAZARD_GAUNTLET': return this._run3DHazardGauntlet();
      case 'TREASURE_RUSH': return this._run3DTreasureRush();
      case 'TURF_TRAIL': return this._run3DTurfTrail();
      case 'RED_LIGHT_DASH': return this._run3DRedLightDash();
      case 'BOMB_TAG': return this._run3DBombTag();
      case 'TRIVIA_BLITZ': return this._run3DTriviaBlitz();
      default: return this._run3DBumperBrawl();
    }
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

    const pad = gamepad.getPadState(seatIdx);
    if (pad) {
      if (Math.abs(pad.lx) > 0 || Math.abs(pad.ly) > 0) {
        dx += pad.lx;
        dz += pad.ly;
        if (seatIdx === 0) this.pointerWorld = null;
      } else if (pad.dpadX !== 0 || pad.dpadY !== 0) {
        dx += pad.dpadX;
        dz += pad.dpadY;
        if (seatIdx === 0) this.pointerWorld = null;
      }
    }

    const rem = this.remoteInputs[pilotId];
    if (rem && (Math.abs(rem.dx) > 0 || Math.abs(rem.dy) > 0)) {
      dx += rem.dx;
      dz += rem.dy;
      if (seatIdx === 0) this.pointerWorld = null;
    }

    if (Math.hypot(dx, dz) < 0.05 && this.pointerWorld && (this.localHumans.length === 1 ? seatIdx === 0 : seatIdx === 3)) {
      const px = this.pointerWorld.x - ent.x;
      const pz = this.pointerWorld.z - ent.z;
      const dist = Math.hypot(px, pz);
      if (dist > 0.65) {
        dx = px / dist;
        dz = pz / dist;
      }
    }

    const len = Math.hypot(dx, dz);
    if (len > 1) { dx /= len; dz /= len; }
    return { dx, dz };
  }

  _isActionHeld(pilotId, seatIdx) {
    const pad = gamepad.getPadState(seatIdx);
    const rem = this.remoteInputs[pilotId];
    if (pad?.aHeld || rem?.actionHeld) return true;
    if (seatIdx === 0) {
      return this.keys.has('Space') || this.keys.has('KeyD') || this.keys.has('KeyW') || (this.localHumans.length === 1 && (this.keys.has('ArrowRight') || this.pointerDown));
    }
    if (seatIdx === 1) return this.keys.has('ArrowRight') || this.keys.has('ArrowUp') || this.keys.has('Enter');
    if (seatIdx === 2) return this.keys.has('KeyL') || this.keys.has('KeyI');
    if (seatIdx === 3) return this.pointerDown;
    return false;
  }

  _consumeDash(pilotId) {
    const rem = this.remoteInputs[pilotId];
    if (rem?.dashPressed) {
      rem.dashPressed = false;
      return true;
    }
    return false;
  }

  _updateLiveHUD(timeLeft, entries) {
    if (this.dom.timer) this.dom.timer.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
    if (this.dom.liveScores) {
      this.dom.liveScores.innerHTML = entries
        .map(
          (e) => `
          <div class="mg-score-chip ${e.out ? 'out' : ''}" style="--p-hex:${e.hex}">
            <div style="font-size:11px; font-weight:900; color:${e.hex};">${e.name}</div>
            <div style="font-size:14px; font-weight:900; color:#fff;">${e.val}</div>
          </div>`
        )
        .join('');
    }
  }

  _startWith3DCountdown(onLiveTick, initialSync = null, durationSec = 2.2) {
    let cd = durationSec;
    let lastNum = 4;
    if (initialSync) initialSync();
    const sb = this.dom.signalBanner;
    if (sb) {
      sb.classList.remove('hidden');
      sb.style.color = '#ffe600';
      sb.style.borderColor = '#ffe600';
      sb.textContent = '3';
    }
    this.scene.onMinigameTick = (dt, elapsed) => {
      if (!this.active) return;
      if (cd > 0) {
        cd -= dt;
        const num = Math.ceil(cd / (durationSec / 3));
        if (num !== lastNum && num >= 1 && num <= 3) {
          lastNum = num;
          sfx.diceTick();
          if (sb) {
            sb.textContent = String(num);
            sb.style.color = num === 1 ? '#00ff9d' : '#ffe600';
            sb.style.borderColor = num === 1 ? '#00ff9d' : '#ffe600';
          }
        }
        if (cd <= 0) {
          sfx.quickDrawGo();
          if (sb) {
            sb.textContent = 'GO!';
            sb.style.color = '#00ff9d';
            sb.style.borderColor = '#00ff9d';
            setTimeout(() => {
              if (this.gameMeta?.id !== 'RED_LIGHT_DASH') sb.classList.add('hidden');
            }, 520);
          }
        }
        return;
      }
      onLiveTick(dt, elapsed);
    };
  }

  _syncMech3D(r, dt, yPos = 0.25) {
    const pv = this.scene.playerVisuals[r.pilot.id];
    if (!pv) return;
    pv.group.position.set(r.x, yPos, r.z);
    const speed = Math.hypot(r.vx || 0, r.vz || 0);
    if (speed > 0.35) {
      const targetYaw = Math.atan2(r.vx, r.vz);
      pv.group.rotation.y = targetYaw;
    }
    pv.group.rotation.x = THREE.MathUtils.lerp(pv.group.rotation.x, Math.min(0.28, speed * 0.02), dt * 8);
  }

  _buildArenaFloor(w, d, pal) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.7, d),
      new THREE.MeshStandardMaterial({ color: pal.deck, roughness: 0.42, metalness: 0.22 })
    );
    deck.position.y = -0.35;
    deck.receiveShadow = true;
    g.add(deck);

    // Subtle inlaid grid lines on top of the 3D deck
    const grid = new THREE.GridHelper(Math.max(w, d), 12, pal.rim, pal.rim);
    grid.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    grid.position.y = 0.02;
    grid.material.transparent = true;
    grid.material.opacity = 0.22;
    g.add(grid);

    // Beveled glowing stadium border rails
    const railMat = new THREE.MeshStandardMaterial({ color: pal.rim, emissive: pal.rim, emissiveIntensity: 0.9, roughness: 0.2 });
    const north = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.32, 0.32), railMat);
    north.position.set(0, 0.16, -d / 2);
    const south = north.clone();
    south.position.z = d / 2;
    const west = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, d + 0.5), railMat);
    west.position.set(-w / 2, 0.16, 0);
    const east = west.clone();
    east.position.x = w / 2;
    g.add(north, south, west, east);

    // 4 Corner Stadium Pylons
    const pylonMat = new THREE.MeshStandardMaterial({ color: pal.pillar, emissive: pal.pillar, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.4 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.4, 8), pylonMat);
      p.position.set((sx * w) / 2, 1.1, (sz * d) / 2);
      p.castShadow = true;
      g.add(p);
    });

    this.scene.minigameGroup.add(g);
    return g;
  }

  _finishPartyMatch(scoreMap, headline) {
    this.scene.onMinigameTick = null;
    this.padAnswerHandler = null;
    this.dom.signalBanner?.classList.add('hidden');
    this.dom.triviaDeck?.classList.add('hidden');
    sfx.bonus();

    const p0 = this.localHumans[0] || this.allPilots[0];
    const p0Score = Math.max(0, Math.min(100, Math.round(scoreMap.get(p0.id) ?? 50)));
    const rec = recordArcadeHighScore(this.gameMeta.id, p0Score);
    const medal = getMedalForScore(p0Score);

    if (this.practiceMode) {
      const medalTag = medal ? ` ${medal.icon}` : '';
      const recTag = rec.isNewRecord ? ' 🏆 NEW BEST!' : '';
      this.dom.feedback.textContent = `${headline} — ${p0.name}: ${p0Score}/100${medalTag}${recTag}`;
      this.dom.feedback.style.color = p0Score >= 75 ? '#ffe600' : p0Score >= 45 ? '#00ff9d' : '#ff2a54';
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
    this.startPractice(this.gameMeta.id, this.localHumans[0] || { id: 0, name: 'NOVA', hex: '#ff2a54' }, this.onPracticeExit, this.biome);
  }

  exitPractice() {
    sfx.click();
    const cb = this.onPracticeExit;
    this.hide();
    if (cb) cb();
  }

  // ==================== 1. 3D BUMPER BALLS KNOCKOUT ====================
  _run3DBumperBrawl() {
    const DURATION = 13.0;
    const START_R = 10.5;
    const END_R = 4.6;
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.5 }, { x: 0, y: 0, z: 0 }, this.allPilots);

    // 3D Shrinking Biome Island Platform
    const islandGroup = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(START_R, START_R * 0.92, 1.1, 48),
      new THREE.MeshStandardMaterial({ color: pal.deck, roughness: 0.45, metalness: 0.15 })
    );
    disc.position.y = -0.55;
    disc.receiveShadow = true;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(START_R, 0.24, 12, 56),
      new THREE.MeshStandardMaterial({ color: pal.rim, emissive: pal.rim, emissiveIntensity: 1.1 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(START_R * 0.45, 0.08, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.05;
    islandGroup.add(disc, rim, innerRing);
    this.scene.minigameGroup.add(islandGroup);

    // 3D Bumper Bubbles around each Hover-Mech!
    const racers = this.allPilots.map((p, i) => {
      const a = (i / Math.max(1, this.allPilots.length)) * Math.PI * 2 + Math.PI / 4;
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(1.22, 20, 16),
        new THREE.MeshStandardMaterial({
          color: p.color,
          emissive: p.color,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.28,
          roughness: 0.1,
          metalness: 0.2
        })
      );
      this.scene.minigameGroup.add(bubble);
      return {
        pilot: p,
        seatIdx: this._humanSeatOf(p.id),
        x: Math.cos(a) * 5.2,
        y: 0.22,
        z: Math.sin(a) * 5.2,
        vx: 0,
        vy: 0,
        vz: 0,
        r: 1.15,
        dashCd: 0,
        alive: true,
        score: 100,
        bubble
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      racers.forEach((r) => {
        this._syncMech3D(r, 0.016, 0.22);
        r.bubble.position.set(r.x, 1.0, r.z);
      });
      this._updateLiveHUD(
        DURATION,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' }))
      );
    };
    this._startWith3DCountdown((dt) => {
      if (!this.active) return;
      elapsed += dt;
      const curR = START_R - (START_R - END_R) * Math.min(1, elapsed / DURATION);
      const scaleR = curR / START_R;
      islandGroup.scale.set(scaleR, 1, scaleR);

      racers.forEach((r) => {
        const pv = this.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          // Physical 3D tumble fall into the ocean/lava below!
          r.vy -= 28 * dt;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.z += r.vz * dt;
          if (pv) {
            pv.group.position.set(r.x, r.y, r.z);
            pv.group.rotation.x += 6 * dt;
            pv.group.rotation.z += 5 * dt;
          }
          r.bubble.visible = false;
          return;
        }

        if (r.dashCd > 0) r.dashCd -= dt;
        let dx = 0;
        let dz = 0;

        if (r.seatIdx !== -1) {
          const v = this._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (this._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.3;
            const len = Math.hypot(dx, dz);
            const bx = len > 0.1 ? dx / len : -r.x / Math.max(0.5, Math.hypot(r.x, r.z));
            const bz = len > 0.1 ? dz / len : -r.z / Math.max(0.5, Math.hypot(r.x, r.z));
            r.vx += bx * 17.5;
            r.vz += bz * 17.5;
            sfx.boost();
            this.scene.spawn3DShockwave({ x: r.x, y: 0.2, z: r.z }, r.pilot.hex);
          }
        } else {
          const distC = Math.hypot(r.x, r.z);
          if (distC > curR * 0.62) {
            dx = -r.x / Math.max(0.1, distC);
            dz = -r.z / Math.max(0.1, distC);
          } else {
            let tgt = null;
            let bestD = Infinity;
            racers.forEach((o) => {
              if (!o.alive || o === r) return;
              const d = Math.hypot(o.x - r.x, o.z - r.z);
              if (d < bestD) { bestD = d; tgt = o; }
            });
            if (tgt) {
              dx = (tgt.x - r.x) / Math.max(0.1, bestD);
              dz = (tgt.z - r.z) / Math.max(0.1, bestD);
              if (bestD < 4.5 && r.dashCd <= 0 && Math.random() < 0.04) {
                r.dashCd = 1.9;
                r.vx += dx * 14.5;
                r.vz += dz * 14.5;
              }
            }
          }
        }

        r.vx += dx * 28 * dt;
        r.vz += dz * 28 * dt;
        r.vx *= Math.pow(0.14, dt);
        r.vz *= Math.pow(0.14, dt);
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        this._syncMech3D(r, dt, 0.22);
        r.bubble.position.set(r.x, 1.0, r.z);
      });

      // Elastic 3D Bumper Collisions!
      for (let i = 0; i < racers.length; i++) {
        const a = racers[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < racers.length; j++) {
          const b = racers[j];
          if (!b.alive) continue;
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          const minD = a.r + b.r;
          if (dist > 0 && dist < minD) {
            const nx = dx / dist;
            const nz = dz / dist;
            const overlap = minD - dist;
            a.x -= nx * overlap * 0.5;
            a.z -= nz * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.z += nz * overlap * 0.5;
            const relV = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
            const imp = Math.max(12.5, relV * 1.5);
            a.vx -= nx * imp; a.vz -= nz * imp;
            b.vx += nx * imp; b.vz += nz * imp;
            sfx.diceLand(3);
            this.scene.triggerShake(0.28, 0.16);
            this.scene.spawn3DBurst({ x: (a.x + b.x) / 2, y: 1.0, z: (a.z + b.z) / 2 }, 0xffe600, 12);
          }
        }
      }

      let aliveCount = 0;
      racers.forEach((r) => {
        if (!r.alive) return;
        if (Math.hypot(r.x, r.z) > curR + 0.35) {
          r.alive = false;
          r.vy = 2.5;
          r.score = Math.round(18 + (elapsed / DURATION) * 70);
          sfx.laserHit();
          this.scene.triggerShake(0.45, 0.25);
          this.scene.spawn3DBurst({ x: r.x, y: 0.6, z: r.z }, r.pilot.color, 26);
        } else {
          aliveCount++;
        }
      });

      this._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: r.alive ? 'IN' : 'OUT', out: !r.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => {
          if (r.alive) {
            const cBonus = Math.round((1 - Math.min(1, Math.hypot(r.x, r.z) / curR)) * 14);
            scores.set(r.pilot.id, aliveCount === 1 ? 100 : Math.min(100, 85 + cBonus));
          } else {
            scores.set(r.pilot.id, r.score);
          }
        });
        this._finishPartyMatch(scores, '🏆 KNOCKOUT COMPLETE!');
      }
    }, syncStart);
  }

  // ==================== 2. 3D CRUMBLE FLOOR SURVIVAL ====================
  _run3DHexCollapse() {
    const DURATION = 12.0;
    const COLS = 6;
    const ROWS = 5;
    const SIZE = 2.6;
    const GAP = 0.22;
    const STEP = SIZE + GAP;
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: 0, y: 18.5, z: 17.5 }, { x: 0, y: 0, z: 0.5 }, this.allPilots);

    const cells = [];
    const baseMat = new THREE.MeshStandardMaterial({ color: pal.tile, roughness: 0.4, metalness: 0.18 });
    const warnMat = new THREE.MeshStandardMaterial({ color: 0xff8800, emissive: 0xff5500, emissiveIntensity: 1.2, roughness: 0.3 });

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = (c - (COLS - 1) / 2) * STEP;
        const z = (r - (ROWS - 1) / 2) * STEP;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(SIZE, 0.55, SIZE), baseMat);
        mesh.position.set(x, -0.28, z);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.scene.minigameGroup.add(mesh);
        cells.push({ r, c, x, z, mesh, state: 'solid', timer: 0, fallVy: 0 });
      }
    }

    const halfW = ((COLS - 1) * STEP + SIZE) / 2;
    const halfD = ((ROWS - 1) * STEP + SIZE) / 2;

    // 4 Colored 3D Racing Lane Stripes!
    this.allPilots.forEach((p, i) => {
      const z = (i - 1.5) * 2.5;
      const lane = new THREE.Mesh(
        new THREE.BoxGeometry(21.4, 0.06, 1.55),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.35, roughness: 0.5 })
      );
      lane.position.set(0, 0.04, z);
      this.scene.minigameGroup.add(lane);
    });

    const racers = this.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: this._humanSeatOf(p.id),
      x: ((i - 1.5) * 3.2),
      y: 0.2,
      z: (i % 2 === 0 ? -1.8 : 1.8),
      vx: 0,
      vy: 0,
      vz: 0,
      alive: true,
      score: 100
    }));

    let elapsed = 0;
    let waveTimer = 0.7;
    const syncStart = () => {
      racers.forEach((r) => this._syncMech3D(r, 0.016, 0.2));
      this._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' })));
    };

    this._startWith3DCountdown((dt) => {
      if (!this.active) return;
      elapsed += dt;

      waveTimer -= dt;
      if (waveTimer <= 0) {
        const solid = cells.filter((c) => c.state === 'solid');
        const count = Math.min(Math.max(0, solid.length - 4), 2 + Math.floor(elapsed / 2.4));
        for (let k = 0; k < count; k++) {
          const pick = solid.splice(Math.floor(Math.random() * solid.length), 1)[0];
          if (pick) {
            pick.state = 'warn';
            pick.timer = 0.95;
            pick.mesh.material = warnMat;
          }
        }
        waveTimer = Math.max(0.45, 0.98 - elapsed * 0.04);
      }

      cells.forEach((cell) => {
        if (cell.state === 'warn') {
          cell.timer -= dt;
          cell.mesh.position.x = cell.x + (Math.random() - 0.5) * 0.14;
          cell.mesh.position.z = cell.z + (Math.random() - 0.5) * 0.14;
          if (cell.timer <= 0) {
            cell.state = 'gone';
            cell.timer = 2.8;
            cell.fallVy = -1.5;
          }
        } else if (cell.state === 'gone') {
          cell.timer -= dt;
          cell.fallVy -= 24 * dt;
          cell.mesh.position.y += cell.fallVy * dt;
          cell.mesh.rotation.x += 2.2 * dt;
          cell.mesh.rotation.z += 1.6 * dt;
          if (cell.timer <= 0) {
            cell.state = 'solid';
            cell.mesh.material = baseMat;
            cell.mesh.position.set(cell.x, -0.28, cell.z);
            cell.mesh.rotation.set(0, 0, 0);
          }
        }
      });

      let aliveCount = 0;
      racers.forEach((r) => {
        const pv = this.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          r.vy -= 28 * dt;
          r.y += r.vy * dt;
          if (pv) {
            pv.group.position.set(r.x, r.y, r.z);
            pv.group.rotation.x += 5 * dt;
          }
          return;
        }

        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = this._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
        } else {
          // Find current cell; if warning/gone, run toward nearest solid 3D slab!
          let cur = cells[0];
          let minD = Infinity;
          cells.forEach((c) => {
            const d = Math.hypot(c.x - r.x, c.z - r.z);
            if (d < minD) { minD = d; cur = c; }
          });
          if (cur.state !== 'solid') {
            let best = null;
            let bestD = Infinity;
            cells.forEach((c) => {
              if (c.state !== 'solid') return;
              const d = Math.hypot(c.x - r.x, c.z - r.z);
              if (d < bestD) { bestD = d; best = c; }
            });
            if (best && bestD > 0.2) {
              dx = (best.x - r.x) / bestD;
              dz = (best.z - r.z) / bestD;
            }
          }
        }

        r.vx = dx * 9.5;
        r.vz = dz * 9.5;
        r.x = Math.max(-halfW + 0.5, Math.min(halfW - 0.5, r.x + r.vx * dt));
        r.z = Math.max(-halfD + 0.5, Math.min(halfD - 0.5, r.z + r.vz * dt));
        this._syncMech3D(r, dt, 0.2);

        // Check tile underneath
        let under = null;
        let minD = Infinity;
        cells.forEach((c) => {
          const d = Math.hypot(c.x - r.x, c.z - r.z);
          if (d < minD) { minD = d; under = c; }
        });
        if (under && under.state === 'gone') {
          r.alive = false;
          r.score = Math.round(16 + (elapsed / DURATION) * 72);
          sfx.laserHit();
          this.scene.spawn3DBurst({ x: r.x, y: 0.4, z: r.z }, r.pilot.color, 20);
        } else {
          aliveCount++;
        }
      });

      this._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: r.alive ? 'SAFE' : 'FELL', out: !r.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.alive ? 100 : r.score));
        this._finishPartyMatch(scores, '🧱 CRUMBLE FLOOR SURVIVED!');
      }
    }, syncStart);
  }

  // ==================== 3. 3D HAZARD GAUNTLET ====================
  _run3DHazardGauntlet() {
    const DURATION = 12.0;
    const W = 18;
    const D = 14;
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.0 }, { x: 0, y: 0, z: 0 }, this.allPilots);
    this._buildArenaFloor(W, D, pal);

    const racers = this.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: this._humanSeatOf(p.id),
      x: (i - 1.5) * 3.6,
      z: 2.0,
      vx: 0,
      vz: 0,
      invuln: 0,
      score: 90
    }));

    const beams = [];
    const meteors = [];
    const stars = [];
    let elapsed = 0;
    let beamTimer = 0.8;
    let meteorTimer = 0.55;
    let starTimer = 1.2;

    const syncStart = () => {
      racers.forEach((r) => this._syncMech3D(r, 0.016, 0.2));
      this._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' })));
    };

    this._startWith3DCountdown((dt) => {
      if (!this.active) return;
      elapsed += dt;

      beamTimer -= dt;
      if (beamTimer <= 0) {
        const alongX = Math.random() < 0.5;
        const pos = alongX ? (Math.random() - 0.5) * (D - 2.4) : (Math.random() - 0.5) * (W - 2.4);
        const len = alongX ? W : D;
        const mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, len, 10),
          new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.75 })
        );
        if (alongX) { mesh.rotation.z = Math.PI / 2; mesh.position.set(0, 0.85, pos); }
        else { mesh.rotation.x = Math.PI / 2; mesh.position.set(pos, 0.85, 0); }
        this.scene.minigameGroup.add(mesh);
        beams.push({ alongX, pos, warn: 0.85, fire: 0.45, mesh, hitSet: new Set() });
        beamTimer = Math.max(0.75, 1.45 - elapsed * 0.05);
      }

      meteorTimer -= dt;
      if (meteorTimer <= 0) {
        const tx = (Math.random() - 0.5) * (W - 2.6);
        const tz = (Math.random() - 0.5) * (D - 2.6);
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.95, 0),
          new THREE.MeshStandardMaterial({ color: 0xff5500, emissive: 0xff2200, emissiveIntensity: 1.4, roughness: 0.5 })
        );
        rock.position.set(tx, 16, tz);
        const targetRing = new THREE.Mesh(
          new THREE.RingGeometry(0.9, 1.3, 24),
          new THREE.MeshBasicMaterial({ color: 0xff2a54, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        targetRing.rotation.x = -Math.PI / 2;
        targetRing.position.set(tx, 0.08, tz);
        this.scene.minigameGroup.add(rock, targetRing);
        meteors.push({ x: tx, y: 16, z: tz, vy: 15 + Math.random() * 5, rock, targetRing });
        meteorTimer = Math.max(0.38, 0.75 - elapsed * 0.025);
      }

      starTimer -= dt;
      if (starTimer <= 0 && stars.length < 3) {
        const sx = (Math.random() - 0.5) * (W - 3.5);
        const sz = (Math.random() - 0.5) * (D - 3.5);
        const mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.65, 0),
          new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.1 })
        );
        mesh.position.set(sx, 1.0, sz);
        this.scene.minigameGroup.add(mesh);
        stars.push({ x: sx, z: sz, mesh });
        starTimer = 1.8;
      }

      // Update 3D Mechs
      racers.forEach((r) => {
        if (r.invuln > 0) r.invuln -= dt;
        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = this._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx; dz = v.dz;
        } else {
          let fx = 0; let fz = 0;
          beams.forEach((b) => {
            const d = b.alongX ? r.z - b.pos : r.x - b.pos;
            if (Math.abs(d) < 2.6) {
              if (b.alongX) fz += Math.sign(d || 1) * 1.8;
              else fx += Math.sign(d || 1) * 1.8;
            }
          });
          meteors.forEach((m) => {
            const d = Math.hypot(r.x - m.x, r.z - m.z);
            if (d < 3.0) { fx += ((r.x - m.x) / Math.max(0.2, d)) * 2.0; fz += ((r.z - m.z) / Math.max(0.2, d)) * 2.0; }
          });
          if (stars.length > 0 && Math.hypot(fx, fz) < 0.3) {
            const d = Math.hypot(stars[0].x - r.x, stars[0].z - r.z);
            fx += (stars[0].x - r.x) / Math.max(0.2, d);
            fz += (stars[0].z - r.z) / Math.max(0.2, d);
          }
          const len = Math.hypot(fx, fz);
          if (len > 0.1) { dx = fx / len; dz = fz / len; }
        }

        r.vx = dx * 10.5;
        r.vz = dz * 10.5;
        r.x = Math.max(-W / 2 + 1, Math.min(W / 2 - 1, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1, Math.min(D / 2 - 1, r.z + r.vz * dt));
        this._syncMech3D(r, dt, 0.2);
      });

      // Beams
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        if (b.warn > 0) {
          b.warn -= dt;
          if (b.warn <= 0) {
            b.mesh.scale.set(5.5, 1, 5.5);
            b.mesh.material.color.setHex(0xff2a54);
            b.mesh.material.opacity = 0.95;
            sfx.laserHit();
          }
        } else {
          b.fire -= dt;
          racers.forEach((r) => {
            if (!b.hitSet.has(r.pilot.id) && r.invuln <= 0) {
              const d = b.alongX ? Math.abs(r.z - b.pos) : Math.abs(r.x - b.pos);
              if (d < 1.25) {
                b.hitSet.add(r.pilot.id);
                r.invuln = 0.7;
                r.score = Math.max(10, r.score - 15);
                this.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 16);
                this.scene.triggerShake(0.32, 0.2);
              }
            }
          });
          if (b.fire <= 0) {
            this.scene.minigameGroup.remove(b.mesh);
            beams.splice(i, 1);
          }
        }
      }

      // Meteors
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.y -= m.vy * dt;
        m.rock.position.y = m.y;
        m.rock.rotation.x += 4 * dt;
        m.rock.rotation.z += 3 * dt;
        if (m.y <= 0.8) {
          this.scene.spawn3DBurst({ x: m.x, y: 0.6, z: m.z }, 0xff6600, 18);
          this.scene.spawn3DShockwave({ x: m.x, y: 0.1, z: m.z }, '#ff5500');
          racers.forEach((r) => {
            if (r.invuln <= 0 && Math.hypot(r.x - m.x, r.z - m.z) < 2.1) {
              r.invuln = 0.7;
              r.score = Math.max(10, r.score - 14);
              sfx.laserHit();
              this.scene.triggerShake(0.35, 0.22);
            }
          });
          this.scene.minigameGroup.remove(m.rock, m.targetRing);
          meteors.splice(i, 1);
        }
      }

      // Stars
      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.mesh.rotation.y += 3.2 * dt;
        st.mesh.position.y = 1.0 + Math.sin(elapsed * 5 + i) * 0.22;
        for (const r of racers) {
          if (Math.hypot(r.x - st.x, r.z - st.z) < 1.55) {
            r.score = Math.min(100, r.score + 10);
            sfx.orbPickup(true);
            this.scene.spawn3DBurst({ x: st.x, y: 1.0, z: st.z }, 0xffe600, 14);
            this.scene.minigameGroup.remove(st.mesh);
            stars.splice(i, 1);
            break;
          }
        }
      }

      this._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `${Math.round(r.score)} pts` }))
      );

      if (elapsed >= DURATION) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.score));
        this._finishPartyMatch(scores, '☄️ GAUNTLET SURVIVED!');
      }
    }, syncStart);
  }

  // ==================== 4. 3D TREASURE RUSH BRAWL ====================
  _run3DTreasureRush() {
    const DURATION = 12.0;
    const W = 18;
    const D = 14;
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.0 }, { x: 0, y: 0, z: 0 }, this.allPilots);
    this._buildArenaFloor(W, D, pal);

    const racers = this.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: this._humanSeatOf(p.id),
      x: (i - 1.5) * 3.8,
      z: 0,
      vx: 0,
      vz: 0,
      invuln: 0,
      score: 12
    }));

    const items = [];
    const spawnLoot = () => {
      const roll = Math.random();
      const kind = roll < 0.22 ? 'chest' : roll < 0.42 ? 'bomb' : 'coin';
      let mesh;
      if (kind === 'chest') {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.72, 0.75),
          new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.2, metalness: 0.7, roughness: 0.2 })
        );
      } else if (kind === 'bomb') {
        mesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.62, 0),
          new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff0033, emissiveIntensity: 1.5, roughness: 0.3 })
        );
      } else {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 0.18, 16),
          new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00c8ff, emissiveIntensity: 1.1, metalness: 0.6, roughness: 0.2 })
        );
        mesh.rotation.x = Math.PI / 2;
      }
      const x = (Math.random() - 0.5) * (W - 3.0);
      const z = (Math.random() - 0.5) * (D - 3.0);
      mesh.position.set(x, 0.85, z);
      this.scene.minigameGroup.add(mesh);
      items.push({ kind, x, z, vx: (Math.random() - 0.5) * 2.5, vz: (Math.random() - 0.5) * 2.5, mesh });
    };
    for (let i = 0; i < 11; i++) spawnLoot();

    let elapsed = 0;
    const syncStart = () => {
      racers.forEach((r) => this._syncMech3D(r, 0.016, 0.2));
      this._updateLiveHUD(
        DURATION,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' }))
      );
    };
    this._startWith3DCountdown((dt) => {
      if (!this.active) return;
      elapsed += dt;

      racers.forEach((r) => {
        if (r.invuln > 0) r.invuln -= dt;
        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = this._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx; dz = v.dz;
        } else {
          let best = null;
          let bestVal = -Infinity;
          items.forEach((it) => {
            if (it.kind === 'bomb') return;
            const d = Math.hypot(it.x - r.x, it.z - r.z);
            const val = (it.kind === 'chest' ? 2.2 : 1.0) / Math.max(0.8, d);
            if (val > bestVal) { bestVal = val; best = it; }
          });
          if (best) {
            const d = Math.hypot(best.x - r.x, best.z - r.z);
            dx = (best.x - r.x) / Math.max(0.1, d);
            dz = (best.z - r.z) / Math.max(0.1, d);
          }
        }
        r.vx = r.vx * 0.82 + dx * 10.5 * 0.18;
        r.vz = r.vz * 0.82 + dz * 10.5 * 0.18;
        r.x = Math.max(-W / 2 + 1, Math.min(W / 2 - 1, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1, Math.min(D / 2 - 1, r.z + r.vz * dt));
        this._syncMech3D(r, dt, 0.2);
      });

      // Rival body-check bumps!
      for (let i = 0; i < racers.length; i++) {
        for (let j = i + 1; j < racers.length; j++) {
          const a = racers[i]; const b = racers[j];
          const dx = b.x - a.x; const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0 && d < 1.8) {
            const nx = dx / d; const nz = dz / d;
            a.vx -= nx * 9; a.vz -= nz * 9;
            b.vx += nx * 9; b.vz += nz * 9;
          }
        }
      }

      items.forEach((it) => {
        it.x += it.vx * dt;
        it.z += it.vz * dt;
        if (Math.abs(it.x) > W / 2 - 1.2) it.vx *= -1;
        if (Math.abs(it.z) > D / 2 - 1.2) it.vz *= -1;
        it.mesh.position.set(it.x, 0.85 + Math.sin(elapsed * 4 + it.x) * 0.16, it.z);
        it.mesh.rotation.y += 2.8 * dt;

        for (const r of racers) {
          if (Math.hypot(r.x - it.x, r.z - it.z) < 1.5) {
            if (it.kind === 'bomb') {
              if (r.invuln <= 0) {
                r.invuln = 0.7;
                r.score = Math.max(0, r.score - 12);
                sfx.mineExplode();
                this.scene.spawn3DBurst({ x: r.x, y: 0.9, z: r.z }, 0xff2a54, 20);
                this.scene.triggerShake(0.35, 0.22);
              }
            } else {
              r.score = Math.min(100, r.score + (it.kind === 'chest' ? 18 : 8));
              sfx.orbPickup(it.kind === 'chest');
              this.scene.spawn3DBurst({ x: it.x, y: 0.9, z: it.z }, it.kind === 'chest' ? 0xffe600 : 0x00e5ff, 14);
            }
            it.x = (Math.random() - 0.5) * (W - 3.0);
            it.z = (Math.random() - 0.5) * (D - 3.0);
            break;
          }
        }
      });

      this._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `${Math.round(r.score)} pts` }))
      );

      if (elapsed >= DURATION) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.score));
        this._finishPartyMatch(scores, '💰 TREASURE RUSH COMPLETE!');
      }
    }, syncStart);
  }

  // ==================== 5. 3D TURF WAR TRAIL ====================
  _run3DTurfTrail() {
    const DURATION = 12.0;
    const COLS = 22;
    const ROWS = 18;
    const CELL = 0.85;
    const W = COLS * CELL;
    const D = ROWS * CELL;
    const grid = new Int8Array(COLS * ROWS);
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: 0, y: 19.5, z: 16.5 }, { x: 0, y: 0, z: 0 }, this.allPilots);
    this._buildArenaFloor(W, D, pal);

    const starts = [
      { gx: 4, gz: Math.floor(ROWS / 2), dx: 1, dz: 0 },
      { gx: COLS - 5, gz: Math.floor(ROWS / 2), dx: -1, dz: 0 },
      { gx: Math.floor(COLS / 2), gz: 3, dx: 0, dz: 1 },
      { gx: Math.floor(COLS / 2), gz: ROWS - 4, dx: 0, dz: -1 }
    ];

    const wallGeo = new THREE.BoxGeometry(CELL * 0.88, 0.85, CELL * 0.88);
    const cycles = this.allPilots.map((p, i) => {
      const s = starts[i % 4];
      const wallMat = new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.38, roughness: 0.28, metalness: 0.15 });
      return { pilot: p, seatIdx: this._humanSeatOf(p.id), gx: s.gx, gz: s.gz, dx: s.dx, dz: s.dz, alive: true, score: 100, wallMat };
    });

    const cellToWorld = (gx, gz) => ({ x: (gx - COLS / 2 + 0.5) * CELL, z: (gz - ROWS / 2 + 0.5) * CELL });
    const dropWall = (c, gx, gz) => {
      const pos = cellToWorld(gx, gz);
      const m = new THREE.Mesh(wallGeo, c.wallMat);
      m.position.set(pos.x, 0.42, pos.z);
      this.scene.minigameGroup.add(m);
    };
    cycles.forEach((c, idx) => { grid[c.gz * COLS + c.gx] = idx + 1; dropWall(c, c.gx, c.gz); });

    const isFree = (x, z) => x >= 0 && x < COLS && z >= 0 && z < ROWS && grid[z * COLS + x] === 0;
    let elapsed = 0;
    let stepAcc = 0;
    const STEP_DT = 0.115;
    const syncStart = () => {
      cycles.forEach((c) => {
        const p = cellToWorld(c.gx, c.gz);
        this._syncMech3D({ pilot: c.pilot, x: p.x, z: p.z, vx: c.dx * 5, vz: c.dz * 5 }, 0.016, 0.25);
      });
      this._updateLiveHUD(DURATION, cycles.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: 'READY' })));
    };

    this._startWith3DCountdown((dt) => {
      if (!this.active) return;
      elapsed += dt;
      stepAcc += dt;

      cycles.forEach((c) => {
        if (!c.alive) return;
        const pos = cellToWorld(c.gx, c.gz);
        if (c.seatIdx !== -1) {
          const v = this._readHumanVector3D(c.pilot.id, c.seatIdx, pos);
          if (Math.hypot(v.dx, v.dz) > 0.35) {
            let ix = 0; let iz = 0;
            if (Math.abs(v.dx) > Math.abs(v.dz)) ix = Math.sign(v.dx);
            else iz = Math.sign(v.dz);
            if (ix !== 0 && ix !== -c.dx) { c.dx = ix; c.dz = 0; }
            else if (iz !== 0 && iz !== -c.dz) { c.dz = iz; c.dx = 0; }
          }
        } else {
          if (!isFree(c.gx + c.dx, c.gz + c.dz) || (!isFree(c.gx + c.dx * 2, c.gz + c.dz * 2) && Math.random() < 0.6) || Math.random() < 0.03) {
            const dirs = [{ dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 }]
              .filter((d) => !(d.dx === -c.dx && d.dz === -c.dz) && isFree(c.gx + d.dx, c.gz + d.dz));
            if (dirs.length) { const pick = dirs[Math.floor(Math.random() * dirs.length)]; c.dx = pick.dx; c.dz = pick.dz; }
          }
        }
      });

      while (stepAcc >= STEP_DT) {
        stepAcc -= STEP_DT;
        cycles.forEach((c, idx) => {
          if (!c.alive) return;
          const nx = c.gx + c.dx;
          const nz = c.gz + c.dz;
          if (!isFree(nx, nz)) {
            c.alive = false;
            c.score = Math.round(18 + (elapsed / DURATION) * 70);
            const p = cellToWorld(c.gx, c.gz);
            sfx.mineExplode();
            this.scene.spawn3DBurst({ x: p.x, y: 0.9, z: p.z }, c.pilot.color, 26);
            this.scene.spawn3DShockwave({ x: p.x, y: 0.2, z: p.z }, c.pilot.hex);
            const pv = this.scene.playerVisuals[c.pilot.id];
            if (pv) pv.group.visible = false;
          } else {
            c.gx = nx; c.gz = nz;
            grid[nz * COLS + nx] = idx + 1;
            dropWall(c, nx, nz);
          }
        });
      }

      cycles.forEach((c) => {
        if (!c.alive) return;
        const p = cellToWorld(c.gx, c.gz);
        this._syncMech3D({ pilot: c.pilot, x: p.x, z: p.z, vx: c.dx * 5, vz: c.dz * 5 }, dt, 0.25);
      });

      const aliveCount = cycles.filter((c) => c.alive).length;
      this._updateLiveHUD(
        DURATION - elapsed,
        cycles.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: c.alive ? 'LIVE' : 'CRASH', out: !c.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        cycles.forEach((c) => scores.set(c.pilot.id, c.alive ? 100 : c.score));
        this._finishPartyMatch(scores, '🎨 TURF WAR COMPLETE!');
      }
    }, syncStart);
  }

  // ==================== 6. 3D RED LIGHT, CHAOS LIGHT ====================
  _run3DRedLightDash() {
    const DURATION = 14.0;
    const START_X = -10.5;
    const FINISH_X = 10.5;
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: -1, y: 12.5, z: 18.5 }, { x: 1.2, y: 1.0, z: 0 }, this.allPilots);
    this._buildArenaFloor(24, 11, pal);

    // 3D Checkered Finish Line Arch
    const archMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const leftP = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5.2, 10), archMat);
    leftP.position.set(FINISH_X, 2.6, -5.2);
    const rightP = leftP.clone();
    rightP.position.z = 5.2;
    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.65, 11.2),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 0.9 })
    );
    crossbar.position.set(FINISH_X, 5.1, 0);
    this.scene.minigameGroup.add(leftP, rightP, crossbar);

    // Giant Floating 3D Biome Guardian Eye at the Finish Line!
    const guardian = new THREE.Group();
    guardian.position.set(FINISH_X + 2.8, 3.8, 0);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 1.8 });
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(1.85, 1), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 }));
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 16), eyeMat);
    iris.position.set(-1.35, 0, 0);
    const scanBeam = new THREE.Mesh(
      new THREE.ConeGeometry(4.5, 22, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff2a54, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
    );
    scanBeam.rotation.z = -Math.PI / 2;
    scanBeam.position.set(-12, -1.5, 0);
    scanBeam.visible = false;
    guardian.add(head, iris, scanBeam);
    this.scene.minigameGroup.add(guardian);

    // 4 Colored 3D Racing Lane Stripes!
    this.allPilots.forEach((p, i) => {
      const z = (i - 1.5) * 2.5;
      const lane = new THREE.Mesh(
        new THREE.BoxGeometry(21.4, 0.06, 1.55),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.35, roughness: 0.5 })
      );
      lane.position.set(0, 0.04, z);
      this.scene.minigameGroup.add(lane);
    });

    const racers = this.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: this._humanSeatOf(p.id),
      x: START_X,
      z: (i - 1.5) * 2.5,
      vx: 0,
      vz: 0,
      stun: 0,
      finishedAt: null,
      aiReact: 0.16 + Math.random() * 0.2
    }));

    let light = 'GREEN';
    let lightTimer = 1.5 + Math.random() * 1.1;
    let redElapsed = 0;
    let elapsed = 0;

    const updateSignalUI = () => {
      const sb = this.dom.signalBanner;
      if (!sb) return;
      sb.classList.remove('hidden');
      const col = light === 'GREEN' ? '#00ff9d' : light === 'YELLOW' ? '#ffe600' : '#ff2a54';
      sb.style.color = col;
      sb.style.borderColor = col;
      sb.textContent =
        light === 'GREEN' ? '🟢 GREEN LIGHT — SPRINT!' : light === 'YELLOW' ? '🟡 READY TO FREEZE...' : '🔴 RED LIGHT — FREEZE!';
      eyeMat.color.set(col);
      eyeMat.emissive.set(col);
      scanBeam.visible = light === 'RED';
      if (this.phoneMeta) {
        this.phoneMeta = { ...this.phoneMeta, signal: light };
        this.onPhoneMetaChange?.(this.phoneMeta);
      }
    };
    const syncStart = () => {
      racers.forEach((r) => this._syncMech3D(r, 0.016, 0.2));
      this._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '0%' })));
    };
    let signalInitialized = false;

    this._startWith3DCountdown((dt) => {
      if (!this.active) return;
      if (!signalInitialized) { signalInitialized = true; updateSignalUI(); }
      elapsed += dt;
      lightTimer -= dt;
      if (lightTimer <= 0) {
        if (light === 'GREEN') { light = 'YELLOW'; lightTimer = 0.5; sfx.diceTick(); }
        else if (light === 'YELLOW') { light = 'RED'; redElapsed = 0; lightTimer = 1.2 + Math.random() * 0.8; sfx.bossAlarm(); }
        else { light = 'GREEN'; lightTimer = 1.3 + Math.random() * 1.1; sfx.quickDrawGo(); }
        updateSignalUI();
      }
      if (light === 'RED') redElapsed += dt;

      // Rotate Guardian smoothly: faces away on GREEN, snaps toward racers on RED!
      const targetYaw = light === 'RED' ? 0 : Math.PI;
      guardian.rotation.y = THREE.MathUtils.lerp(guardian.rotation.y, targetYaw, dt * 11);
      guardian.position.y = 3.8 + Math.sin(elapsed * 3.5) * 0.3;

      let winnerFound = false;
      racers.forEach((r) => {
        if (r.finishedAt != null) { this._syncMech3D(r, dt, 0.2); return; }
        if (r.stun > 0) { r.stun -= dt; r.vx = 0; this._syncMech3D(r, dt, 0.2); return; }

        let sprinting = false;
        if (r.seatIdx !== -1) sprinting = this._isActionHeld(r.pilot.id, r.seatIdx);
        else {
          if (light === 'GREEN') sprinting = true;
          else if (light === 'YELLOW') sprinting = Math.random() < 0.3;
          else if (light === 'RED' && redElapsed < r.aiReact && Math.random() < 0.08) sprinting = true;
        }

        if (sprinting) {
          if (light === 'RED' && redElapsed > 0.16) {
            r.x = Math.max(START_X, r.x - 3.6);
            r.stun = 0.65;
            r.vx = 0;
            sfx.laserHit();
            this.scene.triggerShake(0.32, 0.2);
            this.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 18);
          } else {
            r.vx = 5.4;
            r.x = Math.min(FINISH_X, r.x + r.vx * dt);
            if (r.x >= FINISH_X) {
              r.finishedAt = elapsed;
              winnerFound = true;
              sfx.star();
              this.scene.spawn3DBurst({ x: r.x, y: 1.2, z: r.z }, 0xffe600, 32);
            }
          }
        } else {
          r.vx = 0;
        }
        this._syncMech3D(r, dt, 0.2);
      });

      this._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: `${Math.round(((r.x - START_X) / (FINISH_X - START_X)) * 100)}%`
        }))
      );

      if (elapsed >= DURATION || winnerFound) {
        const scores = new Map();
        racers.forEach((r) => {
          const pct = (r.x - START_X) / (FINISH_X - START_X);
          scores.set(r.pilot.id, r.finishedAt != null ? 100 : Math.max(10, Math.round(pct * 92)));
        });
        this._finishPartyMatch(scores, winnerFound ? '🏁 PHOTO FINISH!' : '🚦 TIME UP!');
      }
    }, syncStart);
  }

  // ==================== 7. 3D HOT POTATO BOMB PASS ====================
  _run3DBombTag() {
    const DURATION = 13.0;
    const W = 18;
    const D = 14;
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.0 }, { x: 0, y: 0, z: 0 }, this.allPilots);
    this._buildArenaFloor(W, D, pal);

    // 4 Glowing 3D Juke Bumper Pillars inside the Hot Potato Arena!
    const pillars = [
      { x: -4.2, z: -2.8, r: 0.95 },
      { x: 4.2, z: -2.8, r: 0.95 },
      { x: -4.2, z: 2.8, r: 0.95 },
      { x: 4.2, z: 2.8, r: 0.95 }
    ];
    const pilMat = new THREE.MeshStandardMaterial({ color: pal.pillar, emissive: pal.pillar, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.4 });
    pillars.forEach((p) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, 2.2, 16), pilMat);
      col.position.set(p.x, 1.1, p.z);
      col.castShadow = true;
      this.scene.minigameGroup.add(col);
    });

    // Floating 3D Pulsing Chaos Bomb + Danger Floor Ring!
    const bombGroup = new THREE.Group();
    const bombBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0xff0033, emissiveIntensity: 1.4, metalness: 0.7, roughness: 0.2 })
    );
    const fuseTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe600 })
    );
    fuseTip.position.y = 0.85;
    bombGroup.add(bombBody, fuseTip);
    this.scene.minigameGroup.add(bombGroup);

    const dangerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.55, 32),
      new THREE.MeshBasicMaterial({ color: 0xff2a54, side: THREE.DoubleSide })
    );
    dangerRing.rotation.x = -Math.PI / 2;
    this.scene.minigameGroup.add(dangerRing);

    const racers = this.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: this._humanSeatOf(p.id),
      x: (i - 1.5) * 4.0,
      z: i % 2 === 0 ? -3.0 : 3.0,
      vx: 0,
      vz: 0,
      score: 100
    }));

    let holderIdx = Math.floor(Math.random() * racers.length);
    let fuse = 3.8;
    let passCd = 0;
    let elapsed = 0;
    const syncStart = () => {
      racers.forEach((r) => this._syncMech3D(r, 0.016, 0.2));
      const h0 = racers[holderIdx];
      bombGroup.position.set(h0.x, 2.75, h0.z);
      dangerRing.position.set(h0.x, 0.08, h0.z);
      this._updateLiveHUD(DURATION, racers.map((r, i) => ({ name: r.pilot.name, hex: r.pilot.hex, val: i === holderIdx ? '💣 IT!' : 'READY' })));
    };

    this._startWith3DCountdown((dt) => {
      if (!this.active) return;
      elapsed += dt;
      if (passCd > 0) passCd -= dt;
      fuse -= dt;

      if (fuse <= 0) {
        const victim = racers[holderIdx];
        victim.score = Math.max(10, victim.score - 28);
        sfx.mineExplode();
        this.scene.triggerShake(0.65, 0.4);
        this.scene.spawn3DBurst({ x: victim.x, y: 1.2, z: victim.z }, 0xff2a54, 38);
        this.scene.spawn3DShockwave({ x: victim.x, y: 0.2, z: victim.z }, '#ff2a54');
        holderIdx = (holderIdx + 1 + Math.floor(Math.random() * (racers.length - 1))) % racers.length;
        fuse = 3.6;
        passCd = 0.65;
      }

      const holder = racers[holderIdx];
      racers.forEach((r, idx) => {
        const isHolder = idx === holderIdx;
        const speed = isHolder ? 11.2 : 10.0;
        let dx = 0; let dz = 0;
        if (r.seatIdx !== -1) {
          const v = this._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx; dz = v.dz;
        } else if (isHolder) {
          let tgt = null; let bestD = Infinity;
          racers.forEach((o, j) => {
            if (j === idx) return;
            const d = Math.hypot(o.x - r.x, o.z - r.z);
            if (d < bestD) { bestD = d; tgt = o; }
          });
          if (tgt) { dx = (tgt.x - r.x) / Math.max(0.1, bestD); dz = (tgt.z - r.z) / Math.max(0.1, bestD); }
        } else {
          const d = Math.hypot(r.x - holder.x, r.z - holder.z);
          dx = (r.x - holder.x) / Math.max(0.2, d) - r.x * 0.08;
          dz = (r.z - holder.z) / Math.max(0.2, d) - r.z * 0.08;
          const len = Math.hypot(dx, dz);
          if (len > 0.1) { dx /= len; dz /= len; }
        }
        r.vx = dx * speed;
        r.vz = dz * speed;
        r.x = Math.max(-W / 2 + 1, Math.min(W / 2 - 1, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1, Math.min(D / 2 - 1, r.z + r.vz * dt));
        // Push out of 3D juke bumper pillars!
        pillars.forEach((p) => {
          const pdx = r.x - p.x;
          const pdz = r.z - p.z;
          const pd = Math.hypot(pdx, pdz);
          const minD = p.r + 0.95;
          if (pd > 0 && pd < minD) {
            r.x = p.x + (pdx / pd) * minD;
            r.z = p.z + (pdz / pd) * minD;
          }
        });
        this._syncMech3D(r, dt, 0.2);
      });

      if (passCd <= 0) {
        for (let i = 0; i < racers.length; i++) {
          if (i === holderIdx) continue;
          const o = racers[i];
          if (Math.hypot(o.x - holder.x, o.z - holder.z) < 1.85) {
            holderIdx = i;
            passCd = 0.6;
            sfx.diceLand(5);
            this.scene.spawn3DShockwave({ x: o.x, y: 0.2, z: o.z }, '#ffe600');
            break;
          }
        }
      }

      const hNow = racers[holderIdx];
      const pulse = 1 + Math.sin(elapsed * (fuse < 1.3 ? 28 : 12)) * 0.22;
      bombGroup.position.set(hNow.x, 2.75 + Math.sin(elapsed * 8) * 0.2, hNow.z);
      bombGroup.scale.setScalar(pulse);
      bombGroup.rotation.y += 4 * dt;
      dangerRing.position.set(hNow.x, 0.08, hNow.z);
      dangerRing.scale.setScalar(pulse);

      this._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r, i) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: i === holderIdx ? `💣 ${fuse.toFixed(1)}s` : `${Math.round(r.score)} pts`
        }))
      );

      if (elapsed >= DURATION) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.score));
        this._finishPartyMatch(scores, '💣 HOT POTATO COMPLETE!');
      }
    }, syncStart);
  }

  // ==================== 8. 3D CHAOS TRIVIA BLITZ (JACKBOX 3D GAME-SHOW STAGE!) ====================
  _run3DTriviaBlitz() {
    const ROUNDS = 3;
    const Q_TIME = 8.0;
    const pal = this._mats();

    this.scene.enterMinigameStage({ x: 0, y: 6.2, z: 13.5 }, { x: 0, y: 1.6, z: 0 }, this.allPilots);

    // Build 3D Game-Show Stage + 4 Illuminated Contestant Podiums!
    const stageDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(10.5, 11.2, 0.8, 36),
      new THREE.MeshStandardMaterial({ color: pal.deck, roughness: 0.35, metalness: 0.25 })
    );
    stageDeck.position.y = -0.4;
    stageDeck.receiveShadow = true;
    this.scene.minigameGroup.add(stageDeck);

    const podiumLights = [];
    const mechBasePos = [];
    this.allPilots.forEach((p, i) => {
      const x = (i - 1.5) * 3.8;
      const z = Math.abs(i - 1.5) * 0.6;
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.25, 1.45, 1.3, 18),
        new THREE.MeshStandardMaterial({ color: 0x161f38, roughness: 0.3, metalness: 0.6 })
      );
      base.position.set(x, 0.65, z);
      const ringMat = new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.2 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.1, 10, 28), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 1.32, z);
      this.scene.minigameGroup.add(base, ring);
      podiumLights.push({ ringMat, defaultColor: p.color, hop: 0 });
      mechBasePos.push({ x, y: 1.45, z });

      const pv = this.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.position.set(x, 1.45, z);
        pv.group.rotation.set(0, 0, 0);
      }
    });

    const pool = [...TRIVIA_BANK];
    const questions = [];
    for (let i = 0; i < ROUNDS && pool.length > 0; i++) {
      questions.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }

    const scoreMap = new Map(this.allPilots.map((p) => [p.id, 0]));
    let qIdx = 0;
    let qElapsed = 0;
    let revealTimer = 0;
    let answers = new Map();
    const optColors = ['#00e5ff', '#ffe600', '#00ff9d', '#ff00c8'];
    const optKeys = ['A', 'B', 'C', 'D'];

    const renderTriviaDeck = (revealing = false) => {
      const q = questions[qIdx];
      if (!this.dom.triviaDeck || !q) return;
      this.dom.triviaDeck.classList.remove('hidden');
      this.dom.triviaQ.textContent = `Q${qIdx + 1}/${ROUNDS}: ${q.q}`;
      const p0Pick = answers.get(this.localHumans[0]?.id ?? 0)?.choice;
      this.dom.triviaGrid.innerHTML = q.opts
        .map((opt, idx) => {
          let cls = '';
          if (revealing) cls = idx === q.ans ? 'correct' : 'wrong';
          else if (p0Pick === idx) cls = 'picked';
          return `
            <button class="mg-trivia-btn ${cls}" style="--opt-col:${optColors[idx]}" data-opt="${idx}" ${revealing ? 'disabled' : ''}>
              <span style="color:${optColors[idx]}; font-weight:900;">${optKeys[idx]} [${idx + 1}]</span>
              <span>${opt}</span>
            </button>`;
        })
        .join('');

      if (!revealing) {
        this.dom.triviaGrid.querySelectorAll('[data-opt]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const p0 = this.localHumans[0]?.id ?? 0;
            submitChoice(p0, Number(btn.dataset.opt));
          });
        });
      }

      // Push live Trivia Question & Options to every connected Phone Controller (Jackbox style!)
      const pickedBySlot = {};
      answers.forEach((v, pid) => { pickedBySlot[pid] = v.choice; });
      this.phoneMeta = {
        id: 'TRIVIA_BLITZ',
        title: this.gameMeta.title,
        shortName: this.gameMeta.shortName,
        icon: this.gameMeta.icon,
        color: this.gameMeta.color,
        trivia: {
          qNum: qIdx + 1,
          total: ROUNDS,
          q: q.q,
          opts: q.opts,
          revealing,
          ans: revealing ? q.ans : null,
          pickedBySlot
        }
      };
      this.onPhoneMetaChange?.(this.phoneMeta);
    };

    const submitChoice = (pilotId, optIdx) => {
      if (revealTimer > 0 || optIdx < 0 || optIdx > 3 || answers.has(pilotId)) return;
      answers.set(pilotId, { choice: optIdx, time: qElapsed });
      const idx = this.allPilots.findIndex((p) => p.id === pilotId);
      if (podiumLights[idx]) {
        podiumLights[idx].ringMat.color.setHex(0xffe600);
        podiumLights[idx].ringMat.emissive.setHex(0xffe600);
      }
      sfx.click();
      renderTriviaDeck(false);
    };

    this.padAnswerHandler = (pilotId, optIdx) => submitChoice(pilotId, optIdx);
    renderTriviaDeck(false);

    const scoreQuestion = () => {
      const q = questions[qIdx];
      this.allPilots.forEach((p, idx) => {
        let a = answers.get(p.id);
        if (!a && p.isBot) {
          const right = Math.random() < 0.62;
          a = { choice: right ? q.ans : (q.ans + 1 + Math.floor(Math.random() * 3)) % 4, time: 1.6 + Math.random() * 3.8 };
          answers.set(p.id, a);
        }
        const pos = mechBasePos[idx];
        if (a && a.choice === q.ans) {
          const pts = Math.round(20 + Math.max(0, 1 - a.time / Q_TIME) * 14);
          scoreMap.set(p.id, Math.min(100, (scoreMap.get(p.id) || 0) + pts));
          podiumLights[idx].ringMat.color.setHex(0x00ff9d);
          podiumLights[idx].ringMat.emissive.setHex(0x00ff9d);
          podiumLights[idx].hop = 1.0;
          this.scene.spawn3DBurst({ x: pos.x, y: 2.6, z: pos.z }, 0xffe600, 18);
        } else {
          podiumLights[idx].ringMat.color.setHex(0xff2a54);
          podiumLights[idx].ringMat.emissive.setHex(0xff2a54);
          this.scene.spawn3DShockwave({ x: pos.x, y: 1.35, z: pos.z }, '#ff2a54');
        }
      });
      const anyLocalRight = this.localHumans.some((h) => answers.get(h.id)?.choice === q.ans);
      if (anyLocalRight) sfx.coin();
      else sfx.trap();
      renderTriviaDeck(true);
    };

    this.scene.onMinigameTick = (dt, elapsed) => {
      if (!this.active) return;

      // Animate 3D contestants celebrating on their podiums!
      this.allPilots.forEach((p, idx) => {
        const pv = this.scene.playerVisuals[p.id];
        const base = mechBasePos[idx];
        const pl = podiumLights[idx];
        if (!pv || !base) return;
        let jumpY = 0;
        if (pl.hop > 0) {
          pl.hop = Math.max(0, pl.hop - dt * 1.4);
          jumpY = Math.sin(pl.hop * Math.PI) * 1.8;
          pv.group.rotation.y += 8 * dt;
        } else {
          pv.group.rotation.y = Math.sin(elapsed * 1.4 + idx) * 0.25;
        }
        pv.group.position.set(base.x, base.y + jumpY, base.z);
      });

      if (revealTimer > 0) {
        revealTimer -= dt;
        if (revealTimer <= 0) {
          qIdx += 1;
          if (qIdx >= questions.length) {
            return this._finishPartyMatch(scoreMap, '🧠 TRIVIA BLITZ COMPLETE!');
          }
          qElapsed = 0;
          answers = new Map();
          podiumLights.forEach((pl) => {
            pl.ringMat.color.setHex(pl.defaultColor);
            pl.ringMat.emissive.setHex(pl.defaultColor);
          });
          renderTriviaDeck(false);
        }
      } else {
        qElapsed += dt;
        const allHumansAnswered = this.localHumans.length > 0 && this.localHumans.every((h) => answers.has(h.id));
        if (qElapsed >= Q_TIME || allHumansAnswered) {
          scoreQuestion();
          revealTimer = 2.0;
        }
      }

      this._updateLiveHUD(
        revealTimer > 0 ? 0 : Q_TIME - qElapsed,
        this.allPilots.map((p) => ({ name: p.name, hex: p.hex, val: `${scoreMap.get(p.id) || 0} pts` }))
      );
    };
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
    this.dom.modal.classList.add('hidden');
    if (this.scene?.minigameActive) {
      this.scene.exitMinigameStage(restorePlayers);
    }
  }
}
