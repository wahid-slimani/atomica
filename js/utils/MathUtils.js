/**
 * ═══════════════════════════════════════════════════
 * MATH UTILS — General Mathematical Helpers
 * ═══════════════════════════════════════════════════
 */

const MathUtils = (function() {
  'use strict';

  /**
   * Factorial n! (memoised)
   */
  const factCache = [1, 1];
  function factorial(n) {
    if (n < 0) return 0;
    if (n < factCache.length) return factCache[n];
    let val = factCache[factCache.length - 1];
    for (let i = factCache.length; i <= n; i++) {
      val *= i;
      factCache[i] = val;
    }
    return val;
  }

  /**
   * Double factorial n!! 
   */
  function doubleFactorial(n) {
    if (n <= 0) return 1;
    let result = 1;
    for (let i = n; i >= 1; i -= 2) {
      result *= i;
    }
    return result;
  }

  /**
   * Binomial coefficient C(n, k)
   */
  function binomial(n, k) {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    let result = 1;
    for (let i = 0; i < k; i++) {
      result = result * (n - i) / (i + 1);
    }
    return Math.round(result);
  }

  /**
   * Linear interpolation
   */
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /**
   * Clamp value to range
   */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /**
   * Map value from one range to another
   */
  function mapRange(val, inMin, inMax, outMin, outMax) {
    return outMin + (val - inMin) * (outMax - outMin) / (inMax - inMin);
  }

  /**
   * Smooth step (Hermite interpolation)
   */
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * Cartesian to Spherical conversion
   * @returns {{ r, theta, phi }}
   */
  function cartesianToSpherical(x, y, z) {
    const r = Math.sqrt(x * x + y * y + z * z);
    if (r < 1e-30) return { r: 0, theta: 0, phi: 0 };
    const theta = Math.acos(clamp(z / r, -1, 1)); // polar angle [0, π]
    const phi = Math.atan2(y, x);                  // azimuthal angle [-π, π]
    return { r, theta, phi };
  }

  /**
   * Spherical to Cartesian conversion
   */
  function sphericalToCartesian(r, theta, phi) {
    const sinTheta = Math.sin(theta);
    return {
      x: r * sinTheta * Math.cos(phi),
      y: r * sinTheta * Math.sin(phi),
      z: r * Math.cos(theta),
    };
  }

  /**
   * Format number with SI prefix: 1.23 × 10^-15 → "1.23 fm"
   */
  function formatSI(value, unit, decimals) {
    decimals = decimals || 3;
    const prefixes = [
      { exp: -15, sym: 'f' },
      { exp: -12, sym: 'p' },
      { exp: -9,  sym: 'n' },
      { exp: -6,  sym: 'µ' },
      { exp: -3,  sym: 'm' },
      { exp: 0,   sym: '' },
      { exp: 3,   sym: 'k' },
      { exp: 6,   sym: 'M' },
      { exp: 9,   sym: 'G' },
      { exp: 12,  sym: 'T' },
    ];

    const absVal = Math.abs(value);
    if (absVal === 0) return '0 ' + unit;

    const order = Math.floor(Math.log10(absVal));
    let best = prefixes[0];
    for (const p of prefixes) {
      if (order >= p.exp) best = p;
    }

    const scaled = value / Math.pow(10, best.exp);
    return scaled.toFixed(decimals) + ' ' + best.sym + unit;
  }

  /**
   * Format number in scientific notation: "1.234 × 10⁻¹⁵"
   */
  function formatScientific(value, decimals) {
    decimals = decimals || 3;
    if (value === 0) return '0';
    const exp = Math.floor(Math.log10(Math.abs(value)));
    const mantissa = value / Math.pow(10, exp);

    const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    let expStr = '';
    const absExp = Math.abs(exp);
    const expDigits = String(absExp);
    if (exp < 0) expStr = '⁻';
    for (const d of expDigits) {
      expStr += superscripts[parseInt(d)];
    }

    return mantissa.toFixed(decimals) + ' × 10' + expStr;
  }

  /**
   * Pseudo-random with seed (for reproducible clouds)
   */
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  return {
    factorial,
    doubleFactorial,
    binomial,
    lerp,
    clamp,
    mapRange,
    smoothstep,
    cartesianToSpherical,
    sphericalToCartesian,
    formatSI,
    formatScientific,
    seededRandom,
  };
})();

if (typeof window !== 'undefined') {
  window.MathUtils = MathUtils;
}
