// Chaos Verse v5.0 — 6 Distinct Biomes (Tropical, Frost, Volcano, Sky Temple, Haunted Manor, Cyber Metro)

export const TILE_TYPES = {
  NEXUS: {
    id: 'NEXUS',
    label: 'Crossroads Hub',
    short: 'HUB',
    color: 0xffffff,
    hex: '#ffffff',
    desc: 'Choose your path! Grants +3⚡ on pass (+6⚡ during Final Overdrive).'
  },
  COIN: {
    id: 'COIN',
    label: 'Flux Space',
    short: '+3',
    color: 0x00e5ff,
    hex: '#00e5ff',
    desc: 'Collect +3⚡ Flux (+6⚡ during Final Overdrive).'
  },
  BONUS: {
    id: 'BONUS',
    label: 'Treasure Vault',
    short: '+6',
    color: 0xffe600,
    hex: '#ffe600',
    desc: 'Jackpot cache! Collect +6⚡ Flux (+12⚡ during Overdrive).'
  },
  SHOP: {
    id: 'SHOP',
    label: 'Item Shop',
    short: '$$',
    color: 0x00ffea,
    hex: '#00ffea',
    desc: 'Visit the merchant to buy tactical items (Dual Dice, EMP Mines, Precision Rig).'
  },
  TRAP: {
    id: 'TRAP',
    label: 'Hazard Space',
    short: '-3',
    color: 0xff2a54,
    hex: '#ff2a54',
    desc: 'Danger! Lose 3⚡ Flux (blocked by Shield).'
  },
  CHAOS: {
    id: 'CHAOS',
    label: 'Chaos Event',
    short: '?',
    color: 0xbd00ff,
    hex: '#bd00ff',
    desc: 'Draw a wild Chaos Card with unpredictable party effects!'
  },
  BOOST: {
    id: 'BOOST',
    label: 'Dash Pad',
    short: '>>',
    color: 0x00ff9d,
    hex: '#00ff9d',
    desc: 'Rocket forward +3 extra spaces (+4 on Cyber Metro)!'
  },
  PORTAL: {
    id: 'PORTAL',
    label: 'Warp Gate',
    short: '@@',
    color: 0xff00c8,
    hex: '#ff00c8',
    desc: 'Warp instantly to the linked gate (+2⚡)!'
  }
};

export const PLAYER_PRESETS = [
  {
    id: 0,
    defaultName: 'NOVA',
    title: 'Crimson Valkyrie',
    color: 0xff2a54,
    hex: '#ff2a54',
    shape: 'valkyrie',
    isBot: false,
    passiveName: 'Overclocked 6',
    passiveDesc: 'Rolling a 6 (or 10+ Dual) awards +3⚡.',
    ultName: 'SOLAR NOVA',
    ultIcon: '☄️',
    ultDesc: 'Rocket forward +5 spaces & gain +4⚡ Flux!'
  },
  {
    id: 1,
    defaultName: 'CYBER-X',
    title: 'Cyan Sentinel',
    color: 0x00e5ff,
    hex: '#00e5ff',
    shape: 'sentinel',
    isBot: true,
    passiveName: 'Firewall Core',
    passiveDesc: 'Starts with an active Shield.',
    ultName: 'AEGIS OVERLOAD',
    ultIcon: '🛡️',
    ultDesc: 'Gain Shield, purge all Mines & siphon +3⚡ from every rival!'
  },
  {
    id: 2,
    defaultName: 'VOLT',
    title: 'Gold Striker',
    color: 0xffe600,
    hex: '#ffe600',
    shape: 'striker',
    isBot: true,
    passiveName: 'Flux Harvester',
    passiveDesc: '+1⚡ extra on every Flux & Vault space.',
    ultName: 'FLUX JACKPOT',
    ultIcon: '⚡',
    ultDesc: 'Instant +12⚡ Flux surge + free Dual Dice!'
  },
  {
    id: 3,
    defaultName: 'VEX',
    title: 'Ultraviolet Phantom',
    color: 0xbd00ff,
    hex: '#bd00ff',
    shape: 'phantom',
    isBot: true,
    passiveName: 'Rift Walker',
    passiveDesc: '+2⚡ extra on Hubs & Warp Gates.',
    ultName: 'DIMENSIONAL BLINK',
    ultIcon: '🌀',
    ultDesc: 'Teleport 1–2 tiles behind the Star to snipe it!'
  }
];

export const CHASSIS_OPTIONS = [
  { id: 'valkyrie', label: 'Valkyrie', ultName: 'SOLAR NOVA' },
  { id: 'sentinel', label: 'Sentinel', ultName: 'AEGIS OVERLOAD' },
  { id: 'striker', label: 'Striker', ultName: 'FLUX JACKPOT' },
  { id: 'phantom', label: 'Phantom', ultName: 'DIMENSIONAL BLINK' },
  {
    id: 'classic_cube',
    label: '🧊 Classic Cube',
    passiveName: 'Retro Core',
    passiveDesc: 'Earns +2⚡ bonus whenever drawing a Chaos Card or using a Portal.',
    ultName: 'MULTIVERSE OVERCLOCK',
    ultIcon: '🧊',
    ultDesc: 'Instant +6⚡ Flux, activates Dual Dice (2d6) AND rockets +3 spaces!'
  }
];

export const BOSS_EVENTS = [
  {
    id: 'FLUX_METEOR_RAIN',
    title: 'TREASURE METEOR RAIN',
    icon: '☄️',
    color: '#ffe600',
    desc: 'OMNIBYTE rained 5 Golden Flux Caches (+5⚡ each) onto the board! First pilot to pass collects them!'
  },
  {
    id: 'ROGUE_MINEFIELD',
    title: 'ROGUE MINEFIELD',
    icon: '💣',
    color: '#ff2a54',
    desc: 'OMNIBYTE planted 3 armed EMP Mines across random tiles! Watch your step!'
  },
  {
    id: 'HALF_PRICE_STARS',
    title: 'STAR MARKET CRASH',
    icon: '⭐',
    color: '#00ffea',
    desc: 'Stars cost only 8⚡ for the entire next round! Race to grab one!'
  },
  {
    id: 'QUANTUM_SCRAMBLE',
    title: 'REALITY SCRAMBLE',
    icon: '🌀',
    color: '#bd00ff',
    desc: 'OMNIBYTE fractured spacetime — all 4 pilots are randomly warped across the map!'
  }
];

export const STAR_COST = 15;
export const DISCOUNT_STAR_COST = 10;
export const MAX_ITEMS = 3;

