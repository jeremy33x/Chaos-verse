import { BOARD_LIST, BOARD_SIZES, CHASSIS_OPTIONS, HAT_OPTIONS, getBoard, ITEMS, ITEM_LIST, PLAYER_PRESETS, RULE_MUTATORS, TEAM_META, TILE_TYPES } from './boardData.js';
import { ChaosScene } from './scene.js';
import { clearSavedMatch, GameEngine, loadSavedMatch } from './gameEngine.js';
import { ArcadeMinigameController, MINIGAME_ROSTER, MULTI_ROUND_GAMES } from './minigames.js';
import { TacticalMinimap } from './minimap.js';
import { drawQRToCanvas } from './qrcode.js';
import { ACHIEVEMENTS, BONUS_HERO_UNLOCKS, COSMETIC_AURAS, DICE_SKINS, computeGamerscore, getDiceSkinMeta, getMedalForScore, getRankTitle, isDiceSkinUnlocked, isHeroUnlocked, loadProfile, purchaseDiceSkin, purchaseHero, recordPartyCupResult, setEquippedAura, setEquippedDiceSkin, toggleFavoriteGame } from './profile.js';
import { AFTER_DARK_MODES, getAfterDarkMeta, getSortedSessionStandings, loadAfterDarkMode, loadPartySession, pickAfterDarkPrompt, recordSessionMatch, recordSessionPenalty, resetPartySession, saveAfterDarkMode } from './afterDark.js';
import { HOST_PERSONAS, sfx } from './audio.js';
import { gamepad } from './gamepad.js';
import { buildVictoryScorecardPayload, shareOrDownloadScorecard } from './scorecard.js';
import { cvIcon } from './icons.js';

const NEON_PAINTS = [
  { color: 0xff2a54, hex: '#ff2a54' },
  { color: 0x00e5ff, hex: '#00e5ff' },
  { color: 0xffe600, hex: '#ffe600' },
  { color: 0xbd00ff, hex: '#bd00ff' },
  { color: 0x00ff9d, hex: '#00ff9d' },
  { color: 0xff7b00, hex: '#ff7b00' },
  { color: 0xff00c8, hex: '#ff00c8' },
  { color: 0xe2e8f0, hex: '#e2e8f0' }
];

const $ = (id) => document.getElementById(id);

const unlockOnce = () => {
  sfx.unlock();
  window.removeEventListener('pointerdown', unlockOnce);
  window.removeEventListener('keydown', unlockOnce);
};
window.addEventListener('pointerdown', unlockOnce);
window.addEventListener('keydown', unlockOnce);

const scene = new ChaosScene($('canvas-container'));
const minimap = new TacticalMinimap($('minimap-canvas'));
const socket = typeof window.io === 'function' ? window.io() : null;

const minigameUI = new ArcadeMinigameController(
  {
    modal: $('minigame-modal'),
    badge: $('mg-badge'),
    title: $('mg-title'),
    subtitle: $('mg-subtitle'),
    timer: $('mg-timer'),
    liveScores: $('mg-live-scores'),
    signalBanner: $('mg-signal-banner'),
    playArea: $('mg-play-area'),
    activePilot: $('mg-active-pilot'),
    triviaDeck: $('mg-trivia-deck'),
    triviaQ: $('mg-trivia-q'),
    triviaQuestion: $('mg-trivia-q'),
    triviaGrid: $('mg-trivia-grid'),
    feedback: $('mg-feedback'),
    practiceControls: $('mg-practice-controls'),
    resultsArea: $('mg-results-area'),
    resultsList: $('mg-results-list'),
    briefingCard: $('mg-briefing-card'),
    briefingIcon: $('mg-briefing-icon'),
    briefingKicker: $('mg-briefing-kicker'),
    briefingTitle: $('mg-briefing-title'),
    briefingDesc: $('mg-briefing-desc'),
    briefingCtrls: $('mg-briefing-ctrls'),
    briefingPlayers: $('mg-briefing-players'),
    briefingAuto: $('mg-briefing-auto'),
    btnReady: $('btn-mg-ready')
  },
  scene
);

let profile = loadProfile();
let localConfig = PLAYER_PRESETS.map((p) => ({ ...p, name: p.defaultName }));
let localMaxRounds = 10;
let localShowdownEvery = 2;
let localAiDifficulty = 'pro';
let localTeamMode = false;
let localMutators = {
  highRoller: false,
  alwaysDual: false,
  cheapStars: false,
  chaosFrenzy: false,
  phantomFever: false,
  jackpotRush: false
};
let selectedBoardId = 'TROPICAL_LAGOON';
let selectedBoardSize = 'standard';
let lastLocalMatchConfig = null;
let currentRoom = null;
let couchRoomCode = null;
let serverLanBaseUrl = window.location.origin;
let latestCrowdInfo = { spectatorCount: 0, controllerCount: 0, spectators: [], controllers: [] };
let cameraOverview = false;
let bannerTimer = null;
let pendingPrecisionItemIdx = null;

// ==================== CYBER DUEL QUICK-DRAW CONTROLLER ====================
const duelUI = {
  active: false,
  state: 'IDLE', // 'WAIT' | 'GO' | 'DONE'
  matchupText: '',
  goTime: 0,
  timer: null,
  autoFailTimer: null,
  botMs: 320,
  onResolve: null,

  start(challenger, defender, wager, botTargetMs, humanIsChallenger, onResolve, isOverdrive = false) {
    this.active = true;
    this.state = 'WAIT';
    this.matchupText = `${isOverdrive ? '⚡ 2× ' : ''}${challenger.name} vs ${defender.name} (${wager}⚡)`;
    this.botMs = botTargetMs;
    this.onResolve = onResolve;

    const humanName = humanIsChallenger ? challenger.name : defender.name;
    const ultBonus = isOverdrive ? '35%' : '20%';
    $('duel-matchup').innerHTML = `${isOverdrive ? '<span style="color:var(--gold)">⚡ 2× </span>' : ''}<span style="color:${challenger.hex}">${challenger.name}</span> vs <span style="color:${defender.hex}">${defender.name}</span>`;
    $('duel-wager-text').textContent = `${humanName}: Wait for STRIKE! Beat rival's reflex to steal ${wager}⚡ + ${ultBonus} Ult!`;
    const pad = $('btn-duel-strike');
    pad.textContent = 'HOLD STEADY...';
    pad.classList.remove('go');
    $('duel-status').textContent = 'Do NOT press early! Ready SPACE / Tap / Xbox A...';
    $('duel-modal').classList.remove('hidden');

    const delay = 1100 + Math.random() * 1450;
    clearTimeout(this.timer);
    clearTimeout(this.autoFailTimer);
    this.timer = setTimeout(() => {
      if (!this.active || this.state !== 'WAIT') return;
      this.state = 'GO';
      this.goTime = performance.now();
      sfx.quickDrawGo();
      vibrateTouch([35, 25, 45]);
      scene.triggerDuelClash3D?.();
      pad.textContent = '⚔️ STRIKE NOW! ⚔️';
      pad.classList.add('go');
      $('duel-status').textContent = 'SLAM SPACE / TAP / XBOX A!';
      broadcastTvStateToPhones(engine.getSnapshot());
      // Deadlock-proof timeout if player never strikes after GO!
      this.autoFailTimer = setTimeout(() => {
        if (!this.active || this.state !== 'GO') return;
        this.state = 'DONE';
        sfx.trap();
        pad.textContent = 'TOO SLOW!';
        $('duel-status').textContent = `Rival struck in ${this.botMs} ms!`;
        setTimeout(() => {
          const cb = this.onResolve;
          this.hide();
          if (cb) cb(false);
        }, 780);
      }, Math.max(1500, this.botMs + 1150));
    }, delay);
  },

  strike() {
    if (!this.active || this.state === 'DONE') return;
    clearTimeout(this.timer);
    clearTimeout(this.autoFailTimer);
    const pad = $('btn-duel-strike');

    if (this.state === 'WAIT') {
      this.state = 'DONE';
      sfx.laserHit();
      vibrateTouch([65, 35, 65]);
      pad.textContent = 'FALSE START!';
      $('duel-status').textContent = 'Too early — Rival wins the Cyber Duel!';
      setTimeout(() => {
        const cb = this.onResolve;
        this.hide();
        if (cb) cb(false);
      }, 750);
      return;
    }

    if (this.state === 'GO') {
      this.state = 'DONE';
      const ms = Math.round(performance.now() - this.goTime);
      const won = ms <= this.botMs;
      if (won) {
        sfx.star();
        gamepad.rumble(120, 0.4, 0.6);
        vibrateTouch([30, 25, 70]);
        pad.textContent = `VICTORY · ${ms} ms!`;
        $('duel-status').textContent = `Faster than rival (${this.botMs} ms)!`;
      } else {
        sfx.trap();
        vibrateTouch(55);
        pad.textContent = `OUTDRAWN · ${ms} ms`;
        $('duel-status').textContent = `Rival struck in ${this.botMs} ms!`;
      }
      setTimeout(() => {
        const cb = this.onResolve;
        this.hide();
        if (cb) cb(won);
      }, 850);
    }
  },

  hide() {
    this.active = false;
    this.state = 'IDLE';
    clearTimeout(this.timer);
    clearTimeout(this.autoFailTimer);
    $('duel-modal').classList.add('hidden');
  }
};

// ==================== PREVIEW SCENE HELPER ====================
let previewBoardSeed = Math.floor(Math.random() * 900000) + 100000;

function rerollPreviewSeed() {
  previewBoardSeed = Math.floor(Math.random() * 900000) + 100000;
  return previewBoardSeed;
}

function refreshLobbyPreview(boardId = selectedBoardId, boardSize = selectedBoardSize, seed = previewBoardSeed) {
  scene.clearHeroTurntable3D?.();
  scene.loadBoard(boardId, boardSize, seed);
  const b = getBoard(boardId, boardSize, seed);
  sfx.setBiome(b.biome);
  document.documentElement.style.setProperty('--cyan', b.accent || '#00e5ff');
  const previewPlayers = localConfig.map((p, idx) => ({
    ...p,
    tileId: Math.min(b.tiles.length - 1, idx * Math.max(4, Math.floor(b.tiles.length / 5))),
    hasShield: p.shape === 'sentinel',
    auraId: idx === 0 ? profile.equippedAura : 'DEFAULT'
  }));
  scene.initPlayers(previewPlayers);
  scene.setStarTile(Math.min(b.tiles.length - 1, Math.floor(b.tiles.length / 3)), false);
}

// Fast zero-flicker 3D Hero rebuild + close-up Garage Turntable Spotlight!
function refreshLobbyHeroesOnly(showcaseIdx = null) {
  if (engine.phase !== 'IDLE') return;
  const b = scene.board || getBoard(selectedBoardId, selectedBoardSize, previewBoardSeed);
  const previewPlayers = localConfig.map((p, idx) => ({
    ...p,
    tileId: Math.min(b.tiles.length - 1, idx * Math.max(4, Math.floor(b.tiles.length / 5))),
    hasShield: p.shape === 'sentinel',
    auraId: idx === 0 ? profile.equippedAura : 'DEFAULT'
  }));
  scene.initPlayers(previewPlayers);
  if (showcaseIdx !== null && localConfig[showcaseIdx]) {
    scene.showcaseHeroTurntable3D?.(showcaseIdx, localConfig[showcaseIdx].hex || '#00e5ff', 5600);
  }
}

// ==================== CAREER PROFILE UI & XBOX ACHIEVEMENT TOASTS ====================
const _achToastQueue = [];
let _achToastShowing = false;

function _pumpAchievementToastQueue() {
  if (_achToastShowing || _achToastQueue.length === 0) return;
  const rack = $('achievement-toast-rack');
  if (!rack) {
    _achToastQueue.length = 0;
    return;
  }
  _achToastShowing = true;
  const item = _achToastQueue.shift();
  const el = document.createElement('div');
  el.className = `ach-toast${item.isAura ? ' is-aura' : ''}`;
  el.innerHTML = `
    <div class="ach-medallion">${item.icon || '🏆'}</div>
    <div class="ach-body">
      <div class="ach-kicker">${item.isAura ? '✨ COSMETIC AURA UNLOCKED' : '🏆 ACHIEVEMENT UNLOCKED'}</div>
      <div class="ach-title-row">
        <span class="ach-title">${item.title}</span>
        ${item.gs ? `<span class="ach-gs-pill">+${item.gs}G</span>` : ''}
      </div>
      <div class="ach-desc">${item.desc || ''}</div>
    </div>
  `;
  rack.appendChild(el);
  sfx.achievementUnlock?.();
  vibrateTouch([24, 30, 40]);

  setTimeout(() => {
    el.classList.add('leaving');
    setTimeout(() => {
      el.remove();
      _achToastShowing = false;
      _pumpAchievementToastQueue();
    }, 390);
  }, 3600);
}

function queueAchievementToasts({ achievements = [], auras = [], heroes = [] } = {}) {
  (achievements || []).forEach((a) => {
    _achToastQueue.push({
      isAura: false,
      icon: a.icon || '🏆',
      title: a.title,
      gs: a.gs || 50,
      desc: a.desc || ''
    });
  });
  (heroes || []).forEach((h) => {
    _achToastQueue.push({
      isAura: true,
      icon: h.icon || '🤖',
      title: `HERO UNLOCKED: ${h.name || h.label}`,
      gs: 0,
      desc: h.tagline || 'Ready to deploy on the 3D Hero Select Stage!'
    });
  });
  (auras || []).forEach((aura) => {
    _achToastQueue.push({
      isAura: true,
      icon: aura.icon || '✨',
      title: aura.name,
      gs: 0,
      desc: aura.unlockText || 'Equip in Career Profile!'
    });
  });
  _pumpAchievementToastQueue();
}

function getUnlockedChassisOptions() {
  return CHASSIS_OPTIONS.filter((c) => isHeroUnlocked(profile, c.id));
}

let activeVaultTab = 'heroes';

function syncVaultButtons() {
  const coins = profile?.chaosCoins || 0;
  const lockedHeroes = BONUS_HERO_UNLOCKS.filter((h) => !isHeroUnlocked(profile, h.id));
  const lockedDice = DICE_SKINS.filter((d) => !isDiceSkinUnlocked(profile, d.id));
  const affordable =
    lockedHeroes.filter((h) => coins >= h.price).length +
    lockedDice.filter((d) => coins >= d.price).length;
  const wsBtn = $('btn-ws-vault');
  const hsBtn = $('btn-hs-vault');
  if (wsBtn) {
    wsBtn.textContent = affordable > 0 ? `🏪 VAULT · ${affordable} READY! (${coins}🪙)` : `🏪 VAULT · ${coins}🪙`;
    wsBtn.classList.toggle('can-afford', affordable > 0);
  }
  if (hsBtn) {
    hsBtn.textContent = affordable > 0 ? `🏪 HERO VAULT · ${affordable} READY! (${coins}🪙)` : `🏪 HERO VAULT · ${coins}🪙`;
    hsBtn.classList.toggle('can-afford', affordable > 0);
  }
}

function equipHeroToSlot(slotIdx, heroId) {
  const i = Math.max(0, Math.min(localConfig.length - 1, slotIdx));
  const chassis = CHASSIS_OPTIONS.find((c) => c.id === heroId);
  if (!chassis) return;
  const presetMatch = PLAYER_PRESETS.find((p) => p.shape === heroId);
  const template = presetMatch || chassis;
  localConfig[i].shape = heroId;
  localConfig[i].passiveName = template.passiveName || 'Hero Core';
  localConfig[i].passiveDesc = template.passiveDesc || '';
  localConfig[i].ultName = template.ultName || 'OVERCLOCK';
  localConfig[i].ultIcon = template.ultIcon || '⚡';
  localConfig[i].ultDesc = template.ultDesc || '';
  renderLocalSetup();
  renderFighterTray?.();
  if (!$('hero-stage-overlay')?.classList.contains('hidden')) {
    scene.updateHeroSelectStage3D?.(_buildPreviewPilots(), i, i);
  } else if (engine.phase === 'IDLE') {
    refreshLobbyHeroesOnly(i);
  }
}

