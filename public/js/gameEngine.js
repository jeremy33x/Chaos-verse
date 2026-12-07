import {
  getBoard,
  getStarCandidateIds,
  TILE_TYPES,
  CHAOS_CARDS,
  BOSS_EVENTS,
  ITEMS,
  ITEM_LIST,
  MAX_ITEMS,
  DISCOUNT_STAR_COST,
  TEAM_META,
  RULE_MUTATORS,
  shortestDistance
} from './boardData.js';
import { MINIGAME_ROSTER } from './minigames.js';
import { recordMatchResult, loadProfile } from './profile.js';
import { sfx } from './audio.js';

export const AUTOSAVE_KEY = 'chaos_verse_autosave_v9';

export function loadSavedMatch() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.players) || parsed.players.length < 2) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedMatch() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(AUTOSAVE_KEY);
  } catch {
    // ignore
  }
}

function createPRNG(seed) {
  let a = seed >>> 0;
  const rand = function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rand.getState = () => a;
  rand.setState = (nextA) => { a = nextA >>> 0; };
  return rand;
}

export class GameEngine {
  constructor(scene, uiCallbacks) {
    this.scene = scene;
    this.ui = uiCallbacks;

    this.sessionId = 0;
    this.board = getBoard('TROPICAL_LAGOON');
    this.mode = 'local';
    this.mySocketId = null;
    this.sendOnlineAction = null;

    this.rand = Math.random;
    this.players = [];
    this.maxRounds = 10;
    this.round = 1;
    this.turnIndex = 0;
    this.turnOrder = [0, 1, 2, 3];
    this.turnOrderPos = 0;
    this.phase = 'IDLE';
    this.starTileId = 8;
    this.secondStarTileId = null;
    this.remainingSteps = 0;
    this.lastDiceValue = null;
    this.overdriveActive = false;
    this.activeRollMod = null;
    this.usedItemThisTurn = false;
    this.usedTeamAssistThisTurn = false;
    this.usedPassHighFiveThisTurn = false;
    this.minigameCounter = 0;
    this.minigameOrder = [];
    this.showdownInterval = 2;
    this.speedMultiplier = 1; // Legacy alias
    this.isHost = true;
    this.hostFastForward = false;
    this._activeSleep = null;
    this.aiDifficulty = 'pro'; // 'chill' | 'pro' | 'chaos'
    this.teamMode = false;
    this.turnTimerSec = 0;
    this.turnTimerLeft = null;
    this._turnTimerInterval = null;
    this.mutators = {
      highRoller: false,
      alwaysDual: false,
      cheapStars: false,
      chaosFrenzy: false,
      phantomFever: false,
      jackpotRush: false
    };
    this.currentBranchOptions = [];
    this.currentShopStock = [];

    this.tileMines = new Map();
    this.fluxCaches = new Set();
    this.usedHiddenTiles = new Set();
    this.starMarketCrashRounds = 0;
    this.bankJackpot = this.mutators.jackpotRush ? 18 : 6;
    this.secondStarTileId = null;
    this.homestretchTwist = null;
    this.roundTimeline = [];
    this.worldState = this._initWorldState();

    this._pendingBranchResolver = null;
    this._pendingStarResolver = null;
    this._pendingShopResolver = null;
    this._pendingShrineResolver = null;
    this._pendingDuelResolver = null;
    this._pendingMinigameScores = null;
    this._minigameDoneResolver = null;
  }

  setSpeedMultiplier(mult) {
    return this.setHostFastForward(mult > 1);
  }

  setHostFastForward(enabled) {
    this.hostFastForward = Boolean(enabled);
    this.speedMultiplier = this.hostFastForward ? 3.2 : 1;
    // Immediately wake an in-progress transition/AI sleep if host turns FF on!
    if (this.hostFastForward && this._activeSleep && this._activeSleep.fastForwardable) {
      const pending = this._activeSleep;
      this._activeSleep = null;
      clearTimeout(pending.timer);
      pending.resolve(pending.sid === this.sessionId);
    }
    this.ui.renderState(this.getSnapshot());
    return this.hostFastForward;
  }

