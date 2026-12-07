// Chaos Verse — Mobile Phone Controller & Crowd Chaos Spectator Client

const $ = (id) => document.getElementById(id);
const socket = window.io({
  transports: ['polling', 'websocket'],
  reconnectionAttempts: 10,
  timeout: 10000
});

socket.on('connect', () => {
  const code = $('input-room-code')?.value?.trim().toUpperCase();
  if (role === 'controller' && code) {
    $('top-status-pill').textContent = `🟢 Controller · Room ${code}`;
  } else if (role === 'spectator' && code) {
    $('top-status-pill').textContent = `🟢 Spectator · Room ${code}`;
  }
  if (!code || code.length !== 4) return;
  if (!role) {
    inspectRoom(code);
  } else if (role === 'controller') {
    // Auto-rejoin room & resync live TV/minigame state after Android sleep or Render WS reconnect!
    const name = $('input-player-name')?.value?.trim() || 'PLAYER';
    socket.emit('mobile:join_controller', { code, name, preferredSlot: mySlot }, (res) => {
      if (res?.ok) {
        mySlot = res.slot;
        renderedMgMode = null;
        $('top-status-pill').textContent = `🟢 Controller · Room ${code}`;
        if (res.tvState) updateFromTvState(res.tvState);
        showToast('🟢 Reconnected & synced with TV!');
      }
    });
  } else if (role === 'spectator') {
    const name = $('input-player-name')?.value?.trim() || 'VIP FAN';
    socket.emit('mobile:join_spectator', { code, name }, (res) => {
      if (res?.ok && res.tvState) {
        $('top-status-pill').textContent = `🟢 Spectator · Room ${code}`;
        updateFromTvState(res.tvState);
      }
    });
  }
});

socket.on('disconnect', () => {
  if (role) {
    $('top-status-pill').textContent = '🟡 Reconnecting...';
    showToast('🟡 Connection paused — auto-reconnecting...');
  }
});

socket.io?.on?.('reconnect_attempt', (n) => {
  if (role) $('top-status-pill').textContent = `🟡 Reconnecting (${n})...`;
});

socket.on('connect_error', (err) => {
  if (!role) {
    $('join-error').textContent = `Cannot reach game server (${err?.message || 'connection failed'}). Check Wi-Fi / VPN.`;
  } else {
    $('top-status-pill').textContent = '🔴 Offline — Retrying...';
  }
});

const DEFAULT_PILOTS = [
  { id: 0, name: 'NOVA', hex: '#ff2a54', stars: 0, flux: 12 },
  { id: 1, name: 'CYBER-X', hex: '#00e5ff', stars: 0, flux: 12 },
  { id: 2, name: 'VOLT', hex: '#ffe600', stars: 0, flux: 12 },
  { id: 3, name: 'VEX', hex: '#bd00ff', stars: 0, flux: 12 }
];

let role = null; // 'controller' | 'spectator'
let mySlot = 0;
let tvState = null;
let myCredits = 100;
let myShowdownBet = null;
let myStarBet = null;
let selectedBetPilot = 0;
let selectedChaosPilot = 0;
let selectedWager = 25;
let toastTimer = null;

// Haptic, wake-lock & persistent mini-game controller tracking
let lastTurnBuzzKey = '';
let lastDuelState = '';
let lastMgKey = '';
let lastVictoryBuzzed = false;
let renderedMgMode = null;
let mobileWakeLock = null;

async function requestMobileWakeLock() {
  try {
    if ('wakeLock' in navigator && !mobileWakeLock && document.visibilityState === 'visible') {
      mobileWakeLock = await navigator.wakeLock.request('screen');
      mobileWakeLock.addEventListener?.('release', () => {
        mobileWakeLock = null;
      });
    }
  } catch (_) {}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && role) requestMobileWakeLock();
});

const fsBtn = $('btn-mobile-fs');
if (fsBtn) {
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
    fsBtn.classList.add('hidden');
  } else {
    const syncFs = () => {
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      fsBtn.textContent = isFs ? '🗗' : '⛶';
    };
    fsBtn.addEventListener('click', () => {
      buzz(14);
      requestMobileWakeLock();
      const docEl = document.documentElement;
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      if (!isFs) {
        const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
        if (req) Promise.resolve(req.call(docEl)).catch(() => {});
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
      }
    });
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
  }
}

function buzz(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (_) {}
}

