// Chaos Verse — 8 Distinct Organic Asymmetric 3D Boards (Mario Party × Pummel Party × LEGO Party)
// Zero repeated geometric patterns · Scattered multi-junction layouts · Anti-repetition organic tile scatter!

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
    desc: 'Visit the merchant to buy tactical items (Dual Dice, EMP Mines, Precision Rig, Star Siphon).'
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

export const RULE_MUTATORS = [
  { id: 'highRoller', icon: '💰', name: 'High Roller', desc: 'Start with 35⚡ Flux & 2 tactical items!' },
  { id: 'alwaysDual', icon: '🎲', name: '2× Dice Always', desc: 'Every normal roll throws Dual 3D Dice (2–12)!' },
  { id: 'cheapStars', icon: '⭐', name: '10⚡ Stars', desc: 'Chaos Stars cost only 10⚡ all match long!' },
  { id: 'chaosFrenzy', icon: '🌀', name: 'Chaos Frenzy', desc: '2× Ultimate Charge speed & Traps also trigger Chaos Cards!' }
];

export const TEAM_META = [
  { id: 0, name: 'TEAM ALPHA', short: 'ALPHA', icon: '🔴', hex: '#ff2a54' },
  { id: 1, name: 'TEAM OMEGA', short: 'OMEGA', icon: '🔵', hex: '#00e5ff' }
];

// ==================== DETERMINISTIC SEEDED PRNG & SPLINE ENGINE ====================
function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

function sampleSplinePolyline(rawPts, count) {
  const pts = rawPts.map((p) => (Array.isArray(p) ? { x: p[0], y: p[1], z: p[2] } : p));
  const dense = [];
  const cumLen = [0];
  const segs = pts.length - 1;
  const perSeg = 48;

  for (let s = 0; s < segs; s++) {
    const p0 = pts[Math.max(0, s - 1)];
    const p1 = pts[s];
    const p2 = pts[s + 1];
    const p3 = pts[Math.min(pts.length - 1, s + 2)];
    for (let j = s === 0 ? 0 : 1; j <= perSeg; j++) {
      const pt = catmullPoint(p0, p1, p2, p3, j / perSeg);
      if (dense.length > 0) {
        const prev = dense[dense.length - 1];
        cumLen.push(cumLen[cumLen.length - 1] + Math.hypot(pt.x - prev.x, pt.y - prev.y, pt.z - prev.z));
      }
      dense.push(pt);
    }
  }

  const totalLen = cumLen[cumLen.length - 1] || 1;
  const out = [];
  for (let k = 1; k <= count; k++) {
    const target = (k / (count + 1)) * totalLen;
    let idx = 0;
    while (idx < dense.length - 2 && cumLen[idx + 1] < target) idx++;
    const segLen = cumLen[idx + 1] - cumLen[idx] || 1;
    const frac = (target - cumLen[idx]) / segLen;
    const a = dense[idx];
    const b = dense[idx + 1];
    out.push({
      x: Number((a.x + (b.x - a.x) * frac).toFixed(3)),
      y: Number((a.y + (b.y - a.y) * frac).toFixed(3)),
      z: Number((a.z + (b.z - a.z) * frac).toFixed(3))
    });
  }
  return out;
}

// ==================== ANTI-REPETITION ORGANIC TILE SCATTERER ====================
// Assigns varied, scattered Mario/Pummel/LEGO-style tile types across every road with ZERO repeating cycles!
function scatterOrganicTiles(tiles, weights, seedNum, shopCount = 3) {
  const rng = mulberry32(seedNum);

  // Build undirected adjacency map so no two identical special tiles ever clump back-to-back!
  const adj = Array.from({ length: tiles.length }, () => new Set());
  tiles.forEach((t) => {
    (t.next || []).forEach((nId) => {
      adj[t.id].add(nId);
      if (adj[nId]) adj[nId].add(t.id);
    });
  });

  // Reset all non-fixed tiles (keep NEXUS junctions and PORTAL gates untouched)
  const mutable = [];
  tiles.forEach((t) => {
    if (t.type !== 'NEXUS' && t.type !== 'PORTAL') {
      t.type = null;
      mutable.push(t);
    }
  });

  // 1. Place well-spaced SHOP tiles scattered across distinct zones!
  const shopCandidates = [...mutable].sort(() => rng() - 0.5);
  const placedShops = [];
  for (const cand of shopCandidates) {
    if (placedShops.length >= shopCount) break;
    const tooClose = placedShops.some((s) => Math.hypot(s.x - cand.x, s.z - cand.z) < 11.5);
    const adjSpecial = Array.from(adj[cand.id]).some((nid) => tiles[nid]?.type === 'SHOP' || tiles[nid]?.type === 'NEXUS');
    if (!tooClose && !adjSpecial) {
      cand.type = 'SHOP';
      placedShops.push(cand);
    }
  }
  // Fallback if map is compact
  for (const cand of shopCandidates) {
    if (placedShops.length >= Math.min(2, shopCount)) break;
    if (!cand.type) {
      cand.type = 'SHOP';
      placedShops.push(cand);
    }
  }

  // 2. Scatter COIN / BONUS / TRAP / CHAOS / BOOST organically using biome weights + anti-clump filter
  const pool = [
    { type: 'COIN', w: weights.COIN ?? 36 },
    { type: 'BONUS', w: weights.BONUS ?? 18 },
    { type: 'TRAP', w: weights.TRAP ?? 15 },
    { type: 'CHAOS', w: weights.CHAOS ?? 17 },
    { type: 'BOOST', w: weights.BOOST ?? 14 }
  ];

  // Visit tiles in shuffled order for genuine organic scatter (never linear A-B-C-A-B-C!)
  const remaining = mutable.filter((t) => !t.type).sort(() => rng() - 0.5);
  for (const tile of remaining) {
    const neighborTypes = new Set(Array.from(adj[tile.id]).map((nid) => tiles[nid]?.type).filter(Boolean));
    // Avoid duplicating special tiles next to each other; allow COIN occasionally if needed
    const allowed = pool.filter((p) => p.type === 'COIN' || !neighborTypes.has(p.type));
    const choices = allowed.length ? allowed : pool;
    const totalW = choices.reduce((sum, c) => sum + c.w, 0);
    let roll = rng() * totalW;
    let picked = choices[0].type;
    for (const c of choices) {
      roll -= c.w;
      if (roll <= 0) {
        picked = c.type;
        break;
      }
    }
    tile.type = picked;
  }
}

