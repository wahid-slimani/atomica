/**
 * ═══════════════════════════════════════════════════
 * SCENE MANAGER — Three.js Scene, Camera, Renderer
 * ═══════════════════════════════════════════════════
 *
 * Central orchestrator for:
 *   - Three.js scene initialization
 *   - WebGL renderer (antialias, tone-mapping, HDR)
 *   - PerspectiveCamera + OrbitControls
 *   - Render loop (requestAnimationFrame)
 *   - Element switching (builds nucleus + cloud)
 *   - Window resize handling
 *   - Quality preset management
 */

const SceneManager = (function() {
  'use strict';

  let scene, camera, renderer, controls;
  let canvas;
  let isRunning = false;
  let lastTime = 0;
  let currentElement = null;
  let currentQuality = 'medium';
  let currentVizMode = 'cloud';
  let currentClouds = null; // Per-orbital cloud data (array)
  let currentExcitation = 0;
  let selectedOrbital = null; // {n,l,m} for individual orbital view
  let frameCallbacks = [];
  let animationId = null;

  /**
   * Initialize the full 3D scene
   * @returns {Object} { scene, camera, renderer, controls }
   */
  function init() {
    // Canvas
    canvas = document.getElementById('render-canvas');
    if (!canvas) {
      console.error('[SceneManager] Canvas #render-canvas not found');
      return null;
    }

    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030308);

    // Camera
    const aspect = canvas.clientWidth / canvas.clientHeight;
    camera = new THREE.PerspectiveCamera(50, aspect, 0.01, 5000);
    camera.position.set(0, 2, 6);
    camera.lookAt(0, 0, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: false,           // FXAA via post-processing
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.sortObjects = true;

    // OrbitControls
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1;
    controls.maxDistance = 50;
    controls.enablePan = true;
    controls.autoRotate = true;  // Enable by default to match checkbox
    controls.autoRotateSpeed = 0.5;

    // Setup lighting + starfield
    LightingRig.setup(scene);
    LightingRig.createStarfield(scene, 3000);

    // Initialize post-processing
    PostProcessing.init(renderer, scene, camera, canvas.clientWidth, canvas.clientHeight);

    // Handle window resize
    window.addEventListener('resize', onResize);

    // Initialize cloud renderer
    CloudRenderer.create(scene);

    return { scene, camera, renderer, controls };
  }

  /**
   * Load an element into the scene
   * @param {number} z - Atomic number (1-118)
   * @param {Object} opts - Optional { excitation, quality }
   */
  function loadElement(z, opts) {
    opts = opts || {};
    const element = ELEMENTS[z];
    if (!element) {
      console.error('[SceneManager] Element Z=' + z + ' not found');
      return;
    }

    currentElement = element;

    const quality = opts.quality !== undefined ? opts.quality : currentQuality;
    const qualitySettings = CONSTANTS.QUALITY[quality] || CONSTANTS.QUALITY.high;
    const excitation = opts.excitation !== undefined ? opts.excitation : currentExcitation;
    
    // Update current settings
    currentQuality = quality;
    currentExcitation = excitation;

    // Determine geometry detail based on quality
    const geoDetail = quality === 'ultra' ? 24 : quality === 'high' ? 16 : quality === 'medium' ? 12 : 8;

    // Build nucleus
    NucleusRenderer.create(scene, element, geoDetail);

    // Generate probability cloud (Monte Carlo)
    const pointsPerElectron = Math.floor(qualitySettings.particles / element.totalElectrons);
    const clouds = ProbabilityCloud.generateAtomCloud(element, pointsPerElectron, excitation);
    currentClouds = clouds; // Store for mode switching

    // Merge all orbital clouds using current visualization mode
    rebuildCloudForMode();

    // Set camera distance based on atom size
    const outerN = element.shells.length;
    const maxR = 2.5 * outerN * outerN; // Rough orbital extent in a₀
    const scaledR = maxR * CONSTANTS.BOHR_SCALE;
    const camDist = Math.max(scaledR * 2.5, 4);

    camera.position.set(0, camDist * 0.3, camDist);
    controls.target.set(0, 0, 0);
    controls.update();

    // Notify listeners
    EventBus && EventBus.emit && EventBus.emit('element:loaded', { z, element, clouds });
  }

  /**
   * Rebuild the cloud buffer for the current visualization mode
   * Called when mode changes or element changes
   */
  function rebuildCloudForMode() {
    if (!currentClouds) return;

    var options = {
      phaseMode: currentVizMode === 'phase',
      decomposeMode: currentVizMode === 'decompose',
      filterOrbital: selectedOrbital,
      excitation: currentExcitation,
    };

    var mergedData = ElectronDensity.mergeCloudData(currentClouds, options);
    CloudRenderer.updateCloudData(mergedData);
  }

  /**
   * Set the visualization mode and rebuild cloud accordingly
   * @param {string} mode - 'cloud', 'phase', 'decompose', 'energy', 'cross'
   */
  function setVizMode(mode) {
    currentVizMode = mode;
    if (mode === 'cloud' || mode === 'phase' || mode === 'decompose') {
      rebuildCloudForMode();
    }
  }

  /**
   * Select a specific orbital to view (for decompose/phase modes)
   * @param {Object|null} orbital - {n, l, m} or null for all orbitals
   */
  function selectOrbital(orbital) {
    selectedOrbital = orbital;
    rebuildCloudForMode();
  }

  /**
   * Get the stored per-orbital clouds for the current element
   */
  function getClouds() {
    return currentClouds;
  }

  /**
   * Register a callback to run each frame
   * @param {Function} fn - Receives (deltaTime)
   */
  function onFrame(fn) {
    frameCallbacks.push(fn);
  }

  /**
   * Main render loop
   */
  function animate(time) {
    animationId = requestAnimationFrame(animate);

    const deltaTime = Math.min((time - lastTime) / 1000, 0.05); // Cap at 50ms
    lastTime = time;

    // Update controls
    controls.update();

    // Update subsystems
    NucleusRenderer.update(deltaTime);
    CloudRenderer.update(deltaTime);
    PostProcessing.update(deltaTime);

    // Run external frame callbacks
    for (let i = 0; i < frameCallbacks.length; i++) {
      frameCallbacks[i](deltaTime);
    }

    // Render with post-processing
    PostProcessing.render();
  }

  /**
   * Start the render loop
   */
  function start() {
    if (isRunning) return;
    isRunning = true;
    lastTime = performance.now();
    animate(lastTime);
  }

  /**
   * Stop the render loop
   */
  function stop() {
    isRunning = false;
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  /**
   * Handle resize
   */
  function onResize() {
    if (!canvas || !camera || !renderer) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const pixelRatio = renderer.getPixelRatio();

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
    PostProcessing.resize(width, height, pixelRatio);
  }

  /**
   * Set quality preset
   * @param {'low'|'medium'|'high'|'ultra'} preset
   */
  function setQuality(preset) {
    currentQuality = preset;
    if (currentElement) {
      loadElement(currentElement.z, { quality: preset });
    }
  }

  /**
   * Set auto-rotate
   */
  function setAutoRotate(enabled) {
    if (controls) {
      controls.autoRotate = enabled;
    }
  }

  /**
   * Get scene objects
   */
  function getScene() { return scene; }
  function getCamera() { return camera; }
  function getRenderer() { return renderer; }
  function getControls() { return controls; }
  function getCurrentElement() { return currentElement; }
  function getCurrentExcitation() { return currentExcitation; }

  /**
   * Dispose everything
   */
  function dispose() {
    stop();
    window.removeEventListener('resize', onResize);

    CloudRenderer.dispose();
    NucleusRenderer.dispose(scene);
    PostProcessing.dispose();

    if (controls) controls.dispose();
    if (renderer) renderer.dispose();

    scene = null;
    camera = null;
    renderer = null;
    controls = null;
    frameCallbacks = [];
  }

  return {
    init,
    start,
    stop,
    loadElement,
    onFrame,
    setQuality,
    setAutoRotate,
    setVizMode,
    selectOrbital,
    getClouds,
    rebuildCloudForMode,
    getScene,
    getCamera,
    getRenderer,
    getControls,
    getCurrentElement,
    getCurrentExcitation,
    onResize,
    dispose,
  };
})();

if (typeof window !== 'undefined') {
  window.SceneManager = SceneManager;
}