function showToast(msg) {
  const el = $('mobile-toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

// Auto-read ?room=XXXX from scanned QR URL
const params = new URLSearchParams(window.location.search);
const urlRoom = (params.get('room') || '').trim().toUpperCase();
if (urlRoom) {
  $('input-room-code').value = urlRoom;
  inspectRoom(urlRoom);
}

function inspectRoom(code) {
  if (!code || code.length < 4) return;
  socket.emit('mobile:inspect', { code }, (res) => {
    if (!res?.ok) {
      $('room-info-box').textContent = res?.error || 'Room not found.';
      return;
    }
    const seatsOpen = res.openSlots?.length || 0;
    $('btn-join-controller').disabled = !res.canPlayController;
    if (res.canPlayController) {
      $('room-info-box').innerHTML = `Room <strong style="color:var(--gold)">${res.code}</strong> live! ${seatsOpen} controller seat(s) open · ${res.spectatorCount} spectator(s).`;
    } else {
      $('room-info-box').innerHTML = `Room <strong style="color:var(--gold)">${res.code}</strong> is full or online-only — jump into <strong style="color:var(--gold)">Crowd Spectator Mode</strong> to bet &amp; sabotage!`;
    }
  });
}

$('input-room-code').addEventListener('input', (e) => {
  const code = e.target.value.trim().toUpperCase();
  if (code.length === 4) inspectRoom(code);
});

// ==================== JOIN HANDLERS ====================
$('btn-join-controller').addEventListener('click', () => {
  const code = $('input-room-code').value.trim().toUpperCase();
  const name = $('input-player-name').value.trim() || 'PILOT';
  $('join-error').textContent = '';
  if (code.length < 4) {
    $('join-error').textContent = 'Enter a 4-letter Room Code.';
    return;
  }
  socket.emit('mobile:join_controller', { code, name }, (res) => {
    if (!res?.ok) {
      $('join-error').textContent = res?.error || 'Could not join as controller.';
      return;
    }
    role = 'controller';
    mySlot = res.slot;
    requestMobileWakeLock();
    $('top-status-pill').textContent = `🟢 Controller · Room ${code}`;
    $('ctrl-pilot-name').textContent = res.name;
    $('ctrl-pilot-name').style.color = res.hex;
    $('ctrl-banner').style.setProperty('--pilot-hex', res.hex);
    $('screen-join').classList.add('hidden');
    $('screen-controller').classList.remove('hidden');
    if (res.tvState) updateFromTvState(res.tvState);
  });
});

$('btn-join-spectator').addEventListener('click', () => {
  const code = $('input-room-code').value.trim().toUpperCase();
  const name = $('input-player-name').value.trim() || 'VIP FAN';
  $('join-error').textContent = '';
  if (code.length < 4) {
    $('join-error').textContent = 'Enter a 4-letter Room Code.';
    return;
  }
  socket.emit('mobile:join_spectator', { code, name }, (res) => {
    if (!res?.ok) {
      $('join-error').textContent = res?.error || 'Could not join as spectator.';
      return;
    }
    role = 'spectator';
    myCredits = res.credits;
    requestMobileWakeLock();
    $('top-status-pill').textContent = `🟢 Spectator · Room ${code}`;
    $('spec-name-label').textContent = `👁️ ${res.name}`;
    $('screen-join').classList.add('hidden');
    $('screen-spectator').classList.remove('hidden');
    renderSpectatorWallet();
    renderCrowdLeaderboard(res.crowd);
    if (res.tvState) updateFromTvState(res.tvState);
    else renderSpectatorPilotGrids(DEFAULT_PILOTS);
  });
});

// ==================== FULL-PARITY PHONE CONTROLLER RENDERERS ====================
function renderLobbyRemote(state) {
  const box = $('ctrl-lobby-box');
  const lobby = state.lobby;
  if (!lobby) {
    box.innerHTML = `<div style="text-align:center; color:var(--muted); font-size:13px; padding:16px 0;">Connected to TV Lobby! Waiting for Host...</div>`;
    return;
  }

  const myPilot = lobby.pilots?.[mySlot] || { shape: 'valkyrie', hex: '#ff2a54' };
  const isHost = mySlot === 0;
  const activeBoard = lobby.boards?.find((b) => b.id === lobby.boardId);

  const garageHtml = `
    <div class="field-label" style="margin-top:0; color:var(--cyan);">🤖 YOUR 3D MECH CHASSIS</div>
    <div class="grid-2" style="margin-bottom:10px;">
      ${(lobby.chassisOptions || [])
        .map(
          (c) => `
          <button class="ctrl-chip ${myPilot.shape === c.id ? 'active' : ''}" style="--chip-col:${myPilot.hex}" data-set-chassis="${c.id}">
            ${c.label}
          </button>`
        )
        .join('')}
    </div>
    <div class="field-label" style="color:var(--cyan);">🎨 YOUR 3D NEON PAINT</div>
    <div class="paint-row">
      ${(lobby.paints || [])
        .map((hex) => {
          const isCur = hex.toLowerCase() === String(myPilot.hex || '').toLowerCase();
          return `<button class="paint-swatch ${isCur ? 'active' : ''}" style="background:${hex}; --sw-col:${hex}" data-set-paint="${hex}" aria-label="Paint ${hex}"></button>`;
        })
        .join('')}
    </div>
    ${
      lobby.hatOptions?.length
        ? `<div class="field-label" style="color:var(--gold); margin-top:8px;">🎩 YOUR 3D HERO HAT</div>
           <div class="grid-2" style="margin-bottom:8px;">
             ${lobby.hatOptions
               .map(
                 (h) => `
                 <button class="ctrl-chip ${(myPilot.hat || 'NONE') === h.id ? 'active' : ''}" style="--chip-col:#ffe600" data-set-hat="${h.id}">
                   ${h.label}
                 </button>`
               )
               .join('')}
           </div>`
        : ''
    }`;

  let hostHtml = '';
  if (isHost) {
    const sizes = [
      { id: 'compact', label: '⚡ Compact' },
      { id: 'standard', label: '🗺️ Standard' },
      { id: 'grand', label: '🌍 Grand' }
    ];
    hostHtml = `
      <hr class="host-divider" />
      <div class="field-label" style="color:var(--gold);">👑 HOST MATCH SETUP — WORLD</div>
      <div class="grid-2" style="margin-bottom:8px;">
        ${(lobby.boards || [])
          .map(
            (b) => `
            <button class="ctrl-chip ${lobby.boardId === b.id ? 'active' : ''}" style="--chip-col:${b.accent || '#00e5ff'}" data-set-board="${b.id}">
              ${b.shortName}
            </button>`
          )
          .join('')}
      </div>

      <div class="field-label" style="color:var(--gold);">🗺️ MAP SIZE &amp; RANDOMIZER ${lobby.boardSeed ? `<span style="color:var(--cyan); font-weight:800;">(#${lobby.boardSeed})</span>` : ''}</div>
      <div class="grid-3" style="margin-bottom:6px;">
        ${sizes
          .map(
            (s) => `
            <button class="ctrl-chip ${lobby.boardSize === s.id ? 'active' : ''}" style="--chip-col:#00e5ff" data-set-size="${s.id}">
              ${s.label}
            </button>`
          )
          .join('')}
      </div>
      <div class="grid-2" style="margin-bottom:8px;">
        <button class="ctrl-chip" id="btn-ctrl-rand-world" style="border-color:var(--gold); color:var(--gold);">🎲 Random World</button>
        <button class="ctrl-chip" id="btn-ctrl-reroll-map" style="border-color:var(--cyan); color:var(--cyan);">🎲 Reroll Map</button>
      </div>

      <div class="grid-2" style="margin-bottom:8px;">
        <div>
          <div class="field-label" style="margin-top:4px;">⏱️ ROUNDS</div>
          <div class="grid-3" style="gap:5px;">
            ${[5, 10, 15]
              .map(
                (r) => `
                <button class="ctrl-chip ${lobby.maxRounds === r ? 'active' : ''}" style="--chip-col:#ffe600" data-set-rounds="${r}">
                  ${r}
                </button>`
              )
              .join('')}
          </div>
        </div>
        <div>
          <div class="field-label" style="margin-top:4px;">⚔️ FORMAT</div>
          <div class="grid-2" style="gap:5px;">
            <button class="ctrl-chip ${!lobby.teamMode ? 'active' : ''}" style="--chip-col:#00e5ff" data-set-team="0">FFA</button>
            <button class="ctrl-chip ${lobby.teamMode ? 'active' : ''}" style="--chip-col:#00ff9d" data-set-team="1">2v2</button>
          </div>
        </div>
      </div>

      <div class="field-label" style="color:var(--gold);">⚡ RULE MUTATORS</div>
      <div class="grid-2" style="margin-bottom:12px;">
        ${(lobby.mutatorMeta || [])
          .map((m) => {
            const on = Boolean(lobby.mutators?.[m.id]);
            return `<button class="ctrl-chip ${on ? 'active' : ''}" style="--chip-col:#ffe600" data-toggle-mut="${m.id}">${m.icon} ${m.name}</button>`;
          })
          .join('')}
      </div>

      <button class="btn btn-gold" id="btn-ctrl-launch" style="padding:18px 14px; font-size:17px;">🚀 LAUNCH MATCH ON TV!</button>

      ${
        lobby.minigames?.length
          ? `<hr class="host-divider" />
             <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px; flex-wrap:wrap;">
               <div class="field-label" style="color:var(--cyan); margin:0;">🎮 QUICK-PLAY 3D MINI-GAMES (${lobby.minigames.length})</div>
               <div style="display:flex; gap:5px; flex-wrap:wrap;">
                 <button class="ctrl-chip" style="border-color:var(--pink); color:#fff; background:rgba(255,42,84,0.3); padding:4px 9px; font-size:11px;" data-start-cup="5" data-cup-theme="ALL">🏆 5-Game Cup</button>
                 <button class="ctrl-chip" style="border-color:#ff2a54; color:#fff; background:rgba(255,42,84,0.38); padding:4px 9px; font-size:11px;" data-start-cup="5" data-cup-theme="BOSS">👑 1v3 Boss Cup</button>
                 <button class="ctrl-chip" style="border-color:#00e5ff; color:#fff; background:rgba(0,229,255,0.28); padding:4px 9px; font-size:11px;" data-start-cup="5" data-cup-theme="COOP">🤝 2v2 Co-Op Cup</button>
                 <button class="ctrl-chip" style="border-color:#bd00ff; color:#fff; background:rgba(189,0,255,0.28); padding:4px 9px; font-size:11px;" data-start-cup="7" data-cup-theme="ALL">🏆 7-Game</button>
                 <button class="ctrl-chip" style="border-color:#f97316; color:#fff; background:rgba(249,115,22,0.25); padding:4px 9px; font-size:11px;" data-start-cup="5" data-cup-theme="BATTLE">⚔️ Battle</button>
                 <button class="ctrl-chip" style="border-color:#10b981; color:#fff; background:rgba(16,185,129,0.25); padding:4px 9px; font-size:11px;" data-start-cup="5" data-cup-theme="SPORTS">🎯 Sports</button>
                 <button class="ctrl-chip" style="border-color:var(--gold); color:var(--gold); padding:4px 9px; font-size:11px;" data-play-mg="RANDOM">🎲 Surprise Me</button>
               </div>
             </div>
             <div class="grid-2" style="max-height:210px; overflow-y:auto; padding-right:2px;">
               ${lobby.minigames
                 .map(
                   (g) => `
                   <button class="ctrl-chip" style="border-color:${g.color}88; color:#fff;" data-play-mg="${g.id}">
                     ${g.icon} ${g.shortName}
                   </button>`
                 )
                 .join('')}
             </div>`
          : ''
      }`;
  } else {
    hostHtml = `
      <hr class="host-divider" />
      <div style="text-align:center; font-size:12px; color:var(--muted); line-height:1.5; padding:4px 0;">
        <div>World: <strong style="color:${activeBoard?.accent || '#00e5ff'}">${activeBoard?.shortName || lobby.boardId}</strong> · Size: <strong style="color:#fff">${String(lobby.boardSize || 'standard').toUpperCase()}</strong></div>
        <div>${lobby.maxRounds} Rounds · ${lobby.teamMode ? '🤝 2v2 Team Battle' : '⚔️ Free-For-All'} · Waiting for Host to Launch!</div>
      </div>`;
  }

  box.innerHTML = garageHtml + hostHtml;

  box.querySelectorAll('[data-set-chassis]').forEach((b) => {
    b.addEventListener('click', () => {
      buzz(15);
      socket.emit('mobile:control', { action: 'PILOT_SET_CHASSIS', shape: b.dataset.setChassis });
    });
  });
  box.querySelectorAll('[data-set-paint]').forEach((b) => {
    b.addEventListener('click', () => {
      buzz(15);
      socket.emit('mobile:control', { action: 'PILOT_SET_COLOR', hex: b.dataset.setPaint });
    });
  });
  box.querySelectorAll('[data-set-hat]').forEach((b) => {
    b.addEventListener('click', () => {
      buzz(18);
      socket.emit('mobile:control', { action: 'PILOT_SET_HAT', hat: b.dataset.setHat });
    });
  });
  if (isHost) {
    box.querySelectorAll('[data-set-board]').forEach((b) => {
      b.addEventListener('click', () => {
        buzz(15);
        socket.emit('mobile:control', { action: 'LOBBY_SET_BOARD', boardId: b.dataset.setBoard });
      });
    });
    box.querySelectorAll('[data-set-size]').forEach((b) => {
      b.addEventListener('click', () => {
        buzz(15);
        socket.emit('mobile:control', { action: 'LOBBY_SET_SIZE', boardSize: b.dataset.setSize });
      });
    });
    $('btn-ctrl-rand-world')?.addEventListener('click', () => {
      buzz([18, 22, 18]);
      socket.emit('mobile:control', { action: 'LOBBY_RANDOM_WORLD' });
    });
    $('btn-ctrl-reroll-map')?.addEventListener('click', () => {
      buzz(22);
      socket.emit('mobile:control', { action: 'LOBBY_REROLL_MAP' });
    });
    box.querySelectorAll('[data-set-rounds]').forEach((b) => {
      b.addEventListener('click', () => {
        buzz(15);
        socket.emit('mobile:control', { action: 'LOBBY_SET_ROUNDS', maxRounds: Number(b.dataset.setRounds) });
      });
    });
    box.querySelectorAll('[data-set-team]').forEach((b) => {
      b.addEventListener('click', () => {
        buzz(15);
        socket.emit('mobile:control', { action: 'LOBBY_SET_TEAM', teamMode: b.dataset.setTeam === '1' });
      });
    });
    box.querySelectorAll('[data-toggle-mut]').forEach((b) => {
      b.addEventListener('click', () => {
        buzz(15);
        socket.emit('mobile:control', { action: 'LOBBY_TOGGLE_MUTATOR', mutatorId: b.dataset.toggleMut });
      });
    });
    $('btn-ctrl-launch')?.addEventListener('click', () => {
      buzz([30, 30, 60]);
      socket.emit('mobile:control', { action: 'LOBBY_START' });
    });
    box.querySelectorAll('[data-start-cup]').forEach((b) => {
      b.addEventListener('click', () => {
        buzz([28, 25, 40, 25, 60]);
        socket.emit('mobile:control', {
          action: 'LOBBY_START_CUP',
          count: Number(b.dataset.startCup) || 5,
          theme: b.dataset.cupTheme || 'ALL'
        });
      });
    });
    box.querySelectorAll('[data-play-mg]').forEach((b) => {
      b.addEventListener('click', () => {
        buzz([25, 25, 45]);
        socket.emit('mobile:control', { action: 'LOBBY_PLAY_MINIGAME', gameId: b.dataset.playMg });
      });
    });
  }
}

function renderMinigameController(mg, me = null) {
  const box = $('ctrl-mg-box');
  if (!box) return;
  // Never skip rendering if DOM box was cleared or failed to mount!
  if (box.children.length === 0) renderedMgMode = null;

  // Update sleek top Netflix bar
  if ($('nf-pilot-name') && me) {
    $('nf-pilot-name').textContent = me.name;
    $('nf-pilot-dot').style.background = me.hex;
    $('nf-pilot-dot').style.boxShadow = `0 0 10px ${me.hex}`;
  }

  // Waiting during Board -> Showdown Warp Cutscene / Roulette before minigame starts
  if (!mg) {
    if ($('nf-game-title')) $('nf-game-title').textContent = '🎰 SHOWDOWN LOADING...';
    if (renderedMgMode !== 'WAITING') {
      renderedMgMode = 'WAITING';
      box.innerHTML = `
        <div class="nf-single-wrap">
          <div style="text-align:center; padding:24px 20px; border-radius:20px; border:1.5px solid rgba(0,229,255,0.4); background:rgba(12,18,40,0.85); max-width:340px;">
            <div style="font-size:38px; margin-bottom:8px;">🎰</div>
            <div style="font-size:16px; font-weight:900; color:var(--gold); letter-spacing:1px;">SHOWDOWN STARTING!</div>
            <div style="font-size:12.5px; color:var(--muted); margin-top:6px;">Watch the TV — your controller will pop in automatically!</div>
          </div>
        </div>`;
    }
    return;
  }

  const gameId = mg.id || 'BUMPER_BRAWL';
  const accent = mg.color || '#00e5ff';
  if ($('nf-game-title')) {
    $('nf-game-title').textContent = `${mg.icon || '🎮'} ${mg.shortName || mg.title || '3D SHOWDOWN'}`;
  }

  // 0. PRACTICE MINI-GAME FINISHED -> CENTERED NETFLIX RESULT CARD
  if (mg?.practiceMode && mg?.practiceEnded) {
    renderedMgMode = 'PRACTICE_DONE';
    box.innerHTML = `
      <div class="nf-done-card">
        <div class="field-label" style="margin-top:0; color:var(--gold); text-align:center;">
          ${mg.icon || '🎮'} ${mg.shortName || 'MINI-GAME'} COMPLETE!
        </div>
        <div style="font-size:14px; font-weight:800; color:#fff; margin:10px 0 18px;">
          ${mg.practiceSummary || 'Great round!'}
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-gold" id="m-mg-replay" style="padding:14px 8px; font-size:13.5px;">🔄 PLAY AGAIN</button>
          <button class="btn btn-cyan" id="m-mg-next" style="padding:14px 8px; font-size:13.5px;">🎲 NEXT RANDOM</button>
        </div>
        <button class="btn btn-ghost" id="m-mg-exit" style="padding:12px 8px; font-size:13px;">🏠 BACK TO LOBBY</button>
      </div>`;
    $('m-mg-replay')?.addEventListener('click', () => {
      buzz(22);
      socket.emit('mobile:control', { action: 'MG_REPLAY' });
    });
    $('m-mg-next')?.addEventListener('click', () => {
      buzz([18, 20, 26]);
      socket.emit('mobile:control', { action: 'MG_NEXT_RANDOM' });
    });
    $('m-mg-exit')?.addEventListener('click', () => {
      buzz(18);
      socket.emit('mobile:control', { action: 'MG_EXIT' });
    });
    return;
  }

  // 0. PRE-MINIGAME BRIEFING READY-UP PAD (Nintendo-Style Sync Start!)
  if (mg?.briefing) {
    if (renderedMgMode !== 'BRIEFING') {
      renderedMgMode = 'BRIEFING';
      box.innerHTML = `
        <div class="nf-single-wrap">
          <button class="nf-mega-pad" id="m-ready-pad" style="background:linear-gradient(155deg,#10b981,#047857); border-color:#6ee7b7; box-shadow:0 12px 34px rgba(16,185,129,0.45);">
            <span id="m-ready-lbl">✅ TAP TO READY UP!</span>
            <small style="font-size:12.5px; opacity:0.9; letter-spacing:0.6px;">${mg.icon || '🎮'} ${mg.title || '3D SHOWDOWN'} · ${mg.actionLabel || 'ACTION'}</small>
          </button>
        </div>`;
      const btn = $('m-ready-pad');
      btn?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        buzz([20, 25, 35]);
        socket.emit('mobile:mg_input', { fire: true });
        const lbl = $('m-ready-lbl');
        if (lbl) lbl.textContent = '🎉 READY! STARTING...';
        btn.style.opacity = '0.78';
      });
    }
    return;
  }

  // 1. FULL-SCREEN 2×2 NETFLIX / JACKBOX TRIVIA, FLAG SIGNAL & BEAT-DROP DECK
  if ((gameId === 'TRIVIA_BLITZ' || gameId === 'SHY_FLAG_COPY' || gameId === 'RHYTHM_BEATS') && mg?.trivia) {
    if (gameId === 'RHYTHM_BEATS' && renderedMgMode === 'RHYTHM') return;
    renderedMgMode = gameId === 'RHYTHM_BEATS' ? 'RHYTHM' : 'TRIVIA';
    const tr = mg.trivia;
    const myPick = gameId === 'RHYTHM_BEATS' ? null : tr.pickedBySlot?.[mySlot];
    const optKeys = ['A', 'B', 'C', 'D'];
    const optColors = ['#00e5ff', '#ffe600', '#00ff9d', '#ff2a54'];
    const headerLbl =
      gameId === 'RHYTHM_BEATS'
        ? '🎵 BEAT DROP · TAP COLOR ON RING!'
        : gameId === 'SHY_FLAG_COPY'
        ? `🚩 SIGNAL ${tr.qNum} / ${tr.total}`
        : `QUESTION ${tr.qNum} / ${tr.total}`;

    box.innerHTML = `
      <div class="nf-trivia-wrap">
        <div class="nf-trivia-q">
          <span style="color:#e0aaff; font-size:11px; letter-spacing:1.2px; display:block; margin-bottom:3px;">${headerLbl}</span>
          ${tr.q}
        </div>
        <div class="nf-trivia-grid">
          ${(tr.opts || [])
            .map((opt, idx) => {
              let cls = '';
              if (tr.revealing) cls = idx === tr.ans ? 'correct' : 'wrong';
              else if (myPick === idx) cls = 'picked';
              const locked = gameId !== 'RHYTHM_BEATS' && (tr.revealing || myPick != null);
              return `
                <button class="nf-trivia-pad ${cls}" style="--opt-col:${optColors[idx]}" data-triv-opt="${idx}" ${locked ? 'disabled' : ''}>
                  <span style="color:${optColors[idx]}; font-size:20px; font-weight:900; min-width:24px;">${optKeys[idx]}</span>
                  <span>${opt}</span>
                </button>`;
            })
            .join('')}
        </div>
      </div>`;

    box.querySelectorAll('[data-triv-opt]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (btn.disabled) return;
        buzz(22);
        socket.emit('mobile:mg_input', { padKey: String(Number(btn.dataset.trivOpt) + 1) });
      });
    });
    return;
  }

  // 2. RED LIGHT, CHAOS LIGHT — FULL-BLEED NETFLIX HOLD-TO-SPRINT PAD
  if (gameId === 'RED_LIGHT_DASH') {
    if (renderedMgMode !== 'RED_LIGHT') {
      renderedMgMode = 'RED_LIGHT';
      box.innerHTML = `
        <div class="nf-single-wrap">
          <button class="nf-mega-pad" id="m-sprint-pedal">
            <span id="m-sprint-main">🟢 HOLD TO SPRINT</span>
            <small style="font-size:12px; opacity:0.75; letter-spacing:1px;">HOLD ON GREEN · RELEASE ON RED</small>
          </button>
        </div>`;

      const pedal = $('m-sprint-pedal');
      let holding = false;
      const startHold = (e) => {
        e.preventDefault();
        if (holding) return;
        holding = true;
        pedal.setPointerCapture?.(e.pointerId);
        pedal.classList.add('held');
        buzz(18);
        socket.emit('mobile:mg_input', { actionHeld: true });
      };
      const endHold = () => {
        if (!holding) return;
        holding = false;
        pedal.classList.remove('held');
        socket.emit('mobile:mg_input', { actionHeld: false });
      };
      pedal.addEventListener('pointerdown', startHold);
      pedal.addEventListener('pointerup', endHold);
      pedal.addEventListener('pointercancel', endHold);
    }

    const pedal = $('m-sprint-pedal');
    const lbl = $('m-sprint-main');
    if (pedal && lbl) {
      const sig = mg?.signal || 'GREEN';
      pedal.classList.toggle('signal-yellow', sig === 'YELLOW');
      pedal.classList.toggle('signal-red', sig === 'RED');
      lbl.textContent =
        sig === 'RED'
          ? '🔴 FREEZE! LIFT FINGER!'
          : sig === 'YELLOW'
          ? '🟡 READY TO STOP...'
          : '🟢 HOLD TO SPRINT';
    }
    return;
  }

  // 3. LASER JUMP ROPE, MEGA ROCKET MASH, BALLOON BURST & BRICK STACK — FULL-BLEED NETFLIX MEGA TRIGGER PAD
  if (mg?.controlMode === 'JUMP' || gameId === 'LASER_ROPE' || gameId === 'TUG_MASH' || gameId === 'BALLOON_BURST' || gameId === 'BRICK_TOWER') {
    const isMash = gameId === 'TUG_MASH';
    const isBalloon = gameId === 'BALLOON_BURST';
    const isBrick = gameId === 'BRICK_TOWER';
    const modeTag = isMash ? 'MASH' : isBalloon ? 'BALLOON' : isBrick ? 'BRICK' : 'JUMP';
    if (renderedMgMode !== modeTag) {
      renderedMgMode = modeTag;
      const padTitle = isMash
        ? '🚀 TAP FAST TO LAUNCH!'
        : isBalloon
        ? '🎈 TAP FAST TO PUMP!'
        : isBrick
        ? '🧱 TAP TO DROP BRICK!'
        : '🦘 TAP TO JUMP';
      const padSub = isMash
        ? 'MASH AS FAST AS YOU CAN TO BLAST OFF!'
        : isBalloon
        ? 'INFLATE YOUR 3D BALLOON TO 100% POP FIRST!'
        : isBrick
        ? 'DROP WHEN ALIGNED CENTER TO STACK SKY-HIGH!'
        : 'LEAP OVER THE SPINNING 3D LASER!';
      box.innerHTML = `
        <div class="nf-single-wrap">
          <button class="nf-mega-pad ${isMash || isBalloon ? 'signal-red' : 'signal-yellow'}" id="m-jump-pad">
            <span>${padTitle}</span>
            <small style="font-size:12px; opacity:0.78; letter-spacing:1px;">${padSub}</small>
          </button>
        </div>`;

      const jp = $('m-jump-pad');
      jp.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        jp.classList.add('held');
        buzz(isMash || isBalloon ? 14 : 24);
        socket.emit('mobile:mg_input', { fire: true });
      });
      const rel = () => jp.classList.remove('held');
      jp.addEventListener('pointerup', rel);
      jp.addEventListener('pointercancel', rel);
    }
    return;
  }

  // 4. HIGH-NOON QUICK DRAW — FULL-BLEED NETFLIX STANDOFF TRIGGER PAD
  if (mg?.controlMode === 'DRAW' || gameId === 'QUICK_DRAW') {
    if (renderedMgMode !== 'DRAW') {
      renderedMgMode = 'DRAW';
      box.innerHTML = `
        <div class="nf-single-wrap">
          <button class="nf-mega-pad signal-red" id="m-draw-pad">
            <span id="m-draw-main">⏳ HOLD STEADY...</span>
            <small id="m-draw-sub" style="font-size:12px; opacity:0.78; letter-spacing:1px;">DON’T FLINCH ON FAKE-OUTS!</small>
          </button>
        </div>`;

      const dp = $('m-draw-pad');
      dp.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        dp.classList.add('held');
        buzz(30);
        socket.emit('mobile:mg_input', { fire: true });
      });
      const rel = () => dp.classList.remove('held');
      dp.addEventListener('pointerup', rel);
      dp.addEventListener('pointercancel', rel);
    }

    const dp = $('m-draw-pad');
    const main = $('m-draw-main');
    const sub = $('m-draw-sub');
    if (dp && main) {
      const sig = mg?.signal || 'WAIT';
      if (sig === 'DRAW' && lastDuelState !== 'MG_DRAW') {
        lastDuelState = 'MG_DRAW';
        buzz(90);
      } else if (sig !== 'DRAW') {
        lastDuelState = '';
      }
      dp.classList.toggle('signal-red', sig === 'WAIT');
      dp.classList.toggle('signal-yellow', sig === 'FAKE' || sig === 'REVEAL');
      main.textContent =
        sig === 'DRAW'
          ? '⚡ DRAW! FIRE!'
          : sig === 'FAKE'
          ? '🐦 FAKE-OUT! HOLD!'
          : sig === 'REVEAL'
          ? '✨ NEXT ROUND...'
          : '⏳ HOLD STEADY...';
      if (sub && mg?.signalLabel) sub.textContent = mg.signalLabel;
    }
    return;
  }

  // 5. FULL-BLEED NETFLIX GAME CONTROLLER — LEFT FLOATING THUMBSTICK + RIGHT ABXY DIAMOND!
  const stickModeKey = `NF_DUAL:${gameId}`;
  if (renderedMgMode === stickModeKey) return;
  renderedMgMode = stickModeKey;

  const isAim = mg?.controlMode === 'AIM';
  const shortAct = (mg?.actionLabel || 'ACTION').replace(/^[^\w]+/, '').trim() || 'ACTION';

  box.innerHTML = `
    <div class="nf-dual-layout" style="--nf-accent:${accent}">
      <!-- LEFT HALF: FLOATING-ORIGIN THUMBSTICK ZONE -->
      <div class="nf-stick-zone" id="nf-stick-zone">
        <div class="nf-stick-base" id="m-stick-base">
          <div class="nf-stick-cap" id="m-stick-knob"></div>
        </div>
        <div class="nf-stick-hint">${isAim ? 'TOUCH & DRAG TO AIM' : 'TOUCH & DRAG ANYWHERE'}</div>
      </div>

      <!-- RIGHT HALF: NETFLIX DIAMOND FACE BUTTONS -->
      <div class="nf-face-zone">
        <div class="nf-diamond">
          <button class="nf-face-btn nf-btn-y" id="nf-btn-y" aria-label="Emote">Y</button>
          <button class="nf-face-btn nf-btn-x" id="nf-btn-x" aria-label="Action X">X</button>
          <button class="nf-face-btn nf-btn-b" id="nf-btn-b" aria-label="Action B">B</button>
          <button class="nf-face-btn nf-btn-a" id="m-mg-action" aria-label="Primary Action">
            <span class="nf-btn-letter">A</span>
            <span class="nf-btn-sub">${shortAct}</span>
          </button>
        </div>
      </div>
    </div>`;

  // Floating-Origin Left Thumbstick (Netflix Game Controller Ergonomics!)
  const zone = $('nf-stick-zone');
  const base = $('m-stick-base');
  const knob = $('m-stick-knob');
  let stickPointerId = null;
  let originX = 0;
  let originY = 0;
  let lastEmitAt = 0;

  const updateStick = (clientX, clientY, force = false) => {
    const maxR = Math.max(46, base.offsetWidth / 2 - 22);
    let vx = clientX - originX;
    let vy = clientY - originY;
    const dist = Math.hypot(vx, vy);
    if (dist > maxR) {
      vx = (vx / dist) * maxR;
      vy = (vy / dist) * maxR;
    }
    knob.style.transform = `translate(${vx}px, ${vy}px)`;
    const now = performance.now();
    if (force || now - lastEmitAt >= 26) {
      lastEmitAt = now;
      socket.emit('mobile:mg_input', { dx: Number((vx / maxR).toFixed(2)), dy: Number((vy / maxR).toFixed(2)) });
    }
  };

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (stickPointerId !== null) return;
    stickPointerId = e.pointerId;
    zone.setPointerCapture?.(e.pointerId);

    // Snap floating stick center smoothly to thumb landing point (clamped comfortably inside left zone!)
    const zRect = zone.getBoundingClientRect();
    const pad = Math.min(zRect.width, zRect.height) * 0.22;
    const localX = Math.max(pad, Math.min(zRect.width - pad, e.clientX - zRect.left));
    const localY = Math.max(pad, Math.min(zRect.height - pad, e.clientY - zRect.top));
    base.style.left = `${localX}px`;
    base.style.top = `${localY}px`;
    base.classList.add('active');
    originX = zRect.left + localX;
    originY = zRect.top + localY;
    updateStick(e.clientX, e.clientY, true);
  });

  zone.addEventListener('pointermove', (e) => {
    if (stickPointerId !== e.pointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  });

  const resetStick = (e) => {
    if (stickPointerId !== e.pointerId) return;
    stickPointerId = null;
    base.classList.remove('active');
    base.style.left = '50%';
    base.style.top = '50%';
    knob.style.transform = 'translate(0px, 0px)';
    socket.emit('mobile:mg_input', { dx: 0, dy: 0 });
  };
  zone.addEventListener('pointerup', resetStick);
  zone.addEventListener('pointercancel', resetStick);

  // Netflix Diamond Action Triggers (A, B, X all trigger primary Jump/Dash/Fire so thumb never misses; Y sends Emote!)
  const bindActionFaceBtn = (el) => {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      el.classList.add('pressed');
      buzz(18);
      socket.emit('mobile:mg_input', { actionHeld: true, fire: true });
    });
    const rel = () => {
      el.classList.remove('pressed');
      socket.emit('mobile:mg_input', { actionHeld: false });
    };
    el.addEventListener('pointerup', rel);
    el.addEventListener('pointercancel', rel);
  };

  bindActionFaceBtn($('m-mg-action'));
  bindActionFaceBtn($('nf-btn-b'));
  bindActionFaceBtn($('nf-btn-x'));

  const btnY = $('nf-btn-y');
  btnY?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btnY.classList.add('pressed');
    buzz(14);
    socket.emit('mobile:control', { action: 'EMOTE', emoji: '🔥' });
  });
  const relY = () => btnY?.classList.remove('pressed');
  btnY?.addEventListener('pointerup', relY);
  btnY?.addEventListener('pointercancel', relY);
}

function renderVictoryRemote(pilots) {
  const box = $('ctrl-victory-box');
  const sorted = [...pilots].sort((a, b) => (b.stars - a.stars) || (b.flux - a.flux));
  const medals = ['👑', '🥈', '🥉', '4️⃣'];
  const isHost = mySlot === 0;

  box.innerHTML = `
    <div class="field-label" style="margin-top:0; color:var(--gold); text-align:center;">🏆 MATCH COMPLETE — FINAL STANDINGS</div>
    <div style="margin-bottom:12px;">
      ${sorted
        .map(
          (p, i) => `
          <div class="crowd-row" style="${i === 0 ? 'color:var(--gold); font-weight:900;' : ''}">
            <span>${medals[i] || `#${i + 1}`} <span style="color:${p.hex}">${p.name}</span></span>
            <span>★ ${p.stars} · ⚡ ${p.flux}</span>
          </div>`
        )
        .join('')}
    </div>
    ${
      isHost
        ? `<div class="grid-2" style="margin-bottom:8px;">
            <button class="btn btn-gold" id="btn-ctrl-play-again" style="padding:14px 8px; font-size:13.5px;">🔄 PLAY AGAIN</button>
            <button class="btn btn-play" id="btn-ctrl-next-world" style="padding:14px 8px; font-size:13.5px;">🎲 NEXT WORLD</button>
          </div>
          <button class="btn btn-ghost" id="btn-ctrl-back-lobby" style="padding:12px 8px; font-size:13px;">🏠 RETURN TO LOBBY</button>`
        : `<div style="text-align:center; font-size:12px; color:var(--muted);">Waiting for Host (Seat #1) to rematch or return to Lobby...</div>`
    }`;

  if (isHost) {
    $('btn-ctrl-play-again')?.addEventListener('click', () => {
      buzz(25);
      socket.emit('mobile:control', { action: 'PLAY_AGAIN' });
    });
    $('btn-ctrl-next-world')?.addEventListener('click', () => {
      buzz(25);
      socket.emit('mobile:control', { action: 'NEXT_WORLD' });
    });
    $('btn-ctrl-back-lobby')?.addEventListener('click', () => {
      buzz(20);
      socket.emit('mobile:control', { action: 'RETURN_LOBBY' });
    });
  }
}

// ==================== LIVE TV STATE UPDATES ====================
let lastAfterDarkSeq = 0;
let afterDarkHideTimer = null;

function updateFromTvState(state) {
  tvState = state;
  const pilots = state?.players?.length ? state.players : DEFAULT_PILOTS;

  // 🍻 Real-Time After Dark Phone Buzz & Flash Alert!
  const ad = state?.afterDarkAlert;
  if (ad && ad.seq && ad.seq !== lastAfterDarkSeq) {
    lastAfterDarkSeq = ad.seq;
    const me = role === 'controller' ? (pilots[mySlot] || pilots[0]) : null;
    const isMeVictim = Boolean(
      me &&
      ((ad.victimName && String(ad.victimName).toUpperCase() === String(me.name || '').toUpperCase()) ||
        (ad.eventType === 'star' && ad.actorName && String(ad.actorName).toUpperCase() !== String(me.name || '').toUpperCase()))
    );
    const box = $('mobile-afterdark-flash');
    if (box) {
      box.classList.toggle('is-me', isMeVictim);
      if ($('mad-kicker')) {
        $('mad-kicker').textContent = isMeVictim
          ? `🚨 THAT’S YOU, ${me.name}! · ${ad.modeShort || 'AFTER DARK'}`
          : `🔞 AFTER DARK · ${ad.targetName || 'PARTY'}`;
      }
      if ($('mad-action')) $('mad-action').textContent = `🍻 ${ad.action}`;
      if ($('mad-roast')) $('mad-roast').textContent = `"${ad.roast}"`;
      box.classList.remove('hidden');
      if (afterDarkHideTimer) clearTimeout(afterDarkHideTimer);
      afterDarkHideTimer = setTimeout(() => box.classList.add('hidden'), 5200);
    }
    if (isMeVictim) buzz([120, 60, 180, 60, 120]);
    else buzz(45);
  }

  if (role === 'controller') {
    const me = pilots[mySlot] || pilots[0];
    const sortedStandings = [...pilots].sort((a, b) => (b.stars - a.stars) || (b.flux - a.flux));
    const myRank = Math.max(1, sortedStandings.findIndex((p) => p.id === me.id) + 1);
    const rankTag = state.phase === 'IDLE' ? '' : ` · #${myRank}`;
    const distTag = state.phase !== 'IDLE' && typeof me.distToStar === 'number' && me.distToStar < 99 ? ` · ★${me.distToStar} away` : '';
    $('ctrl-seat-badge').textContent =
      (mySlot === 0 ? '👑 SEAT #1 · HOST' : `📱 SEAT #${mySlot + 1}`) + rankTag + distTag;
    $('ctrl-pilot-name').textContent = me.name;
    $('ctrl-pilot-name').style.color = me.hex;
    $('ctrl-banner').style.setProperty('--pilot-hex', me.hex);
    $('ctrl-stars').textContent = state.phase === 'IDLE' ? 'LOBBY' : `★ ${me.stars}`;
    $('ctrl-flux').textContent = state.phase === 'IDLE' ? 'READY' : `⚡ ${me.flux}`;

    const isMinigame = state.phase === 'MINIGAME' || Boolean(state.minigame);
    const isLobby = !isMinigame && state.phase === 'IDLE';
    const isVictory = !isMinigame && state.phase === 'GAME_OVER';
    const isBoard = !isMinigame && !isLobby && !isVictory;
    if (isVictory && !lastVictoryBuzzed) {
      lastVictoryBuzzed = true;
      buzz([55, 35, 95]);
    } else if (!isVictory) {
      lastVictoryBuzzed = false;
    }

    $('ctrl-lobby-box').classList.toggle('hidden', !isLobby);
    $('ctrl-board-box').classList.toggle('hidden', !isBoard);
    $('mg-gamepad-overlay')?.classList.toggle('hidden', !isMinigame);
    $('ctrl-victory-box').classList.toggle('hidden', !isVictory);
    $('ctrl-emote-section').classList.toggle('hidden', isMinigame);
    $('ctrl-world-pill')?.classList.toggle('hidden', !isBoard || !state.worldEventBadge);
    const bankPill = $('ctrl-bank-pill');
    if (bankPill) {
      const pot = Number(state.bankJackpot) || 0;
      const showBank = isBoard && pot > 0;
      bankPill.classList.toggle('hidden', !showBank);
      if (showBank) {
        bankPill.textContent = `🏦 VAULT: ${pot}⚡`;
        bankPill.style.background = pot >= 12 ? 'rgba(250,204,21,0.32)' : 'rgba(250,204,21,0.14)';
      }
    }

    if (!isMinigame && renderedMgMode) {
      renderedMgMode = null;
      lastMgKey = '';
      socket.emit('mobile:mg_input', { dx: 0, dy: 0, actionHeld: false });
    }

    const isMyTurn = state.turnIndex === mySlot;

    // 1. FULL-SCREEN NETFLIX-STYLE MINI-GAME GAMEPAD MODE
    if (isMinigame) {
      const mgId = state.minigame?.id || 'SHOWDOWN';
      $('ctrl-phase-label').textContent = `3D SHOWDOWN · ${state.minigame?.shortName || 'LIVE ARENA'}`;
      if (lastMgKey !== mgId) {
        lastMgKey = mgId;
        buzz([40, 40, 70]);
      }
      renderMinigameController(state.minigame, me);
      return;
    }

    // 2. LOBBY GARAGE & HOST REMOTE MODE
    if (isLobby) {
      $('ctrl-phase-label').textContent =
        mySlot === 0 ? '👑 You are Host — Configure & Launch Match!' : 'Customize your 3D Mech while Host sets up!';
      renderLobbyRemote(state);
      return;
    }

    // 3. VICTORY SCREEN REMOTE MODE
    if (isVictory) {
      $('ctrl-phase-label').textContent = '🏆 Championship Podium Live on TV!';
      renderVictoryRemote(pilots);
      return;
    }

    // 4. BOARD GAMEPLAY MODE
    const rollBtn = $('btn-ctrl-roll');
    const ultBtn = $('btn-ctrl-ult');
    const dynBox = $('ctrl-dynamic-box');
    const itemsBox = $('ctrl-items-box');
    const utilBox = $('ctrl-util-box');

    const odTag = state.overdriveActive
      ? (state.homestretchTwist ? ` · 🔥 2× (${state.homestretchTwist.icon} ${state.homestretchTwist.title})` : ' · 🔥 2× OVERDRIVE')
      : '';
    $('ctrl-phase-label').textContent = (isMyTurn
      ? `YOUR TURN · Round ${state.round}/${state.maxRounds}`
      : `${state.activePlayerName || 'Rival'}'s Turn · Round ${state.round}/${state.maxRounds}`) + odTag;

    const worldPill = $('ctrl-world-pill');
    if (worldPill) {
      if (state.worldEventBadge) {
        worldPill.textContent = state.worldEventBadge;
        worldPill.style.borderColor = state.worldEventColor || '#00e5ff';
        worldPill.style.color = state.worldEventColor || '#00e5ff';
        worldPill.style.background = `${state.worldEventColor || '#00e5ff'}22`;
        worldPill.classList.remove('hidden');
      } else {
        worldPill.classList.add('hidden');
      }
    }

    // Distinct haptic alert whenever your turn, decision modal, or Duel STRIKE demands attention!
    const turnKey = `${state.round}-${state.turnIndex}-${state.phase}-${state.duel?.state || ''}`;
    if (lastTurnBuzzKey !== turnKey) {
      if (state.phase === 'DUEL' && state.duel?.state === 'STRIKE') {
        lastTurnBuzzKey = turnKey;
        buzz([25, 20, 25, 20, 80]);
      } else if (isMyTurn && ['WAIT_ROLL', 'WAIT_BRANCH', 'WAIT_STAR', 'WAIT_SHOP'].includes(state.phase)) {
        lastTurnBuzzKey = turnKey;
        buzz(state.phase === 'WAIT_STAR' ? [45, 35, 85] : [35, 30, 50]);
      }
    }

    // Hide giant Roll button when an active decision prompt (Shop / Branch / Star / Duel) is taking priority
    const decisionActive =
      state.phase === 'DUEL' ||
      (isMyTurn && ['WAIT_BRANCH', 'WAIT_SHOP', 'WAIT_STAR', 'WAIT_SHRINE'].includes(state.phase));
    rollBtn.classList.toggle('hidden', decisionActive);
    rollBtn.disabled = !(isMyTurn && state.phase === 'WAIT_ROLL');
    rollBtn.textContent =
      isMyTurn && state.phase === 'WAIT_ROLL'
        ? (me.frozenTurns > 0 ? '❄️ ROLL DICE (FROZEN MAX 3!)' : '🎲 TAP TO ROLL DICE!')
        : '🎲 WAIT FOR TURN';

    // Ultimate button
    const canUlt = isMyTurn && state.phase === 'WAIT_ROLL' && (me.ultCharge || 0) >= 100;
    ultBtn.classList.toggle('hidden', !canUlt);
    if (canUlt) ultBtn.textContent = `⚡ UNLEASH ${me.ultName || 'ULTIMATE'}!`;

    // 2v2 Team Partner Flux Assist button
    const assistBtn = $('btn-ctrl-assist');
    if (assistBtn) {
      const ta = state.teamAssist;
      const canAssist = Boolean(isMyTurn && state.phase === 'WAIT_ROLL' && ta && !ta.used && (me.flux || 0) >= 5);
      assistBtn.classList.toggle('hidden', !canAssist);
      if (canAssist) {
        const starHint = ta.distToStar <= 6 && ta.partnerFlux < ta.starCost ? ` · ★ ${ta.distToStar} away!` : '';
        assistBtn.textContent = `🤝 GIFT 5⚡ → ${ta.partnerName}${starHint}`;
      }
    }

    // Utility Bar (Camera Toggle, Host FF Toggle, 3D Camera Orbit Touchpad)
    utilBox.classList.remove('hidden');
    const camBtn = $('btn-ctrl-cam');
    camBtn.textContent = state.cameraOverview ? '🌐 Overview' : '🎥 Follow';
    camBtn.classList.toggle('active', Boolean(state.cameraOverview));

    const ffBtn = $('btn-ctrl-ff');
    ffBtn.classList.toggle('hidden', mySlot !== 0);
    ffBtn.textContent = state.hostFastForward ? '⏩ FF: ON (3.2×)' : '⏩ FF: OFF';
    ffBtn.classList.toggle('active', Boolean(state.hostFastForward));

    const muteBtn = $('btn-ctrl-mute');
    if (muteBtn) {
      muteBtn.classList.toggle('hidden', mySlot !== 0);
      muteBtn.textContent = state.audioMuted ? '🔇 Muted' : '🔊 TV';
      muteBtn.classList.toggle('active', Boolean(state.audioMuted));
    }

    // Items bar (with inline 1–6 Precision Rig picker on phone!)
    if (isMyTurn && state.phase === 'WAIT_ROLL' && me.items?.length && !state.usedItemThisTurn) {
      itemsBox.innerHTML = me.items
        .map(
          (it, idx) =>
            `<button class="btn btn-ghost" style="padding:10px 6px; font-size:12px;" data-use-idx="${idx}" data-use-id="${it.id}">${it.icon} ${it.name}</button>`
        )
        .join('');
      const TARGETED = new Set(['FLUX_SIPHON', 'PLUNDER_GLOVE', 'CRYO_SHACKLE', 'PLASMA_CANNON', 'WARP_SWAP', 'PHANTOM_CLAW']);
      itemsBox.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => {
          buzz(18);
          const itemIndex = Number(b.dataset.useIdx);
          const itemId = b.dataset.useId;
          if (itemId === 'PRECISION_DIE') {
            dynBox.classList.remove('hidden');
            const previews = state.precisionPreviews || [];
            dynBox.innerHTML = `
              <div class="field-label" style="margin-top:0; color:var(--gold); text-align:center;">🎯 PRECISION RIG — PICK ROLL (1–6)</div>
              <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-bottom:8px;">
                ${[1, 2, 3, 4, 5, 6]
                  .map((n, i) => {
                    const pv = previews[i];
                    const sub = pv?.shortBadge ? `<div style="font-size:10px; color:${pv.color || '#ffe600'}; margin-top:2px;">${pv.shortBadge}</div>` : '';
                    return `<button class="btn btn-ghost" style="padding:10px 4px; border-color:${pv?.color || 'var(--gold)'}; line-height:1.1;" data-prec="${n}"><div style="font-size:17px; font-weight:900; color:#fff;">${n}</div>${sub}</button>`;
                  })
                  .join('')}
              </div>`;
            dynBox.querySelectorAll('[data-prec]').forEach((pb) => {
              pb.addEventListener('click', () => {
                buzz(22);
                socket.emit('mobile:control', { action: 'USE_ITEM', itemIndex, precisionValue: Number(pb.dataset.prec) });
                dynBox.classList.add('hidden');
              });
            });
          } else if (TARGETED.has(itemId)) {
            const needStar = itemId === 'PHANTOM_CLAW';
            const rivals = (state.players || []).filter(
              (p) => p.id !== mySlot && (!needStar || (p.stars || 0) > 0)
            );
            if (rivals.length <= 1) {
              socket.emit('mobile:control', { action: 'USE_ITEM', itemIndex, targetPlayerId: rivals[0]?.id ?? null });
              return;
            }
            dynBox.classList.remove('hidden');
            dynBox.innerHTML = `
              <div class="field-label" style="margin-top:0; color:#ff2a54; text-align:center;">🎯 CHOOSE TARGET</div>
              <div style="display:grid; grid-template-columns:1fr; gap:6px; margin-bottom:8px;">
                ${rivals
                  .map(
                    (r) =>
                      `<button class="btn btn-ghost" style="border-color:${r.hex}; color:${r.hex}; padding:10px; font-size:13px;" data-tgt="${r.id}">🎯 ${r.name} (★${r.stars} · ⚡${r.flux}${r.hasShield ? ' · 🛡️' : ''})</button>`
                  )
                  .join('')}
              </div>`;
            dynBox.querySelectorAll('[data-tgt]').forEach((tb) => {
              tb.addEventListener('click', () => {
                buzz(24);
                socket.emit('mobile:control', { action: 'USE_ITEM', itemIndex, targetPlayerId: Number(tb.dataset.tgt) });
                dynBox.classList.add('hidden');
              });
            });
          } else {
            socket.emit('mobile:control', { action: 'USE_ITEM', itemIndex });
          }
        });
      });
    } else {
      itemsBox.innerHTML = '';
    }

    // Dynamic context prompts (Branch / Star / Shop / Live Synced Duel)
    dynBox.innerHTML = '';
    dynBox.classList.add('hidden');

    if (isMyTurn && state.phase === 'WAIT_BRANCH' && state.branchOptions?.length) {
      dynBox.classList.remove('hidden');
      dynBox.innerHTML = `<div class="field-label" style="margin-top:0; text-align:center;">🔀 CHOOSE CROSSROADS PATH</div><div class="grid-2">${state.branchOptions
        .map((o) => {
          const toll = o.tollCost || 0;
          const locked = toll > 0 && o.canAfford === false;
          const lbl = toll > 0 ? (locked ? `🔒 ${o.label} (${toll}⚡)` : `🌉 ${o.label} (-${toll}⚡)`) : o.label;
          const pvSub = o.preview?.shortBadge ? `<div style="font-size:10px; color:${o.preview.color || '#00e5ff'}; margin-top:3px;">→ ${o.preview.shortBadge}</div>` : '';
          return `<button class="btn btn-ghost" style="border-color:${toll ? '#facc15' : o.color}; color:${locked ? '#94a3b8' : o.color}; font-size:12.5px; ${locked ? 'opacity:0.48;' : ''}" data-branch="${o.targetId}" ${locked ? 'disabled' : ''}><div>${lbl}</div>${pvSub}</button>`;
        })
        .join('')}</div>`;
      dynBox.querySelectorAll('[data-branch]').forEach((b) => {
        b.addEventListener('click', () => {
          buzz(20);
          socket.emit('mobile:control', { action: 'BRANCH', targetTileId: Number(b.dataset.branch) });
        });
      });
    } else if (isMyTurn && state.phase === 'WAIT_SHOP' && state.shopItems?.length) {
      dynBox.classList.remove('hidden');
      const econTag = state.shopEconomy ? ` · ⚖️ ${state.shopEconomy}` : '';
      const bagFull = (me.items?.length || 0) >= 3;
      let replaceIdx = 0;
      const swapHtml = bagFull
        ? `<div style="margin-bottom:8px; padding:7px; border-radius:10px; background:rgba(255,230,0,0.1); border:1px solid rgba(255,230,0,0.4);">
            <div style="font-size:10px; font-weight:900; color:var(--gold); margin-bottom:5px; text-align:center;">🔄 BAG FULL (3/3) — TAP SLOT TO REPLACE:</div>
            <div class="grid-3" style="gap:5px;">
              ${me.items
                .map(
                  (h, i) =>
                    `<button class="ctrl-chip ${i === 0 ? 'active' : ''}" style="--chip-col:#ffe600; font-size:11px; padding:6px 4px;" data-m-swap="${i}">${h.icon} ${h.name}</button>`
                )
                .join('')}
            </div>
          </div>`
        : '';
      dynBox.innerHTML = `
        <div class="field-label" style="margin-top:0; color:#00ffea;">🛒 ITEM SHOP (You have ${me.flux}⚡${econTag})</div>
        ${swapHtml}
        <div class="grid-2" style="margin-bottom:8px;">
          ${state.shopItems
            .map((it) => {
              const canBuy = me.flux >= it.cost;
              const tierTag = it.tierLabel ? `<span style="font-size:9px; opacity:0.85; margin-left:4px;">[${it.tierLabel}]</span>` : '';
              return `
                <button class="btn btn-ghost" style="text-align:left; padding:10px; border-color:${it.color}; opacity:${canBuy ? 1 : 0.4};" data-shop-id="${it.id}" ${canBuy ? '' : 'disabled'}>
                  <div style="display:flex; justify-content:space-between; font-size:12.5px; color:${it.color};">
                    <span>${it.icon} ${it.name}${tierTag}</span>
                    <span style="color:var(--gold);">${bagFull ? '🔄 ' : ''}${it.cost}⚡</span>
                  </div>
                  <div style="font-size:10.5px; color:var(--muted); font-weight:600; margin-top:3px; line-height:1.25;">${it.desc}</div>
                </button>`;
            })
            .join('')}
        </div>
        <button class="btn btn-ghost" id="m-shop-skip" style="padding:10px;">Leave Shop</button>`;
      dynBox.querySelectorAll('[data-m-swap]').forEach((sb) => {
        sb.addEventListener('click', () => {
          buzz(14);
          replaceIdx = Number(sb.dataset.mSwap);
          dynBox.querySelectorAll('[data-m-swap]').forEach((c) => c.classList.toggle('active', Number(c.dataset.mSwap) === replaceIdx));
        });
      });
      dynBox.querySelectorAll('[data-shop-id]').forEach((b) => {
        b.addEventListener('click', () => {
          buzz(22);
          socket.emit('mobile:control', { action: 'SHOP', itemId: b.dataset.shopId, replaceIdx: bagFull ? replaceIdx : null });
        });
      });
      $('m-shop-skip').addEventListener('click', () => {
        buzz(14);
        socket.emit('mobile:control', { action: 'SHOP', itemId: null });
      });
    } else if (isMyTurn && state.phase === 'WAIT_SHRINE' && state.shrineInfo) {
      dynBox.classList.remove('hidden');
      const starCost = state.shrineInfo.starCost || 35;
      const starUnlocked = Boolean(state.shrineInfo.starUnlocked);
      const rivals = (state.players || []).filter((p) => p.id !== mySlot).sort((a, b) => b.stars - a.stars || b.flux - a.flux);
      let pickId = rivals[0]?.id ?? 0;
      const renderShrine = () => {
        const tgt = rivals.find((r) => r.id === pickId) || rivals[0];
        const canStar = starUnlocked && tgt && (tgt.stars || 0) > 0 && me.flux >= starCost;
        dynBox.innerHTML = `
          <div class="field-label" style="margin-top:0; color:#d8b4fe; text-align:center;">👻 PHANTOM HEIST SHRINE</div>
          <div class="grid-2" style="margin-bottom:8px;">
            ${rivals
              .map(
                (r) =>
                  `<button class="ctrl-chip ${r.id === pickId ? 'active' : ''}" style="--chip-col:${r.hex}; font-size:11.5px; padding:8px 6px;" data-sh-pid="${r.id}">👻 ${r.name} (★${r.stars} · ${r.flux}⚡${r.hasShield ? ' · 🛡️' : ''})</button>`
              )
              .join('')}
          </div>
          <div class="grid-2" style="margin-bottom:6px;">
            <button class="btn btn-play" id="m-sh-flux" style="padding:12px 6px; font-size:12px;">👻 Steal Flux (FREE)</button>
            <button class="btn btn-gold" id="m-sh-star" style="padding:12px 6px; font-size:12px; opacity:${canStar ? 1 : 0.45};" ${canStar ? '' : 'disabled'}>${
              !starUnlocked ? '🔒 Round 3+' : `🪝 Heist ★ (-${starCost}⚡)`
            }</button>
          </div>
          <button class="btn btn-ghost" id="m-sh-skip" style="padding:10px;">Pass By</button>`;
        dynBox.querySelectorAll('[data-sh-pid]').forEach((b) => {
          b.addEventListener('click', () => {
            buzz(14);
            pickId = Number(b.dataset.shPid);
            renderShrine();
          });
        });
        $('m-sh-flux')?.addEventListener('click', () => {
          buzz(25);
          socket.emit('mobile:control', { action: 'SHRINE', mode: 'FLUX', targetPlayerId: pickId });
        });
        $('m-sh-star')?.addEventListener('click', () => {
          buzz([30, 20, 60]);
          socket.emit('mobile:control', { action: 'SHRINE', mode: 'STAR', targetPlayerId: pickId });
        });
        $('m-sh-skip')?.addEventListener('click', () => {
          buzz(12);
          socket.emit('mobile:control', { action: 'SHRINE', mode: 'SKIP', targetPlayerId: null });
        });
      };
      renderShrine();
    } else if (isMyTurn && state.phase === 'WAIT_STAR') {
      dynBox.classList.remove('hidden');
      dynBox.innerHTML = `
        <div class="field-label" style="margin-top:0; color:var(--gold); text-align:center;">★ CHAOS STAR ALTAR!</div>
        <div class="grid-2">
          <button class="btn btn-gold" id="m-buy-star">★ CLAIM (-${state.starCost}⚡)</button>
          <button class="btn btn-ghost" id="m-skip-star">SKIP</button>
        </div>`;
      $('m-buy-star').addEventListener('click', () => {
        buzz([25, 25, 50]);
        socket.emit('mobile:control', { action: 'STAR', buy: true });
      });
      $('m-skip-star').addEventListener('click', () => {
        buzz(15);
        socket.emit('mobile:control', { action: 'STAR', buy: false });
      });
    } else if (state.phase === 'DUEL') {
      dynBox.classList.remove('hidden');
      const dState = state.duel?.state || 'WAIT';
      const isGo = dState === 'GO';
      if (isGo && lastDuelState !== 'GO') buzz(85);
      lastDuelState = dState;

      dynBox.innerHTML = `
        <div class="field-label" style="margin-top:0; color:${isGo ? '#00ff9d' : '#ff2a54'}; text-align:center;">
          ${state.duel?.matchup || '⚔️ HEAD-TO-HEAD CYBER DUEL!'}
        </div>
        <button class="btn ${isGo ? 'duel-btn-go' : 'duel-btn-wait'}" id="m-duel-strike">
          ${isGo ? '⚔️ STRIKE NOW!' : '⏳ HOLD STEADY...'}
        </button>`;
      $('m-duel-strike').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        buzz(30);
        socket.emit('mobile:control', { action: 'DUEL_STRIKE' });
      });
    } else {
      lastDuelState = '';
    }
  } else if (role === 'spectator') {
    $('spec-tv-status').textContent =
      state.phase === 'IDLE'
        ? `Lobby · ${state.boardName || 'Chaos Verse'}`
        : `${state.boardName || 'Match'} · Round ${state.round}/${state.maxRounds}`;
    renderSpectatorPilotGrids(pilots);
  }
}

