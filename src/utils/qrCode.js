// Zero-dependency ISO/IEC 18004 QR Code generator (Byte mode, EC Level M, Versions 1-10)

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount) {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

// [size, totalDataCodewords, ecPerBlock, b1Count, b1Data, b2Count, b2Data]
const VERSION_TABLE_M = {
  1: [21, 16, 10, 1, 16, 0, 0],
  2: [25, 28, 16, 1, 28, 0, 0],
  3: [29, 44, 26, 1, 44, 0, 0],
  4: [33, 64, 18, 2, 32, 0, 0],
  5: [37, 86, 24, 2, 43, 0, 0],
  6: [41, 108, 16, 4, 27, 0, 0],
  7: [45, 124, 18, 4, 31, 0, 0],
  8: [49, 154, 22, 2, 38, 2, 39],
  9: [53, 182, 22, 3, 36, 2, 37],
  10: [57, 216, 26, 4, 43, 1, 44],
};

const ALIGN_POS = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

function bitLength(n) {
  let len = 0;
  while (n > 0) {
    n >>>= 1;
    len++;
  }
  return len;
}

function getFormatBits(mask) {
  // EC Level M = 00
  const data = mask & 7;
  let d = data << 10;
  while (bitLength(d) >= 11) {
    d ^= 0x537 << (bitLength(d) - 11);
  }
  return ((data << 10) | d) ^ 0x5412;
}

function getVersionBits(version) {
  let d = version << 12;
  while (bitLength(d) >= 13) {
    d ^= 0x1f25 << (bitLength(d) - 13);
  }
  return (version << 12) | d;
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v++) {
    const [, totalData] = VERSION_TABLE_M[v];
    const headerBytes = v < 10 ? 2 : 3;
    if (byteLen <= totalData - headerBytes) return v;
  }
  return 10;
}

function buildCodewords(bytes, version) {
  const [, totalData, ecPerBlock, b1Count, b1Data, b2Count, b2Data] = VERSION_TABLE_M[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  // Byte mode (0100)
  pushBits(0b0100, 4);
  pushBits(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = totalData * 8;
  const term = Math.min(4, maxBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    data.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (data.length < totalData) {
    data.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  const blocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < b1Count; i++) {
    const slice = data.slice(offset, offset + b1Data);
    offset += b1Data;
    blocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, ecPerBlock));
  }
  for (let i = 0; i < b2Count; i++) {
    const slice = data.slice(offset, offset + b2Data);
    offset += b2Data;
    blocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, ecPerBlock));
  }

  const result = [];
  const maxDataLen = Math.max(b1Data, b2Data);
  for (let i = 0; i < maxDataLen; i++) {
    for (const b of blocks) {
      if (i < b.length) result.push(b[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      result.push(ec[i]);
    }
  }
  return result;
}

function createBaseMatrix(version) {
  const size = VERSION_TABLE_M[version][0];
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunc = Array.from({ length: size }, () => new Array(size).fill(false));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = val;
      isFunc[r][c] = true;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inInner));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const pos = ALIGN_POS[version];
  for (const r0 of pos) {
    for (const c0 of pos) {
      if (isFunc[r0][c0]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const isDark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFunc(r0 + dr, c0 + dc, isDark);
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Version info (V7+)
  if (version >= 7) {
    const vBits = getVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  return { size, modules, isFunc };
}

function placeData(modules, isFunc, codewords) {
  const size = modules.length;
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let up = true;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) {
      const r = up ? size - 1 - i : i;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFunc[r][c]) {
          let dark = false;
          if (bitIdx < totalBits) {
            dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          modules[r][c] = dark;
        }
      }
    }
    up = !up;
  }
}

function applyMask(modules, isFunc, mask) {
  const size = modules.length;
  const cond = (r, c) => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunc[r][c] && cond(r, c)) {
        modules[r][c] = !modules[r][c];
      }
    }
  }
  // Write format bits (ISO/IEC 18004: bit 14 MSB -> bit 0 LSB)
  const fmt = getFormatBits(mask);
  for (let i = 0; i < 6; i++) {
    const bit = ((fmt >>> i) & 1) === 1;
    modules[i][8] = bit;
    modules[8][size - 1 - i] = bit;
  }
  modules[7][8] = ((fmt >>> 6) & 1) === 1;
  modules[8][size - 7] = ((fmt >>> 6) & 1) === 1;
  modules[8][8] = ((fmt >>> 7) & 1) === 1;
  modules[8][size - 8] = ((fmt >>> 7) & 1) === 1;
  modules[8][7] = ((fmt >>> 8) & 1) === 1;
  modules[size - 7][8] = ((fmt >>> 8) & 1) === 1;
  for (let i = 9; i < 15; i++) {
    const bit = ((fmt >>> i) & 1) === 1;
    modules[8][14 - i] = bit;
    modules[size - 15 + i][8] = bit;
  }
}

function penaltyScore(modules) {
  const size = modules.length;
  let score = 0;
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        score += 3;
      }
    }
  }
  return score;
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  const version = chooseVersion(bytes.length);
  const codewords = buildCodewords(bytes, version);
  const { size, modules: base, isFunc } = createBaseMatrix(version);
  placeData(base, isFunc, codewords);

  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix = null;

  for (let mask = 0; mask < 8; mask++) {
    const copy = base.map((row) => [...row]);
    applyMask(copy, isFunc, mask);
    const sc = penaltyScore(copy);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = mask;
      bestMatrix = copy;
    }
  }

  return bestMatrix || base;
}

export function drawQrToPdf(doc, text, x, y, sizeMm) {
  const matrix = generateQrMatrix(text);
  const n = matrix.length;
  // Standard 4-module quiet zone around the QR code for reliable scanning
  const mod = sizeMm / (n + 8);
  const quiet = mod * 4;
  doc.setFillColor(255, 255, 255);
  doc.rect(x, y, sizeMm, sizeMm, 'F');

  doc.setFillColor(0, 0, 0);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        doc.rect(x + quiet + c * mod, y + quiet + r * mod, mod + 0.03, mod + 0.03, 'F');
      }
    }
  }
}
