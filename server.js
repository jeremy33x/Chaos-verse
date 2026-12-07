const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingInterval: 20000,
  pingTimeout: 20000
});

// Log incoming LAN/mobile page loads for easy troubleshooting
app.use((req, res, next) => {
  if (req.path === '/' || req.path === '/mobile.html') {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    if (ip && !String(ip).includes('127.0.0.1') && !String(ip).includes('::1')) {
      console.log(`[Chaos Verse] Device request ${req.path} from ${ip}`);
    }
  }
  next();
});

// Serve static frontend files and local Three.js ES modules + postprocessing addons (zero CDN dependency)
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three', 'build')));
app.use('/vendor/three-addons', express.static(path.join(__dirname, 'node_modules', 'three', 'examples', 'jsm')));

function isVpnOrVirtualIp(ifaceName, ip) {
  if (/^(utun|tun|tap|wg|tailscale|ppp|docker|veth|br-)/i.test(ifaceName)) return true;
  // CGNAT 100.64.0.0/10 commonly used by VPN/Tailscale tunnels
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) return true;
  return false;
}

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const preferred = [];
  const fallback = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        if (isVpnOrVirtualIp(name, net.address)) fallback.push(net.address);
        else preferred.push(net.address);
      }
    }
  }
  return [...preferred, ...fallback];
}

const PORT = process.env.PORT || 3000;

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, rooms: rooms.size });
});

app.get('/api/server-info', (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const isLocalHost = !host || /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(host);

  if (!isLocalHost) {
    // Cloud / public HTTPS hosting (Render, Fly.io, Railway, custom domain)
    res.json({
      cloud: true,
      lanIp: host,
      port: PORT,
      baseUrl: `${proto}://${host}`
    });
    return;
  }

  const lans = getLanAddresses();
  const lanIp = lans[0] || 'localhost';
  res.json({
    cloud: false,
    lanIp,
    port: PORT,
    baseUrl: `http://${lanIp}:${PORT}`
  });
});

const rooms = new Map();
const VALID_BOARDS = [
  'TROPICAL_LAGOON',
  'FROST_SUMMIT',
  'VOLCANO_KEEP',
  'SKY_TEMPLE',
  'HAUNTED_MANOR',
  'CANDY_CIRCUIT',
  'CYBER_METRO',
  'CLASSIC_V1'
];

const SLOT_COLORS = [
  { color: 0xff2a54, hex: '#ff2a54', shape: 'valkyrie', fallbackName: 'NOVA' },
  { color: 0x00e5ff, hex: '#00e5ff', shape: 'sentinel', fallbackName: 'CYBER-X' },
  { color: 0xffe600, hex: '#ffe600', shape: 'striker', fallbackName: 'VOLT' },
  { color: 0xbd00ff, hex: '#bd00ff', shape: 'phantom', fallbackName: 'VEX' }
];

const CROWD_COSTS = {
  HYPE: 5,
  BLESS: 20,
  MINE: 25,
  VAULT: 25,
  CACHE: 30,
  HEX: 35
};

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function serializeCrowd(room) {
  const spectators = [...room.spectators.values()]
    .map((s) => ({
      socketId: s.socketId,
      name: s.name,
      credits: s.credits,
      showdownBet: s.showdownBet,
      starBet: s.starBet
    }))
    .sort((a, b) => b.credits - a.credits);

  const controllers = [];
  room.phoneControllers.forEach((ctrl, slot) => {
    controllers.push({ slot, name: ctrl.name, socketId: ctrl.socketId });
  });

  return {
    code: room.code,
    spectatorCount: spectators.length,
    controllerCount: controllers.length,
    spectators,
    controllers
  };
}

function serializeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    maxRounds: room.maxRounds,
    boardId: room.boardId,
    boardSize: room.boardSize || 'standard',
    teamMode: Boolean(room.teamMode),
    turnTimerSec: Number(room.turnTimerSec) || 0,
    mutators: { ...(room.mutators || {}) },
    started: room.started,
    couchMode: Boolean(room.couchMode),
    isPublic: Boolean(room.isPublic),
    members: room.members.map((m) => ({
      socketId: m.socketId,
      name: m.name,
      slot: m.slot,
      auraId: m.auraId || 'DEFAULT',
      hat: m.hat || 'NONE',
      shape: m.shape || SLOT_COLORS[m.slot].shape,
      hex: SLOT_COLORS[m.slot].hex
    })),
    crowd: serializeCrowd(room)
  };
}