export const ITEMS = {
  DUAL_DICE: { id: 'DUAL_DICE', name: 'Dual Dice', icon: '🎲', cost: 6, color: '#00e5ff', desc: 'Roll 2 dice (2–12) this turn!' },
  PRECISION_DIE: { id: 'PRECISION_DIE', name: 'Precision Rig', icon: '🎯', cost: 8, color: '#ffe600', desc: 'Choose your exact roll (1–6)!' },
  EMP_MINE: { id: 'EMP_MINE', name: 'EMP Mine', icon: '💣', cost: 6, color: '#ff2a54', desc: 'Plant a 3D mine on your tile (-5⚡ to rivals)!' },
  FLUX_SIPHON: { id: 'FLUX_SIPHON', name: 'Flux Siphon', icon: '🧲', cost: 7, color: '#00ff9d', desc: 'Steal up to 5⚡ Flux from the richest rival!' },
  WARP_SWAP: { id: 'WARP_SWAP', name: 'Warp Core', icon: '🌀', cost: 9, color: '#bd00ff', desc: 'Swap spots with the rival closest to the Star!' },
  PHANTOM_CLAW: { id: 'PHANTOM_CLAW', name: 'Star Siphon', icon: '🪝', cost: 18, color: '#ff00c8', desc: 'Steal 1 ★ Chaos Star from the leading rival (blocked by Shield)!' }
};

export const ITEM_LIST = Object.values(ITEMS);

export const CHAOS_CARDS = [
  { id: 'FLUX_SURGE', title: 'FLUX SURGE', icon: '⚡', color: '#ffe600', desc: 'A lucky jackpot drops in your favor! Gain +8⚡ Flux.' },
  { id: 'QUANTUM_SWAP', title: 'MYSTERY SWAP', icon: '🔀', color: '#00e5ff', desc: 'Swap board positions with a random opponent!' },
  { id: 'MULTIVERSE_HEIST', title: 'GRAND HEIST', icon: '👾', color: '#ff2a54', desc: 'Steal up to 5⚡ Flux directly from the wealthiest rival!' },
  { id: 'OVERDRIVE_WARP', title: 'TURBO DASH', icon: '🚀', color: '#00ff9d', desc: 'Rocket forward +4 extra spaces right now!' },
  { id: 'EMP_TAX', title: 'SHOCKWAVE TAX', icon: '💥', color: '#ff5e00', desc: 'Every rival loses 3⚡ Flux!' },
  { id: 'NEON_SHIELD', title: 'AEGIS SHIELD', icon: '🛡️', color: '#00e5ff', desc: 'Activate a Shield (blocks Traps, Mines & Heists) + gain +2⚡!' },
  { id: 'STAR_DISCOUNT', title: 'VIP STAR PASS', icon: '⭐', color: '#ffe600', desc: 'Your next Star costs only 10⚡ Flux!' },
  { id: 'FREE_ITEM_DROP', title: 'SUPPLY CRATE', icon: '📦', color: '#00ffea', desc: 'Receive a free tactical item in your loadout!' },
  { id: 'GLITCH_STORM', title: 'CHAOS WIND', icon: '🌀', color: '#bd00ff', desc: 'Every pilot gets a random Flux windfall (+1 to +6⚡)!' }
];

// ==================== GEOMETRY HELPER ====================
function sampleArcCurve(evalPt, count) {
  const denseN = 400;
  const pts = [];
  const cumLen = [0];
  for (let i = 0; i <= denseN; i++) {
    const p = evalPt(i / denseN);
    pts.push(p);
    if (i > 0) {
      const prev = pts[i - 1];
      cumLen.push(cumLen[i - 1] + Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z));
    }
  }
  const totalLen = cumLen[denseN];
  const result = [];
  for (let k = 1; k <= count; k++) {
    const target = (k / (count + 1)) * totalLen;
    let idx = 0;
    while (idx < denseN - 1 && cumLen[idx + 1] < target) idx++;
    const segLen = cumLen[idx + 1] - cumLen[idx] || 1;
    const t = (target - cumLen[idx]) / segLen;
    const a = pts[idx];
    const b = pts[idx + 1];
    result.push({
      x: Number((a.x + (b.x - a.x) * t).toFixed(3)),
      y: Number((a.y + (b.y - a.y) * t).toFixed(3)),
      z: Number((a.z + (b.z - a.z) * t).toFixed(3))
    });
  }
  return result;
}

// ==================== 1. SUNBURST ATOLL (TROPICAL DAYLIGHT ISLAND) ====================
function buildTropicalLagoon() {
  const westPattern = ['COIN', 'SHOP', 'BOOST', 'CHAOS', 'COIN', 'TRAP', 'PORTAL', 'BONUS', 'COIN', 'CHAOS', 'COIN', 'TRAP', 'BONUS'];
  const eastPattern = ['BONUS', 'TRAP', 'SHOP', 'BOOST', 'BONUS', 'TRAP', 'PORTAL', 'CHAOS', 'BONUS', 'TRAP', 'CHAOS', 'BOOST', 'BONUS'];

  const tiles = [{ id: 0, type: 'NEXUS', zone: 'nexus', x: 0, y: 0, z: 0, next: [1, 14], portalTarget: null }];
  const makeLemniscate = (side) => (u) => {
    const phi = u * Math.PI;
    return { x: side * 19.2 * Math.sin(phi), y: Math.sin(phi) * 1.1, z: 11.6 * Math.sin(2 * phi) };
  };

  sampleArcCurve(makeLemniscate(-1), westPattern.length).forEach((pos, idx) => {
    const id = idx + 1;
    const type = westPattern[idx];
    tiles.push({ id, type, zone: 'west', ...pos, next: [id < 13 ? id + 1 : 0], portalTarget: type === 'PORTAL' ? 20 : null });
  });
  sampleArcCurve(makeLemniscate(1), eastPattern.length).forEach((pos, idx) => {
    const id = 14 + idx;
    const type = eastPattern[idx];
    tiles.push({ id, type, zone: 'east', ...pos, next: [id < 26 ? id + 1 : 0], portalTarget: type === 'PORTAL' ? 7 : null });
  });

  return {
    id: 'TROPICAL_LAGOON',
    biome: 'tropical',
    name: '🌴 Sunburst Atoll',
    shortName: '🌴 Sunburst Atoll',
    accent: '#22c55e',
    tagline: 'Tropical Lagoon · Tidal Drift',
    gimmick: '🌊 Rising Tide Quirk: Every 2 rounds, High Tide drifts all pilots +2 spaces & spawns +4⚡ Seashell Caches!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { tideCycles: true },
    theme: {
      floorMode: 0, // Sparkling turquoise ocean water
      daylight: true,
      bloomStrength: 0.24,
      bg: 0x38bdf8,
      fog: 0x7dd3fc,
      fogDensity: 0.0068,
      hemiSky: 0xfff8e7,
      hemiGround: 0x16a34a,
      hemiInt: 1.45,
      dirInt: 1.55,
      westLight: 0xffd166,
      eastLight: 0x38bdf8,
      coreColor: 0xf59e0b,
      trackBody: 0x8d5524,
      padBase: 0xd9a066,
      padTopBg: '#1c2b36',
      floorBase: [0.02, 0.56, 0.72],
      floorWave: [0.35, 0.92, 0.96]
    },
    tracks: [
      { ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], closed: true, color: 0xfde047 },
      { ids: [0, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26], closed: true, color: 0xfb923c }
    ],
    zones: {
      west: { name: 'Palm Cove', color: '#22c55e' },
      east: { name: 'Coral Reef', color: '#fb923c' }
    },
    branchMeta: {
      0: [
        { targetId: 1, key: '1', zone: 'west', label: '🌴 Palm Cove', color: '#22c55e', desc: 'Sunny beaches, Merchant Hut & Dash Pads.' },
        { targetId: 14, key: '2', zone: 'east', label: '🪸 Coral Reef', color: '#fb923c', desc: 'Treasure Vaults, Whirlpool Gates & Hazards.' }
      ]
    },
    tiles
  };
}

