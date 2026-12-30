/**
 * BeadCraft Built-in Sample Pet Illustrations (Canvas-generated, 0 external assets)
 * Instant 0.1s startup demo: Cute Shiba Inu & Calico Cat portraits.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BeadSamples = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function drawShiba(ctx, s) {
    // Soft sky-blue studio backdrop so smart background removal also shines
    ctx.fillStyle = '#DCF0FA';
    ctx.fillRect(0, 0, s, s);

    // Subtle decorative sparkles
    ctx.fillStyle = '#FFF5B8';
    const stars = [[0.14, 0.16, 0.032], [0.86, 0.18, 0.028], [0.16, 0.78, 0.024]];
    for (const [rx, ry, rr] of stars) {
      ctx.beginPath();
      ctx.arc(rx * s, ry * s, rr * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shoulders / body
    ctx.fillStyle = '#E69138';
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.92 * s, 0.30 * s, 0.22 * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Cream chest fluff
    ctx.fillStyle = '#FFF6E8';
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.92 * s, 0.18 * s, 0.16 * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Red coral collar / bandana
    ctx.fillStyle = '#E54434';
    ctx.beginPath();
    ctx.moveTo(0.28 * s, 0.76 * s);
    ctx.quadraticCurveTo(0.5 * s, 0.87 * s, 0.72 * s, 0.76 * s);
    ctx.lineTo(0.68 * s, 0.86 * s);
    ctx.quadraticCurveTo(0.5 * s, 0.97 * s, 0.32 * s, 0.86 * s);
    ctx.closePath();
    ctx.fill();

    // Gold bell on collar
    ctx.fillStyle = '#F7C631';
    ctx.beginPath();
    ctx.arc(0.5 * s, 0.88 * s, 0.052 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7A4322';
    ctx.beginPath();
    ctx.arc(0.5 * s, 0.895 * s, 0.015 * s, 0, Math.PI * 2);
    ctx.fill();

    // Left Ear (outer golden-orange)
    ctx.fillStyle = '#D97B29';
    ctx.beginPath();
    ctx.moveTo(0.18 * s, 0.44 * s);
    ctx.lineTo(0.21 * s, 0.14 * s);
    ctx.lineTo(0.41 * s, 0.28 * s);
    ctx.closePath();
    ctx.fill();

    // Left Ear (inner pink)
    ctx.fillStyle = '#F7AFC0';
    ctx.beginPath();
    ctx.moveTo(0.22 * s, 0.40 * s);
    ctx.lineTo(0.24 * s, 0.22 * s);
    ctx.lineTo(0.36 * s, 0.31 * s);
    ctx.closePath();
    ctx.fill();

    // Right Ear (outer golden-orange)
    ctx.fillStyle = '#D97B29';
    ctx.beginPath();
    ctx.moveTo(0.82 * s, 0.44 * s);
    ctx.lineTo(0.79 * s, 0.14 * s);
    ctx.lineTo(0.59 * s, 0.28 * s);
    ctx.closePath();
    ctx.fill();

    // Right Ear (inner pink)
    ctx.fillStyle = '#F7AFC0';
    ctx.beginPath();
    ctx.moveTo(0.78 * s, 0.40 * s);
    ctx.lineTo(0.76 * s, 0.22 * s);
    ctx.lineTo(0.64 * s, 0.31 * s);
    ctx.closePath();
    ctx.fill();

    // Head base (warm Shiba orange)
    ctx.fillStyle = '#EA9437';
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.52 * s, 0.34 * s, 0.29 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy cheeks outline
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.58 * s, 0.37 * s, 0.22 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shiba iconic cream face mask (lower cheeks + muzzle)
    ctx.fillStyle = '#FFF6E8';
    ctx.beginPath();
    ctx.ellipse(0.36 * s, 0.62 * s, 0.18 * s, 0.15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(0.64 * s, 0.62 * s, 0.18 * s, 0.15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(0.50 * s, 0.66 * s, 0.21 * s, 0.15 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream eyebrow dots (Shiba trademark!)
    ctx.fillStyle = '#FFF6E8';
    ctx.beginPath();
    ctx.ellipse(0.38 * s, 0.42 * s, 0.042 * s, 0.028 * s, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0.62 * s, 0.42 * s, 0.042 * s, 0.028 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Rosy blush cheeks
    ctx.fillStyle = '#F7AFC0';
    ctx.beginPath();
    ctx.ellipse(0.27 * s, 0.60 * s, 0.055 * s, 0.036 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0.73 * s, 0.60 * s, 0.055 * s, 0.036 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy dark eyes
    ctx.fillStyle = '#1B1C1E';
    ctx.beginPath();
    ctx.arc(0.36 * s, 0.51 * s, 0.048 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.64 * s, 0.51 * s, 0.048 * s, 0, Math.PI * 2);
    ctx.fill();

    // Eye white catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0.345 * s, 0.492 * s, 0.018 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.625 * s, 0.492 * s, 0.018 * s, 0, Math.PI * 2);
    ctx.fill();

    // Cute dark nose
    ctx.fillStyle = '#1B1C1E';
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.58 * s, 0.048 * s, 0.034 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Happy Shiba smile
    ctx.strokeStyle = '#3A2318';
    ctx.lineWidth = 0.022 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.5 * s, 0.61 * s);
    ctx.lineTo(0.5 * s, 0.65 * s);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0.455 * s, 0.65 * s, 0.045 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0.545 * s, 0.65 * s, 0.045 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Little pink tongue
    ctx.fillStyle = '#F2746B';
    ctx.beginPath();
    ctx.arc(0.5 * s, 0.695 * s, 0.032 * s, 0, Math.PI);
    ctx.fill();
  }

  function drawCalicoCat(ctx, s) {
    // Soft mint-cream backdrop
    ctx.fillStyle = '#C2F0D8';
    ctx.fillRect(0, 0, s, s);

    // Body
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.92 * s, 0.28 * s, 0.20 * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Blue bow / collar
    ctx.fillStyle = '#2B7DE0';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(0.32 * s, 0.77 * s, 0.36 * s, 0.09 * s, 0.04 * s)
      : ctx.fillRect(0.32 * s, 0.77 * s, 0.36 * s, 0.09 * s);
    ctx.fill();

    ctx.fillStyle = '#FCE24C';
    ctx.beginPath();
    ctx.arc(0.5 * s, 0.84 * s, 0.046 * s, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#F28228'; // orange left ear
    ctx.beginPath();
    ctx.moveTo(0.18 * s, 0.44 * s);
    ctx.lineTo(0.20 * s, 0.15 * s);
    ctx.lineTo(0.42 * s, 0.28 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3A3E45'; // dark charcoal right ear
    ctx.beginPath();
    ctx.moveTo(0.82 * s, 0.44 * s);
    ctx.lineTo(0.80 * s, 0.15 * s);
    ctx.lineTo(0.58 * s, 0.28 * s);
    ctx.closePath();
    ctx.fill();

    // Inner pink ears
    ctx.fillStyle = '#F7AFC0';
    ctx.beginPath();
    ctx.moveTo(0.23 * s, 0.39 * s);
    ctx.lineTo(0.24 * s, 0.23 * s);
    ctx.lineTo(0.36 * s, 0.31 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0.77 * s, 0.39 * s);
    ctx.lineTo(0.76 * s, 0.23 * s);
    ctx.lineTo(0.64 * s, 0.31 * s);
    ctx.closePath();
    ctx.fill();

    // White cat head
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.54 * s, 0.35 * s, 0.28 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Calico patches clipped to head
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0.5 * s, 0.54 * s, 0.35 * s, 0.28 * s, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#F28228';
    ctx.beginPath();
    ctx.arc(0.30 * s, 0.32 * s, 0.18 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3A3E45';
    ctx.beginPath();
    ctx.arc(0.72 * s, 0.33 * s, 0.17 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Blush
    ctx.fillStyle = '#F7AFC0';
    ctx.beginPath();
    ctx.ellipse(0.27 * s, 0.60 * s, 0.055 * s, 0.032 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0.73 * s, 0.60 * s, 0.055 * s, 0.032 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big bright eyes
    ctx.fillStyle = '#1B1C1E';
    ctx.beginPath();
    ctx.arc(0.36 * s, 0.52 * s, 0.052 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.64 * s, 0.52 * s, 0.052 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0.345 * s, 0.502 * s, 0.02 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.625 * s, 0.502 * s, 0.02 * s, 0, Math.PI * 2);
    ctx.fill();

    // Pink triangle nose
    ctx.fillStyle = '#F280A1';
    ctx.beginPath();
    ctx.moveTo(0.46 * s, 0.57 * s);
    ctx.lineTo(0.54 * s, 0.57 * s);
    ctx.lineTo(0.50 * s, 0.61 * s);
    ctx.closePath();
    ctx.fill();

    // Cat mouth "w"
    ctx.strokeStyle = '#3A3E45';
    ctx.lineWidth = 0.02 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0.46 * s, 0.63 * s, 0.04 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.54 * s, 0.63 * s, 0.04 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Whiskers
    ctx.strokeStyle = '#5D626B';
    ctx.lineWidth = 0.016 * s;
    ctx.beginPath();
    ctx.moveTo(0.14 * s, 0.54 * s); ctx.lineTo(0.24 * s, 0.56 * s);
    ctx.moveTo(0.13 * s, 0.61 * s); ctx.lineTo(0.24 * s, 0.61 * s);
    ctx.moveTo(0.86 * s, 0.54 * s); ctx.lineTo(0.76 * s, 0.56 * s);
    ctx.moveTo(0.87 * s, 0.61 * s); ctx.lineTo(0.76 * s, 0.61 * s);
    ctx.stroke();
  }

  function createSampleCanvas(type, size) {
    const s = size || 512;
    const canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    const ctx = canvas.getContext('2d');
    if (type === 'cat') {
      drawCalicoCat(ctx, s);
    } else {
      drawShiba(ctx, s);
    }
    return canvas;
  }

  return {
    createSampleCanvas: createSampleCanvas
  };
});
