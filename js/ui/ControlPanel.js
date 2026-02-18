/**
 * ═══════════════════════════════════════════════════
 * CONTROL PANEL — Left Sidebar Bindings
 * ═══════════════════════════════════════════════════
 *
 * Binds all interactive controls in the left panel:
 *   - Visualization mode toggles
 *   - Particle density / opacity / size sliders
 *   - Excitation level control
 *   - Quality preset selector
 *   - Auto-rotate toggle
 *   - Measurement tools toggle
 *   - Slice viewer controls
 *   - Transition calculator UI
 *   - Screenshot button
 *   - Performance overlay toggle
 */

const ControlPanel = (function() {
  'use strict';

  /**
   * Initialize all control bindings
   */
  function init() {
    bindVisualizationModes();
    bindSliders();
    bindExcitation();
    bindQuality();
    bindToggles();
    bindTransitionCalculator();
    bindMiscControls();
  }

  // ── Visualization Mode Toggles ──

  function bindVisualizationModes() {
    const buttons = document.querySelectorAll('[data-mode]');
    buttons.forEach(btn => {
      btn.addEventListener('click', function() {
        const mode = this.getAttribute('data-mode');
        buttons.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        applyVisualizationMode(mode);
        EventBus.emit('visualization:mode', { mode });
      });
    });
  }

  function applyVisualizationMode(mode) {
    // Show/hide slice controls based on mode
    var sliceControls = document.getElementById('slice-controls');

    // Notify SceneManager of mode change so cloud data is rebuilt
    SceneManager.setVizMode(mode);

    switch (mode) {
      case 'cloud':   // Probability Cloud (all orbitals, shell colors)
        CloudRenderer.setVisible && CloudRenderer.setVisible(true);
        NucleusRenderer.setVisible(true);
        SliceViewer.setVisible(false);
        if (typeof EnergyDiagram !== 'undefined') EnergyDiagram.setVisible(false);
        if (sliceControls) sliceControls.style.display = 'none';
        // Clear any orbital filter
        SceneManager.selectOrbital(null);
        break;
      case 'phase':   // Phase coloring (positive/negative ψ)
        CloudRenderer.setVisible && CloudRenderer.setVisible(true);
        NucleusRenderer.setVisible(true);
        SliceViewer.setVisible(false);
        if (typeof EnergyDiagram !== 'undefined') EnergyDiagram.setVisible(false);
        if (sliceControls) sliceControls.style.display = 'none';
        break;
      case 'decompose': // Individual Orbitals (colored by s/p/d/f)
        CloudRenderer.setVisible && CloudRenderer.setVisible(true);
        NucleusRenderer.setVisible(true);
        SliceViewer.setVisible(false);
        if (typeof EnergyDiagram !== 'undefined') EnergyDiagram.setVisible(false);
        if (sliceControls) sliceControls.style.display = 'none';
        break;
      case 'energy':  // Energy level diagram
        CloudRenderer.setVisible && CloudRenderer.setVisible(true);
        NucleusRenderer.setVisible(true);
        SliceViewer.setVisible(false);
        if (typeof EnergyDiagram !== 'undefined') EnergyDiagram.setVisible(true);
        if (sliceControls) sliceControls.style.display = 'none';
        break;
      case 'cross':   // Cross-Section / Slice
        CloudRenderer.setVisible && CloudRenderer.setVisible(false);
        NucleusRenderer.setVisible(true);
        SliceViewer.setVisible(true);
        if (typeof EnergyDiagram !== 'undefined') EnergyDiagram.setVisible(false);
        if (sliceControls) sliceControls.style.display = '';
        var el = SceneManager.getCurrentElement();
        if (el) SliceViewer.updateSlice(el, 'xz', 0, 5);
        break;
    }
  }

  // ── Sliders ──

  function bindSliders() {
    // Particle density slider
    bindSlider('particle-density', 'particle-count-display', function(val) {
      const mapped = parseInt(val);
      CloudRenderer.setGlobalDensity(mapped / 100000);
    });

    // Opacity slider
    bindSlider('cloud-opacity', 'opacity-display', function(val) {
      CloudRenderer.setOpacity(val);
    });

    // Point size slider
    bindSlider('point-size', 'point-size-display', function(val) {
      CloudRenderer.setPointSize(val);
    });
  }

  function bindSlider(sliderId, displayId, onChange) {
    const slider = document.getElementById(sliderId);
    const display = document.getElementById(displayId);
    if (!slider) return;

    slider.addEventListener('input', function() {
      const val = parseFloat(this.value);
      if (display) display.textContent = val.toFixed(2);
      onChange(val);
    });
  }

  // ── Excitation Level ──

  function bindExcitation() {
    const excitationMap = {
      'btn-ground': 0,
      'btn-excite1': 1,
      'btn-excite2': 2,
      'btn-ionize': 3,
    };

    Object.keys(excitationMap).forEach(function(id) {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', function() {
        // Update active state
        Object.keys(excitationMap).forEach(function(otherId) {
          var other = document.getElementById(otherId);
          if (other) other.classList.remove('active');
        });
        this.classList.add('active');

        var level = excitationMap[id];
        EventBus.emit('excitation:change', { level: level });

        var el = SceneManager.getCurrentElement();
        if (el) {
          console.log('[ControlPanel] Excitation level changed to:', level);
          // Show loading overlay during excitation rebuild
          var overlay = document.getElementById('atom-loading-overlay');
          if (overlay) overlay.style.display = '';
          requestAnimationFrame(function() {
            setTimeout(function() {
              SceneManager.loadElement(el.z, { excitation: level });
            }, 0);
          });
        }
      });
    });
  }

  // ── Quality Preset ──

  function bindQuality() {
    const select = document.getElementById('quality-preset');
    if (!select) {
      console.warn('[ControlPanel] quality-preset select not found');
      return;
    }

    select.addEventListener('change', function() {
      const preset = this.value;
      console.log('[ControlPanel] Quality changed to:', preset);
      
      // Show loading overlay during quality rebuild
      var overlay = document.getElementById('atom-loading-overlay');
      if (overlay) overlay.style.display = '';
      requestAnimationFrame(function() {
        setTimeout(function() {
          SceneManager.setQuality(preset);
          EventBus.emit('quality:change', { preset });
        }, 0);
      });
    });

    // Auto-quality from performance monitor — DISABLED
    // Quality should only change when the user explicitly selects a preset.
    // EventBus.on('quality:auto', function(data) { ... });
  }

  // ── Toggle Controls ──

  function bindToggles() {
    // Auto-rotate checkbox
    bindCheckbox('auto-rotate', function(on) {
      SceneManager.setAutoRotate(on);
    });

    // Show nucleus checkbox
    bindCheckbox('show-nucleus', function(on) {
      NucleusRenderer.setVisible(on);
    });

    // Measurement tools toggle
    bindCheckbox('measure-toggle', function(on) {
      if (typeof MeasurementTools !== 'undefined') {
        MeasurementTools.setEnabled(on);
      }
    });
  }

  function bindToggle(id, onChange) {
    const btn = document.getElementById(id);
    if (!btn) return;

    let state = btn.classList.contains('active');
    btn.addEventListener('click', function() {
      state = !state;
      this.classList.toggle('active', state);
      onChange(state);
    });
  }

  function bindCheckbox(id, onChange) {
    const cb = document.getElementById(id);
    if (!cb) return;
    cb.addEventListener('change', function() {
      onChange(this.checked);
    });
  }

  // ── Transition Calculator ──

  function bindTransitionCalculator() {
    const calcBtn = document.getElementById('btn-calculate-transition');
    const resultEl = document.getElementById('transition-result');
    if (!calcBtn) return;

    calcBtn.addEventListener('click', function() {
      const n1 = parseInt(document.getElementById('transition-to').value || '2');
      const n2 = parseInt(document.getElementById('transition-from').value || '3');

      // For simplicity use l=0→l=1 (s→p) transition
      const l1 = 0;
      const l2 = 1;

      const el = SceneManager.getCurrentElement();
      const Z = el ? el.z : 1;

      const result = TransitionCalculator.computeTransition(Z,
        { n: n2, l: l2, m: 0 },
        { n: n1, l: l1, m: 0 }
      );

      // Display in result area
      const energyEl = document.getElementById('trans-energy');
      const wavelengthEl = document.getElementById('trans-wavelength');
      const colorEl = document.getElementById('trans-color-swatch');

      if (!result || result.forbidden) {
        if (energyEl) energyEl.textContent = result ? result.reason : 'Invalid';
        if (wavelengthEl) wavelengthEl.textContent = '—';
        if (colorEl) colorEl.style.background = 'transparent';
      } else {
        if (energyEl) energyEl.textContent = result.deltaE_eV + ' eV';
        if (wavelengthEl) wavelengthEl.textContent = result.wavelength_nm.toFixed(2) + ' nm (' + result.region + ')';
        if (colorEl) colorEl.style.background = result.color || 'transparent';
      }
    });
  }

  // ── Misc Controls ──

  function bindMiscControls() {
    // Screenshot
    const ssBtn = document.getElementById('screenshot-btn');
    if (ssBtn) {
      ssBtn.addEventListener('click', function() {
        CameraController.captureScreenshot();
      });
    }

    // Camera presets
    const viewBtns = document.querySelectorAll('[data-view]');
    viewBtns.forEach(btn => {
      btn.addEventListener('click', function() {
        CameraController.setView(this.getAttribute('data-view'));
      });
    });

    // Slice plane buttons
    const sliceBtns = document.querySelectorAll('[data-slice]');
    sliceBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        sliceBtns.forEach(function(b) { b.classList.remove('active'); });
        this.classList.add('active');
        var plane = this.getAttribute('data-slice');
        SliceViewer.setPlane(plane);
        var el = SceneManager.getCurrentElement();
        if (el) SliceViewer.updateSlice(el, plane, 0, 5);
      });
    });

    // Slice position slider
    const slicePosSlider = document.getElementById('slice-position');
    if (slicePosSlider) {
      slicePosSlider.addEventListener('input', function() {
        const pos = parseFloat(this.value);
        SliceViewer.setPosition(pos);
        const el = SceneManager.getCurrentElement();
        if (el) SliceViewer.updateSlice(el, null, pos, 5);
      });
    }
  }

  return { init };
})();

if (typeof window !== 'undefined') {
  window.ControlPanel = ControlPanel;
}