function serializePublicRooms() {
  const list = [];
  rooms.forEach((room) => {
    if (!room.isPublic || room.couchMode || room.started) return;
    if (room.members.length <= 0 || room.members.length >= 4) return;
    const host = room.members.find((m) => m.socketId === room.hostId) || room.members[0];
    list.push({
      code: room.code,
      hostName: host ? host.name : 'HOST',
      hostHex: host ? SLOT_COLORS[host.slot].hex : '#00e5ff',
      boardId: room.boardId,
      boardSize: room.boardSize || 'standard',
      maxRounds: room.maxRounds,
      teamMode: Boolean(room.teamMode),
      turnTimerSec: Number(room.turnTimerSec) || 0,
      memberCount: room.members.length,
      maxPlayers: 4,
      createdAt: room.createdAt || 0
    });
  });
  list.sort((a, b) => b.createdAt - a.createdAt);
  return list.slice(0, 20);
}

function broadcastPublicRooms() {
  io.emit('rooms:public_list', serializePublicRooms());
}

app.get('/api/public-rooms', (req, res) => {
  res.json({ rooms: serializePublicRooms() });
});

function createRoomObject({ code, hostId, maxRounds, boardId, couchMode = false, isPublic = false, firstMember = null }) {
  return {
    code,
    hostId,
    maxRounds: [5, 10, 15].includes(Number(maxRounds)) ? Number(maxRounds) : 10,
    boardId: VALID_BOARDS.includes(boardId) ? boardId : 'TROPICAL_LAGOON',
    boardSize: 'standard',
    teamMode: false,
    turnTimerSec: 0,
    mutators: { highRoller: false, alwaysDual: false, cheapStars: false, chaosFrenzy: false, phantomFever: false, jackpotRush: false },
    started: false,
    couchMode,
    isPublic: !couchMode && Boolean(isPublic),
    createdAt: Date.now(),
    members: firstMember ? [firstMember] : [],
    disconnectedSeats: new Map(), // token -> { slot, name, auraId, hat, disconnectedAt }
    cleanupTimer: null,
    phoneControllers: new Map(), // slot -> { socketId, name }
    spectators: new Map(),       // socketId -> { socketId, name, credits, showdownBet, starBet, lastChaosAt }
    activePoll: null,            // { options: [...], votes: Map<socketId, gameId> }
    lastTvState: null
  };
}

