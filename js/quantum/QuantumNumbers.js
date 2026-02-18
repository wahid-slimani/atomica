/**
 * ═══════════════════════════════════════════════════
 * QUANTUM NUMBERS — (n, l, m, s) management
 * ═══════════════════════════════════════════════════
 *
 * Manages quantum number validation, orbital filling order
 * (Aufbau principle), Pauli exclusion, and Hund's rule.
 */

const QuantumNumbers = (function() {
  'use strict';

  const ORBITAL_LETTERS = CONSTANTS.ORBITAL_LETTERS; // ['s','p','d','f','g','h','i']

  /**
   * Validate quantum numbers
   * Rules:
   *   n >= 1
   *   0 <= l < n
   *   -l <= m <= l
   *   s = +½ or -½
   */
  function isValid(n, l, m, s) {
    if (!Number.isInteger(n) || n < 1) return false;
    if (!Number.isInteger(l) || l < 0 || l >= n) return false;
    if (!Number.isInteger(m) || m < -l || m > l) return false;
    if (s !== 0.5 && s !== -0.5) return false;
    return true;
  }

  /**
   * Maximum number of electrons in a subshell (n, l)
   * = 2(2l + 1)
   */
  function subshellCapacity(l) {
    return 2 * (2 * l + 1);
  }

  /**
   * Maximum number of electrons in a shell n
   * = 2n²
   */
  function shellCapacity(n) {
    return 2 * n * n;
  }

  /**
   * Aufbau filling order
   * Returns array of [n, l] in energetic filling order
   */
  function aufbauOrder() {
    return [
      [1,0],                             // 1s
      [2,0], [2,1],                      // 2s, 2p
      [3,0], [3,1],                      // 3s, 3p
      [4,0], [3,2], [4,1],              // 4s, 3d, 4p
      [5,0], [4,2], [5,1],              // 5s, 4d, 5p
      [6,0], [4,3], [5,2], [6,1],       // 6s, 4f, 5d, 6p
      [7,0], [5,3], [6,2], [7,1],       // 7s, 5f, 6d, 7p
    ];
  }

  /**
   * Get orbital label string
   * e.g., (3, 2) → "3d"
   */
  function orbitalLabel(n, l) {
    return `${n}${ORBITAL_LETTERS[l] || '?'}`;
  }

  /**
   * Get all distinct orbitals occupied by an element's electrons
   * Returns array of { n, l, count, label }
   */
  function getOccupiedOrbitals(element) {
    if (!element || !element.electrons) return [];

    const map = new Map();
    for (const e of element.electrons) {
      const key = `${e.n},${e.l}`;
      if (!map.has(key)) {
        map.set(key, { n: e.n, l: e.l, count: 0, label: orbitalLabel(e.n, e.l) });
      }
      map.get(key).count++;
    }

    return Array.from(map.values());
  }

  /**
   * Get number of radial nodes for orbital (n, l)
   * = n - l - 1
   */
  function radialNodes(n, l) {
    return n - l - 1;
  }

  /**
   * Get number of angular nodes for orbital l
   * = l
   */
  function angularNodes(l) {
    return l;
  }

  /**
   * Total nodes = n - 1
   */
  function totalNodes(n) {
    return n - 1;
  }

  /**
   * Energy of hydrogen-like orbital (in eV)
   * E_n = -13.6 × Z²eff / n²
   */
  function energyLevel(n, Zeff) {
    Zeff = Zeff || 1;
    return CONSTANTS.RYDBERG_EV * Zeff * Zeff / (n * n) * (-1);
  }

  /**
   * Angular momentum magnitude
   * L = √(l(l+1)) ℏ
   * Returns in units of ℏ
   */
  function angularMomentum(l) {
    return Math.sqrt(l * (l + 1));
  }

  /**
   * Spin angular momentum magnitude
   * S = √(s(s+1)) ℏ where s=1/2
   * Returns in units of ℏ
   */
  function spinMomentum() {
    return Math.sqrt(0.5 * 1.5); // √(3/4) ≈ 0.866
  }

  /**
   * Total angular momentum quantum number j
   * j = l ± s (for single electron, s = 1/2)
   */
  function totalAngularJ(l, s) {
    return Math.abs(l + s); // j = l + 1/2 or |l - 1/2|
  }

  // ── Public API ──
  return {
    isValid,
    subshellCapacity,
    shellCapacity,
    aufbauOrder,
    orbitalLabel,
    getOccupiedOrbitals,
    radialNodes,
    angularNodes,
    totalNodes,
    energyLevel,
    angularMomentum,
    spinMomentum,
    totalAngularJ,
    ORBITAL_LETTERS,
  };
})();

if (typeof window !== 'undefined') {
  window.QuantumNumbers = QuantumNumbers;
}