// ==================== 2. GLACIER PEAK (ALPINE SNOW & CRYSTAL ICE) ====================
function buildFrostSummit() {
  const outerPattern = [
    'NEXUS', 'COIN', 'SHOP', 'COIN', 'PORTAL', 'BONUS', 'TRAP', 'CHAOS', 'COIN',
    'NEXUS', 'COIN', 'BOOST', 'SHOP', 'PORTAL', 'BONUS', 'TRAP', 'CHAOS', 'COIN'
  ];
  const innerWestPattern = ['BONUS', 'CHAOS', 'BOOST', 'TRAP', 'BONUS'];
  const innerEastPattern = ['CHAOS', 'BONUS', 'BOOST', 'TRAP', 'CHAOS'];

  const tiles = [];
  const R_OUTER = 16.4;
  for (let i = 0; i < 18; i++) {
    const angle = Math.PI / 2 - (i / 18) * Math.PI * 2;
    tiles.push({
      id: i, type: outerPattern[i], zone: i === 0 || i === 9 ? 'nexus' : 'outer',
      x: Number((Math.cos(angle) * R_OUTER).toFixed(3)), y: 0, z: Number((Math.sin(angle) * R_OUTER).toFixed(3)),
      next: i === 0 ? [1, 18] : i === 9 ? [10, 23] : [(i + 1) % 18],
      portalTarget: i === 4 ? 13 : i === 13 ? 4 : null
    });
  }

  const R_INNER = 9.0;
  for (let k = 0; k < 5; k++) {
    const id = 18 + k;
    const t = (k + 1) / 6;
    const angle = Math.PI / 2 + t * Math.PI;
    tiles.push({
      id, type: innerWestPattern[k], zone: 'core',
      x: Number((Math.cos(angle) * R_INNER).toFixed(3)),
      y: Number((Math.sin(t * Math.PI) * 2.7 + 0.5).toFixed(3)),
      z: Number((Math.sin(angle) * R_INNER).toFixed(3)),
      next: [k < 4 ? id + 1 : 9], portalTarget: null
    });
  }
  for (let k = 0; k < 5; k++) {
    const id = 23 + k;
    const t = (k + 1) / 6;
    const angle = -Math.PI / 2 + t * Math.PI;
    tiles.push({
      id, type: innerEastPattern[k], zone: 'core',
      x: Number((Math.cos(angle) * R_INNER).toFixed(3)),
      y: Number((Math.sin(t * Math.PI) * 2.7 + 0.5).toFixed(3)),
      z: Number((Math.sin(angle) * R_INNER).toFixed(3)),
      next: [k < 4 ? id + 1 : 0], portalTarget: null
    });
  }

  return {
    id: 'FROST_SUMMIT',
    biome: 'frost',
    name: '❄️ Glacier Peak',
    shortName: '❄️ Glacier Peak',
    accent: '#7dd3fc',
    tagline: 'Alpine Snow · Ice Slide +2',
    gimmick: '🧊 Slippery Ice Quirk: Inner Ice Ridge gives +2 Slide steps, and low rolls (1–2) get +2 Snowball Boost!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { iceSlide: true, snowballFloor: true },
    theme: {
      floorMode: 1, // Glistening snowfield & ice lake
      daylight: true,
      bloomStrength: 0.28,
      bg: 0xbfe4ff,
      fog: 0xdbeafe,
      fogDensity: 0.0065,
      hemiSky: 0xffffff,
      hemiGround: 0x60a5fa,
      hemiInt: 1.5,
      dirInt: 1.45,
      westLight: 0x38bdf8,
      eastLight: 0xe0f2fe,
      coreColor: 0x38bdf8,
      trackBody: 0x93c5fd,
      padBase: 0xe2e8f0,
      padTopBg: '#172554',
      floorBase: [0.8, 0.91, 0.99],
      floorWave: [0.35, 0.78, 1.0]
    },
    tracks: [
      { ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], closed: true, color: 0xffffff },
      { ids: [0, 18, 19, 20, 21, 22, 9], closed: false, color: 0x38bdf8 },
      { ids: [9, 23, 24, 25, 26, 27, 0], closed: false, color: 0x38bdf8 }
    ],
    zones: {
      outer: { name: 'Pine Trail', color: '#38bdf8' },
      core: { name: 'Crystal Ice Ridge', color: '#e0f2fe' }
    },
    branchMeta: {
      0: [
        { targetId: 1, key: '1', zone: 'outer', label: '🌲 Pine Trail', color: '#38bdf8', desc: 'Steady Alpine Lodge Shops & Ice Portals.' },
        { targetId: 18, key: '2', zone: 'core', label: '🧊 Crystal Ridge', color: '#e0f2fe', desc: 'Ice Slide shortcut! Instant +2 extra glide steps!' }
      ],
      9: [
        { targetId: 10, key: '1', zone: 'outer', label: '🌲 Pine Trail', color: '#38bdf8', desc: 'Dash Pads, Lodge Shop & Ice Portals.' },
        { targetId: 23, key: '2', zone: 'core', label: '🧊 Crystal Ridge', color: '#e0f2fe', desc: 'Ice Slide shortcut! Instant +2 extra glide steps!' }
      ]
    },
    tiles
  };
}

