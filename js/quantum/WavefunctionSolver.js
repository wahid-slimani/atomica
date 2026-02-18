/**
 * ═══════════════════════════════════════════════════
 * WAVEFUNCTION SOLVER — ψ(r, θ, φ) = R_nl(r) × Y_lm(θ, φ)
 * ═══════════════════════════════════════════════════
 *
 * Combines radial and angular parts to compute the full
 * hydrogen-like wavefunction at any point in space.
 *
 * For multi-electron atoms, we use the independent-particle
 * approximation with Slater's effective nuclear charge Z_eff.
 */

const WavefunctionSolver = (function() {
  'use strict';

  const a0 = CONSTANTS.BOHR_RADIUS_PM;

  /**
   * Full wavefunction ψ_nlm(r, θ, φ)
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} m - Magnetic quantum number
   * @param {number} r - Radius in pm
   * @param {number} theta - Polar angle [0, π]
   * @param {number} phi - Azimuthal angle [0, 2π]
   * @param {number} Z - Effective nuclear charge
   * @returns {number} ψ(r, θ, φ)
   */
  function psi(n, l, m, r, theta, phi, Z) {
    Z = Z || 1;
    const radial = RadialFunctions.R(n, l, r, Z);
    const angular = SphericalHarmonics.Y(l, m, theta, phi);
    return radial * angular;
  }

  /**
   * Probability density |ψ|² at a point
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} m - Magnetic quantum number
   * @param {number} r - Radius in pm
   * @param {number} theta - Polar angle [0, π]
   * @param {number} phi - Azimuthal angle [0, 2π]
   * @param {number} Z - Effective nuclear charge
   * @returns {number} |ψ|²
   */
  function probabilityDensity(n, l, m, r, theta, phi, Z) {
    const val = psi(n, l, m, r, theta, phi, Z);
    return val * val;
  }

  /**
   * Compute |ψ|² at Cartesian coordinates (x, y, z)
   * Converts to spherical coordinates internally.
   *
   * @param {number} n, l, m - Quantum numbers
   * @param {number} x, y, z - Cartesian coords in scene units (a₀)
   * @param {number} Z - Effective nuclear charge
   * @returns {number} |ψ|²
   */
  function probabilityDensityCartesian(n, l, m, x, y, z, Z) {
    // Convert scene units to pm
    const xpm = x * a0;
    const ypm = y * a0;
    const zpm = z * a0;

    const r = Math.sqrt(xpm * xpm + ypm * ypm + zpm * zpm);
    if (r < 1e-10) {
      // At origin: only s orbitals (l=0) have non-zero value
      if (l === 0) {
        const Rnl = RadialFunctions.R(n, 0, 0.001, Z || 1);
        const Y00 = SphericalHarmonics.Y(0, 0, 0, 0);
        return Rnl * Rnl * Y00 * Y00;
      }
      return 0;
    }

    const theta = Math.acos(Math.max(-1, Math.min(1, zpm / r)));
    const phi = Math.atan2(ypm, xpm);

    return probabilityDensity(n, l, m, r, theta, phi < 0 ? phi + 2 * Math.PI : phi, Z);
  }

  /**
   * Compute the maximum |ψ|² for an orbital
   * Needed for acceptance-rejection sampling normalization
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} m - Magnetic quantum number
   * @param {number} Z - Effective nuclear charge
   * @returns {number} Maximum probability density
   */
  function maxProbabilityDensity(n, l, m, Z) {
    Z = Z || 1;

    // Find max of radial part
    const rMaxProb = RadialFunctions.mostProbableRadius(n, l, Z);

    // For l=0, m=0: symmetric, so max is at r_max
    if (l === 0) {
      const Rval = RadialFunctions.R(n, 0, rMaxProb, Z);
      const Yval = SphericalHarmonics.Y(0, 0, 0, 0);
      return Rval * Rval * Yval * Yval;
    }

    // For l>0, need to find angular max too
    const maxY = SphericalHarmonics.maxAbsY(l, m);
    const Rval = RadialFunctions.R(n, l, rMaxProb, Z);

    return Rval * Rval * maxY * maxY;
  }

  /**
   * Get visualization parameters for an orbital
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} m - Magnetic quantum number
   * @param {number} Z - Effective nuclear charge
   * @returns {Object} { maxR, maxDensity, mostProbableR, radialNodes, angularNodes }
   */
  function getOrbitalInfo(n, l, m, Z) {
    Z = Z || 1;
    return {
      maxR: RadialFunctions.maxExtent(n, l, Z),
      maxDensity: maxProbabilityDensity(n, l, m, Z),
      mostProbableR: RadialFunctions.mostProbableRadius(n, l, Z) / a0, // in a₀ units
      radialNodes: QuantumNumbers.radialNodes(n, l),
      angularNodes: QuantumNumbers.angularNodes(l),
      energy: QuantumNumbers.energyLevel(n, Z),
      label: QuantumNumbers.orbitalLabel(n, l),
    };
  }

  // ── Public API ──
  return {
    psi,
    probabilityDensity,
    probabilityDensityCartesian,
    maxProbabilityDensity,
    getOrbitalInfo,
  };
})();

if (typeof window !== 'undefined') {
  window.WavefunctionSolver = WavefunctionSolver;
}
