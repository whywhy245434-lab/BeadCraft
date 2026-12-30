/**
 * BeadCraft · 拼豆侠 Main Interactive Studio App
 * 100% browser-local, zero-CDN.
 */
(function () {
  'use strict';

  const state = {
    sourceCanvas: null,
    sourceLabel: '内置柴犬',
    paletteId: 'mard48',
    presetSize: 29, // 29, 50, 58, or null for custom
    gridWidth: 29,
    maxColors: 16,
    removeBg: false,
    showCodes: true,
    showBoardLines: true,

    grid: null,
    bom: null,
    undoStack: [],

    tool: 'paint', // 'paint' | 'erase' | 'pick'
    activeColorIndex: 0,
    zoom: 1,
    isPointerDown: false,
    pointerButton: 0,
    strokeSnapshot: null,
    strokeDirty: false,
    hoverCell: null
  };

  // DOM References
  const $ = (id) => document.getElementById(id);
  const el = {
    fileInput: $('fileInput'),
    btnUploadTop: $('btnUploadTop'),
    dropzone: $('dropzone'),
    previewCanvas: $('previewCanvas'),
    sourceLabel: $('sourceLabel'),
    btnSampleShiba: $('btnSampleShiba'),
    btnSampleCat: $('btnSampleCat'),

    palMard: $('palMard'),
    palPerler: $('palPerler'),
    presetBtns: Array.from(document.querySelectorAll('.preset-btn')),
    widthSlider: $('widthSlider'),
    widthValue: $('widthValue'),
    maxColorsSlider: $('maxColorsSlider'),
    maxColorsValue: $('maxColorsValue'),
    toggleRemoveBg: $('toggleRemoveBg'),
    toggleShowCodes: $('toggleShowCodes'),
    toggleBoardLines: $('toggleBoardLines'),

    toolPaint: $('toolPaint'),
    toolErase: $('toolErase'),
    toolPick: $('toolPick'),
    btnColorPicker: $('btnColorPicker'),
    activeSwatch: $('activeSwatch'),
    activeColorLabel: $('activeColorLabel'),
    palettePopover: $('palettePopover'),
    btnClosePopover: $('btnClosePopover'),
    paletteGrid: $('paletteGrid'),
    btnUndo: $('btnUndo'),
    undoCount: $('undoCount'),
    btnResetEdits: $('btnResetEdits'),

    btnZoomOut: $('btnZoomOut'),
    btnZoomIn: $('btnZoomIn'),
    btnZoomFit: $('btnZoomFit'),
    zoomLabel: $('zoomLabel'),
    canvasViewport: $('canvasViewport'),
    beadCanvas: $('beadCanvas'),
    hoverInfo: $('hoverInfo'),
    gridMetaInfo: $('gridMetaInfo'),

    statTotalBeads: $('statTotalBeads'),
    statColors: $('statColors'),
    statBoards: $('statBoards'),
    bomList: $('bomList'),
    btnCopyBom: $('btnCopyBom'),
    btnExportPng: $('btnExportPng'),
    btnExportPdf: $('btnExportPdf'),
    toast: $('toast')
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2200);
  }

  function getActivePalette() {
    return window.BeadPalette.getPalette(state.paletteId);
  }

  // Compute interactive canvas cell layout
  function getCanvasMetrics() {
    const grid = state.grid;
    if (!grid) return { cellSize: 22, ruler: 24, cssW: 600, cssH: 600 };

    const vpW = Math.max(320, el.canvasViewport.clientWidth - 40);
    const vpH = Math.max(320, el.canvasViewport.clientHeight - 40);
    const baseRuler = 24;
    const fitCell = Math.floor(Math.min((vpW - baseRuler) / grid.width, (vpH - baseRuler) / grid.height));
    const baseCell = Math.max(12, Math.min(28, fitCell));
    const cellSize = Math.max(10, Math.round(baseCell * state.zoom));
    const ruler = Math.max(20, Math.min(30, Math.round(cellSize * 0.95)));
    const cssW = ruler + grid.width * cellSize + 2;
    const cssH = ruler + grid.height * cellSize + 2;
    return { cellSize, ruler, cssW, cssH };
  }

  function drawPreviewThumb() {
    if (!state.sourceCanvas) return;
    const dst = el.previewCanvas;
    const ctx = dst.getContext('2d');
    ctx.clearRect(0, 0, dst.width, dst.height);
    // Cover-crop preview
    const sw = state.sourceCanvas.width;
    const sh = state.sourceCanvas.height;
    const scale = Math.max(dst.width / sw, dst.height / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.drawImage(state.sourceCanvas, (dst.width - dw) / 2, (dst.height - dh) / 2, dw, dh);
    el.sourceLabel.textContent = state.sourceLabel;
  }

  function rebuildFromSource() {
    if (!state.sourceCanvas) return;
    const srcCtx = state.sourceCanvas.getContext('2d', { willReadFrequently: true });
    const imgData = srcCtx.getImageData(0, 0, state.sourceCanvas.width, state.sourceCanvas.height);

    const opts = {
      paletteId: state.paletteId,
      gridWidth: state.gridWidth,
      gridHeight: state.presetSize ? state.presetSize : undefined,
      cropToFit: !!state.presetSize,
      maxColors: state.maxColors,
      removeBg: state.removeBg
    };

    state.grid = window.BeadEngine.generateBeadGrid(
      imgData.data,
      state.sourceCanvas.width,
      state.sourceCanvas.height,
      opts
    );
    state.undoStack = [];
    updateUndoUI();
    recomputeAndRender();
  }

  function recomputeAndRender() {
    if (!state.grid) return;
    state.bom = window.BeadEngine.computeBOM(state.grid);

    // Ensure activeColorIndex is valid in current palette
    const pal = getActivePalette();
    if (state.activeColorIndex >= pal.colors.length) {
      state.activeColorIndex = state.bom.items.length > 0 ? state.bom.items[0].colorIndex : 0;
    }

    renderActiveColorUI();
    renderBOM();
    renderBeadCanvas();
  }

  function renderBeadCanvas() {
    const grid = state.grid;
    if (!grid) return;

    const pal = getActivePalette();
    const colors = pal.colors;
    const { cellSize, ruler, cssW, cssH } = getCanvasMetrics();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const canvas = el.beadCanvas;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const fontSans = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';

    // White background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cssW, cssH);

    // Ruler header strips
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, cssW, ruler);
    ctx.fillRect(0, 0, ruler, cssH);

    // Ruler numbers
    ctx.fillStyle = '#6B7280';
    const rulerFont = Math.max(8, Math.min(11, Math.floor(cellSize * 0.42)));
    ctx.font = `600 ${rulerFont}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const step = cellSize < 15 ? 5 : 1;
    for (let x = 0; x < grid.width; x++) {
      if (step === 1 || (x + 1) % 5 === 0 || x === 0) {
        ctx.fillText(String(x + 1), ruler + x * cellSize + cellSize / 2, ruler / 2);
      }
    }
    for (let y = 0; y < grid.height; y++) {
      if (step === 1 || (y + 1) % 5 === 0 || y === 0) {
        ctx.fillText(String(y + 1), ruler / 2, ruler + y * cellSize + cellSize / 2);
      }
    }

    // Draw beads
    const showCodes = state.showCodes && cellSize >= 14;
    const codeFont = Math.max(7, Math.floor(cellSize * 0.30));

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const cIdx = grid.cells[y * grid.width + x];
        const px = ruler + x * cellSize;
        const py = ruler + y * cellSize;

        if (cIdx < 0) {
          ctx.fillStyle = ((x + y) % 2 === 0) ? '#F3F4F6' : '#FFFFFF';
          ctx.fillRect(px, py, cellSize, cellSize);
          continue;
        }

        const color = colors[cIdx];
        ctx.fillStyle = color.hex;
        ctx.fillRect(px, py, cellSize, cellSize);

        // Subtle Perler bead ring shading
        if (cellSize >= 14) {
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px + cellSize / 2, py + cellSize / 2, cellSize * 0.43, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (showCodes) {
          ctx.fillStyle = color.textColor;
          ctx.font = `700 ${codeFont}px ${fontSans}`;
          ctx.fillText(color.code, px + cellSize / 2, py + cellSize / 2 + 0.5);
        }
      }
    }

    // Fine cell grid lines
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.14)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let x = 0; x <= grid.width; x++) {
      const gx = ruler + x * cellSize + 0.5;
      ctx.moveTo(gx, ruler);
      ctx.lineTo(gx, ruler + grid.height * cellSize);
    }
    for (let y = 0; y <= grid.height; y++) {
      const gy = ruler + y * cellSize + 0.5;
      ctx.moveTo(ruler, gy);
      ctx.lineTo(ruler + grid.width * cellSize, gy);
    }
    ctx.stroke();

    // 5-bead subtle guides
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let x = 5; x < grid.width; x += 5) {
      if (state.showBoardLines && x % 29 === 0) continue;
      const gx = ruler + x * cellSize;
      ctx.moveTo(gx, ruler);
      ctx.lineTo(gx, ruler + grid.height * cellSize);
    }
    for (let y = 5; y < grid.height; y += 5) {
      if (state.showBoardLines && y % 29 === 0) continue;
      const gy = ruler + y * cellSize;
      ctx.moveTo(ruler, gy);
      ctx.lineTo(ruler + grid.width * cellSize, gy);
    }
    ctx.stroke();

    // 29x29 Pegboard divider lines
    if (state.showBoardLines) {
      ctx.save();
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let x = 29; x < grid.width; x += 29) {
        const gx = ruler + x * cellSize;
        ctx.moveTo(gx, ruler);
        ctx.lineTo(gx, ruler + grid.height * cellSize);
      }
      for (let y = 29; y < grid.height; y += 29) {
        const gy = ruler + y * cellSize;
        ctx.moveTo(ruler, gy);
        ctx.lineTo(ruler + grid.width * cellSize, gy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Hover highlight
    if (state.hoverCell) {
      const hx = ruler + state.hoverCell.x * cellSize;
      const hy = ruler + state.hoverCell.y * cellSize;
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 2;
      ctx.strokeRect(hx + 1, hy + 1, cellSize - 2, cellSize - 2);
    }

    // Outer frame
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ruler, ruler, grid.width * cellSize, grid.height * cellSize);

    el.gridMetaInfo.textContent = `${grid.width} × ${grid.height} 豆 · ${grid.paletteShortName}`;
    el.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  function renderBOM() {
    const bom = state.bom;
    if (!bom) return;

    el.statTotalBeads.textContent = String(bom.totalBeads);
    el.statColors.textContent = String(bom.uniqueColors);
    el.statBoards.textContent = `${bom.boardsX}×${bom.boardsY}`;

    const maxCount = bom.items.length > 0 ? bom.items[0].count : 1;
    el.bomList.innerHTML = '';

    for (const item of bom.items) {
      const li = document.createElement('li');
      li.className = 'bom-item' + (item.colorIndex === state.activeColorIndex && state.tool === 'paint' ? ' active' : '');
      li.dataset.colorIndex = String(item.colorIndex);
      const pct = Math.max(4, Math.round((item.count / maxCount) * 100));

      li.innerHTML = `
        <span class="bom-swatch" style="background:${item.color.hex};color:${item.color.textColor}">${item.color.code}</span>
        <div class="bom-info">
          <div class="bom-title">
            <span>${item.color.code}</span>
            <span class="bom-name">${item.color.name}</span>
          </div>
          <div class="bom-bar-track">
            <div class="bom-bar-fill" style="width:${pct}%;background:${item.color.hex === '#FFFFFF' ? '#9CA3AF' : item.color.hex}"></div>
          </div>
        </div>
        <span class="bom-count">${item.count} 颗</span>
      `;

      li.addEventListener('click', () => {
        state.activeColorIndex = item.colorIndex;
        setTool('paint');
        renderActiveColorUI();
        renderBOM();
        showToast(`已选中画笔色号：${item.color.code} ${item.color.name}`);
      });

      el.bomList.appendChild(li);
    }
  }

  function renderActiveColorUI() {
    const pal = getActivePalette();
    const color = pal.colors[state.activeColorIndex] || pal.colors[0];
    el.activeSwatch.style.background = color.hex;
    el.activeColorLabel.textContent = `${color.code} ${color.name}`;
  }

  function renderPalettePopover() {
    const pal = getActivePalette();
    el.paletteGrid.innerHTML = '';
    pal.colors.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pal-swatch' + (idx === state.activeColorIndex ? ' selected' : '');
      btn.style.background = c.hex;
      btn.style.color = c.textColor;
      btn.title = `${c.code} ${c.name} (${c.hex})`;
      btn.textContent = c.code;
      btn.addEventListener('click', () => {
        state.activeColorIndex = idx;
        setTool('paint');
        renderActiveColorUI();
        renderBOM();
        el.palettePopover.classList.add('hidden');
      });
      el.paletteGrid.appendChild(btn);
    });
  }

  function setTool(toolName) {
    state.tool = toolName;
    el.toolPaint.classList.toggle('active', toolName === 'paint');
    el.toolErase.classList.toggle('active', toolName === 'erase');
    el.toolPick.classList.toggle('active', toolName === 'pick');
  }

  function updateUndoUI() {
    el.btnUndo.disabled = state.undoStack.length === 0;
    el.undoCount.textContent = state.undoStack.length > 0 ? `(${state.undoStack.length})` : '';
  }

  function performUndo() {
    if (state.undoStack.length === 0 || !state.grid) return;
    state.grid.cells = state.undoStack.pop();
    updateUndoUI();
    recomputeAndRender();
    showToast('已撤销上一步手绘');
  }

  // Convert pointer event to grid cell (x, y)
  function pointerToCell(evt) {
    const grid = state.grid;
    if (!grid) return null;
    const rect = el.beadCanvas.getBoundingClientRect();
    const { cellSize, ruler } = getCanvasMetrics();
    const mx = evt.clientX - rect.left;
    const my = evt.clientY - rect.top;
    const gx = Math.floor((mx - ruler) / cellSize);
    const gy = Math.floor((my - ruler) / cellSize);
    if (gx < 0 || gy < 0 || gx >= grid.width || gy >= grid.height) return null;
    return { x: gx, y: gy };
  }

  function applyToolAt(cell, forceErase) {
    if (!cell || !state.grid) return;
    const idx = cell.y * state.grid.width + cell.x;
    const cur = state.grid.cells[idx];

    if (!forceErase && state.tool === 'pick') {
      if (cur >= 0) {
        state.activeColorIndex = cur;
        setTool('paint');
        renderActiveColorUI();
        renderBOM();
        const col = getActivePalette().colors[cur];
        showToast(`吸管取色：${col.code} ${col.name}`);
      }
      return;
    }

    const nextVal = (forceErase || state.tool === 'erase') ? -1 : state.activeColorIndex;
    if (cur !== nextVal) {
      state.grid.cells[idx] = nextVal;
      state.strokeDirty = true;
      renderBeadCanvas();
    }
  }

  // Load sample image
  function loadSample(type) {
    state.sourceCanvas = window.BeadSamples.createSampleCanvas(type, 512);
    state.sourceLabel = type === 'cat' ? '内置三花猫' : '内置柴犬';
    el.btnSampleShiba.classList.toggle('active', type !== 'cat');
    el.btnSampleCat.classList.toggle('active', type === 'cat');
    drawPreviewThumb();
    rebuildFromSource();
  }

  // Load user-uploaded local image file
  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择有效的图片文件（JPG / PNG / WebP）');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Normalize large photos down to max 1024px for crisp fast processing
        const maxDim = 1024;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxDim || h > maxDim) {
          const s = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * s);
          h = Math.round(h * s);
        }
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        state.sourceCanvas = off;
        state.sourceLabel = file.name.length > 12 ? file.name.slice(0, 10) + '…' : file.name;
        el.btnSampleShiba.classList.remove('active');
        el.btnSampleCat.classList.remove('active');
        drawPreviewThumb();
        rebuildFromSource();
        showToast('照片已本地加载并生成拼豆图纸');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function triggerDownload(blobOrUrl, filename) {
    const a = document.createElement('a');
    let revoke = false;
    if (blobOrUrl instanceof Blob) {
      a.href = URL.createObjectURL(blobOrUrl);
      revoke = true;
    } else {
      a.href = blobOrUrl;
    }
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) {
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }
  }

  function bindEvents() {
    // Upload triggers
    el.btnUploadTop.addEventListener('click', () => el.fileInput.click());
    el.dropzone.addEventListener('click', () => el.fileInput.click());
    el.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.fileInput.click();
      }
    });
    el.fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        loadImageFile(e.target.files[0]);
        e.target.value = '';
      }
    });

    // Drag & Drop
    ['dragenter', 'dragover'].forEach((ev) => {
      el.dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        el.dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      el.dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        el.dropzone.classList.remove('dragover');
      });
    });
    el.dropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) loadImageFile(file);
    });

    // Sample Switchers
    el.btnSampleShiba.addEventListener('click', () => loadSample('shiba'));
    el.btnSampleCat.addEventListener('click', () => loadSample('cat'));

    // Palette Switchers
    [el.palMard, el.palPerler].forEach((btn) => {
      btn.addEventListener('click', () => {
        state.paletteId = btn.dataset.palette;
        el.palMard.classList.toggle('active', state.paletteId === 'mard48');
        el.palPerler.classList.toggle('active', state.paletteId === 'perler36');
        state.activeColorIndex = 0;
        renderPalettePopover();
        rebuildFromSource();
      });
    });

    // Size Presets
    el.presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const size = parseInt(btn.dataset.preset, 10);
        state.presetSize = size;
        state.gridWidth = size;
        el.widthSlider.value = String(size);
        el.widthValue.textContent = `${size} 豆`;
        el.presetBtns.forEach((b) => b.classList.toggle('active', b === btn));
        rebuildFromSource();
      });
    });

    // Custom Width Slider
    el.widthSlider.addEventListener('input', () => {
      const w = parseInt(el.widthSlider.value, 10);
      state.gridWidth = w;
      state.presetSize = null;
      el.widthValue.textContent = `${w} 豆`;
      el.presetBtns.forEach((b) => b.classList.remove('active'));
      rebuildFromSource();
    });

    // Max Colors Consolidation Slider
    el.maxColorsSlider.addEventListener('input', () => {
      const val = parseInt(el.maxColorsSlider.value, 10);
      state.maxColors = val;
      el.maxColorsValue.textContent = `${val} 色`;
      rebuildFromSource();
    });

    // Toggles
    el.toggleRemoveBg.addEventListener('change', () => {
      state.removeBg = el.toggleRemoveBg.checked;
      rebuildFromSource();
    });
    el.toggleShowCodes.addEventListener('change', () => {
      state.showCodes = el.toggleShowCodes.checked;
      renderBeadCanvas();
    });
    el.toggleBoardLines.addEventListener('change', () => {
      state.showBoardLines = el.toggleBoardLines.checked;
      renderBeadCanvas();
    });

    // Tools
    el.toolPaint.addEventListener('click', () => setTool('paint'));
    el.toolErase.addEventListener('click', () => setTool('erase'));
    el.toolPick.addEventListener('click', () => setTool('pick'));

    el.btnColorPicker.addEventListener('click', (e) => {
      e.stopPropagation();
      renderPalettePopover();
      el.palettePopover.classList.toggle('hidden');
    });
    el.btnClosePopover.addEventListener('click', () => el.palettePopover.classList.add('hidden'));
    document.addEventListener('click', (e) => {
      if (!el.palettePopover.contains(e.target) && e.target !== el.btnColorPicker) {
        el.palettePopover.classList.add('hidden');
      }
    });

    el.btnUndo.addEventListener('click', performUndo);
    el.btnResetEdits.addEventListener('click', () => {
      rebuildFromSource();
      showToast('已重置为自动生成的图纸');
    });

    // Keyboard Ctrl+Z / Cmd+Z Undo
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        performUndo();
      }
    });

    // Zoom Controls
    el.btnZoomOut.addEventListener('click', () => {
      state.zoom = Math.max(0.6, +(state.zoom - 0.2).toFixed(2));
      renderBeadCanvas();
    });
    el.btnZoomIn.addEventListener('click', () => {
      state.zoom = Math.min(2.4, +(state.zoom + 0.2).toFixed(2));
      renderBeadCanvas();
    });
    el.btnZoomFit.addEventListener('click', () => {
      state.zoom = 1;
      renderBeadCanvas();
    });

    // Interactive Canvas Pointer Painting & Erasing
    el.beadCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

    el.beadCanvas.addEventListener('pointerdown', (e) => {
      const cell = pointerToCell(e);
      if (!cell || !state.grid) return;
      el.beadCanvas.setPointerCapture(e.pointerId);
      state.isPointerDown = true;
      state.pointerButton = e.button;
      state.strokeSnapshot = new Int16Array(state.grid.cells);
      state.strokeDirty = false;
      applyToolAt(cell, e.button === 2);
    });

    el.beadCanvas.addEventListener('pointermove', (e) => {
      const cell = pointerToCell(e);
      const prev = state.hoverCell;
      state.hoverCell = cell;

      if (cell && state.grid) {
        const cIdx = state.grid.cells[cell.y * state.grid.width + cell.x];
        if (cIdx >= 0) {
          const col = getActivePalette().colors[cIdx];
          el.hoverInfo.textContent = `行 ${cell.y + 1}, 列 ${cell.x + 1} · ${col.code} ${col.name} (${col.hex})`;
        } else {
          el.hoverInfo.textContent = `行 ${cell.y + 1}, 列 ${cell.x + 1} · 空白透明格`;
        }
      } else {
        el.hoverInfo.textContent = '点击或拖动豆格即可涂色微调 · 右键快速擦除';
      }

      if (state.isPointerDown && cell) {
        applyToolAt(cell, state.pointerButton === 2);
      } else if ((prev && !cell) || (!prev && cell) || (prev && cell && (prev.x !== cell.x || prev.y !== cell.y))) {
        renderBeadCanvas();
      }
    });

    const finishStroke = () => {
      if (!state.isPointerDown) return;
      state.isPointerDown = false;
      if (state.strokeDirty && state.strokeSnapshot) {
        state.undoStack.push(state.strokeSnapshot);
        if (state.undoStack.length > 40) state.undoStack.shift();
        updateUndoUI();
        recomputeAndRender();
      }
      state.strokeSnapshot = null;
      state.strokeDirty = false;
    };

    el.beadCanvas.addEventListener('pointerup', finishStroke);
    el.beadCanvas.addEventListener('pointercancel', finishStroke);
    el.beadCanvas.addEventListener('pointerleave', () => {
      state.hoverCell = null;
      renderBeadCanvas();
    });

    // Copy Shopping BOM
    el.btnCopyBom.addEventListener('click', async () => {
      if (!state.grid || !state.bom) return;
      const text = window.BeadEngine.formatBOMText(state.grid, state.bom);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast('已复制拼豆采购清单到剪贴板！');
      } catch (err) {
        showToast('复制失败，请手动选中清单');
      }
    });

    // Export High-Res Blueprint PNG
    el.btnExportPng.addEventListener('click', () => {
      if (!state.grid || !state.bom) return;
      const bpCanvas = window.BeadPdfExport.renderBlueprintCanvas(state.grid, state.bom, {
        showCodes: state.showCodes,
        showBoardLines: state.showBoardLines
      });
      const filename = `BeadCraft_${state.grid.width}x${state.grid.height}_${state.grid.paletteId}.png`;
      if (bpCanvas.toBlob) {
        bpCanvas.toBlob((blob) => {
          triggerDownload(blob, filename);
          showToast('高清带色号图纸 PNG 已导出！');
        }, 'image/png');
      } else {
        triggerDownload(bpCanvas.toDataURL('image/png'), filename);
        showToast('高清带色号图纸 PNG 已导出！');
      }
    });

    // Export A4 Printable PDF
    el.btnExportPdf.addEventListener('click', () => {
      if (!state.grid || !state.bom) return;
      const blob = window.BeadPdfExport.exportBlueprintPdfBlob(state.grid, state.bom, {
        showCodes: state.showCodes,
        showBoardLines: state.showBoardLines
      });
      const filename = `BeadCraft_${state.grid.width}x${state.grid.height}_${state.grid.paletteId}_A4.pdf`;
      triggerDownload(blob, filename);
      showToast('A4 打印图纸 PDF 已导出！');
    });

    window.addEventListener('resize', () => renderBeadCanvas());
  }

  // Boot immediately
  bindEvents();
  loadSample('shiba');
})();