function renderHeroVault() {
  profile = loadProfile();
  syncVaultButtons();
  const coins = profile.chaosCoins || 0;
  const unlockedHeroesCount = CHASSIS_OPTIONS.filter((c) => isHeroUnlocked(profile, c.id)).length;
  const unlockedDiceCount = DICE_SKINS.filter((d) => isDiceSkinUnlocked(profile, d.id)).length;
  if ($('vault-coin-balance')) $('vault-coin-balance').textContent = `🪙 ${coins} COINS`;
  if ($('vault-unlock-count')) {
    $('vault-unlock-count').textContent =
      activeVaultTab === 'dice'
        ? `${unlockedDiceCount} / ${DICE_SKINS.length} DICE SKINS`
        : `${unlockedHeroesCount} / ${CHASSIS_OPTIONS.length} HEROES`;
  }
  $('vault-tab-heroes')?.classList.toggle('active', activeVaultTab === 'heroes');
  $('vault-tab-dice')?.classList.toggle('active', activeVaultTab === 'dice');

  const grid = $('hero-vault-grid');
  if (!grid) return;

  if (activeVaultTab === 'dice') {
    const equippedId = profile.equippedDiceSkin || 'CLASSIC';
    grid.innerHTML = DICE_SKINS.map((d) => {
      const unlocked = isDiceSkinUnlocked(profile, d.id);
      const equipped = equippedId === d.id;
      const canBuy = coins >= d.price;
      const actionHtml = equipped
        ? `<button type="button" class="vault-equip-btn" disabled style="opacity:0.85; cursor:default;">✅ EQUIPPED ON 3D BOARD</button>`
        : unlocked
        ? `<button type="button" class="vault-equip-btn" data-equip-dice="${d.id}">🎲 EQUIP 3D DICE SKIN</button>`
        : `<button type="button" class="vault-buy-btn" data-buy-dice="${d.id}" ${canBuy ? '' : 'disabled'}>
            ${canBuy ? `🪙 UNLOCK FOR ${d.price} COINS` : `🔒 NEED ${d.price - coins} MORE 🪙 (${d.price}🪙)`}
          </button>`;
      return `
        <div class="vault-hero-card ${unlocked ? 'unlocked' : ''}" style="--vh-color:${d.border}">
          <div class="vault-card-head">
            <div class="vault-hero-name">${d.icon} ${d.name}</div>
            <span class="vault-rarity-pill">${d.rarity}</span>
          </div>
          <div class="vault-hero-tagline">${d.tagline}</div>
          <div class="vault-hero-kit" style="display:flex; align-items:center; gap:10px;">
            <span style="display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:8px; background:${d.bg}; border:2.5px solid ${d.border}; color:${d.pip}; font-family:var(--font-display); font-size:18px; box-shadow:0 0 14px ${d.border}66;">6</span>
            <span>Transforms both the floating <strong>Ready-to-Punch 3D Dice Block</strong> &amp; <strong>Tumbling Roll Cutscene Die</strong>!</span>
          </div>
          <div class="vault-action-row">${actionHtml}</div>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-buy-dice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = purchaseDiceSkin(btn.dataset.buyDice);
        if (!res.ok) {
          sfx.trap?.();
          uiCallbacks.showBanner(`🔒 ${res.reason}`, '#ff2a54');
          return;
        }
        profile = res.profile;
        scene.setDiceSkin?.(res.skin);
        sfx.bankJackpot?.();
        sfx.achievementUnlock?.();
        renderHeroVault();
        queueAchievementToasts({ auras: [{ icon: res.skin.icon, name: `3D DIE: ${res.skin.name}`, unlockText: 'Equipped on the 3D Board!' }] });
      });
    });

    grid.querySelectorAll('[data-equip-dice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile = setEquippedDiceSkin(btn.dataset.equipDice);
        const skin = getDiceSkinMeta(profile.equippedDiceSkin);
        scene.setDiceSkin?.(skin);
        sfx.diceLand?.(6);
        renderHeroVault();
        uiCallbacks.showBanner(`${skin.icon} ${skin.name.toUpperCase()} DIE EQUIPPED!`, skin.border);
      });
    });
    return;
  }

  grid.innerHTML = BONUS_HERO_UNLOCKS.map((h) => {
    const meta = CHASSIS_OPTIONS.find((c) => c.id === h.id) || {};
    const unlocked = isHeroUnlocked(profile, h.id);
    const canBuy = coins >= h.price;
    const actionHtml = unlocked
      ? `<button type="button" class="vault-equip-btn" data-equip-hero="${h.id}">✅ UNLOCKED — EQUIP ON P${focusedHeroSlot + 1}</button>`
      : `<button type="button" class="vault-buy-btn" data-buy-hero="${h.id}" ${canBuy ? '' : 'disabled'}>
          ${canBuy ? `🪙 UNLOCK FOR ${h.price} COINS` : `🔒 NEED ${h.price - coins} MORE 🪙 (${h.price}🪙)`}
        </button>`;
    return `
      <div class="vault-hero-card ${unlocked ? 'unlocked' : ''}" style="--vh-color:${h.color}">
        <div class="vault-card-head">
          <div class="vault-hero-name">${h.icon} ${h.name}</div>
          <span class="vault-rarity-pill">${h.rarity}</span>
        </div>
        <div class="vault-hero-tagline">${h.tagline}</div>
        <div class="vault-hero-kit">
          <div><strong>Passive — ${meta.passiveName || ''}:</strong> ${meta.passiveDesc || ''}</div>
          <div style="margin-top:3px;"><strong>Ult — ${meta.ultIcon || '⚡'} ${meta.ultName || ''}:</strong> ${meta.ultDesc || ''}</div>
        </div>
        <div class="vault-free-path">🏆 Free Trophy Shortcut: ${h.freeLabel}</div>
        <div class="vault-action-row">${actionHtml}</div>
      </div>`;
  }).join('');

  grid.querySelectorAll('[data-buy-hero]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buyHero;
      const res = purchaseHero(id);
      if (!res.ok) {
        sfx.trap?.();
        uiCallbacks.showBanner(`🔒 ${res.reason}`, '#ff2a54');
        return;
      }
      profile = res.profile;
      sfx.bankJackpot?.();
      sfx.achievementUnlock?.();
      vibrateTouch([35, 30, 55]);
      renderCareerUI();
      renderHeroVault();
      equipHeroToSlot(focusedHeroSlot, id);
      queueAchievementToasts({ heroes: [res.hero] });
    });
  });

  grid.querySelectorAll('[data-equip-hero]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.equipHero;
      sfx.coin();
      equipHeroToSlot(focusedHeroSlot, id);
      $('hero-vault-modal')?.classList.add('hidden');
      const h = BONUS_HERO_UNLOCKS.find((x) => x.id === id);
      uiCallbacks.showBanner(`${h?.icon || '🤖'} ${h?.name?.toUpperCase() || id} EQUIPPED ON P${focusedHeroSlot + 1}!`, h?.color || '#00ff9d');
    });
  });
}

function openHeroVault() {
  sfx.click();
  renderHeroVault();
  $('hero-vault-modal')?.classList.remove('hidden');
}

$('btn-ws-vault')?.addEventListener('click', openHeroVault);
$('btn-hs-vault')?.addEventListener('click', openHeroVault);
$('vault-tab-heroes')?.addEventListener('click', () => {
  sfx.click();
  activeVaultTab = 'heroes';
  renderHeroVault();
});
$('vault-tab-dice')?.addEventListener('click', () => {
  sfx.click();
  activeVaultTab = 'dice';
  renderHeroVault();
});
$('btn-close-hero-vault')?.addEventListener('click', () => {
  sfx.click();
  $('hero-vault-modal')?.classList.add('hidden');
});

// ==================== 🍻 AFTER DARK & PARTY NIGHT SESSION BOARD ====================
let afterDarkMode = loadAfterDarkMode();
let lastAfterDarkAt = 0;
let afterDarkPhoneSeq = 0;
let latestAfterDarkAlert = null;

function syncAfterDarkUI() {
  const meta = getAfterDarkMeta(afterDarkMode);
  const chip = $('btn-ws-afterdark');
  if (chip) {
    chip.textContent = meta.label;
    chip.classList.toggle('is-active', afterDarkMode !== 'off');
    chip.style.setProperty('--ad-color', meta.color);
  }
  const hudPill = $('hud-afterdark-pill');
  if (hudPill) {
    hudPill.classList.toggle('hidden', afterDarkMode === 'off');
    hudPill.textContent = `🍻 ${meta.short}`;
    hudPill.style.borderColor = meta.color;
    hudPill.style.color = meta.color;
  }
}

function renderSessionBoardModal() {
  const s = loadPartySession();
  const rows = getSortedSessionStandings(s);
  if ($('session-match-count')) {
    $('session-match-count').textContent = `${s.matches} MATCH${s.matches === 1 ? '' : 'ES'} TONIGHT`;
  }
  const mvp = rows[0] || null;
  const victim = [...rows].sort((a, b) => b.penalties - a.penalties)[0] || null;
  const awardsEl = $('session-awards-row');
  if (awardsEl) {
    awardsEl.innerHTML = `
      <div class="session-award-pill">
        <div class="session-award-lbl">👑 PARTY NIGHT MVP</div>
        <div class="session-award-val" style="color:${mvp?.hex || 'var(--gold)'}">${mvp ? `${mvp.name} (${mvp.wins}W · ${mvp.stars}★)` : 'Play a match!'}</div>
      </div>
      <div class="session-award-pill">
        <div class="session-award-lbl">🍻 HEAVYWEIGHT VICTIM</div>
        <div class="session-award-val" style="color:#ff00c8">${victim && victim.penalties > 0 ? `${victim.name} (${victim.penalties} Penalties)` : 'None yet!'}</div>
      </div>
    `;
  }
  const listEl = $('session-standings-list');
  if (listEl) {
    if (rows.length === 0) {
      listEl.innerHTML = `<div style="text-align:center; padding:18px 8px; color:var(--muted); font-size:12.5px;">No Party Night stats yet! Finish a match or turn on <strong>🔞 After Dark</strong> to track tonight’s legends &amp; victims.</div>`;
    } else {
      const medals = ['👑', '🥈', '🥉', '4️⃣'];
      listEl.innerHTML = rows.map((r, i) => `
        <div class="session-row" style="--sr-col:${r.hex || '#00e5ff'}">
          <div class="session-row-name">${medals[i] || `#${i + 1}`} <span style="color:${r.hex || '#fff'}">${r.name}</span></div>
          <div class="session-row-stats">
            <span style="color:var(--gold);">🏆 ${r.wins}W</span>
            <span style="color:var(--cyan);">★ ${r.stars}</span>
            <span style="color:var(--emerald);">🎮 ${r.showdowns}</span>
            <span style="color:#ff00c8;">🍻 ${r.penalties}</span>
          </div>
        </div>
      `).join('');
    }
  }
}

function openSessionBoard() {
  sfx.click();
  renderSessionBoardModal();
  $('session-board-modal')?.classList.remove('hidden');
}

$('btn-ws-afterdark')?.addEventListener('click', () => {
  const idx = AFTER_DARK_MODES.findIndex((m) => m.id === afterDarkMode);
  const next = AFTER_DARK_MODES[(idx + 1) % AFTER_DARK_MODES.length];
  afterDarkMode = saveAfterDarkMode(next.id);
  sfx.click();
  syncAfterDarkUI();
  if (afterDarkMode !== 'off') {
    uiCallbacks.showBanner(`🔞 AFTER DARK: ${next.short} MODE ARMED!`, next.color);
  } else {
    uiCallbacks.showBanner('AFTER DARK MODE OFF', '#8ea4cc');
  }
});
$('hud-afterdark-pill')?.addEventListener('click', openSessionBoard);
$('btn-victory-session')?.addEventListener('click', openSessionBoard);
$('btn-close-session')?.addEventListener('click', () => {
  sfx.click();
  $('session-board-modal')?.classList.add('hidden');
});
$('btn-reset-session')?.addEventListener('click', () => {
  sfx.click();
  resetPartySession();
  renderSessionBoardModal();
  uiCallbacks.showBanner('🔄 PARTY NIGHT BOARD RESET!', '#ff00c8');
});

window.addEventListener('cv:achievements', (e) => {
  renderCareerUI();
  queueAchievementToasts(e.detail || {});
});

function renderCareerUI() {
  profile = loadProfile();
  const title = getRankTitle(profile.level);
  const gs = computeGamerscore(profile);
  const careerTxt = `🏆 LVL ${profile.level} · ${gs.earned}G`;
  $('btn-open-career').textContent = careerTxt;
  if ($('btn-ws-career')) $('btn-ws-career').textContent = careerTxt;
  syncVaultButtons();

  $('career-rank-title').textContent = `LVL ${profile.level} · ${title.toUpperCase()} · ${gs.earned}/${gs.total}G`;
  const xpInLevel = profile.xp % 150;
  $('career-xp-label').textContent = `${xpInLevel} / 150 XP to Level ${profile.level + 1} (${profile.xp} Total XP)`;
  $('career-xp-fill').style.width = `${Math.round((xpInLevel / 150) * 100)}%`;

  const winPct = profile.matchesPlayed > 0 ? Math.round((profile.wins / profile.matchesPlayed) * 100) : 0;
  $('career-stats-grid').innerHTML = [
    { val: profile.matchesPlayed, lbl: 'Matches' },
    { val: `${profile.wins} (${winPct}%)`, lbl: 'Wins' },
    { val: `★ ${profile.totalStars}`, lbl: 'Stars' },
    { val: `🔥 ${profile.winStreak || 0} / ${profile.bestStreak || 0}`, lbl: 'Streak / Best' }
  ]
    .map(
      (s) => `
      <div class="career-stat-box">
        <div class="career-stat-val">${s.val}</div>
        <div class="career-stat-lbl">${s.lbl}</div>
      </div>`
    )
    .join('');

  $('career-aura-grid').innerHTML = COSMETIC_AURAS.map((a) => {
    const unlocked = a.isUnlocked(profile);
    const equipped = profile.equippedAura === a.id;
    return `
      <button class="aura-card ${equipped ? 'equipped' : ''} ${unlocked ? '' : 'locked'}" data-aura-id="${a.id}" ${unlocked ? '' : 'disabled'}>
        <div style="display:flex; justify-content:space-between; font-weight:900; font-size:12.5px; color:${a.color}">
          <span>${a.icon} ${a.name}</span>
          <span>${equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : '🔒'}</span>
        </div>
        <div style="font-size:10.5px; color:var(--muted); margin-top:3px;">${a.unlockText}</div>
      </button>`;
  }).join('');

  $('career-aura-grid').querySelectorAll('.aura-card:not(:disabled)').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.coin();
      profile = setEquippedAura(btn.dataset.auraId);
      renderCareerUI();
      if (engine.phase === 'IDLE') refreshLobbyHeroesOnly(0);
    });
  });

  const earnedSet = new Set(profile.unlockedAchievements || []);
  $('career-trophy-count').textContent = `${earnedSet.size}/${ACHIEVEMENTS.length} · ${gs.earned}/${gs.total}G`;
  $('career-trophy-grid').innerHTML = ACHIEVEMENTS.map((a) => {
    const earned = earnedSet.has(a.id);
    return `
      <div class="trophy-chip ${earned ? 'earned' : 'locked'}">
        <div style="font-weight:900; color:${earned ? 'var(--gold)' : '#fff'}">${earned ? a.icon : '🔒'} ${a.title} <span class="trophy-gs-badge">${a.gs || 50}G</span></div>
        <div style="color:var(--muted); font-size:10px;">${a.desc}</div>
      </div>`;
  }).join('');

  // 🌍 8-World Hall of Fame Records
  const worldRecs = profile.worldRecords || {};
  const exploredCount = BOARD_LIST.filter((b) => (worldRecs[b.id]?.played || 0) > 0 || (profile.worldsPlayed || []).includes(b.id)).length;
  if ($('career-world-summary')) $('career-world-summary').textContent = `${exploredCount} / ${BOARD_LIST.length} Explored`;
  if ($('career-world-records')) {
    $('career-world-records').innerHTML = BOARD_LIST.map((b) => {
      const r = worldRecs[b.id];
      const visited = (r?.played || 0) > 0 || (profile.worldsPlayed || []).includes(b.id);
      return `
        <div class="world-rec-chip ${visited ? 'explored' : 'unexplored'}">
          <div style="min-width:0;">
            <div style="font-weight:900; color:${b.accent || '#fff'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${b.name}</div>
            <div style="font-size:10px; color:var(--muted);">${r?.played ? `${r.wins}W / ${r.played} played` : visited ? 'Visited' : 'Unexplored'}</div>
          </div>
          <div style="text-align:right; font-weight:900; color:var(--gold); white-space:nowrap;">
            ${r?.played ? `★ ${r.bestStars || 0}` : '—'}
          </div>
        </div>`;
    }).join('');
  }

  // 📜 Recent Match History (Last 12 Board Matches & Party Cups)
  const history = Array.isArray(profile.matchHistory) ? profile.matchHistory : [];
  if ($('career-history-count')) $('career-history-count').textContent = `${history.length} Recorded`;
  if ($('career-history-list')) {
    if (history.length === 0) {
      $('career-history-list').innerHTML = `<div style="font-size:11.5px; color:var(--muted); text-align:center; padding:10px 0;">Finish a Board Match or Party Cup to log it in your Hall of Fame!</div>`;
    } else {
      const fmtAge = (ts) => {
        if (!ts) return '';
        const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
        if (mins < 2) return 'Just now';
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.round(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      };
      $('career-history-list').innerHTML = history
        .map((h) => {
          const badge = h.won
            ? `<span class="history-badge" style="background:rgba(0,255,157,0.2); color:var(--emerald);">👑 WIN</span>`
            : `<span class="history-badge" style="background:rgba(255,42,84,0.18); color:#ff7b93;">⚔️ LOSS</span>`;
          const title =
            h.kind === 'CUP'
              ? `${h.online ? '🌐 ' : ''}🏆 ${h.cupCount || 5}-Game ${CUP_THEME_LABELS?.[h.cupTheme] || 'Party Cup'}`
              : `${h.online ? '🌐 ' : ''}${h.boardName || h.boardId} (${h.rounds || 10}R${h.teamMode ? ' · 2v2' : ''})`;
          const stat =
            h.kind === 'CUP'
              ? `<span style="color:var(--gold)">🏆 ${h.cupPts || 0} pts</span>`
              : `<span style="color:var(--gold)">★ ${h.stars || 0}</span> · <span style="color:var(--cyan)">⚡ ${h.flux || 0}</span>`;
          return `
            <div class="history-row ${h.won ? 'won' : ''}">
              <div style="min-width:0; flex:1;">
                <div style="display:flex; align-items:center; gap:6px;">
                  ${badge}
                  <strong style="color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${title}</strong>
                </div>
                <div style="font-size:10px; color:var(--muted); margin-top:2px;">
                  Champ: <span style="color:${h.winnerHex || '#ffe600'}; font-weight:800;">${h.winnerName || 'PILOT'}</span> · ${fmtAge(h.at)}
                </div>
              </div>
              <div style="font-weight:900; font-size:11px; white-space:nowrap;">${stat}</div>
            </div>`;
        })
        .join('');
    }
  }

  // 64-Mini-Game Medal Cabinet (Gold / Silver / Bronze high scores — click any game to jump straight into Practice!)
  const bestMap = profile.arcadeBest || {};
  let golds = 0, silvers = 0, bronzes = 0;
  const medalHtml = MINIGAME_ROSTER.map((g) => {
    const sc = bestMap[g.id] || 0;
    const med = sc > 0 ? getMedalForScore(sc) : null;
    if (med?.label === 'GOLD') golds++;
    else if (med?.label === 'SILVER') silvers++;
    else if (med?.label === 'BRONZE') bronzes++;
    const cls = med ? med.label.toLowerCase() : '';
    return `
      <button class="medal-tile ${cls}" data-medal-game="${g.id}" title="Click to practice ${g.shortName}">
        <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${g.icon} ${g.shortName}</span>
        <span style="flex-shrink:0; font-weight:900; color:${med ? med.color : '#64748b'}">${med ? `${med.icon} ${sc}` : sc > 0 ? `${sc}` : '—'}</span>
      </button>`;
  }).join('');
  if ($('career-medal-summary')) {
    $('career-medal-summary').textContent = `🥇 ${golds} · 🥈 ${silvers} · 🥉 ${bronzes} / ${MINIGAME_ROSTER.length}`;
  }
  if ($('career-medal-grid')) {
    $('career-medal-grid').innerHTML = medalHtml;
    $('career-medal-grid').querySelectorAll('[data-medal-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('career-modal').classList.add('hidden');
        launchPracticeMinigame(btn.dataset.medalGame);
      });
    });
  }
}

// ==================== BOARD SELECTOR UI ====================
function renderBoardPickers() {
  const renderInto = (containerId, activeId, onPick) => {
    const el = $(containerId);
    el.innerHTML = BOARD_LIST.map(
      (b) => `
      <button class="board-card ${b.id === activeId ? 'active' : ''}" style="--board-accent:${b.accent}" data-board-id="${b.id}">
        <div class="board-card-title">${b.shortName || b.name}</div>
        <div class="board-card-sub">${b.tagline}</div>
      </button>`
    ).join('');

    el.querySelectorAll('.board-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        onPick(btn.dataset.boardId);
      });
    });
  };

  renderInto('local-board-picker', selectedBoardId, (id) => {
    selectedBoardId = id;
    rerollPreviewSeed();
    renderBoardPickers();
    refreshLobbyPreview(id, selectedBoardSize, previewBoardSeed);
    broadcastTvStateToPhones(engine.getSnapshot());
  });

  const activeBoard = getBoard(selectedBoardId, selectedBoardSize, previewBoardSeed);
  const sizeMeta = BOARD_SIZES[selectedBoardSize] || BOARD_SIZES.standard;
  $('local-board-gimmick').textContent = `${sizeMeta.icon} ${activeBoard.tiles.length} Tiles (${sizeMeta.label}) · 🎲 Map #${previewBoardSeed} · ⚡ ${activeBoard.gimmick}`;
  updateLobbySummaries();

  if (currentRoom) {
    renderInto('online-board-picker', currentRoom.boardId, (id) => {
      if (socket) socket.emit('room:set_board', { boardId: id });
    });
  }
}

// ==================== UI CALLBACKS FOR GAME ENGINE ====================
const PHASE_LABELS = {
  IDLE: 'Standby',
  WAIT_ROLL: 'Deploy Item or Roll',
  ROLLING: 'Rolling 3D Dice...',
  MOVING: 'Traversing Arena',
  WAIT_BRANCH: 'Crossroads Junction',
  WAIT_STAR: 'Chaos Star Offer',
  WAIT_SHOP: 'Cyber Black Market',
  WAIT_SHRINE: '👻 Phantom Shrine',
  SHOW_CHAOS: 'Chaos Card Active',
  DUEL: '⚔️ Head-to-Head Duel',
  MINIGAME: 'Arcade Showdown',
  GAME_OVER: 'Match Complete'
};

const uiCallbacks = {
  clearLog() {
    $('event-log').innerHTML = '';
  },

  log(message, color = '#e8f1ff') {
    const el = document.createElement('div');
    el.className = 'log-entry';
    el.style.color = color;
    el.textContent = message;
    const logBox = $('event-log');
    logBox.appendChild(el);
    logBox.scrollTop = logBox.scrollHeight;
  },

  showBanner(text, color = '#ffe600') {
    const banner = $('flash-banner');
    banner.textContent = text;
    banner.style.color = color;
    banner.style.borderColor = color;
    banner.classList.add('visible');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.remove('visible'), 1850);
  },

  showDiceValue(val, rolling) {
    const box = $('dice-box');
    box.textContent = val;
    box.classList.toggle('rolling', rolling);
  },

  renderState(state) {
    const seedTag = state.boardSeed ? ` · #${String(state.boardSeed).slice(-6)}` : '';
    $('hud-board-title').textContent = `${state.boardName.toUpperCase()}${seedTag}`;
    $('hud-round').textContent = `ROUND ${state.round} / ${state.maxRounds}`;
    $('hud-phase').textContent = PHASE_LABELS[state.phase] || state.phase;
    $('hud-star-loc').innerHTML = `${cvIcon('star', 14)} STAR (${state.starCostBase}${cvIcon('flux', 12)}): ${state.starZoneName.toUpperCase()}`;
    const bankBadge = $('hud-bank-pot');
    if (bankBadge) {
      const pot = Number(state.bankJackpot) || 0;
      if (pot > 0 && state.phase !== 'IDLE') {
        bankBadge.innerHTML = `${cvIcon('vault', 14)} VAULT: ${pot}${cvIcon('flux', 12)}`;
        bankBadge.style.background = pot >= 12 ? 'rgba(250,204,21,0.3)' : 'rgba(250,204,21,0.14)';
        bankBadge.style.boxShadow = pot >= 12 ? '0 0 14px rgba(250,204,21,0.45)' : 'none';
        bankBadge.classList.remove('hidden');
      } else {
        bankBadge.classList.add('hidden');
      }
    }
    const worldBadge = $('hud-world-event');
    if (worldBadge) {
      if (state.worldEventBadge) {
        worldBadge.textContent = state.worldEventBadge;
        worldBadge.style.borderColor = state.worldEventColor || '#00e5ff';
        worldBadge.style.color = state.worldEventColor || '#00e5ff';
        worldBadge.style.background = `${state.worldEventColor || '#00e5ff'}22`;
        worldBadge.classList.remove('hidden');
      } else {
        worldBadge.classList.add('hidden');
      }
    }
    const odPill = $('hud-overdrive');
    if (odPill) {
      odPill.classList.toggle('hidden', !state.overdriveActive);
      odPill.innerHTML = state.homestretchTwist
        ? `${cvIcon('flame', 14)} 2× OVERDRIVE · ${state.homestretchTwist.icon} ${state.homestretchTwist.title}`
        : `${cvIcon('flame', 14)} 2× OVERDRIVE`;
    }

    const ffBadge = $('hud-ff-badge');
    if (ffBadge) ffBadge.classList.toggle('hidden', !state.hostFastForward);
    const ffBtn = $('btn-speed-toggle');
    if (ffBtn) {
      ffBtn.classList.toggle('hidden', !state.isHost);
      ffBtn.textContent = state.hostFastForward ? '⏩ FF ON' : '⏩ FF [F]';
      ffBtn.style.borderColor = state.hostFastForward ? 'var(--gold)' : '';
      ffBtn.style.color = state.hostFastForward ? 'var(--gold)' : '';
    }

    const activeMutIcons = RULE_MUTATORS.filter((m) => state.mutators?.[m.id]).map((m) => m.icon);
    const mutBadge = $('hud-mutators-badge');
    if (mutBadge) {
      mutBadge.textContent = `MUTATORS: ${activeMutIcons.join(' ')}`;
      mutBadge.classList.toggle('hidden', activeMutIcons.length === 0);
    }

    const teamBanner = $('hud-team-banner');
    if (teamBanner) {
      if (state.teamMode && state.teamStandings) {
        teamBanner.classList.remove('hidden');
        teamBanner.innerHTML = state.teamStandings
          .map(
            (t) =>
              `<span style="color:${t.hex}">${t.icon} ${t.short}: <span style="color:#ffe600">${cvIcon('star', 13)} ${t.stars}</span> · <span style="color:#00e5ff">${cvIcon('flux', 13)} ${t.flux}</span></span>`
          )
          .join('<span style="opacity:0.35">VS</span>');
      } else {
        teamBanner.classList.add('hidden');
      }
    }

    minimap.render(engine.board, state, engine.tileMines, engine.fluxCaches);

    // Sync lightweight live state to all connected Phone Controllers & Crowd Spectators
    broadcastTvStateToPhones(state);

    // Detect clear #1 board leader for a crisp glowing vector Crown on their scoreboard nameplate!
    const sortedBoardLeaders = [...state.players].sort((a, b) => b.stars - a.stars || b.flux - a.flux);
    const leaderId =
      sortedBoardLeaders.length > 1 &&
      (sortedBoardLeaders[0].stars > 0 || sortedBoardLeaders[0].flux > sortedBoardLeaders[1].flux) &&
      (sortedBoardLeaders[0].stars > sortedBoardLeaders[1].stars || sortedBoardLeaders[0].flux > sortedBoardLeaders[1].flux)
        ? sortedBoardLeaders[0].id
        : -1;

    $('scoreboard').innerHTML = state.players
      .map((p, idx) => {
        const isActive = idx === state.turnIndex;
        const isLeader = p.id === leaderId;
        const teamMeta = state.teamMode ? TEAM_META[p.teamId || 0] : null;
        const teamTag = teamMeta
          ? `<span class="team-pill-tag" style="background:${teamMeta.hex}25; color:${teamMeta.hex}; border:1px solid ${teamMeta.hex}88;">${teamMeta.short}</span>`
          : '';
        const orderIdx = Array.isArray(state.turnOrder) ? state.turnOrder.indexOf(p.id) : idx;
        const orderLbl = ['1st', '2nd', '3rd', '4th'][orderIdx] || `#${idx + 1}`;
        const orderPill = `<span title="Turn Order: ${orderLbl}" style="font-size:9.5px; font-weight:900; padding:1px 5px; border-radius:999px; background:${isActive ? 'rgba(255,230,0,0.22)' : 'rgba(255,255,255,0.07)'}; color:${isActive ? '#ffe600' : 'var(--muted)'}; border:1px solid ${isActive ? 'rgba(255,230,0,0.55)' : 'rgba(255,255,255,0.12)'};">${orderLbl}</span>`;
        const badges = `${orderPill}${p.hasShield ? `<span title="Neon Shield">${cvIcon('shield', 13)}</span>` : ''}${
          p.starDiscount ? '<span title="VIP Star Pass (10⚡)">🏷️</span>' : ''
        }${p.frozenTurns > 0 ? '<span title="Cryo Shackled (Max Roll 3)">❄️</span>' : ''}`;
        const distStar = state.starDistances?.[idx];
        const distTag =
          typeof distStar === 'number' && distStar < 99
            ? `<span title="${distStar} space(s) from the Chaos Star" style="font-size:10px; font-weight:900; padding:1px 6px; border-radius:999px; background:${
                distStar <= 6 ? 'rgba(255,230,0,0.22)' : 'rgba(255,255,255,0.08)'
              }; color:${distStar <= 6 ? '#ffe600' : 'var(--muted)'}; border:1px solid ${
                distStar <= 6 ? 'rgba(255,230,0,0.6)' : 'rgba(255,255,255,0.14)'
              };">${cvIcon('star', 10)}${distStar}</span>`
            : '';
        const itemIcons = (p.items || [])
          .map((id) => `<span title="${ITEMS[id]?.name || id}">${ITEMS[id]?.icon || '📦'}</span>`)
          .join('');
        const ultPct = Math.min(100, p.ultCharge || 0);
        return `
          <div class="pilot-card ${isActive ? 'active' : ''}" data-scout-pid="${p.id}" title="Click to scout ${p.name} on the 3D board!" style="--pilot-color: ${p.hex}">
            <div class="pilot-card-head">
              <div class="pilot-card-name">
                <span class="pilot-dot" style="background:${p.hex}; color:${p.hex}"></span>
                ${isLeader ? cvIcon('crown', 13) : ''}
                <span>${p.name}</span>
                ${teamTag}
              </div>
              <div class="pilot-badges">${distTag}${badges}</div>
            </div>
            <div class="pilot-stats">
              <span class="stat-stars">${cvIcon('star', 14)} ${p.stars}</span>
              <span class="stat-flux">${cvIcon('flux', 14)} ${p.flux}</span>
              <span class="stat-items">${itemIcons || '<span style="opacity:0.25">—</span>'}</span>
            </div>
            <div class="ult-meter-wrap" title="Ultimate: ${p.ultName} (${ultPct}%)">
              <div class="ult-meter-fill ${ultPct >= 100 ? 'ready' : ''}" style="width:${ultPct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const active = state.activePlayer;
    const itemBar = $('item-bar');
    if (active && state.canAct && state.phase === 'WAIT_ROLL') {
      const ultBtnHtml =
        active.ultCharge >= 100
          ? `<button class="ult-launch-btn" id="btn-unleash-ult" title="${active.ultDesc}">${active.ultIcon} ${active.ultName} [U]</button>`
          : '';
      const assistBtnHtml =
        state.teamMode && state.partnerInfo
          ? (() => {
              const pInfo = state.partnerInfo;
              const disabled = state.usedTeamAssistThisTurn || active.flux < 5;
              const nearTag = pInfo.distToStar <= 6 && pInfo.flux < pInfo.starCost ? ` · ★ ${pInfo.distToStar} away!` : '';
              return `<button class="item-chip" id="btn-team-assist" style="--item-color:#00ff9d; border-color:#00ff9d; background:rgba(0,255,157,0.14);" title="Transfer 5⚡ Flux to teammate ${pInfo.name} (+5% Ult each!) [G / Xbox RB]" ${disabled ? 'disabled' : ''}><span>🤝</span><span>Gift 5⚡ → ${pInfo.name}${nearTag} [G]</span></button>`;
            })()
          : '';
      const chipsHtml = active.items
        .map((id, idx) => {
          const it = ITEMS[id];
          if (!it) return '';
          return `
            <button class="item-chip" style="--item-color:${it.color}" data-item-idx="${idx}" data-item-id="${id}"
              title="${it.desc}" ${state.usedItemThisTurn ? 'disabled' : ''}>
              <span>${it.icon}</span>
              <span>${it.name}</span>
            </button>
          `;
        })
        .join('');
      itemBar.innerHTML = ultBtnHtml + assistBtnHtml + chipsHtml;

      const ultBtn = $('btn-unleash-ult');
      if (ultBtn) ultBtn.addEventListener('click', () => engine.requestUseUltimate());
      const assistBtn = $('btn-team-assist');
      if (assistBtn) assistBtn.addEventListener('click', () => {
        vibrateTouch([20, 25, 35]);
        engine.requestTeamAssist();
      });

      const TARGETED_ITEMS = new Set(['FLUX_SIPHON', 'PLUNDER_GLOVE', 'CRYO_SHACKLE', 'PLASMA_CANNON', 'WARP_SWAP', 'PHANTOM_CLAW']);
      itemBar.querySelectorAll('.item-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.itemIdx);
          const id = btn.dataset.itemId;
          if (id === 'PRECISION_DIE') {
            openPrecisionPicker(idx);
          } else if (TARGETED_ITEMS.has(id)) {
            openTargetPicker(idx, id);
          } else {
            engine.requestUseItem(idx);
          }
        });
      });
    } else {
      itemBar.innerHTML = '';
    }

    if (active) {
      $('turn-pilot-name').textContent = active.name;
      $('turn-pilot-name').style.color = active.hex;
    }

    const rollBtn = $('btn-roll');
    const diceBox = $('dice-box');

    if (state.phase === 'WAIT_ROLL') {
      diceBox.textContent =
        state.activeRollMod?.type === 'TRIPLE'
          ? '3×'
          : state.activeRollMod?.type === 'DUAL'
          ? '2×'
          : state.activeRollMod?.type === 'PRECISION'
          ? state.activeRollMod.value
          : '?';
      diceBox.classList.remove('rolling');
      if (state.canAct) {
        $('turn-status-label').textContent = state.activeRollMod
          ? `MOD ARMED (${state.activeRollMod.type})`
          : active?.frozenTurns > 0
          ? '❄️ FROZEN (MAX 3)'
          : 'YOUR TURN';
        rollBtn.disabled = false;
        rollBtn.textContent =
          state.activeRollMod?.type === 'TRIPLE'
            ? 'Roll 3× Rocket [Space]'
            : state.activeRollMod?.type === 'DUAL'
            ? 'Roll 2× Dice [Space]'
            : state.activeRollMod?.type === 'PRECISION'
            ? `Deploy ${state.activeRollMod.value} [Space]`
            : 'Roll Dice [Space]';
      } else {
        $('turn-status-label').textContent = active?.isBot ? 'AI AUTOPILOT' : 'WAITING FOR PILOT';
        rollBtn.disabled = true;
        rollBtn.textContent = active?.isBot ? 'Bot Acting...' : 'Waiting...';
      }
    } else if (state.phase === 'MOVING') {
      $('turn-status-label').textContent = 'STEPS REMAINING';
      diceBox.textContent = state.remainingSteps;
      rollBtn.disabled = true;
      rollBtn.textContent = `Moving (${state.remainingSteps})`;
    } else {
      $('turn-status-label').textContent = PHASE_LABELS[state.phase] || 'IN PROGRESS';
      rollBtn.disabled = true;
      rollBtn.textContent = PHASE_LABELS[state.phase] || '...';
    }
    updateConsolePromptBar?.();
  },

  showShopModal(player, canControl, discount = 0, stock = null, econ = null) {
    const items = Array.isArray(stock) && stock.length > 0
      ? stock
      : ITEM_LIST.slice(0, 4).map((it) => ({ ...it, price: Math.max(3, it.cost - discount) }));
    const econLabel = econ?.label || (discount > 0 ? `-${discount}⚡ Discount` : 'Rotating Stock');
    const bagFull = (player.items?.length || 0) >= 3;
    let selectedReplaceIdx = 0;
    if (bagFull) {
      let minCost = Infinity;
      player.items.forEach((id, i) => {
        const c = ITEMS[id]?.cost ?? 99;
        if (c < minCost) { minCost = c; selectedReplaceIdx = i; }
      });
    }

    $('shop-desc').textContent = canControl
      ? bagFull
        ? `${player.name} (${player.flux}⚡) · 🎒 BAG FULL (3/3) — Buying swaps out your selected slot · ⚖️ ${econLabel}`
        : `${player.name} (${player.flux}⚡) · ${items.length} Rotating Items (${player.items.length}/3 slots) · ⚖️ ${econLabel}`
      : `${player.name} is browsing the Item Shop (${econLabel})...`;

    const swapBarHtml =
      bagFull && canControl
        ? `<div id="shop-swap-bar" style="grid-column:1 / -1; background:rgba(255,230,0,0.08); border:1px solid rgba(255,230,0,0.35); border-radius:10px; padding:7px 9px; margin-bottom:4px;">
            <div style="font-size:10px; font-weight:900; letter-spacing:0.8px; color:var(--gold); text-transform:uppercase; margin-bottom:5px;">🔄 Bag Full (3/3) — Slot to Replace on Purchase:</div>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px;">
              ${player.items
                .map((id, idx) => {
                  const held = ITEMS[id] || { icon: '📦', name: id };
                  const on = idx === selectedReplaceIdx;
                  return `<button type="button" class="btn-secondary shop-swap-chip ${on ? 'active' : ''}" data-swap-idx="${idx}" style="padding:5px 6px; font-size:11px; ${on ? 'border-color:var(--gold); color:var(--gold); background:rgba(255,230,0,0.16);' : ''}">${held.icon} ${held.name}</button>`;
                })
                .join('')}
            </div>
          </div>`
        : '';

    $('shop-grid').innerHTML =
      swapBarHtml +
      items.map((it) => {
        const price = it.price ?? Math.max(3, it.cost - discount);
        const canBuy = canControl && player.flux >= price;
        const tierBadge = it.tierLabel
          ? `<span style="font-size:9px; font-weight:900; letter-spacing:0.8px; padding:1px 6px; border-radius:999px; background:${it.color}22; color:${it.color}; border:1px solid ${it.color}66; margin-left:6px;">${it.tierLabel}</span>`
          : '';
        return `
          <button class="shop-card" style="--item-color:${it.color}" data-buy-id="${it.id}" ${canBuy ? '' : 'disabled'}>
            <div class="shop-card-top">
              <span>${it.icon} ${it.name}${tierBadge}</span>
              <span style="color:var(--gold)">${bagFull ? '🔄 ' : ''}${price}⚡</span>
            </div>
            <small>${it.desc}</small>
          </button>`;
      }).join('');

    $('shop-grid').querySelectorAll('.shop-swap-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        sfx.click();
        selectedReplaceIdx = Number(chip.dataset.swapIdx);
        $('shop-grid').querySelectorAll('.shop-swap-chip').forEach((c) => {
          const on = Number(c.dataset.swapIdx) === selectedReplaceIdx;
          c.classList.toggle('active', on);
          c.style.borderColor = on ? 'var(--gold)' : '';
          c.style.color = on ? 'var(--gold)' : '';
          c.style.background = on ? 'rgba(255,230,0,0.16)' : '';
        });
      });
    });

    $('shop-grid').querySelectorAll('.shop-card').forEach((btn) => {
      btn.addEventListener('click', () => engine.requestShopDecision(btn.dataset.buyId, bagFull ? selectedReplaceIdx : null));
    });
    $('btn-shop-skip').disabled = !canControl;
    $('shop-modal').classList.remove('hidden');
    if (canControl && gamepad.connected) {
      gpFocusReset('#shop-grid .shop-card:not(:disabled)');
    }
  },

  hideShopModal() {
    $('shop-modal').classList.add('hidden');
  },

  showShrineModal(player, rivals, starCost, starUnlocked, canControl) {
    const sorted = [...rivals].sort((a, b) => b.stars - a.stars || b.flux - a.flux);
    let selectedTargetId = sorted[0]?.id ?? null;

    $('shrine-desc').textContent = canControl
      ? `${player.name} (${player.flux}⚡) — Choose a rival to haunt! Shields block Phantom heists.`
      : `${player.name} is whispering at the Phantom Shrine...`;

    const updateBtns = () => {
      const target = sorted.find((r) => r.id === selectedTargetId) || sorted[0];
      const fluxBtn = $('btn-shrine-flux');
      const starBtn = $('btn-shrine-star');
      const skipBtn = $('btn-shrine-skip');
      if (fluxBtn) {
        fluxBtn.disabled = !canControl || !target;
        fluxBtn.textContent = target ? `👻 Steal 5–8⚡ from ${target.name} (FREE)` : '👻 Steal Flux (FREE)';
      }
      if (starBtn) {
        const canStar = canControl && starUnlocked && target && target.stars > 0 && player.flux >= starCost;
        starBtn.disabled = !canStar;
        if (!starUnlocked) starBtn.textContent = `🔒 Star Heist (Round 3+)`;
        else if (target && target.stars <= 0) starBtn.textContent = `🪝 ${target.name} has 0 ★`;
        else if (player.flux < starCost) starBtn.textContent = `🔒 Heist ★ (Need ${starCost}⚡)`;
        else starBtn.textContent = `🪝 Heist ★ from ${target?.name || 'Rival'} (-${starCost}⚡)`;
      }
      if (skipBtn) skipBtn.disabled = !canControl;
    };

    const grid = $('shrine-target-grid');
    if (grid) {
      grid.innerHTML = sorted
        .map((r) => {
          const on = r.id === selectedTargetId;
          const sh = r.hasShield ? ' · 🛡️ SHIELD' : '';
          return `
            <button class="shop-card shrine-target-btn ${on ? 'gp-focus' : ''}" style="--item-color:${r.hex}; border-color:${r.hex};" data-shrine-pid="${r.id}" ${canControl ? '' : 'disabled'}>
              <div class="shop-card-top">
                <span style="color:${r.hex};">👻 ${r.name}</span>
                <span style="color:var(--gold);">★ ${r.stars} · ⚡ ${r.flux}</span>
              </div>
              <small>${r.stars > 0 ? 'Eligible for Star Heist' : 'Flux Siphon target'}${sh}</small>
            </button>`;
        })
        .join('');
      grid.querySelectorAll('.shrine-target-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.click();
          selectedTargetId = Number(btn.dataset.shrinePid);
          grid.querySelectorAll('.shrine-target-btn').forEach((b) => b.classList.toggle('gp-focus', Number(b.dataset.shrinePid) === selectedTargetId));
          updateBtns();
        });
      });
    }

    $('btn-shrine-flux').onclick = () => engine.requestShrineDecision('FLUX', selectedTargetId);
    $('btn-shrine-star').onclick = () => engine.requestShrineDecision('STAR', selectedTargetId);
    $('btn-shrine-skip').onclick = () => engine.requestShrineDecision('SKIP', null);
    updateBtns();
    $('shrine-modal').classList.remove('hidden');
  },

  hideShrineModal() {
    $('shrine-modal')?.classList.add('hidden');
  },

  // Dynamic 2-Way / 3-Way Junction Picker!
  showBranchModal(player, options, starZone, canControl) {
    const stepsLeft = engine.remainingSteps || 0;
    $('branch-title').textContent = `${player.name}: Choose Path`;
    $('branch-desc').textContent = canControl
      ? `Select your route${stepsLeft > 0 ? ` (${stepsLeft} step${stepsLeft === 1 ? '' : 's'} remaining)` : ''}:`
      : `Waiting for ${player.name} to pick a route...`;

    const grid = $('branch-grid');
    grid.classList.toggle('three-col', options.length === 3);
    grid.classList.toggle('four-col', options.length >= 4);
    grid.innerHTML = options
      .map((opt) => {
        const hasStar = opt.zone === starZone;
        const toll = opt.tollCost || 0;
        const canPick = canControl && (!toll || player.flux >= toll);
        const previewTag = opt.preview?.badge
          ? `<div style="margin-top:6px; font-size:11px; font-weight:900; color:${opt.preview.color}; background:${opt.preview.color}1e; border:1px solid ${opt.preview.color}66; border-radius:999px; padding:3px 8px;">→ ${opt.preview.badge}</div>`
          : '';
        const tollTag = toll
          ? (player.flux >= toll
              ? `<div style="margin-top:5px; font-size:11px; font-weight:900; color:#facc15; background:rgba(250,204,21,0.16); border:1px solid #facc1566; border-radius:999px; padding:3px 8px;">🌉 TOLL SHORTCUT · ${toll}⚡</div>`
              : `<div style="margin-top:5px; font-size:11px; font-weight:900; color:#ff6b8a; background:rgba(255,42,84,0.16); border:1px solid #ff2a5466; border-radius:999px; padding:3px 8px;">🔒 NEED ${toll}⚡ TOLL</div>`)
          : '';
        return `
          <button class="branch-card" style="border-color:${toll ? '#facc15' : opt.color}; ${canPick ? '' : 'opacity:0.48;'}" data-target-id="${opt.targetId}" data-preview-tile="${opt.preview?.tileId ?? opt.targetId}" data-preview-color="${opt.preview?.color || opt.color}" ${canPick ? '' : 'disabled'}>
            <span style="color:${opt.color}; font-size:11px; font-weight:800;">[KEY ${opt.key}]</span>
            <h3 style="color:${opt.color};">${opt.label}</h3>
            <small>${opt.desc}</small>
            ${previewTag}
            ${tollTag}
            ${hasStar ? '<div class="star-tag">★ CHAOS STAR HERE</div>' : ''}
          </button>`;
      })
      .join('');

    const branchTargetIds = options.map((o) => o.targetId);
    grid.querySelectorAll('.branch-card').forEach((btn) => {
      const previewHover = () => {
        const pt = Number(btn.dataset.previewTile);
        if (!Number.isNaN(pt)) {
          scene.clearPreviewLanding3D?.(branchTargetIds);
          scene.previewLandingTile3D?.(pt, btn.dataset.previewColor || '#00e5ff');
        }
      };
      btn.addEventListener('mouseenter', previewHover);
      btn.addEventListener('focus', previewHover);
      btn.addEventListener('click', () => {
        scene.clearPreviewLanding3D?.();
        engine.requestBranchChoice(Number(btn.dataset.targetId));
      });
    });
    $('branch-modal').classList.remove('hidden');
  },

  hideBranchModal() {
    $('branch-modal').classList.add('hidden');
  },

  showStarModal(player, cost, canControl) {
    $('star-modal-desc').textContent = canControl
      ? `${player.name}, exchange ${cost}⚡ Flux (you have ${player.flux}⚡) to capture this Chaos Star?`
      : `${player.name} reached the Chaos Star! Waiting for their decision...`;
    $('btn-buy-star').textContent = `Claim Star (-${cost}⚡)`;
    $('btn-buy-star').disabled = !canControl;
    $('btn-skip-star').disabled = !canControl;
    $('star-modal').classList.remove('hidden');
  },

  hideStarModal() {
    $('star-modal').classList.add('hidden');
  },

  showChaosCard(player, card, outcomeText, badgeText = 'Chaos Rift Activated') {
    $('chaos-badge').textContent = badgeText;
    $('chaos-icon').textContent = card.icon;
    $('chaos-title').textContent = card.title;
    $('chaos-title').style.color = card.color;
    $('chaos-outcome').textContent = outcomeText;
    $('chaos-modal').classList.remove('hidden');
  },

  hideChaosCard() {
    $('chaos-modal').classList.add('hidden');
  },

  hostSpeak(line, mood = 'hype', durationMs = 4600, explicitClip = null) {
    if (appSettings.hostMode === 'off') return;
    const bar = $('host-broadcast-bar');
    const txt = $('host-speech-line');
    const kicker = $('host-speech-kicker');
    if (!bar || !txt) return;
    if (window._hostSpeakTimer) clearTimeout(window._hostSpeakTimer);
    if (window._hostTypeTimer) clearInterval(window._hostTypeTimer);

    const safeMood = mood === 'drama' || mood === 'win' ? mood : 'hype';
    // Play exact MXC 3-Host voice clip & get exact spoken transcript + persona!
    const quip = sfx.hostChatter?.(safeMood, line, explicitClip);
    const hostId = quip?.host || 'vic';
    const persona = HOST_PERSONAS[hostId] || HOST_PERSONAS.vic;

    bar.dataset.mood = quip?.mood || safeMood;
    bar.dataset.host = hostId;
    bar.classList.toggle('top-dock', Boolean(minigameUI?.active));
    if (kicker) {
      kicker.textContent = `${persona.icon} ${persona.name} · ${persona.role}`;
    }

    // Display the EXACT spoken roast so caption and audio flow 100% naturally!
    const fullText = String(quip?.text || line || '');
    txt.textContent = '';
    bar.classList.remove('hidden');
    bar.classList.add('is-speaking');
    // Restart slide-in animation cleanly
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';

    // Natural word-paced typewriter reveal synced to spoken cadence
    const words = fullText.split(' ');
    let wi = 0;
    const estSpeakMs = Math.max(1500, Math.min(4400, words.length * 225));
    const stepMs = Math.max(55, Math.min(135, Math.round(estSpeakMs / Math.max(1, words.length))));
    window._hostTypeTimer = setInterval(() => {
      wi += 1;
      txt.textContent = words.slice(0, wi).join(' ');
      if (wi >= words.length) {
        clearInterval(window._hostTypeTimer);
        window._hostTypeTimer = null;
        setTimeout(() => bar.classList.remove('is-speaking'), 380);
      }
    }, stepMs);

    window._hostSpeakTimer = setTimeout(() => {
      bar.classList.remove('is-speaking');
      bar.classList.add('hidden');
    }, Math.max(durationMs, estSpeakMs + 1650));
  },

  setCutsceneMode(active, title = '🎬 CHAOS VERSE LIVE', accent = '#ffe600') {
    const bars = $('cinema-bars');
    const pill = $('cinema-title-pill');
    const wasActive = document.body.classList.contains('cutscene-active');
    sfx.setDucking?.(active);
    if (active) {
      document.body.classList.add('cutscene-active');
      if (!wasActive) sfx.cutsceneWhoosh?.();
      if (pill) {
        pill.textContent = title;
        pill.style.borderColor = accent;
        pill.style.boxShadow = `0 0 24px ${accent}66`;
      }
      bars?.classList.remove('hidden');
    } else {
      document.body.classList.remove('cutscene-active');
      bars?.classList.add('hidden');
    }
  },

  playTransitionWipe(label = '⚡ SHOWDOWN TIME!', accent = '#ffe600') {
    const ov = $('scene-wipe-overlay');
    const bn = $('scene-wipe-banner');
    if (!ov || !bn) return;
    if (window._sceneWipeTimer) clearTimeout(window._sceneWipeTimer);
    bn.textContent = label;
    bn.style.borderColor = accent;
    bn.style.boxShadow = `0 0 42px ${accent}88`;
    ov.classList.remove('hidden');
    ov.style.animation = 'none';
    void ov.offsetWidth;
    ov.style.animation = '';
    sfx.boost();
    window._sceneWipeTimer = setTimeout(() => {
      ov.classList.add('hidden');
    }, 840);
  },

  triggerAfterDark(eventType, payload = {}) {
    if (eventType === 'match_end' && Array.isArray(payload.standings)) {
      recordSessionMatch(payload.standings);
    }
    if (afterDarkMode === 'off') return;
    const now = Date.now();
    if (eventType !== 'match_end' && eventType !== 'showdown_last' && now - lastAfterDarkAt < 4500) return;

    const prompt = pickAfterDarkPrompt(eventType, afterDarkMode, payload);
    if (!prompt) return;
    lastAfterDarkAt = now;

    if (eventType === 'star') {
      (engine.players || []).forEach((p) => {
        if (payload.actor && p.id !== payload.actor.id) recordSessionPenalty(p.name, p.hex, 1);
      });
    } else if (prompt.victimName) {
      recordSessionPenalty(prompt.victimName, prompt.victimHex, afterDarkMode === 'unhinged' ? 2 : 1);
    }

    const box = $('afterdark-callout');
    if (box) {
      const meta = getAfterDarkMeta(afterDarkMode);
      box.style.setProperty('--ad-color', meta.color);
      if ($('ad-kicker')) $('ad-kicker').textContent = `🔞 AFTER DARK · ${meta.short} · ${prompt.host.icon} ${prompt.host.name}`;
      if ($('ad-target')) {
        $('ad-target').textContent = prompt.targetName;
        $('ad-target').style.color = prompt.victimHex || '#ffe600';
      }
      if ($('ad-action')) $('ad-action').textContent = `🍻 ${prompt.action}`;
      if ($('ad-roast')) $('ad-roast').textContent = `"${prompt.roast}"`;
      box.classList.remove('hidden');
      box.style.animation = 'none';
      void box.offsetWidth;
      box.style.animation = '';
      if (window._afterDarkTimer) clearTimeout(window._afterDarkTimer);
      window._afterDarkTimer = setTimeout(() => {
        box.classList.add('hidden');
      }, eventType === 'match_end' ? 6200 : 4800);
    }
    if (eventType === 'star' || eventType === 'match_end') sfx.crowdCheer?.(0.85);
    else sfx.crowdGasp?.(0.85);
    latestAfterDarkAlert = {
      seq: ++afterDarkPhoneSeq,
      eventType,
      modeShort: getAfterDarkMeta(afterDarkMode).short,
      targetName: prompt.targetName,
      victimName: prompt.victimName,
      actorName: payload.actor?.name || null,
      action: prompt.action,
      roast: prompt.roast
    };
    broadcastTvStateToPhones(engine.getSnapshot());
    uiCallbacks.log(`🔞 AFTER DARK [${prompt.targetName}]: ${prompt.action} — "${prompt.roast}"`, '#ff00c8');
  },

  playChanceTime({ players, left, right, actionLabel, outcomeText }) {
    const modal = $('chance-time-modal');
    if (!modal) return Promise.resolve();
    const r1 = $('chance-reel-1'), r2 = $('chance-reel-2'), r3 = $('chance-reel-3');
    const v1 = $('chance-reel-1-val'), v2 = $('chance-reel-2-val'), v3 = $('chance-reel-3-val');
    const out = $('chance-time-outcome');
    [r1, r2, r3].forEach((r) => r?.classList.remove('locked'));
    if (out) out.textContent = 'Spinning the 3 Reels of Destiny...';
    modal.classList.remove('hidden');

    const fakeActions = ['🌟 SWAP ALL STARS!', '⚡ SWAP ALL FLUX!', '👑 STEAL 1 STAR!', '💰 STEAL 15⚡ FLUX!', '🎁 GIFT 10⚡ FLUX!'];
    let tick = 0;
    let locked1 = false, locked2 = false, locked3 = false;

    return new Promise((resolve) => {
      const iv = setInterval(() => {
        tick++;
        sfx.diceTick();
        if (!locked1 && v1) {
          const p = players[tick % players.length];
          v1.textContent = p.name;
          v1.style.color = p.hex;
        }
        if (!locked2 && v2) {
          v2.textContent = fakeActions[tick % fakeActions.length];
        }
        if (!locked3 && v3) {
          const p = players[(tick + 2) % players.length];
          v3.textContent = p.name;
          v3.style.color = p.hex;
        }
      }, 95);

      const t1 = setTimeout(() => {
        locked1 = true;
        if (v1) { v1.textContent = left.name; v1.style.color = left.hex; }
        r1?.classList.add('locked');
        sfx.diceLand(5);
        gamepad.rumble(80, 0.35, 0.45);
      }, 900);

      const t2 = setTimeout(() => {
        locked2 = true;
        if (v2) v2.textContent = actionLabel;
        r2?.classList.add('locked');
        sfx.bonusStar();
        gamepad.rumble(120, 0.55, 0.65);
      }, 1850);

      const t3 = setTimeout(() => {
        locked3 = true;
        clearInterval(iv);
        if (v3) { v3.textContent = right.name; v3.style.color = right.hex; }
        r3?.classList.add('locked');
        if (out) out.textContent = outcomeText;
        sfx.star();
        gamepad.rumble(180, 0.8, 0.7);
      }, 2750);

      const t4 = setTimeout(() => {
        modal.classList.add('hidden');
        resolve();
      }, 4450);

      window._chanceTimeCancel = () => {
        clearInterval(iv);
        clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4);
        modal.classList.add('hidden');
        resolve();
      };
    });
  },

  startMinigame(gameId, allPlayers, localHumans, onSubmit, biome, teamMode = false) {
    $('game-hud').classList.add('hidden');
    vibrateTouch([25, 25, 45]);
    minigameUI.start(gameId, allPlayers, localHumans, onSubmit, biome, teamMode);
    broadcastTvStateToPhones(engine.getSnapshot());
  },

  runDuel(challenger, defender, wager, botTargetMs, humanIsChallenger, onResolve, isOverdrive = false) {
    duelUI.start(challenger, defender, wager, botTargetMs, humanIsChallenger, onResolve, isOverdrive);
    broadcastTvStateToPhones(engine.getSnapshot());
  },

  hideDuel() {
    duelUI.hide();
  },

  onOutcome(payload) {
    if (socket && (couchRoomCode || currentRoom)) {
      socket.emit('couch:event_outcome', payload);
    }
  },

  onTurnTimerTick(sec) {
    const el = $('hud-turn-timer');
    if (!el) return;
    if (sec == null) {
      el.classList.add('hidden');
      return;
    }
    const urgent = sec <= 5;
    el.textContent = `⏱️ ${sec}s`;
    el.style.borderColor = urgent ? '#ff2a54' : 'var(--gold)';
    el.style.color = urgent ? '#ff2a54' : 'var(--gold)';
    el.style.background = urgent ? 'rgba(255,42,84,0.24)' : 'rgba(255,230,0,0.16)';
    el.classList.remove('hidden');
  },

  runCrowdPoll(candidates) {
    if (!socket || !getActiveJoinCode() || (latestCrowdInfo.spectatorCount || 0) === 0) {
      return Promise.resolve(null);
    }
    const opts = candidates.map((c) => ({ id: c.id, title: c.shortName, icon: c.icon, color: c.color }));
    activeTvPollOpts = opts;
    renderTvPollBars(opts, {});
    $('tv-poll-modal').classList.remove('hidden');
    socket.emit('couch:start_poll', { options: opts });
    sfx.announce('Crowd vote open! Spectators, pick the next mini game!');
    return new Promise((resolve) => {
      setTimeout(() => {
        socket.emit('couch:close_poll', (res) => {
          $('tv-poll-modal').classList.add('hidden');
          activeTvPollOpts = [];
          resolve(res?.winnerId || null);
        });
      }, 5000);
    });
  },

  showMinigameRoulette(targetGame, allGames = [], fastMode = false, crowdVoted = false) {
    const modal = $('roulette-modal');
    const card = $('roulette-card');
    const slot = $('roulette-slot');
    const iconEl = $('roulette-icon');
    const badgeEl = $('roulette-badge');
    const titleEl = $('roulette-title');
    const prevEl = $('roulette-prev');
    const nextEl = $('roulette-next');
    const subEl = $('roulette-sub');
    const ctrlEl = $('roulette-controls-pill');
    const topPill = $('roulette-top-pill');
    if (!modal || !targetGame || allGames.length === 0) return Promise.resolve();

    card.classList.remove('roulette-locked');
    topPill.textContent = crowdVoted ? '🗳️ CROWD VOTE WINNER!' : '🎰 MINI-GAME ROULETTE';
    subEl.textContent = crowdVoted ? 'Spectators locked in the stadium!' : 'Spinning the 80-Game 3D Stadium Wheel...';
    ctrlEl.innerHTML = '';
    modal.classList.remove('hidden');

    const renderEntry = (g) => {
      const idx = allGames.indexOf(g);
      const prevG = allGames[(idx - 1 + allGames.length) % allGames.length];
      const nextG = allGames[(idx + 1) % allGames.length];
      slot.style.setProperty('--slot-col', g.color || '#00e5ff');
      iconEl.textContent = g.icon || '🎮';
      badgeEl.textContent = g.badge || '3D · SHOWDOWN';
      titleEl.textContent = g.title || g.shortName;
      prevEl.textContent = `${prevG.icon} ${prevG.shortName}`;
      nextEl.textContent = `${nextG.icon} ${nextG.shortName}`;
    };

    const buildControlPills = (g) => {
      if (g.controlMode === 'TRIVIA') {
        return `<span class="roulette-ctrl-pill action">🧠 A / B / C / D on Phone, Xbox (X/Y/A/B) or Keys 1–4</span>`;
      }
      if (g.controlMode === 'SPRINT') {
        return `<span class="roulette-ctrl-pill action">${g.actionLabel || '🟢 ACTION'}: Phone Pad · Xbox A · Space</span>`;
      }
      return `<span class="roulette-ctrl-pill">🕹️ Move: Phone Stick · Xbox Stick · WASD</span><span class="roulette-ctrl-pill action">${g.actionLabel || '⚡ ACTION'}: Phone A · Xbox A · Space</span>`;
    };

    const targetIdx = Math.max(0, allGames.findIndex((g) => g.id === targetGame.id));
    const totalTicks = fastMode ? 6 : 16;
    const startIdx = (targetIdx - totalTicks + allGames.length * 4) % allGames.length;

    return new Promise((resolve) => {
      if (window._rouletteTimer) clearTimeout(window._rouletteTimer);
      window._rouletteCancel = () => {
        if (window._rouletteTimer) clearTimeout(window._rouletteTimer);
        window._rouletteTimer = null;
        modal.classList.add('hidden');
        card.classList.remove('roulette-locked');
        resolve();
      };
      let step = 0;
      const tick = () => {
        const cur = allGames[(startIdx + step) % allGames.length];
        renderEntry(cur);
        if (step < totalTicks) {
          sfx.diceTick();
          const progress = step / totalTicks;
          const baseDelay = fastMode ? 32 : 52 + Math.pow(progress, 2.2) * 195;
          step += 1;
          window._rouletteTimer = setTimeout(tick, Math.round(baseDelay));
        } else {
          renderEntry(targetGame);
          card.classList.add('roulette-locked');
          sfx.star();
          subEl.textContent = targetGame.subtitle || '';
          ctrlEl.innerHTML = buildControlPills(targetGame);
          window._rouletteTimer = setTimeout(() => {
            window._rouletteTimer = null;
            window._rouletteCancel = null;
            modal.classList.add('hidden');
            card.classList.remove('roulette-locked');
            resolve();
          }, fastMode ? 520 : 1750);
        }
      };
      tick();
    });
  },

  showMinigameResults(ranking, teamSummary = null) {
    minigameUI.showResults(ranking, teamSummary);
  },

  playBonusStarCeremony(bonusAwards = [], players = [], fastMode = false) {
    const modal = $('bonus-ceremony-modal');
    const card = $('bonus-ceremony-card');
    const stepEl = $('bonus-ceremony-step');
    const iconEl = $('bonus-ceremony-icon');
    const titleEl = $('bonus-ceremony-title');
    const winnerEl = $('bonus-ceremony-winner');
    const detailEl = $('bonus-ceremony-detail');
    if (!modal || !bonusAwards.length) return Promise.resolve();

    let cancelled = false;
    let activeTimer = null;
    const wait = (ms) =>
      new Promise((res) => {
        activeTimer = setTimeout(() => {
          activeTimer = null;
          res();
        }, ms);
      });

    window._bonusCeremonyCancel = () => {
      cancelled = true;
      if (activeTimer) clearTimeout(activeTimer);
      modal.classList.add('hidden');
      card.classList.remove('awarded');
    };

    modal.classList.remove('hidden');

    return (async () => {
      for (let i = 0; i < bonusAwards.length; i++) {
        if (cancelled) break;
        const award = bonusAwards[i];
        card.classList.remove('awarded');
        stepEl.textContent = `★ BONUS STAR ${i + 1} OF ${bonusAwards.length} ★`;
        iconEl.textContent = award.icon || '★';
        titleEl.textContent = award.title || 'BONUS STAR';
        detailEl.textContent = 'Drumroll... who takes +1 ★?';

        const ticks = fastMode ? 4 : 10;
        for (let t = 0; t < ticks; t++) {
          if (cancelled) break;
          const p = players[t % Math.max(1, players.length)];
          winnerEl.textContent = p ? p.name : '...';
          winnerEl.style.color = p ? p.hex : '#fff';
          sfx.diceTick();
          await wait(fastMode ? 45 : 70 + t * 14);
        }
        if (cancelled) break;

        winnerEl.textContent = `${award.winner.name}  +1 ★`;
        winnerEl.style.color = award.winner.hex || '#ffe600';
        detailEl.textContent = award.detail || '+1 Bonus Chaos Star!';
        card.classList.add('awarded');
        sfx.bonusStar();
        scene.spotlightPodiumPlayer?.(award.winner.id, award.winner.hex);
        await wait(fastMode ? 650 : 1750);
      }
      modal.classList.add('hidden');
      card.classList.remove('awarded');
      window._bonusCeremonyCancel = null;
    })();
  },

  hideMinigame() {
    minigameUI.hide(engine.players);
    if (engine.phase !== 'IDLE') $('game-hud').classList.remove('hidden');
  },

  showVictoryModal(standings, bonusAwards = [], careerResult = null, superlatives = [], teamStandings = null, roundTimeline = []) {
    lastVictoryWasCup = false;
    const champ = standings[0];
    if (teamStandings && teamStandings.length > 0) {
      const winTeam = teamStandings[0];
      $('victory-headline').textContent = `${winTeam.icon} ${winTeam.name} WINS!`;
      $('victory-headline').style.color = winTeam.hex;
    } else {
      $('victory-headline').textContent = `${champ.name} WINS!`;
      $('victory-headline').style.color = champ.hex;
    }

    const teamBox = $('victory-team-box');
    if (teamBox) {
      if (teamStandings && teamStandings.length > 0) {
        teamBox.classList.remove('hidden');
        teamBox.innerHTML =
          `<div style="font-size:10.5px; font-weight:900; letter-spacing:1.2px; color:var(--emerald); text-transform:uppercase; margin-bottom:2px;">🤝 2v2 Team Final Standings</div>` +
          teamStandings
            .map(
              (t, i) => `
            <div class="bonus-row">
              <span style="color:${t.hex}">${i === 0 ? '👑 ' : ''}${t.icon} ${t.name} <span style="color:var(--muted); font-weight:600;">(${t.members.map((m) => m.name).join(' + ')})</span></span>
              <span><span style="color:#ffe600">★ ${t.stars}</span> · <span style="color:#00e5ff">⚡ ${t.flux}</span></span>
            </div>`
            )
            .join('');
      } else {
        teamBox.classList.add('hidden');
      }
    }

    renderCareerUI();

    const xpBanner = $('victory-xp-banner');
    if (careerResult) {
      let msg = `+${careerResult.xpGained} XP${careerResult.coinsEarned ? ` · +${careerResult.coinsEarned}🪙` : ''} · LVL ${careerResult.profile.level} ${getRankTitle(careerResult.profile.level)}`;
      if (careerResult.leveledUp) msg = `🎉 RANK UP! ${msg}`;
      if (careerResult.newlyUnlocked.length > 0) {
        msg += ` · Unlocked Aura: ${careerResult.newlyUnlocked.map((a) => `${a.icon} ${a.name}`).join(', ')}!`;
      }
      if (careerResult.newAchievements && careerResult.newAchievements.length > 0) {
        msg += ` · 🏆 Trophy: ${careerResult.newAchievements.map((a) => `${a.icon} ${a.title}`).join(', ')}!`;
      }
      if ((careerResult.newAchievements?.length || 0) > 0 || (careerResult.newlyUnlocked?.length || 0) > 0 || (careerResult.newlyUnlockedHeroes?.length || 0) > 0) {
        queueAchievementToasts({
          achievements: careerResult.newAchievements,
          auras: careerResult.newlyUnlocked,
          heroes: careerResult.newlyUnlockedHeroes
        });
      }
      xpBanner.textContent = msg;
      xpBanner.classList.remove('hidden');
    } else {
      xpBanner.classList.add('hidden');
    }

    const bonusBox = $('victory-bonus-box');
    if (bonusAwards.length > 0) {
      bonusBox.classList.remove('hidden');
      bonusBox.innerHTML =
        `<div style="font-size:10.5px; font-weight:900; letter-spacing:1.2px; color:#e0aaff; text-transform:uppercase; margin-bottom:2px;">★ End-Game Bonus Stars (+1 ★ Each)</div>` +
        bonusAwards
          .map(
            (b) => `
          <div class="bonus-row">
            <span>${b.icon} ${b.title} <span style="color:var(--muted); font-weight:600;">(${b.detail})</span></span>
            <span style="color:${b.winner.hex}">${b.winner.name} +1★</span>
          </div>`
          )
          .join('');
    } else {
      bonusBox.classList.add('hidden');
    }

    const supBox = $('victory-superlatives-box');
    if (supBox) {
      if (superlatives && superlatives.length > 0) {
        supBox.classList.remove('hidden');
        supBox.innerHTML =
          `<div style="font-size:10.5px; font-weight:900; letter-spacing:1.2px; color:var(--cyan); text-transform:uppercase; margin-bottom:2px;">📊 Match Highlights &amp; Superlatives</div>` +
          superlatives
            .map(
              (s) => `
          <div class="bonus-row">
            <span>${s.icon} ${s.label}</span>
            <span style="color:${s.winner.hex}">${s.winner.name} <span style="color:var(--muted); font-weight:600;">(${s.value})</span></span>
          </div>`
            )
            .join('');
      } else {
        supBox.classList.add('hidden');
      }
    }

    // 📈 Mario Party-Style Round-by-Round Star Race Comeback Chart!
    const chartBox = $('victory-chart-box');
    if (chartBox) {
      if (Array.isArray(roundTimeline) && roundTimeline.length >= 2) {
        const W = 440;
        const H = 104;
        const padL = 24;
        const padR = 14;
        const padT = 12;
        const padB = 20;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const vals = roundTimeline.flatMap((pt) => pt.scores.map((s) => s.stars + Math.min(0.85, (s.flux || 0) / 80)));
        const maxY = Math.max(2, Math.ceil(Math.max(...vals, 1)));
        const xAt = (i) => padL + (roundTimeline.length > 1 ? (i / (roundTimeline.length - 1)) * plotW : plotW / 2);
        const yAt = (v) => padT + plotH - (Math.min(maxY, Math.max(0, v)) / maxY) * plotH;

        const gridLines = [0, Math.round(maxY / 2), maxY]
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .map((v) => {
            const y = yAt(v).toFixed(1);
            return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.1)" stroke-dasharray="3 3" /><text x="${padL - 5}" y="${Number(y) + 3}" fill="rgba(255,255,255,0.45)" font-size="8.5" text-anchor="end">★${v}</text>`;
          })
          .join('');

        const xLabels = roundTimeline
          .map((pt, i) => {
            const show = i === 0 || i === roundTimeline.length - 1 || roundTimeline.length <= 8 || i % Math.ceil(roundTimeline.length / 6) === 0;
            if (!show) return '';
            return `<text x="${xAt(i).toFixed(1)}" y="${H - 4}" fill="rgba(255,255,255,0.52)" font-size="8.5" text-anchor="middle">${pt.label}</text>`;
          })
          .join('');

        const pilotSeries = (roundTimeline[0]?.scores || []).map((meta) => {
          const pts = roundTimeline.map((pt, i) => {
            const sc = pt.scores.find((s) => s.id === meta.id) || { stars: 0, flux: 0 };
            const yVal = sc.stars + Math.min(0.85, (sc.flux || 0) / 80);
            return `${xAt(i).toFixed(1)},${yAt(yVal).toFixed(1)}`;
          });
          const last = pts[pts.length - 1]?.split(',') || ['0', '0'];
          return `<polyline fill="none" stroke="${meta.hex}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}" /><circle cx="${last[0]}" cy="${last[1]}" r="3.6" fill="${meta.hex}" stroke="#fff" stroke-width="1" />`;
        }).join('');

        const legendHtml = (roundTimeline[roundTimeline.length - 1]?.scores || [])
          .map((s) => `<span style="color:${s.hex};">● ${s.name} (★${s.stars})</span>`)
          .join('');

        chartBox.innerHTML =
          `<div style="font-size:10.5px; font-weight:900; letter-spacing:1.2px; color:var(--gold); text-transform:uppercase; margin-bottom:4px;">📈 Star Race Comeback Timeline</div>` +
          `<svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;">${gridLines}${xLabels}${pilotSeries}</svg>` +
          `<div class="victory-chart-legend">${legendHtml}</div>`;
        chartBox.classList.remove('hidden');
      } else {
        chartBox.classList.add('hidden');
      }
    }

    const medals = [cvIcon('crown', 17), '🥈', '🥉', '4️⃣'];
    $('victory-podium').innerHTML = standings
      .map(
        (p, idx) => `
      <div class="podium-row ${idx === 0 ? 'first' : ''}">
        <span>${medals[idx]} <span style="color:${p.hex}">${p.name}</span></span>
        <span>
          <span style="color:#ffe600">${cvIcon('star', 14)} ${p.stars}</span> ·
          <span style="color:#00e5ff">${cvIcon('flux', 14)} ${p.flux}</span> ·
          <span style="color:var(--muted); font-size:11px;">(${p.stats.totalFluxEarned} total)</span>
        </span>
      </div>`
      )
      .join('');

    const isOnline = engine.mode === 'online' && Boolean(currentRoom);
    const isOnlineHost = isOnline && (engine.isHost || (socket && currentRoom.hostId === socket.id));
    const playAgainBtn = $('btn-play-again');
    const nextWorldBtn = $('btn-play-random-world');
    const lobbyBtn = $('btn-victory-lobby');
    const waitPill = $('victory-online-wait');

    if (isOnline) {
      playAgainBtn.textContent = '🔄 Online Rematch';
      playAgainBtn.classList.toggle('hidden', !isOnlineHost);
      nextWorldBtn?.classList.toggle('hidden', !isOnlineHost);
      if (lobbyBtn) lobbyBtn.textContent = isOnlineHost ? '🌐 Room Lobby' : 'Leave Room';
      waitPill?.classList.toggle('hidden', isOnlineHost);
    } else {
      playAgainBtn.textContent = 'Play Again';
      playAgainBtn.classList.toggle('hidden', engine.mode !== 'local');
      nextWorldBtn?.classList.toggle('hidden', engine.mode !== 'local');
      if (lobbyBtn) lobbyBtn.textContent = 'Lobby';
      waitPill?.classList.add('hidden');
    }
    lastVictoryScorecard = buildVictoryScorecardPayload({
      isCup: false,
      online: isOnline,
      headline: $('victory-headline').textContent,
      headlineColor: teamStandings && teamStandings.length > 0 ? teamStandings[0].hex : champ.hex,
      worldName: engine.board?.name || 'Chaos Verse',
      rounds: engine.maxRounds || 0,
      isTeamMode: Boolean(teamStandings && teamStandings.length > 0),
      teamStandings,
      standings,
      bonusAwards,
      superlatives,
      roundTimeline,
      xpSummary: careerResult ? xpBanner.textContent : ''
    });
    const shareBtn = $('btn-share-scorecard');
    if (shareBtn) {
      shareBtn.textContent = '📸 Share PNG';
      shareBtn.disabled = false;
    }

    sfx.victoryFanfare?.();
    vibrateTouch([50, 35, 85]);
    $('victory-modal').classList.remove('hidden');
    updateConsolePromptBar?.();
  }
};

