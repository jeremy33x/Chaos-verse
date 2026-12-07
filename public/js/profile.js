// Persistent Pilot Career Profile, XP Rank Tiers, Trophy Room & Unlockable 3D Hover-Mech Auras

const STORAGE_KEY = 'chaos_verse_profile_v1';

export const COSMETIC_AURAS = [
  {
    id: 'DEFAULT',
    name: 'Standard Neon',
    icon: '💠',
    color: '#00e5ff',
    unlockText: 'Unlocked by default',
    isUnlocked: () => true
  },
  {
    id: 'SOLAR_HALO',
    name: 'Solar Gold Halo',
    icon: '🌟',
    color: '#ffe600',
    unlockText: 'Reach Pilot Level 2 (150 XP)',
    isUnlocked: (p) => p.level >= 2
  },
  {
    id: 'CHAMPION_CROWN',
    name: 'Champion Flame Ring',
    icon: '👑',
    color: '#ff2a54',
    unlockText: 'Win 1 Match in Chaos Verse',
    isUnlocked: (p) => p.wins >= 1
  },
  {
    id: 'VAULT_GOLD',
    name: 'Midas Vault Ring',
    icon: '🏦',
    color: '#facc15',
    unlockText: 'Crack 1 Vault Bank or Win a Party Cup',
    isUnlocked: (p) => (p.vaultsCracked || 0) >= 1 || (p.cupsWon || 0) >= 1
  },
  {
    id: 'VOID_PRISM',
    name: 'Prismatic Void Orbit',
    icon: '🌀',
    color: '#bd00ff',
    unlockText: 'Claim 5 Career Chaos Stars',
    isUnlocked: (p) => p.totalStars >= 5
  },
  {
    id: 'FROST_CRYSTAL',
    name: 'Cryo Prism Halo',
    icon: '❄️',
    color: '#7dd3fc',
    unlockText: 'Earn 8 Arcade Gold Medals or Reach Level 4',
    isUnlocked: (p) => Object.values(p.arcadeBest || {}).filter((s) => s >= 90).length >= 8 || p.level >= 4
  },
  {
    id: 'LEGEND_AURA',
    name: 'Multiverse Overlord',
    icon: '⚡',
    color: '#00ff9d',
    unlockText: 'Win 3 Matches or Reach Level 5',
    isUnlocked: (p) => p.wins >= 3 || p.level >= 5
  }
];

const RANK_TITLES = [
  'Rookie Pilot',
  'Grid Runner',
  'Neon Striker',
  'Cyber Ace',
  'Void Commander',
  'Chaos Architect',
  'Multiverse Legend'
];

function computeLevel(xp) {
  return Math.max(1, Math.floor(xp / 150) + 1);
}

export function getRankTitle(level) {
  return RANK_TITLES[Math.min(RANK_TITLES.length - 1, Math.max(0, level - 1))];
}

