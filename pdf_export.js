/**
 * BeadCraft High-Res Blueprint Renderer & Pure-JS Zero-CDN PDF 1.4 Builder
 * Works in Browser (window.BeadPdfExport) and Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const paletteMod = require('./palette.js');
    module.exports = factory(paletteMod);
  } else {
    root.BeadPdfExport = factory(root.BeadPalette);
  }
})(typeof self !== 'undefined' ? self : this, function (BeadPalette) {
  'use strict';

  /**
   * Render a crisp print-ready high-res blueprint Canvas with:
   * - Title & metadata header
   * - Row/Column numbers on all 4 sides
   * - Color codes inside every bead
   * - 29x29 pegboard divider lines
   * - Color legend / BOM table at the bottom
   */
  function renderBlueprintCanvas(grid, bom, options) {
    const opts = options || {};
    const showCodes = opts.showCodes !== false;
    const showBoardLines = opts.showBoardLines !== false;
    const palette = BeadPalette.getPalette(grid.paletteId);
    const colors = palette.colors;

    // Choose crisp cell pixel size so output is sharp (roughly 1400-2200px wide)
    const cellSize = grid.width <= 32 ? 42 : (grid.width <= 54 ? 32 : 26);
    const rulerSize = Math.max(26, Math.round(cellSize * 0.8));
    const padX = 48;
    const headerH = 96;
    const gridPxW = grid.width * cellSize;
    const gridPxH = grid.height * cellSize;

    const canvasW = Math.max(960, gridPxW + rulerSize * 2 + padX * 2);
    const gridOriginX = Math.round((canvasW - gridPxW) / 2);
    const gridOriginY = headerH + rulerSize + 12;

    // Legend layout at bottom
    const legendTop = gridOriginY + gridPxH + rulerSize + 36;
    const legendCols = canvasW >= 1400 ? 5 : (canvasW >= 1100 ? 4 : 3);
    const legendRowH = 44;
    const legendRows = Math.ceil(bom.items.length / legendCols);
    const legendSectionH = 48 + legendRows * legendRowH + 44;

    const canvasH = legendTop + legendSectionH;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');

    const fontSans = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif';

    // Background paper
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Subtle top accent bar
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(0, 0, canvasW, 8);

    // Header Title
    ctx.fillStyle = '#111827';
    ctx.font = `700 30px ${fontSans}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('BeadCraft · 拼豆侠图纸', padX, 46);

    // Header Meta
    ctx.fillStyle = '#4B5563';
    ctx.font = `500 18px ${fontSans}`;
    const metaText = `尺寸 ${grid.width}×${grid.height} 豆  |  ${grid.paletteName}  |  总计 ${bom.totalBeads} 颗  |  共 ${bom.uniqueColors} 色  |  需 ${bom.boardsX}×${bom.boardsY} 块标准板`;
    ctx.fillText(metaText, padX, 80);

    // Subtle checkerboard backdrop for transparent/empty cells
    ctx.fillStyle = '#F9FAFB';
    ctx.fillRect(gridOriginX, gridOriginY, gridPxW, gridPxH);

    // Draw beads
    const codeFontSize = Math.max(9, Math.floor(cellSize * 0.30));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const cIdx = grid.cells[y * grid.width + x];
        const px = gridOriginX + x * cellSize;
        const py = gridOriginY + y * cellSize;

        if (cIdx < 0) {
          // Empty cell light cross-hatch
          ctx.fillStyle = ((x + y) % 2 === 0) ? '#F3F4F6' : '#FFFFFF';
          ctx.fillRect(px, py, cellSize, cellSize);
          continue;
        }

        const color = colors[cIdx];
        ctx.fillStyle = color.hex;
        ctx.fillRect(px, py, cellSize, cellSize);

        // Subtle circular bead contour
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px + cellSize / 2, py + cellSize / 2, cellSize * 0.44, 0, Math.PI * 2);
        ctx.stroke();

        // Color code text
        if (showCodes) {
          ctx.fillStyle = color.textColor;
          ctx.font = `700 ${codeFontSize}px ${fontSans}`;
          ctx.fillText(color.code, px + cellSize / 2, py + cellSize / 2 + 0.5);
        }
      }
    }

    // Fine 1-bead grid lines
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= grid.width; x++) {
      const gx = gridOriginX + x * cellSize + 0.5;
      ctx.moveTo(gx, gridOriginY);
      ctx.lineTo(gx, gridOriginY + gridPxH);
    }
    for (let y = 0; y <= grid.height; y++) {
      const gy = gridOriginY + y * cellSize + 0.5;
      ctx.moveTo(gridOriginX, gy);
      ctx.lineTo(gridOriginX + gridPxW, gy);
    }
    ctx.stroke();

    // Every 5 beads subtle guide lines
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 5; x < grid.width; x += 5) {
      if (showBoardLines && x % 29 === 0) continue;
      const gx = gridOriginX + x * cellSize;
      ctx.moveTo(gx, gridOriginY);
      ctx.lineTo(gx, gridOriginY + gridPxH);
    }
    for (let y = 5; y < grid.height; y += 5) {
      if (showBoardLines && y % 29 === 0) continue;
      const gy = gridOriginY + y * cellSize;
      ctx.moveTo(gridOriginX, gy);
      ctx.lineTo(gridOriginX + gridPxW, gy);
    }
    ctx.stroke();

    // 29x29 Pegboard divider lines
    if (showBoardLines) {
      ctx.save();
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      for (let x = 29; x < grid.width; x += 29) {
        const gx = gridOriginX + x * cellSize;
        ctx.moveTo(gx, gridOriginY - 8);
        ctx.lineTo(gx, gridOriginY + gridPxH + 8);
      }
      for (let y = 29; y < grid.height; y += 29) {
        const gy = gridOriginY + y * cellSize;
        ctx.moveTo(gridOriginX - 8, gy);
        ctx.lineTo(gridOriginX + gridPxW + 8, gy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Outer bold border
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.strokeRect(gridOriginX, gridOriginY, gridPxW, gridPxH);

    // Row & Column Rulers (1-indexed)
    const rulerFontSize = Math.max(10, Math.floor(cellSize * 0.34));
    ctx.fillStyle = '#374151';
    ctx.font = `600 ${rulerFontSize}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let x = 0; x < grid.width; x++) {
      const cx = gridOriginX + x * cellSize + cellSize / 2;
      const label = String(x + 1);
      ctx.fillText(label, cx, gridOriginY - rulerSize / 2);
      ctx.fillText(label, cx, gridOriginY + gridPxH + rulerSize / 2);
    }

    for (let y = 0; y < grid.height; y++) {
      const cy = gridOriginY + y * cellSize + cellSize / 2;
      const label = String(y + 1);
      ctx.fillText(label, gridOriginX - rulerSize / 2, cy);
      ctx.fillText(label, gridOriginX + gridPxW + rulerSize / 2, cy);
    }

    // Bottom Legend / BOM Table
    ctx.fillStyle = '#111827';
    ctx.font = `700 22px ${fontSans}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`色号采购清单 (共 ${bom.uniqueColors} 色 · ${bom.totalBeads} 颗豆)`, padX, legendTop + 14);

    const usableW = canvasW - padX * 2;
    const colW = usableW / legendCols;

    for (let i = 0; i < bom.items.length; i++) {
      const it = bom.items[i];
      const col = i % legendCols;
      const row = Math.floor(i / legendCols);
      const bx = padX + col * colW;
      const by = legendTop + 44 + row * legendRowH;

      // Card background
      ctx.fillStyle = '#FAF9F6';
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, colW - 12, legendRowH - 8);
      ctx.strokeRect(bx, by, colW - 12, legendRowH - 8);

      // Color swatch
      ctx.fillStyle = it.color.hex;
      ctx.fillRect(bx + 8, by + 6, 24, 24);
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.strokeRect(bx + 8, by + 6, 24, 24);

      // Code + name
      ctx.fillStyle = '#111827';
      ctx.font = `700 15px ${fontSans}`;
      ctx.textAlign = 'left';
      ctx.fillText(it.color.code, bx + 40, by + 18);

      ctx.fillStyle = '#4B5563';
      ctx.font = `500 14px ${fontSans}`;
      ctx.fillText(it.color.name, bx + 80, by + 18);

      // Count on right
      ctx.fillStyle = '#E11D48';
      ctx.font = `700 15px ${fontSans}`;
      ctx.textAlign = 'right';
      ctx.fillText(`${it.count} 颗`, bx + colW - 22, by + 18);
    }

    // Footer watermark
    ctx.fillStyle = '#9CA3AF';
    ctx.font = `500 13px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('Generated locally by BeadCraft · 拼豆侠 (Zero-Upload Browser Studio)', canvasW / 2, canvasH - 18);

    return canvas;
  }

  /**
   * Convert an ASCII string to Uint8Array
   */
  function asciiToBytes(str) {
    const arr = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      arr[i] = str.charCodeAt(i) & 0xff;
    }
    return arr;
  }

  /**
   * Extract raw JPEG Uint8Array from an HTML5 Canvas
   */
  function canvasToJpegBytes(canvas, quality) {
    const dataUrl = canvas.toDataURL('image/jpeg', typeof quality === 'number' ? quality : 0.92);
    const base64 = dataUrl.split(',')[1];
    const binStr = atob(base64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Pure-JS Zero-CDN PDF 1.4 Generator embedding a JPEG image onto A4 (595.28 x 841.89 pt)
   * @param {Uint8Array} jpegBytes
   * @param {number} imgWidth
   * @param {number} imgHeight
   * @returns {Uint8Array} Valid PDF 1.4 binary
   */
  function buildPdfFromJpeg(jpegBytes, imgWidth, imgHeight) {
    const pageW = 595.28; // A4 portrait width in pt
    const pageH = 841.89; // A4 portrait height in pt
    const margin = 24;

    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;
    const scale = Math.min(maxW / imgWidth, maxH / imgHeight);
    const drawW = (imgWidth * scale).toFixed(2);
    const drawH = (imgHeight * scale).toFixed(2);
    const offsetX = ((pageW - imgWidth * scale) / 2).toFixed(2);
    const offsetY = ((pageH - imgHeight * scale) / 2).toFixed(2);

    const contentStream = `q\n${drawW} 0 0 ${drawH} ${offsetX} ${offsetY} cm\n/Im0 Do\nQ\n`;
    const contentBytes = asciiToBytes(contentStream);

    const chunks = [];
    const offsets = [0]; // object 0 is free
    let byteLength = 0;

    function pushBytes(u8) {
      chunks.push(u8);
      byteLength += u8.length;
    }

    function pushStr(s) {
      pushBytes(asciiToBytes(s));
    }

    // Header
    pushStr('%PDF-1.4\n');
    pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A])); // binary comment

    // Obj 1: Catalog
    offsets.push(byteLength);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Obj 2: Pages
    offsets.push(byteLength);
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    // Obj 3: Page
    offsets.push(byteLength);
    pushStr(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
    );

    // Obj 4: Image XObject (DCTDecode / JPEG)
    offsets.push(byteLength);
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    // Obj 5: Page Content Stream
    offsets.push(byteLength);
    pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');

    // XRef table
    const xrefOffset = byteLength;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i < offsets.length; i++) {
      pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }

    // Trailer
    pushStr(
      `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    );

    // Concatenate chunks
    const out = new Uint8Array(byteLength);
    let pos = 0;
    for (let i = 0; i < chunks.length; i++) {
      out.set(chunks[i], pos);
      pos += chunks[i].length;
    }
    return out;
  }

  /**
   * High-level helper: Blueprint Canvas -> A4 PDF Blob
   */
  function exportBlueprintPdfBlob(grid, bom, options) {
    const canvas = renderBlueprintCanvas(grid, bom, options);
    const jpegBytes = canvasToJpegBytes(canvas, 0.92);
    const pdfBytes = buildPdfFromJpeg(jpegBytes, canvas.width, canvas.height);
    return new Blob([pdfBytes], { type: 'application/pdf' });
  }

  return {
    renderBlueprintCanvas: renderBlueprintCanvas,
    canvasToJpegBytes: canvasToJpegBytes,
    buildPdfFromJpeg: buildPdfFromJpeg,
    exportBlueprintPdfBlob: exportBlueprintPdfBlob
  };
});