// Live Emote Reaction Bar (works on your turn AND while watching rivals!)
let lastEmoteAt = 0;
document.querySelectorAll('[data-emote]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const now = Date.now();
    if (now - lastEmoteAt < 500) return;
    lastEmoteAt = now;
    buzz(16);
    socket.emit('mobile:control', { action: 'EMOTE', emoji: btn.dataset.emote });
  });
});

// Controller action buttons
$('btn-ctrl-roll').addEventListener('click', () => {
  buzz(22);
  socket.emit('mobile:control', { action: 'ROLL' });
});
$('btn-ctrl-ult').addEventListener('click', () => {
  buzz([30, 20, 60]);
  socket.emit('mobile:control', { action: 'ULTIMATE' });
});
$('btn-ctrl-assist')?.addEventListener('click', () => {
  buzz([22, 25, 40]);
  socket.emit('mobile:control', { action: 'TEAM_ASSIST' });
});
$('btn-ctrl-cam')?.addEventListener('click', () => {
  buzz(14);
  socket.emit('mobile:control', { action: 'CAMERA_TOGGLE' });
});
$('btn-ctrl-ff')?.addEventListener('click', () => {
  buzz(16);
  socket.emit('mobile:control', { action: 'HOST_FF_TOGGLE' });
});
$('btn-ctrl-mute')?.addEventListener('click', () => {
  buzz(14);
  socket.emit('mobile:control', { action: 'HOST_MUTE_TOGGLE' });
});

