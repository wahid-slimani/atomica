/**
 * ═══════════════════════════════════════════════════
 * ELECTRON DENSITY — Multi-electron density accumulation
 * ═══════════════════════════════════════════════════
 *
 * Accumulates electron density from multiple orbitals:
 *   ρ_total(r) = Σ_i |ψ_i(r)|²
 *
 * Provides the total electron density cloud that represents
 * the superposition of all occupied orbital clouds.
 */

const ElectronDensity = (function() {
  'use strict';

  /**
   * Merge multiple orbital clouds into a single point cloud
   *
   * @param {Array} clouds - Array of cloud objects from ProbabilityCloud
   * @returns {Object} { positions: Float32Array, colors: Float32Array, densities: Float32Array, count: number }
   */
  function mergeCloudData(clouds, options) {
    options = options || {};
    var phaseMode = options.phaseMode || false;
    var filterOrbital = options.filterOrbital || null; // {n,l,m} to show only one orbital
    var decomposeMode = options.decomposeMode || false;
    var excitationLevel = options.excitation || 0;

    if (!clouds || clouds.length === 0) {
      return {
        positions: new Float32Array(0),
        colors: new Float32Array(0),
        densities: new Float32Array(0),
        sizes: new Float32Array(0),
        count: 0,
      };
    }

    // If filterOrbital is set, only include matching clouds
    var activeClouds = clouds;
    if (filterOrbital) {
      activeClouds = clouds.filter(function(c) {
        return c.n === filterOrbital.n && c.l === filterOrbital.l && c.m === filterOrbital.m;
      });
      if (activeClouds.length === 0) activeClouds = clouds; // fallback
    }

    // Distinct colors for decompose mode (per orbital subshell)
    var ORBITAL_COLORS = [
      [0.2, 0.6, 1.0],   // s - blue
      [1.0, 0.3, 0.3],   // p - red
      [0.3, 1.0, 0.4],   // d - green
      [1.0, 0.8, 0.2],   // f - gold
    ];

    // Phase colors: positive → blue, negative → orange
    var PHASE_POS = [0.3, 0.5, 1.0];
    var PHASE_NEG = [1.0, 0.4, 0.15];

    // Count total points
    let totalPoints = 0;
    for (const cloud of activeClouds) {
      totalPoints += cloud.count;
    }

    const positions = new Float32Array(totalPoints * 3);
    const colors = new Float32Array(totalPoints * 3);
    const densities = new Float32Array(totalPoints);
    const sizes = new Float32Array(totalPoints);

    let offset = 0;

    for (const cloud of activeClouds) {
      // Determine base color based on mode
      var r, g, b;
      if (phaseMode) {
        r = g = b = 1; // will be overridden per-point
      } else if (decomposeMode) {
        var orbCol = ORBITAL_COLORS[Math.min(cloud.l, 3)];
        r = orbCol[0]; g = orbCol[1]; b = orbCol[2];
      } else {
        // Default: shell color, shifted by excitation level
        var color = new THREE.Color(cloud.shellColor);
        r = color.r; g = color.g; b = color.b;

        // Shift toward warmer (red/orange) as excitation increases
        if (excitationLevel > 0) {
          var warmth = Math.min(excitationLevel * 0.3, 0.9);
          // Blend toward orange/red: [1.0, 0.4, 0.1]
          r = r * (1 - warmth) + 1.0 * warmth;
          g = g * (1 - warmth) + 0.4 * warmth;
          b = b * (1 - warmth) + 0.1 * warmth;
        }
      }

      // Normalize densities for this cloud
      let maxD = 0;
      for (let i = 0; i < cloud.count; i++) {
        if (cloud.densities[i] > maxD) maxD = cloud.densities[i];
      }
      if (maxD === 0) maxD = 1;

      for (let i = 0; i < cloud.count; i++) {
        const posIdx = i * 3;
        const outPosIdx = (offset + i) * 3;
        const outColIdx = (offset + i) * 3;

        // Copy positions
        positions[outPosIdx]     = cloud.positions[posIdx];
        positions[outPosIdx + 1] = cloud.positions[posIdx + 1];
        positions[outPosIdx + 2] = cloud.positions[posIdx + 2];

        // Normalized density
        const normD = cloud.densities[i] / maxD;
        const brightness = 0.3 + 0.7 * normD;

        if (phaseMode && cloud.phases) {
          // Phase coloring: positive ψ → blue, negative ψ → orange
          var phaseCol = cloud.phases[i] >= 0 ? PHASE_POS : PHASE_NEG;
          colors[outColIdx]     = phaseCol[0] * brightness;
          colors[outColIdx + 1] = phaseCol[1] * brightness;
          colors[outColIdx + 2] = phaseCol[2] * brightness;
        } else {
          colors[outColIdx]     = r * brightness;
          colors[outColIdx + 1] = g * brightness;
          colors[outColIdx + 2] = b * brightness;
        }

        // Densities for opacity
        densities[offset + i] = normD;

        // Point sizes (denser = slightly smaller for crispness)
        sizes[offset + i] = 1.0 + (1.0 - normD) * 1.5;
      }

      offset += cloud.count;
    }

    return {
      positions,
      colors,
      densities,
      sizes,
      count: totalPoints,
    };
  }

  /**
   * Compute total electron density at a specific point
   *
   * @param {Object} element - Element data
   * @param {number} x, y, z - Cartesian coords in scene units
   * @returns {number} Total electron density
   */
  function totalDensityAt(element, x, y, z) {
    if (!element || !element.electrons) return 0;

    let total = 0;
    const computed = new Set(); // Avoid recomputing same (n,l,m) for spin pairs

    for (const e of element.electrons) {
      const key = `${e.n},${e.l},${e.m}`;
      if (computed.has(key)) {
        // Spin pair in same spatial orbital: density doubles
        total += WavefunctionSolver.probabilityDensityCartesian(
          e.n, e.l, e.m, x, y, z, ELEMENTS.getZeff(element.z, e.n, e.l)
        );
        continue;
      }
      computed.add(key);

      const Zeff = ELEMENTS.getZeff(element.z, e.n, e.l);
      total += WavefunctionSolver.probabilityDensityCartesian(
        e.n, e.l, e.m, x, y, z, Zeff
      );
    }

    return total;
  }

  /**
   * Generate a 2D density slice for cross-section visualization
   *
   * @param {Object} element - Element data
   * @param {string} plane - 'xy', 'xz', or 'yz'
   * @param {number} slicePos - Position along the perpendicular axis (in a₀)
   * @param {number} resolution - Grid resolution per axis
   * @param {number} range - Half-extent of the grid (in a₀)
   * @returns {Object} { data: Float32Array, width, height, maxDensity }
   */
  function generateSlice(element, plane, slicePos, resolution, range) {
    resolution = resolution || 128;
    range = range || 10;
    slicePos = slicePos || 0;

    const data = new Float32Array(resolution * resolution);
    const step = (2 * range) / resolution;
    let maxDensity = 0;

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const u = -range + i * step;
        const v = -range + j * step;

        let x, y, z;
        switch (plane) {
          case 'xy': x = u; y = v; z = slicePos; break;
          case 'xz': x = u; y = slicePos; z = v; break;
          case 'yz': x = slicePos; y = u; z = v; break;
          default:   x = u; y = v; z = slicePos;
        }

        const d = totalDensityAt(element, x, y, z);
        data[i * resolution + j] = d;
        if (d > maxDensity) maxDensity = d;
      }
    }

    return { data, width: resolution, height: resolution, maxDensity, range };
  }

  // ── Public API ──
  return {
    mergeCloudData,
    totalDensityAt,
    generateSlice,
  };
})();

if (typeof window !== 'undefined') {
  window.ElectronDensity = ElectronDensity;
}
