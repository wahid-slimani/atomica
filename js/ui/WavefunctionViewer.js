/**
 * ═══════════════════════════════════════════════════
 * WAVEFUNCTION VIEWER — 2D R(r) and |Y|² Plots
 * ═══════════════════════════════════════════════════
 *
 * Renders onto the #wavefunction-canvas:
 *   - Radial wavefunction R_nl(r)
 *   - Radial probability distribution r²|R|²
 *   - Angular probability |Y_lm|²
 *   - Interactive axes, labels, nodes marked
 */

const WavefunctionViewer = (function() {
  'use strict';

  let canvas, ctx;
  let currentN = 1, currentL = 0, currentM = 0, currentZ = 1;
  let plotMode = 'radial-probability'; // 'radial' | 'radial-probability' | 'angular'

  const PADDING = { top: 20, right: 20, bottom: 35, left: 50 };
  const COLORS = {
    axis: '#555',
    grid: '#222',
    wavefunction: '#64ffda',
    probability: '#ff6b9d',
    nodes: '#ff4444',
    text: '#aaa',
    bg: '#0a0a14',
  };

  /**
   * Initialize the canvas
   */
  function init() {
    canvas = document.getElementById('wavefunction-canvas');
    if (!canvas) return;

    ctx = canvas.getContext('2d');

    // Respond to orbital selection
    EventBus.on('orbital:select', function(data) {
      currentN = data.n;
      currentL = data.l;
      currentM = data.m;
      currentZ = data.z || 1;
      draw();
    });

    EventBus.on('element:loaded', function(data) {
      currentZ = data.z;
      draw();
    });

    // Handle resize
    const resizeObs = new ResizeObserver(function() {
      canvas.width = canvas.clientWidth * window.devicePixelRatio;
      canvas.height = canvas.clientHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      draw();
    });
    resizeObs.observe(canvas);

    // Plot mode buttons
    const btns = document.querySelectorAll('[data-plot-mode]');
    btns.forEach(btn => {
      btn.addEventListener('click', function() {
        plotMode = this.getAttribute('data-plot-mode');
        btns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        draw();
      });
    });
  }

  /**
   * Main draw function
   */
  function draw() {
    if (!ctx || !canvas) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    // Clear
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    const Zeff = ELEMENTS.getZeff(currentZ, currentN, currentL);

    switch (plotMode) {
      case 'radial':
        drawRadialWavefunction(w, h, Zeff);
        break;
      case 'radial-probability':
        drawRadialProbability(w, h, Zeff);
        break;
      case 'angular':
        drawAngularPlot(w, h);
        break;
    }
  }

  /**
   * Draw R_nl(r) radial wavefunction
   */
  function drawRadialWavefunction(w, h, Zeff) {
    const plotW = w - PADDING.left - PADDING.right;
    const plotH = h - PADDING.top - PADDING.bottom;

    const maxR = RadialFunctions.maxExtent(currentN, currentL, Zeff) * 1e12; // pm
    const steps = Math.min(plotW, 500);

    // Compute R(r) values
    const data = [];
    let maxVal = 0;
    for (let i = 0; i <= steps; i++) {
      const r = (i / steps) * maxR * 1e-12; // back to meters
      const R = RadialFunctions.R(currentN, currentL, r, Zeff);
      data.push({ r: i / steps * maxR, val: R });
      if (Math.abs(R) > maxVal) maxVal = Math.abs(R);
    }

    if (maxVal === 0) maxVal = 1;

    // Draw axes
    drawAxes(w, h, 'r (pm)', 'R_nl(r)', 0, maxR);

    // Draw zero line
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 0.5;
    const zeroY = PADDING.top + plotH / 2;
    ctx.beginPath();
    ctx.moveTo(PADDING.left, zeroY);
    ctx.lineTo(PADDING.left + plotW, zeroY);
    ctx.stroke();

    // Plot R(r)
    ctx.strokeStyle = COLORS.wavefunction;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const x = PADDING.left + (i / steps) * plotW;
      const y = PADDING.top + plotH / 2 - (data[i].val / maxVal) * (plotH / 2) * 0.9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Mark nodes
    markNodes(data, plotW, plotH, maxVal, 'val');

    // Title
    drawTitle(w, 'R_{' + currentN + ',' + currentL + '}(r)');
  }

  /**
   * Draw r²|R_nl(r)|² radial probability density
   */
  function drawRadialProbability(w, h, Zeff) {
    const plotW = w - PADDING.left - PADDING.right;
    const plotH = h - PADDING.top - PADDING.bottom;

    const maxR = RadialFunctions.maxExtent(currentN, currentL, Zeff) * 1e12;
    const steps = Math.min(plotW, 500);

    const data = [];
    let maxVal = 0;
    for (let i = 0; i <= steps; i++) {
      const r = (i / steps) * maxR * 1e-12;
      const P = RadialFunctions.radialProbability(currentN, currentL, r, Zeff);
      data.push({ r: i / steps * maxR, val: P });
      if (P > maxVal) maxVal = P;
    }

    if (maxVal === 0) maxVal = 1;

    drawAxes(w, h, 'r (pm)', 'r² |R|²', 0, maxR);

    // Fill under curve
    ctx.fillStyle = 'rgba(100, 255, 218, 0.1)';
    ctx.beginPath();
    ctx.moveTo(PADDING.left, PADDING.top + plotH);
    for (let i = 0; i <= steps; i++) {
      const x = PADDING.left + (i / steps) * plotW;
      const y = PADDING.top + plotH - (data[i].val / maxVal) * plotH * 0.9;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(PADDING.left + plotW, PADDING.top + plotH);
    ctx.closePath();
    ctx.fill();

    // Line
    ctx.strokeStyle = COLORS.probability;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const x = PADDING.left + (i / steps) * plotW;
      const y = PADDING.top + plotH - (data[i].val / maxVal) * plotH * 0.9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Mark most probable radius
    const rMP = RadialFunctions.mostProbableRadius(currentN, currentL, Zeff) * 1e12;
    if (rMP > 0 && rMP < maxR) {
      const xMP = PADDING.left + (rMP / maxR) * plotW;
      ctx.strokeStyle = '#ffaa00';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(xMP, PADDING.top);
      ctx.lineTo(xMP, PADDING.top + plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#ffaa00';
      ctx.font = '10px Inter';
      ctx.fillText('r_mp=' + rMP.toFixed(0) + 'pm', xMP + 3, PADDING.top + 12);
    }

    drawTitle(w, 'r² |R_{' + currentN + ',' + currentL + '}|²');
  }

  /**
   * Draw angular probability |Y_lm|² polar plot
   */
  function drawAngularPlot(w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const maxRad = Math.min(w, h) / 2 - 40;

    // Get max |Y|² for normalization
    const maxY = SphericalHarmonics.maxAbsY(currentL, currentM);
    if (maxY === 0) return;

    const steps = 360;

    // Draw circular grid
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 0.5;
    for (let r = 0.25; r <= 1; r += 0.25) {
      ctx.beginPath();
      ctx.arc(cx, cy, maxRad * r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cross hairs
    ctx.beginPath();
    ctx.moveTo(cx - maxRad, cy);
    ctx.lineTo(cx + maxRad, cy);
    ctx.moveTo(cx, cy - maxRad);
    ctx.lineTo(cx, cy + maxRad);
    ctx.stroke();

    // Plot |Y(θ,0)|² in the xz-plane (φ=0)
    ctx.strokeStyle = COLORS.wavefunction;
    ctx.fillStyle = 'rgba(100, 255, 218, 0.15)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const Y = SphericalHarmonics.Y(currentL, currentM, theta, 0);
      const Ysq = (Y * Y) / (maxY * maxY);
      const r = Ysq * maxRad;

      const x = cx + r * Math.sin(theta);
      const y = cy - r * Math.cos(theta);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Labels
    ctx.fillStyle = COLORS.text;
    ctx.font = '10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('z', cx, cy - maxRad - 8);
    ctx.fillText('-z', cx, cy + maxRad + 14);
    ctx.fillText('x', cx + maxRad + 12, cy + 4);
    ctx.fillText('-x', cx - maxRad - 12, cy + 4);

    drawTitle(w, '|Y_{' + currentL + ',' + currentM + '}|²');
  }

  // ── Helper Drawing Functions ──

  function drawAxes(w, h, xLabel, yLabel, xMin, xMax) {
    const plotW = w - PADDING.left - PADDING.right;
    const plotH = h - PADDING.top - PADDING.bottom;

    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1;

    // Y axis
    ctx.beginPath();
    ctx.moveTo(PADDING.left, PADDING.top);
    ctx.lineTo(PADDING.left, PADDING.top + plotH);
    ctx.stroke();

    // X axis
    ctx.beginPath();
    ctx.moveTo(PADDING.left, PADDING.top + plotH);
    ctx.lineTo(PADDING.left + plotW, PADDING.top + plotH);
    ctx.stroke();

    // Labels
    ctx.fillStyle = COLORS.text;
    ctx.font = '10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(xLabel, PADDING.left + plotW / 2, h - 5);

    ctx.save();
    ctx.translate(12, PADDING.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    // X tick marks
    const nTicks = 5;
    for (let i = 0; i <= nTicks; i++) {
      const x = PADDING.left + (i / nTicks) * plotW;
      const val = xMin + (i / nTicks) * (xMax - xMin);
      ctx.fillText(val.toFixed(0), x, PADDING.top + plotH + 14);
    }
  }

  function markNodes(data, plotW, plotH, maxVal, key) {
    // Find zero crossings
    for (let i = 1; i < data.length; i++) {
      if (data[i - 1][key] * data[i][key] < 0) {
        const x = PADDING.left + (i / data.length) * plotW;
        const y = PADDING.top + plotH / 2;
        ctx.fillStyle = COLORS.nodes;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawTitle(w, title) {
    ctx.fillStyle = '#888';
    ctx.font = '11px JetBrains Mono';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 14);
  }

  /**
   * Set plot mode externally
   */
  function setPlotMode(mode) {
    plotMode = mode;
    draw();
  }

  return {
    init,
    draw,
    setPlotMode,
  };
})();

if (typeof window !== 'undefined') {
  window.WavefunctionViewer = WavefunctionViewer;
}