// ==================== 3. MAGMA CITADEL (VOLCANIC OBSIDIAN FORTRESS) ====================
function buildVolcanoKeep() {
  const lobePatterns = [
    ['BONUS', 'TRAP', 'SHOP', 'CHAOS', 'BOOST', 'BONUS', 'TRAP', 'CHAOS', 'COIN'],
    ['COIN', 'BONUS', 'CHAOS', 'TRAP', 'PORTAL', 'SHOP', 'BOOST', 'BONUS', 'TRAP'],
    ['CHAOS', 'BONUS', 'TRAP', 'BOOST', 'PORTAL', 'CHAOS', 'BONUS', 'TRAP', 'BONUS']
  ];
  const lobeMeta = [
    { zone: 'north', angleOffset: -Math.PI / 2, color: 0xffa500 },
    { zone: 'swest', angleOffset: -Math.PI / 2 + (Math.PI * 2) / 3, color: 0xff3b1f },
    { zone: 'seast', angleOffset: -Math.PI / 2 + (Math.PI * 4) / 3, color: 0xfacc15 }
  ];

  const tiles = [{ id: 0, type: 'NEXUS', zone: 'nexus', x: 0, y: 0, z: 0, next: [1, 10, 19], portalTarget: null }];
  const tracks = [];

  lobeMeta.forEach((lobe, lIdx) => {
    const startId = 1 + lIdx * 9;
    const cosA = Math.cos(lobe.angleOffset);
    const sinA = Math.sin(lobe.angleOffset);
    const evalLobe = (u) => {
      const phi = u * Math.PI;
      const f = 18.0 * Math.sin(phi);
      const lat = 6.8 * Math.sin(2 * phi);
      return { x: f * cosA - lat * sinA, y: Math.sin(phi) * 2.1, z: f * sinA + lat * cosA };
    };
    const trackIds = [0];
    sampleArcCurve(evalLobe, 9).forEach((pos, idx) => {
      const id = startId + idx;
      trackIds.push(id);
      const type = lobePatterns[lIdx][idx];
      tiles.push({
        id, type, zone: lobe.zone, ...pos,
        next: [idx < 8 ? id + 1 : 0],
        portalTarget: id === 14 ? 23 : id === 23 ? 14 : null
      });
    });
    tracks.push({ ids: trackIds, closed: true, color: lobe.color });
  });

  return {
    id: 'VOLCANO_KEEP',
    biome: 'volcano',
    name: '🌋 Magma Citadel',
    shortName: '🌋 Magma Citadel',
    accent: '#ff5500',
    tagline: 'Molten Fortress · 12⚡ Stars',
    gimmick: '🌋 Volcanic Frenzy Quirk: Stars cost only 12⚡, and every Trap eruption showers +2⚡ embers onto all rivals!',
    starCost: 12,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { emberSplashOnTrap: true },
    theme: {
      floorMode: 2, // Bubbling molten lava ocean
      daylight: false,
      bloomStrength: 0.52,
      bg: 0x260904,
      fog: 0x3b1006,
      fogDensity: 0.0095,
      hemiSky: 0xffaa66,
      hemiGround: 0x7c1d05,
      hemiInt: 1.15,
      dirInt: 1.25,
      westLight: 0xff3b1f,
      eastLight: 0xffaa00,
      coreColor: 0xff6600,
      trackBody: 0x291713,
      padBase: 0x3b241e,
      padTopBg: '#1c0c08',
      floorBase: [0.65, 0.12, 0.02],
      floorWave: [1.0, 0.68, 0.05]
    },
    tracks,
    zones: {
      north: { name: 'Ember Ridge', color: '#ffa500' },
      swest: { name: 'Obsidian Forge', color: '#ff3b1f' },
      seast: { name: 'Sulfur Crag', color: '#facc15' }
    },
    branchMeta: {
      0: [
        { targetId: 1, key: '1', zone: 'north', label: '🔥 Ember Ridge', color: '#ffa500', desc: 'Forge Shop, Dash & Vaults.' },
        { targetId: 10, key: '2', zone: 'swest', label: '🌋 Obsidian Forge', color: '#ff3b1f', desc: 'Magma Portal, Shop & Dash.' },
        { targetId: 19, key: '3', zone: 'seast', label: '⚡ Sulfur Crag', color: '#facc15', desc: 'Chaos Rifts, Portal & +6 Vaults.' }
      ]
    },
    tiles
  };
}

// ==================== 4. CLOUDTOP SANCTUARY (GOLDEN SUNLIT MARBLE SKY TEMPLE) ====================
function buildSkyTemple() {
  const alphaPattern = ['COIN', 'SHOP', 'BOOST', 'COIN', 'CHAOS', 'BONUS', 'TRAP', 'COIN', 'BONUS', 'CHAOS', 'BOOST', 'BONUS', 'TRAP'];
  const omegaPattern = ['BONUS', 'TRAP', 'CHAOS', 'SHOP', 'BONUS', 'BOOST', 'TRAP', 'CHAOS', 'BONUS', 'COIN', 'TRAP', 'BONUS', 'CHAOS'];

  const tiles = [{ id: 0, type: 'NEXUS', zone: 'nexus', x: 0, y: 0, z: 14.5, next: [1, 14], portalTarget: null }];

  const makeHelix = (phaseOffset) => {
    const arr = [];
    for (let k = 0; k < 13; k++) {
      const t = (k + 1) / 14;
      const radius = 14.5 - t * 9.5;
      const angle = Math.PI / 2 + phaseOffset + t * Math.PI * 2.15;
      arr.push({
        x: Number((Math.cos(angle) * radius).toFixed(3)),
        y: Number((t * 7.6).toFixed(3)),
        z: Number((Math.sin(angle) * radius).toFixed(3))
      });
    }
    return arr;
  };

  makeHelix(-0.22).forEach((pos, idx) => {
    const id = idx + 1;
    tiles.push({ id, type: alphaPattern[idx], zone: 'alpha', ...pos, next: [idx < 12 ? id + 1 : 27], portalTarget: null });
  });
  makeHelix(Math.PI - 0.22).forEach((pos, idx) => {
    const id = 14 + idx;
    tiles.push({ id, type: omegaPattern[idx], zone: 'omega', ...pos, next: [idx < 12 ? id + 1 : 27], portalTarget: null });
  });

  tiles.push({ id: 27, type: 'PORTAL', zone: 'summit', x: 0, y: 8.4, z: 0, next: [0], portalTarget: 0 });

  return {
    id: 'SKY_TEMPLE',
    biome: 'sky',
    name: '☁️ Cloudtop Sanctuary',
    shortName: '☁️ Cloud Temple',
    accent: '#facc15',
    tagline: 'Marble Spire · Summit Shield',
    gimmick: '🌤️ Celestial Quirk: Upper spire tiles pay +3⚡ Altitude Bonus & reaching the Sky Summit grants a FREE Shield!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { altitudeBonus: 3, summitShield: true },
    theme: {
      floorMode: 3, // Golden sunlit drifting cloud sea
      daylight: true,
      bloomStrength: 0.26,
      bg: 0x7cc8f8,
      fog: 0xfef3c7,
      fogDensity: 0.0058,
      hemiSky: 0xfffbeb,
      hemiGround: 0xf59e0b,
      hemiInt: 1.55,
      dirInt: 1.6,
      westLight: 0xfde047,
      eastLight: 0xfff7ed,
      coreColor: 0xfacc15,
      trackBody: 0xe7e5e4,
      padBase: 0xf5f5f4,
      padTopBg: '#1e293b',
      floorBase: [0.98, 0.96, 0.92],
      floorWave: [1.0, 0.88, 0.52]
    },
    tracks: [
      { ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 27], closed: false, color: 0xfacc15 },
      { ids: [0, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27], closed: false, color: 0xffffff }
    ],
    zones: {
      alpha: { name: 'Sun Stairway', color: '#facc15' },
      omega: { name: 'Ivory Ascent', color: '#e2e8f0' },
      summit: { name: 'Heavenly Apex', color: '#fbbf24' }
    },
    branchMeta: {
      0: [
        { targetId: 1, key: '1', zone: 'alpha', label: '☀️ Sun Stairway', color: '#facc15', desc: 'Temple Shop, Dash Pads & Altitude Vaults.' },
        { targetId: 14, key: '2', zone: 'omega', label: '🏛️ Ivory Ascent', color: '#e2e8f0', desc: 'High-reward Marble Spire packed with Vaults!' }
      ]
    },
    tiles
  };
}