const engine = new GameEngine(scene, uiCallbacks);
minigameUI.onHostSpeak = (line, mood, dur) => uiCallbacks.hostSpeak(line, mood, dur);

// 3D Raycast Tactical Tile Inspector HUD
scene.onTileInspect = (tileId) => {
  const el = $('tile-inspector');
  if (tileId == null || engine.phase === 'IDLE' || engine.phase === 'GAME_OVER') {
    el.classList.add('hidden');
    return;
  }
  const info = engine.getTileInspectInfo(tileId);
  if (!info) {
    el.classList.add('hidden');
    return;
  }
  const tags = [];
  if (info.hasStar) tags.push(`★ STAR (${info.starCost}⚡)`);
  if (info.tile.type === 'BANK') tags.push(`🏦 JACKPOT: ${engine.bankJackpot || 6}⚡`);
  const tollGate = (engine.board?.tollGates || []).find((g) => g.fromId === info.tile.id);
  if (tollGate) tags.push(`🌉 ${tollGate.cost}⚡ TOLL SHORTCUT`);
  if (info.hasMine) tags.push('💣 EMP MINE');
  if (info.hasCache) tags.push('☄️ +5⚡ CACHE');
  const distText = info.distFromActive === 0 ? 'HERE' : `${info.distFromActive} step${info.distFromActive === 1 ? '' : 's'} away`;
  el.style.borderColor = info.meta.hex;
  el.innerHTML = `<span style="color:${info.meta.hex}">#${info.tile.id} ${info.meta.label}</span> · ${distText}${
    tags.length ? ` · <span style="color:var(--gold)">${tags.join(' · ')}</span>` : ''
  }`;
  el.classList.remove('hidden');
};

// ==================== LOBBY RENDERING ====================
function renderResumeBanner() {
  const banner = $('resume-match-banner');
  if (!banner) return;
  const saved = loadSavedMatch();
  if (!saved) {
    banner.classList.add('hidden');
    return;
  }
  const active = saved.players?.[saved.turnIndex]?.name || 'PILOT';
  const modeLabel = saved.teamMode ? ' · 2v2 Teams' : '';
  $('resume-match-info').textContent = `Round ${saved.round}/${saved.maxRounds} · ${saved.boardName || saved.boardId}${modeLabel} (${active}'s turn)`;
  banner.classList.remove('hidden');
}

function renderMutatorPicker() {
  const grid = $('local-mutator-picker');
  if (!grid) return;
  grid.innerHTML = RULE_MUTATORS.map((m) => {
    const active = Boolean(localMutators[m.id]);
    return `
      <button class="mutator-chip ${active ? 'active' : ''}" data-mut-id="${m.id}">
        <div class="mutator-chip-title">${m.icon} ${m.name}</div>
        <div class="mutator-chip-desc">${m.desc}</div>
      </button>`;
  }).join('');

  grid.querySelectorAll('.mutator-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      const id = btn.dataset.mutId;
      localMutators[id] = !localMutators[id];
      renderMutatorPicker();
      broadcastTvStateToPhones(engine.getSnapshot());
    });
  });
}

function updateLobbySummaries() {
  const b = getBoard(selectedBoardId, selectedBoardSize, previewBoardSeed);
  const sizeLbl = BOARD_SIZES[selectedBoardSize]?.label || 'Standard';
  const fmtLbl = localTeamMode ? '2v2 Teams' : 'FFA';
  const aiLbl = localAiDifficulty === 'chill' ? 'Chill AI' : localAiDifficulty === 'chaos' ? 'Chaos AI' : 'Pro AI';
  const mutCount = RULE_MUTATORS.filter((m) => localMutators[m.id]).length;
  const mutTag = mutCount > 0 ? ` · ${mutCount} Mutator${mutCount > 1 ? 's' : ''}` : '';

  const rulesPill = $('local-rules-summary');
  if (rulesPill) rulesPill.textContent = `${sizeLbl} · ${localMaxRounds}R · ${fmtLbl} · ${aiLbl}${mutTag}`;

  const launchLine = $('local-launch-summary');
  if (launchLine) {
    launchLine.textContent = `${b.shortName || b.name} · ${sizeLbl} · ${localMaxRounds}R · ${fmtLbl} · ${aiLbl}${mutTag}`;
  }
}

function renderLocalSetup() {
  const list = $('local-pilots-list');
  list.innerHTML = '';

  localConfig.forEach((pilot, idx) => {
    const row = document.createElement('div');
    row.className = 'pilot-row';
    row.style.setProperty('--pilot-accent', pilot.hex || '#00e5ff');
    row.title = `${pilot.passiveName}: ${pilot.passiveDesc} · ULT: ${pilot.ultName}`;
    const chassisMeta = CHASSIS_OPTIONS.find((c) => c.id === pilot.shape) || CHASSIS_OPTIONS[0];
    const hatMeta = HAT_OPTIONS.find((h) => h.id === (pilot.hat || 'NONE')) || HAT_OPTIONS[0];
    const teamMeta = localTeamMode ? TEAM_META[idx < 2 ? 0 : 1] : null;
    const teamBadge = teamMeta
      ? `<span class="team-pill-tag" style="background:${teamMeta.hex}25; color:${teamMeta.hex}; border:1px solid ${teamMeta.hex}88;">${teamMeta.short}</span>`
      : '';
    row.innerHTML = `
      <div class="pilot-row-top">
        <span class="pilot-dot" data-color-idx="${idx}" title="Click to cycle 3D Neon Paint color!" style="background:${pilot.hex}; color:${pilot.hex}"></span>
        ${teamBadge}
        <input class="pilot-input" value="${pilot.name}" maxlength="12" data-idx="${idx}" />
        <button class="role-toggle ${pilot.isBot ? 'bot' : ''}" data-idx="${idx}">
          ${pilot.isBot ? 'AI BOT' : 'HUMAN'}
        </button>
      </div>
      <div class="pilot-steppers-row">
        <div class="console-stepper hero-stepper" data-idx="${idx}" title="${pilot.passiveName}: ${pilot.passiveDesc} · ULT: ${pilot.ultName}">
          <button type="button" class="stepper-arrow" data-step="-1" aria-label="Previous Hero">◀</button>
          <span class="stepper-val">${chassisMeta.label}</span>
          <button type="button" class="stepper-arrow" data-step="1" aria-label="Next Hero">▶</button>
        </div>
        <div class="console-stepper hat-stepper" data-idx="${idx}" title="Cycle 3D Hero Hat Accessory">
          <button type="button" class="stepper-arrow" data-step="-1" aria-label="Previous Hat">◀</button>
          <span class="stepper-val">${hatMeta.label}</span>
          <button type="button" class="stepper-arrow" data-step="1" aria-label="Next Hat">▶</button>
        </div>
      </div>
      <div class="pilot-ult-micro"><span style="color:${pilot.hex}">${pilot.ultIcon || '⚡'} ${pilot.ultName}</span> · ${pilot.passiveName}</div>
    `;
    list.appendChild(row);
  });
  updateLobbySummaries();

  list.querySelectorAll('.pilot-dot[data-color-idx]').forEach((dot) => {
    dot.addEventListener('click', () => {
      sfx.coin();
      const i = Number(dot.dataset.colorIdx);
      const curIdx = NEON_PAINTS.findIndex((p) => p.hex.toLowerCase() === localConfig[i].hex.toLowerCase());
      const next = NEON_PAINTS[(curIdx + 1) % NEON_PAINTS.length];
      localConfig[i].color = next.color;
      localConfig[i].hex = next.hex;
      renderLocalSetup();
      refreshLobbyHeroesOnly(i);
    });
  });

  list.querySelectorAll('.hat-stepper .stepper-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.coin();
      const stepper = btn.closest('.hat-stepper');
      const i = Number(stepper.dataset.idx);
      const dir = Number(btn.dataset.step) || 1;
      const curIdx = Math.max(0, HAT_OPTIONS.findIndex((h) => h.id === (localConfig[i].hat || 'NONE')));
      const next = HAT_OPTIONS[(curIdx + dir + HAT_OPTIONS.length) % HAT_OPTIONS.length];
      localConfig[i].hat = next.id;
      renderLocalSetup();
      refreshLobbyHeroesOnly(i);
    });
  });

  list.querySelectorAll('.hero-stepper .stepper-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.coin();
      const stepper = btn.closest('.hero-stepper');
      const i = Number(stepper.dataset.idx);
      const dir = Number(btn.dataset.step) || 1;
      const pool = getUnlockedChassisOptions();
      const curIdx = Math.max(0, pool.findIndex((c) => c.id === localConfig[i].shape));
      const nextChassis = pool[(curIdx + dir + pool.length) % pool.length];
      equipHeroToSlot(i, nextChassis.id);
      uiCallbacks.showBanner(
        `${nextChassis.label} · ${localConfig[i].ultIcon} ${localConfig[i].ultName}`,
        localConfig[i].hex || '#00e5ff'
      );
    });
  });

  list.querySelectorAll('.pilot-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      const i = Number(e.target.dataset.idx);
      localConfig[i].name = e.target.value.toUpperCase() || PLAYER_PRESETS[i].defaultName;
    });
  });

  list.querySelectorAll('.role-toggle').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      sfx.click();
      const i = Number(e.target.dataset.idx);
      localConfig[i].isBot = !localConfig[i].isBot;
      renderLocalSetup();
    });
  });
}

