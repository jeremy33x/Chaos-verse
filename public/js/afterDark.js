// Chaos Verse — 🔞 After Dark / Party Night Adult Mode & Session Leaderboard
// Optional Couch/Online Adult Party Layer (Chill / Wild / Unhinged) with MXC 3-Host Roasts!

const SESSION_KEY = 'chaos_verse_party_night_v1';
const MODE_KEY = 'chaos_verse_after_dark_mode_v1';

export const AFTER_DARK_MODES = [
  { id: 'off', label: '🔞 After Dark: OFF', short: 'OFF', color: '#8ea4cc' },
  { id: 'chill', label: '🍻 After Dark: CHILL', short: 'CHILL', color: '#00ff9d' },
  { id: 'wild', label: '🔥 After Dark: WILD', short: 'WILD', color: '#ff00c8' },
  { id: 'unhinged', label: '💀 After Dark: UNHINGED', short: 'UNHINGED', color: '#ff2a54' }
];

const HOSTS = [
  { id: 'vic', name: 'VIC VANDAL', icon: '🎩' },
  { id: 'kenny', name: 'KENNY CHAOS', icon: '⚡' },
  { id: 'guy', name: 'GUY LEDOUCHE', icon: '🕵️' }
];

const PENALTIES = {
  hazard: {
    chill: [
      { action: 'TAKE 1 SIP', roast: 'Stepped straight into a glowing hazard like a blindfolded tourist, {victim}.' },
      { action: 'TAKE 1 SIP', roast: 'Painfully embarrassing footwork there, {victim}. Hydrate the shame away.' }
    ],
    wild: [
      { action: 'TAKE 2 SIPS', roast: '{victim} just ate shit on a neon trap — two big sips for the highlight reel!' },
      { action: '2 SIPS OR COMPLIMENT THE LEADER', roast: 'Either drink up or kiss the #1 player’s ass out loud, {victim}.' }
    ],
    unhinged: [
      { action: 'TAKE 3 SIPS & CONFESS A BAD TEXT', roast: 'Absolute trainwreck, {victim}. Three heavy gulps — Guy LeDouche is watching.' },
      { action: '3 SIPS — NO HANDS FOR 10 SEC', roast: 'Brutal wipeout! Chug three and keep your paws off the controller, {victim}!' }
    ]
  },
  mine: {
    chill: [
      { action: 'TAKE 1 SIP', roast: 'KABOOM! {victim} found somebody’s spicy little surprise.' },
      { action: 'TAKE 2 SIPS', roast: 'Watch where you step, {victim} — that EMP mine had your name written on it.' }
    ],
    wild: [
      { action: 'TAKE 2 BIG SIPS', roast: '{victim} got blown sky-high! Drink up while we scrape you off the ceiling!' },
      { action: '2 SIPS + ROAST THE BOMB PLANTER', roast: 'Whoever dropped that mine owes {victim} an apology… after {victim} drinks two!' }
    ],
    unhinged: [
      { action: 'TAKE 4 SIPS (MINE VICTIM!)', roast: 'OBLITERATED! Four brutal sips, {victim} — Kenny’s laughing so hard he pulled a groin.' },
      { action: 'FINISH HALF YOUR DRINK', roast: 'Direct hit to the ego and the wallet, {victim}. Pour it down!' }
    ]
  },
  duel: {
    chill: [
      { action: 'TAKE 1 SIP', roast: '{winner} just schooled {victim} in front of the whole couch!' },
      { action: 'TAKE 2 SIPS', roast: 'Sit down, {victim}. {winner} owns your soul for the next five minutes.' }
    ],
    wild: [
      { action: 'TAKE 2 SIPS & BOW TO {winner}', roast: 'Public humiliation! {victim} got folded like cheap lawn furniture!' },
      { action: '2 SIPS + {winner} PICKS YOUR NEXT EMOTE', roast: 'Dominated in broad daylight, {victim}. Drink up!' }
    ],
    unhinged: [
      { action: 'TAKE 3 BIG SIPS — TOTAL KO!', roast: '{winner} didn’t just win that duel — they buried {victim} alive!' },
      { action: 'SHOT OR 4 SIPS', roast: 'Absolute slaughter on center stage. Pay the blood toll, {victim}!' }
    ]
  },
  showdown_last: {
    chill: [
      { action: 'DEAD LAST — TAKE 2 SIPS', roast: 'Somebody check {victim}’s controller batteries… or maybe that’s just their skill.' },
      { action: 'DEAD LAST — TAKE 1 SIP & APPLAUD {winner}', roast: 'Clap for {winner} while you sip away dead last, {victim}.' }
    ],
    wild: [
      { action: 'DEAD LAST — TAKE 3 SIPS!', roast: 'Dead friggin’ last, {victim}! Guy LeDouche wants to know how it feels down in the gutter!' },
      { action: 'DEAD LAST — 2 SIPS + GIVE OUT 1 SIP', roast: 'Misery loves company, {victim}. Drink two and drag one rival down with you!' }
    ],
    unhinged: [
      { action: 'DEAD LAST — 4-SECOND CHUG!', roast: 'DFL! Dead. Freaking. Last, {victim}! Four-second waterfall of shame while {winner} laughs!' },
      { action: 'DEAD LAST — {winner} DEALS A DARE OR 4 SIPS', roast: 'Total choke job, {victim}. Bow to {winner}’s mercy!' }
    ]
  },
  star: {
    chill: [
      { action: 'EVERYONE ELSE — 1 SIP TOAST!', roast: '{actor} just grabbed a Chaos Star! Raise your glasses to the rich bastard!' }
    ],
    wild: [
      { action: 'EVERYONE ELSE — 2 SIPS!', roast: '{actor} snagged a Star while the rest of you watched! Two sips for the peasants!' }
    ],
    unhinged: [
      { action: 'EVERYONE ELSE — 3-SECOND WATERFALL!', roast: '{actor} is running away with it! Everybody else chug three seconds right now!' }
    ]
  },
  match_end: {
    chill: [
      { action: 'CHAMPION’S TOAST — {victim} TAKES 2 SIPS!', roast: 'All hail {winner}! And {victim}… enjoy the wooden spoon from dead last.' }
    ],
    wild: [
      { action: 'FINAL VERDICT — {victim} TAKES 4 SIPS!', roast: '{winner} takes the crown! {victim} finished dead last — drink up and demand a rematch!' }
    ],
    unhinged: [
      { action: 'FINISH YOUR DRINK, {victim}!', roast: '{winner} is your supreme overlord! {victim} finishes their glass before Round 1 of the rematch!' }
    ]
  }
};

