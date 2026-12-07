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
  },
  BANK: {
    id: 'BANK',
    label: 'Vault Bank',
    short: '🏦',
    color: 0xf59e0b,
    hex: '#f59e0b',
    desc: 'Pass to deposit 3⚡ into the Vault — LAND directly on it to win the ENTIRE jackpot!'
  },
  LUCKY: {
    id: 'LUCKY',
    label: 'Lucky Space',
    short: '🍀',
    color: 0x22c55e,
    hex: '#22c55e',
    desc: 'Lucky Spin! Win +8⚡ Flux, a free Tactical Item, an Aegis Shield, or a 10⚡ Star Coupon!'
  },
  SHRINE: {
    id: 'SHRINE',
    label: 'Phantom Shrine',
    short: '👻',
    color: 0xa855f7,
    hex: '#a855f7',
    desc: 'Pass to summon the Phantom! Steal 5–8⚡ Flux FREE, or pay 35⚡ (Round 3+) to heist a Chaos Star!'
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
    hat: 'CROWN',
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
    hat: 'SHADES',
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
    hat: 'COWBOY',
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
    hat: 'TOPHAT',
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
  },
  {
    id: 'titan',
    label: '🛡️ Titan-Golem',
    passiveName: 'Fortified Hull',
    passiveDesc: 'Heavy armor halves Flux lost to Traps (-1⚡) & EMP Mines (-3⚡).',
    ultName: 'SEISMIC VAULT',
    ultIcon: '🌋',
    ultDesc: 'Gain +6⚡, drop a free EMP Mine, and shake +3⚡ from every rival into the Vault Bank!'
  },
  {
    id: 'astro',
    label: '🦊 Astro-Dash',
    passiveName: 'Star Hunter',
    passiveDesc: 'Earns +2⚡ bonus whenever crossing a Crossroads Hub or hitting a Dash Pad.',
    ultName: 'HYPER-TURBO',
    ultIcon: '🚀',
    ultDesc: 'Instant +4⚡ Flux & arms Triple Rocket (3d6 · 3–18 spaces) right now!'
  },
  {
    id: 'jester',
    label: '🃏 Chaos-Jester',
    passiveName: 'Wildcard Luck',
    passiveDesc: 'Earns +3⚡ & +10% Ult whenever landing on Chaos Event or Lucky spaces.',
    ultName: 'WILD JACKPOT',
    ultIcon: '🃏',
    ultDesc: 'Gain +5⚡, draw a free Tactical Item (+6⚡ if full) & swipe 2⚡ from the #1 leader!'
  },
  {
    id: 'samurai',
    label: '⚔️ Ronin-Blade',
    premium: true,
    passiveName: 'Bushido Duelist',
    passiveDesc: 'Earns +5⚡ Honor Bonus whenever winning a Cyber Duel.',
    ultName: 'CRIMSON SLASH',
    ultIcon: '⚔️',
    ultDesc: 'Instant +6⚡ Flux, raises an Aegis Shield & blade-dashes +4 spaces forward!'
  },
  {
    id: 'mage',
    label: '🧙 Chrono-Mage',
    premium: true,
    passiveName: 'Arcane Conduit',
    passiveDesc: 'Using any Tactical Item refunds +3⚡ Mana Flux & +15% Ultimate charge.',
    ultName: 'TIME WARP',
    ultIcon: '🔮',
    ultDesc: 'Gain +7⚡ Flux, arms Dual Dice (2d6) & drops a free +5⚡ Flux Cache on the board!'
  },
  {
    id: 'rex',
    label: '🦖 Mecha-Rex',
    premium: true,
    passiveName: 'Apex Predator',
    passiveDesc: 'Landing on a rival tile stomps 4⚡ Flux straight out of them before dueling!',
    ultName: 'KAIJU ROAR',
    ultIcon: '🦖',
    ultDesc: 'Shakes 4⚡ Flux from EVERY rival into your pocket & plants a free EMP Mine!'
  },
  {
    id: 'overlord',
    label: '👑 Solar-Overlord',
    premium: true,
    passiveName: 'Midas Touch',
    passiveDesc: 'Starts every match with +5⚡ bonus Flux & collects +2⚡ interest every turn!',
    ultName: 'SUPERNOVA CROWN',
    ultIcon: '☀️',
    ultDesc: 'Instant +10⚡ Flux, activates 10⚡ VIP Star Discount & rockets +3 spaces!'
  }
];