function renderLegend() {
  const entries = [
    ...Object.values(TILE_TYPES),
    {
      short: '🌉',
      label: 'Shortcut Toll Gate (5⚡)',
      hex: '#00ff9d',
      desc: 'Pay 5⚡ at neon shortcut gates to open a fast Star route (+3⚡ feeds the 🏦 Vault Jackpot!).'
    }
  ];
  $('legend-list').innerHTML = entries
    .map(
      (t) => `
    <div class="legend-item">
      <div class="legend-glyph" style="color:${t.hex}; border-color:${t.hex}">${t.short}</div>
      <div>
        <div style="font-weight:800; color:${t.hex}">${t.label}</div>
        <div style="color:var(--muted); font-size:11px;">${t.desc}</div>
      </div>
    </div>`
    )
    .join('');

  const sheet = $('controls-cheat-sheet');
  if (sheet) {
    const sections = [
      {
        title: '⌨️ Keyboard & Mouse',
        col: '#00e5ff',
        rows: [
          ['Space', 'Roll Dice / Action / Duel Strike'],
          ['1 – 4', 'Crossroads Branch / Trivia A–D'],
          ['U / G', 'Unleash Ultimate / 2v2 Gift 5⚡'],
          ['C / R', 'Follow↔Overview / Reset Camera'],
          ['E (1–8)', '🎭 3D Emote Sticker Popover'],
          ['F / M', 'Host Fast-Forward / Mute Audio'],
          ['Click HUD', 'Tap ★ Star, 🏦 Vault, or Pilot to Scout']
        ]
      },
      {
        title: '🎮 Xbox / Gamepad',
        col: '#00ff9d',
        rows: [
          ['A / RT', 'Roll Dice / Confirm / Action'],
          ['X / D-Pad', 'Browse & Use Held Items'],
          ['Y / RB', 'Ultimate (or Cam) / 2v2 Assist'],
          ['View / Menu', 'Camera Toggle / Host Fast-Forward']
        ]
      },
      {
        title: '📱 Android Touch & QR Phones',
        col: '#ffe600',
        rows: [
          ['Touch Pad', 'Auto floating thumbstick + Action button'],
          ['Pinch / Drag', 'Zoom & Orbit 3D Board Camera'],
          ['⛶ Fullscreen', 'Edge-to-edge mode + Screen Wake Lock'],
          ['📱 QR Scan', 'Turn any phone into Controller or Spectator']
        ]
      }
    ];
    sheet.innerHTML = sections
      .map(
        (sec) => `
        <div style="margin-bottom:9px; padding:7px 9px; border-radius:10px; background:rgba(255,255,255,0.04); border:1px solid ${sec.col}44;">
          <div style="font-size:11px; font-weight:900; color:${sec.col}; margin-bottom:5px; letter-spacing:0.5px;">${sec.title}</div>
          ${sec.rows
            .map(
              ([k, v]) => `
            <div style="display:flex; justify-content:space-between; gap:8px; font-size:10.5px; margin-bottom:3px;">
              <strong style="color:#fff; white-space:nowrap;">${k}</strong>
              <span style="color:var(--muted); text-align:right;">${v}</span>
            </div>`
            )
            .join('')}
        </div>`
      )
      .join('');
  }
}

const switchGuideTab = (tab) => {
  const showCtrl = tab === 'controls';
  $('legend-list')?.classList.toggle('hidden', showCtrl);
  $('controls-cheat-sheet')?.classList.toggle('hidden', !showCtrl);
  const tBtn = $('btn-guide-tiles');
  const cBtn = $('btn-guide-controls');
  if (tBtn) {
    tBtn.classList.toggle('active', !showCtrl);
    tBtn.style.borderColor = !showCtrl ? 'var(--cyan)' : '';
    tBtn.style.color = !showCtrl ? 'var(--cyan)' : '';
  }
  if (cBtn) {
    cBtn.classList.toggle('active', showCtrl);
    cBtn.style.borderColor = showCtrl ? 'var(--gold)' : '';
    cBtn.style.color = showCtrl ? 'var(--gold)' : '';
  }
};
$('btn-guide-tiles')?.addEventListener('click', () => { sfx.click(); switchGuideTab('tiles'); });
$('btn-guide-controls')?.addEventListener('click', () => { sfx.click(); switchGuideTab('controls'); });

function enterGameUI(roomCode = null, wipeLabel = null, wipeAccent = null) {
  scene.clearHeroTurntable3D?.();
  scene.exitHeroSelectStage3D?.();
  closePauseMenu?.(true);
  $('title-screen')?.classList.add('hidden');
  $('world-stage-overlay')?.classList.add('hidden');
  $('hero-stage-overlay')?.classList.add('hidden');
  $('mutators-modal')?.classList.add('hidden');
  $('hero-vault-modal')?.classList.add('hidden');
  $('session-board-modal')?.classList.add('hidden');
  $('afterdark-callout')?.classList.add('hidden');
  $('lobby-screen').classList.add('hidden');
  $('career-modal').classList.add('hidden');
  $('victory-modal').classList.add('hidden');
  $('game-hud').classList.remove('hidden');
  if (roomCode) {
    $('hud-room-badge').textContent = `ROOM: ${roomCode}`;
    $('hud-room-badge').classList.remove('hidden');
    $('ingame-chat-row').classList.remove('hidden');
  } else {
    $('hud-room-badge').classList.add('hidden');
    $('ingame-chat-row').classList.add('hidden');
  }
  const boardMeta = BOARD_LIST.find((b) => b.id === selectedBoardId);
  uiCallbacks.playTransitionWipe(
    wipeLabel || `🌍 ${boardMeta?.name || 'ENTERING CHAOS VERSE'}!`,
    wipeAccent || boardMeta?.accent || '#00e5ff'
  );
  updateConsolePromptBar?.();
}

function returnToLobby({ keepOnlineRoom = false, roomSnapshot = null } = {}) {
  sfx.click();
  closePauseMenu?.(true);
  cancelPartyCup();
  engine.abortMatch();
  minigameUI.hide();
  duelUI.hide();
  $('tile-inspector').classList.add('hidden');
  $('precision-modal').classList.add('hidden');
  $('target-modal')?.classList.add('hidden');
  $('shop-modal').classList.add('hidden');
  $('shrine-modal')?.classList.add('hidden');
  $('branch-modal').classList.add('hidden');
  $('star-modal').classList.add('hidden');
  $('chaos-modal').classList.add('hidden');
  if (window._rouletteCancel) window._rouletteCancel();
  if (window._bonusCeremonyCancel) window._bonusCeremonyCancel();
  if (window._chanceTimeCancel) window._chanceTimeCancel();
  $('roulette-modal')?.classList.add('hidden');
  $('bonus-ceremony-modal')?.classList.add('hidden');
  $('chance-time-modal')?.classList.add('hidden');
  $('settings-modal')?.classList.add('hidden');
  $('host-broadcast-bar')?.classList.add('hidden');
  sfx.stopHostVoice?.();
  $('scene-wipe-overlay')?.classList.add('hidden');
  uiCallbacks.setCutsceneMode(false);
  scene.hideHostPip?.();
  scene.setSecondStarTile?.(null);
  $('victory-modal').classList.add('hidden');
  $('victory-online-wait')?.classList.add('hidden');
  $('legend-panel').classList.add('hidden');
  $('game-hud').classList.add('hidden');
  $('hero-stage-overlay')?.classList.add('hidden');
  $('mutators-modal')?.classList.add('hidden');
  scene.exitHeroSelectStage3D?.();

  if (keepOnlineRoom && (roomSnapshot || currentRoom)) {
    const snap = roomSnapshot || currentRoom;
    currentRoom = snap;
    $('world-stage-overlay')?.classList.add('hidden');
    $('lobby-screen').classList.remove('hidden');
    switchLobbyTab('online');
    renderOnlineRoom(snap);
    sfx.setMusicMode?.('lobby');
  } else {
    if (currentRoom && socket) {
      socket.emit('room:leave');
      clearActiveOnlineRoom();
      currentRoom = null;
      $('online-waiting').classList.add('hidden');
      $('online-entry').classList.remove('hidden');
    }
    $('lobby-screen').classList.add('hidden');
    $('world-stage-overlay')?.classList.remove('hidden');
    sfx.setMusicMode?.('lobby');
  }
  renderCareerUI();
  renderResumeBanner();
  if (!keepOnlineRoom) {
    refreshLobbyPreview(selectedBoardId, selectedBoardSize);
    syncWorldStageUI?.();
  }
  broadcastTvStateToPhones(engine.getSnapshot());
  updateConsolePromptBar?.();
}

// ==================== LOBBY & CAREER EVENTS ====================
$('btn-open-career').addEventListener('click', () => {
  sfx.click();
  renderCareerUI();
  $('career-modal').classList.remove('hidden');
});

$('btn-close-career').addEventListener('click', () => {
  sfx.click();
  $('career-modal').classList.add('hidden');
});

// ==================== HOST SETTINGS MODAL (AUDIO MIXER, FAST BRIEFING & GRAPHICS) ====================
const SETTINGS_KEY = 'chaos_verse_settings_v1';
const loadSettings = () => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return { musicVol: 100, sfxVol: 100, skipBriefing: false, haptics: true, touchPad: 'auto', gfx: 'ultra', ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return { musicVol: 100, sfxVol: 100, skipBriefing: false, haptics: true, touchPad: 'auto', gfx: 'ultra' };
  }
};
let appSettings = loadSettings();

function vibrateTouch(pattern) {
  try {
    if (appSettings.haptics && navigator.vibrate) navigator.vibrate(pattern);
  } catch { /* ignore */ }
}

// Keep Android / iOS / mobile screens awake during active play!
let screenWakeLock = null;
async function requestScreenWakeLock() {
  try {
    if ('wakeLock' in navigator && !screenWakeLock && document.visibilityState === 'visible') {
      screenWakeLock = await navigator.wakeLock.request('screen');
      screenWakeLock.addEventListener?.('release', () => {
        screenWakeLock = null;
      });
    }
  } catch { /* ignore unsupported browsers */ }
}
window.addEventListener('pointerdown', () => requestScreenWakeLock(), { passive: true, once: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') requestScreenWakeLock();
});

// One-Tap Fullscreen Toggle (reclaims Android Chrome address bar space!)
const syncFullscreenBtns = () => {
  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const label = isFs ? '🗗' : '⛶';
  if ($('btn-open-fullscreen')) $('btn-open-fullscreen').textContent = label;
  if ($('btn-hud-fullscreen')) $('btn-hud-fullscreen').textContent = label;
};
const toggleFullscreen = () => {
  sfx.click();
  vibrateTouch(14);
  requestScreenWakeLock();
  const docEl = document.documentElement;
  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  if (!isFs) {
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    if (req) Promise.resolve(req.call(docEl)).catch(() => {});
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) Promise.resolve(exit.call(document)).catch(() => {});
  }
};
$('btn-open-fullscreen')?.addEventListener('click', toggleFullscreen);
$('btn-hud-fullscreen')?.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', syncFullscreenBtns);
document.addEventListener('webkitfullscreenchange', syncFullscreenBtns);
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
  $('btn-open-fullscreen')?.classList.add('hidden');
  $('btn-hud-fullscreen')?.classList.add('hidden');
}

const applySettings = () => {
  sfx.setMusicVolume?.(appSettings.musicVol / 100);
  sfx.setSfxVolume?.(appSettings.sfxVol / 100);
  const hMode = appSettings.hostMode || (appSettings.hostVoice === false ? 'off' : 'trio');
  appSettings.hostMode = hMode;
  sfx.hostMode = hMode;
  sfx.hostVoiceMuted = hMode === 'off';
  minigameUI.skipBriefing = Boolean(appSettings.skipBriefing);
  minigameUI.multiRoundEnabled = appSettings.multiRound !== false;
  scene.setQualityMode?.(appSettings.gfx || 'ultra');
  if ($('set-music-vol')) $('set-music-vol').value = String(appSettings.musicVol);
  if ($('set-music-val')) $('set-music-val').textContent = `${appSettings.musicVol}%`;
  if ($('set-sfx-vol')) $('set-sfx-vol').value = String(appSettings.sfxVol);
  if ($('set-sfx-val')) $('set-sfx-val').textContent = `${appSettings.sfxVol}%`;
  if ($('set-multi-round')) $('set-multi-round').checked = appSettings.multiRound !== false;
  const hostModeLabels = {
    trio: 'All 3 (Vic, Kenny & Guy)',
    vic: 'Vic Vandal (Deadpan British Snob)',
    kenny: 'Kenny Chaos (Raunchy American)',
    guy: 'Guy LeDouche (MXC Field Reporter)',
    off: 'Muted / Off'
  };
  if ($('set-host-mode-val')) $('set-host-mode-val').textContent = hostModeLabels[hMode] || hostModeLabels.trio;
  $('set-host-mode-picker')?.querySelectorAll('.round-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.hm === hMode);
  });
  if ($('set-skip-briefing')) $('set-skip-briefing').checked = Boolean(appSettings.skipBriefing);
  if ($('set-haptics')) $('set-haptics').checked = appSettings.haptics !== false;
  const tpMode = appSettings.touchPad || 'auto';
  if ($('set-touchpad-val')) {
    $('set-touchpad-val').textContent = tpMode === 'on' ? 'Always On' : tpMode === 'off' ? 'Off' : 'Auto';
  }
  $('set-touchpad-picker')?.querySelectorAll('.round-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tp === tpMode);
  });
  if ($('set-gfx-val')) $('set-gfx-val').textContent = appSettings.gfx === 'perf' ? 'Performance' : 'Ultra';
  $('set-gfx-picker')?.querySelectorAll('.round-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.gfx === (appSettings.gfx || 'ultra'));
  });
  try {
    if (typeof syncOnScreenTouchPad === 'function') syncOnScreenTouchPad(minigameUI.phoneMeta);
  } catch { /* before init */ }
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
  } catch { /* ignore */ }
};
applySettings();

const openSettingsModal = () => {
  sfx.click();
  applySettings();
  $('settings-modal')?.classList.remove('hidden');
};
$('btn-open-settings')?.addEventListener('click', openSettingsModal);
$('btn-hud-settings')?.addEventListener('click', openSettingsModal);
$('btn-close-settings')?.addEventListener('click', () => {
  sfx.click();
  $('settings-modal')?.classList.add('hidden');
  if (reopenPauseAfterSubmodal) {
    reopenPauseAfterSubmodal = false;
    openPauseMenu(true);
  }
});
$('set-music-vol')?.addEventListener('input', (e) => {
  appSettings.musicVol = Number(e.target.value);
  applySettings();
});
$('set-sfx-vol')?.addEventListener('input', (e) => {
  appSettings.sfxVol = Number(e.target.value);
  applySettings();
});
$('set-multi-round')?.addEventListener('change', (e) => {
  appSettings.multiRound = Boolean(e.target.checked);
  sfx.click();
  applySettings();
  renderArcadeRoster();
});
$('set-host-mode-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.hm || 'trio';
    appSettings.hostMode = mode;
    appSettings.hostVoice = mode !== 'off';
    sfx.click();
    applySettings();
    if (mode === 'off') {
      sfx.stopHostVoice?.();
      $('host-broadcast-bar')?.classList.add('hidden');
    } else if (mode === 'vic') {
      uiCallbacks.hostSpeak('', 'hype', 4200, 'welcome_vic');
    } else if (mode === 'kenny') {
      uiCallbacks.hostSpeak('', 'hype', 4200, 'mic_check_kenny');
    } else if (mode === 'guy') {
      uiCallbacks.hostSpeak('', 'hype', 4200, 'welcome_guy');
    } else {
      uiCallbacks.hostSpeak('', 'hype', 4200, 'welcome');
    }
  });
});
$('set-skip-briefing')?.addEventListener('change', (e) => {
  appSettings.skipBriefing = Boolean(e.target.checked);
  sfx.click();
  applySettings();
});
$('set-haptics')?.addEventListener('change', (e) => {
  appSettings.haptics = Boolean(e.target.checked);
  sfx.click();
  if (appSettings.haptics) vibrateTouch(22);
  applySettings();
});
$('set-touchpad-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    appSettings.touchPad = btn.dataset.tp || 'auto';
    sfx.click();
    applySettings();
  });
});
$('set-gfx-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    appSettings.gfx = btn.dataset.gfx || 'ultra';
    sfx.click();
    applySettings();
  });
});

function switchLobbyTab(tabName) {
  sfx.click();
  ['local', 'online', 'arcade'].forEach((t) => {
    $(`tab-${t}`).classList.toggle('active', t === tabName);
    $(`panel-${t}`).classList.toggle('hidden', t !== tabName);
  });
  if (tabName === 'online') requestPublicRooms();
}

let titleWelcomeSpoken = false;
let focusedHeroSlot = 0;

function _buildPreviewPilots() {
  const b = scene.board || getBoard(selectedBoardId, selectedBoardSize, previewBoardSeed);
  return localConfig.map((p, idx) => ({
    ...p,
    tileId: Math.min(b.tiles.length - 1, idx * Math.max(4, Math.floor(b.tiles.length / 5))),
    hasShield: p.shape === 'sentinel',
    auraId: idx === 0 ? profile.equippedAura : 'DEFAULT'
  }));
}

function syncWorldStageUI() {
  const idx = Math.max(0, BOARD_LIST.findIndex((b) => b.id === selectedBoardId));
  const b = BOARD_LIST[idx] || BOARD_LIST[0];
  const dock = document.querySelector('.world-stage-dock');
  if (dock) dock.style.setProperty('--ws-accent', b.accent || '#00e5ff');
  if ($('ws-world-kicker')) $('ws-world-kicker').textContent = `${(b.shortName || b.name).toUpperCase()} · WORLD ${idx + 1} OF ${BOARD_LIST.length}`;
  if ($('ws-world-title')) $('ws-world-title').textContent = b.name.replace(/^[^\w]+/, '').trim() || b.name;
  if ($('ws-world-gimmick')) $('ws-world-gimmick').textContent = b.gimmick || 'Race for Chaos Stars & survive 80 3D mini-games!';

  const strip = $('ws-world-strip');
  if (strip) {
    strip.innerHTML = BOARD_LIST.map((item) => {
      const active = item.id === selectedBoardId;
      return `<button type="button" class="ws-strip-pill ${active ? 'active' : ''}" data-board-id="${item.id}" style="--pill-accent:${item.accent || '#00e5ff'}">${item.shortName || item.name}</button>`;
    }).join('');
    strip.querySelectorAll('.ws-strip-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.boardId === selectedBoardId) return;
        selectedBoardId = btn.dataset.boardId;
        rerollPreviewSeed();
        sfx.click();
        renderBoardPickers();
        refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
        syncWorldStageUI();
        broadcastTvStateToPhones(engine.getSnapshot());
      });
    });
  }

  const sizeLbl = BOARD_SIZES[selectedBoardSize]?.label || 'Standard';
  if ($('btn-ws-size')) $('btn-ws-size').textContent = `🗺️ ${sizeLbl}`;
  if ($('btn-ws-rounds')) $('btn-ws-rounds').textContent = `⏱️ ${localMaxRounds} Rounds`;
  if ($('btn-ws-mode')) $('btn-ws-mode').textContent = localTeamMode ? '🤝 2v2 Teams' : '⚔️ FFA';
  const aiLbl = localAiDifficulty === 'chill' ? 'Chill AI' : localAiDifficulty === 'chaos' ? 'Chaos AI' : 'Pro AI';
  if ($('btn-ws-ai')) $('btn-ws-ai').textContent = `🤖 ${aiLbl}`;
  const mutCount = RULE_MUTATORS.filter((m) => localMutators[m.id]).length;
  const mutBtn = $('btn-ws-mutators');
  if (mutBtn) {
    mutBtn.textContent = mutCount > 0 ? `⚡ Rules (${mutCount})` : '⚡ Rules';
    mutBtn.classList.toggle('has-muts', mutCount > 0);
  }
  const saved = loadSavedMatch();
  $('btn-ws-resume')?.classList.toggle('hidden', !saved);
  syncAfterDarkUI();
}

function stepWorldCarousel(dir = 1) {
  const idx = BOARD_LIST.findIndex((b) => b.id === selectedBoardId);
  const next = BOARD_LIST[(idx + dir + BOARD_LIST.length) % BOARD_LIST.length];
  selectedBoardId = next.id;
  rerollPreviewSeed();
  sfx.click();
  renderBoardPickers();
  refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
  syncWorldStageUI();
  broadcastTvStateToPhones(engine.getSnapshot());
}

function enterWorldStage() {
  scene.exitHeroSelectStage3D?.();
  scene.clearHeroTurntable3D?.();
  $('title-screen')?.classList.add('hidden');
  $('lobby-screen')?.classList.add('hidden');
  $('hero-stage-overlay')?.classList.add('hidden');
  $('world-stage-overlay')?.classList.remove('hidden');
  refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
  syncWorldStageUI();
  updateConsolePromptBar?.();
}

function renderFighterTray() {
  const tray = $('hs-fighter-tray');
  if (!tray) return;
  tray.innerHTML = localConfig.map((pilot, idx) => {
    const chassisMeta = CHASSIS_OPTIONS.find((c) => c.id === pilot.shape) || CHASSIS_OPTIONS[0];
    const hatMeta = HAT_OPTIONS.find((h) => h.id === (pilot.hat || 'NONE')) || HAT_OPTIONS[0];
    const teamMeta = localTeamMode ? TEAM_META[idx < 2 ? 0 : 1] : null;
    const slotTag = teamMeta ? `${teamMeta.short} P${idx + 1}` : `P${idx + 1}`;
    return `
      <div class="fighter-card ${idx === focusedHeroSlot ? 'focused' : ''}" data-slot="${idx}" style="--pilot-accent:${pilot.hex || '#00e5ff'}">
        <div class="fighter-card-head">
          <span class="fighter-slot-tag">${slotTag}</span>
          <input class="fighter-name-input" value="${pilot.name}" maxlength="12" data-idx="${idx}" />
        </div>
        <div class="fighter-meta-row">
          <button type="button" class="fighter-paint-btn" data-paint-idx="${idx}" title="Cycle 3D Neon Paint">
            <span class="fighter-paint-dot" style="background:${pilot.hex}; color:${pilot.hex}"></span> Paint
          </button>
          <button type="button" class="role-toggle ${pilot.isBot ? 'bot' : ''}" data-role-idx="${idx}">
            ${pilot.isBot ? 'AI BOT' : 'HUMAN'}
          </button>
        </div>
        <div class="console-stepper hs-hero-stepper" data-idx="${idx}" style="margin-bottom:5px;">
          <button type="button" class="stepper-arrow" data-step="-1" aria-label="Prev Hero">◀</button>
          <span class="stepper-val">${chassisMeta.label}</span>
          <button type="button" class="stepper-arrow" data-step="1" aria-label="Next Hero">▶</button>
        </div>
        <div class="console-stepper hat-stepper hs-hat-stepper" data-idx="${idx}">
          <button type="button" class="stepper-arrow" data-step="-1" aria-label="Prev Hat">◀</button>
          <span class="stepper-val">${hatMeta.label}</span>
          <button type="button" class="stepper-arrow" data-step="1" aria-label="Next Hat">▶</button>
        </div>
        <div class="fighter-ult-box">
          <div class="fighter-ult-title">${pilot.ultIcon || '⚡'} ${pilot.ultName || 'ULTIMATE'}</div>
          <div class="fighter-passive-txt">${pilot.passiveName || ''}: ${pilot.passiveDesc || ''}</div>
        </div>
      </div>`;
  }).join('');

  tray.querySelectorAll('.fighter-card').forEach((card) => {
    card.addEventListener('pointerdown', () => {
      const s = Number(card.dataset.slot);
      if (s !== focusedHeroSlot) {
        focusedHeroSlot = s;
        tray.querySelectorAll('.fighter-card').forEach((c, i) => c.classList.toggle('focused', i === focusedHeroSlot));
        scene.updateHeroSelectStage3D?.(null, -1, focusedHeroSlot);
      }
    });
  });

  tray.querySelectorAll('.fighter-name-input').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      const i = Number(e.target.dataset.idx);
      localConfig[i].name = e.target.value.toUpperCase() || PLAYER_PRESETS[i].defaultName;
    });
  });

  tray.querySelectorAll('[data-paint-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.paintIdx);
      focusedHeroSlot = i;
      sfx.coin();
      const curIdx = NEON_PAINTS.findIndex((p) => p.hex.toLowerCase() === localConfig[i].hex.toLowerCase());
      const next = NEON_PAINTS[(curIdx + 1) % NEON_PAINTS.length];
      localConfig[i].color = next.color;
      localConfig[i].hex = next.hex;
      renderFighterTray();
      renderLocalSetup();
      scene.updateHeroSelectStage3D?.(_buildPreviewPilots(), i, i);
    });
  });

  tray.querySelectorAll('[data-role-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.roleIdx);
      focusedHeroSlot = i;
      sfx.click();
      localConfig[i].isBot = !localConfig[i].isBot;
      renderFighterTray();
      renderLocalSetup();
    });
  });

  tray.querySelectorAll('.hs-hero-stepper .stepper-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.closest('.hs-hero-stepper').dataset.idx);
      const dir = Number(btn.dataset.step) || 1;
      cycleFighterHero(i, dir);
    });
  });

  tray.querySelectorAll('.hs-hat-stepper .stepper-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.closest('.hs-hat-stepper').dataset.idx);
      const dir = Number(btn.dataset.step) || 1;
      cycleFighterHat(i, dir);
    });
  });
}

function cycleFighterHero(i, dir = 1) {
  focusedHeroSlot = i;
  sfx.coin();
  const pool = getUnlockedChassisOptions();
  const curIdx = Math.max(0, pool.findIndex((c) => c.id === localConfig[i].shape));
  const nextChassis = pool[(curIdx + dir + pool.length) % pool.length];
  equipHeroToSlot(i, nextChassis.id);
  uiCallbacks.showBanner(`${nextChassis.label} · ${localConfig[i].ultIcon} ${localConfig[i].ultName}`, localConfig[i].hex || '#00e5ff');
}

function cycleFighterHat(i, dir = 1) {
  focusedHeroSlot = i;
  sfx.coin();
  const curIdx = Math.max(0, HAT_OPTIONS.findIndex((h) => h.id === (localConfig[i].hat || 'NONE')));
  const next = HAT_OPTIONS[(curIdx + dir + HAT_OPTIONS.length) % HAT_OPTIONS.length];
  localConfig[i].hat = next.id;
  renderFighterTray();
  renderLocalSetup();
  scene.updateHeroSelectStage3D?.(_buildPreviewPilots(), i, i);
}

function enterHeroStage() {
  sfx.click();
  vibrateTouch(18);
  $('title-screen')?.classList.add('hidden');
  $('lobby-screen')?.classList.add('hidden');
  $('world-stage-overlay')?.classList.add('hidden');
  $('hero-stage-overlay')?.classList.remove('hidden');

  const b = BOARD_LIST.find((item) => item.id === selectedBoardId) || BOARD_LIST[0];
  const sizeLbl = BOARD_SIZES[selectedBoardSize]?.label || 'Standard';
  if ($('hs-match-summary')) {
    $('hs-match-summary').textContent = `${b.shortName || b.name} · ${sizeLbl} · ${localMaxRounds}R · ${localTeamMode ? '2v2' : 'FFA'}`;
  }
  focusedHeroSlot = 0;
  renderFighterTray();
  scene.enterHeroSelectStage3D?.(_buildPreviewPilots(), 0);
  updateConsolePromptBar?.();
}

function openMutatorsModal() {
  sfx.click();
  const grid = $('ws-mutator-picker');
  if (grid) {
    grid.innerHTML = RULE_MUTATORS.map((m) => {
      const active = Boolean(localMutators[m.id]);
      return `
        <button type="button" class="mutator-chip ${active ? 'active' : ''}" data-mut-id="${m.id}">
          <div class="mutator-chip-title">${m.icon} ${m.name}</div>
          <div class="mutator-chip-desc">${m.desc}</div>
        </button>`;
    }).join('');
    grid.querySelectorAll('.mutator-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        localMutators[btn.dataset.mutId] = !localMutators[btn.dataset.mutId];
        renderMutatorPicker();
        syncWorldStageUI();
        openMutatorsModal();
      });
    });
  }
  $('ws-showdown-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.iv) === localShowdownEvery);
  });
  $('mutators-modal')?.classList.remove('hidden');
}

