/**
 * ═══════════════════════════════════════════════════
 * CAMERA CONTROLLER — Extended Camera Controls
 * ═══════════════════════════════════════════════════
 *
 * Wraps OrbitControls with:
 *   - Smooth zoom-to-orbital
 *   - Preset camera angles
 *   - Animated transitions
 *   - Screenshot capture
 */

const CameraController = (function() {
  'use strict';

  let camera, controls;
  let tweenQueue = [];
  let isAnimating = false;

  /**
   * Initialize with SceneManager camera and controls
   */
  function init(cam, ctrl) {
    camera = cam;
    controls = ctrl;
  }

  /**
   * Smoothly animate camera to a target position
   *
   * @param {Object} target - { x, y, z } camera position
   * @param {Object} lookAt - { x, y, z } look-at point
   * @param {number} duration - Animation duration in ms
   * @param {Function} onComplete - Callback
   */
  function animateTo(target, lookAt, duration, onComplete) {
    if (!camera || !controls) return;

    duration = duration || 1000;
    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();
    const endPos = new THREE.Vector3(target.x, target.y, target.z);
    const endTarget = new THREE.Vector3(
      lookAt ? lookAt.x : 0,
      lookAt ? lookAt.y : 0,
      lookAt ? lookAt.z : 0
    );

    const startTime = performance.now();
    isAnimating = true;

    function step() {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);

      // Ease in-out cubic
      const ease = t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;

      camera.position.lerpVectors(startPos, endPos, ease);
      controls.target.lerpVectors(startTarget, endTarget, ease);
      controls.update();

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        isAnimating = false;
        if (onComplete) onComplete();
      }
    }

    requestAnimationFrame(step);
  }

  /**
   * Zoom to fit an orbital at a given radius
   * @param {number} orbitalRadius - In scene units
   */
  function zoomToOrbital(orbitalRadius) {
    const dist = Math.max(orbitalRadius * 3, 3);
    animateTo(
      { x: 0, y: dist * 0.3, z: dist },
      { x: 0, y: 0, z: 0 },
      800
    );
  }

  /**
   * Preset views
   */
  function setView(preset) {
    const dist = camera.position.length() || 8;

    switch (preset) {
      case 'front':
        animateTo({ x: 0, y: 0, z: dist }, { x: 0, y: 0, z: 0 }, 600);
        break;
      case 'top':
        animateTo({ x: 0, y: dist, z: 0.01 }, { x: 0, y: 0, z: 0 }, 600);
        break;
      case 'side':
        animateTo({ x: dist, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 600);
        break;
      case 'perspective':
        animateTo(
          { x: dist * 0.6, y: dist * 0.4, z: dist * 0.7 },
          { x: 0, y: 0, z: 0 },
          600
        );
        break;
      case 'reset':
        animateTo({ x: 0, y: dist * 0.3, z: dist }, { x: 0, y: 0, z: 0 }, 600);
        break;
    }
  }

  /**
   * Toggle auto-rotation
   */
  function toggleAutoRotate() {
    if (!controls) return;
    controls.autoRotate = !controls.autoRotate;
    return controls.autoRotate;
  }

  /**
   * Capture screenshot (PNG)
   */
  function captureScreenshot() {
    const renderer = SceneManager.getRenderer();
    if (!renderer) return;

    // Force render
    renderer.render(SceneManager.getScene(), camera);

    const dataUrl = renderer.domElement.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'atomica-screenshot.png';
    link.href = dataUrl;
    link.click();
  }

  /**
   * Is camera currently animating?
   */
  function getIsAnimating() {
    return isAnimating;
  }

  return {
    init,
    animateTo,
    zoomToOrbital,
    setView,
    toggleAutoRotate,
    captureScreenshot,
    getIsAnimating,
  };
})();

if (typeof window !== 'undefined') {
  window.CameraController = CameraController;
}
