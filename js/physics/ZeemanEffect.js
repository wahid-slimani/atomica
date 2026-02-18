/**
 * ═══════════════════════════════════════════════════
 * ZEEMAN EFFECT — Magnetic Field Splitting
 * ═══════════════════════════════════════════════════
 *
 * Computes energy level splitting in external magnetic field:
 *   - Normal Zeeman effect (l ≠ 0, S = 0)
 *   - Anomalous Zeeman effect (S ≠ 0)
 *   - Paschen-Back regime (strong field)
 *   - Transition selection rules: Δm_J = 0, ±1
 */

const ZeemanEffect = (function() {
  'use strict';

  const C = CONSTANTS;

  // Bohr magneton in eV/T
  const MU_B_EV = 5.7883818060e-5; // eV/T

  /**
   * Normal Zeeman splitting (no spin, or spin cancelled)
   * ΔE = m_l × μ_B × B
   *
   * @param {number} ml - Magnetic quantum number
   * @param {number} B - Magnetic field in Tesla
   * @returns {number} Energy shift in eV
   */
  function normalZeeman(ml, B) {
    return ml * MU_B_EV * B;
  }

  /**
   * Anomalous Zeeman splitting (with spin-orbit coupling)
   * ΔE = g_J × m_J × μ_B × B
   *
   * @param {number} l - Orbital angular momentum quantum number
   * @param {number} s - Spin (0.5 for single electron)
   * @param {number} j - Total angular momentum quantum number
   * @param {number} mj - Magnetic quantum number for J: -j, ..., +j
   * @param {number} B - Magnetic field in Tesla
   * @returns {number} Energy shift in eV
   */
  function anomalousZeeman(l, s, j, mj, B) {
    const gJ = SpinOrbitCoupling.landeG(l, s, j);
    return gJ * mj * MU_B_EV * B;
  }

  /**
   * Generate all m_J sublevels for a given j
   * @param {number} j - Total angular momentum quantum number
   * @returns {Array<number>} Array of m_J values from -j to +j
   */
  function mjValues(j) {
    const values = [];
    for (let mj = -j; mj <= j; mj += 1) {
      values.push(mj);
    }
    return values;
  }

  /**
   * Compute all Zeeman sublevels for a term (l, s, j) in field B
   *
   * @param {number} Z - Atomic number
   * @param {number} n - Principal quantum number
   * @param {number} l - Orbital angular momentum
   * @param {number} j - Total angular momentum
   * @param {number} B - Magnetic field in Tesla
   * @returns {Array<Object>} Array of { mj, energy_eV, gJ, shift_eV }
   */
  function computeSublevels(Z, n, l, j, B) {
    const s = 0.5;
    const gJ = SpinOrbitCoupling.landeG(l, s, j);
    const baseEnergy = SpinOrbitCoupling.totalEnergy(Z, n, l, j);

    const mjs = mjValues(j);
    return mjs.map(mj => {
      const shift = anomalousZeeman(l, s, j, mj, B);
      return {
        mj: mj,
        energy_eV: baseEnergy + shift,
        gJ: gJ,
        shift_eV: shift,
        shift_meV: shift * 1000,
      };
    });
  }

  /**
   * Paschen-Back regime check
   * When μ_B × B >> ΔE_so, we enter Paschen-Back regime
   *
   * @returns {string} 'weak' | 'intermediate' | 'strong' (Paschen-Back)
   */
  function fieldRegime(Z, n, l, B) {
    if (l === 0) return 'weak'; // No splitting for s-orbitals
    
    const splitting = Math.abs(SpinOrbitCoupling.fineStructureSplitting(Z, n, l));
    const zeemanEnergy = MU_B_EV * B;

    if (splitting === 0) return 'weak';
    const ratio = zeemanEnergy / splitting;

    if (ratio < 0.1) return 'weak';
    if (ratio > 10) return 'strong';
    return 'intermediate';
  }

  /**
   * Paschen-Back sublevels (strong field limit)
   * In this regime, L and S decouple:
   * ΔE = (m_l + 2m_s) × μ_B × B
   */
  function paschenBackSublevels(Z, n, l, B) {
    const baseEnergy = AtomicPhysics.orbitalEnergy(Z, n, l);
    const sublevels = [];

    for (let ml = -l; ml <= l; ml++) {
      for (const ms of [-0.5, 0.5]) {
        const shift = (ml + 2 * ms) * MU_B_EV * B;
        sublevels.push({
          ml: ml,
          ms: ms,
          energy_eV: baseEnergy + shift,
          shift_eV: shift,
        });
      }
    }

    return sublevels;
  }

  /**
   * Selection rules for Zeeman transitions
   * Δm_J = 0 (π, linearly polarised along B)
   * Δm_J = ±1 (σ±, circularly polarised)
   *
   * @param {Object} upper - { l, j, sublevels }
   * @param {Object} lower - { l, j, sublevels }
   * @returns {Array<Object>} Allowed transitions with { upper, lower, deltaE, polarization }
   */
  function allowedTransitions(upper, lower) {
    const transitions = [];

    // Electric dipole selection: Δl = ±1, Δj = 0, ±1, Δm_J = 0, ±1
    if (Math.abs(upper.l - lower.l) !== 1) return transitions;
    if (Math.abs(upper.j - lower.j) > 1) return transitions;

    for (const u of upper.sublevels) {
      for (const lo of lower.sublevels) {
        const dmj = u.mj - lo.mj;
        if (Math.abs(dmj) <= 1) {
          let polarization;
          if (dmj === 0) polarization = 'π';
          else if (dmj === 1) polarization = 'σ+';
          else polarization = 'σ−';

          transitions.push({
            upperMj: u.mj,
            lowerMj: lo.mj,
            deltaE_eV: u.energy_eV - lo.energy_eV,
            wavelength_nm: Math.abs(1240 / (u.energy_eV - lo.energy_eV)),
            polarization: polarization,
            deltaMj: dmj,
          });
        }
      }
    }

    return transitions;
  }

  /**
   * Get comprehensive Zeeman info for UI
   */
  function getZeemanInfo(Z, n, l, B) {
    if (B === 0) {
      return { hasEffect: false, message: 'No magnetic field applied' };
    }

    const regime = fieldRegime(Z, n, l, B);
    const s = 0.5;

    let result = {
      hasEffect: true,
      B_Tesla: B,
      regime: regime,
      sublevels: {},
    };

    if (l === 0) {
      // Only spin splitting for s-orbitals
      const j = 0.5;
      result.sublevels[j] = computeSublevels(Z, n, l, j, B);
    } else {
      if (regime === 'strong') {
        // Paschen-Back
        result.paschenBack = paschenBackSublevels(Z, n, l, B);
      } else {
        // Weak or intermediate: use j-coupled sublevels
        const jHigh = l + s;
        const jLow = l - s;
        result.sublevels[jHigh] = computeSublevels(Z, n, l, jHigh, B);
        if (jLow >= 0) {
          result.sublevels[jLow] = computeSublevels(Z, n, l, jLow, B);
        }
      }
    }

    return result;
  }

  return {
    normalZeeman,
    anomalousZeeman,
    mjValues,
    computeSublevels,
    fieldRegime,
    paschenBackSublevels,
    allowedTransitions,
    getZeemanInfo,
    MU_B_EV,
  };
})();

if (typeof window !== 'undefined') {
  window.ZeemanEffect = ZeemanEffect;
}
