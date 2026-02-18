/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *  ATOMICA — main.js — Application Entry Point
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *  Initialization sequence:
 *    1. Show loading screen with progress
 *    2. Verify all dependencies (Three.js, modules)
 *    3. Initialize subsystems in correct order
 *    4. Load default element (Hydrogen, Z=1)
 *    5. Start render loop
 *    6. Hide loading screen with fade animation
 *
 *  Module dependency order:
 *    Config → MathUtils → EventBus → Quantum Engine → Physics →
 *    Materials/Shaders → Rendering → Interaction → UI → main
 * ═══════════════════════════════════════════════════════════════════════════════
 */

(function() {
  'use strict';

  // ── Loading Progress ──

  const loadingBar = document.getElementById('progress-fill');
  const loadingText = document.getElementById('loading-status');
  const loadingScreen = document.getElementById('loading-screen');

  function setProgress(percent, message) {
    if (loadingBar) loadingBar.style.width = percent + '%';
    if (loadingText) loadingText.textContent = message || '';
  }

  function hideLoadingScreen() {
    if (!loadingScreen) return;
    loadingScreen.classList.add('fade-out');
    setTimeout(function() {
      loadingScreen.style.display = 'none';
    }, 600);
  }

  // ── Dependency Check ──

  function checkDependencies() {
    const required = [
      'THREE', 'CONSTANTS', 'ELEMENTS', 'TRANSLATIONS',
      'RadialFunctions', 'SphericalHarmonics', 'QuantumNumbers',
      'WavefunctionSolver', 'ProbabilityCloud', 'ElectronDensity',
      'MaterialLibrary', 'LightingRig', 'CloudRenderer',
      'NucleusRenderer', 'PostProcessing', 'SceneManager',
      'AtomicPhysics', 'SpinOrbitCoupling', 'ZeemanEffect', 'TransitionCalculator',
      'EventBus', 'MathUtils', 'PerformanceMonitor',
      'CameraController', 'SliceViewer', 'MeasurementTools',
      'LanguageManager', 'PeriodicTableUI', 'QuantumStatePanel',
      'WavefunctionViewer', 'ControlPanel',
    ];

    const missing = [];
    for (let i = 0; i < required.length; i++) {
      if (!window[required[i]]) {
        missing.push(required[i]);
      }
    }

    if (missing.length > 0) {
      console.error('[main] Missing modules:', missing.join(', '));
      setProgress(0, 'ERROR: Missing modules — ' + missing.join(', '));
      return false;
    }

    // Check Three.js addons
    if (!THREE.OrbitControls) {
      console.error('[main] THREE.OrbitControls not found');
      setProgress(0, 'ERROR: THREE.OrbitControls missing — check CDN');
      return false;
    }
    if (!THREE.EffectComposer) {
      console.error('[main] THREE.EffectComposer not found');
      setProgress(0, 'ERROR: Post-processing addons missing');
      return false;
    }

    return true;
  }

  // ── Initialization Sequence ──

  function initialize() {
    setProgress(5, 'Checking dependencies…');

    if (!checkDependencies()) return;

    setProgress(10, 'Initializing event system…');
    // EventBus is already ready (IIFE)

    setProgress(15, 'Setting up performance monitor…');
    PerformanceMonitor.init();

    setProgress(20, 'Initializing 3D scene…');
    // Unhide app container before scene init so canvas has dimensions
    const appEl = document.getElementById('app');
    if (appEl) appEl.style.display = '';

    const sceneResult = SceneManager.init();
    if (!sceneResult) {
      setProgress(0, 'ERROR: Failed to initialize WebGL');
      return;
    }

    setProgress(35, 'Setting up camera controls…');
    CameraController.init(sceneResult.camera, sceneResult.controls);

    setProgress(40, 'Initializing slice viewer…');
    SliceViewer.init(sceneResult.scene);

    setProgress(45, 'Initializing measurement tools…');
    MeasurementTools.init();

    setProgress(55, 'Building UI…');
    LanguageManager.init();
    PeriodicTableUI.init();

    setProgress(65, 'Initializing quantum state panel…');
    QuantumStatePanel.init();

    setProgress(70, 'Setting up wavefunction viewer…');
    WavefunctionViewer.init();

    setProgress(72, 'Setting up energy diagram…');
    EnergyDiagram.init();

    setProgress(75, 'Binding controls…');
    ControlPanel.init();

    setProgress(80, 'Setting up event routing…');
    setupEventRouting();

    setProgress(85, 'Loading Hydrogen (Z=1)…');
    SceneManager.loadElement(1);

    setProgress(90, 'Starting render loop…');
    // Add performance monitoring to render loop
    SceneManager.onFrame(function() {
      PerformanceMonitor.tick();
    });
    SceneManager.start();

    setProgress(100, 'Ready');
    
    // Hide loading screen
    setTimeout(hideLoadingScreen, 400);

    // Force a resize to ensure canvas fills available space
    setTimeout(function() { SceneManager.onResize(); }, 500);

    console.log('[Atomica] Initialization complete — all 118 elements ready');
  }

  // ── Event Routing ──
  // Connects user-facing events to the internal systems

  function setupEventRouting() {
    // Element selection from periodic table → load into 3D scene
    EventBus.on('element:select', function(data) {
      // Show loading overlay, then load on next frame so it paints first
      var overlay = document.getElementById('atom-loading-overlay');
      if (overlay) overlay.style.display = '';
      requestAnimationFrame(function() {
        setTimeout(function() {
          // Maintain current excitation level when switching elements
          var currentExcitation = SceneManager.getCurrentExcitation ? SceneManager.getCurrentExcitation() : 0;
          SceneManager.loadElement(data.z, { excitation: currentExcitation });
        }, 0);
      });
    });

    // When element finishes loading → update top bar display
    EventBus.on('element:loaded', function(data) {
      // Hide loading overlay
      var overlay = document.getElementById('atom-loading-overlay');
      if (overlay) overlay.style.display = 'none';

      var el = data.element;
      if (!el) return;
      var symEl = document.getElementById('current-element-symbol');
      var nameEl = document.getElementById('current-element-name');
      var zEl = document.getElementById('current-element-z');
      if (symEl) symEl.textContent = el.symbol;
      if (nameEl) {
        nameEl.textContent = LanguageManager.elementName(el.z);
        nameEl.setAttribute('data-i18n', 'elements.' + el.name.toLowerCase());
      }
      if (zEl) zEl.textContent = 'Z = ' + el.z;
      
      // Update mobile overlay
      var mobileSymEl = document.getElementById('mobile-element-symbol');
      var mobileNameEl = document.getElementById('mobile-element-name');
      var mobileZEl = document.getElementById('mobile-element-z');
      if (mobileSymEl) mobileSymEl.textContent = el.symbol;
      if (mobileNameEl) mobileNameEl.textContent = LanguageManager.elementName(el.z);
      if (mobileZEl) mobileZEl.textContent = 'Z = ' + el.z;
    });

    // Orbital selection → show individual orbital in 3D
    EventBus.on('orbital:select', function(data) {
      if (data && data.n !== null && typeof data.n === 'number' && typeof data.l === 'number' && typeof data.m === 'number') {
        SceneManager.selectOrbital({ n: data.n, l: data.l, m: data.m });
      } else {
        SceneManager.selectOrbital(null); // Show all
      }
    });

    // ── Panel Collapse/Expand (Desktop) ──
    setupPanelToggles();

    // ── Burger Menu & Info Button (Mobile/Tablet) ──
    setupMobileNav();

    // ── Fullscreen Toggle ──
    setupFullscreen();

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
      // P — toggle performance overlay
      if (e.key === 'p' && !e.ctrlKey && !e.metaKey && !isInputFocused()) {
        PerformanceMonitor.toggle();
      }
      // R — reset camera
      if (e.key === 'r' && !e.ctrlKey && !e.metaKey && !isInputFocused()) {
        CameraController.setView('reset');
      }
      // M — toggle measurement
      if (e.key === 'm' && !e.ctrlKey && !e.metaKey && !isInputFocused()) {
        MeasurementTools.toggle();
      }
      // S — screenshot (Ctrl+Shift+S)
      if (e.key === 'S' && e.ctrlKey && e.shiftKey) {
        e.preventDefault();
        CameraController.captureScreenshot();
      }
      // F11 — fullscreen
      if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
      }
      // Escape — close mobile panels
      if (e.key === 'Escape') {
        closeMobilePanels();
      }
      // 1-4 — camera presets
      if (e.key === '1' && !isInputFocused()) CameraController.setView('front');
      if (e.key === '2' && !isInputFocused()) CameraController.setView('top');
      if (e.key === '3' && !isInputFocused()) CameraController.setView('side');
      if (e.key === '4' && !isInputFocused()) CameraController.setView('perspective');
      // Arrow keys — cycle elements
      if (e.key === 'ArrowRight' && !isInputFocused()) {
        e.preventDefault();
        const current = SceneManager.getCurrentElement();
        const nextZ = current ? Math.min(current.z + 1, 118) : 1;
        PeriodicTableUI.selectElement(nextZ);
      }
      if (e.key === 'ArrowLeft' && !isInputFocused()) {
        e.preventDefault();
        const current = SceneManager.getCurrentElement();
        const prevZ = current ? Math.max(current.z - 1, 1) : 1;
        PeriodicTableUI.selectElement(prevZ);
      }
    });
  }

  // ── Panel Collapse/Expand (Desktop) ──

  function setupPanelToggles() {
    var toggleBtns = document.querySelectorAll('.panel-toggle[data-target]');
    var reopenLeft = document.getElementById('reopen-left');
    var reopenRight = document.getElementById('reopen-right');

    toggleBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        var targetId = this.getAttribute('data-target');
        var panel = document.getElementById(targetId);
        if (!panel) return;

        panel.classList.add('collapsed');

        // Show reopen tab
        if (targetId === 'panel-left' && reopenLeft) {
          reopenLeft.classList.add('visible');
        } else if (targetId === 'panel-right' && reopenRight) {
          reopenRight.classList.add('visible');
        }

        // Trigger resize so canvas fills available space
        setTimeout(function() { SceneManager.onResize(); }, 300);
      });
    });

    if (reopenLeft) {
      reopenLeft.addEventListener('click', function() {
        var panel = document.getElementById('panel-left');
        if (panel) panel.classList.remove('collapsed');
        this.classList.remove('visible');
        setTimeout(function() { SceneManager.onResize(); }, 300);
      });
    }

    if (reopenRight) {
      reopenRight.addEventListener('click', function() {
        var panel = document.getElementById('panel-right');
        if (panel) panel.classList.remove('collapsed');
        this.classList.remove('visible');
        setTimeout(function() { SceneManager.onResize(); }, 300);
      });
    }
  }

  // ── Mobile Navigation ──

  function setupMobileNav() {
    var burgerBtn = document.getElementById('btn-burger');
    var infoBtn = document.getElementById('btn-info');
    var overlay = document.getElementById('panel-overlay');
    var leftPanel = document.getElementById('panel-left');
    var rightPanel = document.getElementById('panel-right');

    if (burgerBtn) {
      burgerBtn.addEventListener('click', function() {
        // Toggle left panel
        if (leftPanel.classList.contains('open')) {
          closeMobilePanels();
        } else {
          closeMobilePanels();
          leftPanel.classList.add('open');
          if (overlay) overlay.classList.add('active');
        }
      });
    }

    if (infoBtn) {
      infoBtn.addEventListener('click', function() {
        // Toggle right panel
        if (rightPanel.classList.contains('open')) {
          closeMobilePanels();
        } else {
          closeMobilePanels();
          rightPanel.classList.add('open');
          if (overlay) overlay.classList.add('active');
        }
      });
    }

    if (overlay) {
      overlay.addEventListener('click', function() {
        closeMobilePanels();
      });
    }
  }

  function closeMobilePanels() {
    var overlay = document.getElementById('panel-overlay');
    var leftPanel = document.getElementById('panel-left');
    var rightPanel = document.getElementById('panel-right');
    if (leftPanel) leftPanel.classList.remove('open');
    if (rightPanel) rightPanel.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
  }

  // ── Fullscreen ──

  function setupFullscreen() {
    var btn = document.getElementById('btn-fullscreen');
    if (!btn) return;

    btn.addEventListener('click', function() {
      toggleFullscreen();
    });

    // Update icon on fullscreen change
    document.addEventListener('fullscreenchange', updateFullscreenIcon);
    document.addEventListener('webkitfullscreenchange', updateFullscreenIcon);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      var el = document.documentElement;
      if (el.requestFullscreen) {
        el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  }

  function updateFullscreenIcon() {
    var btn = document.getElementById('btn-fullscreen');
    if (!btn) return;
    var isFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (isFs) {
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14h6m0 0v6m0-6L3 21M20 10h-6m0 0V4m0 6l7-7"/></svg>';
      btn.title = 'Exit Fullscreen';
    } else {
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>';
      btn.title = 'Fullscreen';
    }
  }

  /**
   * Check if an input element is focused (don't intercept typing)
   */
  function isInputFocused() {
    const tag = document.activeElement && document.activeElement.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  // ── Start ──
  // Wait for DOM to be ready, then initialize

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    // DOM already ready
    initialize();
  }

})();