export const ACHIEVEMENTS = [
  { id: 'FIRST_MATCH', gs: 25, icon: '🌟', title: 'First Steps', desc: 'Complete your first match', check: (p) => p.matchesPlayed >= 1 },
  { id: 'FIRST_WIN', gs: 50, icon: '👑', title: 'First Crown', desc: 'Win a match in Chaos Verse', check: (p) => p.wins >= 1 },
  { id: 'HAT_TRICK', gs: 75, icon: '🏆', title: 'Hat Trick', desc: 'Win 3 matches', check: (p) => p.wins >= 3 },
  { id: 'STAR_HOARDER', gs: 75, icon: '⭐', title: 'Star Collector', desc: 'Claim 10 career Chaos Stars', check: (p) => p.totalStars >= 10 },
  { id: 'FLUX_TYCOON', gs: 50, icon: '⚡', title: 'Flux Tycoon', desc: 'Harvest 250+ career Flux', check: (p) => p.totalFlux >= 250 },
  { id: 'VAULT_CRACKER', gs: 50, icon: '🏦', title: 'Vault Cracker', desc: 'Crack a 3D Vault Bank Jackpot', check: (p) => (p.vaultsCracked || 0) >= 1 },
  { id: 'LUCKY_CLOVER', gs: 40, icon: '🍀', title: 'Four-Leaf Legend', desc: 'Spin 3 career Lucky Spaces', check: (p) => (p.luckySpins || 0) >= 3 },
  { id: 'CUP_CHAMP', gs: 60, icon: '🥇', title: 'Party Cup Champion', desc: 'Win any 5-Game Party Cup', check: (p) => (p.cupsWon || 0) >= 1 },
  { id: 'BOSS_SLAYER', gs: 75, icon: '👹', title: 'Special Cup Conqueror', desc: 'Win a 1v3 Boss Cup or 2v2 Co-Op Cup', check: (p) => (p.specialCupsWon || 0) >= 1 },
  { id: 'TEAM_PLAYER', gs: 50, icon: '🤝', title: 'Dynamic Duo', desc: 'Win a 2v2 Team Battle match', check: (p) => (p.teamWins || 0) >= 1 },
  { id: 'GOLD_ONE', gs: 40, icon: '🎯', title: 'Arcade Gold', desc: 'Earn a Gold Medal (90+) in any Arcade game', check: (p) => Object.values(p.arcadeBest || {}).some((s) => s >= 90) },
  { id: 'GOLD_FOUR', gs: 60, icon: '🎮', title: 'Arcade Ace', desc: 'Earn Gold Medals in 4 different Arcade games', check: (p) => Object.values(p.arcadeBest || {}).filter((s) => s >= 90).length >= 4 },
  { id: 'GOLD_TEN', gs: 100, icon: '🔥', title: 'Arcade Virtuoso', desc: 'Earn Gold Medals in 10 different Arcade games', check: (p) => Object.values(p.arcadeBest || {}).filter((s) => s >= 90).length >= 10 },
  { id: 'WORLD_HOPPER', gs: 50, icon: '🗺️', title: 'World Traveler', desc: 'Play on 3 different worlds', check: (p) => (p.worldsPlayed || []).length >= 3 },
  { id: 'ALL_WORLDS', gs: 100, icon: '🌍', title: 'Multiverse Explorer', desc: 'Play across all 8 worlds', check: (p) => (p.worldsPlayed || []).length >= 8 },
  { id: 'LVL_FIVE', gs: 100, icon: '💎', title: 'Level 5 Legend', desc: 'Reach Pilot Level 5', check: (p) => p.level >= 5 }
];

export function computeGamerscore(profile) {
  const earnedSet = new Set(profile?.unlockedAchievements || []);
  let earned = 0;
  let total = 0;
  ACHIEVEMENTS.forEach((a) => {
    const pts = a.gs || 50;
    total += pts;
    if (earnedSet.has(a.id)) earned += pts;
  });
  return { earned, total };
}

export const BONUS_HERO_UNLOCKS = [
  {
    id: 'samurai',
    name: 'Ronin-Blade',
    icon: '⚔️',
    rarity: 'LEGENDARY',
    color: '#ef4444',
    price: 350,
    freeAchievements: ['FIRST_WIN'],
    freeLabel: 'Win 1 Match ("First Crown")',
    tagline: 'Cyber-Shogun duelist armed with twin crossed neon katanas.'
  },
  {
    id: 'mage',
    name: 'Chrono-Mage',
    icon: '🧙',
    rarity: 'LEGENDARY',
    color: '#a855f7',
    price: 500,
    freeAchievements: ['STAR_HOARDER'],
    freeLabel: 'Claim 10 Career Stars ("Star Collector")',
    tagline: 'Arcane multiverse weaver backed by orbiting mana runes.'
  },
  {
    id: 'rex',
    name: 'Mecha-Rex',
    icon: '🦖',
    rarity: 'LEGENDARY',
    color: '#22c55e',
    price: 650,
    freeAchievements: ['GOLD_FOUR'],
    freeLabel: 'Earn 4 Arcade Gold Medals ("Arcade Ace")',
    tagline: 'Apex neon kaiju-bot that stomps rivals for instant Flux.'
  },
  {
    id: 'overlord',
    name: 'Solar-Overlord',
    icon: '👑',
    rarity: 'MYTHIC',
    color: '#facc15',
    price: 900,
    freeAchievements: ['HAT_TRICK', 'ALL_WORLDS'],
    freeLabel: 'Win 3 Matches OR Explore All 8 Worlds',
    tagline: 'Winged golden sovereign with royal turn-interest & Supernova power.'
  }
];

