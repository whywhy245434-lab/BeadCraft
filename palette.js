/**
 * BeadCraft Palette & Perceptual CIELAB (CIEDE2000) Color Engine
 * Zero dependencies, works in Browser (window.BeadPalette) and Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BeadPalette = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  // sRGB [0..255] -> CIELAB (D65 illuminant)
  function rgbToLab(r, g, b) {
    let sr = r / 255;
    let sg = g / 255;
    let sb = b / 255;

    sr = sr <= 0.04045 ? sr / 12.92 : Math.pow((sr + 0.055) / 1.055, 2.4);
    sg = sg <= 0.04045 ? sg / 12.92 : Math.pow((sg + 0.055) / 1.055, 2.4);
    sb = sb <= 0.04045 ? sb / 12.92 : Math.pow((sb + 0.055) / 1.055, 2.4);

    // Observer = 2 deg, Illuminant = D65
    let x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
    let y = (sr * 0.2126729 + sg * 0.7151522 + sb * 0.0721750) / 1.00000;
    let z = (sr * 0.0193339 + sg * 0.1191920 + sb * 0.9503041) / 1.08883;

    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    x = f(x);
    y = f(y);
    z = f(z);

    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }

  // Accurate CIEDE2000 perceptual color difference
  function deltaE2000(lab1, lab2) {
    const L1 = lab1[0], a1 = lab1[1], b1 = lab1[2];
    const L2 = lab2[0], a2 = lab2[1], b2 = lab2[2];

    const rad2deg = 180 / Math.PI;
    const deg2rad = Math.PI / 180;

    const C1 = Math.sqrt(a1 * a1 + b1 * b1);
    const C2 = Math.sqrt(a2 * a2 + b2 * b2);
    const Cbar = (C1 + C2) / 2;

    const Cbar7 = Math.pow(Cbar, 7);
    const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + 6103515625))); // 25^7

    const a1p = (1 + G) * a1;
    const a2p = (1 + G) * a2;
    const C1p = Math.sqrt(a1p * a1p + b1 * b1);
    const C2p = Math.sqrt(a2p * a2p + b2 * b2);

    const h1p = (C1p === 0) ? 0 : ((Math.atan2(b1, a1p) * rad2deg + 360) % 360);
    const h2p = (C2p === 0) ? 0 : ((Math.atan2(b2, a2p) * rad2deg + 360) % 360);

    const dLp = L2 - L1;
    const dCp = C2p - C1p;

    let dhp = 0;
    if (C1p * C2p !== 0) {
      if (Math.abs(h2p - h1p) <= 180) {
        dhp = h2p - h1p;
      } else if (h2p - h1p > 180) {
        dhp = h2p - h1p - 360;
      } else {
        dhp = h2p - h1p + 360;
      }
    }
    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * deg2rad);

    const Lbarp = (L1 + L2) / 2;
    const Cbarp = (C1p + C2p) / 2;

    let hbarp = h1p + h2p;
    if (C1p * C2p !== 0) {
      if (Math.abs(h1p - h2p) <= 180) {
        hbarp = (h1p + h2p) / 2;
      } else if (h1p + h2p < 360) {
        hbarp = (h1p + h2p + 360) / 2;
      } else {
        hbarp = (h1p + h2p - 360) / 2;
      }
    }

    const T = 1
      - 0.17 * Math.cos((hbarp - 30) * deg2rad)
      + 0.24 * Math.cos((2 * hbarp) * deg2rad)
      + 0.32 * Math.cos((3 * hbarp + 6) * deg2rad)
      - 0.20 * Math.cos((4 * hbarp - 63) * deg2rad);

    const dTheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2));
    const Cbarp7 = Math.pow(Cbarp, 7);
    const RC = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + 6103515625));

    const Lbarp50Sq = Math.pow(Lbarp - 50, 2);
    const SL = 1 + (0.015 * Lbarp50Sq) / Math.sqrt(20 + Lbarp50Sq);
    const SC = 1 + 0.045 * Cbarp;
    const SH = 1 + 0.015 * Cbarp * T;
    const RT = -Math.sin(2 * dTheta * deg2rad) * RC;

    const termL = dLp / SL;
    const termC = dCp / SC;
    const termH = dHp / SH;

    return Math.sqrt(
      termL * termL +
      termC * termC +
      termH * termH +
      RT * termC * termH
    );
  }

  function getContrastTextColor(rgb) {
    // Perceived relative luminance
    const yiq = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000;
    return yiq >= 142 ? '#111827' : '#FFFFFF';
  }

  function hydratePalette(rawList) {
    return rawList.map((item, idx) => {
      const rgb = hexToRgb(item.hex);
      const lab = rgbToLab(rgb[0], rgb[1], rgb[2]);
      return {
        index: idx,
        code: item.code,
        name: item.name,
        hex: item.hex.toUpperCase(),
        rgb: rgb,
        lab: lab,
        textColor: getContrastTextColor(rgb)
      };
    });
  }

  // Authentic MARD / 拼豆主流 48 色常用色卡
  const MARD_48_RAW = [
    // H 系列：黑白灰
    { code: 'H01', name: '纯白', hex: '#FFFFFF' },
    { code: 'H02', name: '奶白', hex: '#F7F3E8' },
    { code: 'H03', name: '浅灰', hex: '#D4D6D9' },
    { code: 'H04', name: '中灰', hex: '#9A9FA6' },
    { code: 'H05', name: '深灰', hex: '#5D626B' },
    { code: 'H07', name: '纯黑', hex: '#1B1C1E' },
    // A 系列：黄橙
    { code: 'A01', name: '淡黄', hex: '#FFF5B8' },
    { code: 'A03', name: '柠檬黄', hex: '#FCE24C' },
    { code: 'A05', name: '暖黄', hex: '#F7C631' },
    { code: 'A06', name: '金黄', hex: '#F2A526' },
    { code: 'A07', name: '橘黄', hex: '#F28228' },
    { code: 'A10', name: '橘红', hex: '#E85D2A' },
    // F 系列：红色
    { code: 'F01', name: '珊瑚红', hex: '#F2746B' },
    { code: 'F05', name: '正红', hex: '#D92B38' },
    { code: 'F08', name: '番茄红', hex: '#E54434' },
    { code: 'F10', name: '暗红', hex: '#8F212B' },
    // E 系列：粉色
    { code: 'E01', name: '淡粉', hex: '#FCE0E6' },
    { code: 'E03', name: '樱花粉', hex: '#F7AFC0' },
    { code: 'E05', name: '甜粉', hex: '#F280A1' },
    { code: 'E07', name: '玫红', hex: '#D93B7A' },
    // D 系列：紫色
    { code: 'D01', name: '淡紫', hex: '#E3D5F5' },
    { code: 'D03', name: '薰衣草', hex: '#B998E8' },
    { code: 'D06', name: '紫罗兰', hex: '#7D54C7' },
    { code: 'D09', name: '深紫', hex: '#492D7A' },
    // C 系列：蓝色
    { code: 'C01', name: '冰蓝', hex: '#DCF0FA' },
    { code: 'C03', name: '天蓝', hex: '#82C8F5' },
    { code: 'C05', name: '宝蓝', hex: '#2B7DE0' },
    { code: 'C07', name: '湖蓝', hex: '#2EA8CC' },
    { code: 'C09', name: '青绿', hex: '#4BC2B8' },
    { code: 'C10', name: '靛蓝', hex: '#244A99' },
    { code: 'C13', name: '藏青', hex: '#1B2A52' },
    // B 系列：绿色
    { code: 'B01', name: '薄荷绿', hex: '#C2F0D8' },
    { code: 'B03', name: '嫩绿', hex: '#A8E05F' },
    { code: 'B05', name: '草绿', hex: '#54B848' },
    { code: 'B07', name: '翠绿', hex: '#1E8F4E' },
    { code: 'B08', name: '墨绿', hex: '#165436' },
    { code: 'B12', name: '橄榄绿', hex: '#758238' },
    // G 系列：肤色与棕褐
    { code: 'G01', name: '浅肤', hex: '#FDE4CE' },
    { code: 'G03', name: '暖肤', hex: '#F5C7A3' },
    { code: 'G05', name: '浅驼', hex: '#E0A978' },
    { code: 'G07', name: '焦糖', hex: '#C97C42' },
    { code: 'G09', name: '浅棕', hex: '#A66334' },
    { code: 'G11', name: '栗棕', hex: '#7A4322' },
    { code: 'G13', name: '咖啡', hex: '#542E1B' },
    // M 系列：莫兰迪常用色
    { code: 'M01', name: '雾霾蓝', hex: '#7C9BB5' },
    { code: 'M05', name: '烟粉', hex: '#C996A1' },
    { code: 'M09', name: '奶茶', hex: '#C9B199' },
    { code: 'M12', name: '炭灰', hex: '#3A3E45' }
  ];

  // Authentic Perler 36 色经典色卡
  const PERLER_36_RAW = [
    { code: 'P01', name: '纯白 White', hex: '#FFFFFF' },
    { code: 'P02', name: '米白 Cream', hex: '#F3EBD3' },
    { code: 'P03', name: '明黄 Yellow', hex: '#F7DC3E' },
    { code: 'P04', name: '切达黄 Cheddar', hex: '#F5AF27' },
    { code: 'P05', name: '亮橙 Orange', hex: '#F06A24' },
    { code: 'P06', name: '正红 Red', hex: '#C9252D' },
    { code: 'P07', name: '铁锈红 Rust', hex: '#8F3329' },
    { code: 'P08', name: '腮红粉 Blush', hex: '#F7C2C7' },
    { code: 'P09', name: '泡泡粉 Bubblegum', hex: '#ED7BA8' },
    { code: 'P10', name: '洋红 Magenta', hex: '#D62872' },
    { code: 'P11', name: '薰衣草 Lavender', hex: '#A98CD9' },
    { code: 'P12', name: '深紫 Purple', hex: '#5F3691' },
    { code: 'P13', name: '藏蓝 Dark Blue', hex: '#1E3473' },
    { code: 'P14', name: '宝蓝 Cobalt', hex: '#2866C9' },
    { code: 'P15', name: '天蓝 Light Blue', hex: '#5AB0E8' },
    { code: 'P16', name: '绿松石 Turquoise', hex: '#1FA0B5' },
    { code: 'P17', name: '薄荷蓝 Toothpaste', hex: '#9EE0D8' },
    { code: 'P18', name: '浅绿 Pastel Green', hex: '#94DB9C' },
    { code: 'P19', name: '猕猴桃 Kiwi', hex: '#80C738' },
    { code: 'P20', name: '亮绿 Bright Green', hex: '#249E48' },
    { code: 'P21', name: '深绿 Dark Green', hex: '#145E37' },
    { code: 'P22', name: '橄榄绿 Olive', hex: '#6B7334' },
    { code: 'P23', name: '桃肤 Peach', hex: '#F5C4A6' },
    { code: 'P24', name: '沙色 Sand', hex: '#DFB68A' },
    { code: 'P25', name: '浅驼 Tan', hex: '#C49464' },
    { code: 'P26', name: '奶油糖 Butterscotch', hex: '#D6893A' },
    { code: 'P27', name: '浅棕 Light Brown', hex: '#965A33' },
    { code: 'P28', name: '棕色 Brown', hex: '#5E3422' },
    { code: 'P29', name: '浅灰 Light Grey', hex: '#C4C7CC' },
    { code: 'P30', name: '中灰 Grey', hex: '#888D94' },
    { code: 'P31', name: '深灰 Dark Grey', hex: '#4B4F57' },
    { code: 'P32', name: '纯黑 Black', hex: '#191A1C' },
    { code: 'P33', name: '蓝紫 Periwinkle', hex: '#6E85D1' },
    { code: 'P34', name: '梅子紫 Plum', hex: '#8C3B6E' },
    { code: 'P35', name: '珊瑚粉 Flamingo', hex: '#F28B82' },
    { code: 'P36', name: '蔓越莓 Cranapple', hex: '#7D1E32' }
  ];

  const PALETTES = {
    mard48: {
      id: 'mard48',
      name: 'MARD 48色常用色卡',
      shortName: 'MARD 48色',
      colors: hydratePalette(MARD_48_RAW)
    },
    perler36: {
      id: 'perler36',
      name: 'Perler 36色经典色卡',
      shortName: 'Perler 36色',
      colors: hydratePalette(PERLER_36_RAW)
    }
  };

  function getPalette(id) {
    return PALETTES[id] || PALETTES.mard48;
  }

  function findClosestColor(r, g, b, paletteColors) {
    const lab = rgbToLab(r, g, b);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < paletteColors.length; i++) {
      const d = deltaE2000(lab, paletteColors[i].lab);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return { index: bestIdx, color: paletteColors[bestIdx], deltaE: bestDist };
  }

  return {
    PALETTES: PALETTES,
    getPalette: getPalette,
    hexToRgb: hexToRgb,
    rgbToLab: rgbToLab,
    deltaE2000: deltaE2000,
    findClosestColor: findClosestColor,
    getContrastTextColor: getContrastTextColor
  };
});
