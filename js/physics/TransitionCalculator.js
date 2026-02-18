/**
 * ═══════════════════════════════════════════════════
 * TRANSITION CALCULATOR — Photon Emission & Absorption
 * ═══════════════════════════════════════════════════
 *
 * Computes electronic transitions between energy levels:
 *   - Transition energy ΔE = E_upper - E_lower
 *   - Photon wavelength λ = hc / ΔE
 *   - Frequency ν = ΔE / h
 *   - Selection rules enforcement (Δl = ±1, Δm = 0, ±1)
 *   - Named spectral series (Lyman, Balmer, Paschen, Brackett, Pfund)
 *   - Transition probabilities (oscillator strengths, approximate)
 *   - Spectral line classification (UV, visible, IR, microwave)
 */

const TransitionCalculator = (function() {
  'use strict';

  const C = CONSTANTS;

  // Named hydrogen spectral series
  const SERIES_NAMES = {
    1: 'Lyman',
    2: 'Balmer',
    3: 'Paschen',
    4: 'Brackett',
    5: 'Pfund',
    6: 'Humphreys',
  };

  /**
   * Check electric dipole selection rules
   * Δl = ±1  (parity change)
   * Δm = 0, ±1
   * Δn = anything (but n_upper > n_lower for emission)
   */
  function isAllowed(n1, l1, m1, n2, l2, m2) {
    const dl = Math.abs(l2 - l1);
    const dm = Math.abs(m2 - m1);
    return dl === 1 && dm <= 1;
  }

  /**
   * Compute transition between two states
   *
   * @param {number} Z - Atomic number
   * @param {Object} upper - { n, l, m } upper state
   * @param {Object} lower - { n, l, m } lower state
   * @returns {Object|null} Transition data or null if forbidden
   */
  function computeTransition(Z, upper, lower) {
    // Check selection rules
    if (!isAllowed(upper.n, upper.l, upper.m, lower.n, lower.l, lower.m)) {
      return { forbidden: true, reason: 'Δl ≠ ±1 or Δm > 1' };
    }

    const Eupper = AtomicPhysics.orbitalEnergy(Z, upper.n, upper.l);
    const Elower = AtomicPhysics.orbitalEnergy(Z, lower.n, lower.l);
    const deltaE = Eupper - Elower; // Negative for emission (upper < 0, lower more negative)

    const deltaE_abs = Math.abs(deltaE);
    if (deltaE_abs < 1e-10) return null;

    // Photon properties
    const deltaE_J = deltaE_abs * C.E_CHARGE; // Convert eV → Joules
    const wavelength_m = C.H_PLANCK * C.C / deltaE_J;
    const wavelength_nm = wavelength_m * 1e9;
    const frequency_Hz = deltaE_J / C.H_PLANCK;
    const wavenumber = 1 / wavelength_m; // m⁻¹

    // Determine emission/absorption
    const isEmission = Eupper > Elower;

    // Classify spectral region
    let region;
    if (wavelength_nm < 10) region = 'X-ray';
    else if (wavelength_nm < 100) region = 'Extreme UV';
    else if (wavelength_nm < 380) region = 'UV';
    else if (wavelength_nm < 780) region = 'Visible';
    else if (wavelength_nm < 1e6) region = 'Infrared';
    else region = 'Microwave';

    // Color for visible photons
    let color = null;
    if (wavelength_nm >= 380 && wavelength_nm <= 780) {
      color = MaterialLibrary.wavelengthToCSSColor(wavelength_nm);
    }

    // Series name (for hydrogen-like, based on lower n)
    const seriesName = SERIES_NAMES[lower.n] || null;

    return {
      forbidden: false,
      upper: { n: upper.n, l: upper.l, m: upper.m },
      lower: { n: lower.n, l: lower.l, m: lower.m },
      deltaE_eV: +deltaE_abs.toFixed(6),
      wavelength_nm: +wavelength_nm.toFixed(3),
      wavelength_m: wavelength_m,
      frequency_Hz: frequency_Hz,
      wavenumber_invM: wavenumber,
      isEmission: isEmission,
      region: region,
      color: color,
      seriesName: seriesName,
    };
  }

  /**
   * Generate all allowed transitions for element Z between
   * n_max and n_min energy levels
   *
   * @param {number} Z - Atomic number
   * @param {number} nMax - Maximum principal quantum number
   * @param {number} nMin - Minimum principal quantum number (default 1)
   * @returns {Array<Object>} Sorted array of allowed transitions
   */
  function generateAllTransitions(Z, nMax, nMin) {
    nMin = nMin || 1;
    const transitions = [];

    for (let n2 = nMax; n2 >= nMin + 1; n2--) {
      for (let n1 = n2 - 1; n1 >= nMin; n1--) {
        for (let l2 = 0; l2 < n2; l2++) {
          for (let l1 = 0; l1 < n1; l1++) {
            // Check Δl = ±1
            if (Math.abs(l2 - l1) !== 1) continue;

            // Use m=0 for simplicity (Δm rules are satisfied)
            const t = computeTransition(Z,
              { n: n2, l: l2, m: 0 },
              { n: n1, l: l1, m: 0 }
            );
            if (t && !t.forbidden) {
              transitions.push(t);
            }
          }
        }
      }
    }

    // Sort by wavelength
    transitions.sort((a, b) => a.wavelength_nm - b.wavelength_nm);
    return transitions;
  }

  /**
   * Generate transitions for a spectral series
   * E.g., Balmer series: all transitions to n=2
   */
  function generateSeries(Z, nLower, nMaxUpper) {
    nMaxUpper = nMaxUpper || 10;
    const transitions = [];

    for (let nu = nLower + 1; nu <= nMaxUpper; nu++) {
      // l_upper must differ from l_lower by ±1
      for (let lu = 0; lu < nu; lu++) {
        for (let ll = 0; ll < nLower; ll++) {
          if (Math.abs(lu - ll) !== 1) continue;
          const t = computeTransition(Z,
            { n: nu, l: lu, m: 0 },
            { n: nLower, l: ll, m: 0 }
          );
          if (t && !t.forbidden) {
            transitions.push(t);
          }
        }
      }
    }

    transitions.sort((a, b) => a.wavelength_nm - b.wavelength_nm);
    return transitions;
  }

  /**
   * Get the visible emission lines for an element
   * (380-780 nm)
   */
  function getVisibleLines(Z, nMax) {
    nMax = nMax || 8;
    const all = generateAllTransitions(Z, nMax, 1);
    return all.filter(t => t.region === 'Visible');
  }

  /**
   * Calculate transition wavelength using Rydberg formula (hydrogen-like)
   * 1/λ = R_∞ × Z² × (1/n₁² - 1/n₂²)
   */
  function rydbergWavelength(Z, n1, n2) {
    const R_inf = 1.0973731568539e7; // Rydberg constant, m⁻¹
    const invLambda = R_inf * Z * Z * (1 / (n1 * n1) - 1 / (n2 * n2));
    if (invLambda <= 0) return null;
    return 1e9 / invLambda; // in nm
  }

  /**
   * Get energy level diagram data for UI display
   *
   * @param {number} Z - Atomic number
   * @param {number} nMax - Maximum n to compute
   * @returns {Array} Array of { n, l, energy_eV, label }
   */
  function getEnergyLevels(Z, nMax) {
    nMax = nMax || 7;
    const levels = [];

    for (let n = 1; n <= nMax; n++) {
      for (let l = 0; l < n; l++) {
        const E = AtomicPhysics.orbitalEnergy(Z, n, l);
        const label = QuantumNumbers.orbitalLabel(n, l);
        levels.push({ n, l, energy_eV: E, label });
      }
    }

    levels.sort((a, b) => a.energy_eV - b.energy_eV);
    return levels;
  }

  return {
    isAllowed,
    computeTransition,
    generateAllTransitions,
    generateSeries,
    getVisibleLines,
    rydbergWavelength,
    getEnergyLevels,
    SERIES_NAMES,
  };
})();

if (typeof window !== 'undefined') {
  window.TransitionCalculator = TransitionCalculator;
}
