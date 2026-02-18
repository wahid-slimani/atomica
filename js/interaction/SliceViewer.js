/**
 * ═══════════════════════════════════════════════════
 * SLICE VIEWER — 2D Cross-Section Density Maps
 * ═══════════════════════════════════════════════════
 *
 * Renders 2D probability density cross-sections onto
 * a plane displayed within the 3D scene. Supports:
 *   - XY, XZ, YZ planes
 *   - Adjustable position along the normal axis
 *   - Heat-map coloring (density → color)
 *   - Interactive toggle
 */

const SliceViewer = (function() {
  'use strict';

  let sliceMesh = null;
  let sliceTexture = null;
  let currentPlane = 'xz';
  let currentPosition = 0;
  let isVisible = false;
  let resolution = 128;

  /**
   * Create the slice plane mesh (initially hidden)
   *
   * @param {THREE.Scene} scene
   */
  function init(scene) {
    const geo = new THREE.PlaneGeometry(10, 10);

    sliceTexture = new THREE.DataTexture(
      new Uint8Array(resolution * resolution * 4),
      resolution, resolution,
      THREE.RGBAFormat
    );
    sliceTexture.needsUpdate = true;

    const mat = new THREE.MeshBasicMaterial({
      map: sliceTexture,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    sliceMesh = new THREE.Mesh(geo, mat);
    sliceMesh.visible = false;
    sliceMesh.name = 'slicePlane';
    scene.add(sliceMesh);
  }

  /**
   * Update the slice data for current element
   *
   * @param {Object} element - Element from ELEMENTS
   * @param {string} plane - 'xy' | 'xz' | 'yz'
   * @param {number} position - Position along normal axis (scene units)
   * @param {number} range - Half-size of the visible area
   */
  function updateSlice(element, plane, position, range) {
    if (!element || !sliceMesh) return;

    currentPlane = plane || currentPlane;
    currentPosition = position !== undefined ? position : currentPosition;
    range = range || 5;

    // Generate density data
    const sliceData = ElectronDensity.generateSlice(
      element,
      currentPlane,
      currentPosition / CONSTANTS.BOHR_SCALE, // Convert scene → Bohr
      resolution,
      range / CONSTANTS.BOHR_SCALE
    );

    if (!sliceData) return;

    // Convert density to RGBA heatmap
    const pixels = new Uint8Array(resolution * resolution * 4);
    const maxDensity = sliceData.maxDensity || 1;

    for (let i = 0; i < resolution * resolution; i++) {
      const d = sliceData.data[i] / maxDensity; // Normalize to [0, 1]
      const color = densityToColor(d);
      pixels[i * 4 + 0] = color.r;
      pixels[i * 4 + 1] = color.g;
      pixels[i * 4 + 2] = color.b;
      pixels[i * 4 + 3] = Math.floor(d * 200); // Alpha proportional to density
    }

    // Update texture
    sliceTexture.image.data = pixels;
    sliceTexture.image.width = resolution;
    sliceTexture.image.height = resolution;
    sliceTexture.needsUpdate = true;

    // Orient the plane mesh
    orientPlane(currentPlane, currentPosition, range);
  }

  /**
   * Convert density value [0,1] to heat-map color
   * Black → Blue → Cyan → Green → Yellow → Red → White
   */
  function densityToColor(d) {
    d = Math.max(0, Math.min(1, d));

    let r, g, b;
    if (d < 0.2) {
      const t = d / 0.2;
      r = 0; g = 0; b = Math.floor(t * 255);
    } else if (d < 0.4) {
      const t = (d - 0.2) / 0.2;
      r = 0; g = Math.floor(t * 255); b = 255;
    } else if (d < 0.6) {
      const t = (d - 0.4) / 0.2;
      r = 0; g = 255; b = Math.floor((1 - t) * 255);
    } else if (d < 0.8) {
      const t = (d - 0.6) / 0.2;
      r = Math.floor(t * 255); g = 255; b = 0;
    } else {
      const t = (d - 0.8) / 0.2;
      r = 255; g = Math.floor((1 - t) * 255); b = Math.floor(t * 128);
    }

    return { r, g, b };
  }

  /**
   * Orient the slice mesh for the specified plane
   */
  function orientPlane(plane, pos, range) {
    if (!sliceMesh) return;

    sliceMesh.scale.set(range * 2, range * 2, 1);

    switch (plane) {
      case 'xy':
        sliceMesh.rotation.set(0, 0, 0);
        sliceMesh.position.set(0, 0, pos);
        break;
      case 'xz':
        sliceMesh.rotation.set(-Math.PI / 2, 0, 0);
        sliceMesh.position.set(0, pos, 0);
        break;
      case 'yz':
        sliceMesh.rotation.set(0, Math.PI / 2, 0);
        sliceMesh.position.set(pos, 0, 0);
        break;
    }
  }

  /**
   * Show / hide the slice
   */
  function setVisible(visible) {
    isVisible = visible;
    if (sliceMesh) sliceMesh.visible = visible;
  }

  function toggle() {
    setVisible(!isVisible);
    return isVisible;
  }

  /**
   * Set plane type
   */
  function setPlane(plane) {
    currentPlane = plane;
  }

  /**
   * Set slice position along normal
   */
  function setPosition(pos) {
    currentPosition = pos;
  }

  /**
   * Set resolution (affects performance)
   */
  function setResolution(res) {
    resolution = Math.min(Math.max(res, 32), 512);
  }

  /**
   * Dispose resources
   */
  function dispose(scene) {
    if (sliceMesh && scene) {
      scene.remove(sliceMesh);
      sliceMesh.geometry.dispose();
      sliceMesh.material.dispose();
    }
    if (sliceTexture) sliceTexture.dispose();
    sliceMesh = null;
    sliceTexture = null;
  }

  return {
    init,
    updateSlice,
    setVisible,
    toggle,
    setPlane,
    setPosition,
    setResolution,
    dispose,
  };
})();

if (typeof window !== 'undefined') {
  window.SliceViewer = SliceViewer;
}