// World Stage & Hero Stage Event Listeners
$('btn-ws-back-title')?.addEventListener('click', () => {
  sfx.click();
  $('world-stage-overlay')?.classList.add('hidden');
  $('title-screen')?.classList.remove('hidden');
  updateConsolePromptBar?.();
});
$('btn-ws-prev')?.addEventListener('click', () => stepWorldCarousel(-1));
$('btn-ws-next')?.addEventListener('click', () => stepWorldCarousel(1));
$('btn-ws-size')?.addEventListener('click', () => {
  const sizes = ['compact', 'standard', 'grand'];
  selectedBoardSize = sizes[(sizes.indexOf(selectedBoardSize) + 1) % sizes.length];
  $('local-size-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.size === selectedBoardSize));
  sfx.click();
  renderBoardPickers();
  refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
  syncWorldStageUI();
});
$('btn-ws-rounds')?.addEventListener('click', () => {
  const rList = [5, 10, 15];
  localMaxRounds = rList[(rList.indexOf(localMaxRounds) + 1) % rList.length];
  $('local-round-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.rounds) === localMaxRounds));
  sfx.click();
  syncWorldStageUI();
});
$('btn-ws-mode')?.addEventListener('click', () => {
  localTeamMode = !localTeamMode;
  $('local-mode-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', (b.dataset.team === '1') === localTeamMode));
  sfx.click();
  renderLocalSetup();
  syncWorldStageUI();
});
$('btn-ws-ai')?.addEventListener('click', () => {
  const levels = ['chill', 'pro', 'chaos'];
  localAiDifficulty = levels[(levels.indexOf(localAiDifficulty) + 1) % levels.length];
  $('local-ai-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.ai === localAiDifficulty));
  sfx.click();
  syncWorldStageUI();
});
$('btn-ws-reroll')?.addEventListener('click', () => {
  rerollPreviewSeed();
  sfx.diceLand(6);
  refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
  uiCallbacks.showBanner('🎲 NEW PROCEDURAL MAP LAYOUT!', '#00e5ff');
});
$('btn-ws-mutators')?.addEventListener('click', () => openMutatorsModal());
$('btn-close-mutators')?.addEventListener('click', () => {
  sfx.click();
  $('mutators-modal')?.classList.add('hidden');
});
$('ws-showdown-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    localShowdownEvery = Number(btn.dataset.iv) || 2;
    $('local-showdown-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.every) === localShowdownEvery));
    $('ws-showdown-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.iv) === localShowdownEvery));
    syncWorldStageUI?.();
  });
});
$('btn-ws-career')?.addEventListener('click', () => {
  sfx.click();
  renderCareerUI();
  $('career-modal')?.classList.remove('hidden');
});
$('btn-ws-settings')?.addEventListener('click', () => openSettingsModal());
$('btn-ws-qr')?.addEventListener('click', () => $('btn-open-qr')?.click());
$('btn-ws-resume')?.addEventListener('click', () => $('btn-resume-saved')?.click());
$('btn-ws-next-stage')?.addEventListener('click', () => enterHeroStage());

$('btn-hs-back-worlds')?.addEventListener('click', () => {
  sfx.click();
  enterWorldStage();
});
$('btn-hs-qr')?.addEventListener('click', () => $('btn-open-qr')?.click());
$('btn-hs-launch')?.addEventListener('click', () => {
  scene.exitHeroSelectStage3D?.();
  $('btn-start-local')?.click();
});

const TITLE_MENU_IDS = ['btn-title-local', 'btn-title-online', 'btn-title-arcade', 'btn-title-career'];
let gpTitleIdx = 0;

function focusTitleButton(idx, playSound = false) {
  gpTitleIdx = ((idx % TITLE_MENU_IDS.length) + TITLE_MENU_IDS.length) % TITLE_MENU_IDS.length;
  TITLE_MENU_IDS.forEach((id, i) => {
    $(id)?.classList.toggle('gp-focus', i === gpTitleIdx);
  });
  if (playSound) sfx.click();
}

function enterLobbyFromTitle(tabName = 'local', openCareer = false) {
  sfx.unlock();
  sfx.click();
  vibrateTouch(18);
  if (!titleWelcomeSpoken) {
    titleWelcomeSpoken = true;
    uiCallbacks.hostSpeak('WELCOME TO CHAOS VERSE! Pick a world or jump straight into 80 3D mini-games!', 'hype', 4200, 'welcome');
  }
  if (openCareer) {
    renderCareerUI();
    $('career-modal')?.classList.remove('hidden');
    updateConsolePromptBar?.();
    return;
  }
  if (tabName === 'local') {
    enterWorldStage();
    return;
  }
  $('title-screen')?.classList.add('hidden');
  $('world-stage-overlay')?.classList.add('hidden');
  $('hero-stage-overlay')?.classList.add('hidden');
  $('lobby-screen')?.classList.remove('hidden');
  switchLobbyTab(tabName);
  updateConsolePromptBar?.();
}

TITLE_MENU_IDS.forEach((id, idx) => {
  $(id)?.addEventListener('mouseenter', () => {
    gpTitleIdx = idx;
    TITLE_MENU_IDS.forEach((otherId) => $(otherId)?.classList.remove('gp-focus'));
  });
});

$('btn-title-local')?.addEventListener('click', () => enterLobbyFromTitle('local'));
$('btn-title-online')?.addEventListener('click', () => enterLobbyFromTitle('online'));
$('btn-title-arcade')?.addEventListener('click', () => enterLobbyFromTitle('arcade'));
$('btn-title-career')?.addEventListener('click', () => enterLobbyFromTitle('local', true));
$('btn-back-title')?.addEventListener('click', () => {
  sfx.click();
  $('lobby-screen')?.classList.add('hidden');
  $('title-screen')?.classList.remove('hidden');
  updateConsolePromptBar?.();
});

$('tab-local').addEventListener('click', () => enterWorldStage());
$('tab-online').addEventListener('click', () => switchLobbyTab('online'));
$('tab-arcade').addEventListener('click', () => switchLobbyTab('arcade'));

function launchPracticeMinigame(gameId) {
  scene.clearHeroTurntable3D?.();
  scene.exitHeroSelectStage3D?.();
  sfx.click();
  sfx.setMusicMode('showdown');
  $('title-screen')?.classList.add('hidden');
  $('world-stage-overlay')?.classList.add('hidden');
  $('hero-stage-overlay')?.classList.add('hidden');
  $('mutators-modal')?.classList.add('hidden');
  $('hero-vault-modal')?.classList.add('hidden');
  $('session-board-modal')?.classList.add('hidden');
  $('qr-modal')?.classList.add('hidden');
  $('lobby-screen').classList.add('hidden');
  const roster = localConfig.map((p, idx) => ({
    id: idx,
    name: p.name || PLAYER_PRESETS[idx]?.defaultName || `PILOT ${idx + 1}`,
    shape: p.shape || 'valkyrie',
    hat: p.hat || 'NONE',
    color: p.color || 0xff2a54,
    hex: p.hex || '#ff2a54',
    isBot: Boolean(p.isBot)
  }));
  minigameUI.startPractice(
    gameId,
    roster,
    () => {
      sfx.setMusicMode('lobby');
      $('lobby-screen').classList.remove('hidden');
      refreshLobbyPreview(selectedBoardId, selectedBoardSize);
      renderArcadeRoster();
      broadcastTvStateToPhones(engine.getSnapshot());
      updateConsolePromptBar();
    },
    getBoard(selectedBoardId, selectedBoardSize).biome
  );
  updateConsolePromptBar();
}

let activeArcadeCategory = 'ALL';
function matchesArcadeCat(g, cat, favSet = null) {
  if (cat === 'ALL') return true;
  if (cat === 'FAVS') {
    const set = favSet || new Set(loadProfile()?.favoriteGames || []);
    return set.has(g.id);
  }
  const b = (g.badge || '').toUpperCase();
  if (cat === 'BOSS') return /1V3|BOSS/.test(b);
  if (cat === 'COOP') return /2V2|CO-OP/.test(b);
  if (cat === 'BATTLE') return /BATTLE|KNOCKOUT|TAG|ARENA|TRON|FIGHT|TERRITORY|AREA|BOSS|1V3/.test(b);
  if (cat === 'SURVIVAL') return /SURVIVAL|DODGE|CHASE|CLIMB|BELT|BALANCE|CLASSIC|HEIST/.test(b);
  if (cat === 'SPORTS') return /SPORTS|RACE|AIM|SKILL|PRECISION|PINBALL|FISHING|DROP|SURF|COLLECT|LOOT|HUNT|RUSH|FREEFALL|ARCADE|HERD|FLIGHT|MAZE/.test(b);
  if (cat === 'REFLEX') return /REFLEX|QUIZ|MASH|RHYTHM|MEMORY|STOP|JUMP/.test(b);
  return true;
}

let arcadeSearchQuery = '';
let arcadeNeedGoldOnly = false;

function renderArcadeRoster() {
  profile = loadProfile();
  const bests = profile.arcadeBest || {};
  const favSet = new Set(profile.favoriteGames || []);
  const favBtn = $('btn-arcade-favs');
  if (favBtn) favBtn.textContent = `⭐ Favs (${favSet.size})`;
  const goldCount = MINIGAME_ROSTER.filter((g) => (bests[g.id] || 0) >= 90).length;
  const goldProg = $('arcade-gold-progress');
  if (goldProg) goldProg.textContent = `🥇 ${goldCount}/${MINIGAME_ROSTER.length}`;

  const grid = $('arcade-roster-grid');
  const q = arcadeSearchQuery.trim().toLowerCase();
  const list = MINIGAME_ROSTER.filter((g) => {
    if (!matchesArcadeCat(g, activeArcadeCategory, favSet)) return false;
    if (arcadeNeedGoldOnly && (bests[g.id] || 0) >= 90) return false;
    if (q) {
      const hay = `${g.title} ${g.shortName} ${g.subtitle} ${g.badge}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (list.length === 0) {
    const emptyMsg =
      activeArcadeCategory === 'FAVS' && favSet.size === 0
        ? 'No favorite mini-games yet — tap the ☆ star on any game card to build your custom Favorites Cup playlist!'
        : 'No mini-games match your filter — try clearing the search box!';
    grid.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:18px 10px; color:var(--muted); font-size:12.5px;">${emptyMsg}</div>`;
    return;
  }

  grid.innerHTML = list.map((g) => {
    const best = bests[g.id] || 0;
    const medal = getMedalForScore(best);
    const bestLabel = best > 0 ? `${medal ? medal.icon : ''} BEST ${best}` : g.badge;
    const isFav = favSet.has(g.id);
    const is3R = appSettings.multiRound !== false && MULTI_ROUND_GAMES.has(g.id);
    return `
    <button class="arcade-card" style="--game-color:${g.color}" data-game-id="${g.id}">
      <div class="arcade-card-top">
        <span style="color:${g.color}">${g.icon} ${g.shortName}</span>
        <span style="display:flex; align-items:center; gap:5px;">
          ${is3R ? '<span class="arcade-card-badge" style="color:var(--gold); border:1px solid rgba(255,230,0,0.45); background:rgba(255,230,0,0.12);" title="Best-of-3 Escalating Rounds">🔁 3R</span>' : ''}
          <span class="arcade-card-badge" style="${medal ? `color:${medal.color}; border:1px solid ${medal.color}55;` : ''}">${bestLabel}</span>
          <span class="arcade-fav-btn ${isFav ? 'fav' : ''}" role="button" tabindex="0" data-fav-id="${g.id}" title="${isFav ? 'Remove from Favorites' : 'Add to Favorites Cup Playlist'}">${isFav ? '★' : '☆'}</span>
        </span>
      </div>
      <div class="arcade-card-desc">${g.subtitle}</div>
    </button>`;
  }).join('');

  grid.querySelectorAll('.arcade-fav-btn').forEach((star) => {
    const onFav = (e) => {
      e.preventDefault();
      e.stopPropagation();
      sfx.click();
      vibrateTouch(14);
      profile = toggleFavoriteGame(star.dataset.favId);
      renderArcadeRoster();
    };
    star.addEventListener('click', onFav);
    star.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') onFav(e);
    });
  });

  grid.querySelectorAll('.arcade-card').forEach((btn) => {
    btn.addEventListener('click', () => launchPracticeMinigame(btn.dataset.gameId));
  });
}

$('arcade-search')?.addEventListener('input', (e) => {
  arcadeSearchQuery = e.target.value || '';
  renderArcadeRoster();
});

$('btn-arcade-need-gold')?.addEventListener('click', () => {
  sfx.click();
  arcadeNeedGoldOnly = !arcadeNeedGoldOnly;
  const btn = $('btn-arcade-need-gold');
  if (btn) {
    btn.style.borderColor = arcadeNeedGoldOnly ? 'var(--gold)' : '';
    btn.style.color = arcadeNeedGoldOnly ? 'var(--gold)' : '';
    btn.style.background = arcadeNeedGoldOnly ? 'rgba(255,230,0,0.16)' : '';
  }
  renderArcadeRoster();
});

document.querySelectorAll('.arcade-filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    activeArcadeCategory = btn.dataset.cat || 'ALL';
    document.querySelectorAll('.arcade-filter-btn').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('active', on);
      b.style.borderColor = on ? 'var(--cyan)' : '';
      b.style.color = on ? 'var(--cyan)' : '';
    });
    renderArcadeRoster();
  });
});

// ==================== 🏆 5/7/10-GAME PARTY CUP (LOCAL & ONLINE) ====================
let activePartyCup = null;
let lastVictoryWasCup = false;
let lastVictoryScorecard = null;
let lastCupConfig = { online: false, isHost: true, count: 5, theme: 'ALL' };

function cancelPartyCup() {
  if (activePartyCup?.nextTimer) clearTimeout(activePartyCup.nextTimer);
  activePartyCup = null;
}

function pickBalancedCupLineup(count = 5, theme = 'ALL') {
  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
  if (theme && theme !== 'ALL') {
    const themed = shuffle(MINIGAME_ROSTER.filter((g) => matchesArcadeCat(g, theme)));
    if (themed.length >= count) return themed.slice(0, count);
    const used = new Set(themed.map((g) => g.id));
    const fill = shuffle(MINIGAME_ROSTER.filter((g) => !used.has(g.id)));
    return [...themed, ...fill].slice(0, count);
  }
  const cats = ['BATTLE', 'SURVIVAL', 'SPORTS', 'REFLEX'];
  const chosen = [];
  const used = new Set();

  for (const cat of cats) {
    const pool = shuffle(MINIGAME_ROSTER.filter((g) => !used.has(g.id) && matchesArcadeCat(g, cat)));
    if (pool[0]) {
      chosen.push(pool[0]);
      used.add(pool[0].id);
    }
  }
  const rest = shuffle(MINIGAME_ROSTER.filter((g) => !used.has(g.id)));
  while (chosen.length < count && rest.length > 0) {
    const g = rest.shift();
    chosen.push(g);
    used.add(g.id);
  }
  return shuffle(chosen);
}

const CUP_THEME_LABELS = {
  ALL: '🌟 ALL-STAR CUP',
  FAVS: '⭐ FAVORITES CUP',
  BOSS: '👑 1v3 BOSS CUP',
  COOP: '🤝 2v2 CO-OP CUP',
  BATTLE: '⚔️ BATTLE CUP',
  SURVIVAL: '🏃 SURVIVAL CUP',
  SPORTS: '🎯 SPORTS CUP',
  REFLEX: '⚡ REFLEX BLITZ'
};

async function startPartyCup(count = 5, theme = 'ALL') {
  const safeCount = [5, 7, 10].includes(Number(count)) ? Number(count) : 5;
  const safeTheme = CUP_THEME_LABELS[theme] ? theme : 'ALL';
  cancelPartyCup();
  lastVictoryWasCup = false;
  sfx.bonus();
  sfx.setMusicMode('showdown');
  scene.clearHeroTurntable3D?.();
  scene.exitHeroSelectStage3D?.();
  $('title-screen')?.classList.add('hidden');
  $('world-stage-overlay')?.classList.add('hidden');
  $('hero-stage-overlay')?.classList.add('hidden');
  $('mutators-modal')?.classList.add('hidden');
  $('hero-vault-modal')?.classList.add('hidden');
  $('session-board-modal')?.classList.add('hidden');
  $('qr-modal')?.classList.add('hidden');
  $('victory-modal')?.classList.add('hidden');
  $('victory-online-wait')?.classList.add('hidden');
  $('game-hud')?.classList.add('hidden');
  $('lobby-screen').classList.add('hidden');

  const roster = localConfig.map((p, idx) => ({
    id: idx,
    name: p.name || PLAYER_PRESETS[idx]?.defaultName || `PILOT ${idx + 1}`,
    shape: p.shape || 'valkyrie',
    hat: p.hat || 'NONE',
    color: p.color || 0xff2a54,
    hex: p.hex || '#ff2a54',
    isBot: Boolean(p.isBot),
    stars: 0,
    flux: 0,
    cupPts: 0,
    rawPts: 0,
    wins: 0,
    stats: { totalFluxEarned: 0 }
  }));
  const humans = roster.filter((p) => !p.isBot);

  activePartyCup = {
    online: false,
    isHost: true,
    roster,
    humans: humans.length > 0 ? humans : [roster[0]],
    games: pickBalancedCupLineup(safeCount, safeTheme),
    theme: safeTheme,
    themeLabel: CUP_THEME_LABELS[safeTheme],
    index: 0,
    biome: getBoard(selectedBoardId, selectedBoardSize).biome,
    nextTimer: null,
    scoreCollector: null
  };

  runNextCupMatch();
}

function startOnlinePartyCup({ code, hostId, boardId, theme = 'ALL', gameIds = [], players = [] }) {
  const safeTheme = CUP_THEME_LABELS[theme] ? theme : 'ALL';
  const games = (gameIds || [])
    .map((id) => MINIGAME_ROSTER.find((g) => g.id === id))
    .filter(Boolean);
  if (games.length === 0) return;

  cancelPartyCup();
  lastVictoryWasCup = false;
  sfx.bonus();
  sfx.setMusicMode('showdown');
  scene.clearHeroTurntable3D?.();
  scene.exitHeroSelectStage3D?.();
  $('title-screen')?.classList.add('hidden');
  $('world-stage-overlay')?.classList.add('hidden');
  $('hero-stage-overlay')?.classList.add('hidden');
  $('mutators-modal')?.classList.add('hidden');
  $('hero-vault-modal')?.classList.add('hidden');
  $('session-board-modal')?.classList.add('hidden');
  $('qr-modal')?.classList.add('hidden');
  $('victory-modal')?.classList.add('hidden');
  $('victory-online-wait')?.classList.add('hidden');
  $('game-hud')?.classList.add('hidden');
  $('lobby-screen').classList.add('hidden');
  $('hud-room-badge').textContent = `CUP · ${code}`;
  $('hud-room-badge').classList.remove('hidden');

  const roster = players.map((p, idx) => ({
    ...PLAYER_PRESETS[idx],
    ...p,
    id: idx,
    teamId: idx < 2 ? 0 : 1,
    stars: 0,
    flux: 0,
    cupPts: 0,
    rawPts: 0,
    wins: 0,
    stats: { totalFluxEarned: 0 }
  }));
  const myHumans = roster.filter((p) => !p.isBot && p.socketId === socket?.id);

  activePartyCup = {
    online: true,
    isHost: socket?.id === hostId,
    roomCode: code,
    roster,
    humans: myHumans,
    games,
    theme: safeTheme,
    themeLabel: `🌐 ${CUP_THEME_LABELS[safeTheme]}`,
    index: 0,
    biome: getBoard(boardId || 'TROPICAL_LAGOON', 'standard').biome,
    nextTimer: null,
    scoreCollector: null
  };

  runNextCupMatch();
}

async function runNextCupMatch() {
  const cup = activePartyCup;
  if (!cup) return;
  if (cup.index >= cup.games.length) {
    finishPartyCup();
    return;
  }

  const game = cup.games[cup.index];
  const matchNum = cup.index + 1;
  const totalGames = cup.games.length;

  // Spin the 3D Mini-Game Roulette Stage for this Cup Match!
  uiCallbacks.hostSpeak?.(
    `${cup.themeLabel || '🏆 PARTY CUP'} Match ${matchNum} of ${totalGames} — spinning the wheel for ${game.icon} ${game.shortName}!`,
    'hype',
    3000
  );
  await uiCallbacks.showMinigameRoulette(game, MINIGAME_ROSTER, false, false);
  if (activePartyCup !== cup) return;
  uiCallbacks.playTransitionWipe?.(`${game.icon} MATCH ${matchNum}/${totalGames}`, game.color);

  const roundScores = new Map();
  let roundDone = false;
  let settleFallbackTimer = null;

  const finalizeCupRound = () => {
    if (activePartyCup !== cup || roundDone) return;
    roundDone = true;
    clearTimeout(settleFallbackTimer);
    cup.scoreCollector = null;
    const cupBonuses = [10, 6, 3, 1];
    const roundRank = cup.roster
      .map((p) => ({ player: p, score: roundScores.get(p.id) ?? 20 }))
      .sort((a, b) => b.score - a.score);

    roundRank.forEach((entry, rankIdx) => {
      const pts = cupBonuses[rankIdx] ?? 1;
      entry.bonus = pts;
      entry.player.cupPts += pts;
      entry.player.rawPts += entry.score;
      if (rankIdx === 0) entry.player.wins += 1;
    });

    const cupStandings = [...cup.roster].sort((a, b) => b.cupPts - a.cupPts || b.rawPts - a.rawPts);
    const medals = ['🥇', '🥈', '🥉', '4️⃣'];
    const winner = roundRank[0]?.player;
    uiCallbacks.setCutsceneMode(true, `🏆 ${winner?.name || 'CHAMPION'} WINS MATCH ${matchNum}!`, winner?.hex || '#ffe600');
    uiCallbacks.hostSpeak?.(
      `${winner?.name || 'Winner'} takes Match ${matchNum}! Overall leader: ${cupStandings[0]?.name} with ${cupStandings[0]?.cupPts} pts!`,
      'win',
      3600
    );
    const showCupResults = () => {
      if (activePartyCup !== cup) return;
      uiCallbacks.setCutsceneMode(false);
      minigameUI.showResults(roundRank);
      const listEl = $('mg-results-list');
      if (listEl) {
        listEl.innerHTML =
          `<div style="font-size:11px; font-weight:900; letter-spacing:1.2px; color:var(--gold); text-transform:uppercase; margin-bottom:6px;">${cup.themeLabel || '🏆 PARTY CUP'} — MATCH ${matchNum} / ${totalGames} STANDINGS</div>` +
          cupStandings
            .map((p, i) => {
              const rEntry = roundRank.find((r) => r.player.id === p.id);
              return `
                <div class="podium-row ${i === 0 ? 'first' : ''}">
                  <span>${medals[i]} <span style="color:${p.hex}">${p.name}</span></span>
                  <span><strong style="color:#ffe600">🏆 ${p.cupPts} pts</strong> <span style="color:#00ff9d; font-size:11px;">(+${rEntry?.bonus || 0} · ${rEntry?.score || 0})</span></span>
                </div>`;
            })
            .join('') +
          `<div style="margin-top:8px; font-size:11px; color:var(--cyan); font-weight:800;">${
            matchNum < totalGames ? `⏭️ Spinning Roulette for Match ${matchNum + 1} / ${totalGames}...` : `👑 Crowning the ${totalGames}-Game Party Cup Champion...`
          }</div>`;
      }
      cup.index += 1;
      cup.nextTimer = setTimeout(() => {
        if (activePartyCup !== cup) return;
        minigameUI.hide();
        runNextCupMatch();
      }, 3400);
    };
    if (winner && scene.playMinigameWinnerCutscene) {
      scene.playMinigameWinnerCutscene(winner.id, winner.hex || '#ffe600', 1.0).then(showCupResults);
    } else {
      showCupResults();
    }
  };

  cup.scoreCollector = (matchIdx, pid, score) => {
    if (matchIdx !== cup.index || roundDone) return;
    roundScores.set(pid, score);
    if (roundScores.size >= cup.roster.length) {
      finalizeCupRound();
    } else if (cup.online && !settleFallbackTimer) {
      settleFallbackTimer = setTimeout(finalizeCupRound, 6000);
    }
  };

  minigameUI.start(
    game.id,
    cup.roster,
    cup.humans,
    (pid, score) => {
      if (activePartyCup !== cup || roundDone) return;
      if (cup.online && socket) {
        const pilot = cup.roster[pid];
        const isMyPilot = pilot && !pilot.isBot && pilot.socketId === socket.id;
        const isHostBot = cup.isHost && pilot?.isBot;
        if (isMyPilot || isHostBot) {
          socket.emit('room:cup_score', { matchIndex: cup.index, playerId: pid, score });
        }
      } else {
        cup.scoreCollector?.(cup.index, pid, score);
      }
    },
    cup.biome,
    cup.theme === 'COOP'
  );

  // Stamp the live HUD badge with Cup progress!
  if ($('mg-badge')) $('mg-badge').textContent = `🏆 CUP ${matchNum}/${totalGames} · ${game.badge}`;
}

function finishPartyCup() {
  const cup = activePartyCup;
  if (!cup) return;
  activePartyCup = null;
  lastVictoryWasCup = true;
  minigameUI.hide();

  const finalStandings = [...cup.roster]
    .sort((a, b) => b.cupPts - a.cupPts || b.rawPts - a.rawPts)
    .map((p) => ({
      ...p,
      stars: p.wins,
      flux: p.cupPts,
      stats: { totalFluxEarned: p.rawPts }
    }));

  const champ = finalStandings[0];
  const humanWonCup = !champ.isBot;
  const cupWins = cup.humans.reduce((acc, h) => acc + (h.wins || 0), 0);
  const cupCareer = recordPartyCupResult({
    won: humanWonCup,
    cupTheme: cup.theme || 'ALL',
    wins: cupWins,
    cupCount: cup.games.length,
    winnerName: champ.name,
    winnerHex: champ.hex,
    cupPts: champ.cupPts,
    online: Boolean(cup.online)
  });
  renderCareerUI();

  sfx.victoryFanfare();
  vibrateTouch([50, 35, 85]);
  sfx.setMusicMode('victory');
  scene.enterVictoryPodium(finalStandings);

  $('victory-headline').textContent = `🏆 ${champ.name} WINS THE ${cup.themeLabel || '5-GAME CUP'}!`;
  $('victory-headline').style.color = champ.hex;
  const xpEl = $('victory-xp-banner');
  if (xpEl && cupCareer) {
    const auraTxt = cupCareer.newlyUnlocked?.length
      ? ` · ✨ NEW AURA: ${cupCareer.newlyUnlocked.map((a) => `${a.icon} ${a.name}`).join(', ')}`
      : '';
    const achTxt = cupCareer.newAchievements?.length
      ? ` · 🏆 TROPHY: ${cupCareer.newAchievements.map((a) => `${a.icon} ${a.title}`).join(', ')}`
      : '';
    if ((cupCareer.newAchievements?.length || 0) > 0 || (cupCareer.newlyUnlocked?.length || 0) > 0 || (cupCareer.newlyUnlockedHeroes?.length || 0) > 0) {
      queueAchievementToasts({
        achievements: cupCareer.newAchievements,
        auras: cupCareer.newlyUnlocked,
        heroes: cupCareer.newlyUnlockedHeroes
      });
    }
    xpEl.textContent = `+${cupCareer.xpGained} XP${cupCareer.coinsEarned ? ` · +${cupCareer.coinsEarned}🪙` : ''} · LVL ${cupCareer.profile.level} ${getRankTitle(cupCareer.profile.level).toUpperCase()}${auraTxt}${achTxt}`;
    xpEl.classList.remove('hidden');
  }
  $('victory-team-box')?.classList.add('hidden');
  $('victory-superlatives-box')?.classList.add('hidden');
  $('victory-chart-box')?.classList.add('hidden');

  const bonusBox = $('victory-bonus-box');
  if (bonusBox) {
    bonusBox.classList.remove('hidden');
    bonusBox.innerHTML =
      `<div style="font-size:10.5px; font-weight:900; letter-spacing:1.2px; color:var(--gold); text-transform:uppercase; margin-bottom:2px;">🎮 ${cup.games.length}-Game Party Cup Lineup</div>` +
      `<div style="font-size:12px; color:#e2e8f0; line-height:1.5;">${cup.games.map((g, i) => `${i + 1}. ${g.icon} ${g.shortName}`).join(' · ')}</div>`;
  }

  const medals = [cvIcon('crown', 17), '🥈', '🥉', '4️⃣'];
  $('victory-podium').innerHTML = finalStandings
    .map(
      (p, idx) => `
      <div class="podium-row ${idx === 0 ? 'first' : ''}">
        <span>${medals[idx]} <span style="color:${p.hex}">${p.name}</span></span>
        <span>
          <span style="color:#ffe600">${cvIcon('trophy', 14)} ${p.cupPts} Cup Pts</span> ·
          <span style="color:#00e5ff">${cvIcon('star', 14)} ${p.wins} Wins</span> ·
          <span style="color:var(--muted); font-size:11px;">(${p.rawPts} raw)</span>
        </span>
      </div>`
    )
    .join('');

  lastCupConfig = {
    online: Boolean(cup.online),
    isHost: Boolean(cup.isHost),
    count: cup.games.length,
    theme: cup.theme || 'ALL'
  };
  const playAgainBtn = $('btn-play-again');
  const nextWorldBtn = $('btn-play-random-world');
  const lobbyBtn = $('btn-victory-lobby');
  const waitPill = $('victory-online-wait');

  nextWorldBtn?.classList.add('hidden');
  if (cup.online && currentRoom) {
    const isCupHost = cup.isHost || (socket && currentRoom.hostId === socket.id);
    playAgainBtn.textContent = '🔄 Rematch Cup';
    playAgainBtn.classList.toggle('hidden', !isCupHost);
    if (lobbyBtn) lobbyBtn.textContent = isCupHost ? '🌐 Room Lobby' : 'Leave Room';
    waitPill?.classList.toggle('hidden', isCupHost);
  } else {
    playAgainBtn.textContent = '🔄 Play Cup Again';
    playAgainBtn.classList.remove('hidden');
    if (lobbyBtn) lobbyBtn.textContent = 'Lobby';
    waitPill?.classList.add('hidden');
  }
  lastVictoryScorecard = buildVictoryScorecardPayload({
    isCup: true,
    online: Boolean(cup.online),
    headline: $('victory-headline').textContent,
    headlineColor: champ.hex,
    cupThemeLabel: cup.themeLabel || `${cup.games.length}-Game Cup`,
    cupGames: cup.games,
    standings: finalStandings,
    xpSummary: xpEl && cupCareer ? xpEl.textContent : ''
  });
  const shareBtn = $('btn-share-scorecard');
  if (shareBtn) {
    shareBtn.textContent = '📸 Share PNG';
    shareBtn.disabled = false;
  }

  $('victory-modal').classList.remove('hidden');
  updateConsolePromptBar?.();
  broadcastTvStateToPhones(engine.getSnapshot());
}

$('btn-mg-replay').addEventListener('click', () => minigameUI.replayPractice());
$('btn-mg-next-random')?.addEventListener('click', () => minigameUI.nextRandomPractice());
$('btn-mg-exit').addEventListener('click', () => minigameUI.exitPractice());
$('btn-arcade-cup')?.addEventListener('click', () => {
  const count = Number($('cup-length-select')?.value || 5);
  const theme = $('cup-theme-select')?.value || 'ALL';
  startPartyCup(count, theme);
});
$('btn-arcade-roulette')?.addEventListener('click', async () => {
  sfx.click();
  const target = MINIGAME_ROSTER[Math.floor(Math.random() * MINIGAME_ROSTER.length)];
  $('lobby-screen').classList.add('hidden');
  await uiCallbacks.showMinigameRoulette(target, MINIGAME_ROSTER, false, false);
  launchPracticeMinigame(target.id);
});

$('btn-classic-preset').addEventListener('click', () => {
  sfx.bonus();
  selectedBoardId = 'CLASSIC_V1';
  localMaxRounds = 15;
  localShowdownEvery = 1;
  localAiDifficulty = 'chaos';
  const cubeMeta = CHASSIS_OPTIONS.find((c) => c.id === 'classic_cube');
  localConfig.forEach((p) => {
    p.shape = 'classic_cube';
    p.passiveName = cubeMeta.passiveName;
    p.passiveDesc = cubeMeta.passiveDesc;
    p.ultName = cubeMeta.ultName;
    p.ultIcon = cubeMeta.ultIcon;
    p.ultDesc = cubeMeta.ultDesc;
  });
  $('local-round-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.rounds === '15'));
  $('local-showdown-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.every === '1'));
  $('local-ai-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.ai === 'chaos'));
  renderBoardPickers();
  renderLocalSetup();
  refreshLobbyPreview('CLASSIC_V1');
  uiCallbacks.showBanner('💠 CLASSIC v1.0 MAYHEM PRESET LOADED!', '#ff2a54');
});

$('btn-random-world')?.addEventListener('click', () => {
  sfx.diceLand(6);
  const others = BOARD_LIST.filter((b) => b.id !== selectedBoardId);
  const pick = others[Math.floor(Math.random() * others.length)] || BOARD_LIST[0];
  selectedBoardId = pick.id;
  rerollPreviewSeed();
  renderBoardPickers();
  refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
  broadcastTvStateToPhones(engine.getSnapshot());
  uiCallbacks.showBanner(`🎲 ${pick.name} (#${previewBoardSeed})!`, pick.accent || '#ffe600');
});

$('btn-reroll-map')?.addEventListener('click', () => {
  sfx.diceLand(4);
  rerollPreviewSeed();
  renderBoardPickers();
  refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
  uiCallbacks.showBanner(`🎲 NEW RANDOM LAYOUT #${previewBoardSeed}!`, '#00e5ff');
});

const PARTY_PRESETS = {
  CLASSIC: { label: '🏆 CLASSIC PARTY', size: 'standard', rounds: 10, every: 2, team: false, muts: { highRoller: false, alwaysDual: false, cheapStars: false, chaosFrenzy: false, phantomFever: false, jackpotRush: false } },
  BLITZ: { label: '⚡ 5-MIN BLITZ', size: 'compact', rounds: 5, every: 1, team: false, muts: { highRoller: false, alwaysDual: true, cheapStars: true, chaosFrenzy: false, phantomFever: false, jackpotRush: false } },
  HIGH_ROLLER: { label: '💰 HIGH-ROLLER CHAOS', size: 'standard', rounds: 10, every: 2, team: false, muts: { highRoller: true, alwaysDual: false, cheapStars: false, chaosFrenzy: true, phantomFever: false, jackpotRush: true } },
  TEAM_PRO: { label: '🤝 2v2 PRO CLASH', size: 'standard', rounds: 10, every: 2, team: true, muts: { highRoller: false, alwaysDual: false, cheapStars: false, chaosFrenzy: false, phantomFever: false, jackpotRush: false } }
};

$('local-preset-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = PARTY_PRESETS[btn.dataset.preset];
    if (!p) return;
    sfx.bonus();
    selectedBoardSize = p.size;
    localMaxRounds = p.rounds;
    localShowdownEvery = p.every;
    localTeamMode = p.team;
    localMutators = { ...p.muts };
    $('local-preset-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b === btn));
    $('local-size-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.size === selectedBoardSize));
    $('local-round-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.rounds) === localMaxRounds));
    $('local-showdown-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.every) === localShowdownEvery));
    $('local-mode-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', (b.dataset.team === '1') === localTeamMode));
    renderMutatorPicker();
    renderLocalSetup();
    renderBoardPickers();
    refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
    broadcastTvStateToPhones(engine.getSnapshot());
    uiCallbacks.showBanner(`PRESET: ${p.label}!`, '#ffe600');
  });
});

$('local-round-picker').querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    localMaxRounds = Number(btn.dataset.rounds);
    $('local-round-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    updateLobbySummaries();
    broadcastTvStateToPhones(engine.getSnapshot());
  });
});

$('local-showdown-picker').querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    localShowdownEvery = Number(btn.dataset.every);
    $('local-showdown-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    updateLobbySummaries();
  });
});

$('local-ai-picker').querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    localAiDifficulty = btn.dataset.ai;
    $('local-ai-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    updateLobbySummaries();
  });
});

$('local-size-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    selectedBoardSize = btn.dataset.size || 'standard';
    $('local-size-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderBoardPickers();
    refreshLobbyPreview(selectedBoardId, selectedBoardSize);
    broadcastTvStateToPhones(engine.getSnapshot());
  });
});

$('local-mode-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    localTeamMode = btn.dataset.team === '1';
    $('local-mode-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderLocalSetup();
    broadcastTvStateToPhones(engine.getSnapshot());
  });
});

$('btn-resume-saved')?.addEventListener('click', () => {
  const saved = loadSavedMatch();
  if (!saved) return renderResumeBanner();
  sfx.bonus();
  enterGameUI(null);
  engine.resumeFromSave(saved);
});

$('btn-discard-saved')?.addEventListener('click', () => {
  sfx.click();
  clearSavedMatch();
  renderResumeBanner();
});

$('btn-start-local').addEventListener('click', () => {
  sfx.click();
  const players = localConfig.map((p, i) => ({
    ...p,
    auraId: !p.isBot && i === 0 ? profile.equippedAura : 'DEFAULT',
    name: (p.name || PLAYER_PRESETS[i].defaultName).trim().slice(0, 12) || PLAYER_PRESETS[i].defaultName
  }));
  lastLocalMatchConfig = {
    players,
    boardId: selectedBoardId,
    boardSize: selectedBoardSize,
    maxRounds: localMaxRounds,
    showdownInterval: localShowdownEvery,
    aiDifficulty: localAiDifficulty,
    teamMode: localTeamMode,
    mutators: { ...localMutators }
  };
  enterGameUI(null);
  const matchSeed = previewBoardSeed;
  rerollPreviewSeed();
  engine.startMatch({
    players,
    boardId: selectedBoardId,
    boardSize: selectedBoardSize,
    maxRounds: localMaxRounds,
    showdownInterval: localShowdownEvery,
    aiDifficulty: localAiDifficulty,
    teamMode: localTeamMode,
    mutators: { ...localMutators },
    mode: 'local',
    seed: matchSeed
  });
});

// ==================== ONLINE ROOM & LIVE CHAT ====================
function appendLobbyChat(sender, hex, text) {
  const box = $('lobby-chat-messages');
  const line = document.createElement('div');
  line.innerHTML = `<strong style="color:${hex}">${sender}:</strong> <span></span>`;
  line.querySelector('span').textContent = text;
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}

function sendRoomChat(inputEl) {
  if (!socket || !currentRoom) return;
  const text = inputEl.value.trim();
  if (!text) return;
  socket.emit('room:chat', { text });
  inputEl.value = '';
}

$('btn-lobby-chat-send').addEventListener('click', () => sendRoomChat($('lobby-chat-input')));
$('lobby-chat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendRoomChat($('lobby-chat-input'));
});
$('btn-ingame-chat-send').addEventListener('click', () => sendRoomChat($('ingame-chat-input')));
$('ingame-chat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendRoomChat($('ingame-chat-input'));
});

