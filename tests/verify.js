#!/usr/bin/env node
'use strict';

const assert = require('assert');
const BeadPalette = require('../palette.js');
const BeadEngine = require('../bead_engine.js');
const BeadPdfExport = require('../pdf_export.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

console.log('Running BeadCraft automated verification suite...\n');

// 1. Palette definitions
test('MARD 48 & Perler 36 palettes have exact sizes and valid Lab values', () => {
  const mard = BeadPalette.getPalette('mard48');
  const perler = BeadPalette.getPalette('perler36');
  assert.strictEqual(mard.colors.length, 48, 'MARD should have 48 colors');
  assert.strictEqual(perler.colors.length, 36, 'Perler should have 36 colors');

  for (const c of [...mard.colors, ...perler.colors]) {
    assert.match(c.hex, /^#[0-9A-F]{6}$/);
    assert.strictEqual(c.lab.length, 3);
    assert.ok(Number.isFinite(c.lab[0]) && Number.isFinite(c.lab[1]) && Number.isFinite(c.lab[2]));
    assert.ok(c.textColor === '#111827' || c.textColor === '#FFFFFF');
  }
});

// 2. RGB -> CIELAB & CIEDE2000 perceptual matching accuracy
test('RGB -> CIELAB & CIEDE2000 perceptual color matching accuracy', () => {
  const mard = BeadPalette.getPalette('mard48').colors;
  const perler = BeadPalette.getPalette('perler36').colors;

  // White / Black / Tomato Red / Warm Yellow / Sky Blue
  const mWhite = BeadPalette.findClosestColor(255, 255, 255, mard);
  assert.strictEqual(mWhite.color.code, 'H01');
  assert.ok(mWhite.deltaE < 0.001, 'Exact white match should have deltaE ~ 0');

  const mBlack = BeadPalette.findClosestColor(20, 20, 22, mard);
  assert.strictEqual(mBlack.color.code, 'H07');

  const mTomato = BeadPalette.findClosestColor(229, 68, 52, mard);
  assert.strictEqual(mTomato.color.code, 'F08');
  assert.ok(mTomato.deltaE < 0.001);

  const mYellow = BeadPalette.findClosestColor(247, 198, 49, mard);
  assert.strictEqual(mYellow.color.code, 'A05');

  const pWhite = BeadPalette.findClosestColor(254, 254, 254, perler);
  assert.strictEqual(pWhite.color.code, 'P01');

  // Symmetry & non-negativity of CIEDE2000
  const labA = BeadPalette.rgbToLab(230, 80, 60);
  const labB = BeadPalette.rgbToLab(45, 160, 200);
  const dAB = BeadPalette.deltaE2000(labA, labB);
  const dBA = BeadPalette.deltaE2000(labB, labA);
  assert.ok(dAB > 20, 'Red vs cyan should have large perceptual deltaE');
  assert.ok(Math.abs(dAB - dBA) < 1e-6, 'CIEDE2000 must be symmetric');
});

// 3. Rare-color merging & BOM total == width * height
test('Rare-color merging respects maxColors and BOM total === width * height', () => {
  const w = 29, h = 29;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const mard = BeadPalette.getPalette('mard48').colors;

  // Fill with 18 distinct colors (many rare 1-2 pixel stray colors + 6 dominant blocks)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      let col;
      if (idx < 15) {
        // 15 single-pixel stray colors
        col = mard[(idx * 3) % mard.length].rgb;
      } else {
        const band = Math.floor((y / h) * 6);
        col = mard[band * 6].rgb;
      }
      rgba[idx * 4] = col[0];
      rgba[idx * 4 + 1] = col[1];
      rgba[idx * 4 + 2] = col[2];
      rgba[idx * 4 + 3] = 255;
    }
  }

  const grid = BeadEngine.generateBeadGrid(rgba, w, h, {
    paletteId: 'mard48',
    gridWidth: 29,
    gridHeight: 29,
    maxColors: 10,
    removeBg: false
  });

  const bom = BeadEngine.computeBOM(grid);
  assert.strictEqual(grid.width, 29);
  assert.strictEqual(grid.height, 29);
  assert.strictEqual(bom.totalBeads, 29 * 29, 'BOM totalBeads must equal width * height');
  assert.strictEqual(bom.emptyCount, 0);
  assert.ok(bom.uniqueColors <= 10, `Expected <= 10 colors, got ${bom.uniqueColors}`);

  const bomSum = bom.items.reduce((acc, it) => acc + it.count, 0);
  assert.strictEqual(bomSum, bom.totalBeads, 'Sum of BOM items must equal totalBeads');

  const text = BeadEngine.formatBOMText(grid, bom);
  assert.ok(text.includes('BeadCraft 拼豆侠'), 'BOM text should contain brand header');
  assert.ok(text.includes('841 颗'), 'BOM text should report 841 total beads');
});

// 4. Smart background removal preserves foreground and clears border background
test('Smart border flood-fill background removal clears outer background only', () => {
  const w = 29, h = 29;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const inCenter = x >= 8 && x <= 20 && y >= 8 && y <= 20;
      if (inCenter) {
        // Warm orange foreground
        rgba[p] = 234; rgba[p + 1] = 148; rgba[p + 2] = 55; rgba[p + 3] = 255;
      } else {
        // Ice blue background
        rgba[p] = 220; rgba[p + 1] = 240; rgba[p + 2] = 250; rgba[p + 3] = 255;
      }
    }
  }

  const grid = BeadEngine.generateBeadGrid(rgba, w, h, {
    paletteId: 'mard48',
    gridWidth: 29,
    gridHeight: 29,
    maxColors: 12,
    removeBg: true
  });
  const bom = BeadEngine.computeBOM(grid);
  assert.strictEqual(bom.totalBeads, 13 * 13, 'Foreground 13x13 block should remain intact');
  assert.strictEqual(bom.totalBeads + bom.emptyCount, 29 * 29);
  assert.strictEqual(grid.cells[0], -1, 'Top-left corner should be empty');
  assert.ok(grid.cells[14 * 29 + 14] >= 0, 'Center pixel should be filled');
});

// 5. Pure-JS PDF 1.4 builder output validation
test('Pure-JS A4 PDF 1.4 builder generates valid %PDF-1.4 binary', () => {
  // Minimal valid JPEG SOI/EOI stub bytes for structural PDF verification
  const fakeJpeg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0xFF, 0xD9]);
  const pdfBytes = BeadPdfExport.buildPdfFromJpeg(fakeJpeg, 1400, 1800);
  assert.ok(pdfBytes instanceof Uint8Array);
  assert.ok(pdfBytes.length > 300);

  const ascii = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(ascii.startsWith('%PDF-1.4\n'), 'PDF must start with %PDF-1.4');
  assert.ok(ascii.includes('/MediaBox [0 0 595.28 841.89]'), 'PDF must use A4 MediaBox');
  assert.ok(ascii.includes('/Filter /DCTDecode'), 'PDF must embed JPEG via DCTDecode');
  assert.ok(ascii.includes('/Width 1400 /Height 1800'), 'PDF must record image dimensions');
  assert.ok(ascii.includes('\nxref\n0 6\n'), 'PDF must include valid xref table for 6 entries');
  assert.ok(ascii.includes('trailer\n<< /Size 6 /Root 1 0 R >>'), 'PDF must include valid trailer');
  assert.ok(ascii.trimEnd().endsWith('%%EOF'), 'PDF must end with %%EOF');
});

console.log(`\nSummary: ${passed}/5 tests passed.`);
if (process.exitCode && process.exitCode !== 0) {
  process.exit(process.exitCode);
}