export function loadAfterDarkMode() {
  try {
    if (typeof localStorage === 'undefined') return 'off';
    const v = localStorage.getItem(MODE_KEY);
    return AFTER_DARK_MODES.some((m) => m.id === v) ? v : 'off';
  } catch {
    return 'off';
  }
}

export function saveAfterDarkMode(modeId) {
  const clean = AFTER_DARK_MODES.some((m) => m.id === modeId) ? modeId : 'off';
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(MODE_KEY, clean);
  } catch { /* ignore */ }
  return clean;
}

export function getAfterDarkMeta(modeId) {
  return AFTER_DARK_MODES.find((m) => m.id === modeId) || AFTER_DARK_MODES[0];
}

export function pickAfterDarkPrompt(eventType, modeId, { actor = null, winner = null, victim = null } = {}) {
  if (!modeId || modeId === 'off') return null;
  const table = PENALTIES[eventType]?.[modeId];
  if (!table || table.length === 0) return null;
  const pick = table[Math.floor(Math.random() * table.length)];
  const host = HOSTS[Math.floor(Math.random() * HOSTS.length)];
  const aName = actor?.name || 'CHAMP';
  const wName = winner?.name || 'THE WINNER';
  const vName = victim?.name || 'LOSER';
  const fill = (s) =>
    String(s)
      .replace(/\{actor\}/g, aName)
      .replace(/\{winner\}/g, wName)
      .replace(/\{victim\}/g, vName);

  const targetName = eventType === 'star' ? `EVERYONE EXCEPT ${aName}` : vName;
  return {
    eventType,
    modeId,
    host,
    targetName,
    victimName: victim?.name || null,
    victimHex: victim?.hex || actor?.hex || '#ff00c8',
    action: fill(pick.action),
    roast: fill(pick.roast)
  };
}

// ==================== PARTY NIGHT SESSION LEADERBOARD ====================
function defaultSession() {
  return {
    startedAt: Date.now(),
    matches: 0,
    players: {} // key = UPPERCASE name -> { name, hex, wins, stars, showdowns, penalties, games }
  };
}

export function loadPartySession() {
  try {
    if (typeof sessionStorage === 'undefined') return defaultSession();
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return defaultSession();
    const parsed = JSON.parse(raw);
    return { ...defaultSession(), ...parsed, players: parsed.players || {} };
  } catch {
    return defaultSession();
  }
}

export function savePartySession(session) {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch { /* ignore */ }
}

export function resetPartySession() {
  const fresh = defaultSession();
  savePartySession(fresh);
  return fresh;
}

export function recordSessionPenalty(playerName, hex = '#ff00c8', count = 1) {
  if (!playerName) return loadPartySession();
  const s = loadPartySession();
  const key = String(playerName).trim().toUpperCase();
  if (!s.players[key]) {
    s.players[key] = { name: key, hex, wins: 0, stars: 0, showdowns: 0, penalties: 0, games: 0 };
  }
  s.players[key].penalties += count;
  if (hex) s.players[key].hex = hex;
  savePartySession(s);
  return s;
}

export function recordSessionMatch(standings = []) {
  if (!Array.isArray(standings) || standings.length === 0) return loadPartySession();
  const s = loadPartySession();
  s.matches += 1;
  standings.forEach((p, idx) => {
    const key = String(p.name || `PILOT ${idx + 1}`).trim().toUpperCase();
    if (!s.players[key]) {
      s.players[key] = { name: key, hex: p.hex || '#00e5ff', wins: 0, stars: 0, showdowns: 0, penalties: 0, games: 0 };
    }
    const rec = s.players[key];
    rec.hex = p.hex || rec.hex;
    rec.games += 1;
    if (idx === 0) rec.wins += 1;
    rec.stars += p.stars || 0;
    rec.showdowns += p.stats?.minigameWins || p.wins || 0;
  });
  savePartySession(s);
  return s;
}

export function getSortedSessionStandings(session = null) {
  const s = session || loadPartySession();
  return Object.values(s.players || {}).sort(
    (a, b) => b.wins - a.wins || b.stars - a.stars || b.showdowns - a.showdowns || a.penalties - b.penalties
  );
}