function renderOnlineRoom(room) {
  const boardChanged = !currentRoom || currentRoom.boardId !== room.boardId || currentRoom.boardSize !== room.boardSize;
  currentRoom = room;
  $('online-entry').classList.add('hidden');
  $('online-waiting').classList.remove('hidden');
  $('display-room-code').textContent = room.code;

  const isHost = socket && room.hostId === socket.id;
  const visBtn = $('btn-room-visibility');
  if (visBtn) {
    const pub = Boolean(room.isPublic);
    visBtn.textContent = pub ? '🌍 PUBLIC' : '🔒 PRIVATE';
    visBtn.classList.toggle('is-private', !pub);
    visBtn.disabled = !isHost;
    visBtn.title = isHost ? 'Click to toggle Public Room Browser visibility' : pub ? 'Listed in Public Room Browser' : 'Private invite-only room';
  }
  $('online-host-controls').classList.toggle('hidden', !isHost);
  $('online-guest-wait').classList.toggle('hidden', isHost);
  const bSize = room.boardSize || 'standard';
  const bInfo = getBoard(room.boardId, bSize);
  $('online-guest-board').textContent = `${bInfo.name} (${bInfo.tiles.length} tiles · ${BOARD_SIZES[bSize]?.label || 'Standard'})`;
  const guestRulesEl = $('online-guest-rules');
  const activeMuts = RULE_MUTATORS.filter((m) => room.mutators?.[m.id]).map((m) => `${m.icon} ${m.name}`);
  const fmt = room.teamMode ? '🤝 2v2 Teams' : '⚔️ Free-For-All';
  const timerTag = room.turnTimerSec > 0 ? ` · ⏱️ ${room.turnTimerSec}s` : '';
  if (guestRulesEl) {
    guestRulesEl.textContent = `${room.maxRounds || 10} Rounds · ${fmt}${timerTag}${activeMuts.length ? ` · ${activeMuts.join(' · ')}` : ''}`;
  }
  const onlineSummary = $('online-rules-summary');
  if (onlineSummary) {
    const sizeLbl = BOARD_SIZES[bSize]?.label || 'Standard';
    onlineSummary.textContent = `${sizeLbl} · ${room.maxRounds || 10}R · ${room.teamMode ? '2v2' : 'FFA'}${timerTag}${activeMuts.length ? ` · ${activeMuts.length} Mut` : ''}`;
  }

  $('online-size-picker')?.querySelectorAll('.round-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.size === bSize);
  });

  $('online-round-picker').querySelectorAll('.round-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.rounds) === room.maxRounds);
  });

  $('online-timer-picker')?.querySelectorAll('.round-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.timer) === (Number(room.turnTimerSec) || 0));
  });

  $('online-mode-picker')?.querySelectorAll('.round-btn').forEach((b) => {
    b.classList.toggle('active', (b.dataset.team === '1') === Boolean(room.teamMode));
  });

  const onlineMutGrid = $('online-mutator-picker');
  if (onlineMutGrid) {
    onlineMutGrid.innerHTML = RULE_MUTATORS.map((m) => {
      const active = Boolean(room.mutators?.[m.id]);
      return `
        <button class="mutator-chip ${active ? 'active' : ''}" data-mut-id="${m.id}">
          <div class="mutator-chip-title">${m.icon} ${m.name}</div>
          <div class="mutator-chip-desc">${m.desc}</div>
        </button>`;
    }).join('');
    onlineMutGrid.querySelectorAll('.mutator-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!socket || !currentRoom) return;
        sfx.click();
        const nextMuts = { ...(currentRoom.mutators || {}), [btn.dataset.mutId]: !currentRoom.mutators?.[btn.dataset.mutId] };
        socket.emit('room:set_rules', { mutators: nextMuts });
      });
    });
  }

  renderBoardPickers();
  if (boardChanged && engine.phase === 'IDLE') {
    refreshLobbyPreview(room.boardId, room.boardSize || 'standard');
  }

  $('online-members-list').innerHTML = PLAYER_PRESETS.map((preset, slot) => {
    const member = room.members.find((m) => m.slot === slot);
    const isMe = member && socket && member.socketId === socket.id;
    const hatId = member ? (member.hat || 'NONE') : (preset.hat || 'NONE');
    const shapeId = member ? (member.shape || preset.shape) : preset.shape;
    const shapeMeta = PLAYER_PRESETS.find((p) => p.shape === shapeId) || CHASSIS_OPTIONS.find((c) => c.id === shapeId) || preset;
    const hatLabel = HAT_OPTIONS.find((h) => h.id === hatId)?.label || '🎩 Hat';
    const shapeLabel = CHASSIS_OPTIONS.find((c) => c.id === shapeId)?.label || shapeId;
    const label = member
      ? `${member.name}${member.socketId === room.hostId ? ' (HOST)' : ''}`
      : `${preset.defaultName} (AI Bot)`;
    const tag = member ? 'PILOT' : 'AI FILL';
    const shapeHtml = isMe
      ? `<div class="console-stepper online-hero-stepper" data-cur="${shapeId}"><button type="button" class="stepper-arrow" data-step="-1">◀</button><span class="stepper-val">${shapeLabel}</span><button type="button" class="stepper-arrow" data-step="1">▶</button></div>`
      : `<span style="font-size:11px; color:var(--cyan); font-weight:800;">${shapeLabel}</span>`;
    const hatHtml = isMe
      ? `<div class="console-stepper online-hat-stepper hat-stepper" data-cur="${hatId}"><button type="button" class="stepper-arrow" data-step="-1">◀</button><span class="stepper-val">${hatLabel}</span><button type="button" class="stepper-arrow" data-step="1">▶</button></div>`
      : `<span style="font-size:11px; color:var(--gold); font-weight:800;">${hatLabel}</span>`;
    return `
      <div class="pilot-row" style="--pilot-accent:${preset.hex}">
        <div class="pilot-row-top">
          <span class="pilot-dot" style="background:${preset.hex}; color:${preset.hex}"></span>
          <div style="flex:1; font-weight:800; font-size:13px; color:${member ? '#fff' : 'var(--muted)'}">${label}</div>
          <span class="role-toggle ${member ? '' : 'bot'}" style="cursor:default; text-align:center;">${tag}</span>
        </div>
        <div class="pilot-steppers-row" style="margin-top:6px;">
          ${shapeHtml}
          ${hatHtml}
        </div>
        <div class="pilot-passive-line"><strong>${shapeMeta.passiveName || preset.passiveName}:</strong> ${shapeMeta.passiveDesc || preset.passiveDesc}</div>
      </div>`;
  }).join('');

  $('online-members-list').querySelectorAll('.online-hero-stepper .stepper-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.coin();
      const wrap = btn.closest('.online-hero-stepper');
      const pool = getUnlockedChassisOptions();
      const curIdx = Math.max(0, pool.findIndex((c) => c.id === wrap.dataset.cur));
      const dir = Number(btn.dataset.step) || 1;
      const next = pool[(curIdx + dir + pool.length) % pool.length];
      socket?.emit('room:set_shape', { shape: next.id });
    });
  });
  $('online-members-list').querySelectorAll('.online-hat-stepper .stepper-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.coin();
      const wrap = btn.closest('.online-hat-stepper');
      const curIdx = Math.max(0, HAT_OPTIONS.findIndex((h) => h.id === wrap.dataset.cur));
      const dir = Number(btn.dataset.step) || 1;
      const next = HAT_OPTIONS[(curIdx + dir + HAT_OPTIONS.length) % HAT_OPTIONS.length];
      socket?.emit('room:set_hat', { hat: next.id });
    });
  });
}

// Persistent Online Reconnect Token & Active Room Session (survives Android Wi-Fi drops & browser refreshes!)
const ONLINE_TOKEN_KEY = 'cv_online_token_v1';
const ONLINE_ROOM_KEY = 'cv_online_active_room_v1';
const onlineClientToken = (() => {
  try {
    let tok = localStorage.getItem(ONLINE_TOKEN_KEY);
    if (!tok) {
      tok = `cv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(ONLINE_TOKEN_KEY, tok);
    }
    return tok;
  } catch {
    return `cv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
})();
const saveActiveOnlineRoom = (code, name) => {
  try {
    if (!code) return;
    sessionStorage.setItem(ONLINE_ROOM_KEY, JSON.stringify({ code, name: name || 'PILOT', savedAt: Date.now() }));
  } catch { /* ignore */ }
};
const loadActiveOnlineRoom = () => {
  try {
    const raw = sessionStorage.getItem(ONLINE_ROOM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.code || Date.now() - (parsed.savedAt || 0) > 2 * 60 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
};
const clearActiveOnlineRoom = () => {
  try { sessionStorage.removeItem(ONLINE_ROOM_KEY); } catch { /* ignore */ }
};

let onlineCreateIsPublic = true;
$('online-visibility-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.click();
    onlineCreateIsPublic = btn.dataset.vis !== 'private';
    $('online-visibility-picker').querySelectorAll('.round-btn').forEach((b) => {
      b.classList.toggle('active', (b.dataset.vis !== 'private') === onlineCreateIsPublic);
    });
  });
});

$('btn-room-visibility')?.addEventListener('click', () => {
  if (!socket || !currentRoom || currentRoom.hostId !== socket.id) return;
  sfx.click();
  socket.emit('room:set_visibility', { isPublic: !currentRoom.isPublic });
});

function joinOnlineRoomByCode(rawCode) {
  if (!socket) return;
  sfx.click();
  $('online-error').textContent = '';
  $('lobby-chat-messages').innerHTML = '';
  const code = String(rawCode || '').trim().toUpperCase();
  const name = $('online-name').value.trim() || 'PILOT';
  if (code.length < 4) {
    $('online-error').textContent = 'Enter a 4-character room code.';
    return;
  }
  socket.emit('room:join', { code, name, auraId: profile.equippedAura, hat: localConfig[0]?.hat || 'CROWN', token: onlineClientToken }, (res) => {
    if (res?.ok) {
      saveActiveOnlineRoom(res.room.code, name);
      if (res.rejoined && res.started) {
        currentRoom = res.room;
        uiCallbacks.showBanner('🔄 REJOINED LIVE MATCH — SYNCING...', '#00ff9d');
      } else {
        renderOnlineRoom(res.room);
      }
    } else {
      $('online-error').textContent = res?.error || 'Unable to join room.';
    }
  });
}

function renderPublicRooms(list = []) {
  const box = $('public-rooms-list');
  const cnt = $('public-rooms-count');
  if (!box) return;
  const openRooms = Array.isArray(list) ? list : [];
  if (cnt) cnt.textContent = `${openRooms.length} Open`;
  if (openRooms.length === 0) {
    box.innerHTML = '<div class="public-rooms-empty">No open public rooms right now — create a 🌍 Public Room above!</div>';
    return;
  }
  box.innerHTML = openRooms
    .map((r) => {
      const b = getBoard(r.boardId, r.boardSize || 'standard');
      const modeLbl = r.teamMode ? '🤝 2v2' : '⚔️ FFA';
      const timerLbl = r.turnTimerSec > 0 ? ` · ⏱️${r.turnTimerSec}s` : '';
      return `
        <div class="public-room-card">
          <div class="public-room-meta">
            <div class="public-room-title">
              <span style="color:${r.hostHex || '#00e5ff'}">${r.hostName}</span>'s Room · <span style="color:var(--gold)">${r.memberCount}/${r.maxPlayers}</span>
            </div>
            <div class="public-room-sub">${b.name} · ${r.maxRounds}R · ${modeLbl}${timerLbl}</div>
          </div>
          <button class="btn-secondary public-join-btn" data-join-code="${r.code}" style="padding:6px 12px; font-size:11px; border-color:var(--emerald); color:var(--emerald);">⚡ Join</button>
        </div>`;
    })
    .join('');

  box.querySelectorAll('.public-join-btn').forEach((btn) => {
    btn.addEventListener('click', () => joinOnlineRoomByCode(btn.dataset.joinCode));
  });
}

function requestPublicRooms() {
  if (!socket) return;
  socket.emit('rooms:list_public', (res) => {
    if (res?.ok) renderPublicRooms(res.rooms);
  });
}

$('btn-refresh-public-rooms')?.addEventListener('click', () => {
  sfx.click();
  requestPublicRooms();
});

$('btn-create-room').addEventListener('click', () => {
  if (!socket) return;
  sfx.click();
  $('online-error').textContent = '';
  $('lobby-chat-messages').innerHTML = '';
  const name = $('online-name').value.trim() || 'NOVA';
  socket.emit(
    'room:create',
    {
      name,
      maxRounds: 10,
      boardId: selectedBoardId,
      auraId: profile.equippedAura,
      hat: localConfig[0]?.hat || 'CROWN',
      token: onlineClientToken,
      isPublic: onlineCreateIsPublic
    },
    (res) => {
      if (res?.ok) {
        saveActiveOnlineRoom(res.room.code, name);
        renderOnlineRoom(res.room);
      } else {
        $('online-error').textContent = res?.error || 'Could not create room.';
      }
    }
  );
});

$('btn-join-room').addEventListener('click', () => joinOnlineRoomByCode($('join-code-input').value));

$('btn-copy-code').addEventListener('click', () => {
  if (!currentRoom) return;
  sfx.click();
  navigator.clipboard?.writeText(currentRoom.code).catch(() => {});
  $('btn-copy-code').textContent = 'Copied!';
  setTimeout(() => ($('btn-copy-code').textContent = 'Copy Code'), 1300);
});

$('btn-copy-invite')?.addEventListener('click', async () => {
  if (!currentRoom) return;
  sfx.click();
  vibrateTouch(16);
  const base = (serverLanBaseUrl || window.location.origin).replace(/\/$/, '');
  const inviteUrl = `${base}/?join=${encodeURIComponent(currentRoom.code)}`;
  const btn = $('btn-copy-invite');
  if (navigator.share && isTouchDevice) {
    try {
      await navigator.share({
        title: 'Join my Chaos Verse Party Room!',
        text: `Jump into Chaos Verse Room ${currentRoom.code}!`,
        url: inviteUrl
      });
      if (btn) {
        btn.textContent = '✅ Shared!';
        setTimeout(() => (btn.textContent = '🔗 Invite Link'), 1600);
      }
      return;
    } catch { /* fall through to clipboard if cancelled */ }
  }
  navigator.clipboard?.writeText(inviteUrl).catch(() => {});
  if (btn) {
    btn.textContent = '✅ Link Copied!';
    setTimeout(() => (btn.textContent = '🔗 Invite Link'), 1600);
  }
  uiCallbacks.showBanner(`🔗 INVITE LINK COPIED FOR ROOM ${currentRoom.code}!`, '#00e5ff');
});

$('online-preset-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!socket || !currentRoom) return;
    const p = PARTY_PRESETS[btn.dataset.preset];
    if (!p) return;
    sfx.bonus();
    $('online-preset-picker').querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b === btn));
    socket.emit('room:set_rules', {
      boardSize: p.size,
      maxRounds: p.rounds,
      teamMode: p.team,
      mutators: { ...p.muts }
    });
    uiCallbacks.showBanner(`ONLINE PRESET: ${p.label}!`, '#ffe600');
  });
});

$('online-size-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!socket || !currentRoom) return;
    sfx.click();
    socket.emit('room:set_rules', { boardSize: btn.dataset.size });
  });
});

$('online-mode-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!socket || !currentRoom) return;
    sfx.click();
    socket.emit('room:set_rules', { teamMode: btn.dataset.team === '1' });
  });
});

$('online-round-picker').querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!socket || !currentRoom) return;
    sfx.click();
    socket.emit('room:set_rounds', { maxRounds: Number(btn.dataset.rounds) });
  });
});

$('online-timer-picker')?.querySelectorAll('.round-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!socket || !currentRoom) return;
    sfx.click();
    socket.emit('room:set_rules', { turnTimerSec: Number(btn.dataset.timer) });
  });
});

$('btn-start-online').addEventListener('click', () => {
  if (!socket || !currentRoom) return;
  sfx.click();
  socket.emit('room:start');
});

$('btn-start-online-cup')?.addEventListener('click', () => {
  if (!socket || !currentRoom) return;
  const count = Number($('online-cup-length')?.value || 5);
  const theme = $('online-cup-theme')?.value || 'ALL';
  const games = pickBalancedCupLineup(count, theme);
  sfx.bonus();
  socket.emit('room:start_cup', {
    count,
    theme,
    gameIds: games.map((g) => g.id)
  });
});

$('btn-leave-room').addEventListener('click', () => {
  sfx.click();
  if (socket) socket.emit('room:leave');
  clearActiveOnlineRoom();
  currentRoom = null;
  $('online-waiting').classList.add('hidden');
  $('online-entry').classList.remove('hidden');
  refreshLobbyPreview(selectedBoardId);
});

if (socket) {
  socket.on('room:update', (room) => renderOnlineRoom(room));

  socket.on('room:request_sync', ({ targetSocketId }) => {
    if (!currentRoom || engine.mode !== 'online' || engine.phase === 'IDLE') return;
    const snap = engine.exportSaveState(true);
    if (snap) {
      socket.emit('room:send_sync', { targetSocketId, snapshot: snap });
    }
  });

  socket.on('room:player_rejoined', ({ slot, name, socketId, hostId }) => {
    if (currentRoom && hostId) currentRoom.hostId = hostId;
    if (engine.mode === 'online' && engine.phase !== 'IDLE') {
      engine.reclaimHumanPlayer(slot, name, socketId);
      if (hostId) engine.isHost = socket.id === hostId;
    }
    if (activePartyCup?.online) {
      const p = activePartyCup.roster[slot];
      if (p) {
        p.isBot = false;
        p.socketId = socketId;
        if (name) p.name = name;
      }
      if (hostId) activePartyCup.isHost = socket.id === hostId;
    }
  });

  socket.on('room:sync_state', ({ code, hostId, turnTimerSec, room, snapshot }) => {
    if (!snapshot) return;
    currentRoom = room || currentRoom;
    enterGameUI(code);
    engine.syncOnlineState(snapshot, {
      isHost: hostId === socket.id,
      mySocketId: socket.id,
      turnTimerSec: Number(turnTimerSec) || 0,
      sendOnlineAction: (payload) => socket.emit('room:action', payload)
    });
  });

  socket.on('room:chat', ({ sender, hex, text }) => {
    appendLobbyChat(sender, hex, text);
    if (engine.phase !== 'IDLE') {
      uiCallbacks.log(`[CHAT] ${sender}: ${text}`, hex);
    }
  });

  socket.on('room:game_start', ({ code, hostId, seed, boardId, boardSize, maxRounds, teamMode, turnTimerSec, mutators, players }) => {
    const hydrated = players.map((p, idx) => {
      const base = PLAYER_PRESETS[idx];
      const tpl = PLAYER_PRESETS.find((pr) => pr.shape === p.shape) || CHASSIS_OPTIONS.find((c) => c.id === p.shape) || base;
      return {
        ...base,
        passiveName: tpl.passiveName || base.passiveName,
        passiveDesc: tpl.passiveDesc || base.passiveDesc,
        ultName: tpl.ultName || base.ultName,
        ultIcon: tpl.ultIcon || base.ultIcon,
        ultDesc: tpl.ultDesc || base.ultDesc,
        ...p
      };
    });
    enterGameUI(code);
    engine.startMatch({
      players: hydrated,
      boardId: boardId || 'TROPICAL_LAGOON',
      boardSize: boardSize || 'standard',
      maxRounds,
      teamMode: Boolean(teamMode),
      turnTimerSec: Number(turnTimerSec) || 0,
      mutators: mutators || {},
      mode: 'online',
      isHost: hostId === socket.id,
      seed,
      mySocketId: socket.id,
      sendOnlineAction: (payload) => socket.emit('room:action', payload)
    });
  });

  socket.on('room:cup_start', (payload) => {
    startOnlinePartyCup(payload);
  });

  socket.on('room:cup_score', ({ matchIndex, playerId, score }) => {
    if (activePartyCup?.online && activePartyCup.scoreCollector) {
      activePartyCup.scoreCollector(matchIndex, playerId, score);
    }
  });

  socket.on('room:action', (action) => engine.handleOnlineAction(action));

  socket.on('room:returned_lobby', (room) => {
    returnToLobby({ keepOnlineRoom: true, roomSnapshot: room });
    uiCallbacks.showBanner(`🌐 BACK IN ROOM ${room.code}!`, '#00ff9d');
  });

  socket.on('room:player_left', ({ slot, name, newHostId }) => {
    engine.convertPlayerToBot(slot, name);
    if (currentRoom && newHostId) {
      currentRoom.hostId = newHostId;
      if (engine.mode === 'online') engine.isHost = socket.id === newHostId;
    }
    if (activePartyCup?.online) {
      const p = activePartyCup.roster[slot];
      if (p) {
        p.isBot = true;
        p.socketId = null;
      }
      if (newHostId) activePartyCup.isHost = socket.id === newHostId;
    }
    // If host migrated while sitting on the Victory Modal, unlock Host Rematch & Room Lobby controls!
    if (newHostId && socket.id === newHostId && !$('victory-modal')?.classList.contains('hidden')) {
      const isOnlineCup = lastVictoryWasCup && lastCupConfig.online;
      if (isOnlineCup) lastCupConfig.isHost = true;
      $('btn-play-again').textContent = isOnlineCup ? '🔄 Rematch Cup' : '🔄 Online Rematch';
      $('btn-play-again').classList.remove('hidden');
      $('btn-play-random-world')?.classList.toggle('hidden', isOnlineCup);
      if ($('btn-victory-lobby')) $('btn-victory-lobby').textContent = '🌐 Room Lobby';
      $('victory-online-wait')?.classList.add('hidden');
    }
  });
}

// ==================== GAMEPLAY & HUD EVENTS ====================
$('btn-roll').addEventListener('click', () => {
  vibrateTouch([22, 28, 18]);
  engine.requestRoll();
});
$('btn-buy-star').addEventListener('click', () => {
  vibrateTouch([45, 35, 75]);
  engine.requestStarDecision(true);
});
$('btn-skip-star').addEventListener('click', () => engine.requestStarDecision(false));
$('btn-shop-skip').addEventListener('click', () => engine.requestShopDecision(null));

function openPrecisionPicker(itemIdx) {
  sfx.click();
  pendingPrecisionItemIdx = itemIdx;
  const active = engine.getActivePlayer();
  $('precision-grid').querySelectorAll('.precision-num-btn').forEach((btn) => {
    const val = Number(btn.dataset.val);
    const pv = active ? engine.previewLanding?.(active.tileId, val, null, active.id) : null;
    if (pv) {
      btn.dataset.previewTile = String(pv.tileId);
      btn.dataset.previewColor = pv.color;
      btn.style.borderColor = pv.color;
      btn.innerHTML = `<div style="font-size:20px; font-weight:900; line-height:1;">${val}</div><div style="font-size:9.5px; font-weight:800; color:${pv.color}; margin-top:3px; line-height:1.1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${pv.shortBadge}</div>`;
    } else {
      delete btn.dataset.previewTile;
      btn.textContent = String(val);
    }
  });
  $('precision-modal').classList.remove('hidden');
  if (gamepad.connected) {
    gpPrecIdx = gpHighlightList('#precision-grid .precision-num-btn', 4);
  }
}

$('precision-grid').querySelectorAll('.precision-num-btn').forEach((btn) => {
  const previewBtn = () => {
    const pt = Number(btn.dataset.previewTile);
    if (!Number.isNaN(pt)) {
      scene.clearPreviewLanding3D?.();
      scene.previewLandingTile3D?.(pt, btn.dataset.previewColor || '#ffe600');
    }
  };
  btn.addEventListener('mouseenter', previewBtn);
  btn.addEventListener('focus', previewBtn);
  btn.addEventListener('click', () => {
    const val = Number(btn.dataset.val);
    scene.clearPreviewLanding3D?.();
    $('precision-modal').classList.add('hidden');
    if (pendingPrecisionItemIdx != null) {
      const idx = pendingPrecisionItemIdx;
      pendingPrecisionItemIdx = null;
      engine.requestUseItem(idx, val);
    }
  });
});

$('btn-precision-cancel').addEventListener('click', () => {
  sfx.click();
  scene.clearPreviewLanding3D?.();
  pendingPrecisionItemIdx = null;
  $('precision-modal').classList.add('hidden');
});

let pendingTargetItemIdx = null;
function openTargetPicker(itemIdx, itemId) {
  const active = engine.getActivePlayer();
  const it = ITEMS[itemId];
  if (!active || !it) return;
  const snap = engine.getSnapshot();
  const requireStar = itemId === 'PHANTOM_CLAW';
  const rivals = snap.players.filter(
    (p) =>
      p.id !== active.id &&
      !(snap.teamMode && p.teamId === active.teamId) &&
      (!requireStar || p.stars > 0)
  );
  if (rivals.length <= 1) {
    engine.requestUseItem(itemIdx, null, rivals[0]?.id ?? null);
    return;
  }
  sfx.click();
  pendingTargetItemIdx = itemIdx;
  if ($('target-badge')) {
    $('target-badge').textContent = `${it.icon} ${it.name.toUpperCase()}`;
    $('target-badge').style.color = it.color;
    $('target-badge').style.borderColor = it.color;
  }
  if ($('target-title')) $('target-title').textContent = `PICK A TARGET FOR ${it.name.toUpperCase()}`;
  if ($('target-desc')) $('target-desc').textContent = it.desc;
  const grid = $('target-grid');
  if (grid) {
    grid.innerHTML = rivals
      .map((r) => {
        const dist = snap.starDistances?.[r.id];
        const shieldTag = r.hasShield ? ' · 🛡️ SHIELDED' : '';
        return `
          <button class="shop-card" style="--item-color:${r.hex}; border-color:${r.hex};" data-target-pid="${r.id}">
            <div class="shop-card-top">
              <span style="color:${r.hex};">🎯 ${r.name}</span>
              <span style="color:var(--gold);">★ ${r.stars} · ⚡ ${r.flux}</span>
            </div>
            <small>${typeof dist === 'number' && dist < 99 ? `★ ${dist} spaces from Star` : 'On Board'}${shieldTag}</small>
          </button>`;
      })
      .join('');
    grid.querySelectorAll('[data-target-pid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = Number(btn.dataset.targetPid);
        const idx = pendingTargetItemIdx;
        pendingTargetItemIdx = null;
        $('target-modal')?.classList.add('hidden');
        if (idx != null) engine.requestUseItem(idx, null, tid);
      });
    });
  }
  $('target-modal')?.classList.remove('hidden');
}

$('btn-target-cancel')?.addEventListener('click', () => {
  sfx.click();
  pendingTargetItemIdx = null;
  $('target-modal')?.classList.add('hidden');
});

const EMOTE_HOTKEYS = ['🔥', '😂', '😱', '👑', '💀', '👏', '😈', '🤝'];

function fireUiEmote(emoji) {
  if (!emoji) return;
  vibrateTouch(16);
  if (engine.phase !== 'IDLE') {
    engine.requestEmote(emoji);
  } else if (lastVictoryWasCup && !$('victory-modal')?.classList.contains('hidden')) {
    // Party Cup Victory Podium celebratory sticker!
    const podiumTarget = lastVictoryScorecard?.standings?.[0];
    const pid = podiumTarget?.id ?? 0;
    sfx.emote(emoji);
    scene.spawnHeroEmoteBubble?.(pid, emoji, podiumTarget?.hex || '#ffe600');
  }
  $('emote-popover')?.classList.add('hidden');
}

document.querySelectorAll('.emote-btn').forEach((btn) => {
  btn.addEventListener('click', () => fireUiEmote(btn.dataset.emote));
});

$('btn-emote-toggle')?.addEventListener('click', (e) => {
  e.stopPropagation();
  sfx.click();
  $('emote-popover')?.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  const pop = $('emote-popover');
  if (!pop || pop.classList.contains('hidden')) return;
  if (!pop.contains(e.target) && e.target !== $('btn-emote-toggle')) {
    pop.classList.add('hidden');
  }
});

$('btn-duel-strike').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  duelUI.strike();
});

$('btn-speed-toggle').addEventListener('click', () => {
  if (!engine.isHost) return;
  sfx.click();
  engine.requestHostFastForward(!engine.hostFastForward);
});

$('minimap-box').addEventListener('click', () => $('btn-cam-toggle').click());

$('btn-cam-toggle').addEventListener('click', () => {
  sfx.click();
  cameraOverview = !cameraOverview;
  scene.setCameraMode(cameraOverview ? 'overview' : 'follow');
  $('btn-cam-toggle').textContent = cameraOverview ? '🌐 Overview' : '🎥 Follow';
  broadcastTvStateToPhones(engine.getSnapshot());
});

// 🔭 1-Tap Tactical Board Scouting (Star, Vault Bank, Pilot Cards & Camera Reset)
let scoutSecondStarToggle = false;
$('hud-star-loc')?.addEventListener('click', () => {
  if (engine.phase === 'IDLE' || minigameUI.active) return;
  sfx.click();
  const hasSecond = engine.secondStarTileId != null;
  const targetId = hasSecond && scoutSecondStarToggle ? engine.secondStarTileId : engine.starTileId;
  if (hasSecond) scoutSecondStarToggle = !scoutSecondStarToggle;
  scene.scoutTile3D?.(targetId, '#ffe600', 2500);
  uiCallbacks.showBanner(
    hasSecond && targetId === engine.secondStarTileId
      ? `🔭 SCOUTING 2ND OVERDRIVE ★ STAR!`
      : `🔭 SCOUTING ★ CHAOS STAR (${engine._getBaseStarCost?.() || 20}⚡)!`,
    '#ffe600'
  );
});

$('hud-bank-pot')?.addEventListener('click', () => {
  if (engine.phase === 'IDLE' || minigameUI.active) return;
  const bankTile = engine.board?.tiles?.find((t) => t.type === 'BANK');
  if (!bankTile) return;
  sfx.click();
  scene.scoutTile3D?.(bankTile.id, '#facc15', 2500);
  uiCallbacks.showBanner(`🔭 SCOUTING 🏦 VAULT BANK (${engine.bankJackpot || 6}⚡ JACKPOT)!`, '#facc15');
});

$('scoreboard')?.addEventListener('click', (e) => {
  if (engine.phase === 'IDLE' || minigameUI.active) return;
  const card = e.target.closest?.('.pilot-card[data-scout-pid]');
  if (!card) return;
  const pid = Number(card.dataset.scoutPid);
  const pilot = engine.players?.[pid];
  if (!pilot) return;
  sfx.click();
  const snap = engine.getSnapshot();
  const dist = snap.starDistances?.[pid];
  scene.scoutTile3D?.(pilot.tileId, pilot.hex || '#00e5ff', 2400);
  const distTxt = typeof dist === 'number' && dist < 99 ? ` · ★ ${dist} step${dist === 1 ? '' : 's'} to Star` : '';
  uiCallbacks.showBanner(`🔭 ${pilot.name} (★${pilot.stars} · ⚡${pilot.flux}${distTxt})`, pilot.hex || '#00e5ff');
});

const resetCameraNow = () => {
  if (engine.phase === 'IDLE' || minigameUI.active) return;
  sfx.click();
  cameraOverview = false;
  scene.resetBoardCamera?.();
  $('btn-cam-toggle').textContent = '🎥 Follow';
  uiCallbacks.showBanner('🎥 CAMERA RESET', '#00e5ff');
  broadcastTvStateToPhones(engine.getSnapshot());
};
$('hud-board-title')?.addEventListener('click', resetCameraNow);

let activeTvPollOpts = [];

function renderTvPollBars(options, counts = {}) {
  const total = Math.max(1, Object.values(counts).reduce((a, b) => a + b, 0));
  $('tv-poll-bars').innerHTML = options
    .map((o) => {
      const c = counts[o.id] || 0;
      const pct = Math.round((c / total) * 100);
      return `
        <div>
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:800; margin-bottom:3px;">
            <span style="color:${o.color || '#fff'}">${o.icon} ${o.title}</span>
            <span style="color:var(--gold);">${c} vote${c === 1 ? '' : 's'}</span>
          </div>
          <div style="height:10px; border-radius:999px; background:rgba(255,255,255,0.1); overflow:hidden;">
            <div style="height:100%; width:${pct}%; background:${o.color || 'var(--gold)'}; transition:width 0.25s;"></div>
          </div>
        </div>`;
    })
    .join('');
}

$('btn-music-toggle').addEventListener('click', () => {
  const on = sfx.toggleMusic();
  $('btn-music-toggle').textContent = on ? '🎵' : '🎵✕';
});

$('btn-mute-toggle').addEventListener('click', () => {
  const muted = sfx.toggleMute();
  $('btn-mute-toggle').textContent = muted ? '🔇' : '🔊';
  if (engine.phase !== 'IDLE') broadcastTvStateToPhones(engine.getSnapshot());
});

$('btn-legend-toggle')?.addEventListener('click', () => {
  sfx.click();
  $('legend-panel').classList.toggle('hidden');
});

// ==================== XBOX CONSOLE PAUSE MENU & DYNAMIC PROMPT BAR ====================
let pauseMenuOpen = false;
let pauseExitConfirmArmed = false;
let reopenPauseAfterSubmodal = false;
let gpPauseIdx = 0;
let consoleInputMode = 'keyboard'; // 'xbox' | 'keyboard'

function _getVisiblePauseButtons() {
  return Array.from(document.querySelectorAll('#pause-action-list .pause-action-btn')).filter(
    (b) => !b.classList.contains('hidden')
  );
}

function _resetPauseExitConfirm() {
  pauseExitConfirmArmed = false;
  const exitBtn = $('btn-pause-exit');
  if (exitBtn) {
    exitBtn.classList.remove('confirm-armed');
    exitBtn.textContent = minigameUI.active && minigameUI.practiceMode ? '🚪 Exit Practice' : '🚪 Exit to Lobby';
  }
}