// Touch-Drag 3D Camera Orbit Pad (Full Parity with Xbox Right Stick!)
(() => {
  const pad = $('ctrl-orbit-pad');
  if (!pad) return;
  let dragId = null;
  let lastX = 0;
  let lastY = 0;
  let lastSentAt = 0;
  let accDx = 0;
  let accDy = 0;

  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    accDx = 0;
    accDy = 0;
    pad.setPointerCapture?.(e.pointerId);
    pad.classList.add('dragging');
  });

  pad.addEventListener('pointermove', (e) => {
    if (dragId !== e.pointerId) return;
    e.preventDefault();
    accDx += (e.clientX - lastX) * 0.14;
    accDy += (e.clientY - lastY) * 0.12;
    lastX = e.clientX;
    lastY = e.clientY;
    const now = performance.now();
    if (now - lastSentAt >= 32 && (Math.abs(accDx) > 0.05 || Math.abs(accDy) > 0.05)) {
      lastSentAt = now;
      socket.emit('mobile:control', {
        action: 'CAMERA_ORBIT',
        dx: Number(accDx.toFixed(2)),
        dy: Number(accDy.toFixed(2))
      });
      accDx = 0;
      accDy = 0;
    }
  });

  const endOrbit = (e) => {
    if (dragId !== e.pointerId) return;
    dragId = null;
    pad.classList.remove('dragging');
  };
  pad.addEventListener('pointerup', endOrbit);
  pad.addEventListener('pointercancel', endOrbit);
})();

