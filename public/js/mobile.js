// Chaos Verse — Mobile Phone Controller & Crowd Chaos Spectator Client

const $ = (id) => document.getElementById(id);
const socket = window.io({
  transports: ['polling', 'websocket'],
  reconnectionAttempts: 10,
  timeout: 10000
});

socket.on('connect', () => {
  const code = $('input-room-code')?.value?.trim().toUpperCase();
  if (code && code.length === 4 && !role) inspectRoom(code);
});

socket.on('connect_error', (err) => {
  if (!role) {
    $('join-error').textContent = `Cannot reach game server (${err?.message || 'connection failed'}). Check Wi-Fi / VPN.`;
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
    $('top-status-pill').textContent = `📱 Controller · Room ${code}`;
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
    $('top-status-pill').textContent = `👁️ Spectator · Room ${code}`;
    $('spec-name-label').textContent = `👁️ ${res.name}`;
    $('screen-join').classList.add('hidden');
    $('screen-spectator').classList.remove('hidden');
    renderSpectatorWallet();
    renderCrowdLeaderboard(res.crowd);
    if (res.tvState) updateFromTvState(res.tvState);
    else renderSpectatorPilotGrids(DEFAULT_PILOTS);
  });
});

// ==================== LIVE TV STATE UPDATES ====================
function updateFromTvState(state) {
  tvState = state;
  const pilots = state?.players?.length ? state.players : DEFAULT_PILOTS;

  if (role === 'controller') {
    const me = pilots[mySlot] || pilots[0];
    $('ctrl-pilot-name').textContent = me.name;
    $('ctrl-pilot-name').style.color = me.hex;
    $('ctrl-banner').style.setProperty('--pilot-hex', me.hex);
    $('ctrl-stars').textContent = `★ ${me.stars}`;
    $('ctrl-flux').textContent = `⚡ ${me.flux}`;

    const isMyTurn = state.turnIndex === mySlot;
    const rollBtn = $('btn-ctrl-roll');
    const ultBtn = $('btn-ctrl-ult');
    const dynBox = $('ctrl-dynamic-box');
    const itemsBox = $('ctrl-items-box');

    $('ctrl-phase-label').textContent =
      state.phase === 'IDLE'
        ? 'Connected! Ready on TV Lobby.'
        : isMyTurn
        ? `YOUR TURN · Round ${state.round}/${state.maxRounds}`
        : `${state.activePlayerName || 'Rival'}'s Turn · Round ${state.round}/${state.maxRounds}`;

    // Roll button
    rollBtn.disabled = !(isMyTurn && state.phase === 'WAIT_ROLL');
    rollBtn.textContent = isMyTurn && state.phase === 'WAIT_ROLL' ? '🎲 TAP TO ROLL DICE!' : '🎲 WAIT FOR TURN';

    // Ultimate button
    const canUlt = isMyTurn && state.phase === 'WAIT_ROLL' && (me.ultCharge || 0) >= 100;
    ultBtn.classList.toggle('hidden', !canUlt);
    if (canUlt) ultBtn.textContent = `⚡ UNLEASH ${me.ultName || 'ULTIMATE'}!`;

    // Items bar (with inline 1–6 Precision Rig picker on phone!)
    if (isMyTurn && state.phase === 'WAIT_ROLL' && me.items?.length && !state.usedItemThisTurn) {
      itemsBox.innerHTML = me.items
        .map(
          (it, idx) =>
            `<button class="btn btn-ghost" style="padding:10px 6px; font-size:12px;" data-use-idx="${idx}" data-use-id="${it.id}">${it.icon} ${it.name}</button>`
        )
        .join('');
      itemsBox.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => {
          const itemIndex = Number(b.dataset.useIdx);
          if (b.dataset.useId === 'PRECISION_DIE') {
            dynBox.classList.remove('hidden');
            dynBox.innerHTML = `
              <div class="field-label" style="margin-top:0; color:var(--gold); text-align:center;">🎯 PRECISION RIG — PICK ROLL (1–6)</div>
              <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:6px; margin-bottom:8px;">
                ${[1, 2, 3, 4, 5, 6]
                  .map((n) => `<button class="btn btn-gold" style="padding:12px 0; font-size:16px;" data-prec="${n}">${n}</button>`)
                  .join('')}
              </div>`;
            dynBox.querySelectorAll('[data-prec]').forEach((pb) => {
              pb.addEventListener('click', () => {
                socket.emit('mobile:control', { action: 'USE_ITEM', itemIndex, precisionValue: Number(pb.dataset.prec) });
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

    // Dynamic context prompts (Branch / Star / Shop / Duel / Minigame)
    dynBox.innerHTML = '';
    dynBox.classList.add('hidden');

    if (isMyTurn && state.phase === 'WAIT_BRANCH' && state.branchOptions?.length) {
      dynBox.classList.remove('hidden');
      dynBox.innerHTML = `<div class="field-label" style="margin-top:0;">Choose Crossroads Path</div><div class="grid-2">${state.branchOptions
        .map(
          (o) =>
            `<button class="btn btn-ghost" style="border-color:${o.color}; color:${o.color}; font-size:12.5px;" data-branch="${o.targetId}">${o.label}</button>`
        )
        .join('')}</div>`;
      dynBox.querySelectorAll('[data-branch]').forEach((b) => {
        b.addEventListener('click', () =>
          socket.emit('mobile:control', { action: 'BRANCH', targetTileId: Number(b.dataset.branch) })
        );
      });
    } else if (isMyTurn && state.phase === 'WAIT_SHOP' && state.shopItems?.length) {
      dynBox.classList.remove('hidden');
      dynBox.innerHTML = `
        <div class="field-label" style="margin-top:0; color:#00ffea;">🛒 ITEM SHOP (You have ${me.flux}⚡)</div>
        <div class="grid-2" style="margin-bottom:8px;">
          ${state.shopItems
            .map((it) => {
              const canBuy = me.flux >= it.cost;
              return `
                <button class="btn btn-ghost" style="text-align:left; padding:10px; border-color:${it.color}; opacity:${canBuy ? 1 : 0.4};" data-shop-id="${it.id}" ${canBuy ? '' : 'disabled'}>
                  <div style="display:flex; justify-content:space-between; font-size:12.5px; color:${it.color};">
                    <span>${it.icon} ${it.name}</span>
                    <span style="color:var(--gold);">${it.cost}⚡</span>
                  </div>
                  <div style="font-size:10.5px; color:var(--muted); font-weight:600; margin-top:3px; line-height:1.25;">${it.desc}</div>
                </button>`;
            })
            .join('')}
        </div>
        <button class="btn btn-ghost" id="m-shop-skip" style="padding:10px;">Leave Shop</button>`;
      dynBox.querySelectorAll('[data-shop-id]').forEach((b) => {
        b.addEventListener('click', () => {
          socket.emit('mobile:control', { action: 'SHOP', itemId: b.dataset.shopId });
        });
      });
      $('m-shop-skip').addEventListener('click', () => {
        socket.emit('mobile:control', { action: 'SHOP', itemId: null });
      });
    } else if (isMyTurn && state.phase === 'WAIT_STAR') {
      dynBox.classList.remove('hidden');
      dynBox.innerHTML = `<div class="grid-2">
        <button class="btn btn-gold" id="m-buy-star">★ CLAIM STAR (-${state.starCost}⚡)</button>
        <button class="btn btn-ghost" id="m-skip-star">SKIP</button>
      </div>`;
      $('m-buy-star').addEventListener('click', () => socket.emit('mobile:control', { action: 'STAR', buy: true }));
      $('m-skip-star').addEventListener('click', () => socket.emit('mobile:control', { action: 'STAR', buy: false }));
    } else if (state.phase === 'DUEL') {
      dynBox.classList.remove('hidden');
      dynBox.innerHTML = `<button class="btn btn-spectate" style="padding:22px;" id="m-duel-strike">⚔️ STRIKE DUEL!</button>`;
      $('m-duel-strike').addEventListener('pointerdown', () => socket.emit('mobile:control', { action: 'DUEL_STRIKE' }));
    } else if (state.phase === 'MINIGAME') {
      dynBox.classList.remove('hidden');
      dynBox.innerHTML = `
        <div class="field-label" style="margin-top:0; color:var(--gold); text-align:center;">🎮 ANALOG ARCADE PAD (DRAG STICK!)</div>
        <div style="display:flex; align-items:center; justify-content:space-around; gap:12px; margin-bottom:10px;">
          <div id="m-stick-base" style="position:relative; width:126px; height:126px; border-radius:50%; background:rgba(0,229,255,0.1); border:2px solid var(--cyan); touch-action:none;">
            <div id="m-stick-knob" style="position:absolute; left:50%; top:50%; width:46px; height:46px; margin:-23px 0 0 -23px; border-radius:50%; background:var(--cyan); box-shadow:0 0 18px var(--cyan);"></div>
          </div>
          <button class="btn btn-gold" id="m-mg-action" style="flex:1; padding:34px 10px; font-size:15px;">⚡ ACTION<br/><small>DASH / SPRINT</small></button>
        </div>
        <div class="grid-4">
          <button class="btn btn-ghost" data-pad="1" style="padding:10px 0;">A</button>
          <button class="btn btn-ghost" data-pad="2" style="padding:10px 0;">B</button>
          <button class="btn btn-ghost" data-pad="3" style="padding:10px 0;">C</button>
          <button class="btn btn-ghost" data-pad="4" style="padding:10px 0;">D</button>
        </div>`;

      // Smooth 360-degree Touch-Drag Virtual Analog Joystick
      const base = $('m-stick-base');
      const knob = $('m-stick-knob');
      let draggingStick = false;
      const updateStick = (clientX, clientY) => {
        const rect = base.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width / 2 - 18;
        let vx = clientX - cx;
        let vy = clientY - cy;
        const dist = Math.hypot(vx, vy);
        if (dist > maxR) { vx = (vx / dist) * maxR; vy = (vy / dist) * maxR; }
        knob.style.transform = `translate(${vx}px, ${vy}px)`;
        socket.emit('mobile:mg_input', { dx: Number((vx / maxR).toFixed(2)), dy: Number((vy / maxR).toFixed(2)) });
      };
      base.addEventListener('pointerdown', (e) => { e.preventDefault(); draggingStick = true; updateStick(e.clientX, e.clientY); });
      window.addEventListener('pointermove', (e) => { if (draggingStick) updateStick(e.clientX, e.clientY); });
      const resetStick = () => {
        if (!draggingStick) return;
        draggingStick = false;
        knob.style.transform = 'translate(0px, 0px)';
        socket.emit('mobile:mg_input', { dx: 0, dy: 0 });
      };
      window.addEventListener('pointerup', resetStick);
      window.addEventListener('pointercancel', resetStick);

      $('m-mg-action').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        socket.emit('mobile:mg_input', { actionHeld: true, fire: true });
      });
      const releaseAct = () => socket.emit('mobile:mg_input', { actionHeld: false });
      $('m-mg-action').addEventListener('pointerup', releaseAct);
      $('m-mg-action').addEventListener('pointercancel', releaseAct);

      dynBox.querySelectorAll('[data-pad]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          socket.emit('mobile:mg_input', { padKey: btn.dataset.pad });
        });
      });
    }
  } else if (role === 'spectator') {
    $('spec-tv-status').textContent =
      state.phase === 'IDLE'
        ? `Lobby · ${state.boardName || 'Chaos Verse'}`
        : `${state.boardName || 'Match'} · Round ${state.round}/${state.maxRounds}`;
    renderSpectatorPilotGrids(pilots);
  }
}

// Controller action buttons
$('btn-ctrl-roll').addEventListener('click', () => socket.emit('mobile:control', { action: 'ROLL' }));
$('btn-ctrl-ult').addEventListener('click', () => socket.emit('mobile:control', { action: 'ULTIMATE' }));
document.querySelectorAll('.emote-pad-btn[data-emote]').forEach((btn) => {
  btn.addEventListener('click', () => socket.emit('mobile:control', { action: 'EMOTE', emoji: btn.dataset.emote }));
});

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
