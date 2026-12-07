// Chaos Verse — Zero-CDN Procedural PBR Material & Texture Engine
// Generates cached 512×512 Diffuse + Bump + Roughness CanvasTextures so every 3D floor,
// wood plank, grass field, stone cliff, ice rink, boxing mat & toy brick has genuine tactile surface depth!

import * as THREE from 'three';

const _cache = new Map();

function makeCanvas(w = 512, h = 512) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Fast deterministic noise so procedural textures are consistent & crisp
function hash2(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function addSurfaceGrain(ctx, w, h, alpha = 0.08, step = 4) {
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const v = hash2(x, y);
      const bright = v > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${bright},${bright},${bright},${Math.abs(v - 0.5) * 2 * alpha})`;
      ctx.fillRect(x, y, step, step);
    }
  }
}

export function getPBRTextures(kind, opts = {}) {
  const key = `${kind}:${JSON.stringify(opts)}`;
  if (_cache.has(key)) return _cache.get(key);

  const repeat = opts.repeat || 1;
  const cDiff = makeCanvas(512, 512);
  const cBump = makeCanvas(512, 512);
  if (!cDiff || !cBump) {
    const empty = { map: null, bumpMap: null };
    _cache.set(key, empty);
    return empty;
  }

  const ctx = cDiff.getContext('2d');
  const btx = cBump.getContext('2d');
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 512, 512);

  if (kind === 'grass' || kind === 'pitch') {
    // Lush sunlit Mario Party stadium turf with mowed stripes, subtle grass blades & white painted lines!
    const stripes = kind === 'pitch' ? 8 : 6;
    const sw = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#34b54a' : '#2ca040';
      ctx.fillRect(i * sw, 0, sw, 512);
    }
    // Organic grass blade strokes (diffuse + bump)
    for (let i = 0; i < 3200; i++) {
      const gx = hash2(i, 1) * 512;
      const gy = hash2(i, 2) * 512;
      const gl = 5 + hash2(i, 3) * 8;
      const bright = hash2(i, 4);
      ctx.strokeStyle = bright > 0.55 ? 'rgba(134, 239, 172, 0.28)' : 'rgba(20, 83, 45, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (bright - 0.5) * 4, gy - gl);
      ctx.stroke();

      btx.strokeStyle = bright > 0.5 ? 'rgba(225,225,225,0.3)' : 'rgba(55,55,55,0.3)';
      btx.lineWidth = 1.5;
      btx.beginPath();
      btx.moveTo(gx, gy);
      btx.lineTo(gx + (bright - 0.5) * 4, gy - gl);
      btx.stroke();
    }
    if (kind === 'pitch') {
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 9;
      ctx.strokeRect(16, 16, 480, 480);
      ctx.beginPath();
      ctx.moveTo(256, 16);
      ctx.lineTo(256, 496);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 256, 76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 256, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  } else if (kind === 'wood' || kind === 'court') {
    // Rich warm honey-oak / hardwood court planks with real wood-grain fibers & plank seams!
    const planks = kind === 'court' ? 10 : 8;
    const pw = 512 / planks;
    const tones = kind === 'court'
      ? ['#d9a05b', '#cf934c', '#e0ab68', '#c68a44']
      : ['#b57942', '#a36834', '#c2854d', '#945c2c'];

    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(i * pw, 0, pw, 512);
      // Wood grain streaks
      for (let g = 0; g < 18; g++) {
        const xOff = i * pw + hash2(i * 31 + g, 7) * pw;
        ctx.strokeStyle = g % 2 === 0 ? 'rgba(92, 48, 16, 0.14)' : 'rgba(255, 232, 195, 0.12)';
        ctx.lineWidth = 1 + hash2(g, i) * 2.2;
        ctx.beginPath();
        ctx.moveTo(xOff, 0);
        ctx.bezierCurveTo(xOff + 4, 170, xOff - 4, 340, xOff + 2, 512);
        ctx.stroke();

        btx.strokeStyle = g % 2 === 0 ? 'rgba(90,90,90,0.22)' : 'rgba(175,175,175,0.22)';
        btx.lineWidth = 1.5;
        btx.beginPath();
        btx.moveTo(xOff, 0);
        btx.lineTo(xOff, 512);
        btx.stroke();
      }
      // Deep plank seam groove (diffuse + dark bump recess)
      ctx.fillStyle = 'rgba(54, 28, 10, 0.45)';
      ctx.fillRect(i * pw, 0, 2.5, 512);
      btx.fillStyle = '#181818';
      btx.fillRect(i * pw, 0, 3, 512);
      // Cross joint + nail rivets
      const jy = Math.floor(hash2(i, 99) * 340 + 80);
      ctx.fillRect(i * pw, jy, pw, 2.5);
      btx.fillRect(i * pw, jy, pw, 3);
      ctx.fillStyle = 'rgba(42, 22, 8, 0.65)';
      ctx.beginPath();
      ctx.arc(i * pw + 10, jy - 10, 2.6, 0, Math.PI * 2);
      ctx.arc(i * pw + pw - 10, jy - 10, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (kind === 'court') {
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, 476, 476);
      ctx.beginPath();
      ctx.moveTo(18, 256);
      ctx.lineTo(494, 256);
      ctx.stroke();
      ctx.strokeStyle = opts.accent || '#ef4444';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(256, 256, 74, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (kind === 'stone' || kind === 'rings') {
    // Sunlit Mario Party Colosseum Sandstone / Stone Tiles with chiseled mortar & arena rings!
    const baseCol = opts.colA || '#e7d7bd';
    const altCol = opts.colB || '#d6c19e';
    const accCol = opts.accent || '#f59e0b';
    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, 512, 512);
    addSurfaceGrain(ctx, 512, 512, 0.09, 4);
    addSurfaceGrain(btx, 512, 512, 0.25, 4);

    if (kind === 'rings') {
      // Concentric sunlit colosseum flagstones with warm stone bands & crisp inlaid gold rings!
      for (let r = 246; r >= 46; r -= 50) {
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.fillStyle = Math.round(r / 50) % 2 === 0 ? altCol : baseCol;
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 52, 28, 0.35)';
        ctx.lineWidth = 5;
        ctx.stroke();

        btx.beginPath();
        btx.arc(256, 256, r, 0, Math.PI * 2);
        btx.strokeStyle = '#202020';
        btx.lineWidth = 6;
        btx.stroke();
      }
      // Radial flagstone joints
      ctx.strokeStyle = 'rgba(72, 52, 28, 0.28)';
      ctx.lineWidth = 3;
      btx.strokeStyle = '#303030';
      btx.lineWidth = 4;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 46, 256 + Math.sin(a) * 46);
        ctx.lineTo(256 + Math.cos(a) * 246, 256 + Math.sin(a) * 246);
        ctx.stroke();
        btx.beginPath();
        btx.moveTo(256 + Math.cos(a) * 46, 256 + Math.sin(a) * 46);
        btx.lineTo(256 + Math.cos(a) * 246, 256 + Math.sin(a) * 246);
        btx.stroke();
      }
      // Center painted gold/accent medallion emblem!
      ctx.beginPath();
      ctx.arc(256, 256, 46, 0, Math.PI * 2);
      ctx.fillStyle = accCol;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();
    } else {
      // Beveled ashlar stone blocks
      const rows = 8;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 4;
        const cw = 512 / cols;
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset;
          const y = r * rh;
          ctx.fillStyle = (r + c) % 2 === 0 ? baseCol : altCol;
          ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
          // Bevel highlight top-left
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, y + 4, cw - 8, rh - 8);
          btx.fillStyle = '#c8c8c8';
          btx.fillRect(x + 4, y + 4, cw - 8, rh - 8);
          btx.strokeStyle = '#181818';
          btx.lineWidth = 5;
          btx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
        }
      }
    }
  } else if (kind === 'ice') {
    // Glistening Alpine Ice Rink with skate-blade scratches & frost sheen!
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 360);
    grad.addColorStop(0, '#e8f8ff');
    grad.addColorStop(0.65, '#bae6fd');
    grad.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    // Crisp skate scratches across the ice
    for (let i = 0; i < 160; i++) {
      const sx = hash2(i, 10) * 512;
      const sy = hash2(i, 20) * 512;
      const ang = hash2(i, 30) * Math.PI * 2;
      const len = 28 + hash2(i, 40) * 90;
      ctx.strokeStyle = 'rgba(255,255,255,0.36)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + Math.cos(ang + 0.3) * len * 0.5, sy + Math.sin(ang + 0.3) * len * 0.5, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      ctx.stroke();

      btx.strokeStyle = 'rgba(235,235,235,0.45)';
      btx.lineWidth = 1.5;
      btx.beginPath();
      btx.moveTo(sx, sy);
      btx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      btx.stroke();
    }
  } else if (kind === 'volcano') {
    // Craggy obsidian volcanic rock with subtle glowing ember fissures!
    ctx.fillStyle = '#2d1c19';
    ctx.fillRect(0, 0, 512, 512);
    addSurfaceGrain(ctx, 512, 512, 0.14, 4);
    addSurfaceGrain(btx, 512, 512, 0.4, 4);
    for (let k = 0; k < 24; k++) {
      const x = hash2(k, 5) * 512;
      const y = hash2(k, 6) * 512;
      const r = 18 + hash2(k, 7) * 44;
      ctx.strokeStyle = k % 3 === 0 ? 'rgba(255, 100, 20, 0.45)' : 'rgba(14, 8, 6, 0.55)';
      ctx.lineWidth = k % 3 === 0 ? 3 : 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (hash2(k, 8) - 0.5) * r * 2, y + (hash2(k, 9) - 0.5) * r * 2);
      ctx.stroke();
    }
  } else if (kind === 'canvas') {
    // Padded Boxing / Wrestling Arena Canvas Mat with subtle woven fabric grain!
    ctx.fillStyle = opts.colA || '#e2e8f0';
    ctx.fillRect(0, 0, 512, 512);
    // Fine woven cloth texture
    ctx.fillStyle = 'rgba(15, 23, 42, 0.04)';
    for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 2);
    for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 2, 512);
    btx.fillStyle = '#909090';
    for (let y = 0; y < 512; y += 6) btx.fillRect(0, y, 512, 2);
    // Bold Championship Ring Border & Center Star Crest
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, 464, 464);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 8;
    ctx.strokeRect(48, 48, 416, 416);
    ctx.beginPath();
    ctx.arc(256, 256, 78, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.stroke();
  } else if (kind === 'track') {
    // Textured Asphalt Speedway / Street with granular aggregate & painted curbs!
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);
    addSurfaceGrain(ctx, 512, 512, 0.14, 3);
    addSurfaceGrain(btx, 512, 512, 0.35, 3);
    // Red/white racing rumble curbs along edges!
    const curbH = 32;
    for (let y = 0; y < 512; y += curbH) {
      const col = (y / curbH) % 2 === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillStyle = col;
      ctx.fillRect(0, y, 24, curbH);
      ctx.fillRect(488, y, 24, curbH);
    }
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.setLineDash([34, 24]);
    [128, 256, 384].forEach((lx) => {
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 512);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  } else if (kind === 'sand') {
    // Warm sunlit tropical beach sand with wind-swept dune ripples & shell speckles
    ctx.fillStyle = '#f3d48d';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 6) {
      const wave = Math.sin((y / 512) * Math.PI * 12) * 14;
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255, 248, 220, 0.24)' : 'rgba(180, 128, 56, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, y + Math.sin((x + wave) * 0.04) * 5);
      }
      ctx.lineTo(512, y + 6);
      ctx.lineTo(0, y + 6);
      ctx.closePath();
      ctx.fill();

      btx.fillStyle = y % 12 === 0 ? '#a8a8a8' : '#646464';
      btx.fillRect(0, y, 512, 4);
    }
    addSurfaceGrain(ctx, 512, 512, 0.1, 4);
    addSurfaceGrain(btx, 512, 512, 0.22, 4);
  } else if (kind === 'marble') {
    // Gleaming Sky Temple ivory marble slabs with delicate golden veining
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 22; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(234, 179, 8, 0.22)' : 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1.5 + hash2(i, 9) * 3.5;
      ctx.beginPath();
      let vx = hash2(i, 1) * 512;
      let vy = hash2(i, 2) * 512;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 6; s++) {
        vx += (hash2(i * 10 + s, 3) - 0.35) * 90;
        vy += (hash2(i * 10 + s, 4) - 0.35) * 90;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(202, 138, 4, 0.32)';
    ctx.lineWidth = 4;
    btx.strokeStyle = '#383838';
    btx.lineWidth = 5;
    for (let g = 0; g < 512; g += 128) {
      ctx.strokeRect(g, 0, 128, 512);
      ctx.strokeRect(0, g, 512, 128);
      btx.strokeRect(g, 0, 128, 512);
      btx.strokeRect(0, g, 512, 128);
    }
  } else if (kind === 'cobble') {
    // Weathered Gothic Haunted Manor stone blocks with mossy grout
    ctx.fillStyle = '#1f1830';
    ctx.fillRect(0, 0, 512, 512);
    btx.fillStyle = '#282828';
    btx.fillRect(0, 0, 512, 512);
    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 44;
      for (let c = -1; c < 7; c++) {
        const x = c * 88 + off;
        const y = r * rh;
        const shade = Math.floor(42 + hash2(r, c + 5) * 26);
        ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade + 22})`;
        ctx.fillRect(x + 3, y + 3, 82, rh - 6);
        btx.fillStyle = `rgb(${150 + (shade % 40)}, ${150 + (shade % 40)}, ${150 + (shade % 40)})`;
        btx.fillRect(x + 4, y + 4, 80, rh - 8);
      }
    }
    addSurfaceGrain(ctx, 512, 512, 0.09, 4);
  } else if (kind === 'candy_glaze') {
    // Glossy waffle-cone & pastel frosting with rainbow sprinkles!
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.lineWidth = 6;
    btx.strokeStyle = '#505050';
    btx.lineWidth = 6;
    for (let i = -512; i < 1024; i += 48) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 512, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + 512, 0); ctx.lineTo(i, 512); ctx.stroke();
      btx.beginPath(); btx.moveTo(i, 0); btx.lineTo(i + 512, 512); btx.stroke();
      btx.beginPath(); btx.moveTo(i + 512, 0); btx.lineTo(i, 512); btx.stroke();
    }
    const sprCols = ['#ff2a54', '#00e5ff', '#ffe600', '#00ff9d', '#ffffff'];
    for (let s = 0; s < 160; s++) {
      const sx = hash2(s, 11) * 512;
      const sy = hash2(s, 12) * 512;
      const ang = hash2(s, 13) * Math.PI;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.fillStyle = sprCols[s % sprCols.length];
      ctx.fillRect(-7, -2.5, 14, 5);
      ctx.restore();
    }
  } else if (kind === 'cyber_panel') {
    // Brushed sci-fi metal plates with crisp bevel seams & glowing micro-LEDs
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.32)';
    ctx.lineWidth = 3;
    btx.strokeStyle = '#202020';
    btx.lineWidth = 5;
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = (x + y) % 256 === 0 ? '#111d38' : '#0c152b';
        ctx.fillRect(x + 3, y + 3, 122, 122);
        ctx.strokeRect(x + 3, y + 3, 122, 122);
        btx.strokeRect(x + 2, y + 2, 124, 124);
      }
    }
    addSurfaceGrain(ctx, 512, 512, 0.05, 4);
  } else {
    // LEGO Party / Nintendo Toybox Glossy Beveled Tile Deck with Subtle Embossed Stud Rings!
    const cA = opts.colA || '#f1f5f9';
    const cB = opts.colB || '#e2e8f0';
    const cAcc = opts.accent || '#3b82f6';
    const cells = 8;
    const step = 512 / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const px = x * step;
        const py = y * step;
        ctx.fillStyle = (x + y) % 2 === 0 ? cA : cB;
        ctx.fillRect(px, py, step, step);
        // Glossy plastic tile bevel
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(px + 2, py + 2, step - 4, step - 4);
        ctx.strokeStyle = 'rgba(15,23,42,0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, step, step);

        // Subtle LEGO-style embossed stud circle in each tile's bump map!
        btx.fillStyle = '#929292';
        btx.fillRect(px + 2, py + 2, step - 4, step - 4);
        btx.strokeStyle = '#252525';
        btx.lineWidth = 3;
        btx.strokeRect(px, py, step, step);
        btx.beginPath();
        btx.arc(px + step / 2, py + step / 2, step * 0.22, 0, Math.PI * 2);
        btx.fillStyle = '#d4d4d4';
        btx.fill();
        btx.strokeStyle = '#606060';
        btx.lineWidth = 2;
        btx.stroke();
      }
    }
    ctx.strokeStyle = cAcc;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 496);
    ctx.beginPath();
    ctx.arc(256, 256, 68, 0, Math.PI * 2);
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const result = {
    map: toTex(cDiff, repeat, repeat, true),
    bumpMap: toTex(cBump, repeat, repeat, false)
  };
  _cache.set(key, result);
  return result;
}