// ==================== SPECTATOR BETTING & CROWD CHAOS ====================
function renderSpectatorPilotGrids(pilots) {
  const renderGrid = (containerId, selectedId, onPick) => {
    const el = $(containerId);
    el.innerHTML = pilots
      .map(
        (p) => `
      <button class="pilot-pick-btn ${p.id === selectedId ? 'selected' : ''}" style="--p-hex:${p.hex}" data-pid="${p.id}">
        <div style="color:${p.hex}">${p.name}</div>
        <div style="font-size:11px; color:var(--muted); margin-top:2px;">★${p.stars} · ⚡${p.flux}</div>
      </button>`
      )
      .join('');
    el.querySelectorAll('.pilot-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => onPick(Number(btn.dataset.pid)));
    });
  };

  renderGrid('bet-pilot-grid', selectedBetPilot, (pid) => {
    selectedBetPilot = pid;
    renderSpectatorPilotGrids(pilots);
  });

  renderGrid('chaos-pilot-grid', selectedChaosPilot, (pid) => {
    selectedChaosPilot = pid;
    renderSpectatorPilotGrids(pilots);
  });
}

function renderSpectatorWallet() {
  $('spec-credits').textContent = `${myCredits} 🪙`;
  const pilots = tvState?.players?.length ? tvState.players : DEFAULT_PILOTS;
  const tickets = [];
  if (myShowdownBet) {
    const p = pilots[myShowdownBet.targetId];
    tickets.push(`🎮 Showdown Bet: ${myShowdownBet.amount} 🪙 on ${p?.name || 'Pilot'} (Win ${myShowdownBet.amount * 3} 🪙)`);
  }
  if (myStarBet) {
    const p = pilots[myStarBet.targetId];
    tickets.push(`⭐ Next Star Bet: ${myStarBet.amount} 🪙 on ${p?.name || 'Pilot'} (Win ${myStarBet.amount * 3} 🪙)`);
  }
  $('spec-active-bets').innerHTML = tickets.map((t) => `<div class="active-ticket">${t}</div>`).join('');
}

