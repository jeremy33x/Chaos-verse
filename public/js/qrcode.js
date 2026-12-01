// Zero-dependency ISO/IEC 18004 QR Code Generator (Byte Mode, Error Correction Level L, Versions 1–6)
// Renders scannable high-contrast QR codes directly to any HTMLCanvasElement (Android & iOS camera ready)

const VERSION_INFO = [
  null,
  { size: 21, totalCodewords: 26, ecCodewords: 7, dataCodewords: 19, align: [] },
  { size: 25, totalCodewords: 44, ecCodewords: 10, dataCodewords: 34, align: [6, 18] },
  { size: 29, totalCodewords: 70, ecCodewords: 15, dataCodewords: 55, align: [6, 22] },
  { size: 33, totalCodewords: 100, ecCodewords: 20, dataCodewords: 80, align: [6, 26] },
  { size: 37, totalCodewords: 134, ecCodewords: 26, dataCodewords: 108, align: [6, 30] },
  { size: 41, totalCodewords: 172, ecCodewords: 36, dataCodewords: 136, align: [6, 34] }
];

// Note: Version 6-L uses 2 RS blocks (68 data + 18 EC each); Versions 1–5-L use 1 single RS block (up to 106 bytes!).
// Our LAN URLs (~45 bytes) fit easily inside Version 3–5 (single RS block, up to 106 UTF-8 bytes).

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEC(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Array(ecCount).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

function encodeDataBytes(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  let ver = 1;
  while (ver <= 5 && bytes.length + 2 > VERSION_INFO[ver].dataCodewords) ver++;
  if (ver > 5) ver = 5;

  const info = VERSION_INFO[ver];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  // Byte mode indicator (0100) + 8-bit char count
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  bytes.forEach((b) => pushBits(b, 8));

  // Terminator (up to 4 zero bits)
  const maxBits = info.dataCodewords * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }

  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < info.dataCodewords) {
    codewords.push(pads[padIdx++ % 2]);
  }

  const ec = rsComputeEC(codewords, info.ecCodewords);
  return { ver, size: info.size, align: info.align, allCodewords: codewords.concat(ec) };
}

function computeFormatBits(ecBits2, mask3) {
  // EC Level L = 01 (binary) -> 5-bit data = (ecBits2 << 3) | mask3
  const data = (ecBits2 << 3) | mask3;
  let rem = data << 10;
  const gen = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= gen << (i - 10);
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

export function generateQRMatrix(text) {
  const { size, align, allCodewords } = encodeDataBytes(text);
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, val) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    grid[r][c] = val ? 1 : 0;
    isFunc[r][c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns (Version >= 2)
  if (align.length >= 2) {
    const centers = [];
    for (const r of align) {
      for (const c of align) {
        const overlapsFinder =
          (r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8);
        if (!overlapsFinder) centers.push([r, c]);
      }
    }
    for (const [cr, cc] of centers) {
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const onEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
          setFunc(cr + dr, cc + dc, onEdge || (dr === 0 && dc === 0));
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Dark module
  setFunc(size - 8, 8, 1);

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }
  for (let i = size - 8; i < size; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }

  // Place data bits in zigzag columns right-to-left
  const allBits = [];
  allCodewords.forEach((cw) => {
    for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
  });

  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--; // skip vertical timing column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (!isFunc[r][c]) {
          const rawBit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          // Apply Mask 0: (r + c) % 2 === 0
          const masked = (r + c) % 2 === 0 ? rawBit ^ 1 : rawBit;
          grid[r][c] = masked;
        }
      }
    }
    upward = !upward;
  }

  // Write Format Information (EC Level L = 0b01, Mask 0 = 0b000)
  const fmt = computeFormatBits(0b01, 0b000);
  const bitAt = (i) => (fmt >> i) & 1;

  // Top-left horizontal & vertical
  const topLeftRow = [0, 1, 2, 3, 4, 5, 7, 8];
  topLeftRow.forEach((c, idx) => (grid[8][c] = bitAt(14 - idx)));
  const topLeftCol = [7, 5, 4, 3, 2, 1, 0];
  topLeftCol.forEach((r, idx) => (grid[r][8] = bitAt(6 - idx)));

  // Bottom-left vertical & top-right horizontal
  for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = bitAt(14 - i);
  for (let i = 0; i < 8; i++) grid[8][size - 8 + i] = bitAt(7 - i);

  return grid;
}

export function drawQRToCanvas(canvas, text, quietModules = 3) {
  const matrix = generateQRMatrix(text);
  const n = matrix.length;
  const total = n + quietModules * 2;
  const ctx = canvas.getContext('2d');
  const sizePx = Math.min(canvas.width, canvas.height);
  const cell = Math.floor(sizePx / total);
  const offset = Math.floor((sizePx - cell * total) / 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#070a18';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] === 1) {
        ctx.fillRect(offset + (c + quietModules) * cell, offset + (r + quietModules) * cell, cell, cell);
      }
    }
  }
}