// ==================== ORGANIC ASYMMETRIC BOARD GRAPH BUILDER ====================
// Builds any multi-junction 3D board from named anchor nodes & curved spline roads!
function buildOrganicNetwork({ anchors, segments, portals = [], tileWeights, seedKey }) {
  const tiles = [];
  const anchorIdByName = new Map();

  // 1. Register anchor nodes first (anchor[0] is always tile 0 = start hub!)
  anchors.forEach((a) => {
    const id = tiles.length;
    anchorIdByName.set(a.name, id);
    tiles.push({
      id,
      type: a.type || 'NEXUS',
      zone: a.zone || 'nexus',
      x: Number(a.pos[0].toFixed(3)),
      y: Number(a.pos[1].toFixed(3)),
      z: Number(a.pos[2].toFixed(3)),
      next: [],
      portalTarget: null
    });
  });

  const tracks = [];
  const branchMeta = {};
  const segTileMap = new Map(); // segmentName -> array of intermediate tile IDs

  // 2. Build curved spline roads between anchors
  segments.forEach((seg) => {
    const fromId = anchorIdByName.get(seg.from);
    const toId = anchorIdByName.get(seg.to);
    const fromTile = tiles[fromId];
    const toTile = tiles[toId];
    const ctrlPts = [
      [fromTile.x, fromTile.y, fromTile.z],
      ...(seg.via || []),
      [toTile.x, toTile.y, toTile.z]
    ];

    const midPts = sampleSplinePolyline(ctrlPts, seg.count);
    const midIds = [];
    midPts.forEach((pt) => {
      const id = tiles.length;
      tiles.push({
        id,
        type: 'COIN', // overwritten cleanly by organic scatterer
        zone: seg.zone,
        x: pt.x,
        y: pt.y,
        z: pt.z,
        next: [],
        portalTarget: null
      });
      midIds.push(id);
    });

    segTileMap.set(seg.name, midIds);

    // Wire directed graph: fromId -> midIds[0] -> ... -> toId
    const firstTarget = midIds.length > 0 ? midIds[0] : toId;
    if (!fromTile.next.includes(firstTarget)) fromTile.next.push(firstTarget);
    for (let i = 0; i < midIds.length; i++) {
      tiles[midIds[i]].next = [i < midIds.length - 1 ? midIds[i + 1] : toId];
    }

    tracks.push({
      ids: [fromId, ...midIds, toId],
      closed: false,
      color: seg.color
    });

    // Store branch metadata whenever a segment leaves a Crossroads Junction
    if (seg.branchLabel) {
      if (!branchMeta[fromId]) branchMeta[fromId] = [];
      branchMeta[fromId].push({
        targetId: firstTarget,
        key: String(branchMeta[fromId].length + 1),
        zone: seg.zone,
        label: seg.branchLabel,
        color: seg.branchColor || `#${(seg.color >>> 0).toString(16).padStart(6, '0')}`,
        desc: seg.branchDesc || ''
      });
    }
  });

  // 3. Wire linked Warp Portals (by segment name + index, or direct anchor name)
  const resolvePortalRef = (ref) => {
    if (typeof ref === 'string') return anchorIdByName.get(ref);
    const arr = segTileMap.get(ref.seg) || [];
    return arr[Math.min(arr.length - 1, Math.max(0, ref.idx))];
  };

  portals.forEach(([aRef, bRef, oneWay]) => {
    const aId = resolvePortalRef(aRef);
    const bId = resolvePortalRef(bRef);
    if (aId == null || bId == null) return;
    tiles[aId].type = 'PORTAL';
    tiles[aId].portalTarget = bId;
    if (!oneWay) {
      tiles[bId].type = 'PORTAL';
      tiles[bId].portalTarget = aId;
    }
  });

  // Clean out branchMeta entries for nodes that only ended up with 1 outgoing edge
  Object.keys(branchMeta).forEach((k) => {
    if ((tiles[Number(k)]?.next?.length || 0) <= 1) delete branchMeta[k];
  });

  // 4. Run initial deterministic organic tile scatter (zero repeating sequences!)
  scatterOrganicTiles(tiles, tileWeights, hashStr(seedKey), 3);

  return { tiles, tracks, branchMeta, tileWeights };
}

