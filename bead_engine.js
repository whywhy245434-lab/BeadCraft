/**
 * BeadCraft Perceptual Image-to-Bead Engine
 * Area-averaged sampling, CIELAB/CIEDE2000 matching, rare-color consolidation,
 * smart border flood-fill background removal, and BOM calculation.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const paletteMod = require('./palette.js');
    module.exports = factory(paletteMod);
  } else {
    root.BeadEngine = factory(root.BeadPalette);
  }
})(typeof self !== 'undefined' ? self : this, function (BeadPalette) {
  'use strict';

  /**
   * Downsample source RGBA buffer into a (gridWidth x gridHeight) RGBA array
   * using area averaging (box filter). Supports center-crop when cropToFit is true.
   */
  function resampleImage(rgba, srcWidth, srcHeight, gridWidth, gridHeight, cropToFit) {
    let cropX = 0, cropY = 0, cropW = srcWidth, cropH = srcHeight;

    if (cropToFit) {
      const srcAspect = srcWidth / srcHeight;
      const dstAspect = gridWidth / gridHeight;
      if (srcAspect > dstAspect) {
        cropW = srcHeight * dstAspect;
        cropX = (srcWidth - cropW) / 2;
      } else if (srcAspect < dstAspect) {
        cropH = srcWidth / dstAspect;
        cropY = (srcHeight - cropH) / 2;
      }
    }

    const out = new Uint8ClampedArray(gridWidth * gridHeight * 4);
    const scaleX = cropW / gridWidth;
    const scaleY = cropH / gridHeight;

    for (let gy = 0; gy < gridHeight; gy++) {
      const sy0 = Math.max(0, Math.floor(cropY + gy * scaleY));
      const sy1 = Math.min(srcHeight, Math.max(sy0 + 1, Math.ceil(cropY + (gy + 1) * scaleY)));

      for (let gx = 0; gx < gridWidth; gx++) {
        const sx0 = Math.max(0, Math.floor(cropX + gx * scaleX));
        const sx1 = Math.min(srcWidth, Math.max(sx0 + 1, Math.ceil(cropX + (gx + 1) * scaleX)));

        let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
        let opaqueCount = 0;
        let totalCount = 0;

        for (let sy = sy0; sy < sy1; sy++) {
          const rowOff = sy * srcWidth * 4;
          for (let sx = sx0; sx < sx1; sx++) {
            const idx = rowOff + sx * 4;
            const a = rgba[idx + 3];
            totalCount++;
            aSum += a;
            if (a > 24) {
              const w = a / 255;
              rSum += rgba[idx] * w;
              gSum += rgba[idx + 1] * w;
              bSum += rgba[idx + 2] * w;
              opaqueCount += w;
            }
          }
        }

        const outIdx = (gy * gridWidth + gx) * 4;
        const avgAlpha = totalCount > 0 ? Math.round(aSum / totalCount) : 0;
        if (opaqueCount > 0 && avgAlpha >= 64) {
          out[outIdx] = Math.round(rSum / opaqueCount);
          out[outIdx + 1] = Math.round(gSum / opaqueCount);
          out[outIdx + 2] = Math.round(bSum / opaqueCount);
          out[outIdx + 3] = 255;
        } else {
          out[outIdx] = 0;
          out[outIdx + 1] = 0;
          out[outIdx + 2] = 0;
          out[outIdx + 3] = 0;
        }
      }
    }
    return out;
  }

  /**
   * Smart border-connected background removal in CIELAB space.
   * Estimates background color from corners, then flood-fills from edges within ΔE tolerance.
   */
  function createBackgroundMask(sampledRgba, width, height, tolerance) {
    const total = width * height;
    const mask = new Uint8Array(total); // 1 = transparent/background, 0 = foreground

    // Collect corner Lab samples (only opaque corners)
    const corners = [
      0,
      width - 1,
      (height - 1) * width,
      height * width - 1
    ];
    const cornerLabs = [];
    for (let i = 0; i < corners.length; i++) {
      const p = corners[i] * 4;
      if (sampledRgba[p + 3] >= 128) {
        cornerLabs.push(BeadPalette.rgbToLab(sampledRgba[p], sampledRgba[p + 1], sampledRgba[p + 2]));
      }
    }

    // Mark already-transparent pixels
    for (let i = 0; i < total; i++) {
      if (sampledRgba[i * 4 + 3] < 128) {
        mask[i] = 1;
      }
    }

    if (cornerLabs.length === 0) return mask;

    // Seed BFS from all border pixels that match any corner Lab within tolerance
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0, tail = 0;

    const tol = typeof tolerance === 'number' ? tolerance : 14;
    const labs = new Array(total);
    for (let i = 0; i < total; i++) {
      if (mask[i] === 0) {
        const p = i * 4;
        labs[i] = BeadPalette.rgbToLab(sampledRgba[p], sampledRgba[p + 1], sampledRgba[p + 2]);
      }
    }

    function matchesCorner(lab) {
      for (let c = 0; c < cornerLabs.length; c++) {
        if (BeadPalette.deltaE2000(lab, cornerLabs[c]) <= tol) return true;
      }
      return false;
    }

    function tryEnqueue(idx) {
      if (visited[idx]) return;
      if (mask[idx] === 1 || (labs[idx] && matchesCorner(labs[idx]))) {
        visited[idx] = 1;
        mask[idx] = 1;
        queue[tail++] = idx;
      }
    }

    for (let x = 0; x < width; x++) {
      tryEnqueue(x);
      tryEnqueue((height - 1) * width + x);
    }
    for (let y = 1; y < height - 1; y++) {
      tryEnqueue(y * width);
      tryEnqueue(y * width + (width - 1));
    }

    // BFS flood fill
    const stepTol = tol * 0.85;
    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % width;
      const cy = (cur - cx) / width;
      const curLab = labs[cur];

      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < width - 1 ? cur + 1 : -1,
        cy > 0 ? cur - width : -1,
        cy < height - 1 ? cur + width : -1
      ];

      for (let n = 0; n < 4; n++) {
        const nxt = neighbors[n];
        if (nxt < 0 || visited[nxt]) continue;
        if (mask[nxt] === 1) {
          visited[nxt] = 1;
          queue[tail++] = nxt;
          continue;
        }
        const nLab = labs[nxt];
        if (!nLab) continue;
        if (matchesCorner(nLab) || (curLab && BeadPalette.deltaE2000(curLab, nLab) <= stepTol && matchesCorner(curLab))) {
          visited[nxt] = 1;
          mask[nxt] = 1;
          queue[tail++] = nxt;
        }
      }
    }

    return mask;
  }

  /**
   * Merge rare / stray colors until unique color count <= maxColors
   * AND optionally eliminate 1-2 bead stray noise when colors exceed 6.
   */
  function consolidateRareColors(cells, paletteColors, maxColors, minStrayCount) {
    const limit = Math.max(2, Math.min(paletteColors.length, maxColors || 16));
    const strayThreshold = typeof minStrayCount === 'number' ? minStrayCount : 2;

    // Count frequencies
    const counts = new Int32Array(paletteColors.length);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (c >= 0) counts[c]++;
    }

    function getActiveIndices() {
      const active = [];
      for (let i = 0; i < counts.length; i++) {
        if (counts[i] > 0) active.push(i);
      }
      return active;
    }

    let active = getActiveIndices();
    while (active.length > limit || (active.length > 6 && active.some((idx) => counts[idx] <= strayThreshold && active.length > Math.min(limit, 8)))) {
      // Find rarest color
      let rarestIdx = active[0];
      for (let i = 1; i < active.length; i++) {
        if (counts[active[i]] < counts[rarestIdx]) {
          rarestIdx = active[i];
        }
      }

      // If we are already within limit and the rarest color is above stray threshold, stop
      if (active.length <= limit && counts[rarestIdx] > strayThreshold) {
        break;
      }

      // Find perceptually closest remaining active palette color
      let bestTarget = -1;
      let bestDist = Infinity;
      const srcLab = paletteColors[rarestIdx].lab;
      for (let i = 0; i < active.length; i++) {
        const cand = active[i];
        if (cand === rarestIdx) continue;
        const d = BeadPalette.deltaE2000(srcLab, paletteColors[cand].lab);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = cand;
        }
      }

      if (bestTarget < 0) break;

      // Remap all pixels of rarestIdx -> bestTarget
      for (let i = 0; i < cells.length; i++) {
        if (cells[i] === rarestIdx) {
          cells[i] = bestTarget;
        }
      }
      counts[bestTarget] += counts[rarestIdx];
      counts[rarestIdx] = 0;

      active = getActiveIndices();
    }

    return cells;
  }

  /**
   * Main conversion pipeline: RGBA ImageData -> BeadGrid
   */
  function generateBeadGrid(rgba, srcWidth, srcHeight, options) {
    const opts = options || {};
    const paletteObj = BeadPalette.getPalette(opts.paletteId || 'mard48');
    const paletteColors = paletteObj.colors;

    const gridWidth = Math.max(8, Math.min(100, Math.round(opts.gridWidth || 29)));
    const gridHeight = opts.gridHeight
      ? Math.max(8, Math.min(100, Math.round(opts.gridHeight)))
      : Math.max(8, Math.min(100, Math.round((gridWidth * srcHeight) / srcWidth)));

    const cropToFit = opts.cropToFit !== undefined ? !!opts.cropToFit : (opts.gridHeight !== undefined);
    const removeBg = !!opts.removeBg;
    const maxColors = opts.maxColors || 16;

    const sampled = resampleImage(rgba, srcWidth, srcHeight, gridWidth, gridHeight, cropToFit);
    const bgMask = removeBg ? createBackgroundMask(sampled, gridWidth, gridHeight, opts.bgTolerance || 14) : null;

    const cells = new Int16Array(gridWidth * gridHeight);
    for (let i = 0; i < cells.length; i++) {
      const p = i * 4;
      const alpha = sampled[p + 3];
      if (removeBg && (alpha < 128 || (bgMask && bgMask[i] === 1))) {
        cells[i] = -1; // empty / transparent
      } else {
        // Composite semi-transparent over white if removeBg is false
        let r = sampled[p], g = sampled[p + 1], b = sampled[p + 2];
        if (alpha < 128) {
          r = 255; g = 255; b = 255;
        }
        const match = BeadPalette.findClosestColor(r, g, b, paletteColors);
        cells[i] = match.index;
      }
    }

    consolidateRareColors(cells, paletteColors, maxColors, opts.minStrayCount !== undefined ? opts.minStrayCount : 2);

    return {
      width: gridWidth,
      height: gridHeight,
      paletteId: paletteObj.id,
      paletteName: paletteObj.name,
      paletteShortName: paletteObj.shortName,
      cells: cells
    };
  }

  /**
   * Compute Bill of Materials (BOM) from a BeadGrid
   */
  function computeBOM(grid) {
    const paletteObj = BeadPalette.getPalette(grid.paletteId);
    const colors = paletteObj.colors;
    const counts = new Int32Array(colors.length);
    let totalBeads = 0;
    let emptyCount = 0;

    for (let i = 0; i < grid.cells.length; i++) {
      const idx = grid.cells[i];
      if (idx >= 0 && idx < colors.length) {
        counts[idx]++;
        totalBeads++;
      } else {
        emptyCount++;
      }
    }

    const items = [];
    for (let i = 0; i < colors.length; i++) {
      if (counts[i] > 0) {
        items.push({
          colorIndex: i,
          color: colors[i],
          count: counts[i],
          percent: totalBeads > 0 ? (counts[i] / totalBeads) * 100 : 0
        });
      }
    }

    items.sort((a, b) => b.count - a.count || a.color.code.localeCompare(b.color.code));

    const boardsX = Math.ceil(grid.width / 29);
    const boardsY = Math.ceil(grid.height / 29);

    return {
      items: items,
      uniqueColors: items.length,
      totalBeads: totalBeads,
      emptyCount: emptyCount,
      totalCells: grid.width * grid.height,
      boardsX: boardsX,
      boardsY: boardsY,
      totalBoards: boardsX * boardsY
    };
  }

  /**
   * Format copy-ready Chinese shopping BOM text
   */
  function formatBOMText(grid, bom) {
    const lines = [
      `【BeadCraft 拼豆侠 · 拼豆色号采购清单】`,
      `图纸尺寸：${grid.width} × ${grid.height} 豆（需 29×29 标准板 ${bom.boardsX}×${bom.boardsY} = ${bom.totalBoards} 块）`,
      `使用色卡：${grid.paletteName}`,
      `总计豆数：${bom.totalBeads} 颗（共 ${bom.uniqueColors} 种颜色）`,
      `--------------------------------`
    ];
    for (let i = 0; i < bom.items.length; i++) {
      const it = bom.items[i];
      lines.push(`${String(i + 1).padStart(2, '0')}. ${it.color.code} ${it.color.name} (${it.color.hex}) —— ${it.count} 颗`);
    }
    lines.push(`--------------------------------`);
    lines.push(`提示：建议按各色号多备 10% 余量，由 BeadCraft 拼豆侠 本地生成。`);
    return lines.join('\n');
  }

  return {
    resampleImage: resampleImage,
    createBackgroundMask: createBackgroundMask,
    consolidateRareColors: consolidateRareColors,
    generateBeadGrid: generateBeadGrid,
    computeBOM: computeBOM,
    formatBOMText: formatBOMText
  };
});
