/**
 * ═══════════════════════════════════════════════════
 * LIGHTING RIG — 3-Point Lighting + Environment
 * ═══════════════════════════════════════════════════
 */

const LightingRig = (function() {
  'use strict';

  let lights = {};

  /**
   * Setup the complete lighting rig
   * @param {THREE.Scene} scene
   * @returns {Object} Light references
   */
  function setup(scene) {
    // ── Ambient Light (very low, preserve dark space) ──
    lights.ambient = new THREE.AmbientLight(0x050505, 0.5);
    scene.add(lights.ambient);

    // ── Key Light (top-right, soft white) ──
    lights.key = new THREE.DirectionalLight(0xffffff, 0.6);
    lights.key.position.set(5, 8, 4);
    lights.key.castShadow = false;
    scene.add(lights.key);

    // ── Fill Light (left, blue-tinted) ──
    lights.fill = new THREE.DirectionalLight(0x4488cc, 0.3);
    lights.fill.position.set(-6, 2, -3);
    scene.add(lights.fill);

    // ── Rim Light (behind camera, highlights cloud edges) ──
    lights.rim = new THREE.DirectionalLight(0x8899bb, 0.25);
    lights.rim.position.set(0, 0, -8);
    scene.add(lights.rim);

    // ── Nucleus Point Light (emitting from center) ──
    lights.nucleus = new THREE.PointLight(0xffaa44, 0.5, 8, 2);
    lights.nucleus.position.set(0, 0, 0);
    scene.add(lights.nucleus);

    return lights;
  }

  /**
   * Update nucleus light color based on element
   */
  function setNucleusGlow(color, intensity) {
    if (lights.nucleus) {
      lights.nucleus.color.setHex(color || 0xffaa44);
      lights.nucleus.intensity = intensity || 0.5;
    }
  }

  /**
   * Create starfield background
   * @param {THREE.Scene} scene
   * @param {number} count - Number of stars
   */
  function createStarfield(scene, count) {
    count = count || 3000;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Distribute on a large sphere
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 80 + Math.random() * 120;

      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      sizes[i] = 0.02 + Math.random() * 0.08;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = MaterialLibrary.createStarMaterial();
    const stars = new THREE.Points(geometry, material);
    stars.name = 'starfield';
    scene.add(stars);

    return stars;
  }

  /**
   * Get lights object
   */
  function getLights() {
    return lights;
  }

  // ── Public API ──
  return {
    setup,
    setNucleusGlow,
    createStarfield,
    getLights,
  };
})();

if (typeof window !== 'undefined') {
  window.LightingRig = LightingRig;
}
