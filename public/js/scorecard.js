// Chaos Verse — Offscreen Canvas Shareable Victory Scorecard PNG Generator
// Zero external dependencies; works offline, on Android/iOS Share Sheet, and Desktop download.

function safeColor(hex, fallback = '#00e5ff') {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(hex.trim()) ? hex.trim() : fallback;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRoundedBox(ctx, x, y, w, h, r, fillStyle, strokeStyle = null, lineWidth = 1.5) {
  drawRoundedRect(ctx, x, y, w, h, r);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function truncateText(ctx, text, maxWidth) {
  const raw = String(text ?? '');
  if (!raw || maxWidth <= 0) return '';
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let out = raw;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export function buildVictoryScorecardPayload(opts = {}) {
  const standings = Array.isArray(opts.standings)
    ? opts.standings.slice(0, 4).map((p, idx) => ({
        rank: idx + 1,
        id: p.id ?? idx,
        name: String(p.name || `Pilot ${idx + 1}`),
        hex: safeColor(p.hex, ['#00e5ff', '#ff007f', '#ffe600', '#00ff9d'][idx % 4]),
        stars: Number(p.stars || 0),
        flux: Number(p.flux || 0),
        totalFluxEarned: Number(p.stats?.totalFluxEarned ?? p.rawPts ?? 0),
        cupPts: Number(p.cupPts ?? p.flux ?? 0),
        wins: Number(p.wins ?? p.stars ?? 0),
        rawPts: Number(p.rawPts ?? p.stats?.totalFluxEarned ?? 0),
        isBot: Boolean(p.isBot)
      }))
    : [];

  const teamStandings =
    Array.isArray(opts.teamStandings) && opts.teamStandings.length > 0
      ? opts.teamStandings.slice(0, 2).map((t) => ({
          icon: String(t.icon || '🤝'),
          name: String(t.name || 'Team'),
          hex: safeColor(t.hex, '#00ff9d'),
          stars: Number(t.stars || 0),
          flux: Number(t.flux || 0),
          memberNames: Array.isArray(t.members) ? t.members.map((m) => String(m.name || '')).filter(Boolean) : []
        }))
      : null;

  const bonusAwards = Array.isArray(opts.bonusAwards)
    ? opts.bonusAwards.slice(0, 5).map((b) => ({
        icon: String(b.icon || '★'),
        title: String(b.title || 'Bonus Star'),
        detail: String(b.detail || ''),
        winnerName: String(b.winner?.name || 'Pilot'),
        winnerHex: safeColor(b.winner?.hex, '#ffe600')
      }))
    : [];

  const superlatives = Array.isArray(opts.superlatives)
    ? opts.superlatives.slice(0, 5).map((s) => ({
        icon: String(s.icon || '📊'),
        label: String(s.label || 'Highlight'),
        value: String(s.value ?? ''),
        winnerName: String(s.winner?.name || 'Pilot'),
        winnerHex: safeColor(s.winner?.hex, '#00e5ff')
      }))
    : [];

  const roundTimeline = Array.isArray(opts.roundTimeline)
    ? opts.roundTimeline.map((pt) => ({
        label: String(pt.label || ''),
        scores: Array.isArray(pt.scores)
          ? pt.scores.map((s) => ({
              id: s.id,
              name: String(s.name || ''),
              hex: safeColor(s.hex, '#00e5ff'),
              stars: Number(s.stars || 0),
              flux: Number(s.flux || 0)
            }))
          : []
      }))
    : [];

  const cupGames = Array.isArray(opts.cupGames)
    ? opts.cupGames.slice(0, 10).map((g) => ({
        icon: String(g.icon || '🎮'),
        shortName: String(g.shortName || g.name || 'Mini-Game')
      }))
    : [];

  const champ = standings[0] || { name: 'CHAMPION', hex: '#ffe600' };
  const dateObj = opts.timestamp ? new Date(opts.timestamp) : new Date();
  const dateLabel = Number.isNaN(dateObj.getTime())
    ? ''
    : `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;

  return {
    isCup: Boolean(opts.isCup),
    online: Boolean(opts.online),
    headline: String(opts.headline || `${champ.name} WINS!`),
    headlineColor: safeColor(opts.headlineColor, champ.hex),
    worldName: String(opts.worldName || 'Chaos Verse'),
    rounds: Number(opts.rounds || 0),
    isTeamMode: Boolean(opts.isTeamMode || (teamStandings && teamStandings.length > 0)),
    cupThemeLabel: String(opts.cupThemeLabel || 'PARTY CUP'),
    xpSummary: String(opts.xpSummary || ''),
    dateLabel,
    standings,
    teamStandings,
    bonusAwards,
    superlatives,
    roundTimeline,
    cupGames
  };
}

export function renderVictoryScorecardCanvas(payload, canvasFactory = null) {
  const W = 1200;
  const H = 900;
  const canvas = canvasFactory
    ? canvasFactory(W, H)
    : typeof document !== 'undefined'
      ? Object.assign(document.createElement('canvas'), { width: W, height: H })
      : null;

  if (!canvas) throw new Error('Canvas unavailable for scorecard rendering.');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D rendering context unavailable.');

  const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  const accent = safeColor(payload.headlineColor, '#ffe600');

  // 1. Deep Cosmic Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#070b1f');
  bgGrad.addColorStop(0.5, '#111738');
  bgGrad.addColorStop(1, '#080d24');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient neon glows
  const glowA = ctx.createRadialGradient(240, 150, 20, 240, 150, 520);
  glowA.addColorStop(0, `${accent}33`);
  glowA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, W, H);

  const glowB = ctx.createRadialGradient(W - 220, H - 180, 20, W - 220, H - 180, 480);
  glowB.addColorStop(0, 'rgba(0, 229, 255, 0.16)');
  glowB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, W, H);

  // Subtle retro grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 40; gy < H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Outer glowing neon card border
  fillRoundedBox(ctx, 22, 22, W - 44, H - 44, 24, null, 'rgba(0, 229, 255, 0.35)', 2);
  fillRoundedBox(ctx, 30, 30, W - 60, H - 60, 18, null, 'rgba(255, 230, 0, 0.16)', 1);

  // 2. Top Header Band
  const padX = 52;
  ctx.textBaseline = 'middle';

  // Brand pill
  fillRoundedBox(ctx, padX, 48, 228, 38, 19, 'rgba(0, 229, 255, 0.14)', 'rgba(0, 229, 255, 0.55)', 1.5);
  ctx.font = `900 17px ${FONT_SANS}`;
  ctx.fillStyle = '#00e5ff';
  ctx.textAlign = 'left';
  ctx.fillText('⚡ CHAOS VERSE', padX + 18, 67);

  // Mode / World pill
  const modeBits = [];
  if (payload.isCup) {
    modeBits.push(`🏆 ${payload.cupThemeLabel}`);
    if (payload.cupGames.length > 0) modeBits.push(`${payload.cupGames.length} Games`);
  } else {
    modeBits.push(`🌍 ${payload.worldName}`);
    if (payload.rounds > 0) modeBits.push(`${payload.rounds} Rounds`);
  }
  if (payload.isTeamMode) modeBits.push('🤝 2v2');
  if (payload.online) modeBits.push('🌐 Online');
  const modeText = modeBits.join(' · ');

  ctx.font = `800 15px ${FONT_SANS}`;
  const modeW = Math.min(540, Math.max(180, ctx.measureText(modeText).width + 32));
  fillRoundedBox(ctx, padX + 240, 48, modeW, 38, 19, 'rgba(255, 230, 0, 0.12)', 'rgba(255, 230, 0, 0.45)', 1.5);
  ctx.fillStyle = '#ffe600';
  ctx.fillText(truncateText(ctx, modeText, modeW - 28), padX + 256, 67);

  // Date & URL on top right
  ctx.textAlign = 'right';
  ctx.font = `700 14px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
  const rightMeta = payload.dateLabel ? `${payload.dateLabel} · MATCH SCORECARD` : 'MATCH SCORECARD';
  ctx.fillText(rightMeta, W - padX, 67);

  // 3. Champion Hero Banner
  const heroY = 104;
  const heroH = payload.xpSummary ? 124 : 104;
  const heroGrad = ctx.createLinearGradient(padX, heroY, W - padX, heroY + heroH);
  heroGrad.addColorStop(0, 'rgba(18, 25, 58, 0.92)');
  heroGrad.addColorStop(0.5, 'rgba(28, 22, 66, 0.92)');
  heroGrad.addColorStop(1, 'rgba(14, 24, 54, 0.92)');
  fillRoundedBox(ctx, padX, heroY, W - padX * 2, heroH, 20, heroGrad, `${accent}cc`, 2.5);

  ctx.textAlign = 'center';
  ctx.font = `900 44px ${FONT_SANS}`;
  ctx.fillStyle = accent;
  const headlineLabel = payload.headline.includes('👑') || payload.headline.includes('🏆')
    ? payload.headline
    : `👑 ${payload.headline}`;
  ctx.fillText(truncateText(ctx, headlineLabel, W - padX * 2 - 48), W / 2, heroY + (payload.xpSummary ? 48 : 52));

  if (payload.xpSummary) {
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillStyle = '#d8b4fe';
    ctx.fillText(truncateText(ctx, payload.xpSummary, W - padX * 2 - 64), W / 2, heroY + 94);
  }

  // 4. Main Two-Column Content Grid
  const gridY = heroY + heroH + 22;
  const footerH = 44;
  const gridH = H - gridY - footerH - 36;
  const colGap = 22;
  const leftW = 636;
  const rightW = W - padX * 2 - leftW - colGap;
  const leftX = padX;
  const rightX = leftX + leftW + colGap;

  // --- LEFT TOP: FINAL STANDINGS PODIUM ---
  const hasTeams = Boolean(payload.teamStandings && payload.teamStandings.length > 0);
  const podiumH = hasTeams ? 316 : 262;
  fillRoundedBox(ctx, leftX, gridY, leftW, podiumH, 18, 'rgba(12, 18, 42, 0.85)', 'rgba(255, 255, 255, 0.14)', 1.5);

  ctx.textAlign = 'left';
  ctx.font = `900 14px ${FONT_SANS}`;
  ctx.fillStyle = '#ffe600';
  ctx.fillText(payload.isCup ? '🏆 FINAL CUP STANDINGS' : '🏅 FINAL MULTIVERSE STANDINGS', leftX + 20, gridY + 24);

  let rowStartY = gridY + 46;
  if (hasTeams) {
    const teamW = (leftW - 52) / 2;
    payload.teamStandings.forEach((t, idx) => {
      const tx = leftX + 20 + idx * (teamW + 12);
      fillRoundedBox(
        ctx,
        tx,
        rowStartY,
        teamW,
        44,
        10,
        idx === 0 ? 'rgba(0, 255, 157, 0.13)' : 'rgba(255, 255, 255, 0.05)',
        idx === 0 ? 'rgba(0, 255, 157, 0.65)' : 'rgba(255, 255, 255, 0.14)',
        1.5
      );
      ctx.textAlign = 'left';
      ctx.font = `800 13px ${FONT_SANS}`;
      ctx.fillStyle = t.hex;
      ctx.fillText(truncateText(ctx, `${idx === 0 ? '👑 ' : ''}${t.icon} ${t.name}`, teamW - 108), tx + 12, rowStartY + 15);
      ctx.font = `600 11px ${FONT_SANS}`;
      ctx.fillStyle = 'rgba(226,232,240,0.68)';
      ctx.fillText(truncateText(ctx, t.memberNames.join(' + '), teamW - 108), tx + 12, rowStartY + 32);

      ctx.textAlign = 'right';
      ctx.font = `900 14px ${FONT_SANS}`;
      ctx.fillStyle = '#ffe600';
      ctx.fillText(`★ ${t.stars}`, tx + teamW - 12, rowStartY + 15);
      ctx.fillStyle = '#00e5ff';
      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.fillText(`⚡ ${t.flux}`, tx + teamW - 12, rowStartY + 32);
    });
    rowStartY += 54;
  }

  const medals = ['👑', '🥈', '🥉', '4️⃣'];
  const rowH = 44;
  const rowGap = 8;
  payload.standings.forEach((p, idx) => {
    const ry = rowStartY + idx * (rowH + rowGap);
    const isFirst = idx === 0;
    fillRoundedBox(
      ctx,
      leftX + 18,
      ry,
      leftW - 36,
      rowH,
      11,
      isFirst ? 'rgba(255, 230, 0, 0.11)' : 'rgba(255, 255, 255, 0.045)',
      isFirst ? 'rgba(255, 230, 0, 0.55)' : 'rgba(255, 255, 255, 0.1)',
      isFirst ? 1.8 : 1
    );

    // Color swatch bar
    fillRoundedBox(ctx, leftX + 26, ry + 8, 6, rowH - 16, 3, p.hex);

    // Rank + Name
    ctx.textAlign = 'left';
    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(medals[idx] || `#${idx + 1}`, leftX + 42, ry + rowH / 2);

    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.fillStyle = p.hex;
    ctx.fillText(truncateText(ctx, p.name, 220), leftX + 78, ry + rowH / 2);

    // Right-aligned score metrics
    ctx.textAlign = 'right';
    if (payload.isCup) {
      ctx.font = `900 17px ${FONT_SANS}`;
      ctx.fillStyle = '#ffe600';
      ctx.fillText(`🏆 ${p.cupPts} pts`, leftX + leftW - 175, ry + rowH / 2);
      ctx.fillStyle = '#00e5ff';
      ctx.font = `800 15px ${FONT_SANS}`;
      ctx.fillText(`🥇 ${p.wins}W`, leftX + leftW - 102, ry + rowH / 2);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.58)';
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.fillText(`(${p.rawPts} raw)`, leftX + leftW - 30, ry + rowH / 2);
    } else {
      ctx.font = `900 18px ${FONT_SANS}`;
      ctx.fillStyle = '#ffe600';
      ctx.fillText(`★ ${p.stars}`, leftX + leftW - 190, ry + rowH / 2);
      ctx.fillStyle = '#00e5ff';
      ctx.font = `800 16px ${FONT_SANS}`;
      ctx.fillText(`⚡ ${p.flux}`, leftX + leftW - 122, ry + rowH / 2);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.56)';
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.fillText(`(${p.totalFluxEarned}⚡ total)`, leftX + leftW - 30, ry + rowH / 2);
    }
  });

  // --- LEFT BOTTOM: STAR RACE CHART (Board) OR CUP LINEUP (Cup) ---
  const chartY = gridY + podiumH + 18;
  const chartH = gridY + gridH - chartY;
  fillRoundedBox(ctx, leftX, chartY, leftW, chartH, 18, 'rgba(12, 18, 42, 0.85)', 'rgba(255, 230, 0, 0.35)', 1.5);

  if (!payload.isCup && payload.roundTimeline.length >= 2) {
    ctx.textAlign = 'left';
    ctx.font = `900 14px ${FONT_SANS}`;
    ctx.fillStyle = '#ffe600';
    ctx.fillText('📈 STAR RACE COMEBACK TIMELINE', leftX + 20, chartY + 24);

    const plotX = leftX + 52;
    const plotY = chartY + 46;
    const plotW = leftW - 76;
    const plotH = Math.max(80, chartH - 102);

    const tl = payload.roundTimeline;
    const vals = tl.flatMap((pt) => pt.scores.map((s) => s.stars + Math.min(0.85, (s.flux || 0) / 80)));
    const maxY = Math.max(2, Math.ceil(Math.max(...vals, 1)));
    const xAt = (i) => plotX + (tl.length > 1 ? (i / (tl.length - 1)) * plotW : plotW / 2);
    const yAt = (v) => plotY + plotH - (Math.min(maxY, Math.max(0, v)) / maxY) * plotH;

    // Horizontal dashed gridlines
    const yTicks = [0, Math.round(maxY / 2), maxY].filter((v, idx, arr) => arr.indexOf(v) === idx);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1;
    yTicks.forEach((v) => {
      const y = yAt(v);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(plotX, y);
      ctx.lineTo(plotX + plotW, y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.textAlign = 'right';
      ctx.font = `700 12px ${FONT_SANS}`;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
      ctx.fillText(`★${v}`, plotX - 10, y);
      ctx.setLineDash([5, 5]);
    });
    ctx.restore();

    // X-axis labels
    ctx.textAlign = 'center';
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
    tl.forEach((pt, i) => {
      const show = i === 0 || i === tl.length - 1 || tl.length <= 8 || i % Math.ceil(tl.length / 6) === 0;
      if (show) ctx.fillText(pt.label, xAt(i), plotY + plotH + 16);
    });

    // Series polylines
    const metaList = tl[0]?.scores || [];
    metaList.forEach((meta) => {
      ctx.save();
      ctx.strokeStyle = meta.hex;
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      let lastX = plotX;
      let lastY = plotY + plotH;
      tl.forEach((pt, i) => {
        const sc = pt.scores.find((s) => s.id === meta.id) || { stars: 0, flux: 0 };
        const yVal = sc.stars + Math.min(0.85, (sc.flux || 0) / 80);
        const px = xAt(i);
        const py = yAt(yVal);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        lastX = px;
        lastY = py;
      });
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(lastX, lastY, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = meta.hex;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    });

    // Bottom legend
    const lastScores = tl[tl.length - 1]?.scores || [];
    const legendY = chartY + chartH - 18;
    const itemSpan = (leftW - 40) / Math.max(1, lastScores.length);
    lastScores.forEach((s, i) => {
      ctx.textAlign = 'center';
      ctx.font = `800 12.5px ${FONT_SANS}`;
      ctx.fillStyle = s.hex;
      ctx.fillText(truncateText(ctx, `● ${s.name} (★${s.stars})`, itemSpan - 6), leftX + 20 + itemSpan * (i + 0.5), legendY);
    });
  } else if (payload.isCup && payload.cupGames.length > 0) {
    ctx.textAlign = 'left';
    ctx.font = `900 14px ${FONT_SANS}`;
    ctx.fillStyle = '#ffe600';
    ctx.fillText(`🎮 ${payload.cupGames.length}-GAME PARTY CUP LINEUP`, leftX + 20, chartY + 24);

    const cols = 2;
    const colW = (leftW - 56) / cols;
    const startY = chartY + 52;
    const stepY = Math.min(34, Math.max(24, (chartH - 66) / Math.ceil(payload.cupGames.length / cols)));
    payload.cupGames.forEach((g, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const gx = leftX + 20 + col * (colW + 16);
      const gy = startY + row * stepY;
      fillRoundedBox(ctx, gx, gy - 12, colW, 26, 8, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.09)', 1);
      ctx.font = `700 13px ${FONT_SANS}`;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(truncateText(ctx, `${idx + 1}. ${g.icon} ${g.shortName}`, colW - 16), gx + 10, gy + 1);
    });
  } else {
    ctx.textAlign = 'center';
    ctx.font = `800 16px ${FONT_SANS}`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.fillText('⚡ MULTIVERSE SHOWDOWN COMPLETE!', leftX + leftW / 2, chartY + chartH / 2);
  }

  // --- RIGHT COLUMN: BONUS STARS + SUPERLATIVES (or Cup Highlights) ---
  if (!payload.isCup) {
    const bonusH = Math.floor(gridH * 0.48);
    const supY = gridY + bonusH + 18;
    const supH = gridH - bonusH - 18;

    // Bonus Stars Box
    fillRoundedBox(ctx, rightX, gridY, rightW, bonusH, 18, 'rgba(30, 18, 56, 0.78)', 'rgba(224, 170, 255, 0.45)', 1.5);
    ctx.textAlign = 'left';
    ctx.font = `900 14px ${FONT_SANS}`;
    ctx.fillStyle = '#e0aaff';
    ctx.fillText('★ END-GAME BONUS STARS', rightX + 20, gridY + 24);

    if (payload.bonusAwards.length > 0) {
      const bStep = Math.min(54, Math.max(38, (bonusH - 54) / payload.bonusAwards.length));
      payload.bonusAwards.forEach((b, idx) => {
        const by = gridY + 50 + idx * bStep;
        fillRoundedBox(ctx, rightX + 16, by - 14, rightW - 32, bStep - 8, 10, 'rgba(255,255,255,0.05)', 'rgba(224,170,255,0.16)', 1);
        ctx.textAlign = 'left';
        ctx.font = `800 14px ${FONT_SANS}`;
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(truncateText(ctx, `${b.icon} ${b.title}`, rightW - 148), rightX + 26, by + 1);
        if (b.detail) {
          ctx.font = `600 11.5px ${FONT_SANS}`;
          ctx.fillStyle = 'rgba(226,232,240,0.62)';
          ctx.fillText(truncateText(ctx, b.detail, rightW - 148), rightX + 26, by + 17);
        }
        ctx.textAlign = 'right';
        ctx.font = `900 14px ${FONT_SANS}`;
        ctx.fillStyle = b.winnerHex;
        ctx.fillText(truncateText(ctx, `${b.winnerName} +1★`, 112), rightX + rightW - 26, by + 8);
      });
    } else {
      ctx.textAlign = 'center';
      ctx.font = `700 14px ${FONT_SANS}`;
      ctx.fillStyle = 'rgba(226,232,240,0.55)';
      ctx.fillText('No Bonus Stars this match', rightX + rightW / 2, gridY + bonusH / 2 + 10);
    }

    // Superlatives Box
    fillRoundedBox(ctx, rightX, supY, rightW, supH, 18, 'rgba(10, 26, 48, 0.82)', 'rgba(0, 229, 255, 0.42)', 1.5);
    ctx.textAlign = 'left';
    ctx.font = `900 14px ${FONT_SANS}`;
    ctx.fillStyle = '#00e5ff';
    ctx.fillText('📊 MATCH HIGHLIGHTS', rightX + 20, supY + 24);

    if (payload.superlatives.length > 0) {
      const sStep = Math.min(46, Math.max(32, (supH - 52) / payload.superlatives.length));
      payload.superlatives.forEach((s, idx) => {
        const sy = supY + 50 + idx * sStep;
        fillRoundedBox(ctx, rightX + 16, sy - 13, rightW - 32, sStep - 7, 9, 'rgba(255,255,255,0.045)', 'rgba(0,229,255,0.14)', 1);
        ctx.textAlign = 'left';
        ctx.font = `700 13.5px ${FONT_SANS}`;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(truncateText(ctx, `${s.icon} ${s.label}`, rightW - 180), rightX + 26, sy + 4);

        ctx.textAlign = 'right';
        ctx.font = `900 13.5px ${FONT_SANS}`;
        ctx.fillStyle = s.winnerHex;
        ctx.fillText(truncateText(ctx, `${s.winnerName} (${s.value})`, 150), rightX + rightW - 26, sy + 4);
      });
    } else {
      ctx.textAlign = 'center';
      ctx.font = `700 14px ${FONT_SANS}`;
      ctx.fillStyle = 'rgba(226,232,240,0.55)';
      ctx.fillText('All-out Chaos Showdown!', rightX + rightW / 2, supY + supH / 2 + 10);
    }
  } else {
    // Party Cup MVP Spotlight Card
    fillRoundedBox(ctx, rightX, gridY, rightW, gridH, 18, 'rgba(18, 20, 52, 0.85)', `${accent}88`, 1.8);
    ctx.textAlign = 'left';
    ctx.font = `900 14px ${FONT_SANS}`;
    ctx.fillStyle = '#ffe600';
    ctx.fillText('🏆 CUP CHAMPION SPOTLIGHT', rightX + 22, gridY + 28);

    const champ = payload.standings[0];
    if (champ) {
      fillRoundedBox(ctx, rightX + 22, gridY + 54, rightW - 44, 148, 16, 'rgba(255, 230, 0, 0.08)', `${champ.hex}99`, 2);
      ctx.textAlign = 'center';
      ctx.font = `900 46px ${FONT_SANS}`;
      ctx.fillText('🏆', rightX + rightW / 2, gridY + 102);
      ctx.font = `900 28px ${FONT_SANS}`;
      ctx.fillStyle = champ.hex;
      ctx.fillText(truncateText(ctx, champ.name, rightW - 76), rightX + rightW / 2, gridY + 150);
      ctx.font = `800 14px ${FONT_SANS}`;
      ctx.fillStyle = '#ffe600';
      ctx.fillText(`${champ.cupPts} Cup Points · ${champ.wins} Event Wins`, rightX + rightW / 2, gridY + 180);

      const totalRaw = payload.standings.reduce((acc, p) => acc + p.rawPts, 0);
      const statCards = [
        { label: '🥇 Event Wins', val: `${champ.wins} / ${payload.cupGames.length || champ.wins}` },
        { label: '⚡ Champion Raw Score', val: `${champ.rawPts} pts` },
        { label: '🔥 Total Lobby Raw Pts', val: `${totalRaw} pts` },
        { label: '🎮 Cup Format', val: payload.cupThemeLabel }
      ];
      statCards.forEach((sc, idx) => {
        const sy = gridY + 224 + idx * 62;
        fillRoundedBox(ctx, rightX + 22, sy, rightW - 44, 50, 12, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.12)', 1);
        ctx.textAlign = 'left';
        ctx.font = `700 14px ${FONT_SANS}`;
        ctx.fillStyle = 'rgba(226,232,240,0.75)';
        ctx.fillText(sc.label, rightX + 38, sy + 25);
        ctx.textAlign = 'right';
        ctx.font = `900 15px ${FONT_SANS}`;
        ctx.fillStyle = '#00e5ff';
        ctx.fillText(truncateText(ctx, sc.val, 175), rightX + rightW - 38, sy + 25);
      });
    }
  }

  // 5. Footer Watermark Bar
  const footY = H - 56;
  ctx.textAlign = 'left';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.fillText('CHAOS VERSE · 8 WORLDS · 12 3D HEROES · 80 MINI-GAMES', padX, footY);

  ctx.textAlign = 'right';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(0, 229, 255, 0.72)';
  ctx.fillText('chaos-verse.onrender.com', W - padX, footY);

  return canvas;
}

function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode PNG scorecard.'));
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1] || '';
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });
}

export async function shareOrDownloadScorecard(payload, opts = {}) {
  const canvas = renderVictoryScorecardCanvas(payload, opts.canvasFactory || null);
  const blob = await canvasToPngBlob(canvas);

  const safeSlug = String(payload.isCup ? payload.cupThemeLabel : payload.worldName || 'match')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'match';
  const filename = `chaos-verse-${safeSlug}-scorecard.png`;

  // Prefer native Android/iOS Web Share Sheet with PNG attachment when supported
  if (typeof navigator !== 'undefined' && typeof File !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const pngFile = new File([blob], filename, { type: 'image/png' });
      const canShareFiles = typeof navigator.canShare === 'function' && navigator.canShare({ files: [pngFile] });
      if (canShareFiles) {
        await navigator.share({
          files: [pngFile],
          title: `Chaos Verse — ${payload.headline}`,
          text: `${payload.headline} (${payload.isCup ? payload.cupThemeLabel : payload.worldName}) ⚡`
        });
        return { method: 'share', filename };
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { method: 'cancelled', filename };
      }
      // Fall through to clean PNG download if share sheet fails
    }
  }

  // Fallback: instant PNG download
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1500);
  return { method: 'download', filename };
}
