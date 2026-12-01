// Chaos Verse v6.0 — Live Tactical Overhead Board Minimap / Radar
import { TILE_TYPES } from './boardData.js';

export class TacticalMinimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(board, state, tileMines, fluxCaches) {
    if (!board || !this.ctx) return;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Compute bounds of current board tiles for crisp auto-framing
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    board.tiles.forEach((t) => {
      if (t.x < minX) minX = t.x;
      if (t.x > maxX) maxX = t.x;
      if (t.z < minZ) minZ = t.z;
      if (t.z > maxZ) maxZ = t.z;
    });

    const pad = 16;
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanZ);
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    const toScreen = (t) => ({
      x: W / 2 + (t.x - cx) * scale,
      y: H / 2 + (t.z - cz) * scale
    });

    // 1. Softly draw sculpted biome landmasses so every world's silhouette pops on the radar!
    if (Array.isArray(board.landmasses)) {
      board.landmasses.forEach((lm) => {
        const pt = toScreen(lm);
        const rad = Math.max(6, (lm.r || 6) * scale * 0.88);
        ctx.save();
        ctx.fillStyle = board.accent || '#00e5ff';
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = board.accent || '#00e5ff';
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      });
    }

    // 2. Draw connecting track lines
    board.tracks.forEach((tr) => {
      ctx.save();
      ctx.strokeStyle = `#${tr.color.toString(16).padStart(6, '0')}`;
      ctx.globalAlpha = 0.56;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      tr.ids.forEach((id, idx) => {
        const pt = toScreen(board.tiles[id]);
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      if (tr.closed) ctx.closePath();
      ctx.stroke();
      ctx.restore();
    });

    // 3. Draw dotted magenta Portal Link arcs so players can read randomized Warp Shortcuts!
    const drawnPortals = new Set();
    board.tiles.forEach((t) => {
      if (t.type === 'PORTAL' && t.portalTarget != null && board.tiles[t.portalTarget]) {
        const key = `${Math.min(t.id, t.portalTarget)}-${Math.max(t.id, t.portalTarget)}`;
        if (drawnPortals.has(key)) return;
        drawnPortals.add(key);
        const p1 = toScreen(t);
        const p2 = toScreen(board.tiles[t.portalTarget]);
        ctx.save();
        ctx.strokeStyle = '#ff00c8';
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      }
    });

    // 4. Draw golden GPS shortest-path route from Active Player -> Chaos Star!
    const activePlayer = state?.players?.[state.turnIndex];
    if (activePlayer && state?.starTileId != null && activePlayer.tileId !== state.starTileId) {
      const prevMap = new Map();
      const q = [activePlayer.tileId];
      prevMap.set(activePlayer.tileId, null);
      while (q.length > 0) {
        const u = q.shift();
        if (u === state.starTileId) break;
        const tile = board.tiles[u];
        if (!tile) continue;
        for (const v of tile.next || []) {
          if (!prevMap.has(v)) {
            prevMap.set(v, u);
            q.push(v);
          }
        }
      }
      if (prevMap.has(state.starTileId)) {
        const path = [];
        let cur = state.starTileId;
        while (cur != null) {
          path.push(cur);
          cur = prevMap.get(cur);
        }
        path.reverse();
        ctx.save();
        ctx.strokeStyle = '#ffe600';
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        path.forEach((id, i) => {
          const pt = toScreen(board.tiles[id]);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw board tiles
    board.tiles.forEach((t) => {
      const pt = toScreen(t);
      const meta = TILE_TYPES[t.type];
      ctx.fillStyle = meta?.hex || '#ffffff';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, t.type === 'NEXUS' ? 4.2 : 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Golden Flux Cache indicator
      if (fluxCaches && fluxCaches.has(t.id)) {
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // EMP Mine danger indicator
      if (tileMines && tileMines.has(t.id)) {
        ctx.fillStyle = '#ff2a54';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Draw pulsing Chaos Star marker
    if (state && state.starTileId != null && board.tiles[state.starTileId]) {
      const sPt = toScreen(board.tiles[state.starTileId]);
      ctx.save();
      ctx.fillStyle = '#ffe600';
      ctx.shadowColor = '#ffe600';
      ctx.shadowBlur = 10;
      ctx.font = '900 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', sPt.x, sPt.y - 1);
      ctx.restore();
    }

    // Draw all 4 Pilots
    if (state && state.players) {
      state.players.forEach((p, idx) => {
        const tile = board.tiles[p.tileId];
        if (!tile) return;
        const pt = toScreen(tile);
        const isActive = idx === state.turnIndex;
        const offA = (idx / 4) * Math.PI * 2;
        const px = pt.x + Math.cos(offA) * 3.2;
        const py = pt.y + Math.sin(offA) * 3.2;

        ctx.save();
        ctx.fillStyle = p.hex;
        ctx.strokeStyle = isActive ? '#ffffff' : '#080c1a';
        ctx.lineWidth = isActive ? 2 : 1.2;
        ctx.beginPath();
        ctx.arc(px, py, isActive ? 4.8 : 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }
  }
}