// ==================== 5. PHANTOM CARNIVAL (SPOOKY MOONLIT HAUNTED MANOR) ====================
function buildHauntedManor() {
  const wingPatterns = [
    ['COIN', 'BONUS', 'CHAOS', 'SHOP', 'BOOST', 'TRAP', 'BONUS'],
    ['CHAOS', 'BONUS', 'TRAP', 'PORTAL', 'CHAOS', 'BOOST', 'BONUS'],
    ['BONUS', 'CHAOS', 'SHOP', 'TRAP', 'BOOST', 'CHAOS', 'COIN'],
    ['CHAOS', 'TRAP', 'BONUS', 'PORTAL', 'CHAOS', 'BONUS', 'BOOST']
  ];
  const wingMeta = [
    { zone: 'wNorth', angle: -Math.PI / 2, color: 0x4ade80, label: '🪦 Crypt Garden', desc: 'Shop, Vaults & Dash Pads.' },
    { zone: 'wEast', angle: 0, color: 0xf97316, label: '🎃 Pumpkin Fair', desc: 'Mirror Portal & Chaos Bonus.' },
    { zone: 'wSouth', angle: Math.PI / 2, color: 0xfacc15, label: '🕯️ Candle Hall', desc: 'Curio Shop & Chaos Rifts.' },
    { zone: 'wWest', angle: Math.PI, color: 0xc084fc, label: '👻 Ghost Manor', desc: 'Mirror Portal & Vaults.' }
  ];

  const tiles = [{ id: 0, type: 'NEXUS', zone: 'nexus', x: 0, y: 0, z: 0, next: [1, 8, 15, 22], portalTarget: null }];
  const tracks = [];
  const branch0 = [];

  wingMeta.forEach((wing, wIdx) => {
    const startId = 1 + wIdx * 7;
    const cosA = Math.cos(wing.angle);
    const sinA = Math.sin(wing.angle);
    const evalWing = (u) => {
      const phi = u * Math.PI;
      const f = 19.0 * Math.sin(phi);
      const lat = 5.6 * Math.sin(2 * phi);
      return { x: f * cosA - lat * sinA, y: Math.sin(phi) * 1.6, z: f * sinA + lat * cosA };
    };
    const trackIds = [0];
    sampleArcCurve(evalWing, 7).forEach((pos, idx) => {
      const id = startId + idx;
      trackIds.push(id);
      const type = wingPatterns[wIdx][idx];
      tiles.push({
        id, type, zone: wing.zone, ...pos,
        next: [idx < 6 ? id + 1 : 0],
        portalTarget: id === 11 ? 25 : id === 25 ? 11 : null
      });
    });
    tracks.push({ ids: trackIds, closed: true, color: wing.color });
    branch0.push({
      targetId: startId,
      key: String(wIdx + 1),
      zone: wing.zone,
      label: wing.label,
      color: `#${wing.color.toString(16).padStart(6, '0')}`,
      desc: wing.desc
    });
  });

  return {
    id: 'HAUNTED_MANOR',
    biome: 'haunted',
    name: '🎃 Phantom Carnival',
    shortName: '🎃 Phantom Manor',
    accent: '#f97316',
    tagline: 'Spooky 4-Wing · Ghost Tax',
    gimmick: '👻 Haunted Quirk: Crossing the Manor Hub siphons 2⚡ from the 1st-place leader + Chaos Rifts pay +3⚡!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { ghostTaxOnHub: true, doubleChaosBonus: true },
    theme: {
      floorMode: 4, // Eerie moonlit haunted fog marsh
      daylight: false,
      bloomStrength: 0.42,
      bg: 0x160d2b,
      fog: 0x241545,
      fogDensity: 0.009,
      hemiSky: 0xd8b4fe,
      hemiGround: 0x14532d,
      hemiInt: 1.05,
      dirInt: 1.0,
      westLight: 0xc084fc,
      eastLight: 0xf97316,
      coreColor: 0x4ade80,
      trackBody: 0x2a203b,
      padBase: 0x3b2f4d,
      padTopBg: '#160e24',
      floorBase: [0.16, 0.08, 0.28],
      floorWave: [0.22, 0.78, 0.36]
    },
    tracks,
    zones: {
      wNorth: { name: 'Crypt Garden', color: '#4ade80' },
      wEast: { name: 'Pumpkin Fair', color: '#f97316' },
      wSouth: { name: 'Candle Hall', color: '#facc15' },
      wWest: { name: 'Ghost Manor', color: '#c084fc' }
    },
    branchMeta: { 0: branch0 },
    tiles
  };
}