export const DICE_SKINS = [
  {
    id: 'CLASSIC',
    name: 'Cyber Neon',
    icon: '💠',
    rarity: 'CORE',
    price: 0,
    bg: '#0d142c',
    border: '#00e5ff',
    pip: '#ffffff',
    edge: 0x00e5ff,
    tagline: 'Standard tournament holo-die with electric cyan rim.'
  },
  {
    id: 'GOLD_24K',
    name: '24K Solid Gold',
    icon: '👑',
    rarity: 'EPIC',
    price: 200,
    bg: '#422006',
    border: '#facc15',
    pip: '#fef08a',
    edge: 0xffe600,
    tagline: 'Polished championship bullion die forged for high-rollers.'
  },
  {
    id: 'MAGMA_CORE',
    name: 'Molten Magma',
    icon: '🌋',
    rarity: 'EPIC',
    price: 250,
    bg: '#230905',
    border: '#ff5500',
    pip: '#ffdd55',
    edge: 0xff5500,
    tagline: 'Cracked obsidian casing glowing with incandescent magma pips.'
  },
  {
    id: 'DIAMOND_ICE',
    name: 'Diamond Frost',
    icon: '💎',
    rarity: 'LEGENDARY',
    price: 300,
    bg: '#082f49',
    border: '#7dd3fc',
    pip: '#f0f9ff',
    edge: 0x38bdf8,
    tagline: 'Sub-zero glacial crystal die radiating crisp ice shimmer.'
  },
  {
    id: 'CYBER_HOLO',
    name: 'Neon Synthwave',
    icon: '🟣',
    rarity: 'LEGENDARY',
    price: 350,
    bg: '#1e0b36',
    border: '#ff00c8',
    pip: '#00f5ff',
    edge: 0xff00c8,
    tagline: 'Ultraviolet arcade die pulsed with magenta & cyan plasma.'
  },
  {
    id: 'HAUNTED_SKULL',
    name: 'Phantom Emerald',
    icon: '💀',
    rarity: 'MYTHIC',
    price: 400,
    bg: '#120822',
    border: '#4ade80',
    pip: '#bbf7d0',
    edge: 0x4ade80,
    tagline: 'Cursed haunted-manor die steeped in spectral emerald mist.'
  }
];

const DICE_SKIN_MAP = new Map(DICE_SKINS.map((d) => [d.id, d]));

export function getDiceSkinMeta(skinId) {
  return DICE_SKIN_MAP.get(skinId) || DICE_SKINS[0];
}

export function isDiceSkinUnlocked(profile, skinId) {
  const meta = DICE_SKIN_MAP.get(skinId);
  if (!meta || meta.price <= 0) return true;
  return Array.isArray(profile?.unlockedDiceSkins) && profile.unlockedDiceSkins.includes(skinId);
}

export function purchaseDiceSkin(skinId) {
  const meta = DICE_SKIN_MAP.get(skinId);
  if (!meta) return { ok: false, reason: 'Unknown dice skin' };
  const profile = loadProfile();
  if (isDiceSkinUnlocked(profile, skinId)) {
    profile.equippedDiceSkin = skinId;
    saveProfile(profile);
    return { ok: true, alreadyUnlocked: true, profile, skin: meta };
  }
  const balance = profile.chaosCoins || 0;
  if (balance < meta.price) {
    return { ok: false, reason: `Need ${meta.price - balance} more Chaos Coins`, profile, skin: meta };
  }
  profile.chaosCoins = balance - meta.price;
  if (!Array.isArray(profile.unlockedDiceSkins)) profile.unlockedDiceSkins = ['CLASSIC'];
  profile.unlockedDiceSkins.push(skinId);
  profile.equippedDiceSkin = skinId;
  saveProfile(profile);
  return { ok: true, profile, skin: meta };
}

export function setEquippedDiceSkin(skinId) {
  const profile = loadProfile();
  if (isDiceSkinUnlocked(profile, skinId)) {
    profile.equippedDiceSkin = skinId;
    saveProfile(profile);
  }
  return profile;
}

const BONUS_HERO_MAP = new Map(BONUS_HERO_UNLOCKS.map((h) => [h.id, h]));

export function isHeroUnlocked(profile, heroId) {
  const meta = BONUS_HERO_MAP.get(heroId);
  if (!meta) return true; // All 8 core heroes unlocked from day one!
  if (Array.isArray(profile?.unlockedHeroes) && profile.unlockedHeroes.includes(heroId)) return true;
  const ach = new Set(profile?.unlockedAchievements || []);
  return meta.freeAchievements.some((id) => ach.has(id));
}

