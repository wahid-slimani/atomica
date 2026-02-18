/**
 * ═══════════════════════════════════════════════════
 * RADIAL WAVEFUNCTIONS — R_nl(r)
 * ═══════════════════════════════════════════════════
 *
 * Exact analytical solutions for hydrogen-like atoms.
 * R_nl(r) = N_nl × ρ^l × L^(2l+1)_(n-l-1)(ρ) × exp(-ρ/2)
 *
 * where:
 *   ρ = 2Zr/(na₀)
 *   L^α_k are generalized Laguerre polynomials
 *   N_nl = normalization constant
 */

const RadialFunctions = (function() {
  'use strict';

  const a0 = CONSTANTS.BOHR_RADIUS_PM; // Bohr radius in pm (52.918 pm)

  /**
   * Factorial: n!
   */
  function factorial(n) {
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  }

  /**
   * Generalized Laguerre polynomial L^α_k(x)
   * Using the recurrence relation:
   *   L^α_0(x) = 1
   *   L^α_1(x) = 1 + α - x
   *   L^α_{k+1}(x) = [(2k + 1 + α - x) L^α_k(x) - (k + α) L^α_{k-1}(x)] / (k+1)
   */
  function laguerreL(k, alpha, x) {
    if (k === 0) return 1;
    if (k === 1) return 1 + alpha - x;

    let Lkm1 = 1;           // L^α_0
    let Lk = 1 + alpha - x; // L^α_1

    for (let i = 1; i < k; i++) {
      const Lkp1 = ((2 * i + 1 + alpha - x) * Lk - (i + alpha) * Lkm1) / (i + 1);
      Lkm1 = Lk;
      Lk = Lkp1;
    }
    return Lk;
  }

  /**
   * Normalization constant for R_nl
   * N_nl = -sqrt( (2Z/(na₀))³ × (n-l-1)! / (2n × [(n+l)!]³) )
   * 
   * Simplified (positive definite form):
   * N_nl = sqrt( (2Z/(na₀))³ × (n-l-1)! / (2n × [(n+l)!]³) )
   */
  function normalization(n, l, Z) {
    const a = 2 * Z / (n * a0);
    const prefactor = Math.pow(a, 3);
    const num = factorial(n - l - 1);
    const den = 2 * n * Math.pow(factorial(n + l), 3);
    return Math.sqrt(prefactor * num / den);
  }

  /**
   * Calculate R_nl(r) for hydrogen-like atom
   *
   * @param {number} n - Principal quantum number (1, 2, 3, ...)
   * @param {number} l - Azimuthal quantum number (0, 1, ..., n-1)
   * @param {number} r - Radius in pm (picometers)
   * @param {number} Z - Effective nuclear charge (default 1 for hydrogen)
   * @returns {number} R_nl(r) value
   *
   * R_nl(r) = N_nl × ρ^l × L^(2l+1)_(n-l-1)(ρ) × exp(-ρ/2)
   * where ρ = 2Zr/(na₀)
   */
  function R(n, l, r, Z) {
    Z = Z || 1;
    const rho = 2 * Z * r / (n * a0);
    const N = normalization(n, l, Z);

    // ρ^l (for l=0, this is 1)
    const rhoL = Math.pow(rho, l);

    // Generalized Laguerre polynomial L^(2l+1)_(n-l-1)(ρ)
    const k = n - l - 1;   // Degree of Laguerre polynomial
    const alpha = 2 * l + 1; // Order
    const L = laguerreL(k, alpha, rho);

    // Exponential decay
    const expTerm = Math.exp(-rho / 2);

    return N * rhoL * L * expTerm;
  }

  /**
   * Probability density: |R_nl(r)|² × r²
   * This is what determines where electrons are most likely found
   * P(r) = |R_nl|² × r²  (radial probability distribution)
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} r - Radius in pm
   * @param {number} Z - Effective nuclear charge
   * @returns {number} Radial probability density
   */
  function radialProbability(n, l, r, Z) {
    const Rnl = R(n, l, r, Z);
    return Rnl * Rnl * r * r;
  }

  /**
   * Find the radius of maximum probability (most probable radius)
   * For 1s orbital: r_max = a₀/Z
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} Z - Effective nuclear charge
   * @returns {number} Most probable radius in pm
   */
  function mostProbableRadius(n, l, Z) {
    Z = Z || 1;
    // Search between 0 and a large multiple of n²a₀/Z
    const rMax = 4 * n * n * a0 / Z;
    const steps = 500;
    const dr = rMax / steps;

    let maxP = 0;
    let maxR = 0;

    for (let i = 1; i <= steps; i++) {
      const r = i * dr;
      const p = radialProbability(n, l, r, Z);
      if (p > maxP) {
        maxP = p;
        maxR = r;
      }
    }
    return maxR;
  }

  /**
   * Get the maximum extent of an orbital for visualization
   * Returns the radius beyond which |ψ|² drops below threshold
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} Z - Effective nuclear charge
   * @param {number} threshold - Cutoff fraction (default 0.001)
   * @returns {number} Maximum radius in scene units (a₀)
   */
  function maxExtent(n, l, Z, threshold) {
    Z = Z || 1;
    threshold = threshold || 0.001;

    // Find the max probability first
    const rMostProb = mostProbableRadius(n, l, Z);
    const pMax = radialProbability(n, l, rMostProb, Z);

    if (pMax === 0) return n * n * a0 / Z * CONSTANTS.MAX_R_FACTOR;

    // Search outward from peak until P drops below threshold × Pmax
    const cutoff = threshold * pMax;
    const rStart = rMostProb;
    const dr = a0 / (2 * Z);

    let r = rStart;
    while (r < 50 * n * n * a0 / Z) {
      r += dr;
      if (radialProbability(n, l, r, Z) < cutoff) break;
    }

    // Convert pm to scene units (1 scene unit = a₀)
    return r / a0;
  }

  /**
   * Get maximum probability density for a given orbital
   * Used for acceptance-rejection normalization
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} Z - Effective nuclear charge
   * @returns {number} Maximum of |R_nl|²r²
   */
  function maxRadialProbability(n, l, Z) {
    Z = Z || 1;
    const rMax = 4 * n * n * a0 / Z;
    const steps = 1000;
    const dr = rMax / steps;
    let maxP = 0;

    for (let i = 1; i <= steps; i++) {
      const r = i * dr;
      const p = radialProbability(n, l, r, Z);
      if (p > maxP) maxP = p;
    }
    return maxP;
  }

  // ── Public API ──
  return {
    R,
    radialProbability,
    mostProbableRadius,
    maxExtent,
    maxRadialProbability,
    laguerreL,
    normalization,
    factorial,
  };
})();

if (typeof window !== 'undefined') {
  window.RadialFunctions = RadialFunctions;
}