function openPauseMenu(silent = false) {
  const inMatch = engine.phase !== 'IDLE';
  const inPractice = Boolean(minigameUI.active && minigameUI.practiceMode);
  if (!inMatch && !inPractice) return;
  if (!$('victory-modal')?.classList.contains('hidden')) return;

  pauseMenuOpen = true;
  _resetPauseExitConfirm();
  if (!silent) sfx.click();

  const isOnline = engine.mode === 'online' || Boolean(activePartyCup?.online);
  if (!isOnline && minigameUI.active) {
    minigameUI.setPaused(true);
  }
  sfx.setDucking?.(true);

  const badge = $('pause-mode-badge');
  const sub = $('pause-context-sub');
  const onlineNote = $('pause-online-note');
  const restartBtn = $('btn-pause-restart');

  if (inPractice) {
    if (badge) badge.textContent = 'ARCADE PRACTICE';
    if (sub) sub.textContent = `${minigameUI.gameMeta?.icon || '🎮'} ${minigameUI.gameMeta?.name || 'Mini-Game'}`;
    if (onlineNote) onlineNote.classList.add('hidden');
    if (restartBtn) {
      restartBtn.classList.remove('hidden');
      restartBtn.textContent = '🔄 Replay Mini-Game';
    }
  } else {
    const bName = engine.board?.name || 'Chaos Verse';
    if (badge) badge.textContent = isOnline ? `ONLINE ROOM · ${currentRoom?.code || 'LIVE'}` : engine.teamMode ? '2v2 TEAM PARTY' : 'LOCAL PARTY MATCH';
    if (sub) sub.textContent = `Round ${engine.round || 1} / ${engine.maxRounds || 10} · ${bName}`;
    if (onlineNote) onlineNote.classList.toggle('hidden', !isOnline);
    if (restartBtn) {
      restartBtn.classList.toggle('hidden', isOnline || Boolean(activePartyCup));
      restartBtn.textContent = '🔄 Restart Match';
    }
  }

  $('pause-modal')?.classList.remove('hidden');
  gpPauseIdx = 0;
  const vis = _getVisiblePauseButtons();
  vis.forEach((b, i) => b.classList.toggle('gp-focus', consoleInputMode === 'xbox' && i === 0));
  updateConsolePromptBar();
}

function closePauseMenu(silent = false) {
  if (!pauseMenuOpen && $('pause-modal')?.classList.contains('hidden')) return;
  pauseMenuOpen = false;
  _resetPauseExitConfirm();
  $('pause-modal')?.classList.add('hidden');
  if (minigameUI.active) minigameUI.setPaused(false);
  sfx.setDucking?.(false);
  if (!silent) sfx.click();
  updateConsolePromptBar();
}

function togglePauseMenu() {
  if (pauseMenuOpen) closePauseMenu();
  else openPauseMenu();
}

$('btn-pause-menu')?.addEventListener('click', () => togglePauseMenu());
$('btn-mg-pause')?.addEventListener('click', () => togglePauseMenu());
$('btn-pause-resume')?.addEventListener('click', () => closePauseMenu());
$('pause-modal')?.addEventListener('click', (e) => {
  if (e.target === $('pause-modal')) closePauseMenu();
});
$('btn-pause-settings')?.addEventListener('click', () => {
  reopenPauseAfterSubmodal = true;
  $('pause-modal')?.classList.add('hidden');
  pauseMenuOpen = false;
  openSettingsModal();
});
$('btn-pause-guide')?.addEventListener('click', () => {
  sfx.click();
  closePauseMenu(true);
  $('legend-panel')?.classList.remove('hidden');
  switchGuideTab('controls');
});
$('btn-pause-restart')?.addEventListener('click', () => {
  const inPractice = Boolean(minigameUI.active && minigameUI.practiceMode);
  closePauseMenu(true);
  if (inPractice) {
    minigameUI.replayPractice();
    return;
  }
  if (!lastLocalMatchConfig) return returnToLobby();
  sfx.diceLand(6);
  enterGameUI(null);
  engine.startMatch({
    players: lastLocalMatchConfig.players,
    boardId: lastLocalMatchConfig.boardId,
    boardSize: lastLocalMatchConfig.boardSize || 'standard',
    maxRounds: lastLocalMatchConfig.maxRounds,
    showdownInterval: lastLocalMatchConfig.showdownInterval,
    aiDifficulty: lastLocalMatchConfig.aiDifficulty || 'pro',
    teamMode: Boolean(lastLocalMatchConfig.teamMode),
    mutators: lastLocalMatchConfig.mutators || {},
    mode: 'local',
    seed: Date.now()
  });
});
$('btn-pause-exit')?.addEventListener('click', () => {
  if (!pauseExitConfirmArmed) {
    pauseExitConfirmArmed = true;
    sfx.click();
    const exitBtn = $('btn-pause-exit');
    if (exitBtn) {
      exitBtn.classList.add('confirm-armed');
      exitBtn.textContent = '⚠️ Click Again to Confirm Exit';
    }
    return;
  }
  const inPractice = Boolean(minigameUI.active && minigameUI.practiceMode);
  closePauseMenu(true);
  if (inPractice) minigameUI.exitPractice();
  else returnToLobby();
});

function updateConsolePromptBar() {
  const bar = $('console-prompt-bar');
  if (!bar) return;
  const isXbox = consoleInputMode === 'xbox' || gamepad.connected;
  const g = (cls, txt) => `<span class="cp-glyph ${cls}">${txt}</span>`;
  const k = (txt) => `<span class="cp-glyph cp-key">${txt}</span>`;

  let items = [];
  if (pauseMenuOpen) {
    items = isXbox
      ? [[g('cp-a', 'A'), 'Select'], [g('cp-b', 'B'), 'Resume']]
      : [[k('ESC'), 'Resume']];
  } else if (!$('title-screen')?.classList.contains('hidden')) {
    items = isXbox
      ? [[g('cp-key', '◀/▶'), 'Choose'], [g('cp-a', 'A'), 'Select'], [g('cp-x', 'X'), 'Arcade'], [g('cp-y', 'Y'), 'Online']]
      : [[k('CLICK / ◀▶ + ENTER'), 'Select Mode'], [k('M'), 'Mute']];
  } else if (!$('world-stage-overlay')?.classList.contains('hidden')) {
    items = isXbox
      ? [[g('cp-key', 'LB/RB'), 'World'], [g('cp-x', 'X'), '2v2'], [g('cp-y', 'Y'), 'Rounds'], [g('cp-a', 'A'), 'Select Heroes'], [g('cp-b', 'B'), 'Title']]
      : [[k('◀/▶'), 'World'], [k('ENTER'), 'Select Heroes'], [k('ESC'), 'Title']];
  } else if (!$('hero-stage-overlay')?.classList.contains('hidden')) {
    items = isXbox
      ? [[g('cp-key', 'LB/RB'), 'Pilot'], [g('cp-key', '◀/▶'), 'Hero'], [g('cp-y', 'Y'), 'Hat'], [g('cp-x', 'X'), 'Paint'], [g('cp-a', 'A'), 'Launch!'], [g('cp-b', 'B'), 'Worlds']]
      : [[k('◀/▶'), 'Cycle Hero'], [k('ENTER'), 'Launch Match!'], [k('ESC'), 'Worlds']];
  } else if (!$('victory-modal')?.classList.contains('hidden')) {
    items = isXbox
      ? [[g('cp-a', 'A'), 'Play Again'], [g('cp-y', 'Y'), 'Next World'], [g('cp-x', 'X'), 'Share PNG'], [g('cp-b', 'B'), 'Lobby']]
      : [[k('CLICK'), 'Play Again / Share PNG']];
  } else if (minigameUI.active) {
    items = isXbox
      ? [[g('cp-a', 'A'), 'Action'], [g('cp-key', '≡'), 'Pause']]
      : [[k('WASD'), 'Move'], [k('SPACE'), 'Action'], [k('ESC'), 'Pause']];
  } else if (engine.phase === 'IDLE') {
    items = isXbox
      ? [[g('cp-key', '≡'), 'Launch'], [g('cp-key', 'LB/RB'), 'World'], [g('cp-x', 'X'), '2v2'], [g('cp-y', 'Y'), 'Rounds']]
      : [[k('CLICK'), 'Configure & Launch']];
  } else if (engine.phase === 'WAIT_BRANCH' && engine.canLocalControl()) {
    items = isXbox
      ? [[g('cp-key', 'D-PAD'), 'Choose Path'], [g('cp-key', '≡'), 'Pause']]
      : [[k('1–4'), 'Choose Path'], [k('ESC'), 'Pause']];
  } else if (engine.phase === 'WAIT_ROLL' && engine.canLocalControl()) {
    const active = engine.getActivePlayer();
    if (isXbox) {
      items = [
        [g('cp-a', 'A'), 'Roll Dice'],
        ...(active?.items?.length ? [[g('cp-x', 'X'), 'Use Item']] : []),
        ...(active?.ultCharge >= 100 ? [[g('cp-y', 'Y'), 'Ultimate!']] : [[g('cp-y', 'Y'), 'Camera']]),
        [g('cp-key', '≡'), 'Pause']
      ];
    } else {
      items = [
        [k('SPACE'), 'Roll'],
        ...(active?.ultCharge >= 100 ? [[k('U'), 'Ultimate!']] : []),
        [k('E'), 'Emote'],
        [k('C'), 'Cam'],
        [k('ESC'), 'Pause']
      ];
    }
  } else {
    items = isXbox
      ? [[g('cp-key', 'VIEW'), 'Camera'], [g('cp-key', '≡'), 'Pause']]
      : [[k('C'), 'Camera'], [k('E'), 'Emote'], [k('ESC'), 'Pause']];
  }

  bar.innerHTML = items.map(([glyph, label]) => `<span class="cp-item">${glyph}<span>${label}</span></span>`).join('');
  bar.classList.remove('hidden');
}
$('btn-share-scorecard')?.addEventListener('click', async () => {
  if (!lastVictoryScorecard) return;
  const btn = $('btn-share-scorecard');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = '⏳ Rendering...';
  sfx.click();
  vibrateTouch(18);
  try {
    const res = await shareOrDownloadScorecard(lastVictoryScorecard);
    if (res.method === 'share') {
      btn.textContent = '✅ Shared!';
      uiCallbacks.showBanner('📸 SCORECARD SHARED!', '#00e5ff');
    } else if (res.method === 'download') {
      btn.textContent = '✅ Saved PNG!';
      uiCallbacks.showBanner('📸 SCORECARD SAVED!', '#00ff9d');
    } else {
      btn.textContent = '📸 Share PNG';
    }
  } catch (err) {
    btn.textContent = '⚠️ Try Again';
    uiCallbacks.showBanner('⚠️ Could not export PNG', '#ff2a54');
  } finally {
    setTimeout(() => {
      if (btn) {
        btn.disabled = false;
        if (btn.textContent !== '📸 Share PNG') btn.textContent = '📸 Share PNG';
      }
    }, 2200);
  }
});
$('btn-victory-lobby').addEventListener('click', () => {
  const isOnlineVictory = Boolean(currentRoom && socket && (engine.mode === 'online' || (lastVictoryWasCup && lastCupConfig.online)));
  const isRoomHost = isOnlineVictory && (currentRoom.hostId === socket.id || engine.isHost || lastCupConfig.isHost);
  if (isRoomHost) {
    sfx.click();
    socket.emit('room:return_lobby');
    return;
  }
  returnToLobby();
});

$('btn-play-random-world')?.addEventListener('click', () => {
  if (engine.mode === 'online' && currentRoom && socket) {
    if (currentRoom.hostId !== socket.id && !engine.isHost) return;
    sfx.diceLand(6);
    socket.emit('room:rematch', { nextWorld: true });
    return;
  }
  if (!lastLocalMatchConfig) return returnToLobby();
  sfx.diceLand(6);
  const others = BOARD_LIST.filter((b) => b.id !== lastLocalMatchConfig.boardId);
  const nextBoard = others[Math.floor(Math.random() * others.length)] || BOARD_LIST[0];
  lastLocalMatchConfig = { ...lastLocalMatchConfig, boardId: nextBoard.id };
  selectedBoardId = nextBoard.id;
  rerollPreviewSeed();
  enterGameUI(null);
  engine.startMatch({
    players: lastLocalMatchConfig.players,
    boardId: nextBoard.id,
    boardSize: lastLocalMatchConfig.boardSize || 'standard',
    maxRounds: lastLocalMatchConfig.maxRounds,
    showdownInterval: lastLocalMatchConfig.showdownInterval || 2,
    aiDifficulty: lastLocalMatchConfig.aiDifficulty || 'pro',
    teamMode: Boolean(lastLocalMatchConfig.teamMode),
    mutators: { ...(lastLocalMatchConfig.mutators || {}) },
    mode: 'local',
    seed: previewBoardSeed
  });
});

$('btn-play-again').addEventListener('click', () => {
  if (lastVictoryWasCup) {
    if (lastCupConfig.online && currentRoom && socket) {
      if (currentRoom.hostId !== socket.id && !lastCupConfig.isHost) return;
      const games = pickBalancedCupLineup(lastCupConfig.count, lastCupConfig.theme);
      sfx.bonus();
      socket.emit('room:rematch_cup', {
        count: lastCupConfig.count,
        theme: lastCupConfig.theme,
        gameIds: games.map((g) => g.id)
      });
      return;
    }
    startPartyCup(lastCupConfig.count, lastCupConfig.theme);
    return;
  }
  if (engine.mode === 'online' && currentRoom && socket) {
    if (currentRoom.hostId !== socket.id && !engine.isHost) return;
    sfx.click();
    socket.emit('room:rematch', { nextWorld: false });
    return;
  }
  if (!lastLocalMatchConfig) return returnToLobby();
  sfx.click();
  enterGameUI(null);
  engine.startMatch({
    players: lastLocalMatchConfig.players,
    boardId: lastLocalMatchConfig.boardId,
    boardSize: lastLocalMatchConfig.boardSize || 'standard',
    maxRounds: lastLocalMatchConfig.maxRounds,
    showdownInterval: lastLocalMatchConfig.showdownInterval,
    aiDifficulty: lastLocalMatchConfig.aiDifficulty || 'pro',
    teamMode: Boolean(lastLocalMatchConfig.teamMode),
    mutators: lastLocalMatchConfig.mutators || {},
    mode: 'local',
    seed: Date.now()
  });
});

// ==================== KEYBOARD SHORTCUTS ====================
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (consoleInputMode !== 'keyboard' && !gamepad.connected) {
    consoleInputMode = 'keyboard';
    updateConsolePromptBar();
  }

  // ESC closes open overlays cleanly, or toggles the Xbox Pause Menu during gameplay / practice!
  if (e.key === 'Escape') {
    if (!$('emote-popover')?.classList.contains('hidden')) {
      $('emote-popover').classList.add('hidden');
      return;
    }
    if (!$('settings-modal')?.classList.contains('hidden')) {
      $('btn-close-settings')?.click();
      return;
    }
    if (!$('career-modal')?.classList.contains('hidden')) {
      $('btn-close-career')?.click();
      return;
    }
    if (!$('legend-panel')?.classList.contains('hidden')) {
      $('legend-panel').classList.add('hidden');
      return;
    }
    if (!$('qr-modal')?.classList.contains('hidden')) {
      $('qr-modal').classList.add('hidden');
      return;
    }
    if (!$('mutators-modal')?.classList.contains('hidden')) {
      $('mutators-modal').classList.add('hidden');
      return;
    }
    if (!$('hero-vault-modal')?.classList.contains('hidden')) {
      $('hero-vault-modal').classList.add('hidden');
      return;
    }
    if (!$('session-board-modal')?.classList.contains('hidden')) {
      $('session-board-modal').classList.add('hidden');
      return;
    }
    if (!$('hero-stage-overlay')?.classList.contains('hidden')) {
      $('btn-hs-back-worlds')?.click();
      return;
    }
    if (!$('world-stage-overlay')?.classList.contains('hidden')) {
      $('btn-ws-back-title')?.click();
      return;
    }
    if (pauseMenuOpen) {
      closePauseMenu();
      return;
    }
    if (engine.phase !== 'IDLE' || (minigameUI.active && minigameUI.practiceMode)) {
      openPauseMenu();
      return;
    }
  }

  if (pauseMenuOpen) return;

  const hasBlockingOverlayModal = () =>
    ['mutators-modal', 'hero-vault-modal', 'career-modal', 'settings-modal', 'session-board-modal', 'qr-modal', 'legend-panel'].some(
      (id) => $(id) && !$(id).classList.contains('hidden')
    );

  // Title Screen Keyboard Navigation (Arrow Left/Right + Enter/Space)
  if (!$('title-screen')?.classList.contains('hidden') && !hasBlockingOverlayModal()) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); focusTitleButton(gpTitleIdx - 1, true); return; }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); focusTitleButton(gpTitleIdx + 1, true); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      $(TITLE_MENU_IDS[gpTitleIdx])?.click();
      return;
    }
  }

  // Full-Screen World Carousel & 4-Pedestal Hero Select Keyboard Controls
  if (!$('world-stage-overlay')?.classList.contains('hidden') && !hasBlockingOverlayModal()) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepWorldCarousel(-1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepWorldCarousel(1); return; }
    if (e.key === 'Enter') { e.preventDefault(); enterHeroStage(); return; }
  }
  if (!$('hero-stage-overlay')?.classList.contains('hidden') && !hasBlockingOverlayModal()) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); cycleFighterHero(focusedHeroSlot, -1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); cycleFighterHero(focusedHeroSlot, 1); return; }
    if (e.key === 'Enter') { e.preventDefault(); $('btn-hs-launch')?.click(); return; }
  }

  const emotePop = $('emote-popover');
  const emotePopOpen = emotePop && !emotePop.classList.contains('hidden');
  if (emotePopOpen) {
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < EMOTE_HOTKEYS.length && e.key >= '1' && e.key <= '8') {
      e.preventDefault();
      fireUiEmote(EMOTE_HOTKEYS[idx]);
      return;
    }
  }

  if (e.code === 'Space') {
    if (duelUI.active) {
      e.preventDefault();
      duelUI.strike();
    } else if (!minigameUI.active && engine.phase === 'WAIT_ROLL' && engine.canLocalControl()) {
      e.preventDefault();
      engine.requestRoll();
    }
  } else if (['1', '2', '3', '4'].includes(e.key) && engine.phase === 'WAIT_BRANCH' && engine.canLocalControl()) {
    engine.requestBranchByKey(e.key);
  } else if ((e.key === 'e' || e.key === 'E') && engine.phase !== 'IDLE' && !minigameUI.active) {
    sfx.click();
    emotePop?.classList.toggle('hidden');
  } else if ((e.key === 'u' || e.key === 'U') && engine.phase === 'WAIT_ROLL' && engine.canLocalControl()) {
    engine.requestUseUltimate();
  } else if ((e.key === 'g' || e.key === 'G') && engine.phase === 'WAIT_ROLL' && engine.canLocalControl()) {
    engine.requestTeamAssist();
  } else if ((e.key === 'f' || e.key === 'F' || e.key === 't' || e.key === 'T') && engine.phase !== 'IDLE' && engine.isHost) {
    engine.requestHostFastForward(!engine.hostFastForward);
  } else if ((e.key === 'c' || e.key === 'C') && engine.phase !== 'IDLE') {
    $('btn-cam-toggle').click();
  } else if ((e.key === 'r' || e.key === 'R') && engine.phase !== 'IDLE' && !minigameUI.active) {
    resetCameraNow();
  } else if (e.key === 'm' || e.key === 'M') {
    $('btn-mute-toggle').click();
  }
});

// ==================== XBOX / STANDARD GAMEPAD CONTROLS ====================
let gpShopIdx = 0;
let gpTargetIdx = 0;
let gpPrecIdx = 4; // Default highlight on "5"
let gpItemIdx = 0;

function gpHighlightList(selector, idx) {
  const els = Array.from(document.querySelectorAll(selector));
  if (!els.length) return -1;
  const safeIdx = ((idx % els.length) + els.length) % els.length;
  els.forEach((el, i) => el.classList.toggle('gp-focus', i === safeIdx));
  return safeIdx;
}

function gpFocusReset(selector) {
  gpShopIdx = 0;
  gpTargetIdx = 0;
  gpHighlightList(selector, 0);
}

gamepad.onEvent((evt) => {
  if (evt.type === 'status') {
    const count = evt.count || (evt.connected ? 1 : 0);
    $('hud-gamepad-badge').classList.toggle('hidden', !evt.connected);
    $('hud-gamepad-badge').textContent = count > 1 ? `🎮 ${count} XBOX PADS` : '🎮 XBOX PAD';
    $('gamepad-lobby-pill').textContent = evt.connected
      ? count > 1
        ? `🎮 ${count} XBOX CONTROLLERS CONNECTED`
        : '🎮 XBOX CONTROLLER CONNECTED'
      : '8 Worlds · 80 3D Mini-Games · FFA, 2v2 & 1v3';
    if (evt.connected) {
      consoleInputMode = 'xbox';
      uiCallbacks.showBanner(count > 1 ? `🎮 ${count} CONTROLLERS CONNECTED!` : '🎮 CONTROLLER CONNECTED!', '#00ff9d');
    } else {
      consoleInputMode = 'keyboard';
    }
    updateConsolePromptBar();
    return;
  }

  if (evt.type !== 'press') return;
  if (consoleInputMode !== 'xbox') {
    consoleInputMode = 'xbox';
    updateConsolePromptBar();
  }
  sfx.unlock();

  // Xbox Console Pause Menu Navigation (D-Pad/Stick Up/Down, A Confirm, B/MENU Resume)
  if (pauseMenuOpen) {
    const btns = _getVisiblePauseButtons();
    if (evt.button === 'B' || evt.button === 'MENU') {
      closePauseMenu();
    } else if (['UP', 'LB'].includes(evt.button) && btns.length) {
      sfx.click();
      gpPauseIdx = (gpPauseIdx - 1 + btns.length) % btns.length;
      btns.forEach((b, i) => b.classList.toggle('gp-focus', i === gpPauseIdx));
    } else if (['DOWN', 'RB'].includes(evt.button) && btns.length) {
      sfx.click();
      gpPauseIdx = (gpPauseIdx + 1) % btns.length;
      btns.forEach((b, i) => b.classList.toggle('gp-focus', i === gpPauseIdx));
    } else if (evt.button === 'A' && btns.length) {
      btns[gpPauseIdx % btns.length]?.click();
    }
    return;
  }

  // Top-level overlay modals always intercept Xbox B (close) and prevent leaking into menus behind them!
  const overlayCloseMap = [
    ['mutators-modal', 'btn-close-mutators'],
    ['hero-vault-modal', 'btn-close-hero-vault'],
    ['session-board-modal', 'btn-close-session'],
    ['settings-modal', 'btn-close-settings'],
    ['career-modal', 'btn-close-career'],
    ['qr-modal', 'btn-close-qr'],
    ['legend-panel', 'btn-close-legend']
  ];
  for (const [modalId, closeBtnId] of overlayCloseMap) {
    const modalEl = $(modalId);
    if (modalEl && !modalEl.classList.contains('hidden')) {
      if (evt.button === 'B') {
        if ($(closeBtnId)) $(closeBtnId).click();
        else modalEl.classList.add('hidden');
      }
      return;
    }
  }

  // Cinematic Console Title Screen navigation & shortcuts on Xbox Gamepad!
  if (!$('title-screen')?.classList.contains('hidden')) {
    if (evt.button === 'LEFT' || evt.button === 'LB') focusTitleButton(gpTitleIdx - 1, true);
    else if (evt.button === 'RIGHT' || evt.button === 'RB') focusTitleButton(gpTitleIdx + 1, true);
    else if (evt.button === 'A') $(TITLE_MENU_IDS[gpTitleIdx])?.click();
    else if (evt.button === 'MENU') $('btn-title-local')?.click();
    else if (evt.button === 'X') $('btn-title-arcade')?.click();
    else if (evt.button === 'Y') $('btn-title-online')?.click();
    return;
  }

  // Stage 1: Full-Screen 3D World Carousel Gamepad Controls!
  if (!$('world-stage-overlay')?.classList.contains('hidden')) {
    if (evt.button === 'LEFT' || evt.button === 'LB') stepWorldCarousel(-1);
    else if (evt.button === 'RIGHT' || evt.button === 'RB') stepWorldCarousel(1);
    else if (evt.button === 'LT' || evt.button === 'RT') $('btn-ws-size')?.click();
    else if (evt.button === 'X') $('btn-ws-mode')?.click();
    else if (evt.button === 'Y') $('btn-ws-rounds')?.click();
    else if (evt.button === 'VIEW') $('btn-ws-reroll')?.click();
    else if (evt.button === 'A' || evt.button === 'MENU') enterHeroStage();
    else if (evt.button === 'B') $('btn-ws-back-title')?.click();
    return;
  }

  // Stage 2: Full-Screen 4-Pedestal Hero Select Stage Gamepad Controls!
  if (!$('hero-stage-overlay')?.classList.contains('hidden')) {
    if (evt.button === 'LB' || evt.button === 'RB') {
      sfx.click();
      focusedHeroSlot = (focusedHeroSlot + (evt.button === 'RB' ? 1 : 3)) % 4;
      renderFighterTray();
      scene.updateHeroSelectStage3D?.(null, -1, focusedHeroSlot);
    } else if (evt.button === 'LEFT' || evt.button === 'RIGHT') {
      cycleFighterHero(focusedHeroSlot, evt.button === 'RIGHT' ? 1 : -1);
    } else if (evt.button === 'Y') {
      cycleFighterHat(focusedHeroSlot, 1);
    } else if (evt.button === 'X') {
      const btn = document.querySelector(`[data-paint-idx="${focusedHeroSlot}"]`);
      btn?.click();
    } else if (evt.button === 'VIEW') {
      const btn = document.querySelector(`[data-role-idx="${focusedHeroSlot}"]`);
      btn?.click();
    } else if (evt.button === 'A' || evt.button === 'MENU') {
      $('btn-hs-launch')?.click();
    } else if (evt.button === 'B') {
      $('btn-hs-back-worlds')?.click();
    }
    return;
  }

  // Head-to-Head Cyber Duel Strike on Xbox A / RT!
  if (duelUI.active) {
    if (evt.button === 'A' || evt.button === 'RT') duelUI.strike();
    return;
  }

  // Practice Arcade Pause / Replay / Next Random / Back on Xbox
  if (minigameUI.active && minigameUI.practiceMode) {
    if (evt.button === 'MENU' && !minigameUI.practiceEnded) openPauseMenu();
    else if (evt.button === 'B' && minigameUI.practiceEnded) minigameUI.exitPractice();
    else if (evt.button === 'Y' && minigameUI.practiceEnded) minigameUI.nextRandomPractice();
    else if ((evt.button === 'A' || evt.button === 'MENU') && minigameUI.practiceEnded) minigameUI.replayPractice();
    return;
  }
  if (minigameUI.active) {
    if (evt.button === 'MENU') openPauseMenu();
    return;
  }

  // Interactive Rival Target Picker Modal (D-Pad/Stick browse, A confirm, B cancel)
  if (!$('target-modal')?.classList.contains('hidden')) {
    const cards = Array.from(document.querySelectorAll('#target-grid .shop-card'));
    if (evt.button === 'B') {
      $('btn-target-cancel')?.click();
    } else if (['LEFT', 'UP', 'LB'].includes(evt.button) && cards.length) {
      sfx.click();
      gpTargetIdx = gpHighlightList('#target-grid .shop-card', gpTargetIdx - 1);
    } else if (['RIGHT', 'DOWN', 'RB'].includes(evt.button) && cards.length) {
      sfx.click();
      gpTargetIdx = gpHighlightList('#target-grid .shop-card', gpTargetIdx + 1);
    } else if (evt.button === 'A' && cards.length) {
      const safe = ((gpTargetIdx % cards.length) + cards.length) % cards.length;
      cards[safe]?.click();
    }
    return;
  }

  // Interactive Precision Rig (1–6) Modal (D-Pad/Stick browse, A confirm, B cancel)
  if (!$('precision-modal')?.classList.contains('hidden')) {
    const nums = Array.from(document.querySelectorAll('#precision-grid .precision-num-btn'));
    if (evt.button === 'B') {
      $('btn-precision-cancel')?.click();
    } else if (['LEFT', 'UP', 'LB'].includes(evt.button) && nums.length) {
      sfx.click();
      gpPrecIdx = gpHighlightList('#precision-grid .precision-num-btn', gpPrecIdx - 1);
    } else if (['RIGHT', 'DOWN', 'RB'].includes(evt.button) && nums.length) {
      sfx.click();
      gpPrecIdx = gpHighlightList('#precision-grid .precision-num-btn', gpPrecIdx + 1);
    } else if (evt.button === 'A' && nums.length) {
      const safe = ((gpPrecIdx % nums.length) + nums.length) % nums.length;
      nums[safe]?.click();
    }
    return;
  }

  // Lobby quick controls: LB/RB cycle 8 Worlds, VIEW rerolls Map Layout, LT/RT cycle Map Size, X toggles 2v2, Y cycles Rounds, Menu launches!
  if (engine.phase === 'IDLE') {
    if (evt.button === 'MENU') {
      $('btn-start-local').click();
    } else if (evt.button === 'VIEW') {
      $('btn-reroll-map')?.click();
    } else if (evt.button === 'LB' || evt.button === 'RB') {
      const idx = BOARD_LIST.findIndex((b) => b.id === selectedBoardId);
      const step = evt.button === 'RB' ? 1 : -1;
      const next = BOARD_LIST[(idx + step + BOARD_LIST.length) % BOARD_LIST.length];
      selectedBoardId = next.id;
      rerollPreviewSeed();
      sfx.click();
      renderBoardPickers();
      refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
      broadcastTvStateToPhones(engine.getSnapshot());
      uiCallbacks.showBanner(next.name, next.accent);
    } else if (evt.button === 'LT' || evt.button === 'RT') {
      const sizes = ['compact', 'standard', 'grand'];
      const idx = sizes.indexOf(selectedBoardSize);
      selectedBoardSize = sizes[(idx + (evt.button === 'RT' ? 1 : -1) + sizes.length) % sizes.length];
      $('local-size-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.size === selectedBoardSize));
      sfx.click();
      renderBoardPickers();
      refreshLobbyPreview(selectedBoardId, selectedBoardSize);
      broadcastTvStateToPhones(engine.getSnapshot());
      uiCallbacks.showBanner(`🗺️ MAP SIZE: ${BOARD_SIZES[selectedBoardSize].label.toUpperCase()}`, '#00e5ff');
    } else if (evt.button === 'X') {
      localTeamMode = !localTeamMode;
      $('local-mode-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', (b.dataset.team === '1') === localTeamMode));
      sfx.click();
      renderLocalSetup();
      broadcastTvStateToPhones(engine.getSnapshot());
      uiCallbacks.showBanner(localTeamMode ? '🤝 2v2 TEAM BATTLE!' : '⚔️ FREE-FOR-ALL!', '#00ff9d');
    } else if (evt.button === 'Y') {
      const rList = [5, 10, 15];
      localMaxRounds = rList[(rList.indexOf(localMaxRounds) + 1) % rList.length];
      $('local-round-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.rounds) === localMaxRounds));
      sfx.click();
      broadcastTvStateToPhones(engine.getSnapshot());
      uiCallbacks.showBanner(`⏱️ ${localMaxRounds} ROUNDS`, '#ffe600');
    }
    return;
  }

  // Victory screen quick replay / Next World / Share PNG / lobby (Board Match or Party Cup, Local & Online!)
  if (engine.phase === 'GAME_OVER' || !$('victory-modal')?.classList.contains('hidden')) {
    if (evt.button === 'A' && !$('btn-play-again')?.classList.contains('hidden')) $('btn-play-again').click();
    else if (evt.button === 'Y' && !$('btn-play-random-world')?.classList.contains('hidden')) $('btn-play-random-world').click();
    else if (evt.button === 'X' && !$('btn-share-scorecard')?.classList.contains('hidden')) $('btn-share-scorecard').click();
    else if (evt.button === 'B') $('btn-victory-lobby')?.click();
    return;
  }

  // Global in-game controller shortcuts
  if (evt.button === 'VIEW') {
    $('btn-cam-toggle').click();
    return;
  }
  if (evt.button === 'MENU') {
    togglePauseMenu();
    return;
  }

  if (!engine.canLocalControl()) return;

  if (engine.phase === 'WAIT_ROLL') {
    if (evt.button === 'A' || evt.button === 'RT') {
      engine.requestRoll();
    } else if (evt.button === 'Y') {
      const active = engine.getActivePlayer();
      if (active?.ultCharge >= 100) engine.requestUseUltimate();
      else $('btn-cam-toggle').click();
    } else if (evt.button === 'LEFT' || evt.button === 'RIGHT') {
      const chips = Array.from(document.querySelectorAll('#item-bar .item-chip'));
      if (chips.length > 0) {
        sfx.click();
        gpItemIdx = gpHighlightList('#item-bar .item-chip', gpItemIdx + (evt.button === 'RIGHT' ? 1 : -1));
      }
    } else if (evt.button === 'X') {
      // Use currently focused held item (opens Precision Rig or Rival Target Picker when needed!)
      const active = engine.getActivePlayer();
      if (active?.items.length > 0 && !engine.usedItemThisTurn) {
        const idx = ((gpItemIdx % active.items.length) + active.items.length) % active.items.length;
        const id = active.items[idx];
        const TARGETED = new Set(['FLUX_SIPHON', 'PLUNDER_GLOVE', 'CRYO_SHACKLE', 'PLASMA_CANNON', 'WARP_SWAP', 'PHANTOM_CLAW']);
        if (id === 'PRECISION_DIE') {
          openPrecisionPicker(idx);
        } else if (TARGETED.has(id)) {
          openTargetPicker(idx, id);
          gpTargetIdx = gpHighlightList('#target-grid .shop-card', 0);
        } else {
          engine.requestUseItem(idx);
        }
      }
    } else if (evt.button === 'LB') {
      engine.requestEmote('🔥');
    } else if (evt.button === 'RB') {
      if (engine.teamMode && !engine.usedTeamAssistThisTurn && (engine.getActivePlayer()?.flux ?? 0) >= 5) {
        engine.requestTeamAssist();
      } else {
        engine.requestEmote('👑');
      }
    }
  } else if (engine.phase === 'WAIT_BRANCH') {
    const map = { LEFT: '1', X: '1', RIGHT: '2', B: '2', UP: '3', Y: '3', DOWN: '4', A: '4' };
    if (map[evt.button]) engine.requestBranchByKey(map[evt.button]);
  } else if (engine.phase === 'WAIT_STAR') {
    if (evt.button === 'A') engine.requestStarDecision(true);
    else if (evt.button === 'B') engine.requestStarDecision(false);
  } else if (engine.phase === 'WAIT_SHRINE') {
    const tBtns = Array.from(document.querySelectorAll('#shrine-target-grid .shrine-target-btn'));
    if (evt.button === 'B') {
      $('btn-shrine-skip')?.click();
    } else if (['LEFT', 'UP', 'LB'].includes(evt.button) && tBtns.length) {
      const cur = Math.max(0, tBtns.findIndex((b) => b.classList.contains('gp-focus')));
      tBtns[(cur - 1 + tBtns.length) % tBtns.length]?.click();
    } else if (['RIGHT', 'DOWN', 'RB'].includes(evt.button) && tBtns.length) {
      const cur = Math.max(0, tBtns.findIndex((b) => b.classList.contains('gp-focus')));
      tBtns[(cur + 1) % tBtns.length]?.click();
    } else if (evt.button === 'Y' && !$('btn-shrine-star')?.disabled) {
      $('btn-shrine-star')?.click();
    } else if (evt.button === 'A' && !$('btn-shrine-flux')?.disabled) {
      $('btn-shrine-flux')?.click();
    }
  } else if (engine.phase === 'WAIT_SHOP') {
    const buyBtns = Array.from(document.querySelectorAll('#shop-grid .shop-card:not(:disabled)'));
    if (evt.button === 'B') {
      engine.requestShopDecision(null);
    } else if (['LEFT', 'UP', 'LB'].includes(evt.button) && buyBtns.length) {
      sfx.click();
      gpShopIdx = gpHighlightList('#shop-grid .shop-card:not(:disabled)', gpShopIdx - 1);
    } else if (['RIGHT', 'DOWN', 'RB'].includes(evt.button) && buyBtns.length) {
      sfx.click();
      gpShopIdx = gpHighlightList('#shop-grid .shop-card:not(:disabled)', gpShopIdx + 1);
    } else if (evt.button === 'A') {
      if (buyBtns.length) {
        const safe = ((gpShopIdx % buyBtns.length) + buyBtns.length) % buyBtns.length;
        buyBtns[safe]?.click();
      } else {
        engine.requestShopDecision(null);
      }
    }
  }
});

// ==================== QR CODE PHONE CONTROLLER & CROWD SPECTATOR SYNC ====================
function getActiveJoinCode() {
  return currentRoom?.code || couchRoomCode || '';
}

function getMobileJoinUrl() {
  const code = getActiveJoinCode();
  return `${serverLanBaseUrl}/mobile.html?room=${code}`;
}

function broadcastTvStateToPhones(state) {
  if (!socket || !getActiveJoinCode() || !state) return;
  const shopDiscount = state.shopDiscount ?? engine._getShopDiscount?.() ?? engine.board?.shopDiscount ?? 0;
  const inMinigame = Boolean(minigameUI.active);
  const effectivePhase = inMinigame ? 'MINIGAME' : state.phase;
  const isLobby = effectivePhase === 'IDLE';
  socket.emit('couch:tv_state', {
    phase: effectivePhase,
    round: state.round,
    maxRounds: state.maxRounds,
    turnIndex: state.turnIndex,
    boardName: state.boardName,
    bankJackpot: state.bankJackpot ?? engine.bankJackpot ?? 6,
    audioMuted: Boolean(sfx.muted),
    worldEventBadge: state.worldEventBadge || '',
    worldEventColor: state.worldEventColor || '#00e5ff',
    afterDarkAlert: latestAfterDarkAlert,
    overdriveActive: Boolean(state.overdriveActive),
    homestretchTwist: state.homestretchTwist || null,
    starCost: state.starCostBase,
    usedItemThisTurn: state.usedItemThisTurn,
    cameraOverview,
    hostFastForward: Boolean(engine.hostFastForward),
    activePlayerName: state.activePlayer?.name || '',
    precisionPreviews:
      state.phase === 'WAIT_ROLL' && state.activePlayer?.items?.includes('PRECISION_DIE')
        ? [1, 2, 3, 4, 5, 6].map((n) => engine.previewLanding?.(state.activePlayer.tileId, n, null, state.activePlayer.id))
        : null,
    branchOptions: engine.currentBranchOptions || [],
    duel: duelUI.active ? { active: true, state: duelUI.state, matchup: duelUI.matchupText } : null,
    minigame: inMinigame ? minigameUI.phoneMeta : null,
    lobby: isLobby
      ? {
          boardId: selectedBoardId,
          boardSize: selectedBoardSize,
          boardSeed: previewBoardSeed,
          maxRounds: localMaxRounds,
          teamMode: localTeamMode,
          mutators: { ...localMutators },
          boards: BOARD_LIST.map((b) => ({ id: b.id, shortName: b.shortName || b.name, accent: b.accent })),
          mutatorMeta: RULE_MUTATORS.map((m) => ({ id: m.id, icon: m.icon, name: m.name })),
          chassisOptions: getUnlockedChassisOptions().map((c) => ({ id: c.id, label: c.label })),
          hatOptions: HAT_OPTIONS.map((h) => ({ id: h.id, label: h.label })),
          paints: NEON_PAINTS.map((p) => p.hex),
          minigames: MINIGAME_ROSTER.map((g) => ({ id: g.id, icon: g.icon, shortName: g.shortName, color: g.color })),
          pilots: localConfig.map((p, idx) => ({ id: idx, name: p.name, shape: p.shape, hat: p.hat || 'NONE', hex: p.hex, isBot: p.isBot }))
        }
      : null,
    shopEconomy: engine.getShopEconomy?.()?.label || 'Rotating Stock',
    teamAssist:
      state.teamMode && state.partnerInfo
        ? {
            partnerName: state.partnerInfo.name,
            partnerFlux: state.partnerInfo.flux,
            distToStar: state.partnerInfo.distToStar,
            starCost: state.partnerInfo.starCost,
            used: Boolean(state.usedTeamAssistThisTurn)
          }
        : null,
    shrineInfo:
      effectivePhase === 'WAIT_SHRINE'
        ? {
            starCost: engine.getShrineStarCost?.() || 35,
            starUnlocked: engine.round >= 3 || engine.maxRounds <= 5 || Boolean(engine.mutators?.phantomFever)
          }
        : null,
    shopItems: (engine.currentShopStock?.length ? engine.currentShopStock : []).map((it) => ({
      id: it.id,
      name: it.name,
      icon: it.icon,
      color: it.color,
      tierLabel: it.tierLabel || '',
      desc: it.desc,
      cost: it.price ?? Math.max(3, it.cost - shopDiscount)
    })),
    players: (state.players?.length ? state.players : localConfig).map((p, idx) => ({
      id: p.id ?? idx,
      name: p.name,
      hex: p.hex,
      shape: p.shape,
      stars: p.stars || 0,
      flux: p.flux ?? 12,
      hasShield: Boolean(p.hasShield),
      frozenTurns: p.frozenTurns || 0,
      distToStar: state.starDistances?.[idx] ?? null,
      ultCharge: p.ultCharge || 0,
      ultName: p.ultName || 'ULTIMATE',
      items: (p.items || []).map((id) => ({ id, icon: ITEMS[id]?.icon || '📦', name: ITEMS[id]?.name || id }))
    }))
  });
}

// ==================== BUILT-IN TOUCH GAMEPAD FOR ANDROID / IOS / TABLET PLAY ====================
let isTouchDevice =
  typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)')?.matches);