export function getNewlyUnlockedBonusHeroes(prevProfile, nextProfile) {
  return BONUS_HERO_UNLOCKS.filter((h) => !isHeroUnlocked(prevProfile, h.id) && isHeroUnlocked(nextProfile, h.id));
}

export function purchaseHero(heroId) {
  const meta = BONUS_HERO_MAP.get(heroId);
  if (!meta) return { ok: false, reason: 'Unknown hero' };
  const profile = loadProfile();
  if (isHeroUnlocked(profile, heroId)) {
    return { ok: true, alreadyUnlocked: true, profile, hero: meta };
  }
  const balance = profile.chaosCoins || 0;
  if (balance < meta.price) {
    return { ok: false, reason: `Need ${meta.price - balance} more Chaos Coins`, profile, hero: meta };
  }
  profile.chaosCoins = balance - meta.price;
  if (!Array.isArray(profile.unlockedHeroes)) profile.unlockedHeroes = [];
  profile.unlockedHeroes.push(heroId);
  saveProfile(profile);
  return { ok: true, profile, hero: meta };
}

function defaultProfile() {
  return {
    matchesPlayed: 0,
    wins: 0,
    teamWins: 0,
    cupsWon: 0,
    specialCupsWon: 0,
    vaultsCracked: 0,
    luckySpins: 0,
    winStreak: 0,
    bestStreak: 0,
    totalStars: 0,
    totalFlux: 0,
    showdownsWon: 0,
    xp: 0,
    level: 1,
    chaosCoins: 150,
    coinsRetroGranted: true,
    unlockedHeroes: [],
    unlockedDiceSkins: ['CLASSIC'],
    equippedDiceSkin: 'CLASSIC',
    equippedAura: 'DEFAULT',
    arcadeBest: {},
    favoriteGames: [],
    worldRecords: {},
    matchHistory: [],
    worldsPlayed: [],
    unlockedAchievements: []
  };
}

function evaluateAchievements(profile) {
  if (!Array.isArray(profile.unlockedAchievements)) profile.unlockedAchievements = [];
  const have = new Set(profile.unlockedAchievements);
  const newlyEarned = [];
  ACHIEVEMENTS.forEach((a) => {
    if (!have.has(a.id) && a.check(profile)) {
      have.add(a.id);
      profile.unlockedAchievements.push(a.id);
      newlyEarned.push(a);
    }
  });
  return newlyEarned;
}

export function getMedalForScore(score) {
  if (score >= 90) return { icon: '🥇', label: 'GOLD', color: '#ffe600' };
  if (score >= 75) return { icon: '🥈', label: 'SILVER', color: '#cbd5e1' };
  if (score >= 50) return { icon: '🥉', label: 'BRONZE', color: '#f59e0b' };
  return null;
}

export function recordArcadeHighScore(gameId, score) {
  const profile = loadProfile();
  const prevSnap = {
    unlockedHeroes: [...(profile.unlockedHeroes || [])],
    unlockedAchievements: [...(profile.unlockedAchievements || [])]
  };
  const prevUnlocked = new Set(COSMETIC_AURAS.filter((a) => a.isUnlocked(profile)).map((a) => a.id));
  if (!profile.arcadeBest) profile.arcadeBest = {};
  const prev = profile.arcadeBest[gameId] || 0;
  const isNewRecord = score > prev;
  let coinsEarned = 0;
  if (score >= 90 && prev < 90) coinsEarned += 45; // First-time Gold Medal reward!
  else if (isNewRecord && score >= 50) coinsEarned += 15;
  if (isNewRecord) {
    profile.arcadeBest[gameId] = score;
  }
  const newlyUnlocked = COSMETIC_AURAS.filter((a) => !prevUnlocked.has(a.id) && a.isUnlocked(profile));
  const newAchievements = evaluateAchievements(profile);
  coinsEarned += newAchievements.reduce((sum, a) => sum + (a.gs || 50), 0);
  if (coinsEarned > 0) profile.chaosCoins = (profile.chaosCoins || 0) + coinsEarned;
  const newlyUnlockedHeroes = getNewlyUnlockedBonusHeroes(prevSnap, profile);
  if (isNewRecord || newAchievements.length > 0 || newlyUnlocked.length > 0 || coinsEarned > 0) saveProfile(profile);
  return { best: profile.arcadeBest[gameId] || score, isNewRecord, coinsEarned, newlyUnlocked, newAchievements, newlyUnlockedHeroes, profile };
}