function renderCrowdLeaderboard(crowd) {
  if (!crowd || !crowd.spectators) return;
  $('crowd-leaderboard').innerHTML =
    crowd.spectators
      .map(
        (s, i) => `
      <div class="crowd-row">
        <span>${i === 0 ? '👑' : `#${i + 1}`} ${s.name}</span>
        <span style="color:var(--gold)">${s.credits} 🪙</span>
      </div>`
      )
      .join('') || '<div style="font-size:12px; color:var(--muted);">You are the first VIP spectator!</div>';
}

function switchSpecTab(tab) {
  ['bet', 'chaos', 'earn'].forEach((t) => {
    $(`spec-tab-${t}`)?.classList.toggle('active', t === tab);
    $(`spec-panel-${t}`)?.classList.toggle('hidden', t !== tab);
  });
}

$('spec-tab-bet').addEventListener('click', () => switchSpecTab('bet'));
$('spec-tab-chaos').addEventListener('click', () => switchSpecTab('chaos'));
$('spec-tab-earn')?.addEventListener('click', () => switchSpecTab('earn'));

// ==================== SPECTATOR PHONE FLASH MINI-GAMES (EARN COINS!) ====================
let specGameType = 'PULSE';
let specGameRaf = null;
let specGameActive = false;
let specTapHandler = null;

$('spec-game-picker')?.querySelectorAll('[data-sgame]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (specGameActive) return;
    specGameType = btn.dataset.sgame;
    $('spec-game-picker').querySelectorAll('[data-sgame]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    $('spec-arcade-status').textContent =
      specGameType === 'PULSE'
        ? '⏱️ Pulse Lock: Tap canvas 3× inside the gold core!'
        : specGameType === 'TARGET'
        ? '🎯 Target Blitz: Tap Cyan (+10) & Gold (+20), avoid Red Bombs!'
        : '🌀 Orbit Catch: Tap when the orb crosses the Golden Arc (5×)!';
  });
});

function stopSpecGame() {
  specGameActive = false;
  specTapHandler = null;
  if (specGameRaf) {
    cancelAnimationFrame(specGameRaf);
    specGameRaf = null;
  }
}

function claimSpecArcadeReward(gameId, rawScore) {
  stopSpecGame();
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  $('earn-error').textContent = '';
  $('btn-spec-arcade-start').disabled = false;
  socket.emit('spectator:arcade_reward', { gameId, score }, (res) => {
    if (!res?.ok) {
      $('earn-error').textContent = res?.error || 'Cooldown active — try again in a moment!';
      $('spec-arcade-status').textContent = `Score: ${score}/100 (Wait for cooldown to earn again)`;
      return;
    }
    myCredits = res.credits;
    renderSpectatorWallet();
    $('spec-arcade-status').textContent = `🏆 Score ${score}/100 → Earned +${res.earned} 🪙!`;
    showToast(`🕹️ +${res.earned} 🪙 Earned from Crowd Arcade!`);
  });
}

function startSpecFlashGame() {
  stopSpecGame();
  const canvas = $('spec-arcade-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  specGameActive = true;
  $('earn-error').textContent = '';
  $('btn-spec-arcade-start').disabled = true;

  if (specGameType === 'PULSE') {
    let pos = 0.1;
    let dir = 1;
    let speed = 1.2;
    let shots = [];
    let lastTs = performance.now();
    $('spec-arcade-status').textContent = 'TAP THE CANVAS INSIDE THE GOLD CORE (1/3)!';

    specTapHandler = () => {
      const acc = Math.max(10, Math.round(100 - Math.abs(pos - 0.5) * 210));
      shots.push(acc);
      if (shots.length >= 3) {
        const avg = Math.round(shots.reduce((a, b) => a + b, 0) / 3);
        return claimSpecArcadeReward('PULSE', avg);
      }
      speed += 0.38;
      $('spec-arcade-status').textContent = `Shot ${shots.length}: ${acc}% — TAP AGAIN (${shots.length + 1}/3)!`;
    };

    const tick = (now) => {
      if (!specGameActive) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      pos += dir * speed * dt;
      if (pos >= 1) { pos = 1; dir = -1; }
      if (pos <= 0) { pos = 0; dir = 1; }

      ctx.fillStyle = '#090d1f';
      ctx.fillRect(0, 0, W, H);
      const bx = 22, by = 82, bw = W - 44, bh = 36;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(0,229,255,0.28)';
      ctx.fillRect(bx + bw * 0.34, by, bw * 0.32, bh);
      ctx.fillStyle = 'rgba(255,230,0,0.65)';
      ctx.fillRect(bx + bw * 0.45, by, bw * 0.1, bh);

      const cx = bx + pos * bw;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 4, by - 8, 8, bh + 16);

      ctx.fillStyle = '#ffe600';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SHOT ${shots.length + 1} / 3`, W / 2, 46);
      specGameRaf = requestAnimationFrame(tick);
    };
    specGameRaf = requestAnimationFrame(tick);
  } else if (specGameType === 'TARGET') {
    const DURATION = 8.0;
    let elapsed = 0;
    let score = 15;
    let lastTs = performance.now();
    const targets = [];
    const spawn = () => {
      const r = Math.random();
      const kind = r < 0.22 ? 'gold' : r < 0.44 ? 'bomb' : 'cyan';
      targets.push({
        kind,
        x: 28 + Math.random() * (W - 56),
        y: 36 + Math.random() * (H - 60),
        r: kind === 'gold' ? 14 : 18,
        life: 1.55
      });
    };
    spawn(); spawn(); spawn();
    $('spec-arcade-status').textContent = 'TAP CYAN & GOLD TARGETS — AVOID RED BOMBS!';

    specTapHandler = (pt) => {
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if (Math.hypot(pt.x - t.x, pt.y - t.y) <= t.r + 8) {
          if (t.kind === 'bomb') score = Math.max(0, score - 15);
          else score = Math.min(100, score + (t.kind === 'gold' ? 20 : 10));
          targets.splice(i, 1);
          spawn();
          break;
        }
      }
    };

    const tick = (now) => {
      if (!specGameActive) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;
      if (elapsed >= DURATION) return claimSpecArcadeReward('TARGET', score);

      for (let i = targets.length - 1; i >= 0; i--) {
        targets[i].life -= dt;
        if (targets[i].life <= 0) { targets.splice(i, 1); spawn(); }
      }

      ctx.fillStyle = '#090d1f';
      ctx.fillRect(0, 0, W, H);
      targets.forEach((t) => {
        ctx.fillStyle = t.kind === 'gold' ? '#ffe600' : t.kind === 'bomb' ? '#ff2a54' : '#00e5ff';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#ffe600';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`TIME ${(DURATION - elapsed).toFixed(1)}s`, 10, 18);
      ctx.textAlign = 'right';
      ctx.fillText(`PTS ${score}`, W - 10, 18);
      specGameRaf = requestAnimationFrame(tick);
    };
    specGameRaf = requestAnimationFrame(tick);
  } else {
    // ORBIT RING CATCH
    let angle = 0;
    let speed = 2.6;
    let arcStart = Math.random() * Math.PI * 2;
    const arcSpan = 0.85;
    let catches = 0;
    let misses = 0;
    let lastTs = performance.now();
    $('spec-arcade-status').textContent = 'TAP WHEN ORB ENTERS THE GOLD ARC (5×)!';

    specTapHandler = () => {
      const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const s = ((arcStart % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const diff = ((a - s) + Math.PI * 2) % (Math.PI * 2);
      if (diff <= arcSpan) {
        catches += 1;
        speed = -Math.sign(speed) * (Math.abs(speed) + 0.42);
        arcStart = Math.random() * Math.PI * 2;
      } else {
        misses += 1;
      }
      if (catches >= 5 || misses >= 3) {
        const finalScore = Math.max(15, catches * 20 - misses * 10);
        return claimSpecArcadeReward('ORBIT', finalScore);
      }
    };

    const tick = (now) => {
      if (!specGameActive) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      angle += speed * dt;

      ctx.fillStyle = '#090d1f';
      ctx.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2 + 6, rad = 64;
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffe600';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, arcStart, arcStart + arcSpan);
      ctx.stroke();

      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe600';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CATCHES ${catches}/5 · MISSES ${misses}/3`, W / 2, 18);
      specGameRaf = requestAnimationFrame(tick);
    };
    specGameRaf = requestAnimationFrame(tick);
  }
}

$('spec-arcade-canvas')?.addEventListener('pointerdown', (e) => {
  if (!specGameActive || !specTapHandler) return;
  e.preventDefault();
  const rect = e.target.getBoundingClientRect();
  specTapHandler({
    x: ((e.clientX - rect.left) / rect.width) * e.target.width,
    y: ((e.clientY - rect.top) / rect.height) * e.target.height
  });
});

$('btn-spec-arcade-start')?.addEventListener('click', startSpecFlashGame);

$('bet-wager-row').querySelectorAll('.wager-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedWager = Number(btn.dataset.wager);
    $('bet-wager-row').querySelectorAll('.wager-chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

function placeBet(kind) {
  $('bet-error').textContent = '';
  socket.emit('spectator:bet', { kind, targetId: selectedBetPilot, amount: selectedWager }, (res) => {
    if (!res?.ok) {
      $('bet-error').textContent = res?.error || 'Bet failed.';
      return;
    }
    myCredits = res.credits;
    myShowdownBet = res.showdownBet;
    myStarBet = res.starBet;
    renderSpectatorWallet();
    showToast(`🎟️ Bet Locked! ${selectedWager} 🪙 (3× payout!)`);
  });
}

$('btn-bet-showdown').addEventListener('click', () => placeBet('SHOWDOWN'));
$('btn-bet-star').addEventListener('click', () => placeBet('STAR'));

document.querySelectorAll('.chaos-power-btn[data-power]').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('chaos-error').textContent = '';
    const power = btn.dataset.power;
    socket.emit('spectator:chaos', { power, targetId: selectedChaosPilot }, (res) => {
      if (!res?.ok) {
        $('chaos-error').textContent = res?.error || 'Could not deploy Crowd Chaos.';
        return;
      }
      myCredits = res.credits;
      renderSpectatorWallet();
      showToast(`😈 Crowd Chaos [${power}] unleashed on TV!`);
    });
  });
});