window.addEventListener(
  'touchstart',
  () => {
    if (!isTouchDevice) {
      isTouchDevice = true;
      syncOnScreenTouchPad(minigameUI.phoneMeta);
    }
  },
  { passive: true, once: true }
);

function syncOnScreenTouchPad(meta) {
  const pad = $('touch-mg-pad');
  const stickZone = $('touch-stick-zone');
  const actLbl = $('touch-action-lbl');
  if (!pad) return;
  const tpPref = appSettings?.touchPad || 'auto';
  const enabledByDevice = tpPref === 'on' ? true : tpPref === 'off' ? false : isTouchDevice;
  const shouldShow =
    enabledByDevice &&
    minigameUI.active &&
    meta &&
    !meta.briefing &&
    !meta.practiceEnded &&
    !meta.trivia;
  const touchSlot = () => minigameUI.localHumans?.[0]?.id ?? 0;
  pad.classList.toggle('hidden', !shouldShow);
  if (!shouldShow) {
    minigameUI.setRemoteInput({ slot: touchSlot(), dx: 0, dy: 0, actionHeld: false });
    return;
  }
  const singleBtnIds = new Set(['RED_LIGHT_DASH', 'LASER_ROPE', 'TUG_MASH', 'BALLOON_BURST', 'BRICK_TOWER', 'QUICK_DRAW']);
  const isSingleBtn = singleBtnIds.has(meta.id) || meta.controlMode === 'JUMP' || meta.controlMode === 'DRAW';
  pad.classList.toggle('single-btn', isSingleBtn);
  if (stickZone) stickZone.style.visibility = isSingleBtn ? 'hidden' : 'visible';
  if (actLbl) {
    const clean = (meta.actionLabel || 'ACTION').replace(/^[^\w]+/, '').trim() || 'ACTION';
    actLbl.textContent = meta.id === 'RED_LIGHT_DASH' ? 'HOLD SPRINT' : clean;
  }
}

(() => {
  const zone = $('touch-stick-zone');
  const base = $('touch-stick-base');
  const knob = $('touch-stick-knob');
  const actBtn = $('touch-action-btn');
  if (zone && base && knob) {
    let pid = null;
    let ox = 0;
    let oy = 0;
    const drive = (cx, cy) => {
      const maxR = Math.max(36, Math.round((base.offsetWidth || 128) * 0.36));
      let vx = cx - ox;
      let vy = cy - oy;
      const d = Math.hypot(vx, vy);
      if (d > maxR) {
        vx = (vx / d) * maxR;
        vy = (vy / d) * maxR;
      }
      knob.style.transform = `translate(${vx}px, ${vy}px)`;
      const slot = minigameUI.localHumans?.[0]?.id ?? 0;
      minigameUI.setRemoteInput({ slot, dx: Number((vx / maxR).toFixed(2)), dy: Number((vy / maxR).toFixed(2)) });
    };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (pid !== null) return;
      pid = e.pointerId;
      zone.setPointerCapture?.(e.pointerId);
      // Floating-Origin Thumbstick: softly re-center base onto thumb landing spot!
      const zr = zone.getBoundingClientRect();
      const padMargin = Math.max(38, (base.offsetWidth || 128) * 0.38);
      const localX = Math.max(padMargin, Math.min(zr.width - padMargin, e.clientX - zr.left));
      const localY = Math.max(padMargin, Math.min(zr.height - padMargin, e.clientY - zr.top));
      base.style.left = `${localX}px`;
      base.style.top = `${localY}px`;
      base.classList.add('active');
      ox = zr.left + localX;
      oy = zr.top + localY;
      drive(e.clientX, e.clientY);
    });
    zone.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId) return;
      e.preventDefault();
      drive(e.clientX, e.clientY);
    });
    const endStick = (e) => {
      if (pid !== e.pointerId) return;
      pid = null;
      base.classList.remove('active');
      base.style.left = '50%';
      base.style.top = '50%';
      knob.style.transform = 'translate(0px, 0px)';
      const slot = minigameUI.localHumans?.[0]?.id ?? 0;
      minigameUI.setRemoteInput({ slot, dx: 0, dy: 0 });
    };
    zone.addEventListener('pointerup', endStick);
    zone.addEventListener('pointercancel', endStick);
  }
  if (actBtn) {
    let actPid = null;
    actBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      actPid = e.pointerId;
      actBtn.setPointerCapture?.(e.pointerId);
      actBtn.classList.add('pressed');
      vibrateTouch(14);
      const slot = minigameUI.localHumans?.[0]?.id ?? 0;
      minigameUI.setRemoteInput({ slot, actionHeld: true });
      minigameUI.triggerRemoteAction(slot);
    });
    const endAct = (e) => {
      if (actPid !== null && e.pointerId !== actPid) return;
      actPid = null;
      actBtn.classList.remove('pressed');
      const slot = minigameUI.localHumans?.[0]?.id ?? 0;
      minigameUI.setRemoteInput({ slot, actionHeld: false });
    };
    actBtn.addEventListener('pointerup', endAct);
    actBtn.addEventListener('pointercancel', endAct);
  }
})();

minigameUI.onPhoneMetaChange = (meta) => {
  syncOnScreenTouchPad(meta);
  broadcastTvStateToPhones(engine.getSnapshot());
};

function renderQrModalContent() {
  const code = getActiveJoinCode();
  const url = getMobileJoinUrl();
  $('qr-room-code').textContent = code || '----';
  $('qr-url-label').textContent = url;
  if ($('lobby-qr-room-code')) $('lobby-qr-room-code').textContent = code || '----';
  if ($('lobby-qr-url')) $('lobby-qr-url').textContent = code ? url : 'Connecting to server...';
  if (code) {
    drawQRToCanvas($('qr-canvas'), url);
    if ($('lobby-qr-canvas')) drawQRToCanvas($('lobby-qr-canvas'), url);
  }
  const c = latestCrowdInfo;
  $('qr-crowd-summary').textContent = `${c.controllerCount || 0} Controller(s) · ${c.spectatorCount || 0} Spectator(s)`;
  $('btn-hud-qr').textContent = `📱 QR · 👁️${c.spectatorCount || 0}`;
  $('btn-open-qr').textContent =
    (c.controllerCount || 0) + (c.spectatorCount || 0) > 0
      ? `📱 ${c.controllerCount}🎮 👁️${c.spectatorCount}`
      : '📱 QR / Crowd';

  const lines = [];
  (c.controllers || []).forEach((ctrl) => lines.push(`📱 <strong>${ctrl.name}</strong> (Seat #${ctrl.slot + 1})`));
  (c.spectators || []).forEach((s) => lines.push(`👁️ <strong>${s.name}</strong> — <span style="color:var(--gold)">${s.credits} 🪙</span>`));
  const crowdHtml = lines.length ? lines.join('<br/>') : 'Scan with iPhone or Android to join as a Controller or Spectator!';
  $('qr-crowd-list').innerHTML = crowdHtml;
  if ($('lobby-qr-crowd-list')) $('lobby-qr-crowd-list').innerHTML = crowdHtml;
}

function openQrModal() {
  sfx.click();
  if (socket && !getActiveJoinCode()) {
    socket.emit('couch:ensure', { boardId: selectedBoardId }, (res) => {
      if (res?.ok) {
        couchRoomCode = res.room.code;
        latestCrowdInfo = res.room.crowd || latestCrowdInfo;
      }
      renderQrModalContent();
      $('qr-modal').classList.remove('hidden');
    });
  } else {
    renderQrModalContent();
    $('qr-modal').classList.remove('hidden');
  }
}

$('btn-open-qr').addEventListener('click', openQrModal);
$('btn-hud-qr').addEventListener('click', openQrModal);
$('btn-lobby-expand-qr')?.addEventListener('click', openQrModal);
$('btn-close-qr').addEventListener('click', () => {
  sfx.click();
  $('qr-modal').classList.add('hidden');
});
const copyMobileUrl = (btnEl, defaultLabel) => {
  sfx.click();
  navigator.clipboard?.writeText(getMobileJoinUrl()).catch(() => {});
  btnEl.textContent = 'Copied!';
  setTimeout(() => (btnEl.textContent = defaultLabel), 1300);
};
$('btn-copy-qr-url').addEventListener('click', () => copyMobileUrl($('btn-copy-qr-url'), 'Copy Phone Link'));
$('btn-lobby-copy-qr')?.addEventListener('click', () => copyMobileUrl($('btn-lobby-copy-qr'), 'Copy Link'));

// Fetch public/LAN base URL so the Main Menu QR code updates immediately!
fetch('/api/server-info')
  .then((r) => r.json())
  .then((info) => {
    if (info?.baseUrl) {
      serverLanBaseUrl = info.baseUrl;
      renderQrModalContent();
    }
  })
  .catch(() => {});

if (socket) {
  socket.on('rooms:public_list', (list) => {
    renderPublicRooms(list);
  });

  socket.on('connect', () => {
    requestPublicRooms();
    // Auto-rejoin an active Online Room after a mid-match Android Wi-Fi drop or page refresh!
    const savedOnline = loadActiveOnlineRoom();
    if (savedOnline && (!currentRoom || engine.phase === 'IDLE' || engine.mode === 'online')) {
      socket.emit('room:rejoin', { code: savedOnline.code, token: onlineClientToken, name: savedOnline.name }, (res) => {
        if (res?.ok) {
          currentRoom = res.room;
          if (!res.started) {
            switchLobbyTab('online');
            renderOnlineRoom(res.room);
            uiCallbacks.showBanner(`🔄 RECONNECTED TO ROOM ${res.room.code}!`, '#00ff9d');
          } else {
            uiCallbacks.showBanner(`🔄 SYNCING LIVE MATCH ${res.room.code}...`, '#00ff9d');
          }
          return;
        }
        clearActiveOnlineRoom();
        if (!currentRoom) {
          socket.emit('couch:ensure', { boardId: selectedBoardId }, (cRes) => {
            if (cRes?.ok) {
              couchRoomCode = cRes.room.code;
              latestCrowdInfo = cRes.room.crowd || latestCrowdInfo;
              renderQrModalContent();
              broadcastTvStateToPhones(engine.getSnapshot());
            }
          });
        }
      });
      return;
    }
    if (!currentRoom) {
      socket.emit('couch:ensure', { boardId: selectedBoardId }, (res) => {
        if (res?.ok) {
          couchRoomCode = res.room.code;
          latestCrowdInfo = res.room.crowd || latestCrowdInfo;
          renderQrModalContent();
          broadcastTvStateToPhones(engine.getSnapshot());
        }
      });
    }
  });

  socket.on('couch:controller_joined', ({ slot, name }) => {
    if (localConfig[slot]) {
      localConfig[slot].isBot = false;
      localConfig[slot].name = name;
      renderLocalSetup();
    }
    if (engine.players[slot]) {
      engine.players[slot].isBot = false;
      engine.players[slot].name = name;
      uiCallbacks.renderState(engine.getSnapshot());
    }
    sfx.coin();
    uiCallbacks.showBanner(`📱 ${name} JOINED AS PILOT #${slot + 1}!`, '#00e5ff');
    broadcastTvStateToPhones(engine.getSnapshot());
  });

  socket.on('couch:controller_left', ({ slot }) => {
    if (engine.phase !== 'IDLE' && engine.players[slot]) {
      engine.convertPlayerToBot(slot, engine.players[slot].name);
    }
  });

  socket.on('couch:control', (cmd) => {
    // 1. Live Phone Emote Comic Stickers (works anytime during Lobby or Match!)
    if (cmd.action === 'EMOTE' && typeof cmd.slot === 'number') {
      if (engine.phase !== 'IDLE' && engine.players[cmd.slot]) {
        engine._showEmote(cmd.slot, cmd.emoji);
      } else {
        const p = localConfig[cmd.slot];
        sfx.emote(cmd.emoji || '🔥');
        scene.spawnHeroEmoteBubble?.(cmd.slot, cmd.emoji || '🔥', p?.hex || '#00e5ff');
      }
      return;
    }
    if (cmd.action === 'DUEL_STRIKE' && duelUI.active) {
      duelUI.strike();
      return;
    }

    // 1b. Camera Toggle / Orbit (available to any couch player during match!)
    if (cmd.action === 'CAMERA_TOGGLE' && engine.phase !== 'IDLE') {
      $('btn-cam-toggle').click();
      broadcastTvStateToPhones(engine.getSnapshot());
      return;
    }
    if (cmd.action === 'CAMERA_ORBIT' && engine.phase !== 'IDLE') {
      if (typeof cmd.dx === 'number') scene.userYaw -= cmd.dx * 0.09;
      if (typeof cmd.dy === 'number') scene.userPitch = Math.max(0.22, Math.min(1.28, scene.userPitch + cmd.dy * 0.06));
      return;
    }

    // 2. Practice Mini-Game Replay / Next Random / Exit from Phone Controller!
    if (minigameUI.active && minigameUI.practiceMode) {
      if (cmd.action === 'MG_REPLAY') minigameUI.replayPractice();
      else if (cmd.action === 'MG_NEXT_RANDOM') minigameUI.nextRandomPractice();
      else if (cmd.action === 'MG_EXIT') minigameUI.exitPractice();
      return;
    }

    // 3. Host Phone (Seat #0) Fast-Forward, Audio Mute, Victory & Lobby Controls
    if (cmd.action === 'HOST_FF_TOGGLE' && cmd.slot === 0 && engine.phase !== 'IDLE') {
      $('btn-speed-toggle').click();
      return;
    }
    if (cmd.action === 'HOST_MUTE_TOGGLE' && cmd.slot === 0) {
      $('btn-mute-toggle')?.click();
      return;
    }
    if ((engine.phase === 'GAME_OVER' || !$('victory-modal')?.classList.contains('hidden')) && cmd.slot === 0) {
      if (cmd.action === 'PLAY_AGAIN') $('btn-play-again').click();
      else if (cmd.action === 'NEXT_WORLD') $('btn-play-random-world')?.click();
      else if (cmd.action === 'RETURN_LOBBY') returnToLobby();
      return;
    }
    if (engine.phase === 'IDLE') {
      // Any phone player can customize their own 3D Mech Chassis & Neon Paint in the Lobby!
      if (cmd.action === 'PILOT_SET_CHASSIS' && localConfig[cmd.slot]) {
        const chosenShape = cmd.shape;
        const presetMatch = PLAYER_PRESETS.find((p) => p.shape === chosenShape);
        const chassisMatch = CHASSIS_OPTIONS.find((c) => c.id === chosenShape);
        const template = presetMatch || chassisMatch;
        if (template) {
          localConfig[cmd.slot].shape = chosenShape;
          localConfig[cmd.slot].passiveName = template.passiveName || 'Retro Core';
          localConfig[cmd.slot].passiveDesc = template.passiveDesc || '';
          localConfig[cmd.slot].ultName = template.ultName || 'OVERCLOCK';
          localConfig[cmd.slot].ultIcon = template.ultIcon || '🧊';
          localConfig[cmd.slot].ultDesc = template.ultDesc || '';
          sfx.coin();
          renderLocalSetup();
          refreshLobbyHeroesOnly(cmd.slot);
          if (!$('hero-stage-overlay')?.classList.contains('hidden')) {
            renderFighterTray();
            scene.updateHeroSelectStage3D?.(localConfig, cmd.slot, focusedHeroSlot);
          }
          broadcastTvStateToPhones(engine.getSnapshot());
        }
        return;
      }
      if (cmd.action === 'PILOT_SET_COLOR' && localConfig[cmd.slot]) {
        const match = NEON_PAINTS.find((p) => p.hex.toLowerCase() === String(cmd.hex || '').toLowerCase());
        if (match) {
          localConfig[cmd.slot].color = match.color;
          localConfig[cmd.slot].hex = match.hex;
          sfx.coin();
          renderLocalSetup();
          refreshLobbyHeroesOnly(cmd.slot);
          if (!$('hero-stage-overlay')?.classList.contains('hidden')) {
            renderFighterTray();
            scene.updateHeroSelectStage3D?.(localConfig, cmd.slot, focusedHeroSlot);
          }
          broadcastTvStateToPhones(engine.getSnapshot());
        }
        return;
      }
      if (cmd.action === 'PILOT_SET_HAT' && localConfig[cmd.slot]) {
        const validHat = HAT_OPTIONS.some((h) => h.id === cmd.hat);
        if (validHat) {
          localConfig[cmd.slot].hat = cmd.hat;
          sfx.coin();
          renderLocalSetup();
          refreshLobbyHeroesOnly(cmd.slot);
          if (!$('hero-stage-overlay')?.classList.contains('hidden')) {
            renderFighterTray();
            scene.updateHeroSelectStage3D?.(localConfig, cmd.slot, focusedHeroSlot);
          }
          broadcastTvStateToPhones(engine.getSnapshot());
        }
        return;
      }

      // Seat #0 (Host Phone) can configure World, Map Size, Rounds, Teams, Mutators & Launch Match!
      if (cmd.slot === 0) {
        if (cmd.action === 'LOBBY_SET_BOARD' && BOARD_LIST.some((b) => b.id === cmd.boardId)) {
          selectedBoardId = cmd.boardId;
          rerollPreviewSeed();
          sfx.click();
          renderBoardPickers();
          refreshLobbyPreview(selectedBoardId, selectedBoardSize, previewBoardSeed);
          syncWorldStageUI();
          broadcastTvStateToPhones(engine.getSnapshot());
        } else if (cmd.action === 'LOBBY_RANDOM_WORLD') {
          $('btn-random-world')?.click();
          syncWorldStageUI();
        } else if (cmd.action === 'LOBBY_REROLL_MAP') {
          $('btn-reroll-map')?.click();
          syncWorldStageUI();
          broadcastTvStateToPhones(engine.getSnapshot());
        } else if (cmd.action === 'LOBBY_SET_SIZE' && BOARD_SIZES[cmd.boardSize]) {
          selectedBoardSize = cmd.boardSize;
          $('local-size-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', b.dataset.size === selectedBoardSize));
          sfx.click();
          renderBoardPickers();
          refreshLobbyPreview(selectedBoardId, selectedBoardSize);
          syncWorldStageUI();
          broadcastTvStateToPhones(engine.getSnapshot());
        } else if (cmd.action === 'LOBBY_SET_ROUNDS' && [5, 10, 15].includes(Number(cmd.maxRounds))) {
          localMaxRounds = Number(cmd.maxRounds);
          $('local-round-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.rounds) === localMaxRounds));
          sfx.click();
          syncWorldStageUI();
          broadcastTvStateToPhones(engine.getSnapshot());
        } else if (cmd.action === 'LOBBY_SET_TEAM') {
          localTeamMode = Boolean(cmd.teamMode);
          $('local-mode-picker')?.querySelectorAll('.round-btn').forEach((b) => b.classList.toggle('active', (b.dataset.team === '1') === localTeamMode));
          sfx.click();
          renderLocalSetup();
          syncWorldStageUI();
          broadcastTvStateToPhones(engine.getSnapshot());
        } else if (cmd.action === 'LOBBY_TOGGLE_MUTATOR' && cmd.mutatorId in localMutators) {
          localMutators[cmd.mutatorId] = !localMutators[cmd.mutatorId];
          sfx.click();
          renderMutatorPicker();
          syncWorldStageUI();
          broadcastTvStateToPhones(engine.getSnapshot());
        } else if (cmd.action === 'LOBBY_START') {
          $('qr-modal').classList.add('hidden');
          $('btn-start-local').click();
        } else if (cmd.action === 'LOBBY_START_CUP') {
          startPartyCup(cmd.count || 5, cmd.theme || 'ALL');
        } else if (cmd.action === 'LOBBY_PLAY_MINIGAME') {
          const pickedId =
            cmd.gameId === 'RANDOM'
              ? MINIGAME_ROSTER[Math.floor(Math.random() * MINIGAME_ROSTER.length)].id
              : cmd.gameId;
          if (MINIGAME_ROSTER.some((g) => g.id === pickedId)) {
            launchPracticeMinigame(pickedId);
          }
        }
      }
      return;
    }

    // 3. Active-Turn Board Actions
    if (engine.turnIndex !== cmd.slot) return;
    if (cmd.action === 'ROLL') engine.requestRoll();
    else if (cmd.action === 'ULTIMATE') engine.requestUseUltimate();
    else if (cmd.action === 'TEAM_ASSIST') engine.requestTeamAssist();
    else if (cmd.action === 'USE_ITEM') engine.requestUseItem(cmd.itemIndex, cmd.precisionValue || 5, cmd.targetPlayerId ?? null);
    else if (cmd.action === 'BRANCH') engine.requestBranchChoice(cmd.targetTileId);
    else if (cmd.action === 'STAR') engine.requestStarDecision(Boolean(cmd.buy));
    else if (cmd.action === 'SHOP') engine.requestShopDecision(cmd.itemId || null, cmd.replaceIdx ?? null);
    else if (cmd.action === 'SHRINE') engine.requestShrineDecision(cmd.mode || 'SKIP', cmd.targetPlayerId ?? null);
  });

  socket.on('couch:crowd_chaos', (payload) => {
    engine.applyCrowdChaos(payload);
  });

  socket.on('couch:mg_input', (inp) => {
    if (!minigameUI.active) return;
    if (typeof inp.dx === 'number' || typeof inp.dy === 'number' || typeof inp.actionHeld === 'boolean') {
      minigameUI.setRemoteInput(inp);
    }
    if (inp.fire) minigameUI.triggerRemoteAction(inp.slot);
    if (inp.padKey) minigameUI.triggerRemotePad(inp.padKey, inp.slot);
  });

  socket.on('couch:poll_update', ({ counts }) => {
    if (activeTvPollOpts.length) renderTvPollBars(activeTvPollOpts, counts);
  });

  socket.on('couch:crowd_update', ({ crowd, payouts }) => {
    if (crowd) {
      latestCrowdInfo = crowd;
      renderQrModalContent();
    }
    if (payouts && payouts.length > 0) {
      const top = payouts[0];
      uiCallbacks.log(`🎰 CROWD BET PAYOUT: ${top.name} won +${top.prize} 🪙!`, '#ffe600');
    }
  });
}

// ==================== PWA SERVICE WORKER, INSTALL BUTTON & ?join=XXXX INVITE LINK ====================
let deferredPwaPrompt = null;
if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPwaPrompt = e;
  $('btn-install-pwa')?.classList.remove('hidden');
});
window.addEventListener('appinstalled', () => {
  deferredPwaPrompt = null;
  $('btn-install-pwa')?.classList.add('hidden');
  sfx.bonus();
  uiCallbacks.showBanner('📲 CHAOS VERSE INSTALLED TO HOME SCREEN!', '#00ff9d');
});
$('btn-install-pwa')?.addEventListener('click', async () => {
  if (!deferredPwaPrompt) return;
  sfx.click();
  vibrateTouch(18);
  deferredPwaPrompt.prompt();
  try {
    const choice = await deferredPwaPrompt.userChoice;
    if (choice?.outcome === 'accepted') $('btn-install-pwa')?.classList.add('hidden');
  } catch { /* ignore */ }
  deferredPwaPrompt = null;
});

// ==================== INITIALIZE APP ====================
renderCareerUI();
// Hydrate all static glowing SVG vector HUD & Title Screen icons!
document.querySelectorAll('[data-cv-icon]').forEach((el) => {
  const name = el.dataset.cvIcon;
  const size = Number(el.dataset.cvSize || 16);
  if (name) el.innerHTML = cvIcon(name, size);
});

renderResumeBanner();
renderMutatorPicker();
renderBoardPickers();
renderArcadeRoster();
renderLocalSetup();
renderLegend();
scene.setDiceSkin?.(getDiceSkinMeta(profile.equippedDiceSkin || 'CLASSIC'));
refreshLobbyPreview(selectedBoardId);
syncAfterDarkUI();
updateConsolePromptBar();

// Backdrop click-to-close on all overlay modals so clicking outside any dialog closes it cleanly
[
  ['career-modal', 'btn-close-career'],
  ['settings-modal', 'btn-close-settings'],
  ['hero-vault-modal', 'btn-close-hero-vault'],
  ['session-board-modal', 'btn-close-session'],
  ['mutators-modal', 'btn-close-mutators'],
  ['qr-modal', 'btn-close-qr']
].forEach(([modalId, closeBtnId]) => {
  const modal = $(modalId);
  if (!modal) return;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      if ($(closeBtnId)) $(closeBtnId).click();
      else modal.classList.add('hidden');
    }
  });
});

// 🎬 Live Arcade Attract Mode on Title Screen: cycles scenic 3D worlds & celebrating heroes until player enters!
let _attractIdx = 0;
setInterval(() => {
  if (document.hidden || engine.phase !== 'IDLE') return;
  if ($('title-screen')?.classList.contains('hidden')) return;
  if (!$('career-modal')?.classList.contains('hidden')) return;
  if (minigameUI.active) return;
  _attractIdx = (_attractIdx + 1) % BOARD_LIST.length;
  const nextBoard = BOARD_LIST[_attractIdx];
  if (!nextBoard) return;
  selectedBoardId = nextBoard.id;
  refreshLobbyPreview(nextBoard.id, 'standard', previewBoardSeed);
  scene.playerVisuals?.forEach((pv, i) => {
    if (pv) pv.poseMode = i % 2 === 0 ? 'celebrate' : 'idle';
  });
  const starT = scene.board?.tiles?.[Math.min(scene.board.tiles.length - 1, 6)];
  if (starT) scene.spawnConfetti3D?.({ x: starT.x, y: starT.y + 3.2, z: starT.z }, 22);
}, 11000);

// Auto-open Online Room tab & pre-fill code when arriving via ?join=XXXX invite link!
(() => {
  const joinParam = new URLSearchParams(window.location.search).get('join');
  const cleanJoin = String(joinParam || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (cleanJoin.length === 4) {
    $('title-screen')?.classList.add('hidden');
    $('lobby-screen')?.classList.remove('hidden');
    switchLobbyTab('online');
    if ($('join-code-input')) $('join-code-input').value = cleanJoin;
    uiCallbacks.showBanner(`🌐 ROOM INVITE ${cleanJoin} READY — TAP JOIN!`, '#00e5ff');
    try {
      const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
      window.history.replaceState({}, '', cleanUrl);
    } catch { /* ignore */ }
  }
})();