// ==================== 1. SUNBURST ATOLL — ASYMMETRIC 3-ISLAND ARCHIPELAGO ====================
function buildTropicalLagoon() {
  const net = buildOrganicNetwork({
    seedKey: 'TROPICAL_LAGOON_V2',
    tileWeights: { COIN: 36, BONUS: 18, BOOST: 18, CHAOS: 15, TRAP: 13 },
    anchors: [
      { name: 'pier', pos: [-13.5, 0, 8.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'tiki', pos: [-2.0, 1.8, -12.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'reef', pos: [14.5, 0.4, 3.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'palmCoast',
        from: 'pier',
        to: 'tiki',
        zone: 'palm',
        color: 0x22c55e,
        count: 7,
        via: [[-18.5, 0.5, 0.5], [-14.0, 1.4, -10.0]],
        branchLabel: '🌴 Palm Peninsula',
        branchDesc: 'Winding sandy beach with Whirlpool Warp & shady cove!'
      },
      {
        name: 'lagoonBridge',
        from: 'pier',
        to: 'reef',
        zone: 'boardwalk',
        color: 0xfde047,
        count: 6,
        via: [[-4.0, 0.2, 13.5], [7.5, 0.6, 12.0]],
        branchLabel: '🏖️ Sunset Boardwalk',
        branchDesc: 'Curved timber bridge across the sparkling southern lagoon!'
      },
      {
        name: 'coralArc',
        from: 'tiki',
        to: 'reef',
        zone: 'coral',
        color: 0xfb923c,
        count: 6,
        via: [[9.0, 1.5, -13.0], [18.0, 0.8, -5.0]],
        branchLabel: '🪸 Coral Shoal',
        branchDesc: 'High-payout shipwreck cove & eastern Whirlpool Portal!'
      },
      {
        name: 'tikiDrop',
        from: 'tiki',
        to: 'pier',
        zone: 'palm',
        color: 0x38bdf8,
        count: 4,
        via: [[-5.0, 1.1, -3.2], [-8.5, 0.5, 2.5]],
        branchLabel: '🌊 Lagoon Shortcut',
        branchDesc: 'Direct inner sandbar straight back to Sandy Pier!'
      },
      {
        name: 'reefReturn',
        from: 'reef',
        to: 'pier',
        zone: 'boardwalk',
        color: 0xf59e0b,
        count: 4,
        via: [[5.5, 1.4, 1.5], [-2.5, 0.9, 5.5]],
        branchLabel: '⛵ Tradewind Pier',
        branchDesc: 'Breezy mid-lagoon crossing back to Sandy Pier!'
      }
    ],
    portals: [[{ seg: 'palmCoast', idx: 2 }, { seg: 'coralArc', idx: 4 }, false]]
  });

  return {
    id: 'TROPICAL_LAGOON',
    biome: 'tropical',
    name: '🌴 Sunburst Atoll',
    shortName: '🌴 Sunburst Atoll',
    accent: '#22c55e',
    tagline: '3-Island Archipelago · Tidal Drift',
    gimmick: '🌊 Rising Tide Quirk: Every 2 rounds, High Tide drifts all pilots +2 spaces & spawns +4⚡ Seashell Caches!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { tideCycles: true },
    theme: {
      floorMode: 0,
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
    zones: {
      palm: { name: 'Palm Peninsula', color: '#22c55e' },
      boardwalk: { name: 'Sunset Boardwalk', color: '#fde047' },
      coral: { name: 'Coral Shoal', color: '#fb923c' }
    },
    ...net
  };
}

// ==================== 2. GLACIER PEAK — ASYMMETRIC ALPINE SKI SWITCHBACK ====================
function buildFrostSummit() {
  const net = buildOrganicNetwork({
    seedKey: 'FROST_SUMMIT_V2',
    tileWeights: { COIN: 34, BONUS: 18, BOOST: 18, CHAOS: 16, TRAP: 14 },
    anchors: [
      { name: 'lodge', pos: [-13.5, 0, 11.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'summit', pos: [1.5, 4.2, -13.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'basin', pos: [13.5, 0.4, 8.0], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'switchback',
        from: 'lodge',
        to: 'summit',
        zone: 'alpine',
        color: 0x38bdf8,
        count: 8,
        via: [[-18.0, 1.0, 2.0], [-10.0, 2.2, -4.5], [-13.5, 3.3, -12.5]],
        branchLabel: '🎿 Alpine Switchback',
        branchDesc: 'Winding S-curve ski trail climbing up to the Glacier Summit!'
      },
      {
        name: 'iceRidge',
        from: 'lodge',
        to: 'summit',
        zone: 'core', // Triggers Glacier Peak Ice Slide (+2 glide!) quirk!
        color: 0xe0f2fe,
        count: 4,
        via: [[-4.5, 2.2, 3.0], [-2.0, 3.4, -4.8]],
        branchLabel: '🧊 Crystal Ice Ridge',
        branchDesc: 'Slippery glacier shortcut — instant +2 extra Ice Slide steps!'
      },
      {
        name: 'eastGlacier',
        from: 'summit',
        to: 'basin',
        zone: 'glacier',
        color: 0x7dd3fc,
        count: 6,
        via: [[12.5, 3.2, -11.5], [18.5, 1.8, -2.5]],
        branchLabel: '❄️ Avalanche Run',
        branchDesc: 'Fast downhill glacier curve with Ice Cave Warp!'
      },
      {
        name: 'gondolaDrop',
        from: 'summit',
        to: 'basin',
        zone: 'core', // Also Ice Slide!
        color: 0xbae6fd,
        count: 4,
        via: [[5.5, 2.9, -4.5], [8.5, 1.6, 2.0]],
        branchLabel: '🧊 Gondola Slide',
        branchDesc: 'Steep Ice Ridge drop straight to Frozen Lake Basin (+2 slide)!'
      },
      {
        name: 'frozenLake',
        from: 'basin',
        to: 'lodge',
        zone: 'lake',
        color: 0xffffff,
        count: 6,
        via: [[5.5, 0.0, 14.5], [-5.5, 0.0, 15.0]],
        branchLabel: '⛄ Frozen Lake Shore',
        branchDesc: 'Wide snowy lakeside return toward Base Ski Lodge.'
      }
    ],
    portals: [[{ seg: 'switchback', idx: 3 }, { seg: 'eastGlacier', idx: 3 }, false]]
  });

  return {
    id: 'FROST_SUMMIT',
    biome: 'frost',
    name: '❄️ Glacier Peak',
    shortName: '❄️ Glacier Peak',
    accent: '#7dd3fc',
    tagline: 'Ski Switchbacks · Ice Slide +2',
    gimmick: '🧊 Slippery Ice Quirk: Crystal Ice Ridge shortcuts grant +2 Slide steps, and low rolls (1–2) get +2 Snowball Boost!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { iceSlide: true, snowballFloor: true },
    theme: {
      floorMode: 1,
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
    zones: {
      alpine: { name: 'Alpine Switchback', color: '#38bdf8' },
      core: { name: 'Crystal Ice Ridge', color: '#e0f2fe' },
      glacier: { name: 'Avalanche Run', color: '#7dd3fc' },
      lake: { name: 'Frozen Lake Shore', color: '#ffffff' }
    },
    ...net
  };
}

// ==================== 3. MAGMA CITADEL — JAGGED VOLCANO CRATER & LAVA BRIDGE ====================
function buildVolcanoKeep() {
  const net = buildOrganicNetwork({
    seedKey: 'VOLCANO_KEEP_V2',
    tileWeights: { COIN: 28, BONUS: 24, TRAP: 20, CHAOS: 16, BOOST: 12 },
    anchors: [
      { name: 'gate', pos: [-2.0, 0, 15.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'bastion', pos: [-15.5, 2.5, -2.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'spire', pos: [14.0, 1.8, -5.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'westCrag',
        from: 'gate',
        to: 'bastion',
        zone: 'forge',
        color: 0xff3b1f,
        count: 6,
        via: [[-13.5, 0.8, 13.0], [-18.5, 1.9, 5.5]],
        branchLabel: '🌋 Obsidian Rim',
        branchDesc: 'Jagged volcanic cliffside lined with Vaults & Ember Traps!'
      },
      {
        name: 'sulfurPath',
        from: 'gate',
        to: 'spire',
        zone: 'sulfur',
        color: 0xfacc15,
        count: 6,
        via: [[10.5, 0.5, 13.5], [17.5, 1.2, 4.5]],
        branchLabel: '⚡ Sulfur Cavern',
        branchDesc: 'Eastern jagged gorge with Magma Warp & Forged Shops!'
      },
      {
        name: 'northPeak',
        from: 'bastion',
        to: 'spire',
        zone: 'ember',
        color: 0xffa500,
        count: 7,
        via: [[-12.5, 3.6, -14.0], [1.5, 4.4, -15.5], [11.5, 3.0, -12.5]],
        branchLabel: '🔥 Caldera Summit',
        branchDesc: 'High volcano rim packed with Treasure Vaults!'
      },
      {
        name: 'cauldronBridge',
        from: 'bastion',
        to: 'spire',
        zone: 'forge',
        color: 0xff5500,
        count: 4,
        via: [[-6.5, 2.4, -3.5], [4.5, 2.1, -4.5]],
        branchLabel: '🌉 Cauldron Bridge',
        branchDesc: 'Daring suspended bridge right across the bubbling magma pit!'
      },
      {
        name: 'lavaDescent',
        from: 'spire',
        to: 'gate',
        zone: 'ember',
        color: 0xf97316,
        count: 5,
        via: [[7.5, 1.2, 2.5], [2.5, 0.6, 8.8]],
        branchLabel: '☄️ Lava Chute',
        branchDesc: 'Direct obsidian ramp dropping straight to Fortress Gate.'
      }
    ],
    portals: [[{ seg: 'northPeak', idx: 2 }, { seg: 'sulfurPath', idx: 2 }, false]]
  });

  return {
    id: 'VOLCANO_KEEP',
    biome: 'volcano',
    name: '🌋 Magma Citadel',
    shortName: '🌋 Magma Citadel',
    accent: '#ff5500',
    tagline: 'Crater Rim & Bridge · 12⚡ Stars',
    gimmick: '🌋 Volcanic Frenzy Quirk: Stars cost only 12⚡, and every Trap eruption showers +2⚡ embers onto all rivals!',
    starCost: 12,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { emberSplashOnTrap: true },
    theme: {
      floorMode: 2,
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
    zones: {
      forge: { name: 'Obsidian Rim', color: '#ff3b1f' },
      ember: { name: 'Caldera Summit', color: '#ffa500' },
      sulfur: { name: 'Sulfur Cavern', color: '#facc15' }
    },
    ...net
  };
}

// ==================== 4. CLOUDTOP SANCTUARY — ASCENDING STEPPED SKY-ARCHIPELAGO ====================
function buildSkyTemple() {
  const net = buildOrganicNetwork({
    seedKey: 'SKY_TEMPLE_V2',
    tileWeights: { COIN: 33, BONUS: 22, BOOST: 17, CHAOS: 16, TRAP: 12 },
    anchors: [
      { name: 'cloudGate', pos: [-13.5, 0, 12.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'terrace', pos: [12.5, 3.0, 5.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'nimbus', pos: [-7.5, 5.6, -11.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'summit', pos: [2.0, 8.6, -1.5], zone: 'summit', type: 'PORTAL' }
    ],
    segments: [
      {
        name: 'sunSteps',
        from: 'cloudGate',
        to: 'terrace',
        zone: 'sun',
        color: 0xfacc15,
        count: 6,
        via: [[-2.0, 1.0, 15.5], [8.5, 2.0, 13.0]],
        branchLabel: '☀️ Sun Terrace',
        branchDesc: 'Golden marble steps climbing toward the Eastern Sky Plaza!'
      },
      {
        name: 'windmill',
        from: 'cloudGate',
        to: 'nimbus',
        zone: 'ivory',
        color: 0xe2e8f0,
        count: 7,
        via: [[-18.0, 1.8, 2.5], [-16.5, 3.9, -7.5]],
        branchLabel: '🏛️ Windmill Ascent',
        branchDesc: 'High western cloud cliff sweeping up to Nimbus Arch!'
      },
      {
        name: 'eastArch',
        from: 'terrace',
        to: 'nimbus',
        zone: 'sun',
        color: 0xfde047,
        count: 6,
        via: [[16.5, 4.2, -5.0], [7.0, 5.2, -14.0]],
        branchLabel: '🌤️ Rainbow Arch',
        branchDesc: 'Scenic northern altitude bridge paying +3⚡ Altitude Bonus!'
      },
      {
        name: 'directSpire',
        from: 'terrace',
        to: 'summit',
        zone: 'ivory',
        color: 0xffffff,
        count: 3,
        via: [[10.5, 5.0, 2.5], [6.5, 7.1, 0.5]],
        branchLabel: '⚡ Direct Skyway',
        branchDesc: 'Steep marble climb straight to the Celestial Apex Shield!'
      },
      {
        name: 'apexClimb',
        from: 'nimbus',
        to: 'summit',
        zone: 'sun',
        color: 0xfbbf24,
        count: 3,
        via: [[-4.8, 6.7, -8.0], [-1.5, 7.8, -5.2]],
        branchLabel: '👑 Celestial Apex',
        branchDesc: 'Reach the Sky Summit for a FREE Shield & Sky-Dive Portal!'
      }
    ],
    // One-way Sky-Dive Portal from Celestial Summit straight back to Cloud Gate!
    portals: [['summit', 'cloudGate', true]]
  });

  // Also ensure summit.next = [0] for shortestDistance graph reachability
  const summitId = net.tiles.findIndex((t) => t.zone === 'summit');
  if (summitId !== -1) net.tiles[summitId].next = [0];

  return {
    id: 'SKY_TEMPLE',
    biome: 'sky',
    name: '☁️ Cloudtop Sanctuary',
    shortName: '☁️ Cloud Temple',
    accent: '#facc15',
    tagline: 'Stepped Sky-Islands · Summit Shield',
    gimmick: '🌤️ Celestial Quirk: Upper spire tiles pay +3⚡ Altitude Bonus & reaching the Sky Summit grants a FREE Shield!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { altitudeBonus: 3, summitShield: true },
    theme: {
      floorMode: 3,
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
    zones: {
      sun: { name: 'Sun Terrace', color: '#facc15' },
      ivory: { name: 'Windmill Cliffs', color: '#e2e8f0' },
      summit: { name: 'Celestial Apex', color: '#fbbf24' }
    },
    ...net
  };
}

// ==================== 5. PHANTOM CARNIVAL — CROOKED MANOR, MIDWAY & GRAVEYARD MAZE ====================
function buildHauntedManor() {
  const net = buildOrganicNetwork({
    seedKey: 'HAUNTED_MANOR_V2',
    tileWeights: { COIN: 28, BONUS: 18, CHAOS: 24, TRAP: 17, BOOST: 13 },
    anchors: [
      { name: 'foyer', pos: [-13.5, 0, 10.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'midway', pos: [10.5, 0.6, 12.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'crypt', pos: [14.5, 1.8, -10.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'belltower', pos: [-10.0, 2.2, -10.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'pumpkinMidway',
        from: 'foyer',
        to: 'midway',
        zone: 'midway',
        color: 0xf97316,
        count: 5,
        via: [[-4.0, 0.3, 14.5], [3.5, 0.5, 10.0]],
        branchLabel: '🎃 Pumpkin Midway',
        branchDesc: 'Crooked carnival boardwalk packed with Chaos Rifts!'
      },
      {
        name: 'ghostHall',
        from: 'foyer',
        to: 'belltower',
        zone: 'manor',
        color: 0xc084fc,
        count: 5,
        via: [[-17.5, 1.0, 1.5], [-15.0, 1.8, -5.5]],
        branchLabel: '👻 Ghost Hallway',
        branchDesc: 'Eerie manor wing with Cursed Mirror Portal!'
      },
      {
        name: 'cemetery',
        from: 'midway',
        to: 'crypt',
        zone: 'crypt',
        color: 0x4ade80,
        count: 5,
        via: [[17.5, 1.1, 4.0], [17.0, 1.6, -4.0]],
        branchLabel: '🪦 Cemetery Alley',
        branchDesc: 'Twisting graveyard lane leading to Crypt Gate!'
      },
      {
        name: 'ferrisCut',
        from: 'midway',
        to: 'belltower',
        zone: 'midway',
        color: 0xfacc15,
        count: 4,
        via: [[4.5, 1.6, 3.5], [-3.5, 2.0, -3.5]],
        branchLabel: '🎡 Haunted Shortcut',
        branchDesc: 'Cut diagonally across the ghostly carnival grounds!'
      },
      {
        name: 'hauntedRidge',
        from: 'crypt',
        to: 'belltower',
        zone: 'crypt',
        color: 0x22c55e,
        count: 5,
        via: [[6.0, 2.5, -15.5], [-2.5, 2.6, -14.0]],
        branchLabel: '🕯️ Candle Ridge',
        branchDesc: 'High moonlit parapet overlooking the spooky carnival.'
      },
      {
        name: 'atticDrop',
        from: 'belltower',
        to: 'foyer',
        zone: 'manor',
        color: 0xa855f7,
        count: 4,
        via: [[-8.5, 1.4, -2.5], [-10.5, 0.6, 4.5]],
        branchLabel: '🦇 Belltower Spiral',
        branchDesc: 'Direct shadowy descent back to Manor Foyer.'
      }
    ],
    portals: [[{ seg: 'ghostHall', idx: 2 }, { seg: 'cemetery', idx: 2 }, false]]
  });

  return {
    id: 'HAUNTED_MANOR',
    biome: 'haunted',
    name: '🎃 Phantom Carnival',
    shortName: '🎃 Phantom Manor',
    accent: '#f97316',
    tagline: 'Crooked 4-Fork Maze · Ghost Tax',
    gimmick: '👻 Haunted Quirk: Crossing any Manor Hub siphons 2⚡ from the 1st-place leader + Chaos Rifts pay +3⚡!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { ghostTaxOnHub: true, doubleChaosBonus: true },
    theme: {
      floorMode: 4,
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
    zones: {
      midway: { name: 'Pumpkin Midway', color: '#f97316' },
      manor: { name: 'Ghost Manor', color: '#c084fc' },
      crypt: { name: 'Cemetery Alley', color: '#4ade80' }
    },
    ...net
  };
}

// ==================== 6. SUGAR RUSH KINGDOM — WINDING S-CURVE GINGERBREAD RIVER ====================
function buildCandyCircuit() {
  const net = buildOrganicNetwork({
    seedKey: 'CANDY_CIRCUIT_V2',
    tileWeights: { COIN: 32, BONUS: 24, BOOST: 18, CHAOS: 15, TRAP: 11 },
    anchors: [
      { name: 'bakery', pos: [-15.5, 0, 6.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'donut', pos: [0.5, 3.0, -2.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'caramel', pos: [15.0, 0.8, 7.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'berryRiver',
        from: 'bakery',
        to: 'donut',
        zone: 'berry',
        color: 0xff4da6,
        count: 6,
        via: [[-16.5, 0.8, -6.0], [-9.0, 2.0, -13.0], [-2.5, 2.7, -9.5]],
        branchLabel: '🍓 Berry Swirl River',
        branchDesc: 'Sweeping pink frosting bend climbing onto Donut Overpass!'
      },
      {
        name: 'gumdropCut',
        from: 'bakery',
        to: 'donut',
        zone: 'mint',
        color: 0x2dd4bf,
        count: 4,
        via: [[-9.5, 1.4, 3.0], [-4.5, 2.4, 0.5]],
        branchLabel: '🌿 Gumdrop Hill',
        branchDesc: 'Quick minty climb straight onto the elevated Donut Overpass!'
      },
      {
        name: 'caramelLoop',
        from: 'donut',
        to: 'caramel',
        zone: 'caramel',
        color: 0xfbbf24,
        count: 7,
        via: [[6.0, 2.5, -13.0], [16.5, 1.8, -10.0], [18.5, 1.2, 0.0]],
        branchLabel: '🍮 Caramel Spiral',
        branchDesc: 'Outer golden caramel loop packed with Vaults & Candy Shops!'
      },
      {
        name: 'frostBridge',
        from: 'donut',
        to: 'caramel',
        zone: 'berry',
        color: 0xf472b6,
        count: 4,
        via: [[6.0, 2.2, 1.5], [10.5, 1.4, 4.8]],
        branchLabel: '🍩 Sprinkle Bridge',
        branchDesc: 'Direct frosting chute dropping down to Caramel Bend!'
      },
      {
        name: 'mintReturn',
        from: 'caramel',
        to: 'bakery',
        zone: 'mint',
        color: 0x5eead4,
        count: 7,
        via: [[6.5, 0.4, 14.5], [-4.5, 0.2, 13.5], [-11.5, 0.1, 11.0]],
        branchLabel: '🍬 Marshmallow Shore',
        branchDesc: 'Winding southern river return to Gingerbread Bakery.'
      }
    ],
    portals: [[{ seg: 'berryRiver', idx: 2 }, { seg: 'mintReturn', idx: 2 }, false]]
  });

  return {
    id: 'CANDY_CIRCUIT',
    name: 'Sugar Rush Kingdom',
    shortName: '🍭 Sugar Rush',
    biome: 'candy',
    tagline: 'Gingerbread S-River · Donut Overpass',
    accent: '#ff66b2',
    starCost: 14,
    boostSteps: 3,
    shopDiscount: 1,
    quirks: { sugarCombo: true, candyShowerOnBoost: true },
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
    zones: {
      berry: { name: 'Berry Swirl River', color: '#ff4da6' },
      mint: { name: 'Mint Marshmallow Shore', color: '#2dd4bf' },
      caramel: { name: 'Caramel Spiral', color: '#fbbf24' }
    },
    ...net
  };
}

// ==================== 7. CYBER METRO MATRIX — STAGGERED CITY BLOCKS & CURVED MONORAIL ====================
function buildCyberMetro() {
  const net = buildOrganicNetwork({
    seedKey: 'CYBER_METRO_V2',
    tileWeights: { COIN: 31, BONUS: 18, BOOST: 23, CHAOS: 15, TRAP: 13 },
    anchors: [
      { name: 'plaza', pos: [-14.0, 0, 12.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'nwTech', pos: [-11.5, 0.8, -11.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'eastSpire', pos: [14.5, 1.4, -8.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'arcade', pos: [11.5, 0.0, 11.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'neonAve',
        from: 'plaza',
        to: 'nwTech',
        zone: 'express',
        color: 0x00e5ff,
        count: 5,
        via: [[-16.0, 0.2, 4.0], [-14.5, 0.5, -4.0]],
        branchLabel: '🌃 Neon Avenue',
        branchDesc: 'High-speed northbound boulevard with +4 Boosts & -2⚡ Shops!'
      },
      {
        name: 'subwayTrench',
        from: 'plaza',
        to: 'arcade',
        zone: 'subway',
        color: 0x38bdf8,
        count: 5,
        via: [[-5.5, -0.8, 14.0], [3.5, -0.6, 13.5]],
        branchLabel: '🚇 Subway Trench',
        branchDesc: 'Recessed express line running underneath Downtown!'
      },
      {
        name: 'skywayNorth',
        from: 'nwTech',
        to: 'eastSpire',
        zone: 'express',
        color: 0x00ffea,
        count: 5,
        via: [[-2.0, 1.2, -14.5], [7.5, 1.4, -13.0]],
        branchLabel: '⚡ Tech Skyway',
        branchDesc: 'Northern cyber boulevard with Data Uplink Warp!'
      },
      {
        name: 'monorail',
        from: 'nwTech',
        to: 'arcade',
        zone: 'monorail',
        color: 0xffe600,
        count: 5,
        via: [[-3.5, 4.4, -4.5], [5.0, 4.8, 1.5]],
        branchLabel: '🚝 Elevated Monorail',
        branchDesc: 'Soaring curved overpass swooping straight across Downtown!'
      },
      {
        name: 'cyberBlvd',
        from: 'eastSpire',
        to: 'arcade',
        zone: 'express',
        color: 0xff00c8,
        count: 5,
        via: [[16.5, 1.0, -0.5], [15.5, 0.4, 6.0]],
        branchLabel: '👾 Arcade Strip',
        branchDesc: 'Neon eastbound expressway loaded with Vaults & Boosts!'
      },
      {
        name: 'westReturn',
        from: 'arcade',
        to: 'plaza',
        zone: 'subway',
        color: 0xbd00ff,
        count: 4,
        via: [[3.5, 0.5, 7.2], [-5.5, 0.5, 7.8]],
        branchLabel: '🌉 Mid-City Viaduct',
        branchDesc: 'Fast cross-town return lane to Downtown Plaza.'
      }
    ],
    portals: [[{ seg: 'neonAve', idx: 2 }, { seg: 'cyberBlvd', idx: 2 }, false]]
  });

  return {
    id: 'CYBER_METRO',
    biome: 'cyber',
    name: '🌃 Cyber Metro Matrix',
    shortName: '🌃 Cyber Metro',
    accent: '#00e5ff',
    tagline: 'City Grid & Monorail · +4 Boost',
    gimmick: '⚡ Hyper-Rail Quirk: Boost Pads rocket +4 spaces & Cyber Shops sell all items at -2⚡ Black Market discount!',
    starCost: 15,
    boostSteps: 4,
    shopDiscount: 2,
    quirks: {},
    theme: {
      floorMode: 5,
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
    zones: {
      express: { name: 'Neon Expressway', color: '#00e5ff' },
      monorail: { name: 'Elevated Monorail', color: '#ffe600' },
      subway: { name: 'Subway Trench', color: '#bd00ff' }
    },
    ...net
  };
}

// ==================== 8. CLASSIC v1.0 MAYHEM — TILTED ASYMMETRIC 3D MÖBIUS RIBBON ====================
function buildClassicV1() {
  const net = buildOrganicNetwork({
    seedKey: 'CLASSIC_V1_V2',
    tileWeights: { COIN: 30, BONUS: 20, CHAOS: 20, BOOST: 16, TRAP: 14 },
    anchors: [
      { name: 'core', pos: [-2.0, 0, 3.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'overpass', pos: [12.0, 3.2, -9.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'westRibbon',
        from: 'core',
        to: 'core',
        zone: 'west',
        color: 0x00e5ff,
        count: 10,
        via: [[-10.5, 0.8, 12.5], [-19.0, 1.6, 4.0], [-17.5, 2.2, -8.5], [-10.0, 1.0, -4.0]],
        branchLabel: '💠 Cyan Ribbon',
        branchDesc: 'Skewed retro loop with West Portal Loot Drop!'
      },
      {
        name: 'eastClimb',
        from: 'core',
        to: 'overpass',
        zone: 'east',
        color: 0xff2a54,
        count: 6,
        via: [[7.5, 0.9, 10.0], [17.0, 2.1, 4.0], [17.5, 2.9, -4.0]],
        branchLabel: '🔥 Crimson Bank',
        branchDesc: 'High-banked neon curve climbing to the Retro Overpass!'
      },
      {
        name: 'highFlyover',
        from: 'overpass',
        to: 'core',
        zone: 'east',
        color: 0xffe600,
        count: 4,
        via: [[7.0, 3.6, -4.5], [3.2, 2.2, -0.8]],
        branchLabel: '🚀 Overpass Shortcut',
        branchDesc: 'Elevated neon flyover straight back to Classic Core!'
      },
      {
        name: 'outerArc',
        from: 'overpass',
        to: 'core',
        zone: 'west',
        color: 0x38bdf8,
        count: 6,
        via: [[4.5, 2.5, -16.0], [-4.5, 1.8, -14.5], [-3.2, 0.7, -5.8]],
        branchLabel: '⚡ North Warp Arc',
        branchDesc: 'Outer bonus arc packed with Chaos Rifts & Vaults!'
      }
    ],
    portals: [[{ seg: 'westRibbon', idx: 4 }, { seg: 'eastClimb', idx: 3 }, false]]
  });

  return {
    id: 'CLASSIC_V1',
    biome: 'classic_v1',
    name: '💠 Classic v1.0 Mayhem',
    shortName: '💠 Classic v1.0',
    accent: '#ff2a54',
    tagline: 'Tilted 3D Ribbon · Portal Loot',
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
    zones: {
      west: { name: 'Cyan Ribbon', color: '#00e5ff' },
      east: { name: 'Crimson Overpass', color: '#ff2a54' }
    },
    ...net
  };
}

// ==================== DYNAMIC 3-TIER MAP SIZE ENGINE ====================
export const BOARD_SIZES = {
  compact: {
    id: 'compact',
    icon: '⚡',
    label: 'Compact',
    approx: '~29 tiles',
    desc: 'Fast Blitz / Jackbox pace — quick laps & frequent duels',
    posScale: 1.0,
    insertRatio: 0,
    shopCount: 3
  },
  standard: {
    id: 'standard',
    icon: '⚖️',
    label: 'Standard',
    approx: '~49 tiles',
    desc: 'Median of Mario Party (~64), Pummel (~52) & Jackbox (~24)',
    posScale: 1.95,
    insertRatio: 0.85,
    shopCount: 4
  },
  grand: {
    id: 'grand',
    icon: '🗺️',
    label: 'Grand',
    approx: '~68 tiles',
    desc: 'Classic Mario Party epic scale — huge routes & big portal shortcuts',
    posScale: 2.85,
    insertRatio: 1.55,
    shopCount: 5
  }
};

export const BOARD_SIZE_LIST = Object.values(BOARD_SIZES);

const _scaledBoardCache = new Map();

function buildScaledBoard(baseBoard, sizeId = 'standard', matchSeed = null) {
  const cfg = BOARD_SIZES[sizeId] || BOARD_SIZES.standard;
  const effectiveSeed = matchSeed != null ? Number(matchSeed) >>> 0 : hashStr(`${baseBoard.id}:${cfg.id}:default`);
  const cacheKey = `${baseBoard.id}:${cfg.id}:${effectiveSeed}`;
  if (_scaledBoardCache.has(cacheKey)) return _scaledBoardCache.get(cacheKey);

  const s = cfg.posScale;
  const yScale = s;
  const rng = mulberry32(effectiveSeed ^ 0x9e3779b9);

  // Deep-clone base tiles with scaled coordinates (preserving all original IDs 0..N-1 & portalTarget!)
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

  let tracks = baseBoard.tracks.map((tr) => ({ ...tr, ids: [...tr.ids] }));

  if (cfg.insertRatio > 0) {
    const edgeMids = new Map();
    let acc = 0;

    const subdivideEdge = (u, v, pPrev, pNext) => {
      const key = `${u}->${v}`;
      if (edgeMids.has(key)) return edgeMids.get(key);
      if (
        !tiles[u].next.includes(v) ||
        tiles[u].type === 'NEXUS' ||
        tiles[v].type === 'NEXUS' ||
        tiles[u].zone === 'summit' ||
        tiles[v].zone === 'summit'
      ) {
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

      // Subtle organic perpendicular road meander so longer roads wind naturally!
      const dx = p2.x - p1.x;
      const dz = p2.z - p1.z;
      const segLen = Math.max(0.1, Math.hypot(dx, dz));
      const perpX = -dz / segLen;
      const perpZ = dx / segLen;
      const sway = (rng() - 0.5) * 0.9;

      for (let k = 1; k <= count; k++) {
        const frac = k / (count + 1);
        const pt = catmullPoint(p0, p1, p2, p3, frac);
        const arch = Math.sin(frac * Math.PI);
        const newId = tiles.length;
        tiles.push({
          id: newId,
          type: 'COIN', // scattered organically below!
          zone: segZone,
          x: Number((pt.x + perpX * sway * arch).toFixed(3)),
          y: pt.y,
          z: Number((pt.z + perpZ * sway * arch).toFixed(3)),
          next: [],
          portalTarget: null
        });
        insertedIds.push(newId);
      }

      const nextIdx = tiles[u].next.indexOf(v);
      if (nextIdx !== -1) tiles[u].next[nextIdx] = insertedIds[0];
      for (let i = 0; i < insertedIds.length; i++) {
        tiles[insertedIds[i]].next = [i < insertedIds.length - 1 ? insertedIds[i + 1] : v];
      }

      if (branchMeta[u]) {
        branchMeta[u].forEach((opt) => {
          if (opt.targetId === v) opt.targetId = insertedIds[0];
        });
      }

      edgeMids.set(key, insertedIds);
      return insertedIds;
    };

    tracks = baseBoard.tracks.map((tr) => {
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

    const origCount = baseBoard.tiles.length;
    for (let u = 0; u < origCount; u++) {
      [...baseBoard.tiles[u].next].forEach((v) => {
        if (!edgeMids.has(`${u}->${v}`)) subdivideEdge(u, v, tiles[u], tiles[v]);
      });
    }
  }

  // Run full anti-repetition organic tile scatter across the entire final board!
  scatterOrganicTiles(tiles, baseBoard.tileWeights || {}, effectiveSeed, cfg.shopCount || 3);

  const built = {
    ...baseBoard,
    boardSize: cfg.id,
    boardSeed: effectiveSeed,
    worldScale: s,
    tiles,
    tracks,
    branchMeta
  };

  // Cap cache size so fresh match seeds never grow memory unbounded
  if (_scaledBoardCache.size > 48) _scaledBoardCache.clear();
  _scaledBoardCache.set(cacheKey, built);
  return built;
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

export function getBoard(boardId = 'TROPICAL_LAGOON', boardSize = 'standard', seed = null) {
  const base = BOARDS[boardId] || BOARDS.TROPICAL_LAGOON;
  return buildScaledBoard(base, boardSize, seed);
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