export const HAT_OPTIONS = [
  { id: 'NONE', label: '— No Hat' },
  { id: 'CROWN', label: '👑 Crown' },
  { id: 'COWBOY', label: '🤠 Cowboy' },
  { id: 'PARTY', label: '🥳 Party' },
  { id: 'PIRATE', label: '🏴‍☠️ Pirate' },
  { id: 'SHADES', label: '😎 Shades' },
  { id: 'VIKING', label: '⚔️ Viking' },
  { id: 'TOPHAT', label: '🎩 Top Hat' },
  { id: 'WIZARD', label: '🧙 Wizard' },
  { id: 'HALO', label: '😇 Halo' },
  { id: 'SAMURAI', label: '⛩️ Samurai' },
  { id: 'HEADPHONES', label: '🎧 Cyber DJ' }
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
  DUAL_DICE: { id: 'DUAL_DICE', name: 'Dual Dice', icon: '🎲', cost: 6, tier: 'common', tierLabel: 'UTILITY', color: '#00e5ff', desc: 'Roll 2 dice (2–12 spaces) this turn!' },
  NEON_SHIELD: { id: 'NEON_SHIELD', name: 'Aegis Shield', icon: '🛡️', cost: 7, tier: 'common', tierLabel: 'DEFENSE', color: '#38bdf8', desc: 'Activate a Shield blocking the next Trap, Mine, Weapon, or Star Heist!' },
  EMP_MINE: { id: 'EMP_MINE', name: 'EMP Mine', icon: '💣', cost: 7, tier: 'common', tierLabel: 'TRAP', color: '#ff2a54', desc: 'Plant a 3D landmine on your tile (-6⚡ to rivals who pass)!' },
  PRECISION_DIE: { id: 'PRECISION_DIE', name: 'Precision Rig', icon: '🎯', cost: 9, tier: 'tactical', tierLabel: 'TACTICAL', color: '#ffe600', desc: 'Hack the die to roll an exact 1–6!' },
  STAR_WHISTLE: { id: 'STAR_WHISTLE', name: 'Star Whistle', icon: '📯', cost: 10, tier: 'tactical', tierLabel: 'TACTICAL', color: '#ff9f1c', desc: 'Relocate the Chaos Star to a brand-new tile — ruin a rival\'s Star run!' },
  VAULT_MAGNET: { id: 'VAULT_MAGNET', name: 'Vault Magnet', icon: '💰', cost: 8, tier: 'tactical', tierLabel: 'TACTICAL', color: '#facc15', desc: 'Drain +3⚡ Flux from EVERY rival straight to your bank!' },
  FLUX_SIPHON: { id: 'FLUX_SIPHON', name: 'Flux Siphon', icon: '⚡', cost: 9, tier: 'weapon', tierLabel: 'WEAPON', color: '#00ff9d', desc: 'Pick a rival to zap & steal up to 6⚡ Flux!' },
  PLUNDER_GLOVE: { id: 'PLUNDER_GLOVE', name: 'Plunder Glove', icon: '🧤', cost: 10, tier: 'weapon', tierLabel: 'WEAPON', color: '#ec4899', desc: 'Pick a rival to snatch their best tactical item (or +6⚡ if bag is empty)!' },
  CRYO_SHACKLE: { id: 'CRYO_SHACKLE', name: 'Cryo Shackle', icon: '❄️', cost: 9, tier: 'weapon', tierLabel: 'WEAPON', color: '#7dd3fc', desc: 'Pick a rival to freeze in ice — halves their next roll (max 3)!' },
  PLASMA_CANNON: { id: 'PLASMA_CANNON', name: 'Plasma Cannon', icon: '🔫', cost: 11, tier: 'weapon', tierLabel: 'WEAPON', color: '#ff5e00', desc: 'Pick a rival to blast with a 3D missile (-8⚡ Flux & -2 spaces)!' },
  WARP_SWAP: { id: 'WARP_SWAP', name: 'Warp Swap', icon: '🌀', cost: 11, tier: 'tactical', tierLabel: 'TACTICAL', color: '#bd00ff', desc: 'Pick any rival to swap board positions with!' },
  TRIPLE_TURBO: { id: 'TRIPLE_TURBO', name: 'Triple Rocket', icon: '🚀', cost: 13, tier: 'rare', tierLabel: 'RARE', color: '#00ffea', desc: 'Roll THREE dice (3–18 spaces!) for a mega Star-sprint!' },
  STAR_WARP: { id: 'STAR_WARP', name: 'Star Warp Pipe', icon: '🌟', cost: 16, tier: 'rare', tierLabel: 'RARE', color: '#ffe600', desc: 'Warp instantly to 2–4 spaces behind the Chaos Star!' },
  PHANTOM_CLAW: { id: 'PHANTOM_CLAW', name: 'Star Siphon', icon: '🪝', cost: 32, tier: 'legendary', tierLabel: 'LEGENDARY', color: '#ff00c8', desc: 'RARE HEIST: Pick a rival & steal 1 ★ Chaos Star (blocked by Shield)!' }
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
  { id: 'chaosFrenzy', icon: '🌀', name: 'Chaos Frenzy', desc: '2× Ultimate Charge speed & Traps also trigger Chaos Cards!' },
  { id: 'phantomFever', icon: '👻', name: 'Phantom Fever', desc: 'Phantom Shrine Star Heists unlock Round 1 for only 20⚡!' },
  { id: 'jackpotRush', icon: '🏦', name: 'Jackpot Rush', desc: 'Vault Bank starts at 18⚡ & grows +6⚡ per pass!' }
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

  // 1b. Place 1 Iconic Mario Party 3D Vault Bank tile well-spaced from Hub & Shops!
  const bankPool = mutable.filter((t) => !t.type).sort(() => rng() - 0.5);
  let bankPlaced = false;
  for (const cand of bankPool) {
    const adjSpecial = Array.from(adj[cand.id]).some((nid) => ['SHOP', 'NEXUS', 'PORTAL'].includes(tiles[nid]?.type));
    if (!adjSpecial) {
      cand.type = 'BANK';
      bankPlaced = true;
      break;
    }
  }
  if (!bankPlaced && bankPool[0]) bankPool[0].type = 'BANK';

  // 1c. Place 1–3 Lucky Spaces (1 Compact, 2 Standard, 3 Grand) well-spaced across zones!
  const luckyTarget = Math.max(1, Math.min(3, shopCount));
  const luckyPool = mutable.filter((t) => !t.type).sort(() => rng() - 0.5);
  const placedLucky = [];
  for (const cand of luckyPool) {
    if (placedLucky.length >= luckyTarget) break;
    const tooClose = placedLucky.some((l) => Math.hypot(l.x - cand.x, l.z - cand.z) < 9.5);
    const adjSpecial = Array.from(adj[cand.id]).some((nid) => ['LUCKY', 'BANK', 'SHOP', 'NEXUS'].includes(tiles[nid]?.type));
    if (!tooClose && !adjSpecial) {
      cand.type = 'LUCKY';
      placedLucky.push(cand);
    }
  }
  if (placedLucky.length === 0 && luckyPool[0]) luckyPool[0].type = 'LUCKY';

  // 1d. Place 1 Iconic 3D Phantom Heist Shrine (Mario Party "Boo House" space) well-spaced from Bank & Shops!
  const shrinePool = mutable.filter((t) => !t.type).sort(() => rng() - 0.5);
  let shrinePlaced = false;
  for (const cand of shrinePool) {
    const adjSpecial = Array.from(adj[cand.id]).some((nid) => ['BANK', 'SHOP', 'LUCKY', 'NEXUS', 'PORTAL'].includes(tiles[nid]?.type));
    if (!adjSpecial) {
      cand.type = 'SHRINE';
      shrinePlaced = true;
      break;
    }
  }
  if (!shrinePlaced && shrinePool[0]) shrinePool[0].type = 'SHRINE';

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

// ==================== 1. SUNBURST ATOLL — 3 SEPARATE ISLANDS & TIMBER BRIDGES ====================
function buildTropicalLagoon() {
  const net = buildOrganicNetwork({
    seedKey: 'TROPICAL_LAGOON_V3',
    tileWeights: { COIN: 36, BONUS: 18, BOOST: 18, CHAOS: 15, TRAP: 13 },
    anchors: [
      { name: 'southCay', pos: [-3.5, 0.2, 16.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'palmIsle', pos: [-16.5, 0.7, -9.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'shipwreck', pos: [17.5, 0.6, -5.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'westBridge',
        from: 'southCay',
        to: 'palmIsle',
        zone: 'palm',
        color: 0x22c55e,
        count: 6,
        via: [[-13.5, 1.4, 9.5], [-21.0, 0.9, -0.5]],
        branchLabel: '🌴 Palm Rope Bridge',
        branchDesc: 'High timber bridge spanning open turquoise sea to NW Palm Island!'
      },
      {
        name: 'eastBridge',
        from: 'southCay',
        to: 'shipwreck',
        zone: 'boardwalk',
        color: 0xfde047,
        count: 6,
        via: [[9.0, 1.1, 14.5], [19.5, 1.0, 5.5]],
        branchLabel: '🏖️ Sunlit Pier Bridge',
        branchDesc: 'Long wooden boardwalk skimming over the eastern reef!'
      },
      {
        name: 'northChannel',
        from: 'palmIsle',
        to: 'shipwreck',
        zone: 'coral',
        color: 0xfb923c,
        count: 7,
        via: [[-7.5, 1.3, -18.5], [5.5, 1.6, -17.5]],
        branchLabel: '🪸 Coral Causeway',
        branchDesc: 'Northern ocean arch linking Palm Island to Shipwreck Cay!'
      },
      {
        name: 'palmLoop',
        from: 'palmIsle',
        to: 'southCay',
        zone: 'palm',
        color: 0x38bdf8,
        count: 4,
        via: [[-10.5, 0.5, -1.0], [-7.0, 0.3, 7.5]],
        branchLabel: '🌊 Sandbar Shortcut',
        branchDesc: 'Shallow turquoise sandbar cutting straight across the lagoon!'
      },
      {
        name: 'reefReturn',
        from: 'shipwreck',
        to: 'southCay',
        zone: 'boardwalk',
        color: 0xf59e0b,
        count: 4,
        via: [[9.5, 0.9, 1.5], [3.5, 0.5, 8.8]],
        branchLabel: '⛵ Tiki Ferry Lane',
        branchDesc: 'Direct inner island hop back to South Tiki Cay!'
      }
    ],
    portals: [[{ seg: 'westBridge', idx: 2 }, { seg: 'northChannel', idx: 4 }, false]]
  });

  return {
    id: 'TROPICAL_LAGOON',
    biome: 'tropical',
    layoutStyle: 'archipelago',
    name: '🌴 Sunburst Atoll',
    shortName: '🌴 Sunburst Atoll',
    accent: '#22c55e',
    tagline: 'Wooden Boardwalks · Live High/Low Tide',
    gimmick: '🌊 Live Tide Cycle: Odd rounds = Low Tide (-3⚡ Stars!). Even rounds = High Tide rises in 3D, drifts all pilots +2 spaces & washes 3 Seashell Caches ashore!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { tideCycles: true },
    landmasses: [
      { kind: 'island', x: -3.5, y: 0.2, z: 16.5, r: 7.4, h: 4.3 },
      { kind: 'island', x: -16.5, y: 0.7, z: -9.5, r: 8.2, h: 4.8 },
      { kind: 'island', x: 17.5, y: 0.6, z: -5.5, r: 7.8, h: 4.7 }
    ],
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
      palm: { name: 'Palm Island', color: '#22c55e' },
      boardwalk: { name: 'Sunlit Pier', color: '#fde047' },
      coral: { name: 'Coral Causeway', color: '#fb923c' }
    },
    ...net
  };
}

// ==================== 2. GLACIER PEAK — TOWERING 3D SPIRAL MOUNTAIN SWITCHBACK ====================
function buildFrostSummit() {
  const net = buildOrganicNetwork({
    seedKey: 'FROST_SUMMIT_V3',
    tileWeights: { COIN: 34, BONUS: 18, BOOST: 18, CHAOS: 16, TRAP: 14 },
    anchors: [
      { name: 'lodge', pos: [-16.0, 0.0, 14.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'midCamp', pos: [15.5, 4.2, 6.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'summit', pos: [-1.5, 9.6, -13.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'valleyClimb',
        from: 'lodge',
        to: 'midCamp',
        zone: 'lake',
        color: 0x38bdf8,
        count: 7,
        via: [[-5.0, 1.0, 18.0], [9.5, 2.5, 16.0]],
        branchLabel: '⛄ Frozen Valley Trail',
        branchDesc: 'Wide snowy valley curving upward toward Mid-Mountain Camp!'
      },
      {
        name: 'westZigzag',
        from: 'lodge',
        to: 'summit',
        zone: 'alpine',
        color: 0x7dd3fc,
        count: 8,
        via: [[-21.5, 2.2, 2.5], [-14.0, 5.2, -6.5], [-16.5, 7.6, -15.5]],
        branchLabel: '🎿 Steep West Switchback',
        branchDesc: 'Dramatic cliffside zigzag climbing straight to the 9.6m Summit!'
      },
      {
        name: 'eastSpiral',
        from: 'midCamp',
        to: 'summit',
        zone: 'glacier',
        color: 0xbae6fd,
        count: 6,
        via: [[20.5, 6.2, -5.0], [11.5, 8.2, -14.5]],
        branchLabel: '❄️ Avalanche Ridge',
        branchDesc: 'High alpine crescent wrapping around the frozen glacier peak!'
      },
      {
        name: 'iceChuteWest',
        from: 'summit',
        to: 'lodge',
        zone: 'core', // Triggers Ice Slide (+2 glide)!
        color: 0xe0f2fe,
        count: 5,
        via: [[-5.5, 6.4, -3.5], [-10.0, 3.0, 5.5]],
        branchLabel: '🧊 Black Diamond Slide',
        branchDesc: 'Plunging 10m downhill ice chute back to Lodge (+2 Ice Slide)!'
      },
      {
        name: 'gondolaDrop',
        from: 'summit',
        to: 'midCamp',
        zone: 'core', // Also Ice Slide!
        color: 0xffffff,
        count: 4,
        via: [[5.5, 7.4, -5.5], [10.5, 5.6, 0.5]],
        branchLabel: '🛷 Glacier Gondola Slide',
        branchDesc: 'Fast downhill ridge straight to Mid-Camp (+2 Ice Slide)!'
      }
    ],
    portals: [[{ seg: 'westZigzag', idx: 3 }, { seg: 'eastSpiral', idx: 3 }, false]]
  });

  return {
    id: 'FROST_SUMMIT',
    biome: 'frost',
    layoutStyle: 'mountain',
    name: '❄️ Glacier Peak',
    shortName: '❄️ Glacier Peak',
    accent: '#7dd3fc',
    tagline: 'Crystal Ice Chutes · Blizzard Avalanches',
    gimmick: '❄️ Blizzard Cycle: Ice Chutes slide +2 & low rolls (1–2) get +2 Snowball Boost. Even rounds unleash a 3D Blizzard (+1 glide on all rolls & 3 Frozen Caches)!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { iceSlide: true, snowballFloor: true, blizzardCycle: true },
    landmasses: [
      { kind: 'mountain', x: -1.5, y: 9.6, z: -13.5, r: 10.5, h: 13.8 },
      { kind: 'mountain', x: 15.5, y: 4.2, z: 6.5, r: 8.4, h: 8.4 },
      { kind: 'mountain', x: -16.0, y: 0.0, z: 14.0, r: 8.2, h: 4.2 }
    ],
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
      alpine: { name: 'West Switchback', color: '#38bdf8' },
      core: { name: 'Crystal Ice Chute', color: '#e0f2fe' },
      glacier: { name: 'Avalanche Ridge', color: '#7dd3fc' },
      lake: { name: 'Frozen Valley', color: '#ffffff' }
    },
    ...net
  };
}

// ==================== 3. MAGMA CITADEL — WIDE TWIN-VOLCANO GORGE & 3 LAVA BRIDGES ====================
function buildVolcanoKeep() {
  const net = buildOrganicNetwork({
    seedKey: 'VOLCANO_KEEP_V3',
    tileWeights: { COIN: 28, BONUS: 24, TRAP: 20, CHAOS: 16, BOOST: 12 },
    anchors: [
      { name: 'westKeep', pos: [-16.5, 1.2, 1.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'eastForge', pos: [16.5, 1.8, -1.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'calderaArch', pos: [0.0, 5.2, -11.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'westBastionLoop',
        from: 'westKeep',
        to: 'westKeep',
        zone: 'forge',
        color: 0xff3b1f,
        count: 6,
        via: [[-24.5, 1.8, 8.5], [-26.5, 2.2, -1.0], [-23.5, 2.0, -9.5]],
        branchLabel: '🌋 West Obsidian Keep',
        branchDesc: 'Jagged western volcano mesa packed with high-payout Vaults!'
      },
      {
        name: 'northRimClimb',
        from: 'westKeep',
        to: 'calderaArch',
        zone: 'ember',
        color: 0xffa500,
        count: 5,
        via: [[-13.5, 3.2, -9.0], [-7.0, 4.6, -12.5]],
        branchLabel: '🔥 Caldera North Rim',
        branchDesc: 'Steep basalt staircase climbing to the 5.2m Volcano Arch!'
      },
      {
        name: 'southBridge',
        from: 'westKeep',
        to: 'eastForge',
        zone: 'sulfur',
        color: 0xfacc15,
        count: 7,
        via: [[-9.0, 0.8, 10.5], [1.0, 0.5, 11.5], [10.0, 1.0, 9.5]],
        branchLabel: '🌉 South Magma Span',
        branchDesc: 'Long low-hanging iron walkway across the southern lava river!'
      },
      {
        name: 'eastDescent',
        from: 'calderaArch',
        to: 'eastForge',
        zone: 'ember',
        color: 0xf97316,
        count: 5,
        via: [[8.0, 4.4, -12.0], [14.0, 3.0, -8.5]],
        branchLabel: '☄️ Ember Chute',
        branchDesc: 'Sweeping fiery descent into the East Magma Foundry!'
      },
      {
        name: 'centerGorgeBridge',
        from: 'eastForge',
        to: 'westKeep',
        zone: 'forge',
        color: 0xff5500,
        count: 6,
        via: [[7.5, 2.8, 0.5], [-7.5, 2.6, -0.5]],
        branchLabel: '⚔️ Center Gorge Bridge',
        branchDesc: 'Daring straight narrow bridge spanning the roaring lava chasm!'
      },
      {
        name: 'eastForgeLoop',
        from: 'eastForge',
        to: 'eastForge',
        zone: 'sulfur',
        color: 0xfbbf24,
        count: 6,
        via: [[24.5, 2.0, -8.5], [26.5, 2.4, 1.0], [23.5, 1.9, 9.0]],
        branchLabel: '⚡ East Magma Foundry',
        branchDesc: 'Outer molten loop overflowing with Gold Vaults & Shops!'
      }
    ],
    portals: [[{ seg: 'westBastionLoop', idx: 2 }, { seg: 'eastForgeLoop', idx: 2 }, false]]
  });

  return {
    id: 'VOLCANO_KEEP',
    biome: 'volcano',
    layoutStyle: 'gorge',
    name: '🌋 Magma Citadel',
    shortName: '🌋 Magma Citadel',
    accent: '#ff5500',
    tagline: 'Basalt Lava Slabs · Volcano Eruption Meter',
    gimmick: '🌋 Volcano Pressure (0/3 → ERUPTION!): 12⚡ Stars & Traps splash +2⚡ embers to rivals, charging the Volcano! At 3/3 it erupts in 3D — dropping Magma Mines & Obsidian Caches!',
    starCost: 12,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { emberSplashOnTrap: true, volcanoPressure: true },
    landmasses: [
      { kind: 'mesa', x: -20.5, y: 1.5, z: 0.0, r: 9.8, h: 5.7 },
      { kind: 'mesa', x: 20.5, y: 1.8, z: 0.0, r: 9.8, h: 6.0 },
      { kind: 'mesa', x: 0.0, y: 5.2, z: -11.5, r: 6.2, h: 9.4 }
    ],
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
      forge: { name: 'Obsidian Keep', color: '#ff3b1f' },
      ember: { name: 'Caldera Arch', color: '#ffa500' },
      sulfur: { name: 'Magma Foundry', color: '#facc15' }
    },
    ...net
  };
}

// ==================== 4. CLOUDTOP SANCTUARY — L-SHAPED FLOATING SKY-PLATFORM STAIRCASE ====================
function buildSkyTemple() {
  const net = buildOrganicNetwork({
    seedKey: 'SKY_TEMPLE_V3',
    tileWeights: { COIN: 33, BONUS: 22, BOOST: 17, CHAOS: 16, TRAP: 12 },
    anchors: [
      { name: 'cloudGate', pos: [-19.0, 0.0, 14.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'sunPlaza', pos: [-2.0, 3.6, 13.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'nimbusDeck', pos: [16.0, 6.8, -1.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'summit', pos: [1.5, 10.6, -15.0], zone: 'summit', type: 'PORTAL' }
    ],
    segments: [
      {
        name: 'gateSteps',
        from: 'cloudGate',
        to: 'sunPlaza',
        zone: 'sun',
        color: 0xfacc15,
        count: 5,
        via: [[-11.0, 1.8, 17.5]],
        branchLabel: '☀️ Sun Stairway',
        branchDesc: 'Floating golden steps climbing up to Sun Terrace!'
      },
      {
        name: 'westCloudArc',
        from: 'cloudGate',
        to: 'nimbusDeck',
        zone: 'ivory',
        color: 0xe2e8f0,
        count: 8,
        via: [[-21.5, 2.4, 2.0], [-10.5, 4.6, -4.5], [3.5, 5.8, -2.5]],
        branchLabel: '🏛️ Ivory Skyway',
        branchDesc: 'Sweeping mid-altitude marble bridge straight to Nimbus Deck!'
      },
      {
        name: 'eastRainbow',
        from: 'sunPlaza',
        to: 'nimbusDeck',
        zone: 'sun',
        color: 0xfde047,
        count: 6,
        via: [[10.0, 5.0, 13.5], [18.5, 6.0, 7.0]],
        branchLabel: '🌈 Rainbow Causeway',
        branchDesc: 'Wide eastern sky-bridge earning +3⚡ Altitude Bonus!'
      },
      {
        name: 'southReturn',
        from: 'sunPlaza',
        to: 'cloudGate',
        zone: 'ivory',
        color: 0xffffff,
        count: 4,
        via: [[-9.5, 2.0, 7.5]],
        branchLabel: '🌬️ Zephyr Glide',
        branchDesc: 'Gentle breeze slide looping back to Cloud Gate!'
      },
      {
        name: 'apexStair',
        from: 'nimbusDeck',
        to: 'summit',
        zone: 'sun',
        color: 0xfbbf24,
        count: 5,
        via: [[15.0, 8.6, -12.5], [9.0, 9.8, -16.5]],
        branchLabel: '👑 Celestial Ascent',
        branchDesc: 'Climb to the 10.6m Sky Summit for a FREE Shield & Sky-Dive!'
      },
      {
        name: 'nimbusBack',
        from: 'nimbusDeck',
        to: 'sunPlaza',
        zone: 'ivory',
        color: 0xbae6fd,
        count: 4,
        via: [[6.5, 5.2, 5.0]],
        branchLabel: '☁️ Nimbus Shortcut',
        branchDesc: 'Drop cleanly onto Sun Plaza to loop for Stars!'
      }
    ],
    // One-way Sky-Dive Portal from Celestial Summit straight back to Cloud Gate!
    portals: [['summit', 'cloudGate', true]]
  });

  const summitId = net.tiles.findIndex((t) => t.zone === 'summit');
  if (summitId !== -1) net.tiles[summitId].next = [0];

  return {
    id: 'SKY_TEMPLE',
    biome: 'sky',
    layoutStyle: 'sky_steps',
    name: '☁️ Cloudtop Sanctuary',
    shortName: '☁️ Cloud Temple',
    accent: '#facc15',
    tagline: 'Gold Marble Viaducts · Golden Tailwinds',
    gimmick: '🌬️ Golden Tailwind Cycle: Upper cloud platforms pay +3⚡ & Summit grants a FREE Shield. Even rounds trigger Golden Tailwind (+2 FREE steps on EVERY dice roll)!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { altitudeBonus: 3, summitShield: true, tailwindCycle: true },
    landmasses: [
      { kind: 'cloud', x: -19.0, y: 0.0, z: 14.0, r: 6.8, h: 2.2 },
      { kind: 'cloud', x: -2.0, y: 3.6, z: 13.5, r: 7.2, h: 2.4 },
      { kind: 'cloud', x: 16.0, y: 6.8, z: -1.5, r: 7.4, h: 2.6 },
      { kind: 'cloud', x: 1.5, y: 10.6, z: -15.0, r: 6.5, h: 2.6 }
    ],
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
      ivory: { name: 'Ivory Skyway', color: '#e2e8f0' },
      summit: { name: 'Celestial Apex', color: '#fbbf24' }
    },
    ...net
  };
}

// ==================== 5. PHANTOM CARNIVAL — 4-WING HAUNTED MANOR CROSS ====================
function buildHauntedManor() {
  const net = buildOrganicNetwork({
    seedKey: 'HAUNTED_MANOR_V3',
    tileWeights: { COIN: 28, BONUS: 18, CHAOS: 24, TRAP: 17, BOOST: 13 },
    anchors: [
      { name: 'foyer', pos: [0.0, 0.4, 0.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'northCrypt', pos: [0.0, 2.0, -18.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'eastMidway', pos: [19.0, 0.8, 0.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'westManor', pos: [-19.0, 1.4, 0.0], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'southWing',
        from: 'foyer',
        to: 'eastMidway',
        zone: 'midway',
        color: 0xf97316,
        count: 6,
        via: [[-2.0, 0.2, 13.5], [7.5, 0.4, 17.5], [16.5, 0.6, 11.5]],
        branchLabel: '🎃 Pumpkin Courtyard',
        branchDesc: 'Southern crooked pumpkin patch looping east to Ferris Midway!'
      },
      {
        name: 'westHall',
        from: 'foyer',
        to: 'westManor',
        zone: 'manor',
        color: 0xc084fc,
        count: 4,
        via: [[-9.5, 1.0, 3.0]],
        branchLabel: '👻 West Ballroom Hall',
        branchDesc: 'Spooky central hallway into the Haunted West Wing!'
      },
      {
        name: 'nwGraveyard',
        from: 'westManor',
        to: 'northCrypt',
        zone: 'crypt',
        color: 0x4ade80,
        count: 6,
        via: [[-20.5, 1.7, -11.5], [-11.5, 1.9, -18.0]],
        branchLabel: '🪦 Graveyard Alley',
        branchDesc: 'Crooked cemetery wing packed with Chaos Rifts & Vaults!'
      },
      {
        name: 'westLoopBack',
        from: 'westManor',
        to: 'foyer',
        zone: 'manor',
        color: 0xa855f7,
        count: 4,
        via: [[-12.0, 1.2, -6.5], [-6.0, 0.8, -4.5]],
        branchLabel: '🕯️ Candle Corridor',
        branchDesc: 'Eerie portrait gallery returning to Grand Foyer!'
      },
      {
        name: 'neAttic',
        from: 'eastMidway',
        to: 'northCrypt',
        zone: 'midway',
        color: 0xfacc15,
        count: 6,
        via: [[20.5, 1.3, -11.5], [11.5, 1.8, -18.0]],
        branchLabel: '🎡 Ferris Spire Lane',
        branchDesc: 'Eastern carnival wing climbing toward North Crypt!'
      },
      {
        name: 'eastReturn',
        from: 'eastMidway',
        to: 'foyer',
        zone: 'midway',
        color: 0xfb923c,
        count: 4,
        via: [[9.5, 0.6, -2.5]],
        branchLabel: '🦇 Midway Shortcut',
        branchDesc: 'Cut straight back through the haunted grand ballroom!'
      },
      {
        name: 'cryptDrop',
        from: 'northCrypt',
        to: 'foyer',
        zone: 'crypt',
        color: 0x22c55e,
        count: 4,
        via: [[1.5, 1.3, -9.5]],
        branchLabel: '🗝️ Crypt Staircase',
        branchDesc: 'Ghostly central spine dropping straight back to Foyer!'
      }
    ],
    portals: [[{ seg: 'nwGraveyard', idx: 2 }, { seg: 'southWing', idx: 3 }, false]]
  });

  return {
    id: 'HAUNTED_MANOR',
    biome: 'haunted',
    layoutStyle: 'manor_cross',
    name: '🎃 Phantom Carnival',
    shortName: '🎃 Phantom Manor',
    accent: '#f97316',
    tagline: 'Gothic Cobblestone · Day/Night Horror Cycle',
    gimmick: '🌙 Horror Day/Night Cycle: Dusk = Ghost Tax (2⚡) & +3⚡ Chaos. Even rounds shift 3D sky to Blood-Moon Midnight (-3⚡ Shop sale, +5⚡ Chaos & 3⚡ Ghost Tax)!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { ghostTaxOnHub: true, doubleChaosBonus: true, dayNightCycle: true },
    landmasses: [
      { kind: 'manor', x: 0.0, y: 0.4, z: 0.0, r: 7.5, h: 4.5 },
      { kind: 'manor', x: 0.0, y: 2.0, z: -18.5, r: 6.5, h: 6.1 },
      { kind: 'manor', x: 19.0, y: 0.8, z: 0.0, r: 6.5, h: 4.9 },
      { kind: 'manor', x: -19.0, y: 1.4, z: 0.0, r: 6.5, h: 5.5 }
    ],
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
      manor: { name: 'Ghost Ballroom', color: '#c084fc' },
      crypt: { name: 'North Crypt', color: '#4ade80' }
    },
    ...net
  };
}

// ==================== 6. SUGAR RUSH KINGDOM — OVER/UNDER FIGURE-8 CANDY COASTER ====================
function buildCandyCircuit() {
  const net = buildOrganicNetwork({
    seedKey: 'CANDY_CIRCUIT_V3',
    tileWeights: { COIN: 32, BONUS: 24, BOOST: 18, CHAOS: 15, TRAP: 11 },
    anchors: [
      { name: 'bakery', pos: [-16.5, 0.4, 10.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'frostOverpass', pos: [1.5, 4.8, 0.5], zone: 'nexus', type: 'NEXUS' },
      { name: 'caramelBay', pos: [17.0, 0.6, -10.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'berryClimb',
        from: 'bakery',
        to: 'frostOverpass',
        zone: 'berry',
        color: 0xff4da6,
        count: 6,
        via: [[-20.5, 1.4, -3.5], [-11.5, 3.4, -12.0]],
        branchLabel: '🍓 Berry Coaster Loop',
        branchDesc: 'Sweeping pink frosting bend climbing onto the 4.8m Donut Overpass!'
      },
      {
        name: 'gumdropRamp',
        from: 'bakery',
        to: 'frostOverpass',
        zone: 'mint',
        color: 0x2dd4bf,
        count: 4,
        via: [[-8.0, 2.8, 5.5]],
        branchLabel: '🌿 Gumdrop Ramp',
        branchDesc: 'Direct mint incline straight up to Donut Overpass!'
      },
      {
        name: 'caramelSpiral',
        from: 'frostOverpass',
        to: 'caramelBay',
        zone: 'caramel',
        color: 0xfbbf24,
        count: 6,
        via: [[4.5, 3.8, -13.5], [14.0, 2.2, -18.0]],
        branchLabel: '🍮 Caramel Loop',
        branchDesc: 'High golden caramel spiral loaded with Treasure Vaults!'
      },
      {
        name: 'sprinkleChute',
        from: 'frostOverpass',
        to: 'caramelBay',
        zone: 'berry',
        color: 0xf472b6,
        count: 4,
        via: [[9.5, 2.8, -5.0]],
        branchLabel: '🍩 Sprinkle Express',
        branchDesc: 'Steep frosting plunge right down into Caramel Bay!'
      },
      {
        name: 'underpassRiver',
        from: 'caramelBay',
        to: 'bakery',
        zone: 'mint',
        color: 0x5eead4,
        count: 9,
        via: [[20.5, 0.3, 4.0], [11.5, 0.1, 13.5], [-0.5, 0.0, 5.5], [-6.5, 0.2, 14.5]],
        branchLabel: '🍬 Underpass Sugar River',
        branchDesc: 'Twisting candy river gliding right UNDERNEATH the Donut Overpass!'
      }
    ],
    portals: [[{ seg: 'berryClimb', idx: 2 }, { seg: 'underpassRiver', idx: 3 }, false]]
  });

  return {
    id: 'CANDY_CIRCUIT',
    name: 'Sugar Rush Kingdom',
    shortName: '🍭 Sugar Rush',
    biome: 'candy',
    layoutStyle: 'figure_s',
    tagline: 'Candy Coaster Rails · Rotating Sugar Market',
    accent: '#ff66b2',
    starCost: 14,
    boostSteps: 3,
    shopDiscount: 1,
    quirks: { sugarCombo: true, candyShowerOnBoost: true, sugarMarket: true },
    gimmick: '🍭 Rotating Sugar Market: Cycles every round between Sugar Combo (+2⚡), 🍩 Donut Sale (10⚡ Stars!), & 🚀 Sugar Rush (+2 Roll & 2× Flux) — plus Dash Pads drop Candy Caches!',
    landmasses: [
      { kind: 'cake', x: -16.5, y: 0.4, z: 10.5, r: 7.8, h: 4.5 },
      { kind: 'cake', x: 17.0, y: 0.6, z: -10.5, r: 7.8, h: 4.7 },
      { kind: 'cake', x: 1.5, y: 4.8, z: 0.5, r: 5.0, h: 2.2 }
    ],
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
      padBase: 0xfff7fb,
      padTopBg: '#3b0764',
      westLight: 0xff66b2,
      eastLight: 0x5eead4,
      coreColor: 0xfacc15
    },
    zones: {
      berry: { name: 'Berry Coaster', color: '#ff4da6' },
      mint: { name: 'Sugar River', color: '#2dd4bf' },
      caramel: { name: 'Caramel Spiral', color: '#fbbf24' }
    },
    ...net
  };
}

// ==================== 7. CYBER METRO MATRIX — SHARP 90° MANHATTAN CITY BLOCKS & MONORAIL ====================
function buildCyberMetro() {
  const net = buildOrganicNetwork({
    seedKey: 'CYBER_METRO_V3',
    tileWeights: { COIN: 31, BONUS: 18, BOOST: 23, CHAOS: 15, TRAP: 13 },
    anchors: [
      { name: 'swPlaza', pos: [-16.0, 0.0, 14.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'nwTower', pos: [-16.0, 0.0, -14.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'neCore', pos: [16.0, 0.0, -14.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'seArcade', pos: [16.0, 0.0, 14.0], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'westAve',
        from: 'swPlaza',
        to: 'nwTower',
        zone: 'express',
        color: 0x00e5ff,
        count: 6,
        via: [[-16.0, 0.0, 4.0], [-16.0, 0.0, -5.0]],
        branchLabel: '🌃 West Neon Avenue',
        branchDesc: 'Laser-straight boulevard packed with +4 Boosts & -2⚡ Shops!'
      },
      {
        name: 'subwayLine',
        from: 'swPlaza',
        to: 'seArcade',
        zone: 'subway',
        color: 0x38bdf8,
        count: 6,
        via: [[-5.0, -1.6, 14.0], [5.0, -1.6, 14.0]],
        branchLabel: '🚇 Sunken Subway Trench',
        branchDesc: 'Subterranean express tunnel running beneath Downtown!'
      },
      {
        name: 'northGrid',
        from: 'nwTower',
        to: 'neCore',
        zone: 'express',
        color: 0x00ffea,
        count: 6,
        via: [[-5.0, 0.0, -14.0], [5.0, 0.0, -14.0]],
        branchLabel: '⚡ North Tech Row',
        branchDesc: 'Straight downtown cyber block with rooftop Vaults!'
      },
      {
        name: 'skyMonorail',
        from: 'nwTower',
        to: 'seArcade',
        zone: 'monorail',
        color: 0xffe600,
        count: 5,
        via: [[-5.0, 5.2, -5.5], [7.0, 5.2, -1.5]],
        branchLabel: '🚝 Elevated Sky Monorail',
        branchDesc: 'Soaring 5.2m express overpass cutting diagonally over Manhattan!'
      },
      {
        name: 'eastStrip',
        from: 'neCore',
        to: 'seArcade',
        zone: 'express',
        color: 0xff00c8,
        count: 6,
        via: [[16.0, 0.0, -5.0], [16.0, 0.0, 5.0]],
        branchLabel: '👾 Arcade Strip',
        branchDesc: 'Neon eastbound strip loaded with Boosts & Cyber Shops!'
      },
      {
        name: 'midtownCross',
        from: 'seArcade',
        to: 'swPlaza',
        zone: 'subway',
        color: 0xbd00ff,
        count: 5,
        via: [[6.0, 0.4, 8.5], [-6.0, 0.4, 8.5]],
        branchLabel: '🌉 Midtown Viaduct',
        branchDesc: 'Cross-town express lane straight back to SW Plaza!'
      }
    ],
    portals: [[{ seg: 'westAve', idx: 3 }, { seg: 'eastStrip', idx: 2 }, false]]
  });

  return {
    id: 'CYBER_METRO',
    biome: 'cyber',
    layoutStyle: 'city_grid',
    name: '🌃 Cyber Metro Matrix',
    shortName: '🌃 Cyber Metro',
    accent: '#00e5ff',
    tagline: 'Mag-Lev Steel Girders · Hyper-Rail Countdown',
    gimmick: '🚝 Hyper-Monorail Countdown: +4 Boosts & -2⚡ Black Market Shops! Every 3rd round the Hyper-Rail Express launches ALL pilots +4 spaces with a +6⚡ Commuter Bonus!',
    starCost: 15,
    boostSteps: 4,
    shopDiscount: 2,
    quirks: { monorailCountdown: true },
    landmasses: [
      { kind: 'rooftop', x: -16.0, y: 0.0, z: 14.0, r: 5.5, h: 4.2 },
      { kind: 'rooftop', x: -16.0, y: 0.0, z: -14.0, r: 5.5, h: 4.2 },
      { kind: 'rooftop', x: 16.0, y: 0.0, z: -14.0, r: 5.5, h: 4.2 },
      { kind: 'rooftop', x: 16.0, y: 0.0, z: 14.0, r: 5.5, h: 4.2 }
    ],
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
      express: { name: 'Neon Avenue', color: '#00e5ff' },
      monorail: { name: 'Sky Monorail', color: '#ffe600' },
      subway: { name: 'Subway Trench', color: '#bd00ff' }
    },
    ...net
  };
}

// ==================== 8. CLASSIC v1.0 MAYHEM — 3-WING TILTED RETRO STARBURST ====================
function buildClassicV1() {
  const net = buildOrganicNetwork({
    seedKey: 'CLASSIC_V1_V3',
    tileWeights: { COIN: 30, BONUS: 20, CHAOS: 20, BOOST: 16, TRAP: 14 },
    anchors: [
      { name: 'core', pos: [0.0, 0.8, 0.0], zone: 'nexus', type: 'NEXUS' },
      { name: 'northWing', pos: [0.0, 4.6, -18.5], zone: 'nexus', type: 'NEXUS' }
    ],
    segments: [
      {
        name: 'swBoomerang',
        from: 'core',
        to: 'core',
        zone: 'west',
        color: 0x00e5ff,
        count: 9,
        via: [[-12.0, 0.4, 8.0], [-22.5, 1.2, 16.5], [-17.5, 2.2, 19.0], [-7.0, 1.0, 12.5]],
        branchLabel: '💠 SW Retro Wing',
        branchDesc: 'Skewed boomerang wing loaded with Portal Loot!'
      },
      {
        name: 'seBoomerang',
        from: 'core',
        to: 'core',
        zone: 'east',
        color: 0xff2a54,
        count: 9,
        via: [[11.0, 1.4, 9.5], [22.5, 2.6, 15.5], [20.5, 3.2, 3.5], [11.5, 1.8, -2.5]],
        branchLabel: '🔥 SE Crimson Wing',
        branchDesc: 'Banked high-speed arcade wing curving back to Core!'
      },
      {
        name: 'northAscent',
        from: 'core',
        to: 'northWing',
        zone: 'west',
        color: 0xffe600,
        count: 5,
        via: [[-7.5, 2.8, -9.0], [-6.0, 4.0, -15.5]],
        branchLabel: '⚡ North Star Ascent',
        branchDesc: 'Climbing neon ramp to the 4.6m Retro Overpass!'
      },
      {
        name: 'northDrop',
        from: 'northWing',
        to: 'core',
        zone: 'east',
        color: 0x38bdf8,
        count: 5,
        via: [[7.5, 3.6, -14.5], [6.5, 2.0, -8.0]],
        branchLabel: '🚀 Overpass Dive',
        branchDesc: 'Fast banked dive straight back to Classic Core!'
      }
    ],
    portals: [[{ seg: 'swBoomerang', idx: 4 }, { seg: 'seBoomerang', idx: 4 }, false]]
  });

  return {
    id: 'CLASSIC_V1',
    biome: 'classic_v1',
    layoutStyle: 'starburst',
    name: '💠 Classic v1.0 Mayhem',
    shortName: '💠 Classic v1.0',
    accent: '#ff2a54',
    tagline: 'Synthwave Light-Highway · Multiverse Warp Storms',
    gimmick: '🌀 Retro Warp Storms: Rolling a 1 boosts +3 & Portals drop FREE items! Every 2 rounds a Warp Storm gifts the underdog a FREE item & rains 3 Hyper-Caches!',
    starCost: 15,
    boostSteps: 3,
    shopDiscount: 0,
    quirks: { retroRerollOne: true, portalItemDrop: true, warpStormCycle: true },
    landmasses: [
      { kind: 'prism', x: 0.0, y: 0.8, z: 0.0, r: 6.2, h: 4.8 },
      { kind: 'prism', x: 0.0, y: 4.6, z: -18.5, r: 5.8, h: 8.6 },
      { kind: 'prism', x: -18.0, y: 1.5, z: 15.0, r: 6.5, h: 5.6 },
      { kind: 'prism', x: 18.0, y: 2.4, z: 11.0, r: 6.5, h: 6.5 }
    ],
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
      west: { name: 'Cyan Retro Wing', color: '#00e5ff' },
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
    approx: '~31 tiles',
    desc: 'Fast Blitz / Jackbox pace — quick laps & frequent duels',
    posScale: 1.0,
    insertRatio: 0,
    shopCount: 1,
    portalPairs: 1
  },
  standard: {
    id: 'standard',
    icon: '⚖️',
    label: 'Standard',
    approx: '~52 tiles',
    desc: 'Median of Mario Party (~64), Pummel (~52) & Jackbox (~24)',
    posScale: 1.72,
    insertRatio: 0.82,
    shopCount: 2,
    portalPairs: 2
  },
  grand: {
    id: 'grand',
    icon: '🗺️',
    label: 'Grand',
    approx: '~72 tiles',
    desc: 'Classic Mario Party epic scale — huge routes & big portal shortcuts',
    posScale: 2.45,
    insertRatio: 1.48,
    shopCount: 3,
    portalPairs: 2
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
  // Keep vertical relief dramatic but playable even on Grand scale!
  const yScale = 1 + (s - 1) * 0.58;
  const rng = mulberry32(effectiveSeed ^ 0x9e3779b9);

  // 1. Seeded Procedural Orientation & Aspect Warp!
  const isDefaultSeed = matchSeed == null;
  const isCityGrid = baseBoard.layoutStyle === 'city_grid';
  const mirrorX = isDefaultSeed ? 1 : (rng() < 0.5 ? -1 : 1);
  const rotAngle = isDefaultSeed
    ? 0
    : isCityGrid
    ? Math.floor(rng() * 4) * (Math.PI / 2)
    : rng() * Math.PI * 2;
  const cosR = Math.cos(rotAngle);
  const sinR = Math.sin(rotAngle);
  const stretchX = isDefaultSeed ? 1.0 : 0.9 + rng() * 0.24;
  const stretchZ = isDefaultSeed ? 1.0 : 0.9 + rng() * 0.24;
  const waveFreq = 0.08 + rng() * 0.07;
  const wavePhaseA = rng() * Math.PI * 2;
  const wavePhaseB = rng() * Math.PI * 2;
  const warpAmp = isDefaultSeed ? 0 : isCityGrid ? 0.55 : 2.1 * Math.min(1.5, s);
  const elevAmp = isDefaultSeed ? 0 : 0.85;

  const transformPoint = (px, py, pz, allowWarp = true) => {
    let x = px * s * mirrorX * stretchX;
    let z = pz * s * stretchZ;
    let y = py * yScale;
    if (allowWarp && warpAmp > 0) {
      x += Math.sin(z * waveFreq + wavePhaseA) * warpAmp;
      z += Math.cos(x * waveFreq + wavePhaseB) * warpAmp;
      y = Math.max(-1.8, y + Math.sin((x + z) * 0.06 + wavePhaseA) * elevAmp);
    }
    const rx = x * cosR - z * sinR;
    const rz = x * sinR + z * cosR;
    return {
      x: Number(rx.toFixed(3)),
      y: Number(y.toFixed(3)),
      z: Number(rz.toFixed(3))
    };
  };

  // Deep-clone base tiles with transformed coordinates (preserving all original IDs 0..N-1)
  const tiles = baseBoard.tiles.map((t) => {
    const keepPinned = t.type === 'NEXUS' || t.zone === 'summit';
    const pt = transformPoint(t.x, t.y, t.z, !keepPinned);
    return {
      ...t,
      x: pt.x,
      y: pt.y,
      z: pt.z,
      next: [...t.next]
    };
  });

  // Transform 3D sculpted biome landmasses in lockstep with the rotated/mirrored board!
  const landmasses = (baseBoard.landmasses || []).map((lm) => {
    const pt = transformPoint(lm.x, lm.y, lm.z, false);
    return {
      ...lm,
      x: pt.x,
      y: pt.y,
      z: pt.z,
      r: Number((lm.r * (0.72 + s * 0.28)).toFixed(2)),
      h: Number((lm.h * (0.75 + yScale * 0.25)).toFixed(2))
    };
  });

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

      const dx = p2.x - p1.x;
      const dz = p2.z - p1.z;
      const segLen = Math.max(0.1, Math.hypot(dx, dz));
      const perpX = -dz / segLen;
      const perpZ = dx / segLen;
      const sway = isCityGrid ? 0 : (rng() - 0.5) * 1.45;

      for (let k = 1; k <= count; k++) {
        const frac = k / (count + 1);
        const pt = isCityGrid
          ? {
              x: p1.x + (p2.x - p1.x) * frac,
              y: p1.y + (p2.y - p1.y) * frac,
              z: p1.z + (p2.z - p1.z) * frac
            }
          : catmullPoint(p0, p1, p2, p3, frac);
        const arch = Math.sin(frac * Math.PI);
        const newId = tiles.length;
        tiles.push({
          id: newId,
          type: 'COIN',
          zone: segZone,
          x: Number((pt.x + perpX * sway * arch).toFixed(3)),
          y: Number(pt.y.toFixed(3)),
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

  // 2. Fast 3D Minimum-Spacing Relaxation Pass (guarantees zero tile crowding on ANY random seed!)
  const minClearance = 3.25;
  for (let pass = 0; pass < 14; pass++) {
    let moved = false;
    for (let i = 0; i < tiles.length; i++) {
      for (let j = i + 1; j < tiles.length; j++) {
        const a = tiles[i];
        const b = tiles[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < minClearance) {
          moved = true;
          const safeDist = Math.max(0.05, dist);
          const push = (minClearance - dist) * 0.55;
          const nx = dist < 0.05 ? 1 : dx / safeDist;
          const nz = dist < 0.05 ? 0 : dz / safeDist;
          const aFixed = a.type === 'NEXUS' || a.zone === 'summit';
          const bFixed = b.type === 'NEXUS' || b.zone === 'summit';
          if (!aFixed) {
            a.x = Number((a.x - nx * push * (bFixed ? 1.8 : 1)).toFixed(3));
            a.z = Number((a.z - nz * push * (bFixed ? 1.8 : 1)).toFixed(3));
          }
          if (!bFixed) {
            b.x = Number((b.x + nx * push * (aFixed ? 1.8 : 1)).toFixed(3));
            b.z = Number((b.z + nz * push * (aFixed ? 1.8 : 1)).toFixed(3));
          }
        }
      }
    }
    if (!moved) break;
  }

  // 3. Procedural Random Portal Relocation (fresh Warp Gate routes every match!)
  if (!isDefaultSeed) {
    // Preserve one-way Sky Summit portal, randomize all bi-directional warp pairs!
    tiles.forEach((t) => {
      if (t.type === 'PORTAL' && t.zone !== 'summit') {
        t.type = 'COIN';
        t.portalTarget = null;
      }
    });
    const portalPool = tiles
      .filter((t) => t.type !== 'NEXUS' && t.zone !== 'summit' && t.type !== 'PORTAL')
      .sort(() => rng() - 0.5);
    const usedPortals = [];
    const targetPairs = cfg.portalPairs || 1;
    for (let p = 0; p < targetPairs; p++) {
      const a = portalPool.find(
        (cand) =>
          cand.type !== 'PORTAL' &&
          usedPortals.every((u) => Math.hypot(u.x - cand.x, u.z - cand.z) > 10 * s)
      );
      if (!a) break;
      const b = portalPool.find(
        (cand) =>
          cand.id !== a.id &&
          cand.type !== 'PORTAL' &&
          Math.hypot(a.x - cand.x, a.z - cand.z) > 18 * s &&
          usedPortals.every((u) => Math.hypot(u.x - cand.x, u.z - cand.z) > 10 * s)
      );
      if (!b) break;
      a.type = 'PORTAL';
      a.portalTarget = b.id;
      b.type = 'PORTAL';
      b.portalTarget = a.id;
      usedPortals.push(a, b);
    }
  }

  // 4. Randomized Economy Weights & Organic Tile Scatter (different Gold / Chaos / Boost mix every game!)
  const baseW = baseBoard.tileWeights || { COIN: 34, BONUS: 18, TRAP: 15, CHAOS: 17, BOOST: 16 };
  const variedWeights = isDefaultSeed
    ? baseW
    : {
        COIN: Math.max(22, (baseW.COIN || 34) + Math.round((rng() - 0.5) * 10)),
        BONUS: Math.max(12, (baseW.BONUS || 18) + Math.round((rng() - 0.5) * 10)),
        TRAP: Math.max(10, (baseW.TRAP || 15) + Math.round((rng() - 0.5) * 8)),
        CHAOS: Math.max(12, (baseW.CHAOS || 17) + Math.round((rng() - 0.5) * 10)),
        BOOST: Math.max(12, (baseW.BOOST || 16) + Math.round((rng() - 0.5) * 10))
      };

  scatterOrganicTiles(tiles, variedWeights, effectiveSeed, cfg.shopCount || 3);

  // 5. Interactive 3D Shortcut Toll Gate (1 per board at a strategic multi-branch junction; 1st route is ALWAYS free!)
  const tollGates = [];
  const junctions = tiles.filter((t) => Array.isArray(t.next) && t.next.length >= 2);
  const preferredJunc = junctions.filter((t) => t.id !== 0);
  const jPool = preferredJunc.length > 0 ? preferredJunc : junctions;
  const clonedBranchMeta = {};
  Object.keys(branchMeta || {}).forEach((k) => {
    clonedBranchMeta[k] = (branchMeta[k] || []).map((o) => ({ ...o }));
  });
  if (jPool.length > 0) {
    const jTile = jPool[Math.floor(rng() * jPool.length)];
    const toId = jTile.next[jTile.next.length - 1];
    const tollCost = 5;
    tollGates.push({ fromId: jTile.id, toId, cost: tollCost });
    if (clonedBranchMeta[jTile.id]) {
      const m = clonedBranchMeta[jTile.id].find((o) => o.targetId === toId);
      if (m) m.tollCost = tollCost;
    }
  }

  const built = {
    ...baseBoard,
    boardSize: cfg.id,
    boardSeed: effectiveSeed,
    worldScale: s,
    tiles,
    tracks,
    branchMeta: clonedBranchMeta,
    tollGates,
    landmasses
  };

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
    .filter((t) => t.type !== 'NEXUS' && t.type !== 'PORTAL' && t.type !== 'SHOP' && t.type !== 'BANK' && t.type !== 'SHRINE')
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
