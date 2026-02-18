/**
 * ═══════════════════════════════════════════════════
 * SPHERICAL HARMONICS — Y_lm(θ, φ)
 * ═══════════════════════════════════════════════════
 *
 * Angular part of the hydrogen wavefunction.
 * We use REAL spherical harmonics for visualization
 * (linear combinations of complex Y_lm that are purely real).
 *
 * Real forms:
 *   Y_l,0         = Y^0_l              (already real)
 *   Y_l,m (m>0)   = (1/√2)[Y^m_l + (-1)^m Y^{-m}_l]   (cosine-like)
 *   Y_l,m (m<0)   = (i/√2)[Y^{-|m|}_l - (-1)^m Y^{|m|}_l] (sine-like)
 *
 * These give the familiar shapes: s(sphere), p(dumbbell), d(cloverleaf), etc.
 */

const SphericalHarmonics = (function() {
  'use strict';

  const PI = Math.PI;
  const SQRT_PI = Math.sqrt(PI);

  /**
   * Associated Legendre polynomial P_l^m(x)
   * Uses recurrence relation for numerical stability.
   *
   * @param {number} l - Degree
   * @param {number} m - Order (0 <= m <= l)
   * @param {number} x - cos(θ), x ∈ [-1, 1]
   * @returns {number} P_l^m(x)
   */
  function associatedLegendre(l, m, x) {
    // Absolute value of m
    const absm = Math.abs(m);

    if (absm > l) return 0;

    // Start with P_m^m using double factorial formula
    let pmm = 1.0;
    if (absm > 0) {
      const somx2 = Math.sqrt((1 - x) * (1 + x));
      let fact = 1.0;
      for (let i = 1; i <= absm; i++) {
        pmm *= -fact * somx2;
        fact += 2.0;
      }
    }

    if (l === absm) return pmm;

    // P_{m+1}^m
    let pmmp1 = x * (2 * absm + 1) * pmm;
    if (l === absm + 1) return pmmp1;

    // Recurrence for P_l^m
    let pll = 0;
    for (let ll = absm + 2; ll <= l; ll++) {
      pll = (x * (2 * ll - 1) * pmmp1 - (ll + absm - 1) * pmm) / (ll - absm);
      pmm = pmmp1;
      pmmp1 = pll;
    }
    return pll;
  }

  /**
   * Factorial helper
   */
  function factorial(n) {
    if (n <= 1) return 1;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  /**
   * Normalization constant K_lm for spherical harmonics
   * K_lm = sqrt((2l+1)/(4π) × (l-|m|)!/(l+|m|)!)
   */
  function K(l, m) {
    const absm = Math.abs(m);
    return Math.sqrt(
      ((2 * l + 1) / (4 * PI)) *
      (factorial(l - absm) / factorial(l + absm))
    );
  }

  /**
   * Real spherical harmonic Y_lm(θ, φ)
   *
   * Returns the real-valued spherical harmonic that corresponds
   * to the standard orbital shapes (px, py, pz, dxy, etc.)
   *
   * @param {number} l - Azimuthal quantum number (0, 1, 2, ...)
   * @param {number} m - Magnetic quantum number (-l, ..., 0, ..., +l)
   * @param {number} theta - Polar angle [0, π]
   * @param {number} phi - Azimuthal angle [0, 2π]
   * @returns {number} Y_lm(θ, φ)
   */
  function Y(l, m, theta, phi) {
    const cosTheta = Math.cos(theta);
    const absm = Math.abs(m);

    if (m === 0) {
      // Y_l,0 = K_l0 × P_l^0(cosθ)
      return K(l, 0) * associatedLegendre(l, 0, cosTheta);
    } else if (m > 0) {
      // Y_l,m>0 = √2 × K_lm × P_l^m(cosθ) × cos(mφ)
      return Math.SQRT2 * K(l, m) * associatedLegendre(l, m, cosTheta) * Math.cos(m * phi);
    } else {
      // Y_l,m<0 = √2 × K_lm × P_l^|m|(cosθ) × sin(|m|φ)
      return Math.SQRT2 * K(l, absm) * associatedLegendre(l, absm, cosTheta) * Math.sin(absm * phi);
    }
  }

  /**
   * Get maximum absolute value of Y_lm over all angles
   * Used for normalization in acceptance-rejection sampling
   *
   * @param {number} l - Azimuthal quantum number
   * @param {number} m - Magnetic quantum number
   * @returns {number} max|Y_lm| over all angles
   */
  function maxAbsY(l, m) {
    // Sample over a grid of angles
    const N = 100;
    let maxVal = 0;

    for (let i = 0; i <= N; i++) {
      const theta = (i / N) * PI;
      for (let j = 0; j <= 2 * N; j++) {
        const phi = (j / N) * PI;
        const val = Math.abs(Y(l, m, theta, phi));
        if (val > maxVal) maxVal = val;
      }
    }
    return maxVal;
  }

  /**
   * Orbital shape description map
   */
  const ORBITAL_NAMES = {
    '0,0':   's',
    '1,-1':  'p_x',
    '1,0':   'p_z',
    '1,1':   'p_y',
    '2,-2':  'd_xy',
    '2,-1':  'd_yz',
    '2,0':   'd_z²',
    '2,1':   'd_xz',
    '2,2':   'd_x²-y²',
    '3,-3':  'f_y(3x²-y²)',
    '3,-2':  'f_xyz',
    '3,-1':  'f_yz²',
    '3,0':   'f_z³',
    '3,1':   'f_xz²',
    '3,2':   'f_z(x²-y²)',
    '3,3':   'f_x(x²-3y²)',
  };

  function getOrbitalName(l, m) {
    return ORBITAL_NAMES[`${l},${m}`] || `l=${l},m=${m}`;
  }

  // ── Public API ──
  return {
    Y,
    associatedLegendre,
    K,
    maxAbsY,
    getOrbitalName,
    ORBITAL_NAMES,
  };
})();

if (typeof window !== 'undefined') {
  window.SphericalHarmonics = SphericalHarmonics;
}