io.on('connection', (socket) => {
  console.log('[Chaos Verse] Client connected:', socket.id);

  // ==================== COUCH / TV QR HOST ROOM ====================
  socket.on('couch:ensure', ({ boardId }, cb) => {
    // Reuse existing room if this host already has one
    const existingCode = socket.data.roomCode;
    if (existingCode && rooms.has(existingCode)) {
      const existing = rooms.get(existingCode);
      if (cb) cb({ ok: true, room: serializeRoom(existing) });
      return;
    }
    const code = generateRoomCode();
    const room = createRoomObject({
      code,
      hostId: socket.id,
      maxRounds: 10,
      boardId: boardId || 'TROPICAL_LAGOON',
      couchMode: true
    });
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.role = 'host';
    if (cb) cb({ ok: true, room: serializeRoom(room) });
  });

  socket.on('couch:tv_state', (tvState) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id) return;
    room.lastTvState = tvState;
    room.started = tvState.phase !== 'IDLE' && tvState.phase !== 'GAME_OVER';
    socket.to(code).emit('couch:tv_state', tvState);
  });

  socket.on('couch:event_outcome', ({ kind, winnerId, winnerName }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id) return;

    const payouts = [];
    room.spectators.forEach((spec) => {
      if (kind === 'NEW_ROUND') {
        spec.credits += 10;
        io.to(spec.socketId).emit('spectator:wallet', {
          credits: spec.credits,
          showdownBet: spec.showdownBet,
          starBet: spec.starBet,
          toast: '+10 🪙 Round Allowance!'
        });
      } else if (kind === 'SHOWDOWN_WIN' && spec.showdownBet) {
        const bet = spec.showdownBet;
        spec.showdownBet = null;
        if (bet.targetId === winnerId) {
          const prize = bet.amount * 3;
          spec.credits += prize;
          payouts.push({ name: spec.name, prize });
          io.to(spec.socketId).emit('spectator:wallet', {
            credits: spec.credits,
            showdownBet: null,
            starBet: spec.starBet,
            toast: `🎉 WON SHOWDOWN BET! +${prize} 🪙 (${winnerName} won!)`
          });
        } else {
          io.to(spec.socketId).emit('spectator:wallet', {
            credits: spec.credits,
            showdownBet: null,
            starBet: spec.starBet,
            toast: `Showdown bet missed (${winnerName} won).`
          });
        }
      } else if (kind === 'STAR_WIN' && spec.starBet) {
        const bet = spec.starBet;
        spec.starBet = null;
        if (bet.targetId === winnerId) {
          const prize = bet.amount * 3;
          spec.credits += prize;
          payouts.push({ name: spec.name, prize });
          io.to(spec.socketId).emit('spectator:wallet', {
            credits: spec.credits,
            showdownBet: spec.showdownBet,
            starBet: null,
            toast: `⭐ WON STAR BET! +${prize} 🪙 (${winnerName} claimed it!)`
          });
        } else {
          io.to(spec.socketId).emit('spectator:wallet', {
            credits: spec.credits,
            showdownBet: spec.showdownBet,
            starBet: null,
            toast: `Star bet missed (${winnerName} claimed it).`
          });
        }
      }
    });

    io.to(code).emit('couch:crowd_update', {
      crowd: serializeCrowd(room),
      payouts,
      kind
    });
  });

  // ==================== MOBILE PHONE CONTROLLER & CROWD SPECTATOR ====================
  socket.on('mobile:inspect', ({ code }, cb) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      if (cb) cb({ ok: false, error: `Room "${cleanCode}" not found.` });
      return;
    }

    const takenSlots = new Set([
      ...room.members.map((m) => m.slot),
      ...room.phoneControllers.keys()
    ]);
    const openSlots = [0, 1, 2, 3].filter((s) => !takenSlots.has(s));

    if (cb) {
      cb({
        ok: true,
        code: room.code,
        started: room.started,
        couchMode: room.couchMode,
        openSlots,
        canPlayController: room.couchMode && openSlots.length > 0,
        spectatorCount: room.spectators.size,
        tvState: room.lastTvState
      });
    }
  });

  socket.on('mobile:join_controller', ({ code, name, preferredSlot }, cb) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      if (cb) cb({ ok: false, error: 'Room not found.' });
      return;
    }

    const takenSlots = new Set([
      ...room.members.map((m) => m.slot),
      ...room.phoneControllers.keys()
    ]);
    let slot = Number.isInteger(preferredSlot) && !takenSlots.has(preferredSlot)
      ? preferredSlot
      : [0, 1, 2, 3].find((s) => !takenSlots.has(s));

    if (slot == null) {
      if (cb) cb({ ok: false, full: true, error: 'All 4 Pilot seats are full! Join as a Crowd Spectator instead!' });
      return;
    }

    const cleanName = (name || SLOT_COLORS[slot].fallbackName).trim().slice(0, 12).toUpperCase() || SLOT_COLORS[slot].fallbackName;
    room.phoneControllers.set(slot, { socketId: socket.id, name: cleanName });
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;
    socket.data.role = 'controller';
    socket.data.slot = slot;

    io.to(room.hostId).emit('couch:controller_joined', { slot, name: cleanName, socketId: socket.id });
    io.to(cleanCode).emit('couch:crowd_update', { crowd: serializeCrowd(room) });

    if (cb) {
      cb({
        ok: true,
        role: 'controller',
        slot,
        name: cleanName,
        hex: SLOT_COLORS[slot].hex,
        tvState: room.lastTvState
      });
    }
  });

  socket.on('mobile:control', (payload) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || socket.data.role !== 'controller') return;
    io.to(room.hostId).emit('couch:control', {
      ...payload,
      slot: socket.data.slot,
      senderId: socket.id
    });
  });

  socket.on('mobile:mg_input', (payload) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || socket.data.role !== 'controller') return;
    io.to(room.hostId).emit('couch:mg_input', {
      ...payload,
      slot: socket.data.slot
    });
  });

  // Live Crowd Voting Poll for Next Arcade Mini-Game!
  socket.on('couch:start_poll', ({ options }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || !Array.isArray(options)) return;
    room.activePoll = { options, votes: new Map() };
    io.to(code).emit('couch:poll_open', { options, counts: {} });
  });

  socket.on('spectator:vote', ({ gameId }, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.activePoll || socket.data.role !== 'spectator') return;
    const spec = room.spectators.get(socket.id);
    if (!spec) return;
    const firstVote = !room.activePoll.votes.has(socket.id);
    room.activePoll.votes.set(socket.id, gameId);
    if (firstVote) {
      spec.credits += 5; // +5 🪙 participation bonus for voting!
      io.to(spec.socketId).emit('spectator:wallet', {
        credits: spec.credits,
        showdownBet: spec.showdownBet,
        starBet: spec.starBet,
        toast: '🗳️ Vote locked! +5 🪙 Crowd Bonus!'
      });
    }
    const counts = {};
    room.activePoll.votes.forEach((gid) => { counts[gid] = (counts[gid] || 0) + 1; });
    io.to(code).emit('couch:poll_update', { counts });
    io.to(code).emit('couch:crowd_update', { crowd: serializeCrowd(room) });
    if (cb) cb({ ok: true, counts, credits: spec.credits });
  });

  socket.on('couch:close_poll', (cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || !room.activePoll) {
      if (cb) cb({ winnerId: null });
      return;
    }
    const counts = {};
    room.activePoll.votes.forEach((gid) => { counts[gid] = (counts[gid] || 0) + 1; });
    let winnerId = room.activePoll.options[0]?.id || null;
    let best = -1;
    room.activePoll.options.forEach((opt) => {
      const c = counts[opt.id] || 0;
      if (c > best) { best = c; winnerId = opt.id; }
    });
    room.activePoll = null;
    io.to(code).emit('couch:poll_closed', { winnerId, counts });
    if (cb) cb({ winnerId, counts });
  });

  socket.on('mobile:join_spectator', ({ code, name }, cb) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      if (cb) cb({ ok: false, error: 'Room not found.' });
      return;
    }

    const cleanName = (name || 'VIP FAN').trim().slice(0, 12).toUpperCase() || 'VIP FAN';
    const spec = {
      socketId: socket.id,
      name: cleanName,
      credits: 100,
      showdownBet: null,
      starBet: null,
      lastChaosAt: 0
    };
    room.spectators.set(socket.id, spec);
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;
    socket.data.role = 'spectator';

    io.to(cleanCode).emit('couch:crowd_update', { crowd: serializeCrowd(room) });
    if (cb) {
      cb({
        ok: true,
        role: 'spectator',
        name: cleanName,
        credits: spec.credits,
        tvState: room.lastTvState,
        crowd: serializeCrowd(room)
      });
    }
  });

  socket.on('spectator:bet', ({ kind, targetId, amount }, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || socket.data.role !== 'spectator') return;
    const spec = room.spectators.get(socket.id);
    if (!spec) return;

    const wager = Number(amount);
    const tid = Number(targetId);
    if (![10, 25, 50, 100].includes(wager) || ![0, 1, 2, 3].includes(tid)) {
      if (cb) cb({ ok: false, error: 'Invalid wager or pilot.' });
      return;
    }

    const betField = kind === 'STAR' ? 'starBet' : 'showdownBet';
    if (spec[betField]) {
      if (cb) cb({ ok: false, error: `You already have an active ${kind === 'STAR' ? 'Star' : 'Showdown'} bet!` });
      return;
    }
    if (spec.credits < wager) {
      if (cb) cb({ ok: false, error: 'Not enough Crowd Credits!' });
      return;
    }

    spec.credits -= wager;
    spec[betField] = { targetId: tid, amount: wager };

    io.to(code).emit('couch:crowd_update', { crowd: serializeCrowd(room) });
    if (cb) {
      cb({
        ok: true,
        credits: spec.credits,
        showdownBet: spec.showdownBet,
        starBet: spec.starBet
      });
    }
  });

  socket.on('spectator:chaos', ({ power, targetId, emoji }, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || socket.data.role !== 'spectator') return;
    const spec = room.spectators.get(socket.id);
    if (!spec) return;

    const cost = CROWD_COSTS[power];
    if (!cost) {
      if (cb) cb({ ok: false, error: 'Unknown Crowd Chaos power.' });
      return;
    }
    if (spec.credits < cost) {
      if (cb) cb({ ok: false, error: `Need ${cost} 🪙 Crowd Credits.` });
      return;
    }

    const now = Date.now();
    const cooldownMs = power === 'HYPE' ? 2000 : 6000;
    if (now - spec.lastChaosAt < cooldownMs) {
      const wait = Math.ceil((cooldownMs - (now - spec.lastChaosAt)) / 1000);
      if (cb) cb({ ok: false, error: `Cooldown: wait ${wait}s before next chaos drop!` });
      return;
    }

    spec.credits -= cost;
    spec.lastChaosAt = now;

    // Broadcast Crowd Chaos directly to the live 3D game(s) in the room!
    io.to(code).emit('couch:crowd_chaos', {
      power,
      targetId: Number.isInteger(Number(targetId)) ? Number(targetId) : 0,
      emoji: emoji || '🔥',
      spectatorName: spec.name
    });
    io.to(code).emit('couch:crowd_update', { crowd: serializeCrowd(room) });

    if (cb) {
      cb({
        ok: true,
        credits: spec.credits,
        cooldownMs
      });
    }
  });

  // Spectator Side-Hustle Flash Mini-Games (earn extra Crowd Coins while watching!)
  socket.on('spectator:arcade_reward', ({ gameId, score }, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || socket.data.role !== 'spectator') return;
    const spec = room.spectators.get(socket.id);
    if (!spec) return;

    const now = Date.now();
    const cooldownMs = 7000;
    if (spec.lastArcadeAt && now - spec.lastArcadeAt < cooldownMs) {
      const wait = Math.ceil((cooldownMs - (now - spec.lastArcadeAt)) / 1000);
      if (cb) cb({ ok: false, error: `Cooldown: play again in ${wait}s!` });
      return;
    }

    const cleanScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    const earned = Math.max(5, Math.min(30, Math.round(cleanScore * 0.3)));
    spec.credits += earned;
    spec.lastArcadeAt = now;

    io.to(code).emit('couch:crowd_update', { crowd: serializeCrowd(room) });
    if (cb) {
      cb({
        ok: true,
        earned,
        credits: spec.credits,
        gameId
      });
    }
  });

  // ==================== STANDARD ONLINE ROOMS ====================
  const VALID_HATS = ['NONE', 'CROWN', 'COWBOY', 'PARTY', 'PIRATE', 'SHADES', 'VIKING', 'TOPHAT', 'WIZARD', 'HALO', 'SAMURAI', 'HEADPHONES'];
  const VALID_SHAPES = ['valkyrie', 'sentinel', 'striker', 'phantom', 'classic_cube', 'titan', 'astro', 'jester', 'samurai', 'mage', 'rex', 'overlord'];
  const DEFAULT_SLOT_HATS = ['CROWN', 'SHADES', 'COWBOY', 'TOPHAT'];

  const reclaimOnlineSeat = (room, token, cleanName, cb) => {
    const cleanToken = String(token || '').trim();
    const reserved = cleanToken ? room.disconnectedSeats.get(cleanToken) : null;
    if (!reserved) return false;

    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }
    room.disconnectedSeats.delete(cleanToken);
    // Remove any duplicate member occupying this slot
    room.members = room.members.filter((m) => m.slot !== reserved.slot && m.socketId !== socket.id);
    const restoredName = reserved.name || cleanName || SLOT_COLORS[reserved.slot].fallbackName;
    room.members.push({
      socketId: socket.id,
      name: restoredName,
      slot: reserved.slot,
      auraId: reserved.auraId || 'DEFAULT',
      hat: reserved.hat || DEFAULT_SLOT_HATS[reserved.slot] || 'NONE',
      shape: reserved.shape || VALID_SHAPES[reserved.slot] || 'valkyrie',
      token: cleanToken
    });
    if (!room.members.some((m) => m.socketId === room.hostId)) {
      room.hostId = socket.id;
    }
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.data.role = room.hostId === socket.id ? 'host' : 'member';
    socket.data.token = cleanToken;

    const snapshot = serializeRoom(room);
    if (room.started) {
      io.to(room.code).emit('room:player_rejoined', {
        slot: reserved.slot,
        name: restoredName,
        socketId: socket.id,
        hostId: room.hostId
      });
      // Request live state snapshot from current Host to hydrate this rejoining client!
      if (room.hostId !== socket.id) {
        io.to(room.hostId).emit('room:request_sync', {
          targetSocketId: socket.id,
          slot: reserved.slot,
          name: restoredName
        });
      }
      if (cb) cb({ ok: true, rejoined: true, started: true, slot: reserved.slot, room: snapshot });
    } else {
      io.to(room.code).emit('room:update', snapshot);
      if (cb) cb({ ok: true, rejoined: true, started: false, slot: reserved.slot, room: snapshot });
    }
    return true;
  };

  socket.on('rooms:list_public', (cb) => {
    if (cb) cb({ ok: true, rooms: serializePublicRooms() });
  });

  socket.on('room:create', ({ name, maxRounds, boardId, auraId, hat, token, isPublic = true }, cb) => {
    // Clean up any auto-created couch room first
    if (socket.data.roomCode && rooms.has(socket.data.roomCode)) {
      const prev = rooms.get(socket.data.roomCode);
      if (prev.couchMode && prev.hostId === socket.id) rooms.delete(socket.data.roomCode);
      socket.leave(socket.data.roomCode);
    }

    const code = generateRoomCode();
    const cleanName = (name || 'NOVA').trim().slice(0, 12).toUpperCase() || 'NOVA';
    const cleanHat = VALID_HATS.includes(hat) ? hat : DEFAULT_SLOT_HATS[0];
    const cleanToken = String(token || socket.id).slice(0, 48);
    const room = createRoomObject({
      code,
      hostId: socket.id,
      maxRounds,
      boardId,
      couchMode: false,
      isPublic: isPublic !== false,
      firstMember: { socketId: socket.id, name: cleanName, slot: 0, auraId: auraId || 'DEFAULT', hat: cleanHat, token: cleanToken }
    });
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.role = 'host';
    socket.data.token = cleanToken;
    if (room.isPublic) broadcastPublicRooms();
    if (cb) cb({ ok: true, room: serializeRoom(room) });
  });

  socket.on('room:join', ({ code, name, auraId, hat, token }, cb) => {
    const cleanCode = (code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      if (cb) cb({ ok: false, error: `Room "${cleanCode}" not found.` });
      return;
    }
    const cleanToken = String(token || socket.id).slice(0, 48);
    // Seamless Mid-Match Reconnect if this player's token holds a disconnected seat!
    if (reclaimOnlineSeat(room, cleanToken, name, cb)) return;

    if (room.started) {
      if (cb) cb({ ok: false, error: 'Match already launched — scan QR to join as Spectator!' });
      return;
    }
    if (room.members.length >= 4) {
      if (cb) cb({ ok: false, error: 'Room is full (4/4) — scan QR to join as Spectator!' });
      return;
    }

    const usedSlots = new Set(room.members.map((m) => m.slot));
    const slot = [0, 1, 2, 3].find((s) => !usedSlots.has(s));
    const fallback = SLOT_COLORS[slot].fallbackName;
    const cleanName = (name || fallback).trim().slice(0, 12).toUpperCase() || fallback;
    const cleanHat = VALID_HATS.includes(hat) ? hat : (DEFAULT_SLOT_HATS[slot] || 'NONE');

    room.members.push({ socketId: socket.id, name: cleanName, slot, auraId: auraId || 'DEFAULT', hat: cleanHat, token: cleanToken });
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;
    socket.data.role = 'member';
    socket.data.token = cleanToken;

    const snapshot = serializeRoom(room);
    io.to(cleanCode).emit('room:update', snapshot);
    io.to(cleanCode).emit('room:chat', {
      sender: 'SYSTEM',
      hex: '#00e5ff',
      text: `${cleanName} docked into the lobby.`
    });
    if (room.isPublic) broadcastPublicRooms();
    if (cb) cb({ ok: true, room: snapshot });
  });

  socket.on('room:rejoin', ({ code, token, name }, cb) => {
    const cleanCode = (code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      if (cb) cb({ ok: false, error: `Room "${cleanCode}" no longer exists.` });
      return;
    }
    if (reclaimOnlineSeat(room, token, name, cb)) return;
    if (cb) cb({ ok: false, error: 'No reserved seat found in this room.' });
  });

  socket.on('room:send_sync', ({ targetSocketId, snapshot }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || !targetSocketId || !snapshot) return;
    io.to(targetSocketId).emit('room:sync_state', {
      code: room.code,
      hostId: room.hostId,
      turnTimerSec: Number(room.turnTimerSec) || 0,
      room: serializeRoom(room),
      snapshot
    });
  });

  socket.on('room:set_hat', ({ hat }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.started || !VALID_HATS.includes(hat)) return;
    const member = room.members.find((m) => m.socketId === socket.id);
    if (!member) return;
    member.hat = hat;
    io.to(code).emit('room:update', serializeRoom(room));
  });

  socket.on('room:set_shape', ({ shape }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.started || !VALID_SHAPES.includes(shape)) return;
    const member = room.members.find((m) => m.socketId === socket.id);
    if (!member) return;
    member.shape = shape;
    io.to(code).emit('room:update', serializeRoom(room));
  });

  socket.on('room:set_visibility', ({ isPublic }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || room.started || room.couchMode) return;
    room.isPublic = Boolean(isPublic);
    io.to(code).emit('room:update', serializeRoom(room));
    broadcastPublicRooms();
  });

  socket.on('room:set_rounds', ({ maxRounds }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || room.started) return;
    if ([5, 8, 10, 12, 15].includes(Number(maxRounds))) {
      room.maxRounds = Number(maxRounds);
      io.to(code).emit('room:update', serializeRoom(room));
      if (room.isPublic) broadcastPublicRooms();
    }
  });

  socket.on('room:set_board', ({ boardId }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || room.started) return;
    if (VALID_BOARDS.includes(boardId)) {
      room.boardId = boardId;
      io.to(code).emit('room:update', serializeRoom(room));
      if (room.isPublic) broadcastPublicRooms();
    }
  });

  socket.on('room:set_rules', ({ teamMode, mutators, boardSize, maxRounds, turnTimerSec }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || room.started) return;
    if (typeof teamMode === 'boolean') room.teamMode = teamMode;
    if (['compact', 'standard', 'grand'].includes(boardSize)) room.boardSize = boardSize;
    if ([5, 8, 10, 12, 15].includes(Number(maxRounds))) room.maxRounds = Number(maxRounds);
    if ([0, 25, 45].includes(Number(turnTimerSec))) room.turnTimerSec = Number(turnTimerSec);
    if (mutators && typeof mutators === 'object') {
      room.mutators = {
        highRoller: Boolean(mutators.highRoller),
        alwaysDual: Boolean(mutators.alwaysDual),
        cheapStars: Boolean(mutators.cheapStars),
        chaosFrenzy: Boolean(mutators.chaosFrenzy),
        phantomFever: Boolean(mutators.phantomFever),
        jackpotRush: Boolean(mutators.jackpotRush)
      };
    }
    io.to(code).emit('room:update', serializeRoom(room));
    if (room.isPublic) broadcastPublicRooms();
  });

  socket.on('room:chat', ({ text }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean) return;
    const member = room.members.find((m) => m.socketId === socket.id);
    const spec = room.spectators.get(socket.id);
    const sender = member ? member.name : spec ? `👁️ ${spec.name}` : 'PILOT';
    const hex = member ? SLOT_COLORS[member.slot].hex : '#ffe600';
    io.to(code).emit('room:chat', { sender, hex, text: clean });
  });

  const buildRoomPlayers = (room) =>
    SLOT_COLORS.map((preset, idx) => {
      const member = room.members.find((m) => m.slot === idx);
      return {
        id: idx,
        name: member ? member.name : `${preset.fallbackName} [AI]`,
        color: preset.color,
        hex: preset.hex,
        shape: (member && VALID_SHAPES.includes(member.shape)) ? member.shape : preset.shape,
        auraId: member ? member.auraId : 'DEFAULT',
        hat: member ? (member.hat || DEFAULT_SLOT_HATS[idx]) : (DEFAULT_SLOT_HATS[idx] || 'NONE'),
        isBot: !member,
        socketId: member ? member.socketId : null
      };
    });

  const emitRoomGameStart = (room) => {
    room.started = true;
    room.activePoll = null;
    if (room.isPublic) broadcastPublicRooms();
    const seed = Math.floor(Math.random() * 0x7fffffff) || 1337;
    io.to(room.code).emit('room:game_start', {
      code: room.code,
      hostId: room.hostId,
      seed,
      boardId: room.boardId,
      boardSize: room.boardSize || 'standard',
      maxRounds: room.maxRounds,
      teamMode: Boolean(room.teamMode),
      turnTimerSec: Number(room.turnTimerSec) || 0,
      mutators: { ...(room.mutators || {}) },
      players: buildRoomPlayers(room)
    });
  };

  socket.on('room:start', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || room.started) return;
    emitRoomGameStart(room);
  });

  // In-Room Online Rematch (optionally rotating to a fresh Next World without disbanding the room!)
  socket.on('room:rematch', ({ nextWorld = false } = {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || !room.started) return;
    if (nextWorld) {
      const others = VALID_BOARDS.filter((b) => b !== room.boardId);
      if (others.length > 0) {
        room.boardId = others[Math.floor(Math.random() * others.length)];
      }
      io.to(code).emit('room:update', serializeRoom(room));
    }
    emitRoomGameStart(room);
  });

  // Return everyone in an Online Room cleanly back to the Waiting Lobby (keeping code, names, hats & rules!)
  socket.on('room:return_lobby', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id) return;
    room.started = false;
    room.activePoll = null;
    const snapshot = serializeRoom(room);
    io.to(code).emit('room:returned_lobby', snapshot);
    if (room.isPublic) broadcastPublicRooms();
    io.to(code).emit('room:chat', {
      sender: 'SYSTEM',
      hex: '#00ff9d',
      text: '🏁 Returned to Room Lobby — Host can pick a new World, Rules, or Party Cup!'
    });
  });

  // Online Multiplayer 5/7/10-Game Party Cup (All-Star, 1v3 Boss, 2v2 Co-Op, Battle, etc.)
  const emitRoomCupStart = (room, { count = 5, theme = 'ALL', gameIds = [] } = {}) => {
    if (!Array.isArray(gameIds) || gameIds.length === 0) return;
    room.started = true;
    room.activePoll = null;
    if (room.isPublic) broadcastPublicRooms();
    io.to(room.code).emit('room:cup_start', {
      code: room.code,
      hostId: room.hostId,
      boardId: room.boardId,
      count: [5, 7, 10].includes(Number(count)) ? Number(count) : 5,
      theme: String(theme || 'ALL'),
      gameIds: gameIds.slice(0, 10),
      players: buildRoomPlayers(room)
    });
  };

  socket.on('room:start_cup', (payload = {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || room.started) return;
    emitRoomCupStart(room, payload);
  });

  socket.on('room:rematch_cup', (payload = {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id || !room.started) return;
    emitRoomCupStart(room, payload);
  });

  socket.on('room:cup_score', ({ matchIndex, playerId, score }) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.started) return;
    io.to(code).emit('room:cup_score', {
      matchIndex: Number(matchIndex) || 0,
      playerId: Number(playerId) || 0,
      score: Math.max(0, Math.min(100, Math.round(Number(score) || 0))),
      senderId: socket.id
    });
  });

  socket.on('room:action', (payload) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.started) return;
    if (payload?.type === 'HOST_FF' && socket.id !== room.hostId) return;
    io.to(code).emit('room:action', { ...payload, senderId: socket.id });
  });

  const handleLeave = (explicitLeave = false) => {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    socket.leave(code);
    socket.data.roomCode = null;
    if (!room) return;

    // Phone controller leaving
    if (socket.data.role === 'controller') {
      const slot = socket.data.slot;
      if (room.phoneControllers.get(slot)?.socketId === socket.id) {
        room.phoneControllers.delete(slot);
        io.to(room.hostId).emit('couch:controller_left', { slot });
        io.to(code).emit('couch:crowd_update', { crowd: serializeCrowd(room) });
      }
      return;
    }

    // Spectator leaving
    if (socket.data.role === 'spectator') {
      room.spectators.delete(socket.id);
      io.to(code).emit('couch:crowd_update', { crowd: serializeCrowd(room) });
      return;
    }

    // Online member / host leaving
    const leaving = room.members.find((m) => m.socketId === socket.id);
    room.members = room.members.filter((m) => m.socketId !== socket.id);

    if (room.couchMode && room.hostId === socket.id) {
      rooms.delete(code);
      return;
    }

    // Reserve seat for Mid-Match Reconnect on unintentional drops/refreshes!
    if (!explicitLeave && leaving && leaving.token && room.started) {
      room.disconnectedSeats.set(leaving.token, {
        slot: leaving.slot,
        name: leaving.name,
        auraId: leaving.auraId,
        hat: leaving.hat,
        shape: leaving.shape,
        disconnectedAt: Date.now()
      });
    } else if (explicitLeave && leaving?.token) {
      room.disconnectedSeats.delete(leaving.token);
    }

    if (room.members.length === 0) {
      if (!explicitLeave && room.started && room.disconnectedSeats.size > 0) {
        if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
        room.cleanupTimer = setTimeout(() => {
          const r = rooms.get(code);
          if (r && r.members.length === 0) rooms.delete(code);
        }, 90000);
        return;
      }
      if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
      rooms.delete(code);
      if (room.isPublic) broadcastPublicRooms();
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = room.members[0].socketId;
    }

    if (room.started && leaving) {
      io.to(code).emit('room:player_left', {
        slot: leaving.slot,
        name: leaving.name,
        newHostId: room.hostId
      });
    } else {
      io.to(code).emit('room:update', serializeRoom(room));
      if (room.isPublic) broadcastPublicRooms();
      if (leaving) {
        io.to(code).emit('room:chat', {
          sender: 'SYSTEM',
          hex: '#ff2a54',
          text: `${leaving.name} left the lobby.`
        });
      }
    }
  };

  socket.on('room:leave', () => handleLeave(true));
  socket.on('disconnect', () => {
    console.log('[Chaos Verse] Client disconnected:', socket.id);
    handleLeave(false);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Chaos Verse server live on http://localhost:${PORT}`);
  const lans = getLanAddresses();
  lans.forEach((ip) => console.log(`  LAN (Android / iPhone / Wi-Fi): http://${ip}:${PORT}`));
});