document.querySelectorAll('[data-crowd-hype]').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('chaos-error').textContent = '';
    socket.emit('spectator:chaos', { power: 'HYPE', targetId: selectedChaosPilot, emoji: btn.dataset.crowdHype }, (res) => {
      if (!res?.ok) {
        $('chaos-error').textContent = res?.error || 'Need 5 🪙.';
        return;
      }
      myCredits = res.credits;
      renderSpectatorWallet();
      showToast(`📣 Sent ${btn.dataset.crowdHype} to TV!`);
    });
  });
});

// ==================== SOCKET LISTENERS ====================
socket.on('couch:tv_state', (state) => updateFromTvState(state));

socket.on('spectator:wallet', ({ credits, showdownBet, starBet, toast }) => {
  myCredits = credits;
  myShowdownBet = showdownBet;
  myStarBet = starBet;
  renderSpectatorWallet();
  if (toast) showToast(toast);
});

socket.on('couch:crowd_update', ({ crowd }) => {
  if (role === 'spectator') renderCrowdLeaderboard(crowd);
});

let currentPollOptions = [];
function renderPollCard(options, counts = {}) {
  currentPollOptions = options;
  const card = $('spec-poll-card');
  if (!options || options.length === 0) {
    card.classList.add('hidden');
    return;
  }
  card.classList.remove('hidden');
  $('spec-poll-options').innerHTML = options
    .map(
      (o) => `
    <button class="btn btn-ghost" style="display:flex; justify-content:space-between; padding:11px 12px; font-size:13px;" data-vote-id="${o.id}">
      <span>${o.icon} ${o.title}</span>
      <span style="color:var(--gold);">${counts[o.id] || 0} votes</span>
    </button>`
    )
    .join('');
  $('spec-poll-options').querySelectorAll('[data-vote-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      socket.emit('spectator:vote', { gameId: btn.dataset.voteId });
    });
  });
}

socket.on('couch:poll_open', ({ options, counts }) => {
  if (role === 'spectator') {
    showToast('🗳️ Vote now for the next Mini-Game (+5 🪙)!');
    renderPollCard(options, counts);
  }
});

socket.on('couch:poll_update', ({ counts }) => {
  if (role === 'spectator' && currentPollOptions.length) {
    renderPollCard(currentPollOptions, counts);
  }
});

socket.on('couch:poll_closed', () => {
  currentPollOptions = [];
  $('spec-poll-card').classList.add('hidden');
});