// ==================== 6. CYBER METRO MATRIX (THE ONE TRUE SCI-FI NEON WORLD!) ====================
function buildCyberMetro() {
  const E = 14.0;
  const cleanPerim = [
    [0, E], [5.4, E], [11.0, E], [E, 9.8], [E, 4.8],
    [E, 0], [E, -5.4], [E, -11.0], [9.8, -E], [4.8, -E],
    [0, -E], [-5.4, -E], [-11.0, -E], [-E, -9.8], [-E, -4.8],
    [-E, 0], [-E, 5.4], [-E, 11.0], [-9.8, E], [-4.8, E]
  ];
  const perimTypes = [
    'NEXUS', 'COIN', 'BOOST', 'SHOP', 'COIN',
    'NEXUS', 'BONUS', 'TRAP', 'CHAOS', 'BOOST',
    'NEXUS', 'COIN', 'SHOP', 'BONUS', 'TRAP',
    'NEXUS', 'CHAOS', 'BOOST', 'COIN', 'BONUS'
  ];

  const tiles = cleanPerim.map(([x, z], i) => {
    let next = [(i + 1) % 20];
    if (i === 0) next = [1, 20];
    if (i === 15) next = [16, 25];
    return { id: i, type: perimTypes[i], zone: i % 5 === 0 ? 'nexus' : 'perimeter', x, y: 0, z, next, portalTarget: null };
  });

  const sb1Types = ['BONUS', 'CHAOS', 'PORTAL', 'TRAP', 'BONUS'];
  for (let k = 0; k < 5; k++) {
    const id = 20 + k;
    const t = (k + 1) / 6;
    tiles.push({
      id, type: sb1Types[k], zone: 'skybridge',
      x: Number((-Math.sin(t * Math.PI) * 4.2).toFixed(3)),
      y: Number((Math.sin(t * Math.PI) * 1.9 + 0.4).toFixed(3)),
      z: Number((E - t * (E * 2)).toFixed(3)),
      next: [k < 4 ? id + 1 : 10], portalTarget: id === 22 ? 27 : null
    });
  }

  const sb2Types = ['CHAOS', 'BONUS', 'PORTAL', 'BOOST', 'BONUS'];
  for (let k = 0; k < 5; k++) {
    const id = 25 + k;
    const t = (k + 1) / 6;
    tiles.push({
      id, type: sb2Types[k], zone: 'skybridge',
      x: Number((-E + t * (E * 2)).toFixed(3)),
      y: Number((Math.sin(t * Math.PI) * 4.4 + 0.9).toFixed(3)),
      z: Number((Math.sin(t * Math.PI) * 4.2).toFixed(3)),
      next: [k < 4 ? id + 1 : 5], portalTarget: id === 27 ? 22 : null
    });
  }

  return {
    id: 'CYBER_METRO',
    biome: 'cyber',
    name: '🌃 Cyber Metro Matrix',
    shortName: '🌃 Cyber Metro',
    accent: '#00e5ff',
    tagline: 'Neon City · +4 Boost & -2⚡ Shops',
    gimmick: '⚡ Hyper-Rail Quirk: Boost Pads rocket +4 spaces & Cyber Shops sell all items at -2⚡ Black Market discount!',
    starCost: 15,
    boostSteps: 4,
    shopDiscount: 2,
    quirks: {},
    theme: {
      floorMode: 5, // Classic synthwave neon grid
      daylight: false,
      bloomStrength: 0.6,
      bg: 0x060814,
      fog: 0x060814,
      fogDensity: 0.011,
      hemiSky: 0x8cd4ff,
      hemiGround: 0x16122c,
      hemiInt: 0.9,
      dirInt: 1.15,
      westLight: 0x00e5ff,
      eastLight: 0xff00c8,
      coreColor: 0x00e5ff,
      trackBody: 0x131a32,
      padBase: 0x141d38,
      padTopBg: '#0d1226',
      floorBase: [0.0, 0.78, 0.95],
      floorWave: [0.75, 0.0, 1.0]
    },
    tracks: [
      { ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], closed: true, color: 0x00e5ff },
      { ids: [0, 20, 21, 22, 23, 24, 10], closed: false, color: 0xffe600 },
      { ids: [15, 25, 26, 27, 28, 29, 5], closed: false, color: 0xff00c8 }
    ],
    zones: {
      perimeter: { name: 'Neon Expressway', color: '#00e5ff' },
      skybridge: { name: 'Skybridge Overpass', color: '#ffe600' }
    },
    branchMeta: {
      0: [
        { targetId: 1, key: '1', zone: 'perimeter', label: '🌃 Neon Expressway', color: '#00e5ff', desc: 'Discount Shops (-2⚡) & +4 Boosts.' },
        { targetId: 20, key: '2', zone: 'skybridge', label: '🌉 North Skybridge', color: '#ffe600', desc: 'Elevated expressway to North Hub!' }
      ],
      15: [
        { targetId: 16, key: '1', zone: 'perimeter', label: '🌃 Neon Expressway', color: '#00e5ff', desc: 'Southbound Highway with +4 Boosts.' },
        { targetId: 25, key: '2', zone: 'skybridge', label: '🌉 East Skybridge', color: '#ff00c8', desc: 'High-altitude overpass to East Hub!' }
      ]
    },
    tiles
  };
}

// ==================== 7. CLASSIC v1.0: MULTIVERSE MAYHEM (THROWBACK ARENA) ====================
function buildClassicV1() {
  const westPattern = ['COIN', 'CHAOS', 'BOOST', 'SHOP', 'COIN', 'TRAP', 'PORTAL', 'BONUS', 'CHAOS', 'COIN', 'BOOST', 'TRAP', 'BONUS'];
  const eastPattern = ['BONUS', 'CHAOS', 'SHOP', 'TRAP', 'BOOST', 'BONUS', 'PORTAL', 'CHAOS', 'BONUS', 'TRAP', 'CHAOS', 'BOOST', 'BONUS'];

  const tiles = [{ id: 0, type: 'NEXUS', zone: 'nexus', x: 0, y: 0, z: 0, next: [1, 14], portalTarget: null }];
  const makeLemniscate = (side) => (u) => {
    const phi = u * Math.PI;
    return { x: side * 19.2 * Math.sin(phi), y: Math.sin(phi) * 1.25, z: 11.6 * Math.sin(2 * phi) };
  };

  sampleArcCurve(makeLemniscate(-1), westPattern.length).forEach((pos, idx) => {
    const id = idx + 1;
    const type = westPattern[idx];
    tiles.push({ id, type, zone: 'west', ...pos, next: [id < 13 ? id + 1 : 0], portalTarget: type === 'PORTAL' ? 20 : null });
  });
  sampleArcCurve(makeLemniscate(1), eastPattern.length).forEach((pos, idx) => {
    const id = 14 + idx;
    const type = eastPattern[idx];
    tiles.push({ id, type, zone: 'east', ...pos, next: [id < 26 ? id + 1 : 0], portalTarget: type === 'PORTAL' ? 7 : null });
  });

  return {
    id: 'CLASSIC_V1',
    biome: 'classic_v1',
    name: '💠 Classic v1.0 Mayhem',
    shortName: '💠 Classic v1.0',
    accent: '#ff2a54',
    tagline: 'Throwback ∞ · Portal Loot',
    gimmick: '💠 Retro v1.0 Quirk: Rolling a 1 auto-boosts +3 spaces, and Warp Portals drop a FREE tactical item!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { retroRerollOne: true, portalItemDrop: true },
    theme: {
      floorMode: 5,
      daylight: false,
      bloomStrength: 0.65,
      bg: 0x0f0f1a,
      fog: 0x1b243b,
      fogDensity: 0.0115,
      hemiSky: 0x00e5ff,
      hemiGround: 0x1b243b,
      hemiInt: 0.95,
      dirInt: 1.15,
      westLight: 0x00e5ff,
      eastLight: 0xff2a54,
      coreColor: 0xffe600,
      trackBody: 0x1b243b,
      padBase: 0x1b243b,
      padTopBg: '#0f0f1a',
      floorBase: [0.0, 0.88, 1.0],
      floorWave: [1.0, 0.16, 0.33]
    },
    tracks: [
      { ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], closed: true, color: 0x00e5ff },
      { ids: [0, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26], closed: true, color: 0xff2a54 }
    ],
    zones: {
      west: { name: 'Cyan v1.0 Loop', color: '#00e5ff' },
      east: { name: 'Crimson v1.0 Loop', color: '#ff2a54' }
    },
    branchMeta: {
      0: [
        { targetId: 1, key: '1', zone: 'west', label: '💠 Cyan v1.0 Loop', color: '#00e5ff', desc: 'Original Figure-8 West Circuit with Portal Loot.' },
        { targetId: 14, key: '2', zone: 'east', label: '🔥 Crimson v1.0 Loop', color: '#ff2a54', desc: 'High-voltage Chaos Rifts & Portal Loot Drops.' }
      ]
    },
    tiles
  };
}