export function loadProfile() {
  try {
    if (typeof localStorage === 'undefined') return defaultProfile();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProfile();
    const rawObj = JSON.parse(raw);
    const parsed = { ...defaultProfile(), ...rawObj };
    parsed.level = computeLevel(parsed.xp);
    if (!rawObj.coinsRetroGranted) {
      const gs = computeGamerscore(parsed);
      const retro = 150 + (parsed.wins || 0) * 100 + (parsed.matchesPlayed || 0) * 40 + gs.earned;
      parsed.chaosCoins = Math.max(parsed.chaosCoins || 0, retro);
      parsed.coinsRetroGranted = true;
      saveProfile(parsed);
    }
    return parsed;
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(profile) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function setEquippedAura(auraId) {
  const profile = loadProfile();
  const aura = COSMETIC_AURAS.find((a) => a.id === auraId);
  if (aura && aura.isUnlocked(profile)) {
    profile.equippedAura = auraId;
    saveProfile(profile);
  }
  return profile;
}

export function toggleFavoriteGame(gameId) {
  if (!gameId) return loadProfile();
  const profile = loadProfile();
  if (!Array.isArray(profile.favoriteGames)) profile.favoriteGames = [];
  const idx = profile.favoriteGames.indexOf(gameId);
  if (idx >= 0) profile.favoriteGames.splice(idx, 1);
  else profile.favoriteGames.push(gameId);
  saveProfile(profile);
  return profile;
}

export function recordMatchResult({
  won,
  stars,
  fluxEarned,
  showdownsWon,
  boardId,
  boardName = '',
  winnerName = '',
  winnerHex = '#ffe600',
  rounds = 10,
  online = false,
  finalFlux = 0,
  vaultsCracked = 0,
  luckySpins = 0,
  teamWin = false
}) {
  const profile = loadProfile();
  const prevSnap = {
    unlockedHeroes: [...(profile.unlockedHeroes || [])],
    unlockedAchievements: [...(profile.unlockedAchievements || [])]
  };
  const prevLevel = profile.level;
  const prevUnlocked = new Set(COSMETIC_AURAS.filter((a) => a.isUnlocked(profile)).map((a) => a.id));

  const xpGained = 60 + (won ? 80 : 0) + stars * 25 + showdownsWon * 20 + vaultsCracked * 15;
  profile.matchesPlayed += 1;
  if (won) {
    profile.wins += 1;
    profile.winStreak = (profile.winStreak || 0) + 1;
    profile.bestStreak = Math.max(profile.bestStreak || 0, profile.winStreak);
  } else {
    profile.winStreak = 0;
  }
  if (won && teamWin) profile.teamWins = (profile.teamWins || 0) + 1;
  profile.vaultsCracked = (profile.vaultsCracked || 0) + (vaultsCracked || 0);
  profile.luckySpins = (profile.luckySpins || 0) + (luckySpins || 0);
  profile.totalStars += stars;
  profile.totalFlux += fluxEarned;
  profile.showdownsWon += showdownsWon;
  if (!Array.isArray(profile.worldsPlayed)) profile.worldsPlayed = [];
  if (boardId && !profile.worldsPlayed.includes(boardId)) profile.worldsPlayed.push(boardId);

  // Per-World Hall of Fame Record
  if (!profile.worldRecords || typeof profile.worldRecords !== 'object') profile.worldRecords = {};
  if (boardId) {
    const rec = profile.worldRecords[boardId] || { played: 0, wins: 0, bestStars: 0, bestFlux: 0 };
    rec.played += 1;
    if (won) rec.wins += 1;
    rec.bestStars = Math.max(rec.bestStars || 0, stars || 0);
    rec.bestFlux = Math.max(rec.bestFlux || 0, finalFlux || fluxEarned || 0);
    profile.worldRecords[boardId] = rec;
  }

  // Rolling 12-Entry Recent Match History
  if (!Array.isArray(profile.matchHistory)) profile.matchHistory = [];
  profile.matchHistory.unshift({
    kind: 'BOARD',
    at: Date.now(),
    boardId: boardId || 'TROPICAL_LAGOON',
    boardName: boardName || boardId || 'Chaos Board',
    winnerName: winnerName || (won ? 'YOU' : 'RIVAL'),
    winnerHex: winnerHex || '#ffe600',
    won: Boolean(won),
    stars: stars || 0,
    flux: finalFlux || fluxEarned || 0,
    rounds: rounds || 10,
    teamMode: Boolean(teamWin),
    online: Boolean(online)
  });
  profile.matchHistory = profile.matchHistory.slice(0, 12);

  profile.xp += xpGained;
  profile.level = computeLevel(profile.xp);

  const newlyUnlocked = COSMETIC_AURAS.filter((a) => !prevUnlocked.has(a.id) && a.isUnlocked(profile));
  const newAchievements = evaluateAchievements(profile);
  const achCoins = newAchievements.reduce((sum, a) => sum + (a.gs || 50), 0);
  const coinsEarned = 100 + (won ? 120 : 0) + (stars || 0) * 25 + (showdownsWon || 0) * 20 + achCoins;
  profile.chaosCoins = (profile.chaosCoins || 0) + coinsEarned;
  const newlyUnlockedHeroes = getNewlyUnlockedBonusHeroes(prevSnap, profile);
  saveProfile(profile);

  return {
    profile,
    xpGained,
    coinsEarned,
    leveledUp: profile.level > prevLevel,
    newlyUnlocked,
    newAchievements,
    newlyUnlockedHeroes
  };
}

export function recordPartyCupResult({
  won,
  cupTheme = 'ALL',
  wins = 0,
  cupCount = 5,
  winnerName = '',
  winnerHex = '#ffe600',
  cupPts = 0,
  online = false
}) {
  const profile = loadProfile();
  const prevSnap = {
    unlockedHeroes: [...(profile.unlockedHeroes || [])],
    unlockedAchievements: [...(profile.unlockedAchievements || [])]
  };
  const prevLevel = profile.level;
  const prevUnlocked = new Set(COSMETIC_AURAS.filter((a) => a.isUnlocked(profile)).map((a) => a.id));

  const xpGained = (won ? 120 : 50) + (wins || 0) * 15;
  if (won) {
    profile.cupsWon = (profile.cupsWon || 0) + 1;
    profile.winStreak = (profile.winStreak || 0) + 1;
    profile.bestStreak = Math.max(profile.bestStreak || 0, profile.winStreak);
    if (cupTheme === 'BOSS' || cupTheme === 'COOP') {
      profile.specialCupsWon = (profile.specialCupsWon || 0) + 1;
    }
  } else {
    profile.winStreak = 0;
  }
  profile.showdownsWon = (profile.showdownsWon || 0) + (wins || 0);

  if (!Array.isArray(profile.matchHistory)) profile.matchHistory = [];
  profile.matchHistory.unshift({
    kind: 'CUP',
    at: Date.now(),
    cupTheme: cupTheme || 'ALL',
    cupCount: cupCount || 5,
    winnerName: winnerName || (won ? 'YOU' : 'RIVAL'),
    winnerHex: winnerHex || '#ffe600',
    won: Boolean(won),
    cupPts: cupPts || 0,
    wins: wins || 0,
    online: Boolean(online)
  });
  profile.matchHistory = profile.matchHistory.slice(0, 12);

  profile.xp += xpGained;
  profile.level = computeLevel(profile.xp);

  const newlyUnlocked = COSMETIC_AURAS.filter((a) => !prevUnlocked.has(a.id) && a.isUnlocked(profile));
  const newAchievements = evaluateAchievements(profile);
  const achCoins = newAchievements.reduce((sum, a) => sum + (a.gs || 50), 0);
  const coinsEarned = (won ? 180 : 90) + (wins || 0) * 20 + achCoins;
  profile.chaosCoins = (profile.chaosCoins || 0) + coinsEarned;
  const newlyUnlockedHeroes = getNewlyUnlockedBonusHeroes(prevSnap, profile);
  saveProfile(profile);

  return {
    profile,
    xpGained,
    coinsEarned,
    leveledUp: profile.level > prevLevel,
    newlyUnlocked,
    newAchievements,
    newlyUnlockedHeroes
  };
}
