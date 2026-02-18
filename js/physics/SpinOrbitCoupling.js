/**
 * ═══════════════════════════════════════════════════
 * SPIN-ORBIT COUPLING — Fine Structure
 * ═══════════════════════════════════════════════════
 *
 * Computes spin-orbit interaction effects:
 *   - Fine structure energy correction  ΔE_so
 *   - j = l ± s coupling
 *   - Spectroscopic term symbols (²S+1)L_J
 *   - Landé g-factor
 *   - Fine structure constant contribution
 */

const SpinOrbitCoupling = (function() {
  'use strict';

  const C = CONSTANTS;

  // Spectroscopic notation for L values
  const L_SYMBOLS = ['S', 'P', 'D', 'F', 'G', 'H', 'I', 'K', 'L', 'M'];

  /**
   * Spin-orbit energy correction (first-order perturbation theory)
   *
   * ΔE_so = (α² × Z⁴ × E_n) / (n × l(l+½)(l+1)) × [j(j+1) - l(l+1) - s(s+1)] / 2
   *
   * For hydrogen-like:
   * ΔE_so = (α² × Z_eff⁴ × 13.6 eV) / (2n³ × l(l+½)(l+1)) × [j(j+1) - l(l+1) - 3/4]
   *
   * @param {number} Z - Atomic number
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number (l > 0)
   * @param {number} j - Total angular momentum quantum number
   * @returns {number} Energy correction in eV
   */
  function energyCorrection(Z, n, l, j) {
    if (l === 0) return 0; // No spin-orbit coupling for s-orbitals

    const Zeff = AtomicPhysics.effectiveZ(Z, n, l);
    const s = 0.5;

    // <L·S> = ½[j(j+1) - l(l+1) - s(s+1)]
    const LS = 0.5 * (j * (j + 1) - l * (l + 1) - s * (s + 1));

    // Spin-orbit constant:
    // ξ_nl ∝ Z_eff⁴ × α² / (n³ × l(l+½)(l+1))
    const alpha2 = C.ALPHA * C.ALPHA;
    const denom = n * n * n * l * (l + 0.5) * (l + 1);
    if (denom === 0) return 0;

    const xi = alpha2 * Math.pow(Zeff, 4) * C.RYDBERG_EV / denom;

    return xi * LS;
  }

  /**
   * Fine structure splitting between j = l + ½ and j = l - ½
   * 
   * ΔE_fs = ξ_nl × (l + ½) for l > 0
   *
   * @returns {number} Splitting in eV
   */
  function fineStructureSplitting(Z, n, l) {
    if (l === 0) return 0;
    const jHigh = l + 0.5;
    const jLow = l - 0.5;
    return energyCorrection(Z, n, l, jHigh) - energyCorrection(Z, n, l, jLow);
  }

  /**
   * Total energy including fine structure
   * E_total = E_n + ΔE_so
   */
  function totalEnergy(Z, n, l, j) {
    return AtomicPhysics.orbitalEnergy(Z, n, l) + energyCorrection(Z, n, l, j);
  }

  /**
   * Landé g-factor
   * g_J = 1 + [j(j+1) + s(s+1) - l(l+1)] / [2j(j+1)]
   */
  function landeG(l, s, j) {
    if (j === 0) return 0;
    const num = j * (j + 1) + s * (s + 1) - l * (l + 1);
    const den = 2 * j * (j + 1);
    return 1 + num / den;
  }

  /**
   * Spectroscopic term symbol: ²S+1 L_J
   *
   * @param {number} S - Total spin
   * @param {number} L - Total orbital angular momentum
   * @param {number} J - Total angular momentum
   * @returns {string} e.g., "²P₃/₂"
   */
  function termSymbol(S, L, J) {
    const multiplicity = 2 * S + 1;
    const Lsym = L_SYMBOLS[L] || '?';

    // Format J (can be half-integer)
    let Jstr;
    if (J === Math.floor(J)) {
      Jstr = J.toString();
    } else {
      Jstr = (2 * J) + '/2';
    }

    return multiplicity + Lsym + '_' + Jstr;
  }

  /**
   * Generate term symbol for a single electron in (n, l)
   */
  function electronTermSymbol(n, l) {
    const s = 0.5;
    const jValues = [Math.abs(l - s), l + s];
    return jValues.map(j => ({
      j: j,
      symbol: termSymbol(s, l, j),
      label: n + L_SYMBOLS[l].toLowerCase() + (j === l + 0.5 ? '_{' + (2*l+2) + '/2}' : '_{' + (2*l) + '/2}'),
    }));
  }

  /**
   * Get fine structure info for display
   */
  function getFineStructureInfo(Z, n, l) {
    if (l === 0) {
      return {
        hasCoupling: false,
        message: 's-orbitals have no spin-orbit coupling (l=0)',
      };
    }

    const jHigh = l + 0.5;
    const jLow = l - 0.5;
    const splitting = fineStructureSplitting(Z, n, l);
    const Ebase = AtomicPhysics.orbitalEnergy(Z, n, l);

    return {
      hasCoupling: true,
      l: l,
      jHigh: jHigh,
      jLow: jLow,
      baseEnergy_eV: Ebase,
      energyHigh_eV: totalEnergy(Z, n, l, jHigh),
      energyLow_eV: totalEnergy(Z, n, l, jLow),
      splitting_eV: splitting,
      splitting_meV: splitting * 1000,
      termHigh: termSymbol(0.5, l, jHigh),
      termLow: termSymbol(0.5, l, jLow),
      landeGHigh: +landeG(l, 0.5, jHigh).toFixed(4),
      landeGLow: +landeG(l, 0.5, jLow).toFixed(4),
    };
  }

  return {
    energyCorrection,
    fineStructureSplitting,
    totalEnergy,
    landeG,
    termSymbol,
    electronTermSymbol,
    getFineStructureInfo,
  };
})();

if (typeof window !== 'undefined') {
  window.SpinOrbitCoupling = SpinOrbitCoupling;
}