export const RULE_MUTATORS = [
  {
    id: 'highRoller',
    icon: '💰',
    name: 'High Roller',
    desc: 'Start with 35⚡ Flux & 2 tactical items!'
  },
  {
    id: 'alwaysDual',
    icon: '🎲',
    name: '2× Dice Always',
    desc: 'Every normal roll throws Dual 3D Dice (2–12)!'
  },
  {
    id: 'cheapStars',
    icon: '⭐',
    name: '10⚡ Stars',
    desc: 'Chaos Stars cost only 10⚡ all match long!'
  },
  {
    id: 'chaosFrenzy',
    icon: '🌀',
    name: 'Chaos Frenzy',
    desc: '2× Ultimate Charge speed & Traps also trigger Chaos Cards!'
  }
];

export const TEAM_META = [
  { id: 0, name: 'TEAM ALPHA', short: 'ALPHA', icon: '🔴', hex: '#ff2a54' },
  { id: 1, name: 'TEAM OMEGA', short: 'OMEGA', icon: '🔵', hex: '#00e5ff' }
];

// ==================== 8. SUGAR RUSH KINGDOM (CANDY LAND) ====================
function buildCandyCircuit() {
  // 3-Petal Lollipop Clover (Hub -> 3 bright candy loops returning to Hub!)
  const tiles = [{ id: 0, type: 'NEXUS', zone: 'nexus', x: 0, y: 0, z: 0, next: [1, 10, 19], portalTarget: null }];

  const petalConfigs = [
    {
      zone: 'berry',
      angle: -Math.PI / 2,
      types: ['COIN', 'BOOST', 'BONUS', 'SHOP', 'CHAOS', 'COIN', 'PORTAL', 'TRAP', 'BONUS']
    },
    {
      zone: 'mint',
      angle: Math.PI / 6,
      types: ['BONUS', 'COIN', 'TRAP', 'BOOST', 'SHOP', 'COIN', 'CHAOS', 'BONUS', 'COIN']
    },
    {
      zone: 'caramel',
      angle: (5 * Math.PI) / 6,
      types: ['COIN', 'CHAOS', 'BOOST', 'BONUS', 'TRAP', 'SHOP', 'PORTAL', 'COIN', 'BONUS']
    }
  ];

  petalConfigs.forEach((cfg, pIdx) => {
    const startId = tiles.length;
    const baseA = cfg.angle;
    const evalPetal = (u) => {
      // Polar teardrop petal strictly inside its 120° wedge (max ±28° spread -> zero hub crowding!)
      const bulge = Math.sin(u * Math.PI);
      const rad = 23.5 * bulge;
      const ang = baseA + (u - 0.5) * 0.98;
      return {
        x: Math.cos(ang) * rad,
        y: Math.pow(bulge, 1.4) * 2.2,
        z: Math.sin(ang) * rad
      };
    };
    const pts = sampleArcCurve(evalPetal, cfg.types.length);
    pts.forEach((pt, i) => {
      const id = startId + i;
      const nextId = i === cfg.types.length - 1 ? 0 : id + 1;
      tiles.push({
        id,
        type: cfg.types[i],
        zone: cfg.zone,
        x: pt.x,
        y: pt.y,
        z: pt.z,
        next: [nextId],
        portalTarget: null
      });
    });
  });

  // Link Strawberry Portal (7) <-> Caramel Portal (25)
  tiles[7].portalTarget = 25;
  tiles[25].portalTarget = 7;

  return {
    id: 'CANDY_CIRCUIT',
    name: 'Sugar Rush Kingdom',
    shortName: '🍭 Sugar Rush',
    biome: 'candy',
    tagline: 'Pastel Candy Kingdom · 3-Petal Lollipop Loops',
    accent: '#ff66b2',
    starCost: 14,
    boostSteps: 3,
    shopDiscount: 1,
    quirks: {
      sugarCombo: true,
      candyShowerOnBoost: true
    },
    gimmick: '🍭 SUGAR RUSH: Flux/Vault spaces pay +2⚡ Sugar Combo when you hold 10⚡+, & Dash Pads drop a +5⚡ Candy Cache!',
    theme: {
      bg: 0xffd6ec,
      fog: 0xffe4f2,
      fogDensity: 0.0055,
      daylight: true,
      bloomStrength: 0.24,
      hemiSky: 0xfff5fa,
      hemiGround: 0xf472b6,
      hemiInt: 1.55,
      dirInt: 1.8,
      floorMode: 6,
      floorBase: [1.0, 0.72, 0.86],
      floorWave: [1.0, 0.96, 0.98],
      trackBody: 0xfff1f2,
      trackTrim: 0xff4da6,
      tileBase: 0xfff7fb,
      westLight: 0xff66b2,
      eastLight: 0x5eead4,
      coreColor: 0xfacc15
    },
    tracks: [
      { ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], closed: true, color: 0xff4da6 },
      { ids: [0, 10, 11, 12, 13, 14, 15, 16, 17, 18], closed: true, color: 0x2dd4bf },
      { ids: [0, 19, 20, 21, 22, 23, 24, 25, 26, 27], closed: true, color: 0xfbbf24 }
    ],
    zones: {
      berry: { name: 'Strawberry Loop', color: '#ff4da6' },
      mint: { name: 'Mint Frosting Loop', color: '#2dd4bf' },
      caramel: { name: 'Caramel Swirl Loop', color: '#fbbf24' }
    },
    branchMeta: {
      0: [
        { targetId: 1, key: '1', zone: 'berry', label: '🍓 Strawberry Loop', color: '#ff4da6', desc: 'Early Dash Pad + Candy Shower & Sugar Portal.' },
        { targetId: 10, key: '2', zone: 'mint', label: '🌿 Mint Frosting Loop', color: '#2dd4bf', desc: 'Rich Treasure Vaults & discounted Candy Shop.' },
        { targetId: 19, key: '3', zone: 'caramel', label: '🍮 Caramel Swirl Loop', color: '#fbbf24', desc: 'High-payout Vaults & direct Portal shortcut.' }
      ]
    },
    tiles
  };
}

export const BOARD_SIZES = {
  compact: {
    id: 'compact',
    icon: '⚡',
    label: 'Compact',
    approx: '~28 tiles',
    desc: 'Fast Blitz / Jackbox pace — quick laps & frequent duels',
    posScale: 1.0,
    insertRatio: 0
  },
  standard: {
    id: 'standard',
    icon: '⚖️',
    label: 'Standard',
    approx: '~49 tiles',
    desc: 'Median of Mario Party (~64), Pummel (~52) & Jackbox (~24)',
    posScale: 2.15,
    insertRatio: 0.92
  },
  grand: {
    id: 'grand',
    icon: '🗺️',
    label: 'Grand',
    approx: '~68 tiles',
    desc: 'Classic Mario Party epic scale — huge routes & big portal shortcuts',
    posScale: 3.18,
    insertRatio: 1.72
  }
};

export const BOARD_SIZE_LIST = Object.values(BOARD_SIZES);

const EXPANSION_TILE_CYCLE = ['COIN', 'BONUS', 'CHAOS', 'TRAP', 'COIN', 'BOOST', 'SHOP', 'COIN', 'TRAP', 'CHAOS'];

function catmullPoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const interp = (a, b, c, d) =>
    0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return {
    x: Number(interp(p0.x, p1.x, p2.x, p3.x).toFixed(3)),
    y: Number(interp(p0.y, p1.y, p2.y, p3.y).toFixed(3)),
    z: Number(interp(p0.z, p1.z, p2.z, p3.z).toFixed(3))
  };
}

const _scaledBoardCache = new Map();

function buildScaledBoard(baseBoard, sizeId = 'standard') {
  const cfg = BOARD_SIZES[sizeId] || BOARD_SIZES.standard;
  if (cfg.id === 'compact' || cfg.insertRatio <= 0) {
    return { ...baseBoard, boardSize: 'compact', worldScale: 1.0 };
  }

  const cacheKey = `${baseBoard.id}:${cfg.id}`;
  if (_scaledBoardCache.has(cacheKey)) return _scaledBoardCache.get(cacheKey);

  const s = cfg.posScale;
  const yScale = s;

  // Deep-clone original tiles with scaled coordinates (preserving all original IDs 0..N-1 & portalTarget!)
  const tiles = baseBoard.tiles.map((t) => ({
    ...t,
    x: Number((t.x * s).toFixed(3)),
    y: Number((t.y * yScale).toFixed(3)),
    z: Number((t.z * s).toFixed(3)),
    next: [...t.next]
  }));

  const branchMeta = {};
  Object.entries(baseBoard.branchMeta || {}).forEach(([k, list]) => {
    branchMeta[k] = list.map((o) => ({ ...o }));
  });

  // Track edge subdivision map: "u->v" -> [midId1, midId2, ...]
  const edgeMids = new Map();
  let acc = 0;
  let cycleIdx = 0;

  const subdivideEdge = (u, v, pPrev, pNext) => {
    const key = `${u}->${v}`;
    if (edgeMids.has(key)) return edgeMids.get(key);
    // Keep edges touching Crossroads Hubs (NEXUS) crisp & uncrowded; subdivide outer loop segments!
    if (!tiles[u].next.includes(v) || tiles[u].type === 'NEXUS' || tiles[v].type === 'NEXUS') {
      edgeMids.set(key, []);
      return [];
    }

    acc += cfg.insertRatio;
    const count = Math.floor(acc);
    acc -= count;
    if (count <= 0) {
      edgeMids.set(key, []);
      return [];
    }

    const p1 = tiles[u];
    const p2 = tiles[v];
    const p0 = pPrev || p1;
    const p3 = pNext || p2;
    const segZone = p2.zone !== 'nexus' ? p2.zone : p1.zone;
    const insertedIds = [];

    for (let k = 1; k <= count; k++) {
      const frac = k / (count + 1);
      const pt = catmullPoint(p0, p1, p2, p3, frac);
      let tileType = EXPANSION_TILE_CYCLE[cycleIdx++ % EXPANSION_TILE_CYCLE.length];
      // Avoid duplicating SHOP/TRAP right next to an identical neighbor
      if (tileType === p1.type || tileType === p2.type) tileType = 'COIN';
      const newId = tiles.length;
      tiles.push({
        id: newId,
        type: tileType,
        zone: segZone,
        x: pt.x,
        y: pt.y,
        z: pt.z,
        next: [],
        portalTarget: null
      });
      insertedIds.push(newId);
    }

    // Rewire directed graph: u -> mid[0] -> ... -> mid[last] -> v
    const nextIdx = tiles[u].next.indexOf(v);
    if (nextIdx !== -1) tiles[u].next[nextIdx] = insertedIds[0];
    for (let i = 0; i < insertedIds.length; i++) {
      tiles[insertedIds[i]].next = [i < insertedIds.length - 1 ? insertedIds[i + 1] : v];
    }

    // Keep crossroads branchMeta pointing at the first tile of the outgoing branch!
    if (branchMeta[u]) {
      branchMeta[u].forEach((opt) => {
        if (opt.targetId === v) opt.targetId = insertedIds[0];
      });
    }

    edgeMids.set(key, insertedIds);
    return insertedIds;
  };

  // Subdivide along all track curves first so Catmull-Rom tangents stay silky smooth
  const tracks = baseBoard.tracks.map((tr) => {
    const src = tr.ids;
    const n = src.length;
    const newIds = [];
    for (let i = 0; i < n; i++) {
      const u = src[i];
      newIds.push(u);
      const isLast = i === n - 1;
      if (isLast && !tr.closed) continue;
      const v = isLast ? src[0] : src[i + 1];
      const prevId = i > 0 ? src[i - 1] : tr.closed ? src[n - 1] : u;
      const nextId = isLast
        ? src[1 % n]
        : i + 2 < n
        ? src[i + 2]
        : tr.closed
        ? src[(i + 2) % n]
        : v;
      const mids = subdivideEdge(u, v, tiles[prevId], tiles[nextId]);
      mids.forEach((id) => newIds.push(id));
    }
    return { ...tr, ids: newIds };
  });

  // Catch any directed graph edges not explicitly in tracks
  const origCount = baseBoard.tiles.length;
  for (let u = 0; u < origCount; u++) {
    [...baseBoard.tiles[u].next].forEach((v) => {
      if (!edgeMids.has(`${u}->${v}`)) subdivideEdge(u, v, tiles[u], tiles[v]);
    });
  }

  const scaled = {
    ...baseBoard,
    boardSize: cfg.id,
    worldScale: s,
    tiles,
    tracks,
    branchMeta
  };
  _scaledBoardCache.set(cacheKey, scaled);
  return scaled;
}

export const BOARDS = {
  TROPICAL_LAGOON: buildTropicalLagoon(),
  FROST_SUMMIT: buildFrostSummit(),
  VOLCANO_KEEP: buildVolcanoKeep(),
  SKY_TEMPLE: buildSkyTemple(),
  HAUNTED_MANOR: buildHauntedManor(),
  CANDY_CIRCUIT: buildCandyCircuit(),
  CYBER_METRO: buildCyberMetro(),
  CLASSIC_V1: buildClassicV1()
};

export const BOARD_LIST = Object.values(BOARDS);

export function getBoard(boardId = 'TROPICAL_LAGOON', boardSize = 'standard') {
  const base = BOARDS[boardId] || BOARDS.TROPICAL_LAGOON;
  return buildScaledBoard(base, boardSize);
}

export function getStarCandidateIds(board) {
  return board.tiles
    .filter((t) => t.type !== 'NEXUS' && t.type !== 'PORTAL' && t.type !== 'SHOP')
    .map((t) => t.id);
}

export function shortestDistance(board, fromId, targetId) {
  if (fromId === targetId) return 0;
  const visited = new Set([fromId]);
  const queue = [[fromId, 0]];
  while (queue.length > 0) {
    const [cur, dist] = queue.shift();
    const tile = board.tiles[cur];
    if (!tile) continue;
    for (const nxt of tile.next) {
      if (nxt === targetId) return dist + 1;
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push([nxt, dist + 1]);
      }
    }
  }
  return 99;
}