  requestHostFastForward(enabled) {
    if (!this.isHost) return false;
    const next = Boolean(enabled);
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'HOST_FF', enabled: next });
      return next;
    }
    return this.setHostFastForward(next);
  }

  _canFastForward(context = 'transition') {
    if (!this.hostFastForward) return false;
    if (context === 'transition' || context === 'ai') return true;
    const active = this.getActivePlayer();
    return Boolean(active?.isBot);
  }

  _getAnimPace(context = 'move') {
    return this._canFastForward(context) ? 3.2 : 1;
  }

  _sleep(ms, sid, context = 'transition') {
    const fastForwardable = context === 'transition' || context === 'ai' || Boolean(this.getActivePlayer()?.isBot);
    const mult = this.hostFastForward && fastForwardable ? 3.2 : 1;
    const scaled = Math.max(25, Math.round(ms / mult));
    return new Promise((resolve) => {
      const entry = { sid, fastForwardable, resolve, timer: null };
      entry.timer = setTimeout(() => {
        if (this._activeSleep === entry) this._activeSleep = null;
        resolve(sid === this.sessionId);
      }, scaled);
      this._activeSleep = entry;
    });
  }

  getTileInspectInfo(tileId) {
    const tile = this.board.tiles[tileId];
    if (!tile) return null;
    const active = this.getActivePlayer();
    return {
      tile,
      meta: TILE_TYPES[tile.type],
      distFromActive: active ? shortestDistance(this.board, active.tileId, tileId) : 0,
      hasStar: tileId === this.starTileId,
      hasMine: this.tileMines.has(tileId),
      hasCache: this.fluxCaches.has(tileId),
      starCost: active ? this._getStarCost(active) : this.board.starCost
    };
  }

  _pickNextStarTile(currentStarId = null) {
    const candidates = getStarCandidateIds(this.board);
    const currentZone = currentStarId != null ? this.board.tiles[currentStarId]?.zone : null;
    let pool = candidates.filter((id) => {
      if (id === currentStarId) return false;
      if (currentZone) return this.board.tiles[id].zone !== currentZone;
      return true;
    });
    if (pool.length === 0) pool = candidates;
    return pool[Math.floor(this.rand() * pool.length)];
  }

  _initWorldState() {
    return {
      tide: 'LOW',
      blizzard: false,
      volcanoPressure: 0,
      tailwind: false,
      hauntedTime: 'DUSK',
      candyMarket: 'SUGAR_COMBO',
      monorailCountdown: 2,
      warpStormActive: false
    };
  }

  getWorldEventMeta() {
    const b = this.board?.biome;
    const ws = this.worldState || this._initWorldState();
    if (b === 'tropical') {
      return ws.tide === 'HIGH'
        ? { badge: '🌊 HIGH TIDE · DRIFT +2', color: '#38bdf8' }
        : { badge: '🏖️ LOW TIDE · STARS -3⚡', color: '#fde047' };
    }
    if (b === 'frost') {
      return ws.blizzard
        ? { badge: '❄️ BLIZZARD · +1 GLIDE ROLL', color: '#7dd3fc' }
        : { badge: '☀️ ALPINE SUN · ICE SLIDE +2', color: '#bae6fd' };
    }
    if (b === 'volcano') {
      const p = ws.volcanoPressure || 0;
      return {
        badge: `🌋 VOLCANO PRESSURE ${p}/3`,
        color: p >= 2 ? '#ff2a54' : '#ff7b00'
      };
    }
    if (b === 'sky') {
      return ws.tailwind
        ? { badge: '🌬️ GOLDEN TAILWIND · +2 ROLL!', color: '#facc15' }
        : { badge: '☁️ CALM SKIES · +3⚡ ALTITUDE', color: '#e2e8f0' };
    }
    if (b === 'haunted') {
      return ws.hauntedTime === 'MIDNIGHT'
        ? { badge: '🌙 MIDNIGHT · -3⚡ SHOP & +5⚡ CHAOS', color: '#ff2a54' }
        : { badge: '☀️ DUSK · GHOST TAX & +3⚡ CHAOS', color: '#c084fc' };
    }
    if (b === 'candy') {
      if (ws.candyMarket === 'DONUT_SALE') return { badge: '🍩 DONUT SALE · 10⚡ STARS!', color: '#ffe600' };
      if (ws.candyMarket === 'SUGAR_RUSH') return { badge: '🚀 SUGAR RUSH · +2 ROLL & 2× FLUX!', color: '#2dd4bf' };
      return { badge: '🍬 SUGAR COMBO · +2⚡ FLUX', color: '#ff66b2' };
    }
    if (b === 'cyber') {
      const c = ws.monorailCountdown ?? 2;
      return c <= 0
        ? { badge: '🚝 HYPER-RAIL EXPRESS LIVE!', color: '#00ffea' }
        : { badge: `🚝 MONORAIL IN ${c} ${c === 1 ? 'ROUND' : 'ROUNDS'}`, color: '#00e5ff' };
    }
    return ws.warpStormActive
      ? { badge: '🌀 WARP STORM · LOOT & CACHES!', color: '#ff2a54' }
      : { badge: '💠 RETRO v1.0 · ROLL-1 = +3', color: '#00e5ff' };
  }

  _getBaseStarCost() {
    if (this.starMarketCrashRounds > 0) return 8;
    let cost = this.board.starCost;
    if (this.board.quirks?.tideCycles && this.worldState?.tide === 'LOW') {
      cost = Math.max(8, cost - 3);
    }
    if (this.board.quirks?.sugarMarket && this.worldState?.candyMarket === 'DONUT_SALE') {
      cost = Math.min(cost, 10);
    }
    if (this.mutators?.cheapStars) cost = Math.min(10, cost);
    return cost;
  }

  _getShopDiscount() {
    const base = this.board?.shopDiscount || 0;
    const midnightBonus =
      this.board?.quirks?.dayNightCycle && this.worldState?.hauntedTime === 'MIDNIGHT' ? 3 : 0;
    return base + midnightBonus;
  }

  getShopEconomy() {
    let mult = 1.0;
    const tags = [];
    if (this.mutators?.highRoller) {
      mult *= 1.45;
      tags.push('High Roller');
    }
    if (this.overdriveActive) {
      mult *= 1.25;
      tags.push('2× Overdrive');
    }
    if (this.mutators?.alwaysDual) {
      mult *= 1.15;
      tags.push('2× Pace');
    }
    if (this.maxRounds <= 5) {
      mult *= 1.12;
      tags.push('Blitz');
    } else if (this.maxRounds >= 15) {
      mult *= 1.1;
    }
    if (this.board?.quirks?.sugarMarket && this.worldState?.candyMarket === 'SUGAR_RUSH') {
      mult *= 1.2;
      tags.push('Sugar Rush');
    }
    if (this.mutators?.cheapStars) {
      mult *= 0.92;
    }
    const discount = this._getShopDiscount();
    if (discount > 0) tags.push(`-${discount}⚡ Discount`);
    return {
      mult,
      discount,
      label: tags.length > 0 ? tags.join(' · ') : 'Standard Market'
    };
  }

  getItemPrice(itemOrId) {
    const item = typeof itemOrId === 'string' ? ITEMS[itemOrId] : itemOrId;
    if (!item) return 99;
    const econ = this.getShopEconomy();
    const scaled = Math.round(item.cost * econ.mult) - econ.discount;
    if (item.id === 'PHANTOM_CLAW') {
      const starCost = this._getBaseStarCost();
      const minHeist = this.mutators?.cheapStars ? Math.max(22, Math.round(starCost * 2.2)) : Math.max(26, Math.round(starCost * 1.55));
      return Math.max(minHeist, scaled);
    }
    return Math.max(3, scaled);
  }

  _pickRandomDropItem() {
    const pool = ITEM_LIST.filter((it) => it.tier !== 'legendary');
    return pool[Math.floor(this.rand() * pool.length)] || ITEMS.DUAL_DICE;
  }

  _findPrevTile(tileId) {
    const incoming = this.board.tiles.filter((t) => Array.isArray(t.next) && t.next.includes(tileId));
    if (incoming.length > 0) return incoming[0].id;
    return tileId > 0 ? tileId - 1 : 0;
  }

  _rollShopInventory(player) {
    const pickFrom = (arr, usedIds) => {
      const pool = arr.filter((it) => it && !usedIds.has(it.id));
      if (pool.length === 0) return null;
      const chosen = pool[Math.floor(this.rand() * pool.length)];
      usedIds.add(chosen.id);
      return chosen;
    };

    const used = new Set();
    const commons = ITEM_LIST.filter((it) => it.tier === 'common');
    const weapons = ITEM_LIST.filter((it) => it.tier === 'weapon');
    const tacticals = ITEM_LIST.filter((it) => it.tier === 'tactical');
    const rares = ITEM_LIST.filter((it) => it.tier === 'rare');

    const stock = [];
    const s1 = pickFrom(commons, used);
    if (s1) stock.push(s1);
    const s2 = pickFrom(weapons, used);
    if (s2) stock.push(s2);
    const s3 = pickFrom([...tacticals, ...commons], used);
    if (s3) stock.push(s3);

    // Slot 4 (Featured Rare): Legendary Star Siphon ONLY appears rarely (~15%), Round 3+, when a rival holds a Star!
    const rivalHasStar = this.players.some(
      (p) => p.id !== player.id && !this._areTeammates(player, p) && p.stars > 0
    );
    if (this.round >= 3 && rivalHasStar && this.rand() < 0.15) {
      stock.push(ITEMS.PHANTOM_CLAW);
      used.add('PHANTOM_CLAW');
    } else {
      const s4 = pickFrom([...rares, ...tacticals, ...weapons], used);
      if (s4) stock.push(s4);
    }

    return stock.map((it) => ({
      ...it,
      price: this.getItemPrice(it)
    }));
  }

  _recordRoundSnapshot(label) {
    if (!Array.isArray(this.roundTimeline)) this.roundTimeline = [];
    if (!Array.isArray(this.players) || this.players.length === 0) return;
    this.roundTimeline.push({
      label,
      scores: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        hex: p.hex,
        stars: p.stars || 0,
        flux: p.flux || 0
      }))
    });
  }

  _getStarCost(player) {
    const base = this._getBaseStarCost();
    return player?.starDiscount ? Math.min(base, DISCOUNT_STAR_COST) : base;
  }

  _areTeammates(a, b) {
    if (!this.teamMode || !a || !b) return false;
    return a.teamId === b.teamId;
  }

  getTeammate(player) {
    if (!this.teamMode || !player) return null;
    return this.players.find((p) => p.id !== player.id && p.teamId === player.teamId) || null;
  }

  getTeamStandings() {
    if (!this.teamMode) return null;
    return TEAM_META.map((tm) => {
      const members = this.players.filter((p) => p.teamId === tm.id);
      const stars = members.reduce((s, p) => s + p.stars, 0);
      const flux = members.reduce((s, p) => s + p.flux, 0);
      const totalFluxEarned = members.reduce((s, p) => s + (p.stats?.totalFluxEarned || 0), 0);
      return { ...tm, members, stars, flux, totalFluxEarned };
    }).sort((a, b) => b.stars - a.stars || b.flux - a.flux);
  }

  _chargeUlt(player, amount) {
    const mult = this.mutators?.chaosFrenzy ? 2 : 1;
    player.ultCharge = Math.min(100, (player.ultCharge || 0) + amount * mult);
  }

  _addFlux(player, amount, popupTileId = player.tileId) {
    if (amount > 0) {
      player.flux += amount;
      player.stats.totalFluxEarned += amount;
      this.scene.spawnFloatingText(popupTileId, `+${amount} ⚡`, '#00ff9d', player.id);
    } else if (amount < 0) {
      const loss = Math.min(-amount, player.flux);
      player.flux -= loss;
      this.scene.spawnFloatingText(popupTileId, `-${loss} ⚡`, '#ff2a54', player.id);
      this.scene.updateLeaderCrown?.(this.players);
      return loss;
    }
    this.scene.updateLeaderCrown?.(this.players);
    return amount;
  }

  startMatch({
    players,
    boardId = 'TROPICAL_LAGOON',
    boardSize = 'standard',
    maxRounds = 10,
    showdownInterval = null,
    aiDifficulty = 'pro',
    teamMode = false,
    turnTimerSec = 0,
    mutators = {},
    mode = 'local',
    isHost = true,
    seed = Date.now(),
    mySocketId = null,
    sendOnlineAction = null
  }) {
    this._clearTurnTimer();
    this.sessionId += 1;
    const sid = this.sessionId;

    this.boardSize = boardSize || 'standard';
    this.boardSeed = seed;
    this.board = getBoard(boardId, this.boardSize, this.boardSeed);
    this.mode = mode;
    this.isHost = mode === 'local' ? true : Boolean(isHost);
    this.turnTimerSec = [0, 25, 45].includes(Number(turnTimerSec)) ? Number(turnTimerSec) : 0;
    this.hostFastForward = false;
    this.speedMultiplier = 1;
    this.aiDifficulty = aiDifficulty || 'pro';
    this.teamMode = Boolean(teamMode);
    this.mutators = {
      highRoller: Boolean(mutators?.highRoller),
      alwaysDual: Boolean(mutators?.alwaysDual),
      cheapStars: Boolean(mutators?.cheapStars),
      chaosFrenzy: Boolean(mutators?.chaosFrenzy),
      phantomFever: Boolean(mutators?.phantomFever),
      jackpotRush: Boolean(mutators?.jackpotRush)
    };
    this.mySocketId = mySocketId;
    this.sendOnlineAction = sendOnlineAction;
    this.rand = createPRNG(seed);

    this.maxRounds = maxRounds;
    this.round = 1;
    this.turnIndex = 0;
    this.turnOrder = [0, 1, 2, 3];
    this.turnOrderPos = 0;
    this.phase = 'WAIT_ROLL';
    this.remainingSteps = 0;
    this.lastDiceValue = null;
    this.overdriveActive = false;
    this.activeRollMod = null;
    this.usedItemThisTurn = false;
    this.usedTeamAssistThisTurn = false;
    this.usedPassHighFiveThisTurn = false;
    this.minigameCounter = 0;
    this.showdownInterval = showdownInterval || (maxRounds <= 5 ? 1 : 2);
    this.minigameOrder = [...MINIGAME_ROSTER];
    for (let i = this.minigameOrder.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [this.minigameOrder[i], this.minigameOrder[j]] = [this.minigameOrder[j], this.minigameOrder[i]];
    }
    // In local matches, gently float up to 50% of the player's starred favorite mini-games toward the front!
    if (this.mode === 'local') {
      const favSet = new Set(loadProfile()?.favoriteGames || []);
      if (favSet.size > 0) {
        const favs = this.minigameOrder.filter((g) => favSet.has(g.id));
        const others = this.minigameOrder.filter((g) => !favSet.has(g.id));
        const mixed = [];
        let fi = 0;
        let oi = 0;
        while (fi < favs.length || oi < others.length) {
          if (fi < favs.length) mixed.push(favs[fi++]);
          if (oi < others.length) mixed.push(others[oi++]);
        }
        this.minigameOrder = mixed;
      }
    }
    this.currentBranchOptions = [];
    this.currentShopStock = [];
    this.tileMines = new Map();
    this.fluxCaches = new Set();
    this.usedHiddenTiles = new Set();
    this.starMarketCrashRounds = 0;
    this.bankJackpot = this.mutators.jackpotRush ? 18 : 6;
    this.secondStarTileId = null;
    this.homestretchTwist = null;
    this.roundTimeline = [];
    this.worldState = this._initWorldState();

    this._pendingBranchResolver = null;
    this._pendingStarResolver = null;
    this._pendingShopResolver = null;
    this._pendingShrineResolver = null;
    this._pendingDuelResolver = null;
    this._pendingMinigameScores = null;
    this._minigameDoneResolver = null;

    const startFlux = this.mutators.highRoller ? 35 : 12;

    this.players = players.map((p, idx) => {
      const startItems = this.mutators.highRoller
        ? ['DUAL_DICE', this._pickRandomDropItem().id]
        : ['DUAL_DICE'];
      return {
        id: idx,
        teamId: idx < 2 ? 0 : 1,
        name: p.name,
        title: p.title || 'Cyber Pilot',
        color: p.color,
        hex: p.hex,
        shape: p.shape || 'valkyrie',
        hat: p.hat || 'NONE',
        auraId: p.auraId || 'DEFAULT',
        passiveName: p.passiveName || '',
        passiveDesc: p.passiveDesc || '',
        ultName: p.ultName || 'SOLAR NOVA',
        ultIcon: p.ultIcon || '⚡',
        ultDesc: p.ultDesc || '',
        ultCharge: 25,
        isBot: Boolean(p.isBot),
        socketId: p.socketId || null,
        tileId: 0,
        flux: startFlux + (p.shape === 'overlord' ? 5 : 0),
        stars: 0,
        hasShield: p.shape === 'sentinel',
        starDiscount: false,
        frozenTurns: 0,
        items: startItems,
        stats: {
          totalFluxEarned: startFlux + (p.shape === 'overlord' ? 5 : 0),
          starsBought: 0,
          chaosAndItems: 0,
          trapsHit: 0,
          minigameWins: 0,
          duelsWon: 0,
          vaultsCracked: 0,
          luckySpins: 0,
          shrineHeists: 0,
          tollsPaid: 0,
          totalDiceSum: 0,
          rollsCount: 0
        }
      };
    });

    this.starTileId = this._pickNextStarTile(null);
    this.secondStarTileId = null;
    this.roundTimeline = [];
    this._recordRoundSnapshot('Start');
    this.scene.setSecondStarTile?.(null);

    this.scene.exitMinigameStage?.();
    this.scene.loadBoard(this.board.id, this.boardSize, this.boardSeed);
    this.scene.updateBankJackpot?.(this.bankJackpot);
    this.scene.applyWorldEventVisual?.(this.board.biome, this.worldState, false);
    this.scene.setOverdrive(false);
    this.scene.syncTileMines(this.tileMines);
    this.scene.syncFluxCaches(this.fluxCaches);
    this.scene.showBossDrone(false);
    this.scene.initPlayers(this.players);
    this.scene.setStarTile(this.starTileId, true);
    this.scene.setCameraMode('follow');
    this.scene.playMatchIntro?.(this.starTileId, 2900);
    this.scene.highlightBranches([]);
    sfx.setBiome(this.board.biome);
    sfx.setMusicMode('board');

    const starZone = this.board.zones[this.board.tiles[this.starTileId]?.zone];
    this.ui.clearLog();
    const modeTag = this.teamMode ? '2v2 TEAM BATTLE' : 'MATCH LIVE';
    this.ui.showBanner(`${this.board.name} — ${modeTag}!`, this.board.accent || '#ffe600');
    this.ui.setCutsceneMode?.(true, `🎬 ${this.board.name.toUpperCase()}`, this.board.accent || '#ffe600');
    this.ui.hostSpeak?.(
      `Welcome to ${this.board.name}! ${this.teamMode ? 'Team Alpha vs. Team Omega — ' : ''}Grab those Golden Stars and watch out for traps — let's roll!`,
      'hype',
      3800
    );
    setTimeout(() => {
      if (this.sessionId === sid) this.ui.setCutsceneMode?.(false);
    }, 2850);
    sfx.announce(`Welcome to ${this.board.shortName || this.board.name}! ${this.teamMode ? '2 versus 2 Team Battle!' : 'Let the chaos begin!'}`);
    this.ui.log(`Arena: ${this.board.name} (${maxRounds} rounds${this.teamMode ? ' · 2v2 Teams' : ''}).`, '#00e5ff');
    this.ui.log(`Gimmick: ${this.board.gimmick}`, '#00ffea');
    const activeMuts = RULE_MUTATORS.filter((m) => this.mutators[m.id]).map((m) => `${m.icon} ${m.name}`);
    if (activeMuts.length > 0) {
      this.ui.log(`Active Mutators: ${activeMuts.join(' · ')}`, '#ffe600');
    }
    const baseStarCost = this.mutators.cheapStars ? Math.min(10, this.board.starCost) : this.board.starCost;
    this.ui.log(`Chaos Star (${baseStarCost}⚡) materialized in ${starZone?.name || 'the circuit'}!`, '#ffe600');

    // Deterministic Opening 1-10 Turn-Order Roll-Off (Mario Party Start!)
    const diceBag = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    for (let i = diceBag.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [diceBag[i], diceBag[j]] = [diceBag[j], diceBag[i]];
    }
    const openingRolls = this.players.map((_, idx) => diceBag[idx % diceBag.length]);
    this.turnOrder = this.players
      .map((p) => p.id)
      .sort((a, b) => openingRolls[b] - openingRolls[a]);
    this.turnOrderPos = 0;
    this.turnIndex = this.turnOrder[0] ?? 0;

    const orderSummary = this.turnOrder
      .map((pid, idx) => `${idx + 1}. ${this.players[pid]?.name} (${openingRolls[pid]})`)
      .join(' → ');
    this.ui.log(`🎲 TURN ORDER ROLL-OFF: ${orderSummary}`, '#ffe600');

    const startFirstTurn = async () => {
      if (sid !== this.sessionId) return;
      if (this.scene.playTurnOrderRollOffCutscene) {
        if (!(await this._sleep(1500, sid, 'transition'))) return;
        this.ui.setCutsceneMode?.(true, '🎲 OPENING TURN-ORDER ROLL-OFF!', '#ffe600');
        this.ui.hostSpeak?.(
          `Roll for Turn Order! ${this.players[this.turnOrder[0]]?.name} rolls a ${openingRolls[this.turnOrder[0]]} and goes FIRST!`,
          'hype',
          3400
        );
        await this.scene.playTurnOrderRollOffCutscene(
          openingRolls,
          this.turnOrder,
          this.hostFastForward ? 3.0 : 1.0,
          () => sfx.diceTick(),
          (_pid, val, rank) => (rank === 1 ? sfx.star() : sfx.diceLand(Math.min(6, val)))
        );
        if (sid !== this.sessionId) {
          this.ui.setCutsceneMode?.(false);
          return;
        }
        this.ui.setCutsceneMode?.(false);
      }
      this._beginTurn(sid);
    };

    if (this.scene.playTurnOrderRollOffCutscene) {
      startFirstTurn();
    } else {
      this._beginTurn(sid);
    }
  }

  exportSaveState(allowOnline = false) {
    if ((!allowOnline && this.mode !== 'local') || this.phase === 'IDLE' || this.phase === 'GAME_OVER' || this.players.length === 0) {
      return null;
    }
    return {
      version: 9,
      savedAt: Date.now(),
      boardId: this.board.id,
      boardSize: this.boardSize || 'standard',
      boardSeed: this.boardSeed ?? null,
      prngState: this.rand?.getState?.() ?? null,
      boardName: this.board.name,
      maxRounds: this.maxRounds,
      round: this.round,
      phase: this.phase,
      turnIndex: this.turnIndex,
      turnOrder: [...(this.turnOrder || [0, 1, 2, 3])],
      turnOrderPos: this.turnOrderPos || 0,
      turnTimerSec: this.turnTimerSec || 0,
      showdownInterval: this.showdownInterval,
      aiDifficulty: this.aiDifficulty,
      teamMode: this.teamMode,
      mutators: { ...this.mutators },
      starTileId: this.starTileId,
      secondStarTileId: this.secondStarTileId ?? null,
      overdriveActive: this.overdriveActive,
      starMarketCrashRounds: this.starMarketCrashRounds,
      bankJackpot: this.bankJackpot ?? 6,
      homestretchTwist: this.homestretchTwist || null,
      worldState: { ...(this.worldState || this._initWorldState()) },
      minigameCounter: this.minigameCounter,
      minigameOrderIds: this.minigameOrder.map((m) => m.id),
      tileMines: Array.from(this.tileMines.entries()),
      fluxCaches: Array.from(this.fluxCaches.values()),
      usedHiddenTiles: Array.from(this.usedHiddenTiles || []),
      roundTimeline: Array.isArray(this.roundTimeline) ? this.roundTimeline : [],
      players: this.players.map((p) => ({
        ...p,
        items: [...p.items],
        stats: { ...p.stats }
      }))
    };
  }

  _saveCheckpoint() {
    if (this.mode !== 'local') return;
    const data = this.exportSaveState();
    if (!data) return;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
      }
    } catch {
      // ignore quota errors
    }
  }

  syncOnlineState(save, onlineOpts) {
    return this.resumeFromSave(save, onlineOpts);
  }

  resumeFromSave(save, onlineOpts = null) {
    if (!save || !Array.isArray(save.players) || save.players.length === 0) return false;
    this._clearTurnTimer();
    this.sessionId += 1;
    const sid = this.sessionId;
    const isOnlineSync = Boolean(onlineOpts);

    this.boardSize = save.boardSize || 'standard';
    this.boardSeed = save.boardSeed ?? null;
    this.board = getBoard(save.boardId || 'TROPICAL_LAGOON', this.boardSize, this.boardSeed);
    this.mode = isOnlineSync ? 'online' : 'local';
    this.isHost = isOnlineSync ? Boolean(onlineOpts.isHost) : true;
    this.turnTimerSec = isOnlineSync
      ? (Number(onlineOpts.turnTimerSec ?? save.turnTimerSec) || 0)
      : 0;
    this.aiDifficulty = save.aiDifficulty || 'pro';
    this.teamMode = Boolean(save.teamMode);
    this.mutators = {
      highRoller: Boolean(save.mutators?.highRoller),
      alwaysDual: Boolean(save.mutators?.alwaysDual),
      cheapStars: Boolean(save.mutators?.cheapStars),
      chaosFrenzy: Boolean(save.mutators?.chaosFrenzy),
      phantomFever: Boolean(save.mutators?.phantomFever),
      jackpotRush: Boolean(save.mutators?.jackpotRush)
    };
    this.mySocketId = isOnlineSync ? (onlineOpts.mySocketId || null) : null;
    this.sendOnlineAction = isOnlineSync ? (onlineOpts.sendOnlineAction || null) : null;
    this.rand = createPRNG(save.boardSeed ?? Date.now());
    if (Number.isFinite(save.prngState)) {
      this.rand.setState(save.prngState);
    }

    this.maxRounds = save.maxRounds || 10;
    this.round = save.round || 1;
    this.turnOrder =
      Array.isArray(save.turnOrder) && save.turnOrder.length === save.players.length
        ? [...save.turnOrder]
        : save.players.map((_, i) => i);
    this.turnOrderPos = Number.isInteger(save.turnOrderPos)
      ? Math.min(this.turnOrder.length - 1, Math.max(0, save.turnOrderPos))
      : Math.max(0, this.turnOrder.indexOf(save.turnIndex || 0));
    this.turnIndex = this.turnOrder[this.turnOrderPos] ?? Math.min(save.players.length - 1, Math.max(0, save.turnIndex || 0));
    this.phase = 'WAIT_ROLL';
    this.remainingSteps = 0;
    this.lastDiceValue = null;
    this.overdriveActive = Boolean(save.overdriveActive);
    this.activeRollMod = null;
    this.usedItemThisTurn = false;
    this.usedTeamAssistThisTurn = false;
    this.usedPassHighFiveThisTurn = false;
    this.minigameCounter = save.minigameCounter || 0;
    this.showdownInterval = save.showdownInterval || 2;
    this.minigameOrder = Array.isArray(save.minigameOrderIds)
      ? save.minigameOrderIds.map((id) => MINIGAME_ROSTER.find((g) => g.id === id)).filter(Boolean)
      : [...MINIGAME_ROSTER];
    if (this.minigameOrder.length === 0) this.minigameOrder = [...MINIGAME_ROSTER];

    this.currentBranchOptions = [];
    this.currentShopStock = [];
    this.tileMines = new Map(Array.isArray(save.tileMines) ? save.tileMines : []);
    this.fluxCaches = new Set(Array.isArray(save.fluxCaches) ? save.fluxCaches : []);
    this.usedHiddenTiles = new Set(Array.isArray(save.usedHiddenTiles) ? save.usedHiddenTiles : []);
    this.starMarketCrashRounds = save.starMarketCrashRounds || 0;
    this.bankJackpot = Number.isFinite(save.bankJackpot) ? save.bankJackpot : 6;
    this.homestretchTwist = save.homestretchTwist || null;
    this.roundTimeline = Array.isArray(save.roundTimeline) ? save.roundTimeline : [];
    this.worldState = { ...this._initWorldState(), ...(save.worldState || {}) };
    this.starTileId = save.starTileId ?? this._pickNextStarTile(null);
    this.secondStarTileId = save.secondStarTileId ?? null;

    this._pendingBranchResolver = null;
    this._pendingStarResolver = null;
    this._pendingShopResolver = null;
    this._pendingShrineResolver = null;
    this._pendingDuelResolver = null;
    this._pendingMinigameScores = null;
    this._minigameDoneResolver = null;

    this.players = save.players.map((p, idx) => ({
      ...p,
      id: idx,
      teamId: p.teamId ?? (idx < 2 ? 0 : 1),
      items: Array.isArray(p.items) ? [...p.items] : [],
      stats: {
        totalFluxEarned: p.stats?.totalFluxEarned ?? p.flux ?? 12,
        starsBought: p.stats?.starsBought ?? 0,
        chaosAndItems: p.stats?.chaosAndItems ?? 0,
        trapsHit: p.stats?.trapsHit ?? 0,
        minigameWins: p.stats?.minigameWins ?? 0,
        duelsWon: p.stats?.duelsWon ?? 0,
        vaultsCracked: p.stats?.vaultsCracked ?? 0,
        luckySpins: p.stats?.luckySpins ?? 0,
        shrineHeists: p.stats?.shrineHeists ?? 0,
        tollsPaid: p.stats?.tollsPaid ?? 0,
        totalDiceSum: p.stats?.totalDiceSum ?? 0,
        rollsCount: p.stats?.rollsCount ?? 0
      }
    }));

    this.scene.exitMinigameStage?.();
    this.scene.loadBoard(this.board.id, this.boardSize, this.boardSeed);
    this.scene.updateBankJackpot?.(this.bankJackpot);
    this.scene.applyWorldEventVisual?.(this.board.biome, this.worldState, false);
    this.scene.setOverdrive(this.overdriveActive);
    this.scene.syncTileMines(this.tileMines);
    this.scene.syncFluxCaches(this.fluxCaches);
    this.scene.showBossDrone(false);
    this.scene.initPlayers(this.players);
    this.scene.syncAllPositions(this.players);
    this.scene.updateShields(this.players);
    this.scene.setStarTile(this.starTileId, false);
    this.scene.setSecondStarTile?.(this.secondStarTileId, false);
    this.scene.setCameraMode('follow');
    this.scene.highlightBranches([]);
    sfx.setBiome(this.board.biome);
    sfx.setMusicMode(this.overdriveActive ? 'overdrive' : 'board');

    this.ui.clearLog();
    if (isOnlineSync) {
      this.ui.showBanner(`🔄 RECONNECTED · ROUND ${this.round} / ${this.maxRounds}!`, '#00ff9d');
      this.ui.log(`🔄 Reconnected to Online Match on ${this.board.name} (Round ${this.round}/${this.maxRounds}).`, '#00ff9d');
    } else {
      this.ui.showBanner(`💾 RESUMED ROUND ${this.round} / ${this.maxRounds}!`, '#00ff9d');
      sfx.announce(`Match resumed! Round ${this.round}!`);
      this.ui.log(`💾 Restored saved match on ${this.board.name} (Round ${this.round}/${this.maxRounds}).`, '#00ff9d');
    }

    // Resume directly without double-charging ult for this turn
    this.scene.setActivePlayer(this.turnIndex);
    this.scene.setWaitingDice?.(this.turnIndex, this.phase === 'WAIT_ROLL', Boolean(this.mutators?.alwaysDual));
    this.ui.renderState(this.getSnapshot());
    const active = this.getActivePlayer();
    if (!isOnlineSync && active?.isBot) this._scheduleBotTurn(sid);
    else if (isOnlineSync && !active?.isBot && this.phase === 'WAIT_ROLL') this._armTurnTimer('WAIT_ROLL', sid);
    return true;
  }

  abortMatch() {
    this._clearTurnTimer();
    this.sessionId += 1;
    this.phase = 'IDLE';
    this.scene.setWaitingDice?.(null, false);
    this.scene.setStepBadge?.(null, 0);
    this.scene.clearDuelStage3D?.();
    this.overdriveActive = false;
    this.tileMines.clear();
    this.fluxCaches.clear();
    this.starMarketCrashRounds = 0;
    this.bankJackpot = this.mutators.jackpotRush ? 18 : 6;
    this.secondStarTileId = null;
    this.homestretchTwist = null;
    this.roundTimeline = [];
    this.worldState = this._initWorldState();
    this._pendingBranchResolver = null;
    this._pendingStarResolver = null;
    this._pendingShopResolver = null;
    this._pendingShrineResolver = null;
    this._pendingDuelResolver = null;
    this._pendingMinigameScores = null;
    this._minigameDoneResolver = null;
    this.scene.exitMinigameStage?.();
    this.scene.setOverdrive(false);
    this.scene.syncTileMines(this.tileMines);
    this.scene.syncFluxCaches(this.fluxCaches);
    this.scene.showBossDrone(false);
    this.scene.highlightBranches([]);
    this.scene.setCameraMode('menu');
    sfx.setMusicMode('lobby');
  }

  reclaimHumanPlayer(slot, restoredName, newSocketId) {
    const p = this.players[slot];
    if (!p) return;
    p.isBot = false;
    p.socketId = newSocketId || null;
    if (restoredName) p.name = restoredName;
    sfx.coin();
    this.ui.showBanner(`🔄 ${p.name} RECONNECTED!`, '#00ff9d');
    this.ui.log(`🔄 ${p.name} reconnected and reclaimed Pilot #${slot + 1}!`, '#00ff9d');
    this.ui.renderState(this.getSnapshot());
  }

  convertPlayerToBot(slot, leavingName) {
    const p = this.players[slot];
    if (!p) return;
    p.isBot = true;
    p.socketId = null;
    p.name = `${leavingName} [AI]`;
    this.ui.log(`${leavingName} disconnected — AI Autopilot engaged!`, '#ff2a54');
    this.ui.renderState(this.getSnapshot());

    const sid = this.sessionId;
    if (this.getActivePlayer().id === slot) {
      if (this.phase === 'WAIT_ROLL') {
        this._scheduleBotTurn(sid);
      } else if (this.phase === 'WAIT_BRANCH' && this._pendingBranchResolver) {
        this._pendingBranchResolver(this._chooseBotBranch(p, this.board.tiles[p.tileId].next));
      } else if (this.phase === 'WAIT_STAR' && this._pendingStarResolver) {
        this._pendingStarResolver(true);
      } else if (this.phase === 'WAIT_SHOP' && this._pendingShopResolver) {
        this._pendingShopResolver(null);
      } else if (this.phase === 'WAIT_SHRINE' && this._pendingShrineResolver) {
        this._pendingShrineResolver({ mode: 'SKIP', targetPlayerId: null });
      }
    }
    if (this.phase === 'MINIGAME' && this._pendingMinigameScores && !this._pendingMinigameScores.has(slot)) {
      const botScore = Math.round((0.46 + this.rand() * 0.48) * 100);
      this._recordMinigameScore(slot, botScore);
    }
  }

  getActivePlayer() {
    return this.players[this.turnIndex];
  }

  canLocalControl(player = this.getActivePlayer()) {
    if (!player || player.isBot) return false;
    if (this.mode === 'local') return true;
    return player.socketId === this.mySocketId;
  }

  getSnapshot() {
    const starZoneKey = this.board.tiles[this.starTileId]?.zone;
    const starZoneName = this.board.zones[starZoneKey]?.name || 'Circuit';
    const baseStarCost = this._getBaseStarCost();
    const worldMeta = this.getWorldEventMeta();
    return {
      mode: this.mode,
      isHost: this.isHost,
      hostFastForward: this.hostFastForward,
      teamMode: this.teamMode,
      teamStandings: this.getTeamStandings(),
      mutators: { ...this.mutators },
      boardId: this.board.id,
      boardSize: this.boardSize || 'standard',
      boardSeed: this.board.boardSeed ?? this.boardSeed ?? null,
      tileCount: this.board.tiles.length,
      boardName: this.board.name,
      starCostBase: baseStarCost,
      shopDiscount: this._getShopDiscount(),
      worldEventBadge: worldMeta.badge,
      worldEventColor: worldMeta.color,
      worldState: { ...(this.worldState || this._initWorldState()) },
      starMarketCrash: this.starMarketCrashRounds > 0,
      bankJackpot: this.bankJackpot ?? 6,
      homestretchTwist: this.homestretchTwist || null,
      round: this.round,
      maxRounds: this.maxRounds,
      turnIndex: this.turnIndex,
      turnOrder: [...(this.turnOrder || this.players.map((p) => p.id))],
      turnOrderPos: this.turnOrderPos || 0,
      phase: this.phase,
      overdriveActive: this.overdriveActive,
      starTileId: this.starTileId,
      secondStarTileId: this.secondStarTileId ?? null,
      starZoneName,
      starDistances: this.players.map((p) => shortestDistance(this.board, p.tileId, this.starTileId)),
      remainingSteps: this.remainingSteps,
      lastDiceValue: this.lastDiceValue,
      activeRollMod: this.activeRollMod,
      usedItemThisTurn: this.usedItemThisTurn,
      usedTeamAssistThisTurn: this.usedTeamAssistThisTurn,
      partnerInfo: (() => {
        const activeP = this.getActivePlayer();
        const mate = this.getTeammate(activeP);
        if (!mate) return null;
        return {
          id: mate.id,
          name: mate.name,
          hex: mate.hex,
          flux: mate.flux,
          stars: mate.stars,
          distToStar: shortestDistance(this.board, mate.tileId, this.starTileId),
          starCost: this._getStarCost(mate)
        };
      })(),
      activePlayer: this.getActivePlayer(),
      canAct: this.canLocalControl(this.getActivePlayer()),
      players: this.players
    };
  }

  // ==================== NETWORK ACTION ROUTER ====================
  handleOnlineAction(action) {
    if (this.phase === 'IDLE') return;
    if (action.type === 'EMOTE') {
      this._showEmote(action.playerId, action.emoji);
      return;
    }
    if (this.phase === 'GAME_OVER') return;
    const sid = this.sessionId;
    if (action.type === 'HOST_FF') {
      this.setHostFastForward(Boolean(action.enabled));
    } else if (action.type === 'ULTIMATE' && this.phase === 'WAIT_ROLL' && action.playerId === this.turnIndex) {
      this._executeUltimate(sid);
    } else if (action.type === 'TEAM_ASSIST' && this.phase === 'WAIT_ROLL' && action.playerId === this.turnIndex) {
      this._executeTeamAssist(sid);
    } else if (action.type === 'USE_ITEM' && this.phase === 'WAIT_ROLL' && action.playerId === this.turnIndex) {
      this._executeUseItem(action.itemIndex, action.precisionValue, sid, action.targetPlayerId ?? null);
    } else if (action.type === 'ROLL' && this.phase === 'WAIT_ROLL' && action.playerId === this.turnIndex) {
      this._executeRoll(sid);
    } else if (action.type === 'BRANCH' && this.phase === 'WAIT_BRANCH' && this._pendingBranchResolver) {
      this._pendingBranchResolver(action.targetTileId);
    } else if (action.type === 'STAR' && this.phase === 'WAIT_STAR' && this._pendingStarResolver) {
      this._pendingStarResolver(Boolean(action.buy));
    } else if (action.type === 'SHOP' && this.phase === 'WAIT_SHOP' && this._pendingShopResolver) {
      this._pendingShopResolver({ itemId: action.itemId || null, replaceIdx: action.replaceIdx ?? null });
    } else if (action.type === 'SHRINE' && this.phase === 'WAIT_SHRINE' && this._pendingShrineResolver) {
      this._pendingShrineResolver({ mode: action.mode || 'SKIP', targetPlayerId: action.targetPlayerId ?? null });
    } else if (action.type === 'DUEL_RESULT' && this.phase === 'DUEL' && this._pendingDuelResolver) {
      this._pendingDuelResolver(Boolean(action.challengerWon));
    } else if (action.type === 'MINIGAME_SCORE' && this.phase === 'MINIGAME') {
      this._recordMinigameScore(action.playerId, action.score);
    }
  }

  requestEmote(emoji, explicitPlayerId = null) {
    if (this.phase === 'IDLE') return;
    let target = null;
    if (explicitPlayerId !== null && this.players[explicitPlayerId]) {
      target = this.players[explicitPlayerId];
    } else {
      const active = this.getActivePlayer();
      target = active && this.canLocalControl(active)
        ? active
        : this.players.find((p) => this.canLocalControl(p)) || active;
    }
    if (!target) return;
    const now = Date.now();
    this._emoteSendCooldowns = this._emoteSendCooldowns || {};
    if (now - (this._emoteSendCooldowns[target.id] || 0) < 420) return;
    this._emoteSendCooldowns[target.id] = now;
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'EMOTE', playerId: target.id, emoji });
    } else {
      this._showEmote(target.id, emoji);
    }
  }

  _showEmote(playerId, emoji) {
    const p = this.players[playerId];
    if (!p) return;
    const now = Date.now();
    this._emoteDisplayCooldowns = this._emoteDisplayCooldowns || {};
    if (now - (this._emoteDisplayCooldowns[playerId] || 0) < 320) return;
    this._emoteDisplayCooldowns[playerId] = now;
    sfx.emote(emoji);
    if (this.scene.spawnHeroEmoteBubble) {
      this.scene.spawnHeroEmoteBubble(playerId, emoji, p.hex);
    } else {
      this.scene.spawnFloatingText(p.tileId, emoji, p.hex, playerId);
    }
  }

  // Expressive non-PRNG visual reactions from AI Bots at peak Mario Party moments!
  _maybeBotEmote(player, emoji, chance = 0.72) {
    if (!player || !player.isBot || this.phase === 'IDLE') return;
    if (Math.random() > chance) return;
    this._showEmote(player.id, emoji);
  }

  // ==================== CROWD CHAOS SPECTATOR INTERVENTION ====================
  applyCrowdChaos({ power, targetId = 0, emoji = '🔥', spectatorName = 'CROWD' }) {
    if (this.phase === 'IDLE' || this.phase === 'GAME_OVER' || this.players.length === 0) return;
    const target = this.players[targetId] || this.players[0];

    if (power === 'HYPE') {
      sfx.emote();
      this.scene.spawnFloatingText(target.tileId, `${emoji} ${spectatorName}`, '#ffe600', target.id);
      this.ui.log(`📣 [CROWD] ${spectatorName} cheered ${target.name} ${emoji}!`, '#ffe600');
      return;
    }

    if (power === 'BLESS') {
      this._addFlux(target, 4, target.tileId);
      sfx.coin();
      this.scene.spawnBurst(target.tileId, 0x00ff9d, 22);
      this.ui.showBanner(`🎁 CROWD BLESSED ${target.name} (+4⚡)!`, '#00ff9d');
      this.ui.log(`🎁 [CROWD] ${spectatorName} blessed ${target.name} with +4⚡ Flux!`, '#00ff9d');
    } else if (power === 'MINE') {
      // Plant a live 3D EMP Mine 2 tiles ahead of target!
      let aheadId = target.tileId;
      for (let s = 0; s < 2; s++) {
        aheadId = this.board.tiles[aheadId]?.next?.[0] ?? aheadId;
      }
      this.tileMines.set(aheadId, -1); // Rogue crowd mine
      this.scene.syncTileMines(this.tileMines);
      sfx.minePlant();
      this.scene.spawnBurst(aheadId, 0xff2a54, 24);
      this.scene.spawnFloatingText(aheadId, '💣 CROWD MINE!', '#ff2a54');
      this.ui.showBanner(`💣 ${spectatorName} DROPPED AN EMP MINE!`, '#ff2a54');
      this.ui.log(`💣 [CROWD] ${spectatorName} planted an EMP Mine ahead of ${target.name} (tile #${aheadId})!`, '#ff2a54');
    } else if (power === 'VAULT') {
      this.bankJackpot = (this.bankJackpot || 6) + 9;
      this.scene.updateBankJackpot?.(this.bankJackpot);
      const bankTile = this.board.tiles.find((t) => t.type === 'BANK') || this.board.tiles[0];
      sfx.bankDeposit?.();
      if (bankTile) {
        this.scene.spawnBurst(bankTile.id, 0xfacc15, 34);
        this.scene.spawnShockwave(bankTile.id, '#facc15');
        this.scene.spawnFloatingText(bankTile.id, `🏦 +9⚡ SURGE (POT ${this.bankJackpot}⚡)!`, '#facc15');
      }
      this.ui.showBanner(`🏦 ${spectatorName} PUMPED THE VAULT TO ${this.bankJackpot}⚡!`, '#facc15');
      this.ui.log(`🏦 [CROWD] ${spectatorName} triggered a Vault Surge (+9⚡ → Jackpot ${this.bankJackpot}⚡)!`, '#f59e0b');
    } else if (power === 'CACHE') {
      const pool = this.board.tiles.filter((t) => t.type !== 'NEXUS' && !this.fluxCaches.has(t.id));
      if (pool.length > 0) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        this.fluxCaches.add(picked.id);
        this.scene.syncFluxCaches(this.fluxCaches);
        sfx.bonus();
        this.scene.spawnBurst(picked.id, 0xffe600, 26);
        this.scene.spawnFloatingText(picked.id, '☄️ +5⚡ CACHE!', '#ffe600');
        this.ui.showBanner(`☄️ ${spectatorName} DROPPED A +5⚡ CACHE!`, '#ffe600');
        this.ui.log(`☄️ [CROWD] ${spectatorName} dropped a Golden +5⚡ Cache on tile #${picked.id}!`, '#ffe600');
      }
    } else if (power === 'HEX') {
      if (target.hasShield) {
        target.hasShield = false;
        this.scene.updateShields(this.players);
        sfx.shieldBlock();
        this.scene.spawnFloatingText(target.tileId, '🛡️ HEX BLOCKED!', '#00e5ff', target.id);
        this.ui.log(`🛡️ ${target.name}'s Shield blocked ${spectatorName}'s Crowd Hex!`, '#00e5ff');
      } else {
        const loss = this._addFlux(target, -3, target.tileId);
        sfx.trap();
        this.scene.triggerShake(0.55, 0.4);
        this.scene.spawnShockwave(target.tileId, '#bd00ff');
        this.ui.showBanner(`🌀 ${spectatorName} HEXED ${target.name} (-${loss}⚡)!`, '#bd00ff');
        this.ui.log(`🌀 [CROWD] ${spectatorName} cast a Chaos Hex on ${target.name} (-${loss}⚡)!`, '#bd00ff');
      }
    }

    this.ui.renderState(this.getSnapshot());
  }

  requestUseUltimate() {
    if (this.phase !== 'WAIT_ROLL' || !this.canLocalControl()) return;
    const player = this.getActivePlayer();
    if (!player || player.ultCharge < 100) return;
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'ULTIMATE', playerId: this.turnIndex });
    } else {
      this._executeUltimate(this.sessionId);
    }
  }

  requestTeamAssist() {
    if (!this.teamMode || this.phase !== 'WAIT_ROLL' || this.usedTeamAssistThisTurn || !this.canLocalControl()) return;
    const player = this.getActivePlayer();
    const partner = this.getTeammate(player);
    if (!player || !partner || player.flux < 5) return;
    sfx.click();
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'TEAM_ASSIST', playerId: this.turnIndex });
    } else {
      this._executeTeamAssist(this.sessionId);
    }
  }

  requestUseItem(itemIndex, precisionValue = null, targetPlayerId = null) {
    if (this.phase !== 'WAIT_ROLL' || this.usedItemThisTurn || !this.canLocalControl()) return;
    const player = this.getActivePlayer();
    if (!player.items[itemIndex]) return;

    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'USE_ITEM', playerId: this.turnIndex, itemIndex, precisionValue, targetPlayerId });
    } else {
      this._executeUseItem(itemIndex, precisionValue, this.sessionId, targetPlayerId);
    }
  }

  requestRoll() {
    if (this.phase !== 'WAIT_ROLL' || !this.canLocalControl()) return;
    sfx.click();
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'ROLL', playerId: this.turnIndex });
    } else {
      this._executeRoll(this.sessionId);
    }
  }

  _getTollCost(fromId, toId) {
    const gate = (this.board?.tollGates || []).find((g) => g.fromId === fromId && g.toId === toId);
    return gate ? gate.cost : 0;
  }

  previewLanding(startTileId, steps = 1, firstNextId = null, forPlayerId = this.turnIndex) {
    const tiles = this.board?.tiles;
    if (!tiles || !tiles[startTileId] || steps <= 0) {
      return { badge: 'Advance', shortBadge: 'Advance', color: '#00e5ff', tileId: startTileId };
    }
    let cur = startTileId;
    let passesStar = false;
    let passesShop = false;
    let passesShrine = false;
    let hitsMine = false;
    let hitBranchAt = null;

    for (let s = 1; s <= steps; s++) {
      const t = tiles[cur];
      if (!t || !t.next?.length) break;
      let nextId;
      if (s === 1 && firstNextId != null) {
        nextId = firstNextId;
      } else if (t.next.length > 1) {
        hitBranchAt = s;
        nextId = t.next[0];
        break;
      } else {
        nextId = t.next[0];
      }
      cur = nextId;
      if (cur === this.starTileId || (this.secondStarTileId != null && cur === this.secondStarTileId)) {
        passesStar = true;
      }
      if (tiles[cur]?.type === 'SHOP') passesShop = true;
      if (tiles[cur]?.type === 'SHRINE') passesShrine = true;
      const mineOwner = this.tileMines?.get(cur);
      if (mineOwner !== undefined && mineOwner !== forPlayerId) {
        const ownerP = this.players?.[mineOwner];
        const me = this.players?.[forPlayerId];
        if (!ownerP || !me || !this._areTeammates(me, ownerP)) hitsMine = true;
      }
    }

    if (passesStar) {
      return { badge: '★ PASSES CHAOS STAR!', shortBadge: '★ STAR!', color: '#ffe600', tileId: cur };
    }
    if (hitBranchAt != null) {
      return { badge: `🔀 Crossroads (${hitBranchAt - 1} steps)`, shortBadge: '🔀 Branch', color: '#00e5ff', tileId: cur };
    }
    if (hitsMine) {
      return { badge: '💣 EMP MINE (-6⚡)!', shortBadge: '💣 MINE', color: '#ff2a54', tileId: cur };
    }

    const land = tiles[cur];
    const meta = TILE_TYPES[land?.type] || { label: 'Space', hex: '#00e5ff' };
    const duelRival = (this.players || []).find(
      (p) => p.id !== forPlayerId && p.tileId === cur && !this._areTeammates(this.players[forPlayerId], p)
    );

    if (land?.type === 'BANK') {
      const pot = this.bankJackpot || 6;
      return { badge: `🏦 VAULT JACKPOT (${pot}⚡)!`, shortBadge: `🏦 ${pot}⚡`, color: '#facc15', tileId: cur };
    }
    if (land?.type === 'LUCKY') {
      return { badge: '🍀 LUCKY WHEEL!', shortBadge: '🍀 LUCKY', color: '#22c55e', tileId: cur };
    }
    if (duelRival) {
      return { badge: `⚔️ DUEL vs ${duelRival.name}!`, shortBadge: '⚔️ DUEL', color: '#ff2a54', tileId: cur };
    }
    if (passesShrine || land?.type === 'SHRINE') {
      return { badge: '👻 PHANTOM SHRINE', shortBadge: '👻 SHRINE', color: '#a855f7', tileId: cur };
    }
    if (passesShop || land?.type === 'SHOP') {
      return { badge: '🛍️ ITEM SHOP', shortBadge: '🛍️ SHOP', color: '#00ffea', tileId: cur };
    }
    if (this.fluxCaches?.has(cur)) {
      return { badge: '☄️ +5⚡ FLUX CACHE!', shortBadge: '☄️ +5⚡', color: '#ffe600', tileId: cur };
    }
    if (land?.type === 'BONUS') {
      return { badge: '💰 TREASURE (+6⚡)', shortBadge: '💰 +6⚡', color: '#ffe600', tileId: cur };
    }
    if (land?.type === 'TRAP') {
      return { badge: '⚠️ HAZARD (-3⚡)', shortBadge: '⚠️ -3⚡', color: '#ff2a54', tileId: cur };
    }
    if (land?.type === 'CHAOS') {
      return { badge: '🌀 CHAOS CARD', shortBadge: '🌀 CHAOS', color: '#bd00ff', tileId: cur };
    }
    if (land?.type === 'BOOST') {
      return { badge: '🚀 DASH PAD (+3)', shortBadge: '🚀 DASH', color: '#00ff9d', tileId: cur };
    }
    if (land?.type === 'PORTAL') {
      return { badge: '🌀 WARP GATE', shortBadge: '🌀 WARP', color: '#ff00c8', tileId: cur };
    }
    return { badge: `${meta.short || '+3'} ${meta.label}`, shortBadge: meta.short || '+3⚡', color: meta.hex || '#00e5ff', tileId: cur };
  }

  requestBranchChoice(targetTileId) {
    if (this.phase !== 'WAIT_BRANCH' || !this.canLocalControl()) return;
    const active = this.getActivePlayer();
    const toll = this._getTollCost(active?.tileId, targetTileId);
    if (toll > 0 && (active?.flux ?? 0) < toll) {
      sfx.trap();
      this.ui.showBanner(`🔒 NEED ${toll}⚡ TO UNLOCK TOLL SHORTCUT!`, '#ff2a54');
      return;
    }
    sfx.click();
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'BRANCH', playerId: this.turnIndex, targetTileId });
    } else if (this._pendingBranchResolver) {
      this._pendingBranchResolver(targetTileId);
    }
  }

  requestBranchByKey(keyStr) {
    if (this.phase !== 'WAIT_BRANCH' || !this.canLocalControl()) return;
    const opt = this.currentBranchOptions.find((o) => o.key === keyStr);
    if (opt) this.requestBranchChoice(opt.targetId);
  }

  requestStarDecision(buy) {
    if (this.phase !== 'WAIT_STAR' || !this.canLocalControl()) return;
    sfx.click();
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'STAR', playerId: this.turnIndex, buy });
    } else if (this._pendingStarResolver) {
      this._pendingStarResolver(buy);
    }
  }

  getShrineStarCost() {
    if (this.mutators?.phantomFever) return 20;
    const econ = this.getShopEconomy();
    return Math.max(26, Math.round(35 * (econ.mult || 1)));
  }

  requestShrineDecision(mode = 'SKIP', targetPlayerId = null) {
    if (this.phase !== 'WAIT_SHRINE' || !this.canLocalControl()) return;
    sfx.click();
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'SHRINE', playerId: this.turnIndex, mode, targetPlayerId });
    } else if (this._pendingShrineResolver) {
      this._pendingShrineResolver({ mode, targetPlayerId });
    }
  }

  async _promptPhantomShrine(player, sid) {
    const rivals = this.players.filter((p) => p.id !== player.id && !this._areTeammates(player, p));
    if (rivals.length === 0) return;

    const starCost = this.getShrineStarCost();
    const starUnlocked = this.round >= 3 || this.maxRounds <= 5 || Boolean(this.mutators?.phantomFever);
    const starTargets = rivals.filter((r) => r.stars > 0);
    const canStealStar = starUnlocked && player.flux >= starCost && starTargets.length > 0;

    this.phase = 'WAIT_SHRINE';
    sfx.portal();
    this.scene.focusShopTile?.(player.tileId);
    this.ui.renderState(this.getSnapshot());

    let decision = { mode: 'SKIP', targetPlayerId: null };
    if (player.isBot) {
      if (!(await this._sleep(860, sid, 'ai'))) return;
      if (canStealStar) {
        const leader = [...starTargets].sort((a, b) => b.stars - a.stars || b.flux - a.flux)[0];
        decision = { mode: 'STAR', targetPlayerId: leader.id };
      } else {
        const richest = [...rivals].sort((a, b) => b.flux - a.flux)[0];
        decision = richest && richest.flux >= 3 ? { mode: 'FLUX', targetPlayerId: richest.id } : { mode: 'SKIP', targetPlayerId: null };
      }
    } else if (this.ui.showShrineModal) {
      this.ui.showShrineModal(player, rivals, starCost, starUnlocked, this.canLocalControl(player));
      this._armTurnTimer('WAIT_SHRINE', sid);
      decision = await new Promise((resolve) => {
        this._pendingShrineResolver = resolve;
      });
      this._clearTurnTimer();
      this._pendingShrineResolver = null;
      this.ui.hideShrineModal?.();
    }

    if (sid !== this.sessionId || !decision || decision.mode === 'SKIP') return;

    const target =
      rivals.find((r) => r.id === Number(decision.targetPlayerId)) ||
      (decision.mode === 'STAR'
        ? [...starTargets].sort((a, b) => b.stars - a.stars)[0]
        : [...rivals].sort((a, b) => b.flux - a.flux)[0]);
    if (!target) return;

    if (decision.mode === 'STAR' && canStealStar && target.stars > 0 && player.flux >= starCost) {
      player.flux -= starCost;
      if (target.hasShield) {
        target.hasShield = false;
        this.scene.updateShields(this.players);
        sfx.shieldBlock();
        this.scene.spawnFloatingText(target.tileId, '🛡️ PHANTOM BLOCKED!', '#00e5ff', target.id);
        this.ui.showBanner(`🛡️ ${target.name}'S SHIELD BLOCKED THE PHANTOM HEIST!`, '#00e5ff');
        this.ui.log(`🛡️ PHANTOM SHRINE: ${target.name}'s Shield deflected ${player.name}'s Star Heist!`, '#00e5ff');
        await this.scene.playPhantomHeistCutscene?.(player.tileId, target.id, player.id, true, true, this.hostFastForward ? 3.2 : 1.0);
        if (sid !== this.sessionId) return;
      } else {
        target.stars -= 1;
        player.stars += 1;
        player.stats.shrineHeists = (player.stats.shrineHeists || 0) + 1;
        sfx.star();
        sfx.crowdGasp?.();
        this.scene.updateLeaderCrown?.(this.players);
        this.scene.spawnFloatingText(target.tileId, '👻 -1 ★ HEIST!', '#a855f7', target.id);
        this.scene.spawnFloatingText(player.tileId, '👻 +1 ★ HEIST!', '#ffe600', player.id);
        this.ui.showBanner(`👻 PHANTOM HEIST! ${player.name} STOLE A ★ STAR FROM ${target.name}!`, '#a855f7');
        this.ui.hostSpeak?.(
          `SPOOKY ROBBERY!! ${player.name} paid ${starCost}⚡ at the Phantom Shrine and sent the ghost straight for ${target.name}'s Chaos Star!`,
          'drama',
          4000
        );
        this.ui.log(`👻 PHANTOM SHRINE: ${player.name} paid ${starCost}⚡ and stole 1 ★ Star from ${target.name}!`, '#a855f7');
        await this.scene.playPhantomHeistCutscene?.(player.tileId, target.id, player.id, true, false, this.hostFastForward ? 3.2 : 1.0);
        if (sid !== this.sessionId) return;
        this._maybeBotEmote(target, '😱', 0.85);
        this._maybeBotEmote(player, '😈', 0.75);
      }
      this.ui.renderState(this.getSnapshot());
    } else if (decision.mode === 'FLUX') {
      if (target.hasShield) {
        target.hasShield = false;
        this.scene.updateShields(this.players);
        sfx.shieldBlock();
        this.scene.spawnFloatingText(target.tileId, '🛡️ GHOST BLOCKED!', '#00e5ff', target.id);
        this.ui.log(`🛡️ PHANTOM SHRINE: ${target.name}'s Shield blocked ${player.name}'s Flux Siphon!`, '#00e5ff');
        await this.scene.playPhantomHeistCutscene?.(player.tileId, target.id, player.id, false, true, this.hostFastForward ? 3.2 : 1.0);
        if (sid !== this.sessionId) return;
      } else {
        const amt = 5 + Math.floor(this.rand() * 4); // 5-8⚡
        const stolen = this._addFlux(target, -amt, target.tileId);
        if (stolen > 0) this._addFlux(player, stolen, player.tileId);
        player.stats.shrineHeists = (player.stats.shrineHeists || 0) + 1;
        sfx.portal();
        this.scene.spawnFloatingText(player.tileId, `👻 +${stolen}⚡ SIPHONED!`, '#a855f7', player.id);
        this.ui.showBanner(`👻 PHANTOM STOLE ${stolen}⚡ FROM ${target.name}!`, '#a855f7');
        this.ui.log(`👻 PHANTOM SHRINE: ${player.name} summoned the Phantom to siphon ${stolen}⚡ from ${target.name}!`, '#a855f7');
        await this.scene.playPhantomHeistCutscene?.(player.tileId, target.id, player.id, false, false, this.hostFastForward ? 3.2 : 1.0);
        if (sid !== this.sessionId) return;
      }
      this.ui.renderState(this.getSnapshot());
    }
  }

  requestShopDecision(itemId, replaceIdx = null) {
    if (this.phase !== 'WAIT_SHOP' || !this.canLocalControl()) return;
    sfx.click();
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'SHOP', playerId: this.turnIndex, itemId, replaceIdx });
    } else if (this._pendingShopResolver) {
      this._pendingShopResolver({ itemId, replaceIdx });
    }
  }

  submitMinigameScore(playerId, score) {
    if (this.phase !== 'MINIGAME') return;
    if (this.mode === 'online' && this.sendOnlineAction) {
      this.sendOnlineAction({ type: 'MINIGAME_SCORE', playerId, score });
    } else {
      this._recordMinigameScore(playerId, score);
    }
  }

  _clearTurnTimer() {
    if (this._turnTimerInterval) {
      clearInterval(this._turnTimerInterval);
      this._turnTimerInterval = null;
    }
    if (this.turnTimerLeft !== null) {
      this.turnTimerLeft = null;
      this.ui.onTurnTimerTick?.(null);
    }
  }

  _armTurnTimer(expectedPhase, sid) {
    this._clearTurnTimer();
    const player = this.getActivePlayer();
    if (!this.turnTimerSec || this.turnTimerSec <= 0 || !player || player.isBot) return;
    let remaining = this.turnTimerSec;
    this.turnTimerLeft = remaining;
    this.ui.onTurnTimerTick?.(remaining, expectedPhase);
    let firedLocal = false;

    const triggerDefault = (viaHostFallback = false) => {
      if (sid !== this.sessionId || this.phase !== expectedPhase) return;
      const p = this.getActivePlayer();
      if (!p) return;
      const emitOrRun = (actionPayload, localFn) => {
        if (this.mode === 'online' && this.sendOnlineAction) {
          this.sendOnlineAction(actionPayload);
        } else {
          localFn();
        }
      };
      this.ui.log(`⏱️ SHOT CLOCK EXPIRED: Auto-acting for ${p.name}!`, '#f59e0b');
      if (expectedPhase === 'WAIT_ROLL') {
        emitOrRun({ type: 'ROLL', playerId: this.turnIndex }, () => this._executeRoll(sid));
      } else if (expectedPhase === 'WAIT_BRANCH') {
        const curTile = this.board.tiles[p.tileId];
        const fallbackId = this._chooseBotBranch(p, curTile?.next || [0]);
        emitOrRun({ type: 'BRANCH', playerId: this.turnIndex, targetTileId: fallbackId }, () => this._pendingBranchResolver?.(fallbackId));
      } else if (expectedPhase === 'WAIT_STAR') {
        const buy = p.flux >= this._getStarCost(p);
        emitOrRun({ type: 'STAR', playerId: this.turnIndex, buy }, () => this._pendingStarResolver?.(buy));
      } else if (expectedPhase === 'WAIT_SHOP') {
        emitOrRun({ type: 'SHOP', playerId: this.turnIndex, itemId: null, replaceIdx: null }, () => this._pendingShopResolver?.({ itemId: null, replaceIdx: null }));
      } else if (expectedPhase === 'WAIT_SHRINE') {
        emitOrRun({ type: 'SHRINE', playerId: this.turnIndex, mode: 'SKIP', targetPlayerId: null }, () => this._pendingShrineResolver?.({ mode: 'SKIP', targetPlayerId: null }));
      }
      if (viaHostFallback) this._clearTurnTimer();
    };

    this._turnTimerInterval = setInterval(() => {
      if (sid !== this.sessionId || this.phase !== expectedPhase) {
        this._clearTurnTimer();
        return;
      }
      remaining -= 1;
      this.turnTimerLeft = Math.max(0, remaining);
      this.ui.onTurnTimerTick?.(this.turnTimerLeft, expectedPhase);
      if (remaining > 0 && remaining <= 5 && this.canLocalControl()) {
        sfx.diceTick();
      }
      if (remaining <= 0 && !firedLocal && this.canLocalControl()) {
        firedLocal = true;
        this._clearTurnTimer();
        triggerDefault(false);
      } else if (remaining <= -2 && this.isHost) {
        // Host failsafe if the remote active player tab-suspended or lagged out!
        triggerDefault(true);
      }
    }, 1000);
  }

  // ==================== TURN & TACTICAL ITEM EXECUTION ====================
  _beginTurn(sid) {
    if (sid !== this.sessionId) return;
    this._clearTurnTimer();
    const player = this.getActivePlayer();
    this._chargeUlt(player, 25);
    if (player.shape === 'overlord') {
      this._addFlux(player, 2, player.tileId);
      this.scene.spawnFloatingText?.(player.tileId, '👑 +2⚡ MIDAS!', '#facc15', player.id);
      this.ui.log(`👑 MIDAS TOUCH: ${player.name} collected +2⚡ royal turn interest!`, '#facc15');
    }
    this.phase = 'WAIT_ROLL';
    this.remainingSteps = 0;
    this.lastDiceValue = null;
    this.activeRollMod = null;
    this.usedItemThisTurn = false;
    this.usedTeamAssistThisTurn = false;
    this.usedPassHighFiveThisTurn = false;

    this.scene.setActivePlayer(this.turnIndex);
    this.scene.setStepBadge?.(null, 0);
    this.scene.setWaitingDice?.(this.turnIndex, true, Boolean(this.mutators?.alwaysDual));
    this.scene.highlightBranches([]);
    if (this.round > 1 || this.turnOrderPos > 0) {
      this.ui.showBanner(`🎯 ${player.name}'S TURN!`, player.hex);
    }
    this._saveCheckpoint();
    this.ui.renderState(this.getSnapshot());

    if (player.isBot) this._scheduleBotTurn(sid);
    else this._armTurnTimer('WAIT_ROLL', sid);
  }

  async _executeTeamAssist(sid) {
    if (!this.teamMode || this.phase !== 'WAIT_ROLL' || this.usedTeamAssistThisTurn) return;
    const player = this.getActivePlayer();
    const partner = this.getTeammate(player);
    if (!player || !partner || player.flux < 5) return;

    this.usedTeamAssistThisTurn = true;
    const transfer = this._addFlux(player, -5, player.tileId);
    if (transfer > 0) this._addFlux(partner, transfer, partner.tileId);
    this._chargeUlt(player, 5);
    this._chargeUlt(partner, 5);
    sfx.bonus();
    this.scene.spawnFloatingText(player.tileId, `🤝 -${transfer}⚡ ASSIST`, '#00ff9d', player.id);
    this.scene.spawnFloatingText(partner.tileId, `🤝 +${transfer}⚡ FROM ${player.name}!`, '#00ff9d', partner.id);
    this.ui.showBanner(`🤝 TEAM ASSIST! ${player.name} SENT ${transfer}⚡ TO ${partner.name}! (+5% ULT)`, '#00ff9d');
    this.ui.log(`🤝 PARTNER ASSIST: ${player.name} transferred ${transfer}⚡ to ${partner.name} (+5% Ult each)!`, '#00ff9d');
    this.ui.renderState(this.getSnapshot());
    if (this.scene.playSiphonBeamCutscene) {
      await this.scene.playSiphonBeamCutscene(player.id, partner.id, '#00ff9d', false, this.hostFastForward ? 3.2 : 1.0);
      if (sid !== this.sessionId) return;
    }
  }

  async _executeUltimate(sid) {
    if (this.phase !== 'WAIT_ROLL') return;
    const player = this.getActivePlayer();
    if (!player || player.ultCharge < 100) return;

    player.ultCharge = 0;
    player.stats.chaosAndItems += 1;
    sfx.ultimateBurst();
    sfx.announce(`${player.name} unleashes ${player.ultName}!`);
    this.ui.showBanner(`${player.ultIcon} ${player.name}: ${player.ultName}!`, player.hex);
    this.ui.log(`ULTIMATE [${player.ultName}]: ${player.name} unleashed their signature ability!`, player.hex);
    this.ui.renderState(this.getSnapshot());
    if (this.scene.playUltimateCutscene) {
      await this.scene.playUltimateCutscene(player.id, player.hex, this.hostFastForward ? 3.2 : 1.0);
      if (sid !== this.sessionId) return;
    } else {
      this.scene.spawnShockwave(player.tileId, player.hex);
      this.scene.spawnBurst(player.tileId, player.color, 36);
      this.scene.triggerShake(0.5, 0.38);
    }

    if (player.shape === 'valkyrie') {
      // SOLAR NOVA: +4⚡ and rocket forward +5 spaces before rolling!
      this._addFlux(player, 4, player.tileId);
      if (!(await this._sleep(500, sid))) return;
      await this._moveSteps(player, 5, sid, 1);
      if (sid !== this.sessionId) return;
      this.phase = 'WAIT_ROLL';
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'sentinel') {
      // AEGIS OVERLOAD: Gain Shield, clear all EMP mines, siphon +3⚡ from every rival!
      player.hasShield = true;
      this.scene.updateShields(this.players);
      this.tileMines.clear();
      this.scene.syncTileMines(this.tileMines);
      let gained = 0;
      this.players.forEach((other) => {
        if (other.id === player.id || this._areTeammates(player, other)) return;
        gained += this._addFlux(other, -3, other.tileId);
      });
      if (gained > 0) this._addFlux(player, gained, player.tileId);
      this.ui.log(`${player.name} purged all EMP mines & siphoned ${gained}⚡ total!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'classic_cube') {
      // MULTIVERSE OVERCLOCK (v1.0 Throwback): +6⚡, arms Dual Dice 2d6, and rockets +3 spaces!
      this._addFlux(player, 6, player.tileId);
      this.activeRollMod = { type: 'DUAL' };
      this.ui.log(`🧊 ${player.name} overclocked! +6⚡, Dual Dice armed & dashing +3 spaces!`, player.hex);
      if (!(await this._sleep(460, sid))) return;
      await this._moveSteps(player, 3, sid, 1);
      if (sid !== this.sessionId) return;
      this.phase = 'WAIT_ROLL';
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'striker') {
      // FLUX JACKPOT: +12⚡ + free Dual Dice!
      this._addFlux(player, 12, player.tileId);
      this.scene.spawnFluxOrbs?.(player.tileId, 12);
      if (player.items.length < MAX_ITEMS) player.items.push('DUAL_DICE');
      this.ui.log(`${player.name} surged +12⚡ & received a free Dual Dice!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'titan') {
      // 🌋 SEISMIC VAULT: +6⚡, free EMP Mine on tile, & shakes +3⚡ from every rival into Vault Bank!
      this._addFlux(player, 6, player.tileId);
      const curTile = this.board.tiles[player.tileId];
      if (curTile && curTile.type !== 'NEXUS') {
        this.tileMines.set(player.tileId, player.id);
        this.scene.syncTileMines(this.tileMines);
      }
      let shaken = 0;
      this.players.forEach((other) => {
        if (other.id === player.id || this._areTeammates(player, other)) return;
        shaken += this._addFlux(other, -3, other.tileId);
      });
      if (shaken > 0) {
        this.bankJackpot = (this.bankJackpot || 6) + shaken;
        this.scene.updateBankJackpot?.(this.bankJackpot);
        sfx.bankDeposit?.();
      }
      this.ui.log(`🌋 SEISMIC VAULT: ${player.name} gained +6⚡, armed an EMP Mine & shook ${shaken}⚡ into the Vault (${this.bankJackpot}⚡)!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'astro') {
      // 🚀 HYPER-TURBO: +4⚡ & arms Triple Rocket (3d6 · 3–18 spaces!)
      this._addFlux(player, 4, player.tileId);
      this.activeRollMod = { type: 'TRIPLE' };
      this.scene.setWaitingDice?.(this.turnIndex, true, true);
      this.ui.log(`🚀 HYPER-TURBO: ${player.name} gained +4⚡ & armed Triple Rocket (3d6)!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'jester') {
      // 🃏 WILD JACKPOT: +5⚡, free random Tactical Item (+6⚡ if full) & swipe 2⚡ from the #1 rival leader!
      this._addFlux(player, 5, player.tileId);
      this.scene.spawnFluxOrbs?.(player.tileId, 8);
      this.scene.spawnConfetti3D?.(player.tileId, 34);
      let lootNote = '';
      if (player.items.length < MAX_ITEMS) {
        const drop = this._pickRandomDropItem();
        player.items.push(drop.id);
        lootNote = `drew ${drop.icon} ${drop.name}`;
      } else {
        this._addFlux(player, 6, player.tileId);
        lootNote = '+6⚡ pack-overflow';
      }
      const rivals = this.players.filter((other) => other.id !== player.id && !this._areTeammates(player, other));
      rivals.sort((a, b) => b.stars - a.stars || b.flux - a.flux);
      const leader = rivals[0];
      let swiped = 0;
      if (leader) {
        swiped = this._addFlux(leader, -2, leader.tileId);
        if (swiped > 0) this._addFlux(player, swiped, player.tileId);
      }
      const swipeNote = leader && swiped > 0 ? ` & swiped ${swiped}⚡ from ${leader.name}` : '';
      this.ui.log(`🃏 WILD JACKPOT: ${player.name} gained +5⚡, ${lootNote}${swipeNote}!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'samurai') {
      // ⚔️ CRIMSON SLASH: +6⚡, activates Aegis Shield & blade-dashes +4 spaces forward!
      this._addFlux(player, 6, player.tileId);
      player.hasShield = true;
      this.scene.updateShields(this.players);
      this.scene.spawnShockwave(player.tileId, '#ef4444');
      this.ui.log(`⚔️ CRIMSON SLASH: ${player.name} gained +6⚡, Aegis Shield & dashed +4 spaces!`, player.hex);
      if (!(await this._sleep(440, sid))) return;
      await this._moveSteps(player, 4, sid, 1);
      if (sid !== this.sessionId) return;
      this.phase = 'WAIT_ROLL';
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'mage') {
      // 🔮 TIME WARP: +7⚡, arms Dual Dice (2d6) & drops a free +5⚡ Flux Cache on the board!
      this._addFlux(player, 7, player.tileId);
      this.activeRollMod = { type: 'DUAL' };
      this.scene.setWaitingDice?.(this.turnIndex, true, true);
      const openTiles = this.board.tiles.filter((t) => t.type !== 'NEXUS' && t.id !== player.tileId && !this.fluxCaches.has(t.id));
      if (openTiles.length > 0) {
        const dropTile = openTiles[Math.floor(this.rand() * openTiles.length)];
        this.fluxCaches.add(dropTile.id);
        this.scene.syncFluxCaches(this.fluxCaches);
      }
      this.scene.spawnFluxOrbs?.(player.tileId, 10);
      this.ui.log(`🔮 TIME WARP: ${player.name} gained +7⚡, armed Dual Dice & conjured a +5⚡ Flux Cache!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'rex') {
      // 🦖 KAIJU ROAR: Shakes 4⚡ from EVERY rival into your pocket & plants an EMP Mine!
      const curTile = this.board.tiles[player.tileId];
      if (curTile && curTile.type !== 'NEXUS') {
        this.tileMines.set(player.tileId, player.id);
        this.scene.syncTileMines(this.tileMines);
      }
      let stolen = 0;
      this.players.forEach((other) => {
        if (other.id === player.id || this._areTeammates(player, other)) return;
        stolen += this._addFlux(other, -4, other.tileId);
      });
      if (stolen > 0) this._addFlux(player, stolen, player.tileId);
      this.scene.triggerShake(0.65, 0.45);
      this.scene.spawnShockwave(player.tileId, '#22c55e');
      this.ui.log(`🦖 KAIJU ROAR: ${player.name} shook ${stolen}⚡ straight from rivals & planted an EMP Mine!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    } else if (player.shape === 'overlord') {
      // ☀️ SUPERNOVA CROWN: +10⚡, activates 10⚡ VIP Star Discount & rockets +3 spaces forward!
      this._addFlux(player, 10, player.tileId);
      player.starDiscount = true;
      this.scene.spawnConfetti3D?.(player.tileId, 42);
      this.ui.log(`☀️ SUPERNOVA CROWN: ${player.name} surged +10⚡, unlocked 10⚡ VIP Star Discount & rocketed +3 spaces!`, player.hex);
      if (!(await this._sleep(460, sid))) return;
      await this._moveSteps(player, 3, sid, 1);
      if (sid !== this.sessionId) return;
      this.phase = 'WAIT_ROLL';
      this.ui.renderState(this.getSnapshot());
    } else {
      // DIMENSIONAL BLINK: Teleport 2 tiles behind the Chaos Star!
      let targetTile = 0;
      let bestScore = Infinity;
      this.board.tiles.forEach((t) => {
        const d = shortestDistance(this.board, t.id, this.starTileId);
        if (d >= 1 && d <= 3 && d < bestScore) {
          bestScore = d;
          targetTile = t.id;
        }
      });
      player.tileId = targetTile;
      sfx.portal();
      await this.scene.teleportPlayer(player.id, targetTile);
      if (sid !== this.sessionId) return;
      this.scene.syncAllPositions(this.players);
      this.scene.spawnShockwave(targetTile, player.hex);
      this.ui.log(`${player.name} blinked ${bestScore} step(s) away from the Chaos Star!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    }
  }

  async _scheduleBotTurn(sid) {
    if (!(await this._sleep(1050, sid, 'ai'))) return;
    if (this.phase !== 'WAIT_ROLL') return;

    const bot = this.getActivePlayer();
    // Smart AI unleashes Ultimate immediately when charged to 100%!
    if (bot.ultCharge >= 100) {
      await this._executeUltimate(sid);
      if (sid !== this.sessionId || !(await this._sleep(880, sid, 'ai'))) return;
    }

    // Smart 2v2 Bot Team Assist: transfer 5⚡ to partner if they're near the Chaos Star and short on Flux!
    if (this.teamMode && this.phase === 'WAIT_ROLL' && !this.usedTeamAssistThisTurn && bot.flux >= 5) {
      const partner = this.getTeammate(bot);
      if (partner) {
        const myDist = shortestDistance(this.board, bot.tileId, this.starTileId);
        const mateDist = shortestDistance(this.board, partner.tileId, this.starTileId);
        const mateCost = this._getStarCost(partner);
        const mateNeedsAssist = mateDist <= 6 && partner.flux < mateCost && partner.flux + 5 >= mateCost;
        const canSpare = bot.flux >= 10 || myDist > mateDist + 2;
        if (mateNeedsAssist && canSpare) {
          await this._executeTeamAssist(sid);
          if (sid !== this.sessionId || this.phase !== 'WAIT_ROLL') return;
          if (!(await this._sleep(500, sid, 'ai'))) return;
        }
      }
    }
    if (bot.items.length > 0 && !this.usedItemThisTurn) {
      const distToStar = shortestDistance(this.board, bot.tileId, this.starTileId);
      const starCost = this._getStarCost(bot);

      const precIdx = bot.items.indexOf('PRECISION_DIE');
      const dualIdx = bot.items.indexOf('DUAL_DICE');
      const tripleIdx = bot.items.indexOf('TRIPLE_TURBO');
      const shieldIdx = bot.items.indexOf('NEON_SHIELD');
      const mineIdx = bot.items.indexOf('EMP_MINE');
      const siphonIdx = bot.items.indexOf('FLUX_SIPHON');
      const magnetIdx = bot.items.indexOf('VAULT_MAGNET');
      const cryoIdx = bot.items.indexOf('CRYO_SHACKLE');
      const cannonIdx = bot.items.indexOf('PLASMA_CANNON');
      const starWarpIdx = bot.items.indexOf('STAR_WARP');
      const whistleIdx = bot.items.indexOf('STAR_WHISTLE');
      const plunderIdx = bot.items.indexOf('PLUNDER_GLOVE');
      const swapIdx = bot.items.indexOf('WARP_SWAP');
      const clawIdx = bot.items.indexOf('PHANTOM_CLAW');
      const rivalHasStar = this.players.some((p) => p.id !== bot.id && !this._areTeammates(bot, p) && p.stars > 0);
      const rivalAboutToBuyStar = this.players.some(
        (p) => p.id !== bot.id && !this._areTeammates(bot, p) && shortestDistance(this.board, p.tileId, this.starTileId) <= 4 && p.flux >= this._getStarCost(p)
      );
      const rivalHasItem = this.players.some((p) => p.id !== bot.id && !this._areTeammates(bot, p) && p.items.length > 0);

      if (clawIdx !== -1 && rivalHasStar) {
        await this._executeUseItem(clawIdx, null, sid);
      } else if (whistleIdx !== -1 && rivalAboutToBuyStar && distToStar > 4) {
        await this._executeUseItem(whistleIdx, null, sid);
      } else if (starWarpIdx !== -1 && distToStar > 6 && bot.flux >= starCost - 3) {
        await this._executeUseItem(starWarpIdx, null, sid);
      } else if (precIdx !== -1 && distToStar >= 1 && distToStar <= 6 && bot.flux >= starCost) {
        await this._executeUseItem(precIdx, distToStar, sid);
      } else if (plunderIdx !== -1 && rivalHasItem && bot.items.length <= MAX_ITEMS) {
        await this._executeUseItem(plunderIdx, null, sid);
      } else if (cannonIdx !== -1 && this.rand() < 0.78) {
        await this._executeUseItem(cannonIdx, null, sid);
      } else if (cryoIdx !== -1 && this.rand() < 0.72) {
        await this._executeUseItem(cryoIdx, null, sid);
      } else if (magnetIdx !== -1) {
        await this._executeUseItem(magnetIdx, null, sid);
      } else if (shieldIdx !== -1 && !bot.hasShield) {
        await this._executeUseItem(shieldIdx, null, sid);
      } else if (siphonIdx !== -1 && bot.flux < starCost) {
        await this._executeUseItem(siphonIdx, null, sid);
      } else if (swapIdx !== -1 && distToStar > 9) {
        await this._executeUseItem(swapIdx, null, sid);
      } else if (tripleIdx !== -1 && distToStar >= 8) {
        await this._executeUseItem(tripleIdx, null, sid);
      } else if (mineIdx !== -1 && this.board.tiles[bot.tileId].type !== 'NEXUS' && !this.tileMines.has(bot.tileId)) {
        await this._executeUseItem(mineIdx, null, sid);
      } else if (dualIdx !== -1 && distToStar >= 6 && this.rand() < 0.7) {
        await this._executeUseItem(dualIdx, null, sid);
      }
      if (!(await this._sleep(850, sid, 'ai'))) return;
    }

    if (this.phase === 'WAIT_ROLL') this._executeRoll(sid);
  }

  async _executeUseItem(itemIndex, precisionValue, sid, targetPlayerId = null) {
    if (this.phase !== 'WAIT_ROLL' || this.usedItemThisTurn) return;
    const player = this.getActivePlayer();
    const itemId = player.items[itemIndex];
    const item = ITEMS[itemId];
    if (!item) return;

    const pickTarget = (rivals) => {
      if (targetPlayerId != null) {
        const chosen = rivals.find((r) => r.id === Number(targetPlayerId));
        if (chosen) return chosen;
      }
      return rivals[0] || null;
    };

    player.items.splice(itemIndex, 1);
    player.stats.chaosAndItems += 1;
    this.usedItemThisTurn = true;
    sfx.itemUse();
    if (player.shape === 'mage') {
      this._addFlux(player, 3, player.tileId);
      this._chargeUlt(player, 15);
      this.scene.spawnFloatingText?.(player.tileId, '🧙 +3⚡ ARCANE!', '#c084fc', player.id);
      this.ui.log(`🧙 ARCANE CONDUIT: ${player.name} refunded +3⚡ & +15% Ult!`, '#c084fc');
    }

    switch (itemId) {
      case 'DUAL_DICE':
        this.activeRollMod = { type: 'DUAL' };
        this.scene.setWaitingDice?.(player.id, true, true);
        this.scene.spawnFloatingText(player.tileId, '🎲 2× DICE!', '#00e5ff', player.id);
        this.ui.showBanner(`${player.name}: DUAL DICE ARMED!`, '#00e5ff');
        this.ui.log(`${player.name} armed Dual Dice (2d6 roll)!`, '#00e5ff');
        break;

      case 'TRIPLE_TURBO':
        this.activeRollMod = { type: 'TRIPLE' };
        this.scene.setWaitingDice?.(player.id, true, true);
        sfx.boost();
        this.scene.spawnBurst(player.tileId, 0x00ffea, 24);
        this.scene.spawnFloatingText(player.tileId, '🚀 3× ROCKET DICE!', '#00ffea', player.id);
        this.ui.showBanner(`${player.name}: TRIPLE ROCKET (3d6)!`, '#00ffea');
        this.ui.log(`🚀 ${player.name} ignited Triple Rocket (3d6 — 3 to 18 spaces)!`, '#00ffea');
        break;

      case 'NEON_SHIELD':
        if (player.hasShield) {
          this._addFlux(player, 5, player.tileId);
          this.ui.log(`🛡️ ${player.name} already had a Shield — overcharged for +5⚡ Flux!`, '#38bdf8');
        } else {
          player.hasShield = true;
          this.scene.updateShields(this.players);
          sfx.bonus();
          this.scene.spawnBurst(player.tileId, 0x38bdf8, 22);
          this.scene.spawnFloatingText(player.tileId, '🛡️ SHIELD UP!', '#38bdf8', player.id);
          this.ui.showBanner(`🛡️ ${player.name}: AEGIS SHIELD ACTIVATED!`, '#38bdf8');
          this.ui.log(`🛡️ ${player.name} raised an Aegis Shield (blocks Traps, Mines, Weapons & Star Heists)!`, '#38bdf8');
        }
        break;

      case 'PRECISION_DIE': {
        const val = Math.max(1, Math.min(6, Number(precisionValue) || 6));
        this.activeRollMod = { type: 'PRECISION', value: val };
        this.scene.spawnFloatingText(player.tileId, `🎯 LOCKED ${val}!`, '#ffe600', player.id);
        this.ui.showBanner(`${player.name}: PRECISION RIG → ${val}`, '#ffe600');
        this.ui.log(`${player.name} hacked the die to roll an exact ${val}!`, '#ffe600');
        break;
      }

      case 'EMP_MINE':
        this.tileMines.set(player.tileId, player.id);
        this.scene.syncTileMines(this.tileMines);
        sfx.minePlant();
        this.scene.spawnBurst(player.tileId, 0xff2a54, 18);
        this.scene.spawnFloatingText(player.tileId, '💣 MINE ARMED', '#ff2a54', player.id);
        this.ui.log(`${player.name} planted a 3D EMP Mine on tile #${player.tileId}!`, '#ff2a54');
        break;

      case 'VAULT_MAGNET': {
        const amt = this.overdriveActive || this.mutators?.highRoller ? 4 : 3;
        let total = 0;
        this.players.forEach((other) => {
          if (other.id === player.id || this._areTeammates(player, other)) return;
          if (other.hasShield) {
            other.hasShield = false;
            this.scene.updateShields(this.players);
            this.scene.spawnFloatingText(other.tileId, '🛡️ BLOCKED!', '#00e5ff', other.id);
          } else {
            total += this._addFlux(other, -amt, other.tileId);
          }
        });
        if (total > 0) this._addFlux(player, total, player.tileId);
        sfx.bonus();
        this.scene.spawnFluxOrbs?.(player.tileId, Math.min(14, Math.max(6, total)));
        this.scene.spawnShockwave(player.tileId, '#facc15');
        this.ui.showBanner(`💰 VAULT MAGNET: ${player.name} PULLED +${total}⚡!`, '#facc15');
        this.ui.log(`💰 ${player.name} activated Vault Magnet and drained ${total}⚡ total from rivals!`, '#facc15');
        break;
      }

      case 'FLUX_SIPHON': {
        const rivals = this.players
          .filter((p) => p.id !== player.id && !this._areTeammates(player, p))
          .sort((a, b) => b.flux - a.flux);
        const target = pickTarget(rivals);
        if (!target) break;
        if (target.hasShield) {
          target.hasShield = false;
          this.scene.updateShields(this.players);
          sfx.shieldBlock();
          this.scene.spawnFloatingText(target.tileId, '🛡️ BLOCKED!', '#00e5ff', target.id);
          this.ui.log(`${target.name}'s Shield blocked ${player.name}'s Flux Siphon!`, '#00e5ff');
        } else {
          const stolen = this._addFlux(target, -6, target.tileId);
          if (stolen > 0) this._addFlux(player, stolen, player.tileId);
          this.scene.triggerShake(0.32, 0.25);
          this.ui.log(`${player.name} siphoned ${stolen}⚡ Flux from ${target.name}!`, '#00ff9d');
          await this.scene.playSiphonBeamCutscene?.(target.id, player.id, '#00ff9d', false, this.hostFastForward ? 3.2 : 1.0);
          if (sid !== this.sessionId) return;
        }
        break;
      }

      case 'CRYO_SHACKLE': {
        const rivals = this.players
          .filter((p) => p.id !== player.id && !this._areTeammates(player, p))
          .sort(
            (a, b) =>
              shortestDistance(this.board, a.tileId, this.starTileId) -
              shortestDistance(this.board, b.tileId, this.starTileId)
          );
        const target = pickTarget(rivals);
        if (!target) break;
        if (target.hasShield) {
          target.hasShield = false;
          this.scene.updateShields(this.players);
          sfx.shieldBlock();
          this.scene.spawnFloatingText(target.tileId, '🛡️ ICE BLOCKED!', '#00e5ff', target.id);
          this.ui.log(`🛡️ ${target.name}'s Shield blocked ${player.name}'s Cryo Shackle!`, '#00e5ff');
        } else {
          target.frozenTurns = 1;
          this.scene.updateShields(this.players);
          sfx.freeze?.();
          this.scene.spawnBurst(target.tileId, 0x7dd3fc, 28);
          this.scene.spawnShockwave(target.tileId, '#7dd3fc');
          this.scene.spawnFloatingText(target.tileId, '❄️ FROZEN (MAX 3)!', '#7dd3fc', target.id);
          this.ui.showBanner(`❄️ ${player.name} FROZE ${target.name}'S NEXT ROLL!`, '#7dd3fc');
          this.ui.log(`❄️ CRYO SHACKLE: ${player.name} froze ${target.name} — their next roll is halved (max 3)!`, '#7dd3fc');
          await this.scene.playSiphonBeamCutscene?.(player.id, target.id, '#7dd3fc', false, this.hostFastForward ? 3.2 : 1.0);
          if (sid !== this.sessionId) return;
        }
        break;
      }

      case 'PLASMA_CANNON': {
        const rivals = this.players
          .filter((p) => p.id !== player.id && !this._areTeammates(player, p))
          .sort((a, b) => b.stars - a.stars || b.flux - a.flux);
        const target = pickTarget(rivals);
        if (!target) break;
        if (target.hasShield) {
          target.hasShield = false;
          this.scene.updateShields(this.players);
          sfx.shieldBlock();
          this.scene.spawnBurst(target.tileId, 0x00e5ff, 26);
          this.scene.spawnFloatingText(target.tileId, '🛡️ BLAST BLOCKED!', '#00e5ff', target.id);
          this.ui.showBanner(`🛡️ ${target.name}'S SHIELD DEFLECTED PLASMA CANNON!`, '#00e5ff');
          this.ui.log(`🛡️ ${target.name}'s Shield deflected ${player.name}'s Plasma Cannon!`, '#00e5ff');
        } else {
          const loss = this._addFlux(target, -8, target.tileId);
          const knockTile = this._findPrevTile(this._findPrevTile(target.tileId));
          target.tileId = knockTile;
          sfx.missileLaunch?.();
          this.scene.spawnFloatingText(target.tileId, `🔫 -${loss}⚡ & -2 TILES!`, '#ff5e00', target.id);
          this.ui.showBanner(`🔫 PLASMA CANNON BLASTED ${target.name} (-${loss}⚡ & -2 SPACES)!`, '#ff5e00');
          this.ui.log(`🔫 PLASMA CANNON: ${player.name} blasted ${target.name} for -${loss}⚡ Flux & knocked them back 2 tiles!`, '#ff5e00');
          if (this.scene.playPlasmaMissileCutscene) {
            await this.scene.playPlasmaMissileCutscene(player.id, target.id, knockTile, this.hostFastForward ? 3.2 : 1.0);
            sfx.missileImpact?.();
          } else {
            sfx.missileImpact?.();
            this.scene.triggerShake(0.6, 0.42);
            this.scene.spawnBurst(target.tileId, 0xff5e00, 34);
          }
          if (sid !== this.sessionId) return;
          this.scene.syncAllPositions(this.players);
        }
        break;
      }

      case 'STAR_WHISTLE': {
        const oldStar = this.starTileId;
        const newStar = this._pickNextStarTile(oldStar);
        this.starTileId = newStar;
        sfx.portal();
        sfx.star();
        this.scene.spawnShockwave(oldStar, '#ff9f1c');
        this.scene.spawnBurst(oldStar, 0xff9f1c, 28);
        this.scene.setStarTile(this.starTileId);
        this.scene.scoutTile3D?.(this.starTileId, '#ff9f1c', 2300);
        const newZone = this.board.zones[this.board.tiles[this.starTileId]?.zone]?.name || 'a new zone';
        this.ui.showBanner(`📯 STAR WHISTLE! CHAOS STAR WARPED TO ${newZone.toUpperCase()}!`, '#ff9f1c');
        this.ui.hostSpeak?.(
          `SAVAGE PLAY!! ${player.name} blew the Star Whistle and relocated the Chaos Star across the map to ${newZone}!`,
          'drama',
          3600
        );
        this.ui.log(`📯 STAR WHISTLE: ${player.name} relocated the Chaos Star to ${newZone}!`, '#ff9f1c');
        this.ui.renderState(this.getSnapshot());
        if (!(await this._sleep(950, sid))) return;
        break;
      }

      case 'PLUNDER_GLOVE': {
        const rivals = this.players
          .filter((p) => p.id !== player.id && !this._areTeammates(player, p))
          .sort((a, b) => {
            const bestA = Math.max(0, ...a.items.map((id) => ITEMS[id]?.cost || 0));
            const bestB = Math.max(0, ...b.items.map((id) => ITEMS[id]?.cost || 0));
            return bestB - bestA || b.items.length - a.items.length || b.flux - a.flux;
          });
        const target = pickTarget(rivals);
        if (!target) break;
        if (target.hasShield) {
          target.hasShield = false;
          this.scene.updateShields(this.players);
          sfx.shieldBlock();
          this.scene.spawnBurst(target.tileId, 0x00e5ff, 26);
          this.scene.spawnFloatingText(target.tileId, '🛡️ PLUNDER BLOCKED!', '#00e5ff', target.id);
          this.ui.showBanner(`🛡️ ${target.name}'S SHIELD BLOCKED PLUNDER GLOVE!`, '#00e5ff');
          this.ui.log(`🛡️ ${target.name}'s Shield blocked ${player.name}'s Plunder Glove!`, '#00e5ff');
        } else if (target.items.length > 0) {
          // Steal the target's highest-value tactical item!
          let bestIdx = 0;
          let bestCost = -1;
          target.items.forEach((id, idx) => {
            const c = ITEMS[id]?.cost || 0;
            if (c > bestCost) { bestCost = c; bestIdx = idx; }
          });
          const [stolenId] = target.items.splice(bestIdx, 1);
          const stolenMeta = ITEMS[stolenId];
          if (player.items.length < MAX_ITEMS) player.items.push(stolenId);
          sfx.bonus();
          this.scene.spawnFloatingText(target.tileId, `🧤 LOST ${stolenMeta?.icon || '📦'}!`, '#ec4899', target.id);
          this.scene.spawnFloatingText(player.tileId, `🧤 STOLE ${stolenMeta?.icon || '📦'}!`, '#ec4899', player.id);
          this.ui.showBanner(`🧤 PLUNDER! ${player.name} STOLE ${target.name}'S ${stolenMeta?.name?.toUpperCase() || 'ITEM'}!`, '#ec4899');
          this.ui.log(`🧤 PLUNDER GLOVE: ${player.name} snatched ${stolenMeta?.icon || ''} ${stolenMeta?.name || stolenId} from ${target.name}!`, '#ec4899');
          await this.scene.playSiphonBeamCutscene?.(target.id, player.id, '#ec4899', false, this.hostFastForward ? 3.2 : 1.0);
          if (sid !== this.sessionId) return;
        } else {
          const stolen = this._addFlux(target, -6, target.tileId);
          if (stolen > 0) this._addFlux(player, stolen, player.tileId);
          sfx.coin();
          this.ui.showBanner(`🧤 ${target.name} HAD NO ITEMS — SIPHONED ${stolen}⚡!`, '#ec4899');
          this.ui.log(`🧤 PLUNDER GLOVE: ${target.name}'s bag was empty, so ${player.name} siphoned ${stolen}⚡ instead!`, '#ec4899');
          await this.scene.playSiphonBeamCutscene?.(target.id, player.id, '#ec4899', false, this.hostFastForward ? 3.2 : 1.0);
          if (sid !== this.sessionId) return;
        }
        break;
      }

      case 'STAR_WARP': {
        let targetTile = 0;
        let bestScore = Infinity;
        this.board.tiles.forEach((t) => {
          const d = shortestDistance(this.board, t.id, this.starTileId);
          if (d >= 2 && d <= 4 && d < bestScore) {
            bestScore = d;
            targetTile = t.id;
          }
        });
        player.tileId = targetTile;
        sfx.portal();
        this.scene.triggerShake(0.35, 0.28);
        this.ui.showBanner(`🌟 ${player.name} WARPED RIGHT BEHIND THE STAR!`, '#ffe600');
        this.ui.log(`🌟 STAR WARP PIPE: ${player.name} warped ${bestScore} space(s) behind the Chaos Star!`, '#ffe600');
        await this.scene.teleportPlayer(player.id, targetTile);
        if (sid !== this.sessionId) return;
        this.scene.syncAllPositions(this.players);
        this.scene.spawnShockwave(targetTile, '#ffe600');
        break;
      }

      case 'WARP_SWAP': {
        const rivals = this.players
          .filter((p) => p.id !== player.id && !this._areTeammates(player, p))
          .sort(
            (a, b) =>
              shortestDistance(this.board, a.tileId, this.starTileId) -
              shortestDistance(this.board, b.tileId, this.starTileId)
          );
        const target = pickTarget(rivals);
        if (!target) break;
        const tmp = player.tileId;
        player.tileId = target.tileId;
        target.tileId = tmp;
        sfx.portal();
        this.scene.triggerShake(0.35, 0.3);
        this.ui.showBanner(`🌀 WARP SWAP WITH ${target.name}!`, '#bd00ff');
        this.ui.log(`${player.name} used Warp Swap to trade spots with ${target.name}!`, '#bd00ff');
        await Promise.all([
          this.scene.teleportPlayer(player.id, player.tileId),
          this.scene.teleportPlayer(target.id, target.tileId)
        ]);
        if (sid !== this.sessionId) return;
        this.scene.syncAllPositions(this.players);
        break;
      }

      case 'PHANTOM_CLAW': {
        const starRivals = this.players
          .filter((p) => p.id !== player.id && !this._areTeammates(player, p) && p.stars > 0)
          .sort((a, b) => b.stars - a.stars || b.flux - a.flux);
        const target = pickTarget(starRivals);
        if (!target) {
          this._addFlux(player, 12, player.tileId);
          this.ui.log(`🪝 No rival holds a Star — Star Siphon converted into +12⚡ Flux!`, '#ff00c8');
        } else if (target.hasShield) {
          target.hasShield = false;
          this.scene.updateShields(this.players);
          sfx.shieldBlock();
          this.scene.spawnBurst(target.tileId, 0x00e5ff, 30);
          this.scene.spawnFloatingText(target.tileId, '🛡️ STAR SAVED!', '#00e5ff', target.id);
          this.ui.showBanner(`🛡️ ${target.name}'S SHIELD BLOCKED STAR SIPHON!`, '#00e5ff');
          this.ui.log(`🛡️ ${target.name}'s Shield saved their Chaos Star from ${player.name}'s Star Siphon!`, '#00e5ff');
        } else {
          target.stars -= 1;
          player.stars += 1;
          sfx.star();
          sfx.announce(`Star Heist! ${player.name} stole a Chaos Star from ${target.name}!`);
          this.scene.triggerShake(0.6, 0.45);
          this.scene.spawnShockwave(target.tileId, '#ff00c8');
          this.scene.spawnFluxOrbs?.(player.tileId, 10);
          this.scene.spawnFloatingText(target.tileId, '-1 ★ STOLEN!', '#ff2a54', target.id);
          this.scene.spawnFloatingText(player.tileId, '+1 ★ HEIST!', '#ffe600', player.id);
          this.scene.updateLeaderCrown?.(this.players);
          this.ui.showBanner(`🪝 STAR HEIST! ${player.name} STOLE ★ FROM ${target.name}!`, '#ff00c8');
          this.ui.hostSpeak?.(
            `STOP THE PRESSES! ${player.name} just pulled off a LEGENDARY STAR HEIST straight off ${target.name}!`,
            'drama',
            3800
          );
          this.ui.log(`🪝 STAR SIPHON: ${player.name} stole 1 ★ Chaos Star from ${target.name}!`, '#ff00c8');
          await this.scene.playSiphonBeamCutscene?.(target.id, player.id, '#ff00c8', true, this.hostFastForward ? 3.2 : 1.0);
          if (sid !== this.sessionId) return;
        }
        break;
      }
    }

    this.ui.renderState(this.getSnapshot());
  }

  async _executeRoll(sid) {
    if (this.phase !== 'WAIT_ROLL') return;
    this._clearTurnTimer();
    const player = this.getActivePlayer();
    this.phase = 'ROLLING';
    this.ui.renderState(this.getSnapshot());

    let diceValues;
    if (this.activeRollMod?.type === 'PRECISION') {
      diceValues = [this.activeRollMod.value];
    } else if (this.activeRollMod?.type === 'TRIPLE') {
      diceValues = [
        1 + Math.floor(this.rand() * 6),
        1 + Math.floor(this.rand() * 6),
        1 + Math.floor(this.rand() * 6)
      ];
    } else if (this.activeRollMod?.type === 'DUAL' || this.mutators?.alwaysDual) {
      diceValues = [1 + Math.floor(this.rand() * 6), 1 + Math.floor(this.rand() * 6)];
    } else {
      diceValues = [1 + Math.floor(this.rand() * 6)];
    }

    let totalRoll = diceValues.reduce((a, b) => a + b, 0);
    const wasFrozen = (player.frozenTurns || 0) > 0;
    if (wasFrozen) {
      player.frozenTurns = 0;
      totalRoll = Math.max(1, Math.min(3, Math.ceil(totalRoll / 2)));
      diceValues = [totalRoll];
    }
    this.activeRollMod = null;

    const dicePace = this._getAnimPace(player.isBot ? 'ai' : 'move');
    const dice3DPromise = this.scene.rollDice3D(diceValues, player.id, Math.round(1080 / dicePace));

    for (let i = 0; i < 8; i++) {
      const preview =
        diceValues.length === 3
          ? 3 + Math.floor(Math.random() * 16)
          : diceValues.length === 2
          ? 2 + Math.floor(Math.random() * 11)
          : 1 + Math.floor(Math.random() * 6);
      this.ui.showDiceValue(preview, true);
      sfx.diceTick();
      if (!(await this._sleep(100, sid, player.isBot ? 'ai' : 'move'))) return;
    }

    await dice3DPromise;
    if (sid !== this.sessionId) return;

    if (wasFrozen) {
      sfx.iceShatter?.();
      this.scene.updateShields(this.players);
      this.scene.spawnBurst(player.tileId, 0x7dd3fc, 28);
      this.scene.spawnFloatingText(player.tileId, `❄️ ICE SHATTERED → ${totalRoll}`, '#7dd3fc', player.id);
      this.ui.log(`❄️ ${player.name} shattered the Cryo Shackle — roll halved to ${totalRoll}!`, '#7dd3fc');
    }

    this.lastDiceValue = totalRoll;
    player.stats.totalDiceSum += totalRoll;
    player.stats.rollsCount += 1;
    this.ui.showDiceValue(totalRoll, false);
    sfx.diceLand(Math.min(6, totalRoll));

    const rollText = diceValues.length > 1 ? `${diceValues.join(' + ')} = ${totalRoll}` : `${totalRoll}`;
    this.ui.log(`${player.name} rolled ${rollText}!`, player.hex);

    // FROST SUMMIT Quirk: Snowball Boost (+2 extra spaces on low 1–2 rolls!) & Blizzard Glide (+1 on all rolls!)
    let moveSteps = totalRoll;
    if (this.board.quirks?.snowballFloor && totalRoll <= 2) {
      moveSteps += 2;
      sfx.boost();
      this.scene.spawnFloatingText(player.tileId, '❄️ SNOWBALL +2!', '#7dd3fc', player.id);
      this.ui.log(`❄️ SNOWBALL BOOST: ${player.name}'s low roll got +2 glide spaces (${moveSteps} total)!`, '#7dd3fc');
    }
    if (this.board.quirks?.blizzardCycle && this.worldState?.blizzard) {
      moveSteps += 1;
      this.scene.spawnFloatingText(player.tileId, '❄️ BLIZZARD +1!', '#bae6fd', player.id);
      this.ui.log(`❄️ BLIZZARD GLIDE: Frozen tailwind added +1 step (${moveSteps} total)!`, '#7dd3fc');
    }

    // SKY TEMPLE Quirk: Golden Tailwind Cycle (+2 FREE bonus steps on every dice roll!)
    if (this.board.quirks?.tailwindCycle && this.worldState?.tailwind) {
      moveSteps += 2;
      sfx.boost();
      this.scene.spawnFloatingText(player.tileId, '🌬️ TAILWIND +2!', '#facc15', player.id);
      this.ui.log(`🌬️ GOLDEN TAILWIND: ${player.name} caught +2 FREE sky steps (${moveSteps} total)!`, '#facc15');
    }

    // CANDY CIRCUIT Quirk: Sugar Rush Market (+2 FREE steps on every dice roll!)
    if (this.board.quirks?.sugarMarket && this.worldState?.candyMarket === 'SUGAR_RUSH') {
      moveSteps += 2;
      sfx.boost();
      this.scene.spawnFloatingText(player.tileId, '🚀 SUGAR RUSH +2!', '#2dd4bf', player.id);
      this.ui.log(`🚀 SUGAR RUSH: ${player.name} surged +2 FREE steps (${moveSteps} total)!`, '#2dd4bf');
    }

    // CLASSIC v1.0 Quirk: Rolling a 1 auto-boosts +3 spaces!
    if (this.board.quirks?.retroRerollOne && totalRoll === 1) {
      moveSteps += 3;
      sfx.boost();
      this.scene.spawnFloatingText(player.tileId, '💠 v1.0 BOOST +3!', '#ff2a54', player.id);
      this.ui.log(`💠 RETRO BOOST: ${player.name} rolled a 1 — v1.0 Mayhem boosted it to ${moveSteps} spaces!`, '#ff2a54');
    }

    if (player.shape === 'valkyrie' && (totalRoll === 6 || totalRoll >= 10)) {
      this._addFlux(player, 3, player.tileId);
      sfx.coin();
      this.ui.log(`PASSIVE [Overclocked 6]: ${player.name} surged +3⚡ bonus Flux!`, player.hex);
      this.ui.renderState(this.getSnapshot());
    }

    if (!(await this._sleep(780, sid, player.isBot ? 'ai' : 'move'))) return;

    await this._moveSteps(player, moveSteps, sid, 0);
    if (sid !== this.sessionId) return;

    await this._advanceTurn(sid);
  }

  _chooseBotBranch(player, nextIds) {
    const starCost = this._getStarCost(player);
    const affordableIds = nextIds.filter((id) => player.flux >= this._getTollCost(player.tileId, id));
    const pool = affordableIds.length > 0 ? affordableIds : [nextIds[0]];
    if (player.flux >= starCost - 6) {
      let bestId = pool[0];
      let bestScore = Infinity;
      pool.forEach((id) => {
        const toll = this._getTollCost(player.tileId, id);
        // Only pay toll if it meaningfully shortens the Star path without starving Star purchase!
        const tollPenalty = toll > 0 ? (player.flux - toll >= starCost ? 1.5 : 5.5) : 0;
        const d = shortestDistance(this.board, id, this.starTileId) + tollPenalty;
        if (d < bestScore) {
          bestScore = d;
          bestId = id;
        }
      });
      return bestId;
    }
    const freePool = pool.filter((id) => this._getTollCost(player.tileId, id) === 0);
    const pickFrom = freePool.length > 0 ? freePool : pool;
    return pickFrom[Math.floor(this.rand() * pickFrom.length)];
  }

  async _promptBranch(player, sid) {
    this.phase = 'WAIT_BRANCH';
    const curTile = this.board.tiles[player.tileId];
    const baseOpts = this.board.branchMeta[curTile.id] || curTile.next.map((id, i) => ({
      targetId: id,
      key: String(i + 1),
      zone: this.board.tiles[id].zone,
      label: `Path ${i + 1}`,
      color: '#00e5ff',
      desc: ''
    }));
    const branchOptions = baseOpts.map((o) => {
      const tollCost = o.tollCost || this._getTollCost(curTile.id, o.targetId);
      const preview = this.previewLanding(curTile.id, Math.max(1, this.remainingSteps || 1), o.targetId, player.id);
      return {
        ...o,
        tollCost,
        canAfford: !tollCost || player.flux >= tollCost,
        preview
      };
    });
    this.currentBranchOptions = branchOptions;

    this.scene.highlightBranches(curTile.next, player.tileId);
    this.ui.renderState(this.getSnapshot());

    let chosenTileId;
    if (player.isBot) {
      if (!(await this._sleep(920, sid, 'ai'))) return null;
      chosenTileId = this._chooseBotBranch(player, curTile.next);
    } else {
      const starZone = this.board.tiles[this.starTileId]?.zone;
      this.ui.showBranchModal(player, branchOptions, starZone, this.canLocalControl(player));
      this._armTurnTimer('WAIT_BRANCH', sid);
      chosenTileId = await new Promise((resolve) => {
        this._pendingBranchResolver = resolve;
      });
      this._clearTurnTimer();
      this._pendingBranchResolver = null;
      this.ui.hideBranchModal();
    }

    if (sid !== this.sessionId) return null;
    this.currentBranchOptions = [];
    this.currentShopStock = [];
    this.scene.highlightBranches([]);
    const picked = branchOptions.find((o) => o.targetId === chosenTileId);

    // Interactive 3D Shortcut Toll Gate payment (+3⚡ feeds the Vault Bank Jackpot!)
    const tollCost = picked?.tollCost || this._getTollCost(curTile.id, chosenTileId);
    if (tollCost > 0 && player.flux >= tollCost) {
      player.flux -= tollCost;
      player.stats.tollsPaid = (player.stats.tollsPaid || 0) + 1;
      this.bankJackpot = (this.bankJackpot || 6) + 3;
      this.scene.updateBankJackpot?.(this.bankJackpot);
      this.scene.openTollGate3D?.(curTile.id, chosenTileId);
      sfx.bankDeposit?.();
      sfx.boost();
      this.scene.spawnFloatingText(chosenTileId, `🌉 TOLL -${tollCost}⚡!`, '#00ff9d', player.id);
      this.ui.showBanner(`🌉 ${player.name} PAID ${tollCost}⚡ TOLL SHORTCUT! (+3⚡ → VAULT)`, '#00ff9d');
      this.ui.log(`🌉 SHORTCUT TOLL: ${player.name} paid ${tollCost}⚡ to open the 3D Toll Gate (+3⚡ added to Vault Bank)!`, '#00ff9d');
      this.ui.renderState(this.getSnapshot());
    } else {
      this.ui.log(`${player.name} locked onto ${picked?.label || 'the circuit'}.`, picked?.color || '#00e5ff');
    }
    return chosenTileId;
  }

  async _promptStarPurchase(player, sid, isSecondStar = false) {
    const activeStarTile = isSecondStar && this.secondStarTileId != null ? this.secondStarTileId : this.starTileId;
    const cost = this._getStarCost(player);
    if (player.flux < cost) {
      this.scene.spawnFloatingText(activeStarTile, `NEED ${cost - player.flux}⚡`, '#94a3b8', player.id);
      this.ui.log(`${player.name} passed the Chaos Star (need ${cost - player.flux}⚡ more).`, '#94a3b8');
      return;
    }

    this.phase = 'WAIT_STAR';
    this.ui.renderState(this.getSnapshot());

    let wantsToBuy = true;
    if (player.isBot) {
      if (!(await this._sleep(900, sid, 'ai'))) return;
      wantsToBuy = true;
    } else {
      this.ui.showStarModal(player, cost, this.canLocalControl(player));
      this._armTurnTimer('WAIT_STAR', sid);
      wantsToBuy = await new Promise((resolve) => {
        this._pendingStarResolver = resolve;
      });
      this._clearTurnTimer();
      this._pendingStarResolver = null;
      this.ui.hideStarModal();
    }

    if (sid !== this.sessionId) return;

    if (wantsToBuy && player.flux >= cost) {
      player.flux -= cost;
      player.stars += 1;
      player.starDiscount = false;
      player.stats.starsBought += 1;
      const oldStarTileId = activeStarTile;
      sfx.star();
      sfx.crowdCheer?.(1.15);
      this.scene.spawnFluxOrbs?.(oldStarTileId, 12);
      this.scene.triggerShake(0.38, 0.35);
      this.scene.spawnBurst(oldStarTileId, 0xffe600, 42);
      this.scene.spawnConfetti3D?.(oldStarTileId, 56);
      this.scene.spawnFloatingText(oldStarTileId, '★ CHAOS STAR! ★', '#ffe600', player.id);
      this.scene.updateLeaderCrown?.(this.players);
      this.ui.showBanner(`★ ${player.name} CAPTURED A CHAOS STAR! ★`, '#ffe600');
      this.ui.log(`${player.name} claimed a Chaos Star for ${cost}⚡! (Total: ${player.stars} ★)`, '#ffe600');
      this.ui.triggerAfterDark?.('star', { actor: player });
      this._maybeBotEmote(player, '🎉', 0.72);

      const nextStar = this._pickNextStarTile(oldStarTileId);
      if (isSecondStar) {
        this.secondStarTileId = nextStar;
        this.scene.setSecondStarTile?.(nextStar, true);
      } else {
        this.starTileId = nextStar;
      }
      const nextZone = this.board.zones[this.board.tiles[nextStar]?.zone]?.name || 'the circuit';
      this.ui.hostSpeak?.(
        `DING DING DING! ${player.name} snags Golden Star #${player.stars}! The next Star just warped to ${nextZone}!`,
        'win',
        3600
      );
      this.ui.log(`A new Chaos Star warped to ${nextZone}!`, '#ffe600');
      this.ui.onOutcome?.({ kind: 'STAR_WIN', winnerId: player.id, winnerName: player.name });
      this.ui.renderState(this.getSnapshot());

      if (!isSecondStar && this.scene.playStarCelebrationCutscene) {
        const pace = this.hostFastForward ? 3.2 : 1.0;
        this.ui.setCutsceneMode?.(true, `★ ${player.name} CAPTURED A GOLDEN STAR!`, '#ffe600');
        await this.scene.playStarCelebrationCutscene(player.id, oldStarTileId, nextStar, pace);
        this.ui.setCutsceneMode?.(false);
      } else {
        if (!isSecondStar) this.scene.setStarTile(this.starTileId, true);
        await this._sleep(1600, sid, 'transition');
      }
    } else {
      this.ui.log(`${player.name} skipped the Chaos Star.`, '#94a3b8');
    }
  }

  _pickCheapestHeldIndex(player) {
    if (!player?.items?.length) return 0;
    let bestIdx = 0;
    let lowestCost = Infinity;
    player.items.forEach((id, idx) => {
      const c = ITEMS[id]?.cost ?? 99;
      if (c < lowestCost) {
        lowestCost = c;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  _pickSmartBotShopChoice(bot, stock) {
    const bagFull = bot.items.length >= MAX_ITEMS;
    const cheapestSlot = this._pickCheapestHeldIndex(bot);
    const cheapestHeldCost = bagFull ? (ITEMS[bot.items[cheapestSlot]]?.cost ?? 99) : 0;
    const distToStar = shortestDistance(this.board, bot.tileId, this.starTileId);
    const rivalHasStar = this.players.some((p) => p.id !== bot.id && !this._areTeammates(bot, p) && p.stars > 0);
    const rivalNearStar = this.players.some(
      (p) => p.id !== bot.id && !this._areTeammates(bot, p) && shortestDistance(this.board, p.tileId, this.starTileId) <= 5
    );
    const leadingStars = this.players.every((p) => p.id === bot.id || bot.stars >= p.stars);

    const affordable = stock.filter((it) => bot.flux >= it.price + (it.id === 'PHANTOM_CLAW' ? 0 : 4));
    if (affordable.length === 0) return { itemId: null, replaceIdx: null };

    let best = null;
    let bestScore = -1;
    affordable.forEach((it) => {
      // At 3/3 bag full, bots only trade up if the new item is meaningfully stronger!
      if (bagFull && (it.cost ?? it.price) < cheapestHeldCost + 5) return;
      let score = 10 + this.rand() * 6;
      if (it.id === 'PHANTOM_CLAW' && rivalHasStar) score += 45;
      if (it.id === 'STAR_WHISTLE' && rivalNearStar && distToStar > 5) score += 28;
      if (it.id === 'PLUNDER_GLOVE' && this.players.some((p) => p.id !== bot.id && !this._areTeammates(bot, p) && p.items.length > 0)) score += 20;
      if (it.id === 'STAR_WARP' && distToStar > 7) score += 30;
      if (it.id === 'TRIPLE_TURBO' && distToStar > 8) score += 24;
      if ((it.id === 'CRYO_SHACKLE' || it.id === 'PLASMA_CANNON') && rivalNearStar) score += 22;
      if (it.id === 'NEON_SHIELD' && !bot.hasShield && leadingStars) score += 20;
      if (it.id === 'DUAL_DICE' && distToStar > 6) score += 14;
      if (it.id === 'PRECISION_DIE' && distToStar <= 9) score += 16;
      if (it.id === 'VAULT_MAGNET') score += 14;
      if (score > bestScore) {
        bestScore = score;
        best = it;
      }
    });

    if (!best || (!bagFull && this.rand() > 0.78)) return { itemId: null, replaceIdx: null };
    return { itemId: best.id, replaceIdx: bagFull ? cheapestSlot : null };
  }

  async _promptCyberShop(player, sid) {
    const stock = this._rollShopInventory(player);
    const cheapest = Math.min(...stock.map((s) => s.price));
    if (player.flux < cheapest) {
      this.scene.spawnFloatingText(player.tileId, `SHOP (NEED ${cheapest}⚡)`, '#94a3b8', player.id);
      return;
    }
    // Skip shop quickly for bots whose 3/3 bag is already stocked with high-tier gear
    if (player.isBot && player.items.length >= MAX_ITEMS) {
      const botPlan = this._pickSmartBotShopChoice(player, stock);
      if (!botPlan.itemId) return;
    }

    this.currentShopStock = stock;
    const econ = this.getShopEconomy();
    this.phase = 'WAIT_SHOP';
    sfx.shopOpen();
    this.scene.focusShopTile?.(player.tileId);
    this.ui.renderState(this.getSnapshot());

    let decision = { itemId: null, replaceIdx: null };
    if (player.isBot) {
      if (!(await this._sleep(820, sid, 'ai'))) return;
      decision = this._pickSmartBotShopChoice(player, stock);
    } else {
      this.ui.showShopModal(player, this.canLocalControl(player), econ.discount, stock, econ);
      this._armTurnTimer('WAIT_SHOP', sid);
      const raw = await new Promise((resolve) => {
        this._pendingShopResolver = resolve;
      });
      this._clearTurnTimer();
      this._pendingShopResolver = null;
      this.ui.hideShopModal();
      decision = typeof raw === 'string' || raw == null ? { itemId: raw, replaceIdx: null } : raw;
    }

    const boughtId = decision?.itemId || null;
    const stockedEntry = stock.find((s) => s.id === boughtId);
    this.currentShopStock = [];
    if (sid !== this.sessionId) return;

    if (stockedEntry && ITEMS[boughtId]) {
      const it = ITEMS[boughtId];
      const finalCost = stockedEntry.price;
      if (player.flux >= finalCost) {
        player.flux -= finalCost;
        let swappedOut = null;
        if (player.items.length >= MAX_ITEMS) {
          const rIdx =
            Number.isInteger(decision.replaceIdx) && decision.replaceIdx >= 0 && decision.replaceIdx < player.items.length
              ? decision.replaceIdx
              : this._pickCheapestHeldIndex(player);
          swappedOut = ITEMS[player.items[rIdx]] || null;
          player.items[rIdx] = it.id;
        } else {
          player.items.push(it.id);
        }
        sfx.coin();
        const floatMsg = swappedOut ? `🔄 SWAPPED → ${it.icon} ${it.name}` : `+${it.icon} ${it.name}`;
        this.scene.spawnFloatingText(player.tileId, floatMsg, it.color, player.id);
        this.ui.log(
          swappedOut
            ? `${player.name} traded ${swappedOut.icon} ${swappedOut.name} for ${it.icon} ${it.name} (-${finalCost}⚡) at the Shop!`
            : `${player.name} bought ${it.icon} ${it.name} (-${finalCost}⚡) from the Shop!`,
          it.color
        );
        this.ui.renderState(this.getSnapshot());
        await this._sleep(400, sid);
      }
    }
  }

  async _checkTileMine(player, tileId, sid) {
    if (!this.tileMines.has(tileId)) return;
    const ownerId = this.tileMines.get(tileId);
    if (ownerId === player.id) return;
    if (ownerId >= 0 && this._areTeammates(player, this.players[ownerId])) return;

    this.tileMines.delete(tileId);
    this.scene.syncTileMines(this.tileMines);
    const owner = this.players[ownerId];

    if (player.hasShield) {
      player.hasShield = false;
      this.scene.updateShields(this.players);
      sfx.shieldBlock();
      this.scene.spawnBurst(tileId, 0x00e5ff, 26);
      this.scene.spawnFloatingText(tileId, '🛡️ MINE BLOCKED!', '#00e5ff', player.id);
      this.ui.log(`${player.name}'s Neon Shield defused ${owner?.name || 'a'}'s EMP Mine!`, '#00e5ff');
    } else {
      sfx.mineExplode();
      this.scene.triggerShake(0.65, 0.45);
      this.scene.spawnBurst(tileId, 0xff2a54, 38);
      const mineDmg = player.shape === 'titan' ? 3 : 6;
      const loss = this._addFlux(player, -mineDmg, tileId);
      player.stats.trapsHit += 1;
      const armorTag = player.shape === 'titan' ? ' (🛡️ Fortified Hull)' : '';
      this.ui.showBanner(`💥 EMP MINE DETONATED! -${loss}⚡${armorTag}`, '#ff2a54');
      this.ui.triggerAfterDark?.('mine', { victim: player });
      sfx.crowdGasp?.();
      this._maybeBotEmote(player, '💀', 0.8);
      this.ui.log(`${player.name} triggered ${owner?.name || 'an'} EMP Mine (-${loss}⚡${armorTag})!`, '#ff2a54');
      await this.scene.playHazardHitCutscene?.(player.id, this.hostFastForward ? 3.2 : 1.0);
    }
    this.ui.renderState(this.getSnapshot());
    await this._sleep(480, sid);
  }

  async _moveSteps(player, steps, sid, chainDepth = 0) {
    this.phase = 'MOVING';
    this.remainingSteps = steps;
    this.scene.setStepBadge?.(player.id, this.remainingSteps);
    this.ui.renderState(this.getSnapshot());

    let stepNum = 0;
    while (this.remainingSteps > 0) {
      if (sid !== this.sessionId) return;
      const curTile = this.board.tiles[player.tileId];
      let nextId;

      if (curTile.next.length > 1) {
        nextId = await this._promptBranch(player, sid);
        if (sid !== this.sessionId || nextId == null) return;
        this.phase = 'MOVING';
        this.ui.renderState(this.getSnapshot());
      } else {
        nextId = curTile.next[0];
      }

      const prevId = player.tileId;
      const prevTile = this.board.tiles[prevId];
      const nextTile = this.board.tiles[nextId];

      player.tileId = nextId;
      this.remainingSteps -= 1;

      // FROST SUMMIT Quirk: Slippery Ice Slide (+2 free glide steps entering Crystal Ice Ridge!)
      if (this.board.quirks?.iceSlide && prevTile.zone === 'nexus' && nextTile.zone === 'core') {
        this.remainingSteps += 2;
        sfx.boost();
        this.scene.spawnFloatingText(nextId, '🧊 ICE SLIDE +2!', '#7dd3fc', player.id);
        this.ui.log(`🧊 ICE SLIDE: ${player.name} glided +2 bonus steps onto the Crystal Ridge!`, '#7dd3fc');
      }

      this.scene.setStepBadge?.(player.id, this.remainingSteps);
      this.ui.renderState(this.getSnapshot());

      sfx.hop(stepNum++);
      const stepPace = this._getAnimPace(player.isBot ? 'ai' : 'move');
      await this.scene.animatePlayerStep(player.id, prevId, nextId, Math.round(450 / stepPace));
      if (sid !== this.sessionId) return;

      await this._checkTileMine(player, nextId, sid);
      if (sid !== this.sessionId) return;

      // 2v2 Team Synergy: Passing right past your teammate triggers a Passing High-Five (+2⚡ & +10% Ult each)!
      if (this.teamMode && this.remainingSteps > 0 && !this.usedPassHighFiveThisTurn && nextTile.type !== 'NEXUS') {
        const mate = this.getTeammate(player);
        if (mate && mate.tileId === nextId) {
          this.usedPassHighFiveThisTurn = true;
          this._addFlux(player, 2, nextId);
          this._addFlux(mate, 2, nextId);
          this._chargeUlt(player, 10);
          this._chargeUlt(mate, 10);
          sfx.coin();
          this.scene.spawnShockwave(nextId, '#00ff9d');
          this.scene.spawnBurst(nextId, 0x00ff9d, 18);
          this.scene.spawnFloatingText(nextId, '🤝 PASSING HIGH-FIVE! +2⚡', '#00ff9d', player.id);
          this.ui.log(`🤝 PASSING HIGH-FIVE! ${player.name} & ${mate.name} synced mid-stride (+2⚡ & +10% Ult each)!`, '#00ff9d');
          this._maybeBotEmote(mate, '🤝', 0.8);
          this.ui.renderState(this.getSnapshot());
        }
      }

      // Collect Golden Flux Cache dropped by OMNIBYTE's Meteor Flux Rain!
      if (this.fluxCaches.has(nextId)) {
        this.fluxCaches.delete(nextId);
        this.scene.syncFluxCaches(this.fluxCaches);
        this._addFlux(player, 5, nextId);
        this._chargeUlt(player, 15);
        sfx.bonus();
        this.scene.spawnBurst(nextId, 0xffe600, 22);
        this.scene.spawnFluxOrbs?.(nextId, 8);
        this.ui.log(`${player.name} scooped a Golden Flux Cache (+5⚡)!`, '#ffe600');
        this.ui.renderState(this.getSnapshot());
      }

      if (nextTile.type === 'NEXUS') {
        const baseNexus = this.overdriveActive ? 6 : 3;
        const heroBonus = player.shape === 'phantom' || player.shape === 'astro' ? 2 : 0;
        const total = baseNexus + heroBonus;
        this._addFlux(player, total, nextId);
        sfx.coin();
        this.scene.spawnBurst(nextId, 0x00e5ff, 16);
        this.ui.log(`${player.name} crossed Hub (+${total}⚡)!`, '#00e5ff');

        // HAUNTED MANOR Quirk: Ghost Tax siphons 2⚡ (3⚡ at Midnight!) from 1st-place leader!
        if (this.board.quirks?.ghostTaxOnHub) {
          const taxAmt = this.worldState?.hauntedTime === 'MIDNIGHT' ? 3 : 2;
          const leader = [...this.players].sort((a, b) => b.stars - a.stars || b.flux - a.flux)[0];
          if (leader && leader.id !== player.id && leader.flux > 0) {
            const tax = this._addFlux(leader, -taxAmt, leader.tileId);
            if (tax > 0) this._addFlux(player, tax, nextId);
            this.ui.log(`👻 GHOST TAX: Spectral Phantom siphoned ${tax}⚡ from leader ${leader.name} to ${player.name}!`, '#4ade80');
          }
        }
        this.ui.renderState(this.getSnapshot());
      }

      if (nextTile.type === 'SHOP') {
        await this._promptCyberShop(player, sid);
        if (sid !== this.sessionId) return;
        if (this.remainingSteps > 0) {
          this.phase = 'MOVING';
          this.ui.renderState(this.getSnapshot());
        }
      }

      if (nextTile.type === 'SHRINE') {
        await this._promptPhantomShrine(player, sid);
        if (sid !== this.sessionId) return;
        if (this.remainingSteps > 0) {
          this.phase = 'MOVING';
          this.ui.renderState(this.getSnapshot());
        }
      }

      // Passing the 3D Vault Bank automatically deposits 3⚡ (or 6⚡ in Jackpot Rush!) into the growing Jackpot!
      if (nextTile.type === 'BANK' && this.remainingSteps > 0) {
        const depositCap = this.mutators?.jackpotRush ? 6 : 3;
        const deposit = Math.min(depositCap, player.flux);
        if (deposit > 0) {
          player.flux -= deposit;
          this.bankJackpot = (this.bankJackpot || 0) + deposit;
          sfx.bankDeposit?.();
          this.scene.spawnBurst(nextId, 0xfacc15, 16);
          this.scene.spawnFloatingText(nextId, `🏦 -${deposit}⚡ (POT ${this.bankJackpot}⚡)`, '#facc15', player.id);
          this.scene.updateBankJackpot?.(this.bankJackpot);
          this.ui.log(`🏦 VAULT BANK: ${player.name} deposited ${deposit}⚡ (Jackpot now ${this.bankJackpot}⚡)!`, '#f59e0b');
          this.ui.renderState(this.getSnapshot());
        }
      }

      if (nextId === this.starTileId || (this.secondStarTileId != null && nextId === this.secondStarTileId)) {
        await this._promptStarPurchase(player, sid, nextId === this.secondStarTileId);
        if (sid !== this.sessionId) return;
        if (this.remainingSteps > 0) {
          this.phase = 'MOVING';
          this.ui.renderState(this.getSnapshot());
        }
      }
    }

    this.scene.setStepBadge?.(null, 0);
    this.scene.syncAllPositions(this.players);
    await this._resolveTileEffect(player, sid, chainDepth);
    if (sid !== this.sessionId) return;
    if (chainDepth === 0) {
      await this._checkTileDuel(player, sid);
    }
  }

  async _checkTileDuel(challenger, sid) {
    const tile = this.board.tiles[challenger.tileId];
    if (!tile || tile.type === 'NEXUS') return;

    const othersHere = this.players.filter((p) => p.id !== challenger.id && p.tileId === challenger.tileId);
    if (othersHere.length === 0) return;

    // 2v2 Team Mode: Landing on a teammate triggers a TEAM HIGH-FIVE (+3⚡ & +15% Ult for BOTH!)
    const teammate = othersHere.find((p) => this._areTeammates(challenger, p));
    if (teammate) {
      this._addFlux(challenger, 3, challenger.tileId);
      this._addFlux(teammate, 3, teammate.tileId);
      this._chargeUlt(challenger, 15);
      this._chargeUlt(teammate, 15);
      sfx.bonus();
      this.scene.spawnFluxOrbs?.(challenger.tileId, 8);
      this.scene.spawnFloatingText(challenger.tileId, '🤝 TEAM HIGH-FIVE! +3⚡', '#00ff9d', challenger.id);
      this.ui.showBanner(`🤝 TEAM SYNERGY! ${challenger.name} + ${teammate.name} (+3⚡ EACH)`, '#00ff9d');
      this.ui.log(`🤝 TEAM HIGH-FIVE! ${challenger.name} & ${teammate.name} synced for +3⚡ & +15% Ult each!`, '#00ff9d');
      this.ui.renderState(this.getSnapshot());
      if (this.scene.playHighFiveCutscene) {
        await this.scene.playHighFiveCutscene(challenger.id, teammate.id, challenger.tileId, this.hostFastForward ? 3.2 : 1.0);
        if (sid !== this.sessionId) return;
        this.scene.syncAllPositions(this.players);
      } else {
        await this._sleep(520, sid);
      }
      return;
    }

    const rivalsHere = othersHere.filter((p) => !this._areTeammates(challenger, p));
    if (rivalsHere.length === 0) return;

    // 🦖 MECHA-REX Passive (Apex Predator): Stomps 4⚡ straight out of the rival on tile impact!
    if (challenger.shape === 'rex') {
      const victim = rivalsHere[0];
      const stomped = this._addFlux(victim, -4, victim.tileId);
      if (stomped > 0) {
        this._addFlux(challenger, stomped, challenger.tileId);
        this.scene.triggerShake(0.45, 0.3);
        this.scene.spawnFloatingText?.(challenger.tileId, `🦖 STOMP +${stomped}⚡!`, '#22c55e', challenger.id);
        this.ui.log(`🦖 APEX PREDATOR: ${challenger.name} stomped ${stomped}⚡ right out of ${victim.name}!`, '#22c55e');
      }
    }

    const defender = rivalsHere[0];
    const isOverdriveDuel = this.overdriveActive || this.homestretchTwist === 'DUEL_MADNESS';
    const maxWager = this.homestretchTwist === 'DUEL_MADNESS' ? 12 : isOverdriveDuel ? 10 : 5;
    const wager = Math.min(maxWager, Math.max(challenger.flux, defender.flux));
    if (wager < 2) return;

    this.phase = 'DUEL';
    sfx.bossAlarm();
    sfx.announce(
      isOverdriveDuel
        ? `Overdrive Cyber Duel! ${challenger.name} versus ${defender.name} for double stakes!`
        : `Cyber Duel! ${challenger.name} versus ${defender.name}!`
    );
    this.scene.playDuelIntroCutscene?.(challenger.id, defender.id, challenger.tileId, isOverdriveDuel);
    this.scene.spawnShockwave(challenger.tileId, isOverdriveDuel ? '#ffe600' : '#ff2a54');
    this.ui.showBanner(
      isOverdriveDuel
        ? `⚡ 2× OVERDRIVE DUEL: ${challenger.name} vs ${defender.name} (${wager}⚡)!`
        : `⚔️ CYBER DUEL: ${challenger.name} vs ${defender.name}!`,
      isOverdriveDuel ? '#ffe600' : '#ff2a54'
    );
    if (isOverdriveDuel) {
      this.ui.hostSpeak?.(
        `HIGH-STAKES OVERDRIVE DUEL!! ${challenger.name} and ${defender.name} are squaring off for ${wager}⚡ Flux and +35% Ultimate charge!`,
        'hype',
        3600
      );
    }
    this.ui.log(
      `⚔️ ${isOverdriveDuel ? 'OVERDRIVE ' : ''}TILE DUEL! ${challenger.name} vs ${defender.name} for ${wager}⚡ Flux!`,
      isOverdriveDuel ? '#ffe600' : '#ff2a54'
    );
    this.ui.renderState(this.getSnapshot());

    const botTargetMs =
      this.aiDifficulty === 'chaos'
        ? Math.round(215 + this.rand() * 105)
        : this.aiDifficulty === 'chill'
        ? Math.round(410 + this.rand() * 210)
        : Math.round(285 + this.rand() * 155);

    const challengerLocal = this.canLocalControl(challenger);
    const defenderLocal = this.canLocalControl(defender);
    let challengerWon;

    if ((challengerLocal || defenderLocal) && this.ui.runDuel) {
      const humanIsChallenger = challengerLocal;
      challengerWon = await new Promise((resolve) => {
        this._pendingDuelResolver = resolve;
        this.ui.runDuel(challenger, defender, wager, botTargetMs, humanIsChallenger, (humanWon) => {
          const result = humanIsChallenger ? humanWon : !humanWon;
          if (this.mode === 'online' && this.sendOnlineAction) {
            this.sendOnlineAction({ type: 'DUEL_RESULT', challengerWon: result });
          } else if (this._pendingDuelResolver) {
            this._pendingDuelResolver(result);
          }
        }, isOverdriveDuel);
      });
      this._pendingDuelResolver = null;
      this.ui.hideDuel();
    } else if (!challenger.isBot || !defender.isBot) {
      // Waiting for remote online human to resolve duel
      challengerWon = await new Promise((resolve) => {
        this._pendingDuelResolver = resolve;
      });
      this._pendingDuelResolver = null;
    } else {
      // Bot vs Bot instant clash
      if (!(await this._sleep(650, sid))) return;
      this.scene.triggerDuelClash3D?.(challenger.tileId);
      challengerWon = this.rand() < 0.52;
    }

    if (sid !== this.sessionId) return;
    const winner = challengerWon ? challenger : defender;
    const loser = challengerWon ? defender : challenger;
    const stolen = this._addFlux(loser, -wager, loser.tileId);
    if (stolen > 0) this._addFlux(winner, stolen, winner.tileId);
    winner.stats.duelsWon += 1;
    if (winner.shape === 'samurai') {
      this._addFlux(winner, 5, winner.tileId);
      this.scene.spawnFloatingText?.(winner.tileId, '⚔️ +5⚡ BUSHIDO!', '#ef4444', winner.id);
      this.ui.log(`⚔️ BUSHIDO DUELIST: ${winner.name} earned +5⚡ Honor Bonus!`, '#ef4444');
    }
    this._chargeUlt(winner, isOverdriveDuel ? 35 : 20);
    sfx.bonus();
    sfx.crowdCheer?.(0.95);
    this.scene.spawnShockwave(winner.tileId, winner.hex);
    this.scene.spawnConfetti3D?.(winner.tileId, 34);
    this.scene.spawnFloatingText(winner.tileId, `⚔️ WON +${stolen}⚡`, '#ffe600', winner.id);
    this.ui.log(`⚔️ ${winner.name} defeated ${loser.name} and claimed ${stolen}⚡!`, winner.hex);
    this.ui.triggerAfterDark?.('duel', { winner, victim: loser });
    this.ui.renderState(this.getSnapshot());
    if (this.scene.playDuelOutcomeCutscene) {
      await this.scene.playDuelOutcomeCutscene(winner.id, loser.id, stolen, isOverdriveDuel, this.hostFastForward ? 3.2 : 1.0);
      if (sid !== this.sessionId) return;
      this.scene.syncAllPositions(this.players);
    } else {
      this.scene.clearDuelStage3D?.();
      await this._sleep(550, sid);
    }
    this._maybeBotEmote(winner, '👑', 0.72);
    this._maybeBotEmote(loser, '💀', 0.78);
  }

  async _resolveTileEffect(player, sid, chainDepth) {
    if (sid !== this.sessionId) return;
    const tile = this.board.tiles[player.tileId];
    const meta = TILE_TYPES[tile.type];
    const mult = (this.overdriveActive ? 2 : 1) * (this.board.quirks?.sugarMarket && this.worldState?.candyMarket === 'SUGAR_RUSH' ? 2 : 1);
    const voltBonus = player.shape === 'striker' ? 1 : 0;
    const altBonus = this.board.quirks?.altitudeBonus && tile.y >= 3.5 ? this.board.quirks.altitudeBonus : 0;
    const sugarBonus = this.board.quirks?.sugarCombo && player.flux >= 10 ? 2 : 0;

    switch (tile.type) {
      case 'NEXUS':
      case 'SHOP':
      case 'SHRINE':
        break;

      case 'BANK': {
        const payout = Math.max(6, this.bankJackpot || 6);
        this.bankJackpot = this.mutators?.jackpotRush ? 12 : 3;
        this._addFlux(player, payout, tile.id);
        this._chargeUlt(player, 20);
        player.stats.vaultsCracked = (player.stats.vaultsCracked || 0) + 1;
        sfx.bankJackpot?.();
        sfx.crowdCheer?.(1.1);
        this.scene.spawnConfetti3D?.(tile.id, 52);
        this.scene.updateBankJackpot?.(this.bankJackpot);
        this.ui.showBanner(`🏦 VAULT JACKPOT! ${player.name} WON +${payout}⚡!`, '#facc15');
        this.ui.hostSpeak?.(
          `KA-CHING!! ${player.name} landed dead-on the Vault Bank and cracked the safe wide open for +${payout}⚡ Flux!`,
          'win',
          3600
        );
        this.ui.log(`🏦 VAULT JACKPOT! ${player.name} emptied the Vault Bank for +${payout}⚡ Flux!`, '#f59e0b');
        this._maybeBotEmote(player, '🔥', 0.8);
        if (this.scene.playVaultJackpotCutscene) {
          this.ui.setCutsceneMode?.(true, `🏦 VAULT JACKPOT: +${payout}⚡!`, '#facc15');
          await this.scene.playVaultJackpotCutscene(player.id, tile.id, payout, this.hostFastForward ? 3.0 : 1.0);
          this.ui.setCutsceneMode?.(false);
          if (sid !== this.sessionId) return;
        } else {
          this.scene.triggerShake(0.42, 0.3);
          this.scene.spawnBurst(tile.id, 0xffe600, 40);
          this.scene.spawnFluxOrbs?.(tile.id, 14);
          this.scene.spawnShockwave(tile.id, '#facc15');
        }
        break;
      }

      case 'LUCKY': {
        player.stats.luckySpins = (player.stats.luckySpins || 0) + 1;
        if (player.shape === 'jester') {
          this._addFlux(player, 3, tile.id);
          this._chargeUlt(player, 10);
          this.scene.spawnFloatingText?.(tile.id, '🃏 +3⚡ WILDCARD!', '#ffe600', player.id);
          this.ui.log(`🃏 WILDCARD LUCK: ${player.name} earned +3⚡ & +10% Ult on Lucky Space!`, player.hex);
        }
        const prizes = [
          { id: 'FLUX', label: `+${8 * mult}⚡ LUCKY WINDFALL!` },
          { id: 'ITEM', label: '🎁 FREE TACTICAL ITEM!' },
          { id: 'COUPON', label: '🏷️ 10⚡ VIP STAR COUPON!' },
          { id: 'SHIELD', label: '🛡️ AEGIS SHIELD + 4⚡!' }
        ];
        const pickIdx = Math.floor(this.rand() * prizes.length);
        const pick = prizes[pickIdx];
        let outcome = '';
        if (pick.id === 'ITEM' && player.items.length < MAX_ITEMS) {
          const drop = this._pickRandomDropItem();
          player.items.push(drop.id);
          outcome = `Found ${drop.icon} ${drop.name}!`;
        } else if (pick.id === 'COUPON' && !player.starDiscount) {
          player.starDiscount = true;
          outcome = 'Next Chaos Star costs only 10⚡!';
        } else if (pick.id === 'SHIELD' && !player.hasShield) {
          player.hasShield = true;
          this.scene.updateShields(this.players);
          this._addFlux(player, 4, tile.id);
          outcome = 'Activated Aegis Shield + 4⚡ Flux!';
        } else {
          const amt = 8 * mult;
          this._addFlux(player, amt, tile.id);
          outcome = `Won +${amt}⚡ Lucky Flux!`;
        }
        if (this.scene.playLuckySpinCutscene) {
          this.ui.setCutsceneMode?.(true, `🍀 LUCKY SPACE SPIN!`, '#22c55e');
          await this.scene.playLuckySpinCutscene(
            player.id,
            tile.id,
            pickIdx,
            outcome,
            this.hostFastForward ? 3.0 : 1.0,
            () => sfx.diceTick()
          );
          this.ui.setCutsceneMode?.(false);
          if (sid !== this.sessionId) return;
        }
        sfx.luckySpin?.();
        this.scene.spawnBurst(tile.id, 0x22c55e, 30);
        this.scene.spawnFluxOrbs?.(tile.id, 8);
        this.scene.spawnFloatingText(tile.id, `🍀 ${outcome}`, '#22c55e', player.id);
        this.ui.showBanner(`🍀 LUCKY SPACE: ${player.name} — ${outcome}`, '#22c55e');
        this.ui.log(`🍀 LUCKY SPACE: ${player.name} spun the Lucky Wheel — ${outcome}`, '#22c55e');
        break;
      }

      case 'COIN': {
        const gain = 3 * mult + voltBonus + altBonus + sugarBonus;
        this._addFlux(player, gain, tile.id);
        sfx.coin();
        this.scene.spawnBurst(tile.id, meta.color, 18);
        const tag = sugarBonus ? ' (🍭 Sugar +2⚡)' : altBonus ? ` (Sky +${altBonus}⚡)` : '';
        this.ui.log(`${player.name} harvested +${gain}⚡ Flux${tag}.`, '#00e5ff');

        // Iconic Mario Party Hidden Gold Block Surprise (~15% chance, once per tile per match)!
        if (chainDepth === 0 && !this.usedHiddenTiles?.has(tile.id) && this.rand() < 0.15) {
          this.usedHiddenTiles?.add(tile.id);
          const giveItem = player.items.length < MAX_ITEMS && this.rand() < 0.45;
          let rewardText = '+10⚡';
          if (giveItem) {
            const drop = this._pickRandomDropItem();
            player.items.push(drop.id);
            rewardText = `${drop.icon} ${drop.name}`;
          } else {
            this._addFlux(player, 10, tile.id);
          }
          sfx.star();
          this.ui.showBanner(`✨ HIDDEN GOLD BLOCK! ${player.name} FOUND ${rewardText}!`, '#ffe600');
          this.ui.log(`✨ HIDDEN BLOCK: ${player.name} uncovered ${rewardText} on tile #${tile.id}!`, '#ffe600');
          this.ui.renderState(this.getSnapshot());
          await this.scene.playHiddenBlockCutscene?.(player.id, tile.id, rewardText, this.hostFastForward ? 2.6 : 1.0);
        }
        break;
      }

      case 'BONUS': {
        const gain = 6 * mult + voltBonus + altBonus + sugarBonus;
        this._addFlux(player, gain, tile.id);
        sfx.bonus();
        this.scene.spawnBurst(tile.id, meta.color, 28);
        this.scene.spawnFluxOrbs?.(tile.id, 9);
        const tag = sugarBonus ? ' (🍭 Sugar +2⚡)' : altBonus ? ` (Sky +${altBonus}⚡)` : '';
        this.ui.showBanner(`${player.name} +${gain}⚡ TREASURE VAULT!`, '#ffe600');
        this.ui.log(`${player.name} cracked a Treasure Vault for +${gain}⚡ Flux${tag}!`, '#ffe600');
        break;
      }

      case 'TRAP':
        if (player.hasShield) {
          player.hasShield = false;
          this.scene.updateShields(this.players);
          sfx.shieldBlock();
          this.scene.spawnBurst(tile.id, 0x00e5ff, 24);
          this.scene.spawnFloatingText(tile.id, '🛡️ BLOCKED!', '#00e5ff', player.id);
          this.ui.log(`${player.name}'s Shield absorbed the Hazard!`, '#00e5ff');
        } else {
          const trapDmg = player.shape === 'titan' ? 1 : 3;
          const loss = this._addFlux(player, -trapDmg, tile.id);
          player.stats.trapsHit += 1;
          sfx.trap();
          this.scene.triggerShake(0.45, 0.32);
          this.scene.spawnBurst(tile.id, 0xff2a54, 24);
          this.ui.log(`${player.name} hit a Hazard (-${loss}⚡${player.shape === 'titan' ? ' · 🛡️ Fortified Hull' : ''})!`, '#ff2a54');
          this.ui.triggerAfterDark?.('hazard', { victim: player });
          await this.scene.playHazardHitCutscene?.(player.id, this.hostFastForward ? 3.2 : 1.0);

          // VOLCANO KEEP Quirk: Trap eruption showers +2⚡ Ember Sparks onto all rivals & builds Volcano Pressure!
          if (this.board.quirks?.emberSplashOnTrap) {
            this.players.forEach((other) => {
              if (other.id !== player.id) this._addFlux(other, 2, other.tileId);
            });
            this.ui.log(`🌋 EMBER ERUPTION: Every rival caught +2⚡ volcanic sparks!`, '#ff9900');
          }
          if (this.board.quirks?.volcanoPressure) {
            this.worldState.volcanoPressure = (this.worldState.volcanoPressure || 0) + 1;
            this.scene.applyWorldEventVisual?.('volcano', this.worldState, false);
            if (this.worldState.volcanoPressure >= 3) {
              await this._triggerVolcanoEruption(sid);
              if (sid !== this.sessionId) return;
            } else {
              this.ui.log(`🌋 VOLCANO PRESSURE rose to ${this.worldState.volcanoPressure}/3!`, '#ff5500');
            }
          }

          // CHAOS FRENZY Mutator: Hazards also crack open a wild Chaos Card!
          if (this.mutators?.chaosFrenzy && chainDepth < 1) {
            this.ui.log(`🌀 CHAOS FRENZY: Hazard cracked open a wild Chaos Rift!`, '#bd00ff');
            await this._triggerChaosCard(player, sid, chainDepth + 1);
            return;
          }
        }
        break;

      case 'BOOST': {
        const dash = this.board.boostSteps || 3;
        sfx.boost();
        this.scene.spawnBurst(tile.id, 0x00ff9d, 28);
        this.scene.spawnFloatingText(tile.id, `>> BOOST +${dash}!`, '#00ff9d', player.id);
        if (player.shape === 'astro') {
          this._addFlux(player, 2, tile.id);
          this.ui.log(`🦊 STAR HUNTER: ${player.name} earned +2⚡ bonus Flux on Dash Pad!`, '#00ff9d');
        }
        if (this.board.quirks?.candyShowerOnBoost && !this.fluxCaches.has(tile.id)) {
          this.fluxCaches.add(tile.id);
          this.scene.syncFluxCaches(this.fluxCaches);
          this.ui.log(`🍬 CANDY SHOWER: ${player.name}'s Dash Pad left a +5⚡ Candy Cache on tile #${tile.id}!`, '#ff66b2');
        }
        this.ui.showBanner(`⚡ HYPER BOOST! +${dash} SPACES`, '#00ff9d');
        this.ui.log(`${player.name} hit a Dash Pad — rocketing +${dash} spaces!`, '#00ff9d');
        this.ui.renderState(this.getSnapshot());
        if (!(await this._sleep(460, sid))) return;
        if (chainDepth < 2) {
          await this._moveSteps(player, dash, sid, chainDepth + 1);
          return;
        }
        break;
      }

      case 'PORTAL':
        if (tile.portalTarget != null) {
          const retroBonus = player.shape === 'classic_cube' ? 2 : 0;
          const gain = 2 + (player.shape === 'phantom' ? 2 : 0) + altBonus + retroBonus;
          this._addFlux(player, gain, tile.id);
          sfx.portal();
          this.scene.triggerShake(0.3, 0.25);

          // CLASSIC v1.0 Quirk: Warp Portals drop a FREE tactical item!
          if (this.board.quirks?.portalItemDrop && player.items.length < MAX_ITEMS) {
            const drop = this._pickRandomDropItem();
            player.items.push(drop.id);
            this.scene.spawnFloatingText(tile.id, `+${drop.icon} LOOT!`, drop.color, player.id);
            this.ui.log(`💠 PORTAL LOOT: ${player.name} picked up a free ${drop.icon} ${drop.name}!`, drop.color);
          }

          // SKY TEMPLE Quirk: Reaching Heavenly Apex Portal grants a FREE Shield!
          if (this.board.quirks?.summitShield && tile.zone === 'summit') {
            player.hasShield = true;
            this.scene.updateShields(this.players);
            this.scene.spawnFloatingText(tile.id, '🛡️ SKY BLESSING!', '#facc15', player.id);
            this.ui.log(`☁️ DIVINE BLESSING: ${player.name} reached the Sky Summit & gained a FREE Shield!`, '#facc15');
          }

          this.ui.showBanner(`🌀 WARP GATE!`, '#ff00c8');
          this.ui.log(`${player.name} warped through the Gate (+${gain}⚡)!`, '#ff00c8');
          player.tileId = tile.portalTarget;
          await this.scene.teleportPlayer(player.id, tile.portalTarget);
          if (sid !== this.sessionId) return;
          this.scene.syncAllPositions(this.players);
        }
        break;

      case 'CHAOS':
        if (player.shape === 'classic_cube') {
          this._addFlux(player, 2, tile.id);
          this.ui.log(`🧊 RETRO CORE: ${player.name} gained +2⚡ from Chaos Space!`, player.hex);
        } else if (player.shape === 'jester') {
          this._addFlux(player, 3, tile.id);
          this._chargeUlt(player, 10);
          this.scene.spawnFloatingText?.(tile.id, '🃏 +3⚡ WILDCARD!', '#ffe600', player.id);
          this.ui.log(`🃏 WILDCARD LUCK: ${player.name} earned +3⚡ & +10% Ult on Chaos Space!`, player.hex);
        }
        if (this.board.quirks?.doubleChaosBonus) {
          const ghostBonus = this.worldState?.hauntedTime === 'MIDNIGHT' ? 5 : 3;
          this._addFlux(player, ghostBonus, tile.id);
          this.ui.log(
            `👻 ${this.worldState?.hauntedTime === 'MIDNIGHT' ? 'MIDNIGHT' : 'PHANTOM'} BONUS: ${player.name} gained +${ghostBonus}⚡ entering a Chaos Space!`,
            '#c084fc'
          );
        }
        await this._triggerChaosCard(player, sid, chainDepth);
        return;
    }

    this.ui.renderState(this.getSnapshot());
    await this._sleep(950, sid, 'transition');
  }

  async _triggerChaosCard(player, sid, chainDepth) {
    this.phase = 'SHOW_CHAOS';
    player.stats.chaosAndItems += 1;

    // Mario Party "CHANCE TIME!" 3-Reel Wheel (16% normal, 34% during Final Overdrive!)
    const chanceOdds = this.overdriveActive ? 0.34 : 0.16;
    if (this.players.length >= 2 && this.rand() < chanceOdds) {
      await this._triggerChanceTime(player, sid);
      return;
    }

    const card = CHAOS_CARDS[Math.floor(this.rand() * CHAOS_CARDS.length)];
    sfx.chaos();
    this.scene.triggerShake(0.35, 0.28);
    this.scene.focusChaosTile?.(player.tileId);
    this.scene.spawnBurst(player.tileId, 0xbd00ff, 30);

    let outcomeText = card.desc;
    let extraSteps = 0;

    switch (card.id) {
      case 'FLUX_SURGE':
        this._addFlux(player, 8, player.tileId);
        outcomeText = `${player.name} surged +8⚡ Flux!`;
        break;

      case 'QUANTUM_SWAP': {
        const others = this.players.filter((p) => p.id !== player.id);
        const target = others[Math.floor(this.rand() * others.length)];
        const tempTile = player.tileId;
        player.tileId = target.tileId;
        target.tileId = tempTile;
        outcomeText = `${player.name} swapped positions with ${target.name}!`;
        this.ui.showChaosCard(player, card, outcomeText);
        this.ui.log(`CHAOS: ${outcomeText}`, '#00e5ff');
        await Promise.all([
          this.scene.teleportPlayer(player.id, player.tileId),
          this.scene.teleportPlayer(target.id, target.tileId)
        ]);
        if (sid !== this.sessionId) return;
        this.scene.syncAllPositions(this.players);
        this.ui.renderState(this.getSnapshot());
        if (!(await this._sleep(1750, sid))) return;
        this.ui.hideChaosCard();
        return;
      }

      case 'MULTIVERSE_HEIST': {
        const rivals = this.players
          .filter((p) => p.id !== player.id && !this._areTeammates(player, p))
          .sort((a, b) => b.flux - a.flux);
        const target = rivals[0];
        if (!target) break;
        if (target.hasShield) {
          target.hasShield = false;
          this.scene.updateShields(this.players);
          sfx.shieldBlock();
          this.scene.spawnFloatingText(target.tileId, '🛡️ BLOCKED!', '#00e5ff', target.id);
          outcomeText = `${target.name}'s Neon Shield blocked ${player.name}'s Heist!`;
        } else {
          const stolen = this._addFlux(target, -5, target.tileId);
          if (stolen > 0) this._addFlux(player, stolen, player.tileId);
          outcomeText = `${player.name} siphoned ${stolen}⚡ Flux from ${target.name}!`;
        }
        break;
      }

      case 'OVERDRIVE_WARP':
        extraSteps = 4;
        outcomeText = `${player.name} rockets forward +4 spaces!`;
        break;

      case 'EMP_TAX': {
        let hitCount = 0;
        this.players.forEach((other) => {
          if (other.id === player.id || this._areTeammates(player, other)) return;
          if (other.hasShield) {
            other.hasShield = false;
            this.scene.spawnFloatingText(other.tileId, '🛡️ BLOCKED!', '#00e5ff', other.id);
          } else {
            this._addFlux(other, -3, other.tileId);
            hitCount++;
          }
        });
        this.scene.updateShields(this.players);
        outcomeText = `EMP Shockwave hit ${hitCount} rival(s) for -3⚡!`;
        break;
      }

      case 'NEON_SHIELD':
        player.hasShield = true;
        this._addFlux(player, 2, player.tileId);
        this.scene.updateShields(this.players);
        outcomeText = `${player.name} activated Neon Shield + gained +2⚡!`;
        break;

      case 'STAR_DISCOUNT':
        player.starDiscount = true;
        outcomeText = `${player.name}'s next Chaos Star costs only 10⚡!`;
        break;

      case 'FREE_ITEM_DROP': {
        const drop = this._pickRandomDropItem();
        if (player.items.length < MAX_ITEMS) {
          player.items.push(drop.id);
          outcomeText = `${player.name} received a free ${drop.icon} ${drop.name}!`;
        } else {
          this._addFlux(player, 5, player.tileId);
          outcomeText = `Loadout full — converted Supply Drop into +5⚡ Flux!`;
        }
        break;
      }

      case 'GLITCH_STORM': {
        const gains = [];
        this.players.forEach((p) => {
          const g = 1 + Math.floor(this.rand() * 6);
          this._addFlux(p, g, p.tileId);
          gains.push(`${p.name} +${g}⚡`);
        });
        outcomeText = `Grid surge: ${gains.join(' · ')}`;
        break;
      }
    }

    this.ui.showChaosCard(player, card, outcomeText);
    this.ui.log(`CHAOS [${card.title}]: ${outcomeText}`, card.color);
    this.ui.renderState(this.getSnapshot());

    if (!(await this._sleep(3000, sid, 'transition'))) return;
    this.ui.hideChaosCard();

    if (extraSteps > 0 && chainDepth < 2) {
      sfx.boost();
      await this._moveSteps(player, extraSteps, sid, chainDepth + 1);
    }
  }

  async _triggerChanceTime(initiator, sid) {
    sfx.bossAlarm();
    this.scene.triggerShake(0.42, 0.32);
    this.scene.focusChaosTile?.(initiator.tileId);
    this.scene.spawnBurst(initiator.tileId, 0xff00c8, 36);
    this.ui.setCutsceneMode?.(true, '🎰 CHANCE TIME!', '#ff00c8');
    this.ui.hostSpeak?.(
      `OH NO YOU DIDN'T! ${initiator.name} just triggered CHANCE TIME — friendships are officially on the line!`,
      'drama',
      3800
    );
    if (this.scene.playChanceTimeIntroCutscene) {
      await this.scene.playChanceTimeIntroCutscene(this.hostFastForward ? 3.2 : 1.0);
      if (sid !== this.sessionId) {
        this.ui.setCutsceneMode?.(false);
        return;
      }
    }
    this.ui.setCutsceneMode?.(false);

    const leftIdx = Math.floor(this.rand() * this.players.length);
    const left = this.players[leftIdx];
    const others = this.players.filter((p) => p.id !== left.id);
    const right = others[Math.floor(this.rand() * others.length)] || this.players[(leftIdx + 1) % this.players.length];

    const ACTIONS = [
      { id: 'SWAP_STARS', label: '🌟 SWAP ALL STARS!' },
      { id: 'SWAP_FLUX', label: '⚡ SWAP ALL FLUX!' },
      { id: 'STEAL_STAR', label: '👑 STEAL 1 STAR!' },
      { id: 'STEAL_FLUX', label: '💰 STEAL 15⚡ FLUX!' },
      { id: 'GIFT_FLUX', label: '🎁 GIFT 10⚡ FLUX!' }
    ];
    const act = ACTIONS[Math.floor(this.rand() * ACTIONS.length)];

    let outcomeText = '';
    if (act.id === 'SWAP_STARS') {
      const tmp = left.stars;
      left.stars = right.stars;
      right.stars = tmp;
      outcomeText = `🌟 ${left.name} & ${right.name} SWAPPED ALL STARS! (${left.stars}★ ↔ ${right.stars}★)`;
    } else if (act.id === 'SWAP_FLUX') {
      const tmp = left.flux;
      left.flux = right.flux;
      right.flux = tmp;
      outcomeText = `⚡ ${left.name} & ${right.name} SWAPPED ALL FLUX! (${left.flux}⚡ ↔ ${right.flux}⚡)`;
    } else if (act.id === 'STEAL_STAR') {
      if (right.stars > 0) {
        right.stars -= 1;
        left.stars += 1;
        outcomeText = `👑 ${left.name} STOLE 1★ STAR from ${right.name}!`;
      } else {
        const amt = Math.min(right.flux, 12);
        right.flux -= amt;
        left.flux += amt;
        outcomeText = `💰 ${right.name} had 0★ — ${left.name} took ${amt}⚡ Flux instead!`;
      }
    } else if (act.id === 'STEAL_FLUX') {
      const amt = Math.min(right.flux, 15);
      right.flux -= amt;
      left.flux += amt;
      outcomeText = `💰 ${left.name} SIPHONED ${amt}⚡ Flux from ${right.name}!`;
    } else {
      const amt = Math.min(left.flux, 10);
      left.flux -= amt;
      right.flux += amt;
      outcomeText = `🎁 Plot Twist! ${left.name} GIFTED ${amt}⚡ Flux to ${right.name}!`;
    }

    if (this.ui.playChanceTime) {
      await this.ui.playChanceTime({
        players: this.players,
        left,
        right,
        actionLabel: act.label,
        outcomeText
      });
      if (sid !== this.sessionId) return;
    }

    sfx.star();
    this.scene.spawnBurst(left.tileId, 0xffe600, 32);
    this.scene.spawnShockwave(left.tileId, left.hex);
    this.scene.spawnBurst(right.tileId, 0xff00c8, 32);
    this.scene.spawnShockwave(right.tileId, right.hex);
    this.scene.updateLeaderCrown?.(this.players);
    this.ui.showBanner(`🎰 CHANCE TIME: ${outcomeText}`, '#ff00c8');
    this.ui.log(`🎰 CHANCE TIME! ${outcomeText}`, '#ff00c8');
    this.ui.renderState(this.getSnapshot());
  }

  async _advanceTurn(sid) {
    if (sid !== this.sessionId) return;

    if (this.turnOrderPos < this.players.length - 1) {
      this.turnOrderPos += 1;
      this.turnIndex = this.turnOrder[this.turnOrderPos] ?? this.turnOrderPos;
      this._beginTurn(sid);
      return;
    }

    const completedRound = this.round;
    const isFinalRound = completedRound >= this.maxRounds;

    if (!isFinalRound && completedRound % this.showdownInterval === 0) {
      await this._runMinigameShowdown(sid);
      if (sid !== this.sessionId) return;
    }

    this._recordRoundSnapshot(`R${completedRound}`);

    if (isFinalRound) {
      this._finishMatch();
      return;
    }

    this.round += 1;
    this.turnOrderPos = 0;
    this.turnIndex = this.turnOrder[0] ?? 0;
    if (this.starMarketCrashRounds > 0) this.starMarketCrashRounds -= 1;
    this.ui.onOutcome?.({ kind: 'NEW_ROUND', round: this.round });

    // Live Per-World Dynamic Board Mechanic (All 8 Worlds have unique round-boundary world events!)
    await this._processWorldRoundEvent(sid);
    if (sid !== this.sessionId) return;
    const wm = this.getWorldEventMeta?.();
    if (wm?.badge) {
      this.ui.setCutsceneMode?.(true, `🌍 ${wm.badge}`, wm.color || '#00e5ff');
      this.ui.hostSpeak?.(`WORLD EVENT on ${this.board.shortName || this.board.name}: ${wm.badge} — stay sharp, heroes!`, 'hype', 3400);
      if (this.scene.playWorldEventCutscene) {
        await this.scene.playWorldEventCutscene({
          focusTileId: 0,
          hexColor: wm.color || '#00e5ff',
          mood: 'hype',
          pace: this.hostFastForward ? 3.2 : 1.0
        });
      }
      this.ui.setCutsceneMode?.(false);
      if (sid !== this.sessionId) return;
    }

    // Trigger OMNIBYTE Boss World Event on Round 4 & Round 8 (or Round 3 on 5-round Blitz)!
    const isBossRound =
      (this.maxRounds <= 5 && this.round === 3) ||
      (this.maxRounds > 5 && (this.round === 4 || this.round === 8 || this.round === 12));
    if (isBossRound) {
      await this._triggerBossEvent(sid);
      if (sid !== this.sessionId) return;
    }

    const overdriveStart = this.maxRounds <= 5 ? this.maxRounds - 1 : this.maxRounds - 2;
    if (!this.overdriveActive && this.round >= overdriveStart) {
      this.overdriveActive = true;
      this.scene.setOverdrive(true);
      this.scene.playCinematicFocus(0, 1800);
      this.scene.spawnShockwave(0, '#ff2a54');
      sfx.overdrive();
      sfx.announce('Final rounds! Chaos Overdrive engaged! Double Flux!');
      sfx.setMusicMode('overdrive');

      // Mario Party Comeback Care Package + 5-Wedge 3D Homestretch Twist Wheel!
      const ranked = [...this.players].sort((a, b) => b.stars - a.stars || b.flux - a.flux);
      const underdog = ranked[ranked.length - 1];
      let underdogNote = 'All Flux tiles, Hubs & Mini-Game rewards are now DOUBLED!';
      if (underdog) {
        this._addFlux(underdog, 5, underdog.tileId);
        let itemMsg = '';
        if (underdog.items.length < MAX_ITEMS) {
          underdog.items.push('DUAL_DICE');
          itemMsg = ' + free 🎲 Dual Dice';
        }
        this.scene.spawnFluxOrbs?.(underdog.tileId, 10);
        this.scene.spawnFloatingText(underdog.tileId, '🎁 UNDERDOG +5⚡!', '#ffe600', underdog.id);
        underdogNote = `Comeback Gift: ${underdog.name} got +5⚡${itemMsg}!`;
        this.ui.log(`🎁 UNDERDOG BOOST: ${underdog.name} received +5⚡${itemMsg} for the Final Rounds!`, '#ffe600');
      }

      const HOMESTRETCH_TWISTS = [
        { id: 'HALF_STARS', icon: '⭐', title: 'HALF-PRICE STARS!', color: '#ffe600', desc: 'Every Chaos Star is 50% OFF for the entire Final Stretch!' },
        { id: 'VAULT_BOOM', icon: '🏦', title: 'MEGA VAULT SURGE!', color: '#facc15', desc: 'The 3D Vault Bank just surged by +18⚡ — race to crack the safe!' },
        { id: 'ARMORY_DROP', icon: '🎁', title: 'TACTICAL AIRDROP!', color: '#00e5ff', desc: 'Free tactical item for every pilot — plus 🚀 Triple Rocket for last place!' },
        { id: 'LUCKY_FEVER', icon: '🍀', title: 'LUCKY SPACE FEVER!', color: '#22c55e', desc: '3 extra Flux spaces just transformed into spinning 🍀 Lucky Spaces!' },
        { id: 'DUEL_MADNESS', icon: '⚡', title: 'ULTIMATE OVERCHARGE!', color: '#ff2a54', desc: '+50% Ult Charge for everyone — and instant 100% MAX ULT for last place!' }
      ];
      const twistIdx = Math.floor(this.rand() * HOMESTRETCH_TWISTS.length);
      const twist = HOMESTRETCH_TWISTS[twistIdx];
      this.homestretchTwist = { id: twist.id, icon: twist.icon, title: twist.title, color: twist.color, desc: twist.desc };

      this.ui.setCutsceneMode?.(true, `🔥 FINAL STRETCH TWIST WHEEL!`, twist.color);
      this.ui.hostSpeak?.(
        `FINAL ${this.maxRounds - this.round + 1} ROUNDS!! ${underdog?.name || 'Our underdog'} steps up to spin the Homestretch Twist Wheel — let's see what shakes up the board!`,
        'drama',
        4200
      );
      if (this.scene.playHomestretchWheelCutscene) {
        await this.scene.playHomestretchWheelCutscene(
          underdog ? underdog.id : 0,
          twistIdx,
          `${twist.icon} ${twist.title}`,
          twist.color,
          this.hostFastForward ? 3.0 : 1.0,
          () => sfx.diceTick()
        );
        if (sid !== this.sessionId) {
          this.ui.setCutsceneMode?.(false);
          return;
        }
      }

      // Apply the winning Homestretch Twist!
      if (twist.id === 'HALF_STARS') {
        this.starMarketCrashRounds = 99;
        sfx.bonusStar?.();
      } else if (twist.id === 'VAULT_BOOM') {
        this.bankJackpot = (this.bankJackpot || 6) + 18;
        this.scene.updateBankJackpot?.(this.bankJackpot);
        sfx.bankJackpot?.();
        const bankTile = this.board.tiles.find((t) => t.type === 'BANK');
        if (bankTile) {
          this.scene.spawnBurst(bankTile.id, 0xfacc15, 42);
          this.scene.spawnShockwave(bankTile.id, '#facc15');
        }
      } else if (twist.id === 'ARMORY_DROP') {
        sfx.bonus?.();
        this.players.forEach((p) => {
          if (p.items.length < MAX_ITEMS) {
            const drop = underdog && p.id === underdog.id ? ITEMS.TRIPLE_TURBO : this._pickRandomDropItem();
            p.items.push(drop.id);
            this.scene.spawnFloatingText(p.tileId, `🎁 ${drop.icon} ${drop.name}!`, drop.color, p.id);
          }
        });
      } else if (twist.id === 'LUCKY_FEVER') {
        sfx.luckySpin?.();
        const candidates = this.board.tiles.filter(
          (t) => t.type === 'COIN' && t.id !== this.starTileId && t.id !== this.secondStarTileId
        );
        const pickedIds = [];
        for (let i = 0; i < 3 && candidates.length > 0; i++) {
          const idx = Math.floor(this.rand() * candidates.length);
          const chosen = candidates.splice(idx, 1)[0];
          chosen.type = 'LUCKY';
          pickedIds.push(chosen.id);
        }
        this.scene.addLuckyTiles3D?.(pickedIds);
      } else if (twist.id === 'DUEL_MADNESS') {
        sfx.ultimateBurst?.();
        this.players.forEach((p) => {
          this._chargeUlt(p, underdog && p.id === underdog.id ? 100 : 50);
          if (underdog && p.id === underdog.id) this._addFlux(p, 6, p.tileId);
          this.scene.spawnBurst(p.tileId, 0xff2a54, 24);
        });
      }
      this.ui.log(`🎡 HOMESTRETCH TWIST [${twist.icon} ${twist.title}]: ${twist.desc}`, twist.color);

      this.ui.showBanner(`🔥 FINAL OVERDRIVE: ${twist.icon} ${twist.title}`, twist.color);
      // Mario Party Final-Stretch Climax: Spawn a 2nd Golden Star on the board with a full 3D cutscene!
      this.secondStarTileId = this._pickNextStarTile(this.starTileId);
      this.scene.setSecondStarTile?.(this.secondStarTileId, true);
      this.ui.setCutsceneMode?.(true, `🔥 DOUBLE STARS + ${twist.icon} ${twist.title}`, '#ff2a54');
      this.ui.hostSpeak?.(
        `${twist.icon} ${twist.title} — PLUS we're dropping a SECOND Golden Star onto ${this.board.name}!`,
        'drama',
        4200
      );
      if (this.scene.playWorldEventCutscene) {
        await this.scene.playWorldEventCutscene({
          focusTileId: this.secondStarTileId,
          hexColor: '#ff2a54',
          mood: 'drama',
          pace: this.hostFastForward ? 3.2 : 1.0,
          secondStarTileId: this.secondStarTileId
        });
        if (sid !== this.sessionId) {
          this.ui.setCutsceneMode?.(false);
          return;
        }
      }
      this.ui.setCutsceneMode?.(false);
      this.ui.showChaosCard(
        { name: 'FINAL STRETCH' },
        { icon: twist.icon, title: `OVERDRIVE: ${twist.title}`, color: twist.color },
        `${twist.desc} ${underdogNote} Plus 2× Flux & a 2ND GOLDEN STAR!`,
        `FINAL ${this.maxRounds - this.round + 1} ROUNDS`
      );
      this.ui.log(`🔥 FINAL ROUNDS OVERDRIVE ENGAGED! All Flux & Nexus payouts DOUBLED!`, '#ff2a54');
      this.ui.renderState(this.getSnapshot());
      if (!(await this._sleep(2800, sid, 'transition'))) return;
      this.ui.hideChaosCard();
    } else {
      this.ui.showBanner(`ROUND ${this.round} / ${this.maxRounds}`, '#00e5ff');
      this.ui.log(`— Round ${this.round} of ${this.maxRounds} begins! —`, '#00e5ff');
      if (!(await this._sleep(1350, sid, 'transition'))) return;
    }

    this._beginTurn(sid);
  }

  async _triggerVolcanoEruption(sid) {
    this.worldState.volcanoPressure = 0;
    sfx.mineExplode();
    this.scene.applyWorldEventVisual?.('volcano', this.worldState, true);
    this.ui.showBanner('🌋 VOLCANO ERUPTION! MAGMA MINES & OBSIDIAN CACHES!', '#ff5500');
    this.ui.log(
      '🌋 VOLCANO ERUPTION! Magma Citadel blew its top — 2 Magma Mines armed & 2 Obsidian Caches (+5⚡) rained down!',
      '#ff5500'
    );

    const minePool = this.board.tiles.filter(
      (t) => t.type !== 'NEXUS' && t.id !== this.starTileId && !this.tileMines.has(t.id)
    );
    for (let k = 0; k < 2 && minePool.length > 0; k++) {
      const picked = minePool.splice(Math.floor(this.rand() * minePool.length), 1)[0];
      this.tileMines.set(picked.id, -1);
      this.scene.spawnBurst(picked.id, 0xff2a54, 22);
    }
    this.scene.syncTileMines(this.tileMines);

    const cachePool = this.board.tiles.filter(
      (t) => t.type !== 'NEXUS' && !this.fluxCaches.has(t.id) && !this.tileMines.has(t.id)
    );
    for (let k = 0; k < 2 && cachePool.length > 0; k++) {
      const picked = cachePool.splice(Math.floor(this.rand() * cachePool.length), 1)[0];
      this.fluxCaches.add(picked.id);
      this.scene.spawnBurst(picked.id, 0xffe600, 22);
    }
    this.scene.syncFluxCaches(this.fluxCaches);

    this.ui.renderState(this.getSnapshot());
    await this._sleep(1550, sid, 'transition');
  }

  async _processWorldRoundEvent(sid) {
    const q = this.board.quirks || {};
    const b = this.board.biome;

    // 1. TROPICAL LAGOON: High Tide (drifts +2 & 3 Caches) <-> Low Tide (-3⚡ Stars!)
    if (q.tideCycles) {
      const isHigh = this.round % 2 === 0;
      this.worldState.tide = isHigh ? 'HIGH' : 'LOW';
      this.scene.applyWorldEventVisual?.('tropical', this.worldState, true);
      if (isHigh) {
        sfx.portal();
        this.ui.showBanner('🌊 HIGH TIDE SURGE! +2 TIDAL DRIFT!', '#38bdf8');
        this.ui.log(
          '🌊 HIGH TIDE: Ocean rose in 3D, drifting every pilot +2 spaces & washing 3 Seashell Caches (+5⚡) ashore!',
          '#38bdf8'
        );
        const pool = this.board.tiles.filter((t) => t.type !== 'NEXUS' && !this.fluxCaches.has(t.id));
        for (let k = 0; k < 3 && pool.length > 0; k++) {
          const picked = pool.splice(Math.floor(this.rand() * pool.length), 1)[0];
          this.fluxCaches.add(picked.id);
        }
        this.scene.syncFluxCaches(this.fluxCaches);
        for (const p of this.players) {
          for (let step = 0; step < 2; step++) {
            const cur = this.board.tiles[p.tileId];
            p.tileId = cur.next[0];
          }
        }
        this.scene.syncAllPositions(this.players);
      } else {
        sfx.coin();
        this.ui.showBanner('🏖️ LOW TIDE! EXPOSED SHOALS — STARS -3⚡!', '#fde047');
        this.ui.log('🏖️ LOW TIDE: Lagoon waters receded — Chaos Stars cost 3⚡ less all round!', '#fde047');
      }
      this.ui.renderState(this.getSnapshot());
      await this._sleep(1550, sid, 'transition');
      return;
    }

    // 2. FROST SUMMIT: Alpine Sun <-> Blizzard Avalanche (+1 glide on all rolls & 3 Frozen Caches!)
    if (q.blizzardCycle) {
      const isBlizzard = this.round % 2 === 0;
      this.worldState.blizzard = isBlizzard;
      this.scene.applyWorldEventVisual?.('frost', this.worldState, true);
      if (isBlizzard) {
        sfx.boost();
        this.ui.showBanner('❄️ BLIZZARD AVALANCHE! +1 GLIDE & 3 CACHES!', '#7dd3fc');
        this.ui.log(
          '❄️ BLIZZARD AVALANCHE: Heavy snow grants +1 glide step on EVERY roll & dropped 3 Frozen Caches (+5⚡)!',
          '#7dd3fc'
        );
        const pool = this.board.tiles.filter((t) => t.type !== 'NEXUS' && !this.fluxCaches.has(t.id));
        for (let k = 0; k < 3 && pool.length > 0; k++) {
          const picked = pool.splice(Math.floor(this.rand() * pool.length), 1)[0];
          this.fluxCaches.add(picked.id);
        }
        this.scene.syncFluxCaches(this.fluxCaches);
      } else {
        sfx.coin();
        this.ui.showBanner('☀️ ALPINE SUN RETURNS — CLEAR ICE CHUTES!', '#bae6fd');
        this.ui.log('☀️ ALPINE SUN: Skies cleared over Glacier Peak!', '#bae6fd');
      }
      this.ui.renderState(this.getSnapshot());
      await this._sleep(1450, sid, 'transition');
      return;
    }

    // 3. VOLCANO KEEP: Live Volcano Pressure Gauge (0/3 -> ERUPTION!)
    if (q.volcanoPressure) {
      this.worldState.volcanoPressure = (this.worldState.volcanoPressure || 0) + 1;
      if (this.worldState.volcanoPressure >= 3) {
        await this._triggerVolcanoEruption(sid);
      } else {
        this.scene.applyWorldEventVisual?.('volcano', this.worldState, false);
        this.ui.showBanner(`🌋 VOLCANO RUMBLES — PRESSURE ${this.worldState.volcanoPressure}/3!`, '#ff7b00');
        this.ui.log(
          `🌋 VOLCANO PRESSURE: Magma Citadel pressure climbed to ${this.worldState.volcanoPressure}/3 (erupts at 3/3)!`,
          '#ff7b00'
        );
        this.ui.renderState(this.getSnapshot());
        await this._sleep(1250, sid, 'transition');
      }
      return;
    }

    // 4. SKY TEMPLE: Calm Skies <-> Golden Tailwind (+2 FREE steps on every dice roll!)
    if (q.tailwindCycle) {
      const isWind = this.round % 2 === 0;
      this.worldState.tailwind = isWind;
      this.scene.applyWorldEventVisual?.('sky', this.worldState, true);
      if (isWind) {
        sfx.boost();
        this.ui.showBanner('🌬️ GOLDEN TAILWIND! +2 FREE STEPS ON EVERY ROLL!', '#facc15');
        this.ui.log('🌬️ GOLDEN TAILWIND: Celestial winds boost EVERY pilot +2 FREE steps on their roll this round!', '#facc15');
      } else {
        sfx.coin();
        this.ui.showBanner('☁️ CALM SKIES — +3⚡ HIGH-ALTITUDE BONUS!', '#e2e8f0');
        this.ui.log('☁️ CALM SKIES: Tailwind subsided — upper cloud platforms still pay +3⚡ Altitude Bonus!', '#e2e8f0');
      }
      this.ui.renderState(this.getSnapshot());
      await this._sleep(1450, sid, 'transition');
      return;
    }

    // 5. HAUNTED MANOR: Horror Land Day/Night Cycle (Twilight Dusk <-> Blood-Moon Midnight!)
    if (q.dayNightCycle) {
      const isNight = this.round % 2 === 0;
      this.worldState.hauntedTime = isNight ? 'MIDNIGHT' : 'DUSK';
      this.scene.applyWorldEventVisual?.('haunted', this.worldState, true);
      if (isNight) {
        sfx.chaos();
        this.ui.showBanner('🌙 BLOOD-MOON MIDNIGHT! -3⚡ SHOP & +5⚡ CHAOS!', '#ff2a54');
        this.ui.log(
          '🌙 MIDNIGHT HAUNTING: Blood-Moon rose over Phantom Manor — Shops are -3⚡ off, Chaos pays +5⚡ & Ghost Tax steals 3⚡!',
          '#ff2a54'
        );
      } else {
        sfx.coin();
        this.ui.showBanner('☀️ TWILIGHT DUSK RETURNS TO PHANTOM MANOR', '#c084fc');
        this.ui.log('☀️ TWILIGHT DUSK: Midnight faded — standard Ghost Tax (2⚡) & +3⚡ Chaos active!', '#c084fc');
      }
      this.ui.renderState(this.getSnapshot());
      await this._sleep(1550, sid, 'transition');
      return;
    }

    // 6. CANDY CIRCUIT: Rotating Sugar Market Special every round!
    if (q.sugarMarket) {
      const modes = ['SUGAR_COMBO', 'DONUT_SALE', 'SUGAR_RUSH'];
      const nextMode = modes[(this.round - 1) % modes.length];
      this.worldState.candyMarket = nextMode;
      this.scene.applyWorldEventVisual?.('candy', this.worldState, true);
      if (nextMode === 'DONUT_SALE') {
        sfx.star();
        this.ui.showBanner('🍩 DONUT SALE! STARS COST ONLY 10⚡ ALL ROUND!', '#ffe600');
        this.ui.log('🍩 CANDY MARKET SPECIAL [DONUT SALE]: Chaos Stars drop to only 10⚡ all round!', '#ffe600');
      } else if (nextMode === 'SUGAR_RUSH') {
        sfx.boost();
        this.ui.showBanner('🚀 SUGAR RUSH! +2 ROLL & 2× FLUX ALL ROUND!', '#2dd4bf');
        this.ui.log('🚀 CANDY MARKET SPECIAL [SUGAR RUSH]: Every roll gets +2 FREE steps & Coin/Vault tiles pay 2× Flux!', '#2dd4bf');
      } else {
        sfx.coin();
        this.ui.showBanner('🍬 SUGAR COMBO ACTIVE — +2⚡ ON FLUX TILES!', '#ff66b2');
        this.ui.log('🍬 CANDY MARKET SPECIAL [SUGAR COMBO]: Holding 10⚡+ grants +2⚡ on Flux/Vault spaces!', '#ff66b2');
      }
      this.ui.renderState(this.getSnapshot());
      await this._sleep(1500, sid, 'transition');
      return;
    }

    // 7. CYBER METRO: Hyper-Monorail Express Countdown (2 -> 1 -> EXPRESS!)
    if (q.monorailCountdown) {
      const prev = this.worldState.monorailCountdown ?? 2;
      const next = prev <= 0 ? 2 : prev - 1;
      this.worldState.monorailCountdown = next;
      if (next === 0) {
        sfx.boost();
        this.scene.applyWorldEventVisual?.('cyber', this.worldState, true);
        this.ui.showBanner('🚝 HYPER-RAIL EXPRESS! +4 SPACES & +6⚡ BONUS!', '#00ffea');
        this.ui.log(
          '🚝 HYPER-RAIL EXPRESS: Cyber Metro express train launched ALL pilots +4 spaces forward & paid +6⚡ Commuter Bonus!',
          '#00ffea'
        );
        for (const p of this.players) {
          for (let step = 0; step < 4; step++) {
            const cur = this.board.tiles[p.tileId];
            p.tileId = cur.next[0];
          }
          this._addFlux(p, 6, p.tileId);
        }
        this.scene.syncAllPositions(this.players);
        this.ui.renderState(this.getSnapshot());
        await this._sleep(1650, sid, 'transition');
      } else {
        this.scene.applyWorldEventVisual?.('cyber', this.worldState, false);
        this.ui.log(`🚝 HYPER-MONORAIL COUNTDOWN: Express launch in ${next} ${next === 1 ? 'round' : 'rounds'}!`, '#00e5ff');
        this.ui.renderState(this.getSnapshot());
      }
      return;
    }

    // 8. CLASSIC v1.0: Multiverse Warp Storm every 2 rounds (Underdog Item Drop + 3 Hyper-Caches!)
    if (q.warpStormCycle) {
      const isStorm = this.round % 2 === 0;
      this.worldState.warpStormActive = isStorm;
      this.scene.applyWorldEventVisual?.('classic_v1', this.worldState, isStorm);
      if (isStorm) {
        sfx.portal();
        const ranked = [...this.players].sort((a, b) => b.stars - a.stars || b.flux - a.flux);
        const underdog = ranked[ranked.length - 1];
        let lootMsg = '';
        if (underdog) {
          if (underdog.items.length < MAX_ITEMS) {
            const drop = this._pickRandomDropItem();
            underdog.items.push(drop.id);
            lootMsg = `${underdog.name} caught a FREE ${drop.icon} ${drop.name}!`;
            this.scene.spawnFloatingText(underdog.tileId, `🌀 +${drop.icon}!`, '#ff2a54', underdog.id);
          } else {
            this._addFlux(underdog, 6, underdog.tileId);
            lootMsg = `${underdog.name} caught +6⚡ Warp Flux!`;
          }
        }
        const pool = this.board.tiles.filter((t) => t.type !== 'NEXUS' && !this.fluxCaches.has(t.id));
        for (let k = 0; k < 3 && pool.length > 0; k++) {
          const picked = pool.splice(Math.floor(this.rand() * pool.length), 1)[0];
          this.fluxCaches.add(picked.id);
        }
        this.scene.syncFluxCaches(this.fluxCaches);
        this.ui.showBanner('🌀 MULTIVERSE WARP STORM! FREE LOOT & 3 CACHES!', '#ff2a54');
        this.ui.log(`🌀 WARP STORM: 3 Hyper-Caches (+5⚡) materialized & ${lootMsg}`, '#ff2a54');
        this.ui.renderState(this.getSnapshot());
        await this._sleep(1550, sid, 'transition');
      } else {
        this.scene.applyWorldEventVisual?.(b, this.worldState, false);
        this.ui.renderState(this.getSnapshot());
      }
    }
  }

  async _triggerBossEvent(sid) {
    this.phase = 'SHOW_CHAOS';
    const ev = BOSS_EVENTS[Math.floor(this.rand() * BOSS_EVENTS.length)];
    sfx.bossAlarm();
    sfx.announce(`Warning! Omnibyte Alert! ${ev.title}!`);
    this.ui.setCutsceneMode?.(true, `👾 OMNIBYTE ALERT: ${ev.title}!`, ev.color || '#ff2a54');
    this.ui.hostSpeak?.(`RED ALERT! OMNIBYTE just warped onto the board — brace for ${ev.title}!`, 'drama', 3800);
    if (this.scene.playBossIntroCutscene) {
      await this.scene.playBossIntroCutscene(ev.color || '#ff2a54', this.hostFastForward ? 3.2 : 1.0);
      if (sid !== this.sessionId) {
        this.ui.setCutsceneMode?.(false);
        return;
      }
    } else {
      this.scene.showBossDrone(true);
    }
    this.ui.setCutsceneMode?.(false);
    this.ui.showBanner(`⚠️ OMNIBYTE ALERT: ${ev.title}!`, ev.color);
    this.ui.showChaosCard({ name: 'OMNIBYTE' }, ev, ev.desc, 'BOSS WORLD EVENT');
    this.ui.log(`⚠️ OMNIBYTE BOSS EVENT [${ev.title}]: ${ev.desc}`, ev.color);

    if (ev.id === 'FLUX_METEOR_RAIN') {
      const pool = this.board.tiles.filter((t) => t.type !== 'NEXUS' && !this.fluxCaches.has(t.id));
      for (let k = 0; k < 5 && pool.length > 0; k++) {
        const idx = Math.floor(this.rand() * pool.length);
        const picked = pool.splice(idx, 1)[0];
        this.fluxCaches.add(picked.id);
        this.scene.spawnBurst(picked.id, 0xffe600, 14);
      }
      this.scene.syncFluxCaches(this.fluxCaches);
    } else if (ev.id === 'ROGUE_MINEFIELD') {
      const pool = this.board.tiles.filter((t) => t.type !== 'NEXUS' && !this.tileMines.has(t.id));
      for (let k = 0; k < 3 && pool.length > 0; k++) {
        const idx = Math.floor(this.rand() * pool.length);
        const picked = pool.splice(idx, 1)[0];
        this.tileMines.set(picked.id, -1); // -1 = Rogue OMNIBYTE Mine (hits everyone!)
        this.scene.spawnBurst(picked.id, 0xff2a54, 14);
      }
      this.scene.syncTileMines(this.tileMines);
    } else if (ev.id === 'HALF_PRICE_STARS') {
      this.starMarketCrashRounds = 1;
    } else if (ev.id === 'QUANTUM_SCRAMBLE') {
      await Promise.all(
        this.players.map((p) => {
          const dest = Math.floor(this.rand() * this.board.tiles.length);
          p.tileId = dest;
          return this.scene.teleportPlayer(p.id, dest);
        })
      );
      if (sid !== this.sessionId) return;
      this.scene.syncAllPositions(this.players);
    }

    this.ui.renderState(this.getSnapshot());
    if (!(await this._sleep(3400, sid, 'transition'))) return;
    this.ui.hideChaosCard();
    this.scene.showBossDrone(false);
  }

  async _runMinigameShowdown(sid) {
    this.phase = 'MINIGAME';
    this._pendingMinigameScores = new Map();
    const deck = this.minigameOrder.length > 0 ? this.minigameOrder : MINIGAME_ROSTER;
    let game = deck[this.minigameCounter % deck.length];
    // In 2v2 Team Mode, prioritize dedicated 2v2 Co-Op Showdowns ~40% of rounds!
    if (this.teamMode && this.rand() < 0.4) {
      const coops = MINIGAME_ROSTER.filter((g) => /2V2|CO-OP/i.test(g.badge || ''));
      if (coops.length > 0) game = coops[this.minigameCounter % coops.length];
    }
    this.minigameCounter += 1;

    // If Crowd Spectators are connected, let them VOTE on 3 candidate Mini-Games for 5 seconds!
    let crowdVoted = false;
    if (this.ui.runCrowdPoll) {
      const candidates = [
        game,
        deck[(this.minigameCounter) % deck.length],
        deck[(this.minigameCounter + 1) % deck.length]
      ];
      const votedId = await this.ui.runCrowdPoll(candidates);
      if (sid !== this.sessionId) return;
      if (votedId) {
        const picked = MINIGAME_ROSTER.find((g) => g.id === votedId);
        if (picked) {
          game = picked;
          crowdVoted = true;
          this.ui.log(`🗳️ CROWD VOTE WINNER: Spectators chose ${game.icon} ${game.title}!`, '#ffe600');
        }
      }
    }

    sfx.setMusicMode('showdown');
    this.ui.renderState(this.getSnapshot());
    this.ui.log(`🎮 ROUND ${this.round} SHOWDOWN: ${game.title}!`, game.color);
    this.ui.setCutsceneMode?.(true, `⚡ WARP TO SHOWDOWN!`, game.color);
    this.ui.hostSpeak?.(
      `Board turns are wrapped — warp engines hot! Everybody blast off to the stage for ${game.icon} ${game.title}!`,
      'hype',
      3400
    );
    if (this.scene.playBoardToMinigameCutscene) {
      await this.scene.playBoardToMinigameCutscene(game.color, this.hostFastForward ? 3.2 : 1.0);
      if (sid !== this.sessionId) {
        this.ui.setCutsceneMode?.(false);
        return;
      }
    }
    this.ui.setCutsceneMode?.(false);
    this.ui.playTransitionWipe?.(`⚡ SHOWDOWN: ${game.shortName || game.title}`, game.color);

    const localHumans = this.players.filter((p) => this.canLocalControl(p));
    const allHumans = this.players.filter((p) => !p.isBot);

    // Iconic Mario Party / LEGO Party Spinning Mini-Game Roulette Stage!
    if (this.ui.showMinigameRoulette) {
      await this.ui.showMinigameRoulette(game, MINIGAME_ROSTER, this.hostFastForward || allHumans.length === 0, crowdVoted);
      if (sid !== this.sessionId) return;
    }

    // In Online mode (or 4-bot headless sim), pre-seed deterministic bot scores; in Local play, live AI bots earn real scores on-screen!
    if (this.mode === 'online' || allHumans.length === 0) {
      this.players.forEach((p) => {
        if (p.isBot) {
          const [minS, span] =
            this.aiDifficulty === 'chaos' ? [0.64, 0.34] : this.aiDifficulty === 'chill' ? [0.28, 0.4] : [0.46, 0.46];
          const botScore = Math.round((minS + this.rand() * span) * 100);
          this._pendingMinigameScores.set(p.id, botScore);
        }
      });
    }

    const completionPromise = new Promise((resolve) => {
      this._minigameDoneResolver = resolve;
    });

    this.ui.startMinigame(
      game.id,
      this.players,
      localHumans,
      (playerId, score) => {
        this.submitMinigameScore(playerId, score);
      },
      this.board.biome,
      this.teamMode
    );

    if (allHumans.length === 0) {
      if (!(await this._sleep(1000, sid))) return;
      if (this._minigameDoneResolver) this._minigameDoneResolver();
    }

    await completionPromise;
    this._minigameDoneResolver = null;
    if (sid !== this.sessionId) return;

    const rewards = this.overdriveActive ? [14, 8, 4, 2] : [10, 6, 3, 1];
    const ranking = this.players
      .map((p) => ({
        player: p,
        score: this._pendingMinigameScores.get(p.id) ?? 50
      }))
      .sort((a, b) => b.score - a.score || a.player.id - b.player.id);

    ranking.forEach((entry, rankIdx) => {
      const bonus = rewards[rankIdx] || 1;
      entry.bonus = bonus;
      entry.player.flux += bonus;
      entry.player.stats.totalFluxEarned += bonus;
      if (rankIdx === 0) entry.player.stats.minigameWins += 1;
    });

    // True 2v2 Team Showdown Synergy Bonus (Team Alpha vs Team Omega combined score!)
    let teamSummary = null;
    if (this.teamMode) {
      const alphaSum = ranking.filter((r) => r.player.teamId === 0).reduce((s, r) => s + r.score, 0);
      const omegaSum = ranking.filter((r) => r.player.teamId === 1).reduce((s, r) => s + r.score, 0);
      if (alphaSum !== omegaSum) {
        const winTeam = alphaSum > omegaSum ? 0 : 1;
        const synBonus = this.overdriveActive ? 6 : 4;
        ranking
          .filter((r) => r.player.teamId === winTeam)
          .forEach((entry) => {
            entry.bonus += synBonus;
            entry.teamBonus = synBonus;
            entry.player.flux += synBonus;
            entry.player.stats.totalFluxEarned += synBonus;
          });
        const winName = winTeam === 0 ? 'TEAM ALPHA' : 'TEAM OMEGA';
        const winHex = winTeam === 0 ? '#00e5ff' : '#ff2a54';
        teamSummary = { winTeam, winName, winHex, alphaSum, omegaSum, synBonus };
        this.ui.log(`🤝 2v2 SHOWDOWN: ${winName} WINS (${alphaSum} vs ${omegaSum}) — +${synBonus}⚡ Team Synergy Bonus!`, winHex);
      }
    }

    sfx.bonus();
    const champ = ranking[0]?.player;
    const last = ranking[ranking.length - 1]?.player;
    if (champ) {
      const quip = teamSummary
        ? `WHAT A CLASH! ${teamSummary.winName} takes the 2v2 Showdown (${teamSummary.alphaSum} vs ${teamSummary.omegaSum}) — +${teamSummary.synBonus}⚡ Team Synergy!`
        : `WHAT A FINISH! ${champ.name} takes 1st place (+${ranking[0].bonus}⚡)${last && last.id !== champ.id ? ` — somebody check on ${last.name}!` : '!'} Back to the board!`;
      this.ui.setCutsceneMode?.(true, `🏆 ${champ.name} WINS THE SHOWDOWN!`, champ.hex || '#ffe600');
      this.ui.hostSpeak?.(quip, 'win', 4000);
      if (this.scene.playMinigameWinnerCutscene) {
        await this.scene.playMinigameWinnerCutscene(champ.id, champ.hex || '#ffe600', this.hostFastForward ? 3.2 : 1.0);
        if (sid !== this.sessionId) {
          this.ui.setCutsceneMode?.(false);
          return;
        }
      }
      this.ui.setCutsceneMode?.(false);
    }
    this.ui.showMinigameResults(ranking, teamSummary);
    if (ranking.length >= 2) {
      this.ui.triggerAfterDark?.('showdown_last', {
        winner: ranking[0]?.player,
        victim: ranking[ranking.length - 1]?.player
      });
    }
    this.ui.onOutcome?.({ kind: 'SHOWDOWN_WIN', winnerId: ranking[0].player.id, winnerName: ranking[0].player.name });
    this.ui.log(
      `Showdown Winner: ${ranking[0].player.name} (${ranking[0].score} pts, +${ranking[0].bonus}⚡)!`,
      ranking[0].player.hex
    );
    this.ui.renderState(this.getSnapshot());

    if (!(await this._sleep(3200, sid, 'transition'))) return;
    this.ui.playTransitionWipe?.('🗺️ BACK TO THE BOARD!', '#00e5ff');
    this.ui.hideMinigame();
    this._pendingMinigameScores = null;
    sfx.setMusicMode(this.overdriveActive ? 'overdrive' : 'board');
  }

  _recordMinigameScore(playerId, score) {
    if (!this._pendingMinigameScores) return;
    this._pendingMinigameScores.set(playerId, score);
    if (this._pendingMinigameScores.size >= this.players.length && this._minigameDoneResolver) {
      this._minigameDoneResolver();
    }
  }

  async _finishMatch() {
    this._clearTurnTimer();
    const sid = this.sessionId;
    this.phase = 'GAME_OVER';
    if (this.mode === 'local') clearSavedMatch();
    this.scene.setCameraMode('menu');
    sfx.setMusicMode('lobby');

    const pickMax = (metricFn) => {
      const sorted = [...this.players].sort((a, b) => metricFn(b) - metricFn(a));
      const best = metricFn(sorted[0]);
      return best > 0 ? sorted[0] : null;
    };

    const preBonusStandings = [...this.players].sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return b.flux - a.flux;
    });

    const bonusAwards = [];
    const fluxKing = pickMax((p) => p.stats.totalFluxEarned);
    if (fluxKing) {
      fluxKing.stars += 1;
      bonusAwards.push({
        icon: '⚡',
        title: 'Flux Tycoon',
        winner: fluxKing,
        detail: `${fluxKing.stats.totalFluxEarned}⚡ harvested`
      });
    }

    const chaosKing = pickMax((p) => p.stats.chaosAndItems);
    if (chaosKing) {
      chaosKing.stars += 1;
      bonusAwards.push({
        icon: '🌀',
        title: 'Chaos Tactician',
        winner: chaosKing,
        detail: `${chaosKing.stats.chaosAndItems} cards & items`
      });
    }

    const arcadeKing = pickMax((p) => p.stats.minigameWins);
    if (arcadeKing) {
      arcadeKing.stars += 1;
      bonusAwards.push({
        icon: '🎮',
        title: 'Arcade Ace',
        winner: arcadeKing,
        detail: `${arcadeKing.stats.minigameWins} Showdown win(s)`
      });
    }

    // Play Dramatic Mario Party / LEGO Party Bonus Star Award Ceremony on the 3D Podium!
    const allBots = this.players.every((p) => p.isBot);
    if (this.ui.playBonusStarCeremony && bonusAwards.length > 0) {
      this.scene.enterVictoryPodium?.(preBonusStandings);
      await this.ui.playBonusStarCeremony(bonusAwards, this.players, this.hostFastForward || allBots);
      if (sid !== this.sessionId) return;
    } else {
      sfx.bonusStar();
    }

    const standings = [...this.players].sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return b.flux - a.flux;
    });
    const teamStandings = this.getTeamStandings();

    // Update persistent Career Profile for local player
    const trackedPilot = this.players.find((p) => this.canLocalControl(p)) || this.players[0];
    const trackedWon = this.teamMode && teamStandings
      ? teamStandings[0].id === trackedPilot.teamId
      : standings[0].id === trackedPilot.id;
    const careerResult = recordMatchResult({
      won: trackedWon,
      stars: trackedPilot.stars,
      fluxEarned: trackedPilot.stats.totalFluxEarned,
      finalFlux: trackedPilot.flux,
      showdownsWon: trackedPilot.stats.minigameWins,
      boardId: this.board.id,
      boardName: this.board.name,
      winnerName: this.teamMode && teamStandings ? teamStandings[0].name : standings[0]?.name,
      winnerHex: this.teamMode && teamStandings ? teamStandings[0].hex : standings[0]?.hex,
      rounds: this.maxRounds,
      online: this.mode === 'online',
      vaultsCracked: trackedPilot.stats.vaultsCracked || 0,
      luckySpins: trackedPilot.stats.luckySpins || 0,
      teamWin: this.teamMode && trackedWon
    });

    // Fun post-match Party Superlatives
    const superlatives = [];
    const highRoller = pickMax((p) => (p.stats.rollsCount > 0 ? p.stats.totalDiceSum / p.stats.rollsCount : 0));
    if (highRoller && highRoller.stats.rollsCount > 0) {
      const avg = (highRoller.stats.totalDiceSum / highRoller.stats.rollsCount).toFixed(1);
      superlatives.push({ icon: '🎲', label: 'High Roller', winner: highRoller, value: `${avg} avg roll` });
    }
    const vaultKing = pickMax((p) => p.stats.vaultsCracked || 0);
    if (vaultKing && (vaultKing.stats.vaultsCracked || 0) > 0) {
      superlatives.push({ icon: '🏦', label: 'Vault Cracker', winner: vaultKing, value: `${vaultKing.stats.vaultsCracked} jackpot(s)` });
    }
    const phantomKing = pickMax((p) => p.stats.shrineHeists || 0);
    if (phantomKing && (phantomKing.stats.shrineHeists || 0) > 0) {
      superlatives.push({ icon: '👻', label: 'Phantom Thief', winner: phantomKing, value: `${phantomKing.stats.shrineHeists} heist(s)` });
    }
    const tollRunner = pickMax((p) => p.stats.tollsPaid || 0);
    if (tollRunner && (tollRunner.stats.tollsPaid || 0) > 0) {
      superlatives.push({ icon: '🌉', label: 'Shortcut Runner', winner: tollRunner, value: `${tollRunner.stats.tollsPaid} toll(s) paid` });
    }
    const duelChamp = pickMax((p) => p.stats.duelsWon);
    if (duelChamp) {
      superlatives.push({ icon: '⚔️', label: 'Duel Ace', winner: duelChamp, value: `${duelChamp.stats.duelsWon} duel win(s)` });
    }
    const unlucky = pickMax((p) => p.stats.trapsHit);
    if (unlucky) {
      superlatives.push({ icon: '💥', label: 'Hazard Magnet', winner: unlucky, value: `${unlucky.stats.trapsHit} trap(s) hit` });
    }

    const winnerAnnounce = this.teamMode && teamStandings
      ? `${teamStandings[0].name} claims the Chaos Verse Crown!`
      : `${standings[0].name} claims the Chaos Verse Crown!`;

    setTimeout(() => {
      sfx.victory();
      sfx.setMusicMode('victory');
      sfx.announce(winnerAnnounce);
    }, 350);
    this.ui.log(`🏆 BONUS STARS AWARDED — ${winnerAnnounce.toUpperCase()}`, '#ffe600');
    this.scene.enterVictoryPodium?.(standings);
    this.ui.hostSpeak?.(
      `LADIES AND GENTLEMEN — YOUR CHAOS VERSE CHAMPION IS ${standings[0]?.name || 'THE WINNER'}!! Fire the fireworks!`,
      'win',
      5000
    );
    this._recordRoundSnapshot('★ Final');
    this.ui.renderState(this.getSnapshot());
    this.ui.showVictoryModal(standings, bonusAwards, careerResult, superlatives, teamStandings, this.roundTimeline);
    this.ui.triggerAfterDark?.('match_end', {
      standings,
      winner: standings[0],
      victim: standings[standings.length - 1]
    });
  }
}
