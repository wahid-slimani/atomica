/**
 * ═══════════════════════════════════════════════════
 * MEASUREMENT TOOLS — Point Density & Distance
 * ═══════════════════════════════════════════════════
 *
 * Interactive measurement within the 3D scene:
 *   - Click-to-measure probability density at a point
 *   - Distance measurement between two points
 *   - Overlay display of measurements
 *   - Raycasting for point selection
 */

const MeasurementTools = (function() {
  'use strict';

  let enabled = false;
  let measureMode = 'density'; // 'density' | 'distance'
  let overlay = null;
  let markers = [];
  let distanceLine = null;
  let raycaster, mouse;
  let currentElement = null;

  /**
   * Initialize measurement tools
   */
  function init() {
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    // Create overlay element
    overlay = document.getElementById('measurement-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'measurement-overlay';
      overlay.className = 'measurement-overlay';
      overlay.style.display = 'none';
      document.body.appendChild(overlay);
    }

    // Listen for element changes
    EventBus.on('element:loaded', function(data) {
      currentElement = data.element;
      clearMarkers();
    });
  }

  /**
   * Enable/disable measurement mode
   */
  function setEnabled(state) {
    enabled = state;
    const canvas = document.getElementById('render-canvas');
    if (!canvas) return;

    if (enabled) {
      canvas.addEventListener('click', onCanvasClick);
      canvas.style.cursor = 'crosshair';
    } else {
      canvas.removeEventListener('click', onCanvasClick);
      canvas.style.cursor = 'default';
      hideOverlay();
    }
  }

  function toggle() {
    setEnabled(!enabled);
    return enabled;
  }

  /**
   * Handle canvas click
   */
  function onCanvasClick(event) {
    if (!enabled || !currentElement) return;

    const canvas = event.target;
    const rect = canvas.getBoundingClientRect();

    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const camera = SceneManager.getCamera();
    if (!camera) return;

    raycaster.setFromCamera(mouse, camera);

    // Create a measurement point at a certain depth along the ray
    // Use a plane at origin to find intersection
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const intersection = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, intersection);

    if (!intersection) return;

    if (measureMode === 'density') {
      measureDensity(intersection, event.clientX, event.clientY);
    } else if (measureMode === 'distance') {
      addDistanceMarker(intersection, event.clientX, event.clientY);
    }
  }

  /**
   * Measure probability density at a point
   */
  function measureDensity(point, screenX, screenY) {
    // Convert scene coordinates to Bohr radii
    const scale = CONSTANTS.BOHR_SCALE;
    const x = point.x / scale;
    const y = point.y / scale;
    const z = point.z / scale;

    // Compute total density
    const density = ElectronDensity.totalDensityAt(currentElement, x, y, z);

    // Spherical coordinates for display
    const sph = MathUtils.cartesianToSpherical(x, y, z);

    // Place a marker sphere
    addMarkerSphere(point, 0x00ffff);

    // Display info
    showOverlay(screenX, screenY, [
      '<b>ρ(r) = ' + density.toExponential(3) + ' a₀⁻³</b>',
      'r = ' + sph.r.toFixed(2) + ' a₀ (' + (sph.r * CONSTANTS.BOHR_RADIUS * 1e12).toFixed(1) + ' pm)',
      'θ = ' + (sph.theta * 180 / Math.PI).toFixed(1) + '°',
      'φ = ' + (sph.phi * 180 / Math.PI).toFixed(1) + '°',
    ]);

    EventBus.emit('measurement:point', {
      position: { x, y, z },
      density,
      spherical: sph,
    });
  }

  /**
   * Add a distance measurement marker
   */
  function addDistanceMarker(point, screenX, screenY) {
    addMarkerSphere(point, 0xffaa00);

    if (markers.length === 2) {
      // Compute distance between last two markers
      const p1 = markers[markers.length - 2].position;
      const p2 = markers[markers.length - 1].position;
      const dist = p1.distanceTo(p2);
      const distBohr = dist / CONSTANTS.BOHR_SCALE;
      const distPm = distBohr * CONSTANTS.BOHR_RADIUS * 1e12;

      // Draw line
      drawDistanceLine(p1, p2);

      showOverlay(screenX, screenY, [
        '<b>Distance: ' + distPm.toFixed(1) + ' pm</b>',
        distBohr.toFixed(2) + ' a₀',
        dist.toFixed(3) + ' scene units',
      ]);

      EventBus.emit('measurement:distance', {
        p1: p1.clone(),
        p2: p2.clone(),
        distance_pm: distPm,
        distance_bohr: distBohr,
      });

      // Reset markers for next measurement
      markers = [];
    }
  }

  /**
   * Add a small marker sphere at a position
   */
  function addMarkerSphere(position, color) {
    const scene = SceneManager.getScene();
    if (!scene) return;

    const geo = new THREE.SphereGeometry(0.05, 8, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.8,
    });
    const sphere = new THREE.Mesh(geo, mat);
    sphere.position.copy(position);
    sphere.name = 'measureMarker';
    scene.add(sphere);

    markers.push(sphere);

    // Auto-clear old markers after 5 seconds
    setTimeout(function() {
      if (scene && sphere.parent) {
        scene.remove(sphere);
        geo.dispose();
        mat.dispose();
      }
    }, 5000);
  }

  /**
   * Draw a line between two points
   */
  function drawDistanceLine(p1, p2) {
    const scene = SceneManager.getScene();
    if (!scene) return;

    // Remove old line
    if (distanceLine && distanceLine.parent) {
      scene.remove(distanceLine);
      distanceLine.geometry.dispose();
      distanceLine.material.dispose();
    }

    const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
    const mat = new THREE.LineBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.8,
    });
    distanceLine = new THREE.Line(geo, mat);
    distanceLine.name = 'measureLine';
    scene.add(distanceLine);

    // Auto-clear after 5 seconds
    setTimeout(function() {
      if (scene && distanceLine && distanceLine.parent) {
        scene.remove(distanceLine);
        distanceLine.geometry.dispose();
        distanceLine.material.dispose();
        distanceLine = null;
      }
    }, 5000);
  }

  /**
   * Show measurement overlay near cursor
   */
  function showOverlay(x, y, lines) {
    if (!overlay) return;
    overlay.innerHTML = lines.join('<br>');
    overlay.style.display = 'block';
    overlay.style.left = (x + 15) + 'px';
    overlay.style.top = (y - 10) + 'px';
  }

  function hideOverlay() {
    if (overlay) overlay.style.display = 'none';
  }

  /**
   * Clear all markers from scene
   */
  function clearMarkers() {
    const scene = SceneManager.getScene();
    if (!scene) return;

    markers.forEach(m => {
      if (m.parent) scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    });
    markers = [];

    if (distanceLine && distanceLine.parent) {
      scene.remove(distanceLine);
      distanceLine.geometry.dispose();
      distanceLine.material.dispose();
      distanceLine = null;
    }

    hideOverlay();
  }

  /**
   * Set measurement mode
   */
  function setMode(mode) {
    measureMode = mode;
    clearMarkers();
  }

  return {
    init,
    setEnabled,
    toggle,
    setMode,
    clearMarkers,
  };
})();

if (typeof window !== 'undefined') {
  window.MeasurementTools = MeasurementTools;
}
