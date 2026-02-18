/**
 * ═══════════════════════════════════════════════════
 * ENERGY DIAGRAM — Grotrian-style energy level overlay
 * ═══════════════════════════════════════════════════
 *
 * Draws a 2D energy level diagram showing:
 *   - Horizontal lines at each orbital energy level
 *   - Orbital labels (1s, 2s, 2p, 3s, etc.)
 *   - Electron dots on occupied orbitals
 *   - Energy values in eV
 */

const EnergyDiagram = (function() {
  'use strict';

  let canvas, ctx;
  let visible = false;

  // Colors
  const BG_COLOR = 'rgba(3, 3, 8, 0.85)';
  const LINE_COLOR = '#444';
  const TEXT_COLOR = '#ccc';
  const LABEL_COLOR = '#fff';
  const ORBITAL_COLORS = {
    0: '#3399ff',  // s - blue
    1: '#ff5555',  // p - red
    2: '#44cc66',  // d - green
    3: '#ffaa22',  // f - gold
  };
  const ELECTRON_COLOR = '#ffee44';

  function init() {
    canvas = document.getElementById('energy-diagram-canvas');
    if (!canvas) {
      // Create canvas overlay dynamically
      canvas = document.createElement('canvas');
      canvas.id = 'energy-diagram-canvas';
      canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:20;pointer-events:none;display:none;';
      var viewport = document.getElementById('viewport');
      if (viewport) {
        viewport.style.position = 'relative';
        viewport.appendChild(canvas);
      }
    }
    ctx = canvas.getContext('2d');

    // Listen for element changes
    EventBus.on('element:loaded', function(data) {
      if (visible && data.element) {
        draw(data.element);
      }
    });
  }

  function setVisible(vis) {
    visible = vis;
    if (canvas) {
      canvas.style.display = vis ? '' : 'none';
      if (vis) {
        var el = SceneManager.getCurrentElement();
        if (el) draw(el);
      }
    }
  }

  function draw(element) {
    if (!canvas || !ctx || !element) return;

    // Size canvas to parent
    var parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth * window.devicePixelRatio;
      canvas.height = parent.clientHeight * window.devicePixelRatio;
      canvas.style.width = parent.clientWidth + 'px';
      canvas.style.height = parent.clientHeight + 'px';
    }

    var W = canvas.width;
    var H = canvas.height;
    var dpr = window.devicePixelRatio || 1;

    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, W, H);

    // Get occupied orbitals
    var orbitals = QuantumNumbers.getOccupiedOrbitals(element);
    if (!orbitals || orbitals.length === 0) return;

    // Build energy data
    var levels = [];
    var usedLabels = new Set();
    for (var i = 0; i < orbitals.length; i++) {
      var orb = orbitals[i];
      var Zeff = ELEMENTS.getZeff(element.z, orb.n, orb.l);
      var energy = -CONSTANTS.RYDBERG_EV * Zeff * Zeff / (orb.n * orb.n);
      var label = QuantumNumbers.orbitalLabel(orb.n, orb.l);
      if (!usedLabels.has(label)) {
        levels.push({
          n: orb.n, l: orb.l,
          energy: energy,
          label: label,
          electrons: orb.count,
          capacity: 2 * (2 * orb.l + 1),
          Zeff: Zeff,
        });
        usedLabels.add(label);
      }
    }

    // Also add unoccupied virtual orbitals for n up to max+1
    var maxN = 0;
    for (var i = 0; i < levels.length; i++) {
      if (levels[i].n > maxN) maxN = levels[i].n;
    }
    var virtualN = Math.min(maxN + 2, 7);
    for (var n = 1; n <= virtualN; n++) {
      for (var l = 0; l < Math.min(n, 4); l++) {
        var label = QuantumNumbers.orbitalLabel(n, l);
        if (!usedLabels.has(label)) {
          var Zeff = ELEMENTS.getZeff(element.z, n, l);
          var energy = -CONSTANTS.RYDBERG_EV * Zeff * Zeff / (n * n);
          levels.push({
            n: n, l: l,
            energy: energy,
            label: label,
            electrons: 0,
            capacity: 2 * (2 * l + 1),
            Zeff: Zeff,
          });
          usedLabels.add(label);
        }
      }
    }

    // Sort by energy (most negative first = lowest)
    levels.sort(function(a, b) { return a.energy - b.energy; });

    // Layout
    var padL = 80 * dpr;
    var padR = 40 * dpr;
    var padT = 50 * dpr;
    var padB = 40 * dpr;
    var usableW = W - padL - padR;
    var usableH = H - padT - padB;

    // Energy range
    var minE = levels[0].energy;
    var maxE = 0; // ionization = 0 eV

    function yForEnergy(e) {
      // Map energy to y: minE → bottom, 0 → top
      var frac = (e - minE) / (maxE - minE);
      return padT + usableH * (1 - frac);
    }

    // Title
    ctx.fillStyle = LABEL_COLOR;
    ctx.font = 'bold ' + (16 * dpr) + 'px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(element.symbol + ' — Energy Levels', W / 2, 30 * dpr);

    // Draw energy axis
    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(padL - 10 * dpr, padT);
    ctx.lineTo(padL - 10 * dpr, padT + usableH);
    ctx.stroke();

    // Energy axis labels
    ctx.fillStyle = TEXT_COLOR;
    ctx.font = (10 * dpr) + 'px monospace';
    ctx.textAlign = 'right';
    var nTicks = 6;
    for (var t = 0; t <= nTicks; t++) {
      var e = minE + (maxE - minE) * t / nTicks;
      var y = yForEnergy(e);
      ctx.fillText(e.toFixed(1) + ' eV', padL - 15 * dpr, y + 4 * dpr);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
    }

    // Ionization line at 0 eV
    ctx.strokeStyle = '#ff444488';
    ctx.setLineDash([5 * dpr, 5 * dpr]);
    ctx.beginPath();
    ctx.moveTo(padL, yForEnergy(0));
    ctx.lineTo(W - padR, yForEnergy(0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff6666';
    ctx.font = (10 * dpr) + 'px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Ionization', W - padR + 5 * dpr, yForEnergy(0) + 4 * dpr);

    // Group levels by l for horizontal spread
    var lGroups = {};
    for (var i = 0; i < levels.length; i++) {
      var lv = levels[i];
      if (!lGroups[lv.l]) lGroups[lv.l] = [];
      lGroups[lv.l].push(lv);
    }

    var lKeys = Object.keys(lGroups).sort(function(a, b) { return a - b; });
    var numCols = lKeys.length;
    var colW = usableW / (numCols + 1);

    // Draw column headers (s, p, d, f)
    var letters = ['s', 'p', 'd', 'f'];
    ctx.font = 'bold ' + (14 * dpr) + 'px monospace';
    ctx.textAlign = 'center';
    for (var ci = 0; ci < lKeys.length; ci++) {
      var lVal = parseInt(lKeys[ci]);
      var cx = padL + (ci + 1) * colW;
      ctx.fillStyle = ORBITAL_COLORS[lVal] || '#888';
      ctx.fillText(letters[lVal] || '?', cx, padT - 10 * dpr);
    }

    // Draw each level
    var lineLen = colW * 0.6;
    ctx.font = (10 * dpr) + 'px monospace';

    for (var ci = 0; ci < lKeys.length; ci++) {
      var lVal = parseInt(lKeys[ci]);
      var cx = padL + (ci + 1) * colW;
      var group = lGroups[lVal];
      var orbColor = ORBITAL_COLORS[lVal] || '#888';

      for (var gi = 0; gi < group.length; gi++) {
        var lv = group[gi];
        var y = yForEnergy(lv.energy);

        // Draw level line
        ctx.strokeStyle = orbColor;
        ctx.lineWidth = 2 * dpr;
        ctx.globalAlpha = lv.electrons > 0 ? 1.0 : 0.35;
        ctx.beginPath();
        ctx.moveTo(cx - lineLen / 2, y);
        ctx.lineTo(cx + lineLen / 2, y);
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Label
        ctx.fillStyle = lv.electrons > 0 ? LABEL_COLOR : '#666';
        ctx.textAlign = 'left';
        ctx.fillText(lv.label, cx + lineLen / 2 + 4 * dpr, y + 4 * dpr);

        // Draw electron dots
        if (lv.electrons > 0) {
          var dotR = 3.5 * dpr;
          var spacing = 8 * dpr;
          var startX = cx - (lv.electrons - 1) * spacing / 2;
          for (var ei = 0; ei < lv.electrons; ei++) {
            var dx = startX + ei * spacing;
            // Spin up = upper half, spin down = lower half
            var dy = (ei < Math.ceil(lv.electrons / 2)) ? y - 5 * dpr : y + 5 * dpr;

            ctx.beginPath();
            ctx.arc(dx, dy, dotR, 0, 2 * Math.PI);
            ctx.fillStyle = ELECTRON_COLOR;
            ctx.fill();

            // Arrow for spin
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 1.5 * dpr;
            var arrowLen = 4 * dpr;
            var arrowDir = (ei < Math.ceil(lv.electrons / 2)) ? -1 : 1;
            ctx.beginPath();
            ctx.moveTo(dx, dy + arrowLen * arrowDir);
            ctx.lineTo(dx, dy - arrowLen * arrowDir);
            ctx.stroke();
            // Arrowhead
            ctx.beginPath();
            ctx.moveTo(dx - 2 * dpr, dy - (arrowLen - 2 * dpr) * arrowDir);
            ctx.lineTo(dx, dy - arrowLen * arrowDir);
            ctx.lineTo(dx + 2 * dpr, dy - (arrowLen - 2 * dpr) * arrowDir);
            ctx.stroke();
          }
        }
      }
    }
  }

  return {
    init: init,
    setVisible: setVisible,
    draw: draw,
  };
})();

if (typeof window !== 'undefined') {
  window.EnergyDiagram = EnergyDiagram;
}
